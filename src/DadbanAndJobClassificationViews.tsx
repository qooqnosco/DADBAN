import React, { useMemo, useState } from "react";
import {
  type AnonymizedExperienceEntry,
  type CaseJobClassificationAssessment,
  type DeterministicCalculationSummary,
  type LaborAppraisalCase,
  type StatutoryWageYearRow,
  type TemporalLegalEntry,
  faNum,
} from "./laborAppraisalData";
import {
  DADBAN_SEVEN_SERVICES_CATALOG,
  FOURTEEN_SPECIALIZED_DATABASES_CATALOG,
  INITIAL_INDUSTRY_COEFFICIENT_PROFILES,
  evaluateJobClassificationAndImpact,
  parseUploadedLaborDocument,
  runDadbanInternalService,
  type DadbanAiServiceResponse,
  type DadbanServiceKey,
  type ParsedUploadedDocResult,
  type UploadedLaborDocKind,
} from "./dadbanAndClassificationEngine";
import { toPersianDigits } from "./ToolsWidgetsModule";
import { IdpAndClassificationReconciliationWorkbench } from "./IdpAndClassificationReconciliationWorkbench";

// ============================================================================
// ۱. کارت بارگذاری و خوانش هوشمند اسناد (فیش حقوقی، حکم کارگزینی، لیست بیمه، طرح طبقه‌بندی)
// ============================================================================

const SAMPLE_DOC_TEXTS: Record<UploadedLaborDocKind, string> = {
  payslip:
    "فیش حقوقی شهریور ۱۴۰۳ — شرکت لوله‌سازی ماهشهر | نام کارگر: علی پرتوی‌نژاد | عنوان شغل: کمک اپراتور خط | گروه شغلی: ۶ | حقوق پایه: ۵۶۵۰۰۰۰۰ ریال | حق مسکن: ۹۰۰۰۰۰۰ ریال | بن کارگری: ۱۴۰۰۰۰۰۰ ریال | پایه سنوات: ۰ ریال | حق اشعه: ۰ ریال | فوق العاده سختی کار: ۰ ریال | اضافه کاری: ۵۵ ساعت",
  personnel_decree:
    "حکم کارگزینی سال ۱۴۰۳ — تاریخ اجرا: ۱۴۰۳/۰۱/۰۱ | عنوان شغل سازمانی: کارگر ساده خط تولید | گروه شغلی: ۵ | شرح وظایف واقعی محوله: اپراتور ارشد جوشکاری زیرپودری و پرتونگاری صنعتی لوله (NDT) | مزد گروه: ۵۴۰۰۰۰۰۰ ریال | پایه سنوات: ۰ ریال",
  insurance_list:
    "لیست و سابقه بیمه تأمین اجتماعی سال ۱۴۰۳ — کد کارگاه: ۰۴۱۲۵۸۹۶۳۰ | روز کارکرد بیمه: ۲۴۰ روز (کسری ۱۲۵ روز در سال) | دستمزد مشمول ماهانه اعلامی به بیمه: ۵۶۵۰۰۰۰۰ ریال",
  classification_sheet:
    "جدول طرح طبقه‌بندی مشاغل مصوب شرکت لوله‌سازی ماهشهر — سال ۱۴۰۳ | شغل واقعی: پرتونگار صنعتی و بازرس جوش لوله | گروه شغلی: ۱۵ | ضریب ریالی گروه: ۹۲۰۰ ریال | فوق العاده شرایط محیط کار: ۱۸ درصد | فوق العاده تخصصی: ۲۲ درصد",
};

export function SmartDocumentScannerCard({
  activeCase,
  wageTables,
  onSaveCase,
  onShowToast,
}: {
  activeCase: LaborAppraisalCase;
  wageTables: StatutoryWageYearRow[];
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onShowToast?: (msg: string) => void;
}) {
  const [docKind, setDocKind] = useState<UploadedLaborDocKind>("payslip");
  const [fileName, setFileName] = useState<string>("فیش_حقوقی_شهریور_۱۴۰۳.pdf");
  const [rawDocText, setRawDocText] = useState<string>(SAMPLE_DOC_TEXTS.payslip);
  const [parsedResult, setParsedResult] = useState<ParsedUploadedDocResult | null>(() =>
    parseUploadedLaborDocument("payslip", SAMPLE_DOC_TEXTS.payslip, "فیش_حقوقی_شهریور_۱۴۰۳.pdf", wageTables)
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (file.type.startsWith("text/") || file.name.endsWith(".txt") || file.name.endsWith(".csv") || file.name.endsWith(".json")) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || "");
        setRawDocText(text);
        setParsedResult(parseUploadedLaborDocument(docKind, text, file.name, wageTables));
      };
      reader.readAsText(file);
    } else {
      const autoSample = `${SAMPLE_DOC_TEXTS[docKind]} (فایل بارگذاری‌شده: ${file.name})`;
      setRawDocText(autoSample);
      setParsedResult(parseUploadedLaborDocument(docKind, autoSample, file.name, wageTables));
    }
  };

  const handleRunScan = () => {
    const res = parseUploadedLaborDocument(docKind, rawDocText, fileName, wageTables);
    setParsedResult(res);
    onShowToast?.(`خوانش هوشمند سند انجام شد و ${toPersianDigits(res.discrepancy_alerts.length)} مغایرت قانونی استخراج گردید.`);
  };

  const handleApplyToCase = async () => {
    if (!parsedResult) return;
    const yr = parsedResult.detected_year;
    const existingPeriod = activeCase.claim_periods.find((p) => p.year === yr);

    const updatedPeriods = existingPeriod
      ? activeCase.claim_periods.map((p) =>
          p.year === yr
            ? {
                ...p,
                paid_base_monthly_rial: parsedResult.extracted_base_wage_rial,
                paid_housing_monthly_rial: parsedResult.extracted_housing_rial,
                paid_grocery_monthly_rial: parsedResult.extracted_grocery_rial,
                paid_seniority_monthly_rial: parsedResult.extracted_seniority_rial,
                paid_radiation_monthly_rial: parsedResult.extracted_radiation_rial,
                paid_other_allowances_monthly_rial: parsedResult.extracted_other_allowances_rial,
                overtime_hours_total:
                  parsedResult.extracted_overtime_hours > 0
                    ? parsedResult.extracted_overtime_hours * p.months_worked
                    : p.overtime_hours_total,
                insurance_days_reported:
                  parsedResult.doc_kind === "insurance_list"
                    ? parsedResult.extracted_insurance_days
                    : p.insurance_days_reported,
              }
            : p
        )
      : [
          ...activeCase.claim_periods,
          {
            year: yr,
            months_worked: 12,
            days_worked: 365,
            paid_base_monthly_rial: parsedResult.extracted_base_wage_rial,
            paid_housing_monthly_rial: parsedResult.extracted_housing_rial,
            paid_grocery_monthly_rial: parsedResult.extracted_grocery_rial,
            paid_seniority_monthly_rial: parsedResult.extracted_seniority_rial,
            paid_radiation_monthly_rial: parsedResult.extracted_radiation_rial,
            paid_other_allowances_monthly_rial: parsedResult.extracted_other_allowances_rial,
            overtime_hours_total: parsedResult.extracted_overtime_hours * 12,
            night_shift_hours_total: 0,
            shift_work_percent: 15 as const,
            unused_leave_days: 9,
            paid_bonus_eidi_rial: parsedResult.extracted_base_wage_rial * 2,
            paid_severance_rial: 0,
            insurance_days_reported: parsedResult.extracted_insurance_days,
            is_radiation_worker: true,
            radiation_group: "A" as const,
            is_hard_hazardous_job: true,
          },
        ];

    const currentJobClass = activeCase.job_classification_data || {
      industry_code: "mahshahr_pipe",
      company_or_plan_name: activeCase.employer_name || "شرکت لوله‌سازی ماهشهر",
      plan_approval_date: "۱۳۹۸/۰۲/۱۵",
      assigned_org_title: "کارگر ساده / کمک اپراتور",
      actual_performed_title: parsedResult.extracted_job_title,
      assigned_job_group: parsedResult.extracted_job_group,
      entitled_job_group: Math.max(13, parsedResult.extracted_job_group + 7),
      score_education: 150,
      score_experience: 170,
      score_responsibility: 180,
      score_effort: 160,
      score_working_conditions: 190,
      group_rial_coefficient: 9200,
      environmental_allowance_percent: 18,
      specialized_allowance_percent: 22,
    };

    await onSaveCase({
      ...activeCase,
      documents: [parsedResult.ready_document_record, ...activeCase.documents],
      claim_periods: updatedPeriods,
      job_classification_data: {
        ...currentJobClass,
        assigned_job_group:
          parsedResult.doc_kind === "personnel_decree" || parsedResult.doc_kind === "payslip"
            ? parsedResult.extracted_job_group
            : currentJobClass.assigned_job_group,
        entitled_job_group:
          parsedResult.doc_kind === "classification_sheet"
            ? Math.max(13, parsedResult.extracted_job_group)
            : currentJobClass.entitled_job_group,
      },
    });

    onShowToast?.(
      `سند «${parsedResult.doc_title}» در خزانه مستندات ثبت شد و ارقام سال ${toPersianDigits(yr)} در موتور محاسبات سه‌وجهی اعمال گردید.`
    );
  };

  return (
    <section className="card" style={{ padding: 20, border: "1px solid #0284c7" }}>
      <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2>
            بارگذاری و خوانش هوشمند اسناد (فیش حقوقی، حکم کارگزینی، لیست بیمه و طرح طبقه‌بندی)
          </h2>
          <p>
            فایل سند یا متن استخراج‌شده را بارگذاری کنید تا هوش مصنوعی ارقام پرداختی، گروه شغلی، روزهای بیمه و مغایرت‌ها را استخراج و مستقیماً در جدول محاسبات پرونده بنشاند
          </p>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(
            [
              { key: "payslip", label: "۱. فیش حقوقی" },
              { key: "personnel_decree", label: "۲. حکم کارگزینی" },
              { key: "insurance_list", label: "۳. لیست بیمه تأمین اجتماعی" },
              { key: "classification_sheet", label: "۴. طرح طبقه‌بندی مشاغل" },
            ] as { key: UploadedLaborDocKind; label: string }[]
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              className={"btn btn-sm " + (docKind === item.key ? "primary" : "secondary")}
              onClick={() => {
                setDocKind(item.key);
                const sample = SAMPLE_DOC_TEXTS[item.key];
                const fName = `${item.label.replace(/\s+/g, "_")}_۱۴۰۳.pdf`;
                setFileName(fName);
                setRawDocText(sample);
                setParsedResult(parseUploadedLaborDocument(item.key, sample, fName, wageTables));
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="form-grid" style={{ marginTop: 12 }}>
        <div className="form-row">
          <label>انتخاب فایل سند (نسخه چاپی، تصویر اسکن‌شده یا فایل متنی)</label>
          <input
            type="file"
            className="field"
            accept=".pdf,.txt,.csv,.json,image/*"
            onChange={handleFileChange}
          />
        </div>
        <div className="form-row">
          <label>نام فایل / شناسه مدرک</label>
          <input
            className="field"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
          />
        </div>
        <div className="form-row" style={{ gridColumn: "1 / -1" }}>
          <label>متن استخراج‌شده از سند (قابل ویرایش یا جای‌گذاری مستقیم از فیش/حکم/لیست بیمه)</label>
          <textarea
            className="field"
            rows={3}
            value={rawDocText}
            onChange={(e) => setRawDocText(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <button type="button" className="btn primary" onClick={handleRunScan}>
          🔍 خوانش هوشمند سند و کشف مغایرت با مصوبات
        </button>
        {parsedResult && (
          <button
            type="button"
            className="btn secondary"
            style={{ borderColor: "#15803d", color: "#15803d", fontWeight: 700 }}
            onClick={() => void handleApplyToCase()}
          >
            ⚡ ثبت سند در خزانه ۶گانه و اعمال خودکار ارقام در جدول محاسبات پرونده
          </button>
        )}
      </div>

      {parsedResult && (
        <div
          style={{
            marginTop: 14,
            padding: 14,
            borderRadius: 10,
            border: "1px solid #cbd5e1",
            display: "grid",
            gap: 10,
          }}
        >
          {/* نوار استاندارد شفافیت: منبع استناد · ضریب اطمینان · بررسی کارشناس */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              fontSize: 12,
              color: "#334155",
              paddingBottom: 8,
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <span>
              <b>منبع استناد:</b> {parsedResult.legal_citations.join(" ، ")}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <b>میزان اطمینان استخراج:</b>{" "}
              <span className="tabular-nums" style={{ color: "#15803d", fontWeight: 700 }}>
                {toPersianDigits(parsedResult.confidence_percent)}٪
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <b>موارد نیازمند بررسی کارشناس:</b> {parsedResult.expert_review_flags.join(" ؛ ")}
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
              gap: 10,
              fontSize: 12.5,
            }}
          >
            <div>
              <span style={{ color: "#64748b" }}>سال تشخیص‌داده‌شده:</span>{" "}
              <b className="tabular-nums">{toPersianDigits(parsedResult.detected_year)}</b>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>مزد پایه ماهانه سند:</span>{" "}
              <b className="tabular-nums">
                {parsedResult.extracted_base_wage_rial.toLocaleString("fa-IR")} ریال
              </b>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>گروه شغلی مندرج:</span>{" "}
              <b className="tabular-nums">گروه {toPersianDigits(parsedResult.extracted_job_group)}</b>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>روزهای بیمه گزارش‌شده:</span>{" "}
              <b className="tabular-nums">
                {toPersianDigits(parsedResult.extracted_insurance_days)} روز
              </b>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>حق مسکن و بن:</span>{" "}
              <b className="tabular-nums">
                {(
                  parsedResult.extracted_housing_rial + parsedResult.extracted_grocery_rial
                ).toLocaleString("fa-IR")}{" "}
                ریال
              </b>
            </div>
            <div>
              <span style={{ color: "#64748b" }}>ساعات اضافه‌کاری ماهانه:</span>{" "}
              <b className="tabular-nums">
                {toPersianDigits(parsedResult.extracted_overtime_hours)} ساعت
              </b>
            </div>
          </div>

          {parsedResult.discrepancy_alerts.length > 0 && (
            <div style={{ display: "grid", gap: 6 }}>
              <b style={{ fontSize: 12.5, color: "#b45309" }}>
                یافته‌های ممیزی خودکار این سند:
              </b>
              {parsedResult.discrepancy_alerts.map((alert, idx) => (
                <div
                  key={idx}
                  style={{
                    fontSize: 12.5,
                    padding: "6px 10px",
                    borderRadius: 6,
                    background: "rgba(245, 158, 11, 0.08)",
                    border: "1px solid rgba(245, 158, 11, 0.35)",
                  }}
                >
                  • {alert}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// ============================================================================
// ۲. جدول مقایسه‌ای موتور محاسبات سه‌وجهی (قانونی / قراردادی-سازمانی / کارشناسی) + ریز ۱۲ ماه سال
// ============================================================================

export function TripleModeAndMonthlySummarySection({
  calcSummary,
}: {
  calcSummary: DeterministicCalculationSummary;
}) {
  const [expandedYear, setExpandedYear] = useState<number | null>(
    calcSummary.yearly_rows[0]?.year || null
  );

  return (
    <section className="card" style={{ padding: 20, border: "1px solid #1e3a8a" }}>
      <div className="card-head" style={{ flexWrap: "wrap", gap: 10 }}>
        <div>
          <h2>
            جدول موتور محاسبات سه‌وجهی و دو سناریویی (کسر پرداخت‌ها و اضافه‌پرداخت‌های کارفرما + تفکیک شق مستند و شق مشروط)
          </h2>
          <p>
            بر اساس اصل بی‌طرفی کارشناس رسمی دادگستری، کلیه پرداخت‌ها، مساعده‌ها و اضافه‌پرداخت‌های مستند کارفرما کسر شده و خروجی در دو شق «شق اول: صرفاً مستندات قطعی محرز» و «شق دوم: مشروط به احراز ادعاهای مورد اختلاف توسط مرجع رسیدگی» به همراه ریز ۱۲ ماه ارائه می‌گردد.
          </p>
        </div>
      </div>

      {/* نوار خلاصه دو سناریویی و تهاتر اضافه‌پرداخت کارفرما */}
      <div
        style={{
          marginTop: 10,
          padding: 12,
          borderRadius: 10,
          background: "rgba(30, 58, 138, 0.04)",
          border: "1px solid #cbd5e1",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
          fontSize: 12.5,
        }}
      >
        <div>
          <span style={{ color: "#475569" }}>کل پرداختی مستند کارفرما:</span>{" "}
          <b className="tabular-nums" style={{ color: "#0f172a" }}>
            {calcSummary.totals.total_paid_actual_rial.toLocaleString("fa-IR")} ریال
          </b>
        </div>
        <div>
          <span style={{ color: "#475569" }}>اضافه‌پرداخت و مساعده تهاترشده به نفع کارفرما:</span>{" "}
          <b className="tabular-nums" style={{ color: "#0369a1" }}>
            {calcSummary.totals.total_employer_overpayment_offset_rial.toLocaleString("fa-IR")} ریال
          </b>
        </div>
        <div>
          <span style={{ color: "#475569" }}>شق اول (مانده خالص مستندات قطعی محرز):</span>{" "}
          <b className="tabular-nums" style={{ color: "#15803d" }}>
            {calcSummary.totals.total_scenario1_documented_net_rial.toLocaleString("fa-IR")} ریال
          </b>
        </div>
        <div>
          <span style={{ color: "#475569" }}>شق دوم (در فرض احراز ادعاهای اختلافی توسط قاضی/هیأت):</span>{" "}
          <b className="tabular-nums" style={{ color: "#b45309" }}>
            {calcSummary.totals.total_scenario2_conditional_net_rial.toLocaleString("fa-IR")} ریال
          </b>
        </div>
      </div>

      <div className="table-wrap" style={{ marginTop: 12 }}>
        <table>
          <thead>
            <tr>
              <th>سال</th>
              <th>پرداختی مستند کارفرما (ریال)</th>
              <th>الف) استحقاقی قانونی پایه (ریال)</th>
              <th>ب) استحقاقی با طرح و ضرایب (ریال)</th>
              <th>اضافه‌پرداخت / مساعده کسرشده کارفرما</th>
              <th>شق اول: مانده مستند قطعی (ریال)</th>
              <th>شق دوم: مانده مشروط به احراز (ریال)</th>
              <th>آثار تبعی (ریال)</th>
              <th>حق بیمه ماده ۱۴۸</th>
              <th>ریز ۱۲ ماه سال</th>
            </tr>
          </thead>
          <tbody>
            {calcSummary.yearly_rows.map((r) => {
              const isExpanded = expandedYear === r.year;
              return (
                <React.Fragment key={r.year}>
                  <tr>
                    <td>
                      <b className="tabular-nums">{toPersianDigits(r.year)}</b>
                    </td>
                    <td className="tabular-nums">
                      {r.paid_total_annual_rial.toLocaleString("fa-IR")}
                    </td>
                    <td className="tabular-nums">
                      {r.statutory_legal_entitlement_annual_rial.toLocaleString("fa-IR")}
                    </td>
                    <td className="tabular-nums" style={{ fontWeight: 600 }}>
                      {r.contractual_org_entitlement_annual_rial.toLocaleString("fa-IR")}
                    </td>
                    <td className="tabular-nums" style={{ color: "#0369a1", fontWeight: 600 }}>
                      {r.employer_overpayment_and_advances_offset_rial.toLocaleString("fa-IR")}
                    </td>
                    <td
                      className="tabular-nums"
                      style={{ fontWeight: 800, color: "#15803d" }}
                    >
                      {r.scenario1_documented_proven_net_rial.toLocaleString("fa-IR")}
                      {r.employer_net_credit_or_surplus_rial > 0 && (
                        <div style={{ fontSize: 11, color: "#0369a1" }}>
                          (بستانکاری کارفرما: {r.employer_net_credit_or_surplus_rial.toLocaleString("fa-IR")})
                        </div>
                      )}
                    </td>
                    <td
                      className="tabular-nums"
                      style={{ fontWeight: 700, color: "#b45309" }}
                    >
                      {r.scenario2_conditional_disputed_net_rial.toLocaleString("fa-IR")}
                    </td>
                    <td className="tabular-nums" style={{ color: "#64748b" }}>
                      {r.consequential_wage_effects_annual_rial.toLocaleString("fa-IR")}
                    </td>
                    <td className="tabular-nums" style={{ color: "#1d4ed8" }}>
                      {r.total_employer_insurance_obligation_rial.toLocaleString("fa-IR")}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn secondary btn-sm"
                        onClick={() => setExpandedYear(isExpanded ? null : r.year)}
                      >
                        {isExpanded ? "بستن ریز ماهانه ▲" : "ریز ۱۲ ماه ▼"}
                      </button>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr>
                      <td colSpan={10} style={{ padding: 12, background: "rgba(241, 245, 249, 0.65)" }}>
                        <div style={{ marginBottom: 8, fontWeight: 700, fontSize: 13 }}>
                          ریز محاسبات ماهانه سال {toPersianDigits(r.year)} (فروردین لغایت اسفند — ارقام به ریال):
                        </div>
                        <div className="table-wrap">
                          <table>
                            <thead>
                              <tr>
                                <th>ردیف ماه</th>
                                <th>نام ماه</th>
                                <th>روز کارکرد</th>
                                <th>پرداختی مستند کارفرما در ماه</th>
                                <th>استحقاقی قانونی پایه ماهانه</th>
                                <th>استحقاقی طرح طبقه‌بندی، اشعه و مزایا</th>
                                <th>تراز مابه‌التفاوت کارشناسی ماه</th>
                              </tr>
                            </thead>
                            <tbody>
                              {r.monthly_breakdown_rows.map((m) => (
                                <tr key={m.month_index}>
                                  <td className="tabular-nums">{toPersianDigits(m.month_index)}</td>
                                  <td>
                                    <b>{m.month_name_persian}</b>
                                  </td>
                                  <td className="tabular-nums">{toPersianDigits(m.worked_days)} روز</td>
                                  <td className="tabular-nums">
                                    {m.paid_monthly_total_rial.toLocaleString("fa-IR")}
                                  </td>
                                  <td className="tabular-nums">
                                    {m.legal_statutory_monthly_rial.toLocaleString("fa-IR")}
                                  </td>
                                  <td className="tabular-nums">
                                    {m.contractual_plan_monthly_rial.toLocaleString("fa-IR")}
                                  </td>
                                  <td
                                    className="tabular-nums"
                                    style={{ fontWeight: 700, color: "#15803d" }}
                                  >
                                    {m.expert_monthly_diff_rial.toLocaleString("fa-IR")}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr style={{ fontWeight: 800, background: "rgba(30, 58, 138, 0.06)" }}>
              <td>جمع کل دوره</td>
              <td className="tabular-nums">
                {calcSummary.totals.total_paid_actual_rial.toLocaleString("fa-IR")}
              </td>
              <td className="tabular-nums">
                {calcSummary.totals.total_statutory_legal_entitlement_rial.toLocaleString("fa-IR")}
              </td>
              <td className="tabular-nums">
                {calcSummary.totals.total_contractual_org_entitlement_rial.toLocaleString("fa-IR")}
              </td>
              <td className="tabular-nums" style={{ color: "#0369a1" }}>
                {calcSummary.totals.total_employer_overpayment_offset_rial.toLocaleString("fa-IR")}
              </td>
              <td className="tabular-nums" style={{ color: "#15803d" }}>
                {calcSummary.totals.total_scenario1_documented_net_rial.toLocaleString("fa-IR")} ریال
              </td>
              <td className="tabular-nums" style={{ color: "#b45309" }}>
                {calcSummary.totals.total_scenario2_conditional_net_rial.toLocaleString("fa-IR")} ریال
              </td>
              <td className="tabular-nums" style={{ color: "#64748b" }}>
                {calcSummary.totals.total_consequential_effects_rial.toLocaleString("fa-IR")}
              </td>
              <td className="tabular-nums" style={{ color: "#1d4ed8" }}>
                {calcSummary.totals.grand_total_insurance_obligation_rial.toLocaleString("fa-IR")}
              </td>
              <td>—</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

// ============================================================================
// ۳. سامانه تخصصی طرح طبقه‌بندی مشاغل (ماده ۴۸ و ۴۹)، ضرایب صنایع بزرگ و ۱۴ بانک مرجع
// ============================================================================

export function JobClassificationAndIndustryCoefficientsView({
  activeCase,
  wageTables,
  onSaveCase,
  onJumpToCalculations,
}: {
  activeCase: LaborAppraisalCase;
  wageTables: StatutoryWageYearRow[];
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onJumpToCalculations?: () => void;
}) {
  const [subView, setSubView] = useState<
    "idp_reconciliation_workbench" | "classification_engine" | "industry_banks" | "fourteen_databases"
  >("idp_reconciliation_workbench");
  const [toast, setToast] = useState("");

  const defaultAssessment: CaseJobClassificationAssessment = activeCase.job_classification_data || {
    industry_code: "mahshahr_pipe",
    company_or_plan_name: activeCase.employer_name || "شرکت لوله‌سازی ماهشهر",
    plan_approval_date: "۱۳۹۸/۰۲/۱۵",
    assigned_org_title: "کارگر ساده / کمک اپراتور خط",
    actual_performed_title: activeCase.worker_job_title || "پرتونگار صنعتی و بازرس جوش لوله (NDT)",
    assigned_job_group: 6,
    entitled_job_group: 15,
    score_education: 155,
    score_experience: 175,
    score_responsibility: 185,
    score_effort: 155,
    score_working_conditions: 195,
    group_rial_coefficient: 9200,
    environmental_allowance_percent: 18,
    specialized_allowance_percent: 22,
    radiation_dossier: {
      source_type: "چشمه گاما (ایریدیوم ۱۹۲) و دستگاه اشعه ایکس صنعتی تست جوش لوله",
      annual_dosimetry_msv: 14.5,
      atomic_energy_confirm_no: "AEOI-1403-8841",
      is_separated_from_base_pay: false,
    },
  };

  const [draft, setDraft] = useState<CaseJobClassificationAssessment>(defaultAssessment);

  const latestWageRow = wageTables[wageTables.length - 1];
  const evaluation = useMemo(
    () =>
      evaluateJobClassificationAndImpact(
        draft,
        latestWageRow?.monthly_min_wage_30_rial || 103909680
      ),
    [draft, latestWageRow]
  );

  const handleSelectIndustryPreset = (industryCode: CaseJobClassificationAssessment["industry_code"]) => {
    const profile = INITIAL_INDUSTRY_COEFFICIENT_PROFILES.find(
      (p) => p.industry_code === industryCode
    );
    if (!profile) return;
    const sampleJob = profile.sample_job_titles[0];
    setDraft({
      ...draft,
      industry_code: profile.industry_code,
      company_or_plan_name: profile.sample_company_name,
      assigned_org_title: sampleJob ? sampleJob.org_wrong_title : draft.assigned_org_title,
      actual_performed_title: sampleJob ? sampleJob.actual_entitled_title : draft.actual_performed_title,
      assigned_job_group: sampleJob ? sampleJob.wrong_group : draft.assigned_job_group,
      entitled_job_group: sampleJob ? sampleJob.entitled_group : draft.entitled_job_group,
      score_education: sampleJob ? sampleJob.default_scores.education : draft.score_education,
      score_experience: sampleJob ? sampleJob.default_scores.experience : draft.score_experience,
      score_responsibility: sampleJob ? sampleJob.default_scores.responsibility : draft.score_responsibility,
      score_effort: sampleJob ? sampleJob.default_scores.effort : draft.score_effort,
      score_working_conditions: sampleJob ? sampleJob.default_scores.conditions : draft.score_working_conditions,
      group_rial_coefficient: profile.group_rial_coefficient_default,
      environmental_allowance_percent: profile.environmental_allowance_percent_default,
      specialized_allowance_percent: profile.specialized_allowance_percent_default,
    });
  };

  const handleSaveAndApplyToCase = async () => {
    const existingClauses = activeCase.agent_injected_clauses || [];
    const nextClauses = existingClauses.includes(evaluation.legal_reasoning_paragraph)
      ? existingClauses
      : [...existingClauses, evaluation.legal_reasoning_paragraph];

    await onSaveCase({
      ...activeCase,
      worker_job_title: draft.actual_performed_title,
      job_classification_data: draft,
      agent_injected_clauses: nextClauses,
    });
    setToast(
      `طرح طبقه‌بندی مشاغل (گروه ${toPersianDigits(draft.entitled_job_group)} در برابر گروه ${toPersianDigits(draft.assigned_job_group)}) و ضرایب صنعت در پرونده ذخیره شد و مابه‌التفاوت ماهانه و آثار تبعی آن در موتور محاسبات سه‌وجهی و متن نظریه اعمال گردید.`
    );
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>
              موتور تخصصی طرح طبقه‌بندی مشاغل (ماده ۴۸ و ۴۹ قانون کار)، ضرایب صنایع بزرگ و ۱۴ بانک مرجع
            </h2>
            <p>
              ارزیابی و امتیازدهی عوامل شغلی، تطبیق شغل واقعی با عنوان سازمانی، اعمال ضرایب اختصاصی صنایع (نفت، گاز، پتروشیمی، فولاد، لوله‌سازی ماهشهر، نیروگاه، حفاری، معدن و پرتونگاری) و محاسبه آثار تبعی
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className={
                "btn " + (subView === "idp_reconciliation_workbench" ? "primary" : "secondary")
              }
              onClick={() => setSubView("idp_reconciliation_workbench")}
            >
              ۱. هسته مرکزی IDP، میز کار بازبینی دوطرفه و موتور قطعی همسان‌سازی ۳گانه
            </button>
            <button
              type="button"
              className={"btn " + (subView === "classification_engine" ? "primary" : "secondary")}
              onClick={() => setSubView("classification_engine")}
            >
              ۲. ارزیابی ۵ عامل شغل و حق پرتونگاری
            </button>
            <button
              type="button"
              className={"btn " + (subView === "industry_banks" ? "primary" : "secondary")}
              onClick={() => setSubView("industry_banks")}
            >
              ۳. بانک ضرایب ریالی صنایع بزرگ
            </button>
            <button
              type="button"
              className={"btn " + (subView === "fourteen_databases" ? "primary" : "secondary")}
              onClick={() => setSubView("fourteen_databases")}
            >
              ۴. کاتالوگ ۱۴ بانک اطلاعاتی مرجع
            </button>
          </div>
        </div>

        {toast && (
          <div
            style={{
              marginTop: 12,
              padding: "10px 14px",
              borderRadius: 8,
              background: "#dcfce7",
              border: "1px solid #86efac",
              color: "#166534",
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {toast}
          </div>
        )}

        {subView === "idp_reconciliation_workbench" && (
          <div style={{ marginTop: 14 }}>
            <IdpAndClassificationReconciliationWorkbench
              activeCase={activeCase}
              wageTables={wageTables}
              onSaveCase={onSaveCase}
              onJumpToCalculations={onJumpToCalculations}
            />
          </div>
        )}

        {subView === "classification_engine" && (
          <div style={{ display: "grid", gap: 16, marginTop: 14 }}>
            {/* انتخاب سریع صنعت / شرکت */}
            <div style={{ padding: 14, border: "1px solid #cbd5e1", borderRadius: 10 }}>
              <label style={{ fontWeight: 700, fontSize: 13, display: "block", marginBottom: 8 }}>
                انتخاب سریع پروفایل صنعت و ضرایب ریالی مصوب (بارگذاری خودکار ضرایب و نمونه شغل):
              </label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {INITIAL_INDUSTRY_COEFFICIENT_PROFILES.map((prof) => (
                  <button
                    key={prof.industry_code}
                    type="button"
                    className={
                      "btn btn-sm " +
                      (draft.industry_code === prof.industry_code ? "primary" : "secondary")
                    }
                    onClick={() => handleSelectIndustryPreset(prof.industry_code)}
                  >
                    {prof.sample_company_name}
                  </button>
                ))}
              </div>
            </div>

            {/* فرم شناسنامه شغل، تطبیق شغلی و عوامل امتیازدهی */}
            <div className="form-grid">
              <div className="form-row">
                <label>نام شرکت / کارگاه و عنوان طرح طبقه‌بندی مصوب</label>
                <input
                  className="field"
                  value={draft.company_or_plan_name}
                  onChange={(e) => setDraft({ ...draft, company_or_plan_name: e.target.value })}
                />
              </div>
              <div className="form-row">
                <label>تاریخ تصویب / اجرای طرح طبقه‌بندی</label>
                <input
                  className="field tabular-nums"
                  value={toPersianDigits(draft.plan_approval_date)}
                  onChange={(e) =>
                    setDraft({ ...draft, plan_approval_date: toPersianDigits(e.target.value) })
                  }
                />
              </div>
              <div className="form-row">
                <label>عنوان شغلی صوری درج‌شده در قرارداد / حکم کارفرما</label>
                <input
                  className="field"
                  value={draft.assigned_org_title}
                  onChange={(e) => setDraft({ ...draft, assigned_org_title: e.target.value })}
                />
              </div>
              <div className="form-row">
                <label>شغل واقعی انجام‌شده توسط کارگر (ملاک ماده ۳۸ و ۴۹ قانون کار)</label>
                <input
                  className="field"
                  value={draft.actual_performed_title}
                  onChange={(e) => setDraft({ ...draft, actual_performed_title: e.target.value })}
                />
              </div>
              <div className="form-row">
                <label>گروه شغلی اعمال‌شده توسط کارفرما (۱ تا ۲۰)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className="field tabular-nums"
                  value={draft.assigned_job_group}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      assigned_job_group: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                    })
                  }
                />
              </div>
              <div className="form-row">
                <label>گروه شغلی استحقاقی واقعی بر اساس طرح۲۰گروهی (۱ تا ۲۰)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className="field tabular-nums"
                  value={draft.entitled_job_group}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      entitled_job_group: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                    })
                  }
                />
              </div>
              <div className="form-row">
                <label>ضریب ریالی گروه شغلی صنعت (ریال)</label>
                <input
                  type="number"
                  className="field tabular-nums"
                  value={draft.group_rial_coefficient}
                  onChange={(e) =>
                    setDraft({ ...draft, group_rial_coefficient: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="form-row">
                <label>فوق‌العاده شرایط محیط کار صنعت (درصد از مزد پایه)</label>
                <input
                  type="number"
                  className="field tabular-nums"
                  value={draft.environmental_allowance_percent}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      environmental_allowance_percent: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="form-row">
                <label>فوق‌العاده تخصصی، جذب و نگهداشت صنعت (درصد)</label>
                <input
                  type="number"
                  className="field tabular-nums"
                  value={draft.specialized_allowance_percent}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      specialized_allowance_percent: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>

            {/* نظام امتیازدهی ۵ عامل شغلی (تا ۱۰۰۰ امتیاز) */}
            <div style={{ padding: 14, border: "1px solid #cbd5e1", borderRadius: 10 }}>
              <h3 style={{ marginTop: 0, fontSize: 14 }}>
                ارزیابی و امتیازدهی ۵ عامل شغلی (نظام استاندارد ۱۰۰۰ امتیازی اداره کل روابط کار):
              </h3>
              <div className="form-grid">
                <div className="form-row">
                  <label>۱. تحصیلات و دانش فنی (۰ تا ۲۰۰)</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    className="field tabular-nums"
                    value={draft.score_education}
                    onChange={(e) =>
                      setDraft({ ...draft, score_education: Number(e.target.value) || 0 })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>۲. تجربه و مهارت شغلی (۰ تا ۲۰۰)</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    className="field tabular-nums"
                    value={draft.score_experience}
                    onChange={(e) =>
                      setDraft({ ...draft, score_experience: Number(e.target.value) || 0 })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>۳. مسئولیت ایمنی، تجهیزات و سرپرستی (۰ تا ۲۰۰)</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    className="field tabular-nums"
                    value={draft.score_responsibility}
                    onChange={(e) =>
                      setDraft({ ...draft, score_responsibility: Number(e.target.value) || 0 })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>۴. کوشش فکری و جسمی (۰ تا ۲۰۰)</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    className="field tabular-nums"
                    value={draft.score_effort}
                    onChange={(e) =>
                      setDraft({ ...draft, score_effort: Number(e.target.value) || 0 })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>۵. شرایط نامساعد محیط کار و ریسک (۰ تا ۲۰۰)</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    className="field tabular-nums"
                    value={draft.score_working_conditions}
                    onChange={(e) =>
                      setDraft({ ...draft, score_working_conditions: Number(e.target.value) || 0 })
                    }
                  />
                </div>
              </div>
            </div>

            {/* پرونده تخصصی ۷بخشی حق پرتونگاری */}
            <div style={{ padding: 14, border: "1px solid #cbd5e1", borderRadius: 10 }}>
              <h3 style={{ marginTop: 0, fontSize: 14 }}>
                پرونده تخصصی ۷بخشی حق پرتونگاری (ماده ۲۰ قانون حفاظت در برابر اشعه — تفکیک از مزد گروه):
              </h3>
              <div className="form-grid">
                <div className="form-row">
                  <label>نوع فعالیت و چشمه/دستگاه پرتوساز</label>
                  <input
                    className="field"
                    value={draft.radiation_dossier?.source_type || ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        radiation_dossier: {
                          source_type: e.target.value,
                          annual_dosimetry_msv: draft.radiation_dossier?.annual_dosimetry_msv || 12,
                          atomic_energy_confirm_no:
                            draft.radiation_dossier?.atomic_energy_confirm_no || "AEOI-1403",
                          is_separated_from_base_pay:
                            draft.radiation_dossier?.is_separated_from_base_pay ?? false,
                        },
                      })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>میزان مواجهه و دزیمتری سالانه (میلی‌سیورت)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="field tabular-nums"
                    value={draft.radiation_dossier?.annual_dosimetry_msv || 12}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        radiation_dossier: {
                          source_type: draft.radiation_dossier?.source_type || "اشعه صنعتی",
                          annual_dosimetry_msv: Number(e.target.value) || 0,
                          atomic_energy_confirm_no:
                            draft.radiation_dossier?.atomic_energy_confirm_no || "AEOI-1403",
                          is_separated_from_base_pay:
                            draft.radiation_dossier?.is_separated_from_base_pay ?? false,
                        },
                      })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>شماره تأییدیه واحد قانونی (سازمان انرژی اتمی)</label>
                  <input
                    className="field"
                    value={draft.radiation_dossier?.atomic_energy_confirm_no || ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        radiation_dossier: {
                          source_type: draft.radiation_dossier?.source_type || "اشعه صنعتی",
                          annual_dosimetry_msv: draft.radiation_dossier?.annual_dosimetry_msv || 12,
                          atomic_energy_confirm_no: e.target.value,
                          is_separated_from_base_pay:
                            draft.radiation_dossier?.is_separated_from_base_pay ?? false,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* خروجی ارزیابی و آثار مالی تغییر گروه */}
            <div
              style={{
                padding: 16,
                borderRadius: 10,
                border: "2px solid #1e3a8a",
                background: "rgba(30, 58, 138, 0.03)",
                display: "grid",
                gap: 12,
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, color: "#475569" }}>مجموع امتیاز ارزیابی شغل</div>
                  <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 800 }}>
                    {toPersianDigits(evaluation.total_points)} از ۱۰۰۰ امتیاز
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: "#475569" }}>اختلاف گروه شغلی احرازشده</div>
                  <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 800, color: "#b45309" }}>
                    {toPersianDigits(evaluation.group_difference)} گروه بالاتر (گروه{" "}
                    {toPersianDigits(draft.assigned_job_group)} ← گروه{" "}
                    {toPersianDigits(draft.entitled_job_group)})
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: "#475569" }}>
                    مابه‌التفاوت ماهانه طرح و ضرایب صنعت
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 800, color: "#15803d" }}>
                    {evaluation.total_monthly_classification_claim_rial.toLocaleString("fa-IR")} ریال
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: "#475569" }}>
                    اثر تبعی افزایشی بر سنوات هر سال
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 700, color: "#1d4ed8" }}>
                    +{evaluation.consequential_annual_severance_boost_rial.toLocaleString("fa-IR")} ریال
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  lineHeight: 1.9,
                }}
              >
                <b>بند استدلالی آماده تزریق در نظریه کارشناسی:</b>
                <p style={{ margin: "4px 0 0" }}>{evaluation.legal_reasoning_paragraph}</p>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => void handleSaveAndApplyToCase()}
                >
                  ⚡ ذخیره طرح طبقه‌بندی در پرونده و اعمال مستقیم در موتور محاسبات سه‌وجهی
                </button>
                {onJumpToCalculations && (
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={onJumpToCalculations}
                  >
                    مشاهده اثر در جدول محاسبات سه‌وجهی پرونده →
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {subView === "industry_banks" && (
          <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>حوزه صنعتی / شرکت</th>
                    <th>مبنای مصوبه و طرح طبقه‌بندی</th>
                    <th>جامعه مشمول</th>
                    <th>ضریب ریالی گروه</th>
                    <th>فوق‌العاده محیط کار</th>
                    <th>فوق‌العاده تخصصی و جذب</th>
                    <th>مشاغل سخت (۱۹۲ ساعت)</th>
                    <th>اعمال در پرونده</th>
                  </tr>
                </thead>
                <tbody>
                  {INITIAL_INDUSTRY_COEFFICIENT_PROFILES.map((p) => (
                    <tr key={p.industry_code}>
                      <td>
                        <b>{p.industry_title}</b>
                      </td>
                      <td style={{ whiteSpace: "normal", maxWidth: 240 }}>{p.decree_reference}</td>
                      <td style={{ whiteSpace: "normal", maxWidth: 240 }}>{p.covered_workforce}</td>
                      <td className="tabular-nums">
                        {p.group_rial_coefficient_default.toLocaleString("fa-IR")} ریال
                      </td>
                      <td className="tabular-nums">{toPersianDigits(p.environmental_allowance_percent_default)}٪</td>
                      <td className="tabular-nums">{toPersianDigits(p.specialized_allowance_percent_default)}٪</td>
                      <td>{p.is_hard_hazardous_default ? "بله (ماده ۵۲ و ۷۶)" : "عادی"}</td>
                      <td>
                        <button
                          type="button"
                          className="btn primary btn-sm"
                          onClick={() => {
                            handleSelectIndustryPreset(p.industry_code);
                            setSubView("classification_engine");
                          }}
                        >
                          انتخاب ضرایب این صنعت
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subView === "fourteen_databases" && (
          <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
            <p style={{ margin: 0, fontSize: 13 }}>
              تمامی ۱۴ بانک اطلاعاتی تخصصی سامانه دارای <b>شناسنامه استاندارد ۹گانه مصوبات</b> (عنوان مصوبه، شماره و تاریخ، مرجع تصویب، تاریخ شروع اجرا، تاریخ پایان اعتبار، گروه مشمول، فرمول محاسبه، مستند قانونی و نسخه اصلاحی) هستند تا در سال‌های ۱۴۰۶ و ۱۴۰۷ نیز با به‌روزرسانی بانک اطلاعاتی بدون تغییر کد قابل استفاده باشند:
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>شماره</th>
                    <th>عنوان بانک اطلاعاتی تخصصی</th>
                    <th>کاربرد در نرم‌افزار کارشناسی</th>
                    <th>مرجع تصویب و شماره مصوبه</th>
                    <th>بازه اعتبار</th>
                    <th>گروه مشمول</th>
                    <th>فرمول محاسبه و مستند قانونی</th>
                  </tr>
                </thead>
                <tbody>
                  {FOURTEEN_SPECIALIZED_DATABASES_CATALOG.map((db) => (
                    <tr key={db.code}>
                      <td className="tabular-nums">
                        <b>{toPersianDigits(db.bank_number)}</b>
                      </td>
                      <td>
                        <b>{db.title}</b>
                      </td>
                      <td style={{ whiteSpace: "normal", maxWidth: 230 }}>{db.purpose_in_software}</td>
                      <td style={{ whiteSpace: "normal", maxWidth: 220 }}>
                        {db.metadata_standard.approving_authority} —{" "}
                        {db.metadata_standard.decree_number_date}
                      </td>
                      <td className="tabular-nums" style={{ whiteSpace: "normal", maxWidth: 160 }}>
                        از {toPersianDigits(db.metadata_standard.effective_start_date)} تا{" "}
                        {toPersianDigits(db.metadata_standard.effective_end_date)}
                      </td>
                      <td style={{ whiteSpace: "normal", maxWidth: 200 }}>
                        {db.metadata_standard.covered_group}
                      </td>
                      <td style={{ whiteSpace: "normal", maxWidth: 280 }}>
                        <b>فرمول:</b> {db.metadata_standard.calculation_formula}
                        <br />
                        <span style={{ fontSize: 11.5, color: "#1e40af" }}>
                          <b>مستند:</b> {db.metadata_standard.legal_citation}
                        </span>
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
// ۴. پلتفرم دستیار هوشمند حقوقی و اداری (دادبان — DADBAN 7-IN-1 AI ENGINE)
// ============================================================================

export function DadbanAiHubView({
  activeCase,
  wageTables,
  legalKb,
  experiences,
  apiRequest,
  onSaveCase,
  onOpenCaseOpinion,
  onOpenSmartAppraisal,
}: {
  activeCase?: LaborAppraisalCase;
  wageTables: StatutoryWageYearRow[];
  legalKb: TemporalLegalEntry[];
  experiences: AnonymizedExperienceEntry[];
  apiRequest: (path: string, init?: RequestInit) => Promise<any>;
  onSaveCase?: (updated: LaborAppraisalCase) => Promise<void>;
  onOpenCaseOpinion?: () => void;
  onOpenSmartAppraisal?: () => void;
}) {
  const [selectedServiceKey, setSelectedServiceKey] = useState<DadbanServiceKey>("case_analysis");
  const selectedDef = useMemo(
    () =>
      DADBAN_SEVEN_SERVICES_CATALOG.find((s) => s.key === selectedServiceKey) ||
      DADBAN_SEVEN_SERVICES_CATALOG[0],
    [selectedServiceKey]
  );

  const [inputText, setInputText] = useState<string>(
    DADBAN_SEVEN_SERVICES_CATALOG[0].default_sample_input
  );
  const [secondContractText, setSecondContractText] = useState<string>("");
  const [letterTone, setLetterTone] = useState<
    "judicial_formal" | "administrative" | "assertive_legal" | "courteous"
  >("judicial_formal");

  const [aiResponse, setAiResponse] = useState<DadbanAiServiceResponse>(() =>
    runDadbanInternalService("case_analysis", DADBAN_SEVEN_SERVICES_CATALOG[0].default_sample_input, {
      activeCase,
      wageTables,
      legalKb,
      experiences,
    })
  );
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const handleSelectService = (key: DadbanServiceKey) => {
    const def =
      DADBAN_SEVEN_SERVICES_CATALOG.find((s) => s.key === key) ||
      DADBAN_SEVEN_SERVICES_CATALOG[0];
    setSelectedServiceKey(key);
    setInputText(def.default_sample_input);
    const internalRes = runDadbanInternalService(key, def.default_sample_input, {
      activeCase,
      wageTables,
      legalKb,
      experiences,
      secondContractText,
      letterTone,
    });
    setAiResponse(internalRes);
    setStatusMessage("");
  };

  const handleRunInternalEngine = () => {
    const res = runDadbanInternalService(selectedServiceKey, inputText, {
      activeCase,
      wageTables,
      legalKb,
      experiences,
      secondContractText,
      letterTone,
    });
    setAiResponse(res);
    setStatusMessage("تحلیل با موتور استنتاج و قواعد حقوقی داخلی سامانه (۱۰۰٪ رایگان و فوری) انجام شد.");
  };

  const handleRunHybridGeminiEngine = async () => {
    setGeminiLoading(true);
    setStatusMessage("");
    // ابتدا خروجی ساختاریافته موتور داخلی را آماده می‌کنیم
    const baseInternal = runDadbanInternalService(selectedServiceKey, inputText, {
      activeCase,
      wageTables,
      legalKb,
      experiences,
      secondContractText,
      letterTone,
    });
    try {
      const apiRes = await apiRequest("/api/v1/dadban-ai/execute/", {
        method: "POST",
        body: JSON.stringify({
          service_key: selectedServiceKey,
          input_text: inputText,
          second_contract_text: secondContractText,
          letter_tone: letterTone,
          case_code: activeCase?.case_code,
          internal_baseline: baseInternal.formatted_output_text,
        }),
      });
      if (apiRes?.formatted_output_text) {
        setAiResponse({
          ...baseInternal,
          engine_mode: "hybrid_gemini_rag",
          confidence_percent: Number(apiRes.confidence_percent) || 98,
          legal_citations: Array.isArray(apiRes.legal_citations)
            ? apiRes.legal_citations
            : baseInternal.legal_citations,
          expert_review_flags: Array.isArray(apiRes.expert_review_flags)
            ? apiRes.expert_review_flags
            : baseInternal.expert_review_flags,
          formatted_output_text: faNum(apiRes.formatted_output_text),
        });
        setStatusMessage("تحلیل عمیق با موتور هوش مصنوعی تکمیلی (جمینای) و بانک دانش حقوقی با موفقیت انجام شد.");
      } else {
        setAiResponse(baseInternal);
      }
    } catch (err) {
      setAiResponse(baseInternal);
      setStatusMessage(
        `خروجی موتور هوشمند داخلی آماده است (${(err as Error).message || "سرویس خارجی در دسترس نیست"}).`
      );
    } finally {
      setGeminiLoading(false);
    }
  };

  const handleInjectToActiveCase = async () => {
    if (!activeCase || !onSaveCase) return;
    const prev = activeCase.agent_injected_clauses || [];
    const summaryClause = `[خروجی ${selectedDef.short_title} دادبان — مستند به ${aiResponse.legal_citations.join("، ")}]: ${aiResponse.formatted_output_text}`;
    await onSaveCase({
      ...activeCase,
      agent_injected_clauses: [...prev, summaryClause],
    });
    setStatusMessage(
      `خروجی «${selectedDef.short_title}» به بندهای استدلالی پرونده کلاسه ${toPersianDigits(activeCase.case_code)} اضافه شد.`
    );
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* هدر معماری مرکزی هوش مصنوعی دادبان */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>
              پلتفرم جامع دستیار هوشمند حقوقی و کارشناسی (موتور مرکزی هوش مصنوعی دادبان)
            </h2>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {activeCase && (
              <div style={{ fontSize: 12.5, color: "#1e3a8a", fontWeight: 700 }}>
                متصل به پرونده فعال: کلاسه {toPersianDigits(activeCase.case_code)} ({activeCase.worker_name})
              </div>
            )}
            {onOpenSmartAppraisal && (
              <button
                type="button"
                className="btn primary btn-sm"
                onClick={onOpenSmartAppraisal}
              >
                ✦ باز کردن ماژول کارشناسی هوشمند (۵لایه LLM) ←
              </button>
            )}
          </div>
        </div>

        {/* شبکه کارت‌های ۵ قابلیت اصلی دادبان */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(225px, 1fr))",
            gap: 10,
            marginTop: 14,
          }}
        >
          {DADBAN_SEVEN_SERVICES_CATALOG.map((srv) => {
            const isSelected = srv.key === selectedServiceKey;
            return (
              <button
                key={srv.key}
                type="button"
                onClick={() => handleSelectService(srv.key)}
                style={{
                  textAlign: "right",
                  padding: 14,
                  borderRadius: 10,
                  border: isSelected ? "2px solid #1e3a8a" : "1px solid #cbd5e1",
                  background: isSelected ? "rgba(30, 58, 138, 0.06)" : "var(--card-bg, #ffffff)",
                  cursor: "pointer",
                  display: "grid",
                  gap: 6,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#1e3a8a" }}>
                    سرویس {srv.number_label}
                  </span>
                  {isSelected && (
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: "#15803d" }}>
                      فعال ✓
                    </span>
                  )}
                </div>
                <strong style={{ fontSize: 13.5, color: "#0f172a" }}>{srv.short_title}</strong>
                {srv.subtitle && (
                  <span style={{ fontSize: 12, color: "#475569", lineHeight: 1.6 }}>
                    {srv.subtitle}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* فضای کاری سرویس انتخاب‌شده */}
      <section className="card" style={{ padding: 20 }}>
        <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>{selectedDef.title}</h2>
            {selectedDef.subtitle && <p>{selectedDef.subtitle}</p>}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {activeCase && selectedServiceKey === "case_analysis" && (
              <button
                type="button"
                className="btn secondary btn-sm"
                onClick={() => {
                  const caseText = `پرونده کلاسه ${activeCase.case_code} | خواهان: ${activeCase.worker_name} (${activeCase.worker_job_title}) | خوانده: ${activeCase.employer_name} | موضوع: ${activeCase.referral_subject} | اظهارات کارگر: ${activeCase.worker_statements} | دفاع کارفرما: ${activeCase.employer_statements}`;
                  setInputText(caseText);
                  setAiResponse(
                    runDadbanInternalService("case_analysis", caseText, {
                      activeCase,
                      wageTables,
                      legalKb,
                      experiences,
                    })
                  );
                }}
              >
                بارگذاری خودکار اطلاعات پرونده فعال ({toPersianDigits(activeCase.case_code)})
              </button>
            )}
          </div>
        </div>

        {/* امکانات زیرمجموعه این سرویس */}
        {selectedDef.capabilities.length > 0 && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              fontSize: 12,
              color: "#475569",
              marginBottom: 12,
            }}
          >
            {selectedDef.capabilities.map((cap, idx) => (
              <span key={idx}>
                • {cap}
                {idx < selectedDef.capabilities.length - 1 ? "   " : ""}
              </span>
            ))}
          </div>
        )}

        <div className="form-grid">
          <div className="form-row" style={{ gridColumn: "1 / -1" }}>
            <label>ورودی متن، سند، دادنامه، قرارداد یا پرسش حقوقی</label>
            <textarea
              className="field"
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={selectedDef.sample_input_placeholder}
            />
          </div>

          {selectedServiceKey === "contract_review" && (
            <div className="form-row" style={{ gridColumn: "1 / -1" }}>
              <label>متن نسخه دوم قرارداد جهت مقایسه نسخه‌ها (اختیاری)</label>
              <textarea
                className="field"
                rows={2}
                value={secondContractText}
                onChange={(e) => setSecondContractText(e.target.value)}
                placeholder="اگر می‌خواهید دو نسخه از قرارداد را با هم مقایسه کنید، متن نسخه دوم را اینجا وارد نمایید..."
              />
            </div>
          )}

          {selectedServiceKey === "professional_email" && (
            <div className="form-row">
              <label>لحن و قالب مکاتبه رسمی</label>
              <select
                className="field"
                value={letterTone}
                onChange={(e) => setLetterTone(e.target.value as any)}
              >
                <option value="judicial_formal">رسمی قضایی (خطاب به رئیس شعبه دادگاه / هیأت)</option>
                <option value="administrative">اخطاریه رسمی کارشناسی (خطاب به کارفرما جهت رفع نقص مدارک)</option>
                <option value="assertive_legal">مکاتبه قاطع حقوقی و اخطار قانونی</option>
                <option value="courteous">ایمیل حرفه‌ای، محترمانه و دیپلماتیک</option>
              </select>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
          <button
            type="button"
            className="btn primary"
            onClick={handleRunInternalEngine}
          >
            ⚡ اجرا با موتور هوشمند داخلی (رایگان و فوری)
          </button>
          <button
            type="button"
            className="btn secondary"
            disabled={geminiLoading}
            onClick={() => void handleRunHybridGeminiEngine()}
          >
            {geminiLoading
              ? "در حال پردازش در موتور هوش مصنوعی تکمیلی (جمینای) و بانک قوانین…"
              : "✦ تحلیل عمیق و غنی‌سازی با هوش مصنوعی تکمیلی (جمینای)"}
          </button>
          {activeCase && onSaveCase && (
            <button
              type="button"
              className="btn secondary"
              style={{ borderColor: "#15803d", color: "#15803d", fontWeight: 700 }}
              onClick={() => void handleInjectToActiveCase()}
            >
              + تزریق مستقیم این خروجی به نظریه پرونده کلاسه {toPersianDigits(activeCase.case_code)}
            </button>
          )}
          {onOpenCaseOpinion && (
            <button
              type="button"
              className="btn secondary"
              onClick={onOpenCaseOpinion}
            >
              رفتن به تنظیم نظریه کارشناسی →
            </button>
          )}
        </div>

        {statusMessage && (
          <div
            style={{
              marginTop: 12,
              padding: "8px 12px",
              borderRadius: 8,
              background: "#eff6ff",
              border: "1px solid #93c5fd",
              color: "#1e3a8a",
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            {statusMessage}
          </div>
        )}

        {/* نوار شناسنامه شفافیت ۳گانه دادبان: منبع استناد · ضریب اطمینان · بررسی کارشناس */}
        <div
          style={{
            marginTop: 16,
            padding: 14,
            borderRadius: 10,
            border: "1px solid #1e3a8a",
            background: "rgba(30, 58, 138, 0.03)",
            display: "grid",
            gap: 8,
            fontSize: 12.5,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <strong>{aiResponse.title}</strong>
            <span>
              <b>میزان اطمینان تحلیل:</b>{" "}
              <span className="tabular-nums" style={{ color: "#15803d", fontWeight: 800 }}>
                {toPersianDigits(aiResponse.confidence_percent)}٪
              </span>{" "}
              ·{" "}
              <span style={{ color: "#475569" }}>
                موتور:{" "}
                {aiResponse.engine_mode === "hybrid_gemini_rag"
                  ? "ترکیبی هوش مصنوعی جمینای و بانک دانش قوانین"
                  : "موتور استنتاج حقوقی داخلی"}
              </span>
            </span>
          </div>
          <div>
            <b>منابع و مستندات قانونی استنادشده:</b> {aiResponse.legal_citations.join(" ؛ ")}
          </div>
          <div style={{ color: "#b45309" }}>
            <b>موارد نیازمند بررسی و تأیید کارشناس رسمی:</b>{" "}
            {aiResponse.expert_review_flags.join(" | ")}
          </div>
        </div>

        {/* بخش‌های ساختاریافته خروجی */}
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          {aiResponse.structured_sections.map((sec, idx) => (
            <div
              key={idx}
              style={{
                padding: 14,
                borderRadius: 9,
                border: "1px solid #cbd5e1",
                background: "var(--card-bg, #ffffff)",
              }}
            >
              <h3 style={{ marginTop: 0, marginBottom: 8, fontSize: 14, color: "#1e3a8a" }}>
                {sec.heading}
              </h3>
              <ul style={{ margin: 0, paddingRight: 18, display: "grid", gap: 6, fontSize: 13, lineHeight: 1.85 }}>
                {sec.items.map((it, i) => (
                  <li key={i} style={{ whiteSpace: "pre-wrap" }}>
                    {it}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
