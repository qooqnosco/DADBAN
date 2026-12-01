// ============================================================================
// سامانه هوشمند کارشناس رسمی روابط کار، کارگری، تأمین اجتماعی و حوادث ناشی از کار
// Core Data Models, Temporal Legal KB, Statutory Wage Tables (1395-1405),
// Deterministic Calculation Engines (Wage, Radiation, Social Security),
// Workplace Accident Causation Matrix, PII Masking & Opinion Generator, SRS/TAD
// ============================================================================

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
  year: number; // 1395..1405
  months_worked: number; // 1..12
  days_worked: number; // e.g., 365
  paid_base_monthly_rial: number; // مبلغ پایه پرداختی کارفرما در ماه (ریال)
  paid_housing_monthly_rial: number;
  paid_grocery_monthly_rial: number;
  paid_seniority_monthly_rial: number;
  paid_radiation_monthly_rial: number;
  overtime_hours_total: number; // مجموع ساعات اضافه‌کاری در آن سال
  night_shift_hours_total: number; // مجموع ساعات شب‌کاری (۳۵٪)
  shift_work_percent: 0 | 10 | 15 | 22.5; // درصد نوبت‌کاری
  unused_leave_days: number; // مانده مرخصی استفاده‌نشده سال (حداکثر ۹ روز ذخیره قانونی)
  paid_bonus_eidi_rial: number; // عیدی پرداختی کارفرما
  paid_severance_rial: number; // سنوات پرداختی کارفرما
  insurance_days_reported: number; // روزهای بیمه ردشده توسط کارفرما
  is_radiation_worker: boolean;
  radiation_group: "A" | "B" | "none"; // گروه الف (۵۰٪) یا گروه ب (۳۵٪)
  is_hard_hazardous_job: boolean; // مشاغل سخت و زیان‌آور (ضریب ۱.۵ و ۴٪ مستمری)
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
  // تاییدیه کارشناس
  expert_approved_by?: string;
  expert_approved_at?: string;
  expert_license_number: string;
}

// ============================================================================
// 2. جداول مصوب شورای عالی کار (۱۳۹۵ تا ۱۴۰۵) — ارقام به ریال (قابل ویرایش)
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
  | "labor_law"             // قانون کار و تأمین اجتماعی
  | "safety_regulation"     // آیین‌نامه‌های حفاظت فنی و بهداشت کار
  | "radiation_law"         // قانون و آیین‌نامه حفاظت در برابر اشعه
  | "court_ruling"          // آرای هیأت عمومی و وحدت رویه دیوان عدالت اداری
  | "ministry_circular";    // بخشنامه‌ها و مصوبات شورای عالی کار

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
      "ماده ۸: پیش از ورود هر فرد به فضای بسته، کارفرما مکلف به گازسنجی مستند (سنجش درصد اکسیژن، گازهای سمی H2S و CO و گازهای قابل اشتعال LEL)، تهویه مکانیکی اجباری، صدور پرمیت ورود، استقرار نفر مراقب در بیرون دهانه و تجهیز کارگر به هارنس و سه‌پایه نجات است.",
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

  return discrepancies;
}

// ============================================================================
// 5. موتور محاسبات ریاضی مستقل و قطعی (Deterministic Calculation Engine)
// هیچ عددی توسط مدل زبانی تولید نمی‌شود؛ تمام ردیف‌ها با فرمول، ورودی و ماده قانونی تولید می‌شوند.
// ============================================================================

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
  // ۳. اضافه‌کاری، شب‌کاری، نوبت‌کاری و آثار تبعی
  hourly_normal_rate_rial: number;
  overtime_divisor_hours: 220 | 192; // ۱۹۲ ساعت برای پرتوکاران و مشاغل سخت و زیان‌آور
  overtime_total_rial: number;
  night_shift_total_rial: number;
  shift_work_total_rial: number;
  // ۴. عیدی و پاداش، سنوات و مرخصی
  statutory_eidi_annual_rial: number;
  eidi_diff_annual_rial: number;
  statutory_severance_annual_rial: number; // سنوات سالانه بر مبنای مزد ثابت + پایه سنوات + حق اشعه مستمر
  severance_diff_annual_rial: number;
  unused_leave_payout_rial: number;
  // ۵. مابه‌التفاوت حق بیمه تأمین اجتماعی و مشاغل سخت و زیان‌آور
  missing_insurance_days: number;
  insurable_wage_diff_annual_rial: number;
  employer_insurance_share_23_percent_rial: number; // ۲۰٪ کارفرما + ۳٪ بیمه بیکاری
  worker_insurance_share_7_percent_rial: number;
  hard_hazardous_4_percent_rial: number; // ۴٪ مستمری مشاغل سخت و زیان‌آور
  // جمع کل مطالبات کارگر در این سال (خالص پرداختنی به کارگر)
  total_worker_net_claim_rial: number;
  // جمع کل تکلیف بیمه‌ای کارفرما به سازمان تأمین اجتماعی در این سال
  total_employer_insurance_obligation_rial: number;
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
    total_eidi_diff_rial: number;
    total_severance_diff_rial: number;
    total_leave_payout_rial: number;
    grand_total_worker_claim_rial: number;
    grand_total_worker_claim_toman: number;
    grand_total_insurance_obligation_rial: number;
    total_missing_insurance_days: number;
    total_radiation_extra_service_months: number; // ماده ۲۰ بند ۳: هر ۳ سال ۱ سال سابقه اضافه
    total_hard_job_extra_service_months: number;  // ضریب ۱.۵ مشاغل سخت و زیان‌آور
  };
}

export function runDeterministicLaborCalculations(
  laborCase: LaborAppraisalCase,
  wageTables: StatutoryWageYearRow[]
): DeterministicCalculationSummary {
  const yearly_rows: YearlyCalculationBreakdownRow[] = [];

  let total_base_and_benefits_diff_rial = 0;
  let total_radiation_claim_rial = 0;
  let total_overtime_and_shifts_rial = 0;
  let total_eidi_diff_rial = 0;
  let total_severance_diff_rial = 0;
  let total_leave_payout_rial = 0;
  let grand_total_worker_claim_rial = 0;
  let grand_total_insurance_obligation_rial = 0;
  let total_missing_insurance_days = 0;
  let radiation_months_acc = 0;
  let hard_job_months_acc = 0;

  const sortedPeriods = [...laborCase.claim_periods].sort((a, b) => a.year - b.year);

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

    // ۲. محاسبات تخصصی حق پرتونگاری و اشعه (ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸)
    const radiation_percent = period.is_radiation_worker
      ? period.radiation_group === "A"
        ? 50
        : 35
      : 0;

    // مبنای حق اشعه: مزد پایه قانونی + پایه سنوات (یا مزد پرداختی هرکدام بیشتر باشد)
    const effective_base_for_radiation =
      Math.max(statutory_base_monthly_rial, Number(period.paid_base_monthly_rial) || 0) +
      statutory_seniority_monthly_rial;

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

    // ۳. مزد ثابت مبنای اضافه‌کاری، شب‌کاری، نوبت‌کاری و سنوات (با احتساب آثار تبعی حق اشعه مستمر)
    const fixed_job_wage_monthly =
      effective_base_for_radiation + statutory_radiation_monthly_rial;

    // طبق ماده ۵۲ قانون کار و بند ۱ ماده ۲۰ قانون اشعه، ساعات کار پرتوکاران و مشاغل سخت ۳۶ ساعت در هفته (۱۹۲ ساعت در ماه) است
    const overtime_divisor_hours: 220 | 192 =
      period.is_radiation_worker || period.is_hard_hazardous_job ? 192 : 220;

    const hourly_normal_rate_rial = Math.round(
      fixed_job_wage_monthly / overtime_divisor_hours
    );

    const overtime_total_rial = Math.round(
      (Number(period.overtime_hours_total) || 0) * hourly_normal_rate_rial * 1.4
    );
    const night_shift_total_rial = Math.round(
      (Number(period.night_shift_hours_total) || 0) * hourly_normal_rate_rial * 0.35
    );
    const shift_work_total_rial = Math.round(
      fixed_job_wage_monthly * ((Number(period.shift_work_percent) || 0) / 100) * months
    );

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

    // ۵. سنوات پایان کار سالانه (ماده ۲۴ قانون کار و رأی وحدت رویه ۳۲۵ دیوان عدالت: بر مبنای مزد ثابت شامل پایه سنوات و حق اشعه مستمر)
    const statutory_severance_annual_rial = Math.round(
      (fixed_job_wage_monthly * days) / 365
    );
    const severance_diff_annual_rial = Math.max(
      0,
      statutory_severance_annual_rial - (Number(period.paid_severance_rial) || 0)
    );

    // ۶. بازخرید مرخصی استحقاقی ذخیره‌شده (ماده ۶۶ و ۷۱ قانون کار)
    const daily_fixed_wage = Math.round(fixed_job_wage_monthly / 30);
    const unused_leave_payout_rial = Math.round(
      Math.min(9, Math.max(0, Number(period.unused_leave_days) || 0)) * daily_fixed_wage
    );

    // ۷. محاسبات تأمین اجتماعی (ماده ۱۴۸ قانون کار و مواد ۳۰ و ۳۹ قانون تأمین اجتماعی)
    const missing_insurance_days = Math.max(
      0,
      days - (Number(period.insurance_days_reported) || 0)
    );
    // دستمزد مشمول کسر حق بیمه پرداخت‌نشده = مابه‌التفاوت حقوق + حق اشعه + مسکن + بن + اضافه‌کاری + دستمزد ایام بیمه ردنشده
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
      overtime_total_rial +
      night_shift_total_rial +
      shift_work_total_rial +
      missing_days_insurable_wage;

    const employer_insurance_share_23_percent_rial = Math.round(
      insurable_wage_diff_annual_rial * 0.23
    );
    const worker_insurance_share_7_percent_rial = Math.round(
      insurable_wage_diff_annual_rial * 0.07
    );
    const hard_hazardous_4_percent_rial =
      period.is_hard_hazardous_job || period.is_radiation_worker
        ? Math.round((fixed_job_wage_monthly * months) * 0.04)
        : 0;

    const total_worker_net_claim_rial =
      base_wage_diff_annual_rial +
      seniority_diff_annual_rial +
      housing_diff_annual_rial +
      grocery_diff_annual_rial +
      child_marital_annual_rial +
      radiation_diff_annual_rial +
      radiation_leave_payout_rial +
      overtime_total_rial +
      night_shift_total_rial +
      shift_work_total_rial +
      eidi_diff_annual_rial +
      severance_diff_annual_rial +
      unused_leave_payout_rial;

    const total_employer_insurance_obligation_rial =
      employer_insurance_share_23_percent_rial +
      worker_insurance_share_7_percent_rial +
      hard_hazardous_4_percent_rial;

    const formula_trace = [
      `مزد پایه ماهانه مصوب ${period.year}: ${statutory_base_monthly_rial.toLocaleString("fa-IR")} ریال`,
      radiation_percent > 0
        ? `حق اشعه (${radiation_percent}٪ مزد و سنوات): (${effective_base_for_radiation.toLocaleString("fa-IR")} × ${radiation_percent}٪) × ${months} ماه = ${radiation_diff_annual_rial.toLocaleString("fa-IR")} ریال`
        : "فاقد حق اشعه",
      `نرخ ساعت عادی (مبنای ${overtime_divisor_hours} ساعت): ${hourly_normal_rate_rial.toLocaleString("fa-IR")} ریال | اضافه‌کاری (${period.overtime_hours_total} ساعت × ۱.۴): ${overtime_total_rial.toLocaleString("fa-IR")} ریال`,
      `سنوات سالانه (بر مبنای مزد ثابت و مستمر ${fixed_job_wage_monthly.toLocaleString("fa-IR")} ریال × ${days}/۳۶۵): ${severance_diff_annual_rial.toLocaleString("fa-IR")} ریال`,
    ].join(" | ");

    const legal_citation = [
      tbl.decree_reference,
      "مواد ۲۴، ۳۴، ۳۶، ۴۱، ۵۱، ۵۲، ۵۸، ۵۹، ۶۶ و ۱۴۸ قانون کار",
      period.is_radiation_worker
        ? "بندهای ۱ تا ۴ ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و دادنامه‌های ۱۴۶۷ و ۳۲۵ هیأت عمومی دیوان عدالت اداری"
        : "",
    ]
      .filter(Boolean)
      .join(" — ");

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
      total_worker_net_claim_rial,
      total_employer_insurance_obligation_rial,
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
    total_eidi_diff_rial += eidi_diff_annual_rial;
    total_severance_diff_rial += severance_diff_annual_rial;
    total_leave_payout_rial += unused_leave_payout_rial;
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
      total_eidi_diff_rial,
      total_severance_diff_rial,
      total_leave_payout_rial,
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

export type DocumentOutputMode = "worker_petition_brief" | "official_expert_opinion";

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

  // شرح تفصیلی محاسبات ریاضی مستقل
  const calcLines: string[] = [];
  calcLines.push(
    `الف) دوره مورد محاسبه از سال ${minYear} لغایت ${maxYear} به تفکیک مصوبات شورای عالی کار در هر سال بررسی گردید.`
  );
  for (const row of calcSummary.yearly_rows) {
    calcLines.push(
      `• سال ${row.year} (${row.months_worked} ماه / ${row.days_worked} روز کارکرد): مابه‌التفاوت مزد پایه و سنوات و مزایای رفاهی: ${(row.base_wage_diff_annual_rial + row.seniority_diff_annual_rial + row.housing_diff_annual_rial + row.grocery_diff_annual_rial + row.child_marital_annual_rial).toLocaleString("fa-IR")} ریال` +
        (row.radiation_percent > 0
          ? ` | فوق‌العاده کار با اشعه (${row.radiation_percent}٪) و مرخصی اشعه: ${(row.radiation_diff_annual_rial + row.radiation_leave_payout_rial).toLocaleString("fa-IR")} ریال`
          : "") +
        ` | اضافه‌کاری و شب‌کاری و نوبت‌کاری (مبنای ${row.overtime_divisor_hours} ساعت): ${(row.overtime_total_rial + row.night_shift_total_rial + row.shift_work_total_rial).toLocaleString("fa-IR")} ریال` +
        ` | سنوات و عیدی و مرخصی: ${(row.eidi_diff_annual_rial + row.severance_diff_annual_rial + row.unused_leave_payout_rial).toLocaleString("fa-IR")} ریال` +
        ` => جمع مطالبات سال ${row.year}: ${row.total_worker_net_claim_rial.toLocaleString("fa-IR")} ریال.`
    );
  }
  calcLines.push(
    `ب) جمع کل مطالبات خالص کارگر شاکی: ${calcSummary.totals.grand_total_worker_claim_rial.toLocaleString("fa-IR")} ریال (معادل ${calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان).`
  );
  calcLines.push(
    `ج) تکالیف بیمه‌ای کارفرما (ماده ۱۴۸ قانون کار): واریز حق بیمه برای ${calcSummary.totals.total_missing_insurance_days} روز کارکرد جاافتاده و مابه‌التفاوت دستمزد مشمول کسر حق بیمه به مبلغ کل ${calcSummary.totals.grand_total_insurance_obligation_rial.toLocaleString("fa-IR")} ریال به صندوق سازمان تأمین اجتماعی.` +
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
      `۱. شرح فنی وقوع حادثه: در تاریخ ${acc.accident_date} ساعت ${acc.accident_time} در محل «${acc.location_details}» حادثه‌ای از نوع «${getAccidentTypeLabel(acc.accident_type)}» در حین کار با «${acc.equipment_involved}» رخ داده که منجر به «${acc.injury_outcome}» گردیده است.`
    );
    accParts.push(
      `۲. وضعیت ایمنی و حفاظتی: وضعیت حفاظ ماشین‌آلات/محیط «${acc.machine_guard_status}»، مستندات آموزش ایمنی «${acc.safety_training_documented ? "موجود" : "فاقد مستند"}»، رسید تحویل PPE «${acc.ppe_delivered_documented ? "موجود" : "فاقد مستند"}» و مجوز کار (Permit) «${acc.work_permit_issued ? "صادرشده" : "صادرنشده"}» بوده است.`
    );
    accParts.push(`۳. تحلیل رابطه سببیت و تفکیک عوامل مؤثر (بر مبنای مواد ۸۵، ۹۱ و ۹۵ قانون کار):`);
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

  const title =
    mode === "worker_petition_brief"
      ? `لایحه دفاعیه، استدلالی و محاسباتی کارگر شاکی (${laborCase.worker_name})`
      : `نظریه رسمی کارشناسی روابط کار، تأمین اجتماعی و حفاظت فنی — کلاسه ${laborCase.case_code}`;

  const section1_referral_and_claims =
    mode === "worker_petition_brief"
      ? `ریاست و اعضای محترم ${laborCase.referring_authority}\nبا سلام و احترام؛ در خصوص پرونده کلاسه ${laborCase.case_code} (ارجاعی به شماره ${laborCase.referral_number} مورخ ${laborCase.referral_date}) موضوع دادخواست اینجانب ${laborCase.worker_name} (شغل: ${laborCase.worker_job_title}) به طرفیت کارفرما «${laborCase.employer_name}» دایر بر «${laborCase.referral_subject}» برای دوره اشتغال از ${laborCase.claimed_start_date} لغایت ${laborCase.claimed_end_date}، به استحضار می‌رساند:`
      : `مرجع محترم ${laborCase.referring_authority}\nبا سلام و احترام؛ عطف به قرار کارشناسی شماره ${laborCase.referral_number} مورخ ${laborCase.referral_date} در پرونده کلاسه ${laborCase.case_code} له/علیه آقای/خانم ${laborCase.worker_name} و کارفرما «${laborCase.employer_name}» با موضوع «${laborCase.referral_subject}»، اینجانب ${expertName} کارشناس رسمی روابط کار و حفاظت فنی پس از بررسی دقیق مستندات، استماع اظهارات طرفین و تطبیق با قوانین و مصوبات معتبر در بازه زمانی پرونده، نظریه مستدل و محاسباتی خود را به شرح زیر تقدیم می‌دارم:`;

  const section8_final_conclusion_and_verdict =
    mode === "worker_petition_brief"
      ? `بنا به مراتب، مستندات متقن پرونده، کشف مغایرت‌های مستند میان لیست بیمه و کارکرد واقعی، و جداول محاسباتی پیوست که بر اساس مصوبات آمره شورای عالی کار، قانون کار، قانون حفاظت در برابر اشعه و آرای وحدت رویه هیأت عمومی دیوان عدالت اداری تنظیم گردیده است، صدور رأی شایسته مبنی بر:\n۱. محکومیت خوانده (کارفرما) به پرداخت مبلغ کل ${calcSummary.totals.grand_total_worker_claim_rial.toLocaleString("fa-IR")} ریال (معادل ${calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان) بابت اصل مطالبات قانونی به تفکیک جدول پیوست؛\n۲. الزام خوانده به واریز حق بیمه ${calcSummary.totals.total_missing_insurance_days} روز سابقه جاافتاده و مابه‌التفاوت دستمزد مشمول کسر حق بیمه به مبلغ ${calcSummary.totals.grand_total_insurance_obligation_rial.toLocaleString("fa-IR")} ریال به سازمان تأمین اجتماعی طبق ماده ۱۴۸ قانون کار؛` +
        (hasAccident
          ? `\n۳. احراز مسئولیت و تقصیر بر اساس تحلیل فنی رابطه سببیت و نقض مواد ۸۵، ۹۱ و ۹۵ قانون کار؛`
          : "") +
        `\nاز محضر آن مرجع عالی مورد استدعاست.`
      : `نظریه نهایی و استنباط کارشناس رسمی:\nبا تفکیک کامل «مفروضات مستند به مدارک»، «اظهارات طرفین» و «یافته‌های ریاضی و فنی»:\n۱. مطالبات قانونی کارگر (${laborCase.worker_name}) از کارفرما (${laborCase.employer_name}) بابت دوره ${minYear} الی ${maxYear} پس از کسر مبالغ پرداختی مستند، جمعاً به مبلغ ${calcSummary.totals.grand_total_worker_claim_rial.toLocaleString("fa-IR")} ریال (${calcSummary.totals.grand_total_worker_claim_toman.toLocaleString("fa-IR")} تومان) محاسبه و احراز می‌گردد.\n۲. بابت تکالیف بیمه‌ای موضوع ماده ۱۴۸ قانون کار، کارفرما مکلف به تدارک و واریز حق بیمه ${calcSummary.totals.total_missing_insurance_days} روز کسری کارکرد و مابه‌التفاوت مزایای مستمر مشمول بیمه به مبلغ برآوردی ${calcSummary.totals.grand_total_insurance_obligation_rial.toLocaleString("fa-IR")} ریال به سازمان تأمین اجتماعی می‌باشد.` +
        (hasAccident && laborCase.accident_data
          ? `\n۳. در خصوص حادثه ناشی از کار مورخ ${laborCase.accident_data.accident_date}، با عنایت به بررسی صحنه حادثه، گزارش بازرس کار و ماتریس رابطه سببیت، سهم عوامل مؤثر به شرح: ${computeCausalFaultShares(laborCase.accident_data.factors)
              .filter((f) => f.suggested_share_percent > 0)
              .map((f) => `${f.attributed_party} (${f.factor_title}): ${f.suggested_share_percent}٪`)
              .join(" ، ")} پیشنهاد و مستدل می‌گردد. بدیهی است تشخیص نهایی با مرجع محترم قضایی/رسیدگی‌کننده است.`
          : "");

  const full_formatted_text = [
    `بسمه تعالی`,
    title,
    `====================================================================`,
    `شماره پرونده: ${laborCase.case_code} | شماره بایگانی: ${laborCase.archive_number} | تاریخ تنظیم: ۱۴۰۵/۰۹/۱۰`,
    `مرجع محترم رسیدگی: ${laborCase.referring_authority}`,
    `شاکی (کارگر): ${laborCase.worker_name} (شغل: ${laborCase.worker_job_title})`,
    `خوانده (کارفرما): ${laborCase.employer_name} (کد کارگاه: ${laborCase.employer_workshop_code})`,
    `====================================================================\n`,
    `بخش اول — موضوع قرار کارشناسی / خواسته و مقدمه`,
    section1_referral_and_claims,
    `\nبخش دوم — فهرست مدارک و مستندات بررسی‌شده (لایه واقعیت‌های مستند)`,
    reviewedDocs.join("\n"),
    `\nبخش سوم — اظهارات و ادعاهای طرفین (لایه اظهارات تفکیک‌شده از مستندات)`,
    `• اظهارات کارگر (شاکی): ${laborCase.worker_statements}`,
    `• اظهارات کارفرما (خوانده): ${laborCase.employer_statements}`,
    `\nبخش چهارم — یافته‌های سامانه در کشف مغایرت‌ها و نواقص مستندات`,
    discLines.join("\n"),
    `\nبخش پنجم — مبانی قانونی، آیین‌نامه‌های حفاظت فنی و آرای دیوان عدالت اداری معتبر در دوره پرونده`,
    lawLines.join("\n"),
    `\nبخش ششم — گزارش تفصیلی موتور محاسبات ریاضی مستقل (حقوق، سنوات، اشعه و تأمین اجتماعی)`,
    calcLines.join("\n"),
    `\nبخش هفتم — تحلیل تخصصی حادثه ناشی از کار و ماتریس ۳سطحی رابطه سببیت`,
    accidentNarrative,
    `\nبخش هشتم — جمع‌بندی، استنباط کارشناسی و خواسته نهایی`,
    section8_final_conclusion_and_verdict,
    `\n--------------------------------------------------------------------`,
    `تنظیم و تأیید نهایی: ${expertName} — کارشناس رسمی روابط کار، تأمین اجتماعی و حفاظت فنی (${laborCase.expert_license_number})`,
  ].join("\n");

  return {
    mode,
    title,
    header_metadata: {
      case_code: laborCase.case_code,
      archive_number: laborCase.archive_number,
      referring_authority: laborCase.referring_authority,
      referral_number: laborCase.referral_number,
      referral_date: laborCase.referral_date,
      worker_name: laborCase.worker_name,
      employer_name: laborCase.employer_name,
      expert_name: expertName,
      expert_license: laborCase.expert_license_number,
      generated_date_jalali: "۱۴۰۵/۰۹/۱۰",
    },
    section1_referral_and_claims,
    section2_reviewed_documents: reviewedDocs,
    section3_discrepancies_and_deficiencies: discLines,
    section4_party_statements: {
      worker_claim: laborCase.worker_statements,
      employer_defense: laborCase.employer_statements,
    },
    section5_applicable_temporal_laws: lawLines,
    section6_deterministic_calculation_narrative: calcLines.join("\n"),
    section7_accident_causation_narrative: accidentNarrative,
    section8_final_conclusion_and_verdict,
    full_formatted_text,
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
    safety_hse: "۶. اسناد ایمنی (گواهی آموزش، رسید PPE، پرمیت کار)",
  };
  return map[cat] || cat;
}

// ============================================================================
// 9. پرونده‌های نمونه واقعی و غنی (Seed Cases) برای آزمایش تمام ۷ هسته
// ============================================================================

export const INITIAL_LABOR_APPRAISAL_CASES: LaborAppraisalCase[] = [
  {
    id: "lcase-101",
    case_code: "1405-LAB-88412",
    archive_number: "05-91204",
    title: "مطالبه حق پرتونگاری (اشعه ۵۰٪)، مابه‌التفاوت حقوق، اضافه‌کاری ۱۹۲ ساعته، سنوات و حق بیمه (پرتوکار صنعتی و NDT)",
    case_category: "wage_radiation_insurance",
    status: "ready_for_opinion",
    created_at: "2026-11-20T09:00:00Z",
    updated_at: "2026-11-30T14:30:00Z",
    worker_name: "مهرداد کاظمی نژاد",
    worker_national_id: "0069845123",
    worker_father_name: "ابراهیم",
    worker_phone: "09124457890",
    worker_job_title: "کارشناس پرتونگاری صنعتی (آزمون‌های غیرمخرب رادیوگرافی صنعتی NDT - گروه الف)",
    worker_marital_status: "married",
    worker_children_count: 2,
    employer_name: "شرکت مهندسی بازرسی فنی و پرتونگاری صنعت‌پرتو پارس",
    employer_national_or_reg_id: "10104895623",
    employer_workshop_code: "0048912057",
    employer_address: "تهران، کیلومتر ۱۴ جاده مخصوص کرج، شهرک صنعتی، خیابان چهارم، پلاک ۱۸",
    referring_authority: "هیأت حل اختلاف اداره تعاون، کار و رفاه اجتماعی غرب تهران",
    referral_number: "1405/42/9918",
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
        key_extracted_facts: "شروع کار ۱۴۰۱/۰۱/۰۱ به عنوان پرتوکار صنعتی رادیوگرافی NDT؛ پایان کار ۱۴۰۴/۱۲/۲۹",
        stated_start_date: "۱۴۰۱/۰۱/۰۱",
        stated_end_date: "۱۴۰۴/۱۲/۲۹",
        stated_job_title: "پرتوکار صنعتی گروه الف",
        verified: true,
      },
      {
        id: "doc-101-2",
        category: "safety_hse",
        title: "گزارش دزیمتری فردی (TLD / فیلم‌بج) و تاییدیه پرتوکاری گروه الف",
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
        key_extracted_facts: "پرداخت حقوق پایه بدون ردیف حق اشعه؛ در سال ۱۴۰۳ حقوق پایه پرداختی ۶۵,۰۰۰,۰۰۰ ریال (کمتر از حداقل مصوب ۷۱,۶۶۱,۸۴۰ ریال) بوده است.",
        stated_monthly_wage: 65000000,
        verified: true,
      },
      {
        id: "doc-101-4",
        category: "insurance",
        title: "سابقه کلی بیمه تأمین اجتماعی (کد کارگاه 0048912057)",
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
    case_code: "1405-ACC-77309",
    archive_number: "05-88410",
    title: "پرونده جامع حادثه ناشی از کار (سقوط از داربست در ارتفاع ۶.۵ متری و نقص عضو) + مطالبات معوق مزدی و بیمه‌ای",
    case_category: "comprehensive",
    status: "ready_for_opinion",
    created_at: "2026-11-24T10:15:00Z",
    updated_at: "2026-11-30T16:40:00Z",
    worker_name: "علی‌اصغر رحیمیان",
    worker_national_id: "0081452369",
    worker_father_name: "محمود",
    worker_phone: "09127783412",
    worker_job_title: "استادکار نصاب نمای صنعتی و اسکلت فلزی",
    worker_marital_status: "married",
    worker_children_count: 1,
    employer_name: "شرکت ساختمانی و ابنیه سازان افق البرز",
    employer_national_or_reg_id: "10109945120",
    employer_workshop_code: "0091845231",
    employer_address: "تهران، منطقه ۲۲، بلوار شهید خرازی، پروژه برج اداری افق",
    referring_authority: "شعبه ۱۰۸ دادگاه کیفری دو تهران و هیأت تشخیص اداره کار شمال‌غرب",
    referral_number: "1405/68/33104",
    referral_date: "۱۴۰۵/۰۸/۲۸",
    referral_subject:
      "بررسی فنی صحنه حادثه سقوط از ارتفاع مورخ ۱۴۰۴/۰۷/۱۴، تشخیص علل و عوامل مؤثر، تحلیل رابطه سببیت و تعیین سهم تقصیر هر یک از عوامل + محاسبه مطالبات مزدی و سنوات سال‌های ۱۴۰۳ و ۱۴۰۴",
    claimed_start_date: "۱۴۰۳/۰۲/۰۱",
    claimed_end_date: "۱۴۰۴/۰۷/۱۴",
    termination_type: "accident_termination",
    worker_statements:
      "در طبقه دوم نمای شرقی در ارتفاع ۶.۵ متری روی داربست مشغول نصب ورق کامپوزیت بودم؛ تخته زیرپایی داربست لق بود و هیچ نرده حفاظتی یا طناب عمری (Lifeline) برای بستن قلاب کمربند تعبیه نشده بود. با لغزش تخته زیرپایی به پایین سقوط کردم. کارفرما کمربند ایمنی ساده (تک‌تسمه کمری غیراستاندارد) داده بود اما نقطه مهاری وجود نداشت.",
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
        key_extracted_facts: "داربست فلزی فاقد مهاربندی به سازه، فاقد نرده حفاظتی ۹۰ سانتی‌متری و پاخور، و فاقد طناب عمر (Lifeline) بوده است.",
        verified: true,
      },
      {
        id: "doc-102-2",
        category: "accident",
        title: "گواهی پزشکی قانونی و پرونده بیمارستانی",
        doc_date: "۱۴۰۴/۰۹/۰۵",
        issuer: "سازمان پزشکی قانونی استان تهران",
        key_extracted_facts: "شکستگی مهره L2 ستون فقرات، شکستگی استخوان پاشنه دو پا و تعیین ۳۵٪ نقص عضو دائم ناشی از سقوط از ارتفاع",
        verified: true,
      },
      {
        id: "doc-102-3",
        category: "safety_hse",
        title: "رسید تحویل انبار تجهیزات کارگاه",
        doc_date: "۱۴۰۳/۰۲/۰۵",
        issuer: "انبار کارگاه شرکت افق البرز",
        key_extracted_facts: "تحویل ۱ عدد کلاه ایمنی، ۱ جفت کفش ایمنی و ۱ عدد کمربند کمری ساده؛ عدم تحویل هارنس کامل (Full Body Harness) و عدم وجود گواهی آموزش کار در ارتفاع",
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
      location_details: "تهران، منطقه ۲۲، پروژه برج افق، تراز +6.50 متر نمای شرقی روی داربست فلزی",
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
        "بازرس کار علت اصلی حادثه را عدم ایمن‌سازی داربست، نبود نرده حفاظتی و پاخور، عدم نصب طناب عمر (Lifeline) و عدم نظارت سرپرست کارگاه اعلام نموده است.",
      forensic_medical_summary:
        "صدمات وارده شامل شکستگی مهره کمری L2 و هر دو استخوان پاشنه پا، کاملاً منطبق با مکانیسم سقوط از ارتفاع ۶.۵ متری است.",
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
            "کارفرما تکلیف آمره قانونی در نصب نرده حفاظتی ۹۰ سانتی‌متری، مهار تخته زیرپایی کامل و نصب طناب عمر مستقل (Lifeline) داشته که هیچ‌یک انجام نشده است. حتی در صورت بستن کمربند توسط کارگر، نقطه اتکایی برای مهار سقوط وجود نداشته است.",
          arguments_against:
            "کارفرما به تحویل کلاه و کفش و کمربند کمری استناد کرده است، اما کمربند کمری بدون هارنس کامل و بدون طناب عمر در ارتفاع ۶.۵ متری کارایی فنی برای توقف سقوط ندارد.",
          suggested_share_percent: 55,
          causal_explanation:
            "رابطه سببیت مستقیم و اصلی: فقدان حفاظ колекتور (نرده داربست) و نبود طناب عمر، علت مستقیم تبدیل لغزش پا به سقوط ۶.۵ متری بوده است.",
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
            "ماده ۷ و ۲۶ آیین‌نامه ایمنی کار در ارتفاع (عدم صدور Permit)",
          ],
          arguments_for:
            "سرپرست کارگاه پیش از اعزام کارگر به تراز +6.50 متر مکلف به بازدید فنی داربست، چک‌لیست مجوز کار در ارتفاع و جلوگیری از کار روی تخته زیرپایی لق بوده است.",
          arguments_against:
            "سرپرست مدعی حضور در بخش دیگری از کارگاه بوده که رافع تکلیف نظارتی پیش از شروع عملیات پرخطر نیست.",
          suggested_share_percent: 20,
          causal_explanation:
            "اجازه شروع کار بر روی داربست ناقص و بدون صدور پرمیت ایمنی، حلقه دوم در زنجیره سببیت وقوع حادثه بوده است.",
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
            "عدم آموزش رسمی رویه‌های توقف کار در شرایط ناایمن (Stop Work Authority) در بروز حادثه مؤثر بوده است.",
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
          level2_causally_linked: false, // مهم: تخلف وجود دارد اما رابطه سببیت با سقوط ندارد!
          level3_impact_weight: 0,
          violated_legal_articles: ["آیین‌نامه وسایل حفاظت فردی (PPE)"],
          arguments_for: "کارفرما اثبات نموده کارگر در لحظه حادثه دستکش ایمنی به دست نداشته است.",
          arguments_against:
            "حادثه از نوع «سقوط از ارتفاع به علت لغزش تخته زیرپایی داربست» بوده و پوشیدن یا نپوشیدن دستکش کار هیچ تأثیری در جلوگیری از لغزش تخته زیرپایی یا توقف سقوط ۶.۵ متری نداشته است.",
          suggested_share_percent: 0,
          causal_explanation:
            "فقدان رابطه سببیت (Level 2 = False): اگرچه نپوشیدن دستکش یک تخلف انضباطی ایمنی است، اما در زنجیره علیت فیزیکی سقوط از داربست هیچ مداخله‌ای نداشته و سهم تقصیر آن در این حادثه صفر درصد است.",
        },
      ],
    },
  },
];

// ============================================================================
// 10. بانک تجارب و نظریات کارشناسی ناشناس‌شده (Experience & Precedent KB)
// ============================================================================

export interface AnonymizedExperienceEntry {
  id: string;
  category:
    | "سقوط از ارتفاع"
    | "برق‌گرفتگی"
    | "نقص دستگاه صنعتی و پرس"
    | "جرثقیل و بالابر"
    | "لیفتراک"
    | "فقدان تجهیزات ایمنی و فضای بسته"
    | "مطالبات حق اشعه و پرتونگاری"
    | "مطالبات مزدی و ماده ۱۴۸ بیمه";
  title: string;
  year_jalali: number;
  summary_facts_anonymized: string;
  causation_and_legal_reasoning: string;
  fault_distribution_summary: string;
  cited_regulations: string[];
  reusable_clause_template: string;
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
      "در کارگاه تولیدی، به دلیل زخمی شدن کابل تغذیه و تماس با شاسی فلزی دستگاه و فقدان چاه ارت و کلید محافظ جان (RCD 30mA)، به محض تماس دست [کارگر_شاکی] با بدنه دستگاه، حادثه برق‌گرفتگی رخ داده است.",
    causation_and_legal_reasoning:
      "به موجب ماده ۹ آیین‌نامه ایمنی برق، تجهیز تابلوهای برق کارگاهی به کلید محافظ جان (RCD) و اتصال بدنه فلزی کلیه الکتروموتورها به شبکه ارتینگ استاندارد الزامی است. در صورت وجود کلید محافظ جان سالم، جریان نشتی در کمتر از ۳۰ میلی‌ثانیه قطع می‌شد.",
    fault_distribution_summary: "کارفرما: ۸۰٪ | مسئول تأسیسات و ایمنی: ۲۰٪ | کارگر: ۰٪ (فاقد هرگونه تقصیر)",
    cited_regulations: [
      "مواد ۸۵، ۹۱ و ۹۵ قانون کار",
      "مواد ۹ و ۱۶ آیین‌نامه ایمنی برق در کارگاه‌ها",
    ],
    reusable_clause_template:
      "نشت جریان الکتریکی به بدنه فلزی دستگاه ناشی از فقدان سیستم اتصال زمین (Earthing) و عدم نصب کلید محافظ جان (RCD) در تابلو برق کارگاه، نقص فنی پنهان از دید کارگر محسوب شده و کل مسئولیت حادثه متوجه کارفرما و مسئول فنی برق کارگاه است.",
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
// 11. مستندات مهندسی نرم‌افزار تعبیه‌شده در سامانه (SRS / TAD / Data Model)
// ============================================================================

export const SYSTEM_ARCHITECTURE_DOCS = {
  srs_summary: {
    title: "سند مشخصات نیازمندی‌های نرم‌افزار (SRS — Software Requirements Specification)",
    version: "نسخه ۲.۰ — معماری ۷ هسته‌ای کارشناسی رسمی روابط کار و حوادث",
    functional_requirements: [
      "FR-01: مدیریت یکپارچه پرونده‌های کارگری و کارشناسی با طبقه‌بندی ۶گانه مستندات و موتور خودکار کشف مغایرت (Discrepancy Detector).",
      "FR-02: بانک اطلاعاتی زمان‌مند قوانین کار، ۱۰ آیین‌نامه حفاظت فنی، قانون حفاظت در برابر اشعه و آرای دیوان عدالت اداری با فیلتر اعتبار زمانی (Temporal Legal Validity).",
      "FR-03: موتور محاسبات ریاضی قطعی و مستقل از هوش مصنوعی (Deterministic Engine) برای سال‌های ۱۳۹۵ تا ۱۴۰۵ شامل حقوق، سنوات، عیدی، اضافه‌کاری (۲۲۰ و ۱۹۲ ساعت)، حق اشعه ۵۰٪/۳۵٪ و مابه‌التفاوت حق بیمه ماده ۱۴۸.",
      "FR-04: موتور تخصصی تحلیل حوادث ناشی از کار شامل بازسازی صحنه، ماتریس ۸ عامل مؤثر و مدل ۳سطحی رابطه سببیت (تفکیک وجود تخلف از مداخله در زنجیره علیت حادثه).",
      "FR-05: معماری هوش مصنوعی ترکیبی (Hybrid AI) شامل موتور قواعد داخلی به عنوان پایه و غنی‌سازی استدلال حقوقی با هوش مصنوعی خارجی پس از ناشناس‌سازی خودکار اطلاعات هویتی (PII Masking).",
      "FR-06: تولید خودکار «لایحه دفاعیه کارگر شاکی» و «نظریه رسمی کارشناسی» در ۸ گام استاندارد با تفکیک ۴ لایه (مفروضات مستند، اظهارات طرفین، یافته‌های محاسباتی/فنی و نظریه نهایی کارشناس) و خروجی رسمی Word (.doc)، Excel (.xlsx) و چاپ/PDF.",
      "FR-07: بانک تجارب و نظریات کارشناسی ناشناس‌شده با قابلیت الگوبرداری مستقیم بندهای استدلالی در پرونده‌های جدید.",
    ],
    non_functional_requirements: [
      "NFR-01 (Zero Numeric Hallucination): ممنوعیت مطلق استفاده از LLM برای جمع، ضرب یا محاسبه مابه‌التفاوت ریالی؛ ۱۰۰٪ اعداد از موتور ریاضی قطعی استخراج می‌شوند.",
      "NFR-02 (Zero Legal Citation Hallucination): هر ماده قانونی یا رأی دیوان درج‌شده در لایحه باید دارای شناسه معتبر در بانک قوانین زمان‌مند سامانه باشد.",
      "NFR-03 (Privacy & PII Protection): جایگزینی خودکار نام، کد ملی، تلفن، کد کارگاه و شماره پرونده با توکن‌های ناشناس پیش از هرگونه فراخوانی سرویس هوش مصنوعی خارجی.",
      "NFR-04 (Auditability & Human-in-the-Loop): ثبت کامل فرمول ریاضی هر ردیف محاسبه و الزام به تأیید نهایی کارشناس پیش از صدور خروجی قطعی.",
    ],
  },
  tad_summary: {
    title: "سند طراحی معماری فنی (TAD — Technical Architecture Document)",
    current_stack:
      "نسخه وب یکپارچه: React 19 + TypeScript (رابط کاربری RTL سازمانی)، Node.js / Express (بک‌اند، موتور محاسبات قطعی، موتور کشف مغایرت، لایه ناشناس‌ساز PII و درگاه امن @google/genai در سمت سرور)، موتور تولید بومی OpenXML Excel (.xlsx) و Word (.doc).",
    enterprise_deployment_blueprint: [
      "لایه سرویس‌دهی تجاری (Enterprise Target Stack): Go (Golang) / Python FastAPI برای میکروسرویس‌های محاسباتی و OCR فارسی.",
      "لایه پایگاه داده رابطه‌ای و برداری: PostgreSQL 16 + افزونه pgvector برای جستجوی ترکیبی (Full-Text فارسی + Semantic Vector Search) روی آیین‌نامه‌های حفاظت فنی و آرای دیوان عدالت اداری.",
      "لایه ذخیره‌سازی اسناد و رمزنگاری: MinIO Object Storage با رمزنگاری AES-256 در حالت سکون (Encryption at Rest) و TLS 1.3 در انتقال.",
      "لایه پردازش ناهمگام: Redis + صف وظایف برای پردازش اسناد اسکن‌شده، OCR و تولید گزارش‌های حجیم.",
    ],
  },
  relational_schema_sql: `-- مدل داده رابطه‌ای استاندارد (PostgreSQL + pgvector) سامانه هوشمند کارشناسی روابط کار
CREATE TABLE statutory_wage_tables (
    year_jalali SMALLINT PRIMARY KEY,
    daily_min_wage_rial BIGINT NOT NULL,
    monthly_min_wage_30_rial BIGINT NOT NULL,
    daily_base_seniority_rial BIGINT NOT NULL,
    monthly_housing_rial BIGINT NOT NULL,
    monthly_grocery_rial BIGINT NOT NULL,
    monthly_child_allowance_rial BIGINT NOT NULL,
    monthly_marital_allowance_rial BIGINT NOT NULL DEFAULT 0,
    radiation_point_coeff_rial BIGINT NOT NULL DEFAULT 0,
    decree_reference TEXT NOT NULL
);

CREATE TABLE temporal_legal_kb (
    id UUID PRIMARY KEY,
    doc_type VARCHAR(32) NOT NULL, -- labor_law, safety_regulation, radiation_law, court_ruling
    code_or_number VARCHAR(128) NOT NULL,
    title TEXT NOT NULL,
    issuing_authority VARCHAR(255) NOT NULL,
    approval_date_jalali VARCHAR(16) NOT NULL,
    effective_from_year SMALLINT NOT NULL,
    effective_to_year SMALLINT NULL,
    validity_status VARCHAR(24) NOT NULL, -- valid, amended, repealed, partial_validity
    key_articles_text TEXT NOT NULL,
    expert_usage_guide TEXT NOT NULL,
    embedding vector(768) -- pgvector semantic index
);

CREATE TABLE labor_appraisal_cases (
    id UUID PRIMARY KEY,
    case_code VARCHAR(64) UNIQUE NOT NULL,
    archive_number VARCHAR(64) NOT NULL,
    case_category VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL,
    worker_name VARCHAR(255) NOT NULL,
    worker_national_id VARCHAR(16) NOT NULL,
    employer_name VARCHAR(255) NOT NULL,
    employer_workshop_code VARCHAR(32),
    referring_authority TEXT NOT NULL,
    referral_number VARCHAR(64),
    referral_subject TEXT NOT NULL,
    worker_statements TEXT,
    employer_statements TEXT,
    expert_approved_by VARCHAR(128),
    expert_approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE accident_causation_factors (
    id UUID PRIMARY KEY,
    case_id UUID REFERENCES labor_appraisal_cases(id) ON DELETE CASCADE,
    factor_code VARCHAR(64) NOT NULL,
    attributed_party VARCHAR(128) NOT NULL,
    level1_violation_exists BOOLEAN NOT NULL,
    level2_causally_linked BOOLEAN NOT NULL,
    level3_impact_weight SMALLINT NOT NULL CHECK (level3_impact_weight BETWEEN 0 AND 100),
    suggested_share_percent SMALLINT NOT NULL CHECK (suggested_share_percent BETWEEN 0 AND 100),
    violated_legal_articles JSONB NOT NULL,
    arguments_for TEXT NOT NULL,
    arguments_against TEXT NOT NULL,
    causal_explanation TEXT NOT NULL
);`,
};
