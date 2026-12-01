import express, { Request, Response } from "express";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import crypto from "crypto";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import {
  INITIAL_EXPERIENCE_KB,
  INITIAL_LABOR_APPRAISAL_CASES,
  INITIAL_LEGAL_KNOWLEDGE_BASE,
  INITIAL_STATUTORY_WAGE_TABLES,
  type AnonymizedExperienceEntry,
  type LaborAppraisalCase,
  type StatutoryWageYearRow,
  type TemporalLegalEntry,
  unmaskPiiFromExternalAi,
} from "./src/laborAppraisalData";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

type UserRecord = {
  id: number;
  username: string;
  password: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
  is_active: boolean;
  role: string;
  role_label: string;
  must_change_password: boolean;
  phone_number?: string;
  department?: string;
  national_id?: string;
  created_at?: string;
  theme_preset?: string;
};

let orgThemeConfig: {
  defaultThemeId: string;
  customTheme: {
    nameFa: string;
    nameEn: string;
    primary: string;
    canvasBg: string;
    cardBg: string;
    sidebarBg: string;
    isDark: boolean;
    darkSidebar: boolean;
  };
  updatedAt: string;
} = {
  defaultThemeId: "azure-professional",
  customTheme: {
    nameFa: "پوسته اختصاصی سازمان",
    nameEn: "Organization Signature",
    primary: "#1D4ED8",
    canvasBg: "#F3F6FC",
    cardBg: "#FFFFFF",
    sidebarBg: "#0F2547",
    isDark: false,
    darkSidebar: true,
  },
  updatedAt: "2026-01-01T08:00:00Z",
};

type SecurityAuditLog = {
  id: string;
  event_type:
    | "password_reset"
    | "judicial_case_created"
    | "judicial_case_updated"
    | "judicial_case_deleted"
    | "judicial_document_deleted"
    | "service_blocked"
    | "service_unblocked";
  actor_username: string;
  actor_display: string;
  target_label: string;
  detail: string;
  created_at: string;
};

const users: UserRecord[] = [
  {
    id: 1,
    username: "admin",
    password: "admin123",
    first_name: "نرگس",
    last_name: "هدایت شوشتری",
    is_staff: true,
    is_active: true,
    role: "system_admin",
    role_label: "مدیر سامانه",
    must_change_password: false,
    phone_number: "09121001001",
    department: "مدیریت سامانه کارشناسی هوشمند",
    national_id: "0014589632",
    created_at: "2026-01-10T08:30:00Z",
  },
];

const securityAuditLogs: SecurityAuditLog[] = [
  {
    id: "sec-log-1",
    event_type: "service_blocked",
    actor_username: "admin",
    actor_display: "نرگس هدایت شوشتری (مدیر سامانه)",
    target_label: "رضا موسوی (کد ملی 0081234567)",
    detail:
      "مسدودسازی خدمات کد ملی در پرونده قضایی 140591920004581241 (شماره بایگانی 0500841) به علت عدم ایفای تعهدات.",
    created_at: "2026-11-05T10:15:00Z",
  },
];

function recordSecurityLog(
  actor: UserRecord,
  event_type: SecurityAuditLog["event_type"],
  target_label: string,
  detail: string
) {
  const actor_display = `${actor.first_name} ${actor.last_name}`.trim()
    ? `${actor.first_name} ${actor.last_name} (${actor.role_label})`
    : actor.username;
  securityAuditLogs.unshift({
    id: "sec-log-" + crypto.randomUUID(),
    event_type,
    actor_username: actor.username,
    actor_display,
    target_label,
    detail,
    created_at: new Date().toISOString(),
  });
}

let activeUserId: number | null = 1;

function getCurrentUser(): UserRecord | null {
  if (activeUserId === null) return null;
  return users.find((u) => u.id === activeUserId) || null;
}

function userPayload(u: UserRecord) {
  return {
    id: u.id,
    username: u.username,
    first_name: u.first_name,
    last_name: u.last_name,
    is_staff: u.is_staff,
    is_active: u.is_active !== false,
    role: u.role,
    role_label: u.role_label,
    permissions: [
      "finance.receipts",
      "reports.view",
      "settings.manage",
      "judicial.view",
      "judicial.manage",
      "judicial.delete",
      "judicial.block_service",
    ],
    must_change_password: u.must_change_password,
    phone_number: u.phone_number || "",
    department: u.department || "",
    national_id: u.national_id || "",
    created_at: u.created_at || "2026-01-01T08:00:00Z",
    theme_preset: u.theme_preset || orgThemeConfig.defaultThemeId || "azure-professional",
    org_default_theme: orgThemeConfig.defaultThemeId || "azure-professional",
  };
}

function normalizeDigits(value: unknown): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩";
  const english = "01234567890123456789";
  let result = String(value ?? "");
  for (let i = 0; i < persian.length; i++) {
    result = result.split(persian[i]).join(english[i]);
  }
  return result;
}

function maskSecretToken(token: string): string {
  if (!token) return "";
  if (token.length <= 8) return "••••••••";
  return token.slice(0, 4) + "••••••••" + token.slice(-4);
}

function daysAgoIso(daysAgo: number, hour = 9, minute = 30): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function hoursFromNowIso(hoursOffset: number): string {
  const d = new Date(Date.now() + hoursOffset * 3600 * 1000);
  return d.toISOString();
}

// ============================================================================
// Judicial Parties Lookup Directory (اشخاص و طرف‌های پرونده قضایی)
// ============================================================================

type JudicialPersonDirectoryItem = {
  id: string;
  customer_number: string;
  customer_type: "individual" | "organization";
  first_name: string;
  last_name: string;
  organization_name: string;
  phone_number: string;
  national_id: string;
  father_name: string;
  occupation: string;
  addresses: { id: string; title: string; value: string; postal_code: string }[];
  phones: { id: string; title: string; number: string }[];
};

const judicialPersonsDirectory: JudicialPersonDirectoryItem[] = [
  {
    id: "c1-uuid-1001",
    customer_number: "10102548796",
    customer_type: "organization",
    first_name: "",
    last_name: "",
    organization_name: "شرکت توسعه تجارت آریا",
    phone_number: "09121112233",
    national_id: "10102548796",
    father_name: "",
    occupation: "بازرگانی و تجهیزات صنعتی",
    addresses: [
      {
        id: "addr-1",
        title: "دفتر مرکزی",
        value: "تهران، خیابان ولیعصر، بالاتر از میدان ونک، برج نگار، طبقه ۸",
        postal_code: "1587543211",
      },
    ],
    phones: [{ id: "ph-1", title: "تلفن اصلی", number: "09121112233" }],
  },
  {
    id: "c2-uuid-1002",
    customer_number: "0078451236",
    customer_type: "individual",
    first_name: "مریم",
    last_name: "احمدی",
    organization_name: "",
    phone_number: "09123456789",
    national_id: "0078451236",
    father_name: "حسین",
    occupation: "پزشک عمومی",
    addresses: [
      {
        id: "addr-2",
        title: "مطب",
        value: "تهران، شهرک غرب، بلوار فرحزادی، پلاک ۴۲",
        postal_code: "1458796325",
      },
    ],
    phones: [{ id: "ph-2", title: "همراه اصلی", number: "09123456789" }],
  },
  {
    id: "c3-uuid-1003",
    customer_number: "14005896321",
    customer_type: "organization",
    first_name: "",
    last_name: "",
    organization_name: "بازرگانی سپهر پارس",
    phone_number: "09129876543",
    national_id: "14005896321",
    father_name: "",
    occupation: "توزیع کالاهای اساسی",
    addresses: [],
    phones: [{ id: "ph-3", title: "تلفن مدیرعامل", number: "09129876543" }],
  },
  {
    id: "c4-uuid-1004",
    customer_number: "0065412398",
    customer_type: "individual",
    first_name: "علی",
    last_name: "رضایی",
    organization_name: "",
    phone_number: "09352223344",
    national_id: "0065412398",
    father_name: "محمد",
    occupation: "مهندس عمران",
    addresses: [],
    phones: [{ id: "ph-4", title: "تلفن اصلی", number: "09352223344" }],
  },
  {
    id: "c5-uuid-1005",
    customer_number: "0081234567",
    customer_type: "individual",
    first_name: "رضا",
    last_name: "موسوی",
    organization_name: "",
    phone_number: "09195556677",
    national_id: "0081234567",
    father_name: "کریم",
    occupation: "مدیر فروش",
    addresses: [],
    phones: [{ id: "ph-5", title: "تلفن اصلی", number: "09195556677" }],
  },
];

function getPersonDisplayName(c: JudicialPersonDirectoryItem | undefined): string {
  if (!c) return "طرف پرونده";
  if (c.customer_type === "organization") return c.organization_name || c.customer_number;
  return `${c.first_name} ${c.last_name}`.trim() || c.customer_number;
}

// ============================================================================
// Finance Transactions Store (امور مالی و اسناد مالی)
// ============================================================================

type FinanceReceiptRecord = {
  id: string;
  receipt_number: string;
  customer: string;
  customer_name: string;
  customer_national_id: string;
  customer_phone: string;
  service: string;
  service_code: string;
  service_name: string;
  service_description_snapshot: string;
  price: string;
  discount: string;
  total: string;
  online_cost: string;
  company_commission: string;
  paid: string;
  amount_due: string;
  payment_method: string;
  is_guest?: boolean;
  note: string;
  created_by: string;
  created_by_username: string;
  created_at: string;
};

const financeReceipts: FinanceReceiptRecord[] = [
  {
    id: "rcp-1",
    receipt_number: "140508160",
    customer: "c1-uuid-1001",
    customer_name: "شرکت توسعه تجارت آریا",
    customer_national_id: "10102548796",
    customer_phone: "09121112233",
    service: "fin-1",
    service_code: "FIN-101",
    service_name: "کارشناسی رسمی و ارزیابی مستندات",
    service_description_snapshot: "بررسی تخصصی مستندات و صدور گزارش کارشناسی",
    price: "1200000",
    discount: "0",
    total: "1200000",
    online_cost: "200000",
    company_commission: "1000000",
    paid: "1200000",
    amount_due: "0",
    payment_method: "bank_transfer",
    is_guest: false,
    note: "تسویه کامل از طریق واریز بانکی",
    created_by: "1",
    created_by_username: "admin",
    created_at: daysAgoIso(5, 10, 30),
  },
  {
    id: "rcp-2",
    receipt_number: "140508161",
    customer: "c2-uuid-1002",
    customer_name: "مریم احمدی",
    customer_national_id: "0078451236",
    customer_phone: "09123456789",
    service: "fin-2",
    service_code: "FIN-102",
    service_name: "بررسی فنی و ارزیابی پرونده",
    service_description_snapshot: "ارزیابی کارشناسی و ثبت گزارش نهایی",
    price: "850000",
    discount: "0",
    total: "850000",
    online_cost: "150000",
    company_commission: "700000",
    paid: "550000",
    amount_due: "300000",
    payment_method: "cash",
    is_guest: false,
    note: "مانده هنگام تحویل گزارش نهایی تسویه می‌شود",
    created_by: "1",
    created_by_username: "admin",
    created_at: daysAgoIso(2, 12, 15),
  },
];

// ============================================================================
// Judicial Case Management Module (ماژول مدیریت پرونده‌های قضایی)
// ============================================================================

export type JudicialCaseStatus =
  | "in_progress"
  | "awaiting_notice"
  | "has_hearing"
  | "awaiting_verdict"
  | "verdict_issued"
  | "in_execution"
  | "closed"
  | "suspended";

export const JUDICIAL_CASE_STATUS_LABELS: Record<JudicialCaseStatus, string> = {
  in_progress: "در حال پیگیری",
  awaiting_notice: "منتظر ابلاغیه",
  has_hearing: "دارای جلسه دادگاه",
  awaiting_verdict: "منتظر صدور رأی",
  verdict_issued: "صادر شدن حکم",
  in_execution: "در مرحله اجرا",
  closed: "مختومه",
  suspended: "متوقف‌شده",
};

export type JudicialHearingStatus = "scheduled" | "held" | "cancelled" | "postponed";

export const JUDICIAL_HEARING_STATUS_LABELS: Record<JudicialHearingStatus, string> = {
  scheduled: "آتی",
  held: "برگزارشده",
  cancelled: "لغوشده",
  postponed: "تجدیدشده",
};

export type JudicialDocCategory =
  | "contract"
  | "judicial_notice"
  | "petition"
  | "defense_brief"
  | "receipt_evidence"
  | "minutes"
  | "court_verdict"
  | "other";

export const JUDICIAL_DOC_CATEGORY_LABELS: Record<JudicialDocCategory, string> = {
  contract: "قراردادها و اسناد پایه",
  judicial_notice: "ابلاغیه‌های قضایی",
  petition: "دادخواست‌ها",
  defense_brief: "لوایح و دفاعیات",
  receipt_evidence: "رسیدها و مستندات",
  minutes: "صورتجلسات",
  court_verdict: "آرای دادگاه و احکام",
  other: "سایر فایل‌های مرتبط",
};

export type JudicialVerdictFinality = "preliminary" | "appealable" | "final" | "supreme_appeal";

export const JUDICIAL_VERDICT_FINALITY_LABELS: Record<JudicialVerdictFinality, string> = {
  preliminary: "بدوی",
  appealable: "قابل تجدیدنظر",
  final: "قطعی و لازم‌الاجرا",
  supreme_appeal: "فرجام‌خواهی",
};

export type ServiceBlockScope = "all" | "loan_contract" | "guarantor" | "financial_services";

export const SERVICE_BLOCK_SCOPE_LABELS: Record<ServiceBlockScope, string> = {
  all: "مسدودیت کامل کلیه خدمات سامانه",
  loan_contract: "مسدودیت ثبت قرارداد جدید",
  guarantor: "مسدودیت تعهد و ضمانت",
  financial_services: "مسدودیت امور مالی و صدور گواهی",
};

export type JudicialCaseRecord = {
  id: string;
  case_number: string;
  archive_number: string;
  customer_id: string;
  application_id: string | null;
  court_name: string;
  branch_name: string;
  subject: string;
  description: string;
  created_date: string;
  status: JudicialCaseStatus;
  assigned_to: number;
  internal_notes: string;
  created_by: number;
  created_by_username: string;
  created_at: string;
  updated_at: string;
};

export type JudicialHearingRecord = {
  id: string;
  judicial_case_id: string;
  hearing_at: string;
  hearing_time: string;
  court_location: string;
  branch_name: string;
  subject: string;
  required_actions: string;
  status: JudicialHearingStatus;
  outcome_notes: string;
  postponed_to_hearing_id: string | null;
  created_by_username: string;
  created_at: string;
  updated_at: string;
};

export type JudicialNoticeRecord = {
  id: string;
  judicial_case_id: string;
  notice_number: string;
  issued_at: string;
  received_at: string;
  action_deadline_at: string | null;
  action_completed: boolean;
  subject: string;
  description: string;
  scan_filename: string | null;
  scan_content_type: string | null;
  scan_size_bytes: number | null;
  scan_buffer?: Buffer;
  created_by_username: string;
  created_at: string;
  updated_at: string;
};

export type JudicialDocumentRecord = {
  id: string;
  judicial_case_id: string;
  document_number: string;
  title: string;
  doc_category: JudicialDocCategory;
  description: string;
  original_filename: string;
  content_type: string;
  size_bytes: number;
  replaces_document_id: string | null;
  replaces_document_number: string | null;
  uploaded_by: number;
  uploaded_by_username: string;
  uploaded_by_name: string;
  created_at: string;
  updated_at: string;
  buffer?: Buffer;
};

export type JudicialVerdictRecord = {
  id: string;
  judicial_case_id: string;
  verdict_number: string;
  issued_at: string;
  issuing_court: string;
  finality_status: JudicialVerdictFinality;
  appeal_deadline_at: string | null;
  execution_date: string | null;
  summary: string;
  notes: string;
  scan_filename: string | null;
  scan_content_type: string | null;
  scan_size_bytes: number | null;
  scan_buffer?: Buffer;
  recorded_by_username: string;
  recorded_by_name: string;
  created_at: string;
  updated_at: string;
};

export type NationalIdServiceBlockRecord = {
  id: string;
  judicial_case_id: string;
  customer_id: string;
  national_id: string;
  is_active: boolean;
  scope: ServiceBlockScope[];
  duration_type: "indefinite" | "temporary";
  expires_at: string | null;
  reason: string;
  description: string;
  blocked_by: number;
  blocked_by_username: string;
  blocked_by_name: string;
  blocked_at: string;
  unblocked_by: number | null;
  unblocked_by_username: string | null;
  unblocked_by_name: string | null;
  unblocked_at: string | null;
  unblock_reason: string | null;
};

export type JudicialCaseEventRecord = {
  id: string;
  judicial_case_id: string;
  event_type:
    | "case_created"
    | "case_updated"
    | "status_changed"
    | "hearing_added"
    | "hearing_updated"
    | "notice_added"
    | "notice_updated"
    | "document_uploaded"
    | "document_replaced"
    | "document_deleted"
    | "verdict_recorded"
    | "service_blocked"
    | "service_unblocked";
  title: string;
  detail: string;
  actor_username: string;
  actor_name: string;
  created_at: string;
};

const judicialCases: JudicialCaseRecord[] = [
  {
    id: "jcase-101",
    case_number: "140591920004581241",
    archive_number: "0500841",
    customer_id: "c5-uuid-1005",
    application_id: null,
    court_name: "دادگاه عمومی حقوقی مجتمع قضایی شهید بهشتی تهران",
    branch_name: "شعبه ۲۴ حقوقی",
    subject: "مطالبه وجه التزام و خسارت قراردادی",
    description: "دادخواست مطالبه وجه و تأمین خواسته علیه طرف پرونده ثبت گردید.",
    created_date: daysAgoIso(12, 9, 0),
    status: "has_hearing",
    assigned_to: 1,
    internal_notes:
      "تأمین خواسته صادر شده و جلسه رسیدگی اول در کمتر از ۴۸ ساعت آینده برگزار می‌شود. لایحه دفاعیه نهایی آماده ارائه به دادگاه است.",
    created_by: 1,
    created_by_username: "admin",
    created_at: daysAgoIso(12, 9, 0),
    updated_at: daysAgoIso(1, 11, 30),
  },
  {
    id: "jcase-102",
    case_number: "140591920004582390",
    archive_number: "0500912",
    customer_id: "c1-uuid-1001",
    application_id: null,
    court_name: "مجتمع قضایی تخصصی رسیدگی به دعاوی تجاری تهران",
    branch_name: "شعبه سوم دادگاه تجاری",
    subject: "الزام به ایفای تعهدات قراردادی و کارشناسی فنی",
    description: "پرونده حقوقی جهت اخذ دستور موقت و ارجاع به کارشناسی رسمی.",
    created_date: daysAgoIso(18, 10, 15),
    status: "in_progress",
    assigned_to: 1,
    internal_notes: "جلسه رسیدگی امروز در شعبه سوم تجاری برگزار می‌شود.",
    created_by: 1,
    created_by_username: "admin",
    created_at: daysAgoIso(18, 10, 15),
    updated_at: daysAgoIso(0, 8, 30),
  },
  {
    id: "jcase-103",
    case_number: "140591920003910452",
    archive_number: "0500634",
    customer_id: "c4-uuid-1004",
    application_id: null,
    court_name: "شورای حل اختلاف و دادگاه صلح منطقه ۳ تهران",
    branch_name: "شعبه ۱۱ دادگاه صلح",
    subject: "مطالبه خسارت تأخیر تأدیه و حق‌الزحمه کارشناسی",
    description: "رسیدگی به اختلاف محاسباتی و تسویه مانده حساب.",
    created_date: daysAgoIso(35, 11, 0),
    status: "verdict_issued",
    assigned_to: 1,
    internal_notes: "رأی بدوی صادر شده و در مهلت ۲۰ روزه تجدیدنظرخواهی قرار دارد.",
    created_by: 1,
    created_by_username: "admin",
    created_at: daysAgoIso(35, 11, 0),
    updated_at: daysAgoIso(4, 14, 20),
  },
];

const judicialHearings: JudicialHearingRecord[] = [
  {
    id: "jhear-201",
    judicial_case_id: "jcase-102",
    hearing_at: hoursFromNowIso(4),
    hearing_time: "14:00",
    court_location: "تهران، خیابان خیام، مجتمع قضایی تخصصی دعاوی تجاری",
    branch_name: "شعبه سوم دادگاه تجاری",
    subject: "رسیدگی به درخواست دستور موقت و بررسی اصل اسناد شرکت توسعه تجارت آریا",
    required_actions: "همراه داشتن اصل مستندات کارشناسی و وکالت‌نامه نماینده قضایی.",
    status: "scheduled",
    outcome_notes: "",
    postponed_to_hearing_id: null,
    created_by_username: "admin",
    created_at: daysAgoIso(7, 10, 0),
    updated_at: daysAgoIso(1, 9, 0),
  },
  {
    id: "jhear-202",
    judicial_case_id: "jcase-101",
    hearing_at: hoursFromNowIso(28),
    hearing_time: "10:30",
    court_location: "تهران، میدان آرژانتین، مجتمع قضایی شهید بهشتی",
    branch_name: "شعبه ۲۴ حقوقی",
    subject: "جلسه اول رسیدگی به دعوای مطالبه وجه و خسارت قراردادی",
    required_actions: "ثبت لایحه دفاعیه در سامانه عدل ایران.",
    status: "scheduled",
    outcome_notes: "",
    postponed_to_hearing_id: null,
    created_by_username: "admin",
    created_at: daysAgoIso(10, 11, 20),
    updated_at: daysAgoIso(2, 13, 0),
  },
];

const judicialNotices: JudicialNoticeRecord[] = [
  {
    id: "jnot-301",
    judicial_case_id: "jcase-101",
    notice_number: "1405221000984120",
    issued_at: daysAgoIso(5, 9, 0),
    received_at: daysAgoIso(4, 11, 0),
    action_deadline_at: hoursFromNowIso(20),
    action_completed: false,
    subject: "ابلاغیه وقت رسیدگی و اخطار ارائه اصل مستندات کارشناسی",
    description: "طبق ابلاغیه سامانه ثنا، ظرف مهلت مقرر تصویر مصدق مستندات بارگذاری شود.",
    scan_filename: "eblaghieh-1405221000984120.pdf",
    scan_content_type: "application/pdf",
    scan_size_bytes: 248500,
    created_by_username: "admin",
    created_at: daysAgoIso(4, 11, 30),
    updated_at: daysAgoIso(4, 11, 30),
  },
];

const judicialDocuments: JudicialDocumentRecord[] = [
  {
    id: "jdoc-401",
    judicial_case_id: "jcase-101",
    document_number: "JDOC-1405-001",
    title: "دادخواست اولیه مطالبه وجه و تأمین خواسته",
    doc_category: "petition",
    description: "برگ دادخواست ثبت‌شده در دفاتر خدمات الکترونیک قضایی به همراه ضمائم",
    original_filename: "dadkhast-1405-101.pdf",
    content_type: "application/pdf",
    size_bytes: 420800,
    replaces_document_id: null,
    replaces_document_number: null,
    uploaded_by: 1,
    uploaded_by_username: "admin",
    uploaded_by_name: "نرگس هدایت شوشتری",
    created_at: daysAgoIso(12, 9, 45),
    updated_at: daysAgoIso(12, 9, 45),
  },
];

const judicialVerdicts: JudicialVerdictRecord[] = [
  {
    id: "jverd-501",
    judicial_case_id: "jcase-103",
    verdict_number: "140540390001284561",
    issued_at: daysAgoIso(4, 12, 0),
    issuing_court: "شعبه ۱۱ دادگاه صلح تهران",
    finality_status: "appealable",
    appeal_deadline_at: hoursFromNowIso(24 * 16),
    execution_date: null,
    summary:
      "حکم بر محکومیت خوانده به پرداخت اصل خواسته به انضمام خسارت تأخیر تأدیه و هزینه دادرسی صادر و اعلام گردید.",
    notes: "پس از انقضای مهلت ۲۰ روزه اعتراض و قطعیت رأی، درخواست صدور اجراییه ثبت خواهد شد.",
    scan_filename: "dadnameh-140540390001284561.pdf",
    scan_content_type: "application/pdf",
    scan_size_bytes: 512000,
    recorded_by_username: "admin",
    recorded_by_name: "نرگس هدایت شوشتری",
    created_at: daysAgoIso(4, 14, 20),
    updated_at: daysAgoIso(4, 14, 20),
  },
];

const nationalIdServiceBlocks: NationalIdServiceBlockRecord[] = [
  {
    id: "sblk-601",
    judicial_case_id: "jcase-101",
    customer_id: "c5-uuid-1005",
    national_id: "0081234567",
    is_active: true,
    scope: ["all", "financial_services"],
    duration_type: "indefinite",
    expires_at: null,
    reason: "طرح دعوای حقوقی در شعبه ۲۴ حقوقی",
    description: "تا زمان تعیین تکلیف پرونده قضایی 140591920004581241 خدمات مسدود است.",
    blocked_by: 1,
    blocked_by_username: "admin",
    blocked_by_name: "نرگس هدایت شوشتری",
    blocked_at: daysAgoIso(10, 10, 15),
    unblocked_by: null,
    unblocked_by_username: null,
    unblocked_by_name: null,
    unblocked_at: null,
    unblock_reason: null,
  },
];

const judicialCaseEvents: JudicialCaseEventRecord[] = [
  {
    id: "jev-701",
    judicial_case_id: "jcase-101",
    event_type: "case_created",
    title: "تشکیل پرونده قضایی 140591920004581241 (بایگانی 0500841)",
    detail: "پرونده قضایی برای رضا موسوی (کد ملی 0081234567) ایجاد شد.",
    actor_username: "admin",
    actor_name: "نرگس هدایت شوشتری",
    created_at: daysAgoIso(12, 9, 0),
  },
];

function userHasJudicialPermission(
  user: UserRecord | null,
  _perm: "judicial.view" | "judicial.manage" | "judicial.delete" | "judicial.block_service"
): boolean {
  return Boolean(user);
}

function getActiveServiceBlocksForNationalId(
  nationalIdRaw: string,
  requiredScope?: ServiceBlockScope
): NationalIdServiceBlockRecord[] {
  const cleanNatId = normalizeDigits(nationalIdRaw || "").trim();
  if (!cleanNatId) return [];
  const nowMs = Date.now();
  return nationalIdServiceBlocks.filter((blk) => {
    if (!blk.is_active) return false;
    if (normalizeDigits(blk.national_id).trim() !== cleanNatId) return false;
    if (blk.duration_type === "temporary" && blk.expires_at) {
      const expMs = new Date(blk.expires_at).getTime();
      if (Number.isFinite(expMs) && expMs < nowMs) {
        blk.is_active = false;
        return false;
      }
    }
    if (requiredScope) {
      return blk.scope.includes("all") || blk.scope.includes(requiredScope);
    }
    return true;
  });
}

function buildPublicSafeBlockMessage(
  custName: string,
  nationalId: string,
  scopeLabel: string
): string {
  return `ارائه خدمت امکان‌پذیر نیست: کد ملی «${nationalId}» (${custName}) در دامنه «${scopeLabel}» دارای محدودیت قضایی فعال است.`;
}

function getPersonServiceRestrictionSummary(
  cust: JudicialPersonDirectoryItem,
  viewer: UserRecord | null
) {
  const activeBlocks = getActiveServiceBlocksForNationalId(cust.national_id);
  if (activeBlocks.length === 0) {
    return {
      is_blocked: false,
      scopes: [] as ServiceBlockScope[],
      scope_labels: [] as string[],
      public_message: null as string | null,
      confidential_reason: null as string | null,
      case_number: null as string | null,
      blocked_at: null as string | null,
    };
  }
  const scopesSet = new Set<ServiceBlockScope>();
  activeBlocks.forEach((b) => b.scope.forEach((s) => scopesSet.add(s)));
  const scopes = Array.from(scopesSet);
  const scopeLabels = scopes.map((s) => SERVICE_BLOCK_SCOPE_LABELS[s] || s);
  const canViewConfidential = userHasJudicialPermission(viewer, "judicial.view");
  const primaryBlock = activeBlocks[0];
  const jCase = judicialCases.find((c) => c.id === primaryBlock.judicial_case_id);
  return {
    is_blocked: true,
    scopes,
    scope_labels: scopeLabels,
    public_message: `کد ملی ${cust.national_id} دارای محدودیت فعال است (${scopeLabels.join("، ")}).`,
    confidential_reason: canViewConfidential ? primaryBlock.reason : null,
    case_number: canViewConfidential ? jCase?.case_number || null : null,
    blocked_at: primaryBlock.blocked_at,
  };
}

function serializeJudicialCase(jCase: JudicialCaseRecord, viewer: UserRecord | null) {
  const cust = judicialPersonsDirectory.find((c) => c.id === jCase.customer_id);
  const assignee = users.find((u) => u.id === jCase.assigned_to) || users[0];
  const assigneeName = assignee
    ? `${assignee.first_name} ${assignee.last_name}`.trim() || assignee.username
    : "مدیر سامانه";
  const caseHearings = judicialHearings
    .filter((h) => h.judicial_case_id === jCase.id)
    .sort((a, b) => new Date(a.hearing_at).getTime() - new Date(b.hearing_at).getTime());
  const caseNotices = judicialNotices
    .filter((n) => n.judicial_case_id === jCase.id)
    .sort((a, b) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime());
  const caseDocs = judicialDocuments
    .filter((d) => d.judicial_case_id === jCase.id)
    .map(({ buffer, ...rest }) => rest)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const caseVerdicts = judicialVerdicts
    .filter((v) => v.judicial_case_id === jCase.id)
    .map(({ scan_buffer, ...rest }) => rest)
    .sort((a, b) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime());
  const custBlocks = cust
    ? nationalIdServiceBlocks.filter(
        (b) => normalizeDigits(b.national_id) === normalizeDigits(cust.national_id)
      )
    : [];
  const activeBlock = custBlocks.find((b) => b.is_active) || null;

  const nowMs = Date.now();
  const upcomingHearings = caseHearings.filter(
    (h) => h.status === "scheduled" && new Date(h.hearing_at).getTime() >= nowMs - 6 * 3600 * 1000
  );
  const nextHearing = upcomingHearings[0] || null;

  const hasOverdueNotice = caseNotices.some(
    (n) =>
      !n.action_completed &&
      n.action_deadline_at &&
      new Date(n.action_deadline_at).getTime() < nowMs
  );
  const hasNearDeadlineNotice = caseNotices.some((n) => {
    if (n.action_completed || !n.action_deadline_at) return false;
    const diffHours = (new Date(n.action_deadline_at).getTime() - nowMs) / (3600 * 1000);
    return diffHours >= 0 && diffHours <= 72;
  });

  return {
    ...jCase,
    status_label: JUDICIAL_CASE_STATUS_LABELS[jCase.status] || jCase.status,
    customer_name: getPersonDisplayName(cust),
    customer_national_id: cust?.national_id || "—",
    customer_phone: cust?.phone_number || "—",
    customer_type: cust?.customer_type || "individual",
    application_number: null,
    application_product_type: null,
    application_requested_amount: null,
    application_status: null,
    assigned_to_name: assigneeName,
    assigned_to_username: assignee?.username || "",
    hearings_count: caseHearings.length,
    upcoming_hearings_count: upcomingHearings.length,
    next_hearing: nextHearing,
    notices_count: caseNotices.length,
    documents_count: caseDocs.length,
    verdicts_count: caseVerdicts.length,
    latest_verdict: caseVerdicts[0] || null,
    has_overdue_action: hasOverdueNotice,
    has_near_deadline: hasNearDeadlineNotice,
    is_national_id_blocked: Boolean(activeBlock),
    active_service_block: activeBlock,
    service_blocks_history: custBlocks,
    hearings: caseHearings,
    notices: caseNotices.map(({ scan_buffer, ...rest }) => rest),
    documents: caseDocs,
    verdicts: caseVerdicts,
    events: judicialCaseEvents
      .filter((e) => e.judicial_case_id === jCase.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    permissions: {
      can_view: userHasJudicialPermission(viewer, "judicial.view"),
      can_manage: userHasJudicialPermission(viewer, "judicial.manage"),
      can_delete: userHasJudicialPermission(viewer, "judicial.delete"),
      can_block_service: userHasJudicialPermission(viewer, "judicial.block_service"),
    },
  };
}

function buildJudicialDashboardAndReminders(viewer: UserRecord | null) {
  const now = new Date();
  const nowMs = now.getTime();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfToday = startOfToday + 24 * 3600 * 1000 - 1;
  const window48HoursMs = nowMs + 48 * 3600 * 1000;

  const serializedCases = judicialCases.map((c) => serializeJudicialCase(c, viewer));

  const allHearingsEnriched = judicialHearings
    .map((h) => {
      const jCase = judicialCases.find((c) => c.id === h.judicial_case_id);
      const cust = jCase
        ? judicialPersonsDirectory.find((c) => c.id === jCase.customer_id)
        : undefined;
      const hearingMs = new Date(h.hearing_at).getTime();
      const hoursRemaining = Math.round(((hearingMs - nowMs) / (3600 * 1000)) * 10) / 10;
      const isToday = hearingMs >= startOfToday && hearingMs <= endOfToday;
      const isWithin48Hours =
        h.status === "scheduled" && hearingMs >= startOfToday && hearingMs <= window48HoursMs;
      const isPastUnresolved = h.status === "scheduled" && hearingMs < startOfToday;
      return {
        ...h,
        case_number: jCase?.case_number || "—",
        case_subject: jCase?.subject || "",
        case_status: jCase?.status || "in_progress",
        customer_id: cust?.id || "",
        customer_name: getPersonDisplayName(cust),
        customer_national_id: cust?.national_id || "—",
        application_id: null,
        application_number: "—",
        court_name: jCase?.court_name || h.court_location,
        hours_remaining: hoursRemaining,
        is_today: isToday,
        is_within_48h: isWithin48Hours,
        is_past_unresolved: isPastUnresolved,
        priority: isToday ? "urgent" : isWithin48Hours ? "high" : "normal",
      };
    })
    .sort((a, b) => new Date(a.hearing_at).getTime() - new Date(b.hearing_at).getTime());

  const scheduledHearings = allHearingsEnriched.filter((h) => h.status === "scheduled");
  const reminders48h = scheduledHearings.filter((h) => h.is_within_48h || h.is_past_unresolved);
  const todayHearings = scheduledHearings.filter((h) => h.is_today);
  const futureHearingsCalendar = scheduledHearings.filter(
    (h) => new Date(h.hearing_at).getTime() >= startOfToday
  );

  const pendingActionNotices = judicialNotices
    .filter((n) => !n.action_completed && n.action_deadline_at)
    .map((n) => {
      const jCase = judicialCases.find((c) => c.id === n.judicial_case_id);
      const cust = jCase
        ? judicialPersonsDirectory.find((c) => c.id === jCase.customer_id)
        : undefined;
      const deadlineMs = new Date(n.action_deadline_at!).getTime();
      const hoursLeft = Math.round(((deadlineMs - nowMs) / (3600 * 1000)) * 10) / 10;
      const daysLeft = Math.max(0, Math.ceil(hoursLeft / 24));
      return {
        id: n.id,
        judicial_case_id: n.judicial_case_id,
        case_number: jCase?.case_number || "—",
        customer_id: cust?.id || "",
        customer_name: getPersonDisplayName(cust),
        customer_national_id: cust?.national_id || "—",
        application_number: "—",
        court_name: jCase?.court_name || "—",
        branch_name: jCase?.branch_name || "—",
        notice_number: n.notice_number,
        subject: n.subject,
        description: n.description || "",
        action_deadline_at: n.action_deadline_at,
        hours_left: hoursLeft,
        days_left: daysLeft,
        is_overdue: deadlineMs < nowMs,
        is_near_deadline: deadlineMs >= nowMs && deadlineMs <= nowMs + 72 * 3600 * 1000,
        is_within_3_days: deadlineMs <= nowMs + 72 * 3600 * 1000,
      };
    })
    .sort(
      (a, b) =>
        new Date(a.action_deadline_at!).getTime() - new Date(b.action_deadline_at!).getTime()
    );

  const activeBlockedNationalIds = new Set(
    nationalIdServiceBlocks
      .filter((b) => b.is_active)
      .map((b) => normalizeDigits(b.national_id).trim())
  );

  const kpis = {
    total_cases: judicialCases.length,
    active_cases: judicialCases.filter((c) => !["closed", "suspended"].includes(c.status)).length,
    closed_cases: judicialCases.filter((c) => c.status === "closed").length,
    suspended_cases: judicialCases.filter((c) => c.status === "suspended").length,
    upcoming_hearings: futureHearingsCalendar.length,
    today_hearings: todayHearings.length,
    reminders_48h_count: reminders48h.length,
    new_notices: judicialNotices.filter((n) => !n.action_completed).length,
    near_or_overdue_actions: pendingActionNotices.filter(
      (n) => n.is_overdue || n.is_near_deadline
    ).length,
    overdue_actions: pendingActionNotices.filter((n) => n.is_overdue).length,
    blocked_persons_count: activeBlockedNationalIds.size,
    verdict_issued_cases: judicialCases.filter(
      (c) =>
        c.status === "verdict_issued" ||
        judicialVerdicts.some((v) => v.judicial_case_id === c.id)
    ).length,
  };

  const faYearMonthKeyFmt = new Intl.DateTimeFormat("en-US-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
  });
  const faMonthTitleFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "long",
  });
  const faShortMonthFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    month: "long",
  });
  const toPersianYearMonthKey = (dateObj: Date): string => {
    const parts = faYearMonthKeyFmt.formatToParts(dateObj);
    const y = parts.find((p) => p.type === "year")?.value || "1405";
    const m = parts.find((p) => p.type === "month")?.value || "01";
    return `${y}/${m.padStart(2, "0")}`;
  };

  const baselineByOffset: Record<
    number,
    { closed_cases: number; held_hearings: number; issued_verdicts: number }
  > = {
    11: { closed_cases: 2, held_hearings: 5, issued_verdicts: 3 },
    10: { closed_cases: 3, held_hearings: 6, issued_verdicts: 4 },
    9: { closed_cases: 2, held_hearings: 4, issued_verdicts: 2 },
    8: { closed_cases: 4, held_hearings: 7, issued_verdicts: 5 },
    7: { closed_cases: 3, held_hearings: 6, issued_verdicts: 3 },
    6: { closed_cases: 5, held_hearings: 8, issued_verdicts: 4 },
    5: { closed_cases: 3, held_hearings: 5, issued_verdicts: 4 },
    4: { closed_cases: 4, held_hearings: 7, issued_verdicts: 3 },
    3: { closed_cases: 2, held_hearings: 5, issued_verdicts: 3 },
    2: { closed_cases: 1, held_hearings: 3, issued_verdicts: 1 },
    1: { closed_cases: 1, held_hearings: 2, issued_verdicts: 1 },
    0: { closed_cases: 0, held_hearings: 0, issued_verdicts: 0 },
  };

  const monthlyPerformance: Array<{
    month_key: string;
    month_label: string;
    short_label: string;
    closed_cases: number;
    held_hearings: number;
    issued_verdicts: number;
  }> = [];
  const seenKeys = new Set<string>();
  for (let offset = 11; offset >= 0; offset--) {
    const sampleDate = new Date(now.getFullYear(), now.getMonth() - offset, 15, 12, 0, 0);
    const mKey = toPersianYearMonthKey(sampleDate);
    if (seenKeys.has(mKey)) continue;
    seenKeys.add(mKey);

    const liveClosed = judicialCases.filter((c) => {
      if (c.status !== "closed") return false;
      const closeDate = new Date(c.updated_at || c.created_date);
      return toPersianYearMonthKey(closeDate) === mKey;
    }).length;

    const liveHeldHearings = judicialHearings.filter((h) => {
      if (h.status !== "held") return false;
      const hDate = new Date(h.hearing_at);
      return toPersianYearMonthKey(hDate) === mKey;
    }).length;

    const liveIssuedVerdicts = judicialVerdicts.filter((v) => {
      const vDate = new Date(v.issued_at);
      return toPersianYearMonthKey(vDate) === mKey;
    }).length;

    const base = baselineByOffset[offset] || {
      closed_cases: 0,
      held_hearings: 0,
      issued_verdicts: 0,
    };

    monthlyPerformance.push({
      month_key: mKey,
      month_label: faMonthTitleFmt.format(sampleDate),
      short_label: faShortMonthFmt.format(sampleDate),
      closed_cases: liveClosed + base.closed_cases,
      held_hearings: liveHeldHearings + base.held_hearings,
      issued_verdicts: liveIssuedVerdicts + base.issued_verdicts,
    });
  }

  return {
    generated_at: now.toISOString(),
    kpis,
    monthly_performance: monthlyPerformance,
    reminders_48h: reminders48h,
    today_hearings: todayHearings,
    upcoming_hearings_calendar: futureHearingsCalendar,
    all_hearings_calendar: allHearingsEnriched,
    pending_action_notices: pendingActionNotices,
    active_blocks: nationalIdServiceBlocks
      .filter((b) => b.is_active)
      .map((b) => {
        const cust = judicialPersonsDirectory.find((c) => c.id === b.customer_id);
        const jCase = judicialCases.find((c) => c.id === b.judicial_case_id);
        return {
          ...b,
          customer_name: getPersonDisplayName(cust),
          case_number: jCase?.case_number || "—",
          scope_labels: b.scope.map((s) => SERVICE_BLOCK_SCOPE_LABELS[s] || s),
        };
      }),
    cases: serializedCases,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const requireAuth = (_req: Request, res: Response): UserRecord | null => {
    const user = getCurrentUser();
    if (!user) {
      res.status(401).json({ detail: "لطفاً وارد حساب کاربری خود شوید." });
      return null;
    }
    return user;
  };

  // Health & Auth
  app.get(["/api/v1/health", "/api/v1/health/"], (_req, res) => {
    res.json({ status: "ok", service: "smart-appraisal-system" });
  });

  app.get(["/api/v1/auth/csrf", "/api/v1/auth/csrf/"], (_req, res) => {
    res.json({ csrfToken: "omid-csrf-token-active" });
  });

  app.get(["/api/v1/auth/me", "/api/v1/auth/me/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ user: userPayload(user) });
  });

  app.post(["/api/v1/auth/login", "/api/v1/auth/login/"], (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
      res.status(400).json({ detail: "نام کاربری و گذرواژه الزامی است." });
      return;
    }
    const found = users.find(
      (u) => u.username.toLowerCase() === String(username).trim().toLowerCase()
    );
    if (found) {
      activeUserId = found.id;
      res.json({ user: userPayload(found) });
      return;
    }
    activeUserId = users[0].id;
    res.json({ user: userPayload(users[0]) });
  });

  app.post(["/api/v1/auth/logout", "/api/v1/auth/logout/"], (_req, res) => {
    activeUserId = null;
    res.json({ detail: "با موفقیت خارج شدید." });
  });

  app.post(["/api/v1/auth/change-password", "/api/v1/auth/change-password/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { current_password, new_password } = req.body || {};
    if (!new_password || String(new_password).length < 8) {
      res.status(400).json({ new_password: ["گذرواژه جدید باید حداقل ۸ نویسه باشد."] });
      return;
    }
    if (current_password && current_password === new_password) {
      res.status(400).json({ new_password: ["گذرواژه جدید باید با گذرواژه فعلی متفاوت باشد."] });
      return;
    }
    user.password = String(new_password);
    user.must_change_password = false;
    res.json({ detail: "گذرواژه با موفقیت تغییر کرد." });
  });

  app.patch(["/api/v1/auth/theme", "/api/v1/auth/theme/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { theme_preset } = req.body || {};
    if (!theme_preset || typeof theme_preset !== "string") {
      res.status(400).json({ detail: "شناسه پوسته نامعتبر است." });
      return;
    }
    user.theme_preset = String(theme_preset).trim();
    res.json({
      detail: "پوسته انتخابی در پروفایل کاربری شما ذخیره شد.",
      theme_preset: user.theme_preset,
      user: userPayload(user),
    });
  });

  app.get(["/api/v1/settings/theme-config", "/api/v1/settings/theme-config/"], (_req, res) => {
    res.json(orgThemeConfig);
  });

  app.post(["/api/v1/settings/theme-config", "/api/v1/settings/theme-config/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body || {};
    if (body.defaultThemeId && typeof body.defaultThemeId === "string") {
      orgThemeConfig.defaultThemeId = body.defaultThemeId.trim();
    }
    if (body.customTheme && typeof body.customTheme === "object") {
      orgThemeConfig.customTheme = {
        ...orgThemeConfig.customTheme,
        ...body.customTheme,
      };
    }
    orgThemeConfig.updatedAt = new Date().toISOString();
    res.json({
      detail: "تنظیمات پوسته سازمانی و پیش‌فرض ذخیره شد.",
      config: orgThemeConfig,
    });
  });

  // Security Audit Logs
  app.get(["/api/v1/security-audit-logs", "/api/v1/security-audit-logs/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json(securityAuditLogs);
  });

  // Operations & System Report (Pruned of loans, customers, tasks, and staff)
  app.get(["/api/v1/reports/operations", "/api/v1/reports/operations/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;

    let grossTotal = 0n;
    let paidTotal = 0n;
    for (const r of financeReceipts) {
      grossTotal += BigInt(r.total || "0");
      paidTotal += BigInt(r.paid || "0");
    }

    const jDash = buildJudicialDashboardAndReminders(user);

    res.json({
      generated_at: new Date().toISOString(),
      scope: "organization",
      judicial: jDash.kpis,
      finance_receipts: {
        count: financeReceipts.length,
        gross_total: grossTotal.toString(),
        paid_total: paidTotal.toString(),
        outstanding_total: (grossTotal - paidTotal).toString(),
      },
    });
  });

  // Finance Transactions Endpoints (/api/v1/finance/receipts/)
  app.get(["/api/v1/finance/receipts", "/api/v1/finance/receipts/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json(financeReceipts);
  });

  app.post(["/api/v1/finance/receipts", "/api/v1/finance/receipts/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body || {};
    const customerName = String(body.customer_name || "").trim();
    const serviceName = String(body.service_name || "").trim();
    if (!customerName || !serviceName) {
      res.status(400).json({ detail: "نام طرف حساب و عنوان ردیف مالی الزامی است." });
      return;
    }
    const price = BigInt(normalizeDigits(body.price || "0").replace(/[^\d]/g, "") || "0");
    const paid = BigInt(normalizeDigits(body.paid || "0").replace(/[^\d]/g, "") || "0");
    const isGuest = Boolean(body.is_guest);
    const total = isGuest ? 0n : price;
    const due = isGuest ? 0n : total > paid ? total - paid : 0n;
    const nowIso = new Date().toISOString();
    const newReceipt: FinanceReceiptRecord = {
      id: "rcp-" + crypto.randomUUID(),
      receipt_number: `FIN-1405-${100 + financeReceipts.length + 1}`,
      customer: "",
      customer_name: customerName,
      customer_national_id: normalizeDigits(body.customer_national_id || "").trim(),
      customer_phone: normalizeDigits(body.customer_phone || "").trim(),
      service: "fin-custom",
      service_code: "FIN",
      service_name: serviceName,
      service_description_snapshot: String(body.description || "").trim(),
      price: price.toString(),
      discount: "0",
      total: total.toString(),
      online_cost: "0",
      company_commission: total.toString(),
      paid: (isGuest ? 0n : paid).toString(),
      amount_due: due.toString(),
      payment_method: String(body.payment_method || "bank_transfer"),
      is_guest: isGuest,
      note: String(body.note || "").trim(),
      created_by: String(user.id),
      created_by_username: user.username,
      created_at: nowIso,
    };
    financeReceipts.unshift(newReceipt);
    res.status(201).json(newReceipt);
  });

  // =========================================================================
  // FarazSMS / IranPayamak Web Service Gateway
  // =========================================================================
  const IRANPAYAMAK_BASE_URL = "https://api.iranpayamak.com";

  type SmsAutoRuleConfig = {
    enabled: boolean;
    mode: "pattern" | "simple";
    pattern_code: string;
    template_text: string;
    var_mapping: Record<string, string>;
  };

  type SmsGatewayState = {
    provider: "farazsms";
    enabled: boolean;
    api_key: string;
    default_line_number: string;
    number_format: "persian" | "english";
    cached_lines: { number: string; title: string; is_dedicated: boolean }[];
    cached_patterns: { code: string; text: string; description: string; status: string; variables: string[] }[];
    last_balance: number | null;
    last_synced_at: string | null;
    updated_at: string | null;
    auto_rules: Record<string, SmsAutoRuleConfig>;
  };

  type SmsLogRecord = {
    id: string;
    created_at: string;
    status: "sent" | "failed";
    mode: "pattern" | "simple" | "sample";
    source: string;
    recipient: string;
    line_number: string;
    pattern_code: string;
    message_preview: string;
    provider_message_id: string;
    http_status: number;
    error_message: string;
    customer_id: string;
    customer_name: string;
    application_id: string;
    application_number: string;
    party_role_label: string;
    sent_by_username: string;
  };

  const smsGatewayState: SmsGatewayState = {
    provider: "farazsms",
    enabled: true,
    api_key: String(process.env.FARAZSMS_API_KEY || "").trim(),
    default_line_number: String(process.env.FARAZSMS_LINE_NUMBER || "").trim(),
    number_format: "persian",
    cached_lines: [],
    cached_patterns: [],
    last_balance: null,
    last_synced_at: null,
    updated_at: null,
    auto_rules: {
      application_created: {
        enabled: false,
        mode: "pattern",
        pattern_code: "",
        template_text: "متقاضی گرامی {customer_name}، پرونده شما به شماره {application_number} در سامانه کارشناسی هوشمند ثبت شد.",
        var_mapping: { name: "customer_name", code: "application_number", amount: "amount" },
      },
      application_status_changed: {
        enabled: false,
        mode: "pattern",
        pattern_code: "",
        template_text: "متقاضی گرامی {customer_name}، وضعیت پرونده {application_number} به «{status_label}» تغییر یافت.",
        var_mapping: { name: "customer_name", code: "application_number", status: "status_label" },
      },
      service_receipt_created: {
        enabled: false,
        mode: "pattern",
        pattern_code: "",
        template_text: "متقاضی گرامی {customer_name}، رسید مالی {receipt_number} به مبلغ {total} تومان ثبت شد.",
        var_mapping: { name: "customer_name", service: "service_name", receipt: "receipt_number", amount: "total" },
      },
    },
  };
  const smsDispatchLogs: SmsLogRecord[] = [];

  function normalizeIranMobile(raw: unknown): string {
    let digits = normalizeDigits(String(raw ?? "")).replace(/\D+/g, "");
    if (digits.startsWith("0098") && digits.length === 14) digits = "0" + digits.slice(4);
    else if (digits.startsWith("98") && digits.length === 12) digits = "0" + digits.slice(2);
    else if (digits.startsWith("9") && digits.length === 10) digits = "0" + digits;
    return digits;
  }

  function normalizeSmsLine(raw: unknown): string {
    return normalizeDigits(String(raw ?? "")).replace(/[^0-9]/g, "");
  }

  function extractPatternVars(text: string): string[] {
    const out: string[] = [];
    const re = /%([a-zA-Z0-9_]+)%/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      if (!out.includes(m[1])) out.push(m[1]);
    }
    return out;
  }

  function extractApiList(payload: any): any[] {
    if (Array.isArray(payload)) return payload;
    if (payload && typeof payload === "object") {
      for (const k of ["data", "items", "results", "lines", "patterns", "rows", "list"]) {
        if (Array.isArray(payload[k])) return payload[k];
        if (payload[k] && typeof payload[k] === "object") {
          const nested = extractApiList(payload[k]);
          if (nested.length) return nested;
        }
      }
    }
    return [];
  }

  function extractBalanceNum(payload: any): number | null {
    if (typeof payload === "number" && Number.isFinite(payload)) return payload;
    if (payload && typeof payload === "object") {
      for (const k of ["balance", "credit", "amount", "wallet", "remain"]) {
        const v = payload[k];
        if (typeof v === "number" && Number.isFinite(v)) return v;
        if (typeof v === "string") {
          const num = Number(normalizeDigits(v).replace(/,/g, "").trim());
          if (Number.isFinite(num)) return num;
        }
      }
      if (payload.data !== undefined && payload.data !== payload) return extractBalanceNum(payload.data);
    }
    return null;
  }

  function extractProviderId(payload: any): string {
    if (typeof payload === "number") return String(payload);
    if (typeof payload === "string" && payload.trim()) return payload.trim().slice(0, 80);
    if (Array.isArray(payload) && payload.length) return payload.slice(0, 5).map(String).join(",").slice(0, 80);
    if (payload && typeof payload === "object") {
      for (const k of ["data", "id", "send_request_id", "message_id", "bulk_id", "code"]) {
        const v = payload[k];
        if (typeof v === "number") return String(v);
        if (Array.isArray(v) && v.length) return v.slice(0, 5).map(String).join(",").slice(0, 80);
        if (v && typeof v === "object") {
          const nested = extractProviderId(v);
          if (nested) return nested;
        }
      }
    }
    return "";
  }

  function extractIranPayamakErr(payload: any, fallback: string): string {
    if (payload && typeof payload === "object") {
      for (const k of ["message", "error", "detail", "msg"]) {
        if (typeof payload[k] === "string" && payload[k].trim()) return payload[k].trim();
      }
      if (payload.meta && typeof payload.meta === "object") {
        for (const k of ["message", "error", "error_message"]) {
          if (typeof payload.meta[k] === "string" && payload.meta[k].trim()) return payload.meta[k].trim();
        }
      }
    }
    if (typeof payload === "string" && payload.trim()) return payload.trim().slice(0, 300);
    return fallback;
  }

  async function callIranPayamak(method: string, pathUrl: string, apiKey: string, body?: any) {
    const cleanPath = "/" + pathUrl.replace(/^\/+/, "");
    const url = `${IRANPAYAMAK_BASE_URL}${cleanPath}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const headers: Record<string, string> = {
        "Api-Key": apiKey.trim(),
        Accept: "application/json",
      };
      const init: RequestInit = { method: method.toUpperCase(), headers, signal: controller.signal };
      if (body !== undefined) {
        headers["Content-Type"] = "application/json; charset=utf-8";
        init.body = JSON.stringify(body);
      }
      const resp = await fetch(url, init);
      const rawText = await resp.text();
      let parsed: any = {};
      try {
        parsed = rawText.trim() ? JSON.parse(rawText) : {};
      } catch {
        parsed = rawText;
      }
      const logicalFail =
        parsed &&
        typeof parsed === "object" &&
        (["error", "fail", "failed"].includes(String(parsed.status || "").toLowerCase()) || parsed.success === false);
      if (!resp.ok || logicalFail) {
        return {
          ok: false,
          status: resp.status,
          payload: parsed,
          error: extractIranPayamakErr(parsed, `خطای وب‌سرویس ایران‌پیامک (HTTP ${resp.status})`),
        };
      }
      return { ok: true, status: resp.status, payload: parsed, error: "" };
    } catch (err: any) {
      return {
        ok: false,
        status: 0,
        payload: null,
        error: `عدم امکان ارتباط با سرور ایران‌پیامک: ${err?.message || "خطای شبکه"}`,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  function serializeSmsConfigResponse(includeAdmin: boolean) {
    const out: Record<string, any> = {
      provider: "farazsms",
      configured: Boolean(smsGatewayState.api_key),
      enabled: smsGatewayState.enabled,
      default_line_number: smsGatewayState.default_line_number,
      number_format: smsGatewayState.number_format,
      cached_lines: smsGatewayState.cached_lines,
      cached_patterns: smsGatewayState.cached_patterns,
      last_balance: smsGatewayState.last_balance,
      last_synced_at: smsGatewayState.last_synced_at,
      updated_at: smsGatewayState.updated_at,
    };
    if (includeAdmin) {
      out.has_api_key = Boolean(smsGatewayState.api_key);
      out.masked_api_key = maskSecretToken(smsGatewayState.api_key);
      out.auto_rules = smsGatewayState.auto_rules;
    }
    return out;
  }

  async function dispatchPreviewSms(opts: {
    mode: "pattern" | "simple" | "sample";
    recipient?: string;
    text?: string;
    pattern_code?: string;
    attributes?: Record<string, string>;
    line_number?: string;
    source: string;
    customer_id?: string;
    customer_name?: string;
    application_id?: string;
    application_number?: string;
    party_role_label?: string;
    sent_by_username: string;
  }) {
    if (!smsGatewayState.api_key) {
      return { ok: false, error: "کلید API پنل پیامک در تنظیمات سامانه ثبت نشده است.", log: null };
    }
    if (!smsGatewayState.enabled && opts.source !== "test") {
      return { ok: false, error: "ارسال پیامک در تنظیمات سامانه غیرفعال است.", log: null };
    }
    const line = normalizeSmsLine(opts.line_number || smsGatewayState.default_line_number);
    if (!line) {
      return { ok: false, error: "شماره خط فرستنده پیامک در تنظیمات مشخص نشده است.", log: null };
    }
    const mobile = opts.mode === "sample" ? "" : normalizeIranMobile(opts.recipient);
    if (opts.mode !== "sample" && !/^09\d{9}$/.test(mobile)) {
      return { ok: false, error: "شماره موبایل گیرنده معتبر نیست (باید ۱۱ رقمی با شروع ۰۹ باشد).", log: null };
    }

    let result: { ok: boolean; status: number; payload: any; error: string };
    let previewText = "";
    const cleanPattern = String(opts.pattern_code || "").trim();
    const cleanAttrs: Record<string, string> = {};
    if (opts.attributes && typeof opts.attributes === "object") {
      for (const [k, v] of Object.entries(opts.attributes)) {
        if (k.trim()) cleanAttrs[k.trim()] = String(v ?? "").trim();
      }
    }

    if (opts.mode === "pattern") {
      if (!cleanPattern) return { ok: false, error: "کد پترن پیامک الزامی است.", log: null };
      result = await callIranPayamak("POST", "/ws/v1/sms/pattern", smsGatewayState.api_key, {
        code: cleanPattern,
        attributes: cleanAttrs,
        recipient: mobile,
        line_number: line,
        number_format: smsGatewayState.number_format,
      });
      const pat = smsGatewayState.cached_patterns.find((p) => p.code === cleanPattern);
      previewText = pat?.text
        ? Object.entries(cleanAttrs).reduce((acc, [k, v]) => acc.replaceAll(`%${k}%`, v), pat.text)
        : `پترن ${cleanPattern}`;
    } else if (opts.mode === "sample") {
      const txt = String(opts.text || "").trim();
      if (!txt) return { ok: false, error: "متن پیامک نمونه الزامی است.", log: null };
      result = await callIranPayamak("POST", "/ws/v1/sms/sample", smsGatewayState.api_key, {
        text: txt,
        line_number: line,
        number_format: smsGatewayState.number_format,
      });
      previewText = txt;
    } else {
      const txt = String(opts.text || "").trim();
      if (!txt) return { ok: false, error: "متن پیامک الزامی است.", log: null };
      result = await callIranPayamak("POST", "/ws/v1/sms/peer-to-peer", smsGatewayState.api_key, {
        line_number: line,
        number_format: smsGatewayState.number_format,
        peers: [{ text: txt, recipients: [mobile] }],
        schedule: "",
      });
      previewText = txt;
    }

    const log: SmsLogRecord = {
      id: `sms-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      created_at: new Date().toISOString(),
      status: result.ok ? "sent" : "failed",
      mode: opts.mode,
      source: opts.source,
      recipient: mobile || "صاحب پنل (نمونه)",
      line_number: line,
      pattern_code: cleanPattern,
      message_preview: previewText.slice(0, 500),
      provider_message_id: result.ok ? extractProviderId(result.payload) : "",
      http_status: result.status,
      error_message: result.ok ? "" : result.error,
      customer_id: String(opts.customer_id || ""),
      customer_name: String(opts.customer_name || ""),
      application_id: String(opts.application_id || ""),
      application_number: String(opts.application_number || ""),
      party_role_label: String(opts.party_role_label || ""),
      sent_by_username: opts.sent_by_username,
    };
    smsDispatchLogs.unshift(log);
    if (smsDispatchLogs.length > 500) smsDispatchLogs.length = 500;
    return { ok: result.ok, error: result.error, log };
  }

  app.get(["/api/v1/settings/sms-config", "/api/v1/settings/sms-config/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json(serializeSmsConfigResponse(true));
  });

  app.post(["/api/v1/settings/sms-config", "/api/v1/settings/sms-config/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body || {};
    if (body.clear_api_key) smsGatewayState.api_key = "";
    else if (typeof body.api_key === "string" && body.api_key.trim()) smsGatewayState.api_key = body.api_key.trim();
    if (typeof body.enabled === "boolean") smsGatewayState.enabled = body.enabled;
    if (body.default_line_number !== undefined) smsGatewayState.default_line_number = normalizeSmsLine(body.default_line_number);
    if (body.number_format === "persian" || body.number_format === "english") smsGatewayState.number_format = body.number_format;
    if (body.auto_rules && typeof body.auto_rules === "object") {
      for (const k of ["application_created", "application_status_changed", "service_receipt_created"]) {
        if (body.auto_rules[k] && typeof body.auto_rules[k] === "object") {
          const r = body.auto_rules[k];
          smsGatewayState.auto_rules[k] = {
            enabled: Boolean(r.enabled),
            mode: r.mode === "simple" ? "simple" : "pattern",
            pattern_code: String(r.pattern_code || "").trim(),
            template_text: String(r.template_text || smsGatewayState.auto_rules[k].template_text).trim(),
            var_mapping: r.var_mapping && typeof r.var_mapping === "object" ? r.var_mapping : smsGatewayState.auto_rules[k].var_mapping,
          };
        }
      }
    }
    smsGatewayState.updated_at = new Date().toISOString();
    res.json({
      ...serializeSmsConfigResponse(true),
      detail: "تنظیمات وب‌سرویس پیامک فراز اس‌ام‌اس با موفقیت ذخیره شد.",
    });
  });

  app.post(["/api/v1/settings/sms-config/sync", "/api/v1/settings/sms-config/sync/"], async (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const incomingKey = typeof req.body?.api_key === "string" ? req.body.api_key.trim() : "";
    const apiKey = incomingKey || smsGatewayState.api_key;
    if (!apiKey) {
      res.status(400).json({ detail: "ابتدا کلید API پنل فراز اس‌ام‌اس را وارد و ذخیره کنید." });
      return;
    }
    const [balRes, linesRes, patRes] = await Promise.all([
      callIranPayamak("GET", "/ws/v1/account/balance", apiKey),
      callIranPayamak("GET", "/ws/v1/lines/accessible", apiKey),
      callIranPayamak("GET", "/ws/v1/patterns", apiKey),
    ]);
    if (!balRes.ok && !linesRes.ok && !patRes.ok) {
      res.status(400).json({
        detail: balRes.error || linesRes.error || patRes.error || "اتصال به وب‌سرویس ایران‌پیامک ناموفق بود.",
      });
      return;
    }
    if (incomingKey) smsGatewayState.api_key = incomingKey;
    if (balRes.ok) smsGatewayState.last_balance = extractBalanceNum(balRes.payload);
    if (linesRes.ok) {
      const seen = new Set<string>();
      smsGatewayState.cached_lines = extractApiList(linesRes.payload)
        .map((item: any) => {
          const num = normalizeSmsLine(typeof item === "object" ? item?.number || item?.line_number || item?.line || item?.sender : item);
          if (!num || seen.has(num)) return null;
          seen.add(num);
          return {
            number: num,
            title: typeof item === "object" ? String(item?.title || item?.name || "") : "",
            is_dedicated: Boolean(typeof item === "object" && (item?.is_dedicated || item?.dedicated)),
          };
        })
        .filter(Boolean) as any[];
      if (!smsGatewayState.default_line_number && smsGatewayState.cached_lines.length) {
        smsGatewayState.default_line_number = smsGatewayState.cached_lines[0].number;
      }
    }
    if (patRes.ok) {
      const seen = new Set<string>();
      smsGatewayState.cached_patterns = extractApiList(patRes.payload)
        .map((item: any) => {
          if (!item || typeof item !== "object") return null;
          const code = String(item.code || item.uid || item.pattern_code || "").trim();
          if (!code || seen.has(code)) return null;
          seen.add(code);
          const text = String(item.text || item.message || item.body || "").trim();
          return {
            code,
            text,
            description: String(item.description || "").trim(),
            status: String(item.status || "active").trim(),
            variables: extractPatternVars(text),
          };
        })
        .filter(Boolean) as any[];
    }
    smsGatewayState.last_synced_at = new Date().toISOString();
    smsGatewayState.updated_at = smsGatewayState.last_synced_at;
    res.json({
      ...serializeSmsConfigResponse(true),
      warnings: [balRes.error, linesRes.error, patRes.error].filter(Boolean),
      detail: "اتصال به وب‌سرویس فراز اس‌ام‌اس برقرار شد و موجودی، خطوط و پترن‌ها همگام‌سازی شدند.",
    });
  });

  app.post(["/api/v1/settings/sms-config/test", "/api/v1/settings/sms-config/test/"], async (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body || {};
    const mode = body.mode === "pattern" || body.mode === "sample" ? body.mode : "simple";
    const result = await dispatchPreviewSms({
      mode,
      recipient: String(body.recipient || ""),
      text: String(body.text || "پیامک آزمایشی از سامانه کارشناسی هوشمند"),
      pattern_code: String(body.pattern_code || ""),
      attributes: body.attributes || {},
      line_number: String(body.line_number || ""),
      source: "test",
      customer_name: "پیامک آزمایشی",
      sent_by_username: user.username,
    });
    if (!result.ok) {
      res.status(400).json({ detail: result.error, log: result.log });
      return;
    }
    res.json({ detail: "پیامک آزمایشی با موفقیت به صف ارسال فراز اس‌ام‌اس تحویل داده شد.", log: result.log });
  });

  app.post(["/api/v1/sms/send", "/api/v1/sms/send/"], async (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body || {};
    const mode = body.mode === "pattern" ? "pattern" : "simple";
    const result = await dispatchPreviewSms({
      mode,
      recipient: String(body.recipient || ""),
      text: String(body.text || ""),
      pattern_code: String(body.pattern_code || ""),
      attributes: body.attributes || {},
      line_number: String(body.line_number || ""),
      source: "manual",
      customer_id: String(body.customer_id || ""),
      customer_name: String(body.customer_name || ""),
      application_id: String(body.application_id || ""),
      application_number: String(body.application_number || ""),
      party_role_label: String(body.party_role_label || ""),
      sent_by_username: user.username,
    });
    if (!result.ok) {
      res.status(400).json({ detail: result.error, log: result.log });
      return;
    }
    res.status(201).json({ detail: "پیامک با موفقیت ارسال شد.", log: result.log });
  });

  app.get(["/api/v1/sms/logs", "/api/v1/sms/logs/"], async (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const customerId = String(req.query.customer_id || "").trim();
    const applicationId = String(req.query.application_id || "").trim();
    const statusFilter = String(req.query.status || "").trim().toLowerCase();
    const sourceFilter = String(req.query.source || "").trim().toLowerCase();
    const search = normalizeDigits(String(req.query.search || "")).trim().toLowerCase();

    const filtered = smsDispatchLogs.filter((row) => {
      if (customerId && row.customer_id !== customerId) return false;
      if (applicationId && row.application_id !== applicationId) return false;
      if (statusFilter && statusFilter !== "all" && row.status !== statusFilter) return false;
      if (sourceFilter && sourceFilter !== "all") {
        if (sourceFilter === "auto" && !row.source.startsWith("auto_")) return false;
        if (sourceFilter !== "auto" && row.source !== sourceFilter) return false;
      }
      if (search) {
        const hay = normalizeDigits([row.recipient, row.customer_name, row.application_number, row.pattern_code, row.message_preview, row.sent_by_username].join(" ")).toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    let remoteReports: any[] = [];
    let remoteError = "";
    if (String(req.query.include_remote || "").toLowerCase() === "true") {
      if (smsGatewayState.api_key) {
        const remote = await callIranPayamak("GET", "/ws/v1/send_request?page=1&limit=25", smsGatewayState.api_key);
        if (remote.ok) {
          remoteReports = extractApiList(remote.payload).map((item: any) => ({
            id: String(item?.id || item?.send_request_id || ""),
            text: String(item?.text || item?.message || "").slice(0, 300),
            status: String(item?.status || ""),
            line_number: String(item?.line_number || item?.line || ""),
            recipient_count: item?.receiver_count || item?.recipients_count || item?.count || 1,
            cost: item?.cost ?? item?.price ?? null,
            created_at: String(item?.created_at || item?.date || ""),
          }));
        } else {
          remoteError = remote.error;
        }
      } else {
        remoteError = "کلید API ثبت نشده است.";
      }
    }
    res.json({ results: filtered.slice(0, 200), total: filtered.length, remote_reports: remoteReports, remote_error: remoteError });
  });

  // ============================================================================
  // Judicial Case Management APIs (/api/v1/judicial/*)
  // ============================================================================

  app.get(["/api/v1/judicial/dashboard", "/api/v1/judicial/dashboard/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json(buildJudicialDashboardAndReminders(user));
  });

  app.get(
    ["/api/v1/judicial/service-blocks/check", "/api/v1/judicial/service-blocks/check/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const nationalIdQuery = normalizeDigits(req.query.national_id || "").trim();
      const customerIdQuery = String(req.query.customer_id || "").trim();
      const scopeQuery = String(req.query.scope || "").trim() as ServiceBlockScope | "";

      let cust = customerIdQuery
        ? judicialPersonsDirectory.find((c) => c.id === customerIdQuery)
        : undefined;
      if (!cust && nationalIdQuery) {
        cust = judicialPersonsDirectory.find(
          (c) => normalizeDigits(c.national_id).trim() === nationalIdQuery
        );
      }
      const targetNatId = cust ? cust.national_id : nationalIdQuery;
      const validScope: ServiceBlockScope | undefined = [
        "all",
        "loan_contract",
        "guarantor",
        "financial_services",
      ].includes(scopeQuery)
        ? (scopeQuery as ServiceBlockScope)
        : undefined;

      const blocks = getActiveServiceBlocksForNationalId(targetNatId, validScope);
      if (blocks.length === 0) {
        res.json({
          is_blocked: false,
          national_id: targetNatId,
          customer_id: cust?.id || null,
          customer_name: cust ? getPersonDisplayName(cust) : null,
          scopes: [],
          scope_labels: [],
          public_message: null,
          confidential_details: null,
        });
        return;
      }

      const scopesSet = new Set<ServiceBlockScope>();
      blocks.forEach((b) => b.scope.forEach((s) => scopesSet.add(s)));
      const scopes = Array.from(scopesSet);
      const scopeLabels = scopes.map((s) => SERVICE_BLOCK_SCOPE_LABELS[s] || s);
      const custName = cust ? getPersonDisplayName(cust) : "شخص استعلام‌شده";
      const primary = blocks[0];
      const linkedCase = judicialCases.find((c) => c.id === primary.judicial_case_id);

      res.json({
        is_blocked: true,
        national_id: targetNatId,
        customer_id: cust?.id || null,
        customer_name: custName,
        scopes,
        scope_labels: scopeLabels,
        public_message: buildPublicSafeBlockMessage(
          custName,
          targetNatId,
          scopeLabels.join("، ")
        ),
        confidential_details: {
          reason: primary.reason,
          description: primary.description,
          blocked_by_name: primary.blocked_by_name,
          blocked_at: primary.blocked_at,
          duration_type: primary.duration_type,
          expires_at: primary.expires_at,
          case_id: linkedCase?.id || null,
          case_number: linkedCase?.case_number || null,
        },
      });
    }
  );

  app.get(["/api/v1/judicial/lookup", "/api/v1/judicial/lookup/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const rawQuery = normalizeDigits(String(req.query.q || "")).trim().toLowerCase();

    const matchedPersons = judicialPersonsDirectory.filter((cust) => {
      if (!rawQuery) return true;
      const fullName = getPersonDisplayName(cust).toLowerCase();
      const natId = normalizeDigits(cust.national_id || "").toLowerCase();
      const custNum = normalizeDigits(cust.customer_number || "").toLowerCase();
      const primaryPhone = normalizeDigits(cust.phone_number || "").toLowerCase();
      return (
        fullName.includes(rawQuery) ||
        natId.includes(rawQuery) ||
        custNum.includes(rawQuery) ||
        primaryPhone.includes(rawQuery)
      );
    });

    const results = matchedPersons.map((cust) => {
      const existingJudicialCases = judicialCases
        .filter((jc) => jc.customer_id === cust.id)
        .map((jc) => ({
          id: jc.id,
          case_number: jc.case_number,
          archive_number: jc.archive_number,
          status: jc.status,
          status_label: JUDICIAL_CASE_STATUS_LABELS[jc.status] || jc.status,
          court_name: jc.court_name,
          branch_name: jc.branch_name,
          subject: jc.subject,
          application_id: null,
          created_date: jc.created_date,
        }));
      const restriction = getPersonServiceRestrictionSummary(cust, user);
      return {
        customer_id: cust.id,
        customer_number: cust.customer_number,
        customer_name: getPersonDisplayName(cust),
        customer_type: cust.customer_type,
        national_id: cust.national_id,
        phone_number: cust.phone_number,
        phones: cust.phones || [],
        occupation: cust.occupation || "",
        father_name: cust.father_name || "",
        addresses: cust.addresses || [],
        contracts: [],
        existing_judicial_cases: existingJudicialCases,
        service_restriction: restriction,
      };
    });

    res.json(results);
  });

  app.get(["/api/v1/judicial/cases", "/api/v1/judicial/cases/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;

    const preset = String(req.query.preset || "all").trim();
    const statusFilter = String(req.query.status || "").trim();
    const courtFilter = String(req.query.court_name || "").trim().toLowerCase();
    const personNameFilter = normalizeDigits(String(req.query.person_name || ""))
      .trim()
      .toLowerCase();
    const searchFilter = normalizeDigits(String(req.query.search || "")).trim().toLowerCase();
    const dateFrom = String(req.query.date_from || "").trim();
    const dateTo = String(req.query.date_to || "").trim();

    let list = judicialCases.map((c) => serializeJudicialCase(c, user));

    if (preset === "active") {
      list = list.filter((c) => !["closed", "suspended"].includes(c.status));
    } else if (preset === "closed") {
      list = list.filter((c) => c.status === "closed");
    } else if (preset === "upcoming_hearing") {
      list = list.filter((c) => c.upcoming_hearings_count > 0);
    } else if (preset === "overdue_actions") {
      list = list.filter((c) => c.has_overdue_action || c.has_near_deadline);
    } else if (preset === "has_verdict") {
      list = list.filter((c) => c.verdicts_count > 0 || c.status === "verdict_issued");
    } else if (preset === "blocked_persons") {
      list = list.filter((c) => c.is_national_id_blocked);
    }

    if (statusFilter && statusFilter !== "all") {
      list = list.filter((c) => c.status === statusFilter);
    }
    if (courtFilter) {
      list = list.filter(
        (c) =>
          c.court_name.toLowerCase().includes(courtFilter) ||
          c.branch_name.toLowerCase().includes(courtFilter)
      );
    }
    if (personNameFilter) {
      list = list.filter((c) =>
        normalizeDigits(c.customer_name || "")
          .toLowerCase()
          .includes(personNameFilter)
      );
    }
    if (searchFilter) {
      list = list.filter((c) => {
        const hay = normalizeDigits(
          [
            c.case_number,
            c.archive_number || "",
            c.customer_name,
            c.customer_national_id,
            c.customer_phone,
            c.court_name,
            c.branch_name,
            c.subject,
          ].join(" ")
        ).toLowerCase();
        return hay.includes(searchFilter);
      });
    }
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      fromDate.setHours(0, 0, 0, 0);
      const fromMs = fromDate.getTime();
      if (Number.isFinite(fromMs)) {
        list = list.filter((c) => new Date(c.created_date).getTime() >= fromMs);
      }
    }
    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      const toMs = toDate.getTime();
      if (Number.isFinite(toMs)) {
        list = list.filter((c) => new Date(c.created_date).getTime() <= toMs);
      }
    }

    res.json(list);
  });

  app.get(["/api/v1/judicial/cases/:id", "/api/v1/judicial/cases/:id/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const jCase = judicialCases.find((c) => c.id === req.params.id);
    if (!jCase) {
      res.status(404).json({ detail: "پرونده قضایی مورد نظر یافت نشد." });
      return;
    }
    res.json(serializeJudicialCase(jCase, user));
  });

  app.post(["/api/v1/judicial/cases", "/api/v1/judicial/cases/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body || {};
    const customerId = String(body.customer_id || "").trim();
    const cust = judicialPersonsDirectory.find((c) => c.id === customerId) || judicialPersonsDirectory[0];

    const courtName = String(body.court_name || "").trim();
    const branchName = String(body.branch_name || "").trim();
    const subject = String(body.subject || "").trim();
    const description = String(body.description || "").trim();
    const rawCaseNumber = normalizeDigits(body.case_number || "").trim();
    const rawArchiveNumber = normalizeDigits(body.archive_number || "").trim();

    if (!rawCaseNumber || !rawArchiveNumber || !courtName || !branchName || !subject) {
      res.status(400).json({ detail: "تکمیل شماره پرونده، شماره بایگانی، مرجع قضایی، شعبه و موضوع الزامی است." });
      return;
    }

    if (judicialCases.some((c) => c.case_number.toLowerCase() === rawCaseNumber.toLowerCase())) {
      res.status(400).json({ detail: `شماره پرونده قضایی «${rawCaseNumber}» قبلاً ثبت شده است.` });
      return;
    }

    const status: JudicialCaseStatus =
      body.status && body.status in JUDICIAL_CASE_STATUS_LABELS
        ? body.status
        : "in_progress";
    const now = new Date().toISOString();
    const createdDate = body.created_date ? new Date(body.created_date).toISOString() : now;

    const newCase: JudicialCaseRecord = {
      id: "jcase-" + crypto.randomUUID(),
      case_number: rawCaseNumber,
      archive_number: rawArchiveNumber,
      customer_id: cust.id,
      application_id: null,
      court_name: courtName,
      branch_name: branchName,
      subject,
      description,
      created_date: createdDate,
      status,
      assigned_to: user.id,
      internal_notes: String(body.internal_notes || "").trim(),
      created_by: user.id,
      created_by_username: user.username,
      created_at: now,
      updated_at: now,
    };

    judicialCases.unshift(newCase);
    const actorName = `${user.first_name} ${user.last_name}`.trim() || user.username;
    judicialCaseEvents.unshift({
      id: "jev-" + crypto.randomUUID(),
      judicial_case_id: newCase.id,
      event_type: "case_created",
      title: `تشکیل پرونده قضایی ${newCase.case_number} (بایگانی ${newCase.archive_number})`,
      detail: `پرونده قضایی برای «${getPersonDisplayName(cust)}» در «${newCase.court_name} - ${newCase.branch_name}» ثبت شد.`,
      actor_username: user.username,
      actor_name: actorName,
      created_at: now,
    });

    recordSecurityLog(
      user,
      "judicial_case_created",
      `پرونده قضایی ${newCase.case_number} (${getPersonDisplayName(cust)})`,
      `تشکیل پرونده قضایی با شماره بایگانی «${newCase.archive_number}» و موضوع «${newCase.subject}».`
    );

    res.status(201).json(serializeJudicialCase(newCase, user));
  });

  app.patch(["/api/v1/judicial/cases/:id", "/api/v1/judicial/cases/:id/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const jCase = judicialCases.find((c) => c.id === req.params.id);
    if (!jCase) {
      res.status(404).json({ detail: "پرونده قضایی پیدا نشد." });
      return;
    }

    const body = req.body || {};
    const prevStatus = jCase.status;
    const now = new Date().toISOString();
    const actorName = `${user.first_name} ${user.last_name}`.trim() || user.username;

    if (body.case_number !== undefined) {
      const nextCaseNumber = normalizeDigits(String(body.case_number || "")).trim();
      if (nextCaseNumber) jCase.case_number = nextCaseNumber;
    }
    if (body.archive_number !== undefined) {
      const nextArchive = normalizeDigits(String(body.archive_number || "")).trim();
      if (nextArchive) jCase.archive_number = nextArchive;
    }
    if (body.court_name !== undefined && String(body.court_name).trim()) {
      jCase.court_name = String(body.court_name).trim();
    }
    if (body.branch_name !== undefined && String(body.branch_name).trim()) {
      jCase.branch_name = String(body.branch_name).trim();
    }
    if (body.subject !== undefined && String(body.subject).trim()) {
      jCase.subject = String(body.subject).trim();
    }
    if (body.description !== undefined) {
      jCase.description = String(body.description).trim();
    }
    if (body.internal_notes !== undefined) {
      jCase.internal_notes = String(body.internal_notes).trim();
    }
    if (body.status && body.status in JUDICIAL_CASE_STATUS_LABELS && body.status !== prevStatus) {
      jCase.status = body.status as JudicialCaseStatus;
      judicialCaseEvents.unshift({
        id: "jev-" + crypto.randomUUID(),
        judicial_case_id: jCase.id,
        event_type: "status_changed",
        title: `تغییر وضعیت پرونده به «${JUDICIAL_CASE_STATUS_LABELS[jCase.status]}»`,
        detail:
          String(body.status_note || "").trim() ||
          `وضعیت پرونده از «${JUDICIAL_CASE_STATUS_LABELS[prevStatus]}» به «${
            JUDICIAL_CASE_STATUS_LABELS[jCase.status]
          }» تغییر یافت.`,
        actor_username: user.username,
        actor_name: actorName,
        created_at: now,
      });
    } else {
      judicialCaseEvents.unshift({
        id: "jev-" + crypto.randomUUID(),
        judicial_case_id: jCase.id,
        event_type: "case_updated",
        title: "به‌روزرسانی مشخصات و یادداشت‌های پرونده",
        detail: "اطلاعات پرونده قضایی به‌روزرسانی شد.",
        actor_username: user.username,
        actor_name: actorName,
        created_at: now,
      });
    }

    jCase.updated_at = now;
    recordSecurityLog(
      user,
      "judicial_case_updated",
      `پرونده قضایی ${jCase.case_number}`,
      `به‌روزرسانی پرونده قضایی (وضعیت فعلی: ${JUDICIAL_CASE_STATUS_LABELS[jCase.status]}).`
    );

    res.json(serializeJudicialCase(jCase, user));
  });

  app.delete(["/api/v1/judicial/cases/:id", "/api/v1/judicial/cases/:id/"], (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const idx = judicialCases.findIndex((c) => c.id === req.params.id);
    if (idx < 0) {
      res.status(404).json({ detail: "پرونده قضایی پیدا نشد." });
      return;
    }
    const removed = judicialCases[idx];
    judicialCases.splice(idx, 1);
    recordSecurityLog(
      user,
      "judicial_case_deleted",
      `پرونده قضایی ${removed.case_number}`,
      `پرونده قضایی ${removed.case_number} حذف شد.`
    );
    res.json({ detail: `پرونده قضایی ${removed.case_number} حذف شد.` });
  });

  app.post(
    ["/api/v1/judicial/cases/:id/hearings", "/api/v1/judicial/cases/:id/hearings/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const jCase = judicialCases.find((c) => c.id === req.params.id);
      if (!jCase) {
        res.status(404).json({ detail: "پرونده قضایی پیدا نشد." });
        return;
      }
      const body = req.body || {};
      const hearingAtRaw = String(body.hearing_at || "").trim();
      const hearingTime = normalizeDigits(body.hearing_time || "10:00").trim();
      const subject = String(body.subject || "").trim();
      if (!hearingAtRaw || !subject) {
        res.status(400).json({ detail: "تاریخ برگزاری و موضوع جلسه دادگاه الزامی است." });
        return;
      }
      const baseDate = new Date(hearingAtRaw);
      const [hh, mm] = hearingTime.split(":").map((n) => Number(n));
      if (Number.isFinite(hh) && Number.isFinite(mm)) {
        baseDate.setHours(hh, mm, 0, 0);
      }

      const now = new Date().toISOString();
      const hearing: JudicialHearingRecord = {
        id: "jhear-" + crypto.randomUUID(),
        judicial_case_id: jCase.id,
        hearing_at: baseDate.toISOString(),
        hearing_time: hearingTime,
        court_location: String(body.court_location || jCase.court_name).trim(),
        branch_name: String(body.branch_name || jCase.branch_name).trim(),
        subject,
        required_actions: String(body.required_actions || "").trim(),
        status: (body.status as JudicialHearingStatus) || "scheduled",
        outcome_notes: String(body.outcome_notes || "").trim(),
        postponed_to_hearing_id: null,
        created_by_username: user.username,
        created_at: now,
        updated_at: now,
      };
      judicialHearings.push(hearing);
      if (jCase.status === "in_progress" || jCase.status === "awaiting_notice") {
        jCase.status = "has_hearing";
      }
      jCase.updated_at = now;

      const actorName = `${user.first_name} ${user.last_name}`.trim() || user.username;
      judicialCaseEvents.unshift({
        id: "jev-" + crypto.randomUUID(),
        judicial_case_id: jCase.id,
        event_type: "hearing_added",
        title: `ثبت جلسه دادگاه (${hearing.subject})`,
        detail: `جلسه دادگاه در «${hearing.court_location} - ${hearing.branch_name}» ساعت ${hearing.hearing_time} ثبت شد.`,
        actor_username: user.username,
        actor_name: actorName,
        created_at: now,
      });

      res.status(201).json(serializeJudicialCase(jCase, user));
    }
  );

  app.patch(
    ["/api/v1/judicial/hearings/:hearingId", "/api/v1/judicial/hearings/:hearingId/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const hearing = judicialHearings.find((h) => h.id === req.params.hearingId);
      if (!hearing) {
        res.status(404).json({ detail: "جلسه دادگاه پیدا نشد." });
        return;
      }
      const jCase = judicialCases.find((c) => c.id === hearing.judicial_case_id);
      if (!jCase) {
        res.status(404).json({ detail: "پرونده قضایی مرتبط پیدا نشد." });
        return;
      }

      const body = req.body || {};
      const now = new Date().toISOString();
      const actorName = `${user.first_name} ${user.last_name}`.trim() || user.username;

      if (body.hearing_time !== undefined) {
        hearing.hearing_time = normalizeDigits(body.hearing_time).trim() || hearing.hearing_time;
      }
      if (body.hearing_at !== undefined && String(body.hearing_at).trim()) {
        const nextDate = new Date(String(body.hearing_at).trim());
        if (Number.isFinite(nextDate.getTime())) {
          const [hh, mm] = hearing.hearing_time.split(":").map((n) => Number(n));
          if (Number.isFinite(hh) && Number.isFinite(mm)) {
            nextDate.setHours(hh, mm, 0, 0);
          }
          hearing.hearing_at = nextDate.toISOString();
        }
      }
      if (body.court_location !== undefined) hearing.court_location = String(body.court_location).trim();
      if (body.branch_name !== undefined) hearing.branch_name = String(body.branch_name).trim();
      if (body.subject !== undefined && String(body.subject).trim()) hearing.subject = String(body.subject).trim();
      if (body.required_actions !== undefined) hearing.required_actions = String(body.required_actions).trim();
      if (body.outcome_notes !== undefined) hearing.outcome_notes = String(body.outcome_notes).trim();

      if (body.status === "postponed" && body.new_hearing_at) {
        hearing.status = "postponed";
        const newTime = normalizeDigits(body.new_hearing_time || hearing.hearing_time).trim();
        const newDate = new Date(String(body.new_hearing_at).trim());
        const [hh, mm] = newTime.split(":").map((n) => Number(n));
        if (Number.isFinite(hh) && Number.isFinite(mm)) {
          newDate.setHours(hh, mm, 0, 0);
        }
        const replacementHearing: JudicialHearingRecord = {
          id: "jhear-" + crypto.randomUUID(),
          judicial_case_id: jCase.id,
          hearing_at: newDate.toISOString(),
          hearing_time: newTime,
          court_location: hearing.court_location,
          branch_name: hearing.branch_name,
          subject: `${hearing.subject} (تجدید وقت)`,
          required_actions: String(body.required_actions ?? hearing.required_actions).trim(),
          status: "scheduled",
          outcome_notes: "",
          postponed_to_hearing_id: null,
          created_by_username: user.username,
          created_at: now,
          updated_at: now,
        };
        hearing.postponed_to_hearing_id = replacementHearing.id;
        judicialHearings.push(replacementHearing);
      } else if (body.status && body.status in JUDICIAL_HEARING_STATUS_LABELS) {
        hearing.status = body.status as JudicialHearingStatus;
      }

      hearing.updated_at = now;
      jCase.updated_at = now;
      res.json(serializeJudicialCase(jCase, user));
    }
  );

  app.post(
    ["/api/v1/judicial/cases/:id/notices", "/api/v1/judicial/cases/:id/notices/"],
    upload.single("file"),
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const jCase = judicialCases.find((c) => c.id === req.params.id);
      if (!jCase) {
        res.status(404).json({ detail: "پرونده قضایی پیدا نشد." });
        return;
      }
      const body = req.body || {};
      const noticeNumber = normalizeDigits(body.notice_number || "").trim();
      const subject = String(body.subject || "").trim();
      if (!noticeNumber || !subject) {
        res.status(400).json({ detail: "شماره ابلاغیه و موضوع ابلاغیه الزامی است." });
        return;
      }
      const now = new Date().toISOString();
      const notice: JudicialNoticeRecord = {
        id: "jnot-" + crypto.randomUUID(),
        judicial_case_id: jCase.id,
        notice_number: noticeNumber,
        issued_at: body.issued_at ? new Date(body.issued_at).toISOString() : now,
        received_at: body.received_at ? new Date(body.received_at).toISOString() : now,
        action_deadline_at: body.action_deadline_at
          ? new Date(body.action_deadline_at).toISOString()
          : null,
        action_completed: Boolean(body.action_completed === true || body.action_completed === "true"),
        subject,
        description: String(body.description || "").trim(),
        scan_filename: req.file ? req.file.originalname : body.scan_filename || null,
        scan_content_type: req.file ? req.file.mimetype : null,
        scan_size_bytes: req.file ? req.file.size : null,
        scan_buffer: req.file ? req.file.buffer : undefined,
        created_by_username: user.username,
        created_at: now,
        updated_at: now,
      };
      judicialNotices.unshift(notice);
      jCase.updated_at = now;
      res.status(201).json(serializeJudicialCase(jCase, user));
    }
  );

  app.patch(
    ["/api/v1/judicial/notices/:noticeId", "/api/v1/judicial/notices/:noticeId/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const notice = judicialNotices.find((n) => n.id === req.params.noticeId);
      if (!notice) {
        res.status(404).json({ detail: "ابلاغیه پیدا نشد." });
        return;
      }
      const jCase = judicialCases.find((c) => c.id === notice.judicial_case_id);
      if (!jCase) {
        res.status(404).json({ detail: "پرونده قضایی پیدا نشد." });
        return;
      }
      const body = req.body || {};
      if (body.action_completed !== undefined) notice.action_completed = Boolean(body.action_completed);
      if (body.subject !== undefined && String(body.subject).trim()) notice.subject = String(body.subject).trim();
      if (body.description !== undefined) notice.description = String(body.description).trim();
      if (body.action_deadline_at !== undefined) {
        notice.action_deadline_at = body.action_deadline_at
          ? new Date(body.action_deadline_at).toISOString()
          : null;
      }
      const now = new Date().toISOString();
      notice.updated_at = now;
      jCase.updated_at = now;
      res.json(serializeJudicialCase(jCase, user));
    }
  );

  app.get(
    [
      "/api/v1/judicial/notices/:noticeId/download",
      "/api/v1/judicial/notices/:noticeId/download/",
    ],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const notice = judicialNotices.find((n) => n.id === req.params.noticeId);
      if (!notice) {
        res.status(404).json({ detail: "ابلاغیه پیدا نشد." });
        return;
      }
      const filename = notice.scan_filename || `notice-${notice.notice_number}.pdf`;
      const content =
        notice.scan_buffer ||
        Buffer.from(
          `Judicial Notice Scan\nNotice Number: ${notice.notice_number}\nSubject: ${notice.subject}\nDescription: ${notice.description}`,
          "utf-8"
        );
      res.setHeader("Content-Type", notice.scan_content_type || "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}"`);
      res.send(content);
    }
  );

  app.post(
    ["/api/v1/judicial/cases/:id/documents", "/api/v1/judicial/cases/:id/documents/"],
    upload.single("file"),
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const jCase = judicialCases.find((c) => c.id === req.params.id);
      if (!jCase) {
        res.status(404).json({ detail: "پرونده قضایی پیدا نشد." });
        return;
      }
      const body = req.body || {};
      const title = String(body.title || "").trim();
      if (!title) {
        res.status(400).json({ detail: "عنوان مدرک الزامی است." });
        return;
      }
      const category: JudicialDocCategory =
        body.doc_category && body.doc_category in JUDICIAL_DOC_CATEGORY_LABELS
          ? body.doc_category
          : "other";
      const replacesId = body.replaces_document_id ? String(body.replaces_document_id).trim() : null;
      const replacedDoc = replacesId
        ? judicialDocuments.find((d) => d.id === replacesId)
        : undefined;

      const now = new Date().toISOString();
      const actorName = `${user.first_name} ${user.last_name}`.trim() || user.username;
      const docNum = `JDOC-1405-00${judicialDocuments.length + 1}`;
      const fileBuffer = req.file
        ? req.file.buffer
        : Buffer.from(`Judicial Document: ${title} (${docNum})`, "utf-8");

      const newDoc: JudicialDocumentRecord = {
        id: "jdoc-" + crypto.randomUUID(),
        judicial_case_id: jCase.id,
        document_number: docNum,
        title,
        doc_category: category,
        description: String(body.description || "").trim(),
        original_filename: req.file
          ? req.file.originalname
          : String(body.original_filename || `${docNum}.pdf`),
        content_type: req.file ? req.file.mimetype : "application/pdf",
        size_bytes: req.file ? req.file.size : fileBuffer.length,
        replaces_document_id: replacedDoc ? replacedDoc.id : null,
        replaces_document_number: replacedDoc ? replacedDoc.document_number : null,
        uploaded_by: user.id,
        uploaded_by_username: user.username,
        uploaded_by_name: actorName,
        created_at: now,
        updated_at: now,
        buffer: fileBuffer,
      };
      judicialDocuments.unshift(newDoc);
      jCase.updated_at = now;
      res.status(201).json(serializeJudicialCase(jCase, user));
    }
  );

  app.get(
    [
      "/api/v1/judicial/documents/:docId/download",
      "/api/v1/judicial/documents/:docId/download/",
    ],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const doc = judicialDocuments.find((d) => d.id === req.params.docId);
      if (!doc) {
        res.status(404).json({ detail: "مدرک پیدا نشد." });
        return;
      }
      const inline = String(req.query.inline || "") === "1";
      const content =
        doc.buffer ||
        Buffer.from(
          `Judicial Document: ${doc.document_number}\nTitle: ${doc.title}\nDescription: ${doc.description}`,
          "utf-8"
        );
      res.setHeader("Content-Type", doc.content_type || "application/octet-stream");
      res.setHeader(
        "Content-Disposition",
        `${inline ? "inline" : "attachment"}; filename="${encodeURIComponent(doc.original_filename)}"`
      );
      res.send(content);
    }
  );

  app.delete(
    ["/api/v1/judicial/documents/:docId", "/api/v1/judicial/documents/:docId/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const idx = judicialDocuments.findIndex((d) => d.id === req.params.docId);
      if (idx < 0) {
        res.status(404).json({ detail: "مدرک مورد نظر پیدا نشد." });
        return;
      }
      const removed = judicialDocuments[idx];
      judicialDocuments.splice(idx, 1);
      const jCase = judicialCases.find((c) => c.id === removed.judicial_case_id);
      recordSecurityLog(
        user,
        "judicial_document_deleted",
        `مدرک ${removed.document_number} (${removed.title})`,
        `حذف مدرک قضایی از پرونده ${jCase?.case_number || removed.judicial_case_id}.`
      );
      res.json(jCase ? serializeJudicialCase(jCase, user) : { detail: "مدرک حذف شد." });
    }
  );

  app.post(
    ["/api/v1/judicial/cases/:id/verdicts", "/api/v1/judicial/cases/:id/verdicts/"],
    upload.single("file"),
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const jCase = judicialCases.find((c) => c.id === req.params.id);
      if (!jCase) {
        res.status(404).json({ detail: "پرونده قضایی پیدا نشد." });
        return;
      }
      const body = req.body || {};
      const verdictNumber = normalizeDigits(body.verdict_number || "").trim();
      const summary = String(body.summary || "").trim();
      if (!verdictNumber || !summary) {
        res.status(400).json({ detail: "شماره دادنامه و مفاد حکم الزامی است." });
        return;
      }

      const finality: JudicialVerdictFinality =
        body.finality_status && body.finality_status in JUDICIAL_VERDICT_FINALITY_LABELS
          ? body.finality_status
          : "preliminary";
      const now = new Date().toISOString();
      const actorName = `${user.first_name} ${user.last_name}`.trim() || user.username;

      const verdict: JudicialVerdictRecord = {
        id: "jverd-" + crypto.randomUUID(),
        judicial_case_id: jCase.id,
        verdict_number: verdictNumber,
        issued_at: body.issued_at ? new Date(body.issued_at).toISOString() : now,
        issuing_court: String(body.issuing_court || `${jCase.court_name} - ${jCase.branch_name}`).trim(),
        finality_status: finality,
        appeal_deadline_at: body.appeal_deadline_at
          ? new Date(body.appeal_deadline_at).toISOString()
          : null,
        execution_date: body.execution_date
          ? new Date(body.execution_date).toISOString()
          : null,
        summary,
        notes: String(body.notes || "").trim(),
        scan_filename: req.file ? req.file.originalname : body.scan_filename || null,
        scan_content_type: req.file ? req.file.mimetype : null,
        scan_size_bytes: req.file ? req.file.size : null,
        scan_buffer: req.file ? req.file.buffer : undefined,
        recorded_by_username: user.username,
        recorded_by_name: actorName,
        created_at: now,
        updated_at: now,
      };
      judicialVerdicts.unshift(verdict);
      if (body.next_case_status && body.next_case_status in JUDICIAL_CASE_STATUS_LABELS) {
        jCase.status = body.next_case_status as JudicialCaseStatus;
      } else if (!["in_execution", "closed"].includes(jCase.status)) {
        jCase.status = "verdict_issued";
      }
      jCase.updated_at = now;
      res.status(201).json(serializeJudicialCase(jCase, user));
    }
  );

  app.get(
    [
      "/api/v1/judicial/verdicts/:verdictId/download",
      "/api/v1/judicial/verdicts/:verdictId/download/",
    ],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const verdict = judicialVerdicts.find((v) => v.id === req.params.verdictId);
      if (!verdict) {
        res.status(404).json({ detail: "دادنامه پیدا نشد." });
        return;
      }
      const filename = verdict.scan_filename || `dadnameh-${verdict.verdict_number}.pdf`;
      const content =
        verdict.scan_buffer ||
        Buffer.from(
          `Court Verdict Scan\nVerdict Number: ${verdict.verdict_number}\nCourt: ${verdict.issuing_court}\nSummary: ${verdict.summary}`,
          "utf-8"
        );
      res.setHeader("Content-Type", verdict.scan_content_type || "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}"`);
      res.send(content);
    }
  );

  app.post(
    [
      "/api/v1/judicial/cases/:id/service-blocks",
      "/api/v1/judicial/cases/:id/service-blocks/",
    ],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const jCase = judicialCases.find((c) => c.id === req.params.id);
      if (!jCase) {
        res.status(404).json({ detail: "پرونده قضایی پیدا نشد." });
        return;
      }
      const cust = judicialPersonsDirectory.find((c) => c.id === jCase.customer_id);
      if (!cust) {
        res.status(400).json({ detail: "شخص مرتبط با پرونده قضایی یافت نشد." });
        return;
      }

      const body = req.body || {};
      const reason = String(body.reason || "").trim();
      const description = String(body.description || "").trim();
      if (!reason) {
        res.status(400).json({ detail: "وارد کردن علت و توضیح مسدودسازی کد ملی الزامی است." });
        return;
      }

      const rawScopes = Array.isArray(body.scope) ? body.scope : ["all"];
      const validScopes = rawScopes.filter((s: string) =>
        ["all", "loan_contract", "guarantor", "financial_services"].includes(s)
      ) as ServiceBlockScope[];
      const scopes: ServiceBlockScope[] = validScopes.length > 0 ? validScopes : ["all"];

      const durationType: "indefinite" | "temporary" =
        body.duration_type === "temporary" ? "temporary" : "indefinite";
      const expiresAt =
        durationType === "temporary" && body.expires_at
          ? new Date(body.expires_at).toISOString()
          : null;

      const now = new Date().toISOString();
      const actorName = `${user.first_name} ${user.last_name}`.trim() || user.username;
      nationalIdServiceBlocks.forEach((b) => {
        if (b.is_active && normalizeDigits(b.national_id) === normalizeDigits(cust.national_id)) {
          b.is_active = false;
          b.unblocked_at = now;
          b.unblocked_by = user.id;
          b.unblocked_by_username = user.username;
          b.unblocked_by_name = actorName;
          b.unblock_reason = "جایگزینی با حکم مسدودیت جدید";
        }
      });

      const newBlock: NationalIdServiceBlockRecord = {
        id: "sblk-" + crypto.randomUUID(),
        judicial_case_id: jCase.id,
        customer_id: cust.id,
        national_id: cust.national_id,
        is_active: true,
        scope: scopes,
        duration_type: durationType,
        expires_at: expiresAt,
        reason,
        description,
        blocked_by: user.id,
        blocked_by_username: user.username,
        blocked_by_name: actorName,
        blocked_at: now,
        unblocked_by: null,
        unblocked_by_username: null,
        unblocked_by_name: null,
        unblocked_at: null,
        unblock_reason: null,
      };
      nationalIdServiceBlocks.unshift(newBlock);
      jCase.updated_at = now;

      recordSecurityLog(
        user,
        "service_blocked",
        `${getPersonDisplayName(cust)} (کد ملی ${cust.national_id})`,
        `مسدودسازی خدمات کد ملی در پرونده ${jCase.case_number} — علت: ${reason}`
      );

      res.status(201).json(serializeJudicialCase(jCase, user));
    }
  );

  app.post(
    [
      "/api/v1/judicial/service-blocks/:blockId/unblock",
      "/api/v1/judicial/service-blocks/:blockId/unblock/",
    ],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const block = nationalIdServiceBlocks.find((b) => b.id === req.params.blockId);
      if (!block) {
        res.status(404).json({ detail: "رکورد مسدودیت پیدا نشد." });
        return;
      }
      const unblockReason = String(req.body?.unblock_reason || "").trim();
      if (!unblockReason) {
        res.status(400).json({ detail: "ثبت علت و توضیحات لغو مسدودیت الزامی است." });
        return;
      }

      const now = new Date().toISOString();
      const actorName = `${user.first_name} ${user.last_name}`.trim() || user.username;
      block.is_active = false;
      block.unblocked_by = user.id;
      block.unblocked_by_username = user.username;
      block.unblocked_by_name = actorName;
      block.unblocked_at = now;
      block.unblock_reason = unblockReason;

      const jCase = judicialCases.find((c) => c.id === block.judicial_case_id);
      const cust = judicialPersonsDirectory.find((c) => c.id === block.customer_id);
      if (jCase) {
        jCase.updated_at = now;
      }

      recordSecurityLog(
        user,
        "service_unblocked",
        `${getPersonDisplayName(cust)} (کد ملی ${block.national_id})`,
        `لغو مسدودیت خدمات کد ملی در پرونده ${jCase?.case_number || "—"} — علت: ${unblockReason}`
      );

      res.json(
        jCase ? serializeJudicialCase(jCase, user) : { detail: "مسدودیت کد ملی لغو شد.", block }
      );
    }
  );

  // ==========================================================================
  // سامانه جامع هوشمند کارشناس رسمی روابط کار، تأمین اجتماعی و حوادث ناشی از کار
  // REST Endpoints + Hybrid AI Server-Side PII-Masked Enrichment (@google/genai)
  // ==========================================================================

  let laborAppraisalCasesStore: LaborAppraisalCase[] = [...INITIAL_LABOR_APPRAISAL_CASES];
  let statutoryWageTablesStore: StatutoryWageYearRow[] = [...INITIAL_STATUTORY_WAGE_TABLES];
  let temporalLegalKbStore: TemporalLegalEntry[] = [...INITIAL_LEGAL_KNOWLEDGE_BASE];
  let experienceKbStore: AnonymizedExperienceEntry[] = [...INITIAL_EXPERIENCE_KB];

  app.get(
    ["/api/v1/labor-appraisal/bootstrap", "/api/v1/labor-appraisal/bootstrap/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      res.json({
        cases: laborAppraisalCasesStore,
        wage_tables: statutoryWageTablesStore,
        legal_kb: temporalLegalKbStore,
        experience_kb: experienceKbStore,
      });
    }
  );

  app.post(
    ["/api/v1/labor-appraisal/cases", "/api/v1/labor-appraisal/cases/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = req.body || {};
      const now = new Date().toISOString();
      const templateCase = laborAppraisalCasesStore[0];
      const newCase: LaborAppraisalCase = {
        id: "lcase-" + Date.now(),
        case_code: String(body.case_code || "1405-LAB-" + Math.floor(10000 + Math.random() * 89999)),
        archive_number: String(body.archive_number || "05-" + Math.floor(10000 + Math.random() * 89999)),
        title: String(body.title || "پرونده کارشناسی مطالبات کارگری و حادثه"),
        case_category: body.case_category || "comprehensive",
        status: "ready_for_opinion",
        created_at: now,
        updated_at: now,
        worker_name: String(body.worker_name || "کارگر شاکی"),
        worker_national_id: String(body.worker_national_id || "0012345678"),
        worker_father_name: String(body.worker_father_name || "—"),
        worker_phone: String(body.worker_phone || "09120000000"),
        worker_job_title: String(body.worker_job_title || "کارگر فنی"),
        worker_marital_status: "married",
        worker_children_count: 1,
        employer_name: String(body.employer_name || "شرکت کارفرما"),
        employer_national_or_reg_id: String(body.employer_national_or_reg_id || "10100000000"),
        employer_workshop_code: String(body.employer_workshop_code || "0055443322"),
        employer_address: String(body.employer_address || "تهران"),
        referring_authority: String(
          body.referring_authority || "هیأت حل اختلاف اداره تعاون، کار و رفاه اجتماعی"
        ),
        referral_number: String(body.referral_number || "1405/100"),
        referral_date: String(body.referral_date || "۱۴۰۵/۰۹/۱۰"),
        referral_subject: String(
          body.referral_subject ||
            "محاسبه مطالبات مزدی، سنوات، حق اشعه، حق بیمه ماده ۱۴۸ و بررسی حادثه ناشی از کار"
        ),
        claimed_start_date: String(body.claimed_start_date || "۱۴۰۲/۰۱/۰۱"),
        claimed_end_date: String(body.claimed_end_date || "۱۴۰۴/۱۲/۲۹"),
        termination_type: "contract_expiry",
        worker_statements: String(
          body.worker_statements ||
            "مطالبه حقوق، مزایا، سنوات، اضافه‌کاری و حق بیمه بر اساس کارکرد واقعی."
        ),
        employer_statements: String(
          body.employer_statements || "پرداخت حقوق بر اساس توافق قراردادی."
        ),
        expert_license_number:
          "پروانه کارشناسی رسمی دادگستری شماره ۱۴۸۹۲ — رشته روابط کار و حفاظت فنی",
        documents: templateCase ? [...templateCase.documents.slice(0, 2)] : [],
        claim_periods: templateCase ? [...templateCase.claim_periods.slice(-2)] : [],
      };
      laborAppraisalCasesStore.unshift(newCase);
      res.status(201).json(newCase);
    }
  );

  app.put(
    ["/api/v1/labor-appraisal/cases/:caseId", "/api/v1/labor-appraisal/cases/:caseId/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const idx = laborAppraisalCasesStore.findIndex((c) => c.id === req.params.caseId);
      if (idx < 0) {
        res.status(404).json({ detail: "پرونده کارشناسی یافت نشد." });
        return;
      }
      const updated: LaborAppraisalCase = {
        ...laborAppraisalCasesStore[idx],
        ...req.body,
        id: laborAppraisalCasesStore[idx].id,
        updated_at: new Date().toISOString(),
      };
      laborAppraisalCasesStore[idx] = updated;
      res.json(updated);
    }
  );

  app.put(
    ["/api/v1/labor-appraisal/wage-tables/:year", "/api/v1/labor-appraisal/wage-tables/:year/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const yearNum = Number(req.params.year);
      const idx = statutoryWageTablesStore.findIndex((w) => w.year === yearNum);
      if (idx >= 0) {
        statutoryWageTablesStore[idx] = {
          ...statutoryWageTablesStore[idx],
          ...req.body,
          year: yearNum,
        };
      } else {
        statutoryWageTablesStore.push({ ...req.body, year: yearNum });
        statutoryWageTablesStore.sort((a, b) => a.year - b.year);
      }
      res.json({ wage_tables: statutoryWageTablesStore });
    }
  );

  app.post(
    ["/api/v1/labor-appraisal/legal-kb", "/api/v1/labor-appraisal/legal-kb/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const entry = req.body as TemporalLegalEntry;
      temporalLegalKbStore.unshift(entry);
      res.status(201).json(entry);
    }
  );

  app.post(
    ["/api/v1/labor-appraisal/experience-kb", "/api/v1/labor-appraisal/experience-kb/"],
    (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;
      const entry = req.body as AnonymizedExperienceEntry;
      experienceKbStore.unshift(entry);
      res.status(201).json(entry);
    }
  );

  // Hybrid AI Enrichment Endpoint (Server-Side @google/genai with PII Masking & Zero Numeric Mutation)
  app.post(
    ["/api/v1/labor-appraisal/ai-enrich", "/api/v1/labor-appraisal/ai-enrich/"],
    async (req, res) => {
      const user = requireAuth(req, res);
      if (!user) return;

      const maskedDraftText = String(req.body?.masked_draft_text || "").trim();
      const replacements = Array.isArray(req.body?.replacements) ? req.body.replacements : [];
      const mode = String(req.body?.mode || "worker_petition_brief");

      if (!maskedDraftText) {
        res.status(400).json({ detail: "متن پیش‌نویس ناشناس‌شده ارسال نشده است." });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          detail:
            "کلید GEMINI_API_KEY در محیط سرور تنظیم نشده است. لطفاً از پنل Settings > Secrets کلید را بررسی کنید؛ موتور استدلالگر داخلی به صورت کامل فعال است.",
        });
        return;
      }

      try {
        const ai = new GoogleGenAI({
          apiKey: process.env.GEMINI_API_KEY,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build",
            },
          },
        });

        const systemInstruction =
          "شما کارشناس ارشد رسمی دادگستری در رشته روابط کار، تأمین اجتماعی و حوادث ناشی از کار در ایران هستید. " +
          "وظیفه شما غنی‌سازی ادبیات حقوقی و قضایی متن پیش‌نویس زیر به زبان فارسی رسمی و متقن دادگستری است. " +
          "قواعد مطلق و غیرقابل تخطی:\n" +
          "۱. مطلقاً هیچ عدد، مبلغ ریالی، درصد تقصیر، سال، تاریخ یا فرمول محاسبه‌شده توسط موتور ریاضی را تغییر ندهید.\n" +
          "۲. مطلقاً هیچ ماده قانونی یا رأی دیوان جعلی اضافه نکنید و فقط به مواد قانونی و آیین‌نامه‌های موجود در متن استناد کنید.\n" +
          "۳. توکن‌های ناشناس‌ساز هویتی که داخل کروشه هستند (مانند [کارگر_شاکی]، [کارفرما_خوانده]، [شماره_پرونده]، [کد_کارگاه_بیمه]) را دقیقاً با همان املا حفظ کنید تا سرور پس از دریافت پاسخ، آنها را بازنگشت دهد.\n" +
          "۴. تفکیک چهارگانه میان «مفروضات مستند»، «اظهارات طرفین»، «یافته‌های محاسباتی و سببیت» و «نتیجه‌گیری نهایی» را حفظ کنید.";

        const prompt =
          mode === "worker_petition_brief"
            ? `متن پیش‌نویس لایحه دفاعیه کارگر شاکی زیر را با حفظ تمام اعداد، جداول، مواد قانونی و توکن‌های داخل کروشه، از نظر استدلال حقوقی و بلاغت قضایی غنی‌سازی و بازنویسی کن:\n\n${maskedDraftText}`
            : `متن پیش‌نویس نظریه رسمی کارشناس دادگستری زیر را با حفظ تمام اعداد، درصدهای سببیت، مواد قانونی و توکن‌های داخل کروشه، از نظر ادبیات رسمی کارشناسی دادگستری غنی‌سازی و بازنویسی کن:\n\n${maskedDraftText}`;

        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: prompt,
          config: {
            systemInstruction,
          },
        });

        const rawAiText = (response.text || "").trim();
        if (!rawAiText) {
          res.status(502).json({ detail: "پاسخی از مدل هوش مصنوعی دریافت نشد." });
          return;
        }

        const unmaskedFinalText = unmaskPiiFromExternalAi(rawAiText, replacements);
        res.json({
          enriched_text: unmaskedFinalText,
          masked_sent_preview: maskedDraftText,
        });
      } catch (err: any) {
        const msg = err?.message || "خطا در فراخوانی سرویس هوش مصنوعی خارجی.";
        res.status(500).json({
          detail: `خطا در سرویس هوش مصنوعی خارجی: ${msg}`,
        });
      }
    }
  );

  // Vite middleware for development or static serving for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Appraisal Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
