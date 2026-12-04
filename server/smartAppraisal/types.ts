/**
 * قراردادهای تایپ و اسکیما برای ماژول «کارشناسی هوشمند» (Smart Appraisal Module)
 * معماری ۵لایه ترکیبی نمادین-عصبی (Hybrid Neuro-Symbolic Architecture)
 */

export type SmartAppraisalMode =
  | "comprehensive_case_analysis" // تحلیل جامع دوطرفه پرونده کارشناسی
  | "evidence_cross_examination"  // ارزیابی متوازن ادله خواهان و دفاعیات خوانده
  | "legal_qa_grounded"           // پرسش و پاسخ مستند به بانک قوانین زمان‌مند
  | "verdict_dissection"          // کالبدشکافی دادنامه و شناسایی ایرادات شکلی/ماهوی
  | "contract_audit"              // ممیزی قرارداد کار/پیمانکاری و مقایسه نسخه‌ها
  | "opinion_clause_drafting";    // نگارش بندهای استدلالی و پیش‌نویس نظریه کارشناسی

export type SmartAppraisalEnginePreference = "llm_gemini" | "deterministic_local";

export interface SmartAppraisalIdpAttachment {
  id: string;
  file_name: string;
  document_type: string;
  ocr_engine?: string;
  confidence?: number;
  normalized_text: string;
  extracted_fields?: Array<{
    key: string;
    label: string;
    value: string;
    confidence?: number;
  }>;
}

export interface SmartAppraisalAnalyzeRequest {
  mode: SmartAppraisalMode;
  prompt: string;
  second_text?: string;
  case_id?: string;
  reference_year?: number;
  strict_grounding?: boolean;
  engine_preference?: SmartAppraisalEnginePreference;
  idp_attachments?: SmartAppraisalIdpAttachment[];
}

export interface FactPackNumericAnchor {
  key: string;
  label: string;
  value_rial?: number;
  value_display: string;
  source: string;
}

export interface DeterministicFactPack {
  has_linked_case: boolean;
  case_id?: string;
  case_code?: string;
  case_title?: string;
  worker_name?: string;
  worker_job_title?: string;
  employer_name?: string;
  referring_authority?: string;
  referral_subject?: string;
  employment_period_label?: string;
  reference_years: number[];
  termination_type?: string;
  document_count: number;
  idp_attachment_count: number;
  numeric_anchors: FactPackNumericAnchor[];
  discrepancies: Array<{
    severity: "critical" | "warning" | "info";
    title: string;
    description: string;
    legal_impact: string;
  }>;
  job_classification_summary?: {
    entitled_group: number;
    paid_group: number;
    total_points: number;
    industry_label?: string;
  };
  accident_summary?: {
    accident_date: string;
    injury_outcome: string;
    proposed_shares: string[];
  };
  fact_pack_hash: string;
}

export interface RetrievedLegalCitation {
  id: string;
  code_or_number: string;
  title: string;
  issuing_authority: string;
  effective_from_year: number;
  effective_to_year: number | null;
  validity_status: string;
  relevance_score: number;
  key_articles_excerpt: string;
  temporal_match_note: string;
}

export interface RetrievedExperiencePrecedent {
  id: string;
  category: string;
  title: string;
  year_jalali: number;
  relevance_score: number;
  reasoning_excerpt: string;
  fault_or_result_summary: string;
  cited_regulations: string[];
  reusable_clause: string;
}

export interface GuardrailCheckReport {
  passed: boolean;
  numeric_consistency_status: "verified" | "warning_unmatched_numbers" | "not_applicable";
  unmatched_large_numbers: string[];
  citation_grounding_ratio: number; // 0..100
  verified_citations: string[];
  unverified_citations: string[];
  impartiality_check_passed: boolean;
  guardrail_notes: string[];
}

export interface SmartAppraisalStructuredAnalysis {
  analysis_id: string;
  created_at: string;
  mode: SmartAppraisalMode;
  engine_used: "gemini-4-hydrogen" | "deterministic_local";
  confidence_percent: number;
  executive_summary: string;
  claimant_evidence_assessment: string[];
  respondent_defense_assessment: string[];
  scenario_1_proven_conclusion: string;
  scenario_2_conditional_conclusion: string;
  actionable_recommendations: string[];
  legal_citations_used: string[];
  expert_review_flags: string[];
  draft_opinion_clause: string;
  formatted_full_text: string;
  fact_pack: DeterministicFactPack;
  retrieved_laws: RetrievedLegalCitation[];
  retrieved_experiences: RetrievedExperiencePrecedent[];
  guardrails: GuardrailCheckReport;
  audit_hash: string;
}

export interface SmartAppraisalFeedbackRequest {
  analysis_id: string;
  case_id?: string;
  mode: SmartAppraisalMode;
  category: string;
  title: string;
  edited_summary: string;
  edited_reasoning: string;
  cited_regulations: string[];
  reusable_clause_template: string;
  save_to_experience_kb: boolean;
}

export interface SmartAppraisalHistoryItem {
  analysis_id: string;
  created_at: string;
  actor_username: string;
  mode: SmartAppraisalMode;
  engine_used: "gemini-4-hydrogen" | "deterministic_local";
  case_code?: string;
  confidence_percent: number;
  guardrails_passed: boolean;
  prompt_preview: string;
  audit_hash: string;
}

export const SMART_APPRAISAL_MODE_LABELS: Record<SmartAppraisalMode, string> = {
  comprehensive_case_analysis: "تحلیل جامع دوطرفه پرونده کارشناسی",
  evidence_cross_examination: "ارزیابی متوازن ادله خواهان و دفاعیات خوانده",
  legal_qa_grounded: "پرسش و پاسخ مستند به بانک قوانین زمان‌مند",
  verdict_dissection: "کالبدشکافی دادنامه و شناسایی ایرادات شکلی و ماهوی",
  contract_audit: "ممیزی قرارداد کار و پیمانکاری (تطبیق قواعد آمره)",
  opinion_clause_drafting: "نگارش بندهای استدلالی و پیش‌نویس نظریه کارشناسی",
};
