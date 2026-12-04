/**
 * لایه ۴ (بخش ۱): سازنده پرامپت ساختاریافته کارشناسی رسمی دادگستری (Prompt Composer)
 * تزریق اصل بی‌طرفی کارشناس، بسته واقعیت‌های قطعی (FactPack)، اسناد IDP و دانش حقوقی زمان‌مند.
 */

import { faNum } from "../../src/laborAppraisalData";
import {
  type DeterministicFactPack,
  type RetrievedExperiencePrecedent,
  type RetrievedLegalCitation,
  type SmartAppraisalIdpAttachment,
  type SmartAppraisalMode,
  SMART_APPRAISAL_MODE_LABELS,
} from "./types";

const MODE_SPECIFIC_DIRECTIVES: Record<SmartAppraisalMode, string> = {
  comprehensive_case_analysis:
    "تحلیل جامع، بی‌طرفانه و دوطرفه پرونده کارشناسی با تفکیک دقیق ادله مثبته خواهان (کارگر) و دفاعیات و پرداختی‌های مستند خوانده (کارفرما)، ارزیابی تعارض‌های اسناد و جمع‌بندی در قالب شق اول (مستندات قطعی) و شق دوم (مشروط به احراز مرجع رسیدگی).",
  evidence_cross_examination:
    "ارزیابی تطبیقی و ممیزی متقابل ادله طرفین (قاعده البینه علی المدعی): تفکیک مدارک دارای اعتبار اثباتی (فیش حقوقی، پرینت بانکی، لیست بیمه، دزیمتری، گزارش بازرس کار) از ادعاهای فاقد دلیل کافی، و بررسی اعتبار حقوقی تسویه‌حساب‌ها یا اقرارنامه‌ها.",
  legal_qa_grounded:
    "پاسخ مستدل، گام‌به‌گام و منطبق بر قوانین موضوعه ایران به پرسش حقوقی و کارشناسی روابط کار، تأمین اجتماعی، طرح طبقه‌بندی مشاغل یا حوادث کار با استناد دقیق به مواد معتبر در سال وقوع رابطه کار و تشریح رویه مراجع حل اختلاف و دیوان عدالت اداری.",
  verdict_dissection:
    "کالبدشکافی فنی و حقوقی دادنامه هیأت تشخیص، هیأت حل اختلاف، دیوان عدالت یا دادگاه: استخراج موضوع دعوا، منطوق رأی، استدلال مرجع صادرکننده، مواد استنادی، و شناسایی بی‌طرفانه نقاط قوت یا ایرادات شکلی و ماهوی قابل بررسی.",
  contract_audit:
    "ممیزی بندبه‌بند قرارداد کار یا قرارداد پیمانکاری (و مقایسه دو نسخه در صورت ارسال نسخه دوم): تشخیص شروط باطل و مغایر با قواعد آمره قانون کار (مواد ۷، ۸، ۱۳، ۲۴، ۳۴، ۴۸، ۴۹ و ۱۴۸)، بررسی تعادل حقوق و تعهدات طرفین و ارائه متن اصلاحی قانونی.",
  opinion_clause_drafting:
    "نگارش بندهای استدلالی متقن، رسمی و آماده درج در نظریه کارشناس رسمی دادگستری با ادبیات قضایی بی‌طرفانه، ذکر دقیق مبنای قانونی هر ردیف و تفکیک شفاف شق اول مستند از شق دوم مشروط بدون کوچک‌ترین تغییر در ارقام محاسبه‌شده.",
};

export function composeSmartAppraisalPrompts(params: {
  mode: SmartAppraisalMode;
  userPrompt: string;
  secondText?: string;
  strictGrounding: boolean;
  factPack: DeterministicFactPack;
  retrievedLaws: RetrievedLegalCitation[];
  retrievedExperiences: RetrievedExperiencePrecedent[];
  idpAttachments?: SmartAppraisalIdpAttachment[];
}): {
  systemInstruction: string;
  userContent: string;
} {
  const {
    mode,
    userPrompt,
    secondText,
    strictGrounding,
    factPack,
    retrievedLaws,
    retrievedExperiences,
    idpAttachments = [],
  } = params;

  const systemInstruction = [
    "شما هسته استدلال حقوقی و کارشناسی سامانه «کارداد» و دستیار ارشد کارشناس رسمی بی‌طرف دادگستری در رشته روابط کار، تأمین اجتماعی، طرح طبقه‌بندی مشاغل، حفاظت فنی، حوادث ناشی از کار و قانون حفاظت در برابر اشعه در جمهوری اسلامی ایران هستید.",
    "زبان خروجی منحصراً فارسی رسمی و قضایی ایران است. هیچ‌گونه ارجاع بین‌المللی یا ترجمه خارجی تولید نکنید.",
    "",
    "قواعد غیرقابل تخطی معماری ترکیبی نمادین-عصبی (Hybrid Neuro-Symbolic):",
    "۱. اصل بی‌طرفی کامل کارشناس رسمی دادگستری (مواد ۲۵۷ تا ۲۶۹ قانون آیین دادرسی مدنی و قاعده البینه علی المدعی): شما نه وکیل کارگر هستید و نه وکیل کارفرما. ادله مستند هر دو طرف را با توازن و انصاف بررسی کنید و اضافه‌پرداخت‌ها، مساعده‌ها و دفاعیات مستند کارفرما را در کنار حقوق قانونی کارگر لحاظ نمایید.",
    "۲. قفل ارقام قطعی (Zero Numeric Mutation): ارقام و محاسبات ارائه‌شده در بخش «بسته واقعیت‌های قطعی (FactPack)» حاصل موتور محاسباتی دقیق سامانه هستند. مطلقاً هیچ مبلغ ریالی، تعداد روز، گروه شغلی یا درصد تقصیری را تغییر ندهید، جعل نکنید و خودسرانه عدد مالی جدید محاسبه نکنید.",
    strictGrounding
      ? "۳. استناد سخت‌گیرانه (Strict Grounding): صرفاً به قوانین، بخشنامه‌ها و آرای دیوان عدالت اداری مندرج در بخش «بانک قوانین زمان‌مند بازیابی‌شده» استناد کنید و از جعل شماره ماده یا شماره دادنامه جدید اکیداً خودداری نمایید."
      : "۳. استناد دقیق قانونی: اولویت استناد با قوانین و بخشنامه‌های بخش «بانک قوانین زمان‌مند بازیابی‌شده» است و تنها به قوانین معتبر و موضوعه ایران استناد کنید.",
    "۴. تفکیک دو سناریویی کارشناسی: همواره بین «شق اول (مستندات قطعی و محرز)» و «شق دوم (ادعاها یا دفاعیات منوط به احراز قضایی مرجع رسیدگی)» تفکیک صریح قائل شوید.",
    "۵. پرچم‌های بازبینی کارشناس: هر ابهام، کسری مدرک یا نکته نیازمند تطبیق با اصل پرونده را صریحاً در فهرست موارد نیازمند بررسی کارشناس رسمی ذکر کنید.",
  ].join("\n");

  const factPackLines: string[] = [];
  if (factPack.has_linked_case) {
    factPackLines.push(
      `• کلاسه پرونده: ${faNum(factPack.case_code || "—")} | عنوان: ${factPack.case_title || "—"}`,
      `• خواهان (کارگر): ${factPack.worker_name || "—"} (شغل: ${factPack.worker_job_title || "—"})`,
      `• خوانده (کارفرما): ${factPack.employer_name || "—"}`,
      `• مرجع رسیدگی: ${factPack.referring_authority || "—"}`,
      `• موضوع قرار کارشناسی: ${factPack.referral_subject || "—"}`,
      `• بازه اشتغال ادعایی: ${factPack.employment_period_label || "—"} | سال‌های مرجع: ${factPack.reference_years.map((y) => faNum(y)).join("، ")}`
    );
  } else {
    factPackLines.push(
      `• حالت اجرا: تحلیل مستقیم بدون اتصال به پرونده ثبت‌شده | سال‌های مرجع: ${factPack.reference_years.map((y) => faNum(y)).join("، ")}`
    );
  }

  if (factPack.numeric_anchors.length > 0) {
    factPackLines.push("• لنگرهای عددی قطعی (غیرقابل تغییر):");
    for (const a of factPack.numeric_anchors) {
      factPackLines.push(`  - ${a.label}: ${a.value_display} [منبع: ${a.source}]`);
    }
  }

  if (factPack.job_classification_summary) {
    const jc = factPack.job_classification_summary;
    factPackLines.push(
      `• طرح طبقه‌بندی مشاغل: گروه استحقاقی ${faNum(jc.entitled_group)} در برابر گروه پرداختی ${faNum(jc.paid_group)} (امتیاز ارزیابی: ${faNum(jc.total_points)}${jc.industry_label ? ` | صنعت: ${jc.industry_label}` : ""})`
    );
  }

  if (factPack.accident_summary) {
    const acc = factPack.accident_summary;
    factPackLines.push(
      `• خلاصه حادثه کار: تاریخ ${faNum(acc.accident_date)} | پیامد: ${acc.injury_outcome} | سهم‌های پیشنهادی موتور سببیت: ${acc.proposed_shares.join(" | ") || "ثبت نشده"}`
    );
  }

  if (factPack.discrepancies.length > 0) {
    factPackLines.push("• تعارض‌ها و مغایرت‌های کشف‌شده توسط موتور ممیزی اسناد:");
    for (const d of factPack.discrepancies.slice(0, 8)) {
      factPackLines.push(`  - [${d.severity}] ${d.title}: ${d.description} (اثر حقوقی: ${d.legal_impact})`);
    }
  }

  const idpBlock =
    idpAttachments.length > 0
      ? "\n\n=== اسناد استخراج‌شده توسط پایپ‌لاین IDP (OCR فارسی آفلاین / PDF دیجیتال) ===\n" +
        idpAttachments
          .map((att, idx) => {
            const fieldsStr = (att.extracted_fields || [])
              .map((f) => `${f.label}: ${f.value}`)
              .join(" | ");
            return (
              `[سند IDP شماره ${faNum(idx + 1)} | فایل: ${att.file_name} | نوع: ${att.document_type}]\n` +
              (fieldsStr ? `فیلدهای ساختاری: ${fieldsStr}\n` : "") +
              `متن یکسان‌سازی‌شده: ${att.normalized_text.slice(0, 1200)}`
            );
          })
          .join("\n\n")
      : "";

  const lawsBlock =
    retrievedLaws.length > 0
      ? "\n\n=== بانک قوانین، بخشنامه‌ها و آرای دیوان زمان‌مند بازیابی‌شده ===\n" +
        retrievedLaws
          .map(
            (l, i) =>
              `[قانون ${faNum(i + 1)} | ${l.code_or_number} | ${l.temporal_match_note}]\n` +
              `عنوان: ${l.title} (مرجع: ${l.issuing_authority})\n` +
              `متن کلیدی: ${l.key_articles_excerpt}`
          )
          .join("\n\n")
      : "";

  const expBlock =
    retrievedExperiences.length > 0
      ? "\n\n=== سوابق مشابه از بانک تجارب بی‌نام‌شده کارشناس رسمی (صرفاً جهت الگوبرداری استدلالی، بدون انتقال ارقام) ===\n" +
        retrievedExperiences
          .map(
            (e, i) =>
              `[سابقه ${faNum(i + 1)} | ${e.category} | سال ${faNum(e.year_jalali)}]\n` +
              `عنوان: ${e.title}\n` +
              `استدلال: ${e.reasoning_excerpt}\n` +
              `نتیجه: ${e.fault_or_result_summary}\n` +
              `مستندات: ${e.cited_regulations.join("، ")}`
          )
          .join("\n\n")
      : "";

  const userContent = [
    `نوع ماموریت کارشناسی: ${SMART_APPRAISAL_MODE_LABELS[mode]}`,
    `دستورالعمل تخصصی این حالت: ${MODE_SPECIFIC_DIRECTIVES[mode]}`,
    "",
    "=== ورودی و پرسش اصلی کاربر ===",
    userPrompt,
    secondText ? `\n=== متن دوم / نسخه دوم جهت مقایسه یا پیوست ===\n${secondText}` : "",
    "",
    "=== بسته واقعیت‌های قطعی سامانه (FactPack — منبع حقیقت غیرقابل تغییر) ===",
    factPackLines.join("\n"),
    idpBlock,
    lawsBlock,
    expBlock,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    systemInstruction,
    userContent,
  };
}
