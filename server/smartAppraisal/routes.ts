/**
 * لایه ۴ و ۵: مسیرهای API ماژول «کارشناسی هوشمند» (Smart Appraisal Routes)
 * - POST /api/v1/smart-appraisal/analyze         (اجرای ساختاری JSON)
 * - POST /api/v1/smart-appraisal/analyze-stream  (اجرای جریانی SSE)
 * - POST /api/v1/smart-appraisal/feedback        (ذخیره بازخورد کارشناس و افزودن به بانک تجارب بی‌نام‌شده)
 * - GET  /api/v1/smart-appraisal/history         (تاریخچه ممیزی اجراهای کارشناسی هوشمند)
 */

import type { Express, Request, Response } from "express";
import {
  type AnonymizedExperienceEntry,
  type LaborAppraisalCase,
  type StatutoryWageYearRow,
  type TemporalLegalEntry,
  faNum,
} from "../../src/laborAppraisalData";
import {
  SmartAppraisalUpstreamError,
  executeSmartAppraisalPipeline,
  streamSmartAppraisalPipeline,
} from "./orchestrator";
import type {
  SmartAppraisalAnalyzeRequest,
  SmartAppraisalFeedbackRequest,
  SmartAppraisalHistoryItem,
  SmartAppraisalIdpAttachment,
  SmartAppraisalMode,
} from "./types";

const ALLOWED_MODES = new Set<SmartAppraisalMode>([
  "comprehensive_case_analysis",
  "evidence_cross_examination",
  "legal_qa_grounded",
  "verdict_dissection",
  "contract_audit",
  "opinion_clause_drafting",
]);

const MAX_PROMPT_LENGTH = 25000;
const MAX_ATTACHMENTS = 20;

// محدودیت نرخ درخواست به ازای هر کاربر (Sliding Window: حداکثر ۲۵ درخواست در ۶۰ ثانیه)
const rateLimitBuckets = new Map<string, number[]>();
const RATE_LIMIT_MAX = 25;
const RATE_LIMIT_WINDOW_MS = 60_000;

function checkRateLimit(userKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const prev = (rateLimitBuckets.get(userKey) || []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (prev.length >= RATE_LIMIT_MAX) {
    const oldest = prev[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
    rateLimitBuckets.set(userKey, prev);
    return { allowed: false, retryAfterSec };
  }
  prev.push(now);
  rateLimitBuckets.set(userKey, prev);
  return { allowed: true, retryAfterSec: 0 };
}

function parseAndValidateAnalyzeRequest(body: any):
  | { ok: true; data: SmartAppraisalAnalyzeRequest }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "بدنه درخواست نامعتبر است." };
  }

  const modeRaw = String(body.mode || "comprehensive_case_analysis").trim() as SmartAppraisalMode;
  if (!ALLOWED_MODES.has(modeRaw)) {
    return { ok: false, error: "نوع حالت کارشناسی هوشمند انتخاب‌شده معتبر نیست." };
  }

  const prompt = String(body.prompt || "").trim();
  if (!prompt) {
    return { ok: false, error: "لطفاً شرح موضوع، پرسش حقوقی یا متن سند را برای تحلیل وارد کنید." };
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return {
      ok: false,
      error: `طول متن ورودی از حد مجاز (${faNum(MAX_PROMPT_LENGTH)} کاراکتر) بیشتر است.`,
    };
  }

  const secondText = body.second_text ? String(body.second_text).trim().slice(0, MAX_PROMPT_LENGTH) : undefined;
  const caseId = body.case_id ? String(body.case_id).trim().slice(0, 120) : undefined;
  const referenceYearNum = Number(body.reference_year);
  const referenceYear =
    Number.isInteger(referenceYearNum) && referenceYearNum >= 1366 && referenceYearNum <= 1410
      ? referenceYearNum
      : undefined;

  const enginePref =
    body.engine_preference === "deterministic_local" ? "deterministic_local" : "llm_gemini";

  const rawAttachments = Array.isArray(body.idp_attachments)
    ? body.idp_attachments.slice(0, MAX_ATTACHMENTS)
    : [];

  const sanitizedAttachments: SmartAppraisalIdpAttachment[] = rawAttachments
    .filter((a: any) => a && typeof a === "object" && typeof a.normalized_text === "string")
    .map((a: any, idx: number) => ({
      id: String(a.id || `idp-${idx + 1}`).slice(0, 80),
      file_name: String(a.file_name || `document-${idx + 1}`).slice(0, 160),
      document_type: String(a.document_type || "general").slice(0, 60),
      ocr_engine: a.ocr_engine ? String(a.ocr_engine).slice(0, 60) : undefined,
      confidence: typeof a.confidence === "number" ? Math.min(1, Math.max(0, a.confidence)) : undefined,
      normalized_text: String(a.normalized_text).slice(0, 6000),
      extracted_fields: Array.isArray(a.extracted_fields)
        ? a.extracted_fields.slice(0, 30).map((f: any) => ({
            key: String(f?.key || "").slice(0, 60),
            label: String(f?.label || "").slice(0, 100),
            value: String(f?.value || "").slice(0, 200),
            confidence: typeof f?.confidence === "number" ? f.confidence : undefined,
          }))
        : undefined,
    }));

  return {
    ok: true,
    data: {
      mode: modeRaw,
      prompt,
      second_text: secondText,
      case_id: caseId,
      reference_year: referenceYear,
      strict_grounding: body.strict_grounding !== false,
      engine_preference: enginePref,
      idp_attachments: sanitizedAttachments,
    },
  };
}

export interface SmartAppraisalRouteDeps {
  requireAuth: (req: Request, res: Response) => { username: string; first_name: string; last_name: string; role_label: string } | null;
  getCases: () => LaborAppraisalCase[];
  getWageTables: () => StatutoryWageYearRow[];
  getLegalKb: () => TemporalLegalEntry[];
  getExperienceKb: () => AnonymizedExperienceEntry[];
  addExperienceEntry: (entry: AnonymizedExperienceEntry) => void;
  recordAudit: (actor: any, targetLabel: string, detail: string) => void;
}

export function registerSmartAppraisalRoutes(app: Express, deps: SmartAppraisalRouteDeps): void {
  const analysisHistory: SmartAppraisalHistoryItem[] = [];

  // ۱. تحلیل ساختاریافته (JSON)
  app.post(
    ["/api/v1/smart-appraisal/analyze", "/api/v1/smart-appraisal/analyze/"],
    async (req: Request, res: Response) => {
      const user = deps.requireAuth(req, res);
      if (!user) return;

      const rate = checkRateLimit(user.username);
      if (!rate.allowed) {
        res.setHeader("Retry-After", String(rate.retryAfterSec));
        res.status(429).json({
          detail: `تعداد درخواست‌های شما به سقف مجاز رسیده است. لطفاً پس از ${faNum(rate.retryAfterSec)} ثانیه مجدداً تلاش کنید.`,
          retry_after_sec: rate.retryAfterSec,
        });
        return;
      }

      const parsed = parseAndValidateAnalyzeRequest(req.body);
      if (!parsed.ok) {
        res.status(400).json({ detail: parsed.error });
        return;
      }

      const reqData = parsed.data;
      const linkedCase = reqData.case_id
        ? deps.getCases().find((c) => c.id === reqData.case_id || c.case_code === reqData.case_id) || null
        : null;

      try {
        const result = await executeSmartAppraisalPipeline({
          request: reqData,
          linkedCase,
          wageTables: deps.getWageTables(),
          legalKb: deps.getLegalKb(),
          experienceKb: deps.getExperienceKb(),
        });

        analysisHistory.unshift({
          analysis_id: result.analysis_id,
          created_at: result.created_at,
          actor_username: user.username,
          mode: result.mode,
          engine_used: result.engine_used,
          case_code: result.fact_pack.case_code,
          confidence_percent: result.confidence_percent,
          guardrails_passed: result.guardrails.passed,
          prompt_preview: reqData.prompt.slice(0, 120),
          audit_hash: result.audit_hash,
        });
        if (analysisHistory.length > 60) {
          analysisHistory.length = 60;
        }

        deps.recordAudit(
          user,
          result.fact_pack.case_code
            ? `کارشناسی هوشمند — پرونده ${result.fact_pack.case_code}`
            : "کارشناسی هوشمند (تحلیل مستقیم)",
          `اجرای تحلیل «${result.mode}» با موتور ${result.engine_used} (هش ممیزی: ${result.audit_hash} | اطمینان: ${result.confidence_percent}٪)`
        );

        res.json(result);
      } catch (err: any) {
        if (err instanceof SmartAppraisalUpstreamError) {
          res.status(err.statusCode).json({
            detail: err.message,
            code: err.code,
            fact_pack: err.fact_pack,
            retrieved_laws: err.retrieved_laws,
            retrieved_experiences: err.retrieved_experiences,
          });
          return;
        }
        res.status(500).json({
          detail: err?.message || "خطای غیرمنتظره در اجرای پایپ‌لاین کارشناسی هوشمند.",
        });
      }
    }
  );

  // ۲. تحلیل جریانی زنده (Server-Sent Events)
  app.post(
    ["/api/v1/smart-appraisal/analyze-stream", "/api/v1/smart-appraisal/analyze-stream/"],
    async (req: Request, res: Response) => {
      const user = deps.requireAuth(req, res);
      if (!user) return;

      const rate = checkRateLimit(user.username);
      if (!rate.allowed) {
        res.setHeader("Retry-After", String(rate.retryAfterSec));
        res.status(429).json({
          detail: `تعداد درخواست‌های شما به سقف مجاز رسیده است. لطفاً پس از ${faNum(rate.retryAfterSec)} ثانیه مجدداً تلاش کنید.`,
        });
        return;
      }

      const parsed = parseAndValidateAnalyzeRequest(req.body);
      if (!parsed.ok) {
        res.status(400).json({ detail: parsed.error });
        return;
      }

      const reqData = parsed.data;
      const linkedCase = reqData.case_id
        ? deps.getCases().find((c) => c.id === reqData.case_id || c.case_code === reqData.case_id) || null
        : null;

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();

      const writeEvent = (eventName: string, payload: unknown) => {
        if (res.writableEnded) return;
        res.write(`event: ${eventName}\n`);
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      };

      try {
        const result = await streamSmartAppraisalPipeline({
          request: reqData,
          linkedCase,
          wageTables: deps.getWageTables(),
          legalKb: deps.getLegalKb(),
          experienceKb: deps.getExperienceKb(),
          onStage: (stage) => writeEvent("stage", stage),
          onChunk: (chunk) => writeEvent("chunk", { text: chunk }),
        });

        analysisHistory.unshift({
          analysis_id: result.analysis_id,
          created_at: result.created_at,
          actor_username: user.username,
          mode: result.mode,
          engine_used: result.engine_used,
          case_code: result.fact_pack.case_code,
          confidence_percent: result.confidence_percent,
          guardrails_passed: result.guardrails.passed,
          prompt_preview: reqData.prompt.slice(0, 120),
          audit_hash: result.audit_hash,
        });
        if (analysisHistory.length > 60) {
          analysisHistory.length = 60;
        }

        deps.recordAudit(
          user,
          result.fact_pack.case_code
            ? `کارشناسی هوشمند جریانی — پرونده ${result.fact_pack.case_code}`
            : "کارشناسی هوشمند جریانی",
          `اجرای جریانی «${result.mode}» با موتور ${result.engine_used} (هش ممیزی: ${result.audit_hash})`
        );

        writeEvent("done", result);
      } catch (err: any) {
        if (err instanceof SmartAppraisalUpstreamError) {
          writeEvent("error", {
            detail: err.message,
            code: err.code,
            status_code: err.statusCode,
            fact_pack: err.fact_pack,
            retrieved_laws: err.retrieved_laws,
            retrieved_experiences: err.retrieved_experiences,
          });
        } else {
          writeEvent("error", {
            detail: err?.message || "خطا در اجرای جریانی کارشناسی هوشمند.",
            code: "STREAM_ERROR",
          });
        }
      } finally {
        if (!res.writableEnded) {
          res.end();
        }
      }
    }
  );

  // ۳. ثبت بازخورد کارشناس رسمی و حلقه یادگیری در بانک تجارب بی‌نام‌شده
  app.post(
    ["/api/v1/smart-appraisal/feedback", "/api/v1/smart-appraisal/feedback/"],
    (req: Request, res: Response) => {
      const user = deps.requireAuth(req, res);
      if (!user) return;

      const body = (req.body || {}) as Partial<SmartAppraisalFeedbackRequest>;
      const editedReasoning = String(body.edited_reasoning || "").trim();
      const title = String(body.title || "").trim();
      if (!editedReasoning || !title) {
        res.status(400).json({ detail: "عنوان و متن استدلال اصلاح‌شده توسط کارشناس الزامی است." });
        return;
      }

      let savedExperience: AnonymizedExperienceEntry | null = null;
      if (body.save_to_experience_kb !== false) {
        savedExperience = {
          id: "exp-smart-" + Date.now(),
          category: String(body.category || "روابط کار و مطالبات مزدی").slice(0, 120),
          title: faNum(title.slice(0, 200)),
          year_jalali: 1405,
          summary_facts_anonymized: faNum(String(body.edited_summary || title).slice(0, 1200)),
          causation_and_legal_reasoning: faNum(editedReasoning.slice(0, 2500)),
          fault_distribution_summary: "تأیید و ویرایش‌شده توسط کارشناس رسمی در ماژول کارشناسی هوشمند",
          cited_regulations: Array.isArray(body.cited_regulations)
            ? body.cited_regulations.slice(0, 12).map((c) => faNum(String(c)))
            : [],
          reusable_clause_template: faNum(
            String(body.reusable_clause_template || editedReasoning).slice(0, 2000)
          ),
          is_manual_training: true,
          use_in_ai_training: true,
        };
        deps.addExperienceEntry(savedExperience);
      }

      deps.recordAudit(
        user,
        `بازخورد کارشناسی هوشمند (${body.analysis_id || "—"})`,
        savedExperience
          ? `ذخیره استدلال تأییدشده کارشناس در بانک تجارب بی‌نام‌شده: «${savedExperience.title}»`
          : "ثبت بازبینی کارشناس رسمی"
      );

      res.status(201).json({
        ok: true,
        saved_experience: savedExperience,
      });
    }
  );

  // ۴. تاریخچه ممیزی اجراهای کارشناسی هوشمند
  app.get(
    ["/api/v1/smart-appraisal/history", "/api/v1/smart-appraisal/history/"],
    (req: Request, res: Response) => {
      const user = deps.requireAuth(req, res);
      if (!user) return;
      res.json({ items: analysisHistory });
    }
  );
}
