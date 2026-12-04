/**
 * لایه ۳: بازیابی دانش حقوقی زمان‌مند و بانک تجارب (Temporal Legal & Experience RAG)
 * - فیلتر زمانی قوانین و بخشنامه‌ها بر اساس سال‌های وقوع رابطه کار یا حادثه
 * - رتبه‌بندی ترکیبی بر اساس تطابق واژگان تخصصی روابط کار ایران و برچسب‌های قانونی
 */

import {
  type AnonymizedExperienceEntry,
  type TemporalLegalEntry,
  enNum,
  faNum,
} from "../../src/laborAppraisalData";
import type {
  RetrievedExperiencePrecedent,
  RetrievedLegalCitation,
} from "./types";

function normalizePersianForSearch(raw: string): string {
  return enNum(raw || "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/‌/g, " ")
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const DOMAIN_STOPWORDS = new Set([
  "در",
  "به",
  "از",
  "با",
  "که",
  "این",
  "آن",
  "برای",
  "است",
  "شد",
  "شده",
  "می",
  "شود",
  "را",
  "های",
  "یا",
  "تا",
  "بر",
  "یک",
  "هر",
  "عدم",
  "مورد",
  "خصوص",
  "نسبت",
  "توسط",
  "شرکت",
  "پرونده",
]);

function tokenizePersianQuery(text: string): string[] {
  const norm = normalizePersianForSearch(text);
  return Array.from(
    new Set(
      norm
        .split(" ")
        .filter((w) => w.length >= 2 && !DOMAIN_STOPWORDS.has(w))
    )
  );
}

// واژگان کلیدی وزن‌دار در حوزه حقوق کار و تأمین اجتماعی ایران
const DOMAIN_BOOST_KEYWORDS: Array<{ term: string; boost: number }> = [
  { term: "اشعه", boost: 6 },
  { term: "پرتو", boost: 6 },
  { term: "طبقه بندی", boost: 6 },
  { term: "گروه شغلی", boost: 5 },
  { term: "سخت و زیان آور", boost: 6 },
  { term: "تسویه حساب", boost: 5 },
  { term: "سفیدامضا", boost: 5 },
  { term: "حادثه", boost: 6 },
  { term: "تقصیر", boost: 5 },
  { term: "ایمنی", boost: 5 },
  { term: "حفاظت فنی", boost: 5 },
  { term: "سقوط", boost: 5 },
  { term: "بیمه", boost: 4 },
  { term: "ماده 148", boost: 5 },
  { term: "ماده 13", boost: 5 },
  { term: "پیمانکار", boost: 5 },
  { term: "تضامنی", boost: 5 },
  { term: "اضافه کاری", boost: 4 },
  { term: "سنوات", boost: 4 },
  { term: "مرخصی", boost: 4 },
  { term: "اخراج", boost: 5 },
  { term: "ترک کار", boost: 5 },
  { term: "دیوان عدالت", boost: 4 },
  { term: "دادنامه", boost: 4 },
];

export function retrieveTemporalLegalAndExperienceContext(params: {
  queryText: string;
  referenceYears: number[];
  legalKb: TemporalLegalEntry[];
  experienceKb: AnonymizedExperienceEntry[];
  maxLaws?: number;
  maxExperiences?: number;
}): {
  retrieved_laws: RetrievedLegalCitation[];
  retrieved_experiences: RetrievedExperiencePrecedent[];
} {
  const {
    queryText,
    referenceYears,
    legalKb,
    experienceKb,
    maxLaws = 8,
    maxExperiences = 5,
  } = params;

  const normQuery = normalizePersianForSearch(queryText);
  const queryTokens = tokenizePersianQuery(queryText);
  const minYear = referenceYears.length > 0 ? Math.min(...referenceYears) : 1400;
  const maxYear = referenceYears.length > 0 ? Math.max(...referenceYears) : 1405;

  // ۱. بازیابی زمان‌مند قوانین و بخشنامه‌ها
  const scoredLaws = legalKb.map((entry) => {
    const effectiveFrom = entry.effective_from_year || 1369;
    const effectiveTo = entry.effective_to_year ?? 1499;

    // بررسی اعتبار زمانی قانون در بازه سال‌های پرونده
    const overlapsCasePeriod = effectiveFrom <= maxYear && effectiveTo >= minYear;
    const isRepealedBeforeCase =
      entry.validity_status === "repealed" && effectiveTo < minYear;

    const haystack = normalizePersianForSearch(
      `${entry.code_or_number} ${entry.title} ${entry.key_articles_text} ${entry.expert_usage_guide} ${(entry.tags || []).join(" ")} ${entry.covered_group || ""}`
    );

    let score = overlapsCasePeriod ? 8 : 1;
    if (isRepealedBeforeCase) {
      score -= 10;
    }
    if (entry.validity_status === "valid") {
      score += 2;
    }

    for (const token of queryTokens) {
      if (haystack.includes(token)) {
        score += 2;
      }
    }

    for (const kw of DOMAIN_BOOST_KEYWORDS) {
      if (normQuery.includes(kw.term) && haystack.includes(kw.term)) {
        score += kw.boost;
      }
    }

    const temporalMatchNote = overlapsCasePeriod
      ? `معتبر در بازه پرونده (${faNum(minYear)} تا ${faNum(maxYear)})`
      : isRepealedBeforeCase
      ? `منسوخ پیش از بازه پرونده (تا سال ${faNum(effectiveTo)})`
      : `خارج از بازه اصلی (اجرا از ${faNum(effectiveFrom)})`;

    return {
      entry,
      score,
      overlapsCasePeriod,
      isRepealedBeforeCase,
      temporalMatchNote,
    };
  });

  const retrieved_laws: RetrievedLegalCitation[] = scoredLaws
    .filter((item) => !item.isRepealedBeforeCase)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxLaws)
    .map(({ entry, score, temporalMatchNote }) => ({
      id: entry.id,
      code_or_number: entry.code_or_number,
      title: entry.title,
      issuing_authority: entry.issuing_authority,
      effective_from_year: entry.effective_from_year,
      effective_to_year: entry.effective_to_year,
      validity_status: entry.validity_status,
      relevance_score: Math.min(99, Math.max(40, Math.round(50 + score * 1.4))),
      key_articles_excerpt: entry.key_articles_text.slice(0, 420),
      temporal_match_note: temporalMatchNote,
    }));

  // ۲. بازیابی سوابق مشابه از بانک تجارب بی‌نام‌شده
  const eligibleExperiences = experienceKb.filter((e) => e.use_in_ai_training !== false);
  const scoredExperiences = eligibleExperiences.map((exp) => {
    const haystack = normalizePersianForSearch(
      `${exp.category} ${exp.title} ${exp.summary_facts_anonymized} ${exp.causation_and_legal_reasoning} ${(exp.cited_regulations || []).join(" ")}`
    );

    let score = exp.is_manual_training ? 6 : 2;
    for (const token of queryTokens) {
      if (haystack.includes(token)) {
        score += 2.5;
      }
    }
    for (const kw of DOMAIN_BOOST_KEYWORDS) {
      if (normQuery.includes(kw.term) && haystack.includes(kw.term)) {
        score += kw.boost;
      }
    }

    return { exp, score };
  });

  const retrieved_experiences: RetrievedExperiencePrecedent[] = scoredExperiences
    .sort((a, b) => b.score - a.score)
    .slice(0, maxExperiences)
    .map(({ exp, score }) => ({
      id: exp.id,
      category: exp.category,
      title: exp.title,
      year_jalali: exp.year_jalali,
      relevance_score: Math.min(99, Math.max(45, Math.round(50 + score * 1.3))),
      reasoning_excerpt: exp.causation_and_legal_reasoning.slice(0, 380),
      fault_or_result_summary: exp.fault_distribution_summary,
      cited_regulations: exp.cited_regulations || [],
      reusable_clause: exp.reusable_clause_template,
    }));

  return {
    retrieved_laws,
    retrieved_experiences,
  };
}
