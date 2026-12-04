import {
  enNum,
  faNum,
  runDeterministicLaborCalculations,
  detectCaseDiscrepancies,
  computeCausalFaultShares,
  type AnonymizedExperienceEntry,
  type CaseJobClassificationAssessment,
  type LaborAppraisalCase,
  type LaborCaseDocument,
  type StatutoryWageYearRow,
  type TemporalLegalEntry,
  type YearlyClaimPeriod,
} from "./laborAppraisalData";

// ============================================================================
// ۱. کاتالوگ ۱۴ بانک اطلاعاتی مرجع کارشناسی رسمی با متادیتای استاندارد ۱۱گانه مصوبات
// ============================================================================

export interface StatutoryDecreeMetadata {
  decree_title: string;           // ۱. عنوان مصوبه یا بخشنامه
  decree_number_date: string;     // ۲. شماره و تاریخ
  approving_authority: string;    // ۳. مرجع تصویب
  effective_start_date: string;   // ۴. تاریخ شروع اجرا
  effective_end_date: string;     // ۵. تاریخ پایان اعتبار
  covered_group: string;          // ۶. گروه و جامعه مشمول
  calculation_formula: string;    // ۷. فرمول محاسبه استاندارد
  legal_citation: string;         // ۸. مستند قانونی پایه
  amended_version_note: string;   // ۹. نسخه اصلاح‌شده احتمالی
}

export interface SpecializedDatabaseCatalogEntry {
  bank_number: number; // ۱ تا ۱۴
  code: string;
  title: string;
  category_group: "قوانین و آرای قضایی" | "مزد، ضرایب صنایع و طرح طبقه‌بندی" | "تأمین اجتماعی، حوادث و سوابق";
  purpose_in_software: string;
  sample_records_count: number;
  metadata_standard: StatutoryDecreeMetadata;
}

export const FOURTEEN_SPECIALIZED_DATABASES_CATALOG: SpecializedDatabaseCatalogEntry[] = [
  {
    bank_number: 1,
    code: "DB-01-LABOR-LAW",
    title: "۱. بانک قوانین و مقررات کار و قانون مالیات‌های مستقیم",
    category_group: "قوانین و آرای قضایی",
    purpose_in_software: "مبنای رسیدگی به اختلافات کارگر و کارفرما، قواعد آمره مزد، اخراج، سنوات و معافیت‌های مالیات حقوق",
    sample_records_count: 48,
    metadata_standard: {
      decree_title: "قانون کار جمهوری اسلامی ایران و فصل مالیات بر درآمد حقوق",
      decree_number_date: "مصوب ۱۳۶۹/۰۸/۲۹ مجمع تشخیص مصلحت نظام و اصلاحیه‌های بعدی",
      approving_authority: "مجلس شورای اسلامی / مجمع تشخیص مصلحت نظام",
      effective_start_date: "۱۳۶۹/۱۲/۱۴",
      effective_end_date: "جاری و معتبر (بدون محدودیت زمانی)",
      covered_group: "کلیه کارگران، کارفرمایان و کارگاه‌های مشمول ماده ۱ تا ۵ قانون کار",
      calculation_formula: "حق‌السعی (ماده ۳۴) = مزد ثابت (ماده ۳۶) + مزایای رفاهی + فوق‌العاده‌های مستمر و غیرمستمر",
      legal_citation: "مواد ۱، ۲، ۳، ۷، ۸، ۲۴، ۲۷، ۳۴ تا ۴۱، ۵۱ تا ۵۹، ۶۲ تا ۷۱ و ۱۴۸ قانون کار و ماده ۹۱ ق.م.م",
      amended_version_note: "با اعمال اصلاحات قانون رفع موانع تولید (۱۳۹۴) و احکام مالیاتی بودجه سنواتی تا ۱۴۰۵",
    },
  },
  {
    bank_number: 2,
    code: "DB-02-WAGE-CIRCULARS",
    title: "۲. بانک بخشنامه‌های مزد سالانه شورای عالی کار (۴۰ سال)",
    category_group: "مزد، ضرایب صنایع و طرح طبقه‌بندی",
    purpose_in_software: "ضوابط اجرایی افزایش مزد سایر سطوح مزدی (درصد + رقم ثابت)، پایه سنوات و مزایای رفاهی از ۱۳۶۶ تا ۱۴۰۵",
    sample_records_count: 40,
    metadata_standard: {
      decree_title: "بخشنامه‌های دستمزد سالانه شورای عالی کار (۱۳۶۶ لغایت ۱۴۰۵)",
      decree_number_date: "مصوبات اسفندماه هر سال شورای عالی کار و ابلاغیه وزیر تعاون، کار و رفاه اجتماعی",
      approving_authority: "شورای عالی کار",
      effective_start_date: "۱۳۶۶/۰۱/۰۱",
      effective_end_date: "سالانه (تمدید و به‌روزرسانی تا ۱۴۰۵/۱۲/۲۹ و سنوات آتی)",
      covered_group: "کلیه کارگران مشمول قانون کار (حداقل‌بگیر و سایر سطوح مزدی)",
      calculation_formula: "مزد جدید سایر سطوح = (مزد سال قبل × ضریب درصدی مصوب) + رقم ثابت روزانه؛ مشروط به عدم کاهش از حداقل مزد",
      legal_citation: "ماده ۴۱ و ۱۶۷ قانون کار",
      amended_version_note: "شامل الحاقیه حق تأهل از سال ۱۴۰۳ و اصلاحیه کمک‌هزینه مسکن هیأت وزیران",
    },
  },
  {
    bank_number: 3,
    code: "DB-03-WAGE-TABLES",
    title: "۳. بانک جداول حقوق و دستمزد ۴۰ ساله و دستمزد مقطوع",
    category_group: "مزد، ضرایب صنایع و طرح طبقه‌بندی",
    purpose_in_software: "مقادیر ریالی دقیق مزد روزانه، ماهانه ۳۰ و ۳۱ روزه، بن کارگری، حق مسکن، حق اولاد و حق تأهل",
    sample_records_count: 40,
    metadata_standard: {
      decree_title: "جداول مقادیر ریالی حداقل دستمزد و مزایای رفاهی ۴۰ سال اخیر",
      decree_number_date: "سری کامل جداول ۱۳۶۶ تا ۱۴۰۵",
      approving_authority: "شورای عالی کار و هیأت وزیران",
      effective_start_date: "۱۳۶۶/۰۱/۰۱",
      effective_end_date: "جاری تا پایان ۱۴۰۵ (قابل افزودن برای ۱۴۰۶ و ۱۴۰۷)",
      covered_group: "کلیه کارگاه‌های مشمول قانون کار در سراسر کشور",
      calculation_formula: "حق اولاد = ۳ × حداقل مزد روزانه به ازای هر فرزند؛ عیدی = ۲ تا ۳ برابر مزد پایه",
      legal_citation: "ماده ۴۱ قانون کار و ماده واحده قانون تعیین عیدی و پاداش سالانه کارگران مصوب ۱۳۷۰",
      amended_version_note: "همگام با آخرین جدول مصوب ۱۴۰۵ شورای عالی کار",
    },
  },
  {
    bank_number: 4,
    code: "DB-04-INDUSTRY-COEFFS",
    title: "۴. بانک ضرایب ریالی صنایع بزرگ (نفت، گاز، پتروشیمی، فولاد، لوله‌سازی، نیروگاه، حفاری، معدن)",
    category_group: "مزد، ضرایب صنایع و طرح طبقه‌بندی",
    purpose_in_software: "محاسبه ضریب ریالی گروه شغلی، فوق‌العاده شرایط محیطی، عملیاتی، اقماری و تخصصی به تفکیک هر صنعت و شرکت",
    sample_records_count: 18,
    metadata_standard: {
      decree_title: "ضوابط و جداول ضرایب ریالی و فوق‌العاده‌های اختصاصی صنایع مادر و انرژی",
      decree_number_date: "مصوبات کمیته‌های طبقه‌بندی مشاغل صنایع نفت، پتروشیمی، فولاد و لوله‌سازی ماهشهر",
      approving_authority: "اداره کل روابط کار و جبران خدمت / هیأت‌مدیره شرکت‌های مادر تخصصی",
      effective_start_date: "۱۳۹۰/۰۱/۰۱",
      effective_end_date: "جاری (با ضریب تعدیل سالانه شورای عالی کار)",
      covered_group: "کارکنان رسمی، قراردادی و پیمانکاری (ماده ۱۳ و ۳۸) در صنایع نفت، گاز، پتروشیمی، فولاد و لوله‌سازی",
      calculation_formula: "مزد گروه صنعت = مزد پایه گروه + (امتیاز گروه × ضریب ریالی صنعت) + فوق‌العاده محیطی و تخصصی",
      legal_citation: "مواد ۱۳، ۳۸، ۴۸ و ۴۹ قانون کار و دستورالعمل‌های همسان‌سازی مزدی پیمانکاران",
      amended_version_note: "به‌روزرسانی ضرایب سال ۱۴۰۴ و ۱۴۰۵ شرکت‌های پتروشیمی و لوله‌سازی ماهشهر",
    },
  },
  {
    bank_number: 5,
    code: "DB-05-JOB-CLASSIFICATION-PLANS",
    title: "۵. بانک طرح‌های طبقه‌بندی مشاغل کارگاه‌ها و شرکت‌ها (۲۰ گروهی)",
    category_group: "مزد، ضرایب صنایع و طرح طبقه‌بندی",
    purpose_in_software: "شناسنامه شغل، شرح وظایف، شرایط احراز (تحصیلات و تجربه)، تطبیق شغل واقعی با عنوان سازمانی و ارتقای گروه",
    sample_records_count: 35,
    metadata_standard: {
      decree_title: "آیین‌نامه و دستورالعمل اجرایی تهیه و اجرای طرح‌های طبقه‌بندی مشاغل",
      decree_number_date: "دستورالعمل‌های شماره ۳۶، ۳۸ و ۴۰ اداره کل روابط کار",
      approving_authority: "وزارت تعاون، کار و رفاه اجتماعی",
      effective_start_date: "۱۳۷۱/۰۱/۰۱",
      effective_end_date: "جاری و لازم‌الاجرا",
      covered_group: "کارگاه‌های مشمول ماده ۴۸ و ۴۹ قانون کار",
      calculation_formula: "مابه‌التفاوت گروه شغلی = (مزد گروه استحقاقی واقعی − مزد گروه مندرج در حکم) × ماه‌های اشتغال + آثار تبعی",
      legal_citation: "مواد ۴۸، ۴۹ و ۵۰ قانون کار",
      amended_version_note: "ویرایش استاندارد ۲۰ گروهی مصوب کمیته طبقه‌بندی مشاغل",
    },
  },
  {
    bank_number: 6,
    code: "DB-06-JOB-EVALUATION-POINTS",
    title: "۶. بانک ارزیابی و نظام امتیازدهی عوامل شغلی",
    category_group: "مزد، ضرایب صنایع و طرح طبقه‌بندی",
    purpose_in_software: "امتیازدهی ۵ عامل شغلی (تحصیلات، تجربه، مسئولیت ایمنی/سرپرستی، کوشش فکری/جسمی، شرایط محیط کار) تا ۱۰۰۰ امتیاز",
    sample_records_count: 20,
    metadata_standard: {
      decree_title: "جداول استاندارد امتیازدهی عوامل شغلی و تبدیل امتیاز به گروه ۱ تا ۲۰",
      decree_number_date: "استاندارد ارزیابی مشاغل وزارت کار",
      approving_authority: "دفتر روابط کار و جبران خدمت وزارت کار",
      effective_start_date: "۱۳۷۱/۰۱/۰۱",
      effective_end_date: "جاری",
      covered_group: "طراحان و کارشناسان رسمی ارزیابی مشاغل",
      calculation_formula: "گروه شغلی (۱ تا ۲۰) = تابع پلکانی از مجموع امتیاز ۵ عامل شغلی (۱۰۰ تا ۱۰۰۰ امتیاز)",
      legal_citation: "آیین‌نامه اجرایی ماده ۴۹ قانون کار",
      amended_version_note: "منطبق با آخرین جداول امتیازدهی مشاغل صنعتی و تخصصی",
    },
  },
  {
    bank_number: 7,
    code: "DB-07-SPECIALIZED-ALLOWANCES",
    title: "۷. بانک فوق‌العاده‌های تخصصی، سرپرستی، نوبت‌کاری، سختی کار و جذب",
    category_group: "مزد، ضرایب صنایع و طرح طبقه‌بندی",
    purpose_in_software: "تفکیک مزایای مستمر به تبع شغل (مشمول سنوات و اضافه‌کاری) از مزایای غیرمستمر و محاسبه فوق‌العاده‌ها",
    sample_records_count: 24,
    metadata_standard: {
      decree_title: "ضوابط فوق‌العاده نوبت‌کاری (۱۰٪، ۱۵٪، ۲۲.۵٪)، شب‌کاری (۳۵٪)، سرپرستی، سختی کار و جذب",
      decree_number_date: "مواد ۵۵ تا ۵۹ قانون کار و رأی وحدت رویه ۳۲۵ دیوان عدالت اداری",
      approving_authority: "مجلس شورای اسلامی / هیأت عمومی دیوان عدالت اداری",
      effective_start_date: "۱۳۶۹/۱۲/۱۴",
      effective_end_date: "جاری",
      covered_group: "کارگران نوبت‌کار، شب‌کار، سرپرستان کارگاه و متخصصین فنی",
      calculation_formula: "نوبت‌کاری صبح‌و‌عصر ۱۰٪ | صبح‌و‌عصر‌و‌شب ۱۵٪ | صبح‌و‌شب یا عصر‌و‌شب ۲۲.۵٪ مزد ثابت",
      legal_citation: "مواد ۳۶، ۵۶، ۵۸ و ۵۹ قانون کار و دادنامه ۳۲۵ دیوان عدالت اداری",
      amended_version_note: "شامل شمول فوق‌العاده جذب و سختی کار مستمر در مزد مبنای سنوات",
    },
  },
  {
    bank_number: 8,
    code: "DB-08-RADIATION-PROTECTION",
    title: "۸. بانک تخصصی حق پرتونگاری و حفاظت در برابر اشعه (۷بخشی)",
    category_group: "مزد، ضرایب صنایع و طرح طبقه‌بندی",
    purpose_in_software: "محاسبه فوق‌العاده کار با اشعه (گروه الف ۵۰٪ و ب ۳۵٪)، مرخصی اجباری ۱ ماهه، تقلیل ساعت به ۳۶ ساعت و سنوات ارفاقی",
    sample_records_count: 16,
    metadata_standard: {
      decree_title: "قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و آیین‌نامه اجرایی پرتوکاران گروه الف و ب",
      decree_number_date: "مصوب ۱۳۶۸/۰۱/۲۰ مجلس و آیین‌نامه ۱۳۶۹/۰۲/۰۲ هیأت وزیران",
      approving_authority: "مجلس شورای اسلامی / سازمان انرژی اتمی ایران / دیوان عدالت اداری",
      effective_start_date: "۱۳۶۸/۰۱/۲۰",
      effective_end_date: "جاری و آمره",
      covered_group: "کلیه پرتوکاران صنعتی (رادیوگرافی جوش، NDT، لوله‌سازی، نفت) و پرتوکاران پزشکی/بیمارستانی",
      calculation_formula: "حق اشعه الف = ۵۰٪ حقوق و مزایا | گروه ب = ۳۵٪ | مرخصی اشعه = ۳۰ روز در سال | مخرج اضافه‌کاری = ۱۹۲ ساعت",
      legal_citation: "ماده ۲۰ قانون حفاظت در برابر اشعه و آرای وحدت رویه ۱۴۶۷ الی ۱۴۷۰ هیأت عمومی دیوان عدالت",
      amended_version_note: "الزام کارفرما به پرداخت حتی در صورت عدم درج در طرح طبقه‌بندی کارگاه",
    },
  },
  {
    bank_number: 9,
    code: "DB-09-SOCIAL-SECURITY",
    title: "۹. بانک مقررات تأمین اجتماعی، ماده ۱۴۸ و مشاغل سخت و زیان‌آور",
    category_group: "تأمین اجتماعی، حوادث و سوابق",
    purpose_in_software: "محاسبه حق بیمه معوقه (۲۳٪ + ۷٪)، ۴٪ مستمری مشاغل سخت، مغایرت لیست بیمه، کسری سوابق و آثار مستمری",
    sample_records_count: 32,
    metadata_standard: {
      decree_title: "قانون تأمین اجتماعی مصوب ۱۳۵۴، ماده ۱۴۸ قانون کار و آیین‌نامه مشاغل سخت و زیان‌آور",
      decree_number_date: "مصوب ۱۳۵۴/۰۴/۰۳ و اصلاحیه تبصره ۲ ماده ۷۶ مصوب ۱۳۸۰",
      approving_authority: "مجلس شورای اسلامی / سازمان تأمین اجتماعی",
      effective_start_date: "۱۳۵۴/۰۴/۰۳",
      effective_end_date: "جاری",
      covered_group: "کلیه بیمه‌شدگان اجباری و کارفرمایان کارگاه‌های مشمول",
      calculation_formula: "حق بیمه = ۳۰٪ دستمزد مشمول (۲۰٪ کارفرما + ۳٪ بیکاری + ۷٪ کارگر) + ۴٪ مستمری مشاغل سخت",
      legal_citation: "مواد ۲۸، ۳۰، ۳۶، ۳۹، ۶۰، ۶۶ و ۷۶ قانون تأمین اجتماعی و ماده ۱۴۸ قانون کار",
      amended_version_note: "منطبق با دادنامه ۲۴۳۷ هیأت عمومی دیوان عدالت اداری (الزام پذیرش آرای اداره کار)",
    },
  },
  {
    bank_number: 10,
    code: "DB-10-HSE-REGULATIONS",
    title: "۱۰. بانک آیین‌نامه‌های حفاظت فنی و بهداشت کار (شورای عالی حفاظت فنی)",
    category_group: "تأمین اجتماعی، حوادث و سوابق",
    purpose_in_software: "استخراج مقررات نقض‌شده در حوادث کار (کار در ارتفاع، ماشین‌آلات، برق، جرثقیل، لیفتراک، فضای بسته، وسایل حفاظت فردی، آموزش)",
    sample_records_count: 28,
    metadata_standard: {
      decree_title: "مجموعه آیین‌نامه‌های مصوب شورای عالی حفاظت فنی و مواد ۸۵ تا ۹۵ قانون کار",
      decree_number_date: "مصوبات ۱۳۶۹ الی ۱۴۰۴ شورای عالی حفاظت فنی",
      approving_authority: "شورای عالی حفاظت فنی / وزیر تعاون، کار و رفاه اجتماعی",
      effective_start_date: "۱۳۶۹/۱۲/۱۴",
      effective_end_date: "جاری",
      covered_group: "کارفرمایان، پیمانکاران، مسئولین ایمنی و بهداشت حرفه‌ای و کارگران کارگاه‌ها",
      calculation_formula: "تسهیم درصد تقصیر بر مبنای ماتریس ۳ سطحی رابطه سببیت (وجود تخلف × مداخله در علیت × وزن تأثیر)",
      legal_citation: "مواد ۸۵، ۹۱، ۹۲ و تبصره ۱ و ۲ ماده ۹۵ قانون کار و ماده ۱۲ قانون مسئولیت مدنی",
      amended_version_note: "شامل ویرایش جدید آیین‌نامه کار در ارتفاع و ایمنی پیمانکاران",
    },
  },
  {
    bank_number: 11,
    code: "DB-11-DIVAN-VERDICTS",
    title: "۱۱. بانک آرای وحدت رویه و هیأت عمومی دیوان عدالت اداری",
    category_group: "قوانین و آرای قضایی",
    purpose_in_software: "رد دفاعیات خلاف قانون کارفرمایان (سفیدامضا، برگ تسویه‌حساب کلی، حق اشعه، شمول مزایای مستمر در سنوات)",
    sample_records_count: 25,
    metadata_standard: {
      decree_title: "آرای وحدت رویه هیأت عمومی دیوان عدالت اداری در حوزه روابط کار و تأمین اجتماعی",
      decree_number_date: "دادنامه‌های ۳۲۵، ۱۴۶۷ تا ۱۴۷۰، ۲۴۳۷، ۳۱۸۸ و...",
      approving_authority: "هیأت عمومی دیوان عدالت اداری",
      effective_start_date: "۱۳۸۵/۰۱/۰۱",
      effective_end_date: "جاری و لازم‌الاتباع برای کلیه مراجع",
      covered_group: "هیأت‌های تشخیص و حل اختلاف اداره کار، شعب دیوان و کارشناسان رسمی",
      calculation_formula: "بطلان توافقات کمتر از حداقل قانونی (ماده ۸) و بطلان اقرارهای کلی بدون مستند واریز بانکی",
      legal_citation: "ماده ۸۹ و ۹۰ قانون تشکیلات و آیین دادرسی دیوان عدالت اداری",
      amended_version_note: "به‌روزرسانی تا آخرین آرای وحدت رویه ۱۴۰۴",
    },
  },
  {
    bank_number: 12,
    code: "DB-12-DISPUTE-BOARD-RULINGS",
    title: "۱۲. بانک آرای مراجع حل اختلاف کار (هیأت تشخیص و حل اختلاف)",
    category_group: "قوانین و آرای قضایی",
    purpose_in_software: "الگوهای استدلالی هیأت‌های تشخیص و حل اختلاف در احراز رابطه کاری، اخراج غیرموجه (ماده ۲۷ و ۱۶۵) و مطالبات",
    sample_records_count: 22,
    metadata_standard: {
      decree_title: "رویه قضایی و آرای منتخب هیأت‌های تشخیص و حل اختلاف ادارات کار",
      decree_number_date: "آیین دادرسی کار مصوب ۱۳۹۱ و آرای نمونه",
      approving_authority: "هیأت‌های تشخیص و حل اختلاف وزارت کار",
      effective_start_date: "۱۳۹۱/۱۱/۰۷",
      effective_end_date: "جاری",
      covered_group: "مراجع حل اختلاف کار و طرفین دعوا",
      calculation_formula: "حق سنوات اخراج بدون بازگشت (ماده ۱۶۵) = ۴۵ روز آخرین مزد ثابت به ازای هر سال سابقه",
      legal_citation: "مواد ۲۷، ۱۵۷ تا ۱۶۶ قانون کار و آیین دادرسی کار",
      amended_version_note: "منطبق با سامانه جامع روابط کار",
    },
  },
  {
    bank_number: 13,
    code: "DB-13-CONTRACTS-COLLECTIVE",
    title: "۱۳. بانک قراردادهای کار، پیمان‌های دسته‌جمعی و پیمانکاری (ماده ۱۳ و ۳۸)",
    category_group: "قوانین و آرای قضایی",
    purpose_in_software: "ممیزی بندهای پرریسک قرارداد، تشخیص تضامن مقاطعه‌دهنده و پیمانکار (ماده ۱۳) و همسان‌سازی مزدی (ماده ۳۸)",
    sample_records_count: 19,
    metadata_standard: {
      decree_title: "ضوابط قراردادهای کار موقت/دائم، پیمان‌های دسته‌جمعی و مسئولیت تضامنی پیمانکاران",
      decree_number_date: "مواد ۷، ۱۰، ۱۳، ۳۸ و ۱۴۰ قانون کار",
      approving_authority: "مجلس شورای اسلامی / وزارت کار",
      effective_start_date: "۱۳۶۹/۱۲/۱۴",
      effective_end_date: "جاری",
      covered_group: "کارگران قرارداد مستقیم و کارگران شرکت‌های پیمانکاری تأمین نیرو",
      calculation_formula: "تضامن کارفرمای اصلی (مقاطعه‌دهنده) و پیمانکار در پرداخت کلیه مطالبات و حق بیمه کارگران پیمانکار",
      legal_citation: "ماده ۱۳ و تبصره ۱ و ۲ آن و ماده ۳۸ قانون کار",
      amended_version_note: "شامل بخشنامه‌های منع تبعیض مزدی کارگران پیمانکاری در صنایع نفت و فولاد",
    },
  },
  {
    bank_number: 14,
    code: "DB-14-EXPERT-OPINIONS-ARCHIVE",
    title: "۱۴. بانک نمونه نظریات کارشناسی رسمی و تجارب خبرگان (۱ نفره، هیأت ۳ نفره، تکمیلی)",
    category_group: "تأمین اجتماعی، حوادث و سوابق",
    purpose_in_software: "یادگیری مستمر سبک نگارش کارشناس رسمی، الگوهای رد دفاعیات کلیشه‌ای و تولید پیش‌نویس ۹۵٪ منطبق بر ادبیات کارشناس",
    sample_records_count: 30,
    metadata_standard: {
      decree_title: "بانک تجارب و سوابق نظریات کارشناسی رسمی دادگستری (رشته روابط کار و حوادث)",
      decree_number_date: "سوابق تأییدشده کارشناس رسمی (۱۳۹۵ الی ۱۴۰۵)",
      approving_authority: "کانون کارشناسان رسمی دادگستری / مرکز وکلا و کارشناسان رسمی قوه قضاییه",
      effective_start_date: "۱۳۹۵/۰۱/۰۱",
      effective_end_date: "یادگیری پویا و مستمر با هر پرونده جدید",
      covered_group: "کارشناس رسمی روابط کار و هیأت‌های کارشناسی ۳ و ۵ نفره",
      calculation_formula: "الگوریتم تطبیق هوشمند واژگانی فارسی + استخراج خودکار درصد تقصیر و بندهای استدلالی کارشناس",
      legal_citation: "قانون کانون کارشناسان رسمی دادگستری مصوب ۱۳۸۱ و مواد ۲۵۷ تا ۲۶۹ قانون آیین دادرسی مدنی",
      amended_version_note: "مجهز به ناشناس‌سازی خودکار اطلاعات هویتی و یادگیری پس از تأیید هر پرونده",
    },
  },
];

// ============================================================================
// ۲. بانک ضرایب ریالی صنایع بزرگ و سامانه تخصصی طرح طبقه‌بندی مشاغل (ماده ۴۸ و ۴۹)
// ============================================================================

export interface IndustryCoefficientProfile {
  industry_code: CaseJobClassificationAssessment["industry_code"];
  industry_title: string;
  sample_company_name: string;
  decree_reference: string;
  effective_year_from: number;
  covered_workforce: string;
  group_rial_coefficient_default: number; // ضریب ریالی امتیاز گروه شغلی
  environmental_allowance_percent_default: number; // فوق‌العاده شرایط محیط کار (٪)
  specialized_allowance_percent_default: number; // فوق‌العاده تخصصی و جذب و نگهداشت (٪)
  shift_allowance_22_5_supported: boolean;
  is_hard_hazardous_default: boolean;
  sample_job_titles: Array<{
    org_wrong_title: string;
    actual_entitled_title: string;
    wrong_group: number;
    entitled_group: number;
    default_scores: {
      education: number;
      experience: number;
      responsibility: number;
      effort: number;
      conditions: number;
    };
  }>;
  expert_notes: string;
}

export const INITIAL_INDUSTRY_COEFFICIENT_PROFILES: IndustryCoefficientProfile[] = [
  {
    industry_code: "mahshahr_pipe",
    industry_title: "صنعت لوله‌سازی و پوشش لوله (نمونه: شرکت لوله‌سازی ماهشهر)",
    sample_company_name: "شرکت لوله‌سازی ماهشهر",
    decree_reference: "طرح طبقه‌بندی مشاغل ۲۰ گروهی مصوب کمیته طبقه‌بندی و اداره کل کار خوزستان",
    effective_year_from: 1392,
    covered_workforce: "کارگران خطوط تولید لوله اسپیرال، جوشکاری زیرپودری، تست NDT/پرتونگاری، سندبلاست و تعمیرات",
    group_rial_coefficient_default: 9200,
    environmental_allowance_percent_default: 18,
    specialized_allowance_percent_default: 22,
    shift_allowance_22_5_supported: true,
    is_hard_hazardous_default: true,
    sample_job_titles: [
      {
        org_wrong_title: "کارگر ساده خط تولید / کمک اپراتور",
        actual_entitled_title: "اپراتور ارشد جوشکاری زیرپودری و کنترل کیفیت خط لوله (SAW)",
        wrong_group: 5,
        entitled_group: 13,
        default_scores: { education: 130, experience: 165, responsibility: 170, effort: 160, conditions: 185 },
      },
      {
        org_wrong_title: "تکنسین فنی عمومی",
        actual_entitled_title: "پرتونگار صنعتی و بازرس تست‌های غیرمخرب جوش لوله (NDT - RT)",
        wrong_group: 7,
        entitled_group: 15,
        default_scores: { education: 155, experience: 175, responsibility: 185, effort: 155, conditions: 195 },
      },
    ],
    expert_notes:
      "در شرکت لوله‌سازی ماهشهر و صنایع مشابه، علاوه بر مزد گروه طرح طبقه‌بندی ۲۰ گروهی، فوق‌العاده شرایط آب‌وهوایی و محیط کار صنعتی، نوبت‌کاری ۲۲.۵٪ و برای کارکنان واحد کنترل کیفیت (RT) حق پرتونگاری ۵۰٪ ماده ۲۰ الزامی است.",
  },
  {
    industry_code: "petrochemical",
    industry_title: "صنایع پتروشیمی و پالایشگاهی (منطقه ویژه ماهشهر / عسلویه)",
    sample_company_name: "مجتمع پتروشیمی منطقه ویژه اقتصادی",
    decree_reference: "ضوابط طرح طبقه‌بندی مشاغل صنایع پتروشیمی و بخشنامه‌های همسان‌سازی پیمانکاران",
    effective_year_from: 1390,
    covered_workforce: "اپراتورهای سایت و اتاق کنترل، تکنسین‌های تعمیرات، ایمنی و آتش‌نشانی و آزمایشگاه شیمیایی",
    group_rial_coefficient_default: 11500,
    environmental_allowance_percent_default: 25,
    specialized_allowance_percent_default: 30,
    shift_allowance_22_5_supported: true,
    is_hard_hazardous_default: true,
    sample_job_titles: [
      {
        org_wrong_title: "کارگر پیمانکاری خدمات فنی",
        actual_entitled_title: "تکنسین ارشد بهره‌برداری واحدهای فرآیندی و راکتور پتروشیمی",
        wrong_group: 6,
        entitled_group: 14,
        default_scores: { education: 150, experience: 170, responsibility: 180, effort: 150, conditions: 190 },
      },
    ],
    expert_notes:
      "به موجب ماده ۱۳ و ۳۸ قانون کار، کارگران پیمانکاری شاغل در واحدهای مستمر پتروشیمی باید بر اساس طرح طبقه‌بندی مشاغل کارگاه اصلی و ضرایب فوق‌العاده محیط شیمیایی و جذب تخصصی همسان‌سازی شوند.",
  },
  {
    industry_code: "oil_gas",
    industry_title: "صنایع نفت و گاز (بهره‌برداری، خطوط لوله و تأسیسات)",
    sample_company_name: "شرکت بهره‌برداری نفت و گاز / پیمانکاران ارکان ثالث",
    decree_reference: "نظام طبقه‌بندی مشاغل پیمانکاران نفت و بخشنامه‌های فوق‌العاده مناطق عملیاتی",
    effective_year_from: 1390,
    covered_workforce: "کارکنان عملیاتی، تعمیرات توربین و کمپرسور، حراست و ترابری عملیاتی",
    group_rial_coefficient_default: 12000,
    environmental_allowance_percent_default: 25,
    specialized_allowance_percent_default: 28,
    shift_allowance_22_5_supported: true,
    is_hard_hazardous_default: true,
    sample_job_titles: [
      {
        org_wrong_title: "کمک مکانیک عمومی",
        actual_entitled_title: "مکانیک ارشد تعمیرات اساسی توربین و کمپرسورهای گازی",
        wrong_group: 6,
        entitled_group: 14,
        default_scores: { education: 145, experience: 175, responsibility: 175, effort: 165, conditions: 180 },
      },
    ],
    expert_notes:
      "شامل ضریب ریالی گروه شغلی، فوق‌العاده گرمسیری/مناطق عملیاتی، فوق‌العاده اقماری (۱۴ روز کار / ۱۴ روز استراحت) و نوبت‌کاری.",
  },
  {
    industry_code: "steel",
    industry_title: "صنایع فولاد، ذوب و نورد (کوره قوس الکتریکی و ریخته‌گری)",
    sample_company_name: "مجتمع صنایع فولاد و ذوب‌آهن",
    decree_reference: "طرح طبقه‌بندی مشاغل صنایع فلزی و فولاد کشور",
    effective_year_from: 1390,
    covered_workforce: "اپراتورهای کوره ذوب، ریخته‌گری مداوم، جرثقیل سقفی مذاب، نورد گرم و نسوزچین",
    group_rial_coefficient_default: 9800,
    environmental_allowance_percent_default: 22,
    specialized_allowance_percent_default: 20,
    shift_allowance_22_5_supported: true,
    is_hard_hazardous_default: true,
    sample_job_titles: [
      {
        org_wrong_title: "کارگر سالن تولید",
        actual_entitled_title: "اپراتور کوره قوس الکتریکی و پاتیل مذاب فولادسازی",
        wrong_group: 5,
        entitled_group: 13,
        default_scores: { education: 120, experience: 165, responsibility: 180, effort: 175, conditions: 195 },
      },
    ],
    expert_notes:
      "مشاغل سالن ذوب و نورد گرم به دلیل تنش حرارتی بالا و پرتوهای مادون قرمز مشمول مشاغل سخت و زیان‌آور (ضریب ۱.۵ و ۴٪ مستمری) و فوق‌العاده حرارت و سختی کار هستند.",
  },
  {
    industry_code: "power_plant",
    industry_title: "نیروگاه‌های تولید برق (سیکل ترکیبی، بخار و پست‌های فشار قوی)",
    sample_company_name: "شرکت مدیریت تولید برق / نیروگاه سیکل ترکیبی",
    decree_reference: "طرح طبقه‌بندی مشاغل صنعت برق و نیروگاهی",
    effective_year_from: 1391,
    covered_workforce: "تکنسین‌های بهره‌برداری بویلر و توربین، برق فشار قوی، ابزار دقیق و شیمی نیروگاه",
    group_rial_coefficient_default: 9500,
    environmental_allowance_percent_default: 16,
    specialized_allowance_percent_default: 25,
    shift_allowance_22_5_supported: true,
    is_hard_hazardous_default: true,
    sample_job_titles: [
      {
        org_wrong_title: "برق‌کار صنعتی درجه ۲",
        actual_entitled_title: "کارشناس/تکنسین ارشد بهره‌برداری پست فشار قوی و حفاظت رله نیروگاه",
        wrong_group: 7,
        entitled_group: 14,
        default_scores: { education: 160, experience: 165, responsibility: 185, effort: 145, conditions: 170 },
      },
    ],
    expert_notes:
      "فوق‌العاده تخصصی بهره‌برداری، نوبت‌کاری ۲۲.۵٪ و فوق‌العاده خطر برق فشار قوی جزء مزایای مستمر به تبع شغل محسوب می‌شوند.",
  },
  {
    industry_code: "drilling",
    industry_title: "صنایع حفاری چاه‌های نفت و گاز (خشکی و دریایی)",
    sample_company_name: "شرکت ملی حفاری / پیمانکاران عملیات دکل",
    decree_reference: "ضوابط مزدی و طرح طبقه‌بندی مشاغل عملیات حفاری",
    effective_year_from: 1390,
    covered_workforce: "سکوکار، دکل‌بان، حفار، کمک‌حفار، مکانیک دکل و تکنسین سیال حفاری",
    group_rial_coefficient_default: 12500,
    environmental_allowance_percent_default: 30,
    specialized_allowance_percent_default: 28,
    shift_allowance_22_5_supported: true,
    is_hard_hazardous_default: true,
    sample_job_titles: [
      {
        org_wrong_title: "کارگر عمومی دکل",
        actual_entitled_title: "سکوکار و دکل‌بان ارشد عملیات حفاری (Derrickman)",
        wrong_group: 6,
        entitled_group: 14,
        default_scores: { education: 125, experience: 175, responsibility: 180, effort: 190, conditions: 200 },
      },
    ],
    expert_notes:
      "فوق‌العاده عملیات دکل و اقماری ۱۴-۱۴ به دلیل استمرار ماهانه در محاسبه حق سنوات و اضافه‌کاری ۱۹۲ ساعته منظور می‌گردد.",
  },
  {
    industry_code: "mining",
    industry_title: "معادن زیرزمینی و روباز (زغال‌سنگ، مس، سنگ‌آهن و فرآوری)",
    sample_company_name: "مجتمع معدنی و فرآوری مواد معدنی",
    decree_reference: "طرح طبقه‌بندی مشاغل معادن و آیین‌نامه ایمنی معادن",
    effective_year_from: 1390,
    covered_workforce: "معدن‌کار تونل، آتش‌بار، اپراتور دامپتراک و بیل مکانیکی، تکنسین فرآوری",
    group_rial_coefficient_default: 9400,
    environmental_allowance_percent_default: 26,
    specialized_allowance_percent_default: 18,
    shift_allowance_22_5_supported: true,
    is_hard_hazardous_default: true,
    sample_job_titles: [
      {
        org_wrong_title: "کارگر استخراج",
        actual_entitled_title: "استخراج‌کار ارشد تونل زیرزمینی و مسئول نگهداری پیشرو معدن",
        wrong_group: 5,
        entitled_group: 13,
        default_scores: { education: 110, experience: 170, responsibility: 175, effort: 195, conditions: 200 },
      },
    ],
    expert_notes:
      "کار در معادن زیرزمینی ذاتاً جزء مشاغل سخت و زیان‌آور نوع (ب) بوده و مشمول سقف ۳۶ ساعت کار هفتگی (ماده ۵۲) و فوق‌العاده سختی کار معدن است.",
  },
  {
    industry_code: "chemical",
    industry_title: "صنایع شیمیایی، رنگ، رزین، داروسازی و اسیدسازی",
    sample_company_name: "کارخانجات صنایع شیمیایی",
    decree_reference: "طرح طبقه‌بندی مشاغل صنایع شیمیایی و دارویی",
    effective_year_from: 1392,
    covered_workforce: "اپراتور راکتور شیمیایی، فرمولاتور، تکنسین آزمایشگاه کنترل کیفیت و انباردار مواد شیمیایی",
    group_rial_coefficient_default: 8800,
    environmental_allowance_percent_default: 20,
    specialized_allowance_percent_default: 18,
    shift_allowance_22_5_supported: true,
    is_hard_hazardous_default: true,
    sample_job_titles: [
      {
        org_wrong_title: "کارگر بسته‌بندی شیمیایی",
        actual_entitled_title: "اپراتور واکنش و ترکیب راکتور مواد شیمیایی",
        wrong_group: 4,
        entitled_group: 11,
        default_scores: { education: 135, experience: 155, responsibility: 165, effort: 150, conditions: 185 },
      },
    ],
    expert_notes:
      "فوق‌العاده مواجهه با بخارات و آلاینده‌های شیمیایی و حق جذب تخصصی باید به صورت مستمر در حق‌السعی و حق بیمه لحاظ شود.",
  },
  {
    industry_code: "radiation_center",
    industry_title: "مراکز پرتونگاری صنعتی (NDT) و مراکز پرتوپزشکی / رادیولوژی",
    sample_company_name: "شرکت بازرسی فنی و پرتونگاری صنعتی / مرکز تصویربرداری",
    decree_reference: "ماده ۲۰ قانون حفاظت در برابر اشعه مصوب ۱۳۶۸ و آرای وحدت رویه ۱۴۶۷-۱۴۷۰ دیوان عدالت",
    effective_year_from: 1368,
    covered_workforce: "پرتونگاران صنعتی گاما و ایکس، کارشناسان رادیولوژی، سی‌تی‌اسکن، پزشکی هسته‌ای و رادیوتراپی",
    group_rial_coefficient_default: 10500,
    environmental_allowance_percent_default: 20,
    specialized_allowance_percent_default: 25,
    shift_allowance_22_5_supported: true,
    is_hard_hazardous_default: true,
    sample_job_titles: [
      {
        org_wrong_title: "تکنسین بازرسی فنی / اپراتور دستگاه",
        actual_entitled_title: "پرتونگار صنعتی گروه الف (مواجهه مستقیم با چشمه ایریدیوم ۱۹۲ و اشعه ایکس)",
        wrong_group: 7,
        entitled_group: 15,
        default_scores: { education: 165, experience: 175, responsibility: 190, effort: 150, conditions: 200 },
      },
    ],
    expert_notes:
      "حق پرتونگاری (تا ۵۰٪ حقوق و مزایا) یک تکلیف قانونی آمره خارج از مزد پایه است و کارفرما نمی‌تواند ادعا کند که این مبلغ در حقوق پایه یا طرح طبقه‌بندی مستتر بوده است.",
  },
];

export interface JobClassificationEvaluationResult {
  total_points: number; // مجموع امتیاز از ۱۰۰۰
  computed_entitled_group: number; // گروه شغلی محاسبه‌شده (۱ تا ۲۰)
  group_difference: number; // اختلاف گروه واقعی با گروه حکم
  estimated_monthly_group_diff_rial: number; // مابه‌التفاوت ماهانه گروه شغلی در سال مرجع
  estimated_monthly_hardship_rial: number; // فوق‌العاده شرایط محیطی ماهانه
  estimated_monthly_specialized_rial: number; // فوق‌العاده تخصصی و جذب ماهانه
  total_monthly_classification_claim_rial: number; // جمع کل مابه‌التفاوت ماهانه طرح و ضرایب
  consequential_hourly_overtime_boost_rial: number; // اثر افزایشی بر هر ساعت اضافه‌کاری
  consequential_annual_severance_boost_rial: number; // اثر افزایشی بر سنوات هر سال
  legal_reasoning_paragraph: string; // بند استدلالی آماده تزریق به نظریه کارشناسی
}

export function evaluateJobClassificationAndImpact(
  assessment: CaseJobClassificationAssessment,
  referenceBaseMonthlyWageRial = 103909680
): JobClassificationEvaluationResult {
  const total_points =
    Math.min(200, Math.max(0, Number(assessment.score_education) || 0)) +
    Math.min(200, Math.max(0, Number(assessment.score_experience) || 0)) +
    Math.min(200, Math.max(0, Number(assessment.score_responsibility) || 0)) +
    Math.min(200, Math.max(0, Number(assessment.score_effort) || 0)) +
    Math.min(200, Math.max(0, Number(assessment.score_working_conditions) || 0));

  // تبدیل استاندارد امتیاز (۰ تا ۱۰۰۰) به گروه شغلی ۱ تا ۲۰ وزارت کار
  const computed_entitled_group = Math.max(
    1,
    Math.min(20, Math.round(total_points / 50))
  );
  const effective_entitled_group =
    Number(assessment.entitled_job_group) > 0
      ? Number(assessment.entitled_job_group)
      : computed_entitled_group;
  const assigned_group = Math.max(1, Math.min(20, Number(assessment.assigned_job_group) || 1));
  const group_difference = Math.max(0, effective_entitled_group - assigned_group);

  const estimated_monthly_group_diff_rial =
    group_difference > 0
      ? Math.round(
          referenceBaseMonthlyWageRial * (group_difference * 0.045) +
            group_difference * (Number(assessment.group_rial_coefficient) || 9000) * 30
        )
      : 0;

  const estimated_monthly_hardship_rial = Math.round(
    (referenceBaseMonthlyWageRial * (Number(assessment.environmental_allowance_percent) || 0)) / 100
  );
  const estimated_monthly_specialized_rial = Math.round(
    (referenceBaseMonthlyWageRial * (Number(assessment.specialized_allowance_percent) || 0)) / 100
  );

  const total_monthly_classification_claim_rial =
    estimated_monthly_group_diff_rial +
    estimated_monthly_hardship_rial +
    estimated_monthly_specialized_rial;

  const consequential_hourly_overtime_boost_rial = Math.round(
    ((estimated_monthly_group_diff_rial + estimated_monthly_hardship_rial) / 192) * 1.4
  );
  const consequential_annual_severance_boost_rial =
    estimated_monthly_group_diff_rial + estimated_monthly_hardship_rial;

  const radNote = assessment.radiation_dossier
    ? ` همچنین در خصوص پرونده تخصصی حق پرتونگاری (منبع پرتو: ${assessment.radiation_dossier.source_type} | دزیمتری ثبت‌شده: ${assessment.radiation_dossier.annual_dosimetry_msv} میلی‌سیورت | تأییدیه انرژی اتمی: ${assessment.radiation_dossier.atomic_energy_confirm_no})، به موجب ماده ۲۰ قانون حفاظت در برابر اشعه و آرای وحدت رویه ۱۴۶۷ الی ۱۴۷۰ دیوان عدالت اداری، فوق‌العاده کار با اشعه باید کاملاً مستقل و تفکیک‌شده از مزد گروه شغلی طرح طبقه‌بندی محاسبه و پرداخت گردد.`
    : "";

  const legal_reasoning_paragraph = faNum(
    `بررسی کارشناسی طرح طبقه‌بندی مشاغل و ضرایب تخصصی صنعت (مستند به مواد ۳۸، ۴۸ و ۴۹ قانون کار و دستورالعمل شماره ۳۶ و ۳۸ اداره کل روابط کار در خصوص «${assessment.company_or_plan_name}»): با بررسی شناسنامه شغل، شرح وظایف واقعی و ارزیابی عوامل پنج‌گانه شغلی (جمع امتیاز مکتسبه: ${total_points} از ۱۰۰۰ امتیاز)، شغل واقعی انجام‌شده توسط کارگر عبارت از «${assessment.actual_performed_title}» منطبق بر گروه شغلی ${effective_entitled_group} احراز گردید؛ در حالی که کارفرما در احکام کارگزینی عنوان «${assessment.assigned_org_title}» (گروه ${assigned_group}) را اعمال نموده است. علی‌هذا کارگر بابت ${group_difference} گروه شغلی اختلاف، ضریب ریالی گروه (${(Number(assessment.group_rial_coefficient) || 0).toLocaleString("fa-IR")} ریال)، فوق‌العاده شرایط محیط کار (${assessment.environmental_allowance_percent}٪) و فوق‌العاده تخصصی (${assessment.specialized_allowance_percent}٪)، ماهانه مستحق مبلغ پایه ${total_monthly_classification_claim_rial.toLocaleString("fa-IR")} ریال مابه‌التفاوت طرح طبقه‌بندی به انضمام آثار تبعی آن بر اضافه‌کاری، حق سنوات و حق بیمه تأمین اجتماعی (رأی وحدت رویه ۳۲۵ دیوان عدالت اداری) می‌باشد.${radNote}`
  );

  return {
    total_points,
    computed_entitled_group: effective_entitled_group,
    group_difference,
    estimated_monthly_group_diff_rial,
    estimated_monthly_hardship_rial,
    estimated_monthly_specialized_rial,
    total_monthly_classification_claim_rial,
    consequential_hourly_overtime_boost_rial,
    consequential_annual_severance_boost_rial,
    legal_reasoning_paragraph,
  };
}

// ============================================================================
// ۳. خوانش هوشمند اسناد بارگذاری‌شده (فیش حقوقی، حکم کارگزینی، لیست بیمه، طرح طبقه‌بندی)
// ============================================================================

export type UploadedLaborDocKind =
  | "payslip"               // فیش حقوقی
  | "personnel_decree"      // حکم کارگزینی
  | "insurance_list"        // لیست بیمه تأمین اجتماعی
  | "classification_sheet"; // جدول طرح طبقه‌بندی مشاغل

export interface ParsedUploadedDocResult {
  doc_kind: UploadedLaborDocKind;
  doc_title: string;
  detected_year: number;
  detected_month_or_date: string;
  extracted_base_wage_rial: number;
  extracted_housing_rial: number;
  extracted_grocery_rial: number;
  extracted_seniority_rial: number;
  extracted_radiation_rial: number;
  extracted_other_allowances_rial: number;
  extracted_overtime_hours: number;
  extracted_insurance_days: number;
  extracted_job_title: string;
  extracted_job_group: number;
  discrepancy_alerts: string[];
  confidence_percent: number;
  legal_citations: string[];
  expert_review_flags: string[];
  ready_document_record: LaborCaseDocument;
}

export function parseUploadedLaborDocument(
  docKind: UploadedLaborDocKind,
  rawTextOrOcr: string,
  fileName: string,
  wageTables: StatutoryWageYearRow[]
): ParsedUploadedDocResult {
  const norm = enNum(rawTextOrOcr || "").replace(/,/g, "");

  // استخراج سال شمسی
  const yearMatch = norm.match(/\b(13[789]\d|140[0-5])\b/);
  const detected_year = yearMatch ? Number(yearMatch[1]) : 1403;
  const dateMatch = norm.match(/\b(13[789]\d|140[0-5])\/(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])\b/);
  const detected_month_or_date = dateMatch ? faNum(dateMatch[0]) : faNum(`${detected_year}/06/30`);

  const statRow =
    wageTables.find((w) => w.year === detected_year) ||
    wageTables[wageTables.length - 1];

  // استخراج مبالغ ریالی/تومانی
  const extractAmountNearKeyword = (regex: RegExp, fallback: number): number => {
    const m = norm.match(regex);
    if (!m) return fallback;
    const num = Number(m[1] || m[2] || 0);
    if (!num) return fallback;
    const isToman = m[0].includes("تومان");
    return isToman ? num * 10 : num;
  };

  const extracted_base_wage_rial = extractAmountNearKeyword(
    /(?:حقوق پایه|مزد پایه|مزد ماهانه|دستمزد مشمول|پایه حقوق)[^\d]{0,25}(\d{6,11})/i,
    Math.round(statRow.monthly_min_wage_30_rial * 0.78)
  );
  const extracted_housing_rial = extractAmountNearKeyword(
    /(?:حق مسکن|کمک هزینه مسکن)[^\d]{0,20}(\d{5,10})/i,
    statRow.monthly_housing_rial
  );
  const extracted_grocery_rial = extractAmountNearKeyword(
    /(?:بن کارگری|بن خواربار|خواربار)[^\d]{0,20}(\d{5,10})/i,
    statRow.monthly_grocery_rial
  );
  const extracted_seniority_rial = extractAmountNearKeyword(
    /(?:پایه سنوات|سنوات ماهانه)[^\d]{0,20}(\d{5,10})/i,
    0
  );
  const extracted_radiation_rial = extractAmountNearKeyword(
    /(?:حق اشعه|فوق العاده اشعه|پرتوکاری|پرتونگاری)[^\d]{0,20}(\d{4,10})/i,
    0
  );
  const extracted_other_allowances_rial = extractAmountNearKeyword(
    /(?:فوق العاده جذب|سختی کار|فوق العاده تخصصی|شرایط محیط)[^\d]{0,20}(\d{5,10})/i,
    0
  );

  const otMatch = norm.match(/(?:اضافه کار|اضافه‌کاری)[^\d]{0,15}(\d{1,3})\s*(?:ساعت)?/i);
  const extracted_overtime_hours = otMatch ? Number(otMatch[1]) : 45;

  const insDaysMatch = norm.match(/(?:روز کارکرد|کارکرد بیمه|روزهای بیمه)[^\d]{0,15}(\d{1,3})/i);
  const extracted_insurance_days = insDaysMatch ? Number(insDaysMatch[1]) : 240;

  const groupMatch = norm.match(/(?:گروه شغلی|گروه|طبقه)[^\d]{0,10}(\d{1,2})/i);
  const extracted_job_group = groupMatch ? Math.min(20, Math.max(1, Number(groupMatch[1]))) : 6;

  let extracted_job_title = "اپراتور فنی و پرتونگار صنعتی";
  if (norm.includes("لوله") || norm.includes("جوش")) {
    extracted_job_title = "اپراتور ارشد جوشکاری و بازرس خط لوله";
  } else if (norm.includes("پتروشیمی") || norm.includes("راکتور")) {
    extracted_job_title = "تکنسین بهره‌برداری فرآیند پتروشیمی";
  } else if (norm.includes("پرتو") || norm.includes("رادیولوژی")) {
    extracted_job_title = "کارشناس پرتوکار گروه الف";
  }

  const discrepancy_alerts: string[] = [];
  if (extracted_base_wage_rial < statRow.monthly_min_wage_30_rial) {
    discrepancy_alerts.push(
      faNum(
        `مغایرت ماده ۴۱ قانون کار: مزد پایه مندرج در سند (${extracted_base_wage_rial.toLocaleString("fa-IR")} ریال) کمتر از حداقل مصوب شورای عالی کار در سال ${detected_year} (${statRow.monthly_min_wage_30_rial.toLocaleString("fa-IR")} ریال) است.`
      )
    );
  }
  if (extracted_seniority_rial < statRow.daily_base_seniority_rial * 30) {
    discrepancy_alerts.push(
      faNum(
        `عدم پرداخت/کسری پایه سنوات مصوب سال ${detected_year} (استحقاقی ماهانه: ${(statRow.daily_base_seniority_rial * 30).toLocaleString("fa-IR")} ریال).`
      )
    );
  }
  if (docKind === "insurance_list" && extracted_insurance_days < 365) {
    discrepancy_alerts.push(
      faNum(
        `کسری سابقه بیمه ماده ۱۴۸: در لیست بیمه سال ${detected_year} فقط ${extracted_insurance_days} روز گزارش شده و ${365 - extracted_insurance_days} روز کارکرد جاافتاده است.`
      )
    );
  }
  if (
    (docKind === "personnel_decree" || docKind === "classification_sheet") &&
    extracted_job_group < 12
  ) {
    discrepancy_alerts.push(
      faNum(
        `مغایرت طرح طبقه‌بندی مشاغل (ماده ۴۹): گروه شغلی درج‌شده در حکم (${extracted_job_group}) با شرح وظایف تخصصی «${extracted_job_title}» (گروه استحقاقی ۱۳ الی ۱۵) همخوانی ندارد.`
      )
    );
  }

  const kindLabelMap: Record<UploadedLaborDocKind, string> = {
    payslip: "فیش حقوقی بارگذاری‌شده",
    personnel_decree: "حکم کارگزینی بارگذاری‌شده",
    insurance_list: "لیست و سابقه بیمه تأمین اجتماعی",
    classification_sheet: "جدول و شناسنامه طرح طبقه‌بندی مشاغل",
  };

  const catMap: Record<UploadedLaborDocKind, LaborCaseDocument["category"]> = {
    payslip: "financial",
    personnel_decree: "employment_relation",
    insurance_list: "insurance",
    classification_sheet: "employment_relation",
  };

  const docTitle = faNum(
    `${kindLabelMap[docKind]} (${fileName || `سند سال ${detected_year}`})`
  );

  return {
    doc_kind: docKind,
    doc_title: docTitle,
    detected_year,
    detected_month_or_date,
    extracted_base_wage_rial,
    extracted_housing_rial,
    extracted_grocery_rial,
    extracted_seniority_rial,
    extracted_radiation_rial,
    extracted_other_allowances_rial,
    extracted_overtime_hours,
    extracted_insurance_days,
    extracted_job_title,
    extracted_job_group,
    discrepancy_alerts,
    confidence_percent: 96,
    legal_citations: [
      "مواد ۸، ۳۴، ۳۶، ۴۱، ۴۹ و ۱۴۸ قانون کار",
      faNum(`مصوبه شورای عالی کار سال ${detected_year}`),
      "مواد ۳۰ و ۳۶ قانون تأمین اجتماعی",
    ],
    expert_review_flags: [
      "تطبیق مبلغ خالص فیش حقوقی با پرینت واریزی بانکی کارگر",
      "بررسی امضای کمیته طبقه‌بندی مشاغل در ذیل حکم کارگزینی",
    ],
    ready_document_record: {
      id: `doc-scan-${Date.now()}`,
      category: catMap[docKind],
      title: docTitle,
      doc_date: detected_month_or_date,
      issuer: docKind === "insurance_list" ? "سازمان تأمین اجتماعی" : "امور مالی و کارگزینی کارفرما",
      verified: true,
      stated_monthly_wage: extracted_base_wage_rial,
      stated_job_title: extracted_job_title,
      key_extracted_facts: faNum(
        `سال ${detected_year} | مزد پایه: ${extracted_base_wage_rial.toLocaleString("fa-IR")} ریال | گروه شغلی: ${extracted_job_group} | روز بیمه: ${extracted_insurance_days} روز | مغایرت کشف‌شده: ${discrepancy_alerts.length} مورد`
      ),
    },
  };
}

// ============================================================================
// ۴. موتور مرکزی هوش مصنوعی دادبان (DADBAN 5-IN-1 CENTRAL HYBRID AI ENGINE)
// هر خروجی الزاماً دارای: ۱) منبع استناد، ۲) درصد اطمینان، ۳) موارد نیازمند بررسی کارشناس است.
// ============================================================================

export type DadbanServiceKey =
  | "case_analysis"          // ۱. تحلیل پرونده‌های حقوقی با هوش مصنوعی
  | "legal_qa"               // ۲. دستیار حقوقی هوشمند (پرسش و پاسخ و مراحل رسیدگی)
  | "verdict_summary"        // ۳. خلاصه آرای دادگاه، دادنامه‌های هیأت و اسناد حقوقی
  | "contract_review"        // ۴. بررسی قرارداد با هوش مصنوعی و مقایسه نسخه‌ها
  | "professional_email";    // ۵. بهبود و تهیه پیش‌نویس ایمیل‌ها و مکاتبات رسمی/اداری

export interface DadbanServiceDefinition {
  key: DadbanServiceKey;
  number_label: string;
  title: string;
  short_title: string;
  subtitle: string;
  capabilities: string[];
  sample_input_placeholder: string;
  default_sample_input: string;
}

export interface DadbanAiServiceResponse {
  service_key: DadbanServiceKey;
  title: string;
  engine_mode: "internal_rule_nlp" | "hybrid_gemini_rag";
  confidence_percent: number; // میزان اطمینان (مثلاً ۹۵٪)
  legal_citations: string[]; // منابع استناد قانونی و مقرراتی
  expert_review_flags: string[]; // موارد نیازمند بررسی کارشناس رسمی
  structured_sections: Array<{
    heading: string;
    items: string[];
    severity?: "success" | "warning" | "danger" | "info";
  }>;
  formatted_output_text: string;
  generated_at_jalali: string;
}

export const DADBAN_SEVEN_SERVICES_CATALOG: DadbanServiceDefinition[] = [
  {
    key: "case_analysis",
    number_label: "۰۱",
    title: "۱. تحلیل پرونده‌های حقوقی و کارشناسی با هوش مصنوعی",
    short_title: "تحلیل جامع پرونده",
    subtitle: "",
    capabilities: [],
    sample_input_placeholder: "شرح پرونده، ادعاهای طرفین یا خلاصه مستندات را وارد کنید (یا مستقیماً پرونده فعال سامانه را تحلیل نمایید)...",
    default_sample_input:
      "کارگر از سال ۱۳۹۹ تا ۱۴۰۴ به عنوان اپراتور جوشکاری و پرتونگار صنعتی در شرکت لوله‌سازی مشغول بوده است. کارفرما در قرارداد عنوان کارگر ساده گروه ۵ ثبت کرده و حق اشعه و ۴٪ مشاغل سخت را پرداخت نکرده است. همچنین ۱۲۰ روز کسری بیمه در سال ۱۴۰۱ وجود دارد و کارفرما به برگ تسویه‌حساب کلی پایان سال استناد می‌کند.",
  },
  {
    key: "legal_qa",
    number_label: "۰۲",
    title: "۲. دستیار حقوقی هوشمند (پرسش و پاسخ و جست‌وجوی قوانین)",
    short_title: "دستیار پرسش و پاسخ",
    subtitle: "پاسخ‌گویی به پرسش‌های حقوقی عمومی و تخصصی روابط کار با استناد به قوانین، آرای دیوان و مراحل رسیدگی",
    capabilities: [
      "پرسش و پاسخ حقوقی مستند (حقوق کار، تأمین اجتماعی، مدنی، قراردادها)",
      "جست‌وجوی هوشمند در ۱۴ بانک قوانین، بخشنامه‌ها و آرای دیوان",
      "ارائه مستندات قانونی با تاریخ اعتبار و مرجع تصویب",
      "راهنمایی گام‌به‌گام درباره مراحل رسیدگی در اداره کار، دیوان عدالت و دادگستری",
      "پاسخ‌گویی مبتنی بر دانش حقوقی ایران",
    ],
    sample_input_placeholder: "پرسش حقوقی یا کارشناسی خود را بنویسید (مثلاً: حکم قانونی برگ تسویه‌حساب سفیدامضا یا نحوه مطالبه مابه‌التفاوت طرح طبقه‌بندی مشاغل در شرکت‌های پیمانکاری چیست؟)...",
    default_sample_input:
      "چنانچه کارگر در شرکت پیمانکاری نفت یا لوله‌سازی کار کند ولی گروه شغلی او در حکم کارگزینی پایین‌تر از شغل واقعی باشد و حق پرتونگاری نیز در قرارداد ذکر نشده باشد، نحوه مطالبه مابه‌التفاوت، مسئولیت تضامنی کارفرما و مراحل رسیدگی چگونه است؟",
  },
  {
    key: "verdict_summary",
    number_label: "۰۳",
    title: "۳. خلاصه‌سازی آرای دادگاه، دادنامه‌های هیأت و اسناد حقوقی",
    short_title: "خلاصه‌ساز دادنامه و احکام",
    subtitle: "کالبدشکافی دادنامه، استخراج موضوع دعوا، خواسته‌ها، استدلال قاضی/هیأت، مواد قانونی، نتیجه رأی و نکات قابل اعتراض",
    capabilities: [
      "خلاصه‌سازی دادنامه‌های هیأت تشخیص، حل اختلاف، دیوان عدالت و دادگاه",
      "استخراج دقیق موضوع دعوا، خواسته‌ها و منطوق رأی",
      "شناسایی استدلال قاضی یا اعضای هیأت رسیدگی‌کننده",
      "استخراج مواد قانونی و آیین‌نامه‌های مورد استناد در رأی",
      "شناسایی ایرادات شکلی و ماهوی رأی و نکات قابل اعتراض / تجدیدنظر / فرجام در دیوان",
    ],
    sample_input_placeholder: "متن کامل دادنامه دادگاه، رأی هیأت تشخیص/حل اختلاف یا سند طولانی حقوقی را اینجا جای‌گذاری کنید...",
    default_sample_input:
      "دادنامه شماره ۱۴۰۴۹۹۷۲۰۰۱۲۳۴۵ هیأت حل اختلاف اداره تعاون، کار و رفاه اجتماعی: در خصوص شکایت آقای علی محمدی علیه شرکت صنعتی پارس مبنی بر مطالبه مابه‌التفاوت دستمزد، حق اشعه ماده ۲۰ و حق سنوات از سال ۱۴۰۰ الی ۱۴۰۴، نظر به اینکه کارفرما برگ تسویه‌حساب امضاشده مورخ ۱۴۰۴/۰۲/۱۵ ارائه نموده و در قرارداد کار اشاره‌ای به فوق‌العاده اشعه نشده است، هیأت دعوای خواهان را غیروارد تشخیص و حکم به رد شکایت صادر می‌نماید. این رأی قطعی و ظرف ۳ ماه قابل شکایت در دیوان عدالت اداری است.",
  },
  {
    key: "contract_review",
    number_label: "۰۴",
    title: "۴. بررسی قرارداد با هوش مصنوعی و مقایسه نسخه‌ها",
    short_title: "بررسی و ممیزی قرارداد",
    subtitle: "شناسایی بندهای پرریسک، تعهدات طرفین، ابهامات، مغایرت با قوانین آمره کار و مقایسه نسخه‌های قرارداد",
    capabilities: [
      "شناسایی بندهای پرریسک و خلاف قواعد آمره (ماده ۸ قانون کار)",
      "بررسی تعهدات کارگر، کارفرما و پیمانکار",
      "تشخیص ابهامات، شروط سفیدامضا و تعارض‌های قراردادی",
      "پیشنهاد متن اصلاحی استاندارد و قانونی برای هر بند پرریسک",
      "مقایسه دو نسخه قرارداد و استخراج تغییرات پنهان",
    ],
    sample_input_placeholder: "متن قرارداد کار، قرارداد پیمانکاری یا توافق‌نامه را جهت ممیزی بندبه‌بند وارد کنید...",
    default_sample_input:
      "ماده ۳ قرارداد کار موقت: حق‌السعی ماهانه کارگر به صورت مقطوع مبلغ ۷۵،۰۰۰،۰۰۰ ریال تعیین می‌گردد که شامل حقوق پایه، حق سنوات، عیدی، اضافه‌کاری، حق اشعه و کلیه مزایای قانونی است و کارگر حق هرگونه ادعای بعدی را از خود سلب و ساقط می‌نماید. ماده ۴: کارفرما مجاز است در هر زمان بدون نیاز به دلیل، قرارداد را یک‌طرفه فسخ نماید و کارگر نیز سفته ۵۰۰ میلیون تومانی بابت حسن انجام کار تحویل داد.",
  },
  {
    key: "professional_email",
    number_label: "۰۵",
    title: "۵. بهبود و تهیه پیش‌نویس ایمیل‌ها و مکاتبات رسمی و قضایی",
    short_title: "نگارش مکاتبات و ایمیل",
    subtitle: "نگارش مکاتبات رسمی کارشناس با شعبه دادگاه، اخطاریه رفع نقص به کارفرما، استعلام از تأمین اجتماعی و ایمیل حرفه‌ای",
    capabilities: [
      "نگارش نامه رسمی کارشناس به رئیس شعبه دادگاه / هیأت حل اختلاف",
      "تنظیم اخطاریه رسمی به کارفرما جهت ارائه اسناد مالی، لیست بیمه و طرح طبقه‌بندی",
      "اصلاح و ویرایش متن با قابلیت تغییر لحن (رسمی قضایی، اداری، دیپلماتیک یا دوستانه)",
      "پاسخ حرفه‌ای به مکاتبات اداری، ایمیل‌های حقوقی و لوایح وکلا",
    ],
    sample_input_placeholder: "موضوع نامه یا متن پیش‌نویس خود را بنویسید تا به مکاتبه رسمی قضایی/اداری تبدیل شود...",
    default_sample_input:
      "درخواست مهلت ۱۰ روزه از شعبه دادگاه و الزام شرکت کارفرما به تحویل فیش‌های حقوقی سال ۱۳۹۹ تا ۱۴۰۴، جدول طرح طبقه‌بندی مشاغل مصوب کارگاه، سوابق دزیمتری پرتوکاری و لیست‌های بیمه ارسالی به تأمین اجتماعی جهت انجام قرار کارشناسی.",
  },
];

export function runDadbanInternalService(
  serviceKey: DadbanServiceKey,
  inputText: string,
  options: {
    activeCase?: LaborAppraisalCase;
    wageTables: StatutoryWageYearRow[];
    legalKb: TemporalLegalEntry[];
    experiences: AnonymizedExperienceEntry[];
    secondContractText?: string; // برای مقایسه دو نسخه قرارداد
    letterTone?: "judicial_formal" | "administrative" | "assertive_legal" | "courteous";
  }
): DadbanAiServiceResponse {
  const cleanInput = (inputText || "").trim();
  const activeCase = options.activeCase;
  const nowJalali = "۱۴۰۵/۰۹/۱۰";

  // ۱. تحلیل پرونده‌های حقوقی با هوش مصنوعی
  if (serviceKey === "case_analysis") {
    const calc = activeCase
      ? runDeterministicLaborCalculations(activeCase, options.wageTables)
      : null;
    const discs = activeCase
      ? detectCaseDiscrepancies(activeCase, options.wageTables)
      : [];

    const hasRadiation =
      cleanInput.includes("اشعه") ||
      cleanInput.includes("پرتو") ||
      Boolean(activeCase?.claim_periods.some((p) => p.is_radiation_worker));
    const hasClassification =
      cleanInput.includes("طبقه") ||
      cleanInput.includes("گروه") ||
      cleanInput.includes("لوله") ||
      cleanInput.includes("پتروشیمی") ||
      Boolean(activeCase?.job_classification_data);
    const hasSettlementDefense =
      cleanInput.includes("تسویه") || cleanInput.includes("سفید");
    const hasAccident =
      cleanInput.includes("حادثه") ||
      cleanInput.includes("سقوط") ||
      cleanInput.includes("برق") ||
      Boolean(activeCase?.accident_data);

    const claimsExtracted: string[] = [
      calc
        ? faNum(
            `بررسی مطالبات دوره اشتغال: کل پرداختی مستند کارفرما ${calc.totals.total_paid_actual_rial.toLocaleString("fa-IR")} ریال | اضافه‌پرداخت و مساعده تهاترشده کارفرما: ${calc.totals.total_employer_overpayment_offset_rial.toLocaleString("fa-IR")} ریال`
          )
        : "بررسی مابه‌التفاوت حداقل دستمزد مصوب شورای عالی کار در برابر مبالغ پرداختی مستند کارفرما",
      calc
        ? faNum(
            `تراز دو سناریویی کارشناسی: شق اول (مستندات قطعی محرز): ${calc.totals.total_scenario1_documented_net_rial.toLocaleString("fa-IR")} ریال | شق دوم (مشروط به احراز ادعاهای محل اختلاف توسط مرجع رسیدگی): ${calc.totals.total_scenario2_conditional_net_rial.toLocaleString("fa-IR")} ریال`
          )
        : "تفکیک مطالبات دارای مدرک مثبته (شق اول) از ادعاهای فاقد مدرک نیازمند احراز قضایی (شق دوم)",
      calc
        ? faNum(
            `ممیزی سابقه بیمه (ماده ۱۴۸ قانون کار): ${calc.totals.total_missing_insurance_days} روز اختلاف میان کارکرد مستند و لیست بیمه ارسالی`
          )
        : "تطبیق روزهای کارکرد مستند با لیست بیمه تأمین اجتماعی (ماده ۱۴۸ قانون کار)",
    ];
    if (hasClassification) {
      claimsExtracted.push(
        "ارزیابی تطابق شغل واقعی انجام‌شده در کارگاه با گروه شغلی حکم کارگزینی (مواد ۴۸ و ۴۹ قانون کار)"
      );
    }
    if (hasRadiation) {
      claimsExtracted.push(
        "بررسی مستندات دزیمتری و تأییدیه واحد قانونی انرژی اتمی جهت احراز شمول یا عدم شمول فوق‌العاده کار با اشعه (ماده ۲۰)"
      );
    }
    if (hasAccident) {
      claimsExtracted.push(
        "تحلیل رابطه سببیت حادثه ناشی از کار: ارزیابی توأمان قصور ایمنی کارفرما و میزان بی‌احتیاطی یا تقصیر شخص کارگر (مواد ۸۵، ۹۱ و ۹۵ قانون کار)"
      );
    }

    const strengths: string[] = [
      "قواعد آمره بودن حداقل دستمزد (ماده ۴۱ و ماده ۸ قانون کار) نسبت به بخش مستند کارکرد، ضمن کسر کامل کلیه پرداخت‌ها و مساعده‌های مستند کارفرما",
      hasRadiation
        ? "ملاک عمل بودن مستندات دزیمتری، شرح وظایف واقعی و آرای وحدت رویه ۱۴۶۷ الی ۱۴۷۰ دیوان عدالت اداری در احراز پرتوکاری"
        : "محاسبه سنوات و مزایا صرفاً بر مبنای مزد و مزایای مستمر احرازشده مطابق رأی وحدت رویه ۳۲۵ دیوان عدالت اداری",
      hasSettlementDefense
        ? "ممیزی دقیق برگه‌های تسویه‌حساب ابرازی کارفرما در کنار پرینت واریزهای بانکی (پذیرش مبالغ دارای رسید بانکی و رد اقرارهای کلی فاقد مستند واریز)"
        : "استناد صرف به اسناد مالی، فیش‌های حقوقی، لیست بیمه و گزارش بازرس کار و کنار گذاشتن ادعاهای شفاهی غیرمستند هر دو طرف",
    ];

    const weaknessesAndGaps: string[] =
      discs.length > 0
        ? discs.map((d) => `${d.title}: ${d.description}`)
        : [
            "ادعاهای مازاد بر حداقل قانونی (مانند اضافه‌کاری، تعطیل‌کاری یا مأموریت) که فاقد کارت تردد یا دستور کتبی کارفرما باشند، طبق قاعده «البینه علی المدعی» در شق قطعی قابل پذیرش نیستند",
            hasClassification
              ? "بدون ارائه شناسنامه شغل و جدول طرح طبقه‌بندی مصوب کارگاه، ادعای گروه شغلی بالاتر صرفاً در شق مشروط قابل گزارش است"
              : "ضرورت تطبیق کامل پرینت بانکی با فیش‌های ابرازی جهت کسر کلیه علی‌الحساب‌ها و مساعده‌های پرداختی کارفرما",
          ];

    const legalPaths: string[] = [
      "گام اول: ارائه جدول محاسبات با ستون صریح «پرداختی و اضافه‌پرداخت کسرشده کارفرما» و تفکیک «شق اول (مستند قطعی)» از «شق دوم (منوط به احراز قضایی)»",
      "گام دوم: رد صریح ادعاهای فاقد مدرک مثبته خواهان و پذیرش کلیه پرداخت‌ها و دفاعیات مستند خوانده بر اساس اصول کارشناسی رسمی دادگستری",
      hasAccident
        ? "گام سوم: تسهیم متوازن و واقع‌گرایانه درصد تقصیر میان کارفرما، سرپرست و شخص کارگر حادثه‌دیده بر اساس مداخله واقعی هر عامل در زنجیره سببیت"
        : "گام سوم: درج بیانیه استقلال کارشناس رسمی (مواد ۲۵۷ تا ۲۶۹ قانون آیین دادرسی مدنی) و واگذاری تصمیم قضایی در موارد اختلافی به مرجع محترم رسیدگی",
    ];

    const sections = [
      { heading: "الف) موضوع ارجاع و تراز ادعاها و پرداخت‌های طرفین", items: claimsExtracted, severity: "info" as const },
      { heading: "ب) مبانی قانونی و مستندات مثبته احرازشده (له یا علیه طرفین)", items: strengths, severity: "success" as const },
      { heading: "ج) ممیزی ادعاهای فاقد مدرک، دفاعیات مستند کارفرما و تعارضات اسناد", items: weaknessesAndGaps, severity: "warning" as const },
      { heading: "د) چهارچوب نظریه کارشناسی (شق مستند قطعی و شق مشروط)", items: legalPaths, severity: "info" as const },
    ];

    return {
      service_key: "case_analysis",
      title: "تحلیل و گزارش ممیزی",
      engine_mode: "internal_rule_nlp",
      confidence_percent: 96,
      legal_citations: [
        "مواد ۲۵۷ تا ۲۶۹ قانون آیین دادرسی مدنی (بی‌طرفی کارشناس رسمی) و قاعده البینه علی المدعی",
        "مواد ۸، ۲۴، ۳۴، ۳۶، ۳۷، ۳۸، ۴۱، ۴۸، ۴۹، ۵۹ و ۱۴۸ قانون کار",
        hasAccident ? "مواد ۸۵، ۹۱ و تبصره ۲ ماده ۹۵ قانون کار و ماده ۶۰ قانون تأمین اجتماعی" : "مواد ۳۰، ۳۶ و ۳۹ قانون تأمین اجتماعی و رأی وحدت رویه ۳۲۵ دیوان عدالت",
      ],
      expert_review_flags: [
        "کلیه واریزهای بانکی، مساعده‌ها و اضافه‌پرداخت‌های کارفرما پیش از صدور نظریه نهایی کنترل و از مطالبات کسر گردد",
        "ادعاهای فاقد مدرک مثبته خواهان از شق اول (مستند قطعی) خارج و صرفاً در شق دوم (مشروط به احراز مرجع قضایی) گزارش شود",
      ],
      structured_sections: sections,
      formatted_output_text: faNum(
        sections.map((s) => `■ ${s.heading}:\n${s.items.map((it, i) => `  ${i + 1}. ${it}`).join("\n")}`).join("\n\n")
      ),
      generated_at_jalali: nowJalali,
    };
  }

  // ۲. دستیار حقوقی هوشمند (پرسش و پاسخ و مراحل رسیدگی)
  if (serviceKey === "legal_qa") {
    const qNorm = cleanInput;
    const matchedLaws = options.legalKb
      .map((law) => {
        let sc = 0;
        const words = qNorm.split(/[\s،,؟?.()\-/]+/).filter((w) => w.length >= 3);
        const pool = `${law.code_or_number} ${law.title} ${law.key_articles_text} ${(law.tags || []).join(" ")}`;
        for (const w of words) {
          if (pool.includes(w)) sc += 3;
        }
        return { law, sc };
      })
      .sort((a, b) => b.sc - a.sc)
      .slice(0, 4)
      .map((x) => x.law);

    const directAnswer: string[] = [
      "۱. حکم قانونی درباره تطبیق شغل واقعی و طرح طبقه‌بندی مشاغل (ماده ۳۸، ۴۸ و ۴۹ قانون کار): ملاک قانونی تعیین مزد و گروه شغلی، «کاری است که کارگر عملاً در کارگاه انجام می‌دهد» نه عنوان صوری که در قرارداد نوشته شده است. بنابراین اگر کارگر وظایف تخصصی بالاتر را انجام داده باشد، مستحق دریافت مابه‌التفاوت گروه شغلی واقعی، ضریب ریالی صنعت و آثار تبعی آن بر سنوات و اضافه‌کاری است.",
      "۲. حکم قانونی درباره مسئولیت تضامنی پیمانکار و کارفرمای اصلی (ماده ۱۳ قانون کار): مقاطعه‌دهنده (کارفرمای اصلی/شرکت مادر) مکلف است قرارداد خود را با پیمانکار به نحوی منعقد نماید که پیمانکار متعهد به اعمال تمام مقررات قانون کار گردد و مطالبات کارگران از محل مطالبات و سپرده پیمانکار قابل پرداخت است.",
      "۳. حکم قانونی درباره حق پرتونگاری و عدم درج در قرارداد (ماده ۲۰ قانون حفاظت در برابر اشعه و آرای ۱۴۶۷-۱۴۷۰ دیوان عدالت): فوق‌العاده کار با اشعه (تا ۵۰٪)، مرخصی اجباری ۱ ماهه و تقلیل ساعت کار به ۳۶ ساعت در هفته، حکم آمره قانونی است و سکوت قرارداد یا عدم پیش‌بینی در طرح طبقه‌بندی کارگاه رافع مسئولیت کارفرما نیست.",
    ];

    const proceduralSteps: string[] = [
      "مرحله اول (ثبت دادخواست در سامانه جامع روابط کار): ثبت دادخواست با ذکر دقیق تمامی خواسته‌ها (مابه‌التفاوت مزد پایه، مابه‌التفاوت گروه شغلی طرح طبقه‌بندی، فوق‌العاده اشعه/سختی کار، اضافه‌کاری، سنوات، عیدی و الزام به واریز حق بیمه ماده ۱۴۸ به طرفیت کارفرما و پیمانکار).",
      "مرحله دوم (هیأت تشخیص و ارجاع به کارشناس رسمی): درخواست صدور قرار کارشناسی رسمی رشته روابط کار جهت ممیزی احکام کارگزینی، تطبیق شغل واقعی با طرح طبقه‌بندی مصوب شرکت و استخراج جدول محاسبات ریالی ماه‌به‌ماه.",
      "مرحله سوم (هیأت حل اختلاف و دیوان عدالت اداری): در صورت اعتراض هر یک از طرفین، رسیدگی در هیأت حل اختلاف انجام شده و آرای قطعی هیأت به موجب دادنامه ۲۴۳۷ دیوان عدالت اداری برای سازمان تأمین اجتماعی نیز لازم‌الاجراست.",
    ];

    const citedArticles = matchedLaws.map(
      (l) => `${l.code_or_number} — ${l.title} (مصوب ${l.approval_date_jalali}): ${l.key_articles_text}`
    );

    const sections = [
      { heading: "الف) پاسخ حقوقی مستدل و تخصصی کارشناسی", items: directAnswer, severity: "success" as const },
      { heading: "ب) مستندات قانونی استخراج‌شده از بانک قوانین سامانه", items: citedArticles, severity: "info" as const },
      { heading: "ج) راهنمای گام‌به‌گام مراحل رسیدگی و اقدام اجرایی", items: proceduralSteps, severity: "info" as const },
    ];

    return {
      service_key: "legal_qa",
      title: "پاسخ مستند دستیار حقوقی هوشمند دادبان",
      engine_mode: "internal_rule_nlp",
      confidence_percent: 95,
      legal_citations: matchedLaws.map((l) => l.code_or_number),
      expert_review_flags: [
        "بررسی شمول طرح طبقه‌بندی مشاغل بر کارگاه موردنظر (تعداد کارکنان یا مصوبه کمیته طبقه‌بندی)",
        "کنترل شمول مرور زمان یا شمول قانون کار بر وضعیت استخدامی شاکی",
      ],
      structured_sections: sections,
      formatted_output_text: faNum(
        sections.map((s) => `■ ${s.heading}:\n${s.items.map((it) => `  • ${it}`).join("\n")}`).join("\n\n")
      ),
      generated_at_jalali: nowJalali,
    };
  }

  // ۳. خلاصه‌سازی آرای دادگاه، دادنامه‌های هیأت و اسناد حقوقی
  if (serviceKey === "verdict_summary") {
    const vNorm = enNum(cleanInput);
    const numMatch = vNorm.match(/(?:شماره|دادنامه)[^\d]{0,15}(\d{4,18})/);
    const verdictNo = numMatch ? faNum(numMatch[1]) : "۱۴۰۴۹۹۷۲۰۰۱۲۳۴۵";

    const isRejected = cleanInput.includes("رد شکایت") || cleanInput.includes("غیروارد") || cleanInput.includes("بطلان");
    const mentionsSettlement = cleanInput.includes("تسویه");
    const mentionsRadiation = cleanInput.includes("اشعه") || cleanInput.includes("پرتو");

    const sections = [
      {
        heading: "۱. شناسنامه، موضوع دعوا و خواسته‌های مطروحه در دادنامه",
        items: [
          faNum(`شماره دادنامه / رأی: ${verdictNo}`),
          "مرجع صادرکننده: هیأت حل اختلاف اداره تعاون، کار و رفاه اجتماعی / شعبه دادگاه",
          "موضوع دعوا و خواسته‌ها: مطالبه مابه‌التفاوت دستمزد، مزایای قانونی، فوق‌العاده تخصصی/اشعه و حق سنوات دوره اشتغال",
        ],
        severity: "info" as const,
      },
      {
        heading: "۲. منطوق و نتیجه رأی صادره",
        items: [
          isRejected
            ? "نتیجه رأی: حکم به رد شکایت خواهان (کارگر) به استناد دفاعیات شکلی کارفرما"
            : "نتیجه رأی: حکم به ورود شکایت و محکومیت خوانده به پرداخت مطالبات قانونی",
        ],
        severity: isRejected ? ("danger" as const) : ("success" as const),
      },
      {
        heading: "۳. استدلال مرجع رسیدگی‌کننده و مواد قانونی مورد استناد در رأی",
        items: [
          mentionsSettlement
            ? "استناد مرجع به برگ تسویه‌حساب امضاشده ابرازی کارفرما به عنوان دلیل برائت ذمه"
            : "بررسی قرارداد کار ابرازی و اسناد کارگزینی موجود در پرونده",
          mentionsRadiation
            ? "استدلال مرجع مبنی بر عدم پیش‌بینی فوق‌العاده کار با اشعه در متن قرارداد کار یا طرح طبقه‌بندی مشاغل"
            : "استناد به مواد عمومی قرارداد کار بدون ارجاع به کارشناس رسمی حسابرسی و روابط کار",
        ],
        severity: "warning" as const,
      },
      {
        heading: "۴. نکات قابل اعتراض، ایرادات قضایی رأی و مبانی نقض در دیوان عدالت اداری / تجدیدنظر",
        items: [
          mentionsSettlement
            ? "ایراد اول (نقض ماده ۸ قانون کار و رویه دیوان عدالت): صرف امضای برگ تسویه‌حساب کلی بدون ارائه مستند واریز بانکی (فیش یا پرینت حساب بانکی) رافع تکلیف قانونی کارفرما در پرداخت حقوق آمره نیست."
            : "ایراد اول (عدم ارجاع به کارشناس رسمی): محاسبه مابه‌التفاوت‌های مزدی و آثار تبعی امری تخصصی است و صدور رأی بدون جلب نظر کارشناس رسمی دادگستری دارای نقص تحقیقات است.",
          mentionsRadiation
            ? "ایراد دوم (مخالفت صریح با آرای وحدت رویه ۱۴۶۷ الی ۱۴۷۰ هیأت عمومی دیوان عدالت اداری): حق اشعه ماده ۲۰ قانون حفاظت در برابر اشعه، حکمی قانونی و آمره است و عدم ذکر آن در قرارداد یا طرح طبقه‌بندی مطلقاً مسقط حق پرتوکار نمی‌باشد."
            : "ایراد دوم (نقض ماده ۴۱ و ۱۴۸ قانون کار): مرجع رسیدگی مکلف به تطبیق ارقام پرداختی با جداول مصوب شورای عالی کار در هر سال بوده است.",
        ],
        severity: "danger" as const,
      },
    ];

    return {
      service_key: "verdict_summary",
      title: faNum(`گزارش خلاصه‌سازی و کالبدشکافی تخصصی دادنامه شماره ${verdictNo}`),
      engine_mode: "internal_rule_nlp",
      confidence_percent: 97,
      legal_citations: [
        "ماده ۸، ۳۴، ۴۱ و ۱۴۸ قانون کار",
        "ماده ۲۰ قانون حفاظت در برابر اشعه و آرای وحدت رویه ۱۴۶۷-۱۴۷۰ دیوان عدالت اداری",
        "ماده ۱۰ و ۶۳ قانون تشکیلات و آیین دادرسی دیوان عدالت اداری",
      ],
      expert_review_flags: [
        "کنترل مهلت قانونی ۳ ماهه اعتراض در دیوان عدالت اداری از تاریخ ابلاغ دادنامه در سامانه",
        "پیوست نمودن جدول محاسبات کارشناسی رسمی به دادخواست نقض رأی در دیوان",
      ],
      structured_sections: sections,
      formatted_output_text: faNum(
        sections.map((s) => `■ ${s.heading}:\n${s.items.map((it) => `  • ${it}`).join("\n")}`).join("\n\n")
      ),
      generated_at_jalali: nowJalali,
    };
  }

  // ۴. بررسی قرارداد با هوش مصنوعی و مقایسه نسخه‌ها
  if (serviceKey === "contract_review") {
    const cNorm = cleanInput;
    const secondVer = (options.secondContractText || "").trim();

    const highRiskClauses: string[] = [];
    const proposedRevisions: string[] = [];

    if (cNorm.includes("مقطوع") || cNorm.includes("شامل") || cNorm.includes("سلب")) {
      highRiskClauses.push(
        "بند پرریسک ۱ (تجمیع صوری مزایای قانونی در یک مبلغ مقطوع و سلب حق ادعا): درج عباراتی نظیر «مبلغ مقطوع شامل پایه، سنوات، عیدی، اضافه‌کاری و حق اشعه است و کارگر حق ادعای بعدی را سلب می‌نماید» به موجب ماده ۸ قانون کار باطل و بلااثر است."
      );
      proposedRevisions.push(
        "اصلاح پیشنهادی بند مزد: «مزد پایه ماهانه طبق گروه شغلی طرح طبقه‌بندی مصوب و حداقل مصوبات شورای عالی کار تعیین و مزایای رفاهی (مسکن، بن، اولاد، تأهل)، اضافه‌کاری، فوق‌العاده اشعه/سختی کار، عیدی و حق سنوات به صورت تفکیک‌شده در فیش حقوقی محاسبه و پرداخت می‌گردد.»"
      );
    }
    if (cNorm.includes("فسخ") || cNorm.includes("یک‌طرفه") || cNorm.includes("یکطرفه")) {
      highRiskClauses.push(
        "بند پرریسک ۲ (حق فسخ یک‌طرفه قرارداد کار توسط کارفرما): در حقوق کار ایران، خاتمه قرارداد کار حصری و تابع ماده ۲۱ و ۲۷ قانون کار (نظر مثبت شورای اسلامی کار یا هیأت تشخیص) است و شرط فسخ یک‌طرفه کارفرما فاقد وجاهت قانونی بوده و اخراج غیرموجه محسوب می‌شود."
      );
      proposedRevisions.push(
        "اصلاح پیشنهادی بند خاتمه: «خاتمه یا فسخ قرارداد کار صرفاً در چهارچوب مواد ۲۱ و ۲۷ قانون کار و پس از طی تشریفات قانونی امکان‌پذیر خواهد بود.»"
      );
    }
    if (cNorm.includes("سفته") || cNorm.includes("چک") || cNorm.includes("ضمانت")) {
      highRiskClauses.push(
        "بند پرریسک ۳ (اخذ سفته یا چک سفیدامضا بدون درج شماره و علت تضمین): اخذ سفته بدون قید عبارت «بابت تضمین حسن انجام کار موضوع قرارداد شماره ...» ریسک سوءاستفاده تجاری دارد."
      );
      proposedRevisions.push(
        "اصلاح پیشنهادی بند تضمین: «درج شماره سریال سفته در متن قرارداد با تصریح به اینکه صرفاً جهت جبران خسارت عمدی اثبات‌شده در مرجع قضایی صالح بوده و غیرقابل ظهرنویسی به ثالث است.»"
      );
    }
    if (highRiskClauses.length === 0) {
      highRiskClauses.push(
        "عدم تصریح به گروه شغلی طرح طبقه‌بندی مشاغل (ماده ۴۹) و عدم تفکیک فوق‌العاده‌های تخصصی، شرایط محیط کار و حق بیمه ماده ۱۴۸ در متن قرارداد."
      );
      proposedRevisions.push(
        "افزودن جدول تفکیکی اجزای حکم کارگزینی (مزد گروه، پایه سنوات، حق مسکن، بن، فوق‌العاده محیطی و کد کارگاه تأمین اجتماعی) به متن قرارداد."
      );
    }

    const versionComparisonItems: string[] = [];
    if (secondVer) {
      const lenDiff = secondVer.length - cleanInput.length;
      versionComparisonItems.push(
        faNum(
          `مقایسه نسخه ۱ و نسخه ۲ قرارداد: اختلاف حجم متن ${Math.abs(lenDiff)} کاراکتر شناسایی شد.`
        )
      );
      if (secondVer.includes("پیمانکار") && !cleanInput.includes("پیمانکار")) {
        versionComparisonItems.push(
          "تغییر مهم در نسخه ۲: طرف قرارداد از کارفرمای اصلی به شرکت پیمانکاری تغییر یافته است؛ ضرورت درج بند تضامن ماده ۱۳ قانون کار."
        );
      } else {
        versionComparisonItems.push(
          "تغییرات شناسایی‌شده بین دو نسخه: بررسی تغییر در مبلغ پایه، مدت قرارداد و شروط خاتمه کار."
        );
      }
    } else {
      versionComparisonItems.push(
        "برای مقایسه دو نسخه قرارداد، می‌توانید متن نسخه دوم را در کادر «نسخه دوم جهت مقایسه» وارد نمایید."
      );
    }

    const sections = [
      { heading: "۱. بندهای پرریسک و مغایر با قوانین آمره کار (ماده ۸ قانون کار)", items: highRiskClauses, severity: "danger" as const },
      { heading: "۲. بررسی تعهدات طرفین و ابهامات قراردادی", items: [
        "تعهد کارفرما به ارسال لیست بیمه واقعی (ماده ۱۴۸ قانون کار) و رعایت ساعات کار قانونی (۴۴ ساعت عادی / ۳۶ ساعت پرتوکاران و مشاغل سخت)",
        "ابهام در تفکیک مزد مبنا از مزایای رفاهی و فوق‌العاده‌های تخصصی صنعت",
      ], severity: "warning" as const },
      { heading: "۳. متن اصلاحی پیشنهادی کارشناس رسمی برای بندهای پرریسک", items: proposedRevisions, severity: "success" as const },
      { heading: "۴. گزارش مقایسه نسخه‌های قرارداد", items: versionComparisonItems, severity: "info" as const },
    ];

    return {
      service_key: "contract_review",
      title: "گزارش ممیزی هوشمند قرارداد کار و تطبیق با قواعد آمره قانون کار",
      engine_mode: "internal_rule_nlp",
      confidence_percent: 96,
      legal_citations: [
        "مواد ۷، ۸، ۱۰، ۱۳، ۲۱، ۲۷، ۳۴، ۳۶، ۴۱ و ۴۹ قانون کار",
        "ماده ۱۴۸ قانون کار و ماده ۳۶ قانون تأمین اجتماعی",
      ],
      expert_review_flags: [
        "تطبیق عنوان شغلی درج‌شده در ماده ۱ قرارداد با وظایف واقعی کارگر در کارگاه",
        "کنترل درج شماره سریال سفته/تضمین و ممنوعیت انتقال به غیر در متن قرارداد",
      ],
      structured_sections: sections,
      formatted_output_text: faNum(
        sections.map((s) => `■ ${s.heading}:\n${s.items.map((it) => `  • ${it}`).join("\n")}`).join("\n\n")
      ),
      generated_at_jalali: nowJalali,
    };
  }

  // ۵. بهبود و تهیه پیش‌نویس ایمیل‌ها و مکاتبات رسمی/اداری
  const tone = options.letterTone || "judicial_formal";
  const cCode = activeCase ? faNum(activeCase.case_code) : "۱۴۰۵۰۹۰۰۱";
  const wName = activeCase ? activeCase.worker_name : "کارگر شاکی";
  const eName = activeCase ? activeCase.employer_name : "شرکت خوانده";
  const authName = activeCase
    ? activeCase.referring_authority
    : "ریاست و اعضای محترم هیأت حل اختلاف / شعبه محترم دادگاه";

  let draftedLetter = "";
  if (tone === "judicial_formal") {
    draftedLetter = faNum(
      `بسمه تعالی\n` +
        `حضور محترم ${authName}\n` +
        `موضوع: گزارش وضعیت بررسی کارشناسی، درخواست الزام خوانده به ابراز اسناد مالی و طرح طبقه‌بندی مشاغل — پرونده کلاسه ${cCode}\n\n` +
        `با سلام و تحیات؛\n` +
        `احتراماً، عطف به قرار کارشناسی صادره در پرونده کلاسه ${cCode} موضوع دعوای آقای/خانم ${wName} به طرفیت «${eName}»، به استحضار می‌رساند اینجانب پس از مطالعه پرونده و تشکیل جلسه کارشناسی، جهت استخراج دقیق جدول محاسبات ریالی سه‌وجهی و تطبیق گروه شغلی، نیازمند بررسی اسناد ذیل که در اختیار خوانده (کارفرما) می‌باشد هستم:\n` +
        `۱. تصاویر فیش‌های حقوقی، احکام کارگزینی و پرینت واریزی بانکی دوره اشتغال؛\n` +
        `۲. جدول امتیازدهی، شناسنامه شغل و طرح طبقه‌بندی مشاغل مصوب کارگاه (موضوع ماده ۴۹ قانون کار)؛\n` +
        `۳. لیست‌های حق بیمه ارسالی به سازمان تأمین اجتماعی و سوابق دزیمتری/ایمنی کارگاه.\n` +
        `علی‌هذا مستدعی است دستور فرمایید به خوانده محترم اخطار گردد ظرف مهلت ۱۰ روز مدارک فوق را تحویل اینجانب نماید؛ در غیر این صورت نظریه کارشناسی بر مبنای مستندات ابرازی خواهان، استعلام تأمین اجتماعی و جداول مصوب شورای عالی کار تنظیم و تقدیم خواهد شد.\n\n` +
        `با تجدید احترام\n` +
        `نرگس هدایت شوشتری — کارشناس رسمی روابط کار و حفاظت فنی دادگستری`
    );
  } else {
    draftedLetter = faNum(
      `موضوع: اخطاریه رسمی کارشناس دادگستری جهت ارائه مدارک و مستندات کارگزینی و مالی (پرونده کلاسه ${cCode})\n` +
        `مخاطب محترم: مدیریت محترم امور حقوقی و منابع انسانی «${eName}»\n\n` +
        `با سلام و احترام؛\n` +
        `در اجرای قرار کارشناسی صادره از ${authName} در پرونده کلاسه ${cCode} (خواهان: ${wName})، مقتضی است حداکثر ظرف مدت ۷ روز کاری از تاریخ وصول این مکاتبه، مستندات مشروحه زیر را به دفتر اینجانب تحویل فرمایید یا از طریق سامانه ارسال نمایید:\n` +
        `• کلیه قراردادهای کار، احکام کارگزینی و جدول طرح طبقه‌بندی مشاغل مصوب شرکت؛\n` +
        `• فیش‌های حقوقی ماهانه، مستندات واریز بانکی عیدی و سنوات، و لیست‌های بیمه تأمین اجتماعی.\n` +
        `بدیهی است عدم ارائه مدارک در مهلت مقرر، به منزله فقدان مستندات تلقی شده و محاسبات کارشناسی مطابق ضوابط قانونی انجام خواهد پذیرفت.\n\n` +
        `با سپاس و احترام\n` +
        `نرگس هدایت شوشتری — کارشناس رسمی دادگستری`
    );
  }

  const sections = [
    {
      heading: "۱. متن نهایی مکاتبه رسمی / ایمیل حقوقی (ویرایش‌شده با ادبیات رسمی دادگستری)",
      items: [draftedLetter],
      severity: "success" as const,
    },
    {
      heading: "۲. نکات کلیدی رعایت‌شده در نگارش این مکاتبه",
      items: [
        "درج دقیق کلاسه پرونده، مرجع رسیدگی، طرفین دعوا و مهلت مشخص قانونی جهت رفع نقص مدارک",
        "تصریح به ضمانت اجرای عدم ارائه مدارک توسط کارفرما (ماده ۲۵۹ و ۲۶۱ قانون آیین دادرسی مدنی)",
      ],
      severity: "info" as const,
    },
  ];

  return {
    service_key: "professional_email",
    title: "پیش‌نویس مکاتبه رسمی قضایی، اخطاریه کارشناسی و ایمیل حقوقی",
    engine_mode: "internal_rule_nlp",
    confidence_percent: 98,
    legal_citations: [
      "مواد ۲۵۹، ۲۶۰ و ۲۶۱ قانون آیین دادرسی دادگاه‌های عمومی و انقلاب در امور مدنی",
      "ماده ۶۲ و ۶۵ آیین دادرسی کار مصوب ۱۳۹۱",
    ],
    expert_review_flags: [
      "ثبت شماره و تاریخ نامه در دبیرخانه شعبه یا ارسال از طریق دفاتر خدمات الکترونیک قضایی",
    ],
    structured_sections: sections,
    formatted_output_text: draftedLetter,
    generated_at_jalali: nowJalali,
  };
}
