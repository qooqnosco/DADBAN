/**
 * لایه ۲ (هوش دامنه: پروفایل نسخه‌بندی‌شده طرح طبقه‌بندی مشاغل کارفرما + پروفایل و خط زمانی کارگر)
 * و لایه ۳ (موتور قطعی محاسبه و همسان‌سازی مابه‌التفاوت — Deterministic Calculation & Reconciliation Engine)
 *
 * اصول غیرقابل‌تخطی این موتور:
 * ۱. تفکیک ریاضی ۳ گروه شغلی مستقل برای هر ماه:
 *    - گروه پرداختی در فیش (paid_job_group)
 *    - گروه مندرج در حکم کارگزینی (order_job_group)
 *    - گروه استحقاقی طبق شغل واقعی و نسخه معتبر طرح کارفرما (entitled_job_group)
 * ۲. محاسبات ۱۰۰٪ قطعی بر پایه عدد صحیح ریال (Integer Rial Arithmetic) بدون خطای ممیز شناور و بدون مداخله LLM.
 * ۳. زنجیره کامل استناد (Provenance Traceability) برای هر ردیف و رقم تا سند، صفحه و کادر Bounding Box.
 */

export type EmployerPlanLifecycleStatus =
  | "draft"
  | "under_review"
  | "approved"
  | "active"
  | "archived";

export const EMPLOYER_PLAN_STATUS_LABELS: Record<EmployerPlanLifecycleStatus, string> = {
  draft: "پیش‌نویس (Draft)",
  under_review: "در حال ممیزی کارشناس (Under Review)",
  approved: "تأییدشده (Approved)",
  active: "نسخه فعال ملاک محاسبه (Active)",
  archived: "بایگانی‌شده (Archived)",
};

export interface EmployerPlanGroupWageRow {
  group_number: number; // 1..20
  min_points: number;
  max_points: number;
  base_daily_wage_rial: number;
  base_monthly_wage_rial: number; // 30 روزه
  seniority_monthly_rial: number; // پایه سنوات ماهانه گروه
  wage_dependent_allowance_percent: number; // درصد فوق‌العاده‌های وابسته به مزد گروه در طرح کارفرما
}

export interface EmployerPlanJobCatalogRule {
  job_code: string;
  job_title: string;
  organizational_unit: string;
  entitled_group: number; // 1..20
  total_evaluation_points: number;
  min_education_degree: string;
  min_experience_years: number;
  required_certificates: string;
  is_hard_or_radiation_job: boolean;
}

export interface EmployerClassificationPlanProfile {
  plan_id: string;
  employer_name: string;
  workshop_code: string;
  version_code: string;
  approval_date_jalali: string;
  effective_from_jalali: string;
  effective_to_jalali: string;
  status: EmployerPlanLifecycleStatus;
  source_document_id: string;
  source_page: number;
  group_rial_coefficient: number;
  overtime_statutory_multiplier_pct: number; // استاندارد قانون کار: 140% (1.4 برابر)
   standard_monthly_hours: number; // 220 ساعت عادی یا 192 ساعت پرتوکاری/سخت و زیان‌آور
  group_wage_table: EmployerPlanGroupWageRow[];
  job_catalog_rules: EmployerPlanJobCatalogRule[];
  notes: string;
}

export interface CrossDocumentDiscrepancy {
  id: string;
  severity: "critical" | "warning";
  period_label: string;
  discrepancy_type:
    | "paid_vs_order_group_mismatch"
    | "order_vs_entitled_group_mismatch"
    | "payslip_vs_insurance_days_mismatch"
    | "payslip_vs_insurance_wage_mismatch"
    | "below_statutory_minimum_wage";
  title: string;
  detail: string;
  left_source_doc_id: string;
  left_value_label: string;
  right_source_doc_id: string;
  right_value_label: string;
  legal_citation: string;
}

export interface MonthlyEmploymentTimelineRow {
  row_id: string;
  year_jalali: number;
  month_jalali: number; // 1..12
  month_name: string;
  worked_days_payslip: number;
  reported_days_insurance: number;
  overtime_hours: number;
  shift_and_night_percent: number;
  // ۳ مفهوم کاملاً متمایز گروه شغلی:
  paid_job_group: number; // ۱. گروه پرداختی در فیش
  order_job_group: number; // ۲. گروه مندرج در حکم کارگزینی
  entitled_job_group: number; // ۳. گروه استحقاقی طبق طرح کارفرما و شغل واقعی
  // عناوین شغلی متناظر:
  paid_job_title: string;
  order_job_title: string;
  actual_entitled_job_title: string;
  // ارقام پرداختی واقعی در فیش حقوقی (ریال صحیح):
  paid_base_monthly_wage_rial: number;
  paid_seniority_monthly_rial: number;
  paid_wage_dependent_allowances_rial: number;
  paid_overtime_rial: number;
  // مستندات منبع (Provenance Links):
  payslip_document_id: string;
  order_document_id: string;
  plan_document_id: string;
  insurance_document_id: string;
  has_promotion_or_post_change?: boolean;
  promotion_note?: string;
}

export interface EmployeeDomainProfile {
  employee_id: string;
  case_id: string;
  full_name: string;
  national_id: string;
  personnel_code: string;
  hire_date_jalali: string;
  verified_education_degree: string;
  verified_experience_years: number;
  technical_certificates: string;
  assigned_order_title: string;
  actual_performed_title: string;
  matched_plan_job_code: string;
  timeline_rows: MonthlyEmploymentTimelineRow[];
  cross_document_discrepancies: CrossDocumentDiscrepancy[];
}

export interface ReconciliationFieldProvenance {
  metric_label: string;
  formula_applied: string;
  source_documents: Array<{
    doc_id: string;
    doc_type_label: string;
    page: number;
    field_key: string;
    extracted_value: string;
  }>;
  plan_version_code: string;
  legal_basis: string;
}

export interface MonthlyReconciliationResultRow {
  row_id: string;
  year_jalali: number;
  month_jalali: number;
  month_name: string;
  worked_days: number;
  overtime_hours: number;
  // گروه‌های ۳گانه
  paid_job_group: number;
  order_job_group: number;
  entitled_job_group: number;
  // مزد مبنای هر یک از ۳ گروه (برای کارکرد ماه)
  paid_base_wage_rial: number;
  order_base_wage_rial: number;
  entitled_base_wage_rial: number;
  // الف) مابه‌التفاوت حکم با فیش پرداختی (نشان‌دهنده کسری پرداخت حتی نسبت به حکم خود کارفرما)
  order_vs_paid_base_diff_rial: number;
  // ب) مابه‌التفاوت استحقاقی طرح کارفرما با فیش پرداختی (۵ محور اصلی همسان‌سازی)
  base_wage_diff_rial: number; // ۱. مابه‌التفاوت مزد مبنا / مزد گروه
  seniority_diff_rial: number; // ۲. مابه‌التفاوت پایه سنوات گروه
  wage_dependent_allowances_diff_rial: number; // ۳. مابه‌التفاوت مزایای وابسته به مزد گروه
  overtime_and_shift_diff_rial: number; // ۴. مابه‌التفاوت اضافه‌کاری و نوبت‌کاری ناشی از اصلاح مزد مبنا
  promotion_impact_diff_rial: number; // ۵. اثر مالی ارتقای گروه یا تغییر پست سازمانی
  total_month_reconciliation_diff_rial: number; // جمع کل مابه‌التفاوت استحقاقی ماه (ریال)
  provenance: ReconciliationFieldProvenance;
}

export interface DeterministicReconciliationSummary {
  run_id: string;
  executed_at: string;
  plan_version_code: string;
  employer_name: string;
  employee_name: string;
  employee_national_id: string;
  monthly_rows: MonthlyReconciliationResultRow[];
  totals: {
    total_months_evaluated: number;
    total_order_vs_paid_base_diff_rial: number;
    total_base_wage_diff_rial: number;
    total_seniority_diff_rial: number;
    total_wage_dependent_allowances_diff_rial: number;
    total_overtime_and_shift_diff_rial: number;
    total_promotion_impact_diff_rial: number;
    grand_total_reconciliation_diff_rial: number;
    grand_total_reconciliation_diff_toman: number;
    employer_social_security_share_23pct_rial: number; // حق بیمه ماده ۱۴۸ بر مابه‌التفاوت (۲۳٪ سهم کارفرما و دولت)
  };
  expert_legal_conclusion_fa: string;
}

const PERSIAN_MONTH_NAMES = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

/**
 * ساخت جدول استاندارد ۲۰ گروهی طرح طبقه‌بندی مشاغل کارفرما با مزد مبنای پلکانی دقیق (Integer Rial)
 */
export function buildInitialEmployerClassificationPlans(
  employerName = "شرکت لوله‌سازی ماهشهر",
  workshopCode = "0412589630"
): EmployerClassificationPlanProfile[] {
  const build20GroupRows = (baseGroup1DailyRial: number, stepCoeffRial: number): EmployerPlanGroupWageRow[] => {
    const rows: EmployerPlanGroupWageRow[] = [];
    for (let g = 1; g <= 20; g++) {
      const daily = baseGroup1DailyRial + (g - 1) * stepCoeffRial;
      const monthly = daily * 30;
      const seniorityMonthly = 2100000 + (g - 1) * 235000;
      const depPercent = g <= 5 ? 10 : g <= 10 ? 15 : g <= 15 ? 22 : 28;
      rows.push({
        group_number: g,
        min_points: (g - 1) * 50 + 1,
        max_points: g * 50,
        base_daily_wage_rial: daily,
        base_monthly_wage_rial: monthly,
        seniority_monthly_rial: seniorityMonthly,
        wage_dependent_allowance_percent: depPercent,
      });
    }
    return rows;
  };

  return [
    {
      plan_id: "emp-plan-v3-active",
      employer_name: employerName,
      workshop_code: workshopCode,
      version_code: "PLAN-1402-V3 (نسخه مصوب کمیته طبقه‌بندی و اداره کار)",
      approval_date_jalali: "1402/01/15",
      effective_from_jalali: "1402/01/01",
      effective_to_jalali: "1405/12/29",
      status: "active",
      source_document_id: "doc-plan-1402-v3",
      source_page: 1,
      group_rial_coefficient: 112000,
      overtime_statutory_multiplier_pct: 140,
      standard_monthly_hours: 192,
      group_wage_table: build20GroupRows(2255394, 112000),
      job_catalog_rules: [
        {
          job_code: "JOB-104",
          job_title: "کمک اپراتور خط تولید (کارگر ساده صنعتی)",
          organizational_unit: "واحد تولید لوله",
          entitled_group: 6,
          total_evaluation_points: 275,
          min_education_degree: "دیپلم",
          min_experience_years: 1,
          required_certificates: "آشنایی با ایمنی عمومی کارگاه",
          is_hard_or_radiation_job: false,
        },
        {
          job_code: "JOB-209",
          job_title: "اپراتور جوشکاری خط لوله",
          organizational_unit: "واحد جوشکاری زیرپودری",
          entitled_group: 9,
          total_evaluation_points: 430,
          min_education_degree: "دیپلم فنی یا فوق‌دیپلم",
          min_experience_years: 2,
          required_certificates: "گواهینامه جوشکاری صنعتی",
          is_hard_or_radiation_job: true,
        },
        {
          job_code: "JOB-315",
          job_title: "پرتونگار صنعتی و بازرس جوش لوله (NDT)",
          organizational_unit: "کنترل کیفیت و پرتونگاری صنعتی",
          entitled_group: 15,
          total_evaluation_points: 740,
          min_education_degree: "کاردانی / کارشناسی فنی",
          min_experience_years: 4,
          required_certificates: "گواهینامه پرتونگاری صنعتی NDT سطح ۲ و مجوز سازمان انرژی اتمی",
          is_hard_or_radiation_job: true,
        },
        {
          job_code: "JOB-317",
          job_title: "سرپرست ارشد پرتونگاری و حفاظت فیزیکی اشعه",
          organizational_unit: "کنترل کیفیت و پرتونگاری صنعتی",
          entitled_group: 17,
          total_evaluation_points: 835,
          min_education_degree: "کارشناسی مهندسی / فیزیک",
          min_experience_years: 6,
          required_certificates: "مسئول فیزیک بهداشت و NDT سطح ۳",
          is_hard_or_radiation_job: true,
        },
      ],
      notes:
        "این نسخه مصوب اداره کل تعاون، کار و رفاه اجتماعی بوده و جداول ۲۰گانه آن ملاک قطعی تعیین گروه استحقاقی، مزد گروه و فوق‌العاده‌های وابسته می‌باشد.",
    },
    {
      plan_id: "emp-plan-v2-archived",
      employer_name: employerName,
      workshop_code: workshopCode,
      version_code: "PLAN-1400-V2 (نسخه پیشین قبل از بازنگری ضرایب)",
      approval_date_jalali: "1400/02/10",
      effective_from_jalali: "1400/01/01",
      effective_to_jalali: "1401/12/29",
      status: "archived",
      source_document_id: "doc-plan-1400-v2",
      source_page: 1,
      group_rial_coefficient: 85000,
      overtime_statutory_multiplier_pct: 140,
      standard_monthly_hours: 220,
      group_wage_table: build20GroupRows(1850000, 85000),
      job_catalog_rules: [],
      notes: "نسخه آرشیوشده مربوط به دوره ۱۴۰۰-۱۴۰۱.",
    },
  ];
}

/**
 * بازسازی پروفایل جامع کارگر، خط زمانی ماه‌به‌ماه اشتغال و کشف خودکار مغایرت‌های بین‌سندی
 */
export function buildInitialEmployeeDomainProfile(
  caseId: string,
  workerName: string,
  workerNationalId: string,
  activePlan: EmployerClassificationPlanProfile
): EmployeeDomainProfile {
  const group6Row = activePlan.group_wage_table.find((g) => g.group_number === 6) || activePlan.group_wage_table[5];
  const timelineRows: MonthlyEmploymentTimelineRow[] = [];

  // بازسازی ۶ ماه مستند سال ۱۴۰۳ (فروردین تا شهریور ۱۴۰۳) با ارتقای پست در تیر ۱۴۰۳
  for (let m = 1; m <= 6; m++) {
    const isPromotedSecondQuarter = m >= 4;
    const entitledGrp = isPromotedSecondQuarter ? 16 : 15;
    const paidBase = group6Row ? group6Row.base_monthly_wage_rial : 71661840;
    const paidSen = 2100000;
    const paidAllow = 8500000;
    const otHours = m === 6 ? 45 : 40;
    const paidHourly = Math.round(paidBase / 220);
    const paidOt = Math.round((paidHourly * 140 * otHours) / 100);

    timelineRows.push({
      row_id: `tl-1403-${String(m).padStart(2, "0")}`,
      year_jalali: 1403,
      month_jalali: m,
      month_name: PERSIAN_MONTH_NAMES[m - 1],
      worked_days_payslip: 30,
      reported_days_insurance: m === 3 || m === 6 ? 20 : 30, // در خرداد و شهریور ۱۰ روز کسری بیمه رد شده است
      overtime_hours: otHours,
      shift_and_night_percent: 15,
      paid_job_group: 6, // پرداخت‌شده در فیش: گروه ۶
      order_job_group: 9, // مندرج در حکم کارگزینی: گروه ۹
      entitled_job_group: entitledGrp, // استحقاقی طبق طرح کارفرما: گروه ۱۵ (و از تیر گروه ۱۶ به دلیل ارتقای سرپرستی شیفت)
      paid_job_title: "کمک اپراتور خط تولید",
      order_job_title: "اپراتور جوشکاری خط لوله",
      actual_entitled_job_title: isPromotedSecondQuarter
        ? "پرتونگار ارشد صنعتی و سرپرست شیفت NDT"
        : "پرتونگار صنعتی و بازرس جوش لوله (NDT)",
      paid_base_monthly_wage_rial: paidBase,
      paid_seniority_monthly_rial: paidSen,
      paid_wage_dependent_allowances_rial: paidAllow,
      paid_overtime_rial: paidOt,
      payslip_document_id: "doc-payslip-1403-06",
      order_document_id: "doc-order-1403-01",
      plan_document_id: activePlan.source_document_id,
      insurance_document_id: "doc-ins-1403",
      has_promotion_or_post_change: isPromotedSecondQuarter,
      promotion_note: isPromotedSecondQuarter
        ? "ابلاغ داخلی سرپرستی شیفت پرتونگاری (+۱ گروه ارتقای شغلی از ابتدای تیر ۱۴۰۳)"
        : undefined,
    });
  }

  const discrepancies = detectCrossDocumentDiscrepancies(timelineRows, activePlan);

  return {
    employee_id: `emp-${caseId}`,
    case_id: caseId,
    full_name: workerName,
    national_id: workerNationalId,
    personnel_code: "PRS-4082",
    hire_date_jalali: "1398/02/01",
    verified_education_degree: "کاردانی فنی جوش و بازرسی + گواهینامه NDT سطح ۲",
    verified_experience_years: 6,
    technical_certificates: "گواهینامه پرتونگاری صنعتی سطح ۲ و تأییدیه دزیمتری سازمان انرژی اتمی",
    assigned_order_title: "اپراتور جوشکاری خط لوله (گروه ۹ در حکم)",
    actual_performed_title: "پرتونگار صنعتی و بازرس جوش لوله (گروه ۱۵/۱۶ در طرح کارفرما)",
    matched_plan_job_code: "JOB-315",
    timeline_rows: timelineRows,
    cross_document_discrepancies: discrepancies,
  };
}

/**
 * موتور تطبیق بین‌سندی (Cross-Document Validation Engine)
 */
export function detectCrossDocumentDiscrepancies(
  timelineRows: MonthlyEmploymentTimelineRow[],
  activePlan: EmployerClassificationPlanProfile
): CrossDocumentDiscrepancy[] {
  const list: CrossDocumentDiscrepancy[] = [];
  if (timelineRows.length === 0) return list;

  const first = timelineRows[0];
  if (first.paid_job_group !== first.order_job_group) {
    list.push({
      id: "disc-paid-vs-order",
      severity: "critical",
      period_label: "فروردین تا شهریور ۱۴۰۳",
      discrepancy_type: "paid_vs_order_group_mismatch",
      title: "مغایرت گروه پرداختی در فیش حقوقی با گروه مندرج در حکم کارگزینی",
      detail: `در حکم کارگزینی رسمی شماره 1403/HK-408 گروه شغلی کارگر «گروه ${first.order_job_group}» درج شده، اما در فیش‌های حقوقی ماهانه مزد «گروه ${first.paid_job_group}» پرداخت شده است (${first.order_job_group - first.paid_job_group} گروه کسری نسبت به حکم خود کارفرما).`,
      left_source_doc_id: first.payslip_document_id,
      left_value_label: `فیش حقوقی: گروه ${first.paid_job_group} (${first.paid_job_title})`,
      right_source_doc_id: first.order_document_id,
      right_value_label: `حکم کارگزینی: گروه ${first.order_job_group} (${first.order_job_title})`,
      legal_citation: "مواد ۳۴، ۳۷ و ۴۹ قانون کار",
    });
  }

  if (first.order_job_group !== first.entitled_job_group) {
    list.push({
      id: "disc-order-vs-entitled",
      severity: "critical",
      period_label: "فروردین تا شهریور ۱۴۰۳",
      discrepancy_type: "order_vs_entitled_group_mismatch",
      title: "مغایرت گروه حکم کارگزینی با گروه استحقاقی طرح طبقه‌بندی مشاغل کارفرما",
      detail: `بر اساس شغل واقعی محوله (${first.actual_entitled_job_title})، مدرک تحصیلی و سابقه ۶ ساله و جدول مشاغل طرح مصوب کارفرما (${activePlan.version_code})، گروه استحقاقی کارگر «گروه ${first.entitled_job_group}» (و پس از ارتقای تیرماه گروه ۱۶) است؛ در حالی که حکم بر مبنای گروه ${first.order_job_group} صادر شده است.`,
      left_source_doc_id: first.order_document_id,
      left_value_label: `حکم کارگزینی: گروه ${first.order_job_group}`,
      right_source_doc_id: activePlan.source_document_id,
      right_value_label: `دفترچه طرح طبقه‌بندی (${activePlan.version_code}): گروه ${first.entitled_job_group}/۱۶`,
      legal_citation: "مواد ۳۸، ۴۸ و ۴۹ قانون کار و دستورالعمل اجرایی طرح طبقه‌بندی مشاغل",
    });
  }

  const insShortfallMonths = timelineRows.filter(
    (r) => r.worked_days_payslip > r.reported_days_insurance
  );
  if (insShortfallMonths.length > 0) {
    const totalMissingDays = insShortfallMonths.reduce(
      (s, r) => s + (r.worked_days_payslip - r.reported_days_insurance),
      0
    );
    list.push({
      id: "disc-payslip-vs-insurance",
      severity: "warning",
      period_label: insShortfallMonths.map((r) => `${r.month_name} ${r.year_jalali}`).join("، "),
      discrepancy_type: "payslip_vs_insurance_days_mismatch",
      title: "مغایرت روزهای کارکرد فیش حقوقی با سابقه بیمه تأمین اجتماعی",
      detail: `طبق فیش‌های حقوقی کارکرد کارگر ۳۰ روز کامل بوده اما در لیست بیمه ارسالی به سازمان تأمین اجتماعی در مجموع ${totalMissingDays} روز کمتر رد شده است.`,
      left_source_doc_id: first.payslip_document_id,
      left_value_label: "فیش حقوقی: ۳۰ روز کارکرد کامل در ماه",
      right_source_doc_id: first.insurance_document_id,
      right_value_label: `لیست بیمه: ۲۰ روز ردشده (${totalMissingDays} روز کسری سابقه)`,
      legal_citation: "ماده ۱۴۸ قانون کار و مواد ۲۸ و ۳۶ قانون تأمین اجتماعی",
    });
  }

  return list;
}

/**
 * لایه ۳: موتور قطعی محاسبه و همسان‌سازی (Deterministic Calculation & Reconciliation Engine)
 * تمام محاسبات با اعداد صحیح ریال (Math.round بر پایه فرمول‌های قطعی) انجام شده و ۱۰۰٪ تکرارپذیر است.
 */
export function runDeterministicJobClassificationReconciliation(
  plan: EmployerClassificationPlanProfile,
  employeeProfile: EmployeeDomainProfile
): DeterministicReconciliationSummary {
  const groupMap = new Map<number, EmployerPlanGroupWageRow>();
  for (const row of plan.group_wage_table) {
    groupMap.set(row.group_number, row);
  }

  const getGroupRow = (grp: number): EmployerPlanGroupWageRow => {
    const clamped = Math.max(1, Math.min(20, Math.round(grp)));
    return (
      groupMap.get(clamped) || {
        group_number: clamped,
        min_points: (clamped - 1) * 50,
        max_points: clamped * 50,
        base_daily_wage_rial: 2255394 + (clamped - 1) * plan.group_rial_coefficient,
        base_monthly_wage_rial: (2255394 + (clamped - 1) * plan.group_rial_coefficient) * 30,
        seniority_monthly_rial: 2100000 + (clamped - 1) * 235000,
        wage_dependent_allowance_percent: 20,
      }
    );
  };

  let totalOrderVsPaidBaseDiff = 0;
  let totalBaseWageDiff = 0;
  let totalSeniorityDiff = 0;
  let totalAllowancesDiff = 0;
  let totalOvertimeDiff = 0;
  let totalPromotionDiff = 0;
  let grandTotalDiff = 0;

  const stdHours = Math.max(1, plan.standard_monthly_hours || 192);
  const otMultPct = plan.overtime_statutory_multiplier_pct || 140;

  const monthlyRows: MonthlyReconciliationResultRow[] = employeeProfile.timeline_rows.map((tl) => {
    const orderGrpRow = getGroupRow(tl.order_job_group);
    const baseEntitledGroupWithoutPromotion = tl.has_promotion_or_post_change
      ? Math.max(1, tl.entitled_job_group - 1)
      : tl.entitled_job_group;
    const baseEntitledRow = getGroupRow(baseEntitledGroupWithoutPromotion);
    const finalEntitledRow = getGroupRow(tl.entitled_job_group);

    // مزد مبنای متناسب با روزهای کارکرد ماه (بر مبنای ۳۰ روز استاندارد جدول طرح)
    const daysRatioNumerator = tl.worked_days_payslip;
    const paidBaseRial = tl.paid_base_monthly_wage_rial;
    const orderBaseRial = Math.round((orderGrpRow.base_daily_wage_rial * daysRatioNumerator));
    const prePromoEntitledBaseRial = Math.round(
      baseEntitledRow.base_daily_wage_rial * daysRatioNumerator
    );
    const finalEntitledBaseRial = Math.round(
      finalEntitledRow.base_daily_wage_rial * daysRatioNumerator
    );

    // الف) مابه‌التفاوت حکم کارگزینی نسبت به فیش پرداختی
    const orderVsPaidDiff = Math.max(0, orderBaseRial - paidBaseRial);

    // ب) ۵ محور اصلی مابه‌التفاوت استحقاقی طرح طبقه‌بندی نسبت به پرداختی فیش:
    // ۱. مابه‌التفاوت مزد مبنا / مزد گروه (بدون اثر ارتقای میان‌دوره تا تفکیک شفاف حفظ شود)
    const baseWageDiff = Math.max(0, prePromoEntitledBaseRial - paidBaseRial);

    // ۲. مابه‌التفاوت پایه سنوات گروه
    const entitledSeniorityRial = Math.round(
      (finalEntitledRow.seniority_monthly_rial * daysRatioNumerator) / 30
    );
    const seniorityDiff = Math.max(0, entitledSeniorityRial - tl.paid_seniority_monthly_rial);

    // ۳. مابه‌التفاوت مزایا و فوق‌العاده‌های وابسته به مزد مبنا (درصد مصوب گروه در طرح کارفرما)
    const entitledWageDepAllowanceRial = Math.round(
      (finalEntitledBaseRial * finalEntitledRow.wage_dependent_allowance_percent) / 100
    );
    const wageDependentAllowancesDiff = Math.max(
      0,
      entitledWageDepAllowanceRial - tl.paid_wage_dependent_allowances_rial
    );

    // ۴. مابه‌التفاوت اضافه‌کاری و نوبت‌کاری ناشی از اصلاح مزد مبنا و ساعت استاندارد (۱۹۲ ساعت پرتوکاری در برابر ۲۲۰ ساعت)
    const entitledHourlyWageRial = Math.round(finalEntitledBaseRial / stdHours);
    const entitledOvertimeRial = Math.round(
      (entitledHourlyWageRial * otMultPct * tl.overtime_hours) / 100
    );
    const entitledShiftDiffRial = Math.round(
      ((finalEntitledBaseRial - paidBaseRial) * tl.shift_and_night_percent) / 100
    );
    const overtimeAndShiftDiff =
      Math.max(0, entitledOvertimeRial - tl.paid_overtime_rial) + Math.max(0, entitledShiftDiffRial);

    // ۵. اثر مالی ارتقای گروه یا تغییر پست سازمانی در طول دوره
    const promotionImpactDiff = tl.has_promotion_or_post_change
      ? Math.max(0, finalEntitledBaseRial - prePromoEntitledBaseRial)
      : 0;

    const totalMonthDiff =
      baseWageDiff +
      seniorityDiff +
      wageDependentAllowancesDiff +
      overtimeAndShiftDiff +
      promotionImpactDiff;

    totalOrderVsPaidBaseDiff += orderVsPaidDiff;
    totalBaseWageDiff += baseWageDiff;
    totalSeniorityDiff += seniorityDiff;
    totalAllowancesDiff += wageDependentAllowancesDiff;
    totalOvertimeDiff += overtimeAndShiftDiff;
    totalPromotionDiff += promotionImpactDiff;
    grandTotalDiff += totalMonthDiff;

    return {
      row_id: tl.row_id,
      year_jalali: tl.year_jalali,
      month_jalali: tl.month_jalali,
      month_name: tl.month_name,
      worked_days: tl.worked_days_payslip,
      overtime_hours: tl.overtime_hours,
      paid_job_group: tl.paid_job_group,
      order_job_group: tl.order_job_group,
      entitled_job_group: tl.entitled_job_group,
      paid_base_wage_rial: paidBaseRial,
      order_base_wage_rial: orderBaseRial,
      entitled_base_wage_rial: finalEntitledBaseRial,
      order_vs_paid_base_diff_rial: orderVsPaidDiff,
      base_wage_diff_rial: baseWageDiff,
      seniority_diff_rial: seniorityDiff,
      wage_dependent_allowances_diff_rial: wageDependentAllowancesDiff,
      overtime_and_shift_diff_rial: overtimeAndShiftDiff,
      promotion_impact_diff_rial: promotionImpactDiff,
      total_month_reconciliation_diff_rial: totalMonthDiff,
      provenance: {
        metric_label: `همسان‌سازی ${tl.month_name} ${tl.year_jalali} (گروه پرداختی ${tl.paid_job_group} ← حکم ${tl.order_job_group} ← استحقاقی ${tl.entitled_job_group})`,
        formula_applied: `Delta_Total = (W_entitled[${tl.entitled_job_group}] - W_paid[${tl.paid_job_group}]) + Delta_Seniority + Delta_Allowances(${finalEntitledRow.wage_dependent_allowance_percent}%) + Delta_Overtime(${tl.overtime_hours}h @ ${otMultPct}% / ${stdHours}h)`,
        source_documents: [
          {
            doc_id: tl.payslip_document_id,
            doc_type_label: "فیش حقوقی",
            page: 1,
            field_key: "paid_job_group / paid_base_monthly_wage_rial",
            extracted_value: `گروه ${tl.paid_job_group} — ${paidBaseRial.toLocaleString("fa-IR")} ریال`,
          },
          {
            doc_id: tl.order_document_id,
            doc_type_label: "حکم کارگزینی",
            page: 1,
            field_key: "order_job_group / order_base_monthly_wage_rial",
            extracted_value: `گروه ${tl.order_job_group} — ${orderBaseRial.toLocaleString("fa-IR")} ریال`,
          },
          {
            doc_id: plan.source_document_id,
            doc_type_label: "دفترچه طرح طبقه‌بندی مشاغل کارفرما",
            page: plan.source_page,
            field_key: `group_wage_table[group=${tl.entitled_job_group}]`,
            extracted_value: `گروه ${tl.entitled_job_group} — ${finalEntitledBaseRial.toLocaleString("fa-IR")} ریال`,
          },
        ],
        plan_version_code: plan.version_code,
        legal_basis: "مواد ۳۴، ۳۸، ۴۸، ۴۹، ۵۲، ۵۹ و ۱۴۸ قانون کار جمهوری اسلامی ایران",
      },
    };
  });

  const grandTotalToman = Math.round(grandTotalDiff / 10);
  const socialSecurity23PctRial = Math.round((grandTotalDiff * 23) / 100);

  const firstRow = monthlyRows[0];
  const lastRow = monthlyRows[monthlyRows.length - 1];

  const expertLegalConclusionFa =
    `بر اساس ممیزی اسناد پردازش‌شده در هسته مرکزی IDP و تطبیق سه‌جانبه «فیش‌های حقوقی ابرازی»، «احکام کارگزینی صادره» و «پروفایل نسخه فعال طرح طبقه‌بندی مشاغل کارفرما (${plan.version_code})»، محرز گردید که برای خواهان (${employeeProfile.full_name} — کد ملی ${employeeProfile.national_id}) در فیش‌های حقوقی مزد «گروه ${firstRow?.paid_job_group ?? 6}» پرداخت شده، در حالی که حکم کارگزینی وی بر مبنای «گروه ${firstRow?.order_job_group ?? 9}» صادر گردیده و بر اساس شغل واقعی محوله (${employeeProfile.actual_performed_title}) و احراز شروط تحصیلات و سابقه، گروه شغلی استحقاقی وی در طرح مصوب کارگاه «گروه ${firstRow?.entitled_job_group ?? 15}» (و پس از ارتقای سازمانی «گروه ${lastRow?.entitled_job_group ?? 16}») می‌باشد. ` +
    `جمع کل مابه‌التفاوت قطعی همسان‌سازی طرح طبقه‌بندی مشاغل (شامل مابه‌التفاوت مزد مبنا، پایه سنوات گروه، فوق‌العاده‌های وابسته به مزد گروه، اصلاح پایه اضافه‌کاری و اثر ارتقای شغلی) برای دوره مورد بررسی مبلغ ${grandTotalDiff.toLocaleString("fa-IR")} ریال (معادل ${grandTotalToman.toLocaleString("fa-IR")} تومان) به نفع کارگر و حق بیمه تکمیلی ماده ۱۴۸ قانون کار مبلغ ${socialSecurity23PctRial.toLocaleString("fa-IR")} ریال در وجه سازمان تأمین اجتماعی برآورد می‌گردد.`;

  return {
    run_id: `RECON-RUN-${Date.now()}`,
    executed_at: new Date().toISOString(),
    plan_version_code: plan.version_code,
    employer_name: plan.employer_name,
    employee_name: employeeProfile.full_name,
    employee_national_id: employeeProfile.national_id,
    monthly_rows: monthlyRows,
    totals: {
      total_months_evaluated: monthlyRows.length,
      total_order_vs_paid_base_diff_rial: totalOrderVsPaidBaseDiff,
      total_base_wage_diff_rial: totalBaseWageDiff,
      total_seniority_diff_rial: totalSeniorityDiff,
      total_wage_dependent_allowances_diff_rial: totalAllowancesDiff,
      total_overtime_and_shift_diff_rial: totalOvertimeDiff,
      total_promotion_impact_diff_rial: totalPromotionDiff,
      grand_total_reconciliation_diff_rial: grandTotalDiff,
      grand_total_reconciliation_diff_toman: grandTotalToman,
      employer_social_security_share_23pct_rial: socialSecurity23PctRial,
    },
    expert_legal_conclusion_fa: expertLegalConclusionFa,
  };
}
