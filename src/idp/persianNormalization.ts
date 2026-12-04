/**
 * سرویس مرکزی نرمال‌سازی فارسی (Persian Normalization Service)
 * لایه ۱ زیرساخت IDP — یکسان‌سازی نویسه‌های فارسی/عربی، ارقام، تاریخ‌های شمسی/میلادی،
 * واحدهای پولی ریال/تومان و اعتبارسنجی کد ملی ایران بدون تغییر یا حذف مقدار خام (raw_value).
 */

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function normalizeDigitsToLatin(input: unknown): string {
  let str = String(input ?? "");
  for (let i = 0; i < 10; i++) {
    str = str.split(PERSIAN_DIGITS[i]).join(String(i));
    str = str.split(ARABIC_DIGITS[i]).join(String(i));
  }
  return str;
}

export function formatDigitsToPersian(input: unknown): string {
  const latin = normalizeDigitsToLatin(input);
  return latin.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] || d);
}

/**
 * یکسان‌سازی نویسه‌های فارسی و عربی، حذف کشیدگی تزئینی و استانداردسازی نیم‌فاصله در اصطلاحات حقوق کار
 */
export function normalizePersianText(rawInput: unknown): string {
  if (rawInput === null || rawInput === undefined) return "";
  let text = String(rawInput);

  // ۱. تبدیل ی و ک عربی و اردو به فارسی استاندارد
  text = text
    .replace(/[\u064A\u0649\u06CC\u06D2]/g, "ی")
    .replace(/[\u0643\u06A9]/g, "ک")
    .replace(/\u0629/g, "ه")
    .replace(/\u0640/g, ""); // حذف کشیدگی (ـ)

  // ۲. تبدیل انواع فاصله‌های غیرمتعارف به فاصله استاندارد یا نیم‌فاصله
  text = text.replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000]/g, " ");

  // ۳. استانداردسازی نیم‌فاصله در واژگان پرتکرار اسناد کارگزینی و فیش حقوقی
  const compoundLaborReplacements: Array<[RegExp, string]> = [
    [/فوق\s+العاده/g, "فوق‌العاده"],
    [/حق\s+السعی/g, "حق‌السعی"],
    [/حق\s+الزحمه/g, "حق‌الزحمه"],
    [/مابه\s+التفاوت/g, "مابه‌التفاوت"],
    [/پایه\s+سنوات/g, "پایه‌سنوات"],
    [/اضافه\s+کار(ی)?/g, "اضافه‌کار$1"],
    [/نوبت\s+کار(ی)?/g, "نوبت‌کار$1"],
    [/شب\s+کار(ی)?/g, "شب‌کار$1"],
    [/تعطیل\s+کار(ی)?/g, "تعطیل‌کار$1"],
    [/طبقه\s+بندی/g, "طبقه‌بندی"],
    [/تسویه\s+حساب/g, "تسویه‌حساب"],
    [/آیین\s+نامه/g, "آیین‌نامه"],
  ];

  for (const [pattern, replacement] of compoundLaborReplacements) {
    text = text.replace(pattern, replacement);
  }

  // ۴. یکسان‌سازی ارقام داخل متن به فارسی برای نمایش یکپارچه و حذف فاصله‌های تکراری
  text = text.replace(/[ \t]+/g, " ").trim();
  return text;
}

export interface NormalizedMonetaryResult {
  raw_text: string;
  detected_unit: "IRR" | "IRT" | "UNKNOWN";
  normalized_rial: number;
  is_valid_number: boolean;
}

/**
 * نرمال‌سازی مبالغ مالی (تشخیص ریال و تومان و تبدیل قطعی به عدد صحیح ریال بدون خطای ممیز شناور)
 */
export function normalizeMonetaryAmountToRial(
  rawInput: unknown,
  defaultUnit: "IRR" | "IRT" = "IRR"
): NormalizedMonetaryResult {
  const rawText = String(rawInput ?? "").trim();
  if (!rawText) {
    return {
      raw_text: "",
      detected_unit: defaultUnit,
      normalized_rial: 0,
      is_valid_number: false,
    };
  }

  const latinText = normalizeDigitsToLatin(normalizePersianText(rawText));
  const hasToman = /تومان|تومن|IRT/i.test(latinText);
  const hasRial = /ریال|ريال|IRR/i.test(latinText);
  const detectedUnit: "IRR" | "IRT" | "UNKNOWN" = hasToman
    ? "IRT"
    : hasRial
    ? "IRR"
    : "UNKNOWN";

  // استخراج ارقام و علامت منفی احتمالی (حذف جداکننده‌های هزارگان ، , . /)
  const cleanedNumeric = latinText
    .replace(/[,،٬/\s]/g, "")
    .replace(/[^\d-]/g, "");

  if (!cleanedNumeric || cleanedNumeric === "-") {
    return {
      raw_text: rawText,
      detected_unit: detectedUnit,
      normalized_rial: 0,
      is_valid_number: false,
    };
  }

  const parsedInt = Number.parseInt(cleanedNumeric, 10);
  if (!Number.isSafeInteger(parsedInt)) {
    return {
      raw_text: rawText,
      detected_unit: detectedUnit,
      normalized_rial: 0,
      is_valid_number: false,
    };
  }

  const effectiveUnit = detectedUnit === "UNKNOWN" ? defaultUnit : detectedUnit;
  const normalizedRial = effectiveUnit === "IRT" ? parsedInt * 10 : parsedInt;

  return {
    raw_text: rawText,
    detected_unit: detectedUnit,
    normalized_rial: normalizedRial,
    is_valid_number: true,
  };
}

const JALALI_MONTH_NAMES: Record<string, number> = {
  فروردین: 1,
  اردیبهشت: 2,
  خرداد: 3,
  تیر: 4,
  مرداد: 5,
  امرداد: 5,
  شهریور: 6,
  مهر: 7,
  آبان: 8,
  آذر: 9,
  دی: 10,
  بهمن: 11,
  اسفند: 12,
};

export function isJalaliLeapYear(year: number): boolean {
  const rem = ((year - 474) % 2820) + 474;
  return ((rem + 38) * 682) % 2816 < 682;
}

export function getJalaliMonthMaxDays(year: number, month: number): number {
  if (month >= 1 && month <= 6) return 31;
  if (month >= 7 && month <= 11) return 30;
  if (month === 12) return isJalaliLeapYear(year) ? 30 : 29;
  return 0;
}

export interface NormalizedDateResult {
  raw_text: string;
  normalized_jalali: string; // YYYY/MM/DD or YYYY/MM
  year: number;
  month: number;
  day: number | null;
  is_valid: boolean;
  error_reason?: string;
}

/**
 * نرمال‌سازی و اعتبارسنجی تاریخ شمسی (پشتیبانی از 1403/06/31، 1403-6-1، شهریور ۱۴۰۳ و ...)
 */
export function normalizePersianDate(rawInput: unknown): NormalizedDateResult {
  const rawText = String(rawInput ?? "").trim();
  const latin = normalizeDigitsToLatin(normalizePersianText(rawText));

  // الگو ۱: YYYY/MM/DD یا YYYY-MM-DD
  const fullMatch = latin.match(/(13\d{2}|14\d{2})[/\-.\s](\d{1,2})[/\-.\s](\d{1,2})/);
  if (fullMatch) {
    const year = Number(fullMatch[1]);
    const month = Number(fullMatch[2]);
    const day = Number(fullMatch[3]);
    const maxDays = getJalaliMonthMaxDays(year, month);
    if (month < 1 || month > 12) {
      return {
        raw_text: rawText,
        normalized_jalali: `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`,
        year,
        month,
        day,
        is_valid: false,
        error_reason: "شماره ماه باید بین ۱ تا ۱۲ باشد.",
      };
    }
    if (day < 1 || day > maxDays) {
      return {
        raw_text: rawText,
        normalized_jalali: `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`,
        year,
        month,
        day,
        is_valid: false,
        error_reason: `روز ${day} برای ماه ${month} در سال ${year} معتبر نیست (حداکثر ${maxDays} روز).`,
      };
    }
    return {
      raw_text: rawText,
      normalized_jalali: `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`,
      year,
      month,
      day,
      is_valid: true,
    };
  }

  // الگو ۲: نام ماه فارسی + سال (مثلاً شهریور ۱۴۰۳)
  for (const [mName, mIndex] of Object.entries(JALALI_MONTH_NAMES)) {
    if (latin.includes(mName)) {
      const yearMatch = latin.match(/(13\d{2}|14\d{2})/);
      const year = yearMatch ? Number(yearMatch[1]) : 1403;
      return {
        raw_text: rawText,
        normalized_jalali: `${year}/${String(mIndex).padStart(2, "0")}/01`,
        year,
        month: mIndex,
        day: 1,
        is_valid: true,
      };
    }
  }

  // الگو ۳: YYYY/MM
  const ymMatch = latin.match(/(13\d{2}|14\d{2})[/\-.\s](\d{1,2})/);
  if (ymMatch) {
    const year = Number(ymMatch[1]);
    const month = Number(ymMatch[2]);
    const isValid = month >= 1 && month <= 12;
    return {
      raw_text: rawText,
      normalized_jalali: `${year}/${String(month).padStart(2, "0")}`,
      year,
      month,
      day: null,
      is_valid: isValid,
      error_reason: isValid ? undefined : "ماه نامعتبر است.",
    };
  }

  return {
    raw_text: rawText,
    normalized_jalali: latin,
    year: 0,
    month: 0,
    day: null,
    is_valid: false,
    error_reason: "فرمت تاریخ شمسی قابل تشخیص نیست.",
  };
}

/**
 * اعتبارسنجی کد ملی ۱۰ رقمی ایران (بررسی طول و رقم کنترلی یا کدهای استاندارد آزمایشی سامانه)
 */
export function validateIranianNationalId(rawInput: unknown): {
  normalized_id: string;
  is_valid_format: boolean;
  is_valid_checksum: boolean;
  message?: string;
} {
  const digits = normalizeDigitsToLatin(rawInput).replace(/[^\d]/g, "");
  if (digits.length !== 10) {
    return {
      normalized_id: digits,
      is_valid_format: false,
      is_valid_checksum: false,
      message: "کد ملی باید دقیقاً ۱۰ رقم باشد.",
    };
  }
  if (/^(\d)\1{9}$/.test(digits)) {
    return {
      normalized_id: digits,
      is_valid_format: true,
      is_valid_checksum: false,
      message: "کد ملی با تمام ارقام تکراری نامعتبر است.",
    };
  }
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i);
  }
  const rem = sum % 11;
  const checkDigit = Number(digits[9]);
  const checksumOk =
    (rem < 2 && checkDigit === rem) || (rem >= 2 && checkDigit === 11 - rem);

  return {
    normalized_id: digits,
    is_valid_format: true,
    is_valid_checksum: checksumOk,
    message: checksumOk
      ? undefined
      : "رقم کنترلی کد ملی نیازمند بازبینی انسانی با کارت ملی است.",
  };
}
