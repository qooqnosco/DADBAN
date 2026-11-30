import React, { useEffect, useMemo, useState } from "react";
import DatePickerRaw from "react-multi-date-picker";
import DateObjectRaw from "react-date-object";
import persianRaw from "react-date-object/calendars/persian";
import persianFaRaw from "react-date-object/locales/persian_fa";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  SearchableCombobox,
  formatNumericInputWithCommas,
  normalizeToEnglishDigits,
  stripNumericCommas,
  toPersianDigits,
} from "./ToolsWidgetsModule";
import {
  SortableTh,
  applyTableSort,
  compareBool,
  compareCodeOrNumber,
  compareDate,
  compareNumeric,
  comparePersianText,
  useTableSort,
} from "./tableSort";
import {
  CompactExportActionButtons,
  PriorityBadgeCell,
  PriorityFilterValue,
  PriorityInfo,
  PriorityLevel,
  PriorityQuickFilterBar,
  PrioritySortableFilterTh,
  exportStyledExcelXlsx,
  exportStyledPdfReport,
  getPriorityLabel,
  getPriorityRank,
  printStyledTableReport,
} from "./excelExportAndPriorityFilter";

function unwrapCjsDefault(mod: any): any {
  let cur = mod;
  while (
    cur &&
    typeof cur === "object" &&
    "default" in cur &&
    cur.default !== undefined &&
    cur.default !== cur
  ) {
    cur = cur.default;
  }
  return cur;
}
const DatePicker: any = unwrapCjsDefault(DatePickerRaw);
const DateObject: any = unwrapCjsDefault(DateObjectRaw);
const persian: any = unwrapCjsDefault(persianRaw);
const persian_fa: any = unwrapCjsDefault(persianFaRaw);

export type JudicialCaseStatus =
  | "in_progress"
  | "awaiting_notice"
  | "has_hearing"
  | "awaiting_verdict"
  | "verdict_issued"
  | "in_execution"
  | "closed"
  | "suspended";

export const JUDICIAL_STATUS_LABELS: Record<JudicialCaseStatus, string> = {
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
  contract: "قراردادها",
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
  all: "همه خدمات شرکت (مسدودیت سراسری)",
  loan_contract: "ثبت پرونده تسهیلاتی و ایجاد قرارداد جدید",
  guarantor: "ثبت به عنوان ضامن در پرونده سایر مشتریان",
  financial_services: "صدور رسید مالی، ضمانت‌نامه و خدمات کاتالوگ",
};

export interface JudicialHearingItem {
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
  // Enriched fields on dashboard calendar/reminders
  case_number?: string;
  case_subject?: string;
  customer_id?: string;
  customer_name?: string;
  customer_national_id?: string;
  application_number?: string;
  court_name?: string;
  hours_remaining?: number;
  is_today?: boolean;
  is_within_48h?: boolean;
  is_past_unresolved?: boolean;
  priority?: "urgent" | "high" | "normal";
}

export interface JudicialNoticeItem {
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
  created_by_username: string;
  created_at: string;
  updated_at: string;
}

export interface JudicialDocumentItem {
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
}

export interface JudicialVerdictItem {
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
  recorded_by_username: string;
  recorded_by_name: string;
  created_at: string;
  updated_at: string;
}

export interface NationalIdServiceBlockItem {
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
  customer_name?: string;
  case_number?: string;
  scope_labels?: string[];
}

export interface JudicialCaseEventItem {
  id: string;
  judicial_case_id: string;
  event_type: string;
  title: string;
  detail: string;
  actor_username: string;
  actor_name: string;
  created_at: string;
}

export interface JudicialCaseItem {
  id: string;
  case_number: string;
  archive_number?: string;
  customer_id: string;
  application_id: string | null;
  court_name: string;
  branch_name: string;
  subject: string;
  description: string;
  created_date: string;
  status: JudicialCaseStatus;
  status_label: string;
  assigned_to: number;
  assigned_to_name: string;
  assigned_to_username: string;
  internal_notes: string;
  customer_name: string;
  customer_national_id: string;
  customer_phone: string;
  customer_type: string;
  application_number: string | null;
  application_product_type: string | null;
  application_requested_amount: string | null;
  application_status: string | null;
  hearings_count: number;
  upcoming_hearings_count: number;
  next_hearing: JudicialHearingItem | null;
  notices_count: number;
  documents_count: number;
  verdicts_count: number;
  latest_verdict: JudicialVerdictItem | null;
  has_overdue_action: boolean;
  has_near_deadline: boolean;
  is_national_id_blocked: boolean;
  active_service_block: NationalIdServiceBlockItem | null;
  service_blocks_history: NationalIdServiceBlockItem[];
  hearings: JudicialHearingItem[];
  notices: JudicialNoticeItem[];
  documents: JudicialDocumentItem[];
  verdicts: JudicialVerdictItem[];
  events: JudicialCaseEventItem[];
  created_at: string;
  updated_at: string;
  permissions: {
    can_view: boolean;
    can_manage: boolean;
    can_delete: boolean;
    can_block_service: boolean;
  };
}

export interface JudicialMonthlyPerformanceItem {
  month_key: string;
  month_label: string;
  short_label: string;
  closed_cases: number;
  held_hearings: number;
  issued_verdicts: number;
}

export interface JudicialDashboardPayload {
  generated_at: string;
  kpis: {
    total_cases: number;
    active_cases: number;
    closed_cases: number;
    suspended_cases: number;
    upcoming_hearings: number;
    today_hearings: number;
    reminders_48h_count: number;
    new_notices: number;
    near_or_overdue_actions: number;
    overdue_actions: number;
    blocked_persons_count: number;
    verdict_issued_cases: number;
  };
  monthly_performance?: JudicialMonthlyPerformanceItem[];
  reminders_48h: JudicialHearingItem[];
  today_hearings: JudicialHearingItem[];
  upcoming_hearings_calendar: JudicialHearingItem[];
  all_hearings_calendar?: JudicialHearingItem[];
  pending_action_notices: {
    id: string;
    judicial_case_id: string;
    case_number: string;
    customer_id?: string;
    customer_name: string;
    customer_national_id?: string;
    application_number: string;
    court_name?: string;
    branch_name?: string;
    notice_number: string;
    subject: string;
    description?: string;
    action_deadline_at: string;
    hours_left: number;
    days_left?: number;
    is_overdue: boolean;
    is_near_deadline: boolean;
    is_within_3_days?: boolean;
  }[];
  active_blocks: NationalIdServiceBlockItem[];
  cases: JudicialCaseItem[];
}

export interface JudicialLookupPersonResult {
  customer_id: string;
  customer_number: string;
  customer_name: string;
  customer_type: string;
  national_id: string;
  phone_number: string;
  phones: { id: string; title: string; number: string }[];
  occupation: string;
  father_name: string;
  addresses: { id: string; title: string; value: string; postal_code?: string }[];
  contracts: {
    id: string;
    application_number: string;
    product_type: string;
    requested_amount: string;
    term_months: number | null;
    status: string;
    purpose: string;
    created_at: string;
  }[];
  existing_judicial_cases: {
    id: string;
    case_number: string;
    status: JudicialCaseStatus;
    status_label: string;
    court_name: string;
    subject: string;
    application_id: string | null;
    created_date: string;
  }[];
  service_restriction: {
    is_blocked: boolean;
    scopes: ServiceBlockScope[];
    scope_labels: string[];
    public_message: string | null;
    confidential_reason: string | null;
    case_number: string | null;
    blocked_at: string | null;
  };
}

function formatJalaliDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "—";
  try {
    if (withTime) {
      return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(d);
    }
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  } catch {
    return d.toLocaleDateString("fa-IR");
  }
}

function formatFaMoney(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "۰";
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value);
  return num.toLocaleString("fa-IR");
}

function formatFileSizeFa(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes.toLocaleString("fa-IR")} بایت`;
  const kb = Math.round(bytes / 1024);
  if (kb < 1024) return `${kb.toLocaleString("fa-IR")} کیلوبایت`;
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `${Number(mb).toLocaleString("fa-IR")} مگابایت`;
}

function getStatusBadgeTone(status: JudicialCaseStatus): string {
  switch (status) {
    case "closed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800";
    case "has_hearing":
    case "awaiting_notice":
      return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800";
    case "verdict_issued":
    case "in_execution":
      return "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800";
    case "suspended":
      return "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
    default:
      return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800";
  }
}

// ============================================================================
// 1. Top Banner Alert for 48-Hour Upcoming Court Hearings (When Manager Logs In)
// ============================================================================
export function JudicialHearingReminderTopBanner({
  dashboardData,
  onOpenJudicialCase,
  onNavigateToJudicialCalendar,
}: {
  dashboardData: JudicialDashboardPayload | null;
  onOpenJudicialCase: (caseId: string, tab?: string) => void;
  onNavigateToJudicialCalendar: () => void;
}) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  if (!dashboardData) return null;
  const activeReminders = (dashboardData.reminders_48h || []).filter(
    (h) => !dismissedIds.includes(h.id)
  );
  const urgentNotices = (dashboardData.pending_action_notices || []).filter(
    (n) => (n.is_overdue || n.is_near_deadline) && !dismissedIds.includes(n.id)
  );

  if (activeReminders.length === 0 && urgentNotices.length === 0) return null;

  return (
    <div
      dir="rtl"
      className="mb-5 rounded-xl border border-amber-300 bg-amber-50/95 p-4 text-slate-900 shadow-sm dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-slate-100"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200/80 pb-3 dark:border-amber-800/60">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-600 text-sm font-bold text-white">
            ⚖
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              هشدار هوشمند جلسات دادگاه (۴۸ ساعت آینده) و مهلت‌های قضایی
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {activeReminders.length.toLocaleString("fa-IR")} جلسه دادگاه نزدیک به موعد و{" "}
              {urgentNotices.length.toLocaleString("fa-IR")} ابلاغیه دارای مهلت اقدام نیازمند پیگیری
              هستند.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNavigateToJudicialCalendar}
            className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
          >
            مشاهده تقویم قضایی
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 lg:grid-cols-2">
        {activeReminders.map((hearing) => (
          <div
            key={hearing.id}
            className="flex flex-col justify-between gap-2 rounded-lg border border-amber-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span
                    className={`rounded px-2 py-0.5 font-bold ${
                      hearing.is_today
                        ? "bg-red-600 text-white"
                        : "bg-amber-600 text-white"
                    }`}
                  >
                    {hearing.is_today ? "جلسه امروز" : "کمتر از ۴۸ ساعت تا جلسه"}
                  </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {hearing.case_number}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {hearing.customer_name}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    (قرارداد: {hearing.application_number || "—"})
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {hearing.subject}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                  <span>تاریخ: {formatJalaliDate(hearing.hearing_at)}</span>
                  <span>·</span>
                  <span>ساعت: {hearing.hearing_time}</span>
                  <span>·</span>
                  <span>مرجع: {hearing.court_location} ({hearing.branch_name})</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDismissedIds((prev) => [...prev, hearing.id])}
                title="بستن موقت اعلان"
                className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenJudicialCase(hearing.judicial_case_id, "hearings")}
                className="rounded-md bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
              >
                ورود به پرونده و مدیریت جلسه
              </button>
            </div>
          </div>
        ))}

        {urgentNotices.slice(0, 2).map((notice) => (
          <div
            key={notice.id}
            className="flex flex-col justify-between gap-2 rounded-lg border border-red-200 bg-white p-3 dark:border-red-900/60 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span
                    className={`rounded px-2 py-0.5 font-bold ${
                      notice.is_overdue
                        ? "bg-red-600 text-white"
                        : "bg-amber-500 text-white"
                    }`}
                  >
                    {notice.is_overdue ? "ابلاغیه دارای مهلت منقضی‌شده" : "مهلت اقدام ابلاغیه نزدیک"}
                  </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {notice.case_number}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {notice.customer_name}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {notice.subject} (شماره ابلاغیه: {notice.notice_number})
                </p>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                  مهلت اقدام: {formatJalaliDate(notice.action_deadline_at, true)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDismissedIds((prev) => [...prev, notice.id])}
                className="text-xs text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenJudicialCase(notice.judicial_case_id, "notices")}
                className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700"
              >
                مشاهده و ثبت اقدام ابلاغیه
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 1B. Prominent Popup Toast Alert for Judicial Notices with < 3 Days Remaining
// ============================================================================
export function JudicialUrgentNoticeToastPopup({
  dashboardData,
  onOpenJudicialCase,
  onRefresh,
}: {
  dashboardData: JudicialDashboardPayload | null;
  onOpenJudicialCase: (caseId: string, tab?: string) => void;
  onRefresh: () => void;
}) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [minimized, setMinimized] = useState(false);
  const [completingNoticeId, setCompletingNoticeId] = useState<string | null>(null);

  const urgentNoticesUnder3Days = useMemo(() => {
    if (!dashboardData?.pending_action_notices) return [];
    return dashboardData.pending_action_notices.filter((n) => {
      if (dismissedIds.includes(n.id)) return false;
      // Less than 3 days (72 hours) remaining or already overdue
      return n.is_overdue || n.is_near_deadline || n.is_within_3_days || n.hours_left <= 72;
    });
  }, [dashboardData, dismissedIds]);

  if (urgentNoticesUnder3Days.length === 0) return null;

  function formatRemainingDeadlineBadge(hoursLeft: number, isOverdue: boolean): string {
    if (isOverdue || hoursLeft < 0) {
      const pastHours = Math.abs(Math.round(hoursLeft));
      if (pastHours >= 24) {
        const pastDays = Math.floor(pastHours / 24);
        return `مهلت منقضی‌شده (${pastDays.toLocaleString("fa-IR")} روز گذشته)`;
      }
      return `مهلت منقضی‌شده (${pastHours.toLocaleString("fa-IR")} ساعت گذشته)`;
    }
    const wholeDays = Math.floor(hoursLeft / 24);
    const remHours = Math.max(1, Math.round(hoursLeft % 24));
    if (wholeDays > 0) {
      return `${wholeDays.toLocaleString("fa-IR")} روز و ${remHours.toLocaleString("fa-IR")} ساعت تا پایان مهلت`;
    }
    return `فقط ${Math.max(1, Math.round(hoursLeft)).toLocaleString("fa-IR")} ساعت تا پایان مهلت اقدام`;
  }

  async function handleQuickCompleteNotice(noticeId: string) {
    setCompletingNoticeId(noticeId);
    try {
      const res = await fetch(`/api/v1/judicial/notices/${noticeId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action_completed: true }),
      });
      if (res.ok) {
        onRefresh();
      }
    } finally {
      setCompletingNoticeId(null);
    }
  }

  if (minimized) {
    return (
      <div dir="rtl" className="fixed bottom-5 left-5 z-50">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="flex items-center gap-2.5 rounded-2xl border border-rose-500 bg-rose-600 px-4 py-3 text-xs font-bold text-white shadow-xl transition hover:bg-rose-700"
        >
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-extrabold text-rose-600 tabular-nums">
            {urgentNoticesUnder3Days.length.toLocaleString("fa-IR")}
          </span>
          <span>هشدار ابلاغیه‌های قضایی زیر ۳ روز (کلیک جهت مشاهده)</span>
        </button>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      role="region"
      aria-label="اعلان فوری ابلاغیه‌های قضایی با مهلت کمتر از ۳ روز"
      className="fixed bottom-5 left-5 z-50 w-[calc(100vw-2.5rem)] max-w-md rounded-2xl border-2 border-rose-500/90 bg-white p-4 text-slate-900 shadow-2xl dark:border-rose-500 dark:bg-slate-900 dark:text-slate-100"
    >
      {/* Toast Header */}
      <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-base font-bold text-white shadow-xs">
            🔔
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                اعلان فوری ابلاغیه‌های قضایی (کمتر از ۳ روز مهلت)
              </h4>
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 tabular-nums dark:bg-rose-950 dark:text-rose-300">
                {urgentNoticesUnder3Days.length.toLocaleString("fa-IR")} مورد
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              ابلاغیه‌های زیر نیازمند اقدام فوری واحد حقوقی و مدیریت پیش از انقضای مهلت قانونی هستند
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title="کوچک‌سازی پنجره اعلان"
            className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            _
          </button>
          <button
            type="button"
            onClick={() =>
              setDismissedIds((prev) => [
                ...prev,
                ...urgentNoticesUnder3Days.map((n) => n.id),
              ])
            }
            title="بستن همه اعلان‌ها"
            className="rounded-lg px-2 py-1 text-xs font-bold text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-slate-800"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Urgent Notices List */}
      <div className="mt-3 max-h-80 space-y-2.5 overflow-y-auto pl-1">
        {urgentNoticesUnder3Days.map((notice) => (
          <div
            key={notice.id}
            className={`rounded-xl border p-3 text-xs transition ${
              notice.is_overdue
                ? "border-rose-300 bg-rose-50/70 dark:border-rose-900/70 dark:bg-rose-950/30"
                : "border-amber-300 bg-amber-50/70 dark:border-amber-900/70 dark:bg-amber-950/30"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <span
                className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                  notice.is_overdue
                    ? "bg-rose-600 text-white"
                    : "bg-amber-600 text-white"
                }`}
              >
                ⏱ {formatRemainingDeadlineBadge(notice.hours_left, notice.is_overdue)}
              </span>
              <button
                type="button"
                onClick={() => setDismissedIds((prev) => [...prev, notice.id])}
                title="بستن این اعلان"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="mt-2 font-bold text-slate-900 dark:text-white">
              {notice.subject}
            </div>

            <div className="mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
              <div>
                <strong>شماره ابلاغیه:</strong>{" "}
                <span className="font-mono">{notice.notice_number}</span> ·{" "}
                <strong>پرونده:</strong>{" "}
                <span className="font-mono font-bold">{notice.case_number}</span>
              </div>
              <div>
                <strong>شخص:</strong> {notice.customer_name} ·{" "}
                <strong>قرارداد:</strong>{" "}
                <span className="font-mono">{notice.application_number || "—"}</span>
              </div>
              <div>
                <strong>مهلت اقدام:</strong>{" "}
                <span className="font-bold text-rose-700 dark:text-rose-300">
                  {formatJalaliDate(notice.action_deadline_at, true)}
                </span>
              </div>
            </div>

            {notice.description && (
              <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                {notice.description}
              </p>
            )}

            <div className="mt-2.5 flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-200/70 pt-2 dark:border-slate-800">
              <button
                type="button"
                disabled={completingNoticeId === notice.id}
                onClick={() => handleQuickCompleteNotice(notice.id)}
                className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
              >
                {completingNoticeId === notice.id ? "در حال ثبت..." : "✓ ثبت انجام اقدام"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenJudicialCase(notice.judicial_case_id, "notices");
                  setMinimized(true);
                }}
                className="rounded-lg bg-slate-900 px-3 py-1 text-[11px] font-bold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
              >
                مشاهده فوری ابلاغیه ←
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 2. Main Dashboard Independent Card: «جلسات و پیگیری‌های قضایی»
// ============================================================================
export function JudicialDashboardFollowUpCard({
  dashboardData,
  onOpenJudicialCase,
  onOpenJudicialModule,
  onRefresh,
}: {
  dashboardData: JudicialDashboardPayload | null;
  onOpenJudicialCase: (caseId: string, tab?: string) => void;
  onOpenJudicialModule: (preset?: string) => void;
  onRefresh: () => void;
}) {
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const dashCalSort = useTableSort<"hearing_at" | "case_number" | "customer_name" | "application_number" | "court" | "subject">();
  const [updatingHearingId, setUpdatingHearingId] = useState<string | null>(null);

  if (!dashboardData) return null;
  const { kpis, reminders_48h, upcoming_hearings_calendar, pending_action_notices } =
    dashboardData;

  async function handleQuickMarkHeld(hearing: JudicialHearingItem) {
    setUpdatingHearingId(hearing.id);
    try {
      const res = await fetch(`/api/v1/judicial/hearings/${hearing.id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "held",
          outcome_notes: "جلسه برگزار شد (ثبت سریع از کارت پیگیری قضایی داشبورد).",
        }),
      });
      if (res.ok) {
        onRefresh();
      }
    } finally {
      setUpdatingHearingId(null);
    }
  }

  return (
    <section
      dir="rtl"
      className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              جلسات و پیگیری‌های قضایی
            </h2>
            {kpis.reminders_48h_count > 0 && (
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 tabular-nums">
                {kpis.reminders_48h_count.toLocaleString("fa-IR")} هشدار ۴۸ ساعته فعال
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            پایش خودکار جلسات دادگاه ۴۸ ساعت آینده، جلسات امروز، مهلت ابلاغیه‌ها و مسدودیت‌های کد ملی
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCalendarModal((prev) => !prev)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {showCalendarModal ? "بستن تقویم قضایی" : "تقویم قضایی جلسات آینده"}
          </button>
          <button
            type="button"
            onClick={() => onOpenJudicialModule("all")}
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            مدیریت پرونده‌های قضایی
          </button>
        </div>
      </div>

      {/* 4 Key Metrics inside the Dashboard Card */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => onOpenJudicialModule("upcoming_hearing")}
          className="flex flex-col items-start rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 text-right transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-800/40"
        >
          <span className="text-xs text-slate-500 dark:text-slate-400">
            جلسات نزدیک (تا ۴۸ ساعت آینده)
          </span>
          <span className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {kpis.reminders_48h_count.toLocaleString("fa-IR")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenJudicialModule("upcoming_hearing")}
          className="flex flex-col items-start rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 text-right transition hover:border-red-400 dark:border-slate-800 dark:bg-slate-800/40"
        >
          <span className="text-xs text-slate-500 dark:text-slate-400">جلسات دادگاه امروز</span>
          <span className="mt-1 text-xl font-bold text-red-600 dark:text-red-400 tabular-nums">
            {kpis.today_hearings.toLocaleString("fa-IR")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenJudicialModule("overdue_actions")}
          className="flex flex-col items-start rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 text-right transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-800/40"
        >
          <span className="text-xs text-slate-500 dark:text-slate-400">
            اقدامات و ابلاغیه‌های دارای مهلت
          </span>
          <span className="mt-1 text-xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {kpis.near_or_overdue_actions.toLocaleString("fa-IR")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenJudicialModule("blocked_persons")}
          className="flex flex-col items-start rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 text-right transition hover:border-rose-400 dark:border-slate-800 dark:bg-slate-800/40"
        >
          <span className="text-xs text-slate-500 dark:text-slate-400">
            کدهای ملی دارای مسدودیت خدمات
          </span>
          <span className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
            {kpis.blocked_persons_count.toLocaleString("fa-IR")}
          </span>
        </button>
      </div>

      {/* Upcoming 48-hour Hearings & Urgent Deadlines List */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              یادآوری جلسات دادگاه (امروز و ۴۸ ساعت آینده)
            </h3>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {reminders_48h.length.toLocaleString("fa-IR")} مورد
            </span>
          </div>
          {reminders_48h.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              هیچ جلسه دادگاهی در ۴۸ ساعت آینده ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-2.5">
              {reminders_48h.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {h.customer_name} ({h.case_number})
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                          h.is_today
                            ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {h.is_today ? "امروز" : "کمتر از ۴۸ ساعت"} · ساعت {h.hearing_time}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">{h.subject}</p>
                    <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      تاریخ: {formatJalaliDate(h.hearing_at)} · قرارداد: {h.application_number} ·{" "}
                      {h.court_location} ({h.branch_name})
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={updatingHearingId === h.id}
                      onClick={() => handleQuickMarkHeld(h)}
                      className="rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      {updatingHearingId === h.id ? "در حال ثبت..." : "ثبت وضعیت «برگزارشده»"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenJudicialCase(h.judicial_case_id, "hearings")}
                      className="rounded bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
                    >
                      جزئیات پرونده
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              ابلاغیه‌ها و اقدامات دارای مهلت اقدام
            </h3>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {pending_action_notices.length.toLocaleString("fa-IR")} مورد
            </span>
          </div>
          {pending_action_notices.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              ابلاغیه‌ای با مهلت اقدام باز وجود ندارد.
            </p>
          ) : (
            <div className="space-y-2.5">
              {pending_action_notices.slice(0, 3).map((n) => (
                <div
                  key={n.id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {n.customer_name} ({n.case_number})
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                          n.is_overdue
                            ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {n.is_overdue ? "مهلت گذشته (عقب‌افتاده)" : "مهلت نزدیک"}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">{n.subject}</p>
                    <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      شماره ابلاغیه: {n.notice_number} · مهلت اقدام:{" "}
                      {formatJalaliDate(n.action_deadline_at, true)}
                    </div>
                  </div>
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => onOpenJudicialCase(n.judicial_case_id, "notices")}
                      className="rounded bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
                    >
                      بررسی ابلاغیه
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Judicial Calendar of All Future Hearings */}
      {showCalendarModal && (
        <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-slate-800/60">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              تقویم قضایی تمامی جلسات دادگاه پیش‌رو (بر اساس تاریخ و ساعت برگزاری)
            </h3>
            <span className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              {upcoming_hearings_calendar.length.toLocaleString("fa-IR")} جلسه آتی ثبت‌شده
            </span>
          </div>
          {upcoming_hearings_calendar.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              جلسه دادگاه آتی در تقویم قضایی وجود ندارد.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700">
                    <SortableTh label="تاریخ و ساعت" sortKey="hearing_at" initialDirection="desc" sortState={dashCalSort.sortState} onToggle={dashCalSort.toggleSort} defaultDirectionIndicator="asc" />
                    <SortableTh label="شماره پرونده" sortKey="case_number" initialDirection="desc" sortState={dashCalSort.sortState} onToggle={dashCalSort.toggleSort} />
                    <SortableTh label="نام شخص و کد ملی" sortKey="customer_name" initialDirection="asc" sortState={dashCalSort.sortState} onToggle={dashCalSort.toggleSort} />
                    <SortableTh label="شماره قرارداد" sortKey="application_number" initialDirection="desc" sortState={dashCalSort.sortState} onToggle={dashCalSort.toggleSort} />
                    <SortableTh label="مرجع و شعبه" sortKey="court" initialDirection="asc" sortState={dashCalSort.sortState} onToggle={dashCalSort.toggleSort} />
                    <SortableTh label="موضوع جلسه" sortKey="subject" initialDirection="asc" sortState={dashCalSort.sortState} onToggle={dashCalSort.toggleSort} />
                    <th className="py-2 px-2">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-slate-700/60">
                  {applyTableSort(
                    upcoming_hearings_calendar,
                    dashCalSort.sortState,
                    {
                      hearing_at: (a, b) => compareDate(a.hearing_at, b.hearing_at),
                      case_number: (a, b) => compareCodeOrNumber(a.case_number, b.case_number),
                      customer_name: (a, b) => comparePersianText(a.customer_name, b.customer_name),
                      application_number: (a, b) => compareCodeOrNumber(a.application_number, b.application_number),
                      court: (a, b) => comparePersianText(`${a.court_location} ${a.branch_name}`, `${b.court_location} ${b.branch_name}`),
                      subject: (a, b) => comparePersianText(a.subject, b.subject),
                    },
                    (a, b) => compareDate(a.hearing_at, b.hearing_at)
                  ).map((item) => (
                    <tr key={item.id} className="hover:bg-white/70 dark:hover:bg-slate-800">
                      <td className="py-2.5 px-2 font-mono font-semibold tabular-nums">
                        {formatJalaliDate(item.hearing_at)} — ساعت {item.hearing_time}
                      </td>
                      <td className="py-2.5 px-2 font-mono font-bold tabular-nums">
                        {item.case_number}
                      </td>
                      <td className="py-2.5 px-2">
                        {item.customer_name} ({item.customer_national_id})
                      </td>
                      <td className="py-2.5 px-2 font-mono tabular-nums">
                        {item.application_number}
                      </td>
                      <td className="py-2.5 px-2">
                        {item.court_location} — {item.branch_name}
                      </td>
                      <td className="py-2.5 px-2">{item.subject}</td>
                      <td className="py-2.5 px-2">
                        <button
                          type="button"
                          onClick={() => onOpenJudicialCase(item.judicial_case_id, "hearings")}
                          className="rounded bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500"
                        >
                          باز کردن پرونده
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// ============================================================================
// 3. Full Judicial Case Management Page («قضایی» in Right Sidebar)
// ============================================================================
// 2B. Person Service History Modal («جزئیات خدمات به شخص»)
// ============================================================================
export interface PersonServiceHistoryPayload {
  customer: {
    id: string;
    customer_number: string;
    customer_name: string;
    customer_type: string;
    national_id: string;
    phone_number: string;
    father_name: string;
    occupation: string;
    created_at: string;
    service_restriction?: {
      is_blocked: boolean;
      scopes: string[];
      scope_labels: string[];
      public_message: string | null;
      confidential_reason: string | null;
      case_number: string | null;
      blocked_at: string | null;
    };
  };
  summary: {
    total_receipts_count: number;
    gross_service_amount: number;
    total_discount_amount: number;
    net_service_amount: number;
    total_paid_amount: number;
    total_due_amount: number;
    applications_count: number;
    approved_applications_count: number;
    guarantees_count: number;
    judicial_cases_count: number;
  };
  service_receipts: {
    id: string;
    receipt_number: string;
    service_id: string;
    service_code: string;
    service_name: string;
    service_description: string;
    note: string;
    price: string;
    discount: string;
    total: string;
    paid: string;
    amount_due: string;
    payment_method: string;
    performed_by_name: string;
    created_by_username: string;
    created_by_name: string;
    created_at: string;
  }[];
  loan_applications: {
    id: string;
    application_number: string;
    product_type: string;
    requested_amount: string;
    term_months: number | null;
    status: string;
    purpose: string;
    notes: string;
    assigned_to_username: string;
    assigned_to_name: string;
    created_at: string;
    updated_at: string;
  }[];
  party_roles: {
    id: string;
    application_id: string;
    application_number: string;
    applicant_name: string;
    role: string;
    relationship_to_applicant: string;
    membership_status: string;
    account_status: string;
  }[];
  guarantees: {
    id: string;
    request_number: string;
    application_number: string;
    status: string;
    note: string;
    created_by_username: string;
    created_by_name: string;
    created_at: string;
  }[];
  judicial_cases: {
    id: string;
    case_number: string;
    court_name: string;
    branch_name: string;
    subject: string;
    status: JudicialCaseStatus;
    status_label: string;
    assigned_to_name: string;
    created_date: string;
  }[];
}

const PAYMENT_METHOD_FA: Record<string, string> = {
  pos: "کارت‌خوان (POS)",
  cash: "وجه نقد",
  bank_transfer: "واریز بانکی / شبا",
  other: "سایر روش‌ها",
};

const PRODUCT_TYPE_FA: Record<string, string> = {
  working_capital: "سرمایه در گردش",
  personal: "تسهیلات شخصی / قرض‌الحسنه",
  corporate_credit: "اعتباری شرکتی",
  equipment: "خرید تجهیزات",
};

const APP_STATUS_FA: Record<string, string> = {
  under_review: "در حال بررسی",
  awaiting_documents: "منتظر تکمیل مدارک",
  awaiting_approval: "در انتظار تصویب اعتباری",
  approved: "تأیید و تصویب نهایی",
  rejected: "رد شده",
  cancelled: "لغو شده",
};

export function PersonServiceHistoryModal({
  customerId,
  onClose,
  onSelectJudicialCase,
}: {
  customerId: string | null;
  onClose: () => void;
  onSelectJudicialCase?: (caseId: string) => void;
}) {
  const [data, setData] = useState<PersonServiceHistoryPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const personReceiptsSort = useTableSort<"receipt_number" | "created_at" | "service_name" | "performed_by" | "total" | "paid" | "payment_method">();
  const personContractsSort = useTableSort<"application_number" | "product_type" | "requested_amount" | "term_months" | "assigned_to_name" | "created_at" | "status">();
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"services" | "contracts" | "guarantees">("services");

  useEffect(() => {
    if (!customerId) {
      setData(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/v1/customers/${encodeURIComponent(customerId)}/service-history/`)
      .then(async (res) => {
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.detail || "خطا در دریافت تاریخچه خدمات شخص");
        }
        return res.json();
      })
      .then((payload: PersonServiceHistoryPayload) => {
        if (active) setData(payload);
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "خطا در ارتباط با سرور");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customerId]);

  if (!customerId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
                📋
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                جزئیات و تاریخچه خدمات ارائه‌شده به شخص
              </h2>
              {data?.customer.service_restriction?.is_blocked && (
                <span className="rounded-md bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white">
                  ⛔ دارای مسدودیت فعال خدمات قضایی
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              فهرست کامل خدماتی که تاکنون به این شخص ارائه شده است به همراه تاریخ، کارمند مسئول،
              مبلغ، شرح کار انجام‌شده و قراردادها
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            بستن پنجره ✕
          </button>
        </div>

        {loading ? (
          <div className="py-14 text-center text-xs text-slate-500">
            در حال دریافت تاریخچه خدمات، رسیدهای مالی و قراردادهای شخص...
          </div>
        ) : error ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
            {error}
          </div>
        ) : data ? (
          <div className="mt-5 space-y-5">
            {/* Person Identity Strip */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-800/50">
              <div>
                <span className="text-[11px] text-slate-500">نام و نام خانوادگی / شخصیت</span>
                <div className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white">
                  {data.customer.customer_name}
                </div>
              </div>
              <div>
                <span className="text-[11px] text-slate-500">کد ملی / شناسه ملی</span>
                <div className="mt-0.5 font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                  {data.customer.national_id || data.customer.customer_number}
                </div>
              </div>
              <div>
                <span className="text-[11px] text-slate-500">شماره همراه</span>
                <div className="mt-0.5 font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                  {data.customer.phone_number || "—"}
                </div>
              </div>
              <div>
                <span className="text-[11px] text-slate-500">نام پدر / شغل</span>
                <div className="mt-0.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {data.customer.father_name ? `فرزند ${data.customer.father_name}` : "—"}{" "}
                  {data.customer.occupation ? `· ${data.customer.occupation}` : ""}
                </div>
              </div>
              <div>
                <span className="text-[11px] text-slate-500">تاریخ ثبت پرونده هویتی</span>
                <div className="mt-0.5 text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatJalaliDate(data.customer.created_at)}
                </div>
              </div>
            </div>

            {data.customer.service_restriction?.is_blocked && (
              <div className="rounded-xl border border-rose-300 bg-rose-50/90 p-3.5 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                <div className="font-bold">
                  ⛔ محدودیت فعال خدمات برای کد ملی {data.customer.national_id}:{" "}
                  {(data.customer.service_restriction.scope_labels || []).join("، ")}
                </div>
                <p className="mt-1">
                  {data.customer.service_restriction.public_message}
                  {data.customer.service_restriction.confidential_reason
                    ? ` — علت ثبت‌شده در واحد قضایی (${data.customer.service_restriction.case_number}): ${data.customer.service_restriction.confidential_reason}`
                    : ""}
                </p>
              </div>
            )}

            {/* Financial & Service Summary KPIs */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-[11px] text-slate-500">تعداد خدمات انجام‌شده</span>
                <div className="mt-1 text-lg font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {data.summary.total_receipts_count.toLocaleString("fa-IR")} مورد
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-[11px] text-slate-500">جمع کل مبالغ خدمات</span>
                <div className="mt-1 text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatFaMoney(data.summary.net_service_amount)} <small>تومان</small>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-[11px] text-slate-500">مجموع پرداختی شخص</span>
                <div className="mt-1 text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatFaMoney(data.summary.total_paid_amount)} <small>تومان</small>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-[11px] text-slate-500">مانده بدهی خدمات</span>
                <div
                  className={`mt-1 text-base font-bold tabular-nums ${
                    data.summary.total_due_amount > 0
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {formatFaMoney(data.summary.total_due_amount)} <small>تومان</small>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-[11px] text-slate-500">قراردادها و پرونده‌های تسهیلاتی</span>
                <div className="mt-1 text-lg font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                  {data.summary.applications_count.toLocaleString("fa-IR")} پرونده
                </div>
              </div>
            </div>

            {/* Sub-Tabs inside Modal */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setTab("services")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === "services"
                    ? "bg-slate-900 text-white dark:bg-indigo-600"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                ۱. لیست خدمات و کارهای انجام‌شده ({data.service_receipts.length.toLocaleString("fa-IR")})
              </button>
              <button
                type="button"
                onClick={() => setTab("contracts")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === "contracts"
                    ? "bg-slate-900 text-white dark:bg-indigo-600"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                ۲. قراردادها و پرونده‌های تسهیلاتی ({data.loan_applications.length.toLocaleString("fa-IR")})
              </button>
              <button
                type="button"
                onClick={() => setTab("guarantees")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === "guarantees"
                    ? "bg-slate-900 text-white dark:bg-indigo-600"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                ۳. سوابق ضمانت و پرونده‌های قضایی (
                {(
                  data.party_roles.length +
                  data.guarantees.length +
                  data.judicial_cases.length
                ).toLocaleString("fa-IR")}
                )
              </button>
            </div>

            {tab === "services" && (
              <div>
                {data.service_receipts.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500 dark:border-slate-800">
                    تاکنون هیچ رسید خدمت مالی برای این شخص ثبت نشده است.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                          <SortableTh label="شماره رسید" sortKey="receipt_number" initialDirection="desc" sortState={personReceiptsSort.sortState} onToggle={personReceiptsSort.toggleSort} />
                          <SortableTh label="تاریخ و ساعت" sortKey="created_at" initialDirection="desc" sortState={personReceiptsSort.sortState} onToggle={personReceiptsSort.toggleSort} defaultDirectionIndicator="desc" />
                          <SortableTh label="عنوان خدمت و شرح کار انجام‌شده" sortKey="service_name" initialDirection="asc" sortState={personReceiptsSort.sortState} onToggle={personReceiptsSort.toggleSort} />
                          <SortableTh label="کارمند مربوطه" sortKey="performed_by" initialDirection="asc" sortState={personReceiptsSort.sortState} onToggle={personReceiptsSort.toggleSort} />
                          <SortableTh label="مبلغ خدمت (تومان)" sortKey="total" initialDirection="desc" sortState={personReceiptsSort.sortState} onToggle={personReceiptsSort.toggleSort} />
                          <SortableTh label="پرداختی / مانده" sortKey="paid" initialDirection="desc" sortState={personReceiptsSort.sortState} onToggle={personReceiptsSort.toggleSort} />
                          <SortableTh label="روش پرداخت" sortKey="payment_method" initialDirection="asc" sortState={personReceiptsSort.sortState} onToggle={personReceiptsSort.toggleSort} />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {applyTableSort(
                          data.service_receipts,
                          personReceiptsSort.sortState,
                          {
                            receipt_number: (a, b) => compareCodeOrNumber(a.receipt_number, b.receipt_number),
                            created_at: (a, b) => compareDate(a.created_at, b.created_at),
                            service_name: (a, b) => comparePersianText(a.service_name, b.service_name),
                            performed_by: (a, b) => comparePersianText(a.performed_by_name, b.performed_by_name),
                            total: (a, b) => compareNumeric(a.total, b.total),
                            paid: (a, b) => compareNumeric(a.paid, b.paid),
                            payment_method: (a, b) => comparePersianText(PAYMENT_METHOD_FA[a.payment_method] || a.payment_method, PAYMENT_METHOD_FA[b.payment_method] || b.payment_method),
                          },
                          (a, b) => compareDate(b.created_at, a.created_at)
                        ).map((rcp) => (
                          <tr
                            key={rcp.id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                          >
                            <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                              {rcp.receipt_number}
                              <div className="text-[10px] font-normal text-slate-400">
                                {rcp.service_code}
                              </div>
                            </td>
                            <td className="py-3 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300 tabular-nums">
                              {formatJalaliDate(rcp.created_at, true)}
                            </td>
                            <td className="max-w-sm py-3 px-3">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {rcp.service_name}
                              </div>
                              {rcp.service_description && (
                                <div className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                                  شرح کار: {rcp.service_description}
                                </div>
                              )}
                              {rcp.note && (
                                <div className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-300">
                                  یادداشت: {rcp.note}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-semibold text-slate-900 dark:text-white">
                                {rcp.performed_by_name}
                              </div>
                              <div className="font-mono text-[10px] text-slate-400">
                                ثبت: {rcp.created_by_name} ({rcp.created_by_username})
                              </div>
                            </td>
                            <td className="py-3 px-3 tabular-nums">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {formatFaMoney(rcp.total)} تومان
                              </div>
                              {Number(rcp.discount) > 0 && (
                                <div className="text-[10px] text-slate-500">
                                  تعرفه: {formatFaMoney(rcp.price)} · تخفیف:{" "}
                                  {formatFaMoney(rcp.discount)}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 tabular-nums">
                              <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                                پرداختی: {formatFaMoney(rcp.paid)} تومان
                              </div>
                              <div
                                className={`text-[11px] font-semibold ${
                                  Number(rcp.amount_due) > 0
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-slate-400"
                                }`}
                              >
                                مانده: {formatFaMoney(rcp.amount_due)} تومان
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                {PAYMENT_METHOD_FA[rcp.payment_method] || rcp.payment_method}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === "contracts" && (
              <div>
                {data.loan_applications.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500 dark:border-slate-800">
                    هیچ پرونده یا قرارداد تسهیلاتی برای این شخص ثبت نشده است.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                          <SortableTh label="شماره قرارداد / پرونده" sortKey="application_number" initialDirection="desc" sortState={personContractsSort.sortState} onToggle={personContractsSort.toggleSort} />
                          <SortableTh label="نوع تسهیلات و هدف" sortKey="product_type" initialDirection="asc" sortState={personContractsSort.sortState} onToggle={personContractsSort.toggleSort} />
                          <SortableTh label="مبلغ درخواستی" sortKey="requested_amount" initialDirection="desc" sortState={personContractsSort.sortState} onToggle={personContractsSort.toggleSort} />
                          <SortableTh label="مدت بازپرداخت" sortKey="term_months" initialDirection="desc" sortState={personContractsSort.sortState} onToggle={personContractsSort.toggleSort} />
                          <SortableTh label="کارشناس مسئول" sortKey="assigned_to_name" initialDirection="asc" sortState={personContractsSort.sortState} onToggle={personContractsSort.toggleSort} />
                          <SortableTh label="تاریخ تشکیل" sortKey="created_at" initialDirection="desc" sortState={personContractsSort.sortState} onToggle={personContractsSort.toggleSort} defaultDirectionIndicator="desc" />
                          <SortableTh label="وضعیت" sortKey="status" initialDirection="asc" sortState={personContractsSort.sortState} onToggle={personContractsSort.toggleSort} />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {applyTableSort(
                          data.loan_applications,
                          personContractsSort.sortState,
                          {
                            application_number: (a, b) => compareCodeOrNumber(a.application_number, b.application_number),
                            product_type: (a, b) => comparePersianText(PRODUCT_TYPE_FA[a.product_type] || a.product_type, PRODUCT_TYPE_FA[b.product_type] || b.product_type),
                            requested_amount: (a, b) => compareNumeric(a.requested_amount, b.requested_amount),
                            term_months: (a, b) => compareNumeric(a.term_months || 0, b.term_months || 0),
                            assigned_to_name: (a, b) => comparePersianText(a.assigned_to_name, b.assigned_to_name),
                            created_at: (a, b) => compareDate(a.created_at, b.created_at),
                            status: (a, b) => comparePersianText(APP_STATUS_FA[a.status] || a.status, APP_STATUS_FA[b.status] || b.status),
                          },
                          (a, b) => compareDate(b.created_at, a.created_at)
                        ).map((app) => (
                          <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-3 px-3 font-mono font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                              {app.application_number}
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-semibold text-slate-900 dark:text-white">
                                {PRODUCT_TYPE_FA[app.product_type] || app.product_type}
                              </div>
                              {app.purpose && (
                                <div className="text-[11px] text-slate-500">{app.purpose}</div>
                              )}
                            </td>
                            <td className="py-3 px-3 font-bold tabular-nums">
                              {formatFaMoney(app.requested_amount)} تومان
                            </td>
                            <td className="py-3 px-3 tabular-nums">
                              {app.term_months
                                ? `${app.term_months.toLocaleString("fa-IR")} ماه`
                                : "—"}
                            </td>
                            <td className="py-3 px-3 font-medium">{app.assigned_to_name}</td>
                            <td className="py-3 px-3 tabular-nums">
                              {formatJalaliDate(app.created_at)}
                            </td>
                            <td className="py-3 px-3">
                              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                {APP_STATUS_FA[app.status] || app.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === "guarantees" && (
              <div className="space-y-4">
                <div>
                  <h4 className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    نقش در پرونده‌ها (متقاضی / ضامن / نماینده) و ضمانت‌نامه‌ها:
                  </h4>
                  {data.party_roles.length === 0 && data.guarantees.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      سابقه ضمانت یا نقش جانبی برای این شخص ثبت نشده است.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {data.party_roles.map((pr) => (
                        <div
                          key={pr.id}
                          className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold">
                              نقش:{" "}
                              {pr.role === "guarantor"
                                ? "ضامن"
                                : pr.role === "applicant"
                                ? "متقاضی اصلی"
                                : "نماینده"}
                            </span>
                            <span className="font-mono text-indigo-600 tabular-nums">
                              پرونده: {pr.application_number}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500">
                            متقاضی پرونده: {pr.applicant_name}{" "}
                            {pr.relationship_to_applicant
                              ? `· نسبت: ${pr.relationship_to_applicant}`
                              : ""}
                          </div>
                        </div>
                      ))}
                      {data.guarantees.map((gr) => (
                        <div
                          key={gr.id}
                          className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold tabular-nums">
                              ضمانت‌نامه {gr.request_number}
                            </span>
                            <span className="font-mono text-slate-500 tabular-nums">
                              پرونده: {gr.application_number}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                            ثبت‌کننده: {gr.created_by_name} · تاریخ:{" "}
                            {formatJalaliDate(gr.created_at)}
                          </div>
                          {gr.note && (
                            <div className="mt-1 text-[11px] text-slate-500">{gr.note}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {data.judicial_cases.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                      پرونده‌های قضایی ثبت‌شده برای این شخص:
                    </h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {data.judicial_cases.map((jc) => (
                        <div
                          key={jc.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/40 p-3 text-xs dark:border-amber-900/50 dark:bg-slate-800"
                        >
                          <div>
                            <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                              {jc.case_number} — {jc.status_label}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                              {jc.subject}
                            </div>
                            <div className="mt-0.5 text-[10px] text-slate-500">
                              {jc.court_name} ({jc.branch_name}) · مسئول: {jc.assigned_to_name}
                            </div>
                          </div>
                          {onSelectJudicialCase && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectJudicialCase(jc.id);
                                onClose();
                              }}
                              className="shrink-0 rounded bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600"
                            >
                              مشاهده پرونده
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ============================================================================
// 2C. Judicial Status Percentage Pie Chart Card («نمودار دایره‌ای وضعیت پرونده‌ها»)
// ============================================================================
function JudicialStatusPieChartCard({
  cases,
  activeStatusFilter,
  onSelectStatusFilter,
}: {
  cases: JudicialCaseItem[];
  activeStatusFilter: string;
  onSelectStatusFilter: (nextStatus: string) => void;
}) {
  const [chartMode, setChartMode] = useState<"four_groups" | "eight_statuses">("four_groups");

  const chartData = useMemo(() => {
    const total = cases.length;
    if (chartMode === "four_groups") {
      const groups = [
        {
          key: "in_progress",
          name: "در حال پیگیری",
          subtitle: "شامل در حال پیگیری، منتظر ابلاغیه و متوقف‌شده",
          statuses: ["in_progress", "awaiting_notice", "suspended"] as JudicialCaseStatus[],
          color: "#3B82F6",
        },
        {
          key: "has_hearing",
          name: "دارای جلسه دادگاه",
          subtitle: "شامل دارای جلسه دادگاه و منتظر صدور رأی",
          statuses: ["has_hearing", "awaiting_verdict"] as JudicialCaseStatus[],
          color: "#F59E0B",
        },
        {
          key: "verdict_issued",
          name: "صادر شدن حکم",
          subtitle: "شامل صادر شدن حکم و در مرحله اجرا",
          statuses: ["verdict_issued", "in_execution"] as JudicialCaseStatus[],
          color: "#6366F1",
        },
        {
          key: "closed",
          name: "مختومه",
          subtitle: "پرونده‌های تعیین‌تکلیف و مختومه‌شده",
          statuses: ["closed"] as JudicialCaseStatus[],
          color: "#10B981",
        },
      ];
      return groups.map((g) => {
        const matched = cases.filter((c) => g.statuses.includes(c.status));
        const count = matched.length;
        const pct = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;
        return {
          ...g,
          count,
          pct,
          caseNumbers: matched.map((m) => m.case_number),
        };
      });
    } else {
      const palette: Record<JudicialCaseStatus, string> = {
        in_progress: "#3B82F6",
        awaiting_notice: "#0EA5E9",
        has_hearing: "#F59E0B",
        awaiting_verdict: "#D97706",
        verdict_issued: "#6366F1",
        in_execution: "#8B5CF6",
        closed: "#10B981",
        suspended: "#64748B",
      };
      return (Object.keys(JUDICIAL_STATUS_LABELS) as JudicialCaseStatus[]).map((st) => {
        const matched = cases.filter((c) => c.status === st);
        const count = matched.length;
        const pct = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;
        return {
          key: st,
          name: JUDICIAL_STATUS_LABELS[st],
          subtitle: `وضعیت «${JUDICIAL_STATUS_LABELS[st]}»`,
          statuses: [st],
          color: palette[st],
          count,
          pct,
          caseNumbers: matched.map((m) => m.case_number),
        };
      });
    }
  }, [cases, chartMode]);

  const nonZeroData = chartData.filter((d) => d.count > 0);
  const totalCases = cases.length;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            نمودار دایره‌ای توزیع درصدی وضعیت پرونده‌های قضایی
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            سهم درصدی وضعیت‌های «در حال پیگیری»، «دارای جلسه دادگاه»، «صادر شدن حکم» و «مختومه» (کلیک
            روی هر بخش جهت فیلتر جدول)
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setChartMode("four_groups")}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              chartMode === "four_groups"
                ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            ۴ دسته اصلی
          </button>
          <button
            type="button"
            onClick={() => setChartMode("eight_statuses")}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              chartMode === "eight_statuses"
                ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            تفکیک کامل ۸ وضعیت
          </button>
        </div>
      </div>

      {totalCases === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500">
          پرونده قضایی برای ترسیم نمودار وجود ندارد.
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          {/* Pie Chart Visual */}
          <div className="relative flex flex-col items-center justify-center md:col-span-5" dir="ltr">
            <ResponsiveContainer width="100%" height={225}>
              <PieChart>
                <Pie
                  data={nonZeroData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={3}
                  onClick={(entry: any) => {
                    if (entry && entry.key) {
                      onSelectStatusFilter(
                        activeStatusFilter === entry.key ? "all" : String(entry.key)
                      );
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  {nonZeroData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.color}
                      stroke={activeStatusFilter === entry.key ? "#0F172A" : "#FFFFFF"}
                      strokeWidth={activeStatusFilter === entry.key ? 3 : 1.5}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload as (typeof chartData)[number];
                    return (
                      <div
                        dir="rtl"
                        className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        <div className="flex items-center gap-2 font-bold">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span>{item.name}</span>
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500">{item.subtitle}</div>
                        <div className="mt-2 flex items-center justify-between gap-4 border-t border-slate-100 pt-1.5 font-semibold tabular-nums dark:border-slate-800">
                          <span>تعداد: {item.count.toLocaleString("fa-IR")} پرونده</span>
                          <span className="text-indigo-600 dark:text-indigo-400">
                            سهم: ‎٪‎{item.pct.toLocaleString("fa-IR")}
                          </span>
                        </div>
                        {item.caseNumbers.length > 0 && (
                          <div className="mt-1.5 text-[10px] text-slate-500 tabular-nums">
                            شماره پرونده‌ها: {item.caseNumbers.join("، ")}
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div
              dir="rtl"
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
            >
              <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {totalCases.toLocaleString("fa-IR")}
              </span>
              <span className="text-[11px] text-slate-500">کل پرونده‌ها</span>
            </div>
          </div>

          {/* Interactive Percentage Breakdown Legend */}
          <div className="space-y-2.5 md:col-span-7">
            {chartData.map((item) => {
              const isSelected = activeStatusFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    onSelectStatusFilter(isSelected ? "all" : item.key)
                  }
                  className={`w-full rounded-xl border p-3 text-right transition ${
                    isSelected
                      ? "border-slate-900 bg-slate-50 dark:border-indigo-500 dark:bg-slate-800"
                      : "border-slate-100 bg-slate-50/50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-bold text-slate-900 dark:text-white">
                        {item.name}
                      </span>
                      <span className="hidden text-[11px] text-slate-400 sm:inline">
                        ({item.subtitle})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-bold tabular-nums">
                      <span className="rounded bg-white px-2 py-0.5 text-slate-800 shadow-2xs dark:bg-slate-900 dark:text-slate-200">
                        {item.count.toLocaleString("fa-IR")} پرونده
                      </span>
                      <span
                        className="min-w-[52px] rounded px-2 py-0.5 text-center text-white"
                        style={{ backgroundColor: item.color }}
                      >
                        ‎٪‎{item.pct.toLocaleString("fa-IR")}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(item.count > 0 ? 4 : 0, item.pct)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
            {activeStatusFilter !== "all" && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => onSelectStatusFilter("all")}
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  نمایش همه وضعیت‌ها (حذف فیلتر نمودار) ✕
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 3.6. Monthly Performance Grouped Bar Chart Card (Recharts)
 * Displays monthly counts of closed cases, held hearings, and issued verdicts over 6 or 12 Jalali months
 */
function JudicialMonthlyPerformanceChartCard({
  monthlyData,
}: {
  monthlyData: JudicialMonthlyPerformanceItem[];
}) {
  const [monthsRange, setMonthsRange] = useState<6 | 12>(6);

  const visibleData = useMemo(() => {
    if (!Array.isArray(monthlyData) || monthlyData.length === 0) return [];
    return monthlyData.slice(-monthsRange);
  }, [monthlyData, monthsRange]);

  const totals = useMemo(() => {
    return visibleData.reduce(
      (acc, item) => {
        acc.closed_cases += Number(item.closed_cases || 0);
        acc.held_hearings += Number(item.held_hearings || 0);
        acc.issued_verdicts += Number(item.issued_verdicts || 0);
        return acc;
      },
      { closed_cases: 0, held_hearings: 0, issued_verdicts: 0 }
    );
  }, [visibleData]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            گزارش ماهانه عملکرد واحد قضایی (نمودار ستونی گروهی)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            مقایسه ماه‌به‌ماه تعداد پرونده‌های مختومه، جلسات دادگاه برگزارشده و احکام صادرشده در بازه{" "}
            {monthsRange.toLocaleString("fa-IR")} ماهه
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMonthsRange(6)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              monthsRange === 6
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
            }`}
          >
            ۶ ماه اخیر
          </button>
          <button
            type="button"
            onClick={() => setMonthsRange(12)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              monthsRange === 12
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
            }`}
          >
            ۱۲ ماه اخیر
          </button>
        </div>
      </div>

      {/* Period Summary Strip */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full bg-emerald-500" />
            <span className="text-xs font-semibold text-emerald-950 dark:text-emerald-200">
              پرونده‌های مختومه ({monthsRange.toLocaleString("fa-IR")} ماه)
            </span>
          </div>
          <span className="text-base font-extrabold text-emerald-700 tabular-nums dark:text-emerald-300">
            {totals.closed_cases.toLocaleString("fa-IR")} پرونده
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/60 px-3.5 py-2.5 dark:border-blue-900/60 dark:bg-blue-950/20">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full bg-blue-500" />
            <span className="text-xs font-semibold text-blue-950 dark:text-blue-200">
              جلسات برگزارشده ({monthsRange.toLocaleString("fa-IR")} ماه)
            </span>
          </div>
          <span className="text-base font-extrabold text-blue-700 tabular-nums dark:text-blue-300">
            {totals.held_hearings.toLocaleString("fa-IR")} جلسه
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-purple-200 bg-purple-50/60 px-3.5 py-2.5 dark:border-purple-900/60 dark:bg-purple-950/20">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full bg-purple-500" />
            <span className="text-xs font-semibold text-purple-950 dark:text-purple-200">
              احکام صادرشده ({monthsRange.toLocaleString("fa-IR")} ماه)
            </span>
          </div>
          <span className="text-base font-extrabold text-purple-700 tabular-nums dark:text-purple-300">
            {totals.issued_verdicts.toLocaleString("fa-IR")} حکم
          </span>
        </div>
      </div>

      {/* Recharts Grouped BarChart */}
      {visibleData.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          داده‌ای برای نمایش عملکرد ماهانه واحد قضایی یافت نشد.
        </div>
      ) : (
        <div className="mt-4 h-72 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={visibleData}
              margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
              barGap={4}
              barCategoryGap="22%"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="month_label"
                tick={{ fontSize: 11, fill: "#475569" }}
                axisLine={{ stroke: "#CBD5E1" }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#475569" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val: number) => Number(val).toLocaleString("fa-IR")}
              />
              <Tooltip
                cursor={{ fill: "rgba(148, 163, 184, 0.12)" }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const row = payload[0].payload as JudicialMonthlyPerformanceItem;
                  const sumActions =
                    (row.closed_cases || 0) +
                    (row.held_hearings || 0) +
                    (row.issued_verdicts || 0);
                  return (
                    <div
                      dir="rtl"
                      className="min-w-[210px] rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <div className="border-b border-slate-100 pb-1.5 font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                        عملکرد ماه {row.month_label}
                      </div>
                      <div className="mt-2 space-y-1.5 tabular-nums">
                        <div className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                            <i className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
                            پرونده‌های مختومه:
                          </span>
                          <strong className="text-emerald-700 dark:text-emerald-400">
                            {row.closed_cases.toLocaleString("fa-IR")} پرونده
                          </strong>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                            <i className="inline-block h-2.5 w-2.5 rounded-full bg-blue-500" />
                            جلسات برگزارشده:
                          </span>
                          <strong className="text-blue-700 dark:text-blue-400">
                            {row.held_hearings.toLocaleString("fa-IR")} جلسه
                          </strong>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                            <i className="inline-block h-2.5 w-2.5 rounded-full bg-purple-500" />
                            احکام صادرشده:
                          </span>
                          <strong className="text-purple-700 dark:text-purple-400">
                            {row.issued_verdicts.toLocaleString("fa-IR")} حکم
                          </strong>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 text-[11px] font-bold text-slate-700 tabular-nums dark:border-slate-800 dark:text-slate-300">
                        <span>مجموع خروجی ثبت‌شده در ماه:</span>
                        <span>{sumActions.toLocaleString("fa-IR")} مورد</span>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                formatter={(value: string) => (
                  <span className="mr-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {value}
                  </span>
                )}
              />
              <Bar
                dataKey="closed_cases"
                name="پرونده‌های مختومه"
                fill="#10B981"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="held_hearings"
                name="جلسات برگزارشده"
                fill="#3B82F6"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="issued_verdicts"
                name="احکام صادرشده"
                fill="#8B5CF6"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2D. Interactive Court Hearings Calendar («تقویم تعاملی جلسات دادگاه: روزانه، هفتگی، ماهانه»)
// ============================================================================
function toGregorianDayKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (!Number.isFinite(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

const PERSIAN_WEEKDAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

function JudicialInteractiveCalendar({
  hearings,
  cases,
  onOpenJudicialCase,
  onOpenServiceHistory,
  onRefresh,
}: {
  hearings: JudicialHearingItem[];
  cases: JudicialCaseItem[];
  onOpenJudicialCase: (caseId: string, tab?: string) => void;
  onOpenServiceHistory: (customerId: string) => void;
  onRefresh: () => void;
}) {
  const [viewMode, setViewMode] = useState<"monthly" | "weekly" | "daily">("monthly");
  const [hearingStatusFilter, setHearingStatusFilter] = useState<"all" | JudicialHearingStatus>(
    "all"
  );
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedDayKey, setSelectedDayKey] = useState<string>(() =>
    toGregorianDayKey(new Date())
  );
  const [markingId, setMarkingId] = useState<string | null>(null);

  // Floating Case & Hearing Details Modal State
  const [selectedModalHearing, setSelectedModalHearing] = useState<JudicialHearingItem | null>(
    null
  );
  const [modalActionMode, setModalActionMode] = useState<"held" | "postponed" | "cancelled">(
    "held"
  );
  const [modalOutcomeText, setModalOutcomeText] = useState<string>("");
  const [modalPostponeDate, setModalPostponeDate] = useState<string>(() =>
    new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
  );
  const [modalPostponeTime, setModalPostponeTime] = useState<string>("10:30");
  const [modalSavingOutcome, setModalSavingOutcome] = useState<boolean>(false);
  const [modalFeedbackMsg, setModalFeedbackMsg] = useState<string | null>(null);

  // New Hearing on Selected Calendar Date State
  const [showCreateHearingForm, setShowCreateHearingForm] = useState<boolean>(false);
  const [createHearingCaseId, setCreateHearingCaseId] = useState<string>("");
  const [createHearingTime, setCreateHearingTime] = useState<string>("10:00");
  const [createHearingCourt, setCreateHearingCourt] = useState<string>("");
  const [createHearingBranch, setCreateHearingBranch] = useState<string>("");
  const [createHearingSubject, setCreateHearingSubject] = useState<string>("");
  const [createHearingActions, setCreateHearingActions] = useState<string>("");
  const [creatingHearing, setCreatingHearing] = useState<boolean>(false);
  const [createHearingError, setCreateHearingError] = useState<string | null>(null);

  const todayKey = useMemo(() => toGregorianDayKey(new Date()), []);

  const modalLinkedCase = useMemo(() => {
    if (!selectedModalHearing) return null;
    return cases.find((c) => c.id === selectedModalHearing.judicial_case_id) || null;
  }, [selectedModalHearing, cases]);

  // Status counts across all hearings
  const statusCounts = useMemo(() => {
    const counts: Record<"all" | JudicialHearingStatus, number> = {
      all: hearings.length,
      scheduled: 0,
      held: 0,
      postponed: 0,
      cancelled: 0,
    };
    for (const h of hearings) {
      if (counts[h.status] !== undefined) {
        counts[h.status]++;
      }
    }
    return counts;
  }, [hearings]);

  // Filtered hearings by status
  const filteredHearings = useMemo(() => {
    if (hearingStatusFilter === "all") return hearings;
    return hearings.filter((h) => h.status === hearingStatusFilter);
  }, [hearings, hearingStatusFilter]);

  function openHearingCaseModal(h: JudicialHearingItem) {
    onOpenJudicialCase(h.judicial_case_id, "hearings");
  }

  function openNewHearingForSelectedDate() {
    setCreateHearingError(null);
    const defaultCase = cases[0] || null;
    setCreateHearingCaseId(defaultCase ? defaultCase.id : "");
    setCreateHearingCourt(defaultCase ? defaultCase.court_name : "");
    setCreateHearingBranch(defaultCase ? defaultCase.branch_name : "");
    setCreateHearingTime("10:00");
    setCreateHearingSubject("");
    setCreateHearingActions("");
    setShowCreateHearingForm(true);
  }

  function handleSelectCaseForNewHearing(caseId: string) {
    setCreateHearingCaseId(caseId);
    const found = cases.find((c) => c.id === caseId);
    if (found) {
      setCreateHearingCourt(found.court_name);
      setCreateHearingBranch(found.branch_name);
      if (!createHearingSubject.trim()) {
        setCreateHearingSubject(`رسیدگی به پرونده ${found.subject}`);
      }
    }
  }

  async function handleCreateHearingOnSelectedDay(e: React.FormEvent) {
    e.preventDefault();
    if (!createHearingCaseId) {
      setCreateHearingError("لطفاً پرونده قضایی مربوطه را انتخاب کنید.");
      return;
    }
    if (!createHearingSubject.trim()) {
      setCreateHearingError("وارد کردن موضوع جلسه دادگاه الزامی است.");
      return;
    }
    setCreatingHearing(true);
    setCreateHearingError(null);
    try {
      const parts = selectedDayKey.split("-").map(Number);
      const [hh, mm] = (createHearingTime || "10:00").split(":").map((x) => Number(x) || 0);
      const hearingDateObj =
        parts.length === 3 && parts[0]
          ? new Date(parts[0], parts[1] - 1, parts[2], hh, mm, 0)
          : new Date();

      const res = await fetch(`/api/v1/judicial/cases/${createHearingCaseId}/hearings/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hearing_at: hearingDateObj.toISOString(),
          hearing_time: createHearingTime || "10:00",
          court_location: createHearingCourt.trim(),
          branch_name: createHearingBranch.trim(),
          subject: createHearingSubject.trim(),
          required_actions: createHearingActions.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCreateHearingError(data.detail || "خطا در ثبت جلسه دادگاه در تاریخ انتخابی");
        return;
      }
      setShowCreateHearingForm(false);
      setCreateHearingSubject("");
      setCreateHearingActions("");
      onRefresh();
    } finally {
      setCreatingHearing(false);
    }
  }

  // Group hearings by YYYY-MM-DD local date key
  const hearingsByDayKey = useMemo(() => {
    const map = new Map<string, JudicialHearingItem[]>();
    for (const h of filteredHearings) {
      const k = toGregorianDayKey(h.hearing_at);
      if (!k) continue;
      const list = map.get(k) || [];
      list.push(h);
      map.set(k, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => String(a.hearing_time || "").localeCompare(String(b.hearing_time || "")));
    }
    return map;
  }, [filteredHearings]);

  // Build Jalali Month Grid for `cursorDate`
  const monthlyGrid = useMemo(() => {
    const jCursor = new DateObject({
      date: cursorDate,
      calendar: persian,
      locale: persian_fa,
    });
    const jYear = jCursor.year;
    const jMonthNumber = jCursor.month.number; // 1..12
    const jMonthName = jCursor.month.name;
    const daysInMonth = jCursor.month.length;

    const firstOfMonth = new DateObject({
      year: jYear,
      month: jMonthNumber,
      day: 1,
      calendar: persian,
      locale: persian_fa,
    });
    const firstGDate: Date = firstOfMonth.toDate();
    // JS getDay(): 0=Sun..6=Sat -> Persian week index: Sat=0, Sun=1, ..., Fri=6
    const startOffset = (firstGDate.getDay() + 1) % 7;

    const cells: {
      dayNumber: number | null;
      dayKey: string | null;
      dateObj: Date | null;
      jalaliFullLabel: string;
      hearings: JudicialHearingItem[];
    }[] = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({
        dayNumber: null,
        dayKey: null,
        dateObj: null,
        jalaliFullLabel: "",
        hearings: [],
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dObj = new DateObject({
        year: jYear,
        month: jMonthNumber,
        day: d,
        calendar: persian,
        locale: persian_fa,
      });
      const gDate: Date = dObj.toDate();
      const key = toGregorianDayKey(gDate);
      const weekdayName = PERSIAN_WEEKDAYS[(gDate.getDay() + 1) % 7];
      cells.push({
        dayNumber: d,
        dayKey: key,
        dateObj: gDate,
        jalaliFullLabel: `${weekdayName} ${d.toLocaleString("fa-IR")} ${jMonthName} ${jYear.toLocaleString("fa-IR")}`,
        hearings: hearingsByDayKey.get(key) || [],
      });
    }

    return {
      title: `${jMonthName} ${jYear.toLocaleString("fa-IR")}`,
      cells,
    };
  }, [cursorDate, hearingsByDayKey]);

  // Build Jalali Week Days (Saturday to Friday) for `cursorDate`
  const weeklyDays = useMemo(() => {
    const base = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth(),
      cursorDate.getDate()
    );
    const offsetFromSaturday = (base.getDay() + 1) % 7;
    const saturday = new Date(base);
    saturday.setDate(base.getDate() - offsetFromSaturday);

    const days: {
      weekdayName: string;
      dayKey: string;
      dateObj: Date;
      jalaliLabel: string;
      jalaliDayNum: number;
      hearings: JudicialHearingItem[];
    }[] = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(saturday);
      d.setDate(saturday.getDate() + i);
      const jObj = new DateObject({ date: d, calendar: persian, locale: persian_fa });
      const key = toGregorianDayKey(d);
      days.push({
        weekdayName: PERSIAN_WEEKDAYS[i],
        dayKey: key,
        dateObj: d,
        jalaliDayNum: jObj.day,
        jalaliLabel: `${PERSIAN_WEEKDAYS[i]} ${jObj.day.toLocaleString("fa-IR")} ${jObj.month.name}`,
        hearings: hearingsByDayKey.get(key) || [],
      });
    }
    return days;
  }, [cursorDate, hearingsByDayKey]);

  const selectedDayHearings = useMemo(
    () => hearingsByDayKey.get(selectedDayKey) || [],
    [hearingsByDayKey, selectedDayKey]
  );

  const selectedDayPersianTitle = useMemo(() => {
    const parts = selectedDayKey.split("-").map(Number);
    if (parts.length !== 3 || !parts[0]) return selectedDayKey;
    const gDate = new Date(parts[0], parts[1] - 1, parts[2]);
    const jObj = new DateObject({ date: gDate, calendar: persian, locale: persian_fa });
    const weekday = PERSIAN_WEEKDAYS[(gDate.getDay() + 1) % 7];
    return `${weekday} ${jObj.day.toLocaleString("fa-IR")} ${jObj.month.name} ${jObj.year.toLocaleString("fa-IR")}`;
  }, [selectedDayKey]);

  function shiftCalendar(dir: -1 | 1) {
    const next = new Date(cursorDate);
    if (viewMode === "monthly") {
      next.setDate(next.getDate() + dir * 30);
    } else if (viewMode === "weekly") {
      next.setDate(next.getDate() + dir * 7);
    } else {
      next.setDate(next.getDate() + dir * 1);
      setSelectedDayKey(toGregorianDayKey(next));
    }
    setCursorDate(next);
  }

  function goToToday() {
    const now = new Date();
    setCursorDate(now);
    setSelectedDayKey(toGregorianDayKey(now));
  }

  async function handleQuickMarkHearingHeld(h: JudicialHearingItem) {
    setMarkingId(h.id);
    try {
      const res = await fetch(`/api/v1/judicial/hearings/${h.id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "held",
          outcome_notes: "جلسه برگزار شد (ثبت از تقویم هوشمند جلسات قضایی).",
        }),
      });
      if (res.ok) {
        onRefresh();
      }
    } finally {
      setMarkingId(null);
    }
  }

  async function handleSaveModalHearingOutcome() {
    if (!selectedModalHearing) return;
    setModalSavingOutcome(true);
    setModalFeedbackMsg(null);
    try {
      const payload: Record<string, any> = {
        status: modalActionMode,
      };
      if (modalActionMode === "held") {
        payload.outcome_notes =
          modalOutcomeText.trim() || "جلسه برگزار شد (ثبت از پنجره تقویم هوشمند قضایی).";
      } else if (modalActionMode === "postponed") {
        payload.outcome_notes =
          modalOutcomeText.trim() || "جلسه دادگاه به تاریخ جدید تجدید وقت گردید.";
        payload.new_hearing_at = modalPostponeDate;
        payload.new_hearing_time = modalPostponeTime || "10:30";
      } else if (modalActionMode === "cancelled") {
        payload.outcome_notes = modalOutcomeText.trim() || "جلسه دادگاه لغو گردید.";
      }

      const res = await fetch(`/api/v1/judicial/hearings/${selectedModalHearing.id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setSelectedModalHearing((prev) =>
          prev
            ? {
                ...prev,
                status: modalActionMode,
                outcome_notes: payload.outcome_notes,
              }
            : null
        );
        if (modalActionMode === "postponed") {
          setModalFeedbackMsg(
            `وضعیت جلسه به «تجدیدشده» تغییر یافت و جلسه جدید در تاریخ ${formatJalaliDate(
              modalPostponeDate
            )} ساعت ${modalPostponeTime} در تقویم ثبت شد.`
          );
        } else if (modalActionMode === "cancelled") {
          setModalFeedbackMsg("وضعیت جلسه به «لغوشده» تغییر یافت و در پرونده ثبت گردید.");
        } else {
          setModalFeedbackMsg("نتیجه برگزاری جلسه با موفقیت در پرونده قضایی ثبت شد.");
        }
        onRefresh();
      }
    } finally {
      setModalSavingOutcome(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      {/* Calendar Header & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              تقویم هوشمند جلسات دادگاه (Smart Scheduler)
            </h3>
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              کلیک روی هر روز = جلسات آن روز · کلیک روی هر جلسه = ورود به پرونده کامل
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            نمایش جلسات دادگاه در تقویم · با کلیک روی هر روز جلسات آن روز نمایش داده
            می‌شود و با کلیک روی هر جلسه، مستقیماً وارد صفحه کامل پرونده قضایی مربوطه می‌شوید
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Action: Add Hearing on Selected Date */}
          <button
            type="button"
            onClick={openNewHearingForSelectedDate}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-indigo-700"
          >
            + ثبت جلسه جدید در تاریخ انتخابی
          </button>

          {/* Navigation Controls */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => shiftCalendar(-1)}
              className="rounded px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700"
            >
              ‹ قبلی
            </button>
            <button
              type="button"
              onClick={goToToday}
              className="rounded bg-white px-2.5 py-1 text-xs font-bold text-indigo-600 shadow-2xs dark:bg-slate-900 dark:text-indigo-400"
            >
              امروز
            </button>
            <button
              type="button"
              onClick={() => shiftCalendar(1)}
              className="rounded px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700"
            >
              بعدی ›
            </button>
          </div>

          {/* View Mode Selector: Daily / Weekly / Monthly */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {[
              { key: "daily", label: "نمای روزانه" },
              { key: "weekly", label: "نمای هفتگی" },
              { key: "monthly", label: "نمای ماهانه" },
            ].map((vm) => (
              <button
                key={vm.key}
                type="button"
                onClick={() => setViewMode(vm.key as "daily" | "weekly" | "monthly")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  viewMode === vm.key
                    ? "bg-slate-900 text-white shadow-2xs dark:bg-indigo-600"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                }`}
              >
                {vm.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hearing Status Filter Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="ml-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            فیلتر وضعیت جلسات تقویم:
          </span>
          {(
            [
              { key: "all", label: "همه جلسات", count: statusCounts.all },
              { key: "scheduled", label: "برنامه‌ریزی‌شده (آتی)", count: statusCounts.scheduled },
              { key: "held", label: "برگزارشده", count: statusCounts.held },
              { key: "postponed", label: "تجدیدشده", count: statusCounts.postponed },
              { key: "cancelled", label: "لغوشده", count: statusCounts.cancelled },
            ] as { key: "all" | JudicialHearingStatus; label: string; count: number }[]
          ).map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setHearingStatusFilter(st.key)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition tabular-nums ${
                hearingStatusFilter === st.key
                  ? "bg-slate-900 text-white shadow-2xs dark:bg-indigo-600"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {st.label} ({st.count.toLocaleString("fa-IR")})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="flex items-center gap-1">
            <i className="inline-block h-2 w-2 rounded-full bg-amber-500" /> آتی
          </span>
          <span className="flex items-center gap-1">
            <i className="inline-block h-2 w-2 rounded-full bg-emerald-500" /> برگزارشده
          </span>
          <span className="flex items-center gap-1">
            <i className="inline-block h-2 w-2 rounded-full bg-indigo-500" /> تجدیدشده
          </span>
          <span className="flex items-center gap-1">
            <i className="inline-block h-2 w-2 rounded-full bg-rose-500" /> لغوشده
          </span>
        </div>
      </div>

      {/* Collapsible Inline Form to Schedule a New Hearing on the Selected Calendar Day */}
      {showCreateHearingForm && (
        <form
          onSubmit={handleCreateHearingOnSelectedDay}
          className="mt-4 space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/30"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/70 pb-2.5 dark:border-indigo-900/60">
            <div>
              <span className="font-bold text-indigo-950 dark:text-indigo-200">
                ثبت جلسه دادگاه جدید در تاریخ انتخابی تقویم:{" "}
              </span>
              <span className="rounded bg-indigo-600 px-2 py-0.5 font-bold text-white">
                {selectedDayPersianTitle}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateHearingForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              انصراف ✕
            </button>
          </div>

          {createHearingError && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 p-2.5 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
              {createHearingError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                انتخاب پرونده قضایی مرتبط
              </label>
              <SearchableCombobox
                value={createHearingCaseId}
                onChange={(nextVal) => handleSelectCaseForNewHearing(nextVal)}
                options={cases.map((c) => ({
                  value: String(c.id),
                  label: `${c.case_number} — ${c.customer_name}`,
                  sublabel: [c.subject, c.customer_national_id ? `کد ملی: ${c.customer_national_id}` : "", c.customer_phone ? `موبایل: ${c.customer_phone}` : ""].filter(Boolean).join(" | "),
                  searchText: [c.case_number, c.archive_number, c.customer_name, c.customer_national_id, c.customer_phone, c.subject].filter(Boolean).join(" "),
                }))}
                placeholder="جستجو و انتخاب پرونده قضایی (شماره پرونده، نام مشتری، کد ملی، موبایل)..."
                emptyText="پرونده قضایی منطبق با جستجو یافت نشد."
                ariaLabel="انتخاب پرونده قضایی مرتبط"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                ساعت برگزاری جلسه
              </label>
              <input
                type="time"
                value={createHearingTime}
                onChange={(e) => setCreateHearingTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                موضوع جلسه دادگاه
              </label>
              <input
                type="text"
                value={createHearingSubject}
                onChange={(e) => setCreateHearingSubject(e.target.value)}
                placeholder="مثال: جلسه اول دادرسی و ارائه اصل قرارداد..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                محل دادگاه / مجتمع قضایی
              </label>
              <input
                type="text"
                value={createHearingCourt}
                onChange={(e) => setCreateHearingCourt(e.target.value)}
                placeholder="نام مرجع قضایی..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                شعبه رسیدگی‌کننده
              </label>
              <input
                type="text"
                value={createHearingBranch}
                onChange={(e) => setCreateHearingBranch(e.target.value)}
                placeholder="مثال: شعبه ۴ حقوقی"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                اقدامات و مدارک موردنیاز پیش از جلسه
              </label>
              <input
                type="text"
                value={createHearingActions}
                onChange={(e) => setCreateHearingActions(e.target.value)}
                placeholder="مثال: همراه داشتن اصل سفته‌ها، وکالت‌نامه و پرینت گردش حساب..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="submit"
              disabled={creatingHearing}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
            >
              {creatingHearing
                ? "در حال ثبت جلسه..."
                : `✓ ثبت جلسه در تاریخ ${selectedDayPersianTitle}`}
            </button>
          </div>
        </form>
      )}

      {/* Main Calendar Layout: Grid/Timeline + Selected Day Details Inspector */}
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left/Right 7 Cols: Calendar View */}
        <div className="lg:col-span-7">
          {viewMode === "monthly" && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {monthlyGrid.title}
                </span>
                <span className="text-[11px] text-slate-500">
                  با کلیک روی هر روز، جلسات آن روز در ستون روبه‌رو نمایش داده می‌شود
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-slate-500">
                {PERSIAN_WEEKDAYS.map((w) => (
                  <div key={w} className="py-1.5">
                    {w}
                  </div>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1.5">
                {monthlyGrid.cells.map((cell, idx) => {
                  if (!cell.dayKey || !cell.dayNumber) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="min-h-[76px] rounded-lg border border-transparent bg-slate-50/40 dark:bg-slate-800/20"
                      />
                    );
                  }
                  const isSelected = cell.dayKey === selectedDayKey;
                  const isToday = cell.dayKey === todayKey;
                  const hasHearings = cell.hearings.length > 0;
                  const hasScheduled = cell.hearings.some((h) => h.status === "scheduled");

                  return (
                    <div
                      key={cell.dayKey}
                      onClick={() => {
                        setSelectedDayKey(cell.dayKey!);
                        if (cell.dateObj) setCursorDate(cell.dateObj);
                      }}
                      className={`flex min-h-[76px] cursor-pointer flex-col justify-between rounded-xl border p-2 text-right transition ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/50"
                          : isToday
                          ? "border-amber-400 bg-amber-50/40 dark:border-amber-600 dark:bg-amber-950/20"
                          : hasHearings
                          ? "border-slate-300 bg-white hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-800/80"
                          : "border-slate-200/80 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            isToday
                              ? "rounded bg-amber-500 px-1.5 py-0.5 text-[11px] text-white"
                              : "text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          {cell.dayNumber.toLocaleString("fa-IR")}
                        </span>
                        {hasHearings && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums ${
                              hasScheduled ? "bg-amber-600" : "bg-emerald-600"
                            }`}
                          >
                            {cell.hearings.length.toLocaleString("fa-IR")} جلسه
                          </span>
                        )}
                      </div>

                      {hasHearings && (
                        <div className="mt-1.5 space-y-1">
                          {cell.hearings.slice(0, 2).map((h) => (
                            <button
                              key={h.id}
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setSelectedDayKey(cell.dayKey!);
                                openHearingCaseModal(h);
                              }}
                              title="کلیک جهت مشاهده جزئیات پرونده در پنجره شناور"
                              className={`block w-full truncate rounded px-1.5 py-0.5 text-right text-[10px] font-semibold transition hover:ring-1 hover:ring-indigo-500 ${
                                h.status === "scheduled"
                                  ? "bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200"
                                  : h.status === "held"
                                  ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200"
                                  : h.status === "postponed"
                                  ? "bg-indigo-100 text-indigo-900 dark:bg-indigo-950/80 dark:text-indigo-200"
                                  : "bg-rose-100 text-rose-900 dark:bg-rose-950/80 dark:text-rose-200"
                              }`}
                            >
                              {h.hearing_time} · {h.customer_name}
                            </button>
                          ))}
                          {cell.hearings.length > 2 && (
                            <div className="text-[9px] text-slate-500">
                              ‎+‎{(cell.hearings.length - 2).toLocaleString("fa-IR")} جلسه دیگر
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === "weekly" && (
            <div className="space-y-2.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  برنامه هفتگی جلسات ({weeklyDays[0]?.jalaliLabel} تا {weeklyDays[6]?.jalaliLabel})
                </span>
              </div>
              {weeklyDays.map((wd) => {
                const isSelected = wd.dayKey === selectedDayKey;
                const isToday = wd.dayKey === todayKey;
                return (
                  <div
                    key={wd.dayKey}
                    onClick={() => {
                      setSelectedDayKey(wd.dayKey);
                      setCursorDate(wd.dateObj);
                    }}
                    className={`cursor-pointer rounded-xl border p-3 transition ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50/60 dark:border-indigo-400 dark:bg-indigo-950/40"
                        : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {wd.jalaliLabel}
                        </span>
                        {isToday && (
                          <span className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                            امروز
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        {wd.hearings.length > 0
                          ? `${wd.hearings.length.toLocaleString("fa-IR")} جلسه ثبت‌شده`
                          : "بدون جلسه"}
                      </span>
                    </div>
                    {wd.hearings.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {wd.hearings.map((h) => (
                          <button
                            key={h.id}
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setSelectedDayKey(wd.dayKey);
                              openHearingCaseModal(h);
                            }}
                            className={`rounded-lg border px-2.5 py-1 text-right text-[11px] font-medium transition hover:shadow-xs ${
                              h.status === "scheduled"
                                ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                                : h.status === "held"
                                ? "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                                : "border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            }`}
                          >
                            ساعت {h.hearing_time} · {h.case_number} ({h.customer_name}) —{" "}
                            {JUDICIAL_HEARING_STATUS_LABELS[h.status]} · 🔍 مشاهده پرونده
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === "daily" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-700">
                <div>
                  <span className="text-xs text-slate-500">برنامه روزانه جلسات دادگاه:</span>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {selectedDayPersianTitle}
                  </h4>
                </div>
                <span className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white tabular-nums">
                  {selectedDayHearings.length.toLocaleString("fa-IR")} جلسه در این روز
                </span>
              </div>
              {selectedDayHearings.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  در تاریخ {selectedDayPersianTitle} هیچ جلسه دادگاهی ثبت نشده است. با دکمه‌های «قبلی»
                  و «بعدی» بین روزها جابه‌جا شوید یا با دکمه «+ ثبت جلسه جدید» جلسه‌ای ثبت کنید.
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {selectedDayHearings.map((h) => (
                    <div
                      key={h.id}
                      onClick={() => openHearingCaseModal(h)}
                      className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 text-xs transition hover:border-indigo-400 hover:shadow-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                          ساعت {h.hearing_time}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            کلیک جهت ورود به پرونده کامل
                          </span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold dark:bg-slate-800">
                            {JUDICIAL_HEARING_STATUS_LABELS[h.status]}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1 font-bold text-slate-900 dark:text-white">
                        {h.subject}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        پرونده: {h.case_number} · مشتری: {h.customer_name} ({h.customer_national_id}) ·
                        مرجع: {h.court_location} ({h.branch_name})
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right/Left 5 Cols: Selected Day Hearings Details Panel */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-700">
            <div>
              <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                جلسات دادگاه در روز انتخاب‌شده
              </span>
              <h4 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                {selectedDayPersianTitle}
              </h4>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={openNewHearingForSelectedDate}
                className="rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300"
              >
                + ثبت جلسه در این روز
              </button>
              <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white tabular-nums dark:bg-indigo-600">
                {selectedDayHearings.length.toLocaleString("fa-IR")} جلسه
              </span>
            </div>
          </div>

          {selectedDayHearings.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              در تاریخ <strong>{selectedDayPersianTitle}</strong> جلسه‌ای یافت نشد.
              <div className="mt-2 text-[11px] text-slate-400">
                روی روزهای دارای نشانگر در تقویم کلیک کنید تا جلسات آن روز نمایش داده شود، یا برای
                این تاریخ جلسه جدیدی ثبت نمایید.
              </div>
              <button
                type="button"
                onClick={openNewHearingForSelectedDate}
                className="mt-4 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
              >
                + ثبت جلسه دادگاه در {selectedDayPersianTitle}
              </button>
            </div>
          ) : (
            <div className="mt-3 max-h-[440px] space-y-3 overflow-y-auto pl-1">
              {selectedDayHearings.map((h) => (
                <div
                  key={h.id}
                  onClick={() => openHearingCaseModal(h)}
                  className="cursor-pointer space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs shadow-2xs transition hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-indigo-600 px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                        ساعت {h.hearing_time}
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                        {h.case_number}
                      </span>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                        h.status === "scheduled"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          : h.status === "held"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : h.status === "postponed"
                          ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                          : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                      }`}
                    >
                      {JUDICIAL_HEARING_STATUS_LABELS[h.status]}
                    </span>
                  </div>

                  <div className="font-bold text-slate-900 dark:text-white">{h.subject}</div>

                  <div className="space-y-1 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                    <div>
                      <strong>مشتری / شخص:</strong> {h.customer_name} (کد ملی:{" "}
                      <span className="font-mono tabular-nums">{h.customer_national_id}</span>)
                    </div>
                    <div>
                      <strong>قرارداد مرتبط:</strong>{" "}
                      <span className="font-mono tabular-nums">{h.application_number || "—"}</span>
                    </div>
                    <div>
                      <strong>مرجع و شعبه:</strong> {h.court_location} — {h.branch_name}
                    </div>
                    {h.required_actions && (
                      <div className="text-amber-800 dark:text-amber-300">
                        <strong>اقدامات موردنیاز:</strong> {h.required_actions}
                      </div>
                    )}
                    {h.outcome_notes && (
                      <div className="text-emerald-800 dark:text-emerald-300">
                        <strong>نتیجه ثبت‌شده:</strong> {h.outcome_notes}
                      </div>
                    )}
                  </div>

                  <div
                    className="flex flex-wrap items-center justify-end gap-1.5 pt-1"
                    onClick={(ev) => ev.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenJudicialCase(h.judicial_case_id, "summary")}
                      className="rounded-md border border-indigo-300 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200"
                    >
                      خلاصه پرونده
                    </button>
                    {h.status === "scheduled" && (
                      <button
                        type="button"
                        disabled={markingId === h.id}
                        onClick={() => handleQuickMarkHearingHeld(h)}
                        className="rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                      >
                        {markingId === h.id ? "در حال ثبت..." : "✓ ثبت برگزاری"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenJudicialCase(h.judicial_case_id, "hearings")}
                      className="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600"
                    >
                      پرونده کامل ←
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. Main Judicial Management Module («بخش قضایی»)
// ============================================================================
export function JudicialManagementView({
  currentUser,
  staffUsers,
  initialSelectedCaseId,
  initialActiveTab,
  initialPreset,
  onClearInitialSelection,
  onRefreshDashboard,
}: {
  currentUser: { id: number; username: string; role: string | null; permissions?: string[] } | null;
  staffUsers: { id: number; username: string; first_name: string; last_name: string; role_label?: string | null }[];
  initialSelectedCaseId: string | null;
  initialActiveTab: string | null;
  initialPreset: string | null;
  onClearInitialSelection: () => void;
  onRefreshDashboard: () => void;
}) {
  const [dashboardData, setDashboardData] = useState<JudicialDashboardPayload | null>(null);
  const [cases, setCases] = useState<JudicialCaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters (Basic + Advanced Search Panel + Column Sorting)
  const [preset, setPreset] = useState<string>(initialPreset || "all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [assignedFilter, setAssignedFilter] = useState<string>("all");
  const [courtFilter, setCourtFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(true);
  const [personNameFilter, setPersonNameFilter] = useState<string>("");
  const [dateFromFilter, setDateFromFilter] = useState<string>("");
  const [dateToFilter, setDateToFilter] = useState<string>("");
  const [minLoanAmountFilter, setMinLoanAmountFilter] = useState<string>("");
  const [maxLoanAmountFilter, setMaxLoanAmountFilter] = useState<string>("");
  const casesSort = useTableSort<
    | "created_date"
    | "case_number"
    | "customer_name"
    | "loan_amount"
    | "court_name"
    | "subject"
    | "status"
    | "next_hearing"
    | "is_blocked"
    | "assigned_to_name"
    | "priority"
  >();
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilterValue>("all");
  const calendarSort = useTableSort<
    | "hearing_at"
    | "alert"
    | "case_number"
    | "customer_name"
    | "application_number"
    | "court"
    | "subject"
  >();

  // Selected Case Detail Workspace (6-Tab View)
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(initialSelectedCaseId);
  const [activeTab, setActiveTab] = useState<
    "summary" | "hearings" | "notices" | "documents" | "verdicts" | "service_block"
  >((initialActiveTab as any) || "summary");

  // Create New Judicial Case Modal & Smart Lookup
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupResults, setLookupResults] = useState<JudicialLookupPersonResult[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [selectedPersonForCreate, setSelectedPersonForCreate] =
    useState<JudicialLookupPersonResult | null>(null);
  const [selectedContractIdForCreate, setSelectedContractIdForCreate] = useState<string>("");
  const [newCaseForm, setNewCaseForm] = useState({
    case_number: "",
    archive_number: "",
    court_name: "",
    branch_name: "",
    subject: "",
    description: "",
    created_date: new Date().toISOString(),
    status: "in_progress" as JudicialCaseStatus,
    assigned_to: currentUser?.id || 1,
    internal_notes: "",
  });
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Tab 1: Summary & Edit State
  const [editCaseForm, setEditCaseForm] = useState({
    case_number: "",
    archive_number: "",
    status: "in_progress" as JudicialCaseStatus,
    assigned_to: 1,
    court_name: "",
    branch_name: "",
    subject: "",
    description: "",
    internal_notes: "",
    status_note: "",
  });

  // Tab 2: Hearing Form & Postpone/Outcome State
  const [newHearingForm, setNewHearingForm] = useState({
    hearing_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    hearing_time: "10:00",
    court_location: "",
    branch_name: "",
    subject: "",
    required_actions: "",
  });
  const [editingHearingId, setEditingHearingId] = useState<string | null>(null);
  const [hearingActionMode, setHearingActionMode] = useState<
    "held" | "postponed" | "cancelled" | "edit" | null
  >(null);
  const [hearingOutcomeText, setHearingOutcomeText] = useState("");
  const [postponeNewDate, setPostponeNewDate] = useState<string>(
    new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
  );
  const [postponeNewTime, setPostponeNewTime] = useState("10:30");

  // Tab 3: Notice Form
  const [newNoticeForm, setNewNoticeForm] = useState({
    notice_number: "",
    issued_at: new Date().toISOString(),
    received_at: new Date().toISOString(),
    action_deadline_at: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
    has_deadline: true,
    subject: "",
    description: "",
  });
  const [noticeScanFile, setNoticeScanFile] = useState<File | null>(null);

  // Tab 4: Document Upload & Replace Form
  const [newDocForm, setNewDocForm] = useState({
    title: "",
    doc_category: "petition" as JudicialDocCategory,
    description: "",
    replaces_document_id: "",
  });
  const [docFile, setDocFile] = useState<File | null>(null);

  // Tab 5: Verdict Form
  const [newVerdictForm, setNewVerdictForm] = useState({
    verdict_number: "",
    issued_at: new Date().toISOString(),
    issuing_court: "",
    finality_status: "preliminary" as JudicialVerdictFinality,
    appeal_deadline_at: new Date(Date.now() + 20 * 24 * 3600 * 1000).toISOString(),
    has_appeal_deadline: true,
    execution_date: "",
    summary: "",
    notes: "",
    next_case_status: "verdict_issued" as JudicialCaseStatus,
  });
  const [verdictScanFile, setVerdictScanFile] = useState<File | null>(null);

  // Tab 6: Service Block / Unblock Form
  const [blockForm, setBlockForm] = useState({
    reason: "",
    description: "",
    scopes: ["all", "loan_contract", "guarantor", "financial_services"] as ServiceBlockScope[],
    duration_type: "indefinite" as "indefinite" | "temporary",
    expires_at: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
    confirmedIdentity: false,
  });
  const [unblockReasonText, setUnblockReasonText] = useState("");
  const [serviceHistoryCustomerId, setServiceHistoryCustomerId] = useState<string | null>(null);

  function normalizeFaEnDigits(input: string): string {
    return String(input || "")
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  }

  const activeAdvancedFiltersCount = useMemo(() => {
    let count = 0;
    if (personNameFilter.trim()) count++;
    if (statusFilter !== "all") count++;
    if (dateFromFilter) count++;
    if (dateToFilter) count++;
    if (minLoanAmountFilter.trim()) count++;
    if (maxLoanAmountFilter.trim()) count++;
    if (assignedFilter !== "all") count++;
    if (courtFilter.trim()) count++;
    if (searchQuery.trim()) count++;
    if (priorityFilter !== "all") count++;
    return count;
  }, [
    personNameFilter,
    statusFilter,
    dateFromFilter,
    dateToFilter,
    minLoanAmountFilter,
    maxLoanAmountFilter,
    assignedFilter,
    courtFilter,
    searchQuery,
    priorityFilter,
  ]);

  function resetAllCaseFilters() {
    setPreset("all");
    setStatusFilter("all");
    setAssignedFilter("all");
    setCourtFilter("");
    setSearchQuery("");
    setPersonNameFilter("");
    setDateFromFilter("");
    setDateToFilter("");
    setMinLoanAmountFilter("");
    setMaxLoanAmountFilter("");
    setPriorityFilter("all");
  }

  function computeJudicialCasePriority(jc: JudicialCaseItem): PriorityInfo {
    if (jc.status === "closed") {
      return {
        level: "low",
        label: getPriorityLabel("low"),
        probability: 10,
        reason: "پرونده قضایی مختومه‌شده",
      };
    }
    let score = 26;
    let reason = "در جریان رسیدگی عادی";
    if (jc.has_overdue_action) {
      score += 42;
      reason = "دارای ابلاغیه یا اقدام قانونی عقب‌افتاده";
    }
    if (jc.is_national_id_blocked) {
      score += 24;
      if (!jc.has_overdue_action) reason = "مسدودیت فعال خدمات کد ملی";
    }
    if (jc.next_hearing?.hearing_at) {
      const diffHours =
        (new Date(jc.next_hearing.hearing_at).getTime() - Date.now()) / 3600000;
      if (diffHours <= 72 && diffHours >= -24) {
        score += 30;
        reason = "جلسه دادگاه در کمتر از ۷۲ ساعت آینده";
      } else if (diffHours > 0) {
        score += 12;
        if (score < 65) reason = "دارای نوبت جلسه رسیدگی آتی";
      }
    }
    if (jc.status === "in_execution" || jc.status === "verdict_issued") {
      score += 14;
      if (reason === "در جریان رسیدگی عادی") {
        reason = jc.status === "in_execution" ? "در مرحله اجرای احکام" : "صادر شدن حکم دادگاه";
      }
    }
    if (Number(jc.application_requested_amount || 0) >= 1000000000) {
      score += 10;
    }
    score = Math.min(96, Math.max(12, score));
    const level: PriorityLevel = score >= 65 ? "high" : score >= 35 ? "medium" : "low";
    return {
      level,
      label: getPriorityLabel(level),
      probability: score,
      reason,
    };
  }

  function applyQuickDateRangeDays(days: number | null) {
    if (days === null) {
      setDateFromFilter("");
      setDateToFilter("");
      return;
    }
    const now = new Date();
    const from = new Date(now.getTime() - days * 24 * 3600 * 1000);
    from.setHours(0, 0, 0, 0);
    setDateFromFilter(from.toISOString());
    setDateToFilter(now.toISOString());
  }

  function applyQuickLoanRange(minVal: string, maxVal: string) {
    setMinLoanAmountFilter(minVal);
    setMaxLoanAmountFilter(maxVal);
  }

  // 3-state table sorting is managed by casesSort (useTableSort)

  const sortedAndFilteredCases = useMemo(() => {
    const cleanPerson = normalizeFaEnDigits(personNameFilter).trim().toLowerCase();
    const cleanSearch = normalizeFaEnDigits(searchQuery).trim().toLowerCase();
    const cleanCourt = normalizeFaEnDigits(courtFilter).trim().toLowerCase();
    const cleanMinStr = normalizeFaEnDigits(minLoanAmountFilter).replace(/[^\d]/g, "");
    const cleanMaxStr = normalizeFaEnDigits(maxLoanAmountFilter).replace(/[^\d]/g, "");
    const minLoan = cleanMinStr ? Number(cleanMinStr) : null;
    const maxLoan = cleanMaxStr ? Number(cleanMaxStr) : null;
    const fromMs = dateFromFilter
      ? new Date(new Date(dateFromFilter).setHours(0, 0, 0, 0)).getTime()
      : null;
    const toMs = dateToFilter
      ? new Date(new Date(dateToFilter).setHours(23, 59, 59, 999)).getTime()
      : null;

    const filtered = cases.filter((jc) => {
      if (statusFilter !== "all" && jc.status !== statusFilter) return false;
      if (assignedFilter !== "all" && String(jc.assigned_to) !== assignedFilter) return false;
      if (cleanPerson) {
        const custNameNorm = normalizeFaEnDigits(jc.customer_name || "").toLowerCase();
        if (!custNameNorm.includes(cleanPerson)) return false;
      }
      if (cleanCourt) {
        const courtHay = normalizeFaEnDigits(`${jc.court_name} ${jc.branch_name}`).toLowerCase();
        if (!courtHay.includes(cleanCourt)) return false;
      }
      if (cleanSearch) {
        const hay = normalizeFaEnDigits(
          [
            jc.case_number,
            jc.archive_number || "",
            jc.customer_name,
            jc.customer_national_id,
            jc.customer_phone,
            jc.application_number || "",
            jc.court_name,
            jc.branch_name,
            jc.subject,
          ].join(" ")
        ).toLowerCase();
        if (!hay.includes(cleanSearch)) return false;
      }
      if (fromMs !== null && Number.isFinite(fromMs)) {
        const createdMs = new Date(jc.created_date).getTime();
        if (createdMs < fromMs) return false;
      }
      if (toMs !== null && Number.isFinite(toMs)) {
        const createdMs = new Date(jc.created_date).getTime();
        if (createdMs > toMs) return false;
      }
      if (minLoan !== null && Number.isFinite(minLoan)) {
        const amt = Number(jc.application_requested_amount || 0);
        if (amt < minLoan) return false;
      }
      if (maxLoan !== null && Number.isFinite(maxLoan)) {
        const amt = Number(jc.application_requested_amount || 0);
        if (amt > maxLoan) return false;
      }
      if (priorityFilter !== "all") {
        const pInfo = computeJudicialCasePriority(jc);
        if (pInfo.level !== priorityFilter) return false;
      }
      return true;
    });

    return applyTableSort(
      filtered,
      casesSort.sortState,
      {
        created_date: (a, b) => compareDate(a.created_date, b.created_date),
        case_number: (a, b) => compareCodeOrNumber(a.case_number, b.case_number),
        customer_name: (a, b) => comparePersianText(a.customer_name, b.customer_name),
        loan_amount: (a, b) =>
          compareNumeric(a.application_requested_amount || 0, b.application_requested_amount || 0),
        court_name: (a, b) =>
          comparePersianText(`${a.court_name} ${a.branch_name}`, `${b.court_name} ${b.branch_name}`),
        subject: (a, b) => comparePersianText(a.subject, b.subject),
        status: (a, b) => comparePersianText(a.status_label || a.status, b.status_label || b.status),
        next_hearing: (a, b) => compareDate(a.next_hearing?.hearing_at, b.next_hearing?.hearing_at),
        is_blocked: (a, b) => compareBool(a.is_national_id_blocked, b.is_national_id_blocked),
        assigned_to_name: (a, b) => comparePersianText(a.assigned_to_name, b.assigned_to_name),
        priority: (a, b) => {
          const pa = computeJudicialCasePriority(a);
          const pb = computeJudicialCasePriority(b);
          const rDiff = getPriorityRank(pa.level) - getPriorityRank(pb.level);
          if (rDiff !== 0) return rDiff;
          return (pa.probability || 0) - (pb.probability || 0);
        },
      },
      (a, b) => {
        const pa = computeJudicialCasePriority(a);
        const pb = computeJudicialCasePriority(b);
        const rDiff = getPriorityRank(pb.level) - getPriorityRank(pa.level);
        if (rDiff !== 0) return rDiff;
        const pDiff = (pb.probability || 0) - (pa.probability || 0);
        if (pDiff !== 0) return pDiff;
        return compareDate(b.created_date, a.created_date);
      }
    );
  }, [
    cases,
    statusFilter,
    assignedFilter,
    personNameFilter,
    courtFilter,
    searchQuery,
    dateFromFilter,
    dateToFilter,
    minLoanAmountFilter,
    maxLoanAmountFilter,
    priorityFilter,
    casesSort.sortState,
  ]);

  const judicialPriorityCounts = useMemo(() => {
    const counts = { all: cases.length, high: 0, medium: 0, low: 0 };
    for (const jc of cases) {
      const p = computeJudicialCasePriority(jc);
      counts[p.level] += 1;
    }
    return counts;
  }, [cases]);

  function buildJudicialCasesExportOptions() {
    return {
      filename: `omid-judicial-cases-${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: "پرونده‌های قضایی",
      title: "گزارش جامع پرونده‌های قضایی و حقوقی — سامانه امید",
      subtitle: `تعداد پرونده فیلترشده: ${sortedAndFilteredCases.length.toLocaleString("fa-IR")} از ${cases.length.toLocaleString("fa-IR")}`,
      headers: [
        "شماره پرونده قضایی",
        "شماره بایگانی ثنا",
        "تاریخ ثبت",
        "نام شخص / مشتری",
        "کد ملی",
        "شماره همراه",
        "شماره قرارداد تسهیلات",
        "مبلغ تسهیلات (تومان)",
        "اولویت رسیدگی",
        "شاخص اولویت (درصد)",
        "علت اولویت رسیدگی",
        "مرجع قضایی و شعبه",
        "موضوع دعوا",
        "وضعیت پرونده",
        "جلسه بعدی دادگاه",
        "وضعیت مسدودیت خدمات",
        "مسئول پیگیری",
      ],
      rows: sortedAndFilteredCases.map((jc) => {
        const p = computeJudicialCasePriority(jc);
        return [
          jc.case_number,
          jc.archive_number || "—",
          formatJalaliDate(jc.created_date),
          jc.customer_name,
          jc.customer_national_id,
          jc.customer_phone || "—",
          jc.application_number || "—",
          Number(jc.application_requested_amount || 0),
          p.label,
          `\u200E٪\u200E${(p.probability || 0).toLocaleString("fa-IR")}`,
          p.reason || "—",
          `${jc.court_name} (${jc.branch_name})`,
          jc.subject,
          jc.status_label || jc.status,
          jc.next_hearing
            ? `${formatJalaliDate(jc.next_hearing.hearing_at)} ساعت ${jc.next_hearing.hearing_time}`
            : "بدون جلسه آتی",
          jc.is_national_id_blocked ? "کد ملی مسدود" : "آزاد",
          jc.assigned_to_name || "—",
        ];
      }),
    };
  }

  function exportJudicialCasesToXlsx() {
    exportStyledExcelXlsx(buildJudicialCasesExportOptions());
  }

  function exportJudicialCasesToPdf() {
    exportStyledPdfReport(buildJudicialCasesExportOptions());
  }

  function printJudicialCasesDirectly() {
    printStyledTableReport(buildJudicialCasesExportOptions());
  }

  const filteredTotalLoanAmount = useMemo(() => {
    return sortedAndFilteredCases.reduce(
      (sum, jc) => sum + Number(jc.application_requested_amount || 0),
      0
    );
  }, [sortedAndFilteredCases]);

  async function fetchJudicialData() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams();
      if (preset && preset !== "calendar") params.set("preset", preset);
      if (statusFilter && statusFilter !== "all") params.set("status", statusFilter);
      if (assignedFilter && assignedFilter !== "all") params.set("assigned_to", assignedFilter);
      if (courtFilter.trim()) params.set("court_name", courtFilter.trim());
      if (personNameFilter.trim()) params.set("person_name", personNameFilter.trim());
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (dateFromFilter) params.set("date_from", dateFromFilter);
      if (dateToFilter) params.set("date_to", dateToFilter);
      const cleanMin = normalizeFaEnDigits(minLoanAmountFilter).replace(/[^\d]/g, "");
      const cleanMax = normalizeFaEnDigits(maxLoanAmountFilter).replace(/[^\d]/g, "");
      if (cleanMin) params.set("min_loan_amount", cleanMin);
      if (cleanMax) params.set("max_loan_amount", cleanMax);

      const [dashRes, casesRes] = await Promise.all([
        fetch("/api/v1/judicial/dashboard/"),
        fetch(`/api/v1/judicial/cases/?${params.toString()}`),
      ]);
      if (dashRes.ok) {
        const dashJson = await dashRes.json();
        setDashboardData(dashJson);
      }
      if (casesRes.ok) {
        const casesJson = await casesRes.json();
        setCases(casesJson);
      } else {
        const errJson = await casesRes.json().catch(() => ({}));
        setErrorMsg(errJson.detail || "خطا در بارگذاری فهرست پرونده‌های قضایی");
      }
    } catch (err) {
      setErrorMsg((err as Error).message || "خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchJudicialData();
  }, [
    preset,
    statusFilter,
    assignedFilter,
    courtFilter,
    personNameFilter,
    searchQuery,
    dateFromFilter,
    dateToFilter,
    minLoanAmountFilter,
    maxLoanAmountFilter,
  ]);

  useEffect(() => {
    if (initialSelectedCaseId) {
      setSelectedCaseId(initialSelectedCaseId);
      if (initialActiveTab) setActiveTab(initialActiveTab as any);
      onClearInitialSelection();
    }
  }, [initialSelectedCaseId, initialActiveTab]);

  useEffect(() => {
    if (initialPreset) {
      setPreset(initialPreset);
    }
  }, [initialPreset]);

  const selectedCase = useMemo(() => {
    if (!selectedCaseId) return null;
    const fromFiltered = cases.find((c) => c.id === selectedCaseId);
    if (fromFiltered) return fromFiltered;
    return dashboardData?.cases.find((c) => c.id === selectedCaseId) || null;
  }, [selectedCaseId, cases, dashboardData]);

  useEffect(() => {
    if (selectedCase) {
      setEditCaseForm({
        case_number: selectedCase.case_number || "",
        archive_number: selectedCase.archive_number || "",
        status: selectedCase.status,
        assigned_to: selectedCase.assigned_to,
        court_name: selectedCase.court_name,
        branch_name: selectedCase.branch_name,
        subject: selectedCase.subject,
        description: selectedCase.description,
        internal_notes: selectedCase.internal_notes,
        status_note: "",
      });
      setNewHearingForm((prev) => ({
        ...prev,
        court_location: selectedCase.court_name,
        branch_name: selectedCase.branch_name,
      }));
      setNewVerdictForm((prev) => ({
        ...prev,
        issuing_court: `${selectedCase.court_name} - ${selectedCase.branch_name}`,
      }));
    }
  }, [selectedCase?.id, selectedCase?.case_number, selectedCase?.archive_number]);

  // Smart Lookup effect when creating a case
  useEffect(() => {
    if (!showCreateModal) return;
    let active = true;
    setLookupLoading(true);
    fetch(`/api/v1/judicial/lookup/?q=${encodeURIComponent(lookupQuery.trim())}`)
      .then((r) => r.json())
      .then((data) => {
        if (active && Array.isArray(data)) {
          setLookupResults(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLookupLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showCreateModal, lookupQuery]);

  function notifySuccess(msg: string) {
    setSuccessMsg(msg);
    setErrorMsg(null);
    setTimeout(() => {
      setSuccessMsg((cur) => (cur === msg ? null : cur));
    }, 5000);
  }

  async function handleCreateJudicialCase(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPersonForCreate) {
      setErrorMsg("لطفاً ابتدا شخص یا قرارداد موردنظر را از طریق جستجوی هوشمند انتخاب کنید.");
      return;
    }
    if (
      !newCaseForm.case_number.trim() ||
      !newCaseForm.archive_number.trim() ||
      !newCaseForm.court_name.trim() ||
      !newCaseForm.branch_name.trim() ||
      !newCaseForm.subject.trim()
    ) {
      setErrorMsg(
        "وارد کردن شماره پرونده قضایی، شماره بایگانی، مرجع قضایی، شعبه قضایی و موضوع پرونده (مطابق سامانه ثنا) الزامی است."
      );
      return;
    }
    setSubmittingCreate(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/judicial/cases/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newCaseForm,
          customer_id: selectedPersonForCreate.customer_id,
          application_id: selectedContractIdForCreate || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.detail || "خطا در ثبت پرونده قضایی جدید");
        return;
      }
      setShowCreateModal(false);
      setSelectedPersonForCreate(null);
      setSelectedContractIdForCreate("");
      setNewCaseForm({
        case_number: "",
        archive_number: "",
        court_name: "",
        branch_name: "",
        subject: "",
        description: "",
        created_date: new Date().toISOString(),
        status: "in_progress",
        assigned_to: currentUser?.id || 1,
        internal_notes: "",
      });
      await fetchJudicialData();
      onRefreshDashboard();
      setSelectedCaseId(data.id);
      setActiveTab("summary");
      notifySuccess(`پرونده قضایی «${data.case_number}» (بایگانی ${data.archive_number || "—"}) با موفقیت ایجاد شد.`);
    } finally {
      setSubmittingCreate(false);
    }
  }

  async function handleSaveCaseSummary(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCase) return;
    setErrorMsg(null);
    const res = await fetch(`/api/v1/judicial/cases/${selectedCase.id}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editCaseForm),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.detail || "خطا در ذخیره تغییرات پرونده قضایی");
      return;
    }
    await fetchJudicialData();
    onRefreshDashboard();
    notifySuccess("تغییرات مشخصات و وضعیت پرونده قضایی با موفقیت ذخیره شد.");
  }

  async function handleDeleteJudicialCase() {
    if (!selectedCase) return;
    const res = await fetch(`/api/v1/judicial/cases/${selectedCase.id}/`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.detail || "خطا در حذف پرونده قضایی");
      return;
    }
    setSelectedCaseId(null);
    await fetchJudicialData();
    onRefreshDashboard();
    notifySuccess(data.detail || "پرونده قضایی حذف شد.");
  }

  async function handleAddHearing(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCase) return;
    if (!newHearingForm.subject.trim()) {
      setErrorMsg("موضوع جلسه دادگاه الزامی است.");
      return;
    }
    const res = await fetch(`/api/v1/judicial/cases/${selectedCase.id}/hearings/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newHearingForm),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.detail || "خطا در ثبت جلسه دادگاه");
      return;
    }
    setNewHearingForm((prev) => ({ ...prev, subject: "", required_actions: "" }));
    await fetchJudicialData();
    onRefreshDashboard();
    notifySuccess("جلسه دادگاه جدید ثبت شد و در موتور یادآور ۴۸ ساعته قرار گرفت.");
  }

  async function handleUpdateHearingStatus(hearing: JudicialHearingItem) {
    if (!hearingActionMode) return;
    const payload: Record<string, any> = {};
    if (hearingActionMode === "held") {
      payload.status = "held";
      payload.outcome_notes =
        hearingOutcomeText.trim() || "جلسه برگزار شد و صورتجلسه در پرونده ثبت گردید.";
    } else if (hearingActionMode === "cancelled") {
      payload.status = "cancelled";
      payload.outcome_notes = hearingOutcomeText.trim() || "جلسه لغو گردید.";
    } else if (hearingActionMode === "postponed") {
      payload.status = "postponed";
      payload.outcome_notes = hearingOutcomeText.trim() || "جلسه به تاریخ جدید تجدید گردید.";
      payload.new_hearing_at = postponeNewDate;
      payload.new_hearing_time = postponeNewTime;
    } else if (hearingActionMode === "edit") {
      payload.hearing_at = postponeNewDate;
      payload.hearing_time = postponeNewTime;
      payload.outcome_notes = hearingOutcomeText.trim();
    }

    const res = await fetch(`/api/v1/judicial/hearings/${hearing.id}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.detail || "خطا در به‌روزرسانی وضعیت جلسه");
      return;
    }
    setEditingHearingId(null);
    setHearingActionMode(null);
    setHearingOutcomeText("");
    await fetchJudicialData();
    onRefreshDashboard();
    notifySuccess("وضعیت جلسه دادگاه و یادآورهای داشبورد با موفقیت به‌روزرسانی شد.");
  }

  async function handleAddNotice(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCase) return;
    if (!newNoticeForm.notice_number.trim() || !newNoticeForm.subject.trim()) {
      setErrorMsg("شماره ابلاغیه و موضوع ابلاغیه الزامی است.");
      return;
    }
    const fd = new FormData();
    fd.append("notice_number", newNoticeForm.notice_number.trim());
    fd.append("issued_at", newNoticeForm.issued_at);
    fd.append("received_at", newNoticeForm.received_at);
    if (newNoticeForm.has_deadline && newNoticeForm.action_deadline_at) {
      fd.append("action_deadline_at", newNoticeForm.action_deadline_at);
    }
    fd.append("subject", newNoticeForm.subject.trim());
    fd.append("description", newNoticeForm.description.trim());
    if (noticeScanFile) {
      fd.append("file", noticeScanFile);
    }

    const res = await fetch(`/api/v1/judicial/cases/${selectedCase.id}/notices/`, {
      method: "POST",
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.detail || "خطا در ثبت ابلاغیه قضایی");
      return;
    }
    setNewNoticeForm((prev) => ({
      ...prev,
      notice_number: "",
      subject: "",
      description: "",
    }));
    setNoticeScanFile(null);
    await fetchJudicialData();
    onRefreshDashboard();
    notifySuccess("ابلاغیه قضایی با موفقیت ثبت شد.");
  }

  async function handleToggleNoticeActionCompleted(notice: JudicialNoticeItem) {
    const res = await fetch(`/api/v1/judicial/notices/${notice.id}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action_completed: !notice.action_completed }),
    });
    if (res.ok) {
      await fetchJudicialData();
      onRefreshDashboard();
      notifySuccess("وضعیت اقدام ابلاغیه به‌روزرسانی شد.");
    }
  }

  async function handleUploadDocument(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCase) return;
    if (!newDocForm.title.trim()) {
      setErrorMsg("عنوان مدرک الزامی است.");
      return;
    }
    const fd = new FormData();
    fd.append("title", newDocForm.title.trim());
    fd.append("doc_category", newDocForm.doc_category);
    fd.append("description", newDocForm.description.trim());
    if (newDocForm.replaces_document_id) {
      fd.append("replaces_document_id", newDocForm.replaces_document_id);
    }
    if (docFile) {
      fd.append("file", docFile);
    }

    const res = await fetch(`/api/v1/judicial/cases/${selectedCase.id}/documents/`, {
      method: "POST",
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.detail || "خطا در بارگذاری مدرک قضایی");
      return;
    }
    setNewDocForm({
      title: "",
      doc_category: "petition",
      description: "",
      replaces_document_id: "",
    });
    setDocFile(null);
    await fetchJudicialData();
    notifySuccess("مدرک قضایی بارگذاری و در سوابق پرونده ثبت شد.");
  }

  async function handleDeleteDocument(docId: string) {
    const res = await fetch(`/api/v1/judicial/documents/${docId}/`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.detail || "خطا در حذف مدرک قضایی");
      return;
    }
    await fetchJudicialData();
    notifySuccess("مدرک حذف شد و رویداد آن در تاریخچه امنیتی ثبت گردید.");
  }

  async function handleAddVerdict(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCase) return;
    if (!newVerdictForm.verdict_number.trim() || !newVerdictForm.summary.trim()) {
      setErrorMsg("شماره دادنامه و نتیجه/مفاد حکم الزامی است.");
      return;
    }
    const fd = new FormData();
    fd.append("verdict_number", newVerdictForm.verdict_number.trim());
    fd.append("issued_at", newVerdictForm.issued_at);
    fd.append("issuing_court", newVerdictForm.issuing_court.trim());
    fd.append("finality_status", newVerdictForm.finality_status);
    if (newVerdictForm.has_appeal_deadline && newVerdictForm.appeal_deadline_at) {
      fd.append("appeal_deadline_at", newVerdictForm.appeal_deadline_at);
    }
    if (newVerdictForm.execution_date) {
      fd.append("execution_date", newVerdictForm.execution_date);
    }
    fd.append("summary", newVerdictForm.summary.trim());
    fd.append("notes", newVerdictForm.notes.trim());
    fd.append("next_case_status", newVerdictForm.next_case_status);
    if (verdictScanFile) {
      fd.append("file", verdictScanFile);
    }

    const res = await fetch(`/api/v1/judicial/cases/${selectedCase.id}/verdicts/`, {
      method: "POST",
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.detail || "خطا در ثبت حکم دادگاه");
      return;
    }
    setNewVerdictForm((prev) => ({
      ...prev,
      verdict_number: "",
      summary: "",
      notes: "",
    }));
    setVerdictScanFile(null);
    await fetchJudicialData();
    onRefreshDashboard();
    notifySuccess("دادنامه و حکم دادگاه با موفقیت ثبت و وضعیت پرونده به‌روزرسانی شد.");
  }

  async function handleBlockNationalId(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCase) return;
    if (!blockForm.confirmedIdentity) {
      setErrorMsg("لطفاً صحت کد ملی و هویت شخص را پیش از اعمال مسدودیت تأیید کنید.");
      return;
    }
    if (!blockForm.reason.trim()) {
      setErrorMsg("وارد کردن علت و توضیح مسدودسازی کد ملی الزامی است.");
      return;
    }
    const res = await fetch(`/api/v1/judicial/cases/${selectedCase.id}/service-blocks/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reason: blockForm.reason.trim(),
        description: blockForm.description.trim(),
        scope: blockForm.scopes,
        duration_type: blockForm.duration_type,
        expires_at: blockForm.duration_type === "temporary" ? blockForm.expires_at : null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.detail || "خطا در مسدودسازی کد ملی");
      return;
    }
    setBlockForm((prev) => ({
      ...prev,
      reason: "",
      description: "",
      confirmedIdentity: false,
    }));
    await fetchJudicialData();
    onRefreshDashboard();
    notifySuccess(
      `کد ملی «${selectedCase.customer_national_id}» (${selectedCase.customer_name}) در سطح مرکزی سامانه مسدود شد.`
    );
  }

  async function handleUnblockNationalId(blockId: string) {
    if (!unblockReasonText.trim()) {
      setErrorMsg("ثبت علت و توضیحات لغو مسدودیت الزامی است.");
      return;
    }
    const res = await fetch(`/api/v1/judicial/service-blocks/${blockId}/unblock/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unblock_reason: unblockReasonText.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.detail || "خطا در رفع مسدودیت کد ملی");
      return;
    }
    setUnblockReasonText("");
    await fetchJudicialData();
    onRefreshDashboard();
    notifySuccess("مسدودیت خدمات کد ملی لغو شد و در گزارش ممیزی ثبت گردید.");
  }

  const kpis = dashboardData?.kpis || {
    total_cases: 0,
    active_cases: 0,
    closed_cases: 0,
    suspended_cases: 0,
    upcoming_hearings: 0,
    today_hearings: 0,
    reminders_48h_count: 0,
    new_notices: 0,
    near_or_overdue_actions: 0,
    overdue_actions: 0,
    blocked_persons_count: 0,
    verdict_issued_cases: 0,
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Smart 48h Court Hearing & Judicial Deadline Alert Banner (Exclusively in Judicial Section) */}
      <JudicialHearingReminderTopBanner
        dashboardData={dashboardData}
        onOpenJudicialCase={(caseId, tab) => {
          setSelectedCaseId(caseId);
          setActiveTab((tab as any) || "hearings");
        }}
        onNavigateToJudicialCalendar={() => {
          setSelectedCaseId(null);
          setPreset("calendar");
        }}
      />

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            مدیریت پرونده‌های قضایی و محدودیت خدمات کد ملی
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            متصل به بانک اطلاعاتی اشخاص، مشتریان و قراردادهای تسهیلاتی · پایش خودکار جلسات دادگاه،
            ابلاغیه‌ها، مستندات، آرای قضایی و مسدودیت سراسری خدمات
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {selectedCase && (
            <button
              type="button"
              onClick={() => setSelectedCaseId(null)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              ← بازگشت به فهرست پرونده‌های قضایی
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowCreateModal(true);
              setErrorMsg(null);
            }}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            + تشکیل پرونده قضایی جدید
          </button>
        </div>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3.5 text-xs font-medium text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          {successMsg}
        </div>
      )}

      {/* Section 11: 8 Management KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {[
          { key: "all", label: "کل پرونده‌های قضایی", value: kpis.total_cases, color: "text-slate-900 dark:text-white" },
          { key: "active", label: "پرونده‌های فعال", value: kpis.active_cases, color: "text-blue-600 dark:text-blue-400" },
          { key: "closed", label: "پرونده‌های مختومه", value: kpis.closed_cases, color: "text-emerald-600 dark:text-emerald-400" },
          { key: "upcoming_hearing", label: "جلسات پیش‌رو", value: kpis.upcoming_hearings, color: "text-amber-600 dark:text-amber-400" },
          { key: "overdue_actions", label: "ابلاغیه‌های جدید/باز", value: kpis.new_notices, color: "text-purple-600 dark:text-purple-400" },
          { key: "overdue_actions", label: "اقدامات دارای مهلت نزدیک", value: kpis.near_or_overdue_actions, color: "text-orange-600 dark:text-orange-400" },
          { key: "blocked_persons", label: "اشخاص دارای مسدودیت", value: kpis.blocked_persons_count, color: "text-rose-600 dark:text-rose-400" },
          { key: "has_verdict", label: "دارای حکم صادرشده", value: kpis.verdict_issued_cases, color: "text-indigo-600 dark:text-indigo-400" },
        ].map((stat, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setSelectedCaseId(null);
              setPreset(stat.key);
            }}
            className={`flex flex-col justify-between rounded-xl border p-3.5 text-right transition ${
              preset === stat.key && !selectedCaseId
                ? "border-slate-900 bg-slate-50 dark:border-indigo-500 dark:bg-slate-800"
                : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
            }`}
          >
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {stat.label}
            </span>
            <span className={`mt-2 text-xl font-bold tabular-nums ${stat.color}`}>
              {stat.value.toLocaleString("fa-IR")}
            </span>
          </button>
        ))}
      </div>

      {/* Main Content: Either Selected Case 6-Tab Workspace OR Filterable Cases List / Calendar */}
      {selectedCase ? (
        <div className="space-y-5">
          {/* Connected Person & Contract Header Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                    شماره پرونده ثنا: {selectedCase.case_number}
                  </span>
                  <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200 tabular-nums">
                    شماره بایگانی: {selectedCase.archive_number || "—"}
                  </span>
                  <span
                    className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeTone(
                      selectedCase.status
                    )}`}
                  >
                    {selectedCase.status_label}
                  </span>
                  {selectedCase.is_national_id_blocked && (
                    <span className="rounded-md bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      کد ملی مسدودشده در سامانه
                    </span>
                  )}
                </div>
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {selectedCase.subject}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>مرجع قضایی: {selectedCase.court_name}</span>
                  <span>·</span>
                  <span>شعبه قضایی: {selectedCase.branch_name}</span>
                  <span>·</span>
                  <span>شماره بایگانی: {selectedCase.archive_number || "—"}</span>
                  <span>·</span>
                  <span>مسئول پیگیری: {selectedCase.assigned_to_name}</span>
                  <span>·</span>
                  <span>تاریخ تشکیل: {formatJalaliDate(selectedCase.created_date)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("service_block")}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    selectedCase.is_national_id_blocked
                      ? "border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
                      : "bg-rose-600 text-white hover:bg-rose-700"
                  }`}
                >
                  {selectedCase.is_national_id_blocked
                    ? "مدیریت / رفع مسدودیت کد ملی"
                    : "مسدودسازی خدمات کد ملی"}
                </button>
                {selectedCase.permissions.can_delete && (
                  <button
                    type="button"
                    onClick={handleDeleteJudicialCase}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    حذف پرونده
                  </button>
                )}
              </div>
            </div>

            {/* Linked Person & Contract Info Strip */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <span className="text-[11px] text-slate-500">شخص / مشتری متصل در سامانه</span>
                <div className="mt-1 text-xs font-bold text-slate-900 dark:text-white">
                  {selectedCase.customer_name}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <span className="text-[11px] text-slate-500">کد ملی / شناسه ملی و موبایل</span>
                <div className="mt-1 font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                  {selectedCase.customer_national_id} · {selectedCase.customer_phone}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <span className="text-[11px] text-slate-500">قرارداد / پرونده تسهیلاتی متصل</span>
                <div className="mt-1 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                  {selectedCase.application_number || "بدون قرارداد خاص (عمومی شخص)"}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <span className="text-[11px] text-slate-500">مبلغ قرارداد تسهیلاتی مرتبط</span>
                <div className="mt-1 text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                  {selectedCase.application_requested_amount
                    ? `${formatFaMoney(selectedCase.application_requested_amount)} تومان`
                    : "—"}
                </div>
              </div>
            </div>

            {/* 6-Tab Navigation Bar */}
            <div className="mt-5 flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2 dark:border-slate-800">
              {[
                { key: "summary", label: "۱. خلاصه و وضعیت پرونده" },
                {
                  key: "hearings",
                  label: `۲. جلسات دادگاه (${selectedCase.hearings.length.toLocaleString("fa-IR")})`,
                },
                {
                  key: "notices",
                  label: `۳. ابلاغیه‌های قضایی (${selectedCase.notices.length.toLocaleString("fa-IR")})`,
                },
                {
                  key: "documents",
                  label: `۴. مدارک و مستندات (${selectedCase.documents.length.toLocaleString("fa-IR")})`,
                },
                {
                  key: "verdicts",
                  label: `۵. ثبت حکم و رأی نهایی (${selectedCase.verdicts.length.toLocaleString("fa-IR")})`,
                },
                {
                  key: "service_block",
                  label: `۶. مسدودیت خدمات کد ملی ${
                    selectedCase.is_national_id_blocked ? "(فعال)" : ""
                  }`,
                },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key as any)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                    activeTab === t.key
                      ? "bg-slate-900 text-white dark:bg-indigo-600"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: Summary, Status & Event History */}
            {activeTab === "summary" && (
              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <form onSubmit={handleSaveCaseSummary} className="space-y-4 lg:col-span-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    مدیریت و ویرایش مشخصات پرونده قضایی (سامانه ثنا)، شعبه و وضعیت پرونده
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200">
                        شماره پرونده قضایی (سامانه ثنا) *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={toPersianDigits(editCaseForm.case_number)}
                        onChange={(e) =>
                          setEditCaseForm((p) => ({ ...p, case_number: normalizeToEnglishDigits(e.target.value) }))
                        }
                        placeholder="شماره پرونده ثنا را وارد کنید"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200">
                        شماره بایگانی پرونده (سامانه ثنا) *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={toPersianDigits(editCaseForm.archive_number)}
                        onChange={(e) =>
                          setEditCaseForm((p) => ({ ...p, archive_number: normalizeToEnglishDigits(e.target.value) }))
                        }
                        placeholder="شماره بایگانی شعبه در ثنا"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        مرجع قضایی یا نام دادگاه *
                      </label>
                      <input
                        type="text"
                        required
                        value={editCaseForm.court_name}
                        onChange={(e) =>
                          setEditCaseForm((p) => ({ ...p, court_name: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200">
                        شعبه قضایی رسیدگی‌کننده *
                      </label>
                      <input
                        type="text"
                        required
                        value={editCaseForm.branch_name}
                        onChange={(e) =>
                          setEditCaseForm((p) => ({ ...p, branch_name: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        وضعیت پرونده قضایی
                      </label>
                      <select
                        value={editCaseForm.status}
                        onChange={(e) =>
                          setEditCaseForm((p) => ({
                            ...p,
                            status: e.target.value as JudicialCaseStatus,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {Object.entries(JUDICIAL_STATUS_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        مسئول پیگیری در شرکت
                      </label>
                      <select
                        value={editCaseForm.assigned_to}
                        onChange={(e) =>
                          setEditCaseForm((p) => ({ ...p, assigned_to: Number(e.target.value) }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {staffUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.first_name} {u.last_name} ({u.role_label || u.username})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      موضوع پرونده قضایی
                    </label>
                    <input
                      type="text"
                      value={editCaseForm.subject}
                      onChange={(e) => setEditCaseForm((p) => ({ ...p, subject: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      شرح مشکل قضایی و خواسته شرکت
                    </label>
                    <textarea
                      rows={3}
                      value={editCaseForm.description}
                      onChange={(e) =>
                        setEditCaseForm((p) => ({ ...p, description: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      توضیحات و یادداشت‌های داخلی (محرمانه ویژه واحد حقوقی و مدیریت)
                    </label>
                    <textarea
                      rows={3}
                      value={editCaseForm.internal_notes}
                      onChange={(e) =>
                        setEditCaseForm((p) => ({ ...p, internal_notes: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600"
                    >
                      ذخیره تغییرات پرونده
                    </button>
                  </div>
                </form>

                {/* Case Audit & Event History */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
                    سوابق و تایم‌لاین رویدادهای پرونده
                  </h3>
                  <div className="max-h-96 space-y-3 overflow-y-auto pl-1">
                    {selectedCase.events.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-lg border border-slate-200/80 bg-white p-3 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {ev.title}
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {formatJalaliDate(ev.created_at, true)}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600 dark:text-slate-300">{ev.detail}</p>
                        <div className="mt-1.5 text-[11px] text-slate-400">
                          ثبت‌کننده: {ev.actor_name} ({ev.actor_username})
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Court Hearings & Important Dates */}
            {activeTab === "hearings" && (
              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <form onSubmit={handleAddHearing} className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    ثبت جلسه دادگاه جدید
                  </h3>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      تاریخ برگزاری جلسه
                    </label>
                    <DatePicker
                      calendar={persian}
                      locale={persian_fa}
                      value={new Date(newHearingForm.hearing_at)}
                      onChange={(val: any) => {
                        if (val && typeof val.toDate === "function") {
                          setNewHearingForm((p) => ({
                            ...p,
                            hearing_at: val.toDate().toISOString(),
                          }));
                        }
                      }}
                      inputClass="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      ساعت برگزاری (مثال: 10:30)
                    </label>
                    <input
                      type="time"
                      value={newHearingForm.hearing_time}
                      onChange={(e) =>
                        setNewHearingForm((p) => ({ ...p, hearing_time: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      محل یا مرجع برگزاری
                    </label>
                    <input
                      type="text"
                      value={newHearingForm.court_location}
                      onChange={(e) =>
                        setNewHearingForm((p) => ({ ...p, court_location: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      شعبه دادگاه
                    </label>
                    <input
                      type="text"
                      value={newHearingForm.branch_name}
                      onChange={(e) =>
                        setNewHearingForm((p) => ({ ...p, branch_name: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      موضوع جلسه
                    </label>
                    <input
                      type="text"
                      required
                      value={newHearingForm.subject}
                      onChange={(e) =>
                        setNewHearingForm((p) => ({ ...p, subject: e.target.value }))
                      }
                      placeholder="مثال: جلسه اول رسیدگی و استماع دفاعیات"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      توضیحات و اقدامات موردنیاز پیش از جلسه
                    </label>
                    <textarea
                      rows={2}
                      value={newHearingForm.required_actions}
                      onChange={(e) =>
                        setNewHearingForm((p) => ({ ...p, required_actions: e.target.value }))
                      }
                      placeholder="مثال: ارائه اصل قرارداد و لایحه دفاعیه"
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600"
                  >
                    ثبت جلسه و فعال‌سازی یادآور خودکار
                  </button>
                </form>

                <div className="space-y-3 lg:col-span-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    فهرست جلسات دادگاه این پرونده ({selectedCase.hearings.length.toLocaleString("fa-IR")})
                  </h3>
                  {selectedCase.hearings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                      هنوز جلسه دادگاهی برای این پرونده ثبت نشده است.
                    </div>
                  ) : (
                    selectedCase.hearings.map((h) => (
                      <div
                        key={h.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded px-2 py-0.5 font-bold ${
                                h.status === "scheduled"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                  : h.status === "held"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                              }`}
                            >
                              {JUDICIAL_HEARING_STATUS_LABELS[h.status]}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {h.subject}
                            </span>
                          </div>
                          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                            {formatJalaliDate(h.hearing_at)} — ساعت {h.hearing_time}
                          </span>
                        </div>

                        <div className="mt-2 text-slate-600 dark:text-slate-400">
                          مرجع: {h.court_location} · {h.branch_name}
                        </div>
                        {h.required_actions && (
                          <div className="mt-1.5 rounded bg-slate-50 p-2 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            <strong>اقدامات موردنیاز:</strong> {h.required_actions}
                          </div>
                        )}
                        {h.outcome_notes && (
                          <div className="mt-1.5 rounded bg-emerald-50/70 p-2 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                            <strong>نتیجه و توضیحات پس از جلسه:</strong> {h.outcome_notes}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                          {h.status === "scheduled" && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingHearingId(h.id);
                                  setHearingActionMode("held");
                                  setHearingOutcomeText(h.outcome_notes || "");
                                }}
                                className="rounded bg-emerald-600 px-3 py-1 text-white hover:bg-emerald-700"
                              >
                                ثبت برگزاری و نتیجه جلسه
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingHearingId(h.id);
                                  setHearingActionMode("postponed");
                                  setHearingOutcomeText("");
                                }}
                                className="rounded border border-amber-400 bg-amber-50 px-3 py-1 text-amber-900 hover:bg-amber-100"
                              >
                                تجدید جلسه (تنظیم تاریخ جدید)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingHearingId(h.id);
                                  setHearingActionMode("cancelled");
                                  setHearingOutcomeText("");
                                }}
                                className="rounded border border-slate-300 px-3 py-1 text-slate-600 hover:bg-slate-100"
                              >
                                لغو جلسه
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingHearingId(h.id);
                              setHearingActionMode("edit");
                              setPostponeNewDate(h.hearing_at);
                              setPostponeNewTime(h.hearing_time);
                              setHearingOutcomeText(h.outcome_notes || "");
                            }}
                            className="rounded border border-slate-200 px-2.5 py-1 text-slate-600 hover:bg-slate-50"
                          >
                            ویرایش تاریخ / نتیجه
                          </button>
                        </div>

                        {editingHearingId === h.id && hearingActionMode && (
                          <div className="mt-3 space-y-3 rounded-lg border border-indigo-200 bg-indigo-50/40 p-3 dark:border-indigo-900 dark:bg-slate-800">
                            <div className="font-bold text-slate-800 dark:text-slate-100">
                              {hearingActionMode === "held" &&
                                "ثبت نتیجه برگزاری جلسه (یادآوری فعال ۴۸ ساعته این جلسه حذف خواهد شد)"}
                              {hearingActionMode === "postponed" &&
                                "تجدید جلسه دادگاه (یادآوری قبلی غیرفعال و برای تاریخ جدید تنظیم می‌شود)"}
                              {hearingActionMode === "cancelled" &&
                                "لغو جلسه دادگاه (یادآوری فعال غیرفعال می‌شود)"}
                              {hearingActionMode === "edit" && "ویرایش زمان و توضیحات جلسه"}
                            </div>

                            {(hearingActionMode === "postponed" ||
                              hearingActionMode === "edit") && (
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                  <label className="mb-1 block text-[11px] font-medium">
                                    تاریخ جدید جلسه
                                  </label>
                                  <DatePicker
                                    calendar={persian}
                                    locale={persian_fa}
                                    value={new Date(postponeNewDate)}
                                    onChange={(val: any) => {
                                      if (val && typeof val.toDate === "function") {
                                        setPostponeNewDate(val.toDate().toISOString());
                                      }
                                    }}
                                    inputClass="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="mb-1 block text-[11px] font-medium">
                                    ساعت جدید جلسه
                                  </label>
                                  <input
                                    type="time"
                                    value={postponeNewTime}
                                    onChange={(e) => setPostponeNewTime(e.target.value)}
                                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums"
                                  />
                                </div>
                              </div>
                            )}

                            <div>
                              <label className="mb-1 block text-[11px] font-medium">
                                نتیجه جلسه و توضیحات پس از برگزاری / علت تغییر
                              </label>
                              <textarea
                                rows={2}
                                value={hearingOutcomeText}
                                onChange={(e) => setHearingOutcomeText(e.target.value)}
                                placeholder="شرح تصمیم دادگاه، صورتجلسه یا علت تجدید..."
                                className="w-full rounded border border-slate-300 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                              />
                            </div>

                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingHearingId(null);
                                  setHearingActionMode(null);
                                }}
                                className="rounded border border-slate-300 bg-white px-3 py-1 text-xs"
                              >
                                انصراف
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateHearingStatus(h)}
                                className="rounded bg-indigo-600 px-3.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
                              >
                                تأیید و ثبت
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: Judicial Notices */}
            {activeTab === "notices" && (
              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <form
                  onSubmit={handleAddNotice}
                  className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    ثبت ابلاغیه قضایی جدید
                  </h3>
                  <div>
                    <label className="mb-1 block text-xs font-medium">شماره ابلاغیه (۱۶ رقمی ثنا)</label>
                    <input
                      type="text"
                      required
                      value={newNoticeForm.notice_number}
                      onChange={(e) =>
                        setNewNoticeForm((p) => ({ ...p, notice_number: e.target.value }))
                      }
                      placeholder="مثال: 1405221000984120"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium">تاریخ صدور</label>
                      <DatePicker
                        calendar={persian}
                        locale={persian_fa}
                        value={new Date(newNoticeForm.issued_at)}
                        onChange={(val: any) => {
                          if (val && typeof val.toDate === "function") {
                            setNewNoticeForm((p) => ({
                              ...p,
                              issued_at: val.toDate().toISOString(),
                            }));
                          }
                        }}
                        inputClass="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">تاریخ دریافت/اطلاع</label>
                      <DatePicker
                        calendar={persian}
                        locale={persian_fa}
                        value={new Date(newNoticeForm.received_at)}
                        onChange={(val: any) => {
                          if (val && typeof val.toDate === "function") {
                            setNewNoticeForm((p) => ({
                              ...p,
                              received_at: val.toDate().toISOString(),
                            }));
                          }
                        }}
                        inputClass="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={newNoticeForm.has_deadline}
                        onChange={(e) =>
                          setNewNoticeForm((p) => ({ ...p, has_deadline: e.target.checked }))
                        }
                      />
                      دارای مهلت اقدام قانونی (فعال‌سازی هشدار مهلت)
                    </label>
                    {newNoticeForm.has_deadline && (
                      <div className="mt-1.5">
                        <DatePicker
                          calendar={persian}
                          locale={persian_fa}
                          value={new Date(newNoticeForm.action_deadline_at)}
                          onChange={(val: any) => {
                            if (val && typeof val.toDate === "function") {
                              setNewNoticeForm((p) => ({
                                ...p,
                                action_deadline_at: val.toDate().toISOString(),
                              }));
                            }
                          }}
                          inputClass="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">موضوع ابلاغیه</label>
                    <input
                      type="text"
                      required
                      value={newNoticeForm.subject}
                      onChange={(e) =>
                        setNewNoticeForm((p) => ({ ...p, subject: e.target.value }))
                      }
                      placeholder="مثال: اخطار رفع نقص / ابلاغ وقت رسیدگی"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">توضیحات ابلاغیه</label>
                    <textarea
                      rows={2}
                      value={newNoticeForm.description}
                      onChange={(e) =>
                        setNewNoticeForm((p) => ({ ...p, description: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      فایل اسکن یا تصویر ابلاغیه
                    </label>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => setNoticeScanFile(e.target.files?.[0] || null)}
                      className="w-full text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600"
                  >
                    ثبت ابلاغیه در پرونده
                  </button>
                </form>

                <div className="space-y-3 lg:col-span-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    ابلاغیه‌های ثبت‌شده ({selectedCase.notices.length.toLocaleString("fa-IR")})
                  </h3>
                  {selectedCase.notices.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                      ابلاغیه‌ای برای این پرونده ثبت نشده است.
                    </div>
                  ) : (
                    selectedCase.notices.map((n) => {
                      const isOverdue =
                        !n.action_completed &&
                        n.action_deadline_at &&
                        new Date(n.action_deadline_at).getTime() < Date.now();
                      return (
                        <div
                          key={n.id}
                          className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                                شماره ابلاغیه: {n.notice_number}
                              </span>
                              {n.action_deadline_at && (
                                <span
                                  className={`rounded px-2 py-0.5 font-semibold ${
                                    n.action_completed
                                      ? "bg-emerald-100 text-emerald-800"
                                      : isOverdue
                                      ? "bg-red-600 text-white"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {n.action_completed
                                    ? "اقدام انجام‌شده"
                                    : isOverdue
                                    ? "مهلت اقدام منقضی‌شده!"
                                    : "دارای مهلت اقدام فعال"}
                                </span>
                              )}
                            </div>
                            <span className="text-slate-500 tabular-nums">
                              صدور: {formatJalaliDate(n.issued_at)} · دریافت:{" "}
                              {formatJalaliDate(n.received_at)}
                            </span>
                          </div>
                          <div className="mt-2 font-bold text-slate-900 dark:text-white">
                            {n.subject}
                          </div>
                          {n.description && (
                            <p className="mt-1 text-slate-600 dark:text-slate-300">
                              {n.description}
                            </p>
                          )}
                          {n.action_deadline_at && (
                            <div className="mt-2 text-[11px] font-medium text-amber-800 dark:text-amber-300 tabular-nums">
                              مهلت قانونی اقدام: {formatJalaliDate(n.action_deadline_at, true)}
                            </div>
                          )}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                            <a
                              href={`/api/v1/judicial/notices/${n.id}/download/`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                            >
                              دانلود اسکن ابلاغیه ({n.scan_filename || "PDF"})
                            </a>
                            <button
                              type="button"
                              onClick={() => handleToggleNoticeActionCompleted(n)}
                              className={`rounded px-3 py-1 text-xs font-medium ${
                                n.action_completed
                                  ? "border border-slate-300 text-slate-600"
                                  : "bg-emerald-600 text-white hover:bg-emerald-700"
                              }`}
                            >
                              {n.action_completed
                                ? "بازگردانی به وضعیت در انتظار اقدام"
                                : "ثبت انجام اقدام ابلاغیه"}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: Documents & Attachments Management */}
            {activeTab === "documents" && (
              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <form
                  onSubmit={handleUploadDocument}
                  className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    بارگذاری مدرک و مستند قضایی
                  </h3>
                  <div>
                    <label className="mb-1 block text-xs font-medium">عنوان مدرک</label>
                    <input
                      type="text"
                      required
                      value={newDocForm.title}
                      onChange={(e) => setNewDocForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="مثال: لایحه دفاعیه شعبه ۲۴ حقوقی"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">نوع مدرک (دسته‌بندی)</label>
                    <select
                      value={newDocForm.doc_category}
                      onChange={(e) =>
                        setNewDocForm((p) => ({
                          ...p,
                          doc_category: e.target.value as JudicialDocCategory,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      {Object.entries(JUDICIAL_DOC_CATEGORY_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      جایگزینی با مدرک قبلی (اختیاری)
                    </label>
                    <select
                      value={newDocForm.replaces_document_id}
                      onChange={(e) =>
                        setNewDocForm((p) => ({ ...p, replaces_document_id: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="">مدرک جدید مستقل (بدون جایگزینی)</option>
                      {selectedCase.documents.map((d) => (
                        <option key={d.id} value={d.id}>
                          جایگزین: {d.document_number} — {d.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">توضیحات مدرک</label>
                    <textarea
                      rows={2}
                      value={newDocForm.description}
                      onChange={(e) =>
                        setNewDocForm((p) => ({ ...p, description: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">انتخاب فایل مستند</label>
                    <input
                      type="file"
                      onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                      className="w-full text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600"
                  >
                    بارگذاری و ثبت در پرونده
                  </button>
                </form>

                <div className="space-y-3 lg:col-span-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    مدارک و مستندات پرونده ({selectedCase.documents.length.toLocaleString("fa-IR")})
                  </h3>
                  {selectedCase.documents.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                      مدرکی برای این پرونده بارگذاری نشده است.
                    </div>
                  ) : (
                    selectedCase.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                              {doc.document_number}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {JUDICIAL_DOC_CATEGORY_LABELS[doc.doc_category] || doc.doc_category}
                            </span>
                            {doc.replaces_document_number && (
                              <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800">
                                جایگزین {doc.replaces_document_number}
                              </span>
                            )}
                          </div>
                          <span className="text-slate-400 tabular-nums">
                            {formatJalaliDate(doc.created_at, true)}
                          </span>
                        </div>
                        <div className="mt-1.5 font-bold text-slate-900 dark:text-white">
                          {doc.title}
                        </div>
                        {doc.description && (
                          <p className="mt-1 text-slate-600 dark:text-slate-300">
                            {doc.description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800">
                          <div>
                            فایل: {doc.original_filename} ({formatFileSizeFa(doc.size_bytes)}) ·
                            بارگذار: {doc.uploaded_by_name}
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href={`/api/v1/judicial/documents/${doc.id}/download/?inline=1`}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                            >
                              مشاهده
                            </a>
                            <a
                              href={`/api/v1/judicial/documents/${doc.id}/download/`}
                              className="rounded bg-indigo-600 px-2.5 py-1 font-medium text-white hover:bg-indigo-500"
                            >
                              دانلود
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                setNewDocForm((p) => ({
                                  ...p,
                                  title: `${doc.title} (نسخه اصلاحی)`,
                                  doc_category: doc.doc_category,
                                  replaces_document_id: doc.id,
                                }))
                              }
                              className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1 font-medium text-amber-800 hover:bg-amber-100"
                            >
                              جایگزینی
                            </button>
                            {selectedCase.permissions.can_delete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteDocument(doc.id)}
                                className="rounded border border-red-200 px-2.5 py-1 font-medium text-red-600 hover:bg-red-50"
                              >
                                حذف
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: Verdicts & Final Judgment */}
            {activeTab === "verdicts" && (
              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <form
                  onSubmit={handleAddVerdict}
                  className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    ثبت حکم یا رأی دادگاه (دادنامه)
                  </h3>
                  <div>
                    <label className="mb-1 block text-xs font-medium">شماره دادنامه یا رأی</label>
                    <input
                      type="text"
                      required
                      value={newVerdictForm.verdict_number}
                      onChange={(e) =>
                        setNewVerdictForm((p) => ({ ...p, verdict_number: e.target.value }))
                      }
                      placeholder="مثال: 140540390001284561"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium">تاریخ صدور حکم</label>
                      <DatePicker
                        calendar={persian}
                        locale={persian_fa}
                        value={new Date(newVerdictForm.issued_at)}
                        onChange={(val: any) => {
                          if (val && typeof val.toDate === "function") {
                            setNewVerdictForm((p) => ({
                              ...p,
                              issued_at: val.toDate().toISOString(),
                            }));
                          }
                        }}
                        inputClass="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">وضعیت قطعیت رأی</label>
                      <select
                        value={newVerdictForm.finality_status}
                        onChange={(e) =>
                          setNewVerdictForm((p) => ({
                            ...p,
                            finality_status: e.target.value as JudicialVerdictFinality,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {Object.entries(JUDICIAL_VERDICT_FINALITY_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">مرجع صادرکننده رأی</label>
                    <input
                      type="text"
                      value={newVerdictForm.issuing_court}
                      onChange={(e) =>
                        setNewVerdictForm((p) => ({ ...p, issuing_court: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={newVerdictForm.has_appeal_deadline}
                        onChange={(e) =>
                          setNewVerdictForm((p) => ({
                            ...p,
                            has_appeal_deadline: e.target.checked,
                          }))
                        }
                      />
                      دارای مهلت اعتراض یا تجدیدنظرخواهی
                    </label>
                    {newVerdictForm.has_appeal_deadline && (
                      <div className="mt-1.5">
                        <DatePicker
                          calendar={persian}
                          locale={persian_fa}
                          value={new Date(newVerdictForm.appeal_deadline_at)}
                          onChange={(val: any) => {
                            if (val && typeof val.toDate === "function") {
                              setNewVerdictForm((p) => ({
                                ...p,
                                appeal_deadline_at: val.toDate().toISOString(),
                              }));
                            }
                          }}
                          inputClass="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      نتیجه و مفاد حکم دادگاه
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={newVerdictForm.summary}
                      onChange={(e) =>
                        setNewVerdictForm((p) => ({ ...p, summary: e.target.value }))
                      }
                      placeholder="خلاصه رأی، مبلغ محکوم‌به، خسارت تأخیر تأدیه و تکالیف اجرایی..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      تغییر وضعیت پرونده پس از ثبت این رأی
                    </label>
                    <select
                      value={newVerdictForm.next_case_status}
                      onChange={(e) =>
                        setNewVerdictForm((p) => ({
                          ...p,
                          next_case_status: e.target.value as JudicialCaseStatus,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      {Object.entries(JUDICIAL_STATUS_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">فایل اسکن حکم دادگاه</label>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => setVerdictScanFile(e.target.files?.[0] || null)}
                      className="w-full text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600"
                  >
                    ثبت دادنامه و به‌روزرسانی وضعیت پرونده
                  </button>
                </form>

                <div className="space-y-3 lg:col-span-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    سوابق احکام و آرای صادره ({selectedCase.verdicts.length.toLocaleString("fa-IR")})
                  </h3>
                  {selectedCase.verdicts.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                      هنوز حکم یا دادنامه‌ای برای این پرونده ثبت نشده است.
                    </div>
                  ) : (
                    selectedCase.verdicts.map((v) => (
                      <div
                        key={v.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                              دادنامه: {v.verdict_number}
                            </span>
                            <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                              {JUDICIAL_VERDICT_FINALITY_LABELS[v.finality_status]}
                            </span>
                          </div>
                          <span className="text-slate-500 tabular-nums">
                            تاریخ صدور: {formatJalaliDate(v.issued_at)}
                          </span>
                        </div>
                        <div className="mt-1.5 text-slate-600 dark:text-slate-400">
                          مرجع صادرکننده: {v.issuing_court}
                        </div>
                        <p className="mt-2 rounded-lg bg-slate-50 p-3 leading-relaxed text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                          {v.summary}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 tabular-nums">
                          <div>
                            {v.appeal_deadline_at && (
                              <span>
                                مهلت تجدیدنظر: {formatJalaliDate(v.appeal_deadline_at)} ·{" "}
                              </span>
                            )}
                            {v.execution_date && (
                              <span>تاریخ اجرای حکم: {formatJalaliDate(v.execution_date)} · </span>
                            )}
                            <span>ثبت‌کننده: {v.recorded_by_name}</span>
                          </div>
                          <a
                            href={`/api/v1/judicial/verdicts/${v.id}/download/`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            دانلود فایل اسکن دادنامه
                          </a>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 6: Central National ID Service Blocking & Unblocking */}
            {activeTab === "service_block" && (
              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Identity Confirmation & Block / Unblock Action Card */}
                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-5 dark:border-slate-800 dark:bg-slate-800/40">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    کنترل مرکزی مسدودیت خدمات کد ملی در کل شرکت
                  </h3>

                  {/* Identity Verification Box Before Confirming Block */}
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                    <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                      مشخصات هویتی صاحب کد ملی متصل به این پرونده قضایی:
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-slate-500">نام و نام خانوادگی / شخص: </span>
                        <strong className="text-slate-900 dark:text-white">
                          {selectedCase.customer_name}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">کد ملی / شناسه ملی: </span>
                        <strong className="font-mono text-sm text-rose-600 dark:text-rose-400 tabular-nums">
                          {selectedCase.customer_national_id}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">شماره موبایل: </span>
                        <span className="font-mono tabular-nums">{selectedCase.customer_phone}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">شماره قرارداد مرتبط: </span>
                        <span className="font-mono tabular-nums">
                          {selectedCase.application_number || "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {selectedCase.active_service_block ? (
                    <div className="space-y-3 rounded-xl border border-rose-300 bg-rose-50/80 p-4 text-xs dark:border-rose-800 dark:bg-rose-950/40">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-rose-800 dark:text-rose-200">
                          مسدودیت فعال روی کد ملی {selectedCase.customer_national_id}
                        </span>
                        <span className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          {selectedCase.active_service_block.duration_type === "indefinite"
                            ? "تا اطلاع ثانوی"
                            : `موقت تا ${formatJalaliDate(
                                selectedCase.active_service_block.expires_at
                              )}`}
                        </span>
                      </div>
                      <p className="text-slate-800 dark:text-slate-200">
                        <strong>علت مسدودسازی:</strong> {selectedCase.active_service_block.reason}
                      </p>
                      {selectedCase.active_service_block.description && (
                        <p className="text-slate-600 dark:text-slate-300">
                          {selectedCase.active_service_block.description}
                        </p>
                      )}
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                        ثبت‌شده توسط: {selectedCase.active_service_block.blocked_by_name} در تاریخ{" "}
                        {formatJalaliDate(selectedCase.active_service_block.blocked_at, true)}
                      </div>

                      {selectedCase.permissions.can_block_service && (
                        <div className="mt-3 space-y-2 border-t border-rose-200 pt-3 dark:border-rose-800">
                          <label className="block font-semibold text-slate-800 dark:text-slate-200">
                            علت و توضیحات لغو مسدودیت خدمات (الزامی جهت رفع محدودیت):
                          </label>
                          <textarea
                            rows={2}
                            value={unblockReasonText}
                            onChange={(e) => setUnblockReasonText(e.target.value)}
                            placeholder="مثال: تسویه کامل بدهی اجرایی و صدور گواهی مختومه شدن پرونده..."
                            className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUnblockNationalId(selectedCase.active_service_block!.id)
                            }
                            className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            لغو مسدودیت کد ملی و فعال‌سازی مجدد خدمات
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleBlockNationalId} className="space-y-3.5 text-xs">
                      <div>
                        <label className="mb-1.5 block font-semibold text-slate-800 dark:text-slate-200">
                          دامنه خدمات مشمول مسدودیت:
                        </label>
                        <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                          {(
                            Object.entries(SERVICE_BLOCK_SCOPE_LABELS) as [
                              ServiceBlockScope,
                              string
                            ][]
                          ).map(([scopeKey, scopeLbl]) => (
                            <label key={scopeKey} className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={blockForm.scopes.includes(scopeKey)}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setBlockForm((p) => ({
                                    ...p,
                                    scopes: checked
                                      ? Array.from(new Set([...p.scopes, scopeKey]))
                                      : p.scopes.filter((s) => s !== scopeKey),
                                  }));
                                }}
                              />
                              <span>{scopeLbl}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block font-medium">مدت زمان مسدودیت</label>
                          <select
                            value={blockForm.duration_type}
                            onChange={(e) =>
                              setBlockForm((p) => ({
                                ...p,
                                duration_type: e.target.value as "indefinite" | "temporary",
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            <option value="indefinite">تا اطلاع ثانوی (دائمی تا رفع دستی)</option>
                            <option value="temporary">موقت تا تاریخ مشخص</option>
                          </select>
                        </div>
                        {blockForm.duration_type === "temporary" && (
                          <div>
                            <label className="mb-1 block font-medium">تاریخ پایان مسدودیت</label>
                            <DatePicker
                              calendar={persian}
                              locale={persian_fa}
                              value={new Date(blockForm.expires_at)}
                              onChange={(val: any) => {
                                if (val && typeof val.toDate === "function") {
                                  setBlockForm((p) => ({
                                    ...p,
                                    expires_at: val.toDate().toISOString(),
                                  }));
                                }
                              }}
                              inputClass="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="mb-1 block font-semibold">
                          علت مسدودسازی خدمات (الزامی):
                        </label>
                        <input
                          type="text"
                          required
                          value={blockForm.reason}
                          onChange={(e) =>
                            setBlockForm((p) => ({ ...p, reason: e.target.value }))
                          }
                          placeholder="مثال: نکول اقساط تسهیلات و جریان داشتن دعوای مطالبه وجه"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block font-medium">توضیحات تکمیلی مسدودسازی:</label>
                        <textarea
                          rows={2}
                          value={blockForm.description}
                          onChange={(e) =>
                            setBlockForm((p) => ({ ...p, description: e.target.value }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>

                      <label className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50/60 p-2.5 font-medium text-rose-900 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
                        <input
                          type="checkbox"
                          checked={blockForm.confirmedIdentity}
                          onChange={(e) =>
                            setBlockForm((p) => ({ ...p, confirmedIdentity: e.target.checked }))
                          }
                        />
                        <span>
                          کد ملی «{selectedCase.customer_national_id}» و هویت «
                          {selectedCase.customer_name}» را بررسی کرده و مسدودسازی خدمات را تأیید
                          می‌کنم.
                        </span>
                      </label>

                      <button
                        type="submit"
                        className="w-full rounded-lg bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        تأیید و اعمال مسدودسازی خدمات برای این کد ملی
                      </button>
                    </form>
                  )}
                </div>

                {/* Full Audit History of Service Blocks on this National ID */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    سوابق مسدودسازی و رفع مسدودیت کد ملی ({selectedCase.customer_national_id})
                  </h3>
                  {selectedCase.service_blocks_history.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                      سابقه‌ای از مسدودیت خدمات برای این کد ملی ثبت نشده است.
                    </div>
                  ) : (
                    selectedCase.service_blocks_history.map((blk) => (
                      <div
                        key={blk.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded px-2 py-0.5 font-bold ${
                              blk.is_active
                                ? "bg-rose-600 text-white"
                                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {blk.is_active ? "مسدودیت فعال" : "رفع مسدودیت شده (غیرفعال)"}
                          </span>
                          <span className="text-slate-500 tabular-nums">
                            ثبت: {formatJalaliDate(blk.blocked_at, true)}
                          </span>
                        </div>
                        <p className="mt-2 font-semibold text-slate-900 dark:text-white">
                          علت مسدودسازی: {blk.reason}
                        </p>
                        <div className="mt-1 text-slate-600 dark:text-slate-400">
                          دامنه محدودیت:{" "}
                          {blk.scope.map((s) => SERVICE_BLOCK_SCOPE_LABELS[s] || s).join("، ")}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500">
                          مسدودکننده: {blk.blocked_by_name} ({blk.blocked_by_username})
                        </div>
                        {blk.unblocked_at && (
                          <div className="mt-2 rounded bg-emerald-50 p-2 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                            <div>
                              <strong>رفع مسدودیت توسط:</strong> {blk.unblocked_by_name} در تاریخ{" "}
                              {formatJalaliDate(blk.unblocked_at, true)}
                            </div>
                            <div>
                              <strong>علت رفع مسدودیت:</strong> {blk.unblock_reason}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Cases List, Status Percentage Pie Chart, Monthly Performance Report & Interactive Calendar View */
        <div className="space-y-6">
          {/* Top Dashboard Analytics Grid: Status Pie Chart & Monthly Performance Grouped Bar Chart */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* Status Percentage Pie Chart Card */}
            <JudicialStatusPieChartCard
              cases={dashboardData?.cases || cases}
              activeStatusFilter={statusFilter}
              onSelectStatusFilter={(nextStatus) => {
                setPreset("all");
                setStatusFilter(nextStatus);
              }}
            />

            {/* Monthly Judicial Unit Performance Report (Recharts Grouped BarChart) */}
            <JudicialMonthlyPerformanceChartCard
              monthlyData={dashboardData?.monthly_performance || []}
            />
          </div>

          {/* Interactive Court Hearings Calendar (Daily / Weekly / Monthly Smart Scheduler) */}
          <JudicialInteractiveCalendar
            hearings={
              dashboardData?.all_hearings_calendar ||
              dashboardData?.upcoming_hearings_calendar ||
              []
            }
            cases={dashboardData?.cases || cases}
            onOpenJudicialCase={(caseId, tab) => {
              setSelectedCaseId(caseId);
              setActiveTab((tab as any) || "hearings");
            }}
            onOpenServiceHistory={(custId) => setServiceHistoryCustomerId(custId)}
            onRefresh={() => {
              void fetchJudicialData();
              onRefreshDashboard();
            }}
          />

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            {/* Preset Filter Tabs + Toggle Advanced Search Panel */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: "all", label: "همه پرونده‌ها" },
                  { key: "active", label: "پرونده‌های فعال" },
                  { key: "closed", label: "مختومه" },
                  { key: "upcoming_hearing", label: "دارای جلسه آتی" },
                  { key: "overdue_actions", label: "دارای اقدامات عقب‌افتاده / مهلت نزدیک" },
                  { key: "has_verdict", label: "دارای حکم صادرشده" },
                  { key: "blocked_persons", label: "اشخاص مسدودشده" },
                  { key: "calendar", label: "تقویم قضایی جلسات" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPreset(tab.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                      preset === tab.key
                        ? "bg-slate-900 text-white dark:bg-indigo-600"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {preset !== "calendar" && (
                <div className="flex flex-wrap items-center gap-2">
                  <CompactExportActionButtons
                    disabled={sortedAndFilteredCases.length === 0}
                    onExportExcel={exportJudicialCasesToXlsx}
                    onExportPdf={exportJudicialCasesToPdf}
                    onPrint={printJudicialCasesDirectly}
                  />
                  {activeAdvancedFiltersCount > 0 && (
                    <button
                      type="button"
                      onClick={resetAllCaseFilters}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                    >
                      پاک‌سازی فیلترها ({activeAdvancedFiltersCount.toLocaleString("fa-IR")}) ✕
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters((prev) => !prev)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      showAdvancedFilters
                        ? "border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                  >
                    {showAdvancedFilters ? "بستن پنل جستجوی پیشرفته ▲" : "پنل جستجوی پیشرفته ▼"}
                  </button>
                </div>
              )}
            </div>

            {preset !== "calendar" && (
              <PriorityQuickFilterBar
                value={priorityFilter}
                onChange={setPriorityFilter}
                counts={judicialPriorityCounts}
                title="اولویت رسیدگی پرونده‌های قضایی:"
              />
            )}

            {/* Advanced Search & Multi-Criterion Filter Panel */}
            {preset !== "calendar" && (
              <div className="mt-4 space-y-3">
                {/* Quick Top Search Bar */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      نام شخص / متقاضی
                    </label>
                    <input
                      type="text"
                      value={personNameFilter}
                      onChange={(e) => setPersonNameFilter(e.target.value)}
                      placeholder="جستجو بر اساس نام و نام خانوادگی شخص..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      وضعیت پرونده قضایی
                    </label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="all">همه وضعیت‌های پرونده</option>
                      {Object.entries(JUDICIAL_STATUS_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      جستجوی عمومی (شماره پرونده، قرارداد، کد ملی، موبایل)
                    </label>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="شماره پرونده، قرارداد، کد ملی یا موبایل..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      مسئول پیگیری در شرکت
                    </label>
                    <select
                      value={assignedFilter}
                      onChange={(e) => setAssignedFilter(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="all">همه مسئولین پیگیری</option>
                      {staffUsers.map((u) => (
                        <option key={u.id} value={String(u.id)}>
                          {u.first_name} {u.last_name} ({u.role_label || u.username})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Collapsible Advanced Range Filters: Jalali Date Range & Loan Amount Range */}
                {showAdvancedFilters && (
                  <div className="space-y-3 rounded-xl border border-indigo-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5 dark:border-slate-700/60">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          پنل جستجوی پیشرفته (نام شخص، وضعیت پرونده، بازه تاریخ ثبت و بازه مبلغ تسهیلات)
                        </span>
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          اعمال آنی و خودکار
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 tabular-nums dark:text-slate-300">
                        <span>
                          پرونده‌های منطبق:{" "}
                          <strong className="font-bold text-indigo-700 dark:text-indigo-300">
                            {sortedAndFilteredCases.length.toLocaleString("fa-IR")}
                          </strong>{" "}
                          مورد
                        </span>
                        <span>·</span>
                        <span>
                          جمع مبلغ تسهیلات فیلترشده:{" "}
                          <strong className="font-bold text-emerald-700 dark:text-emerald-400">
                            {formatFaMoney(filteredTotalLoanAmount)} تومان
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      {/* Jalali Registration Date From */}
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          از تاریخ ثبت پرونده
                        </label>
                        <div className="flex items-center gap-1">
                          <div className="flex-1">
                            <DatePicker
                              calendar={persian}
                              locale={persian_fa}
                              value={dateFromFilter ? new Date(dateFromFilter) : null}
                              onChange={(val: any) => {
                                if (val && typeof val.toDate === "function") {
                                  setDateFromFilter(val.toDate().toISOString());
                                } else {
                                  setDateFromFilter("");
                                }
                              }}
                              placeholder="انتخاب تاریخ شروع..."
                              inputClass="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                          {dateFromFilter && (
                            <button
                              type="button"
                              onClick={() => setDateFromFilter("")}
                              title="حذف تاریخ شروع"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Jalali Registration Date To */}
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          تا تاریخ ثبت پرونده
                        </label>
                        <div className="flex items-center gap-1">
                          <div className="flex-1">
                            <DatePicker
                              calendar={persian}
                              locale={persian_fa}
                              value={dateToFilter ? new Date(dateToFilter) : null}
                              onChange={(val: any) => {
                                if (val && typeof val.toDate === "function") {
                                  setDateToFilter(val.toDate().toISOString());
                                } else {
                                  setDateToFilter("");
                                }
                              }}
                              placeholder="انتخاب تاریخ پایان..."
                              inputClass="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                          {dateToFilter && (
                            <button
                              type="button"
                              onClick={() => setDateToFilter("")}
                              title="حذف تاریخ پایان"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Minimum Loan Amount */}
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          حداقل مبلغ تسهیلات (تومان)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          dir="ltr"
                          value={formatNumericInputWithCommas(minLoanAmountFilter)}
                          onChange={(e) => setMinLoanAmountFilter(stripNumericCommas(e.target.value))}
                          placeholder="مثال: ۲۰۰,۰۰۰,۰۰۰"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-900"
                        />
                        {minLoanAmountFilter.trim() && (
                          <span className="mt-0.5 block text-[10px] text-indigo-600 tabular-nums dark:text-indigo-400">
                            از{" "}
                            {formatFaMoney(
                              normalizeFaEnDigits(minLoanAmountFilter).replace(/[^\d]/g, "")
                            )}{" "}
                            تومان
                          </span>
                        )}
                      </div>

                      {/* Maximum Loan Amount */}
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          حداکثر مبلغ تسهیلات (تومان)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          dir="ltr"
                          value={formatNumericInputWithCommas(maxLoanAmountFilter)}
                          onChange={(e) => setMaxLoanAmountFilter(stripNumericCommas(e.target.value))}
                          placeholder="مثال: ۱,۵۰۰,۰۰۰,۰۰۰"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-900"
                        />
                        {maxLoanAmountFilter.trim() && (
                          <span className="mt-0.5 block text-[10px] text-indigo-600 tabular-nums dark:text-indigo-400">
                            تا{" "}
                            {formatFaMoney(
                              normalizeFaEnDigits(maxLoanAmountFilter).replace(/[^\d]/g, "")
                            )}{" "}
                            تومان
                          </span>
                        )}
                      </div>

                      {/* Court / Branch Name Filter */}
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          مرجع قضایی یا شعبه دادگاه
                        </label>
                        <input
                          type="text"
                          value={courtFilter}
                          onChange={(e) => setCourtFilter(e.target.value)}
                          placeholder="نام دادگاه یا شعبه..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>
                    </div>

                    {/* Quick Preset Buttons for Date Range & Loan Amount Range + Sort Selector */}
                    <div className="grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-3 lg:grid-cols-12 dark:border-slate-700/60">
                      <div className="flex flex-wrap items-center gap-1.5 lg:col-span-5">
                        <span className="text-[11px] font-semibold text-slate-500">
                          انتخاب سریع تاریخ ثبت:
                        </span>
                        {[
                          { label: "۷ روز اخیر", days: 7 },
                          { label: "۳۰ روز اخیر", days: 30 },
                          { label: "۹۰ روز اخیر", days: 90 },
                          { label: "۶ ماه اخیر", days: 180 },
                          { label: "همه تاریخ‌ها", days: null },
                        ].map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => applyQuickDateRangeDays(item.days)}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 lg:col-span-5">
                        <span className="text-[11px] font-semibold text-slate-500">
                          انتخاب سریع مبلغ تسهیلات:
                        </span>
                        {[
                          { label: "تا ۲۰۰ میلیون", min: "", max: "200000000" },
                          { label: "۲۰۰ تا ۵۰۰ میلیون", min: "200000000", max: "500000000" },
                          { label: "۵۰۰ میلیون تا ۱ میلیارد", min: "500000000", max: "1000000000" },
                          { label: "بالای ۱ میلیارد", min: "1000000000", max: "" },
                          { label: "همه مبالغ", min: "", max: "" },
                        ].map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => applyQuickLoanRange(item.min, item.max)}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center justify-end gap-1.5 lg:col-span-2">
                        <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                          مرتب‌سازی:
                        </span>
                        <select
                          value={
                            casesSort.sortState
                              ? `${casesSort.sortState.key}:${casesSort.sortState.direction}`
                              : "created_date:desc"
                          }
                          onChange={(e) => {
                            const [field, dir] = e.target.value.split(":");
                            casesSort.setSortState({
                              key: field as any,
                              direction: dir as "asc" | "desc",
                            });
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                        >
                          <option value="created_date:desc">جدیدترین تاریخ ثبت</option>
                          <option value="created_date:asc">قدیمی‌ترین تاریخ ثبت</option>
                          <option value="loan_amount:desc">بیشترین مبلغ تسهیلات</option>
                          <option value="loan_amount:asc">کمترین مبلغ تسهیلات</option>
                          <option value="customer_name:asc">نام شخص (الف تا ی)</option>
                          <option value="case_number:desc">شماره پرونده قضایی</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Removable Active Filter Tags Bar */}
                {activeAdvancedFiltersCount > 0 && (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
                    <span className="text-[11px] font-bold text-slate-500">فیلترهای فعال:</span>
                    {personNameFilter.trim() && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                        نام شخص: {personNameFilter}
                        <button
                          type="button"
                          onClick={() => setPersonNameFilter("")}
                          className="text-indigo-500 hover:text-indigo-900"
                        >
                          ✕
                        </button>
                      </span>
                    )}
                    {statusFilter !== "all" && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                        وضعیت: {JUDICIAL_STATUS_LABELS[statusFilter as JudicialCaseStatus] || statusFilter}
                        <button
                          type="button"
                          onClick={() => setStatusFilter("all")}
                          className="text-indigo-500 hover:text-indigo-900"
                        >
                          ✕
                        </button>
                      </span>
                    )}
                    {dateFromFilter && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 tabular-nums dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                        از تاریخ ثبت: {formatJalaliDate(dateFromFilter)}
                        <button
                          type="button"
                          onClick={() => setDateFromFilter("")}
                          className="text-indigo-500 hover:text-indigo-900"
                        >
                          ✕
                        </button>
                      </span>
                    )}
                    {dateToFilter && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 tabular-nums dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                        تا تاریخ ثبت: {formatJalaliDate(dateToFilter)}
                        <button
                          type="button"
                          onClick={() => setDateToFilter("")}
                          className="text-indigo-500 hover:text-indigo-900"
                        >
                          ✕
                        </button>
                      </span>
                    )}
                    {minLoanAmountFilter.trim() && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 tabular-nums dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                        حداقل تسهیلات:{" "}
                        {formatFaMoney(
                          normalizeFaEnDigits(minLoanAmountFilter).replace(/[^\d]/g, "")
                        )}{" "}
                        تومان
                        <button
                          type="button"
                          onClick={() => setMinLoanAmountFilter("")}
                          className="text-indigo-500 hover:text-indigo-900"
                        >
                          ✕
                        </button>
                      </span>
                    )}
                    {maxLoanAmountFilter.trim() && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 tabular-nums dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                        حداکثر تسهیلات:{" "}
                        {formatFaMoney(
                          normalizeFaEnDigits(maxLoanAmountFilter).replace(/[^\d]/g, "")
                        )}{" "}
                        تومان
                        <button
                          type="button"
                          onClick={() => setMaxLoanAmountFilter("")}
                          className="text-indigo-500 hover:text-indigo-900"
                        >
                          ✕
                        </button>
                      </span>
                    )}
                    {courtFilter.trim() && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                        مرجع قضایی: {courtFilter}
                        <button
                          type="button"
                          onClick={() => setCourtFilter("")}
                          className="text-indigo-500 hover:text-indigo-900"
                        >
                          ✕
                        </button>
                      </span>
                    )}
                    {searchQuery.trim() && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                        جستجو: {searchQuery}
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          className="text-indigo-500 hover:text-indigo-900"
                        >
                          ✕
                        </button>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={resetAllCaseFilters}
                      className="mr-auto text-[11px] font-bold text-rose-600 hover:underline dark:text-rose-400"
                    >
                      پاک‌سازی همه فیلترها ✕
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Calendar View Preset */}
            {preset === "calendar" ? (
              <div className="mt-5">
                <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
                  فهرست زمانی جلسات آینده دادگاه
                </h3>
                {(dashboardData?.upcoming_hearings_calendar || []).length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    هیچ جلسه دادگاه آینده‌ای ثبت نشده است.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                          <SortableTh label="تاریخ و ساعت جلسه" sortKey="hearing_at" initialDirection="desc" sortState={calendarSort.sortState} onToggle={calendarSort.toggleSort} defaultDirectionIndicator="asc" />
                          <SortableTh label="وضعیت هشدار" sortKey="alert" initialDirection="desc" sortState={calendarSort.sortState} onToggle={calendarSort.toggleSort} />
                          <SortableTh label="شماره پرونده قضایی" sortKey="case_number" initialDirection="desc" sortState={calendarSort.sortState} onToggle={calendarSort.toggleSort} />
                          <SortableTh label="شخص و کد ملی" sortKey="customer_name" initialDirection="asc" sortState={calendarSort.sortState} onToggle={calendarSort.toggleSort} />
                          <SortableTh label="شماره قرارداد" sortKey="application_number" initialDirection="desc" sortState={calendarSort.sortState} onToggle={calendarSort.toggleSort} />
                          <SortableTh label="مرجع قضایی و شعبه" sortKey="court" initialDirection="asc" sortState={calendarSort.sortState} onToggle={calendarSort.toggleSort} />
                          <SortableTh label="موضوع جلسه" sortKey="subject" initialDirection="asc" sortState={calendarSort.sortState} onToggle={calendarSort.toggleSort} />
                          <th className="py-2.5 px-3">عملیات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {applyTableSort(
                          dashboardData?.upcoming_hearings_calendar || [],
                          calendarSort.sortState,
                          {
                            hearing_at: (a, b) => compareDate(a.hearing_at, b.hearing_at),
                            alert: (a, b) => {
                              const rank = (x: typeof a) => (x.is_today ? 3 : x.is_within_48h ? 2 : 1);
                              return compareNumeric(rank(a), rank(b));
                            },
                            case_number: (a, b) => compareCodeOrNumber(a.case_number, b.case_number),
                            customer_name: (a, b) => comparePersianText(a.customer_name, b.customer_name),
                            application_number: (a, b) => compareCodeOrNumber(a.application_number, b.application_number),
                            court: (a, b) => comparePersianText(`${a.court_location} ${a.branch_name}`, `${b.court_location} ${b.branch_name}`),
                            subject: (a, b) => comparePersianText(a.subject, b.subject),
                          },
                          (a, b) => compareDate(a.hearing_at, b.hearing_at)
                        ).map((h) => (
                          <tr key={h.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-3 px-3 font-mono font-bold tabular-nums">
                              {formatJalaliDate(h.hearing_at)} — ساعت {h.hearing_time}
                            </td>
                            <td className="py-3 px-3">
                              {h.is_today ? (
                                <span className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
                                  امروز
                                </span>
                              ) : h.is_within_48h ? (
                                <span className="rounded bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
                                  کمتر از ۴۸ ساعت
                                </span>
                              ) : (
                                <span className="text-slate-500">آتی</span>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono font-bold tabular-nums">
                              {h.case_number}
                            </td>
                            <td className="py-3 px-3">
                              {h.customer_name} ({h.customer_national_id})
                            </td>
                            <td className="py-3 px-3 font-mono tabular-nums">
                              {h.application_number}
                            </td>
                            <td className="py-3 px-3">
                              {h.court_location} ({h.branch_name})
                            </td>
                            <td className="py-3 px-3">{h.subject}</td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedCaseId(h.judicial_case_id);
                                    setActiveTab("hearings");
                                  }}
                                  className="rounded bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
                                >
                                  مدیریت جلسه
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
            /* Judicial Cases Table */
            <div className="mt-4 overflow-x-auto">
              {loading ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  در حال بارگذاری فهرست پرونده‌های قضایی...
                </div>
              ) : sortedAndFilteredCases.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  هیچ پرونده قضایی منطبق با فیلترهای انتخابی یافت نشد.
                </div>
              ) : (
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <SortableTh label="شماره پرونده و تاریخ ثبت" sortKey="created_date" initialDirection="desc" sortState={casesSort.sortState} onToggle={casesSort.toggleSort} />
                      <SortableTh label="نام شخص / مشتری و کد ملی" sortKey="customer_name" initialDirection="asc" sortState={casesSort.sortState} onToggle={casesSort.toggleSort} />
                      <SortableTh label="قرارداد و مبلغ تسهیلات" sortKey="loan_amount" initialDirection="desc" sortState={casesSort.sortState} onToggle={casesSort.toggleSort} />
                      <PrioritySortableFilterTh
                        label="اولویت رسیدگی"
                        sortKey="priority"
                        initialDirection="desc"
                        sortState={casesSort.sortState}
                        onToggleSort={casesSort.toggleSort}
                        defaultDirectionIndicator="desc"
                        filterValue={priorityFilter}
                        onFilterChange={setPriorityFilter}
                        counts={judicialPriorityCounts}
                      />
                      <SortableTh label="مرجع قضایی و شعبه" sortKey="court_name" initialDirection="asc" sortState={casesSort.sortState} onToggle={casesSort.toggleSort} />
                      <SortableTh label="موضوع دعوا" sortKey="subject" initialDirection="asc" sortState={casesSort.sortState} onToggle={casesSort.toggleSort} />
                      <SortableTh label="وضعیت پرونده" sortKey="status" initialDirection="asc" sortState={casesSort.sortState} onToggle={casesSort.toggleSort} />
                      <SortableTh label="جلسه بعدی / هشدارها" sortKey="next_hearing" initialDirection="desc" sortState={casesSort.sortState} onToggle={casesSort.toggleSort} />
                      <SortableTh label="مسدودیت خدمات" sortKey="is_blocked" initialDirection="desc" sortState={casesSort.sortState} onToggle={casesSort.toggleSort} />
                      <SortableTh label="مسئول پیگیری" sortKey="assigned_to_name" initialDirection="asc" sortState={casesSort.sortState} onToggle={casesSort.toggleSort} />
                      <th className="py-3 px-3">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sortedAndFilteredCases.map((jc) => (
                      <tr
                        key={jc.id}
                        className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3.5 px-3 tabular-nums">
                          <div className="font-mono font-bold text-slate-900 dark:text-white">
                            {jc.case_number}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                            بایگانی ثنا: {jc.archive_number || "—"}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            ثبت: {formatJalaliDate(jc.created_date)}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {jc.customer_name}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            کد ملی: {jc.customer_national_id} · {jc.customer_phone}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 tabular-nums">
                          <div className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                            {jc.application_number || "—"}
                          </div>
                          <div className="mt-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                            {jc.application_requested_amount
                              ? `${formatFaMoney(jc.application_requested_amount)} تومان`
                              : "بدون مبلغ تسهیلات"}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <PriorityBadgeCell info={computeJudicialCasePriority(jc)} />
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-medium text-slate-800 dark:text-slate-200">
                            {jc.court_name}
                          </div>
                          <div className="text-[11px] text-slate-500">{jc.branch_name}</div>
                        </td>
                        <td className="max-w-xs py-3.5 px-3">
                          <div className="truncate font-medium text-slate-800 dark:text-slate-200">
                            {jc.subject}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                            مدارک: {jc.documents_count.toLocaleString("fa-IR")} · ابلاغیه:{" "}
                            {jc.notices_count.toLocaleString("fa-IR")} · حکم:{" "}
                            {jc.verdicts_count.toLocaleString("fa-IR")}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${getStatusBadgeTone(
                              jc.status
                            )}`}
                          >
                            {jc.status_label}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 tabular-nums">
                          {jc.next_hearing ? (
                            <div className="text-[11px]">
                              <span className="font-bold text-amber-700 dark:text-amber-300">
                                {formatJalaliDate(jc.next_hearing.hearing_at)} ساعت{" "}
                                {jc.next_hearing.hearing_time}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400">بدون جلسه آتی</span>
                          )}
                          {jc.has_overdue_action && (
                            <div className="mt-0.5 text-[11px] font-bold text-red-600">
                              دارای اقدام عقب‌افتاده!
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          {jc.is_national_id_blocked ? (
                            <span className="rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                              کد ملی مسدود
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">آزاد</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-slate-700 dark:text-slate-300">
                          {jc.assigned_to_name}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCaseId(jc.id);
                                setActiveTab("summary");
                              }}
                              className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 whitespace-nowrap dark:bg-indigo-600"
                            >
                              مدیریت پرونده
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
          </div>
        </div>
      )}

      {/* Smart Lookup & Create Judicial Case Modal (Section 2 & 3) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div
            dir="rtl"
            className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  تشکیل پرونده قضایی جدید (جستجوی هوشمند شخص و قرارداد)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  جستجو بر اساس شماره قرارداد، کد ملی شخص، شماره پرونده یا شماره موبایل بدون ایجاد
                  اطلاعات تکراری
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateJudicialCase} className="mt-5 space-y-5">
              {/* Step 1: Smart Search & Selection */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <label className="mb-2 block text-xs font-bold text-slate-800 dark:text-slate-200">
                  ۱. جستجوی هوشمند شخص یا قرارداد در سامانه (شماره قرارداد، کد ملی، شماره پرونده یا
                  موبایل):
                </label>
                <input
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="مثال: 140508122 یا کد ملی 0081234567 یا موبایل 0912..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />

                <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
                  {lookupLoading ? (
                    <div className="py-4 text-center text-xs text-slate-500">در حال جستجو...</div>
                  ) : lookupResults.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-500">
                      موردی یافت نشد.
                    </div>
                  ) : (
                    lookupResults.map((item) => {
                      const isSelected =
                        selectedPersonForCreate?.customer_id === item.customer_id;
                      return (
                        <div
                          key={item.customer_id}
                          onClick={() => {
                            setSelectedPersonForCreate(item);
                            if (item.contracts.length > 0) {
                              setSelectedContractIdForCreate(item.contracts[0].id);
                            } else {
                              setSelectedContractIdForCreate("");
                            }
                          }}
                          className={`cursor-pointer rounded-lg border p-3 text-xs transition ${
                            isSelected
                              ? "border-indigo-600 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/40"
                              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {item.customer_name}{" "}
                              <span className="font-mono font-normal text-slate-500 tabular-nums">
                                (کد ملی: {item.national_id} · موبایل: {item.phone_number})
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-semibold text-indigo-600">
                                {isSelected ? "✓ انتخاب‌شده" : "انتخاب این رکورد"}
                              </span>
                            </div>
                          </div>
                          {item.contracts.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                              <span>قراردادهای ثبت‌شده:</span>
                              {item.contracts.map((c) => (
                                <span
                                  key={c.id}
                                  className="rounded bg-slate-100 px-2 py-0.5 font-mono dark:bg-slate-800 tabular-nums"
                                >
                                  {c.application_number} ({formatFaMoney(c.requested_amount)} تومان)
                                </span>
                              ))}
                            </div>
                          )}
                          {item.existing_judicial_cases.length > 0 && (
                            <div className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                              دارای {item.existing_judicial_cases.length.toLocaleString("fa-IR")}{" "}
                              پرونده قضایی قبلی در سامانه (امکان ثبت پرونده قضایی جدید فراهم است)
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Selected Person & Contract Verification Card */}
              {selectedPersonForCreate && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/20">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-indigo-950 dark:text-indigo-200">
                      مشخصات شخص و قرارداد انتخاب‌شده (متصل به رکورد اصلی سامانه):
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <span className="text-slate-500">نام و نام خانوادگی: </span>
                      <strong>{selectedPersonForCreate.customer_name}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">کد ملی / شناسه ملی: </span>
                      <strong className="font-mono tabular-nums">
                        {selectedPersonForCreate.national_id}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">شماره موبایل: </span>
                      <strong className="font-mono tabular-nums">
                        {selectedPersonForCreate.phone_number}
                      </strong>
                    </div>
                  </div>
                  <div className="mt-3">
                    <label className="mb-1 block font-semibold">
                      انتخاب قرارداد / پرونده تسهیلاتی مرتبط (از قراردادهای همین شخص):
                    </label>
                    <SearchableCombobox
                      value={selectedContractIdForCreate}
                      onChange={(nextVal) => setSelectedContractIdForCreate(nextVal)}
                      options={selectedPersonForCreate.contracts.map((c) => ({
                        value: String(c.id),
                        label: `شماره قرارداد: ${c.application_number}`,
                        sublabel: `مبلغ: ${formatFaMoney(c.requested_amount)} تومان — ${c.purpose || c.product_type}`,
                        searchText: [c.application_number, c.purpose, c.product_type, String(c.requested_amount)].filter(Boolean).join(" "),
                      }))}
                      placeholder="بدون قرارداد خاص (یا جستجو و انتخاب شماره قرارداد)..."
                      emptyText="قراردادی با این مشخصات یافت نشد."
                      ariaLabel="انتخاب قرارداد مرتبط"
                    />
                  </div>
                </div>
              )}

              {/* Step 2: Judicial Case Fields (Manual Sana Entry) */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200">
                    شماره پرونده قضایی (ثبت دستی از سامانه ثنا - الزامی) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={toPersianDigits(newCaseForm.case_number)}
                    onChange={(e) =>
                      setNewCaseForm((p) => ({ ...p, case_number: normalizeToEnglishDigits(e.target.value) }))
                    }
                    placeholder="مثال: ۱۴۰۵۹۱۹۲۰۰۰۴۵۸۱۲۴۱"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200">
                    شماره بایگانی پرونده (ثبت دستی از سامانه ثنا - الزامی) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={toPersianDigits(newCaseForm.archive_number)}
                    onChange={(e) =>
                      setNewCaseForm((p) => ({ ...p, archive_number: normalizeToEnglishDigits(e.target.value) }))
                    }
                    placeholder="مثال: ۰۵۰۰۸۴۱"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200">
                    مرجع قضایی یا نام دادگاه (الزامی) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCaseForm.court_name}
                    onChange={(e) =>
                      setNewCaseForm((p) => ({ ...p, court_name: e.target.value }))
                    }
                    placeholder="مثال: مجتمع قضایی شهید بهشتی تهران"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-200">
                    شعبه قضایی رسیدگی‌کننده (الزامی) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCaseForm.branch_name}
                    onChange={(e) =>
                      setNewCaseForm((p) => ({ ...p, branch_name: e.target.value }))
                    }
                    placeholder="مثال: شعبه ۲۴ دادگاه عمومی حقوقی"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">وضعیت اولیه پرونده</label>
                  <select
                    value={newCaseForm.status}
                    onChange={(e) =>
                      setNewCaseForm((p) => ({
                        ...p,
                        status: e.target.value as JudicialCaseStatus,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {Object.entries(JUDICIAL_STATUS_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">تاریخ ایجاد پرونده</label>
                  <DatePicker
                    calendar={persian}
                    locale={persian_fa}
                    value={new Date(newCaseForm.created_date)}
                    onChange={(val: any) => {
                      if (val && typeof val.toDate === "function") {
                        setNewCaseForm((p) => ({
                          ...p,
                          created_date: val.toDate().toISOString(),
                        }));
                      }
                    }}
                    inputClass="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">نام مسئول پیگیری در شرکت</label>
                  <select
                    value={newCaseForm.assigned_to}
                    onChange={(e) =>
                      setNewCaseForm((p) => ({ ...p, assigned_to: Number(e.target.value) }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {staffUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.first_name} {u.last_name} ({u.role_label || u.username})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">
                  موضوع و عنوان مشکل قضایی (الزامی)
                </label>
                <input
                  type="text"
                  required
                  value={newCaseForm.subject}
                  onChange={(e) => setNewCaseForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="مثال: مطالبه وجه التزام و اصل دین قرارداد تسهیلاتی و اجرای سفته"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">شرح کامل مشکل قضایی</label>
                <textarea
                  rows={2}
                  value={newCaseForm.description}
                  onChange={(e) => setNewCaseForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">توضیحات و یادداشت‌های داخلی</label>
                <textarea
                  rows={2}
                  value={newCaseForm.internal_notes}
                  onChange={(e) =>
                    setNewCaseForm((p) => ({ ...p, internal_notes: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={submittingCreate}
                  className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600"
                >
                  {submittingCreate ? "در حال ثبت..." : "ایجاد پرونده قضایی و اتصال به قرارداد"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
