import React, { useState, useEffect, useMemo } from "react";
import DatePickerRaw from "react-multi-date-picker";
import persianRaw from "react-date-object/calendars/persian";
import persianFaRaw from "react-date-object/locales/persian_fa";
import {
  formatNumericInputWithCommas,
  formatPersianDecimalInput,
  normalizeDecimalInput,
  stripNumericCommas,
  toPersianDigits,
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

function unwrapDefault<T>(mod: T): any {
  let cur: any = mod;
  while (cur && typeof cur === "object" && "default" in cur && cur.default !== undefined && cur.default !== cur) {
    cur = cur.default;
  }
  return cur;
}

const DatePicker: any = unwrapDefault(DatePickerRaw);
const persian: any = unwrapDefault(persianRaw);
const persian_fa: any = unwrapDefault(persianFaRaw);

export interface StaffMemberInfo {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  role: string | null;
  role_label: string | null;
  phone_number?: string;
  department?: string;
  national_id?: string;
  father_name?: string;
  birth_date_jalali?: string;
  has_sana_registration?: boolean;
  is_active?: boolean;
}

export interface AutomationMessageRow {
  id: string;
  title: string;
  body: string;
  priority: "normal" | "important" | "urgent";
  sender_id: number;
  sender_name: string;
  sender_role_label: string;
  recipient_ids: number[];
  recipients: { id: number; name: string; role_label: string }[];
  display_date_jalali: string;
  display_weekday: string;
  display_time: string;
  scheduled_at_iso: string;
  acknowledged_by: { user_id: number; user_name: string; seen_at: string }[];
  created_at: string;
  is_due: boolean;
  is_recipient: boolean;
  has_seen: boolean;
  should_popup: boolean;
}

function toEnglishDigitsLocal(str: string): string {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩";
  const englishDigits = "01234567890123456789";
  let res = String(str || "");
  for (let i = 0; i < persianDigits.length; i++) {
    res = res.split(persianDigits[i]).join(englishDigits[i]);
  }
  return res;
}

export function getJalaliPartsForOffset(daysOffset: number): {
  year: string;
  month: string;
  day: string;
  fullDate: string;
  weekday: string;
} {
  const target = new Date(Date.now() + daysOffset * 86400000);
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-persian", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(target);
    const jy = parts.find((p) => p.type === "year")?.value || "1405";
    const jm = (parts.find((p) => p.type === "month")?.value || "08").padStart(2, "0");
    const jd = (parts.find((p) => p.type === "day")?.value || "20").padStart(2, "0");
    const weekday = new Intl.DateTimeFormat("fa-IR", { weekday: "long" }).format(target);
    return {
      year: jy,
      month: jm,
      day: jd,
      fullDate: `${jy}/${jm}/${jd}`,
      weekday,
    };
  } catch {
    return {
      year: "1405",
      month: "08",
      day: "20",
      fullDate: "1405/08/20",
      weekday: "چهارشنبه",
    };
  }
}

export function getEmployeeBirthdayStatus(
  birthDateJalali?: string | null
): "today" | "tomorrow" | null {
  if (!birthDateJalali) return null;
  const clean = toEnglishDigitsLocal(birthDateJalali).trim();
  const m = clean.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (!m) return null;
  const bMonth = String(Number(m[2])).padStart(2, "0");
  const bDay = String(Number(m[3])).padStart(2, "0");

  const today = getJalaliPartsForOffset(0);
  if (bMonth === today.month && bDay === today.day) return "today";

  const tomorrow = getJalaliPartsForOffset(1);
  if (bMonth === tomorrow.month && bDay === tomorrow.day) return "tomorrow";

  return null;
}

const CONFETTI_COLORS = [
  "#ec4899",
  "#f59e0b",
  "#8b5cf6",
  "#10b981",
  "#3b82f6",
  "#f43f5e",
  "#eab308",
  "#06b6d4",
];

export function EmployeeBirthdayCelebrationModal({
  employee,
  onClose,
}: {
  employee: StaffMemberInfo;
  onClose: () => void;
}) {
  const fullName =
    `${employee.first_name || ""} ${employee.last_name || ""}`.trim() || employee.username;

  const confettiPieces = useMemo(() => {
    return Array.from({ length: 34 }).map((_, idx) => ({
      id: idx,
      left: `${(idx * 2.95) % 98}%`,
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      duration: `${2.5 + (idx % 5) * 0.45}s`,
      delay: `${(idx % 7) * 0.22}s`,
      drift: `${(idx % 2 === 0 ? 1 : -1) * (16 + (idx % 4) * 10)}px`,
    }));
  }, []);

  return (
    <div className="birthday-celebration-backdrop" role="dialog" aria-modal="true" aria-label="تبریک زادروز همکار">
      <div className="birthday-celebration-modal">
        <div className="birthday-confetti-layer" aria-hidden="true">
          {confettiPieces.map((piece) => (
            <span
              key={piece.id}
              className="birthday-confetti-piece"
              style={
                {
                  left: piece.left,
                  backgroundColor: piece.color,
                  "--confetti-duration": piece.duration,
                  "--confetti-delay": piece.delay,
                  "--confetti-drift": piece.drift,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <div className="birthday-emblem-ring" aria-hidden="true">
          🎂
        </div>

        <span className="birthday-badge-pill">
          ✨ جشن زادروز خانواده بزرگ امید ✨
        </span>

        <h2 className="birthday-title">
          زادروزتان خجسته و پر از شادی باد، {fullName} عزیز! 🎉
        </h2>

        <p className="birthday-message">
          همکار گرامی، فرارسیدن سالروز تولدتان را صمیمانه تبریک می‌گوییم. از همراهی، تلاش و
          تعهد ارزشمند شما در مجموعه امید سپاسگزاریم و برایتان سالی سرشار از سلامتی، آرامش،
          موفقیت‌های درخشان و لبخند آرزومندیم. 🌺
        </p>

        <div className="birthday-wish-card">
          <div>
            <small style={{ display: "block", color: "#64748b", marginBottom: 3 }}>نام همکار</small>
            <strong style={{ color: "#db2777" }}>{fullName}</strong>
          </div>
          <div>
            <small style={{ display: "block", color: "#64748b", marginBottom: 3 }}>واحد سازمانی / سمت</small>
            <strong>{employee.department || employee.role_label || "کارشناس سامانه"}</strong>
          </div>
          {employee.birth_date_jalali && (
            <div>
              <small style={{ display: "block", color: "#64748b", marginBottom: 3 }}>تاریخ تولد</small>
              <strong dir="ltr">{employee.birth_date_jalali}</strong>
            </div>
          )}
        </div>

        <button type="button" className="birthday-dismiss-btn" onClick={onClose}>
          سپاسگزارم! شروع روزی شاد در سامانه 💐
        </button>
      </div>
    </div>
  );
}

export function ColleagueBirthdayReminderBanner({
  authUser,
  staffUsers,
  onPreviewCelebration,
  onOpenAutomationForColleague,
}: {
  authUser: StaffMemberInfo | null;
  staffUsers: StaffMemberInfo[];
  onPreviewCelebration: (emp: StaffMemberInfo) => void;
  onOpenAutomationForColleague?: (emp: StaffMemberInfo) => void;
}) {
  const upcomingBirthdays = useMemo(() => {
    return staffUsers
      .filter((u) => u.is_active !== false && u.id !== authUser?.id)
      .map((u) => ({
        user: u,
        status: getEmployeeBirthdayStatus(u.birth_date_jalali),
      }))
      .filter((item): item is { user: StaffMemberInfo; status: "today" | "tomorrow" } => item.status !== null);
  }, [staffUsers, authUser?.id]);

  if (upcomingBirthdays.length === 0) return null;

  return (
    <div className="colleague-birthday-banner" role="region" aria-label="یادآوری تولد همکاران">
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", flex: 1 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: "linear-gradient(135deg, #ec4899, #f59e0b)",
            color: "#fff",
            display: "grid",
            placeItems: "center",
            fontSize: 24,
            flexShrink: 0,
            boxShadow: "0 8px 18px -4px rgba(236, 72, 153, 0.45)",
          }}
          aria-hidden="true"
        >
          🎁
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <strong style={{ color: "#9d174d", fontSize: 15 }}>
              یادآوری هوشمند زادروز همکاران (امروز و فردا)
            </strong>
            <span
              style={{
                background: "#fce7f3",
                color: "#be185d",
                borderRadius: 999,
                padding: "2px 10px",
                fontWeight: 700,
                fontSize: 12,
              }}
            >
              {upcomingBirthdays.length.toLocaleString("fa-IR")} همکار
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {upcomingBirthdays.map(({ user, status }) => {
              const name = `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.username;
              return (
                <div
                  key={user.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      padding: "3px 9px",
                      borderRadius: 6,
                      fontWeight: 800,
                      fontSize: 12,
                      background: status === "today" ? "#dcfce7" : "#fef3c7",
                      color: status === "today" ? "#15803d" : "#b45309",
                    }}
                  >
                    {status === "today" ? "🎂 امروز زادروز ایشان است!" : "⏰ فردا (یادآوری ۱ روز قبل)"}
                  </span>
                  <strong>{name}</strong>
                  <span className="muted">
                    ({user.role_label || "کارشناس"} {user.department ? `· ${user.department}` : ""})
                  </span>
                  <button
                    type="button"
                    className="btn secondary btn-sm"
                    onClick={() => onPreviewCelebration(user)}
                  >
                    🎉 مشاهده کارت تبریک
                  </button>
                  {authUser?.role === "system_admin" && onOpenAutomationForColleague && (
                    <button
                      type="button"
                      className="btn primary btn-sm"
                      onClick={() => onOpenAutomationForColleague(user)}
                    >
                      ✉ ارسال پیام تبریک شناور
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AutomationScheduledPopupModal({
  message,
  onAcknowledge,
  onClosePreview,
  isPreview = false,
}: {
  message: AutomationMessageRow;
  onAcknowledge: (msgId: string) => Promise<void> | void;
  onClosePreview?: () => void;
  isPreview?: boolean;
}) {
  const [submitting, setSubmitting] = useState(false);

  const priorityMeta =
    message.priority === "urgent"
      ? { label: "فوری و مهم", bg: "#fef2f2", border: "#fca5a5", color: "#b91c1c" }
      : message.priority === "important"
      ? { label: "مهم", bg: "#fffbeb", border: "#fde68a", color: "#b45309" }
      : { label: "ابلاغیه اداری", bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8" };

  return (
    <div
      className="automation-popup-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="پیام شناور اتوماسیون اداری"
    >
      <div className="automation-popup-modal">
        <div
          style={{
            padding: "18px 24px",
            background: "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)",
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "rgba(255,255,255,0.18)",
                display: "grid",
                placeItems: "center",
                fontSize: 20,
              }}
              aria-hidden="true"
            >
              ✉
            </span>
            <div>
              <strong style={{ display: "block", fontSize: 16 }}>
                پیام اتوماسیون اداری {isPreview ? "(پیش‌نمایش)" : ""}
              </strong>
              <small style={{ color: "rgba(255,255,255,0.85)" }}>
                فرستنده: {message.sender_name} ({message.sender_role_label})
              </small>
            </div>
          </div>
          <span
            style={{
              padding: "4px 12px",
              borderRadius: 999,
              background: priorityMeta.bg,
              color: priorityMeta.color,
              fontWeight: 800,
              fontSize: 12,
            }}
          >
            {priorityMeta.label}
          </span>
        </div>

        <div style={{ padding: "22px 24px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
              padding: "10px 14px",
              borderRadius: 10,
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              marginBottom: 16,
            }}
          >
            <span>
              📅 روز و تاریخ نمایش:{" "}
              <strong>
                {message.display_weekday ? `${message.display_weekday} · ` : ""}
                {message.display_date_jalali}
              </strong>
            </span>
            <span>
              ⏰ ساعت نمایش: <strong dir="ltr">{message.display_time}</strong>
            </span>
          </div>

          <h3 style={{ margin: "0 0 12px", color: "#0f172a", fontSize: 18 }}>
            {message.title}
          </h3>

          <div
            style={{
              padding: "16px 18px",
              borderRadius: 12,
              background: "#fcfdff",
              border: "1px solid #e2e8f0",
              lineHeight: 2,
              whiteSpace: "pre-wrap",
              color: "#1e293b",
              marginBottom: 20,
            }}
          >
            {message.body}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            {isPreview && onClosePreview ? (
              <button type="button" className="btn close-modal-button" onClick={onClosePreview}>
                ✕ بستن پیش‌نمایش
              </button>
            ) : (
              <button
                type="button"
                className="btn primary"
                disabled={submitting}
                onClick={async () => {
                  setSubmitting(true);
                  try {
                    await onAcknowledge(message.id);
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                {submitting ? "در حال ثبت مشاهده…" : "✓ مطالعه شد و متوجه شدم"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function OfficeAutomationPage({
  authUser,
  staffUsers,
  messages,
  loading,
  onRefreshMessages,
  onSendMessage,
  onDeleteMessage,
  onPreviewPopup,
  preselectedRecipientId,
}: {
  authUser: StaffMemberInfo | null;
  staffUsers: StaffMemberInfo[];
  messages: AutomationMessageRow[];
  loading: boolean;
  onRefreshMessages: () => Promise<void> | void;
  onSendMessage: (payload: {
    title: string;
    body: string;
    priority: "normal" | "important" | "urgent";
    recipient_ids: number[];
    display_date_jalali: string;
    display_weekday: string;
    display_time: string;
    scheduled_at_iso: string;
  }) => Promise<void>;
  onDeleteMessage: (id: string) => Promise<void>;
  onPreviewPopup: (msg: AutomationMessageRow) => void;
  preselectedRecipientId?: number | null;
}) {
  const isAdmin = authUser?.role === "system_admin";
  const todayParts = useMemo(() => getJalaliPartsForOffset(0), []);
  const messagesSort = useTableSort<"title" | "sender_name" | "recipients" | "scheduled_at" | "status" | "read_count">();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState<"normal" | "important" | "urgent">("important");
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<number[]>(() =>
    preselectedRecipientId ? [preselectedRecipientId] : []
  );
  const [displayDateJalali, setDisplayDateJalali] = useState(todayParts.fullDate);
  const [displayWeekday, setDisplayWeekday] = useState(todayParts.weekday);
  const [displayTime, setDisplayTime] = useState("08:30");
  const [scheduleMode, setScheduleMode] = useState<"immediate" | "scheduled">("immediate");
  const [selectedGregorianDate, setSelectedGregorianDate] = useState<Date>(() => new Date());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (preselectedRecipientId) {
      setSelectedRecipientIds([preselectedRecipientId]);
      const targetEmp = staffUsers.find((u) => u.id === preselectedRecipientId);
      if (targetEmp) {
        const empName = `${targetEmp.first_name || ""} ${targetEmp.last_name || ""}`.trim() || targetEmp.username;
        setTitle(`تبریک زادروز همکار گرامی ${empName}`);
        setBody(
          `همکار گرامی ${empName} عزیز، فرارسیدن سالروز تولدتان را تبریک و تهنیت عرض نموده و برایتان سلامتی، شادی و موفقیت روزافزون در خانواده بزرگ امید آرزومندیم.`
        );
      }
    }
  }, [preselectedRecipientId, staffUsers]);

  const activeStaff = useMemo(
    () => staffUsers.filter((u) => u.is_active !== false),
    [staffUsers]
  );

  function toggleRecipient(id: number) {
    setSelectedRecipientIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function selectAllRecipients() {
    setSelectedRecipientIds(activeStaff.map((u) => u.id));
  }

  function clearRecipients() {
    setSelectedRecipientIds([]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!title.trim()) {
      setError("لطفاً عنوان پیام اداری را وارد کنید.");
      return;
    }
    if (!body.trim()) {
      setError("لطفاً متن پیام را وارد کنید.");
      return;
    }
    if (selectedRecipientIds.length === 0) {
      setError("لطفاً حداقل یک کارمند گیرنده را انتخاب کنید.");
      return;
    }

    setSaving(true);
    try {
      let scheduledIso = new Date().toISOString();
      if (scheduleMode === "scheduled") {
        const [hh, mm] = toEnglishDigitsLocal(displayTime)
          .split(":")
          .map((n) => Number(n) || 0);
        const dt = new Date(selectedGregorianDate);
        dt.setHours(hh, mm, 0, 0);
        scheduledIso = dt.toISOString();
      } else {
        scheduledIso = new Date(Date.now() - 1000).toISOString();
      }

      await onSendMessage({
        title: title.trim(),
        body: body.trim(),
        priority,
        recipient_ids: selectedRecipientIds,
        display_date_jalali: displayDateJalali,
        display_weekday: displayWeekday,
        display_time: displayTime,
        scheduled_at_iso: scheduledIso,
      });

      setTitle("");
      setBody("");
      setSuccess(
        "پیام اتوماسیون اداری با موفقیت ثبت شد و در زمان تعیین‌شده به صورت پنجره شناور در داشبورد کارمندان منتخب نمایش داده می‌شود."
      );
    } catch (err) {
      setError((err as Error).message || "ارسال پیام ناموفق بود.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {isAdmin && (
        <section className="card" style={{ padding: 24 }}>
          <div className="card-head">
            <div>
              <h2>ارسال پیام شناور زمان‌بندی‌شده به کارمندان (اتوماسیون اداری)</h2>
              <p>
                پیام ارسالی شما در تاریخ، روز و ساعت تعیین‌شده، به محض ورود کارمند به داشبورد به صورت پنجره شناور به او نمایش داده خواهد شد.
              </p>
            </div>
          </div>

          {error && (
            <p role="alert" className="notice" style={{ marginBottom: 14 }}>
              {error}
            </p>
          )}
          {success && (
            <p
              role="status"
              className="note"
              style={{
                marginBottom: 14,
                background: "#ecfdf3",
                borderColor: "#a6f4c5",
                color: "#027a48",
              }}
            >
              {success}
            </p>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  marginBottom: 8,
                  flexWrap: "wrap",
                }}
              >
                <label style={{ fontWeight: 700 }}>
                  انتخاب کارمندان گیرنده پیام * ({selectedRecipientIds.length.toLocaleString("fa-IR")} نفر انتخاب‌شده)
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="btn secondary btn-sm"
                    onClick={selectAllRecipients}
                  >
                    ✓ انتخاب همه کارمندان ({activeStaff.length.toLocaleString("fa-IR")})
                  </button>
                  <button
                    type="button"
                    className="btn secondary btn-sm"
                    onClick={clearRecipients}
                  >
                    پاک‌سازی انتخاب
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                  gap: 10,
                  padding: 12,
                  borderRadius: 12,
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                }}
              >
                {activeStaff.map((emp) => {
                  const checked = selectedRecipientIds.includes(emp.id);
                  const empName =
                    `${emp.first_name || ""} ${emp.last_name || ""}`.trim() || emp.username;
                  return (
                    <label
                      key={emp.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "10px 12px",
                        borderRadius: 10,
                        cursor: "pointer",
                        background: checked ? "#eff6ff" : "#ffffff",
                        border: checked ? "1.5px solid #3b82f6" : "1px solid #e2e8f0",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRecipient(emp.id)}
                      />
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <strong style={{ color: "#0f172a" }}>{empName}</strong>
                        <small className="muted">{emp.role_label || emp.username}</small>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="form-grid">
              <div className="form-row">
                <label htmlFor="auto-msg-title">عنوان پیام اداری *</label>
                <input
                  id="auto-msg-title"
                  className="field"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: جلسه هماهنگی بررسی پرونده‌های تسهیلاتی"
                />
              </div>

              <div className="form-row">
                <label htmlFor="auto-msg-priority">اولویت پیام</label>
                <select
                  id="auto-msg-priority"
                  className="field"
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as "normal" | "important" | "urgent")
                  }
                >
                  <option value="normal">عادی (ابلاغیه اداری)</option>
                  <option value="important">مهم (نیازمند توجه ویژه)</option>
                  <option value="urgent">فوری و مهم</option>
                </select>
              </div>

              <div className="form-row">
                <label>زمان‌بندی نمایش پنجره شناور</label>
                <select
                  className="field"
                  value={scheduleMode}
                  onChange={(e) =>
                    setScheduleMode(e.target.value as "immediate" | "scheduled")
                  }
                >
                  <option value="immediate">نمایش فوری در اولین ورود کارمند به داشبورد</option>
                  <option value="scheduled">نمایش در تاریخ، روز و ساعت مشخص</option>
                </select>
              </div>

              <div className="form-row">
                <label>تاریخ نمایش *</label>
                <DatePicker
                  calendar={persian}
                  locale={persian_fa}
                  calendarPosition="bottom-right"
                  inputClass="field"
                  containerStyle={{ width: "100%" }}
                  value={displayDateJalali}
                  onChange={(dateObj: any) => {
                    if (!dateObj) return;
                    const formatted = toEnglishDigitsLocal(dateObj.format("YYYY/MM/DD"));
                    setDisplayDateJalali(formatted);
                    const jsDate = dateObj.toDate ? dateObj.toDate() : new Date();
                    setSelectedGregorianDate(jsDate);
                    try {
                      const wk = new Intl.DateTimeFormat("fa-IR", {
                        weekday: "long",
                      }).format(jsDate);
                      setDisplayWeekday(wk);
                    } catch {
                      // ignore
                    }
                  }}
                />
              </div>

              <div className="form-row">
                <label htmlFor="auto-msg-weekday">روز هفته نمایش</label>
                <input
                  id="auto-msg-weekday"
                  className="field"
                  value={displayWeekday}
                  onChange={(e) => setDisplayWeekday(e.target.value)}
                  placeholder="مثال: چهارشنبه"
                />
              </div>

              <div className="form-row">
                <label htmlFor="auto-msg-time">ساعت نمایش (ساعت و دقیقه) *</label>
                <input
                  id="auto-msg-time"
                  type="time"
                  className="field"
                  dir="ltr"
                  required
                  value={displayTime}
                  onChange={(e) => setDisplayTime(e.target.value)}
                />
              </div>

              <div className="form-row" style={{ gridColumn: "1 / -1" }}>
                <label htmlFor="auto-msg-body">متن کامل پیام به کارمند(ان) *</label>
                <textarea
                  id="auto-msg-body"
                  className="field"
                  rows={4}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="متن پیام اداری، دستورالعمل یا یادآوری مورد نظر خود را بنویسید..."
                  style={{ minHeight: 100, resize: "vertical" }}
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? "در حال ثبت و زمان‌بندی…" : "✉ ثبت و ارسال پیام شناور به کارمندان"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card list-card">
        <div className="card-head list-head">
          <div>
            <h2>کارتابل پیام‌های اتوماسیون اداری</h2>
            <p>
              فهرست پیام‌های ارسالی مدیر، زمان‌بندی نمایش (روز، تاریخ و ساعت) و وضعیت مشاهده پنجره شناور توسط کارمندان.
            </p>
          </div>
          <button type="button" className="btn secondary" onClick={() => void onRefreshMessages()}>
            ↻ بروزرسانی کارتابل
          </button>
        </div>

        {loading ? (
          <p className="empty">در حال بارگذاری پیام‌های اتوماسیون اداری…</p>
        ) : messages.length === 0 ? (
          <p className="empty">هنوز پیامی در اتوماسیون اداری ثبت نشده است.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <SortableTh label="عنوان و متن پیام" sortKey="title" initialDirection="asc" sortState={messagesSort.sortState} onToggle={messagesSort.toggleSort} />
                  <SortableTh label="فرستنده" sortKey="sender_name" initialDirection="asc" sortState={messagesSort.sortState} onToggle={messagesSort.toggleSort} />
                  <SortableTh label="کارمندان گیرنده" sortKey="recipients" initialDirection="desc" sortState={messagesSort.sortState} onToggle={messagesSort.toggleSort} />
                  <SortableTh label="روز، تاریخ و ساعت نمایش" sortKey="scheduled_at" initialDirection="desc" sortState={messagesSort.sortState} onToggle={messagesSort.toggleSort} defaultDirectionIndicator="desc" />
                  <SortableTh label="وضعیت نمایش" sortKey="status" initialDirection="asc" sortState={messagesSort.sortState} onToggle={messagesSort.toggleSort} />
                  <SortableTh label="وضعیت مشاهده کارمندان" sortKey="read_count" initialDirection="desc" sortState={messagesSort.sortState} onToggle={messagesSort.toggleSort} />
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {applyTableSort(
                  messages,
                  messagesSort.sortState,
                  {
                    title: (a, b) => comparePersianText(a.title, b.title),
                    sender_name: (a, b) => comparePersianText(a.sender_name, b.sender_name),
                    recipients: (a, b) => compareNumeric(a.recipients.length, b.recipients.length),
                    scheduled_at: (a, b) => compareDate(a.scheduled_at_iso || a.created_at, b.scheduled_at_iso || b.created_at),
                    status: (a, b) => compareNumeric(a.is_due ? 1 : 0, b.is_due ? 1 : 0),
                    read_count: (a, b) => compareNumeric(a.acknowledged_by.length, b.acknowledged_by.length),
                  },
                  (a, b) => compareDate(b.scheduled_at_iso || b.created_at, a.scheduled_at_iso || a.created_at)
                ).map((msg) => (
                  <tr key={msg.id}>
                    <td style={{ maxWidth: 320, whiteSpace: "normal" }}>
                      <strong style={{ display: "block", color: "#0f172a", marginBottom: 4 }}>
                        {msg.title}
                      </strong>
                      <small className="muted" style={{ display: "block", lineHeight: 1.7 }}>
                        {msg.body}
                      </small>
                    </td>
                    <td>
                      <b>{msg.sender_name}</b>
                      <small className="muted" style={{ display: "block" }}>
                        {msg.sender_role_label}
                      </small>
                    </td>
                    <td style={{ maxWidth: 220, whiteSpace: "normal" }}>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {msg.recipients.map((r) => (
                          <span
                            key={r.id}
                            className="status blue"
                            style={{ marginBottom: 2 }}
                          >
                            {r.name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div>
                        <b>
                          {msg.display_weekday ? `${msg.display_weekday} ` : ""}
                          {msg.display_date_jalali}
                        </b>
                        <small
                          className="muted"
                          dir="ltr"
                          style={{ display: "block", marginTop: 2 }}
                        >
                          ساعت {msg.display_time}
                        </small>
                      </div>
                    </td>
                    <td>
                      <span className={`status ${msg.is_due ? "green" : "amber"}`}>
                        <i></i>
                        {msg.is_due ? "فعال در داشبورد" : "در انتظار زمان نمایش"}
                      </span>
                    </td>
                    <td style={{ maxWidth: 230, whiteSpace: "normal" }}>
                      {msg.acknowledged_by.length === 0 ? (
                        <span className="status amber">در انتظار مشاهده</span>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                          <span className="status green">
                            مشاهده‌شده ({msg.acknowledged_by.length.toLocaleString("fa-IR")} از{" "}
                            {msg.recipient_ids.length.toLocaleString("fa-IR")})
                          </span>
                          <small className="muted">
                            {msg.acknowledged_by.map((a) => a.user_name).join("، ")}
                          </small>
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn secondary btn-sm"
                          onClick={() => onPreviewPopup(msg)}
                        >
                          👁 پیش‌نمایش پنجره شناور
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            className="btn secondary btn-sm"
                            style={{ color: "#dc2626", borderColor: "#fecaca" }}
                            onClick={() => void onDeleteMessage(msg.id)}
                          >
                            حذف
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function calculateMonthlyInstallmentExact(
  principalAmount: number,
  termMonths: number,
  annualRatePct: number
): {
  monthlyInstallment: number;
  monthlyPrincipalAvg: number;
  monthlyInterestAvg: number;
  totalRepayment: number;
  totalInterest: number;
} {
  if (principalAmount <= 0 || termMonths <= 0) {
    return {
      monthlyInstallment: 0,
      monthlyPrincipalAvg: 0,
      monthlyInterestAvg: 0,
      totalRepayment: 0,
      totalInterest: 0,
    };
  }
  const monthlyRate = annualRatePct / 100 / 12;
  let monthlyInstallment = 0;
  if (monthlyRate === 0) {
    monthlyInstallment = Math.round(principalAmount / termMonths);
  } else {
    const factor = Math.pow(1 + monthlyRate, termMonths);
    monthlyInstallment = Math.round((principalAmount * (monthlyRate * factor)) / (factor - 1));
  }
  const totalRepayment = monthlyInstallment * termMonths;
  const totalInterest = Math.max(0, totalRepayment - principalAmount);
  const monthlyPrincipalAvg = Math.round(principalAmount / termMonths);
  const monthlyInterestAvg = Math.max(0, monthlyInstallment - monthlyPrincipalAvg);
  return {
    monthlyInstallment,
    monthlyPrincipalAvg,
    monthlyInterestAvg,
    totalRepayment,
    totalInterest,
  };
}

export interface UserCalculatorPreferences {
  defaultAmount: string;
  defaultAnnualRatePct: string;
  defaultTermMonths: string;
  frequentTerms: number[];
  frequentRates: number[];
}

export const DEFAULT_USER_CALCULATOR_PREFS: UserCalculatorPreferences = {
  defaultAmount: "300000000",
  defaultAnnualRatePct: "23",
  defaultTermMonths: "10",
  frequentTerms: [10, 12, 18, 24, 36, 48, 60],
  frequentRates: [4, 18, 23],
};

function getCalcPrefsStorageKey(username?: string | null): string {
  return username
    ? `omid_user_calc_prefs_${username}`
    : "omid_user_calc_prefs_default";
}

export function getStoredCalculatorPreferences(
  username?: string | null
): UserCalculatorPreferences {
  try {
    const specificKey = getCalcPrefsStorageKey(username);
    const raw =
      localStorage.getItem(specificKey) ||
      localStorage.getItem("omid_user_calc_prefs_default");
    if (raw) {
      const parsed = JSON.parse(raw);
      const terms = Array.isArray(parsed.frequentTerms)
        ? parsed.frequentTerms
            .map((n: any) => Number(n))
            .filter((n: number) => Number.isFinite(n) && n >= 1 && n <= 360)
        : DEFAULT_USER_CALCULATOR_PREFS.frequentTerms;
      const rates = Array.isArray(parsed.frequentRates)
        ? parsed.frequentRates
            .map((n: any) => Number(n))
            .filter((n: number) => Number.isFinite(n) && n >= 0 && n <= 100)
        : DEFAULT_USER_CALCULATOR_PREFS.frequentRates;
      return {
        defaultAmount: String(
          parsed.defaultAmount ?? DEFAULT_USER_CALCULATOR_PREFS.defaultAmount
        ),
        defaultAnnualRatePct: String(
          parsed.defaultAnnualRatePct ??
            DEFAULT_USER_CALCULATOR_PREFS.defaultAnnualRatePct
        ),
        defaultTermMonths: String(
          parsed.defaultTermMonths ??
            DEFAULT_USER_CALCULATOR_PREFS.defaultTermMonths
        ),
        frequentTerms:
          terms.length > 0 ? terms : DEFAULT_USER_CALCULATOR_PREFS.frequentTerms,
        frequentRates:
          rates.length > 0 ? rates : DEFAULT_USER_CALCULATOR_PREFS.frequentRates,
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_USER_CALCULATOR_PREFS;
}

export function setStoredCalculatorPreferences(
  prefs: UserCalculatorPreferences,
  username?: string | null
): void {
  try {
    const serialized = JSON.stringify(prefs);
    localStorage.setItem("omid_user_calc_prefs_default", serialized);
    if (username) {
      localStorage.setItem(getCalcPrefsStorageKey(username), serialized);
    }
    window.dispatchEvent(new Event("omid-calc-prefs-changed"));
  } catch {
    // ignore storage errors
  }
}

export interface AmortizationScheduleRow {
  installmentNumber: number;
  dueDateJalali: string;
  paymentAmount: number;
  principalShare: number;
  interestShare: number;
  remainingBalance: number;
  cumulativePrincipal: number;
  cumulativeInterest: number;
}

function getTodayJalaliYmd(): string {
  try {
    const formatted = new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    return toEnglishDigitsLocal(formatted);
  } catch {
    return "1405/08/15";
  }
}

function parseJalaliYmdForSchedule(jalaliStr: string): {
  jy: number;
  jm: number;
  jd: number;
} {
  const clean = toEnglishDigitsLocal(jalaliStr || "").trim();
  const m = clean.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (m) {
    return {
      jy: Math.max(1300, Math.min(1500, Number(m[1]) || 1405)),
      jm: Math.max(1, Math.min(12, Number(m[2]) || 8)),
      jd: Math.max(1, Math.min(31, Number(m[3]) || 1)),
    };
  }
  const todayStr = toEnglishDigitsLocal(getTodayJalaliYmd());
  const tm = todayStr.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (tm) {
    return {
      jy: Number(tm[1]) || 1405,
      jm: Number(tm[2]) || 8,
      jd: Number(tm[3]) || 15,
    };
  }
  return { jy: 1405, jm: 8, jd: 15 };
}

function formatJalaliMonthOffset(
  base: { jy: number; jm: number; jd: number },
  monthOffset: number
): string {
  const totalMonths = base.jy * 12 + (base.jm - 1) + monthOffset;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const maxDayInMonth = targetMonth <= 6 ? 31 : targetMonth <= 11 ? 30 : 29;
  const targetDay = Math.min(base.jd, maxDayInMonth);
  const yStr = String(targetYear);
  const mStr = String(targetMonth).padStart(2, "0");
  const dStr = String(targetDay).padStart(2, "0");
  return `${yStr}/${mStr}/${dStr}`.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

export function generateAmortizationSchedule(
  principalAmount: number,
  termMonths: number,
  annualRatePct: number,
  startDateJalali?: string
): AmortizationScheduleRow[] {
  if (principalAmount <= 0 || termMonths <= 0) return [];
  const safeMonths = Math.max(1, Math.min(360, Math.round(termMonths)));
  const monthlyRate = Math.max(0, annualRatePct) / 100 / 12;
  const exactCalc = calculateMonthlyInstallmentExact(
    principalAmount,
    safeMonths,
    annualRatePct
  );
  const fixedInstallment = exactCalc.monthlyInstallment;
  const baseDate = parseJalaliYmdForSchedule(
    startDateJalali || getTodayJalaliYmd()
  );

  const rows: AmortizationScheduleRow[] = [];
  let remaining = Math.round(principalAmount);
  let cumPrincipal = 0;
  let cumInterest = 0;

  for (let i = 1; i <= safeMonths; i++) {
    const isLast = i === safeMonths;
    const interestForMonth =
      monthlyRate === 0 ? 0 : Math.round(remaining * monthlyRate);
    let principalForMonth = isLast
      ? remaining
      : Math.max(0, fixedInstallment - interestForMonth);
    if (principalForMonth > remaining) {
      principalForMonth = remaining;
    }
    const paymentForMonth = principalForMonth + interestForMonth;
    remaining = Math.max(0, remaining - principalForMonth);
    cumPrincipal += principalForMonth;
    cumInterest += interestForMonth;

    rows.push({
      installmentNumber: i,
      dueDateJalali: formatJalaliMonthOffset(baseDate, i),
      paymentAmount: paymentForMonth,
      principalShare: principalForMonth,
      interestShare: interestForMonth,
      remainingBalance: remaining,
      cumulativePrincipal: cumPrincipal,
      cumulativeInterest: cumInterest,
    });
  }

  return rows;
}

export function AmortizationScheduleModal({
  principalAmount,
  termMonths,
  annualRatePct,
  onClose,
  onTransferToApplication,
}: {
  principalAmount: number;
  termMonths: number;
  annualRatePct: number;
  onClose: () => void;
  onTransferToApplication?: () => void;
}) {
  const [startDateJalali, setStartDateJalali] = useState<string>(() =>
    getTodayJalaliYmd()
  );
  const [searchMonth, setSearchMonth] = useState<string>("");

  const calc = useMemo(
    () =>
      calculateMonthlyInstallmentExact(
        principalAmount,
        termMonths,
        annualRatePct
      ),
    [principalAmount, termMonths, annualRatePct]
  );

  const scheduleRows = useMemo(
    () =>
      generateAmortizationSchedule(
        principalAmount,
        termMonths,
        annualRatePct,
        startDateJalali
      ),
    [principalAmount, termMonths, annualRatePct, startDateJalali]
  );

  const filteredRows = useMemo(() => {
    const q = toEnglishDigitsLocal(searchMonth).trim();
    if (!q) return scheduleRows;
    return scheduleRows.filter(
      (r) =>
        String(r.installmentNumber) === q ||
        toEnglishDigitsLocal(r.dueDateJalali).includes(q)
    );
  }, [scheduleRows, searchMonth]);

  const totalPaymentSum = useMemo(
    () => scheduleRows.reduce((acc, r) => acc + r.paymentAmount, 0),
    [scheduleRows]
  );
  const totalPrincipalSum = useMemo(
    () => scheduleRows.reduce((acc, r) => acc + r.principalShare, 0),
    [scheduleRows]
  );
  const totalInterestSum = useMemo(
    () => scheduleRows.reduce((acc, r) => acc + r.interestShare, 0),
    [scheduleRows]
  );

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="جدول زمان‌بندی بازپرداخت اقساط (Amortization Schedule)"
      onClick={onClose}
    >
      <div
        className="modal-card"
        style={{
          maxWidth: 1020,
          width: "96%",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          padding: 0,
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: "18px 24px",
            background: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: "#ffffff" }}>
              📅 جدول کامل زمان‌بندی بازپرداخت اقساط (Amortization Schedule)
            </h3>
            <p
              style={{
                margin: "4px 0 0",
                fontSize: 12,
                color: "rgba(255,255,255,0.88)",
              }}
            >
              تفکیک دقیق سهم اصل، سهم سود و مانده تسهیلات از قسط اول تا قسط{" "}
              {termMonths.toLocaleString("fa-IR")} بر اساس فرمول بانکی
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn secondary btn-sm"
              style={{
                background: "rgba(255,255,255,0.16)",
                color: "#ffffff",
                borderColor: "rgba(255,255,255,0.35)",
              }}
              onClick={() => window.print()}
            >
              🖨 چاپ جدول بازپرداخت
            </button>
            {onTransferToApplication && (
              <button
                type="button"
                className="btn primary btn-sm"
                style={{
                  background: "#10b981",
                  borderColor: "#059669",
                  color: "#ffffff",
                }}
                onClick={() => {
                  onClose();
                  onTransferToApplication();
                }}
              >
                ＋ انتقال به فرم ثبت پرونده
              </button>
            )}
            <button
              type="button"
              className="btn secondary btn-sm"
              style={{
                background: "#ffffff",
                color: "#0f172a",
              }}
              onClick={onClose}
            >
              ✕ بستن
            </button>
          </div>
        </div>

        {/* Summary Bar & Controls */}
        <div
          style={{
            padding: "16px 24px",
            background: "#f8fafc",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))",
              gap: 10,
              marginBottom: 12,
            }}
          >
            <div
              style={{
                background: "#ffffff",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
              }}
            >
              <small className="muted" style={{ display: "block", fontSize: 13.5 }}>
                مبلغ اصل تسهیلات
              </small>
              <strong
                style={{
                  fontSize: 15.5,
                  color: "#0f172a",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {principalAmount.toLocaleString("fa-IR")} تومان
              </strong>
            </div>
            <div
              style={{
                background: "#ffffff",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
              }}
            >
              <small className="muted" style={{ display: "block", fontSize: 13.5 }}>
                نرخ سود و تعداد اقساط
              </small>
              <strong
                style={{
                  fontSize: 15.5,
                  color: "#1e40af",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {"\u200E%\u200E"}
                {annualRatePct.toLocaleString("fa-IR")} سالانه ·{" "}
                {termMonths.toLocaleString("fa-IR")} ماه
              </strong>
            </div>
            <div
              style={{
                background: "#eff6ff",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1.5px solid #3b82f6",
              }}
            >
              <small
                style={{
                  display: "block",
                  fontSize: 13.5,
                  color: "#1d4ed8",
                  fontWeight: 700,
                }}
              >
                مبلغ قسط ثابت ماهانه
              </small>
              <strong
                style={{
                  fontSize: 16.5,
                  color: "#1d4ed8",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {calc.monthlyInstallment.toLocaleString("fa-IR")} تومان
              </strong>
            </div>
            <div
              style={{
                background: "#ffffff",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
              }}
            >
              <small className="muted" style={{ display: "block", fontSize: 13.5 }}>
                جمع کل سود دوره
              </small>
              <strong
                style={{
                  fontSize: 15.5,
                  color: "#d97706",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {totalInterestSum.toLocaleString("fa-IR")} تومان
              </strong>
            </div>
            <div
              style={{
                background: "#ffffff",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
              }}
            >
              <small className="muted" style={{ display: "block", fontSize: 13.5 }}>
                جمع کل بازپرداخت
              </small>
              <strong
                style={{
                  fontSize: 15.5,
                  color: "#15803d",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {totalPaymentSum.toLocaleString("fa-IR")} تومان
              </strong>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <label style={{ fontSize: 14, fontWeight: 700, color: "#334155" }}>
                تاریخ پایه اعطای تسهیلات:
              </label>
              <input
                type="text"
                dir="ltr"
                className="field"
                style={{ width: 150, padding: "6px 10px", fontSize: 14.5 }}
                placeholder="1405/08/15"
                value={startDateJalali}
                onChange={(e) => setStartDateJalali(e.target.value)}
              />
              <small className="muted">
                (اولین قسط یک ماه پس از تاریخ پایه سررسید می‌شود)
              </small>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="text"
                className="field"
                style={{ width: 220, padding: "6px 10px", fontSize: 14 }}
                placeholder="جستجوی شماره قسط یا تاریخ سررسید..."
                value={searchMonth}
                onChange={(e) => setSearchMonth(e.target.value)}
              />
              {searchMonth && (
                <button
                  type="button"
                  className="btn secondary btn-sm"
                  onClick={() => setSearchMonth("")}
                >
                  نمایش همه ({scheduleRows.length.toLocaleString("fa-IR")})
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Schedule Table */}
        <div
          style={{
            padding: "16px 24px",
            overflowY: "auto",
            flex: 1,
          }}
        >
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>شماره قسط</th>
                  <th>تاریخ سررسید</th>
                  <th>مبلغ قسط ماهانه</th>
                  <th>سهم اصل وام در قسط</th>
                  <th>سهم سود در قسط</th>
                  <th>درصد اصل / سود</th>
                  <th>مانده اصل تسهیلات پس از قسط</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => {
                  const rowPrincipalPct =
                    row.paymentAmount > 0
                      ? Math.round((row.principalShare / row.paymentAmount) * 100)
                      : 100;
                  const rowInterestPct = Math.max(0, 100 - rowPrincipalPct);
                  return (
                    <tr key={row.installmentNumber}>
                      <td>
                        <span className="status blue">
                          قسط {row.installmentNumber.toLocaleString("fa-IR")}
                        </span>
                      </td>
                      <td>
                        <b
                          dir="ltr"
                          style={{ fontVariantNumeric: "tabular-nums" }}
                        >
                          {row.dueDateJalali}
                        </b>
                      </td>
                      <td>
                        <strong
                          style={{
                            color: "#1e40af",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {row.paymentAmount.toLocaleString("fa-IR")} تومان
                        </strong>
                      </td>
                      <td>
                        <span
                          style={{
                            color: "#0f766e",
                            fontWeight: 700,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {row.principalShare.toLocaleString("fa-IR")} تومان
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            color: "#b45309",
                            fontWeight: 700,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {row.interestShare.toLocaleString("fa-IR")} تومان
                        </span>
                      </td>
                      <td style={{ minWidth: 130 }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 10,
                            marginBottom: 3,
                            color: "#475569",
                          }}
                        >
                          <span>اصل: {"\u200E%\u200E"}{rowPrincipalPct.toLocaleString("fa-IR")}</span>
                          <span>سود: {"\u200E%\u200E"}{rowInterestPct.toLocaleString("fa-IR")}</span>
                        </div>
                        <div
                          style={{
                            height: 6,
                            borderRadius: 999,
                            background: "#e2e8f0",
                            overflow: "hidden",
                            display: "flex",
                          }}
                        >
                          <div
                            style={{
                              width: `${rowPrincipalPct}%`,
                              background: "#0d9488",
                            }}
                          />
                          <div
                            style={{
                              width: `${rowInterestPct}%`,
                              background: "#f59e0b",
                            }}
                          />
                        </div>
                      </td>
                      <td>
                        <b
                          style={{
                            color:
                              row.remainingBalance === 0 ? "#15803d" : "#0f172a",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {row.remainingBalance === 0
                            ? "۰ تومان (تسویه کامل)"
                            : `${row.remainingBalance.toLocaleString("fa-IR")} تومان`}
                        </b>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr
                  style={{
                    background: "#eff6ff",
                    fontWeight: 800,
                    borderTop: "2px solid #93c5fd",
                  }}
                >
                  <td colSpan={2}>
                    <strong>
                      جمع کل دوره ({scheduleRows.length.toLocaleString("fa-IR")} قسط)
                    </strong>
                  </td>
                  <td style={{ fontVariantNumeric: "tabular-nums", color: "#1e40af" }}>
                    {totalPaymentSum.toLocaleString("fa-IR")} تومان
                  </td>
                  <td style={{ fontVariantNumeric: "tabular-nums", color: "#0f766e" }}>
                    {totalPrincipalSum.toLocaleString("fa-IR")} تومان
                  </td>
                  <td style={{ fontVariantNumeric: "tabular-nums", color: "#b45309" }}>
                    {totalInterestSum.toLocaleString("fa-IR")} تومان
                  </td>
                  <td colSpan={2}>
                    <span className="status green">مانده نهایی: ۰ تومان</span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function UserCalculatorPreferencesCard({
  username,
}: {
  username?: string | null;
}) {
  const [prefs, setPrefs] = useState<UserCalculatorPreferences>(() =>
    getStoredCalculatorPreferences(username)
  );
  const [newTermInput, setNewTermInput] = useState<string>("");
  const [newRateInput, setNewRateInput] = useState<string>("");
  const [savedNotice, setSavedNotice] = useState<string>("");

  useEffect(() => {
    setPrefs(getStoredCalculatorPreferences(username));
  }, [username]);

  function handleSave(nextPrefs: UserCalculatorPreferences, message?: string) {
    setPrefs(nextPrefs);
    setStoredCalculatorPreferences(nextPrefs, username);
    setSavedNotice(
      message ||
        "تنظیمات پیش‌فرض محاسبه‌گر اقساط ذخیره شد و به صورت خودکار در بخش ابزارک اعمال گردید."
    );
    setTimeout(() => setSavedNotice(""), 4500);
  }

  function handleAddFrequentTerm() {
    const num = Math.round(Number(toEnglishDigitsLocal(newTermInput)));
    if (!Number.isFinite(num) || num < 1 || num > 360) return;
    if (prefs.frequentTerms.includes(num)) {
      setNewTermInput("");
      return;
    }
    const updatedTerms = [...prefs.frequentTerms, num].sort((a, b) => a - b);
    const next = { ...prefs, frequentTerms: updatedTerms };
    setNewTermInput("");
    handleSave(next, `دوره ${num.toLocaleString("fa-IR")} ماه به تعداد اقساط پرکاربرد اضافه شد.`);
  }

  function handleRemoveFrequentTerm(termToRemove: number) {
    if (prefs.frequentTerms.length <= 1) return;
    const updatedTerms = prefs.frequentTerms.filter((t) => t !== termToRemove);
    handleSave(
      { ...prefs, frequentTerms: updatedTerms },
      `دوره ${termToRemove.toLocaleString("fa-IR")} ماه از فهرست پرکاربرد حذف شد.`
    );
  }

  function handleAddFrequentRate() {
    const num = Number(toEnglishDigitsLocal(newRateInput));
    if (!Number.isFinite(num) || num < 0 || num > 100) return;
    if (prefs.frequentRates.includes(num)) {
      setNewRateInput("");
      return;
    }
    const updatedRates = [...prefs.frequentRates, num].sort((a, b) => a - b);
    const next = { ...prefs, frequentRates: updatedRates };
    setNewRateInput("");
    handleSave(next, `نرخ سود ‎٪‎${num.toLocaleString("fa-IR")} به نرخ‌های پرکاربرد اضافه شد.`);
  }

  function handleRemoveFrequentRate(rateToRemove: number) {
    if (prefs.frequentRates.length <= 1) return;
    const updatedRates = prefs.frequentRates.filter((r) => r !== rateToRemove);
    handleSave({ ...prefs, frequentRates: updatedRates });
  }

  return (
    <div
      className="profile-risk-notif-card"
      style={{ marginTop: 18 }}
      role="region"
      aria-label="تنظیمات پیش‌فرض محاسبه‌گر اقساط"
    >
      <div className="profile-risk-notif-head">
        <div>
          <h4>🧮 تنظیمات پیش‌فرض «محاسبه‌گر تسهیلات»</h4>
          <p className="muted">
            نرخ سود سالانه پیش‌فرض، تعداد اقساط پیش‌فرض و دکمه‌های تعداد اقساط پرکاربرد خود را تنظیم کنید تا در محاسبه‌گر تسهیلات و هنگام ثبت پرونده به صورت خودکار بارگذاری شوند.
          </p>
        </div>
        <button
          type="button"
          className="btn secondary btn-sm"
          onClick={() =>
            handleSave(
              DEFAULT_USER_CALCULATOR_PREFS,
              "تنظیمات محاسبه‌گر به مقادیر استاندارد پیش‌فرض بازنشانی شد."
            )
          }
        >
          بازنشانی به استاندارد بانکی
        </button>
      </div>

      {savedNotice && (
        <p
          role="status"
          className="note"
          style={{
            marginBottom: 14,
            background: "#ecfdf5",
            borderColor: "#6ee7b7",
            color: "#065f46",
          }}
        >
          ✓ {savedNotice}
        </p>
      )}

      <div className="form-grid" style={{ marginBottom: 16 }}>
        <div className="form-row">
          <label>نرخ سود سالانه پیش‌فرض (٪)</label>
          <input
            type="text"
            inputMode="decimal"
            dir="ltr"
            className="field"
            value={formatPersianDecimalInput(prefs.defaultAnnualRatePct)}
            onChange={(e) =>
              setPrefs((prev) => ({
                ...prev,
                defaultAnnualRatePct: normalizeDecimalInput(e.target.value),
              }))
            }
          />
          <small className="muted">
            این نرخ به صورت خودکار در فیلد نرخ سود محاسبه‌گر تسهیلات قرار می‌گیرد.
          </small>
        </div>

        <div className="form-row">
          <label>تعداد اقساط پیش‌فرض (ماه)</label>
          <input
            type="text"
            inputMode="numeric"
            dir="ltr"
            className="field"
            value={toPersianDigits(prefs.defaultTermMonths)}
            onChange={(e) =>
              setPrefs((prev) => ({
                ...prev,
                defaultTermMonths: stripNumericCommas(e.target.value),
              }))
            }
          />
          <small className="muted">
            تعداد ماه پیش‌فرض هنگام باز شدن محاسبه‌گر تسهیلات.
          </small>
        </div>

        <div className="form-row">
          <label>مبلغ تسهیلات پیش‌فرض (تومان)</label>
          <input
            type="text"
            inputMode="numeric"
            dir="ltr"
            className="field"
            value={formatNumericInputWithCommas(prefs.defaultAmount)}
            onChange={(e) =>
              setPrefs((prev) => ({
                ...prev,
                defaultAmount: stripNumericCommas(e.target.value),
              }))
            }
          />
          <small className="muted">
            مبلغ اولیه پیشنهادی در محاسبه‌گر تسهیلات ({(Number(prefs.defaultAmount) || 0).toLocaleString("fa-IR")} تومان).
          </small>
        </div>
      </div>

      {/* Frequent Terms Configuration */}
      <div
        style={{
          padding: 14,
          borderRadius: 10,
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          marginBottom: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 10,
          }}
        >
          <div>
            <strong style={{ fontSize: 13, color: "#0f172a" }}>
              دکمه‌های تعداد اقساط پرکاربرد (ماه)
            </strong>
            <small className="muted" style={{ display: "block" }}>
              این دوره‌ها به عنوان دکمه‌های انتخاب سریع در محاسبه‌گر تسهیلات نمایش داده می‌شوند.
            </small>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              className="field"
              style={{ width: 110, padding: "5px 10px" }}
              placeholder="مثلاً ۳۰"
              value={toPersianDigits(newTermInput)}
              onChange={(e) => setNewTermInput(stripNumericCommas(e.target.value))}
            />
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={handleAddFrequentTerm}
            >
              ＋ افزودن تعداد اقساط
            </button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {prefs.frequentTerms.map((term) => (
            <span
              key={term}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 10px",
                borderRadius: 8,
                background:
                  String(term) === prefs.defaultTermMonths
                    ? "#dbeafe"
                    : "#ffffff",
                border:
                  String(term) === prefs.defaultTermMonths
                    ? "1.5px solid #3b82f6"
                    : "1px solid #cbd5e1",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <button
                type="button"
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  fontWeight: 700,
                  color: "#1e3a8a",
                  padding: 0,
                }}
                title="تنظیم به عنوان تعداد اقساط پیش‌فرض"
                onClick={() =>
                  setPrefs((prev) => ({
                    ...prev,
                    defaultTermMonths: String(term),
                  }))
                }
              >
                {term.toLocaleString("fa-IR")} ماه
                {String(term) === prefs.defaultTermMonths ? " (پیش‌فرض)" : ""}
              </button>
              {prefs.frequentTerms.length > 1 && (
                <button
                  type="button"
                  aria-label={`حذف دوره ${term} ماه`}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#dc2626",
                    cursor: "pointer",
                    fontWeight: 800,
                    padding: "0 2px",
                  }}
                  onClick={() => handleRemoveFrequentTerm(term)}
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Frequent Interest Rates Configuration */}
      <div
        style={{
          padding: 14,
          borderRadius: 10,
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          marginBottom: 14,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 10,
          }}
        >
          <div>
            <strong style={{ fontSize: 13, color: "#0f172a" }}>
              دکمه‌های نرخ سود پرکاربرد (٪)
            </strong>
            <small className="muted" style={{ display: "block" }}>
              نرخ‌های سود پرکاربرد برای انتخاب تک‌کلیکی در محاسبه‌گر اقساط.
            </small>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              type="text"
              inputMode="decimal"
              dir="ltr"
              className="field"
              style={{ width: 110, padding: "5px 10px" }}
              placeholder="مثلاً ۲۰"
              value={formatPersianDecimalInput(newRateInput)}
              onChange={(e) => setNewRateInput(normalizeDecimalInput(e.target.value))}
            />
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={handleAddFrequentRate}
            >
              ＋ افزودن نرخ سود
            </button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {prefs.frequentRates.map((rate) => (
            <span
              key={rate}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 10px",
                borderRadius: 8,
                background:
                  String(rate) === prefs.defaultAnnualRatePct
                    ? "#dbeafe"
                    : "#ffffff",
                border:
                  String(rate) === prefs.defaultAnnualRatePct
                    ? "1.5px solid #3b82f6"
                    : "1px solid #cbd5e1",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <button
                type="button"
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  fontWeight: 700,
                  color: "#1e3a8a",
                  padding: 0,
                }}
                title="تنظیم به عنوان نرخ سود پیش‌فرض"
                onClick={() =>
                  setPrefs((prev) => ({
                    ...prev,
                    defaultAnnualRatePct: String(rate),
                  }))
                }
              >
                {"\u200E%\u200E"}
                {rate.toLocaleString("fa-IR")}
                {String(rate) === prefs.defaultAnnualRatePct ? " (پیش‌فرض)" : ""}
              </button>
              {prefs.frequentRates.length > 1 && (
                <button
                  type="button"
                  aria-label={`حذف نرخ ${rate} درصد`}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#dc2626",
                    cursor: "pointer",
                    fontWeight: 800,
                    padding: "0 2px",
                  }}
                  onClick={() => handleRemoveFrequentRate(rate)}
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-start", gap: 8 }}>
        <button
          type="button"
          className="btn primary"
          onClick={() => handleSave(prefs)}
        >
          ذخیره تنظیمات پیش‌فرض محاسبه‌گر
        </button>
      </div>
    </div>
  );
}

export function LoanInstallmentPreviewBox({
  amountStr,
  termMonthsStr,
  annualRatePctStr,
  onAnnualRateChange,
}: {
  amountStr: string;
  termMonthsStr: string;
  annualRatePctStr: string;
  onAnnualRateChange: (val: string) => void;
}) {
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [calcPrefs, setCalcPrefs] = useState<UserCalculatorPreferences>(() =>
    getStoredCalculatorPreferences()
  );

  useEffect(() => {
    const sync = () => setCalcPrefs(getStoredCalculatorPreferences());
    window.addEventListener("omid-calc-prefs-changed", sync);
    return () => window.removeEventListener("omid-calc-prefs-changed", sync);
  }, []);

  const cleanAmount = Number(toEnglishDigitsLocal(amountStr).replace(/[^\d.]/g, "")) || 0;
  const cleanMonths = Math.max(1, Math.min(360, Number(toEnglishDigitsLocal(termMonthsStr)) || 12));
  const cleanAnnualRate = Math.max(
    0,
    Math.min(100, Number(toEnglishDigitsLocal(annualRatePctStr)) || 0)
  );

  const calc = useMemo(
    () => calculateMonthlyInstallmentExact(cleanAmount, cleanMonths, cleanAnnualRate),
    [cleanAmount, cleanMonths, cleanAnnualRate]
  );

  return (
    <div className="installment-calc-box" role="region" aria-label="محاسبه خودکار اقساط ماهانه">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <strong style={{ color: "#1e3a8a", display: "block" }}>
            🧮 محاسبه آنی و دقیق اقساط ماهانه (به محض ورود مبلغ، مدت و نرخ بهره)
          </strong>
          <small className="muted">
            مبلغ دقیق هر قسط ماهانه، سهم اصل و سود، و جمع کل بازپرداخت به صورت لحظه‌ای محاسبه می‌شود.
          </small>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontWeight: 700, color: "#334155", fontSize: 13 }}>نرخ‌های پرکاربرد:</span>
          {calcPrefs.frequentRates.map((r) => (
            <button
              key={r}
              type="button"
              className="btn secondary btn-sm"
              onClick={() => onAnnualRateChange(String(r))}
            >
              {"\u200E%\u200E"}
              {r.toLocaleString("fa-IR")}
            </button>
          ))}
          {cleanAmount > 0 && (
            <button
              type="button"
              className="btn primary btn-sm"
              onClick={() => setShowScheduleModal(true)}
            >
              📅 جدول زمان‌بندی بازپرداخت (ماه به ماه)
            </button>
          )}
        </div>
      </div>

      <div className="installment-calc-grid">
        <div
          style={{
            background: "#ffffff",
            padding: "12px 14px",
            borderRadius: 10,
            border: "1.5px solid #3b82f6",
            boxShadow: "0 4px 12px -4px rgba(59, 130, 246, 0.18)",
          }}
        >
          <small style={{ color: "#1e40af", fontWeight: 700, display: "block", marginBottom: 4 }}>
            مبلغ دقیق هر قسط ماهانه
          </small>
          <strong style={{ color: "#1d4ed8", fontSize: 18, display: "block" }}>
            {cleanAmount > 0
              ? `${calc.monthlyInstallment.toLocaleString("fa-IR")} تومان`
              : "مبلغ درخواستی را وارد کنید"}
          </strong>
          {cleanAmount > 0 && (
            <small className="muted" style={{ display: "block", marginTop: 4 }}>
              معادل {(calc.monthlyInstallment * 10).toLocaleString("fa-IR")} ریال در ماه
            </small>
          )}
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "12px 14px",
            borderRadius: 10,
            border: "1px solid #cbd5e1",
          }}
        >
          <small style={{ color: "#64748b", display: "block", marginBottom: 4 }}>
            تفکیک میانگین هر قسط ({cleanMonths.toLocaleString("fa-IR")} ماه)
          </small>
          <strong style={{ color: "#0f172a", fontSize: 15, display: "block" }}>
            {cleanAmount > 0
              ? `اصل: ${calc.monthlyPrincipalAvg.toLocaleString("fa-IR")} تومان`
              : `${cleanMonths.toLocaleString("fa-IR")} قسط ماهانه`}
          </strong>
          {cleanAmount > 0 && (
            <small className="muted" style={{ display: "block", marginTop: 4 }}>
              سود ماهانه: {calc.monthlyInterestAvg.toLocaleString("fa-IR")} تومان
            </small>
          )}
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "12px 14px",
            borderRadius: 10,
            border: "1px solid #cbd5e1",
          }}
        >
          <small style={{ color: "#64748b", display: "block", marginBottom: 4 }}>
            کل سود و بهره دوره (‎٪{cleanAnnualRate.toLocaleString("fa-IR")})
          </small>
          <strong style={{ color: "#b45309", fontSize: 16, display: "block" }}>
            {cleanAmount > 0 ? `${calc.totalInterest.toLocaleString("fa-IR")} تومان` : "—"}
          </strong>
          {cleanAmount > 0 && (
            <small className="muted" style={{ display: "block", marginTop: 4 }}>
              نرخ ماهانه: ‎٪{(Math.round((cleanAnnualRate / 12) * 100) / 100).toLocaleString("fa-IR")}
            </small>
          )}
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "12px 14px",
            borderRadius: 10,
            border: "1px solid #cbd5e1",
          }}
        >
          <small style={{ color: "#64748b", display: "block", marginBottom: 4 }}>
            جمع کل بازپرداخت نهایی (اصل + سود)
          </small>
          <strong style={{ color: "#047857", fontSize: 16, display: "block" }}>
            {cleanAmount > 0 ? `${calc.totalRepayment.toLocaleString("fa-IR")} تومان` : "—"}
          </strong>
          {cleanAmount > 0 && (
            <small className="muted" style={{ display: "block", marginTop: 4 }}>
              اصل وام: {cleanAmount.toLocaleString("fa-IR")} تومان
            </small>
          )}
        </div>
      </div>

      {showScheduleModal && cleanAmount > 0 && (
        <AmortizationScheduleModal
          principalAmount={cleanAmount}
          termMonths={cleanMonths}
          annualRatePct={cleanAnnualRate}
          onClose={() => setShowScheduleModal(false)}
        />
      )}
    </div>
  );
}

export interface CustomerSearchSummaryCustomer {
  id: string;
  customer_number: string;
  customer_type: string;
  first_name: string;
  last_name: string;
  organization_name: string;
  phone_number: string;
  national_id?: string;
  birth_date?: string | null;
  father_name?: string;
  issue_place?: string;
  shahkar_verified?: boolean;
  sana_verified?: boolean;
  occupation?: string;
  postal_code?: string;
  addresses?: { id?: string; title?: string; label?: string; value: string }[];
  phones?: { id?: string; title: string; number: string }[];
  bank_accounts?: { id: string; bank_name: string; account_number: string; iban?: string }[];
  service_restriction?: {
    is_blocked: boolean;
    public_message?: string | null;
    confidential_reason?: string | null;
  };
}

export interface CustomerSearchSummaryApp {
  uuid: string;
  id: string; // contract number e.g. 140508122
  customerId: string;
  customer: string;
  product?: string;
  type?: string;
  amount: string;
  rawAmount: number;
  termMonths?: number | null;
  interestRatePct?: number;
  status: string;
  statusKey: string;
  tone?: string;
  purpose?: string;
  date: string;
  owner?: string;
}

export interface CustomerSearchSummaryReceipt {
  id: string;
  receipt_number: string;
  customer: string;
  service_code: string;
  service_name: string;
  total: string;
  paid: string;
  amount_due: string;
  payment_method: string;
  performed_by_name?: string;
  created_by_username: string;
  note: string;
  created_at: string;
}

export function CustomerSearchComprehensiveResults<
  TCustomer extends CustomerSearchSummaryCustomer,
  TApp extends CustomerSearchSummaryApp
>({
  customers,
  applications,
  serviceReceipts,
  searchQuery,
  selectedCustomerId,
  onClearSelection,
  onSelectApplication,
  onEditCustomer,
  onQuickCreateReceipt,
  onQuickCreateLoan,
  onSendSms,
  canCreateReceipt = false,
  canCreateLoan = false,
  canSendSms = false,
  isModal = false,
  formatDate,
}: {
  customers: TCustomer[];
  applications: TApp[];
  serviceReceipts: CustomerSearchSummaryReceipt[];
  searchQuery: string;
  selectedCustomerId?: string | null;
  onClearSelection?: () => void;
  onSelectApplication: (app: TApp) => void;
  onEditCustomer?: (cust: TCustomer) => void;
  onQuickCreateReceipt?: (cust: TCustomer | null) => void;
  onQuickCreateLoan?: (cust: TCustomer | null) => void;
  onSendSms?: (cust: TCustomer) => void;
  canCreateReceipt?: boolean;
  canCreateLoan?: boolean;
  canSendSms?: boolean;
  isModal?: boolean;
  formatDate: (iso?: string | null) => string;
}) {
  const profileReceiptsSort = useTableSort<"receipt_number" | "service_name" | "created_at" | "total" | "paid" | "staff_name" | "note">();

  const matchedCustomers = useMemo(() => {
    if (selectedCustomerId) {
      return customers.filter((c) => c.id === selectedCustomerId);
    }
    const q = toEnglishDigitsLocal(searchQuery).trim().toLowerCase();
    if (!q) return [];
    return customers.filter((c) => {
      const fullName = `${c.first_name || ""} ${c.last_name || ""} ${c.organization_name || ""}`
        .toLowerCase();
      const natId = toEnglishDigitsLocal(c.national_id || c.customer_number || "").toLowerCase();
      const phone = toEnglishDigitsLocal(c.phone_number || "").toLowerCase();
      const extraPhone = (c.phones || []).some((p) =>
        toEnglishDigitsLocal(p.number).toLowerCase().includes(q)
      );
      const custApps = applications.filter(
        (a) =>
          a.customerId === c.id ||
          a.customer === `${c.first_name || ""} ${c.last_name || ""}`.trim() ||
          a.customer === c.organization_name
      );
      const hasMatchingContract = custApps.some((a) =>
        toEnglishDigitsLocal(a.id).toLowerCase().includes(q)
      );
      return (
        fullName.includes(q) ||
        natId.includes(q) ||
        phone.includes(q) ||
        extraPhone ||
        hasMatchingContract
      );
    });
  }, [customers, applications, searchQuery, selectedCustomerId]);

  if (matchedCustomers.length === 0) return null;

  return (
    <section
      className="card"
      style={{
        marginBottom: isModal ? 0 : 20,
        padding: 22,
        border: isModal ? "none" : "1.5px solid #3b82f6",
        boxShadow: isModal ? "none" : undefined,
        background: "linear-gradient(180deg, #f8fbff 0%, #ffffff 100%)",
      }}
      role="region"
      aria-label="پرونده جامع مشتری"
    >
      <div
        className="card-head"
        style={{
          borderBottom: "1px solid #e2e8f0",
          paddingBottom: 14,
          marginBottom: 18,
        }}
      >
        <div>
          <h2 style={{ color: "#1e3a8a", display: "flex", alignItems: "center", gap: 8 }}>
            <span>🗂</span>
            <span>
              {selectedCustomerId
                ? "پرونده جامع مشتری"
                : `نتایج جامع جستجوی مشتری (${matchedCustomers.length.toLocaleString("fa-IR")} مشتری)`}
            </span>
          </h2>
          <p>
            نمایش یکپارچه اطلاعات هویتی مشتری، پرونده‌های تسهیلاتی و فهرست خدمات انجام‌شده با تاریخ، مبلغ و کارمند مربوطه
          </p>
        </div>
        {onClearSelection && (
          <div className="omid-comprehensive-head-actions">
            <button
              type="button"
              className="btn close-modal-button omid-btn-close-red btn-sm"
              onClick={onClearSelection}
            >
              ✕ بستن پنجره
            </button>
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {matchedCustomers.map((cust) => {
          const displayName =
            [cust.first_name, cust.last_name].filter(Boolean).join(" ") ||
            cust.organization_name ||
            cust.customer_number;

          const custApps = applications.filter(
            (a) =>
              a.customerId === cust.id ||
              a.customer === displayName
          );

          const custReceipts = serviceReceipts.filter((r) => r.customer === cust.id);

          return (
            <div
              key={cust.id}
              style={{
                borderRadius: 16,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                padding: 20,
                boxShadow: "0 6px 20px -8px rgba(15, 23, 42, 0.08)",
                display: "flex",
                flexDirection: "column",
                gap: 18,
              }}
            >
              {/* ۱. اطلاعات هویتی مشتری */}
              <div
                style={{
                  borderRadius: 12,
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  padding: 16,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                    marginBottom: 12,
                    paddingBottom: 10,
                    borderBottom: "1px dashed #cbd5e1",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: 8,
                        background: "#dbeafe",
                        color: "#1e40af",
                        fontWeight: 800,
                        fontSize: 13,
                      }}
                    >
                      ۱. اطلاعات هویتی مشتری
                    </span>
                    <strong style={{ fontSize: 17, color: "#0f172a" }}>{displayName}</strong>
                    <span className="status blue">
                      کد ملی / شناسه: <b dir="ltr">{cust.national_id || cust.customer_number}</b>
                    </span>
                    {cust.sana_verified ? (
                      <span className="status green">✓ دارای ثبت ثنا</span>
                    ) : (
                      <span className="status red">✗ فاقد ثبت ثنا</span>
                    )}
                    {cust.service_restriction?.is_blocked && (
                      <span className="status red">⛔ مسدود خدمات قضایی</span>
                    )}
                  </div>
                  <div className="omid-customer-card-actions">
                    {canCreateReceipt && onQuickCreateReceipt && (
                      <button
                        type="button"
                        className="btn omid-btn-quick-receipt btn-sm"
                        onClick={() => onQuickCreateReceipt(cust)}
                      >
                        ＋ ثبت خدمت
                      </button>
                    )}
                    {canCreateLoan && onQuickCreateLoan && (
                      <button
                        type="button"
                        className="btn primary btn-sm"
                        onClick={() => onQuickCreateLoan(cust)}
                      >
                        ＋ ثبت تسهیلات جدید
                      </button>
                    )}
                    {canSendSms && onSendSms && (
                      <button
                        type="button"
                        className="btn secondary btn-sm"
                        style={{ borderColor: "#93c5fd", color: "#1d4ed8", background: "#eff6ff" }}
                        onClick={() => onSendSms(cust)}
                      >
                        ✉ ارسال پیامک
                      </button>
                    )}
                    {onEditCustomer && (
                      <button
                        type="button"
                        className="btn secondary btn-sm"
                        onClick={() => onEditCustomer(cust)}
                      >
                        ✎ ویرایش اطلاعات هویتی
                      </button>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))",
                    gap: 12,
                  }}
                >
                  <div>
                    <small className="muted" style={{ display: "block" }}>
                      نام و نام خانوادگی
                    </small>
                    <strong>{displayName}</strong>
                  </div>
                  <div>
                    <small className="muted" style={{ display: "block" }}>
                      کد ملی / شماره مشتری
                    </small>
                    <strong dir="ltr">{cust.national_id || cust.customer_number}</strong>
                  </div>
                  <div>
                    <small className="muted" style={{ display: "block" }}>
                      نام پدر و محل صدور
                    </small>
                    <strong>
                      {cust.father_name ? `فرزند ${cust.father_name}` : "—"}
                      {cust.issue_place ? ` · صادره از ${cust.issue_place}` : ""}
                    </strong>
                  </div>
                  <div>
                    <small className="muted" style={{ display: "block" }}>
                      تاریخ تولد
                    </small>
                    <strong>{cust.birth_date ? formatDate(cust.birth_date) : "—"}</strong>
                  </div>
                  <div>
                    <small className="muted" style={{ display: "block" }}>
                      تلفن همراه (شاهکار)
                    </small>
                    <strong dir="ltr">{cust.phone_number || "—"}</strong>{" "}
                    {cust.shahkar_verified !== false && cust.phone_number && (
                      <small style={{ color: "#15803d", fontWeight: 700 }}>✓ تأیید شاهکار</small>
                    )}
                  </div>
                  <div>
                    <small className="muted" style={{ display: "block" }}>
                      شغل و کد پستی
                    </small>
                    <strong>
                      {cust.occupation || "—"}
                      {cust.postal_code ? ` · کد پستی: ${cust.postal_code}` : ""}
                    </strong>
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <small className="muted" style={{ display: "block" }}>
                      نشانی اقامتگاه و حساب‌های بانکی
                    </small>
                    <strong>{cust.addresses?.[0]?.value || "نشانی ثبت نشده"}</strong>
                    {cust.bank_accounts && cust.bank_accounts.length > 0 && (
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                        {cust.bank_accounts.map((acc) => (
                          <span key={acc.id} className="badge-bank">
                            🏦 {acc.bank_name}: <b dir="ltr">{acc.account_number}</b>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ۲. فهرست پرونده‌های تسهیلاتی مشتری (پرونده تسهیلات ۱، پرونده تسهیلات ۲ و ...) */}
              <div
                style={{
                  borderRadius: 12,
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  padding: 16,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    marginBottom: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: 8,
                        background: "#ede9fe",
                        color: "#5b21b6",
                        fontWeight: 800,
                        fontSize: 13,
                      }}
                    >
                      ۲. پرونده‌های تسهیلاتی مشتری ({custApps.length.toLocaleString("fa-IR")} پرونده)
                    </span>
                  </div>
                </div>

                {custApps.length === 0 ? (
                  <p className="empty" style={{ padding: "12px 0" }}>
                    هیچ پرونده تسهیلاتی برای این مشتری ثبت نشده است.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {custApps.map((appItem, idx) => {
                      const months = appItem.termMonths || 12;
                      const rate = appItem.interestRatePct ?? 23;
                      const inst = calculateMonthlyInstallmentExact(
                        appItem.rawAmount || 0,
                        months,
                        rate
                      );
                      return (
                        <div
                          key={appItem.uuid}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 12,
                            flexWrap: "wrap",
                            padding: "12px 16px",
                            borderRadius: 10,
                            background: "#f8fafc",
                            border: "1px solid #cbd5e1",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 12,
                              flexWrap: "wrap",
                            }}
                          >
                            <span
                              style={{
                                background: "#1e3a8a",
                                color: "#ffffff",
                                padding: "4px 12px",
                                borderRadius: 8,
                                fontWeight: 800,
                                fontSize: 13,
                              }}
                            >
                              پرونده تسهیلات {(idx + 1).toLocaleString("fa-IR")}
                            </span>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                <span>شماره قرارداد:</span>
                                <b className="case-id" dir="ltr" style={{ fontSize: 15 }}>
                                  {appItem.id}
                                </b>
                                <span className={`status ${appItem.tone}`}>
                                  <i></i>
                                  {appItem.status}
                                </span>
                              </div>
                              <small className="muted" style={{ display: "block", marginTop: 4 }}>
                                نوع: <b>{appItem.product}</b> · هدف: {appItem.purpose || "—"} · تاریخ ثبت:{" "}
                                <b>{appItem.date}</b> · کارشناس: <b>{appItem.owner}</b>
                              </small>
                            </div>
                          </div>

                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 16,
                              flexWrap: "wrap",
                            }}
                          >
                            <div style={{ textAlign: "left" }}>
                              <small className="muted" style={{ display: "block" }}>
                                مبلغ تسهیلات ({months.toLocaleString("fa-IR")} ماهه)
                              </small>
                              <strong style={{ color: "#0f172a" }}>{appItem.amount}</strong>
                            </div>
                            <div style={{ textAlign: "left" }}>
                              <small className="muted" style={{ display: "block" }}>
                                قسط ماهانه (‎٪{rate.toLocaleString("fa-IR")})
                              </small>
                              <strong style={{ color: "#1d4ed8" }}>
                                {inst.monthlyInstallment.toLocaleString("fa-IR")} تومان
                              </strong>
                            </div>
                            <button
                              type="button"
                              className="btn primary btn-sm"
                              onClick={() => onSelectApplication(appItem)}
                            >
                              مشاهده پرونده ←
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ۳. فهرست خدمات انجام‌شده برای مشتری با ذکر تاریخ و مبلغ و کارمند مربوطه */}
              <div
                style={{
                  borderRadius: 12,
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  padding: 16,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    marginBottom: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: 8,
                      background: "#dcfce7",
                      color: "#166534",
                      fontWeight: 800,
                      fontSize: 13,
                    }}
                  >
                    ۳. فهرست خدمات انجام‌شده برای مشتری ({custReceipts.length.toLocaleString("fa-IR")}{" "}
                    خدمت)
                  </span>
                </div>

                {custReceipts.length === 0 ? (
                  <p className="empty" style={{ padding: "12px 0" }}>
                    هنوز خدمتی برای این مشتری در بخش خدمات ثبت نشده است.
                  </p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>ردیف</th>
                          <SortableTh label="شماره رسید" sortKey="receipt_number" initialDirection="desc" sortState={profileReceiptsSort.sortState} onToggle={profileReceiptsSort.toggleSort} />
                          <SortableTh label="شرح خدمت انجام‌شده" sortKey="service_name" initialDirection="asc" sortState={profileReceiptsSort.sortState} onToggle={profileReceiptsSort.toggleSort} />
                          <SortableTh label="تاریخ انجام" sortKey="created_at" initialDirection="desc" sortState={profileReceiptsSort.sortState} onToggle={profileReceiptsSort.toggleSort} defaultDirectionIndicator="desc" />
                          <SortableTh label="مبلغ کل خدمت" sortKey="total" initialDirection="desc" sortState={profileReceiptsSort.sortState} onToggle={profileReceiptsSort.toggleSort} />
                          <SortableTh label="مبلغ پرداختی / مانده" sortKey="paid" initialDirection="desc" sortState={profileReceiptsSort.sortState} onToggle={profileReceiptsSort.toggleSort} />
                          <SortableTh label="کارمند مربوطه (انجام‌دهنده)" sortKey="staff_name" initialDirection="asc" sortState={profileReceiptsSort.sortState} onToggle={profileReceiptsSort.toggleSort} />
                          <SortableTh label="توضیحات" sortKey="note" initialDirection="asc" sortState={profileReceiptsSort.sortState} onToggle={profileReceiptsSort.toggleSort} />
                        </tr>
                      </thead>
                      <tbody>
                        {applyTableSort(
                          custReceipts,
                          profileReceiptsSort.sortState,
                          {
                            receipt_number: (a, b) => compareCodeOrNumber(a.receipt_number, b.receipt_number),
                            service_name: (a, b) => comparePersianText(a.service_name, b.service_name),
                            created_at: (a, b) => compareDate(a.created_at, b.created_at),
                            total: (a, b) => compareNumeric(a.total, b.total),
                            paid: (a, b) => compareNumeric(a.paid, b.paid),
                            staff_name: (a, b) => comparePersianText(a.performed_by_name || a.created_by_username || "", b.performed_by_name || b.created_by_username || ""),
                            note: (a, b) => comparePersianText(a.note || "", b.note || ""),
                          },
                          (a, b) => compareDate(b.created_at, a.created_at)
                        ).map((rcp, rIdx) => {
                          const totalNum = Number(rcp.total) || 0;
                          const paidNum = Number(rcp.paid) || 0;
                          const dueNum = Number(rcp.amount_due) || 0;
                          const staffName =
                            rcp.performed_by_name || rcp.created_by_username || "کارشناس سامانه";
                          return (
                            <tr key={rcp.id}>
                              <td>{(rIdx + 1).toLocaleString("fa-IR")}</td>
                              <td>
                                <b className="case-id" dir="ltr">
                                  {rcp.receipt_number}
                                </b>
                              </td>
                              <td>
                                <strong>{rcp.service_name}</strong>
                                <small className="muted" style={{ display: "block" }}>
                                  کد خدمت: {rcp.service_code}
                                </small>
                              </td>
                              <td>
                                <b>{formatDate(rcp.created_at)}</b>
                              </td>
                              <td>
                                <strong>{totalNum.toLocaleString("fa-IR")} تومان</strong>
                              </td>
                              <td>
                                <span style={{ color: "#15803d", fontWeight: 700 }}>
                                  دریافتی: {paidNum.toLocaleString("fa-IR")} تومان
                                </span>
                                {dueNum > 0 && (
                                  <small
                                    style={{
                                      display: "block",
                                      color: "#dc2626",
                                      fontWeight: 700,
                                    }}
                                  >
                                    مانده: {dueNum.toLocaleString("fa-IR")} تومان
                                  </small>
                                )}
                              </td>
                              <td>
                                <span className="status blue">
                                  👤 {staffName}
                                </span>
                              </td>
                              <td>
                                <small className="muted">{rcp.note || "—"}</small>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function DashboardQuickInstallmentCalculatorWidget({
  darkMode = false,
  username,
  onOpenSettingsDefaults,
  onTransferToNewApplication,
}: {
  darkMode?: boolean;
  username?: string | null;
  onOpenSettingsDefaults?: () => void;
  onTransferToNewApplication: (params: {
    amount: string;
    termMonths: string;
    annualRatePct: string;
  }) => void;
}) {
  const [userPrefs, setUserPrefs] = useState<UserCalculatorPreferences>(() =>
    getStoredCalculatorPreferences(username)
  );
  const [amountInput, setAmountInput] = useState<string>(
    () => getStoredCalculatorPreferences(username).defaultAmount
  );
  const [rateInput, setRateInput] = useState<string>(
    () => getStoredCalculatorPreferences(username).defaultAnnualRatePct
  );
  const [monthsInput, setMonthsInput] = useState<string>(
    () => getStoredCalculatorPreferences(username).defaultTermMonths
  );
  const [showScheduleModal, setShowScheduleModal] = useState<boolean>(false);

  useEffect(() => {
    const syncPrefs = () => {
      const latest = getStoredCalculatorPreferences(username);
      setUserPrefs(latest);
      setAmountInput(latest.defaultAmount);
      setRateInput(latest.defaultAnnualRatePct);
      setMonthsInput(latest.defaultTermMonths);
    };
    window.addEventListener("omid-calc-prefs-changed", syncPrefs);
    return () => window.removeEventListener("omid-calc-prefs-changed", syncPrefs);
  }, [username]);

  const cleanAmount = Math.max(
    0,
    Number(toEnglishDigitsLocal(amountInput).replace(/[^\d.]/g, "")) || 0
  );
  const cleanRate = Math.max(
    0,
    Math.min(100, Number(toEnglishDigitsLocal(rateInput)) || 0)
  );
  const cleanMonths = Math.max(
    1,
    Math.min(360, Number(toEnglishDigitsLocal(monthsInput)) || 1)
  );

  const calc = useMemo(
    () => calculateMonthlyInstallmentExact(cleanAmount, cleanMonths, cleanRate),
    [cleanAmount, cleanMonths, cleanRate]
  );

  const firstAndLastRows = useMemo(() => {
    if (cleanAmount <= 0) return null;
    const rows = generateAmortizationSchedule(cleanAmount, cleanMonths, cleanRate);
    if (!rows.length) return null;
    return {
      first: rows[0],
      last: rows[rows.length - 1],
    };
  }, [cleanAmount, cleanMonths, cleanRate]);

  const principalSharePct =
    calc.totalRepayment > 0
      ? Math.min(100, Math.max(0, Math.round((cleanAmount / calc.totalRepayment) * 100)))
      : 100;
  const interestSharePct = Math.max(0, 100 - principalSharePct);

  const quickAmounts = [
    { label: "۱۰۰ میلیون", value: "100000000" },
    { label: "۳۰۰ میلیون", value: "300000000" },
    { label: "۵۰۰ میلیون", value: "500000000" },
    { label: "۱ میلیارد", value: "1000000000" },
  ];

  const quickTerms = userPrefs.frequentTerms.map((m) => ({
    label: `${m.toLocaleString("fa-IR")} ماه`,
    value: String(m),
  }));

  const quickRates = userPrefs.frequentRates.map((r) => ({
    label: `${"\u200E%\u200E"}${r.toLocaleString("fa-IR")}`,
    value: String(r),
  }));

  return (
    <section
      className="card ta-v2-card"
      style={{
        gridColumn: "1 / -1",
        padding: "20px 22px",
        border: darkMode ? "1px solid #334155" : "1px solid #cbd5e1",
        background: darkMode
          ? "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)"
          : "linear-gradient(135deg, #f8fbff 0%, #ffffff 100%)",
      }}
      role="region"
      aria-label="محاسبه‌گر تسهیلات"
    >
      <div
        className="card-head ta-v2-card-head"
        style={{
          marginBottom: 16,
          paddingBottom: 12,
          borderBottom: darkMode ? "1px solid #334155" : "1px solid #e2e8f0",
        }}
      >
        <div>
          <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span>محاسبه‌گر تسهیلات</span>
          </h2>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn secondary btn-sm"
            onClick={() => {
              setAmountInput(userPrefs.defaultAmount);
              setRateInput(userPrefs.defaultAnnualRatePct);
              setMonthsInput(userPrefs.defaultTermMonths);
            }}
          >
            بازنشانی به پیش‌فرض من
          </button>
          <button
            type="button"
            className="btn secondary btn-sm"
            disabled={cleanAmount <= 0}
            style={{
              background: darkMode ? "#1e3a8a" : "#eff6ff",
              color: darkMode ? "#93c5fd" : "#1d4ed8",
              borderColor: "#3b82f6",
              fontWeight: 700,
            }}
            onClick={() => setShowScheduleModal(true)}
          >
            📅 جدول زمان‌بندی بازپرداخت ({cleanMonths.toLocaleString("fa-IR")} ماه)
          </button>
          <button
            type="button"
            className="btn primary btn-sm"
            disabled={cleanAmount <= 0}
            onClick={() =>
              onTransferToNewApplication({
                amount: String(cleanAmount),
                termMonths: String(cleanMonths),
                annualRatePct: String(cleanRate),
              })
            }
          >
            ＋ انتقال به فرم ثبت پرونده جدید
          </button>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 18,
          alignItems: "stretch",
        }}
      >
        {/* Column 1: Inputs */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 14,
            justifyContent: "space-between",
          }}
        >
          <div className="form-row" style={{ margin: 0 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                marginBottom: 6,
                flexWrap: "wrap",
              }}
            >
              <label style={{ margin: 0, fontWeight: 700 }}>مبلغ تسهیلات (تومان)</label>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                {quickAmounts.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={
                      "btn secondary btn-sm " +
                      (String(cleanAmount) === item.value ? "active" : "")
                    }
                    style={{
                      padding: "2px 8px",
                      fontSize: 11,
                      background:
                        String(cleanAmount) === item.value ? "#3C50E0" : undefined,
                      color:
                        String(cleanAmount) === item.value ? "#ffffff" : undefined,
                    }}
                    onClick={() => setAmountInput(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              inputMode="numeric"
              className="field"
              dir="ltr"
              style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700 }}
              placeholder="مثلاً ۳۰۰,۰۰۰,۰۰۰"
              value={formatNumericInputWithCommas(amountInput)}
              onChange={(e) => setAmountInput(stripNumericCommas(e.target.value))}
            />
            {cleanAmount > 0 && (
              <small className="muted" style={{ display: "block", marginTop: 4 }}>
                معادل: <b>{cleanAmount.toLocaleString("fa-IR")} تومان</b>
              </small>
            )}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: 12,
            }}
          >
            <div className="form-row" style={{ margin: 0 }}>
              <label style={{ fontWeight: 700, marginBottom: 6, display: "block" }}>
                نرخ سود سالانه (٪)
              </label>
              <input
                type="text"
                inputMode="decimal"
                className="field"
                dir="ltr"
                style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700 }}
                value={formatPersianDecimalInput(rateInput)}
                onChange={(e) => setRateInput(normalizeDecimalInput(e.target.value))}
              />
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6 }}>
                {quickRates.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    className="btn secondary btn-sm"
                    style={{
                      padding: "2px 7px",
                      fontSize: 11,
                      background:
                        String(cleanRate) === r.value ? "#3C50E0" : undefined,
                      color:
                        String(cleanRate) === r.value ? "#ffffff" : undefined,
                    }}
                    onClick={() => setRateInput(r.value)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-row" style={{ margin: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 4 }}>
                <label style={{ fontWeight: 700, margin: 0, display: "block" }}>
                  مدت بازپرداخت (ماه) — دستی و اسلایدر:
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span
                    style={{
                      background: "#3C50E0",
                      color: "#ffffff",
                      padding: "2px 8px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 800,
                    }}
                  >
                    {cleanMonths.toLocaleString("fa-IR")} ماه
                  </span>
                </div>
              </div>

              {/* Manual Input + 10-month & 12-month fast action buttons */}
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input
                  type="text"
                  inputMode="numeric"
                  className="field"
                  dir="ltr"
                  placeholder="ورود دستی (مثلاً ۱۰)"
                  style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700, flex: 1 }}
                  value={toPersianDigits(monthsInput)}
                  onChange={(e) => setMonthsInput(stripNumericCommas(e.target.value))}
                />
                <button
                  type="button"
                  className={
                    "btn secondary btn-sm " +
                    (String(cleanMonths) === "10" ? "active" : "")
                  }
                  style={{
                    padding: "6px 12px",
                    fontWeight: 800,
                    fontSize: 12,
                    background:
                      String(cleanMonths) === "10" ? "#3C50E0" : "#f1f5f9",
                    color:
                      String(cleanMonths) === "10" ? "#ffffff" : "#1e293b",
                    borderColor:
                      String(cleanMonths) === "10" ? "#3C50E0" : "#cbd5e1",
                    whiteSpace: "nowrap",
                  }}
                  onClick={() => setMonthsInput("10")}
                >
                  ۱۰ ماهه ⭐
                </button>
                <button
                  type="button"
                  className={
                    "btn secondary btn-sm " +
                    (String(cleanMonths) === "12" ? "active" : "")
                  }
                  style={{
                    padding: "6px 12px",
                    fontWeight: 800,
                    fontSize: 12,
                    background:
                      String(cleanMonths) === "12" ? "#3C50E0" : "#f1f5f9",
                    color:
                      String(cleanMonths) === "12" ? "#ffffff" : "#1e293b",
                    borderColor:
                      String(cleanMonths) === "12" ? "#3C50E0" : "#cbd5e1",
                    whiteSpace: "nowrap",
                  }}
                  onClick={() => setMonthsInput("12")}
                >
                  ۱۲ ماهه
                </button>
              </div>

              {/* Interactive Range Slider (1 to 60 months) */}
              <div style={{ marginTop: 10, padding: "10px 12px", background: darkMode ? "#1e293b" : "#f8fafc", borderRadius: 8, border: darkMode ? "1px solid #334155" : "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13.5, color: "#64748b", marginBottom: 4 }}>
                  <span>اسلایدر انتخابی (۱ تا ۶۰ ماه):</span>
                  <b>{Math.min(60, Math.max(1, cleanMonths)).toLocaleString("fa-IR")} ماه</b>
                </div>
                <input
                  type="range"
                  min="1"
                  max="60"
                  step="1"
                  dir="rtl"
                  style={{
                    width: "100%",
                    accentColor: "#3C50E0",
                    cursor: "pointer",
                    height: 6,
                  }}
                  value={Math.min(60, Math.max(1, cleanMonths))}
                  onChange={(e) => setMonthsInput(e.target.value)}
                />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#64748b", marginTop: 3 }}>
                  <span>۱ ماه</span>
                  <span>۱۰ ماه</span>
                  <span>۲۴ ماه</span>
                  <span>۳۶ ماه</span>
                  <span>۶۰ ماه</span>
                </div>
              </div>

              {/* Other Quick Terms */}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8, alignItems: "center" }}>
                <span className="muted" style={{ fontSize: 13.5, marginLeft: 4 }}>سایر اقساط:</span>
                {quickTerms.filter((t) => t.value !== "10" && t.value !== "12").map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    className="btn secondary btn-sm"
                    style={{
                      padding: "4px 9px",
                      fontSize: 13.5,
                      background:
                        String(cleanMonths) === t.value ? "#3C50E0" : undefined,
                      color:
                        String(cleanMonths) === t.value ? "#ffffff" : undefined,
                    }}
                    onClick={() => setMonthsInput(t.value)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Column 2: Real-Time Calculation Output */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 12,
            padding: "16px 18px",
            borderRadius: 12,
            border: darkMode ? "1px solid #334155" : "1px solid #dbeafe",
            background: darkMode ? "#0f172a" : "#eff6ff",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              paddingBottom: 12,
              borderBottom: darkMode ? "1px solid #1e293b" : "1px solid #bfdbfe",
            }}
          >
            <div>
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: darkMode ? "#93c5fd" : "#1e40af",
                  display: "block",
                }}
              >
                مبلغ دقیق هر قسط ماهانه ({cleanMonths.toLocaleString("fa-IR")} قسط با نرخ{" "}
                {"\u200E%\u200E"}
                {cleanRate.toLocaleString("fa-IR")})
              </span>
              <strong
                style={{
                  fontSize: 25,
                  fontWeight: 900,
                  color: darkMode ? "#60a5fa" : "#1d4ed8",
                  fontVariantNumeric: "tabular-nums",
                  display: "block",
                  marginTop: 4,
                }}
              >
                {cleanAmount > 0
                  ? `${calc.monthlyInstallment.toLocaleString("fa-IR")} تومان`
                  : "۰ تومان"}
              </strong>
            </div>
            <div style={{ textAlign: "left" }}>
              <span
                className="muted"
                style={{ fontSize: 13.5, display: "block" }}
              >
                جمع کل بازپرداخت دوره
              </span>
              <b
                style={{
                  fontSize: 16.5,
                  fontVariantNumeric: "tabular-nums",
                  color: darkMode ? "#f8fafc" : "#0f172a",
                }}
              >
                {cleanAmount > 0
                  ? `${calc.totalRepayment.toLocaleString("fa-IR")} تومان`
                  : "۰ تومان"}
              </b>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: 10,
            }}
          >
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 8,
                background: darkMode ? "#1e293b" : "#ffffff",
                border: darkMode ? "1px solid #334155" : "1px solid #e2e8f0",
              }}
            >
              <small className="muted" style={{ display: "block", fontSize: 13.5 }}>
                قسط اول (اصل / سود)
              </small>
              <b
                style={{
                  fontSize: 14,
                  fontVariantNumeric: "tabular-nums",
                  color: darkMode ? "#e2e8f0" : "#0f172a",
                }}
              >
                {firstAndLastRows
                  ? `اصل: ${firstAndLastRows.first.principalShare.toLocaleString("fa-IR")} · سود: ${firstAndLastRows.first.interestShare.toLocaleString("fa-IR")}`
                  : "—"}
              </b>
            </div>

            <div
              style={{
                padding: "10px 12px",
                borderRadius: 8,
                background: darkMode ? "#1e293b" : "#ffffff",
                border: darkMode ? "1px solid #334155" : "1px solid #e2e8f0",
              }}
            >
              <small className="muted" style={{ display: "block", fontSize: 13.5 }}>
                قسط آخر (اصل / سود)
              </small>
              <b
                style={{
                  fontSize: 14,
                  fontVariantNumeric: "tabular-nums",
                  color: "#0f766e",
                }}
              >
                {firstAndLastRows
                  ? `اصل: ${firstAndLastRows.last.principalShare.toLocaleString("fa-IR")} · سود: ${firstAndLastRows.last.interestShare.toLocaleString("fa-IR")}`
                  : "—"}
              </b>
            </div>

            <div
              style={{
                padding: "10px 12px",
                borderRadius: 8,
                background: darkMode ? "#1e293b" : "#ffffff",
                border: darkMode ? "1px solid #334155" : "1px solid #e2e8f0",
              }}
            >
              <small className="muted" style={{ display: "block", fontSize: 13.5 }}>
                کل سود دوره ({cleanMonths.toLocaleString("fa-IR")} ماه)
              </small>
              <b
                style={{
                  fontSize: 15,
                  fontVariantNumeric: "tabular-nums",
                  color: "#dc2626",
                }}
              >
                {cleanAmount > 0
                  ? `${calc.totalInterest.toLocaleString("fa-IR")} تومان`
                  : "—"}
              </b>
            </div>
          </div>

          {cleanAmount > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div style={{ flex: 1, minWidth: 180 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13.5,
                    marginBottom: 4,
                    color: darkMode ? "#cbd5e1" : "#475569",
                  }}
                >
                  <span>
                    سهم اصل وام: <b>{"\u200E%\u200E"}{principalSharePct.toLocaleString("fa-IR")}</b>
                  </span>
                  <span>
                    سهم سود تسهیلات: <b>{"\u200E%\u200E"}{interestSharePct.toLocaleString("fa-IR")}</b>
                  </span>
                </div>
                <div
                  style={{
                    height: 7,
                    borderRadius: 999,
                    overflow: "hidden",
                    background: darkMode ? "#334155" : "#cbd5e1",
                    display: "flex",
                  }}
                >
                  <div
                    style={{
                      width: `${principalSharePct}%`,
                      background: "#3C50E0",
                    }}
                  />
                  <div
                    style={{
                      width: `${interestSharePct}%`,
                      background: "#F59E0B",
                    }}
                  />
                </div>
              </div>
              <button
                type="button"
                className="btn primary btn-sm"
                onClick={() => setShowScheduleModal(true)}
              >
                📅 مشاهده جدول اقساط ماه ۱ تا {cleanMonths.toLocaleString("fa-IR")}
              </button>
            </div>
          )}
        </div>
      </div>

      {showScheduleModal && cleanAmount > 0 && (
        <AmortizationScheduleModal
          principalAmount={cleanAmount}
          termMonths={cleanMonths}
          annualRatePct={cleanRate}
          onClose={() => setShowScheduleModal(false)}
          onTransferToApplication={() =>
            onTransferToNewApplication({
              amount: String(cleanAmount),
              termMonths: String(cleanMonths),
              annualRatePct: String(cleanRate),
            })
          }
        />
      )}
    </section>
  );
}


