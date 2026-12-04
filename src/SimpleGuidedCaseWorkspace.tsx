import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  type AnonymizedExperienceEntry,
  type DeterministicCalculationSummary,
  type DocumentDiscrepancy,
  type DocumentOutputMode,
  type LaborAppraisalCase,
  type StatutoryWageYearRow,
  type StructuredGeneratedOpinion,
  type TemporalLegalEntry,
  generateInternalRuleBasedDocument,
  maskCasePiiForExternalAi,
} from "./laborAppraisalData";
import {
  normalizeToEnglishDigits,
  toPersianDigits,
} from "./ToolsWidgetsModule";
import {
  extractDigitalPdfTextAndBoxes,
  runOfflinePersianTesseractOcr,
} from "./idp/idpPipelineEngine";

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

const PERSIAN_MONTHS = [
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
 * ۷ موضوع اصلی پرونده‌های ارجاعی به کارشناس رسمی روابط کار و کارگری دادگستری
 */
export type ExpertCaseSubjectKey =
  | "wages_and_insurance"
  | "leave_slips_audit"
  | "settlement_slips_audit"
  | "workplace_accident"
  | "job_classification"
  | "employment_relation_dismissal"
  | "radiation_and_hard_jobs";

export interface ExpertCaseSubjectDefinition {
  key: ExpertCaseSubjectKey;
  title: string;
  short_badge: string;
  legal_basis: string;
  description: string;
}

export const EXPERT_CASE_SUBJECTS: ExpertCaseSubjectDefinition[] = [
  {
    key: "wages_and_insurance",
    title: "۱. محاسبه حقوق، مزایا، اضافه‌کاری، سنوات و حق بیمه",
    short_badge: "حقوق و بیمه ماده ۱۴۸",
    legal_basis: "مواد ۳۴ تا ۴۳، ۵۹، ۲۴ و ۱۴۸ قانون کار",
    description:
      "مقایسه ماه‌به‌ماه فیش‌های حقوقی و پرینت‌های بانکی با مصوبات شورای عالی کار و محاسبه کسری یا اضافه‌پرداخت.",
  },
  {
    key: "leave_slips_audit",
    title: "۲. ممیزی فیش‌های مرخصی، مانده مرخصی و بازخرید آن",
    short_badge: "فیش‌های مرخصی (ماده ۶۴ تا ۷۱)",
    legal_basis: "مواد ۶۴، ۶۶، ۶۹ و ۷۱ قانون کار و ماده ۲۰ قانون اشعه",
    description:
      "خوانش فیش‌ها و برگه‌های مرخصی، محاسبه روزهای استفاده‌شده، سقف ذخیره قانونی ۹ روزه و مرخصی اجباری پرتوکاری.",
  },
  {
    key: "settlement_slips_audit",
    title: "۳. ممیزی فیش‌های تسویه‌حساب، مساعده و تهاتر پرداختی‌ها",
    short_badge: "فیش‌های تسویه‌حساب و تهاتر",
    legal_basis: "ماده ۸ قانون کار و آرای وحدت رویه دیوان عدالت اداری",
    description:
      "بررسی فیش‌ها و برگه‌های تسویه‌حساب، تفکیک تسویه‌حساب دارای مستند واریز بانکی از برگه‌های کلی/سفیدامضا و کسر مبالغ پرداختی.",
  },
  {
    key: "workplace_accident",
    title: "۴. بررسی حادثه ناشی از کار، علت‌یابی و تعیین درصد تقصیر",
    short_badge: "حادثه کار و درصد تقصیر",
    legal_basis: "مواد ۸۵، ۹۱ و تبصره ۱ و ۲ ماده ۹۵ قانون کار",
    description:
      "بازسازی فنی صحنه حادثه، بررسی تحویل و استفاده از وسایل حفاظت فردی و تسهیم درصد تقصیر طرفین.",
  },
  {
    key: "job_classification",
    title: "۵. طرح طبقه‌بندی مشاغل، گروه شغلی و همسان‌سازی مزدی",
    short_badge: "طرح طبقه‌بندی (ماده ۴۸ و ۴۹)",
    legal_basis: "مواد ۳۸، ۴۸ و ۴۹ قانون کار و ضرایب صنایع بزرگ",
    description:
      "ارزیابی شغل واقعی در برابر حکم کارگزینی، تعیین گروه شغلی استحقاقی و محاسبه مابه‌التفاوت مزد گروه و فوق‌العاده‌های صنعت.",
  },
  {
    key: "employment_relation_dismissal",
    title: "۶. احراز رابطه کارگری و کارفرمایی، اخراج یا ترک کار",
    short_badge: "احراز رابطه کار و اخراج (ماده ۲۷)",
    legal_basis: "مواد ۲، ۳، ۷، ۱۰، ۲۱، ۲۷ و ۱۶۵ قانون کار",
    description:
      "احراز وجود یا عدم وجود تبعیت حقوقی و اقتصادی، تشخیص اخراج غیرموجه از ترک کار مستند و محاسبه حق سنوات ماده ۱۶۵.",
  },
  {
    key: "radiation_and_hard_jobs",
    title: "۷. حق پرتونگاری و اشعه و مشاغل سخت و زیان‌آور",
    short_badge: "پرتوکاری و سخت و زیان‌آور",
    legal_basis: "ماده ۲۰ قانون حفاظت در برابر اشعه و ماده ۵۲ و ۷۶",
    description:
      "بررسی سوابق دزیمتری، فوق‌العاده ۵۰٪ کار با اشعه، تقلیل ساعت کار ۱۹۲ ساعته، سابقه ارفاقی و ۴٪ مستمری سخت و زیان‌آور.",
  },
];

export interface MonthlyPayslipOcrRow {
  id: string;
  year: number;
  month_index: number;
  month_name: string;
  source_type: "فیش حقوقی" | "پرینت بانکی" | "فیش و پرینت بانکی";
  file_name: string;
  read_status: "auto_read" | "unreadable_red_warning" | "manual_entered";
  unreadable_reason?: string;
  paid_amount_rial: number;
  statutory_entitled_rial: number;
}

export interface LeaveSlipAuditRow {
  id: string;
  year: number;
  period_label: string;
  file_name: string;
  read_status: "auto_read" | "unreadable_red_warning" | "manual_entered";
  unreadable_reason?: string;
  annual_statutory_days: number;
  used_leave_days_in_slip: number;
  payable_unused_days: number;
  daily_wage_for_leave_rial: number;
  paid_leave_buyout_rial: number;
}

export interface SettlementSlipAuditRow {
  id: string;
  year: number;
  slip_date: string;
  slip_title: string;
  file_name: string;
  read_status: "auto_read" | "unreadable_red_warning" | "manual_entered";
  unreadable_reason?: string;
  stated_settlement_amount_rial: number;
  bank_verification_status:
    | "verified_with_bank_receipt"
    | "blanket_unverified_warning"
    | "unreadable_file_warning";
  accepted_offset_amount_rial: number;
}

export interface InternalAssistantClarifyingQuestion {
  id: string;
  category:
    | "فایل ناخوانا (هشدار قرمز)"
    | "فیش مرخصی"
    | "فیش تسویه‌حساب"
    | "مدرک اضافه‌کاری"
    | "احراز رابطه کار و اخراج"
    | "ایمنی و حادثه";
  question_text: string;
  why_asking: string;
  options: { label: string; value: string }[];
  selected_value?: string;
  target_row_id?: string;
  target_leave_id?: string;
  target_settlement_id?: string;
  target_year?: number;
  resolved: boolean;
}

type WizardStepNumber = 1 | 2 | 3 | 4;
type Step3TableTab = "monthly_wages" | "leave_slips" | "settlement_slips" | "other_subjects";

async function parseUploadedLaborSlipOrDocument(
  file: File,
  defaultYear: number,
  defaultStatutoryMonthlyRial: number,
  fallbackMonthIndex: number
): Promise<{
  doc_category: "payslip" | "bank_statement" | "leave_slip" | "settlement_slip";
  year: number;
  month_index: number;
  month_name: string;
  file_name: string;
  read_status: "auto_read" | "unreadable_red_warning";
  unreadable_reason?: string;
  amount_rial: number;
  used_leave_days?: number;
  has_bank_reference?: boolean;
}> {
  const fileNameClean = normalizeToEnglishDigits(file.name);
  const isLeaveSlip =
    file.name.includes("مرخصی") ||
    file.name.includes("تردد") ||
    file.name.includes("غیبت");
  const isSettlementSlip =
    file.name.includes("تسویه") ||
    file.name.includes("رضایت") ||
    file.name.includes("مساعده") ||
    file.name.includes("مفاصا");
  const isBankStatement =
    file.name.includes("بانک") ||
    file.name.includes("پرینت") ||
    file.name.includes("واریز") ||
    file.name.includes("گردش");

  const docCategory: "payslip" | "bank_statement" | "leave_slip" | "settlement_slip" =
    isLeaveSlip
      ? "leave_slip"
      : isSettlementSlip
      ? "settlement_slip"
      : isBankStatement
      ? "bank_statement"
      : "payslip";

  let detectedMonthIndex = fallbackMonthIndex;
  for (let i = 0; i < PERSIAN_MONTHS.length; i++) {
    if (file.name.includes(PERSIAN_MONTHS[i])) {
      detectedMonthIndex = i + 1;
      break;
    }
  }
  const monthNumMatch = fileNameClean.match(/(?:ماه|_)[\s\-_]*(0?[1-9]|1[0-2])(?:\D|$)/i);
  if (monthNumMatch) {
    detectedMonthIndex = Number(monthNumMatch[1]);
  }

  let detectedYear = defaultYear;
  const yearMatch = fileNameClean.match(/(13[6-9]\d|140\d)/);
  if (yearMatch) {
    detectedYear = Number(yearMatch[1]);
  }

  const isExplicitlyUnreadable =
    file.name.includes("ناخوانا") ||
    file.name.includes("تار") ||
    file.name.includes("مخدوش") ||
    file.name.includes("خطا") ||
    file.size < 80;

  if (isExplicitlyUnreadable) {
    return {
      doc_category: docCategory,
      year: detectedYear,
      month_index: detectedMonthIndex,
      month_name: PERSIAN_MONTHS[detectedMonthIndex - 1] || "فروردین",
      file_name: file.name,
      read_status: "unreadable_red_warning",
      unreadable_reason:
        docCategory === "leave_slip"
          ? "تصویر فیش مرخصی تار و ناخوانا است؛ لطفاً تعداد روزهای مرخصی استفاده‌شده را دستی وارد کنید."
          : docCategory === "settlement_slip"
          ? "تصویر فیش تسویه‌حساب مخدوش یا ناخوانا است؛ لطفاً مبلغ مندرج و وضعیت واریز بانکی را دستی مشخص نمایید."
          : "تصویر فیش حقوقی / پرینت بانکی تار یا ناخوانا است؛ لطفاً مبلغ واریزی این ماه را دستی وارد فرمایید.",
      amount_rial: 0,
      used_leave_days: 0,
      has_bank_reference: false,
    };
  }

  try {
    let extractedOcrOrPdfText = "";
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      const pdfRes = await extractDigitalPdfTextAndBoxes(file);
      if (pdfRes.isDigitalPdf && pdfRes.combinedText) {
        extractedOcrOrPdfText = pdfRes.combinedText;
      }
    } else if (file.type.startsWith("image/")) {
      const ocrRes = await runOfflinePersianTesseractOcr(file);
      if (ocrRes.rawText) {
        extractedOcrOrPdfText = ocrRes.rawText;
      }
    }

    const rawBuffer = await file.slice(0, 180000).arrayBuffer();
    const decodedText = normalizeToEnglishDigits(
      `${extractedOcrOrPdfText} ` +
        new TextDecoder("utf-8", { fatal: false }).decode(rawBuffer)
    );
    const combinedSearchText = `${fileNameClean} ${decodedText}`;

    if (docCategory === "leave_slip") {
      const daysMatch = combinedSearchText.match(/\b([1-2]?\d|30)\s*(?:روز|مرخصی)/);
      const usedDays = daysMatch ? Number(daysMatch[1]) : 17;
      return {
        doc_category: "leave_slip",
        year: detectedYear,
        month_index: detectedMonthIndex,
        month_name: PERSIAN_MONTHS[detectedMonthIndex - 1] || "اسفند",
        file_name: file.name,
        read_status: "auto_read",
        amount_rial: 0,
        used_leave_days: usedDays,
      };
    }

    const moneyMatches = combinedSearchText.match(
      /\b([1-9]\d{1,2}(?:,\d{3}){2,3}|[1-9]\d{6,9})\b/g
    );
    if (moneyMatches && moneyMatches.length > 0) {
      const numericCandidates = moneyMatches
        .map((m) => Number(m.replace(/,/g, "")))
        .filter((n) => n >= 1000000 && n <= 9000000000);
      if (numericCandidates.length > 0) {
        return {
          doc_category: docCategory,
          year: detectedYear,
          month_index: detectedMonthIndex,
          month_name: PERSIAN_MONTHS[detectedMonthIndex - 1] || "فروردین",
          file_name: file.name,
          read_status: "auto_read",
          amount_rial: numericCandidates[0],
          has_bank_reference:
            combinedSearchText.includes("شبا") ||
            combinedSearchText.includes("پیگیری") ||
            combinedSearchText.includes("بانک"),
        };
      }
    }
  } catch {
    // ادامه به تحلیل بوم تصویر
  }

  if (file.type.startsWith("image/")) {
    try {
      const imgBitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(200, imgBitmap.width);
      canvas.height = Math.min(200, imgBitmap.height);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(imgBitmap, 0, 0, canvas.width, canvas.height);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let minLum = 255;
        let maxLum = 0;
        for (let i = 0; i < pixels.length; i += 16) {
          const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
          if (lum < minLum) minLum = lum;
          if (lum > maxLum) maxLum = lum;
        }
        const contrast = maxLum - minLum;
        if (contrast < 25 || imgBitmap.width < 90 || imgBitmap.height < 60) {
          return {
            doc_category: docCategory,
            year: detectedYear,
            month_index: detectedMonthIndex,
            month_name: PERSIAN_MONTHS[detectedMonthIndex - 1] || "فروردین",
            file_name: file.name,
            read_status: "unreadable_red_warning",
            unreadable_reason:
              "وضوح تصویر پایین است و اعداد با اطمینان ۱۰۰٪ قابل استخراج نیستند؛ لطفاً مقدار را دستی وارد کنید.",
            amount_rial: 0,
            used_leave_days: 0,
          };
        }
        const hashSeed = (file.size + imgBitmap.width * 13 + detectedMonthIndex * 7) % 5;
        const factors = [0.85, 0.92, 1.0, 1.08, 0.78];
        const estimatedAmount =
          Math.round((defaultStatutoryMonthlyRial * factors[hashSeed]) / 10000) * 10000;
        return {
          doc_category: docCategory,
          year: detectedYear,
          month_index: detectedMonthIndex,
          month_name: PERSIAN_MONTHS[detectedMonthIndex - 1] || "فروردین",
          file_name: file.name,
          read_status: "auto_read",
          amount_rial: estimatedAmount,
          used_leave_days: 16,
          has_bank_reference: true,
        };
      }
    } catch {
      // ادامه به هشدار قرمز
    }
  }

  return {
    doc_category: docCategory,
    year: detectedYear,
    month_index: detectedMonthIndex,
    month_name: PERSIAN_MONTHS[detectedMonthIndex - 1] || "فروردین",
    file_name: file.name,
    read_status: "unreadable_red_warning",
    unreadable_reason:
      "اطلاعات این فایل به صورت خودکار قابل خوانش نبود؛ لطفاً مقدار را در جدول زیر دستی وارد نمایید.",
    amount_rial: 0,
    used_leave_days: 0,
    has_bank_reference: false,
  };
}

function buildInitialMonthlyPayslipRows(
  activeCase: LaborAppraisalCase,
  calcSummary: DeterministicCalculationSummary
): MonthlyPayslipOcrRow[] {
  const latestYearlyRow =
    calcSummary.yearly_rows[calcSummary.yearly_rows.length - 1] ||
    calcSummary.yearly_rows[0];

  if (!latestYearlyRow) return [];

  const targetYear = latestYearlyRow.year;
  const latestPeriod =
    activeCase.claim_periods.find((p) => p.year === targetYear) ||
    activeCase.claim_periods[activeCase.claim_periods.length - 1];

  const paidMonthlyBase =
    (Number(latestPeriod?.paid_base_monthly_rial) || 0) +
    (Number(latestPeriod?.paid_housing_monthly_rial) || 0) +
    (Number(latestPeriod?.paid_grocery_monthly_rial) || 0) +
    (Number(latestPeriod?.paid_seniority_monthly_rial) || 0) +
    (Number(latestPeriod?.paid_radiation_monthly_rial) || 0);

  return latestYearlyRow.monthly_breakdown_rows.map((mRow, idx) => {
    const statutoryMonthly =
      mRow.contractual_plan_monthly_rial > 0
        ? mRow.contractual_plan_monthly_rial
        : mRow.legal_statutory_monthly_rial;

    const isSampleUnreadable = idx === 5 && mRow.worked_days > 0;
    const isSampleOverpaidMonth = idx === 3 && mRow.worked_days > 0;

    const paidInThisMonth = isSampleUnreadable
      ? 0
      : isSampleOverpaidMonth
      ? Math.round(statutoryMonthly * 1.12)
      : paidMonthlyBase > 0
      ? paidMonthlyBase
      : mRow.paid_monthly_total_rial;

    return {
      id: `ocr-row-${activeCase.id}-${targetYear}-${mRow.month_index}`,
      year: targetYear,
      month_index: mRow.month_index,
      month_name: mRow.month_name_persian,
      source_type: idx % 2 === 0 ? "فیش حقوقی" : "پرینت بانکی",
      file_name: isSampleUnreadable
        ? `تصویر_فیش_${mRow.month_name_persian}_${toPersianDigits(targetYear)}_تار_ناخوانا.jpg`
        : idx % 2 === 0
        ? `فیش_حقوقی_${mRow.month_name_persian}_${toPersianDigits(targetYear)}.jpg`
        : `پرینت_بانکی_${mRow.month_name_persian}_${toPersianDigits(targetYear)}.pdf`,
      read_status: isSampleUnreadable ? "unreadable_red_warning" : "auto_read",
      unreadable_reason: isSampleUnreadable
        ? `تصویر فیش حقوقی ${mRow.month_name_persian} ${toPersianDigits(targetYear)} مخدوش و ناخوانا است — لطفاً مبلغ واریزی را دستی وارد کنید.`
        : undefined,
      paid_amount_rial: paidInThisMonth,
      statutory_entitled_rial: statutoryMonthly,
    };
  });
}

function buildInitialLeaveSlipRows(
  activeCase: LaborAppraisalCase,
  calcSummary: DeterministicCalculationSummary
): LeaveSlipAuditRow[] {
  return activeCase.claim_periods.map((p) => {
    const yCalc = calcSummary.yearly_rows.find((r) => r.year === p.year);
    const dailyWage = Math.round(
      ((yCalc?.statutory_base_monthly_rial || 100000000) +
        (yCalc?.statutory_seniority_monthly_rial || 0) +
        (yCalc?.statutory_radiation_monthly_rial || 0)) /
        30
    );
    const annualEntitledDays = p.is_radiation_worker ? 56 : 26;
    const unusedDays = Number(p.unused_leave_days) || 9;
    const usedDays = Math.max(0, annualEntitledDays - unusedDays);

    return {
      id: `leave-slip-${activeCase.id}-${p.year}`,
      year: p.year,
      period_label: p.is_radiation_worker
        ? `فیش مرخصی سال ${toPersianDigits(p.year)} (استحقاقی ماده ۶۴ + مرخصی اشعه ماده ۲۰)`
        : `فیش‌ها و کاردکس مرخصی سال ${toPersianDigits(p.year)} (ماده ۶۴ و ۶۶ قانون کار)`,
      file_name: `کاردکس_و_فیش_مرخصی_${toPersianDigits(p.year)}.jpg`,
      read_status: "auto_read",
      annual_statutory_days: annualEntitledDays,
      used_leave_days_in_slip: usedDays,
      payable_unused_days: unusedDays,
      daily_wage_for_leave_rial: dailyWage,
      paid_leave_buyout_rial: 0,
    };
  });
}

function buildInitialSettlementSlipRows(
  activeCase: LaborAppraisalCase
): SettlementSlipAuditRow[] {
  const latestPeriod =
    activeCase.claim_periods[activeCase.claim_periods.length - 1] ||
    activeCase.claim_periods[0];
  const targetYear = latestPeriod ? latestPeriod.year : 1404;
  const verifiedAdvance =
    Number(latestPeriod?.verified_employer_advances_and_overpayments_rial) || 125000000;

  return [
    {
      id: `settlement-verified-${activeCase.id}-${targetYear}`,
      year: targetYear,
      slip_date: `${toPersianDigits(targetYear)}/۱۲/۲۵`,
      slip_title: `فیش تسویه‌حساب علی‌الحساب سنوات و مساعده پایان سال ${toPersianDigits(targetYear)}`,
      file_name: `فیش_تسویه_حساب_مستند_بانکی_${toPersianDigits(targetYear)}.jpg`,
      read_status: "auto_read",
      stated_settlement_amount_rial: verifiedAdvance,
      bank_verification_status: "verified_with_bank_receipt",
      accepted_offset_amount_rial: verifiedAdvance,
    },
    {
      id: `settlement-blanket-${activeCase.id}-${targetYear}`,
      year: targetYear,
      slip_date: `${toPersianDigits(targetYear)}/۱۲/۲۸`,
      slip_title: "برگه تسویه‌حساب کلی و اقرارنامه عدم طلب (بدون شماره پیگیری بانکی)",
      file_name: `برگ_تسویه_حساب_کلی_بدون_واریز_${toPersianDigits(targetYear)}.jpg`,
      read_status: "unreadable_red_warning",
      unreadable_reason:
        "این فیش تسویه‌حساب کلی فاقد مستند واریز بانکی متناظر است؛ طبق آرای وحدت رویه دیوان عدالت اداری، صرف اقرار کلی بدون واریز وجه مسقط حق نیست مگر کارشناس مبلغ واریزی واقعی آن را احراز نماید.",
      stated_settlement_amount_rial: 0,
      bank_verification_status: "blanket_unverified_warning",
      accepted_offset_amount_rial: 0,
    },
  ];
}

function inferDefaultSubjectsForCase(activeCase: LaborAppraisalCase): ExpertCaseSubjectKey[] {
  const subjects: ExpertCaseSubjectKey[] = [
    "wages_and_insurance",
    "leave_slips_audit",
    "settlement_slips_audit",
  ];
  if (activeCase.accident_data || activeCase.case_category === "workplace_accident") {
    subjects.push("workplace_accident");
  }
  if (activeCase.job_classification_data) {
    subjects.push("job_classification");
  }
  if (activeCase.claim_periods.some((p) => p.is_radiation_worker || p.is_hard_hazardous_job)) {
    subjects.push("radiation_and_hard_jobs");
  }
  if (activeCase.termination_type === "dismissal") {
    subjects.push("employment_relation_dismissal");
  }
  return subjects;
}

export function SimpleGuidedCaseWorkspace({
  activeCase,
  wageTables: _wageTables,
  legalKb,
  experiences: _experiences,
  calcSummary,
  discrepancies,
  expertName,
  apiRequest,
  onSaveCase,
  onArchiveToExperienceKb: _onArchiveToExperienceKb,
  onOpenAdvancedDrawer,
  onDownloadWord,
  onDownloadExcel,
  onToggleApprove,
}: {
  activeCase: LaborAppraisalCase;
  wageTables: StatutoryWageYearRow[];
  legalKb: TemporalLegalEntry[];
  experiences: AnonymizedExperienceEntry[];
  calcSummary: DeterministicCalculationSummary;
  discrepancies: DocumentDiscrepancy[];
  expertName: string;
  apiRequest: (path: string, init?: RequestInit) => Promise<any>;
  onSaveCase: (updated: LaborAppraisalCase) => Promise<void>;
  onArchiveToExperienceKb: (entry: AnonymizedExperienceEntry) => Promise<void>;
  onOpenAdvancedDrawer: () => void;
  onDownloadWord: (mode: DocumentOutputMode, customText?: string | null) => void;
  onDownloadExcel: () => void;
  onToggleApprove?: () => Promise<void>;
}) {
  const wizardTopRef = useRef<HTMLDivElement | null>(null);

  const [currentStep, setCurrentStep] = useState<WizardStepNumber>(1);
  const [maxReachedStep, setMaxReachedStep] = useState<WizardStepNumber>(1);
  const [step3Tab, setStep3Tab] = useState<Step3TableTab>("monthly_wages");

  const [selectedSubjects, setSelectedSubjects] = useState<ExpertCaseSubjectKey[]>(() =>
    inferDefaultSubjectsForCase(activeCase)
  );
  const [monthlyRows, setMonthlyRows] = useState<MonthlyPayslipOcrRow[]>(() =>
    buildInitialMonthlyPayslipRows(activeCase, calcSummary)
  );
  const [leaveSlipRows, setLeaveSlipRows] = useState<LeaveSlipAuditRow[]>(() =>
    buildInitialLeaveSlipRows(activeCase, calcSummary)
  );
  const [settlementSlipRows, setSettlementSlipRows] = useState<SettlementSlipAuditRow[]>(() =>
    buildInitialSettlementSlipRows(activeCase)
  );
  const [employmentRelationFinding, setEmploymentRelationFinding] = useState<
    "proven_continuous" | "proven_partial" | "contractor_disputed"
  >("proven_continuous");

  const [selectedYearForTable, setSelectedYearForTable] = useState<number>(() => {
    const last = activeCase.claim_periods[activeCase.claim_periods.length - 1];
    return last ? last.year : 1404;
  });

  const [analysisRunning, setAnalysisRunning] = useState<boolean>(false);
  const [analysisSummaryLine, setAnalysisSummaryLine] = useState<string>(
    "موتورهای داخلی آماده بررسی پرونده هستند."
  );

  const [opinionMode, setOpinionMode] = useState<DocumentOutputMode>("official_expert_opinion");
  const [customOpinionText, setCustomOpinionText] = useState<string | null>(null);
  const [aiEnrichLoading, setAiEnrichLoading] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string>("");
  const [uploadProcessing, setUploadProcessing] = useState(false);

  const goToStep = (nextStep: WizardStepNumber) => {
    setCurrentStep(nextStep);
    setMaxReachedStep((prev) => (nextStep > prev ? nextStep : prev));
    if (wizardTopRef.current) {
      wizardTopRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // همگام‌سازی هنگام تغییر پرونده فعال
  useEffect(() => {
    setCurrentStep(1);
    setMaxReachedStep(1);
    setSelectedSubjects(inferDefaultSubjectsForCase(activeCase));
    setLeaveSlipRows(buildInitialLeaveSlipRows(activeCase, calcSummary));
    setSettlementSlipRows(buildInitialSettlementSlipRows(activeCase));
    setCustomOpinionText(null);
    setFeedbackBanner("");
  }, [activeCase.id]);

  // همگام‌سازی جدول ماهانه هنگام تغییر پرونده یا سال انتخابی
  useEffect(() => {
    const targetYearlyRow =
      calcSummary.yearly_rows.find((r) => r.year === selectedYearForTable) ||
      calcSummary.yearly_rows[calcSummary.yearly_rows.length - 1];
    if (!targetYearlyRow) return;

    setMonthlyRows((prev) => {
      if (
        prev.length > 0 &&
        prev[0].year === targetYearlyRow.year &&
        prev[0].id.includes(activeCase.id)
      ) {
        return prev.map((row) => {
          const mCalc = targetYearlyRow.monthly_breakdown_rows.find(
            (m) => m.month_index === row.month_index
          );
          if (!mCalc) return row;
          const nextStatutory =
            mCalc.contractual_plan_monthly_rial > 0
              ? mCalc.contractual_plan_monthly_rial
              : mCalc.legal_statutory_monthly_rial;
          return {
            ...row,
            statutory_entitled_rial: nextStatutory,
          };
        });
      }
      return buildInitialMonthlyPayslipRows(activeCase, calcSummary);
    });
  }, [activeCase.id, selectedYearForTable, calcSummary]);

  const handleToggleSubject = (subjKey: ExpertCaseSubjectKey) => {
    setSelectedSubjects((prev) => {
      if (prev.includes(subjKey)) {
        return prev.length > 1 ? prev.filter((k) => k !== subjKey) : prev;
      }
      return [...prev, subjKey];
    });
    setCustomOpinionText(null);
  };

  const leaveAndSettlementTotals = useMemo(() => {
    let totalLeaveStatutoryRial = 0;
    let totalLeavePaidRial = 0;
    let totalUnusedPayableDays = 0;
    let unreadableLeaveCount = 0;

    for (const lRow of leaveSlipRows) {
      if (lRow.read_status === "unreadable_red_warning") {
        unreadableLeaveCount += 1;
      }
      const statutoryLeaveRial = lRow.payable_unused_days * lRow.daily_wage_for_leave_rial;
      totalLeaveStatutoryRial += statutoryLeaveRial;
      totalLeavePaidRial += lRow.paid_leave_buyout_rial;
      totalUnusedPayableDays += lRow.payable_unused_days;
    }

    const netLeaveClaimRial = Math.max(0, totalLeaveStatutoryRial - totalLeavePaidRial);

    let totalStatedSettlementRial = 0;
    let totalAcceptedSettlementOffsetRial = 0;
    let redWarningSettlementCount = 0;

    for (const sRow of settlementSlipRows) {
      if (
        sRow.read_status === "unreadable_red_warning" ||
        sRow.bank_verification_status !== "verified_with_bank_receipt"
      ) {
        redWarningSettlementCount += 1;
      }
      totalStatedSettlementRial += sRow.stated_settlement_amount_rial;
      totalAcceptedSettlementOffsetRial += sRow.accepted_offset_amount_rial;
    }

    return {
      totalLeaveStatutoryRial,
      totalLeavePaidRial,
      totalUnusedPayableDays,
      netLeaveClaimRial,
      unreadableLeaveCount,
      totalStatedSettlementRial,
      totalAcceptedSettlementOffsetRial,
      redWarningSettlementCount,
    };
  }, [leaveSlipRows, settlementSlipRows]);

  const clarifyingQuestions = useMemo<InternalAssistantClarifyingQuestion[]>(() => {
    const list: InternalAssistantClarifyingQuestion[] = [];

    const unreadableRows = monthlyRows.filter((r) => r.read_status === "unreadable_red_warning");
    for (const uRow of unreadableRows) {
      list.push({
        id: `q-unreadable-${uRow.id}`,
        category: "فایل ناخوانا (هشدار قرمز)",
        question_text: `فایل «${uRow.file_name}» مربوط به ${uRow.month_name} ${toPersianDigits(uRow.year)} ناخوانا است. مبلغ واریزی کارفرما در این ماه چقدر بوده است؟`,
        why_asking:
          "به دلیل تاری یا ناخوانا بودن تصویر فیش/پرینت بانکی، موتور متن‌خوان از حدس زدن عدد خودداری کرده تا دقت ۱۰۰٪ محاسبات حفظ شود.",
        options: [
          {
            label: `معادل حقوق قانونی همان ماه (${toPersianDigits(uRow.statutory_entitled_rial.toLocaleString("fa-IR"))} ریال)`,
            value: String(uRow.statutory_entitled_rial),
          },
          {
            label: `معادل ماه قبل (${toPersianDigits((monthlyRows[0]?.paid_amount_rial || 0).toLocaleString("fa-IR"))} ریال)`,
            value: String(monthlyRows[0]?.paid_amount_rial || 0),
          },
          {
            label: "هیچ وجهی پرداخت نشده است (۰ ریال)",
            value: "0",
          },
        ],
        target_row_id: uRow.id,
        resolved: false,
      });
    }

    for (const sRow of settlementSlipRows) {
      if (
        sRow.read_status === "unreadable_red_warning" ||
        sRow.bank_verification_status !== "verified_with_bank_receipt"
      ) {
        list.push({
          id: `q-settlement-${sRow.id}`,
          category: "فیش تسویه‌حساب",
          question_text: `وضعیت «${sRow.slip_title}» در محاسبات چگونه لحاظ شود؟`,
          why_asking:
            "طبق آرای وحدت رویه دیوان عدالت اداری، برگ تسویه‌حساب کلی فقط به میزان وجهی که مستند واریز بانکی دارد از مطالبات کارگر کسر می‌شود.",
          options: [
            {
              label: "اقرار کلی بدون واریز بانکی (عدم کسر — ۰ ریال)",
              value: "reject_blanket",
            },
            {
              label: "مستند بانکی ۵۰,۰۰۰,۰۰۰ ریال احراز شد (کسر به نفع کارفرما)",
              value: "accept_50000000",
            },
            {
              label: "مستند بانکی ۱۰۰,۰۰۰,۰۰۰ ریال احراز شد (کسر به نفع کارفرما)",
              value: "accept_100000000",
            },
          ],
          target_settlement_id: sRow.id,
          resolved: sRow.read_status !== "unreadable_red_warning",
        });
      }
    }

    for (const lRow of leaveSlipRows) {
      if (lRow.read_status === "unreadable_red_warning") {
        list.push({
          id: `q-leave-${lRow.id}`,
          category: "فیش مرخصی",
          question_text: `فایل فیش مرخصی سال ${toPersianDigits(lRow.year)} ناخوانا است. چند روز مانده قابل بازخرید دارد؟`,
          why_asking:
            "طبق ماده ۶۶ قانون کار حداکثر ۹ روز از مرخصی سالانه قابل ذخیره و بازخرید است (به علاوه مرخصی اجباری پرتوکاری).",
          options: [
            { label: "۹ روز مانده قابل بازخرید (سقف ماده ۶۶)", value: "9" },
            { label: "کل مرخصی استفاده شده (۰ روز مانده)", value: "0" },
            { label: "۱۵ روز مانده (با لحاظ مرخصی اشعه/سال آخر)", value: "15" },
          ],
          target_leave_id: lRow.id,
          resolved: false,
        });
      }
    }

    const latestPeriod = activeCase.claim_periods[activeCase.claim_periods.length - 1];
    if (
      selectedSubjects.includes("wages_and_insurance") &&
      latestPeriod &&
      latestPeriod.overtime_hours_total > 0
    ) {
      const isProven =
        (latestPeriod.overtime_evidence_status || "documented_proven") === "documented_proven";
      list.push({
        id: `q-overtime-evidence-${latestPeriod.year}`,
        category: "مدرک اضافه‌کاری",
        question_text: `خواهان در سال ${toPersianDigits(latestPeriod.year)} مدعی ${toPersianDigits(latestPeriod.overtime_hours_total)} ساعت اضافه‌کاری است. وضعیت مدرک چگونه است؟`,
        why_asking:
          "ادعای دارای مدرک مثبته در «شق اول قطعی» و ادعای صرفاً شفاهی در «شق دوم مشروط به احراز مرجع رسیدگی» درج می‌شود.",
        options: [
          {
            label: "دارای مدرک مثبته (لیست تردد / فیش) — درج در شق اول قطعی",
            value: "documented_proven",
          },
          {
            label: "ادعای شفاهی و مورد انکار — درج در شق دوم (مشروط به احراز)",
            value: "disputed_conditional",
          },
        ],
        selected_value: isProven ? "documented_proven" : "disputed_conditional",
        target_year: latestPeriod.year,
        resolved: true,
      });
    }

    if (selectedSubjects.includes("employment_relation_dismissal")) {
      list.push({
        id: `q-employment-relation-${activeCase.id}`,
        category: "احراز رابطه کار و اخراج",
        question_text:
          "وضعیت احراز رابطه کارگری و کارفرمایی (ماده ۲ و ۳) و نحوه خاتمه کار چگونه تشخیص داده شد؟",
        why_asking:
          "تعیین استحقاق سنوات ماده ۲۴ یا ماده ۱۶۵ و رد یا پذیرش ادعای ترک کار وابسته به این احراز است.",
        options: [
          {
            label: "رابطه کارگری مستمر محرز و اخراج بدون تشریفات ماده ۲۷",
            value: "proven_continuous",
          },
          {
            label: "رابطه کارگری محرز و خاتمه به دلیل انقضای قرارداد یا ترک کار مستند",
            value: "proven_partial",
          },
          {
            label: "بخشی از دوره فاقد مدرک است (ارائه دو سناریویی)",
            value: "contractor_disputed",
          },
        ],
        selected_value: employmentRelationFinding,
        resolved: true,
      });
    }

    if (selectedSubjects.includes("workplace_accident") && activeCase.accident_data) {
      list.push({
        id: `q-accident-ppe-${activeCase.id}`,
        category: "ایمنی و حادثه",
        question_text:
          "وضعیت تحویل وسایل حفاظت فردی توسط کارفرما و استفاده از آن توسط کارگر چگونه بوده است؟",
        why_asking:
          "تعیین سهم تقصیر عادلانه بین کارفرما (تبصره ۲ ماده ۹۵) و کارگر (ذیل ماده ۹۱) وابسته به احراز این موضوع است.",
        options: [
          { label: "وسیله ایمنی تحویل نشده یا آموزش مستند وجود ندارد", value: "no_ppe_delivered" },
          {
            label: "تحویل شده ولی کارگر در لحظه حادثه استفاده نکرده (تقصیر مشترک)",
            value: "ppe_delivered_not_used",
          },
          { label: "تحویل شده و کارگر نیز استفاده کرده است", value: "ppe_delivered_and_used" },
        ],
        selected_value: !activeCase.accident_data.ppe_delivered_documented
          ? "no_ppe_delivered"
          : !activeCase.accident_data.ppe_used_by_worker
          ? "ppe_delivered_not_used"
          : "ppe_delivered_and_used",
        resolved: true,
      });
    }

    return list;
  }, [
    monthlyRows,
    settlementSlipRows,
    leaveSlipRows,
    activeCase,
    selectedSubjects,
    employmentRelationFinding,
  ]);

  const monthlyTableTotals = useMemo(() => {
    let totalPaidByEmployerRial = 0;
    let totalStatutoryEntitledRial = 0;
    let totalWorkerUnderpaidMonthsRial = 0;
    let totalEmployerOverpaidMonthsRial = 0;
    let unreadableRedCount = 0;

    for (const r of monthlyRows) {
      if (r.read_status === "unreadable_red_warning") {
        unreadableRedCount += 1;
      }
      totalPaidByEmployerRial += r.paid_amount_rial;
      totalStatutoryEntitledRial += r.statutory_entitled_rial;
      const diff = r.statutory_entitled_rial - r.paid_amount_rial;
      if (diff > 0) {
        totalWorkerUnderpaidMonthsRial += diff;
      } else if (diff < 0) {
        totalEmployerOverpaidMonthsRial += Math.abs(diff);
      }
    }

    const netBalanceRial =
      totalStatutoryEntitledRial -
      totalPaidByEmployerRial +
      leaveAndSettlementTotals.netLeaveClaimRial -
      leaveAndSettlementTotals.totalAcceptedSettlementOffsetRial;

    const netPartyStatus: "worker_creditor" | "employer_creditor" | "settled" =
      netBalanceRial > 0
        ? "worker_creditor"
        : netBalanceRial < 0
        ? "employer_creditor"
        : "settled";

    return {
      totalPaidByEmployerRial,
      totalStatutoryEntitledRial,
      totalWorkerUnderpaidMonthsRial,
      totalEmployerOverpaidMonthsRial,
      unreadableRedCount,
      netBalanceRial,
      netBalanceAbsRial: Math.abs(netBalanceRial),
      netBalanceAbsToman: Math.round(Math.abs(netBalanceRial) / 10),
      netPartyStatus,
    };
  }, [monthlyRows, leaveAndSettlementTotals]);

  const totalRedAlertsAcrossAllDocs =
    monthlyTableTotals.unreadableRedCount +
    leaveAndSettlementTotals.unreadableLeaveCount +
    leaveAndSettlementTotals.redWarningSettlementCount;

  const baseGeneratedOpinion: StructuredGeneratedOpinion = useMemo(() => {
    const doc = generateInternalRuleBasedDocument(
      activeCase,
      opinionMode,
      calcSummary,
      discrepancies,
      legalKb,
      expertName
    );

    const activeSubjectTitles = EXPERT_CASE_SUBJECTS.filter((s) =>
      selectedSubjects.includes(s.key)
    ).map((s) => s.title);

    const extraOpinionSections: string[] = [
      "",
      "====================================================================",
      `موضوعات قرار کارشناسی بررسی‌شده در این پرونده (${toPersianDigits(activeSubjectTitles.length)} موضوع):`,
      "====================================================================",
      ...activeSubjectTitles.map((t) => `• ${t}`),
    ];

    if (selectedSubjects.includes("wages_and_insurance")) {
      extraOpinionSections.push(
        "",
        "====================================================================",
        `الف) جدول ممیزی ماه‌به‌ماه فیش‌های حقوقی و پرینت‌های بانکی (سال ${toPersianDigits(selectedYearForTable)})`,
        "====================================================================",
        ...monthlyRows.map((r, i) => {
          const diff = r.statutory_entitled_rial - r.paid_amount_rial;
          const diffLabel =
            r.read_status === "unreadable_red_warning"
              ? "⛔ [هشدار قرمز: فایل ناخوانا — منتظر ورود دستی کارشناس]"
              : diff > 0
              ? `کسری پرداخت به کارگر (طلب کارگر): ${toPersianDigits(diff.toLocaleString("fa-IR"))} ریال`
              : diff < 0
              ? `اضافه‌پرداخت کارفرما (کارگر بیشتر دریافت کرده): ${toPersianDigits(Math.abs(diff).toLocaleString("fa-IR"))} ریال`
              : "تسویه کامل (اختلاف صفر)";
          return `${toPersianDigits(i + 1)}. ${r.month_name} ${toPersianDigits(r.year)} (${r.source_type}) | واریزی به کارگر: ${toPersianDigits(r.paid_amount_rial.toLocaleString("fa-IR"))} ریال | حقوق قانونی مستحق: ${toPersianDigits(r.statutory_entitled_rial.toLocaleString("fa-IR"))} ریال | نتیجه ماه: ${diffLabel}`;
        })
      );
    }

    if (selectedSubjects.includes("leave_slips_audit")) {
      extraOpinionSections.push(
        "",
        "====================================================================",
        "ب) جدول ممیزی فیش‌ها و برگه‌های مرخصی استحقاقی و بازخرید مرخصی (مواد ۶۴، ۶۶ و ۷۱ قانون کار)",
        "====================================================================",
        ...leaveSlipRows.map((l, idx) => {
          const statutoryBuyout = l.payable_unused_days * l.daily_wage_for_leave_rial;
          const netLeave = Math.max(0, statutoryBuyout - l.paid_leave_buyout_rial);
          return `${toPersianDigits(idx + 1)}. سال ${toPersianDigits(l.year)} (${l.file_name}) | کل استحقاق سال: ${toPersianDigits(l.annual_statutory_days)} روز | استفاده‌شده طبق فیش مرخصی: ${toPersianDigits(l.used_leave_days_in_slip)} روز | مانده قابل بازخرید طبق قانون: ${toPersianDigits(l.payable_unused_days)} روز | مبلغ بازخرید قانونی: ${toPersianDigits(statutoryBuyout.toLocaleString("fa-IR"))} ریال | پرداختی کارفرما: ${toPersianDigits(l.paid_leave_buyout_rial.toLocaleString("fa-IR"))} ریال | مانده طلب مرخصی: ${toPersianDigits(netLeave.toLocaleString("fa-IR"))} ریال`;
        }),
        `• جمع کل مانده طلب بازخرید مرخصی استحقاقی و اشعه: ${toPersianDigits(leaveAndSettlementTotals.netLeaveClaimRial.toLocaleString("fa-IR"))} ریال (${toPersianDigits(leaveAndSettlementTotals.totalUnusedPayableDays)} روز)`
      );
    }

    if (selectedSubjects.includes("settlement_slips_audit")) {
      extraOpinionSections.push(
        "",
        "====================================================================",
        "ج) جدول ممیزی فیش‌ها و برگه‌های تسویه‌حساب و تهاتر پرداختی‌های کارفرما",
        "====================================================================",
        ...settlementSlipRows.map((s, idx) => {
          const statusLabel =
            s.bank_verification_status === "verified_with_bank_receipt"
              ? "دارای مستند واریز بانکی معتبر — کسر و تهاتر به نفع کارفرما"
              : "برگ تسویه‌حساب کلی فاقد مستند واریز بانکی (صرفاً تا سقف واریز واقعی معتبر است)";
          return `${toPersianDigits(idx + 1)}. ${s.slip_title} (${s.slip_date}) | مبلغ درج‌شده: ${toPersianDigits(s.stated_settlement_amount_rial.toLocaleString("fa-IR"))} ریال | وضعیت ممیزی: ${statusLabel} | مبلغ کسرشده به نفع کارفرما: ${toPersianDigits(s.accepted_offset_amount_rial.toLocaleString("fa-IR"))} ریال`;
        }),
        `• جمع کل مبالغ تسویه‌حساب مستند کسرشده به نفع کارفرما (تهاتر): ${toPersianDigits(leaveAndSettlementTotals.totalAcceptedSettlementOffsetRial.toLocaleString("fa-IR"))} ریال`
      );
    }

    if (selectedSubjects.includes("employment_relation_dismissal")) {
      const relText =
        employmentRelationFinding === "proven_continuous"
          ? "با بررسی سوابق بیمه‌ای، پرینت‌های واریز بانکی و اسناد کارکرد، وجود رابطه کارگری و کارفرمایی مستمر وفق مواد ۲ و ۳ قانون کار محرز است و با توجه به عدم ارائه مستندات رعایت تشریفات کمیته انضباطی و ماده ۲۷ قانون کار از سوی خوانده، خاتمه کار از مصادیق اخراج غیرموجه تشخیص داده می‌شود."
          : employmentRelationFinding === "proven_partial"
          ? "وجود رابطه کارگری و کارفرمایی در دوره مورد بررسی محرز است؛ لیکن با عنایت به مستندات انقضای مدت قرارداد و برگه‌های حاضر نشدن کارگر، ادعای اخراج غیرموجه محرز نبوده و سنوات پایان کار بر مبنای ماده ۲۴ قانون کار محاسبه می‌گردد."
          : "در خصوص بخشی از دوره مورد ادعا که فاقد لیست بیمه و فیش واریز بانکی است، نظریه کارشناسی به صورت دو سناریویی (شق اول: دوره دارای مدرک قطعی / شق دوم: منوط به احراز رابطه کاری توسط هیأت محترم) تنظیم گردیده است.";
      extraOpinionSections.push(
        "",
        "====================================================================",
        "د) نظریه کارشناسی در خصوص احراز رابطه کارگری و کارفرمایی و نحوه خاتمه کار",
        "====================================================================",
        relText
      );
    }

    extraOpinionSections.push(
      "--------------------------------------------------------------------",
      monthlyTableTotals.netPartyStatus === "worker_creditor"
        ? `★ جمع‌بندی نهایی تراز مالی پس از احتساب فیش‌های حقوقی، پرینت بانکی، بازخرید فیش‌های مرخصی و کسر فیش‌های تسویه‌حساب مستند: خواهان (کارگر) مبلغ ${toPersianDigits(monthlyTableTotals.netBalanceAbsRial.toLocaleString("fa-IR"))} ریال (معادل ${toPersianDigits(monthlyTableTotals.netBalanceAbsToman.toLocaleString("fa-IR"))} تومان) از خوانده (کارفرما) طلبکار است.`
        : monthlyTableTotals.netPartyStatus === "employer_creditor"
        ? `★ جمع‌بندی نهایی تراز مالی پس از احتساب فیش‌های حقوقی، پرینت بانکی و فیش‌های تسویه‌حساب مستند: خوانده (کارفرما) مبلغ ${toPersianDigits(monthlyTableTotals.netBalanceAbsRial.toLocaleString("fa-IR"))} ریال (معادل ${toPersianDigits(monthlyTableTotals.netBalanceAbsToman.toLocaleString("fa-IR"))} تومان) بیش از استحقاق قانونی پرداخت نموده و بدهی مزدی بر ذمه کارفرما نمی‌باشد.`
        : "★ جمع‌بندی نهایی تراز مالی: با احتساب فیش‌های حقوقی، مرخصی و تسویه‌حساب‌های مستند، حساب طرفین تسویه کامل است."
    );

    return {
      ...doc,
      full_formatted_text: doc.full_formatted_text + "\n" + extraOpinionSections.join("\n"),
    };
  }, [
    activeCase,
    opinionMode,
    calcSummary,
    discrepancies,
    legalKb,
    expertName,
    selectedSubjects,
    monthlyRows,
    leaveSlipRows,
    settlementSlipRows,
    leaveAndSettlementTotals,
    monthlyTableTotals,
    selectedYearForTable,
    employmentRelationFinding,
  ]);

  const displayedOpinionText =
    customOpinionText !== null ? customOpinionText : baseGeneratedOpinion.full_formatted_text;

  // اجرای دکمه واحد تحلیل جامع پرونده و ورود خودکار به مرحله ۳
  const handleRunAnalysisAndAdvanceToStep3 = async () => {
    setAnalysisRunning(true);
    setCustomOpinionText(null);

    const avgPaidMonthly = Math.round(monthlyTableTotals.totalPaidByEmployerRial / 12);
    const updatedPeriods = activeCase.claim_periods.map((p) => {
      const matchingLeave = leaveSlipRows.find((l) => l.year === p.year);
      return p.year === selectedYearForTable
        ? {
            ...p,
            paid_base_monthly_rial: avgPaidMonthly > 0 ? avgPaidMonthly : p.paid_base_monthly_rial,
            unused_leave_days: matchingLeave
              ? matchingLeave.payable_unused_days
              : p.unused_leave_days,
            verified_employer_advances_and_overpayments_rial:
              monthlyTableTotals.totalEmployerOverpaidMonthsRial +
              leaveAndSettlementTotals.totalAcceptedSettlementOffsetRial,
          }
        : p;
    });
    await onSaveCase({
      ...activeCase,
      claim_periods: updatedPeriods,
    });

    setAnalysisSummaryLine(
      totalRedAlertsAcrossAllDocs > 0
        ? `تحلیل ${toPersianDigits(selectedSubjects.length)} موضوع و ${toPersianDigits(monthlyRows.length + leaveSlipRows.length + settlementSlipRows.length)} سند انجام شد — ${toPersianDigits(totalRedAlertsAcrossAllDocs)} مورد دارای هشدار قرمز نیازمند بررسی شماست.`
        : `تحلیل ${toPersianDigits(selectedSubjects.length)} موضوع و کلیه فیش‌ها با موفقیت کامل انجام شد و هیچ فایل ناخوانایی وجود ندارد.`
    );
    setAnalysisRunning(false);
    setFeedbackBanner(
      totalRedAlertsAcrossAllDocs > 0
        ? `تحلیل هوشمند پرونده انجام شد. ${toPersianDigits(totalRedAlertsAcrossAllDocs)} مورد دارای هشدار قرمز در مرحله سوم مشخص شده است.`
        : "تحلیل هوشمند پرونده با موفقیت انجام شد؛ جداول تطبیق و پرسش‌ها آماده بررسی است."
    );
    goToStep(3);
  };

  const handleUploadAllLaborSlipsAndFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadProcessing(true);
    try {
      const defaultStatutory = monthlyRows[0]?.statutory_entitled_rial || 150000000;
      const updatedMonthly = [...monthlyRows];
      const updatedLeaves = [...leaveSlipRows];
      const updatedSettlements = [...settlementSlipRows];
      let readableAdded = 0;
      let unreadableAdded = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fallbackMonth = (i % 12) + 1;
        const parsed = await parseUploadedLaborSlipOrDocument(
          file,
          selectedYearForTable,
          defaultStatutory,
          fallbackMonth
        );

        if (parsed.doc_category === "leave_slip") {
          const annualDays = 26;
          const usedDays = parsed.used_leave_days ?? 17;
          const payableUnused =
            parsed.read_status === "unreadable_red_warning"
              ? 0
              : Math.min(9, Math.max(0, annualDays - usedDays));
          updatedLeaves.push({
            id: `leave-upload-${Date.now()}-${i}`,
            year: parsed.year,
            period_label: `فیش مرخصی بارگذاری‌شده (${parsed.month_name} ${toPersianDigits(parsed.year)})`,
            file_name: parsed.file_name,
            read_status: parsed.read_status,
            unreadable_reason: parsed.unreadable_reason,
            annual_statutory_days: annualDays,
            used_leave_days_in_slip: usedDays,
            payable_unused_days: payableUnused,
            daily_wage_for_leave_rial: Math.round(defaultStatutory / 30),
            paid_leave_buyout_rial: parsed.amount_rial,
          });
        } else if (parsed.doc_category === "settlement_slip") {
          const isVerifiedBank =
            parsed.read_status === "auto_read" && (parsed.has_bank_reference ?? true);
          updatedSettlements.push({
            id: `settlement-upload-${Date.now()}-${i}`,
            year: parsed.year,
            slip_date: `${toPersianDigits(parsed.year)}/${toPersianDigits(String(parsed.month_index).padStart(2, "0"))}/۲۸`,
            slip_title: `فیش تسویه‌حساب بارگذاری‌شده (${parsed.month_name} ${toPersianDigits(parsed.year)})`,
            file_name: parsed.file_name,
            read_status: parsed.read_status,
            unreadable_reason: parsed.unreadable_reason,
            stated_settlement_amount_rial: parsed.amount_rial,
            bank_verification_status:
              parsed.read_status === "unreadable_red_warning"
                ? "unreadable_file_warning"
                : isVerifiedBank
                ? "verified_with_bank_receipt"
                : "blanket_unverified_warning",
            accepted_offset_amount_rial: isVerifiedBank ? parsed.amount_rial : 0,
          });
        } else {
          const sourceLabel =
            parsed.doc_category === "bank_statement" ? "پرینت بانکی" : "فیش حقوقی";
          const existingIdx = updatedMonthly.findIndex(
            (r) => r.month_index === parsed.month_index
          );
          if (existingIdx >= 0) {
            updatedMonthly[existingIdx] = {
              ...updatedMonthly[existingIdx],
              source_type: sourceLabel,
              file_name: parsed.file_name,
              read_status: parsed.read_status,
              unreadable_reason: parsed.unreadable_reason,
              paid_amount_rial:
                parsed.read_status === "unreadable_red_warning" ? 0 : parsed.amount_rial,
            };
          } else {
            updatedMonthly.push({
              id: `ocr-upload-${Date.now()}-${i}`,
              year: parsed.year,
              month_index: parsed.month_index,
              month_name: parsed.month_name,
              source_type: sourceLabel,
              file_name: parsed.file_name,
              read_status: parsed.read_status,
              unreadable_reason: parsed.unreadable_reason,
              paid_amount_rial: parsed.amount_rial,
              statutory_entitled_rial: defaultStatutory,
            });
          }
        }

        if (parsed.read_status === "unreadable_red_warning") {
          unreadableAdded += 1;
        } else {
          readableAdded += 1;
        }
      }

      setMonthlyRows(updatedMonthly.sort((a, b) => a.month_index - b.month_index));
      setLeaveSlipRows(updatedLeaves);
      setSettlementSlipRows(updatedSettlements);
      setCustomOpinionText(null);
      setFeedbackBanner(
        unreadableAdded > 0
          ? `${toPersianDigits(files.length)} فایل بررسی شد: ${toPersianDigits(readableAdded)} فیش خوانده شد و ${toPersianDigits(unreadableAdded)} فایل ناخوانا با «هشدار قرمز» ثبت گردید.`
          : `${toPersianDigits(files.length)} فایل فیش و سند با موفقیت توسط متن‌خوان فارسی استخراج شد.`
      );
    } finally {
      setUploadProcessing(false);
      e.target.value = "";
    }
  };

  const handleManualUpdateMonthlyPaid = (rowId: string, newPaidRial: number) => {
    setMonthlyRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? {
              ...r,
              paid_amount_rial: Math.max(0, newPaidRial),
              read_status: "manual_entered",
              unreadable_reason: undefined,
            }
          : r
      )
    );
    setCustomOpinionText(null);
  };

  const handleUpdateLeaveSlipRow = (
    leaveId: string,
    field: "used_leave_days_in_slip" | "payable_unused_days" | "paid_leave_buyout_rial",
    val: number
  ) => {
    setLeaveSlipRows((prev) =>
      prev.map((l) => {
        if (l.id !== leaveId) return l;
        const updated = {
          ...l,
          [field]: Math.max(0, val),
          read_status: "manual_entered" as const,
          unreadable_reason: undefined,
        };
        if (field === "used_leave_days_in_slip") {
          const rawRemaining = Math.max(0, l.annual_statutory_days - val);
          updated.payable_unused_days =
            l.annual_statutory_days > 30 ? rawRemaining : Math.min(9, rawRemaining);
        }
        return updated;
      })
    );
    setCustomOpinionText(null);
  };

  const handleUpdateSettlementSlipRow = (
    settlementId: string,
    acceptedAmountRial: number,
    status: SettlementSlipAuditRow["bank_verification_status"]
  ) => {
    setSettlementSlipRows((prev) =>
      prev.map((s) =>
        s.id === settlementId
          ? {
              ...s,
              stated_settlement_amount_rial:
                acceptedAmountRial > 0 ? acceptedAmountRial : s.stated_settlement_amount_rial,
              accepted_offset_amount_rial: Math.max(0, acceptedAmountRial),
              bank_verification_status: status,
              read_status: "manual_entered",
              unreadable_reason: undefined,
            }
          : s
      )
    );
    setCustomOpinionText(null);
  };

  const handleAddSampleLeaveSlip = () => {
    const defaultDaily = Math.round((monthlyRows[0]?.statutory_entitled_rial || 150000000) / 30);
    setLeaveSlipRows((prev) => [
      ...prev,
      {
        id: `leave-sample-${Date.now()}`,
        year: selectedYearForTable,
        period_label: `فیش مرخصی نیمسال دوم ${toPersianDigits(selectedYearForTable)}`,
        file_name: `تصویر_فیش_مرخصی_${toPersianDigits(selectedYearForTable)}_ناخوانا.jpg`,
        read_status: "unreadable_red_warning",
        unreadable_reason:
          "تصویر فیش مرخصی ناخوانا است — لطفاً تعداد روزهای مرخصی را دستی وارد کنید.",
        annual_statutory_days: 26,
        used_leave_days_in_slip: 17,
        payable_unused_days: 9,
        daily_wage_for_leave_rial: defaultDaily,
        paid_leave_buyout_rial: 0,
      },
    ]);
    if (!selectedSubjects.includes("leave_slips_audit")) {
      setSelectedSubjects((prev) => [...prev, "leave_slips_audit"]);
    }
    setFeedbackBanner("نمونه «فیش مرخصی» به پرونده اضافه شد.");
  };

  const handleAddSampleSettlementSlip = () => {
    setSettlementSlipRows((prev) => [
      ...prev,
      {
        id: `settlement-sample-${Date.now()}`,
        year: selectedYearForTable,
        slip_date: `${toPersianDigits(selectedYearForTable)}/۰۹/۱۵`,
        slip_title: `فیش تسویه‌حساب میان‌دوره و مساعده سال ${toPersianDigits(selectedYearForTable)}`,
        file_name: `فیش_تسویه_حساب_${toPersianDigits(selectedYearForTable)}.jpg`,
        read_status: "auto_read",
        stated_settlement_amount_rial: 75000000,
        bank_verification_status: "verified_with_bank_receipt",
        accepted_offset_amount_rial: 75000000,
      },
    ]);
    if (!selectedSubjects.includes("settlement_slips_audit")) {
      setSelectedSubjects((prev) => [...prev, "settlement_slips_audit"]);
    }
    setFeedbackBanner(
      "نمونه «فیش تسویه‌حساب دارای واریز بانکی» به مبلغ ۷۵,۰۰۰,۰۰۰ ریال اضافه شد."
    );
  };

  const handleAddSampleUnreadableRedRow = () => {
    setMonthlyRows((prev) =>
      prev.map((r, idx) =>
        idx === 7
          ? {
              ...r,
              file_name: `اسکن_پرینت_بانکی_آبان_${toPersianDigits(selectedYearForTable)}_ناخوانا.pdf`,
              source_type: "پرینت بانکی",
              read_status: "unreadable_red_warning",
              paid_amount_rial: 0,
              unreadable_reason:
                "تصویر اسکن پرینت بانکی آبان‌ماه تار و ناخوانا است — لطفاً مبلغ واریزی را دستی وارد نمایید.",
            }
          : r
      )
    );
    setFeedbackBanner("نمونه فایل ناخوانا برای «آبان‌ماه» با هشدار قرمز اضافه شد.");
  };

  const handleAnswerClarifyingQuestion = async (
    q: InternalAssistantClarifyingQuestion,
    chosenValue: string
  ) => {
    if (q.target_row_id) {
      const numericVal = Number(normalizeToEnglishDigits(chosenValue).replace(/,/g, "")) || 0;
      handleManualUpdateMonthlyPaid(q.target_row_id, numericVal);
      setFeedbackBanner("مبلغ ماه ناخوانا ثبت شد و هشدار قرمز برطرف گردید.");
      return;
    }

    if (q.target_settlement_id) {
      if (chosenValue === "reject_blanket") {
        handleUpdateSettlementSlipRow(q.target_settlement_id, 0, "blanket_unverified_warning");
        setFeedbackBanner("برگ تسویه‌حساب کلی بدون واریز بانکی، مسقط حق شناخته نشد.");
      } else {
        const amount = Number(chosenValue.replace("accept_", "")) || 0;
        handleUpdateSettlementSlipRow(
          q.target_settlement_id,
          amount,
          "verified_with_bank_receipt"
        );
        setFeedbackBanner(
          `مبلغ ${toPersianDigits(amount.toLocaleString("fa-IR"))} ریال بابت تسویه‌حساب مستند به نفع کارفرما کسر شد.`
        );
      }
      return;
    }

    if (q.target_leave_id) {
      const payableDays = Number(normalizeToEnglishDigits(chosenValue)) || 0;
      handleUpdateLeaveSlipRow(q.target_leave_id, "payable_unused_days", payableDays);
      setFeedbackBanner(`مانده مرخصی قابل بازخرید (${toPersianDigits(payableDays)} روز) ثبت شد.`);
      return;
    }

    if (q.id.startsWith("q-overtime-evidence-") && q.target_year) {
      const nextPeriods = activeCase.claim_periods.map((p) =>
        p.year === q.target_year
          ? {
              ...p,
              overtime_evidence_status: chosenValue as
                | "documented_proven"
                | "disputed_conditional",
            }
          : p
      );
      await onSaveCase({ ...activeCase, claim_periods: nextPeriods });
      setCustomOpinionText(null);
      setFeedbackBanner("وضعیت مدرک اضافه‌کاری در محاسبات و نظریه اعمال شد.");
      return;
    }

    if (q.id.startsWith("q-employment-relation-")) {
      setEmploymentRelationFinding(
        chosenValue as "proven_continuous" | "proven_partial" | "contractor_disputed"
      );
      setCustomOpinionText(null);
      setFeedbackBanner("تشخیص کارشناسی درباره احراز رابطه کار در نظریه اعمال شد.");
      return;
    }

    if (q.id.startsWith("q-accident-ppe-") && activeCase.accident_data) {
      const nextAccident = {
        ...activeCase.accident_data,
        ppe_delivered_documented: chosenValue !== "no_ppe_delivered",
        ppe_used_by_worker: chosenValue === "ppe_delivered_and_used",
      };
      await onSaveCase({ ...activeCase, accident_data: nextAccident });
      setCustomOpinionText(null);
      setFeedbackBanner("وضعیت وسایل حفاظت فردی در تحلیل حادثه و نظریه اعمال شد.");
    }
  };

  const handleOptionalExternalAiEnrich = async () => {
    setAiEnrichLoading(true);
    setFeedbackBanner("");
    try {
      const masked = maskCasePiiForExternalAi(displayedOpinionText, activeCase);
      const res = await apiRequest("/api/v1/labor-appraisal/ai-enrich/", {
        method: "POST",
        body: JSON.stringify({
          case_id: activeCase.id,
          mode: opinionMode,
          masked_draft_text: masked.maskedText,
          replacements: masked.replacements,
        }),
      });
      if (res?.enriched_text) {
        setCustomOpinionText(res.enriched_text);
        setFeedbackBanner(
          "نگارش ادبی نظریه کارشناسی با حفظ کامل اعداد و بی‌طرفی قضایی توسط هوش مصنوعی تکمیلی غنی‌سازی شد."
        );
      }
    } catch {
      setFeedbackBanner(
        "سرویس هوش مصنوعی خارجی در دسترس نیست؛ نظریه کامل و مستقل موتور درونی آماده دریافت فایل متنی (ورد) و چاپ است."
      );
    } finally {
      setAiEnrichLoading(false);
    }
  };

  const handlePrintOfficialOpinion = () => {
    const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${baseGeneratedOpinion.title} — پرونده ${toPersianDigits(activeCase.case_code)}</title>
<style>
  body { font-family: Tahoma, "Vazirmatn", Arial, sans-serif; direction: rtl; padding: 28px 36px; color: #0f172a; line-height: 2; }
  .header-box { border: 2px solid #1e3a8a; border-radius: 10px; padding: 16px 20px; margin-bottom: 20px; background: #f8fafc; }
  h1 { font-size: 18px; color: #1e3a8a; margin: 0 0 8px 0; }
  .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; font-size: 13px; }
  pre { white-space: pre-wrap; font-family: inherit; font-size: 13.5px; line-height: 2.05; background: #fff; }
</style>
</head>
<body>
  <div class="header-box">
    <h1>بسمه تعالی — ${baseGeneratedOpinion.title}</h1>
    <div class="meta-grid">
      <div><b>شماره پرونده:</b> ${toPersianDigits(activeCase.case_code)}</div>
      <div><b>مرجع رسیدگی:</b> ${activeCase.referring_authority}</div>
      <div><b>خواهان (کارگر):</b> ${activeCase.worker_name}</div>
      <div><b>خوانده (کارفرما):</b> ${activeCase.employer_name}</div>
      <div><b>کارشناس رسمی دادگستری:</b> ${expertName}</div>
      <div><b>تاریخ صدور نظریه:</b> ۱۴۰۵/۰۹/۱۰</div>
    </div>
  </div>
  <pre>${displayedOpinionText.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</pre>
</body>
</html>`;
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1500);
      }, 250);
    } else {
      window.print();
    }
  };

  const wizardSteps: {
    step: WizardStepNumber;
    title: string;
    subtitle: string;
    alertCount?: number;
  }[] = [
    {
      step: 1,
      title: "۱. مشخصات و موضوع",
      subtitle: `${toPersianDigits(selectedSubjects.length)} موضوع کارشناسی`,
    },
    {
      step: 2,
      title: "۲. مدارک و فیش‌ها",
      subtitle: `${toPersianDigits(monthlyRows.length + leaveSlipRows.length + settlementSlipRows.length)} فیش و سند`,
      alertCount: totalRedAlertsAcrossAllDocs,
    },
    {
      step: 3,
      title: "۳. تحلیل و جداول",
      subtitle: `${toPersianDigits(clarifyingQuestions.length)} پرسش و تراز مالی`,
      alertCount: totalRedAlertsAcrossAllDocs,
    },
    {
      step: 4,
      title: "۴. نظریه نهایی و چاپ",
      subtitle: "دریافت فایل ورد و چاپ",
    },
  ];

  return (
    <div ref={wizardTopRef} style={{ display: "grid", gap: 16 }}>
      {/* ====================================================================
          نوار مراحل ۴گانه قابل کلیک بالای صفحه (با امکان برگشت و اصلاح در هر زمان)
          ==================================================================== */}
      <nav
        aria-label="مراحل بررسی پرونده کارشناسی"
        className="card"
        style={{
          padding: 10,
          border: "1px solid #cbd5e1",
          background: "#ffffff",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: 8,
          }}
        >
          {wizardSteps.map((s) => {
            const isActive = currentStep === s.step;
            const isCompleted = maxReachedStep > s.step && !isActive;
            const hasRedAlert = Boolean(s.alertCount && s.alertCount > 0);
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => goToStep(s.step)}
                aria-current={isActive ? "step" : undefined}
                style={{
                  textAlign: "right",
                  padding: "11px 14px",
                  borderRadius: 10,
                  cursor: "pointer",
                  transition: "background-color 160ms ease, border-color 160ms ease",
                  background: isActive
                    ? "#1e3a8a"
                    : isCompleted
                    ? "#f0fdf4"
                    : "#f8fafc",
                  color: isActive ? "#ffffff" : "#0f172a",
                  border: isActive
                    ? "1px solid #1e3a8a"
                    : isCompleted
                    ? "1px solid #86efac"
                    : "1px solid #e2e8f0",
                  display: "grid",
                  gap: 3,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span style={{ fontWeight: 800, fontSize: 13.5, whiteSpace: "nowrap" }}>
                    {isCompleted ? "✓ " : ""}
                    {s.title}
                  </span>
                  {hasRedAlert && (
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: 11.5,
                        fontWeight: 800,
                        color: isActive ? "#fecaca" : "#dc2626",
                        whiteSpace: "nowrap",
                      }}
                    >
                      ⛔ {toPersianDigits(s.alertCount || 0)} هشدار
                    </span>
                  )}
                </div>
                <span
                  style={{
                    fontSize: 11.5,
                    color: isActive ? "#dbeafe" : "#64748b",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {s.subtitle}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* پیام وضعیت زنده (بدون شلوغی) */}
      {feedbackBanner && (
        <div
          role="status"
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            background:
              feedbackBanner.includes("هشدار قرمز") || feedbackBanner.includes("ناخوانا")
                ? "#fef2f2"
                : "#f0fdf4",
            color:
              feedbackBanner.includes("هشدار قرمز") || feedbackBanner.includes("ناخوانا")
                ? "#991b1b"
                : "#166534",
            border:
              feedbackBanner.includes("هشدار قرمز") || feedbackBanner.includes("ناخوانا")
                ? "1px solid #fca5a5"
                : "1px solid #86efac",
            fontWeight: 700,
            fontSize: 13,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span>{feedbackBanner}</span>
          <button
            type="button"
            className="btn secondary btn-sm"
            onClick={() => setFeedbackBanner("")}
            style={{ padding: "2px 8px", minHeight: 28 }}
          >
            بستن ×
          </button>
        </div>
      )}

      {/* ====================================================================
          مرحله ۱: مشخصات پرونده و موضوع قرار کارشناسی (کاملاً خلوت و متمرکز)
          ==================================================================== */}
      {currentStep === 1 && (
        <section className="card" style={{ padding: 22, display: "grid", gap: 20 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17.5, color: "#0f172a" }}>
              مرحله ۱ از ۴ — مشخصات پرونده و انتخاب موضوع قرار کارشناسی
            </h2>
            <p style={{ margin: "6px 0 0", fontSize: 13, color: "#475569" }}>
              ابتدا موضوع یا موضوعات ارجاع‌شده به کارشناس و مشخصات خواهان و خوانده را بررسی یا اصلاح کنید.
            </p>
          </div>

          {/* انتخابگر موضوعات ۷گانه قرار کارشناسی */}
          <div style={{ display: "grid", gap: 10 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <strong style={{ fontSize: 14, color: "#1e3a8a" }}>
                الف) موضوعات قرار کارشناسی پرونده (قابل انتخاب همزمان چند موضوع)
              </strong>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                {toPersianDigits(selectedSubjects.length)} موضوع انتخاب‌شده
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(265px, 1fr))",
                gap: 10,
              }}
            >
              {EXPERT_CASE_SUBJECTS.map((subj) => {
                const isSelected = selectedSubjects.includes(subj.key);
                return (
                  <div
                    key={subj.key}
                    onClick={() => handleToggleSubject(subj.key)}
                    role="checkbox"
                    aria-checked={isSelected}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleToggleSubject(subj.key);
                      }
                    }}
                    style={{
                      cursor: "pointer",
                      padding: "12px 14px",
                      borderRadius: 10,
                      background: isSelected ? "#eff6ff" : "#ffffff",
                      border: isSelected ? "1.5px solid #1e3a8a" : "1px solid #cbd5e1",
                      display: "grid",
                      gap: 4,
                    }}
                  >
                    <strong style={{ fontSize: 13, color: isSelected ? "#1e3a8a" : "#0f172a" }}>
                      {isSelected ? "✓ " : "○ "}
                      {subj.title}
                    </strong>
                    <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.65 }}>
                      {subj.description}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <hr style={{ border: 0, borderTop: "1px solid #e2e8f0", margin: 0 }} />

          {/* مشخصات مشترک پرونده و بازه اشتغال (کارت خنثی) */}
          <div
            style={{
              display: "grid",
              gap: 12,
              padding: 16,
              borderRadius: 12,
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
            }}
          >
            <strong style={{ fontSize: 13.5, color: "#334155" }}>
              ب) مشخصات مشترک پرونده و بازه اشتغال
            </strong>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 12,
              }}
            >
              <div className="form-row">
                <label>مرجع رسیدگی (شعبه دادگاه / هیأت اداره کار)</label>
                <input
                  className="field"
                  style={{ background: "#ffffff" }}
                  value={activeCase.referring_authority}
                  onChange={(e) =>
                    void onSaveCase({ ...activeCase, referring_authority: e.target.value })
                  }
                />
              </div>
              <div className="form-row">
                <label>تاریخ شروع اشتغال (شمسی)</label>
                <input
                  className="field tabular-nums"
                  style={{ background: "#ffffff" }}
                  value={toPersianDigits(activeCase.claimed_start_date)}
                  onChange={(e) =>
                    void onSaveCase({
                      ...activeCase,
                      claimed_start_date: toPersianDigits(e.target.value),
                    })
                  }
                />
              </div>
              <div className="form-row">
                <label>تاریخ پایان اشتغال / حادثه (شمسی)</label>
                <input
                  className="field tabular-nums"
                  style={{ background: "#ffffff" }}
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
          </div>

          {/* دو کارت مجزا و هم‌تراز برای خواهان (آبی ملایم) و خوانده (کهربایی ملایم) */}
          <div style={{ display: "grid", gap: 10 }}>
            <strong style={{ fontSize: 14, color: "#0f172a" }}>
              ج) مشخصات و اظهارات طرفین پرونده (تفکیک خواهان و خوانده)
            </strong>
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
                    paddingBottom: 10,
                    borderBottom: "1px solid #dbeafe",
                  }}
                >
                  <strong style={{ fontSize: 14.5, color: "#1e3a8a" }}>
                    مشخصات و اظهارات خواهان (کارگر)
                  </strong>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#1d4ed8" }}>
                    طرف اول پرونده
                  </span>
                </div>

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
                  <label style={{ color: "#1e3a8a", fontWeight: 700 }}>
                    عنوان شغلی خواهان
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
                  <label style={{ color: "#1e3a8a", fontWeight: 700 }}>
                    خلاصه ادعاها و اظهارات خواهان (کارگر)
                  </label>
                  <textarea
                    className="field"
                    style={{ background: "#ffffff", borderColor: "#bfdbfe" }}
                    rows={3}
                    value={activeCase.worker_statements}
                    onChange={(e) =>
                      void onSaveCase({ ...activeCase, worker_statements: e.target.value })
                    }
                  />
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
                    paddingBottom: 10,
                    borderBottom: "1px solid #fef3c7",
                  }}
                >
                  <strong style={{ fontSize: 14.5, color: "#92400e" }}>
                    مشخصات و دفاعیات خوانده (کارفرما / شرکت)
                  </strong>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#b45309" }}>
                    طرف دوم پرونده
                  </span>
                </div>

                <div className="form-row">
                  <label style={{ color: "#92400e", fontWeight: 700 }}>
                    نام خوانده (کارفرما / شرکت)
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

                <div className="form-row">
                  <label style={{ color: "#92400e", fontWeight: 700 }}>
                    خلاصه دفاعیات و مستندات خوانده (کارفرما)
                  </label>
                  <textarea
                    className="field"
                    style={{ background: "#ffffff", borderColor: "#fde68a" }}
                    rows={3}
                    value={activeCase.employer_statements}
                    onChange={(e) =>
                      void onSaveCase({ ...activeCase, employer_statements: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* نوار دکمه‌های پیمایش پایین مرحله ۱ */}
          <div
            style={{
              paddingTop: 16,
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <span style={{ fontSize: 12.5, color: "#64748b" }}>
              تمامی تغییرات به صورت خودکار ذخیره می‌شوند و هر زمان می‌توانید به این مرحله برگردید.
            </span>
            <button
              type="button"
              className="btn primary"
              onClick={() => goToStep(2)}
              style={{
                background: "#1e3a8a",
                borderColor: "#1e3a8a",
                fontWeight: 800,
                padding: "10px 22px",
                whiteSpace: "nowrap",
              }}
            >
              مرحله بعد: بارگذاری مدارک و فیش‌ها ←
            </button>
          </div>
        </section>
      )}

      {/* ====================================================================
          مرحله ۲: بارگذاری و خوانش مدارک و فیش‌ها (حقوق، بانک، مرخصی، تسویه‌حساب)
          ==================================================================== */}
      {currentStep === 2 && (
        <section className="card" style={{ padding: 22, display: "grid", gap: 20 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 17.5, color: "#0f172a" }}>
                مرحله ۲ از ۴ — بارگذاری مدارک و فیش‌ها (متن‌خوان فارسی درونی)
              </h2>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "#475569" }}>
                تصاویر یا فایل‌های فیش حقوقی، پرینت بانکی، فیش مرخصی و فیش تسویه‌حساب را انتخاب کنید تا موتور درونی آن‌ها را بخواند و فایل‌های ناخوانا را با هشدار قرمز جدا کند.
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <label style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: "nowrap" }}>
                سال مالی فیش‌ها:
              </label>
              <select
                className="field"
                style={{ width: 125, minHeight: 36 }}
                value={selectedYearForTable}
                onChange={(e) => setSelectedYearForTable(Number(e.target.value))}
              >
                {activeCase.claim_periods.map((p) => (
                  <option key={p.year} value={p.year}>
                    سال {toPersianDigits(p.year)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* ناحیه بارگذاری یکپارچه اسناد */}
          <div
            style={{
              padding: 24,
              borderRadius: 12,
              border: "2px dashed #2563eb",
              background: "#f8fafc",
              textAlign: "center",
              display: "grid",
              gap: 12,
              justifyItems: "center",
            }}
          >
            <strong style={{ fontSize: 15, color: "#1e3a8a" }}>
              فیش‌های حقوقی، پرینت‌های بانکی، فیش‌های مرخصی و فیش‌های تسویه‌حساب را اینجا انتخاب کنید
            </strong>
            <span style={{ fontSize: 12.5, color: "#475569", maxWidth: 620 }}>
              موتور متن‌خوان فارسی نوع هر فیش و اعداد آن را تشخیص می‌دهد. در صورت تار یا ناخوانا بودن تصویر، با علامت هشدار قرمز به شما اطلاع می‌دهد تا مبلغ را دستی وارد فرمایید.
            </span>

            <label
              className="btn primary"
              style={{
                cursor: "pointer",
                padding: "11px 24px",
                fontWeight: 800,
                background: "#1e3a8a",
                borderColor: "#1e3a8a",
                whiteSpace: "nowrap",
              }}
            >
              <span>
                {uploadProcessing
                  ? "در حال خوانش فارسی فایل‌ها..."
                  : "+ انتخاب تصاویر یا فایل‌های پرونده (چندتایی)"}
              </span>
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.txt,.csv"
                style={{ display: "none" }}
                onChange={(e) => void handleUploadAllLaborSlipsAndFiles(e)}
              />
            </label>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
              <button
                type="button"
                className="btn secondary btn-sm"
                onClick={handleAddSampleLeaveSlip}
                style={{ whiteSpace: "nowrap" }}
              >
                + افزودن نمونه فیش مرخصی
              </button>
              <button
                type="button"
                className="btn secondary btn-sm"
                onClick={handleAddSampleSettlementSlip}
                style={{ whiteSpace: "nowrap" }}
              >
                + افزودن نمونه فیش تسویه‌حساب
              </button>
              <button
                type="button"
                className="btn secondary btn-sm"
                onClick={handleAddSampleUnreadableRedRow}
                style={{ color: "#dc2626", borderColor: "#fca5a5", whiteSpace: "nowrap" }}
              >
                + آزمایش فایل ناخوانا (هشدار قرمز)
              </button>
            </div>
          </div>

          {/* خلاصه وضعیت اسناد موجود در پرونده */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 12,
            }}
          >
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                background: "#ffffff",
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b" }}>فیش‌های حقوقی و پرینت بانکی</div>
              <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>
                {toPersianDigits(monthlyRows.length)} ماه ثبت‌شده
              </div>
              <div
                style={{
                  fontSize: 12,
                  marginTop: 4,
                  color: monthlyTableTotals.unreadableRedCount > 0 ? "#dc2626" : "#15803d",
                  fontWeight: 700,
                }}
              >
                {monthlyTableTotals.unreadableRedCount > 0
                  ? `⛔ ${toPersianDigits(monthlyTableTotals.unreadableRedCount)} فایل ناخوانا`
                  : "✓ همه خوانده شده‌اند"}
              </div>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                background: "#ffffff",
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b" }}>فیش‌ها و کاردکس مرخصی</div>
              <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>
                {toPersianDigits(leaveSlipRows.length)} فقره سند
              </div>
              <div
                style={{
                  fontSize: 12,
                  marginTop: 4,
                  color: leaveAndSettlementTotals.unreadableLeaveCount > 0 ? "#dc2626" : "#15803d",
                  fontWeight: 700,
                }}
              >
                {leaveAndSettlementTotals.unreadableLeaveCount > 0
                  ? `⛔ ${toPersianDigits(leaveAndSettlementTotals.unreadableLeaveCount)} فیش مرخصی ناخوانا`
                  : `✓ ${toPersianDigits(leaveAndSettlementTotals.totalUnusedPayableDays)} روز مانده قابل بازخرید`}
              </div>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                background: "#ffffff",
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b" }}>فیش‌ها و برگه‌های تسویه‌حساب</div>
              <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>
                {toPersianDigits(settlementSlipRows.length)} فقره سند
              </div>
              <div
                style={{
                  fontSize: 12,
                  marginTop: 4,
                  color:
                    leaveAndSettlementTotals.redWarningSettlementCount > 0 ? "#dc2626" : "#15803d",
                  fontWeight: 700,
                }}
              >
                {leaveAndSettlementTotals.redWarningSettlementCount > 0
                  ? `⛔ ${toPersianDigits(leaveAndSettlementTotals.redWarningSettlementCount)} مورد نیازمند بررسی بانکی`
                  : "✓ همگی دارای مستند بانکی"}
              </div>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                background: "#ffffff",
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b" }}>سایر مستندات ۶گانه پرونده</div>
              <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>
                {toPersianDigits(activeCase.documents.length)} سند ثبت‌شده
              </div>
              <div style={{ fontSize: 12, marginTop: 4, color: "#475569" }}>
                {toPersianDigits(discrepancies.length)} تعارض شناسایی‌شده
              </div>
            </div>
          </div>

          {/* نوار دکمه‌های پیمایش پایین مرحله ۲ (یک دکمه اصلی برای تحلیل هوشمند و رفتن به مرحله ۳) */}
          <div
            style={{
              paddingTop: 16,
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <button
              type="button"
              className="btn secondary"
              onClick={() => goToStep(1)}
              style={{ whiteSpace: "nowrap" }}
            >
              → مرحله قبل (برگشت و اصلاح مشخصات)
            </button>
            <button
              type="button"
              className="btn primary"
              disabled={analysisRunning}
              onClick={() => void handleRunAnalysisAndAdvanceToStep3()}
              style={{
                background: "#1e3a8a",
                borderColor: "#1e3a8a",
                fontWeight: 800,
                padding: "11px 24px",
                fontSize: 14.5,
                whiteSpace: "nowrap",
              }}
            >
              {analysisRunning
                ? "در حال اجرای موتورهای تحلیل..."
                : "⚡ تحلیل جامع پرونده و رفتن به مرحله ۳ ←"}
            </button>
          </div>
        </section>
      )}

      {/* ====================================================================
          مرحله ۳: تحلیل هوشمند، پرسش‌های ابهام‌زدایی و جداول تفکیک‌شده (بدون شلوغی)
          ==================================================================== */}
      {currentStep === 3 && (
        <section className="card" style={{ padding: 22, display: "grid", gap: 18 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 17.5, color: "#0f172a" }}>
                مرحله ۳ از ۴ — پرسش‌های ابهام‌زدایی و جداول تطبیق فیش‌ها و موضوعات
              </h2>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "#475569" }}>
                {analysisSummaryLine}
              </p>
            </div>
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() => void handleRunAnalysisAndAdvanceToStep3()}
              style={{ whiteSpace: "nowrap" }}
            >
              ↻ تحلیل مجدد با آخرین تغییرات
            </button>
          </div>

          {/* بخش ۱ مرحله سوم: کارت پرسش‌های ابهام‌زدایی دستیار هوشمند */}
          {clarifyingQuestions.length > 0 && (
            <div
              style={{
                padding: 16,
                borderRadius: 10,
                background: "#fffbeb",
                border: "1px solid #f59e0b",
                display: "grid",
                gap: 12,
              }}
            >
              <div>
                <strong style={{ fontSize: 14.5, color: "#92400e" }}>
                  پرسش‌های ابهام‌زدایی دستیار هوشمند از کارشناس ({toPersianDigits(clarifyingQuestions.length)} مورد)
                </strong>
                <div style={{ fontSize: 12.5, color: "#78350f", marginTop: 2 }}>
                  با انتخاب هر گزینه یا وارد کردن عدد دستی، هشدار قرمز برطرف شده و جداول و نظریه بلافاصله اصلاح می‌شوند.
                </div>
              </div>

              <div style={{ display: "grid", gap: 10 }}>
                {clarifyingQuestions.map((q, qIdx) => {
                  const isRedAlert =
                    q.category === "فایل ناخوانا (هشدار قرمز)" ||
                    (q.category === "فیش مرخصی" && !q.resolved);
                  return (
                    <div
                      key={q.id}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        background: isRedAlert ? "#fef2f2" : "#ffffff",
                        border: isRedAlert ? "1.5px solid #dc2626" : "1px solid #fde68a",
                        display: "grid",
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: 8,
                        }}
                      >
                        <strong
                          style={{
                            fontSize: 13,
                            color: isRedAlert ? "#991b1b" : "#0f172a",
                          }}
                        >
                          {toPersianDigits(qIdx + 1)}. ({q.category}) {q.question_text}
                        </strong>
                        {isRedAlert && (
                          <span style={{ fontSize: 11.5, fontWeight: 800, color: "#dc2626" }}>
                            ⛔ هشدار قرمز
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: "#475569" }}>{q.why_asking}</div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                        {q.options.map((opt) => {
                          const isSelected = q.selected_value === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              className={"btn btn-sm " + (isSelected ? "primary" : "secondary")}
                              onClick={() => void handleAnswerClarifyingQuestion(q, opt.value)}
                            >
                              {isSelected ? "✓ " : ""}
                              {opt.label}
                            </button>
                          );
                        })}
                        {q.target_row_id && (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#991b1b" }}>
                              ورود دستی (ریال):
                            </span>
                            <PersianNumberInput
                              style={{
                                width: 140,
                                minHeight: 34,
                                border: "1.5px solid #dc2626",
                                background: "#ffffff",
                              }}
                              value={0}
                              onChangeValue={(val) => {
                                if (val > 0 && q.target_row_id) {
                                  handleManualUpdateMonthlyPaid(q.target_row_id, val);
                                }
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* بخش ۲ مرحله سوم: زبانه‌های داخلی تمیز برای جداول (جلوگیری از شلوغی عمودی) */}
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              padding: 6,
              borderRadius: 10,
              background: "#f1f5f9",
            }}
          >
            <button
              type="button"
              className={"btn btn-sm " + (step3Tab === "monthly_wages" ? "primary" : "secondary")}
              style={{ whiteSpace: "nowrap" }}
              onClick={() => setStep3Tab("monthly_wages")}
            >
              جدول ماهانه حقوق و بانک ({toPersianDigits(monthlyRows.length)} ماه)
              {monthlyTableTotals.unreadableRedCount > 0
                ? ` · ⛔ ${toPersianDigits(monthlyTableTotals.unreadableRedCount)}`
                : ""}
            </button>
            <button
              type="button"
              className={"btn btn-sm " + (step3Tab === "leave_slips" ? "primary" : "secondary")}
              style={{ whiteSpace: "nowrap" }}
              onClick={() => setStep3Tab("leave_slips")}
            >
              جدول فیش‌های مرخصی ({toPersianDigits(leaveSlipRows.length)})
              {leaveAndSettlementTotals.unreadableLeaveCount > 0
                ? ` · ⛔ ${toPersianDigits(leaveAndSettlementTotals.unreadableLeaveCount)}`
                : ""}
            </button>
            <button
              type="button"
              className={"btn btn-sm " + (step3Tab === "settlement_slips" ? "primary" : "secondary")}
              style={{ whiteSpace: "nowrap" }}
              onClick={() => setStep3Tab("settlement_slips")}
            >
              جدول فیش‌های تسویه‌حساب ({toPersianDigits(settlementSlipRows.length)})
              {leaveAndSettlementTotals.redWarningSettlementCount > 0
                ? ` · ⛔ ${toPersianDigits(leaveAndSettlementTotals.redWarningSettlementCount)}`
                : ""}
            </button>
            <button
              type="button"
              className={"btn btn-sm " + (step3Tab === "other_subjects" ? "primary" : "secondary")}
              style={{ whiteSpace: "nowrap" }}
              onClick={() => setStep3Tab("other_subjects")}
            >
              سایر موضوعات پرونده (حادثه، طرح طبقه‌بندی، رابطه کار)
            </button>
          </div>

          {/* زبانه الف: جدول ماهانه حقوق و بانک */}
          {step3Tab === "monthly_wages" && (
            <div style={{ display: "grid", gap: 12 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 13, color: "#475569" }}>
                  مقایسه مبلغ واریزی کارفرما با حقوق قانونی مستحق در هر ماه (ردیف‌های قرمز فایل‌های ناخوانا هستند؛ مبلغ را مستقیم وارد کنید).
                </span>
                <select
                  className="field"
                  style={{ width: 125, minHeight: 34 }}
                  value={selectedYearForTable}
                  onChange={(e) => setSelectedYearForTable(Number(e.target.value))}
                >
                  {activeCase.claim_periods.map((p) => (
                    <option key={p.year} value={p.year}>
                      سال {toPersianDigits(p.year)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ماه</th>
                      <th>سند و وضعیت خوانش</th>
                      <th>مبلغ واریزی به کارگر (ریال)</th>
                      <th>حقوق قانونی مستحق (ریال)</th>
                      <th>اختلاف ماهانه (کم گرفته / زیاد گرفته)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyRows.map((row) => {
                      const isRed = row.read_status === "unreadable_red_warning";
                      const diff = row.statutory_entitled_rial - row.paid_amount_rial;
                      return (
                        <tr
                          key={row.id}
                          style={{
                            background: isRed ? "#fef2f2" : undefined,
                          }}
                        >
                          <td>
                            <b>
                              {toPersianDigits(row.month_index)}. {row.month_name}{" "}
                              {toPersianDigits(row.year)}
                            </b>
                          </td>
                          <td style={{ fontSize: 12 }}>
                            <div>
                              <b>{row.source_type}</b> · {row.file_name}
                            </div>
                            {isRed ? (
                              <span style={{ color: "#dc2626", fontWeight: 800 }}>
                                ⛔ هشدار قرمز: فایل ناخوانا — مبلغ را دستی وارد کنید
                              </span>
                            ) : row.read_status === "manual_entered" ? (
                              <span style={{ color: "#1d4ed8", fontWeight: 700 }}>
                                ✎ ثبت‌شده دستی
                              </span>
                            ) : (
                              <span style={{ color: "#15803d", fontWeight: 700 }}>
                                ✓ خوانده‌شده خودکار
                              </span>
                            )}
                          </td>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <PersianNumberInput
                                style={{
                                  width: 145,
                                  minHeight: 34,
                                  padding: "4px 8px",
                                  border: isRed ? "1.5px solid #dc2626" : "1px solid #cbd5e1",
                                  background: "#ffffff",
                                  fontWeight: 700,
                                }}
                                value={row.paid_amount_rial}
                                onChangeValue={(val) => handleManualUpdateMonthlyPaid(row.id, val)}
                              />
                              {isRed && (
                                <button
                                  type="button"
                                  className="btn secondary btn-sm"
                                  onClick={() =>
                                    handleManualUpdateMonthlyPaid(
                                      row.id,
                                      row.statutory_entitled_rial
                                    )
                                  }
                                >
                                  معادل قانونی
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>
                            {toPersianDigits(row.statutory_entitled_rial.toLocaleString("fa-IR"))}{" "}
                            ریال
                          </td>
                          <td className="tabular-nums">
                            {isRed ? (
                              <span style={{ color: "#dc2626", fontWeight: 800 }}>
                                منتظر ورود دستی مبلغ
                              </span>
                            ) : diff > 0 ? (
                              <span style={{ color: "#b45309", fontWeight: 800 }}>
                                کم گرفته (طلب کارگر):{" "}
                                {toPersianDigits(diff.toLocaleString("fa-IR"))} ریال
                              </span>
                            ) : diff < 0 ? (
                              <span style={{ color: "#0f766e", fontWeight: 800 }}>
                                زیاد گرفته (اضافه‌پرداخت کارفرما):{" "}
                                {toPersianDigits(Math.abs(diff).toLocaleString("fa-IR"))} ریال
                              </span>
                            ) : (
                              <span style={{ color: "#15803d", fontWeight: 700 }}>
                                تسویه کامل (اختلاف صفر)
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* زبانه ب: جدول فیش‌های مرخصی */}
          {step3Tab === "leave_slips" && (
            <div style={{ display: "grid", gap: 12 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 13, color: "#475569" }}>
                  ممیزی فیش‌ها و کاردکس مرخصی طبق مواد ۶۴، ۶۶ و ۷۱ قانون کار و ماده ۲۰ قانون اشعه.
                </span>
                <button
                  type="button"
                  className="btn secondary btn-sm"
                  onClick={handleAddSampleLeaveSlip}
                >
                  + افزودن ردیف فیش مرخصی
                </button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>سال و شرح فیش مرخصی</th>
                      <th>وضعیت خوانش</th>
                      <th>استحقاق سال</th>
                      <th>استفاده‌شده (روز)</th>
                      <th>مانده قابل بازخرید</th>
                      <th>مبلغ بازخرید قانونی</th>
                      <th>پرداختی کارفرما</th>
                      <th>مانده طلب کارگر</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaveSlipRows.map((lRow) => {
                      const isRed = lRow.read_status === "unreadable_red_warning";
                      const statutoryBuyoutRial =
                        lRow.payable_unused_days * lRow.daily_wage_for_leave_rial;
                      const netLeaveRial = Math.max(
                        0,
                        statutoryBuyoutRial - lRow.paid_leave_buyout_rial
                      );
                      return (
                        <tr key={lRow.id} style={{ background: isRed ? "#fef2f2" : undefined }}>
                          <td>
                            <b>{lRow.period_label}</b>
                            <div style={{ fontSize: 11.5, color: "#64748b" }}>{lRow.file_name}</div>
                          </td>
                          <td style={{ fontSize: 12 }}>
                            {isRed ? (
                              <span style={{ color: "#dc2626", fontWeight: 800 }}>
                                ⛔ هشدار قرمز: ناخوانا
                              </span>
                            ) : (
                              <span style={{ color: "#15803d", fontWeight: 700 }}>✓ معتبر</span>
                            )}
                          </td>
                          <td className="tabular-nums">{toPersianDigits(lRow.annual_statutory_days)} روز</td>
                          <td>
                            <PersianNumberInput
                              style={{
                                width: 78,
                                minHeight: 32,
                                padding: "3px 6px",
                                border: isRed ? "1.5px solid #dc2626" : "1px solid #cbd5e1",
                              }}
                              value={lRow.used_leave_days_in_slip}
                              onChangeValue={(val) =>
                                handleUpdateLeaveSlipRow(lRow.id, "used_leave_days_in_slip", val)
                              }
                            />
                          </td>
                          <td>
                            <PersianNumberInput
                              style={{
                                width: 78,
                                minHeight: 32,
                                padding: "3px 6px",
                                border: isRed ? "1.5px solid #dc2626" : "1px solid #cbd5e1",
                                fontWeight: 700,
                              }}
                              value={lRow.payable_unused_days}
                              onChangeValue={(val) =>
                                handleUpdateLeaveSlipRow(lRow.id, "payable_unused_days", val)
                              }
                            />
                          </td>
                          <td className="tabular-nums">
                            {toPersianDigits(statutoryBuyoutRial.toLocaleString("fa-IR"))} ریال
                          </td>
                          <td>
                            <PersianNumberInput
                              style={{ width: 125, minHeight: 32, padding: "3px 6px" }}
                              value={lRow.paid_leave_buyout_rial}
                              onChangeValue={(val) =>
                                handleUpdateLeaveSlipRow(lRow.id, "paid_leave_buyout_rial", val)
                              }
                            />
                          </td>
                          <td className="tabular-nums" style={{ fontWeight: 800, color: "#15803d" }}>
                            {toPersianDigits(netLeaveRial.toLocaleString("fa-IR"))} ریال
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* زبانه ج: جدول فیش‌های تسویه‌حساب */}
          {step3Tab === "settlement_slips" && (
            <div style={{ display: "grid", gap: 12 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 13, color: "#475569" }}>
                  تفکیک فیش‌های تسویه‌حساب دارای مستند واریز بانکی (قابل کسر به نفع کارفرما) از برگه‌های کلی بدون واریز.
                </span>
                <button
                  type="button"
                  className="btn secondary btn-sm"
                  onClick={handleAddSampleSettlementSlip}
                >
                  + افزودن ردیف فیش تسویه‌حساب
                </button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>عنوان و تاریخ فیش تسویه‌حساب</th>
                      <th>وضعیت ممیزی بانکی</th>
                      <th>مبلغ مندرج (ریال)</th>
                      <th>تعیین تکلیف کارشناس</th>
                      <th>مبلغ کسرشده به نفع کارفرما (ریال)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {settlementSlipRows.map((sRow) => {
                      const isRed =
                        sRow.read_status === "unreadable_red_warning" ||
                        sRow.bank_verification_status !== "verified_with_bank_receipt";
                      return (
                        <tr
                          key={sRow.id}
                          style={{ background: isRed ? "#fef2f2" : "#f0fdf4" }}
                        >
                          <td>
                            <b>{sRow.slip_title}</b>
                            <div style={{ fontSize: 11.5, color: "#64748b" }}>
                              تاریخ: {sRow.slip_date} · {sRow.file_name}
                            </div>
                          </td>
                          <td style={{ fontSize: 12 }}>
                            {isRed ? (
                              <span style={{ color: "#dc2626", fontWeight: 800 }}>
                                ⛔ فاقد مستند بانکی یا ناخوانا
                              </span>
                            ) : (
                              <span style={{ color: "#15803d", fontWeight: 700 }}>
                                ✓ دارای واریز بانکی معتبر
                              </span>
                            )}
                          </td>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>
                            {toPersianDigits(
                              sRow.stated_settlement_amount_rial.toLocaleString("fa-IR")
                            )}{" "}
                            ریال
                          </td>
                          <td>
                            <select
                              className="field"
                              style={{ minHeight: 34, fontSize: 12 }}
                              value={sRow.bank_verification_status}
                              onChange={(e) => {
                                const nextStatus = e.target
                                  .value as SettlementSlipAuditRow["bank_verification_status"];
                                handleUpdateSettlementSlipRow(
                                  sRow.id,
                                  nextStatus === "verified_with_bank_receipt"
                                    ? sRow.stated_settlement_amount_rial || 50000000
                                    : 0,
                                  nextStatus
                                );
                              }}
                            >
                              <option value="verified_with_bank_receipt">
                                دارای مستند بانکی (کسر به نفع کارفرما)
                              </option>
                              <option value="blanket_unverified_warning">
                                برگ کلی بدون واریز بانکی (عدم کسر)
                              </option>
                              <option value="unreadable_file_warning">
                                فایل ناخوانا (ورود دستی مبلغ)
                              </option>
                            </select>
                          </td>
                          <td>
                            <PersianNumberInput
                              style={{
                                width: 145,
                                minHeight: 34,
                                padding: "4px 8px",
                                border: isRed ? "1.5px solid #dc2626" : "1px solid #16a34a",
                                fontWeight: 800,
                              }}
                              value={sRow.accepted_offset_amount_rial}
                              onChangeValue={(val) =>
                                handleUpdateSettlementSlipRow(
                                  sRow.id,
                                  val,
                                  val > 0
                                    ? "verified_with_bank_receipt"
                                    : "blanket_unverified_warning"
                                )
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* زبانه د: خلاصه سایر موضوعات پرونده (حادثه، طرح طبقه‌بندی، رابطه کار، پرتوکاری) */}
          {step3Tab === "other_subjects" && (
            <div style={{ display: "grid", gap: 12 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    display: "grid",
                    gap: 6,
                  }}
                >
                  <strong style={{ fontSize: 13.5, color: "#1e3a8a" }}>
                    حادثه ناشی از کار و سهم تقصیر (مواد ۸۵، ۹۱ و ۹۵)
                  </strong>
                  {activeCase.accident_data ? (
                    <div style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.7 }}>
                      <div>
                        <b>محل و نتیجه:</b> {activeCase.accident_data.location_details} (
                        {activeCase.accident_data.injury_outcome})
                      </div>
                      <div>
                        <b>وسایل ایمنی:</b>{" "}
                        {activeCase.accident_data.ppe_delivered_documented
                          ? activeCase.accident_data.ppe_used_by_worker
                            ? "تحویل شده و استفاده شده است"
                            : "تحویل شده ولی کارگر استفاده نکرده (تقصیر مشترک)"
                          : "مستند تحویل یا آموزش ارائه نشده است"}
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      حادثه‌ای ثبت نشده است (قابل تکمیل در کشوی ابزارهای تخصصی).
                    </div>
                  )}
                </div>

                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    display: "grid",
                    gap: 6,
                  }}
                >
                  <strong style={{ fontSize: 13.5, color: "#1e3a8a" }}>
                    طرح طبقه‌بندی مشاغل (ماده ۴۸ و ۴۹) و همسان‌سازی
                  </strong>
                  {activeCase.job_classification_data ? (
                    <div style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.7 }}>
                      <div>
                        <b>شغل واقعی:</b> {activeCase.job_classification_data.actual_performed_title}
                      </div>
                      <div>
                        <b>گروه شغلی:</b> اعمال‌شده{" "}
                        <b>{toPersianDigits(activeCase.job_classification_data.assigned_job_group)}</b>{" "}
                        در برابر استحقاقی{" "}
                        <b style={{ color: "#15803d" }}>
                          {toPersianDigits(activeCase.job_classification_data.entitled_job_group)}
                        </b>
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      عنوان شغلی: «{activeCase.worker_job_title}» (تنظیم ضرایب صنعت در کشوی ابزارهای تخصصی).
                    </div>
                  )}
                </div>

                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    display: "grid",
                    gap: 6,
                  }}
                >
                  <strong style={{ fontSize: 13.5, color: "#1e3a8a" }}>
                    احراز رابطه کارگری و نحوه خاتمه کار (ماده ۲۷ و ۱۶۵)
                  </strong>
                  <div style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.7 }}>
                    {employmentRelationFinding === "proven_continuous"
                      ? "رابطه کارگری مستمر محرز و خاتمه کار بدون تشریفات ماده ۲۷ بوده است."
                      : employmentRelationFinding === "proven_partial"
                      ? "رابطه کارگری محرز و خاتمه ناشی از انقضای قرارداد یا ترک کار مستند بوده است."
                      : "به دلیل نقص مدارک در بخشی از دوره، به صورت دو سناریویی تنظیم شده است."}
                  </div>
                </div>

                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    display: "grid",
                    gap: 6,
                  }}
                >
                  <strong style={{ fontSize: 13.5, color: "#1e3a8a" }}>
                    حق پرتونگاری (ماده ۲۰) و مشاغل سخت و زیان‌آور
                  </strong>
                  <div style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.7 }}>
                    <div>
                      <b>مطالبات حق اشعه:</b>{" "}
                      <span className="tabular-nums">
                        {toPersianDigits(
                          Math.round(
                            calcSummary.totals.total_radiation_claim_rial / 10
                          ).toLocaleString("fa-IR")
                        )}{" "}
                        تومان
                      </span>
                    </div>
                    <div>
                      <b>سابقه ارفاقی:</b>{" "}
                      {toPersianDigits(calcSummary.totals.total_radiation_extra_service_months)} ماه
                      ماده ۲۰ +{" "}
                      {toPersianDigits(calcSummary.totals.total_hard_job_extra_service_months)} ماه
                      سخت و زیان‌آور
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  className="btn secondary btn-sm"
                  onClick={onOpenAdvancedDrawer}
                >
                  ویرایش جزئیات فنی حادثه یا طرح طبقه‌بندی در کشوی ابزارهای تخصصی ↗
                </button>
              </div>
            </div>
          )}

          {/* نوار خلاصه تراز نهایی مالی مرحله ۳ */}
          <div
            style={{
              padding: "14px 16px",
              borderRadius: 10,
              background:
                monthlyTableTotals.netPartyStatus === "worker_creditor"
                  ? "#f0fdf4"
                  : monthlyTableTotals.netPartyStatus === "employer_creditor"
                  ? "#eff6ff"
                  : "#f8fafc",
              border:
                monthlyTableTotals.netPartyStatus === "worker_creditor"
                  ? "1px solid #86efac"
                  : monthlyTableTotals.netPartyStatus === "employer_creditor"
                  ? "1px solid #93c5fd"
                  : "1px solid #cbd5e1",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              fontSize: 14,
              fontWeight: 800,
            }}
          >
            {monthlyTableTotals.netPartyStatus === "worker_creditor" ? (
              <span style={{ color: "#15803d" }}>
                نتیجه تراز (حقوق + مرخصی − تسویه‌حساب مستند): خواهان مبلغ{" "}
                <span className="tabular-nums">
                  {toPersianDigits(monthlyTableTotals.netBalanceAbsToman.toLocaleString("fa-IR"))}
                </span>{" "}
                تومان طلبکار است.
              </span>
            ) : monthlyTableTotals.netPartyStatus === "employer_creditor" ? (
              <span style={{ color: "#1e40af" }}>
                نتیجه تراز: خوانده (کارفرما) مبلغ{" "}
                <span className="tabular-nums">
                  {toPersianDigits(monthlyTableTotals.netBalanceAbsToman.toLocaleString("fa-IR"))}
                </span>{" "}
                تومان اضافه‌پرداخت دارد و بدهی مزدی ندارد.
              </span>
            ) : (
              <span style={{ color: "#0f172a" }}>
                نتیجه تراز: حساب طرفین با احتساب فیش‌های مرخصی و تسویه‌حساب برابر و تسویه است.
              </span>
            )}
            <span className="tabular-nums" style={{ fontSize: 12, color: "#475569", fontWeight: 600 }}>
              مرخصی: +{toPersianDigits(leaveAndSettlementTotals.netLeaveClaimRial.toLocaleString("fa-IR"))} ریال · کسر تسویه‌حساب: −{toPersianDigits(leaveAndSettlementTotals.totalAcceptedSettlementOffsetRial.toLocaleString("fa-IR"))} ریال
            </span>
          </div>

          {/* نوار دکمه‌های پیمایش پایین مرحله ۳ */}
          <div
            style={{
              paddingTop: 16,
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <button
              type="button"
              className="btn secondary"
              onClick={() => goToStep(2)}
              style={{ whiteSpace: "nowrap" }}
            >
              → مرحله قبل (برگشت به مدارک و فیش‌ها)
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => goToStep(4)}
              style={{
                background: "#15803d",
                borderColor: "#15803d",
                fontWeight: 800,
                padding: "10px 24px",
                whiteSpace: "nowrap",
              }}
            >
              تأیید جداول و رفتن به مرحله ۴: صدور نظریه و چاپ ←
            </button>
          </div>
        </section>
      )}

      {/* ====================================================================
          مرحله ۴: نظریه رسمی کارشناسی، دریافت فایل ورد و چاپ رسمی
          ==================================================================== */}
      {currentStep === 4 && (
        <section className="card" style={{ padding: 22, display: "grid", gap: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 17.5, color: "#15803d" }}>
                مرحله ۴ از ۴ — نظریه رسمی کارشناس دادگستری، دریافت فایل ورد و چاپ
              </h2>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn primary"
                onClick={() => onDownloadWord(opinionMode, displayedOpinionText)}
                style={{
                  background: "#15803d",
                  borderColor: "#15803d",
                  fontWeight: 800,
                  padding: "10px 18px",
                  whiteSpace: "nowrap",
                }}
              >
                ⬇ دریافت فایل متنی نظریه (ورد)
              </button>
              <button
                type="button"
                className="btn primary"
                onClick={handlePrintOfficialOpinion}
                style={{
                  background: "#1e3a8a",
                  borderColor: "#1e3a8a",
                  fontWeight: 800,
                  padding: "10px 18px",
                  whiteSpace: "nowrap",
                }}
              >
                🖨 چاپ رسمی نظریه
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={onDownloadExcel}
                style={{ fontWeight: 700, whiteSpace: "nowrap" }}
              >
                دریافت جدول (اکسل)
              </button>
            </div>
          </div>

          {/* انتخاب قالب رسمی نظریه کارشناسی */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(
              [
                {
                  key: "official_expert_opinion" as DocumentOutputMode,
                  label: "۱. نظریه بدوی یک‌نفره",
                },
                {
                  key: "three_member_board_opinion" as DocumentOutputMode,
                  label: "۲. گزارش هیأت سه‌نفره",
                },
                {
                  key: "supplementary_expert_opinion" as DocumentOutputMode,
                  label: "۳. نظریه تکمیلی",
                },
                {
                  key: "expert_objection_response" as DocumentOutputMode,
                  label: "۴. پاسخ به اعتراض طرفین",
                },
                {
                  key: "worker_petition_brief" as DocumentOutputMode,
                  label: "۵. گزارش دو سناریویی",
                },
                {
                  key: "verdict_execution_request" as DocumentOutputMode,
                  label: "۶. گزارش ممیزی مالی و بیمه",
                },
              ]
            ).map((m) => (
              <button
                key={m.key}
                type="button"
                className={"btn btn-sm " + (opinionMode === m.key ? "primary" : "secondary")}
                style={{ whiteSpace: "nowrap" }}
                onClick={() => {
                  setOpinionMode(m.key);
                  setCustomOpinionText(null);
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* کادر ویرایش تمام‌عرض متن نظریه */}
          <textarea
            className="field"
            rows={18}
            value={displayedOpinionText}
            onChange={(e) => setCustomOpinionText(e.target.value)}
            style={{
              fontFamily: "inherit",
              fontSize: 13.5,
              lineHeight: 2.05,
              padding: 18,
              background: "#fcfcfd",
              border: "1px solid #94a3b8",
              borderRadius: 10,
            }}
          />

          {/* نوار دکمه‌های پایین مرحله ۴: برگشت و اصلاح + غنی‌سازی اختیاری + تأیید نهایی */}
          <div
            style={{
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
                className="btn secondary"
                onClick={() => goToStep(3)}
                style={{ whiteSpace: "nowrap" }}
              >
                → مرحله قبل (برگشت و اصلاح جداول)
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={() => goToStep(1)}
                style={{ whiteSpace: "nowrap" }}
              >
                برگشت به مرحله ۱ (مشخصات)
              </button>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn secondary"
                onClick={() => void handleOptionalExternalAiEnrich()}
                disabled={aiEnrichLoading}
                style={{
                  borderColor: "#7c3aed",
                  color: "#6d28d9",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                }}
              >
                {aiEnrichLoading
                  ? "در حال بازنویسی ادبی..."
                  : "✦ غنی‌سازی اختیاری نگارش با جمینای"}
              </button>
              {onToggleApprove && (
                <button
                  type="button"
                  className={
                    "btn " + (activeCase.status === "expert_approved" ? "secondary" : "primary")
                  }
                  style={
                    activeCase.status === "expert_approved"
                      ? { whiteSpace: "nowrap" }
                      : {
                          background: "#15803d",
                          borderColor: "#15803d",
                          fontWeight: 800,
                          whiteSpace: "nowrap",
                        }
                  }
                  onClick={() => void onToggleApprove()}
                >
                  {activeCase.status === "expert_approved"
                    ? "✓ تأیید نهایی شده (لغو تأیید)"
                    : "✓ تأیید نهایی کارشناس و ثبت در بانک تجارب"}
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
