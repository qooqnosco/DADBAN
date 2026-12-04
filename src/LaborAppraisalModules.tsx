import React, { useMemo, useState } from "react";
import {
  type AccidentFactorAnalysis,
  type AccidentSceneReconstruction,
  type AccidentTypeKey,
  type AnonymizedExperienceEntry,
  type DeterministicCalculationSummary,
  type DocumentCategoryKey,
  type DocumentOutputMode,
  type LaborAppraisalCase,
  type LaborCaseDocument,
  type LegalDocType,
  type LegalValidityStatus,
  type StatutoryWageYearRow,
  type StructuredGeneratedOpinion,
  type TemporalLegalEntry,
  type YearlyClaimPeriod,
  STANDARD_EXPERIENCE_CATEGORIES,
  applyPrecedentFaultSharesToAccidentData,
  buildAnonymizedExperienceFromCase,
  computeCausalFaultShares,
  computeExpertStyleMemoryProfile,
  detectCaseDiscrepancies,
  evaluateSixDocumentCategoriesChecklist,
  extractCaseFactsFromRawPersianText,
  formatCaseCodeBreakdown,
  generateInternalRuleBasedDocument,
  generateShamsiCaseCode,
  getAccidentTypeLabel,
  getDocumentCategoryLabel,
  maskCasePiiForExternalAi,
  matchApplicableLegalKbWithTfIdf,
  matchPrecedentsAndStyleForCase,
  predictCounterPartyObjectionsAndRebuttals,
  runAgentCrossExaminationAudit,
  runDeterministicLaborCalculations,
} from "./laborAppraisalData";
import {
  exportStyledExcelXlsx,
  exportStyledPdfReport,
  printStyledTableReport,
} from "./excelExportAndPriorityFilter";
import {
  normalizeToEnglishDigits,
  toPersianDigits,
} from "./ToolsWidgetsModule";
import {
  DadbanAiHubView,
  JobClassificationAndIndustryCoefficientsView,
  SmartDocumentScannerCard,
  TripleModeAndMonthlySummarySection,
} from "./DadbanAndJobClassificationViews";
import { SimpleGuidedCaseWorkspace } from "./SimpleGuidedCaseWorkspace";
import { SmartAppraisalWorkspace } from "./smartAppraisal/SmartAppraisalWorkspace";

function PersianNumberInput({
  value,
  onChangeValue,
  className = "field tabular-nums",
  style,
  disabled,
  placeholder,
}: {
  value: number | string;
  onChangeValue: (num: number) => void;
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <input
      type="text"
      inputMode="decimal"
      disabled={disabled}
      className={className}
      style={style}
      placeholder={placeholder ? toPersianDigits(placeholder) : undefined}
      value={toPersianDigits(value ?? "")}
      onChange={(e) => {
        const raw = normalizeToEnglishDigits(e.target.value)
          .replace(/[٫،/]/g, ".")
          .replace(/[^\d.-]/g, "");
        const parsed = raw === "" || raw === "-" ? 0 : Number(raw);
        if (!Number.isNaN(parsed)) {
          onChangeValue(parsed);
        }
      }}
    />
  );
}

// ============================================================================
// Helper: Export Official RTL Word Document (.doc HTML-OpenXML compatible)
// ============================================================================
export function downloadOfficialWordDocument(
  filename: string,
  title: string,
  subtitle: string,
  opinion: StructuredGeneratedOpinion,
  calcSummary: DeterministicCalculationSummary
) {
  const cleanName = filename.replace(/\.[^.]+$/, "") + ".doc";
  const rowsHtml = calcSummary.yearly_rows
    .map(
      (r) => `
      <tr>
        <td style="border:1px solid #94a3b8;padding:6px;text-align:center;font-weight:bold;">${toPersianDigits(r.year)}</td>
        <td style="border:1px solid #94a3b8;padding:6px;text-align:center;">${toPersianDigits(r.months_worked)} ماه (${toPersianDigits(r.days_worked)} روز)</td>
        <td style="border:1px solid #94a3b8;padding:6px;text-align:right;">${(r.base_wage_diff_annual_rial + r.seniority_diff_annual_rial + r.housing_diff_annual_rial + r.grocery_diff_annual_rial + r.child_marital_annual_rial).toLocaleString("fa-IR")}</td>
        <td style="border:1px solid #94a3b8;padding:6px;text-align:right;">${(r.radiation_diff_annual_rial + r.radiation_leave_payout_rial).toLocaleString("fa-IR")}</td>
        <td style="border:1px solid #94a3b8;padding:6px;text-align:right;">${(r.overtime_total_rial + r.night_shift_total_rial + r.shift_work_total_rial).toLocaleString("fa-IR")}</td>
        <td style="border:1px solid #94a3b8;padding:6px;text-align:right;">${(r.eidi_diff_annual_rial + r.severance_diff_annual_rial + r.unused_leave_payout_rial).toLocaleString("fa-IR")}</td>
        <td style="border:1px solid #94a3b8;padding:6px;text-align:right;font-weight:bold;background:#f1f5f9;">${r.total_worker_net_claim_rial.toLocaleString("fa-IR")}</td>
        <td style="border:1px solid #94a3b8;padding:6px;text-align:right;">${r.total_employer_insurance_obligation_rial.toLocaleString("fa-IR")}</td>
      </tr>`
    )
    .join("");

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office"
        xmlns:w="urn:schemas-microsoft-com:office:word"
        xmlns="http://www.w3.org/TR/REC-html40" lang="fa" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <style>
      body { font-family: 'B Nazanin', 'Vazirmatn', Tahoma, sans-serif; direction: rtl; text-align: right; color: #0f172a; line-height: 1.9; padding: 24px; }
      h1 { font-size: 18pt; color: #1e3a8a; margin-bottom: 4px; text-align: center; }
      h2 { font-size: 13pt; color: #1e40af; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 18px; }
      .meta-box { border: 2px solid #1e3a8a; background: #f8fafc; padding: 12px; margin-bottom: 16px; font-size: 11pt; }
      .layer-box { border: 1px solid #cbd5e1; padding: 10px 14px; margin-bottom: 12px; background: #ffffff; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10pt; direction: rtl; }
      th { background: #1e3a8a; color: #ffffff; border: 1px solid #1e3a8a; padding: 7px; text-align: center; }
      p, li { font-size: 11.5pt; text-align: justify; }
    </style>
  </head>
  <body>
    <p style="text-align:center;font-weight:bold;font-size:13pt;">بسمه تعالی</p>
    <h1>${title}</h1>
    <p style="text-align:center;color:#475569;font-size:10.5pt;margin-top:0;">${subtitle}</p>
    <div class="meta-box">
      <b>شماره پرونده:</b> ${opinion.header_metadata.case_code} &nbsp;|&nbsp;
      <b>شماره بایگانی:</b> ${opinion.header_metadata.archive_number} &nbsp;|&nbsp;
      <b>شماره و تاریخ قرار/ارجاع:</b> ${opinion.header_metadata.referral_number} (${opinion.header_metadata.referral_date})<br/>
      <b>مرجع محترم رسیدگی:</b> ${opinion.header_metadata.referring_authority}<br/>
      <b>کارگر (شاکی):</b> ${opinion.header_metadata.worker_name} &nbsp;|&nbsp;
      <b>کارفرما (خوانده):</b> ${opinion.header_metadata.employer_name}<br/>
      <b>کارشناس رسمی تنظیم‌کننده:</b> ${opinion.header_metadata.expert_name} (${opinion.header_metadata.expert_license})
    </div>

    <h2>گام اول — موضوع قرار کارشناسی / خواسته و مقدمه</h2>
    <div class="layer-box"><p>${opinion.section1_referral_and_claims.replace(/\n/g, "<br/>")}</p></div>

    <h2>گام دوم — فهرست مدارک و مستندات بررسی‌شده (لایه مفروضات مستند)</h2>
    <div class="layer-box">
      <ul>${opinion.section2_reviewed_documents.map((d) => `<li>${d}</li>`).join("")}</ul>
    </div>

    <h2>گام سوم — اظهارات طرفین (لایه تفکیک‌شده از مستندات)</h2>
    <div class="layer-box">
      <p><b>اظهارات و ادعاهای کارگر (شاکی):</b> ${opinion.section4_party_statements.worker_claim}</p>
      <p><b>اظهارات و دفاعیات کارفرما (خوانده):</b> ${opinion.section4_party_statements.employer_defense}</p>
    </div>

    <h2>گام چهارم — کشف مغایرت‌ها و نواقص مستندات پرونده</h2>
    <div class="layer-box">
      <ul>${opinion.section3_discrepancies_and_deficiencies.map((d) => `<li>${d}</li>`).join("")}</ul>
    </div>

    <h2>گام پنجم — مبانی قانونی، آیین‌نامه‌های حفاظت فنی و آرای دیوان عدالت اداری معتبر در دوره پرونده</h2>
    <div class="layer-box">
      <ul>${opinion.section5_applicable_temporal_laws.map((l) => `<li>${l}</li>`).join("")}</ul>
    </div>

    <h2>گام ششم — جدول تفصیلی موتور محاسبات ریاضی مستقل (ارقام به ریال)</h2>
    <table>
      <thead>
        <tr>
          <th>سال</th>
          <th>مدت کارکرد</th>
          <th>مابه‌التفاوت مزد، سنوات، مسکن و بن</th>
          <th>فوق‌العاده اشعه و مرخصی اشعه</th>
          <th>اضافه‌کاری، شب‌کاری و نوبت‌کاری</th>
          <th>عیدی، سنوات پایان کار و مرخصی</th>
          <th>جمع خالص مطالبات کارگر (ریال)</th>
          <th>تکلیف حق بیمه ماده ۱۴۸ (ریال)</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
      <tfoot>
        <tr style="background:#e2e8f0;font-weight:bold;">
          <td colspan="6" style="border:1px solid #94a3b8;padding:8px;text-align:left;">جمع کل مطالبات خالص کارگر شاکی (ریال / تومان):</td>
          <td style="border:1px solid #94a3b8;padding:8px;text-align:right;">${calcSummary.totals.grand_total_worker_claim_rial.toLocaleString("fa-IR")} ریال<br/>(${calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان)</td>
          <td style="border:1px solid #94a3b8;padding:8px;text-align:right;">${calcSummary.totals.grand_total_insurance_obligation_rial.toLocaleString("fa-IR")} ریال</td>
        </tr>
      </tfoot>
    </table>
    <div class="layer-box" style="margin-top:10px;"><p>${opinion.section6_deterministic_calculation_narrative.replace(/\n/g, "<br/>")}</p></div>

    <h2>گام هفتم — تحلیل تخصصی حادثه ناشی از کار، رابطه سببیت و سهم عوامل مؤثر</h2>
    <div class="layer-box"><p>${opinion.section7_accident_causation_narrative.replace(/\n/g, "<br/>")}</p></div>

    <h2>گام هشتم — جمع‌بندی، استنباط نهایی کارشناسی و خواسته</h2>
    <div class="layer-box" style="border:2px solid #1e3a8a;background:#f8fafc;"><p><b>${opinion.section8_final_conclusion_and_verdict.replace(/\n/g, "<br/>")}</b></p></div>

    <p style="margin-top:32px;text-align:left;font-weight:bold;">
      امضا و مهر کارشناس رسمی دادگستری<br/>
      ${opinion.header_metadata.expert_name}<br/>
      ${opinion.header_metadata.expert_license}
    </p>
  </body>
  </html>`;

  const blob = new Blob(["\ufeff", html], {
    type: "application/msword;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = cleanName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ============================================================================
// CORE 0 VIEW: لیست جامع پرونده‌ها و شاکیان (مشتریان کارشناس رسمی) (`complainants_list`)
// ============================================================================

export type CaseDetailTabKey =
  | "info"
  | "documents"
  | "calculations"
  | "job_classification"
  | "accident"
  | "opinion"
  | "ai_agent";

export function ComplainantsAndCasesListView({
  cases,
  activeCaseId,
  onSelectCaseId,
  wageTables,
  onSaveCase,
  onCreateCase,
  onOpenCase,
}: {
  cases: LaborAppraisalCase[];
  activeCaseId: string;
  onSelectCaseId: (id: string) => void;
  wageTables: StatutoryWageYearRow[];
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onCreateCase: (newCase: Partial<LaborAppraisalCase>) => Promise<void>;
  onOpenCase: (caseId: string, tab?: CaseDetailTabKey) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingComplainantId, setEditingComplainantId] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState("");

  const defaultReferralDate = "۱۴۰۵/۰۹/۱۰";
  const [newDraft, setNewDraft] = useState(() => ({
    referral_date: defaultReferralDate,
    case_code: generateShamsiCaseCode(cases, defaultReferralDate),
    archive_number: toPersianDigits(`۰۵-۹۱۲${String(cases.length + 1).padStart(2, "0")}`),
    title: "",
    case_category: "comprehensive" as LaborAppraisalCase["case_category"],
    worker_name: "",
    worker_national_id: "",
    worker_father_name: "",
    worker_phone: "",
    worker_job_title: "",
    worker_marital_status: "married" as "married" | "single",
    worker_children_count: 1,
    employer_name: "",
    employer_national_or_reg_id: "",
    employer_workshop_code: "",
    employer_address: "",
    referring_authority: "هیأت حل اختلاف اداره تعاون، کار و رفاه اجتماعی تهران",
    referral_number: "۱۴۰۵/۹۲/۱۱۰",
    referral_subject:
      "محاسبه مطالبات مزدی، سنوات، حق اشعه، مابه‌التفاوت حق بیمه ماده ۱۴۸ و بررسی فنی حادثه ناشی از کار",
    claimed_start_date: "۱۴۰۲/۰۱/۰۱",
    claimed_end_date: "۱۴۰۴/۱۲/۲۹",
    worker_statements: "",
    employer_statements: "",
  }));

  const handleOpenNewForm = () => {
    const nextCode = generateShamsiCaseCode(cases, newDraft.referral_date || defaultReferralDate);
    setNewDraft((prev) => ({
      ...prev,
      case_code: nextCode,
      archive_number: toPersianDigits(`۰۵-۹۱۲${String(cases.length + 1).padStart(2, "0")}`),
    }));
    setShowCreateForm((v) => !v);
  };

  const handleReferralDateChange = (nextDate: string) => {
    const persianDate = toPersianDigits(nextDate);
    const recomputedCode = generateShamsiCaseCode(cases, persianDate);
    setNewDraft((prev) => ({
      ...prev,
      referral_date: persianDate,
      case_code: recomputedCode,
    }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDraft.worker_name.trim() || !newDraft.employer_name.trim()) return;
    const finalCode =
      newDraft.case_code.trim() || generateShamsiCaseCode(cases, newDraft.referral_date);
    await onCreateCase({
      ...newDraft,
      case_code: toPersianDigits(finalCode),
      title:
        newDraft.title.trim() ||
        `پرونده کارشناسی مطالبات و روابط کار (${newDraft.worker_name.trim()})`,
    });
    setShowCreateForm(false);
    setNoticeText(
      `شاکی جدید «${newDraft.worker_name}» با شماره پرونده «${toPersianDigits(finalCode)}» با موفقیت ثبت شد.`
    );
    setTimeout(() => setNoticeText(""), 4500);
  };

  const enrichedRows = useMemo(() => {
    return cases.map((c) => {
      const calc = runDeterministicLaborCalculations(c, wageTables);
      const disc = detectCaseDiscrepancies(c, wageTables);
      const breakdown = formatCaseCodeBreakdown(c.case_code);
      return {
        caseItem: c,
        calc,
        discCount: disc.length,
        breakdown,
      };
    });
  }, [cases, wageTables]);

  const filteredRows = useMemo(() => {
    const q = normalizeToEnglishDigits(searchQuery).trim().toLowerCase();
    return enrichedRows.filter(({ caseItem }) => {
      if (categoryFilter !== "all" && caseItem.case_category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "all" && caseItem.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeToEnglishDigits(
        [
          caseItem.case_code,
          caseItem.archive_number,
          caseItem.worker_name,
          caseItem.worker_national_id,
          caseItem.worker_phone,
          caseItem.worker_job_title,
          caseItem.employer_name,
          caseItem.employer_workshop_code,
          caseItem.referring_authority,
          caseItem.title,
        ].join(" ")
      ).toLowerCase();
      return haystack.includes(q);
    });
  }, [enrichedRows, searchQuery, categoryFilter, statusFilter]);

  const summaryStats = useMemo(() => {
    let totalClaimToman = 0;
    let accidentCasesCount = 0;
    let readyOrApprovedCount = 0;
    for (const r of enrichedRows) {
      totalClaimToman += r.calc.totals.grand_total_worker_claim_toman;
      if (r.caseItem.accident_data || r.caseItem.case_category === "workplace_accident") {
        accidentCasesCount += 1;
      }
      if (
        r.caseItem.status === "ready_for_opinion" ||
        r.caseItem.status === "expert_approved"
      ) {
        readyOrApprovedCount += 1;
      }
    }
    return {
      totalCases: enrichedRows.length,
      totalClaimToman,
      accidentCasesCount,
      readyOrApprovedCount,
    };
  }, [enrichedRows]);

  const getCategoryLabel = (cat: LaborAppraisalCase["case_category"]) => {
    if (cat === "wage_radiation_insurance") return "حقوق، حق اشعه و بیمه";
    if (cat === "workplace_accident") return "حادثه ناشی از کار";
    return "جامع (مطالبات + حادثه)";
  };

  const getStatusLabel = (st: LaborAppraisalCase["status"]) => {
    if (st === "expert_approved") return "تأیید نهایی کارشناس";
    if (st === "ready_for_opinion") return "آماده صدور لایحه / نظریه";
    if (st === "awaiting_documents") return "در انتظار تکمیل مدارک";
    return "در حال بررسی اولیه";
  };

  const buildMasterExportOptions = () => ({
    filename: `لیست-پرونده‌ها-و-شاکیان-${toPersianDigits("۱۴۰۵")}`,
    sheetName: "لیست پرونده‌ها و شاکیان",
    title: "لیست جامع پرونده‌ها و شاکیان (مشتریان کارشناس رسمی روابط کار و دادگستری)",
    subtitle:
      "فرمول شماره پرونده: سال شمسی (۴ رقم) + ماه (۲ رقم) + شماره ردیف پرونده از آغاز سال تا پایان سال",
    headers: [
      "ردیف",
      "شماره پرونده",
      "تفکیک فرمول (سال/ماه/ردیف)",
      "نام شاکی (مشتری)",
      "کد ملی شاکی",
      "شماره تماس",
      "عنوان شغلی شاکی",
      "نام کارفرما (خوانده)",
      "کد کارگاه بیمه",
      "موضوع پرونده",
      "تاریخ ثبت/ارجاع",
      "جمع مطالبات کارگر (تومان)",
      "وضعیت",
    ],
    rows: filteredRows.map(({ caseItem, calc, breakdown }, idx) => [
      toPersianDigits(idx + 1),
      toPersianDigits(caseItem.case_code),
      `سال ${breakdown.year} | ماه ${breakdown.month} | ردیف ${breakdown.seq}`,
      caseItem.worker_name,
      toPersianDigits(caseItem.worker_national_id),
      toPersianDigits(caseItem.worker_phone),
      caseItem.worker_job_title,
      caseItem.employer_name,
      toPersianDigits(caseItem.employer_workshop_code),
      getCategoryLabel(caseItem.case_category),
      toPersianDigits(caseItem.referral_date),
      calc.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR"),
      getStatusLabel(caseItem.status),
    ]),
  });

  const draftBreakdown = formatCaseCodeBreakdown(newDraft.case_code);

  const editingCase = useMemo(
    () => cases.find((c) => c.id === editingComplainantId) || null,
    [cases, editingComplainantId]
  );

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Top KPI Cards */}
      <div className="stat-grid ta-v2-stat-grid">
        <div className="card stat-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "#64748b" }}>کل پرونده‌های ارجاعی (خواهان و خوانده)</div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, marginTop: 6, color: "#1e3a8a" }}>
            {summaryStats.totalCases.toLocaleString("fa-IR")} پرونده
          </div>
        </div>
        <div className="card stat-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "#64748b" }}>آماده صدور نظریه / تأییدشده</div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, marginTop: 6, color: "#15803d" }}>
            {summaryStats.readyOrApprovedCount.toLocaleString("fa-IR")} مورد
          </div>
        </div>
        <div className="card stat-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "#64748b" }}>پرونده‌های حوادث ناشی از کار</div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, marginTop: 6, color: "#b45309" }}>
            {summaryStats.accidentCasesCount.toLocaleString("fa-IR")} پرونده
          </div>
        </div>
        <div className="card stat-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "#64748b" }}>جمع مطالبات مستند احرازشده (تومان)</div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, marginTop: 6, color: "#0f766e" }}>
            {summaryStats.totalClaimToman.toLocaleString("fa-IR")}
          </div>
        </div>
      </div>

      {/* Header & Action Bar */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>لیست پرونده‌ها</h2>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn primary"
              onClick={handleOpenNewForm}
            >
              {showCreateForm
                ? "بستن فرم تشکیل پرونده جدید"
                : "+ تشکیل پرونده کارشناسی جدید (ثبت طرفین)"}
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => exportStyledExcelXlsx(buildMasterExportOptions())}
            >
              دریافت جدول (اکسل)
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => exportStyledPdfReport(buildMasterExportOptions())}
            >
              دریافت نسخه چاپی رسمی
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => printStyledTableReport(buildMasterExportOptions())}
            >
              چاپ لیست
            </button>
          </div>
        </div>

        {noticeText && (
          <div
            style={{
              marginTop: 12,
              padding: "10px 14px",
              borderRadius: 8,
              background: "#dcfce7",
              color: "#166534",
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            {noticeText}
          </div>
        )}

        {/* New Complainant & Case Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateSubmit}
            style={{
              marginTop: 16,
              padding: 18,
              borderRadius: 10,
              border: "2px solid #3b82f6",
              background: "rgba(59, 130, 246, 0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 14,
              }}
            >
              <h3 style={{ margin: 0 }}>
                فرم تشکیل پرونده کارشناسی جدید و ثبت مشخصات طرفین (خواهان و خوانده)
              </h3>
              <div
                style={{
                  background: "#eff6ff",
                  border: "1px solid #93c5fd",
                  padding: "6px 12px",
                  borderRadius: 8,
                  fontSize: 12.5,
                  color: "#1e3a8a",
                }}
              >
                <b>شماره پرونده خودکار بر اساس فرمول:</b>{" "}
                <span className="tabular-nums" style={{ fontWeight: 800, fontSize: 14 }}>
                  {newDraft.case_code}
                </span>{" "}
                <span>
                  (سال شمسی: <b>{draftBreakdown.year}</b> | ماه: <b>{draftBreakdown.month}</b> | ردیف از آغاز سال:{" "}
                  <b>{draftBreakdown.seq}</b>)
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gap: 16 }}>
              {/* اطلاعات پایه و مشترک پرونده (کارت خنثی) */}
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  padding: 16,
                  display: "grid",
                  gap: 12,
                }}
              >
                <strong style={{ fontSize: 13.5, color: "#334155" }}>
                  ۱. مشخصات پایه و مرجع رسیدگی پرونده
                </strong>
                <div className="form-grid">
                  <div className="form-row">
                    <label>تاریخ ثبت / ارجاع پرونده (شمسی سال/ماه/روز)</label>
                    <input
                      className="field tabular-nums"
                      style={{ background: "#ffffff" }}
                      required
                      value={newDraft.referral_date}
                      onChange={(e) => handleReferralDateChange(e.target.value)}
                      placeholder="۱۴۰۵/۰۹/۱۰"
                    />
                  </div>
                  <div className="form-row">
                    <label>شماره پرونده (سال + ماه + ردیف از آغاز سال)</label>
                    <div style={{ display: "flex", gap: 6 }}>
                      <input
                        className="field tabular-nums"
                        style={{ background: "#ffffff" }}
                        required
                        value={newDraft.case_code}
                        onChange={(e) =>
                          setNewDraft({ ...newDraft, case_code: toPersianDigits(e.target.value) })
                        }
                      />
                      <button
                        type="button"
                        className="btn secondary btn-sm"
                        title="محاسبه مجدد بر اساس فرمول"
                        onClick={() =>
                          setNewDraft({
                            ...newDraft,
                            case_code: generateShamsiCaseCode(cases, newDraft.referral_date),
                          })
                        }
                      >
                        محاسبه فرمول
                      </button>
                    </div>
                  </div>
                  <div className="form-row">
                    <label>شماره بایگانی دفتر کارشناس</label>
                    <input
                      className="field tabular-nums"
                      style={{ background: "#ffffff" }}
                      value={newDraft.archive_number}
                      onChange={(e) =>
                        setNewDraft({
                          ...newDraft,
                          archive_number: toPersianDigits(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>نوع تخصصی پرونده</label>
                    <select
                      className="field"
                      style={{ background: "#ffffff" }}
                      value={newDraft.case_category}
                      onChange={(e) =>
                        setNewDraft({
                          ...newDraft,
                          case_category: e.target.value as LaborAppraisalCase["case_category"],
                        })
                      }
                    >
                      <option value="comprehensive">
                        جامع (مطالبات مزدی، اشعه، بیمه + حادثه ناشی از کار)
                      </option>
                      <option value="wage_radiation_insurance">
                        تخصصی حقوق، سنوات، حق اشعه و تأمین اجتماعی
                      </option>
                      <option value="workplace_accident">
                        تخصصی حادثه ناشی از کار و تعیین سهم تقصیر
                      </option>
                    </select>
                  </div>
                  <div className="form-row">
                    <label>مرجع رسیدگی (اداره کار / شعبه دادگاه)</label>
                    <input
                      className="field"
                      style={{ background: "#ffffff" }}
                      value={newDraft.referring_authority}
                      onChange={(e) =>
                        setNewDraft({ ...newDraft, referring_authority: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>تاریخ شروع اشتغال</label>
                    <input
                      className="field tabular-nums"
                      style={{ background: "#ffffff" }}
                      value={newDraft.claimed_start_date}
                      onChange={(e) =>
                        setNewDraft({
                          ...newDraft,
                          claimed_start_date: toPersianDigits(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>تاریخ پایان اشتغال / حادثه</label>
                    <input
                      className="field tabular-nums"
                      style={{ background: "#ffffff" }}
                      value={newDraft.claimed_end_date}
                      onChange={(e) =>
                        setNewDraft({
                          ...newDraft,
                          claimed_end_date: toPersianDigits(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                    <label>عنوان پرونده و موضوع قرار کارشناسی</label>
                    <input
                      className="field"
                      style={{ background: "#ffffff" }}
                      required
                      value={newDraft.title}
                      onChange={(e) => setNewDraft({ ...newDraft, title: e.target.value })}
                      placeholder="مثلاً: مطالبه مابه‌التفاوت حقوق، حق اشعه ۵۰٪، سنوات و بررسی حادثه ناشی از کار"
                    />
                  </div>
                </div>
              </div>

              {/* دو کارت مجزا و هم‌تراز: خواهان (آبی ملایم) و خوانده (کهربایی ملایم) */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                  gap: 16,
                  alignItems: "stretch",
                }}
              >
                {/* کارت خواهان (کارگر) — آبی ملایم */}
                <div
                  style={{
                    background: "#f0f7ff",
                    border: "1px solid #bfdbfe",
                    borderRight: "4px solid #2563eb",
                    borderRadius: 12,
                    padding: 18,
                    display: "grid",
                    gap: 12,
                    alignContent: "start",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingBottom: 8,
                      borderBottom: "1px solid #dbeafe",
                    }}
                  >
                    <strong style={{ fontSize: 14, color: "#1e3a8a" }}>
                      ۲. مشخصات خواهان (کارگر)
                    </strong>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#1d4ed8" }}>
                      طرف اول پرونده
                    </span>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
                      gap: 12,
                    }}
                  >
                    <div className="form-row">
                      <label style={{ color: "#1e3a8a", fontWeight: 700 }}>
                        نام و نام خانوادگی خواهان (کارگر)
                      </label>
                      <input
                        className="field"
                        style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                        required
                        value={newDraft.worker_name}
                        onChange={(e) =>
                          setNewDraft({ ...newDraft, worker_name: e.target.value })
                        }
                        placeholder="نام کامل کارگر خواهان"
                      />
                    </div>
                    <div className="form-row">
                      <label style={{ color: "#1e3a8a", fontWeight: 700 }}>کد ملی خواهان</label>
                      <input
                        className="field tabular-nums"
                        style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                        required
                        value={newDraft.worker_national_id}
                        onChange={(e) =>
                          setNewDraft({
                            ...newDraft,
                            worker_national_id: toPersianDigits(e.target.value),
                          })
                        }
                        placeholder="۰۰۱۲۳۴۵۶۷۸"
                      />
                    </div>
                    <div className="form-row">
                      <label style={{ color: "#1e3a8a", fontWeight: 700 }}>نام پدر خواهان</label>
                      <input
                        className="field"
                        style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                        value={newDraft.worker_father_name}
                        onChange={(e) =>
                          setNewDraft({ ...newDraft, worker_father_name: e.target.value })
                        }
                        placeholder="نام پدر خواهان"
                      />
                    </div>
                    <div className="form-row">
                      <label style={{ color: "#1e3a8a", fontWeight: 700 }}>
                        شماره موبایل خواهان (کارگر)
                      </label>
                      <input
                        className="field tabular-nums"
                        style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                        required
                        value={newDraft.worker_phone}
                        onChange={(e) =>
                          setNewDraft({
                            ...newDraft,
                            worker_phone: toPersianDigits(e.target.value),
                          })
                        }
                        placeholder="۰۹۱۲۰۰۰۰۰۰۰"
                      />
                    </div>
                    <div className="form-row">
                      <label style={{ color: "#1e3a8a", fontWeight: 700 }}>
                        عنوان شغلی خواهان
                      </label>
                      <input
                        className="field"
                        style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                        required
                        value={newDraft.worker_job_title}
                        onChange={(e) =>
                          setNewDraft({ ...newDraft, worker_job_title: e.target.value })
                        }
                        placeholder="مثلاً: پرتوکار صنعتی / اپراتور پرس / کارگر فنی"
                      />
                    </div>
                    <div className="form-row">
                      <label style={{ color: "#1e3a8a", fontWeight: 700 }}>
                        تعداد فرزندان تحت تکفل
                      </label>
                      <PersianNumberInput
                        value={newDraft.worker_children_count}
                        onChangeValue={(num) =>
                          setNewDraft({ ...newDraft, worker_children_count: Math.max(0, num) })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* کارت خوانده (کارفرما / شرکت) — کهربایی ملایم */}
                <div
                  style={{
                    background: "#fffbeb",
                    border: "1px solid #fde68a",
                    borderRight: "4px solid #d97706",
                    borderRadius: 12,
                    padding: 18,
                    display: "grid",
                    gap: 12,
                    alignContent: "start",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingBottom: 8,
                      borderBottom: "1px solid #fef3c7",
                    }}
                  >
                    <strong style={{ fontSize: 14, color: "#92400e" }}>
                      ۳. مشخصات خوانده (کارفرما / شرکت)
                    </strong>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#b45309" }}>
                      طرف دوم پرونده
                    </span>
                  </div>
                  <div style={{ display: "grid", gap: 12 }}>
                    <div className="form-row">
                      <label style={{ color: "#92400e", fontWeight: 700 }}>
                        نام کارفرما / شرکت (خوانده)
                      </label>
                      <input
                        className="field"
                        style={{ background: "#ffffff", borderColor: "#fde68a" }}
                        required
                        value={newDraft.employer_name}
                        onChange={(e) =>
                          setNewDraft({ ...newDraft, employer_name: e.target.value })
                        }
                        placeholder="نام شرکت یا کارفرما"
                      />
                    </div>
                    <div className="form-row">
                      <label style={{ color: "#92400e", fontWeight: 700 }}>
                        کد کارگاه تأمین اجتماعی خوانده
                      </label>
                      <input
                        className="field tabular-nums"
                        style={{ background: "#ffffff", borderColor: "#fde68a" }}
                        value={newDraft.employer_workshop_code}
                        onChange={(e) =>
                          setNewDraft({
                            ...newDraft,
                            employer_workshop_code: toPersianDigits(e.target.value),
                          })
                        }
                        placeholder="کد ۱۰ رقمی کارگاه"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button type="submit" className="btn primary">
                ثبت طرفین و ایجاد پرونده با شماره {newDraft.case_code}
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={() => setShowCreateForm(false)}
              >
                انصراف
              </button>
            </div>
          </form>
        )}

        {/* Search & Filters */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
            marginTop: 16,
          }}
        >
          <div>
            <input
              className="field"
              aria-label="جستجو در پرونده‌ها"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو (شماره پرونده، نام، کد ملی، کارفرما)..."
            />
          </div>
          <div>
            <select
              className="field"
              aria-label="موضوع پرونده"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">همه موضوعات ({cases.length.toLocaleString("fa-IR")})</option>
              <option value="comprehensive">جامع (مطالبات + حادثه ناشی از کار)</option>
              <option value="wage_radiation_insurance">حقوق، سنوات، حق اشعه و تأمین اجتماعی</option>
              <option value="workplace_accident">تخصصی حادثه ناشی از کار</option>
            </select>
          </div>
          <div>
            <select
              className="field"
              aria-label="وضعیت پرونده"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="ready_for_opinion">آماده صدور لایحه / نظریه</option>
              <option value="expert_approved">تأیید نهایی کارشناس</option>
              <option value="awaiting_documents">در انتظار تکمیل مدارک</option>
              <option value="draft_analysis">در حال بررسی اولیه</option>
            </select>
          </div>
        </div>
      </section>

      {/* Master Table of Cases & Complainants */}
      <section className="card list-card">
        <div className="card-head">
          <div>
            <h2>
              جدول کل پرونده‌ها و طرفین ({filteredRows.length.toLocaleString("fa-IR")} پرونده)
            </h2>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ردیف</th>
                <th>شماره پرونده (سال+ماه+ردیف سالانه)</th>
                <th style={{ background: "#f0f7ff", color: "#1e3a8a" }}>مشخصات خواهان (کارگر)</th>
                <th style={{ background: "#f0f7ff", color: "#1e3a8a" }}>شماره تماس و شغل خواهان</th>
                <th style={{ background: "#fffbeb", color: "#92400e" }}>خوانده (کارفرما) و کد کارگاه</th>
                <th>موضوع قرار کارشناسی و مرجع رسیدگی</th>
                <th>تاریخ ثبت / ارجاع</th>
                <th>مانده محرز مستند — شق اول (تومان)</th>
                <th>وضعیت</th>
                <th>عملیات سریع کارشناسی</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map(({ caseItem, calc, discCount, breakdown }, idx) => {
                const isSelected = caseItem.id === activeCaseId;
                return (
                  <tr
                    key={caseItem.id}
                    onClick={() => onOpenCase(caseItem.id, "info")}
                    style={{
                      cursor: "pointer",
                      background: isSelected ? "rgba(37, 99, 235, 0.07)" : undefined,
                    }}
                  >
                    <td className="tabular-nums" style={{ fontWeight: 700 }}>
                      {(idx + 1).toLocaleString("fa-IR")}
                    </td>
                    <td>
                      <div style={{ display: "grid", gap: 3 }}>
                        <span
                          className="case-id tabular-nums"
                          style={{
                            fontWeight: 800,
                            fontSize: 14,
                            color: "#1e3a8a",
                          }}
                        >
                          {toPersianDigits(caseItem.case_code)}
                        </span>
                        <small style={{ fontSize: 11, color: "#475569" }}>
                          سال {breakdown.year} · ماه {breakdown.month} · ردیف {breakdown.seq}
                        </small>
                        <small style={{ fontSize: 11, color: "#64748b" }}>
                          بایگانی: {toPersianDigits(caseItem.archive_number)}
                        </small>
                      </div>
                    </td>
                    <td
                      style={{
                        background: "rgba(240, 247, 255, 0.65)",
                        borderRight: "3px solid #3b82f6",
                      }}
                    >
                      <div style={{ display: "grid", gap: 3 }}>
                        <b style={{ fontSize: 13.5, color: "#1e3a8a" }}>{caseItem.worker_name}</b>
                        <small className="tabular-nums" style={{ color: "#334155" }}>
                          کد ملی: {toPersianDigits(caseItem.worker_national_id)}
                        </small>
                        <small style={{ color: "#475569" }}>
                          نام پدر: {caseItem.worker_father_name || "—"}
                        </small>
                      </div>
                    </td>
                    <td style={{ background: "rgba(240, 247, 255, 0.4)" }}>
                      <div style={{ display: "grid", gap: 3 }}>
                        <span className="tabular-nums" style={{ fontWeight: 700, color: "#1e3a8a" }}>
                          {toPersianDigits(caseItem.worker_phone)}
                        </span>
                        <small style={{ color: "#334155" }}>{caseItem.worker_job_title}</small>
                        <small style={{ color: "#475569" }}>
                          {caseItem.worker_marital_status === "married" ? "متأهل" : "مجرد"} ·{" "}
                          {caseItem.worker_children_count.toLocaleString("fa-IR")} فرزند
                        </small>
                      </div>
                    </td>
                    <td
                      style={{
                        background: "rgba(255, 251, 235, 0.75)",
                        borderRight: "3px solid #d97706",
                      }}
                    >
                      <div style={{ display: "grid", gap: 3 }}>
                        <b style={{ color: "#92400e" }}>{caseItem.employer_name}</b>
                        <small className="tabular-nums" style={{ color: "#78350f" }}>
                          کد کارگاه: {toPersianDigits(caseItem.employer_workshop_code)}
                        </small>
                      </div>
                    </td>
                    <td style={{ maxWidth: 250 }}>
                      <div style={{ display: "grid", gap: 3 }}>
                        <span style={{ fontWeight: 600, fontSize: 12.5 }}>
                          {getCategoryLabel(caseItem.case_category)}
                        </span>
                        <small style={{ color: "#475569", lineHeight: 1.4 }}>
                          {caseItem.referring_authority}
                        </small>
                        <small className="tabular-nums" style={{ color: "#64748b" }}>
                          دوره: {toPersianDigits(caseItem.claimed_start_date)} تا{" "}
                          {toPersianDigits(caseItem.claimed_end_date)}
                        </small>
                      </div>
                    </td>
                    <td className="tabular-nums">
                      <div style={{ display: "grid", gap: 3 }}>
                        <b>{toPersianDigits(caseItem.referral_date)}</b>
                        <small style={{ color: "#64748b" }}>
                          کلاسه ارجاع: {toPersianDigits(caseItem.referral_number)}
                        </small>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "grid", gap: 3 }}>
                        <b className="tabular-nums" style={{ color: "#15803d", fontSize: 13.5 }}>
                          {calc.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان
                        </b>
                        <small className="tabular-nums" style={{ color: "#b45309" }}>
                          {discCount.toLocaleString("fa-IR")} مغایرت مستندات
                        </small>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 700,
                          background:
                            caseItem.status === "expert_approved"
                              ? "#dcfce7"
                              : "#dbeafe",
                          color:
                            caseItem.status === "expert_approved"
                              ? "#166534"
                              : "#1e40af",
                        }}
                      >
                        {getStatusLabel(caseItem.status)}
                      </span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        <button
                          type="button"
                          className="btn primary btn-sm"
                          onClick={() => onOpenCase(caseItem.id, "info")}
                        >
                          ورود به پرونده
                        </button>
                        <button
                          type="button"
                          className="btn secondary btn-sm"
                          onClick={() => onOpenCase(caseItem.id, "calculations")}
                        >
                          محاسبات
                        </button>
                        <button
                          type="button"
                          className="btn secondary btn-sm"
                          onClick={() => onOpenCase(caseItem.id, "accident")}
                        >
                          حادثه
                        </button>
                        <button
                          type="button"
                          className="btn secondary btn-sm"
                          onClick={() => onOpenCase(caseItem.id, "opinion")}
                        >
                          نظریه کارشناسی
                        </button>
                        <button
                          type="button"
                          className="btn secondary btn-sm"
                          onClick={() => {
                            onSelectCaseId(caseItem.id);
                            setEditingComplainantId(
                              editingComplainantId === caseItem.id ? null : caseItem.id
                            );
                          }}
                        >
                          ویرایش سریع
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={10} className="empty">
                    پرونده یا شاکی با این مشخصات یافت نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Inline Editor for Selected Complainant / Case Number */}
      {editingCase && (
        <section className="card" style={{ padding: 20, border: "2px solid #2563eb" }}>
          <div className="card-head">
            <div>
              <h2>
                ویرایش مشخصات شاکی (مشتری) و شماره پرونده: {editingCase.worker_name} (
                {toPersianDigits(editingCase.case_code)})
              </h2>
              <p>
                می‌توانید مشخصات شاکی، شماره تماس، کارفرما و شماره پرونده (بر اساس فرمول سال+ماه+ردیف سالانه) را بروزرسانی کنید
              </p>
            </div>
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() => setEditingComplainantId(null)}
            >
              بستن پنجره ویرایش
            </button>
          </div>

          <div className="form-grid" style={{ marginTop: 12 }}>
            <div className="form-row">
              <label>شماره پرونده (سال + ماه + شماره از آغاز سال)</label>
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  className="field tabular-nums"
                  value={toPersianDigits(editingCase.case_code)}
                  onChange={(e) =>
                    void onSaveCase({
                      ...editingCase,
                      case_code: toPersianDigits(e.target.value),
                    })
                  }
                />
                <button
                  type="button"
                  className="btn secondary btn-sm"
                  onClick={() => {
                    const others = cases.filter((c) => c.id !== editingCase.id);
                    const code = generateShamsiCaseCode(others, editingCase.referral_date);
                    void onSaveCase({
                      ...editingCase,
                      case_code: code,
                    });
                  }}
                >
                  بازتولید با فرمول
                </button>
              </div>
            </div>
            <div className="form-row">
              <label>تاریخ ثبت / ارجاع (شمسی)</label>
              <input
                className="field tabular-nums"
                value={toPersianDigits(editingCase.referral_date)}
                onChange={(e) =>
                  void onSaveCase({
                    ...editingCase,
                    referral_date: toPersianDigits(e.target.value),
                  })
                }
              />
            </div>
            <div className="form-row">
              <label>نام و نام خانوادگی شاکی (مشتری)</label>
              <input
                className="field"
                value={editingCase.worker_name}
                onChange={(e) =>
                  void onSaveCase({
                    ...editingCase,
                    worker_name: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-row">
              <label>کد ملی شاکی</label>
              <input
                className="field tabular-nums"
                value={toPersianDigits(editingCase.worker_national_id)}
                onChange={(e) =>
                  void onSaveCase({
                    ...editingCase,
                    worker_national_id: toPersianDigits(e.target.value),
                  })
                }
              />
            </div>
            <div className="form-row">
              <label>شماره تماس شاکی</label>
              <input
                className="field tabular-nums"
                value={toPersianDigits(editingCase.worker_phone)}
                onChange={(e) =>
                  void onSaveCase({
                    ...editingCase,
                    worker_phone: toPersianDigits(e.target.value),
                  })
                }
              />
            </div>
            <div className="form-row">
              <label>عنوان شغلی شاکی</label>
              <input
                className="field"
                value={editingCase.worker_job_title}
                onChange={(e) =>
                  void onSaveCase({
                    ...editingCase,
                    worker_job_title: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-row">
              <label>نام کارفرما (خوانده)</label>
              <input
                className="field"
                value={editingCase.employer_name}
                onChange={(e) =>
                  void onSaveCase({
                    ...editingCase,
                    employer_name: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-row">
              <label>کد کارگاه تأمین اجتماعی</label>
              <input
                className="field tabular-nums"
                value={toPersianDigits(editingCase.employer_workshop_code)}
                onChange={(e) =>
                  void onSaveCase({
                    ...editingCase,
                    employer_workshop_code: toPersianDigits(e.target.value),
                  })
                }
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

// ============================================================================
// CORE 1 VIEW: مدیریت پرونده‌ها و مستندات کارگری + کشف خودکار مغایرت‌ها (`labor_cases`)
// ============================================================================

export function LaborCasesModuleView({
  cases,
  activeCaseId,
  onSelectCaseId,
  wageTables,
  onSaveCase,
  onCreateCase,
  onJumpToModule,
}: {
  cases: LaborAppraisalCase[];
  activeCaseId: string;
  onSelectCaseId: (id: string) => void;
  wageTables: StatutoryWageYearRow[];
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onCreateCase: (newCase: Partial<LaborAppraisalCase>) => Promise<void>;
  onJumpToModule: (
    target: "complainants_list" | "calc_engine" | "accident_engine" | "opinion_generator"
  ) => void;
}) {
  const activeCase = useMemo(
    () => cases.find((c) => c.id === activeCaseId) || cases[0],
    [cases, activeCaseId]
  );

  const [showNewCaseForm, setShowNewCaseForm] = useState(false);
  const [newCaseDraft, setNewCaseDraft] = useState(() => ({
    title: "",
    case_code: generateShamsiCaseCode(cases, "۱۴۰۵/۰۹/۱۰"),
    archive_number: toPersianDigits(`۰۵-۹۱۲${String(cases.length + 1).padStart(2, "0")}`),
    case_category: "comprehensive" as LaborAppraisalCase["case_category"],
    worker_name: "",
    worker_national_id: "",
    worker_job_title: "",
    employer_name: "",
    employer_workshop_code: "",
    referring_authority: "هیأت حل اختلاف اداره تعاون، کار و رفاه اجتماعی تهران",
    referral_number: "۱۴۰۵/۸۸/۱۰۲",
    referral_date: "۱۴۰۵/۰۹/۱۰",
    referral_subject:
      "محاسبه مطالبات مزدی، سنوات، حق اشعه، مابه‌التفاوت حق بیمه ماده ۱۴۸ و بررسی فنی حادثه ناشی از کار",
    claimed_start_date: "۱۴۰۲/۰۱/۰۱",
    claimed_end_date: "۱۴۰۴/۱۲/۲۹",
    worker_statements: "",
    employer_statements: "",
  }));

  const [newDocDraft, setNewDocDraft] = useState<{
    category: DocumentCategoryKey;
    title: string;
    doc_date: string;
    issuer: string;
    key_extracted_facts: string;
    stated_start_date: string;
    stated_monthly_wage: string;
  }>({
    category: "employment_relation",
    title: "",
    doc_date: "۱۴۰۴/۰۶/۱۵",
    issuer: "",
    key_extracted_facts: "",
    stated_start_date: "",
    stated_monthly_wage: "",
  });

  const [savingNotice, setSavingNotice] = useState("");

  const discrepancies = useMemo(
    () => (activeCase ? detectCaseDiscrepancies(activeCase, wageTables) : []),
    [activeCase, wageTables]
  );

  const calcPreview = useMemo(
    () =>
      activeCase
        ? runDeterministicLaborCalculations(activeCase, wageTables)
        : null,
    [activeCase, wageTables]
  );

  if (!activeCase) {
    return <div className="card" style={{ padding: 24 }}>پرونده‌ای یافت نشد.</div>;
  }

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocDraft.title.trim()) return;
    const doc: LaborCaseDocument = {
      id: "doc-" + Date.now(),
      category: newDocDraft.category,
      title: newDocDraft.title.trim(),
      doc_date: newDocDraft.doc_date.trim() || "۱۴۰۴/۰۱/۰۱",
      issuer: newDocDraft.issuer.trim() || "مرجع ذی‌ربط",
      key_extracted_facts: newDocDraft.key_extracted_facts.trim(),
      stated_start_date: newDocDraft.stated_start_date.trim() || undefined,
      stated_monthly_wage: newDocDraft.stated_monthly_wage
        ? Number(newDocDraft.stated_monthly_wage.replace(/,/g, ""))
        : undefined,
      verified: true,
    };
    await onSaveCase({
      ...activeCase,
      documents: [...activeCase.documents, doc],
    });
    setNewDocDraft({
      category: "employment_relation",
      title: "",
      doc_date: "۱۴۰۴/۰۶/۱۵",
      issuer: "",
      key_extracted_facts: "",
      stated_start_date: "",
      stated_monthly_wage: "",
    });
    setSavingNotice("سند جدید به پرونده اضافه شد و موتور کشف مغایرت بروزرسانی گردید.");
    setTimeout(() => setSavingNotice(""), 4000);
  };

  const handleCreateNewCaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaseDraft.worker_name.trim() || !newCaseDraft.employer_name.trim()) return;
    await onCreateCase(newCaseDraft);
    setShowNewCaseForm(false);
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Top Action Bar & Case Switcher */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>مدیریت پرونده‌های کارگری، طبقه‌بندی مستندات و کشف مغایرت</h2>
            <p>
              پرونده فعال را انتخاب کنید یا پرونده کارشناسی و لایحه کارگری جدید تشکیل دهید. تمامی بخش‌های محاسبات، تحلیل حادثه و تنظیم لایحه به پرونده فعال متصل هستند.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn secondary"
              onClick={() => onJumpToModule("complainants_list")}
            >
              لیست کل پرونده‌ها و شاکیان (مشتریان)
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                setNewCaseDraft((prev) => ({
                  ...prev,
                  case_code: generateShamsiCaseCode(cases, prev.referral_date),
                  archive_number: toPersianDigits(`۰۵-۹۱۲${String(cases.length + 1).padStart(2, "0")}`),
                }));
                setShowNewCaseForm((v) => !v);
              }}
            >
              {showNewCaseForm ? "بستن فرم پرونده جدید" : "+ تشکیل پرونده کارگری / کارشناسی جدید"}
            </button>
          </div>
        </div>

        {/* Case Selector Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
            gap: 12,
            marginTop: 14,
          }}
        >
          {cases.map((c) => {
            const isSelected = c.id === activeCase.id;
            const cCalc = runDeterministicLaborCalculations(c, wageTables);
            const cDisc = detectCaseDiscrepancies(c, wageTables);
            const bd = formatCaseCodeBreakdown(c.case_code);
            return (
              <div
                key={c.id}
                onClick={() => onSelectCaseId(c.id)}
                style={{
                  padding: 16,
                  borderRadius: 10,
                  cursor: "pointer",
                  border: isSelected ? "2px solid #1d4ed8" : "1px solid #cbd5e1",
                  background: isSelected ? "rgba(29, 78, 216, 0.05)" : "transparent",
                  transition: "border-color 0.15s ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <b className="case-id" dir="ltr" style={{ fontSize: 13 }}>
                    {c.case_code}
                  </b>
                  <span style={{ fontSize: 11.5, color: "#64748b" }}>
                    سال {bd.year} · ماه {bd.month} · ردیف {bd.seq}
                  </span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, margin: "8px 0 6px" }}>{c.title}</div>
                <div style={{ fontSize: 12.5, color: "#475569", display: "grid", gap: 4 }}>
                  <span>
                    <b>کارگر (شاکی):</b> {c.worker_name} ({c.worker_job_title})
                  </span>
                  <span>
                    <b>کارفرما (خوانده):</b> {c.employer_name}
                  </span>
                  <span>
                    <b>مرجع رسیدگی:</b> {c.referring_authority}
                  </span>
                </div>
                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                  }}
                >
                  <span>
                    مطالبات محاسبه‌شده:{" "}
                    <b className="tabular-nums" style={{ color: "#15803d" }}>
                      {cCalc.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان
                    </b>
                  </span>
                  <span style={{ color: cDisc.length > 0 ? "#b45309" : "#15803d" }}>
                    {cDisc.length.toLocaleString("fa-IR")} مغایرت مستندات
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* New Case Creation Modal/Drawer inline */}
        {showNewCaseForm && (
          <form
            onSubmit={handleCreateNewCaseSubmit}
            style={{
              marginTop: 18,
              padding: 18,
              border: "1px solid #93c5fd",
              borderRadius: 10,
            }}
          >
            <h3 style={{ marginTop: 0 }}>تشکیل پرونده جدید کارشناسی روابط کار و حوادث</h3>
            <div className="form-grid">
              <div className="form-row">
                <label>عنوان پرونده و خواسته اصلی</label>
                <input
                  className="field"
                  required
                  value={newCaseDraft.title}
                  onChange={(e) => setNewCaseDraft({ ...newCaseDraft, title: e.target.value })}
                  placeholder="مثلاً: مطالبه حق اشعه، سنوات و بررسی حادثه دستگاه پرس"
                />
              </div>
              <div className="form-row">
                <label>شماره پرونده (سال + ماه + شماره از آغاز سال)</label>
                <input
                  className="field tabular-nums"
                  required
                  value={newCaseDraft.case_code}
                  onChange={(e) =>
                    setNewCaseDraft({ ...newCaseDraft, case_code: toPersianDigits(e.target.value) })
                  }
                />
              </div>
              <div className="form-row">
                <label>تاریخ ثبت / ارجاع (شمسی)</label>
                <input
                  className="field tabular-nums"
                  value={newCaseDraft.referral_date}
                  onChange={(e) => {
                    const nextDate = toPersianDigits(e.target.value);
                    setNewCaseDraft({
                      ...newCaseDraft,
                      referral_date: nextDate,
                      case_code: generateShamsiCaseCode(cases, nextDate),
                    });
                  }}
                />
              </div>
              <div className="form-row">
                <label>نوع تخصصی پرونده</label>
                <select
                  className="field"
                  value={newCaseDraft.case_category}
                  onChange={(e) =>
                    setNewCaseDraft({
                      ...newCaseDraft,
                      case_category: e.target.value as LaborAppraisalCase["case_category"],
                    })
                  }
                >
                  <option value="comprehensive">جامع (مطالبات مزدی، اشعه، بیمه + حادثه ناشی از کار)</option>
                  <option value="wage_radiation_insurance">تخصصی حقوق، سنوات، حق اشعه و تأمین اجتماعی</option>
                  <option value="workplace_accident">تخصصی حادثه ناشی از کار و تعیین سهم تقصیر</option>
                </select>
              </div>
              <div className="form-row">
                <label>نام و نام خانوادگی کارگر (شاکی)</label>
                <input
                  className="field"
                  required
                  value={newCaseDraft.worker_name}
                  onChange={(e) => setNewCaseDraft({ ...newCaseDraft, worker_name: e.target.value })}
                  placeholder="نام کامل کارگر"
                />
              </div>
              <div className="form-row">
                <label>کد ملی کارگر</label>
                <input
                  className="field"
                  required
                  value={newCaseDraft.worker_national_id}
                  onChange={(e) =>
                    setNewCaseDraft({ ...newCaseDraft, worker_national_id: e.target.value })
                  }
                  placeholder="۱۰ رقم کد ملی"
                />
              </div>
              <div className="form-row">
                <label>عنوان شغلی واقعی کارگر</label>
                <input
                  className="field"
                  required
                  value={newCaseDraft.worker_job_title}
                  onChange={(e) =>
                    setNewCaseDraft({ ...newCaseDraft, worker_job_title: e.target.value })
                  }
                  placeholder="مثلاً: پرتوکار صنعتی / اپراتور پرس / کارگر ساختمان"
                />
              </div>
              <div className="form-row">
                <label>نام کارفرما / شرکت (خوانده)</label>
                <input
                  className="field"
                  required
                  value={newCaseDraft.employer_name}
                  onChange={(e) =>
                    setNewCaseDraft({ ...newCaseDraft, employer_name: e.target.value })
                  }
                  placeholder="نام شرکت یا کارفرما"
                />
              </div>
              <div className="form-row">
                <label>کد کارگاه تأمین اجتماعی</label>
                <input
                  className="field"
                  value={newCaseDraft.employer_workshop_code}
                  onChange={(e) =>
                    setNewCaseDraft({ ...newCaseDraft, employer_workshop_code: e.target.value })
                  }
                  placeholder="کد ۱۰ رقمی کارگاه"
                />
              </div>
              <div className="form-row">
                <label>مرجع رسیدگی (اداره کار / شعبه دادگاه / دیوان)</label>
                <input
                  className="field"
                  required
                  value={newCaseDraft.referring_authority}
                  onChange={(e) =>
                    setNewCaseDraft({ ...newCaseDraft, referring_authority: e.target.value })
                  }
                />
              </div>
              <div className="form-row">
                <label>تاریخ شروع اشتغال مورد ادعا</label>
                <input
                  className="field"
                  value={newCaseDraft.claimed_start_date}
                  onChange={(e) =>
                    setNewCaseDraft({ ...newCaseDraft, claimed_start_date: e.target.value })
                  }
                />
              </div>
              <div className="form-row">
                <label>تاریخ پایان اشتغال / وقوع حادثه</label>
                <input
                  className="field"
                  value={newCaseDraft.claimed_end_date}
                  onChange={(e) =>
                    setNewCaseDraft({ ...newCaseDraft, claimed_end_date: e.target.value })
                  }
                />
              </div>
              <div className="form-row">
                <label>موضوع قرار کارشناسی / خواسته دادخواست</label>
                <input
                  className="field"
                  value={newCaseDraft.referral_subject}
                  onChange={(e) =>
                    setNewCaseDraft({ ...newCaseDraft, referral_subject: e.target.value })
                  }
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button type="submit" className="btn primary">
                ثبت و فعال‌سازی پرونده
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={() => setShowNewCaseForm(false)}
              >
                انصراف
              </button>
            </div>
          </form>
        )}
      </section>

      {savingNotice && (
        <p className="note" style={{ margin: 0, fontWeight: 600 }}>
          {savingNotice}
        </p>
      )}

      {/* Active Case Summary & Fast Workflow Jump */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>
              پرونده فعال: {activeCase.title} ({activeCase.case_code})
            </h2>
            <p>
              شاکی: <b>{activeCase.worker_name}</b> (کد ملی: {activeCase.worker_national_id}) · خوانده:{" "}
              <b>{activeCase.employer_name}</b> · مرجع: {activeCase.referring_authority}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn secondary"
              onClick={() => onJumpToModule("calc_engine")}
            >
              ورود به موتور محاسبات این پرونده ←
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => onJumpToModule("accident_engine")}
            >
              ورود به تحلیل حادثه و رابطه سببیت ←
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => onJumpToModule("opinion_generator")}
            >
              تولید خودکار لایحه کارگر / نظریه کارشناسی ←
            </button>
          </div>
        </div>

        {/* Separation of Fact vs. Statement Layer Editor */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: 16,
            marginTop: 14,
          }}
        >
          <div style={{ padding: 14, border: "1px solid #cbd5e1", borderRadius: 10 }}>
            <label style={{ fontWeight: 700, fontSize: 13, display: "block", marginBottom: 6 }}>
              لایه اظهارات کارگر شاکی (تفکیک‌شده از مستندات قطعی)
            </label>
            <textarea
              className="field"
              rows={3}
              value={activeCase.worker_statements}
              onChange={(e) =>
                void onSaveCase({ ...activeCase, worker_statements: e.target.value })
              }
            />
          </div>
          <div style={{ padding: 14, border: "1px solid #cbd5e1", borderRadius: 10 }}>
            <label style={{ fontWeight: 700, fontSize: 13, display: "block", marginBottom: 6 }}>
              لایه اظهارات و دفاعیات کارفرما خوانده (تفکیک‌شده از مستندات قطعی)
            </label>
            <textarea
              className="field"
              rows={3}
              value={activeCase.employer_statements}
              onChange={(e) =>
                void onSaveCase({ ...activeCase, employer_statements: e.target.value })
              }
            />
          </div>
        </div>
      </section>

      {/* Automated Document Discrepancy Detector Engine */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head">
          <div>
            <h2>
              موتور هوشمند کشف مغایرت میان اسناد پرونده (
              {discrepancies.length.toLocaleString("fa-IR")} مورد تعارض شناسایی‌شده)
            </h2>
            <p>
              تطبیق خودکار تاریخ شروع/پایان اشتغال، دستمزد ابرازی در لیست بیمه با واریزی بانکی، حداقل مزد مصوب شورای عالی کار، حق اشعه و اسناد آموزش ایمنی
            </p>
          </div>
        </div>
        <div style={{ display: "grid", gap: 10 }}>
          {discrepancies.map((d) => (
            <div
              key={d.id}
              style={{
                padding: 14,
                borderRadius: 9,
                border: d.severity === "critical" ? "1px solid #f59e0b" : "1px solid #cbd5e1",
                background:
                  d.severity === "critical" ? "rgba(245, 158, 11, 0.06)" : "transparent",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <b style={{ color: d.severity === "critical" ? "#b45309" : "#1e293b" }}>
                  ⚠ {d.title}
                </b>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  تعارض میان: «{d.doc_a_title}» و «{d.doc_b_title}»
                </span>
              </div>
              <p style={{ margin: "6px 0", fontSize: 13 }}>{d.description}</p>
              <div style={{ fontSize: 12.5, color: "#1e40af" }}>
                <b>اثر حقوقی و کارشناسی در لایحه:</b> {d.legal_impact}
              </div>
            </div>
          ))}
          {discrepancies.length === 0 && (
            <p className="empty">هیچ مغایرتی میان اسناد ثبت‌شده یافت نشد.</p>
          )}
        </div>
      </section>

      {/* 6-Category Document Repository & New Document Form */}
      <section className="card list-card" style={{ padding: 20 }}>
        <div className="card-head">
          <div>
            <h2>خزانه مستندات ۶گانه پرونده ({activeCase.documents.length.toLocaleString("fa-IR")} سند)</h2>
            <p>
              تمامی ادعاها و ارقام مندرج در لایحه و نظریه کارشناسی مستقیماً مستند به مدارک ثبت‌شده در این جدول است
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>طبقه سند</th>
                <th>عنوان سند و مدرک</th>
                <th>تاریخ سند</th>
                <th>مرجع صدور</th>
                <th>داده‌های استخراج‌شده کارشناسی</th>
                <th>وضعیت اصالت</th>
                <th>حذف</th>
              </tr>
            </thead>
            <tbody>
              {activeCase.documents.map((doc) => (
                <tr key={doc.id}>
                  <td>{getDocumentCategoryLabel(doc.category)}</td>
                  <td>
                    <b>{doc.title}</b>
                  </td>
                  <td className="tabular-nums">{doc.doc_date}</td>
                  <td>{doc.issuer}</td>
                  <td style={{ whiteSpace: "normal", maxWidth: 420 }}>{doc.key_extracted_facts}</td>
                  <td>{doc.verified ? "✓ مستند اصیل" : "نیازمند استعلام"}</td>
                  <td>
                    <button
                      type="button"
                      className="btn secondary btn-sm"
                      onClick={() =>
                        void onSaveCase({
                          ...activeCase,
                          documents: activeCase.documents.filter((x) => x.id !== doc.id),
                        })
                      }
                    >
                      حذف
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add New Document to Case */}
        <form
          onSubmit={handleAddDocument}
          style={{ marginTop: 18, paddingTop: 18, borderTop: "1px solid #e2e8f0" }}
        >
          <h3 style={{ marginTop: 0, fontSize: 15 }}>افزودن مستند جدید به پرونده و استخراج داده‌های تطبیقی</h3>
          <div className="form-grid">
            <div className="form-row">
              <label>طبقه‌بندی ۶گانه سند</label>
              <select
                className="field"
                value={newDocDraft.category}
                onChange={(e) =>
                  setNewDocDraft({
                    ...newDocDraft,
                    category: e.target.value as DocumentCategoryKey,
                  })
                }
              >
                <option value="employment_relation">۱. اسناد رابطه کاری (قرارداد، حکم، تردد)</option>
                <option value="financial">۲. اسناد مالی (فیش حقوقی، گردش بانکی، تسویه)</option>
                <option value="insurance">۳. اسناد بیمه‌ای (سوابق تأمین اجتماعی، لیست بیمه)</option>
                <option value="judicial_labor">۴. اسناد قضایی و اداره کار (دادخواست، قرار کارشناسی)</option>
                <option value="accident">۵. اسناد حادثه (گزارش بازرس کار، پزشکی قانونی)</option>
                <option value="safety_hse">۶. اسناد ایمنی (گواهی آموزش، رسید وسایل حفاظت فردی، دزیمتری)</option>
              </select>
            </div>
            <div className="form-row">
              <label>عنوان دقیق سند</label>
              <input
                className="field"
                required
                value={newDocDraft.title}
                onChange={(e) => setNewDocDraft({ ...newDocDraft, title: e.target.value })}
                placeholder="مثلاً: پرینت سابقه بیمه تأمین اجتماعی شعبه ۱۴"
              />
            </div>
            <div className="form-row">
              <label>تاریخ سند (شمسی)</label>
              <input
                className="field"
                value={newDocDraft.doc_date}
                onChange={(e) => setNewDocDraft({ ...newDocDraft, doc_date: e.target.value })}
                placeholder="۱۴۰۴/۰۸/۱۰"
              />
            </div>
            <div className="form-row">
              <label>مرجع صادرکننده</label>
              <input
                className="field"
                value={newDocDraft.issuer}
                onChange={(e) => setNewDocDraft({ ...newDocDraft, issuer: e.target.value })}
                placeholder="مثلاً: سازمان تأمین اجتماعی / بازرس کار"
              />
            </div>
            <div className="form-row">
              <label>تاریخ شروع کار مندرج در این سند (برای کشف تعارض)</label>
              <input
                className="field"
                value={newDocDraft.stated_start_date}
                onChange={(e) =>
                  setNewDocDraft({ ...newDocDraft, stated_start_date: e.target.value })
                }
                placeholder="مثلاً: ۱۴۰۱/۰۱/۰۱ (اختیاری)"
              />
            </div>
            <div className="form-row">
              <label>مبلغ حقوق ماهانه مندرج در سند - ریال (برای کشف تعارض)</label>
              <input
                className="field"
                value={newDocDraft.stated_monthly_wage}
                onChange={(e) =>
                  setNewDocDraft({ ...newDocDraft, stated_monthly_wage: e.target.value })
                }
                placeholder="مثلاً: 65000000 (اختیاری)"
              />
            </div>
          </div>
          <div className="form-row" style={{ marginTop: 12 }}>
            <label>خلاصه وقایع و ارقام استخراج‌شده از سند (جهت درج مستقیم در لایحه و نظریه)</label>
            <input
              className="field"
              required
              value={newDocDraft.key_extracted_facts}
              onChange={(e) =>
                setNewDocDraft({ ...newDocDraft, key_extracted_facts: e.target.value })
              }
              placeholder="شرح دقیق واقعیت مستند استخراج‌شده از این مدرک..."
            />
          </div>
          <div style={{ marginTop: 12 }}>
            <button type="submit" className="btn primary">
              + ثبت سند در پرونده و اجرای تطبیق مغایرت
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

// ============================================================================
// CORE 3 VIEW: موتور محاسبات ریاضی مستقل حقوق، سنوات، حق اشعه و تأمین اجتماعی (`calc_engine`)
// ============================================================================

export function DeterministicCalcEngineView({
  activeCase,
  wageTables,
  onSaveCase,
  onUpdateWageTableRow,
  onJumpToOpinion,
  hideGlobalTablesTab = false,
  onOpenGlobalWageTables,
}: {
  activeCase: LaborAppraisalCase;
  wageTables: StatutoryWageYearRow[];
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onUpdateWageTableRow: (row: StatutoryWageYearRow) => Promise<void>;
  onJumpToOpinion: () => void;
  hideGlobalTablesTab?: boolean;
  onOpenGlobalWageTables?: () => void;
}) {
  const [subTab, setSubTab] = useState<"case_calculations" | "radiation_focus" | "statutory_tables">(
    "case_calculations"
  );
  const [newPeriodYear, setNewPeriodYear] = useState<number>(1404);
  const [editingTableYear, setEditingTableYear] = useState<StatutoryWageYearRow | null>(null);

  const calcSummary = useMemo(
    () => runDeterministicLaborCalculations(activeCase, wageTables),
    [activeCase, wageTables]
  );

  const handleUpdatePeriodField = async (
    year: number,
    field: keyof YearlyClaimPeriod,
    value: any
  ) => {
    const nextPeriods = activeCase.claim_periods.map((p) =>
      p.year === year ? { ...p, [field]: value } : p
    );
    await onSaveCase({ ...activeCase, claim_periods: nextPeriods });
  };

  const handleAddYearPeriod = async () => {
    if (activeCase.claim_periods.some((p) => p.year === newPeriodYear)) return;
    const tbl =
      wageTables.find((t) => t.year === newPeriodYear) ||
      wageTables[wageTables.length - 1];
    const newRow: YearlyClaimPeriod = {
      year: newPeriodYear,
      months_worked: 12,
      days_worked: 365,
      paid_base_monthly_rial: tbl.monthly_min_wage_30_rial,
      paid_housing_monthly_rial: tbl.monthly_housing_rial,
      paid_grocery_monthly_rial: tbl.monthly_grocery_rial,
      paid_seniority_monthly_rial: 0,
      paid_radiation_monthly_rial: 0,
      overtime_hours_total: 240,
      night_shift_hours_total: 0,
      shift_work_percent: 0,
      unused_leave_days: 9,
      paid_bonus_eidi_rial: 0,
      paid_severance_rial: 0,
      insurance_days_reported: 300,
      is_radiation_worker: activeCase.claim_periods.some((p) => p.is_radiation_worker),
      radiation_group: "A",
      is_hard_hazardous_job: true,
    };
    await onSaveCase({
      ...activeCase,
      claim_periods: [...activeCase.claim_periods, newRow],
    });
  };

  const handleExportCalcExcel = () => {
    exportStyledExcelXlsx({
      filename: `محاسبات_کارشناسی_${activeCase.case_code}.xlsx`,
      sheetName: "محاسبات کارشناسی",
      title: `جدول تفصیلی محاسبات کارشناسی مطالبات کارگر، حق اشعه و بیمه — پرونده ${activeCase.case_code}`,
      subtitle: `کارگر شاکی: ${activeCase.worker_name} | کارفرما: ${activeCase.employer_name} | مرجع: ${activeCase.referring_authority}`,
      headers: [
        "سال",
        "مدت کارکرد (ماه/روز)",
        "مابه‌التفاوت مزد پایه و سنوات (ریال)",
        "مابه‌التفاوت مسکن، بن، اولاد و تأهل (ریال)",
        "فوق‌العاده اشعه و مرخصی اشعه (ریال)",
        "اضافه‌کاری، شب‌کاری و نوبت‌کاری (ریال)",
        "مابه‌التفاوت عیدی و پاداش (ریال)",
        "سنوات پایان کار و مرخصی (ریال)",
        "جمع خالص مطالبات کارگر (ریال)",
        "کسری بیمه (روز)",
        "تکلیف حق بیمه کارفرما ماده ۱۴۸ (ریال)",
        "فرمول و مستند قانونی",
      ],
      rows: calcSummary.yearly_rows.map((r) => [
        r.year,
        `${r.months_worked} ماه (${r.days_worked} روز)`,
        r.base_wage_diff_annual_rial + r.seniority_diff_annual_rial,
        r.housing_diff_annual_rial + r.grocery_diff_annual_rial + r.child_marital_annual_rial,
        r.radiation_diff_annual_rial + r.radiation_leave_payout_rial,
        r.overtime_total_rial + r.night_shift_total_rial + r.shift_work_total_rial,
        r.eidi_diff_annual_rial,
        r.severance_diff_annual_rial + r.unused_leave_payout_rial,
        r.total_worker_net_claim_rial,
        r.missing_insurance_days,
        r.total_employer_insurance_obligation_rial,
        `${r.formula_trace} — ${r.legal_citation}`,
      ]),
    });
  };

  const handleExportCalcPdf = () => {
    exportStyledPdfReport({
      filename: `محاسبات_کارشناسی_${activeCase.case_code}.pdf`,
      sheetName: "محاسبات کارشناسی",
      title: `گزارش رسمی موتور محاسبات ریاضی مستقل — کلاسه ${activeCase.case_code}`,
      subtitle: `شاکی: ${activeCase.worker_name} | خوانده: ${activeCase.employer_name} | جمع کل مطالبات: ${calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان`,
      headers: [
        "سال",
        "کارکرد",
        "مابه‌التفاوت مزد و رفاهی",
        "حق اشعه و مرخصی اشعه",
        "اضافه‌کاری و نوبت‌کاری",
        "عیدی، سنوات و مرخصی",
        "جمع مطالبات کارگر (ریال)",
        "حق بیمه ماده ۱۴۸ (ریال)",
      ],
      rows: calcSummary.yearly_rows.map((r) => [
        r.year,
        `${r.months_worked} ماه`,
        (
          r.base_wage_diff_annual_rial +
          r.seniority_diff_annual_rial +
          r.housing_diff_annual_rial +
          r.grocery_diff_annual_rial +
          r.child_marital_annual_rial
        ).toLocaleString("fa-IR"),
        (r.radiation_diff_annual_rial + r.radiation_leave_payout_rial).toLocaleString("fa-IR"),
        (r.overtime_total_rial + r.night_shift_total_rial + r.shift_work_total_rial).toLocaleString(
          "fa-IR"
        ),
        (
          r.eidi_diff_annual_rial +
          r.severance_diff_annual_rial +
          r.unused_leave_payout_rial
        ).toLocaleString("fa-IR"),
        r.total_worker_net_claim_rial.toLocaleString("fa-IR"),
        r.total_employer_insurance_obligation_rial.toLocaleString("fa-IR"),
      ]),
    });
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* KPI Totals Strip (Impartial Two-Scenario & Employer Overpayment Offset) */}
      <div className="stat-grid ta-v2-stat-grid">
        <div className="card stat">
          <div className="stat-icon green">∑</div>
          <div className="stat-info">
            <span>شق اول: مانده محرز مستند (قطعی)</span>
            <b className="tabular-nums">
              {calcSummary.totals.scenario1_documented_proven_net_toman.toLocaleString("fa-IR")} تومان
            </b>
            <small className="tabular-nums">
              پس از کسر {Math.round(calcSummary.totals.total_employer_overpayment_and_advances_offset_rial / 10).toLocaleString("fa-IR")} تومان اضافه‌پرداخت/مساعده کارفرما
            </small>
          </div>
        </div>
        <div className="card stat">
          <div className="stat-icon amber">⚖</div>
          <div className="stat-info">
            <span>شق دوم: مانده مشروط به احراز قضایی</span>
            <b className="tabular-nums">
              {calcSummary.totals.scenario2_conditional_disputed_net_toman.toLocaleString("fa-IR")} تومان
            </b>
            <small className="tabular-nums">
              در صورت احراز اقلام مورد اختلاف توسط مرجع رسیدگی
            </small>
          </div>
        </div>
        <div className="card stat">
          <div className="stat-icon blue">☢</div>
          <div className="stat-info">
            <span>مطالبات حق اشعه و مزایای مستمر</span>
            <b className="tabular-nums">
              {Math.round(calcSummary.totals.total_radiation_claim_rial / 10).toLocaleString(
                "fa-IR"
              )}{" "}
              تومان
            </b>
            <small className="tabular-nums">
              +{calcSummary.totals.total_radiation_extra_service_months.toLocaleString("fa-IR")} ماه
              سابقه ارفاقی ماده ۲۰
            </small>
          </div>
        </div>
        <div className="card stat">
          <div className="stat-icon violet">🛡</div>
          <div className="stat-info">
            <span>تکلیف حق بیمه ماده ۱۴۸ (سهم کارفرما)</span>
            <b className="tabular-nums">
              {Math.round(
                calcSummary.totals.grand_total_insurance_obligation_rial / 10
              ).toLocaleString("fa-IR")}{" "}
              تومان
            </b>
            <small className="tabular-nums">
              {calcSummary.totals.total_missing_insurance_days.toLocaleString("fa-IR")} روز کسری
              سابقه بیمه
            </small>
          </div>
        </div>
      </div>

      {/* Mode Switcher Tabs & Export Controls */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className={"btn " + (subTab === "case_calculations" ? "primary" : "secondary")}
              onClick={() => setSubTab("case_calculations")}
            >
              ۱. جدول محاسبات این پرونده (حقوق، سنوات، اضافه‌کاری، اشعه، بیمه)
            </button>
            <button
              type="button"
              className={"btn " + (subTab === "radiation_focus" ? "primary" : "secondary")}
              onClick={() => setSubTab("radiation_focus")}
            >
              ۲. پنل تخصصی حق پرتونگاری و اشعه (ماده ۲۰ و آرای دیوان)
            </button>
            {!hideGlobalTablesTab ? (
              <button
                type="button"
                className={"btn " + (subTab === "statutory_tables" ? "primary" : "secondary")}
                onClick={() => setSubTab("statutory_tables")}
              >
                ۳. جداول پایه مصوب شورای عالی کار (۱۳۶۶ تا ۱۴۰۵ — ۴۰ سال)
              </button>
            ) : onOpenGlobalWageTables ? (
              <button
                type="button"
                className="btn secondary"
                onClick={onOpenGlobalWageTables}
              >
                تنظیم جداول حقوق و بیمه سالانه (در بانک قوانین) ↗
              </button>
            ) : null}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn secondary" onClick={handleExportCalcExcel}>
              دریافت جدول فرمول‌دار (اکسل)
            </button>
            <button type="button" className="btn secondary" onClick={handleExportCalcPdf}>
              پیش‌نمایش و دریافت نسخه چاپی رسمی
            </button>
            <button type="button" className="btn primary" onClick={onJumpToOpinion}>
              درج خودکار جداول در نظریه کارشناسی ←
            </button>
          </div>
        </div>

        {subTab === "case_calculations" && (
          <div style={{ display: "grid", gap: 18, marginTop: 14 }}>
            <TripleModeAndMonthlySummarySection calcSummary={calcSummary} />

            {/* Interactive Input Grid for Yearly Claim Periods */}
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <h3 style={{ margin: 0, fontSize: 15 }}>
                  الف) ورودی‌های کارکرد و مبالغ پرداختی کارفرما به تفکیک سال (پرونده:{" "}
                  {activeCase.worker_name})
                </h3>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <select
                    className="field"
                    style={{ width: 130, minHeight: 36, padding: "4px 8px" }}
                    value={newPeriodYear}
                    onChange={(e) => setNewPeriodYear(Number(e.target.value))}
                  >
                    {wageTables.map((w) => (
                      <option key={w.year} value={w.year}>
                        سال {w.year}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn secondary btn-sm"
                    onClick={() => void handleAddYearPeriod()}
                  >
                    + افزودن سال به دوره محاسبه
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>سال</th>
                      <th>ماه کارکرد</th>
                      <th>روز کارکرد</th>
                      <th>مزد پایه پرداختی ماهانه (ریال)</th>
                      <th>حق اشعه پرداختی ماهانه (ریال)</th>
                      <th>مساعده / اضافه‌پرداخت مستند کارفرما در سال (ریال)</th>
                      <th>ساعات اضافه‌کاری سال</th>
                      <th>وضعیت مدرک اضافه‌کاری</th>
                      <th>ساعات شب‌کاری سال</th>
                      <th>درصد نوبت‌کاری</th>
                      <th>روز بیمه ردشده</th>
                      <th>پرتوکار (اشعه)</th>
                      <th>حذف</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeCase.claim_periods.map((p) => (
                      <tr key={p.year}>
                        <td>
                          <b>{toPersianDigits(p.year)}</b>
                        </td>
                        <td>
                          <PersianNumberInput
                            style={{ width: 68, minHeight: 34, padding: "4px 6px" }}
                            value={p.months_worked}
                            onChangeValue={(val) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "months_worked",
                                Math.max(1, Math.min(12, val))
                              )
                            }
                          />
                        </td>
                        <td>
                          <PersianNumberInput
                            style={{ width: 78, minHeight: 34, padding: "4px 6px" }}
                            value={p.days_worked}
                            onChangeValue={(val) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "days_worked",
                                Math.max(1, Math.min(366, val))
                              )
                            }
                          />
                        </td>
                        <td>
                          <PersianNumberInput
                            style={{ width: 135, minHeight: 34, padding: "4px 6px" }}
                            value={p.paid_base_monthly_rial}
                            onChangeValue={(val) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "paid_base_monthly_rial",
                                val
                              )
                            }
                          />
                        </td>
                        <td>
                          <PersianNumberInput
                            style={{ width: 125, minHeight: 34, padding: "4px 6px" }}
                            value={p.paid_radiation_monthly_rial}
                            onChangeValue={(val) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "paid_radiation_monthly_rial",
                                val
                              )
                            }
                          />
                        </td>
                        <td>
                          <PersianNumberInput
                            style={{ width: 135, minHeight: 34, padding: "4px 6px" }}
                            value={p.verified_employer_advances_and_overpayments_rial || 0}
                            onChangeValue={(val) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "verified_employer_advances_and_overpayments_rial",
                                Math.max(0, val)
                              )
                            }
                          />
                        </td>
                        <td>
                          <PersianNumberInput
                            style={{ width: 85, minHeight: 34, padding: "4px 6px" }}
                            value={p.overtime_hours_total}
                            onChangeValue={(val) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "overtime_hours_total",
                                val
                              )
                            }
                          />
                        </td>
                        <td>
                          <select
                            className="field"
                            style={{ width: 145, minHeight: 34, padding: "4px 6px" }}
                            value={p.overtime_evidence_status || "documented_proven"}
                            onChange={(e) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "overtime_evidence_status",
                                e.target.value as "documented_proven" | "disputed_conditional"
                              )
                            }
                          >
                            <option value="documented_proven">✓ دارای مدرک (شق ۱)</option>
                            <option value="disputed_conditional">⚠ ادعایی/بدون مدرک (شق ۲)</option>
                          </select>
                        </td>
                        <td>
                          <PersianNumberInput
                            style={{ width: 80, minHeight: 34, padding: "4px 6px" }}
                            value={p.night_shift_hours_total}
                            onChangeValue={(val) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "night_shift_hours_total",
                                val
                              )
                            }
                          />
                        </td>
                        <td>
                          <select
                            className="field"
                            style={{ width: 88, minHeight: 34, padding: "4px 6px" }}
                            value={p.shift_work_percent}
                            onChange={(e) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "shift_work_percent",
                                Number(e.target.value) as 0 | 10 | 15 | 22.5
                              )
                            }
                          >
                            <option value={0}>۰٪</option>
                            <option value={10}>۱۰٪</option>
                            <option value={15}>۱۵٪</option>
                            <option value={22.5}>۲۲.۵٪</option>
                          </select>
                        </td>
                        <td>
                          <PersianNumberInput
                            style={{ width: 82, minHeight: 34, padding: "4px 6px" }}
                            value={p.insurance_days_reported}
                            onChangeValue={(val) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "insurance_days_reported",
                                val
                              )
                            }
                          />
                        </td>
                        <td>
                          <select
                            className="field"
                            style={{ width: 120, minHeight: 34, padding: "4px 6px" }}
                            value={p.is_radiation_worker ? p.radiation_group : "none"}
                            onChange={(e) => {
                              const val = e.target.value;
                              const nextPeriods = activeCase.claim_periods.map((item) =>
                                item.year === p.year
                                  ? {
                                      ...item,
                                      is_radiation_worker: val !== "none",
                                      radiation_group: val as "A" | "B" | "none",
                                    }
                                  : item
                              );
                              void onSaveCase({ ...activeCase, claim_periods: nextPeriods });
                            }}
                          >
                            <option value="none">خیر (عادی)</option>
                            <option value="A">گروه الف (۵۰٪)</option>
                            <option value="B">گروه ب (۳۵٪)</option>
                          </select>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn secondary btn-sm"
                            onClick={() =>
                              void onSaveCase({
                                ...activeCase,
                                claim_periods: activeCase.claim_periods.filter(
                                  (x) => x.year !== p.year
                                ),
                              })
                            }
                          >
                            حذف
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Deterministic Output Table */}
            <div>
              <h3 style={{ margin: "8px 0 10px", fontSize: 15 }}>
                ب) جدول تفصیلی محاسبات مطالبات کارگر و حق بیمه (همراه با فرمول و مستند قانونی)
              </h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>سال</th>
                      <th>مابه‌التفاوت مزد پایه و سنوات (ریال)</th>
                      <th>مسکن، بن، اولاد و تأهل (ریال)</th>
                      <th>حق اشعه و مرخصی اشعه (ریال)</th>
                      <th>اضافه‌کاری، شب‌کاری و نوبت‌کاری (ریال)</th>
                      <th>مابه‌التفاوت عیدی (ریال)</th>
                      <th>سنوات پایان کار و مرخصی (ریال)</th>
                      <th>جمع خالص مطالبات کارگر (ریال)</th>
                      <th>حق بیمه ماده ۱۴۸ (ریال)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calcSummary.yearly_rows.map((r) => (
                      <React.Fragment key={r.year}>
                        <tr>
                          <td>
                            <b>{r.year}</b>
                          </td>
                          <td className="tabular-nums">
                            {(
                              r.base_wage_diff_annual_rial + r.seniority_diff_annual_rial
                            ).toLocaleString("fa-IR")}
                          </td>
                          <td className="tabular-nums">
                            {(
                              r.housing_diff_annual_rial +
                              r.grocery_diff_annual_rial +
                              r.child_marital_annual_rial
                            ).toLocaleString("fa-IR")}
                          </td>
                          <td className="tabular-nums" style={{ color: "#b45309", fontWeight: 600 }}>
                            {(
                              r.radiation_diff_annual_rial + r.radiation_leave_payout_rial
                            ).toLocaleString("fa-IR")}
                          </td>
                          <td className="tabular-nums">
                            {(
                              r.overtime_total_rial +
                              r.night_shift_total_rial +
                              r.shift_work_total_rial
                            ).toLocaleString("fa-IR")}
                          </td>
                          <td className="tabular-nums">
                            {r.eidi_diff_annual_rial.toLocaleString("fa-IR")}
                          </td>
                          <td className="tabular-nums">
                            {(
                              r.severance_diff_annual_rial + r.unused_leave_payout_rial
                            ).toLocaleString("fa-IR")}
                          </td>
                          <td
                            className="tabular-nums"
                            style={{ fontWeight: 700, color: "#15803d" }}
                          >
                            {r.total_worker_net_claim_rial.toLocaleString("fa-IR")}
                          </td>
                          <td className="tabular-nums" style={{ color: "#1d4ed8" }}>
                            {r.total_employer_insurance_obligation_rial.toLocaleString("fa-IR")} (
                            {r.missing_insurance_days} روز کسری)
                          </td>
                        </tr>
                        <tr style={{ background: "rgba(241, 245, 249, 0.55)" }}>
                          <td
                            colSpan={9}
                            style={{
                              fontSize: 11.5,
                              color: "#475569",
                              whiteSpace: "normal",
                              padding: "6px 14px",
                            }}
                          >
                            <b>فرمول و ردیابی قانونی سال {r.year}:</b> {r.formula_trace} &nbsp;|&nbsp;{" "}
                            <b>مستند:</b> {r.legal_citation}
                          </td>
                        </tr>
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {subTab === "radiation_focus" && (
          <div style={{ display: "grid", gap: 16, marginTop: 14 }}>
            <div
              style={{
                padding: 16,
                border: "1px solid #cbd5e1",
                borderRadius: 10,
              }}
            >
              <h3 style={{ marginTop: 0 }}>
                تحلیل تخصصی حق پرتونگاری و اشعه (ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و آرای وحدت رویه ۱۴۶۷ و ۳۲۵ دیوان عدالت اداری)
              </h3>
              <p style={{ fontSize: 13.5, lineHeight: 1.9, margin: 0 }}>
                در این زیرموتور تخصصی، علاوه بر محاسبه <b>فوق‌العاده کار با اشعه (۵۰٪ برای گروه الف و ۳۵٪ برای گروه ب)</b>،{" "}
                <b>آثار تبعی مستمر بودن حق اشعه</b> نیز طبق رأی وحدت رویه شماره ۳۲۵ هیأت عمومی دیوان عدالت اداری محاسبه شده است:
                <br />
                ۱. کاهش ساعات کار قانونی از ۴۴ ساعت به <b>۳۶ ساعت در هفته (مخرج ۱۹۲ ساعت در ماه به جای ۲۲۰ ساعت)</b> که نرخ هر ساعت اضافه‌کاری پرتوکار را افزایش می‌دهد.
                <br />
                ۲. احتساب فوق‌العاده اشعه در <b>مزد ثابت مبنای سنوات پایان کار (ماده ۲۴ قانون کار)</b> و <b>حق بیمه تأمین اجتماعی (ماده ۱۴۸)</b>.
                <br />
                ۳. محاسبه <b>۱ ماه مرخصی اجباری اشعه در هر سال</b> و احتساب <b>۱ سال سابقه ارفاقی به ازای هر ۳ سال پرتوکاری</b> (بندهای ۲ و ۳ ماده ۲۰ قانون حفاظت در برابر اشعه).
              </p>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>سال اشتغال در محیط پرتوزا</th>
                    <th>گروه پرتوکاری و درصد قانونی</th>
                    <th>ضریب ریالی امتیاز اشعه سال</th>
                    <th>حق اشعه استحقاقی ماهانه (ریال)</th>
                    <th>حق اشعه پرداختی کارفرما (ریال)</th>
                    <th>مابه‌التفاوت سالانه حق اشعه (ریال)</th>
                    <th>مرخصی ۱ ماهه اشعه (ریال)</th>
                    <th>مخرج ساعت اضافه‌کاری</th>
                  </tr>
                </thead>
                <tbody>
                  {calcSummary.yearly_rows.map((r) => {
                    const tbl = wageTables.find((t) => t.year === r.year);
                    return (
                      <tr key={r.year}>
                        <td>
                          <b>{r.year}</b>
                        </td>
                        <td>
                          {r.radiation_percent === 50
                            ? "گروه الف — ۵۰٪ حقوق و مزایا"
                            : r.radiation_percent === 35
                            ? "گروه ب — ۳۵٪ حقوق و مزایا"
                            : "غیرپرتوکار (۰٪)"}
                        </td>
                        <td className="tabular-nums">
                          {(tbl?.radiation_point_coefficient_rial || 0).toLocaleString("fa-IR")} ریال
                        </td>
                        <td className="tabular-nums">
                          {r.statutory_radiation_monthly_rial.toLocaleString("fa-IR")}
                        </td>
                        <td className="tabular-nums">
                          {(
                            activeCase.claim_periods.find((p) => p.year === r.year)
                              ?.paid_radiation_monthly_rial || 0
                          ).toLocaleString("fa-IR")}
                        </td>
                        <td className="tabular-nums" style={{ fontWeight: 700, color: "#b45309" }}>
                          {r.radiation_diff_annual_rial.toLocaleString("fa-IR")}
                        </td>
                        <td className="tabular-nums">
                          {r.radiation_leave_payout_rial.toLocaleString("fa-IR")}
                        </td>
                        <td className="tabular-nums">{r.overtime_divisor_hours} ساعت در ماه</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === "statutory_tables" && (
          <div style={{ display: "grid", gap: 16, marginTop: 14 }}>
            <p style={{ margin: 0, fontSize: 13 }}>
              جداول مصوب شورای عالی کار از سال <b>۱۳۶۶ تا ۱۴۰۵ ({wageTables.length.toLocaleString("fa-IR")} سال مصوب)</b> به صورت پیش‌فرض بارگذاری شده‌اند. با کلیک روی «ویرایش سال» می‌توانید ارقام هر سال را مطابق آخرین بخشنامه ویرایش کنید تا تمام محاسبات پرونده‌ها بلافاصله بروزرسانی شوند.
            </p>
            {editingTableYear && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onUpdateWageTableRow(editingTableYear);
                  setEditingTableYear(null);
                }}
                style={{
                  padding: 16,
                  border: "1px solid #1d4ed8",
                  borderRadius: 10,
                }}
              >
                <h3 style={{ marginTop: 0 }}>
                  ویرایش جدول مصوب شورای عالی کار — سال {editingTableYear.year}
                </h3>
                <div className="form-grid">
                  <div className="form-row">
                    <label>حداقل مزد روزانه (ریال)</label>
                    <PersianNumberInput
                      value={editingTableYear.daily_min_wage_rial}
                      onChangeValue={(daily) => {
                        setEditingTableYear({
                          ...editingTableYear,
                          daily_min_wage_rial: daily,
                          monthly_min_wage_30_rial: daily * 30,
                          monthly_child_allowance_rial: daily * 3,
                        });
                      }}
                    />
                  </div>
                  <div className="form-row">
                    <label>حداقل مزد ماهانه ۳۰ روزه (ریال)</label>
                    <PersianNumberInput
                      value={editingTableYear.monthly_min_wage_30_rial}
                      onChangeValue={(val) =>
                        setEditingTableYear({
                          ...editingTableYear,
                          monthly_min_wage_30_rial: val,
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>پایه سنوات روزانه (ریال)</label>
                    <PersianNumberInput
                      value={editingTableYear.daily_base_seniority_rial}
                      onChangeValue={(val) =>
                        setEditingTableYear({
                          ...editingTableYear,
                          daily_base_seniority_rial: val,
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>حق مسکن ماهانه (ریال)</label>
                    <PersianNumberInput
                      value={editingTableYear.monthly_housing_rial}
                      onChangeValue={(val) =>
                        setEditingTableYear({
                          ...editingTableYear,
                          monthly_housing_rial: val,
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>بن خواربار ماهانه (ریال)</label>
                    <PersianNumberInput
                      value={editingTableYear.monthly_grocery_rial}
                      onChangeValue={(val) =>
                        setEditingTableYear({
                          ...editingTableYear,
                          monthly_grocery_rial: val,
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>ضریب ریالی امتیاز حق اشعه</label>
                    <PersianNumberInput
                      value={editingTableYear.radiation_point_coefficient_rial}
                      onChangeValue={(val) =>
                        setEditingTableYear({
                          ...editingTableYear,
                          radiation_point_coefficient_rial: val,
                        })
                      }
                    />
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <button type="submit" className="btn primary">
                    ذخیره مصوبه سال {editingTableYear.year}
                  </button>
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={() => setEditingTableYear(null)}
                  >
                    انصراف
                  </button>
                </div>
              </form>
            )}

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>سال</th>
                    <th>حداقل مزد روزانه (ریال)</th>
                    <th>حداقل مزد ماهانه ۳۰ روزه (ریال)</th>
                    <th>پایه سنوات روزانه (ریال)</th>
                    <th>حق مسکن ماهانه (ریال)</th>
                    <th>بن خواربار ماهانه (ریال)</th>
                    <th>حق اولاد ۱ فرزند (ریال)</th>
                    <th>حق تأهل (ریال)</th>
                    <th>ضریب امتیاز اشعه</th>
                    <th>ویرایش</th>
                  </tr>
                </thead>
                <tbody>
                  {wageTables.map((w) => (
                    <tr key={w.year}>
                      <td>
                        <b>{w.year}</b>
                      </td>
                      <td className="tabular-nums">{w.daily_min_wage_rial.toLocaleString("fa-IR")}</td>
                      <td className="tabular-nums">
                        <b>{w.monthly_min_wage_30_rial.toLocaleString("fa-IR")}</b>
                      </td>
                      <td className="tabular-nums">
                        {w.daily_base_seniority_rial.toLocaleString("fa-IR")}
                      </td>
                      <td className="tabular-nums">{w.monthly_housing_rial.toLocaleString("fa-IR")}</td>
                      <td className="tabular-nums">{w.monthly_grocery_rial.toLocaleString("fa-IR")}</td>
                      <td className="tabular-nums">
                        {w.monthly_child_allowance_rial.toLocaleString("fa-IR")}
                      </td>
                      <td className="tabular-nums">
                        {w.monthly_marital_allowance_rial.toLocaleString("fa-IR")}
                      </td>
                      <td className="tabular-nums">
                        {w.radiation_point_coefficient_rial.toLocaleString("fa-IR")}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn secondary btn-sm"
                          onClick={() => setEditingTableYear(w)}
                        >
                          ویرایش سال
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

// ============================================================================
// CORE 4 VIEW: موتور تخصصی تحلیل حوادث ناشی از کار، رابطه سببیت ۳سطحی و تعیین سهم تقصیر (`accident_engine`)
// ============================================================================

export function WorkplaceAccidentEngineView({
  activeCase,
  onSaveCase,
  onJumpToOpinion,
}: {
  activeCase: LaborAppraisalCase;
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onJumpToOpinion: () => void;
}) {
  const defaultAccident: AccidentSceneReconstruction = {
    accident_date: "۱۴۰۴/۰۷/۱۴",
    accident_time: "۱۰:۳۰ صبح",
    accident_type: "fall_from_height",
    location_details: activeCase.employer_address || "کارگاه اصلی",
    equipment_involved: "داربست فلزی و تجهیزات کار در ارتفاع",
    environmental_conditions: "روشنایی روز، سطح کارگاهی بدون حفاظ استاندارد",
    fall_height_meters: 5,
    fall_trajectory: "سقوط عمودی از تراز کار به سطح زمین به علت نبود نرده و طناب عمر",
    machine_guard_status: "نداشت / باز شده بود",
    safety_training_documented: false,
    ppe_delivered_documented: true,
    ppe_used_by_worker: false,
    work_permit_issued: false,
    labor_inspector_summary:
      "عدم ایمن‌سازی محل کار، فقدان حفاظ و عدم نظارت مستمر کارفرما و مسئول ایمنی.",
    forensic_medical_summary: "صدمات وارده منطبق با مکانیسم حادثه ناشی از کار.",
    injury_outcome: "نقص عضو دائم / قطع عضو",
    disability_percentage: 30,
    factors: [
      {
        factor_code: "employer_omission",
        factor_title: "۱. قصور و ترک فعل کارفرما در ایمن‌سازی محیط کار (مواد ۸۵، ۹۱ و ۹۵ قانون کار)",
        attributed_party: "کارفرما",
        level1_violation_exists: true,
        level2_causally_linked: true,
        level3_impact_weight: 60,
        violated_legal_articles: ["مواد ۸۵، ۹۱ و ۹۵ قانون کار", "آیین‌نامه ایمنی کار در ارتفاع"],
        arguments_for: "تکلیف قانونی کارفرما در تأمین شرایط ایمن و حفاظ‌گذاری ایفا نشده است.",
        arguments_against: "ادعای تذکر شفاهی به کارگر.",
        suggested_share_percent: 60,
        causal_explanation: "علت مستقیم و اصلی وقوع حادثه.",
      },
      {
        factor_code: "hse_supervisor_fault",
        factor_title: "۲. قصور سرپرست کارگاه و مسئول ایمنی در نظارت و صدور پرمیت",
        attributed_party: "مسئول ایمنی / سرپرست کارگاه",
        level1_violation_exists: true,
        level2_causally_linked: true,
        level3_impact_weight: 25,
        violated_legal_articles: ["ماده ۹۵ قانون کار", "آیین‌نامه کمیته حفاظت فنی"],
        arguments_for: "عدم بازدید فنی پیش از شروع عملیات پرخطر.",
        arguments_against: "حضور در بخش دیگر کارگاه.",
        suggested_share_percent: 25,
        causal_explanation: "فقدان نظارت عملیاتی اجازه استمرار وضعیت ناایمن را داده است.",
      },
      {
        factor_code: "worker_negligence",
        factor_title: "۳. بی‌احتیاطی فردی کارگر در حین انجام کار (ذیل ماده ۹۱ قانون کار)",
        attributed_party: "کارگر حادثه‌دیده",
        level1_violation_exists: true,
        level2_causally_linked: true,
        level3_impact_weight: 15,
        violated_legal_articles: ["ماده ۹۱ قانون کار"],
        arguments_for: "عدم توقف کار با وجود مشاهده نقص ایمنی.",
        arguments_against: "فقدان آموزش رسمی و الزام کاری از سوی کارفرما.",
        suggested_share_percent: 15,
        causal_explanation: "تأثیر جزئی در مرحله شروع حادثه.",
      },
    ],
  };

  const acc = activeCase.accident_data || defaultAccident;
  const normalizedFactors = useMemo(() => computeCausalFaultShares(acc.factors), [acc.factors]);

  const partyTotals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const f of normalizedFactors) {
      if (f.suggested_share_percent > 0) {
        map[f.attributed_party] = (map[f.attributed_party] || 0) + f.suggested_share_percent;
      }
    }
    return map;
  }, [normalizedFactors]);

  const handleSaveAccident = async (nextAcc: AccidentSceneReconstruction) => {
    const withShares = {
      ...nextAcc,
      factors: computeCausalFaultShares(nextAcc.factors),
    };
    await onSaveCase({ ...activeCase, accident_data: withShares });
  };

  const handleUpdateFactor = async (
    idx: number,
    patch: Partial<AccidentFactorAnalysis>
  ) => {
    const nextFactors = acc.factors.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    await handleSaveAccident({ ...acc, factors: nextFactors });
  };

  const handleAddStandardFactor = async () => {
    const newFactor: AccidentFactorAnalysis = {
      factor_code: "equipment_defect",
      factor_title: `${acc.factors.length + 1}. نقص فنی تجهیزات و عدم بازرسی ادواری ماشین‌آلات`,
      attributed_party: "کارفرما",
      level1_violation_exists: true,
      level2_causally_linked: true,
      level3_impact_weight: 20,
      violated_legal_articles: [
        "ماده ۸۵ و ۹۵ قانون کار",
        "آیین‌نامه ایمنی کار با ماشین‌آلات",
      ],
      arguments_for: "فقدان گواهی بازرسی فنی ادواری و نقص حفاظ فیزیکی دستگاه.",
      arguments_against: "ادعای سالم بودن دستگاه در روزهای قبل.",
      suggested_share_percent: 0,
      causal_explanation: "نقص فنی دستگاه در زنجیره علیت فیزیکی حادثه مداخله مستقیم داشته است.",
    };
    await handleSaveAccident({ ...acc, factors: [...acc.factors, newFactor] });
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Top Causation & Fault Allocation Summary */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>
              تحلیل تخصصی حوادث ناشی از کار، زنجیره علّیت و تعیین سهم عوامل مؤثر
            </h2>
            <p>
              تعیین درصد تقصیر بر اساس رابطه سببیت، تکالیف قانونی مواد ۸۵، ۹۱ و ۹۵ قانون کار و آیین‌نامه‌های حفاظت فنی (تشخیص نهایی با مرجع محترم قضایی است)
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {!activeCase.accident_data && (
              <button
                type="button"
                className="btn secondary"
                onClick={() => void handleSaveAccident(defaultAccident)}
              >
                فعال‌سازی ماژول حادثه برای این پرونده
              </button>
            )}
            <button type="button" className="btn primary" onClick={onJumpToOpinion}>
              درج تحلیل حادثه و سهم تقصیر در لایحه / نظریه ←
            </button>
          </div>
        </div>

        {/* Party Share Summary Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
            marginTop: 12,
          }}
        >
          {Object.entries(partyTotals).map(([party, share]) => (
            <div
              key={party}
              style={{
                padding: 16,
                borderRadius: 10,
                border: "1px solid #cbd5e1",
              }}
            >
              <span style={{ fontSize: 12.5, color: "#64748b" }}>سهم پیشنهادی مستدل کارشناسی</span>
              <div style={{ fontSize: 16, fontWeight: 700, margin: "4px 0" }}>{party}</div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: 24,
                  fontWeight: 800,
                  color: party.includes("کارگر") ? "#b45309" : "#1d4ed8",
                }}
              >
                {share.toLocaleString("fa-IR")}٪
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Scene Reconstruction Form */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head">
          <div>
            <h2>الف) بازسازی فنی صحنه حادثه، شرایط محیطی، آموزش و تجهیزات حفاظت فردی</h2>
            <p>اطلاعات فنی صحنه حادثه، گزارش بازرس کار و نظریه پزشکی قانونی</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-row">
            <label>نوع حادثه ناشی از کار</label>
            <select
              className="field"
              value={acc.accident_type}
              onChange={(e) =>
                void handleSaveAccident({
                  ...acc,
                  accident_type: e.target.value as AccidentTypeKey,
                })
              }
            >
              <option value="fall_from_height">سقوط از ارتفاع و داربست</option>
              <option value="machinery_entanglement">گیر افتادن عضو در ماشین‌آلات صنعتی و پرس</option>
              <option value="electrocution">برق‌گرفتگی و قوس الکتریکی</option>
              <option value="crane_hoist">سقوط بار از جرثقیل و تجهیزات بالابر</option>
              <option value="forklift_vehicle">تصادم و واژگونی لیفتراک</option>
              <option value="confined_space">گازگرفتگی و خفگی در فضای بسته (مخزن/چاه)</option>
              <option value="structural_collapse">ریزش آوار و گودبرداری</option>
              <option value="chemical_radiation">پرتوگیری حاد، سوختگی شیمیایی و انفجار</option>
            </select>
          </div>
          <div className="form-row">
            <label>تاریخ و ساعت وقوع حادثه</label>
            <input
              className="field"
              value={`${acc.accident_date} — ${acc.accident_time}`}
              onChange={(e) => {
                const parts = e.target.value.split("—");
                void handleSaveAccident({
                  ...acc,
                  accident_date: (parts[0] || "").trim(),
                  accident_time: (parts[1] || "").trim(),
                });
              }}
            />
          </div>
          <div className="form-row">
            <label>نتیجه صدمه و درصد نقص عضو پزشکی قانونی</label>
            <input
              className="field"
              value={`${acc.injury_outcome} (${acc.disability_percentage || 0}٪)`}
              onChange={(e) =>
                void handleSaveAccident({
                  ...acc,
                  injury_outcome: e.target.value as AccidentSceneReconstruction["injury_outcome"],
                })
              }
            />
          </div>
          <div className="form-row">
            <label>محل دقیق وقوع حادثه و تراز ارتفاع</label>
            <input
              className="field"
              value={acc.location_details}
              onChange={(e) =>
                void handleSaveAccident({ ...acc, location_details: e.target.value })
              }
            />
          </div>
          <div className="form-row">
            <label>تجهیزات، ماشین‌آلات و ابزار درگیر در حادثه</label>
            <input
              className="field"
              value={acc.equipment_involved}
              onChange={(e) =>
                void handleSaveAccident({ ...acc, equipment_involved: e.target.value })
              }
            />
          </div>
          <div className="form-row">
            <label>وضعیت حفاظ فیزیکی، نرده یا سنسور ایمنی دستگاه</label>
            <select
              className="field"
              value={acc.machine_guard_status}
              onChange={(e) =>
                void handleSaveAccident({
                  ...acc,
                  machine_guard_status:
                    e.target.value as AccidentSceneReconstruction["machine_guard_status"],
                })
              }
            >
              <option value="نداشت / باز شده بود">نداشت / باز یا غیرفعال شده بود</option>
              <option value="ناقص و غیراستاندارد">ناقص و غیراستاندارد بود</option>
              <option value="سالم و فعال">سالم و فعال بود</option>
            </select>
          </div>
        </div>

        {/* Checkboxes for Article 91 & 95 Tabserah 2 */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
            marginTop: 14,
            padding: 14,
            border: "1px solid #cbd5e1",
            borderRadius: 10,
          }}
        >
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={acc.safety_training_documented}
              onChange={(e) =>
                void handleSaveAccident({
                  ...acc,
                  safety_training_documented: e.target.checked,
                })
              }
            />
            <span>گواهی آموزش ایمنی مستند دارد (آیین‌نامه آموزش)</span>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={acc.ppe_delivered_documented}
              onChange={(e) =>
                void handleSaveAccident({
                  ...acc,
                  ppe_delivered_documented: e.target.checked,
                })
              }
            />
            <span>رسید تحویل تجهیزات حفاظت فردی دارد</span>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={acc.work_permit_issued}
              onChange={(e) =>
                void handleSaveAccident({
                  ...acc,
                  work_permit_issued: e.target.checked,
                })
              }
            />
            <span>مجوز کار پرخطر صادر شده بود</span>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={acc.ppe_used_by_worker}
              onChange={(e) =>
                void handleSaveAccident({
                  ...acc,
                  ppe_used_by_worker: e.target.checked,
                })
              }
            />
            <span>امکان فنی استفاده از وسایل حفاظت فردی در لحظه حادثه فراهم بود</span>
          </label>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: 14,
            marginTop: 14,
          }}
        >
          <div className="form-row">
            <label>خلاصه گزارش بازرس کار اداره تعاون، کار و رفاه اجتماعی</label>
            <textarea
              className="field"
              rows={2}
              value={acc.labor_inspector_summary}
              onChange={(e) =>
                void handleSaveAccident({ ...acc, labor_inspector_summary: e.target.value })
              }
            />
          </div>
          <div className="form-row">
            <label>خلاصه نظریه پزشکی قانونی و نحوه وقوع صدمه</label>
            <textarea
              className="field"
              rows={2}
              value={acc.forensic_medical_summary}
              onChange={(e) =>
                void handleSaveAccident({ ...acc, forensic_medical_summary: e.target.value })
              }
            />
          </div>
        </div>
      </section>

      {/* 3-Level Causation Matrix & 8-Factor Analysis */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>ب) ماتریس ۳سطحی رابطه سببیت (Causation Matrix) و تحلیل عوامل مؤثر در حادثه</h2>
            <p>
              تفکیک علمی میان: <b>سطح ۱ (وجود تخلف یا نقص)</b>، <b>سطح ۲ (مداخله مستقیم تخلف در زنجیره علیت وقوع حادثه)</b> و{" "}
              <b>سطح ۳ (وزن تأثیر فنی)</b>. اگر تخلفی وجود داشته اما در وقوع حادثه نقش نداشته باشد (سطح ۲ غیرفعال)، سهم تقصیر آن به‌صورت خودکار ۰٪ محاسبه می‌شود.
            </p>
          </div>
          <button type="button" className="btn secondary" onClick={() => void handleAddStandardFactor()}>
            + افزودن عامل جدید به ماتریس سببیت
          </button>
        </div>

        <div style={{ display: "grid", gap: 14 }}>
          {normalizedFactors.map((f, idx) => {
            const isNonCausal = f.level1_violation_exists && !f.level2_causally_linked;
            return (
              <div
                key={idx}
                style={{
                  padding: 16,
                  borderRadius: 10,
                  border: isNonCausal
                    ? "1px dashed #94a3b8"
                    : "1px solid #cbd5e1",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                    marginBottom: 10,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <input
                      className="field"
                      style={{ fontWeight: 700 }}
                      value={f.factor_title}
                      onChange={(e) =>
                        void handleUpdateFactor(idx, { factor_title: e.target.value })
                      }
                    />
                  </div>
                  <select
                    className="field"
                    style={{ width: 220 }}
                    value={f.attributed_party}
                    onChange={(e) =>
                      void handleUpdateFactor(idx, {
                        attributed_party:
                          e.target.value as AccidentFactorAnalysis["attributed_party"],
                      })
                    }
                  >
                    <option value="کارفرما">منتسب به: کارفرما</option>
                    <option value="مسئول ایمنی / سرپرست کارگاه">
                      منتسب به: مسئول ایمنی / سرپرست کارگاه
                    </option>
                    <option value="پیمانکار / سازنده تجهیزات">
                      منتسب به: پیمانکار / سازنده تجهیزات
                    </option>
                    <option value="کارگر حادثه‌دیده">منتسب به: کارگر حادثه‌دیده</option>
                    <option value="عوامل محیطی / ثالث">منتسب به: عوامل محیطی / ثالث</option>
                  </select>
                  <div
                    className="tabular-nums"
                    style={{
                      padding: "6px 14px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontWeight: 800,
                      fontSize: 15,
                      color: f.suggested_share_percent > 0 ? "#1d4ed8" : "#64748b",
                    }}
                  >
                    سهم پیشنهادی: {f.suggested_share_percent.toLocaleString("fa-IR")}٪
                  </div>
                </div>

                {/* 3-Level Causation Controls */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                    gap: 12,
                    padding: 12,
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    marginBottom: 12,
                  }}
                >
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={f.level1_violation_exists}
                      onChange={(e) =>
                        void handleUpdateFactor(idx, {
                          level1_violation_exists: e.target.checked,
                        })
                      }
                    />
                    <span>
                      <b>سطح ۱:</b> وجود تخلف یا نقص ایمنی محرز است
                    </span>
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={f.level2_causally_linked}
                      onChange={(e) =>
                        void handleUpdateFactor(idx, {
                          level2_causally_linked: e.target.checked,
                        })
                      }
                    />
                    <span>
                      <b>سطح ۲ (رابطه سببیت):</b> در وقوع حادثه مداخله مستقیم داشته است
                    </span>
                  </label>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 13, whiteSpace: "nowrap" }}>
                      <b>سطح ۳:</b> وزن تأثیر فنی (۰-۱۰۰):
                    </span>
                    <PersianNumberInput
                      disabled={!f.level1_violation_exists || !f.level2_causally_linked}
                      style={{ width: 85, minHeight: 34, padding: "4px 8px" }}
                      value={f.level3_impact_weight}
                      onChangeValue={(val) =>
                        void handleUpdateFactor(idx, {
                          level3_impact_weight: Math.max(0, Math.min(100, val)),
                        })
                      }
                    />
                  </div>
                </div>

                {isNonCausal && (
                  <p
                    style={{
                      margin: "0 0 10px",
                      fontSize: 12.5,
                      color: "#b45309",
                      fontWeight: 600,
                    }}
                  >
                    ℹ تفکیک رابطه سببیت: این مورد به عنوان «تخلف انضباطی/ایمنی فاقد رابطه سببیت مستقیم با حادثه» طبقه‌بندی شده و سهم تقصیر آن در وقوع حادثه صفر درصد منظور گردیده است.
                  </p>
                )}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: 12,
                  }}
                >
                  <div className="form-row">
                    <label>قرائن و دلایل موافق انتساب (له)</label>
                    <textarea
                      className="field"
                      rows={2}
                      value={f.arguments_for}
                      onChange={(e) =>
                        void handleUpdateFactor(idx, { arguments_for: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>بررسی دفاعیات مقابل و دلایل مخالف (علیه)</label>
                    <textarea
                      className="field"
                      rows={2}
                      value={f.arguments_against}
                      onChange={(e) =>
                        void handleUpdateFactor(idx, { arguments_against: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>تبیین فنی رابطه سببیت و مواد آیین‌نامه نقض‌شده</label>
                    <textarea
                      className="field"
                      rows={2}
                      value={f.causal_explanation}
                      onChange={(e) =>
                        void handleUpdateFactor(idx, { causal_explanation: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// CORE 5 & 6 VIEW: هوش مصنوعی ترکیبی (با ناشناس‌سازی PII) و تولید لایحه کارگر / نظریه کارشناسی (`opinion_generator`)
// ============================================================================

export function HybridOpinionGeneratorView({
  activeCase,
  wageTables,
  legalKb,
  expertName,
  apiRequest,
  onSaveCase,
  onArchiveToExperienceKb,
}: {
  activeCase: LaborAppraisalCase;
  wageTables: StatutoryWageYearRow[];
  legalKb: TemporalLegalEntry[];
  expertName: string;
  apiRequest: (path: string, init?: RequestInit) => Promise<any>;
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onArchiveToExperienceKb: (entry: AnonymizedExperienceEntry) => Promise<void>;
}) {
  const [mode, setMode] = useState<DocumentOutputMode>("official_expert_opinion");
  const [customEditedText, setCustomEditedText] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiSuccessMsg, setAiSuccessMsg] = useState("");

  const calcSummary = useMemo(
    () => runDeterministicLaborCalculations(activeCase, wageTables),
    [activeCase, wageTables]
  );

  const discrepancies = useMemo(
    () => detectCaseDiscrepancies(activeCase, wageTables),
    [activeCase, wageTables]
  );

  const baseOpinion = useMemo(
    () =>
      generateInternalRuleBasedDocument(
        activeCase,
        mode,
        calcSummary,
        discrepancies,
        legalKb,
        expertName
      ),
    [activeCase, mode, calcSummary, discrepancies, legalKb, expertName]
  );

  const activeFullText = customEditedText !== null ? customEditedText : baseOpinion.full_formatted_text;

  const piiMaskResult = useMemo(
    () => maskCasePiiForExternalAi(activeFullText, activeCase),
    [activeFullText, activeCase]
  );

  const handleRunExternalAiEnrichment = async () => {
    setAiLoading(true);
    setAiError("");
    setAiSuccessMsg("");
    try {
      const res = await apiRequest("/api/v1/labor-appraisal/ai-enrich/", {
        method: "POST",
        body: JSON.stringify({
          case_id: activeCase.id,
          mode,
          masked_draft_text: piiMaskResult.maskedText,
          replacements: piiMaskResult.replacements,
        }),
      });
      if (res?.enriched_text) {
        setCustomEditedText(res.enriched_text);
        const expCount = Number(res?.used_experience_count || 0);
        setAiSuccessMsg(
          expCount > 0
            ? `نگارش و استدلال کارشناسی با الگوبرداری از ${expCount.toLocaleString("fa-IR")} سابقه فعال از بانک تجارب کارشناسی و با حفظ کامل ارقام محاسباتی پرونده تقویت و بازنویسی شد.`
            : "نگارش و استدلال کارشناسی با حفظ کامل ارقام محاسباتی پرونده تقویت و بازنویسی شد."
        );
      }
    } catch (err) {
      setAiError(
        (err as Error).message ||
          "در حال حاضر امکان ارتباط با سرویس نگارش تکمیلی وجود ندارد. متن استاندارد کارشناسی آماده استفاده است."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleExpertApprove = async () => {
    await onSaveCase({
      ...activeCase,
      status: "expert_approved",
      expert_approved_by: expertName,
      expert_approved_at: "۱۴۰۵/۰۹/۱۰",
    });
    // همچنین ذخیره نسخه ناشناس‌شده در بانک تجارب کارشناسی (هسته ۷)
    const expEntry: AnonymizedExperienceEntry = {
      id: "exp-" + Date.now(),
      category: activeCase.accident_data
        ? "سقوط از ارتفاع"
        : activeCase.claim_periods.some((p) => p.is_radiation_worker)
        ? "مطالبات حق اشعه و پرتونگاری"
        : "مطالبات مزدی و ماده ۱۴۸ بیمه",
      title: `نظریه تأییدشده پرونده ${activeCase.title} (ناشناس‌شده خودکار)`,
      year_jalali: 1405,
      summary_facts_anonymized: maskCasePiiForExternalAi(
        activeCase.worker_statements,
        activeCase
      ).maskedText,
      causation_and_legal_reasoning: maskCasePiiForExternalAi(
        baseOpinion.section8_final_conclusion_and_verdict,
        activeCase
      ).maskedText,
      fault_distribution_summary: activeCase.accident_data
        ? computeCausalFaultShares(activeCase.accident_data.factors)
            .filter((f) => f.suggested_share_percent > 0)
            .map((f) => `${f.attributed_party}: ${f.suggested_share_percent}٪`)
            .join(" | ")
        : `شق اول مستند: ${calcSummary.totals.scenario1_documented_proven_net_toman.toLocaleString("fa-IR")} تومان`,
      cited_regulations: ["مواد ۲۴، ۳۴، ۴۱، ۸۵، ۹۱، ۹۵ و ۱۴۸ قانون کار"],
      reusable_clause_template: maskCasePiiForExternalAi(
        baseOpinion.section8_final_conclusion_and_verdict,
        activeCase
      ).maskedText,
    };
    await onArchiveToExperienceKb(expEntry);
    setAiSuccessMsg(
      "نظریه رسمی کارشناسی تأیید نهایی شد و نسخه ناشناس‌شده آن (بدون اطلاعات هویتی) به بانک تجارب کارشناسی اضافه گردید."
    );
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Control Header */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>
              موتور ۶گانه تنظیم «نظریه رسمی کارشناس دادگستری» (بدوی ۱ نفره، هیأت ۳ نفره، تکمیلی، پاسخ به اعتراض، دو سناریویی و حسابرسی اسناد)
            </h2>
            <p>
              تمامی ۶ قالب بر اساس اصل استقلال کارشناس رسمی دادگستری (مواد ۲۵۷ تا ۲۶۹ آ.د.م)، تفکیک ادعاهای مستند (شق اول) از ادعاهای فاقد مدرک (شق دوم) و تهاتر اضافه‌پرداخت‌های کارفرما تنظیم شده‌اند.
            </p>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(
              [
                {
                  key: "official_expert_opinion" as DocumentOutputMode,
                  label: "۱. نظریه رسمی بدوی (۱ نفره)",
                },
                {
                  key: "three_member_board_opinion" as DocumentOutputMode,
                  label: "۲. گزارش کارشناسی هیأت ۳ نفره",
                },
                {
                  key: "supplementary_expert_opinion" as DocumentOutputMode,
                  label: "۳. نظریه تکمیلی و رفع ابهام",
                },
                {
                  key: "expert_objection_response" as DocumentOutputMode,
                  label: "۴. پاسخ به اعتراض طرفین",
                },
                {
                  key: "worker_petition_brief" as DocumentOutputMode,
                  label: "۵. گزارش کارشناسی دو سناریویی (شق مستند / شق مشروط)",
                },
                {
                  key: "verdict_execution_request" as DocumentOutputMode,
                  label: "۶. گزارش حسابرسی و ممیزی اسناد مالی و بیمه",
                },
              ]
            ).map((m) => (
              <button
                key={m.key}
                type="button"
                className={"btn btn-sm " + (mode === m.key ? "primary" : "secondary")}
                onClick={() => {
                  setMode(m.key);
                  setCustomEditedText(null);
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {(mode === "three_member_board_opinion" || mode === "supplementary_expert_opinion") && (
          <div
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 10,
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 12,
            }}
          >
            {mode === "three_member_board_opinion" && (
              <div className="form-row">
                <label>اسامی اعضای هیأت کارشناسی سه‌نفره (با ویرگول جدا کنید)</label>
                <input
                  className="field"
                  value={(activeCase.board_experts_names || [expertName, "کارشناس رسمی عضو دوم هیأت", "کارشناس رسمی عضو سوم هیأت"]).join("، ")}
                  onChange={(e) => {
                    const list = e.target.value
                      .split(/[،,]/)
                      .map((s) => s.trim())
                      .filter(Boolean);
                    const tuple: [string, string, string] = [
                      list[0] || expertName,
                      list[1] || "کارشناس رسمی عضو دوم هیأت",
                      list[2] || "کارشناس رسمی عضو سوم هیأت",
                    ];
                    setCustomEditedText(null);
                    void onSaveCase({
                      ...activeCase,
                      board_experts_names: tuple,
                    });
                  }}
                />
              </div>
            )}
            {mode === "supplementary_expert_opinion" && (
              <div className="form-row">
                <label>سؤال یا ابهام ارجاعی شعبه / هیأت در قرار کارشناسی تکمیلی</label>
                <input
                  className="field"
                  placeholder="مثلاً: رفع ابهام از نحوه محاسبه مابه‌التفاوت طرح طبقه‌بندی مشاغل و حق اشعه"
                  value={activeCase.supplementary_referral_question || ""}
                  onChange={(e) => {
                    setCustomEditedText(null);
                    void onSaveCase({
                      ...activeCase,
                      supplementary_referral_question: e.target.value,
                    });
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* AI Legal Polishing Bar */}
        <div
          style={{
            marginTop: 14,
            padding: 16,
            borderRadius: 10,
            border: "1px solid #93c5fd",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <b>تقویت نگارش و استدلال حقوقی متن</b>
            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#475569" }}>
              نگارش تخصصی بندهای استدلالی و استنادات قانونی را بدون تغییر در ارقام محاسباتی پرونده تقویت کنید.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn secondary"
              disabled={aiLoading}
              onClick={() => void handleRunExternalAiEnrichment()}
            >
              {aiLoading
                ? "در حال تقویت نگارش حقوقی متن…"
                : "✦ تقویت نگارش و استدلال حقوقی با هوش مصنوعی"}
            </button>
            {customEditedText !== null && (
              <button
                type="button"
                className="btn secondary"
                onClick={() => setCustomEditedText(null)}
              >
                بازگردانی به متن اولیه کارشناسی
              </button>
            )}
          </div>
        </div>

        {aiError && (
          <p className="notice" role="alert" style={{ marginTop: 12 }}>
            {aiError}
          </p>
        )}
        {aiSuccessMsg && (
          <p className="note" style={{ marginTop: 12, fontWeight: 600 }}>
            {aiSuccessMsg}
          </p>
        )}

        {/* Export & Final Expert Approval Bar */}
        <div
          style={{
            marginTop: 16,
            paddingTop: 16,
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn primary"
              onClick={() =>
                downloadOfficialWordDocument(
                  `${mode === "worker_petition_brief" ? "لایحه_کارگر" : "نظریه_کارشناسی"}_${activeCase.case_code}.doc`,
                  baseOpinion.title,
                  `مرجع رسیدگی: ${activeCase.referring_authority} | کلاسه: ${activeCase.case_code}`,
                  { ...baseOpinion, full_formatted_text: activeFullText },
                  calcSummary
                )
              }
            >
              دانلود فایل متنی رسمی نظریه (ورد)
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() =>
                exportStyledExcelXlsx({
                  filename: `پیوست_محاسبات_${activeCase.case_code}.xlsx`,
                  sheetName: "پیوست محاسبات نظریه",
                  title: baseOpinion.title,
                  subtitle: `پیوست ریاضی نظریه — جمع مطالبات: ${calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان`,
                  headers: [
                    "سال",
                    "مدت کارکرد",
                    "مابه‌التفاوت حقوق و مزایا (ریال)",
                    "حق اشعه و مرخصی اشعه (ریال)",
                    "اضافه‌کاری و نوبت‌کاری (ریال)",
                    "عیدی، سنوات و مرخصی (ریال)",
                    "جمع خالص مطالبات (ریال)",
                    "حق بیمه ماده ۱۴۸ (ریال)",
                  ],
                  rows: calcSummary.yearly_rows.map((r) => [
                    r.year,
                    `${r.months_worked} ماه`,
                    r.base_wage_diff_annual_rial +
                      r.seniority_diff_annual_rial +
                      r.housing_diff_annual_rial +
                      r.grocery_diff_annual_rial +
                      r.child_marital_annual_rial,
                    r.radiation_diff_annual_rial + r.radiation_leave_payout_rial,
                    r.overtime_total_rial + r.night_shift_total_rial + r.shift_work_total_rial,
                    r.eidi_diff_annual_rial +
                      r.severance_diff_annual_rial +
                      r.unused_leave_payout_rial,
                    r.total_worker_net_claim_rial,
                    r.total_employer_insurance_obligation_rial,
                  ]),
                })
              }
            >
              دانلود پیوست محاسبات (اکسل)
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() =>
                printStyledTableReport({
                  filename: `چاپ_رسمی_${activeCase.case_code}.pdf`,
                  sheetName: "چاپ رسمی نظریه",
                  title: baseOpinion.title,
                  subtitle: `${baseOpinion.section1_referral_and_claims} — ${baseOpinion.section8_final_conclusion_and_verdict}`,
                  headers: [
                    "سال",
                    "مزد و مزایا (ریال)",
                    "حق اشعه (ریال)",
                    "اضافه‌کاری (ریال)",
                    "عیدی و سنوات (ریال)",
                    "جمع مطالبات کارگر (ریال)",
                    "حق بیمه ماده ۱۴۸ (ریال)",
                  ],
                  rows: calcSummary.yearly_rows.map((r) => [
                    r.year,
                    (
                      r.base_wage_diff_annual_rial +
                      r.seniority_diff_annual_rial +
                      r.housing_diff_annual_rial +
                      r.grocery_diff_annual_rial +
                      r.child_marital_annual_rial
                    ).toLocaleString("fa-IR"),
                    (
                      r.radiation_diff_annual_rial + r.radiation_leave_payout_rial
                    ).toLocaleString("fa-IR"),
                    (
                      r.overtime_total_rial +
                      r.night_shift_total_rial +
                      r.shift_work_total_rial
                    ).toLocaleString("fa-IR"),
                    (
                      r.eidi_diff_annual_rial +
                      r.severance_diff_annual_rial +
                      r.unused_leave_payout_rial
                    ).toLocaleString("fa-IR"),
                    r.total_worker_net_claim_rial.toLocaleString("fa-IR"),
                    r.total_employer_insurance_obligation_rial.toLocaleString("fa-IR"),
                  ]),
                })
              }
            >
              چاپ رسمی نظریه کارشناسی
            </button>
          </div>

          <button
            type="button"
            className="btn primary"
            onClick={() => void handleExpertApprove()}
          >
            {activeCase.status === "expert_approved"
              ? `✓ تأیید نهایی شده توسط ${activeCase.expert_approved_by || expertName}`
              : "✓ تأیید نهایی کارشناس رسمی و ثبت در بانک تجارب"}
          </button>
        </div>
      </section>

      {/* 4 Separated Architectural Layers View + Editable Full Text */}
      <div className="ta-v2-row-split-7-5">
        <section className="card" style={{ padding: 20 }}>
          <div className="card-head">
            <div>
              <h2>ویرایشگر متن کامل نظریه کارشناسی</h2>
              <p>متن تولیدشده در ۸ گام استاندارد (قابل ویرایش توسط کارشناس پیش از دانلود فایل ورد و چاپ)</p>
            </div>
          </div>
          <textarea
            className="field"
            rows={24}
            style={{ lineHeight: 2, fontSize: 13.5 }}
            value={toPersianDigits(activeFullText)}
            onChange={(e) => setCustomEditedText(toPersianDigits(e.target.value))}
          />
        </section>

        <section className="card" style={{ padding: 20 }}>
          <div className="card-head">
            <div>
              <h2>تفکیک ۴ لایه استاندارد کارشناسی</h2>
              <p>جلوگیری از خلط ادعا با واقعیت مستند</p>
            </div>
          </div>
          <div style={{ display: "grid", gap: 12, fontSize: 12.5 }}>
            <div style={{ padding: 12, border: "1px solid #cbd5e1", borderRadius: 8 }}>
              <b style={{ color: "#15803d" }}>لایه ۱ — مفروضات مستند به مدارک پرونده:</b>
              <ul style={{ margin: "6px 0 0", paddingRight: 18 }}>
                {baseOpinion.section2_reviewed_documents.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
            <div style={{ padding: 12, border: "1px solid #cbd5e1", borderRadius: 8 }}>
              <b style={{ color: "#b45309" }}>لایه ۲ — اظهارات صرف طرفین (نیازمند احراز):</b>
              <p style={{ margin: "6px 0 4px" }}>
                <b>شاکی:</b> {baseOpinion.section4_party_statements.worker_claim}
              </p>
              <p style={{ margin: 0 }}>
                <b>خوانده:</b> {baseOpinion.section4_party_statements.employer_defense}
              </p>
            </div>
            <div style={{ padding: 12, border: "1px solid #cbd5e1", borderRadius: 8 }}>
              <b style={{ color: "#1d4ed8" }}>لایه ۳ — یافته‌های تحلیلی، مغایرت‌ها و موتور ریاضی:</b>
              <ul style={{ margin: "6px 0 0", paddingRight: 18 }}>
                {baseOpinion.section3_discrepancies_and_deficiencies.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
            <div style={{ padding: 12, border: "1px solid #1e3a8a", borderRadius: 8 }}>
              <b style={{ color: "#1e3a8a" }}>لایه ۴ — استنباط و نتیجه‌گیری نهایی کارشناس:</b>
              <p style={{ margin: "6px 0 0", whiteSpace: "pre-line" }}>
                {baseOpinion.section8_final_conclusion_and_verdict}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

// ============================================================================
// CORE 2 VIEW: بانک زمان‌مند قوانین کار، ۱۰ آیین‌نامه حفاظت فنی و آرای دیوان عدالت اداری (`legal_kb`)
// ============================================================================

export function TemporalLegalKbView({
  legalKb,
  onAddLegalEntry,
}: {
  legalKb: TemporalLegalEntry[];
  onAddLegalEntry: (entry: TemporalLegalEntry) => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [targetYearFilter, setTargetYearFilter] = useState<number | "all">("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [draft, setDraft] = useState({
    doc_type: "court_ruling" as LegalDocType,
    code_or_number: "",
    title: "",
    issuing_authority: "هیأت عمومی دیوان عدالت اداری",
    approval_date_jalali: "۱۴۰۴/۰۵/۱۰",
    effective_from_year: 1400,
    validity_status: "valid" as LegalValidityStatus,
    key_articles_text: "",
    expert_usage_guide: "",
    tags: "حق اشعه، سنوات، دیوان عدالت اداری",
  });

  const filteredLaws = useMemo(() => {
    return legalKb.filter((item) => {
      if (typeFilter !== "all" && item.doc_type !== typeFilter) return false;
      if (targetYearFilter !== "all") {
        const y = Number(targetYearFilter);
        if (
          item.effective_from_year > y ||
          (item.effective_to_year !== null && item.effective_to_year < y)
        ) {
          return false;
        }
      }
      if (search.trim()) {
        const q = search.trim();
        const hay = `${item.code_or_number} ${item.title} ${item.key_articles_text} ${item.expert_usage_guide} ${item.tags.join(" ")}`;
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [legalKb, typeFilter, targetYearFilter, search]);

  const docTypeLabels: Record<LegalDocType, string> = {
    labor_law: "قانون کار جمهوری اسلامی ایران",
    safety_regulation: "آیین‌نامه حفاظت فنی و بهداشت کار",
    radiation_law: "قانون حفاظت در برابر اشعه",
    court_ruling: "رأی وحدت رویه / هیأت عمومی دیوان عدالت اداری",
    ministry_circular: "بخشنامه و مصوبه شورای عالی کار",
    dispute_board_ruling: "رویه هیأت‌های تشخیص و حل اختلاف",
    hard_hazardous_regulation: "آیین‌نامه مشاغل سخت و زیان‌آور",
    labor_relations_directive: "دستورالعمل روابط کار (۳۶، ۳۸ و ۴۰)",
    social_security_law: "قانون تأمین اجتماعی و مسئولیت مدنی",
    tax_law: "قانون مالیات‌های مستقیم (مالیات حقوق)",
  };

  const validityLabels: Record<LegalValidityStatus, string> = {
    valid: "معتبر و لازم‌الاجرا",
    amended: "اصلاح‌شده",
    repealed: "نسخ‌شده",
    partial_validity: "اعتبار جزئی",
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>
              بانک جامع قوانین کار، ۱۰ آیین‌نامه حفاظت فنی، قانون اشعه و آرای دیوان عدالت اداری
            </h2>
          </div>
          <button
            type="button"
            className="btn primary"
            onClick={() => setShowAddForm((v) => !v)}
          >
            {showAddForm ? "بستن فرم ثبت مستند قانونی" : "+ ثبت قانون، آیین‌نامه یا رأی دیوان جدید"}
          </button>
        </div>

        {/* Filters */}
        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            marginTop: 12,
          }}
        >
          <input
            className="field"
            style={{ flex: 1, minWidth: 240 }}
            placeholder="جستجو در متن ماده قانونی، شماره رأی دیوان، آیین‌نامه ایمنی، حق اشعه، ماده ۹۵..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="field"
            style={{ width: 250 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">همه انواع اسناد قانونی ({legalKb.length.toLocaleString("fa-IR")})</option>
            <option value="labor_law">مواد قانون کار و تأمین اجتماعی</option>
            <option value="safety_regulation">۱۰ آیین‌نامه تخصصی حفاظت فنی و ایمنی</option>
            <option value="radiation_law">قانون و آیین‌نامه حفاظت در برابر اشعه</option>
            <option value="court_ruling">آرای هیأت عمومی و وحدت رویه دیوان عدالت اداری</option>
          </select>
          <select
            className="field"
            style={{ width: 220 }}
            value={targetYearFilter}
            onChange={(e) =>
              setTargetYearFilter(e.target.value === "all" ? "all" : Number(e.target.value))
            }
          >
            <option value="all">فیلتر اعتبار زمانی: همه سال‌ها (۴۰ سال)</option>
            {Array.from({ length: 40 }, (_, i) => 1405 - i).map((y) => (
              <option key={y} value={y}>
                معتبر و لازم‌الاجرا در سال {toPersianDigits(y)}
              </option>
            ))}
          </select>
        </div>

        {showAddForm && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!draft.code_or_number.trim() || !draft.title.trim()) return;
              await onAddLegalEntry({
                id: "law-" + Date.now(),
                doc_type: draft.doc_type,
                code_or_number: draft.code_or_number.trim(),
                title: draft.title.trim(),
                issuing_authority: draft.issuing_authority.trim(),
                approval_date_jalali: draft.approval_date_jalali.trim(),
                effective_from_year: Number(draft.effective_from_year) || 1395,
                effective_to_year: null,
                validity_status: draft.validity_status,
                key_articles_text: draft.key_articles_text.trim(),
                expert_usage_guide: draft.expert_usage_guide.trim(),
                tags: draft.tags
                  .split(/[،,]/)
                  .map((t) => t.trim())
                  .filter(Boolean),
              });
              setShowAddForm(false);
            }}
            style={{
              marginTop: 16,
              padding: 16,
              border: "1px solid #93c5fd",
              borderRadius: 10,
            }}
          >
            <h3 style={{ marginTop: 0 }}>ثبت مستند قانونی / آیین‌نامه حفاظت فنی / رأی دیوان عدالت اداری</h3>
            <div className="form-grid">
              <div className="form-row">
                <label>نوع سند قانونی</label>
                <select
                  className="field"
                  value={draft.doc_type}
                  onChange={(e) =>
                    setDraft({ ...draft, doc_type: e.target.value as LegalDocType })
                  }
                >
                  <option value="court_ruling">رأی هیأت عمومی / وحدت رویه دیوان عدالت اداری</option>
                  <option value="safety_regulation">آیین‌نامه حفاظت فنی و بهداشت کار</option>
                  <option value="labor_law">قانون کار و تأمین اجتماعی</option>
                  <option value="radiation_law">قانون و مقررات حفاظت در برابر اشعه</option>
                </select>
              </div>
              <div className="form-row">
                <label>شماره ماده / شماره دادنامه دیوان</label>
                <input
                  className="field"
                  required
                  value={draft.code_or_number}
                  onChange={(e) => setDraft({ ...draft, code_or_number: e.target.value })}
                  placeholder="مثلاً: دادنامه شماره ۱۴۰۲۳۱۳۹۰۰۰۱۲۴۵ هیأت عمومی دیوان"
                />
              </div>
              <div className="form-row">
                <label>عنوان مستند</label>
                <input
                  className="field"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </div>
              <div className="form-row">
                <label>مرجع تصویب / صدور</label>
                <input
                  className="field"
                  value={draft.issuing_authority}
                  onChange={(e) => setDraft({ ...draft, issuing_authority: e.target.value })}
                />
              </div>
              <div className="form-row">
                <label>تاریخ تصویب (شمسی)</label>
                <input
                  className="field"
                  value={draft.approval_date_jalali}
                  onChange={(e) => setDraft({ ...draft, approval_date_jalali: e.target.value })}
                />
              </div>
              <div className="form-row">
                <label>سال شروع اعتبار و لازم‌الاجرا شدن</label>
                <PersianNumberInput
                  value={draft.effective_from_year}
                  onChangeValue={(val) =>
                    setDraft({ ...draft, effective_from_year: val })
                  }
                />
              </div>
            </div>
            <div className="form-row" style={{ marginTop: 12 }}>
              <label>متن کامل ماده قانونی / رأی دیوان عدالت اداری</label>
              <textarea
                className="field"
                rows={3}
                required
                value={draft.key_articles_text}
                onChange={(e) => setDraft({ ...draft, key_articles_text: e.target.value })}
              />
            </div>
            <div className="form-row" style={{ marginTop: 12 }}>
              <label>راهنمای کاربرد کارشناسی در لایحه و نظریه</label>
              <input
                className="field"
                required
                value={draft.expert_usage_guide}
                onChange={(e) => setDraft({ ...draft, expert_usage_guide: e.target.value })}
              />
            </div>
            <div style={{ marginTop: 12 }}>
              <button type="submit" className="btn primary">
                ذخیره در پایگاه دانش قوانین
              </button>
            </div>
          </form>
        )}
      </section>

      <div style={{ display: "grid", gap: 14 }}>
        {filteredLaws.map((law) => (
          <section key={law.id} className="card" style={{ padding: 18 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 12.5, color: "#1d4ed8", fontWeight: 700 }}>
                {docTypeLabels[law.doc_type]} · {law.code_or_number}
              </span>
              <span style={{ fontSize: 12, color: "#15803d" }}>
                وضعیت: {validityLabels[law.validity_status]} · مصوب {law.approval_date_jalali} (لازم‌الاجرا از{" "}
                {law.effective_from_year} تا {law.effective_to_year || "کنون"})
              </span>
            </div>
            <h3 style={{ margin: "0 0 8px", fontSize: 15.5 }}>{law.title}</h3>
            <p style={{ margin: "0 0 10px", fontSize: 13.5, lineHeight: 1.9 }}>
              <b>متن مستند قانونی:</b> {law.key_articles_text}
            </p>
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 12.5,
              }}
            >
              <b>راهنمای استناد کارشناسی در لایحه:</b> {law.expert_usage_guide}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// CORE 7 VIEW: بانک تجارب و سوابق نظریات کارشناسی (`experience_kb`)
// ============================================================================

export function ExperienceAndArchitectureView({
  experiences,
  onAddExperience,
  onUpdateExperience,
  onDeleteExperience,
}: {
  experiences: AnonymizedExperienceEntry[];
  onAddExperience: (entry: AnonymizedExperienceEntry) => Promise<void>;
  onUpdateExperience?: (entry: AnonymizedExperienceEntry) => Promise<void>;
  onDeleteExperience?: (id: string) => Promise<void>;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const emptyDraft = {
    category: STANDARD_EXPERIENCE_CATEGORIES[0] as string,
    customCategory: "",
    title: "",
    year_jalali: 1405,
    summary_facts_anonymized: "",
    causation_and_legal_reasoning: "",
    fault_distribution_summary: "",
    cited_regulations_text: "",
    reusable_clause_template: "",
    use_in_ai_training: true,
  };

  const [draft, setDraft] = useState(emptyDraft);

  const categories = useMemo(
    () =>
      Array.from(
        new Set([...STANDARD_EXPERIENCE_CATEGORIES, ...experiences.map((e) => e.category)])
      ),
    [experiences]
  );

  const activeAiCount = useMemo(
    () => experiences.filter((e) => e.use_in_ai_training !== false).length,
    [experiences]
  );

  const filteredExperiences = useMemo(() => {
    return experiences.filter((exp) => {
      if (categoryFilter !== "all" && exp.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim();
        const hay = `${exp.title} ${exp.category} ${exp.summary_facts_anonymized} ${exp.causation_and_legal_reasoning} ${exp.fault_distribution_summary} ${(exp.cited_regulations || []).join(" ")} ${exp.reusable_clause_template}`;
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [experiences, categoryFilter, searchQuery]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(""), 4500);
  };

  const handleCopyClause = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleStartAdd = () => {
    setEditingId(null);
    setDraft(emptyDraft);
    setShowForm(true);
  };

  const handleStartEdit = (exp: AnonymizedExperienceEntry) => {
    const isStandard = (STANDARD_EXPERIENCE_CATEGORIES as readonly string[]).includes(exp.category);
    setEditingId(exp.id);
    setDraft({
      category: isStandard ? exp.category : "__custom__",
      customCategory: isStandard ? "" : exp.category,
      title: exp.title,
      year_jalali: exp.year_jalali || 1405,
      summary_facts_anonymized: exp.summary_facts_anonymized,
      causation_and_legal_reasoning: exp.causation_and_legal_reasoning,
      fault_distribution_summary: exp.fault_distribution_summary,
      cited_regulations_text: (exp.cited_regulations || []).join("، "),
      reusable_clause_template: exp.reusable_clause_template,
      use_in_ai_training: exp.use_in_ai_training !== false,
    });
    setShowForm(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.causation_and_legal_reasoning.trim()) return;
    const resolvedCategory =
      draft.category === "__custom__"
        ? draft.customCategory.trim() || "سایر موضوعات کارشناسی"
        : draft.category;

    const citedRegs = draft.cited_regulations_text
      .split(/[،,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: AnonymizedExperienceEntry = {
      id: editingId || `exp-manual-${Date.now()}`,
      category: resolvedCategory,
      title: draft.title.trim(),
      year_jalali: Number(draft.year_jalali) || 1405,
      summary_facts_anonymized: draft.summary_facts_anonymized.trim() || "ثبت دستی توسط کارشناس رسمی",
      causation_and_legal_reasoning: draft.causation_and_legal_reasoning.trim(),
      fault_distribution_summary:
        draft.fault_distribution_summary.trim() || "مطابق استدلال فنی کارشناسی",
      cited_regulations:
        citedRegs.length > 0 ? citedRegs : ["قانون کار و آیین‌نامه‌های حفاظت فنی مرتبط"],
      reusable_clause_template:
        draft.reusable_clause_template.trim() || draft.causation_and_legal_reasoning.trim(),
      is_manual_training: true,
      use_in_ai_training: draft.use_in_ai_training,
    };

    setSaving(true);
    try {
      if (editingId && onUpdateExperience) {
        await onUpdateExperience(payload);
        showToast("تجربه کارشناسی با موفقیت ویرایش شد و الگوی آموزش هوش مصنوعی بروزرسانی گردید.");
      } else {
        await onAddExperience(payload);
        showToast(
          "تجربه جدید با موفقیت در بانک تجارب ثبت شد و از این پس به صورت خودکار در آموزش و تنظیم لوایح توسط هوش مصنوعی استفاده می‌شود."
        );
      }
      setShowForm(false);
      setEditingId(null);
      setDraft(emptyDraft);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAiTraining = async (exp: AnonymizedExperienceEntry) => {
    if (!onUpdateExperience) return;
    const nextVal = exp.use_in_ai_training === false;
    await onUpdateExperience({ ...exp, use_in_ai_training: nextVal });
    showToast(
      nextVal
        ? `سابقه «${exp.title}» در آموزش هوش مصنوعی فعال شد.`
        : `سابقه «${exp.title}» از الگوی آموزش هوش مصنوعی غیرفعال شد.`
    );
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>
              بانک تجارب و سوابق نظریات کارشناسی ({experiences.length.toLocaleString("fa-IR")} سابقه)
            </h2>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <span
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                background: "#dcfce7",
                color: "#166534",
                fontSize: 12.5,
                fontWeight: 700,
              }}
            >
              ✦ {activeAiCount.toLocaleString("fa-IR")} سابقه فعال در آموزش هوش مصنوعی
            </span>
            <button
              type="button"
              className="btn primary"
              onClick={() => (showForm && !editingId ? setShowForm(false) : handleStartAdd())}
            >
              {showForm && !editingId
                ? "بستن فرم ثبت تجربه"
                : "+ افزودن تجربه / نظریه جدید برای آموزش هوش مصنوعی"}
            </button>
          </div>
        </div>

        {statusMessage && (
          <div
            style={{
              marginTop: 12,
              padding: "10px 14px",
              borderRadius: 8,
              background: "#dcfce7",
              border: "1px solid #86efac",
              color: "#166534",
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            {statusMessage}
          </div>
        )}

        {/* Manual Add / Edit Experience Form for AI Learning */}
        {showForm && (
          <form
            onSubmit={handleSubmitForm}
            style={{
              marginTop: 16,
              padding: 18,
              borderRadius: 10,
              border: "2px solid #1e3a8a",
              background: "rgba(30, 58, 138, 0.03)",
              display: "grid",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15.5, color: "#1e3a8a" }}>
                  {editingId
                    ? "ویرایش سابقه کارشناسی در بانک تجارب"
                    : "ثبت دستی تجربه و نظریه کارشناسی جدید جهت آموزش بهتر هوش مصنوعی"}
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#475569" }}>
                  هر تجربه و بند استدلالی که اینجا وارد کنید، در زمان تنظیم لایحه و نظریه کارشناسی به عنوان الگوی اختصاصی شما در اختیار هوش مصنوعی قرار می‌گیرد. (ترجیحاً نام واقعی اشخاص را درج نکنید یا از [کارگر_شاکی] و [کارفرما_خوانده] استفاده کنید.)
                </p>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-row">
                <label>دسته‌بندی تخصصی *</label>
                <select
                  className="field"
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                >
                  {STANDARD_EXPERIENCE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__custom__">سایر (وارد کردن دسته‌بندی دلخواه)...</option>
                </select>
              </div>

              {draft.category === "__custom__" && (
                <div className="form-row">
                  <label>عنوان دسته‌بندی دلخواه *</label>
                  <input
                    className="field"
                    required
                    value={draft.customCategory}
                    onChange={(e) => setDraft({ ...draft, customCategory: e.target.value })}
                    placeholder="مثلاً: بیماری‌های شغلی / مشاغل سخت و زیان‌آور"
                  />
                </div>
              )}

              <div className="form-row">
                <label>سال شمسی نظریه / تجربه</label>
                <PersianNumberInput
                  value={draft.year_jalali}
                  onChangeValue={(val) => setDraft({ ...draft, year_jalali: val })}
                />
              </div>

              <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                <label>عنوان تجربه / موضوع پرونده *</label>
                <input
                  className="field"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="مثلاً: سقوط کارگر از نردبان غیراستاندارد در کارگاه ساختمانی و رد دفاعیه کارفرما در خصوص تحویل کلاه ایمنی"
                />
              </div>

              <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                <label>خلاصه وقایع و شرایط پرونده (ناشناس‌شده)</label>
                <textarea
                  className="field"
                  rows={2}
                  value={draft.summary_facts_anonymized}
                  onChange={(e) =>
                    setDraft({ ...draft, summary_facts_anonymized: e.target.value })
                  }
                  placeholder="شرح مختصر وضعیت کارگاه، حادثه یا اختلاف مزدی بین [کارگر_شاکی] و [کارفرما_خوانده]..."
                />
              </div>

              <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                <label>استدلال فنی، تحلیل رابطه سببیت و منطق کارشناسی (بخش اصلی یادگیری هوش مصنوعی) *</label>
                <textarea
                  className="field"
                  rows={3}
                  required
                  value={draft.causation_and_legal_reasoning}
                  onChange={(e) =>
                    setDraft({ ...draft, causation_and_legal_reasoning: e.target.value })
                  }
                  placeholder="دقیقاً بنویسید چرا کارفرما یا عوامل دیگر مقصر بوده‌اند، چگونه دفاعیات بی‌اساس رد شده یا چگونه مطالبات احراز گردیده است تا هوش مصنوعی همین منطق را بیاموزد..."
                />
              </div>

              <div className="form-row">
                <label>نتیجه کارشناسی (تسهیم درصد تقصیر یا نتیجه مطالبات)</label>
                <input
                  className="field"
                  value={draft.fault_distribution_summary}
                  onChange={(e) =>
                    setDraft({ ...draft, fault_distribution_summary: e.target.value })
                  }
                  placeholder="مثلاً: کارفرما: ۷۵٪ | سرپرست کارگاه: ۱۵٪ | کارگر: ۱۰٪"
                />
              </div>

              <div className="form-row">
                <label>مواد قانونی و آیین‌نامه‌های استنادی (جداشده با ویرگول)</label>
                <input
                  className="field"
                  value={draft.cited_regulations_text}
                  onChange={(e) =>
                    setDraft({ ...draft, cited_regulations_text: e.target.value })
                  }
                  placeholder="مثال: مواد ۸۵ و ۹۵ قانون کار، ماده ۱۴ آیین‌نامه کار در ارتفاع، دادنامه ۳۲۵ دیوان"
                />
              </div>

              <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                <label>بند استدلالی و ادبیات نمونه کارشناس (الگوی سبک نگارش برای هوش مصنوعی)</label>
                <textarea
                  className="field"
                  rows={3}
                  value={draft.reusable_clause_template}
                  onChange={(e) =>
                    setDraft({ ...draft, reusable_clause_template: e.target.value })
                  }
                  placeholder="پاراگراف رسمی و کوبنده‌ای که دوست دارید هوش مصنوعی از لحن و ساختار آن در لوایح و نظریات آینده الهام بگیرد..."
                />
              </div>
            </div>

            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={draft.use_in_ai_training}
                onChange={(e) => setDraft({ ...draft, use_in_ai_training: e.target.checked })}
              />
              <span>
                استفاده فعال از این تجربه برای آموزش و هدایت هوش مصنوعی هنگام تنظیم لوایح و نظریات کارشناسی
              </span>
            </label>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving
                  ? "در حال ذخیره…"
                  : editingId
                  ? "ذخیره تغییرات تجربه"
                  : "✓ ثبت تجربه در بانک تجارب و فعال‌سازی در هوش مصنوعی"}
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setDraft(emptyDraft);
                }}
              >
                انصراف
              </button>
            </div>
          </form>
        )}

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
          <input
            className="field"
            style={{ flex: 1, minWidth: 240 }}
            placeholder="جستجو در سوابق نظریات کارشناسی، موضوع حادثه، حق اشعه، سنوات..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select
            className="field"
            style={{ width: 250 }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">همه دسته‌بندی‌های تخصصی</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </section>

      <div style={{ display: "grid", gap: 14 }}>
        {filteredExperiences.map((exp) => {
          const isAiActive = exp.use_in_ai_training !== false;
          return (
            <section
              key={exp.id}
              className="card"
              style={{
                padding: 20,
                borderRight: isAiActive ? "4px solid #15803d" : "4px solid #94a3b8",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: "#1d4ed8" }}>
                    دسته‌بندی تخصصی: {exp.category} · سال {toPersianDigits(exp.year_jalali)}
                  </span>
                  {exp.is_manual_training && (
                    <span
                      style={{
                        fontSize: 11.5,
                        padding: "2px 8px",
                        borderRadius: 6,
                        background: "#eff6ff",
                        color: "#1e40af",
                        fontWeight: 700,
                      }}
                    >
                      ثبت دستی کارشناس
                    </span>
                  )}
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                  {onUpdateExperience && (
                    <button
                      type="button"
                      className="btn secondary btn-sm"
                      onClick={() => void handleToggleAiTraining(exp)}
                      style={{
                        borderColor: isAiActive ? "#15803d" : "#94a3b8",
                        color: isAiActive ? "#15803d" : "#64748b",
                      }}
                    >
                      {isAiActive ? "✓ فعال در آموزش هوش مصنوعی" : "○ غیرفعال در هوش مصنوعی"}
                    </button>
                  )}
                  {onUpdateExperience && (
                    <button
                      type="button"
                      className="btn secondary btn-sm"
                      onClick={() => handleStartEdit(exp)}
                    >
                      ویرایش
                    </button>
                  )}
                  {onDeleteExperience &&
                    (confirmDeleteId === exp.id ? (
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        <button
                          type="button"
                          className="btn primary btn-sm"
                          style={{ background: "#dc2626", borderColor: "#dc2626" }}
                          onClick={async () => {
                            await onDeleteExperience(exp.id);
                            setConfirmDeleteId(null);
                            showToast("سابقه انتخاب‌شده از بانک تجارب حذف شد.");
                          }}
                        >
                          تأیید حذف
                        </button>
                        <button
                          type="button"
                          className="btn secondary btn-sm"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          لغو
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn secondary btn-sm"
                        onClick={() => setConfirmDeleteId(exp.id)}
                      >
                        حذف
                      </button>
                    ))}
                </div>
              </div>
              <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>{exp.title}</h3>
              <p style={{ margin: "0 0 8px", fontSize: 13.5, lineHeight: 1.9 }}>
                <b>خلاصه موضوع پرونده:</b> {exp.summary_facts_anonymized}
              </p>
              <p style={{ margin: "0 0 8px", fontSize: 13.5, lineHeight: 1.9 }}>
                <b>استدلال فنی و رابطه سببیت:</b> {exp.causation_and_legal_reasoning}
              </p>
              <p style={{ margin: "0 0 8px", fontSize: 13, color: "#b45309", fontWeight: 600 }}>
                <b>نتیجه کارشناسی (تسهیم تقصیر / مطالبات):</b> {exp.fault_distribution_summary}
              </p>
              {Array.isArray(exp.cited_regulations) && exp.cited_regulations.length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                  {exp.cited_regulations.map((reg, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: 11.5,
                        padding: "3px 9px",
                        borderRadius: 6,
                        background: "#f1f5f9",
                        color: "#334155",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      {reg}
                    </span>
                  ))}
                </div>
              )}
              <div
                style={{
                  padding: 12,
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ flex: 1, fontSize: 12.5 }}>
                  <b>بند استدلالی آماده درج در لایحه/نظریه:</b> «{exp.reusable_clause_template}»
                </div>
                <button
                  type="button"
                  className="btn secondary btn-sm"
                  onClick={() => handleCopyClause(exp.id, exp.reusable_clause_template)}
                >
                  {copiedId === exp.id ? "✓ کپی شد" : "کپی بند استدلالی"}
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// CORE 7.5 VIEW: ایجنت هوشمند دستیار و ممیز کارشناس رسمی (موتور یادگیرنده داخلی بدون نیاز به توکن)
// شامل ۴ ماژول: ۱. تطبیق سوابق و تقلید سبک نگارش کارشناس ۲. ممیز اسناد و کشف تناقض
// ۳. پیش‌بینی اعتراض وکیل و رد دفاعیات کارفرما ۴. استخراج خودکار اطلاعات از متن خام صورتجلسه
// ============================================================================

export function ExpertInternalAgentView({
  activeCase,
  allCases,
  experiences,
  wageTables,
  legalKb,
  expertName,
  onSaveCase,
  onArchiveToExperienceKb,
  onJumpToOpinion,
}: {
  activeCase: LaborAppraisalCase;
  allCases: LaborAppraisalCase[];
  experiences: AnonymizedExperienceEntry[];
  wageTables: StatutoryWageYearRow[];
  legalKb: TemporalLegalEntry[];
  expertName: string;
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onArchiveToExperienceKb: (entry: AnonymizedExperienceEntry) => Promise<void>;
  onJumpToOpinion: () => void;
}) {
  const [subTab, setSubTab] = useState<"precedents" | "cross_audit" | "rebuttals" | "extractor">("precedents");
  const [agentNotice, setAgentNotice] = useState("");
  const [rawMinutesInput, setRawMinutesInput] = useState("");
  const [includeClaimPeriodsOnExtract, setIncludeClaimPeriodsOnExtract] = useState(true);
  const [includeAccidentSceneOnExtract, setIncludeAccidentSceneOnExtract] = useState(true);
  const [newRuleDefense, setNewRuleDefense] = useState("");
  const [newRuleRebuttal, setNewRuleRebuttal] = useState("");
  const [newRuleLaw, setNewRuleLaw] = useState("مواد ۸۵، ۹۱ و تبصره ۲ ماده ۹۵ قانون کار");

  const memoryProfile = useMemo(
    () => computeExpertStyleMemoryProfile(experiences, allCases),
    [experiences, allCases]
  );

  const precedentMatches = useMemo(
    () => matchPrecedentsAndStyleForCase(activeCase, experiences),
    [activeCase, experiences]
  );

  const legalKbMatches = useMemo(
    () => matchApplicableLegalKbWithTfIdf(activeCase, legalKb),
    [activeCase, legalKb]
  );

  const sixCategoriesChecklist = useMemo(
    () => evaluateSixDocumentCategoriesChecklist(activeCase),
    [activeCase]
  );

  const auditFindings = useMemo(
    () => runAgentCrossExaminationAudit(activeCase, wageTables),
    [activeCase, wageTables]
  );

  const predictedRebuttals = useMemo(
    () => predictCounterPartyObjectionsAndRebuttals(activeCase, experiences),
    [activeCase, experiences]
  );

  const extractedPreview = useMemo(
    () => (rawMinutesInput.trim().length > 10 ? extractCaseFactsFromRawPersianText(rawMinutesInput) : null),
    [rawMinutesInput]
  );

  const notify = (msg: string) => {
    setAgentNotice(msg);
    setTimeout(() => setAgentNotice(""), 5500);
  };

  const injectedClauses = activeCase.agent_injected_clauses || [];

  const handleInjectClauseToCase = async (clause: string, sourceLabel: string) => {
    const clean = toPersianDigits(clause.trim());
    if (!clean) return;
    if (injectedClauses.includes(clean)) {
      notify("این بند استدلالی قبلاً به لایحه و نظریه این پرونده اضافه شده است.");
      return;
    }
    await onSaveCase({
      ...activeCase,
      agent_injected_clauses: [...injectedClauses, clean],
    });
    notify(`✓ بند استدلالی (${sourceLabel}) به متن لایحه و نظریه کارشناسی این پرونده تزریق شد.`);
  };

  const handleApplyPrecedentFaultAndClause = async (
    match: ReturnType<typeof matchPrecedentsAndStyleForCase>[number]
  ) => {
    const updatedAccident = applyPrecedentFaultSharesToAccidentData(
      activeCase.accident_data,
      match.parsed_fault_shares,
      match.experience.title,
      match.experience.cited_regulations
    );
    const cleanClause = toPersianDigits(match.personalized_clause_for_case.trim());
    const nextClauses = injectedClauses.includes(cleanClause)
      ? injectedClauses
      : [...injectedClauses, cleanClause];

    await onSaveCase({
      ...activeCase,
      accident_data: updatedAccident,
      agent_injected_clauses: nextClauses,
    });
    notify(
      `✓ درصدهای تقصیر سابقه مشابه (کارفرما: ${toPersianDigits(match.parsed_fault_shares.employer_percent)}٪ | سرپرست: ${toPersianDigits(match.parsed_fault_shares.supervisor_percent)}٪ | کارگر: ${toPersianDigits(match.parsed_fault_shares.worker_percent)}٪) در ماتریس حادثه پرونده اعمال شد و بند استدلالی نیز به نظریه تزریق گردید.`
    );
  };

  const handleRemoveInjectedClause = async (idx: number) => {
    const next = injectedClauses.filter((_: string, i: number) => i !== idx);
    await onSaveCase({
      ...activeCase,
      agent_injected_clauses: next,
    });
    notify("بند انتخاب‌شده از فهرست بندهای تزریقی پرونده حذف شد.");
  };

  const handleLearnCurrentCasePattern = async () => {
    const entry = buildAnonymizedExperienceFromCase(activeCase, wageTables, legalKb);
    await onArchiveToExperienceKb(entry);
    notify(
      `✓ الگوی استدلالی، استنادات قانونی و سبک نگارش پرونده ${toPersianDigits(activeCase.case_code)} در «بانک تجارب» ثبت شد و ضریب تطابق سبک ایجنت ارتقا یافت.`
    );
  };

  const handleSaveNewRebuttalRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleDefense.trim() || !newRuleRebuttal.trim()) return;
    const newExp: AnonymizedExperienceEntry = {
      id: "exp-manual-rule-" + Date.now(),
      category:
        activeCase.case_category === "workplace_accident"
          ? "سقوط از ارتفاع"
          : "مطالبات مزدی و ماده ۱۴۸ بیمه",
      title: `قاعده رد دفاعیه کارفرما: ${newRuleDefense.trim().slice(0, 75)}`,
      year_jalali: 1405,
      summary_facts_anonymized: `ادعای کلیشه‌ای کارفرما / وکیل مقابل: ${newRuleDefense.trim()}`,
      causation_and_legal_reasoning: newRuleRebuttal.trim(),
      fault_distribution_summary: "رد دفاعیه کارفرما و تثبیت مسئولیت قانونی بر اساس قواعد آمره",
      cited_regulations: newRuleLaw
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean),
      reusable_clause_template: newRuleRebuttal.trim(),
      is_manual_training: true,
      use_in_ai_training: true,
    };
    await onArchiveToExperienceKb(newExp);
    setNewRuleDefense("");
    setNewRuleRebuttal("");
    notify(
      "✓ قاعده جدید «ادعای کارفرما ← پاسخ کارشناس» در حافظه دائمی ایجنت ثبت شد و در تمام پرونده‌های بعدی اعمال می‌گردد."
    );
  };

  const handleApplyExtractedFacts = async () => {
    if (!extractedPreview) return;
    const updated: LaborAppraisalCase = {
      ...activeCase,
      worker_name: extractedPreview.detected_worker_name || activeCase.worker_name,
      worker_national_id: extractedPreview.detected_national_id || activeCase.worker_national_id,
      employer_name: extractedPreview.detected_employer_name || activeCase.employer_name,
      employer_workshop_code: extractedPreview.detected_workshop_code || activeCase.employer_workshop_code,
      worker_job_title: extractedPreview.detected_job_title || activeCase.worker_job_title,
      claimed_start_date: extractedPreview.detected_start_date || activeCase.claimed_start_date,
      claimed_end_date: extractedPreview.detected_end_date || activeCase.claimed_end_date,
      case_category: extractedPreview.detected_category || activeCase.case_category,
      worker_statements: extractedPreview.synthesized_worker_statement || activeCase.worker_statements,
      claim_periods:
        includeClaimPeriodsOnExtract && extractedPreview.generated_claim_periods.length > 0
          ? extractedPreview.generated_claim_periods
          : activeCase.claim_periods,
      accident_data:
        includeAccidentSceneOnExtract && extractedPreview.generated_accident_data
          ? extractedPreview.generated_accident_data
          : activeCase.accident_data,
    };
    await onSaveCase(updated);
    notify(
      "✓ مشخصات هویتی، اظهارات، جدول سنواتی محاسبات و صحنه حادثه استخراج‌شده از متن صورتجلسه با موفقیت در پرونده جایگذاری شد."
    );
  };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* Memory & Style Maturity Banner */}
      <section
        className="card"
        style={{
          padding: 18,
          border: "1px solid #cbd5e1",
          background: "#f8fafc",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <div style={{ display: "grid", gap: 6, maxWidth: 760 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span
                style={{
                  background: "#1e3a8a",
                  color: "#ffffff",
                  padding: "3px 10px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                موتور استنتاج و پردازش متن فارسی داخلی (Internal Expert Rule & NLP Engine — ۱۰۰٪ رایگان و بدون توکن)
              </span>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "3px 10px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                تطابق فعلی با ادبیات کارشناس ({expertName}): {toPersianDigits(memoryProfile.style_adaptation_percent)}٪
              </span>
            </div>
            <h3 style={{ margin: "2px 0 0", fontSize: 16, color: "#0f172a" }}>
              ایجنت هوشمند دستیار و ممیز پرونده کلاسه {toPersianDigits(activeCase.case_code)}
            </h3>
            <p style={{ margin: 0, fontSize: 12.5, color: "#475569", lineHeight: 1.8 }}>
              این دستیار هوشمند با الگوریتم داخلی تطبیق واژگانی فارسی، مقایسه ریاضی تاریخ‌های شمسی و قواعد آمره قانون کار، تمام «بانک تجارب دستی شما» و «بانک قوانین» را اسکن کرده و با هر پرونده‌ای که تأیید نهایی می‌کنید، سبک استدلال و درصد تقصیر پیشنهادی شما را یاد می‌گیرد.
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className="btn primary btn-sm"
              onClick={() => void handleLearnCurrentCasePattern()}
            >
              + ثبت و آموزش الگوی همین پرونده به حافظه ایجنت
            </button>
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={onJumpToOpinion}
            >
              مشاهده متن لایحه و نظریه ({toPersianDigits(injectedClauses.length)} بند تزریق‌شده)
            </button>
          </div>
        </div>

        {/* Memory Stats Strip */}
        <div
          style={{
            marginTop: 14,
            paddingTop: 12,
            borderTop: "1px solid #e2e8f0",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: 10,
          }}
        >
          <div style={{ background: "#ffffff", padding: "10px 12px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11.5, color: "#64748b" }}>سوابق فعال در بانک تجارب</div>
            <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: "#1e3a8a", marginTop: 2 }}>
              {toPersianDigits(memoryProfile.total_active_experiences)} تجربه + {toPersianDigits(legalKbMatches.length)} قانون منطبق
            </div>
          </div>
          <div style={{ background: "#ffffff", padding: "10px 12px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11.5, color: "#64748b" }}>چک‌لیست مدارک ۶گانه پرونده</div>
            <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: "#15803d", marginTop: 2 }}>
              {toPersianDigits(sixCategoriesChecklist.filter((c) => c.total_count > 0).length)} از ۶ دسته مدرک ثبت‌شده
            </div>
          </div>
          <div style={{ background: "#ffffff", padding: "10px 12px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11.5, color: "#64748b" }}>یافته‌های ممیزی تاریخ، بیمه و مزد</div>
            <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: "#b45309", marginTop: 2 }}>
              {toPersianDigits(auditFindings.length)} نکته ممیزی و تناقض
            </div>
          </div>
          <div style={{ background: "#ffffff", padding: "10px 12px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11.5, color: "#64748b" }}>پیش‌بینی اعتراض وکیل مقابل</div>
            <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: "#0f766e", marginTop: 2 }}>
              {toPersianDigits(predictedRebuttals.length)} بند دفاعی آماده تزریق
            </div>
          </div>
        </div>

        {agentNotice && (
          <div
            style={{
              marginTop: 12,
              padding: "10px 14px",
              borderRadius: 8,
              background: "#dcfce7",
              border: "1px solid #86efac",
              color: "#166534",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {agentNotice}
          </div>
        )}
      </section>

      {/* Active Injected Clauses Box */}
      {injectedClauses.length > 0 && (
        <section className="card" style={{ padding: 16, border: "1px solid #86efac", background: "#f0fdf4" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
            <strong style={{ fontSize: 13.5, color: "#166534" }}>
              بندهای استدلالی تزریق‌شده توسط ایجنت در لایحه و نظریه این پرونده ({toPersianDigits(injectedClauses.length)} بند):
            </strong>
            <button type="button" className="btn primary btn-sm" onClick={onJumpToOpinion}>
              رفتن به تب ۵ و مشاهده در متن کامل لایحه/نظریه ←
            </button>
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            {injectedClauses.map((clause: string, i: number) => (
              <div
                key={i}
                style={{
                  background: "#ffffff",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #bbf7d0",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  fontSize: 12.5,
                  lineHeight: 1.8,
                }}
              >
                <span>
                  <b>بند ({toPersianDigits(i + 1)}):</b> {clause}
                </span>
                <button
                  type="button"
                  className="btn secondary btn-sm"
                  onClick={() => void handleRemoveInjectedClause(i)}
                >
                  حذف بند
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4 Sub-Modules Switcher */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          padding: 8,
          background: "#ffffff",
          borderRadius: 10,
          border: "1px solid #cbd5e1",
        }}
      >
        <button
          type="button"
          className={"btn " + (subTab === "precedents" ? "primary" : "secondary")}
          onClick={() => setSubTab("precedents")}
        >
          ۱. تطبیق هوشمند با بانک تجارب و قوانین ({toPersianDigits(precedentMatches.length)})
        </button>
        <button
          type="button"
          className={"btn " + (subTab === "cross_audit" ? "primary" : "secondary")}
          onClick={() => setSubTab("cross_audit")}
        >
          ۲. ممیز تاریخ اسناد، بیمه و مدارک ۶گانه ({toPersianDigits(auditFindings.length)})
        </button>
        <button
          type="button"
          className={"btn " + (subTab === "rebuttals" ? "primary" : "secondary")}
          onClick={() => setSubTab("rebuttals")}
        >
          ۳. پیش‌بینی اعتراض طرفین (تقصیر &gt; ۵۰٪ و تبصره ۲ ماده ۹۵) ({toPersianDigits(predictedRebuttals.length)})
        </button>
        <button
          type="button"
          className={"btn " + (subTab === "extractor" ? "primary" : "secondary")}
          onClick={() => setSubTab("extractor")}
        >
          ۴. استخراج‌گر متن خام صورتجلسه و ساخت خودکار جداول
        </button>
      </div>

      {/* SUB-MODULE 1: Precedent Matcher & Writing Style Cloner */}
      {subTab === "precedents" && (
        <div style={{ display: "grid", gap: 14 }}>
          <section className="card" style={{ padding: 18 }}>
            <h3 style={{ margin: "0 0 6px", fontSize: 15.5 }}>
              ماژول ۱: دستیار تطبیق‌دهنده با بانک تجارب و قوانین (الگوریتم امتیازدهی واژگانی فارسی — ۱۰۰٪ موتور داخلی)
            </h3>
            <p style={{ margin: 0, fontSize: 12.5, color: "#475569", lineHeight: 1.8 }}>
              موتور داخلی با الگوریتم امتیازدهی کلیدواژه‌های حقوقی و فنی (تطبیق ساختار حادثه، نوع دستگاه، مواد قانونی، پرتوکاری و ماده ۱۴۸) تمام «بانک تجارب دستی شما» و «بانک قوانین» را اسکن کرده و هم بند استدلالی و هم درصد تقصیر پیشنهادی شما را آماده اعمال خودکار نموده است:
            </p>
          </section>

          {precedentMatches.map((match) => (
            <section
              key={match.experience.id}
              className="card"
              style={{
                padding: 18,
                border: "1px solid #cbd5e1",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span
                    className="tabular-nums"
                    style={{
                      background: match.similarity_percent >= 75 ? "#dcfce7" : "#dbeafe",
                      color: match.similarity_percent >= 75 ? "#166534" : "#1e40af",
                      padding: "3px 10px",
                      borderRadius: 6,
                      fontWeight: 800,
                      fontSize: 12.5,
                    }}
                  >
                    امتیاز تطابق کل: {toPersianDigits(match.similarity_percent)}٪ (وزن واژگانی:{" "}
                    {toPersianDigits(match.tfidf_score)})
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: "#334155" }}>
                    دسته: {match.experience.category} · سال {toPersianDigits(match.experience.year_jalali)}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn secondary btn-sm"
                    style={{ borderColor: "#b45309", color: "#b45309", fontWeight: 700 }}
                    onClick={() => void handleApplyPrecedentFaultAndClause(match)}
                  >
                    ⚡ اعمال خودکار درصد تقصیر ({toPersianDigits(match.parsed_fault_shares.employer_percent)}٪ کارفرما) و استدلال در پرونده
                  </button>
                  <button
                    type="button"
                    className="btn primary btn-sm"
                    onClick={() =>
                      void handleInjectClauseToCase(
                        match.personalized_clause_for_case,
                        `تطبیق با سابقه: ${match.experience.title.slice(0, 35)}`
                      )
                    }
                  >
                    + تزریق فقط بند استدلالی در نظریه
                  </button>
                </div>
              </div>

              <h4 style={{ margin: "0 0 8px", fontSize: 15 }}>{match.experience.title}</h4>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                {match.matched_signals.map((sig, idx) => (
                  <span
                    key={idx}
                    style={{
                      fontSize: 11.5,
                      padding: "2px 8px",
                      borderRadius: 6,
                      background: "#f1f5f9",
                      color: "#1e3a8a",
                      border: "1px solid #cbd5e1",
                    }}
                  >
                    ✓ {sig}
                  </span>
                ))}
              </div>

              <p style={{ margin: "0 0 8px", fontSize: 12.5, color: "#b45309", fontWeight: 700 }}>
                درصد تقصیر / نتیجه استخراج‌شده از این تجربه: {match.suggested_fault_summary}
              </p>

              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  lineHeight: 1.9,
                }}
              >
                <b>پیش‌نویس بازنویسی‌شده با ادبیات شما برای پرونده {toPersianDigits(activeCase.case_code)}:</b>
                <div style={{ marginTop: 4, color: "#0f172a" }}>«{match.personalized_clause_for_case}»</div>
              </div>
            </section>
          ))}

          {/* Simultaneous Legal KB TF-IDF Matches */}
          <section className="card" style={{ padding: 18, border: "1px solid #cbd5e1" }}>
            <h4 style={{ margin: "0 0 6px", fontSize: 15, color: "#1e3a8a" }}>
              مواد قانونی، آیین‌نامه‌های حفاظت فنی و آرای دیوان منطبق در «بانک قوانین» (معتبر در بازه زمانی پرونده)
            </h4>
            <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "#475569" }}>
              نتایج اسکن همزمان «بانک قوانین» بر اساس کلیدواژه‌های پرونده و بازه سال‌های اشتغال شاکی:
            </p>
            <div style={{ display: "grid", gap: 10 }}>
              {legalKbMatches.slice(0, 6).map((lm) => (
                <div
                  key={lm.law.id}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 240 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 4 }}>
                      <span
                        className="tabular-nums"
                        style={{
                          background: "#dbeafe",
                          color: "#1e40af",
                          padding: "2px 8px",
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 700,
                        }}
                      >
                        تطابق قانونی: {toPersianDigits(lm.relevance_percent)}٪
                      </span>
                      <strong style={{ fontSize: 13.5, color: "#0f172a" }}>
                        {lm.law.code_or_number} — {lm.law.title}
                      </strong>
                      <span style={{ fontSize: 11.5, color: "#64748b" }}>
                        (مصوب {toPersianDigits(lm.law.approval_date_jalali)})
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.75 }}>
                      {lm.law.key_articles_text}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn secondary btn-sm"
                    onClick={() =>
                      void handleInjectClauseToCase(lm.injectable_legal_clause, lm.law.code_or_number)
                    }
                  >
                    + تزریق مستند قانونی در نظریه
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUB-MODULE 2: Document Cross-Examination Auditor & 6-Category Checklist */}
      {subTab === "cross_audit" && (
        <div style={{ display: "grid", gap: 14 }}>
          <section className="card" style={{ padding: 18 }}>
            <h3 style={{ margin: "0 0 6px", fontSize: 15.5 }}>
              ماژول ۲: ایجنت ممیز و کشف تناقض اسناد (مقایسه ریاضی تاریخ‌ها، لیست بیمه با فیش حقوقی، جدول ۴۰ ساله و مدارک ۶گانه)
            </h3>
            <p style={{ margin: 0, fontSize: 12.5, color: "#475569", lineHeight: 1.8 }}>
              مقایسه ریاضی تاریخ تحویل وسایل ایمنی با تاریخ حادثه، مقایسه روزهای کارکرد در لیست بیمه با فیش حقوقی، مقایسه مزد پرداختی با جدول ۴۰ ساله شورای عالی کار (۱۳۶۶ تا ۱۴۰۵) و جدول بررسی نقص مدارک ۶گانه:
            </p>
          </section>

          {/* 6-Category Document Matrix & Checklist */}
          <section className="card" style={{ padding: 18, border: "1px solid #cbd5e1" }}>
            <h4 style={{ margin: "0 0 10px", fontSize: 14.5, color: "#1e3a8a" }}>
              ماتریس ممیزی و چک‌لیست مدارک ۶گانه پرونده
            </h4>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 10,
              }}
            >
              {sixCategoriesChecklist.map((cat) => (
                <div
                  key={cat.category}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border:
                      cat.status === "complete"
                        ? "1px solid #86efac"
                        : cat.status === "partial_or_disputed"
                        ? "1px solid #fcd34d"
                        : "1px solid #cbd5e1",
                    background:
                      cat.status === "complete"
                        ? "#f0fdf4"
                        : cat.status === "partial_or_disputed"
                        ? "#fffbeb"
                        : "#f8fafc",
                    display: "grid",
                    gap: 6,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <strong style={{ fontSize: 12.5, color: "#0f172a" }}>{cat.label}</strong>
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 6,
                        background:
                          cat.status === "complete"
                            ? "#dcfce7"
                            : cat.status === "partial_or_disputed"
                            ? "#fef3c7"
                            : "#e2e8f0",
                        color:
                          cat.status === "complete"
                            ? "#166534"
                            : cat.status === "partial_or_disputed"
                            ? "#92400e"
                            : "#475569",
                      }}
                    >
                      {cat.status === "complete"
                        ? `✓ تکمیل (${toPersianDigits(cat.verified_count)} سند)`
                        : cat.status === "partial_or_disputed"
                        ? `⚠ دارای سند مورد خدشه (${toPersianDigits(cat.disputed_count)})`
                        : "فاقد مدرک ثبت‌شده"}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: "#475569", lineHeight: 1.7 }}>
                    {cat.legal_consequence}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {auditFindings.map((finding) => (
            <section
              key={finding.id}
              className="card"
              style={{
                padding: 18,
                border:
                  finding.severity === "critical"
                    ? "1px solid #fca5a5"
                    : finding.severity === "warning"
                    ? "1px solid #fcd34d"
                    : "1px solid #86efac",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span
                    style={{
                      padding: "3px 10px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      background:
                        finding.severity === "critical"
                          ? "#fee2e2"
                          : finding.severity === "warning"
                          ? "#fef3c7"
                          : "#dcfce7",
                      color:
                        finding.severity === "critical"
                          ? "#991b1b"
                          : finding.severity === "warning"
                          ? "#92400e"
                          : "#166534",
                    }}
                  >
                    {finding.severity === "critical"
                      ? "تناقض ریاضی / نقض آمره قانونی"
                      : finding.severity === "warning"
                      ? "هشدار ممیزی مستندات"
                      : "تأیید تطابق"}
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: "#1e3a8a" }}>
                    {finding.category_label}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn primary btn-sm"
                  onClick={() => void handleInjectClauseToCase(finding.injectable_clause, finding.category_label)}
                >
                  + تزریق استدلال این تناقض در نظریه کارشناسی
                </button>
              </div>

              <h4 style={{ margin: "0 0 6px", fontSize: 15 }}>{finding.title}</h4>
              <p style={{ margin: "0 0 8px", fontSize: 13, lineHeight: 1.85, color: "#334155" }}>
                {finding.detailed_analysis}
              </p>
              <div style={{ fontSize: 12.5, color: "#475569", marginBottom: 8 }}>
                <b>مقایسه مستندات:</b> {finding.evidence_comparison} &nbsp;|&nbsp; <b>مستند قانونی:</b>{" "}
                {finding.legal_citation}
              </div>
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  fontSize: 12.5,
                  lineHeight: 1.85,
                }}
              >
                <b>بند آماده درج در نظریه/لایحه:</b> «{finding.injectable_clause}»
              </div>
            </section>
          ))}
        </div>
      )}

      {/* SUB-MODULE 3: Impartial Two-Sided Claims & Defenses Auditor (Worker vs Employer) */}
      {subTab === "rebuttals" && (
        <div style={{ display: "grid", gap: 14 }}>
          <section className="card" style={{ padding: 18 }}>
            <h3 style={{ margin: "0 0 6px", fontSize: 15.5 }}>
              ماژول ۳: ایجنت ممیزی متوازن ادعاها و دفاعیات طرفین (بررسی ادله کارگر و کارفرما + کنترل تبصره ۲ ماده ۹۵ و ذیل ماده ۹۱)
            </h3>
            <p style={{ margin: 0, fontSize: 12.5, color: "#475569", lineHeight: 1.8 }}>
              این موتور از جایگاه کارشناس رسمی بی‌طرف، هم ادعاهای غیرمستند خواهان (مانند ادعای اضافه‌کاری بدون مدرک یا عدم استفاده از وسیله ایمنی تحویل‌شده) و هم دفاعیات غیرمستند خوانده (مانند تحویل وسیله بدون آموزش و نظارت موضوع تبصره ۲ ماده ۹۵) را ممیزی کرده و بند استدلالی متوازن را پیشنهاد می‌دهد:
            </p>
          </section>

          {predictedRebuttals.map((reb) => (
            <section
              key={reb.id}
              className="card"
              style={{
                padding: 18,
                border:
                  reb.vulnerability_level === "critical"
                    ? "2px solid #dc2626"
                    : "1px solid #cbd5e1",
                background:
                  reb.vulnerability_level === "critical" ? "#fef2f2" : "#ffffff",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span
                    style={{
                      padding: "3px 10px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      background:
                        reb.source === "employer_fault_over_50_missing_art95"
                          ? reb.is_covered_in_current_opinion
                            ? "#dcfce7"
                            : "#fee2e2"
                          : reb.source === "learned_experience"
                          ? "#dcfce7"
                          : "#eff6ff",
                      color:
                        reb.source === "employer_fault_over_50_missing_art95"
                          ? reb.is_covered_in_current_opinion
                            ? "#166534"
                            : "#991b1b"
                          : reb.source === "learned_experience"
                          ? "#166534"
                          : "#1e40af",
                    }}
                  >
                    {reb.source === "employer_fault_over_50_missing_art95"
                      ? reb.is_covered_in_current_opinion
                        ? "✓ کنترل تقصیر > ۵۰٪ کارفرما: تبصره ۲ ماده ۹۵ در نظریه پوشش داده شده است"
                        : "⚠ هشدار ریسک اعتراض وکیل کارفرما (تقصیر کارفرما > ۵۰٪ بدون تصریح تبصره ۲ ماده ۹۵)"
                      : reb.source === "learned_experience"
                      ? "✦ آموخته‌شده از قواعد اختصاصی کارشناس در بانک تجارب"
                      : "پیش‌بینی هوشمند از روی دفاعیات کارفرما و موضوع پرونده"}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn primary btn-sm"
                  onClick={() =>
                    void handleInjectClauseToCase(reb.injectable_rebuttal_clause, "رد دفاعیه کارفرما")
                  }
                >
                  + تزریق بند دفاعی در متن نظریه و لایحه
                </button>
              </div>

              <h4 style={{ margin: "0 0 6px", fontSize: 15, color: "#991b1b" }}>
                {reb.predicted_objection_title}
              </h4>
              <p style={{ margin: "0 0 8px", fontSize: 12.5, color: "#475569" }}>
                <b>خلاصه ادعای طرف مقابل:</b> {reb.counterparty_claim_summary}
              </p>
              <p style={{ margin: "0 0 8px", fontSize: 13, lineHeight: 1.85, color: "#0f172a" }}>
                <b>منطق کارشناسی رد دفاعیه:</b> {reb.expert_rebuttal_reasoning}
              </p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                {reb.legal_basis.map((law, idx) => (
                  <span
                    key={idx}
                    style={{
                      fontSize: 11.5,
                      padding: "2px 8px",
                      borderRadius: 6,
                      background: "#f1f5f9",
                      color: "#334155",
                      border: "1px solid #cbd5e1",
                    }}
                  >
                    {law}
                  </span>
                ))}
              </div>
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  fontSize: 12.5,
                  lineHeight: 1.85,
                }}
              >
                <b>بند دفاعی پیشنهادی از بانک تجارب شما:</b> «{reb.injectable_rebuttal_clause}»
              </div>
            </section>
          ))}

          {/* Teach Agent a New Rebuttal Rule Directly */}
          <section className="card" style={{ padding: 18, border: "1px solid #1e3a8a" }}>
            <h4 style={{ margin: "0 0 6px", fontSize: 15, color: "#1e3a8a" }}>
              آموزش قاعده جدید «رد دفاعیه کارفرما» به حافظه ایجنت
            </h4>
            <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "#475569" }}>
              اگر دفاعیه یا بهانه جدیدی از کارفرمایان دیده‌اید، پاسخ استاندارد خود را اینجا ثبت کنید تا ایجنت در تمام پرونده‌های بعدی آن را به خاطر بسپارد:
            </p>
            <form onSubmit={handleSaveNewRebuttalRule} style={{ display: "grid", gap: 10 }}>
              <div className="form-grid">
                <div className="form-row">
                  <label>ادعا یا دفاعیه کلیشه‌ای کارفرما / وکیل مقابل *</label>
                  <input
                    className="field"
                    required
                    value={newRuleDefense}
                    onChange={(e) => setNewRuleDefense(e.target.value)}
                    placeholder="مثلاً: ادعای کارفرما مبنی بر شفاهی بودن تذکر ایمنی سرپرست کارگاه به کارگر"
                  />
                </div>
                <div className="form-row">
                  <label>مواد قانونی و آیین‌نامه‌های مستند رد دفاعیه</label>
                  <input
                    className="field"
                    value={newRuleLaw}
                    onChange={(e) => setNewRuleLaw(e.target.value)}
                  />
                </div>
                <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                  <label>پاسخ مستدل و ادبیات کارشناس برای رد این دفاعیه *</label>
                  <textarea
                    className="field"
                    rows={2}
                    required
                    value={newRuleRebuttal}
                    onChange={(e) => setNewRuleRebuttal(e.target.value)}
                    placeholder="پاسخ رسمی خود را بنویسید تا ایجنت دقیقاً همین جمله را بیاموزد..."
                  />
                </div>
              </div>
              <div>
                <button type="submit" className="btn primary btn-sm">
                  ✓ ذخیره در بانک تجارب و آموزش دائمی به ایجنت
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* SUB-MODULE 4: Raw Persian Text Fact & Entity Extractor + Auto-Builder for Calculation Rows & Accident Scene */}
      {subTab === "extractor" && (
        <section className="card" style={{ padding: 18, display: "grid", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <h3 style={{ margin: "0 0 4px", fontSize: 15.5 }}>
                ماژول ۴: ایجنت استخراج‌گر اطلاعات از متن خام صورتجلسه (الگوریتم متن‌خوان فارسی داخلی)
              </h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "#475569", lineHeight: 1.8 }}>
                موتور عبارت‌خوان فارسی داخلی تاریخ‌های شمسی (مثل ۱۴۰۲/۰۱/۱۵)، مبالغ ریالی و تومانی، کد ملی، کد کارگاه، عناوین شغلی و کلیدواژه‌های حادثه (سقوط، پرس، برق‌گرفتگی، پرتوکار و...) را از متن کپی‌شده صورتجلسه استخراج کرده و به صورت خودکار فرم پرونده، جدول محاسبات سالانه و صحنه حادثه را می‌سازد:
              </p>
            </div>
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() =>
                setRawMinutesInput(
                  "در خصوص دادخواست شاکی: رضا محمدی راد به کد ملی ۰۰۷۸۹۱۲۳۴۵ به طرفیت کارفرما: شرکت صنعتی پولاد سازه غرب به کد کارگاه ۰۰۵۴۳۲۱۰۹۸، شاکی به عنوان اپراتور دستگاه پرس و پرتوکار صنعتی از تاریخ ۱۴۰۲/۰۱/۱۵ لغایت ۱۴۰۴/۱۱/۳۰ با حقوق ۴۵,۰۰۰,۰۰۰ ریال و ۵۰ درصد اشعه و ۶۰ ساعت اضافه‌کاری مشغول بوده و در تاریخ ۱۴۰۴/۱۱/۲۰ بر اثر نبود حفاظ دستگاه پرس دچار حادثه قطع انگشت شده است."
                )
              }
            >
              بارگذاری نمونه متن صورتجلسه برای آزمایش
            </button>
          </div>

          <textarea
            className="field"
            rows={4}
            value={rawMinutesInput}
            onChange={(e) => setRawMinutesInput(e.target.value)}
            placeholder="متن صورتجلسه اداره کار، قرار کارشناسی دادگاه یا گزارش بازرس کار را اینجا جایگذاری (Paste) کنید..."
          />

          {extractedPreview && (
            <div
              style={{
                padding: 16,
                borderRadius: 10,
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                display: "grid",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <strong style={{ fontSize: 14, color: "#1e3a8a" }}>
                  پیش‌نمایش موجودیت‌ها، دوره‌های مالی و حادثه استخراج‌شده توسط موتور متن‌خوان داخلی:
                </strong>
                <button
                  type="button"
                  className="btn primary btn-sm"
                  onClick={() => void handleApplyExtractedFacts()}
                >
                  ✓ نشاندن خودکار اطلاعات در فرم پرونده و جداول محاسبات
                </button>
              </div>

              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12.5 }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={includeClaimPeriodsOnExtract}
                    onChange={(e) => setIncludeClaimPeriodsOnExtract(e.target.checked)}
                  />
                  <span>
                    ساخت خودکار {toPersianDigits(extractedPreview.generated_claim_periods.length)} ردیف سالانه در جدول محاسبات حقوق، بیمه و اشعه
                  </span>
                </label>
                {extractedPreview.generated_accident_data && (
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={includeAccidentSceneOnExtract}
                      onChange={(e) => setIncludeAccidentSceneOnExtract(e.target.checked)}
                    />
                    <span>
                      تشکیل خودکار صحنه حادثه و ماتریس سببیت ({getAccidentTypeLabel(extractedPreview.generated_accident_data.accident_type)})
                    </span>
                  </label>
                )}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                  gap: 10,
                  fontSize: 12.5,
                }}
              >
                <div style={{ background: "#fff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <b>نام شاکی شناسایی‌شده:</b> {extractedPreview.detected_worker_name || "بدون تغییر"}
                </div>
                <div style={{ background: "#fff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <b>کد ملی:</b> {extractedPreview.detected_national_id || "بدون تغییر"}
                </div>
                <div style={{ background: "#fff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <b>نام کارفرما:</b> {extractedPreview.detected_employer_name || "بدون تغییر"}
                </div>
                <div style={{ background: "#fff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <b>کد کارگاه:</b> {extractedPreview.detected_workshop_code || "بدون تغییر"}
                </div>
                <div style={{ background: "#fff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <b>عنوان شغلی:</b> {extractedPreview.detected_job_title || "بدون تغییر"}
                </div>
                <div style={{ background: "#fff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <b>بازه اشتغال:</b>{" "}
                  {extractedPreview.detected_start_date || activeCase.claimed_start_date} الی{" "}
                  {extractedPreview.detected_end_date || activeCase.claimed_end_date}
                </div>
                <div style={{ background: "#fff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <b>دستمزد استخراج‌شده:</b>{" "}
                  {extractedPreview.detected_monthly_wage_rial
                    ? `${toPersianDigits(extractedPreview.detected_monthly_wage_rial.toLocaleString("fa-IR"))} ریال`
                    : "بدون تغییر"}
                </div>
                <div style={{ background: "#fff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  <b>حق اشعه / حادثه:</b>{" "}
                  {extractedPreview.detected_radiation_percent
                    ? `${toPersianDigits(extractedPreview.detected_radiation_percent)}٪ اشعه`
                    : "—"}{" "}
                  {extractedPreview.detected_accident_type
                    ? `· ${getAccidentTypeLabel(extractedPreview.detected_accident_type)}`
                    : ""}
                </div>
              </div>

              <div style={{ fontSize: 12, color: "#15803d" }}>
                <b>گزارش مفسر متن فارسی:</b> {extractedPreview.extraction_logs.join(" | ")}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

// ============================================================================
// CORE 8 VIEW: صفحه یکپارچه هر پرونده (اطلاعات در تب‌های جداگانه + دکمه‌های عملیات سامانه در بالا)
// ============================================================================

export function CaseDetailWorkspaceView({
  activeCase,
  allCases,
  activeTab,
  onTabChange,
  wageTables,
  legalKb,
  experiences = [],
  expertName,
  apiRequest,
  onSaveCase,
  onUpdateWageTableRow,
  onArchiveToExperienceKb,
  onBackToCasesList,
  onOpenGlobalWageTables,
}: {
  activeCase: LaborAppraisalCase;
  allCases: LaborAppraisalCase[];
  activeTab: CaseDetailTabKey;
  onTabChange: (tab: CaseDetailTabKey) => void;
  wageTables: StatutoryWageYearRow[];
  legalKb: TemporalLegalEntry[];
  experiences?: AnonymizedExperienceEntry[];
  expertName: string;
  apiRequest: (path: string, init?: RequestInit) => Promise<any>;
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onUpdateWageTableRow: (row: StatutoryWageYearRow) => Promise<void>;
  onArchiveToExperienceKb: (entry: AnonymizedExperienceEntry) => Promise<void>;
  onBackToCasesList: () => void;
  onOpenGlobalWageTables: () => void;
}) {
  const [actionToast, setActionToast] = useState("");
  const [showAgentDrawer, setShowAgentDrawer] = useState(false);
  const [newDocDraft, setNewDocDraft] = useState<{
    category: DocumentCategoryKey;
    title: string;
    doc_date: string;
    issuer: string;
    key_extracted_facts: string;
    stated_start_date: string;
    stated_monthly_wage: string;
  }>({
    category: "employment_relation",
    title: "",
    doc_date: "۱۴۰۵/۰۹/۱۰",
    issuer: "",
    key_extracted_facts: "",
    stated_start_date: "",
    stated_monthly_wage: "",
  });

  const calcSummary = useMemo(
    () => runDeterministicLaborCalculations(activeCase, wageTables),
    [activeCase, wageTables]
  );

  const discrepancies = useMemo(
    () => detectCaseDiscrepancies(activeCase, wageTables),
    [activeCase, wageTables]
  );

  const codeBreakdown = useMemo(
    () => formatCaseCodeBreakdown(activeCase.case_code),
    [activeCase.case_code]
  );

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(""), 4500);
  };

  const handleQuickExportExcel = () => {
    exportStyledExcelXlsx({
      filename: `محاسبات_پرونده_${activeCase.case_code}.xlsx`,
      sheetName: "محاسبات پرونده",
      title: `جدول تفصیلی مطالبات کارگر، حق اشعه و بیمه — پرونده ${toPersianDigits(activeCase.case_code)}`,
      subtitle: `شاکی: ${activeCase.worker_name} | کارفرما: ${activeCase.employer_name}`,
      headers: [
        "سال",
        "مدت کارکرد",
        "مابه‌التفاوت مزد پایه و سنوات (ریال)",
        "مسکن، بن، اولاد و تأهل (ریال)",
        "حق اشعه و مرخصی اشعه (ریال)",
        "اضافه‌کاری، شب‌کاری و نوبت‌کاری (ریال)",
        "عیدی، سنوات پایان کار و مرخصی (ریال)",
        "جمع خالص مطالبات کارگر (ریال)",
        "تکلیف حق بیمه ماده ۱۴۸ (ریال)",
      ],
      rows: calcSummary.yearly_rows.map((r) => [
        toPersianDigits(r.year),
        `${toPersianDigits(r.months_worked)} ماه (${toPersianDigits(r.days_worked)} روز)`,
        r.base_wage_diff_annual_rial + r.seniority_diff_annual_rial,
        r.housing_diff_annual_rial + r.grocery_diff_annual_rial + r.child_marital_annual_rial,
        r.radiation_diff_annual_rial + r.radiation_leave_payout_rial,
        r.overtime_total_rial + r.night_shift_total_rial + r.shift_work_total_rial,
        r.eidi_diff_annual_rial + r.severance_diff_annual_rial + r.unused_leave_payout_rial,
        r.total_worker_net_claim_rial,
        r.total_employer_insurance_obligation_rial,
      ]),
    });
    showToast(`فایل اکسل محاسبات پرونده ${toPersianDigits(activeCase.case_code)} تولید و دانلود شد.`);
  };

  const [showAdvancedDrawer, setShowAdvancedDrawer] = useState(false);

  const handleQuickExportWord = (
    modeOverride?: DocumentOutputMode,
    customTextOverride?: string | null
  ) => {
    const generated = generateInternalRuleBasedDocument(
      activeCase,
      modeOverride || "official_expert_opinion",
      calcSummary,
      discrepancies,
      legalKb,
      expertName
    );
    const finalOpinion = customTextOverride
      ? { ...generated, full_formatted_text: customTextOverride }
      : generated;
    downloadOfficialWordDocument(
      `نظریه_کارشناسی_${activeCase.case_code}`,
      finalOpinion.title,
      `شماره پرونده: ${toPersianDigits(activeCase.case_code)} | خواهان: ${activeCase.worker_name} | خوانده: ${activeCase.employer_name}`,
      finalOpinion,
      calcSummary
    );
    showToast(`فایل رسمی متنی (ورد) نظریه کارشناسی پرونده ${toPersianDigits(activeCase.case_code)} آماده و دانلود شد.`);
  };

  const handleToggleExpertApproval = async () => {
    const nextApproved = activeCase.status !== "expert_approved";
    const updatedCase: LaborAppraisalCase = {
      ...activeCase,
      status: nextApproved ? "expert_approved" : "ready_for_opinion",
      expert_approved_by: nextApproved ? expertName : undefined,
      expert_approved_at: nextApproved ? "۱۴۰۵/۰۹/۱۰" : undefined,
    };
    await onSaveCase(updatedCase);
    if (nextApproved) {
      const learnedEntry = buildAnonymizedExperienceFromCase(updatedCase, wageTables, legalKb);
      await onArchiveToExperienceKb(learnedEntry);
    }
    showToast(
      nextApproved
        ? `پرونده ${toPersianDigits(activeCase.case_code)} به تأیید نهایی کارشناس رسمی (${expertName}) رسید و الگوی استدلالی آن به صورت خودکار به حافظه ایجنت در بانک تجارب اضافه شد.`
        : "وضعیت پرونده به «آماده صدور نظریه کارشناسی» بازگردانده شد."
    );
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocDraft.title.trim()) return;
    const doc: LaborCaseDocument = {
      id: "doc-" + Date.now(),
      category: newDocDraft.category,
      title: newDocDraft.title.trim(),
      doc_date: toPersianDigits(newDocDraft.doc_date.trim() || "۱۴۰۵/۰۹/۱۰"),
      issuer: newDocDraft.issuer.trim() || "مرجع ذی‌ربط",
      key_extracted_facts: newDocDraft.key_extracted_facts.trim(),
      stated_start_date: newDocDraft.stated_start_date.trim()
        ? toPersianDigits(newDocDraft.stated_start_date.trim())
        : undefined,
      stated_monthly_wage: newDocDraft.stated_monthly_wage
        ? Number(normalizeToEnglishDigits(newDocDraft.stated_monthly_wage).replace(/,/g, ""))
        : undefined,
      verified: true,
    };
    await onSaveCase({
      ...activeCase,
      documents: [...activeCase.documents, doc],
    });
    setNewDocDraft({
      category: "employment_relation",
      title: "",
      doc_date: "۱۴۰۵/۰۹/۱۰",
      issuer: "",
      key_extracted_facts: "",
      stated_start_date: "",
      stated_monthly_wage: "",
    });
    showToast("سند جدید در پرونده ثبت شد و موتور کشف مغایرت به صورت خودکار بروزرسانی گردید.");
  };

  const statusLabels: Record<LaborAppraisalCase["status"], string> = {
    draft_analysis: "در حال بررسی اولیه",
    awaiting_documents: "در انتظار تکمیل مدارک طرفین",
    ready_for_opinion: "آماده صدور نظریه کارشناسی",
    expert_approved: "تأیید نهایی کارشناس رسمی",
  };

  const tabs: { key: CaseDetailTabKey; label: string; badge?: string }[] = [
    { key: "info", label: "۱. مشخصات پرونده و اظهارات طرفین (خواهان و خوانده)" },
    {
      key: "documents",
      label: "۲. مستندات ۶گانه و ممیزی اسناد طرفین",
      badge: `${activeCase.documents.length.toLocaleString("fa-IR")} سند · ${discrepancies.length.toLocaleString("fa-IR")} تعارض`,
    },
    {
      key: "calculations",
      label: "۳. موتور محاسبات (شق مستند / شق مشروط + تهاتر)",
      badge: `${activeCase.claim_periods.length.toLocaleString("fa-IR")} سال`,
    },
    {
      key: "job_classification",
      label: "۴. طرح طبقه‌بندی مشاغل و ضرایب صنایع",
      badge: activeCase.job_classification_data
        ? `گروه ${toPersianDigits(activeCase.job_classification_data.entitled_job_group)}`
        : "ماده ۴۹",
    },
    {
      key: "accident",
      label: "۵. تحلیل متوازن حادثه ناشی از کار و سببیت",
      badge: activeCase.accident_data ? "ثبت‌شده" : "تکمیل صحنه",
    },
    { key: "opinion", label: "۶. صدور نظریه رسمی کارشناسی (۶ قالب)" },
    {
      key: "ai_agent",
      label: "۷. ایجنت ممیز ۴گانه و دستیار هوشمند دادبان",
      badge: `${toPersianDigits((activeCase.agent_injected_clauses || []).length)} بند تزریقی`,
    },
  ];

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Compact Single-Line Case Header Bar */}
      <section
        className="card"
        style={{
          padding: "12px 18px",
          border: "1px solid #cbd5e1",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              fontSize: 13.5,
              color: "#0f172a",
            }}
          >
            <strong className="tabular-nums" style={{ color: "#0f172a", fontSize: 14.5 }}>
              پرونده {toPersianDigits(activeCase.case_code)}
            </strong>
            <span style={{ color: "#cbd5e1" }} aria-hidden="true">·</span>
            <span
              style={{
                padding: "3px 10px",
                borderRadius: 6,
                background: "#f0f7ff",
                border: "1px solid #bfdbfe",
                borderRight: "3px solid #2563eb",
                color: "#1e3a8a",
              }}
            >
              <b>خواهان:</b> {activeCase.worker_name}
            </span>
            <span style={{ color: "#cbd5e1" }} aria-hidden="true">·</span>
            <span
              style={{
                padding: "3px 10px",
                borderRadius: 6,
                background: "#fffbeb",
                border: "1px solid #fde68a",
                borderRight: "3px solid #d97706",
                color: "#92400e",
              }}
            >
              <b>خوانده:</b> {activeCase.employer_name}
            </span>
            <span style={{ color: "#cbd5e1" }} aria-hidden="true">·</span>
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: activeCase.status === "expert_approved" ? "#15803d" : "#475569",
              }}
            >
              {statusLabels[activeCase.status]}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn secondary btn-sm"
              style={{
                whiteSpace: "nowrap",
                background: showAdvancedDrawer ? "#1e3a8a" : "#ffffff",
                color: showAdvancedDrawer ? "#ffffff" : "#1e3a8a",
                borderColor: "#1e3a8a",
                fontWeight: 700,
              }}
              onClick={() => setShowAdvancedDrawer((prev) => !prev)}
            >
              {showAdvancedDrawer
                ? "بستن ابزارهای تخصصی ×"
                : "⚙ ابزارهای تخصصی پرونده"}
            </button>
            <button
              type="button"
              className="btn secondary btn-sm"
              style={{ whiteSpace: "nowrap" }}
              onClick={onBackToCasesList}
            >
              فهرست پرونده‌ها ←
            </button>
          </div>
        </div>

        {actionToast && (
          <div
            style={{
              marginTop: 10,
              padding: "8px 12px",
              borderRadius: 8,
              background: "#eff6ff",
              border: "1px solid #93c5fd",
              color: "#1e3a8a",
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            {actionToast}
          </div>
        )}
      </section>

      {/* Expandable Top Drawer for Expert Internal AI Agent */}
      {showAgentDrawer && (
        <section
          className="card"
          style={{
            padding: 18,
            border: "1px solid #0f766e",
            background: "#f0fdfa",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 14,
              paddingBottom: 10,
              borderBottom: "1px solid #99f6e4",
            }}
          >
            <div>
              <strong style={{ fontSize: 15, color: "#0f766e" }}>
                پنل سریع دستیار هوشمند و ممیز کارشناس رسمی (موتور یادگیرنده داخلی)
              </strong>
            </div>
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() => setShowAgentDrawer(false)}
            >
              بستن پنل ×
            </button>
          </div>

          <ExpertInternalAgentView
            activeCase={activeCase}
            allCases={allCases}
            experiences={experiences}
            wageTables={wageTables}
            legalKb={legalKb}
            expertName={expertName}
            onSaveCase={onSaveCase}
            onArchiveToExperienceKb={onArchiveToExperienceKb}
            onJumpToOpinion={() => {
              setShowAgentDrawer(false);
              onTabChange("opinion");
            }}
          />
        </section>
      )}

      {/* PRIMARY VIEW: Focused 4-Step Wizard with Back & Edit Navigation */}
      <SimpleGuidedCaseWorkspace
        activeCase={activeCase}
        wageTables={wageTables}
        legalKb={legalKb}
        experiences={experiences}
        calcSummary={calcSummary}
        discrepancies={discrepancies}
        expertName={expertName}
        apiRequest={apiRequest}
        onSaveCase={onSaveCase}
        onArchiveToExperienceKb={onArchiveToExperienceKb}
        onOpenAdvancedDrawer={() => setShowAdvancedDrawer((prev) => !prev)}
        onDownloadWord={(mode, customText) => handleQuickExportWord(mode, customText)}
        onDownloadExcel={handleQuickExportExcel}
        onToggleApprove={handleToggleExpertApproval}
      />

      {/* EXPANDABLE DRAWER: All 7 Specialized Modules & Detailed Tables (Preserving 100% of Advanced Capabilities) */}
      {showAdvancedDrawer && (
        <section
          className="card"
          style={{
            padding: 20,
            border: "2px solid #1e3a8a",
            background: "#f8fafc",
            display: "grid",
            gap: 18,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              paddingBottom: 12,
              borderBottom: "1px solid #cbd5e1",
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: 16, color: "#1e3a8a" }}>
                کشوی بازشوی ابزارها، موتورها و جداول تخصصی پرونده (۷ بخش کامل)
              </h3>
              <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#475569" }}>
                تمامی جزئیات فنی، جداول سالانه، طرح طبقه‌بندی مشاغل، بازسازی صحنه حادثه و دستیار هوشمند دادبان در این کشو در دسترس شماست.
              </p>
            </div>
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() => setShowAdvancedDrawer(false)}
            >
              بستن کشوی ابزارهای تخصصی ×
            </button>
          </div>

          {/* Case Tabs Bar */}
          <div
            role="tablist"
            aria-label="تب‌های اطلاعات و عملیات پرونده"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          padding: 8,
          borderRadius: 12,
          background: "var(--card-bg, #ffffff)",
          border: "1px solid #cbd5e1",
        }}
      >
        {tabs.map((tab) => {
          const isCurrent = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              className={"btn " + (isCurrent ? "primary" : "secondary")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontWeight: isCurrent ? 700 : 600,
              }}
              onClick={() => onTabChange(tab.key)}
            >
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  style={{
                    fontSize: 11,
                    padding: "2px 7px",
                    borderRadius: 999,
                    background: isCurrent
                      ? "rgba(255,255,255,0.22)"
                      : "rgba(30, 58, 138, 0.1)",
                    color: isCurrent ? "#ffffff" : "#1e3a8a",
                  }}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: مشخصات پرونده، شاکی، کارفرما و اظهارات طرفین */}
      {activeTab === "info" && (
        <div style={{ display: "grid", gap: 18 }}>
          <section className="card" style={{ padding: 20 }}>
            <div className="card-head">
              <div>
                <h2>مشخصات هویتی شاکی، کارفرما و قرار کارشناسی</h2>
                <p>
                  تمامی تغییرات در مشخصات پرونده بلافاصله ذخیره شده و در محاسبات و لایحه کارشناسی اعمال می‌شوند
                </p>
              </div>
            </div>
            <div className="form-grid" style={{ marginTop: 12 }}>
              <div className="form-row">
                <label>شماره پرونده (سال + ماه + ردیف از آغاز سال)</label>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    className="field tabular-nums"
                    value={toPersianDigits(activeCase.case_code)}
                    onChange={(e) =>
                      void onSaveCase({
                        ...activeCase,
                        case_code: toPersianDigits(e.target.value),
                      })
                    }
                  />
                  <button
                    type="button"
                    className="btn secondary btn-sm"
                    onClick={() => {
                      const others = allCases.filter((c) => c.id !== activeCase.id);
                      const recomputed = generateShamsiCaseCode(others, activeCase.referral_date);
                      void onSaveCase({ ...activeCase, case_code: recomputed });
                      showToast(`شماره پرونده بر اساس فرمول به ${recomputed} بروزرسانی شد.`);
                    }}
                  >
                    محاسبه فرمول
                  </button>
                </div>
              </div>
              <div className="form-row">
                <label>شماره بایگانی</label>
                <input
                  className="field tabular-nums"
                  value={toPersianDigits(activeCase.archive_number)}
                  onChange={(e) =>
                    void onSaveCase({
                      ...activeCase,
                      archive_number: toPersianDigits(e.target.value),
                    })
                  }
                />
              </div>
              <div className="form-row">
                <label>وضعیت پرونده</label>
                <select
                  className="field"
                  value={activeCase.status}
                  onChange={(e) =>
                    void onSaveCase({
                      ...activeCase,
                      status: e.target.value as LaborAppraisalCase["status"],
                    })
                  }
                >
                  <option value="draft_analysis">در حال بررسی اولیه</option>
                  <option value="awaiting_documents">در انتظار تکمیل مدارک</option>
                  <option value="ready_for_opinion">آماده صدور لایحه / نظریه</option>
                  <option value="expert_approved">تأیید نهایی کارشناس رسمی</option>
                </select>
              </div>
              <div className="form-row">
                <label>مرجع رسیدگی</label>
                <input
                  className="field"
                  value={activeCase.referring_authority}
                  onChange={(e) =>
                    void onSaveCase({ ...activeCase, referring_authority: e.target.value })
                  }
                />
              </div>
              <div className="form-row">
                <label>شماره ارجاع / قرار کارشناسی</label>
                <input
                  className="field tabular-nums"
                  value={toPersianDigits(activeCase.referral_number)}
                  onChange={(e) =>
                    void onSaveCase({
                      ...activeCase,
                      referral_number: toPersianDigits(e.target.value),
                    })
                  }
                />
              </div>
              <div className="form-row">
                <label>تاریخ ثبت / ارجاع (شمسی)</label>
                <input
                  className="field tabular-nums"
                  value={toPersianDigits(activeCase.referral_date)}
                  onChange={(e) =>
                    void onSaveCase({
                      ...activeCase,
                      referral_date: toPersianDigits(e.target.value),
                    })
                  }
                />
              </div>
              <div className="form-row">
                <label>دوره اشتغال (از تاریخ / تا تاریخ)</label>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    className="field tabular-nums"
                    value={toPersianDigits(activeCase.claimed_start_date)}
                    onChange={(e) =>
                      void onSaveCase({
                        ...activeCase,
                        claimed_start_date: toPersianDigits(e.target.value),
                      })
                    }
                  />
                  <input
                    className="field tabular-nums"
                    value={toPersianDigits(activeCase.claimed_end_date)}
                    onChange={(e) =>
                      void onSaveCase({
                        ...activeCase,
                        claimed_end_date: toPersianDigits(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                <label>موضوع قرار کارشناسی / خواسته دادخواست</label>
                <textarea
                  className="field"
                  rows={2}
                  value={activeCase.referral_subject}
                  onChange={(e) =>
                    void onSaveCase({ ...activeCase, referral_subject: e.target.value })
                  }
                />
              </div>
            </div>
          </section>

          {/* دو کارت مجزای مشخصات و اظهارات خواهان (آبی ملایم) و خوانده (کهربایی ملایم) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
              gap: 18,
              alignItems: "stretch",
            }}
          >
            {/* کارت خواهان (کارگر) — آبی ملایم */}
            <section
              className="card"
              style={{
                padding: 20,
                background: "#f0f7ff",
                border: "1px solid #bfdbfe",
                borderRight: "4px solid #2563eb",
                display: "grid",
                gap: 14,
                alignContent: "start",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: 10,
                  borderBottom: "1px solid #dbeafe",
                }}
              >
                <h2 style={{ margin: 0, fontSize: 15.5, color: "#1e3a8a" }}>
                  مشخصات و اظهارات خواهان (کارگر)
                </h2>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#1d4ed8" }}>
                  طرف اول پرونده
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                  gap: 12,
                }}
              >
                <div className="form-row">
                  <label style={{ color: "#1e3a8a", fontWeight: 700 }}>
                    نام و نام خانوادگی خواهان (کارگر)
                  </label>
                  <input
                    className="field"
                    style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                    value={activeCase.worker_name}
                    onChange={(e) =>
                      void onSaveCase({ ...activeCase, worker_name: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <label style={{ color: "#1e3a8a", fontWeight: 700 }}>کد ملی خواهان</label>
                  <input
                    className="field tabular-nums"
                    style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                    value={toPersianDigits(activeCase.worker_national_id)}
                    onChange={(e) =>
                      void onSaveCase({
                        ...activeCase,
                        worker_national_id: toPersianDigits(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="form-row">
                  <label style={{ color: "#1e3a8a", fontWeight: 700 }}>شماره تماس خواهان</label>
                  <input
                    className="field tabular-nums"
                    style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                    value={toPersianDigits(activeCase.worker_phone)}
                    onChange={(e) =>
                      void onSaveCase({
                        ...activeCase,
                        worker_phone: toPersianDigits(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="form-row">
                  <label style={{ color: "#1e3a8a", fontWeight: 700 }}>
                    عنوان شغلی واقعی خواهان
                  </label>
                  <input
                    className="field"
                    style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                    value={activeCase.worker_job_title}
                    onChange={(e) =>
                      void onSaveCase({ ...activeCase, worker_job_title: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <label style={{ color: "#1e3a8a", fontWeight: 700 }}>وضعیت تأهل خواهان</label>
                  <select
                    className="field"
                    style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                    value={activeCase.worker_marital_status}
                    onChange={(e) =>
                      void onSaveCase({
                        ...activeCase,
                        worker_marital_status: e.target.value as "married" | "single",
                      })
                    }
                  >
                    <option value="married">متأهل</option>
                    <option value="single">مجرد</option>
                  </select>
                </div>
                <div className="form-row">
                  <label style={{ color: "#1e3a8a", fontWeight: 700 }}>
                    تعداد فرزندان تحت تکفل
                  </label>
                  <PersianNumberInput
                    value={activeCase.worker_children_count}
                    onChangeValue={(num) =>
                      void onSaveCase({
                        ...activeCase,
                        worker_children_count: Math.max(0, num),
                      })
                    }
                  />
                </div>
              </div>

              <div className="form-row">
                <label style={{ color: "#1e3a8a", fontWeight: 700 }}>
                  اظهارات و ادعاهای خواهان (کارگر)
                </label>
                <textarea
                  className="field"
                  style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                  rows={4}
                  value={activeCase.worker_statements}
                  onChange={(e) =>
                    void onSaveCase({ ...activeCase, worker_statements: e.target.value })
                  }
                />
              </div>
            </section>

            {/* کارت خوانده (کارفرما / شرکت) — کهربایی ملایم */}
            <section
              className="card"
              style={{
                padding: 20,
                background: "#fffbeb",
                border: "1px solid #fde68a",
                borderRight: "4px solid #d97706",
                display: "grid",
                gap: 14,
                alignContent: "start",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: 10,
                  borderBottom: "1px solid #fef3c7",
                }}
              >
                <h2 style={{ margin: 0, fontSize: 15.5, color: "#92400e" }}>
                  مشخصات و دفاعیات خوانده (کارفرما / شرکت)
                </h2>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#b45309" }}>
                  طرف دوم پرونده
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                  gap: 12,
                }}
              >
                <div className="form-row">
                  <label style={{ color: "#92400e", fontWeight: 700 }}>
                    نام کارفرما / شرکت (خوانده)
                  </label>
                  <input
                    className="field"
                    style={{ background: "#ffffff", borderColor: "#fde68a" }}
                    value={activeCase.employer_name}
                    onChange={(e) =>
                      void onSaveCase({ ...activeCase, employer_name: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <label style={{ color: "#92400e", fontWeight: 700 }}>
                    کد کارگاه تأمین اجتماعی خوانده
                  </label>
                  <input
                    className="field tabular-nums"
                    style={{ background: "#ffffff", borderColor: "#fde68a" }}
                    value={toPersianDigits(activeCase.employer_workshop_code)}
                    onChange={(e) =>
                      void onSaveCase({
                        ...activeCase,
                        employer_workshop_code: toPersianDigits(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div className="form-row">
                <label style={{ color: "#92400e", fontWeight: 700 }}>
                  اظهارات و دفاعیات خوانده (کارفرما)
                </label>
                <textarea
                  className="field"
                  style={{ background: "#ffffff", borderColor: "#fde68a" }}
                  rows={6}
                  value={activeCase.employer_statements}
                  onChange={(e) =>
                    void onSaveCase({ ...activeCase, employer_statements: e.target.value })
                  }
                />
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: مستندات ۶گانه، بارگذاری هوشمند فیش/حکم/بیمه و کشف مغایرت */}
      {activeTab === "documents" && (
        <div style={{ display: "grid", gap: 18 }}>
          <SmartDocumentScannerCard
            activeCase={activeCase}
            wageTables={wageTables}
            onSaveCase={onSaveCase}
            onShowToast={showToast}
          />
          <section className="card" style={{ padding: 20 }}>
            <div className="card-head">
              <div>
                <h2>
                  کشف خودکار مغایرت میان اسناد پرونده ({discrepancies.length.toLocaleString("fa-IR")} مورد)
                </h2>
                <p>
                  تطبیق خودکار تاریخ شروع اشتغال، دستمزد لیست بیمه با فیش/پرینت بانکی، حداقل مزد شورای عالی کار، حق اشعه و مستندات ایمنی
                </p>
              </div>
            </div>
            <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
              {discrepancies.map((d) => (
                <div
                  key={d.id}
                  style={{
                    padding: 14,
                    borderRadius: 9,
                    border: d.severity === "critical" ? "1px solid #f59e0b" : "1px solid #cbd5e1",
                    background:
                      d.severity === "critical" ? "rgba(245, 158, 11, 0.06)" : "transparent",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <b style={{ color: d.severity === "critical" ? "#b45309" : "#1e293b" }}>
                      ⚠ {d.title}
                    </b>
                    <span style={{ fontSize: 12, color: "#64748b" }}>
                      تعارض میان: «{d.doc_a_title}» و «{d.doc_b_title}»
                    </span>
                  </div>
                  <p style={{ margin: "6px 0", fontSize: 13 }}>{d.description}</p>
                  <div style={{ fontSize: 12.5, color: "#1e40af" }}>
                    <b>اثر حقوقی و کارشناسی در لایحه:</b> {d.legal_impact}
                  </div>
                </div>
              ))}
              {discrepancies.length === 0 && (
                <p className="empty">هیچ مغایرتی میان اسناد ثبت‌شده یافت نشد.</p>
              )}
            </div>
          </section>

          <section className="card list-card" style={{ padding: 20 }}>
            <div className="card-head">
              <div>
                <h2>
                  خزانه مستندات ۶گانه این پرونده ({activeCase.documents.length.toLocaleString("fa-IR")} سند)
                </h2>
                <p>تمامی ادعاها و ارقام لایحه مستقیماً مستند به مدارک ثبت‌شده در این جدول هستند</p>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>طبقه سند</th>
                    <th>عنوان سند و مدرک</th>
                    <th>تاریخ سند</th>
                    <th>مرجع صدور</th>
                    <th>داده‌های استخراج‌شده کارشناسی</th>
                    <th>اصالت</th>
                    <th>حذف</th>
                  </tr>
                </thead>
                <tbody>
                  {activeCase.documents.map((doc) => (
                    <tr key={doc.id}>
                      <td>{getDocumentCategoryLabel(doc.category)}</td>
                      <td>
                        <b>{doc.title}</b>
                      </td>
                      <td className="tabular-nums">{toPersianDigits(doc.doc_date)}</td>
                      <td>{doc.issuer}</td>
                      <td style={{ whiteSpace: "normal", maxWidth: 420 }}>
                        {doc.key_extracted_facts}
                      </td>
                      <td>{doc.verified ? "✓ مستند اصیل" : "نیازمند استعلام"}</td>
                      <td>
                        <button
                          type="button"
                          className="btn secondary btn-sm"
                          onClick={() =>
                            void onSaveCase({
                              ...activeCase,
                              documents: activeCase.documents.filter((x) => x.id !== doc.id),
                            })
                          }
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={handleAddDocument}
              style={{ marginTop: 18, paddingTop: 18, borderTop: "1px solid #e2e8f0" }}
            >
              <h3 style={{ marginTop: 0, fontSize: 15 }}>
                افزودن مستند جدید به این پرونده و اجرای تطبیق مغایرت
              </h3>
              <div className="form-grid">
                <div className="form-row">
                  <label>طبقه‌بندی ۶گانه سند</label>
                  <select
                    className="field"
                    value={newDocDraft.category}
                    onChange={(e) =>
                      setNewDocDraft({
                        ...newDocDraft,
                        category: e.target.value as DocumentCategoryKey,
                      })
                    }
                  >
                    <option value="employment_relation">۱. اسناد رابطه کاری (قرارداد، حکم، تردد)</option>
                    <option value="financial">۲. اسناد مالی (فیش حقوقی، گردش بانکی، تسویه)</option>
                    <option value="insurance">۳. اسناد بیمه‌ای (سوابق تأمین اجتماعی، لیست بیمه)</option>
                    <option value="judicial_labor">۴. اسناد قضایی و اداره کار (دادخواست، قرار کارشناسی)</option>
                    <option value="accident">۵. اسناد حادثه (گزارش بازرس کار، پزشکی قانونی)</option>
                    <option value="safety_hse">۶. اسناد ایمنی (گواهی آموزش، رسید وسایل حفاظت فردی، دزیمتری)</option>
                  </select>
                </div>
                <div className="form-row">
                  <label>عنوان دقیق سند</label>
                  <input
                    className="field"
                    required
                    value={newDocDraft.title}
                    onChange={(e) => setNewDocDraft({ ...newDocDraft, title: e.target.value })}
                    placeholder="مثلاً: پرینت سابقه بیمه تأمین اجتماعی"
                  />
                </div>
                <div className="form-row">
                  <label>تاریخ سند (شمسی)</label>
                  <input
                    className="field tabular-nums"
                    value={newDocDraft.doc_date}
                    onChange={(e) =>
                      setNewDocDraft({ ...newDocDraft, doc_date: toPersianDigits(e.target.value) })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>مرجع صادرکننده</label>
                  <input
                    className="field"
                    value={newDocDraft.issuer}
                    onChange={(e) => setNewDocDraft({ ...newDocDraft, issuer: e.target.value })}
                    placeholder="مثلاً: سازمان تأمین اجتماعی / بازرس کار"
                  />
                </div>
                <div className="form-row">
                  <label>تاریخ شروع کار مندرج در سند (اختیاری)</label>
                  <input
                    className="field tabular-nums"
                    value={newDocDraft.stated_start_date}
                    onChange={(e) =>
                      setNewDocDraft({
                        ...newDocDraft,
                        stated_start_date: toPersianDigits(e.target.value),
                      })
                    }
                    placeholder="مثلاً: ۱۴۰۱/۰۱/۰۱"
                  />
                </div>
                <div className="form-row">
                  <label>مبلغ حقوق ماهانه مندرج در سند - ریال (اختیاری)</label>
                  <input
                    className="field tabular-nums"
                    value={newDocDraft.stated_monthly_wage}
                    onChange={(e) =>
                      setNewDocDraft({
                        ...newDocDraft,
                        stated_monthly_wage: toPersianDigits(e.target.value),
                      })
                    }
                    placeholder="مثلاً: ۶۵۰۰۰۰۰۰"
                  />
                </div>
                <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                  <label>خلاصه وقایع و ارقام استخراج‌شده از سند</label>
                  <input
                    className="field"
                    required
                    value={newDocDraft.key_extracted_facts}
                    onChange={(e) =>
                      setNewDocDraft({ ...newDocDraft, key_extracted_facts: e.target.value })
                    }
                    placeholder="شرح دقیق واقعیت مستند استخراج‌شده از این مدرک..."
                  />
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <button type="submit" className="btn primary">
                  + ثبت سند در پرونده و اجرای تطبیق مغایرت
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* TAB 3: محاسبات حقوق، حق اشعه و تأمین اجتماعی */}
      {activeTab === "calculations" && (
        <DeterministicCalcEngineView
          activeCase={activeCase}
          wageTables={wageTables}
          onSaveCase={onSaveCase}
          onUpdateWageTableRow={onUpdateWageTableRow}
          onJumpToOpinion={() => onTabChange("opinion")}
          hideGlobalTablesTab={true}
          onOpenGlobalWageTables={onOpenGlobalWageTables}
        />
      )}

      {/* TAB 4: طرح طبقه‌بندی مشاغل (ماده ۴۸ و ۴۹) و ضرایب صنایع بزرگ */}
      {activeTab === "job_classification" && (
        <JobClassificationAndIndustryCoefficientsView
          activeCase={activeCase}
          wageTables={wageTables}
          onSaveCase={onSaveCase}
          onJumpToCalculations={() => onTabChange("calculations")}
        />
      )}

      {/* TAB 5: تحلیل حادثه ناشی از کار و سببیت */}
      {activeTab === "accident" && (
        <WorkplaceAccidentEngineView
          activeCase={activeCase}
          onSaveCase={onSaveCase}
          onJumpToOpinion={() => onTabChange("opinion")}
        />
      )}

      {/* TAB 6: تنظیم لایحه کارگر و نظریه کارشناسی (۶ قالب رسمی) */}
      {activeTab === "opinion" && (
        <HybridOpinionGeneratorView
          activeCase={activeCase}
          wageTables={wageTables}
          legalKb={legalKb}
          expertName={expertName}
          apiRequest={apiRequest}
          onSaveCase={onSaveCase}
          onArchiveToExperienceKb={onArchiveToExperienceKb}
        />
      )}

      {/* TAB 7: کارشناسی هوشمند ۵لایه + ایجنت ممیز ۴گانه + پلتفرم هوش مصنوعی دادبان */}
      {activeTab === "ai_agent" && (
        <div style={{ display: "grid", gap: 20 }}>
          <SmartAppraisalWorkspace
            activeCase={activeCase}
            allCases={allCases}
            wageTables={wageTables}
            legalKb={legalKb}
            experiences={experiences}
            apiRequest={apiRequest}
            onSaveCase={onSaveCase}
            onExperienceAdded={(entry) => {
              void onArchiveToExperienceKb(entry);
            }}
            onOpenCaseOpinion={() => onTabChange("opinion")}
            compactMode
          />
          <ExpertInternalAgentView
            activeCase={activeCase}
            allCases={allCases}
            experiences={experiences}
            wageTables={wageTables}
            legalKb={legalKb}
            expertName={expertName}
            onSaveCase={onSaveCase}
            onArchiveToExperienceKb={onArchiveToExperienceKb}
            onJumpToOpinion={() => onTabChange("opinion")}
          />
          <DadbanAiHubView
            activeCase={activeCase}
            wageTables={wageTables}
            legalKb={legalKb}
            experiences={experiences}
            apiRequest={apiRequest}
            onSaveCase={onSaveCase}
            onOpenCaseOpinion={() => onTabChange("opinion")}
          />
        </div>
      )}
        </section>
      )}
    </div>
  );
}

// ============================================================================
// CORE 9 VIEW: تنظیم جداول حقوق، دستمزد، حق اشعه و حق بیمه سالانه (زیرمنوی بانک قوانین)
// ============================================================================

export function StatutoryWageAndInsuranceTablesView({
  wageTables,
  onUpdateWageTableRow,
}: {
  wageTables: StatutoryWageYearRow[];
  onUpdateWageTableRow: (row: StatutoryWageYearRow) => Promise<void>;
}) {
  const [editingRow, setEditingRow] = useState<StatutoryWageYearRow | null>(null);
  const [showAddYearForm, setShowAddYearForm] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [decadeFilter, setDecadeFilter] = useState<"all" | "1400s" | "1390s" | "1380s" | "1370s" | "1360s">("all");
  const [yearSearch, setYearSearch] = useState("");
  const [newestFirst, setNewestFirst] = useState(true);

  const sortedAllTables = useMemo(
    () => [...wageTables].sort((a, b) => a.year - b.year),
    [wageTables]
  );
  const oldestYear = sortedAllTables[0]?.year || 1366;
  const latestRow = sortedAllTables[sortedAllTables.length - 1];

  const displayedTables = useMemo(() => {
    const q = normalizeToEnglishDigits(yearSearch).trim();
    const filtered = sortedAllTables.filter((w) => {
      if (decadeFilter === "1400s" && w.year < 1400) return false;
      if (decadeFilter === "1390s" && (w.year < 1390 || w.year > 1399)) return false;
      if (decadeFilter === "1380s" && (w.year < 1380 || w.year > 1389)) return false;
      if (decadeFilter === "1370s" && (w.year < 1370 || w.year > 1379)) return false;
      if (decadeFilter === "1360s" && (w.year < 1360 || w.year > 1369)) return false;
      if (q && !String(w.year).includes(q) && !w.decree_reference.includes(yearSearch.trim())) {
        return false;
      }
      return true;
    });
    return newestFirst ? [...filtered].reverse() : filtered;
  }, [sortedAllTables, decadeFilter, yearSearch, newestFirst]);

  const [newYearDraft, setNewYearDraft] = useState<StatutoryWageYearRow>(() => ({
    year: (latestRow?.year || 1405) + 1,
    daily_min_wage_rial: Math.round((latestRow?.daily_min_wage_rial || 4600000) * 1.25),
    monthly_min_wage_30_rial: Math.round((latestRow?.daily_min_wage_rial || 4600000) * 1.25) * 30,
    daily_base_seniority_rial: Math.round((latestRow?.daily_base_seniority_rial || 120000) * 1.2),
    monthly_housing_rial: latestRow?.monthly_housing_rial || 12000000,
    monthly_grocery_rial: Math.round((latestRow?.monthly_grocery_rial || 28000000) * 1.2),
    monthly_child_allowance_rial:
      Math.round((latestRow?.daily_min_wage_rial || 4600000) * 1.25) * 3,
    monthly_marital_allowance_rial: latestRow?.monthly_marital_allowance_rial || 6500000,
    radiation_point_coefficient_rial: Math.round(
      (latestRow?.radiation_point_coefficient_rial || 7200) * 1.2
    ),
    decree_reference: `بخشنامه مصوب شورای عالی کار سال ${toPersianDigits((latestRow?.year || 1405) + 1)}`,
  }));

  const handleSaveEditedYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    await onUpdateWageTableRow(editingRow);
    setSaveMessage(
      `جدول حقوق، مزایا و ضرایب سال ${toPersianDigits(editingRow.year)} با موفقیت ذخیره شد و در تمام محاسبات پرونده‌ها اعمال گردید.`
    );
    setEditingRow(null);
    setTimeout(() => setSaveMessage(""), 4500);
  };

  const handleAddNewYear = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateWageTableRow(newYearDraft);
    setSaveMessage(
      `جدول مصوب سال ${toPersianDigits(newYearDraft.year)} با موفقیت به بانک قوانین اضافه شد.`
    );
    setShowAddYearForm(false);
    setTimeout(() => setSaveMessage(""), 4500);
  };

  const buildWageTableExport = () => ({
    filename: `جداول-حقوق-و-بیمه-شورای-عالی-کار`,
    sheetName: "جداول مصوب سالانه",
    title: "جداول مصوب شورای عالی کار، ضریب حق اشعه و نرخ‌های حق بیمه تأمین اجتماعی",
    subtitle: `پوشش ${toPersianDigits(sortedAllTables.length)} سال مصوب: از سال ${toPersianDigits(oldestYear)} تا ${toPersianDigits(latestRow?.year || 1405)} — ارقام به ریال`,
    headers: [
      "سال",
      "حداقل مزد روزانه (ریال)",
      "حداقل مزد ماهانه ۳۰ روزه (ریال)",
      "پایه سنوات روزانه (ریال)",
      "حق مسکن ماهانه (ریال)",
      "بن خواربار ماهانه (ریال)",
      "حق اولاد ۱ فرزند (ریال)",
      "حق تأهل ماهانه (ریال)",
      "ضریب ریالی اشعه",
      "بخشنامه و مستند مصوب",
    ],
    rows: sortedAllTables.map((w) => [
      toPersianDigits(w.year),
      w.daily_min_wage_rial.toLocaleString("fa-IR"),
      w.monthly_min_wage_30_rial.toLocaleString("fa-IR"),
      w.daily_base_seniority_rial.toLocaleString("fa-IR"),
      w.monthly_housing_rial.toLocaleString("fa-IR"),
      w.monthly_grocery_rial.toLocaleString("fa-IR"),
      w.monthly_child_allowance_rial.toLocaleString("fa-IR"),
      w.monthly_marital_allowance_rial.toLocaleString("fa-IR"),
      w.radiation_point_coefficient_rial.toLocaleString("fa-IR"),
      w.decree_reference,
    ]),
  });

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Statutory Insurance & Radiation Rates Overview */}
      <div className="stat-grid ta-v2-stat-grid">
        <div className="card stat-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "#64748b" }}>
            حداقل مزد ماهانه سال {toPersianDigits(latestRow?.year || 1405)}
          </div>
          <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 800, marginTop: 6, color: "#1e3a8a" }}>
            {(latestRow?.monthly_min_wage_30_rial || 0).toLocaleString("fa-IR")} ریال
          </div>
          <div style={{ fontSize: 11.5, color: "#475569", marginTop: 4 }}>
            روزانه: {(latestRow?.daily_min_wage_rial || 0).toLocaleString("fa-IR")} ریال
          </div>
        </div>
        <div className="card stat-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "#64748b" }}>نرخ قانونی حق بیمه تأمین اجتماعی</div>
          <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 800, marginTop: 6, color: "#0f766e" }}>
            ۳۰٪ (۲۰٪ کارفرما + ۷٪ کارگر + ۳٪ بیکاری)
          </div>
          <div style={{ fontSize: 11.5, color: "#475569", marginTop: 4 }}>
            ماده ۲۸ قانون تأمین اجتماعی و ماده ۱۴۸ قانون کار
          </div>
        </div>
        <div className="card stat-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "#64748b" }}>مشاغل سخت و زیان‌آور و پرتوکاری</div>
          <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 800, marginTop: 6, color: "#b45309" }}>
            +۴٪ حق بیمه مستمری · ۵۰٪ حق اشعه
          </div>
          <div style={{ fontSize: 11.5, color: "#475569", marginTop: 4 }}>
            ضریب ۱.۵ سابقه بیمه و مبنای ۱۹۲ ساعت اضافه‌کاری پرتوکاران
          </div>
        </div>
        <div className="card stat-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "#64748b" }}>تعداد سنوات ثبت‌شده در بانک قوانین</div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, marginTop: 6, color: "#4338ca" }}>
            {sortedAllTables.length.toLocaleString("fa-IR")} سال مصوب
          </div>
          <div style={{ fontSize: 11.5, color: "#475569", marginTop: 4 }}>
            از سال {toPersianDigits(oldestYear)} تا {toPersianDigits(latestRow?.year || 1405)}
          </div>
        </div>
      </div>

      {/* Main Editable Table Card */}
      <section className="card list-card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>تنظیم جداول حقوق و دستمزد شورای عالی کار، حق اشعه و نرخ‌های بیمه سالانه</h2>
            <p>
              ارقام مصوب هر سال را در این بخش مدیریت و ویرایش کنید؛ تمام محاسبات مطالبات، سنوات، اضافه‌کاری، حق اشعه و حق بیمه ماده ۱۴۸ در کل پرونده‌ها به صورت خودکار از همین جدول خوانده می‌شوند
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn primary"
              onClick={() => setShowAddYearForm((v) => !v)}
            >
              {showAddYearForm ? "بستن فرم افزودن سال" : "+ افزودن جدول سال جدید"}
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => exportStyledExcelXlsx(buildWageTableExport())}
            >
              دریافت جدول (اکسل)
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => exportStyledPdfReport(buildWageTableExport())}
            >
              دریافت نسخه چاپی رسمی
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => printStyledTableReport(buildWageTableExport())}
            >
              چاپ جدول
            </button>
          </div>
        </div>

        {saveMessage && (
          <div
            style={{
              marginTop: 12,
              padding: "10px 14px",
              borderRadius: 8,
              background: "#dcfce7",
              color: "#166534",
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            {saveMessage}
          </div>
        )}

        {/* Add New Year Form */}
        {showAddYearForm && (
          <form
            onSubmit={handleAddNewYear}
            style={{
              marginTop: 16,
              padding: 16,
              border: "2px solid #0f766e",
              borderRadius: 10,
              background: "rgba(15, 118, 110, 0.03)",
            }}
          >
            <h3 style={{ marginTop: 0 }}>افزودن جدول مصوب سال جدید به بانک قوانین</h3>
            <div className="form-grid">
              <div className="form-row">
                <label>سال شمسی</label>
                <PersianNumberInput
                  value={newYearDraft.year}
                  onChangeValue={(val) => setNewYearDraft({ ...newYearDraft, year: val })}
                />
              </div>
              <div className="form-row">
                <label>حداقل مزد روزانه (ریال)</label>
                <PersianNumberInput
                  value={newYearDraft.daily_min_wage_rial}
                  onChangeValue={(daily) =>
                    setNewYearDraft({
                      ...newYearDraft,
                      daily_min_wage_rial: daily,
                      monthly_min_wage_30_rial: daily * 30,
                      monthly_child_allowance_rial: daily * 3,
                    })
                  }
                />
              </div>
              <div className="form-row">
                <label>حداقل مزد ماهانه ۳۰ روزه (ریال)</label>
                <PersianNumberInput
                  value={newYearDraft.monthly_min_wage_30_rial}
                  onChangeValue={(val) =>
                    setNewYearDraft({ ...newYearDraft, monthly_min_wage_30_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>پایه سنوات روزانه (ریال)</label>
                <PersianNumberInput
                  value={newYearDraft.daily_base_seniority_rial}
                  onChangeValue={(val) =>
                    setNewYearDraft({ ...newYearDraft, daily_base_seniority_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>حق مسکن ماهانه (ریال)</label>
                <PersianNumberInput
                  value={newYearDraft.monthly_housing_rial}
                  onChangeValue={(val) =>
                    setNewYearDraft({ ...newYearDraft, monthly_housing_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>بن خواربار ماهانه (ریال)</label>
                <PersianNumberInput
                  value={newYearDraft.monthly_grocery_rial}
                  onChangeValue={(val) =>
                    setNewYearDraft({ ...newYearDraft, monthly_grocery_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>حق تأهل ماهانه (ریال)</label>
                <PersianNumberInput
                  value={newYearDraft.monthly_marital_allowance_rial}
                  onChangeValue={(val) =>
                    setNewYearDraft({ ...newYearDraft, monthly_marital_allowance_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>ضریب ریالی امتیاز حق اشعه</label>
                <PersianNumberInput
                  value={newYearDraft.radiation_point_coefficient_rial}
                  onChangeValue={(val) =>
                    setNewYearDraft({ ...newYearDraft, radiation_point_coefficient_rial: val })
                  }
                />
              </div>
              <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                <label>مرجع بخشنامه مصوب شورای عالی کار</label>
                <input
                  className="field"
                  value={newYearDraft.decree_reference}
                  onChange={(e) =>
                    setNewYearDraft({ ...newYearDraft, decree_reference: e.target.value })
                  }
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button type="submit" className="btn primary">
                ذخیره سال {toPersianDigits(newYearDraft.year)}
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={() => setShowAddYearForm(false)}
              >
                انصراف
              </button>
            </div>
          </form>
        )}

        {/* Edit Existing Year Form */}
        {editingRow && (
          <form
            onSubmit={handleSaveEditedYear}
            style={{
              marginTop: 16,
              padding: 16,
              border: "2px solid #1d4ed8",
              borderRadius: 10,
              background: "rgba(29, 78, 216, 0.03)",
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              ویرایش مصوبه حقوق، دستمزد و ضرایب سال {toPersianDigits(editingRow.year)}
            </h3>
            <div className="form-grid">
              <div className="form-row">
                <label>حداقل مزد روزانه (ریال)</label>
                <PersianNumberInput
                  value={editingRow.daily_min_wage_rial}
                  onChangeValue={(daily) =>
                    setEditingRow({
                      ...editingRow,
                      daily_min_wage_rial: daily,
                      monthly_min_wage_30_rial: daily * 30,
                      monthly_child_allowance_rial: daily * 3,
                    })
                  }
                />
              </div>
              <div className="form-row">
                <label>حداقل مزد ماهانه ۳۰ روزه (ریال)</label>
                <PersianNumberInput
                  value={editingRow.monthly_min_wage_30_rial}
                  onChangeValue={(val) =>
                    setEditingRow({ ...editingRow, monthly_min_wage_30_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>پایه سنوات روزانه (ریال)</label>
                <PersianNumberInput
                  value={editingRow.daily_base_seniority_rial}
                  onChangeValue={(val) =>
                    setEditingRow({ ...editingRow, daily_base_seniority_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>حق مسکن ماهانه (ریال)</label>
                <PersianNumberInput
                  value={editingRow.monthly_housing_rial}
                  onChangeValue={(val) =>
                    setEditingRow({ ...editingRow, monthly_housing_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>بن خواربار ماهانه (ریال)</label>
                <PersianNumberInput
                  value={editingRow.monthly_grocery_rial}
                  onChangeValue={(val) =>
                    setEditingRow({ ...editingRow, monthly_grocery_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>حق اولاد هر فرزند (ریال)</label>
                <PersianNumberInput
                  value={editingRow.monthly_child_allowance_rial}
                  onChangeValue={(val) =>
                    setEditingRow({ ...editingRow, monthly_child_allowance_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>حق تأهل ماهانه (ریال)</label>
                <PersianNumberInput
                  value={editingRow.monthly_marital_allowance_rial}
                  onChangeValue={(val) =>
                    setEditingRow({ ...editingRow, monthly_marital_allowance_rial: val })
                  }
                />
              </div>
              <div className="form-row">
                <label>ضریب ریالی امتیاز حق اشعه</label>
                <PersianNumberInput
                  value={editingRow.radiation_point_coefficient_rial}
                  onChangeValue={(val) =>
                    setEditingRow({ ...editingRow, radiation_point_coefficient_rial: val })
                  }
                />
              </div>
              <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                <label>شماره و مرجع بخشنامه مصوب</label>
                <input
                  className="field"
                  value={editingRow.decree_reference}
                  onChange={(e) =>
                    setEditingRow({ ...editingRow, decree_reference: e.target.value })
                  }
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button type="submit" className="btn primary">
                ذخیره تغییرات سال {toPersianDigits(editingRow.year)}
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={() => setEditingRow(null)}
              >
                انصراف
              </button>
            </div>
          </form>
        )}

        {/* Decade Filter & Search Bar for 40 Years */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 14,
            padding: "10px 12px",
            borderRadius: 8,
            background: "rgba(15, 23, 42, 0.03)",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {(
              [
                { key: "all", label: `همه (${sortedAllTables.length.toLocaleString("fa-IR")} سال)` },
                { key: "1400s", label: "دهه ۱۴۰۰" },
                { key: "1390s", label: "دهه ۱۳۹۰" },
                { key: "1380s", label: "دهه ۱۳۸۰" },
                { key: "1370s", label: "دهه ۱۳۷۰" },
                { key: "1360s", label: "دهه ۱۳۶۰" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={"btn btn-sm " + (decadeFilter === opt.key ? "primary" : "secondary")}
                onClick={() => setDecadeFilter(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <input
              className="field"
              style={{ width: 200 }}
              placeholder="جستجوی سال (مثلاً ۱۳۷۵)..."
              value={yearSearch}
              onChange={(e) => setYearSearch(toPersianDigits(e.target.value))}
            />
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() => setNewestFirst((v) => !v)}
            >
              {newestFirst ? "ترتیب: جدیدترین به قدیمی‌ترین ↓" : "ترتیب: قدیمی‌ترین به جدیدترین ↑"}
            </button>
          </div>
        </div>

        <div className="table-wrap" style={{ marginTop: 14 }}>
          <table>
            <thead>
              <tr>
                <th>سال</th>
                <th>حداقل مزد روزانه (ریال)</th>
                <th>حداقل مزد ماهانه ۳۰ روزه (ریال)</th>
                <th>پایه سنوات روزانه (ریال)</th>
                <th>حق مسکن ماهانه (ریال)</th>
                <th>بن خواربار ماهانه (ریال)</th>
                <th>حق اولاد ۱ فرزند (ریال)</th>
                <th>حق تأهل (ریال)</th>
                <th>ضریب امتیاز اشعه</th>
                <th>بخشنامه مصوب</th>
                <th>ویرایش</th>
              </tr>
            </thead>
            <tbody>
              {displayedTables.map((w) => (
                <tr key={w.year}>
                  <td>
                    <b className="tabular-nums">{toPersianDigits(w.year)}</b>
                  </td>
                  <td className="tabular-nums">{w.daily_min_wage_rial.toLocaleString("fa-IR")}</td>
                  <td className="tabular-nums">
                    <b>{w.monthly_min_wage_30_rial.toLocaleString("fa-IR")}</b>
                  </td>
                  <td className="tabular-nums">
                    {w.daily_base_seniority_rial.toLocaleString("fa-IR")}
                  </td>
                  <td className="tabular-nums">{w.monthly_housing_rial.toLocaleString("fa-IR")}</td>
                  <td className="tabular-nums">{w.monthly_grocery_rial.toLocaleString("fa-IR")}</td>
                  <td className="tabular-nums">
                    {w.monthly_child_allowance_rial.toLocaleString("fa-IR")}
                  </td>
                  <td className="tabular-nums">
                    {w.monthly_marital_allowance_rial.toLocaleString("fa-IR")}
                  </td>
                  <td className="tabular-nums">
                    {w.radiation_point_coefficient_rial.toLocaleString("fa-IR")}
                  </td>
                  <td style={{ maxWidth: 240, whiteSpace: "normal", fontSize: 12 }}>
                    {w.decree_reference}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn secondary btn-sm"
                      onClick={() => setEditingRow(w)}
                    >
                      ویرایش سال
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

