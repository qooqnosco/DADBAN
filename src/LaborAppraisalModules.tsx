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
  SYSTEM_ARCHITECTURE_DOCS,
  computeCausalFaultShares,
  detectCaseDiscrepancies,
  generateInternalRuleBasedDocument,
  getAccidentTypeLabel,
  getDocumentCategoryLabel,
  maskCasePiiForExternalAi,
  runDeterministicLaborCalculations,
} from "./laborAppraisalData";
import {
  exportStyledExcelXlsx,
  exportStyledPdfReport,
  printStyledTableReport,
} from "./excelExportAndPriorityFilter";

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
        <td style="border:1px solid #94a3b8;padding:6px;text-align:center;font-weight:bold;">${r.year}</td>
        <td style="border:1px solid #94a3b8;padding:6px;text-align:center;">${r.months_worked} ماه (${r.days_worked} روز)</td>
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
    target: "calc_engine" | "accident_engine" | "opinion_generator"
  ) => void;
}) {
  const activeCase = useMemo(
    () => cases.find((c) => c.id === activeCaseId) || cases[0],
    [cases, activeCaseId]
  );

  const [showNewCaseForm, setShowNewCaseForm] = useState(false);
  const [newCaseDraft, setNewCaseDraft] = useState({
    title: "",
    case_code: "1405-LAB-" + Math.floor(10000 + Math.random() * 89999),
    archive_number: "05-" + Math.floor(10000 + Math.random() * 89999),
    case_category: "comprehensive" as LaborAppraisalCase["case_category"],
    worker_name: "",
    worker_national_id: "",
    worker_job_title: "",
    employer_name: "",
    employer_workshop_code: "",
    referring_authority: "هیأت حل اختلاف اداره تعاون، کار و رفاه اجتماعی تهران",
    referral_number: "1405/88/102",
    referral_date: "۱۴۰۵/۰۹/۱۰",
    referral_subject:
      "محاسبه مطالبات مزدی، سنوات، حق اشعه، مابه‌التفاوت حق بیمه ماده ۱۴۸ و بررسی فنی حادثه ناشی از کار",
    claimed_start_date: "۱۴۰۲/۰۱/۰۱",
    claimed_end_date: "۱۴۰۴/۱۲/۲۹",
    worker_statements: "",
    employer_statements: "",
  });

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
            <h2>هسته ۱ — مدیریت پرونده‌های کارگری، طبقه‌بندی ۶گانه اسناد و کشف خودکار مغایرت</h2>
            <p>
              پرونده فعال را انتخاب کنید یا پرونده کارشناسی/لایحه کارگری جدید تشکیل دهید. تمامی هسته‌های محاسبات، حادثه و لایحه‌نویسی به پرونده فعال متصل هستند.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn primary"
              onClick={() => setShowNewCaseForm((v) => !v)}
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
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    بایگانی: {c.archive_number} · {c.status === "expert_approved" ? "تأیید نهایی کارشناس" : "در حال کارشناسی"}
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
                <label>شماره کلاسه پرونده</label>
                <input
                  className="field"
                  required
                  value={newCaseDraft.case_code}
                  onChange={(e) => setNewCaseDraft({ ...newCaseDraft, case_code: e.target.value })}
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
              هر ادعا یا عدد در لایحه و نظریه کارشناسی مستقیماً به این اسناد استناد می‌کند (Zero Hallucination Traceability)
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
                <option value="safety_hse">۶. اسناد ایمنی (گواهی آموزش، رسید PPE، دزیمتری)</option>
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
}: {
  activeCase: LaborAppraisalCase;
  wageTables: StatutoryWageYearRow[];
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onUpdateWageTableRow: (row: StatutoryWageYearRow) => Promise<void>;
  onJumpToOpinion: () => void;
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
      {/* KPI Totals Strip */}
      <div className="stat-grid ta-v2-stat-grid">
        <div className="card stat">
          <div className="stat-icon green">∑</div>
          <div className="stat-info">
            <span>جمع کل مطالبات خالص کارگر</span>
            <b className="tabular-nums">
              {calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان
            </b>
            <small className="tabular-nums">
              معادل {calcSummary.totals.grand_total_worker_claim_rial.toLocaleString("fa-IR")} ریال
            </small>
          </div>
        </div>
        <div className="card stat">
          <div className="stat-icon amber">☢</div>
          <div className="stat-info">
            <span>مطالبات حق اشعه و مرخصی پرتوکاری</span>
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
          <div className="stat-icon blue">◷</div>
          <div className="stat-info">
            <span>اضافه‌کاری، شب‌کاری، سنوات و عیدی</span>
            <b className="tabular-nums">
              {Math.round(
                (calcSummary.totals.total_overtime_and_shifts_rial +
                  calcSummary.totals.total_severance_diff_rial +
                  calcSummary.totals.total_eidi_diff_rial) /
                  10
              ).toLocaleString("fa-IR")}{" "}
              تومان
            </b>
            <small>با احتساب آثار تبعی مزایای مستمر</small>
          </div>
        </div>
        <div className="card stat">
          <div className="stat-icon violet">🛡</div>
          <div className="stat-info">
            <span>تکلیف حق بیمه کارفرما (ماده ۱۴۸)</span>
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
              ۱. جدول محاسبات پرونده (حقوق، سنوات، اضافه‌کاری، اشعه، بیمه)
            </button>
            <button
              type="button"
              className={"btn " + (subTab === "radiation_focus" ? "primary" : "secondary")}
              onClick={() => setSubTab("radiation_focus")}
            >
              ۲. پنل تخصصی حق پرتونگاری و اشعه (ماده ۲۰ و آرای دیوان)
            </button>
            <button
              type="button"
              className={"btn " + (subTab === "statutory_tables" ? "primary" : "secondary")}
              onClick={() => setSubTab("statutory_tables")}
            >
              ۳. جداول پایه مصوب شورای عالی کار (۱۳۹۵ تا ۱۴۰۵ — قابل ویرایش)
            </button>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn secondary" onClick={handleExportCalcExcel}>
              خروجی Excel فرمول‌دار (.xlsx)
            </button>
            <button type="button" className="btn secondary" onClick={handleExportCalcPdf}>
              پیش‌نمایش و دانلود PDF رسمی
            </button>
            <button type="button" className="btn primary" onClick={onJumpToOpinion}>
              درج خودکار جداول در لایحه / نظریه ←
            </button>
          </div>
        </div>

        {subTab === "case_calculations" && (
          <div style={{ display: "grid", gap: 18, marginTop: 14 }}>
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
                      <th>ساعات اضافه‌کاری سال</th>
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
                          <b>{p.year}</b>
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            max={12}
                            className="field tabular-nums"
                            style={{ width: 68, minHeight: 34, padding: "4px 6px" }}
                            value={p.months_worked}
                            onChange={(e) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "months_worked",
                                Number(e.target.value)
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            max={366}
                            className="field tabular-nums"
                            style={{ width: 78, minHeight: 34, padding: "4px 6px" }}
                            value={p.days_worked}
                            onChange={(e) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "days_worked",
                                Number(e.target.value)
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="field tabular-nums"
                            style={{ width: 135, minHeight: 34, padding: "4px 6px" }}
                            value={p.paid_base_monthly_rial}
                            onChange={(e) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "paid_base_monthly_rial",
                                Number(e.target.value)
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="field tabular-nums"
                            style={{ width: 125, minHeight: 34, padding: "4px 6px" }}
                            value={p.paid_radiation_monthly_rial}
                            onChange={(e) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "paid_radiation_monthly_rial",
                                Number(e.target.value)
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="field tabular-nums"
                            style={{ width: 85, minHeight: 34, padding: "4px 6px" }}
                            value={p.overtime_hours_total}
                            onChange={(e) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "overtime_hours_total",
                                Number(e.target.value)
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="field tabular-nums"
                            style={{ width: 80, minHeight: 34, padding: "4px 6px" }}
                            value={p.night_shift_hours_total}
                            onChange={(e) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "night_shift_hours_total",
                                Number(e.target.value)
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
                          <input
                            type="number"
                            className="field tabular-nums"
                            style={{ width: 82, minHeight: 34, padding: "4px 6px" }}
                            value={p.insurance_days_reported}
                            onChange={(e) =>
                              void handleUpdatePeriodField(
                                p.year,
                                "insurance_days_reported",
                                Number(e.target.value)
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
                ب) خروجی قطعی موتور ریاضی (۱۰۰٪ مستقل از هوش مصنوعی — همراه با فرمول و ماده قانونی)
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
              جداول مصوب شورای عالی کار از سال <b>۱۳۹۵ تا ۱۴۰۵</b> به صورت پیش‌فرض بارگذاری شده‌اند. با کلیک روی «ویرایش سال» می‌توانید ارقام هر سال را مطابق آخرین بخشنامه ویرایش کنید تا تمام محاسبات پرونده‌ها بلافاصله بروزرسانی شوند.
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
                    <input
                      type="number"
                      className="field tabular-nums"
                      value={editingTableYear.daily_min_wage_rial}
                      onChange={(e) => {
                        const daily = Number(e.target.value);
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
                    <input
                      type="number"
                      className="field tabular-nums"
                      value={editingTableYear.monthly_min_wage_30_rial}
                      onChange={(e) =>
                        setEditingTableYear({
                          ...editingTableYear,
                          monthly_min_wage_30_rial: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>پایه سنوات روزانه (ریال)</label>
                    <input
                      type="number"
                      className="field tabular-nums"
                      value={editingTableYear.daily_base_seniority_rial}
                      onChange={(e) =>
                        setEditingTableYear({
                          ...editingTableYear,
                          daily_base_seniority_rial: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>حق مسکن ماهانه (ریال)</label>
                    <input
                      type="number"
                      className="field tabular-nums"
                      value={editingTableYear.monthly_housing_rial}
                      onChange={(e) =>
                        setEditingTableYear({
                          ...editingTableYear,
                          monthly_housing_rial: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>بن خواربار ماهانه (ریال)</label>
                    <input
                      type="number"
                      className="field tabular-nums"
                      value={editingTableYear.monthly_grocery_rial}
                      onChange={(e) =>
                        setEditingTableYear({
                          ...editingTableYear,
                          monthly_grocery_rial: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>ضریب ریالی امتیاز حق اشعه</label>
                    <input
                      type="number"
                      className="field tabular-nums"
                      value={editingTableYear.radiation_point_coefficient_rial}
                      onChange={(e) =>
                        setEditingTableYear({
                          ...editingTableYear,
                          radiation_point_coefficient_rial: Number(e.target.value),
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
              هسته ۴ — موتور تخصصی تحلیل حوادث ناشی از کار، ماتریس ۳سطحی رابطه سببیت و تعیین سهم عوامل مؤثر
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
            <h2>الف) بازسازی فنی صحنه حادثه، شرایط محیطی، آموزش و تجهیزات حفاظت فردی (PPE)</h2>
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
            <span>رسید تحویل تجهیزات حفاظت فردی (PPE) دارد</span>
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
            <span>مجوز کار پرخطر (Work Permit) صادر شده بود</span>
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
            <span>امکان فنی استفاده از PPE در لحظه حادثه فراهم بود</span>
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
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!f.level1_violation_exists || !f.level2_causally_linked}
                      className="field tabular-nums"
                      style={{ width: 85, minHeight: 34, padding: "4px 8px" }}
                      value={f.level3_impact_weight}
                      onChange={(e) =>
                        void handleUpdateFactor(idx, {
                          level3_impact_weight: Number(e.target.value),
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
  const [mode, setMode] = useState<DocumentOutputMode>("worker_petition_brief");
  const [customEditedText, setCustomEditedText] = useState<string | null>(null);
  const [showPiiPreview, setShowPiiPreview] = useState(false);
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
        setAiSuccessMsg(
          "غنی‌سازی استدلال حقوقی با هوش مصنوعی خارجی (با حفظ ۱۰۰٪ ارقام موتور ریاضی و بازنگشت توکن‌های ناشناس‌شده) انجام شد."
        );
      }
    } catch (err) {
      setAiError(
        (err as Error).message ||
          "خطا در ارتباط با سرویس هوش مصنوعی خارجی. پیش‌نویس کامل موتور استدلالگر داخلی فعال است."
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
        : `جمع مطالبات محرز: ${calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان`,
      cited_regulations: ["مواد ۲۴، ۳۴، ۴۱، ۸۵، ۹۱، ۹۵ و ۱۴۸ قانون کار"],
      reusable_clause_template: maskCasePiiForExternalAi(
        baseOpinion.section8_final_conclusion_and_verdict,
        activeCase
      ).maskedText,
    };
    await onArchiveToExperienceKb(expEntry);
    setAiSuccessMsg(
      "سند توسط کارشناس رسمی تأیید نهایی شد و نسخه ناشناس‌شده آن (بدون اطلاعات هویتی) به بانک تجارب کارشناسی اضافه گردید."
    );
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Control Header */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>
              هسته ۵ و ۶ — موتور تولید خودکار «لایحه قوی کارگر شاکی» و «نظریه رسمی کارشناسی» (هوش مصنوعی ترکیبی)
            </h2>
            <p>
              پایه استدلال و ۱۰۰٪ ارقام توسط موتور قواعد و ریاضی داخلی تولید شده است. در صورت نیاز می‌توانید با ناشناس‌سازی خودکار اطلاعات هویتی (PII Masking)، استدلال حقوقی را با هوش مصنوعی خارجی غنی‌سازی کنید.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className={"btn " + (mode === "worker_petition_brief" ? "primary" : "secondary")}
              onClick={() => {
                setMode("worker_petition_brief");
                setCustomEditedText(null);
              }}
            >
              حالت ۱: لایحه دفاعیه و محاسباتی قوی برای کارگر شاکی
            </button>
            <button
              type="button"
              className={"btn " + (mode === "official_expert_opinion" ? "primary" : "secondary")}
              onClick={() => {
                setMode("official_expert_opinion");
                setCustomEditedText(null);
              }}
            >
              حالت ۲: نظریه رسمی کارشناس دادگستری (پاسخ به قرار)
            </button>
          </div>
        </div>

        {/* Hybrid AI & PII Masking Bar */}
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
            <b>معماری هوش ترکیبی (موتور قواعد داخلی + هوش خارجی با ناشناس‌سازی هویت)</b>
            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#475569" }}>
              موتور ناشناس‌ساز{" "}
              <b>{piiMaskResult.replacements.length.toLocaleString("fa-IR")} مشخصه هویتی</b> (نام کارگر، کد ملی، نام شرکت کارفرما، کد کارگاه و شماره پرونده) را با توکن‌های امن جایگزین می‌کند.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn secondary"
              onClick={() => setShowPiiPreview((v) => !v)}
            >
              {showPiiPreview ? "بستن پیش‌نمایش ناشناس‌ساز" : "👁 مشاهده متن ناشناس‌شده (PII Masking)"}
            </button>
            <button
              type="button"
              className="btn secondary"
              disabled={aiLoading}
              onClick={() => void handleRunExternalAiEnrichment()}
            >
              {aiLoading
                ? "در حال غنی‌سازی استدلال حقوقی با هوش خارجی…"
                : "✦ غنی‌سازی نگارش حقوقی با هوش مصنوعی خارجی (ناشناس‌شده)"}
            </button>
            {customEditedText !== null && (
              <button
                type="button"
                className="btn secondary"
                onClick={() => setCustomEditedText(null)}
              >
                بازنشانی به متن استاندارد موتور داخلی
              </button>
            )}
          </div>
        </div>

        {showPiiPreview && (
          <div
            style={{
              marginTop: 12,
              padding: 14,
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 12.5,
            }}
          >
            <b>جدول نگاشت توکن‌های ناشناس‌ساز (اطلاعاتی که هرگز به بیرون ارسال نمی‌شوند):</b>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                margin: "8px 0 10px",
              }}
            >
              {piiMaskResult.replacements.map((r) => (
                <span
                  key={r.token}
                  style={{
                    padding: "4px 8px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                  }}
                >
                  <code>{r.token}</code> ← {r.label} ({r.realValue})
                </span>
              ))}
            </div>
            <textarea
              className="field"
              rows={5}
              readOnly
              value={piiMaskResult.maskedText}
              style={{ fontFamily: "monospace", fontSize: 12 }}
            />
          </div>
        )}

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
              دانلود فایل Word رسمی با جداول (.doc)
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() =>
                exportStyledExcelXlsx({
                  filename: `پیوست_محاسبات_${activeCase.case_code}.xlsx`,
                  sheetName: "پیوست محاسبات لایحه",
                  title: baseOpinion.title,
                  subtitle: `پیوست ریاضی لایحه — جمع مطالبات: ${calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان`,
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
              دانلود پیوست محاسبات Excel (.xlsx)
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() =>
                printStyledTableReport({
                  filename: `چاپ_رسمی_${activeCase.case_code}.pdf`,
                  sheetName: "چاپ رسمی لایحه و نظریه",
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
              چاپ رسمی A4 / خروجی PDF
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
              <h2>ویرایشگر متن کامل {mode === "worker_petition_brief" ? "لایحه دفاعیه کارگر" : "نظریه کارشناسی"}</h2>
              <p>متن تولیدشده در ۸ گام استاندارد (قابل ویرایش توسط کارشناس پیش از دانلود Word و چاپ)</p>
            </div>
          </div>
          <textarea
            className="field"
            rows={24}
            style={{ lineHeight: 2, fontSize: 13.5 }}
            value={activeFullText}
            onChange={(e) => setCustomEditedText(e.target.value)}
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
    labor_law: "قانون کار و تأمین اجتماعی",
    safety_regulation: "آیین‌نامه حفاظت فنی و بهداشت کار",
    radiation_law: "قانون حفاظت در برابر اشعه",
    court_ruling: "رأی وحدت رویه / هیأت عمومی دیوان عدالت اداری",
    ministry_circular: "بخشنامه و مصوبه شورای عالی کار",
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
              هسته ۲ — بانک زمان‌مند قوانین کار، ۱۰ آیین‌نامه حفاظت فنی، قانون اشعه و آرای دیوان عدالت اداری
            </h2>
            <p>
              مجهز به موتور اعتبارسنجی زمانی (Temporal Legal Validity): با انتخاب سال وقوع پرونده، فقط قوانین و آرای معتبر در همان سال فیلتر می‌شوند.
            </p>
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
            <option value="all">فیلتر اعتبار زمانی: همه سال‌ها</option>
            {[1395, 1396, 1397, 1398, 1399, 1400, 1401, 1402, 1403, 1404, 1405].map((y) => (
              <option key={y} value={y}>
                معتبر و لازم‌الاجرا در سال {y}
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
                <input
                  type="number"
                  className="field tabular-nums"
                  value={draft.effective_from_year}
                  onChange={(e) =>
                    setDraft({ ...draft, effective_from_year: Number(e.target.value) })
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
// CORE 7 VIEW: بانک تجارب کارشناسی ناشناس‌شده و مستندات مهندسی (SRS / TAD / Data Model) (`experience_kb`)
// ============================================================================

export function ExperienceAndArchitectureView({
  experiences,
}: {
  experiences: AnonymizedExperienceEntry[];
}) {
  const [activeTab, setActiveTab] = useState<"precedents" | "srs_tad_schema">("precedents");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyClause = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>
              هسته ۷ — بانک تجارب و نظریات کارشناسی ناشناس‌شده + اسناد مهندسی معماری سامانه (SRS / TAD / Data Model)
            </h2>
            <p>
              آرشیو پرونده‌ها و نظریات تأییدشده با حذف خودکار اطلاعات هویتی اشخاص جهت الگوبرداری در پرونده‌های مشابه، به همراه مستندات کامل مهندسی نرم‌افزار
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className={"btn " + (activeTab === "precedents" ? "primary" : "secondary")}
              onClick={() => setActiveTab("precedents")}
            >
              ۱. بانک تجارب و نظریات کارشناسی ناشناس‌شده ({experiences.length.toLocaleString("fa-IR")})
            </button>
            <button
              type="button"
              className={"btn " + (activeTab === "srs_tad_schema" ? "primary" : "secondary")}
              onClick={() => setActiveTab("srs_tad_schema")}
            >
              ۲. اسناد مهندسی سامانه (SRS، معماری TAD و مدل داده SQL)
            </button>
          </div>
        </div>
      </section>

      {activeTab === "precedents" && (
        <div style={{ display: "grid", gap: 14 }}>
          {experiences.map((exp) => (
            <section key={exp.id} className="card" style={{ padding: 20 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "#1d4ed8" }}>
                  دسته‌بندی تخصصی: {exp.category} · سال {exp.year_jalali}
                </span>
                <span style={{ fontSize: 12, color: "#15803d" }}>
                  ✓ ناشناس‌سازی هویتی (PII Stripped)
                </span>
              </div>
              <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>{exp.title}</h3>
              <p style={{ margin: "0 0 8px", fontSize: 13.5, lineHeight: 1.9 }}>
                <b>خلاصه واقعه (ناشناس‌شده):</b> {exp.summary_facts_anonymized}
              </p>
              <p style={{ margin: "0 0 8px", fontSize: 13.5, lineHeight: 1.9 }}>
                <b>استدلال فنی و رابطه سببیت:</b> {exp.causation_and_legal_reasoning}
              </p>
              <p style={{ margin: "0 0 10px", fontSize: 13, color: "#b45309", fontWeight: 600 }}>
                <b>نتیجه تسهیم تقصیر / مطالبات:</b> {exp.fault_distribution_summary}
              </p>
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
          ))}
        </div>
      )}

      {activeTab === "srs_tad_schema" && (
        <div style={{ display: "grid", gap: 16 }}>
          <section className="card" style={{ padding: 20 }}>
            <h3 style={{ marginTop: 0 }}>{SYSTEM_ARCHITECTURE_DOCS.srs_summary.title}</h3>
            <p style={{ fontSize: 13, color: "#64748b" }}>
              {SYSTEM_ARCHITECTURE_DOCS.srs_summary.version}
            </p>
            <h4 style={{ marginBottom: 8 }}>الزامات عملکردی (Functional Requirements):</h4>
            <ul style={{ lineHeight: 2, fontSize: 13.5 }}>
              {SYSTEM_ARCHITECTURE_DOCS.srs_summary.functional_requirements.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
            <h4 style={{ marginBottom: 8 }}>الزامات غیرعملکردی و تضمین‌های حیاتی (Non-Functional Guarantees):</h4>
            <ul style={{ lineHeight: 2, fontSize: 13.5 }}>
              {SYSTEM_ARCHITECTURE_DOCS.srs_summary.non_functional_requirements.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </section>

          <section className="card" style={{ padding: 20 }}>
            <h3 style={{ marginTop: 0 }}>{SYSTEM_ARCHITECTURE_DOCS.tad_summary.title}</h3>
            <p style={{ fontSize: 13.5, lineHeight: 1.9 }}>
              <b>معماری اجرایی فعلی:</b> {SYSTEM_ARCHITECTURE_DOCS.tad_summary.current_stack}
            </p>
            <h4 style={{ marginBottom: 8 }}>نقشه استقرار تجاری سازمانی (Enterprise Target Blueprint):</h4>
            <ul style={{ lineHeight: 2, fontSize: 13.5 }}>
              {SYSTEM_ARCHITECTURE_DOCS.tad_summary.enterprise_deployment_blueprint.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </section>

          <section className="card" style={{ padding: 20 }}>
            <h3 style={{ marginTop: 0 }}>
              مدل داده رابطه‌ای و برداری (PostgreSQL + pgvector Relational Schema)
            </h3>
            <pre
              dir="ltr"
              style={{
                padding: 16,
                borderRadius: 10,
                background: "#0f172a",
                color: "#e2e8f0",
                overflowX: "auto",
                fontSize: 12.5,
                lineHeight: 1.6,
              }}
            >
              {SYSTEM_ARCHITECTURE_DOCS.relational_schema_sql}
            </pre>
          </section>
        </div>
      )}
    </div>
  );
}
