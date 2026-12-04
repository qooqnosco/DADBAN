import React, { useEffect, useMemo, useState, type FormEvent } from "react";
import DatePickerRaw from "react-multi-date-picker";
import persianRaw from "react-date-object/calendars/persian";
import DateObjectRaw from "react-date-object";
import persianFaRaw from "react-date-object/locales/persian_fa";
import "./style.css";
import {
  JudicialManagementView,
  type JudicialDashboardPayload,
} from "./JudicialModule";
import {
  ThemePresetsGallery,
  applyThemePresetToDOM,
  getInitialThemePresetId,
  getThemePresetById,
  saveStoredCustomOrgTheme,
  THEME_STORAGE_KEY,
  type CustomOrgThemeConfig,
} from "./ThemePresetsModule";
import {
  A5ReceiptPrintModal,
  formatNumericInputWithCommas,
  stripNumericCommas,
  toPersianDigits,
  normalizeToEnglishDigits,
} from "./ToolsWidgetsModule";
import {
  SortableTh,
  applyTableSort,
  compareCodeOrNumber,
  compareDate,
  compareNumeric,
  comparePersianText,
  useTableSort,
} from "./tableSort";
import {
  CompactExportActionButtons,
  StyledPdfPreviewHost,
  exportStyledExcelXlsx,
  exportStyledPdfReport,
  printStyledTableReport,
} from "./excelExportAndPriorityFilter";
import {
  INITIAL_EXPERIENCE_KB,
  INITIAL_LABOR_APPRAISAL_CASES,
  INITIAL_LEGAL_KNOWLEDGE_BASE,
  INITIAL_STATUTORY_WAGE_TABLES,
  type AnonymizedExperienceEntry,
  type LaborAppraisalCase,
  type StatutoryWageYearRow,
  type TemporalLegalEntry,
  runDeterministicLaborCalculations,
} from "./laborAppraisalData";
import {
  CaseDetailWorkspaceView,
  ComplainantsAndCasesListView,
  ExperienceAndArchitectureView,
  StatutoryWageAndInsuranceTablesView,
  TemporalLegalKbView,
  type CaseDetailTabKey,
} from "./LaborAppraisalModules";
import {
  DadbanAiHubView,
  JobClassificationAndIndustryCoefficientsView,
} from "./DadbanAndJobClassificationViews";
import {
  DADBAN_SEVEN_SERVICES_CATALOG,
  FOURTEEN_SPECIALIZED_DATABASES_CATALOG,
} from "./dadbanAndClassificationEngine";
import { SmartAppraisalWorkspace } from "./smartAppraisal/SmartAppraisalWorkspace";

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
const persian: any = unwrapCjsDefault(persianRaw);
const DateObject: any = unwrapCjsDefault(DateObjectRaw);
const persian_fa: any = unwrapCjsDefault(persianFaRaw);

export type NavKey =
  | "dashboard"
  | "complainants_list"
  | "case_detail"
  | "smart_appraisal"
  | "dadban_ai"
  | "job_classification"
  | "legal_kb"
  | "experience_kb"
  | "wage_tables"
  | "reports"
  | "judicial"
  | "finance"
  | "settings";

export type SettingsTabKey = "account" | "themes" | "company" | "security";

export interface ApiUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email?: string;
  role: string;
  role_label: string;
  must_change_password: boolean;
  theme_preset?: string;
  org_default_theme?: string;
}

export interface FinanceReceiptRow {
  id: string;
  receipt_number: string;
  customer_name: string;
  customer_national_id?: string;
  customer_phone?: string;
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
  performed_by_name: string;
  note: string;
  created_by: string;
  created_by_username: string;
  created_at: string;
}

export interface OperationsReport {
  generated_at: string;
  scope: string;
  judicial: {
    total_cases: number;
    active_cases: number;
    upcoming_hearings_count: number;
    reminders_48h_count: number;
    pending_notices_count: number;
    issued_verdicts_count: number;
    by_status: Record<string, number>;
  };
  finance_receipts: {
    count: number;
    gross_total: string;
    paid_total: string;
    outstanding_total: string;
  };
}

export interface SecurityAuditLogRow {
  id: string;
  event_type: string;
  severity: "info" | "warning" | "critical";
  actor_username: string;
  ip_address: string;
  target_label: string;
  description: string;
  created_at: string;
}

export interface CompanyBranding {
  logo: string | null;
  name: string;
  subtitle: string;
}

export const DEFAULT_BRANDING: CompanyBranding = {
  logo: null,
  name: "سامانه هوشمند کارشناس رسمی روابط کار و کارگری دادگستری",
  subtitle: "کارشناسی رسمی روابط کار، تأمین اجتماعی، حق اشعه و حوادث ناشی از کار",
};

export function getStoredCompanyBranding(): CompanyBranding {
  try {
    const raw = localStorage.getItem("omide_company_branding");
    if (raw) return { ...DEFAULT_BRANDING, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_BRANDING;
}

export function setStoredCompanyBranding(branding: CompanyBranding) {
  try {
    localStorage.setItem("omide_company_branding", JSON.stringify(branding));
    window.dispatchEvent(new Event("omide-branding-changed"));
  } catch {
    // ignore
  }
}

type ApiError = Error & {
  status?: number;
  code?: string;
  retryAfterSec?: number;
};

const apiBase = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

const nav: { key: NavKey; label: string; group: string }[] = [
  { key: "dashboard", label: "داشبورد کارشناسی", group: "فضای کاری" },
  { key: "complainants_list", label: "پرونده‌های کارشناسی (خواهان و خوانده)", group: "فضای کاری" },
  { key: "smart_appraisal", label: "کارشناسی هوشمند (۵لایه LLM)", group: "فضای کاری" },
  { key: "dadban_ai", label: "دستیار هوشمند حقوقی (دادبان)", group: "فضای کاری" },
  { key: "reports", label: "گزارش‌ها", group: "فضای کاری" },
  { key: "job_classification", label: "طرح طبقه‌بندی مشاغل و ضرایب صنایع", group: "بانک قوانین" },
  { key: "legal_kb", label: "بانک قوانین، آیین‌نامه‌ها و دیوان", group: "بانک قوانین" },
  { key: "experience_kb", label: "بانک تجارب و سوابق کارشناسی", group: "بانک قوانین" },
  { key: "wage_tables", label: "تنظیم جداول حقوق و حق بیمه سالانه", group: "بانک قوانین" },
  { key: "judicial", label: "پرونده‌های قضایی", group: "مدیریت" },
  { key: "finance", label: "امور مالی", group: "مدیریت" },
  { key: "settings", label: "تنظیمات", group: "مدیریت" },
];

const paymentMethodLabels: Record<string, string> = {
  pos: "کارت‌خوان",
  card_to_card: "کارت به کارت",
  bank_transfer: "واریز بانکی / پایا",
  cash: "نقدی",
  online: "درگاه آنلاین",
  unpaid: "پرداخت‌نشده (نسیه)",
};

const apiFieldLabels: Record<string, string> = {
  username: "نام کاربری",
  password: "گذرواژه",
  current_password: "گذرواژه فعلی",
  new_password: "گذرواژه جدید",
  customer_name: "نام طرف حساب",
  service_name: "شرح کارشناسی / تراکنش",
  price: "مبلغ کل",
  discount: "تخفیف",
  paid: "مبلغ دریافتی",
  payment_method: "روش پرداخت",
  note: "توضیحات",
};

function getApiErrorMessage(payload: any): string {
  if (typeof payload?.detail === "string") return payload.detail;
  if (!payload || typeof payload !== "object") return "";
  return Object.entries(payload)
    .flatMap(([field, value]) => {
      const entries = Array.isArray(value) ? value : [value];
      return entries
        .filter((entry): entry is string => typeof entry === "string")
        .map((entry) =>
          field === "non_field_errors"
            ? entry
            : `${apiFieldLabels[field] || field}: ${entry}`
        );
    })
    .join("؛ ");
}

async function apiRequest(path: string, init: RequestInit = {}): Promise<any> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(apiBase + path, {
    ...init,
    credentials: "same-origin",
    headers,
  });
  let payload: any = {};
  try {
    payload = await response.json();
  } catch {
    /* ignore non-JSON body */
  }
  if (!response.ok) {
    let fallbackMsg = `درخواست به سرور ناموفق بود (کد وضعیت: ${response.status}).`;
    if (response.status === 403) {
      fallbackMsg = "دسترسی یا توکن امنیتی توسط سرور رد شد (کد ۴۰۳). لطفاً صفحه را رفرش کنید.";
    } else if (response.status === 400) {
      fallbackMsg = "درخواست نامعتبر است (کد ۴۰۰).";
    } else if (response.status === 502 || response.status === 503 || response.status === 504) {
      fallbackMsg = "ارتباط با سرویس بک‌اند برقرار نشد (کد ۵۰۲/۵۰۳).";
    }
    const error = new Error(getApiErrorMessage(payload) || fallbackMsg) as ApiError;
    error.status = response.status;
    if (typeof payload?.code === "string") error.code = payload.code;
    throw error;
  }
  return payload;
}

function formatMoney(value: unknown): string {
  const digits = String(value ?? "0")
    .split(".")[0]
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return digits.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function displayDate(value: unknown): string {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("fa-IR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(date);
}

function displayDateTime(value: unknown): string {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("fa-IR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
}

async function getAllApiRows(path: string, errorLabel: string): Promise<any[]> {
  const rows: any[] = [];
  let page = 1;
  let hasNext = true;
  while (hasNext) {
    const separator = path.includes("?") ? "&" : "?";
    const payload = await apiRequest(page === 1 ? path : path + separator + "page=" + page);
    if (Array.isArray(payload)) {
      return payload;
    }
    if (!payload || !Array.isArray(payload.results)) {
      throw new Error("ساختار پاسخ " + errorLabel + " معتبر نیست.");
    }
    rows.push(...payload.results);
    hasNext = Boolean(payload.next);
    page += 1;
    if (page > 1001) break;
  }
  return rows;
}

async function getFinanceReceipts(): Promise<FinanceReceiptRow[]> {
  return (await getAllApiRows("/api/v1/finance/receipts/", "فهرست تراکنش‌های مالی")) as FinanceReceiptRow[];
}

async function getOperationsReport(): Promise<OperationsReport> {
  const payload = await apiRequest("/api/v1/reports/operations/");
  return payload as OperationsReport;
}

function toLocalDayKey(value: unknown): string {
  if (!value) return "";
  const str = normalizeToEnglishDigits(String(value)).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localizeNumericText(root: HTMLElement): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement;
    if (!parent || parent.closest("script,style,[contenteditable='true']")) continue;
    textNodes.push(node);
  }
  for (const node of textNodes) {
    const localized = toPersianDigits(node.nodeValue || "");
    if (localized !== node.nodeValue) node.nodeValue = localized;
  }
  root
    .querySelectorAll<HTMLElement>("input[placeholder],textarea[placeholder], [title], [aria-label]")
    .forEach((element) => {
      for (const attribute of ["placeholder", "title", "aria-label"]) {
        const value = element.getAttribute(attribute);
        if (value !== null) {
          const localized = toPersianDigits(value);
          if (localized !== value) element.setAttribute(attribute, localized);
        }
      }
    });
  root
    .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")
    .forEach((el) => {
      if (el instanceof HTMLInputElement) {
        const t = (el.type || "text").toLowerCase();
        if (
          t === "password" ||
          t === "color" ||
          t === "date" ||
          t === "file" ||
          t === "range" ||
          t === "checkbox" ||
          t === "radio" ||
          t === "number" ||
          el.getAttribute("autocomplete") === "username"
        ) {
          return;
        }
      }
      const currentVal = el.value;
      if (!currentVal) return;
      const localized = toPersianDigits(currentVal);
      if (localized !== currentVal) {
        const isFocused = document.activeElement === el;
        const start = isFocused ? el.selectionStart : null;
        const end = isFocused ? el.selectionEnd : null;
        el.value = localized;
        if (isFocused && start !== null && end !== null) {
          try {
            el.setSelectionRange(start, end);
          } catch {
            // ignore
          }
        }
      }
    });
}

function normalizePersianSearch(value: string): string {
  return normalizeToEnglishDigits(String(value || ""))
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .trim()
    .toLocaleLowerCase("fa-IR");
}

export type JalaliPresetKey =
  | "all"
  | "today"
  | "7d"
  | "current_month"
  | "last_month"
  | "3m"
  | "6m"
  | "1y"
  | "custom";

export const JALALI_PRESET_OPTIONS: { key: Exclude<JalaliPresetKey, "custom">; label: string }[] = [
  { key: "all", label: "همه زمان‌ها" },
  { key: "today", label: "امروز" },
  { key: "7d", label: "۷ روز گذشته" },
  { key: "current_month", label: "ماه جاری" },
  { key: "last_month", label: "ماه قبل" },
  { key: "3m", label: "۳ ماه گذشته" },
  { key: "6m", label: "۶ ماه گذشته" },
  { key: "1y", label: "۱ سال گذشته" },
];

export function computeJalaliPresetRange(preset: JalaliPresetKey): [string, string] {
  if (preset === "all" || preset === "custom") return ["", ""];
  const now = new Date();
  const endStr = toLocalDayKey(now);
  try {
    const nowObj = new DateObject({ date: now, calendar: persian, locale: persian_fa });
    if (preset === "today") return [endStr, endStr];
    if (preset === "7d") {
      const d = new Date(now);
      d.setDate(now.getDate() - 6);
      return [toLocalDayKey(d), endStr];
    }
    if (preset === "current_month") {
      const firstOfCurrent = new DateObject({
        year: nowObj.year,
        month: nowObj.month.number,
        day: 1,
        calendar: persian,
        locale: persian_fa,
      }).toDate();
      return [toLocalDayKey(firstOfCurrent), endStr];
    }
    if (preset === "last_month") {
      const firstOfCurrent = new DateObject({
        year: nowObj.year,
        month: nowObj.month.number,
        day: 1,
        calendar: persian,
        locale: persian_fa,
      }).toDate();
      firstOfCurrent.setHours(12, 0, 0, 0);
      const lastOfPrev = new Date(firstOfCurrent.getTime() - 86400000);
      const prevYear = nowObj.month.number === 1 ? nowObj.year - 1 : nowObj.year;
      const prevMonth = nowObj.month.number === 1 ? 12 : nowObj.month.number - 1;
      const firstOfPrev = new DateObject({
        year: prevYear,
        month: prevMonth,
        day: 1,
        calendar: persian,
        locale: persian_fa,
      }).toDate();
      return [toLocalDayKey(firstOfPrev), toLocalDayKey(lastOfPrev)];
    }
    if (preset === "3m") {
      const startObj = new DateObject({ date: now, calendar: persian, locale: persian_fa }).subtract(3, "months");
      return [toLocalDayKey(startObj.toDate()), endStr];
    }
    if (preset === "6m") {
      const startObj = new DateObject({ date: now, calendar: persian, locale: persian_fa }).subtract(6, "months");
      return [toLocalDayKey(startObj.toDate()), endStr];
    }
    if (preset === "1y") {
      const startObj = new DateObject({ date: now, calendar: persian, locale: persian_fa }).subtract(1, "year");
      return [toLocalDayKey(startObj.toDate()), endStr];
    }
  } catch {
    const fallbackStart = new Date(now);
    if (preset === "7d") fallbackStart.setDate(now.getDate() - 6);
    else if (preset === "current_month" || preset === "last_month") fallbackStart.setDate(now.getDate() - 29);
    else if (preset === "3m") fallbackStart.setDate(now.getDate() - 89);
    else if (preset === "6m") fallbackStart.setDate(now.getDate() - 179);
    else if (preset === "1y") fallbackStart.setDate(now.getDate() - 364);
    return [toLocalDayKey(fallbackStart), endStr];
  }
  return ["", ""];
}

export function formatJalaliRangeSummary(range: [string, string]): string {
  const [start, end] = range;
  if (!start && !end) return "";
  const fmt = (dayKey: string) => (dayKey ? displayDate(`${dayKey}T12:00:00`) : "");
  if (start && end) {
    if (start === end) return `روز ${fmt(start)}`;
    return `از ${fmt(start)} تا ${fmt(end)}`;
  }
  if (start) return `از تاریخ ${fmt(start)} به بعد`;
  return `تا تاریخ ${fmt(end)}`;
}

export function isIsoInDayRange(iso: string | null | undefined, range: [string, string]): boolean {
  const [start, end] = range;
  if (!start && !end) return true;
  const dayKey = toLocalDayKey(iso);
  if (!dayKey) return false;
  if (start && dayKey < start) return false;
  if (end && dayKey > end) return false;
  return true;
}

function JalaliDateRangeFilter({
  label = "",
  dateRange,
  preset,
  onPresetChange,
  onRangeChange,
}: {
  label?: string;
  dateRange: [string, string];
  preset: JalaliPresetKey;
  onPresetChange: (preset: JalaliPresetKey) => void;
  onRangeChange: (nextRange: [string, string]) => void;
}) {
  const hasActiveDate = Boolean(dateRange[0] || dateRange[1]);

  const handleStartChange = (val: any) => {
    if (!val) {
      onRangeChange(["", dateRange[1]]);
      return;
    }
    const d = val?.toDate?.();
    const startStr = d ? toLocalDayKey(d) : "";
    let endStr = dateRange[1];
    if (startStr && endStr && startStr > endStr) {
      endStr = startStr;
    }
    onRangeChange([startStr, endStr]);
  };

  const handleEndChange = (val: any) => {
    if (!val) {
      onRangeChange([dateRange[0], ""]);
      return;
    }
    const d = val?.toDate?.();
    const endStr = d ? toLocalDayKey(d) : "";
    let startStr = dateRange[0];
    if (startStr && endStr && endStr < startStr) {
      startStr = endStr;
    }
    onRangeChange([startStr, endStr]);
  };

  const summaryText = formatJalaliRangeSummary(dateRange);
  return (
    <div className="ta-jalali-filter-box" role="region" aria-label={label || "فیلتر بازه تاریخ"}>
      {(label || summaryText || hasActiveDate) && (
        <div className="ta-jalali-filter-head">
          <div className="ta-jalali-filter-title">
            {label && (
              <>
                <span className="ta-jalali-calendar-icon" aria-hidden="true">📅</span>
                <label className="filter-group-label" style={{ margin: 0 }}>{label}</label>
              </>
            )}
            {summaryText && (
              <span className={"ta-jalali-range-badge " + (hasActiveDate ? "active" : "")}>
                {summaryText}
              </span>
            )}
          </div>
          {hasActiveDate && (
            <button
              type="button"
              className="ta-jalali-clear-btn"
              onClick={() => onPresetChange("all")}
            >
              ✕ پاک کردن تاریخ
            </button>
          )}
        </div>
      )}
      <div className="ta-jalali-presets-bar" role="group" aria-label="بازه‌های زمانی سریع">
        {JALALI_PRESET_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            className={"preset-btn " + (preset === opt.key ? "active" : "")}
            onClick={() => onPresetChange(opt.key)}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <div className="ta-jalali-inputs-row">
        <div className="ta-jalali-input-col">
          <span className="ta-jalali-input-label">از تاریخ:</span>
          <div className="jalali-range-picker">
            <DatePicker
              calendar={persian}
              locale={persian_fa}
              calendarPosition="bottom-right"
              format="YYYY/MM/DD"
              placeholder="انتخاب تاریخ شروع..."
              inputClass="filter-input jalali-input"
              containerStyle={{ width: "100%" }}
              value={dateRange[0] ? new Date(`${dateRange[0]}T12:00:00`) : ""}
              onChange={handleStartChange}
            />
          </div>
        </div>
        <span className="range-sep">تا</span>
        <div className="ta-jalali-input-col">
          <span className="ta-jalali-input-label">تا تاریخ:</span>
          <div className="jalali-range-picker">
            <DatePicker
              calendar={persian}
              locale={persian_fa}
              calendarPosition="bottom-right"
              format="YYYY/MM/DD"
              placeholder="انتخاب تاریخ پایان..."
              inputClass="filter-input jalali-input"
              containerStyle={{ width: "100%" }}
              value={dateRange[1] ? new Date(`${dateRange[1]}T12:00:00`) : ""}
              onChange={handleEndChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState<NavKey>("dashboard");

  useEffect(() => {
    const root = document.getElementById("root");
    if (!root) return;
    localizeNumericText(root);
    const observer = new MutationObserver(() => localizeNumericText(root));
    observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder", "title", "aria-label"],
    });
    const handleInput = () => localizeNumericText(root);
    root.addEventListener("input", handleInput, true);
    return () => {
      observer.disconnect();
      root.removeEventListener("input", handleInput, true);
    };
  }, []);

  const [branding, setBranding] = useState<CompanyBranding>(() => getStoredCompanyBranding());
  useEffect(() => {
    const syncBranding = () => setBranding(getStoredCompanyBranding());
    window.addEventListener("omide-branding-changed", syncBranding);
    return () => window.removeEventListener("omide-branding-changed", syncBranding);
  }, []);

  const [report, setReport] = useState<OperationsReport | null>(null);
  const [judicialDashboard, setJudicialDashboard] = useState<JudicialDashboardPayload | null>(null);
  const [financeReceipts, setFinanceReceipts] = useState<FinanceReceiptRow[]>([]);
  const [sectionLoading, setSectionLoading] = useState(false);
  const [sectionError, setSectionError] = useState("");

  // 7-Core Labor & Workplace Accident Appraisal System State
  const [laborCases, setLaborCases] = useState<LaborAppraisalCase[]>(
    () => INITIAL_LABOR_APPRAISAL_CASES
  );
  const [activeLaborCaseId, setActiveLaborCaseId] = useState<string>(
    () => INITIAL_LABOR_APPRAISAL_CASES[0]?.id || "lcase-101"
  );
  const [wageTables, setWageTables] = useState<StatutoryWageYearRow[]>(
    () => INITIAL_STATUTORY_WAGE_TABLES
  );
  const [legalKb, setLegalKb] = useState<TemporalLegalEntry[]>(
    () => INITIAL_LEGAL_KNOWLEDGE_BASE
  );
  const [experienceKb, setExperienceKb] = useState<AnonymizedExperienceEntry[]>(
    () => INITIAL_EXPERIENCE_KB
  );

  const activeLaborCase = useMemo(
    () => laborCases.find((c) => c.id === activeLaborCaseId) || laborCases[0],
    [laborCases, activeLaborCaseId]
  );

  const [activeCaseTab, setActiveCaseTab] = useState<CaseDetailTabKey>("info");
  const [navHistory, setNavHistory] = useState<
    Array<{ page: NavKey; caseId?: string; caseTab?: CaseDetailTabKey }>
  >([]);

  const navigateTo = (
    nextPage: NavKey,
    opts?: { caseId?: string; caseTab?: CaseDetailTabKey }
  ) => {
    const nextCaseId = opts?.caseId ?? activeLaborCaseId;
    const nextCaseTab = opts?.caseTab ?? activeCaseTab;
    const isSame =
      nextPage === page &&
      (nextPage !== "case_detail" ||
        (nextCaseId === activeLaborCaseId && nextCaseTab === activeCaseTab));
    if (!isSame) {
      setNavHistory((prev) => [
        ...prev.slice(-24),
        { page, caseId: activeLaborCaseId, caseTab: activeCaseTab },
      ]);
    }
    if (opts?.caseId) setActiveLaborCaseId(opts.caseId);
    if (opts?.caseTab) setActiveCaseTab(opts.caseTab);
    setPage(nextPage);
  };

  const openCaseWorkspace = (caseId: string, tab: CaseDetailTabKey = "info") => {
    navigateTo("case_detail", { caseId, caseTab: tab });
  };

  const handleGoBack = () => {
    if (navHistory.length > 0) {
      const prevEntry = navHistory[navHistory.length - 1];
      setNavHistory((prev) => prev.slice(0, -1));
      if (prevEntry.caseId) setActiveLaborCaseId(prevEntry.caseId);
      if (prevEntry.caseTab) setActiveCaseTab(prevEntry.caseTab);
      setPage(prevEntry.page);
      return;
    }
    if (page === "case_detail") {
      setPage("complainants_list");
      return;
    }
    if (page !== "dashboard") {
      setPage("dashboard");
    }
  };

  const [judicialJumpCaseId, setJudicialJumpCaseId] = useState<string | null>(null);
  const [judicialJumpTab, setJudicialJumpTab] = useState<
    "dashboard" | "cases" | "hearings" | "notices" | "documents" | "verdicts" | null
  >(null);
  const [judicialJumpPreset, setJudicialJumpPreset] = useState<string | null>(null);

  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTabKey>("account");

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem("omid_sidebar_collapsed_v1") === "1";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem("omid_sidebar_collapsed_v1", sidebarCollapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [sidebarCollapsed]);

  const [openNavGroups, setOpenNavGroups] = useState<Record<string, boolean>>(() => {
    const defaults: Record<string, boolean> = {
      "فضای کاری": true,
      "بانک قوانین": true,
      "مدیریت": true,
    };
    try {
      const saved = window.localStorage.getItem("omid_sidebar_open_groups_v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") return { ...defaults, ...parsed };
      }
    } catch {
      /* ignore */
    }
    return defaults;
  });

  const toggleNavGroup = (group: string) => {
    setOpenNavGroups((prev) => {
      const next = { ...prev, [group]: !prev[group] };
      try {
        window.localStorage.setItem("omid_sidebar_open_groups_v2", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const setAllNavGroupsOpen = (shouldOpen: boolean) => {
    const next: Record<string, boolean> = {
      "فضای کاری": shouldOpen,
      "بانک قوانین": shouldOpen,
      "مدیریت": shouldOpen,
    };
    setOpenNavGroups(next);
    try {
      window.localStorage.setItem("omid_sidebar_open_groups_v2", JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const [themePresetId, setThemePresetId] = useState<string>(() => getInitialThemePresetId());
  const [previewThemeId, setPreviewThemeId] = useState<string | null>(null);
  const [showThemeGalleryModal, setShowThemeGalleryModal] = useState<boolean>(false);
  const [orgDefaultThemeId, setOrgDefaultThemeId] = useState<string>("azure-professional");
  const effectiveThemeId = previewThemeId || themePresetId;
  const activeThemePreset = useMemo(() => getThemePresetById(effectiveThemeId), [effectiveThemeId]);
  const [darkMode, setDarkMode] = useState<boolean>(
    () => getThemePresetById(getInitialThemePresetId()).isDark
  );

  useEffect(() => {
    try {
      const applied = applyThemePresetToDOM(effectiveThemeId);
      setDarkMode(applied.isDark);
    } catch {
      /* ignore */
    }
  }, [effectiveThemeId]);

  const [apiState, setApiState] = useState<"connecting" | "connected" | "error">("connecting");
  const [authUser, setAuthUser] = useState<ApiUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (!authUser) return;
    if (authUser.org_default_theme) {
      setOrgDefaultThemeId(authUser.org_default_theme);
    }
    const hasLocalTheme = Boolean(localStorage.getItem(THEME_STORAGE_KEY));
    if (!hasLocalTheme) {
      const candidate = authUser.theme_preset || authUser.org_default_theme || "azure-professional";
      setThemePresetId(candidate);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, candidate);
      } catch {
        /* ignore */
      }
    }
  }, [authUser?.id, authUser?.theme_preset, authUser?.org_default_theme]);

  const handleApplyTheme = (nextThemeId: string, customOverride?: CustomOrgThemeConfig) => {
    if (customOverride) {
      saveStoredCustomOrgTheme(customOverride);
    }
    setPreviewThemeId(null);
    setThemePresetId(nextThemeId);
    const applied = applyThemePresetToDOM(nextThemeId, customOverride);
    setDarkMode(applied.isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextThemeId);
    } catch {
      /* ignore */
    }
    apiRequest("/api/v1/auth/theme/", {
      method: "PATCH",
      body: JSON.stringify({ theme_preset: nextThemeId }),
    }).catch(() => {
      /* ignore */
    });
  };

  const handlePreviewTheme = (
    nextPreviewId: string | null,
    customOverride?: CustomOrgThemeConfig
  ) => {
    setPreviewThemeId(nextPreviewId);
    const targetId = nextPreviewId || themePresetId;
    const applied = applyThemePresetToDOM(targetId, customOverride);
    setDarkMode(applied.isDark);
  };

  const handleSaveOrgDefaultTheme = (defaultId: string, customConfig: CustomOrgThemeConfig) => {
    setOrgDefaultThemeId(defaultId);
    saveStoredCustomOrgTheme(customConfig);
    apiRequest("/api/v1/settings/theme-config/", {
      method: "POST",
      body: JSON.stringify({ defaultThemeId: defaultId, customTheme: customConfig }),
    }).catch(() => {
      /* ignore */
    });
  };

  const handleToggleDarkLight = () => {
    const nextIsDark = !darkMode;
    if (nextIsDark) {
      const nextId =
        themePresetId === "obsidian-gold" ? "obsidian-gold" : "midnight-executive";
      handleApplyTheme(nextId);
    } else {
      const nextId =
        themePresetId === "midnight-executive" || themePresetId === "obsidian-gold"
          ? "azure-professional"
          : themePresetId;
      handleApplyTheme(nextId);
    }
  };

  const loadJudicialDashboard = async () => {
    try {
      const data = (await apiRequest("/api/v1/judicial/dashboard/")) as JudicialDashboardPayload;
      setJudicialDashboard(data);
    } catch {
      /* ignore */
    }
  };

  const loadLaborBootstrapData = async () => {
    try {
      const data = await apiRequest("/api/v1/labor-appraisal/bootstrap/");
      if (Array.isArray(data?.cases) && data.cases.length > 0) {
        setLaborCases(data.cases);
      }
      if (Array.isArray(data?.wage_tables) && data.wage_tables.length > 0) {
        setWageTables(data.wage_tables);
      }
      if (Array.isArray(data?.legal_kb) && data.legal_kb.length > 0) {
        setLegalKb(data.legal_kb);
      }
      if (Array.isArray(data?.experience_kb) && data.experience_kb.length > 0) {
        setExperienceKb(data.experience_kb);
      }
    } catch {
      /* fallback to seed data already initialized */
    }
  };

  const handleSaveLaborCase = async (updated: LaborAppraisalCase) => {
    setLaborCases((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    try {
      const saved = await apiRequest(`/api/v1/labor-appraisal/cases/${updated.id}/`, {
        method: "PUT",
        body: JSON.stringify(updated),
      });
      if (saved?.id) {
        setLaborCases((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
      }
    } catch {
      /* local update already applied */
    }
  };

  const handleCreateLaborCase = async (draft: Partial<LaborAppraisalCase>) => {
    try {
      const created = await apiRequest("/api/v1/labor-appraisal/cases/", {
        method: "POST",
        body: JSON.stringify(draft),
      });
      if (created?.id) {
        setLaborCases((prev) => [created, ...prev]);
        setActiveLaborCaseId(created.id);
      }
    } catch {
      /* ignore */
    }
  };

  const handleUpdateWageTableRow = async (row: StatutoryWageYearRow) => {
    setWageTables((prev) => {
      const exists = prev.some((w) => w.year === row.year);
      if (exists) {
        return prev.map((w) => (w.year === row.year ? row : w));
      }
      return [...prev, row].sort((a, b) => a.year - b.year);
    });
    try {
      const res = await apiRequest(`/api/v1/labor-appraisal/wage-tables/${row.year}/`, {
        method: "PUT",
        body: JSON.stringify(row),
      });
      if (Array.isArray(res?.wage_tables)) {
        setWageTables(res.wage_tables);
      }
    } catch {
      /* local update already applied */
    }
  };

  const handleAddLegalEntry = async (entry: TemporalLegalEntry) => {
    setLegalKb((prev) => [entry, ...prev]);
    try {
      await apiRequest("/api/v1/labor-appraisal/legal-kb/", {
        method: "POST",
        body: JSON.stringify(entry),
      });
    } catch {
      /* local update already applied */
    }
  };

  const handleArchiveToExperienceKb = async (entry: AnonymizedExperienceEntry) => {
    setExperienceKb((prev) => (prev.some((e) => e.id === entry.id) ? prev : [entry, ...prev]));
    if (entry.id.startsWith("exp-smart-")) return;
    try {
      await apiRequest("/api/v1/labor-appraisal/experience-kb/", {
        method: "POST",
        body: JSON.stringify(entry),
      });
    } catch {
      /* local update already applied */
    }
  };

  const handleUpdateExperienceKb = async (entry: AnonymizedExperienceEntry) => {
    setExperienceKb((prev) => prev.map((item) => (item.id === entry.id ? entry : item)));
    try {
      await apiRequest(`/api/v1/labor-appraisal/experience-kb/${entry.id}/`, {
        method: "PUT",
        body: JSON.stringify(entry),
      });
    } catch {
      /* local update already applied */
    }
  };

  const handleDeleteExperienceKb = async (id: string) => {
    setExperienceKb((prev) => prev.filter((item) => item.id !== id));
    try {
      await apiRequest(`/api/v1/labor-appraisal/experience-kb/${id}/`, {
        method: "DELETE",
      });
    } catch {
      /* local update already applied */
    }
  };

  const loadAllCoreData = async () => {
    setSectionLoading(true);
    setSectionError("");
    try {
      const [repData, judData, recData] = await Promise.all([
        getOperationsReport(),
        apiRequest("/api/v1/judicial/dashboard/") as Promise<JudicialDashboardPayload>,
        getFinanceReceipts(),
      ]);
      setReport(repData);
      setJudicialDashboard(judData);
      setFinanceReceipts(recData);
      void loadLaborBootstrapData();
      setApiState("connected");
    } catch (err) {
      setSectionError((err as Error).message || "دریافت اطلاعات از سرور ناموفق بود.");
      setApiState("error");
    } finally {
      setSectionLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await apiRequest("/api/v1/auth/me/");
        if (!active) return;
        setAuthUser(me?.user || me);
        setApiState("connected");
        void loadAllCoreData();
      } catch {
        if (!active) return;
        setAuthUser(null);
      } finally {
        if (active) setAuthChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authUser) return;
    if (page === "dashboard" || page === "reports" || page === "finance") {
      void loadAllCoreData();
    } else if (page === "judicial") {
      void loadJudicialDashboard();
    }
  }, [page, authUser?.id]);

  const title: Record<NavKey, string> = {
    dashboard: "داشبورد سامانه هوشمند کارشناس رسمی روابط کار و دادگستری",
    complainants_list: "لیست پرونده‌ها",
    case_detail: activeLaborCase
      ? `پرونده شماره ${toPersianDigits(activeLaborCase.case_code)} — خواهان: ${activeLaborCase.worker_name} / خوانده: ${activeLaborCase.employer_name}`
      : "صفحه تخصصی پرونده کارشناسی",
    smart_appraisal: "ماژول کارشناسی هوشمند (معماری ۵لایه ترکیبی نمادین-عصبی + مدل زبانی)",
    dadban_ai: "پلتفرم مرکزی هوش مصنوعی دادبان (۵ خدمت هوشمند حقوقی و کارشناسی)",
    job_classification: "موتور طرح طبقه‌بندی مشاغل (ماده ۴۸ و ۴۹ قانون کار)، ضرایب صنایع بزرگ و ۱۴ بانک تخصصی",
    legal_kb: "بانک جامع قوانین کار، ۱۰ آیین‌نامه حفاظت فنی و آرای دیوان عدالت اداری",
    experience_kb: "بانک تجارب و سوابق نظریات کارشناسی",
    wage_tables: "تنظیم جداول حقوق و دستمزد، حق اشعه و نرخ‌های حق بیمه سالانه",
    reports: "گزارش‌های مدیریتی و عملیاتی",
    judicial: "مدیریت پرونده‌های قضایی",
    finance: "امور مالی و اسناد دریافتی",
    settings: "تنظیمات سامانه",
  };

  const description: Record<NavKey, string> = {
    dashboard: "",
    complainants_list: "",
    case_detail: activeLaborCase
      ? `${activeLaborCase.title} — بررسی ادعاها و دفاعیات مستند طرفین، محاسبه شق اول (مستند) و شق دوم (مشروط) و صدور نظریه رسمی کارشناس دادگستری`
      : "مدیریت یکپارچه اطلاعات طرفین، مستندات ۶گانه، محاسبات، طرح طبقه‌بندی مشاغل، تحلیل متوازن حادثه و صدور نظریه رسمی کارشناسی",
    smart_appraisal: "",
    dadban_ai: "",
    job_classification:
      "ارزیابی ۵ عاملی ۱۰۰۰ امتیازی شغل واقعی در برابر عنوان سازمانی (گروه‌های ۱ تا ۲۰)، ضرایب صنایع بزرگ (لوله‌سازی ماهشهر، پتروشیمی، نفت، فولاد، نیروگاه، حفاری، معدن، پرتونگاری) و پرونده ۷بخشی اشعه",
    legal_kb: "",
    experience_kb: "",
    wage_tables: "",
    reports: "",
    judicial: "",
    finance: "ثبت و مدیریت تراکنش‌های مالی، صدور رسید چاپی A5 و گزارش‌گیری اسناد مالی",
    settings: "مدیریت حساب کاربری، پوسته‌ها و ظاهر، مشخصات شرکت و امنیت",
  };

  if (authChecking) {
    return (
      <div className={"ta-auth-loading " + (darkMode ? "dark" : "")} dir="rtl">
        <div className="ta-spinner" aria-hidden="true" />
        <span>در حال بررسی اتصال امن به {branding.name}…</span>
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className={"ta-auth-shell " + (darkMode ? "dark" : "")} dir="rtl">
        <div className="ta-auth-card">
          <div className="ta-auth-brand-col">
            <div className="ta-auth-brand-logo">
              <div className="brand-mark">ک</div>
              <div>
                <strong>{branding.name}</strong>
                <small>{branding.subtitle}</small>
              </div>
            </div>
            <p className="ta-auth-brand-desc">
              پلتفرم یکپارچه مدیریت کارشناسی، پیگیری پرونده‌های حقوقی و قضایی، مدیریت امور مالی و گزارش‌گیری هوشمند سازمانی
            </p>
            <div className="ta-auth-illustration" aria-hidden="true">
              <svg width="180" height="140" viewBox="0 0 180 140" fill="none">
                <rect x="10" y="20" width="160" height="100" rx="8" fill="#3C50E0" fillOpacity="0.12" stroke="#3C50E0" strokeWidth="1.5" />
                <rect x="26" y="40" width="55" height="32" rx="4" fill="#3C50E0" fillOpacity="0.25" />
                <rect x="92" y="40" width="62" height="12" rx="3" fill="#80CAEE" fillOpacity="0.5" />
                <rect x="92" y="60" width="44" height="12" rx="3" fill="#10B981" fillOpacity="0.45" />
                <path d="M28 102 L58 84 L88 94 L122 72 L152 80" stroke="#3C50E0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="122" cy="72" r="4.5" fill="#10B981" />
              </svg>
            </div>
          </div>
          <form
            className="ta-auth-form-col"
            onSubmit={async (event) => {
              event.preventDefault();
              setAuthSubmitting(true);
              setAuthError("");
              try {
                const csrf = await apiRequest("/api/v1/auth/csrf/");
                const result = await apiRequest("/api/v1/auth/login/", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "X-CSRFToken": String(csrf.csrfToken || ""),
                  },
                  body: JSON.stringify({ username, password }),
                });
                setAuthUser(result.user);
                setPassword("");
                setAuthError("");
                void loadAllCoreData();
              } catch (error) {
                setAuthError((error as Error).message || "ورود ناموفق بود.");
              } finally {
                setAuthSubmitting(false);
              }
            }}
          >
            <div className="ta-auth-form-top">
              <div>
                <span className="ta-auth-kicker">خوش آمدید</span>
                <h1>ورود به {branding.name}</h1>
              </div>
              <button
                type="button"
                className={"ta-theme-switch " + (darkMode ? "active" : "")}
                onClick={() => handleToggleDarkLight()}
                title={darkMode ? "تغییر به حالت روز" : "تغییر به حالت شب"}
                aria-label="تغییر تم روشن یا تیره"
              >
                <span className="ta-theme-thumb">{darkMode ? "🌙" : "☀️"}</span>
              </button>
            </div>
            <div className="ta-form-group">
              <label htmlFor="omid-username">نام کاربری</label>
              <input
                id="omid-username"
                className="field"
                autoComplete="username"
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="نام کاربری خود را وارد کنید"
              />
            </div>
            <div className="ta-form-group">
              <label htmlFor="omid-password">گذرواژه</label>
              <input
                id="omid-password"
                className="field"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </div>
            {authError && (
              <p role="alert" className="notice">
                {authError}
              </p>
            )}
            <button type="submit" className="btn primary ta-auth-submit" disabled={authSubmitting}>
              {authSubmitting ? "در حال ورود به سامانه…" : "ورود به حساب کاربری"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (authUser.must_change_password) {
    return (
      <PasswordChangeForm
        required
        onSuccess={() =>
          setAuthUser((current) =>
            current ? { ...current, must_change_password: false } : current
          )
        }
      />
    );
  }

  const currentNav =
    page === "case_detail"
      ? {
          key: "case_detail" as NavKey,
          label: activeLaborCase
            ? `پرونده ${toPersianDigits(activeLaborCase.case_code)} (${activeLaborCase.worker_name})`
            : "صفحه پرونده",
          group: "فضای کاری",
        }
      : nav.find((n) => n.key === page) || nav[0];

  const getNavLabel = (key: NavKey): string => {
    if (key === "case_detail") return "صفحه پرونده کارشناسی";
    return nav.find((n) => n.key === key)?.label || "داشبورد کارشناسی";
  };

  return (
    <div
      className={
        "app ta-shell ta-v2-layout " +
        (darkMode ? "dark " : "") +
        (sidebarCollapsed ? "sidebar-collapsed" : "")
      }
      dir="rtl"
    >
      <aside
        className={
          "sidebar ta-v2-sidebar " +
          (mobileOpen ? "open " : "") +
          (sidebarCollapsed ? "collapsed" : "")
        }
        aria-label="ستون ناوبری اصلی سامانه"
      >
        <div className="ta-v2-sidebar-brand">
          <div className="ta-v2-brand-logo">
            <div className="ta-v2-brand-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="3" y="12" width="4.2" height="9" rx="1.6" fill="currentColor" />
                <rect x="9.9" y="7" width="4.2" height="14" rx="1.6" fill="currentColor" fillOpacity="0.85" />
                <rect x="16.8" y="3" width="4.2" height="18" rx="1.6" fill="currentColor" />
              </svg>
            </div>
            {!sidebarCollapsed && (
              <div className="ta-v2-brand-titles">
                <b>{branding.name}</b>
                <small>{branding.subtitle}</small>
              </div>
            )}
          </div>
          <button
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="بستن منو"
          >
            ×
          </button>
        </div>

        <div className="ta-v2-sidebar-scroll">
          {!sidebarCollapsed &&
            (() => {
              const navGroupsList = ["فضای کاری", "بانک قوانین", "مدیریت"];
              const allOpen = navGroupsList.every((g) => Boolean(openNavGroups[g]));
              return (
                <div className="ta-v2-sidebar-quickbar">
                  <span className="ta-v2-sidebar-quickbar-label">دسته‌بندی منوهای کل سامانه</span>
                  <button
                    type="button"
                    className="ta-v2-sidebar-quick-btn"
                    onClick={() => setAllNavGroupsOpen(!allOpen)}
                  >
                    <span>{allOpen ? "بستن همه" : "باز کردن همه"}</span>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      {allOpen ? (
                        <path
                          d="M18 15l-6-6-6 6"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ) : (
                        <path
                          d="M6 9l6 6 6-6"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                    </svg>
                  </button>
                </div>
              );
            })()}
          {[
            { name: "فضای کاری", tone: "workspace" },
            { name: "بانک قوانین", tone: "laws" },
            { name: "مدیریت", tone: "management" },
          ].map(({ name: group, tone }) => {
            const items = nav.filter((n) => n.group === group);
            const activeChild =
              items.find(
                (n) =>
                  n.key === page || (page === "case_detail" && n.key === "complainants_list")
              ) || null;
            const isOpen = sidebarCollapsed || Boolean(openNavGroups[group]);
            const panelId = `sidebar-nav-group-${tone}`;
            const groupBadgeCount =
              group === "مدیریت" &&
              judicialDashboard &&
              (judicialDashboard.reminders_48h.length > 0 || judicialDashboard.kpis.active_cases > 0)
                ? judicialDashboard.reminders_48h.length > 0
                  ? judicialDashboard.reminders_48h.length
                  : judicialDashboard.kpis.active_cases
                : group === "بانک قوانین"
                ? legalKb.length
                : null;
            return (
              <section
                className={
                  "ta-v2-nav-group-card tone-" +
                  (tone === "laws" ? "workspace" : tone) +
                  (isOpen ? " is-open" : " is-collapsed") +
                  (activeChild ? " has-active" : "")
                }
                key={group}
                aria-label={group}
              >
                {!sidebarCollapsed && (
                  <button
                    type="button"
                    className="ta-v2-group-header"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleNavGroup(group)}
                  >
                    <span className="ta-v2-group-header-main">
                      <span className="ta-v2-group-header-icon" aria-hidden="true">
                        {tone === "workspace" && (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.9" />
                            <rect x="13" y="3" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.9" />
                            <rect x="3" y="13" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.9" />
                            <rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.9" />
                          </svg>
                        )}
                        {tone === "laws" && (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                            <path d="M8.5 7.5h7.5M8.5 11.5h7.5M8.5 15.5h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                          </svg>
                        )}
                        {tone === "management" && (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <path d="M12 3l8 3.8v5.2c0 4.8-3.4 8.3-8 9-4.6-.7-8-4.2-8-9V6.8L12 3Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
                            <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span className="ta-v2-group-header-text">
                        <span className="ta-v2-group-header-title">{group}</span>
                        {!isOpen && activeChild && (
                          <span className="ta-v2-group-header-active-hint">
                            · {activeChild.label}
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="ta-v2-group-header-end">
                      {!isOpen && groupBadgeCount !== null && (
                        <span className="ta-v2-group-header-count">
                          {groupBadgeCount.toLocaleString("fa-IR")}
                        </span>
                      )}
                      <span className={"ta-v2-group-chevron " + (isOpen ? "open" : "")} aria-hidden="true">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </span>
                  </button>
                )}
                <div
                  id={panelId}
                  className={"ta-v2-group-collapse " + (isOpen ? "open" : "")}
                  aria-hidden={!isOpen}
                >
                  <div className="ta-v2-group-collapse-inner">
                    <div className="ta-v2-group-body">
                      <div className="ta-v2-nav-list">
                        {items.map((n) => {
                          const isActive =
                            page === n.key ||
                            (page === "case_detail" && n.key === "complainants_list");
                          return (
                            <button
                              key={n.key}
                              type="button"
                              tabIndex={isOpen ? undefined : -1}
                              title={sidebarCollapsed ? `${group} — ${n.label}` : undefined}
                              className={"ta-v2-nav-card " + (isActive ? "active" : "")}
                              onClick={() => {
                                navigateTo(n.key);
                                setMobileOpen(false);
                              }}
                            >
                              <span className="ta-v2-nav-icon" aria-hidden="true">
                                {n.key === "dashboard" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" />
                                    <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" stroke="currentColor" strokeWidth="1.8" />
                                    <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" stroke="currentColor" strokeWidth="1.8" />
                                    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" />
                                  </svg>
                                )}
                                {n.key === "complainants_list" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <path d="M4 6.5A2 2 0 0 1 6 4.5h4.2l1.8 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                                    <path d="M8 12h8M8 15.5h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                                  </svg>
                                )}
                                {n.key === "legal_kb" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.7" />
                                    <path d="M7.5 9h9M7.5 12.5h9M7.5 16h5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                                  </svg>
                                )}
                                {n.key === "experience_kb" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <path d="M6 4h12a1.5 1.5 0 0 1 1.5 1.5v13L12 15l-7.5 3.5v-13A1.5 1.5 0 0 1 6 4Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                                  </svg>
                                )}
                                {n.key === "wage_tables" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.7" />
                                    <path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10" stroke="currentColor" strokeWidth="1.6" />
                                  </svg>
                                )}
                                {n.key === "smart_appraisal" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <path d="M12 3a6.5 6.5 0 0 1 6.5 6.5c0 2.5-1.3 4.2-2.6 5.4-.5.5-.9 1.2-.9 2.1h-6c0-.9-.4-1.6-.9-2.1C6.8 13.7 5.5 12 5.5 9.5A6.5 6.5 0 0 1 12 3Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                                    <path d="M9.5 20.5h5M10 17h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                                  </svg>
                                )}
                                {n.key === "dadban_ai" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <path d="M12 3L14.4 8.6L20.5 9.3L15.9 13.3L17.3 19.3L12 16.1L6.7 19.3L8.1 13.3L3.5 9.3L9.6 8.6L12 3Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                                  </svg>
                                )}
                                {n.key === "job_classification" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <rect x="3" y="4" width="18" height="4.5" rx="1.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.6" />
                                    <rect x="6" y="10.5" width="15" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
                                    <rect x="9" y="17" width="12" height="3.5" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
                                  </svg>
                                )}
                                {n.key === "reports" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <rect x="4" y="13" width="3.8" height="7" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7" />
                                    <rect x="10.1" y="4.5" width="3.8" height="15.5" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7" />
                                    <rect x="16.2" y="9" width="3.8" height="11" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7" />
                                  </svg>
                                )}
                                {n.key === "judicial" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <path d="M6.2 7.5 3.4 13h5.6L6.2 7.5Zm11.6 0L15 13h5.6l-2.8-5.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                                    <path d="M12 3.5v17M6 20.5h12M6 7.5h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                                  </svg>
                                )}
                                {n.key === "finance" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <rect x="2.5" y="5.5" width="19" height="13" rx="2.6" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
                                    <circle cx="12" cy="12" r="2.8" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.8" />
                                    <path d="M6.2 12h.01M17.8 12h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                                  </svg>
                                )}
                                {n.key === "settings" && (
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                                    <circle cx="12" cy="12" r="3.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" />
                                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" stroke="currentColor" strokeWidth="1.6" />
                                  </svg>
                                )}
                              </span>
                              {!sidebarCollapsed && (
                                <span className="ta-v2-nav-label">{n.label}</span>
                              )}
                              {!sidebarCollapsed && n.key === "complainants_list" && (
                                <span className="ta-v2-nav-counter subtle">
                                  {laborCases.length.toLocaleString("fa-IR")}
                                </span>
                              )}
                              {!sidebarCollapsed && n.key === "legal_kb" && (
                                <span className="ta-v2-nav-counter subtle">
                                  {legalKb.length.toLocaleString("fa-IR")}
                                </span>
                              )}
                              {!sidebarCollapsed && n.key === "experience_kb" && (
                                <span className="ta-v2-nav-counter subtle">
                                  {experienceKb.length.toLocaleString("fa-IR")}
                                </span>
                              )}
                              {!sidebarCollapsed && n.key === "wage_tables" && (
                                <span className="ta-v2-nav-counter subtle">
                                  {wageTables.length.toLocaleString("fa-IR")}
                                </span>
                              )}
                              {!sidebarCollapsed &&
                                n.key === "judicial" &&
                                judicialDashboard &&
                                (judicialDashboard.reminders_48h.length > 0 ||
                                  judicialDashboard.kpis.active_cases > 0) && (
                                  <span
                                    className={
                                      "ta-v2-nav-counter " +
                                      (judicialDashboard.reminders_48h.length > 0 ? "" : "subtle")
                                    }
                                  >
                                    {(judicialDashboard.reminders_48h.length > 0
                                      ? judicialDashboard.reminders_48h.length
                                      : judicialDashboard.kpis.active_cases
                                    ).toLocaleString("fa-IR")}
                                  </span>
                                )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <div className="ta-v2-sidebar-footer">
          <div className="ta-v2-user-card">
            <div className="ta-v2-user-avatar">
              {(authUser.first_name || authUser.username || "ک").slice(0, 1)}
            </div>
            {!sidebarCollapsed && (
              <div className="ta-v2-user-meta">
                <b>
                  {[authUser.first_name, authUser.last_name].filter(Boolean).join(" ") ||
                    authUser.username}
                </b>
                <small>{authUser.role_label || "کاربر ارشد سامانه"}</small>
              </div>
            )}
            {!sidebarCollapsed && (
              <button
                type="button"
                title="خروج از حساب"
                className="ta-v2-logout-btn"
                onClick={async () => {
                  try {
                    const csrf = await apiRequest("/api/v1/auth/csrf/");
                    await apiRequest("/api/v1/auth/logout/", {
                      method: "POST",
                      headers: { "X-CSRFToken": String(csrf.csrfToken || "") },
                    });
                  } finally {
                    setAuthUser(null);
                    setApiState("connecting");
                  }
                }}
              >
                خروج
              </button>
            )}
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <button
          aria-label="بستن منو"
          className="scrim"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <main className="main">
        <header className="topbar ta-v2-topbar">
          <div className="topbar-right">
            <button
              className="hamburger"
              onClick={() => setMobileOpen(true)}
              aria-label="باز کردن منوی موبایل"
            >
              ☰
            </button>
            <button
              type="button"
              className="ta-collapse-btn"
              onClick={() => setSidebarCollapsed((v) => !v)}
              title={sidebarCollapsed ? "باز کردن ستون منو" : "جمع کردن ستون منو"}
              aria-label="تغییر وضعیت سایدبار"
            >
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M3 5H17M3 10H13M3 15H17"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <div className="crumb" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <strong>{branding.name}</strong>
              <span>/</span>
              {page === "case_detail" ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigateTo("complainants_list")}
                    style={{
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      color: "inherit",
                      cursor: "pointer",
                      textDecoration: "underline",
                      font: "inherit",
                    }}
                  >
                    پرونده‌های کارشناسی (خواهان و خوانده)
                  </button>
                  <span>/</span>
                  <span>{currentNav.label}</span>
                </>
              ) : (
                <span>{currentNav.label}</span>
              )}
            </div>
          </div>

          <div className="top-actions">
            <button
              type="button"
              className="ta-topbar-theme-btn"
              onClick={() => setShowThemeGalleryModal(true)}
              title="انتخاب پوسته و هویت بصری داشبورد"
              aria-label="گالری پوسته‌های آماده"
            >
              <span
                className="ta-topbar-theme-dot"
                style={{
                  background: `linear-gradient(135deg, ${activeThemePreset.tokens.primary}, ${activeThemePreset.tokens.chart2})`,
                }}
                aria-hidden="true"
              />
              <span>🎨 پوسته‌ها · {activeThemePreset.nameFa}</span>
            </button>
            <button
              type="button"
              className={"ta-theme-switch " + (darkMode ? "active" : "")}
              onClick={handleToggleDarkLight}
              title={darkMode ? "تغییر به حالت روز" : "تغییر به حالت شب"}
              aria-label="تغییر حالت نمایش روز و شب"
            >
              <span className="ta-theme-icon sun" aria-hidden="true">☀️</span>
              <span className="ta-theme-icon moon" aria-hidden="true">🌙</span>
              <span className="ta-theme-thumb" />
            </button>
            <button
              type="button"
              className="ta-header-user"
              onClick={() => {
                setSettingsInitialTab("account");
                navigateTo("settings");
              }}
              title="مشاهده تنظیمات حساب کاربری"
            >
              <div className="ta-header-user-info">
                <strong>
                  {[authUser.first_name, authUser.last_name].filter(Boolean).join(" ") ||
                    authUser.username}
                </strong>
                <small>{authUser.role_label || "کاربر ارشد سامانه"}</small>
              </div>
              <div className="top-avatar">
                {(authUser.first_name || authUser.username || "کا").slice(0, 2)}
              </div>
            </button>
          </div>
        </header>

        <div className="content">
          <div className="page-heading ta-v2-page-heading">
            <div>
              <h1>{title[page]}</h1>
              {description[page] && <p>{description[page]}</p>}
            </div>
            <div
              className="heading-actions"
              style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}
            >
              <button
                type="button"
                className="btn secondary"
                onClick={handleGoBack}
                disabled={navHistory.length === 0 && page === "dashboard"}
                title={
                  navHistory.length > 0
                    ? `بازگشت به: ${getNavLabel(navHistory[navHistory.length - 1].page)}`
                    : page === "case_detail"
                    ? "بازگشت به لیست پرونده‌ها و شاکیان"
                    : page !== "dashboard"
                    ? "بازگشت به داشبورد کارشناسی"
                    : "در صفحه اول سامانه هستید"
                }
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  opacity: navHistory.length === 0 && page === "dashboard" ? 0.55 : 1,
                }}
              >
                <span>→</span>
                <span>بازگشت به صفحه قبل</span>
              </button>
              {page === "dashboard" && (
                <>
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={() => navigateTo("wage_tables")}
                  >
                    جداول حقوق و بیمه (۱۳۶۶–۱۴۰۵ · ۴۰ سال)
                  </button>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => navigateTo("complainants_list")}
                  >
                    ورود به پرونده‌های کارشناسی (خواهان و خوانده) <span>←</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* ================================================================
              PAGE 1: DASHBOARD (بدون تسهیلات، بدون مشتریان، بدون وظایف، بدون کارمندان)
              ================================================================ */}
          {page === "dashboard" && (
            <div className="ta-v2-dashboard-bento">
              {sectionError && (
                <p className="notice" role="alert" style={{ gridColumn: "1 / -1" }}>
                  {sectionError}
                </p>
              )}
              {sectionLoading && !report && (
                <p className="note" style={{ gridColumn: "1 / -1" }}>
                  در حال دریافت اطلاعات داشبورد از سرور…
                </p>
              )}

              <div className="stat-grid ta-v2-stat-grid">
                <Stat
                  icon="⚖"
                  label="پرونده‌های قضایی در جریان"
                  value={(
                    judicialDashboard?.kpis.active_cases ??
                    report?.judicial.active_cases ??
                    0
                  ).toLocaleString("fa-IR")}
                  delta={`از ${(
                    judicialDashboard?.kpis.total_cases ??
                    report?.judicial.total_cases ??
                    0
                  ).toLocaleString("fa-IR")} پرونده کل`}
                  tone="blue"
                />
                <Stat
                  icon="◷"
                  label="جلسات رسیدگی آتی"
                  value={(
                    judicialDashboard?.kpis.upcoming_hearings ??
                    report?.judicial.upcoming_hearings_count ??
                    0
                  ).toLocaleString("fa-IR")}
                  delta={`${(
                    judicialDashboard?.kpis.reminders_48h_count ??
                    report?.judicial.reminders_48h_count ??
                    0
                  ).toLocaleString("fa-IR")} جلسه در ۴۸ ساعت آینده`}
                  tone="amber"
                />
                <Stat
                  icon="⚑"
                  label="ابلاغیه‌های منتظر اقدام"
                  value={(
                    judicialDashboard?.kpis.new_notices ??
                    report?.judicial.pending_notices_count ??
                    0
                  ).toLocaleString("fa-IR")}
                  delta="نیازمند بررسی حقوقی"
                  tone="violet"
                />
                <Stat
                  icon="✓"
                  label="مجموع وصولی امور مالی"
                  value={`${formatMoney(
                    report?.finance_receipts.paid_total ??
                      financeReceipts.reduce((s, r) => s + (Number(r.paid) || 0), 0)
                  )} تومان`}
                  delta={`${(
                    report?.finance_receipts.count ?? financeReceipts.length
                  ).toLocaleString("fa-IR")} سند مالی ثبت‌شده`}
                  tone="green"
                />
              </div>

              {/* 48h Judicial Reminders Banner */}
              {judicialDashboard && judicialDashboard.reminders_48h.length > 0 && (
                <section
                  className="card"
                  style={{
                    padding: 20,
                    border: "1.5px solid #f59e0b",
                    background: "linear-gradient(135deg, #fffbeb 0%, #ffffff 100%)",
                  }}
                >
                  <div className="card-head" style={{ marginBottom: 12 }}>
                    <div>
                      <h2 style={{ color: "#92400e", margin: 0 }}>
                        ⏰ هشدار جلسات دادگاه در ۴۸ ساعت آینده (
                        {judicialDashboard.reminders_48h.length.toLocaleString("fa-IR")} مورد)
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="btn primary btn-sm"
                      onClick={() => {
                        setJudicialJumpTab("hearings");
                        navigateTo("judicial");
                      }}
                    >
                      مشاهده تقویم جلسات قضایی ←
                    </button>
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>شماره پرونده</th>
                          <th>عنوان دعوا</th>
                          <th>طرف مقابل</th>
                          <th>مرجع و شعبه</th>
                          <th>زمان جلسه</th>
                          <th>اقدام</th>
                        </tr>
                      </thead>
                      <tbody>
                        {judicialDashboard.reminders_48h.map((h) => (
                          <tr key={h.id}>
                            <td>
                              <b className="case-id" dir="ltr">
                                {h.case_number}
                              </b>
                            </td>
                            <td>
                              <b>{h.case_subject || h.subject}</b>
                            </td>
                            <td>{h.customer_name || "—"}</td>
                            <td>
                              {h.court_name || h.court_location} — {h.branch_name}
                            </td>
                            <td>{displayDateTime(h.hearing_at)}</td>
                            <td>
                              <button
                                type="button"
                                className="btn secondary btn-sm"
                                onClick={() => {
                                  setJudicialJumpCaseId(h.judicial_case_id);
                                  setJudicialJumpTab("cases");
                                  navigateTo("judicial");
                                }}
                              >
                                باز کردن پرونده
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* Quick Navigation Cards + Recent Financial Transactions */}
              <div className="ta-v2-row-split-7-5">
                <section className="card list-card">
                  <div className="card-head">
                    <div>
                      <h2>آخرین اسناد و تراکنش‌های مالی</h2>
                    </div>
                    <button
                      type="button"
                      className="btn secondary btn-sm"
                      onClick={() => navigateTo("finance")}
                    >
                      مشاهده کامل امور مالی ←
                    </button>
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>شماره سند</th>
                          <th>طرف حساب</th>
                          <th>شرح</th>
                          <th>مبلغ کل (تومان)</th>
                          <th>دریافتی (تومان)</th>
                          <th>تاریخ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {financeReceipts.slice(0, 5).map((r) => (
                          <tr key={r.id}>
                            <td>
                              <b className="case-id" dir="ltr">
                                {r.receipt_number}
                              </b>
                            </td>
                            <td>
                              <b>{r.customer_name}</b>
                            </td>
                            <td>{r.service_name}</td>
                            <td>{formatMoney(r.total)}</td>
                            <td>{formatMoney(r.paid)}</td>
                            <td>{displayDate(r.created_at)}</td>
                          </tr>
                        ))}
                        {financeReceipts.length === 0 && (
                          <tr>
                            <td colSpan={6} className="empty">
                              هنوز سند مالی ثبت نشده است.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="card" style={{ padding: 22 }}>
                  <div className="card-head">
                    <div>
                      <h2>پرونده‌های کارشناسی فعال و بانک قوانین</h2>
                    </div>
                  </div>
                  <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
                    {laborCases.slice(0, 3).map((c) => {
                      const calc = runDeterministicLaborCalculations(c, wageTables);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          className="btn secondary"
                          style={{
                            justifyContent: "space-between",
                            height: "auto",
                            padding: "10px 14px",
                            textAlign: "right",
                          }}
                          onClick={() => openCaseWorkspace(c.id, "info")}
                        >
                          <div style={{ display: "grid", gap: 2 }}>
                            <strong style={{ fontSize: 13 }}>
                              پرونده {toPersianDigits(c.case_code)} — خواهان: {c.worker_name}
                            </strong>
                            <small style={{ color: "#64748b", fontSize: 11.5 }}>
                              خوانده: {c.employer_name} · شق اول مستند:{" "}
                              {calc.totals.scenario1_documented_proven_net_toman.toLocaleString("fa-IR")} تومان
                            </small>
                          </div>
                          <span>ورود به پرونده ←</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className="btn primary"
                      style={{ justifyContent: "space-between", height: 42 }}
                      onClick={() => navigateTo("complainants_list")}
                    >
                      <span>
                        مشاهده همه پرونده‌های کارشناسی ({laborCases.length.toLocaleString("fa-IR")} پرونده)
                      </span>
                      <span>←</span>
                    </button>
                    <div
                      style={{
                        borderTop: "1px solid #e2e8f0",
                        paddingTop: 10,
                        display: "grid",
                        gap: 8,
                      }}
                    >
                      <button
                        type="button"
                        className="btn secondary"
                        style={{ justifyContent: "space-between", height: 40 }}
                        onClick={() => navigateTo("legal_kb")}
                      >
                        <span>
                          بانک قوانین، آیین‌نامه‌ها و دیوان ({legalKb.length.toLocaleString("fa-IR")} مستند)
                        </span>
                        <span>←</span>
                      </button>
                      <button
                        type="button"
                        className="btn secondary"
                        style={{ justifyContent: "space-between", height: 40 }}
                        onClick={() => navigateTo("wage_tables")}
                      >
                        <span>
                          تنظیم جداول حقوق و حق بیمه سالانه ({wageTables.length.toLocaleString("fa-IR")} سال)
                        </span>
                        <span>←</span>
                      </button>
                      <button
                        type="button"
                        className="btn secondary"
                        style={{ justifyContent: "space-between", height: 40 }}
                        onClick={() => navigateTo("experience_kb")}
                      >
                        <span>
                          بانک تجارب و سوابق کارشناسی ({experienceKb.length.toLocaleString("fa-IR")} تجربه)
                        </span>
                        <span>←</span>
                      </button>
                    </div>
                  </div>
                </section>
              </div>

              {/* Dadban 5-in-1 AI Services & 5 Core Appraisal Engines Strip on Dashboard */}
              <section className="card" style={{ padding: 20 }}>
                <div className="card-head" style={{ flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <h2>
                      ابزارهای هوش مصنوعی دادبان (۵ خدمت حقوقی) و ۵ موتور تخصصی کارشناسی روابط کار
                    </h2>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn secondary btn-sm"
                      onClick={() => navigateTo("job_classification")}
                    >
                      طرح طبقه‌بندی مشاغل و ضرایب صنایع ({toPersianDigits(FOURTEEN_SPECIALIZED_DATABASES_CATALOG.length)} بانک تخصصی)
                    </button>
                    <button
                      type="button"
                      className="btn secondary btn-sm"
                      onClick={() => navigateTo("dadban_ai")}
                    >
                      دستیار حقوقی دادبان
                    </button>
                    <button
                      type="button"
                      className="btn primary btn-sm"
                      onClick={() => navigateTo("smart_appraisal")}
                    >
                      ✦ ورود به ماژول کارشناسی هوشمند (۵لایه LLM) ←
                    </button>
                  </div>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 10,
                    marginTop: 12,
                  }}
                >
                  {DADBAN_SEVEN_SERVICES_CATALOG.map((srv) => (
                    <button
                      key={srv.key}
                      type="button"
                      onClick={() => navigateTo("dadban_ai")}
                      style={{
                        textAlign: "right",
                        padding: 12,
                        borderRadius: 10,
                        border: "1px solid #cbd5e1",
                        background: "#f8fafc",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ fontWeight: 800, fontSize: 13, color: "#1e3a8a" }}>
                        ✦ {srv.short_title}
                      </div>
                      <div style={{ fontSize: 11.5, color: "#475569", marginTop: 4, lineHeight: 1.6 }}>
                        {srv.subtitle}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ================================================================
              LABOR APPRAISAL GLOBAL VIEWS & SINGLE-CASE WORKSPACE
              ================================================================ */}
          {page === "complainants_list" && (
            <ComplainantsAndCasesListView
              cases={laborCases}
              activeCaseId={activeLaborCaseId}
              onSelectCaseId={setActiveLaborCaseId}
              wageTables={wageTables}
              onSaveCase={handleSaveLaborCase}
              onCreateCase={handleCreateLaborCase}
              onOpenCase={openCaseWorkspace}
            />
          )}

          {page === "case_detail" && activeLaborCase && (
            <CaseDetailWorkspaceView
              activeCase={activeLaborCase}
              allCases={laborCases}
              activeTab={activeCaseTab}
              onTabChange={setActiveCaseTab}
              wageTables={wageTables}
              legalKb={legalKb}
              experiences={experienceKb}
              expertName={
                [authUser.first_name, authUser.last_name].filter(Boolean).join(" ") ||
                "نرگس هدایت شوشتری"
              }
              apiRequest={apiRequest}
              onSaveCase={handleSaveLaborCase}
              onUpdateWageTableRow={handleUpdateWageTableRow}
              onArchiveToExperienceKb={handleArchiveToExperienceKb}
              onBackToCasesList={() => navigateTo("complainants_list")}
              onOpenGlobalWageTables={() => navigateTo("wage_tables")}
            />
          )}

          {page === "smart_appraisal" && (
            <SmartAppraisalWorkspace
              activeCase={activeLaborCase}
              allCases={laborCases}
              wageTables={wageTables}
              legalKb={legalKb}
              experiences={experienceKb}
              apiRequest={apiRequest}
              onSaveCase={handleSaveLaborCase}
              onExperienceAdded={(entry) =>
                setExperienceKb((prev) => [entry, ...prev])
              }
              onOpenCaseOpinion={
                activeLaborCase
                  ? () => openCaseWorkspace(activeLaborCase.id, "opinion")
                  : undefined
              }
              onJumpToDadban={() => navigateTo("dadban_ai")}
            />
          )}

          {page === "dadban_ai" && activeLaborCase && (
            <DadbanAiHubView
              activeCase={activeLaborCase}
              wageTables={wageTables}
              legalKb={legalKb}
              experiences={experienceKb}
              apiRequest={apiRequest}
              onSaveCase={handleSaveLaborCase}
              onOpenCaseOpinion={() => openCaseWorkspace(activeLaborCase.id, "opinion")}
              onOpenSmartAppraisal={() => navigateTo("smart_appraisal")}
            />
          )}

          {page === "job_classification" && activeLaborCase && (
            <JobClassificationAndIndustryCoefficientsView
              activeCase={activeLaborCase}
              wageTables={wageTables}
              onSaveCase={handleSaveLaborCase}
              onJumpToCalculations={() => openCaseWorkspace(activeLaborCase.id, "calculations")}
            />
          )}

          {page === "legal_kb" && (
            <TemporalLegalKbView
              legalKb={legalKb}
              onAddLegalEntry={handleAddLegalEntry}
            />
          )}

          {page === "experience_kb" && (
            <ExperienceAndArchitectureView
              experiences={experienceKb}
              onAddExperience={handleArchiveToExperienceKb}
              onUpdateExperience={handleUpdateExperienceKb}
              onDeleteExperience={handleDeleteExperienceKb}
            />
          )}

          {page === "wage_tables" && (
            <StatutoryWageAndInsuranceTablesView
              wageTables={wageTables}
              onUpdateWageTableRow={handleUpdateWageTableRow}
            />
          )}

          {/* ================================================================
              PAGE 2: REPORTS (گزارش‌های قضایی و مالی بدون وام و بدون کارمندان)
              ================================================================ */}
          {page === "reports" && (
            <ReportsPage
              report={report}
              judicialDashboard={judicialDashboard}
              financeReceipts={financeReceipts}
              branding={branding}
            />
          )}

          {/* ================================================================
              PAGE 3: JUDICIAL (مدیریت پرونده‌های قضایی)
              ================================================================ */}
          {page === "judicial" && (
            <JudicialManagementView
              currentUser={authUser}
              staffUsers={authUser ? [authUser] : []}
              initialSelectedCaseId={judicialJumpCaseId}
              initialActiveTab={judicialJumpTab}
              initialPreset={judicialJumpPreset}
              onClearInitialSelection={() => {
                setJudicialJumpCaseId(null);
                setJudicialJumpTab(null);
                setJudicialJumpPreset(null);
              }}
              onRefreshDashboard={loadJudicialDashboard}
            />
          )}

          {/* ================================================================
              PAGE 4: FINANCE (امور مالی مستقل از تسهیلات و کارمندان)
              ================================================================ */}
          {page === "finance" && (
            <FinanceReceiptsPage
              authUser={authUser}
              receipts={financeReceipts}
              onReceiptsChanged={setFinanceReceipts}
            />
          )}

          {/* ================================================================
              PAGE 5: SETTINGS (فقط ۴ تب: حساب کاربری، پوسته‌ها، مشخصات شرکت، امنیت)
              ================================================================ */}
          {page === "settings" && (
            <SettingsPage
              authUser={authUser}
              initialTab={settingsInitialTab}
              onPasswordChanged={() =>
                setAuthUser((current) =>
                  current ? { ...current, must_change_password: false } : current
                )
              }
              activeThemeId={themePresetId}
              previewThemeId={previewThemeId}
              onApplyTheme={handleApplyTheme}
              onPreviewTheme={handlePreviewTheme}
              orgDefaultThemeId={orgDefaultThemeId}
              onSaveOrgDefaultTheme={handleSaveOrgDefaultTheme}
            />
          )}

          {showThemeGalleryModal && (
            <div
              className="ta-theme-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="گالری پوسته‌های آماده داشبورد"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  handlePreviewTheme(null);
                  setShowThemeGalleryModal(false);
                }
              }}
            >
              <div className="ta-theme-modal-dialog">
                <ThemePresetsGallery
                  activeThemeId={themePresetId}
                  previewThemeId={previewThemeId}
                  onApplyTheme={(id, customOverride) => handleApplyTheme(id, customOverride)}
                  onStartPreview={handlePreviewTheme}
                  isAdmin={true}
                  orgDefaultThemeId={orgDefaultThemeId}
                  onSaveOrgDefaultTheme={handleSaveOrgDefaultTheme}
                  compactModal
                  onCloseModal={() => {
                    handlePreviewTheme(null);
                    setShowThemeGalleryModal(false);
                  }}
                />
              </div>
            </div>
          )}

          <StyledPdfPreviewHost />
          <footer>
            <span>© ۱۴۰۵ {branding.name}</span>
            <span className="connection">
              <i className={apiState === "connected" ? "connected" : ""}></i>
              {apiState === "connected"
                ? "متصل به سرویس"
                : apiState === "error"
                ? "خطا در اتصال سرویس"
                : "در حال اتصال"}
            </span>
            <span>نسخه ۱.۰</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

/* ============================================================================
   REPORTS PAGE (گزارش‌های قضایی و مالی بدون وام و کارمندان)
   ============================================================================ */
function ReportsPage({
  report,
  judicialDashboard,
  financeReceipts,
  branding,
}: {
  report: OperationsReport | null;
  judicialDashboard: JudicialDashboardPayload | null;
  financeReceipts: FinanceReceiptRow[];
  branding: CompanyBranding;
}) {
  const [datePreset, setDatePreset] = useState<JalaliPresetKey>("all");
  const [dateRange, setDateRange] = useState<[string, string]>(["", ""]);

  const filteredReceipts = useMemo(
    () => financeReceipts.filter((r) => isIsoInDayRange(r.created_at, dateRange)),
    [financeReceipts, dateRange]
  );

  const financialTotals = useMemo(() => {
    let gross = 0;
    let paid = 0;
    let due = 0;
    for (const r of filteredReceipts) {
      gross += Number(r.total) || 0;
      paid += Number(r.paid) || 0;
      due += Number(r.amount_due) || 0;
    }
    return { count: filteredReceipts.length, gross, paid, due };
  }, [filteredReceipts]);

  const judicialSummaryRows = useMemo(() => {
    const kpis = judicialDashboard?.kpis;
    const repJud = report?.judicial;
    return [
      { title: "کل پرونده‌های قضایی ثبت‌شده", count: kpis?.total_cases ?? repJud?.total_cases ?? 0, status: "ثبت‌شده در سامانه" },
      { title: "پرونده‌های قضایی جاری و فعال", count: kpis?.active_cases ?? repJud?.active_cases ?? 0, status: "در دست پیگیری" },
      { title: "جلسات رسیدگی آتی", count: kpis?.upcoming_hearings ?? repJud?.upcoming_hearings_count ?? 0, status: "زمان‌بندی‌شده" },
      { title: "جلسات دارای هشدار ۴۸ ساعته", count: kpis?.reminders_48h_count ?? repJud?.reminders_48h_count ?? 0, status: "فوری" },
      { title: "ابلاغیه‌های منتظر اقدام", count: kpis?.new_notices ?? repJud?.pending_notices_count ?? 0, status: "نیازمند اقدام" },
      { title: "احکام و دادنامه‌های صادرشده", count: kpis?.verdict_issued_cases ?? repJud?.issued_verdicts_count ?? 0, status: "صادرشده" },
    ];
  }, [judicialDashboard, report]);

  const buildSummaryExportOptions = () => ({
    filename: `گزارش-عملیاتی-${new Date().toISOString().slice(0, 10)}`,
    sheetName: "گزارش عملیاتی",
    title: `گزارش جامع قضایی و مالی — ${branding.name}`,
    subtitle: formatJalaliRangeSummary(dateRange) || "همه زمان‌ها",
    headers: ["ردیف", "شاخص عملیاتی", "مقدار / تعداد", "وضعیت"],
    rows: [
      ...judicialSummaryRows.map((row, idx) => [
        idx + 1,
        row.title,
        row.count,
        row.status,
      ]),
      [
        judicialSummaryRows.length + 1,
        "تعداد اسناد مالی در بازه انتخابی",
        financialTotals.count,
        "مالی",
      ],
      [
        judicialSummaryRows.length + 2,
        "مجموع مبلغ اسناد مالی (تومان)",
        formatMoney(financialTotals.gross),
        "مالی",
      ],
      [
        judicialSummaryRows.length + 3,
        "مجموع مبالغ وصول‌شده (تومان)",
        formatMoney(financialTotals.paid),
        "وصول‌شده",
      ],
      [
        judicialSummaryRows.length + 4,
        "مجموع مانده بدهی (تومان)",
        formatMoney(financialTotals.due),
        "مانده",
      ],
    ],
  });

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="card" style={{ padding: 20 }}>
        <JalaliDateRangeFilter
          label="فیلتر بازه زمانی گزارش‌های مالی"
          dateRange={dateRange}
          preset={datePreset}
          onPresetChange={(nextPreset) => {
            setDatePreset(nextPreset);
            setDateRange(computeJalaliPresetRange(nextPreset));
          }}
          onRangeChange={(nextRange) => {
            setDatePreset("custom");
            setDateRange(nextRange);
          }}
        />
      </section>

      <div className="stat-grid ta-v2-stat-grid">
        <Stat
          icon="⚖"
          label="کل پرونده‌های قضایی"
          value={(judicialDashboard?.kpis.total_cases ?? report?.judicial.total_cases ?? 0).toLocaleString("fa-IR")}
          delta={`${(judicialDashboard?.kpis.active_cases ?? report?.judicial.active_cases ?? 0).toLocaleString("fa-IR")} پرونده فعال`}
          tone="blue"
        />
        <Stat
          icon="🧾"
          label="تعداد اسناد مالی بازه"
          value={financialTotals.count.toLocaleString("fa-IR")}
          delta="در بازه انتخابی"
          tone="violet"
        />
        <Stat
          icon="✓"
          label="مجموع وصولی (تومان)"
          value={formatMoney(financialTotals.paid)}
          delta="دریافتی قطعی"
          tone="green"
        />
        <Stat
          icon="⚑"
          label="مانده دریافتنی (تومان)"
          value={formatMoney(financialTotals.due)}
          delta="بدهی تسویه‌نشده"
          tone="amber"
        />
      </div>

      <section className="card list-card">
        <div className="card-head">
          <div>
            <h2>جدول شاخص‌های کلیدی قضایی و مالی</h2>
            <p>خلاصه وضعیت دعاوی حقوقی، ابلاغیه‌ها، احکام و عملکرد مالی سامانه</p>
          </div>
          <CompactExportActionButtons
            onExportExcel={() => exportStyledExcelXlsx(buildSummaryExportOptions())}
            onExportPdf={() => exportStyledPdfReport(buildSummaryExportOptions())}
            onPrint={() => printStyledTableReport(buildSummaryExportOptions())}
          />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ردیف</th>
                <th>شاخص</th>
                <th>مقدار</th>
                <th>وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {judicialSummaryRows.map((item, idx) => (
                <tr key={item.title}>
                  <td>{(idx + 1).toLocaleString("fa-IR")}</td>
                  <td>
                    <b>{item.title}</b>
                  </td>
                  <td>{item.count.toLocaleString("fa-IR")}</td>
                  <td>
                    <Status value={item.status} />
                  </td>
                </tr>
              ))}
              <tr>
                <td>{(judicialSummaryRows.length + 1).toLocaleString("fa-IR")}</td>
                <td>
                  <b>مجموع مبلغ اسناد مالی (بازه انتخابی)</b>
                </td>
                <td>{formatMoney(financialTotals.gross)} تومان</td>
                <td>
                  <Status value="فعال" />
                </td>
              </tr>
              <tr>
                <td>{(judicialSummaryRows.length + 2).toLocaleString("fa-IR")}</td>
                <td>
                  <b>مجموع مبالغ وصول‌شده (بازه انتخابی)</b>
                </td>
                <td>{formatMoney(financialTotals.paid)} تومان</td>
                <td>
                  <Status value="تکمیل شده" />
                </td>
              </tr>
              <tr>
                <td>{(judicialSummaryRows.length + 3).toLocaleString("fa-IR")}</td>
                <td>
                  <b>مجموع مانده بدهی (بازه انتخابی)</b>
                </td>
                <td>{formatMoney(financialTotals.due)} تومان</td>
                <td>
                  <Status value={financialTotals.due > 0 ? "نیازمند پیگیری" : "تکمیل شده"} />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ============================================================================
   FINANCE RECEIPTS PAGE (امور مالی مستقل از تسهیلات، کارت‌خوان و کارمندان)
   ============================================================================ */
function FinanceReceiptsPage({
  authUser,
  receipts,
  onReceiptsChanged,
}: {
  authUser: ApiUser | null;
  receipts: FinanceReceiptRow[];
  onReceiptsChanged: React.Dispatch<React.SetStateAction<FinanceReceiptRow[]>>;
}) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerNationalId, setCustomerNationalId] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [priceStr, setPriceStr] = useState("");
  const [discountStr, setDiscountStr] = useState("0");
  const [paidStr, setPaidStr] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card_to_card");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [datePreset, setDatePreset] = useState<JalaliPresetKey>("all");
  const [dateRange, setDateRange] = useState<[string, string]>(["", ""]);
  const [printingReceipt, setPrintingReceipt] = useState<FinanceReceiptRow | null>(null);

  const receiptsSort = useTableSort<
    "receipt_number" | "customer_name" | "service_name" | "total" | "paid" | "amount_due" | "created_at"
  >();

  const priceNum = Math.max(0, Number(stripNumericCommas(priceStr)) || 0);
  const discountNum = Math.max(0, Number(stripNumericCommas(discountStr)) || 0);
  const totalNum = Math.max(0, priceNum - discountNum);

  useEffect(() => {
    setPaidStr(String(totalNum));
  }, [totalNum]);

  const filteredReceipts = useMemo(() => {
    const q = normalizePersianSearch(searchQuery);
    return receipts.filter((r) => {
      if (paymentFilter !== "all" && r.payment_method !== paymentFilter) return false;
      if (!isIsoInDayRange(r.created_at, dateRange)) return false;
      if (!q) return true;
      const haystack = normalizePersianSearch(
        `${r.receipt_number} ${r.customer_name} ${r.customer_national_id || ""} ${r.service_name} ${r.note || ""}`
      );
      return haystack.includes(q);
    });
  }, [receipts, searchQuery, paymentFilter, dateRange]);

  const sortedReceipts = useMemo(
    () =>
      applyTableSort(filteredReceipts, receiptsSort.sortState, {
        receipt_number: (a, b) => compareCodeOrNumber(a.receipt_number, b.receipt_number),
        customer_name: (a, b) => comparePersianText(a.customer_name, b.customer_name),
        service_name: (a, b) => comparePersianText(a.service_name, b.service_name),
        total: (a, b) => compareNumeric(a.total, b.total),
        paid: (a, b) => compareNumeric(a.paid, b.paid),
        amount_due: (a, b) => compareNumeric(a.amount_due, b.amount_due),
        created_at: (a, b) => compareDate(a.created_at, b.created_at),
      }),
    [filteredReceipts, receiptsSort.sortState]
  );

  const buildExportOptions = () => ({
    filename: `اسناد-مالی-${new Date().toISOString().slice(0, 10)}`,
    sheetName: "اسناد مالی",
    title: "گزارش اسناد و تراکنش‌های امور مالی",
    subtitle: `${sortedReceipts.length.toLocaleString("fa-IR")} سند مالی`,
    headers: [
      "شماره سند",
      "طرف حساب",
      "کد ملی",
      "شرح خدمات / کارشناسی",
      "مبلغ کل (تومان)",
      "دریافتی (تومان)",
      "مانده (تومان)",
      "روش پرداخت",
      "تاریخ ثبت",
    ],
    rows: sortedReceipts.map((r) => [
      r.receipt_number,
      r.customer_name,
      r.customer_national_id || "—",
      r.service_name,
      Number(r.total) || 0,
      Number(r.paid) || 0,
      Number(r.amount_due) || 0,
      paymentMethodLabels[r.payment_method] || r.payment_method,
      displayDate(r.created_at),
    ]),
  });

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!customerName.trim()) {
      setFormError("وارد کردن نام طرف حساب الزامی است.");
      return;
    }
    if (!serviceName.trim()) {
      setFormError("وارد کردن عنوان یا شرح کارشناسی الزامی است.");
      return;
    }
    if (priceNum <= 0) {
      setFormError("مبلغ باید بزرگ‌تر از صفر باشد.");
      return;
    }
    setSaving(true);
    try {
      const csrf = await apiRequest("/api/v1/auth/csrf/");
      const created = (await apiRequest("/api/v1/finance/receipts/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": String(csrf.csrfToken || ""),
        },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_national_id: normalizeToEnglishDigits(customerNationalId).trim(),
          customer_phone: normalizeToEnglishDigits(customerPhone).trim(),
          service_name: serviceName.trim(),
          price: String(priceNum),
          discount: String(discountNum),
          paid: String(Math.max(0, Number(stripNumericCommas(paidStr)) || 0)),
          payment_method: paymentMethod,
          performed_by_name:
            [authUser?.first_name, authUser?.last_name].filter(Boolean).join(" ") ||
            authUser?.username ||
            "کارشناس سامانه",
          note: note.trim(),
        }),
      })) as FinanceReceiptRow;
      onReceiptsChanged((prev) => [created, ...prev]);
      setCustomerName("");
      setCustomerNationalId("");
      setCustomerPhone("");
      setServiceName("");
      setPriceStr("");
      setDiscountStr("0");
      setPaidStr("");
      setNote("");
      setShowCreateForm(false);
    } catch (err) {
      setFormError((err as Error).message || "ثبت سند مالی ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", flex: "1 1 320px" }}>
          <input
            className="field"
            style={{ maxWidth: 340 }}
            placeholder="جستجوی شماره سند، نام طرف حساب، کد ملی، شرح..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select
            className="field"
            style={{ maxWidth: 200 }}
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
          >
            <option value="all">همه روش‌های پرداخت</option>
            {Object.entries(paymentMethodLabels).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn primary"
          onClick={() => setShowCreateForm((v) => !v)}
        >
          {showCreateForm ? "بستن فرم ثبت سند" : "＋ ثبت سند مالی جدید"}
        </button>
      </div>

      {showCreateForm && (
        <section className="card" style={{ padding: 22 }}>
          <div className="card-head">
            <div>
              <h2>ثبت سند دریافتی و صدور رسید مالی</h2>
              <p>مشخصات طرف حساب، شرح کارشناسی و مبلغ دریافتی را وارد کنید</p>
            </div>
          </div>
          {formError && (
            <p role="alert" className="notice">
              {formError}
            </p>
          )}
          <form onSubmit={handleCreateSubmit}>
            <div className="form-grid">
              <div className="form-row">
                <label>نام و نام خانوادگی / طرف حساب *</label>
                <input
                  className="field"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: علی رضایی"
                />
              </div>
              <div className="form-row">
                <label>کد ملی / شناسه ملی</label>
                <input
                  className="field"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={11}
                  value={toPersianDigits(customerNationalId)}
                  onChange={(e) => setCustomerNationalId(normalizeToEnglishDigits(e.target.value))}
                  placeholder="اختیاری"
                />
              </div>
              <div className="form-row">
                <label>شماره تماس</label>
                <input
                  className="field"
                  dir="ltr"
                  inputMode="tel"
                  maxLength={11}
                  value={toPersianDigits(customerPhone)}
                  onChange={(e) => setCustomerPhone(normalizeToEnglishDigits(e.target.value))}
                  placeholder="۰۹۱۲..."
                />
              </div>
              <div className="form-row">
                <label>عنوان / شرح کارشناسی *</label>
                <input
                  className="field"
                  required
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  placeholder="مثال: حق‌الزحمه کارشناسی و ارزیابی پرونده"
                />
              </div>
              <div className="form-row">
                <label>مبلغ کل (تومان) *</label>
                <input
                  className="field"
                  dir="ltr"
                  inputMode="numeric"
                  required
                  value={formatNumericInputWithCommas(priceStr)}
                  onChange={(e) => setPriceStr(stripNumericCommas(e.target.value))}
                  placeholder="مثلاً ۱,۵۰۰,۰۰۰"
                />
              </div>
              <div className="form-row">
                <label>تخفیف (تومان)</label>
                <input
                  className="field"
                  dir="ltr"
                  inputMode="numeric"
                  value={formatNumericInputWithCommas(discountStr)}
                  onChange={(e) => setDiscountStr(stripNumericCommas(e.target.value))}
                />
              </div>
              <div className="form-row">
                <label>مبلغ دریافتی (تومان) *</label>
                <input
                  className="field"
                  dir="ltr"
                  inputMode="numeric"
                  required
                  value={formatNumericInputWithCommas(paidStr)}
                  onChange={(e) => setPaidStr(stripNumericCommas(e.target.value))}
                />
              </div>
              <div className="form-row">
                <label>روش پرداخت</label>
                <select
                  className="field"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  {Object.entries(paymentMethodLabels).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                <label>توضیحات</label>
                <input
                  className="field"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="شماره پیگیری، شماره چک یا توضیحات تکمیلی..."
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? "در حال ثبت…" : "ثبت سند مالی"}
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={() => setShowCreateForm(false)}
              >
                انصراف
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card" style={{ padding: 18 }}>
        <JalaliDateRangeFilter
          label="فیلتر بازه تاریخ اسناد مالی"
          dateRange={dateRange}
          preset={datePreset}
          onPresetChange={(nextPreset) => {
            setDatePreset(nextPreset);
            setDateRange(computeJalaliPresetRange(nextPreset));
          }}
          onRangeChange={(nextRange) => {
            setDatePreset("custom");
            setDateRange(nextRange);
          }}
        />
      </section>

      <section className="card list-card">
        <div className="card-head">
          <div>
            <h2>فهرست اسناد و تراکنش‌های مالی</h2>
            <p>{sortedReceipts.length.toLocaleString("fa-IR")} سند مالی</p>
          </div>
          <CompactExportActionButtons
            disabled={sortedReceipts.length === 0}
            onExportExcel={() => exportStyledExcelXlsx(buildExportOptions())}
            onExportPdf={() => exportStyledPdfReport(buildExportOptions())}
            onPrint={() => printStyledTableReport(buildExportOptions())}
          />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <SortableTh
                  label="شماره سند"
                  sortKey="receipt_number"
                  initialDirection="desc"
                  sortState={receiptsSort.sortState}
                  onToggle={receiptsSort.toggleSort}
                />
                <SortableTh
                  label="طرف حساب"
                  sortKey="customer_name"
                  initialDirection="asc"
                  sortState={receiptsSort.sortState}
                  onToggle={receiptsSort.toggleSort}
                />
                <SortableTh
                  label="شرح کارشناسی"
                  sortKey="service_name"
                  initialDirection="asc"
                  sortState={receiptsSort.sortState}
                  onToggle={receiptsSort.toggleSort}
                />
                <SortableTh
                  label="مبلغ کل (تومان)"
                  sortKey="total"
                  initialDirection="desc"
                  sortState={receiptsSort.sortState}
                  onToggle={receiptsSort.toggleSort}
                />
                <SortableTh
                  label="دریافتی (تومان)"
                  sortKey="paid"
                  initialDirection="desc"
                  sortState={receiptsSort.sortState}
                  onToggle={receiptsSort.toggleSort}
                />
                <SortableTh
                  label="مانده (تومان)"
                  sortKey="amount_due"
                  initialDirection="desc"
                  sortState={receiptsSort.sortState}
                  onToggle={receiptsSort.toggleSort}
                />
                <th>روش پرداخت</th>
                <SortableTh
                  label="تاریخ ثبت"
                  sortKey="created_at"
                  initialDirection="desc"
                  sortState={receiptsSort.sortState}
                  onToggle={receiptsSort.toggleSort}
                />
                <th>چاپ رسید</th>
              </tr>
            </thead>
            <tbody>
              {sortedReceipts.map((r) => (
                <tr key={r.id}>
                  <td>
                    <b className="case-id" dir="ltr">
                      {r.receipt_number}
                    </b>
                  </td>
                  <td>
                    <b>{r.customer_name}</b>
                    {r.customer_national_id && (
                      <div className="muted" style={{ fontSize: 12 }}>
                        کد ملی: {toPersianDigits(r.customer_national_id)}
                      </div>
                    )}
                  </td>
                  <td>
                    <div>{r.service_name}</div>
                    {r.note && (
                      <small className="muted" style={{ display: "block" }}>
                        {r.note}
                      </small>
                    )}
                  </td>
                  <td>{formatMoney(r.total)}</td>
                  <td>{formatMoney(r.paid)}</td>
                  <td>{formatMoney(r.amount_due)}</td>
                  <td>{paymentMethodLabels[r.payment_method] || r.payment_method}</td>
                  <td>{displayDate(r.created_at)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn secondary btn-sm"
                      onClick={() => setPrintingReceipt(r)}
                    >
                      🖨 چاپ A5
                    </button>
                  </td>
                </tr>
              ))}
              {sortedReceipts.length === 0 && (
                <tr>
                  <td colSpan={9} className="empty">
                    سند مالی با این مشخصات یافت نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {printingReceipt && (
        <A5ReceiptPrintModal
          receipt={printingReceipt}
          branding={{
            ...getStoredCompanyBranding(),
            logo: getStoredCompanyBranding().logo || "",
          }}
          formatMoneyFn={formatMoney}
          displayDateTimeFn={displayDateTime}
          paymentMethodLabels={paymentMethodLabels}
          onClose={() => setPrintingReceipt(null)}
        />
      )}
    </div>
  );
}

/* ============================================================================
   SETTINGS PAGE (فقط ۴ تب مورد تأیید: حساب کاربری، پوسته‌ها و ظاهر، مشخصات شرکت، امنیت و گذرواژه)
   ============================================================================ */
function SettingsPage({
  authUser,
  initialTab = "account",
  onPasswordChanged,
  activeThemeId,
  previewThemeId,
  onApplyTheme,
  onPreviewTheme,
  orgDefaultThemeId,
  onSaveOrgDefaultTheme,
}: {
  authUser: ApiUser | null;
  initialTab?: SettingsTabKey;
  onPasswordChanged: () => void;
  activeThemeId: string;
  previewThemeId: string | null;
  onApplyTheme: (themeId: string, customOverride?: CustomOrgThemeConfig) => void;
  onPreviewTheme: (themeId: string | null, customOverride?: CustomOrgThemeConfig) => void;
  orgDefaultThemeId: string;
  onSaveOrgDefaultTheme: (defaultId: string, customConfig: CustomOrgThemeConfig) => void;
}) {
  const validTabs: SettingsTabKey[] = ["account", "themes", "company", "security"];
  const [tab, setTab] = useState<SettingsTabKey>(
    validTabs.includes(initialTab) ? initialTab : "account"
  );

  useEffect(() => {
    if (initialTab && validTabs.includes(initialTab)) {
      setTab(initialTab);
    }
  }, [initialTab]);

  const [auditLogs, setAuditLogs] = useState<SecurityAuditLogRow[]>([]);
  useEffect(() => {
    if (tab !== "security") return;
    getAllApiRows("/api/v1/security-audit-logs/", "لاگ‌های امنیتی")
      .then((rows) => setAuditLogs(rows as SecurityAuditLogRow[]))
      .catch(() => {});
  }, [tab]);

  const tabs: { key: SettingsTabKey; label: string; icon: string }[] = [
    { key: "account", label: "حساب کاربری", icon: "♙" },
    { key: "themes", label: "پوسته‌ها و ظاهر", icon: "🎨" },
    { key: "company", label: "مشخصات شرکت", icon: "▤" },
    { key: "security", label: "امنیت و گذرواژه", icon: "▣" },
  ];

  return (
    <section className="card settings-page">
      <div className="section-head">
        <div>
          <h2>تنظیمات سامانه</h2>
          <p className="muted">
            حساب کاربری، پوسته‌ها و ظاهر، مشخصات شرکت و امنیت و گذرواژه را مدیریت کنید.
          </p>
        </div>
      </div>

      <div className="settings-tabs" role="tablist" aria-label="بخش‌های تنظیمات">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={"settings-tab " + (tab === item.key ? "active" : "")}
            onClick={() => setTab(item.key)}
          >
            <span aria-hidden="true">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </div>

      {tab === "account" && (
        <section className="settings-panel" role="tabpanel">
          <h3>اطلاعات حساب کاربری</h3>
          <p className="muted">اطلاعات حساب فعال شما در سامانه کارشناسی هوشمند.</p>
          <div className="settings-info-grid">
            <div className="settings-info-item">
              <span>نام نمایشی</span>
              <strong>
                {[authUser?.first_name, authUser?.last_name].filter(Boolean).join(" ") || "—"}
              </strong>
            </div>
            <div className="settings-info-item">
              <span>نام کاربری</span>
              <strong dir="ltr">{authUser?.username || "—"}</strong>
            </div>
            <div className="settings-info-item">
              <span>نقش کاربری</span>
              <strong>{authUser?.role_label || "مدیر سامانه"}</strong>
            </div>
            <div className="settings-info-item">
              <span>وضعیت حساب</span>
              <strong className="settings-status">نشست فعال</strong>
            </div>
          </div>
        </section>
      )}

      {tab === "themes" && (
        <section className="settings-panel" role="tabpanel">
          <ThemePresetsGallery
            activeThemeId={activeThemeId}
            previewThemeId={previewThemeId}
            onApplyTheme={onApplyTheme}
            onStartPreview={onPreviewTheme}
            isAdmin={true}
            orgDefaultThemeId={orgDefaultThemeId}
            onSaveOrgDefaultTheme={onSaveOrgDefaultTheme}
          />
        </section>
      )}

      {tab === "company" && <CompanyBrandingSettings />}

      {tab === "security" && (
        <section className="settings-panel" role="tabpanel">
          <h3>امنیت و گذرواژه</h3>
          <p className="muted">
            برای حفظ امنیت حساب، گذرواژه فعلی را وارد و یک گذرواژه جدید تعیین کنید.
          </p>
          <PasswordChangeForm required={false} onSuccess={onPasswordChanged} />

          {auditLogs.length > 0 && (
            <div className="card list-card" style={{ marginTop: 20, padding: 18 }}>
              <div className="card-head">
                <div>
                  <h4>گزارش رخدادهای امنیتی اخیر</h4>
                  <p>سوابق ورود، تغییر گذرواژه و عملیات حساس ثبت‌شده در سامانه</p>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>کاربر</th>
                      <th>شرح رخداد</th>
                      <th>آدرس IP</th>
                      <th>زمان</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.slice(0, 15).map((log) => (
                      <tr key={log.id}>
                        <td>
                          <b dir="ltr">{log.actor_username}</b>
                        </td>
                        <td>{log.description}</td>
                        <td dir="ltr">{log.ip_address}</td>
                        <td>{displayDateTime(log.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}
    </section>
  );
}

function PasswordChangeForm({
  required,
  onSuccess,
}: {
  required: boolean;
  onSuccess: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const form = (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        setSuccess("");
        if (newPassword !== confirmPassword) {
          setError("گذرواژه جدید و تکرار آن یکسان نیستند.");
          return;
        }
        if (currentPassword === newPassword) {
          setError("گذرواژه جدید باید با گذرواژه فعلی متفاوت باشد.");
          return;
        }
        setSaving(true);
        try {
          const csrf = await apiRequest("/api/v1/auth/csrf/");
          const result = await apiRequest("/api/v1/auth/change-password/", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-CSRFToken": String(csrf.csrfToken || ""),
            },
            body: JSON.stringify({
              current_password: currentPassword,
              new_password: newPassword,
            }),
          });
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
          setSuccess(String(result.detail || "گذرواژه با موفقیت تغییر کرد."));
          onSuccess();
        } catch (requestError) {
          setError((requestError as Error).message || "تغییر گذرواژه ناموفق بود.");
        } finally {
          setSaving(false);
        }
      }}
    >
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="note">
          {success}
        </p>
      )}
      <div className="form-grid">
        <div className="form-row">
          <label
            htmlFor={
              required ? "required-current-password" : "settings-current-password"
            }
          >
            گذرواژه فعلی *
          </label>
          <input
            id={required ? "required-current-password" : "settings-current-password"}
            className="field"
            type="password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
        </div>
        <div className="form-row">
          <label htmlFor={required ? "required-new-password" : "settings-new-password"}>
            گذرواژه جدید *
          </label>
          <input
            id={required ? "required-new-password" : "settings-new-password"}
            className="field"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
        </div>
        <div className="form-row">
          <label
            htmlFor={
              required ? "required-confirm-password" : "settings-confirm-password"
            }
          >
            تکرار گذرواژه جدید *
          </label>
          <input
            id={required ? "required-confirm-password" : "settings-confirm-password"}
            className="field"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
        </div>
      </div>
      <p className="note">
        قدرت و قواعد نهایی گذرواژه در سمت سرور بررسی می‌شود؛ پس از تغییر، نشست فعلی حفظ خواهد شد.
      </p>
      <div style={{ display: "flex", justifyContent: "flex-start", gap: 8, marginTop: 16 }}>
        <button className="btn primary" type="submit" disabled={saving}>
          {saving ? "در حال تغییر…" : "تغییر گذرواژه"}
        </button>
      </div>
    </form>
  );

  if (required) {
    return (
      <div
        dir="rtl"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 20,
          background: "#f5f7fb",
          fontFamily: "Vazirmatn,Tahoma,sans-serif",
        }}
      >
        <section className="card" style={{ width: "100%", maxWidth: 600, padding: 28 }}>
          <div className="brand" style={{ marginBottom: 20, paddingBottom: 18 }}>
            <div className="brand-mark">ک</div>
            <div>
              <b>سامانه کارشناسی هوشمند</b>
              <small>تکمیل امن ورود</small>
            </div>
          </div>
          <h1 style={{ fontSize: 21, margin: "0 0 8px", color: "#1b2b43" }}>
            تغییر گذرواژه الزامی است
          </h1>
          <p style={{ fontSize: 12, color: "#8492a5", lineHeight: 1.9, margin: "0 0 20px" }}>
            برای ادامهٔ کار، ابتدا گذرواژه فعلی را تأیید و گذرواژه جدیدی تعیین کنید.
          </p>
          {form}
        </section>
      </div>
    );
  }

  return (
    <section className="card list-card" style={{ padding: 22, maxWidth: 720 }}>
      <div className="card-head">
        <div>
          <h2>تغییر گذرواژه</h2>
          <p>برای حفظ امنیت حساب، گذرواژه فعلی لازم است.</p>
        </div>
      </div>
      {form}
    </section>
  );
}

function Stat({
  icon,
  label,
  value,
  delta,
  tone,
}: {
  icon: string;
  label: string;
  value: string;
  delta: string;
  tone: string;
}) {
  return (
    <section className="card stat ta-stat-card ta-v2-metric-card">
      <div className={"ta-v2-metric-icon " + tone} aria-hidden="true">
        {tone === "blue" && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {tone === "violet" && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
            <path
              d="M12 7v5l3 2"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {tone === "amber" && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {tone === "green" && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M22 11.08V12a10 10 0 1 1-5.93-9.14"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M22 4L12 14.01l-3-3"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {!["blue", "violet", "amber", "green"].includes(tone) && <span>{icon}</span>}
      </div>
      <div className="ta-v2-metric-bottom">
        <div className="ta-v2-metric-info">
          <span>{label}</span>
          <b>{value}</b>
        </div>
        <span className={"ta-stat-badge " + tone}>{delta}</span>
      </div>
    </section>
  );
}

function Status({ value }: { value: string }) {
  const cls =
    value === "تکمیل شده" ||
    value === "فعال" ||
    value === "تأیید شده" ||
    value === "صادرشده"
      ? "green"
      : value === "نیازمند اقدام" ||
        value === "نیازمند پیگیری" ||
        value === "فوری"
      ? "amber"
      : value === "در انتظار" || value === "غیرفعال"
      ? "gray"
      : "blue";
  return (
    <span className={"status " + cls}>
      <i></i>
      {value}
    </span>
  );
}

function CompanyBrandingSettings() {
  const [branding, setBranding] = useState<CompanyBranding>(getStoredCompanyBranding());
  const [logoError, setLogoError] = useState("");
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLogoError("");
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLogoError(
        "فرمت فایل انتخاب‌شده مجاز نیست. لطفاً یک تصویر (PNG، JPEG یا SVG) انتخاب کنید."
      );
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError("حداکثر حجم مجاز تصویر لوگو ۲ مگابایت است.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setBranding((prev) => ({ ...prev, logo: reader.result as string }));
      }
    };
    reader.onerror = () => setLogoError("خواندن فایل تصویر با خطا مواجه شد.");
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setBranding((prev) => ({ ...prev, logo: null }));
    setLogoError("");
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setStoredCompanyBranding(branding);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <section className="settings-panel" role="tabpanel">
      <h3>مشخصات شرکت و هویت بصری سازمان</h3>
      <p className="muted">
        تنظیم لوگوی رسمی، نام سازمان و سربرگ‌های چاپی که در کلیه فرم‌ها و خروجی‌های سامانه اعمال می‌شود.
      </p>

      <div className="settings-branding-card">
        <div className="settings-branding-header">
          <h4>لوگوی رسمی و نشان تجاری شرکت</h4>
          <p>
            این لوگو در بالای سربرگ تمامی پنجره‌های پیش‌نمایش چاپ و رسیدهای سامانه درج می‌شود.
          </p>
        </div>

        <form onSubmit={handleSave} className="settings-branding-form">
          <div className="settings-branding-body">
            <div className="settings-logo-preview-box">
              {branding.logo ? (
                <>
                  <img
                    src={branding.logo}
                    alt={branding.name}
                    className="settings-logo-img"
                  />
                  <span style={{ fontSize: 13.5, color: "#166534", fontWeight: 700 }}>
                    ✓ لوگوی اختصاصی فعال است
                  </span>
                  <button
                    type="button"
                    className="btn secondary"
                    style={{ fontSize: 13.5, padding: "6px 12px" }}
                    onClick={handleRemoveLogo}
                  >
                    حذف لوگو و بازنشانی
                  </button>
                </>
              ) : (
                <>
                  <div className="settings-logo-placeholder">
                    <svg
                      viewBox="0 0 24 24"
                      width="32"
                      height="32"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 2L2 7h20L12 2z" />
                    </svg>
                  </div>
                  <span style={{ fontSize: 13.5, color: "#64748b" }}>
                    نشان پیش‌فرض فعال است
                  </span>
                </>
              )}
              <label
                className="btn secondary"
                style={{
                  fontSize: 13.5,
                  padding: "7px 14px",
                  cursor: "pointer",
                  marginTop: 4,
                }}
              >
                <span>بارگذاری تصویر لوگو</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoFileChange}
                  style={{ display: "none" }}
                />
              </label>
              <small style={{ fontSize: 13, color: "#64748b" }}>
                فرمت‌های PNG، JPG، SVG (حداکثر ۲ مگابایت)
              </small>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="form-row">
                <label htmlFor="company-branding-name">نام رسمی سازمان / شرکت *</label>
                <input
                  id="company-branding-name"
                  className="field"
                  type="text"
                  required
                  value={branding.name}
                  onChange={(e) =>
                    setBranding((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="مثال: سامانه کارشناسی هوشمند"
                />
              </div>

              <div className="form-row">
                <label htmlFor="company-branding-subtitle">
                  عنوان زیرمجموعه یا واحد صادرکننده
                </label>
                <input
                  id="company-branding-subtitle"
                  className="field"
                  type="text"
                  value={branding.subtitle}
                  onChange={(e) =>
                    setBranding((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  placeholder="مثال: واحد مدیریت کارشناسی، امور حقوقی و مالی"
                />
              </div>

              {logoError && (
                <p role="alert" className="notice" style={{ margin: 0 }}>
                  {logoError}
                </p>
              )}
              {savedSuccess && (
                <p
                  role="status"
                  className="note"
                  style={{ margin: 0, color: "#166534", background: "#f0fdf4" }}
                >
                  ✓ مشخصات برندینگ و لوگوی شرکت با موفقیت ذخیره شد.
                </p>
              )}

              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button type="submit" className="btn primary">
                  ذخیره تنظیمات سربرگ و لوگو
                </button>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => {
                    setBranding(DEFAULT_BRANDING);
                    setStoredCompanyBranding(DEFAULT_BRANDING);
                    setSavedSuccess(true);
                    setTimeout(() => setSavedSuccess(false), 3000);
                  }}
                >
                  بازنشانی به پیش‌فرض
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
