/**
 * میز کار یکپارچه ماژول «کارشناسی هوشمند» (Smart Appraisal Workspace)
 * پیاده‌سازی لایه ۱ (ورود چندرسانه‌ای متصل به IDP آفلاین فارسی) تا لایه ۵ (بازبینی دوطرفه کارشناس و تزریق به نظریه و بانک تجارب)
 */

import React, { useEffect, useMemo, useState } from "react";
import {
  type AnonymizedExperienceEntry,
  type LaborAppraisalCase,
  type StatutoryWageYearRow,
  type TemporalLegalEntry,
} from "../laborAppraisalData";
import { toPersianDigits } from "../ToolsWidgetsModule";
import {
  classifyDocumentTypeFromText,
  extractDigitalPdfTextAndBoxes,
  runOfflinePersianTesseractOcr,
} from "../idp/idpPipelineEngine";
import { normalizePersianText } from "../idp/persianNormalization";
import {
  type OcrEngineIdentifier,
  parseRawPersianTextIntoSchemaFields,
} from "../idp/schemasAndValidation";
import type {
  SmartAppraisalIdpAttachment,
  SmartAppraisalMode,
} from "../../server/smartAppraisal/types";
import { useSmartAppraisal } from "./useSmartAppraisal";

const MODE_DEFINITIONS: Array<{
  key: SmartAppraisalMode;
  num: string;
  shortTitle: string;
  title: string;
  description: string;
  samplePrompt: string;
}> = [
  {
    key: "comprehensive_case_analysis",
    num: "۰۱",
    shortTitle: "تحلیل جامع دوطرفه پرونده",
    title: "۱. تحلیل جامع دوطرفه پرونده (FactPack + قوانین زمان‌مند + گاردریل)",
    description:
      "بررسی متوازن ادله خواهان و دفاعیات خوانده، قفل ارقام محاسباتی، تفکیک شق اول مستند و شق دوم مشروط و کشف تعارض‌های پرونده.",
    samplePrompt:
      "پرونده مطالبه مابه‌التفاوت طرح طبقه‌بندی مشاغل، فوق‌العاده کار با اشعه (ماده ۲۰)، اضافه‌کاری و ۱۲۰ روز کسری سابقه بیمه ماده ۱۴۸ برای سال‌های ۱۴۰۰ تا ۱۴۰۴ را با لحاظ پرداختی‌های مستند و دفاعیه تسویه‌حساب کارفرما به صورت کاملاً بی‌طرفانه تحلیل کن.",
  },
  {
    key: "evidence_cross_examination",
    num: "۰۲",
    shortTitle: "ارزیابی متوازن ادله طرفین",
    title: "۲. ارزیابی تطبیقی ادله خواهان و دفاعیات خوانده (البینه علی المدعی)",
    description:
      "تفکیک مدارک دارای قدرت اثباتی (فیش حقوقی، پرینت بانکی، لیست بیمه، گزارش بازرس) از ادعاهای فاقد دلیل و بررسی اعتبار برگ تسویه‌حساب.",
    samplePrompt:
      "کارگر مدعی انجام ماهانه ۵۰ ساعت اضافه‌کاری و کار در محیط پرتوزا بدون دریافت حق اشعه است ولی کارت تردد ندارد؛ در مقابل کارفرما به برگ تسویه‌حساب پایان سال ۱۴۰۳ و پرداختی‌های منظم بانکی استناد کرده است. قدرت اثباتی ادله هر دو طرف را ارزیابی کن.",
  },
  {
    key: "legal_qa_grounded",
    num: "۰۳",
    shortTitle: "پرسش و پاسخ مستند به قوانین",
    title: "۳. پرسش و پاسخ تخصصی مستند به بانک قوانین زمان‌مند ایران",
    description:
      "پاسخ گام‌به‌گام منطبق بر قوانین کار، تأمین اجتماعی و آرای وحدت رویه دیوان عدالت اداری معتبر در سال وقوع رابطه کار.",
    samplePrompt:
      "در شرکت‌های پیمانکاری دارای طرح طبقه‌بندی مشاغل، اگر گروه شغلی کارگر در حکم کارگزینی پایین‌تر از شغل واقعی باشد و حق اشعه نیز در قرارداد ذکر نشده باشد، نحوه مطالبه مابه‌التفاوت، مسئولیت تضامنی کارفرمای اصلی (ماده ۱۳) و آرای مرتبط دیوان عدالت چیست؟",
  },
  {
    key: "verdict_dissection",
    num: "۰۴",
    shortTitle: "کالبدشکافی دادنامه و رأی",
    title: "۴. کالبدشکافی فنی و حقوقی دادنامه هیأت حل اختلاف و محاکم",
    description:
      "استخراج موضوع دعوا، منطوق رأی، استدلال مرجع و شناسایی بی‌طرفانه ایرادات شکلی و ماهوی قابل بررسی.",
    samplePrompt:
      "دادنامه هیأت حل اختلاف اداره کار: با توجه به ارائه برگ تسویه‌حساب امضاشده توسط کارفرما و عدم درج فوق‌العاده اشعه در متن قرارداد کار موقت، دعوای کارگر در خصوص مابه‌التفاوت مزد طرح طبقه‌بندی و حق اشعه سال‌های ۱۴۰۱ تا ۱۴۰۳ رد می‌شود. نقاط قوت و ایرادات فنی و قانونی این دادنامه را بررسی کن.",
  },
  {
    key: "contract_audit",
    num: "۰۵",
    shortTitle: "ممیزی قرارداد و مقایسه نسخه‌ها",
    title: "۵. ممیزی قرارداد کار و پیمانکاری بر اساس قواعد آمره قانون کار",
    description:
      "شناسایی شروط باطل (ماده ۸)، تعارض با حداقل مزد و حق بیمه ماده ۱۴۸، بررسی توازن تعهدات و ارائه متن اصلاحی قانونی.",
    samplePrompt:
      "ماده ۳ قرارداد کار موقت: حقوق ماهانه کارگر به صورت مقطوع شامل پایه حقوق، حق مسکن، بن، عیدی، سنوات، اضافه‌کاری و حق اشعه تعیین می‌گردد و کارگر حق هرگونه ادعای بعدی را سلب می‌نماید. ماده ۴: کارفرما در هر زمان بدون دلیل مجاز به فسخ یک‌طرفه است و سفته ۵۰۰ میلیون تومانی بابت حسن انجام کار اخذ شد.",
  },
  {
    key: "opinion_clause_drafting",
    num: "۰۶",
    shortTitle: "نگارش بند استدلالی نظریه",
    title: "۶. نگارش بندهای استدلالی رسمی آماده درج در نظریه کارشناسی",
    description:
      "تنظیم بندهای رسمی قضایی با حفظ دقیق ارقام FactPack و تفکیک شفاف شق اول مستند و شق دوم مشروط برای تزریق مستقیم به پرونده.",
    samplePrompt:
      "بر اساس ارقام و تعارض‌های پرونده فعال، یک بند استدلالی جامع، رسمی و بی‌طرفانه جهت درج در بخش جمع‌بندی نظریه کارشناس رسمی دادگستری تنظیم کن که هر دو شق مستند و مشروط و نیز تهاتر پرداختی‌های کارفرما را شفاف بیان کند.",
  },
];

export interface SmartAppraisalWorkspaceProps {
  activeCase?: LaborAppraisalCase | null;
  allCases?: LaborAppraisalCase[];
  wageTables: StatutoryWageYearRow[];
  legalKb: TemporalLegalEntry[];
  experiences: AnonymizedExperienceEntry[];
  apiRequest: (path: string, init?: RequestInit) => Promise<any>;
  onSaveCase?: (updated: LaborAppraisalCase) => Promise<void>;
  onExperienceAdded?: (entry: AnonymizedExperienceEntry) => void;
  onOpenCaseOpinion?: () => void;
  onJumpToDadban?: () => void;
  compactMode?: boolean;
}

export function SmartAppraisalWorkspace({
  activeCase,
  allCases = [],
  apiRequest,
  onSaveCase,
  onExperienceAdded,
  onOpenCaseOpinion,
  onJumpToDadban,
  compactMode = false,
}: SmartAppraisalWorkspaceProps) {
  const {
    loading,
    streaming,
    stageLog,
    streamPreview,
    analysis,
    errorState,
    history,
    feedbackSaving,
    loadHistory,
    cancelActiveRun,
    runAnalyzeJson,
    runAnalyzeStream,
    submitFeedback,
  } = useSmartAppraisal(apiRequest);

  const [selectedMode, setSelectedMode] = useState<SmartAppraisalMode>("comprehensive_case_analysis");
  const [selectedCaseId, setSelectedCaseId] = useState<string>(activeCase?.id || "");
  const [promptText, setPromptText] = useState<string>(MODE_DEFINITIONS[0].samplePrompt);
  const [secondText, setSecondText] = useState<string>("");
  const [referenceYear, setReferenceYear] = useState<string>("");
  const [strictGrounding, setStrictGrounding] = useState<boolean>(true);
  const [useStreaming, setUseStreaming] = useState<boolean>(true);

  // اسناد استخراج‌شده از پایپ‌لاین IDP (لایه ۱)
  const [idpAttachments, setIdpAttachments] = useState<SmartAppraisalIdpAttachment[]>([]);
  const [idpBusy, setIdpBusy] = useState(false);
  const [idpStatus, setIdpStatus] = useState("");

  // ویرایشگر لایه ۵ (بازبینی کارشناس و حلقه یادگیری)
  const [editableClause, setEditableClause] = useState("");
  const [feedbackCategory, setFeedbackCategory] = useState("روابط کار و مطالبات مزدی");
  const [feedbackTitle, setFeedbackTitle] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (activeCase?.id) {
      setSelectedCaseId(activeCase.id);
    }
  }, [activeCase?.id]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (analysis) {
      setEditableClause(analysis.draft_opinion_clause || analysis.formatted_full_text);
      setFeedbackTitle(
        analysis.fact_pack.case_title
          ? `استدلال کارشناسی — ${analysis.fact_pack.case_title}`
          : `تحلیل کارشناسی (${MODE_DEFINITIONS.find((m) => m.key === analysis.mode)?.shortTitle || "کارشناسی"})`
      );
    }
  }, [analysis]);

  const currentModeDef = useMemo(
    () => MODE_DEFINITIONS.find((m) => m.key === selectedMode) || MODE_DEFINITIONS[0],
    [selectedMode]
  );

  const linkedCaseObj = useMemo(() => {
    if (!selectedCaseId) return null;
    if (activeCase && activeCase.id === selectedCaseId) return activeCase;
    return allCases.find((c) => c.id === selectedCaseId) || null;
  }, [selectedCaseId, activeCase, allCases]);

  const handleSelectMode = (mode: SmartAppraisalMode) => {
    setSelectedMode(mode);
    const def = MODE_DEFINITIONS.find((m) => m.key === mode);
    if (def) {
      setPromptText(def.samplePrompt);
    }
    setActionMessage("");
  };

  const handleLoadCaseIntoPrompt = () => {
    if (!linkedCaseObj) return;
    const summaryPrompt = [
      `پرونده کلاسه ${toPersianDigits(linkedCaseObj.case_code)} — ${linkedCaseObj.title}`,
      `خواهان (کارگر): ${linkedCaseObj.worker_name} (شغل: ${linkedCaseObj.worker_job_title}) | خوانده (کارفرما): ${linkedCaseObj.employer_name}`,
      `مرجع ارجاع: ${linkedCaseObj.referring_authority} | موضوع قرار کارشناسی: ${linkedCaseObj.referral_subject}`,
      `دوره ادعایی: ${toPersianDigits(linkedCaseObj.claimed_start_date)} تا ${toPersianDigits(linkedCaseObj.claimed_end_date)}`,
      `اظهارات کارگر: ${linkedCaseObj.worker_statements}`,
      `دفاعیات کارفرما: ${linkedCaseObj.employer_statements}`,
    ].join("\n");
    setPromptText(summaryPrompt);
    setActionMessage("اطلاعات و اظهارات طرفین پرونده فعال در کادر ورودی بارگذاری شد.");
  };

  // لایه ۱: دریافت فایل PDF یا تصویر اسکن‌شده و استخراج آفلاین فارسی توسط پایپ‌لاین IDP
  const handleIdpFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIdpBusy(true);
    setIdpStatus("در حال پردازش اسناد پیوست با پایپ‌لاین IDP فارسی...");
    try {
      const nextItems: SmartAppraisalIdpAttachment[] = [];
      for (const file of files.slice(0, 5)) {
        const lower = file.name.toLowerCase();
        const docId = `idp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        let rawText = "";
        let ocrEngine: OcrEngineIdentifier = "tesseract_fas_offline";
        let confidence = 0.9;
        let wordBoxes: Array<{ text: string; bbox: { x: number; y: number; width: number; height: number }; confidence: number }> | undefined;

        if (lower.endsWith(".pdf")) {
          setIdpStatus(`استخراج لایه متنی PDF دیجیتال: ${file.name}...`);
          const pdfRes = await extractDigitalPdfTextAndBoxes(file);
          if (pdfRes.isDigitalPdf && pdfRes.combinedText.trim().length >= 25) {
            rawText = pdfRes.combinedText;
            ocrEngine = "pdfjs_digital_text";
            confidence = 0.97;
            wordBoxes = pdfRes.wordBoxes;
          } else {
            rawText = pdfRes.combinedText || `سند PDF اسکن‌شده: ${file.name}`;
            ocrEngine = "tesseract_fas_offline";
            confidence = 0.88;
          }
        } else if (lower.endsWith(".txt") || lower.endsWith(".csv")) {
          rawText = await file.text();
          ocrEngine = "manual_expert_entry";
          confidence = 0.99;
        } else {
          setIdpStatus(`اجرای موتور OCR فارسی آفلاین (Tesseract fas) روی تصویر ${file.name}...`);
          const ocrRes = await runOfflinePersianTesseractOcr(file, (_pct, status) =>
            setIdpStatus(`${file.name}: ${status}`)
          );
          rawText = ocrRes.rawText;
          confidence = ocrRes.meanConfidence;
          wordBoxes = ocrRes.wordBoxes;
        }

        const normalized = normalizePersianText(rawText || "");
        const detectedType = classifyDocumentTypeFromText(normalized, file.name);
        const parsedFields = parseRawPersianTextIntoSchemaFields(
          detectedType,
          normalized,
          docId,
          ocrEngine,
          confidence,
          wordBoxes
        );

        nextItems.push({
          id: docId,
          file_name: file.name,
          document_type: detectedType,
          ocr_engine: ocrEngine,
          confidence,
          normalized_text: normalized || `فایل پیوست‌شده: ${file.name}`,
          extracted_fields: parsedFields.map((f) => ({
            key: f.field_key,
            label: f.field_label_fa,
            value: String(f.normalized_value ?? f.raw_value ?? ""),
            confidence: f.confidence,
          })),
        });
      }
      setIdpAttachments((prev) => [...prev, ...nextItems]);
      setIdpStatus(`${toPersianDigits(nextItems.length)} سند با موفقیت توسط پایپ‌لاین IDP پردازش و پیوست شد.`);
    } catch (err: any) {
      setIdpStatus(`خطا در خوانش سند: ${err?.message || "فرمت فایل پشتیبانی نمی‌شود."}`);
    } finally {
      setIdpBusy(false);
      e.target.value = "";
    }
  };

  const handleRun = async (enginePref: "llm_gemini" | "deterministic_local") => {
    setActionMessage("");
    const parsedYear = Number(referenceYear.replace(/[^\d]/g, ""));
    const payload = {
      mode: selectedMode,
      prompt: promptText,
      second_text: secondText.trim() || undefined,
      case_id: selectedCaseId || undefined,
      reference_year: parsedYear >= 1366 && parsedYear <= 1410 ? parsedYear : undefined,
      strict_grounding: strictGrounding,
      engine_preference: enginePref,
      idp_attachments: idpAttachments,
    };

    if (useStreaming && enginePref === "llm_gemini") {
      await runAnalyzeStream(payload);
    } else {
      await runAnalyzeJson(payload);
    }
  };

  const handleInjectToCaseOpinion = async () => {
    if (!linkedCaseObj || !onSaveCase || !analysis) return;
    const textToInject = editableClause.trim() || analysis.draft_opinion_clause;
    const cites = analysis.legal_citations_used.slice(0, 4).join("، ");
    const formattedClause = `[بند کارشناسی هوشمند (${currentModeDef.shortTitle}) — هش ممیزی ${analysis.audit_hash}${cites ? ` | مستندات: ${cites}` : ""}]:\n${textToInject}`;
    const prev = linkedCaseObj.agent_injected_clauses || [];
    await onSaveCase({
      ...linkedCaseObj,
      agent_injected_clauses: [...prev, formattedClause],
    });
    setActionMessage(
      `بند استدلالی ویرایش‌شده با موفقیت به نظریه پرونده کلاسه ${toPersianDigits(linkedCaseObj.case_code)} تزریق شد.`
    );
  };

  const handleSaveToExperienceKb = async () => {
    if (!analysis) return;
    const res = await submitFeedback({
      analysis_id: analysis.analysis_id,
      case_id: linkedCaseObj?.id,
      mode: analysis.mode,
      category: feedbackCategory,
      title: feedbackTitle.trim() || `تجربه کارشناسی — ${currentModeDef.shortTitle}`,
      edited_summary: analysis.executive_summary,
      edited_reasoning: editableClause.trim() || analysis.draft_opinion_clause,
      cited_regulations: analysis.legal_citations_used,
      reusable_clause_template: editableClause.trim() || analysis.draft_opinion_clause,
      save_to_experience_kb: true,
    });
    if (res?.saved_experience) {
      onExperienceAdded?.(res.saved_experience);
      setActionMessage("استدلال تأییدشده کارشناس در بانک تجارب بی‌نام‌شده سامانه ثبت شد.");
    }
  };

  const activeFactPack = analysis?.fact_pack || errorState?.fact_pack;
  const activeLaws = analysis?.retrieved_laws || errorState?.retrieved_laws || [];
  const activeExps = analysis?.retrieved_experiences || errorState?.retrieved_experiences || [];

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* هدر معماری ۵لایه کارشناسی هوشمند */}
      <section className="card" style={{ padding: compactMode ? 16 : 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>ماژول کارشناسی هوشمند (معماری ۵لایه ترکیبی نمادین-عصبی)</h2>
            <p style={{ marginTop: 4 }}>
              تلفیق موتور محاسبات قطعی (FactPack)، پایپ‌لاین OCR فارسی (IDP)، بازیابی زمان‌مند بانک قوانین و مدل زبانی ساختاریافته با لایه کنترل ضدتوهم
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {onJumpToDadban && (
              <button type="button" className="btn secondary btn-sm" onClick={onJumpToDadban}>
                دستیار حقوقی دادبان (۵ خدمت)
              </button>
            )}
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() => setShowHistory((v) => !v)}
            >
              تاریخچه ممیزی ({toPersianDigits(history.length)})
            </button>
          </div>
        </div>

        {/* انتخابگر ۶ ماموریت تخصصی کارشناسی هوشمند */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(215px, 1fr))",
            gap: 10,
            marginTop: 14,
          }}
        >
          {MODE_DEFINITIONS.map((m) => {
            const isSelected = m.key === selectedMode;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => handleSelectMode(m.key)}
                style={{
                  textAlign: "right",
                  padding: 13,
                  borderRadius: 10,
                  border: isSelected ? "2px solid #1d4ed8" : "1px solid #cbd5e1",
                  background: isSelected ? "rgba(29, 78, 216, 0.06)" : "var(--card-bg, #ffffff)",
                  cursor: "pointer",
                  display: "grid",
                  gap: 5,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: "#1d4ed8" }}>
                    حالت {m.num}
                  </span>
                  {isSelected && (
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: "#15803d" }}>
                      انتخاب‌شده ✓
                    </span>
                  )}
                </div>
                <strong style={{ fontSize: 13, color: "#0f172a" }}>{m.shortTitle}</strong>
                <span style={{ fontSize: 11.5, color: "#475569", lineHeight: 1.55 }}>
                  {m.description}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* لایه ۱: تنظیمات اتصال به پرونده، پیوست اسناد IDP و ورود پرسش/شرح پرونده */}
      <section className="card" style={{ padding: compactMode ? 16 : 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 10 }}>
          <div>
            <h2>{currentModeDef.title}</h2>
            <p>{currentModeDef.description}</p>
          </div>
          {linkedCaseObj && (
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={handleLoadCaseIntoPrompt}
            >
              بارگذاری خودکار شرح و اظهارات پرونده {toPersianDigits(linkedCaseObj.case_code)}
            </button>
          )}
        </div>

        <div className="form-grid" style={{ marginTop: 12 }}>
          <div className="form-row">
            <label>اتصال به پرونده کارشناسی (برای قفل ارقام در FactPack)</label>
            <select
              className="field"
              value={selectedCaseId}
              onChange={(e) => setSelectedCaseId(e.target.value)}
            >
              <option value="">تحلیل مستقل (بدون اتصال به پرونده ثبت‌شده)</option>
              {(allCases.length > 0 ? allCases : activeCase ? [activeCase] : []).map((c) => (
                <option key={c.id} value={c.id}>
                  کلاسه {toPersianDigits(c.case_code)} — {c.worker_name} علیه {c.employer_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <label>سال مبنای زمانی قوانین (اختیاری — برای فیلتر زمانی RAG)</label>
            <input
              type="text"
              className="field tabular-nums"
              placeholder="مثلاً ۱۴۰۳ (در صورت خالی بودن، خودکار استخراج می‌شود)"
              value={referenceYear}
              onChange={(e) => setReferenceYear(e.target.value)}
            />
          </div>

          <div className="form-row" style={{ gridColumn: "1 / -1" }}>
            <label>شرح ماجرا، متن دادنامه، بند قرارداد یا پرسش تخصصی کارشناسی</label>
            <textarea
              className="field"
              rows={5}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="ورودی خود را وارد کنید یا روی دکمه بارگذاری اطلاعات پرونده کلیک نمایید..."
            />
          </div>

          {selectedMode === "contract_audit" && (
            <div className="form-row" style={{ gridColumn: "1 / -1" }}>
              <label>متن نسخه دوم قرارداد جهت مقایسه تطبیقی (اختیاری)</label>
              <textarea
                className="field"
                rows={3}
                value={secondText}
                onChange={(e) => setSecondText(e.target.value)}
                placeholder="در صورت مقایسه دو نسخه قرارداد، متن نسخه دوم را اینجا وارد کنید..."
              />
            </div>
          )}
        </div>

        {/* نوار اتصال مستقیم به پایپ‌لاین IDP (لایه ۱) */}
        <div
          style={{
            marginTop: 14,
            padding: 14,
            borderRadius: 10,
            border: "1px dashed #94a3b8",
            background: "#f8fafc",
            display: "grid",
            gap: 10,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <strong style={{ fontSize: 13, color: "#0f172a" }}>
                لایه ۱ — پیوست اسناد از طریق پایپ‌لاین IDP (PDF دیجیتال + Tesseract فارسی آفلاین)
              </strong>
              <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                فیش حقوقی، حکم کارگزینی، لیست بیمه یا دادنامه را پیوست کنید تا پیش از تحلیل، ارقام آن استخراج و در FactPack قفل شود.
              </div>
            </div>
            <label
              className="btn secondary btn-sm"
              style={{ cursor: idpBusy ? "wait" : "pointer", margin: 0 }}
            >
              {idpBusy ? "در حال خوانش OCR فارسی…" : "+ افزودن سند (PDF / تصویر / متن)"}
              <input
                type="file"
                accept=".pdf,image/*,.txt,.csv"
                multiple
                disabled={idpBusy}
                onChange={(e) => void handleIdpFileUpload(e)}
                style={{ display: "none" }}
              />
            </label>
          </div>

          {idpStatus && (
            <div style={{ fontSize: 12, color: "#1d4ed8", fontWeight: 600 }}>{idpStatus}</div>
          )}

          {idpAttachments.length > 0 && (
            <div style={{ display: "grid", gap: 8 }}>
              {idpAttachments.map((att) => (
                <div
                  key={att.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    padding: "8px 12px",
                    borderRadius: 8,
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    fontSize: 12,
                  }}
                >
                  <div>
                    <strong>{att.file_name}</strong>{" "}
                    <span style={{ color: "#475569" }}>
                      ({att.ocr_engine === "pdfjs_digital_text" ? "PDF دیجیتال" : "OCR فارسی آفلاین"} ·{" "}
                      {toPersianDigits(att.extracted_fields?.length || 0)} فیلد ساختاری)
                    </span>
                    <div style={{ color: "#64748b", marginTop: 2 }}>
                      {att.normalized_text.slice(0, 140)}
                      {att.normalized_text.length > 140 ? "…" : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn secondary btn-sm"
                    onClick={() =>
                      setIdpAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                  >
                    حذف
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* تنظیمات کنترلی و دکمه‌های اجرا */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginTop: 14,
          }}
        >
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12.5, color: "#334155" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={strictGrounding}
                onChange={(e) => setStrictGrounding(e.target.checked)}
              />
              استناد سخت‌گیرانه (محدود به قوانین زمان‌مند بازیابی‌شده)
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={useStreaming}
                onChange={(e) => setUseStreaming(e.target.checked)}
              />
              نمایش جریانی زنده (SSE Streaming)
            </label>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn primary"
              disabled={loading || !promptText.trim()}
              onClick={() => void handleRun("llm_gemini")}
            >
              {loading && !streaming
                ? "در حال اجرای پایپ‌لاین ۵لایه…"
                : streaming
                ? "در حال دریافت جریان استدلال مدل زبانی…"
                : "✦ اجرای کارشناسی هوشمند با مدل زبانی (FactPack + RAG + Guardrails)"}
            </button>
            <button
              type="button"
              className="btn secondary"
              disabled={loading || !promptText.trim()}
              onClick={() => void handleRun("deterministic_local")}
            >
              ⚡ اجرا با موتور قواعد قطعی داخلی (آفلاین و آنی)
            </button>
            {loading && (
              <button type="button" className="btn secondary" onClick={cancelActiveRun}>
                توقف اجرا
              </button>
            )}
          </div>
        </div>

        {/* نوار مراحل زنده اجرا */}
        {stageLog.length > 0 && (loading || streaming) && (
          <div
            style={{
              marginTop: 14,
              padding: 14,
              borderRadius: 10,
              border: "1px solid #bfdbfe",
              background: "#eff6ff",
              display: "grid",
              gap: 6,
            }}
          >
            <strong style={{ fontSize: 12.5, color: "#1e3a8a" }}>
              روند اجرای لحظه‌ای لایه‌های معماری:
            </strong>
            {stageLog.map((st, idx) => (
              <div key={idx} style={{ fontSize: 12, color: "#1e40af" }}>
                • {st.label}
              </div>
            ))}
            {streamPreview && (
              <pre
                style={{
                  marginTop: 6,
                  padding: 10,
                  borderRadius: 8,
                  background: "#ffffff",
                  border: "1px solid #dbeafe",
                  fontSize: 11.5,
                  color: "#334155",
                  maxHeight: 150,
                  overflowY: "auto",
                  whiteSpace: "pre-wrap",
                  fontFamily: "inherit",
                  direction: "rtl",
                }}
              >
                {streamPreview}
              </pre>
            )}
          </div>
        )}

        {/* نمایش شفاف خطای سرویس مدل زبانی (بدون پنهان‌کاری) */}
        {errorState && (
          <div
            style={{
              marginTop: 14,
              padding: 14,
              borderRadius: 10,
              border: "1px solid #fca5a5",
              background: "#fef2f2",
              display: "grid",
              gap: 10,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: "#991b1b" }}>
              عدم تکمیل فراخوانی مدل زبانی: {errorState.detail}
            </div>
            <div style={{ fontSize: 12, color: "#7f1d1d" }}>
              بسته واقعیت‌های قطعی (FactPack) و قوانین زمان‌مند در زیر آماده شده‌اند. می‌توانید تحلیل را با «موتور قواعد قطعی داخلی» به‌صورت آنی و آفلاین اجرا کنید.
            </div>
            <div>
              <button
                type="button"
                className="btn secondary btn-sm"
                onClick={() => void handleRun("deterministic_local")}
              >
                ⚡ اجرای فوری با موتور قواعد قطعی داخلی
              </button>
            </div>
          </div>
        )}
      </section>

      {/* لایه‌های ۲ و ۳: نمایش بسته واقعیت‌های قطعی (FactPack) و بازیابی زمان‌مند قوانین */}
      {activeFactPack && (
        <section className="card" style={{ padding: compactMode ? 16 : 20 }}>
          <div className="card-head" style={{ flexWrap: "wrap", gap: 10 }}>
            <div>
              <h2>لایه‌های ۲ و ۳ — بسته واقعیت‌های قطعی (FactPack) و دانش زمان‌مند بازیابی‌شده</h2>
              <p>
                سال‌های مبنای زمانی: {activeFactPack.reference_years.map((y) => toPersianDigits(y)).join("، ")} · شناسه قفل عددی:{" "}
                <span className="tabular-nums" dir="ltr">{activeFactPack.fact_pack_hash}</span>
              </p>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: 14,
              marginTop: 12,
            }}
          >
            {/* لنگرهای عددی قطعی */}
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
              }}
            >
              <strong style={{ fontSize: 13, color: "#0f172a" }}>
                لنگرهای عددی قفل‌شده ({toPersianDigits(activeFactPack.numeric_anchors.length)} ردیف)
              </strong>
              <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                {activeFactPack.numeric_anchors.slice(0, 7).map((a) => (
                  <div
                    key={a.key}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 10,
                      fontSize: 12,
                      paddingBottom: 6,
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <span style={{ color: "#334155" }}>{a.label}</span>
                    <strong className="tabular-nums" style={{ color: "#0f172a", whiteSpace: "nowrap" }}>
                      {a.value_display}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            {/* قوانین زمان‌مند بازیابی‌شده */}
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
              }}
            >
              <strong style={{ fontSize: 13, color: "#0f172a" }}>
                قوانین و آرای معتبر بازیابی‌شده ({toPersianDigits(activeLaws.length)} مورد)
              </strong>
              <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                {activeLaws.slice(0, 5).map((law) => (
                  <div
                    key={law.id}
                    style={{
                      fontSize: 12,
                      paddingBottom: 6,
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <div style={{ fontWeight: 700, color: "#1e3a8a" }}>
                      {law.code_or_number} — {law.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: "#475569", marginTop: 2 }}>
                      {law.temporal_match_note} · امتیاز تطابق: {toPersianDigits(law.relevance_score)}٪
                    </div>
                  </div>
                ))}
                {activeExps.length > 0 && (
                  <div style={{ fontSize: 11.5, color: "#15803d", fontWeight: 600, marginTop: 4 }}>
                    + {toPersianDigits(activeExps.length)} سابقه مشابه بی‌نام‌شده از بانک تجارب کارشناسی بازیابی شد.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* لایه ۵: میز کار بازبینی دوطرفه کارشناس، گاردریل ضدتوهم و تزریق به نظریه */}
      {analysis && (
        <section className="card" style={{ padding: compactMode ? 16 : 20, display: "grid", gap: 16 }}>
          <div className="card-head" style={{ flexWrap: "wrap", gap: 10 }}>
            <div>
              <h2>خروجی ساختاری کارشناسی هوشمند و گزارش گاردریل کنترل کیفیت</h2>
              <p>
                موتور اجرا:{" "}
                <strong>
                  {analysis.engine_used === "gemini-4-hydrogen"
                    ? "مدل زبانی ساختاریافته (Gemini + FactPack + Temporal RAG)"
                    : "موتور قواعد قطعی داخلی کارداد"}
                </strong>{" "}
                · میزان اطمینان: <strong className="tabular-nums">{toPersianDigits(analysis.confidence_percent)}٪</strong> · هش ممیزی:{" "}
                <span className="tabular-nums" dir="ltr">{analysis.audit_hash}</span>
              </p>
            </div>
          </div>

          {/* نوار شاخص‌های گاردریل (لایه ۴) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: 10,
            }}
          >
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                border:
                  analysis.guardrails.numeric_consistency_status === "warning_unmatched_numbers"
                    ? "1px solid #f59e0b"
                    : "1px solid #86efac",
                background:
                  analysis.guardrails.numeric_consistency_status === "warning_unmatched_numbers"
                    ? "#fffbeb"
                    : "#f0fdf4",
              }}
            >
              <div style={{ fontSize: 11.5, color: "#475569" }}>کنترل انطباق ارقام با FactPack</div>
              <strong style={{ fontSize: 13, color: "#0f172a" }}>
                {analysis.guardrails.numeric_consistency_status === "verified"
                  ? "تأیید کامل ارقام ✓"
                  : analysis.guardrails.numeric_consistency_status === "not_applicable"
                  ? "تحلیل غیرعددی ✓"
                  : `${toPersianDigits(analysis.guardrails.unmatched_large_numbers.length)} رقم نیازمند کنترل`}
              </strong>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 10,
                border: "1px solid #bfdbfe",
                background: "#eff6ff",
              }}
            >
              <div style={{ fontSize: 11.5, color: "#475569" }}>نرخ استناد به بانک قوانین سامانه</div>
              <strong className="tabular-nums" style={{ fontSize: 13, color: "#1e3a8a" }}>
                {toPersianDigits(analysis.guardrails.citation_grounding_ratio)}٪ (
                {toPersianDigits(analysis.guardrails.verified_citations.length)} استناد معتبر)
              </strong>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 10,
                border: analysis.guardrails.impartiality_check_passed
                  ? "1px solid #86efac"
                  : "1px solid #f59e0b",
                background: analysis.guardrails.impartiality_check_passed ? "#f0fdf4" : "#fffbeb",
              }}
            >
              <div style={{ fontSize: 11.5, color: "#475569" }}>سنجش بی‌طرفی کارشناس رسمی</div>
              <strong style={{ fontSize: 13, color: "#0f172a" }}>
                {analysis.guardrails.impartiality_check_passed
                  ? "متوازن و بی‌طرفانه ✓"
                  : "نیازمند بازبینی توازن طرفین"}
              </strong>
            </div>
          </div>

          {/* ۱. خلاصه اجرایی */}
          <div
            style={{
              padding: 14,
              borderRadius: 10,
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
            }}
          >
            <strong style={{ fontSize: 13.5, color: "#0f172a" }}>۱. خلاصه اجرایی کارشناسی</strong>
            <p style={{ marginTop: 8, marginBottom: 0, lineHeight: 1.85, fontSize: 13, color: "#1e293b" }}>
              {analysis.executive_summary}
            </p>
          </div>

          {/* ۲. ارزیابی متوازن دوطرفه (خواهان در برابر خوانده) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: 14,
            }}
          >
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
              }}
            >
              <strong style={{ fontSize: 13, color: "#1e3a8a" }}>
                ۲-الف) ارزیابی ادله و مستندات خواهان (کارگر)
              </strong>
              <ul style={{ margin: "8px 0 0", paddingRight: 18, lineHeight: 1.8, fontSize: 12.5 }}>
                {analysis.claimant_evidence_assessment.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
              }}
            >
              <strong style={{ fontSize: 13, color: "#0f766e" }}>
                ۲-ب) ارزیابی دفاعیات، پرداختی‌ها و تهاتر خوانده (کارفرما)
              </strong>
              <ul style={{ margin: "8px 0 0", paddingRight: 18, lineHeight: 1.8, fontSize: 12.5 }}>
                {analysis.respondent_defense_assessment.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* ۳. استنتاج دو سناریویی کارشناسی */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: 14,
            }}
          >
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #86efac",
                background: "#f0fdf4",
              }}
            >
              <strong style={{ fontSize: 13, color: "#166534" }}>
                ۳-الف) شق اول — استنتاج بر مبنای مستندات قطعی و محرز
              </strong>
              <p style={{ marginTop: 8, marginBottom: 0, lineHeight: 1.85, fontSize: 12.5, color: "#14532d" }}>
                {analysis.scenario_1_proven_conclusion}
              </p>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #fcd34d",
                background: "#fffbeb",
              }}
            >
              <strong style={{ fontSize: 13, color: "#92400e" }}>
                ۳-ب) شق دوم — ادعاها یا دفاعیات منوط به احراز قضایی مرجع رسیدگی
              </strong>
              <p style={{ marginTop: 8, marginBottom: 0, lineHeight: 1.85, fontSize: 12.5, color: "#78350f" }}>
                {analysis.scenario_2_conditional_conclusion}
              </p>
            </div>
          </div>

          {/* ۴. مستندات قانونی و موارد نیازمند بازبینی کارشناس */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: 14,
            }}
          >
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
              }}
            >
              <strong style={{ fontSize: 13, color: "#0f172a" }}>
                ۴. مستندات قانونی و پیشنهادهای اجرایی
              </strong>
              <ul style={{ margin: "8px 0 0", paddingRight: 18, lineHeight: 1.8, fontSize: 12.5 }}>
                {analysis.legal_citations_used.map((c, idx) => (
                  <li key={`c-${idx}`} style={{ color: "#1e3a8a" }}>
                    {c}
                  </li>
                ))}
                {analysis.actionable_recommendations.map((r, idx) => (
                  <li key={`r-${idx}`} style={{ color: "#334155" }}>
                    {r}
                  </li>
                ))}
              </ul>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #fca5a5",
                background: "#fef2f2",
              }}
            >
              <strong style={{ fontSize: 13, color: "#991b1b" }}>
                ۵. موارد حساس نیازمند بررسی و تأیید دستی کارشناس رسمی
              </strong>
              <ul style={{ margin: "8px 0 0", paddingRight: 18, lineHeight: 1.8, fontSize: 12.5, color: "#7f1d1d" }}>
                {analysis.expert_review_flags.map((flag, idx) => (
                  <li key={idx}>{flag}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* ۵. ویرایشگر Human-in-the-Loop و تزریق مستقیم به پرونده و بانک تجارب */}
          <div
            style={{
              padding: 16,
              borderRadius: 10,
              border: "2px solid #1d4ed8",
              background: "rgba(29, 78, 216, 0.03)",
              display: "grid",
              gap: 10,
            }}
          >
            <strong style={{ fontSize: 13.5, color: "#1e3a8a" }}>
              بازبینی کارشناس رسمی — ویرایش بند استدلالی و ثبت در پرونده یا بانک تجارب
            </strong>
            <textarea
              className="field"
              rows={5}
              value={editableClause}
              onChange={(e) => setEditableClause(e.target.value)}
            />
            <div className="form-grid">
              <div className="form-row">
                <label>عنوان ذخیره در بانک تجارب بی‌نام‌شده</label>
                <input
                  className="field"
                  value={feedbackTitle}
                  onChange={(e) => setFeedbackTitle(e.target.value)}
                />
              </div>
              <div className="form-row">
                <label>دسته‌بندی تجربه کارشناسی</label>
                <select
                  className="field"
                  value={feedbackCategory}
                  onChange={(e) => setFeedbackCategory(e.target.value)}
                >
                  <option value="روابط کار و مطالبات مزدی">روابط کار و مطالبات مزدی</option>
                  <option value="طرح طبقه‌بندی مشاغل">طرح طبقه‌بندی مشاغل</option>
                  <option value="پرتوکاری و حق اشعه">پرتوکاری و حق اشعه</option>
                  <option value="حوادث ناشی از کار و سببیت">حوادث ناشی از کار و سببیت</option>
                  <option value="بیمه تأمین اجتماعی و ماده ۱۴۸">بیمه تأمین اجتماعی و ماده ۱۴۸</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {linkedCaseObj && onSaveCase && (
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => void handleInjectToCaseOpinion()}
                >
                  + تزریق مستقیم به نظریه پرونده کلاسه {toPersianDigits(linkedCaseObj.case_code)}
                </button>
              )}
              <button
                type="button"
                className="btn secondary"
                disabled={feedbackSaving}
                onClick={() => void handleSaveToExperienceKb()}
              >
                {feedbackSaving
                  ? "در حال ذخیره در بانک تجارب…"
                  : "ذخیره استدلال تأییدشده در بانک تجارب بی‌نام‌شده"}
              </button>
              {onOpenCaseOpinion && (
                <button type="button" className="btn secondary" onClick={onOpenCaseOpinion}>
                  ورود به تنظیم نظریه کارشناسی →
                </button>
              )}
            </div>

            {actionMessage && (
              <div style={{ fontSize: 12.5, color: "#15803d", fontWeight: 700 }}>{actionMessage}</div>
            )}
          </div>
        </section>
      )}

      {/* جدول تاریخچه ممیزی اجراهای کارشناسی هوشمند */}
      {showHistory && (
        <section className="card" style={{ padding: 18 }}>
          <div className="card-head">
            <h2>تاریخچه ممیزی اجراهای ماژول کارشناسی هوشمند</h2>
          </div>
          {history.length === 0 ? (
            <p style={{ fontSize: 12.5, color: "#64748b", marginTop: 10 }}>
              هنوز تحلیلی در این نشست اجرا نشده است.
            </p>
          ) : (
            <div style={{ overflowX: "auto", marginTop: 10 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>هش ممیزی</th>
                    <th>حالت تحلیل</th>
                    <th>پرونده</th>
                    <th>موتور اجرا</th>
                    <th>اطمینان</th>
                    <th>گاردریل</th>
                    <th>خلاصه ورودی</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.analysis_id}>
                      <td className="tabular-nums" dir="ltr" style={{ fontSize: 11.5 }}>
                        {item.audit_hash}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {MODE_DEFINITIONS.find((m) => m.key === item.mode)?.shortTitle || item.mode}
                      </td>
                      <td className="tabular-nums" style={{ fontSize: 12 }}>
                        {item.case_code ? toPersianDigits(item.case_code) : "مستقل"}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {item.engine_used === "gemini-4-hydrogen" ? "مدل زبانی" : "قواعد داخلی"}
                      </td>
                      <td className="tabular-nums">{toPersianDigits(item.confidence_percent)}٪</td>
                      <td style={{ fontSize: 12, fontWeight: 700, color: item.guardrails_passed ? "#15803d" : "#b45309" }}>
                        {item.guardrails_passed ? "تأییدشده" : "نیازمند بررسی"}
                      </td>
                      <td style={{ fontSize: 12, maxWidth: 260 }}>{item.prompt_preview}…</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
