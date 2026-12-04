// ============================================================================
// سامانه هوشمند کارشناس رسمی روابط کار، کارگری، تأمین اجتماعی و حوادث ناشی از کار
// Core Data Models, Temporal Legal KB, Statutory Wage Tables (1395-1405),
// Deterministic Calculation Engines (Wage, Radiation, Social Security),
// Workplace Accident Causation Matrix, PII Masking & Opinion Generator, SRS/TAD
// ============================================================================
export function faNum(value: unknown): string {
  const english = "0123456789٠١٢٣٤٥٦٧٨٩";
  const persian = "۰۱۲۳۴۵۶۷۸۹۰۱۲۳۴۵۶۷۸۹";
  let result = String(value ?? "");
  for (let i = 0; i < english.length; i++) {
    result = result.split(english[i]).join(persian[i]);
  }
  return result;
}

export function enNum(value: unknown): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  const english = "0123456789";
  let result = String(value ?? "");
  for (let i = 0; i < 10; i++) {
    result = result
      .split(persian[i])
      .join(english[i])
      .split(arabic[i])
      .join(english[i]);
  }
  return result;
}

/**
 * استخراج سال ۴ رقمی و ماه ۲ رقمی شمسی از رشته تاریخ (مثلاً ۱۴۰۵/۰۸/۱۵) یا تاریخ روز
 */
export function parseShamsiYearMonth(shamsiDateStr?: string): { year: string; month: string } {
  const normalized = enNum(shamsiDateStr || "").trim();
  const match = normalized.match(/(13\d{2}|14\d{2})[/\-.\s]+(\d{1,2})/);
  if (match) {
    const mNum = Math.min(12, Math.max(1, Number(match[2]) || 1));
    return {
      year: match[1],
      month: String(mNum).padStart(2, "0"),
    };
  }
  try {
    const parts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
      year: "numeric",
      month: "2-digit",
    }).formatToParts(new Date());
    const y = (parts.find((p) => p.type === "year")?.value || "1405").replace(/\D/g, "") || "1405";
    const mRaw = (parts.find((p) => p.type === "month")?.value || "09").replace(/\D/g, "");
    const m = String(Math.min(12, Math.max(1, Number(mRaw) || 9))).padStart(2, "0");
    return { year: y, month: m };
  } catch {
    return { year: "1405", month: "09" };
  }
}

/**
 * تولید شماره پرونده بر اساس فرمول:
 * (شماره پرونده از آغاز سال تا پایان سال + ماه + سال شمسی)
 * ساختار رقمی: YYYY + MM + SSS (مثلاً ۱۴۰۵۰۸۰۰۱، ۱۴۰۵۰۸۰۰۲، ۱۴۰۵۰۹۰۰۳)
 */
export function generateShamsiCaseCode(
  existingCases: Array<{ case_code?: string; referral_date?: string }>,
  shamsiDateStr?: string
): string {
  const { year, month } = parseShamsiYearMonth(shamsiDateStr);
  let maxSeqInYear = 0;
  let countInYear = 0;

  for (const c of existingCases) {
    const codeDigits = enNum(c.case_code || "").replace(/\D/g, "");
    const refParts = parseShamsiYearMonth(c.referral_date);
    if (codeDigits.startsWith(year) && codeDigits.length >= 7) {
      countInYear += 1;
      const seqPart = Number(codeDigits.slice(6)) || 0;
      if (seqPart > maxSeqInYear) {
        maxSeqInYear = seqPart;
      }
    } else if (refParts.year === year) {
      countInYear += 1;
    }
  }

  const nextSeq = Math.max(maxSeqInYear, countInYear) + 1;
  const seqStr = String(nextSeq).padStart(3, "0");
  return faNum(`${year}${month}${seqStr}`);
}

/**
 * تجزیه شماره پرونده جهت نمایش شفاف اجزای فرمول (سال شمسی | ماه | ردیف سالانه)
 */
export function formatCaseCodeBreakdown(caseCode: string): {
  year: string;
  month: string;
  seq: string;
  valid: boolean;
} {
  const digits = enNum(caseCode || "").replace(/\D/g, "");
  if (digits.length >= 7 && (digits.startsWith("13") || digits.startsWith("14"))) {
    return {
      year: faNum(digits.slice(0, 4)),
      month: faNum(digits.slice(4, 6)),
      seq: faNum(digits.slice(6)),
      valid: true,
    };
  }
  return {
    year: "۱۴۰۵",
    month: "۰۹",
    seq: faNum(digits || "۰۰۱"),
    valid: false,
  };
}

export type DocumentCategoryKey =
  | "employment_relation" // اسناد رابطه کاری
  | "financial"           // اسناد مالی
  | "insurance"           // اسناد بیمه‌ای
  | "judicial_labor"      // اسناد قضایی و اداره کار
  | "accident"            // اسناد حادثه
  | "safety_hse";         // اسناد ایمنی و حفاظت فنی

export interface LaborCaseDocument {
  id: string;
  category: DocumentCategoryKey;
  title: string;
  doc_date: string; // Jalali YYYY/MM/DD
  issuer: string;
  key_extracted_facts: string;
  stated_start_date?: string;
  stated_end_date?: string;
  stated_monthly_wage?: number; // Rials
  stated_job_title?: string;
  verified: boolean;
}

export interface DocumentDiscrepancy {
  id: string;
  severity: "critical" | "warning" | "info";
  type: "date_conflict" | "wage_conflict" | "job_title_conflict" | "missing_evidence" | "safety_conflict";
  title: string;
  description: string;
  doc_a_title: string;
  doc_b_title: string;
  legal_impact: string;
}

export interface YearlyClaimPeriod {
  year: number; // 1366..1405
  months_worked: number; // 1..12
  days_worked: number; // e.g., 365
  paid_base_monthly_rial: number; // مبلغ پایه پرداختی کارفرما در ماه (ریال)
  paid_housing_monthly_rial: number;
  paid_grocery_monthly_rial: number;
  paid_seniority_monthly_rial: number;
  paid_radiation_monthly_rial: number;
  overtime_hours_total: number; // مجموع ساعات اضافه‌کاری در آن سال (۴۰٪)
  night_shift_hours_total: number; // مجموع ساعات شب‌کاری (۳۵٪)
  shift_work_percent: 0 | 10 | 15 | 22.5; // درصد نوبت‌کاری
  unused_leave_days: number; // مانده مرخصی استفاده‌نشده سال (حداکثر ۹ روز ذخیره قانونی)
  paid_bonus_eidi_rial: number; // عیدی پرداختی کارفرما
  paid_severance_rial: number; // سنوات پرداختی کارفرما
  insurance_days_reported: number; // روزهای بیمه ردشده توسط کارفرما
  is_radiation_worker: boolean;
  radiation_group: "A" | "B" | "none"; // گروه الف (۵۰٪) یا گروه ب (۳۵٪)
  is_hard_hazardous_job: boolean; // مشاغل سخت و زیان‌آور (ضریب ۱.۵ و ۴٪ مستمری)
  // آیتم‌های تکمیلی موتور ۲۱گانه و محاسبات سه‌وجهی (قانونی / قراردادی-سازمانی / کارشناسی)
  friday_work_hours_total?: number; // ۱۱. ساعات جمعه‌کاری در سال (۴۰٪ فوق‌العاده ماده ۶۲)
  holiday_work_hours_total?: number; // ۱۲. ساعات تعطیل‌کاری رسمی در سال (۴۰٪/۱۴۰٪ ماده ۶۳)
  mission_days_total?: number; // ۱۳. روزهای مأموریت در سال (ماده ۴۶ قانون کار)
  hardship_allowance_monthly_rial?: number; // ۱۴. فوق‌العاده سختی کار و شرایط محیط کار استحقاقی در ماه
  supervision_allowance_monthly_rial?: number; // ۱۵. فوق‌العاده سرپرستی و مسئولیت استحقاقی در ماه
  specialized_attraction_monthly_rial?: number; // ۱۶. فوق‌العاده تخصصی، جذب و نگهداشت استحقاقی در ماه
  job_classification_diff_monthly_rial?: number; // ۱۷. مابه‌التفاوت گروه شغلی طرح طبقه‌بندی و ضریب ریالی صنعت در ماه
  paid_other_allowances_monthly_rial?: number; // مجموع فوق‌العاده‌های تخصصی/طرح پرداختی واقعی کارفرما در ماه
  delay_damages_percent?: number; // ۲۱. درصد خسارت تأخیر در موارد دارای رأی یا مبنای قانونی
  // فیلدهای ممیزی کارشناسی (کسر اضافه‌پرداخت‌ها، مساعده‌ها و تفکیک ادعاهای مستند از ادعاهای محل اختلاف)
  verified_employer_advances_and_overpayments_rial?: number; // مساعده، علی‌الحساب و پرداخت‌های مازاد مستند کارفرما در سال (ریال)
  overtime_evidence_status?: "documented_proven" | "disputed_conditional"; // وضعیت مدرک اضافه‌کاری/نوبت‌کاری: محرز با مدرک مثبته یا محل اختلاف (شق دوم)
  radiation_or_plan_evidence_status?: "documented_proven" | "disputed_conditional"; // وضعیت مدرک طرح/اشعه: محرز یا منوط به احراز قضایی (شق دوم)
}

export interface CaseJobClassificationAssessment {
  industry_code:
    | "oil_gas"
    | "petrochemical"
    | "steel"
    | "mahshahr_pipe"
    | "power_plant"
    | "drilling"
    | "mining"
    | "chemical"
    | "radiation_center"
    | "general_industrial";
  company_or_plan_name: string; // مثلاً شرکت لوله‌سازی ماهشهر / پتروشیمی بندرامام
  plan_approval_date: string;
  assigned_org_title: string; // عنوان شغلی درج‌شده در قرارداد/حکم
  actual_performed_title: string; // شغل واقعی انجام‌شده توسط کارگر در کارگاه
  assigned_job_group: number; // گروه شغلی اعمال‌شده توسط کارفرما (۱ تا ۲۰)
  entitled_job_group: number; // گروه شغلی استحقاقی بر اساس ارزیابی عوامل شغلی (۱ تا ۲۰)
  // امتیاز عوامل شغلی (ماده ۴۸ و ۴۹ قانون کار و دستورالعمل اداره کل روابط کار)
  score_education: number; // تحصیلات و دانش تخصصی (حداکثر ۲۰۰)
  score_experience: number; // تجربه و مهارت (حداکثر ۲۰۰)
  score_responsibility: number; // مسئولیت ایمنی، مالی و سرپرستی (حداکثر ۲۰۰)
  score_effort: number; // کوشش فکری و جسمی (حداکثر ۲۰۰)
  score_working_conditions: number; // شرایط نامساعد محیط کار و ریسک (حداکثر ۲۰۰)
  group_rial_coefficient: number; // ضریب ریالی گروه شغلی / ضریب صنعت
  environmental_allowance_percent: number; // درصد فوق‌العاده شرایط محیطی صنعت
  specialized_allowance_percent: number; // درصد فوق‌العاده تخصصی و جذب صنعت
  // پرونده تخصصی ۷بخشی حق پرتونگاری
  radiation_dossier?: {
    source_type: string; // نوع منبع پرتو (گاما، ایکس صنعتی، رادیوگرافی لوله، پزشکی)
    annual_dosimetry_msv: number; // میزان دز دریافتی سالانه (میلی‌سیورت)
    atomic_energy_confirm_no: string; // شماره تأییدیه واحد قانونی (سازمان انرژی اتمی)
    is_separated_from_base_pay: boolean; // تفکیک حق پرتونگاری از مزد پایه در فیش
  };
}

export type AccidentTypeKey =
  | "fall_from_height"
  | "electrocution"
  | "machinery_entanglement"
  | "crane_hoist"
  | "forklift_vehicle"
  | "confined_space"
  | "structural_collapse"
  | "chemical_radiation";

export interface AccidentFactorAnalysis {
  factor_code:
    | "employer_omission"
    | "hse_supervisor_fault"
    | "equipment_defect"
    | "lack_of_training"
    | "lack_of_supervision"
    | "ppe_failure"
    | "worker_negligence"
    | "environmental_concurrent";
  factor_title: string;
  attributed_party: "کارفرما" | "مسئول ایمنی / سرپرست کارگاه" | "پیمانکار / سازنده تجهیزات" | "کارگر حادثه‌دیده" | "عوامل محیطی / ثالث";
  // 3-Level Causation Model (تفکیک ۳ سطحی رابطه سببیت)
  level1_violation_exists: boolean; // ۱. آیا تخلف یا نقص فنی وجود داشته است؟
  level2_causally_linked: boolean;  // ۲. آیا این تخلف در زنجیره علیت وقوع حادثه مداخله مستقیم داشته است؟
  level3_impact_weight: number;     // ۳. وزن تأثیر فنی در نتیجه نهایی (۰ تا ۱۰۰)
  violated_legal_articles: string[]; // مواد قانون کار و آیین‌نامه حفاظت فنی نقض‌شده
  arguments_for: string;            // دلایل و قرائن له (موافق انتساب)
  arguments_against: string;        // دلایل و قرائن علیه (مخالف انتساب)
  suggested_share_percent: number;  // سهم پیشنهادی مستدل کارشناسی (درصد)
  causal_explanation: string;       // شرح فنی رابطه سببیت
}

export interface AccidentSceneReconstruction {
  accident_date: string;
  accident_time: string;
  accident_type: AccidentTypeKey;
  location_details: string;
  equipment_involved: string;
  environmental_conditions: string;
  fall_height_meters?: number;
  fall_trajectory?: string;
  machine_guard_status: "نداشت / باز شده بود" | "ناقص و غیراستاندارد" | "سالم و فعال";
  safety_training_documented: boolean;
  ppe_delivered_documented: boolean;
  ppe_used_by_worker: boolean;
  work_permit_issued: boolean;
  labor_inspector_summary: string;
  forensic_medical_summary: string;
  injury_outcome: "فوت" | "نقص عضو دائم / قطع عضو" | "شکستگی و ازکارافتادگی موقت" | "جراحت سطحی";
  disability_percentage?: number;
  factors: AccidentFactorAnalysis[];
}

export interface LaborAppraisalCase {
  id: string;
  case_code: string;
  archive_number: string;
  title: string;
  case_category: "wage_radiation_insurance" | "workplace_accident" | "comprehensive";
  status: "draft_analysis" | "awaiting_documents" | "ready_for_opinion" | "expert_approved";
  created_at: string;
  updated_at: string;
  // مشخصات کارگر (شاکی)
  worker_name: string;
  worker_national_id: string;
  worker_father_name: string;
  worker_phone: string;
  worker_job_title: string;
  worker_marital_status: "married" | "single";
  worker_children_count: number;
  // مشخصات کارفرما (خوانده)
  employer_name: string;
  employer_national_or_reg_id: string;
  employer_workshop_code: string;
  employer_address: string;
  // مشخصات مرجع رسیدگی و قرار کارشناسی
  referring_authority: string; // مثلاً هیأت حل اختلاف اداره کار شرق تهران / شعبه ۱۰۴ دادگاه کیفری ۲
  referral_number: string;
  referral_date: string;
  referral_subject: string; // موضوع قرار کارشناسی یا خواسته دادخواست کارگر
  claimed_start_date: string;
  claimed_end_date: string;
  termination_type: "dismissal" | "contract_expiry" | "resignation" | "retirement_disability" | "accident_termination";
  // اظهارات طرفین (لایه تفکیک‌شده از واقعیت‌های مستند)
  worker_statements: string;
  employer_statements: string;
  // مستندات و دوره‌های محاسباتی
  documents: LaborCaseDocument[];
  claim_periods: YearlyClaimPeriod[];
  accident_data?: AccidentSceneReconstruction;
  job_classification_data?: CaseJobClassificationAssessment;
  // مشخصات تکمیلی هیأت سه‌نفره، نظریه تکمیلی و پاسخ به اعتراض
  board_experts_names?: [string, string, string];
  supplementary_referral_question?: string;
  // تاییدیه کارشناس و بندهای تزریق‌شده توسط ایجنت هوشمند داخلی
  expert_approved_by?: string;
  expert_approved_at?: string;
  expert_license_number: string;
  agent_injected_clauses?: string[];
}

// ============================================================================
// 2. جداول مصوب شورای عالی کار (۴۰ سال مصوب: ۱۳۶۶ تا ۱۴۰۵) — ارقام به ریال (قابل ویرایش)
// ============================================================================

export interface StatutoryWageYearRow {
  year: number;
  daily_min_wage_rial: number;       // حداقل مزد روزانه (ریال)
  monthly_min_wage_30_rial: number;  // حداقل مزد ماهانه ۳۰ روزه (ریال)
  daily_base_seniority_rial: number; // پایه سنوات روزانه (ریال)
  monthly_housing_rial: number;      // حق مسکن ماهانه (ریال)
  monthly_grocery_rial: number;      // بن خواربار ماهانه (ریال)
  monthly_child_allowance_rial: number; // حق اولاد برای هر فرزند (۳ برابر مزد روزانه)
  monthly_marital_allowance_rial: number; // حق تأهل ماهانه (از ۱۴۰۳)
  radiation_point_coefficient_rial: number; // ضریب ریالی امتیاز حق اشعه و فوق‌العاده خاص پرتوکاری
  decree_reference: string;          // شماره و تاریخ بخشنامه شورای عالی کار
}

export const INITIAL_STATUTORY_WAGE_TABLES: StatutoryWageYearRow[] = [
  {
    year: 1366,
    daily_min_wage_rial: 760,
    monthly_min_wage_30_rial: 22800,
    daily_base_seniority_rial: 50,
    monthly_housing_rial: 10000,
    monthly_grocery_rial: 5000,
    monthly_child_allowance_rial: 2280,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 50,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۶۶)",
  },
  {
    year: 1367,
    daily_min_wage_rial: 830,
    monthly_min_wage_30_rial: 24900,
    daily_base_seniority_rial: 50,
    monthly_housing_rial: 10000,
    monthly_grocery_rial: 5000,
    monthly_child_allowance_rial: 2490,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 55,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۶۷)",
  },
  {
    year: 1368,
    daily_min_wage_rial: 830,
    monthly_min_wage_30_rial: 24900,
    daily_base_seniority_rial: 50,
    monthly_housing_rial: 10000,
    monthly_grocery_rial: 5000,
    monthly_child_allowance_rial: 2490,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 60,
    decree_reference: "مصوبه شورای عالی کار و تصویب قانون حفاظت در برابر اشعه (۱۳۶۸)",
  },
  {
    year: 1369,
    daily_min_wage_rial: 1000,
    monthly_min_wage_30_rial: 30000,
    daily_base_seniority_rial: 60,
    monthly_housing_rial: 10000,
    monthly_grocery_rial: 6000,
    monthly_child_allowance_rial: 3000,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 70,
    decree_reference: "مصوبه شورای عالی کار و تصویب قانون کار جدید (۱۳۶۹)",
  },
  {
    year: 1370,
    daily_min_wage_rial: 1677,
    monthly_min_wage_30_rial: 50310,
    daily_base_seniority_rial: 100,
    monthly_housing_rial: 20000,
    monthly_grocery_rial: 10000,
    monthly_child_allowance_rial: 5031,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 85,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۷۰)",
  },
  {
    year: 1371,
    daily_min_wage_rial: 2267,
    monthly_min_wage_30_rial: 68010,
    daily_base_seniority_rial: 120,
    monthly_housing_rial: 20000,
    monthly_grocery_rial: 12000,
    monthly_child_allowance_rial: 6801,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 100,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۷۱)",
  },
  {
    year: 1372,
    daily_min_wage_rial: 2994,
    monthly_min_wage_30_rial: 89820,
    daily_base_seniority_rial: 150,
    monthly_housing_rial: 20000,
    monthly_grocery_rial: 15000,
    monthly_child_allowance_rial: 8982,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 115,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۷۲)",
  },
  {
    year: 1373,
    daily_min_wage_rial: 3894,
    monthly_min_wage_30_rial: 116820,
    daily_base_seniority_rial: 180,
    monthly_housing_rial: 25000,
    monthly_grocery_rial: 18000,
    monthly_child_allowance_rial: 11682,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 130,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۷۳)",
  },
  {
    year: 1374,
    daily_min_wage_rial: 5333,
    monthly_min_wage_30_rial: 159990,
    daily_base_seniority_rial: 220,
    monthly_housing_rial: 30000,
    monthly_grocery_rial: 20000,
    monthly_child_allowance_rial: 15999,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 150,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۷۴)",
  },
  {
    year: 1375,
    daily_min_wage_rial: 6907,
    monthly_min_wage_30_rial: 207210,
    daily_base_seniority_rial: 250,
    monthly_housing_rial: 35000,
    monthly_grocery_rial: 25000,
    monthly_child_allowance_rial: 20721,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 170,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۷۵)",
  },
  {
    year: 1376,
    daily_min_wage_rial: 8482,
    monthly_min_wage_30_rial: 254460,
    daily_base_seniority_rial: 300,
    monthly_housing_rial: 35000,
    monthly_grocery_rial: 30000,
    monthly_child_allowance_rial: 25446,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 190,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۷۶)",
  },
  {
    year: 1377,
    daily_min_wage_rial: 10051,
    monthly_min_wage_30_rial: 301530,
    daily_base_seniority_rial: 350,
    monthly_housing_rial: 40000,
    monthly_grocery_rial: 35000,
    monthly_child_allowance_rial: 30153,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 210,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۷۷)",
  },
  {
    year: 1378,
    daily_min_wage_rial: 13879,
    monthly_min_wage_30_rial: 416370,
    daily_base_seniority_rial: 400,
    monthly_housing_rial: 45000,
    monthly_grocery_rial: 40000,
    monthly_child_allowance_rial: 41637,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 230,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۷۸)",
  },
  {
    year: 1379,
    daily_min_wage_rial: 15267,
    monthly_min_wage_30_rial: 458010,
    daily_base_seniority_rial: 450,
    monthly_housing_rial: 50000,
    monthly_grocery_rial: 50000,
    monthly_child_allowance_rial: 45801,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 255,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۷۹)",
  },
  {
    year: 1380,
    daily_min_wage_rial: 18930,
    monthly_min_wage_30_rial: 567900,
    daily_base_seniority_rial: 550,
    monthly_housing_rial: 50000,
    monthly_grocery_rial: 55000,
    monthly_child_allowance_rial: 56790,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 280,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۸۰)",
  },
  {
    year: 1381,
    daily_min_wage_rial: 22382,
    monthly_min_wage_30_rial: 671460,
    daily_base_seniority_rial: 650,
    monthly_housing_rial: 75000,
    monthly_grocery_rial: 65000,
    monthly_child_allowance_rial: 67146,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 310,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۸۱)",
  },
  {
    year: 1382,
    daily_min_wage_rial: 28446,
    monthly_min_wage_30_rial: 853380,
    daily_base_seniority_rial: 800,
    monthly_housing_rial: 100000,
    monthly_grocery_rial: 75000,
    monthly_child_allowance_rial: 85338,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 350,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۸۲)",
  },
  {
    year: 1383,
    daily_min_wage_rial: 35534,
    monthly_min_wage_30_rial: 1066020,
    daily_base_seniority_rial: 950,
    monthly_housing_rial: 100000,
    monthly_grocery_rial: 85000,
    monthly_child_allowance_rial: 106602,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 390,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۸۳)",
  },
  {
    year: 1384,
    daily_min_wage_rial: 40864,
    monthly_min_wage_30_rial: 1225920,
    daily_base_seniority_rial: 1100,
    monthly_housing_rial: 100000,
    monthly_grocery_rial: 100000,
    monthly_child_allowance_rial: 122592,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 430,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۸۴)",
  },
  {
    year: 1385,
    daily_min_wage_rial: 50000,
    monthly_min_wage_30_rial: 1500000,
    daily_base_seniority_rial: 1250,
    monthly_housing_rial: 100000,
    monthly_grocery_rial: 100000,
    monthly_child_allowance_rial: 150000,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 470,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۸۵)",
  },
  {
    year: 1386,
    daily_min_wage_rial: 61000,
    monthly_min_wage_30_rial: 1830000,
    daily_base_seniority_rial: 1250,
    monthly_housing_rial: 100000,
    monthly_grocery_rial: 100000,
    monthly_child_allowance_rial: 183000,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 500,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۸۶)",
  },
  {
    year: 1387,
    daily_min_wage_rial: 73200,
    monthly_min_wage_30_rial: 2196000,
    daily_base_seniority_rial: 1250,
    monthly_housing_rial: 100000,
    monthly_grocery_rial: 100000,
    monthly_child_allowance_rial: 219600,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 550,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۸۷)",
  },
  {
    year: 1388,
    daily_min_wage_rial: 87840,
    monthly_min_wage_30_rial: 2635200,
    daily_base_seniority_rial: 1250,
    monthly_housing_rial: 100000,
    monthly_grocery_rial: 100000,
    monthly_child_allowance_rial: 263520,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 600,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۸۸)",
  },
  {
    year: 1389,
    daily_min_wage_rial: 101000,
    monthly_min_wage_30_rial: 3030000,
    daily_base_seniority_rial: 2000,
    monthly_housing_rial: 100000,
    monthly_grocery_rial: 280000,
    monthly_child_allowance_rial: 303000,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 636,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۸۹)",
  },
  {
    year: 1390,
    daily_min_wage_rial: 110100,
    monthly_min_wage_30_rial: 3303000,
    daily_base_seniority_rial: 2000,
    monthly_housing_rial: 100000,
    monthly_grocery_rial: 280000,
    monthly_child_allowance_rial: 330300,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 700,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۹۰)",
  },
  {
    year: 1391,
    daily_min_wage_rial: 129900,
    monthly_min_wage_30_rial: 3897000,
    daily_base_seniority_rial: 2500,
    monthly_housing_rial: 100000,
    monthly_grocery_rial: 350000,
    monthly_child_allowance_rial: 389700,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 805,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۹۱)",
  },
  {
    year: 1392,
    daily_min_wage_rial: 162375,
    monthly_min_wage_30_rial: 4871250,
    daily_base_seniority_rial: 3000,
    monthly_housing_rial: 200000,
    monthly_grocery_rial: 500000,
    monthly_child_allowance_rial: 487125,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 1006,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۹۲)",
  },
  {
    year: 1393,
    daily_min_wage_rial: 202970,
    monthly_min_wage_30_rial: 6089100,
    daily_base_seniority_rial: 5000,
    monthly_housing_rial: 200000,
    monthly_grocery_rial: 800000,
    monthly_child_allowance_rial: 608910,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 1207,
    decree_reference: "مصوبه شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۹۳)",
  },
  {
    year: 1394,
    daily_min_wage_rial: 237475,
    monthly_min_wage_30_rial: 7124250,
    daily_base_seniority_rial: 10000,
    monthly_housing_rial: 400000,
    monthly_grocery_rial: 1100000,
    monthly_child_allowance_rial: 712425,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 1376,
    decree_reference: "مصوبه ۲۳/۱۲/۱۳۹۳ شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۹۴)",
  },
  {
    year: 1395,
    daily_min_wage_rial: 270722,
    monthly_min_wage_30_rial: 8121660,
    daily_base_seniority_rial: 10000,
    monthly_housing_rial: 400000,
    monthly_grocery_rial: 1100000,
    monthly_child_allowance_rial: 812166,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 1495,
    decree_reference: "مصوبه ۲۵/۱۲/۱۳۹۴ شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۹۵)",
  },
  {
    year: 1396,
    daily_min_wage_rial: 309977,
    monthly_min_wage_30_rial: 9299310,
    daily_base_seniority_rial: 17000,
    monthly_housing_rial: 400000,
    monthly_grocery_rial: 1100000,
    monthly_child_allowance_rial: 929931,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 1695,
    decree_reference: "مصوبه ۲۵/۱۲/۱۳۹۵ شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۹۶)",
  },
  {
    year: 1397,
    daily_min_wage_rial: 370423,
    monthly_min_wage_30_rial: 11112690,
    daily_base_seniority_rial: 17000,
    monthly_housing_rial: 400000,
    monthly_grocery_rial: 1500000,
    monthly_child_allowance_rial: 1111269,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 1898,
    decree_reference: "مصوبه ۱۶/۰۱/۱۳۹۷ شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۹۷)",
  },
  {
    year: 1398,
    daily_min_wage_rial: 505627,
    monthly_min_wage_30_rial: 15168810,
    daily_base_seniority_rial: 23333,
    monthly_housing_rial: 1000000,
    monthly_grocery_rial: 1900000,
    monthly_child_allowance_rial: 1516881,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 2120,
    decree_reference: "مصوبه ۲۷/۱۲/۱۳۹۷ شورای عالی کار (اجرا از ۰۱/۰۱/۱۳۹۸)",
  },
  {
    year: 1399,
    daily_min_wage_rial: 636809,
    monthly_min_wage_30_rial: 19104270,
    daily_base_seniority_rial: 58333,
    monthly_housing_rial: 3000000,
    monthly_grocery_rial: 4000000,
    monthly_child_allowance_rial: 1910427,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 2438,
    decree_reference: "مصوبه ۲۰/۰۱/۱۳۹۹ و اصلاحیه تیرماه ۱۳۹۹ شورای عالی کار",
  },
  {
    year: 1400,
    daily_min_wage_rial: 885165,
    monthly_min_wage_30_rial: 26554950,
    daily_base_seniority_rial: 46667,
    monthly_housing_rial: 4500000,
    monthly_grocery_rial: 6000000,
    monthly_child_allowance_rial: 2655495,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 3047,
    decree_reference: "مصوبه ۲۴/۱۲/۱۳۹۹ شورای عالی کار (اجرا از ۰۱/۰۱/۱۴۰۰)",
  },
  {
    year: 1401,
    daily_min_wage_rial: 1393250,
    monthly_min_wage_30_rial: 41797500,
    daily_base_seniority_rial: 70000,
    monthly_housing_rial: 6500000,
    monthly_grocery_rial: 8500000,
    monthly_child_allowance_rial: 4179750,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 3352,
    decree_reference: "مصوبه ۱۹/۱۲/۱۴۰۰ شورای عالی کار (اجرا از ۰۱/۰۱/۱۴۰۱)",
  },
  {
    year: 1402,
    daily_min_wage_rial: 1769428,
    monthly_min_wage_30_rial: 53082840,
    daily_base_seniority_rial: 70000,
    monthly_housing_rial: 9000000,
    monthly_grocery_rial: 11000000,
    monthly_child_allowance_rial: 5308284,
    monthly_marital_allowance_rial: 0,
    radiation_point_coefficient_rial: 4022,
    decree_reference: "مصوبه ۲۹/۱۲/۱۴۰۱ شورای عالی کار (اجرا از ۰۱/۰۱/۱۴۰۲)",
  },
  {
    year: 1403,
    daily_min_wage_rial: 2388728,
    monthly_min_wage_30_rial: 71661840,
    daily_base_seniority_rial: 70000,
    monthly_housing_rial: 9000000,
    monthly_grocery_rial: 14000000,
    monthly_child_allowance_rial: 7166184,
    monthly_marital_allowance_rial: 5000000,
    radiation_point_coefficient_rial: 4826,
    decree_reference: "مصوبه ۲۹/۱۲/۱۴۰۲ شورای عالی کار (اجرا از ۰۱/۰۱/۱۴۰۳)",
  },
  {
    year: 1404,
    daily_min_wage_rial: 3463656,
    monthly_min_wage_30_rial: 103909680,
    daily_base_seniority_rial: 94000,
    monthly_housing_rial: 9000000,
    monthly_grocery_rial: 22000000,
    monthly_child_allowance_rial: 10390968,
    monthly_marital_allowance_rial: 5000000,
    radiation_point_coefficient_rial: 5791,
    decree_reference: "مصوبه ۲۵/۱۲/۱۴۰۳ شورای عالی کار (اجرا از ۰۱/۰۱/۱۴۰۴)",
  },
  {
    year: 1405,
    daily_min_wage_rial: 4502750,
    monthly_min_wage_30_rial: 135082500,
    daily_base_seniority_rial: 120000,
    monthly_housing_rial: 12000000,
    monthly_grocery_rial: 28000000,
    monthly_child_allowance_rial: 13508250,
    monthly_marital_allowance_rial: 7500000,
    radiation_point_coefficient_rial: 6950,
    decree_reference: "مصوبه ۲۸/۱۲/۱۴۰۴ شورای عالی کار (اجرا از ۰۱/۰۱/۱۴۰۵)",
  },
];

// ============================================================================
// 3. بانک زمان‌مند قوانین، ۱۰ آیین‌نامه حفاظت فنی و آرای دیوان عدالت اداری
// ============================================================================

export type LegalDocType =
  | "labor_law"                  // ۱. قانون کار و آیین‌نامه‌های اجرایی
  | "safety_regulation"          // ۱۰. آیین‌نامه‌های حفاظت فنی و بهداشت کار
  | "radiation_law"              // ۸. قانون و آیین‌نامه حفاظت در برابر اشعه
  | "court_ruling"               // ۱۱. آرای هیأت عمومی و وحدت رویه دیوان عدالت اداری
  | "ministry_circular"          // ۲ و ۳. بخشنامه‌ها و مصوبات مزدی شورای عالی کار
  | "social_security_law"        // ۹. قانون و مقررات تأمین اجتماعی و بخشنامه‌های دستمزد
  | "hard_hazardous_regulation"  // آیین‌نامه مشاغل سخت و زیان‌آور
  | "tax_law"                    // قانون مالیات‌های مستقیم (مالیات حقوق و معافیت‌ها)
  | "labor_relations_directive"  // ۴، ۵، ۶ و ۷. دستورالعمل‌های اداره کل روابط کار، طرح طبقه‌بندی و ضرایب صنایع
  | "dispute_board_ruling";      // ۱۲ و ۱۳. آرای مراجع حل اختلاف کار، پیمان‌های دسته‌جمعی و مسئولیت مدنی

export type LegalValidityStatus = "valid" | "amended" | "repealed" | "partial_validity";

export interface TemporalLegalEntry {
  id: string;
  doc_type: LegalDocType;
  code_or_number: string;
  title: string;
  issuing_authority: string;
  approval_date_jalali: string;
  effective_from_year: number;
  effective_to_year: number | null; // null means currently in force
  validity_status: LegalValidityStatus;
  supersedes_reference?: string;
  key_articles_text: string;
  expert_usage_guide: string;
  tags: string[];
  // مشخصات استاندارد ۱۱گانه مصوبات و بخشنامه‌های مزدی و تخصصی
  covered_group?: string;         // گروه و جامعه مشمول
  calculation_formula?: string;   // فرمول محاسبه استاندارد
  database_bank_index?: number;   // شماره بانک اطلاعاتی از ۱۴ بانک تخصصی (۱ تا ۱۴)
}

export const INITIAL_LEGAL_KNOWLEDGE_BASE: TemporalLegalEntry[] = [
  // --- قانون کار ---
  {
    id: "law-art-34-37",
    doc_type: "labor_law",
    code_or_number: "مواد ۳۴، ۳۵، ۳۶، ۳۷ و ۴۱ قانون کار",
    title: "تعریف حق‌السعی، مزد ثابت، مزایای مستمر و حداقل دستمزد مصوب شورای عالی کار",
    issuing_authority: "مجلس شورای اسلامی / مجمع تشخیص مصلحت نظام",
    approval_date_jalali: "۱۳۶۹/۰۸/۲۹",
    effective_from_year: 1369,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۳۴: کلیه دریافت‌های قانونی که کارگر به اعتبار قرارداد کار اعم از مزد یا حقوق، کمک عائله‌مندی، هزینه مسکن، خواربار، ایاب و ذهاب، مزایای غیرنقدی، پاداش افزایش تولید، سود سالانه و نظایر اینها دریافت می‌نماید را حق‌السعی می‌گویند. ماده ۴۱: شورای عالی کار موظف است همه‌ساله میزان حداقل مزد کارگران را تعیین نماید و کارفرمایان مکلفند در ازای انجام کار در ساعات تعیین‌شده قانونی به هیچ کارگری کمتر از حداقل مزد مصوب جدید پرداخت ننمایند.",
    expert_usage_guide:
      "مبنای الزامی محاسبه مابه‌التفاوت حقوق پایه، پایه سنوات، بن کارگری و حق مسکن در تمامی سال‌ها. توافق بر دستمزد کمتر از حداقل مصوب شورای عالی کار به موجب ماده ۸ قانون کار باطل و بلااثر است.",
    tags: ["حقوق و دستمزد", "مابه‌التفاوت", "ماده ۳۴", "ماده ۴۱", "حق‌السعی"],
  },
  {
    id: "law-art-24",
    doc_type: "labor_law",
    code_or_number: "ماده ۲۴ قانون کار و مصوبه مجمع تشخیص",
    title: "حق سنوات پایان کار (مزایای پایان کار معادل یک ماه آخرین مزد به ازای هر سال سابقه)",
    issuing_authority: "مجلس شورای اسلامی",
    approval_date_jalali: "۱۳۶۹/۰۸/۲۹",
    effective_from_year: 1369,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۲۴: در صورت خاتمه قرارداد کار، کارمزدی یا موقت یا دائم، کارفرما مکلف است به کارگری که مطابق قرارداد، یک سال یا بیشتر، به کار اشتغال داشته است برای هر سال سابقه اعم از متوالی یا متناوب بر اساس آخرین حقوق مبلغی معادل یک ماه حقوق به عنوان مزایای پایان کار به وی پرداخت نماید.",
    expert_usage_guide:
      "مبنای محاسبه سنوات پایان کار (نسبت به کل ایام کارکرد بر مبنای آخرین مزد مبنای سنوات شامل مزد پایه، پایه سنوات، حق جذب و مزایای مستمر به تبع شغل).",
    tags: ["سنوات پایان کار", "ماده ۲۴", "مزایای مستمر"],
  },
  {
    id: "law-art-51-59",
    doc_type: "labor_law",
    code_or_number: "مواد ۵۱، ۵۲، ۵۶، ۵۸ و ۵۹ قانون کار",
    title: "ساعات کار قانونی (۴۴ و ۳۶ ساعت)، اضافه‌کاری (۴۰٪)، شب‌کاری (۳۵٪) و نوبت‌کاری (۱۰٪ تا ۲۲.۵٪)",
    issuing_authority: "مجلس شورای اسلامی",
    approval_date_jalali: "۱۳۶۹/۰۸/۲۹",
    effective_from_year: 1369,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۵۱: ساعت کار در این قانون مدت زمانی است که کارگر نیرو یا وقت خود را به منظور انجام کار در اختیار کارفرما قرار می‌دهد و به غیراز موارد مستثنی‌شده در این قانون نباید از ۸ ساعت در روز و ۴۴ ساعت در هفته تجاوز نماید. ماده ۵۲: در کارهای سخت و زیان‌آور و زیرزمینی ساعات کار نباید از ۶ ساعت در روز و ۳۶ ساعت در هفته تجاوز نماید. ماده ۵۹: فوق‌العاده اضافه‌کاری ۴۰٪ اضافه بر مزد هر ساعت کار عادی است. ماده ۵۸: برای هر ساعت کار در شب تنها به کارگران غیرنوبتی ۳۵٪ اضافه بر مزد ساعت کار عادی تعلق می‌گیرد.",
    expert_usage_guide:
      "فرمول نرخ هر ساعت اضافه‌کاری کارگران عادی: (مزد ثابت ماهانه ÷ ۲۲۰) × ۱.۴. برای کارگران مشاغل سخت و زیان‌آور یا پرتوکار: (مزد ثابت ماهانه ÷ ۱۹۲) × ۱.۴.",
    tags: ["اضافه‌کاری", "شب‌کاری", "نوبت‌کاری", "ماده ۵۹", "سخت و زیان‌آور"],
  },
  {
    id: "law-art-85-95",
    doc_type: "labor_law",
    code_or_number: "مواد ۸۵، ۹۱، ۹۳، ۹۴، ۹۵ و ۹۶ قانون کار",
    title: "تکالیف آمره حفاظت فنی، مسئولیت مستقیم کارفرما در حوادث ناشی از کار و تبصره‌های ماده ۹۵",
    issuing_authority: "مجلس شورای اسلامی",
    approval_date_jalali: "۱۳۶۹/۰۸/۲۹",
    effective_from_year: 1369,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۸۵: برای صیانت نیروی انسانی و منابع مادی کشور رعایت دستورالعمل‌هایی که از طریق شورای عالی حفاظت فنی و وزارت بهداشت تدوین می‌شود برای کلیه کارگاه‌ها، کارفرمایان، کارگران و کارآموزان الزامی است. ماده ۹۱: کارفرمایان مکلفند وسایل و امکانات لازم جهت تأمین حفاظت و سلامت کارگران را تهیه و در اختیار آنان قرار داده و چگونگی کاربرد وسایل فوق‌الذکر را به آنان بیاموزند و در خصوص رعایت مقررات حفاظتی نظارت نمایند. ماده ۹۵: مسئولیت اجرای مقررات و ضوابط فنی و بهداشت کار بر عهده کارفرما یا مسئولین واحدهای موضوع ذکرشده در ماده ۸۵ خواهد بود. هرگاه بر اثر عدم رعایت مقررات مذکور از سوی کارفرما یا مسئولین واحد، حادثه‌ای رخ دهد، شخص کارفرما یا مسئول مذکور از نظر کیفری و حقوقی و نیز مجازات‌های مندرج در این قانون مسئول است. تبصره ۱ ماده ۹۵: کارفرما مکلف است کلیه حوادث ناشی از کار را در دفتر ویژه‌ای ثبت و مراتب را سریعاً به صورت کتبی به اطلاع اداره کار و امور اجتماعی محل برساند. تبصره ۲ ماده ۹۵: چنانچه کارفرما وسایل و امکانات لازم حفاظت فنی را تهیه و در اختیار کارگر قرار داده باشد و کارگر با وجود آموزش‌های لازم و تذکرات قبلی بدون توجه به دستورالعمل‌ها از آنها استفاده ننماید کارفرما مسئولیتی نخواهد داشت.",
    expert_usage_guide:
      "رکن اصلی تعیین تقصیر در حوادث ناشی از کار. کارفرما دارای ۳ تکلیف همزمان است: ۱. تهیه و تحویل PPE و ایمن‌سازی محیط، ۲. آموزش مستند و عملی به کارگر، ۳. نظارت مستمر بر استفاده. صرف تحویل وسیله ایمنی بدون آموزش و نظارت، به موجب تبصره ۲ ماده ۹۵ رافع مسئولیت کارفرما نیست.",
    tags: ["حوادث ناشی از کار", "ماده ۸۵", "ماده ۹۱", "ماده ۹۵", "تقصیر کارفرما"],
  },
  {
    id: "law-art-148",
    doc_type: "labor_law",
    code_or_number: "ماده ۱۴۸ قانون کار و مواد ۳۰، ۳۶ و ۳۹ قانون تأمین اجتماعی",
    title: "تکلیف قانونی کارفرما به بیمه‌نمودن کارگران و مسئولیت پرداخت اصل و جرایم حق بیمه",
    issuing_authority: "مجلس شورای اسلامی",
    approval_date_jalali: "۱۳۶۹/۰۸/۲۹",
    effective_from_year: 1369,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۱۴۸ قانون کار: کارفرمایان کارگاه‌های مشمول این قانون مکلفند بر اساس قانون تأمین اجتماعی، نسبت به بیمه نمودن کارگران واحد خود اقدام نمایند. ماده ۳۶ قانون تأمین اجتماعی: کارفرما مسئول پرداخت حق بیمه سهم خود و بیمه‌شده به سازمان می‌باشد و تأخیر کارفرما در پرداخت حق بیمه یا عدم پرداخت آن رافع مسئولیت و تعهدات سازمان در مقابل بیمه‌شده نخواهد بود.",
    expert_usage_guide:
      "هرگونه کسری رد شدن روزهای بیمه یا رد شدن دستمزد کمتر از حقوق واقعی مشمول کسر حق بیمه، موجب محکومیت کارفرما به واریز مابه‌التفاوت حق بیمه به صندوق تأمین اجتماعی (۲۰٪ سهم کارفرما، ۳٪ بیمه بیکاری و ۷٪ سهم کارگر) می‌گردد.",
    tags: ["تأمین اجتماعی", "ماده ۱۴۸", "مابه‌التفاوت حق بیمه", "ماده ۳۶"],
  },
  // --- قانون حفاظت در برابر اشعه ---
  {
    id: "rad-law-1368",
    doc_type: "radiation_law",
    code_or_number: "ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و آیین‌نامه اجرایی ۱۳۶۹",
    title: "مزایای قانونی پرتوکاران (فوق‌العاده کار با اشعه تا ۵۰٪، کاهش ساعات کار، مرخصی ۱ ماهه اشعه و احتساب سابقه)",
    issuing_authority: "مجلس شورای اسلامی و هیأت وزیران",
    approval_date_jalali: "۱۳۶۸/۰۱/۲۰",
    effective_from_year: 1368,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۲۰ قانون حفاظت در برابر اشعه: به افرادی که به طور مستمر به کار با اشعه اشتغال دارند مزایای زیر بر اساس مقدار و شرایط بالقوه پرتودهی محیط کار به تشخیص واحد قانونی و طبق آیین‌نامه‌های مربوط تعلق می‌گیرد: ۱. کاهش ساعات کار هفتگی تا میزان ۲۵ درصد ساعات کار مقرر برای سایر کارکنان. ۲. افزایش میزان مرخصی استحقاقی سالانه تا یک ماه در سال برای مدت اشتغال به کار با اشعه (استفاده اجباری). ۳. افزایش مدت خدمت مورد قبول تا یک سال به ازای هر سه سال کار با اشعه. ۴. پرداخت تا پنجاه درصد (۵۰٪) حقوق و مزایا به عنوان فوق‌العاده کار با اشعه.",
    expert_usage_guide:
      "برای پرتوکاران گروه الف (پرتونگاری صنعتی، رادیوتراپی، پزشکی هسته‌ای، رادیولوژی پرتردد) ۵۰ درصد و گروه ب تا ۳۵ درصد حقوق و مزایای مستمر به عنوان فوق‌العاده کار با اشعه محاسبه می‌شود. این فوق‌العاده مستمر بوده و در پایه سنوات، اضافه‌کاری، سنوات پایان کار و حق بیمه مؤثر است.",
    tags: ["حق اشعه", "پرتونگاری", "ماده ۲۰ قانون اشعه", "مرخصی اشعه"],
  },
  // --- ۱۰ آیین‌نامه حفاظت فنی و بهداشت کار ---
  {
    id: "reg-1-construction",
    doc_type: "safety_regulation",
    code_or_number: "آیین‌نامه شماره ۱ — مصوب شورای عالی حفاظت فنی",
    title: "آیین‌نامه حفاظتی کارگاه‌های ساختمانی (مواد ۴، ۱۲، ۱۸، ۲۱، ۳۵ و ۱۰۴)",
    issuing_authority: "شورای عالی حفاظت فنی — وزارت تعاون، کار و رفاه اجتماعی",
    approval_date_jalali: "۱۳۸۱/۰۲/۲۸",
    effective_from_year: 1381,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۴: کارفرما مکلف است برای پیشگیری از سقوط افراد، پرتاب مصالح و ریزش دیواره‌ها، کلیه دهانه‌های باز، لبه‌های پرتگاه، چاله آسانسور، راه‌پله‌های فاقد نرده و اطراف سقف‌ها را با نرده‌های حفاظتی مقاوم (به ارتفاع حداقل ۹۰ سانتی‌متر و پاخور ۱۵ سانتی‌متر) یا تور ایمنی بپوشاند. ماده ۱۸: استفاده از داربست‌های فلزی بدون مهاربندی، تخته زیرپایی استاندارد با عرض کامل و نردبان ایمن ممنوع است.",
    expert_usage_guide:
      "مستند اصلی در پرونده‌های سقوط از ارتفاع در ساختمان، چاله آسانسور، داربست و ریزش گودبرداری.",
    tags: ["کارگاه ساختمانی", "سقوط از ارتفاع", "چاله آسانسور", "نرده حفاظتی"],
  },
  {
    id: "reg-2-height",
    doc_type: "safety_regulation",
    code_or_number: "آیین‌نامه شماره ۲ — مصوب ۱۳۹۰/۰۸/۰۹",
    title: "آیین‌نامه ایمنی کار در ارتفاع (مواد ۳، ۷، ۱۴، ۲۶، ۴۲ و ۷۸)",
    issuing_authority: "شورای عالی حفاظت فنی",
    approval_date_jalali: "۱۳۹۰/۰۸/۰۹",
    effective_from_year: 1390,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۳: کار در ارتفاع به هرگونه فعالیتی اطلاق می‌شود که در ارتفاع بیش از ۱.۲ متر نسبت به سطح مبنا انجام شده و احتمال سقوط فرد وجود داشته باشد. ماده ۱۴: کارفرما مکلف است پیش از شروع کار در ارتفاع، سیستم متوقف‌کننده سقوط (طناب عمر، کمربند ایمنی کامل هارنس دو قلابه و نقطه اتکای مستقل مقاوم) را مستقر و مجوز کار در ارتفاع صادر نماید.",
    expert_usage_guide:
      "در هر حادثه سقوط از ارتفاع بالای ۱۲۰ سانتی‌متر، فقدان طناب عمر (Lifeline) و هارنس کامل (Full Body Harness) تخلف مستقیم کارفرما و مسئول ایمنی محسوب می‌شود.",
    tags: ["کار در ارتفاع", "هارنس", "طناب عمر", "سقوط"],
  },
  {
    id: "reg-3-ppe",
    doc_type: "safety_regulation",
    code_or_number: "آیین‌نامه شماره ۳ — مصوب ۱۳۹۱/۰۴/۰۵",
    title: "آیین‌نامه وسایل حفاظت فردی (PPE) — مواد ۲، ۵، ۹، ۱۲ و ۱۸",
    issuing_authority: "شورای عالی حفاظت فنی",
    approval_date_jalali: "۱۳۹۱/۰۴/۰۵",
    effective_from_year: 1391,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۵: کارفرما مکلف است متناسب با نوع خطرات محیط کار، وسایل حفاظت فردی استاندارد (کلاه ایمنی، کفش ایمنی، عینک و شیلد، دستکش عایق، گوشی حفاظتی، ماسک تنفسی و لباس کار) را به صورت رایگان تهیه و با اخذ رسید کتبی تحویل کارگر نماید. ماده ۱۲: کارفرما موظف به آموزش عملی نحوه استفاده و نظارت مستمر بر کاربرد صحیح وسایل حفاظت فردی در حین کار است.",
    expert_usage_guide:
      "توجه کارشناسی: اگر حادثه‌ای رخ دهد که وسیله حفاظت فردی تأثیری در جلوگیری از آن نداشته (مثلاً نداشتن کلاه ایمنی در حادثه بریدگی دست با دستگاه پرس)، عدم استفاده از کلاه ایمنی «تخلف انضباطی بدون رابطه سببیت با حادثه» است و نباید به کارگر درصد تقصیر بابت آن داد.",
    tags: ["وسایل حفاظت فردی", "PPE", "رابطه سببیت", "رسید تحویل"],
  },
  {
    id: "reg-4-machinery",
    doc_type: "safety_regulation",
    code_or_number: "آیین‌نامه شماره ۴ — مصوب ۱۳۸۸/۰۶/۲۳",
    title: "آیین‌نامه ایمنی کار با ماشین‌آلات و حفاظ‌گذاری دستگاه‌ها (مواد ۶، ۱۱، ۱۹، ۳۲ و ۵۴)",
    issuing_authority: "شورای عالی حفاظت فنی",
    approval_date_jalali: "۱۳۸۸/۰۶/۲۳",
    effective_from_year: 1388,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۶: کلیه قسمت‌های متحرک، چرخ‌دنده‌ها، تسمه‌ها، غلتک‌ها و نقاط برش و پرس ماشین‌آلات باید دارای حفاظ ثابت، میکروسوئیچ قطع‌کن خودکار (Interlock) یا سنسور نوری (چشمی ایمنی) باشند به نحوی که ورود دست یا اعضای بدن اپراتور به منطقه خطر در حین کار غیرممکن باشد. ماده ۳۲: هرگونه تعمیر، روغن‌کاری یا رفع گیر کردن قطعات باید صرفاً پس از قطع کامل برق و قفل و برچسب‌گذاری (LOTO) انجام شود.",
    expert_usage_guide:
      "در حوادث قطع انگشتان یا دست در دستگاه پرس، تزریق پلاستیک، نوار نقاله و تراشکاری، نبود یا غیرفعال بودن سنسور چشمی و حفاظ فیزیکی، علت تامه یا اصلی حادثه به شمار می‌رود.",
    tags: ["ماشین‌آلات", "حفاظ‌گذاری", "دستگاه پرس", "میکروسوئیچ", "LOTO"],
  },
  {
    id: "reg-5-electrical",
    doc_type: "safety_regulation",
    code_or_number: "آیین‌نامه شماره ۵ — مصوب ۱۳۹۳/۰۵/۲۰",
    title: "آیین‌نامه ایمنی برق در کارگاه‌ها (مواد ۴، ۹، ۱۶، ۲۴ و ۴۱)",
    issuing_authority: "شورای عالی حفاظت فنی",
    approval_date_jalali: "۱۳۹۳/۰۵/۲۰",
    effective_from_year: 1393,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۹: کلیه تابلوهای برق، بدنه فلزی دستگاه‌ها و الکتروموتورها باید به سیستم اتصال زمین (ارتینگ استاندارد) و کلید محافظ جان (RCD/GFCI) مجهز باشند. ماده ۲۴: فعالیت در حریم شبکه‌های برق‌دار بدون قطع جریان، تست بی‌برقی، اتصال زمین موقت و صدور مجوز کار توسط مسئول برق مجاز ممنوع است.",
    expert_usage_guide:
      "مستند اصلی در پرونده‌های برق‌گرفتگی ناشی از نشت جریان بدنه دستگاه، نبود کلید محافظ جان (RCD) و برخورد با شبکه فشار ضعیف/متوسط.",
    tags: ["ایمنی برق", "برق‌گرفتگی", "اتصال زمین", "کلید محافظ جان"],
  },
  {
    id: "reg-6-crane-hoist",
    doc_type: "safety_regulation",
    code_or_number: "آیین‌نامه شماره ۶ — مصوب ۱۳۸۷/۱۱/۱۴",
    title: "آیین‌نامه ایمنی کار با تجهیزات بالابر، جرثقیل‌ها و لیفتراک (مواد ۵، ۱۴، ۲۲ و ۳۸)",
    issuing_authority: "شورای عالی حفاظت فنی",
    approval_date_jalali: "۱۳۸۷/۱۱/۱۴",
    effective_from_year: 1387,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۵: کلیه جرثقیل‌ها، بالابرهای کارگاهی و لیفتراک‌ها باید دارای گواهی تست و بازرسی فنی ادواری معتبر (Health Certificate)، ضامن شیطانک قلاب، میکروسوئیچ حد بالا و جدول ظرفیت بار مجاز باشند. ماده ۲۲: رانندگان لیفتراک و اپراتورهای جرثقیل باید دارای گواهینامه ویژه معتبر بوده و تردد یا توقف افراد در زیر بار معلق مطلقاً ممنوع است.",
    expert_usage_guide:
      "در حوادث سقوط بار از جرثقیل، پاره شدن سیم‌بکسل یا واژگونی/برخورد لیفتراک، وجود گواهی بازرسی فنی ادواری و ضامن قلاب بررسی می‌شود.",
    tags: ["جرثقیل", "بالابر", "لیفتراک", "گواهی بازرسی فنی"],
  },
  {
    id: "reg-7-confined-space",
    doc_type: "safety_regulation",
    code_or_number: "آیین‌نامه شماره ۷ — مصوب ۱۳۹۱/۰۷/۱۰",
    title: "آیین‌نامه ایمنی کار در فضاهای بسته (مخازن، منهول، چاه و سیلو) — مواد ۳، ۸، ۱۵ و ۲۷",
    issuing_authority: "شورای عالی حفاظت فنی",
    approval_date_jalali: "۱۳۹۱/۰۷/۱۰",
    effective_from_year: 1391,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۸: پیش از ورود هر فرد به فضای بسته، کارفرما مکلف به گازسنجی مستند (سنجش درصد اکسیژن، گازهای سمی سولفید هیدروژن و مونوکسید کربن و گازهای قابل اشتعال)، تهویه مکانیکی اجباری، صدور پرمیت ورود، استقرار نفر مراقب در بیرون دهانه و تجهیز کارگر به هارنس و سه‌پایه نجات است.",
    expert_usage_guide:
      "مستند قطعی در حوادث گازگرفتگی، خفگی و انفجار در داخل مخازن، چاه‌ها و تصفیه‌خانه‌ها.",
    tags: ["فضای بسته", "گازسنجی", "خفگی", "پرمیت کار"],
  },
  {
    id: "reg-8-hse-committee",
    doc_type: "safety_regulation",
    code_or_number: "آیین‌نامه شماره ۸ — مصوب ۱۳۹۴/۰۳/۱۱",
    title: "آیین‌نامه کمیته حفاظت فنی و بهداشت کار (مواد ۲، ۴ و ۱۱)",
    issuing_authority: "وزارت تعاون، کار و رفاه اجتماعی و وزارت بهداشت",
    approval_date_jalali: "۱۳۹۴/۰۳/۱۱",
    effective_from_year: 1394,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۲: در کلیه کارگاه‌های صنعتی، تولیدی و خدماتی دارای ۲۵ نفر کارگر و بیشتر (و کارگاه‌های پرخطر با کمتر از ۲۵ نفر به تشخیص بازرس کار)، کارفرما مکلف به تشکیل کمیته حفاظت فنی و بهداشت کار و بکارگیری مسئول ایمنی دارای تأییدیه صلاحیت است.",
    expert_usage_guide:
      "عدم تشکیل کمیته حفاظت فنی یا عدم استخدام مسئول ایمنی واجد صلاحیت در کارگاه‌های مشمول، دلیل مستقیم بر ترک فعل سازمانی کارفرماست.",
    tags: ["کمیته حفاظت فنی", "مسئول ایمنی", "ماده ۹۳ قانون کار"],
  },
  {
    id: "reg-9-safety-training",
    doc_type: "safety_regulation",
    code_or_number: "آیین‌نامه شماره ۹ — مصوب ۱۳۸۹/۰۹/۱۵",
    title: "آیین‌نامه آموزش ایمنی کارفرمایان، کارگران و کارآموزان (مواد ۳، ۶، ۱۰ و ۱۴)",
    issuing_authority: "شورای عالی حفاظت فنی",
    approval_date_jalali: "۱۳۸۹/۰۹/۱۵",
    effective_from_year: 1389,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۳: کارفرمایان مکلفند پیش از به کار گماردن کارگران جدیدالاستخدام یا تغییر شغل و دستگاه کار آنان، دوره‌های آموزش ایمنی عمومی و تخصصی شغل مربوط را از طریق مراجع ذی‌صلاح برگزار و گواهینامه و مستندات آموزشی را در پرونده پرسنلی درج نمایند.",
    expert_usage_guide:
      "ادعای شفاهی کارفرما مبنی بر «به کارگر تذکر داده بودیم» بدون ارائه گواهی آموزش ایمنی مستند و امضاشده مربوط به همان شغل و دستگاه، از نظر کارشناسی مسموع نیست.",
    tags: ["آموزش ایمنی", "ماده ۹۱ قانون کار", "گواهی آموزش"],
  },
  {
    id: "reg-10-industrial-safety",
    doc_type: "safety_regulation",
    code_or_number: "آیین‌نامه شماره ۱۰ — مصوب ۱۳۹۵/۰۲/۲۰",
    title: "آیین‌نامه ایمنی صنایع، ریخته‌گری، جوشکاری و پرتونگاری صنعتی (مواد ۵، ۱۳، ۲۸ و ۴۵)",
    issuing_authority: "شورای عالی حفاظت فنی و مرکز نظام ایمنی هسته‌ای",
    approval_date_jalali: "۱۳۹۵/۰۲/۲۰",
    effective_from_year: 1395,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۲۸: در کلیه کارگاه‌های پرتونگاری صنعتی و مراکز دارای چشمه پرتوزا یا دستگاه مولد اشعه ایکس، کارفرما مکلف به تأمین دزیمتر فردی (فیلم‌بج / TLD)، قرائت دوره‌ای دز دریافتی، پایش پزشکی ادواری پرتوکاران، حصارکشی ناحیه کنترل‌شده و پرداخت مزایای قانونی پرتوکاری است.",
    expert_usage_guide:
      "مستند مشترک در پرونده‌های حوادث صنعتی و مطالبات پرتوکاران صنعتی و بیمارستانی.",
    tags: ["ایمنی صنایع", "پرتونگاری صنعتی", "فیلم‌بج", "دزیمتر"],
  },
  // --- آرای هیأت عمومی دیوان عدالت اداری ---
  {
    id: "court-ruling-radiation-1467",
    doc_type: "court_ruling",
    code_or_number: "دادنامه شماره ۱۴۶۷ الی ۱۴۷۰ و آرای تکمیلی هیأت عمومی دیوان عدالت اداری",
    title: "الزام کارفرمایان بخش خصوصی و دولتی مشمول قانون کار به پرداخت حق اشعه تا ۵۰٪ حقوق و مزایا",
    issuing_authority: "هیأت عمومی دیوان عدالت اداری",
    approval_date_jalali: "۱۳۸۶/۱۲/۰۵",
    effective_from_year: 1386,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "به موجب حکم صریح ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ که قانونی عام و آمره برای کلیه پرتوکاران کشور اعم از مشمولان قانون کار و استخدام کشوری است، کارفرمایان مکلف به برقراری و پرداخت فوق‌العاده کار با اشعه تا ۵۰ درصد حقوق و مزایا و اعطای یک ماه مرخصی اشعه سالانه بر اساس تشخیص واحد قانونی (سازمان انرژی اتمی) می‌باشند و استنکاف کارفرما به بهانه عدم پیش‌بینی در طرح طبقه‌بندی مشاغل کارگاه فاقد وجاهت قانونی است.",
    expert_usage_guide:
      "مهم‌ترین مستند قضایی در لوایح کارگران پرتوکار برای رد دفاع کارفرما مبنی بر اینکه «فوق‌العاده اشعه در قرارداد یا طرح طبقه‌بندی پیش‌بینی نشده است».",
    tags: ["دیوان عدالت اداری", "حق اشعه", "پرتونگاری", "ماده ۲۰ قانون اشعه"],
  },
  {
    id: "court-ruling-continuous-benefits-325",
    doc_type: "court_ruling",
    code_or_number: "دادنامه وحدت رویه شماره ۳۲۵ و ۱۹۶۴ هیأت عمومی دیوان عدالت اداری",
    title: "شمول فوق‌العاده جذب، حق اشعه و مزایای مستمر به تبع شغل در محاسبه سنوات پایان کار و مرخصی",
    issuing_authority: "هیأت عمومی دیوان عدالت اداری",
    approval_date_jalali: "۱۳۹۷/۱۰/۱۸",
    effective_from_year: 1395,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "با توجه به ماده ۳۴ و ۳۶ قانون کار، کلیه مزایایی که به تبع شغل و برای ترمیم مزد به صورت مستمر ماهانه به کارگر پرداخت می‌شود (از قبیل پایه سنوات، فوق‌العاده جذب، فوق‌العاده کار با اشعه و فوق‌العاده سختی کار) جزء مزد ثابت و مبنای محاسبه حق سنوات پایان کار و بازخرید ایام مرخصی محسوب می‌گردد.",
    expert_usage_guide:
      "مبنای قانونی احتساب «آثار تبعی افزایش دستمزد، حق جذب و حق اشعه» در محاسبه سنوات پایان کار و مانده مرخصی.",
    tags: ["دیوان عدالت اداری", "مزایای مستمر", "سنوات", "آثار تبعی"],
  },
  {
    id: "court-ruling-insurance-art148",
    doc_type: "court_ruling",
    code_or_number: "دادنامه شماره ۲۴۳۷ هیأت عمومی دیوان عدالت اداری",
    title: "تکلیف سازمان تأمین اجتماعی به پذیرش و احتساب سوابق بیمه‌ای بر اساس آرای قطعی مراجع حل اختلاف کار",
    issuing_authority: "هیأت عمومی دیوان عدالت اداری",
    approval_date_jalali: "۱۴۰۰/۰۹/۰۲",
    effective_from_year: 1395,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "آرای قطعی صادره از هیأت‌های تشخیص و حل اختلاف اداره کار در خصوص احراز رابطه کارگری و کارفرمایی، مدت کارکرد و میزان دستمزد مشمول کسر حق بیمه (موضوع ماده ۱۴۸ قانون کار) برای سازمان تأمین اجتماعی لازم‌الاتباع بوده و سازمان مکلف است پس از وصول حق بیمه از کارفرما، سوابق بیمه‌ای کارگر را اصلاح و ثبت نماید.",
    expert_usage_guide:
      "مستند الزامی در بخش خواسته بیمه‌ای لایحه کارگر برای الزام کارفرما به واریز حق بیمه و الزام تأمین اجتماعی به ثبت سابقه.",
    tags: ["دیوان عدالت اداری", "ماده ۱۴۸", "تأمین اجتماعی", "احتساب سابقه"],
    covered_group: "کلیه کارگران مشمول قانون کار و بیمه اجباری تأمین اجتماعی",
    calculation_formula: "حق بیمه ۳۰٪ = ۲۳٪ سهم کارفرما (۲۰٪ پایه + ۳٪ بیکاری) + ۷٪ سهم کارگر",
    database_bank_index: 11,
  },
  // --- تکمیل ۱۴ بانک اطلاعاتی: طرح طبقه‌بندی مشاغل (ماده ۴۸ و ۴۹)، دستورالعمل‌های روابط کار، مالیات حقوق، مشاغل سخت و ماده ۶۰ تأمین اجتماعی ---
  {
    id: "law-art-48-49-classification",
    doc_type: "labor_relations_directive",
    code_or_number: "مواد ۴۸، ۴۹ و ۵۰ قانون کار و دستورالعمل اجرایی طرح طبقه‌بندی مشاغل (شماره ۳۶ و ۳۸)",
    title: "الزام کارگاه‌ها به اجرای طرح طبقه‌بندی مشاغل، ارزیابی امتیاز عوامل شغلی و مابه‌التفاوت گروه شغلی",
    issuing_authority: "مجلس شورای اسلامی / اداره کل روابط کار و جبران خدمت وزارت کار",
    approval_date_jalali: "۱۳۶۹/۰۸/۲۹",
    effective_from_year: 1369,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "به منظور جلوگیری از بهره‌کشی از کار دیگری و برقراری نظام عادلانه مزد (مزد مساوی در برابر کار هم‌ارزش در شرایط مساوی طبق ماده ۳۸)، کارفرمایان مشمول مکلف به تهیه و اجرای طرح طبقه‌بندی مشاغل بر اساس عوامل امتیازدهی (تحصیلات، تجربه، مهارت، مسئولیت، کوشش و شرایط محیط کار) در ۲۰ گروه شغلی می‌باشند. چنانچه کارگر عملاً وظایف شغلی بالاتر از گروه مندرج در حکم کارگزینی را انجام دهد، استحقاق دریافت مابه‌التفاوت مزد گروه شغلی واقعی و آثار تبعی آن را دارد.",
    expert_usage_guide:
      "مبنای قانونی تطبیق شغل واقعی با عنوان سازمانی در صنایع نفت، گاز، پتروشیمی، فولاد و لوله‌سازی ماهشهر و محاسبه مابه‌التفاوت گروه شغلی.",
    tags: ["طرح طبقه‌بندی مشاغل", "ماده ۴۹", "ماده ۳۸", "گروه شغلی", "ضریب ریالی"],
    covered_group: "کلیه کارگاه‌های مشمول طرح طبقه‌بندی مشاغل (بالای ۵۰ نفر و صنایع بزرگ نفت، گاز، پتروشیمی و فولاد)",
    calculation_formula: "مزد گروه = (امتیاز شغل × ضریب ریالی طرح/صنعت) + مزد پایه گروه؛ مابه‌التفاوت = مزد گروه واقعی − مزد گروه پرداختی",
    database_bank_index: 5,
  },
  {
    id: "law-hard-hazardous-art76",
    doc_type: "hard_hazardous_regulation",
    code_or_number: "تبصره ۲ ماده ۷۶ قانون تأمین اجتماعی و آیین‌نامه اجرایی مشاغل سخت و زیان‌آور",
    title: "احتساب هر سال سابقه کار در مشاغل سخت و زیان‌آور به میزان ۱.۵ سال و تکلیف ۴٪ حق بیمه مستمری کارفرما",
    issuing_authority: "مجلس شورای اسلامی / هیأت وزیران",
    approval_date_jalali: "۱۳۸۰/۰۷/۱۴",
    effective_from_year: 1380,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "افرادی که حداقل ۲۰ سال متوالی یا ۲۵ سال متناوب در کارهای سخت و زیان‌آور (مواجهه با عوامل فیزیکی، شیمیایی، مکانیکی و بیولوژیکی بیش از حد مجاز استاندارد مانند پرتونگاری، کوره فولاد، پتروشیمی، حفاری و معدن) اشتغال داشته باشند، هر سال سابقه آنان ۱.۵ سال محاسبه شده و کارفرما مکلف به پرداخت ۴٪ مستمری کارهای سخت و زیان‌آور علاوه بر حق بیمه عادی و رعایت سقف ۳۶ ساعت کار هفتگی (ماده ۵۲) است.",
    expert_usage_guide:
      "مبنای محاسبه ۴٪ حق بیمه مشاغل سخت و زیان‌آور بر عهده کارفرما و تقسیم مزد بر ۱۹۲ ساعت برای محاسبه نرخ اضافه‌کاری.",
    tags: ["مشاغل سخت و زیان‌آور", "ماده ۷۶ تأمین اجتماعی", "۴ درصد مستمری", "ماده ۵۲"],
    covered_group: "کارگران مشاغل سخت و زیان‌آور (پرتوکاران، صنایع فولاد، پتروشیمی، حفاری، معادن و...)",
    calculation_formula: "حق بیمه تکمیلی سخت و زیان‌آور = ۴٪ × جمع حقوق و مزایای مشمول بیمه دوره اشتغال؛ سابقه ارفاقی = ۱.۵ × سنوات",
    database_bank_index: 9,
  },
  {
    id: "law-tax-direct-art82-86",
    doc_type: "tax_law",
    code_or_number: "مواد ۸۲، ۸۳، ۸۴، ۸۵ و ۹۱ قانون مالیات‌های مستقیم و احکام بودجه سنواتی",
    title: "مقررات محاسبه مالیات بر درآمد حقوق و معافیت کامل حق سنوات، خسارت اخراج، عیدی (تا سقف) و مزایای رفاهی",
    issuing_authority: "مجلس شورای اسلامی / سازمان امور مالیاتی کشور",
    approval_date_jalali: "۱۳۹۴/۰۴/۳۱",
    effective_from_year: 1366,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "به موجب بند ۵ ماده ۹۱ قانون مالیات‌های مستقیم و آرای دیوان عدالت اداری، حقوق بازنشستگی، وظیفه، حق سنوات پایان خدمت، خسارت اخراج، بازخرید خدمت و مرخصی استحقاقی استفاده‌نشده در پایان کار از پرداخت مالیات بر درآمد حقوق معاف می‌باشند. مالیات حقوق صرفاً به مازاد سقف معافیت سالانه قانون بودجه تعلق می‌گیرد.",
    expert_usage_guide:
      "در محاسبات کارشناسی رسمی، کارفرما حق کسر مالیات از اصل حق سنوات پایان کار و بازخرید مرخصی را ندارد.",
    tags: ["قانون مالیات‌های مستقیم", "مالیات حقوق", "ماده ۹۱", "معافیت سنوات"],
    covered_group: "کلیه حقوق‌بگیران و کارگران مشمول قانون کار",
    calculation_formula: "مالیات ماهانه = (جمع درآمد مشمول مالیات پس از کسر معافیت‌های ماده ۹۱ − سقف معافیت بودجه سال) × نرخ پلکانی (۱۰٪ تا ۳۰٪)",
    database_bank_index: 1,
  },
  {
    id: "law-accident-art60-civil-liability",
    doc_type: "dispute_board_ruling",
    code_or_number: "ماده ۶۰ و ۶۶ قانون تأمین اجتماعی و مواد ۱، ۲ و ۱۲ قانون مسئولیت مدنی",
    title: "تعریف قانونی حادثه ناشی از کار، مسئولیت مدنی کارفرما و حق رجوع سازمان تأمین اجتماعی در صورت تقصیر کارفرما",
    issuing_authority: "مجلس شورای اسلامی",
    approval_date_jalali: "۱۳۵۴/۰۴/۰۳",
    effective_from_year: 1354,
    effective_to_year: null,
    validity_status: "valid",
    key_articles_text:
      "ماده ۶۰ قانون تأمین اجتماعی: حوادث ناشی از کار حوادثی است که در حین انجام وظیفه و به سبب آن برای بیمه‌شده اتفاق می‌افتد (شامل اوقات رفت و برگشت، مأموریت و نجات سایر بیمه‌شدگان). ماده ۶۶: در صورتی که ثابت شود وقوع حادثه مستند به تقصیر کارفرما یا عوامل اجرایی وی در عدم رعایت مقررات حفاظت فنی (مواد ۸۵، ۹۱ و ۹۵ قانون کار) بوده است، کارفرما علاوه بر مسئولیت کیفری و دیه طبق ماده ۱۲ قانون مسئولیت مدنی، مکلف به جبران خسارات وارده به سازمان تأمین اجتماعی به نسبت درصد تقصیر است.",
    expert_usage_guide:
      "مستند کلیدی در نظریات کارشناسی یک‌نفره و هیأت سه‌نفره حوادث ناشی از کار جهت احراز رابطه سببیت و تعیین درصد تقصیر عوامل.",
    tags: ["ماده ۶۰ تأمین اجتماعی", "ماده ۶۶", "قانون مسئولیت مدنی", "هیأت سه نفره", "حادثه ناشی از کار"],
    covered_group: "کلیه کارگران، پیمانکاران و کارفرمایان در پرونده‌های حوادث ناشی از کار",
    calculation_formula: "مسئولیت مالی و بیمه‌ای کارفرما = کل دیه/خسارت و مستمری ماده ۶۶ × درصد تقصیر احرازشده در ماتریس سببیت",
    database_bank_index: 12,
  },
];

// ============================================================================
// 4. موتور هوشمند کشف مغایرت مستندات پرونده (Discrepancy Detector Engine)
// ============================================================================

export function detectCaseDiscrepancies(
  laborCase: LaborAppraisalCase,
  wageTables: StatutoryWageYearRow[]
): DocumentDiscrepancy[] {
  const discrepancies: DocumentDiscrepancy[] = [];
  const docs = laborCase.documents;

  // 1. بررسی مغایرت تاریخ شروع کار میان قرارداد/حکم و سوابق بیمه
  const relationDocs = docs.filter((d) => d.category === "employment_relation" && d.stated_start_date);
  const insuranceDocs = docs.filter((d) => d.category === "insurance" && d.stated_start_date);
  if (relationDocs.length > 0 && insuranceDocs.length > 0) {
    const rDoc = relationDocs[0];
    const iDoc = insuranceDocs[0];
    if (rDoc.stated_start_date !== iDoc.stated_start_date) {
      discrepancies.push({
        id: "disc-date-1",
        severity: "critical",
        type: "date_conflict",
        title: "تعارض تاریخ شروع اشتغال در اسناد رابطه کاری با لیست بیمه تأمین اجتماعی",
        description: `در «${rDoc.title}» تاریخ شروع به کار «${rDoc.stated_start_date}» درج شده اما در «${iDoc.title}» تاریخ اولین لیست بیمه «${iDoc.stated_start_date}» ثبت گردیده است.`,
        doc_a_title: rDoc.title,
        doc_b_title: iDoc.title,
        legal_impact:
          "احراز کسری سابقه بیمه‌ای در ابتدای دوره اشتغال؛ کارفرما به موجب ماده ۱۴۸ قانون کار و ماده ۳۶ قانون تأمین اجتماعی مکلف به پرداخت حق بیمه ایام جاافتاده است.",
      });
    }
  }

  // 2. بررسی مغایرت دستمزد ابرازی در لیست بیمه با واریزی بانکی یا حداقل مصوب شورای عالی کار
  const finDocs = docs.filter((d) => d.category === "financial" && d.stated_monthly_wage);
  const insWageDocs = docs.filter((d) => d.category === "insurance" && d.stated_monthly_wage);
  if (finDocs.length > 0 && insWageDocs.length > 0) {
    const fDoc = finDocs[0];
    const iDoc = insWageDocs[0];
    if ((fDoc.stated_monthly_wage || 0) !== (iDoc.stated_monthly_wage || 0)) {
      discrepancies.push({
        id: "disc-wage-1",
        severity: "critical",
        type: "wage_conflict",
        title: "مغایرت مبلغ دستمزد در گردش بانکی / فیش حقوقی با دستمزد اظهارشده در لیست بیمه",
        description: `مبلغ دستمزد ماهانه در «${fDoc.title}» معادل ${(fDoc.stated_monthly_wage || 0).toLocaleString("fa-IR")} ریال است در حالی که در «${iDoc.title}» مبلغ ${(iDoc.stated_monthly_wage || 0).toLocaleString("fa-IR")} ریال به تأمین اجتماعی اعلام شده است.`,
        doc_a_title: fDoc.title,
        doc_b_title: iDoc.title,
        legal_impact:
          "اثبات کم‌اظهاری دستمزد مشمول کسر حق بیمه یا پرداخت کمتر از حداقل قانونی؛ ملاک محاسبه مطالبات و مابه‌التفاوت حق بیمه، دستمزد واقعی/قانونی است.",
      });
    }
  }

  // 3. بررسی پرداخت کمتر از حداقل دستمزد مصوب شورای عالی کار در دوره‌های ثبت‌شده
  for (const period of laborCase.claim_periods) {
    const tableRow = wageTables.find((t) => t.year === period.year);
    if (tableRow && period.paid_base_monthly_rial < tableRow.monthly_min_wage_30_rial) {
      discrepancies.push({
        id: `disc-minwage-${period.year}`,
        severity: "critical",
        type: "wage_conflict",
        title: `پرداخت حقوق پایه کمتر از حداقل مصوب شورای عالی کار در سال ${period.year}`,
        description: `در سال ${period.year} حداقل مزد ماهانه مصوب شورای عالی کار ${tableRow.monthly_min_wage_30_rial.toLocaleString("fa-IR")} ریال بوده اما کارفرما ماهانه ${period.paid_base_monthly_rial.toLocaleString("fa-IR")} ریال پرداخت نموده است.`,
        doc_a_title: `مصوبه شورای عالی کار سال ${period.year}`,
        doc_b_title: `فیش حقوقی / واریزی سال ${period.year}`,
        legal_impact:
          "تخلف از ماده ۴۱ و ماده ۸ قانون کار؛ کل مابه‌التفاوت حقوق پایه و آثار تبعی آن بر اضافه‌کاری، سنوات و حق بیمه به نفع کارگر محاسبه می‌شود.",
      });
    }
    if (period.is_radiation_worker && period.paid_radiation_monthly_rial === 0) {
      discrepancies.push({
        id: `disc-rad-${period.year}`,
        severity: "critical",
        type: "wage_conflict",
        title: `عدم پرداخت فوق‌العاده کار با اشعه در سال ${period.year} با وجود اشتغال در محیط پرتوزا`,
        description: `با وجود احراز اشتغال کارگر به عنوان پرتوکار (گروه ${period.radiation_group === "A" ? "الف - ۵۰٪" : "ب - ۳۵٪"}) در سال ${period.year}، مبلغ حق اشعه پرداختی در اسناد مالی صفر ریال ثبت شده است.`,
        doc_a_title: "سوابق دزیمتری / حکم پرتوکاری",
        doc_b_title: `اسناد مالی سال ${period.year}`,
        legal_impact:
          "مشمول بند ۴ ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و آرای وحدت رویه ۱۴۶۷ الی ۱۴۷۰ هیأت عمومی دیوان عدالت اداری.",
      });
    }
  }

  // 4. بررسی مغایرت اسناد ایمنی در پرونده‌های حادثه
  if (laborCase.accident_data) {
    const acc = laborCase.accident_data;
    const hasSafetyDoc = docs.some((d) => d.category === "safety_hse");
    if (!acc.safety_training_documented || !hasSafetyDoc) {
      discrepancies.push({
        id: "disc-safety-training",
        severity: "warning",
        type: "safety_conflict",
        title: "فقدان گواهینامه مستند آموزش ایمنی تخصصی شغل در پرونده حادثه",
        description:
          "در اظهارات کارفرما به ارائه تذکرات ایمنی اشاره شده، اما هیچ گواهی آموزش ایمنی معتبر و امضاشده‌ای مطابق آیین‌نامه آموزش ایمنی کارفرمایان و کارگران در مستندات پرونده وجود ندارد.",
        doc_a_title: "اظهارات کارفرما",
        doc_b_title: "پرونده اسناد ایمنی و HSE",
        legal_impact:
          "عدم تحقق شروط رافع مسئولیت تبصره ۲ ماده ۹۵ قانون کار؛ تکلیف آموزشی ماده ۹۱ قانون کار ایفا نشده است.",
      });
    }
  }

  return discrepancies.map((d) => ({
    ...d,
    title: faNum(d.title),
    description: faNum(d.description),
    doc_a_title: faNum(d.doc_a_title),
    doc_b_title: faNum(d.doc_b_title),
    legal_impact: faNum(d.legal_impact),
  }));
}

// ============================================================================
// 5. موتور محاسبات ریاضی مستقل و قطعی (Deterministic Calculation Engine)
// هیچ عددی توسط مدل زبانی تولید نمی‌شود؛ تمام ردیف‌ها با فرمول، ورودی و ماده قانونی تولید می‌شوند.
// ============================================================================

export interface MonthlyCalculationBreakdownRow {
  month_index: number; // 1..12
  month_name_persian: string; // فروردین .. اسفند
  worked_days: number;
  paid_monthly_total_rial: number; // حقوق پرداختی واقعی در این ماه
  legal_statutory_monthly_rial: number; // الف) استحقاقی قانونی پایه در این ماه
  contractual_plan_monthly_rial: number; // ب) استحقاقی طرح طبقه‌بندی و ضرایب صنعت در این ماه
  expert_monthly_diff_rial: number; // ج) مابه‌التفاوت کارشناسی این ماه
}

export interface YearlyCalculationBreakdownRow {
  year: number;
  months_worked: number;
  days_worked: number;
  // مقادیر قانونی ماهانه
  statutory_base_monthly_rial: number;
  statutory_seniority_monthly_rial: number;
  statutory_housing_monthly_rial: number;
  statutory_grocery_monthly_rial: number;
  statutory_child_monthly_rial: number;
  statutory_marital_monthly_rial: number;
  // ۱. مابه‌التفاوت حقوق پایه و مزایای رفاهی در کل سال
  base_wage_diff_annual_rial: number;
  seniority_diff_annual_rial: number;
  housing_diff_annual_rial: number;
  grocery_diff_annual_rial: number;
  child_marital_annual_rial: number;
  // ۲. حق اشعه و پرتونگاری
  radiation_percent: number;
  statutory_radiation_monthly_rial: number;
  radiation_diff_annual_rial: number;
  radiation_leave_payout_rial: number; // بازخرید/مطالبه مرخصی ۱ ماهه اشعه
  // ۳. اضافه‌کاری، شب‌کاری، نوبت‌کاری، جمعه‌کاری، تعطیل‌کاری و مأموریت
  hourly_normal_rate_rial: number;
  overtime_divisor_hours: 220 | 192; // ۱۹۲ ساعت برای پرتوکاران و مشاغل سخت و زیان‌آور
  overtime_total_rial: number;
  night_shift_total_rial: number;
  shift_work_total_rial: number;
  friday_holiday_mission_total_rial: number; // جمعه‌کاری + تعطیل‌کاری + مأموریت
  // ۳-ب. طرح طبقه‌بندی مشاغل، ضرایب صنایع بزرگ و فوق‌العاده‌های تخصصی (سختی کار، سرپرستی، جذب)
  specialized_industry_allowances_diff_annual_rial: number;
  // ۴. عیدی و پاداش، سنوات و مرخصی
  statutory_eidi_annual_rial: number;
  eidi_diff_annual_rial: number;
  statutory_severance_annual_rial: number; // سنوات سالانه بر مبنای مزد ثابت + پایه سنوات + حق اشعه مستمر + مابه‌التفاوت گروه شغلی
  severance_diff_annual_rial: number;
  unused_leave_payout_rial: number;
  // ۵. مابه‌التفاوت حق بیمه تأمین اجتماعی و مشاغل سخت و زیان‌آور
  missing_insurance_days: number;
  insurable_wage_diff_annual_rial: number;
  employer_insurance_share_23_percent_rial: number; // ۲۰٪ کارفرما + ۳٪ بیمه بیکاری
  worker_insurance_share_7_percent_rial: number;
  hard_hazardous_4_percent_rial: number; // ۴٪ مستمری مشاغل سخت و زیان‌آور
  // ۶. خروجی موتور سه‌وجهی (الف: قانونی، ب: قراردادی/سازمانی/طرح، ج: کارشناسی + آثار تبعی + مالیات و خسارت تأخیر)
  paid_total_annual_rial: number; // حقوق پرداختی واقعی سال
  statutory_legal_entitlement_annual_rial: number; // الف) استحقاقی صرفاً قانونی پایه
  contractual_org_entitlement_annual_rial: number; // ب) استحقاقی با طرح طبقه‌بندی و ضرایب صنعت
  consequential_wage_effects_annual_rial: number; // اثر تبعی مابه‌التفاوت گروه و اشعه بر عیدی، سنوات و اضافه‌کاری
  estimated_salary_tax_annual_rial: number; // برآورد مالیات حقوق قانونی (ماده ۸۴ و ۹۱)
  delay_damages_annual_rial: number; // خسارت تأخیر در موارد دارای رأی/مبنا
  // فیلدهای بی‌طرفی کارشناسی: تهاتر اضافه‌پرداخت کارفرما و تفکیک شق اول (مستند قطعی) از شق دوم (مشروط به احراز قضایی)
  employer_overpayment_and_advances_offset_rial: number; // مجموع اضافه‌پرداخت‌ها و مساعده‌های مستند کسرشده به نفع کارفرما
  scenario1_documented_proven_net_rial: number; // شق اول: مانده خالص صرفاً بر اساس مدارک مثبته قطعی و پس از کسر اضافه‌پرداخت کارفرما
  scenario2_conditional_disputed_net_rial: number; // شق دوم: مانده خالص در فرض احراز ادعاهای مورد اختلاف توسط مرجع رسیدگی
  employer_net_credit_or_surplus_rial: number; // بستانکاری / اضافه‌پرداخت خالص کارفرما در صورت تسویه بیش از استحقاق
  // جمع کل تراز خالص کارشناسی در این سال
  total_worker_net_claim_rial: number;
  // جمع کل تکلیف بیمه‌ای کارفرما به سازمان تأمین اجتماعی در این سال
  total_employer_insurance_obligation_rial: number;
  // ریز محاسبات ۱۲ ماه سال (فروردین تا اسفند)
  monthly_breakdown_rows: MonthlyCalculationBreakdownRow[];
  // فرمول و مستند قانونی
  formula_trace: string;
  legal_citation: string;
}

export interface DeterministicCalculationSummary {
  case_id: string;
  calculated_at: string;
  yearly_rows: YearlyCalculationBreakdownRow[];
  totals: {
    total_base_and_benefits_diff_rial: number;
    total_radiation_claim_rial: number;
    total_overtime_and_shifts_rial: number;
    total_friday_holiday_mission_rial: number;
    total_specialized_industry_allowances_rial: number;
    total_eidi_diff_rial: number;
    total_severance_diff_rial: number;
    total_leave_payout_rial: number;
    total_paid_actual_rial: number;
    total_statutory_legal_entitlement_rial: number;
    total_contractual_org_entitlement_rial: number;
    total_consequential_effects_rial: number;
    total_estimated_salary_tax_rial: number;
    total_delay_damages_rial: number;
    total_employer_overpayment_offset_rial: number; // کل اضافه‌پرداخت‌ها و مساعده‌های تهاترشده به نفع کارفرما
    total_employer_overpayment_and_advances_offset_rial: number;
    total_scenario1_documented_net_rial: number; // جمع شق اول (مستندات قطعی محرز)
    scenario1_documented_proven_net_toman: number;
    total_scenario2_conditional_net_rial: number; // جمع شق دوم (مشروط به احراز ادعاهای مورد اختلاف)
    scenario2_conditional_disputed_net_toman: number;
    total_employer_net_credit_rial: number; // جمع بستانکاری خالص کارفرما در صورت اضافه‌پرداخت کل
    grand_total_worker_claim_rial: number;
    grand_total_worker_claim_toman: number;
    grand_total_insurance_obligation_rial: number;
    total_missing_insurance_days: number;
    total_radiation_extra_service_months: number; // ماده ۲۰ بند ۳: هر ۳ سال ۱ سال سابقه اضافه
    total_hard_job_extra_service_months: number;  // ضریب ۱.۵ مشاغل سخت و زیان‌آور
  };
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

export function runDeterministicLaborCalculations(
  laborCase: LaborAppraisalCase,
  wageTables: StatutoryWageYearRow[]
): DeterministicCalculationSummary {
  const yearly_rows: YearlyCalculationBreakdownRow[] = [];

  let total_base_and_benefits_diff_rial = 0;
  let total_radiation_claim_rial = 0;
  let total_overtime_and_shifts_rial = 0;
  let total_friday_holiday_mission_rial = 0;
  let total_specialized_industry_allowances_rial = 0;
  let total_eidi_diff_rial = 0;
  let total_severance_diff_rial = 0;
  let total_leave_payout_rial = 0;
  let total_paid_actual_rial = 0;
  let total_statutory_legal_entitlement_rial = 0;
  let total_contractual_org_entitlement_rial = 0;
  let total_consequential_effects_rial = 0;
  let total_estimated_salary_tax_rial = 0;
  let total_delay_damages_rial = 0;
  let total_employer_overpayment_offset_rial = 0;
  let total_scenario1_documented_net_rial = 0;
  let total_scenario2_conditional_net_rial = 0;
  let total_employer_net_credit_rial = 0;
  let grand_total_worker_claim_rial = 0;
  let grand_total_insurance_obligation_rial = 0;
  let total_missing_insurance_days = 0;
  let radiation_months_acc = 0;
  let hard_job_months_acc = 0;

  const sortedPeriods = [...laborCase.claim_periods].sort((a, b) => a.year - b.year);
  const jobClass = laborCase.job_classification_data;

  for (const period of sortedPeriods) {
    const tbl =
      wageTables.find((w) => w.year === period.year) ||
      wageTables[wageTables.length - 1];

    const months = Math.max(0, Math.min(12, Number(period.months_worked) || 0));
    const days = Math.max(0, Math.min(366, Number(period.days_worked) || months * 30));

    const statutory_base_monthly_rial = tbl.monthly_min_wage_30_rial;
    const statutory_seniority_monthly_rial = tbl.daily_base_seniority_rial * 30;
    const statutory_housing_monthly_rial = tbl.monthly_housing_rial;
    const statutory_grocery_monthly_rial = tbl.monthly_grocery_rial;
    const statutory_child_monthly_rial =
      (Number(laborCase.worker_children_count) || 0) * tbl.monthly_child_allowance_rial;
    const statutory_marital_monthly_rial =
      laborCase.worker_marital_status === "married" ? tbl.monthly_marital_allowance_rial : 0;

    // ۱. مابه‌التفاوت حقوق پایه، سنوات، مسکن و بن
    const monthly_base_diff = Math.max(0, statutory_base_monthly_rial - (Number(period.paid_base_monthly_rial) || 0));
    const base_wage_diff_annual_rial = Math.round(monthly_base_diff * months);

    const monthly_seniority_diff = Math.max(
      0,
      statutory_seniority_monthly_rial - (Number(period.paid_seniority_monthly_rial) || 0)
    );
    const seniority_diff_annual_rial = Math.round(monthly_seniority_diff * months);

    const monthly_housing_diff = Math.max(
      0,
      statutory_housing_monthly_rial - (Number(period.paid_housing_monthly_rial) || 0)
    );
    const housing_diff_annual_rial = Math.round(monthly_housing_diff * months);

    const monthly_grocery_diff = Math.max(
      0,
      statutory_grocery_monthly_rial - (Number(period.paid_grocery_monthly_rial) || 0)
    );
    const grocery_diff_annual_rial = Math.round(monthly_grocery_diff * months);

    const child_marital_annual_rial = Math.round(
      (statutory_child_monthly_rial + statutory_marital_monthly_rial) * months
    );

    // ۱-ب. مابه‌التفاوت طرح طبقه‌بندی مشاغل (ماده ۴۸ و ۴۹) و فوق‌العاده‌های تخصصی صنایع بزرگ (آیتم‌های ۱۴ تا ۱۷)
    let derived_job_class_diff_monthly = Number(period.job_classification_diff_monthly_rial) || 0;
    if (derived_job_class_diff_monthly === 0 && jobClass) {
      const groupGap = Math.max(0, (jobClass.entitled_job_group || 1) - (jobClass.assigned_job_group || 1));
      if (groupGap > 0) {
        // هر گروه شغلی بالاتر در طرح‌های ۲۰ گروهی به طور استاندارد ۴.۵٪ مزد پایه + ضریب ریالی گروه اثر مزدی دارد
        derived_job_class_diff_monthly = Math.round(
          statutory_base_monthly_rial * (groupGap * 0.045) +
            groupGap * (Number(jobClass.group_rial_coefficient) || 0) * 30
        );
      }
    }
    const hardship_monthly =
      Number(period.hardship_allowance_monthly_rial) ||
      (jobClass && jobClass.environmental_allowance_percent > 0
        ? Math.round((statutory_base_monthly_rial * jobClass.environmental_allowance_percent) / 100)
        : 0);
    const supervision_monthly = Number(period.supervision_allowance_monthly_rial) || 0;
    const specialized_attraction_monthly =
      Number(period.specialized_attraction_monthly_rial) ||
      (jobClass && jobClass.specialized_allowance_percent > 0
        ? Math.round((statutory_base_monthly_rial * jobClass.specialized_allowance_percent) / 100)
        : 0);

    const total_specialized_entitled_monthly =
      derived_job_class_diff_monthly +
      hardship_monthly +
      supervision_monthly +
      specialized_attraction_monthly;
    const paid_other_allowances_monthly = Number(period.paid_other_allowances_monthly_rial) || 0;
    const monthly_specialized_diff = Math.max(
      0,
      total_specialized_entitled_monthly - paid_other_allowances_monthly
    );
    const specialized_industry_allowances_diff_annual_rial = Math.round(
      monthly_specialized_diff * months
    );

    // ۲. محاسبات تخصصی حق پرتونگاری و اشعه (ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸)
    const radiation_percent = period.is_radiation_worker
      ? period.radiation_group === "A"
        ? 50
        : 35
      : 0;

    // مبنای حق اشعه: مزد پایه قانونی + پایه سنوات + مابه‌التفاوت گروه شغلی طرح (یا مزد پرداختی هرکدام بیشتر باشد)
    const effective_base_for_radiation =
      Math.max(statutory_base_monthly_rial, Number(period.paid_base_monthly_rial) || 0) +
      statutory_seniority_monthly_rial +
      derived_job_class_diff_monthly;

    const statutory_radiation_monthly_rial =
      radiation_percent > 0
        ? Math.round((effective_base_for_radiation * radiation_percent) / 100)
        : 0;

    const monthly_radiation_diff = Math.max(
      0,
      statutory_radiation_monthly_rial - (Number(period.paid_radiation_monthly_rial) || 0)
    );
    const radiation_diff_annual_rial = Math.round(monthly_radiation_diff * months);

    // مرخصی اجباری ۱ ماهه پرتوکاران (بند ۲ ماده ۲۰ قانون حفاظت در برابر اشعه)
    const radiation_leave_payout_rial = period.is_radiation_worker
      ? Math.round(
          ((effective_base_for_radiation + statutory_radiation_monthly_rial) * months) / 12
        )
      : 0;

    if (period.is_radiation_worker) {
      radiation_months_acc += months;
    }
    if (period.is_hard_hazardous_job) {
      hard_job_months_acc += months;
    }

    // ۳. مزد ثابت مبنای اضافه‌کاری، شب‌کاری، نوبت‌کاری، جمعه‌کاری، تعطیل‌کاری و سنوات (با احتساب آثار تبعی حق اشعه مستمر و گروه شغلی)
    const fixed_job_wage_monthly =
      effective_base_for_radiation +
      statutory_radiation_monthly_rial +
      hardship_monthly +
      supervision_monthly;

    // مزد پایه صرفاً قانونی بدون آثار طرح و اشعه (جهت تفکیک دقیق آثار تبعی)
    const pure_legal_base_monthly = statutory_base_monthly_rial + statutory_seniority_monthly_rial;

    // طبق ماده ۵۲ قانون کار و بند ۱ ماده ۲۰ قانون اشعه، ساعات کار پرتوکاران و مشاغل سخت ۳۶ ساعت در هفته (۱۹۲ ساعت در ماه) است
    const overtime_divisor_hours: 220 | 192 =
      period.is_radiation_worker || period.is_hard_hazardous_job ? 192 : 220;

    const hourly_normal_rate_rial = Math.round(
      fixed_job_wage_monthly / overtime_divisor_hours
    );
    const pure_legal_hourly_rate = Math.round(pure_legal_base_monthly / 220);

    const overtime_hours = Number(period.overtime_hours_total) || 0;
    const night_hours = Number(period.night_shift_hours_total) || 0;
    const shift_pct = Number(period.shift_work_percent) || 0;

    const overtime_total_rial = Math.round(overtime_hours * hourly_normal_rate_rial * 1.4);
    const night_shift_total_rial = Math.round(night_hours * hourly_normal_rate_rial * 0.35);
    const shift_work_total_rial = Math.round(
      fixed_job_wage_monthly * (shift_pct / 100) * months
    );

    // جمعه‌کاری (۴۰٪ ماده ۶۲)، تعطیل‌کاری (۱۴۰٪ ماده ۶۳) و فوق‌العاده مأموریت (ماده ۴۶: حداقل مزد روزانه به ازای هر روز)
    const friday_hours = Number(period.friday_work_hours_total) || 0;
    const holiday_hours = Number(period.holiday_work_hours_total) || 0;
    const mission_days = Number(period.mission_days_total) || 0;
    const daily_fixed_wage = Math.round(fixed_job_wage_monthly / 30);

    const friday_work_rial = Math.round(friday_hours * hourly_normal_rate_rial * 0.4);
    const holiday_work_rial = Math.round(holiday_hours * hourly_normal_rate_rial * 1.4);
    const mission_allowance_rial = Math.round(mission_days * daily_fixed_wage);
    const friday_holiday_mission_total_rial =
      friday_work_rial + holiday_work_rial + mission_allowance_rial;

    // ۴. عیدی و پاداش سالانه (مصوبه مجلس ۱۳۷۰: ۲ برابر آخرین مزد پایه به شرط عدم تجاوز از ۳ برابر حداقل مزد، به نسبت ایام کارکرد)
    const full_year_eidi = Math.min(
      effective_base_for_radiation * 2,
      statutory_base_monthly_rial * 3
    );
    const statutory_eidi_annual_rial = Math.round((full_year_eidi * days) / 365);
    const eidi_diff_annual_rial = Math.max(
      0,
      statutory_eidi_annual_rial - (Number(period.paid_bonus_eidi_rial) || 0)
    );

    // ۵. سنوات پایان کار سالانه (ماده ۲۴ قانون کار و رأی وحدت رویه ۳۲۵ دیوان عدالت: بر مبنای مزد ثابت شامل پایه سنوات، گروه شغلی و حق اشعه مستمر)
    const statutory_severance_annual_rial = Math.round(
      (fixed_job_wage_monthly * days) / 365
    );
    const severance_diff_annual_rial = Math.max(
      0,
      statutory_severance_annual_rial - (Number(period.paid_severance_rial) || 0)
    );

    // ۶. بازخرید مرخصی استحقاقی ذخیره‌شده (ماده ۶۶ و ۷۱ قانون کار)
    const unused_leave_payout_rial = Math.round(
      Math.min(9, Math.max(0, Number(period.unused_leave_days) || 0)) * daily_fixed_wage
    );

    // محاسبه آثار مزدی و تبعی (Consequential Effects): مابه‌التفاوت ناشی از اعمال گروه شغلی، ضرایب صنعت و حق اشعه بر سنوات، عیدی، اضافه‌کاری، نوبت‌کاری و مرخصی
    const pure_legal_severance = Math.round((pure_legal_base_monthly * days) / 365);
    const pure_legal_overtime = Math.round(overtime_hours * pure_legal_hourly_rate * 1.4);
    const pure_legal_shift = Math.round(pure_legal_base_monthly * (shift_pct / 100) * months);
    const consequential_wage_effects_annual_rial = Math.max(
      0,
      (statutory_severance_annual_rial - pure_legal_severance) +
        (overtime_total_rial - pure_legal_overtime) +
        (shift_work_total_rial - pure_legal_shift)
    );

    // ۷. محاسبات تأمین اجتماعی (ماده ۱۴۸ قانون کار و مواد ۳۰ و ۳۹ قانون تأمین اجتماعی)
    const missing_insurance_days = Math.max(
      0,
      days - (Number(period.insurance_days_reported) || 0)
    );
    const missing_days_insurable_wage = Math.round(
      missing_insurance_days *
        ((fixed_job_wage_monthly + statutory_housing_monthly_rial + statutory_grocery_monthly_rial) /
          30)
    );
    const insurable_wage_diff_annual_rial =
      base_wage_diff_annual_rial +
      seniority_diff_annual_rial +
      housing_diff_annual_rial +
      grocery_diff_annual_rial +
      radiation_diff_annual_rial +
      specialized_industry_allowances_diff_annual_rial +
      overtime_total_rial +
      night_shift_total_rial +
      shift_work_total_rial +
      friday_holiday_mission_total_rial +
      missing_days_insurable_wage;

    const employer_insurance_share_23_percent_rial = Math.round(
      insurable_wage_diff_annual_rial * 0.23
    );
    const worker_insurance_share_7_percent_rial = Math.round(
      insurable_wage_diff_annual_rial * 0.07
    );
    const hard_hazardous_4_percent_rial =
      period.is_hard_hazardous_job || period.is_radiation_worker
        ? Math.round(fixed_job_wage_monthly * months * 0.04)
        : 0;

    // ۸. خسارت تأخیر (آیتم ۲۱ — در صورت تعیین درصد قانونی یا رأی مرجع صالح)
    const subtotal_before_delay =
      base_wage_diff_annual_rial +
      seniority_diff_annual_rial +
      housing_diff_annual_rial +
      grocery_diff_annual_rial +
      child_marital_annual_rial +
      radiation_diff_annual_rial +
      radiation_leave_payout_rial +
      specialized_industry_allowances_diff_annual_rial +
      overtime_total_rial +
      night_shift_total_rial +
      shift_work_total_rial +
      friday_holiday_mission_total_rial +
      eidi_diff_annual_rial +
      severance_diff_annual_rial +
      unused_leave_payout_rial;

    const delay_pct = Math.max(0, Number(period.delay_damages_percent) || 0);
    const delay_damages_annual_rial =
      delay_pct > 0 ? Math.round((subtotal_before_delay * delay_pct) / 100) : 0;

    // ۸-ب. محاسبه اضافه‌پرداخت‌ها و مساعده‌های مستند کارفرما جهت تهاتر عادلانه
    const base_surplus_annual =
      Math.max(0, (Number(period.paid_base_monthly_rial) || 0) - statutory_base_monthly_rial) * months;
    const housing_surplus_annual =
      Math.max(0, (Number(period.paid_housing_monthly_rial) || 0) - statutory_housing_monthly_rial) * months;
    const grocery_surplus_annual =
      Math.max(0, (Number(period.paid_grocery_monthly_rial) || 0) - statutory_grocery_monthly_rial) * months;
    const seniority_surplus_annual =
      Math.max(0, (Number(period.paid_seniority_monthly_rial) || 0) - statutory_seniority_monthly_rial) * months;
    const eidi_surplus_annual = Math.max(
      0,
      (Number(period.paid_bonus_eidi_rial) || 0) - statutory_eidi_annual_rial
    );
    const severance_surplus_annual = Math.max(
      0,
      (Number(period.paid_severance_rial) || 0) - statutory_severance_annual_rial
    );
    const explicit_advances_annual = Math.max(
      0,
      Number(period.verified_employer_advances_and_overpayments_rial) || 0
    );

    const employer_overpayment_and_advances_offset_rial = Math.round(
      base_surplus_annual +
        housing_surplus_annual +
        grocery_surplus_annual +
        seniority_surplus_annual +
        eidi_surplus_annual +
        severance_surplus_annual +
        explicit_advances_annual
    );

    // تفکیک شق اول (مستندات قطعی محرز) و شق دوم (مشروط به احراز ادعاهای محل اختلاف توسط قاضی/هیأت)
    const hasAttendanceOrFinancialDoc = laborCase.documents.some(
      (d) => d.verified && (d.category === "financial" || d.category === "employment_relation")
    );
    const overtimeIsDisputed =
      period.overtime_evidence_status === "disputed_conditional" ||
      (!period.overtime_evidence_status && !hasAttendanceOrFinancialDoc && overtime_hours > 0);
    const planOrRadIsDisputed =
      period.radiation_or_plan_evidence_status === "disputed_conditional";

    const conditional_overtime_and_ancillary = overtimeIsDisputed
      ? overtime_total_rial + night_shift_total_rial + friday_holiday_mission_total_rial
      : 0;
    const conditional_plan_and_rad = planOrRadIsDisputed
      ? radiation_diff_annual_rial +
        radiation_leave_payout_rial +
        specialized_industry_allowances_diff_annual_rial
      : 0;

    const raw_full_claim = subtotal_before_delay + delay_damages_annual_rial;
    const scenario2_conditional_disputed_net_rial = Math.max(
      0,
      raw_full_claim - explicit_advances_annual
    );
    const raw_scenario1 =
      raw_full_claim -
      conditional_overtime_and_ancillary -
      conditional_plan_and_rad -
      employer_overpayment_and_advances_offset_rial;

    const scenario1_documented_proven_net_rial = Math.max(0, raw_scenario1);
    const employer_net_credit_or_surplus_rial =
      raw_scenario1 < 0 ? Math.abs(raw_scenario1) : 0;

    // تراز خالص کارشناسی سال (پس از کسر مساعده‌ها و اضافه‌پرداخت‌های مستند کارفرما)
    const total_worker_net_claim_rial = Math.max(
      0,
      raw_full_claim - employer_overpayment_and_advances_offset_rial
    );

    // ۹. برآورد مالیات حقوق (مواد ۸۴، ۸۵ و ۹۱ قانون مالیات‌های مستقیم: سنوات، مرخصی پایان کار و یک دوازدهم عیدی معاف؛ مازاد سقف معافیت ۱۰٪)
    const tax_exempt_ceiling_monthly = statutory_base_monthly_rial * 1.4;
    const taxable_monthly_wage =
      fixed_job_wage_monthly +
      statutory_housing_monthly_rial +
      statutory_grocery_monthly_rial +
      Math.round((overtime_total_rial + shift_work_total_rial) / Math.max(1, months));
    const estimated_salary_tax_annual_rial =
      taxable_monthly_wage > tax_exempt_ceiling_monthly
        ? Math.round((taxable_monthly_wage - tax_exempt_ceiling_monthly) * 0.1 * months)
        : 0;

    // ۱۰. ارقام سه‌وجهی سالانه (پرداختی واقعی | استحقاقی قانونی پایه | استحقاقی قراردادی و طرح طبقه‌بندی)
    const paid_monthly_sum =
      (Number(period.paid_base_monthly_rial) || 0) +
      (Number(period.paid_seniority_monthly_rial) || 0) +
      (Number(period.paid_housing_monthly_rial) || 0) +
      (Number(period.paid_grocery_monthly_rial) || 0) +
      (Number(period.paid_radiation_monthly_rial) || 0) +
      paid_other_allowances_monthly;

    const paid_total_annual_rial =
      Math.round(paid_monthly_sum * months) +
      (Number(period.paid_bonus_eidi_rial) || 0) +
      (Number(period.paid_severance_rial) || 0);

    const legal_monthly_sum =
      statutory_base_monthly_rial +
      statutory_seniority_monthly_rial +
      statutory_housing_monthly_rial +
      statutory_grocery_monthly_rial +
      statutory_child_monthly_rial +
      statutory_marital_monthly_rial;

    const statutory_legal_entitlement_annual_rial =
      Math.round(legal_monthly_sum * months) +
      pure_legal_overtime +
      pure_legal_shift +
      pure_legal_severance +
      Math.round((statutory_base_monthly_rial * 2 * days) / 365);

    const contractual_org_entitlement_annual_rial =
      paid_total_annual_rial + total_worker_net_claim_rial;

    // ۱۱. ساخت جدول ریز ۱۲ ماه سال (فروردین تا اسفند) برای موتور محاسبات ماهانه
    const monthly_breakdown_rows: MonthlyCalculationBreakdownRow[] = [];
    const ancillary_monthly_share = Math.round(
      (overtime_total_rial +
        night_shift_total_rial +
        shift_work_total_rial +
        friday_holiday_mission_total_rial) /
        Math.max(1, months)
    );
    const contractual_monthly_full =
      legal_monthly_sum +
      statutory_radiation_monthly_rial +
      total_specialized_entitled_monthly +
      ancillary_monthly_share;

    for (let mIdx = 1; mIdx <= months; mIdx++) {
      const mDays = mIdx <= 6 ? 31 : mIdx <= 11 ? 30 : 29;
      monthly_breakdown_rows.push({
        month_index: mIdx,
        month_name_persian: PERSIAN_MONTH_NAMES[mIdx - 1] || `ماه ${mIdx}`,
        worked_days: mDays,
        paid_monthly_total_rial: paid_monthly_sum,
        legal_statutory_monthly_rial: legal_monthly_sum,
        contractual_plan_monthly_rial: contractual_monthly_full,
        expert_monthly_diff_rial: Math.max(0, contractual_monthly_full - paid_monthly_sum),
      });
    }

    const total_employer_insurance_obligation_rial =
      employer_insurance_share_23_percent_rial +
      worker_insurance_share_7_percent_rial +
      hard_hazardous_4_percent_rial;

    const formula_trace = faNum(
      [
        `مزد پایه ماهانه مصوب ${period.year}: ${statutory_base_monthly_rial.toLocaleString("fa-IR")} ریال`,
        specialized_industry_allowances_diff_annual_rial > 0
          ? `مابه‌التفاوت طرح طبقه‌بندی و ضرایب صنعت: ${specialized_industry_allowances_diff_annual_rial.toLocaleString("fa-IR")} ریال`
          : "",
        radiation_percent > 0
          ? `حق اشعه (${radiation_percent}٪ مزد و سنوات): (${effective_base_for_radiation.toLocaleString("fa-IR")} × ${radiation_percent}٪) × ${months} ماه = ${radiation_diff_annual_rial.toLocaleString("fa-IR")} ریال`
          : "فاقد حق اشعه",
        `نرخ ساعت عادی (مبنای ${overtime_divisor_hours} ساعت): ${hourly_normal_rate_rial.toLocaleString("fa-IR")} ریال | اضافه‌کاری (${period.overtime_hours_total} ساعت × ۱.۴): ${overtime_total_rial.toLocaleString("fa-IR")} ریال`,
        friday_holiday_mission_total_rial > 0
          ? `جمعه‌کاری، تعطیل‌کاری و مأموریت: ${friday_holiday_mission_total_rial.toLocaleString("fa-IR")} ریال`
          : "",
        `سنوات سالانه (بر مبنای مزد ثابت و مستمر ${fixed_job_wage_monthly.toLocaleString("fa-IR")} ریال × ${days}/۳۶۵): ${severance_diff_annual_rial.toLocaleString("fa-IR")} ریال`,
      ]
        .filter(Boolean)
        .join(" | ")
    );

    const legal_citation = faNum(
      [
        tbl.decree_reference,
        "مواد ۲۴، ۳۴، ۳۶، ۳۸، ۴۱، ۴۶، ۴۸، ۴۹، ۵۱، ۵۲، ۵۸، ۵۹، ۶۲، ۶۳، ۶۶ و ۱۴۸ قانون کار",
        period.is_radiation_worker
          ? "بندهای ۱ تا ۴ ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و دادنامه‌های ۱۴۶۷ و ۳۲۵ هیأت عمومی دیوان عدالت اداری"
          : "",
      ]
        .filter(Boolean)
        .join(" — ")
    );

    yearly_rows.push({
      year: period.year,
      months_worked: months,
      days_worked: days,
      statutory_base_monthly_rial,
      statutory_seniority_monthly_rial,
      statutory_housing_monthly_rial,
      statutory_grocery_monthly_rial,
      statutory_child_monthly_rial,
      statutory_marital_monthly_rial,
      base_wage_diff_annual_rial,
      seniority_diff_annual_rial,
      housing_diff_annual_rial,
      grocery_diff_annual_rial,
      child_marital_annual_rial,
      radiation_percent,
      statutory_radiation_monthly_rial,
      radiation_diff_annual_rial,
      radiation_leave_payout_rial,
      hourly_normal_rate_rial,
      overtime_divisor_hours,
      overtime_total_rial,
      night_shift_total_rial,
      shift_work_total_rial,
      friday_holiday_mission_total_rial,
      specialized_industry_allowances_diff_annual_rial,
      statutory_eidi_annual_rial,
      eidi_diff_annual_rial,
      statutory_severance_annual_rial,
      severance_diff_annual_rial,
      unused_leave_payout_rial,
      missing_insurance_days,
      insurable_wage_diff_annual_rial,
      employer_insurance_share_23_percent_rial,
      worker_insurance_share_7_percent_rial,
      hard_hazardous_4_percent_rial,
      paid_total_annual_rial,
      statutory_legal_entitlement_annual_rial,
      contractual_org_entitlement_annual_rial,
      consequential_wage_effects_annual_rial,
      estimated_salary_tax_annual_rial,
      delay_damages_annual_rial,
      employer_overpayment_and_advances_offset_rial,
      scenario1_documented_proven_net_rial,
      scenario2_conditional_disputed_net_rial,
      employer_net_credit_or_surplus_rial,
      total_worker_net_claim_rial,
      total_employer_insurance_obligation_rial,
      monthly_breakdown_rows,
      formula_trace,
      legal_citation,
    });

    total_base_and_benefits_diff_rial +=
      base_wage_diff_annual_rial +
      seniority_diff_annual_rial +
      housing_diff_annual_rial +
      grocery_diff_annual_rial +
      child_marital_annual_rial;
    total_radiation_claim_rial +=
      radiation_diff_annual_rial + radiation_leave_payout_rial;
    total_overtime_and_shifts_rial +=
      overtime_total_rial + night_shift_total_rial + shift_work_total_rial;
    total_friday_holiday_mission_rial += friday_holiday_mission_total_rial;
    total_specialized_industry_allowances_rial +=
      specialized_industry_allowances_diff_annual_rial;
    total_eidi_diff_rial += eidi_diff_annual_rial;
    total_severance_diff_rial += severance_diff_annual_rial;
    total_leave_payout_rial += unused_leave_payout_rial;
    total_paid_actual_rial += paid_total_annual_rial;
    total_statutory_legal_entitlement_rial +=
      statutory_legal_entitlement_annual_rial;
    total_contractual_org_entitlement_rial +=
      contractual_org_entitlement_annual_rial;
    total_consequential_effects_rial += consequential_wage_effects_annual_rial;
    total_estimated_salary_tax_rial += estimated_salary_tax_annual_rial;
    total_delay_damages_rial += delay_damages_annual_rial;
    total_employer_overpayment_offset_rial +=
      employer_overpayment_and_advances_offset_rial;
    total_scenario1_documented_net_rial += scenario1_documented_proven_net_rial;
    total_scenario2_conditional_net_rial += scenario2_conditional_disputed_net_rial;
    total_employer_net_credit_rial += employer_net_credit_or_surplus_rial;
    grand_total_worker_claim_rial += total_worker_net_claim_rial;
    grand_total_insurance_obligation_rial +=
      total_employer_insurance_obligation_rial;
    total_missing_insurance_days += missing_insurance_days;
  }

  return {
    case_id: laborCase.id,
    calculated_at: new Date().toISOString(),
    yearly_rows,
    totals: {
      total_base_and_benefits_diff_rial,
      total_radiation_claim_rial,
      total_overtime_and_shifts_rial,
      total_friday_holiday_mission_rial,
      total_specialized_industry_allowances_rial,
      total_eidi_diff_rial,
      total_severance_diff_rial,
      total_leave_payout_rial,
      total_paid_actual_rial,
      total_statutory_legal_entitlement_rial,
      total_contractual_org_entitlement_rial,
      total_consequential_effects_rial,
      total_estimated_salary_tax_rial,
      total_delay_damages_rial,
      total_employer_overpayment_offset_rial,
      total_employer_overpayment_and_advances_offset_rial: total_employer_overpayment_offset_rial,
      total_scenario1_documented_net_rial,
      scenario1_documented_proven_net_toman: Math.round(total_scenario1_documented_net_rial / 10),
      total_scenario2_conditional_net_rial,
      scenario2_conditional_disputed_net_toman: Math.round(total_scenario2_conditional_net_rial / 10),
      total_employer_net_credit_rial,
      grand_total_worker_claim_rial,
      grand_total_worker_claim_toman: Math.round(grand_total_worker_claim_rial / 10),
      grand_total_insurance_obligation_rial,
      total_missing_insurance_days,
      total_radiation_extra_service_months: Math.round(radiation_months_acc / 3),
      total_hard_job_extra_service_months: Math.round(hard_job_months_acc * 0.5),
    },
  };
}

// ============================================================================
// 6. موتور بازنگری و نرمال‌سازی سهم عوامل مؤثر در حوادث ناشی از کار (Causation Engine)
// فقط عواملی که هر دو شرط Level 1 (وجود تخلف) و Level 2 (مداخله در زنجیره سببیت) را دارند
// در تسهیم درصد تقصیر پیشنهادی شرکت داده می‌شوند.
// ============================================================================

export function computeCausalFaultShares(
  factors: AccidentFactorAnalysis[]
): AccidentFactorAnalysis[] {
  const causallyActive = factors.filter(
    (f) => f.level1_violation_exists && f.level2_causally_linked && f.level3_impact_weight > 0
  );
  const totalWeight = causallyActive.reduce((s, f) => s + f.level3_impact_weight, 0);

  if (totalWeight <= 0) {
    return factors.map((f) => ({ ...f, suggested_share_percent: 0 }));
  }

  // محاسبه درصد متناسب با وزن تأثیر در سببیت، گرد شده به مضرب ۵ درصد
  let allocated = 0;
  const updated = factors.map((f) => {
    if (!f.level1_violation_exists || !f.level2_causally_linked || f.level3_impact_weight <= 0) {
      return { ...f, suggested_share_percent: 0 };
    }
    const rawPct = (f.level3_impact_weight / totalWeight) * 100;
    const rounded5 = Math.round(rawPct / 5) * 5;
    allocated += rounded5;
    return { ...f, suggested_share_percent: rounded5 };
  });

  // اصلاح اختلاف گرد کردن روی بالاترین عامل مؤثر
  const diff = 100 - allocated;
  if (diff !== 0) {
    let maxIdx = -1;
    let maxWeight = -1;
    updated.forEach((f, idx) => {
      if (f.level1_violation_exists && f.level2_causally_linked && f.level3_impact_weight > maxWeight) {
        maxWeight = f.level3_impact_weight;
        maxIdx = idx;
      }
    });
    if (maxIdx >= 0) {
      updated[maxIdx].suggested_share_percent = Math.max(
        0,
        updated[maxIdx].suggested_share_percent + diff
      );
    }
  }

  return updated;
}

// ============================================================================
// 7. موتور ناشناس‌ساز هویتی (PII Masking & Unmasking) برای هوش مصنوعی ترکیبی
// ============================================================================

export interface PiiMaskingMap {
  maskedText: string;
  replacements: Array<{ token: string; realValue: string; label: string }>;
}

export function maskCasePiiForExternalAi(
  rawText: string,
  laborCase: LaborAppraisalCase
): PiiMaskingMap {
  const candidates: Array<{ token: string; realValue: string; label: string }> = [
    { token: "[کارگر_شاکی]", realValue: laborCase.worker_name, label: "نام کارگر شاکی" },
    { token: "[کد_ملی_کارگر]", realValue: laborCase.worker_national_id, label: "کد ملی کارگر" },
    { token: "[تلفن_کارگر]", realValue: laborCase.worker_phone, label: "تلفن کارگر" },
    { token: "[کارفرما_خوانده]", realValue: laborCase.employer_name, label: "نام کارفرما / شرکت" },
    {
      token: "[شناسه_کارفرما]",
      realValue: laborCase.employer_national_or_reg_id,
      label: "شناسه ملی/ثبت کارفرما",
    },
    {
      token: "[کد_کارگاه_بیمه]",
      realValue: laborCase.employer_workshop_code,
      label: "کد کارگاه تأمین اجتماعی",
    },
    { token: "[شماره_پرونده]", realValue: laborCase.case_code, label: "شماره پرونده" },
    { token: "[شماره_بایگانی]", realValue: laborCase.archive_number, label: "شماره بایگانی" },
    { token: "[شماره_قرار]", realValue: laborCase.referral_number, label: "شماره قرار کارشناسی" },
  ].filter((c) => Boolean(c.realValue && c.realValue.trim().length >= 3));

  let maskedText = rawText;
  for (const item of candidates) {
    maskedText = maskedText.split(item.realValue).join(item.token);
  }
  return { maskedText, replacements: candidates };
}

export function unmaskPiiFromExternalAi(
  aiText: string,
  replacements: Array<{ token: string; realValue: string }>
): string {
  let result = aiText;
  for (const item of replacements) {
    result = result.split(item.token).join(item.realValue);
  }
  return result;
}

// ============================================================================
// 8. موتور داخلی تولید خودکار «لایحه قوی کارگر» و «نظریه رسمی کارشناسی» (۸ گام استاندارد)
// ============================================================================

export type DocumentOutputMode =
  | "official_expert_opinion"       // ۱. نظریه کارشناسی رسمی یک‌نفره
  | "three_member_board_opinion"    // ۲. گزارش کارشناسی رسمی هیأت سه‌نفره
  | "supplementary_expert_opinion"  // ۳. نظریه تکمیلی کارشناسی رسمی
  | "expert_objection_response"     // ۴. لایحه پاسخ مستدل کارشناس به اعتراض طرفین
  | "worker_petition_brief"         // ۵. لایحه دفاعیه تخصصی کارگر شاکی / وکیل
  | "verdict_execution_request";    // ۶. درخواست صدور اجراییه و اجرای رأی قطعی

export interface StructuredGeneratedOpinion {
  mode: DocumentOutputMode;
  title: string;
  header_metadata: {
    case_code: string;
    archive_number: string;
    referring_authority: string;
    referral_number: string;
    referral_date: string;
    worker_name: string;
    employer_name: string;
    expert_name: string;
    expert_license: string;
    generated_date_jalali: string;
  };
  // ۴ لایه تفکیک‌شده الزامی (تفکیک واقعیت از استنباط)
  section1_referral_and_claims: string;
  section2_reviewed_documents: string[];
  section3_discrepancies_and_deficiencies: string[];
  section4_party_statements: {
    worker_claim: string;
    employer_defense: string;
  };
  section5_applicable_temporal_laws: string[];
  section6_deterministic_calculation_narrative: string;
  section7_accident_causation_narrative: string;
  section8_final_conclusion_and_verdict: string;
  full_formatted_text: string;
  is_ai_enriched: boolean;
}

export function generateInternalRuleBasedDocument(
  laborCase: LaborAppraisalCase,
  mode: DocumentOutputMode,
  calcSummary: DeterministicCalculationSummary,
  discrepancies: DocumentDiscrepancy[],
  legalKb: TemporalLegalEntry[],
  expertName = "نرگس هدایت شوشتری"
): StructuredGeneratedOpinion {
  const minYear =
    laborCase.claim_periods.length > 0
      ? Math.min(...laborCase.claim_periods.map((p) => p.year))
      : 1398;
  const maxYear =
    laborCase.claim_periods.length > 0
      ? Math.max(...laborCase.claim_periods.map((p) => p.year))
      : 1404;

  // فیلتر اعتبار زمانی قوانین (Temporal Legal Validity)
  const hasRadiation = laborCase.claim_periods.some((p) => p.is_radiation_worker);
  const hasAccident = Boolean(laborCase.accident_data);
  const applicableLaws = legalKb.filter((law) => {
    const timeValid =
      law.effective_from_year <= maxYear &&
      (law.effective_to_year === null || law.effective_to_year >= minYear);
    if (!timeValid) return false;
    if (law.doc_type === "radiation_law" && !hasRadiation) return false;
    if (law.doc_type === "safety_regulation" && !hasAccident && !hasRadiation) return false;
    return true;
  });

  const reviewedDocs = laborCase.documents.map(
    (d, i) =>
      `${i + 1}. [${d.title}] — تاریخ: ${d.doc_date} | مرجع صدور: ${d.issuer} | خلاصه داده استخراج‌شده: ${d.key_extracted_facts}`
  );

  const discLines =
    discrepancies.length > 0
      ? discrepancies.map(
          (d, i) =>
            `${i + 1}. ${d.title}: ${d.description} (اثر حقوقی: ${d.legal_impact})`
        )
      : ["مغایرت شکلی میان اسناد ابرازی مشاهده نگردید؛ محاسبات بر اساس مستندات متقن پرونده انجام شد."];

  const lawLines = applicableLaws.map(
    (l, i) =>
      `${i + 1}. ${l.code_or_number} (${l.title}) — مصوب ${l.approval_date_jalali} (${l.issuing_authority}): ${l.key_articles_text}`
  );

  // شرح تفصیلی محاسبات ریاضی مستقل سه‌وجهی
  const calcLines: string[] = [];
  calcLines.push(
    `الف) دوره مورد محاسبه از سال ${minYear} لغایت ${maxYear} به تفکیک مصوبات شورای عالی کار، طرح طبقه‌بندی مشاغل و ضرایب تخصصی در ۳ لایه (۱. قانونی پایه، ۲. قراردادی/سازمانی و طرح، ۳. مابه‌التفاوت کارشناسی و آثار تبعی) بررسی گردید.`
  );
  if (laborCase.job_classification_data) {
    const jc = laborCase.job_classification_data;
    calcLines.push(
      `• تطبیق طرح طبقه‌بندی مشاغل (ماده ۴۸ و ۴۹ قانون کار — ${jc.company_or_plan_name}): شغل واقعی «${jc.actual_performed_title}» (گروه استحقاقی ${jc.entitled_job_group}) در مقایسه با عنوان سازمانی «${jc.assigned_org_title}» (گروه اعمال‌شده ${jc.assigned_job_group}) دارای ${Math.max(0, jc.entitled_job_group - jc.assigned_job_group)} گروه شغلی اختلاف بوده که مابه‌التفاوت آن و آثار تبعی بر سنوات و اضافه‌کاری در جدول زیر اعمال گردیده است.`
    );
  }
  for (const row of calcSummary.yearly_rows) {
    calcLines.push(
      `• سال ${row.year} (${row.months_worked} ماه / ${row.days_worked} روز): حقوق پرداختی واقعی: ${row.paid_total_annual_rial.toLocaleString("fa-IR")} ریال | استحقاقی قانونی پایه: ${row.statutory_legal_entitlement_annual_rial.toLocaleString("fa-IR")} ریال | استحقاقی کامل با طرح و مزایا: ${row.contractual_org_entitlement_annual_rial.toLocaleString("fa-IR")} ریال` +
        ` | مابه‌التفاوت پایه و رفاهی: ${(row.base_wage_diff_annual_rial + row.seniority_diff_annual_rial + row.housing_diff_annual_rial + row.grocery_diff_annual_rial + row.child_marital_annual_rial).toLocaleString("fa-IR")} ریال` +
        (row.specialized_industry_allowances_diff_annual_rial > 0
          ? ` | مابه‌التفاوت طرح طبقه‌بندی و فوق‌العاده‌های صنعت: ${row.specialized_industry_allowances_diff_annual_rial.toLocaleString("fa-IR")} ریال`
          : "") +
        (row.radiation_percent > 0
          ? ` | فوق‌العاده کار با اشعه (${row.radiation_percent}٪) و مرخصی اشعه: ${(row.radiation_diff_annual_rial + row.radiation_leave_payout_rial).toLocaleString("fa-IR")} ریال`
          : "") +
        ` | اضافه‌کاری، نوبت‌کاری، جمعه‌کاری و مأموریت (مبنای ${row.overtime_divisor_hours} ساعت): ${(row.overtime_total_rial + row.night_shift_total_rial + row.shift_work_total_rial + row.friday_holiday_mission_total_rial).toLocaleString("fa-IR")} ریال` +
        ` | سنوات، عیدی و مرخصی (شامل ${row.consequential_wage_effects_annual_rial.toLocaleString("fa-IR")} ریال آثار تبعی): ${(row.eidi_diff_annual_rial + row.severance_diff_annual_rial + row.unused_leave_payout_rial).toLocaleString("fa-IR")} ریال` +
        ` => مابه‌التفاوت خالص سال ${row.year}: ${row.total_worker_net_claim_rial.toLocaleString("fa-IR")} ریال.`
    );
  }
  calcLines.push(
    `ب) جمع کل مطالبات خالص کارگر شاکی: ${calcSummary.totals.grand_total_worker_claim_rial.toLocaleString("fa-IR")} ریال (معادل ${calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان) — شامل ${calcSummary.totals.total_consequential_effects_rial.toLocaleString("fa-IR")} ریال آثار مزدی و تبعی بر سنوات، عیدی و اضافه‌کاری.`
  );
  calcLines.push(
    `ج) تکالیف بیمه‌ای کارفرما (ماده ۱۴۸ قانون کار و مواد ۳۰، ۳۶ و ۳۹ قانون تأمین اجتماعی): واریز حق بیمه برای ${calcSummary.totals.total_missing_insurance_days} روز کارکرد جاافتاده و مابه‌التفاوت دستمزد مشمول کسر حق بیمه (۲۳٪ سهم کارفرما + ۷٪ سهم کارگر + ۴٪ مشاغل سخت) به مبلغ کل ${calcSummary.totals.grand_total_insurance_obligation_rial.toLocaleString("fa-IR")} ریال به صندوق سازمان تأمین اجتماعی.` +
      (calcSummary.totals.total_radiation_extra_service_months > 0
        ? ` همچنین به موجب بند ۳ ماده ۲۰ قانون حفاظت در برابر اشعه، ${calcSummary.totals.total_radiation_extra_service_months} ماه سابقه ارفاقی پرتوکاری به سنوات خدمتی کارگر اضافه می‌گردد.`
        : "")
  );

  // شرح تحلیل حادثه ناشی از کار و رابطه سببیت
  let accidentNarrative = "این پرونده فاقد موضوع حادثه ناشی از کار است.";
  if (laborCase.accident_data) {
    const acc = laborCase.accident_data;
    const normalizedFactors = computeCausalFaultShares(acc.factors);
    const activeFactors = normalizedFactors.filter((f) => f.suggested_share_percent > 0);
    const nonCausalViolations = normalizedFactors.filter(
      (f) => f.level1_violation_exists && !f.level2_causally_linked
    );

    const accParts: string[] = [];
    accParts.push(
      `۱. شرح فنی وقوع حادثه (موضوع ماده ۶۰ قانون تأمین اجتماعی): در تاریخ ${acc.accident_date} ساعت ${acc.accident_time} در محل «${acc.location_details}» حادثه‌ای از نوع «${getAccidentTypeLabel(acc.accident_type)}» در حین کار با «${acc.equipment_involved}» رخ داده که منجر به «${acc.injury_outcome}» گردیده است.`
    );
    accParts.push(
      `۲. وضعیت ایمنی و حفاظتی: وضعیت حفاظ ماشین‌آلات/محیط «${acc.machine_guard_status}»، مستندات آموزش ایمنی «${acc.safety_training_documented ? "موجود" : "فاقد مستند"}»، رسید تحویل PPE «${acc.ppe_delivered_documented ? "موجود" : "فاقد مستند"}» و مجوز کار (Permit) «${acc.work_permit_issued ? "صادرشده" : "صادرنشده"}» بوده است.`
    );
    accParts.push(`۳. تحلیل رابطه سببیت و تفکیک عوامل مؤثر (بر مبنای مواد ۸۵، ۹۱، ۹۲ و ۹۵ قانون کار، ماده ۶۰ و ۶۶ قانون تأمین اجتماعی و قانون مسئولیت مدنی):`);
    for (const f of activeFactors) {
      accParts.push(
        `   - ${f.factor_title} (منتسب به ${f.attributed_party}) — سهم پیشنهادی مستدل کارشناسی: ${f.suggested_share_percent}٪ | مستند نقض‌شده: ${f.violated_legal_articles.join("، ")} | تبیین رابطه سببیت: ${f.causal_explanation} (قرائن موافق: ${f.arguments_for} | بررسی دفاعیات مقابل: ${f.arguments_against})`
      );
    }
    if (nonCausalViolations.length > 0) {
      accParts.push(
        `۴. تفکیک تخلفات فاقد رابطه سببیت مستقیم: موارد «${nonCausalViolations.map((n) => n.factor_title).join("، ")}» اگرچه از حیث مقررات عمومی انضباط ایمنی دارای نقص بوده‌اند، لیکن در زنجیره علیت فیزیکی وقوع این حادثه خاص مداخله مؤثر نداشته و لذا در تسهیم مسئولیت حادثه منظور نگردیده‌اند.`
      );
    }
    accParts.push(
      `۵. تصریح قانونی: تعیین سهم عوامل مؤثر فوق، پیشنهاد فنی و مستدل کارشناسی بر اساس رابطه سببیت و ضوابط حفاظت فنی بوده و تشخیص نهایی و صدور حکم قضایی در صلاحیت انحصاری مرجع محترم رسیدگی‌کننده است.`
    );
    accidentNarrative = accParts.join("\n");
  }

  const boardExperts = laborCase.board_experts_names || [
    expertName,
    "مهندس سید محمود رضوی (عضو هیأت کارشناسی)",
    "دکتر علی‌اکبر محمدی (عضو هیأت کارشناسی)",
  ];
  const suppQuestion =
    laborCase.supplementary_referral_question ||
    "رفع ابهام از نحوه محاسبه آثار تبعی مابه‌التفاوت دستمزد، بررسی مجدد مدارک ابرازی کارفرما و پاسخ مستدل به لایحه اعتراضیه";

  const titleMap: Record<DocumentOutputMode, string> = {
    official_expert_opinion: `نظریه کارشناسی رسمی بدوی (یک‌نفره — روابط کار، تأمین اجتماعی و حفاظت فنی) — کلاسه ${laborCase.case_code}`,
    three_member_board_opinion: `گزارش و نظریه رسمی هیأت سه‌نفره کارشناسان رسمی دادگستری — کلاسه ${laborCase.case_code}`,
    supplementary_expert_opinion: `نظریه تکمیلی و رفع ابهام کارشناس رسمی دادگستری (در اجرای قرار تکمیلی مرجع محترم) — کلاسه ${laborCase.case_code}`,
    expert_objection_response: `پاسخ مستدل کارشناس رسمی دادگستری به اعتراض طرفین (خواهان / خوانده) — کلاسه ${laborCase.case_code}`,
    worker_petition_brief: `گزارش کارشناسی دو سناریویی (شق اول: مستندات قطعی محرز / شق دوم: منوط به احراز قضایی مرجع رسیدگی) — کلاسه ${laborCase.case_code}`,
    verdict_execution_request: `گزارش ممیزی فنی و حسابرسی اسناد مالی، کارکرد و لیست بیمه طرفین پرونده — کلاسه ${laborCase.case_code}`,
  };
  const title = titleMap[mode] || titleMap.official_expert_opinion;

  const impartialityPreamble =
    `[بیانیه استقلال و بی‌طرفی کارشناس رسمی دادگستری]: این نظریه در اجرای مواد ۲۵۷ تا ۲۶۹ قانون آیین دادرسی مدنی و سوگندنامه قانونی کارشناسان رسمی دادگستری، با رعایت کامل اصل بی‌طرفی، عدالت، واقع‌گرایی و بدون هرگونه جانبداری له یا علیه خواهان (کارگر) یا خوانده (کارفرما)، صرفاً بر پایه قوانین آمره، اسناد مثبته موجود در پرونده و قواعد بار اثبات دعوا (البینه علی المدعی) تنظیم گردیده است.\n`;

  let section1_referral_and_claims = "";
  if (mode === "worker_petition_brief") {
    section1_referral_and_claims =
      impartialityPreamble +
      `مرجع محترم ${laborCase.referring_authority}\nبا سلام و احترام؛ عطف به قرار کارشناسی شماره ${laborCase.referral_number} مورخ ${laborCase.referral_date} در پرونده کلاسه ${laborCase.case_code} فیمابین خواهان آقای/خانم ${laborCase.worker_name} و خوانده «${laborCase.employer_name}» با موضوع «${laborCase.referral_subject}»، نظر به اینکه برخی از ادعاهای مطروحه طرفین مستند به مدارک قطعی بوده و برخی دیگر محل اختلاف و نیازمند احراز قضایی توسط آن مرجع محترم می‌باشد، نظریه کارشناسی در «دو شق مجزا (دو سناریو)» به شرح زیر تقدیم می‌گردد:`;
  } else if (mode === "three_member_board_opinion") {
    section1_referral_and_claims =
      impartialityPreamble +
      `مرجع محترم ${laborCase.referring_authority}\nبا سلام و احترام؛ در اجرای قرار کارشناسی هیأت سه‌نفره به شماره ${laborCase.referral_number} مورخ ${laborCase.referral_date} در پرونده کلاسه ${laborCase.case_code} فیمابین خواهان آقای/خانم ${laborCase.worker_name} و خوانده «${laborCase.employer_name}» با موضوع «${laborCase.referral_subject}»، امضاکنندگان ذیل اعضای هیأت سه‌نفره کارشناسان رسمی دادگستری (${boardExperts.join(" ، ")}) پس از تشکیل جلسات شور کارشناسی، بررسی ادله و دفاعیات هر دو طرف و مداقه در مستندات پرونده، نظریه متفق‌القول و مستدل هیأت را به شرح زیر تقدیم می‌داریم:`;
  } else if (mode === "supplementary_expert_opinion") {
    section1_referral_and_claims =
      impartialityPreamble +
      `مرجع محترم ${laborCase.referring_authority}\nبا سلام و احترام؛ عطف به دستور و قرار کارشناسی تکمیلی شماره ${laborCase.referral_number} مورخ ${laborCase.referral_date} در پرونده کلاسه ${laborCase.case_code} در خصوص «${suppQuestion}»، اینجانب ${expertName} کارشناس رسمی دادگستری ضمن ممیزی مجدد کلیه لوایح و اسناد ابرازی خواهان و خوانده، نظریه تکمیلی خود را در امتداد نظریه اصلی به شرح زیر تقدیم می‌دارم:`;
  } else if (mode === "expert_objection_response") {
    section1_referral_and_claims =
      impartialityPreamble +
      `مرجع محترم ${laborCase.referring_authority}\nبا سلام و احترام؛ در اجرای دستور آن مرجع محترم مبنی بر اعلام نظر کارشناسی و بررسی لایحه اعتراضیه ثبت‌شده توسط طرفین نسبت به نظریه کارشناسی پرونده کلاسه ${laborCase.case_code} (موضوع: ${suppQuestion})، اینجانب ${expertName} کارشناس رسمی روابط کار و حفاظت فنی دادگستری، نتیجه بررسی مستندات جدید و پاسخ فنی به ایرادات مطروحه هر دو طرف را به شرح ذیل معروض می‌دارم:`;
  } else if (mode === "verdict_execution_request") {
    section1_referral_and_claims =
      impartialityPreamble +
      `مرجع محترم ${laborCase.referring_authority}\nبا سلام و احترام؛ در اجرای قرار کارشناسی پرونده کلاسه ${laborCase.case_code} فیمابین خواهان آقای/خانم ${laborCase.worker_name} و خوانده «${laborCase.employer_name}»، گزارش حسابرسی و ممیزی فنی اسناد مالی، فیش‌های حقوقی، واریزهای بانکی، مساعده‌ها و لیست‌های بیمه تأمین اجتماعی ابرازی طرفین به تفکیک اقلام مستند و اقلام فاقد مدرک مثبته به شرح ذیل تقدیم می‌گردد:`;
  } else {
    section1_referral_and_claims =
      impartialityPreamble +
      `مرجع محترم ${laborCase.referring_authority}\nبا سلام و احترام؛ عطف به قرار کارشناسی شماره ${laborCase.referral_number} مورخ ${laborCase.referral_date} در پرونده کلاسه ${laborCase.case_code} فیمابین خواهان آقای/خانم ${laborCase.worker_name} و خوانده «${laborCase.employer_name}» با موضوع «${laborCase.referral_subject}»، اینجانب ${expertName} کارشناس رسمی روابط کار و حفاظت فنی پس از بررسی مستندات ابرازی طرفین، استماع اظهارات خواهان و خوانده و تطبیق با قوانین و مصوبات معتبر در بازه زمانی پرونده، نظریه مستدل و محاسباتی خود را به شرح زیر تقدیم می‌دارم:`;
  }

  const injectedClausesBlock =
    laborCase.agent_injected_clauses && laborCase.agent_injected_clauses.length > 0
      ? `\n\nبندهای استدلالی و ممیزی کارشناس (بررسی مستندات و دفاعیات طرفین):\n` +
        laborCase.agent_injected_clauses
          .map((clause, idx) => `• بند کارشناسی (${idx + 1}): ${clause}`)
          .join("\n")
      : "";

  const overpaymentNote =
    calcSummary.totals.total_employer_overpayment_offset_rial > 0
      ? `\n• تهاتر اضافه‌پرداخت‌ها و مساعده‌های مستند کارفرما: در راستای رعایت عدالت و واقع‌گرایی، مجموع مبالغ پرداختی مازاد و مساعده‌های مستند خوانده (کارفرما) به مبلغ ${calcSummary.totals.total_employer_overpayment_offset_rial.toLocaleString("fa-IR")} ریال به نفع کارفرما کسر و تهاتر گردیده است.`
      : "";

  let baseConclusion = "";
  if (mode === "worker_petition_brief") {
    baseConclusion =
      `جمع‌بندی نظریه کارشناسی در دو شق (جهت اتخاذ تصمیم قضایی توسط مرجع محترم رسیدگی):\n` +
      `• شق اول (بر مبنای مستندات قطعی و پرداخت‌های محرز موجود در پرونده و کسر اضافه‌پرداخت‌های کارفرما): مانده استحقاقی محرز خواهان جمعاً مبلغ ${calcSummary.totals.total_scenario1_documented_net_rial.toLocaleString("fa-IR")} ریال (معادل ${Math.round(calcSummary.totals.total_scenario1_documented_net_rial / 10).toLocaleString("fa-IR")} تومان) می‌باشد.` +
      (calcSummary.totals.total_employer_net_credit_rial > 0
        ? ` (در این شق، خوانده به مبلغ ${calcSummary.totals.total_employer_net_credit_rial.toLocaleString("fa-IR")} ریال اضافه‌پرداخت مستند دارد).`
        : "") +
      `\n• شق دوم (در فرض احراز ادعاهای مورد اختلاف طرفین شامل ساعات کارکرد اضافی/فوق‌العاده‌های ادعایی توسط مرجع محترم رسیدگی): جمع کل مانده مبلغ ${calcSummary.totals.total_scenario2_conditional_net_rial.toLocaleString("fa-IR")} ریال (معادل ${Math.round(calcSummary.totals.total_scenario2_conditional_net_rial / 10).toLocaleString("fa-IR")} تومان) برآورد می‌گردد.` +
      overpaymentNote +
      `\n• وضعیت بیمه‌ای (ماده ۱۴۸ قانون کار): بر اساس تطبیق کارکرد احرازشده با لیست بیمه ارسالی، ${calcSummary.totals.total_missing_insurance_days} روز اختلاف سابقه با برآورد حق بیمه قانونی ${calcSummary.totals.grand_total_insurance_obligation_rial.toLocaleString("fa-IR")} ریال ملاحظه گردید. انتخاب هر یک از شقوق فوق منوط به تشخیص قضایی آن مرجع عالی است.`;
  } else if (mode === "expert_objection_response") {
    baseConclusion =
      `جمع‌بندی پاسخ کارشناس رسمی به اعتراض طرفین:\n۱. کلیه ایرادات و مستندات ابرازی خواهان و خوانده بدون پیش‌داوری مجدداً با جداول مصوب شورای عالی کار و اسناد مالی پرونده تطبیق داده شد.\n۲. هرگونه پرداخت مستند، مساعده و واریز بانکی کارفرما (جمعاً به مبلغ پرداختی ${calcSummary.totals.total_paid_actual_rial.toLocaleString("fa-IR")} ریال و تهاتر مازاد ${calcSummary.totals.total_employer_overpayment_offset_rial.toLocaleString("fa-IR")} ریال) دقیقاً به نفع خوانده منظور گردیده و ادعاهای فاقد مدرک مثبته خواهان نیز از شق قطعی خارج شده است.\n۳. علی‌هذا تراز خالص کارشناسی در شق مستند قطعی به مبلغ ${calcSummary.totals.total_scenario1_documented_net_rial.toLocaleString("fa-IR")} ریال و در شق کامل به مبلغ ${calcSummary.totals.grand_total_worker_claim_rial.toLocaleString("fa-IR")} ریال جهت اتخاذ تصمیم نهایی به محضر مرجع محترم تقدیم می‌گردد.`;
  } else if (mode === "verdict_execution_request") {
    baseConclusion =
      `نتیجه حسابرسی و ممیزی فنی اسناد مالی و بیمه‌ای طرفین:\n۱. کل مبالغ پرداختی مستند کارفرما در دوره بررسی: ${calcSummary.totals.total_paid_actual_rial.toLocaleString("fa-IR")} ریال (به انضمام ${calcSummary.totals.total_employer_overpayment_offset_rial.toLocaleString("fa-IR")} ریال اضافه‌پرداخت/مساعده تهاترشده).\n۲. مانده استحقاقی در شق اول (صرفاً مستند به مدارک مثبته قطعی): ${calcSummary.totals.total_scenario1_documented_net_rial.toLocaleString("fa-IR")} ریال | در شق دوم (مشروط به احراز ادعاهای مورد اختلاف): ${calcSummary.totals.total_scenario2_conditional_net_rial.toLocaleString("fa-IR")} ریال.\n۳. نتیجه ممیزی بیمه موضوع ماده ۱۴۸ قانون کار: ${calcSummary.totals.total_missing_insurance_days} روز اختلاف کارکرد با لیست بیمه به مبلغ حق بیمه قانونی ${calcSummary.totals.grand_total_insurance_obligation_rial.toLocaleString("fa-IR")} ریال.`;
  } else {
    baseConclusion =
      `نظریه نهایی و استنباط ${mode === "three_member_board_opinion" ? "هیأت سه‌نفره کارشناسان رسمی" : mode === "supplementary_expert_opinion" ? "تکمیلی کارشناس رسمی" : "کارشناس رسمی دادگستری"}:\nبا تفکیک کامل «مفروضات مستند به مدارک مثبته»، «اظهارات غیرمستند طرفین» و «یافته‌های ریاضی و فنی»:\n۱. تراز خالص محاسبات دوره ${minYear} الی ${maxYear} پس از کسر کلیه مبالغ پرداختی مستند کارفرما (${calcSummary.totals.total_paid_actual_rial.toLocaleString("fa-IR")} ریال) و تهاتر اضافه‌پرداخت‌ها/مساعده‌ها (${calcSummary.totals.total_employer_overpayment_offset_rial.toLocaleString("fa-IR")} ریال):\n   - در شق اول (بر مبنای مستندات قطعی موجود در پرونده): مبلغ ${calcSummary.totals.total_scenario1_documented_net_rial.toLocaleString("fa-IR")} ریال (معادل ${Math.round(calcSummary.totals.total_scenario1_documented_net_rial / 10).toLocaleString("fa-IR")} تومان)؛\n   - در شق دوم (با احتساب اقلام مورد ادعا در صورت احراز قضایی توسط مرجع محترم): مبلغ ${calcSummary.totals.grand_total_worker_claim_rial.toLocaleString("fa-IR")} ریال (معادل ${calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان) محاسبه می‌گردد. ادعاهای فاقد مدرک مثبته هر یک از طرفین در شق قطعی مسموع نبوده و رد می‌گردد.\n۲. از حیث بررسی ماده ۱۴۸ قانون کار و ماده ۳۶ قانون تأمین اجتماعی، بر اساس کارکرد مستند در برابر لیست بیمه ارسالی، ${calcSummary.totals.total_missing_insurance_days} روز کسری سابقه به مبلغ برآوردی حق بیمه ${calcSummary.totals.grand_total_insurance_obligation_rial.toLocaleString("fa-IR")} ریال استخراج گردید.` +
      (hasAccident && laborCase.accident_data
        ? `\n۳. در خصوص حادثه ناشی از کار مورخ ${laborCase.accident_data.accident_date} (موضوع ماده ۶۰ قانون تأمین اجتماعی)، با بررسی صحنه حادثه، تکالیف ایمنی کارفرما و میزان احتیاط یا بی‌احتیاطی کارگر، سهم عوامل مؤثر در زنجیره سببیت به شرح: ${computeCausalFaultShares(laborCase.accident_data.factors)
            .filter((f) => f.suggested_share_percent > 0)
            .map((f) => `${f.attributed_party} (${f.factor_title}): ${f.suggested_share_percent}٪`)
            .join(" ، ")} برآورد می‌گردد. بدیهی است احراز نهایی حقانیت و صدور رأی در صلاحیت انحصاری مرجع محترم رسیدگی‌کننده است.`
        : "");
  }

  const section8_final_conclusion_and_verdict = baseConclusion + injectedClausesBlock;

  const signatureLine =
    mode === "three_member_board_opinion"
      ? `امضای اعضای هیأت سه‌نفره کارشناسان رسمی دادگستری:\n۱. ${boardExperts[0]} (${laborCase.expert_license_number}) — رئیس هیأت\n۲. ${boardExperts[1]} — عضو هیأت\n۳. ${boardExperts[2]} — عضو هیأت`
      : `تنظیم و امضای کارشناس رسمی دادگستری: ${expertName} — رشته روابط کار، تأمین اجتماعی و حفاظت فنی (${laborCase.expert_license_number})`;

  const full_formatted_text = [
    `بسمه تعالی`,
    title,
    `====================================================================`,
    `شماره پرونده: ${laborCase.case_code} | شماره بایگانی: ${laborCase.archive_number} | تاریخ تنظیم: ۱۴۰۵/۰۹/۱۰`,
    `مرجع محترم رسیدگی: ${laborCase.referring_authority}`,
    `خواهان (کارگر): ${laborCase.worker_name} (عنوان شغلی: ${laborCase.worker_job_title})`,
    `خوانده (کارفرما): ${laborCase.employer_name} (کد کارگاه: ${laborCase.employer_workshop_code})`,
    `====================================================================\n`,
    `بخش اول — موضوع قرار کارشناسی و مقدمه`,
    section1_referral_and_claims,
    `\nبخش دوم — فهرست مدارک و مستندات ابرازی طرفین (لایه واقعیت‌های مستند)`,
    reviewedDocs.join("\n"),
    `\nبخش سوم — اظهارات، ادعاها و دفاعیات طرفین (لایه اظهارات تفکیک‌شده از مستندات)`,
    `• اظهارات و ادعاهای خواهان (کارگر): ${laborCase.worker_statements}`,
    `• اظهارات و دفاعیات خوانده (کارفرما): ${laborCase.employer_statements}`,
    `\nبخش چهارم — ممیزی اسناد، تعارضات و ارزیابی بار اثبات ادعاهای طرفین`,
    discLines.join("\n"),
    `\nبخش پنجم — مبانی قانونی، آیین‌نامه‌های حفاظت فنی و آرای دیوان عدالت اداری منطبق بر پرونده`,
    lawLines.join("\n"),
    `\nبخش ششم — گزارش تفصیلی موتور محاسبات کارشناسی (کسر پرداخت‌ها و اضافه‌پرداخت‌های کارفرما + تفکیک شق مستند و شق مشروط)`,
    calcLines.join("\n") + overpaymentNote,
    `\nبخش هفتم — تحلیل فنی حادثه ناشی از کار (ارزیابی متوازن تقصیر کارگر، سرپرست و کارفرما)`,
    accidentNarrative,
    `\nبخش هشتم — جمع‌بندی و نظریه نهایی کارشناس رسمی دادگستری`,
    section8_final_conclusion_and_verdict,
    `\n--------------------------------------------------------------------`,
    signatureLine,
  ].join("\n");

  return {
    mode,
    title: faNum(title),
    header_metadata: {
      case_code: faNum(laborCase.case_code),
      archive_number: faNum(laborCase.archive_number),
      referring_authority: faNum(laborCase.referring_authority),
      referral_number: faNum(laborCase.referral_number),
      referral_date: faNum(laborCase.referral_date),
      worker_name: faNum(laborCase.worker_name),
      employer_name: faNum(laborCase.employer_name),
      expert_name: faNum(expertName),
      expert_license: faNum(laborCase.expert_license_number),
      generated_date_jalali: "۱۴۰۵/۰۹/۱۰",
    },
    section1_referral_and_claims: faNum(section1_referral_and_claims),
    section2_reviewed_documents: reviewedDocs.map((s) => faNum(s)),
    section3_discrepancies_and_deficiencies: discLines.map((s) => faNum(s)),
    section4_party_statements: {
      worker_claim: faNum(laborCase.worker_statements),
      employer_defense: faNum(laborCase.employer_statements),
    },
    section5_applicable_temporal_laws: lawLines.map((s) => faNum(s)),
    section6_deterministic_calculation_narrative: faNum(calcLines.join("\n")),
    section7_accident_causation_narrative: faNum(accidentNarrative),
    section8_final_conclusion_and_verdict: faNum(section8_final_conclusion_and_verdict),
    full_formatted_text: faNum(full_formatted_text),
    is_ai_enriched: false,
  };
}

export function getAccidentTypeLabel(type: AccidentTypeKey): string {
  const map: Record<AccidentTypeKey, string> = {
    fall_from_height: "سقوط از ارتفاع و داربست",
    electrocution: "برق‌گرفتگی و قوس الکتریکی",
    machinery_entanglement: "گیر افتادن عضو در ماشین‌آلات صنعتی و پرس",
    crane_hoist: "سقوط بار از جرثقیل و تجهیزات بالابر",
    forklift_vehicle: "تصادم و واژگونی لیفتراک و ماشین‌آلات کارگاهی",
    confined_space: "گازگرفتگی و خفگی در فضای بسته (مخزن/چاه)",
    structural_collapse: "ریزش آوار، دیواره گودبرداری و سازه",
    chemical_radiation: "پرتوگیری حاد، سوختگی شیمیایی و انفجار",
  };
  return map[type] || type;
}

export function getDocumentCategoryLabel(cat: DocumentCategoryKey): string {
  const map: Record<DocumentCategoryKey, string> = {
    employment_relation: "۱. اسناد رابطه کاری (قرارداد، حکم، تردد)",
    financial: "۲. اسناد مالی (فیش حقوقی، پرینت بانکی، تسویه)",
    insurance: "۳. اسناد بیمه‌ای (سوابق تأمین اجتماعی، لیست بیمه)",
    judicial_labor: "۴. اسناد قضایی و اداره کار (دادخواست، قرار کارشناسی)",
    accident: "۵. اسناد حادثه (گزارش بازرس کار، پزشکی قانونی، کروکی)",
    safety_hse: "۶. اسناد ایمنی (گواهی آموزش، رسید وسایل حفاظت فردی، مجوز کار)",
  };
  return map[cat] || cat;
}

// ============================================================================
// 9. پرونده‌های نمونه واقعی و غنی (Seed Cases) برای آزمایش تمام ۷ هسته
// ============================================================================

export const INITIAL_LABOR_APPRAISAL_CASES: LaborAppraisalCase[] = [
  {
    id: "lcase-101",
    case_code: "۱۴۰۵۰۸۰۰۱",
    archive_number: "۰۵-۹۱۲۰۱",
    title: "مطالبه حق پرتونگاری (اشعه ۵۰٪)، مابه‌التفاوت حقوق، اضافه‌کاری ۱۹۲ ساعته، سنوات و حق بیمه (پرتوکار صنعتی)",
    case_category: "wage_radiation_insurance",
    status: "ready_for_opinion",
    created_at: "2026-11-20T09:00:00Z",
    updated_at: "2026-11-30T14:30:00Z",
    worker_name: "مهرداد کاظمی نژاد",
    worker_national_id: "۰۰۶۹۸۴۵۱۲۳",
    worker_father_name: "ابراهیم",
    worker_phone: "۰۹۱۲۴۴۵۷۸۹۰",
    worker_job_title: "کارشناس پرتونگاری صنعتی (آزمون‌های غیرمخرب رادیوگرافی صنعتی - گروه الف)",
    worker_marital_status: "married",
    worker_children_count: 2,
    employer_name: "شرکت مهندسی بازرسی فنی و پرتونگاری صنعت‌پرتو پارس",
    employer_national_or_reg_id: "۱۰۱۰۴۸۹۵۶۲۳",
    employer_workshop_code: "۰۰۴۸۹۱۲۰۵۷",
    employer_address: "تهران، کیلومتر ۱۴ جاده مخصوص کرج، شهرک صنعتی، خیابان چهارم، پلاک ۱۸",
    referring_authority: "هیأت حل اختلاف اداره تعاون، کار و رفاه اجتماعی غرب تهران",
    referral_number: "۱۴۰۵/۴۲/۹۹۱۸",
    referral_date: "۱۴۰۵/۰۸/۱۵",
    referral_subject:
      "بررسی سوابق اشتغال در محیط پرتوزا، محاسبه فوق‌العاده کار با اشعه (۵۰٪)، مرخصی اشعه، مابه‌التفاوت دستمزد، اضافه‌کاری بر مبنای ۳۶ ساعت هفتگی، سنوات پایان کار و مابه‌التفاوت حق بیمه ماده ۱۴۸ از سال ۱۴۰۱ لغایت ۱۴۰۴",
    claimed_start_date: "۱۴۰۱/۰۱/۰۱",
    claimed_end_date: "۱۴۰۴/۱۲/۲۹",
    termination_type: "contract_expiry",
    worker_statements:
      "اینجانب از ابتدای سال ۱۴۰۱ به مدت ۴ سال تمام به عنوان پرتوکار صنعتی گروه الف با چشمه ایریدیوم ۱۹۲ و دستگاه ایکس‌ری صنعتی مشغول به کار بوده‌ام، اما کارفرما علی‌رغم ثبت فیلم‌بج و تاییدیه مرکز نظام ایمنی هسته‌ای، از پرداخت فوق‌العاده ۵۰٪ کار با اشعه، مرخصی ۱ ماهه اشعه و احتساب مبنای ۱۹۲ ساعت برای اضافه‌کاری خودداری نموده و بخشی از ایام بیمه را نیز رد نکرده است.",
    employer_statements:
      "کارگر طبق قرارداد کار موقت با حقوق توافقی مشغول بوده و مبلغ ثابتی به عنوان فوق‌العاده کارگاهی دریافت می‌کرده است؛ همچنین در طرح طبقه‌بندی مشاغل شرکت ردیف مستقلی تحت عنوان حق اشعه ۵۰٪ پیش‌بینی نشده بود.",
    expert_license_number: "پروانه کارشناسی رسمی دادگستری شماره ۱۴۸۹۲ — رشته روابط کار و حفاظت فنی",
    documents: [
      {
        id: "doc-101-1",
        category: "employment_relation",
        title: "قراردادهای کار و گواهی اشتغال پرتونگاری صنعتی (۱۴۰۱ تا ۱۴۰۴)",
        doc_date: "۱۴۰۱/۰۱/۰۱",
        issuer: "شرکت صنعت‌پرتو پارس",
        key_extracted_facts: "شروع کار ۱۴۰۱/۰۱/۰۱ به عنوان پرتوکار صنعتی رادیوگرافی؛ پایان کار ۱۴۰۴/۱۲/۲۹",
        stated_start_date: "۱۴۰۱/۰۱/۰۱",
        stated_end_date: "۱۴۰۴/۱۲/۲۹",
        stated_job_title: "پرتوکار صنعتی گروه الف",
        verified: true,
      },
      {
        id: "doc-101-2",
        category: "safety_hse",
        title: "گزارش دزیمتری فردی (فیلم‌بج) و تاییدیه پرتوکاری گروه الف",
        doc_date: "۱۴۰۴/۱۱/۲۰",
        issuer: "مرکز نظام ایمنی هسته‌ای کشور / واحد قانونی سازمان انرژی اتمی",
        key_extracted_facts: "احراز اشتغال مستمر به کار با اشعه در گروه الف مشمول ۵۰٪ فوق‌العاده کار با اشعه و ۱ ماه مرخصی سالانه اشعه طبق ماده ۲۰ قانون حفاظت در برابر اشعه",
        verified: true,
      },
      {
        id: "doc-101-3",
        category: "financial",
        title: "پرینت گردش حساب بانکی و فیش‌های حقوقی کارگر (۱۴۰۱ تا ۱۴۰۴)",
        doc_date: "۱۴۰۵/۰۲/۱۰",
        issuer: "بانک ملت",
        key_extracted_facts: "پرداخت حقوق پایه بدون ردیف حق اشعه؛ در سال ۱۴۰۳ حقوق پایه پرداختی ۶۵٬۰۰۰٬۰۰۰ ریال (کمتر از حداقل مصوب ۷۱٬۶۶۱٬۸۴۰ ریال) بوده است.",
        stated_monthly_wage: 65000000,
        verified: true,
      },
      {
        id: "doc-101-4",
        category: "insurance",
        title: "سابقه کلی بیمه تأمین اجتماعی (کد کارگاه ۰۰۴۸۹۱۲۰۵۷)",
        doc_date: "۱۴۰۵/۰۳/۰۱",
        issuer: "سازمان تأمین اجتماعی شعبه ۲۵ تهران",
        key_extracted_facts: "شروع رد شدن بیمه از ۱۴۰۱/۰۴/۰۱ (۹۰ روز اول سال ۱۴۰۱ بیمه رد نشده است) و دستمزد مبنای کسر بیمه بدون احتساب حق اشعه رد شده است.",
        stated_start_date: "۱۴۰۱/۰۴/۰۱",
        stated_monthly_wage: 53082840,
        verified: true,
      },
    ],
    claim_periods: [
      {
        year: 1401,
        months_worked: 12,
        days_worked: 365,
        paid_base_monthly_rial: 41797500,
        paid_housing_monthly_rial: 6500000,
        paid_grocery_monthly_rial: 8500000,
        paid_seniority_monthly_rial: 2100000,
        paid_radiation_monthly_rial: 0,
        overtime_hours_total: 360,
        night_shift_hours_total: 120,
        shift_work_percent: 10,
        unused_leave_days: 9,
        paid_bonus_eidi_rial: 83595000,
        paid_severance_rial: 0,
        insurance_days_reported: 275, // ۹۰ روز کسری بیمه
        is_radiation_worker: true,
        radiation_group: "A",
        is_hard_hazardous_job: true,
      },
      {
        year: 1402,
        months_worked: 12,
        days_worked: 365,
        paid_base_monthly_rial: 53082840,
        paid_housing_monthly_rial: 9000000,
        paid_grocery_monthly_rial: 11000000,
        paid_seniority_monthly_rial: 2100000,
        paid_radiation_monthly_rial: 0,
        overtime_hours_total: 400,
        night_shift_hours_total: 140,
        shift_work_percent: 10,
        unused_leave_days: 9,
        paid_bonus_eidi_rial: 106165680,
        paid_severance_rial: 0,
        insurance_days_reported: 335, // ۳۰ روز کسری بیمه
        is_radiation_worker: true,
        radiation_group: "A",
        is_hard_hazardous_job: true,
      },
      {
        year: 1403,
        months_worked: 12,
        days_worked: 365,
        paid_base_monthly_rial: 65000000, // کمتر از مصوب 71,661,840
        paid_housing_monthly_rial: 9000000,
        paid_grocery_monthly_rial: 14000000,
        paid_seniority_monthly_rial: 2100000,
        paid_radiation_monthly_rial: 0,
        overtime_hours_total: 380,
        night_shift_hours_total: 100,
        shift_work_percent: 15,
        unused_leave_days: 9,
        paid_bonus_eidi_rial: 130000000,
        paid_severance_rial: 0,
        insurance_days_reported: 365,
        is_radiation_worker: true,
        radiation_group: "A",
        is_hard_hazardous_job: true,
      },
      {
        year: 1404,
        months_worked: 12,
        days_worked: 365,
        paid_base_monthly_rial: 103909680,
        paid_housing_monthly_rial: 9000000,
        paid_grocery_monthly_rial: 22000000,
        paid_seniority_monthly_rial: 2820000,
        paid_radiation_monthly_rial: 15000000, // پرداخت ناقص حق اشعه
        overtime_hours_total: 320,
        night_shift_hours_total: 80,
        shift_work_percent: 15,
        unused_leave_days: 9,
        paid_bonus_eidi_rial: 207819360,
        paid_severance_rial: 120000000,
        insurance_days_reported: 340, // ۲۵ روز کسری بیمه
        is_radiation_worker: true,
        radiation_group: "A",
        is_hard_hazardous_job: true,
      },
    ],
  },
  {
    id: "lcase-102",
    case_code: "۱۴۰۵۰۸۰۰۲",
    archive_number: "۰۵-۹۱۲۰۲",
    title: "پرونده جامع حادثه ناشی از کار (سقوط از داربست در ارتفاع ۶.۵ متری و نقص عضو) + مطالبات معوق مزدی و بیمه‌ای",
    case_category: "comprehensive",
    status: "ready_for_opinion",
    created_at: "2026-11-24T10:15:00Z",
    updated_at: "2026-11-30T16:40:00Z",
    worker_name: "علی‌اصغر رحیمیان",
    worker_national_id: "۰۰۸۱۴۵۲۳۶۹",
    worker_father_name: "محمود",
    worker_phone: "۰۹۱۲۷۷۸۳۴۱۲",
    worker_job_title: "استادکار نصاب نمای صنعتی و اسکلت فلزی",
    worker_marital_status: "married",
    worker_children_count: 1,
    employer_name: "شرکت ساختمانی و ابنیه سازان افق البرز",
    employer_national_or_reg_id: "۱۰۱۰۹۹۴۵۱۲۰",
    employer_workshop_code: "۰۰۹۱۸۴۵۲۳۱",
    employer_address: "تهران، منطقه ۲۲، بلوار شهید خرازی، پروژه برج اداری افق",
    referring_authority: "شعبه ۱۰۸ دادگاه کیفری دو تهران و هیأت تشخیص اداره کار شمال‌غرب",
    referral_number: "۱۴۰۵/۶۸/۳۳۱۰۴",
    referral_date: "۱۴۰۵/۰۸/۲۸",
    referral_subject:
      "بررسی فنی صحنه حادثه سقوط از ارتفاع مورخ ۱۴۰۴/۰۷/۱۴، تشخیص علل و عوامل مؤثر، تحلیل رابطه سببیت و تعیین سهم تقصیر هر یک از عوامل + محاسبه مطالبات مزدی و سنوات سال‌های ۱۴۰۳ و ۱۴۰۴",
    claimed_start_date: "۱۴۰۳/۰۲/۰۱",
    claimed_end_date: "۱۴۰۴/۰۷/۱۴",
    termination_type: "accident_termination",
    worker_statements:
      "در طبقه دوم نمای شرقی در ارتفاع ۶.۵ متری روی داربست مشغول نصب ورق کامپوزیت بودم؛ تخته زیرپایی داربست لق بود و هیچ نرده حفاظتی یا طناب عمری برای بستن قلاب کمربند تعبیه نشده بود. با لغزش تخته زیرپایی به پایین سقوط کردم. کارفرما کمربند ایمنی ساده (تک‌تسمه کمری غیراستاندارد) داده بود اما نقطه مهاری وجود نداشت.",
    employer_statements:
      "به کارگر کلاه ایمنی، کفش ایمنی و کمربند داده بودیم و شفاهاً تذکر داده بودیم مراقب باشد. همچنین در لحظه حادثه کارگر دستکش کار به دست نداشت و بی‌احتیاطی کرده است.",
    expert_license_number: "پروانه کارشناسی رسمی دادگستری شماره ۱۴۸۹۲ — رشته روابط کار و حفاظت فنی",
    documents: [
      {
        id: "doc-102-1",
        category: "accident",
        title: "گزارش رسمی بازرس کار اداره تعاون، کار و رفاه اجتماعی",
        doc_date: "۱۴۰۴/۰۷/۲۰",
        issuer: "اداره بازرسی کار غرب تهران",
        key_extracted_facts: "داربست فلزی فاقد مهاربندی به سازه، فاقد نرده حفاظتی ۹۰ سانتی‌متری و پاخور، و فاقد طناب عمر بوده است.",
        verified: true,
      },
      {
        id: "doc-102-2",
        category: "accident",
        title: "گواهی پزشکی قانونی و پرونده بیمارستانی",
        doc_date: "۱۴۰۴/۰۹/۰۵",
        issuer: "سازمان پزشکی قانونی استان تهران",
        key_extracted_facts: "شکستگی مهره دوم کمری ستون فقرات، شکستگی استخوان پاشنه دو پا و تعیین ۳۵٪ نقص عضو دائم ناشی از سقوط از ارتفاع",
        verified: true,
      },
      {
        id: "doc-102-3",
        category: "safety_hse",
        title: "رسید تحویل انبار تجهیزات کارگاه",
        doc_date: "۱۴۰۳/۰۲/۰۵",
        issuer: "انبار کارگاه شرکت افق البرز",
        key_extracted_facts: "تحویل ۱ عدد کلاه ایمنی، ۱ جفت کفش ایمنی و ۱ عدد کمربند کمری ساده؛ عدم تحویل هارنس کامل و عدم وجود گواهی آموزش کار در ارتفاع",
        verified: true,
      },
    ],
    claim_periods: [
      {
        year: 1403,
        months_worked: 11,
        days_worked: 335,
        paid_base_monthly_rial: 71661840,
        paid_housing_monthly_rial: 5000000,
        paid_grocery_monthly_rial: 10000000,
        paid_seniority_monthly_rial: 0,
        paid_radiation_monthly_rial: 0,
        overtime_hours_total: 280,
        night_shift_hours_total: 0,
        shift_work_percent: 0,
        unused_leave_days: 9,
        paid_bonus_eidi_rial: 100000000,
        paid_severance_rial: 0,
        insurance_days_reported: 210,
        is_radiation_worker: false,
        radiation_group: "none",
        is_hard_hazardous_job: false,
      },
      {
        year: 1404,
        months_worked: 7,
        days_worked: 194,
        paid_base_monthly_rial: 90000000,
        paid_housing_monthly_rial: 5000000,
        paid_grocery_monthly_rial: 15000000,
        paid_seniority_monthly_rial: 0,
        paid_radiation_monthly_rial: 0,
        overtime_hours_total: 160,
        night_shift_hours_total: 0,
        shift_work_percent: 0,
        unused_leave_days: 7,
        paid_bonus_eidi_rial: 0,
        paid_severance_rial: 0,
        insurance_days_reported: 120,
        is_radiation_worker: false,
        radiation_group: "none",
        is_hard_hazardous_job: false,
      },
    ],
    accident_data: {
      accident_date: "۱۴۰۴/۰۷/۱۴",
      accident_time: "۱۰:۴۵ صبح",
      accident_type: "fall_from_height",
      location_details: "تهران، منطقه ۲۲، پروژه برج افق، تراز ۶.۵۰+ متر نمای شرقی روی داربست فلزی",
      equipment_involved: "داربست فلزی نما، تخته زیرپایی چوبی غیراستاندارد، سنگ فرز و ورق کامپوزیت",
      environmental_conditions: "روشنایی روز طبیعی، وزش باد ملایم، سطح زیرپایی بدون مهار و لق",
      fall_height_meters: 6.5,
      fall_trajectory: "لغزش تخته زیرپایی داربست به دلیل عدم مهار و سقوط عمودی از تراز ۶.۵ متری به کف بتنی محوطه به علت نبود نرده حفاظتی و طناب عمر",
      machine_guard_status: "نداشت / باز شده بود",
      safety_training_documented: false,
      ppe_delivered_documented: true,
      ppe_used_by_worker: false,
      work_permit_issued: false,
      labor_inspector_summary:
        "بازرس کار علت اصلی حادثه را عدم ایمن‌سازی داربست، نبود نرده حفاظتی و پاخور، عدم نصب طناب عمر و عدم نظارت سرپرست کارگاه اعلام نموده است.",
      forensic_medical_summary:
        "صدمات وارده شامل شکستگی مهره دوم کمری و هر دو استخوان پاشنه پا، کاملاً منطبق با مکانیسم سقوط از ارتفاع ۶.۵ متری است.",
      injury_outcome: "نقص عضو دائم / قطع عضو",
      disability_percentage: 35,
      factors: [
        {
          factor_code: "employer_omission",
          factor_title: "۱. قصور و ترک فعل کارفرما در ایمن‌سازی محیط و داربست و تأمین سامانه متوقف‌کننده سقوط",
          attributed_party: "کارفرما",
          level1_violation_exists: true,
          level2_causally_linked: true,
          level3_impact_weight: 55,
          violated_legal_articles: [
            "مواد ۸۵، ۹۱ و ۹۵ قانون کار",
            "مواد ۴ و ۱۸ آیین‌نامه حفاظتی کارگاه‌های ساختمانی",
            "ماده ۱۴ آیین‌نامه ایمنی کار در ارتفاع",
          ],
          arguments_for:
            "کارفرما تکلیف آمره قانونی در نصب نرده حفاظتی ۹۰ سانتی‌متری، مهار تخته زیرپایی کامل و نصب طناب عمر مستقل داشته که هیچ‌یک انجام نشده است. حتی در صورت بستن کمربند توسط کارگر، نقطه اتکایی برای مهار سقوط وجود نداشته است.",
          arguments_against:
            "کارفرما به تحویل کلاه و کفش و کمربند کمری استناد کرده است، اما کمربند کمری بدون هارنس کامل و بدون طناب عمر در ارتفاع ۶.۵ متری کارایی فنی برای توقف سقوط ندارد.",
          suggested_share_percent: 55,
          causal_explanation:
            "رابطه سببیت مستقیم و اصلی: فقدان حفاظ (نرده داربست) و نبود طناب عمر، علت مستقیم تبدیل لغزش پا به سقوط ۶.۵ متری بوده است.",
        },
        {
          factor_code: "hse_supervisor_fault",
          factor_title: "۲. قصور سرپرست کارگاه و مسئول ایمنی در صدور مجوز کار در ارتفاع و نظارت مستمر",
          attributed_party: "مسئول ایمنی / سرپرست کارگاه",
          level1_violation_exists: true,
          level2_causally_linked: true,
          level3_impact_weight: 20,
          violated_legal_articles: [
            "ماده ۹۵ قانون کار",
            "ماده ۷ و ۲۶ آیین‌نامه ایمنی کار در ارتفاع (عدم صدور مجوز کار)",
          ],
          arguments_for:
            "سرپرست کارگاه پیش از اعزام کارگر به تراز ۶.۵۰+ متر مکلف به بازدید فنی داربست، چک‌لیست مجوز کار در ارتفاع و جلوگیری از کار روی تخته زیرپایی لق بوده است.",
          arguments_against:
            "سرپرست مدعی حضور در بخش دیگری از کارگاه بوده که رافع تکلیف نظارتی پیش از شروع عملیات پرخطر نیست.",
          suggested_share_percent: 20,
          causal_explanation:
            "اجازه شروع کار بر روی داربست ناقص و بدون صدور مجوز ایمنی، حلقه دوم در زنجیره سببیت وقوع حادثه بوده است.",
        },
        {
          factor_code: "lack_of_training",
          factor_title: "۳. فقدان آموزش ایمنی مستند کار در ارتفاع به کارگر",
          attributed_party: "کارفرما",
          level1_violation_exists: true,
          level2_causally_linked: true,
          level3_impact_weight: 15,
          violated_legal_articles: [
            "ماده ۹۱ قانون کار",
            "ماده ۳ و ۶ آیین‌نامه آموزش ایمنی کارفرمایان و کارگران",
          ],
          arguments_for:
            "هیچ گواهی آموزش ایمنی کار در ارتفاع برای کارگر صادر یا ثبت نشده و تذکر شفاهی جایگزین تکلیف قانونی آیین‌نامه آموزش ایمنی نیست.",
          arguments_against: "استناد کارفرما به سابقه تجربی کارگر به عنوان استادکار نما.",
          suggested_share_percent: 15,
          causal_explanation:
            "عدم آموزش رسمی رویه‌های توقف کار در شرایط ناایمن در بروز حادثه مؤثر بوده است.",
        },
        {
          factor_code: "worker_negligence",
          factor_title: "۴. بی‌احتیاطی کارگر در استقرار روی تخته زیرپایی لق بدون اعلام توقف کار",
          attributed_party: "کارگر حادثه‌دیده",
          level1_violation_exists: true,
          level2_causally_linked: true,
          level3_impact_weight: 10,
          violated_legal_articles: ["ذیل ماده ۹۱ قانون کار"],
          arguments_for:
            "کارگر به عنوان استادکار باتجربه متوجه لق بودن تخته زیرپایی بوده و با وجود خطر مشهود به کار ادامه داده است.",
          arguments_against:
            "به دلیل فشار کاری کارفرما و عدم امکان استفاده از کمربند (به علت نبود طناب عمر)، شروط تبصره ۲ ماده ۹۵ برای سلب کامل مسئولیت کارفرما محقق نشده و صرفاً سهم جزئی احتیاط فردی متوجه کارگر است.",
          suggested_share_percent: 10,
          causal_explanation:
            "عدم رعایت احتیاط متعارف فردی در گام برداشتن روی تخته نامتعادل به میزان جزئی در وقوع لغزش اولیه دخیل بوده است.",
        },
        {
          factor_code: "ppe_failure",
          factor_title: "۵. عدم استفاده کارگر از دستکش کار در لحظه حادثه (تخلف بدون رابطه سببیت با سقوط)",
          attributed_party: "کارگر حادثه‌دیده",
          level1_violation_exists: true,
          level2_causally_linked: false,
          level3_impact_weight: 0,
          violated_legal_articles: ["آیین‌نامه وسایل حفاظت فردی"],
          arguments_for: "کارفرما اثبات نموده کارگر در لحظه حادثه دستکش ایمنی به دست نداشته است.",
          arguments_against:
            "حادثه از نوع «سقوط از ارتفاع به علت لغزش تخته زیرپایی داربست» بوده و پوشیدن یا نپوشیدن دستکش کار هیچ تأثیری در جلوگیری از لغزش تخته زیرپایی یا توقف سقوط ۶.۵ متری نداشته است.",
          suggested_share_percent: 0,
          causal_explanation:
            "فقدان رابطه سببیت: اگرچه نپوشیدن دستکش یک تخلف انضباطی ایمنی است، اما در زنجیره علیت فیزیکی سقوط از داربست هیچ مداخله‌ای نداشته و سهم تقصیر آن در این حادثه صفر درصد است.",
        },
      ],
    },
  },
  {
    id: "lcase-103",
    case_code: "۱۴۰۵۰۹۰۰۳",
    archive_number: "۰۵-۹۱۲۰۳",
    title: "حادثه قطع انگشتان دست در دستگاه پرس ضربه‌ای ۶۰ تن (فقدان چشمی الکترونیکی و فرمان دوشستی) + مطالبات معوق سنوات و اضافه‌کاری",
    case_category: "comprehensive",
    status: "expert_approved",
    created_at: "2026-11-28T08:45:00Z",
    updated_at: "2026-12-01T11:20:00Z",
    worker_name: "حسین مرادی اصل",
    worker_national_id: "۰۰۷۵۶۱۲۹۸۴",
    worker_father_name: "غلامرضا",
    worker_phone: "۰۹۱۲۶۶۳۹۸۱۴",
    worker_job_title: "اپراتور دستگاه پرس ضربه‌ای و فرم‌دهی ورق فلزی",
    worker_marital_status: "married",
    worker_children_count: 2,
    employer_name: "شرکت تولیدی قطعات صنعتی و خودرویی پارس‌فولاد",
    employer_national_or_reg_id: "۱۰۱۰۷۴۵۱۲۳۶",
    employer_workshop_code: "۰۰۶۷۲۳۱۹۰۴",
    employer_address: "کرج، شهرک صنعتی سیمین‌دشت، خیابان هفتم شرقی، پلاک ۲۴",
    referring_authority: "شعبه ۱۰۲ دادگاه کیفری دو و هیأت حل اختلاف اداره کار استان البرز",
    referral_number: "۱۴۰۵/۹۱/۴۴۵۱۲",
    referral_date: "۱۴۰۵/۰۹/۰۵",
    referral_subject:
      "بررسی فنی حادثه قطع سه انگشت دست راست در دستگاه پرس ضربه‌ای مورخ ۱۴۰۴/۱۰/۱۸، تعیین سهم تقصیر عوامل مؤثر بر اساس آیین‌نامه ایمنی ماشین‌آلات و محاسبه سنوات، عیدی و اضافه‌کاری معوق سال‌های ۱۴۰۲ تا ۱۴۰۴",
    claimed_start_date: "۱۴۰۲/۰۱/۱۵",
    claimed_end_date: "۱۴۰۴/۱۰/۱۸",
    termination_type: "accident_termination",
    worker_statements:
      "دستگاه پرس ضربه‌ای ۶۰ تن با پدال پایی کار می‌کرد و سنسور نوری (چشمی حفاظتی) دستگاه از چند ماه قبل برای بالا بردن تیراژ تولید توسط سرپرست سالن از مدار خارج شده بود. هنگام بیرون آوردن قطعه گیرکرده از زیر قالب، سمبه پرس ناگهان فرود آمد و موجب قطع سه انگشت دست راستم شد.",
    employer_statements:
      "به اپراتورها اعلام شده بود برای درآوردن قطعه از انبر دستی استفاده کنند، اما کارگر با دست خود قطعه را از زیر قالب برداشته است.",
    expert_license_number: "پروانه کارشناسی رسمی دادگستری شماره ۱۴۸۹۲ — رشته روابط کار و حفاظت فنی",
    expert_approved_by: "نرگس هدایت شوشتری",
    expert_approved_at: "۱۴۰۵/۰۹/۰۸",
    documents: [
      {
        id: "doc-103-1",
        category: "accident",
        title: "گزارش بازرس کار و کارشناس بهداشت حرفه‌ای",
        doc_date: "۱۴۰۴/۱۰/۲۲",
        issuer: "اداره تعاون، کار و رفاه اجتماعی شهرستان فردیس",
        key_extracted_facts: "دستگاه پرس ضربه‌ای ۶۰ تن فاقد حفاظ فیزیکی منطقه خطر، فاقد سیستم فرمان دو شستی همزمان و دارای سنسور پرده نوری غیرفعال بوده است.",
        verified: true,
      },
      {
        id: "doc-103-2",
        category: "accident",
        title: "نظریه قطعی پزشکی قانونی در خصوص نقص عضو",
        doc_date: "۱۴۰۴/۱۲/۱۰",
        issuer: "اداره کل پزشکی قانونی استان البرز",
        key_extracted_facts: "قطع کامل بندهای انگشتان اشاره، میانی و انگشتری دست راست بر اثر اصابت جسم سنگین برنده (سمبه پرس)",
        verified: true,
      },
      {
        id: "doc-103-3",
        category: "insurance",
        title: "سابقه بیمه‌ای تأمین اجتماعی کارگر",
        doc_date: "۱۴۰۵/۰۸/۲۰",
        issuer: "سازمان تأمین اجتماعی شعبه ۳ کرج",
        key_extracted_facts: "ثبت سابقه از ۱۴۰۲/۰۳/۰۱ (۴۵ روز کسری بیمه در ابتدای سال ۱۴۰۲)",
        stated_start_date: "۱۴۰۲/۰۳/۰۱",
        stated_monthly_wage: 71661840,
        verified: true,
      },
    ],
    claim_periods: [
      {
        year: 1402,
        months_worked: 11,
        days_worked: 350,
        paid_base_monthly_rial: 53082840,
        paid_housing_monthly_rial: 9000000,
        paid_grocery_monthly_rial: 11000000,
        paid_seniority_monthly_rial: 0,
        paid_radiation_monthly_rial: 0,
        overtime_hours_total: 310,
        night_shift_hours_total: 90,
        shift_work_percent: 10,
        unused_leave_days: 9,
        paid_bonus_eidi_rial: 95000000,
        paid_severance_rial: 0,
        insurance_days_reported: 305,
        is_radiation_worker: false,
        radiation_group: "none",
        is_hard_hazardous_job: true,
      },
      {
        year: 1403,
        months_worked: 12,
        days_worked: 365,
        paid_base_monthly_rial: 71661840,
        paid_housing_monthly_rial: 9000000,
        paid_grocery_monthly_rial: 14000000,
        paid_seniority_monthly_rial: 0,
        paid_radiation_monthly_rial: 0,
        overtime_hours_total: 340,
        night_shift_hours_total: 110,
        shift_work_percent: 10,
        unused_leave_days: 9,
        paid_bonus_eidi_rial: 140000000,
        paid_severance_rial: 0,
        insurance_days_reported: 365,
        is_radiation_worker: false,
        radiation_group: "none",
        is_hard_hazardous_job: true,
      },
      {
        year: 1404,
        months_worked: 10,
        days_worked: 294,
        paid_base_monthly_rial: 95000000,
        paid_housing_monthly_rial: 9000000,
        paid_grocery_monthly_rial: 22000000,
        paid_seniority_monthly_rial: 0,
        paid_radiation_monthly_rial: 0,
        overtime_hours_total: 240,
        night_shift_hours_total: 60,
        shift_work_percent: 10,
        unused_leave_days: 8,
        paid_bonus_eidi_rial: 0,
        paid_severance_rial: 0,
        insurance_days_reported: 260,
        is_radiation_worker: false,
        radiation_group: "none",
        is_hard_hazardous_job: true,
      },
    ],
    accident_data: {
      accident_date: "۱۴۰۴/۱۰/۱۸",
      accident_time: "۱۴:۲۰ بعدازظهر",
      accident_type: "machinery_entanglement",
      location_details: "کرج، شهرک صنعتی سیمین‌دشت، سالن تولید شماره ۲، ایستگاه دستگاه پرس ضربه‌ای ۶۰ تن",
      equipment_involved: "دستگاه پرس ضربه‌ای مکانیکی ۶۰ تن، پدال پایی بدون حفاظ و قالب برش ورق",
      environmental_conditions: "سروصدای بالای سالن پرس‌کاری، سرعت بالای خط تولید",
      machine_guard_status: "نداشت / باز شده بود",
      safety_training_documented: false,
      ppe_delivered_documented: true,
      ppe_used_by_worker: true,
      work_permit_issued: false,
      labor_inspector_summary:
        "علت اصلی حادثه غیرفعال بودن سنسور چشمی (پرده نوری)، نبود سیستم فرمان دوشستی ایمن و عدم وجود حفاظ فیزیکی منطقه قالب اعلام شده است.",
      forensic_medical_summary:
        "قطع ترومایی سه انگشت دست راست ناشی از لهیدگی و برش در قالب دستگاه پرس صنعتی.",
      injury_outcome: "نقص عضو دائم / قطع عضو",
      disability_percentage: 28,
      factors: [
        {
          factor_code: "equipment_defect",
          factor_title: "۱. نقص حفاظتی دستگاه پرس و غیرفعال بودن سنسور نوری و فرمان دوشستی",
          attributed_party: "کارفرما",
          level1_violation_exists: true,
          level2_causally_linked: true,
          level3_impact_weight: 65,
          violated_legal_articles: [
            "مواد ۸۵ و ۹۵ قانون کار",
            "مواد ۶، ۱۱ و ۱۹ آیین‌نامه ایمنی کار با ماشین‌آلات",
          ],
          arguments_for:
            "طبق ماده ۶ آیین‌نامه ایمنی ماشین‌آلات، منطقه خطر پرس باید دارای حفاظ اینترلاک، پرده نوری فعال یا فرمان دوشستی همزمان باشد تا ورود دست در حین نزول سمبه غیرممکن شود.",
          arguments_against: "ادعای کارفرما مبنی بر تحویل انبر دستی به کارگر.",
          suggested_share_percent: 65,
          causal_explanation:
            "در صورت فعال بودن پرده نوری یا فرمان دوشستی، با ورود دست به منطقه قالب، دستگاه به صورت خودکار متوقف می‌شد.",
        },
        {
          factor_code: "hse_supervisor_fault",
          factor_title: "۲. قصور سرپرست سالن تولید و مسئول ایمنی در خارج کردن سنسور چشمی از مدار",
          attributed_party: "مسئول ایمنی / سرپرست کارگاه",
          level1_violation_exists: true,
          level2_causally_linked: true,
          level3_impact_weight: 25,
          violated_legal_articles: [
            "ماده ۹۵ قانون کار",
            "ماده ۳۲ آیین‌نامه ایمنی کار با ماشین‌آلات",
          ],
          arguments_for:
            "سرپرست کارگاه به منظور افزایش سرعت تولید، سنسور نوری را غیرفعال نموده و اجازه کار با دستگاه غیرایمن را صادر کرده است.",
          arguments_against: "—",
          suggested_share_percent: 25,
          causal_explanation:
            "فعل مثبت سرپرست در غیرفعال‌سازی حفاظ الکترونیکی دستگاه، حلقه مستقیم زنجیره علیت حادثه است.",
        },
        {
          factor_code: "worker_negligence",
          factor_title: "۳. بی‌احتیاطی کارگر در وارد کردن دست به زیر قالب بدون خاموش کردن کلید اصلی",
          attributed_party: "کارگر حادثه‌دیده",
          level1_violation_exists: true,
          level2_causally_linked: true,
          level3_impact_weight: 10,
          violated_legal_articles: ["ذیل ماده ۹۱ قانون کار"],
          arguments_for: "وارد نمودن دست به منطقه قالب برای خارج کردن قطعه بدون قطع برق دستگاه.",
          arguments_against: "فشار تیراژ کاری و نبود حفاظ ایمنی استاندارد روی دستگاه.",
          suggested_share_percent: 10,
          causal_explanation: "عدم رعایت احتیاط فردی در مواجهه با قطعه گیرکرده به میزان ۱۰ درصد مؤثر بوده است.",
        },
      ],
    },
  },
];

// ============================================================================
// 10. بانک تجارب و نظریات کارشناسی ناشناس‌شده (Experience & Precedent KB)
// ============================================================================

export const STANDARD_EXPERIENCE_CATEGORIES = [
  "سقوط از ارتفاع",
  "برق‌گرفتگی",
  "نقص دستگاه صنعتی و پرس",
  "جرثقیل و بالابر",
  "لیفتراک",
  "فقدان تجهیزات ایمنی و فضای بسته",
  "مطالبات حق اشعه و پرتونگاری",
  "مطالبات مزدی و ماده ۱۴۸ بیمه",
] as const;

export interface AnonymizedExperienceEntry {
  id: string;
  category: string;
  title: string;
  year_jalali: number;
  summary_facts_anonymized: string;
  causation_and_legal_reasoning: string;
  fault_distribution_summary: string;
  cited_regulations: string[];
  reusable_clause_template: string;
  is_manual_training?: boolean;
  use_in_ai_training?: boolean;
}

export const INITIAL_EXPERIENCE_KB: AnonymizedExperienceEntry[] = [
  {
    id: "exp-1",
    category: "سقوط از ارتفاع",
    title: "سقوط از داربست نمای ساختمان به دلیل نبود نرده حفاظتی و طناب عمر (تفکیک تحویل کمربند از نصب طناب عمر)",
    year_jalali: 1404,
    summary_facts_anonymized:
      "در این پرونده [کارگر_شاکی] در ارتفاع ۶.۵ متری مشغول نصب نما بوده که با لغزش تخته زیرپایی سقوط کرده است. [کارفرما_خوانده] با ارائه رسید تحویل کمربند ایمنی مدعی معافیت از مسئولیت به استناد تبصره ۲ ماده ۹۵ قانون کار شده بود.",
    causation_and_legal_reasoning:
      "نظریه کارشناسی اثبات نمود که صرف تحویل کمربند ایمنی بدون نصب «طناب عمر (Lifeline) و نقطه مهار مستقل در ارتفاع» تحویل وسیله غیرقابل استفاده محسوب می‌شود و شروط سه‌گانه تبصره ۲ ماده ۹۵ (تهیه کامل + آموزش مستند + نظارت مستمر) محقق نگردیده است.",
    fault_distribution_summary: "کارفرما: ۷۰٪ (۵۵٪ نقص داربست و نبود طناب عمر + ۱۵٪ عدم آموزش) | سرپرست کارگاه: ۲۰٪ | کارگر حادثه‌دیده: ۱۰٪",
    cited_regulations: [
      "مواد ۸۵، ۹۱ و ۹۵ قانون کار",
      "مواد ۴ و ۱۸ آیین‌نامه حفاظتی کارگاه‌های ساختمانی",
      "ماده ۱۴ آیین‌نامه ایمنی کار در ارتفاع",
    ],
    reusable_clause_template:
      "صرف تحویل کمربند ایمنی به کارگر بدون استقرار سامانه متوقف‌کننده سقوط و طناب عمر مستقل (Lifeline) در تراز کار در ارتفاع، ایفاکننده تکلیف قانونی ماده ۹۱ قانون کار و ماده ۱۴ آیین‌نامه ایمنی کار در ارتفاع نبوده و رافع مسئولیت کارفرما به استناد تبصره ۲ ماده ۹۵ قانون کار نمی‌باشد.",
  },
  {
    id: "exp-2",
    category: "نقص دستگاه صنعتی و پرس",
    title: "قطع چهار انگشت دست اپراتور در دستگاه پرس ضربه‌ای به علت غیرفعال بودن سنسور نوری (چشمی) و نبود حفاظ دو شستی",
    year_jalali: 1403,
    summary_facts_anonymized:
      "[کارگر_شاکی] اپراتور دستگاه پرس ضربه‌ای ۶۰ تن بوده که هنگام برداشتن قطعه از زیر سمبه، به دلیل عمل کردن ناگهانی پدال پایی و غیرفعال بودن سنسور نوری (فتوسل)، دچار قطع چهار انگشت دست راست گردید.",
    causation_and_legal_reasoning:
      "مطابق ماده ۶ آیین‌نامه ایمنی کار با ماشین‌آلات، منطقه خطر دستگاه پرس باید به نحوی با سیستم دو شستی همزمان یا پرده نوری (Light Curtain) ایمن‌سازی شود که در صورت حضور دست اپراتور، نزول سمبه از نظر فنی غیرممکن باشد. دستکاری یا غیرفعال‌سازی چشمی برای افزایش سرعت تولید، تقصیر مستقیم کارفرما و مسئول فنی است.",
    fault_distribution_summary: "کارفرما: ۶۵٪ | مسئول فنی و ایمنی کارگاه: ۲۵٪ | کارگر: ۱۰٪",
    cited_regulations: [
      "مواد ۸۵ و ۹۵ قانون کار",
      "مواد ۶، ۱۱ و ۱۹ آیین‌نامه ایمنی کار با ماشین‌آلات",
    ],
    reusable_clause_template:
      "ایمن‌سازی نقطه عملیات ماشین‌آلات پرس از طریق حفاظ فیزیکی، سیستم فرمان دو شستی همزمان و پرده نوری قطع‌کن خودکار تکلیف آمره کارفرما به موجب ماده ۶ آیین‌نامه ایمنی کار با ماشین‌آلات بوده و غیرفعال بودن سنسور حفاظتی، علت اصلی وقوع حادثه است.",
  },
  {
    id: "exp-3",
    category: "برق‌گرفتگی",
    title: "برق‌گرفتگی منجر به فوت کارگر به علت نشت جریان به بدنه فلزی میکسر و نبود سیستم اتصال زمین (ارتینگ) و کلید محافظ جان (RCD)",
    year_jalali: 1404,
    summary_facts_anonymized:
      "در کارگاه تولیدی، به دلیل زخمی شدن کابل تغذیه و تماس با شاسی فلزی دستگاه و فقدان چاه ارت و کلید محافظ جان (حساسیت ۳۰ میلی‌آمپر)، به محض تماس دست [کارگر_شاکی] با بدنه دستگاه، حادثه برق‌گرفتگی رخ داده است.",
    causation_and_legal_reasoning:
      "به موجب ماده ۹ آیین‌نامه ایمنی برق، تجهیز تابلوهای برق کارگاهی به کلید محافظ جان و اتصال بدنه فلزی کلیه الکتروموتورها به شبکه ارتینگ استاندارد الزامی است. در صورت وجود کلید محافظ جان سالم، جریان نشتی در کمتر از ۳۰ میلی‌ثانیه قطع می‌شد.",
    fault_distribution_summary: "کارفرما: ۸۰٪ | مسئول تأسیسات و ایمنی: ۲۰٪ | کارگر: ۰٪ (فاقد هرگونه تقصیر)",
    cited_regulations: [
      "مواد ۸۵، ۹۱ و ۹۵ قانون کار",
      "مواد ۹ و ۱۶ آیین‌نامه ایمنی برق در کارگاه‌ها",
    ],
    reusable_clause_template:
      "نشت جریان الکتریکی به بدنه فلزی دستگاه ناشی از فقدان سیستم اتصال زمین و عدم نصب کلید محافظ جان در تابلو برق کارگاه، نقص فنی پنهان از دید کارگر محسوب شده و کل مسئولیت حادثه متوجه کارفرما و مسئول فنی برق کارگاه است.",
  },
  {
    id: "exp-4",
    category: "مطالبات حق اشعه و پرتونگاری",
    title: "محکومیت کارفرما به پرداخت فوق‌العاده ۵۰٪ کار با اشعه، مرخصی ۱ ماهه اشعه و اضافه‌کاری بر مبنای ۱۹۲ ساعت برای پرتوکاران",
    year_jalali: 1404,
    summary_facts_anonymized:
      "[کارگر_شاکی] به مدت ۴ سال در بخش پرتونگاری مشغول بوده اما [کارفرما_خوانده] به استناد عدم درج حق اشعه در قرارداد کار، از پرداخت ۵۰٪ فوق‌العاده اشعه و محاسبه ساعت کار هفتگی ۳۶ ساعت استنکاف نموده بود.",
    causation_and_legal_reasoning:
      "به استناد بندهای ۱ الی ۴ ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و دادنامه‌های وحدت رویه شماره ۱۴۶۷ الی ۱۴۷۰ و ۳۲۵ هیأت عمومی دیوان عدالت اداری، مزایای پرتوکاری حکمی آمره و قانونی است و عدم درج آن در قرارداد نافی حق مکتسبه کارگر نیست؛ همچنین به دلیل مستمر بودن، در سنوات پایان کار و پایه اضافه‌کاری نیز مؤثر است.",
    fault_distribution_summary: "احراز کامل حق اشعه ۵۰٪ + آثار تبعی بر سنوات، مرخصی و حق بیمه تأمین اجتماعی",
    cited_regulations: [
      "بندهای ۱ تا ۴ ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸",
      "دادنامه‌های ۱۴۶۷ و ۳۲۵ هیأت عمومی دیوان عدالت اداری",
      "مواد ۳۴، ۳۶، ۵۲ و ۱۴۸ قانون کار",
    ],
    reusable_clause_template:
      "مزایای مندرج در ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ (فوق‌العاده کار با اشعه تا ۵۰٪ حقوق و مزایا، کاهش ساعات کار هفتگی به ۳۶ ساعت و یک ماه مرخصی اشعه سالانه) از قواعد آمره قانونی بوده و به موجب آرای وحدت رویه ۱۴۶۷ الی ۱۴۷۰ و ۳۲۵ هیأت عمومی دیوان عدالت اداری، جزء مزایای مستمر به تبع شغل محسوب و در محاسبه اضافه‌کاری (با مخرج ۱۹۲ ساعت)، سنوات پایان کار و حق بیمه تأمین اجتماعی لحاظ می‌گردد.",
  },
];

// ============================================================================
// 11. موتور ایجنت هوشمند یادگیرنده داخلی (4-in-1 Case-Based Reasoning & Audit Agent)
// بدون نیاز به خرید توکن یا API خارجی — یادگیری پیوسته از پرونده‌های تأییدشده و بانک تجارب
// ============================================================================

export interface ExpertStyleMemoryProfile {
  total_active_experiences: number;
  manual_training_count: number;
  approved_cases_count: number;
  style_adaptation_percent: number; // به مرور با افزایش پرونده‌ها تا ۹۵٪ افزایش می‌یابد
  maturity_level_label: string;
  top_cited_regulations: { regulation: string; count: number }[];
  learned_clause_templates_count: number;
  expert_signature_tone: string;
}

export interface ParsedFaultDistribution {
  employer_percent: number;
  supervisor_percent: number;
  worker_percent: number;
  contractor_percent: number;
  has_parsed_shares: boolean;
}

export interface AgentPrecedentMatchResult {
  experience: AnonymizedExperienceEntry;
  similarity_percent: number;
  tfidf_score: number;
  matched_signals: string[];
  personalized_clause_for_case: string;
  suggested_fault_summary: string;
  parsed_fault_shares: ParsedFaultDistribution;
}

export interface AgentLegalKbMatchResult {
  law: TemporalLegalEntry;
  relevance_percent: number;
  matched_keywords: string[];
  injectable_legal_clause: string;
}

export interface AgentSixCategoryDocStatus {
  category: DocumentCategoryKey;
  label: string;
  total_count: number;
  verified_count: number;
  disputed_count: number;
  status: "complete" | "partial_or_disputed" | "missing";
  legal_consequence: string;
}

export interface AgentCrossExamFinding {
  id: string;
  severity: "critical" | "warning" | "verified";
  category_label: string;
  title: string;
  detailed_analysis: string;
  evidence_comparison: string;
  legal_citation: string;
  injectable_clause: string;
}

export interface AgentCounterPartyRebuttal {
  id: string;
  source:
    | "employer_fault_over_50_missing_art95"
    | "learned_experience"
    | "employer_statement_trigger"
    | "case_category_defense";
  predicted_objection_title: string;
  counterparty_claim_summary: string;
  vulnerability_level: "critical" | "high" | "medium";
  expert_rebuttal_reasoning: string;
  legal_basis: string[];
  injectable_rebuttal_clause: string;
  is_covered_in_current_opinion?: boolean;
}

export interface AgentExtractedCaseFacts {
  detected_worker_name?: string;
  detected_national_id?: string;
  detected_employer_name?: string;
  detected_workshop_code?: string;
  detected_job_title?: string;
  detected_start_date?: string;
  detected_end_date?: string;
  detected_accident_date?: string;
  detected_monthly_wage_rial?: number;
  detected_radiation_percent?: number;
  detected_overtime_hours_monthly?: number;
  detected_category: LaborAppraisalCase["case_category"];
  detected_accident_type?: AccidentTypeKey;
  synthesized_worker_statement: string;
  synthesized_employer_statement: string;
  generated_claim_periods: YearlyClaimPeriod[];
  generated_accident_data?: AccidentSceneReconstruction;
  extraction_logs: string[];
}

/**
 * تبدیل تاریخ شمسی (مثلاً ۱۴۰۴/۰۶/۱۵) به عدد ۸ رقمی قابل مقایسه ریاضی (14040615)
 */
export function shamsiDateToComparableNumber(shamsiStr?: string): number | null {
  const clean = enNum(shamsiStr || "").trim();
  const m = clean.match(/(1[34]\d{2})[/\-.\s]+(\d{1,2})[/\-.\s]+(\d{1,2})/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Math.min(12, Math.max(1, Number(m[2])));
  const d = Math.min(31, Math.max(1, Number(m[3])));
  return y * 10000 + mo * 100 + d;
}

/**
 * استخراج درصدهای تقصیر کارفرما، سرپرست، پیمانکار و کارگر از رشته خلاصه تقصیر بانک تجارب
 */
export function parseFaultSharesFromSummaryText(summaryText: string): ParsedFaultDistribution {
  const norm = enNum(summaryText || "");
  const extractPct = (pattern: RegExp): number => {
    const m = norm.match(pattern);
    return m ? Math.min(100, Math.max(0, Number(m[1]) || 0)) : 0;
  };

  const employerPct = extractPct(/کارفرما[^|،:\d]*[:：]?\s*(\d{1,3})\s*[%٪]/);
  const supervisorPct = extractPct(/(?:سرپرست|مسئول\s*فنی|مسئول\s*ایمنی|مسئول\s*تأسیسات)[^|،:\d]*[:：]?\s*(\d{1,3})\s*[%٪]/);
  const contractorPct = extractPct(/پیمانکار[^|،:\d]*[:：]?\s*(\d{1,3})\s*[%٪]/);
  const workerPct = extractPct(/کارگر[^|،:\d]*[:：]?\s*(\d{1,3})\s*[%٪]/);

  const total = employerPct + supervisorPct + contractorPct + workerPct;
  if (total > 0) {
    return {
      employer_percent: employerPct,
      supervisor_percent: supervisorPct,
      worker_percent: workerPct,
      contractor_percent: contractorPct,
      has_parsed_shares: true,
    };
  }
  return {
    employer_percent: 70,
    supervisor_percent: 20,
    worker_percent: 10,
    contractor_percent: 0,
    has_parsed_shares: false,
  };
}

/**
 * اعمال خودکار درصدهای تقصیر استخراج‌شده از سابقه مشابه بر روی ماتریس عوامل سببیت پرونده
 */
export function applyPrecedentFaultSharesToAccidentData(
  currentAccident: AccidentSceneReconstruction | undefined,
  parsedShares: ParsedFaultDistribution,
  precedentTitle: string,
  citedRegulations: string[]
): AccidentSceneReconstruction {
  const baseAccident: AccidentSceneReconstruction = currentAccident || {
    accident_date: "۱۴۰۴/۰۶/۱۵",
    accident_time: "۱۰:۳۰",
    accident_type: "fall_from_height",
    location_details: "محل کارگاه موضوع پرونده",
    equipment_involved: "تجهیزات کارگاهی مرتبط با حادثه",
    environmental_conditions: "شرایط کارگاهی نیازمند ایمن‌سازی",
    machine_guard_status: "نداشت / باز شده بود",
    safety_training_documented: false,
    ppe_delivered_documented: false,
    ppe_used_by_worker: false,
    work_permit_issued: false,
    labor_inspector_summary: `تطبیق‌یافته با الگوی سابقه کارشناسی: ${precedentTitle}`,
    forensic_medical_summary: "گواهی پزشکی قانونی پیوست پرونده",
    injury_outcome: "شکستگی و ازکارافتادگی موقت",
    factors: [],
  };

  const updatedFactors: AccidentFactorAnalysis[] = [
    {
      factor_code: "employer_omission",
      factor_title: "عدم ایمن‌سازی محیط کار و نقص تجهیزات حفاظتی (تکلیف آمره کارفرما)",
      attributed_party: "کارفرما",
      level1_violation_exists: parsedShares.employer_percent > 0,
      level2_causally_linked: parsedShares.employer_percent > 0,
      level3_impact_weight: parsedShares.employer_percent,
      violated_legal_articles:
        citedRegulations.length > 0 ? citedRegulations : ["مواد ۸۵، ۹۱ و ۹۵ قانون کار"],
      arguments_for: `تطبیق با سابقه کارشناسی مشابه (${precedentTitle}) و احراز رابطه سببیت مستقیم`,
      arguments_against: "صرف تحویل وسیله بدون نظارت و ایمن‌سازی محیط رافع مسئولیت نیست (تبصره ۲ ماده ۹۵)",
      suggested_share_percent: parsedShares.employer_percent,
      causal_explanation: "فقدان ایمن‌سازی فنی در کانون خطر علت اصلی بروز حادثه بوده است.",
    },
    {
      factor_code: "hse_supervisor_fault",
      factor_title: "عدم نظارت مستمر کارگاهی و عدم صدور پرمیت ایمنی",
      attributed_party: "مسئول ایمنی / سرپرست کارگاه",
      level1_violation_exists: parsedShares.supervisor_percent > 0,
      level2_causally_linked: parsedShares.supervisor_percent > 0,
      level3_impact_weight: parsedShares.supervisor_percent,
      violated_legal_articles: ["ماده ۹۵ قانون کار و آیین‌نامه ایمنی مربوطه"],
      arguments_for: "قصور در نظارت مستمر بر استمرار رعایت ضوابط ایمنی در حین کار",
      arguments_against: "تبعیت از دستورات تولیدی کارفرما",
      suggested_share_percent: parsedShares.supervisor_percent,
      causal_explanation: "عدم توقف عملیات ناایمن توسط سرپرست کارگاه در زنجیره علیت مؤثر بوده است.",
    },
    {
      factor_code: "worker_negligence",
      factor_title: "بی‌احتیاطی و عدم توجه کافی کارگر به مخاطرات محیطی",
      attributed_party: "کارگر حادثه‌دیده",
      level1_violation_exists: parsedShares.worker_percent > 0,
      level2_causally_linked: parsedShares.worker_percent > 0,
      level3_impact_weight: parsedShares.worker_percent,
      violated_legal_articles: ["ذیل ماده ۹۱ قانون کار"],
      arguments_for: "عدم رعایت کامل احتیاط فردی در نزدیک شدن به نقطه خطر",
      arguments_against: "فقدان آموزش مستند و نبود حفاظ فیزیکی ایمن در کارگاه",
      suggested_share_percent: parsedShares.worker_percent,
      causal_explanation:
        parsedShares.worker_percent > 0
          ? "سهم فرعی ناشی از عدم احتیاط فردی در حین انجام کار."
          : "کارگر حادثه‌دیده در وقوع این نقص فنی پنهان فاقد تقصیر مؤثر بوده است.",
    },
  ];

  if (parsedShares.contractor_percent > 0) {
    updatedFactors.push({
      factor_code: "equipment_defect",
      factor_title: "قصور پیمانکار فرعی در تأمین تجهیزات ایمن",
      attributed_party: "پیمانکار / سازنده تجهیزات",
      level1_violation_exists: true,
      level2_causally_linked: true,
      level3_impact_weight: parsedShares.contractor_percent,
      violated_legal_articles: ["ماده ۱۳ قانون کار"],
      arguments_for: "مسئولیت اجرایی پیمانکار در ایمنی پرسنل تحت امر",
      arguments_against: "نظارت عالیه با کارفرمای اصلی است",
      suggested_share_percent: parsedShares.contractor_percent,
      causal_explanation: "عدم رعایت الزامات ایمنی توسط پیمانکار اجرایی.",
    });
  }

  return {
    ...baseAccident,
    factors: updatedFactors,
  };
}

/**
 * ۱. محاسبه پروفایل حافظه و بلوغ یادگیری سبک نگارش کارشناس
 */
export function computeExpertStyleMemoryProfile(
  experiences: AnonymizedExperienceEntry[],
  allCases: LaborAppraisalCase[]
): ExpertStyleMemoryProfile {
  const activeExps = experiences.filter((e) => e.use_in_ai_training !== false);
  const manualCount = activeExps.filter((e) => e.is_manual_training).length;
  const approvedCasesCount = allCases.filter((c) => c.status === "expert_approved").length;

  const effectiveUnits = activeExps.length * 3 + approvedCasesCount * 4 + manualCount * 2;
  const stylePercent = Math.min(96, Math.round(68 + Math.min(28, effectiveUnits * 1.15)));

  let maturityLabel = "در حال یادگیری اولیه سبک کارشناس";
  if (stylePercent >= 90) {
    maturityLabel = "تسلط کامل بر ادبیات، ترمینولوژی و سبک استدلال کارشناس (۹۰٪+ تطابق)";
  } else if (stylePercent >= 80) {
    maturityLabel = "همگرایی بالا با سبک نگارش و رد دفاعیات کارشناس";
  } else if (stylePercent >= 74) {
    maturityLabel = "حافظه فعال و آماده پیش‌نویس‌سازی هوشمند";
  }

  const regCounts = new Map<string, number>();
  for (const exp of activeExps) {
    for (const reg of exp.cited_regulations) {
      const cleaned = reg.trim();
      if (cleaned) {
        regCounts.set(cleaned, (regCounts.get(cleaned) || 0) + 1);
      }
    }
  }

  const topRegulations = Array.from(regCounts.entries())
    .map(([regulation, count]) => ({ regulation, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    total_active_experiences: activeExps.length,
    manual_training_count: manualCount,
    approved_cases_count: approvedCasesCount,
    style_adaptation_percent: stylePercent,
    maturity_level_label: maturityLabel,
    top_cited_regulations: topRegulations,
    learned_clause_templates_count: activeExps.filter((e) => e.reusable_clause_template?.trim().length > 15).length,
    expert_signature_tone:
      "ادبیات رسمی حقوقی-فنی دادگستری، تفکیک صریح لایه مستندات از اظهارات، استناد توأمان به مواد آمره قانون کار و آیین‌نامه‌های شورای عالی حفاظت فنی و آرای وحدت رویه دیوان عدالت اداری",
  };
}

/**
 * توکنایزر و محاسبه امتیاز شباهت واژگانی TF-IDF فارسی میان متن پرونده و اسناد بانک تجارب / قوانین
 */
const PERSIAN_LEGAL_STOPWORDS = new Set([
  "در", "به", "از", "با", "که", "این", "آن", "را", "برای", "شده", "شود", "بوده", "است", "های", "ها", "یا", "بر", "تا", "هم", "می", "ای", "هر",
]);

function extractPersianLegalTokens(text: string): string[] {
  return faNum(text || "")
    .replace(/[،؛:.!؟()"'«»\[\]\-_\/\\]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !PERSIAN_LEGAL_STOPWORDS.has(w));
}

function computePersianTfIdfSimilarity(
  queryText: string,
  docText: string,
  corpusDocs: string[]
): { tfidfScore: number; topSharedTerms: string[] } {
  const queryTokens = extractPersianLegalTokens(queryText);
  const docTokens = extractPersianLegalTokens(docText);
  if (queryTokens.length === 0 || docTokens.length === 0) {
    return { tfidfScore: 0, topSharedTerms: [] };
  }

  const docTermFreq = new Map<string, number>();
  for (const t of docTokens) {
    docTermFreq.set(t, (docTermFreq.get(t) || 0) + 1);
  }

  const N = Math.max(1, corpusDocs.length);
  const sharedWeights: { term: string; weight: number }[] = [];
  const seenQueryTerms = new Set<string>(queryTokens);

  for (const term of seenQueryTerms) {
    const tf = docTermFreq.get(term) || 0;
    if (tf > 0) {
      let df = 0;
      for (const cDoc of corpusDocs) {
        if (cDoc.includes(term)) df += 1;
      }
      const idf = Math.log(1 + N / Math.max(1, df));
      // وزن‌دهی مضاعف به اصطلاحات کلیدی حقوق کار و ایمنی
      const domainBoost =
        /^(اشعه|پرتو|سقوط|داربست|پرس|برق|ارتینگ|حفاظ|۹۵|۹۱|۸۵|۱۴۸|۱۹۲|طناب|کمربند|پیمانکار|دیوان)$/.test(
          term
        )
          ? 2.2
          : 1.0;
      const w = (1 + Math.log(tf)) * idf * domainBoost;
      sharedWeights.push({ term, weight: w });
    }
  }

  sharedWeights.sort((a, b) => b.weight - a.weight);
  const rawSum = sharedWeights.reduce((acc, item) => acc + item.weight, 0);
  const normalizedScore = Math.min(35, Math.round(rawSum * 2.4));

  return {
    tfidfScore: normalizedScore,
    topSharedTerms: sharedWeights.slice(0, 5).map((s) => s.term),
  };
}

/**
 * ۲-الف. ایجنت تطبیق سوابق با الگوریتم TF-IDF فارسی + استخراج درصد تقصیر قابل اعمال در پرونده
 */
export function matchPrecedentsAndStyleForCase(
  activeCase: LaborAppraisalCase,
  experiences: AnonymizedExperienceEntry[]
): AgentPrecedentMatchResult[] {
  const activeExps = experiences.filter((e) => e.use_in_ai_training !== false);
  const caseTextPool = [
    activeCase.title,
    activeCase.referral_subject,
    activeCase.worker_job_title,
    activeCase.worker_statements,
    activeCase.employer_statements,
    activeCase.accident_data?.location_details || "",
    activeCase.accident_data?.equipment_involved || "",
    activeCase.accident_data?.labor_inspector_summary || "",
  ].join(" ");

  const corpusStrings = activeExps.map(
    (e) =>
      `${e.category} ${e.title} ${e.summary_facts_anonymized} ${e.causation_and_legal_reasoning} ${e.reusable_clause_template} ${e.cited_regulations.join(" ")}`
  );

  const hasRadiation =
    activeCase.claim_periods.some((p) => p.is_radiation_worker) ||
    caseTextPool.includes("اشعه") ||
    caseTextPool.includes("پرتو");
  const hasAccident = Boolean(activeCase.accident_data);
  const accType = activeCase.accident_data?.accident_type;

  const results: AgentPrecedentMatchResult[] = activeExps.map((exp, idx) => {
    let score = 28;
    const signals: string[] = [];

    const { tfidfScore, topSharedTerms } = computePersianTfIdfSimilarity(
      caseTextPool,
      corpusStrings[idx],
      corpusStrings
    );
    score += tfidfScore;

    // تطبیق دسته‌بندی حادثه یا مطالبات
    if (
      hasAccident &&
      accType === "fall_from_height" &&
      (exp.category.includes("سقوط") || exp.title.includes("ارتفاع") || exp.title.includes("داربست"))
    ) {
      score += 36;
      signals.push("تطابق مستقیم نوع حادثه: سقوط از ارتفاع / داربست");
    } else if (
      hasAccident &&
      accType === "machinery_entanglement" &&
      (exp.category.includes("پرس") ||
        exp.category.includes("دستگاه") ||
        exp.title.includes("پرس") ||
        exp.title.includes("حفاظ"))
    ) {
      score += 36;
      signals.push("تطابق مستقیم نوع حادثه: نقص حفاظ ماشین‌آلات صنعتی و پرس");
    } else if (
      hasAccident &&
      accType === "electrocution" &&
      (exp.category.includes("برق") || exp.title.includes("برق") || exp.title.includes("ارت"))
    ) {
      score += 36;
      signals.push("تطابق مستقیم نوع حادثه: برق‌گرفتگی و نقص سیستم ارتینگ/RCD");
    } else if (
      hasAccident &&
      accType === "crane_hoist" &&
      (exp.category.includes("جرثقیل") || exp.title.includes("جرثقیل") || exp.title.includes("بالابر"))
    ) {
      score += 35;
      signals.push("تطابق مستقیم نوع حادثه: جرثقیل و تجهیزات بالابر");
    } else if (
      hasAccident &&
      accType === "forklift_vehicle" &&
      (exp.category.includes("لیفتراک") || exp.title.includes("لیفتراک"))
    ) {
      score += 35;
      signals.push("تطابق مستقیم نوع حادثه: لیفتراک و ماشین‌آلات کارگاهی");
    } else if (
      hasAccident &&
      accType === "confined_space" &&
      (exp.category.includes("فضای بسته") || exp.title.includes("مخزن") || exp.title.includes("خفگی"))
    ) {
      score += 35;
      signals.push("تطابق مستقیم نوع حادثه: فضای بسته و فقدان تجهیزات ایمنی");
    }

    if (hasRadiation && (exp.category.includes("اشعه") || exp.title.includes("اشعه") || exp.title.includes("پرتو"))) {
      score += 38;
      signals.push("تطابق مستقیم موضوع: فوق‌العاده کار با اشعه (ماده ۲۰) و مخرج ۱۹۲ ساعت");
    }

    if (
      activeCase.case_category !== "workplace_accident" &&
      (exp.category.includes("مزدی") || exp.category.includes("۱۴۸") || exp.title.includes("بیمه"))
    ) {
      score += 26;
      signals.push("تطابق موضوع مطالبات مزدی و ماده ۱۴۸ قانون کار");
    }

    if (topSharedTerms.length > 0) {
      signals.push(`کلیدواژه‌های TF-IDF مشترک: «${topSharedTerms.join("، ")}»`);
    }

    if (exp.is_manual_training) {
      score += 7;
      signals.push("ثبت دستی کارشناس در بانک تجارب (دارای اولویت یادگیری)");
    }

    const finalSimilarity = Math.min(98, Math.max(40, score));
    if (signals.length === 0) {
      signals.push("شباهت ساختاری در ادبیات استناد به مواد آمره قانون کار");
    }

    const rawClause = exp.reusable_clause_template || exp.causation_and_legal_reasoning;
    const personalized = rawClause
      .replace(/\[کارگر_شاکی\]/g, `کارگر شاکی (${activeCase.worker_name})`)
      .replace(/\[کارفرما_خوانده\]/g, `کارفرما (${activeCase.employer_name})`)
      .replace(/\[کلاسه_پرونده\]/g, activeCase.case_code);

    const contextualizedClause = `با امعان نظر به مستندات پرونده کلاسه ${activeCase.case_code} له/علیه «${activeCase.worker_name}» و کارفرما «${activeCase.employer_name}» و به استناد ${exp.cited_regulations.join(" و ")}؛ ${personalized}`;

    return {
      experience: exp,
      similarity_percent: finalSimilarity,
      tfidf_score: tfidfScore,
      matched_signals: signals.slice(0, 4),
      personalized_clause_for_case: faNum(contextualizedClause),
      suggested_fault_summary: faNum(exp.fault_distribution_summary),
      parsed_fault_shares: parseFaultSharesFromSummaryText(exp.fault_distribution_summary),
    };
  });

  return results.sort((a, b) => b.similarity_percent - a.similarity_percent);
}

/**
 * ۲-ب. تطبیق همزمان پرونده با «بانک قوانین، آیین‌نامه‌های حفاظت فنی و آرای دیوان عدالت اداری» با امتیازدهی TF-IDF
 */
export function matchApplicableLegalKbWithTfIdf(
  activeCase: LaborAppraisalCase,
  legalKb: TemporalLegalEntry[]
): AgentLegalKbMatchResult[] {
  const minYear =
    activeCase.claim_periods.length > 0
      ? Math.min(...activeCase.claim_periods.map((p) => p.year))
      : 1398;
  const maxYear =
    activeCase.claim_periods.length > 0
      ? Math.max(...activeCase.claim_periods.map((p) => p.year))
      : 1405;

  const caseTextPool = [
    activeCase.title,
    activeCase.referral_subject,
    activeCase.worker_job_title,
    activeCase.worker_statements,
    activeCase.employer_statements,
    activeCase.accident_data?.equipment_involved || "",
    activeCase.accident_data?.labor_inspector_summary || "",
  ].join(" ");

  const hasRadiation =
    activeCase.claim_periods.some((p) => p.is_radiation_worker) ||
    caseTextPool.includes("اشعه") ||
    caseTextPool.includes("پرتو");
  const hasAccident = Boolean(activeCase.accident_data);

  const validLaws = legalKb.filter((law) => {
    const timeValid =
      law.effective_from_year <= maxYear &&
      (law.effective_to_year === null || law.effective_to_year >= minYear);
    return timeValid;
  });

  const corpus = validLaws.map(
    (l) => `${l.code_or_number} ${l.title} ${l.key_articles_text} ${(l.tags || []).join(" ")}`
  );

  return validLaws
    .map((law, idx) => {
      const { tfidfScore, topSharedTerms } = computePersianTfIdfSimilarity(
        caseTextPool,
        corpus[idx],
        corpus
      );
      let score = 45 + tfidfScore;
      if (law.doc_type === "radiation_law" && hasRadiation) score += 35;
      if (law.doc_type === "safety_regulation" && hasAccident) score += 30;
      if (law.doc_type === "court_ruling" && hasRadiation) score += 28;
      if (law.doc_type === "labor_law") score += 22;

      const relevance = Math.min(99, score);
      return {
        law,
        relevance_percent: relevance,
        matched_keywords:
          topSharedTerms.length > 0 ? topSharedTerms : (law.tags || []).slice(0, 3),
        injectable_legal_clause: faNum(
          `به استناد ${law.code_or_number} (${law.title} — مصوب ${law.approval_date_jalali} ${law.issuing_authority})؛ ${law.key_articles_text}`
        ),
      };
    })
    .sort((a, b) => b.relevance_percent - a.relevance_percent);
}

/**
 * ۳-الف. بررسی وضعیت تکمیل و اصالت هر ۶ دسته مدرک استاندارد پرونده
 */
export function evaluateSixDocumentCategoriesChecklist(
  activeCase: LaborAppraisalCase
): AgentSixCategoryDocStatus[] {
  const categories: { key: DocumentCategoryKey; consequenceIfMissing: string }[] = [
    {
      key: "employment_relation",
      consequenceIfMissing:
        "در صورت نبود قرارداد کتبی، احراز رابطه کارگری و کارفرمایی بر مبنای قرائن، لیست بیمه، واریزهای بانکی و شهادت شهود (ماده ۷ قانون کار) صورت می‌گیرد.",
    },
    {
      key: "financial",
      consequenceIfMissing:
        "بار اثبات پرداخت حقوق و مزایا بر عهده کارفرماست؛ فقدان فیش حقوقی یا رسید بانکی موجب بقای دین کارفرما نسبت به مطالبات قانونی می‌گردد.",
    },
    {
      key: "insurance",
      consequenceIfMissing:
        "فقدان لیست بیمه یا کسری روزهای ارسالی نسبت به کارکرد واقعی، موجب الزام کارفرما به واریز حق بیمه طبق ماده ۱۴۸ قانون کار می‌شود.",
    },
    {
      key: "judicial_labor",
      consequenceIfMissing:
        "لازم است تصویر قرار کارشناسی یا دادخواست شاکی جهت تطبیق حدود صلاحیت و موضوع ارجاع در پرونده درج گردد.",
    },
    {
      key: "accident",
      consequenceIfMissing:
        activeCase.accident_data
          ? "در پرونده‌های حادثه ناشی از کار، گزارش بازرس کار و گواهی پزشکی قانونی رکن اصلی احراز صدمه و مکانیسم حادثه است."
          : "این پرونده فاقد موضوع حادثه ناشی از کار است (غیرضروری).",
    },
    {
      key: "safety_hse",
      consequenceIfMissing:
        "فقدان گواهی آموزش ایمنی، پرمیت کار یا رسید معتبر تحویل PPE پیش از حادثه، مانع استناد کارفرما به معافیت تبصره ۲ ماده ۹۵ قانون کار است.",
    },
  ];

  return categories.map((c) => {
    const docs = activeCase.documents.filter((d) => d.category === c.key);
    const verifiedCount = docs.filter((d) => d.verified).length;
    const disputedCount = docs.length - verifiedCount;
    let status: AgentSixCategoryDocStatus["status"] = "missing";
    if (docs.length > 0 && disputedCount === 0) status = "complete";
    else if (docs.length > 0) status = "partial_or_disputed";

    return {
      category: c.key,
      label: getDocumentCategoryLabel(c.key),
      total_count: docs.length,
      verified_count: verifiedCount,
      disputed_count: disputedCount,
      status,
      legal_consequence: c.consequenceIfMissing,
    };
  });
}

/**
 * ۳-ب. ایجنت ممیز اسناد و کشف تناقض تاریخ (مقایسه ریاضی تاریخ تحویل PPE با تاریخ حادثه)، بیمه، فیش حقوقی و جداول ۴۰ ساله
 */
export function runAgentCrossExaminationAudit(
  activeCase: LaborAppraisalCase,
  wageTables: StatutoryWageYearRow[]
): AgentCrossExamFinding[] {
  const findings: AgentCrossExamFinding[] = [];
  const wageMap = new Map<number, StatutoryWageYearRow>();
  for (const row of wageTables) {
    wageMap.set(row.year, row);
  }

  // ۱. ممیزی ریاضی تاریخ اسناد ایمنی/آموزش/PPE با تاریخ وقوع حادثه
  if (activeCase.accident_data) {
    const acc = activeCase.accident_data;
    const accDateNum = shamsiDateToComparableNumber(acc.accident_date);
    const hseDocs = activeCase.documents.filter((d) => d.category === "safety_hse");

    // مقایسه عددبه‌عدد تاریخ تک‌تک اسناد ایمنی با تاریخ وقوع حادثه
    for (const hDoc of hseDocs) {
      const docDateNum = shamsiDateToComparableNumber(hDoc.doc_date);
      if (accDateNum && docDateNum && docDateNum > accDateNum) {
        findings.push({
          id: `audit-postdated-ppe-${hDoc.id}`,
          severity: "critical",
          category_label: "کشف تناقض ریاضی تاریخ سند ایمنی با تاریخ حادثه",
          title: `تاریخ سند ایمنی «${hDoc.title}» (${faNum(hDoc.doc_date)}) مؤخر بر تاریخ وقوع حادثه (${faNum(acc.accident_date)}) است!`,
          detailed_analysis: `موتور ممیز تاریخ شمسی کشف نمود که سند «${hDoc.title}» در تاریخ ${faNum(hDoc.doc_date)} تنظیم شده که از نظر ریاضی بعد از تاریخ وقوع حادثه (${faNum(acc.accident_date)}) می‌باشد. اسناد تحویل وسایل حفاظت فردی یا آموزش که پس از وقوع حادثه تنظیم یا تاریخ‌گذاری شده باشند، در اثبات ایفای تکلیف پیشگیرانه کارفرما در لحظه حادثه فاقد اعتبار کارشناسی هستند.`,
          evidence_comparison: `تاریخ سند ایمنی: ${faNum(hDoc.doc_date)} > تاریخ وقوع حادثه: ${faNum(acc.accident_date)} (تنظیم پس از واقعه)`,
          legal_citation: "مواد ۹۱ و ۹۵ قانون کار و اصول ممیزی اصالت زمانی اسناد",
          injectable_clause: faNum(
            `در ممیزی زمانی مستندات ابرازی مشاهده گردید که تاریخ سند «${hDoc.title}» (${hDoc.doc_date}) مؤخر بر تاریخ وقوع حادثه (${acc.accident_date}) می‌باشد؛ لذا سند مذکور مثبت تحویل وسیله حفاظت فردی یا ارائه آموزش ایمنی پیش از وقوع حادثه نبوده و رافع مسئولیت کارفرما به استناد تبصره ۲ ماده ۹۵ قانون کار نمی‌باشد.`
          ),
        });
      }
    }

    if (acc.machine_guard_status !== "سالم و فعال") {
      findings.push({
        id: "audit-guard-defect",
        severity: "critical",
        category_label: "ممیزی فنی صحنه حادثه و ماشین‌آلات",
        title: `احراز نقص حفاظ فنی در زمان وقوع حادثه (${acc.machine_guard_status})`,
        detailed_analysis: `در بازسازی صحنه حادثه مورخ ${acc.accident_date} بر روی «${acc.equipment_involved}»، وضعیت حفاظ ایمنی «${acc.machine_guard_status}» ثبت شده است. طبق رویه مستمر کارشناسی، نقص یا غیرفعال بودن حفاظ ایمنی در لحظه حادثه، زنجیره سببیت را مستقیماً به تکلیف آمره کارفرما در ایمن‌سازی محیط کار متصل می‌نماید.`,
        evidence_comparison: `گزارش بازرس کار («${acc.labor_inspector_summary.slice(0, 90)}...») در مقابل ادعای کارفرما مبنی بر ایمن بودن کارگاه`,
        legal_citation: "مواد ۸۵، ۹۱ و ۹۵ قانون کار و آیین‌نامه ایمنی مربوطه شورای عالی حفاظت فنی",
        injectable_clause: faNum(
          `نظر به اینکه در زمان وقوع حادثه مورخ ${acc.accident_date}، وضعیت حفاظتی «${acc.equipment_involved}» در حالت «${acc.machine_guard_status}» قرار داشته است، تکلیف آمره کارفرما موضوع مواد ۸۵ و ۹۱ قانون کار در ایمن‌سازی کانون خطر ایفا نگردیده و رابطه سببیت مستقیم میان نقص حفاظ فنی و بروز صدمه (${acc.injury_outcome}) محرز است.`
        ),
      });
    }

    if (!acc.safety_training_documented || !acc.ppe_delivered_documented || hseDocs.length === 0) {
      findings.push({
        id: "audit-ppe-training-gap",
        severity: "critical",
        category_label: "ممیزی اسناد HSE و تبصره ۲ ماده ۹۵",
        title: "عدم تحقق شروط سه‌گانه تبصره ۲ ماده ۹۵ قانون کار (فقدان مستند آموزش یا تحویل مؤثر PPE)",
        detailed_analysis: `وضعیت مستندات آموزش ایمنی: «${acc.safety_training_documented ? "موجود" : "فاقد مستند"}» | رسید تحویل PPE: «${acc.ppe_delivered_documented ? "موجود" : "فاقد مستند"}» | مجوز کار (Permit): «${acc.work_permit_issued ? "صادرشده" : "صادرنشده"}». بدون ارائه توأمان گواهی آموزش تخصصی، رسید تحویل وسیله حفاظت فردی متناسب و مستند نظارت مستمر سرپرست کارگاه، استناد کارفرما به تبصره ۲ ماده ۹۵ فاقد وجاهت کارشناسی است.`,
        evidence_comparison: `تعداد اسناد ایمنی معتبر در پرونده: ${faNum(hseDocs.filter((d) => d.verified).length)} سند تأییدشده`,
        legal_citation: "مواد ۹۱ و ۹۵ قانون کار (به‌ویژه شروط سه‌گانه تبصره ۲ ماده ۹۵)",
        injectable_clause: faNum(
          `به استناد ماده ۹۱ و تبصره ۲ ماده ۹۵ قانون کار، رافع مسئولیت بودن تحویل وسایل حفاظت فردی منوط به اثبات توأمان سه رکن «تهیه و تحویل وسیله استاندارد و قابل بهره‌برداری»، «آموزش عملی مستند نحوه استفاده» و «نظارت مستمر بر استمرار استفاده کارگر» می‌باشد که در مانحن‌فیه به دلیل فقدان مستندات کامل آموزش و نظارت کارگاهی، مسئولیت کارفرما به قوت خود باقی است.`
        ),
      });
    }

    const disputedHseDocs = hseDocs.filter((d) => !d.verified);
    if (disputedHseDocs.length > 0) {
      findings.push({
        id: "audit-disputed-hse-doc",
        severity: "warning",
        category_label: "کشف تناقض اصالت و تاریخ اسناد ایمنی",
        title: `وجود ${faNum(disputedHseDocs.length)} سند ایمنی دارای خدشه، بدون تاریخ معتبر یا مورد انکار طرف مقابل`,
        detailed_analysis: `اسناد «${disputedHseDocs.map((d) => d.title).join("، ")}» در وضعیت «عدم احراز اصالت» قرار دارند. در ممیزی کارشناسی، رسیدهای تحویل تجهیزات ایمنی که فاقد تاریخ دقیق پیش از حادثه (${acc.accident_date}) یا فاقد مشخصات فنی استاندارد باشند، مثبت ایفای تکلیف قانونی پیش از وقوع حادثه نیستند.`,
        evidence_comparison: `تاریخ حادثه: ${acc.accident_date} در مقایسه با تاریخ اسناد ابرازی: ${disputedHseDocs.map((d) => d.doc_date).join("، ")}`,
        legal_citation: "ماده ۹۱ قانون کار و اصول ممیزی مستندات کارشناسی",
        injectable_clause: faNum(
          `مستندات ابرازی کارفرما در بخش ایمنی (${disputedHseDocs.map((d) => d.title).join("، ")}) به لحاظ عدم احراز تاریخ تحویل قطعی پیش از وقوع حادثه مورخ ${acc.accident_date} و فقدان گواهی آموزش عملی متناظر، مثبت ایفای تعهدات پیشگیرانه کارفرما در زمان حادثه نمی‌باشد.`
        ),
      });
    }
  }

  // ۲. مقایسه متقاطع رقم حقوق مندرج در اسناد (`stated_monthly_wage`) با جدول ۴۰ ساله و ارقام دوره محاسباتی
  const docsWithWage = activeCase.documents.filter(
    (d) => typeof d.stated_monthly_wage === "number" && d.stated_monthly_wage > 0
  );
  if (docsWithWage.length >= 2) {
    const wages = docsWithWage.map((d) => d.stated_monthly_wage || 0);
    const minStated = Math.min(...wages);
    const maxStated = Math.max(...wages);
    if (maxStated - minStated > 1000000) {
      findings.push({
        id: "audit-doc-wage-mismatch",
        severity: "warning",
        category_label: "تعارض مبالغ مزدی میان فیش حقوقی، قرارداد و لیست بیمه",
        title: `مغایرت مبلغ دستمزد ماهانه مندرج در اسناد ابرازی (${faNum(minStated.toLocaleString("fa-IR"))} ریال تا ${faNum(maxStated.toLocaleString("fa-IR"))} ریال)`,
        detailed_analysis: `بین اسناد ابرازی پرونده (${docsWithWage.map((d) => `${d.title}: ${faNum((d.stated_monthly_wage || 0).toLocaleString("fa-IR"))} ریال`).join(" | ")}) اختلاف رقم به میزان ${faNum((maxStated - minStated).toLocaleString("fa-IR"))} ریال در ماه مشاهده می‌شود.`,
        evidence_comparison: docsWithWage
          .map((d) => `${d.title} (${faNum((d.stated_monthly_wage || 0).toLocaleString("fa-IR"))} ریال)`)
          .join(" ≠ "),
        legal_citation: "مواد ۳۴، ۳۶ و ۱۴۸ قانون کار",
        injectable_clause: faNum(
          `با توجه به مغایرت ارقام مزدی مندرج در اسناد ابرازی (${docsWithWage.map((d) => d.title).join(" و ")})، مبنای محاسبه استحقاقی کارگر بر اساس حداقل‌های آمره شورای عالی کار و مزد واقعی احرازشده لحاظ گردید و مابه‌التفاوت حق بیمه نیز مشمول ماده ۱۴۸ قانون کار می‌باشد.`
        ),
      });
    }
  }

  // ۳. ممیزی سنواتی جدول ۴۰ ساله دستمزد، حق اشعه و کسری بیمه ماده ۱۴۸
  for (const period of activeCase.claim_periods) {
    const statutory = wageMap.get(period.year);
    const totalClaimedDays = Math.round(period.months_worked * 30);
    const missingInsDays = Math.max(0, totalClaimedDays - period.insurance_days_reported);

    if (missingInsDays > 0) {
      findings.push({
        id: `audit-ins-gap-${period.year}`,
        severity: "critical",
        category_label: `ممیزی بیمه‌ای سال ${faNum(period.year)} (ماده ۱۴۸)`,
        title: `تعارض کارکرد واقعی با لیست بیمه تأمین اجتماعی در سال ${faNum(period.year)} (${faNum(missingInsDays)} روز کسری)`,
        detailed_analysis: `بر اساس اسناد رابطه کاری و حضور و غیاب، کارگر در سال ${faNum(period.year)} به مدت ${faNum(period.months_worked)} ماه (${faNum(totalClaimedDays)} روز) اشتغال داشته اما در سابقه بیمه تأمین اجتماعی صرفاً ${faNum(period.insurance_days_reported)} روز گزارش شده است.`,
        evidence_comparison: `کارکرد مستند: ${faNum(totalClaimedDays)} روز ≠ لیست بیمه ارسالی کارفرما: ${faNum(period.insurance_days_reported)} روز`,
        legal_citation: "ماده ۱۴۸ قانون کار و مواد ۳۰، ۳۶ و ۳۹ قانون تأمین اجتماعی",
        injectable_clause: faNum(
          `در سال ${period.year} علی‌رغم احراز اشتغال مستمر کارگر به مدت ${period.months_worked} ماه (${totalClaimedDays} روز)، کارفرما صرفاً نسبت به ارسال لیست بیمه به مدت ${period.insurance_days_reported} روز اقدام نموده که به استناد ماده ۱۴۸ قانون کار، مکلف به تدارک و واریز حق بیمه ${missingInsDays} روز کارکرد جاافتاده به سازمان تأمین اجتماعی می‌باشد.`
        ),
      });
    }

    if (statutory && period.paid_base_monthly_rial < statutory.monthly_min_wage_30_rial) {
      const diffMonthly = statutory.monthly_min_wage_30_rial - period.paid_base_monthly_rial;
      findings.push({
        id: `audit-min-wage-${period.year}`,
        severity: "critical",
        category_label: `ممیزی حداقل مزد مصوب سال ${faNum(period.year)}`,
        title: `پرداخت مزد پایه کمتر از حداقل مصوب شورای عالی کار در سال ${faNum(period.year)}`,
        detailed_analysis: `مطابق جدول ۴۰ ساله مصوبات شورای عالی کار (${statutory.decree_reference})، حداقل مزد ماهانه در سال ${faNum(period.year)} مبلغ ${faNum(statutory.monthly_min_wage_30_rial.toLocaleString("fa-IR"))} ریال بوده اما مزد پایه پرداختی به کارگر ${faNum(period.paid_base_monthly_rial.toLocaleString("fa-IR"))} ریال ثبت شده است (کسری ماهانه: ${faNum(diffMonthly.toLocaleString("fa-IR"))} ریال).`,
        evidence_comparison: `حداقل مصوب سال ${faNum(period.year)}: ${faNum(statutory.monthly_min_wage_30_rial.toLocaleString("fa-IR"))} ریال > پرداختی کارفرما: ${faNum(period.paid_base_monthly_rial.toLocaleString("fa-IR"))} ریال`,
        legal_citation: `مواد ۸ و ۴۱ قانون کار و ${statutory.decree_reference}`,
        injectable_clause: faNum(
          `به موجب ماده ۸ و ۴۱ قانون کار، تعیین و پرداخت مزد کمتر از حداقل مصوب شورای عالی کار حتی با توافق طرفین باطل بوده و در سال ${period.year} مابه‌التفاوت مزد پایه پرداختی (${period.paid_base_monthly_rial.toLocaleString("fa-IR")} ریال) تا حداقل مصوب قانونی (${statutory.monthly_min_wage_30_rial.toLocaleString("fa-IR")} ریال) به نفع کارگر محاسبه گردید.`
        ),
      });
    }

    if (period.is_radiation_worker && period.paid_radiation_monthly_rial === 0) {
      const radPct = period.radiation_group === "A" ? 50 : 35;
      findings.push({
        id: `audit-radiation-${period.year}`,
        severity: "critical",
        category_label: `ممیزی فوق‌العاده اشعه سال ${faNum(period.year)}`,
        title: `عدم پرداخت فوق‌العاده کار با اشعه (${faNum(radPct)}٪) و اعمال مخرج ۱۹۲ ساعت در سال ${faNum(period.year)}`,
        detailed_analysis: `با وجود احراز اشتغال مستمر کارگر به عنوان پرتوکار در سال ${faNum(period.year)}، مبلغ پرداختی کارفرما بابت فوق‌العاده کار با اشعه صفر ریال بوده است. علاوه بر اصل فوق‌العاده اشعه، مخرج محاسبه نرخ ساعتی اضافه‌کاری پرتوکاران نیز بر اساس ۳۶ ساعت کار هفتگی معادل ۱۹۲ ساعت ماهانه (به‌جای ۲۲۰ ساعت) می‌باشد.`,
        evidence_comparison: `استحقاق قانونی اشعه: ${faNum(radPct)}٪ مستمر | پرداختی کارفرما در فیش: ۰ ریال`,
        legal_citation: "بندهای ۱ تا ۴ ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و آرای وحدت رویه ۱۴۶۷ و ۳۲۵ دیوان عدالت اداری",
        injectable_clause: faNum(
          `در سال ${period.year} با توجه به احراز پرتوکاری مستمر شاکی و عدم پرداخت فوق‌العاده کار با اشعه توسط کارفرما، به استناد ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و دادنامه‌های وحدت رویه ۱۴۶۷ الی ۱۴۷۰ و ۳۲۵ هیأت عمومی دیوان عدالت اداری، فوق‌العاده اشعه به میزان ${radPct}٪ به عنوان جزء مستمر مزدی به همراه اثر تبعی آن بر اضافه‌کاری (با مخرج ۱۹۲ ساعت)، سنوات و حق بیمه محاسبه گردید.`
        ),
      });
    }
  }

  // ۴. بررسی کفایت دسته‌های ۶گانه مستندات پرونده
  const presentCategories = new Set(activeCase.documents.map((d) => d.category));
  if (!presentCategories.has("financial")) {
    findings.push({
      id: "audit-missing-financial-docs",
      severity: "warning",
      category_label: "ممیزی کفایت مستندات مالی (دسته ۲ از ۶)",
      title: "فقدان فیش حقوقی یا پرینت واریز بانکی در فهرست اسناد پرونده",
      detailed_analysis:
        "در پرونده جاری سندی در طبقه «اسناد مالی (فیش حقوقی / پرینت بانکی)» ثبت نشده است. مطابق قاعده فقهی و حقوقی بار اثبات پرداخت (البینه علی المدعی)، بار اثبات پرداخت حقوق و مزایای قانونی بر عهده کارفرماست.",
      evidence_comparison: "اسناد مالی ابرازی کارفرما: ۰ مورد",
      legal_citation: "مواد ۳۷ و ۳۸ قانون کار و اصل بار اثبات ایفاء تعهد بر عهده مدعی پرداخت (کارفرما)",
      injectable_clause: faNum(
        `نظر به اینکه بار اثبات پرداخت حقوق، فوق‌العاده‌ها و مزایای قانونی از طریق ارائه فیش حقوقی امضاشده یا مستندات واریز بانکی متناظر بر عهده کارفرما می‌باشد، در موارد فقدان سند مثبته پرداخت، اصل بر بقای دین و استحقاق کارگر نسبت به مطالبات قانونی دوره اشتغال است.`
      ),
    });
  }

  if (findings.length === 0) {
    findings.push({
      id: "audit-all-clean",
      severity: "verified",
      category_label: "ممیزی جامع اسناد و جداول",
      title: "همخوانی کامل مستندات پرونده با جداول ۴۰ ساله مصوب شورای عالی کار",
      detailed_analysis: "کلیه اسناد و دوره‌های مالی ثبت‌شده بدون تناقض شکلی با جداول قانونی تطبیق یافتند.",
      evidence_comparison: "تطابق کامل اسناد با محاسبات",
      legal_citation: "مواد ۳۴، ۳۶ و ۱۴۸ قانون کار",
      injectable_clause: faNum(
        "کلیه مستندات ابرازی طرفین از حیث اصالت، تاریخ صدور و انطباق با مصوبات شورای عالی کار مورد ممیزی دقیق قرار گرفت و محاسبات بر مبنای اسناد متقن پرونده استخراج گردید."
      ),
    });
  }

  return findings;
}

/**
 * ۴. ایجنت پیش‌بینی اعتراض وکیل مقابل و رد دفاعیات کلیشه‌ای کارفرما
 * شامل قاعده طلایی: «اگر به کارفرما بالای ۵۰٪ تقصیر داده‌اید ولی در متن نظریه به تبصره ۲ ماده ۹۵ اشاره نکرده‌اید، احتمال اعتراض بالاست»
 */
export function predictCounterPartyObjectionsAndRebuttals(
  activeCase: LaborAppraisalCase,
  experiences: AnonymizedExperienceEntry[]
): AgentCounterPartyRebuttal[] {
  const rebuttals: AgentCounterPartyRebuttal[] = [];
  const empStatement = (activeCase.employer_statements || "").toLowerCase();
  const hasAccident = Boolean(activeCase.accident_data);
  const hasRadiation = activeCase.claim_periods.some((p) => p.is_radiation_worker);

  // بررسی متن فعلی بندهای تزریق‌شده و ماتریس حادثه برای کنترل ذکر شدن تبصره ۲ ماده ۹۵
  const currentOpinionClausesText = [
    ...(activeCase.agent_injected_clauses || []),
    ...(activeCase.accident_data?.factors.map(
      (f) => `${f.causal_explanation} ${f.arguments_for} ${f.arguments_against} ${f.violated_legal_articles.join(" ")}`
    ) || []),
  ].join(" ");

  const mentionsNote2Art95 =
    currentOpinionClausesText.includes("تبصره ۲ ماده ۹۵") ||
    currentOpinionClausesText.includes("تبصره 2 ماده 95") ||
    (activeCase.agent_injected_clauses || []).some((c) => c.includes("تبصره ۲ ماده ۹۵"));

  // محاسبه مجموع درصد تقصیر کارفرما در ماتریس فعلی پرونده
  let employerFaultPercent = 0;
  if (activeCase.accident_data) {
    const normalizedFactors = computeCausalFaultShares(activeCase.accident_data.factors);
    employerFaultPercent = normalizedFactors
      .filter((f) => f.attributed_party === "کارفرما")
      .reduce((acc, f) => acc + f.suggested_share_percent, 0);
  }

  // استخراج بند منتخب از بانک تجارب کارشناس در خصوص تبصره ۲ ماده ۹۵ (در صورت وجود)
  const matchingExpForArt95 = experiences.find(
    (e) =>
      e.use_in_ai_training !== false &&
      (e.reusable_clause_template.includes("تبصره ۲ ماده ۹۵") ||
        e.causation_and_legal_reasoning.includes("تبصره ۲ ماده ۹۵"))
  );

  // قاعده ۰ (قاعده ویژه ممیزی تقصیر > ۵۰٪ کارفرما بدون ذکر تبصره ۲ ماده ۹۵ در متن نظریه)
  if (hasAccident && employerFaultPercent > 50) {
    rebuttals.push({
      id: "reb-critical-over50-art95",
      source: "employer_fault_over_50_missing_art95",
      predicted_objection_title: !mentionsNote2Art95
        ? `هشدار بحرانی: سهم تقصیر کارفرما بالای ۵۰٪ (${faNum(employerFaultPercent)}٪) است اما بند رد دفاعیه «تبصره ۲ ماده ۹۵ قانون کار» هنوز به متن نهایی نظریه تزریق نشده است!`
        : `تأیید استحکام نظریه: سهم تقصیر کارفرما ${faNum(employerFaultPercent)}٪ است و استدلال «تبصره ۲ ماده ۹۵ قانون کار» نیز در نظریه پوشش داده شده است`,
      counterparty_claim_summary:
        "وقتی کارشناس رسمی بالای ۵۰٪ تقصیر به کارفرما منتسب می‌کند، اولین اقدام وکیل کارفرما در لایحه اعتراض به نظریه کارشناسی، استناد به «تبصره ۲ ماده ۹۵ قانون کار» و ادعای تحویل وسایل حفاظت فردی برای ارجاع پرونده به هیأت ۳ نفره کارشناسان است.",
      vulnerability_level: !mentionsNote2Art95 ? "critical" : "medium",
      expert_rebuttal_reasoning:
        "طبق تبصره ۲ ماده ۹۵ قانون کار، کارفرما تنها زمانی از مسئولیت بری می‌شود که وسایل حفاظت فردی را تهیه و در اختیار قرار داده باشد، آموزش مستند داده باشد و بر استفاده کارگر نظارت مستمر کرده باشد، ولی کارگر با وجود تمام این تمهیدات از آن استفاده نکرده باشد. درج صریح این استدلال در نظریه، راه اعتراض شکلی وکیل کارفرما را مسدود می‌کند.",
      legal_basis: [
        "تبصره ۱ و ۲ ماده ۹۵ قانون کار",
        "ماده ۹۱ قانون کار (الزام به تهیه، آموزش و نظارت)",
        "ماده ۸۵ قانون کار (تکلیف آمره ایمن‌سازی محیط کار)",
      ],
      injectable_rebuttal_clause: faNum(
        matchingExpForArt95
          ? matchingExpForArt95.reusable_clause_template
              .replace(/\[کارگر_شاکی\]/g, activeCase.worker_name)
              .replace(/\[کارفرما_خوانده\]/g, activeCase.employer_name)
          : `در خصوص تخصیص سهم تقصیر ${employerFaultPercent}٪ به کارفرما و پیشگیری از هرگونه شائبه استناد به تبصره ۲ ماده ۹۵ قانون کار؛ تصریح می‌گردد که معافیت موضوع تبصره ۲ ماده ۹۵ منوط به اثبات توأمان سه رکن «تهیه و استقرار تجهیزات حفاظتی استاندارد و قابل بهره‌برداری در کانون خطر»، «آموزش عملی مستند به کارگر» و «نظارت مستمر و مؤثر کارگاهی بر استفاده از تجهیزات» بوده و صرف ادعای تحویل وسیله فردی بدون ایمن‌سازی محیطی و نظارت مستمر، رافع مسئولیت قانونی کارفرما نمی‌باشد.`
      ),
      is_covered_in_current_opinion: mentionsNote2Art95,
    });
  }

  // ۱. دفاعیه کلیشه‌ای تبصره ۲ ماده ۹۵ (تحویل PPE و ادعای بی‌احتیاطی کارگر)
  if (
    hasAccident ||
    empStatement.includes("۹۵") ||
    empStatement.includes("کمربند") ||
    empStatement.includes("ایمنی") ||
    empStatement.includes("بی‌احتیاطی") ||
    empStatement.includes("مقصر")
  ) {
    rebuttals.push({
      id: "reb-art95-ppe",
      source: "employer_statement_trigger",
      predicted_objection_title:
        "اعتراض احتمالی کارفرما به استناد تبصره ۲ ماده ۹۵ قانون کار (تحویل وسایل ایمنی و ادعای بی‌احتیاطی کارگر)",
      counterparty_claim_summary:
        "وکیل کارفرما معمولاً با ارائه یک برگ رسید تحویل کمربند/کلاه/دستکش ایمنی یا ادعای بی‌توجهی کارگر، تقاضای معافیت کامل کارفرما از مسئولیت به استناد تبصره ۲ ماده ۹۵ قانون کار را مطرح می‌کند.",
      vulnerability_level: "high",
      expert_rebuttal_reasoning:
        "در دکترین کارشناسی رسمی روابط کار، تبصره ۲ ماده ۹۵ مشروط به تحقق توأمان ۳ شرط «تهیه وسیله استاندارد و قابل بهره‌برداری در صحنه»، «آموزش عملی مستند» و «نظارت مستمر بر استفاده» است. تحویل کمربند بدون نصب طناب عمر (Lifeline) یا تحویل دستکش در برابر دستگاه پرس فاقد حفاظ و چشمی، رافع مسئولیت کارفرما نیست.",
      legal_basis: [
        "مواد ۸۵، ۹۱ و تبصره ۲ ماده ۹۵ قانون کار",
        "ماده ۱۴ آیین‌نامه ایمنی کار در ارتفاع",
        "ماده ۶ آیین‌نامه ایمنی کار با ماشین‌آلات",
      ],
      injectable_rebuttal_clause: faNum(
        `در رد دفاعیه کارفرما دایر بر استناد به تبصره ۲ ماده ۹۵ قانون کار؛ خاطر نشان می‌سازد معافیت موضوع تبصره مرقوم منوط به اثبات توأمان سه رکن «تهیه و استقرار تجهیزات حفاظتی استاندارد و کارآمد در موضع خطر»، «آموزش عملی مستند به کارگر» و «نظارت مستمر و مؤثر سرپرست کارگاه بر رعایت ضوابط ایمنی» بوده و صرف وجود رسید تحویل البسه یا تجهیزات فردی بدون ایمن‌سازی محیطی و نظارت کارگاهی، رافع مسئولیت قانونی کارفرما نمی‌باشد.`
      ),
      is_covered_in_current_opinion: mentionsNote2Art95,
    });
  }

  // ۲. دفاعیه عدم درج حق اشعه در قرارداد کار یا پرداخت مبلغ توافقی ثابت
  if (
    hasRadiation ||
    empStatement.includes("قرارداد") ||
    empStatement.includes("توافقی") ||
    empStatement.includes("طبقه‌بندی") ||
    empStatement.includes("اشعه")
  ) {
    const mentionsArt20 =
      currentOpinionClausesText.includes("ماده ۲۰") || currentOpinionClausesText.includes("۱۴۶۷");
    rebuttals.push({
      id: "reb-radiation-contract",
      source: "employer_statement_trigger",
      predicted_objection_title:
        "دفاعیه کارفرما مبنی بر توافقی بودن حقوق قرارداد و عدم پیش‌بینی ردیف حق اشعه در قرارداد یا طرح طبقه‌بندی",
      counterparty_claim_summary:
        "کارفرما مدعی است کارگر قرارداد کار را با مبلغ مشخص امضا کرده و در قرارداد یا طرح طبقه‌بندی مشاغل شرکت، ردیف مستقلی برای فوق‌العاده ۵۰٪ اشعه درج نشده است.",
      vulnerability_level: "high",
      expert_rebuttal_reasoning:
        "مزایای ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ از قواعد آمره (حکم قانونی) است و طبق ماده ۸ قانون کار، هیچ توافقی نمی‌تواند مزایایی کمتر از قانون تعیین کند. همچنین آرای وحدت رویه ۱۴۶۷ الی ۱۴۷۰ و ۳۲۵ هیأت عمومی دیوان عدالت اداری صراحتاً مستمر بودن و لزوم پرداخت آن را تثبیت کرده‌اند.",
      legal_basis: [
        "ماده ۸ قانون کار (بطلان توافق برخلاف قواعد آمره)",
        "بندهای ۱ الی ۴ ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸",
        "دادنامه‌های وحدت رویه ۱۴۶۷ الی ۱۴۷۰ و ۳۲۵ هیأت عمومی دیوان عدالت اداری",
      ],
      injectable_rebuttal_clause: faNum(
        `در پاسخ به دفاعیه کارفرما مبنی بر توافقی بودن حقوق مندرج در قرارداد و عدم تصریح ردیف حق اشعه؛ به استناد ماده ۸ قانون کار و ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و آرای وحدت رویه شماره ۱۴۶۷ الی ۱۴۷۰ و ۳۲۵ هیأت عمومی دیوان عدالت اداری، فوق‌العاده کار با اشعه و تقلیل ساعات کار هفتگی به ۳۶ ساعت از احکام آمره قانونی بوده و سکوت قرارداد کار یا طرح طبقه‌بندی مشاغل، مسقط حق قانونی و مکتسبه پرتوکار نمی‌باشد.`
      ),
      is_covered_in_current_opinion: mentionsArt20,
    });
  }

  // ۳. دفاعیه واگذاری کار به پیمانکار فرعی (ماده ۱۳ قانون کار / ماده ۳۸ تأمین اجتماعی)
  if (
    hasAccident ||
    empStatement.includes("پیمانکار") ||
    empStatement.includes("واگذار") ||
    empStatement.includes("مقاطعه")
  ) {
    rebuttals.push({
      id: "reb-subcontractor-art13",
      source: "case_category_defense",
      predicted_objection_title: "دفاعیه احتمالی مبنی بر انتقال مسئولیت به پیمانکار فرعی یا استادکار",
      counterparty_claim_summary:
        "کارفرما یا مالک پروژه ممکن است با ارائه قرارداد پیمانکاری ادعا کند که تأمین ایمنی و پرداخت مطالبات بر عهده پیمانکار جزء بوده است.",
      vulnerability_level: "medium",
      expert_rebuttal_reasoning:
        "مطابق ماده ۱۳ قانون کار و آیین‌نامه حفاظتی کارگاه‌های ساختمانی، مقاطعه‌دهنده مکلف است قرارداد خود را به نحوی منعقد کند که پیمانکار متعهد به اجرای تمام مقررات قانون کار و حفاظت فنی گردد و نظارت عالیه HSE در کل کارگاه قابل اسقاط نیست.",
      legal_basis: ["ماده ۱۳ قانون کار", "ماده ۳ آیین‌نامه حفاظتی کارگاه‌های ساختمانی", "ماده ۳۸ قانون تأمین اجتماعی"],
      injectable_rebuttal_clause: faNum(
        `در خصوص ادعای واگذاری بخشی از عملیات به پیمانکار فرعی؛ به موجب ماده ۱۳ قانون کار و ضوابط عمومی آیین‌نامه‌های شورای عالی حفاظت فنی، واگذاری عملیات اجرایی به اشخاص ثالث نافی تکلیف قانونی کارفرمای اصلی در اعمال نظارت عالیه ایمنی (HSE)، صدور مجوز کار (Work Permit) و احراز صلاحیت ایمنی پیمانکار در محدوده کارگاه نمی‌باشد.`
      ),
    });
  }

  // ۴. دفاعیه ارائه برگه تسویه‌حساب کلیشه‌ای در پایان هر سال
  if (activeCase.case_category !== "workplace_accident") {
    rebuttals.push({
      id: "reb-blanket-settlement",
      source: "case_category_defense",
      predicted_objection_title: "اعتراض احتمالی به استناد برگه‌های تسویه‌حساب کلی و بدون ریز ارقام و مستند بانکی",
      counterparty_claim_summary:
        "کارفرما ممکن است برگه‌های اقرارنامه یا تسویه‌حساب چاپی پایان سال را بدون ارائه پرینت واریز بانکی متناظر به عنوان دلیل بری‌الذمه شدن ارائه دهد.",
      vulnerability_level: "medium",
      expert_rebuttal_reasoning:
        "مطابق رویه مستمر هیأت‌های حل اختلاف و دیوان عدالت اداری، برگه‌های تسویه‌حساب کلی که فاقد تفکیک اقلام مزدی و فاقد مستند واریز وجه به حساب بانکی کارگر باشند، در برابر قواعد آمره حداقل مزد و حق بیمه ماده ۱۴۸ مسموع نیستند.",
      legal_basis: ["مواد ۸، ۳۷ و ۱۴۸ قانون کار", "رویه هیأت‌های حل اختلاف و دیوان عدالت اداری در خصوص اسناد مالی"],
      injectable_rebuttal_clause: faNum(
        `صرف استناد به برگه‌های تسویه‌حساب کلی و چاپی که فاقد تفکیک دقیق عناوین مطالبات (مابه‌التفاوت حداقل مزد، اضافه‌کاری، سنوات، عیدی و فوق‌العاده‌های قانونی) بوده و مستند به رسید واریز بانکی متناظر به حساب کارگر نباشد، رافع تکالیف آمره کارفرما و حق بیمه موضوع ماده ۱۴۸ قانون کار نمی‌باشد.`
      ),
    });
  }

  // ۴-ب. ممیزی ادعاهای غیرمستند خواهان (کارگر) و پذیرش دفاعیات و پرداخت‌های مستند خوانده (کارفرما)
  const totalOvertimeClaimed = activeCase.claim_periods.reduce(
    (acc, p) => acc + (Number(p.overtime_hours_total) || 0),
    0
  );
  const hasAttendanceEvidence = activeCase.documents.some(
    (d) =>
      d.verified &&
      (d.title.includes("تردد") ||
        d.title.includes("حضور") ||
        d.title.includes("فیش") ||
        d.key_extracted_facts.includes("اضافه"))
  );
  if (totalOvertimeClaimed > 0 && !hasAttendanceEvidence) {
    rebuttals.push({
      id: "reb-impartial-unproven-overtime",
      source: "case_category_defense",
      predicted_objection_title:
        "ممیزی کارشناسی (در جهت حفظ حقوق قانونی خوانده/کارفرما): ادعای اضافه‌کاری خواهان فاقد کارت تردد یا فیش مثبته است",
      counterparty_claim_summary:
        `خواهان (کارگر) مجموعاً مدعی ${faNum(totalOvertimeClaimed)} ساعت اضافه‌کاری در دوره اشتغال شده است، اما در اسناد پرونده کارت ساعت‌زنی، گزارش تردد یا توافق کتبی ارجاع اضافه‌کاری مشاهده نمی‌شود و خوانده (کارفرما) می‌تواند به استناد ماده ۵۹ قانون کار و قاعده «البینه علی المدعی» به احتساب قطعی آن اعتراض کند.`,
      vulnerability_level: "high",
      expert_rebuttal_reasoning:
        "بار اثبات انجام اضافه‌کاری (ارجاع کار اضافی توسط کارفرما و انجام واقعی آن طبق ماده ۵۹ قانون کار) بر عهده مدعی (کارگر) است. بنابراین کارشناس باید این ردیف را در «شق اول (مستندات قطعی)» رد یا صفر لحاظ کرده و صرفاً در «شق دوم (مشروط به احراز قضایی توسط هیأت/دادگاه)» محاسبه نماید.",
      legal_basis: [
        "ماده ۵۹ قانون کار (شروط ارجاع و تحقق اضافه‌کاری)",
        "قاعده فقهی و حقوقی البینه علی المدعی (بار اثبات ادعای مازاد بر عهده خواهان)",
        "ماده ۲۶۰ قانون آیین دادرسی مدنی",
      ],
      injectable_rebuttal_clause: faNum(
        `در رعایت قاعده «البینه علی المدعی»، نظر به اینکه بار اثبات انجام اضافه‌کاری مازاد بر ساعات قانونی (موضوع ماده ۵۹ قانون کار) بر عهده خواهان بوده و در پرونده جاری کارت تردد یا مدرک مثبته‌ای دال بر میزان دقیق ساعات اضافه‌کاری ارائه نگردیده است، مبالغ مربوط به اضافه‌کاری ادعایی از شق اول (محاسبات قطعی مستند) خارج گردیده و صرفاً در شق دوم (مشروط به احراز قضایی مرجع محترم رسیدگی) درج شده است.`
      ),
    });
  }

  // ۴-ج. بررسی سهم تقصیر و بی‌احتیاطی خود کارگر در حوادث ناشی از کار (ذیل ماده ۹۱ و تبصره ۲ ماده ۹۵ قانون کار)
  if (hasAccident && activeCase.accident_data) {
    const acc = activeCase.accident_data;
    if (acc.ppe_delivered_documented && !acc.ppe_used_by_worker) {
      rebuttals.push({
        id: "reb-impartial-worker-nonuse-ppe",
        source: "employer_statement_trigger",
        predicted_objection_title:
          "ممیزی حادثه (احراز تقصیر کارگر): تحویل مستند وسیله حفاظت فردی توسط کارفرما و عدم استفاده توسط کارگر",
        counterparty_claim_summary:
          "طبق اطلاعات ثبت‌شده در صحنه حادثه، کارفرما وسیله حفاظت فردی را مستنداً تحویل داده اما کارگر در لحظه حادثه از آن استفاده نکرده است.",
        vulnerability_level: "critical",
        expert_rebuttal_reasoning:
          "مطابق ذیل ماده ۹۱ قانون کار، کارگران نیز مکلفند از وسایل حفاظت فردی تحویل‌شده استفاده نموده و دستورات ایمنی را رعایت نمایند. در صورتی که کارفرما وسیله مناسب را تحویل داده و آموزش داده باشد، عدم استفاده کارگر مصداق بارز تقصیر و بی‌احتیاطی شخص کارگر بوده و باید سهم تقصیر کارگر به صورت عادلانه و متوازن در ماتریس سببیت افزایش یابد.",
        legal_basis: [
          "ذیل ماده ۹۱ قانون کار (تکلیف قانونی کارگر به استفاده از وسایل حفاظت فردی و رعایت ضوابط ایمنی)",
          "تبصره ۲ ماده ۹۵ قانون کار",
        ],
        injectable_rebuttal_clause: faNum(
          `با عنایت به اصل بی‌طرفی کارشناسی و مستند به ذیل ماده ۹۱ قانون کار که کارگران را مکلف به استفاده صحیح از تجهیزات حفاظت فردی و رعایت دستورالعمل‌های ایمنی نموده است، نظر به وجود مستند تحویل وسیله حفاظت فردی پیش از حادثه و عدم استفاده کارگر حادثه‌دیده از وسیله مذکور در حین کار، سهم مداخله و تقصیر کارگر حادثه‌دیده به دلیل بی‌احتیاطی و ترک استفاده از تجهیزات ایمنی در ماتریس رابطه سببیت لحاظ گردید.`
        ),
      });
    }
  }

  // ۵. استخراج قواعد کارشناسی از تجربیات ثبت‌شده در بانک تجارب
  const manualLearnedExps = experiences.filter((e) => e.use_in_ai_training !== false && e.is_manual_training);
  for (const exp of manualLearnedExps.slice(0, 4)) {
    rebuttals.push({
      id: `reb-learned-${exp.id}`,
      source: "learned_experience",
      predicted_objection_title: `قاعده کارشناسی از بانک تجارب: ${exp.title}`,
      counterparty_claim_summary: exp.summary_facts_anonymized,
      vulnerability_level: "high",
      expert_rebuttal_reasoning: exp.causation_and_legal_reasoning,
      legal_basis: exp.cited_regulations,
      injectable_rebuttal_clause: faNum(
        exp.reusable_clause_template
          .replace(/\[کارگر_شاکی\]/g, activeCase.worker_name)
          .replace(/\[کارفرما_خوانده\]/g, activeCase.employer_name)
      ),
    });
  }

  return rebuttals;
}

/**
 * ۵. ایجنت استخراج خودکار اطلاعات از متن خام صورتجلسه، دادخواست یا گزارش بازرس کار
 * همراه با تولید خودکار ردیف‌های سالانه محاسبات (claim_periods) و صحنه حادثه (accident_data)
 */
export function extractCaseFactsFromRawPersianText(rawText: string): AgentExtractedCaseFacts {
  const normalized = enNum(rawText || "").trim();
  const logs: string[] = [];

  // استخراج تاریخ‌های شمسی (۱۳xx/xx/xx یا ۱۴۰x/xx/xx)
  const dateMatches = normalized.match(/1[34]\d{2}\/\d{1,2}\/\d{1,2}/g) || [];
  let startDate: string | undefined;
  let endDate: string | undefined;
  let accidentDate: string | undefined;

  if (dateMatches.length >= 1) {
    startDate = faNum(dateMatches[0]);
    logs.push(`تاریخ شروع کار شناسایی شد: ${startDate}`);
  }
  if (dateMatches.length >= 2) {
    endDate = faNum(dateMatches[1]);
    logs.push(`تاریخ پایان کار شناسایی شد: ${endDate}`);
  }
  if (normalized.includes("حادثه") || normalized.includes("سقوط") || normalized.includes("قطع") || normalized.includes("برق")) {
    accidentDate = faNum(dateMatches[dateMatches.length - 1] || "1404/06/15");
    logs.push(`تاریخ وقوع حادثه شناسایی شد: ${accidentDate}`);
  }

  // استخراج کد ملی ۱۰ رقمی
  const natIdMatch =
    normalized.match(/(?:کد\s*ملی|شماره\s*ملی)\s*[:：]?\s*(\d{10})/) || normalized.match(/\b(\d{10})\b/);
  const detectedNationalId = natIdMatch ? faNum(natIdMatch[1]) : undefined;
  if (detectedNationalId) logs.push(`کد ملی ۱۰ رقمی شناسایی شد: ${detectedNationalId}`);

  // استخراج کد کارگاه
  const workshopMatch = normalized.match(/(?:کد\s*کارگاه)\s*[:：]?\s*(\d{6,12})/);
  const detectedWorkshopCode = workshopMatch ? faNum(workshopMatch[1]) : undefined;
  if (detectedWorkshopCode) logs.push(`کد کارگاه تأمین اجتماعی شناسایی شد: ${detectedWorkshopCode}`);

  // استخراج نام کارگر / شاکی
  const workerMatch = normalized.match(
    /(?:شاکی|کارگر|آقای|خانم)\s*[:：]?\s*([آ-ی\s]{5,28}?)(?:فرزند|به\s*کد\s*ملی|به\s*طرفیت|شغل|،|\.|در\s*تاریخ)/
  );
  const detectedWorkerName = workerMatch ? workerMatch[1].trim() : undefined;
  if (detectedWorkerName) logs.push(`نام شاکی/کارگر استخراج شد: ${detectedWorkerName}`);

  // استخراج نام کارفرما / خوانده
  const employerMatch = normalized.match(
    /(?:کارفرما|خوانده|شرکت|کارگاه)\s*[:：]?\s*([آ-ی0-9\s]{4,35}?)(?:به\s*کد|واقع\s*در|دایر\s*بر|،|\.)/
  );
  const detectedEmployerName = employerMatch ? employerMatch[1].trim() : undefined;
  if (detectedEmployerName) logs.push(`نام کارفرما/شرکت استخراج شد: ${detectedEmployerName}`);

  // استخراج عنوان شغلی
  const jobMatch = normalized.match(
    /(?:شغل|عنوان\s*شغلی|سمت|به\s*عنوان)\s*[:：]?\s*([آ-ی\s\(\)]{4,35}?)(?:از\s*تاریخ|مشغول|با\s*حقوق|،|\.)/
  );
  const detectedJobTitle = jobMatch ? jobMatch[1].trim() : undefined;
  if (detectedJobTitle) logs.push(`عنوان شغلی استخراج شد: ${detectedJobTitle}`);

  // استخراج حقوق ماهانه (ریال یا تومان)
  let detectedMonthlyWageRial: number | undefined;
  const wageRialMatch = normalized.match(/(\d{1,3}(?:,\d{3})+|\d{7,10})\s*(?:ریال)/);
  const wageTomanMatch = normalized.match(/(\d{1,3}(?:,\d{3})+|\d{6,9})\s*(?:تومان)/);
  if (wageRialMatch) {
    detectedMonthlyWageRial = Number(wageRialMatch[1].replace(/,/g, ""));
    logs.push(`مبلغ دستمزد ماهانه شناسایی شد: ${faNum(detectedMonthlyWageRial.toLocaleString("fa-IR"))} ریال`);
  } else if (wageTomanMatch) {
    detectedMonthlyWageRial = Number(wageTomanMatch[1].replace(/,/g, "")) * 10;
    logs.push(
      `مبلغ دستمزد ماهانه (تبدیل از تومان به ریال) شناسایی شد: ${faNum(detectedMonthlyWageRial.toLocaleString("fa-IR"))} ریال`
    );
  }

  // تشخیص حق اشعه
  let detectedRadiationPercent: number | undefined;
  if (normalized.includes("اشعه") || normalized.includes("پرتو")) {
    const radPctMatch = normalized.match(/(\d{1,2})\s*(?:درصد|%)\s*(?:اشعه|پرتو)/);
    detectedRadiationPercent = radPctMatch ? Number(radPctMatch[1]) : 50;
    logs.push(`موضوع پرتوکاری و حق اشعه (${faNum(detectedRadiationPercent)}٪) شناسایی شد`);
  }

  // تشخیص اضافه‌کاری ماهانه
  let detectedOvertimeHours: number | undefined;
  const otMatch = normalized.match(/(\d{1,3})\s*ساعت\s*اضافه/);
  if (otMatch) {
    detectedOvertimeHours = Number(otMatch[1]);
    logs.push(`میزان اضافه‌کاری ماهانه شناسایی شد: ${faNum(detectedOvertimeHours)} ساعت`);
  }

  // تشخیص دسته‌بندی پرونده و نوع حادثه
  const hasAccidentKeywords =
    normalized.includes("حادثه") ||
    normalized.includes("سقوط") ||
    normalized.includes("داربست") ||
    normalized.includes("پرس") ||
    normalized.includes("برق") ||
    normalized.includes("قطع") ||
    normalized.includes("جرثقیل");
  const hasWageKeywords =
    normalized.includes("حقوق") ||
    normalized.includes("مزد") ||
    normalized.includes("بیمه") ||
    normalized.includes("اشعه") ||
    normalized.includes("سنوات") ||
    normalized.includes("اضافه");

  let detectedCategory: LaborAppraisalCase["case_category"] = "wage_radiation_insurance";
  if (hasAccidentKeywords && hasWageKeywords) {
    detectedCategory = "comprehensive";
  } else if (hasAccidentKeywords) {
    detectedCategory = "workplace_accident";
  }

  let detectedAccidentType: AccidentTypeKey | undefined;
  if (hasAccidentKeywords) {
    if (normalized.includes("سقوط") || normalized.includes("ارتفاع") || normalized.includes("داربست")) {
      detectedAccidentType = "fall_from_height";
    } else if (normalized.includes("برق") || normalized.includes("ارت")) {
      detectedAccidentType = "electrocution";
    } else if (normalized.includes("پرس") || normalized.includes("دستگاه") || normalized.includes("برش")) {
      detectedAccidentType = "machinery_entanglement";
    } else if (normalized.includes("جرثقیل") || normalized.includes("بالابر")) {
      detectedAccidentType = "crane_hoist";
    } else if (normalized.includes("لیفتراک")) {
      detectedAccidentType = "forklift_vehicle";
    } else if (normalized.includes("مخزن") || normalized.includes("گاز") || normalized.includes("خفگی")) {
      detectedAccidentType = "confined_space";
    } else {
      detectedAccidentType = "fall_from_height";
    }
    logs.push(`نوع حادثه ناشی از کار تشخیص داده شد: ${getAccidentTypeLabel(detectedAccidentType)}`);
  }

  // ساخت خودکار ردیف‌های جدول سنواتی محاسبات (claim_periods) از بازه تاریخ استخراج‌شده
  const startYearNum = startDate ? Number(enNum(startDate).slice(0, 4)) || 1402 : 1402;
  const endYearNum = endDate ? Number(enNum(endDate).slice(0, 4)) || 1404 : Math.max(startYearNum, 1404);
  const clampedStartYear = Math.max(1366, Math.min(1405, startYearNum));
  const clampedEndYear = Math.max(clampedStartYear, Math.min(1405, endYearNum));

  const generatedClaimPeriods: YearlyClaimPeriod[] = [];
  for (let y = clampedStartYear; y <= clampedEndYear; y++) {
    generatedClaimPeriods.push({
      year: y,
      months_worked: 12,
      days_worked: 365,
      paid_base_monthly_rial: detectedMonthlyWageRial || 45000000,
      paid_housing_monthly_rial: 9000000,
      paid_grocery_monthly_rial: 14000000,
      paid_seniority_monthly_rial: 0,
      paid_radiation_monthly_rial: 0,
      overtime_hours_total: (detectedOvertimeHours || 40) * 12,
      night_shift_hours_total: 0,
      shift_work_percent: 0,
      unused_leave_days: 9,
      paid_bonus_eidi_rial: 0,
      paid_severance_rial: 0,
      insurance_days_reported: 270, // ۹ ماه بیمه ردشده در برابر ۱۲ ماه کارکرد جهت ممیزی ماده ۱۴۸
      is_radiation_worker: Boolean(detectedRadiationPercent && detectedRadiationPercent > 0),
      radiation_group: detectedRadiationPercent && detectedRadiationPercent > 0 ? "A" : "none",
      is_hard_hazardous_job: Boolean(detectedRadiationPercent && detectedRadiationPercent > 0),
    });
  }
  logs.push(
    `${faNum(generatedClaimPeriods.length)} ردیف محاسبات سالانه (از سال ${faNum(clampedStartYear)} تا ${faNum(clampedEndYear)}) آماده ساخت خودکار شد`
  );

  // ساخت خودکار ساختار صحنه حادثه در صورت تشخیص کلیدواژه حادثه در متن
  let generatedAccidentData: AccidentSceneReconstruction | undefined;
  if (detectedAccidentType) {
    generatedAccidentData = applyPrecedentFaultSharesToAccidentData(
      {
        accident_date: accidentDate || endDate || "۱۴۰۴/۰۸/۲۰",
        accident_time: "۱۰:۳۰",
        accident_type: detectedAccidentType,
        location_details: "محل کارگاه موضوع صورتجلسه",
        equipment_involved:
          detectedAccidentType === "machinery_entanglement"
            ? "دستگاه پرس صنعتی فاقد حفاظ و سنسور چشمی"
            : detectedAccidentType === "fall_from_height"
            ? "داربست و تراز کار در ارتفاع فاقد نرده و طناب عمر"
            : "تجهیزات کارگاهی موضوع حادثه",
        environmental_conditions: "فقدان ایمن‌سازی محیطی در موضع خطر",
        machine_guard_status: "نداشت / باز شده بود",
        safety_training_documented: false,
        ppe_delivered_documented: false,
        ppe_used_by_worker: false,
        work_permit_issued: false,
        labor_inspector_summary: faNum(rawText.trim()),
        forensic_medical_summary: "صدمه جسمی و نقص عضو مطابق گواهی پزشکی قانونی",
        injury_outcome: normalized.includes("فوت")
          ? "فوت"
          : normalized.includes("قطع")
          ? "نقص عضو دائم / قطع عضو"
          : "شکستگی و ازکارافتادگی موقت",
        factors: [],
      },
      {
        employer_percent: 70,
        supervisor_percent: 20,
        worker_percent: 10,
        contractor_percent: 0,
        has_parsed_shares: true,
      },
      "استخراج خودکار از متن صورتجلسه",
      ["مواد ۸۵، ۹۱ و ۹۵ قانون کار"]
    );
  }

  return {
    detected_worker_name: detectedWorkerName,
    detected_national_id: detectedNationalId,
    detected_employer_name: detectedEmployerName,
    detected_workshop_code: detectedWorkshopCode,
    detected_job_title: detectedJobTitle,
    detected_start_date: startDate,
    detected_end_date: endDate,
    detected_accident_date: accidentDate,
    detected_monthly_wage_rial: detectedMonthlyWageRial,
    detected_radiation_percent: detectedRadiationPercent,
    detected_overtime_hours_monthly: detectedOvertimeHours,
    detected_category: detectedCategory,
    detected_accident_type: detectedAccidentType,
    synthesized_worker_statement: faNum(rawText.trim()),
    synthesized_employer_statement:
      "کارفرما ضمن حضور در جلسه رسیدگی اظهار داشت پرداخت‌ها مطابق قراردادهای منعقده صورت گرفته و تقاضای بررسی مستندات مالی و کارگاهی توسط کارشناس رسمی دادگستری را دارد.",
    generated_claim_periods: generatedClaimPeriods,
    generated_accident_data: generatedAccidentData,
    extraction_logs: logs.length > 0 ? logs : ["متن خام بررسی شد و آماده تزریق در بخش اظهارات و مشخصات پرونده است."],
  };
}

/**
 * ۶. تبدیل خودکار پرونده تأییدشده به یک الگوی بی‌نام در «بانک تجارب کارشناسی» جهت یادگیری مستمر ایجنت
 */
export function buildAnonymizedExperienceFromCase(
  activeCase: LaborAppraisalCase,
  wageTables: StatutoryWageYearRow[],
  legalKb: TemporalLegalEntry[]
): AnonymizedExperienceEntry {
  const calc = runDeterministicLaborCalculations(activeCase, wageTables);
  const hasRadiation = activeCase.claim_periods.some((p) => p.is_radiation_worker);
  const hasAccident = Boolean(activeCase.accident_data);
  const laws = legalKb.filter((law) => {
    if (law.doc_type === "radiation_law" && !hasRadiation) return false;
    if (law.doc_type === "safety_regulation" && !hasAccident && !hasRadiation) return false;
    return true;
  });

  let category = "مطالبات مزدی و ماده ۱۴۸ بیمه";
  if (hasRadiation) {
    category = "مطالبات حق اشعه و پرتونگاری";
  } else if (activeCase.accident_data) {
    const t = activeCase.accident_data.accident_type;
    if (t === "fall_from_height") category = "سقوط از ارتفاع";
    else if (t === "machinery_entanglement") category = "نقص دستگاه صنعتی و پرس";
    else if (t === "electrocution") category = "برق‌گرفتگی";
    else if (t === "crane_hoist") category = "جرثقیل و بالابر";
    else if (t === "forklift_vehicle") category = "لیفتراک";
    else category = "فقدان تجهیزات ایمنی و فضای بسته";
  }

  const faultSummary = activeCase.accident_data
    ? computeCausalFaultShares(activeCase.accident_data.factors)
        .filter((f) => f.suggested_share_percent > 0)
        .map((f) => `${f.attributed_party} (${f.factor_title}): ${f.suggested_share_percent}٪`)
        .join(" | ")
    : `مطالبات خالص احرازشده: ${calc.totals.grand_total_worker_claim_rial.toLocaleString("fa-IR")} ریال | کسری بیمه ماده ۱۴۸: ${calc.totals.total_missing_insurance_days} روز`;

  const customClausesText =
    activeCase.agent_injected_clauses && activeCase.agent_injected_clauses.length > 0
      ? activeCase.agent_injected_clauses.join(" ")
      : activeCase.accident_data
      ? `با احراز رابطه سببیت مستقیم میان نقص ایمنی کارگاه (${activeCase.accident_data.equipment_involved}) و وقوع حادثه مورخ ${activeCase.accident_data.accident_date}، به استناد مواد ۸۵، ۹۱ و ۹۵ قانون کار مسئولیت عوامل مؤثر تسهیم گردید.`
      : `به استناد مواد ۸، ۳۴، ۳۶، ۴۱ و ۱۴۸ قانون کار و مصوبات شورای عالی کار، مابه‌التفاوت دستمزد، مزایای مستمر و کسری حق بیمه دوره اشتغال محاسبه و احراز گردید.`;

  return {
    id: `exp-auto-${activeCase.id}`,
    category,
    title: faNum(`الگوی آموخته‌شده از پرونده تأییدشده: ${activeCase.title}`),
    year_jalali: 1405,
    summary_facts_anonymized: faNum(
      `[کارگر_شاکی] با عنوان شغلی «${activeCase.worker_job_title}» برای دوره ${activeCase.claimed_start_date} الی ${activeCase.claimed_end_date} علیه [کارفرما_خوانده] طرح دعوا نموده است. موضوع ارجاع: ${activeCase.referral_subject}`
    ),
    causation_and_legal_reasoning: faNum(customClausesText),
    fault_distribution_summary: faNum(faultSummary),
    cited_regulations: laws.slice(0, 4).map((l: TemporalLegalEntry) => l.code_or_number),
    reusable_clause_template: faNum(customClausesText),
    is_manual_training: false,
    use_in_ai_training: true,
  };
}


