/**
 * لایه ۲: موتور ساخت بسته واقعیت‌های قطعی (Deterministic Fact Pack Builder)
 * پیش از فراخوانی مدل زبانی، محاسبات ریالی، تعارض‌های مستندات، طرح طبقه‌بندی مشاغل
 * و ماتریس حادثه از موتورهای قطعی سامانه استخراج شده و به عنوان منبع حقیقت قفل می‌شود.
 */

import crypto from "crypto";
import {
  type LaborAppraisalCase,
  type StatutoryWageYearRow,
  detectCaseDiscrepancies,
  enNum,
  faNum,
  runDeterministicLaborCalculations,
} from "../../src/laborAppraisalData";
import type {
  DeterministicFactPack,
  FactPackNumericAnchor,
  SmartAppraisalIdpAttachment,
} from "./types";

function extractYearsFromText(text: string): number[] {
  const normalized = enNum(text || "");
  const matches = normalized.match(/\b(13[6-9]\d|140[0-9])\b/g) || [];
  const unique = Array.from(new Set(matches.map((m) => Number(m)).filter((y) => y >= 1366 && y <= 1410)));
  return unique.sort((a, b) => a - b);
}

function formatRial(amount: number): string {
  const safe = Math.round(Number(amount) || 0);
  return `${faNum(safe.toLocaleString("en-US"))} ریال`;
}

export function buildDeterministicFactPack(params: {
  linkedCase?: LaborAppraisalCase | null;
  wageTables: StatutoryWageYearRow[];
  promptText: string;
  secondText?: string;
  referenceYear?: number;
  idpAttachments?: SmartAppraisalIdpAttachment[];
}): DeterministicFactPack {
  const { linkedCase, wageTables, promptText, secondText, referenceYear, idpAttachments = [] } = params;

  const anchors: FactPackNumericAnchor[] = [];
  const discrepanciesOut: DeterministicFactPack["discrepancies"] = [];
  const yearsSet = new Set<number>();

  if (referenceYear && referenceYear >= 1366 && referenceYear <= 1410) {
    yearsSet.add(referenceYear);
  }
  for (const y of extractYearsFromText(`${promptText} ${secondText || ""}`)) {
    yearsSet.add(y);
  }
  for (const att of idpAttachments) {
    for (const y of extractYearsFromText(att.normalized_text)) {
      yearsSet.add(y);
    }
    if (att.extracted_fields) {
      for (const f of att.extracted_fields) {
        const numericVal = Number(enNum(f.value).replace(/[^\d]/g, ""));
        if (numericVal >= 100000) {
          anchors.push({
            key: `idp_${att.id}_${f.key}`,
            label: `${f.label} (از سند ${att.file_name})`,
            value_rial: numericVal,
            value_display: faNum(f.value),
            source: `پایپ‌لاین IDP (${att.ocr_engine || "OCR فارسی"})`,
          });
        }
      }
    }
  }

  let jobSummary: DeterministicFactPack["job_classification_summary"];
  let accidentSummary: DeterministicFactPack["accident_summary"];

  if (linkedCase) {
    for (const p of linkedCase.claim_periods || []) {
      if (p.year >= 1366 && p.year <= 1410) {
        yearsSet.add(p.year);
      }
    }
    for (const y of extractYearsFromText(`${linkedCase.claimed_start_date} ${linkedCase.claimed_end_date} ${linkedCase.referral_date}`)) {
      yearsSet.add(y);
    }

    const calc = runDeterministicLaborCalculations(linkedCase, wageTables);
    const discs = detectCaseDiscrepancies(linkedCase, wageTables);

    anchors.push(
      {
        key: "scenario1_documented_net_rial",
        label: "خالص مطالبات قطعی شق اول (مستندات محرز پس از تهاتر)",
        value_rial: calc.totals.total_scenario1_documented_net_rial,
        value_display: formatRial(calc.totals.total_scenario1_documented_net_rial),
        source: "موتور محاسبات قطعی کارداد",
      },
      {
        key: "scenario2_conditional_net_rial",
        label: "خالص مطالبات شق دوم (مشروط به احراز مرجع رسیدگی)",
        value_rial: calc.totals.total_scenario2_conditional_net_rial,
        value_display: formatRial(calc.totals.total_scenario2_conditional_net_rial),
        source: "موتور محاسبات قطعی کارداد",
      },
      {
        key: "employer_overpayment_offset_rial",
        label: "جمع اضافه‌پرداخت‌ها و مساعده‌های تهاترشده به نفع کارفرما",
        value_rial: calc.totals.total_employer_overpayment_offset_rial,
        value_display: formatRial(calc.totals.total_employer_overpayment_offset_rial),
        source: "موتور محاسبات قطعی کارداد",
      },
      {
        key: "grand_total_worker_claim_rial",
        label: "جمع کل مطالبات محاسبه‌شده کارگر",
        value_rial: calc.totals.grand_total_worker_claim_rial,
        value_display: formatRial(calc.totals.grand_total_worker_claim_rial),
        source: "موتور محاسبات قطعی کارداد",
      },
      {
        key: "base_and_benefits_diff_rial",
        label: "مابه‌التفاوت مزد پایه، پایه سنوات، مسکن، بن و عائله‌مندی",
        value_rial: calc.totals.total_base_and_benefits_diff_rial,
        value_display: formatRial(calc.totals.total_base_and_benefits_diff_rial),
        source: "موتور محاسبات قطعی کارداد",
      },
      {
        key: "overtime_and_shifts_rial",
        label: "جمع اضافه‌کاری، شب‌کاری و نوبت‌کاری",
        value_rial: calc.totals.total_overtime_and_shifts_rial,
        value_display: formatRial(calc.totals.total_overtime_and_shifts_rial),
        source: "موتور محاسبات قطعی کارداد",
      },
      {
        key: "radiation_claim_rial",
        label: "جمع مطالبات فوق‌العاده کار با اشعه و مرخصی پرتوکاری",
        value_rial: calc.totals.total_radiation_claim_rial,
        value_display: formatRial(calc.totals.total_radiation_claim_rial),
        source: "موتور محاسبات قطعی کارداد",
      },
      {
        key: "severance_and_eidi_rial",
        label: "جمع مابه‌التفاوت عیدی، حق سنوات و بازخرید مرخصی",
        value_rial:
          calc.totals.total_eidi_diff_rial +
          calc.totals.total_severance_diff_rial +
          calc.totals.total_leave_payout_rial,
        value_display: formatRial(
          calc.totals.total_eidi_diff_rial +
            calc.totals.total_severance_diff_rial +
            calc.totals.total_leave_payout_rial
        ),
        source: "موتور محاسبات قطعی کارداد",
      },
      {
        key: "insurance_obligation_rial",
        label: "تکلیف حق بیمه تأمین اجتماعی (ماده ۱۴۸) و ۴٪ سخت و زیان‌آور",
        value_rial: calc.totals.grand_total_insurance_obligation_rial,
        value_display: formatRial(calc.totals.grand_total_insurance_obligation_rial),
        source: "موتور محاسبات قطعی کارداد",
      },
      {
        key: "missing_insurance_days",
        label: "مجموع روزهای کسری سابقه بیمه تأمین اجتماعی",
        value_display: `${faNum(calc.totals.total_missing_insurance_days)} روز`,
        source: "موتور محاسبات قطعی کارداد",
      }
    );

    for (const d of discs) {
      discrepanciesOut.push({
        severity: d.severity,
        title: d.title,
        description: d.description,
        legal_impact: d.legal_impact,
      });
    }

    if (linkedCase.job_classification_data) {
      const jc = linkedCase.job_classification_data as any;
      jobSummary = {
        entitled_group: Number(jc.entitled_job_group || 0),
        paid_group: Number(jc.paid_job_group || jc.contract_job_group || 0),
        total_points: Number(jc.total_evaluation_points || 0),
        industry_label: jc.industry_sector_label || jc.industry_sector,
      };
    }

    if (linkedCase.accident_data) {
      const acc = linkedCase.accident_data;
      accidentSummary = {
        accident_date: acc.accident_date,
        injury_outcome: acc.injury_outcome,
        proposed_shares: (acc.factors || [])
          .filter((f) => f.suggested_share_percent > 0)
          .map((f) => `${f.attributed_party}: ${faNum(f.suggested_share_percent)}٪ (${f.factor_title})`),
      };
    }
  } else {
    // اگر پرونده متصل نباشد، حداقل مزد سال مرجع را از جداول شورای عالی کار به عنوان لنگر عددی قرار می‌دهیم
    const targetYear = Array.from(yearsSet).pop() || 1404;
    const wageRow = wageTables.find((w) => w.year === targetYear) || wageTables[wageTables.length - 1];
    if (wageRow) {
      anchors.push(
        {
          key: `statutory_daily_wage_${wageRow.year}`,
          label: `حداقل مزد روزانه مصوب سال ${faNum(wageRow.year)}`,
          value_rial: wageRow.daily_min_wage_rial,
          value_display: formatRial(wageRow.daily_min_wage_rial),
          source: wageRow.decree_reference,
        },
        {
          key: `statutory_monthly_wage_${wageRow.year}`,
          label: `حداقل مزد ماهانه ۳۰ روزه سال ${faNum(wageRow.year)}`,
          value_rial: wageRow.monthly_min_wage_30_rial,
          value_display: formatRial(wageRow.monthly_min_wage_30_rial),
          source: wageRow.decree_reference,
        },
        {
          key: `statutory_housing_${wageRow.year}`,
          label: `حق مسکن ماهانه سال ${faNum(wageRow.year)}`,
          value_rial: wageRow.monthly_housing_rial,
          value_display: formatRial(wageRow.monthly_housing_rial),
          source: wageRow.decree_reference,
        },
        {
          key: `statutory_grocery_${wageRow.year}`,
          label: `بن خواربار ماهانه سال ${faNum(wageRow.year)}`,
          value_rial: wageRow.monthly_grocery_rial,
          value_display: formatRial(wageRow.monthly_grocery_rial),
          source: wageRow.decree_reference,
        }
      );
    }
  }

  const referenceYears = Array.from(yearsSet).sort((a, b) => a - b);
  if (referenceYears.length === 0) {
    referenceYears.push(1404);
  }

  const factPackBase = {
    has_linked_case: Boolean(linkedCase),
    case_id: linkedCase?.id,
    case_code: linkedCase?.case_code,
    case_title: linkedCase?.title,
    worker_name: linkedCase?.worker_name,
    worker_job_title: linkedCase?.worker_job_title,
    employer_name: linkedCase?.employer_name,
    referring_authority: linkedCase?.referring_authority,
    referral_subject: linkedCase?.referral_subject,
    employment_period_label: linkedCase
      ? `${faNum(linkedCase.claimed_start_date)} تا ${faNum(linkedCase.claimed_end_date)}`
      : undefined,
    reference_years: referenceYears,
    termination_type: linkedCase?.termination_type,
    document_count: linkedCase?.documents?.length || 0,
    idp_attachment_count: idpAttachments.length,
    numeric_anchors: anchors,
    discrepancies: discrepanciesOut,
    job_classification_summary: jobSummary,
    accident_summary: accidentSummary,
  };

  const fact_pack_hash = crypto
    .createHash("sha256")
    .update(JSON.stringify(factPackBase))
    .digest("hex")
    .slice(0, 16);

  return {
    ...factPackBase,
    fact_pack_hash,
  };
}
