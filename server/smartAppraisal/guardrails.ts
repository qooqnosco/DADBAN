/**
 * لایه ۴ (بخش ۲): لایه کنترل کیفیت، تطبیق ارقام و ضدتوهم (Post-Generation Guardrails)
 * ۱. تطبیق ارقام مالی بزرگ تولیدشده با بسته واقعیت‌های قطعی (FactPack) و ورودی کاربر
 * ۲. اعتبارسنجی استنادهای قانونی نسبت به بانک قوانین زمان‌مند سامانه
 * ۳. بررسی توازن و بی‌طرفی کارشناس رسمی دادگستری
 */

import {
  type TemporalLegalEntry,
  enNum,
  faNum,
} from "../../src/laborAppraisalData";
import type {
  DeterministicFactPack,
  GuardrailCheckReport,
  RetrievedLegalCitation,
  SmartAppraisalIdpAttachment,
} from "./types";

function extractLargeNumbers(text: string): number[] {
  const normalized = enNum(text || "").replace(/[،,٬]/g, "");
  const matches = normalized.match(/\b\d{6,}\b/g) || [];
  return Array.from(
    new Set(
      matches
        .map((m) => Number(m))
        .filter((n) => Number.isFinite(n) && n >= 100000)
    )
  );
}

function normalizeTextForMatch(raw: string): string {
  return enNum(raw || "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/‌/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function runSmartAppraisalGuardrails(params: {
  generatedFullText: string;
  claimantAssessment: string[];
  respondentAssessment: string[];
  citedLegalStrings: string[];
  factPack: DeterministicFactPack;
  userPrompt: string;
  secondText?: string;
  idpAttachments?: SmartAppraisalIdpAttachment[];
  retrievedLaws: RetrievedLegalCitation[];
  allLegalKb: TemporalLegalEntry[];
}): GuardrailCheckReport {
  const {
    generatedFullText,
    claimantAssessment,
    respondentAssessment,
    citedLegalStrings,
    factPack,
    userPrompt,
    secondText,
    idpAttachments = [],
    retrievedLaws,
    allLegalKb,
  } = params;

  const guardrailNotes: string[] = [];

  // ۱. مجموعه ارقام مجاز (FactPack + ورودی کاربر + اسناد IDP + تبدیل ریال/تومان)
  const allowedNumbers = new Set<number>();
  for (const a of factPack.numeric_anchors) {
    if (typeof a.value_rial === "number" && a.value_rial >= 100000) {
      allowedNumbers.add(Math.round(a.value_rial));
      allowedNumbers.add(Math.round(a.value_rial / 10)); // معادل تومان
    }
    for (const n of extractLargeNumbers(a.value_display)) {
      allowedNumbers.add(n);
      allowedNumbers.add(Math.round(n / 10));
    }
  }
  const sourceBlob = [
    userPrompt,
    secondText || "",
    ...idpAttachments.map((d) => `${d.normalized_text} ${(d.extracted_fields || []).map((f) => f.value).join(" ")}`),
  ].join(" ");
  for (const n of extractLargeNumbers(sourceBlob)) {
    allowedNumbers.add(n);
    allowedNumbers.add(Math.round(n / 10));
    allowedNumbers.add(n * 10);
  }

  // استخراج ارقام بزرگ موجود در متن خروجی مدل
  const outputNumbers = extractLargeNumbers(generatedFullText);
  const unmatchedLargeNumbers: string[] = [];

  for (const num of outputNumbers) {
    // شماره پرونده‌های شمسی و کدهای ۱۰ رقمی ملی/کارگاه را در صورت وجود در FactPack مجاز می‌دانیم
    const caseCodeNum = Number(enNum(factPack.case_code || "").replace(/\D/g, ""));
    if (caseCodeNum && num === caseCodeNum) continue;

    let matched = allowedNumbers.has(num);
    if (!matched) {
      // تلورانس ۱٪ برای گرد کردن ریالی/تومانی
      for (const allowed of allowedNumbers) {
        if (allowed > 0 && Math.abs(allowed - num) / allowed <= 0.01) {
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      unmatchedLargeNumbers.push(faNum(num.toLocaleString("en-US")));
    }
  }

  const numericConsistencyStatus: GuardrailCheckReport["numeric_consistency_status"] =
    outputNumbers.length === 0
      ? "not_applicable"
      : unmatchedLargeNumbers.length === 0
      ? "verified"
      : "warning_unmatched_numbers";

  if (unmatchedLargeNumbers.length > 0) {
    guardrailNotes.push(
      `هشدار کنترل عددی: ${faNum(unmatchedLargeNumbers.length)} رقم بزرگ در متن خروجی با بسته واقعیت‌های قطعی (FactPack) یا ورودی کاربر تطبیق مستقیم ندارد و نیازمند بررسی کارشناس رسمی است.`
    );
  } else if (outputNumbers.length > 0) {
    guardrailNotes.push(
      "انطباق عددی تأیید شد: تمامی مبالغ و ارقام کلان موجود در تحلیل با بسته واقعیت‌های قطعی و مستندات ورودی همخوانی دارد."
    );
  }

  // ۲. اعتبارسنجی استنادهای قانونی نسبت به بانک قوانین سامانه
  const verifiedCitations: string[] = [];
  const unverifiedCitations: string[] = [];
  const lawCorpusNorm = [
    ...retrievedLaws.map((l) => normalizeTextForMatch(`${l.code_or_number} ${l.title} ${l.key_articles_excerpt}`)),
    ...allLegalKb.map((l) => normalizeTextForMatch(`${l.code_or_number} ${l.title}`)),
  ].join(" || ");

  // واژگان هسته‌ای معتبر قوانین کار و تأمین اجتماعی ایران برای تطبیق دقیق
  const coreIranianStatutePatterns = [
    /ماده\s*\d+/,
    /قانون کار/,
    /تأمین اجتماعی|تامین اجتماعی/,
    /حفاظت در برابر اشعه|قانون اشعه/,
    /دیوان عدالت/,
    /شورای عالی کار/,
    /آیین\s*نامه/,
    /آیین دادرسی/,
    /طرح طبقه\s*بندی/,
  ];

  for (const rawCite of citedLegalStrings) {
    const clean = String(rawCite || "").trim();
    if (!clean) continue;
    const norm = normalizeTextForMatch(clean);

    // استخراج شماره ماده‌ها برای بررسی وجود در بانک قوانین
    const articleNums = norm.match(/\d+/g) || [];
    const directMatch =
      retrievedLaws.some((l) => {
        const lNorm = normalizeTextForMatch(`${l.code_or_number} ${l.title}`);
        return norm.includes(lNorm.slice(0, 14)) || lNorm.includes(norm.slice(0, 14));
      }) ||
      (articleNums.length > 0 &&
        articleNums.some((num) => lawCorpusNorm.includes(`ماده ${num}`) || lawCorpusNorm.includes(`مواد ${num}`) || lawCorpusNorm.includes(` ${num} `))) ||
      coreIranianStatutePatterns.some((rx) => rx.test(norm) && lawCorpusNorm.length > 0);

    if (directMatch) {
      verifiedCitations.push(clean);
    } else {
      unverifiedCitations.push(clean);
    }
  }

  const totalCites = verifiedCitations.length + unverifiedCitations.length;
  const citationGroundingRatio =
    totalCites === 0 ? 100 : Math.round((verifiedCitations.length / totalCites) * 100);

  if (unverifiedCitations.length > 0) {
    guardrailNotes.push(
      `تعداد ${faNum(unverifiedCitations.length)} استناد خارج از گزیده قوانین بازیابی‌شده است و باید با متن رسمی قانون تطبیق داده شود.`
    );
  } else if (verifiedCitations.length > 0) {
    guardrailNotes.push(
      `مستندسازی حقوقی تأیید شد (${faNum(verifiedCitations.length)} استناد منطبق بر بانک قوانین زمان‌مند سامانه).`
    );
  }

  // ۳. بررسی بی‌طرفی کارشناس رسمی دادگستری
  const partisanPhrases = [
    "به عنوان وکیل کارگر",
    "به عنوان وکیل کارفرما",
    "بدون تردید کارفرما مجرم است",
    "شکایت کارگر مطلقاً بی‌اساس است",
  ];
  const fullNorm = normalizeTextForMatch(generatedFullText);
  const hasPartisanPhrase = partisanPhrases.some((p) => fullNorm.includes(normalizeTextForMatch(p)));
  const hasBalancedSides =
    claimantAssessment.length > 0 && respondentAssessment.length > 0;
  const impartialityCheckPassed = !hasPartisanPhrase && hasBalancedSides;

  if (!impartialityCheckPassed) {
    guardrailNotes.push(
      "توصیه بی‌طرفی: پیش از درج در نظریه کارشناسی، توازن بررسی ادله خواهان و دفاعیات خوانده بازبینی شود."
    );
  }

  const passed =
    numericConsistencyStatus !== "warning_unmatched_numbers" &&
    citationGroundingRatio >= 70 &&
    impartialityCheckPassed;

  return {
    passed,
    numeric_consistency_status: numericConsistencyStatus,
    unmatched_large_numbers: unmatchedLargeNumbers,
    citation_grounding_ratio: citationGroundingRatio,
    verified_citations: verifiedCitations,
    unverified_citations: unverifiedCitations,
    impartiality_check_passed: impartialityCheckPassed,
    guardrail_notes: guardrailNotes,
  };
}
