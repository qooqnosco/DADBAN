import crypto from "crypto";

export type LegalDocType =
  | "law"
  | "safety_regulation"
  | "circular"
  | "divan_general_board"
  | "divan_unification"
  | "divan_annulment";

export type LegalValidityStatus = "valid" | "amended" | "repealed" | "partial";

export type LegalCategory =
  | "wages"
  | "radiation"
  | "accident_safety"
  | "social_security"
  | "hard_hazardous"
  | "procedure";

export interface LegalArticleItem {
  article_no: string;
  note_no?: string;
  text: string;
  tags: string[];
}

export interface LegalDocumentRecord {
  id: string;
  doc_type: LegalDocType;
  number: string;
  title: string;
  issuing_authority: string;
  approval_date_jalali: string;
  effective_date_jalali: string;
  effective_from_year: number;
  effective_to_year: number | null;
  last_reviewed_jalali: string;
  validity_status: LegalValidityStatus;
  related_doc_ids: string[];
  official_source: string;
  category: LegalCategory;
  summary: string;
  articles: LegalArticleItem[];
}

export interface WageYearConfig {
  year: number;
  daily_min_wage_rial: number;
  monthly_min_wage_30d_rial: number;
  daily_base_seniority_rial: number;
  housing_allowance_rial: number;
  food_allowance_rial: number;
  child_allowance_per_child_rial: number;
  marital_allowance_rial: number;
  eydi_min_rial: number;
  eydi_max_rial: number;
  radiation_point_value_rial: number;
  effective_circular: string;
  updated_at: string;
}

export type EvidenceGroupKey =
  | "employment"
  | "financial"
  | "insurance"
  | "judicial"
  | "accident"
  | "safety";

export interface CaseEvidenceDocument {
  id: string;
  group: EvidenceGroupKey;
  title: string;
  doc_date_jalali: string;
  issuer: string;
  reference_no: string;
  summary: string;
  extracted_start_jalali?: string;
  extracted_end_jalali?: string;
  extracted_monthly_wage_rial?: number | null;
  extracted_job_title?: string;
  verified_by_expert: boolean;
  uploaded_at: string;
}

export interface CaseDiscrepancyItem {
  id: string;
  severity: "critical" | "warning" | "info";
  field_label: string;
  source_a: string;
  value_a: string;
  source_b: string;
  value_b: string;
  analysis_note: string;
  resolved: boolean;
}

export interface AccidentFactorInput {
  key:
    | "employer_omission"
    | "safety_officer_omission"
    | "equipment_defect"
    | "lack_of_training"
    | "insufficient_supervision"
    | "ppe_failure"
    | "worker_negligence"
    | "concurrent_environment";
  label: string;
  violation_exists: boolean;
  has_causal_link: boolean;
  impact_weight: "none" | "low" | "medium" | "high" | "primary";
  evidence_for: string;
  evidence_against: string;
  related_regulation_ids: string[];
}

export interface AccidentSceneData {
  accident_date_jalali: string;
  accident_year: number;
  accident_time: string;
  location: string;
  accident_category:
    | "fall_from_height"
    | "electrocution"
    | "machinery_defect"
    | "crane_hoist"
    | "forklift"
    | "confined_space"
    | "lack_of_ppe"
    | "collapse_debris"
    | "other";
  equipment_involved: string;
  environmental_conditions: string;
  height_meters: number | null;
  fall_trajectory_and_mechanism: string;
  guards_and_barriers_status: string;
  safety_training_status: string;
  ppe_delivery_and_usage_status: string;
  work_instructions_status: string;
  labor_inspector_report_summary: string;
  forensic_medicine_report_summary: string;
  injury_severity: string;
  employer_reported_within_3_days: boolean;
}

export interface AccidentAnalysisResult {
  scene: AccidentSceneData;
  factors: AccidentFactorInput[];
  non_causal_violations: Array<{
    factor_key: string;
    label: string;
    note: string;
  }>;
  proposed_contributions: Array<{
    party_or_factor: string;
    role: "employer" | "safety_supervisor" | "worker" | "equipment_environment";
    proposed_share_pct: number;
    legal_duties: string[];
    evidence_for: string;
    evidence_against: string;
    causation_reasoning: string;
  }>;
  applicable_regulations: Array<{
    doc_id: string;
    title: string;
    number: string;
    articles: string[];
  }>;
  legal_basis_summary: string;
  judicial_disclaimer: string;
  analyzed_at: string;
}

export interface SavedCalculationSnapshot {
  id: string;
  calc_type: "wages" | "radiation" | "social_security";
  title: string;
  total_claim_rial: number;
  total_paid_rial: number;
  net_payable_rial: number;
  formula_version: string;
  computed_at: string;
  summary_lines: string[];
  rows: Array<Record<string, string | number>>;
  legal_citations: string[];
  inputs: Record<string, unknown>;
}

export interface GeneratedLegalDocument {
  id: string;
  doc_mode: "worker_brief" | "expert_opinion";
  title: string;
  target_authority: string;
  ai_mode: "internal_only" | "hybrid_external_masked";
  status: "draft" | "approved";
  approved_by?: string;
  approved_at?: string;
  masked_preview?: string;
  sections: {
    subject_and_claims: string;
    reviewed_evidence: string;
    discrepancies_and_gaps: string;
    documented_facts: string;
    party_statements: string;
    legal_foundations: string;
    calculations_summary: string;
    accident_causation_summary: string;
    system_findings: string;
    expert_conclusion: string;
  };
  full_text: string;
  created_at: string;
  updated_at: string;
}

export interface LaborAppraisalCase {
  id: string;
  case_number: string;
  referral_number: string;
  referral_authority: string;
  referral_date_jalali: string;
  case_type: "wage_claim" | "radiation_claim" | "workplace_accident" | "social_security" | "mixed";
  status: "intake" | "reviewing" | "calculating" | "draft_ready" | "expert_approved";
  worker: {
    full_name: string;
    national_id: string;
    phone: string;
    job_title: string;
    insurance_code: string;
    marital_status: "single" | "married";
    children_count: number;
  };
  employer: {
    name: string;
    workshop_code: string;
    representative_name: string;
    address: string;
    industry_type: string;
  };
  claimed_start_year: number;
  claimed_end_year: number;
  claimed_start_jalali: string;
  claimed_end_jalali: string;
  referral_subject: string;
  claims: string[];
  worker_statements: string;
  employer_statements: string;
  documents: CaseEvidenceDocument[];
  discrepancies: CaseDiscrepancyItem[];
  calculations: SavedCalculationSnapshot[];
  accident_analysis: AccidentAnalysisResult | null;
  generated_documents: GeneratedLegalDocument[];
  audit_log: Array<{
    id: string;
    actor: string;
    action: string;
    detail: string;
    created_at: string;
  }>;
  created_at: string;
  updated_at: string;
}

export interface ExperienceBankRecord {
  id: string;
  category:
    | "fall_from_height"
    | "electrocution"
    | "machinery_defect"
    | "crane_hoist"
    | "forklift"
    | "lack_of_ppe"
    | "wage_dispute"
    | "radiation_pay"
    | "hard_hazardous";
  title: string;
  year_range: string;
  anonymized_summary: string;
  key_legal_citations: string[];
  methodology_notes: string;
  outcome_highlights: string;
  approved_by: string;
  created_at: string;
}

// ============================================================================
// 1. Supreme Labor Council Approved Wage Tables (1395 - 1405) — Rials
// ============================================================================
export const wageYearTables: WageYearConfig[] = [
  {
    year: 1395,
    daily_min_wage_rial: 270722,
    monthly_min_wage_30d_rial: 8121660,
    daily_base_seniority_rial: 10000,
    housing_allowance_rial: 200000,
    food_allowance_rial: 1100000,
    child_allowance_per_child_rial: 812166,
    marital_allowance_rial: 0,
    eydi_min_rial: 16243320,
    eydi_max_rial: 24364980,
    radiation_point_value_rial: 15500,
    effective_circular: "بخشنامه مزد ۱۳۹۵ شورای عالی کار",
    updated_at: "2026-01-01T08:00:00Z",
  },
  {
    year: 1396,
    daily_min_wage_rial: 309977,
    monthly_min_wage_30d_rial: 9299310,
    daily_base_seniority_rial: 10000,
    housing_allowance_rial: 400000,
    food_allowance_rial: 1100000,
    child_allowance_per_child_rial: 929931,
    marital_allowance_rial: 0,
    eydi_min_rial: 18598620,
    eydi_max_rial: 27897930,
    radiation_point_value_rial: 17500,
    effective_circular: "بخشنامه مزد ۱۳۹۶ شورای عالی کار",
    updated_at: "2026-01-01T08:00:00Z",
  },
  {
    year: 1397,
    daily_min_wage_rial: 370423,
    monthly_min_wage_30d_rial: 11112690,
    daily_base_seniority_rial: 17000,
    housing_allowance_rial: 400000,
    food_allowance_rial: 1100000,
    child_allowance_per_child_rial: 1111269,
    marital_allowance_rial: 0,
    eydi_min_rial: 22225380,
    eydi_max_rial: 33338070,
    radiation_point_value_rial: 21000,
    effective_circular: "بخشنامه مزد ۱۳۹۷ شورای عالی کار",
    updated_at: "2026-01-01T08:00:00Z",
  },
  {
    year: 1398,
    daily_min_wage_rial: 505627,
    monthly_min_wage_30d_rial: 15168810,
    daily_base_seniority_rial: 23333,
    housing_allowance_rial: 1000000,
    food_allowance_rial: 1900000,
    child_allowance_per_child_rial: 1516881,
    marital_allowance_rial: 0,
    eydi_min_rial: 30337620,
    eydi_max_rial: 45506430,
    radiation_point_value_rial: 26500,
    effective_circular: "بخشنامه مزد ۱۳۹۸ شورای عالی کار",
    updated_at: "2026-01-01T08:00:00Z",
  },
  {
    year: 1399,
    daily_min_wage_rial: 636809,
    monthly_min_wage_30d_rial: 19104270,
    daily_base_seniority_rial: 58333,
    housing_allowance_rial: 3000000,
    food_allowance_rial: 4000000,
    child_allowance_per_child_rial: 1910427,
    marital_allowance_rial: 0,
    eydi_min_rial: 38208540,
    eydi_max_rial: 57312810,
    radiation_point_value_rial: 34000,
    effective_circular: "بخشنامه اصلاحی مزد تیر ۱۳۹۹ شورای عالی کار",
    updated_at: "2026-01-01T08:00:00Z",
  },
  {
    year: 1400,
    daily_min_wage_rial: 885165,
    monthly_min_wage_30d_rial: 26554950,
    daily_base_seniority_rial: 46667,
    housing_allowance_rial: 4500000,
    food_allowance_rial: 6000000,
    child_allowance_per_child_rial: 2655495,
    marital_allowance_rial: 0,
    eydi_min_rial: 53109900,
    eydi_max_rial: 79664850,
    radiation_point_value_rial: 46000,
    effective_circular: "بخشنامه مزد ۱۴۰۰ شورای عالی کار",
    updated_at: "2026-01-01T08:00:00Z",
  },
  {
    year: 1401,
    daily_min_wage_rial: 1393250,
    monthly_min_wage_30d_rial: 41797500,
    daily_base_seniority_rial: 70000,
    housing_allowance_rial: 6500000,
    food_allowance_rial: 8500000,
    child_allowance_per_child_rial: 4179750,
    marital_allowance_rial: 0,
    eydi_min_rial: 83595000,
    eydi_max_rial: 125392500,
    radiation_point_value_rial: 68000,
    effective_circular: "بخشنامه مزد ۱۴۰۱ شورای عالی کار (افزایش ۵۷.۴٪)",
    updated_at: "2026-01-01T08:00:00Z",
  },
  {
    year: 1402,
    daily_min_wage_rial: 1769428,
    monthly_min_wage_30d_rial: 53082840,
    daily_base_seniority_rial: 70000,
    housing_allowance_rial: 9000000,
    food_allowance_rial: 11000000,
    child_allowance_per_child_rial: 5308284,
    marital_allowance_rial: 0,
    eydi_min_rial: 106165680,
    eydi_max_rial: 159248520,
    radiation_point_value_rial: 85000,
    effective_circular: "بخشنامه مزد ۱۴۰۲ شورای عالی کار (افزایش ۲۷٪)",
    updated_at: "2026-01-01T08:00:00Z",
  },
  {
    year: 1403,
    daily_min_wage_rial: 2388728,
    monthly_min_wage_30d_rial: 71661840,
    daily_base_seniority_rial: 70000,
    housing_allowance_rial: 9000000,
    food_allowance_rial: 14000000,
    child_allowance_per_child_rial: 7166184,
    marital_allowance_rial: 5000000,
    eydi_min_rial: 143323680,
    eydi_max_rial: 214985520,
    radiation_point_value_rial: 110000,
    effective_circular: "بخشنامه مزد ۱۴۰۳ شورای عالی کار (افزایش ۳۵.۳٪ + حق تأهل)",
    updated_at: "2026-01-01T08:00:00Z",
  },
  {
    year: 1404,
    daily_min_wage_rial: 3463656,
    monthly_min_wage_30d_rial: 103909680,
    daily_base_seniority_rial: 94000,
    housing_allowance_rial: 9000000,
    food_allowance_rial: 22000000,
    child_allowance_per_child_rial: 10390968,
    marital_allowance_rial: 5000000,
    eydi_min_rial: 207819360,
    eydi_max_rial: 311729040,
    radiation_point_value_rial: 155000,
    effective_circular: "بخشنامه مزد ۱۴۰۴ شورای عالی کار (افزایش ۴۵٪)",
    updated_at: "2026-01-01T08:00:00Z",
  },
  {
    year: 1405,
    daily_min_wage_rial: 4502753,
    monthly_min_wage_30d_rial: 135082590,
    daily_base_seniority_rial: 120000,
    housing_allowance_rial: 12000000,
    food_allowance_rial: 28000000,
    child_allowance_per_child_rial: 13508259,
    marital_allowance_rial: 7000000,
    eydi_min_rial: 270165180,
    eydi_max_rial: 405247770,
    radiation_point_value_rial: 200000,
    effective_circular: "بخشنامه مزد ۱۴۰۵ شورای عالی کار (قابل ویرایش مطابق ابلاغ رسمی)",
    updated_at: "2026-03-21T08:00:00Z",
  },
];

// ============================================================================
// 2. Temporal Legal Knowledge Base (Laws, 10 Safety Regulations, Divan Rulings)
// ============================================================================
export const legalKnowledgeBase: LegalDocumentRecord[] = [
  {
    id: "law-labor-1369",
    doc_type: "law",
    number: "مصوب ۱۳۶۹/۰۸/۲۹",
    title: "قانون کار جمهوری اسلامی ایران (مواد کلیدی مزد، سنوات، بیمه و ایمنی)",
    issuing_authority: "مجمع تشخیص مصلحت نظام",
    approval_date_jalali: "1369/08/29",
    effective_date_jalali: "1369/11/17",
    effective_from_year: 1369,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["reg-safety-construction", "reg-safety-ppe", "law-social-security-1354"],
    official_source: "روزنامه رسمی کشور شماره ۱۳۳۸۷",
    category: "wages",
    summary: "مبنای اصلی تعیین رابطه کارگری و کارفرمایی، حداقل مزد، اضافه‌کاری، سنوات، حفاظت فنی و تکلیف بیمه‌ای کارفرما.",
    articles: [
      {
        article_no: "ماده ۲ و ۳",
        text: "کارگر کسی است که به هر عنوان در مقابل دریافت حق‌السعی اعم از مزد، حقوق، سهم سود و سایر مزایا به درخواست کارفرما کار می‌کند. کارفرما شخص حقیقی یا حقوقی است که کارگر به درخواست و به حساب او کار می‌کند.",
        tags: ["رابطه کاری", "کارگر", "کارفرما"],
      },
      {
        article_no: "ماده ۲۴",
        text: "در صورت خاتمه قرارداد کار، کار معین یا مدت موقت، کارفرما مکلف است به کارگری که مطابق قرارداد یک سال یا بیشتر به کار اشتغال داشته است برای هر سال سابقه اعم از متوالی یا متناوب بر اساس آخرین حقوق مبلغی معادل یک ماه حقوق به عنوان مزایای پایان کار (سنوات) به وی پرداخت نماید.",
        tags: ["سنوات", "پایان کار"],
      },
      {
        article_no: "ماده ۳۴، ۳۵، ۳۶ و ۳۷",
        text: "کلیه دریافت‌های قانونی که کارگر به اعتبار قرارداد کار اعم از مزد یا حقوق، کمک عائله‌مندی، هزینه مسکن، خواربار، ایاب و ذهاب، مزایای غیرنقدی، پاداش افزایش تولید و نظایر آن دریافت می‌نماید حق‌السعی نامیده می‌شود. پرداخت مزد باید به ترتیب و در مواعد مقرر انجام شود.",
        tags: ["مزد", "حق السعی", "مزایا"],
      },
      {
        article_no: "ماده ۴۱",
        text: "شورای عالی کار همه‌ساله موظف است میزان حداقل مزد کارگران را برای نقاط مختلف کشور و یا صنایع مختلف با توجه به نرخ تورم و سبد معیشت تعیین نماید. پرداخت کمتر از مصوبه شورای عالی کار غیرقانونی است.",
        tags: ["حداقل دستمزد", "شورای عالی کار"],
      },
      {
        article_no: "ماده ۵۱، ۵۸ و ۵۹",
        text: "ساعت کار عادی ۴۴ ساعت در هفته است. برای هر ساعت کار در شب (۲۲ تا ۶ بامداد) ۳۵٪ فوق‌العاده شب‌کاری و برای هر ساعت کار اضافی ۴۰٪ اضافه بر مزد هر ساعت کار عادی (ضریب ۱.۴) به کارگر تعلق می‌گیرد.",
        tags: ["اضافه کاری", "شب کاری", "ساعت کار"],
      },
      {
        article_no: "ماده ۵۶",
        text: "کارگری که در طول ماه به طور نوبتی کار می‌کند، برای نوبت‌کاری صبح و عصر ۱۰٪، صبح و عصر و شب ۱۵٪ و صبح و شب یا عصر و شب ۲۲.۵٪ فوق‌العاده نوبت‌کاری دریافت می‌کند.",
        tags: ["نوبت کاری"],
      },
      {
        article_no: "ماده ۶۲ و ۶۴ و ۶۶",
        text: "روز جمعه روز تعطیل هفتگی با استفاده از مزد است و کار در روز جمعه با وجود روز تعطیل دیگر مستحق ۴۰٪ فوق‌العاده است. مرخصی استحقاقی سالانه کارگران یک ماه (۲۶ روز کاری) با مزد است و حداکثر ۹ روز آن قابل ذخیره در هر سال می‌باشد.",
        tags: ["جمعه کاری", "مرخصی"],
      },
      {
        article_no: "ماده ۸۵",
        text: "برای صیانت نیروی انسانی و منابع مادی کشور رعایت دستورالعمل‌هایی که از طریق شورای عالی حفاظت فنی (جهت تأمین حفاظت فنی) و وزارت بهداشت (جهت جلوگیری از بیماری‌های حرفه‌ای) تدوین می‌شود، برای کلیه کارگاه‌ها، کارفرمایان، کارگران و کارآموزان الزامی است.",
        tags: ["حفاظت فنی", "حادثه کار", "ایمنی"],
      },
      {
        article_no: "ماده ۹۱",
        text: "کارفرمایان و مسئولان کلیه واحدها مکلفند بر اساس مصوبات شورای عالی حفاظت فنی برای تأمین حفاظت و سلامت و بهداشت کارگران در محیط کار، وسایل و امکانات لازم را تهیه و در اختیار آنان قرار داده و چگونگی کاربرد وسایل فوق‌الذکر را به آنان بیاموزند و در خصوص رعایت مقررات حفاظتی و بهداشتی نظارت نمایند. افراد مذکور نیز ملزم به استفاده و نگهداری از وسایل حفاظتی و بهداشتی فردی و اجرای دستورالعمل‌های مربوطه کارگاه می‌باشند.",
        tags: ["وسایل حفاظت فردی", "آموزش ایمنی", "نظارت", "تکلیف کارگر", "حادثه کار"],
      },
      {
        article_no: "ماده ۹۳ و ۹۴",
        text: "به منظور جلب مشارکت کارگران و نظارت بر حسن اجرای مقررات حفاظتی و بهداشتی در محیط کار، کمیته حفاظت فنی و بهداشت کار تشکیل می‌گردد.",
        tags: ["کمیته حفاظت فنی", "ایمنی"],
      },
      {
        article_no: "ماده ۹۵",
        note_no: "تبصره ۱ و ۲",
        text: "مسئولیت اجرای مقررات و ضوابط فنی و بهداشت کار بر عهده کارفرما یا مسئولین واحدهای موضوع ذکر شده در ماده ۸۵ این قانون خواهد بود. هرگاه بر اثر عدم رعایت مقررات مذکور از سوی کارفرما یا مسئولین واحد، حادثه‌ای رخ دهد، شخص کارفرما یا مسئول مذکور از نظر کیفری و حقوقی و نیز مجازات‌های مندرج در این قانون مسئول است. تبصره ۱: کارفرما یا مسئولان واحدها موظفند کلیه حوادث ناشی از کار را در دفتر ویژه ثبت و مراتب را حداکثر ظرف سه روز کاری کتباً به اداره کار اطلاع دهند.",
        tags: ["مسئولیت کارفرما", "حادثه کار", "گزارش ۳ روزه", "قصور"],
      },
      {
        article_no: "ماده ۹۶",
        text: "به منظور اجرای صحیح این قانون و ضوابط حفاظت فنی، اداره کل بازرسی وزارت کار تشکیل و گزارش بازرسان کار در حدود وظایف و اختیارات خود در حکم گزارش ضابطان دادگستری است.",
        tags: ["بازرس کار", "گزارش حادثه"],
      },
      {
        article_no: "ماده ۱۴۸",
        text: "کارفرمایان کارگاه‌های مشمول این قانون مکلفند بر اساس قانون تأمین اجتماعی، نسبت به بیمه نمودن کارگران واحد خود اقدام نمایند.",
        tags: ["تامین اجتماعی", "بیمه"],
      },
    ],
  },
  {
    id: "law-radiation-1368",
    doc_type: "law",
    number: "مصوب ۱۳۶۸/۰۱/۲۰",
    title: "قانون حفاظت در برابر اشعه و آیین‌نامه اجرایی آن (حق اشعه و پرتونگاری)",
    issuing_authority: "مجلس شورای اسلامی",
    approval_date_jalali: "1368/01/20",
    effective_date_jalali: "1368/03/01",
    effective_from_year: 1368,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["divan-radiation-1467", "divan-radiation-continuous"],
    official_source: "روزنامه رسمی شماره ۱۲۸۶۴",
    category: "radiation",
    summary: "مقررات حمایتی پرتوکاران شاغل در محیط‌های پرتوزا شامل فوق‌العاده کار با اشعه تا ۵۰٪، کاهش ساعت کار، مرخصی اشعه و افزایش سنواتی.",
    articles: [
      {
        article_no: "ماده ۲۰ بند ۱",
        text: "کاهش ساعات کار هفتگی پرتوکاران به میزان ۲۵ درصد ساعت کار مقرر برای سایر کارکنان (بدون کاهش حقوق و مزایا).",
        tags: ["حق اشعه", "کاهش ساعت کار", "پرتوکار"],
      },
      {
        article_no: "ماده ۲۰ بند ۲",
        text: "افزایش مدت مرخصی استحقاقی سالانه تا یک ماه در سال به ازای اشتغال مستمر با اشعه (مرخصی اشعه غیرقابل ذخیره در سنوات بعدی در صورت اعطا و قابل مطالبه معادل ریالی در صورت عدم اعطا از سوی کارفرما).",
        tags: ["مرخصی اشعه", "پرتونگاری"],
      },
      {
        article_no: "ماده ۲۰ بند ۳",
        text: "افزایش مدت خدمت مورد قبول تا یک سال به ازای هر یک سال کار با اشعه حداکثر تا ده سال جهت بازنشستگی.",
        tags: ["سخت و زیان آور", "پرتوکاری"],
      },
      {
        article_no: "ماده ۲۰ بند ۴",
        text: "پرداخت تا ۵۰ درصد حقوق و مزایا به عنوان فوق‌العاده کار با اشعه بر اساس گروه پرتوکاری (گروه الف و ب) و نوع منبع پرتوزا.",
        tags: ["فوق العاده اشعه", "۵۰ درصد", "حق پرتونگاری"],
      },
    ],
  },
  {
    id: "law-social-security-1354",
    doc_type: "law",
    number: "مصوب ۱۳۵۴/۰۴/۰۳ و اصلاحات بعدی",
    title: "قانون تأمین اجتماعی و قانون مشاغل سخت و زیان‌آور (مواد ۲۸، ۳۰، ۳۶، ۳۹، ۶۶ و تبصره ۲ ماده ۷۶)",
    issuing_authority: "مجلس شورای اسلامی",
    approval_date_jalali: "1354/04/03",
    effective_date_jalali: "1354/05/01",
    effective_from_year: 1354,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "amended",
    related_doc_ids: ["divan-ss-art148", "divan-hard-jobs-4pct"],
    official_source: "روزنامه رسمی کشور",
    category: "social_security",
    summary: "مبانی محاسبه حق بیمه ۳۰٪ (۲۰٪ کارفرما + ۷٪ کارگر + ۳٪ بیمه بیکاری)، دستمزد مشمول کسر حق بیمه، مشاغل سخت و زیان‌آور و ماده ۶۶ حوادث کار.",
    articles: [
      {
        article_no: "ماده ۲۸ و ۳۰",
        text: "نرخ حق بیمه ۳۰ درصد مزد یا حقوق مشمول کسر حق بیمه است (۷٪ سهم بیمه‌شده، ۲۰٪ سهم کارفرما و ۳٪ سهم بیمه بیکاری بر عهده کارفرما). کارفرما مکلف است از کلیه وجوه و مزایای نقدی مستمر حق بیمه کسر و پرداخت نماید.",
        tags: ["حق بیمه", "مشمول بیمه", "سهم کارفرما"],
      },
      {
        article_no: "ماده ۳۶ و ۳۹",
        text: "کارفرما مسئول پرداخت حق بیمه سهم خود و بیمه‌شده به سازمان است و تأخیر یا عدم ارسال لیست توسط کارفرما رافع مسئولیت سازمان در قبال بیمه‌شده پس از احراز اشتغال نیست.",
        tags: ["لیست بیمه", "مابه التفاوت حق بیمه"],
      },
      {
        article_no: "ماده ۶۶",
        text: "در صورتی که ثابت شود وقوع حادثه مستقیماً ناشی از عدم رعایت مقررات حفاظت فنی و بروز بیماری ناشی از عدم رعایت مقررات بهداشتی و احتیاط لازم از طرف کارفرما یا نمایندگان او بوده، سازمان تأمین اجتماعی هزینه‌های مربوطه را طبق ماده ۵۰ از کارفرما مطالبه و وصول خواهد نمود.",
        tags: ["حادثه کار", "ماده ۶۶", "تقصیر کارفرما"],
      },
      {
        article_no: "تبصره ۲ الحاقی ماده ۷۶",
        text: "کارهای سخت و زیان‌آور کارهایی است که در آن‌ها عوامل فیزیکی، شیمیایی، مکانیکی و بیولوژیکی محیط کار غیراستاندارد بوده و هر سال سابقه پرداخت حق بیمه در این مشاغل ۱.۵ سال محاسبه می‌گردد و ۴ درصد مستمری اضافه بر عهده کارفرماست.",
        tags: ["سخت و زیان آور", "ضریب ۱.۵", "۴ درصد"],
      },
    ],
  },
  // 10 Technical Safety Regulations
  {
    id: "reg-safety-construction",
    doc_type: "safety_regulation",
    number: "مصوب ۱۳۸۱/۰۶/۲۳ (اصلاحی ۱۳۹۲)",
    title: "آیین‌نامه حفاظتی کارگاه‌های ساختمانی",
    issuing_authority: "شورای عالی حفاظت فنی وزارت کار",
    approval_date_jalali: "1381/06/23",
    effective_date_jalali: "1381/09/01",
    effective_from_year: 1381,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "amended",
    related_doc_ids: ["reg-safety-height", "law-labor-1369"],
    official_source: "روزنامه رسمی شماره ۱۶۸۱۲",
    category: "accident_safety",
    summary: "الزامات نصب حفاظ و نرده در لبه‌های پرتگاه، ایمنی داربست‌ها، چاهک آسانسور، گودبرداری و مسئولیت صاحب‌کار و پیمانکار.",
    articles: [
      {
        article_no: "ماده ۳ و ۵",
        text: "کارفرما مکلف است پیش از شروع عملیات ساختمانی نسبت به نصب حفاظ‌های استاندارد، ایمن‌سازی معابر، پرتگاه‌ها و چاهک‌ها اقدام نموده و نظارت مستمر اعمال کند.",
        tags: ["کارگاه ساختمانی", "حفاظ لبه", "سقوط از ارتفاع"],
      },
      {
        article_no: "ماده ۴۷ تا ۶۲",
        text: "نصب، برپایی و برچیدن داربست باید صرفاً توسط افراد ذی‌صلاح و با رعایت تخته زیرپایی کامل، پاخور، نرده میانی و بالایی (ارتفاع ۹۰ تا ۱۱۰ سانتی‌متر) انجام شود.",
        tags: ["داربست", "نرده حفاظتی", "سقوط از ارتفاع"],
      },
    ],
  },
  {
    id: "reg-safety-height",
    doc_type: "safety_regulation",
    number: "مصوب ۱۳۸۹/۱۲/۱۷",
    title: "آیین‌نامه ایمنی کار در ارتفاع",
    issuing_authority: "شورای عالی حفاظت فنی وزارت کار",
    approval_date_jalali: "1389/12/17",
    effective_date_jalali: "1390/02/01",
    effective_from_year: 1390,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["reg-safety-construction", "reg-safety-ppe"],
    official_source: "روزنامه رسمی شماره ۱۹۲۶۵",
    category: "accident_safety",
    summary: "تعریف کار در ارتفاع بیش از ۱.۲ متر، الزام سیستم‌های جمعی جلوگیری از سقوط (نرده و تور)، سامانه مهار سقوط (هارنس و لنیارد) و گواهی صلاحیت.",
    articles: [
      {
        article_no: "ماده ۱ و ۴",
        text: "هرگونه کار در ارتفاع بیش از ۱.۲ متر از سطح مبنا مشمول این آیین‌نامه بوده و کارفرما مکلف به اولویت‌دهی به حفاظت جمعی (نرده، سکوی کار ایمن) پیش از وسایل فردی است.",
        tags: ["کار در ارتفاع", "۱.۲ متر", "حفاظت جمعی"],
      },
      {
        article_no: "ماده ۱۲ و ۱۵",
        text: "به‌کارگیری کارگران فاقد گواهینامه آموزش ایمنی کار در ارتفاع و بدون کمربند ایمنی کامل (Full Body Harness) متصل به نقطه تکیه‌گاه مطمئن اکیداً ممنوع است.",
        tags: ["هارنس", "آموزش کار در ارتفاع", "سقوط"],
      },
    ],
  },
  {
    id: "reg-safety-ppe",
    doc_type: "safety_regulation",
    number: "مصوب ۱۳۹۰/۰۳/۲۳",
    title: "آیین‌نامه وسایل حفاظت فردی (PPE)",
    issuing_authority: "شورای عالی حفاظت فنی وزارت کار",
    approval_date_jalali: "1390/03/23",
    effective_date_jalali: "1390/05/01",
    effective_from_year: 1390,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-labor-1369"],
    official_source: "روزنامه رسمی شماره ۱۹۳۵۰",
    category: "accident_safety",
    summary: "تکلیف کارفرما به تهیه رایگان، تحویل با رسید، آموزش نحوه استفاده و جایگزینی وسایل حفاظت فردی استاندارد و تکلیف کارگر به استفاده صحیح.",
    articles: [
      {
        article_no: "ماده ۲ و ۶",
        text: "کارفرما موظف است وسایل حفاظت فردی متناسب با نوع خطر را به صورت رایگان تهیه، آموزش لازم را ارائه و تحویل کارگر نماید و بر استفاده مستمر از آن نظارت کند.",
        tags: ["تجهیزات حفاظت فردی", "PPE", "کلاه ایمنی", "کفش ایمنی"],
      },
      {
        article_no: "ماده ۱۰",
        text: "کارگران موظفند از وسایل حفاظت فردی تحویل‌شده مطابق آموزش‌های ارائه‌شده استفاده و در نگهداری آن‌ها کوشا باشند.",
        tags: ["تکلیف کارگر", "عدم استفاده از PPE"],
      },
    ],
  },
  {
    id: "reg-safety-machinery",
    doc_type: "safety_regulation",
    number: "مصوب ۱۳۸۷/۰۸/۰۵",
    title: "آیین‌نامه حفاظتی ماشین‌آلات و ادوات صنعتی",
    issuing_authority: "شورای عالی حفاظت فنی وزارت کار",
    approval_date_jalali: "1387/08/05",
    effective_date_jalali: "1387/10/01",
    effective_from_year: 1387,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-labor-1369"],
    official_source: "روزنامه رسمی کشور",
    category: "accident_safety",
    summary: "الزام نصب حفاظ قطعات دوار، کلید توقف اضطراری (Emergency Stop)، اینترلاک ایمنی، و قفل‌گذاری و برچسب‌گذاری (LOTO) هنگام تعمیرات.",
    articles: [
      {
        article_no: "ماده ۳ و ۹",
        text: "کلیه قطعات گردنده، تسمه‌ها، چرخ‌دنده‌ها و نقاط درگیری ماشین‌آلات باید مجهز به حفاظ فیزیکی ایمن و کلید قطع اضطراری در دسترس اپراتور باشد.",
        tags: ["ماشین آلات", "حفاظ دوار", "نقص دستگاه"],
      },
      {
        article_no: "ماده ۱۸",
        text: "هرگونه تعمیر، روغن‌کاری یا نظافت ماشین‌آلات در حال حرکت ممنوع بوده و باید منبع انرژی پیش از اقدام قطع و قفل‌گذاری (LOTO) شود.",
        tags: ["تعمیرات", "قفل گذاری", "LOTO"],
      },
    ],
  },
  {
    id: "reg-safety-electrical",
    doc_type: "safety_regulation",
    number: "مصوب ۱۳۸۷/۰۳/۱۵",
    title: "آیین‌نامه ایمنی برق و سیستم‌های اتصال زمین (ارتینگ)",
    issuing_authority: "شورای عالی حفاظت فنی وزارت کار",
    approval_date_jalali: "1387/03/15",
    effective_date_jalali: "1387/05/01",
    effective_from_year: 1387,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-labor-1369"],
    official_source: "روزنامه رسمی کشور",
    category: "accident_safety",
    summary: "الزام کلید محافظ جان (RCD)، سیستم اتصال زمین استاندارد، عایق‌بندی کابل‌ها و رعایت حریم خطوط فشار متوسط و قوی.",
    articles: [
      {
        article_no: "ماده ۴ و ۱۴",
        text: "کلیه تابلوها و تجهیزات برقی کارگاه باید دارای سیستم اتصال زمین استاندارد (ارتینگ) و کلید محافظ جان (RCD) سالم باشند و رعایت حریم ایمن خطوط برق هوایی الزامی است.",
        tags: ["برق گرفتگی", "ارتینگ", "محافظ جان", "حریم برق"],
      },
    ],
  },
  {
    id: "reg-safety-cranes",
    doc_type: "safety_regulation",
    number: "مصوب ۱۳۸۹/۰۴/۱۲",
    title: "آیین‌نامه ایمنی تجهیزات بالابر و جرثقیل‌ها",
    issuing_authority: "شورای عالی حفاظت فنی وزارت کار",
    approval_date_jalali: "1389/04/12",
    effective_date_jalali: "1389/06/01",
    effective_from_year: 1389,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-labor-1369"],
    official_source: "روزنامه رسمی کشور",
    category: "accident_safety",
    summary: "گواهینامه سلامت فنی دوره‌ای جرثقیل، گواهینامه ویژه اپراتور، شیطانک قلاب، محدودکننده بار (Load Limiter) و ممنوعیت تردد زیر بار معلق.",
    articles: [
      {
        article_no: "ماده ۷ و ۲۲",
        text: "بهره‌برداری از جرثقیل و بالابر بدون گواهی بازرسی فنی معتبر، ضامن قلاب (شیطانک)، لیمیت سوئیچ و اپراتور دارای صلاحیت ممنوع است.",
        tags: ["جرثقیل", "بالابر", "لیفتراک", "بار معلق"],
      },
    ],
  },
  {
    id: "reg-safety-confined-space",
    doc_type: "safety_regulation",
    number: "مصوب ۱۳۸۹/۱۰/۲۰",
    title: "آیین‌نامه ایمنی کار در فضاهای بسته (Confined Spaces)",
    issuing_authority: "شورای عالی حفاظت فنی وزارت کار",
    approval_date_jalali: "1389/10/20",
    effective_date_jalali: "1389/12/01",
    effective_from_year: 1390,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-labor-1369"],
    official_source: "روزنامه رسمی کشور",
    category: "accident_safety",
    summary: "صدور مجوز ورود (Permit to Work)، گازسنجی پیش از ورود، تهویه اجباری، حضور نگهبان ناظر خارج از فضا و تجهیزات نجات اضطراری.",
    articles: [
      {
        article_no: "ماده ۵ و ۱۱",
        text: "ورود به مخازن، چاه‌ها و فضاهای بسته بدون صدور مجوز کار مکتوب، اندازه‌گیری اکسیژن و گازهای سمی، تهویه و استقرار فرد ناظر در بیرون اکیداً ممنوع است.",
        tags: ["فضای بسته", "گازگرفتگی", "خفگی", "مجوز کار"],
      },
    ],
  },
  {
    id: "reg-safety-committee",
    doc_type: "safety_regulation",
    number: "مصوب ۱۳۷۴ (اصلاحی ۱۳۹۳/۰۹/۰۵)",
    title: "آیین‌نامه کمیته حفاظت فنی و بهداشت کار",
    issuing_authority: "شورای عالی حفاظت فنی وزارت کار",
    approval_date_jalali: "1393/09/05",
    effective_date_jalali: "1393/11/01",
    effective_from_year: 1374,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "amended",
    related_doc_ids: ["law-labor-1369"],
    official_source: "روزنامه رسمی کشور",
    category: "accident_safety",
    summary: "الزام تشکیل کمیته حفاظت فنی در کارگاه‌های دارای ۲۵ کارگر و بیشتر و وظایف مسئول ایمنی در شناسایی مخاطرات و بررسی حوادث.",
    articles: [
      {
        article_no: "ماده ۲ و ۹",
        text: "در کارگاه‌های دارای ۲۵ نفر کارگر و بیشتر تشکیل کمیته حفاظت فنی و بهداشت کار و تعیین مسئول ایمنی تأییدصلاحیت‌شده جهت پایش مستمر ایمنی الزامی است.",
        tags: ["مسئول ایمنی", "کمیته حفاظت فنی", "نظارت ایمنی"],
      },
    ],
  },
  {
    id: "reg-safety-training",
    doc_type: "safety_regulation",
    number: "مصوب ۱۳۹۳/۰۵/۱۱",
    title: "آیین‌نامه آموزش ایمنی کارفرمایان، کارگران و کارآموزان",
    issuing_authority: "شورای عالی حفاظت فنی وزارت کار",
    approval_date_jalali: "1393/05/11",
    effective_date_jalali: "1393/07/01",
    effective_from_year: 1393,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-labor-1369"],
    official_source: "روزنامه رسمی کشور",
    category: "accident_safety",
    summary: "الزام گذراندن آموزش‌های ایمنی عمومی و تخصصی پیش از شروع کار و مستندسازی گواهی‌های آموزشی توسط کارفرما.",
    articles: [
      {
        article_no: "ماده ۳ و ۷",
        text: "به‌کارگیری کارگران پیش از گذراندن دوره‌های آموزش ایمنی عمومی و تخصصی متناسب با شغل و ثبت سوابق آموزشی در پرونده پرسنلی ممنوع است.",
        tags: ["آموزش ایمنی", "فقدان آموزش", "گواهی ایمنی"],
      },
    ],
  },
  {
    id: "reg-safety-industries",
    doc_type: "safety_regulation",
    number: "مصوب ۱۳۸۸/۰۷/۱۹",
    title: "آیین‌نامه ایمنی در صنایع، جوشکاری، برشکاری و حمل‌ونقل کارگاهی (لیفتراک)",
    issuing_authority: "شورای عالی حفاظت فنی وزارت کار",
    approval_date_jalali: "1388/07/19",
    effective_date_jalali: "1388/09/01",
    effective_from_year: 1388,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["reg-safety-machinery", "reg-safety-cranes"],
    official_source: "روزنامه رسمی کشور",
    category: "accident_safety",
    summary: "مقررات ایمنی تردد لیفتراک در سالن‌های صنعتی، تفکیک مسیر عابر پیاده، بوق دنده عقب، و ایمنی عملیات جوشکاری و صنایع فلزی.",
    articles: [
      {
        article_no: "ماده ۱۴ و ۲۸",
        text: "راننده لیفتراک باید دارای گواهینامه ویژه باشد؛ مسیر حرکت لیفتراک و عابران پیاده باید خط‌کشی و تفکیک شده و چراغ گردان و بوق دنده عقب سالم باشد.",
        tags: ["لیفتراک", "صنایع", "تفکیک مسیر"],
      },
    ],
  },
  // Divan Administrative Justice Rulings
  {
    id: "divan-radiation-1467",
    doc_type: "divan_general_board",
    number: "رأی وحدت رویه شماره ۱۴۶۷ و ۷۸۶ هیأت عمومی",
    title: "شمول فوق‌العاده کار با اشعه تا ۵۰٪ و محاسبه آن بر مبنای حقوق و فوق‌العاده‌های مستمر",
    issuing_authority: "هیأت عمومی دیوان عدالت اداری",
    approval_date_jalali: "1398/07/16",
    effective_date_jalali: "1398/08/01",
    effective_from_year: 1398,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-radiation-1368"],
    official_source: "سامانه آرای دیوان عدالت اداری",
    category: "radiation",
    summary: "تأکید بر حق پرتوکاران شاغل با پرتوهای یون‌ساز بر دریافت فوق‌العاده کار با اشعه بر مبنای قانون حفاظت در برابر اشعه و عدم جواز تضییق آن با بخشنامه‌های داخلی.",
    articles: [
      {
        article_no: "متن رأی",
        text: "فوق‌العاده کار با اشعه موضوع بند ۴ ماده ۲۰ قانون حفاظت در برابر اشعه به کلیه پرتوکاران مشمول بر اساس گروه پرتوکاری تعلق گرفته و تضییق یا کسر غیرقانونی آن به موجب دستورالعمل‌های اداری فاقد وجاهت قانونی است.",
        tags: ["حق اشعه", "پرتونگاری", "دیوان عدالت اداری"],
      },
    ],
  },
  {
    id: "divan-radiation-continuous",
    doc_type: "divan_annulment",
    number: "رأی شماره ۱۰۹۳ هیأت عمومی دیوان عدالت اداری",
    title: "تأثیر فوق‌العاده اشعه و مزایای مستمر در مبنای کسور بیمه‌ای و مزایای پایان کار",
    issuing_authority: "هیأت عمومی دیوان عدالت اداری",
    approval_date_jalali: "1400/04/01",
    effective_date_jalali: "1400/04/15",
    effective_from_year: 1400,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-radiation-1368", "law-social-security-1354"],
    official_source: "روزنامه رسمی کشور",
    category: "radiation",
    summary: "فوق‌العاده کار با اشعه به عنوان مزیت مستمر شغلی در دوره اشتغال در محیط پرتوزا مشمول کسر حق بیمه بوده و دارای آثار تبعی مزدی است.",
    articles: [
      {
        article_no: "متن رأی",
        text: "فوق‌العاده کار با اشعه که به صورت مستمر به تبع اشتغال در محیط پرتوزا پرداخت می‌گردد، جزء مزایای مستمر مشمول کسر حق بیمه محسوب شده و کارفرما مکلف به احتساب آن در لیست بیمه است.",
        tags: ["آثار بیمه ای اشعه", "مزایای مستمر", "دیوان عدالت اداری"],
      },
    ],
  },
  {
    id: "divan-wages-seniority",
    doc_type: "divan_unification",
    number: "رأی وحدت رویه شماره ۶۷۴ هیأت عمومی",
    title: "مبنای محاسبه سنوات پایان کار (ماده ۲۴) و شمول مزد ثابت و مزایای مستمر شغلی",
    issuing_authority: "هیأت عمومی دیوان عدالت اداری",
    approval_date_jalali: "1396/07/18",
    effective_date_jalali: "1396/08/01",
    effective_from_year: 1396,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-labor-1369"],
    official_source: "سامانه آرای دیوان عدالت اداری",
    category: "wages",
    summary: "مبنای محاسبه حق سنوات پایان کار آخرین مزد ثابت شامل مزد شغل و مزایای ثابت پرداختی به تبع شغل (از جمله پایه سنوات و حق جذب مستمر) می‌باشد.",
    articles: [
      {
        article_no: "متن رأی",
        text: "منظور از آخرین حقوق در ماده ۲۴ قانون کار، مزد ثابت به شرح ماده ۳۶ قانون کار شامل مزد شغل و مزایای ثابت و مستمر پرداختی به تبع شغل می‌باشد و توافق بر کمتر از آن باطل است.",
        tags: ["سنوات", "حق جذب", "مزایای مستمر", "دیوان عدالت اداری"],
      },
    ],
  },
  {
    id: "divan-ss-art148",
    doc_type: "divan_general_board",
    number: "رأی وحدت رویه شماره ۵۵۳ و ۷۲۰ هیأت عمومی",
    title: "الزام سازمان تأمین اجتماعی به اجرای آرای قطعی مراجع حل اختلاف کار (ماده ۱۴۸)",
    issuing_authority: "هیأت عمومی دیوان عدالت اداری",
    approval_date_jalali: "1399/05/14",
    effective_date_jalali: "1399/06/01",
    effective_from_year: 1399,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-labor-1369", "law-social-security-1354"],
    official_source: "روزنامه رسمی کشور",
    category: "social_security",
    summary: "سازمان تأمین اجتماعی مکلف به اجرای آرای قطعی هیأت‌های تشخیص و حل اختلاف کار در خصوص احراز سابقه و مطالبه حق بیمه از کارفرما است.",
    articles: [
      {
        article_no: "متن رأی",
        text: "پس از صدور رأی قطعی از مراجع حل اختلاف کار مبنی بر احراز رابطه کارگری و کارفرمایی و الزام به پرداخت حق بیمه وفق ماده ۱۴۸ قانون کار، سازمان تأمین اجتماعی مکلف به وصول حق بیمه از کارفرما و احتساب سابقه بیمه‌ای کارگر می‌باشد.",
        tags: ["تامین اجتماعی", "اجرای آرای قطعی", "ماده ۱۴۸"],
      },
    ],
  },
  {
    id: "divan-hard-jobs-4pct",
    doc_type: "divan_general_board",
    number: "رأی هیأت عمومی شماره ۹۷۰۹۹۷۰۹۰۵۸۱۱۷۸۲",
    title: "تکلیف کارفرما در پرداخت ۴٪ حق بیمه مشاغل سخت و زیان‌آور و احتساب ضریب ۱.۵ سال",
    issuing_authority: "هیأت عمومی دیوان عدالت اداری",
    approval_date_jalali: "1397/08/29",
    effective_date_jalali: "1397/09/15",
    effective_from_year: 1397,
    effective_to_year: null,
    last_reviewed_jalali: "1405/01/15",
    validity_status: "valid",
    related_doc_ids: ["law-social-security-1354"],
    official_source: "روزنامه رسمی کشور",
    category: "hard_hazardous",
    summary: "پس از تأیید کمیته استانی مشاغل سخت و زیان‌آور، هر سال سابقه ۱.۵ سال محسوب شده و کارفرما مکلف به پرداخت ۴٪ مستمری مربوطه است.",
    articles: [
      {
        article_no: "متن رأی",
        text: "احراز اشتغال در مشاغل سخت و زیان‌آور توسط کمیته بدوی/تجدیدنظر استان موجب استحقاق کارگر به احتساب هر سال سابقه معادل ۱.۵ سال و تکلیف کارفرما به پرداخت ۴ درصد مستمری اضافه می‌گردد.",
        tags: ["سخت و زیان آور", "کمیته استانی", "۴ درصد"],
      },
    ],
  },
];

// ============================================================================
// 3. Seeded Labor Appraisal Cases (2 Rich Realistic Expert Cases)
// ============================================================================
export const laborAppraisalCases: LaborAppraisalCase[] = [
  {
    id: "lcase-1405-001",
    case_number: "EXP-1405-101",
    referral_number: "۱۴۰۵/۹۱۲/۴۴۰۸",
    referral_authority: "هیأت حل اختلاف اداره تعاون، کار و رفاه اجتماعی (شعبه ۴)",
    referral_date_jalali: "1405/02/10",
    case_type: "mixed",
    status: "reviewing",
    worker: {
      full_name: "مهدی کریمی راد",
      national_id: "0078451293",
      phone: "09123456781",
      job_title: "کارشناس پرتونگاری (تکنسین رادیولوژی)",
      insurance_code: "48920145",
      marital_status: "married",
      children_count: 2,
    },
    employer: {
      name: "مرکز تصویربرداری پزشکی و پرتونگاری سپهر",
      workshop_code: "0124589630",
      representative_name: "دکتر حسین محمدی",
      address: "تهران، خیابان ولیعصر، پلاک ۴۱۲",
      industry_type: "درمانی و پرتونگاری",
    },
    claimed_start_year: 1399,
    claimed_end_year: 1404,
    claimed_start_jalali: "1399/01/01",
    claimed_end_jalali: "1404/12/29",
    referral_subject:
      "بررسی رابطه کارگری و کارفرمایی، کشف مغایرت سوابق بیمه با قرارداد، محاسبه مابه‌التفاوت حقوق و مزایا، سنوات، عیدی، اضافه‌کاری، فوق‌العاده حق اشعه و مابه‌التفاوت حق بیمه مشاغل سخت و زیان‌آور (۱۳۹۹ تا ۱۴۰۴)",
    claims: [
      "مطالبه مابه‌التفاوت حقوق و مزایای قانونی سال‌های ۱۳۹۹ تا ۱۴۰۴",
      "مطالبه فوق‌العاده حق پرتونگاری و اشعه (۵۰٪) و آثار تبعی آن",
      "مطالبه سنوات پایان کار (ماده ۲۴) و عیدی معوق",
      "اصلاح عنوان شغلی در لیست بیمه از «کارمند اداری» به «تکنسین پرتونگاری» و پرداخت مابه‌التفاوت حق بیمه و ۴٪ سخت و زیان‌آور",
    ],
    worker_statements:
      "شاکی اظهار داشته از ابتدای فروردین ۱۳۹۹ به عنوان تکنسین رادیولوژی در بخش پرتونگاری اشتغال داشته اما کارفرما قرارداد را از فروردین ۱۴۰۰ تنظیم کرده، عنوان شغلی را در لیست بیمه «کارمند اداری» رد کرده و فوق‌العاده ۵۰ درصدی حق اشعه را پرداخت ننموده است.",
    employer_statements:
      "نماینده کارفرما مدعی است همکاری در سال ۱۳۹۹ به‌صورت پاره‌وقت و آزمایشی بوده و حقوق توافقی ماهانه شامل کلیه مزایا پرداخت شده است.",
    documents: [
      {
        id: "ev-101",
        group: "employment",
        title: "قرارداد کار مدت موقت کارگاه",
        doc_date_jalali: "1400/01/15",
        issuer: "مرکز تصویربرداری سپهر",
        reference_no: "CNT-1400-18",
        summary: "قرارداد یک‌ساله با عنوان «کارمند اداری و پذیرش» از ۱۴۰۰/۰۱/۰۱ با دستمزد حداقل مصوب.",
        extracted_start_jalali: "1400/01/01",
        extracted_end_jalali: "1404/12/29",
        extracted_monthly_wage_rial: 26554950,
        extracted_job_title: "کارمند اداری",
        verified_by_expert: true,
        uploaded_at: "2026-05-01T09:00:00Z",
      },
      {
        id: "ev-102",
        group: "insurance",
        title: "پرینت سوابق تلفیقی سازمان تأمین اجتماعی",
        doc_date_jalali: "1405/02/05",
        issuer: "سازمان تأمین اجتماعی — شعبه ۱۵",
        reference_no: "SS-1405-8821",
        summary: "درج سابقه کارکرد از ۱۳۹۹/۰۱/۰۱ تا ۱۴۰۴/۱۲/۲۹ با عنوان شغلی «کارمند اداری» و دستمزد حداقل پایه بدون درج حق اشعه.",
        extracted_start_jalali: "1399/01/01",
        extracted_end_jalali: "1404/12/29",
        extracted_monthly_wage_rial: 26554950,
        extracted_job_title: "کارمند اداری",
        verified_by_expert: true,
        uploaded_at: "2026-05-01T09:10:00Z",
      },
      {
        id: "ev-103",
        group: "financial",
        title: "پرینت گردش حساب بانکی واریز حقوق (بانک ملت)",
        doc_date_jalali: "1405/02/06",
        issuer: "بانک ملت",
        reference_no: "BNK-9901-0412",
        summary: "واریز منظم ماهانه از حساب کارفرما از فروردین ۱۳۹۹ با مبالغ بالاتر از لیست بیمه (در سال ۱۴۰۳ حدود ۱۲۰,۰۰۰,۰۰۰ ریال ماهانه).",
        extracted_start_jalali: "1399/01/01",
        extracted_end_jalali: "1404/12/29",
        extracted_monthly_wage_rial: 120000000,
        extracted_job_title: "تکنسین پرتونگاری",
        verified_by_expert: true,
        uploaded_at: "2026-05-01T09:15:00Z",
      },
      {
        id: "ev-104",
        group: "safety",
        title: "گزارش دزیمتری فردی (فیلم‌بج) سازمان انرژی اتمی",
        doc_date_jalali: "1404/11/20",
        issuer: "دفتر حفاظت در برابر اشعه",
        reference_no: "AEOI-404-912",
        summary: "ثبت دزیمتری مستمر به نام شاکی در بخش رادیولوژی (پرتوکار گروه الف) طی سال‌های ۱۳۹۹ تا ۱۴۰۴.",
        extracted_start_jalali: "1399/01/01",
        extracted_end_jalali: "1404/12/29",
        extracted_job_title: "تکنسین پرتونگاری (پرتوکار گروه الف)",
        verified_by_expert: true,
        uploaded_at: "2026-05-01T09:20:00Z",
      },
    ],
    discrepancies: [],
    calculations: [],
    accident_analysis: null,
    generated_documents: [],
    audit_log: [
      {
        id: "aud-1",
        actor: "نرگس هدایت شوشتری",
        action: "ایجاد پرونده",
        detail: "پرونده کارشناسی مطالبات مزدی، حق اشعه و اصلاح سابقه بیمه تشکیل شد.",
        created_at: "2026-05-01T08:55:00Z",
      },
    ],
    created_at: "2026-05-01T08:55:00Z",
    updated_at: "2026-05-01T09:20:00Z",
  },
  {
    id: "lcase-1405-002",
    case_number: "EXP-1405-102",
    referral_number: "۱۴۰۵/۱۰۴/۷۷۳۱",
    referral_authority: "شعبه ۱۲ بازپرسی دادسرای عمومی و انقلاب تهران",
    referral_date_jalali: "1405/03/04",
    case_type: "workplace_accident",
    status: "reviewing",
    worker: {
      full_name: "سعید رحمانی",
      national_id: "0064921850",
      phone: "09198765432",
      job_title: "کارگر نماکار و داربست‌بند",
      insurance_code: "39102488",
      marital_status: "married",
      children_count: 1,
    },
    employer: {
      name: "شرکت پیمانکاری ابنیه سازان پارس",
      workshop_code: "0459128741",
      representative_name: "مهندس فرهاد نجفی",
      address: "تهران، منطقه ۲۲، پروژه مسکونی البرز",
      industry_type: "ساختمانی و عمرانی",
    },
    claimed_start_year: 1403,
    claimed_end_year: 1405,
    claimed_start_jalali: "1403/06/01",
    claimed_end_jalali: "1405/02/25",
    referral_subject:
      "بررسی فنی و حقوقی حادثه سقوط کارگر از داربست ارتفاع ۶ متری، بررسی مقررات حفاظت فنی نقض‌شده، تحلیل رابطه سببیت عوامل مؤثر و ارائه پیشنهاد مستدل سهم تقصیر",
    claims: [
      "تعیین علل فنی و حقوقی وقوع حادثه سقوط از ارتفاع ۶ متری",
      "بررسی قصور کارفرما، پیمانکار و مسئول ایمنی وفق مواد ۸۵، ۹۱ و ۹۵ قانون کار",
      "بررسی وضعیت تحویل وسایل حفاظت فردی (هارنس) و گواهی آموزش کار در ارتفاع",
      "پیشنهاد مستدل سهم عوامل مؤثر در وقوع حادثه جهت ارائه به شعبه بازپرسی",
    ],
    worker_statements:
      "مصدوم اعلام داشته داربست فاقد نرده حفاظتی استاندارد و تخته زیرپایی کامل بوده، هارنس و طناب نجات تحویل نشده و آموزش ایمنی کار در ارتفاع برگزار نگردیده است.",
    employer_statements:
      "کارفرما ادعا دارد کمربند ایمنی در انبار موجود بوده و کارگر به صورت شفاهی تذکر ایمنی دریافت کرده و بی‌احتیاطی نموده است.",
    documents: [
      {
        id: "ev-201",
        group: "accident",
        title: "گزارش حادثه بازرس کار اداره تعاون، کار و رفاه اجتماعی",
        doc_date_jalali: "1405/02/28",
        issuer: "اداره بازرسی کار استان تهران",
        reference_no: "INSP-1405-3391",
        summary:
          "تأیید سقوط از ارتفاع ۶ متری داربست فاقد نرده میانی و بالایی، عدم وجود رسید تحویل هارنس، فقدان گواهی آموزش کار در ارتفاع و عدم اعلام حادثه ظرف ۳ روز کاری توسط کارفرما.",
        verified_by_expert: true,
        uploaded_at: "2026-05-15T10:00:00Z",
      },
      {
        id: "ev-202",
        group: "accident",
        title: "نظریه پزشکی قانونی در خصوص صدمات مصدوم",
        doc_date_jalali: "1405/03/01",
        issuer: "سازمان پزشکی قانونی",
        reference_no: "LMO-1405-8812",
        summary: "شکستگی مهره L2، شکستگی مچ پای راست و آسیب بافت نرم ناشی از برخورد با جسم سخت (سقوط از ارتفاع).",
        verified_by_expert: true,
        uploaded_at: "2026-05-15T10:15:00Z",
      },
      {
        id: "ev-203",
        group: "judicial",
        title: "قرار ارجاع امر به کارشناس رسمی روابط کار و حوادث ناشی از کار",
        doc_date_jalali: "1405/03/04",
        issuer: "شعبه ۱۲ بازپرسی دادسرای عمومی و انقلاب",
        reference_no: "JUD-1405-7731",
        summary: "ارجاع جهت بررسی علل وقوع حادثه، تطبیق با آیین‌نامه‌های حفاظت فنی و اعلام نظر مستدل پیرامون سهم عوامل مؤثر.",
        verified_by_expert: true,
        uploaded_at: "2026-05-15T10:30:00Z",
      },
    ],
    discrepancies: [],
    calculations: [],
    accident_analysis: null,
    generated_documents: [],
    audit_log: [
      {
        id: "aud-2",
        actor: "نرگس هدایت شوشتری",
        action: "ایجاد پرونده حادثه کار",
        detail: "پرونده کارشناسی حادثه سقوط از ارتفاع ۶ متری تشکیل و گزارش بازرس کار ثبت شد.",
        created_at: "2026-05-15T10:00:00Z",
      },
    ],
    created_at: "2026-05-15T10:00:00Z",
    updated_at: "2026-05-15T10:30:00Z",
  },
];

// ============================================================================
// 4. Anonymized Experience & Precedents Bank
// ============================================================================
export const experienceBankRecords: ExperienceBankRecord[] = [
  {
    id: "exp-bank-01",
    category: "fall_from_height",
    title: "سقوط کارگر نماکار از داربست ارتفاع ۷ متری فاقد نرده حفاظتی و هارنس",
    year_range: "۱۴۰۳",
    anonymized_summary:
      "در کارگاه ساختمانی، به علت نصب غیراستاندارد داربست بدون پاخور و نرده محافظ (خلاف مواد ۴۷ تا ۶۲ آیین‌نامه کارگاه‌های ساختمانی) و عدم تحویل کمربند مهار سقوط و فقدان گواهی آموزش ایمنی کار در ارتفاع، کارگر حین جابه‌جایی مصالح سقوط نمود.",
    key_legal_citations: [
      "مواد ۸۵، ۹۱ و ۹۵ قانون کار",
      "مواد ۱، ۴، ۱۲ و ۱۵ آیین‌نامه ایمنی کار در ارتفاع",
      "مواد ۴۷ تا ۶۲ آیین‌نامه حفاظتی کارگاه‌های ساختمانی",
      "ماده ۳ آیین‌نامه آموزش ایمنی کارفرمایان و کارگران",
    ],
    methodology_notes:
      "تأخیر در اعلام حادثه (تبصره ۱ ماده ۹۵) به عنوان تخلف اداری ثبت شد اما فاقد رابطه سببیت در وقوع حادثه تشخیص داده شد. عامل اصلی سقوط، فقدان حفاظت جمعی (نرده) و حفاظت فردی (هارنس) ارزیابی شد.",
    outcome_highlights:
      "پیشنهاد مستدل سهم عوامل مؤثر: ۶۵٪ قصور کارفرما (نقص حفاظت جمعی و فقدان آموزش)، ۲۵٪ قصور سرپرست/مسئول ایمنی (عدم نظارت بر داربست)، ۱۰٪ بی‌احتیاطی کارگر (در صورت احراز دسترسی به مسیر ایمن جایگزین).",
    approved_by: "کارشناس رسمی روابط کار (آرشیو ناشناس)",
    created_at: "2026-02-10T11:00:00Z",
  },
  {
    id: "exp-bank-02",
    category: "electrocution",
    title: "برق‌گرفتگی کارگر ساختمانی بر اثر تماس میلگرد با خط فشار متوسط بدون رعایت حریم",
    year_range: "۱۴۰۲",
    anonymized_summary:
      "حین آرماتوربندی طبقه چهارم ساختمان در مجاورت شبکه ۲۰ کیلوولت بدون عایق‌بندی و استعلام حریم از شرکت توزیع برق، برخورد میلگرد با شبکه منجر به برق‌گرفتگی شدید گردید.",
    key_legal_citations: [
      "مواد ۸۵ و ۹۵ قانون کار",
      "ماده ۴ و ۱۴ آیین‌نامه ایمنی برق و ارتینگ",
      "آیین‌نامه حفاظتی کارگاه‌های ساختمانی (حریم خطوط برق)",
    ],
    methodology_notes:
      "بررسی نقشه حریم قانونی شبکه برق و نبود تابلو هشداردهنده و موانع فیزیکی عایق، مبنای احراز رابطه سببیت مستقیم قرار گرفت.",
    outcome_highlights:
      "پیشنهاد کارشناسی: ۷۵٪ کارفرما و پیمانکار به علت شروع عملیات در حریم غیرمجاز بدون اخذ مجوز و ایمن‌سازی، ۱۵٪ ناظر/مسئول ایمنی، ۱۰٪ عدم احتیاط کارگر.",
    approved_by: "کارشناس رسمی روابط کار (آرشیو ناشناس)",
    created_at: "2026-02-18T14:20:00Z",
  },
  {
    id: "exp-bank-03",
    category: "radiation_pay",
    title: "محاسبه مابه‌التفاوت حق اشعه ۵۰٪ و آثار تبعی آن برای تکنسین رادیولوژی (۱۳۹۹–۱۴۰۳)",
    year_range: "۱۳۹۹ تا ۱۴۰۳",
    anonymized_summary:
      "کارفرما عنوان شغلی پرتوکار گروه الف را در لیست بیمه «منشی/اداری» ثبت کرده و فوق‌العاده بند ۴ ماده ۲۰ قانون حفاظت در برابر اشعه را پرداخت ننموده بود. با استناد به گزارش‌های دزیمتری فردی (فیلم‌بج)، اشتغال پرتوکاری محرز شد.",
    key_legal_citations: [
      "بندهای ۱، ۲ و ۴ ماده ۲۰ قانون حفاظت در برابر اشعه (مصوب ۱۳۶۸)",
      "رأی وحدت رویه ۱۴۶۷ هیأت عمومی دیوان عدالت اداری",
      "رأی ۱۰۹۳ هیأت عمومی دیوان عدالت اداری (شمول بیمه‌ای فوق‌العاده اشعه)",
      "ماده ۱۴۸ قانون کار و تبصره ۲ ماده ۷۶ قانون تأمین اجتماعی",
    ],
    methodology_notes:
      "مابه‌التفاوت به تفکیک سال و ماه بر اساس حداقل مزد و مزایای مستمر هر سال در دوره ۱۳۹۹ تا ۱۴۰۳ محاسبه و آثار تبعی آن بر اضافه‌کاری، سنوات، مرخصی اشعه و لیست بیمه جداگانه استخراج شد.",
    outcome_highlights:
      "تأیید کامل محاسبات در هیأت حل اختلاف و صدور رأی الزام کارفرما به پرداخت کل مابه‌التفاوت حق اشعه و اصلاح لیست بیمه.",
    approved_by: "کارشناس رسمی روابط کار (آرشیو ناشناس)",
    created_at: "2026-03-02T09:40:00Z",
  },
  {
    id: "exp-bank-04",
    category: "machinery_defect",
    title: "قطع عضو انگشتان دست اپراتور دستگاه پرس ضربه‌ای فاقد حفاظ دودستی و فوتوسل",
    year_range: "۱۴۰۴",
    anonymized_summary:
      "در کارگاه تولید قطعات فلزی، دستگاه پرس فاقد سنسور نوری (فوتوسل) و کلید فرمان دودستی بود و حین جای‌گذاری قطعه، عمل‌کردن ناگهانی پدال منجر به آسیب شدید دست کارگر شد.",
    key_legal_citations: [
      "مواد ۸۵، ۹۱ و ۹۵ قانون کار",
      "ماده ۳ و ۹ آیین‌نامه حفاظتی ماشین‌آلات و ادوات صنعتی",
      "ماده ۳ آیین‌نامه آموزش ایمنی",
    ],
    methodology_notes:
      "تفکیک بین نقص ذاتی ایمنی ماشین (فقدان حفاظ نقطه عملیات) و رفتار اپراتور نشان داد حتی با وجود خطای انسانی، نصب حفاظ استاندارد مانع قطعی وقوع آسیب می‌گردید.",
    outcome_highlights:
      "پیشنهاد مستدل: ۸۰٪ کارفرما (به‌کارگیری دستگاه فاقد حفاظ ایمن و عدم آموزش)، ۲۰٪ مسئول فنی/تعمیرکار کارگاه.",
    approved_by: "کارشناس رسمی روابط کار (آرشیو ناشناس)",
    created_at: "2026-04-05T16:10:00Z",
  },
];

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
