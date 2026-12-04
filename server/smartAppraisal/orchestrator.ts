/**
 * لایه ۴ (بخش ۳): ارکستراتور مرکزی ماژول «کارشناسی هوشمند» (Smart Appraisal Orchestrator)
 * اتصال هماهنگ ۵ لایه:
 * ۱. پیش‌پردازش و الحاق اسناد IDP
 * ۲. ساخت بسته واقعیت‌های قطعی (FactPack)
 * ۳. بازیابی زمان‌مند قوانین و تجارب (Temporal RAG)
 * ۴. فراخوانی ساختاریافته @google/genai (gemini-4-hydrogen) + پشتیبانی از Streaming (SSE) + موتور قطعی داخلی
 * ۵. اجرای لایه کنترل کیفیت و ضدتوهم (Guardrails)
 */

import crypto from "crypto";
import { GoogleGenAI, Type } from "@google/genai";
import {
  type AnonymizedExperienceEntry,
  type LaborAppraisalCase,
  type StatutoryWageYearRow,
  type TemporalLegalEntry,
  faNum,
} from "../../src/laborAppraisalData";
import {
  type DadbanServiceKey,
  runDadbanInternalService,
} from "../../src/dadbanAndClassificationEngine";
import { buildDeterministicFactPack } from "./factPackBuilder";
import { retrieveTemporalLegalAndExperienceContext } from "./temporalRetriever";
import { composeSmartAppraisalPrompts } from "./promptComposer";
import { runSmartAppraisalGuardrails } from "./guardrails";
import {
  type DeterministicFactPack,
  type RetrievedExperiencePrecedent,
  type RetrievedLegalCitation,
  type SmartAppraisalAnalyzeRequest,
  type SmartAppraisalMode,
  type SmartAppraisalStructuredAnalysis,
  SMART_APPRAISAL_MODE_LABELS,
} from "./types";

export class SmartAppraisalUpstreamError extends Error {
  statusCode: number;
  code: string;
  fact_pack: DeterministicFactPack;
  retrieved_laws: RetrievedLegalCitation[];
  retrieved_experiences: RetrievedExperiencePrecedent[];

  constructor(params: {
    message: string;
    statusCode: number;
    code: string;
    fact_pack: DeterministicFactPack;
    retrieved_laws: RetrievedLegalCitation[];
    retrieved_experiences: RetrievedExperiencePrecedent[];
  }) {
    super(params.message);
    this.name = "SmartAppraisalUpstreamError";
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.fact_pack = params.fact_pack;
    this.retrieved_laws = params.retrieved_laws;
    this.retrieved_experiences = params.retrieved_experiences;
  }
}

interface RawStructuredPayload {
  confidence_percent: number;
  executive_summary: string;
  claimant_evidence_assessment: string[];
  respondent_defense_assessment: string[];
  scenario_1_proven_conclusion: string;
  scenario_2_conditional_conclusion: string;
  actionable_recommendations: string[];
  legal_citations_used: string[];
  expert_review_flags: string[];
  draft_opinion_clause: string;
}

const SMART_APPRAISAL_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    confidence_percent: {
      type: Type.INTEGER,
      description: "درصد اطمینان فنی تحلیل کارشناسی بین ۵۰ تا ۹۹",
    },
    executive_summary: {
      type: Type.STRING,
      description: "خلاصه اجرایی بی‌طرفانه و دقیق کارشناسی به زبان فارسی رسمی",
    },
    claimant_evidence_assessment: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "ارزیابی مستند ادله، مدارک مثبته و ادعاهای خواهان (کارگر)",
    },
    respondent_defense_assessment: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "ارزیابی متوازن دفاعیات، پرداختی‌ها، اضافه‌پرداخت‌ها و مستندات خوانده (کارفرما)",
    },
    scenario_1_proven_conclusion: {
      type: Type.STRING,
      description: "نتیجه‌گیری شق اول (مستندات قطعی و محرز پرونده با حفظ دقیق ارقام FactPack)",
    },
    scenario_2_conditional_conclusion: {
      type: Type.STRING,
      description: "نتیجه‌گیری شق دوم (ادعاها یا دفاعیات منوط به احراز قضایی مرجع رسیدگی)",
    },
    actionable_recommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "گام‌های عملی و استعلام‌های پیشنهادی کارشناس رسمی برای تکمیل پرونده",
    },
    legal_citations_used: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "مواد قانونی، بخشنامه‌ها و آرای وحدت رویه ایران مورد استناد در این تحلیل",
    },
    expert_review_flags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "موارد حساس یا دارای ابهام نیازمند بررسی و تأیید دستی کارشناس رسمی",
    },
    draft_opinion_clause: {
      type: Type.STRING,
      description: "بند استدلالی رسمی و بی‌طرفانه آماده تزریق به نظریه کارشناسی دادگستری",
    },
  },
  required: [
    "confidence_percent",
    "executive_summary",
    "claimant_evidence_assessment",
    "respondent_defense_assessment",
    "scenario_1_proven_conclusion",
    "scenario_2_conditional_conclusion",
    "actionable_recommendations",
    "legal_citations_used",
    "expert_review_flags",
    "draft_opinion_clause",
  ],
};

function createGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function buildFormattedFullText(payload: RawStructuredPayload, mode: SmartAppraisalMode): string {
  const parts: string[] = [
    `■ ${SMART_APPRAISAL_MODE_LABELS[mode]}`,
    "",
    `۱. خلاصه اجرایی کارشناسی:`,
    payload.executive_summary,
    "",
    `۲. ارزیابی ادله و مستندات خواهان (کارگر):`,
    ...payload.claimant_evidence_assessment.map((x) => `  • ${x}`),
    "",
    `۳. ارزیابی دفاعیات و پرداختی‌های خوانده (کارفرما):`,
    ...payload.respondent_defense_assessment.map((x) => `  • ${x}`),
    "",
    `۴. استنتاج کارشناسی — شق اول (مستندات قطعی و محرز):`,
    payload.scenario_1_proven_conclusion,
    "",
    `۵. استنتاج کارشناسی — شق دوم (مشروط به احراز قضایی مرجع رسیدگی):`,
    payload.scenario_2_conditional_conclusion,
    "",
    `۶. پیشنهادهای اجرایی و استعلام‌های تکمیلی:`,
    ...payload.actionable_recommendations.map((x) => `  • ${x}`),
    "",
    `۷. بند پیشنهادی آماده درج در نظریه کارشناسی:`,
    payload.draft_opinion_clause,
  ];
  return faNum(parts.join("\n"));
}

function mapModeToDadbanService(mode: SmartAppraisalMode): DadbanServiceKey {
  switch (mode) {
    case "legal_qa_grounded":
      return "legal_qa";
    case "verdict_dissection":
      return "verdict_summary";
    case "contract_audit":
      return "contract_review";
    case "opinion_clause_drafting":
      return "case_analysis";
    case "evidence_cross_examination":
    case "comprehensive_case_analysis":
    default:
      return "case_analysis";
  }
}

function mapGeminiError(
  err: any,
  context: {
    fact_pack: DeterministicFactPack;
    retrieved_laws: RetrievedLegalCitation[];
    retrieved_experiences: RetrievedExperiencePrecedent[];
  }
): SmartAppraisalUpstreamError {
  const rawMsg = String(err?.message || "");
  const status = Number(err?.status || err?.statusCode || 0);

  if (status === 403 || rawMsg.includes("PERMISSION_DENIED") || rawMsg.includes("API_KEY_INVALID") || status === 400) {
    return new SmartAppraisalUpstreamError({
      message:
        "کلید اتصال مدل زبانی معتبر نیست یا مجوز لازم را ندارد. لطفاً کلید را از بخش Settings > Secrets بررسی کنید یا تحلیل را با موتور قواعد قطعی داخلی اجرا نمایید.",
      statusCode: status === 403 ? 403 : 400,
      code: "GEMINI_AUTH_ERROR",
      ...context,
    });
  }
  if (status === 429 || rawMsg.includes("RESOURCE_EXHAUSTED")) {
    return new SmartAppraisalUpstreamError({
      message:
        "سهمیه درخواست مدل زبانی موقتاً به سقف رسیده است. چند لحظه بعد مجدداً تلاش کنید یا از موتور قواعد قطعی داخلی استفاده نمایید.",
      statusCode: 429,
      code: "GEMINI_QUOTA_EXCEEDED",
      ...context,
    });
  }
  return new SmartAppraisalUpstreamError({
    message: `خطا در ارتباط با سرویس مدل زبانی: ${rawMsg || "پاسخ نامعتبر از سرویس بالادستی"}. می‌توانید از موتور قواعد قطعی داخلی نیز استفاده کنید.`,
    statusCode: 502,
    code: "GEMINI_UPSTREAM_ERROR",
    ...context,
  });
}

function finalizeAnalysisObject(params: {
  request: SmartAppraisalAnalyzeRequest;
  engineUsed: "gemini-4-hydrogen" | "deterministic_local";
  payload: RawStructuredPayload;
  factPack: DeterministicFactPack;
  retrievedLaws: RetrievedLegalCitation[];
  retrievedExperiences: RetrievedExperiencePrecedent[];
  allLegalKb: TemporalLegalEntry[];
}): SmartAppraisalStructuredAnalysis {
  const {
    request,
    engineUsed,
    payload,
    factPack,
    retrievedLaws,
    retrievedExperiences,
    allLegalKb,
  } = params;

  const formattedFullText = buildFormattedFullText(payload, request.mode);
  const guardrails = runSmartAppraisalGuardrails({
    generatedFullText: formattedFullText,
    claimantAssessment: payload.claimant_evidence_assessment,
    respondentAssessment: payload.respondent_defense_assessment,
    citedLegalStrings: payload.legal_citations_used,
    factPack,
    userPrompt: request.prompt,
    secondText: request.second_text,
    idpAttachments: request.idp_attachments,
    retrievedLaws,
    allLegalKb,
  });

  const analysisId = "sma-" + crypto.randomUUID().slice(0, 12);
  const createdAt = new Date().toISOString();
  const auditHash = crypto
    .createHash("sha256")
    .update(
      JSON.stringify({
        analysisId,
        mode: request.mode,
        engineUsed,
        factPackHash: factPack.fact_pack_hash,
        outputLen: formattedFullText.length,
      })
    )
    .digest("hex")
    .slice(0, 16);

  return {
    analysis_id: analysisId,
    created_at: createdAt,
    mode: request.mode,
    engine_used: engineUsed,
    confidence_percent: Math.min(99, Math.max(50, Math.round(Number(payload.confidence_percent) || 90))),
    executive_summary: faNum(payload.executive_summary),
    claimant_evidence_assessment: payload.claimant_evidence_assessment.map((s) => faNum(s)),
    respondent_defense_assessment: payload.respondent_defense_assessment.map((s) => faNum(s)),
    scenario_1_proven_conclusion: faNum(payload.scenario_1_proven_conclusion),
    scenario_2_conditional_conclusion: faNum(payload.scenario_2_conditional_conclusion),
    actionable_recommendations: payload.actionable_recommendations.map((s) => faNum(s)),
    legal_citations_used: payload.legal_citations_used.map((s) => faNum(s)),
    expert_review_flags: Array.from(
      new Set([
        ...payload.expert_review_flags.map((s) => faNum(s)),
        ...guardrails.guardrail_notes.filter((n) => n.startsWith("هشدار") || n.startsWith("توصیه")),
      ])
    ),
    draft_opinion_clause: faNum(payload.draft_opinion_clause),
    formatted_full_text: formattedFullText,
    fact_pack: factPack,
    retrieved_laws: retrievedLaws,
    retrieved_experiences: retrievedExperiences,
    guardrails,
    audit_hash: auditHash,
  };
}

/**
 * موتور استنتاج قطعی داخلی (بدون تماس با مدل خارجی — صریحاً با انتخاب کاربر)
 */
function buildDeterministicLocalPayload(params: {
  request: SmartAppraisalAnalyzeRequest;
  linkedCase?: LaborAppraisalCase | null;
  wageTables: StatutoryWageYearRow[];
  legalKb: TemporalLegalEntry[];
  experienceKb: AnonymizedExperienceEntry[];
  factPack: DeterministicFactPack;
  retrievedLaws: RetrievedLegalCitation[];
  retrievedExperiences: RetrievedExperiencePrecedent[];
}): RawStructuredPayload {
  const {
    request,
    linkedCase,
    wageTables,
    legalKb,
    experienceKb,
    factPack,
    retrievedLaws,
    retrievedExperiences,
  } = params;

  const dadbanKey = mapModeToDadbanService(request.mode);
  const dadbanRes = runDadbanInternalService(dadbanKey, request.prompt, {
    activeCase: linkedCase || undefined,
    wageTables,
    legalKb,
    experiences: experienceKb,
    secondContractText: request.second_text,
  });

  const s1Anchor = factPack.numeric_anchors.find((a) => a.key === "scenario1_documented_net_rial");
  const s2Anchor = factPack.numeric_anchors.find((a) => a.key === "scenario2_conditional_net_rial");
  const offsetAnchor = factPack.numeric_anchors.find((a) => a.key === "employer_overpayment_offset_rial");
  const insAnchor = factPack.numeric_anchors.find((a) => a.key === "insurance_obligation_rial");

  const claimantItems: string[] = [];
  const respondentItems: string[] = [];

  if (linkedCase) {
    claimantItems.push(
      `موضوع خواسته و ادعای خواهان (${linkedCase.worker_name}): ${linkedCase.referral_subject}`,
      `تعداد ${faNum(linkedCase.documents.length)} فقره سند در پرونده ثبت شده و دوره ادعایی ${factPack.employment_period_label || "—"} بررسی گردیده است.`
    );
    if (factPack.idp_attachment_count > 0) {
      claimantItems.push(
        `تعداد ${faNum(factPack.idp_attachment_count)} سند از طریق پایپ‌لاین OCR فارسی آفلاین (IDP) به این تحلیل پیوست و تطبیق داده شده است.`
      );
    }
    respondentItems.push(
      `دفاعیات ثبت‌شده خوانده (${linkedCase.employer_name}): ${(linkedCase.employer_statements || "مستند به پرداختی‌های فیش و لیست بیمه").slice(0, 260)}`,
      offsetAnchor
        ? `مجموع اضافه‌پرداخت‌ها و مساعده‌های مستند قابل تهاتر به نفع کارفرما معادل ${offsetAnchor.value_display} محاسبه و لحاظ شده است.`
        : "کلیه پرداختی‌های مستند و واریزهای بانکی کارفرما در صورت ابراز اصل رسید قابل تهاتر است."
    );
  } else {
    claimantItems.push(
      "بررسی ادعاهای مطرح‌شده در متن ورودی بر اساس قواعد آمره قانون کار، مصوبات شورای عالی کار و مستندات پیوست IDP انجام شد."
    );
    respondentItems.push(
      "در چارچوب اصل بی‌طرفی کارشناس رسمی، کلیه دفاعیات خوانده، پرداختی‌های مستند بانکی و شرایط قانونی معافیت یا تهاتر نیز هم‌زمان مدنظر قرار می‌گیرد."
    );
  }

  for (const d of factPack.discrepancies.slice(0, 3)) {
    claimantItems.push(`تعارض مستندات (${d.title}): ${d.description}`);
  }

  const scenario1 = s1Anchor
    ? `بر مبنای مستندات قطعی پرونده، جداول مصوب شورای عالی کار در سال‌های ${factPack.reference_years.map((y) => faNum(y)).join("، ")} و پس از تهاتر پرداختی‌های مستند خوانده${offsetAnchor ? ` (${offsetAnchor.value_display})` : ""}، خالص مطالبات محرز شق اول معادل ${s1Anchor.value_display} تعیین می‌گردد.${insAnchor ? ` همچنین تکلیف حق بیمه تأمین اجتماعی (ماده ۱۴۸) معادل ${insAnchor.value_display} است.` : ""}`
    : `بر مبنای قوانین معتبر بازه ${factPack.reference_years.map((y) => faNum(y)).join("، ")} و استدلال موتور قواعد داخلی دادبان، صرفاً اقلام دارای مدرک مثبته (فیش حقوقی، پرینت بانکی، لیست بیمه یا گزارش رسمی) در شق اول قابل تأیید قطعی است.`;

  const scenario2 = s2Anchor
    ? `در خصوص اقلام و ادعاهای فاقد مدرک قطعی یا مورد اختلاف طرفین، در صورت احراز قضایی توسط مرجع محترم رسیدگی، رقم مشروط شق دوم معادل ${s2Anchor.value_display} برآورد می‌گردد.`
    : `اقلام فاقد دلیل اثباتی کامل (از جمله ساعات اضافه‌کاری بدون کارت تردد یا ادعاهای شفاهی طرفین) در شق دوم و منوط به احراز قضایی هیأت یا دادگاه محترم رسیدگی‌کننده طبقه‌بندی می‌شود.`;

  const citations = Array.from(
    new Set([
      ...retrievedLaws.slice(0, 5).map((l) => `${l.code_or_number} — ${l.title}`),
      ...dadbanRes.legal_citations,
    ])
  ).slice(0, 7);

  const recommendations = [
    ...dadbanRes.expert_review_flags,
    ...(retrievedExperiences.length > 0
      ? [`بررسی تطبیقی با سابقه مشابه «${retrievedExperiences[0].title}» در بانک تجارب کارشناسی`]
      : []),
    "اخذ و تطبیق پرینت گردش حساب بانکی و ریز سوابق بیمه تأمین اجتماعی برای رفع هرگونه تعارض باقیمانده",
  ];

  const draftClause = [
    `با عنایت به بررسی جامع اوراق پرونده، مستندات ابرازی طرفین و انطباق آن‌ها با قوانین معتبر در بازه ${factPack.reference_years.map((y) => faNum(y)).join(" تا ")}، نظریه کارشناسی با رعایت کامل اصل بی‌طرفی (مواد ۲۵۷ تا ۲۶۹ قانون آیین دادرسی مدنی) و قاعده «البینه علی المدعی» به شرح زیر ارائه می‌گردد:`,
    scenario1,
    scenario2,
    retrievedExperiences[0]?.reusable_clause
      ? `بند استدلالی مستند به رویه کارشناسی: ${retrievedExperiences[0].reusable_clause}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    confidence_percent: dadbanRes.confidence_percent || 93,
    executive_summary: `${dadbanRes.title} — ${dadbanRes.structured_sections[0]?.items?.[0] || scenario1}`,
    claimant_evidence_assessment: claimantItems,
    respondent_defense_assessment: respondentItems,
    scenario_1_proven_conclusion: scenario1,
    scenario_2_conditional_conclusion: scenario2,
    actionable_recommendations: recommendations,
    legal_citations_used: citations,
    expert_review_flags: dadbanRes.expert_review_flags,
    draft_opinion_clause: draftClause,
  };
}

/**
 * اجرای کامل پایپ‌لاین ۵لایه کارشناسی هوشمند (JSON ساختاریافته)
 */
export async function executeSmartAppraisalPipeline(params: {
  request: SmartAppraisalAnalyzeRequest;
  linkedCase?: LaborAppraisalCase | null;
  wageTables: StatutoryWageYearRow[];
  legalKb: TemporalLegalEntry[];
  experienceKb: AnonymizedExperienceEntry[];
}): Promise<SmartAppraisalStructuredAnalysis> {
  const { request, linkedCase, wageTables, legalKb, experienceKb } = params;

  // لایه ۲: ساخت FactPack قطعی
  const factPack = buildDeterministicFactPack({
    linkedCase,
    wageTables,
    promptText: request.prompt,
    secondText: request.second_text,
    referenceYear: request.reference_year,
    idpAttachments: request.idp_attachments,
  });

  // لایه ۳: بازیابی زمان‌مند قوانین و تجارب
  const combinedQuery = [
    request.prompt,
    request.second_text || "",
    linkedCase?.referral_subject || "",
    linkedCase?.worker_job_title || "",
    ...(request.idp_attachments || []).map((a) => a.normalized_text.slice(0, 400)),
  ].join(" ");

  const { retrieved_laws, retrieved_experiences } =
    retrieveTemporalLegalAndExperienceContext({
      queryText: combinedQuery,
      referenceYears: factPack.reference_years,
      legalKb,
      experienceKb,
    });

  // اگر کاربر صریحاً موتور قواعد قطعی داخلی را انتخاب کرده باشد
  if (request.engine_preference === "deterministic_local") {
    const localPayload = buildDeterministicLocalPayload({
      request,
      linkedCase,
      wageTables,
      legalKb,
      experienceKb,
      factPack,
      retrievedLaws: retrieved_laws,
      retrievedExperiences: retrieved_experiences,
    });
    return finalizeAnalysisObject({
      request,
      engineUsed: "deterministic_local",
      payload: localPayload,
      factPack,
      retrievedLaws: retrieved_laws,
      retrievedExperiences: retrieved_experiences,
      allLegalKb: legalKb,
    });
  }

  // لایه ۴: اجرای مدل زبانی در سمت سرور با @google/genai
  if (!process.env.GEMINI_API_KEY) {
    throw new SmartAppraisalUpstreamError({
      message:
        "کلید اتصال مدل زبانی (GEMINI_API_KEY) در تنظیمات سرور ثبت نشده است. می‌توانید کلید را در بخش Settings > Secrets بررسی کنید یا از دکمه «اجرا با موتور قواعد قطعی داخلی» استفاده نمایید.",
      statusCode: 503,
      code: "GEMINI_KEY_MISSING",
      fact_pack: factPack,
      retrieved_laws,
      retrieved_experiences,
    });
  }

  const { systemInstruction, userContent } = composeSmartAppraisalPrompts({
    mode: request.mode,
    userPrompt: request.prompt,
    secondText: request.second_text,
    strictGrounding: request.strict_grounding !== false,
    factPack,
    retrievedLaws: retrieved_laws,
    retrievedExperiences: retrieved_experiences,
    idpAttachments: request.idp_attachments,
  });

  try {
    const ai = createGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: userContent,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: SMART_APPRAISAL_RESPONSE_SCHEMA,
      },
    });

    const rawText = (response.text || "").trim();
    if (!rawText) {
      throw new Error("پاسخ خالی از مدل زبانی دریافت شد.");
    }

    const parsed = JSON.parse(rawText) as Partial<RawStructuredPayload>;
    const normalizedPayload: RawStructuredPayload = {
      confidence_percent: Number(parsed.confidence_percent) || 95,
      executive_summary: String(parsed.executive_summary || "").trim() || "تحلیل کارشناسی انجام شد.",
      claimant_evidence_assessment: Array.isArray(parsed.claimant_evidence_assessment)
        ? parsed.claimant_evidence_assessment.map((s) => String(s))
        : [],
      respondent_defense_assessment: Array.isArray(parsed.respondent_defense_assessment)
        ? parsed.respondent_defense_assessment.map((s) => String(s))
        : [],
      scenario_1_proven_conclusion: String(parsed.scenario_1_proven_conclusion || "").trim(),
      scenario_2_conditional_conclusion: String(parsed.scenario_2_conditional_conclusion || "").trim(),
      actionable_recommendations: Array.isArray(parsed.actionable_recommendations)
        ? parsed.actionable_recommendations.map((s) => String(s))
        : [],
      legal_citations_used: Array.isArray(parsed.legal_citations_used)
        ? parsed.legal_citations_used.map((s) => String(s))
        : [],
      expert_review_flags: Array.isArray(parsed.expert_review_flags)
        ? parsed.expert_review_flags.map((s) => String(s))
        : [],
      draft_opinion_clause: String(parsed.draft_opinion_clause || "").trim(),
    };

    return finalizeAnalysisObject({
      request,
      engineUsed: "gemini-4-hydrogen",
      payload: normalizedPayload,
      factPack,
      retrievedLaws: retrieved_laws,
      retrievedExperiences: retrieved_experiences,
      allLegalKb: legalKb,
    });
  } catch (err: any) {
    if (err instanceof SmartAppraisalUpstreamError) {
      throw err;
    }
    throw mapGeminiError(err, {
      fact_pack: factPack,
      retrieved_laws,
      retrieved_experiences,
    });
  }
}

/**
 * اجرای جریانی (SSE Streaming) پایپ‌لاین ۵لایه کارشناسی هوشمند
 * ابتدا لایه‌های ۲ و ۳ را به‌صورت فوری ارسال می‌کند، سپس استدلال مدل زبانی را تکه‌تکه استریم کرده
 * و در پایان تحلیل ساختاری اعتبارسنجی‌شده با گاردریل‌ها را ارسال می‌نماید.
 */
export async function streamSmartAppraisalPipeline(params: {
  request: SmartAppraisalAnalyzeRequest;
  linkedCase?: LaborAppraisalCase | null;
  wageTables: StatutoryWageYearRow[];
  legalKb: TemporalLegalEntry[];
  experienceKb: AnonymizedExperienceEntry[];
  onStage: (stage: {
    step: string;
    label: string;
    fact_pack?: DeterministicFactPack;
    retrieved_laws?: RetrievedLegalCitation[];
    retrieved_experiences?: RetrievedExperiencePrecedent[];
  }) => void;
  onChunk: (textChunk: string) => void;
}): Promise<SmartAppraisalStructuredAnalysis> {
  const { request, linkedCase, wageTables, legalKb, experienceKb, onStage, onChunk } = params;

  // مرحله ۱: ساخت FactPack قطعی
  const factPack = buildDeterministicFactPack({
    linkedCase,
    wageTables,
    promptText: request.prompt,
    secondText: request.second_text,
    referenceYear: request.reference_year,
    idpAttachments: request.idp_attachments,
  });
  onStage({
    step: "fact_pack_ready",
    label: "بسته واقعیت‌های قطعی و لنگرهای عددی قفل شد.",
    fact_pack: factPack,
  });

  // مرحله ۲: بازیابی زمان‌مند قوانین و تجارب
  const combinedQuery = [
    request.prompt,
    request.second_text || "",
    linkedCase?.referral_subject || "",
    linkedCase?.worker_job_title || "",
    ...(request.idp_attachments || []).map((a) => a.normalized_text.slice(0, 400)),
  ].join(" ");

  const { retrieved_laws, retrieved_experiences } =
    retrieveTemporalLegalAndExperienceContext({
      queryText: combinedQuery,
      referenceYears: factPack.reference_years,
      legalKb,
      experienceKb,
    });

  onStage({
    step: "rag_ready",
    label: `${faNum(retrieved_laws.length)} قانون معتبر زمانی و ${faNum(retrieved_experiences.length)} سابقه مشابه بازیابی شد.`,
    retrieved_laws,
    retrieved_experiences,
  });

  // حالت صریح موتور قواعد داخلی
  if (request.engine_preference === "deterministic_local") {
    const localPayload = buildDeterministicLocalPayload({
      request,
      linkedCase,
      wageTables,
      legalKb,
      experienceKb,
      factPack,
      retrievedLaws: retrieved_laws,
      retrievedExperiences: retrieved_experiences,
    });
    const finalObj = finalizeAnalysisObject({
      request,
      engineUsed: "deterministic_local",
      payload: localPayload,
      factPack,
      retrievedLaws: retrieved_laws,
      retrievedExperiences: retrieved_experiences,
      allLegalKb: legalKb,
    });
    onChunk(finalObj.formatted_full_text);
    return finalObj;
  }

  if (!process.env.GEMINI_API_KEY) {
    throw new SmartAppraisalUpstreamError({
      message:
        "کلید اتصال مدل زبانی (GEMINI_API_KEY) در محیط سرور تنظیم نشده است. می‌توانید کلید را در Settings > Secrets بررسی کنید یا تحلیل را با موتور قواعد قطعی داخلی اجرا نمایید.",
      statusCode: 503,
      code: "GEMINI_KEY_MISSING",
      fact_pack: factPack,
      retrieved_laws,
      retrieved_experiences,
    });
  }

  const { systemInstruction, userContent } = composeSmartAppraisalPrompts({
    mode: request.mode,
    userPrompt: request.prompt,
    secondText: request.second_text,
    strictGrounding: request.strict_grounding !== false,
    factPack,
    retrievedLaws: retrieved_laws,
    retrievedExperiences: retrieved_experiences,
    idpAttachments: request.idp_attachments,
  });

  onStage({
    step: "llm_streaming",
    label: "در حال استدلال تخصصی و نگارش تحلیل کارشناسی توسط مدل زبانی...",
  });

  try {
    const ai = createGeminiClient();
    const stream = await ai.models.generateContentStream({
      model: "gemini-4-hydrogen",
      contents: userContent,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: SMART_APPRAISAL_RESPONSE_SCHEMA,
      },
    });

    let accumulatedJson = "";
    for await (const chunk of stream) {
      const piece = chunk.text || "";
      if (piece) {
        accumulatedJson += piece;
        onChunk(piece);
      }
    }

    const parsed = JSON.parse(accumulatedJson.trim()) as Partial<RawStructuredPayload>;
    const normalizedPayload: RawStructuredPayload = {
      confidence_percent: Number(parsed.confidence_percent) || 95,
      executive_summary: String(parsed.executive_summary || "").trim() || "تحلیل کارشناسی انجام شد.",
      claimant_evidence_assessment: Array.isArray(parsed.claimant_evidence_assessment)
        ? parsed.claimant_evidence_assessment.map((s) => String(s))
        : [],
      respondent_defense_assessment: Array.isArray(parsed.respondent_defense_assessment)
        ? parsed.respondent_defense_assessment.map((s) => String(s))
        : [],
      scenario_1_proven_conclusion: String(parsed.scenario_1_proven_conclusion || "").trim(),
      scenario_2_conditional_conclusion: String(parsed.scenario_2_conditional_conclusion || "").trim(),
      actionable_recommendations: Array.isArray(parsed.actionable_recommendations)
        ? parsed.actionable_recommendations.map((s) => String(s))
        : [],
      legal_citations_used: Array.isArray(parsed.legal_citations_used)
        ? parsed.legal_citations_used.map((s) => String(s))
        : [],
      expert_review_flags: Array.isArray(parsed.expert_review_flags)
        ? parsed.expert_review_flags.map((s) => String(s))
        : [],
      draft_opinion_clause: String(parsed.draft_opinion_clause || "").trim(),
    };

    return finalizeAnalysisObject({
      request,
      engineUsed: "gemini-4-hydrogen",
      payload: normalizedPayload,
      factPack,
      retrievedLaws: retrieved_laws,
      retrievedExperiences: retrieved_experiences,
      allLegalKb: legalKb,
    });
  } catch (err: any) {
    if (err instanceof SmartAppraisalUpstreamError) {
      throw err;
    }
    throw mapGeminiError(err, {
      fact_pack: factPack,
      retrieved_laws,
      retrieved_experiences,
    });
  }
}
