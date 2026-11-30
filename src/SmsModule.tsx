import React, { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { stripNumericCommas, toPersianDigits } from "./ToolsWidgetsModule";
import {
  SortableTh,
  applyTableSort,
  compareCodeOrNumber,
  compareDate,
  compareNumeric,
  comparePersianText,
  useTableSort,
} from "./tableSort";

export type SmsLineItem = {
  number: string;
  title: string;
  is_dedicated: boolean;
};

export type SmsPatternItem = {
  code: string;
  text: string;
  description?: string;
  status?: string;
  variables: string[];
};

export type SmsAutoRule = {
  enabled: boolean;
  mode: "pattern" | "simple";
  pattern_code: string;
  template_text: string;
  var_mapping: Record<string, string>;
};

export type SmsAutoRulesMap = {
  application_created: SmsAutoRule;
  application_status_changed: SmsAutoRule;
  service_receipt_created: SmsAutoRule;
};

export type SmsConfigPayload = {
  provider: string;
  configured: boolean;
  enabled: boolean;
  has_api_key?: boolean;
  masked_api_key?: string;
  default_line_number: string;
  number_format: "persian" | "english";
  cached_lines: SmsLineItem[];
  cached_patterns: SmsPatternItem[];
  last_balance: number | string | null;
  last_synced_at: string | null;
  updated_at: string | null;
  auto_rules?: SmsAutoRulesMap;
  warnings?: string[];
  detail?: string;
};

export type SmsLogItem = {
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

export type SmsRemoteReportItem = {
  id: string;
  text: string;
  status: string;
  line_number: string;
  recipient_count: number;
  cost: number | string | null;
  created_at: string;
};

export type SmsRecipientOption = {
  key: string;
  label: string;
  name: string;
  phone: string;
  customerId?: string;
  roleLabel?: string;
};

export type SmsCaseContext = {
  applicationId?: string;
  applicationNumber?: string;
  applicationStatus?: string;
  applicationAmount?: string;
  customerName?: string;
};

type ApiRequestFn = (url: string, options?: RequestInit) => Promise<any>;

const DEFAULT_AUTO_RULES: SmsAutoRulesMap = {
  application_created: {
    enabled: false,
    mode: "pattern",
    pattern_code: "",
    template_text: "مشتری گرامی {customer_name}، پرونده تسهیلاتی شما به شماره {application_number} در سامانه ثبت شد.",
    var_mapping: { name: "customer_name", code: "application_number", amount: "amount" },
  },
  application_status_changed: {
    enabled: false,
    mode: "pattern",
    pattern_code: "",
    template_text: "مشتری گرامی {customer_name}، وضعیت پرونده {application_number} به «{status_label}» تغییر یافت.",
    var_mapping: { name: "customer_name", code: "application_number", status: "status_label" },
  },
  service_receipt_created: {
    enabled: false,
    mode: "pattern",
    pattern_code: "",
    template_text: "مشتری گرامی {customer_name}، خدمت «{service_name}» با شماره رسید {receipt_number} به مبلغ {total} تومان ثبت شد.",
    var_mapping: { name: "customer_name", service: "service_name", receipt: "receipt_number", amount: "total" },
  },
};

const AUTO_EVENT_META: {
  key: keyof SmsAutoRulesMap;
  title: string;
  desc: string;
  fields: { value: string; label: string }[];
}[] = [
  {
    key: "application_created",
    title: "۱. ثبت پرونده تسهیلاتی جدید",
    desc: "بلافاصله پس از ثبت پرونده جدید، پیامک تأیید به شماره موبایل متقاضی ارسال می‌شود.",
    fields: [
      { value: "customer_name", label: "نام و نام خانوادگی مشتری" },
      { value: "application_number", label: "شماره پرونده" },
      { value: "amount", label: "مبلغ درخواستی (تومان)" },
      { value: "status_label", label: "وضعیت اولیه پرونده" },
    ],
  },
  {
    key: "application_status_changed",
    title: "۲. تغییر وضعیت پرونده",
    desc: "هنگام تغییر وضعیت پرونده (نیازمند مدارک، تأیید، رد و...) به متقاضی اطلاع‌رسانی می‌شود.",
    fields: [
      { value: "customer_name", label: "نام و نام خانوادگی مشتری" },
      { value: "application_number", label: "شماره پرونده" },
      { value: "status_label", label: "وضعیت جدید پرونده" },
      { value: "previous_status_label", label: "وضعیت قبلی پرونده" },
      { value: "amount", label: "مبلغ درخواستی (تومان)" },
    ],
  },
  {
    key: "service_receipt_created",
    title: "۳. صدور رسید خدمت",
    desc: "پس از ثبت خدمت برای مشتری، رسید خلاصه خدمت به موبایل مشتری پیامک می‌شود.",
    fields: [
      { value: "customer_name", label: "نام و نام خانوادگی مشتری" },
      { value: "service_name", label: "نام خدمت" },
      { value: "receipt_number", label: "شماره رسید" },
      { value: "total", label: "مبلغ نهایی (تومان)" },
      { value: "paid", label: "مبلغ دریافتی (تومان)" },
      { value: "application_number", label: "شماره پرونده مرتبط" },
    ],
  },
];

const SOURCE_LABELS: Record<string, string> = {
  manual: "ارسال دستی",
  test: "پیامک آزمایشی",
  auto_application_created: "خودکار · ثبت پرونده",
  auto_application_status_changed: "خودکار · تغییر وضعیت",
  auto_service_receipt_created: "خودکار · صدور رسید",
};

const MODE_LABELS: Record<string, string> = {
  pattern: "پترن (آنی)",
  simple: "متن آزاد",
  sample: "نمونه به صاحب پنل",
};

function toEnglishDigitsLocal(raw: string): string {
  return String(raw || "")
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

function normalizePhoneInput(raw: string): string {
  return toEnglishDigitsLocal(raw).replace(/[^0-9+]/g, "").slice(0, 14);
}

function extractPatternVarsLocal(text: string): string[] {
  const out: string[] = [];
  const regex = /%([a-zA-Z0-9_]+)%/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text || "")) !== null) {
    if (!out.includes(match[1])) out.push(match[1]);
  }
  return out;
}

function computeSmsSegments(text: string): { chars: number; segments: number; isUnicode: boolean } {
  const chars = text.length;
  if (chars === 0) return { chars: 0, segments: 0, isUnicode: true };
  const isUnicode = /[^\u0000-\u007F]/.test(text);
  const singleLimit = isUnicode ? 70 : 160;
  const multiLimit = isUnicode ? 67 : 153;
  const segments = chars <= singleLimit ? 1 : Math.ceil(chars / multiLimit);
  return { chars, segments, isUnicode };
}

function formatTomanNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(toEnglishDigitsLocal(String(value)).replace(/,/g, ""));
  if (!Number.isFinite(num)) return toPersianDigits(String(value));
  return Math.round(num).toLocaleString("fa-IR");
}

function formatDateTimeFa(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return toPersianDigits(String(iso));
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function guessAutoValueForVariable(varName: string, ctx: SmsCaseContext, recipientName: string): string {
  const lower = varName.toLowerCase();
  if (["name", "customer", "customer_name", "fullname", "full_name", "user"].includes(lower)) {
    return recipientName || ctx.customerName || "";
  }
  if (["code", "case", "case_number", "application", "application_number", "file", "number", "tracking"].includes(lower)) {
    return ctx.applicationNumber || "";
  }
  if (["amount", "price", "total", "loan_amount"].includes(lower)) {
    return ctx.applicationAmount || "";
  }
  if (["status", "state", "status_label"].includes(lower)) {
    return ctx.applicationStatus || "";
  }
  return "";
}

export function SmsSettingsPanel({
  apiRequest,
  isAdmin,
}: {
  apiRequest: ApiRequestFn;
  isAdmin: boolean;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [config, setConfig] = useState<SmsConfigPayload | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [defaultLine, setDefaultLine] = useState("");
  const [numberFormat, setNumberFormat] = useState<"persian" | "english">("persian");
  const [autoRules, setAutoRules] = useState<SmsAutoRulesMap>(DEFAULT_AUTO_RULES);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  // Test SMS state
  const [testMode, setTestMode] = useState<"simple" | "pattern" | "sample">("simple");
  const [testRecipient, setTestRecipient] = useState("");
  const [testText, setTestText] = useState("پیامک آزمایشی از سامانه مدیریت تسهیلات امید — اتصال وب‌سرویس پیامک برقرار است.");
  const [testPatternCode, setTestPatternCode] = useState("");
  const [testPatternAttrs, setTestPatternAttrs] = useState<Record<string, string>>({});
  const [testSending, setTestSending] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Logs & Remote reports state
  const [logs, setLogs] = useState<SmsLogItem[]>([]);
  const smsLogsSort = useTableSort<"created_at" | "customer_name" | "source" | "message_preview" | "status" | "sent_by_username">();
  const remoteReportsSort = useTableSort<"id" | "line_number" | "recipient_count" | "text" | "status" | "created_at">();
  const [logsLoading, setLogsLoading] = useState(false);
  const [logSearch, setLogSearch] = useState("");
  const [logStatusFilter, setLogStatusFilter] = useState("all");
  const [logSourceFilter, setLogSourceFilter] = useState("all");
  const [remoteReports, setRemoteReports] = useState<SmsRemoteReportItem[]>([]);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState("");
  const [showRemoteReports, setShowRemoteReports] = useState(false);

  const applyLoadedConfig = useCallback((res: SmsConfigPayload) => {
    setConfig(res);
    setEnabled(res.enabled !== false);
    setDefaultLine(String(res.default_line_number || ""));
    setNumberFormat(res.number_format === "english" ? "english" : "persian");
    if (res.auto_rules) {
      setAutoRules({
        application_created: { ...DEFAULT_AUTO_RULES.application_created, ...res.auto_rules.application_created },
        application_status_changed: { ...DEFAULT_AUTO_RULES.application_status_changed, ...res.auto_rules.application_status_changed },
        service_receipt_created: { ...DEFAULT_AUTO_RULES.service_receipt_created, ...res.auto_rules.service_receipt_created },
      });
    }
  }, []);

  const loadLogs = useCallback(
    async (includeRemote = false) => {
      if (includeRemote) setRemoteLoading(true);
      else setLogsLoading(true);
      setRemoteError("");
      try {
        const params = new URLSearchParams();
        if (logStatusFilter !== "all") params.set("status", logStatusFilter);
        if (logSourceFilter !== "all") params.set("source", logSourceFilter);
        if (logSearch.trim()) params.set("search", toEnglishDigitsLocal(logSearch.trim()));
        if (includeRemote) params.set("include_remote", "true");
        const res = await apiRequest(`/api/v1/sms/logs/?${params.toString()}`);
        setLogs(Array.isArray(res?.results) ? res.results : []);
        if (includeRemote) {
          setRemoteReports(Array.isArray(res?.remote_reports) ? res.remote_reports : []);
          if (res?.remote_error) setRemoteError(String(res.remote_error));
          setShowRemoteReports(true);
        }
      } catch (err) {
        if (includeRemote) {
          setRemoteError((err as Error).message || "دریافت گزارش زنده از سرور پیامک ناموفق بود.");
        }
      } finally {
        setLogsLoading(false);
        setRemoteLoading(false);
      }
    },
    [apiRequest, logSearch, logSourceFilter, logStatusFilter]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    apiRequest("/api/v1/settings/sms-config/")
      .then((res: SmsConfigPayload) => {
        if (!active) return;
        applyLoadedConfig(res);
      })
      .catch((err) => {
        if (!active) return;
        setError((err as Error).message || "دریافت تنظیمات پیامک ناموفق بود.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiRequest, applyLoadedConfig]);

  useEffect(() => {
    void loadLogs(false);
  }, [loadLogs]);

  const syncedLines = config?.cached_lines || [];
  const syncedPatterns = config?.cached_patterns || [];

  const selectedTestPattern = useMemo(
    () => syncedPatterns.find((p) => p.code === testPatternCode) || null,
    [syncedPatterns, testPatternCode]
  );

  const testPatternVars = useMemo(() => {
    if (!selectedTestPattern) return [];
    return selectedTestPattern.variables?.length
      ? selectedTestPattern.variables
      : extractPatternVarsLocal(selectedTestPattern.text);
  }, [selectedTestPattern]);

  async function handleSaveConfig(e: FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    setError("");
    setSuccess("");
    setWarnings([]);
    try {
      const csrf = await apiRequest("/api/v1/auth/csrf/");
      const res: SmsConfigPayload = await apiRequest("/api/v1/settings/sms-config/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": String(csrf.csrfToken || ""),
        },
        body: JSON.stringify({
          api_key: apiKeyInput.trim() || undefined,
          enabled,
          default_line_number: stripNumericCommas(defaultLine),
          number_format: numberFormat,
          auto_rules: autoRules,
        }),
      });
      applyLoadedConfig(res);
      setApiKeyInput("");
      setSuccess(String(res.detail || "تنظیمات وب‌سرویس پیامک با موفقیت ذخیره شد."));
    } catch (err) {
      setError((err as Error).message || "ذخیره تنظیمات پیامک ناموفق بود.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSyncGateway() {
    if (!isAdmin) return;
    setSyncing(true);
    setError("");
    setSuccess("");
    setWarnings([]);
    try {
      const csrf = await apiRequest("/api/v1/auth/csrf/");
      const res: SmsConfigPayload = await apiRequest("/api/v1/settings/sms-config/sync/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": String(csrf.csrfToken || ""),
        },
        body: JSON.stringify({
          api_key: apiKeyInput.trim() || undefined,
        }),
      });
      applyLoadedConfig(res);
      if (apiKeyInput.trim()) setApiKeyInput("");
      setWarnings(Array.isArray(res.warnings) ? res.warnings : []);
      setSuccess(String(res.detail || "موجودی، خطوط و پترن‌ها با موفقیت از پنل فراز اس‌ام‌اس همگام‌سازی شدند."));
    } catch (err) {
      setError((err as Error).message || "اتصال به وب‌سرویس فراز اس‌ام‌اس ناموفق بود.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleSendTestSms(e: FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setTestSending(true);
    setTestFeedback(null);
    try {
      const csrf = await apiRequest("/api/v1/auth/csrf/");
      const res = await apiRequest("/api/v1/settings/sms-config/test/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": String(csrf.csrfToken || ""),
        },
        body: JSON.stringify({
          mode: testMode,
          recipient: normalizePhoneInput(testRecipient),
          text: testText.trim(),
          pattern_code: testPatternCode.trim(),
          attributes: testPatternAttrs,
          line_number: stripNumericCommas(defaultLine),
        }),
      });
      const providerId = res?.log?.provider_message_id ? ` (شناسه ارسال: ${toPersianDigits(String(res.log.provider_message_id))})` : "";
      setTestFeedback({
        type: "ok",
        text: `${String(res.detail || "پیامک آزمایشی با موفقیت ارسال شد.")}${providerId}`,
      });
      void loadLogs(false);
    } catch (err) {
      setTestFeedback({
        type: "err",
        text: (err as Error).message || "ارسال پیامک آزمایشی ناموفق بود.",
      });
      void loadLogs(false);
    } finally {
      setTestSending(false);
    }
  }

  function updateAutoRule(eventKey: keyof SmsAutoRulesMap, patch: Partial<SmsAutoRule>) {
    setAutoRules((prev) => ({
      ...prev,
      [eventKey]: {
        ...prev[eventKey],
        ...patch,
      },
    }));
  }

  if (!isAdmin) {
    return (
      <section className="settings-panel" role="tabpanel">
        <h3>تنظیمات وب‌سرویس پیامک (فراز اس‌ام‌اس / ایران‌پیامک)</h3>
        <p className="notice">مدیریت کلید API، خطوط ارسال و قوانین پیامک خودکار فقط در اختیار مدیر سامانه است.</p>
      </section>
    );
  }

  return (
    <section className="settings-panel" role="tabpanel">
      <div className="card-head" style={{ marginBottom: 16 }}>
        <div>
          <h3>سامانه پیامک مشتریان — فراز اس‌ام‌اس / ایران‌پیامک</h3>
          <p className="muted">
            اتصال مستقیم به وب‌سرویس رسمی ایران‌پیامک (<code>api.iranpayamak.com</code>) برای ارسال پیامک پترن، متن آزاد، پیامک‌های خودکار پرونده و گزارش ارسال‌ها.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span className={"status " + (config?.configured && enabled ? "green" : "amber")}>
            <i></i>
            {config?.configured
              ? enabled
                ? "اتصال پیامک فعال است"
                : "کلید ثبت‌شده (ارسال غیرفعال)"
              : "در انتظار ثبت کلید API"}
          </span>
          <button
            type="button"
            className="btn secondary btn-sm"
            disabled={syncing || loading || (!config?.configured && !apiKeyInput.trim())}
            onClick={() => void handleSyncGateway()}
          >
            {syncing ? "در حال ارتباط و همگام‌سازی…" : "🔄 تست اتصال، موجودی و دریافت خطوط/پترن‌ها"}
          </button>
        </div>
      </div>

      {loading ? (
        <p className="empty">در حال دریافت تنظیمات پیامک…</p>
      ) : (
        <div style={{ display: "grid", gap: 20 }}>
          {/* Summary Metrics */}
          <div className="settings-info-grid">
            <div className="settings-info-item">
              <span>وضعیت کلید دسترسی (Api-Key)</span>
              <strong dir="ltr">{config?.masked_api_key || "ثبت نشده"}</strong>
            </div>
            <div className="settings-info-item">
              <span>موجودی حساب پیامکی</span>
              <strong style={{ color: "#047857" }}>
                {config?.last_balance !== null && config?.last_balance !== undefined
                  ? `${formatTomanNumber(config.last_balance)} تومان`
                  : "همگام‌سازی نشده"}
              </strong>
            </div>
            <div className="settings-info-item">
              <span>خط فرستنده پیش‌فرض</span>
              <strong dir="ltr">{defaultLine ? toPersianDigits(defaultLine) : "تعیین نشده"}</strong>
            </div>
            <div className="settings-info-item">
              <span>خطوط و پترن‌های همگام‌سازی‌شده</span>
              <strong>
                {toPersianDigits(String(syncedLines.length))} خط · {toPersianDigits(String(syncedPatterns.length))} پترن
              </strong>
              {config?.last_synced_at && (
                <small style={{ display: "block", fontSize: 13, color: "#64748b", marginTop: 4 }}>
                  آخرین همگام‌سازی: {formatDateTimeFa(config.last_synced_at)}
                </small>
              )}
            </div>
          </div>

          {error && (
            <p role="alert" className="notice" style={{ background: "#FEF2F2", borderColor: "#FCA5A5", color: "#991B1B" }}>
              {error}
            </p>
          )}
          {warnings.length > 0 && (
            <div role="status" className="notice">
              <b>هشدارهای جزئی هنگام همگام‌سازی:</b>
              <ul style={{ margin: "6px 0 0", paddingRight: 18 }}>
                {warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
          {success && (
            <p role="status" className="note" style={{ background: "#ecfdf5", borderColor: "#a7f3d0", color: "#065f46" }}>
              ✓ {success}
            </p>
          )}

          {/* Core Configuration + Auto Rules Form */}
          <form onSubmit={(e) => void handleSaveConfig(e)} style={{ display: "grid", gap: 18 }}>
            <div style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 18, background: "#fcfdff" }}>
              <h4 style={{ margin: "0 0 6px", fontSize: 16.5, color: "#0f172a" }}>۱. کلید دسترسی و تنظیمات پایه فراز اس‌ام‌اس</h4>
              <p className="muted" style={{ margin: "0 0 14px", fontSize: 14 }}>
                کلید دسترسی را از پنل فراز اس‌ام‌اس در مسیر «خدمات و وب‌سرویس ← لیست کلیدهای دسترسی» دریافت و وارد کنید. کلید صرفاً در سرور ذخیره می‌شود.
              </p>

              <div className="form-grid">
                <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                  <label htmlFor="sms-api-key">
                    کلید دسترسی (Api-Key) {config?.has_api_key ? "(برای حفظ کلید فعلی، این کادر را خالی بگذارید)" : "*"}
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      id="sms-api-key"
                      className="field"
                      type={showApiKey ? "text" : "password"}
                      dir="ltr"
                      autoComplete="new-password"
                      placeholder={config?.has_api_key ? `کلید فعلی ذخیره شده (${config.masked_api_key})` : "کلید Api-Key دریافتی از پنل ایران‌پیامک را وارد کنید..."}
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      style={{ flex: 1 }}
                    />
                    <button
                      type="button"
                      className="btn secondary btn-sm"
                      onClick={() => setShowApiKey((v) => !v)}
                    >
                      {showApiKey ? "مخفی" : "نمایش"}
                    </button>
                  </div>
                </div>

                <div className="form-row">
                  <label htmlFor="sms-default-line">شماره خط فرستنده پیش‌فرض *</label>
                  <input
                    id="sms-default-line"
                    className="field"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    placeholder="مثلاً ۳۰۰۰۵۰۵ یا ۹۰۰۰۸۳۶۱"
                    value={toPersianDigits(defaultLine)}
                    onChange={(e) => setDefaultLine(stripNumericCommas(e.target.value))}
                  />
                  {syncedLines.length > 0 && (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                      {syncedLines.map((line) => (
                        <button
                          key={line.number}
                          type="button"
                          className={"btn btn-sm " + (defaultLine === line.number ? "primary" : "secondary")}
                          onClick={() => setDefaultLine(line.number)}
                        >
                          <span dir="ltr">{toPersianDigits(line.number)}</span>
                          {line.title ? ` (${line.title})` : ""}
                          {line.is_dedicated ? " · اختصاصی" : ""}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="form-row">
                  <label htmlFor="sms-number-format">قالب نمایش اعداد در متن پیامک</label>
                  <select
                    id="sms-number-format"
                    className="field"
                    value={numberFormat}
                    onChange={(e) => setNumberFormat(e.target.value === "english" ? "english" : "persian")}
                  >
                    <option value="persian">ارقام فارسی (۰۱۲۳۴۵۶۷۸۹ — پیشنهادی)</option>
                    <option value="english">ارقام انگلیسی (0123456789)</option>
                  </select>
                </div>

                <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                  <label
                    htmlFor="sms-global-enabled"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 10,
                      cursor: "pointer",
                      padding: "10px 14px",
                      borderRadius: 10,
                      border: enabled ? "1.5px solid #10b981" : "1px solid #cbd5e1",
                      background: enabled ? "#ecfdf5" : "#ffffff",
                      fontWeight: 700,
                      color: enabled ? "#065f46" : "#475569",
                    }}
                  >
                    <input
                      id="sms-global-enabled"
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => setEnabled(e.target.checked)}
                    />
                    <span>ارسال پیامک به مشتریان در سامانه فعال باشد</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Synced Patterns Preview */}
            {syncedPatterns.length > 0 && (
              <div style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 18, background: "#ffffff" }}>
                <div className="card-head" style={{ marginBottom: 10 }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: 16.5, color: "#0f172a" }}>۲. پترن‌های تأییدشده دریافتی از پنل</h4>
                    <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>
                      ارسال از طریق پترن سریع‌ترین روش (تحویل زیر ۳ ثانیه و عبور از لیست سیاه) است و در پنجره ارسال پیامک و قوانین خودکار قابل انتخاب می‌باشد.
                    </p>
                  </div>
                  <span className="status blue">{toPersianDigits(String(syncedPatterns.length))} پترن فعال</span>
                </div>
                <div style={{ display: "grid", gap: 10, maxHeight: 280, overflowY: "auto", paddingLeft: 4 }}>
                  {syncedPatterns.map((pat) => (
                    <div
                      key={pat.code}
                      style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: 10,
                        padding: "12px 14px",
                        background: "#f8fafc",
                        display: "grid",
                        gap: 6,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                        <strong dir="ltr" style={{ fontSize: 14.5, color: "#1d4ed8" }}>
                          {pat.code}
                        </strong>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {pat.variables.map((v) => (
                            <span
                              key={v}
                              dir="ltr"
                              style={{
                                fontSize: 13,
                                padding: "2px 8px",
                                borderRadius: 6,
                                background: "#eff6ff",
                                border: "1px solid #bfdbfe",
                                color: "#1e40af",
                                fontWeight: 700,
                              }}
                            >
                              %{v}%
                            </span>
                          ))}
                        </div>
                      </div>
                      <p style={{ margin: 0, fontSize: 14.5, color: "#334155", lineHeight: 1.85 }}>{pat.text || "—"}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Automatic Event Rules */}
            <div style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 18, background: "#fcfdff" }}>
              <h4 style={{ margin: "0 0 6px", fontSize: 16.5, color: "#0f172a" }}>۳. پیامک‌های خودکار رویدادهای سامانه</h4>
              <p className="muted" style={{ margin: "0 0 14px", fontSize: 14 }}>
                برای هر رویداد می‌توانید ارسال خودکار را فعال کنید. در صورت بروز خطا در سرویس پیامک، عملیات اصلی ثبت پرونده یا خدمت هرگز متوقف نمی‌شود.
              </p>

              <div style={{ display: "grid", gap: 14 }}>
                {AUTO_EVENT_META.map((evMeta) => {
                  const rule = autoRules[evMeta.key];
                  const matchedPat = syncedPatterns.find((p) => p.code === rule.pattern_code) || null;
                  const detectedVars = matchedPat
                    ? matchedPat.variables.length
                      ? matchedPat.variables
                      : extractPatternVarsLocal(matchedPat.text)
                    : Object.keys(rule.var_mapping || {});

                  return (
                    <div
                      key={evMeta.key}
                      style={{
                        border: rule.enabled ? "1.5px solid #3b82f6" : "1px solid #e2e8f0",
                        borderRadius: 10,
                        padding: 16,
                        background: "#ffffff",
                        display: "grid",
                        gap: 12,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                        <div>
                          <b style={{ fontSize: 15.5, color: "#0f172a" }}>{evMeta.title}</b>
                          <p style={{ margin: "4px 0 0", fontSize: 14, color: "#64748b" }}>{evMeta.desc}</p>
                        </div>
                        <label
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                            cursor: "pointer",
                            padding: "6px 12px",
                            borderRadius: 8,
                            background: rule.enabled ? "#eff6ff" : "#f1f5f9",
                            color: rule.enabled ? "#1d4ed8" : "#475569",
                            fontWeight: 700,
                            fontSize: 14,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={(e) => updateAutoRule(evMeta.key, { enabled: e.target.checked })}
                          />
                          <span>{rule.enabled ? "فعال" : "غیرفعال"}</span>
                        </label>
                      </div>

                      {rule.enabled && (
                        <div style={{ display: "grid", gap: 12, paddingTop: 10, borderTop: "1px dashed #e2e8f0" }}>
                          <div className="form-grid">
                            <div className="form-row">
                              <label>روش ارسال خودکار</label>
                              <select
                                className="field"
                                value={rule.mode}
                                onChange={(e) =>
                                  updateAutoRule(evMeta.key, {
                                    mode: e.target.value === "simple" ? "simple" : "pattern",
                                  })
                                }
                              >
                                <option value="pattern">ارسال با پترن (توصیه‌شده — آنی)</option>
                                <option value="simple">ارسال متن آزاد با متغیرها</option>
                              </select>
                            </div>

                            {rule.mode === "pattern" && (
                              <div className="form-row">
                                <label>کد پترن فراز اس‌ام‌اس *</label>
                                {syncedPatterns.length > 0 ? (
                                  <select
                                    className="field"
                                    value={rule.pattern_code}
                                    onChange={(e) => {
                                      const nextCode = e.target.value;
                                      const found = syncedPatterns.find((p) => p.code === nextCode);
                                      const nextMapping: Record<string, string> = { ...(rule.var_mapping || {}) };
                                      if (found) {
                                        const vars = found.variables.length ? found.variables : extractPatternVarsLocal(found.text);
                                        for (const v of vars) {
                                          if (!nextMapping[v]) {
                                            nextMapping[v] = evMeta.fields[0]?.value || "customer_name";
                                          }
                                        }
                                      }
                                      updateAutoRule(evMeta.key, { pattern_code: nextCode, var_mapping: nextMapping });
                                    }}
                                  >
                                    <option value="">انتخاب پترن یا ورود دستی در کادر زیر…</option>
                                    {syncedPatterns.map((p) => (
                                      <option key={p.code} value={p.code}>
                                        {p.code} — {p.text.slice(0, 60)}
                                      </option>
                                    ))}
                                  </select>
                                ) : null}
                                <input
                                  className="field"
                                  dir="ltr"
                                  style={{ marginTop: syncedPatterns.length > 0 ? 6 : 0 }}
                                  placeholder="مثلاً SJ3FgPrE0C"
                                  value={rule.pattern_code}
                                  onChange={(e) => updateAutoRule(evMeta.key, { pattern_code: e.target.value })}
                                />
                              </div>
                            )}
                          </div>

                          {rule.mode === "pattern" ? (
                            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
                              {matchedPat && (
                                <p style={{ margin: "0 0 10px", fontSize: 14, color: "#334155" }}>
                                  <b>متن پترن:</b> {matchedPat.text}
                                </p>
                              )}
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                <strong style={{ fontSize: 14, color: "#0f172a" }}>نگاشت متغیرهای پترن به فیلدهای سامانه</strong>
                                <button
                                  type="button"
                                  className="btn secondary btn-sm"
                                  onClick={() => {
                                    const nextKey = `var${Object.keys(rule.var_mapping || {}).length + 1}`;
                                    updateAutoRule(evMeta.key, {
                                      var_mapping: {
                                        ...(rule.var_mapping || {}),
                                        [nextKey]: evMeta.fields[0]?.value || "customer_name",
                                      },
                                    });
                                  }}
                                >
                                  ＋ افزودن متغیر
                                </button>
                              </div>
                              <div style={{ display: "grid", gap: 8 }}>
                                {(detectedVars.length > 0 ? detectedVars : Object.keys(rule.var_mapping || {})).map((varKey) => (
                                  <div key={varKey} style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr auto", gap: 8, alignItems: "center" }}>
                                    <input
                                      className="field"
                                      dir="ltr"
                                      value={varKey}
                                      onChange={(e) => {
                                        const renamed = e.target.value.trim();
                                        const copy = { ...(rule.var_mapping || {}) };
                                        const oldVal = copy[varKey] || evMeta.fields[0]?.value || "customer_name";
                                        delete copy[varKey];
                                        if (renamed) copy[renamed] = oldVal;
                                        updateAutoRule(evMeta.key, { var_mapping: copy });
                                      }}
                                      placeholder="نام متغیر بدون %"
                                    />
                                    <select
                                      className="field"
                                      value={rule.var_mapping?.[varKey] || evMeta.fields[0]?.value || "customer_name"}
                                      onChange={(e) =>
                                        updateAutoRule(evMeta.key, {
                                          var_mapping: { ...(rule.var_mapping || {}), [varKey]: e.target.value },
                                        })
                                      }
                                    >
                                      {evMeta.fields.map((f) => (
                                        <option key={f.value} value={f.value}>
                                          {f.label} ({f.value})
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      className="btn secondary btn-sm"
                                      title="حذف متغیر"
                                      onClick={() => {
                                        const copy = { ...(rule.var_mapping || {}) };
                                        delete copy[varKey];
                                        updateAutoRule(evMeta.key, { var_mapping: copy });
                                      }}
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="form-row">
                              <label>متن قالب پیامک خودکار</label>
                              <textarea
                                className="field"
                                rows={3}
                                value={rule.template_text}
                                onChange={(e) => updateAutoRule(evMeta.key, { template_text: e.target.value })}
                                style={{ minHeight: 80, resize: "vertical" }}
                              />
                              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                                {evMeta.fields.map((f) => (
                                  <button
                                    key={f.value}
                                    type="button"
                                    className="btn secondary btn-sm"
                                    onClick={() =>
                                      updateAutoRule(evMeta.key, {
                                        template_text: `${rule.template_text} {${f.value}}`,
                                      })
                                    }
                                  >
                                    ＋ درج {f.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? "در حال ذخیره تنظیمات…" : "💾 ذخیره تنظیمات پیامک و قوانین خودکار"}
              </button>
              <button
                type="button"
                className="btn secondary"
                disabled={syncing || (!config?.configured && !apiKeyInput.trim())}
                onClick={() => void handleSyncGateway()}
              >
                {syncing ? "در حال همگام‌سازی…" : "🔄 تست اتصال و همگام‌سازی مجدد"}
              </button>
            </div>
          </form>

          {/* Test SMS Card */}
          <form
            onSubmit={(e) => void handleSendTestSms(e)}
            style={{ border: "1px solid #dbeafe", borderRadius: 12, padding: 18, background: "#f8fbff", display: "grid", gap: 14 }}
          >
            <div>
              <h4 style={{ margin: 0, fontSize: 16.5, color: "#0f172a" }}>۴. ارسال پیامک آزمایشی (تست اتصال واقعی)</h4>
              <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>
                برای اطمینان از صحت کلید API و خط فرستنده، یک پیامک تست ارسال کنید.
              </p>
            </div>
            <div className="form-grid">
              <div className="form-row">
                <label htmlFor="sms-test-mode">نوع تست</label>
                <select
                  id="sms-test-mode"
                  className="field"
                  value={testMode}
                  onChange={(e) => setTestMode(e.target.value as "simple" | "pattern" | "sample")}
                >
                  <option value="simple">متن آزاد به شماره موبایل دلخواه</option>
                  <option value="pattern">پترن به شماره موبایل دلخواه</option>
                  <option value="sample">ارسال نمونه به شماره صاحب پنل</option>
                </select>
              </div>
              {testMode !== "sample" && (
                <div className="form-row">
                  <label htmlFor="sms-test-recipient">شماره موبایل گیرنده تست *</label>
                  <input
                    id="sms-test-recipient"
                    className="field"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                    value={toPersianDigits(testRecipient)}
                    onChange={(e) => setTestRecipient(normalizePhoneInput(e.target.value))}
                    required
                  />
                </div>
              )}
              {testMode === "pattern" ? (
                <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                  <label htmlFor="sms-test-pattern-code">کد پترن *</label>
                  {syncedPatterns.length > 0 && (
                    <select
                      className="field"
                      style={{ marginBottom: 8 }}
                      value={testPatternCode}
                      onChange={(e) => {
                        setTestPatternCode(e.target.value);
                        setTestPatternAttrs({});
                      }}
                    >
                      <option value="">انتخاب از پترن‌های همگام‌سازی‌شده…</option>
                      {syncedPatterns.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.code} — {p.text.slice(0, 65)}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    id="sms-test-pattern-code"
                    className="field"
                    dir="ltr"
                    placeholder="کد پترن (مثلاً SJ3FgPrE0C)"
                    value={testPatternCode}
                    onChange={(e) => setTestPatternCode(e.target.value)}
                    required
                  />
                  {testPatternVars.length > 0 && (
                    <div className="form-grid" style={{ marginTop: 10 }}>
                      {testPatternVars.map((v) => (
                        <div className="form-row" key={v}>
                          <label dir="ltr">مقدار متغیر %{v}%</label>
                          <input
                            className="field"
                            value={testPatternAttrs[v] || ""}
                            onChange={(e) => setTestPatternAttrs((prev) => ({ ...prev, [v]: e.target.value }))}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                  <label htmlFor="sms-test-text">متن پیامک آزمایشی *</label>
                  <textarea
                    id="sms-test-text"
                    className="field"
                    rows={2}
                    value={testText}
                    onChange={(e) => setTestText(e.target.value)}
                    required
                    style={{ minHeight: 70, resize: "vertical" }}
                  />
                </div>
              )}
            </div>
            {testFeedback && (
              <p
                role={testFeedback.type === "err" ? "alert" : "status"}
                className={testFeedback.type === "err" ? "notice" : "note"}
                style={
                  testFeedback.type === "err"
                    ? { background: "#FEF2F2", borderColor: "#FCA5A5", color: "#991B1B" }
                    : { background: "#ecfdf5", borderColor: "#a7f3d0", color: "#065f46" }
                }
              >
                {testFeedback.text}
              </p>
            )}
            <div>
              <button
                type="submit"
                className="btn primary"
                disabled={testSending || !config?.configured || (testMode !== "sample" && !testRecipient.trim())}
              >
                {testSending ? "در حال ارسال تست…" : "✉ ارسال پیامک آزمایشی"}
              </button>
            </div>
          </form>

          {/* SMS Dispatch Reports & Logs */}
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 18, background: "#ffffff", display: "grid", gap: 14 }}>
            <div className="card-head">
              <div>
                <h4 style={{ margin: 0, fontSize: 16.5, color: "#0f172a" }}>۵. گزارش و تاریخچه پیامک‌های ارسالی</h4>
                <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>
                  تمامی پیامک‌های دستی، خودکار و آزمایشی ثبت‌شده در سامانه به همراه امکان مشاهده گزارش زنده از سرور فراز اس‌ام‌اس.
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn secondary btn-sm" disabled={logsLoading} onClick={() => void loadLogs(false)}>
                  {logsLoading ? "در حال بارگذاری…" : "↻ بروزرسانی جدول"}
                </button>
                <button
                  type="button"
                  className="btn secondary btn-sm"
                  disabled={remoteLoading || !config?.configured}
                  onClick={() => void loadLogs(true)}
                >
                  {remoteLoading ? "در حال استعلام…" : "📡 گزارش زنده از پنل فراز اس‌ام‌اس"}
                </button>
              </div>
            </div>

            <div className="filters">
              <label className="search-field">
                ⌕{" "}
                <input
                  placeholder="جستجو در موبایل، نام مشتری، شماره پرونده یا متن پیامک…"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                />
              </label>
              <select value={logStatusFilter} onChange={(e) => setLogStatusFilter(e.target.value)}>
                <option value="all">همه وضعیت‌ها</option>
                <option value="sent">ارسال موفق</option>
                <option value="failed">ناموفق / خطا</option>
              </select>
              <select value={logSourceFilter} onChange={(e) => setLogSourceFilter(e.target.value)}>
                <option value="all">همه منابع</option>
                <option value="manual">ارسال دستی</option>
                <option value="auto">ارسال خودکار</option>
                <option value="test">پیامک آزمایشی</option>
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <SortableTh label="تاریخ و ساعت" sortKey="created_at" initialDirection="desc" sortState={smsLogsSort.sortState} onToggle={smsLogsSort.toggleSort} defaultDirectionIndicator="desc" />
                    <SortableTh label="مشتری / گیرنده" sortKey="customer_name" initialDirection="asc" sortState={smsLogsSort.sortState} onToggle={smsLogsSort.toggleSort} />
                    <SortableTh label="منبع و روش" sortKey="source" initialDirection="asc" sortState={smsLogsSort.sortState} onToggle={smsLogsSort.toggleSort} />
                    <SortableTh label="متن پیامک / پترن" sortKey="message_preview" initialDirection="asc" sortState={smsLogsSort.sortState} onToggle={smsLogsSort.toggleSort} />
                    <SortableTh label="وضعیت / شناسه" sortKey="status" initialDirection="asc" sortState={smsLogsSort.sortState} onToggle={smsLogsSort.toggleSort} />
                    <SortableTh label="ارسال‌کننده" sortKey="sent_by_username" initialDirection="asc" sortState={smsLogsSort.sortState} onToggle={smsLogsSort.toggleSort} />
                  </tr>
                </thead>
                <tbody>
                  {applyTableSort(
                    logs,
                    smsLogsSort.sortState,
                    {
                      created_at: (a, b) => compareDate(a.created_at, b.created_at),
                      customer_name: (a, b) => comparePersianText(a.customer_name || a.recipient, b.customer_name || b.recipient),
                      source: (a, b) => comparePersianText(SOURCE_LABELS[a.source] || a.source, SOURCE_LABELS[b.source] || b.source),
                      message_preview: (a, b) => comparePersianText(a.message_preview || "", b.message_preview || ""),
                      status: (a, b) => comparePersianText(a.status === "sent" ? "ارسال‌شده" : "ناموفق", b.status === "sent" ? "ارسال‌شده" : "ناموفق"),
                      sent_by_username: (a, b) => comparePersianText(a.sent_by_username || "سامانه", b.sent_by_username || "سامانه"),
                    },
                    (a, b) => compareDate(b.created_at, a.created_at)
                  ).map((row) => (
                    <tr key={row.id}>
                      <td style={{ whiteSpace: "nowrap" }}>{formatDateTimeFa(row.created_at)}</td>
                      <td>
                        <div>
                          <b>{row.customer_name || "—"}</b>
                          {row.party_role_label ? <small style={{ color: "#64748b", marginRight: 6 }}>({row.party_role_label})</small> : null}
                        </div>
                        <small dir="ltr" style={{ display: "block", color: "#334155", marginTop: 3 }}>
                          {toPersianDigits(row.recipient)}
                        </small>
                        {row.application_number && (
                          <small style={{ display: "inline-block", marginTop: 3, color: "#1d4ed8", fontWeight: 700 }}>
                            پرونده {toPersianDigits(row.application_number)}
                          </small>
                        )}
                      </td>
                      <td>
                        <div>{SOURCE_LABELS[row.source] || row.source}</div>
                        <small style={{ color: "#64748b" }}>
                          {MODE_LABELS[row.mode] || row.mode}
                          {row.pattern_code ? ` · ${row.pattern_code}` : ""}
                        </small>
                      </td>
                      <td style={{ maxWidth: 340 }}>
                        <div style={{ fontSize: 14, lineHeight: 1.75, color: "#1e293b", whiteSpace: "pre-wrap" }}>
                          {row.message_preview || "—"}
                        </div>
                        {row.error_message && (
                          <small style={{ display: "block", color: "#b91c1c", marginTop: 4 }}>{row.error_message}</small>
                        )}
                      </td>
                      <td>
                        <span className={"status " + (row.status === "sent" ? "green" : "red")}>
                          <i></i>
                          {row.status === "sent" ? "ارسال‌شده" : "ناموفق"}
                        </span>
                        {row.provider_message_id && (
                          <small dir="ltr" style={{ display: "block", color: "#64748b", marginTop: 4 }}>
                            #{toPersianDigits(row.provider_message_id)}
                          </small>
                        )}
                      </td>
                      <td>{row.sent_by_username || "سامانه"}</td>
                    </tr>
                  ))}
                  {!logs.length && (
                    <tr>
                      <td colSpan={6} className="empty">
                        {logsLoading ? "در حال دریافت تاریخچه پیامک‌ها…" : "هنوز پیامکی مطابق فیلترها ثبت نشده است."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {showRemoteReports && (
              <div style={{ marginTop: 8, paddingTop: 14, borderTop: "1px dashed #cbd5e1" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <strong style={{ fontSize: 15, color: "#0f172a" }}>گزارش زنده درخواست‌های ارسال در سرور فراز اس‌ام‌اس</strong>
                  <button type="button" className="btn secondary btn-sm" onClick={() => setShowRemoteReports(false)}>
                    بستن
                  </button>
                </div>
                {remoteError ? (
                  <p role="alert" className="notice">{remoteError}</p>
                ) : remoteReports.length > 0 ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <SortableTh label="شناسه" sortKey="id" initialDirection="desc" sortState={remoteReportsSort.sortState} onToggle={remoteReportsSort.toggleSort} />
                          <SortableTh label="خط فرستنده" sortKey="line_number" initialDirection="desc" sortState={remoteReportsSort.sortState} onToggle={remoteReportsSort.toggleSort} />
                          <SortableTh label="تعداد گیرنده" sortKey="recipient_count" initialDirection="desc" sortState={remoteReportsSort.sortState} onToggle={remoteReportsSort.toggleSort} />
                          <SortableTh label="متن" sortKey="text" initialDirection="asc" sortState={remoteReportsSort.sortState} onToggle={remoteReportsSort.toggleSort} />
                          <SortableTh label="وضعیت پنل" sortKey="status" initialDirection="asc" sortState={remoteReportsSort.sortState} onToggle={remoteReportsSort.toggleSort} />
                          <SortableTh label="تاریخ" sortKey="created_at" initialDirection="desc" sortState={remoteReportsSort.sortState} onToggle={remoteReportsSort.toggleSort} defaultDirectionIndicator="desc" />
                        </tr>
                      </thead>
                      <tbody>
                        {applyTableSort(
                          remoteReports,
                          remoteReportsSort.sortState,
                          {
                            id: (a, b) => compareCodeOrNumber(a.id || "", b.id || ""),
                            line_number: (a, b) => compareCodeOrNumber(a.line_number || "", b.line_number || ""),
                            recipient_count: (a, b) => compareNumeric(a.recipient_count ?? 1, b.recipient_count ?? 1),
                            text: (a, b) => comparePersianText(a.text || "", b.text || ""),
                            status: (a, b) => comparePersianText(a.status || "", b.status || ""),
                            created_at: (a, b) => compareDate(a.created_at, b.created_at),
                          },
                          (a, b) => compareDate(b.created_at, a.created_at)
                        ).map((r, idx) => (
                          <tr key={r.id || idx}>
                            <td dir="ltr">{toPersianDigits(r.id || "—")}</td>
                            <td dir="ltr">{toPersianDigits(r.line_number || "—")}</td>
                            <td>{toPersianDigits(String(r.recipient_count ?? 1))}</td>
                            <td style={{ maxWidth: 320 }}>{r.text || "—"}</td>
                            <td>{r.status || "—"}</td>
                            <td>{formatDateTimeFa(r.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="empty">گزارشی از سرور ایران‌پیامک دریافت نشد.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function SendSmsModal({
  apiRequest,
  title,
  subtitle,
  recipients,
  caseContext,
  onClose,
  onSent,
  onOpenSettings,
  isAdmin,
}: {
  apiRequest: ApiRequestFn;
  title?: string;
  subtitle?: string;
  recipients: SmsRecipientOption[];
  caseContext?: SmsCaseContext;
  onClose: () => void;
  onSent?: (log: SmsLogItem) => void;
  onOpenSettings?: () => void;
  isAdmin?: boolean;
}) {
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [smsConfig, setSmsConfig] = useState<SmsConfigPayload | null>(null);
  const [selectedRecipientKey, setSelectedRecipientKey] = useState(recipients[0]?.key || "__manual__");
  const [phoneInput, setPhoneInput] = useState(normalizePhoneInput(recipients[0]?.phone || ""));
  const [mode, setMode] = useState<"pattern" | "simple">("simple");
  const [lineNumber, setLineNumber] = useState("");
  const [text, setText] = useState("");
  const [patternCode, setPatternCode] = useState("");
  const [patternAttrs, setPatternAttrs] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sentLog, setSentLog] = useState<SmsLogItem | null>(null);
  const [recentLogs, setRecentLogs] = useState<SmsLogItem[]>([]);

  const activeRecipient = useMemo(
    () => recipients.find((r) => r.key === selectedRecipientKey) || null,
    [recipients, selectedRecipientKey]
  );

  useEffect(() => {
    let active = true;
    setLoadingConfig(true);
    const logParams = new URLSearchParams();
    if (caseContext?.applicationId) logParams.set("application_id", caseContext.applicationId);
    else if (recipients[0]?.customerId) logParams.set("customer_id", recipients[0].customerId);

    void Promise.all([
      apiRequest("/api/v1/settings/sms-config/").catch(() => null),
      apiRequest(`/api/v1/sms/logs/?${logParams.toString()}`).catch(() => ({ results: [] })),
    ])
      .then(([cfgRes, logsRes]) => {
        if (!active) return;
        if (cfgRes) {
          setSmsConfig(cfgRes);
          setLineNumber(String(cfgRes.default_line_number || ""));
          if (Array.isArray(cfgRes.cached_patterns) && cfgRes.cached_patterns.length > 0) {
            setMode("pattern");
            const firstPat: SmsPatternItem = cfgRes.cached_patterns[0];
            setPatternCode(firstPat.code);
            const vars = firstPat.variables?.length ? firstPat.variables : extractPatternVarsLocal(firstPat.text);
            const prefilled: Record<string, string> = {};
            for (const v of vars) {
              prefilled[v] = guessAutoValueForVariable(v, caseContext || {}, recipients[0]?.name || "");
            }
            setPatternAttrs(prefilled);
          }
        }
        setRecentLogs(Array.isArray(logsRes?.results) ? logsRes.results.slice(0, 5) : []);
      })
      .finally(() => {
        if (active) setLoadingConfig(false);
      });

    return () => {
      active = false;
    };
  }, [apiRequest, caseContext, recipients]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sending) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sending, onClose]);

  const syncedPatterns = smsConfig?.cached_patterns || [];
  const syncedLines = smsConfig?.cached_lines || [];
  const selectedPattern = useMemo(
    () => syncedPatterns.find((p) => p.code === patternCode) || null,
    [syncedPatterns, patternCode]
  );
  const patternVars = useMemo(() => {
    if (selectedPattern) {
      return selectedPattern.variables?.length
        ? selectedPattern.variables
        : extractPatternVarsLocal(selectedPattern.text);
    }
    return Object.keys(patternAttrs);
  }, [selectedPattern, patternAttrs]);

  const patternPreviewText = useMemo(() => {
    if (!selectedPattern?.text) return "";
    let out = selectedPattern.text;
    for (const v of patternVars) {
      out = out.replaceAll(`%${v}%`, patternAttrs[v] || `[${v}]`);
    }
    return out;
  }, [selectedPattern, patternVars, patternAttrs]);

  const segmentInfo = useMemo(() => computeSmsSegments(text), [text]);

  function handleRecipientSelect(nextKey: string) {
    setSelectedRecipientKey(nextKey);
    const matched = recipients.find((r) => r.key === nextKey);
    if (matched) {
      setPhoneInput(normalizePhoneInput(matched.phone));
      if (selectedPattern) {
        const vars = selectedPattern.variables?.length ? selectedPattern.variables : extractPatternVarsLocal(selectedPattern.text);
        const updated: Record<string, string> = { ...patternAttrs };
        for (const v of vars) {
          const guessed = guessAutoValueForVariable(v, caseContext || {}, matched.name);
          if (guessed) updated[v] = guessed;
        }
        setPatternAttrs(updated);
      }
    }
  }

  function handlePatternPick(nextCode: string) {
    setPatternCode(nextCode);
    const matched = syncedPatterns.find((p) => p.code === nextCode);
    if (matched) {
      const vars = matched.variables?.length ? matched.variables : extractPatternVarsLocal(matched.text);
      const nextAttrs: Record<string, string> = {};
      for (const v of vars) {
        nextAttrs[v] = guessAutoValueForVariable(v, caseContext || {}, activeRecipient?.name || caseContext?.customerName || "");
      }
      setPatternAttrs(nextAttrs);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const cleanPhone = normalizePhoneInput(phoneInput);
    if (!cleanPhone) {
      setError("شماره موبایل گیرنده الزامی است.");
      return;
    }
    if (mode === "pattern" && !patternCode.trim()) {
      setError("انتخاب یا وارد کردن کد پترن الزامی است.");
      return;
    }
    if (mode === "simple" && !text.trim()) {
      setError("متن پیامک را وارد کنید.");
      return;
    }

    setSending(true);
    try {
      const csrf = await apiRequest("/api/v1/auth/csrf/");
      const res = await apiRequest("/api/v1/sms/send/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": String(csrf.csrfToken || ""),
        },
        body: JSON.stringify({
          mode,
          recipient: cleanPhone,
          text: text.trim(),
          pattern_code: patternCode.trim(),
          attributes: patternAttrs,
          line_number: stripNumericCommas(lineNumber),
          customer_id: activeRecipient?.customerId || "",
          customer_name: activeRecipient?.name || caseContext?.customerName || "",
          application_id: caseContext?.applicationId || "",
          application_number: caseContext?.applicationNumber || "",
          party_role_label: activeRecipient?.roleLabel || "",
        }),
      });
      const log: SmsLogItem = res.log;
      setSentLog(log);
      setRecentLogs((prev) => [log, ...prev.slice(0, 4)]);
      window.dispatchEvent(new CustomEvent("omid-sms-sent", { detail: log }));
      if (onSent) onSent(log);
    } catch (err) {
      setError((err as Error).message || "ارسال پیامک با خطا مواجه شد.");
    } finally {
      setSending(false);
    }
  }

  const quickSnippets = [
    activeRecipient?.name || caseContext?.customerName
      ? { label: "نام مشتری", text: activeRecipient?.name || caseContext?.customerName || "" }
      : null,
    caseContext?.applicationNumber
      ? { label: "شماره پرونده", text: `پرونده ${toPersianDigits(caseContext.applicationNumber)}` }
      : null,
    caseContext?.applicationStatus
      ? { label: "وضعیت پرونده", text: caseContext.applicationStatus }
      : null,
    caseContext?.applicationAmount
      ? { label: "مبلغ تسهیلات", text: `${caseContext.applicationAmount} تومان` }
      : null,
  ].filter(Boolean) as { label: string; text: string }[];

  return (
    <div
      className="omid-quick-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title || "ارسال پیامک به مشتری"}
      onClick={(e) => {
        if (e.target === e.currentTarget && !sending) onClose();
      }}
    >
      <div className="omid-quick-modal-dialog" dir="rtl" style={{ maxWidth: 720 }}>
        <div className="omid-quick-modal-header">
          <div>
            <h2>✉ {title || "ارسال پیامک به مشتری"}</h2>
            <p>
              {subtitle ||
                (caseContext?.applicationNumber
                  ? `ارسال مستقیم پیامک برای پرونده ${toPersianDigits(caseContext.applicationNumber)} — نتیجه ارسال در تاریخچه پرونده ثبت می‌شود.`
                  : "ارسال پیامک (پترن یا متن آزاد) از طریق وب‌سرویس فراز اس‌ام‌اس.")}
            </p>
          </div>
          <button
            type="button"
            className="btn close-modal-button omid-btn-close-red btn-sm"
            disabled={sending}
            onClick={onClose}
          >
            ✕ بستن
          </button>
        </div>

        <div className="omid-quick-modal-body" style={{ display: "grid", gap: 16 }}>
          {loadingConfig ? (
            <p className="note">در حال دریافت تنظیمات پیامک و فهرست پترن‌ها…</p>
          ) : !smsConfig?.configured ? (
            <div className="notice" style={{ display: "grid", gap: 10 }}>
              <b>وب‌سرویس پیامک فراز اس‌ام‌اس هنوز پیکربندی نشده است.</b>
              <span>
                برای ارسال پیامک، مدیر سامانه باید در بخش «تنظیمات سامانه ← پیامک (فراز اس‌ام‌اس)» کلید API و شماره خط فرستنده را ثبت کند.
              </span>
              {isAdmin && onOpenSettings && (
                <div>
                  <button
                    type="button"
                    className="btn primary btn-sm"
                    onClick={() => {
                      onClose();
                      onOpenSettings();
                    }}
                  >
                    ⚙ رفتن به تنظیمات پیامک
                  </button>
                </div>
              )}
            </div>
          ) : !smsConfig.enabled ? (
            <div className="notice">ارسال پیامک در تنظیمات سامانه موقتاً غیرفعال شده است.</div>
          ) : sentLog ? (
            <div className="omid-quick-modal-success" role="status">
              <h3>✓ پیامک با موفقیت ارسال شد</h3>
              <p>
                گیرنده: <b>{sentLog.customer_name || "مشتری"}</b> (<span dir="ltr">{toPersianDigits(sentLog.recipient)}</span>)
                {sentLog.provider_message_id ? ` · شناسه ارسال: ${toPersianDigits(sentLog.provider_message_id)}` : ""}
              </p>
              <p style={{ fontSize: 14, color: "#334155", margin: "6px 0 10px", whiteSpace: "pre-wrap" }}>
                {sentLog.message_preview}
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn primary btn-sm"
                  onClick={() => {
                    setSentLog(null);
                    setError("");
                    setText("");
                  }}
                >
                  ＋ ارسال پیامک دیگر
                </button>
                <button type="button" className="btn close-modal-button omid-btn-close-red btn-sm" onClick={onClose}>
                  ✕ بستن پنجره
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} style={{ display: "grid", gap: 14 }}>
              {/* Mode Switcher */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className={"btn " + (mode === "pattern" ? "primary" : "secondary")}
                  onClick={() => setMode("pattern")}
                >
                  ⚡ ارسال با پترن (سریع و تضمینی)
                </button>
                <button
                  type="button"
                  className={"btn " + (mode === "simple" ? "primary" : "secondary")}
                  onClick={() => setMode("simple")}
                >
                  ✎ ارسال متن آزاد
                </button>
              </div>

              <div className="form-grid">
                {recipients.length > 0 && (
                  <div className="form-row">
                    <label htmlFor="sms-modal-recipient-pick">انتخاب گیرنده</label>
                    <select
                      id="sms-modal-recipient-pick"
                      className="field"
                      value={selectedRecipientKey}
                      onChange={(e) => handleRecipientSelect(e.target.value)}
                    >
                      {recipients.map((r) => (
                        <option key={r.key} value={r.key}>
                          {r.label} — {r.phone ? toPersianDigits(r.phone) : "بدون شماره"}
                        </option>
                      ))}
                      <option value="__manual__">ورود دستی شماره موبایل…</option>
                    </select>
                  </div>
                )}

                <div className="form-row">
                  <label htmlFor="sms-modal-phone">شماره موبایل گیرنده *</label>
                  <input
                    id="sms-modal-phone"
                    className="field"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    required
                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                    value={toPersianDigits(phoneInput)}
                    onChange={(e) => setPhoneInput(normalizePhoneInput(e.target.value))}
                  />
                </div>

                {syncedLines.length > 1 && (
                  <div className="form-row">
                    <label htmlFor="sms-modal-line">خط فرستنده</label>
                    <select
                      id="sms-modal-line"
                      className="field"
                      value={lineNumber}
                      onChange={(e) => setLineNumber(e.target.value)}
                    >
                      {syncedLines.map((l) => (
                        <option key={l.number} value={l.number}>
                          {toPersianDigits(l.number)}
                          {l.title ? ` — ${l.title}` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {mode === "pattern" ? (
                <div style={{ display: "grid", gap: 12 }}>
                  <div className="form-row">
                    <label htmlFor="sms-modal-pattern">انتخاب پترن تأییدشده *</label>
                    {syncedPatterns.length > 0 && (
                      <select
                        id="sms-modal-pattern"
                        className="field"
                        value={patternCode}
                        onChange={(e) => handlePatternPick(e.target.value)}
                      >
                        <option value="">انتخاب پترن از لیست پنل…</option>
                        {syncedPatterns.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.code} — {p.text.slice(0, 75)}
                          </option>
                        ))}
                      </select>
                    )}
                    <input
                      className="field"
                      dir="ltr"
                      style={{ marginTop: syncedPatterns.length > 0 ? 8 : 0 }}
                      placeholder="یا کد پترن را مستقیماً وارد کنید (مثلاً SJ3FgPrE0C)"
                      value={patternCode}
                      onChange={(e) => setPatternCode(e.target.value)}
                      required
                    />
                  </div>

                  {patternVars.length > 0 ? (
                    <div className="form-grid">
                      {patternVars.map((v) => (
                        <div className="form-row" key={v}>
                          <label dir="ltr">مقدار متغیر %{v}%</label>
                          <input
                            className="field"
                            value={patternAttrs[v] || ""}
                            onChange={(e) => setPatternAttrs((prev) => ({ ...prev, [v]: e.target.value }))}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <small style={{ color: "#64748b", fontSize: 13.5 }}>
                        در صورت نیاز به ارسال متغیر برای پترن دستی، دکمه افزودن متغیر را بزنید.
                      </small>
                      <button
                        type="button"
                        className="btn secondary btn-sm"
                        onClick={() => {
                          const nextVar = `var${Object.keys(patternAttrs).length + 1}`;
                          setPatternAttrs((prev) => ({ ...prev, [nextVar]: "" }));
                        }}
                      >
                        ＋ افزودن متغیر
                      </button>
                    </div>
                  )}

                  {patternPreviewText && (
                    <div className="note" style={{ background: "#f8fafc" }}>
                      <b>پیش‌نمایش متن نهایی پیامک:</b>
                      <p style={{ margin: "6px 0 0", fontSize: 14.5, lineHeight: 1.85, color: "#0f172a" }}>{patternPreviewText}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="form-row">
                  <label htmlFor="sms-modal-text">متن پیامک *</label>
                  <textarea
                    id="sms-modal-text"
                    className="field"
                    rows={4}
                    required
                    placeholder="متن پیامک اطلاع‌رسانی به مشتری را بنویسید…"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    style={{ minHeight: 105, resize: "vertical" }}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {quickSnippets.map((sn) => (
                        <button
                          key={sn.label}
                          type="button"
                          className="btn secondary btn-sm"
                          onClick={() => setText((prev) => (prev ? `${prev} ${sn.text}` : sn.text))}
                        >
                          ＋ {sn.label}
                        </button>
                      ))}
                    </div>
                    <small style={{ fontSize: 13.5, color: "#64748b" }}>
                      {toPersianDigits(String(segmentInfo.chars))} کاراکتر · {toPersianDigits(String(segmentInfo.segments))} صفحه پیامک
                    </small>
                  </div>
                </div>
              )}

              {error && (
                <p role="alert" className="notice" style={{ background: "#FEF2F2", borderColor: "#FCA5A5", color: "#991B1B" }}>
                  {error}
                </p>
              )}

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <button type="submit" className="btn primary" disabled={sending || !phoneInput.trim()}>
                  {sending ? "در حال ارسال…" : "✉ ارسال پیامک"}
                </button>
                <button type="button" className="btn secondary" disabled={sending} onClick={onClose}>
                  انصراف
                </button>
              </div>
            </form>
          )}

          {/* Recent SMS history for this customer/case */}
          {recentLogs.length > 0 && (
            <div style={{ borderTop: "1px dashed #cbd5e1", paddingTop: 12 }}>
              <strong style={{ display: "block", fontSize: 14.5, color: "#0f172a", marginBottom: 8 }}>
                آخرین پیامک‌های ارسالی مرتبط ({toPersianDigits(String(recentLogs.length))})
              </strong>
              <div style={{ display: "grid", gap: 8 }}>
                {recentLogs.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      background: "#f8fafc",
                      display: "grid",
                      gap: 4,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 13.5 }}>
                      <span>
                        <b dir="ltr">{toPersianDigits(item.recipient)}</b> · {MODE_LABELS[item.mode] || item.mode}
                      </span>
                      <span style={{ color: item.status === "sent" ? "#047857" : "#b91c1c", fontWeight: 700 }}>
                        {item.status === "sent" ? "✓ ارسال‌شده" : "✗ ناموفق"} · {formatDateTimeFa(item.created_at)}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: 14, color: "#334155", lineHeight: 1.7 }}>{item.message_preview}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
