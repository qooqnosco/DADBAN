# اسناد مهندسی سامانه هوشمند کارشناس رسمی روابط کار و کارگری دادگستری
**(SRS، معماری فنی TAD و مدل داده رابطه‌ای PostgreSQL + pgvector)**

---

## ۱. سند مشخصات نیازمندی‌های نرم‌افزار (SRS - Software Requirements Specification)

### ۱.۱. هدف و دامنه سامانه
طراحی و پیاده‌سازی سامانه‌ای تخصصی برای کارشناسان رسمی دادگستری در رشته روابط کار، کارگری، تأمین اجتماعی و حوادث ناشی از کار به‌منظور:
- تشکیل پرونده ساختاریافته کارگر شاکی یا قرار کارشناسی ارجاعی از مراجع قضایی و ادارات تعاون، کار و رفاه اجتماعی
- کشف خودکار تناقضات اسنادی میان قرارداد کار، فیش‌های حقوقی، لیست بیمه تأمین اجتماعی، گزارش بازرس کار و اظهارات طرفین
- انجام محاسبات قطعی (Deterministic) حقوق و دستمزد، سنوات، عیدی، اضافه‌کاری، شب‌کاری، نوبت‌کاری، حق اشعه و مابه‌التفاوت حق بیمه بر اساس جداول مصوب شورای عالی کار (۱۳۹۵ الی ۱۴۰۵)
- تحلیل فنی-حقوقی صحنه حوادث ناشی از کار، زنجیره علّیت ۳ سطحی (علل مستقیم، علل زمینه‌ای و علل ریشه‌ای مدیریتی) و پیشنهاد مستدل سهم تقصیر عوامل مؤثر
- تدوین خودکار پیش‌نویس لایحه دفاعیه کارگر و نظریه کارشناسی رسمی ۸ بخشی با تلفیق موتور قواعد داخلی و غنی‌سازی استدلال حقوقی با هوش مصنوعی (همراه با ناشناس‌سازی خودکار اطلاعات هویتی در بک‌اند)

### ۱.۲. نیازمندی‌های عملکردی (Functional Requirements)
1. **مدیریت پرونده و اسناد (`Case & Document Engine`)**:
   - ثبت مشخصات کارگر، کارفرما، مرجع رسیدگی‌کننده، دوره‌های اشتغال، مستندات پیوست و ادعاهای مطروحه.
   - اجرای موتور کشف تناقض اسنادی (`detectCaseDiscrepancies`) برای شناسایی اختلاف مزد مبنا با حداقل مزد قانونی، کسری روزهای بیمه نسبت به کارکرد واقعی، عدم درج حق اشعه در لیست بیمه و تأخیر یا عدم اعلام حادثه طبق تبصره ۲ ماده ۹۵ قانون کار.
2. **موتور محاسبات ریاضی و مالی (`Deterministic Math Engine`)**:
   - انجام ۱۰۰٪ محاسبات مالی در موتور قطعی بدون دخالت مدل زبانی (تضمین عدم خطای محاسباتی / Zero Hallucination).
   - نگهداری مسیر حسابرسی (`Audit Trail`) برای هر قلم محاسباتی شامل فرمول، ورودی‌های دقیق، ماده قانونی مستند و خروجی ریالی.
3. **موتور تحلیل حوادث ناشی از کار (`Workplace Accident & Causation Engine`)**:
   - ثبت چک‌لیست صحنه حادثه، وضعیت ماشین‌آلات، وسایل حفاظت فردی (PPE)، آموزش ایمنی، نظارت سرپرست و گزارش بازرس کار.
   - نگاشت خودکار تخلفات ایمنی به مواد ۸۵، ۹۱، ۹۳، ۹۵ و ۹۶ قانون کار و آیین‌نامه‌های حفاظت فنی مصوب شورای عالی حفاظت فنی.
   - محاسبه و نرمال‌سازی سهم عوامل مؤثر در حادثه بر اساس ماتریس وزن‌دهی علّی (جمع کل ۱۰۰٪).
4. **بانک قوانین، آیین‌نامه‌ها و آرای دیوان عدالت اداری با تاریخ اعتبار (`Temporal Legal KB`)**:
   - ذخیره مواد قانونی، آیین‌نامه‌های حفاظت فنی و آرای وحدت رویه و هیأت عمومی دیوان عدالت اداری همراه با تاریخ شروع و پایان اعتبار (`effective_from`, `effective_to`) جهت انطباق با زمان وقوع اختلاف یا حادثه.
5. **موتور ترکیبی تولید لایحه و نظریه کارشناسی (`Hybrid Opinion & Brief Generator`)**:
   - تولید پایه متن با موتور قواعد داخلی بر اساس ارقام قطعی موتور محاسبات و مواد قانونی منطبق.
   - در صورت درخواست غنی‌سازی نگارشی، جایگزینی خودکار اسامی، کد ملی، شناسه ملی، شماره پرونده و تلفن با توکن‌های ناشناس (`[WORKER_NAME]`, `[EMPLOYER_NAME]`, ...) در بک‌اند پیش از ارسال به سرویس هوش مصنوعی و جایگذاری مجدد پس از دریافت پاسخ.

---

## ۲. سند معماری فنی سامانه (TAD - Technical Architecture Document)

### ۲.۱. معماری لایه‌ای (Layered Architecture)
- **لایه رابط کاربری (Presentation Layer)**: React 19 + TypeScript + Tailwind CSS (راست‌به‌چپ کامل، تقویم شمسی، خروجی رسمی Word `.doc`، Excel `.xlsx` و چاپ رسمی A4 دادگستری).
- **لایه منطق دامنه و موتور قواعد قطعی (Domain & Deterministic Rule Layer)**:
  - ماژول `runDeterministicLaborCalculations`: محاسبه دقیق ریالی بر اساس جدول مقادیر قانونی سالانه.
  - ماژول `computeCausalFaultShares`: نرمال‌سازی ماتریس تقصیر حوادث ناشی از کار.
  - ماژول `detectCaseDiscrepancies`: قواعد کشف مغایرت اسنادی.
  - ماژول `generateInternalRuleBasedDocument`: تولید ساختار ۸ بخشی نظریه کارشناسی و لایحه مطالبات کارگر.
- **لایه سرویس بک‌اند و حریم خصوصی (Backend API & Privacy Proxy Layer)**:
  - سرور Express (`server.ts`) شامل APIهای مدیریت پرونده، ویرایش جداول مزدی سالانه، بانک قوانین و پراکسی هوش مصنوعی (`/api/v1/labor-appraisal/ai-enrich/`).
  - فیلتر ناشناس‌سازی دوطرفه (`maskCasePiiForExternalAi` / `unmaskPiiFromExternalAi`) که در سمت سرور و بدون نیاز به درگیر کردن کاربر اجرا می‌شود.

---

## ۳. مدل داده رابطه‌ای (SQL Schema - PostgreSQL + pgvector)

```sql
-- فعال‌سازی افزونه جستجوی برداری برای بازیابی معنایی قوانین و سوابق کارشناسی
CREATE EXTENSION IF NOT EXISTS vector;

-- ۱. جدول پایه دستمزد و ضرایب قانونی سنواتی (مصوبات شورای عالی کار)
CREATE TABLE statutory_wage_tables (
    solar_year INT PRIMARY KEY,
    min_daily_wage BIGINT NOT NULL,
    min_monthly_wage_30 BIGINT NOT NULL,
    housing_allowance BIGINT NOT NULL,
    grocery_allowance BIGINT NOT NULL,
    child_allowance_per_child BIGINT NOT NULL,
    marital_allowance BIGINT NOT NULL DEFAULT 0,
    daily_base_seniority BIGINT NOT NULL,
    radiation_point_rial_factor BIGINT NOT NULL,
    overtime_rate_multiplier NUMERIC(5,2) NOT NULL DEFAULT 1.40,
    night_shift_multiplier NUMERIC(5,2) NOT NULL DEFAULT 1.35,
    shift_work_morning_evening_pct NUMERIC(5,2) NOT NULL DEFAULT 10.0,
    shift_work_morning_evening_night_pct NUMERIC(5,2) NOT NULL DEFAULT 15.0,
    shift_work_morning_night_or_evening_night_pct NUMERIC(5,2) NOT NULL DEFAULT 22.5,
    employer_insurance_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 23.0,
    worker_insurance_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 7.0,
    hard_and_hazardous_extra_ins_pct NUMERIC(5,2) NOT NULL DEFAULT 4.0,
    decree_reference TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ۲. جدول پرونده‌های کارشناسی و شکایات کارگری
CREATE TABLE labor_appraisal_cases (
    id VARCHAR(64) PRIMARY KEY,
    case_number VARCHAR(64) NOT NULL UNIQUE,
    court_branch TEXT NOT NULL,
    referral_type VARCHAR(32) NOT NULL, -- 'worker_brief' | 'court_appraisal' | 'both'
    case_category VARCHAR(32) NOT NULL, -- 'wage_claims' | 'radiation' | 'workplace_accident' | 'social_security' | 'comprehensive'
    status VARCHAR(32) NOT NULL DEFAULT 'in_review',
    filing_date_shamsi VARCHAR(16) NOT NULL,
    incident_or_dispute_date_shamsi VARCHAR(16) NOT NULL,
    worker_profile JSONB NOT NULL,
    employer_profile JSONB NOT NULL,
    referral_questions JSONB NOT NULL DEFAULT '[]',
    employment_periods JSONB NOT NULL DEFAULT '[]',
    documents JSONB NOT NULL DEFAULT '[]',
    radiation_profile JSONB,
    accident_profile JSONB,
    insurance_audit_records JSONB NOT NULL DEFAULT '[]',
    expert_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ۳. جدول لاگ حسابرسی محاسبات قطعی (Audit Trail)
CREATE TABLE deterministic_calculation_logs (
    id BIGSERIAL PRIMARY KEY,
    case_id VARCHAR(64) NOT NULL REFERENCES labor_appraisal_cases(id) ON DELETE CASCADE,
    solar_year INT NOT NULL,
    category VARCHAR(64) NOT NULL,
    title TEXT NOT NULL,
    payable_difference BIGINT NOT NULL,
    formula_text TEXT NOT NULL,
    substituted_values TEXT NOT NULL,
    legal_citation TEXT NOT NULL,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ۴. جدول بانک قوانین، آیین‌نامه‌های حفاظت فنی و آرای دیوان عدالت اداری (Temporal Legal KB)
CREATE TABLE legal_knowledge_base (
    id VARCHAR(64) PRIMARY KEY,
    category VARCHAR(64) NOT NULL,
    code_or_number VARCHAR(128) NOT NULL,
    title TEXT NOT NULL,
    authority TEXT NOT NULL,
    approval_date_shamsi VARCHAR(16) NOT NULL,
    effective_from_year INT NOT NULL,
    effective_to_year INT,
    validity_status VARCHAR(32) NOT NULL DEFAULT 'active',
    official_text TEXT NOT NULL,
    practical_appraisal_tip TEXT,
    tags TEXT[] NOT NULL DEFAULT '{}',
    embedding vector(768)
);

-- ۵. جدول بانک تجارب و نظریات کارشناسی ناشناس‌شده
CREATE TABLE anonymized_experience_kb (
    id VARCHAR(64) PRIMARY KEY,
    title TEXT NOT NULL,
    category VARCHAR(64) NOT NULL,
    year_shamsi INT NOT NULL,
    summary TEXT NOT NULL,
    reusable_expert_clause TEXT NOT NULL,
    legal_citations TEXT[] NOT NULL DEFAULT '{}',
    tags TEXT[] NOT NULL DEFAULT '{}',
    embedding vector(768),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```
