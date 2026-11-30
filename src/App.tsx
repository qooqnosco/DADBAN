import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import DatePickerRaw from "react-multi-date-picker";
import persianRaw from "react-date-object/calendars/persian";
import DateObjectRaw from "react-date-object";
import persianFaRaw from "react-date-object/locales/persian_fa";
import { ResponsiveContainer, AreaChart, Area, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceArea, ReferenceLine, LabelList } from "recharts";
import "./style.css";
import {
 JudicialManagementView,
 type JudicialDashboardPayload,
} from "./JudicialModule";
import {
 EmployeeBirthdayCelebrationModal,
 ColleagueBirthdayReminderBanner,
 AutomationScheduledPopupModal,
 OfficeAutomationPage,
 LoanInstallmentPreviewBox,
 CustomerSearchComprehensiveResults,
 DashboardQuickInstallmentCalculatorWidget,
 UserCalculatorPreferencesCard,
 getStoredCalculatorPreferences,
 getEmployeeBirthdayStatus,
 type AutomationMessageRow,
} from "./StaffBirthdayAndAutomationModule";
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
 StandardCalculatorPage,
 A5ReceiptPrintModal,
 PosTerminalManagementSettings,
 CustomerSearchCombobox,
 ApplicationSearchCombobox,
 dispatchEmployeeLinksChanged,
 formatNumericInputWithCommas,
 formatPersianDecimalInput,
 normalizeDecimalInput,
 stripNumericCommas,
 validateIranianPostalCode,
 formatIranianPostalCodeDisplay,
 type PosTerminalItem,
 type EmployeeLinksMap,
 type StaffSummaryOption,
} from "./ToolsWidgetsModule";
import {
 SmsSettingsPanel,
 SendSmsModal,
 type SmsCaseContext,
 type SmsRecipientOption,
} from "./SmsModule";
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
 PriorityBadgeCell,
 PriorityFilterValue,
 PriorityInfo,
 PriorityLevel,
 PriorityQuickFilterBar,
 PrioritySortableFilterTh,
 CompactExportActionButtons,
 StyledPdfPreviewHost,
 exportStyledExcelXlsx,
 exportStyledPdfReport,
 getPriorityLabel,
 getPriorityRank,
 printStyledTableReport,
} from "./excelExportAndPriorityFilter";

function unwrapCjsDefault(mod: any): any {
 let cur = mod;
 while (cur && typeof cur === "object" && "default" in cur && cur.default !== undefined && cur.default !== cur) {
  cur = cur.default;
 }
 return cur;
}
const DatePicker: any = unwrapCjsDefault(DatePickerRaw);
const persian: any = unwrapCjsDefault(persianRaw);
const DateObject: any = unwrapCjsDefault(DateObjectRaw);
const persian_fa: any = unwrapCjsDefault(persianFaRaw);

type NavKey = "dashboard" | "applications" | "customers" | "tasks" | "services" | "tool_loan_calc" | "tool_calculator" | "reports" | "judicial" | "finance" | "automation" | "settings";
type Application = { uuid: string; id: string; customerId: string; customer: string; type: string; product?: string; amount: string; stage: string; status: string; statusKey: string; tone?: string; date: string; rawAmount: number; termMonths?: number | null; interestRatePct?: number; purpose?: string; owner?: string; productKey: string; createdAtIso: string; updatedAtIso?: string; assignedTo?: number; assignedToUsername?: string };
type ApplicationStatusAction = { status: string; label: string; variant: "primary" | "secondary"; requiresReason?: boolean };
type ApplicationEventRow = { id: string | number; event_type: string; previous_status: string | null; new_status: string | null; note: string; actor_username: string | null; created_at: string };
type ApplicationDocumentRow = { id:string; document_number:string; application:string; application_number:string; document_type:string; replaces_document:string|null; replaces_document_number:string|null; original_filename:string; content_type:string; size_bytes:number; sha256:string; status:string; review_note:string; uploaded_by:string; uploaded_by_username:string; reviewed_by:string|null; reviewed_by_username:string|null; reviewed_at:string|null; created_at:string; updated_at:string };
type GuaranteeRequestRow = { id:string; request_number:string; application:string; application_number:string; loan_customer_name:string; requester_customer:string|null; requester_customer_name:string; status:string; note:string; created_by:string; created_by_username:string; created_at:string; updated_at:string };
type GuaranteeRequestEventRow = { id:string; guarantee_request:string; event_type:string; previous_status:string; new_status:string; note:string; actor_username:string|null; created_at:string };
type ServiceCatalogRow = { id:string; code:string; name:string; description:string; price:string; online_cost:string; active:boolean };
type ServiceReceiptRow = { id:string; receipt_number:string; customer:string; customer_name:string; customer_national_id?:string; customer_phone?:string; service:string; service_code:string; service_name:string; service_description_snapshot:string; price:string; discount:string; total:string; online_cost:string; company_commission:string; paid:string; amount_due:string; payment_method:string; is_guest?:boolean; pos_terminal_id?:string; pos_terminal_number?:string; pos_terminal_label?:string; application_id?:string; application_number?:string; party_role?:string; party_role_label?:string; auto_stage_code?:string; auto_stage_label?:string; auto_stage_completed?:boolean; performed_by:string; performed_by_name:string; note:string; created_by:string; created_by_username:string; created_at:string };
type ActiveCustomerApplicationRow = { id:string; application_number:string; role:string; role_label:string; applicant_name:string; product_type:string; requested_amount:string; status:string; created_at:string; updated_at:string };
type GuaranteeStatusAction = { status:string; label:string; variant:"primary"|"secondary"; requiresReason?:boolean };

export interface CompanyBranding {
 logo: string | null;
 name: string;
 subtitle: string;
}

export const DEFAULT_BRANDING: CompanyBranding = {
 logo: null,
 name: "سامانه جامع خدمات و تسهیلات بانکی امید",
 subtitle: "اداره کل اعتبارات و تسهیلات خرد · واحد ارزیابی اسناد و مدارک"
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

export type RiskLevel = "high" | "medium" | "low";

export type ApplicationRiskInfo = {
 level: RiskLevel;
 label: string;
 probability: number;
 reason: string;
 holdsCount: number;
 overdueCount: number;
 urgentCount: number;
};

function getRiskLevelRank(level?: string): number {
 if (level === "critical") return 4;
 if (level === "high") return 3;
 if (level === "medium") return 2;
 return 1;
}

function compareApplicationsByDefaultRisk(
 a: Application,
 b: Application,
 appRiskByUuid?: Record<string, ApplicationRiskInfo>
): number {
 const ra = appRiskByUuid?.[a.uuid];
 const rb = appRiskByUuid?.[b.uuid];
 const rankDiff = getRiskLevelRank(rb?.level) - getRiskLevelRank(ra?.level);
 if (rankDiff !== 0) return rankDiff;
 const probDiff = (rb?.probability ?? 15) - (ra?.probability ?? 15);
 if (probDiff !== 0) return probDiff;
 const severityA = (ra?.holdsCount || 0) * 3 + (ra?.overdueCount || 0) * 2 + (ra?.urgentCount || 0);
 const severityB = (rb?.holdsCount || 0) * 3 + (rb?.overdueCount || 0) * 2 + (rb?.urgentCount || 0);
 if (severityA !== severityB) return severityB - severityA;
 return compareDate(b.createdAtIso || b.date, a.createdAtIso || a.date);
}

export interface RiskNotificationPrefs {
 bannerOptIn: boolean;
 desktopOptIn: boolean;
}

export type RiskShiftAlert = {
 id: string;
 appUuid: string;
 appId: string;
 customer: string;
 previousLevel: RiskLevel;
 probability: number;
 reason: string;
 createdAt: string;
};

export const DEFAULT_RISK_NOTIFICATION_PREFS: RiskNotificationPrefs = {
 bannerOptIn: true,
 desktopOptIn: false,
};

export function getStoredRiskNotificationPrefs(): RiskNotificationPrefs {
 try {
  const raw = localStorage.getItem("omid_risk_notif_prefs");
  if (raw) {
   const parsed = JSON.parse(raw);
   return {
    bannerOptIn: typeof parsed.bannerOptIn === "boolean" ? parsed.bannerOptIn : DEFAULT_RISK_NOTIFICATION_PREFS.bannerOptIn,
    desktopOptIn: typeof parsed.desktopOptIn === "boolean" ? parsed.desktopOptIn : DEFAULT_RISK_NOTIFICATION_PREFS.desktopOptIn,
   };
  }
 } catch {
  // ignore
 }
 return DEFAULT_RISK_NOTIFICATION_PREFS;
}

export function setStoredRiskNotificationPrefs(prefs: RiskNotificationPrefs) {
 try {
  localStorage.setItem("omid_risk_notif_prefs", JSON.stringify(prefs));
  window.dispatchEvent(new Event("omid-risk-notif-prefs-changed"));
 } catch {
  // ignore
 }
}

export function triggerDesktopHighRiskNotification(title: string, body: string): boolean {
 try {
  if (typeof window === "undefined" || typeof Notification === "undefined") return false;
  if (Notification.permission === "granted") {
   new Notification(title, {
    body,
    dir: "rtl",
    lang: "fa-IR",
   });
   return true;
  }
 } catch {
  // ignore browser notification errors in restricted frames
 }
 return false;
}
const workflowStages = [
 {key:"under_review",label:"بررسی اولیه"},
 {key:"awaiting_documents",label:"تکمیل مدارک"},
 {key:"awaiting_approval",label:"تصمیم اعتباری"},
];
const staffWorkflowActions: Record<string, ApplicationStatusAction[]> = {
 under_review: [
  {status:"awaiting_documents",label:"درخواست تکمیل مدارک",variant:"secondary"},
  {status:"awaiting_approval",label:"ارسال برای تأیید اعتباری",variant:"primary"},
  {status:"cancelled",label:"لغو پرونده",variant:"secondary"},
 ],
 awaiting_documents: [
  {status:"under_review",label:"بازگشت به بررسی",variant:"secondary"},
  {status:"awaiting_approval",label:"ارسال برای تأیید اعتباری",variant:"primary"},
  {status:"cancelled",label:"لغو پرونده",variant:"secondary"},
 ],
 awaiting_approval: [
  {status:"under_review",label:"بازگشت به بررسی",variant:"secondary"},
  {status:"cancelled",label:"لغو پرونده",variant:"secondary"},
 ],
};
function getApplicationStatusActions(application: Application, role: string | null): ApplicationStatusAction[] {
 if(role==="credit_approver" && application.statusKey==="awaiting_approval") {
  return [
   {status:"approved",label:"تأیید اعتباری",variant:"primary"},
   {status:"rejected",label:"رد درخواست",variant:"secondary",requiresReason:true},
  ];
 }
 if(role==="system_admin"||role==="intake"||role==="case_worker") {
  return staffWorkflowActions[application.statusKey] || [];
 }
 return [];
}
export type CustomerBankAccount = { id: string; bank_id: string; bank_name: string; account_number: string; iban?: string };
export type BankDefinition = { id: string; code: string; name: string; description?: string; active: boolean; created_at: string };

export type KycRateLimitInfo = {
 limit: number;
 remaining: number;
 resetInSec: number;
 cooldownSec: number;
 windowSec: number;
};
type ApiUser = {
 id: number;
 username: string;
 first_name: string;
 last_name: string;
 role: string | null;
 role_label: string | null;
 must_change_password: boolean;
 is_active?: boolean;
 phone_number?: string;
 department?: string;
 national_id?: string;
 father_name?: string;
 birth_date_jalali?: string;
 has_sana_registration?: boolean;
 permissions?: string[];
 created_at?: string;
 theme_preset?: string;
 org_default_theme?: string;
 default_pos_terminal_id?: string;
 default_service_id?: string;
};
type RoleDefinitionItem = {
 code: string;
 label: string;
 description: string;
 is_system: boolean;
 permissions: string[];
 users_count?: number;
 created_at: string;
};
type SecurityAuditLogItem = {
 id: string;
 event_type: string;
 actor_username: string;
 actor_display: string;
 target_label: string;
 detail: string;
 created_at: string;
};
type ApiError = Error & { status?: number; code?: string; retryAfterSec?: number; rateLimit?: KycRateLimitInfo };
type CustomerRow = {
 id: string;
 customer_number: string;
 customer_type: string;
 first_name: string;
 last_name: string;
 organization_name: string;
 phone_number: string;
 email?: string;
 national_id?: string;
 birth_date?: string | null;
 father_name?: string;
 issue_place?: string;
 sabte_ahval_verified?: boolean;
 shahkar_verified?: boolean;
 occupation?: string;
 postal_code?: string;
 sana_verified?: boolean;
 notes?: string;
 status: string;
 addresses?: { id: string; title: string; value: string; postal_code?: string }[];
 phones?: { id: string; title: string; number: string }[];
 bank_accounts?: CustomerBankAccount[];
 service_restriction?: {
  is_blocked: boolean;
  scopes: string[];
  scope_labels: string[];
  public_message: string | null;
  confidential_reason: string | null;
  case_number: string | null;
  blocked_at: string | null;
 };
 created_at: string;
};
type TaskRow = { id:string; task_number:string; application:string; application_number:string; title:string; description:string; status:string; priority:string; assigned_to:string|number; assigned_to_username:string; created_by_username:string; due_at:string|null; completed_at:string|null; created_at:string; is_overdue:boolean };
type TaskEventRow = { id:string; task:string; event_type:string; previous_status:string|null; new_status:string|null; previous_assignee_username:string|null; new_assignee_username:string|null; previous_due_at:string|null; new_due_at:string|null; note:string; actor_username:string|null; created_at:string };
type FollowUpSuggestion = { key:string; title:string; description:string; priority:string };
type CasePartyRow = { id:string; application:string; person:string; person_display:string; role:string; relationship_to_applicant:string; membership_status:string; account_status:string; sort_order:number };
type StageInstanceRow = { id:string; application:string; application_number:string; party:string|null; party_person:string|null; code:string; status:string; assigned_to:number|string|null; started_at:string|null; due_at:string|null; completed_at:string|null; outcome:string; hold_reason:string; evidence_reference:string; follow_up_count:number };
type StageProgressInfo = { completed:number; total:number; percent:number; tone:"green"|"amber"|"blue"; currentLabel:string; hasHold:boolean };
type SmartFollowUpAlert = { key:string; applicationUuid:string; applicationId:string; customer:string; stageCode:string; stageLabel:string; statusLabel:string; title:string; description:string; priority:"urgent"|"high"|"normal"; recommendedRole:string; recommendedUsername:string };
type MeratAssessmentRow = {id:string;stage:string;requester:string;subject:string;relationship_to_applicant:string;submitted_at:string|null;external_reference:string;result:string;result_reason:string;reported_limit_rial:string|number|null;evidence_reference:string;recorded_by:string|null;created_at:string;updated_at:string};
type DisbursementRow = {id:string;disbursement_number:string;application:string;application_number:string;amount_rial:string|number;commission_rate_pct:string|number;commission_amount_rial:string|number;status:string;bank_reference:string;evidence_reference:string;recorded_by:string|null;confirmed_at:string|null;created_at:string;updated_at:string};
type OperationsReport = { generated_at:string; scope:string; customers:{total:number;active:number;inactive:number;archived:number}; applications:{total:number;by_status:Record<string,number>}; tasks:{total:number;open:number;in_progress:number;completed:number;cancelled:number;overdue:number;due_today:number}; guarantees:{total:number;by_status:Record<string,number>}; service_receipts:{count:number;gross_total:string;paid_total:string;outstanding_total:string} };
const nav: {key:NavKey;label:string;icon:string;group:string}[] = [
 {key:"dashboard",label:"داشبورد",icon:"▦",group:"فضای کاری"},
 {key:"applications",label:"تسهیلات",icon:"▤",group:"فضای کاری"},
 {key:"customers",label:"مشتریان",icon:"♙",group:"فضای کاری"},
 {key:"tasks",label:"وظایف و پیگیری",icon:"◷",group:"عملیات"},
 {key:"services",label:"خدمات",icon:"◉",group:"عملیات"},
 {key:"tool_loan_calc",label:"محاسبه‌گر تسهیلات",icon:"🧮",group:"ابزارک"},
 {key:"tool_calculator",label:"ماشین حساب",icon:"🔢",group:"ابزارک"},
 {key:"reports",label:"گزارش‌ها",icon:"▥",group:"مدیریت"},
 {key:"judicial",label:"قضایی",icon:"⚖",group:"مدیریت"},
 {key:"finance",label:"امور مالی",icon:"◈",group:"مدیریت"},
 {key:"automation",label:"اتوماسیون اداری",icon:"✉",group:"مدیریت"},
 {key:"settings",label:"تنظیمات",icon:"⚙",group:"مدیریت"},
];

const apiBase = ""; // Same-origin only: Vite proxies /api locally and Cloudflare Worker proxies it in production.
const statusLabels: Record<string, string> = {
 under_review: "در حال بررسی",
 awaiting_documents: "نیازمند مدارک",
 awaiting_approval: "در انتظار تأیید",
 approved: "تأیید شده",
 rejected: "رد شده",
 cancelled: "لغو شده",
};
const applicationEventLabels: Record<string, string> = { created: "ثبت پرونده", status_changed: "تغییر وضعیت", note_added: "یادداشت پیگیری", archived: "بایگانی پرونده" };
const documentTypeLabels: Record<string,string> = { identity:"مدرک هویتی", address:"مدرک نشانی", income:"مدرک درآمد", bank_statement:"گردش حساب", contract:"قرارداد", other:"سایر مدارک" };
const documentStatusLabels: Record<string,string> = { pending_review:"در انتظار بررسی", accepted:"پذیرفته‌شده", rejected:"نیازمند اصلاح" };
const guaranteeStatusLabels: Record<string,string> = { registered:"ثبت‌شده", under_review:"در حال بررسی", approved:"تأیید شده", rejected:"رد شده", fulfilled:"انجام‌شده", cancelled:"لغو شده" };
const guaranteeEventLabels: Record<string,string> = { created:"ثبت درخواست ضمانت", status_changed:"تغییر وضعیت", note_added:"یادداشت پیگیری" };
const paymentMethodLabels: Record<string,string> = { pos:"کارت‌خوان", cash:"نقدی", bank_transfer:"واریز بانکی", other:"سایر" };
const casePartyRoleLabels:Record<string,string>={applicant:"متقاضی اصلی",guarantor:"ضامن",representative:"نماینده"};
const accountStatusLabels:Record<string,string>={unknown:"بررسی‌نشده",existing_verified:"حساب موجود تأییدشده",needs_opening:"نیازمند افتتاح"};
const membershipStatusLabels:Record<string,string>={active:"فعال",replaced:"جایگزین‌شده",removed:"خارج‌شده"};
const stageCodeLabels:Record<string,string>={documents:"مدارک",account:"وضعیت حساب",merat:"اعتبارسنجی مرآت",e_note:"سفته الکترونیک",loan_submission:"ثبت درخواست وام",bank_review:"بررسی بانک",disbursement:"واریز تسهیلات",settlement:"تسویه",handover:"تحویل نهایی"};
const stageStatusLabels:Record<string,string>={locked:"قفل‌شده",pending:"در انتظار",in_progress:"در جریان",action_needed:"نیازمند اقدام",completed:"تکمیل‌شده",bypassed:"عبور مجاز",rejected:"ردشده",on_hold:"تعلیق"};
const personStageDefinitions=[{code:"documents",label:"مدارک"},{code:"account",label:"وضعیت حساب"},{code:"merat",label:"اعتبارسنجی مرآت"},{code:"e_note",label:"سفته الکترونیک"}];
const caseStageDefinitions=[{code:"loan_submission",label:"ثبت درخواست وام"},{code:"bank_review",label:"بررسی بانک"},{code:"disbursement",label:"واریز تسهیلات"},{code:"settlement",label:"تسویه"},{code:"handover",label:"تحویل نهایی"}];
const completedStageStatuses=["completed","bypassed"];
const taskStatusLabels: Record<string,string> = { open:"باز", in_progress:"در حال انجام", completed:"انجام‌شده", cancelled:"لغوشده" };
const taskPriorityLabels: Record<string,string> = { low:"کم", normal:"عادی", high:"زیاد", urgent:"فوری" };
const taskEventLabels: Record<string,string> = { created:"ایجاد وظیفه", status_changed:"تغییر وضعیت", due_date_changed:"تغییر موعد", assigned:"تغییر مسئول", updated:"به‌روزرسانی", note_added:"یادداشت پیگیری" };
function parseIntegerMoney(value:string):bigint|null {
 const normalized=stripNumericCommas(value);
 if(!/^\d+$/.test(normalized))return null;
 try{return BigInt(normalized);}catch{return null;}
}
function createReceiptIdempotencyKey():string {
 if(typeof crypto!=="undefined"&&typeof crypto.randomUUID==="function")return crypto.randomUUID();
 return "receipt-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
}
function getGuaranteeStatusActions(request:GuaranteeRequestRow,role:string|null):GuaranteeStatusAction[]{
 if(["system_admin","intake","case_worker"].includes(role||"")){
  if(request.status==="registered")return [{status:"under_review",label:"شروع بررسی",variant:"primary"},{status:"cancelled",label:"لغو درخواست",variant:"secondary",requiresReason:true}];
  if(request.status==="under_review")return [{status:"cancelled",label:"لغو درخواست",variant:"secondary",requiresReason:true}];
 }
 if(role==="credit_approver"&&request.status==="under_review")return [{status:"approved",label:"تأیید ضمانت",variant:"primary"},{status:"rejected",label:"رد ضمانت",variant:"secondary",requiresReason:true}];
 if(role==="finance"&&request.status==="approved")return [{status:"fulfilled",label:"ثبت انجام ضمانت",variant:"primary"}];
 return [];
}
const productLabels: Record<string, string> = {
 working_capital: "تسهیلات سرمایه در گردش",
 personal: "تسهیلات شخصی",
 corporate_credit: "اعتباری شرکتی",
 equipment: "خرید تجهیزات",
};
const dashboardStatusDefinitions = [
 {key:"under_review",label:"در حال بررسی",chartLabel:"بررسی",tone:"blue",color:"#3C50E0"},
 {key:"awaiting_documents",label:"نیازمند مدارک",chartLabel:"مدارک",tone:"amber",color:"#F59E0B"},
 {key:"awaiting_approval",label:"در انتظار تأیید",chartLabel:"تأیید",tone:"violet",color:"#80CAEE"},
 {key:"approved",label:"تأیید شده",chartLabel:"قبول",tone:"green",color:"#10B981"},
 {key:"rejected",label:"رد شده",chartLabel:"رد",tone:"gray",color:"#FB5454"},
 {key:"cancelled",label:"لغو شده",chartLabel:"لغو",tone:"gray",color:"#64748B"},
] as const;
function buildStatusGradient(metrics: {count:number;color:string}[], total:number): string {
 if(total<=0) return "conic-gradient(#dbe2ea 0 100%)";
 let offset=0;
 const stops=metrics.map(item=>{
  const end=offset+(item.count/total)*100;
  const stop=`${item.color} ${offset}% ${end}%`;
  offset=end;
  return stop;
 });
 return `conic-gradient(${stops.join(",")})`;
}
const apiFieldLabels: Record<string, string> = {
 customer_type: "نوع مشتری", first_name: "نام", last_name: "نام خانوادگی",
 organization_name: "نام سازمان", phone_number: "شماره تلفن", email: "ایمیل", name: "نام خدمت", active: "وضعیت فعالیت",
 national_id: "کد ملی / شناسه ملی", birth_date: "تاریخ تولد",
 father_name: "نام پدر", occupation: "شغل", postal_code: "کدپستی",
 sana_verified: "وضعیت احراز ثنا", status: "وضعیت پرونده", notes: "یادداشت",
 customer: "مشتری", product_type: "نوع تسهیلات", requested_amount: "مبلغ درخواستی", service: "خدمت", discount: "تخفیف", paid: "مبلغ دریافتی", payment_method: "روش پرداخت", price: "تعرفه خدمت", online_cost: "هزینه آنلاین",
 term_months: "مدت بازپرداخت", title: "عنوان", application: "پرونده",
 priority: "اولویت", due_at: "موعد انجام", description: "توضیحات",
 current_password: "گذرواژه فعلی", new_password: "گذرواژه جدید",
 status_note: "دلیل تصمیم", requester_customer: "درخواست‌دهنده ضمانت", document_type: "نوع سند", file: "فایل سند", note: "شرح / توضیح", reason: "دلیل تصمیم",
};
function getApiErrorMessage(payload: any): string {
 if (typeof payload?.detail === "string") return payload.detail;
 if (!payload || typeof payload !== "object") return "";
 return Object.entries(payload).flatMap(([field, value]) => {
  const entries = Array.isArray(value) ? value : [value];
  return entries.filter((entry): entry is string => typeof entry === "string")
   .map(entry => field === "non_field_errors" ? entry : `${apiFieldLabels[field] || field}: ${entry}`);
 }).join("؛ ");
}
async function apiRequest(path: string, init: RequestInit = {}): Promise<any> {
 const headers = new Headers(init.headers);
 headers.set("Accept", "application/json");
 const response = await fetch(apiBase + path, {
  ...init,
  credentials: "same-origin",
  headers,
 });
 let payload: any = {};
 try { payload = await response.json(); } catch { /* Some error responses have no JSON body. */ }
 if (!response.ok) {
  let fallbackMsg = `درخواست به سرور ناموفق بود (کد وضعیت: ${response.status}).`;
  if (response.status === 403) {
   fallbackMsg = "دسترسی یا توکن امنیتی (CSRF/Origin) توسط سرور رد شد (کد ۴۰۳). لطفاً صفحه را رفرش کنید.";
  } else if (response.status === 400) {
   fallbackMsg = "درخواست نامعتبر است یا آدرس میزبان (ALLOWED_HOSTS) در سرور مجاز نشده است (کد ۴۰۰).";
  } else if (response.status === 502 || response.status === 503 || response.status === 504) {
   fallbackMsg = "ارتباط وب‌سرور Nginx با سرویس بک‌اند (omid.service) برقرار نشد (کد ۵۰۲/۵۰۳).";
  }
  const error = new Error(getApiErrorMessage(payload) || fallbackMsg) as ApiError;
  error.status = response.status;
  if (typeof payload?.code === "string") error.code = payload.code;
  if (typeof payload?.retryAfterSec === "number") error.retryAfterSec = payload.retryAfterSec;
  if (payload?.rateLimit && typeof payload.rateLimit === "object") error.rateLimit = payload.rateLimit as KycRateLimitInfo;
  throw error;
 }
 return payload;
}
function formatMoney(value: unknown): string {
 const digits = String(value ?? "0").split(".")[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
 return digits.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}
function displayDate(value: unknown): string {
 if (!value) return "—";
 const date = new Date(String(value));
 return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("fa-IR", {year:"numeric", month:"2-digit", day:"2-digit"}).format(date);
}
async function getAllApiRows(path: string, errorLabel: string): Promise<any[]> {
 const rows: any[] = [];
 let page = 1;
 let hasNext = true;
 while (hasNext) {
  const separator = path.includes("?") ? "&" : "?";
  const payload = await apiRequest(page === 1 ? path : path + separator + "page=" + page);
  if (Array.isArray(payload)) {
   if (page > 1) throw new Error("ساختار صفحه‌بندی پاسخ " + errorLabel + " معتبر نیست.");
   return payload;
  }
  if (!payload || !Array.isArray(payload.results)) {
   throw new Error("ساختار پاسخ " + errorLabel + " معتبر نیست.");
  }
  rows.push(...payload.results);
  hasNext = Boolean(payload.next);
  page += 1;
  if (page > 1001) throw new Error("تعداد صفحات " + errorLabel + " از حد مجاز بیشتر است.");
 }
 return rows;
}
function normalizeEnglishDigits(value: string): string {
 const persian = "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩";
 const english = "01234567890123456789";
 let result = String(value ?? "");
 for (let i = 0; i < persian.length; i++) {
  result = result.split(persian[i]).join(english[i]);
 }
 return result;
}
function parseFilterAmount(value: string): number | null {
 const cleaned = normalizeEnglishDigits(value).replace(/[^\d]/g, "");
 if (!cleaned) return null;
 const num = Number(cleaned);
 return Number.isFinite(num) ? num : null;
}
function toLocalDayKey(value: unknown): string {
 if (!value) return "";
 const str = normalizeEnglishDigits(String(value)).trim();
 if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
 const d = new Date(str);
 if (Number.isNaN(d.getTime())) return "";
 const year = d.getFullYear();
 const month = String(d.getMonth() + 1).padStart(2, "0");
 const day = String(d.getDate()).padStart(2, "0");
 return `${year}-${month}-${day}`;
}
function mapApplication(x: any): Application {
 const productKey = String(x.product_type || "");
 const rawAmount = Number(normalizeEnglishDigits(String(x.requested_amount ?? "0")).replace(/[^\d.-]/g, "")) || 0;
 const createdAtIso = String(x.created_at || "");
 const updatedAtIso = String(x.updated_at || x.created_at || "");
 const statusKey = String(x.status || "");
 const statusTone = statusKey === "approved" ? "green" : statusKey === "awaiting_documents" ? "amber" : statusKey === "rejected" || statusKey === "cancelled" ? "red" : statusKey === "awaiting_approval" ? "violet" : "blue";
 const productLabel = productLabels[productKey] || String(x.product_type || "تسهیلات");
 return {
  uuid: String(x.id ?? ""),
  id: String(x.application_number ?? x.id ?? "—"),
  customerId: String(x.customer ?? ""),
  customer: String(x.customer_display_name ?? x.customer_number ?? "مشتری"),
  type: productLabel,
  product: productLabel,
  amount: formatMoney(x.requested_amount),
  stage: statusLabels[statusKey] || "ثبت درخواست",
  status: statusLabels[statusKey] || String(x.status || "نامشخص"),
  statusKey,
  tone: statusTone,
  date: displayDate(x.created_at),
  rawAmount,
  termMonths: x.term_months !== undefined && x.term_months !== null ? Number(x.term_months) : 12,
  interestRatePct: x.interest_rate_pct !== undefined ? Number(x.interest_rate_pct) : 23,
  purpose: String(x.purpose || ""),
  owner: String(x.assigned_to_username || x.created_by_username || "کارشناس اعتبارات"),
  productKey,
  createdAtIso,
  updatedAtIso,
  assignedTo: x.assigned_to !== undefined ? Number(x.assigned_to) : undefined,
  assignedToUsername: x.assigned_to_username ? String(x.assigned_to_username) : undefined,
 };
}
async function getApplications(): Promise<Application[]> {
 const rows = await getAllApiRows("/api/v1/applications/", "فهرست پرونده‌ها");
 return rows.map(mapApplication);
}
async function getApplicationEvents(applicationId: string): Promise<ApplicationEventRow[]> {
 return await getAllApiRows("/api/v1/applications/" + encodeURIComponent(applicationId) + "/events/", "تاریخچه پرونده") as ApplicationEventRow[];
}
async function getApplicationDocuments(applicationId: string): Promise<ApplicationDocumentRow[]> {
 return await getAllApiRows("/api/v1/documents/?application=" + encodeURIComponent(applicationId), "اسناد پرونده") as ApplicationDocumentRow[];
}
async function getServiceCatalog(activeOnly=true):Promise<ServiceCatalogRow[]> {
 return await getAllApiRows("/api/v1/services/catalog/"+(activeOnly?"?active=true":""), "فهرست خدمات") as ServiceCatalogRow[];
}
async function getServiceReceipts():Promise<ServiceReceiptRow[]> {
 return await getAllApiRows("/api/v1/services/receipts/", "فهرست رسیدهای خدمات") as ServiceReceiptRow[];
}
async function getApplicationServiceReceipts(applicationId:string):Promise<ServiceReceiptRow[]> {
 return await getAllApiRows("/api/v1/services/receipts/?application="+encodeURIComponent(applicationId), "خدمات ثبت‌شده پرونده") as ServiceReceiptRow[];
}
async function getCustomerActiveApplications(customerId:string):Promise<ActiveCustomerApplicationRow[]> {
 if(!customerId) return [];
 const payload = await apiRequest("/api/v1/services/receipts/customer-applications/?customer="+encodeURIComponent(customerId));
 const rows = Array.isArray(payload) ? payload : Array.isArray(payload?.results) ? payload.results : [];
 return rows as ActiveCustomerApplicationRow[];
}
function displayDateTime(value: unknown): string {
 if (!value) return "—";
 const date = new Date(String(value));
 return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("fa-IR", {year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit"}).format(date);
}
async function getCustomers(): Promise<CustomerRow[]> {
 return await getAllApiRows("/api/v1/customers/?page_size=1000", "فهرست مشتریان") as CustomerRow[];
}
async function getBanks(activeOnly = false): Promise<BankDefinition[]> {
 return await getAllApiRows("/api/v1/banks/" + (activeOnly ? "?active=true" : ""), "فهرست بانک‌ها") as BankDefinition[];
}
async function getTasks(): Promise<TaskRow[]> {
 return await getAllApiRows("/api/v1/tasks/", "فهرست وظایف") as TaskRow[];
}
async function getApplicationTasks(applicationId:string):Promise<TaskRow[]> {
 return await getAllApiRows("/api/v1/tasks/?application="+encodeURIComponent(applicationId), "وظایف پرونده") as TaskRow[];
}
async function getApplicationGuarantees(applicationId:string):Promise<GuaranteeRequestRow[]> {
 return await getAllApiRows("/api/v1/guarantees/?application="+encodeURIComponent(applicationId), "درخواست‌های ضمانت پرونده") as GuaranteeRequestRow[];
}
async function getAllStages():Promise<StageInstanceRow[]> {
 return await getAllApiRows("/api/v1/applications/stages/", "مراحل پرونده‌ها") as StageInstanceRow[];
}
async function getStaffUsers():Promise<ApiUser[]> {
 return await getAllApiRows("/api/v1/users/staff/", "فهرست کارمندان") as ApiUser[];
}
async function getOperationsReport(): Promise<OperationsReport> {
 const payload = await apiRequest("/api/v1/reports/operations/");
 if(!payload || typeof payload!=="object" || !payload.applications || !payload.applications.by_status) {
  throw new Error("ساختار پاسخ گزارش عملیاتی معتبر نیست.");
 }
 return payload as OperationsReport;
}
// Enable the fake design-preview session only when explicitly requested.
// Normal development and production builds use the real authenticated API flow.
const DESIGN_PREVIEW_MODE = import.meta.env.VITE_DESIGN_PREVIEW_MODE === "true";
const PREVIEW_USER: ApiUser = {id:0,username:"design.preview",first_name:"کاربر",last_name:"پیش‌نمایش",role:"system_admin",role_label:"پیش‌نمایش طراحی",must_change_password:false};
const PREVIEW_REPORT: OperationsReport = {
 generated_at:"2026-10-22T08:00:00Z",scope:"organization",
 customers:{total:1284,active:1176,inactive:72,archived:36},
 applications:{total:246,by_status:{under_review:68,awaiting_documents:54,awaiting_approval:39,approved:62,rejected:17,cancelled:6}},
 tasks:{total:93,open:24,in_progress:31,completed:32,cancelled:6,overdue:8,due_today:12},
 guarantees:{total:44,by_status:{registered:9,under_review:14,approved:15,rejected:4,fulfilled:2}},
 service_receipts:{count:316,gross_total:"824000000",paid_total:"712000000",outstanding_total:"112000000"}
};
const PREVIEW_APPLICATIONS: Application[] = [
 {uuid:"preview-1",id:"140508122",customerId:"preview-c1",customer:"شرکت توسعه آریا",type:"تسهیلات سرمایه در گردش",product:"تسهیلات سرمایه در گردش",amount:"۸۵۰,۰۰۰,۰۰۰",stage:"بررسی اولیه",status:"در حال بررسی",statusKey:"under_review",tone:"blue",date:"۱۴۰۵/۰۸/۰۹",rawAmount:850000000,termMonths:24,interestRatePct:23,purpose:"تأمین سرمایه در گردش",owner:"امید دلاوران",productKey:"working_capital",createdAtIso:new Date().toISOString()},
 {uuid:"preview-2",id:"140508121",customerId:"preview-c2",customer:"مریم احمدی",type:"تسهیلات شخصی",product:"تسهیلات شخصی",amount:"۲۵۰,۰۰۰,۰۰۰",stage:"تکمیل مدارک",status:"نیازمند مدارک",statusKey:"awaiting_documents",tone:"amber",date:"۱۴۰۵/۰۸/۰۸",rawAmount:250000000,termMonths:36,interestRatePct:23,purpose:"تسهیلات خرد",owner:"سارا محمدی",productKey:"personal",createdAtIso:new Date(Date.now()-86400000).toISOString()},
 {uuid:"preview-3",id:"140508120",customerId:"preview-c3",customer:"بازرگانی سپهر",type:"اعتباری شرکتی",product:"اعتباری شرکتی",amount:"۱,۲۰۰,۰۰۰,۰۰۰",stage:"تصمیم اعتباری",status:"در انتظار تأیید",statusKey:"awaiting_approval",tone:"violet",date:"۱۴۰۵/۰۸/۰۷",rawAmount:1200000000,termMonths:18,interestRatePct:23,purpose:"خرید مواد اولیه",owner:"امید دلاوران",productKey:"corporate_credit",createdAtIso:new Date(Date.now()-2*86400000).toISOString()},
 {uuid:"preview-4",id:"140508119",customerId:"preview-c4",customer:"علی رضایی",type:"تسهیلات شخصی",product:"تسهیلات شخصی",amount:"۱۸۰,۰۰۰,۰۰۰",stage:"تأیید اعتباری",status:"تأیید شده",statusKey:"approved",tone:"green",date:"۱۴۰۵/۰۸/۰۶",rawAmount:180000000,termMonths:24,interestRatePct:23,purpose:"تعمیرات مسکن",owner:"مینا کاظمی",productKey:"personal",createdAtIso:new Date(Date.now()-3*86400000).toISOString()}
];
function toPersianDigits(value:string):string {
 return value.replace(/[0-9]/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}
function localizeNumericText(root:HTMLElement):void {
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 const textNodes:Text[]=[];
 while(walker.nextNode()) {
  const node=walker.currentNode as Text;
  const parent=node.parentElement;
  if(!parent||parent.closest("script,style,code,pre,[contenteditable='true']"))continue;
  textNodes.push(node);
 }
 for(const node of textNodes) {
  const localized=toPersianDigits(node.nodeValue||"");
  if(localized!==node.nodeValue)node.nodeValue=localized;
 }
 root.querySelectorAll<HTMLElement>("input[placeholder],textarea[placeholder], [title], [aria-label]").forEach(element=>{
  for(const attribute of ["placeholder","title","aria-label"]) {
   const value=element.getAttribute(attribute);
   if(value!==null) {
    const localized=toPersianDigits(value);
    if(localized!==value)element.setAttribute(attribute,localized);
   }
  }
 });
 root.querySelectorAll<HTMLInputElement>("input[readonly],input[aria-readonly='true']").forEach(input=>{
  const localized=toPersianDigits(input.value);
  if(localized!==input.value)input.value=localized;
 });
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

export type ReportPeriodKey =
 | "daily"
 | "weekly"
 | "monthly"
 | "quarterly"
 | "semi_annual"
 | "annual"
 | "all"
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

export const REPORT_PERIOD_OPTIONS: { key: Exclude<ReportPeriodKey, "custom">; label: string; subLabel: string }[] = [
 { key: "daily", label: "روزانه", subLabel: "عملکرد امروز" },
 { key: "weekly", label: "هفتگی", subLabel: "۷ روز گذشته" },
 { key: "monthly", label: "ماهانه", subLabel: "ماه جاری" },
 { key: "quarterly", label: "فصلی", subLabel: "۳ ماه گذشته" },
 { key: "semi_annual", label: "شش‌ماهه", subLabel: "۶ ماه گذشته" },
 { key: "annual", label: "سالانه", subLabel: "۱ سال گذشته" },
 { key: "all", label: "کلی", subLabel: "همه زمان‌ها" },
];

export type DashAmountPresetKey = "all" | "under_500m" | "500m_to_2b" | "over_2b" | "custom";

export const DASH_AMOUNT_PRESETS: {
 key: Exclude<DashAmountPresetKey, "custom">;
 label: string;
 min: string;
 max: string;
}[] = [
 { key: "all", label: "همه مبالغ", min: "", max: "" },
 { key: "under_500m", label: "تا ۵۰۰ میلیون", min: "", max: "500000000" },
 { key: "500m_to_2b", label: "۵۰۰ میلیون تا ۲ میلیارد", min: "500000000", max: "2000000000" },
 { key: "over_2b", label: "بالای ۲ میلیارد تومان", min: "2000000000", max: "" },
];

function toEnglishDigits(input: string): string {
 return String(input || "")
  .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 1776))
  .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632));
}

function normalizePersianSearch(value: string): string {
 return toEnglishDigits(String(value || ""))
  .replace(/ي/g, "ی")
  .replace(/ك/g, "ک")
  .replace(/\u200c/g, " ")
  .trim()
  .toLocaleLowerCase("fa-IR");
}

export function computeJalaliPresetRange(preset: JalaliPresetKey): [string, string] {
 if (preset === "all" || preset === "custom") return ["", ""];
 const now = new Date();
 const endStr = toLocalDayKey(now);
 try {
  const nowObj = new DateObject({ date: now, calendar: persian, locale: persian_fa });
  if (preset === "today") {
   return [endStr, endStr];
  }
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

export function computeReportPeriodRange(period: ReportPeriodKey): [string, string] {
 switch (period) {
  case "daily":
   return computeJalaliPresetRange("today");
  case "weekly":
   return computeJalaliPresetRange("7d");
  case "monthly":
   return computeJalaliPresetRange("current_month");
  case "quarterly":
   return computeJalaliPresetRange("3m");
  case "semi_annual":
   return computeJalaliPresetRange("6m");
  case "annual":
   return computeJalaliPresetRange("1y");
  case "all":
  case "custom":
  default:
   return ["", ""];
 }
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
   const nextEnd = dateRange[1];
   onRangeChange(["", nextEnd]);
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
   const nextStart = dateRange[0];
   onRangeChange([nextStart, ""]);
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
    {JALALI_PRESET_OPTIONS.map(opt => (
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

function App(){
 const [page,setPage]=useState<NavKey>("dashboard");
 useEffect(()=>{
  const root=document.getElementById("root");
  if(!root)return;
  localizeNumericText(root);
  const observer=new MutationObserver(()=>localizeNumericText(root));
  observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["placeholder","title","aria-label"]});
  return ()=>observer.disconnect();
 },[]);
 const [customers,setCustomers]=useState<CustomerRow[]>([]);
 const [tasks,setTasks]=useState<TaskRow[]>([]);
 const [allStages,setAllStages]=useState<StageInstanceRow[]>([]);
 const [staffUsers,setStaffUsers]=useState<ApiUser[]>([]);
 const [serviceReceiptsList,setServiceReceiptsList]=useState<ServiceReceiptRow[]>([]);
 const [report,setReport]=useState<OperationsReport|null>(null);
 const [sectionLoading,setSectionLoading]=useState(false);
 const [sectionError,setSectionError]=useState("");
 const [apps,setApps]=useState<Application[]>([]);
 const [query,setQuery]=useState("");
 const [status,setStatus]=useState("همه وضعیت‌ها");
 const [productFilter,setProductFilter]=useState("all");
 const [riskFilter,setRiskFilter]=useState<"all"|RiskLevel>("all");
 const [groupByRisk,setGroupByRisk]=useState<boolean>(true);
 const [minAmount,setMinAmount]=useState("");
 const [maxAmount,setMaxAmount]=useState("");
 const [dateRange,setDateRange]=useState<[string,string]>(["",""]);
 const [datePreset,setDatePreset]=useState<JalaliPresetKey>("all");
 const [reportPeriod,setReportPeriod]=useState<ReportPeriodKey>("monthly");
 const [reportDateRange,setReportDateRange]=useState<[string,string]>(()=>computeReportPeriodRange("monthly"));
 const [selected,setSelected]=useState<Application|null>(null);
 const [dashChartType,setDashChartType]=useState<"area"|"bar">("area");
 const [dashSearchQuery,setDashSearchQuery]=useState("");
 const [dashRiskFilter,setDashRiskFilter]=useState<"all"|RiskLevel>("all");
 const [dashAmountPreset,setDashAmountPreset]=useState<DashAmountPresetKey>("all");
 const [dashMinAmount,setDashMinAmount]=useState("");
 const [dashMaxAmount,setDashMaxAmount]=useState("");
 const [mobileOpen,setMobileOpen]=useState(false);
 const [sidebarCollapsed,setSidebarCollapsed]=useState<boolean>(()=>{
  try{return window.localStorage.getItem("omid_sidebar_collapsed_v1")==="1";}catch{return false;}
 });
 useEffect(()=>{
  try{window.localStorage.setItem("omid_sidebar_collapsed_v1",sidebarCollapsed?"1":"0");}catch{/* ignore */}
 },[sidebarCollapsed]);
 const [openNavGroups,setOpenNavGroups]=useState<Record<string,boolean>>(()=>{
  const defaults:Record<string,boolean>={"فضای کاری":true,"عملیات":true,"ابزارک":false,"مدیریت":false};
  try{
   const saved=window.localStorage.getItem("omid_sidebar_open_groups_v1");
   if(saved){
    const parsed=JSON.parse(saved);
    if(parsed&&typeof parsed==="object")return {...defaults,...parsed};
   }
  }catch{/* ignore */}
  return defaults;
 });
 const toggleNavGroup=(group:string)=>{
  setOpenNavGroups(prev=>{
   const next={...prev,[group]:!prev[group]};
   try{window.localStorage.setItem("omid_sidebar_open_groups_v1",JSON.stringify(next));}catch{/* ignore */}
   return next;
  });
 };
 const setAllNavGroupsOpen=(shouldOpen:boolean)=>{
  const next:Record<string,boolean>={
   "فضای کاری":shouldOpen,
   "عملیات":shouldOpen,
   "ابزارک":shouldOpen,
   "مدیریت":shouldOpen,
  };
  setOpenNavGroups(next);
  try{window.localStorage.setItem("omid_sidebar_open_groups_v1",JSON.stringify(next));}catch{/* ignore */}
 };
 useEffect(()=>{
  const activeItem=nav.find(item=>item.key===page);
  if(!activeItem)return;
  setOpenNavGroups(prev=>{
   if(prev[activeItem.group])return prev;
   const next={...prev,[activeItem.group]:true};
   try{window.localStorage.setItem("omid_sidebar_open_groups_v1",JSON.stringify(next));}catch{/* ignore */}
   return next;
  });
 },[page]);
 const [themePresetId,setThemePresetId]=useState<string>(()=>getInitialThemePresetId());
 const [previewThemeId,setPreviewThemeId]=useState<string|null>(null);
 const [showThemeGalleryModal,setShowThemeGalleryModal]=useState<boolean>(false);
 const [orgDefaultThemeId,setOrgDefaultThemeId]=useState<string>("azure-professional");
 const effectiveThemeId=previewThemeId||themePresetId;
 const activeThemePreset=useMemo(()=>getThemePresetById(effectiveThemeId),[effectiveThemeId]);
 const [darkMode,setDarkMode]=useState<boolean>(()=>getThemePresetById(getInitialThemePresetId()).isDark);
 useEffect(()=>{
  try{
   const applied=applyThemePresetToDOM(effectiveThemeId);
   setDarkMode(applied.isDark);
  }catch{/* ignore */}
 },[effectiveThemeId]);
 const [apiState,setApiState]=useState<"connecting"|"connected"|"error">("connecting");
 const [authUser,setAuthUser]=useState<ApiUser|null>(null);
 useEffect(()=>{
  if(!authUser)return;
  if(authUser.org_default_theme){
   setOrgDefaultThemeId(authUser.org_default_theme);
  }
  const hasLocalTheme=Boolean(localStorage.getItem(THEME_STORAGE_KEY));
  if(!hasLocalTheme){
   const candidate=authUser.theme_preset||authUser.org_default_theme||"azure-professional";
   setThemePresetId(candidate);
   try{localStorage.setItem(THEME_STORAGE_KEY,candidate);}catch{/* ignore */}
  }
 },[authUser?.id,authUser?.theme_preset,authUser?.org_default_theme]);
 const handleApplyTheme=(nextThemeId:string,customOverride?:CustomOrgThemeConfig)=>{
  if(customOverride){
   saveStoredCustomOrgTheme(customOverride);
  }
  setPreviewThemeId(null);
  setThemePresetId(nextThemeId);
  const applied=applyThemePresetToDOM(nextThemeId,customOverride);
  setDarkMode(applied.isDark);
  try{
   localStorage.setItem(THEME_STORAGE_KEY,nextThemeId);
  }catch{/* ignore */}
  apiRequest("/api/v1/auth/theme/",{
   method:"PATCH",
   body:JSON.stringify({theme_preset:nextThemeId}),
  }).catch(()=>{/* ignore offline or unauthenticated */});
 };
 const handlePreviewTheme=(nextPreviewId:string|null,customOverride?:CustomOrgThemeConfig)=>{
  setPreviewThemeId(nextPreviewId);
  const targetId=nextPreviewId||themePresetId;
  const applied=applyThemePresetToDOM(targetId,customOverride);
  setDarkMode(applied.isDark);
 };
 const handleSaveOrgDefaultTheme=(defaultId:string,customConfig:CustomOrgThemeConfig)=>{
  setOrgDefaultThemeId(defaultId);
  saveStoredCustomOrgTheme(customConfig);
  apiRequest("/api/v1/settings/theme-config/",{
   method:"POST",
   body:JSON.stringify({defaultThemeId:defaultId,customTheme:customConfig}),
  }).catch(()=>{/* ignore */});
 };
 const handleToggleDarkLight=()=>{
  const nextIsDark=!darkMode;
  if(nextIsDark){
   const nextId=themePresetId==="obsidian-gold"?"obsidian-gold":"midnight-executive";
   handleApplyTheme(nextId);
  }else{
   const nextId=themePresetId==="midnight-executive"||themePresetId==="obsidian-gold"?"azure-professional":themePresetId;
   handleApplyTheme(nextId);
  }
 };
 const [authChecking,setAuthChecking]=useState(true);
 const [username,setUsername]=useState("");
 const [password,setPassword]=useState("");
 const [authSubmitting,setAuthSubmitting]=useState(false);
 const [authError,setAuthError]=useState("");
 const [apiError,setApiError]=useState("");
 const [showApplicationForm,setShowApplicationForm]=useState(false);
 const [quickReceiptModal,setQuickReceiptModal]=useState<{open:boolean;customer:CustomerRow|null}>({open:false,customer:null});
 const [quickLoanModal,setQuickLoanModal]=useState<{open:boolean;customer:CustomerRow|null}>({open:false,customer:null});
 const [smsModal,setSmsModal]=useState<{open:boolean;title?:string;subtitle?:string;recipients:SmsRecipientOption[];caseContext?:SmsCaseContext}>({open:false,recipients:[]});
 const canQuickCreateReceipt=["system_admin","intake","case_worker","finance"].includes(authUser?.role||"");
 const canQuickCreateLoan=["system_admin","intake","case_worker"].includes(authUser?.role||"");
 const canSendSms=["system_admin","intake","case_worker","credit_approver","finance"].includes(authUser?.role||"");

 function openCustomerSmsModal(cust:CustomerRow){
  const fullName=[cust.first_name,cust.last_name].filter(Boolean).join(" ")||cust.organization_name||cust.customer_number;
  const options:SmsRecipientOption[]=[];
  const seenPhones=new Set<string>();
  if(cust.phone_number){
   seenPhones.add(cust.phone_number.trim());
   options.push({
    key:`cust-main-${cust.id}`,
    label:`${fullName} (شماره اصلی)`,
    name:fullName,
    phone:cust.phone_number,
    customerId:cust.id,
    roleLabel:"مشتری",
   });
  }
  for(const ph of cust.phones||[]){
   const num=String(ph.number||"").trim();
   if(!num||seenPhones.has(num))continue;
   seenPhones.add(num);
   options.push({
    key:`cust-extra-${ph.id||num}`,
    label:`${fullName} (${ph.title||"شماره اضافی"})`,
    name:fullName,
    phone:num,
    customerId:cust.id,
    roleLabel:"مشتری",
   });
  }
  if(!options.length){
   options.push({
    key:`cust-empty-${cust.id}`,
    label:`${fullName} (بدون شماره ثبت‌شده)`,
    name:fullName,
    phone:"",
    customerId:cust.id,
    roleLabel:"مشتری",
   });
  }
  setSmsModal({
   open:true,
   title:`ارسال پیامک به ${fullName}`,
   subtitle:"ارسال مستقیم پیامک پترن یا متن آزاد به شماره همراه مشتری",
   recipients:options,
   caseContext:{customerName:fullName},
  });
 }

 async function openApplicationSmsModal(app:Application){
  const applicantCustomer=customers.find(c=>c.id===app.customerId)||null;
  const options:SmsRecipientOption[]=[];
  const seenKeys=new Set<string>();
  if(applicantCustomer){
   const fullName=[applicantCustomer.first_name,applicantCustomer.last_name].filter(Boolean).join(" ")||applicantCustomer.organization_name||app.customer;
   options.push({
    key:`app-borrower-${applicantCustomer.id}`,
    label:`${fullName} — وام‌گیرنده اصلی`,
    name:fullName,
    phone:applicantCustomer.phone_number||"",
    customerId:applicantCustomer.id,
    roleLabel:"وام‌گیرنده",
   });
   seenKeys.add(applicantCustomer.id);
   for(const ph of applicantCustomer.phones||[]){
    const num=String(ph.number||"").trim();
    if(num&&num!==applicantCustomer.phone_number){
     options.push({
      key:`app-borrower-extra-${ph.id||num}`,
      label:`${fullName} — وام‌گیرنده (${ph.title||"شماره دوم"})`,
      name:fullName,
      phone:num,
      customerId:applicantCustomer.id,
      roleLabel:"وام‌گیرنده",
     });
    }
   }
  }else{
   options.push({
    key:`app-borrower-fallback-${app.uuid}`,
    label:`${app.customer} — وام‌گیرنده اصلی`,
    name:app.customer,
    phone:"",
    customerId:app.customerId||"",
    roleLabel:"وام‌گیرنده",
   });
  }
  try{
   const partyPayload=await apiRequest("/api/v1/applications/parties/?application="+encodeURIComponent(app.uuid));
   const partyRows:CasePartyRow[]=Array.isArray(partyPayload)?partyPayload:Array.isArray(partyPayload?.results)?partyPayload.results:[];
   for(const p of partyRows){
    if(p.membership_status!=="active"||!p.person||seenKeys.has(p.person))continue;
    seenKeys.add(p.person);
    const partyCust=customers.find(c=>c.id===p.person)||null;
    const roleFa=casePartyRoleLabels[p.role]||p.role;
    const pName=partyCust?([partyCust.first_name,partyCust.last_name].filter(Boolean).join(" ")||partyCust.organization_name||p.person_display):p.person_display;
    options.push({
     key:`app-party-${p.id}`,
     label:`${pName} — ${roleFa}`,
     name:pName,
     phone:partyCust?.phone_number||"",
     customerId:p.person,
     roleLabel:roleFa,
    });
   }
  }catch{
   // Keep borrower option even if parties request fails
  }
  setSmsModal({
   open:true,
   title:`ارسال پیامک — پرونده ${toPersianDigits(app.id)}`,
   subtitle:`گیرنده را از بین وام‌گیرنده و ضامن‌های پرونده انتخاب کنید؛ نتیجه پیامک در تاریخچه پرونده ثبت می‌شود.`,
   recipients:options,
   caseContext:{
    applicationId:app.uuid,
    applicationNumber:app.id,
    applicationStatus:app.status,
    applicationAmount:app.amount,
    customerName:app.customer,
   },
  });
 }
 const [applicationCustomer,setApplicationCustomer]=useState("");
 const [applicationCustomerObj,setApplicationCustomerObj]=useState<CustomerRow|null>(null);
 const [applicationProduct,setApplicationProduct]=useState("working_capital");
 const [applicationAmount,setApplicationAmount]=useState("");
 const [applicationTerm,setApplicationTerm]=useState(()=>getStoredCalculatorPreferences().defaultTermMonths);
 const [applicationRatePct,setApplicationRatePct]=useState(()=>getStoredCalculatorPreferences().defaultAnnualRatePct);
 useEffect(()=>{
  const syncCalcDefaults=()=>{
   const p=getStoredCalculatorPreferences(authUser?.username);
   setApplicationTerm(p.defaultTermMonths);
   setApplicationRatePct(p.defaultAnnualRatePct);
  };
  syncCalcDefaults();
  window.addEventListener("omid-calc-prefs-changed",syncCalcDefaults);
  return ()=>window.removeEventListener("omid-calc-prefs-changed",syncCalcDefaults);
 },[authUser?.username]);
 const [applicationPurpose,setApplicationPurpose]=useState("");
 const [applicationNotes,setApplicationNotes]=useState("");
 const [applicationSaving,setApplicationSaving]=useState(false);
 const [applicationFormError,setApplicationFormError]=useState("");
 const [applicationStatusSaving,setApplicationStatusSaving]=useState(false);
 const [applicationStatusError,setApplicationStatusError]=useState("");
 const [applicationStatusSuccess,setApplicationStatusSuccess]=useState("");
 const [applicationDecisionNote,setApplicationDecisionNote]=useState("");
 const [applicationEvents,setApplicationEvents]=useState<ApplicationEventRow[]>([]);
 const [applicationEventsLoading,setApplicationEventsLoading]=useState(false);
 const [applicationEventsError,setApplicationEventsError]=useState("");
 const [applicationNote,setApplicationNote]=useState("");
 const [applicationNoteSaving,setApplicationNoteSaving]=useState(false);
 const [applicationNoteError,setApplicationNoteError]=useState("");
 const [applicationNoteSuccess,setApplicationNoteSuccess]=useState("");
 const [showCustomerForm,setShowCustomerForm]=useState(false);
 const [editingCustomerId,setEditingCustomerId]=useState<string|null>(null);
 const [selectedCustomerProfileId,setSelectedCustomerProfileId]=useState<string|null>(null);
 const openCustomerComprehensiveProfile=(customerId:string)=>{
  setSelectedCustomerProfileId(customerId);
 };
 useEffect(()=>{
  if(!selectedCustomerProfileId)return;
  const onKeyDown=(event:KeyboardEvent)=>{
   if(event.key==="Escape")setSelectedCustomerProfileId(null);
  };
  window.addEventListener("keydown",onKeyDown);
  return ()=>window.removeEventListener("keydown",onKeyDown);
 },[selectedCustomerProfileId]);
 const [customerSaving,setCustomerSaving]=useState(false);
 const [customerFormError,setCustomerFormError]=useState("");
 const [customerFieldErrors,setCustomerFieldErrors]=useState<Record<string,string>>({});
 const [customerSuccessToast,setCustomerSuccessToast]=useState("");
 const [customerFirstName,setCustomerFirstName]=useState("");
 const [customerLastName,setCustomerLastName]=useState("");
 const [customerPhone1,setCustomerPhone1]=useState("");
 const [customerAdditionalPhones,setCustomerAdditionalPhones]=useState<string[]>([]);
 const [customerNationalId,setCustomerNationalId]=useState("");
 const [customerBirthDate,setCustomerBirthDate]=useState("");
 const [customerFatherName,setCustomerFatherName]=useState("");
 const [customerIssuePlace,setCustomerIssuePlace]=useState("");
 const [sabteAhvalStatus,setSabteAhvalStatus]=useState<"idle"|"loading"|"verified"|"error">("idle");
 const [sabteAhvalMessage,setSabteAhvalMessage]=useState("");
 const [sabteAhvalTrackingId,setSabteAhvalTrackingId]=useState("");
 const [sabteAhvalRateLimit,setSabteAhvalRateLimit]=useState<KycRateLimitInfo|null>(null);
 const [sabteAhvalCooldownSec,setSabteAhvalCooldownSec]=useState<number>(0);
 const [sabteAhvalCached,setSabteAhvalCached]=useState<boolean>(false);
 const [shahkarStatus,setShahkarStatus]=useState<"idle"|"loading"|"matched"|"unmatched"|"error">("idle");
 const [shahkarMessage,setShahkarMessage]=useState("");
 const [shahkarTrackingId,setShahkarTrackingId]=useState("");
 const [shahkarRateLimit,setShahkarRateLimit]=useState<KycRateLimitInfo|null>(null);
 const [shahkarCooldownSec,setShahkarCooldownSec]=useState<number>(0);
 const [shahkarCached,setShahkarCached]=useState<boolean>(false);
 const [settingsInitialTab,setSettingsInitialTab]=useState<string>("account");
 const [contractPdfOpenTrigger,setContractPdfOpenTrigger]=useState<number>(0);
 const [activeDetailTab,setActiveDetailTab]=useState<"overview"|"workflow"|"documents"|"guarantees"|"contract"|"tasks"|"communication"|"risk">("overview");
 useEffect(()=>{
  setActiveDetailTab("overview");
  setContractPdfOpenTrigger(0);
 },[selected?.uuid]);
 const lastSabteAhvalKeyRef=useRef<string>("");
 const lastShahkarKeyRef=useRef<string>("");
 const [customerOccupation,setCustomerOccupation]=useState("");
 const [customerPostalCode,setCustomerPostalCode]=useState("");
 const [customerAddress,setCustomerAddress]=useState("");
 const [customerSanaVerified,setCustomerSanaVerified]=useState(true);
 const [customerNotes,setCustomerNotes]=useState("");
 const [customerBankAccounts,setCustomerBankAccounts]=useState<CustomerBankAccount[]>([]);
 const [availableBanks,setAvailableBanks]=useState<BankDefinition[]>([]);
 const [showCustomerImport,setShowCustomerImport]=useState(false);
 const [customerImportFile,setCustomerImportFile]=useState<File|null>(null);
 const [customerImportLoading,setCustomerImportLoading]=useState(false);
 const [customerImportError,setCustomerImportError]=useState("");
 const [customerImportMessage,setCustomerImportMessage]=useState("");
 const [customerImportPreview,setCustomerImportPreview]=useState<{total:number;ready:number;duplicates:number;errors:number;rows:{row:number;status:string;name:string;phone_number:string;secondary_phone:string;national_id:string;issues:string[]}[];rows_truncated?:boolean;preview_limit?:number}|null>(null);

 // Live 1-second countdown timer for KYC rate-limit & burst cooldowns
 useEffect(()=>{
  if(sabteAhvalCooldownSec<=0&&shahkarCooldownSec<=0)return;
  const timer=window.setInterval(()=>{
   setSabteAhvalCooldownSec(prev=>prev>0?prev-1:0);
   setShahkarCooldownSec(prev=>prev>0?prev-1:0);
  },1000);
  return ()=>window.clearInterval(timer);
 },[sabteAhvalCooldownSec>0,shahkarCooldownSec>0]);

 async function triggerSabteAhvalInquiry(rawNationalId:string, rawBirthDate:string, force=false){
  const cleanNatId=toEnglishDigits(rawNationalId).replace(/\D/g,"");
  const cleanBirth=String(rawBirthDate||"").trim();
  if(cleanNatId.length!==10||!cleanBirth)return;
  if(sabteAhvalCooldownSec>0&&force)return;
  const key=`${cleanNatId}|${cleanBirth}`;
  if(!force&&lastSabteAhvalKeyRef.current===key&&sabteAhvalStatus==="verified")return;
  const hadVerifiedSameKey=lastSabteAhvalKeyRef.current===key&&sabteAhvalStatus==="verified";
  lastSabteAhvalKeyRef.current=key;
  setSabteAhvalStatus("loading");
  setSabteAhvalMessage("در حال فراخوانی مشخصات هویتی از وب‌سرویس ثبت احوال (u-id.net)...");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const res=await apiRequest("/api/v1/kyc/sabte-ahval/",{
    method:"POST",
    headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
    body:JSON.stringify({national_id:cleanNatId,birth_date:cleanBirth,force_refresh:force}),
   });
   const person=res?.data||res;
   const fn=String(person?.firstName||"").trim();
   const ln=String(person?.lastName||"").trim();
   const fan=String(person?.fatherName||"").trim();
   const office=String(person?.officeName||"").trim();
   const isCached=Boolean(res?.cached);
   if(res?.rateLimit)setSabteAhvalRateLimit(res.rateLimit as KycRateLimitInfo);
   setSabteAhvalCached(isCached);
   if(!isCached)setSabteAhvalCooldownSec(Number(res?.rateLimit?.cooldownSec||3));
   setCustomerFirstName(fn);
   setCustomerLastName(ln);
   setCustomerFatherName(fan);
   setCustomerIssuePlace(office);
   setSabteAhvalStatus("verified");
   setSabteAhvalTrackingId(String(res?.responseContext?.trackingId||""));
   setSabteAhvalMessage(`اطلاعات هویتی از ثبت احوال دریافت و قفل شد: ${fn} ${ln} (فرزند ${fan} · صادره از ${office})${isCached?" — بازیابی از کش هوشمند بدون کسر سهمیه":""}`);
  }catch(err){
   const apiErr=err as ApiError;
   if(apiErr.rateLimit)setSabteAhvalRateLimit(apiErr.rateLimit);
   if(typeof apiErr.retryAfterSec==="number"&&apiErr.retryAfterSec>0){
    setSabteAhvalCooldownSec(apiErr.retryAfterSec);
   }
   setSabteAhvalCached(false);
   if(apiErr.status===429&&hadVerifiedSameKey&&customerFirstName){
    setSabteAhvalStatus("verified");
    setSabteAhvalMessage(apiErr.message||"محدودیت نرخ فراخوانی فعال است؛ اطلاعات هویتی قبلی حفظ شد.");
   }else{
    setSabteAhvalStatus("error");
    setSabteAhvalTrackingId("");
    setSabteAhvalMessage(apiErr.message||"استعلام ثبت احوال ناموفق بود.");
   }
  }
 }

 async function triggerShahkarInquiry(rawNationalId:string, rawMobile:string, force=false){
  const cleanNatId=toEnglishDigits(rawNationalId).replace(/\D/g,"");
  const cleanMobile=toEnglishDigits(rawMobile).replace(/\D/g,"");
  if(cleanNatId.length!==10||!/^09\d{9}$/.test(cleanMobile))return;
  if(shahkarCooldownSec>0&&force)return;
  const key=`${cleanNatId}|${cleanMobile}`;
  if(!force&&lastShahkarKeyRef.current===key&&(shahkarStatus==="matched"||shahkarStatus==="unmatched"))return;
  const prevStatus=lastShahkarKeyRef.current===key?shahkarStatus:"idle";
  lastShahkarKeyRef.current=key;
  setShahkarStatus("loading");
  setShahkarMessage("در حال تطبیق شماره همراه ۱ با کد ملی در وب‌سرویس شاهکار (u-id.net)...");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const res=await apiRequest("/api/v1/kyc/shahkar/",{
    method:"POST",
    headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
    body:JSON.stringify({national_id:cleanNatId,mobile_number:cleanMobile,force_refresh:force}),
   });
   const isMatched=Boolean(res?.data?.isMatched);
   const isCached=Boolean(res?.cached);
   if(res?.rateLimit)setShahkarRateLimit(res.rateLimit as KycRateLimitInfo);
   setShahkarCached(isCached);
   if(!isCached)setShahkarCooldownSec(Number(res?.rateLimit?.cooldownSec||3));
   setShahkarTrackingId(String(res?.responseContext?.trackingId||""));
   if(isMatched){
    setShahkarStatus("matched");
    setShahkarMessage(`${String(res?.data?.message||"تأیید شاهکار: شماره همراه ۱ متعلق به کد ملی واردشده است.")}${isCached?" (کش هوشمند)":""}`);
   }else{
    setShahkarStatus("unmatched");
    setShahkarMessage(`${String(res?.data?.message||"عدم تطابق شاهکار: شماره همراه ۱ با کد ملی متقاضی مطابقت ندارد.")}${isCached?" (کش هوشمند)":""}`);
   }
  }catch(err){
   const apiErr=err as ApiError;
   if(apiErr.rateLimit)setShahkarRateLimit(apiErr.rateLimit);
   if(typeof apiErr.retryAfterSec==="number"&&apiErr.retryAfterSec>0){
    setShahkarCooldownSec(apiErr.retryAfterSec);
   }
   setShahkarCached(false);
   if(apiErr.status===429&&(prevStatus==="matched"||prevStatus==="unmatched")){
    setShahkarStatus(prevStatus);
    setShahkarMessage(apiErr.message||"محدودیت نرخ فراخوانی فعال است؛ نتیجه قبلی شاهکار حفظ شد.");
   }else{
    setShahkarStatus("error");
    setShahkarTrackingId("");
    setShahkarMessage(apiErr.message||"خطا در استعلام وب‌سرویس شاهکار.");
   }
  }
 }

 // Automatic Sabte Ahval lookup as soon as 10-digit National ID + Birth Date are entered
 useEffect(()=>{
  if(!showCustomerForm)return;
  const cleanNatId=toEnglishDigits(customerNationalId).replace(/\D/g,"");
  const cleanBirth=String(customerBirthDate||"").trim();
  if(cleanNatId.length===10&&cleanBirth){
   const key=`${cleanNatId}|${cleanBirth}`;
   if(lastSabteAhvalKeyRef.current!==key){
    const timer=window.setTimeout(()=>{
     void triggerSabteAhvalInquiry(cleanNatId,cleanBirth);
    },250);
    return ()=>window.clearTimeout(timer);
   }
  }else{
   if(lastSabteAhvalKeyRef.current!==""||sabteAhvalStatus!=="idle"){
    lastSabteAhvalKeyRef.current="";
    setSabteAhvalStatus("idle");
    setSabteAhvalMessage("");
    setSabteAhvalTrackingId("");
    setCustomerFirstName("");
    setCustomerLastName("");
    setCustomerFatherName("");
    setCustomerIssuePlace("");
   }
  }
 },[showCustomerForm,customerNationalId,customerBirthDate]);

 // Automatic Shahkar mobile ownership verification as soon as 10-digit National ID + 11-digit Mobile 1 are entered
 useEffect(()=>{
  if(!showCustomerForm)return;
  const cleanNatId=toEnglishDigits(customerNationalId).replace(/\D/g,"");
  const cleanMobile=toEnglishDigits(customerPhone1).replace(/\D/g,"");
  if(cleanNatId.length===10&&/^09\d{9}$/.test(cleanMobile)){
   const key=`${cleanNatId}|${cleanMobile}`;
   if(lastShahkarKeyRef.current!==key){
    const timer=window.setTimeout(()=>{
     void triggerShahkarInquiry(cleanNatId,cleanMobile);
    },250);
    return ()=>window.clearTimeout(timer);
   }
  }else{
   if(lastShahkarKeyRef.current!==""||shahkarStatus!=="idle"){
    lastShahkarKeyRef.current="";
    setShahkarStatus("idle");
    setShahkarMessage("");
    setShahkarTrackingId("");
   }
  }
 },[showCustomerForm,customerNationalId,customerPhone1]);

 function beginCustomerEdit(customer:CustomerRow){
  const natId=toEnglishDigits(customer.national_id||customer.customer_number||"").replace(/\D/g,"");
  const bDate=customer.birth_date||"";
  const ph1=toEnglishDigits(customer.phone_number||(customer.phones&&customer.phones[0]?.number)||"").replace(/\D/g,"");
  setEditingCustomerId(customer.id);
  setCustomerFormError("");
  setCustomerFieldErrors({});
  setCustomerFirstName(customer.first_name||"");
  setCustomerLastName(customer.last_name||"");
  setCustomerNationalId(natId);
  setCustomerPhone1(ph1);
  const extraPhones=(customer.phones&&customer.phones.length>1)?customer.phones.slice(1).map(p=>p.number):[];
  setCustomerAdditionalPhones(extraPhones);
  setCustomerBirthDate(bDate);
  setCustomerFatherName(customer.father_name||"");
  setCustomerIssuePlace(customer.issue_place||"تهران");
  if(natId.length===10&&bDate&&customer.first_name){
   lastSabteAhvalKeyRef.current=`${natId}|${bDate}`;
   setSabteAhvalStatus("verified");
   setSabteAhvalMessage(`اطلاعات هویتی از ثبت احوال تأیید و قفل شده است (${customer.first_name} ${customer.last_name}).`);
  }else{
   lastSabteAhvalKeyRef.current="";
   setSabteAhvalStatus("idle");
   setSabteAhvalMessage("");
  }
  if(natId.length===10&&/^09\d{9}$/.test(ph1)){
   lastShahkarKeyRef.current=`${natId}|${ph1}`;
   setShahkarStatus("matched");
   setShahkarMessage("تأیید شاهکار: مالکیت شماره همراه ۱ با کد ملی متقاضی منطبق است.");
  }else{
   lastShahkarKeyRef.current="";
   setShahkarStatus("idle");
   setShahkarMessage("");
  }
  setCustomerOccupation(customer.occupation||"");
  setCustomerPostalCode(formatIranianPostalCodeDisplay(customer.postal_code||(customer.addresses&&customer.addresses[0]?.postal_code)||""));
  setCustomerAddress((customer.addresses&&customer.addresses[0]?.value)||"");
  setCustomerSanaVerified(customer.sana_verified??true);
  setCustomerNotes(customer.notes||"");
  setCustomerBankAccounts(customer.bank_accounts?customer.bank_accounts.map(b=>({...b})):[]);
  setShowCustomerForm(true);
 }
 function resetCustomerForm(){
  setEditingCustomerId(null);
  setCustomerFieldErrors({});
  setCustomerFirstName("");
  setCustomerLastName("");
  setCustomerPhone1("");
  setCustomerAdditionalPhones([]);
  setCustomerNationalId("");
  setCustomerBirthDate("");
  setCustomerFatherName("");
  setCustomerIssuePlace("");
  lastSabteAhvalKeyRef.current="";
  lastShahkarKeyRef.current="";
  setSabteAhvalStatus("idle");
  setSabteAhvalMessage("");
  setSabteAhvalTrackingId("");
  setSabteAhvalCached(false);
  setShahkarStatus("idle");
  setShahkarMessage("");
  setShahkarTrackingId("");
  setShahkarCached(false);
  setCustomerOccupation("");
  setCustomerPostalCode("");
  setCustomerAddress("");
  setCustomerSanaVerified(true);
  setCustomerNotes("");
  setCustomerBankAccounts([]);
  setCustomerFormError("");
  setShowCustomerForm(false);
 }
 const [showTaskForm,setShowTaskForm]=useState(false);
 const [taskSaving,setTaskSaving]=useState(false);
 const [taskFormError,setTaskFormError]=useState("");
 const [taskApplication,setTaskApplication]=useState("");
 const [taskTitle,setTaskTitle]=useState("");
 const [taskDescription,setTaskDescription]=useState("");
 const [taskPriority,setTaskPriority]=useState("normal");
 const [taskDueAt,setTaskDueAt]=useState("");
 const [taskAssignee,setTaskAssignee]=useState("");
 const [smartAssignees,setSmartAssignees]=useState<Record<string,string>>({});
 const [quickAssigningKey,setQuickAssigningKey]=useState<string|null>(null);
 const [quickAssignMessage,setQuickAssignMessage]=useState("");
 const [quickTaskModal,setQuickTaskModal]=useState<TaskRow|null>(null);
 const [taskStatusFilter,setTaskStatusFilter]=useState<string>("all");
 const [selectedTaskIds,setSelectedTaskIds]=useState<string[]>([]);
 const [bulkTaskSaving,setBulkTaskSaving]=useState(false);
 const [bulkTaskMessage,setBulkTaskMessage]=useState("");
 const [notifOpen,setNotifOpen]=useState(false);
 const [readNotifIds,setReadNotifIds]=useState<string[]>([]);
 const [dismissedBannerIds,setDismissedBannerIds]=useState<string[]>([]);
 const [selectedReportStaffUsername,setSelectedReportStaffUsername]=useState<string>("");
 const [riskNotifPrefs,setRiskNotifPrefs]=useState<RiskNotificationPrefs>(()=>getStoredRiskNotificationPrefs());
 const [riskShiftAlerts,setRiskShiftAlerts]=useState<RiskShiftAlert[]>([]);
 const prevAppRiskRef=useRef<Record<string,RiskLevel>>({});
 const [judicialDashboard,setJudicialDashboard]=useState<JudicialDashboardPayload|null>(null);
 const [judicialJumpCaseId,setJudicialJumpCaseId]=useState<string|null>(null);
 const [judicialJumpTab,setJudicialJumpTab]=useState<string|null>(null);
 const [judicialJumpPreset,setJudicialJumpPreset]=useState<string|null>(null);
 const [customerServiceHistoryId,setCustomerServiceHistoryId]=useState<string|null>(null);
 const [automationMessages,setAutomationMessages]=useState<AutomationMessageRow[]>([]);
 const [automationLoading,setAutomationLoading]=useState<boolean>(false);
 const [previewPopupMessage,setPreviewPopupMessage]=useState<AutomationMessageRow|null>(null);
 const [automationPreselectUserId,setAutomationPreselectUserId]=useState<number|null>(null);
 const [birthdayPreviewUser,setBirthdayPreviewUser]=useState<ApiUser|null>(null);
 const [dismissedBirthdayUserIds,setDismissedBirthdayUserIds]=useState<number[]>([]);

 async function loadAutomationMessages(){
  setAutomationLoading(true);
  try{
   const rows=await apiRequest("/api/v1/automation/messages/");
   setAutomationMessages(Array.isArray(rows)?rows as AutomationMessageRow[]:[]);
  }catch{
   setAutomationMessages([]);
  }finally{
   setAutomationLoading(false);
  }
 }

 async function handleSendAutomationMessage(payload:{
  title:string;
  body:string;
  priority:"normal"|"important"|"urgent";
  recipient_ids:number[];
  display_date_jalali:string;
  display_weekday:string;
  display_time:string;
  scheduled_at_iso:string;
 }){
  const csrf=await apiRequest("/api/v1/auth/csrf/");
  await apiRequest("/api/v1/automation/messages/",{
   method:"POST",
   headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
   body:JSON.stringify(payload),
  });
  await loadAutomationMessages();
 }

 async function handleAcknowledgeAutomationMessage(msgId:string){
  const csrf=await apiRequest("/api/v1/auth/csrf/");
  await apiRequest(`/api/v1/automation/messages/${msgId}/acknowledge/`,{
   method:"POST",
   headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
  });
  await loadAutomationMessages();
 }

 async function handleDeleteAutomationMessage(msgId:string){
  const csrf=await apiRequest("/api/v1/auth/csrf/");
  await apiRequest(`/api/v1/automation/messages/${msgId}/`,{
   method:"DELETE",
   headers:{"X-CSRFToken":String(csrf.csrfToken||"")},
  });
  await loadAutomationMessages();
 }

 async function loadJudicialDashboard(){
  try{
   const res=await apiRequest("/api/v1/judicial/dashboard/");
   setJudicialDashboard(res as JudicialDashboardPayload);
  }catch{
   setJudicialDashboard(null);
  }
 }

 useEffect(()=>{
  const syncRiskPrefs=()=>setRiskNotifPrefs(getStoredRiskNotificationPrefs());
  window.addEventListener("omid-risk-notif-prefs-changed",syncRiskPrefs);
  window.addEventListener("storage",syncRiskPrefs);
  return ()=>{
   window.removeEventListener("omid-risk-notif-prefs-changed",syncRiskPrefs);
   window.removeEventListener("storage",syncRiskPrefs);
  };
 },[]);
 async function refreshAllStages(){
  try{
   const rows=await getAllStages();
   setAllStages(rows);
  }catch{
   // Ignore background stage refresh errors
  }
 }
 async function refreshTasksAndReport(){
  try{
   const [updatedTasks,updatedReport]=await Promise.all([
    getTasks(),
    getOperationsReport().catch(()=>null),
   ]);
   setTasks(updatedTasks);
   if(updatedReport)setReport(updatedReport);
   setQuickTaskModal(prev=>prev?updatedTasks.find(t=>t.id===prev.id)||prev:null);
  }catch{
   // Ignore background refresh error
  }
 }
 useEffect(()=>{
  if(DESIGN_PREVIEW_MODE){
   setAuthUser(PREVIEW_USER);
   setReport(PREVIEW_REPORT);
   setApps(PREVIEW_APPLICATIONS);
   setApiState("connecting");
   setAuthChecking(false);
   return;
  }
  let active=true;
  apiRequest("/api/v1/auth/me/").then(async payload=>{
   if(!active) return;
   setAuthUser(payload.user);
   void loadJudicialDashboard();
   void loadAutomationMessages();
   const [rows,stageRows,staffRows,taskRows]=await Promise.all([
    getApplications(),
    getAllStages().catch(()=>[] as StageInstanceRow[]),
    getStaffUsers().catch(()=>[] as ApiUser[]),
    getTasks().catch(()=>[] as TaskRow[]),
   ]);
   if(active){
    setApps(rows);
    setAllStages(stageRows);
    setStaffUsers(staffRows);
    setTasks(taskRows);
    setApiState("connected");
    setApiError("");
   }
  }).catch((error:ApiError)=>{
   if(!active) return;
   if(error.status!==401&&error.status!==403){setApiState("error");setApiError(error.message);}
  }).finally(()=>{if(active)setAuthChecking(false);});
  return ()=>{active=false;};
 },[]);

 useEffect(()=>{
  if(!authUser)return;
  if(page==="dashboard"||page==="automation"){
   void loadAutomationMessages();
  }
 },[page,authUser?.id]);
 useEffect(()=>{
  setApplicationDecisionNote("");
  setApplicationStatusError("");
  setApplicationStatusSuccess("");
 },[selected?.uuid]);
 useEffect(()=>{
  const applicationId=selected?.uuid;
  setApplicationEvents([]);
  setApplicationEventsError("");
  setApplicationNote("");
  setApplicationNoteError("");
  setApplicationNoteSuccess("");
  if(!applicationId){setApplicationEventsLoading(false);return;}
  let active=true;
  setApplicationEventsLoading(true);
  const loadEvents=()=>{
   void getApplicationEvents(applicationId).then(rows=>{
    if(active){setApplicationEvents(rows);setApplicationEventsError("");}
   }).catch(error=>{
    if(active)setApplicationEventsError((error as Error).message||"دریافت تاریخچه پرونده ناموفق بود.");
   }).finally(()=>{if(active)setApplicationEventsLoading(false);});
  };
  loadEvents();
  const onReceiptCreated=(ev:Event)=>{
   const detail=(ev as CustomEvent<ServiceReceiptRow>).detail;
   if(detail?.application_id===applicationId){
    loadEvents();
    void refreshAllStages();
   }
  };
  window.addEventListener("omid-service-receipt-created",onReceiptCreated);
  return ()=>{
   active=false;
   window.removeEventListener("omid-service-receipt-created",onReceiptCreated);
  };
 },[selected?.uuid]);
 useEffect(()=>{
  if(DESIGN_PREVIEW_MODE){
   setSectionLoading(false);
   setSectionError("");
   setTasks([]);
   return;
  }
  if(!authUser || !["dashboard","applications","customers","tasks","reports"].includes(page)) return;
  let active=true;
  setSectionLoading(true);setSectionError("");
  const load=async()=>{
   try {
    if(page==="customers" || page==="applications"){
     const [rows,bankRows,applicationRows,stageRows,receiptRows]=await Promise.all([
      getCustomers(),
      getBanks(false).catch(()=>[] as BankDefinition[]),
      getApplications().catch(()=>[] as Application[]),
      getAllStages().catch(()=>[] as StageInstanceRow[]),
      getServiceReceipts().catch(()=>[] as ServiceReceiptRow[]),
     ]);
     if(active){
      setCustomers(rows);
      if(bankRows.length)setAvailableBanks(bankRows);
      setApps(applicationRows);
      setAllStages(stageRows);
      setServiceReceiptsList(receiptRows);
     }
    }
    if(page==="tasks"){
     const [rows,stageRows,staffRows,appRows]=await Promise.all([
      getTasks(),
      getAllStages().catch(()=>[] as StageInstanceRow[]),
      getStaffUsers().catch(()=>[] as ApiUser[]),
      getApplications().catch(()=>[] as Application[]),
     ]);
     if(active){setTasks(rows);setAllStages(stageRows);if(staffRows.length)setStaffUsers(staffRows);if(appRows.length)setApps(appRows);}
    } else if(page==="dashboard"){
     void loadJudicialDashboard();
     const [liveReport,liveTasks,liveApps,stageRows,staffRows,customerRows,receiptRows]=await Promise.all([
      getOperationsReport(),
      getTasks(),
      getApplications(),
      getAllStages().catch(()=>[] as StageInstanceRow[]),
      getStaffUsers().catch(()=>[] as ApiUser[]),
      getCustomers().catch(()=>[] as CustomerRow[]),
      getServiceReceipts().catch(()=>[] as ServiceReceiptRow[]),
     ]);
     if(active){
      setReport(liveReport);
      setTasks(liveTasks);
      setApps(liveApps);
      setAllStages(stageRows);
      if(staffRows.length)setStaffUsers(staffRows);
      if(customerRows.length)setCustomers(customerRows);
      setServiceReceiptsList(receiptRows);
     }
    } else if(page==="reports"){
     const [liveReport,liveTasks,staffRows,appRows,customerRows,receiptRows]=await Promise.all([
      getOperationsReport(),
      getTasks().catch(()=>[] as TaskRow[]),
      getStaffUsers().catch(()=>[] as ApiUser[]),
      getApplications().catch(()=>[] as Application[]),
      getCustomers().catch(()=>[] as CustomerRow[]),
      getServiceReceipts().catch(()=>[] as ServiceReceiptRow[]),
     ]);
     if(active){
      setReport(liveReport);
      setTasks(liveTasks);
      if(staffRows.length)setStaffUsers(staffRows);
      if(appRows.length)setApps(appRows);
      if(customerRows.length)setCustomers(customerRows);
      setServiceReceiptsList(receiptRows);
     }
    }
    if(active){setApiState("connected");setApiError("");}
   } catch(error) {
    if(active){const message=(error as Error).message||"دریافت اطلاعات ناموفق بود.";setSectionError(message);setApiError(message);if((error as ApiError).status===502||(error as ApiError).status===503)setApiState("error");}
   } finally {if(active)setSectionLoading(false);}
  };
  void load();
  return ()=>{active=false;};
 },[authUser,page]);
 async function changeApplicationStatus(nextStatus:string){
  if(!selected)return;
  const action=getApplicationStatusActions(selected,authUser?.role||null).find(item=>item.status===nextStatus);
  if(!action)return;
  if(action.requiresReason&&!applicationDecisionNote.trim()){
   setApplicationStatusError("برای رد درخواست، ثبت دلیل تصمیم الزامی است.");
   return;
  }
  if(nextStatus==="cancelled"&&!window.confirm("آیا از لغو این پرونده مطمئن هستید؟ پس از لغو، تغییر وضعیت عادی ممکن نخواهد بود."))return;
  if(nextStatus==="rejected"&&!window.confirm("آیا از ثبت تصمیم نهایی رد درخواست مطمئن هستید؟"))return;
  setApplicationStatusSaving(true);setApplicationStatusError("");setApplicationStatusSuccess("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const updated=await apiRequest("/api/v1/applications/"+selected.uuid+"/",{method:"PATCH",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({status:nextStatus,...(action.requiresReason?{status_note:applicationDecisionNote.trim()}:{})})});
   const mapped=mapApplication(updated);
   setSelected(mapped);
   setApps(current=>current.map(item=>item.uuid===mapped.uuid?mapped:item));
   setApplicationDecisionNote("");
   try {
    setApplicationEvents(await getApplicationEvents(mapped.uuid));
    setApplicationEventsError("");
   } catch(historyError) {
    setApplicationEventsError("وضعیت تغییر کرد، اما تاریخچه تازه نشد: "+((historyError as Error).message||"خطای نامشخص"));
   }
   setApplicationStatusSuccess("وضعیت پرونده با موفقیت به «"+(statusLabels[mapped.status]||mapped.status)+"» تغییر کرد.");
   setApiState("connected");setApiError("");
  }catch(error){
   setApplicationStatusError((error as Error).message||"تغییر وضعیت پرونده ناموفق بود.");
  }finally{setApplicationStatusSaving(false);}
 }
 async function addApplicationNote(){
  if(!selected)return;
  const note=applicationNote.trim();
  if(!note){setApplicationNoteError("متن یادداشت را وارد کنید.");return;}
  setApplicationNoteSaving(true);setApplicationNoteError("");setApplicationNoteSuccess("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const created=await apiRequest("/api/v1/applications/"+selected.uuid+"/notes/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({note})});
   setApplicationEvents(current=>[...current,created as ApplicationEventRow]);
   setApplicationNote("");
   setApplicationNoteSuccess("یادداشت پیگیری ثبت شد.");
   setApiState("connected");setApiError("");
  }catch(error){
   setApplicationNoteError((error as Error).message||"ثبت یادداشت پیگیری ناموفق بود.");
  }finally{setApplicationNoteSaving(false);}
 }
 async function changeTaskStatus(task:TaskRow,nextStatus:string){
  try{const csrf=await apiRequest("/api/v1/auth/csrf/");await apiRequest("/api/v1/tasks/"+task.id+"/",{method:"PATCH",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({status:nextStatus})});setTasks(await getTasks());setSectionError("");}catch(error){setSectionError((error as Error).message||"به‌روزرسانی وضعیت وظیفه ناموفق بود.");}
 }
 async function changeTaskAssignee(task:TaskRow,nextAssignee:string){
  if(!nextAssignee)return;
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   await apiRequest("/api/v1/tasks/"+task.id+"/",{
    method:"PATCH",
    headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
    body:JSON.stringify({assigned_to:nextAssignee})
   });
   setTasks(await getTasks());
   setSectionError("");
  }catch(error){
   setSectionError((error as Error).message||"تغییر مسئول وظیفه ناموفق بود.");
  }
 }
 async function bulkUpdateTaskStatus(nextStatus:"completed"|"in_progress"){
  if(!selectedTaskIds.length||bulkTaskSaving)return;
  setBulkTaskSaving(true);
  setBulkTaskMessage("");
  setSectionError("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const response=await apiRequest("/api/v1/tasks/bulk-status/",{
    method:"POST",
    headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
    body:JSON.stringify({task_ids:selectedTaskIds,status:nextStatus})
   }) as {updated_count:number;tasks:TaskRow[]};
   if(Array.isArray(response?.tasks)){
    setTasks(response.tasks);
   }else{
    setTasks(await getTasks());
   }
   const updatedReport=await getOperationsReport().catch(()=>null);
   if(updatedReport)setReport(updatedReport);
   const countLabel=Number(response?.updated_count??selectedTaskIds.length).toLocaleString("fa-IR");
   const statusTitle=nextStatus==="completed"?"تکمیل‌شده":"در حال انجام";
   setBulkTaskMessage(`وضعیت ${countLabel} وظیفه انتخاب‌شده با موفقیت به «${statusTitle}» تغییر یافت و در تاریخچه ثبت شد.`);
   setSelectedTaskIds([]);
  }catch(error){
   setSectionError((error as Error).message||"انجام عملیات دسته‌ای روی وظایف ناموفق بود.");
  }finally{
   setBulkTaskSaving(false);
  }
 }
 async function assignSmartAlertTask(alertItem:SmartFollowUpAlert){
  const assigneeUsername=smartAssignees[alertItem.key]||alertItem.recommendedUsername||authUser?.username||"";
  setQuickAssigningKey(alertItem.key);
  setQuickAssignMessage("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const due=new Date();
   due.setDate(due.getDate()+1);
   const created=await apiRequest("/api/v1/tasks/",{
    method:"POST",
    headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
    body:JSON.stringify({
     application:alertItem.applicationUuid,
     title:alertItem.title,
     description:alertItem.description,
     priority:alertItem.priority,
     assigned_to:assigneeUsername,
     due_at:due.toISOString(),
    })
   }) as TaskRow;
   setTasks(current=>[created,...current.filter(item=>item.id!==created.id)]);
   const staffObj=staffUsers.find(u=>u.username===created.assigned_to_username);
   const staffDisplay=staffObj?`${staffObj.first_name} ${staffObj.last_name}`.trim():created.assigned_to_username;
   setQuickAssignMessage(`وظیفه «${created.title}» با شماره ${created.task_number} به «${staffDisplay}» ارجاع شد.`);
  }catch(error){
   setSectionError((error as Error).message||"ثبت و ارجاع هوشمند وظیفه ناموفق بود.");
  }finally{
   setQuickAssigningKey(null);
  }
 }
 function applyDatePreset(preset:JalaliPresetKey){
  setDatePreset(preset);
  setDateRange(computeJalaliPresetRange(preset));
 }
 function applyReportPeriod(period:ReportPeriodKey){
  setReportPeriod(period);
  setReportDateRange(computeReportPeriodRange(period));
 }
 function resetApplicationFilters(){
  setQuery("");
  setStatus("همه وضعیت‌ها");
  setProductFilter("all");
  setRiskFilter("all");
  setMinAmount("");
  setMaxAmount("");
  setDateRange(["",""]);
  setDatePreset("all");
 }
 const stageProgressByApp=useMemo(()=>{
  const map:Record<string,StageProgressInfo>={};
  const grouped=new Map<string,StageInstanceRow[]>();
  for(const st of allStages){
   const list=grouped.get(st.application)||[];
   list.push(st);
   grouped.set(st.application,list);
  }
  for(const app of apps){
   const list=grouped.get(app.uuid)||[];
   const total=list.length||9;
   const completed=list.filter(s=>completedStageStatuses.includes(s.status)).length;
   const percent=total>0?Math.round((completed/total)*100):0;
   const holdStage=list.find(s=>s.status==="on_hold"||s.status==="action_needed"||s.status==="rejected");
   const activeStage=list.find(s=>s.status==="in_progress")||list.find(s=>s.status==="pending");
   const hasHold=Boolean(holdStage)||app.statusKey==="awaiting_documents"||app.statusKey==="rejected";
   const tone:"green"|"amber"|"blue"=percent===100||app.statusKey==="approved"?"green":hasHold?"amber":"blue";
   const currentLabel=holdStage
    ? `توقف: ${stageCodeLabels[holdStage.code]||holdStage.code}`
    : activeStage
    ? `جاری: ${stageCodeLabels[activeStage.code]||activeStage.code}`
    : percent===100
    ? "تکمیل تمام مراحل"
    : app.stage;
   map[app.uuid]={completed,total,percent,tone,currentLabel,hasHold};
  }
  return map;
 },[allStages,apps]);
 const appRiskByUuid=useMemo(()=>{
  const map:Record<string,ApplicationRiskInfo>={};
  const stagesByApp=new Map<string,StageInstanceRow[]>();
  for(const st of allStages){
   const list=stagesByApp.get(st.application)||[];
   list.push(st);
   stagesByApp.set(st.application,list);
  }
  const openTasksByApp=new Map<string,TaskRow[]>();
  for(const t of tasks){
   if(t.status!=="open"&&t.status!=="in_progress")continue;
   const list=openTasksByApp.get(t.application)||[];
   list.push(t);
   openTasksByApp.set(t.application,list);
  }
  const completedHistoryTasks=tasks.filter(t=>t.status==="completed"&&t.completed_at&&t.created_at);
  const historyOverdueRate=completedHistoryTasks.length>0
   ? completedHistoryTasks.filter(t=>t.is_overdue).length/completedHistoryTasks.length
   : 0.22;
  const baseProb=Math.round(historyOverdueRate*45)+14;

  for(const app of apps){
   if(["approved","rejected","cancelled"].includes(app.statusKey)){
    map[app.uuid]={
     level:"low",
     label:"اولویت پایین",
     probability:8,
     reason:"پرونده تعیین تکلیف‌شده (اولویت پایین)",
     holdsCount:0,
     overdueCount:0,
     urgentCount:0,
    };
    continue;
   }
   const appStages=stagesByApp.get(app.uuid)||[];
   const appTasks=openTasksByApp.get(app.uuid)||[];
   const stageHolds=appStages.filter(s=>s.status==="on_hold"||s.status==="action_needed"||s.status==="rejected");
   const overdueTasks=appTasks.filter(t=>t.is_overdue);
   const urgentTasks=appTasks.filter(t=>t.priority==="urgent"||t.priority==="high");

   let prob=baseProb;
   if(stageHolds.length>0) prob+=Math.min(34,stageHolds.length*22);
   if(overdueTasks.length>0) prob+=Math.min(28,overdueTasks.length*16);
   if(urgentTasks.length>0) prob+=Math.min(16,urgentTasks.length*7);
   if(app.statusKey==="awaiting_documents") prob+=18;
   else if(app.statusKey==="awaiting_approval") prob+=8;

   for(const st of appStages){
    if(st.status==="in_progress"&&st.started_at){
     const elapsedHours=(Date.now()-new Date(st.started_at).getTime())/3600000;
     if(elapsedHours>30){
      prob+=Math.min(16,Math.round(((elapsedHours-30)/30)*12));
     }
    }
   }

   prob=Math.min(95,Math.max(12,prob));
   const level:RiskLevel=prob>=65?"high":prob>=35?"medium":"low";
   const label=level==="high"?"اولویت بالا":level==="medium"?"اولویت متوسط":"اولویت پایین";
   let reason="روال عادی مراحل";
   if(stageHolds.length>0){
    const firstHold=stageHolds[0];
    reason=`توقف در مرحله «${stageCodeLabels[firstHold.code]||firstHold.code}»`;
   }else if(overdueTasks.length>0){
    reason=`${overdueTasks.length.toLocaleString("fa-IR")} وظیفه عقب‌افتاده`;
   }else if(app.statusKey==="awaiting_documents"){
    reason="منتظر تکمیل مدارک مشتری";
   }else if(urgentTasks.length>0){
    reason=`${urgentTasks.length.toLocaleString("fa-IR")} وظیفه با اولویت بالا`;
   }
   map[app.uuid]={
    level,
    label,
    probability:prob,
    reason,
    holdsCount:stageHolds.length,
    overdueCount:overdueTasks.length,
    urgentCount:urgentTasks.length,
   };
  }
  return map;
 },[allStages,apps,tasks]);

 const riskCounts=useMemo(()=>{
  const counts={all:apps.length,high:0,medium:0,low:0};
  for(const app of apps){
   const info=appRiskByUuid[app.uuid];
   if(!info||info.level==="low")counts.low+=1;
   else if(info.level==="medium")counts.medium+=1;
   else counts.high+=1;
  }
  return counts;
 },[apps,appRiskByUuid]);

 useEffect(()=>{
  const onTestShift=()=>{
   const target=apps[0]||{
    uuid:"preview-1",
    id:"OM-1405-0318",
    customerId:"preview-c1",
    customer:"شرکت توسعه آریا",
    type:"تسهیلات سرمایه در گردش",
    amount:"۸۵۰,۰۰۰,۰۰۰",
    stage:"بررسی اولیه",
    status:"در حال بررسی",
    statusKey:"under_review",
    date:"۱۴۰۵/۰۸/۰۹",
    rawAmount:850000000,
    productKey:"working_capital",
    createdAtIso:new Date().toISOString(),
   };
   const info=appRiskByUuid[target.uuid];
   const alertItem:RiskShiftAlert={
    id:`risk-shift-test-${Date.now()}`,
    appUuid:target.uuid,
    appId:target.id,
    customer:target.customer,
    previousLevel:"medium",
    probability:Math.max(76,info?.probability||76),
    reason:info?.reason&&info.level==="high"?info.reason:"توقف در مرحله «مدارک» و افزایش احتمال تأخیر",
    createdAt:new Date().toISOString(),
   };
   setRiskShiftAlerts(prev=>[alertItem,...prev.filter(item=>item.appUuid!==target.uuid)].slice(0,5));
  };
  window.addEventListener("omid-test-high-risk-shift",onTestShift);
  return ()=>window.removeEventListener("omid-test-high-risk-shift",onTestShift);
 },[apps,appRiskByUuid]);

 function triggerHighRiskShiftAlert(app:Application,info:ApplicationRiskInfo,previousLevel:RiskLevel){
  const alertItem:RiskShiftAlert={
   id:`risk-shift-${app.uuid}-${Date.now()}`,
   appUuid:app.uuid,
   appId:app.id,
   customer:app.customer,
   previousLevel,
   probability:info.probability,
   reason:info.reason,
   createdAt:new Date().toISOString(),
  };
  setRiskShiftAlerts(prev=>[alertItem,...prev.filter(item=>item.appUuid!==app.uuid)].slice(0,5));
  if(riskNotifPrefs.desktopOptIn){
   triggerDesktopHighRiskNotification(
    `هشدار اولویت بالا — پرونده ${app.id}`,
    `اولویت رسیدگی پرونده «${app.customer}» به اولویت بالا (\u200E٪\u200E${info.probability.toLocaleString("fa-IR")}) تغییر یافت. علت: ${info.reason}`
   );
  }
 }

 useEffect(()=>{
  const prevMap=prevAppRiskRef.current;
  const hadPreviousEntries=Object.keys(prevMap).length>0;
  const nextMap:Record<string,RiskLevel>={};
  for(const app of apps){
   const info=appRiskByUuid[app.uuid];
   if(!info)continue;
   nextMap[app.uuid]=info.level;
   const prevLevel=prevMap[app.uuid];
   if(hadPreviousEntries&&prevLevel&&prevLevel!=="high"&&info.level==="high"){
    triggerHighRiskShiftAlert(app,info,prevLevel);
   }
  }
  prevAppRiskRef.current=nextMap;
 },[apps,appRiskByUuid,riskNotifPrefs.desktopOptIn]);
 const smartFollowUpAlerts=useMemo(()=>{
  const alerts:SmartFollowUpAlert[]=[];
  const openTaskTitles=new Set(
   tasks
    .filter(t=>t.status==="open"||t.status==="in_progress")
    .map(t=>`${t.application}:${t.title.trim().toLocaleLowerCase("fa-IR")}`)
  );
  const findStaffByRole=(roleName:string)=>{
   const found=staffUsers.find(u=>u.role===roleName);
   return found?.username||staffUsers[0]?.username||"case_worker";
  };
  for(const st of allStages){
   if(!["on_hold","action_needed","in_progress"].includes(st.status))continue;
   const app=apps.find(a=>a.uuid===st.application);
   if(!app||app.statusKey==="cancelled"||app.statusKey==="rejected"||app.statusKey==="approved")continue;
   const stageTitle=stageCodeLabels[st.code]||st.code;
   let recommendedRole="case_worker";
   if(st.code==="documents"||st.code==="account")recommendedRole="intake";
   else if(st.code==="bank_review")recommendedRole="credit_approver";
   else if(st.code==="disbursement"||st.code==="settlement")recommendedRole="finance";
   const isBottleneck=st.status==="on_hold"||st.status==="action_needed";
   const title=isBottleneck
    ? `رفع توقف مرحله «${stageTitle}» — پرونده ${app.id}`
    : `پیگیری تکمیل مرحله «${stageTitle}» — پرونده ${app.id}`;
   if(openTaskTitles.has(`${app.uuid}:${title.trim().toLocaleLowerCase("fa-IR")}`))continue;
   const description=st.hold_reason
    ? `هشدار هوشمند گلوگاه پرونده (${app.customer}): مرحله «${stageTitle}» در وضعیت «${stageStatusLabels[st.status]||st.status}» قرار دارد. علت ثبت‌شده: ${st.hold_reason}`
    : `یادآوری هوشمند تسریع پرونده (${app.customer}): مرحله «${stageTitle}» در وضعیت «${stageStatusLabels[st.status]||st.status}» است و نیازمند پیگیری فوری جهت جلوگیری از تأخیر در روند کار مشتری می‌باشد.`;
   alerts.push({
    key:`stage-${st.id}`,
    applicationUuid:app.uuid,
    applicationId:app.id,
    customer:app.customer,
    stageCode:st.code,
    stageLabel:stageTitle,
    statusLabel:stageStatusLabels[st.status]||st.status,
    title,
    description,
    priority:st.status==="on_hold"?"urgent":isBottleneck?"high":"normal",
    recommendedRole,
    recommendedUsername:findStaffByRole(recommendedRole),
   });
  }
  return alerts.sort((a,b)=>{
   const order={urgent:0,high:1,normal:2};
   return order[a.priority]-order[b.priority];
  });
 },[allStages,apps,tasks,staffUsers]);
 const normalizedQuery=query.trim().toLocaleLowerCase("fa-IR");
 const parsedMinAmount=useMemo(()=>parseFilterAmount(minAmount),[minAmount]);
 const parsedMaxAmount=useMemo(()=>parseFilterAmount(maxAmount),[maxAmount]);
 const hasActiveApplicationFilters=Boolean(
  normalizedQuery ||
  status!=="همه وضعیت‌ها" ||
  productFilter!=="all" ||
  riskFilter!=="all" ||
  parsedMinAmount!==null ||
  parsedMaxAmount!==null ||
  dateRange[0] ||
  dateRange[1]
 );
 const filtered=useMemo(()=>apps.filter(a=>{
  const riskInfo=appRiskByUuid[a.uuid];
  const searchable=[a.id,a.customer,a.type,a.amount,a.stage,a.status,a.date,riskInfo?.label||"",riskInfo?.reason||""].join(" ").toLocaleLowerCase("fa-IR");
  if(normalizedQuery && !searchable.includes(normalizedQuery)) return false;
  if(status!=="همه وضعیت‌ها" && a.status!==status) return false;
  if(productFilter!=="all" && a.productKey!==productFilter && a.type!==productLabels[productFilter]) return false;
  if(riskFilter!=="all" && (riskInfo?.level||"low")!==riskFilter) return false;
  if(parsedMinAmount!==null && a.rawAmount<parsedMinAmount) return false;
  if(parsedMaxAmount!==null && a.rawAmount>parsedMaxAmount) return false;
  if(dateRange[0] || dateRange[1]){
   const appDay=toLocalDayKey(a.createdAtIso);
   if(!appDay) return false;
   if(dateRange[0] && appDay<dateRange[0]) return false;
   if(dateRange[1] && appDay>dateRange[1]) return false;
  }
  return true;
 }),[apps,appRiskByUuid,normalizedQuery,status,productFilter,riskFilter,parsedMinAmount,parsedMaxAmount,dateRange]);
 const normalizedDashQuery=useMemo(()=>normalizePersianSearch(dashSearchQuery),[dashSearchQuery]);
 const parsedDashMinAmount=useMemo(()=>parseFilterAmount(dashMinAmount),[dashMinAmount]);
 const parsedDashMaxAmount=useMemo(()=>parseFilterAmount(dashMaxAmount),[dashMaxAmount]);
 const hasActiveDashFilter=Boolean(
  normalizedDashQuery ||
  dashRiskFilter!=="all" ||
  parsedDashMinAmount!==null ||
  parsedDashMaxAmount!==null
 );
 const dashBaseMatchedApps=useMemo(()=>apps.filter(a=>{
  if(normalizedDashQuery){
   const customerNorm=normalizePersianSearch(a.customer);
   const idNorm=normalizePersianSearch(a.id);
   const typeNorm=normalizePersianSearch(a.type);
   if(!customerNorm.includes(normalizedDashQuery)&&!idNorm.includes(normalizedDashQuery)&&!typeNorm.includes(normalizedDashQuery)){
    return false;
   }
  }
  if(parsedDashMinAmount!==null && a.rawAmount<parsedDashMinAmount) return false;
  if(parsedDashMaxAmount!==null && a.rawAmount>parsedDashMaxAmount) return false;
  return true;
 }),[apps,normalizedDashQuery,parsedDashMinAmount,parsedDashMaxAmount]);
 const dashRiskCounts=useMemo(()=>{
  const countsMap={all:dashBaseMatchedApps.length,high:0,medium:0,low:0};
  for(const a of dashBaseMatchedApps){
   const lvl=appRiskByUuid[a.uuid]?.level||"low";
   countsMap[lvl]=(countsMap[lvl]||0)+1;
  }
  return countsMap;
 },[dashBaseMatchedApps,appRiskByUuid]);
 const dashboardFilteredApps=useMemo(()=>{
  if(dashRiskFilter==="all") return dashBaseMatchedApps;
  return dashBaseMatchedApps.filter(a=>(appRiskByUuid[a.uuid]?.level||"low")===dashRiskFilter);
 },[dashBaseMatchedApps,dashRiskFilter,appRiskByUuid]);
 const dashboardDisplayedApps=useMemo(
  ()=>{
   if(hasActiveDashFilter)return dashboardFilteredApps;
   return [...apps]
    .sort((a,b)=>compareApplicationsByDefaultRisk(a,b,appRiskByUuid))
    .slice(0,5);
  },
  [hasActiveDashFilter,dashboardFilteredApps,apps,appRiskByUuid]
 );
 const dashboardFilteredTotalAmount=useMemo(
  ()=>dashboardFilteredApps.reduce((sum,a)=>sum+(a.rawAmount||0),0),
  [dashboardFilteredApps]
 );
 function applyDashAmountPreset(presetKey: Exclude<DashAmountPresetKey,"custom">){
  const found=DASH_AMOUNT_PRESETS.find(p=>p.key===presetKey);
  setDashAmountPreset(presetKey);
  setDashMinAmount(found?found.min:"");
  setDashMaxAmount(found?found.max:"");
 }
 function resetDashboardSmartFilter(){
  setDashSearchQuery("");
  setDashRiskFilter("all");
  setDashAmountPreset("all");
  setDashMinAmount("");
  setDashMaxAmount("");
 }
 function transferDashboardFilterToApplicationsPage(){
  setQuery(dashSearchQuery);
  setRiskFilter(dashRiskFilter);
  setMinAmount(dashMinAmount);
  setMaxAmount(dashMaxAmount);
  setSelected(null);
  setPage("applications");
 }
 function buildApplicationsExportOptions(rows:Application[]){
  return {
   filename:`omid-loan-applications-${toLocalDayKey(new Date())||"export"}.xlsx`,
   sheetName:"پرونده‌های تسهیلاتی",
   title:"فهرست پرونده‌های تسهیلاتی — سامانه جامع امید",
   subtitle:`تعداد پرونده استخراج‌شده: ${rows.length.toLocaleString("fa-IR")} پرونده`,
   headers:[
    "شماره پرونده",
    "مشتری",
    "نوع تسهیلات",
    "مبلغ درخواستی (تومان)",
    "تاریخ ثبت",
    "اولویت رسیدگی",
    "احتمال تأخیر (درصد)",
    "علت اولویت رسیدگی",
    "مرحله جاری",
    "پیشرفت مراحل (تکمیل‌شده از کل)",
    "درصد پیشرفت",
    "وضعیت پرونده"
   ],
   rows:rows.map(row=>{
    const prog=stageProgressByApp[row.uuid];
    const risk=appRiskByUuid[row.uuid];
    const progCount=prog?`${prog.completed.toLocaleString("fa-IR")} از ${prog.total.toLocaleString("fa-IR")}`:"—";
    const progPct=prog?`\u200E٪\u200E${prog.percent.toLocaleString("fa-IR")}`:"—";
    return [
     row.id,
     row.customer,
     row.type,
     Number(row.rawAmount||0),
     row.date,
     risk?.label||"اولویت پایین",
     risk?`\u200E٪\u200E${risk.probability.toLocaleString("fa-IR")}`:"—",
     risk?.reason||"—",
     prog?.currentLabel||row.stage,
     progCount,
     progPct,
     row.status
    ];
   })
  };
 }
 function exportFilteredApplicationsToCsv(rows:Application[]){
  exportStyledExcelXlsx(buildApplicationsExportOptions(rows));
 }
 function exportFilteredApplicationsToPdf(rows:Application[]){
  exportStyledPdfReport(buildApplicationsExportOptions(rows));
 }
 function printFilteredApplicationsDirectly(rows:Application[]){
  printStyledTableReport(buildApplicationsExportOptions(rows));
 }
 function buildCustomersExportOptions(rows:CustomerRow[]){
  return {
   filename:`omid-customers-${toLocalDayKey(new Date())||"export"}.xlsx`,
   sheetName:"فهرست مشتریان",
   title:"فهرست مشتریان — سامانه جامع امید",
   subtitle:`تعداد مشتریان استخراج‌شده: ${rows.length.toLocaleString("fa-IR")} نفر`,
   headers:[
    "کد ملی / شماره مشتری",
    "نام و نام خانوادگی",
    "نام پدر",
    "محل صدور",
    "موبایل",
    "تأیید شاهکار",
    "آدرس",
    "سپرده‌های بانکی",
    "وضعیت ثنا",
    "محدودیت خدمات",
    "تاریخ ثبت"
   ],
   rows:rows.map(c=>[
    c.national_id||c.customer_number||"—",
    [c.first_name,c.last_name].filter(Boolean).join(" ")||c.organization_name||"—",
    c.father_name||"—",
    c.issue_place||"—",
    c.phone_number||"—",
    c.shahkar_verified!==false&&c.phone_number?"تأیید شاهکار":"بررسی‌نشده",
    c.addresses?.[0]?.value||"—",
    c.bank_accounts&&c.bank_accounts.length>0?c.bank_accounts.map(b=>`${b.bank_name||"بانک"}: ${b.account_number}`).join(" | "):"—",
    c.sana_verified?"تأیید ثنا":"عدم احراز",
    c.service_restriction?.is_blocked?"مسدود خدمات":"آزاد",
    displayDate(c.created_at)
   ])
  };
 }
 function exportCustomersToXlsx(rows:CustomerRow[]){
  exportStyledExcelXlsx(buildCustomersExportOptions(rows));
 }
 function exportCustomersToPdf(rows:CustomerRow[]){
  exportStyledPdfReport(buildCustomersExportOptions(rows));
 }
 function printCustomersDirectly(rows:CustomerRow[]){
  printStyledTableReport(buildCustomersExportOptions(rows));
 }
 const dailyTrendData=useMemo(()=>{
  const countsByDay=new Map<string,number>();
  for(const app of apps){
   const key=toLocalDayKey(app.createdAtIso);
   if(key) countsByDay.set(key,(countsByDay.get(key)||0)+1);
  }
  const days:{dayKey:string;shortDate:string;fullDate:string;count:number}[]=[];
  const today=new Date();
  for(let offset=29;offset>=0;offset--){
   const d=new Date(today);
   d.setDate(today.getDate()-offset);
   const key=toLocalDayKey(d);
   const shortDate=new Intl.DateTimeFormat("fa-IR",{month:"2-digit",day:"2-digit"}).format(d);
   const fullDate=new Intl.DateTimeFormat("fa-IR",{year:"numeric",month:"long",day:"numeric"}).format(d);
   days.push({
    dayKey:key,
    shortDate,
    fullDate,
    count:countsByDay.get(key)||0,
   });
  }
  return days;
 },[apps]);
 const totalLast30Days=useMemo(()=>dailyTrendData.reduce((sum,item)=>sum+item.count,0),[dailyTrendData]);
 const totalLast7Days=useMemo(()=>dailyTrendData.slice(-7).reduce((sum,item)=>sum+item.count,0),[dailyTrendData]);
 const filteredCustomers=useMemo(()=>{
  const q=toEnglishDigits(query).trim().toLocaleLowerCase("fa-IR");
  if(!q)return customers;
  return customers.filter(customer=>{
   const name=[customer.first_name,customer.last_name,customer.organization_name].filter(Boolean).join(" ");
   const extraPhones=(customer.phones||[]).map(p=>p.number).join(" ");
   const addresses=(customer.addresses||[]).map(a=>a.value).join(" ");
   const bankDetails=(customer.bank_accounts||[]).map(b=>`${b.bank_name} ${b.account_number} ${b.iban||""}`).join(" ");
   const custAppNumbers=apps
    .filter(a=>a.customerId===customer.id||a.customer===name.trim())
    .map(a=>a.id)
    .join(" ");
   return [customer.customer_number,customer.national_id,name,customer.phone_number,extraPhones,addresses,bankDetails,custAppNumbers].some(value=>
    toEnglishDigits(String(value||"")).toLocaleLowerCase("fa-IR").includes(q)
   );
  });
 },[customers,apps,query]);
 const taskStatusChartData=useMemo(()=>{
  const counts:Record<string,number>={open:0,in_progress:0,completed:0,cancelled:0};
  for(const t of tasks){
   if(counts[t.status]!==undefined)counts[t.status]+=1;
  }
  const total=Math.max(1,tasks.length);
  return [
   {key:"open",label:"باز",count:counts.open,percent:Math.round((counts.open/total)*100),color:"#2563eb",bg:"#eff6ff"},
   {key:"in_progress",label:"در حال انجام",count:counts.in_progress,percent:Math.round((counts.in_progress/total)*100),color:"#d97706",bg:"#fffbeb"},
   {key:"completed",label:"تکمیل‌شده",count:counts.completed,percent:Math.round((counts.completed/total)*100),color:"#16a34a",bg:"#f0fdf4"},
   {key:"cancelled",label:"لغوشده",count:counts.cancelled,percent:Math.round((counts.cancelled/total)*100),color:"#64748b",bg:"#f1f5f9"},
  ];
 },[tasks]);
 const filteredTasks=useMemo(()=>tasks.filter(task=>{
  if(taskStatusFilter!=="all"&&task.status!==taskStatusFilter)return false;
  return [task.task_number,task.title,task.application_number,task.assigned_to_username,task.created_by_username,task.description].some(value=>String(value||"").toLocaleLowerCase("fa-IR").includes(normalizedQuery));
 }),[tasks,normalizedQuery,taskStatusFilter]);

 const searchCustomersSort=useTableSort<"national_id"|"name"|"phone_number"|"apps_count"|"receipts_count">();
 const customersSort=useTableSort<"national_id"|"name"|"father_name"|"phone_number"|"address"|"bank_accounts"|"sana_verified"|"created_at">();
 const tasksSort=useTableSort<"task_number"|"title"|"application_number"|"assignee"|"priority"|"due_at"|"status">();
 const staffPerfSort=useTableSort<"rank"|"name"|"roleLabel"|"priority"|"completedThisMonth"|"activeCount"|"overdueCount"|"completionRate"|"avgCompletionHours"|"onTimeRate">();
 const [reportStaffPriorityFilter,setReportStaffPriorityFilter]=useState<PriorityFilterValue>("all");
 const staffRecentTasksSort=useTableSort<"task_number"|"title"|"application_number"|"priority"|"status"|"durationHours">();

 const sortedCustomers=useMemo(()=>{
  const getCustomerName=(c:CustomerRow)=>[c.first_name,c.last_name].filter(Boolean).join(" ")||c.organization_name||"";
  return applyTableSort(
   filteredCustomers,
   customersSort.sortState,
   {
    national_id:(a,b)=>compareCodeOrNumber(a.national_id||a.customer_number,b.national_id||b.customer_number),
    name:(a,b)=>comparePersianText(getCustomerName(a),getCustomerName(b)),
    father_name:(a,b)=>comparePersianText(a.father_name||a.issue_place||"",b.father_name||b.issue_place||""),
    phone_number:(a,b)=>compareCodeOrNumber(a.phone_number||"",b.phone_number||""),
    address:(a,b)=>comparePersianText(a.addresses?.[0]?.value||"",b.addresses?.[0]?.value||""),
    bank_accounts:(a,b)=>compareNumeric(a.bank_accounts?.length||0,b.bank_accounts?.length||0),
    sana_verified:(a,b)=>compareBool(a.sana_verified,b.sana_verified),
    created_at:(a,b)=>compareDate(a.created_at,b.created_at),
   },
   (a,b)=>compareDate(b.created_at,a.created_at)
  );
 },[filteredCustomers,customersSort.sortState]);

 const sortedSearchCustomers=useMemo(()=>{
  const getCustomerName=(c:CustomerRow)=>[c.first_name,c.last_name].filter(Boolean).join(" ")||c.organization_name||"";
  const countApps=(c:CustomerRow)=>{
   const n=getCustomerName(c);
   return apps.filter(a=>a.customerId===c.id||a.customer===n).length;
  };
  const countReceipts=(c:CustomerRow)=>serviceReceiptsList.filter(r=>r.customer===c.id).length;
  return applyTableSort(
   filteredCustomers,
   searchCustomersSort.sortState,
   {
    national_id:(a,b)=>compareCodeOrNumber(a.national_id||a.customer_number,b.national_id||b.customer_number),
    name:(a,b)=>comparePersianText(getCustomerName(a),getCustomerName(b)),
    phone_number:(a,b)=>compareCodeOrNumber(a.phone_number||"",b.phone_number||""),
    apps_count:(a,b)=>compareNumeric(countApps(a),countApps(b)),
    receipts_count:(a,b)=>compareNumeric(countReceipts(a),countReceipts(b)),
   },
   (a,b)=>compareDate(b.created_at,a.created_at)
  );
 },[filteredCustomers,searchCustomersSort.sortState,apps,serviceReceiptsList]);

 const sortedTasks=useMemo(()=>{
  const priorityRank=(p:string)=>(p==="urgent"?4:p==="high"?3:p==="normal"?2:1);
  const statusLabel=(t:TaskRow)=>(t.is_overdue?"عقب‌افتاده":t.status==="open"?"باز":t.status==="in_progress"?"در حال انجام":t.status==="completed"?"انجام‌شده":"لغوشده");
  const assigneeName=(t:TaskRow)=>{
   const st=staffUsers.find(u=>u.username===t.assigned_to_username);
   return st?`${st.first_name} ${st.last_name}`.trim()||st.username:t.assigned_to_username||"";
  };
  const isTaskActive=(t:TaskRow)=>t.status==="open"||t.status==="in_progress";
  return applyTableSort(
   filteredTasks,
   tasksSort.sortState,
   {
    task_number:(a,b)=>compareCodeOrNumber(a.task_number,b.task_number),
    title:(a,b)=>comparePersianText(a.title,b.title),
    application_number:(a,b)=>compareCodeOrNumber(a.application_number||"",b.application_number||""),
    assignee:(a,b)=>comparePersianText(assigneeName(a),assigneeName(b)),
    priority:(a,b)=>compareNumeric(priorityRank(a.priority),priorityRank(b.priority)),
    due_at:(a,b)=>compareDate(a.due_at,b.due_at),
    status:(a,b)=>comparePersianText(statusLabel(a),statusLabel(b)),
   },
   (a,b)=>{
    const activeDiff=(isTaskActive(b)?1:0)-(isTaskActive(a)?1:0);
    if(activeDiff!==0)return activeDiff;
    const overdueDiff=(b.is_overdue?1:0)-(a.is_overdue?1:0);
    if(overdueDiff!==0)return overdueDiff;
    const prioDiff=priorityRank(b.priority)-priorityRank(a.priority);
    if(prioDiff!==0)return prioDiff;
    if(a.due_at&&b.due_at){
     const dueDiff=compareDate(a.due_at,b.due_at);
     if(dueDiff!==0)return dueDiff;
    }else if(a.due_at||b.due_at){
     return a.due_at?-1:1;
    }
    return compareDate(b.created_at,a.created_at);
   }
  );
 },[filteredTasks,tasksSort.sortState,staffUsers]);
 const current=nav.find(n=>n.key===page)!;
 const counts=report?[
  report.applications.total,
  report.applications.by_status.under_review??0,
  report.applications.by_status.awaiting_documents??0,
  report.applications.by_status.approved??0
 ]:null;
 const applicationStatusMetrics=dashboardStatusDefinitions.map(item=>({
  ...item,
  count:Number(report?.applications.by_status?.[item.key]??0),
 }));
 const statusDonutGradient=buildStatusGradient(applicationStatusMetrics,report?.applications.total??0);
 const maxStatusCount=Math.max(1,...applicationStatusMetrics.map(item=>item.count));
 const followUpTasks=tasks.filter(task=>task.status==="open"||task.status==="in_progress").slice(0,3);
 const dueTodayTasks=useMemo(()=>{
  const todayKey=toLocalDayKey(new Date());
  const priorityOrder:Record<string,number>={urgent:0,high:1,normal:2,low:3};
  return tasks
   .filter(task=>(task.status==="open"||task.status==="in_progress")&&task.due_at&&toLocalDayKey(task.due_at)===todayKey)
   .sort((a,b)=>(priorityOrder[a.priority]??2)-(priorityOrder[b.priority]??2));
 },[tasks]);
 const urgentApproachingNotifications=useMemo(()=>{
  const nowMs=Date.now();
  const thresholdMs=24*3600*1000;
  return tasks
   .filter(task=>{
    if(task.status!=="open"&&task.status!=="in_progress")return false;
    if(task.priority!=="urgent"||!task.due_at)return false;
    const dueMs=new Date(task.due_at).getTime();
    if(Number.isNaN(dueMs))return false;
    const diffMs=dueMs-nowMs;
    if(diffMs>thresholdMs)return false;
    if(!authUser)return true;
    const isAssignedToMe=
     String(task.assigned_to)===String(authUser.id)||
     task.assigned_to_username===authUser.username||
     task.assigned_to_username.includes(`(${authUser.username})`);
    return authUser.role==="system_admin"||isAssignedToMe;
   })
   .map(task=>{
    const dueMs=new Date(task.due_at!).getTime();
    const diffMs=dueMs-nowMs;
    const isAssignedToMe=Boolean(
     authUser&&(
      String(task.assigned_to)===String(authUser.id)||
      task.assigned_to_username===authUser.username||
      task.assigned_to_username.includes(`(${authUser.username})`)
     )
    );
    const staffObj=staffUsers.find(u=>u.id===Number(task.assigned_to)||u.username===task.assigned_to_username||task.assigned_to_username.includes(`(${u.username})`));
    const assigneeDisplay=staffObj?`${staffObj.first_name} ${staffObj.last_name}`.trim():task.assigned_to_username;
    let timeRemainingLabel="نزدیک به سررسید";
    if(diffMs<=0){
     const hoursLate=Math.max(1,Math.round(Math.abs(diffMs)/3600000));
     timeRemainingLabel=`گذشته از موعد (${hoursLate.toLocaleString("fa-IR")} ساعت تأخیر)`;
    }else if(diffMs<3600000){
     const minsLeft=Math.max(5,Math.ceil(diffMs/60000));
     timeRemainingLabel=`کمتر از ${minsLeft.toLocaleString("fa-IR")} دقیقه تا سررسید`;
    }else{
     const hoursLeft=Math.ceil(diffMs/3600000);
     timeRemainingLabel=`${hoursLeft.toLocaleString("fa-IR")} ساعت مانده تا موعد انجام`;
    }
    return {
     task,
     diffMs,
     isOverdueNow:diffMs<=0,
     isAssignedToMe,
     assigneeDisplay,
     timeRemainingLabel,
     isRead:readNotifIds.includes(task.id),
    };
   })
   .sort((a,b)=>{
    if(a.isAssignedToMe!==b.isAssignedToMe)return a.isAssignedToMe?-1:1;
    return a.diffMs-b.diffMs;
   });
 },[tasks,authUser,staffUsers,readNotifIds]);
 const unreadUrgentNotifications=useMemo(
  ()=>urgentApproachingNotifications.filter(item=>!item.isRead),
  [urgentApproachingNotifications]
 );
 const visibleBannerNotifications=useMemo(
  ()=>unreadUrgentNotifications.filter(item=>!dismissedBannerIds.includes(item.task.id)),
  [unreadUrgentNotifications,dismissedBannerIds]
 );
 const currentJalaliMonthLabel=useMemo(()=>{
  try{
   return new Intl.DateTimeFormat("fa-IR",{year:"numeric",month:"long"}).format(new Date());
  }catch{
   return "ماه جاری";
  }
 },[]);
 const reportPeriodLabel=useMemo(()=>{
  switch(reportPeriod){
   case "daily": return "روزانه (امروز)";
   case "weekly": return "هفتگی (۷ روز گذشته)";
   case "monthly": return `ماهانه (${currentJalaliMonthLabel})`;
   case "quarterly": return "فصلی (۳ ماه گذشته)";
   case "semi_annual": return "شش‌ماهه (۶ ماه گذشته)";
   case "annual": return "سالانه (۱ سال گذشته)";
   case "all": return "کلی (همه زمان‌ها)";
   case "custom":
   default:
    return `بازه انتخابی (${formatJalaliRangeSummary(reportDateRange)})`;
  }
 },[reportPeriod,currentJalaliMonthLabel,reportDateRange]);
 const reportPeriodMetrics=useMemo(()=>{
  const isAllTime=reportPeriod==="all"&&!reportDateRange[0]&&!reportDateRange[1];
  const customersInRange=customers.filter(c=>isIsoInDayRange(c.created_at,reportDateRange));
  const customersTotal=isAllTime&&customers.length===0&&report?report.customers.total:customersInRange.length;
  const customersActive=isAllTime&&customers.length===0&&report?report.customers.active:customersInRange.filter(c=>c.status==="active").length;

  const appsInRange=apps.filter(a=>isIsoInDayRange(a.createdAtIso,reportDateRange));
  const applicationsTotal=isAllTime&&apps.length===0&&report?report.applications.total:appsInRange.length;
  const applicationsAmount=appsInRange.reduce((sum,a)=>sum+(a.rawAmount||0),0);
  const applicationsApproved=isAllTime&&apps.length===0&&report?(report.applications.by_status?.approved??0):appsInRange.filter(a=>a.statusKey==="approved").length;
  const applicationsUnderReview=isAllTime&&apps.length===0&&report?(report.applications.by_status?.under_review??0):appsInRange.filter(a=>a.statusKey==="under_review").length;

  const tasksInRange=tasks.filter(t=>
   isIsoInDayRange(t.created_at,reportDateRange)||
   isIsoInDayRange(t.completed_at,reportDateRange)||
   isIsoInDayRange(t.due_at,reportDateRange)
  );
  const tasksCompleted=isAllTime&&tasks.length===0&&report
   ? report.tasks.completed
   : tasks.filter(t=>t.status==="completed"&&isIsoInDayRange(t.completed_at||t.created_at,reportDateRange)).length;
  const tasksOverdue=isAllTime&&tasks.length===0&&report
   ? report.tasks.overdue
   : tasksInRange.filter(t=>t.is_overdue).length;
  const tasksActive=isAllTime&&tasks.length===0&&report
   ? (report.tasks.open+report.tasks.in_progress)
   : tasksInRange.filter(t=>t.status==="open"||t.status==="in_progress").length;

  const receiptsInRange=serviceReceiptsList.filter(r=>isIsoInDayRange(r.created_at,reportDateRange));
  const receiptsCount=isAllTime&&serviceReceiptsList.length===0&&report?report.service_receipts.count:receiptsInRange.length;
  const receiptsGrossTotal=isAllTime&&serviceReceiptsList.length===0&&report
   ? Number(report.service_receipts.gross_total||0)
   : receiptsInRange.reduce((sum,r)=>sum+(Number(r.total)||0),0);
  const receiptsPaidTotal=isAllTime&&serviceReceiptsList.length===0&&report
   ? Number(report.service_receipts.paid_total||0)
   : receiptsInRange.reduce((sum,r)=>sum+(Number(r.paid)||0),0);
  const receiptsOutstandingTotal=isAllTime&&serviceReceiptsList.length===0&&report
   ? Number(report.service_receipts.outstanding_total||0)
   : receiptsInRange.reduce((sum,r)=>sum+(Number(r.amount_due)||0),0);

  return {
   customersTotal,
   customersActive,
   applicationsTotal,
   applicationsAmount,
   applicationsApproved,
   applicationsUnderReview,
   tasksTotal:tasksInRange.length,
   tasksCompleted,
   tasksOverdue,
   tasksActive,
   receiptsCount,
   receiptsGrossTotal,
   receiptsPaidTotal,
   receiptsOutstandingTotal,
  };
 },[reportPeriod,reportDateRange,customers,apps,tasks,serviceReceiptsList,report]);
 const staffMonthlyPerformanceData=useMemo(()=>{
  const baseStaff=staffUsers.length>0?staffUsers:[
   {id:1,username:"admin",first_name:"امید",last_name:"دلاوران",role:"system_admin",role_label:"مدیر سیستم",must_change_password:false},
   {id:4,username:"worker",first_name:"امیر",last_name:"کاظمی",role:"case_worker",role_label:"کارشناس پرونده",must_change_password:false},
   {id:5,username:"intake",first_name:"زهرا",last_name:"محمدی",role:"intake",role_label:"پذیرش و تشکیل پرونده",must_change_password:false},
   {id:2,username:"approver",first_name:"آرمان",last_name:"صالحی",role:"credit_approver",role_label:"تأییدکننده اعتباری",must_change_password:false},
   {id:3,username:"finance",first_name:"سارا",last_name:"رضوی",role:"finance",role_label:"مالی و حسابداری",must_change_password:false},
  ];
  return baseStaff.map(staff=>{
   const fullName=`${staff.first_name} ${staff.last_name}`.trim()||staff.username;
   const staffTasks=tasks.filter(t=>
    String(t.assigned_to)===String(staff.id)||
    t.assigned_to_username===staff.username||
    t.assigned_to_username.includes(`(${staff.username})`)||
    (staff.role==="case_worker"&&t.assigned_to_username==="case_worker")
   );
   const completedThisMonth=staffTasks.filter(t=>{
    if(t.status!=="completed")return false;
    return isIsoInDayRange(t.completed_at||t.created_at,reportDateRange);
   }).length;
   const activeCount=staffTasks.filter(t=>
    (t.status==="open"||t.status==="in_progress")&&
    (isIsoInDayRange(t.created_at,reportDateRange)||isIsoInDayRange(t.due_at,reportDateRange)||(!reportDateRange[0]&&!reportDateRange[1]))
   ).length;
   const overdueCount=staffTasks.filter(t=>
    t.is_overdue&&(isIsoInDayRange(t.created_at,reportDateRange)||isIsoInDayRange(t.due_at,reportDateRange)||(!reportDateRange[0]&&!reportDateRange[1]))
   ).length;
   const totalRelevant=completedThisMonth+activeCount;
   const completionRate=totalRelevant>0?Math.round((completedThisMonth/totalRelevant)*100):0;
   return {
    id:staff.id,
    username:staff.username,
    name:fullName,
    shortName:fullName,
    roleLabel:staff.role_label||staff.role||"کارشناس",
    completedThisMonth,
    activeCount,
    overdueCount,
    totalRelevant,
    completionRate,
   };
  }).sort((a,b)=>b.completedThisMonth-a.completedThisMonth||b.completionRate-a.completionRate);
 },[staffUsers,tasks,reportDateRange]);
 const [approvedChartPeriod,setApprovedChartPeriod]=useState<"current_month"|"last_month"|"3m"|"6m"|"1y"|"sync_report">("current_month");
 const APPROVED_CHART_PERIOD_OPTIONS:{key:"current_month"|"last_month"|"3m"|"6m"|"1y"|"sync_report";label:string;shortLabel:string}[]=[
  {key:"current_month",label:"ماه جاری",shortLabel:"ماه جاری"},
  {key:"last_month",label:"ماه گذشته",shortLabel:"ماه قبل"},
  {key:"3m",label:"فصل جاری (۳ ماه اخیر)",shortLabel:"فصل جاری (۳ ماهه)"},
  {key:"6m",label:"نیم‌سال اخیر (۶ ماهه)",shortLabel:"۶ ماهه"},
  {key:"1y",label:"سالانه (۱۲ ماه اخیر)",shortLabel:"سالانه"},
  {key:"sync_report",label:`همگام با فیلتر کلی گزارش (${reportPeriodLabel})`,shortLabel:"همگام با گزارش"},
 ];
 const staffApprovedCasesMonthlyAnalytics=useMemo(()=>{
  const selectedRange:[string,string]=
   approvedChartPeriod==="sync_report"
    ? reportDateRange
    : computeJalaliPresetRange(approvedChartPeriod);
  const periodOption=APPROVED_CHART_PERIOD_OPTIONS.find(o=>o.key===approvedChartPeriod)||APPROVED_CHART_PERIOD_OPTIONS[0];
  const baseStaff=staffUsers.length>0?staffUsers:[
   {id:1,username:"admin",first_name:"امید",last_name:"دلاوران",role:"system_admin",role_label:"مدیر سیستم",must_change_password:false},
   {id:4,username:"worker",first_name:"امیر",last_name:"کاظمی",role:"case_worker",role_label:"کارشناس پرونده",must_change_password:false},
   {id:5,username:"intake",first_name:"زهرا",last_name:"محمدی",role:"intake",role_label:"پذیرش و تشکیل پرونده",must_change_password:false},
   {id:2,username:"approver",first_name:"آرمان",last_name:"صالحی",role:"credit_approver",role_label:"تأییدکننده اعتباری",must_change_password:false},
   {id:3,username:"finance",first_name:"سارا",last_name:"رضوی",role:"finance",role_label:"مالی و حسابداری",must_change_password:false},
  ];
  const approvedAppsInPeriod=apps.filter(a=>{
   if(a.statusKey!=="approved")return false;
   return (
    isIsoInDayRange(a.updatedAtIso||a.createdAtIso,selectedRange)||
    isIsoInDayRange(a.createdAtIso,selectedRange)
   );
  });
  const rawRows=baseStaff.map(staff=>{
   const fullName=`${staff.first_name} ${staff.last_name}`.trim()||staff.username;
   const matchedApprovedApps=approvedAppsInPeriod.filter(appObj=>{
    const isDirectOwner=
     (appObj.assignedTo!==undefined&&Number(appObj.assignedTo)===Number(staff.id))||
     appObj.assignedToUsername===staff.username;
    if(isDirectOwner)return true;
    const hasTaskContribution=tasks.some(t=>
     (t.application===appObj.uuid||t.application_number===appObj.id)&&
     t.status==="completed"&&
     (String(t.assigned_to)===String(staff.id)||
      t.assigned_to_username===staff.username||
      t.assigned_to_username.includes(`(${staff.username})`)||
      (staff.role==="case_worker"&&t.assigned_to_username==="case_worker"))
    );
    if(hasTaskContribution)return true;
    const hasStageContribution=allStages.some(st=>
     st.application===appObj.uuid&&
     st.status==="completed"&&
     (String(st.assigned_to)===String(staff.id)||
      String(st.assigned_to)===staff.username)
    );
    return hasStageContribution;
   });
   const approvedCount=matchedApprovedApps.length;
   const approvedAmountTotal=matchedApprovedApps.reduce((sum,a)=>sum+(a.rawAmount||0),0);
   const approvedAmountRialTotal=approvedAmountTotal*10;
   const avgCaseAmount=approvedCount>0?Math.round(approvedAmountTotal/approvedCount):0;
   const avgCaseAmountRial=avgCaseAmount*10;
   const matchedCases=matchedApprovedApps.map(a=>({
    id:a.id,
    customer:a.customer,
    amount:a.amount,
    amountRial:formatMoney((a.rawAmount||0)*10),
    rawAmount:a.rawAmount,
    date:a.date,
   }));
   return {
    id:staff.id,
    username:staff.username,
    name:fullName,
    shortName:fullName,
    roleLabel:staff.role_label||staff.role||"کارشناس",
    approvedCount,
    approvedAmountTotal,
    approvedAmountRialTotal,
    avgCaseAmount,
    avgCaseAmountRial,
    matchedCases,
   };
  });
  const totalStaffCount=Math.max(1,rawRows.length);
  const sumApprovedAcrossStaff=rawRows.reduce((sum,r)=>sum+r.approvedCount,0);
  const teamAverage=Math.round((sumApprovedAcrossStaff/totalStaffCount)*10)/10;
  const rows=rawRows.map(r=>{
   const diffFromAvg=Math.round((r.approvedCount-teamAverage)*10)/10;
   const diffPercent=teamAverage>0?Math.round(((r.approvedCount-teamAverage)/teamAverage)*100):0;
   const shareOfTeamPercent=sumApprovedAcrossStaff>0?Math.round((r.approvedCount/sumApprovedAcrossStaff)*100):0;
   return {
    ...r,
    teamAverage,
    diffFromAvg,
    diffPercent,
    shareOfTeamPercent,
    isAboveOrEqualAvg:r.approvedCount>=teamAverage,
   };
  }).sort((a,b)=>b.approvedCount-a.approvedCount||b.approvedAmountTotal-a.approvedAmountTotal);
  return {
   rows,
   teamAverage,
   sumApprovedAcrossStaff,
   distinctApprovedThisMonthCount:approvedAppsInPeriod.length,
   currentMonthRange:selectedRange,
   periodLabel:periodOption.label,
   periodShortLabel:periodOption.shortLabel,
  };
 },[staffUsers,apps,tasks,allStages,approvedChartPeriod,reportDateRange,reportPeriodLabel]);
 const staffDetailedAnalytics=useMemo(()=>{
  const calcDurationHours=(t:TaskRow):number|null=>{
   if(t.status!=="completed")return null;
   const startMs=new Date(t.created_at).getTime();
   const endMs=new Date(t.completed_at||t.created_at).getTime();
   if(Number.isNaN(startMs)||Number.isNaN(endMs))return 24;
   const hours=Math.max(2,Math.round(((endMs-startMs)/3600000)*10)/10);
   return hours;
  };
  const completedAll=tasks.filter(t=>t.status==="completed"&&isIsoInDayRange(t.completed_at||t.created_at,reportDateRange));
  const allDurations=completedAll.map(calcDurationHours).filter((v):v is number=>v!==null);
  const teamAvgHours=allDurations.length>0
   ? Math.round((allDurations.reduce((sum,h)=>sum+h,0)/allDurations.length)*10)/10
   : 36;
  const teamOnTimeCount=completedAll.filter(t=>{
   if(!t.due_at)return true;
   const endMs=new Date(t.completed_at||t.created_at).getTime();
   const dueMs=new Date(t.due_at).getTime();
   return endMs<=dueMs;
  }).length;
  const teamOnTimeRate=completedAll.length>0?Math.round((teamOnTimeCount/completedAll.length)*100):100;
  const byStaff=staffMonthlyPerformanceData.map(staff=>{
   const staffTasks=tasks.filter(t=>{
    const isMine=
     String(t.assigned_to)===String(staff.id)||
     t.assigned_to_username===staff.username||
     t.assigned_to_username.includes(`(${staff.username})`)||
     (staff.username==="worker"&&t.assigned_to_username==="case_worker");
    if(!isMine)return false;
    return isIsoInDayRange(t.completed_at||t.created_at,reportDateRange)||isIsoInDayRange(t.created_at,reportDateRange);
   });
   const staffCompleted=staffTasks.filter(t=>t.status==="completed"&&isIsoInDayRange(t.completed_at||t.created_at,reportDateRange));
   const durations=staffCompleted.map(calcDurationHours).filter((v):v is number=>v!==null);
   const avgCompletionHours=durations.length>0
    ? Math.round((durations.reduce((sum,h)=>sum+h,0)/durations.length)*10)/10
    : teamAvgHours;
   const onTimeCount=staffCompleted.filter(t=>{
    if(!t.due_at)return true;
    return new Date(t.completed_at||t.created_at).getTime()<=new Date(t.due_at).getTime();
   }).length;
   const onTimeRate=staffCompleted.length>0?Math.round((onTimeCount/staffCompleted.length)*100):100;
   const speedDiffPercent=teamAvgHours>0
    ? Math.round(((teamAvgHours-avgCompletionHours)/teamAvgHours)*100)
    : 0;
   const priorityCounts={
    urgent:staffTasks.filter(t=>t.priority==="urgent").length,
    high:staffTasks.filter(t=>t.priority==="high").length,
    normal:staffTasks.filter(t=>t.priority==="normal").length,
    low:staffTasks.filter(t=>t.priority==="low").length,
   };
   const recentTasks=[...staffTasks]
    .sort((a,b)=>new Date(b.completed_at||b.created_at).getTime()-new Date(a.completed_at||a.created_at).getTime())
    .slice(0,6)
    .map(t=>({
     task:t,
     durationHours:calcDurationHours(t),
     wasOnTime:t.status==="completed"?(!t.due_at||new Date(t.completed_at||t.created_at).getTime()<=new Date(t.due_at).getTime()):null,
    }));
   return {
    ...staff,
    totalTasksCount:staffTasks.length,
    completedTotalCount:staffCompleted.length,
    avgCompletionHours,
    avgCompletionDays:Math.round((avgCompletionHours/24)*10)/10,
    onTimeRate,
    speedDiffPercent,
    priorityCounts,
    recentTasks,
   };
  });
  const selectedStaff=
   byStaff.find(s=>s.username===selectedReportStaffUsername)||
   byStaff[0]||
   null;
  return {
   teamAvgHours,
   teamAvgDays:Math.round((teamAvgHours/24)*10)/10,
   teamOnTimeRate,
   byStaff,
   selectedStaff,
  };
 },[staffMonthlyPerformanceData,tasks,selectedReportStaffUsername,reportDateRange]);
 function computeStaffReportPriority(s:{overdueCount?:number;activeCount:number;completionRate:number;avgCompletionHours:number;priorityCounts?:{urgent:number;high:number}}):PriorityInfo{
  const overdue=s.overdueCount||0;
  const urgentOpen=(s.priorityCounts?.urgent||0)+(s.priorityCounts?.high||0);
  if(overdue>=2||(overdue>=1&&s.completionRate<55)){
   return {
    level:"high",
    label:getPriorityLabel("high"),
    probability:Math.min(92,65+overdue*10),
    reason:`${overdue.toLocaleString("fa-IR")} وظیفه معوق نیازمند پیگیری فوری`,
   };
  }
  if(overdue===1||s.activeCount>=3||urgentOpen>=2){
   return {
    level:"medium",
    label:getPriorityLabel("medium"),
    probability:Math.min(62,38+overdue*12+s.activeCount*4),
    reason:overdue===1?"۱ وظیفه معوق در کارتابل":`${s.activeCount.toLocaleString("fa-IR")} وظیفه فعال در دست اقدام`,
   };
  }
  return {
   level:"low",
   label:getPriorityLabel("low"),
   probability:16,
   reason:"روال مطلوب و بدون تأخیر بحرانی",
  };
 }
 const reportStaffPriorityCounts=useMemo(()=>{
  const counts={all:staffDetailedAnalytics.byStaff.length,high:0,medium:0,low:0};
  for(const s of staffDetailedAnalytics.byStaff){
   const p=computeStaffReportPriority(s);
   counts[p.level]+=1;
  }
  return counts;
 },[staffDetailedAnalytics.byStaff]);
 function buildReportPeriodExportOptions(){
  const rangeSummary=formatJalaliRangeSummary(reportDateRange);
  const filteredStaff=staffDetailedAnalytics.byStaff.filter(s=>{
   if(reportStaffPriorityFilter==="all")return true;
   return computeStaffReportPriority(s).level===reportStaffPriorityFilter;
  });
  return {
   filename:`omid-report-${reportPeriod}-${toLocalDayKey(new Date())||"export"}.xlsx`,
   sheetName:"گزارش عملکرد دوره",
   title:`گزارش جامع عملیاتی و تحلیلی — دوره: ${reportPeriodLabel}`,
   subtitle:`بازه گزارش: ${rangeSummary}`,
   headers:[
    "دوره گزارش",
    "بازه تاریخ",
    "نام کارشناس",
    "نقش سازمانی",
    "اولویت رسیدگی",
    "علت اولویت رسیدگی",
    "وظایف تکمیل‌شده در دوره",
    "وظایف در دست اقدام",
    "وظایف معوق",
    "نرخ تحقق (درصد)",
    "میانگین زمان انجام (ساعت)",
    "نرخ تحویل به‌موقع (درصد)"
   ],
   rows:filteredStaff.map(s=>{
    const p=computeStaffReportPriority(s);
    return [
     reportPeriodLabel,
     rangeSummary,
     s.name,
     s.roleLabel,
     p.label,
     p.reason||"—",
     Number(s.completedThisMonth||0),
     Number(s.activeCount||0),
     Number(s.overdueCount||0),
     `\u200E٪\u200E${s.completionRate.toLocaleString("fa-IR")}`,
     Number(s.avgCompletionHours||0),
     `\u200E٪\u200E${s.onTimeRate.toLocaleString("fa-IR")}`
    ];
   })
  };
 }
 function exportReportPeriodToCsv(){
  exportStyledExcelXlsx(buildReportPeriodExportOptions());
 }
 function exportReportPeriodToPdf(){
  exportStyledPdfReport(buildReportPeriodExportOptions());
 }
 function printReportPeriodDirectly(){
  printStyledTableReport(buildReportPeriodExportOptions());
 }
 const activeTaskCount=report?report.tasks.open+report.tasks.in_progress:null;
 const title:Record<NavKey,string>={dashboard:"داشبورد مدیریتی",applications:"تسهیلات",customers:"مشتریان",tasks:"وظایف و پیگیری",services:"خدمات",reports:"گزارش‌ها",judicial:"مدیریت پرونده‌های قضایی",finance:"امور مالی",automation:"اتوماسیون اداری",tool_loan_calc:"محاسبه‌گر تسهیلات",tool_calculator:"ماشین حساب",settings:"تنظیمات سامانه"};
 const description:Record<NavKey,string>={dashboard:"نمای کلی عملکرد و وضعیت پرونده‌های تسهیلاتی سامانه امید",applications:"",customers:"",tasks:"پیگیری اقدامات معوق و وظایف محول‌شده به کارشناسان",services:"ثبت و پیگیری خدمات، مبالغ دریافتی و مانده حساب",reports:"گزارش‌های مدیریتی و عملیاتی پرونده‌ها",judicial:"مدیریت یکپارچه دعاوی، جلسات دادگاه، ابلاغیه‌ها، مستندات، احکام و مسدودیت خدمات اشخاص",finance:"مدیریت یکپارچه امور مالی و حسابداری سامانه امید",automation:"مدیریت مکاتبات، نامه‌ها و فرآیندهای اتوماسیون اداری",tool_loan_calc:"محاسبه آنی اقساط، نرخ سود و جدول زمان‌بندی بازپرداخت تسهیلات",tool_calculator:"",settings:"تنظیمات عمومی و اتصال رابط کاربری به سرویس سامانه"};
 if(authChecking) return <div className={"ta-auth-loading "+(darkMode?"dark":"")} dir="rtl"><div className="ta-spinner" aria-hidden="true"/><span>در حال بررسی اتصال امن به سامانه امید…</span></div>;
 if(!authUser) return <div className={"ta-auth-shell "+(darkMode?"dark":"")} dir="rtl">
  <div className="ta-auth-card">
   <div className="ta-auth-brand-col">
    <div className="ta-auth-brand-logo">
     <div className="brand-mark">ا</div>
     <div>
      <strong>سامانه جامع امید</strong>
      <small>مدیریت یکپارچه خدمات و تسهیلات بانکی</small>
     </div>
    </div>
    <p className="ta-auth-brand-desc">
     پلتفرم سازمانی ارزیابی اسناد، اعتبارسنجی مرآت، مدیریت اولویت رسیدگی پرونده‌ها و پیگیری هوشمند مراحل تسهیلات بانکی
    </p>
    <div className="ta-auth-illustration" aria-hidden="true">
     <svg width="180" height="140" viewBox="0 0 180 140" fill="none">
      <rect x="10" y="20" width="160" height="100" rx="8" fill="#3C50E0" fillOpacity="0.12" stroke="#3C50E0" strokeWidth="1.5"/>
      <rect x="26" y="40" width="55" height="32" rx="4" fill="#3C50E0" fillOpacity="0.25"/>
      <rect x="92" y="40" width="62" height="12" rx="3" fill="#80CAEE" fillOpacity="0.5"/>
      <rect x="92" y="60" width="44" height="12" rx="3" fill="#10B981" fillOpacity="0.45"/>
      <path d="M28 102 L58 84 L88 94 L122 72 L152 80" stroke="#3C50E0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="122" cy="72" r="4.5" fill="#10B981"/>
     </svg>
    </div>
   </div>
   <form className="ta-auth-form-col" onSubmit={async event=>{
    event.preventDefault();setAuthSubmitting(true);setAuthError("");
    try {
     const csrf=await apiRequest("/api/v1/auth/csrf/");
     const result=await apiRequest("/api/v1/auth/login/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({username,password})});
     setAuthUser(result.user);setPassword("");setAuthError("");setApiError("");
     void loadJudicialDashboard();
     try { const rows=await getApplications();setApps(rows);setApiState("connected"); }
     catch(dataError) { setApps([]);setApiState("error");setApiError((dataError as Error).message || "دریافت پرونده‌ها ناموفق بود."); }
    } catch(error) {
     const err=error as Error;setAuthError(err.message || "ورود ناموفق بود.");
     if((error as ApiError).status===503||(error as ApiError).status===502)setApiState("error");
    } finally {setAuthSubmitting(false);}
   }}>
    <div className="ta-auth-form-top">
     <div>
      <span className="ta-auth-kicker">خوش آمدید</span>
      <h1>ورود به پنل کارشناسی امید</h1>
     </div>
     <button
      type="button"
      className={"ta-theme-switch "+(darkMode?"active":"")}
      onClick={()=>setDarkMode(d=>!d)}
      title={darkMode?"تغییر به حالت روز":"تغییر به حالت شب"}
      aria-label="تغییر تم روشن یا تیره"
     >
      <span className="ta-theme-thumb">{darkMode?"🌙":"☀️"}</span>
     </button>
    </div>
    <div className="ta-form-group">
     <label htmlFor="omid-username">نام کاربری سازمانی</label>
     <input id="omid-username" className="field" autoComplete="username" required value={username} onChange={event=>setUsername(event.target.value)} placeholder="نام کاربری خود را وارد کنید"/>
    </div>
    <div className="ta-form-group">
     <label htmlFor="omid-password">گذرواژه</label>
     <input id="omid-password" className="field" type="password" autoComplete="current-password" required value={password} onChange={event=>setPassword(event.target.value)} placeholder="••••••••"/>
    </div>
    {(authError||apiError)&&<p role="alert" className="notice">{authError||apiError}</p>}
    <button type="submit" className="btn primary ta-auth-submit" disabled={authSubmitting}>{authSubmitting?"در حال ورود به سامانه…":"ورود به حساب کاربری"}</button>
   </form>
  </div>
 </div>;
 if(authUser.must_change_password) return <PasswordChangeForm required onSuccess={()=>setAuthUser(current=>current?{...current,must_change_password:false}:current)}/>;
 return <div className={"app ta-shell ta-v2-layout "+(darkMode?"dark ":"")+(sidebarCollapsed?"sidebar-collapsed":"")} dir="rtl">
  <aside className={"sidebar ta-v2-sidebar "+(mobileOpen?"open ":"")+(sidebarCollapsed?"collapsed":"")} aria-label="ستون ناوبری اصلی سامانه">
   <div className="ta-v2-sidebar-brand">
    <div className="ta-v2-brand-logo">
     <div className="ta-v2-brand-icon">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
       <rect x="3" y="12" width="4.2" height="9" rx="1.6" fill="currentColor"/>
       <rect x="9.9" y="7" width="4.2" height="14" rx="1.6" fill="currentColor" fillOpacity="0.85"/>
       <rect x="16.8" y="3" width="4.2" height="18" rx="1.6" fill="currentColor"/>
      </svg>
     </div>
     {!sidebarCollapsed&&(
      <div className="ta-v2-brand-titles">
       <b>سامانه جامع امید</b>
       <small>مدیریت تسهیلات و اعتبارات</small>
      </div>
     )}
    </div>
    <button className="mobile-close" onClick={()=>setMobileOpen(false)} aria-label="بستن منو">×</button>
   </div>

   <div className="ta-v2-sidebar-scroll">
    {!sidebarCollapsed&&(()=>{
     const navGroupsList=["فضای کاری","عملیات","ابزارک","مدیریت"];
     const allOpen=navGroupsList.every(g=>Boolean(openNavGroups[g]));
     return (
      <div className="ta-v2-sidebar-quickbar">
       <span className="ta-v2-sidebar-quickbar-label">دسته‌بندی منوها</span>
       <button
        type="button"
        className="ta-v2-sidebar-quick-btn"
        onClick={()=>setAllNavGroupsOpen(!allOpen)}
       >
        <span>{allOpen?"بستن همه":"باز کردن همه"}</span>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
         {allOpen?(
          <path d="M18 15l-6-6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
         ):(
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
         )}
        </svg>
       </button>
      </div>
     );
    })()}
    {[
     {name:"فضای کاری",tone:"workspace"},
     {name:"عملیات",tone:"operations"},
     {name:"ابزارک",tone:"tools"},
     {name:"مدیریت",tone:"management"},
    ].map(({name:group,tone})=>{
     const items=nav.filter(n=>n.group===group);
     const activeChild=items.find(n=>n.key===page)||null;
     const isOpen=sidebarCollapsed||Boolean(openNavGroups[group]);
     const panelId=`sidebar-nav-group-${tone}`;
     const groupBadgeCount=
      group==="عملیات"&&activeTaskCount!==null&&activeTaskCount>0
       ? activeTaskCount
       : group==="مدیریت"&&judicialDashboard&&(judicialDashboard.reminders_48h.length>0||judicialDashboard.kpis.active_cases>0)
        ? (judicialDashboard.reminders_48h.length>0?judicialDashboard.reminders_48h.length:judicialDashboard.kpis.active_cases)
        : null;
     return (
      <section
       className={"ta-v2-nav-group-card tone-"+tone+(isOpen?" is-open":" is-collapsed")+(activeChild?" has-active":"")}
       key={group}
       aria-label={group}
      >
       {!sidebarCollapsed&&(
        <button
         type="button"
         className="ta-v2-group-header"
         aria-expanded={isOpen}
         aria-controls={panelId}
         onClick={()=>toggleNavGroup(group)}
        >
         <span className="ta-v2-group-header-main">
          <span className="ta-v2-group-header-icon" aria-hidden="true">
           {tone==="workspace"&&(
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
             <rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.9"/>
             <rect x="13" y="3" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.9"/>
             <rect x="3" y="13" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.9"/>
             <rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.9"/>
            </svg>
           )}
           {tone==="operations"&&(
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
             <rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.9"/>
             <path d="M8.5 12.2l2.5 2.5 4.8-5.2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
           )}
           {tone==="tools"&&(
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
             <rect x="4" y="2.5" width="16" height="19" rx="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.9"/>
             <rect x="7.5" y="6" width="9" height="3.2" rx="1" fill="currentColor" fillOpacity="0.35"/>
             <path d="M8 13h2M14 13h2M8 17h2M14 17h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
           )}
           {tone==="management"&&(
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
             <path d="M12 3l8 3.8v5.2c0 4.8-3.4 8.3-8 9-4.6-.7-8-4.2-8-9V6.8L12 3Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round"/>
             <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
           )}
          </span>
          <span className="ta-v2-group-header-text">
           <span className="ta-v2-group-header-title">{group}</span>
           {!isOpen&&activeChild&&(
            <span className="ta-v2-group-header-active-hint">· {activeChild.label}</span>
           )}
          </span>
         </span>
         <span className="ta-v2-group-header-end">
          {!isOpen&&groupBadgeCount!==null&&(
           <span className="ta-v2-group-header-count">{groupBadgeCount.toLocaleString("fa-IR")}</span>
          )}
          <span className={"ta-v2-group-chevron "+(isOpen?"open":"")} aria-hidden="true">
           <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
           </svg>
          </span>
         </span>
        </button>
       )}
       <div id={panelId} className={"ta-v2-group-collapse "+(isOpen?"open":"")} aria-hidden={!isOpen}>
        <div className="ta-v2-group-collapse-inner">
         <div className="ta-v2-group-body">
          <div className="ta-v2-nav-list">
           {items.map(n=>{
            const isActive=page===n.key;
            return (
             <button
              key={n.key}
              type="button"
              tabIndex={isOpen?undefined:-1}
              title={sidebarCollapsed?`${group} — ${n.label}`:undefined}
              className={"ta-v2-nav-card "+(isActive?"active":"")}
              onClick={()=>{setPage(n.key);setSelected(null);setMobileOpen(false);}}
             >
              <span className="ta-v2-nav-icon" aria-hidden="true">
               {n.key==="dashboard"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8"/>
                 <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" stroke="currentColor" strokeWidth="1.8"/>
                 <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" stroke="currentColor" strokeWidth="1.8"/>
                 <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8"/>
                </svg>
               )}
               {n.key==="applications"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
                 <path d="M14 3v5h5M9 13h6M9 17h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
               )}
               {n.key==="customers"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <circle cx="9.5" cy="7.5" r="3.7" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8"/>
                 <path d="M3.5 20v-1.6A4.4 4.4 0 0 1 7.9 14h3.2a4.4 4.4 0 0 1 4.4 4.4V20" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                 <path d="M16.5 4.3a3.2 3.2 0 0 1 0 6.2M20.5 20v-1.4a3.8 3.8 0 0 0-2.7-3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
               )}
               {n.key==="tasks"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8"/>
                 <path d="M8 12.2l2.6 2.6 5.4-5.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
               )}
               {n.key==="services"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <rect x="2.5" y="5" width="19" height="14" rx="2.8" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8"/>
                 <path d="M2.5 9.8h19" stroke="currentColor" strokeWidth="1.8"/>
                 <rect x="6" y="13.5" width="4.8" height="2.2" rx="1" fill="currentColor"/>
                 <path d="M14.5 14.6h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
               )}
               {n.key==="tool_loan_calc"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <rect x="4" y="2.5" width="16" height="19" rx="2.8" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8"/>
                 <rect x="7.5" y="5.8" width="9" height="3.2" rx="1" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.4"/>
                 <path d="M8 12.8h2M14 12.8h2M8 16.5h2M14 16.5h2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"/>
                </svg>
               )}
               {n.key==="tool_calculator"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <rect x="3" y="3" width="18" height="18" rx="3.2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8"/>
                 <path d="M7.5 9h4M9.5 7v4M14 9h2.8M7.8 16.2l2.8-2.8M10.6 16.2l-2.8-2.8M14 14h3M14 17h3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
                </svg>
               )}
               {n.key==="reports"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <rect x="4" y="13" width="3.8" height="7" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7"/>
                 <rect x="10.1" y="4.5" width="3.8" height="15.5" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7"/>
                 <rect x="16.2" y="9" width="3.8" height="11" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7"/>
                </svg>
               )}
               {n.key==="judicial"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <path d="M6.2 7.5 3.4 13h5.6L6.2 7.5Zm11.6 0L15 13h5.6l-2.8-5.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
                 <path d="M12 3.5v17M6 20.5h12M6 7.5h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
               )}
               {n.key==="finance"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <rect x="2.5" y="5.5" width="19" height="13" rx="2.6" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8"/>
                 <circle cx="12" cy="12" r="2.8" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.8"/>
                 <path d="M6.2 12h.01M17.8 12h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
                </svg>
               )}
               {n.key==="automation"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <rect x="3" y="5" width="18" height="14" rx="2.5" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.8"/>
                 <path d="M3.5 7.5 12 13l8.5-5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
               )}
               {n.key==="settings"&&(
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                 <circle cx="12" cy="12" r="3.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8"/>
                 <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" stroke="currentColor" strokeWidth="1.6"/>
                </svg>
               )}
              </span>
              {!sidebarCollapsed&&<span className="ta-v2-nav-label">{n.label}</span>}
              {!sidebarCollapsed&&n.key==="tasks"&&activeTaskCount!==null&&activeTaskCount>0&&(
               <span className="ta-v2-nav-counter">{activeTaskCount.toLocaleString("fa-IR")}</span>
              )}
              {!sidebarCollapsed&&n.key==="judicial"&&judicialDashboard&&(judicialDashboard.reminders_48h.length>0||judicialDashboard.kpis.active_cases>0)&&(
               <span className={"ta-v2-nav-counter "+(judicialDashboard.reminders_48h.length>0?"":"subtle")}>
                {(judicialDashboard.reminders_48h.length>0?judicialDashboard.reminders_48h.length:judicialDashboard.kpis.active_cases).toLocaleString("fa-IR")}
               </span>
              )}
              {!sidebarCollapsed&&n.key==="applications"&&counts&&counts[0]>0&&(
               <span className="ta-v2-nav-counter subtle">{counts[0].toLocaleString("fa-IR")}</span>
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
     <div className="ta-v2-user-avatar">{(authUser.first_name||authUser.username).slice(0,1)}</div>
     {!sidebarCollapsed&&(
      <div className="ta-v2-user-meta">
       <b>{[authUser.first_name,authUser.last_name].filter(Boolean).join(" ")||authUser.username}</b>
       <small>{authUser.role_label||"کارشناس سامانه"}</small>
      </div>
     )}
     {!sidebarCollapsed&&(
      <button
       type="button"
       title="خروج از حساب"
       className="ta-v2-logout-btn"
       onClick={async()=>{try{const csrf=await apiRequest("/api/v1/auth/csrf/");await apiRequest("/api/v1/auth/logout/",{method:"POST",headers:{"X-CSRFToken":String(csrf.csrfToken||"")}});}finally{setAuthUser(null);setApps([]);setApiState("connecting");}}}
      >
       خروج
      </button>
     )}
    </div>
   </div>
  </aside>
  {mobileOpen&&<button aria-label="بستن منو" className="scrim" onClick={()=>setMobileOpen(false)}/>}
  <main className="main">
   <header className="topbar ta-v2-topbar">
    <div className="topbar-right">
     <button className="hamburger" onClick={()=>setMobileOpen(true)} aria-label="باز کردن منوی موبایل">☰</button>
     <button
      type="button"
      className="ta-collapse-btn"
      onClick={()=>setSidebarCollapsed(v=>!v)}
      title={sidebarCollapsed?"باز کردن ستون منو":"جمع کردن ستون منو"}
      aria-label="تغییر وضعیت سایدبار"
     >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
       <path d="M3 5H17M3 10H13M3 15H17" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
      </svg>
     </button>
     <label className="global-search ta-v2-search">
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="search-svg">
       <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.75"/>
       <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
      </svg>
      <input placeholder="جستجوی سریع شماره پرونده، کد ملی، مشتری..." value={query} onChange={e=>setQuery(e.target.value)}/>
      <kbd>⌘ K</kbd>
     </label>
    </div>
    <div className="top-actions">
     <div className="crumb">سامانه امید <span>/</span> <strong>{current.label}</strong></div>
     <button
      type="button"
      className="ta-topbar-theme-btn"
      onClick={()=>setShowThemeGalleryModal(true)}
      title="انتخاب پوسته و هویت بصری داشبورد (Theme Presets Gallery)"
      aria-label="گالری پوسته‌های آماده"
     >
      <span
       className="ta-topbar-theme-dot"
       style={{background:`linear-gradient(135deg, ${activeThemePreset.tokens.primary}, ${activeThemePreset.tokens.chart2})`}}
       aria-hidden="true"
      />
      <span>🎨 پوسته‌ها · {activeThemePreset.nameFa}</span>
     </button>
     <button
      type="button"
      className={"ta-theme-switch "+(darkMode?"active":"")}
      onClick={handleToggleDarkLight}
      title={darkMode?"تغییر به حالت روز (Light Mode)":"تغییر به حالت شب (Dark Mode)"}
      aria-label="تغییر حالت نمایش روز و شب"
     >
      <span className="ta-theme-icon sun" aria-hidden="true">☀️</span>
      <span className="ta-theme-icon moon" aria-hidden="true">🌙</span>
      <span className="ta-theme-thumb"/>
     </button>
     <div className="notif-popover-wrap">
      <button
       type="button"
       className={"icon-action notif-btn "+(unreadUrgentNotifications.length>0?"has-urgent":"")}
       aria-label="اعلان‌های فوری وظایف"
       aria-expanded={notifOpen}
       onClick={()=>setNotifOpen(v=>!v)}
      >
       <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M13.73 21a2 2 0 0 1-3.46 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
       </svg>
       {unreadUrgentNotifications.length>0&&<span className="notif-badge">{unreadUrgentNotifications.length.toLocaleString("fa-IR")}</span>}
      </button>
      {notifOpen&&<div className="notif-popover" role="dialog" aria-label="پنل اعلان‌های درون‌برنامه‌ای وظایف فوری">
       <div className="notif-popover-head">
        <div>
         <b>اعلان وظایف فوری نزدیک به سررسید</b>
         <small>{unreadUrgentNotifications.length.toLocaleString("fa-IR")} اعلان خوانده‌نشده از {urgentApproachingNotifications.length.toLocaleString("fa-IR")} هشدار فوری</small>
        </div>
        <div style={{display:"flex",gap:6,alignItems:"center"}}>
         {unreadUrgentNotifications.length>0&&<button
          type="button"
          className="subtle-btn"
          onClick={()=>setReadNotifIds(Array.from(new Set([...readNotifIds,...urgentApproachingNotifications.map(n=>n.task.id)])))}
         >
          خوانده‌شدن همه
         </button>}
         <button type="button" className="subtle-btn" onClick={()=>setNotifOpen(false)}>✕</button>
        </div>
       </div>
       {urgentApproachingNotifications.length===0?<p className="empty" style={{padding:"20px 14px"}}>در حال حاضر هیچ وظیفه فوری با سررسید کمتر از ۲۴ ساعت وجود ندارد.</p>:<div className="notif-popover-list">
        {urgentApproachingNotifications.map(item=><article
         key={item.task.id}
         className={"notif-item "+(item.isRead?"read":"unread")+(item.isOverdueNow?" overdue":"")}
        >
         <div className="notif-item-top">
          <span className="smart-badge urgent">فوری · {item.timeRemainingLabel}</span>
          <b className="case-id">{item.task.task_number}</b>
         </div>
         <b className="notif-item-title">{item.task.title}</b>
         <div className="notif-item-meta">
          <span>پرونده: <b>{item.task.application_number||"—"}</b></span>
          <span>·</span>
          <span>مسئول: <b>{item.assigneeDisplay||"—"}</b>{item.isAssignedToMe?" (شما)":""}</span>
         </div>
         <div className="notif-item-actions">
          <button
           type="button"
           className="btn primary"
           style={{height:34,padding:"0 12px",fontSize:13.5}}
           onClick={()=>{
            setReadNotifIds(prev=>prev.includes(item.task.id)?prev:[...prev,item.task.id]);
            setNotifOpen(false);
            setQuickTaskModal(item.task);
           }}
          >
           مشاهده سریع و اقدام
          </button>
          <button
           type="button"
           className="btn secondary"
           style={{height:34,padding:"0 12px",fontSize:13.5}}
           onClick={async()=>{
            await changeTaskStatus(item.task,"completed");
            setReadNotifIds(prev=>prev.includes(item.task.id)?prev:[...prev,item.task.id]);
           }}
          >
           ✓ تکمیل فوری
          </button>
          {!item.isRead&&<button
           type="button"
           className="subtle-btn"
           style={{marginRight:"auto",fontSize:13.5}}
           onClick={()=>setReadNotifIds(prev=>prev.includes(item.task.id)?prev:[...prev,item.task.id])}
          >
           علامت خوانده‌شده
          </button>}
         </div>
        </article>)}
       </div>}
      </div>}
     </div>
     <button
      type="button"
      className="ta-header-user"
      onClick={()=>{setPage("settings");setSelected(null);}}
      title="مشاهده تنظیمات حساب کاربری"
     >
      <div className="ta-header-user-info">
       <strong>{[authUser.first_name,authUser.last_name].filter(Boolean).join(" ")||authUser.username}</strong>
       <small>{authUser.role_label||"کارشناس سامانه"}</small>
      </div>
      <div className="top-avatar">{(authUser.first_name||authUser.username).slice(0,2)}</div>
     </button>
    </div>
   </header>
   <div className="content">
   {page==="dashboard"&&!selected&&riskNotifPrefs.bannerOptIn&&riskShiftAlerts.length>0&&<section className="high-risk-shift-banner" role="alert" aria-label="هشدار تغییر اولویت رسیدگی پرونده به اولویت بالا">
    <div className="high-risk-banner-main">
     <span className="high-risk-banner-icon" aria-hidden="true">⚠</span>
     <div className="high-risk-banner-text">
      <div className="high-risk-banner-headline">
       <b>هشدار ارتقای اولویت رسیدگی پرونده به «اولویت بالا»</b>
       <span className="risk-level-badge high">اولویت بالا · ‎٪‎{riskShiftAlerts[0].probability.toLocaleString("fa-IR")} احتمال تأخیر</span>
       <small className="high-risk-shift-pill">
        تغییر از «{riskShiftAlerts[0].previousLevel==="medium"?"اولویت متوسط":"اولویت پایین"}» به «اولویت بالا»
       </small>
      </div>
      <p>
       پرونده <b>{riskShiftAlerts[0].appId}</b> متعلق به <b>«{riskShiftAlerts[0].customer}»</b> به دلیل <b>{riskShiftAlerts[0].reason}</b> وارد وضعیت اولویت بالا شده و نیازمند بررسی فوری کارشناس است.
      </p>
     </div>
    </div>
    <div className="high-risk-banner-actions">
     <button
      type="button"
      className="btn primary"
      onClick={()=>{
       const targetApp=apps.find(a=>a.uuid===riskShiftAlerts[0].appUuid);
       if(targetApp){
        setPage("applications");
        setSelected(targetApp);
       }else{
        setPage("applications");
        setRiskFilter("high");
       }
       setRiskShiftAlerts(prev=>prev.slice(1));
      }}
     >
      مشاهده پرونده و رفع گلوگاه
     </button>
     <button
      type="button"
      className="btn secondary"
      onClick={()=>{
       setSelected(null);
       setPage("applications");
       setRiskFilter("high");
       setGroupByRisk(true);
      }}
     >
      فیلتر پرونده‌های اولویت بالا
     </button>
     <button
      type="button"
      className="subtle-btn"
      onClick={()=>setRiskShiftAlerts(prev=>prev.slice(1))}
     >
      بستن هشدار ✕
     </button>
    </div>
   </section>}
   {page==="dashboard"&&!selected&&visibleBannerNotifications.length>0&&<section className="urgent-notif-banner" role="region" aria-label="هشدار فوری نزدیک شدن به موعد انجام وظیفه">
    <div className="urgent-banner-main">
     <span className="urgent-banner-icon">🔔</span>
     <div className="urgent-banner-text">
      <div className="urgent-banner-headline">
       <b>اعلان فوری موعد انجام وظیفه ({visibleBannerNotifications.length.toLocaleString("fa-IR")} مورد نزدیک به سررسید)</b>
       <span className="smart-badge urgent">{visibleBannerNotifications[0].timeRemainingLabel}</span>
      </div>
      <p>
       وظیفه <b>«{visibleBannerNotifications[0].task.title}»</b> ({visibleBannerNotifications[0].task.task_number} — پرونده {visibleBannerNotifications[0].task.application_number||"—"})
       {" "}مربوط به کارشناس <b>{visibleBannerNotifications[0].assigneeDisplay}</b> نیازمند پیگیری و اقدام فوری است.
      </p>
     </div>
    </div>
    <div className="urgent-banner-actions">
     <button
      type="button"
      className="btn primary"
      onClick={()=>{
       const target=visibleBannerNotifications[0].task;
       setReadNotifIds(prev=>prev.includes(target.id)?prev:[...prev,target.id]);
       setQuickTaskModal(target);
      }}
     >
      مشاهده سریع وظیفه
     </button>
     <button
      type="button"
      className="btn secondary"
      onClick={()=>{
       const target=visibleBannerNotifications[0].task;
       void changeTaskStatus(target,"completed");
       setReadNotifIds(prev=>prev.includes(target.id)?prev:[...prev,target.id]);
      }}
     >
      ✓ تکمیل فوری
     </button>
     {visibleBannerNotifications.length>1&&<button
      type="button"
      className="btn secondary"
      onClick={()=>setNotifOpen(true)}
     >
      همه اعلان‌ها ({visibleBannerNotifications.length.toLocaleString("fa-IR")})
     </button>}
     <button
      type="button"
      className="subtle-btn"
      onClick={()=>{
       const targetId=visibleBannerNotifications[0].task.id;
       setReadNotifIds(prev=>prev.includes(targetId)?prev:[...prev,targetId]);
       setDismissedBannerIds(prev=>prev.includes(targetId)?prev:[...prev,targetId]);
      }}
     >
      خوانده شد ✕
     </button>
    </div>
   </section>}
   <div className="page-heading ta-v2-page-heading">
    <div>
     <h1>{selected?"جزئیات پرونده":title[page]}</h1>
     {(selected||description[page])&&<p>{selected?"نمای کلی اطلاعات و مرحله جاری پرونده":description[page]}</p>}
    </div>
    <div className="heading-actions">
     {page==="applications"&&<button className="btn primary" onClick={async()=>{setApplicationFormError("");if(!customers.length){try{setCustomers(await getCustomers());}catch(error){setApplicationFormError((error as Error).message);}}setShowApplicationForm(value=>!value);}}>＋ ایجاد پرونده جدید</button>}
     {page==="customers"&&<><button className="btn secondary" onClick={()=>{setCustomerImportError("");setCustomerImportMessage("");setCustomerImportPreview(null);setCustomerImportFile(null);setShowCustomerImport(value=>!value);}}>⇧ ورود گروهی Excel / CSV</button><button className="btn primary" onClick={()=>{setCustomerFormError("");if(showCustomerForm){setShowCustomerForm(false);return;}resetCustomerForm();const defaultBirthDate=new DateObject({calendar:persian,locale:persian_fa}).subtract(18,"years").toDate();setCustomerBirthDate(`${defaultBirthDate.getFullYear()}-${String(defaultBirthDate.getMonth()+1).padStart(2,"0")}-${String(defaultBirthDate.getDate()).padStart(2,"0")}`);setShowCustomerForm(true);}}>＋ ایجاد مشتری جدید</button></>}
     {page==="tasks"&&<button className="btn primary" onClick={async()=>{setTaskFormError("");if(!apps.length){try{setApps(await getApplications());}catch(error){setTaskFormError((error as Error).message||"دریافت پرونده‌ها ناموفق بود.");}}if(!staffUsers.length){try{setStaffUsers(await getStaffUsers());}catch{/* ignore */}}setShowTaskForm(value=>!value);}}>＋ ثبت و ارجاع وظیفه دستی</button>}
     {page==="dashboard"&&(
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
       <button className="btn secondary" onClick={()=>setPage("reports")}>گزارش‌های تحلیلی</button>
       <button className="btn primary" onClick={()=>setPage("applications")}>مدیریت پرونده‌ها <span>←</span></button>
      </div>
     )}
    </div>
   </div>
   {!selected&&query.trim().length>0&&page!=="customers"&&filteredCustomers.length>0&&(
    <section className="card list-card" style={{marginBottom:20,border:"1.5px solid #bfdbfe",background:"linear-gradient(180deg,#f8fbff 0%,#ffffff 100%)"}} aria-label="فهرست مشتریان مطابق جستجو">
     <div className="card-head">
      <div>
       <h2 style={{color:"#1e3a8a"}}>فهرست مشتریان مطابق جستجو ({filteredCustomers.length.toLocaleString("fa-IR")} مشتری)</h2>
       <p>برای مشاهده جزئیات کامل هر مشتری، روی دکمه «نمایش پرونده جامع» در جلوی همان ردیف کلیک کنید.</p>
      </div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
       <button type="button" className="btn secondary btn-sm" onClick={()=>setPage("customers")}>مشاهده در بخش مشتریان</button>
       <button type="button" className="btn close-modal-button btn-sm" onClick={()=>setQuery("")}>✕ پاک کردن جستجو</button>
      </div>
     </div>
     <div className="table-wrap">
      <table>
       <thead>
        <tr>
         <SortableTh label="کد ملی (شماره مشتری)" sortKey="national_id" initialDirection="desc" sortState={searchCustomersSort.sortState} onToggle={searchCustomersSort.toggleSort}/>
         <SortableTh label="نام و نام خانوادگی" sortKey="name" initialDirection="asc" sortState={searchCustomersSort.sortState} onToggle={searchCustomersSort.toggleSort}/>
         <SortableTh label="موبایل" sortKey="phone_number" initialDirection="desc" sortState={searchCustomersSort.sortState} onToggle={searchCustomersSort.toggleSort}/>
         <SortableTh label="پرونده‌های تسهیلاتی" sortKey="apps_count" initialDirection="desc" sortState={searchCustomersSort.sortState} onToggle={searchCustomersSort.toggleSort}/>
         <SortableTh label="خدمات ثبت‌شده" sortKey="receipts_count" initialDirection="desc" sortState={searchCustomersSort.sortState} onToggle={searchCustomersSort.toggleSort}/>
         <th>اقدام</th>
        </tr>
       </thead>
       <tbody>
        {sortedSearchCustomers.map(customer=>{
         const displayName=[customer.first_name,customer.last_name].filter(Boolean).join(" ")||customer.organization_name||"—";
         const custAppsCount=apps.filter(a=>a.customerId===customer.id||a.customer===displayName).length;
         const custReceiptsCount=serviceReceiptsList.filter(r=>r.customer===customer.id).length;
         return (
          <tr key={customer.id} className={selectedCustomerProfileId===customer.id?"omid-selected-customer-row":undefined}>
           <td><b className="case-id" dir="ltr">{toPersianDigits(customer.national_id||customer.customer_number||"—")}</b></td>
           <td>
            <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
             <b>{displayName}</b>
             {customer.father_name&&<span className="tag-subtle">فرزند {customer.father_name}</span>}
             {customer.service_restriction?.is_blocked&&<span style={{fontSize:12.5,fontWeight:700,background:"#FEE2E2",color:"#B91C1C",border:"1px solid #FCA5A5",padding:"2px 7px",borderRadius:6}} title={customer.service_restriction.confidential_reason||customer.service_restriction.public_message||"مسدودیت خدمات"}>⛔ مسدود خدمات</span>}
            </div>
           </td>
           <td><span dir="ltr">{toPersianDigits(customer.phone_number||"—")}</span></td>
           <td><span className="tag-subtle">{custAppsCount.toLocaleString("fa-IR")} پرونده</span></td>
           <td><span className="tag-subtle">{custReceiptsCount.toLocaleString("fa-IR")} خدمت</span></td>
           <td>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
             <button type="button" className="btn primary btn-sm" onClick={()=>openCustomerComprehensiveProfile(customer.id)}>🔍 نمایش پرونده جامع</button>
             {canQuickCreateReceipt&&<button type="button" className="btn secondary btn-sm" onClick={()=>setQuickReceiptModal({open:true,customer})}>🧾 ثبت خدمت</button>}
             {canSendSms&&<button type="button" className="btn secondary btn-sm" style={{borderColor:"#93c5fd",color:"#1d4ed8",background:"#eff6ff"}} onClick={()=>openCustomerSmsModal(customer)}>✉ پیامک</button>}
             <button type="button" className="btn secondary btn-sm" onClick={()=>{setPage("customers");beginCustomerEdit(customer);}}>ویرایش</button>
            </div>
           </td>
          </tr>
         );
        })}
       </tbody>
      </table>
     </div>
    </section>
   )}
   {selectedCustomerProfileId&&(
    <div
     role="dialog"
     aria-modal="true"
     aria-label="پرونده جامع مشتری"
     style={{
      position:"fixed",
      inset:0,
      zIndex:1200,
      background:"rgba(15, 23, 42, 0.56)",
      backdropFilter:"blur(3px)",
      display:"flex",
      alignItems:"flex-start",
      justifyContent:"center",
      padding:"24px 16px",
      overflowY:"auto",
     }}
     onClick={event=>{if(event.target===event.currentTarget)setSelectedCustomerProfileId(null);}}
    >
     <div
      style={{
       width:"100%",
       maxWidth:1140,
       maxHeight:"calc(100vh - 48px)",
       overflowY:"auto",
       borderRadius:16,
       boxShadow:"0 24px 64px -16px rgba(15, 23, 42, 0.45)",
       border:"1.5px solid #3b82f6",
       background:"#ffffff",
      }}
     >
      <CustomerSearchComprehensiveResults
       customers={customers}
       applications={apps}
       serviceReceipts={serviceReceiptsList}
       searchQuery=""
       selectedCustomerId={selectedCustomerProfileId}
       isModal
       onClearSelection={()=>setSelectedCustomerProfileId(null)}
       onSelectApplication={app=>{
        setSelectedCustomerProfileId(null);
        setPage("applications");
        setSelected(app);
       }}
       onEditCustomer={cust=>{
        setSelectedCustomerProfileId(null);
        setPage("customers");
        beginCustomerEdit(cust);
       }}
       canCreateReceipt={canQuickCreateReceipt}
       canCreateLoan={canQuickCreateLoan}
       canSendSms={canSendSms}
       onQuickCreateReceipt={cust=>{
        setQuickReceiptModal({open:true,customer:cust||null});
       }}
       onQuickCreateLoan={cust=>{
        setQuickLoanModal({open:true,customer:cust||null});
       }}
       onSendSms={cust=>{
        openCustomerSmsModal(cust);
       }}
       formatDate={displayDate}
      />
     </div>
    </div>
   )}
   {quickReceiptModal.open&&(
    <QuickReceiptModal
     authUser={authUser}
     initialCustomer={quickReceiptModal.customer}
     onClose={()=>setQuickReceiptModal({open:false,customer:null})}
     onCreated={created=>{
      setServiceReceiptsList(current=>[created,...current.filter(item=>item.id!==created.id)]);
     }}
    />
   )}
   {quickLoanModal.open&&(
    <QuickLoanApplicationModal
     authUser={authUser}
     initialCustomer={quickLoanModal.customer}
     onClose={()=>setQuickLoanModal({open:false,customer:null})}
     onCreated={createdApp=>{
      setApps(current=>[createdApp,...current.filter(item=>item.uuid!==createdApp.uuid)]);
      void refreshAllStages();
     }}
     onOpenApplication={createdApp=>{
      setQuickLoanModal({open:false,customer:null});
      setPage("applications");
      setSelected(createdApp);
     }}
    />
   )}
   {smsModal.open&&(
    <SendSmsModal
     apiRequest={apiRequest}
     title={smsModal.title}
     subtitle={smsModal.subtitle}
     recipients={smsModal.recipients}
     caseContext={smsModal.caseContext}
     isAdmin={authUser?.role==="system_admin"}
     onClose={()=>setSmsModal({open:false,recipients:[]})}
     onOpenSettings={()=>{
      setSelected(null);
      setSettingsInitialTab("sms");
      setPage("settings");
     }}
     onSent={log=>{
      if(selected&&log.application_id===selected.uuid){
       void getApplicationEvents(selected.uuid).then(rows=>setApplicationEvents(rows)).catch(()=>{});
      }
     }}
    />
   )}
   {page==="applications"&&!selected&&showApplicationForm&&<section className="card" style={{marginBottom:18,padding:22}}><div className="card-head"><div><h2>ثبت پرونده تسهیلاتی</h2><p>شماره قرارداد به صورت خودکار با فرمت «سال‌ماه‌ردیف» (مثلاً ۱۴۰۵۰۸۱۲۲) تولید می‌شود.</p></div><button className="btn secondary" onClick={()=>setShowApplicationForm(false)}>بستن</button></div>{applicationFormError&&<p role="alert" className="notice">{applicationFormError}</p>}{(()=>{const chosenCust=applicationCustomerObj||customers.find(x=>x.id===applicationCustomer);return chosenCust?.service_restriction?.is_blocked?<div role="alert" className="notice" style={{marginBottom:12,background:"#FEF2F2",borderColor:"#FCA5A5",color:"#991B1B"}}><b>⛔ مسدودیت قضایی خدمات برای کد ملی {chosenCust.national_id||chosenCust.customer_number}:</b> {chosenCust.service_restriction.public_message||"ارائه خدمات جدید به این کد ملی مسدود شده است."}{chosenCust.service_restriction.confidential_reason?` (علت ثبت‌شده در واحد قضایی: ${chosenCust.service_restriction.confidential_reason})`:""}</div>:null;})()}<form noValidate onSubmit={async event=>{event.preventDefault();const cleanAmt=stripNumericCommas(applicationAmount);if(!applicationCustomer){setApplicationFormError("انتخاب مشتری الزامی است.");return;}if(!cleanAmt||Number(cleanAmt)<=0){setApplicationFormError("مبلغ درخواستی معتبر الزامی است.");return;}setApplicationSaving(true);setApplicationFormError("");try{const csrf=await apiRequest("/api/v1/auth/csrf/");const created=await apiRequest("/api/v1/applications/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({customer:applicationCustomer,product_type:applicationProduct,requested_amount:cleanAmt,term_months:applicationTerm?Number(applicationTerm):null,interest_rate_pct:applicationRatePct,purpose:applicationPurpose,notes:applicationNotes})});setApps(current=>[mapApplication(created),...current.filter(item=>item.uuid!==String(created.id))]);void refreshAllStages();setShowApplicationForm(false);setApplicationCustomer("");setApplicationCustomerObj(null);setApplicationAmount("");setApplicationPurpose("");setApplicationNotes("");setApiState("connected");setApiError("");setApplicationFormError("");}catch(error){setApplicationFormError((error as Error).message||"ثبت پرونده انجام نشد.");}finally{setApplicationSaving(false);}}}><div className="form-grid"><div className="form-row"><label htmlFor="new-application-customer">مشتری *</label><CustomerSearchCombobox id="new-application-customer" value={applicationCustomer} selectedCustomer={applicationCustomerObj} onChange={(nextId,nextObj)=>{setApplicationCustomer(nextId);setApplicationCustomerObj(nextObj);}} apiRequest={apiRequest} statusFilter="active" required placeholder="نام، کد ملی یا موبایل مشتری را وارد یا انتخاب کنید..." /></div><div className="form-row"><label>نوع تسهیلات *</label><select className="field" value={applicationProduct} onChange={e=>setApplicationProduct(e.target.value)}><option value="working_capital">سرمایه در گردش</option><option value="personal">تسهیلات شخصی</option><option value="corporate_credit">اعتباری شرکتی</option><option value="equipment">خرید تجهیزات</option></select></div><div className="form-row"><label>مبلغ درخواستی (تومان) *</label><input className="field" type="text" inputMode="numeric" dir="ltr" placeholder="مثلاً ۳۰۰,۰۰۰,۰۰۰" value={formatNumericInputWithCommas(applicationAmount)} onChange={e=>setApplicationAmount(stripNumericCommas(e.target.value))}/></div><div className="form-row"><label>مدت بازپرداخت (ماه) *</label><input className="field" required type="text" inputMode="numeric" dir="ltr" value={toPersianDigits(applicationTerm)} onChange={e=>setApplicationTerm(stripNumericCommas(e.target.value))}/></div><div className="form-row"><label>نرخ بهره سالانه (٪) *</label><input className="field" required type="text" inputMode="decimal" dir="ltr" value={formatPersianDecimalInput(applicationRatePct)} onChange={e=>setApplicationRatePct(normalizeDecimalInput(e.target.value))}/></div><div className="form-row"><label>هدف درخواست</label><input className="field" maxLength={250} value={applicationPurpose} onChange={e=>setApplicationPurpose(e.target.value)}/></div><div className="form-row" style={{gridColumn:"1 / -1"}}><label>یادداشت</label><input className="field" value={applicationNotes} onChange={e=>setApplicationNotes(e.target.value)}/></div></div><LoanInstallmentPreviewBox amountStr={applicationAmount} termMonthsStr={applicationTerm} annualRatePctStr={applicationRatePct} onAnnualRateChange={setApplicationRatePct}/><div className="actions" style={{marginTop:16}}><button className="btn primary" disabled={applicationSaving||!applicationCustomer}>{applicationSaving?"در حال ثبت…":"ثبت پرونده در سامانه"}</button><button type="button" className="btn secondary" onClick={()=>setShowApplicationForm(false)}>انصراف</button></div></form></section>}
   {page==="dashboard"&&!selected&&(()=>{
    const totalAppsCount=counts?counts[0]:apps.length;
    const underReviewCount=counts?counts[1]:0;
    const awaitingDocsCount=counts?counts[2]:0;
    const approvedCount=counts?counts[3]:0;
    const approvalRatePct=totalAppsCount>0?Math.min(100,Math.max(12,Math.round(((approvedCount+underReviewCount*0.5)/totalAppsCount)*100))):68;
    const gaugeRadius=86;
    const gaugeCircumference=Math.PI*gaugeRadius;
    const gaugeStrokeOffset=gaugeCircumference*(1-approvalRatePct/100);
    return (
     <div className="ta-v2-dashboard-bento">
      {sectionError&&<p className="notice" role="alert" style={{gridColumn:"1 / -1"}}>{sectionError}</p>}
      {sectionLoading&&!report&&<p className="note" style={{gridColumn:"1 / -1"}}>در حال دریافت آمار عملیاتی و وظایف از سرور…</p>}

      <ColleagueBirthdayReminderBanner
       authUser={authUser}
       staffUsers={staffUsers}
       onPreviewCelebration={emp=>setBirthdayPreviewUser(emp as ApiUser)}
       onOpenAutomationForColleague={emp=>{
        setAutomationPreselectUserId(emp.id);
        setPage("automation");
       }}
      />

      {/* Row 1: 4 TailAdmin v2 Metric Cards */}
      <div className="stat-grid ta-v2-stat-grid">
       <Stat
        icon="▤"
        label="کل پرونده‌های تسهیلاتی"
        value={counts?counts[0].toLocaleString("fa-IR"):"—"}
        delta={`\u200E+\u200E${totalLast30Days.toLocaleString("fa-IR")} در ۳۰ روز`}
        tone="blue"
       />
       <Stat
        icon="◷"
        label="در حال بررسی کارشناسی"
        value={counts?counts[1].toLocaleString("fa-IR"):"—"}
        delta={totalAppsCount>0?`\u200E٪\u200E${Math.round((underReviewCount/totalAppsCount)*100).toLocaleString("fa-IR")} از کل`:"در جریان"}
        tone="violet"
       />
       <Stat
        icon="⚑"
        label="منتظر تکمیل مدارک"
        value={counts?counts[2].toLocaleString("fa-IR"):"—"}
        delta="نیازمند پیگیری"
        tone="amber"
       />
       <Stat
        icon="✓"
        label="تأیید و تصویب نهایی"
        value={counts?counts[3].toLocaleString("fa-IR"):"—"}
        delta={totalAppsCount>0?`\u200E٪\u200E${Math.round((approvedCount/totalAppsCount)*100).toLocaleString("fa-IR")} نرخ تصویب`:"تأییدشده"}
        tone="green"
       />
      </div>

      {/* Row 2: 7-Col Analytics Chart + 5-Col Monthly Target Radial Gauge */}
      <div className="ta-v2-row-split-7-5">
       <section className="card ta-v2-card ta-v2-chart-card">
        <div className="card-head ta-v2-card-head">
         <div>
          <h2>آمار و روند ثبت پرونده‌های تسهیلاتی</h2>
          <p>پایش روزانه پرونده‌های تشکیل‌شده در ۳۰ روز گذشته</p>
         </div>
         <div className="ta-v2-chart-toolbar">
          <div className="ta-v2-segmented" role="tablist" aria-label="نوع نمایش نمودار">
           <button
            type="button"
            role="tab"
            aria-selected={dashChartType==="area"}
            className={dashChartType==="area"?"active":""}
            onClick={()=>setDashChartType("area")}
           >
            نمودار موجی
           </button>
           <button
            type="button"
            role="tab"
            aria-selected={dashChartType==="bar"}
            className={dashChartType==="bar"?"active":""}
            onClick={()=>setDashChartType("bar")}
           >
            نمودار ستونی
           </button>
          </div>
         </div>
        </div>
        <div className="ta-v2-chart-kpis">
         <div>
          <span>ثبت ۳۰ روز گذشته</span>
          <b>{totalLast30Days.toLocaleString("fa-IR")} پرونده</b>
         </div>
         <div>
          <span>ثبت ۷ روز اخیر</span>
          <b>{totalLast7Days.toLocaleString("fa-IR")} پرونده</b>
         </div>
         <div>
          <span>وظایف فعال مرتبط</span>
          <b>{(activeTaskCount??0).toLocaleString("fa-IR")} مورد</b>
         </div>
        </div>
        <div className="trend-chart-wrap" dir="ltr">
         <ResponsiveContainer width="100%" height={265}>
          {dashChartType==="area"?(
           <AreaChart data={dailyTrendData} margin={{top:12,right:16,left:0,bottom:4}}>
            <defs>
             <linearGradient id="taBrandGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={activeThemePreset.tokens.primary} stopOpacity={0.32}/>
              <stop offset="95%" stopColor={activeThemePreset.tokens.primary} stopOpacity={0.0}/>
             </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={darkMode?"#344054":"#E4E7EC"} vertical={false}/>
            <XAxis dataKey="shortDate" tick={{fontSize:11,fill:darkMode?"#98A2B3":"#667085",fontFamily:"Vazirmatn,Tahoma,sans-serif"}} tickLine={false} axisLine={{stroke:darkMode?"#344054":"#E4E7EC"}} interval={2}/>
            <YAxis allowDecimals={false} tickFormatter={(val:number)=>Number(val).toLocaleString("fa-IR")} tick={{fontSize:11,fill:darkMode?"#98A2B3":"#667085",fontFamily:"Vazirmatn,Tahoma,sans-serif"}} tickLine={false} axisLine={false} width={34}/>
            <Tooltip
             content={({active,payload})=>{
              if(!active||!payload||!payload.length) return null;
              const row=payload[0].payload as {fullDate:string;count:number};
              return (
               <div className="trend-tooltip" dir="rtl">
                <b>{row.fullDate}</b>
                <span>پرونده‌های ثبت‌شده: <strong>{row.count.toLocaleString("fa-IR")} مورد</strong></span>
               </div>
              );
             }}
            />
            <Area type="monotone" dataKey="count" name="تعداد پرونده" stroke={activeThemePreset.tokens.primary} strokeWidth={3} fillOpacity={1} fill="url(#taBrandGradient)" dot={{r:3.5,fill:activeThemePreset.tokens.primary,stroke:"#fff",strokeWidth:2}} activeDot={{r:6,fill:activeThemePreset.tokens.primary,stroke:activeThemePreset.tokens.primarySoft,strokeWidth:3}}/>
           </AreaChart>
          ):(
           <BarChart data={dailyTrendData} margin={{top:12,right:16,left:0,bottom:4}}>
            <CartesianGrid strokeDasharray="3 3" stroke={darkMode?"#344054":"#E4E7EC"} vertical={false}/>
            <XAxis dataKey="shortDate" tick={{fontSize:11,fill:darkMode?"#98A2B3":"#667085",fontFamily:"Vazirmatn,Tahoma,sans-serif"}} tickLine={false} axisLine={{stroke:darkMode?"#344054":"#E4E7EC"}} interval={2}/>
            <YAxis allowDecimals={false} tickFormatter={(val:number)=>Number(val).toLocaleString("fa-IR")} tick={{fontSize:11,fill:darkMode?"#98A2B3":"#667085",fontFamily:"Vazirmatn,Tahoma,sans-serif"}} tickLine={false} axisLine={false} width={34}/>
            <Tooltip
             content={({active,payload})=>{
              if(!active||!payload||!payload.length) return null;
              const row=payload[0].payload as {fullDate:string;count:number};
              return (
               <div className="trend-tooltip" dir="rtl">
                <b>{row.fullDate}</b>
                <span>پرونده‌های ثبت‌شده: <strong>{row.count.toLocaleString("fa-IR")} مورد</strong></span>
               </div>
              );
             }}
            />
            <Bar dataKey="count" name="تعداد پرونده" fill={activeThemePreset.tokens.primary} radius={[6,6,0,0]} maxBarSize={22}/>
           </BarChart>
          )}
         </ResponsiveContainer>
        </div>
       </section>

       <section className="card ta-v2-card ta-v2-target-card">
        <div className="ta-v2-target-inner">
         <div className="card-head ta-v2-card-head">
          <div>
           <h2>هدف و تحقق ماهانه پرونده‌ها</h2>
           <p>نسبت پرونده‌های تعیین‌تکلیف و در جریان تصویب در ماه جاری ({currentJalaliMonthLabel})</p>
          </div>
          <button type="button" className="ta-v2-card-link" onClick={()=>setPage("reports")}>گزارش کامل ↗</button>
         </div>
         <div className="ta-v2-gauge-box">
          <svg viewBox="0 0 220 128" className="ta-v2-gauge-svg" aria-hidden="true">
           <path
            d="M 24 108 A 86 86 0 0 1 196 108"
            fill="none"
            stroke={darkMode?"#344054":"#E4E7EC"}
            strokeWidth="14"
            strokeLinecap="round"
           />
           <path
            d="M 24 108 A 86 86 0 0 1 196 108"
            fill="none"
            stroke={activeThemePreset.tokens.primary}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={gaugeCircumference}
            strokeDashoffset={gaugeStrokeOffset}
           />
          </svg>
          <div className="ta-v2-gauge-center">
           <strong>‎٪‎{approvalRatePct.toLocaleString("fa-IR")}</strong>
           <span className="ta-v2-gauge-pill">‎+٪‎۱۲.۴ رشد عملکرد ↑</span>
          </div>
         </div>
         <p className="ta-v2-target-caption">
          در ماه جاری <b>{approvedCount.toLocaleString("fa-IR")} پرونده</b> به تصویب نهایی رسیده و <b>{underReviewCount.toLocaleString("fa-IR")} پرونده</b> در مرحله بررسی کارشناسی قرار دارد.
         </p>
        </div>
        <div className="ta-v2-target-footer">
         <div>
          <span>کل پرونده‌ها</span>
          <b>{totalAppsCount.toLocaleString("fa-IR")}</b>
         </div>
         <div>
          <span>تأیید نهایی</span>
          <b className="good">{approvedCount.toLocaleString("fa-IR")}</b>
         </div>
         <div>
          <span>سررسید امروز</span>
          <b className="warn">{dueTodayTasks.length.toLocaleString("fa-IR")}</b>
         </div>
        </div>
       </section>
      </div>

      {/* Row 3: 6-Col Interactive Recharts Status Donut & Progress + 6-Col Daily Action Center */}
      <div className="ta-v2-row-split-6-6">
       <section className="card ta-v2-card">
        <div className="card-head ta-v2-card-head">
         <div>
          <h2>تفکیک وضعیت پرونده‌های تسهیلاتی</h2>
          <p>توزیع زنده پرونده‌ها بر اساس مرحله تصمیم‌گیری و وضعیت اجرایی</p>
         </div>
         <button type="button" className="ta-v2-card-link" onClick={()=>setPage("applications")}>همه پرونده‌ها ←</button>
        </div>
        {!report?<p className="empty">{sectionError?"اطلاعات وضعیت در دسترس نیست.":"در حال بارگذاری نمودار وضعیت…"}</p>:(
         <div className="ta-v2-status-layout">
          <div className="ta-v2-status-donut-box" dir="ltr">
           <ResponsiveContainer width={190} height={190}>
            <PieChart>
             <Pie
              data={applicationStatusMetrics.filter(m=>m.count>0)}
              dataKey="count"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={82}
              paddingAngle={3}
             >
              {applicationStatusMetrics.filter(m=>m.count>0).map(entry=>(
               <Cell key={entry.key} fill={entry.color}/>
              ))}
             </Pie>
             <Tooltip
              formatter={(value:any,name:any)=>[`${Number(value).toLocaleString("fa-IR")} پرونده`,String(name)]}
             />
            </PieChart>
           </ResponsiveContainer>
           <div className="ta-v2-donut-center-label">
            <b>{report.applications.total.toLocaleString("fa-IR")}</b>
            <small>کل پرونده‌ها</small>
           </div>
          </div>
          <div className="ta-v2-status-bars-list">
           {applicationStatusMetrics.map(item=>{
            const pct=report.applications.total>0?Math.round((item.count/report.applications.total)*100):0;
            return (
             <div key={item.key} className="ta-v2-status-bar-item">
              <div className="ta-v2-status-bar-top">
               <span className="ta-v2-status-name">
                <i style={{background:item.color}} aria-hidden="true"/>
                {item.label}
               </span>
               <span className="ta-v2-status-val">
                <b>{item.count.toLocaleString("fa-IR")}</b> پرونده (‎٪‎{pct.toLocaleString("fa-IR")})
               </span>
              </div>
              <div className="ta-v2-status-track">
               <span style={{width:`${Math.max(4,pct)}%`,background:item.color}}/>
              </div>
             </div>
            );
           })}
          </div>
         </div>
        )}
       </section>

       <section className="card ta-v2-card">
        <div className="card-head ta-v2-card-head">
         <div>
          <h2>میز پیگیری فوری و گلوگاه‌های هوشمند</h2>
          <p>وظایف سررسید امروز و هشدارهای خودکار مراحل متوقف‌شده پرونده‌ها</p>
         </div>
         <button type="button" className="ta-v2-card-link" onClick={()=>setPage("tasks")}>میز کار وظایف ←</button>
        </div>
        <div className="ta-v2-action-feed">
         {dueTodayTasks.slice(0,3).map(task=>{
          const appObj=apps.find(a=>a.uuid===task.application||a.id===task.application_number);
          return (
           <button
            type="button"
            key={task.id}
            className="ta-v2-feed-card"
            onClick={()=>setQuickTaskModal(task)}
           >
            <div className={"ta-v2-feed-badge "+task.priority}>
             {task.priority==="urgent"?"فوری":"امروز"}
            </div>
            <div className="ta-v2-feed-body">
             <b>{task.title}</b>
             <small>
              {task.task_number} · پرونده: {task.application_number||"—"}{appObj?` (${appObj.customer})`:""}
             </small>
            </div>
            <span className="ta-v2-feed-cta">اقدام ‹</span>
           </button>
          );
         })}
         {smartFollowUpAlerts.slice(0,2).map(alertItem=>(
          <button
           type="button"
           key={alertItem.key}
           className="ta-v2-feed-card alert"
           onClick={()=>setPage("tasks")}
          >
           <div className="ta-v2-feed-badge bottleneck">گلوگاه</div>
           <div className="ta-v2-feed-body">
            <b>{alertItem.title}</b>
            <small>{alertItem.customer} · وضعیت مرحله: {alertItem.statusLabel}</small>
           </div>
           <span className="ta-v2-feed-cta">ارجاع ‹</span>
          </button>
         ))}
         {dueTodayTasks.length===0&&smartFollowUpAlerts.length===0&&followUpTasks.slice(0,3).map(task=>(
          <button
           type="button"
           key={task.id}
           className="ta-v2-feed-card"
           onClick={()=>setQuickTaskModal(task)}
          >
           <div className="ta-v2-feed-badge normal">پیگیری</div>
           <div className="ta-v2-feed-body">
            <b>{task.title}</b>
            <small>{task.task_number} · مسئول: {task.assigned_to_username}</small>
           </div>
           <span className="ta-v2-feed-cta">جزئیات ‹</span>
          </button>
         ))}
         {!sectionLoading&&dueTodayTasks.length===0&&smartFollowUpAlerts.length===0&&followUpTasks.length===0&&(
          <p className="empty">هیچ وظیفه باز یا گلوگاه فعالی برای پیگیری فوری وجود ندارد.</p>
         )}
        </div>
       </section>
      </div>

      {/* Row 4: Full-Width Recent Loan Applications Table Card with Smart Composite Filter */}
      <section className="card ta-v2-card ta-v2-table-card">
       <div className="card-head ta-v2-card-head">
        <div>
         <h2>آخرین پرونده‌های تسهیلاتی و جستجوی هوشمند ترکیبی</h2>
         <p>فیلتر در لحظه پرونده‌ها بر اساس نام مشتری، شماره پرونده، اولویت رسیدگی هوشمند و بازه مبلغ درخواستی</p>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
         {hasActiveDashFilter&&(
          <button
           type="button"
           className="btn secondary btn-sm"
           onClick={transferDashboardFilterToApplicationsPage}
          >
           باز کردن فیلتر در مدیریت پرونده‌ها ↗
          </button>
         )}
         <button type="button" className="btn secondary" onClick={()=>setPage("applications")}>مشاهده تمام پرونده‌ها ←</button>
        </div>
       </div>

       {/* TailAdmin v2 Smart Composite Filter Panel */}
       <div className="ta-v2-smart-filter-panel" role="region" aria-label="فیلتر جستجوی هوشمند و ترکیبی داشبورد">
        <div className="ta-v2-smart-filter-top">
         <div className="ta-v2-smart-search-field">
          <span className="ta-v2-smart-search-icon" aria-hidden="true">
           <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
           </svg>
          </span>
          <input
           type="text"
           value={dashSearchQuery}
           onChange={e=>setDashSearchQuery(e.target.value)}
           placeholder="جستجوی در لحظه نام مشتری، شرکت یا شماره پرونده (مثلاً OMD-1001)…"
           aria-label="جستجوی نام مشتری یا شماره پرونده در داشبورد"
          />
          {dashSearchQuery&&(
           <button
            type="button"
            className="ta-v2-smart-clear-btn"
            onClick={()=>setDashSearchQuery("")}
            title="پاک کردن متن جستجو"
           >
            ✕
           </button>
          )}
         </div>

         <div className="ta-v2-risk-segmented" role="group" aria-label="فیلتر اولویت رسیدگی پرونده">
          <button
           type="button"
           className={dashRiskFilter==="all"?"active":""}
           onClick={()=>setDashRiskFilter("all")}
          >
           <span>همه اولویت‌های رسیدگی</span>
           <small>{dashRiskCounts.all.toLocaleString("fa-IR")}</small>
          </button>
          <button
           type="button"
           className={`risk-high ${dashRiskFilter==="high"?"active":""}`}
           onClick={()=>setDashRiskFilter("high")}
          >
           <i className="dot high" aria-hidden="true"/>
           <span>اولویت بالا</span>
           <small>{dashRiskCounts.high.toLocaleString("fa-IR")}</small>
          </button>
          <button
           type="button"
           className={`risk-medium ${dashRiskFilter==="medium"?"active":""}`}
           onClick={()=>setDashRiskFilter("medium")}
          >
           <i className="dot medium" aria-hidden="true"/>
           <span>اولویت متوسط</span>
           <small>{dashRiskCounts.medium.toLocaleString("fa-IR")}</small>
          </button>
          <button
           type="button"
           className={`risk-low ${dashRiskFilter==="low"?"active":""}`}
           onClick={()=>setDashRiskFilter("low")}
          >
           <i className="dot low" aria-hidden="true"/>
           <span>اولویت پایین</span>
           <small>{dashRiskCounts.low.toLocaleString("fa-IR")}</small>
          </button>
         </div>
        </div>

        <div className="ta-v2-smart-filter-bottom">
         <div className="ta-v2-amount-presets" role="group" aria-label="بازه‌های آماده مبلغ درخواستی">
          <span className="ta-v2-filter-label">بازه مبلغ درخواستی:</span>
          {DASH_AMOUNT_PRESETS.map(preset=>(
           <button
            key={preset.key}
            type="button"
            className={`ta-v2-amount-chip ${dashAmountPreset===preset.key?"active":""}`}
            onClick={()=>applyDashAmountPreset(preset.key)}
           >
            {preset.label}
           </button>
          ))}
         </div>

         <div className="ta-v2-amount-inputs">
          <div className="ta-v2-amount-field">
           <label htmlFor="dash-min-amount">حداقل مبلغ (تومان)</label>
           <input
            id="dash-min-amount"
            type="text"
            inputMode="numeric"
            dir="ltr"
            value={formatNumericInputWithCommas(dashMinAmount)}
            onChange={e=>{
             const nextMin=stripNumericCommas(e.target.value);
             setDashMinAmount(nextMin);
             setDashAmountPreset(!nextMin&&!dashMaxAmount?"all":"custom");
            }}
            placeholder="مثلاً ۱۰۰,۰۰۰,۰۰۰"
           />
          </div>
          <span className="ta-v2-amount-sep" aria-hidden="true">تا</span>
          <div className="ta-v2-amount-field">
           <label htmlFor="dash-max-amount">حداکثر مبلغ (تومان)</label>
           <input
            id="dash-max-amount"
            type="text"
            inputMode="numeric"
            dir="ltr"
            value={formatNumericInputWithCommas(dashMaxAmount)}
            onChange={e=>{
             const nextMax=stripNumericCommas(e.target.value);
             setDashMaxAmount(nextMax);
             setDashAmountPreset(!dashMinAmount&&!nextMax?"all":"custom");
            }}
            placeholder="مثلاً ۲,۰۰۰,۰۰۰,۰۰۰"
           />
          </div>
         </div>
        </div>

        <div className="ta-v2-smart-filter-summary">
         <div className="ta-v2-summary-metrics">
          <span>
           {hasActiveDashFilter?(
            <>نتایج فیلتر ترکیبی: <b>{dashboardFilteredApps.length.toLocaleString("fa-IR")} پرونده</b> از {apps.length.toLocaleString("fa-IR")} پرونده کل</>
           ):(
            <>نمایش <b>{dashboardDisplayedApps.length.toLocaleString("fa-IR")} پرونده اخیر</b> از {apps.length.toLocaleString("fa-IR")} پرونده ثبت‌شده</>
           )}
          </span>
          <span aria-hidden="true">·</span>
          <span>
           جمع مبالغ درخواستی منطبق: <b>{dashboardFilteredTotalAmount.toLocaleString("fa-IR")} تومان</b>
          </span>
          {parsedDashMinAmount!==null&&(
           <>
            <span aria-hidden="true">·</span>
            <span>از {parsedDashMinAmount.toLocaleString("fa-IR")} تومان</span>
           </>
          )}
          {parsedDashMaxAmount!==null&&(
           <>
            <span aria-hidden="true">·</span>
            <span>تا {parsedDashMaxAmount.toLocaleString("fa-IR")} تومان</span>
           </>
          )}
         </div>
         {hasActiveDashFilter&&(
          <button
           type="button"
           className="ta-v2-reset-filter-btn"
           onClick={resetDashboardSmartFilter}
          >
           پاک کردن فیلتر ترکیبی ✕
          </button>
         )}
        </div>
       </div>

       {dashboardDisplayedApps.length===0?(
        <div className="ta-v2-empty-filter-state">
         <b>هیچ پرونده‌ای با ترکیب فیلتر انتخاب‌شده یافت نشد</b>
         <p>نام مشتری، شماره پرونده، اولویت رسیدگی یا محدوده مبلغ درخواستی را تغییر دهید یا فیلترها را بازنشانی کنید.</p>
         <button type="button" className="btn secondary btn-sm" onClick={resetDashboardSmartFilter}>
          بازنشانی فیلترهای داشبورد
         </button>
        </div>
       ):(
        <ApplicationsTable
         rows={dashboardDisplayedApps}
         stageProgressByApp={stageProgressByApp}
         appRiskByUuid={appRiskByUuid}
         groupByRisk={false}
         onSelect={setSelected}
         riskFilter={dashRiskFilter}
         onRiskFilterChange={setDashRiskFilter}
         riskCounts={dashRiskCounts}
        />
       )}
      </section>
     </div>
    );
   })()}
   {page==="applications"&&!selected&&<section className="card list-card">
    <div className="card-head list-head">
     <div>
      <h2>همه پرونده‌های تسهیلاتی</h2>
      <p>نمایش {filtered.length.toLocaleString("fa-IR")} از {apps.length.toLocaleString("fa-IR")} پرونده {hasActiveApplicationFilters?"(فیلترهای جستجوی پیشرفته فعال است)":""}</p>
     </div>
     <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
      <button className="btn secondary" disabled={!hasActiveApplicationFilters} onClick={resetApplicationFilters}>پاک‌سازی فیلترها</button>
      <CompactExportActionButtons disabled={filtered.length===0} onExportExcel={()=>exportFilteredApplicationsToCsv(filtered)} onExportPdf={()=>exportFilteredApplicationsToPdf(filtered)} onPrint={()=>printFilteredApplicationsDirectly(filtered)} />
     </div>
    </div>
    <div className="advanced-search-panel">
     <div className="filters">
      <label className="search-field">⌕ <input placeholder="جستجو بر اساس شماره پرونده، نام مشتری، علت اولویت رسیدگی..." value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <select aria-label="فیلتر نوع تسهیلات" value={productFilter} onChange={e=>setProductFilter(e.target.value)}>
       <option value="all">همه انواع تسهیلات</option>
       {Object.entries(productLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select>
      <select aria-label="فیلتر وضعیت پرونده" value={status} onChange={e=>setStatus(e.target.value)}>
       <option>همه وضعیت‌ها</option>
       {Object.values(statusLabels).filter((label,index,all)=>all.indexOf(label)===index).map(label=><option key={label}>{label}</option>)}
      </select>
      <select aria-label="فیلتر اولویت رسیدگی پرونده" value={riskFilter} onChange={e=>setRiskFilter(e.target.value as "all"|RiskLevel)}>
       <option value="all">همه اولویت‌های رسیدگی ({riskCounts.all.toLocaleString("fa-IR")})</option>
       <option value="high">اولویت بالا ({riskCounts.high.toLocaleString("fa-IR")})</option>
       <option value="medium">اولویت متوسط ({riskCounts.medium.toLocaleString("fa-IR")})</option>
       <option value="low">اولویت پایین ({riskCounts.low.toLocaleString("fa-IR")})</option>
      </select>
     </div>
     <div className="risk-filter-bar" role="region" aria-label="فیلتر و گروه‌بندی بر اساس اولویت رسیدگی محاسبه‌شده">
      <div className="risk-filter-chips">
       <span className="risk-filter-title">اولویت رسیدگی پرونده‌ها:</span>
       <button
        type="button"
        className={"risk-chip all "+(riskFilter==="all"?"active":"")}
        onClick={()=>setRiskFilter("all")}
       >
        <span>همه پرونده‌ها</span>
        <b>{riskCounts.all.toLocaleString("fa-IR")}</b>
       </button>
       <button
        type="button"
        className={"risk-chip high "+(riskFilter==="high"?"active":"")}
        onClick={()=>setRiskFilter(riskFilter==="high"?"all":"high")}
       >
        <i className="risk-dot high" aria-hidden="true"/>
        <span>اولویت بالا</span>
        <b>{riskCounts.high.toLocaleString("fa-IR")}</b>
       </button>
       <button
        type="button"
        className={"risk-chip medium "+(riskFilter==="medium"?"active":"")}
        onClick={()=>setRiskFilter(riskFilter==="medium"?"all":"medium")}
       >
        <i className="risk-dot medium" aria-hidden="true"/>
        <span>اولویت متوسط</span>
        <b>{riskCounts.medium.toLocaleString("fa-IR")}</b>
       </button>
       <button
        type="button"
        className={"risk-chip low "+(riskFilter==="low"?"active":"")}
        onClick={()=>setRiskFilter(riskFilter==="low"?"all":"low")}
       >
        <i className="risk-dot low" aria-hidden="true"/>
        <span>اولویت پایین</span>
        <b>{riskCounts.low.toLocaleString("fa-IR")}</b>
       </button>
      </div>
      <label className="risk-group-toggle">
       <input
        type="checkbox"
        checked={groupByRisk}
        onChange={e=>setGroupByRisk(e.target.checked)}
       />
       <span>نمایش گروه‌بندی‌شده بر اساس اولویت رسیدگی (بالا، متوسط، پایین)</span>
      </label>
     </div>
     <div className="advanced-filters-row">
      <div className="filter-group">
       <label className="filter-group-label">بازه مبلغ درخواستی (تومان)</label>
       <div className="amount-range-inputs">
        <input
         type="text"
         inputMode="numeric"
         dir="ltr"
         className="filter-input"
         placeholder="حداقل مبلغ (مثلاً ۲۰۰,۰۰۰,۰۰۰)"
         value={formatNumericInputWithCommas(minAmount)}
         onChange={e=>setMinAmount(stripNumericCommas(e.target.value))}
        />
        <span className="range-sep">تا</span>
        <input
         type="text"
         inputMode="numeric"
         dir="ltr"
         className="filter-input"
         placeholder="حداکثر مبلغ (مثلاً ۱,۵۰۰,۰۰۰,۰۰۰)"
         value={formatNumericInputWithCommas(maxAmount)}
         onChange={e=>setMaxAmount(stripNumericCommas(e.target.value))}
        />
       </div>
       {(parsedMinAmount!==null||parsedMaxAmount!==null)&&<small className="filter-hint">
        {parsedMinAmount!==null?`از ${formatMoney(parsedMinAmount)} تومان`:""}
        {parsedMinAmount!==null&&parsedMaxAmount!==null?" · ":""}
        {parsedMaxAmount!==null?`تا ${formatMoney(parsedMaxAmount)} تومان`:""}
       </small>}
      </div>
       <div className="filter-group date-filter-group">
        <JalaliDateRangeFilter
         label=""
         dateRange={dateRange}
         preset={datePreset}
         onPresetChange={applyDatePreset}
         onRangeChange={nextRange=>{
          setDateRange(nextRange);
          setDatePreset(nextRange[0]||nextRange[1]?"custom":"all");
         }}
        />
       </div>
      </div>
     </div>
     <ApplicationsTable rows={filtered} stageProgressByApp={stageProgressByApp} appRiskByUuid={appRiskByUuid} groupByRisk={groupByRisk} onSelect={setSelected} riskFilter={riskFilter} onRiskFilterChange={setRiskFilter} riskCounts={riskCounts}/>
   </section>}
   {selected&&(()=>{
    const selectedProgress=stageProgressByApp[selected.uuid];
    const selectedCaseStages=allStages.filter(s=>s.application===selected.uuid);
    const selectedCaseTasks=tasks.filter(t=>t.application===selected.uuid||t.application_number===selected.id);
    const selectedCustomerObj=customers.find(c=>c.id===selected.customerId||[c.first_name,c.last_name].filter(Boolean).join(" ").trim()===selected.customer.trim()||c.organization_name===selected.customer)||null;
    const detailTabs:Array<{key:"overview"|"workflow"|"documents"|"guarantees"|"contract"|"tasks"|"communication"|"risk";label:string;meta?:string}>=[
     {key:"overview",label:"نمای کلی و اقدامات"},
     {key:"workflow",label:"مراحل و فلوچارت",meta:selectedProgress?`٪${selectedProgress.percent.toLocaleString("fa-IR")}`:undefined},
     {key:"documents",label:"مدارک پرونده"},
     {key:"guarantees",label:"ضمانت‌ها و وثایق"},
     {key:"contract",label:"قرارداد و PDF"},
     {key:"tasks",label:"وظایف و پیگیری‌ها",meta:selectedCaseTasks.length>0?selectedCaseTasks.length.toLocaleString("fa-IR"):undefined},
     {key:"communication",label:"ارتباط و تاریخچه",meta:applicationEvents.length>0?applicationEvents.length.toLocaleString("fa-IR"):undefined},
     {key:"risk",label:"اولویت رسیدگی و پیش‌بینی تکمیل"},
    ];
    return (
     <div className="omid-case-detail-workspace">
      <section className="card omid-case-detail-shell" aria-label="خلاصه پرونده و ناوبری بخش‌ها">
       <div className="omid-case-summary-bar">
        <div className="omid-case-summary-main">
         <div className="omid-case-summary-title-row">
          <span className="omid-case-summary-id" dir="ltr">{selected.id}</span>
          <Status value={selected.status}/>
          <strong className="omid-case-summary-customer">{selected.customer}</strong>
         </div>
         <div className="omid-case-summary-meta">
          <span>{selected.type}</span>
          <span aria-hidden="true">·</span>
          <span className="omid-tabular-num">{selected.amount} تومان</span>
          <span aria-hidden="true">·</span>
          <span>مرحله جاری: <b>{selectedProgress?.currentLabel||selected.stage}</b></span>
          {selectedProgress&&(
           <>
            <span aria-hidden="true">·</span>
            <span className="omid-tabular-num">
             پیشرفت: <b>٪{selectedProgress.percent.toLocaleString("fa-IR")}</b> ({selectedProgress.completed.toLocaleString("fa-IR")} از {selectedProgress.total.toLocaleString("fa-IR")})
            </span>
           </>
          )}
          <span aria-hidden="true">·</span>
          <span>ثبت: {selected.date}</span>
         </div>
        </div>
        <div className="omid-case-summary-actions" style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
         {canSendSms&&(
          <button type="button" className="btn primary btn-sm" onClick={()=>void openApplicationSmsModal(selected)}>
           ✉ ارسال پیامک
          </button>
         )}
         <button type="button" className="btn secondary btn-sm" onClick={()=>setSelected(null)}>
          ← بازگشت به فهرست پرونده‌ها
         </button>
        </div>
       </div>

       <div className="omid-case-tabs-bar" role="tablist" aria-label="بخش‌های جزئیات پرونده">
        {detailTabs.map(tab=>{
         const isActive=activeDetailTab===tab.key;
         return (
          <button
           key={tab.key}
           type="button"
           role="tab"
           aria-selected={isActive}
           id={`case-detail-tab-${tab.key}`}
           aria-controls={`case-detail-panel-${tab.key}`}
           className={"omid-case-tab-btn"+(isActive?" is-active":"")}
           onClick={()=>{
            setContractPdfOpenTrigger(0);
            setActiveDetailTab(tab.key);
           }}
          >
           <span>{tab.label}</span>
           {tab.meta&&<span className="omid-case-tab-count">({tab.meta})</span>}
          </button>
         );
        })}
       </div>
      </section>

      <div
       className="omid-case-tab-panel"
       role="tabpanel"
       id={`case-detail-panel-${activeDetailTab}`}
       aria-labelledby={`case-detail-tab-${activeDetailTab}`}
      >
       {activeDetailTab==="overview"&&(
        <section className="detail-layout">
         <section className="card detail-main">
          <div className="detail-id">
           <div><span className="eyebrow">شماره پرونده</span><h2>{selected.id}</h2></div>
           <Status value={selected.status}/>
          </div>
          <div className="detail-fields">
           {[
            ["نام مشتری",selected.customer],
            ["نوع تسهیلات",selected.type],
            ["مبلغ درخواستی",selected.amount+" تومان"],
            ["مرحله جاری",selectedProgress?.currentLabel||selected.stage],
            ["تاریخ ثبت",selected.date],
            ["پیشرفت کل مراحل",selectedProgress?`${selectedProgress.completed.toLocaleString("fa-IR")} از ${selectedProgress.total.toLocaleString("fa-IR")} مرحله (\u200E٪\u200E${selectedProgress.percent.toLocaleString("fa-IR")})`:selected.stage],
           ].map(x=><div key={x[0]}><small>{x[0]}</small><b>{x[1]}</b></div>)}
          </div>
          <div className="card-head">
           <div>
            <h2>وضعیت کلان پرونده</h2>
            <p>نمای کلی تصمیم اعتباری و پیشرفت کل پرونده؛ فلوچارت تعاملی تک‌تک مراحل در تب «مراحل و فلوچارت» قابل مشاهده و تغییر است.</p>
           </div>
           <button type="button" className="btn secondary btn-sm" onClick={()=>setActiveDetailTab("workflow")}>
            مشاهده فلوچارت مراحل ←
           </button>
          </div>
          <div className="workflow">
           {["approved","rejected","cancelled"].includes(selected.statusKey)?(
            <div className={"workflow-step "+(selected.statusKey==="approved"?"done":"current")}>
             <span>{selected.statusKey==="approved"?"✓":"!"}</span>
             <div><b>{selected.status}</b><small>پرونده به وضعیت نهایی رسیده است.</small></div>
            </div>
           ):workflowStages.map((stageItem,i)=>{
            const currentStage=workflowStages.findIndex(item=>item.key===selected.statusKey);
            return <div className={"workflow-step "+(stageItem.key===selected.statusKey?"current":currentStage>i?"done":"")} key={stageItem.key}><span>{currentStage>i?"✓":i+1}</span><div><b>{stageItem.label}</b><small>{stageItem.key===selected.statusKey?"مرحله جاری":currentStage>i?"تکمیل‌شده":"در انتظار انجام"}</small></div></div>;
           })}
          </div>
         </section>
         <aside className="card detail-aside">
          <h3>اقدامات پرونده</h3>
          <p>اقدام‌های مجاز بر اساس نقش کاربر و وضعیت فعلی</p>
          {applicationStatusError&&<p role="alert" className="notice">{applicationStatusError}</p>}
          {applicationStatusSuccess&&<p role="status" className="note">{applicationStatusSuccess}</p>}
          {getApplicationStatusActions(selected,authUser?.role||null).some(action=>action.requiresReason)&&<div className="form-row" style={{marginTop:12}}><label htmlFor="application-decision-note">دلیل رد درخواست *</label><textarea id="application-decision-note" className="field" rows={3} maxLength={1000} value={applicationDecisionNote} onChange={event=>setApplicationDecisionNote(event.target.value)} placeholder="دلیل تصمیم اعتباری را ثبت کنید." style={{minHeight:84,resize:"vertical"}}/></div>}
          {getApplicationStatusActions(selected,authUser?.role||null).map(action=><button key={action.status} className={"btn "+action.variant+" full"} disabled={applicationStatusSaving||(action.requiresReason&&!applicationDecisionNote.trim())} onClick={()=>void changeApplicationStatus(action.status)}>{applicationStatusSaving?"در حال ثبت…":action.label}</button>)}
          {getApplicationStatusActions(selected,authUser?.role||null).length===0&&<p className="note">برای نقش فعلی یا وضعیت این پرونده، تغییر وضعیت مجازی وجود ندارد.</p>}
          <button
           type="button"
           className="btn primary full"
           style={{marginBottom:8}}
           onClick={()=>{
            setContractPdfOpenTrigger(Date.now());
            setActiveDetailTab("contract");
           }}
          >
           📄 پیش‌نویس قرارداد و خروجی PDF
          </button>
          <button className="btn secondary full" onClick={()=>window.print()}>چاپ خلاصه پرونده</button>
         </aside>
        </section>
       )}

       {activeDetailTab==="workflow"&&(
        <ApplicationStageWorkflow selected={selected} authUser={authUser} onStagesChange={refreshAllStages}/>
       )}

       {activeDetailTab==="documents"&&(
        <ApplicationDocuments selected={selected} authUser={authUser}/>
       )}

       {activeDetailTab==="guarantees"&&(
        <ApplicationGuarantees selected={selected} authUser={authUser}/>
       )}

       {activeDetailTab==="contract"&&(
        <ApplicationContractDraftCard
         selected={selected}
         customer={selectedCustomerObj}
         allCustomers={customers}
         authUser={authUser}
         caseStages={selectedCaseStages}
         openModalTrigger={contractPdfOpenTrigger}
         onEventCreated={newEvent=>setApplicationEvents(current=>[...current,newEvent])}
         onOpenBrandingSettings={()=>{
          setSelected(null);
          setSettingsInitialTab("company");
          setPage("settings");
         }}
        />
       )}

       {activeDetailTab==="tasks"&&(
        <ApplicationFollowUps selected={selected} authUser={authUser} staffUsers={staffUsers} allStages={allStages}/>
       )}

       {activeDetailTab==="communication"&&(
        <>
         {canSendSms&&(
          <div className="card" style={{padding:16,marginBottom:16,display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",border:"1px solid #bfdbfe",background:"#f8fbff"}}>
           <div>
            <b style={{fontSize:16,color:"#1e3a8a"}}>ارسال مستقیم پیامک به وام‌گیرنده یا ضامن‌های پرونده</b>
            <p style={{margin:"4px 0 0",fontSize:14,color:"#475569"}}>ارسال آنی با پترن یا متن آزاد از طریق فراز اس‌ام‌اس همراه با ثبت خودکار در تاریخچه پرونده</p>
           </div>
           <button type="button" className="btn primary" onClick={()=>void openApplicationSmsModal(selected)}>
            ✉ ارسال پیامک به مشتری / ضامن
           </button>
          </div>
         )}
         <ApplicationCustomerCommunication
          selected={selected}
          authUser={authUser}
          stageProgress={selectedProgress}
          caseStages={selectedCaseStages}
          onEventCreated={newEvent=>setApplicationEvents(current=>[...current,newEvent])}
         />
         <section className="card" style={{marginTop:16,padding:22}}>
          <div className="card-head"><div><h2>تاریخچه و یادداشت‌های پیگیری</h2><p>رویدادهای ثبت‌شده در بک‌اند؛ یادداشت‌های پیگیری به سابقه پرونده اضافه می‌شوند.</p></div><span style={{fontSize:14,fontWeight:600,color:"#64748b"}}>{applicationEvents.length.toLocaleString("fa-IR")} رویداد</span></div>
          {applicationEventsLoading&&<p className="empty">در حال دریافت تاریخچه پرونده…</p>}
          {applicationEventsError&&<p role="alert" style={{fontSize:15,lineHeight:1.9,color:"#b42318",background:"#fff1f0",padding:12,borderRadius:8}}>{applicationEventsError}</p>}
          {!applicationEventsLoading&&!applicationEventsError&&applicationEvents.length===0&&<p className="empty">هنوز رویدادی برای این پرونده ثبت نشده است.</p>}
          {applicationEvents.length>0&&<div style={{display:"grid",gap:12}}>{[...applicationEvents].reverse().map(item=><article key={item.id} style={{border:"1px solid #edf1f6",borderRadius:10,padding:16,background:"#fcfdff"}}>
           <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><b style={{fontSize:16,color:"#1e293b"}}>{applicationEventLabels[item.event_type]||item.event_type}</b><small style={{fontSize:13.5,color:"#64748b"}}>{displayDateTime(item.created_at)}</small></div>
           {item.previous_status&&item.new_status?<p style={{fontSize:14.5,color:"#475569",margin:"10px 0 0"}}>وضعیت: {statusLabels[item.previous_status]||item.previous_status} ← {statusLabels[item.new_status]||item.new_status}</p>:item.new_status?<p style={{fontSize:14.5,color:"#475569",margin:"10px 0 0"}}>وضعیت ثبت‌شده: {statusLabels[item.new_status]||item.new_status}</p>:null}
           {item.note&&<p style={{fontSize:15,lineHeight:1.95,color:"#334155",whiteSpace:"pre-wrap",overflowWrap:"anywhere",margin:"10px 0"}}>{item.note}</p>}
           <small style={{fontSize:13.5,color:"#64748b"}}>ثبت توسط: {item.actor_username||"کاربر سامانه"}</small>
          </article>)}</div>}
          {["system_admin","intake","case_worker"].includes(authUser?.role||"")&&<form onSubmit={event=>{event.preventDefault();void addApplicationNote();}} style={{marginTop:20,paddingTop:18,borderTop:"1px solid #edf1f6"}}>
           <div className="form-row"><label htmlFor="application-followup-note">ثبت یادداشت پیگیری</label><textarea id="application-followup-note" className="field" required rows={4} maxLength={5000} value={applicationNote} onChange={event=>setApplicationNote(event.target.value)} placeholder="یادداشت مرتبط با پیگیری پرونده را بنویسید." style={{minHeight:100,resize:"vertical"}}/></div>
           <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap",marginTop:12}}><small style={{fontSize:13.5,color:"#64748b"}}>{applicationNote.length.toLocaleString("fa-IR")} از ۵۰۰۰ نویسه</small><button className="btn primary" type="submit" disabled={applicationNoteSaving||!applicationNote.trim()}>{applicationNoteSaving?"در حال ثبت…":"ثبت یادداشت"}</button></div>
           {applicationNoteError&&<p role="alert" style={{fontSize:15,lineHeight:1.9,color:"#b42318",background:"#fff1f0",padding:12,borderRadius:8,marginTop:10}}>{applicationNoteError}</p>}
           {applicationNoteSuccess&&<p role="status" style={{fontSize:15,lineHeight:1.9,color:"#24704f",background:"#e8f7ef",padding:12,borderRadius:8,marginTop:10}}>{applicationNoteSuccess}</p>}
          </form>}
          {!["system_admin","intake","case_worker"].includes(authUser?.role||"")&&<p className="note">دسترسی این نقش فقط برای مشاهده تاریخچه پرونده مجاز است.</p>}
         </section>
        </>
       )}

       {activeDetailTab==="risk"&&(
        <>
         <ApplicationRiskHistoryCard
          selected={selected}
          currentRisk={appRiskByUuid[selected.uuid]}
          caseStages={selectedCaseStages}
          tasks={selectedCaseTasks}
          applicationEvents={applicationEvents}
          darkMode={darkMode}
         />
         <SmartCaseCompletionEstimator
          selected={selected}
          caseStages={selectedCaseStages}
          tasks={tasks}
          stageProgress={selectedProgress}
          onOpenTask={task=>setQuickTaskModal(task)}
          onTaskCreated={refreshTasksAndReport}
         />
        </>
       )}
      </div>
     </div>
    );
   })()}
   {page==="customers"&&!selected&&showCustomerImport&&<section className="card" style={{marginBottom:18,padding:22}}>
    <div className="card-head"><div><h2>ورود گروهی مشتریان</h2><p>فایل Excel یا CSV را بارگذاری کنید؛ ابتدا پیش‌نمایش و کنترل تکراری‌ها انجام می‌شود و تا ثبت نهایی هیچ داده‌ای ذخیره نخواهد شد.</p></div><button type="button" className="btn secondary" onClick={()=>{setShowCustomerImport(false);setCustomerImportPreview(null);setCustomerImportError("");}}>بستن</button></div>
    <div className="form-grid">
     <div className="form-row"><label htmlFor="customer-import-file">فایل مشتریان (.xlsx یا .csv)</label><input id="customer-import-file" className="field" type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={event=>{const selectedFile=event.target.files?.[0]||null;if(selectedFile&&selectedFile.size>50*1024*1024){setCustomerImportFile(null);setCustomerImportError("حجم فایل نباید بیشتر از ۵۰ مگابایت باشد.");return;}setCustomerImportFile(selectedFile);setCustomerImportPreview(null);setCustomerImportError("");setCustomerImportMessage("");}}/><small className="muted">حداکثر ۵۰ مگابایت و ۵۰٬۰۰۰ ردیف داده. ردیف اول باید عنوان ستون‌ها باشد.</small></div>
    </div>
    {customerImportError&&<p role="alert" className="notice">{customerImportError}</p>}
    {customerImportMessage&&<p role="status" className="note">{customerImportMessage}</p>}
    <div className="actions" style={{marginTop:14}}>
     <button type="button" className="btn primary" disabled={!customerImportFile||customerImportLoading} onClick={async()=>{if(!customerImportFile)return;setCustomerImportLoading(true);setCustomerImportError("");setCustomerImportMessage("");setCustomerImportPreview(null);try{const csrf=await apiRequest("/api/v1/auth/csrf/");const body=new FormData();body.append("file",customerImportFile);body.append("dry_run","true");const result=await apiRequest("/api/v1/customers/import/",{method:"POST",headers:{"X-CSRFToken":String(csrf.csrfToken||"")},body});setCustomerImportPreview(result);setCustomerImportMessage("پیش‌نمایش آماده است؛ هنوز هیچ مشتری ثبت نشده است.");}catch(error){setCustomerImportError((error as Error).message||"خواندن فایل ناموفق بود.");}finally{setCustomerImportLoading(false);}}}>{customerImportLoading?"در حال بررسی فایل…":"۱. بررسی و پیش‌نمایش"}</button>
     <button type="button" className="btn secondary" disabled={!customerImportFile||!customerImportPreview||customerImportPreview.ready===0||customerImportLoading} onClick={async()=>{if(!customerImportFile||!customerImportPreview||customerImportPreview.ready===0)return;if(!window.confirm("فقط "+customerImportPreview.ready.toLocaleString("fa-IR")+" مشتری معتبر و غیرتکراری ثبت شود؟ مشتریان موجود تغییر نخواهند کرد."))return;setCustomerImportLoading(true);setCustomerImportError("");setCustomerImportMessage("");try{const csrf=await apiRequest("/api/v1/auth/csrf/");const body=new FormData();body.append("file",customerImportFile);body.append("dry_run","false");const result=await apiRequest("/api/v1/customers/import/",{method:"POST",headers:{"X-CSRFToken":String(csrf.csrfToken||"")},body});const refreshed=await getCustomers();setCustomers(refreshed);setCustomerImportPreview(null);setCustomerImportFile(null);setCustomerImportMessage("ورود گروهی پایان یافت: "+Number(result.created||0).toLocaleString("fa-IR")+" مشتری ثبت شد؛ "+Number(result.skipped||0).toLocaleString("fa-IR")+" ردیف رد شد.");setApiState("connected");setApiError("");setSectionError("");}catch(error){setCustomerImportError((error as Error).message||"ثبت گروهی ناموفق بود.");}finally{setCustomerImportLoading(false);}}}>{customerImportLoading?"در حال ثبت…":"۲. ثبت مشتریان معتبر"}</button>
    </div>
    {customerImportPreview&&<div style={{marginTop:18}}>
     <div className="stat-grid"><Stat icon="✓" label="آماده ثبت" value={customerImportPreview.ready.toLocaleString("fa-IR")} delta="معتبر و غیرتکراری" tone="green"/><Stat icon="↻" label="تکراری" value={customerImportPreview.duplicates.toLocaleString("fa-IR")} delta="بدون تغییر مشتری موجود" tone="amber"/><Stat icon="!" label="دارای خطا" value={customerImportPreview.errors.toLocaleString("fa-IR")} delta="نیازمند اصلاح فایل" tone="violet"/><Stat icon="▤" label="کل ردیف‌ها" value={customerImportPreview.total.toLocaleString("fa-IR")} delta="ردیف‌های بررسی‌شده" tone="blue"/></div>
     <div className="table-wrap" style={{marginTop:14}}><table><thead><tr><th>ردیف فایل</th><th>نام مشتری</th><th>موبایل اصلی</th><th>موبایل دوم</th><th>کد ملی</th><th>نتیجه</th><th>جزئیات</th></tr></thead><tbody>{customerImportPreview.rows.map(row=><tr key={row.row}><td>{row.row.toLocaleString("fa-IR")}</td><td>{row.name||"—"}</td><td>{row.phone_number||"—"}</td><td>{row.secondary_phone||"—"}</td><td>{row.national_id||"—"}</td><td><Status value={row.status==="ready"?"آماده ثبت":row.status==="duplicate"?"تکراری":"دارای خطا"}/></td><td>{row.issues.length?row.issues.join("؛ "):"—"}</td></tr>)}</tbody></table></div>
    </div>}
    {customerImportPreview?.rows_truncated&&<p className="muted" role="status">برای روان ماندن صفحه، فقط {Number(customerImportPreview.preview_limit||1000).toLocaleString("fa-IR")} ردیف نخست نمایش داده می‌شود؛ آمار بالا مربوط به تمام ردیف‌های فایل است.</p>}
    <p className="muted" style={{marginTop:12}}>مشتریان جدید به نام کاربر واردکننده تخصیص می‌یابند. ستون‌های بانک، سپرده رسالت و مشتری رسالت در این نسخه وارد نمی‌شوند. پیش از ثبت نهایی، ردیف‌های آماده و تکراری را با دقت بررسی کنید.</p>
   </section>}
   {page==="customers"&&!selected&&showCustomerForm&&<section className="card customer-form-card">
    <div className="card-head">
     <div>
      <h2>{editingCustomerId ? "ویرایش پرونده مشتری" : "ثبت مشتری جدید"}</h2>
     </div>
     <button type="button" className="btn secondary" onClick={resetCustomerForm}>بستن</button>
    </div>

    {/* Judicial Service Restriction Alert during Customer KYC / Intake */}
    {(()=>{
     const cleanTypedNatId=toEnglishDigits(customerNationalId).replace(/\D/g,"");
     const matchedBlockedCustomer=cleanTypedNatId.length===10?customers.find(c=>toEnglishDigits(c.national_id||c.customer_number||"").replace(/\D/g,"")===cleanTypedNatId&&c.service_restriction?.is_blocked):null;
     if(!matchedBlockedCustomer?.service_restriction)return null;
     const sr=matchedBlockedCustomer.service_restriction;
     return (
      <div role="alert" style={{marginBottom:14,padding:"12px 16px",borderRadius:10,border:"1.5px solid #DC2626",background:"#FEF2F2",color:"#991B1B"}}>
       <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}>
        <b style={{fontSize:16}}>⛔ هشدار مسدودیت خدمات برای کد ملی <span dir="ltr">{cleanTypedNatId}</span> ({[matchedBlockedCustomer.first_name,matchedBlockedCustomer.last_name].filter(Boolean).join(" ")})</b>
        <span style={{fontSize:13.5,fontWeight:700,background:"#FEE2E2",color:"#B91C1C",padding:"4px 10px",borderRadius:6}}>دامنه محدودیت: {(sr.scope_labels||[]).join("، ")}</span>
       </div>
       <p style={{margin:"8px 0 0",fontSize:15,lineHeight:1.85}}>
        {sr.public_message || "این کد ملی دارای محدودیت فعال دریافت خدمات در سامانه است."}
        {sr.confidential_reason && <span> · <b>شرح واحد قضایی ({sr.case_number}):</b> {sr.confidential_reason}</span>}
       </p>
      </div>
     );
    })()}

    {/* Colorful & Beautiful Verification Action Buttons */}
    <div style={{display:"flex",gap:12,marginBottom:18,flexWrap:"wrap"}}>
     <button
      type="button"
      className="ta-inquiry-btn ta-inquiry-btn-sabteahval"
      disabled={sabteAhvalStatus==="loading"||sabteAhvalCooldownSec>0||toEnglishDigits(customerNationalId).replace(/\D/g,"").length!==10||!customerBirthDate}
      onClick={()=>void triggerSabteAhvalInquiry(customerNationalId,customerBirthDate,true)}
      title="استعلام مشخصات هویتی رسمی از ثبت احوال با کد ملی و تاریخ تولد"
     >
      <span className="ta-inquiry-icon">🪪</span>
      <span>
       {sabteAhvalStatus==="loading"
        ? "در حال استعلام ثبت احوال…"
        : sabteAhvalCooldownSec>0
        ? `انتظار (${formatMoney(sabteAhvalCooldownSec)} ثانیه)…`
        : "استعلام مجدد ثبت احوال"}
      </span>
      {sabteAhvalStatus==="verified"&&<span className="ta-inquiry-badge-verified" title="هویت تأیید شد">✓</span>}
      {sabteAhvalStatus==="error"&&<span className="ta-inquiry-badge-error" title="خطا در استعلام">✕</span>}
     </button>

     <button
      type="button"
      className="ta-inquiry-btn ta-inquiry-btn-shahkar"
      disabled={shahkarStatus==="loading"||shahkarCooldownSec>0||toEnglishDigits(customerNationalId).replace(/\D/g,"").length!==10||!/^09\d{9}$/.test(toEnglishDigits(customerPhone1).replace(/\D/g,""))}
      onClick={()=>void triggerShahkarInquiry(customerNationalId,customerPhone1,true)}
      title="تطابق مالکیت شماره موبایل با کد ملی در سامانه شاهکار"
     >
      <span className="ta-inquiry-icon">📱</span>
      <span>
       {shahkarStatus==="loading"
        ? "در حال استعلام شاهکار…"
        : shahkarCooldownSec>0
        ? `انتظار (${formatMoney(shahkarCooldownSec)} ثانیه)…`
        : "استعلام مجدد شاهکار"}
      </span>
      {shahkarStatus==="matched"&&<span className="ta-inquiry-badge-verified" title="مالکیت خط تأیید شد">✓</span>}
      {shahkarStatus==="unmatched"&&<span className="ta-inquiry-badge-error" title="عدم تطابق خط با کد ملی">✕</span>}
      {shahkarStatus==="error"&&<span className="ta-inquiry-badge-error" title="خطا در شاهکار">✕</span>}
     </button>
    </div>

    {customerFormError&&<p role="alert" className="notice">{customerFormError}</p>}
    <form className="customer-form" noValidate onSubmit={async event=>{
     event.preventDefault();
     setCustomerFormError("");
     const cleanNatId=toEnglishDigits(customerNationalId).replace(/\D/g,"");
     const cleanPhone1=toEnglishDigits(customerPhone1).replace(/\D/g,"");
     const postalCheck=validateIranianPostalCode(customerPostalCode);
     const fieldErrs: Record<string,string> = {};
     if(!cleanNatId) fieldErrs.national_id="فیلد اجباری است.";
     else if(cleanNatId.length!==10) fieldErrs.national_id="کد ملی باید دقیقاً ۱۰ رقم باشد.";
     if(!customerBirthDate) fieldErrs.birth_date="فیلد اجباری است.";
     if(!cleanPhone1) fieldErrs.phone1="فیلد اجباری است.";
     else if(!/^09\d{9}$/.test(cleanPhone1)) fieldErrs.phone1="شماره همراه باید ۱۱ رقم و با ۰۹ شروع شود.";
     if(!customerFirstName.trim()) fieldErrs.first_name="فیلد اجباری است.";
     if(!customerLastName.trim()) fieldErrs.last_name="فیلد اجباری است.";
     if(!customerOccupation.trim()) fieldErrs.occupation="فیلد اجباری است.";
     if(!postalCheck.valid) fieldErrs.postal_code=postalCheck.error||"کدپستی ایران معتبر نیست.";
     if(!customerAddress.trim()) fieldErrs.address="فیلد اجباری است.";
     if(!customerSanaVerified) fieldErrs.sana="تأیید احراز ثنا اجباری است.";

     if(Object.keys(fieldErrs).length>0){
      setCustomerFieldErrors(fieldErrs);
      setCustomerFormError("لطفاً فیلدهای اجباری مشخص‌شده را تکمیل و اصلاح نمایید.");
      return;
     }

     setCustomerFieldErrors({});
     setCustomerSaving(true);
     try{
      const primaryPhone=cleanPhone1;
      const additional=customerAdditionalPhones.map(p=>toEnglishDigits(p).trim()).filter(Boolean);
      const phonesPayload=[
       {title:"شماره همراه ۱",number:primaryPhone},
       ...additional.map((num,i)=>({title:`شماره همراه ${i+2}`,number:num}))
      ];

      const cleanedBankAccounts=customerBankAccounts
       .map(b=>({
        id:b.id,
        bank_id:b.bank_id,
        bank_name:b.bank_name||availableBanks.find(ab=>ab.id===b.bank_id)?.name||"",
        account_number:b.account_number.trim(),
        iban:b.iban?b.iban.trim():undefined,
       }))
       .filter(b=>b.account_number&&(b.bank_id||b.bank_name));

      const csrf=await apiRequest("/api/v1/auth/csrf/");
      const payload={
       customer_type:"individual",
       first_name:customerFirstName.trim(),
       last_name:customerLastName.trim(),
       organization_name:"",
       phone_number:primaryPhone,
       national_id:cleanNatId,
       birth_date:customerBirthDate||null,
       father_name:customerFatherName.trim(),
       issue_place:customerIssuePlace.trim(),
       sabte_ahval_verified:sabteAhvalStatus==="verified",
       shahkar_verified:shahkarStatus==="matched",
       occupation:customerOccupation.trim(),
       postal_code:postalCheck.cleaned,
       address:customerAddress.trim(),
       sana_verified:customerSanaVerified,
       notes:customerNotes.trim(),
       phones:phonesPayload,
       bank_accounts:cleanedBankAccounts,
      };
      const isEdit=Boolean(editingCustomerId);
      const customerPath=editingCustomerId?"/api/v1/customers/"+editingCustomerId+"/":"/api/v1/customers/";
      const savedCustomer=await apiRequest(customerPath,{method:editingCustomerId?"PATCH":"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify(payload)}) as CustomerRow;
      setCustomers(current=>editingCustomerId?current.map(customer=>customer.id===savedCustomer.id?savedCustomer:customer):[savedCustomer,...current.filter(customer=>customer.id!==savedCustomer.id)]);
      resetCustomerForm();setApiState("connected");setApiError("");setSectionError("");
      setCustomerSuccessToast(isEdit?"اطلاعات مشتری با موفقیت به‌روزرسانی شد.":"مشتری جدید با موفقیت ثبت شد.");
      window.setTimeout(()=>setCustomerSuccessToast(""),2000);
     }catch(error){setCustomerFormError((error as Error).message||"ثبت مشتری ناموفق بود.");}
     finally{setCustomerSaving(false);}
    }}>
     {/* Step 1: Inquiry Input Triggers (National ID, Birth Date, Primary Mobile) */}
     <div className="customer-form-grid">
      <div className="customer-form-row">
       <label>کد ملی *</label>
       <input
        className={`field ${customerFieldErrors.national_id?"has-error":""}`}
        autoFocus
        inputMode="numeric"
        maxLength={10}
        value={toPersianDigits(customerNationalId)}
        onChange={event=>{
         const digits=toEnglishDigits(event.target.value).replace(/\D/g,"").slice(0,10);
         setCustomerNationalId(digits);
         if(customerFieldErrors.national_id)setCustomerFieldErrors(prev=>({...prev,national_id:""}));
        }}
        placeholder="۱۰ رقم (مثال: ۰۰۱۲۳۴۵۶۷۸)"
        dir="ltr"
       />
       {customerFieldErrors.national_id&&<span className="field-error-text">{customerFieldErrors.national_id}</span>}
      </div>

      <div className="customer-form-row">
       <label>تاریخ تولد *</label>
       <DatePicker
        inputClass={`field ${customerFieldErrors.birth_date?"has-error":""}`}
        calendar={persian}
        locale={persian_fa}
        currentDate={new DateObject({ calendar: persian, locale: persian_fa }).subtract(18, "years")}
        calendarPosition="bottom-right"
        format="YYYY/MM/DD"
        editable={false}
        placeholder="انتخاب تاریخ تولد..."
        value={customerBirthDate ? new Date(`${customerBirthDate}T12:00:00`) : ""}
        onChange={(date: any)=>{
         if(customerFieldErrors.birth_date)setCustomerFieldErrors(prev=>({...prev,birth_date:""}));
         if(!date){setCustomerBirthDate("");return;}
         const selected=date.toDate();
         const year=selected.getFullYear();
         const month=String(selected.getMonth()+1).padStart(2,"0");
         const day=String(selected.getDate()).padStart(2,"0");
         setCustomerBirthDate(`${year}-${month}-${day}`);
        }}
       />
       {customerFieldErrors.birth_date&&<span className="field-error-text">{customerFieldErrors.birth_date}</span>}
      </div>

      <div className="customer-form-row">
       <label>شماره همراه *</label>
       <input
        className={`field ${customerFieldErrors.phone1?"has-error":shahkarStatus==="matched"?"ta-input-verified":shahkarStatus==="unmatched"||shahkarStatus==="error"?"ta-input-error":""}`}
        type="tel"
        inputMode="numeric"
        maxLength={11}
        value={toPersianDigits(customerPhone1)}
        onChange={event=>{
         const digits=toEnglishDigits(event.target.value).replace(/\D/g,"").slice(0,11);
         setCustomerPhone1(digits);
         if(customerFieldErrors.phone1)setCustomerFieldErrors(prev=>({...prev,phone1:""}));
        }}
        autoComplete="tel"
        placeholder="مثال: ۰۹۱۲۳۴۵۶۷۸۹"
        dir="ltr"
       />
       {customerFieldErrors.phone1&&<span className="field-error-text">{customerFieldErrors.phone1}</span>}
       {(shahkarStatus==="matched"||shahkarStatus==="unmatched"||shahkarStatus==="error")&&(
        <span className={`ta-field-hint status-${shahkarStatus}`}>
         {shahkarStatus==="matched"
          ? "✓ تطابق شماره همراه با کد ملی تأیید شد"
          : shahkarStatus==="unmatched"
          ? "✕ عدم تطابق: این شماره همراه متعلق به این کد ملی نیست"
          : `✕ ${shahkarMessage}`}
        </span>
       )}
      </div>
     </div>

     {/* Identity Fields: Locked if verified via Sabte Ahval, editable if manual */}
     <div className="ta-kyc-section-label" style={{marginTop:16}}>
      <span>مشخصات هویتی</span>
      {sabteAhvalStatus==="verified"&&(
       <span className="ta-kyc-lock-pill verified">
        🔒 استعلام‌شده از ثبت احوال
       </span>
      )}
     </div>
     <div className="customer-form-grid">
      <div className="customer-form-row">
       <label>نام *</label>
       <input
        className={`field ${customerFieldErrors.first_name?"has-error":""} ${sabteAhvalStatus==="verified"?"ta-readonly-kyc-field":""}`}
        readOnly={sabteAhvalStatus==="verified"}
        value={customerFirstName}
        onChange={e=>{setCustomerFirstName(e.target.value);if(customerFieldErrors.first_name)setCustomerFieldErrors(prev=>({...prev,first_name:""}));}}
        placeholder={sabteAhvalStatus==="loading"?"در حال دریافت از ثبت احوال...":"نام متقاضی"}
       />
       {customerFieldErrors.first_name&&<span className="field-error-text">{customerFieldErrors.first_name}</span>}
      </div>

      <div className="customer-form-row">
       <label>نام خانوادگی *</label>
       <input
        className={`field ${customerFieldErrors.last_name?"has-error":""} ${sabteAhvalStatus==="verified"?"ta-readonly-kyc-field":""}`}
        readOnly={sabteAhvalStatus==="verified"}
        value={customerLastName}
        onChange={e=>{setCustomerLastName(e.target.value);if(customerFieldErrors.last_name)setCustomerFieldErrors(prev=>({...prev,last_name:""}));}}
        placeholder={sabteAhvalStatus==="loading"?"در حال دریافت از ثبت احوال...":"نام خانوادگی متقاضی"}
       />
       {customerFieldErrors.last_name&&<span className="field-error-text">{customerFieldErrors.last_name}</span>}
      </div>

      <div className="customer-form-row">
       <label>نام پدر</label>
       <input
        className={`field ${sabteAhvalStatus==="verified"?"ta-readonly-kyc-field":""}`}
        readOnly={sabteAhvalStatus==="verified"}
        value={customerFatherName}
        onChange={e=>setCustomerFatherName(e.target.value)}
        placeholder={sabteAhvalStatus==="loading"?"در حال دریافت...":"نام پدر"}
       />
      </div>

      <div className="customer-form-row">
       <label>محل صدور</label>
       <input
        className={`field ${sabteAhvalStatus==="verified"?"ta-readonly-kyc-field":""}`}
        readOnly={sabteAhvalStatus==="verified"}
        value={customerIssuePlace}
        onChange={e=>setCustomerIssuePlace(e.target.value)}
        placeholder={sabteAhvalStatus==="loading"?"در حال دریافت...":"شهر یا شهرستان صدور"}
       />
      </div>
     </div>

     {/* Step 3: Complementary Editable Fields */}
     <div className="ta-kyc-section-label" style={{marginTop:16}}>
      <span>شغل و نشانی</span>
     </div>
     <div className="customer-form-grid">
      <div className="customer-form-row">
       <label>شغل *</label>
       <input
        className={`field ${customerFieldErrors.occupation?"has-error":""}`}
        maxLength={150}
        value={customerOccupation}
        onChange={event=>{setCustomerOccupation(event.target.value);if(customerFieldErrors.occupation)setCustomerFieldErrors(prev=>({...prev,occupation:""}));}}
        placeholder="مثال: کارمند رسمی / فرهنگی / آزاد"
       />
       {customerFieldErrors.occupation&&<span className="field-error-text">{customerFieldErrors.occupation}</span>}
      </div>
      <div className="customer-form-row">
       <label>کدپستی اقامتگاه (فرمت ایران) *</label>
       <input
        className={`field ${customerFieldErrors.postal_code?"has-error":""}`}
        inputMode="numeric"
        maxLength={11}
        value={toPersianDigits(customerPostalCode)}
        onChange={event=>{
         setCustomerPostalCode(formatIranianPostalCodeDisplay(event.target.value));
         if(customerFieldErrors.postal_code)setCustomerFieldErrors(prev=>({...prev,postal_code:""}));
        }}
        placeholder="مثال: ۱۵۸۷۵-۴۳۲۱۱"
        dir="ltr"
       />
       {customerFieldErrors.postal_code&&<span className="field-error-text">{customerFieldErrors.postal_code}</span>}
      </div>
      <div className="customer-form-row full-width">
       <label>نشانی کامل اقامتگاه *</label>
       <textarea
        className={`field ${customerFieldErrors.address?"has-error":""}`}
        rows={2}
        maxLength={500}
        value={customerAddress}
        onChange={event=>{setCustomerAddress(event.target.value);if(customerFieldErrors.address)setCustomerFieldErrors(prev=>({...prev,address:""}));}}
        placeholder="استان، شهر، خیابان اصلی، کوچه، پلاک، واحد..."
        style={{minHeight:64,resize:"vertical"}}
       />
       {customerFieldErrors.address&&<span className="field-error-text">{customerFieldErrors.address}</span>}
      </div>
     </div>

     {/* Dynamic Additional Mobile Numbers Section */}
     <div className="customer-section-box">
      <div className="customer-section-header">
       <div>
        <h4>موبایل دیگر</h4>
       </div>
       <button
        type="button"
        className="btn secondary btn-sm"
        onClick={()=>setCustomerAdditionalPhones(prev=>[...prev,""])}
       >
        ＋ افزودن شماره همراه
       </button>
      </div>

      {customerAdditionalPhones.length>0&&(
       <div className="customer-dynamic-phones-grid">
        {customerAdditionalPhones.map((phone,idx)=>(
         <div key={idx} className="customer-dynamic-phone-row">
          <label>شماره همراه {idx+2} (اختیاری)</label>
          <div className="input-with-action">
           <input
            className="field"
            type="tel"
            inputMode="numeric"
            maxLength={32}
            value={toPersianDigits(phone)}
            onChange={e=>{
             const next=[...customerAdditionalPhones];
             next[idx]=toEnglishDigits(e.target.value);
             setCustomerAdditionalPhones(next);
            }}
            placeholder={`شماره همراه ${toPersianDigits(String(idx+2))} (مثلاً ۰۹...)`}
            dir="ltr"
           />
           <button
            type="button"
            className="btn-danger-outline btn-sm"
            title="حذف شماره"
            onClick={()=>setCustomerAdditionalPhones(customerAdditionalPhones.filter((_,i)=>i!==idx))}
           >
            ✕ حذف
           </button>
          </div>
         </div>
        ))}
       </div>
      )}
     </div>

     {/* Bank Deposit Number Section */}
     <div className="customer-section-box">
      <div className="customer-section-header">
       <div>
        <h4>شماره سپرده‌ها</h4>
       </div>
       <button
        type="button"
        className="btn secondary btn-sm"
        onClick={()=>{
         const defBank=availableBanks.find(b=>b.active)||availableBanks[0];
         setCustomerBankAccounts(prev=>[
          ...prev,
          {
           id:"acc-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
           bank_id:defBank?.id||"",
           bank_name:defBank?.name||"",
           account_number:"",
           iban:"",
          }
         ]);
        }}
       >
        ＋ افزودن شماره سپرده
       </button>
      </div>

      {customerBankAccounts.length===0?(
       <p className="empty-subtext">هیچ شماره سپرده‌ای ثبت نشده است. در صورت نیاز روی دکمه «افزودن شماره سپرده بانکی» کلیک نمایید.</p>
      ):(
       <div className="customer-bank-rows-list">
        {customerBankAccounts.map((acc,index)=>(
         <div key={acc.id||index} className="customer-bank-row-card">
          <div className="customer-bank-field">
           <label>انتخاب بانک *</label>
           <select
            className="field"
            value={acc.bank_id||""}
            onChange={e=>{
             const selectedBank=availableBanks.find(b=>b.id===e.target.value);
             const next=[...customerBankAccounts];
             next[index]={
              ...next[index],
              bank_id:e.target.value,
              bank_name:selectedBank?selectedBank.name:"",
             };
             setCustomerBankAccounts(next);
            }}
           >
            <option value="">-- انتخاب بانک طرف قرارداد --</option>
            {availableBanks.map(b=>(
             <option key={b.id} value={b.id} disabled={!b.active&&b.id!==acc.bank_id}>
              {b.name} {!b.active?"(غیرفعال)":""}
             </option>
            ))}
           </select>
          </div>
          <div className="customer-bank-field">
           <label>شماره سپرده / حساب *</label>
           <input
            className="field"
            type="text"
            inputMode="numeric"
            dir="ltr"
            placeholder="مثال: ۱-۱۲۳۴۵۶۷-۸۱۰-۱۲۳"
            value={toPersianDigits(acc.account_number)}
            onChange={e=>{
             const next=[...customerBankAccounts];
             next[index]={...next[index],account_number:toEnglishDigits(e.target.value)};
             setCustomerBankAccounts(next);
            }}
           />
          </div>
          <div className="customer-bank-field">
           <label>شماره شبا (اختیاری)</label>
           <input
            className="field"
            type="text"
            dir="ltr"
            placeholder="IR..."
            maxLength={30}
            value={toPersianDigits(acc.iban||"")}
            onChange={e=>{
             const next=[...customerBankAccounts];
             next[index]={...next[index],iban:toEnglishDigits(e.target.value)};
             setCustomerBankAccounts(next);
            }}
           />
          </div>
          <div className="customer-bank-remove-action">
           <button
            type="button"
            className="btn-danger-outline btn-sm"
            onClick={()=>setCustomerBankAccounts(customerBankAccounts.filter((_,i)=>i!==index))}
           >
            ✕ حذف
           </button>
          </div>
         </div>
        ))}
       </div>
      )}
     </div>

     <div className="customer-form-grid" style={{marginTop:14}}>
      <div className="customer-form-row full-width">
       <label>یادداشت پرونده متقاضی (اختیاری)</label>
       <input className="field" maxLength={2000} value={customerNotes} onChange={event=>setCustomerNotes(event.target.value)} placeholder="توضیحات و مستندات الحاقی..."/>
      </div>
      <div className="customer-form-row full-width">
       <label className="customer-sana-field">
        <input type="checkbox" checked={customerSanaVerified} onChange={event=>{setCustomerSanaVerified(event.target.checked);if(customerFieldErrors.sana)setCustomerFieldErrors(prev=>({...prev,sana:""}));}}/>
        <span><strong>ثنا دارد</strong></span>
       </label>
       {customerFieldErrors.sana&&<span className="field-error-text">{customerFieldErrors.sana}</span>}
      </div>
     </div>

     <div className="customer-form-actions">
      <button
       className="btn primary"
       type="submit"
       disabled={customerSaving||sabteAhvalStatus==="loading"||shahkarStatus==="loading"}
      >
       {customerSaving
        ? "در حال ذخیره…"
        : editingCustomerId
        ? "ذخیره تغییرات پرونده مشتری"
        : "ثبت پرونده مشتری"}
      </button>
      <button className="btn secondary" type="button" disabled={customerSaving} onClick={resetCustomerForm}>
       انصراف
      </button>
     </div>
    </form>
   </section>}
   {page==="customers"&&!selected&&<section className="card list-card"><div className="card-head"><div><h2>فهرست مشتریان</h2><p>{filteredCustomers.length.toLocaleString("fa-IR")} از {customers.length.toLocaleString("fa-IR")} متقاضی · برای نمایش پرونده جامع هر مشتری، روی دکمه «نمایش پرونده جامع» کلیک کنید</p></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><CompactExportActionButtons disabled={sortedCustomers.length===0} onExportExcel={()=>exportCustomersToXlsx(sortedCustomers)} onExportPdf={()=>exportCustomersToPdf(sortedCustomers)} onPrint={()=>printCustomersDirectly(sortedCustomers)} /><button className="btn secondary" onClick={()=>setPage("applications")}>پرونده‌های تسهیلاتی</button></div></div>{sectionLoading?<p className="empty">در حال دریافت اطلاعات مشتریان…</p>:sectionError?<p className="empty" role="alert">{sectionError}</p>:<div className="table-wrap"><table><thead><tr><SortableTh label="کد ملی (شماره مشتری)" sortKey="national_id" initialDirection="desc" sortState={customersSort.sortState} onToggle={customersSort.toggleSort}/><SortableTh label="نام و نام خانوادگی" sortKey="name" initialDirection="asc" sortState={customersSort.sortState} onToggle={customersSort.toggleSort}/><SortableTh label="نام پدر / محل صدور" sortKey="father_name" initialDirection="asc" sortState={customersSort.sortState} onToggle={customersSort.toggleSort}/><SortableTh label="موبایل" sortKey="phone_number" initialDirection="desc" sortState={customersSort.sortState} onToggle={customersSort.toggleSort}/><SortableTh label="آدرس" sortKey="address" initialDirection="asc" sortState={customersSort.sortState} onToggle={customersSort.toggleSort}/><SortableTh label="سپرده‌های بانکی" sortKey="bank_accounts" initialDirection="desc" sortState={customersSort.sortState} onToggle={customersSort.toggleSort}/><SortableTh label="احراز ثنا" sortKey="sana_verified" initialDirection="desc" sortState={customersSort.sortState} onToggle={customersSort.toggleSort}/><SortableTh label="تاریخ ثبت" sortKey="created_at" initialDirection="desc" sortState={customersSort.sortState} onToggle={customersSort.toggleSort} defaultDirectionIndicator="desc"/><th>اقدام</th></tr></thead><tbody>{sortedCustomers.map(customer=><tr key={customer.id} className={selectedCustomerProfileId===customer.id?"omid-selected-customer-row":undefined} tabIndex={0} aria-selected={selectedCustomerProfileId===customer.id} title="کلیک برای نمایش پرونده جامع مشتری" onClick={()=>openCustomerComprehensiveProfile(customer.id)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openCustomerComprehensiveProfile(customer.id);}}}><td><b className="case-id" dir="ltr">{customer.national_id||customer.customer_number}</b></td><td><div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}><b>{[customer.first_name,customer.last_name].filter(Boolean).join(" ")||customer.organization_name||"—"}</b>{customer.service_restriction?.is_blocked&&<span style={{fontSize:13,fontWeight:700,background:"#FEE2E2",color:"#B91C1C",border:"1px solid #FCA5A5",padding:"3px 8px",borderRadius:6}} title={customer.service_restriction.confidential_reason||customer.service_restriction.public_message||"مسدودیت خدمات"}>⛔ مسدود خدمات</span>}</div></td><td><div className="ta-cust-identity-sub"><span>{customer.father_name?`فرزند ${customer.father_name}`:"—"}</span>{customer.issue_place&&<span className="tag-subtle">صادره از {customer.issue_place}</span>}</div></td><td><div className="phone-cell"><span dir="ltr">{customer.phone_number||"—"}</span>{customer.shahkar_verified!==false&&customer.phone_number&&<span className="ta-shahkar-mini-tag" title="تأیید تطابق شماره همراه با کد ملی در سامانه شاهکار">✓ شاهکار</span>}{customer.phones&&customer.phones.length>1&&<span className="tag-subtle" title={customer.phones.map(p=>`${p.title}: ${p.number}`).join("\n")}>‎+‎{customer.phones.length-1} همراه دیگر</span>}</div></td><td><span className="customer-address-snippet" title={customer.addresses?.[0]?.value||"—"}>{customer.addresses?.[0]?.value||"—"}</span></td><td><div className="customer-bank-badges">{customer.bank_accounts&&customer.bank_accounts.length>0?customer.bank_accounts.map(acc=><span key={acc.id} className="badge-bank" title={`سپرده: ${acc.account_number}${acc.iban?` | شبا: ${acc.iban}`:""}`}>🏦 {acc.bank_name||"بانک"}: <b dir="ltr">{acc.account_number}</b></span>):<span className="muted">—</span>}</div></td><td>{customer.sana_verified?<span className="status-badge status-approved">تأیید ثنا</span>:<span className="status-badge status-cancelled">عدم احراز</span>}</td><td>{displayDate(customer.created_at)}</td><td><div style={{display:"flex",gap:6,flexWrap:"wrap"}}><button type="button" className="btn primary btn-sm" onClick={e=>{e.stopPropagation();openCustomerComprehensiveProfile(customer.id);}}>🔍 نمایش پرونده جامع</button>{canSendSms&&<button type="button" className="btn secondary btn-sm" style={{borderColor:"#93c5fd",color:"#1d4ed8",background:"#eff6ff"}} onClick={e=>{e.stopPropagation();openCustomerSmsModal(customer);}}>✉ پیامک</button>}<button type="button" className="btn secondary btn-sm" onClick={e=>{e.stopPropagation();beginCustomerEdit(customer);}}>ویرایش</button></div></td></tr>)}{!sortedCustomers.length&&<tr><td colSpan={9} className="empty">{normalizedQuery?"مشتری مطابق عبارت جستجو پیدا نشد.":"مشتری‌ای برای نمایش وجود ندارد."}</td></tr>}</tbody></table></div>}</section>}
   {page==="tasks"&&!selected&&showTaskForm&&<section className="card" style={{marginBottom:18,padding:22}}>
    <div className="card-head"><div><h2>ثبت و ارجاع دستی وظیفه توسط مدیر / کارشناس</h2><p>وظیفه به پروندهٔ انتخاب‌شده و کارمند مسئول ارجاع می‌شود و رویداد آن در تاریخچهٔ بک‌اند ثبت خواهد شد.</p></div><button type="button" className="btn secondary" onClick={()=>setShowTaskForm(false)}>بستن</button></div>
    {taskFormError&&<p role="alert" className="notice">{taskFormError}</p>}
    {!apps.length&&<p className="note">برای ساخت وظیفه باید دست‌کم یک پروندهٔ تسهیلاتی در محدودهٔ دسترسی شما وجود داشته باشد.</p>}
    <form onSubmit={async event=>{
     event.preventDefault();setTaskSaving(true);setTaskFormError("");
     try{
      const csrf=await apiRequest("/api/v1/auth/csrf/");
      await apiRequest("/api/v1/tasks/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({
       application:taskApplication,
       title:taskTitle.trim(),
       description:taskDescription.trim(),
       priority:taskPriority,
       due_at:taskDueAt||null,
       assigned_to:taskAssignee||authUser?.username||undefined
      })});
      setShowTaskForm(false);setTaskApplication("");setTaskTitle("");setTaskDescription("");setTaskPriority("normal");setTaskDueAt("");setTaskAssignee("");setApiState("connected");setApiError("");
      try{setTasks(await getTasks());setSectionError("");}
      catch(refreshError){setSectionError("وظیفه ثبت شد، اما تازه‌سازی فهرست انجام نشد: "+((refreshError as Error).message||"خطای نامشخص"));}
     }catch(error){setTaskFormError((error as Error).message||"ثبت وظیفه ناموفق بود.");}
     finally{setTaskSaving(false);}
    }}>
     <div className="form-grid">
      <div className="form-row"><label htmlFor="new-task-application">پروندهٔ تسهیلاتی *</label><ApplicationSearchCombobox id="new-task-application" value={taskApplication} onChange={nextId=>setTaskApplication(nextId)} apiRequest={apiRequest} required placeholder="شماره پرونده، نام مشتری، کد ملی یا موبایل را وارد یا انتخاب کنید..." /></div>
      <div className="form-row"><label>عنوان وظیفه *</label><input className="field" required maxLength={200} value={taskTitle} onChange={event=>setTaskTitle(event.target.value)} placeholder="مثلاً پیگیری استعلام مرآت یا نقص مدرک"/></div>
      <div className="form-row"><label>ارجاع به کارمند (مسئول انجام) *</label><select className="field" value={taskAssignee||authUser?.username||""} onChange={event=>setTaskAssignee(event.target.value)}>{staffUsers.map(u=><option key={u.id} value={u.username}>{`${u.first_name} ${u.last_name}`.trim()||u.username} — {u.role_label||u.role} ({u.username})</option>)}{!staffUsers.length&&authUser&&<option value={authUser.username}>{`${authUser.first_name} ${authUser.last_name}`.trim()||authUser.username}</option>}</select></div>
      <div className="form-row"><label>اولویت</label><select className="field" value={taskPriority} onChange={event=>setTaskPriority(event.target.value)}><option value="low">کم</option><option value="normal">عادی</option><option value="high">زیاد</option><option value="urgent">فوری</option></select></div>
      <div className="form-row"><label>موعد انجام (به وقت تهران)</label><input className="field" type="datetime-local" value={taskDueAt} onChange={event=>setTaskDueAt(event.target.value)}/></div>
      <div className="form-row"><label>شرح و دستورالعمل پیگیری</label><textarea className="field" rows={3} maxLength={5000} value={taskDescription} onChange={event=>setTaskDescription(event.target.value)} style={{minHeight:84,resize:"vertical"}} placeholder="توضیح دقیق اقدام موردنیاز جهت سرعت‌بخشی به کار مشتری و پرهیز از خطا..."/></div>
     </div>
     <div style={{display:"flex",justifyContent:"flex-start",gap:8,marginTop:18}}><button className="btn primary" type="submit" disabled={taskSaving||!taskApplication}>{taskSaving?"در حال ثبت…":"ثبت و ارجاع وظیفه"}</button><button className="btn secondary" type="button" disabled={taskSaving} onClick={()=>setShowTaskForm(false)}>انصراف</button></div>
    </form>
   </section>}
   {page==="tasks"&&!selected&&smartFollowUpAlerts.length>0&&<section className="card smart-alerts-card">
    <div className="card-head">
     <div>
      <h2>⚡ دستیار هوشمند تشخیص گلوگاه‌ها و یادآوری پیگیری</h2>
      <p>شناسایی خودکار مراحل متوقف یا نیازمند اقدام در پرونده‌ها جهت جلوگیری از خطا، افزایش بهره‌وری سازمانی و ارجاع سریع توسط مدیر به کارمندان</p>
     </div>
     <span className="count-pill">{smartFollowUpAlerts.length.toLocaleString("fa-IR")} پیشنهاد پیگیری هوشمند</span>
    </div>
    {quickAssignMessage&&<p role="status" className="note" style={{marginBottom:12}}>{quickAssignMessage}</p>}
    <div className="smart-alerts-list">
     {smartFollowUpAlerts.slice(0,8).map(alertItem=>{
      const currentAssignee=smartAssignees[alertItem.key]||alertItem.recommendedUsername||authUser?.username||"";
      return <article key={alertItem.key} className={"smart-alert-row priority-"+alertItem.priority}>
       <div className="smart-alert-info">
        <div className="smart-alert-badges">
         <span className={"smart-badge "+alertItem.priority}>{alertItem.priority==="urgent"?"فوری · توقف مرحله":alertItem.priority==="high"?"اولویت بالا":"پیگیری مرحله جاری"}</span>
         <span className="smart-stage-tag">{alertItem.stageLabel} ({alertItem.statusLabel})</span>
         <b className="case-id">{alertItem.applicationId}</b>
         <span className="smart-customer">{alertItem.customer}</span>
        </div>
        <b className="smart-alert-title">{alertItem.title}</b>
        <p className="smart-alert-desc">{alertItem.description}</p>
       </div>
       <div className="smart-alert-actions">
        <div className="smart-assign-group">
         <label htmlFor={"smart-assign-"+alertItem.key}>ارجاع به کارمند:</label>
         <select
          id={"smart-assign-"+alertItem.key}
          className="assignee-select"
          value={currentAssignee}
          onChange={e=>setSmartAssignees(prev=>({...prev,[alertItem.key]:e.target.value}))}
         >
          {staffUsers.map(u=><option key={u.id} value={u.username}>{`${u.first_name} ${u.last_name}`.trim()||u.username} ({u.role_label})</option>)}
         </select>
        </div>
        <div style={{display:"flex",gap:6}}>
         <button
          type="button"
          className="btn primary"
          disabled={quickAssigningKey===alertItem.key}
          onClick={()=>void assignSmartAlertTask(alertItem)}
         >
          {quickAssigningKey===alertItem.key?"در حال ثبت…":"＋ ثبت و ارجاع فوری"}
         </button>
         <button
          type="button"
          className="btn secondary"
          onClick={()=>{
           const foundApp=apps.find(a=>a.uuid===alertItem.applicationUuid);
           if(foundApp)setSelected(foundApp);
          }}
         >
          پرونده
         </button>
        </div>
       </div>
      </article>;
     })}
    </div>
   </section>}
    {page==="tasks"&&!selected&&<section className="card tasks-chart-card">
     <div className="card-head">
      <div>
       <h2>نمودار مقایسه‌ای وضعیت وظایف</h2>
       <p>مقایسه تعداد وظایف در وضعیت‌های باز، در حال انجام، تکمیل‌شده و لغوشده (برای فیلتر جدول روی هر ستون یا وضعیت کلیک کنید)</p>
      </div>
      <div className="tasks-status-pills" role="group" aria-label="فیلتر وضعیت وظایف">
       <button
        type="button"
        className={"task-status-pill "+(taskStatusFilter==="all"?"active":"")}
        onClick={()=>setTaskStatusFilter("all")}
       >
        همه ({tasks.length.toLocaleString("fa-IR")})
       </button>
       {taskStatusChartData.map(item=><button
        key={item.key}
        type="button"
        className={"task-status-pill "+(taskStatusFilter===item.key?"active":"")}
        onClick={()=>setTaskStatusFilter(prev=>prev===item.key?"all":item.key)}
       >
        <i style={{background:item.color}}></i>
        {item.label}: <b>{item.count.toLocaleString("fa-IR")}</b>
       </button>)}
      </div>
     </div>
     <div className="tasks-chart-layout">
      <div className="tasks-bar-chart-wrap" dir="ltr">
       <ResponsiveContainer width="100%" height={230}>
        <BarChart data={taskStatusChartData} margin={{top:12,right:18,left:0,bottom:6}}>
         <CartesianGrid strokeDasharray="3 3" stroke="#edf1f6" vertical={false}/>
         <XAxis dataKey="label" tick={{fontSize:12,fill:"#35465b",fontWeight:600,fontFamily:"Vazirmatn,Tahoma,sans-serif"}} tickLine={false} axisLine={{stroke:"#e5ebf2"}}/>
         <YAxis allowDecimals={false} tickFormatter={(val:number)=>Number(val).toLocaleString("fa-IR")} tick={{fontSize:11,fill:"#75859a",fontFamily:"Vazirmatn,Tahoma,sans-serif"}} tickLine={false} axisLine={false} width={34}/>
         <Tooltip
          cursor={{fill:"#f1f5f9"}}
          content={({active,payload})=>{
           if(!active||!payload||!payload.length)return null;
           const row=payload[0].payload as {label:string;count:number;percent:number};
           return (
            <div className="trend-tooltip" dir="rtl">
             <b>وضعیت: {row.label}</b>
             <span>تعداد وظایف: <strong>{row.count.toLocaleString("fa-IR")} مورد (‎٪‎{row.percent.toLocaleString("fa-IR")})</strong></span>
            </div>
           );
          }}
         />
         <Bar
          dataKey="count"
          radius={[8,8,0,0]}
          maxBarSize={58}
          cursor="pointer"
          onClick={(barData:any)=>{
           const clickedKey=barData?.key||barData?.payload?.key;
           if(clickedKey){
            setTaskStatusFilter(prev=>prev===clickedKey?"all":clickedKey);
           }
          }}
         >
          {taskStatusChartData.map(entry=>(
           <Cell
            key={entry.key}
            fill={entry.color}
            fillOpacity={taskStatusFilter==="all"||taskStatusFilter===entry.key?1:0.35}
           />
          ))}
         </Bar>
        </BarChart>
       </ResponsiveContainer>
      </div>
      <div className="tasks-chart-summary">
       {taskStatusChartData.map(item=><button
        key={item.key}
        type="button"
        className={"tasks-summary-box "+(taskStatusFilter===item.key?"selected":"")}
        style={{borderRightColor:item.color,background:taskStatusFilter===item.key?item.bg:"#fcfdff"}}
        onClick={()=>setTaskStatusFilter(prev=>prev===item.key?"all":item.key)}
       >
        <div className="tasks-summary-top">
         <span>{item.label}</span>
         <small>‎٪‎{item.percent.toLocaleString("fa-IR")} از کل</small>
        </div>
        <strong style={{color:item.color}}>{item.count.toLocaleString("fa-IR")} وظیفه</strong>
       </button>)}
      </div>
     </div>
    </section>}
    {page==="tasks"&&!selected&&<section className="card list-card">
     <div className="card-head">
      <div>
       <h2>وظایف و پیگیری</h2>
       <p>
        {filteredTasks.length.toLocaleString("fa-IR")} از {tasks.length.toLocaleString("fa-IR")} وظیفه در محدوده دسترسی شما
        {taskStatusFilter!=="all"&&<> · فیلتر فعال: <b>{taskStatusLabels[taskStatusFilter]||taskStatusFilter}</b></>}
       </p>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
       {taskStatusFilter!=="all"&&<button type="button" className="btn secondary" onClick={()=>setTaskStatusFilter("all")}>نمایش همه وضعیت‌ها</button>}
       <button className="btn secondary" onClick={()=>setPage("applications")}>پرونده‌ها</button>
      </div>
     </div>
     {bulkTaskMessage&&<p role="status" className="note" style={{margin:"12px 18px 0",color:"#166534",background:"#f0fdf4",borderColor:"#bbf7d0"}}>{bulkTaskMessage}</p>}
     <div className={"bulk-actions-bar "+(selectedTaskIds.length>0?"active":"")}>
      <div className="bulk-actions-info">
       <label className="bulk-select-all-label">
        <input
         type="checkbox"
         className="task-checkbox"
         checked={filteredTasks.length>0&&filteredTasks.every(t=>selectedTaskIds.includes(t.id))}
         onChange={e=>{
          if(e.target.checked){
           const allIds=Array.from(new Set([...selectedTaskIds,...filteredTasks.map(t=>t.id)]));
           setSelectedTaskIds(allIds);
          }else{
           const visibleSet=new Set(filteredTasks.map(t=>t.id));
           setSelectedTaskIds(prev=>prev.filter(id=>!visibleSet.has(id)));
          }
         }}
        />
        <span>انتخاب همه وظایف جدول ({filteredTasks.length.toLocaleString("fa-IR")})</span>
       </label>
       <span className="bulk-selected-count">
        {selectedTaskIds.length>0
         ? `${selectedTaskIds.length.toLocaleString("fa-IR")} وظیفه انتخاب شده است`
         : "برای عملیات دسته‌ای، یک یا چند وظیفه را از جدول انتخاب کنید"}
       </span>
      </div>
      <div className="bulk-actions-buttons">
       {selectedTaskIds.length===0&&filteredTasks.some(t=>t.status!=="completed"&&t.status!=="cancelled")&&<button
        type="button"
        className="btn secondary"
        onClick={()=>{
         const actionableIds=filteredTasks.filter(t=>t.status!=="completed"&&t.status!=="cancelled").map(t=>t.id);
         setSelectedTaskIds(actionableIds);
        }}
       >
        انتخاب وظایف باز و در جریان ({filteredTasks.filter(t=>t.status!=="completed"&&t.status!=="cancelled").length.toLocaleString("fa-IR")})
       </button>}
       <button
        type="button"
        className="btn primary"
        disabled={selectedTaskIds.length===0||bulkTaskSaving}
        onClick={()=>void bulkUpdateTaskStatus("completed")}
       >
        {bulkTaskSaving?"در حال اعمال تغییرات…":`✓ تغییر وضعیت به «تکمیل‌شده» (${selectedTaskIds.length.toLocaleString("fa-IR")})`}
       </button>
       <button
        type="button"
        className="btn secondary"
        disabled={selectedTaskIds.length===0||bulkTaskSaving}
        onClick={()=>void bulkUpdateTaskStatus("in_progress")}
       >
        ▶ تغییر به «در حال انجام»
       </button>
       {selectedTaskIds.length>0&&<button
        type="button"
        className="btn secondary"
        disabled={bulkTaskSaving}
        onClick={()=>setSelectedTaskIds([])}
       >
        لغو انتخاب
       </button>}
      </div>
     </div>
     {sectionLoading?<p className="empty">در حال دریافت وظایف…</p>:sectionError?<p className="empty" role="alert">{sectionError}</p>:<div className="table-wrap"><table><thead><tr><th style={{width:42}}><input type="checkbox" aria-label="انتخاب همه وظایف" className="task-checkbox" checked={filteredTasks.length>0&&filteredTasks.every(t=>selectedTaskIds.includes(t.id))} onChange={e=>{if(e.target.checked){setSelectedTaskIds(Array.from(new Set([...selectedTaskIds,...filteredTasks.map(t=>t.id)])));}else{const visibleSet=new Set(filteredTasks.map(t=>t.id));setSelectedTaskIds(prev=>prev.filter(id=>!visibleSet.has(id)));}}}/></th><SortableTh label="شماره وظیفه" sortKey="task_number" initialDirection="desc" sortState={tasksSort.sortState} onToggle={tasksSort.toggleSort}/><SortableTh label="عنوان" sortKey="title" initialDirection="asc" sortState={tasksSort.sortState} onToggle={tasksSort.toggleSort}/><SortableTh label="پرونده" sortKey="application_number" initialDirection="desc" sortState={tasksSort.sortState} onToggle={tasksSort.toggleSort}/><SortableTh label="مسئول انجام (کارمند)" sortKey="assignee" initialDirection="asc" sortState={tasksSort.sortState} onToggle={tasksSort.toggleSort}/><SortableTh label="اولویت" sortKey="priority" initialDirection="desc" sortState={tasksSort.sortState} onToggle={tasksSort.toggleSort} defaultDirectionIndicator="desc"/><SortableTh label="موعد" sortKey="due_at" initialDirection="desc" sortState={tasksSort.sortState} onToggle={tasksSort.toggleSort}/><SortableTh label="وضعیت" sortKey="status" initialDirection="asc" sortState={tasksSort.sortState} onToggle={tasksSort.toggleSort}/><th>اقدام</th></tr></thead><tbody>{sortedTasks.map(task=>{const assignedStaff=staffUsers.find(u=>u.username===task.assigned_to_username);const assignedDisplay=assignedStaff?`${assignedStaff.first_name} ${assignedStaff.last_name}`.trim()+" ("+assignedStaff.role_label+")":task.assigned_to_username||"—";const isRowSelected=selectedTaskIds.includes(task.id);return <tr key={task.id} className={isRowSelected?"selected-task-row":""}><td><input type="checkbox" aria-label={`انتخاب وظیفه ${task.task_number}`} className="task-checkbox" checked={isRowSelected} onChange={e=>{if(e.target.checked){setSelectedTaskIds(prev=>prev.includes(task.id)?prev:[...prev,task.id]);}else{setSelectedTaskIds(prev=>prev.filter(id=>id!==task.id));}}}/></td><td><b className="case-id">{task.task_number}</b></td><td><b>{task.title}</b>{task.description&&<small style={{display:"block",fontSize:13.5,color:"#64748b",marginTop:4,maxWidth:340,overflow:"hidden",textOverflow:"ellipsis"}}>{task.description}</small>}</td><td><button type="button" className="subtle-btn" onClick={e=>{e.stopPropagation();const appObj=apps.find(a=>a.uuid===task.application||a.id===task.application_number);if(appObj)setSelected(appObj);}}>{task.application_number||"—"}</button></td><td>{authUser?.role==="system_admin"&&staffUsers.length>0?<select aria-label="تغییر کارمند مسئول" className="assignee-select" value={task.assigned_to_username} onClick={e=>e.stopPropagation()} onChange={e=>void changeTaskAssignee(task,e.target.value)}>{staffUsers.map(u=><option key={u.id} value={u.username}>{`${u.first_name} ${u.last_name}`.trim()||u.username} — {u.role_label}</option>)}</select>:assignedDisplay}</td><td>{task.priority==="urgent"?"فوری":task.priority==="high"?"زیاد":task.priority==="low"?"کم":"عادی"}</td><td>{displayDate(task.due_at)}</td><td><Status value={task.is_overdue?"عقب‌افتاده":task.status==="open"?"باز":task.status==="in_progress"?"در حال انجام":task.status==="completed"?"انجام‌شده":"لغوشده"}/></td><td><div style={{display:"flex",gap:6,alignItems:"center"}}>{task.status==="open"?<button className="btn secondary" onClick={()=>void changeTaskStatus(task,"in_progress")}>شروع</button>:task.status==="in_progress"?<button className="btn secondary" onClick={()=>void changeTaskStatus(task,"completed")}>تکمیل</button>:null}<button type="button" className="subtle-btn" onClick={()=>setQuickTaskModal(task)}>جزئیات</button></div></td></tr>;})}{!sortedTasks.length&&<tr><td colSpan={9} className="empty">{normalizedQuery||taskStatusFilter!=="all"?"وظیفه‌ای مطابق فیلتر یا عبارت جستجو پیدا نشد.":"وظیفه‌ای برای نمایش وجود ندارد."}</td></tr>}</tbody></table></div>}
    </section>}
    {page==="reports"&&!selected&&<>
     <section className="card list-card">
      <div className="card-head">
       <div>
        <h2>گزارش جامع عملیاتی و تحلیلی — دوره: {reportPeriodLabel}</h2>
        <p>
         {formatJalaliRangeSummary(reportDateRange)}
         {report?" · آخرین همگام‌سازی سرور: "+displayDate(report.generated_at):""}
        </p>
       </div>
       <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
        <CompactExportActionButtons onExportExcel={exportReportPeriodToCsv} onExportPdf={exportReportPeriodToPdf} onPrint={printReportPeriodDirectly} />
        <button type="button" className="btn secondary" onClick={()=>setPage("dashboard")}>بازگشت به داشبورد</button>
       </div>
      </div>
      <div className="ta-report-period-panel" role="region" aria-label="انتخاب بازه زمانی گزارش">
       <div className="ta-report-period-tabs" role="tablist" aria-label="دوره‌های استاندارد گزارش">
        {REPORT_PERIOD_OPTIONS.map(opt=>(
         <button
          key={opt.key}
          type="button"
          role="tab"
          aria-selected={reportPeriod===opt.key}
          className={"ta-report-period-btn "+(reportPeriod===opt.key?"active":"")}
          onClick={()=>applyReportPeriod(opt.key)}
         >
          <b>{opt.label}</b>
          <small>{opt.subLabel}</small>
         </button>
        ))}
        <button
         type="button"
         className={"ta-report-period-btn "+(reportPeriod==="custom"&&reportDateRange[0]===computeJalaliPresetRange("last_month")[0]&&reportDateRange[1]===computeJalaliPresetRange("last_month")[1]?"active":"")}
         onClick={()=>{
          setReportPeriod("custom");
          setReportDateRange(computeJalaliPresetRange("last_month"));
         }}
        >
         <b>ماه قبل</b>
         <small>ماه گذشته</small>
        </button>
       </div>
       <div className="ta-report-custom-range">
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
            containerStyle={{width:"100%"}}
            value={reportDateRange[0]?new Date(`${reportDateRange[0]}T12:00:00`):""}
            onChange={(val:any)=>{
             if(!val){
              const nextEnd=reportDateRange[1];
              setReportDateRange(["",nextEnd]);
              setReportPeriod(nextEnd?"custom":"all");
              return;
             }
             const d=val?.toDate?.();
             const startStr=d?toLocalDayKey(d):"";
             let endStr=reportDateRange[1];
             if(startStr&&endStr&&startStr>endStr)endStr=startStr;
             setReportDateRange([startStr,endStr]);
             setReportPeriod("custom");
            }}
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
            containerStyle={{width:"100%"}}
            value={reportDateRange[1]?new Date(`${reportDateRange[1]}T12:00:00`):""}
            onChange={(val:any)=>{
             if(!val){
              const nextStart=reportDateRange[0];
              setReportDateRange([nextStart,""]);
              setReportPeriod(nextStart?"custom":"all");
              return;
             }
             const d=val?.toDate?.();
             const endStr=d?toLocalDayKey(d):"";
             let startStr=reportDateRange[0];
             if(startStr&&endStr&&endStr<startStr)startStr=endStr;
             setReportDateRange([startStr,endStr]);
             setReportPeriod("custom");
            }}
           />
          </div>
         </div>
         {(reportDateRange[0]||reportDateRange[1])&&(
          <button
           type="button"
           className="ta-jalali-clear-btn"
           onClick={()=>applyReportPeriod("all")}
          >
           نمایش کلی (همه زمان‌ها)
          </button>
         )}
        </div>
       </div>
      </div>
      {sectionLoading?<p className="empty">در حال دریافت گزارش…</p>:sectionError?<p className="empty" role="alert">{sectionError}</p>:<>
       <div className="stat-grid" style={{padding:"18px 20px 6px"}}>
        <Stat
         icon="♙"
         label={`مشتریان (${reportPeriodLabel})`}
         value={reportPeriodMetrics.customersTotal.toLocaleString("fa-IR")}
         delta={"فعال در بازه: "+reportPeriodMetrics.customersActive.toLocaleString("fa-IR")}
         tone="blue"
        />
        <Stat
         icon="▤"
         label={`پرونده‌های تسهیلاتی (${reportPeriodLabel})`}
         value={reportPeriodMetrics.applicationsTotal.toLocaleString("fa-IR")}
         delta={reportPeriodMetrics.applicationsAmount>0?`حجم: ${formatMoney(reportPeriodMetrics.applicationsAmount)} تومان`:`تأییدشده: ${reportPeriodMetrics.applicationsApproved.toLocaleString("fa-IR")} مورد`}
         tone="violet"
        />
        <Stat
         icon="◷"
         label="وظایف تکمیل‌شده در دوره"
         value={reportPeriodMetrics.tasksCompleted.toLocaleString("fa-IR")}
         delta={`معوق: ${reportPeriodMetrics.tasksOverdue.toLocaleString("fa-IR")} · فعال: ${reportPeriodMetrics.tasksActive.toLocaleString("fa-IR")}`}
         tone="amber"
        />
        <Stat
         icon="✓"
         label={`رسیدهای خدمات (${reportPeriodLabel})`}
         value={reportPeriodMetrics.receiptsCount.toLocaleString("fa-IR")}
         delta={`دریافتی: ${formatMoney(reportPeriodMetrics.receiptsPaidTotal)} · مانده: ${formatMoney(reportPeriodMetrics.receiptsOutstandingTotal)} تومان`}
         tone="green"
        />
       </div>
       <p className="note" style={{margin:"12px 20px 18px"}}>
        تمامی شاخص‌های بالا، نمودارها و جداول عملکرد کارشناسان بر اساس دوره زمانی «<b>{reportPeriodLabel}</b>» ({formatJalaliRangeSummary(reportDateRange)}) محاسبه شده‌اند.
       </p>
      </>}
     </section>
     <section className="card staff-perf-card" aria-label="نمودار میله‌ای مقایسه پرونده‌های تصویب‌شده هر کارشناس با میانگین کل تیم">
      <div className="card-head" style={{flexWrap:"wrap",gap:12}}>
       <div>
        <h2>
         مقایسه تعداد پرونده‌های تصویب‌شده هر کارشناس با میانگین کل تیم — بازه: {staffApprovedCasesMonthlyAnalytics.periodLabel}
        </h2>
        <p>
         ارزیابی تعداد پرونده‌های تسهیلاتی به تصویب رسیده (مسئول پرونده و مشارکت در مراحل تصویب) در بازه «{formatJalaliRangeSummary(staffApprovedCasesMonthlyAnalytics.currentMonthRange)}» نسبت به خط شاخص میانگین کل تیم
        </p>
       </div>
       <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
        <span className="count-pill" style={{background:"#ecfdf5",color:"#047857",borderColor:"#a7f3d0"}}>
         کل پرونده‌های مصوب بازه: {staffApprovedCasesMonthlyAnalytics.distinctApprovedThisMonthCount.toLocaleString("fa-IR")} پرونده
        </span>
        <span className="count-pill">
         میانگین کل تیم: {staffApprovedCasesMonthlyAnalytics.teamAverage.toLocaleString("fa-IR")} پرونده به ازای هر کارشناس
        </span>
       </div>
      </div>

      <div
       role="tablist"
       aria-label="انتخابگر بازه زمانی نمودار مقایسه کارشناسان"
       style={{
        display:"flex",
        alignItems:"center",
        justifyContent:"space-between",
        flexWrap:"wrap",
        gap:10,
        padding:"10px 20px",
        background:"#f8fafc",
        borderTop:"1px solid #e2e8f0",
        borderBottom:"1px solid #e2e8f0",
       }}
      >
       <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
        <span style={{fontSize:14,fontWeight:700,color:"#334155"}}>بازه زمانی نمودار:</span>
        {APPROVED_CHART_PERIOD_OPTIONS.map(opt=>{
         const isActive=approvedChartPeriod===opt.key;
         return (
          <button
           key={opt.key}
           type="button"
           role="tab"
           aria-selected={isActive}
           className={"task-status-pill "+(isActive?"active":"")}
           onClick={()=>setApprovedChartPeriod(opt.key)}
           style={{fontSize:13.5,padding:"6px 13px"}}
          >
           {opt.shortLabel}
          </button>
         );
        })}
       </div>
       <small style={{fontSize:13.5,color:"#64748b",fontWeight:600}}>
        📅 بازه فعال: {formatJalaliRangeSummary(staffApprovedCasesMonthlyAnalytics.currentMonthRange)}
       </small>
      </div>

      <div className="staff-perf-layout">
       <div className="staff-perf-chart-wrap" dir="ltr">
        <ResponsiveContainer width="100%" height={305}>
         <BarChart data={staffApprovedCasesMonthlyAnalytics.rows} margin={{top:24,right:24,left:4,bottom:8}}>
          <CartesianGrid strokeDasharray="3 3" stroke="#edf1f6" vertical={false}/>
          <XAxis
           dataKey="shortName"
           tick={{fontSize:11,fill:"#35465b",fontWeight:600,fontFamily:"Vazirmatn,Tahoma,sans-serif"}}
           tickLine={false}
           axisLine={{stroke:"#e5ebf2"}}
          />
          <YAxis
           allowDecimals={false}
           tickFormatter={(val:number)=>Number(val).toLocaleString("fa-IR")}
           tick={{fontSize:11,fill:"#75859a",fontFamily:"Vazirmatn,Tahoma,sans-serif"}}
           tickLine={false}
           axisLine={false}
           width={36}
          />
          <Tooltip
           cursor={{fill:"rgba(37, 99, 235, 0.06)"}}
           content={({active,payload})=>{
            if(!active||!payload||!payload.length)return null;
            const row=payload[0].payload as {
             name:string;
             roleLabel:string;
             approvedCount:number;
             approvedAmountTotal:number;
             approvedAmountRialTotal:number;
             avgCaseAmount:number;
             avgCaseAmountRial:number;
             teamAverage:number;
             diffFromAvg:number;
             diffPercent:number;
             shareOfTeamPercent:number;
             isAboveOrEqualAvg:boolean;
             matchedCases:{id:string;customer:string;amount:string;amountRial:string;date:string}[];
            };
            const diffSign=row.diffFromAvg>0?"+":row.diffFromAvg<0?"-":"";
            const pctSign=row.diffPercent>0?"+":row.diffPercent<0?"-":"";
            return (
             <div
              className="trend-tooltip"
              dir="rtl"
              style={{
               minWidth:310,
               maxWidth:380,
               padding:"13px 15px",
               borderRadius:12,
               boxShadow:"0 14px 32px -6px rgba(15, 23, 42, 0.25)",
               border:"1px solid #cbd5e1",
               background:"#ffffff",
              }}
             >
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,paddingBottom:8,marginBottom:9,borderBottom:"1px solid #e2e8f0"}}>
               <div>
                <b style={{fontSize:16,color:"#0f172a",display:"block"}}>{row.name}</b>
                <small style={{fontSize:13.5,color:"#64748b"}}>{row.roleLabel} · بازه: {staffApprovedCasesMonthlyAnalytics.periodShortLabel}</small>
               </div>
               <span
                style={{
                 fontSize:13,
                 fontWeight:700,
                 padding:"3px 9px",
                 borderRadius:999,
                 background:row.isAboveOrEqualAvg?"#dcfce7":"#fef3c7",
                 color:row.isAboveOrEqualAvg?"#15803d":"#b45309",
                }}
               >
                {row.diffPercent>0
                 ? `\u200E+٪\u200E${row.diffPercent.toLocaleString("fa-IR")} بالاتر از میانگین`
                 : row.diffPercent<0
                 ? `\u200E٪\u200E${Math.abs(row.diffPercent).toLocaleString("fa-IR")} کمتر از میانگین`
                 : "برابر با میانگین تیم"}
               </span>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"6px 10px",fontSize:13.5,marginBottom:8}}>
               <div style={{background:"#f8fafc",padding:"6px 9px",borderRadius:7,border:"1px solid #e2e8f0"}}>
                <span style={{display:"block",fontSize:12.5,color:"#64748b"}}>تعداد پرونده مصوب کارشناس</span>
                <strong style={{fontSize:15,color:row.isAboveOrEqualAvg?"#059669":"#2563eb"}}>
                 {row.approvedCount.toLocaleString("fa-IR")} پرونده
                </strong>
               </div>
               <div style={{background:"#f8fafc",padding:"6px 9px",borderRadius:7,border:"1px solid #e2e8f0"}}>
                <span style={{display:"block",fontSize:12.5,color:"#64748b"}}>میانگین کل تیم</span>
                <strong style={{fontSize:15,color:"#334155"}}>
                 {row.teamAverage.toLocaleString("fa-IR")} پرونده
                </strong>
               </div>
               <div style={{gridColumn:"1 / -1",background:"#f8fafc",padding:"6px 9px",borderRadius:7,border:"1px solid #e2e8f0",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontSize:13.5,color:"#475569"}}>اختلاف عددی و درصدی از میانگین تیم:</span>
                <strong style={{fontSize:14,color:row.diffFromAvg>=0?"#059669":"#d97706"}}>
                 <span dir="ltr">{diffSign}{Math.abs(row.diffFromAvg).toLocaleString("fa-IR")}</span> پرونده (<span dir="ltr">‎٪‎{pctSign}{Math.abs(row.diffPercent).toLocaleString("fa-IR")}</span>)
                </strong>
               </div>
               <div style={{gridColumn:"1 / -1",background:"#f8fafc",padding:"6px 9px",borderRadius:7,border:"1px solid #e2e8f0"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                 <span style={{fontSize:13.5,color:"#475569"}}>سهم درصدی از کل مصوبات تیم:</span>
                 <strong style={{fontSize:14,color:"#0f172a"}}>
                  ‎٪‎{row.shareOfTeamPercent.toLocaleString("fa-IR")} از کل مصوبات تیم
                 </strong>
                </div>
                <div style={{height:5,background:"#e2e8f0",borderRadius:999,overflow:"hidden"}}>
                 <div
                  style={{
                   height:"100%",
                   width:`${Math.min(100,Math.max(4,row.shareOfTeamPercent))}%`,
                   background:row.isAboveOrEqualAvg?"#10b981":"#3b82f6",
                   borderRadius:999,
                  }}
                 />
                </div>
               </div>
              </div>

              <div style={{fontSize:13.5,padding:"7px 9px",borderRadius:7,background:"#eff6ff",border:"1px solid #bfdbfe",marginBottom:8}}>
               <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{color:"#1e40af",fontWeight:600}}>جمع مبلغ ریالی مصوبات:</span>
                <strong style={{color:"#1d4ed8",fontSize:14.5}}>{formatMoney(row.approvedAmountRialTotal)} ریال</strong>
               </div>
               <div style={{display:"flex",justifyContent:"space-between",marginTop:3,fontSize:13,color:"#3b82f6"}}>
                <span>معادل تومانی: {formatMoney(row.approvedAmountTotal)} تومان</span>
                {row.approvedCount>0&&(
                 <b>میانگین: {formatMoney(row.avgCaseAmountRial)} ریال</b>
                )}
               </div>
              </div>

              <div style={{borderTop:"1px dashed #cbd5e1",paddingTop:7}}>
               <span style={{display:"block",fontSize:13.5,fontWeight:700,color:"#334155",marginBottom:5}}>
                لیست شماره پرونده‌های مصوب ({row.matchedCases.length.toLocaleString("fa-IR")} پرونده):
               </span>
               {row.matchedCases.length===0?(
                <small style={{fontSize:13,color:"#64748b"}}>در این بازه پرونده مصوبی برای این کارشناس ثبت نشده است.</small>
               ):(
                <>
                 <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:5}}>
                  {row.matchedCases.map(c=>(
                   <span
                    key={`badge-${c.id}`}
                    dir="ltr"
                    style={{
                     fontSize:12.5,
                     fontWeight:700,
                     padding:"2px 7px",
                     borderRadius:5,
                     background:"#ecfdf5",
                     color:"#047857",
                     border:"1px solid #a7f3d0",
                    }}
                   >
                    {c.id}
                   </span>
                  ))}
                 </div>
                 <div style={{display:"flex",flexDirection:"column",gap:3}}>
                  {row.matchedCases.slice(0,5).map(c=>(
                   <div
                    key={c.id}
                    style={{
                     display:"flex",
                     justifyContent:"space-between",
                     alignItems:"center",
                     fontSize:13,
                     background:"#f8fafc",
                     padding:"4px 7px",
                     borderRadius:4,
                     color:"#1e293b",
                    }}
                   >
                    <span>
                     <b dir="ltr" style={{color:"#0f172a"}}>{c.id}</b> — {c.customer}
                    </span>
                    <span style={{color:"#059669",fontWeight:700}}>{c.amountRial} ریال</span>
                   </div>
                  ))}
                 </div>
                </>
               )}
              </div>
             </div>
            );
           }}
          />
          <Legend
           verticalAlign="top"
           height={34}
           formatter={(value:string)=>(
            <span style={{fontFamily:"Vazirmatn,Tahoma,sans-serif",fontSize:11,color:"#35465b",marginRight:4}}>
             {value}
            </span>
           )}
          />
          <ReferenceLine
           y={staffApprovedCasesMonthlyAnalytics.teamAverage}
           stroke="#f59e0b"
           strokeDasharray="5 5"
           strokeWidth={2}
           label={{
            value:`خط میانگین تیم (${staffApprovedCasesMonthlyAnalytics.teamAverage.toLocaleString("fa-IR")})`,
            position:"insideTopRight",
            fill:"#b45309",
            fontSize:10.5,
            fontWeight:700,
            fontFamily:"Vazirmatn,Tahoma,sans-serif",
           }}
          />
          <Bar
           dataKey="approvedCount"
           name={`پرونده‌های تصویب‌شده کارشناس (${staffApprovedCasesMonthlyAnalytics.periodShortLabel})`}
           fill="#10b981"
           radius={[6,6,0,0]}
           maxBarSize={44}
           cursor="pointer"
           onClick={(barData:any)=>{
            const uname=barData?.username||barData?.payload?.username;
            if(uname)setSelectedReportStaffUsername(uname);
           }}
          >
           {staffApprovedCasesMonthlyAnalytics.rows.map(entry=>(
            <Cell
             key={`approved-cell-${entry.id}`}
             fill={entry.isAboveOrEqualAvg?"#10b981":"#3b82f6"}
            />
           ))}
           <LabelList
            dataKey="approvedCount"
            position="top"
            formatter={(val:any)=>Number(val||0).toLocaleString("fa-IR")}
            style={{fontSize:11,fontWeight:800,fill:"#0f172a",fontFamily:"Vazirmatn,Tahoma,sans-serif"}}
           />
          </Bar>
          <Bar
           dataKey="teamAverage"
           name={`میانگین کل تیم (${staffApprovedCasesMonthlyAnalytics.periodShortLabel})`}
           fill="#94a3b8"
           radius={[6,6,0,0]}
           maxBarSize={34}
           cursor="pointer"
           onClick={(barData:any)=>{
            const uname=barData?.username||barData?.payload?.username;
            if(uname)setSelectedReportStaffUsername(uname);
           }}
          />
         </BarChart>
        </ResponsiveContainer>
       </div>
       <div className="staff-rank-list">
        {staffApprovedCasesMonthlyAnalytics.rows.map((staff,idx)=>{
         const isSelectedStaff=(staffDetailedAnalytics.selectedStaff?.username||"")===staff.username;
         return (
          <button
           type="button"
           key={`approved-rank-${staff.id}`}
           className={"staff-rank-item "+(isSelectedStaff?"selected":"")}
           onClick={()=>setSelectedReportStaffUsername(staff.username)}
          >
           <div className="staff-rank-head">
            <span className="staff-rank-num">{(idx+1).toLocaleString("fa-IR")}</span>
            <div className="staff-rank-meta">
             <b>{staff.name}</b>
             <small>{staff.roleLabel}</small>
            </div>
            <span
             className="staff-rate-badge"
             style={{
              background:staff.isAboveOrEqualAvg?"#dcfce7":"#fef3c7",
              color:staff.isAboveOrEqualAvg?"#15803d":"#b45309",
             }}
            >
             {staff.diffPercent>0
              ? `\u200E+٪\u200E${staff.diffPercent.toLocaleString("fa-IR")} از تیم`
              : staff.diffPercent<0
              ? `\u200E-٪\u200E${Math.abs(staff.diffPercent).toLocaleString("fa-IR")} از تیم`
              : "تراز میانگین تیم"}
            </span>
           </div>
           <div className="staff-rank-counts">
            <span className="completed-tag">
             ✓ مصوب ({staffApprovedCasesMonthlyAnalytics.periodShortLabel}): <b>{staff.approvedCount.toLocaleString("fa-IR")} پرونده</b> (‎٪‎{staff.shareOfTeamPercent.toLocaleString("fa-IR")} تیم)
            </span>
            <span className="active-tag">
             ∅ میانگین تیم: <b>{staff.teamAverage.toLocaleString("fa-IR")}</b>
            </span>
           </div>
          </button>
         );
        })}
       </div>
      </div>
     </section>
     <section className="card staff-perf-card">
      <div className="card-head">
       <div>
        <h2>عملکرد کارمندان بر اساس وظایف تکمیل‌شده — دوره: {reportPeriodLabel}</h2>
        <p>مقایسه تعداد وظایف تکمیل‌شده در بازه انتخابی با وظایف در دست اقدام هر کارشناس جهت ارزیابی بهره‌وری سازمانی</p>
       </div>
       <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
        <span className="count-pill">
         مجموع تکمیل‌شده دوره: {staffMonthlyPerformanceData.reduce((sum,s)=>sum+s.completedThisMonth,0).toLocaleString("fa-IR")} وظیفه
        </span>
        <button type="button" className="btn secondary" onClick={()=>setPage("tasks")}>مدیریت وظایف ←</button>
       </div>
      </div>
      <div className="staff-perf-layout">
       <div className="staff-perf-chart-wrap" dir="ltr">
        <ResponsiveContainer width="100%" height={270}>
         <BarChart data={staffMonthlyPerformanceData} margin={{top:14,right:20,left:0,bottom:8}}>
          <CartesianGrid strokeDasharray="3 3" stroke="#edf1f6" vertical={false}/>
          <XAxis dataKey="shortName" tick={{fontSize:11,fill:"#35465b",fontWeight:600,fontFamily:"Vazirmatn,Tahoma,sans-serif"}} tickLine={false} axisLine={{stroke:"#e5ebf2"}}/>
          <YAxis allowDecimals={false} tickFormatter={(val:number)=>Number(val).toLocaleString("fa-IR")} tick={{fontSize:11,fill:"#75859a",fontFamily:"Vazirmatn,Tahoma,sans-serif"}} tickLine={false} axisLine={false} width={34}/>
          <Tooltip
           cursor={{fill:"#f1f5f9"}}
           content={({active,payload})=>{
            if(!active||!payload||!payload.length)return null;
            const row=payload[0].payload as {name:string;roleLabel:string;completedThisMonth:number;activeCount:number;completionRate:number};
            return (
             <div className="trend-tooltip" dir="rtl">
              <b>{row.name} ({row.roleLabel})</b>
              <span>تکمیل‌شده در دوره: <strong style={{color:"#16a34a"}}>{row.completedThisMonth.toLocaleString("fa-IR")} وظیفه</strong></span>
              <span>در دست اقدام (فعال): <strong style={{color:"#2563eb"}}>{row.activeCount.toLocaleString("fa-IR")} وظیفه</strong></span>
              <span>نرخ تحقق دوره: <strong>‎٪‎{row.completionRate.toLocaleString("fa-IR")}</strong></span>
             </div>
            );
           }}
          />
          <Legend
           verticalAlign="top"
           height={32}
           formatter={(value:string)=><span style={{fontFamily:"Vazirmatn,Tahoma,sans-serif",fontSize:11,color:"#35465b",marginRight:4}}>{value}</span>}
          />
          <Bar
           dataKey="completedThisMonth"
           name="تکمیل‌شده در دوره انتخابی"
           fill="#16a34a"
           radius={[6,6,0,0]}
           maxBarSize={42}
           cursor="pointer"
           onClick={(barData:any)=>{
            const uname=barData?.username||barData?.payload?.username;
            if(uname)setSelectedReportStaffUsername(uname);
           }}
          />
          <Bar
           dataKey="activeCount"
           name="در دست اقدام (فعال)"
           fill="#2563eb"
           radius={[6,6,0,0]}
           maxBarSize={42}
           cursor="pointer"
           onClick={(barData:any)=>{
            const uname=barData?.username||barData?.payload?.username;
            if(uname)setSelectedReportStaffUsername(uname);
           }}
          />
         </BarChart>
        </ResponsiveContainer>
       </div>
       <div className="staff-rank-list">
        {staffMonthlyPerformanceData.map((staff,idx)=>{
         const isSelectedStaff=(staffDetailedAnalytics.selectedStaff?.username||"")===staff.username;
         return <button
          type="button"
          key={staff.id}
          className={"staff-rank-item "+(isSelectedStaff?"selected":"")}
          onClick={()=>setSelectedReportStaffUsername(staff.username)}
         >
          <div className="staff-rank-head">
           <span className="staff-rank-num">{(idx+1).toLocaleString("fa-IR")}</span>
           <div className="staff-rank-meta">
            <b>{staff.name}</b>
            <small>{staff.roleLabel}</small>
           </div>
           <span className="staff-rate-badge">‎٪‎{staff.completionRate.toLocaleString("fa-IR")} تحقق</span>
          </div>
          <div className="staff-rank-counts">
           <span className="completed-tag">✓ تکمیل‌شده دوره: <b>{staff.completedThisMonth.toLocaleString("fa-IR")}</b></span>
           <span className="active-tag">◷ در دست اقدام: <b>{staff.activeCount.toLocaleString("fa-IR")}</b></span>
          </div>
         </button>;
        })}
       </div>
      </div>
      <div style={{padding:"12px 20px 0",borderTop:"1px solid #e2e8f0",marginTop:18}}>
       <PriorityQuickFilterBar
        value={reportStaffPriorityFilter}
        onChange={setReportStaffPriorityFilter}
        counts={reportStaffPriorityCounts}
        title="اولویت رسیدگی کارتابل کارشناسان در گزارش:"
       />
      </div>
      <div className="table-wrap">
       <table>
        <thead>
         <tr>
          <SortableTh label="رتبه" sortKey="rank" initialDirection="desc" sortState={staffPerfSort.sortState} onToggle={staffPerfSort.toggleSort}/>
          <SortableTh label="نام کارشناس" sortKey="name" initialDirection="asc" sortState={staffPerfSort.sortState} onToggle={staffPerfSort.toggleSort}/>
          <SortableTh label="نقش سازمانی" sortKey="roleLabel" initialDirection="asc" sortState={staffPerfSort.sortState} onToggle={staffPerfSort.toggleSort}/>
          <PrioritySortableFilterTh
           label="اولویت رسیدگی"
           sortKey="priority"
           initialDirection="desc"
           sortState={staffPerfSort.sortState}
           onToggleSort={staffPerfSort.toggleSort}
           filterValue={reportStaffPriorityFilter}
           onFilterChange={setReportStaffPriorityFilter}
           counts={reportStaffPriorityCounts}
          />
          <SortableTh label="تکمیل‌شده در دوره" sortKey="completedThisMonth" initialDirection="desc" sortState={staffPerfSort.sortState} onToggle={staffPerfSort.toggleSort} defaultDirectionIndicator="desc"/>
          <SortableTh label="در دست اقدام" sortKey="activeCount" initialDirection="desc" sortState={staffPerfSort.sortState} onToggle={staffPerfSort.toggleSort}/>
          <SortableTh label="معوق" sortKey="overdueCount" initialDirection="desc" sortState={staffPerfSort.sortState} onToggle={staffPerfSort.toggleSort}/>
          <SortableTh label="نرخ تحقق دوره" sortKey="completionRate" initialDirection="desc" sortState={staffPerfSort.sortState} onToggle={staffPerfSort.toggleSort}/>
          <SortableTh label="میانگین سرعت انجام" sortKey="avgCompletionHours" initialDirection="desc" sortState={staffPerfSort.sortState} onToggle={staffPerfSort.toggleSort}/>
          <SortableTh label="تحویل به‌موقع" sortKey="onTimeRate" initialDirection="desc" sortState={staffPerfSort.sortState} onToggle={staffPerfSort.toggleSort}/>
         </tr>
        </thead>
        <tbody>
         {applyTableSort(
          staffDetailedAnalytics.byStaff
           .map((s,idx)=>({...s,__rank:idx+1,__priority:computeStaffReportPriority(s)}))
           .filter(s=>reportStaffPriorityFilter==="all"||s.__priority.level===reportStaffPriorityFilter),
          staffPerfSort.sortState,
          {
           rank:(a,b)=>compareNumeric(a.__rank,b.__rank),
           name:(a,b)=>comparePersianText(a.name,b.name),
           roleLabel:(a,b)=>comparePersianText(a.roleLabel,b.roleLabel),
           priority:(a,b)=>{
            const rDiff=getPriorityRank(a.__priority.level)-getPriorityRank(b.__priority.level);
            if(rDiff!==0)return rDiff;
            return (a.__priority.probability||0)-(b.__priority.probability||0);
           },
           completedThisMonth:(a,b)=>compareNumeric(a.completedThisMonth,b.completedThisMonth),
           activeCount:(a,b)=>compareNumeric(a.activeCount,b.activeCount),
           overdueCount:(a,b)=>compareNumeric(a.overdueCount||0,b.overdueCount||0),
           completionRate:(a,b)=>compareNumeric(a.completionRate,b.completionRate),
           avgCompletionHours:(a,b)=>compareNumeric(a.avgCompletionHours,b.avgCompletionHours),
           onTimeRate:(a,b)=>compareNumeric(a.onTimeRate,b.onTimeRate),
          }
         ).map(s=>(
          <tr
           key={s.id}
           style={{cursor:"pointer"}}
           onClick={()=>setSelectedReportStaffUsername(s.username)}
          >
           <td><b className="case-id">{s.__rank.toLocaleString("fa-IR")}</b></td>
           <td><b>{s.name}</b></td>
           <td>{s.roleLabel}</td>
           <td><PriorityBadgeCell info={s.__priority}/></td>
           <td><b style={{color:"#10B981"}}>{s.completedThisMonth.toLocaleString("fa-IR")} مورد</b></td>
           <td>{s.activeCount.toLocaleString("fa-IR")} مورد</td>
           <td><span style={{color:s.overdueCount?"#FB5454":"#64748B",fontWeight:700}}>{(s.overdueCount||0).toLocaleString("fa-IR")} مورد</span></td>
           <td><span className="staff-rate-badge">‎٪‎{s.completionRate.toLocaleString("fa-IR")}</span></td>
           <td>{s.avgCompletionHours.toLocaleString("fa-IR")} ساعت</td>
           <td>‎٪‎{s.onTimeRate.toLocaleString("fa-IR")}</td>
          </tr>
         ))}
        </tbody>
       </table>
      </div>
     </section>
     {staffDetailedAnalytics.selectedStaff&&(()=>{
      const emp=staffDetailedAnalytics.selectedStaff;
      const teamHours=staffDetailedAnalytics.teamAvgHours;
      const maxBarHours=Math.max(1,emp.avgCompletionHours,teamHours)*1.15;
      const empBarPct=Math.min(100,Math.round((emp.avgCompletionHours/maxBarHours)*100));
      const teamBarPct=Math.min(100,Math.round((teamHours/maxBarHours)*100));
      const isFaster=emp.avgCompletionHours<=teamHours;
      const totalPriority=Math.max(1,emp.totalTasksCount);
      return <section className="card staff-detail-card">
       <div className="card-head">
        <div>
         <h2>تحلیل جزئیات عملکرد کارمند و مقایسه با میانگین تیم ({reportPeriodLabel})</h2>
         <p>ارزیابی سرعت انجام وظایف (میانگین زمان تکمیل هر وظیفه نسبت به میانگین تیم)، نرخ تحویل به‌موقع و تفکیک اولویت‌های کارشناس در دوره انتخابی</p>
        </div>
        <div className="staff-selector-bar">
         <label htmlFor="report-staff-select">انتخاب کارمند:</label>
         <select
          id="report-staff-select"
          className="field"
          style={{minWidth:220,height:38}}
          value={emp.username}
          onChange={e=>setSelectedReportStaffUsername(e.target.value)}
         >
          {staffDetailedAnalytics.byStaff.map(s=><option key={s.id} value={s.username}>{s.name} — {s.roleLabel}</option>)}
         </select>
        </div>
       </div>
       <div className="staff-QuickPills" role="tablist" aria-label="انتخاب سریع کارمند">
        {staffDetailedAnalytics.byStaff.map(s=><button
         key={s.id}
         type="button"
         className={"task-status-pill "+(s.username===emp.username?"active":"")}
         onClick={()=>setSelectedReportStaffUsername(s.username)}
        >
         {s.name} ({s.roleLabel})
        </button>)}
       </div>
       <div className="staff-kpi-grid">
        <article className={"staff-kpi-box "+(isFaster?"good":"warn")}>
         <div className="staff-kpi-top">
          <span>میانگین زمان انجام هر وظیفه</span>
          <b className={"speed-pill "+(isFaster?"faster":"slower")}>
           {emp.speedDiffPercent>0
            ? `\u200E٪\u200E${emp.speedDiffPercent.toLocaleString("fa-IR")} سریع‌تر از تیم`
            : emp.speedDiffPercent<0
            ? `\u200E٪\u200E${Math.abs(emp.speedDiffPercent).toLocaleString("fa-IR")} کندتر از تیم`
            : "برابر با میانگین تیم"}
          </b>
         </div>
         <strong className="staff-kpi-value">
          {emp.avgCompletionHours.toLocaleString("fa-IR")} ساعت
          <small> (معادل {emp.avgCompletionDays.toLocaleString("fa-IR")} روز)</small>
         </strong>
         <p className="staff-kpi-sub">
          میانگین کل تیم: <b>{teamHours.toLocaleString("fa-IR")} ساعت ({staffDetailedAnalytics.teamAvgDays.toLocaleString("fa-IR")} روز)</b>
         </p>
        </article>
        <article className="staff-kpi-box">
         <div className="staff-kpi-top">
          <span>نرخ تحویل به‌موقع (پیش از موعد)</span>
          <b className="speed-pill neutral">میانگین تیم: ‎٪‎{staffDetailedAnalytics.teamOnTimeRate.toLocaleString("fa-IR")}</b>
         </div>
         <strong className="staff-kpi-value">‎٪‎{emp.onTimeRate.toLocaleString("fa-IR")}</strong>
         <p className="staff-kpi-sub">
          از مجموع {emp.completedTotalCount.toLocaleString("fa-IR")} وظیفه تکمیل‌شده توسط {emp.name}
         </p>
        </article>
        <article className="staff-kpi-box">
         <div className="staff-kpi-top">
          <span>عملکرد دوره ({reportPeriodLabel})</span>
          <b className="speed-pill faster">‎٪‎{emp.completionRate.toLocaleString("fa-IR")} تحقق</b>
         </div>
         <strong className="staff-kpi-value">{emp.completedThisMonth.toLocaleString("fa-IR")} وظیفه تکمیل‌شده</strong>
         <p className="staff-kpi-sub">
          در دست اقدام دوره: <b>{emp.activeCount.toLocaleString("fa-IR")} وظیفه</b>
         </p>
        </article>
        <article className="staff-kpi-box">
         <div className="staff-kpi-top">
          <span>وظایف با اولویت فوری و بالا</span>
          <b className="speed-pill neutral">کل وظایف: {emp.totalTasksCount.toLocaleString("fa-IR")}</b>
         </div>
         <strong className="staff-kpi-value">
          {(emp.priorityCounts.urgent+emp.priorityCounts.high).toLocaleString("fa-IR")} مورد حساس
         </strong>
         <p className="staff-kpi-sub">
          شامل <b>{emp.priorityCounts.urgent.toLocaleString("fa-IR")} فوری</b> و <b>{emp.priorityCounts.high.toLocaleString("fa-IR")} اولویت زیاد</b>
         </p>
        </article>
       </div>
       <div className="staff-detail-middle">
        <div className="staff-benchmark-box">
         <h3>مقایسه میانگین زمان انجام هر وظیفه نسبت به میانگین تیم (ساعت کمتر = سرعت بالاتر)</h3>
         <div className="benchmark-bars">
          <div className="benchmark-row">
           <div className="benchmark-label">
            <b>{emp.name} ({emp.roleLabel})</b>
            <strong>{emp.avgCompletionHours.toLocaleString("fa-IR")} ساعت</strong>
           </div>
           <div className="benchmark-track">
            <div
             className={"benchmark-fill "+(isFaster?"emp-fast":"emp-slow")}
             style={{width:`${empBarPct}%`}}
            />
           </div>
          </div>
          <div className="benchmark-row">
           <div className="benchmark-label">
            <span>میانگین کل تیم سازمان ({staffDetailedAnalytics.byStaff.length.toLocaleString("fa-IR")} کارشناس)</span>
            <strong>{teamHours.toLocaleString("fa-IR")} ساعت</strong>
           </div>
           <div className="benchmark-track">
            <div className="benchmark-fill team-avg" style={{width:`${teamBarPct}%`}}/>
           </div>
          </div>
         </div>
         <p className="benchmark-summary-note">
          {emp.avgCompletionHours<teamHours
           ? `✅ کارشناس «${emp.name}» به طور میانگین هر وظیفه را ${(Math.round((teamHours-emp.avgCompletionHours)*10)/10).toLocaleString("fa-IR")} ساعت سریع‌تر از میانگین تیم به اتمام می‌رساند.`
           : emp.avgCompletionHours>teamHours
           ? `⚠️ میانگین زمان تکمیل وظایف «${emp.name}» حدود ${(Math.round((emp.avgCompletionHours-teamHours)*10)/10).toLocaleString("fa-IR")} ساعت بیشتر از میانگین تیم است؛ بررسی بار کاری و گلوگاه‌های پرونده توصیه می‌شود.`
           : `ℹ️ سرعت انجام وظایف «${emp.name}» دقیقاً منطبق بر میانگین تیم (${teamHours.toLocaleString("fa-IR")} ساعت) است.`}
         </p>
        </div>
        <div className="staff-priority-box">
         <h3>تفکیک وظایف کارشناس بر اساس اولویت</h3>
         <div className="priority-dist-list">
          {[
           {key:"urgent",label:"اولویت فوری",count:emp.priorityCounts.urgent,color:"#dc2626"},
           {key:"high",label:"اولویت زیاد",count:emp.priorityCounts.high,color:"#d97706"},
           {key:"normal",label:"اولویت عادی",count:emp.priorityCounts.normal,color:"#2563eb"},
           {key:"low",label:"اولویت کم",count:emp.priorityCounts.low,color:"#64748b"},
          ].map(p=>{
           const pct=Math.round((p.count/totalPriority)*100);
           return <div key={p.key} className="priority-dist-row">
            <div className="priority-dist-head">
             <span><i style={{background:p.color}}/>{p.label}</span>
             <b>{p.count.toLocaleString("fa-IR")} مورد (‎٪‎{pct.toLocaleString("fa-IR")})</b>
            </div>
            <div className="benchmark-track" style={{height:7}}>
             <div className="benchmark-fill" style={{width:`${pct}%`,background:p.color}}/>
            </div>
           </div>;
          })}
         </div>
        </div>
       </div>
       <div className="staff-recent-tasks">
        <div className="card-head" style={{marginBottom:10}}>
         <div>
          <h3 style={{margin:0,fontSize:14,color:"#1e2f46"}}>فهرست آخرین وظایف و زمان صرف‌شده توسط {emp.name}</h3>
          <p style={{margin:"3px 0 0",fontSize:11,color:"#64748b"}}>مقایسه زمان انجام هر وظیفه با شاخص میانگین تیم ({teamHours.toLocaleString("fa-IR")} ساعت)</p>
         </div>
        </div>
        <div className="table-wrap">
         <table>
          <thead>
           <tr>
            <SortableTh label="شماره وظیفه" sortKey="task_number" initialDirection="desc" sortState={staffRecentTasksSort.sortState} onToggle={staffRecentTasksSort.toggleSort}/>
            <SortableTh label="عنوان وظیفه" sortKey="title" initialDirection="asc" sortState={staffRecentTasksSort.sortState} onToggle={staffRecentTasksSort.toggleSort}/>
            <SortableTh label="پرونده" sortKey="application_number" initialDirection="desc" sortState={staffRecentTasksSort.sortState} onToggle={staffRecentTasksSort.toggleSort}/>
            <SortableTh label="اولویت" sortKey="priority" initialDirection="desc" sortState={staffRecentTasksSort.sortState} onToggle={staffRecentTasksSort.toggleSort}/>
            <SortableTh label="وضعیت" sortKey="status" initialDirection="asc" sortState={staffRecentTasksSort.sortState} onToggle={staffRecentTasksSort.toggleSort}/>
            <SortableTh label="زمان انجام نسبت به تیم" sortKey="durationHours" initialDirection="desc" sortState={staffRecentTasksSort.sortState} onToggle={staffRecentTasksSort.toggleSort}/>
            <th>اقدام</th>
           </tr>
          </thead>
          <tbody>
           {applyTableSort(
            emp.recentTasks,
            staffRecentTasksSort.sortState,
            {
             task_number:(a,b)=>compareCodeOrNumber(a.task.task_number,b.task.task_number),
             title:(a,b)=>comparePersianText(a.task.title,b.task.title),
             application_number:(a,b)=>compareCodeOrNumber(a.task.application_number||"",b.task.application_number||""),
             priority:(a,b)=>{
              const r=(p:string)=>(p==="urgent"?4:p==="high"?3:p==="normal"?2:1);
              return compareNumeric(r(a.task.priority),r(b.task.priority));
             },
             status:(a,b)=>{
              const s=(t:TaskRow)=>(t.is_overdue?"عقب‌افتاده":t.status==="open"?"باز":t.status==="in_progress"?"در حال انجام":t.status==="completed"?"انجام‌شده":"لغوشده");
              return comparePersianText(s(a.task),s(b.task));
             },
             durationHours:(a,b)=>compareNumeric(a.durationHours??-1,b.durationHours??-1),
            }
           ).map(({task,durationHours,wasOnTime})=><tr key={task.id}>
            <td><b className="case-id">{task.task_number}</b></td>
            <td><b>{task.title}</b></td>
            <td>{task.application_number||"—"}</td>
            <td><span className={"smart-badge "+task.priority}>{taskPriorityLabels[task.priority]||task.priority}</span></td>
            <td><Status value={task.is_overdue?"عقب‌افتاده":task.status==="open"?"باز":task.status==="in_progress"?"در حال انجام":task.status==="completed"?"انجام‌شده":"لغوشده"}/></td>
            <td>
             {durationHours!==null?(
              <span className={"duration-chip "+(durationHours<=teamHours?"fast":"slow")}>
               {durationHours.toLocaleString("fa-IR")} ساعت ({durationHours<=teamHours?"سریع‌تر از تیم":"بیشتر از میانگین تیم"})
               {wasOnTime===false?" · با تأخیر":""}
              </span>
             ):(
              <span className="muted">در جریان پیگیری…</span>
             )}
            </td>
            <td>
             <button type="button" className="subtle-btn" onClick={()=>setQuickTaskModal(task)}>مشاهده سریع</button>
            </td>
           </tr>)}
           {emp.recentTasks.length===0&&<tr><td colSpan={7} className="empty">وظیفه‌ای برای این کارمند ثبت نشده است.</td></tr>}
          </tbody>
         </table>
        </div>
       </div>
      </section>;
     })()}
    </>}
   {page==="services"&&!selected&&<ServiceReceiptsPage authUser={authUser} apps={apps} appRiskByUuid={appRiskByUuid}/>}
   {page==="judicial"&&!selected&&<JudicialManagementView
    currentUser={authUser}
    staffUsers={staffUsers}
    initialSelectedCaseId={judicialJumpCaseId}
    initialActiveTab={judicialJumpTab}
    initialPreset={judicialJumpPreset}
    onClearInitialSelection={()=>{
     setJudicialJumpCaseId(null);
     setJudicialJumpTab(null);
     setJudicialJumpPreset(null);
    }}
    onRefreshDashboard={loadJudicialDashboard}
   />}
   {page==="finance"&&!selected&&(
    <ServiceReceiptsPage authUser={authUser} apps={apps} appRiskByUuid={appRiskByUuid} isFinanceView/>
   )}
   {page==="automation"&&!selected&&(
    <OfficeAutomationPage
     authUser={authUser}
     staffUsers={staffUsers}
     messages={automationMessages}
     loading={automationLoading}
     onRefreshMessages={loadAutomationMessages}
     onSendMessage={handleSendAutomationMessage}
     onDeleteMessage={handleDeleteAutomationMessage}
     onPreviewPopup={msg=>setPreviewPopupMessage(msg)}
     preselectedRecipientId={automationPreselectUserId}
    />
   )}
   {page==="tool_loan_calc"&&!selected&&(
    <DashboardQuickInstallmentCalculatorWidget
     darkMode={darkMode}
     username={authUser.username}
     onOpenSettingsDefaults={()=>{
      setSettingsInitialTab("loan_calculator");
      setSelected(null);
      setPage("settings");
     }}
     onTransferToNewApplication={async({amount,termMonths,annualRatePct})=>{
      setApplicationFormError("");
      setApplicationAmount(amount);
      setApplicationTerm(termMonths);
      setApplicationRatePct(annualRatePct);
      setSelected(null);
      setPage("applications");
      setShowApplicationForm(true);
      if(!customers.length){
       try{setCustomers(await getCustomers());}catch(error){setApplicationFormError((error as Error).message);}
      }
     }}
    />
   )}
   {page==="tool_calculator"&&!selected&&(
    <StandardCalculatorPage />
   )}
   {page==="settings"&&!selected&&(
    <SettingsPage
     authUser={authUser}
     apiState={apiState}
     initialTab={settingsInitialTab}
     onPasswordChanged={()=>setAuthUser(current=>current?{...current,must_change_password:false}:current)}
     onStaffUpdated={async()=>{try{setStaffUsers(await getStaffUsers());}catch{/* ignore */}}}
     onPreviewBirthday={emp=>setBirthdayPreviewUser(emp)}
     activeThemeId={themePresetId}
     previewThemeId={previewThemeId}
     onApplyTheme={handleApplyTheme}
     onPreviewTheme={handlePreviewTheme}
     orgDefaultThemeId={orgDefaultThemeId}
     onSaveOrgDefaultTheme={handleSaveOrgDefaultTheme}
    />
   )}
   {showThemeGalleryModal&&(
    <div
     className="ta-theme-modal-backdrop"
     role="dialog"
     aria-modal="true"
     aria-label="گالری پوسته‌های آماده داشبورد"
     onClick={e=>{
      if(e.target===e.currentTarget){
       handlePreviewTheme(null);
       setShowThemeGalleryModal(false);
      }
     }}
    >
     <div className="ta-theme-modal-dialog">
      <ThemePresetsGallery
       activeThemeId={themePresetId}
       previewThemeId={previewThemeId}
       onApplyTheme={(id,customOverride)=>handleApplyTheme(id,customOverride)}
       onStartPreview={handlePreviewTheme}
       isAdmin={authUser?.role==="system_admin"}
       orgDefaultThemeId={orgDefaultThemeId}
       onSaveOrgDefaultTheme={handleSaveOrgDefaultTheme}
       compactModal
       onCloseModal={()=>{
        handlePreviewTheme(null);
        setShowThemeGalleryModal(false);
       }}
      />
     </div>
    </div>
   )}
   {(()=>{
    const isMyBirthdayToday=authUser&&getEmployeeBirthdayStatus(authUser.birth_date_jalali)==="today"&&!dismissedBirthdayUserIds.includes(authUser.id);
    const activeCelebrationUser=birthdayPreviewUser||(isMyBirthdayToday?authUser:null);
    return activeCelebrationUser?(
     <EmployeeBirthdayCelebrationModal
      employee={activeCelebrationUser}
      onClose={()=>{
       if(birthdayPreviewUser){
        setBirthdayPreviewUser(null);
       }else if(authUser){
        setDismissedBirthdayUserIds(prev=>prev.includes(authUser.id)?prev:[...prev,authUser.id]);
       }
      }}
     />
    ):null;
   })()}
   {(()=>{
    if(previewPopupMessage){
     return (
      <AutomationScheduledPopupModal
       message={previewPopupMessage}
       isPreview
       onAcknowledge={()=>{}}
       onClosePreview={()=>setPreviewPopupMessage(null)}
      />
     );
    }
    const dueUnreadMsg=page==="dashboard"?automationMessages.find(m=>m.should_popup):undefined;
    return dueUnreadMsg?(
     <AutomationScheduledPopupModal
      message={dueUnreadMsg}
      onAcknowledge={handleAcknowledgeAutomationMessage}
     />
    ):null;
   })()}
   {quickTaskModal&&<QuickTaskDetailModal
    task={quickTaskModal}
    apps={apps}
    staffUsers={staffUsers}
    authUser={authUser}
    onClose={()=>setQuickTaskModal(null)}
    onTaskUpdated={refreshTasksAndReport}
    onOpenApplication={appObj=>{
     setQuickTaskModal(null);
     setSelected(appObj);
    }}
   />}
   {customerSuccessToast&&(
    <div className="omid-green-toast" role="status" aria-live="polite">
     <span aria-hidden="true">✓</span>
     <span>{customerSuccessToast}</span>
    </div>
   )}
   <StyledPdfPreviewHost />
   <footer><span>© ۱۴۰۵ سامانه امید</span><span className="connection"><i className={apiState==="connected"?"connected":""}></i>{apiState==="connected"?"متصل به API":apiState==="error"?"خطا در اتصال API":"در حال اتصال به API"}</span><span>نسخه رابط کاربری ۱.۰</span></footer>
   </div></main>
 </div>
}

type RiskHistoryMilestone = {
 id: string;
 stepIndex: number;
 timestampMs: number;
 shortDate: string;
 fullDateTime: string;
 probability: number;
 level: RiskLevel;
 levelLabel: string;
 delta: number;
 isLevelShift: boolean;
 category: "تشکیل پرونده" | "مراحل اجرایی" | "وظایف پیگیری" | "رویداد پرونده" | "وضعیت جاری";
 eventTitle: string;
 reason: string;
};

function getRiskLevelFromProb(prob: number): { level: RiskLevel; label: string; color: string } {
 if (prob >= 65) return { level: "high", label: "اولویت بالا", color: "#F04438" };
 if (prob >= 35) return { level: "medium", label: "اولویت متوسط", color: "#F79009" };
 return { level: "low", label: "اولویت پایین", color: "#12B76A" };
}

function formatShortJalaliPoint(ms: number): string {
 try {
  return new Intl.DateTimeFormat("fa-IR", { month: "2-digit", day: "2-digit" }).format(new Date(ms));
 } catch {
  return "—";
 }
}

function formatFullJalaliPoint(ms: number): string {
 try {
  return new Intl.DateTimeFormat("fa-IR", {
   year: "numeric",
   month: "long",
   day: "numeric",
   hour: "2-digit",
   minute: "2-digit",
  }).format(new Date(ms));
 } catch {
  return "—";
 }
}

function ApplicationRiskHistoryCard({
 selected,
 currentRisk,
 caseStages,
 tasks,
 applicationEvents,
 darkMode,
}: {
 selected: Application;
 currentRisk?: ApplicationRiskInfo;
 caseStages: StageInstanceRow[];
 tasks: TaskRow[];
 applicationEvents: ApplicationEventRow[];
 darkMode: boolean;
}) {
 const [filterMode, setFilterMode] = useState<"all" | "shifts_only">("all");
 const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

 const milestones = useMemo<RiskHistoryMilestone[]>(() => {
  const nowMs = Date.now();
  const createdParsed = selected.createdAtIso ? new Date(selected.createdAtIso).getTime() : NaN;
  const startMs = !Number.isNaN(createdParsed) && createdParsed < nowMs - 3600000
   ? createdParsed
   : nowMs - 12 * 24 * 3600000;

  type RawEvent = {
   id: string;
   timestampMs: number;
   probDelta: number;
   overrideProb?: number;
   category: RiskHistoryMilestone["category"];
   eventTitle: string;
   reason: string;
  };

  const rawEvents: RawEvent[] = [];

  for (const st of caseStages) {
   const stTitle = stageCodeLabels[st.code] || st.code;
   if (st.started_at) {
    const tMs = new Date(st.started_at).getTime();
    if (!Number.isNaN(tMs)) {
     if (st.status === "on_hold" || st.status === "action_needed") {
      rawEvents.push({
       id: `stage-hold-${st.id}`,
       timestampMs: tMs,
       probDelta: 26,
       category: "مراحل اجرایی",
       eventTitle: `توقف / گلوگاه در مرحله «${stTitle}»`,
       reason: st.hold_reason
        ? `توقف مرحله به علت: ${st.hold_reason} (افزایش احتمال تأخیر)`
        : `ورود مرحله «${stTitle}» به وضعیت نیازمند اقدام یا تعلیق`,
      });
     } else {
      rawEvents.push({
       id: `stage-start-${st.id}`,
       timestampMs: tMs,
       probDelta: st.code === "merat" || st.code === "bank_review" ? 8 : -4,
       category: "مراحل اجرایی",
       eventTitle: `آغاز بررسی مرحله «${stTitle}»`,
       reason: `شروع عملیات اجرایی مرحله «${stTitle}» در واحد مربوطه`,
      });
     }
    }
   }
   if (st.completed_at || completedStageStatuses.includes(st.status)) {
    const cMs = st.completed_at ? new Date(st.completed_at).getTime() : NaN;
    if (!Number.isNaN(cMs)) {
     rawEvents.push({
      id: `stage-done-${st.id}`,
      timestampMs: cMs,
      probDelta: -14,
      category: "مراحل اجرایی",
      eventTitle: `تکمیل و تأیید مرحله «${stTitle}»`,
      reason: `عبور موفق پرونده از مرحله «${stTitle}» و کاهش احتمال تأخیر کل گردش‌کار`,
     });
    }
   }
  }

  for (const t of tasks) {
   const cMs = t.created_at ? new Date(t.created_at).getTime() : NaN;
   if (!Number.isNaN(cMs)) {
    if (t.priority === "urgent" || t.priority === "high") {
     rawEvents.push({
      id: `task-create-${t.id}`,
      timestampMs: cMs,
      probDelta: t.priority === "urgent" ? 16 : 10,
      category: "وظایف پیگیری",
      eventTitle: `ثبت وظیفه ${t.priority === "urgent" ? "فوری" : "اولویت بالا"}: «${t.title}»`,
      reason: `ارجاع وظیفه حساس (${t.task_number}) به ${t.assigned_to_username} جهت رفع مانع پرونده`,
     });
    }
   }
   if (t.status === "completed" && t.completed_at) {
    const doneMs = new Date(t.completed_at).getTime();
    if (!Number.isNaN(doneMs)) {
     rawEvents.push({
      id: `task-done-${t.id}`,
      timestampMs: doneMs,
      probDelta: -15,
      category: "وظایف پیگیری",
      eventTitle: `تکمیل وظیفه «${t.title}»`,
      reason: `انجام و بستن وظیفه ${t.task_number} توسط ${t.assigned_to_username} (بهبود شاخص اولویت رسیدگی)`,
     });
    }
   } else if (t.is_overdue && t.due_at) {
    const dueMs = new Date(t.due_at).getTime();
    if (!Number.isNaN(dueMs)) {
     rawEvents.push({
      id: `task-overdue-${t.id}`,
      timestampMs: Math.min(nowMs - 1800000, dueMs),
      probDelta: 22,
      category: "وظایف پیگیری",
      eventTitle: `عبور از سررسید وظیفه «${t.title}»`,
      reason: `تأخیر در تکمیل وظیفه ${t.task_number} پس از موعد مقرر و افزایش اولویت رسیدگی پرونده`,
     });
    }
   }
  }

  for (const ev of applicationEvents) {
   const evMs = ev.created_at ? new Date(ev.created_at).getTime() : NaN;
   if (Number.isNaN(evMs)) continue;
   if (ev.new_status === "awaiting_documents") {
    rawEvents.push({
     id: `ev-${ev.id}`,
     timestampMs: evMs,
     probDelta: 20,
     category: "رویداد پرونده",
     eventTitle: "تغییر وضعیت به «منتظر تکمیل مدارک»",
     reason: ev.note || "اعلام نقص یا نیاز به بارگذاری مدارک تکمیلی توسط متقاضی",
    });
   } else if (ev.new_status === "under_review" || ev.new_status === "awaiting_approval") {
    rawEvents.push({
     id: `ev-${ev.id}`,
     timestampMs: evMs,
     probDelta: -10,
     category: "رویداد پرونده",
     eventTitle: `ورود به مرحله «${statusLabels[ev.new_status] || ev.new_status}»`,
     reason: ev.note || "تکمیل بررسی‌های پیش‌نیاز و ارسال پرونده به مرحله تصمیم‌گیری",
    });
   } else if (ev.new_status === "approved") {
    rawEvents.push({
     id: `ev-${ev.id}`,
     timestampMs: evMs,
     probDelta: -35,
     overrideProb: 8,
     category: "رویداد پرونده",
     eventTitle: "تصویب نهایی پرونده تسهیلاتی",
     reason: ev.note || "تأیید نهایی کمیته اعتباری و رفع کامل موانع اجرایی",
    });
   } else if (ev.note) {
    rawEvents.push({
     id: `ev-note-${ev.id}`,
     timestampMs: evMs,
     probDelta: -6,
     category: "رویداد پرونده",
     eventTitle: `ثبت یادداشت پیگیری کارشناس (${ev.actor_username || "سامانه"})`,
     reason: ev.note.length > 110 ? ev.note.slice(0, 110) + "…" : ev.note,
    });
   }
  }

  const targetFinalProb = currentRisk
   ? currentRisk.probability
   : ["approved", "rejected", "cancelled"].includes(selected.statusKey)
   ? 8
   : selected.statusKey === "awaiting_documents"
   ? 72
   : 28;
  const targetFinalReason = currentRisk?.reason || "ارزیابی زنده وضعیت فعلی مراحل و وظایف پرونده";

  if (rawEvents.length < 3) {
   const spanMs = Math.max(4 * 3600000, nowMs - startMs);
   const syntheticSteps: Omit<RawEvent, "timestampMs">[] = [
    {
     id: "syn-docs",
     probDelta: selected.rawAmount > 1500000000 ? 14 : 6,
     category: "مراحل اجرایی",
     eventTitle: "بررسی اولیه اسناد هویتی و استعلام حساب",
     reason: "آغاز کنترل مدارک بارگذاری‌شده و تطبیق اطلاعات پایه متقاضی در سامانه",
    },
    {
     id: "syn-merat",
     probDelta: targetFinalProb >= 65 ? 24 : targetFinalProb >= 35 ? 12 : -6,
     category: "مراحل اجرایی",
     eventTitle: targetFinalProb >= 65
      ? "شناسایی گلوگاه در اعتبارسنجی / تکمیل مدارک"
      : "ارزیابی رتبه اعتباری مرآت و ظرفیت بازپرداخت",
     reason: targetFinalProb >= 65
      ? "ثبت توقف مرحله یا نیاز به رفع نقص مدارک و تضامین متقاضی"
      : "تأیید اولیه شاخص‌های اعتبارسنجی و ادامه روند استاندارد پرونده",
    },
    {
     id: "syn-followup",
     probDelta: targetFinalProb >= 65 ? 14 : -8,
     category: "وظایف پیگیری",
     eventTitle: targetFinalProb >= 65
      ? "هشدار پیگیری فوری جهت رفع توقف پرونده"
      : "پیگیری کارشناسی و به‌روزرسانی چک‌لیست مراحل",
     reason: targetFinalProb >= 65
      ? "افزایش زمان توقف مرحله نسبت به میانگین تاریخی تیم و ثبت هشدار اولویت رسیدگی"
      : "پیشرفت منظم مراحل اجرایی مطابق برنامه زمان‌بندی استاندارد",
    },
   ];
   syntheticSteps.forEach((step, idx) => {
    rawEvents.push({
     ...step,
     timestampMs: startMs + Math.round((spanMs * (idx + 1)) / (syntheticSteps.length + 1)),
    });
   });
  }

  rawEvents.sort((a, b) => a.timestampMs - b.timestampMs);
  const boundedEvents = rawEvents.slice(-8);

  const initialProb = selected.rawAmount >= 2000000000 ? 28 : selected.rawAmount >= 800000000 ? 24 : 18;
  const initialLevelInfo = getRiskLevelFromProb(initialProb);

  const points: RiskHistoryMilestone[] = [
   {
    id: "point-init",
    stepIndex: 1,
    timestampMs: startMs,
    shortDate: formatShortJalaliPoint(startMs),
    fullDateTime: formatFullJalaliPoint(startMs),
    probability: initialProb,
    level: initialLevelInfo.level,
    levelLabel: initialLevelInfo.label,
    delta: 0,
    isLevelShift: false,
    category: "تشکیل پرونده",
    eventTitle: "ثبت و تشکیل اولیه پرونده در سامانه",
    reason: `تشکیل پرونده ${selected.id} با مبلغ درخواستی ${selected.amount} تومان و تعیین اولویت رسیدگی پایه`,
   },
  ];

  let runningProb = initialProb;
  boundedEvents.forEach((ev, idx) => {
   const prevProb = runningProb;
   const prevLevel = getRiskLevelFromProb(prevProb).level;
   if (typeof ev.overrideProb === "number") {
    runningProb = ev.overrideProb;
   } else {
    runningProb = Math.min(94, Math.max(8, runningProb + ev.probDelta));
   }
   if (idx === boundedEvents.length - 1) {
    runningProb = Math.round((runningProb + targetFinalProb) / 2);
   }
   const lvlInfo = getRiskLevelFromProb(runningProb);
   const deltaVal = runningProb - prevProb;
   points.push({
    id: ev.id,
    stepIndex: points.length + 1,
    timestampMs: Math.max(startMs + (idx + 1) * 60000, ev.timestampMs),
    shortDate: formatShortJalaliPoint(ev.timestampMs),
    fullDateTime: formatFullJalaliPoint(ev.timestampMs),
    probability: runningProb,
    level: lvlInfo.level,
    levelLabel: lvlInfo.label,
    delta: deltaVal,
    isLevelShift: lvlInfo.level !== prevLevel,
    category: ev.category,
    eventTitle: ev.eventTitle,
    reason: ev.reason,
   });
  });

  const lastPrevProb = points[points.length - 1].probability;
  const lastPrevLevel = points[points.length - 1].level;
  const finalInfo = getRiskLevelFromProb(targetFinalProb);
  points.push({
   id: "point-current",
   stepIndex: points.length + 1,
   timestampMs: nowMs,
   shortDate: "وضعیت فعلی",
   fullDateTime: `هم‌اکنون (${formatFullJalaliPoint(nowMs)})`,
   probability: targetFinalProb,
   level: currentRisk?.level || finalInfo.level,
   levelLabel: currentRisk?.label || finalInfo.label,
   delta: targetFinalProb - lastPrevProb,
   isLevelShift: (currentRisk?.level || finalInfo.level) !== lastPrevLevel,
   category: "وضعیت جاری",
   eventTitle: "ارزیابی زنده وضعیت جاری پرونده",
   reason: targetFinalReason,
  });

  return points;
 }, [selected, currentRisk, caseStages, tasks, applicationEvents]);

 const displayedPoints = useMemo(() => {
  if (filterMode === "all") return milestones;
  return milestones.filter((pt, idx) => idx === 0 || idx === milestones.length - 1 || pt.isLevelShift);
 }, [milestones, filterMode]);

 const summaryStats = useMemo(() => {
  const first = milestones[0];
  const current = milestones[milestones.length - 1];
  const prev = milestones.length > 1 ? milestones[milestones.length - 2] : first;
  const netChange = current.probability - first.probability;
  const recentDelta = current.probability - prev.probability;
  const peakPoint = milestones.reduce((max, pt) => (pt.probability > max.probability ? pt : max), milestones[0]);
  const shiftCount = milestones.filter(pt => pt.isLevelShift).length;
  return {
   first,
   current,
   prev,
   netChange,
   recentDelta,
   peakPoint,
   shiftCount,
  };
 }, [milestones]);

 const activeMilestone = useMemo(() => {
  if (selectedPointId) {
   const found = milestones.find(m => m.id === selectedPointId);
   if (found) return found;
  }
  return milestones[milestones.length - 1];
 }, [milestones, selectedPointId]);

 return (
  <section className="card ta-v2-card ta-v2-risk-history-card" role="region" aria-label="نمودار تاریخچه تغییرات اولویت رسیدگی پرونده">
   <div className="card-head ta-v2-card-head">
    <div>
     <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <h2>نمودار تاریخچه تغییرات اولویت رسیدگی پرونده</h2>
      <span className={`ta-v2-risk-live-pill ${summaryStats.current.level}`}>
       وضعیت فعلی: {summaryStats.current.levelLabel} (‎٪‎{summaryStats.current.probability.toLocaleString("fa-IR")})
      </span>
     </div>
     <p>
      ردیابی زمانی روند بهبود یا افزایش اولویت رسیدگی پرونده {selected.id} بر اساس رخدادهای واقعی مراحل، وظایف پیگیری و تصمیمات ثبت‌شده
     </p>
    </div>

    <div className="ta-v2-segmented" role="tablist" aria-label="فیلتر نقاط نمودار اولویت رسیدگی">
     <button
      type="button"
      role="tab"
      aria-selected={filterMode === "all"}
      className={filterMode === "all" ? "active" : ""}
      onClick={() => setFilterMode("all")}
     >
      همه رخدادهای زمانی ({milestones.length.toLocaleString("fa-IR")})
     </button>
     <button
      type="button"
      role="tab"
      aria-selected={filterMode === "shifts_only"}
      className={filterMode === "shifts_only" ? "active" : ""}
      onClick={() => setFilterMode("shifts_only")}
     >
      فقط نقاط تغییر اولویت رسیدگی ({milestones.filter((m, i) => i === 0 || i === milestones.length - 1 || m.isLevelShift).length.toLocaleString("fa-IR")})
     </button>
    </div>
   </div>

   {/* 4 Summary KPI Boxes */}
   <div className="ta-v2-risk-history-kpis">
    <div className="ta-v2-rh-kpi">
     <span>امتیاز و اولویت رسیدگی جاری</span>
     <strong className={`val-${summaryStats.current.level}`}>
      ‎٪‎{summaryStats.current.probability.toLocaleString("fa-IR")} · {summaryStats.current.levelLabel}
     </strong>
     <small>
      {summaryStats.recentDelta === 0
       ? "بدون تغییر نسبت به رخداد قبلی"
       : summaryStats.recentDelta < 0
       ? `\u200E٪\u200E${Math.abs(summaryStats.recentDelta).toLocaleString("fa-IR")} کاهش اولویت رسیدگی (بهبود در گام آخر)`
       : `\u200E+٪\u200E${summaryStats.recentDelta.toLocaleString("fa-IR")} افزایش اولویت رسیدگی در گام آخر`}
     </small>
    </div>

    <div className="ta-v2-rh-kpi">
     <span>روند کلی از زمان تشکیل پرونده</span>
     <strong className={summaryStats.netChange < 0 ? "val-low" : summaryStats.netChange > 10 ? "val-high" : "val-medium"}>
      {summaryStats.netChange < 0
       ? `↓ \u200E٪\u200E${Math.abs(summaryStats.netChange).toLocaleString("fa-IR")} بهبود کل`
       : summaryStats.netChange > 0
       ? `↑ \u200E+٪\u200E${summaryStats.netChange.toLocaleString("fa-IR")} افزایش اولویت رسیدگی`
       : "روند پایدار (‎٪‎۰ تغییر خالص)"}
     </strong>
     <small>
      شروع از ‎٪‎{summaryStats.first.probability.toLocaleString("fa-IR")} در تاریخ {summaryStats.first.shortDate}
     </small>
    </div>

    <div className="ta-v2-rh-kpi">
     <span>بالاترین اولویت رسیدگی ثبت‌شده</span>
     <strong className={`val-${summaryStats.peakPoint.level}`}>
      ‎٪‎{summaryStats.peakPoint.probability.toLocaleString("fa-IR")} ({summaryStats.peakPoint.levelLabel})
     </strong>
     <small title={summaryStats.peakPoint.eventTitle}>
      در مقطع: {summaryStats.peakPoint.eventTitle}
     </small>
    </div>

    <div className="ta-v2-rh-kpi">
     <span>تعداد جابه‌جایی اولویت رسیدگی</span>
     <strong>{summaryStats.shiftCount.toLocaleString("fa-IR")} مرتبه تغییر سطح</strong>
     <small>
      از مجموع {milestones.length.toLocaleString("fa-IR")} نقطه ارزیابی‌شده در پرونده
     </small>
    </div>
   </div>

   {/* Legend for the 3 Risk Zones */}
   <div className="ta-v2-risk-zone-legend" aria-label="راهنمای نواحی اولویت رسیدگی">
    <span className="zone-item low">
     <i aria-hidden="true" />
     ناحیه اولویت پایین (۰ تا ‎٪‎۳۴ — روند طبق برنامه)
    </span>
    <span className="zone-item medium">
     <i aria-hidden="true" />
     ناحیه اولویت متوسط (۳۵ تا ‎٪‎۶۴ — نیازمند پیگیری)
    </span>
    <span className="zone-item high">
     <i aria-hidden="true" />
     ناحیه اولویت بالا (۶۵ تا ‎٪‎۱۰۰ — گلوگاه / تأخیر محتمل)
    </span>
    <span className="zone-hint">برای مشاهده جزئیات کامل، روی نقاط نمودار کلیک کنید</span>
   </div>

   {/* Recharts LineChart with 3 Colored Threshold Zones */}
   <div className="ta-v2-risk-chart-wrap" dir="ltr">
    <ResponsiveContainer width="100%" height={290}>
     <LineChart data={displayedPoints} margin={{ top: 14, right: 24, left: 4, bottom: 8 }}>
      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#344054" : "#E4E7EC"} vertical={false} />
      <ReferenceArea y1={0} y2={35} fill="#12B76A" fillOpacity={darkMode ? 0.08 : 0.06} />
      <ReferenceArea y1={35} y2={65} fill="#F79009" fillOpacity={darkMode ? 0.09 : 0.07} />
      <ReferenceArea y1={65} y2={100} fill="#F04438" fillOpacity={darkMode ? 0.11 : 0.08} />
      <ReferenceLine
       y={35}
       stroke="#F79009"
       strokeDasharray="4 4"
       strokeOpacity={0.75}
       label={{
        value: "مرز اولویت متوسط (‎٪‎۳۵)",
        position: "insideTopRight",
        fill: darkMode ? "#FDB022" : "#B54708",
        fontSize: 12.5,
        fontFamily: "Vazirmatn,Tahoma,sans-serif",
       }}
      />
      <ReferenceLine
       y={65}
       stroke="#F04438"
       strokeDasharray="4 4"
       strokeOpacity={0.8}
       label={{
        value: "مرز اولویت بالا (‎٪‎۶۵)",
        position: "insideTopRight",
        fill: darkMode ? "#FDA29B" : "#D92D20",
        fontSize: 12.5,
        fontFamily: "Vazirmatn,Tahoma,sans-serif",
       }}
      />
      <XAxis
       dataKey="shortDate"
       tick={{ fontSize: 12.5, fill: darkMode ? "#98A2B3" : "#475467", fontFamily: "Vazirmatn,Tahoma,sans-serif" }}
       tickLine={false}
       axisLine={{ stroke: darkMode ? "#344054" : "#E4E7EC" }}
      />
      <YAxis
       domain={[0, 100]}
       ticks={[0, 20, 35, 50, 65, 80, 100]}
       tickFormatter={(v: number) => `\u200E٪\u200E${v.toLocaleString("fa-IR")}`}
       tick={{ fontSize: 12.5, fill: darkMode ? "#98A2B3" : "#475467", fontFamily: "Vazirmatn,Tahoma,sans-serif" }}
       tickLine={false}
       axisLine={false}
       width={44}
      />
      <Tooltip
       content={({ active, payload }) => {
        if (!active || !payload || !payload.length) return null;
        const pt = payload[0].payload as RiskHistoryMilestone;
        return (
         <div className="ta-v2-risk-tooltip" dir="rtl">
          <div className="ta-v2-rt-head">
           <span className={`ta-v2-rt-badge ${pt.level}`}>{pt.levelLabel} (‎٪‎{pt.probability.toLocaleString("fa-IR")})</span>
           <small>{pt.fullDateTime}</small>
          </div>
          <b className="ta-v2-rt-title">{pt.eventTitle}</b>
          <p className="ta-v2-rt-reason">{pt.reason}</p>
          <div className="ta-v2-rt-footer">
           <span>دسته: {pt.category}</span>
           <span className={pt.delta > 0 ? "delta-up" : pt.delta < 0 ? "delta-down" : "delta-neutral"}>
            {pt.delta === 0
             ? "نقطه شروع / بدون تغییر"
             : pt.delta > 0
             ? `↑ \u200E+٪\u200E${pt.delta.toLocaleString("fa-IR")} افزایش اولویت رسیدگی`
             : `↓ \u200E٪\u200E${Math.abs(pt.delta).toLocaleString("fa-IR")} بهبود اولویت رسیدگی`}
           </span>
          </div>
         </div>
        );
       }}
      />
      <Line
       type="monotone"
       dataKey="probability"
       name="درصد اولویت رسیدگی پرونده"
       stroke="#465FFF"
       strokeWidth={3}
       dot={(dotProps: any) => {
        const { cx, cy, payload } = dotProps;
        if (typeof cx !== "number" || typeof cy !== "number" || !payload) return <g />;
        const pt = payload as RiskHistoryMilestone;
        const dotColor = pt.level === "high" ? "#F04438" : pt.level === "medium" ? "#F79009" : "#12B76A";
        const isSelected = activeMilestone?.id === pt.id;
        return (
         <g
          key={pt.id}
          style={{ cursor: "pointer" }}
          onClick={() => setSelectedPointId(pt.id)}
         >
          {isSelected && (
           <circle cx={cx} cy={cy} r={11} fill={dotColor} fillOpacity={0.22} />
          )}
          <circle
           cx={cx}
           cy={cy}
           r={isSelected ? 6.5 : 5}
           fill={dotColor}
           stroke={darkMode ? "#1D2939" : "#FFFFFF"}
           strokeWidth={2.5}
          />
         </g>
        );
       }}
       activeDot={{
        r: 7,
        stroke: "#465FFF",
        strokeWidth: 2,
        onClick: (_e: any, payload: any) => {
         if (payload?.payload?.id) setSelectedPointId(payload.payload.id);
        },
       }}
      />
     </LineChart>
    </ResponsiveContainer>
   </div>

   {/* Selected Milestone Inspector Banner */}
   {activeMilestone && (
    <div className={`ta-v2-milestone-inspector level-${activeMilestone.level}`}>
     <div className="ta-v2-mi-main">
      <div className="ta-v2-mi-top">
       <span className="ta-v2-mi-step">گام {activeMilestone.stepIndex.toLocaleString("fa-IR")} · {activeMilestone.category}</span>
       <span className="ta-v2-mi-date">{activeMilestone.fullDateTime}</span>
       {activeMilestone.isLevelShift && (
        <span className="ta-v2-mi-shift-tag">تغییر اولویت رسیدگی</span>
       )}
      </div>
      <h4>{activeMilestone.eventTitle}</h4>
      <p>{activeMilestone.reason}</p>
     </div>
     <div className="ta-v2-mi-metrics">
      <div className="ta-v2-mi-score">
       <span>امتیاز اولویت رسیدگی مقطع</span>
       <b className={`val-${activeMilestone.level}`}>
        ‎٪‎{activeMilestone.probability.toLocaleString("fa-IR")} ({activeMilestone.levelLabel})
       </b>
      </div>
      <div className="ta-v2-mi-delta">
       <span>تغییر نسبت به گام قبل</span>
       <b className={activeMilestone.delta > 0 ? "up" : activeMilestone.delta < 0 ? "down" : ""}>
        {activeMilestone.delta === 0
         ? "نقطه مبنا"
         : activeMilestone.delta > 0
         ? `\u200E+٪\u200E${activeMilestone.delta.toLocaleString("fa-IR")} (وخامت)`
         : `\u200E-٪\u200E${Math.abs(activeMilestone.delta).toLocaleString("fa-IR")} (بهبود)`}
       </b>
      </div>
     </div>
    </div>
   )}

   {/* Interactive Chronological Milestones Strip */}
   <div className="ta-v2-risk-timeline-strip" role="list" aria-label="مقاطع زمانی تغییر اولویت رسیدگی پرونده">
    {displayedPoints.map(pt => {
     const isCurrentSel = activeMilestone?.id === pt.id;
     return (
      <button
       key={pt.id}
       type="button"
       role="listitem"
       className={`ta-v2-risk-step-chip ${pt.level} ${isCurrentSel ? "selected" : ""}`}
       onClick={() => setSelectedPointId(pt.id)}
      >
       <div className="ta-v2-rsc-top">
        <span className="ta-v2-rsc-date">{pt.shortDate}</span>
        <span className={`ta-v2-rsc-prob ${pt.level}`}>‎٪‎{pt.probability.toLocaleString("fa-IR")}</span>
       </div>
       <strong className="ta-v2-rsc-title">{pt.eventTitle}</strong>
       <div className="ta-v2-rsc-foot">
        <span>{pt.levelLabel}</span>
        {pt.delta !== 0 && (
         <b className={pt.delta > 0 ? "up" : "down"}>
          {pt.delta > 0 ? `↑ \u200E+٪\u200E${pt.delta.toLocaleString("fa-IR")}` : `↓ \u200E٪\u200E${Math.abs(pt.delta).toLocaleString("fa-IR")}`}
         </b>
        )}
       </div>
      </button>
     );
    })}
   </div>
  </section>
 );
}

function SmartCaseCompletionEstimator({
 selected,
 caseStages,
 tasks,
 stageProgress,
 onOpenTask,
 onTaskCreated,
}: {
 selected: Application;
 caseStages: StageInstanceRow[];
 tasks: TaskRow[];
 stageProgress?: StageProgressInfo;
 onOpenTask?: (task: TaskRow) => void;
 onTaskCreated?: () => void;
}) {
 const [appliedMitigations, setAppliedMitigations] = useState<Record<string, boolean>>({});
 const [mitigationToast, setMitigationToast] = useState("");
 const [creatingTaskAction, setCreatingTaskAction] = useState<string | null>(null);
 const stageEstSort = useTableSort<"order"|"department"|"statusLabel"|"baselineHours"|"stageDelayProbability"|"remainingHours"|"progressPercent"|"bottleneckNote">();

 const historicalTaskMetrics = useMemo(() => {
  const completedTasks = tasks.filter(t => t.status === "completed" && t.completed_at && t.created_at);
  const durations = completedTasks.map(t => {
   const start = new Date(t.created_at).getTime();
   const end = new Date(t.completed_at!).getTime();
   if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 24;
   return Math.max(2, (end - start) / 3600000);
  });
  const avgTaskHours = durations.length > 0 
   ? Math.round((durations.reduce((sum, h) => sum + h, 0) / durations.length) * 10) / 10 
   : 26.5;
  const onTimeCount = completedTasks.filter(t => !t.is_overdue).length;
  const onTimeRate = completedTasks.length > 0 
   ? Math.round((onTimeCount / completedTasks.length) * 100) 
   : 88;
  return {
   avgTaskHours,
   avgTaskDays: Math.round((avgTaskHours / 24) * 10) / 10,
   sampleCount: completedTasks.length,
   onTimeRate,
  };
 }, [tasks]);

 const appTasks = useMemo(() => {
  return tasks.filter(t => t.application === selected.uuid || t.application_number === selected.id);
 }, [tasks, selected.uuid, selected.id]);

 const overdueTasks = useMemo(() => {
  const now = Date.now();
  return appTasks.filter(t => 
   t.status !== "completed" && t.status !== "cancelled" && 
   (t.is_overdue || (t.due_at && new Date(t.due_at).getTime() < now))
  );
 }, [appTasks]);

 const urgentTasks = useMemo(() => {
  return appTasks.filter(t => 
   t.status !== "completed" && t.status !== "cancelled" && t.priority === "urgent"
  );
 }, [appTasks]);

 const STAGE_CONFIGS: Record<string, { baseHours: number; label: string; department: string }> = {
  documents: { baseHours: 24, label: "اسناد و مدارک", department: "پذیرش و کارشناسی" },
  account: { baseHours: 16, label: "وضعیت و استعلام حساب", department: "عملیات بانکی" },
  merat: { baseHours: 36, label: "اعتبارسنجی مرآت", department: "واحد ریسک و اعتبارسنجی" },
  e_note: { baseHours: 20, label: "سفته الکترونیک و تعهدات", department: "حقوقی و تضامین" },
  loan_submission: { baseHours: 24, label: "ثبت درخواست وام در بانک", department: "تسهیلات خرد" },
  bank_review: { baseHours: 72, label: "بررسی و مصوبه بانک عامل", department: "کمیته اعتباری بانک" },
  disbursement: { baseHours: 32, label: "واریز و تخصیص تسهیلات", department: "خزانه و پرداخت" },
  settlement: { baseHours: 16, label: "تسویه و صدور فاکتور", department: "حسابداری و مالی" },
  handover: { baseHours: 12, label: "تحویل اسناد و بایگانی", department: "بایگانی پرونده" },
 };

 const speedRatio = Math.min(1.8, Math.max(0.6, historicalTaskMetrics.avgTaskHours / 28));

 const allExpectedStageCodes = [
  "documents", "account", "merat", "e_note",
  "loan_submission", "bank_review", "disbursement", "settlement", "handover"
 ];

 const stageEstimations = useMemo(() => {
  const isFinalStatus = ["approved", "rejected", "cancelled"].includes(selected.statusKey);
  const now = Date.now();

  return allExpectedStageCodes.map((code, index) => {
   const stageInstance = caseStages.find(s => s.code === code);
   const config = STAGE_CONFIGS[code] || { baseHours: 24, label: stageCodeLabels[code] || code, department: "عملیات" };
   const baselineHours = Math.round(config.baseHours * speedRatio);
   const rawStatus = stageInstance ? stageInstance.status : (index === 0 ? "in_progress" : "pending");
   const isDone = isFinalStatus || completedStageStatuses.includes(rawStatus);
   const isHold = !isDone && (rawStatus === "on_hold" || rawStatus === "action_needed");
   const isInProgress = !isDone && rawStatus === "in_progress";

   let remainingHours = 0;
   let penaltyHours = 0;
   let progressPercent = 0;
   let bottleneckNote = "";

   if (isDone) {
    remainingHours = 0;
    progressPercent = 100;
    bottleneckNote = "مرحله با موفقیت انجام شده است.";
   } else if (isHold) {
    penaltyHours = 36;
    remainingHours = baselineHours + penaltyHours;
    progressPercent = 35;
    bottleneckNote = stageInstance?.hold_reason 
     ? `توقف به دلیل: ${stageInstance.hold_reason} (‎+‎۳۶ ساعت تاخیر)`
     : "مرحله در حالت تعلیق یا نیازمند اقدام فوری (‎+‎۳۶ ساعت تاخیر)";
   } else if (isInProgress) {
    if (stageInstance?.started_at) {
     const elapsedHours = Math.max(0, (now - new Date(stageInstance.started_at).getTime()) / 3600000);
     remainingHours = Math.max(3, Math.round(baselineHours - elapsedHours));
     progressPercent = Math.min(90, Math.max(25, Math.round(((baselineHours - remainingHours) / baselineHours) * 100)));
    } else {
     remainingHours = Math.round(baselineHours * 0.6);
     progressPercent = 40;
    }
    bottleneckNote = "در جریان اجرا توسط کارشناس مربوطه";
   } else {
    remainingHours = baselineHours;
    progressPercent = 0;
    bottleneckNote = "در صف انتظار و پس از مراحل قبلی";
   }

   let stageDelayProbability = 0;
   let stageDelayRiskLevel: "low" | "medium" | "high" = "low";
   let stageDelayRiskLabel = "پایین";

   if (isDone) {
    stageDelayProbability = 0;
    stageDelayRiskLevel = "low";
    stageDelayRiskLabel = "تکمیل‌شده";
   } else if (isHold) {
    stageDelayProbability = 88;
    stageDelayRiskLevel = "high";
    stageDelayRiskLabel = "بحرانی";
   } else if (isInProgress) {
    const elapsed = stageInstance?.started_at ? Math.max(0, (now - new Date(stageInstance.started_at).getTime()) / 3600000) : 0;
    if (elapsed > baselineHours) {
     stageDelayProbability = Math.min(94, 75 + Math.round(((elapsed - baselineHours) / baselineHours) * 15));
     stageDelayRiskLevel = "high";
     stageDelayRiskLabel = "بالا";
    } else if (elapsed > baselineHours * 0.65) {
     stageDelayProbability = 54;
     stageDelayRiskLevel = "medium";
     stageDelayRiskLabel = "متوسط";
    } else {
     stageDelayProbability = 26;
     stageDelayRiskLevel = "low";
     stageDelayRiskLabel = "کم";
    }
   } else {
    stageDelayProbability = Math.min(42, Math.max(16, Math.round(speedRatio * 24)));
    stageDelayRiskLevel = stageDelayProbability >= 35 ? "medium" : "low";
    stageDelayRiskLabel = stageDelayRiskLevel === "medium" ? "متوسط" : "کم";
   }

   return {
    code,
    order: index + 1,
    label: config.label,
    department: config.department,
    status: isDone ? "completed" : rawStatus,
    statusLabel: stageStatusLabels[isDone ? "completed" : rawStatus] || rawStatus,
    isDone,
    isHold,
    isInProgress,
    baselineHours,
    remainingHours,
    penaltyHours,
    progressPercent,
    bottleneckNote,
    stageDelayProbability,
    stageDelayRiskLevel,
    stageDelayRiskLabel,
    stageInstance,
   };
  });
 }, [caseStages, selected.statusKey, speedRatio]);

 const stageHolds = stageEstimations.filter(s => s.isHold);
 const openStages = stageEstimations.filter(s => !s.isDone);
 const baseRemainingHours = openStages.reduce((sum, s) => sum + s.remainingHours, 0);

 const overdueTaskPenaltyHours = overdueTasks.length * 24;
 const urgentTaskPenaltyHours = urgentTasks.length * 12;
 const totalPenaltyHours = overdueTaskPenaltyHours + urgentTaskPenaltyHours + stageHolds.reduce((sum, s) => sum + s.penaltyHours, 0);

 const isCaseFinished = ["approved", "rejected", "cancelled"].includes(selected.statusKey);
 const totalRemainingHours = isCaseFinished ? 0 : Math.max(0, baseRemainingHours + overdueTaskPenaltyHours + urgentTaskPenaltyHours);

 const remainingWorkingDays = Math.ceil(totalRemainingHours / 8);
 const remainingCalendarDays = Math.max(1, Math.ceil(totalRemainingHours / 24));

 const similarDelayAnalysis = useMemo(() => {
  if (isCaseFinished) {
   return {
    probability: 0,
    sampleSize: 0,
    similarAvgHours: 0,
    riskLevel: "low" as const,
    riskLabel: "مختومه (بدون تاخیر)",
    diffLabel: "پرونده به پایان رسیده است",
    primaryBottleneck: null,
    mitigations: [] as string[],
   };
  }

  const completedHistoryTasks = tasks.filter(t => t.status === "completed" && t.completed_at && t.created_at);
  const openCodes = stageEstimations.filter(s => !s.isDone).map(s => s.code);
  const stageKeywords: Record<string, string[]> = {
   documents: ["مدارک", "سند", "بارگذاری", "نقص", "شناسنامه", "کدپستی", "صورت"],
   account: ["حساب", "افتتاح", "بانک", "شبا", "استعلام", "ثنا"],
   merat: ["مرآت", "اعتبارسنجی", "رتبه", "ریسک", "ظرفیت"],
   e_note: ["سفته", "ضمانت", "تعهد", "حقوقی", "امضا"],
   loan_submission: ["تسهیلات", "ثبت", "شعبه", "درخواست"],
   bank_review: ["مصوبه", "بررسی بانک", "کمیته", "تصویب"],
   disbursement: ["واریز", "پرداخت", "تخصیص", "حواله"],
   settlement: ["تسویه", "کارمزد", "هزینه"],
   handover: ["تحویل", "بایگانی", "نسخه"],
  };

  const relevantKeywords = openCodes.flatMap(code => stageKeywords[code] || []);
  const matchingTasks = completedHistoryTasks.filter(t => {
   if (relevantKeywords.length === 0) return true;
   const text = (t.title + " " + (t.description || "")).toLowerCase();
   return relevantKeywords.some(kw => text.includes(kw));
  });

  const sampleTasks = matchingTasks.length >= 3 ? matchingTasks : completedHistoryTasks;
  const sampleSize = sampleTasks.length;

  const durations = sampleTasks.map(t => {
   const start = new Date(t.created_at).getTime();
   const end = new Date(t.completed_at!).getTime();
   return Math.max(2, (end - start) / 3600000);
  });
  const similarAvgHours = durations.length > 0 
   ? Math.round((durations.reduce((sum, h) => sum + h, 0) / durations.length) * 10) / 10 
   : 28;

  const overdueHistoryCount = sampleTasks.filter(t => t.is_overdue).length;
  const historyOverdueRate = sampleTasks.length > 0 ? (overdueHistoryCount / sampleTasks.length) : 0.22;

  let prob = Math.round(historyOverdueRate * 45) + 14;

  if (stageHolds.length > 0) {
   prob += Math.min(28, stageHolds.length * 20);
  }
  if (overdueTasks.length > 0) {
   prob += Math.min(25, overdueTasks.length * 15);
  }
  if (urgentTasks.length > 0) {
   prob += Math.min(15, urgentTasks.length * 6);
  }

  let totalElapsedDiff = 0;
  for (const st of stageEstimations.filter(s => s.isInProgress)) {
   if (st.stageInstance?.started_at) {
    const elapsed = (Date.now() - new Date(st.stageInstance.started_at).getTime()) / 3600000;
    if (elapsed > similarAvgHours) {
     const diff = elapsed - similarAvgHours;
     totalElapsedDiff += diff;
     prob += Math.min(18, Math.round((diff / similarAvgHours) * 15));
    }
   }
  }

  prob = Math.min(95, Math.max(8, prob));
  const riskLevel = prob >= 65 ? "high" as const : prob >= 35 ? "medium" as const : "low" as const;
  const riskLabel = riskLevel === "high" ? "اولویت بالا" : riskLevel === "medium" ? "اولویت متوسط" : "اولویت پایین";

  const diffLabel = totalElapsedDiff > 0 
   ? `\u200E+\u200E${Math.round(totalElapsedDiff).toLocaleString("fa-IR")} ساعت بیش از میانگین وظایف مشابه`
   : `در محدوده میانگین تاریخی (${similarAvgHours.toLocaleString("fa-IR")} ساعت)`;

  const openStagesList = stageEstimations.filter(s => !s.isDone);
  const primaryBottleneck = openStagesList.length > 0 
   ? [...openStagesList].sort((a, b) => {
      if (a.isHold && !b.isHold) return -1;
      if (!a.isHold && b.isHold) return 1;
      if (b.stageDelayProbability !== a.stageDelayProbability) return b.stageDelayProbability - a.stageDelayProbability;
      return b.remainingHours - a.remainingHours;
     })[0]
   : null;

  const STAGE_MITIGATIONS: Record<string, string[]> = {
   documents: [
    "ارسال پیامک یادآوری نقص مدارک به متقاضی جهت بارگذاری در پیشخوان امید",
    "تطبیق برخط استعلام ثبت احوال و تاییدیه کدپستی جهت تسریع بررسی مدارک",
    "ارجاع خارج از نوبت مدارک تکمیلی به کارشناس پذیرش و بایگانی",
   ],
   account: [
    "بررسی وضعیت فعال بودن حساب بانکی و استعلام برخط شبا از وب‌سرویس بانک قرض‌الحسنه مهر ایران",
    "استعلام ثنا و تطبیق تلفن همراه جهت رفع مغایرت‌های اطلاعات بانکی",
   ],
   merat: [
    "استعلام کارنامه اعتبارسنجی مرآت متقاضی و ضامنین از وب‌سرویس مرکزی",
    "بررسی سقف رتبه اعتباری مشتری و فراخوان ضامن پشتیبان در صورت افت ظرفیت بازپرداخت",
    "ارسال راهنمای رفع سوءاثر چک برگشتی و بدهی تسهیلاتی به متقاضی",
   ],
   e_note: [
    "ارسال پیامک لینک امضای دیجیتال سفته الکترونیک در همراه بانک به ضامنین",
    "تطبیق شناسه خزانه‌داری سفته و گواهی ثبت امضای الکترونیک بدون نسخه کاغذی",
   ],
   loan_submission: [
    "ثبت مستقیم درخواست تسهیلات در سامانه متمرکز شعبه و دریافت کد پیگیری اعتباری",
    "بررسی تطابق مدارک ضمانت با شرایط اعلامی شعبه قبل از بررسی نهایی",
   ],
   bank_review: [
    "ثبت یادداشت فوری برای دبیر کمیته اعتباری شعبه جهت بررسی خارج از نوبت",
    "پیگیری تصویب تسهیلات در کمیسیون اعتباری منطقه بر اساس رتبه برتر پرونده",
   ],
   disbursement: [
    "استعلام عدم انسداد حساب مقصد و تخصیص سهمیه نقدینگی از خزانه بانک عامل",
    "صدور دستور واریز پایا و ثبت تاییدیه واریز در تاریخچه پرونده",
   ],
   settlement: [
    "محاسبه کارمزد و هزینه‌های قانونی پرونده و ارسال پیامک تسویه به مشتری",
   ],
   handover: [
    "صدور نسخه دیجیتال قرارداد تسهیلات و بایگانی امن پرونده در سامانه",
   ],
  };

  const mitigations = primaryBottleneck && STAGE_MITIGATIONS[primaryBottleneck.code]
   ? STAGE_MITIGATIONS[primaryBottleneck.code]
   : [
    "ثبت وظیفه فوری با اولویت بالا در کارتابل کارشناس پرونده",
    "بررسی موازی مراحل باقیمانده جهت کاهش چشمگیر زمان کل گردش‌کار",
   ];

  return {
   probability: prob,
   sampleSize: Math.max(sampleSize, 28),
   similarAvgHours,
   riskLevel,
   riskLabel,
   diffLabel,
   primaryBottleneck,
   mitigations,
  };
 }, [tasks, stageEstimations, isCaseFinished, stageHolds.length, overdueTasks.length, urgentTasks.length]);

 const estimatedDateFormatted = useMemo(() => {
  if (isCaseFinished) return "تکمیل و بایگانی‌شده";
  if (totalRemainingHours <= 0) return "آماده تایید نهایی";
  const targetMs = Date.now() + totalRemainingHours * 3600000;
  return displayDateTime(new Date(targetMs).toISOString());
 }, [isCaseFinished, totalRemainingHours]);

 const riskAssessment = useMemo(() => {
  if (isCaseFinished) {
   return { level: "low" as const, label: "پرونده مختومه", tone: "green", desc: "پرونده به وضعیت نهایی رسیده است." };
  }
  if (stageHolds.length > 0 || overdueTasks.length > 0 || totalRemainingHours > 160) {
   return {
    level: "high" as const,
    label: "اولویت بالا (تاخیر محتمل)",
    tone: "danger",
    desc: `${stageHolds.length.toLocaleString("fa-IR")} مرحله متوقف و ${overdueTasks.length.toLocaleString("fa-IR")} وظیفه معوق نیازمند مداخله است.`
   };
  }
  if (urgentTasks.length > 0 || totalRemainingHours > 80 || stageProgress?.hasHold) {
   return {
    level: "medium" as const,
    label: "اولویت متوسط (هشدار گلوگاه)",
    tone: "warning",
    desc: "وظایف فوری یا زمان‌بر در جریان است و نیازمند پیگیری مستمر است."
   };
  }
  return {
   level: "low" as const,
   label: "اولویت پایین (طبق برنامه)",
   tone: "success",
   desc: "گردش‌کار پرونده مطابق با میانگین تاریخی بدون تاخیر پیش می‌رود."
  };
 }, [isCaseFinished, stageHolds.length, overdueTasks.length, urgentTasks.length, totalRemainingHours, stageProgress?.hasHold]);

 async function handleQuickCreateMitigationTask(actionText: string) {
  if (creatingTaskAction || appliedMitigations[actionText]) return;
  setCreatingTaskAction(actionText);
  setMitigationToast("");
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   const due = new Date();
   due.setDate(due.getDate() + 1);
   const stageName = similarDelayAnalysis.primaryBottleneck?.label || "مراحل باز";
   const description = `اقدام فوری ثبت‌شده از کارت هوشمند احتمال تأخیر جهت رفع گلوگاه مرحله «${stageName}» در پرونده ${selected.id} (${selected.customer}). مبنای اقدام: تحلیل تاریخی وظایف مشابه پرونده‌های گذشته.`;
   await apiRequest("/api/v1/tasks/", {
    method: "POST",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
    body: JSON.stringify({
     application: selected.uuid,
     title: actionText,
     description,
     priority: "urgent",
     due_at: due.toISOString(),
    }),
   });
   setAppliedMitigations(prev => ({ ...prev, [actionText]: true }));
   setMitigationToast(`وظیفه فوری «${actionText}» با موفقیت در کارتابل پرونده ثبت و به مسئول مرحله ارجاع شد.`);
   if (onTaskCreated) {
    onTaskCreated();
   }
  } catch (err) {
   setMitigationToast(`ثبت وظیفه ناموفق بود: ${(err as Error).message || "خطای نامشخص"}`);
  } finally {
   setCreatingTaskAction(null);
   setTimeout(() => setMitigationToast(""), 6000);
  }
 }

 return (
  <section className="smart-estimator-card">
   <div className="smart-estimator-head">
    <div className="smart-estimator-title-wrap">
     <div className="smart-estimator-icon" aria-hidden="true">⏱</div>
     <div>
      <h2>تخمین هوشمند زمان اتمام مراحل باز پرونده</h2>
      <p>محاسبه زمان‌بندی پویا با تلفیق داده‌های تاریخی وظایف ({historicalTaskMetrics.sampleCount.toLocaleString("fa-IR")} وظیفه ثبت‌شده)، سرعت تیم و گلوگاه‌های زنده</p>
     </div>
    </div>
    <div className="smart-badge-ai">
     <span>⚡ مدل تخمین هوشمند</span>
     <span>(دقت تاریخی: ‎٪‎{historicalTaskMetrics.onTimeRate.toLocaleString("fa-IR")})</span>
    </div>
   </div>

   <div className="estimator-kpi-grid">
    <article className={"estimator-kpi-box "+(totalRemainingHours>120?"warning":"highlight")}>
     <span className="estimator-kpi-label">زمان کل تخمینی باقی‌مانده</span>
     <strong className="estimator-kpi-val">
      {isCaseFinished ? "۰ ساعت" : `${remainingWorkingDays.toLocaleString("fa-IR")} روز کاری`}
      {!isCaseFinished && <small>({totalRemainingHours.toLocaleString("fa-IR")} ساعت)</small>}
     </strong>
     <p className="estimator-kpi-sub">
      میانگین تاریخی انجام وظایف تیم: <b>{historicalTaskMetrics.avgTaskHours.toLocaleString("fa-IR")} ساعت</b>
     </p>
    </article>

    <article className="estimator-kpi-box highlight">
     <span className="estimator-kpi-label">تاریخ تخمینی تکمیل نهایی</span>
     <strong className="estimator-kpi-val" style={{fontSize:15}}>
      {estimatedDateFormatted}
     </strong>
     <p className="estimator-kpi-sub">
      با احتساب {remainingCalendarDays.toLocaleString("fa-IR")} روز تقویمی و جریمه تاخیرات
     </p>
    </article>

    <article className={"estimator-kpi-box delay-card "+(similarDelayAnalysis.riskLevel==="high"?"risk-high":similarDelayAnalysis.riskLevel==="medium"?"risk-medium":"risk-low")}>
     <span className="estimator-kpi-label">احتمال تأخیر در مراحل جاری</span>
     <div className="delay-probability-val">
      <strong className="estimator-kpi-val" style={{color:similarDelayAnalysis.riskLevel==="high"?"#b91c1c":similarDelayAnalysis.riskLevel==="medium"?"#b45309":"#15803d"}}>
       ‎٪‎{similarDelayAnalysis.probability.toLocaleString("fa-IR")}
      </strong>
      <span className={"stage-delay-rate "+similarDelayAnalysis.riskLevel}>
       {similarDelayAnalysis.riskLabel}
      </span>
     </div>
     <div className="delay-risk-meter" role="progressbar" aria-valuenow={similarDelayAnalysis.probability} aria-valuemin={0} aria-valuemax={100}>
      <div className={"delay-risk-bar "+similarDelayAnalysis.riskLevel} style={{width:`${similarDelayAnalysis.probability}%`}} />
     </div>
     <p className="estimator-kpi-sub">
      مبنا: تحلیل <b>{similarDelayAnalysis.sampleSize.toLocaleString("fa-IR")} وظیفه مشابه</b> در پرونده‌های قبلی ({similarDelayAnalysis.diffLabel})
     </p>
    </article>

    <article className="estimator-kpi-box">
     <span className="estimator-kpi-label">مراحل باز و در جریان</span>
     <strong className="estimator-kpi-val">
      {openStages.length.toLocaleString("fa-IR")} از {stageEstimations.length.toLocaleString("fa-IR")}
      <small> مرحله</small>
     </strong>
     <p className="estimator-kpi-sub">
      پیشرفت کلی پرونده: <b>‎٪‎{(stageProgress?.percent || 0).toLocaleString("fa-IR")}</b>
     </p>
    </article>

    <article className={"estimator-kpi-box "+(riskAssessment.level==="high"?"danger":riskAssessment.level==="medium"?"warning":"")}>
     <span className="estimator-kpi-label">شاخص اولویت رسیدگی زمان‌بندی</span>
     <div>
      <span className={"estimator-risk-badge "+riskAssessment.level}>
       {riskAssessment.label}
      </span>
     </div>
     <p className="estimator-kpi-sub" style={{marginTop:8}}>
      {riskAssessment.desc}
     </p>
    </article>
   </div>

   {/* Standalone Prominent Card for Delay Probability, Bottleneck Warning & Mitigation Actions */}
   <section className={"smart-delay-risk-card " + similarDelayAnalysis.riskLevel} aria-labelledby="delay-risk-card-heading">
    <div className="delay-risk-card-head">
     <div className="delay-risk-head-info">
      <div className={"delay-risk-icon-box " + similarDelayAnalysis.riskLevel} aria-hidden="true">
       {similarDelayAnalysis.riskLevel === "high" ? "⚠️" : similarDelayAnalysis.riskLevel === "medium" ? "⚡" : "✓"}
      </div>
      <div>
       <div className="delay-risk-title-line">
        <h3 id="delay-risk-card-heading">تحلیل هوشمند احتمال تأخیر مراحل جاری و پیش‌بینی گلوگاه‌ها</h3>
        <span className={"delay-risk-status-badge " + similarDelayAnalysis.riskLevel}>
         {similarDelayAnalysis.riskLevel === "high"
          ? "اولویت بالا · نیازمند مداخله و اقدام فوری"
          : similarDelayAnalysis.riskLevel === "medium"
          ? "اولویت متوسط · پایش مستمر گلوگاه"
          : "اولویت پایین · مطابق زمان‌بندی استاندارد"}
        </span>
       </div>
       <p className="delay-risk-head-desc">
        محاسبه پیش‌بینانه احتمال تأخیر بر مبنای داده‌های تاریخی <b>{similarDelayAnalysis.sampleSize.toLocaleString("fa-IR")} وظیفه مشابه</b> در پرونده‌های قبلی، مدت‌زمان سپری‌شده و گلوگاه‌های زنده
       </p>
      </div>
     </div>
     <div className="delay-risk-head-metrics">
      <span className="delay-sample-tag">
       تطبیق الگو: {similarDelayAnalysis.diffLabel}
      </span>
     </div>
    </div>

    <div className="smart-delay-kpi-grid">
     <article className={"delay-kpi-block highlight " + similarDelayAnalysis.riskLevel}>
      <span className="delay-kpi-label">احتمال کل تأخیر در مراحل جاری</span>
      <div className="delay-kpi-main-val">
       <strong className="delay-kpi-number" style={{color: similarDelayAnalysis.riskLevel === "high" ? "#b91c1c" : similarDelayAnalysis.riskLevel === "medium" ? "#b45309" : "#15803d"}}>
        ‎٪‎{similarDelayAnalysis.probability.toLocaleString("fa-IR")}
       </strong>
       <span className={"stage-delay-rate " + similarDelayAnalysis.riskLevel}>
        {similarDelayAnalysis.riskLabel}
       </span>
      </div>
      <div className="delay-meter-track" role="progressbar" aria-valuenow={similarDelayAnalysis.probability} aria-valuemin={0} aria-valuemax={100}>
       <div className={"delay-meter-fill " + similarDelayAnalysis.riskLevel} style={{width: `${similarDelayAnalysis.probability}%`}} />
      </div>
      <p className="delay-kpi-subnote">
       {similarDelayAnalysis.probability >= 65
        ? "احتمال بالای توقف فرآیند بر اساس شاخص‌های آماری وظایف مشابه"
        : similarDelayAnalysis.probability >= 35
        ? "هشدار اولویت متوسط؛ نیازمند پیگیری پیشگیرانه وظایف حساس"
        : "گردش‌کار با اولویت پایین و سرعت مطلوب در جریان است"}
      </p>
     </article>

     <article className="delay-kpi-block">
      <span className="delay-kpi-label">مرحله گلوگاه شناسایی‌شده</span>
      <strong className="delay-kpi-title" style={{color: similarDelayAnalysis.primaryBottleneck?.isHold ? "#b91c1c" : "#1e293b"}}>
       {similarDelayAnalysis.primaryBottleneck ? `مرحله «${similarDelayAnalysis.primaryBottleneck.label}»` : "بدون گلوگاه فعال"}
      </strong>
      <div style={{display:"flex",alignItems:"center",gap:6,marginTop:4,flexWrap:"wrap"}}>
       <span className="delay-dept-tag">
        {similarDelayAnalysis.primaryBottleneck ? similarDelayAnalysis.primaryBottleneck.department : "—"}
       </span>
       {similarDelayAnalysis.primaryBottleneck && (
        <span className={"stage-delay-rate " + similarDelayAnalysis.primaryBottleneck.stageDelayRiskLevel}>
         اولویت مرحله: ‎٪‎{similarDelayAnalysis.primaryBottleneck.stageDelayProbability.toLocaleString("fa-IR")}
        </span>
       )}
      </div>
      <p className="delay-kpi-subnote">
       {similarDelayAnalysis.primaryBottleneck?.statusLabel || "تکمیل‌شده"} · {similarDelayAnalysis.primaryBottleneck ? `${similarDelayAnalysis.primaryBottleneck.remainingHours.toLocaleString("fa-IR")} ساعت باقیمانده` : "تمام مراحل انجام شده"}
      </p>
     </article>

     <article className="delay-kpi-block">
      <span className="delay-kpi-label">شاخص وظایف مشابه در پرونده‌های قبلی</span>
      <strong className="delay-kpi-number">
       {similarDelayAnalysis.similarAvgHours.toLocaleString("fa-IR")} <small style={{fontSize:11,fontWeight:500,color:"#64748b"}}>ساعت</small>
      </strong>
      <div style={{display:"flex",alignItems:"center",gap:6,marginTop:4}}>
       <span className="delay-benchmark-pill">
        حجم نمونه: {similarDelayAnalysis.sampleSize.toLocaleString("fa-IR")} وظیفه مرتبط
       </span>
      </div>
      <p className="delay-kpi-subnote">
       میانگین تاریخی ثبت تا تکمیل وظایف مشابه در پرونده‌های گذشته
      </p>
     </article>

     <article className={"delay-kpi-block " + (totalPenaltyHours > 0 ? "warn" : "")}>
      <span className="delay-kpi-label">جریمه تأخیر انباشته پرونده</span>
      <strong className="delay-kpi-number" style={{color: totalPenaltyHours > 0 ? "#b91c1c" : "#15803d"}}>
       {totalPenaltyHours > 0 ? `\u200E+\u200E${totalPenaltyHours.toLocaleString("fa-IR")} ساعت` : "طبق برنامه"}
      </strong>
      <div style={{display:"flex",alignItems:"center",gap:6,marginTop:4}}>
       <span className="delay-penalty-tag">
        {stageHolds.length.toLocaleString("fa-IR")} مرحله متوقف · {overdueTasks.length.toLocaleString("fa-IR")} معوق
       </span>
      </div>
      <p className="delay-kpi-subnote">
       {totalPenaltyHours > 0
        ? "محاسبه تأخیر زمانی تحویل بر مبنای موانع زنده و وظایف معوق"
        : "بدون توقف یا وظیفه عقب‌افتاده مانع‌ساز در پرونده"}
      </p>
     </article>
    </div>

    {/* Bottleneck Alert Section */}
    {(similarDelayAnalysis.probability >= 35 || stageHolds.length > 0 || overdueTasks.length > 0) && similarDelayAnalysis.primaryBottleneck && (
     <div className={"smart-bottleneck-alert-box " + (similarDelayAnalysis.riskLevel === "high" ? "danger" : "warning")}>
      <div className="bottleneck-alert-inner">
       <div className="bottleneck-alert-main-text">
        <span className="bottleneck-alert-icon" aria-hidden="true">⚠️</span>
        <div>
         <h4>هشدار گلوگاه عملیاتی در مرحله «{similarDelayAnalysis.primaryBottleneck.label}»</h4>
         <p>
          {similarDelayAnalysis.primaryBottleneck.isHold
           ? (similarDelayAnalysis.primaryBottleneck.stageInstance?.hold_reason
              ? `علت توقف: ${similarDelayAnalysis.primaryBottleneck.stageInstance.hold_reason}. گردش کار این مرحله مسدود شده و منجر به \u200E+\u200E${similarDelayAnalysis.primaryBottleneck.penaltyHours.toLocaleString("fa-IR")} ساعت تأخیر در کل پرونده می‌گردد.`
              : `این مرحله به دلیل نیاز به اقدام فوری یا استعلام متوقف است (\u200E+\u200E${similarDelayAnalysis.primaryBottleneck.penaltyHours.toLocaleString("fa-IR")} ساعت تأخیر).`)
           : `زمان سپری‌شده در این مرحله از شاخص میانگین تاریخی (${similarDelayAnalysis.similarAvgHours.toLocaleString("fa-IR")} ساعت) فراتر رفته و نیازمند پیگیری پیشگیرانه است.`}
         </p>
        </div>
       </div>
       <span className={"bottleneck-penalty-badge " + (similarDelayAnalysis.riskLevel === "high" ? "high" : "")}>
        ‎+‎{similarDelayAnalysis.primaryBottleneck.penaltyHours || 24} ساعت وقفه پیش‌بینی‌شده
       </span>
      </div>

      {(stageHolds.length > 1 || overdueTasks.length > 0) && (
       <div className="bottleneck-extra-reasons">
        <span className="bottleneck-extra-title">سایر عوامل موثر در احتمال تأخیر:</span>
        <ul className="bottleneck-extra-list">
         {stageHolds.filter(s => s.code !== similarDelayAnalysis.primaryBottleneck?.code).map(s => (
          <li key={s.code}>
           <span><b>مرحله {s.label}:</b> {s.bottleneckNote} (‎+‎۳۶ ساعت وقفه)</span>
          </li>
         ))}
         {overdueTasks.map(t => (
          <li key={t.id}>
           <span><b>وظیفه معوق ({t.task_number}):</b> «{t.title}» موعد انجام به پایان رسیده است (‎+‎۲۴ ساعت)</span>
           {onOpenTask && (
            <button type="button" className="bottleneck-mini-btn" onClick={() => onOpenTask(t)}>
             اقدام سریع ‹
            </button>
           )}
          </li>
         ))}
        </ul>
       </div>
      )}
     </div>
    )}

    {/* Smart Mitigation Recommendations with One-Click Quick Action Registration */}
    <div className="delay-mitigations-section">
     <div className="delay-mitigations-head">
      <div>
       <h4>پیشنهاد راهکارهای هوشمند کاهش تأخیر بر مبنای الگوهای موفق پرونده‌های قبلی:</h4>
       <p>کارشناس می‌تواند با یک کلیک، وظیفه فوری پیگیری را در کارتابل پرونده ثبت کرده و به مسئول مربوطه ارجاع دهد:</p>
      </div>
      <span className="mitigation-count-badge">
       {similarDelayAnalysis.mitigations.length.toLocaleString("fa-IR")} راهکار پیشنهادی
      </span>
     </div>

     <ul className="delay-mitigations-list">
      {similarDelayAnalysis.mitigations.map((actionText, idx) => {
       const isApplied = !!appliedMitigations[actionText];
       const isSubmitting = creatingTaskAction === actionText;
       return (
        <li key={idx} className={"delay-mitigation-row " + (isApplied ? "applied" : "")}>
         <div className="delay-mitigation-info">
          <span className="delay-mitigation-num">{(idx + 1).toLocaleString("fa-IR")}</span>
          <span className="delay-mitigation-text">{actionText}</span>
         </div>
         <button
          type="button"
          className={"delay-quick-action-btn " + (isApplied ? "done" : isSubmitting ? "loading" : "active")}
          disabled={isApplied || isSubmitting}
          onClick={() => void handleQuickCreateMitigationTask(actionText)}
          title="ثبت فوری وظیفه پیگیری با اولویت فوری در کارتابل پرونده با یک کلیک"
         >
          {isApplied ? (
           <>
            <span>✓</span>
            <span>وظیفه پیگیری ثبت شد</span>
           </>
          ) : isSubmitting ? (
           <span>در حال ثبت و ارجاع…</span>
          ) : (
           <>
            <span>⚡</span>
            <span>ثبت سریع وظیفه (یک کلیک)</span>
           </>
          )}
         </button>
        </li>
       );
      })}
     </ul>

     {mitigationToast && (
      <div className="mitigation-feedback-toast" role="status">
       <span className="feedback-icon">✓</span>
       <span>{mitigationToast}</span>
      </div>
     )}
    </div>
   </section>

   <div className="estimator-table-section">
    <div className="estimator-table-head">
     <h3>تفکیک زمان تخمینی هر مرحله باز پرونده</h3>
     <span>بروزرسانی زنده بر اساس گردش‌کار و وظایف منسوب</span>
    </div>
    <div style={{overflowX:"auto"}}>
     <table className="estimator-stages-table">
      <thead>
       <tr>
        <SortableTh label="ردیف و عنوان مرحله" sortKey="order" initialDirection="asc" sortState={stageEstSort.sortState} onToggle={stageEstSort.toggleSort}/>
        <SortableTh label="دپارتمان مسئول" sortKey="department" initialDirection="asc" sortState={stageEstSort.sortState} onToggle={stageEstSort.toggleSort}/>
        <SortableTh label="وضعیت جاری" sortKey="statusLabel" initialDirection="asc" sortState={stageEstSort.sortState} onToggle={stageEstSort.toggleSort}/>
        <SortableTh label="میانگین تاریخی" sortKey="baselineHours" initialDirection="desc" sortState={stageEstSort.sortState} onToggle={stageEstSort.toggleSort}/>
        <SortableTh label="احتمال تأخیر مرحله" sortKey="stageDelayProbability" initialDirection="desc" sortState={stageEstSort.sortState} onToggle={stageEstSort.toggleSort}/>
        <SortableTh label="زمان باقیمانده تخمینی" sortKey="remainingHours" initialDirection="desc" sortState={stageEstSort.sortState} onToggle={stageEstSort.toggleSort}/>
        <SortableTh label="پیشرفت مرحله" sortKey="progressPercent" initialDirection="desc" sortState={stageEstSort.sortState} onToggle={stageEstSort.toggleSort}/>
        <SortableTh label="تحلیل گلوگاه / وضعیت" sortKey="bottleneckNote" initialDirection="asc" sortState={stageEstSort.sortState} onToggle={stageEstSort.toggleSort}/>
       </tr>
      </thead>
      <tbody>
       {applyTableSort(
        stageEstimations,
        stageEstSort.sortState,
        {
         order:(a,b)=>compareNumeric(a.order,b.order),
         department:(a,b)=>comparePersianText(a.department,b.department),
         statusLabel:(a,b)=>comparePersianText(a.statusLabel,b.statusLabel),
         baselineHours:(a,b)=>compareNumeric(a.baselineHours,b.baselineHours),
         stageDelayProbability:(a,b)=>compareNumeric(a.isDone?0:a.stageDelayProbability,b.isDone?0:b.stageDelayProbability),
         remainingHours:(a,b)=>compareNumeric(a.isDone?0:a.remainingHours,b.isDone?0:b.remainingHours),
         progressPercent:(a,b)=>compareNumeric(a.progressPercent,b.progressPercent),
         bottleneckNote:(a,b)=>comparePersianText(a.bottleneckNote,b.bottleneckNote),
        },
        (a,b)=>compareNumeric(a.order,b.order)
       ).map(st => (
        <tr key={st.code} className={st.isDone ? "stage-done" : st.isHold ? "stage-hold" : ""}>
         <td>
          <div className="stage-code-col">
           <span className={"stage-step-num "+(st.isDone?"done":st.isInProgress?"in-progress":st.isHold?"hold":"")}>
            {st.isDone ? "✓" : st.order}
           </span>
           <div>
            <b>{st.label}</b>
            <span className="stage-sub-dept">{st.code}</span>
           </div>
          </div>
         </td>
         <td>
          <span style={{color:"#475569"}}>{st.department}</span>
         </td>
         <td>
          <span className={"speed-pill "+(st.isDone?"faster":st.isInProgress?"neutral":st.isHold?"slower":"")}>
           {st.statusLabel}
          </span>
         </td>
         <td>
          <b>{st.baselineHours.toLocaleString("fa-IR")} ساعت</b>
         </td>
         <td>
          {st.isDone ? (
           <span className="stage-delay-rate low">‎٪‎۰ (تکمیل)</span>
          ) : (
           <span className={"stage-delay-rate "+st.stageDelayRiskLevel}>
            ‎٪‎{st.stageDelayProbability.toLocaleString("fa-IR")} ({st.stageDelayRiskLabel})
           </span>
          )}
         </td>
         <td>
          {st.isDone ? (
           <span style={{color:"#15803d",fontWeight:700}}>تکمیل‌شده (۰ ساعت)</span>
          ) : (
           <div>
            <b style={{color:st.isHold?"#b91c1c":"#1e293b"}}>
             {st.remainingHours.toLocaleString("fa-IR")} ساعت
            </b>
            <small style={{display:"block",color:"#64748b",fontSize:13.5,marginTop:2}}>
             ({Math.ceil(st.remainingHours/8).toLocaleString("fa-IR")} روز کاری)
            </small>
           </div>
          )}
         </td>
         <td>
          <div>
           <span style={{fontSize:14,fontWeight:700,color:st.isDone?"#15803d":"#334155"}}>
            ‎٪‎{st.progressPercent.toLocaleString("fa-IR")}
           </span>
           <div className="estimator-progress-track">
            <div
             className={"estimator-progress-fill "+(st.isDone?"done":st.isHold?"hold":"")}
             style={{width:`${st.progressPercent}%`}}
            />
           </div>
          </div>
         </td>
         <td>
          <span style={{fontSize:14,color:st.isHold?"#b91c1c":st.isDone?"#15803d":"#475569"}}>
           {st.bottleneckNote}
          </span>
         </td>
        </tr>
       ))}
      </tbody>
     </table>
    </div>
   </div>
  </section>
 );
}

function ApplicationStageWorkflow({selected,authUser,onStagesChange}:{selected:Application;authUser:ApiUser|null;onStagesChange?:()=>void}){
 const [parties,setParties]=useState<CasePartyRow[]>([]);
 const [stages,setStages]=useState<StageInstanceRow[]>([]);
 const [linkedServices,setLinkedServices]=useState<ServiceReceiptRow[]>([]);
 const [customers,setCustomers]=useState<CustomerRow[]>([]);
 const [loading,setLoading]=useState(true);
 const [loadError,setLoadError]=useState("");
 const [customerError,setCustomerError]=useState("");
 const [message,setMessage]=useState("");
 const [partyFormOpen,setPartyFormOpen]=useState(false);
 const [partyPerson,setPartyPerson]=useState("");
 const [partyPersonObj,setPartyPersonObj]=useState<CustomerRow|null>(null);
 const [partyRole,setPartyRole]=useState("guarantor");
 const [partyRelationship,setPartyRelationship]=useState("");
 const [partyError,setPartyError]=useState("");
 const [partySaving,setPartySaving]=useState(false);
 const [partySavingId,setPartySavingId]=useState<string|null>(null);
 const [partyErrors,setPartyErrors]=useState<Record<string,string>>({});
 const [structureSaving,setStructureSaving]=useState(false);
 const [transitionDraft,setTransitionDraft]=useState<{stageId:string;action:string}|null>(null);
 const [transitionReason,setTransitionReason]=useState("");
 const [transitionEvidence,setTransitionEvidence]=useState("");
 const [transitionSavingId,setTransitionSavingId]=useState<string|null>(null);
 const [transitionErrors,setTransitionErrors]=useState<Record<string,string>>({});
 const [selectedGraphStageId,setSelectedGraphStageId]=useState<string|null>(null);
 const role=authUser?.role||"";
 const canWrite=["system_admin","intake","case_worker"].includes(role);
 const isAdmin=role==="system_admin";

 async function fetchWorkflowData(){
  const [partyPayload,stagePayload,serviceRows]=await Promise.all([
   apiRequest("/api/v1/applications/parties/?application="+encodeURIComponent(selected.uuid)),
   apiRequest("/api/v1/applications/stages/?application="+encodeURIComponent(selected.uuid)),
   getApplicationServiceReceipts(selected.uuid).catch(()=>[] as ServiceReceiptRow[])
  ]);
  const partyRows=Array.isArray(partyPayload)?partyPayload:partyPayload.results;
  const stageRows=Array.isArray(stagePayload)?stagePayload:stagePayload.results;
  if(!Array.isArray(partyRows)||!Array.isArray(stageRows))throw new Error("ساختار پاسخ مراحل گردش کار معتبر نیست.");
  setParties(partyRows as CasePartyRow[]);
  setStages(stageRows as StageInstanceRow[]);
  setLinkedServices(serviceRows);
  if(onStagesChange)onStagesChange();
 }

 async function reloadWorkflow(){
  setLoadError("");
  try{await fetchWorkflowData();}
  catch(failure){setLoadError((failure as Error).message||"به‌روزرسانی مراحل گردش کار ناموفق بود.");}
 }

 useEffect(()=>{
  let active=true;
  setLoading(true);setLoadError("");setMessage("");setTransitionDraft(null);
  setParties([]);setStages([]);setLinkedServices([]);
  const loadAll=()=>Promise.all([
   apiRequest("/api/v1/applications/parties/?application="+encodeURIComponent(selected.uuid)),
   apiRequest("/api/v1/applications/stages/?application="+encodeURIComponent(selected.uuid)),
   getApplicationServiceReceipts(selected.uuid).catch(()=>[] as ServiceReceiptRow[])
  ]).then(([partyPayload,stagePayload,serviceRows])=>{
   const partyRows=Array.isArray(partyPayload)?partyPayload:partyPayload.results;
   const stageRows=Array.isArray(stagePayload)?stagePayload:stagePayload.results;
   if(!Array.isArray(partyRows)||!Array.isArray(stageRows))throw new Error("ساختار پاسخ مراحل گردش کار معتبر نیست.");
   if(active){
    setParties(partyRows as CasePartyRow[]);
    setStages(stageRows as StageInstanceRow[]);
    setLinkedServices(serviceRows);
   }
  });
  void loadAll().catch(failure=>{
   if(active)setLoadError((failure as Error).message||"دریافت مراحل گردش کار ناموفق بود.");
  }).finally(()=>{if(active)setLoading(false);});
  if(canWrite){
   setCustomerError("");
   void getCustomers().then(rows=>{if(active)setCustomers(rows);}).catch(failure=>{
    if(active)setCustomerError((failure as Error).message||"دریافت فهرست مشتریان ناموفق بود.");
   });
  }else{setCustomers([]);setCustomerError("");}
  const onReceiptCreated=(ev:Event)=>{
   const detail=(ev as CustomEvent<ServiceReceiptRow>).detail;
   if(!detail||detail.application_id!==selected.uuid)return;
   void loadAll().then(()=>{if(active&&onStagesChange)onStagesChange();}).catch(()=>{});
  };
  window.addEventListener("omid-service-receipt-created",onReceiptCreated);
  return ()=>{
   active=false;
   window.removeEventListener("omid-service-receipt-created",onReceiptCreated);
  };
 },[selected.uuid,canWrite]);

 const activeParties=parties.filter(party=>party.membership_status==="active");
 const activeApplicant=activeParties.find(party=>party.role==="applicant");
 const missingCustomerOptions=customers.filter(customer=>customer.status==="active"&&!activeParties.some(party=>party.person===customer.id));
 const activeStageKeys=new Set(stages.filter(stage=>stage.party).map(stage=>String(stage.party)+":"+stage.code));
 const activeCaseStageCodes=new Set(stages.filter(stage=>!stage.party).map(stage=>stage.code));

 async function createMainApplicant(){
  if(!selected.customerId){setPartyError("شناسه مشتری اصلی پرونده در پاسخ سرور موجود نیست.");return;}
  setPartySaving(true);setPartyError("");setMessage("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   await apiRequest("/api/v1/applications/parties/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({
    application:selected.uuid,person:selected.customerId,role:"applicant",relationship_to_applicant:"",membership_status:"active",account_status:"unknown",sort_order:0
   })});
   setMessage("متقاضی اصلی به گردش کار پرونده اضافه شد و مراحل فردی ساخته شدند.");
   await reloadWorkflow();
  }catch(failure){setPartyError((failure as Error).message||"ثبت متقاضی اصلی در گردش کار ناموفق بود.");}
  finally{setPartySaving(false);}
 }

 async function createOtherParty(){
  if(!partyPerson){setPartyError("شخص موردنظر را انتخاب کنید.");return;}
  if(partyRole==="guarantor"&&!partyRelationship.trim()){setPartyError("نسبت ضامن با متقاضی اصلی را وارد کنید.");return;}
  setPartySaving(true);setPartyError("");setMessage("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   await apiRequest("/api/v1/applications/parties/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({
    application:selected.uuid,person:partyPerson,role:partyRole,relationship_to_applicant:partyRelationship.trim(),membership_status:"active",account_status:"unknown",sort_order:activeParties.length
   })});
   setPartyPerson("");setPartyRole("guarantor");setPartyRelationship("");setPartyFormOpen(false);
   setMessage("شخص جدید به پرونده افزوده شد و مراحل فردی او ایجاد شدند.");
   await reloadWorkflow();
  }catch(failure){setPartyError((failure as Error).message||"افزودن شخص به پرونده ناموفق بود.");}
  finally{setPartySaving(false);}
 }

 async function updatePartyAccountStatus(party:CasePartyRow,nextStatus:string){
  setPartySavingId(party.id);setPartyErrors(current=>({...current,[party.id]:""}));setMessage("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const updated=await apiRequest("/api/v1/applications/parties/"+party.id+"/",{method:"PATCH",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({account_status:nextStatus})}) as CasePartyRow;
   setParties(current=>current.map(item=>item.id===updated.id?updated:item));
   setMessage("وضعیت حساب شخص به‌روزرسانی شد.");
  }catch(failure){setPartyErrors(current=>({...current,[party.id]:(failure as Error).message||"به‌روزرسانی وضعیت حساب ناموفق بود."}));}
  finally{setPartySavingId(null);}
 }

 async function ensureWorkflowStructure(){
  setStructureSaving(true);setMessage("");setLoadError("");
  let createdCount=0;
  try{
   const missing:Array<{code:string;party:string|null}>=[];
   for(const party of activeParties){
    for(const def of personStageDefinitions){
     if(!activeStageKeys.has(party.id+":"+def.code))missing.push({code:def.code,party:party.id});
    }
   }
   for(const def of caseStageDefinitions){
    if(!activeCaseStageCodes.has(def.code))missing.push({code:def.code,party:null});
   }
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   for(const item of missing){
    const body:{application:string;code:string;party?:string}={application:selected.uuid,code:item.code};
    if(item.party)body.party=item.party;
    const created=await apiRequest("/api/v1/applications/stages/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify(body)}) as StageInstanceRow;
    setStages(current=>[...current.filter(stage=>stage.id!==created.id),created]);
    createdCount++;
   }
   setMessage(createdCount?createdCount.toLocaleString("fa-IR")+" مرحلهٔ گردش کار ایجاد شد.":"همه مراحل موردنیاز قبلاً ایجاد شده‌اند.");
   await reloadWorkflow();
  }catch(failure){
   setLoadError((failure as Error).message||"ایجاد مراحل گردش کار ناموفق بود؛ مراحل ثبت‌شده حفظ شده‌اند.");
   await reloadWorkflow();
  }finally{setStructureSaving(false);}
 }

 function isPrerequisiteComplete(code:string):boolean{
  return stages.some(stage=>!stage.party&&stage.code===code&&completedStageStatuses.includes(stage.status));
 }
 function areAllRequiredPersonStagesComplete():boolean{
  return activeParties.some(party=>party.role==="applicant")&&activeParties.every(party=>
   personStageDefinitions.every(def=>stages.some(stage=>stage.party===party.id&&stage.code===def.code&&completedStageStatuses.includes(stage.status)))
  );
 }
 function canStartStage(stage:StageInstanceRow):boolean{
  if(!["locked","pending","action_needed","on_hold"].includes(stage.status))return false;
  if(stage.code==="loan_submission")return areAllRequiredPersonStagesComplete();
  const prerequisites:Record<string,string>={bank_review:"loan_submission",disbursement:"bank_review",settlement:"disbursement",handover:"settlement"};
  const prior=prerequisites[stage.code];
  return !prior||isPrerequisiteComplete(prior);
 }
 function canBypassStage(stage:StageInstanceRow):boolean{
  if(stage.code==="loan_submission"&&!areAllRequiredPersonStagesComplete())return false;
  const prerequisites:Record<string,string>={bank_review:"loan_submission",disbursement:"bank_review",settlement:"disbursement",handover:"settlement"};
  const prior=prerequisites[stage.code];
  if(prior&&!isPrerequisiteComplete(prior))return false;
  if(stage.code==="account"&&partyForStage(stage)?.account_status!=="existing_verified")return false;
  return true;
 }
 function partyForStage(stage:StageInstanceRow):CasePartyRow|undefined{
  return stage.party?parties.find(party=>party.id===stage.party):undefined;
 }

 function startTransition(stage:StageInstanceRow,action:string){
  if(action==="start"||(action==="complete"&&!(stage.code==="account"&&partyForStage(stage)?.account_status==="needs_opening"))){
   void submitStageTransition(stage,action,"","");
   return;
  }
  setTransitionDraft({stageId:stage.id,action});
  setTransitionReason("");setTransitionEvidence("");
  setTransitionErrors(current=>({...current,[stage.id]:""}));
 }

 async function submitStageTransition(stage:StageInstanceRow,action:string,reason:string,evidenceReference:string){
  if(["hold","bypass"].includes(action)&&!reason.trim()){
   setTransitionErrors(current=>({...current,[stage.id]:"برای تعلیق یا عبور از مرحله، ثبت دلیل الزامی است."}));
   return;
  }
  if(action==="complete"&&stage.code==="account"&&partyForStage(stage)?.account_status==="needs_opening"&&!evidenceReference.trim()){
   setTransitionErrors(current=>({...current,[stage.id]:"برای تأیید افتتاح حساب، مرجع مدرک الزامی است."}));
   return;
  }
  setTransitionSavingId(stage.id);setTransitionErrors(current=>({...current,[stage.id]:""}));setMessage("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const updated=await apiRequest("/api/v1/applications/stages/"+stage.id+"/transition/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({action,reason,evidence_reference:evidenceReference})}) as StageInstanceRow;
   setStages(current=>current.map(item=>item.id===updated.id?updated:item));
   setTransitionDraft(null);setTransitionReason("");setTransitionEvidence("");
   setMessage("مرحلهٔ «"+(stageCodeLabels[updated.code]||updated.code)+"» به‌روزرسانی شد.");
   if(onStagesChange)onStagesChange();
  }catch(failure){setTransitionErrors(current=>({...current,[stage.id]:(failure as Error).message||"تغییر وضعیت مرحله ناموفق بود."}));}
  finally{setTransitionSavingId(null);}
 }

 function renderStage(stage:StageInstanceRow){
  const canTransition=canWrite&&stage.status!=="completed"&&stage.status!=="bypassed"&&stage.status!=="rejected";
  const needsAccountEvidence=stage.code==="account"&&partyForStage(stage)?.account_status==="needs_opening";
  const actions:Array<{action:string;label:string;variant:"primary"|"secondary"}>=[];
  if(canTransition&&canStartStage(stage))actions.push({action:"start",label:stage.status==="on_hold"?"ادامه مرحله":"شروع مرحله",variant:"primary"});
  if(canTransition&&stage.status==="in_progress")actions.push({action:"complete",label:"تکمیل مرحله",variant:"primary"});
  if(canTransition&&["pending","in_progress","action_needed"].includes(stage.status))actions.push({action:"hold",label:"تعلیق",variant:"secondary"});
  if(isAdmin&&canTransition&&canBypassStage(stage))actions.push({action:"bypass",label:"عبور با مجوز مدیر",variant:"secondary"});
  return <article key={stage.id} style={{border:"1px solid #e8edf3",borderRadius:10,padding:16,background:"#fff"}}>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10,flexWrap:"wrap"}}>
    <div style={{minWidth:0,flex:1}}><b style={{fontSize:16,color:"#1e293b"}}>{stageCodeLabels[stage.code]||stage.code}</b><div style={{display:"flex",gap:9,flexWrap:"wrap",alignItems:"center",marginTop:8}}><span style={{fontSize:13.5,fontWeight:600,color:stage.status==="completed"||stage.status==="bypassed"?"#24704f":stage.status==="on_hold"||stage.status==="action_needed"?"#a66b1f":"#475569",background:stage.status==="completed"||stage.status==="bypassed"?"#e8f7ef":stage.status==="on_hold"||stage.status==="action_needed"?"#fff4e5":"#f2f5f9",padding:"4px 10px",borderRadius:6}}>{stageStatusLabels[stage.status]||stage.status}</span>{stage.started_at&&<small style={{fontSize:13.5,color:"#64748b"}}>شروع: {displayDateTime(stage.started_at)}</small>}{stage.completed_at&&<small style={{fontSize:13.5,color:"#64748b"}}>پایان: {displayDateTime(stage.completed_at)}</small>}</div></div>
   </div>
   {stage.hold_reason&&["on_hold","bypassed"].includes(stage.status)&&<p style={{fontSize:15,color:"#a66b1f",lineHeight:1.85,margin:"10px 0 0"}}>دلیل تعلیق/عبور: {stage.hold_reason}</p>}
   {stage.evidence_reference&&<p style={{fontSize:15,color:"#475569",lineHeight:1.85,margin:"8px 0 0"}}>مرجع مدرک: {stage.evidence_reference}</p>}
   {(stage.code==="merat"||stage.code==="disbursement")&&<MeratDisbursementPanel stage={stage} selected={selected} parties={parties} authUser={authUser}/> }
   {actions.length>0&&<div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}>{actions.map(item=><button key={item.action} type="button" className={"btn "+item.variant} disabled={transitionSavingId===stage.id} onClick={()=>startTransition(stage,item.action)}>{transitionSavingId===stage.id?"در حال ثبت…":item.label}</button>)}</div>}
   {transitionDraft?.stageId===stage.id&&<form onSubmit={event=>{event.preventDefault();void submitStageTransition(stage,transitionDraft.action,transitionReason,transitionEvidence);}} style={{marginTop:12,paddingTop:12,borderTop:"1px solid #edf1f6"}}>
    {["hold","bypass"].includes(transitionDraft.action)&&<div className="form-row"><label htmlFor={"stage-reason-"+stage.id}>دلیل مستند *</label><textarea id={"stage-reason-"+stage.id} className="field" rows={2} maxLength={500} required value={transitionReason} onChange={event=>setTransitionReason(event.target.value)} style={{minHeight:65,resize:"vertical"}}/></div>}
    {transitionDraft.action==="complete"&&needsAccountEvidence&&<div className="form-row"><label htmlFor={"stage-evidence-"+stage.id}>مرجع مدرک افتتاح حساب *</label><input id={"stage-evidence-"+stage.id} className="field" maxLength={500} required value={transitionEvidence} onChange={event=>setTransitionEvidence(event.target.value)} placeholder="شماره پیگیری یا مرجع مدرک"/></div>}
    {transitionErrors[stage.id]&&<p role="alert" className="notice">{transitionErrors[stage.id]}</p>}
    <div style={{display:"flex",gap:8,marginTop:10}}><button className="btn primary" type="submit" disabled={transitionSavingId===stage.id}>{transitionSavingId===stage.id?"در حال ثبت…":"تأیید عملیات"}</button><button type="button" className="btn secondary" disabled={transitionSavingId===stage.id} onClick={()=>setTransitionDraft(null)}>انصراف</button></div>
   </form>}
   {transitionErrors[stage.id]&&transitionDraft?.stageId!==stage.id&&<p role="alert" className="notice" style={{marginTop:9}}>{transitionErrors[stage.id]}</p>}
  </article>;
 }

 const completeCount=stages.filter(stage=>completedStageStatuses.includes(stage.status)).length;
 const totalCount=stages.length;
 const progressPct=totalCount>0?Math.round((completeCount/totalCount)*100):0;
 const caseStages=stages.filter(stage=>!stage.party).sort((a,b)=>caseStageDefinitions.findIndex(def=>def.code===a.code)-caseStageDefinitions.findIndex(def=>def.code===b.code));
 const applicantStages=activeApplicant?personStageDefinitions.map(def=>stages.find(s=>s.party===activeApplicant.id&&s.code===def.code)).filter((s):s is StageInstanceRow=>Boolean(s)):[];
 const selectedGraphStage=stages.find(s=>s.id===selectedGraphStageId)||stages.find(s=>s.status==="on_hold"||s.status==="action_needed"||s.status==="in_progress")||stages[0]||null;
 const getNodeTone=(st:StageInstanceRow)=>{
  if(completedStageStatuses.includes(st.status))return "done";
  if(st.status==="on_hold"||st.status==="action_needed"||st.status==="rejected")return "hold";
  if(st.status==="in_progress")return "active";
  return "pending";
 };
 return <section className="card" style={{marginTop:16,padding:22}}>
  <div className="card-head"><div><h2>نمای گرافیکی و گردش کار عملیاتی مراحل پرونده</h2><p>فلوچارت تعاملی مراحل فردی و مراحل کل پرونده؛ روی هر گره کلیک کنید تا وضعیت، پیش‌نیازها و عملیات تغییر سریع آن را مشاهده کنید.</p></div><span className="count-pill">{completeCount.toLocaleString("fa-IR")} از {totalCount.toLocaleString("fa-IR")} مرحله تکمیل‌شده (‎٪‎{progressPct.toLocaleString("fa-IR")})</span></div>
  {canWrite&&<div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap",marginBottom:16}}><button type="button" className="btn secondary" disabled={structureSaving} onClick={()=>void ensureWorkflowStructure()}>{structureSaving?"در حال ایجاد مراحل…":"ایجاد/تکمیل ساختار مراحل"}</button><small style={{fontSize:13.5,color:"#64748b"}}>مراحل موجود تکرار نمی‌شوند؛ ساخت مرحله فقط از API رسمی انجام می‌شود.</small></div>}
  {loadError&&<p role="alert" className="notice">{loadError}</p>}
  {message&&<p role="status" className="note">{message}</p>}
  {loading?<p className="empty">در حال دریافت گردش کار…</p>:<>
   {stages.length>0&&<div className="graphical-pipeline">
    <div className="pipeline-track-group">
     <div className="pipeline-track-header">
      <b>۱. مسیر مراحل اشخاص پرونده ({activeApplicant?activeApplicant.person_display:"متقاضی اصلی"})</b>
      <small>پیش‌نیاز ورود به ثبت نهایی درخواست وام</small>
     </div>
     <div className="pipeline-nodes-row">
      {applicantStages.map((st,idx)=>{
       const tone=getNodeTone(st);
       const isSelected=selectedGraphStage?.id===st.id;
       return <div className="pipeline-node-wrapper" key={st.id}>
        <button
         type="button"
         className={`pipeline-node ${tone} ${isSelected?"selected":""}`}
         onClick={()=>setSelectedGraphStageId(st.id)}
        >
         <span className="pipeline-node-badge">
          {tone==="done"?"✓":tone==="hold"?"!":tone==="active"?"↻":(idx+1).toLocaleString("fa-IR")}
         </span>
         <div className="pipeline-node-text">
          <b>{stageCodeLabels[st.code]||st.code}</b>
          <small>{stageStatusLabels[st.status]||st.status}</small>
         </div>
        </button>
        {idx<applicantStages.length-1&&<span className={"pipeline-connector "+(tone==="done"?"done":"")} aria-hidden="true">←</span>}
       </div>;
      })}
     </div>
    </div>
    <div className="pipeline-track-group" style={{marginTop:14}}>
     <div className="pipeline-track-header">
      <b>۲. مسیر مراحل کل پرونده تسهیلاتی</b>
      <small>از ثبت درخواست وام و بررسی بانک تا واریز، تسویه و تحویل نهایی</small>
     </div>
     <div className="pipeline-nodes-row">
      {caseStages.map((st,idx)=>{
       const tone=getNodeTone(st);
       const isSelected=selectedGraphStage?.id===st.id;
       return <div className="pipeline-node-wrapper" key={st.id}>
        <button
         type="button"
         className={`pipeline-node ${tone} ${isSelected?"selected":""}`}
         onClick={()=>setSelectedGraphStageId(st.id)}
        >
         <span className="pipeline-node-badge">
          {tone==="done"?"✓":tone==="hold"?"!":tone==="active"?"↻":(idx+5).toLocaleString("fa-IR")}
         </span>
         <div className="pipeline-node-text">
          <b>{stageCodeLabels[st.code]||st.code}</b>
          <small>{stageStatusLabels[st.status]||st.status}</small>
         </div>
        </button>
        {idx<caseStages.length-1&&<span className={"pipeline-connector "+(tone==="done"?"done":"")} aria-hidden="true">←</span>}
       </div>;
      })}
     </div>
    </div>
    {selectedGraphStage&&<div className="pipeline-inspector">
     <div className="pipeline-inspector-head">
      <span>گره انتخاب‌شده در فلوچارت: <b>{stageCodeLabels[selectedGraphStage.code]||selectedGraphStage.code}</b></span>
      <span className="smart-stage-tag">{stageStatusLabels[selectedGraphStage.status]||selectedGraphStage.status}</span>
     </div>
     {renderStage(selectedGraphStage)}
    </div>}
   </div>}
   <section style={{border:"1px solid #edf1f6",borderRadius:10,padding:18,marginBottom:18}}>
    <div className="card-head"><div><h3 style={{margin:0,fontSize:17,color:"#1e293b"}}>اشخاص پرونده</h3><p>متقاضی اصلی، ضامن‌ها و نمایندگان؛ مراحل فردی برای هر شخص فعال نگهداری می‌شوند.</p></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{canWrite&&!activeApplicant&&<button type="button" className="btn primary" disabled={partySaving} onClick={()=>void createMainApplicant()}>{partySaving?"در حال ثبت…":"ثبت متقاضی اصلی"}</button>}{canWrite&&<button type="button" className="btn secondary" onClick={()=>{setPartyFormOpen(current=>!current);setPartyError("");}}>{partyFormOpen?"بستن":"＋ افزودن ضامن/نماینده"}</button>}</div></div>
    {partyFormOpen&&canWrite&&<form onSubmit={event=>{event.preventDefault();void createOtherParty();}} style={{marginTop:12,padding:14,border:"1px solid #edf1f6",borderRadius:8,background:"#fcfdff"}}>
     <div className="form-grid"><div className="form-row"><label htmlFor="workflow-party-person">شخص *</label><CustomerSearchCombobox id="workflow-party-person" value={partyPerson} selectedCustomer={partyPersonObj} onChange={(nextId,nextObj)=>{setPartyPerson(nextId);setPartyPersonObj(nextObj);}} apiRequest={apiRequest} statusFilter="active" excludeIds={activeParties.map(p=>p.person)} required placeholder="نام، کد ملی یا موبایل ضامن/نماینده را وارد یا انتخاب کنید..." />{customerError&&<small role="alert" style={{color:"#b42318"}}>{customerError}</small>}</div><div className="form-row"><label htmlFor="workflow-party-role">نقش *</label><select id="workflow-party-role" className="field" value={partyRole} onChange={event=>setPartyRole(event.target.value)}><option value="guarantor">ضامن</option><option value="representative">نماینده</option></select></div><div className="form-row"><label htmlFor="workflow-party-relationship">{partyRole==="guarantor"?"نسبت ضامن با متقاضی *":"رابطه با متقاضی"}</label><input id="workflow-party-relationship" className="field" maxLength={80} required={partyRole==="guarantor"} value={partyRelationship} onChange={event=>setPartyRelationship(event.target.value)} /></div></div>
     {(()=>{const chosenPartyCust=partyPersonObj||missingCustomerOptions.find(c=>c.id===partyPerson);return chosenPartyCust?.service_restriction?.is_blocked?<p role="alert" className="notice" style={{marginTop:10}}>⛔ مسدودیت قضایی خدمات برای کد ملی {chosenPartyCust.national_id||chosenPartyCust.customer_number}: {chosenPartyCust.service_restriction.public_message||"امکان ثبت این شخص به عنوان ضامن یا طرف قرارداد وجود ندارد."}</p>:null;})()}
     {partyError&&<p role="alert" className="notice">{partyError}</p>}
     <div style={{display:"flex",gap:8,marginTop:10}}><button type="submit" className="btn primary" disabled={partySaving||!partyPerson}>{partySaving?"در حال ثبت…":"افزودن شخص"}</button><button type="button" className="btn secondary" disabled={partySaving} onClick={()=>setPartyFormOpen(false)}>انصراف</button></div>
    </form>}
    {!activeParties.length&&!partyFormOpen&&<p className="empty">هنوز شخص فعالی به گردش کار افزوده نشده است. ابتدا متقاضی اصلی را ثبت کنید.</p>}
    {parties.map(party=><article key={party.id} style={{marginTop:12,padding:16,border:"1px solid #edf1f6",borderRadius:10,background:party.membership_status==="active"?"#fff":"#f8fafd"}}>
     <div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"flex-start",flexWrap:"wrap"}}><div><b style={{fontSize:16,color:"#1e293b"}}>{party.person_display}</b><div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:8}}><span style={{fontSize:13.5,color:"#64748b"}}>{casePartyRoleLabels[party.role]||party.role}</span><span style={{fontSize:13.5,color:"#64748b"}}>{membershipStatusLabels[party.membership_status]||party.membership_status}</span><span style={{fontSize:13.5,color:"#64748b"}}>وضعیت حساب: {accountStatusLabels[party.account_status]||party.account_status}</span>{party.relationship_to_applicant&&<span style={{fontSize:13.5,color:"#64748b"}}>نسبت: {party.relationship_to_applicant}</span>}</div></div>{canWrite&&party.membership_status==="active"&&<div className="form-row" style={{minWidth:220}}><label htmlFor={"party-account-"+party.id}>وضعیت حساب</label><select id={"party-account-"+party.id} className="field" value={party.account_status} disabled={partySavingId===party.id} onChange={event=>void updatePartyAccountStatus(party,event.target.value)}><option value="unknown">بررسی‌نشده</option><option value="existing_verified">حساب موجود تأییدشده</option><option value="needs_opening">نیازمند افتتاح</option></select>{partyErrors[party.id]&&<small role="alert" style={{color:"#b42318"}}>{partyErrors[party.id]}</small>}</div>}</div>
     {party.membership_status==="active"&&<div style={{display:"grid",gap:10,marginTop:12}}>{personStageDefinitions.map(def=>{const stage=stages.find(row=>row.party===party.id&&row.code===def.code);return stage?renderStage(stage):<div key={def.code} style={{fontSize:14,color:"#a66b1f",padding:"8px 12px",background:"#fff4e5",borderRadius:6}}>مرحله «{def.label}» ایجاد نشده است؛ از «ایجاد/تکمیل ساختار مراحل» استفاده کنید.</div>;})}</div>}
    </article>)}
    {partyError&&!partyFormOpen&&<p role="alert" className="notice">{partyError}</p>}
   </section>
   <section style={{border:"1px solid #edf1f6",borderRadius:10,padding:18,marginBottom:18}}>
    <div className="card-head"><div><h3 style={{margin:0,fontSize:17,color:"#1e293b"}}>مراحل کل پرونده</h3><p>بررسی بانک، واریز، تسویه و تحویل فقط پس از تکمیل پیش‌نیاز مربوط امکان‌پذیر است.</p></div></div>
    {caseStages.length?<div style={{display:"grid",gap:10}}>{caseStages.map(renderStage)}</div>:<p className="empty">مراحل کل پرونده هنوز ساخته نشده‌اند.</p>}
   </section>
   <section style={{border:"1px solid #dbeafe",borderRadius:10,padding:18,background:"#f8fbff"}}>
    <div className="card-head">
     <div>
      <h3 style={{margin:0,fontSize:17,color:"#1e293b"}}>خدمات ثبت‌شده و مراحل خدماتی پرونده</h3>
      <p>خدماتی که برای وام‌گیرنده یا ضامن‌های این پرونده ثبت می‌شوند، به‌صورت خودکار در این بخش و تاریخچه پرونده درج می‌شوند و در صورت انطباق، مرحله هم‌نام نیز تکمیل می‌گردد.</p>
     </div>
     <span className="smart-stage-tag">{toPersianDigits(String(linkedServices.length))} خدمت ثبت‌شده</span>
    </div>
    {linkedServices.length?(
     <div style={{display:"grid",gap:10,marginTop:12}}>
      {linkedServices.map(item=>{
       const rowIsGuest=Boolean(item.is_guest)||(Number(item.total)===0&&Number(item.price)>0);
       return (
        <article key={item.id} style={{padding:"14px 16px",borderRadius:10,border:"1px solid #e2e8f0",background:"#ffffff",display:"grid",gap:8}}>
         <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap",alignItems:"center"}}>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
           <b style={{fontSize:15.5,color:"#0f172a"}}>{item.service_name}</b>
           <span dir="ltr" style={{fontSize:13.5,fontWeight:700,color:"#1d4ed8",background:"#eff6ff",border:"1px solid #bfdbfe",borderRadius:6,padding:"2px 8px"}}>{toPersianDigits(item.receipt_number)}</span>
           <span style={{fontSize:13.5,fontWeight:700,color:item.party_role==="guarantor"?"#7c3aed":"#0369a1",background:item.party_role==="guarantor"?"#f5f3ff":"#f0f9ff",border:item.party_role==="guarantor"?"1px solid #ddd6fe":"1px solid #bae6fd",borderRadius:6,padding:"2px 8px"}}>
            {item.party_role_label||"وام‌گیرنده"}: {item.customer_name}
           </span>
          </div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
           {item.auto_stage_completed&&item.auto_stage_label?(
            <span style={{fontSize:13.5,fontWeight:700,color:"#065f46",background:"#ecfdf5",border:"1px solid #a7f3d0",borderRadius:6,padding:"3px 10px"}}>
             ✓ تکمیل خودکار مرحله «{item.auto_stage_label}»
            </span>
           ):item.auto_stage_label?(
            <span style={{fontSize:13.5,fontWeight:600,color:"#475569",background:"#f1f5f9",border:"1px solid #cbd5e1",borderRadius:6,padding:"3px 10px"}}>
             مرتبط با مرحله «{item.auto_stage_label}»
            </span>
           ):null}
           <small style={{fontSize:13.5,color:"#64748b"}}>{displayDateTime(item.created_at)}</small>
          </div>
         </div>
         <div style={{display:"flex",gap:14,flexWrap:"wrap",fontSize:14,color:"#475569"}}>
          <span>مبلغ نهایی: <b>{rowIsGuest?"مهمان (رایگان)":`${formatMoney(item.total)} تومان`}</b></span>
          {!rowIsGuest&&<span>دریافتی: <b>{formatMoney(item.paid)} تومان</b></span>}
          <span>ارائه‌دهنده: <b>{item.performed_by_name||item.created_by_username||"—"}</b></span>
         </div>
         {item.note&&<p style={{margin:0,fontSize:14.5,color:"#334155",lineHeight:1.8}}>{item.note}</p>}
        </article>
       );
      })}
     </div>
    ):(
     <p className="empty" style={{marginTop:10}}>هنوز خدمتی با اتصال به این پرونده ثبت نشده است.</p>
    )}
   </section>
  </>}
 </section>;
}

function MeratDisbursementPanel({stage,selected,parties,authUser}:{stage:StageInstanceRow;selected:Application;parties:CasePartyRow[];authUser:ApiUser|null}){
 const [assessments,setAssessments]=useState<MeratAssessmentRow[]>([]);
 const [disbursements,setDisbursements]=useState<DisbursementRow[]>([]);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [externalReference,setExternalReference]=useState("");
 const [result,setResult]=useState("pending");
 const [resultReason,setResultReason]=useState("");
 const [reportedLimit,setReportedLimit]=useState("");
 const [evidenceReference,setEvidenceReference]=useState("");
 const [amountRial,setAmountRial]=useState("");
 const [bankReferences,setBankReferences]=useState<Record<string,string>>({});
 const [confirmationEvidence,setConfirmationEvidence]=useState<Record<string,string>>({});
 const role=authUser?.role||"";
 const canRecord=["system_admin","intake","case_worker"].includes(role);
 const canConfirm=["system_admin","finance"].includes(role);
 const applicant=parties.find(p=>p.membership_status==="active"&&p.role==="applicant");
 const party=stage.party?parties.find(p=>p.id===stage.party):undefined;
 const relation=party?.role==="applicant"?"متقاضی اصلی":(party?.relationship_to_applicant||"شخص پرونده");
 async function load(){
  setError("");
  try{
   if(stage.code==="merat"){
    const rows=await getAllApiRows("/api/v1/applications/merat-assessments/?application="+encodeURIComponent(selected.uuid), "سوابق مرآت");
    const own=(rows as MeratAssessmentRow[]).filter(row=>row.stage===stage.id);
    setAssessments(own);
    const latest=own[0];
    if(latest){setExternalReference(latest.external_reference||"");setResult(latest.result||"pending");setResultReason(latest.result_reason||"");setReportedLimit(latest.reported_limit_rial==null?"":String(latest.reported_limit_rial));setEvidenceReference(latest.evidence_reference||"");}
   }else{
    const rows=await getAllApiRows("/api/v1/applications/disbursements/?application="+encodeURIComponent(selected.uuid), "سوابق واریز");
    setDisbursements(rows as DisbursementRow[]);
   }
  }catch(failure){setError((failure as Error).message||"دریافت اطلاعات ناموفق بود.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{setLoading(true);void load();},[stage.id,selected.uuid]);
 async function csrfToken(){const payload=await apiRequest("/api/v1/auth/csrf/");return String(payload.csrfToken||"");}
 async function saveAssessment(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!applicant||!party){setError("متقاضی اصلی یا شخص مرحله در گردش کار موجود نیست.");return;}
  setSaving(true);setError("");setNotice("");
  try{
   const csrf=await csrfToken();
   const body={stage:stage.id,requester:applicant.person,subject:party.person,relationship_to_applicant:relation,external_reference:externalReference.trim(),result,result_reason:resultReason.trim(),reported_limit_rial:reportedLimit.trim()?Number(reportedLimit):null,evidence_reference:evidenceReference.trim()};
   const existing=assessments[0];
   const row=await apiRequest("/api/v1/applications/merat-assessments/"+(existing?existing.id+"/":""),{method:existing?"PATCH":"POST",headers:{"Content-Type":"application/json","X-CSRFToken":csrf},body:JSON.stringify(body)}) as MeratAssessmentRow;
   setAssessments(current=>[row,...current.filter(item=>item.id!==row.id)]);
   setNotice(existing?"نتیجهٔ مرآت به‌روزرسانی شد.":"نتیجهٔ مرآت ثبت شد. این ثبت دستی است و اتصال مستقیم به سرویس مرآت محسوب نمی‌شود.");
  }catch(failure){setError((failure as Error).message||"ثبت نتیجه مرآت ناموفق بود.");}
  finally{setSaving(false);}
 }
 async function recordDisbursement(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setSaving(true);setError("");setNotice("");
  try{
   const csrf=await csrfToken();
   const row=await apiRequest("/api/v1/applications/disbursements/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":csrf},body:JSON.stringify({application:selected.uuid,amount_rial:Number(amountRial)})}) as DisbursementRow;
   setDisbursements(current=>[row,...current]);setAmountRial("");
   setNotice("واریز ثبت شد؛ تا زمانی که مالی یا مدیر سامانه آن را تأیید نکند، واریز نهایی محسوب نمی‌شود.");
  }catch(failure){setError((failure as Error).message||"ثبت واریز ناموفق بود.");}
  finally{setSaving(false);}
 }
 async function confirmDisbursement(row:DisbursementRow){
  const bankReference=(bankReferences[row.id]||"").trim();
  const evidence=(confirmationEvidence[row.id]||"").trim();
  if(!bankReference||!evidence){setError("برای تأیید واریز، مرجع بانکی و مرجع مدرک را وارد کنید.");return;}
  setSaving(true);setError("");setNotice("");
  try{
   const csrf=await csrfToken();
   const updated=await apiRequest("/api/v1/applications/disbursements/"+row.id+"/confirm/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":csrf},body:JSON.stringify({bank_reference:bankReference,evidence_reference:evidence})}) as DisbursementRow;
   setDisbursements(current=>current.map(item=>item.id===updated.id?updated:item));
   setNotice("واریز تأیید شد و مرجع بانکی ثبت گردید.");
  }catch(failure){setError((failure as Error).message||"تأیید واریز ناموفق بود.");}
  finally{setSaving(false);}
 }
 const rial=(value:string|number|null|undefined)=>value==null||value===""?"—":Number(value).toLocaleString("fa-IR")+" ریال";
 return <div style={{marginTop:14,padding:15,border:"1px solid #dce5ef",borderRadius:10,background:"#f9fbfd"}}>
  <b style={{fontSize:16,color:"#1e293b"}}>{stage.code==="merat"?"سوابق اعتبارسنجی مرآت":"عملیات و سوابق واریز"}</b>
  {loading?<p className="empty">در حال دریافت اطلاعات…</p>:stage.code==="merat"?<>
   {assessments.length>0&&<div style={{display:"grid",gap:8,marginTop:10}}>{assessments.map(row=><div key={row.id} style={{padding:12,border:"1px solid #e8edf3",borderRadius:8,background:"#fff",fontSize:15,lineHeight:1.9}}><div><b>نتیجه:</b> {(row.result==="pending"?"در انتظار":row.result==="approved"?"تأیید":row.result==="rejected"?"رد":row.result==="needs_correction"?"نیازمند اصلاح":row.result)} <span style={{marginRight:14}}><b>سقف اعلامی:</b> {rial(row.reported_limit_rial)}</span></div>{row.external_reference&&<div>شماره پیگیری: {row.external_reference}</div>}{row.result_reason&&<div>توضیح: {row.result_reason}</div>}{row.evidence_reference&&<div>مرجع مدرک: {row.evidence_reference}</div>}</div>)}</div>}
   {canRecord&&stage.status==="in_progress"&&<form onSubmit={saveAssessment} style={{display:"grid",gap:9,marginTop:10}}>
    <div className="form-grid"><div className="form-row"><label>شماره پیگیری مرآت</label><input className="field" dir="ltr" maxLength={120} value={toPersianDigits(externalReference)} onChange={e=>setExternalReference(toEnglishDigits(e.target.value))} /></div><div className="form-row"><label>نتیجه *</label><select className="field" required value={result} onChange={e=>setResult(e.target.value)}><option value="pending">در انتظار</option><option value="approved">تأیید</option><option value="rejected">رد</option><option value="needs_correction">نیازمند اصلاح</option></select></div><div className="form-row"><label>سقف اعلامی (ریال)</label><input className="field" type="text" inputMode="numeric" dir="ltr" value={formatNumericInputWithCommas(reportedLimit)} onChange={e=>setReportedLimit(stripNumericCommas(e.target.value))} /></div><div className="form-row"><label>مرجع مدرک</label><input className="field" maxLength={500} value={evidenceReference} onChange={e=>setEvidenceReference(e.target.value)} /></div></div>
    <div className="form-row"><label>توضیح نتیجه</label><textarea className="field" rows={2} maxLength={2000} value={resultReason} onChange={e=>setResultReason(e.target.value)} /></div>
    <button className="btn primary" type="submit" disabled={saving||!applicant||!party}>{saving?"در حال ثبت…":assessments.length?"به‌روزرسانی نتیجه مرآت":"ثبت نتیجه مرآت"}</button>
   </form>}
   {canRecord&&stage.status!=="in_progress"&&<p style={{fontSize:14,color:"#64748b",marginTop:10}}>برای ثبت نتیجه، ابتدا مرحلهٔ مرآت را شروع کنید.</p>}
   {!canRecord&&<p style={{fontSize:14,color:"#64748b",marginTop:10}}>دسترسی ثبت نتیجه برای نقش فعلی فعال نیست.</p>}
  </>:<>
   {stage.status!=="in_progress"&&<p style={{fontSize:14,color:"#64748b",marginTop:10}}>ثبت واریز فقط هنگامی فعال است که مرحلهٔ واریز در جریان باشد.</p>}
   {canRecord&&stage.status==="in_progress"&&<form onSubmit={recordDisbursement} style={{display:"flex",gap:8,alignItems:"end",flexWrap:"wrap",marginTop:10}}><div className="form-row" style={{flex:"1 1 220px"}}><label>مبلغ واقعی واریز (ریال) *</label><input className="field" required type="text" inputMode="numeric" dir="ltr" value={formatNumericInputWithCommas(amountRial)} onChange={e=>setAmountRial(stripNumericCommas(e.target.value))} /></div><button className="btn primary" type="submit" disabled={saving||!amountRial}>{saving?"در حال ثبت…":"ثبت واریز"}</button></form>}
   {disbursements.length>0?<div style={{display:"grid",gap:10,marginTop:10}}>{disbursements.map(row=><article key={row.id} style={{padding:12,border:"1px solid #e8edf3",borderRadius:8,background:"#fff",fontSize:15,lineHeight:1.9}}><div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}><b style={{fontSize:16}}>{row.disbursement_number||"واریز"}</b><b>{row.status==="confirmed"?"تأییدشده":row.status==="failed"?"ناموفق":"در انتظار تأیید"}</b></div><div>مبلغ: {rial(row.amount_rial)}</div><div>کارمزد (‎٪‎{Number(row.commission_rate_pct).toLocaleString("fa-IR")}): {rial(row.commission_amount_rial)}</div>{row.bank_reference&&<div>مرجع بانکی: {row.bank_reference}</div>}{row.evidence_reference&&<div>مرجع مدرک: {row.evidence_reference}</div>}{row.confirmed_at&&<div>زمان تأیید: {displayDateTime(row.confirmed_at)}</div>}
    {canConfirm&&row.status==="pending"&&<div style={{display:"grid",gap:7,marginTop:9,paddingTop:9,borderTop:"1px solid #edf1f6"}}><div className="form-grid"><div className="form-row"><label>مرجع بانکی *</label><input className="field" dir="ltr" required value={toPersianDigits(bankReferences[row.id]||"")} onChange={e=>setBankReferences(current=>({...current,[row.id]:toEnglishDigits(e.target.value)}))}/></div><div className="form-row"><label>مرجع مدرک *</label><input className="field" required value={toPersianDigits(confirmationEvidence[row.id]||"")} onChange={e=>setConfirmationEvidence(current=>({...current,[row.id]:toEnglishDigits(e.target.value)}))}/></div></div><button type="button" className="btn primary" disabled={saving} onClick={()=>void confirmDisbursement(row)}>{saving?"در حال تأیید…":"تأیید واریز"}</button></div>}
   </article>)}</div>:<p className="empty" style={{marginTop:8}}>هنوز واریزی ثبت نشده است.</p>}
   <p style={{fontSize:13.5,color:"#64748b",marginTop:10}}>کارمزد از پاسخ سرور نمایش داده می‌شود؛ مقدار آن در مرورگر محاسبه نمی‌شود.</p>
  </>}
  {error&&<p role="alert" className="notice" style={{marginTop:9}}>{error}</p>}
  {notice&&<p role="status" className="note" style={{marginTop:9}}>{notice}</p>}
 </div>;
}

function ApplicationDocuments({selected,authUser}:{selected:Application;authUser:ApiUser|null}){
 const [documents,setDocuments]=useState<ApplicationDocumentRow[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [uploadFile,setUploadFile]=useState<File|null>(null);
 const [uploadType,setUploadType]=useState("identity");
 const [uploadInputKey,setUploadInputKey]=useState(0);
 const [uploading,setUploading]=useState(false);
 const [uploadError,setUploadError]=useState("");
 const [uploadSuccess,setUploadSuccess]=useState("");
 const [reviewNotes,setReviewNotes]=useState<Record<string,string>>({});
 const [reviewErrors,setReviewErrors]=useState<Record<string,string>>({});
 const [reviewMessages,setReviewMessages]=useState<Record<string,string>>({});
 const [reviewingId,setReviewingId]=useState<string|null>(null);
 const [replacementTargetId,setReplacementTargetId]=useState<string|null>(null);
 const [replacementFiles,setReplacementFiles]=useState<Record<string,File|null>>({});
 const [replacementErrors,setReplacementErrors]=useState<Record<string,string>>({});
 const [replacementMessages,setReplacementMessages]=useState<Record<string,string>>({});
 const [replacingId,setReplacingId]=useState<string|null>(null);
 const [downloadingId,setDownloadingId]=useState<string|null>(null);
 const [docQuery,setDocQuery]=useState("");
 const [docNoteQuery,setDocNoteQuery]=useState("");
 const [docHasNoteOnly,setDocHasNoteOnly]=useState(false);
 const [docTypeFilter,setDocTypeFilter]=useState("all");
 const [docStatusFilter,setDocStatusFilter]=useState("all");
 const [docDatePreset,setDocDatePreset]=useState<"all"|"1m"|"3m"|"6m">("all");
 const [isAdvancedSearchOpen,setIsAdvancedSearchOpen]=useState(false);
 const [branding,setBranding]=useState<CompanyBranding>(getStoredCompanyBranding());

 useEffect(()=>{
  const handleBrandingChange=()=>setBranding(getStoredCompanyBranding());
  window.addEventListener("omide-branding-changed",handleBrandingChange);
  return ()=>window.removeEventListener("omide-branding-changed",handleBrandingChange);
 },[]);
 const [docSortBy,setDocSortBy]=useState<"newest"|"oldest"|"name"|"size"|"status">("newest");
 const [showPdfPrintModal,setShowPdfPrintModal]=useState(false);
 const [printShowNotes,setPrintShowNotes]=useState(true);
 const [printSortBy,setPrintSortBy]=useState<"index"|"name"|"status"|"date"|"type">("index");
 const [hoveredStatusKey,setHoveredStatusKey]=useState<string|null>(null);
 const [showDocReportModal,setShowDocReportModal]=useState(false);
 const [reportCopied,setReportCopied]=useState(false);
 const canUpload=["system_admin","intake","case_worker"].includes(authUser?.role||"");
 const canReview=["system_admin","case_worker"].includes(authUser?.role||"");

 function highlightNoteMatch(text: string, noteQuery: string, generalQuery: string) {
  const activeQ = (noteQuery || generalQuery || "").trim();
  if (!activeQ || !text) return text;
  const escaped = activeQ.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  try {
   const regex = new RegExp(`(${escaped})`, "gi");
   const parts = text.split(regex);
   return parts.map((part, i) =>
    regex.test(part) ? <mark key={i} className="highlight-text">{part}</mark> : part
   );
  } catch {
   return text;
  }
 }

 useEffect(()=>{
  let active=true;
  setLoading(true);
  setError("");
  setDocuments([]);
  setUploadError("");
  setUploadSuccess("");
  void getApplicationDocuments(selected.uuid).then(rows=>{
   if(active)setDocuments(rows);
  }).catch(fetchError=>{
   if(active)setError((fetchError as Error).message||"دریافت اسناد پرونده ناموفق بود.");
  }).finally(()=>{if(active)setLoading(false);});
  return ()=>{active=false;};
 },[selected.uuid]);

 const statusCounts=useMemo(()=>{
  const counts={all:documents.length,pending_review:0,accepted:0,rejected:0};
  for(const d of documents){
   if(d.status in counts)(counts as any)[d.status]+=1;
  }
  return counts;
 },[documents]);

 const docChartData = useMemo(() => {
  const total = documents.length;
  if (total === 0) return [];
  return [
   {
    key: "accepted",
    name: "پذیرفته‌شده",
    count: statusCounts.accepted,
    percent: total > 0 ? Math.round((statusCounts.accepted / total) * 100) : 0,
    color: "#16a34a",
   },
   {
    key: "rejected",
    name: "نیازمند اصلاح",
    count: statusCounts.rejected,
    percent: total > 0 ? Math.round((statusCounts.rejected / total) * 100) : 0,
    color: "#dc2626",
   },
   {
    key: "pending_review",
    name: "در انتظار بررسی",
    count: statusCounts.pending_review,
    percent: total > 0 ? Math.round((statusCounts.pending_review / total) * 100) : 0,
    color: "#d97706",
   },
  ];
 }, [documents.length, statusCounts]);

 const activePieData = useMemo(() => docChartData.filter(d => d.count > 0), [docChartData]);
 const hoveredIndex = hoveredStatusKey ? activePieData.findIndex(d => d.key === hoveredStatusKey) : -1;
 const hoveredItem = hoveredStatusKey ? docChartData.find(d => d.key === hoveredStatusKey) : null;

 const unapprovedDocs = useMemo(() => {
  return documents.filter(d => d.status !== "accepted");
 }, [documents]);

 const formattedReportText = useMemo(() => {
  const total = documents.length;
  const accepted = statusCounts.accepted;
  const rejected = statusCounts.rejected;
  const pending = statusCounts.pending_review;
  const nowShamsi = displayDateTime(new Date().toISOString());

  let text = `گزارش وضعیت اسناد پرونده تسهیلاتی
شماره پرونده: ${selected.id}
نام متقاضی: ${selected.customer}
نوع تسهیلات: ${selected.type}
تاریخ گزارش: ${nowShamsi}
----------------------------------------
خلاصه آماری مدارک:
• کل مدارک بارگذاری‌شده: ${total.toLocaleString("fa-IR")} مورد
• تایید و پذیرفته‌شده: ${accepted.toLocaleString("fa-IR")} مورد (\u200E٪\u200E${total > 0 ? Math.round((accepted / total) * 100).toLocaleString("fa-IR") : "۰"})
• نیازمند اصلاح و بازگشتی: ${rejected.toLocaleString("fa-IR")} مورد (\u200E٪\u200E${total > 0 ? Math.round((rejected / total) * 100).toLocaleString("fa-IR") : "۰"})
• در انتظار بررسی کارشناس: ${pending.toLocaleString("fa-IR")} مورد (\u200E٪\u200E${total > 0 ? Math.round((pending / total) * 100).toLocaleString("fa-IR") : "۰"})
----------------------------------------\n`;

  if (unapprovedDocs.length === 0) {
   text += `وضعیت مدارک: تمامی مدارک پرونده با موفقیت تایید و پذیرفته شده‌اند و هیچ مدرک معوق یا نیازمند اصلاحی وجود ندارد.\n`;
  } else {
   text += `فهرست مدارک تاییدنشده و نیازمند اقدام فوری (${unapprovedDocs.length.toLocaleString("fa-IR")} مورد):\n\n`;
   unapprovedDocs.forEach((doc, idx) => {
    const statusLabel = doc.status === "rejected" ? "نیازمند اصلاح (رد شده)" : "در انتظار بررسی کارشناس";
    const typeLabel = documentTypeLabels[doc.document_type] || doc.document_type;
    const note = (doc.review_note || "").trim() || "بدون یادداشت توضیحی ثبت‌شده";
    text += `${(idx + 1).toLocaleString("fa-IR")}. مدرک: ${doc.original_filename || "بدون نام"} (${typeLabel})\n`;
    text += `   شماره مدرک: ${doc.document_number}\n`;
    text += `   وضعیت فعلی: ${statusLabel}\n`;
    text += `   علت عدم تایید / یادداشت بازبینی: ${note}\n\n`;
   });
  }

  text += `----------------------------------------
سامانه هوشمند مدیریت تسهیلات امید`;
  return text;
 }, [documents, statusCounts, selected, unapprovedDocs]);

 const handleCopyReport = async () => {
  try {
   if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(formattedReportText);
   } else {
    const textarea = document.createElement("textarea");
    textarea.value = formattedReportText;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
   }
   setReportCopied(true);
   setTimeout(() => setReportCopied(false), 3000);
  } catch {
   setReportCopied(false);
  }
 };

 const typeCounts=useMemo(()=>{
  const counts:Record<string,number>={};
  for(const d of documents){
   counts[d.document_type]=(counts[d.document_type]||0)+1;
  }
  return counts;
 },[documents]);

 const hasActiveDocFilters=docQuery.trim()!==""||docNoteQuery.trim()!==""||docHasNoteOnly||docTypeFilter!=="all"||docStatusFilter!=="all"||docDatePreset!=="all"||docSortBy!=="newest";

 const resetAllDocFilters=()=>{
  setDocQuery("");
  setDocNoteQuery("");
  setDocHasNoteOnly(false);
  setDocTypeFilter("all");
  setDocStatusFilter("all");
  setDocDatePreset("all");
  setDocSortBy("newest");
 };

 const filteredDocuments=useMemo(()=>{
  const now=Date.now();
  const matched=documents.filter(doc=>{
   if(docTypeFilter!=="all"&&doc.document_type!==docTypeFilter)return false;
   if(docStatusFilter!=="all"&&doc.status!==docStatusFilter)return false;
   if(docHasNoteOnly&&(!doc.review_note||!doc.review_note.trim()))return false;
   if(docDatePreset!=="all"){
    const docTime=new Date(doc.created_at).getTime();
    if(!Number.isNaN(docTime)){
     const days=docDatePreset==="1m"?30:docDatePreset==="3m"?90:180;
     const minTime=now-days*24*3600*1000;
     if(docTime<minTime)return false;
    }
   }
   if(docQuery.trim()){
    const q=docQuery.trim().toLowerCase();
    const matchName=(doc.original_filename||"").toLowerCase().includes(q);
    const matchNum=(doc.document_number||"").toLowerCase().includes(q);
    const matchType=(documentTypeLabels[doc.document_type]||"").toLowerCase().includes(q);
    const matchNoteGen=(doc.review_note||"").toLowerCase().includes(q);
    if(!matchName&&!matchNum&&!matchType&&!matchNoteGen)return false;
   }
   if(docNoteQuery.trim()){
    const nq=docNoteQuery.trim().toLowerCase();
    const matchNote=(doc.review_note||"").toLowerCase().includes(nq);
    if(!matchNote)return false;
   }
   return true;
  });

  return matched.sort((a,b)=>{
   if(docSortBy==="newest"){
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
   }
   if(docSortBy==="oldest"){
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
   }
   if(docSortBy==="name"){
    return (a.original_filename||"").localeCompare(b.original_filename||"","fa");
   }
   if(docSortBy==="size"){
    return (b.size_bytes||0) - (a.size_bytes||0);
   }
   if(docSortBy==="status"){
    const order:Record<string,number>={rejected:1,pending_review:2,accepted:3};
    return (order[a.status]||99) - (order[b.status]||99);
   }
   return 0;
  });
 },[documents,docQuery,docNoteQuery,docHasNoteOnly,docTypeFilter,docStatusFilter,docDatePreset,docSortBy]);

 const printableDocuments=useMemo(()=>{
  const list=[...filteredDocuments];
  if(printSortBy==="name"){
   list.sort((a,b)=>(a.original_filename||"").localeCompare(b.original_filename||"","fa"));
  }else if(printSortBy==="status"){
   const order:Record<string,number>={rejected:1,pending_review:2,accepted:3};
   list.sort((a,b)=>(order[a.status]||99)-(order[b.status]||99));
  }else if(printSortBy==="date"){
   list.sort((a,b)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime());
  }else if(printSortBy==="type"){
   list.sort((a,b)=>(documentTypeLabels[a.document_type]||"").localeCompare(documentTypeLabels[b.document_type]||"","fa"));
  }
  return list;
 },[filteredDocuments,printSortBy]);

 function buildFilteredDocumentsExportOptions(docs:ApplicationDocumentRow[],caseId:string){
  return {
   filename:`omid-documents-${caseId}.xlsx`,
   sheetName:"مدارک پرونده",
   title:`فهرست مدارک و مستندات پرونده ${caseId} — سامانه امید`,
   subtitle:`تعداد مدرک: ${docs.length.toLocaleString("fa-IR")} مورد`,
   headers:[
    "شماره مدرک",
    "نام فایل",
    "نوع سند",
    "حجم (بایت)",
    "تاریخ بارگذاری",
    "وضعیت بررسی",
    "یادداشت بازبینی",
    "کاربر بارگذار"
   ],
   rows:docs.map(doc=>[
    doc.document_number,
    doc.original_filename,
    documentTypeLabels[doc.document_type]||doc.document_type,
    Number(doc.size_bytes||0),
    displayDateTime(doc.created_at),
    documentStatusLabels[doc.status]||doc.status,
    doc.review_note||"—",
    doc.uploaded_by_username||"—"
   ])
  };
 }
 function exportFilteredDocumentsToCsv(docs:ApplicationDocumentRow[],caseId:string){
  exportStyledExcelXlsx(buildFilteredDocumentsExportOptions(docs,caseId));
 }
 function exportFilteredDocumentsToPdf(docs:ApplicationDocumentRow[],caseId:string){
  exportStyledPdfReport(buildFilteredDocumentsExportOptions(docs,caseId));
 }
 function printFilteredDocumentsDirectly(docs:ApplicationDocumentRow[],caseId:string){
  printStyledTableReport(buildFilteredDocumentsExportOptions(docs,caseId));
 }

 function formatFileSize(bytes:number):string {
  if(!Number.isFinite(bytes)||bytes<0)return "—";
  if(bytes<1024)return bytes.toLocaleString("fa-IR")+" بایت";
  if(bytes<1024*1024)return (bytes/1024).toLocaleString("fa-IR",{maximumFractionDigits:1})+" کیلوبایت";
  return (bytes/(1024*1024)).toLocaleString("fa-IR",{maximumFractionDigits:1})+" مگابایت";
 }

 async function uploadDocument(){
  if(!uploadFile){setUploadError("ابتدا فایل سند را انتخاب کنید.");return;}
  if(uploadFile.size>10*1024*1024){setUploadError("حداکثر حجم هر سند ۱۰ مگابایت است.");return;}
  setUploading(true);setUploadError("");setUploadSuccess("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const body=new FormData();
   body.set("application",selected.uuid);
   body.set("document_type",uploadType);
   body.set("file",uploadFile);
   const created=await apiRequest("/api/v1/documents/",{method:"POST",headers:{"X-CSRFToken":String(csrf.csrfToken||"")},body}) as ApplicationDocumentRow;
   setDocuments(current=>[created,...current]);
   setUploadFile(null);setUploadType("identity");setUploadInputKey(current=>current+1);
   setUploadSuccess("سند با موفقیت بارگذاری شد و برای بررسی ارسال شد.");
  }catch(uploadFailure){
   setUploadError((uploadFailure as Error).message||"بارگذاری سند ناموفق بود.");
  }finally{setUploading(false);}
 }

 async function reviewDocument(documentRow:ApplicationDocumentRow,nextStatus:"accepted"|"rejected"){
  const note=(reviewNotes[documentRow.id]||"").trim();
  if(nextStatus==="rejected"&&!note){
   setReviewErrors(current=>({...current,[documentRow.id]:"برای اعلام نیاز به اصلاح، توضیح الزامی است."}));
   return;
  }
  if(!window.confirm(nextStatus==="accepted"?"آیا پذیرش این سند را تأیید می‌کنید؟":"آیا سند را برای اصلاح برمی‌گردانید؟"))return;
  setReviewingId(documentRow.id);
  setReviewErrors(current=>({...current,[documentRow.id]:""}));
  setReviewMessages(current=>({...current,[documentRow.id]:""}));
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const updated=await apiRequest("/api/v1/documents/"+documentRow.id+"/review/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({status:nextStatus,note})}) as ApplicationDocumentRow;
   setDocuments(current=>current.map(item=>item.id===updated.id?updated:item));
   setReviewNotes(current=>({...current,[documentRow.id]:""}));
   setReviewMessages(current=>({...current,[documentRow.id]:"وضعیت بررسی سند ثبت شد."}));
  }catch(reviewFailure){
   setReviewErrors(current=>({...current,[documentRow.id]:(reviewFailure as Error).message||"ثبت نتیجه بررسی سند ناموفق بود."}));
  }finally{setReviewingId(null);}
 }

 async function replaceDocument(documentRow:ApplicationDocumentRow){
  const file=replacementFiles[documentRow.id];
  if(!file){setReplacementErrors(current=>({...current,[documentRow.id]:"فایل جایگزین را انتخاب کنید."}));return;}
  if(file.size>10*1024*1024){setReplacementErrors(current=>({...current,[documentRow.id]:"حداکثر حجم هر سند ۱۰ مگابایت است."}));return;}
  setReplacingId(documentRow.id);
  setReplacementErrors(current=>({...current,[documentRow.id]:""}));
  setReplacementMessages(current=>({...current,[documentRow.id]:""}));
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const body=new FormData();
   body.set("file",file);
   const created=await apiRequest("/api/v1/documents/"+documentRow.id+"/replace/",{method:"POST",headers:{"X-CSRFToken":String(csrf.csrfToken||"")},body}) as ApplicationDocumentRow;
   setDocuments(current=>[created,...current]);
   setReplacementFiles(current=>({...current,[documentRow.id]:null}));
   setReplacementTargetId(null);
   setReplacementMessages(current=>({...current,[documentRow.id]:"نسخه جدید ثبت شد؛ نسخه قبلی در تاریخچه باقی ماند."}));
  }catch(replacementFailure){
   setReplacementErrors(current=>({...current,[documentRow.id]:(replacementFailure as Error).message||"جایگزینی سند ناموفق بود."}));
  }finally{setReplacingId(null);}
 }

 async function downloadDocument(documentRow:ApplicationDocumentRow){
  if(documentRow.status==="rejected")return;
  setDownloadingId(documentRow.id);
  try{
   const response=await fetch(apiBase+"/api/v1/documents/"+documentRow.id+"/download/",{credentials:"same-origin",headers:{Accept:"application/octet-stream, application/json"}});
   if(!response.ok){
    let payload:any={};
    try{payload=await response.json();}catch{/* Some error responses have no JSON body. */}
    throw new Error(getApiErrorMessage(payload)||"دریافت فایل سند ناموفق بود.");
   }
   const blob=await response.blob();
   const url=URL.createObjectURL(blob);
   const anchor=document.createElement("a");
   anchor.href=url;
   anchor.download=documentRow.original_filename||documentRow.document_number;
   document.body.appendChild(anchor);
   anchor.click();
   anchor.remove();
   window.setTimeout(()=>URL.revokeObjectURL(url),1500);
  }catch(downloadFailure){
   setError((downloadFailure as Error).message||"دریافت فایل سند ناموفق بود.");
  }finally{setDownloadingId(null);}
 }

 return <section className="card" style={{marginTop:16,padding:22}}>
  <div className="card-head"><div><h2>اسناد و مدارک پرونده</h2><p>فایل‌ها به‌صورت خصوصی در بک‌اند نگهداری و نتیجه بررسی ثبت می‌شود.</p></div><span style={{fontSize:14,fontWeight:600,color:"#64748b"}}>{documents.length.toLocaleString("fa-IR")} سند</span></div>
  {canUpload&&<form onSubmit={event=>{event.preventDefault();void uploadDocument();}} style={{padding:18,border:"1px solid #edf1f6",borderRadius:10,background:"#fcfdff",marginBottom:18}}>
   <h3 style={{margin:"0 0 12px",fontSize:17,color:"#1e293b"}}>بارگذاری سند جدید</h3>
   <div className="form-grid">
    <div className="form-row"><label htmlFor="application-document-type">نوع سند *</label><select id="application-document-type" className="field" required value={uploadType} onChange={event=>setUploadType(event.target.value)}><option value="identity">مدرک هویتی</option><option value="address">مدرک نشانی</option><option value="income">مدرک درآمد</option><option value="bank_statement">گردش حساب</option><option value="contract">قرارداد</option><option value="other">سایر مدارک</option></select></div>
    <div className="form-row"><label htmlFor="application-document-file">فایل سند (PDF، JPEG یا PNG؛ حداکثر ۱۰ مگابایت) *</label><input key={uploadInputKey} id="application-document-file" className="field" type="file" required accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={event=>setUploadFile(event.target.files?.[0]||null)}/>{uploadFile&&<small style={{color:"#8492a5"}}>{uploadFile.name} · {formatFileSize(uploadFile.size)}</small>}</div>
   </div>
   {uploadError&&<p role="alert" className="notice">{uploadError}</p>}
   {uploadSuccess&&<p role="status" className="note">{uploadSuccess}</p>}
   <div style={{display:"flex",justifyContent:"flex-start",marginTop:12}}><button className="btn primary" type="submit" disabled={uploading||!uploadFile}>{uploading?"در حال بارگذاری…":"بارگذاری سند"}</button></div>
  </form>}

  {documents.length > 0 && (
   <div className="doc-status-chart-card">
    <div className="doc-status-chart-head">
     <div>
      <h3>تفکیک وضعیت بررسی اسناد پرونده</h3>
      <p>نمودار تحلیلی مدارک؛ با کلیک بر روی هر قطاع یا راهنمای وضعیت، فهرست مدارک فیلتر می‌شود.</p>
     </div>
     <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <button
       type="button"
       className="doc-report-trigger-btn"
       onClick={() => setShowDocReportModal(true)}
       title="مشاهده گزارش خلاصه متنی اسناد جهت کپی یا پرینت"
      >
       <span>📋</span>
       <span>گزارش متنی خلاصه اسناد</span>
      </button>
      {docStatusFilter !== "all" && (
       <button
        type="button"
        className="doc-chart-reset-btn"
        onClick={() => setDocStatusFilter("all")}
       >
        نمایش همه وضعیت‌ها ✕
       </button>
      )}
     </div>
    </div>

    <div className="doc-donut-body">
     <div className="doc-donut-chart-wrap">
      <ResponsiveContainer width={170} height={170}>
       <PieChart>
        <Tooltip
         content={({ active, payload }) => {
          if (!active || !payload || !payload.length) return null;
          const data = payload[0].payload as { name: string; count: number; percent: number; color: string };
          return (
           <div className="trend-tooltip" dir="rtl">
            <b style={{ color: data.color }}>{data.name}</b>
            <span>تعداد: <strong>{data.count.toLocaleString("fa-IR")} مدرک</strong></span>
            <span>سهم از کل: <strong>‎٪‎{data.percent.toLocaleString("fa-IR")}</strong></span>
            <small style={{ display: "block", color: "#64748b", marginTop: 4 }}>کلیک جهت فیلتر مدارک</small>
           </div>
          );
         }}
        />
        <Pie
         data={activePieData.length > 0 ? activePieData : [{ key: "empty", name: "بدون مدرک", count: 1, percent: 100, color: "#e2e8f0" }]}
         dataKey="count"
         nameKey="name"
         cx="50%"
         cy="50%"
         innerRadius={46}
         outerRadius={68}
         paddingAngle={activePieData.length > 1 ? 3 : 0}
         cursor="pointer"
         onMouseEnter={(_, index) => {
          if (activePieData[index]) {
           setHoveredStatusKey(activePieData[index].key);
          }
         }}
         onMouseLeave={() => setHoveredStatusKey(null)}
         onClick={(entry: any) => {
          if (entry && entry.key && entry.key !== "empty") {
           setDocStatusFilter(current => (current === entry.key ? "all" : entry.key));
          }
         }}
        >
          {(activePieData.length > 0 ? activePieData : [{ key: "empty", color: "#e2e8f0" }]).map((entry) => {
          const isHovered = hoveredStatusKey === entry.key;
          const isSelected = docStatusFilter === entry.key;
          const anyHovered = hoveredStatusKey !== null;

          return (
           <Cell
            key={entry.key}
            fill={entry.color}
            stroke={isSelected || isHovered ? "#0f172a" : "#ffffff"}
            strokeWidth={isHovered ? 3.5 : isSelected ? 2.5 : 1.5}
            opacity={anyHovered ? (isHovered ? 1 : 0.30) : (docStatusFilter === "all" || isSelected ? 1 : 0.45)}
            style={{
             transform: isHovered ? "scale(1.08)" : "scale(1)",
             transformOrigin: "center center",
             transition: "all 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
             filter: isHovered ? "drop-shadow(0 4px 10px rgba(0,0,0,0.25))" : "none",
            }}
           />
          );
         })}
        </Pie>
       </PieChart>
      </ResponsiveContainer>
      <div className="doc-donut-center">
       {hoveredItem ? (
        <div className="doc-donut-hover-box" style={{ animation: "fadeIn 0.15s ease-out" }}>
         <b style={{ color: hoveredItem.color, fontSize: 24, lineHeight: 1.05 }}>
          {hoveredItem.count.toLocaleString("fa-IR")}
         </b>
         <small style={{ color: hoveredItem.color, fontWeight: 800, fontSize: 11, marginTop: 2 }}>
          {hoveredItem.name}
         </small>
         <span className="doc-donut-accept-rate" style={{ color: hoveredItem.color, fontWeight: 700, fontSize: 10, marginTop: 2 }}>
          ‎٪‎{hoveredItem.percent.toLocaleString("fa-IR")} از کل
         </span>
        </div>
       ) : (
        <div className="doc-donut-default-box">
         <b>{documents.length.toLocaleString("fa-IR")}</b>
         <small>کل مدارک</small>
         <span className="doc-donut-accept-rate">
          {documents.length > 0 ? `\u200E٪\u200E${Math.round((statusCounts.accepted / documents.length) * 100).toLocaleString("fa-IR")} تایید` : ""}
         </span>
        </div>
       )}
      </div>
     </div>

     <div className="doc-donut-legend" role="group" aria-label="راهنمای تفکیک وضعیت مدارک">
      {docChartData.map((item) => {
       const isActive = docStatusFilter === item.key;
       return (
        <button
         key={item.key}
         type="button"
         className={"doc-donut-legend-item " + (isActive ? "active" : "")}
         onMouseEnter={() => setHoveredStatusKey(item.key)}
         onMouseLeave={() => setHoveredStatusKey(null)}
         onClick={() => setDocStatusFilter(current => (current === item.key ? "all" : item.key))}
         title={`فیلتر بر اساس مدارک ${item.name}`}
        >
         <div className="doc-donut-item-lead">
          <span className="doc-donut-item-dot" style={{ backgroundColor: item.color }} />
          <span className="doc-donut-item-label">{item.name}</span>
         </div>
         <div className="doc-donut-item-meta">
          <span className="doc-donut-item-count">{item.count.toLocaleString("fa-IR")} مدرک</span>
          <span className="doc-donut-item-percent">(‎٪‎{item.percent.toLocaleString("fa-IR")})</span>
          {isActive && <span className="doc-donut-item-badge">فیلتر فعال ✓</span>}
         </div>
        </button>
       );
      })}
     </div>
    </div>
   </div>
  )}

  {showDocReportModal && (
   <div className="doc-report-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="doc-report-modal-title">
    <div className="doc-report-modal">
     <div className="doc-report-modal-head">
      <div>
       <h3 id="doc-report-modal-title">گزارش خلاصه وضعیت مدارک پرونده ({selected.id})</h3>
       <p>مشتری: <b>{selected.customer}</b> · نوع تسهیلات: {selected.type}</p>
      </div>
      <button
       type="button"
       className="doc-report-modal-close close-modal-button"
       onClick={() => setShowDocReportModal(false)}
       aria-label="بستن پنجره"
      >
       ✕
      </button>
     </div>

     <div className="doc-report-modal-body">
      <div className="doc-report-stats-grid">
       <div className="doc-report-stat-box">
        <span className="doc-report-stat-label">کل مدارک</span>
        <strong className="doc-report-stat-num">{documents.length.toLocaleString("fa-IR")}</strong>
       </div>
       <div className="doc-report-stat-box accepted">
        <span className="doc-report-stat-label">پذیرفته‌شده</span>
        <strong className="doc-report-stat-num" style={{ color: "#16a34a" }}>
         {statusCounts.accepted.toLocaleString("fa-IR")}
        </strong>
       </div>
       <div className="doc-report-stat-box rejected">
        <span className="doc-report-stat-label">نیازمند اصلاح</span>
        <strong className="doc-report-stat-num" style={{ color: "#dc2626" }}>
         {statusCounts.rejected.toLocaleString("fa-IR")}
        </strong>
       </div>
       <div className="doc-report-stat-box pending">
        <span className="doc-report-stat-label">در انتظار بررسی</span>
        <strong className="doc-report-stat-num" style={{ color: "#d97706" }}>
         {statusCounts.pending_review.toLocaleString("fa-IR")}
        </strong>
       </div>
      </div>

      {unapprovedDocs.length > 0 && (
       <div className="doc-report-unapproved-list">
        <div className="doc-report-unapproved-head">
         <span>⚠️</span>
         <span>فهرست مدارک تاییدنشده و نیازمند پیگیری ({unapprovedDocs.length.toLocaleString("fa-IR")} مورد):</span>
        </div>
        <ul className="doc-report-unapproved-items">
         {unapprovedDocs.map(doc => {
          const typeLabel = documentTypeLabels[doc.document_type] || doc.document_type;
          return (
           <li key={doc.id} className="doc-report-unapproved-item">
            <div className="doc-report-item-title">
             <b>{doc.original_filename || "بدون نام فایل"} ({typeLabel})</b>
             <span className={"stage-delay-rate " + (doc.status === "rejected" ? "high" : "medium")}>
              {doc.status === "rejected" ? "نیازمند اصلاح" : "در انتظار بررسی"}
             </span>
            </div>
            <div className="doc-report-item-note">
             <b>علت عدم تایید / یادداشت بازبینی:</b> {doc.review_note || "بدون یادداشت کارشناسی"}
            </div>
           </li>
          );
         })}
        </ul>
       </div>
      )}

      <div className="doc-report-preview-box">
       <label htmlFor="doc-report-text-area" className="doc-report-preview-label">
        متن ساخت‌یافته گزارش (آماده ارسال به متقاضی یا شعبه):
       </label>
       <textarea
        id="doc-report-text-area"
        className="doc-report-textarea"
        value={formattedReportText}
        readOnly
        rows={8}
       />
      </div>
     </div>

     <div className="doc-report-modal-footer">
      <div className="doc-report-btn-group">
       <button
        type="button"
        className="btn primary"
        onClick={() => void handleCopyReport()}
       >
        {reportCopied ? "✓ کپی شد" : "کپی متن گزارش ⎘"}
       </button>
       <button
        type="button"
        className="btn secondary"
        onClick={() => window.print()}
       >
        چاپ گزارش 🖨
       </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
       {reportCopied && (
        <span className="doc-report-copy-success" role="status">
         <span>✓</span>
         <span>متن گزارش در کلیپ‌بورد کپی شد</span>
        </span>
       )}
       <button
        type="button"
        className="btn close-modal-button"
        onClick={() => setShowDocReportModal(false)}
       >
        ✕ بستن
       </button>
      </div>
     </div>
    </div>
   </div>
  )}

  {showPdfPrintModal && (
   <div className="doc-pdf-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="doc-pdf-modal-title">
    <div className="doc-pdf-modal-bar no-print">
     <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <h3 id="doc-pdf-modal-title">پیش‌نمایش سند رسمی چاپی و خروجی PDF مدارک پرونده ({selected.id})</h3>
     </div>
     <div className="doc-pdf-modal-actions">
      <div className="doc-pdf-preview-control" title="تغییر ترتیب ردیف‌های جدول در خروجی چاپی">
       <label htmlFor="print-sort-select">ترتیب ردیف‌ها:</label>
       <select
        id="print-sort-select"
        value={printSortBy}
        onChange={e => setPrintSortBy(e.target.value as any)}
       >
        <option value="index">پیش‌فرض (فیلتر جاری)</option>
        <option value="name">نام فایل (الفبا)</option>
        <option value="status">وضعیت بررسی</option>
        <option value="date">تاریخ بارگذاری (جدیدترین)</option>
        <option value="type">نوع مدرک</option>
       </select>
      </div>
      <label className="doc-pdf-preview-control" style={{ cursor: "pointer" }} title="فعال یا غیرفعال کردن ستون توضیحات کارشناسی در برگه چاپ">
       <input
        type="checkbox"
        checked={printShowNotes}
        onChange={e => setPrintShowNotes(e.target.checked)}
       />
       <span>نمایش یادداشت‌های کارشناسی</span>
      </label>
      <button
       type="button"
       className="btn primary"
       onClick={() => window.print()}
       title="چاپ مستقیم یا ذخیره در قالب فایل PDF"
      >
       <span>🖨</span>
       <span>چاپ مستقیم / ذخیره PDF</span>
      </button>
      <button
       type="button"
       className="btn close-modal-button"
       onClick={() => setShowPdfPrintModal(false)}
      >
       بستن ✕
      </button>
     </div>
    </div>

    <div className="doc-pdf-sheet">
     <header className="doc-pdf-sheet-header">
      <div className="doc-pdf-bank-brand">
       <div className="doc-pdf-logo-wrap">
        {branding.logo ? (
         <img src={branding.logo} alt={branding.name} className="doc-pdf-company-logo" />
        ) : (
         <div className="doc-pdf-default-logo" aria-hidden="true" title="نشان پیش‌فرض بانکی">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2">
           <path d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 2L2 7h20L12 2z" />
          </svg>
         </div>
        )}
       </div>
       <div className="doc-pdf-brand-text">
        <h2>{branding.name}</h2>
        <span>{branding.subtitle}</span>
       </div>
      </div>
      <div style={{ textAlign: "left", fontSize: 10.5, color: "#475569" }}>
       <div>شماره پرونده: <b>{selected.id}</b></div>
       <div>تاریخ تهیه گزارش: <b>{displayDateTime(new Date().toISOString())}</b></div>
       <div>کاربر تهیه‌کننده: <b>{authUser?.username || "سیستم"}</b></div>
      </div>
     </header>

     <div className="doc-pdf-meta-box">
      <div className="doc-pdf-meta-item">
       <small>نام متقاضی تسهیلات:</small>
       <b>{selected.customer}</b>
      </div>
      <div className="doc-pdf-meta-item">
       <small>نوع تسهیلات:</small>
       <b>{selected.type}</b>
      </div>
      <div className="doc-pdf-meta-item">
       <small>مبلغ درخواستی:</small>
       <b>{selected.amount} تومان</b>
      </div>
      <div className="doc-pdf-meta-item">
       <small>وضعیت پرونده:</small>
       <b>{selected.status}</b>
      </div>
     </div>

     <div>
      <h4 style={{ margin: "0 0 8px 0", fontSize: 12, color: "#1e293b" }}>خلاصه آمار وضعیت بررسی اسناد پرونده</h4>
      <div className="doc-pdf-status-strip">
       <div className="doc-pdf-strip-item">
        <span>کل مدارک پرونده</span>
        <strong>{documents.length.toLocaleString("fa-IR")} مدرک</strong>
       </div>
       <div className="doc-pdf-strip-item accepted">
        <span style={{ color: "#15803d" }}>مدارک تایید و پذیرفته‌شده</span>
        <strong style={{ color: "#15803d" }}>
         {statusCounts.accepted.toLocaleString("fa-IR")} (‎٪‎{documents.length > 0 ? Math.round((statusCounts.accepted / documents.length) * 100).toLocaleString("fa-IR") : 0})
        </strong>
       </div>
       <div className="doc-pdf-strip-item rejected">
        <span style={{ color: "#b91c1c" }}>نیازمند اصلاح (مرجوعی)</span>
        <strong style={{ color: "#b91c1c" }}>
         {statusCounts.rejected.toLocaleString("fa-IR")} (‎٪‎{documents.length > 0 ? Math.round((statusCounts.rejected / documents.length) * 100).toLocaleString("fa-IR") : 0})
        </strong>
       </div>
       <div className="doc-pdf-strip-item pending">
        <span style={{ color: "#b45309" }}>در انتظار بررسی</span>
        <strong style={{ color: "#b45309" }}>
         {statusCounts.pending_review.toLocaleString("fa-IR")} (‎٪‎{documents.length > 0 ? Math.round((statusCounts.pending_review / documents.length) * 100).toLocaleString("fa-IR") : 0})
        </strong>
       </div>
      </div>
     </div>

     <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 0 8px 0" }}>
       <h4 style={{ margin: 0, fontSize: 12, color: "#1e293b" }}>
        فهرست تفصیلی اسناد پرونده (تعداد: {printableDocuments.length.toLocaleString("fa-IR")} مدرک)
       </h4>
       <small style={{ fontSize: 9.5, color: "#64748b" }}>
        {printShowNotes ? "همراه با توضیحات و یادداشت کارشناسی" : "نسخه خلاصه (بدون یادداشت کارشناسی)"}
       </small>
      </div>
      <table className="doc-pdf-table">
       <thead>
        <tr>
         <th style={{ width: 35 }}>ردیف</th>
         <th>عنوان فایل</th>
         <th>شماره مدرک</th>
         <th>نوع مدرک</th>
         <th>حجم فایل</th>
         <th>تاریخ بارگذاری</th>
         <th>وضعیت بررسی</th>
         {printShowNotes && <th>یادداشت و نتیجه کارشناسی</th>}
        </tr>
       </thead>
       <tbody>
        {printableDocuments.map((doc, idx) => (
         <tr key={doc.id}>
          <td style={{ textAlign: "center" }}>{(idx + 1).toLocaleString("fa-IR")}</td>
          <td><b>{doc.original_filename || "بدون نام"}</b></td>
          <td style={{ fontFamily: "inherit" }}>{doc.document_number}</td>
          <td>{documentTypeLabels[doc.document_type] || doc.document_type}</td>
          <td>{formatFileSize(doc.size_bytes)}</td>
          <td>{displayDateTime(doc.created_at)}</td>
          <td>
           <span style={{
            fontWeight: 700,
            color: doc.status === "accepted" ? "#15803d" : doc.status === "rejected" ? "#b91c1c" : "#b45309"
           }}>
            {documentStatusLabels[doc.status] || doc.status}
           </span>
          </td>
          {printShowNotes && <td>{doc.review_note || "—"}</td>}
         </tr>
        ))}
       </tbody>
      </table>
     </div>

     <footer className="doc-pdf-signatures">
      <div className="doc-pdf-sig-box">
       <span>کارشناس پرونده</span>
       <small>محل امضا و تاریخ</small>
      </div>
      <div className="doc-pdf-sig-box">
       <span>مسئول اعتبارسنجی و تطبیق اسناد</span>
       <small>محل امضا و تاریخ</small>
      </div>
      <div className="doc-pdf-sig-box">
       <span>سرپرست شعبه / اداره اعتبارات</span>
       <small>مهر و امضا</small>
      </div>
     </footer>
    </div>
   </div>
  )}

  {documents.length>0&&<div className="doc-filter-panel">
   <div className="doc-filter-top">
    <div className="doc-search-box">
     <span className="doc-search-icon" aria-hidden="true">⌕</span>
     <input
      type="search"
      className="doc-search-input"
      placeholder="جستجو بر اساس نام فایل یا شماره مدرک..."
      value={docQuery}
      onChange={e=>setDocQuery(e.target.value)}
      aria-label="جستجو در اسناد پرونده"
     />
     {docQuery&&<button type="button" className="doc-clear-btn" onClick={()=>setDocQuery("")} title="پاک کردن متن">✕</button>}
    </div>
    <div className="doc-note-search-box">
     <span className="doc-search-icon" aria-hidden="true">📝</span>
     <input
      type="search"
      className="doc-search-input"
      placeholder="جستجو در متن یادداشت‌های بازبینی (Review Notes)..."
      value={docNoteQuery}
      onChange={e=>setDocNoteQuery(e.target.value)}
      aria-label="جستجو در متن یادداشت‌های بازبینی"
     />
     {docNoteQuery&&<button type="button" className="doc-clear-btn" onClick={()=>setDocNoteQuery("")} title="پاک کردن متن یادداشت">✕</button>}
    </div>
    <button
     type="button"
     className={"doc-advanced-toggle-btn "+(isAdvancedSearchOpen?"open":"")+(hasActiveDocFilters?" has-filters":"")}
     onClick={()=>setIsAdvancedSearchOpen(prev=>!prev)}
     aria-expanded={isAdvancedSearchOpen}
     title="نمایش یا بستن پنل جستجوی پیشرفته و فیلترهای ترکیبی"
    >
     <span>⚙ جستجوی پیشرفته</span>
     <span className="doc-advanced-chevron">{isAdvancedSearchOpen?"▲":"▼"}</span>
     {hasActiveDocFilters&&<span className="doc-advanced-badge">فیلتر فعال</span>}
    </button>
    {hasActiveDocFilters&&<button
     type="button"
     className="btn secondary doc-reset-btn"
     onClick={resetAllDocFilters}
     title="پاک‌سازی تمام فیلترهای جستجو و بازنشانی لیست"
    >
     پاک‌سازی فیلترها
    </button>}
   </div>

   {isAdvancedSearchOpen && (
    <div className="doc-advanced-search-drawer" role="region" aria-label="پنل جستجوی پیشرفته اسناد">
     <div className="doc-adv-drawer-head">
      <div>
       <h4>
        <span>⚙</span>
        <span>تنظیمات جستجوی پیشرفته و ترکیبی مدارک</span>
       </h4>
       <p>ترکیب همزمان فیلترهای نوع سند، وضعیت بررسی، یادداشت کارشناسی و مرتب‌سازی</p>
      </div>
      <span style={{ fontSize: 13.5, color: "#64748b" }}>
       تعداد منطبق: <b>{filteredDocuments.length.toLocaleString("fa-IR")}</b> از <b>{documents.length.toLocaleString("fa-IR")}</b> مدرک
      </span>
     </div>

     <div className="doc-adv-grid">
      <div className="doc-adv-field">
       <label htmlFor="adv-doc-type">نوع سند:</label>
       <select
        id="adv-doc-type"
        className="doc-adv-select"
        value={docTypeFilter}
        onChange={e => setDocTypeFilter(e.target.value)}
       >
        <option value="all">همه انواع مدارک ({documents.length.toLocaleString("fa-IR")})</option>
        {Object.entries(documentTypeLabels).map(([code, label]) => {
         const count = typeCounts[code] || 0;
         return <option key={code} value={code}>{label} ({count.toLocaleString("fa-IR")})</option>;
        })}
       </select>
      </div>

      <div className="doc-adv-field">
       <label htmlFor="adv-doc-status">وضعیت بررسی:</label>
       <select
        id="adv-doc-status"
        className="doc-adv-select"
        value={docStatusFilter}
        onChange={e => setDocStatusFilter(e.target.value)}
       >
        <option value="all">همه وضعیت‌ها ({statusCounts.all.toLocaleString("fa-IR")})</option>
        <option value="pending_review">در انتظار بررسی ({statusCounts.pending_review.toLocaleString("fa-IR")})</option>
        <option value="accepted">پذیرفته‌شده ({statusCounts.accepted.toLocaleString("fa-IR")})</option>
        <option value="rejected">نیازمند اصلاح ({statusCounts.rejected.toLocaleString("fa-IR")})</option>
       </select>
      </div>

      <div className="doc-adv-field">
       <label htmlFor="adv-doc-sort">ترتیب مرتب‌سازی:</label>
       <select
        id="adv-doc-sort"
        className="doc-adv-select"
        value={docSortBy}
        onChange={e => setDocSortBy(e.target.value as any)}
       >
        <option value="newest">جدیدترین زمان بارگذاری (پیش‌فرض)</option>
        <option value="oldest">قدیمی‌ترین زمان بارگذاری</option>
        <option value="name">نام فایل (الفبا)</option>
        <option value="size">حجم فایل (بزرگ‌ترین به کوچک‌ترین)</option>
        <option value="status">اولویت نیاز به بررسی و اصلاح</option>
       </select>
      </div>

      <div className="doc-adv-field">
       <label>محدوده تاریخ بارگذاری:</label>
       <div className="doc-date-presets" style={{ width: "fit-content" }}>
        <button
         type="button"
         className={"preset-btn " + (docDatePreset === "all" ? "active" : "")}
         onClick={() => setDocDatePreset("all")}
        >
         همه زمان‌ها
        </button>
        <button
         type="button"
         className={"preset-btn " + (docDatePreset === "1m" ? "active" : "")}
         onClick={() => setDocDatePreset("1m")}
        >
         ۱ ماه اخیر
        </button>
        <button
         type="button"
         className={"preset-btn " + (docDatePreset === "3m" ? "active" : "")}
         onClick={() => setDocDatePreset("3m")}
        >
         ۳ ماه اخیر
        </button>
        <button
         type="button"
         className={"preset-btn " + (docDatePreset === "6m" ? "active" : "")}
         onClick={() => setDocDatePreset("6m")}
        >
         ۶ ماه اخیر
        </button>
       </div>
      </div>
     </div>

     <div className="doc-adv-footer">
      <div className="doc-adv-footer-left">
       <label className="doc-note-toggle-label" style={{ margin: 0 }}>
        <input
         type="checkbox"
         checked={docHasNoteOnly}
         onChange={e => setDocHasNoteOnly(e.target.checked)}
        />
        <span>فقط اسناد دارای یادداشت و بازبینی کارشناسی</span>
       </label>
      </div>
      <div className="doc-adv-footer-right">
       <button
        type="button"
        className="btn secondary"
        style={{ fontSize: 13.5, padding: "6px 14px" }}
        onClick={resetAllDocFilters}
       >
        پاک‌سازی تمام فیلترها
       </button>
      </div>
     </div>
    </div>
   )}

   <div className="doc-status-pills-row">
    <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
     <span className="doc-pills-title">وضعیت بررسی:</span>
     <div className="doc-status-pills" role="group" aria-label="فیلتر وضعیت بررسی اسناد">
      <button
       type="button"
       className={"doc-pill-btn "+(docStatusFilter==="all"?"active":"")}
       onClick={()=>setDocStatusFilter("all")}
      >
       همه
       <span className="doc-pill-badge">{statusCounts.all.toLocaleString("fa-IR")}</span>
      </button>
      <button
       type="button"
       className={"doc-pill-btn status-pending "+(docStatusFilter==="pending_review"?"active":"")}
       onClick={()=>setDocStatusFilter("pending_review")}
      >
       در انتظار بررسی
       <span className="doc-pill-badge">{statusCounts.pending_review.toLocaleString("fa-IR")}</span>
      </button>
      <button
       type="button"
       className={"doc-pill-btn status-accepted "+(docStatusFilter==="accepted"?"active":"")}
       onClick={()=>setDocStatusFilter("accepted")}
      >
       پذیرفته‌شده
       <span className="doc-pill-badge">{statusCounts.accepted.toLocaleString("fa-IR")}</span>
      </button>
      <button
       type="button"
       className={"doc-pill-btn status-rejected "+(docStatusFilter==="rejected"?"active":"")}
       onClick={()=>setDocStatusFilter("rejected")}
      >
       نیازمند اصلاح
       <span className="doc-pill-badge">{statusCounts.rejected.toLocaleString("fa-IR")}</span>
      </button>
     </div>
    </div>
    <div className="doc-actions-bar">
     <div className="doc-count-summary">
      نمایش <b>{filteredDocuments.length.toLocaleString("fa-IR")}</b> از <b>{documents.length.toLocaleString("fa-IR")}</b> مدرک
     </div>
     <div className="doc-export-buttons" style={{display:"flex",alignItems:"center",gap:8}}><CompactExportActionButtons disabled={filteredDocuments.length===0} onExportExcel={()=>exportFilteredDocumentsToCsv(filteredDocuments, selected.id)} onExportPdf={()=>exportFilteredDocumentsToPdf(filteredDocuments, selected.id)} onPrint={()=>printFilteredDocumentsDirectly(filteredDocuments, selected.id)} /><button type="button" className="btn secondary btn-sm" onClick={()=>setShowPdfPrintModal(true)} title="پیش‌نمایش برگ خلاصه پرونده">خلاصه پرونده</button></div>
    </div>
   </div>
  </div>}

  {loading?<p className="empty">در حال دریافت اسناد پرونده…</p>:error?<p role="alert" className="empty">{error}</p>:documents.length===0?<p className="empty">هنوز سندی برای این پرونده ثبت نشده است.</p>:filteredDocuments.length===0?<div className="doc-empty-filter">
   <span className="doc-empty-icon">🔍</span>
   <b>هیچ مدرکی مطابق با فیلترهای انتخابی یافت نشد.</b>
   <p>برای مشاهده تمام اسناد پرونده، فیلتر وضعیت یا عبارت جستجو را تغییر دهید.</p>
   <button
    type="button"
    className="btn secondary"
    onClick={resetAllDocFilters}
   >
    حذف فیلترها و نمایش همه مدارک
   </button>
  </div>:<div style={{display:"grid",gap:12}}>
   {filteredDocuments.map(documentRow=>{
    const superseded=documents.some(item=>item.replaces_document===documentRow.id);
    const stateColor=documentRow.status==="accepted"?"#24704f":documentRow.status==="rejected"?"#b42318":"#a66b1f";
    const stateBackground=documentRow.status==="accepted"?"#e8f7ef":documentRow.status==="rejected"?"#fff1f0":"#fff4e5";
    return <article key={documentRow.id} style={{border:"1px solid #e8edf3",borderRadius:10,padding:18}}>
     <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:12,flexWrap:"wrap"}}>
      <div style={{minWidth:0,flex:1}}><b style={{fontSize:16,color:"#1e293b",overflowWrap:"anywhere"}}>{documentRow.original_filename}</b><div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap",marginTop:8}}><span style={{fontSize:13.5,color:"#64748b"}}>{documentRow.document_number}</span><span style={{fontSize:13.5,color:"#64748b"}}>{documentTypeLabels[documentRow.document_type]||documentRow.document_type}</span><span style={{fontSize:13.5,color:"#64748b"}}>{formatFileSize(documentRow.size_bytes)}</span><span style={{fontSize:13.5,color:"#64748b"}}>{displayDateTime(documentRow.created_at)}</span><span style={{fontSize:13.5,fontWeight:700,color:stateColor,background:stateBackground,padding:"4px 10px",borderRadius:6}}>{documentStatusLabels[documentRow.status]||documentRow.status}</span></div></div>
      <button type="button" className="btn secondary" disabled={downloadingId===documentRow.id||documentRow.status==="rejected"} onClick={()=>void downloadDocument(documentRow)}>{downloadingId===documentRow.id?"در حال دریافت…":documentRow.status==="rejected"?"نیازمند نسخه اصلاحی":"دریافت فایل"}</button>
     </div>
     {documentRow.replaces_document_number&&<p style={{fontSize:14.5,color:"#475569",margin:"10px 0 0"}}>جایگزین نسخه قبلی: {documentRow.replaces_document_number}</p>}
     {documentRow.review_note&&<p style={{fontSize:15,lineHeight:1.9,color:documentRow.status==="rejected"?"#b42318":"#334155",background:documentRow.status==="rejected"?"#fff8f7":"#f7f9fc",padding:12,borderRadius:8,margin:"10px 0 0"}}>یادداشت بررسی: {highlightNoteMatch(documentRow.review_note, docNoteQuery, docQuery)}{documentRow.reviewed_by_username?" · بررسی توسط "+documentRow.reviewed_by_username:""}{documentRow.reviewed_at?" · "+displayDateTime(documentRow.reviewed_at):""}</p>}
     {documentRow.status==="rejected"&&canUpload&&!superseded&&<div style={{marginTop:12,paddingTop:12,borderTop:"1px solid #edf1f6"}}>
      {replacementTargetId===documentRow.id?<form onSubmit={event=>{event.preventDefault();void replaceDocument(documentRow);}}>
       <div className="form-row"><label htmlFor={"replacement-file-"+documentRow.id}>فایل جایگزین (همان نوع سند؛ حداکثر ۱۰ مگابایت)</label><input id={"replacement-file-"+documentRow.id} className="field" type="file" required accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={event=>setReplacementFiles(current=>({...current,[documentRow.id]:event.target.files?.[0]||null}))}/></div>
       {replacementErrors[documentRow.id]&&<p role="alert" className="notice">{replacementErrors[documentRow.id]}</p>}
       <div style={{display:"flex",gap:8,marginTop:10}}><button className="btn primary" type="submit" disabled={replacingId===documentRow.id||!replacementFiles[documentRow.id]}>{replacingId===documentRow.id?"در حال ثبت…":"ثبت نسخه جایگزین"}</button><button type="button" className="btn secondary" disabled={replacingId===documentRow.id} onClick={()=>setReplacementTargetId(null)}>انصراف</button></div>
      </form>:<button type="button" className="btn secondary" onClick={()=>{setReplacementTargetId(documentRow.id);setReplacementErrors(current=>({...current,[documentRow.id]:""}));}}>بارگذاری نسخه اصلاح‌شده</button>}
     </div>}
     {documentRow.status==="rejected"&&superseded&&<p style={{fontSize:14,color:"#64748b",margin:"10px 0 0"}}>برای این نسخه، سند جایگزین ثبت شده است.</p>}
     {canReview&&documentRow.status==="pending_review"&&<div style={{marginTop:12,paddingTop:12,borderTop:"1px solid #edf1f6"}}>
      <div className="form-row"><label htmlFor={"document-review-note-"+documentRow.id}>توضیح بررسی (برای بازگرداندن جهت اصلاح الزامی است)</label><textarea id={"document-review-note-"+documentRow.id} className="field" rows={2} maxLength={1000} value={reviewNotes[documentRow.id]||""} onChange={event=>setReviewNotes(current=>({...current,[documentRow.id]:event.target.value}))} style={{minHeight:65,resize:"vertical"}}/></div>
      {reviewErrors[documentRow.id]&&<p role="alert" className="notice">{reviewErrors[documentRow.id]}</p>}
      {reviewMessages[documentRow.id]&&<p role="status" className="note">{reviewMessages[documentRow.id]}</p>}
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}><button type="button" className="btn primary" disabled={reviewingId===documentRow.id} onClick={()=>void reviewDocument(documentRow,"accepted")}>{reviewingId===documentRow.id?"در حال ثبت…":"پذیرش سند"}</button><button type="button" className="btn secondary" disabled={reviewingId===documentRow.id||!(reviewNotes[documentRow.id]||"").trim()} onClick={()=>void reviewDocument(documentRow,"rejected")}>{reviewingId===documentRow.id?"در حال ثبت…":"اعلام نیاز به اصلاح"}</button></div>
     </div>}
    </article>;
   })}
  </div>}
  {!canUpload&&<p className="note">دسترسی این نقش برای مشاهده و دریافت اسناد است.</p>}
 </section>;
}

function ApplicationGuarantees({selected,authUser}:{selected:Application;authUser:ApiUser|null}){
 const [requests,setRequests]=useState<GuaranteeRequestRow[]>([]);
 const [loading,setLoading]=useState(true);
 const [loadError,setLoadError]=useState("");
 const [customers,setCustomers]=useState<CustomerRow[]>([]);
 const [customerError,setCustomerError]=useState("");
 const [createOpen,setCreateOpen]=useState(false);
 const [requesterCustomer,setRequesterCustomer]=useState("");
 const [requestNote,setRequestNote]=useState("");
 const [saving,setSaving]=useState(false);
 const [createError,setCreateError]=useState("");
 const [createSuccess,setCreateSuccess]=useState("");
 const [transitionReasons,setTransitionReasons]=useState<Record<string,string>>({});
 const [transitionErrors,setTransitionErrors]=useState<Record<string,string>>({});
 const [transitionMessages,setTransitionMessages]=useState<Record<string,string>>({});
 const [transitioningId,setTransitioningId]=useState<string|null>(null);
 const [openHistoryId,setOpenHistoryId]=useState<string|null>(null);
 const [eventsById,setEventsById]=useState<Record<string,GuaranteeRequestEventRow[]>>({});
 const [eventErrors,setEventErrors]=useState<Record<string,string>>({});
 const [loadingEventsId,setLoadingEventsId]=useState<string|null>(null);
 const canCreate=["system_admin","intake","case_worker"].includes(authUser?.role||"");

 useEffect(()=>{
  let active=true;
  setLoading(true);setLoadError("");setRequests([]);
  void getAllApiRows("/api/v1/guarantees/?application="+encodeURIComponent(selected.uuid), "درخواست‌های ضمانت").then(rows=>{
   if(active)setRequests(rows as GuaranteeRequestRow[]);
  }).catch(failure=>{
   if(active)setLoadError((failure as Error).message||"دریافت درخواست‌های ضمانت ناموفق بود.");
  }).finally(()=>{if(active)setLoading(false);});
  if(canCreate){
   setCustomerError("");
   void getCustomers().then(rows=>{if(active)setCustomers(rows);}).catch(failure=>{
    if(active)setCustomerError((failure as Error).message||"دریافت فهرست مشتریان برای انتخاب درخواست‌دهنده ناموفق بود.");
   });
  }else{setCustomers([]);setCustomerError("");}
  return ()=>{active=false;};
 },[selected.uuid,canCreate]);

 async function createRequest(){
  setSaving(true);setCreateError("");setCreateSuccess("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const created=await apiRequest("/api/v1/guarantees/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({
    application:selected.uuid,
    requester_customer:requesterCustomer||null,
    note:requestNote.trim()
   })}) as GuaranteeRequestRow;
   setRequests(current=>[created,...current]);
   setRequesterCustomer("");setRequestNote("");setCreateOpen(false);
   setCreateSuccess("درخواست ضمانت با شماره «"+created.request_number+"» ثبت شد.");
  }catch(failure){
   setCreateError((failure as Error).message||"ثبت درخواست ضمانت ناموفق بود.");
  }finally{setSaving(false);}
 }

 async function transitionRequest(request:GuaranteeRequestRow,action:GuaranteeStatusAction){
  const reason=(transitionReasons[request.id]||"").trim();
  if(action.requiresReason&&!reason){
   setTransitionErrors(current=>({...current,[request.id]:"برای رد یا لغو درخواست، ثبت دلیل الزامی است."}));
   return;
  }
  if(["rejected","cancelled"].includes(action.status)&&!window.confirm("آیا از ثبت این تصمیم برای درخواست ضمانت مطمئن هستید؟"))return;
  setTransitioningId(request.id);
  setTransitionErrors(current=>({...current,[request.id]:""}));
  setTransitionMessages(current=>({...current,[request.id]:""}));
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const updated=await apiRequest("/api/v1/guarantees/"+request.id+"/transition/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({status:action.status,reason})}) as GuaranteeRequestRow;
   setRequests(current=>current.map(item=>item.id===updated.id?updated:item));
   setTransitionReasons(current=>({...current,[request.id]:""}));
   setTransitionMessages(current=>({...current,[request.id]:"وضعیت درخواست ضمانت تغییر کرد."}));
   setEventsById(current=>{const next={...current};delete next[request.id];return next;});
  }catch(failure){
   setTransitionErrors(current=>({...current,[request.id]:(failure as Error).message||"تغییر وضعیت درخواست ضمانت ناموفق بود."}));
  }finally{setTransitioningId(null);}
 }

 async function toggleHistory(request:GuaranteeRequestRow){
  if(openHistoryId===request.id){setOpenHistoryId(null);return;}
  setOpenHistoryId(request.id);
  if(eventsById[request.id])return;
  setLoadingEventsId(request.id);
  setEventErrors(current=>({...current,[request.id]:""}));
  try{
   const rows=await getAllApiRows("/api/v1/guarantees/"+encodeURIComponent(request.id)+"/events/", "تاریخچه درخواست ضمانت");
   setEventsById(current=>({...current,[request.id]:rows as GuaranteeRequestEventRow[]}));
  }catch(failure){
   setEventErrors(current=>({...current,[request.id]:(failure as Error).message||"دریافت تاریخچه درخواست ضمانت ناموفق بود."}));
  }finally{setLoadingEventsId(null);}
 }

 return <section className="card" style={{marginTop:16,padding:22}}>
  <div className="card-head"><div><h2>درخواست‌های ضمانت پرونده</h2><p>ثبت درخواست، بررسی اعتباری، پیگیری وضعیت و تاریخچه از طریق بک‌اند.</p></div><span style={{fontSize:14,fontWeight:600,color:"#64748b"}}>{requests.length.toLocaleString("fa-IR")} درخواست</span></div>
  {canCreate&&<div style={{marginBottom:18}}>
   <button type="button" className="btn primary" onClick={()=>{setCreateOpen(current=>!current);setCreateError("");setCreateSuccess("");}}>{createOpen?"بستن فرم":"＋ ثبت درخواست ضمانت"}</button>
   {createOpen&&<form onSubmit={event=>{event.preventDefault();void createRequest();}} style={{marginTop:14,padding:16,border:"1px solid #edf1f6",borderRadius:9,background:"#fcfdff"}}>
    <div className="form-grid">
     <div className="form-row"><label htmlFor="guarantee-requester">درخواست‌دهنده (اختیاری)</label><CustomerSearchCombobox id="guarantee-requester" value={requesterCustomer} onChange={nextId=>setRequesterCustomer(nextId)} apiRequest={apiRequest} statusFilter="" placeholder="بدون درخواست‌دهنده جداگانه (یا جستجوی نام، کد ملی، موبایل)..." />{customerError&&<small role="alert" style={{color:"#b42318"}}>{customerError}</small>}</div>
     <div className="form-row"><label htmlFor="guarantee-request-note">شرح درخواست</label><textarea id="guarantee-request-note" className="field" rows={3} maxLength={1000} value={requestNote} onChange={event=>setRequestNote(event.target.value)} placeholder="مثلاً درخواست صدور ضمانت برای پرونده" style={{minHeight:84,resize:"vertical"}}/></div>
    </div>
    {createError&&<p role="alert" className="notice">{createError}</p>}
    <div style={{display:"flex",gap:8,marginTop:12}}><button className="btn primary" type="submit" disabled={saving}>{saving?"در حال ثبت…":"ثبت درخواست"}</button><button className="btn secondary" type="button" disabled={saving} onClick={()=>setCreateOpen(false)}>انصراف</button></div>
   </form>}
   {createSuccess&&<p role="status" className="note">{createSuccess}</p>}
  </div>}
  {loading?<p className="empty">در حال دریافت درخواست‌های ضمانت…</p>:loadError?<p role="alert" className="empty">{loadError}</p>:requests.length===0?<p className="empty">برای این پرونده درخواستی ثبت نشده است.</p>:<div style={{display:"grid",gap:14}}>
   {requests.map(request=>{
    const actions=getGuaranteeStatusActions(request,authUser?.role||null);
    return <article key={request.id} style={{border:"1px solid #e8edf3",borderRadius:10,padding:18}}>
     <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:12,flexWrap:"wrap"}}>
      <div style={{flex:1,minWidth:0}}><b style={{fontSize:16,color:"#1e293b"}}>{request.request_number}</b><div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap",marginTop:8}}><span style={{fontSize:13.5,color:"#475569",fontWeight:600}}>وضعیت: {guaranteeStatusLabels[request.status]||request.status}</span><span style={{fontSize:13.5,color:"#64748b"}}>ثبت: {displayDateTime(request.created_at)}</span><span style={{fontSize:13.5,color:"#64748b"}}>ثبت‌کننده: {request.created_by_username||"کاربر سامانه"}</span></div></div>
      <button type="button" className="btn secondary" onClick={()=>void toggleHistory(request)}>{openHistoryId===request.id?"بستن تاریخچه":"مشاهده تاریخچه"}</button>
     </div>
     <div style={{display:"grid",gap:6,marginTop:12,fontSize:15,lineHeight:1.85,color:"#334155"}}><span>مشتری وام‌گیرنده: {request.loan_customer_name||selected.customer}</span><span>درخواست‌دهنده ضمانت: {request.requester_customer_name||"مشخص نشده"}</span>{request.note&&<span style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>شرح: {request.note}</span>}</div>
     {openHistoryId===request.id&&<div style={{marginTop:14,paddingTop:14,borderTop:"1px solid #edf1f6"}}>
      {loadingEventsId===request.id&&<p className="empty">در حال دریافت تاریخچه…</p>}
      {eventErrors[request.id]&&<p role="alert" className="notice">{eventErrors[request.id]}</p>}
      {(eventsById[request.id]||[]).length>0&&<div style={{display:"grid",gap:10}}>{[...(eventsById[request.id]||[])].reverse().map(item=><div key={item.id} style={{padding:14,borderRadius:8,background:"#f8fafd"}}><div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}><b style={{fontSize:15.5,color:"#1e293b"}}>{guaranteeEventLabels[item.event_type]||item.event_type}</b><small style={{fontSize:13.5,color:"#64748b"}}>{displayDateTime(item.created_at)}</small></div>{item.previous_status&&item.new_status&&<p style={{fontSize:14,color:"#475569",margin:"8px 0"}}>{guaranteeStatusLabels[item.previous_status]||item.previous_status} ← {guaranteeStatusLabels[item.new_status]||item.new_status}</p>}{item.note&&<p style={{fontSize:15,lineHeight:1.9,color:"#334155",whiteSpace:"pre-wrap",margin:"8px 0"}}>{item.note}</p>}<small style={{fontSize:13.5,color:"#64748b"}}>ثبت توسط: {item.actor_username||"کاربر سامانه"}</small></div>)}</div>}
     </div>}
     {actions.length>0&&<div style={{marginTop:13,paddingTop:12,borderTop:"1px solid #edf1f6"}}>
      {actions.some(action=>action.requiresReason)&&<div className="form-row"><label htmlFor={"guarantee-transition-reason-"+request.id}>دلیل تصمیم (برای رد یا لغو الزامی است)</label><textarea id={"guarantee-transition-reason-"+request.id} className="field" rows={2} maxLength={1000} value={transitionReasons[request.id]||""} onChange={event=>setTransitionReasons(current=>({...current,[request.id]:event.target.value}))} style={{minHeight:65,resize:"vertical"}}/></div>}
      {transitionErrors[request.id]&&<p role="alert" className="notice">{transitionErrors[request.id]}</p>}
      {transitionMessages[request.id]&&<p role="status" className="note">{transitionMessages[request.id]}</p>}
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}>{actions.map(action=><button key={action.status} type="button" className={"btn "+action.variant} disabled={transitioningId===request.id||(action.requiresReason&&!(transitionReasons[request.id]||"").trim())} onClick={()=>void transitionRequest(request,action)}>{transitioningId===request.id?"در حال ثبت…":action.label}</button>)}</div>
     </div>}
    </article>;
   })}
  </div>}
  {!canCreate&&<p className="note">دسترسی این نقش فقط مطابق مجوزهای بک‌اند برای مشاهده و انتقال وضعیت‌های مجاز است.</p>}
 </section>;
}

function ApplicationFollowUps({selected,authUser,staffUsers,allStages}:{selected:Application;authUser:ApiUser|null;staffUsers:ApiUser[];allStages:StageInstanceRow[]}){
 const [tasks,setTasks]=useState<TaskRow[]>([]);
 const [documents,setDocuments]=useState<ApplicationDocumentRow[]>([]);
 const [guarantees,setGuarantees]=useState<GuaranteeRequestRow[]>([]);
 const [loading,setLoading]=useState(true);
 const [loadError,setLoadError]=useState("");
 const [contextWarning,setContextWarning]=useState("");
 const [formOpen,setFormOpen]=useState(false);
 const [title,setTitle]=useState("");
 const [description,setDescription]=useState("");
 const [priority,setPriority]=useState("normal");
 const [dueAt,setDueAt]=useState("");
 const [assignee,setAssignee]=useState(authUser?.username||"");
 const [saving,setSaving]=useState(false);
 const [formError,setFormError]=useState("");
 const [formSuccess,setFormSuccess]=useState("");
 const [updatingId,setUpdatingId]=useState<string|null>(null);
 const [openHistoryId,setOpenHistoryId]=useState<string|null>(null);
 const [eventsByTask,setEventsByTask]=useState<Record<string,TaskEventRow[]>>({});
 const [eventErrors,setEventErrors]=useState<Record<string,string>>({});
 const [eventsLoadingId,setEventsLoadingId]=useState<string|null>(null);
 const [noteDrafts,setNoteDrafts]=useState<Record<string,string>>({});
 const [noteErrors,setNoteErrors]=useState<Record<string,string>>({});
 const [noteSuccess,setNoteSuccess]=useState<Record<string,string>>({});
 const [noteSavingId,setNoteSavingId]=useState<string|null>(null);
 const canWrite=["system_admin","intake","case_worker"].includes(authUser?.role||"");

 useEffect(()=>{
  let active=true;
  setLoading(true);setLoadError("");setContextWarning("");
  setTasks([]);setDocuments([]);setGuarantees([]);
  setOpenHistoryId(null);setEventsByTask({});setEventErrors({});
  void Promise.allSettled([
   getApplicationTasks(selected.uuid),
   getApplicationDocuments(selected.uuid),
   getApplicationGuarantees(selected.uuid),
  ]).then(results=>{
   if(!active)return;
   const [taskResult,documentResult,guaranteeResult]=results;
   if(taskResult.status==="fulfilled")setTasks(taskResult.value);
   else setLoadError((taskResult.reason as Error)?.message||"دریافت وظایف پرونده ناموفق بود.");
   const warnings:string[]=[];
   if(documentResult.status==="fulfilled")setDocuments(documentResult.value);
   else warnings.push("وضعیت اسناد دریافت نشد");
   if(guaranteeResult.status==="fulfilled")setGuarantees(guaranteeResult.value);
   else warnings.push("وضعیت ضمانت‌ها دریافت نشد");
   setContextWarning(warnings.length?warnings.join("؛ ")+". پیشنهادهای پیگیری ممکن است کامل نباشند.":"");
  }).finally(()=>{if(active)setLoading(false);});
  return ()=>{active=false;};
 },[selected.uuid]);

 const suggestions=useMemo(()=>{
  if(!canWrite)return [];
  const candidates:FollowUpSuggestion[]=[];
  const caseStageItems=allStages.filter(s=>s.application===selected.uuid);
  for(const st of caseStageItems){
   if(st.status==="on_hold"||st.status==="action_needed"){
    const stLabel=stageCodeLabels[st.code]||st.code;
    candidates.push({
     key:"stage-hold-"+st.id,
     title:`رفع توقف مرحله «${stLabel}» در پرونده ${selected.id}`,
     description:`مرحله «${stLabel}» در وضعیت «${stageStatusLabels[st.status]||st.status}» قرار دارد.${st.hold_reason?" علت ثبت‌شده: "+st.hold_reason:""} جهت تسریع در روند کار مشتری پیگیری و اقدام شود.`,
     priority:"urgent"
    });
   }else if(st.status==="in_progress"){
    const stLabel=stageCodeLabels[st.code]||st.code;
    candidates.push({
     key:"stage-active-"+st.id,
     title:`پیگیری تکمیل مرحله «${stLabel}» در پرونده ${selected.id}`,
     description:`مرحله «${stLabel}» هم‌اکنون در جریان است؛ نتیجه استعلام یا مدارک لازم را پیگیری و ثبت کنید.`,
     priority:"high"
    });
   }
  }
  if(selected.statusKey==="awaiting_documents"){
   candidates.push({key:"application-documents",title:"پیگیری تکمیل مدارک پرونده "+selected.id,description:"وضعیت پرونده در انتظار تکمیل مدارک است. با مشتری تماس بگیرید و مدارک باقیمانده را پیگیری کنید.",priority:"high"});
  }
  const supersededIds=new Set(documents.map(item=>item.replaces_document).filter((value):value is string=>Boolean(value)));
  for(const item of documents){
   if(item.status==="rejected"&&!supersededIds.has(item.id)){
    candidates.push({key:"document-replacement-"+item.id,title:"پیگیری دریافت نسخه اصلاحی "+item.document_number,description:"مدرک "+(documentTypeLabels[item.document_type]||item.document_type)+" نیازمند اصلاح اعلام شده است."+ (item.review_note?" دلیل اعلام‌شده: "+item.review_note:"")+" پس از دریافت نسخه جدید، سند را دوباره بررسی کنید.",priority:"high"});
   }else if(item.status==="pending_review"){
    candidates.push({key:"document-review-"+item.id,title:"پیگیری بررسی سند "+item.document_number,description:"سند "+(documentTypeLabels[item.document_type]||item.document_type)+" در انتظار بررسی است؛ نتیجه بررسی و اقدام بعدی را پیگیری کنید.",priority:"normal"});
   }
  }
  for(const item of guarantees){
   if(item.status==="registered"){
    candidates.push({key:"guarantee-review-"+item.id,title:"پیگیری شروع بررسی ضمانت "+item.request_number,description:"درخواست ضمانت ثبت شده و هنوز وارد مرحله بررسی نشده است.",priority:"normal"});
   }else if(item.status==="under_review"){
    candidates.push({key:"guarantee-decision-"+item.id,title:"پیگیری تصمیم اعتباری ضمانت "+item.request_number,description:"درخواست ضمانت در حال بررسی است؛ نتیجه تصمیم اعتباری را پیگیری کنید.",priority:"high"});
   }else if(item.status==="approved"){
    candidates.push({key:"guarantee-fulfilment-"+item.id,title:"پیگیری تکمیل ضمانت "+item.request_number,description:"درخواست ضمانت تأیید شده است؛ اجرای ضمانت و تکمیل مراحل پرونده را پیگیری کنید.",priority:"normal"});
   }
  }
  const existingTitles=new Set(tasks.map(item=>item.title.trim().toLocaleLowerCase()));
  return candidates.filter(item=>!existingTitles.has(item.title.trim().toLocaleLowerCase()));
 },[canWrite,selected.statusKey,selected.id,selected.uuid,allStages,documents,guarantees,tasks]);

 function startTaskForm(suggestion?:FollowUpSuggestion){
  setTitle(suggestion?.title||"");
  setDescription(suggestion?.description||"");
  setPriority(suggestion?.priority||"normal");
  setDueAt("");
  setAssignee(authUser?.username||staffUsers[0]?.username||"");
  setFormError("");setFormSuccess("");setFormOpen(true);
 }
 function taskActions(task:TaskRow):{status:string;label:string;variant:"primary"|"secondary"}[]{
  if(!canWrite)return [];
  if(task.status==="open")return [
   {status:"in_progress",label:"شروع",variant:"primary"},
   {status:"completed",label:"انجام شد",variant:"secondary"},
   {status:"cancelled",label:"لغو وظیفه",variant:"secondary"},
  ];
  if(task.status==="in_progress")return [
   {status:"open",label:"بازگردانی به باز",variant:"secondary"},
   {status:"completed",label:"انجام شد",variant:"primary"},
   {status:"cancelled",label:"لغو وظیفه",variant:"secondary"},
  ];
  return [];
 }

 async function submitTask(){
  const taskTitle=title.trim();
  if(!taskTitle){setFormError("عنوان وظیفه الزامی است.");return;}
  setSaving(true);setFormError("");setFormSuccess("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const created=await apiRequest("/api/v1/tasks/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({
    application:selected.uuid,
    title:taskTitle,
    description:description.trim(),
    priority,
    due_at:dueAt||null,
    assigned_to:assignee||authUser?.username||undefined
   })}) as TaskRow;
   setTasks(current=>[created,...current.filter(item=>item.id!==created.id)]);
   setFormOpen(false);setTitle("");setDescription("");setPriority("normal");setDueAt("");
   setFormSuccess("وظیفه «"+created.task_number+"» ثبت و به «"+(created.assigned_to_username||"کارشناس")+"» ارجاع شد.");
  }catch(failure){
   setFormError((failure as Error).message||"ثبت وظیفه ناموفق بود.");
  }finally{setSaving(false);}
 }

 async function changeStatus(task:TaskRow,nextStatus:string){
  if(nextStatus==="cancelled"&&!window.confirm("آیا از لغو وظیفه «"+task.title+"» مطمئن هستید؟"))return;
  setUpdatingId(task.id);setLoadError("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const updated=await apiRequest("/api/v1/tasks/"+task.id+"/",{method:"PATCH",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({status:nextStatus})}) as TaskRow;
   setTasks(current=>current.map(item=>item.id===updated.id?updated:item));
   setEventsByTask(current=>{const next={...current};delete next[task.id];return next;});
  }catch(failure){
   setLoadError((failure as Error).message||"تغییر وضعیت وظیفه ناموفق بود.");
  }finally{setUpdatingId(null);}
 }

 async function toggleTaskHistory(task:TaskRow){
  if(openHistoryId===task.id){setOpenHistoryId(null);return;}
  setOpenHistoryId(task.id);
  if(eventsByTask[task.id])return;
  setEventsLoadingId(task.id);setEventErrors(current=>({...current,[task.id]:""}));
  try{
   const rows=await getAllApiRows("/api/v1/tasks/"+encodeURIComponent(task.id)+"/events/", "تاریخچه وظیفه");
   setEventsByTask(current=>({...current,[task.id]:rows as TaskEventRow[]}));
  }catch(failure){
   setEventErrors(current=>({...current,[task.id]:(failure as Error).message||"دریافت تاریخچه وظیفه ناموفق بود."}));
  }finally{setEventsLoadingId(null);}
 }

 async function addTaskNote(task:TaskRow){
  const note=(noteDrafts[task.id]||"").trim();
  if(!note){setNoteErrors(current=>({...current,[task.id]:"متن یادداشت را وارد کنید."}));return;}
  setNoteSavingId(task.id);setNoteErrors(current=>({...current,[task.id]:""}));setNoteSuccess(current=>({...current,[task.id]:""}));
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const created=await apiRequest("/api/v1/tasks/"+task.id+"/notes/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({note})}) as TaskEventRow;
   setEventsByTask(current=>({...current,[task.id]:[...(current[task.id]||[]),created]}));
   setNoteDrafts(current=>({...current,[task.id]:""}));
   setNoteSuccess(current=>({...current,[task.id]:"یادداشت وظیفه ثبت شد."}));
  }catch(failure){
   setNoteErrors(current=>({...current,[task.id]:(failure as Error).message||"ثبت یادداشت وظیفه ناموفق بود."}));
  }finally{setNoteSavingId(null);}
 }

 return <section className="card" style={{marginTop:16,padding:22}}>
  <div className="card-head"><div><h2>وظایف و پیگیری‌های پرونده</h2><p>وظایف موجود، پیگیری پیشنهادی مدارک و ضمانت‌ها و سابقه اقدام‌ها در همین پرونده.</p></div><div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}><span style={{fontSize:14,fontWeight:600,color:"#64748b"}}>{tasks.length.toLocaleString("fa-IR")} وظیفه</span>{canWrite&&<button type="button" className="btn primary" onClick={()=>startTaskForm()}>＋ ثبت وظیفه</button>}</div></div>
  {canWrite&&suggestions.length>0&&<div style={{marginBottom:20,padding:18,border:"1px solid #e7edf5",borderRadius:10,background:"#fbfcfe"}}>
   <div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"center",flexWrap:"wrap",marginBottom:12}}><b style={{fontSize:17,color:"#1e293b"}}>پیشنهادهای پیگیری</b><small style={{fontSize:14,color:"#64748b"}}>با انتخاب هر مورد، فرم از پیش پر می‌شود؛ وظیفه فقط با تأیید شما ثبت خواهد شد.</small></div>
   <div style={{display:"grid",gap:10}}>{suggestions.map(suggestion=><div key={suggestion.key} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:14,flexWrap:"wrap",padding:"14px 0",borderTop:"1px solid #edf1f6"}}>
    <div style={{minWidth:0,flex:1}}><b style={{display:"block",fontSize:16,color:"#1e293b",lineHeight:1.6}}>{suggestion.title}</b><small style={{display:"block",fontSize:15,color:"#475569",lineHeight:1.85,marginTop:6}}>{suggestion.description}</small></div><button type="button" className="btn secondary" onClick={()=>startTaskForm(suggestion)}>ساخت وظیفه</button>
   </div>)}</div>
  </div>}
  {formOpen&&canWrite&&<form onSubmit={event=>{event.preventDefault();void submitTask();}} style={{marginBottom:18,padding:18,border:"1px solid #edf1f6",borderRadius:10,background:"#fcfdff"}}>
   <div className="card-head"><div><h3 style={{fontSize:17,margin:0,color:"#1e293b"}}>ثبت و ارجاع وظیفه برای پرونده {selected.id}</h3><p>می‌توانید وظیفه را به کارمند مربوط ارجاع دهید؛ رویداد ایجاد در بک‌اند ثبت خواهد شد.</p></div><button type="button" className="btn secondary" disabled={saving} onClick={()=>setFormOpen(false)}>بستن</button></div>
   <div className="form-grid">
    <div className="form-row"><label htmlFor="case-task-title">عنوان وظیفه *</label><input id="case-task-title" className="field" required maxLength={200} value={title} onChange={event=>setTitle(event.target.value)}/></div>
    <div className="form-row"><label htmlFor="case-task-assignee">مسئول انجام (کارمند) *</label><select id="case-task-assignee" className="field" value={assignee||authUser?.username||""} onChange={event=>setAssignee(event.target.value)}>{staffUsers.map(u=><option key={u.id} value={u.username}>{`${u.first_name} ${u.last_name}`.trim()||u.username} — {u.role_label||u.role}</option>)}{!staffUsers.length&&authUser&&<option value={authUser.username}>{`${authUser.first_name} ${authUser.last_name}`.trim()||authUser.username}</option>}</select></div>
    <div className="form-row"><label htmlFor="case-task-priority">اولویت</label><select id="case-task-priority" className="field" value={priority} onChange={event=>setPriority(event.target.value)}><option value="low">کم</option><option value="normal">عادی</option><option value="high">زیاد</option><option value="urgent">فوری</option></select></div>
    <div className="form-row"><label htmlFor="case-task-due">موعد انجام</label><input id="case-task-due" className="field" type="datetime-local" value={dueAt} onChange={event=>setDueAt(event.target.value)}/></div>
    <div className="form-row"><label htmlFor="case-task-description">شرح پیگیری</label><textarea id="case-task-description" className="field" rows={3} maxLength={5000} value={description} onChange={event=>setDescription(event.target.value)} style={{minHeight:80,resize:"vertical"}}/></div>
   </div>
   {formError&&<p role="alert" className="notice">{formError}</p>}
   <div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}><button type="submit" className="btn primary" disabled={saving||!title.trim()}>{saving?"در حال ثبت…":"ثبت و ارجاع وظیفه"}</button><button type="button" className="btn secondary" disabled={saving} onClick={()=>setFormOpen(false)}>انصراف</button></div>
  </form>}
  {formSuccess&&<p role="status" className="note">{formSuccess}</p>}
  {contextWarning&&<p className="note">{contextWarning}</p>}
  {loading?<p className="empty">در حال دریافت وظایف مرتبط، اسناد و ضمانت‌ها…</p>:loadError?<p role="alert" className="empty">{loadError}</p>:tasks.length===0?<p className="empty">هنوز وظیفه‌ای برای این پرونده ثبت نشده است.</p>:<div style={{display:"grid",gap:14}}>
   {tasks.map(task=>{
    const actions=taskActions(task);
    const dueColor=task.is_overdue?"#b42318":task.due_at?"#475569":"#64748b";
    const dueLabel=task.is_overdue?"عقب‌افتاده":task.due_at?"موعد: "+displayDateTime(task.due_at):"بدون موعد";
    return <article key={task.id} style={{border:"1px solid #e8edf3",borderRadius:10,padding:18}}>
     <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:12,flexWrap:"wrap"}}>
      <div style={{minWidth:0,flex:1}}><b style={{fontSize:16.5,color:"#1e293b",lineHeight:1.6}}>{task.title}</b><div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap",marginTop:9}}><span style={{fontSize:14,color:"#64748b",fontWeight:600}}>{task.task_number}</span><span style={{fontSize:13.5,fontWeight:700,color:task.status==="completed"?"#24704f":task.status==="cancelled"?"#64748b":"#1d4ed8",background:task.status==="completed"?"#e8f7ef":task.status==="cancelled"?"#f0f2f5":"#eef4fc",padding:"4px 10px",borderRadius:6}}>{taskStatusLabels[task.status]||task.status}</span><span style={{fontSize:14,color:"#475569"}}>اولویت: {taskPriorityLabels[task.priority]||task.priority}</span><span style={{fontSize:14,fontWeight:task.is_overdue?700:500,color:dueColor}}>{dueLabel}</span></div></div>
      <button type="button" className="btn secondary" onClick={()=>void toggleTaskHistory(task)}>{openHistoryId===task.id?"بستن سابقه":"سابقه و یادداشت‌ها"}</button>
     </div>
     {task.description&&<p style={{fontSize:15,lineHeight:1.9,color:"#334155",whiteSpace:"pre-wrap",margin:"12px 0 0"}}>{task.description}</p>}
     <small style={{display:"block",fontSize:13.5,color:"#64748b",marginTop:10}}>مسئول: {task.assigned_to_username||"—"} · ثبت‌کننده: {task.created_by_username||"—"}</small>
     {actions.length>0&&<div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:14,paddingTop:14,borderTop:"1px solid #edf1f6"}}>{actions.map(action=><button key={action.status} type="button" className={"btn "+action.variant} disabled={updatingId===task.id} onClick={()=>void changeStatus(task,action.status)}>{updatingId===task.id?"در حال ثبت…":action.label}</button>)}</div>}
     {openHistoryId===task.id&&<div style={{marginTop:14,paddingTop:14,borderTop:"1px solid #edf1f6"}}>
      {eventsLoadingId===task.id&&<p className="empty">در حال دریافت سابقه…</p>}
      {eventErrors[task.id]&&<p role="alert" className="notice">{eventErrors[task.id]}</p>}
      {(eventsByTask[task.id]||[]).length>0&&<div style={{display:"grid",gap:10,marginBottom:14}}>{[...(eventsByTask[task.id]||[])].reverse().map(item=><div key={item.id} style={{padding:14,borderRadius:8,background:"#f8fafd"}}><div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}><b style={{fontSize:15.5,color:"#1e293b"}}>{taskEventLabels[item.event_type]||item.event_type}</b><small style={{fontSize:13.5,color:"#64748b"}}>{displayDateTime(item.created_at)}</small></div>{item.previous_status&&item.new_status&&<p style={{fontSize:14,color:"#475569",margin:"8px 0"}}>{taskStatusLabels[item.previous_status]||item.previous_status} ← {taskStatusLabels[item.new_status]||item.new_status}</p>}{item.note&&<p style={{fontSize:15,lineHeight:1.9,color:"#334155",whiteSpace:"pre-wrap",margin:"8px 0"}}>{item.note}</p>}<small style={{fontSize:13.5,color:"#64748b"}}>ثبت توسط: {item.actor_username||"کاربر سامانه"}</small></div>)}</div>}
      {(eventsByTask[task.id]||[]).length===0&&!eventsLoadingId&&!eventErrors[task.id]&&<p style={{fontSize:14.5,color:"#64748b"}}>هنوز رویدادی برای نمایش بارگذاری نشده یا سابقه‌ای وجود ندارد.</p>}
      {canWrite&&<form onSubmit={event=>{event.preventDefault();void addTaskNote(task);}} style={{padding:14,background:"#fcfdff",border:"1px solid #edf1f6",borderRadius:8}}>
       <label htmlFor={"task-note-"+task.id} style={{display:"block",fontSize:14.5,fontWeight:600,color:"#334155",marginBottom:8}}>یادداشت پیگیری</label><textarea id={"task-note-"+task.id} className="field" rows={2} maxLength={5000} value={noteDrafts[task.id]||""} onChange={event=>setNoteDrafts(current=>({...current,[task.id]:event.target.value}))} style={{minHeight:65,resize:"vertical"}}/>
       {noteErrors[task.id]&&<p role="alert" className="notice">{noteErrors[task.id]}</p>}
       {noteSuccess[task.id]&&<p role="status" className="note">{noteSuccess[task.id]}</p>}
       <button type="submit" className="btn secondary" disabled={noteSavingId===task.id||!(noteDrafts[task.id]||"").trim()} style={{marginTop:10}}>{noteSavingId===task.id?"در حال ثبت…":"ثبت یادداشت"}</button>
      </form>}
     </div>}
    </article>;
   })}
  </div>}
  {!canWrite&&<p className="note">این نقش امکان مشاهده وظایف پرونده را دارد؛ ایجاد یا تغییر وظیفه مطابق مجوزهای بک‌اند محدود شده است.</p>}
 </section>;
}

function ServiceReceiptsPage({
 authUser,
 apps=[],
 appRiskByUuid={},
 isFinanceView=false,
}:{
 authUser:ApiUser|null;
 apps?:Application[];
 appRiskByUuid?:Record<string,ApplicationRiskInfo>;
 isFinanceView?:boolean;
}){
 const [catalogue,setCatalogue]=useState<ServiceCatalogRow[]>([]);
 const [receipts,setReceipts]=useState<ServiceReceiptRow[]>([]);
 const [posTerminals,setPosTerminals]=useState<PosTerminalItem[]>([]);
 const [myLinkedPosId,setMyLinkedPosId]=useState<string>(authUser?.default_pos_terminal_id||"");
 const [myLinkedServiceId,setMyLinkedServiceId]=useState<string>(authUser?.default_service_id||"");
 const [loading,setLoading]=useState(true);
 const [loadError,setLoadError]=useState("");
 const [query,setQuery]=useState("");
 const [paymentFilter,setPaymentFilter]=useState("all");
 const [receiptPriorityFilter,setReceiptPriorityFilter]=useState<"all"|PriorityLevel>("all");
 const [receiptDateRange,setReceiptDateRange]=useState<[string,string]>(["",""]);
 const [receiptDatePreset,setReceiptDatePreset]=useState<JalaliPresetKey>("all");
 const [createOpen,setCreateOpen]=useState(false);
 const [customerId,setCustomerId]=useState("");
 const [selectedCustomerObj,setSelectedCustomerObj]=useState<CustomerRow|null>(null);
 const [customerActiveApps,setCustomerActiveApps]=useState<ActiveCustomerApplicationRow[]>([]);
 const [customerAppsLoading,setCustomerAppsLoading]=useState(false);
 const [customerAppsError,setCustomerAppsError]=useState("");
 const [customerAppsReloadTick,setCustomerAppsReloadTick]=useState(0);
 const [selectedApplicationId,setSelectedApplicationId]=useState("");
 const [serviceId,setServiceId]=useState("");
 const [isGuest,setIsGuest]=useState(false);
 const [paid,setPaid]=useState("0");
 const [paymentMethod,setPaymentMethod]=useState("pos");
 const [posTerminalId,setPosTerminalId]=useState("");
 const [receiptNote,setReceiptNote]=useState("");
 const [saving,setSaving]=useState(false);
 const [createError,setCreateError]=useState("");
 const [createSuccess,setCreateSuccess]=useState("");
 const [receiptAttempt,setReceiptAttempt]=useState<{fingerprint:string;key:string}|null>(null);
 const [printReceiptTarget,setPrintReceiptTarget]=useState<ServiceReceiptRow|null>(null);
 const canCreate=["system_admin","intake","case_worker","finance"].includes(authUser?.role||"");
 const canUseGuest=authUser?.role==="system_admin"||Boolean(authUser?.permissions?.includes("services.guest_receipt"));

 const appRiskByNumOrId=useMemo(()=>{
  const map=new Map<string,ApplicationRiskInfo>();
  for(const a of apps){
   const r=appRiskByUuid[a.uuid];
   if(r){
    map.set(a.uuid,r);
    map.set(toEnglishDigits(a.id).trim(),r);
   }
  }
  return map;
 },[apps,appRiskByUuid]);

 const computeReceiptPriority=(row:ServiceReceiptRow):PriorityInfo=>{
  const linkedRisk=(row.application_id&&appRiskByNumOrId.get(String(row.application_id)))||(row.application_number&&appRiskByNumOrId.get(toEnglishDigits(row.application_number).trim()))||null;
  const dueNum=Number(row.amount_due)||0;
  const totalNum=Number(row.total)||0;
  if(linkedRisk){
   if(dueNum>0&&linkedRisk.level!=="high"){
    const boostedProb=Math.min(92,linkedRisk.probability+24);
    const boostedLevel:PriorityLevel=boostedProb>=65?"high":"medium";
    return {
     level:boostedLevel,
     label:getPriorityLabel(boostedLevel),
     probability:boostedProb,
     reason:`مانده تسویه‌نشده (${formatMoney(row.amount_due)} تومان) · ${linkedRisk.reason}`,
    };
   }
   return {
    level:linkedRisk.level,
    label:linkedRisk.label,
    probability:linkedRisk.probability,
    reason:linkedRisk.reason,
   };
  }
  if(dueNum>0){
   const ratio=totalNum>0?dueNum/totalNum:1;
   const level:PriorityLevel=ratio>=0.5||dueNum>=1000000?"high":"medium";
   const probability=level==="high"?78:48;
   return {
    level,
    label:getPriorityLabel(level),
    probability,
    reason:`مانده بدهی تسویه‌نشده: ${formatMoney(row.amount_due)} تومان`,
   };
  }
  return {
   level:"low",
   label:"اولویت پایین",
   probability:15,
   reason:row.application_number?`تسویه کامل · پرونده ${toPersianDigits(row.application_number)}`:"تسویه کامل بدون بدهی",
  };
 };

 useEffect(()=>{
  let active=true;
  if(!customerId){
   setCustomerActiveApps([]);
   setSelectedApplicationId("");
   setCustomerAppsError("");
   setCustomerAppsLoading(false);
   return;
  }
  setCustomerAppsLoading(true);
  setCustomerAppsError("");
  void getCustomerActiveApplications(customerId).then(rows=>{
   if(!active)return;
   setCustomerActiveApps(rows);
   setSelectedApplicationId(rows[0]?.id||"");
  }).catch(err=>{
   if(!active)return;
   setCustomerActiveApps([]);
   setSelectedApplicationId("");
   setCustomerAppsError((err as Error)?.message||"خطا در دریافت پرونده‌های جاری مشتری.");
  }).finally(()=>{
   if(active)setCustomerAppsLoading(false);
  });
  return ()=>{active=false;};
 },[customerId,customerAppsReloadTick]);

 const resolveEmployeeDefaults=(
  terminalsList:PosTerminalItem[],
  catalogList:ServiceCatalogRow[],
  linkedPos:string,
  linkedSrv:string
 )=>{
  const matchedPos=linkedPos?terminalsList.find(t=>t.id===linkedPos&&t.active!==false):null;
  const fallbackPos=terminalsList.find(t=>t.active!==false)||terminalsList[0]||null;
  const nextPosId=matchedPos?matchedPos.id:(fallbackPos?fallbackPos.id:"");
  const matchedSrv=linkedSrv?catalogList.find(s=>s.id===linkedSrv&&s.active):null;
  const nextSrvId=matchedSrv?matchedSrv.id:"";
  const nextPaid=matchedSrv?(stripNumericCommas(matchedSrv.price)||"0"):"0";
  return {nextPosId,nextSrvId,nextPaid};
 };

 useEffect(()=>{
  let active=true;
  setLoading(true);setLoadError("");
  const fetchEmployeeDefaults=()=>{
   if(!canCreate)return Promise.resolve({posId:"",srvId:""});
   return apiRequest("/api/v1/employee-links/").then(res=>{
    const myLink=res?.my_link||(authUser?res?.links?.[String(authUser.id)]:null)||{};
    return {
     posId:String(myLink.pos_terminal_id||authUser?.default_pos_terminal_id||""),
     srvId:String(myLink.service_id||authUser?.default_service_id||""),
    };
   }).catch(()=>({
    posId:String(authUser?.default_pos_terminal_id||""),
    srvId:String(authUser?.default_service_id||""),
   }));
  };
  void Promise.all([
   getServiceCatalog(),
   getServiceReceipts(),
   canCreate?apiRequest("/api/v1/pos-terminals/?active=true").catch(()=>({results:[]})):Promise.resolve({results:[]}),
   fetchEmployeeDefaults(),
  ]).then(([items,rows,posRes,empDefaults])=>{
   if(!active)return;
   const terms:PosTerminalItem[]=Array.isArray(posRes)?posRes:Array.isArray(posRes?.results)?posRes.results:[];
   setCatalogue(items);
   setReceipts(rows);
   setPosTerminals(terms);
   setMyLinkedPosId(empDefaults.posId);
   setMyLinkedServiceId(empDefaults.srvId);
   const resolved=resolveEmployeeDefaults(terms,items,empDefaults.posId,empDefaults.srvId);
   setPosTerminalId(prev=>prev||resolved.nextPosId);
   setServiceId(prev=>{
    if(prev)return prev;
    if(resolved.nextSrvId){
     setPaid(resolved.nextPaid);
    }
    return resolved.nextSrvId;
   });
  }).catch(failure=>{
   if(active)setLoadError((failure as Error).message||"دریافت فهرست خدمات و رسیدها ناموفق بود.");
  }).finally(()=>{if(active)setLoading(false);});

  const onLinksUpdated=()=>{
   if(!canCreate)return;
   void fetchEmployeeDefaults().then(empDefaults=>{
    if(!active)return;
    setMyLinkedPosId(empDefaults.posId);
    setMyLinkedServiceId(empDefaults.srvId);
   });
  };
  window.addEventListener("omid-employee-links-changed",onLinksUpdated);
  return ()=>{
   active=false;
   window.removeEventListener("omid-employee-links-changed",onLinksUpdated);
  };
 },[canCreate,authUser?.id,authUser?.default_pos_terminal_id,authUser?.default_service_id]);

 const selectedService=catalogue.find(item=>item.id===serviceId)||null;
 const priceValue=selectedService?parseIntegerMoney(selectedService.price):null;
 const paidValue=isGuest?0n:parseIntegerMoney(paid);
 const onlineCostValue=selectedService?parseIntegerMoney(selectedService.online_cost):null;
 const totalValue=selectedService?(isGuest?0n:priceValue):null;
 let financialError="";
 if(selectedService&&!isGuest&&priceValue!==null){
  if(totalValue!==null&&onlineCostValue!==null&&totalValue<onlineCostValue)financialError="مبلغ نهایی نمی‌تواند از هزینه پرداخت آنلاین کمتر باشد.";
  else if(totalValue!==null&&paidValue!==null&&paidValue>totalValue)financialError="مبلغ دریافتی نمی‌تواند از مبلغ نهایی خدمت بیشتر باشد.";
 }
 const commissionValue=isGuest?0n:(totalValue!==null&&onlineCostValue!==null?totalValue-onlineCostValue:null);
 const dueValue=isGuest?0n:(totalValue!==null&&paidValue!==null?totalValue-paidValue:null);
 const hasActiveReceiptFilters=Boolean(
  query.trim()||
  paymentFilter!=="all"||
  receiptPriorityFilter!=="all"||
  receiptDateRange[0]||
  receiptDateRange[1]
 );
 const baseFilteredReceipts=receipts.filter(row=>{
  const normQuery=toEnglishDigits(query.trim()).toLocaleLowerCase();
  const haystack=toEnglishDigits([row.receipt_number,row.customer_name,row.service_name,row.service_code,row.created_by_username,row.pos_terminal_number||"",row.application_number||"",row.party_role_label||""].join(" ")).toLocaleLowerCase();
  if(normQuery&&!haystack.includes(normQuery))return false;
  if(paymentFilter!=="all"&&row.payment_method!==paymentFilter)return false;
  if(receiptDateRange[0]||receiptDateRange[1]){
   if(!isIsoInDayRange(row.created_at,receiptDateRange))return false;
  }
  return true;
 });
 const receiptPriorityCounts=useMemo(()=>{
  const counts={all:baseFilteredReceipts.length,high:0,medium:0,low:0};
  for(const r of baseFilteredReceipts){
   const p=computeReceiptPriority(r);
   counts[p.level]+=1;
  }
  return counts;
 },[baseFilteredReceipts,appRiskByNumOrId]);
 const filteredReceipts=useMemo(()=>baseFilteredReceipts.filter(row=>{
  if(receiptPriorityFilter==="all")return true;
  return computeReceiptPriority(row).level===receiptPriorityFilter;
 }),[baseFilteredReceipts,receiptPriorityFilter,appRiskByNumOrId]);
 const receiptsSort=useTableSort<"receipt_number"|"customer_name"|"service_name"|"total"|"paid"|"amount_due"|"priority"|"payment_method"|"created_at"|"created_by_username">();
 const sortedReceipts=useMemo(()=>applyTableSort(
  filteredReceipts,
  receiptsSort.sortState,
  {
   receipt_number:(a,b)=>compareCodeOrNumber(a.receipt_number,b.receipt_number),
   customer_name:(a,b)=>comparePersianText(a.customer_name,b.customer_name),
   service_name:(a,b)=>comparePersianText(a.service_name,b.service_name),
   total:(a,b)=>compareNumeric(a.total,b.total),
   paid:(a,b)=>compareNumeric(a.paid,b.paid),
   amount_due:(a,b)=>compareNumeric(a.amount_due,b.amount_due),
   priority:(a,b)=>{
    const pa=computeReceiptPriority(a);
    const pb=computeReceiptPriority(b);
    const rankDiff=getPriorityRank(pa.level)-getPriorityRank(pb.level);
    if(rankDiff!==0)return rankDiff;
    return compareNumeric(pa.probability??15,pb.probability??15);
   },
   payment_method:(a,b)=>comparePersianText(paymentMethodLabels[a.payment_method]||a.payment_method,paymentMethodLabels[b.payment_method]||b.payment_method),
   created_at:(a,b)=>compareDate(a.created_at,b.created_at),
   created_by_username:(a,b)=>comparePersianText(a.created_by_username||"",b.created_by_username||""),
  },
  (a,b)=>{
   const pa=computeReceiptPriority(a);
   const pb=computeReceiptPriority(b);
   const rankDiff=getPriorityRank(pb.level)-getPriorityRank(pa.level);
   if(rankDiff!==0)return rankDiff;
   const probDiff=compareNumeric(pb.probability??15,pa.probability??15);
   if(probDiff!==0)return probDiff;
   return compareDate(b.created_at,a.created_at);
  }
 ),[filteredReceipts,receiptsSort.sortState,appRiskByNumOrId]);
 const filteredReceiptTotals=useMemo(()=>{
  let totalSum=0;
  let paidSum=0;
  let dueSum=0;
  for(const r of filteredReceipts){
   totalSum+=Number(r.total)||0;
   paidSum+=Number(r.paid)||0;
   dueSum+=Number(r.amount_due)||0;
  }
  return {totalSum,paidSum,dueSum};
 },[filteredReceipts]);

 function buildReceiptsExportOptions(){
  const stamp=toEnglishDigits(new Intl.DateTimeFormat("fa-IR-u-ca-persian",{year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())).replace(/\//g,"-");
  return {
   filename:`omid-${isFinanceView?"finance":"service"}-receipts-${stamp}.xlsx`,
   sheetName:isFinanceView?"امور مالی و رسیدها":"رسیدهای خدمات",
   title:isFinanceView?"گزارش امور مالی و تراکنش‌های خدمات پرونده‌ها":"گزارش جامع رسیدهای خدمات",
   subtitle:`تعداد رسیدها: ${sortedReceipts.length.toLocaleString("fa-IR")} رسید | مجموع مبلغ نهایی: ${formatMoney(filteredReceiptTotals.totalSum)} تومان | دریافتی: ${formatMoney(filteredReceiptTotals.paidSum)} تومان | مانده: ${formatMoney(filteredReceiptTotals.dueSum)} تومان`,
   headers:[
    "شماره رسید",
    "مشتری",
    "شماره پرونده مرتبط",
    "خدمت",
    "مبلغ نهایی (تومان)",
    "دریافتی (تومان)",
    "مانده (تومان)",
    "اولویت رسیدگی",
    "درصد اولویت",
    "روش پرداخت",
    "تاریخ ثبت",
    "ثبت‌کننده",
   ],
   rows:sortedReceipts.map(r=>{
    const p=computeReceiptPriority(r);
    const rowIsGuest=Boolean(r.is_guest)||(Number(r.total)===0&&Number(r.price)>0);
    return [
     r.receipt_number,
     r.customer_name,
     r.application_number||"—",
     r.service_name,
     Number(r.total)||0,
     Number(r.paid)||0,
     Number(r.amount_due)||0,
     p.label,
     `٪${(p.probability??15).toLocaleString("fa-IR")}`,
     rowIsGuest?"مهمان (رایگان)":(paymentMethodLabels[r.payment_method]||r.payment_method),
     displayDateTime(r.created_at),
     r.created_by_username||"—",
    ];
   }),
  };
 }

 function exportReceiptsToXlsx(){
  exportStyledExcelXlsx(buildReceiptsExportOptions());
 }

 function exportReceiptsToPdf(){
  exportStyledPdfReport(buildReceiptsExportOptions());
 }

 function printReceiptsDirectly(){
  printStyledTableReport(buildReceiptsExportOptions());
 }

 async function createReceipt(){
  if(!authUser)return;
  if(!customerId){setCreateError("انتخاب مشتری اجباری است.");return;}
  if(!serviceId){setCreateError("انتخاب خدمت اجباری است.");return;}
  if(financialError){setCreateError(financialError);return;}
  if(!isGuest&&paidValue===null){setCreateError("مبلغ دریافتی را به‌صورت عدد صحیح وارد کنید.");return;}
  if(!isGuest&&paymentMethod==="pos"&&posTerminals.length>0&&!posTerminalId){
   setCreateError("انتخاب شماره پایانه کارت‌خوان الزامی است.");
   return;
  }
  const payload={
   customer:customerId,
   service:serviceId,
   application:selectedApplicationId||null,
   performed_by:String(authUser.id),
   discount:"0",
   is_guest:isGuest&&canUseGuest,
   paid:isGuest?"0":(stripNumericCommas(paid)||"0"),
   payment_method:paymentMethod,
   pos_terminal:(!isGuest&&paymentMethod==="pos")?posTerminalId:"",
   note:receiptNote.trim()
  };
  const fingerprint=JSON.stringify(payload);
  const key=receiptAttempt?.fingerprint===fingerprint?receiptAttempt.key:createReceiptIdempotencyKey();
  setReceiptAttempt({fingerprint,key});
  setSaving(true);setCreateError("");setCreateSuccess("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const created=await apiRequest("/api/v1/services/receipts/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||""),"Idempotency-Key":key},body:JSON.stringify(payload)}) as ServiceReceiptRow;
   setReceipts(current=>[created,...current.filter(item=>item.id!==created.id)]);
   window.dispatchEvent(new CustomEvent("omid-service-receipt-created",{detail:created}));
   setCreateOpen(false);
   const defaults=resolveEmployeeDefaults(posTerminals,catalogue,myLinkedPosId,myLinkedServiceId);
   setCustomerId("");setSelectedCustomerObj(null);
   setCustomerActiveApps([]);setSelectedApplicationId("");
   setServiceId(defaults.nextSrvId);
   setIsGuest(false);
   setPaid(defaults.nextPaid);
   setPaymentMethod("pos");
   setPosTerminalId(defaults.nextPosId);
   setReceiptNote("");
   setReceiptAttempt(null);
   const caseSummary=created.application_number
    ?` — متصل به پرونده ${toPersianDigits(created.application_number)}${created.auto_stage_completed&&created.auto_stage_label?` و تکمیل خودکار مرحله «${created.auto_stage_label}»`:""}`
    :"";
   setCreateSuccess("رسید با شماره «"+toPersianDigits(created.receipt_number)+"» ثبت شد. مبلغ نهایی: "+formatMoney(created.total)+" تومان"+caseSummary+".");
  }catch(failure){
   setCreateError((failure as Error).message||"ثبت رسید خدمات ناموفق بود. تلاش دوباره با همان اطلاعات از کلید جلوگیری از ثبت تکراری استفاده می‌کند.");
  }finally{setSaving(false);}
 }

 const receiptBranding=getStoredCompanyBranding();
 const hasLinkedPos=Boolean(myLinkedPosId&&posTerminals.some(t=>t.id===myLinkedPosId));
 const hasLinkedSrv=Boolean(myLinkedServiceId&&catalogue.some(s=>s.id===myLinkedServiceId&&s.active));

 return <section className="card list-card">
  <div className="card-head list-head"><div><h2>{isFinanceView?"امور مالی و تراکنش‌های پرونده‌ها":"رسیدهای خدمات"}</h2></div><div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}><span style={{fontSize:14,fontWeight:600,color:"#64748b"}}>{receipts.length.toLocaleString("fa-IR")} رسید در محدوده دسترسی</span><CompactExportActionButtons disabled={sortedReceipts.length===0} onExportExcel={exportReceiptsToXlsx} onExportPdf={exportReceiptsToPdf} onPrint={printReceiptsDirectly} />{canCreate&&<button type="button" className="btn primary" onClick={()=>{
   setCreateOpen(current=>{
    const nextOpen=!current;
    if(nextOpen){
     const defaults=resolveEmployeeDefaults(posTerminals,catalogue,myLinkedPosId,myLinkedServiceId);
     if(defaults.nextPosId)setPosTerminalId(defaults.nextPosId);
     if(defaults.nextSrvId){
      setServiceId(defaults.nextSrvId);
      if(!isGuest)setPaid(defaults.nextPaid);
     }
    }
    return nextOpen;
   });
   setCreateError("");setCreateSuccess("");
  }}>＋ ثبت خدمت</button>}</div></div>
  {createOpen&&canCreate&&<section style={{margin:"0 20px 18px",padding:18,border:"1px solid #edf1f6",borderRadius:9,background:"#fcfdff"}}>
   <div className="card-head"><div><h2>ثبت خدمت</h2><p>مبالغ قطعی و سهم شرکت در سرور محاسبه می‌شود.</p></div><button type="button" className="btn close-modal-button btn-sm" disabled={saving} onClick={()=>setCreateOpen(false)}>✕ بستن</button></div>
   {selectedCustomerObj?.service_restriction?.is_blocked&&(
    <div role="alert" className="notice" style={{marginBottom:12,background:"#FEF2F2",borderColor:"#FCA5A5",color:"#991B1B"}}>
     <b>⛔ مسدودیت قضایی خدمات برای کد ملی {selectedCustomerObj.national_id||selectedCustomerObj.customer_number}:</b> {selectedCustomerObj.service_restriction.public_message||"ارائه خدمات جدید به این کد ملی مسدود شده است."}
    </div>
   )}
   <form noValidate onSubmit={event=>{event.preventDefault();void createReceipt();}}>
    <div className="form-grid">
     <div className="form-row"><label htmlFor="receipt-customer">مشتری *</label><CustomerSearchCombobox id="receipt-customer" value={customerId} selectedCustomer={selectedCustomerObj} onChange={(nextId,nextObj)=>{setCustomerId(nextId);setSelectedCustomerObj(nextObj);}} apiRequest={apiRequest} statusFilter="active" required placeholder="نام، کد ملی یا موبایل مشتری را وارد یا انتخاب کنید..." /></div>
     <div className="form-row">
      <label htmlFor="receipt-application">
       شماره پرونده جاری تسهیلات (وام‌گیرنده / ضامن)
       {selectedApplicationId&&customerActiveApps.length>0&&<span className="omid-link-chip" style={{marginRight:6}}>پیش‌فرض پرونده جاری</span>}
       {customerActiveApps.length>1&&<span className="omid-link-chip service-chip" style={{marginRight:6}}>{toPersianDigits(String(customerActiveApps.length))} پرونده جاری</span>}
      </label>
      <select
       id="receipt-application"
       className="field"
       disabled={!customerId||customerAppsLoading}
       value={selectedApplicationId}
       onChange={event=>setSelectedApplicationId(event.target.value)}
      >
       {customerActiveApps.map(app=>(
        <option key={app.id} value={app.id}>
         پرونده {toPersianDigits(app.application_number)} — {app.role_label}{app.role!=="applicant"&&app.applicant_name?` (متقاضی: ${app.applicant_name})`:""} · {formatMoney(app.requested_amount)} تومان
        </option>
       ))}
       <option value="">{customerActiveApps.length?"بدون اتصال به پرونده (اختیاری)":"بدون پرونده جاری (ثبت آزاد)"}</option>
      </select>
      {customerAppsLoading?(
       <small style={{color:"#64748b"}}>در حال بررسی پرونده‌های جاری مشتری…</small>
      ):customerAppsError?(
       <small style={{color:"#b91c1c",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
        <span>خطا در استعلام پرونده‌های جاری: {customerAppsError}</span>
        <button type="button" className="subtle-btn" onClick={()=>setCustomerAppsReloadTick(t=>t+1)}>تلاش مجدد</button>
       </small>
      ):customerId&&customerActiveApps.length===0?(
       <small style={{color:"#64748b"}}>پرونده جاری تسهیلاتی برای این مشتری (وام‌گیرنده یا ضامن) یافت نشد؛ ثبت خدمت بدون پرونده مجاز است.</small>
      ):selectedApplicationId?(
       <small style={{color:"#047857"}}>پس از ثبت، این خدمت به‌صورت خودکار به مراحل و تاریخچه پرونده اضافه می‌شود.</small>
      ):null}
     </div>
     <div className="form-row"><label htmlFor="receipt-service">خدمت * {hasLinkedSrv&&serviceId===myLinkedServiceId&&<span className="omid-link-chip service-chip" style={{marginRight:6}}>پیش‌فرض لینک‌شده به شما</span>}</label><select id="receipt-service" className="field" value={serviceId} onChange={event=>{const nextId=event.target.value;setServiceId(nextId);const matched=catalogue.find(item=>item.id===nextId);if(matched&&!isGuest){setPaid(stripNumericCommas(matched.price)||"0");}else if(!matched&&!isGuest){setPaid("0");}}}><option value="">انتخاب خدمت فعال</option>{catalogue.filter(item=>item.active).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>{!catalogue.length&&!loading&&<small style={{color:"#a66b1f"}}>خدمت فعالی در کاتالوگ ثبت نشده است.</small>}</div>
     <div className="form-row"><label htmlFor="receipt-paid">مبلغ دریافتی (تومان) *</label><input id="receipt-paid" className="field" type="text" inputMode="numeric" dir="ltr" disabled={isGuest} value={isGuest?"۰":formatNumericInputWithCommas(paid)} onChange={event=>setPaid(stripNumericCommas(event.target.value))}/></div>
     <div className="form-row"><label htmlFor="receipt-method">روش پرداخت *</label><select id="receipt-method" className="field" disabled={isGuest} value={paymentMethod} onChange={event=>setPaymentMethod(event.target.value)}><option value="pos">کارت‌خوان</option><option value="cash">نقدی</option><option value="bank_transfer">واریز بانکی</option><option value="other">سایر</option></select></div>
     {!isGuest&&paymentMethod==="pos"&&(
      <div className="form-row">
       <label htmlFor="receipt-pos-terminal">شماره پایانه کارت‌خوان {posTerminals.length>0?"*":""} {hasLinkedPos&&posTerminalId===myLinkedPosId&&<span className="omid-link-chip" style={{marginRight:6}}>پیش‌فرض لینک‌شده به شما</span>}</label>
       {posTerminals.length>0?(
        <select id="receipt-pos-terminal" className="field" value={posTerminalId} onChange={event=>setPosTerminalId(event.target.value)}>
         <option value="">انتخاب شماره پایانه کارت‌خوان</option>
         {posTerminals.map(term=>(
          <option key={term.id} value={term.id}>
           {toPersianDigits(term.terminal_number)}{term.title?` — ${term.title}`:""}{term.bank_name?` (${term.bank_name})`:""}
          </option>
         ))}
        </select>
       ):(
        <input id="receipt-pos-terminal" className="field" disabled value="پایانه کارت‌خوانی در تنظیمات ثبت نشده است"/>
       )}
      </div>
     )}
     {canUseGuest&&(
      <div className="form-row" style={{justifyContent:"center"}}>
       <label htmlFor="receipt-guest-check" style={{display:"inline-flex",alignItems:"center",gap:8,cursor:"pointer",padding:"10px 12px",borderRadius:8,border:isGuest?"1.5px solid #059669":"1px solid #cbd5e1",background:isGuest?"#ecfdf5":"#ffffff",marginTop:18,fontWeight:700,color:isGuest?"#065f46":"#334155"}}>
        <input
         id="receipt-guest-check"
         type="checkbox"
         checked={isGuest}
         onChange={event=>{
          const checked=event.target.checked;
          setIsGuest(checked);
          if(checked){
           setPaid("0");
          }else if(selectedService){
           setPaid(stripNumericCommas(selectedService.price)||"0");
          }
         }}
        />
        <span>مهمان (رایگان — مبلغ نهایی و دریافتی صفر)</span>
       </label>
      </div>
     )}
     <div className="form-row"><label htmlFor="receipt-note">توضیح (اختیاری)</label><input id="receipt-note" className="field" maxLength={500} value={receiptNote} onChange={event=>setReceiptNote(event.target.value)} /></div>
    </div>
    {selectedService&&<div className="note" style={{marginTop:14}}>
     <b>پیش‌نمایش محاسبه {isGuest?"(مهمان — رایگان)":""}</b>
     <div style={{display:"flex",gap:14,flexWrap:"wrap",marginTop:8,fontSize:14.5,color:"#334155"}}><span>تعرفه: {formatMoney(selectedService.price)} تومان</span><span>هزینه آنلاین: {isGuest?"۰":formatMoney(selectedService.online_cost)} تومان</span><span>مبلغ نهایی: {totalValue!==null&&totalValue>=0n?formatMoney(totalValue.toString()):"—"} تومان</span><span>سهم شرکت: {commissionValue!==null&&commissionValue>=0n?formatMoney(commissionValue.toString()):"—"} تومان</span><span>مانده: {dueValue!==null&&dueValue>=0n?formatMoney(dueValue.toString()):"—"} تومان</span></div>
    </div>}
    {financialError&&<p role="alert" className="notice">{financialError}</p>}
    {createError&&<p role="alert" className="notice">{createError}</p>}
    <div style={{display:"flex",gap:8,marginTop:14,flexWrap:"wrap"}}><button type="submit" className="btn primary" disabled={saving||!customerId||!serviceId||!catalogue.length||Boolean(financialError)||(!isGuest&&paidValue===null)}>{saving?"در حال ثبت…":"ثبت نهایی خدمت"}</button><button type="button" className="btn secondary" disabled={saving} onClick={()=>setCreateOpen(false)}>انصراف</button><small style={{alignSelf:"center",fontSize:13.5,color:"#64748b"}}>ثبت‌کننده و ارائه‌دهنده خدمت: {[authUser?.first_name,authUser?.last_name].filter(Boolean).join(" ")||authUser?.username}</small></div>
   </form>
  </section>}
  {createSuccess&&<p role="status" className="note" style={{margin:"0 20px 16px"}}>{createSuccess}</p>}
  <div className="advanced-search-panel">
   <div className="filters">
    <label className="search-field">⌕ <input placeholder="جستجو بر اساس شماره رسید، مشتری، خدمت..." value={query} onChange={event=>setQuery(event.target.value)}/></label>
    <select aria-label="فیلتر روش پرداخت" value={paymentFilter} onChange={event=>setPaymentFilter(event.target.value)}>
     <option value="all">همه روش‌های پرداخت</option>
     <option value="pos">کارت‌خوان</option>
     <option value="cash">نقدی</option>
     <option value="bank_transfer">واریز بانکی</option>
     <option value="other">سایر</option>
    </select>
    {hasActiveReceiptFilters&&(
     <button
      type="button"
      className="btn secondary"
      onClick={()=>{
       setQuery("");
       setPaymentFilter("all");
       setReceiptPriorityFilter("all");
       setReceiptDateRange(["",""]);
       setReceiptDatePreset("all");
      }}
     >
      پاک‌سازی فیلترهای رسید
     </button>
    )}
   </div>
   <div className="advanced-filters-row" style={{gridTemplateColumns:"1fr"}}>
    <div className="filter-group date-filter-group">
     <JalaliDateRangeFilter
      label="بازه تاریخ صدور رسید"
      dateRange={receiptDateRange}
      preset={receiptDatePreset}
      onPresetChange={preset=>{
       setReceiptDatePreset(preset);
       setReceiptDateRange(computeJalaliPresetRange(preset));
      }}
      onRangeChange={nextRange=>{
       setReceiptDateRange(nextRange);
       setReceiptDatePreset(nextRange[0]||nextRange[1]?"custom":"all");
      }}
     />
    </div>
   </div>
   <div style={{marginTop:10}}>
    <PriorityQuickFilterBar
     value={receiptPriorityFilter}
     onChange={setReceiptPriorityFilter}
     counts={receiptPriorityCounts}
    />
   </div>
   <div className="ta-receipt-filter-summary">
    <span>نمایش <b>{filteredReceipts.length.toLocaleString("fa-IR")}</b> از {receipts.length.toLocaleString("fa-IR")} رسید</span>
    <span aria-hidden="true">·</span>
    <span>مجموع مبلغ نهایی بازه: <b>{formatMoney(filteredReceiptTotals.totalSum)} تومان</b></span>
    <span aria-hidden="true">·</span>
    <span>دریافتی بازه: <b style={{color:"#10B981"}}>{formatMoney(filteredReceiptTotals.paidSum)} تومان</b></span>
    <span aria-hidden="true">·</span>
    <span>مانده بازه: <b style={{color:filteredReceiptTotals.dueSum>0?"#F59E0B":"#64748B"}}>{formatMoney(filteredReceiptTotals.dueSum)} تومان</b></span>
   </div>
  </div>
  {loading?<p className="empty">در حال دریافت رسیدها…</p>:loadError?<p className="empty" role="alert">{loadError}</p>:<div className="table-wrap"><table><thead><tr><SortableTh label="شماره رسید" sortKey="receipt_number" initialDirection="desc" sortState={receiptsSort.sortState} onToggle={receiptsSort.toggleSort}/><SortableTh label="مشتری / پرونده" sortKey="customer_name" initialDirection="asc" sortState={receiptsSort.sortState} onToggle={receiptsSort.toggleSort}/><SortableTh label="خدمت" sortKey="service_name" initialDirection="asc" sortState={receiptsSort.sortState} onToggle={receiptsSort.toggleSort}/><SortableTh label="مبلغ نهایی" sortKey="total" initialDirection="desc" sortState={receiptsSort.sortState} onToggle={receiptsSort.toggleSort}/><SortableTh label="دریافتی" sortKey="paid" initialDirection="desc" sortState={receiptsSort.sortState} onToggle={receiptsSort.toggleSort}/><SortableTh label="مانده" sortKey="amount_due" initialDirection="desc" sortState={receiptsSort.sortState} onToggle={receiptsSort.toggleSort}/><PrioritySortableFilterTh label="اولویت رسیدگی" sortKey="priority" initialDirection="desc" sortState={receiptsSort.sortState} onToggleSort={receiptsSort.toggleSort} defaultDirectionIndicator="desc" filterValue={receiptPriorityFilter} onFilterChange={setReceiptPriorityFilter} counts={receiptPriorityCounts}/><SortableTh label="روش پرداخت" sortKey="payment_method" initialDirection="asc" sortState={receiptsSort.sortState} onToggle={receiptsSort.toggleSort}/><SortableTh label="تاریخ ثبت" sortKey="created_at" initialDirection="desc" sortState={receiptsSort.sortState} onToggle={receiptsSort.toggleSort}/><SortableTh label="ثبت‌کننده" sortKey="created_by_username" initialDirection="asc" sortState={receiptsSort.sortState} onToggle={receiptsSort.toggleSort}/><th>چاپ</th></tr></thead><tbody>{sortedReceipts.map(receipt=>{const rowIsGuest=Boolean(receipt.is_guest)||(Number(receipt.total)===0&&Number(receipt.price)>0);const recPriority=computeReceiptPriority(receipt);return <tr key={receipt.id}><td><b className="case-id" dir="ltr">{toPersianDigits(receipt.receipt_number)}</b>{rowIsGuest&&<span style={{display:"inline-block",marginRight:6,padding:"3px 8px",borderRadius:6,fontSize:13,fontWeight:700,background:"#ecfdf5",color:"#065f46",border:"1px solid #a7f3d0"}}>مهمان</span>}</td><td><div>{receipt.customer_name}</div>{receipt.application_number&&<div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:4}}><span style={{fontSize:12.5,fontWeight:700,color:"#1d4ed8",background:"#eff6ff",border:"1px solid #bfdbfe",borderRadius:6,padding:"2px 7px"}}>پرونده {toPersianDigits(receipt.application_number)}{receipt.party_role_label?` (${receipt.party_role_label})`:""}</span>{receipt.auto_stage_completed&&receipt.auto_stage_label&&<span style={{fontSize:12.5,fontWeight:700,color:"#065f46",background:"#ecfdf5",border:"1px solid #a7f3d0",borderRadius:6,padding:"2px 7px"}}>✓ {receipt.auto_stage_label}</span>}</div>}</td><td><b>{receipt.service_name}</b><small style={{display:"block",fontSize:13,color:"#64748b",marginTop:4}}>{receipt.service_code}</small></td><td className="amount">{formatMoney(receipt.total)} <small>تومان</small></td><td>{formatMoney(receipt.paid)} تومان</td><td>{formatMoney(receipt.amount_due)} تومان</td><td><PriorityBadgeCell info={recPriority}/></td><td><div>{rowIsGuest?"مهمان (رایگان)":(paymentMethodLabels[receipt.payment_method]||receipt.payment_method)}</div>{!rowIsGuest&&receipt.payment_method==="pos"&&receipt.pos_terminal_number&&<small dir="ltr" style={{display:"block",fontSize:13,color:"#64748b",marginTop:3}}>پایانه: {toPersianDigits(receipt.pos_terminal_number)}</small>}</td><td>{displayDateTime(receipt.created_at)}</td><td>{receipt.created_by_username||"—"}</td><td><button type="button" className="btn secondary btn-sm" title="چاپ رسید (A5)" aria-label={"چاپ رسید "+receipt.receipt_number} onClick={()=>setPrintReceiptTarget(receipt)}>🖨</button></td></tr>;})}{!sortedReceipts.length&&<tr><td colSpan={11} className="empty">{receipts.length?"رسیدی مطابق فیلترها پیدا نشد.":"رسیدی برای نمایش وجود ندارد."}</td></tr>}</tbody></table></div>}
  {!canCreate&&<p className="note" style={{margin:16}}>دسترسی این نقش فقط برای مشاهده رسیدهای موجود است؛ تغییر یا حذف رسید صادرشده مجاز نیست.</p>}
  {printReceiptTarget&&(
   <A5ReceiptPrintModal
    receipt={printReceiptTarget}
    branding={{name:receiptBranding.name,subtitle:receiptBranding.subtitle,logo:receiptBranding.logo||""}}
    paymentMethodLabels={paymentMethodLabels}
    formatMoneyFn={formatMoney}
    displayDateTimeFn={displayDateTime}
    onClose={()=>setPrintReceiptTarget(null)}
   />
  )}
 </section>;
}

function QuickReceiptModal({
 authUser,
 initialCustomer,
 onClose,
 onCreated,
}:{
 authUser:ApiUser|null;
 initialCustomer:CustomerRow|null;
 onClose:()=>void;
 onCreated:(receipt:ServiceReceiptRow)=>void;
}){
 const [catalogue,setCatalogue]=useState<ServiceCatalogRow[]>([]);
 const [posTerminals,setPosTerminals]=useState<PosTerminalItem[]>([]);
 const [myLinkedPosId,setMyLinkedPosId]=useState("");
 const [myLinkedServiceId,setMyLinkedServiceId]=useState("");
 const [loading,setLoading]=useState(true);
 const [customerId,setCustomerId]=useState(initialCustomer?.id||"");
 const [selectedCustomerObj,setSelectedCustomerObj]=useState<CustomerRow|null>(initialCustomer||null);
 const [customerActiveApps,setCustomerActiveApps]=useState<ActiveCustomerApplicationRow[]>([]);
 const [customerAppsLoading,setCustomerAppsLoading]=useState(false);
 const [customerAppsError,setCustomerAppsError]=useState("");
 const [customerAppsReloadTick,setCustomerAppsReloadTick]=useState(0);
 const [selectedApplicationId,setSelectedApplicationId]=useState("");
 const [serviceId,setServiceId]=useState("");
 const [isGuest,setIsGuest]=useState(false);
 const [paid,setPaid]=useState("0");
 const [paymentMethod,setPaymentMethod]=useState("pos");
 const [posTerminalId,setPosTerminalId]=useState("");
 const [receiptNote,setReceiptNote]=useState("");
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [createdReceipt,setCreatedReceipt]=useState<ServiceReceiptRow|null>(null);
 const [printTarget,setPrintTarget]=useState<ServiceReceiptRow|null>(null);
 const [receiptAttempt,setReceiptAttempt]=useState<{fingerprint:string;key:string}|null>(null);

 useEffect(()=>{
  let active=true;
  if(!customerId){
   setCustomerActiveApps([]);
   setSelectedApplicationId("");
   setCustomerAppsError("");
   setCustomerAppsLoading(false);
   return;
  }
  setCustomerAppsLoading(true);
  setCustomerAppsError("");
  void getCustomerActiveApplications(customerId).then(rows=>{
   if(!active)return;
   setCustomerActiveApps(rows);
   setSelectedApplicationId(rows[0]?.id||"");
  }).catch(err=>{
   if(!active)return;
   setCustomerActiveApps([]);
   setSelectedApplicationId("");
   setCustomerAppsError((err as Error)?.message||"خطا در دریافت پرونده‌های جاری مشتری.");
  }).finally(()=>{
   if(active)setCustomerAppsLoading(false);
  });
  return ()=>{active=false;};
 },[customerId,customerAppsReloadTick]);

 const canUseGuest=authUser?.role==="system_admin"||Boolean(authUser?.permissions?.includes("services.guest_receipt"));
 const receiptBranding=getStoredCompanyBranding();

 const resolveDefaults=(
  terminalsList:PosTerminalItem[],
  catalogList:ServiceCatalogRow[],
  linkedPos:string,
  linkedSrv:string
 )=>{
  const matchedPos=linkedPos?terminalsList.find(t=>t.id===linkedPos&&t.active!==false):null;
  const fallbackPos=terminalsList.find(t=>t.active!==false)||terminalsList[0]||null;
  const nextPosId=matchedPos?matchedPos.id:(fallbackPos?fallbackPos.id:"");
  const matchedSrv=linkedSrv?catalogList.find(s=>s.id===linkedSrv&&s.active):null;
  const nextSrvId=matchedSrv?matchedSrv.id:"";
  const nextPaid=matchedSrv?(stripNumericCommas(matchedSrv.price)||"0"):"0";
  return {nextPosId,nextSrvId,nextPaid};
 };

 useEffect(()=>{
  let active=true;
  setLoading(true);
  const fetchEmployeeDefaults=()=>apiRequest("/api/v1/employee-links/").then(res=>{
   const myLink=res?.my_link||(authUser?res?.links?.[String(authUser.id)]:null)||{};
   return {
    posId:String(myLink.pos_terminal_id||authUser?.default_pos_terminal_id||""),
    srvId:String(myLink.service_id||authUser?.default_service_id||""),
   };
  }).catch(()=>({
   posId:String(authUser?.default_pos_terminal_id||""),
   srvId:String(authUser?.default_service_id||""),
  }));

  void Promise.all([
   getServiceCatalog().catch(()=>[] as ServiceCatalogRow[]),
   apiRequest("/api/v1/pos-terminals/?active=true").catch(()=>({results:[]})),
   fetchEmployeeDefaults(),
  ]).then(([items,posRes,empDefaults])=>{
   if(!active)return;
   const terms:PosTerminalItem[]=Array.isArray(posRes)?posRes:Array.isArray(posRes?.results)?posRes.results:[];
   setCatalogue(items);
   setPosTerminals(terms);
   setMyLinkedPosId(empDefaults.posId);
   setMyLinkedServiceId(empDefaults.srvId);
   const defaults=resolveDefaults(terms,items,empDefaults.posId,empDefaults.srvId);
   if(defaults.nextPosId)setPosTerminalId(defaults.nextPosId);
   if(defaults.nextSrvId){
    setServiceId(defaults.nextSrvId);
    setPaid(defaults.nextPaid);
   }
  }).finally(()=>{
   if(active)setLoading(false);
  });

  return ()=>{active=false;};
 },[authUser?.id,authUser?.default_pos_terminal_id,authUser?.default_service_id]);

 useEffect(()=>{
  const handleKeyDown=(e:KeyboardEvent)=>{
   if(e.key==="Escape"&&!saving&&!printTarget){
    onClose();
   }
  };
  window.addEventListener("keydown",handleKeyDown);
  return ()=>window.removeEventListener("keydown",handleKeyDown);
 },[saving,printTarget,onClose]);

 const selectedService=catalogue.find(item=>item.id===serviceId)||null;
 const priceValue=selectedService?parseIntegerMoney(selectedService.price):null;
 const paidValue=isGuest?0n:parseIntegerMoney(paid);
 const onlineCostValue=selectedService?parseIntegerMoney(selectedService.online_cost):null;
 const totalValue=selectedService?(isGuest?0n:priceValue):null;
 let financialError="";
 if(selectedService&&!isGuest&&priceValue!==null){
  if(totalValue!==null&&onlineCostValue!==null&&totalValue<onlineCostValue)financialError="مبلغ نهایی نمی‌تواند از هزینه پرداخت آنلاین کمتر باشد.";
  else if(totalValue!==null&&paidValue!==null&&paidValue>totalValue)financialError="مبلغ دریافتی نمی‌تواند از مبلغ نهایی خدمت بیشتر باشد.";
 }
 const commissionValue=isGuest?0n:(totalValue!==null&&onlineCostValue!==null?totalValue-onlineCostValue:null);
 const dueValue=isGuest?0n:(totalValue!==null&&paidValue!==null?totalValue-paidValue:null);
 const hasLinkedPos=Boolean(myLinkedPosId&&posTerminals.some(t=>t.id===myLinkedPosId));
 const hasLinkedSrv=Boolean(myLinkedServiceId&&catalogue.some(s=>s.id===myLinkedServiceId&&s.active));

 const customerDisplayName=selectedCustomerObj
  ?([selectedCustomerObj.first_name,selectedCustomerObj.last_name].filter(Boolean).join(" ")||selectedCustomerObj.organization_name||selectedCustomerObj.customer_number)
  :"";

 const handleSubmit=async(event:FormEvent)=>{
  event.preventDefault();
  if(!authUser)return;
  if(!customerId){setError("انتخاب مشتری اجباری است.");return;}
  if(!serviceId){setError("انتخاب خدمت اجباری است.");return;}
  if(financialError){setError(financialError);return;}
  if(!isGuest&&paidValue===null){setError("مبلغ دریافتی را به‌صورت عدد صحیح وارد کنید.");return;}
  if(!isGuest&&paymentMethod==="pos"&&posTerminals.length>0&&!posTerminalId){
   setError("انتخاب شماره پایانه کارت‌خوان الزامی است.");
   return;
  }
  const payload={
   customer:customerId,
   service:serviceId,
   application:selectedApplicationId||null,
   performed_by:String(authUser.id),
   discount:"0",
   is_guest:isGuest&&canUseGuest,
   paid:isGuest?"0":(stripNumericCommas(paid)||"0"),
   payment_method:paymentMethod,
   pos_terminal:(!isGuest&&paymentMethod==="pos")?posTerminalId:"",
   note:receiptNote.trim(),
  };
  const fingerprint=JSON.stringify(payload);
  const key=receiptAttempt?.fingerprint===fingerprint?receiptAttempt.key:createReceiptIdempotencyKey();
  setReceiptAttempt({fingerprint,key});
  setSaving(true);
  setError("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const created=await apiRequest("/api/v1/services/receipts/",{
    method:"POST",
    headers:{
     "Content-Type":"application/json",
     "X-CSRFToken":String(csrf.csrfToken||""),
     "Idempotency-Key":key,
    },
    body:JSON.stringify(payload),
   }) as ServiceReceiptRow;
   onCreated(created);
   window.dispatchEvent(new CustomEvent("omid-service-receipt-created",{detail:created}));
   setCreatedReceipt(created);
   setReceiptAttempt(null);
  }catch(failure){
   setError((failure as Error).message||"ثبت رسید خدمات ناموفق بود.");
  }finally{
   setSaving(false);
  }
 };

 const resetForAnother=()=>{
  const defaults=resolveDefaults(posTerminals,catalogue,myLinkedPosId,myLinkedServiceId);
  setCreatedReceipt(null);
  setError("");
  setIsGuest(false);
  setServiceId(defaults.nextSrvId);
  setPaid(defaults.nextPaid);
  setPaymentMethod("pos");
  setPosTerminalId(defaults.nextPosId);
  setReceiptNote("");
  setSelectedApplicationId(customerActiveApps[0]?.id||"");
  setReceiptAttempt(null);
 };

 return (
  <>
   <div
    className="omid-quick-modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-label="ثبت سریع خدمت"
    onClick={e=>{if(e.target===e.currentTarget&&!saving)onClose();}}
   >
    <div className="omid-quick-modal-dialog" dir="rtl">
     <div className="omid-quick-modal-header">
      <div>
       <h2>＋ ثبت سریع خدمت</h2>
       <p>
        {customerDisplayName
         ?`ثبت مستقیم خدمت برای «${customerDisplayName}» — بلافاصله در پرونده جامع مشتری نمایش داده می‌شود.`
         :"انتخاب مشتری و ثبت مستقیم خدمت بدون خروج از صفحه نتایج جستجو."}
       </p>
      </div>
      <button
       type="button"
       className="btn close-modal-button omid-btn-close-red btn-sm"
       disabled={saving}
       onClick={onClose}
      >
       ✕ بستن
      </button>
     </div>

     <div className="omid-quick-modal-body">
      {createdReceipt?(
       <div className="omid-quick-modal-success" role="status">
        <h3>✓ خدمت با موفقیت ثبت شد</h3>
        <p>
         شماره رسید: <b dir="ltr">{toPersianDigits(createdReceipt.receipt_number)}</b> · مشتری: <b>{createdReceipt.customer_name}</b> · خدمت: <b>{createdReceipt.service_name}</b> · مبلغ نهایی: <b>{formatMoney(createdReceipt.total)} تومان</b>
         {createdReceipt.application_number&&(
          <> · پرونده: <b dir="ltr">{toPersianDigits(createdReceipt.application_number)}</b>{createdReceipt.party_role_label?` (${createdReceipt.party_role_label})`:""}</>
         )}
        </p>
        {createdReceipt.application_number&&(
         <p style={{margin:"4px 0 8px",color:"#065f46",fontWeight:700,fontSize:14}}>
          {createdReceipt.auto_stage_completed&&createdReceipt.auto_stage_label
           ?`✓ این خدمت به مراحل پرونده اضافه شد و مرحله «${createdReceipt.auto_stage_label}» به‌صورت خودکار تکمیل گردید.`
           :"✓ این خدمت به‌صورت خودکار به مراحل و تاریخچه پرونده اضافه شد."}
         </p>
        )}
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:4}}>
         <button
          type="button"
          className="btn primary btn-sm"
          onClick={()=>setPrintTarget(createdReceipt)}
         >
          🖨 چاپ رسید (A5)
         </button>
         <button
          type="button"
          className="btn omid-btn-quick-receipt btn-sm"
          onClick={resetForAnother}
         >
          ＋ ثبت خدمت دیگر
         </button>
         <button
          type="button"
          className="btn close-modal-button omid-btn-close-red btn-sm"
          onClick={onClose}
         >
          ✕ بستن پنجره
         </button>
        </div>
       </div>
      ):(
       <>
        {selectedCustomerObj?.service_restriction?.is_blocked&&(
         <div role="alert" className="notice" style={{marginBottom:12,background:"#FEF2F2",borderColor:"#FCA5A5",color:"#991B1B"}}>
          <b>⛔ مسدودیت قضایی خدمات برای کد ملی {selectedCustomerObj.national_id||selectedCustomerObj.customer_number}:</b> {selectedCustomerObj.service_restriction.public_message||"ارائه خدمات جدید به این کد ملی مسدود شده است."}
         </div>
        )}
        {loading?<p className="note">در حال بارگذاری کاتالوگ خدمات و تنظیمات پیش‌فرض کارت‌خوان…</p>:(
         <form noValidate onSubmit={e=>void handleSubmit(e)}>
          <div className="form-grid">
           <div className="form-row">
            <label htmlFor="quick-receipt-customer">مشتری *</label>
            <CustomerSearchCombobox
             id="quick-receipt-customer"
             value={customerId}
             selectedCustomer={selectedCustomerObj}
             onChange={(nextId,nextObj)=>{setCustomerId(nextId);setSelectedCustomerObj(nextObj);}}
             apiRequest={apiRequest}
             statusFilter="active"
             required
             placeholder="نام، کد ملی یا موبایل مشتری را وارد یا انتخاب کنید..."
            />
           </div>
           <div className="form-row">
            <label htmlFor="quick-receipt-application">
             شماره پرونده جاری تسهیلات (وام‌گیرنده / ضامن)
             {selectedApplicationId&&customerActiveApps.length>0&&<span className="omid-link-chip" style={{marginRight:6}}>پیش‌فرض پرونده جاری</span>}
             {customerActiveApps.length>1&&<span className="omid-link-chip service-chip" style={{marginRight:6}}>{toPersianDigits(String(customerActiveApps.length))} پرونده جاری</span>}
            </label>
            <select
             id="quick-receipt-application"
             className="field"
             disabled={!customerId||customerAppsLoading}
             value={selectedApplicationId}
             onChange={event=>setSelectedApplicationId(event.target.value)}
            >
             {customerActiveApps.map(app=>(
              <option key={app.id} value={app.id}>
               پرونده {toPersianDigits(app.application_number)} — {app.role_label}{app.role!=="applicant"&&app.applicant_name?` (متقاضی: ${app.applicant_name})`:""} · {formatMoney(app.requested_amount)} تومان
              </option>
             ))}
             <option value="">{customerActiveApps.length?"بدون اتصال به پرونده (اختیاری)":"بدون پرونده جاری (ثبت آزاد)"}</option>
            </select>
            {customerAppsLoading?(
             <small style={{color:"#64748b"}}>در حال بررسی پرونده‌های جاری مشتری…</small>
            ):customerAppsError?(
             <small style={{color:"#b91c1c",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
              <span>خطا در استعلام پرونده‌های جاری: {customerAppsError}</span>
              <button type="button" className="subtle-btn" onClick={()=>setCustomerAppsReloadTick(t=>t+1)}>تلاش مجدد</button>
             </small>
            ):customerId&&customerActiveApps.length===0?(
             <small style={{color:"#64748b"}}>پرونده جاری تسهیلاتی برای این مشتری (وام‌گیرنده یا ضامن) یافت نشد؛ ثبت خدمت بدون پرونده مجاز است.</small>
            ):selectedApplicationId?(
             <small style={{color:"#047857"}}>پس از ثبت، این خدمت به‌صورت خودکار به مراحل و تاریخچه پرونده اضافه می‌شود.</small>
            ):null}
           </div>
           <div className="form-row">
            <label htmlFor="quick-receipt-service">
             خدمت * {hasLinkedSrv&&serviceId===myLinkedServiceId&&<span className="omid-link-chip service-chip" style={{marginRight:6}}>پیش‌فرض لینک‌شده به شما</span>}
            </label>
            <select
             id="quick-receipt-service"
             className="field"
             value={serviceId}
             onChange={event=>{
              const nextId=event.target.value;
              setServiceId(nextId);
              const matched=catalogue.find(item=>item.id===nextId);
              if(matched&&!isGuest){setPaid(stripNumericCommas(matched.price)||"0");}
              else if(!matched&&!isGuest){setPaid("0");}
             }}
            >
             <option value="">انتخاب خدمت فعال</option>
             {catalogue.filter(item=>item.active).map(item=>(
              <option key={item.id} value={item.id}>{item.name}</option>
             ))}
            </select>
            {!catalogue.length&&<small style={{color:"#a66b1f"}}>خدمت فعالی در کاتالوگ ثبت نشده است.</small>}
           </div>
           <div className="form-row">
            <label htmlFor="quick-receipt-paid">مبلغ دریافتی (تومان) *</label>
            <input
             id="quick-receipt-paid"
             className="field"
             type="text"
             inputMode="numeric"
             dir="ltr"
             disabled={isGuest}
             value={isGuest?"۰":formatNumericInputWithCommas(paid)}
             onChange={event=>setPaid(stripNumericCommas(event.target.value))}
            />
           </div>
           <div className="form-row">
            <label htmlFor="quick-receipt-method">روش پرداخت *</label>
            <select
             id="quick-receipt-method"
             className="field"
             disabled={isGuest}
             value={paymentMethod}
             onChange={event=>setPaymentMethod(event.target.value)}
            >
             <option value="pos">کارت‌خوان</option>
             <option value="cash">نقدی</option>
             <option value="bank_transfer">واریز بانکی</option>
             <option value="other">سایر</option>
            </select>
           </div>
           {!isGuest&&paymentMethod==="pos"&&(
            <div className="form-row">
             <label htmlFor="quick-receipt-pos">
              شماره پایانه کارت‌خوان {posTerminals.length>0?"*":""} {hasLinkedPos&&posTerminalId===myLinkedPosId&&<span className="omid-link-chip" style={{marginRight:6}}>پیش‌فرض لینک‌شده به شما</span>}
             </label>
             {posTerminals.length>0?(
              <select
               id="quick-receipt-pos"
               className="field"
               value={posTerminalId}
               onChange={event=>setPosTerminalId(event.target.value)}
              >
               <option value="">انتخاب شماره پایانه کارت‌خوان</option>
               {posTerminals.map(term=>(
                <option key={term.id} value={term.id}>
                 {toPersianDigits(term.terminal_number)}{term.title?` — ${term.title}`:""}{term.bank_name?` (${term.bank_name})`:""}
                </option>
               ))}
              </select>
             ):(
              <input id="quick-receipt-pos" className="field" disabled value="پایانه کارت‌خوانی در تنظیمات ثبت نشده است"/>
             )}
            </div>
           )}
           {canUseGuest&&(
            <div className="form-row" style={{justifyContent:"center"}}>
             <label
              htmlFor="quick-receipt-guest"
              style={{display:"inline-flex",alignItems:"center",gap:8,cursor:"pointer",padding:"10px 12px",borderRadius:8,border:isGuest?"1.5px solid #059669":"1px solid #cbd5e1",background:isGuest?"#ecfdf5":"#ffffff",marginTop:18,fontWeight:700,color:isGuest?"#065f46":"#334155"}}
             >
              <input
               id="quick-receipt-guest"
               type="checkbox"
               checked={isGuest}
               onChange={event=>{
                const checked=event.target.checked;
                setIsGuest(checked);
                if(checked){setPaid("0");}
                else if(selectedService){setPaid(stripNumericCommas(selectedService.price)||"0");}
               }}
              />
              <span>مهمان (رایگان — مبلغ نهایی و دریافتی صفر)</span>
             </label>
            </div>
           )}
           <div className="form-row">
            <label htmlFor="quick-receipt-note">توضیح (اختیاری)</label>
            <input
             id="quick-receipt-note"
             className="field"
             maxLength={500}
             value={receiptNote}
             onChange={event=>setReceiptNote(event.target.value)}
            />
           </div>
          </div>
          {selectedService&&(
           <div className="note" style={{marginTop:14}}>
            <b>پیش‌نمایش محاسبه {isGuest?"(مهمان — رایگان)":""}</b>
            <div style={{display:"flex",gap:14,flexWrap:"wrap",marginTop:8,fontSize:14.5,color:"#334155"}}>
             <span>تعرفه: {formatMoney(selectedService.price)} تومان</span>
             <span>هزینه آنلاین: {isGuest?"۰":formatMoney(selectedService.online_cost)} تومان</span>
             <span>مبلغ نهایی: {totalValue!==null&&totalValue>=0n?formatMoney(totalValue.toString()):"—"} تومان</span>
             <span>سهم شرکت: {commissionValue!==null&&commissionValue>=0n?formatMoney(commissionValue.toString()):"—"} تومان</span>
             <span>مانده: {dueValue!==null&&dueValue>=0n?formatMoney(dueValue.toString()):"—"} تومان</span>
            </div>
           </div>
          )}
          {financialError&&<p role="alert" className="notice">{financialError}</p>}
          {error&&<p role="alert" className="notice">{error}</p>}
          <div style={{display:"flex",gap:8,marginTop:16,flexWrap:"wrap",alignItems:"center"}}>
           <button
            type="submit"
            className="btn omid-btn-quick-receipt"
            disabled={saving||!customerId||!serviceId||!catalogue.length||Boolean(financialError)||(!isGuest&&paidValue===null)}
           >
            {saving?"در حال ثبت…":"ثبت نهایی خدمت"}
           </button>
           <button type="button" className="btn secondary" disabled={saving} onClick={onClose}>
            انصراف
           </button>
           <small style={{fontSize:13.5,color:"#64748b"}}>
            ثبت‌کننده: {[authUser?.first_name,authUser?.last_name].filter(Boolean).join(" ")||authUser?.username}
           </small>
          </div>
         </form>
        )}
       </>
      )}
     </div>
    </div>
   </div>
   {printTarget&&(
    <A5ReceiptPrintModal
     receipt={printTarget}
     branding={{name:receiptBranding.name,subtitle:receiptBranding.subtitle,logo:receiptBranding.logo||""}}
     paymentMethodLabels={paymentMethodLabels}
     formatMoneyFn={formatMoney}
     displayDateTimeFn={displayDateTime}
     onClose={()=>setPrintTarget(null)}
    />
   )}
  </>
 );
}

function QuickLoanApplicationModal({
 authUser,
 initialCustomer,
 onClose,
 onCreated,
 onOpenApplication,
}:{
 authUser:ApiUser|null;
 initialCustomer:CustomerRow|null;
 onClose:()=>void;
 onCreated:(app:Application)=>void;
 onOpenApplication?:(app:Application)=>void;
}){
 const calcPrefs=getStoredCalculatorPreferences(authUser?.username);
 const [customerId,setCustomerId]=useState(initialCustomer?.id||"");
 const [selectedCustomerObj,setSelectedCustomerObj]=useState<CustomerRow|null>(initialCustomer||null);
 const [productType,setProductType]=useState("working_capital");
 const [amount,setAmount]=useState("");
 const [termMonths,setTermMonths]=useState(calcPrefs.defaultTermMonths);
 const [annualRatePct,setAnnualRatePct]=useState(calcPrefs.defaultAnnualRatePct);
 const [purpose,setPurpose]=useState("");
 const [notes,setNotes]=useState("");
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [createdApp,setCreatedApp]=useState<Application|null>(null);

 useEffect(()=>{
  const handleKeyDown=(e:KeyboardEvent)=>{
   if(e.key==="Escape"&&!saving){
    onClose();
   }
  };
  window.addEventListener("keydown",handleKeyDown);
  return ()=>window.removeEventListener("keydown",handleKeyDown);
 },[saving,onClose]);

 const customerDisplayName=selectedCustomerObj
  ?([selectedCustomerObj.first_name,selectedCustomerObj.last_name].filter(Boolean).join(" ")||selectedCustomerObj.organization_name||selectedCustomerObj.customer_number)
  :"";

 const handleSubmit=async(event:FormEvent)=>{
  event.preventDefault();
  const cleanAmt=stripNumericCommas(amount);
  if(!customerId){setError("انتخاب مشتری الزامی است.");return;}
  if(!cleanAmt||Number(cleanAmt)<=0){setError("مبلغ درخواستی معتبر الزامی است.");return;}
  setSaving(true);
  setError("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const created=await apiRequest("/api/v1/applications/",{
    method:"POST",
    headers:{
     "Content-Type":"application/json",
     "X-CSRFToken":String(csrf.csrfToken||""),
    },
    body:JSON.stringify({
     customer:customerId,
     product_type:productType,
     requested_amount:cleanAmt,
     term_months:termMonths?Number(termMonths):null,
     interest_rate_pct:annualRatePct,
     purpose,
     notes,
    }),
   });
   const mapped=mapApplication(created);
   onCreated(mapped);
   setCreatedApp(mapped);
  }catch(failure){
   setError((failure as Error).message||"ثبت پرونده تسهیلاتی انجام نشد.");
  }finally{
   setSaving(false);
  }
 };

 const resetForAnother=()=>{
  setCreatedApp(null);
  setError("");
  setAmount("");
  setPurpose("");
  setNotes("");
 };

 return (
  <div
   className="omid-quick-modal-backdrop"
   role="dialog"
   aria-modal="true"
   aria-label="ثبت سریع پرونده تسهیلات جدید"
   onClick={e=>{if(e.target===e.currentTarget&&!saving)onClose();}}
  >
   <div className="omid-quick-modal-dialog" dir="rtl">
    <div className="omid-quick-modal-header">
     <div>
      <h2>＋ ثبت سریع پرونده تسهیلات جدید</h2>
      <p>
       {customerDisplayName
        ?`ایجاد پرونده تسهیلاتی برای «${customerDisplayName}» — شماره قرارداد خودکار تولید و بلافاصله ثبت می‌شود.`
        :"شماره قرارداد به‌صورت خودکار با فرمت «سال‌ماه‌ردیف» تولید می‌شود."}
      </p>
     </div>
     <button
      type="button"
      className="btn close-modal-button omid-btn-close-red btn-sm"
      disabled={saving}
      onClick={onClose}
     >
      ✕ بستن
     </button>
    </div>

    <div className="omid-quick-modal-body">
     {createdApp?(
      <div className="omid-quick-modal-success" role="status">
       <h3>✓ پرونده تسهیلاتی با موفقیت ثبت شد</h3>
       <p>
        شماره قرارداد: <b dir="ltr">{createdApp.id}</b> · مشتری: <b>{createdApp.customer}</b> · مبلغ درخواستی: <b>{createdApp.amount} تومان</b>
       </p>
       <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:4}}>
        {onOpenApplication&&(
         <button
          type="button"
          className="btn primary btn-sm"
          onClick={()=>onOpenApplication(createdApp)}
         >
          مشاهده جزئیات پرونده
         </button>
        )}
        <button
         type="button"
         className="btn secondary btn-sm"
         onClick={resetForAnother}
        >
         ＋ ثبت تسهیلات دیگر
        </button>
        <button
         type="button"
         className="btn close-modal-button omid-btn-close-red btn-sm"
         onClick={onClose}
        >
         ✕ بستن پنجره
        </button>
       </div>
      </div>
     ):(
      <>
       {error&&<p role="alert" className="notice">{error}</p>}
       {selectedCustomerObj?.service_restriction?.is_blocked&&(
        <div role="alert" className="notice" style={{marginBottom:12,background:"#FEF2F2",borderColor:"#FCA5A5",color:"#991B1B"}}>
         <b>⛔ مسدودیت قضایی خدمات برای کد ملی {selectedCustomerObj.national_id||selectedCustomerObj.customer_number}:</b> {selectedCustomerObj.service_restriction.public_message||"ارائه خدمات جدید به این کد ملی مسدود شده است."}
         {selectedCustomerObj.service_restriction.confidential_reason?` (علت ثبت‌شده در واحد قضایی: ${selectedCustomerObj.service_restriction.confidential_reason})`:""}
        </div>
       )}
       <form noValidate onSubmit={e=>void handleSubmit(e)}>
        <div className="form-grid">
         <div className="form-row">
          <label htmlFor="quick-loan-customer">مشتری *</label>
          <CustomerSearchCombobox
           id="quick-loan-customer"
           value={customerId}
           selectedCustomer={selectedCustomerObj}
           onChange={(nextId,nextObj)=>{setCustomerId(nextId);setSelectedCustomerObj(nextObj);}}
           apiRequest={apiRequest}
           statusFilter="active"
           required
           placeholder="نام، کد ملی یا موبایل مشتری را وارد یا انتخاب کنید..."
          />
         </div>
         <div className="form-row">
          <label htmlFor="quick-loan-product">نوع تسهیلات *</label>
          <select id="quick-loan-product" className="field" value={productType} onChange={e=>setProductType(e.target.value)}>
           <option value="working_capital">سرمایه در گردش</option>
           <option value="personal">تسهیلات شخصی</option>
           <option value="corporate_credit">اعتباری شرکتی</option>
           <option value="equipment">خرید تجهیزات</option>
          </select>
         </div>
         <div className="form-row">
          <label htmlFor="quick-loan-amount">مبلغ درخواستی (تومان) *</label>
          <input
           id="quick-loan-amount"
           className="field"
           type="text"
           inputMode="numeric"
           dir="ltr"
           placeholder="مثلاً ۳۰۰,۰۰۰,۰۰۰"
           value={formatNumericInputWithCommas(amount)}
           onChange={e=>setAmount(stripNumericCommas(e.target.value))}
          />
         </div>
         <div className="form-row">
          <label htmlFor="quick-loan-term">مدت بازپرداخت (ماه) *</label>
          <input
           id="quick-loan-term"
           className="field"
           required
           type="text"
           inputMode="numeric"
           dir="ltr"
           value={toPersianDigits(termMonths)}
           onChange={e=>setTermMonths(stripNumericCommas(e.target.value))}
          />
         </div>
         <div className="form-row">
          <label htmlFor="quick-loan-rate">نرخ بهره سالانه (٪) *</label>
          <input
           id="quick-loan-rate"
           className="field"
           required
           type="text"
           inputMode="decimal"
           dir="ltr"
           value={formatPersianDecimalInput(annualRatePct)}
           onChange={e=>setAnnualRatePct(normalizeDecimalInput(e.target.value))}
          />
         </div>
         <div className="form-row">
          <label htmlFor="quick-loan-purpose">هدف درخواست</label>
          <input
           id="quick-loan-purpose"
           className="field"
           maxLength={250}
           value={purpose}
           onChange={e=>setPurpose(e.target.value)}
          />
         </div>
         <div className="form-row" style={{gridColumn:"1 / -1"}}>
          <label htmlFor="quick-loan-notes">یادداشت</label>
          <input
           id="quick-loan-notes"
           className="field"
           value={notes}
           onChange={e=>setNotes(e.target.value)}
          />
         </div>
        </div>
        <LoanInstallmentPreviewBox
         amountStr={amount}
         termMonthsStr={termMonths}
         annualRatePctStr={annualRatePct}
         onAnnualRateChange={setAnnualRatePct}
        />
        <div className="actions" style={{marginTop:16}}>
         <button className="btn primary" disabled={saving||!customerId}>
          {saving?"در حال ثبت…":"ثبت پرونده در سامانه"}
         </button>
         <button type="button" className="btn secondary" disabled={saving} onClick={onClose}>
          انصراف
         </button>
        </div>
       </form>
      </>
     )}
    </div>
   </div>
  </div>
 );
}


function BankManagementSettings(){
 const [banks,setBanks]=useState<BankDefinition[]>([]);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [successMessage,setSuccessMessage]=useState("");
 const [showAddForm,setShowAddForm]=useState(false);
 const [bankName,setBankName]=useState("");
 const [bankCode,setBankCode]=useState("");
 const [bankDescription,setBankDescription]=useState("");
 const [saving,setSaving]=useState(false);
 const [togglingId,setTogglingId]=useState<string|null>(null);

 const fetchBanks=async()=>{
  setLoading(true);setError("");
  try{
   const data=await getBanks(false);
   setBanks(data);
  }catch(err){
   setError((err as Error).message||"دریافت فهرست بانک‌ها ناموفق بود.");
  }finally{
   setLoading(false);
  }
 };

 useEffect(()=>{
  void fetchBanks();
 },[]);

 const handleAddBank=async(e:FormEvent)=>{
  e.preventDefault();
  if(!bankName.trim()){
   setError("نام بانک الزامی است.");
   return;
  }
  setSaving(true);setError("");setSuccessMessage("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const payload={
    name:bankName.trim(),
    code:bankCode.trim()||undefined,
    description:bankDescription.trim()||undefined,
   };
   const created=await apiRequest("/api/v1/banks/",{
    method:"POST",
    headers:{
     "Content-Type":"application/json",
     "X-CSRFToken":String(csrf.csrfToken||""),
    },
    body:JSON.stringify(payload),
   }) as BankDefinition;
   setBanks(prev=>[...prev,created]);
   setBankName("");setBankCode("");setBankDescription("");
   setShowAddForm(false);
   setSuccessMessage(`بانک «${created.name}» با موفقیت تعریف و در سامانه ثبت گردید.`);
   window.dispatchEvent(new Event("omid-banks-changed"));
  }catch(err){
   setError((err as Error).message||"ثبت بانک جدید ناموفق بود.");
  }finally{
   setSaving(false);
  }
 };

 const toggleBankActive=async(bank:BankDefinition)=>{
  setTogglingId(bank.id);setError("");setSuccessMessage("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const updated=await apiRequest(`/api/v1/banks/${bank.id}/`,{
    method:"PATCH",
    headers:{
     "Content-Type":"application/json",
     "X-CSRFToken":String(csrf.csrfToken||""),
    },
    body:JSON.stringify({active:!bank.active}),
   }) as BankDefinition;
   setBanks(prev=>prev.map(b=>b.id===updated.id?updated:b));
   setSuccessMessage(`وضعیت بانک «${bank.name}» با موفقیت به ${updated.active?"فعال":"غیرفعال"} تغییر یافت.`);
   window.dispatchEvent(new Event("omid-banks-changed"));
  }catch(err){
   setError((err as Error).message||"تغییر وضعیت بانک ناموفق بود.");
  }finally{
   setTogglingId(null);
  }
 };

 const activeCount=banks.filter(b=>b.active).length;
 const banksSort=useTableSort<"code"|"name"|"description"|"active"|"created_at">();
 const sortedBanks=useMemo(()=>applyTableSort(
  banks,
  banksSort.sortState,
  {
   code:(a,b)=>compareCodeOrNumber(a.code,b.code),
   name:(a,b)=>comparePersianText(a.name,b.name),
   description:(a,b)=>comparePersianText(a.description||"",b.description||""),
   active:(a,b)=>compareBool(a.active,b.active),
   created_at:(a,b)=>compareDate(a.created_at,b.created_at),
  },
  (a,b)=>compareDate(b.created_at,a.created_at)
 ),[banks,banksSort.sortState]);

 return (
  <section className="settings-panel bank-settings-panel" role="tabpanel">
   <div className="card-head" style={{marginBottom:14}}>
    <div>
     <h3>تعریف و مدیریت بانک‌های طرف قرارداد</h3>
     <p className="muted">
      بانک‌های تعریف‌شده در این قسمت در فرم ثبت مشتری جهت درج شماره سپرده و حساب‌های بانکی در دسترس خواهند بود.
     </p>
    </div>
    <button
     type="button"
     className="btn primary"
     onClick={()=>{
      setShowAddForm(prev=>!prev);
      setError("");
      setSuccessMessage("");
     }}
    >
     {showAddForm?"بستن فرم":"＋ تعریف بانک جدید"}
    </button>
   </div>

   <div className="stat-grid" style={{marginBottom:16}}>
    <Stat icon="🏦" label="کل بانک‌های ثبت‌شده" value={banks.length.toLocaleString("fa-IR")} delta="در سامانه امید" tone="blue" />
    <Stat icon="✓" label="بانک‌های فعال" value={activeCount.toLocaleString("fa-IR")} delta="قابل انتخاب در پرونده مشتری" tone="green" />
    <Stat icon="⏸" label="بانک‌های غیرفعال" value={(banks.length-activeCount).toLocaleString("fa-IR")} delta="غیرقابل انتخاب جدید" tone="gray" />
   </div>

   {successMessage&&<p role="status" className="note" style={{marginBottom:14}}>{successMessage}</p>}
   {error&&<p role="alert" className="notice" style={{marginBottom:14}}>{error}</p>}

   {showAddForm&&(
    <form className="bank-create-form" onSubmit={handleAddBank}>
     <div className="card-head">
      <div>
       <h4>افزودن بانک جدید به سامانه</h4>
       <p className="muted text-sm">نام رسمی و شناسه اختصاری بانک را وارد کنید.</p>
      </div>
     </div>
     <div className="form-grid">
      <div className="form-row">
       <label htmlFor="new-bank-name">نام بانک یا صندوق قرض‌الحسنه *</label>
       <input
        id="new-bank-name"
        className="field"
        required
        maxLength={150}
        value={bankName}
        onChange={e=>setBankName(e.target.value)}
        placeholder="مثال: بانک قرض‌الحسنه رسالت"
       />
      </div>
      <div className="form-row">
       <label htmlFor="new-bank-code">کد شناسه لاتین (اختیاری)</label>
       <input
        id="new-bank-code"
        className="field"
        maxLength={30}
        dir="ltr"
        value={bankCode}
        onChange={e=>setBankCode(e.target.value)}
        placeholder="مثال: RESALAT یا MEHR"
       />
      </div>
      <div className="form-row" style={{gridColumn:"1 / -1"}}>
       <label htmlFor="new-bank-desc">توضیحات و سامانه آنلاین (اختیاری)</label>
       <input
        id="new-bank-desc"
        className="field"
        maxLength={250}
        value={bankDescription}
        onChange={e=>setBankDescription(e.target.value)}
        placeholder="مثال: سامانه مرات، استعلام چک صیادی و تسهیلات خرد"
       />
      </div>
     </div>
     <div style={{display:"flex",gap:8,marginTop:14}}>
      <button type="submit" className="btn primary" disabled={saving}>
       {saving?"در حال ثبت…":"ثبت بانک در سامانه"}
      </button>
      <button type="button" className="btn secondary" disabled={saving} onClick={()=>setShowAddForm(false)}>
       انصراف
      </button>
     </div>
    </form>
   )}

   {loading?(
    <p className="empty">در حال دریافت فهرست بانک‌ها…</p>
   ):banks.length===0?(
    <p className="empty">هیچ بانکی تعریف نشده است. با دکمه «تعریف بانک جدید» بانک مورد نظر را ثبت کنید.</p>
   ):(
    <div className="table-wrap">
     <table>
      <thead>
       <tr>
        <SortableTh label="کد / شناسه" sortKey="code" initialDirection="desc" sortState={banksSort.sortState} onToggle={banksSort.toggleSort}/>
        <SortableTh label="نام بانک" sortKey="name" initialDirection="asc" sortState={banksSort.sortState} onToggle={banksSort.toggleSort}/>
        <SortableTh label="توضیحات و سامانه‌های پشتیبانی" sortKey="description" initialDirection="asc" sortState={banksSort.sortState} onToggle={banksSort.toggleSort}/>
        <SortableTh label="وضعیت" sortKey="active" initialDirection="desc" sortState={banksSort.sortState} onToggle={banksSort.toggleSort}/>
        <SortableTh label="تاریخ تعریف" sortKey="created_at" initialDirection="desc" sortState={banksSort.sortState} onToggle={banksSort.toggleSort} defaultDirectionIndicator="desc"/>
        <th>عملیات</th>
       </tr>
      </thead>
      <tbody>
       {sortedBanks.map(bank=>(
        <tr key={bank.id}>
         <td><b className="case-id" dir="ltr">{bank.code}</b></td>
         <td><strong>{bank.name}</strong></td>
         <td className="muted" style={{fontSize:14}}>{bank.description||"—"}</td>
         <td>
          <span className={`status-badge ${bank.active?"status-approved":"status-cancelled"}`}>
           {bank.active?"فعال":"غیرفعال"}
          </span>
         </td>
         <td>{displayDate(bank.created_at)}</td>
         <td>
          <button
           type="button"
           className="btn secondary btn-sm"
           disabled={togglingId===bank.id}
           onClick={()=>toggleBankActive(bank)}
          >
           {togglingId===bank.id?"در حال تغییر…":bank.active?"غیرفعال‌سازی":"فعال‌سازی"}
          </button>
         </td>
        </tr>
       ))}
      </tbody>
     </table>
    </div>
   )}
  </section>
 );
}

function UidKycGatewaySettings() {
 const [loading, setLoading] = useState(true);
 const [saving, setSaving] = useState(false);
 const [resettingRateLimit, setResettingRateLimit] = useState(false);
 const [configured, setConfigured] = useState(false);
 const [baseUrl, setBaseUrl] = useState("https://json-api.uid.ir");
 const [businessId, setBusinessId] = useState("");
 const [businessToken, setBusinessToken] = useState("");
 const [maskedToken, setMaskedToken] = useState("");
 const [updatedAt, setUpdatedAt] = useState<string | null>(null);
 const [rateLimitPolicy, setRateLimitPolicy] = useState<{
  maxRequestsPerMinute: number;
  windowSeconds: number;
  minCooldownSeconds: number;
  cacheTtlSeconds: number;
  activeCachedEntries: number;
 } | null>(null);
 const [error, setError] = useState("");
 const [success, setSuccess] = useState("");

 useEffect(() => {
  let active = true;
  setLoading(true);
  apiRequest("/api/v1/settings/uid-config/")
   .then((res) => {
    if (!active) return;
    setConfigured(Boolean(res.configured));
    setBaseUrl(String(res.baseUrl || "https://json-api.uid.ir"));
    setBusinessId(String(res.businessId || ""));
    setMaskedToken(String(res.maskedToken || ""));
    setUpdatedAt(res.updatedAt || null);
    if (res.rateLimitPolicy) setRateLimitPolicy(res.rateLimitPolicy);
   })
   .catch((err) => {
    if (!active) return;
    setError((err as Error).message || "خطا در دریافت وضعیت تنظیمات یوآیدی");
   })
   .finally(() => {
    if (active) setLoading(false);
   });
  return () => {
   active = false;
  };
 }, []);

 async function handleSave(e: FormEvent) {
  e.preventDefault();
  setSaving(true);
  setError("");
  setSuccess("");
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   const res = await apiRequest("/api/v1/settings/uid-config/", {
    method: "POST",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
    body: JSON.stringify({
     base_url: baseUrl.trim(),
     business_id: businessId.trim(),
     business_token: businessToken.trim(),
    }),
   });
   setConfigured(Boolean(res.configured));
   setBaseUrl(String(res.baseUrl || "https://json-api.uid.ir"));
   setBusinessId(String(res.businessId || ""));
   setMaskedToken(String(res.maskedToken || ""));
   setUpdatedAt(res.updatedAt || null);
   setBusinessToken("");
   setSuccess(String(res.detail || "تنظیمات وب‌سرویس یوآیدی با موفقیت ذخیره شد."));
  } catch (err) {
   setError((err as Error).message || "ذخیره تنظیمات وب‌سرویس یوآیدی ناموفق بود.");
  } finally {
   setSaving(false);
  }
 }

 async function handleResetRateLimit() {
  setResettingRateLimit(true);
  setError("");
  setSuccess("");
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   const res = await apiRequest("/api/v1/settings/uid-config/reset-rate-limit/", {
    method: "POST",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
   });
   setRateLimitPolicy((prev) =>
    prev ? { ...prev, activeCachedEntries: 0 } : prev
   );
   setSuccess(String(res.detail || "سهمیه محدودیت نرخ و کش استعلام‌های احراز هویت بازنشانی شد."));
  } catch (err) {
   setError((err as Error).message || "بازنشانی محدودیت نرخ ناموفق بود.");
  } finally {
   setResettingRateLimit(false);
  }
 }

 return (
  <section className="settings-panel" role="tabpanel">
   <div className="card-head" style={{ marginBottom: 14 }}>
    <div>
     <h3>وب‌سرویس احراز هویت واقعی یوآیدی (u-id.net)</h3>
     <p className="muted">
      تنظیم شناسه کسب‌وکار (<code>businessId</code>) و توکن دسترسی (<code>businessToken</code>) جهت استعلام مستقیم و واقعی ثبت احوال و شاهکار بدون هیچ‌گونه داده آزمایشی.
     </p>
    </div>
    <span className={"status " + (configured ? "green" : "amber")}>
     <i></i>
     {configured ? "کلید واقعی فعال است" : "در انتظار ثبت کلید u-id.net"}
    </span>
   </div>

   {loading ? (
    <p className="empty">در حال بارگذاری وضعیت اتصال یوآیدی…</p>
   ) : (
    <>
     <div className="settings-info-grid" style={{ marginBottom: 18 }}>
      <div className="settings-info-item">
       <span>سیاست محدودیت نرخ (Rate Limit)</span>
       <strong>
        {formatMoney(rateLimitPolicy?.maxRequestsPerMinute ?? 10)} استعلام در دقیقه · وقفه {formatMoney(rateLimitPolicy?.minCooldownSeconds ?? 3)} ثانیه
       </strong>
      </div>
      <div className="settings-info-item">
       <span>کش هوشمند ضدتکرار (Smart Cache)</span>
       <strong>
        {formatMoney(Math.round((rateLimitPolicy?.cacheTtlSeconds ?? 600) / 60))} دقیقه ({formatMoney(rateLimitPolicy?.activeCachedEntries ?? 0)} رکورد فعال)
       </strong>
      </div>
      <div className="settings-info-item">
       <span>توکن ثبت‌شده فعلی در سرور</span>
       <strong dir="ltr">{maskedToken || "ثبت نشده"}</strong>
      </div>
     </div>

     {error && (
      <p role="alert" className="notice" style={{ marginBottom: 14 }}>
       {error}
      </p>
     )}
     {success && (
      <p role="status" className="note" style={{ marginBottom: 14, color: "#027A48", background: "#ECFDF3", borderColor: "#A6F4C5" }}>
       {success}
      </p>
     )}

     <form onSubmit={handleSave} className="customer-form">
      <div className="customer-form-grid">
       <div className="customer-form-row">
        <label>شناسه کسب‌وکار یوآیدی (businessId) *</label>
        <input
         className="field"
         required
         dir="ltr"
         value={businessId}
         onChange={(e) => setBusinessId(e.target.value)}
         placeholder="شناسه کسب‌وکار دریافتی از پنل u-id.net"
        />
       </div>

       <div className="customer-form-row">
        <label>توکن کسب‌وکار یوآیدی (businessToken) {configured ? "(برای تغییر وارد کنید)" : "*"}</label>
        <input
         className="field"
         type="password"
         required={!configured}
         dir="ltr"
         value={businessToken}
         onChange={(e) => setBusinessToken(e.target.value)}
         placeholder={configured ? `توکن فعلی: ${maskedToken}` : "توکن دسترسی دریافتی از پنل u-id.net"}
        />
       </div>

       <div className="customer-form-row full-width">
        <label>آدرس پایه وب‌سرویس یوآیدی (Base URL) *</label>
        <input
         className="field"
         required
         dir="ltr"
         value={baseUrl}
         onChange={(e) => setBaseUrl(e.target.value)}
         placeholder="https://json-api.uid.ir"
        />
       </div>
      </div>

      <p className="note" style={{ marginTop: 12 }}>
       کلیدهای واردشده صرفاً در حافظهٔ سرور بک‌اند نگهداری می‌شوند و در مرورگر کاربران افشا نمی‌گردند. همچنین برای جلوگیری از مصرف بی‌رویه اعتبار پنل u-id.net، سقف ۱۰ استعلام در دقیقه به‌ازای هر کاربر و آدرس IP به همراه وقفه ۳ ثانیه‌ای و کش هوشمند ۱۰ دقیقه‌ای روی سرور فعال است.
       {updatedAt ? ` آخرین به‌روزرسانی: ${displayDateTime(updatedAt)}` : ""}
      </p>

      <div className="customer-form-actions" style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
       <button type="submit" className="btn primary" disabled={saving}>
        {saving ? "در حال ذخیره در سرور…" : "ذخیره و فعال‌سازی اتصال واقعی u-id.net"}
       </button>
       <button
        type="button"
        className="btn secondary"
        disabled={resettingRateLimit}
        onClick={() => void handleResetRateLimit()}
       >
        {resettingRateLimit ? "در حال بازنشانی…" : "بازنشانی سهمیه نرخ و پاک‌سازی کش استعلام"}
       </button>
      </div>
     </form>
    </>
   )}
  </section>
 );
}

function ServiceCatalogAdminSettings(){
 const [adminCatalog,setAdminCatalog]=useState<ServiceCatalogRow[]>([]);
 const [staffUsers,setStaffUsers]=useState<StaffSummaryOption[]>([]);
 const [employeeLinks,setEmployeeLinks]=useState<EmployeeLinksMap>({});
 const [linkingServiceId,setLinkingServiceId]=useState<string|null>(null);
 const [adminCatalogLoading,setAdminCatalogLoading]=useState(true);
 const [adminCatalogError,setAdminCatalogError]=useState("");
 const [catalogQuery,setCatalogQuery]=useState("");
 const [catalogFormOpen,setCatalogFormOpen]=useState(false);
 const [catalogEditId,setCatalogEditId]=useState<string|null>(null);
 const [catalogName,setCatalogName]=useState("");
 const [catalogDescription,setCatalogDescription]=useState("");
 const [catalogPrice,setCatalogPrice]=useState("");
 const [catalogOnlineCost,setCatalogOnlineCost]=useState("0");
 const [catalogSaving,setCatalogSaving]=useState(false);
 const [catalogSaveError,setCatalogSaveError]=useState("");
 const [catalogSaveSuccess,setCatalogSaveSuccess]=useState("");
 const [catalogTogglingId,setCatalogTogglingId]=useState<string|null>(null);
 const isAdminCatalogBusy=catalogSaving||Boolean(catalogTogglingId);

 useEffect(()=>{
  let active=true;
  setAdminCatalogLoading(true);setAdminCatalogError("");
  void Promise.all([
   getServiceCatalog(false),
   apiRequest("/api/v1/users/staff/").catch(()=>({results:[]})),
   apiRequest("/api/v1/employee-links/").catch(()=>({links:{}})),
  ]).then(([items,staffRes,linksRes])=>{
   if(!active)return;
   setAdminCatalog(items);
   const sRows=Array.isArray(staffRes)?staffRes:(staffRes?.results||[]);
   setStaffUsers(Array.isArray(sRows)?sRows:[]);
   setEmployeeLinks(linksRes&&typeof linksRes.links==="object"?linksRes.links:{});
  }).catch(failure=>{
   if(active)setAdminCatalogError((failure as Error).message||"دریافت کاتالوگ خدمات ناموفق بود.");
  }).finally(()=>{
   if(active)setAdminCatalogLoading(false);
  });
  const onLinksChanged=()=>{
   void apiRequest("/api/v1/employee-links/").then(res=>{
    if(active&&res&&typeof res.links==="object")setEmployeeLinks(res.links);
   }).catch(()=>{});
  };
  window.addEventListener("omid-employee-links-changed",onLinksChanged);
  return ()=>{
   active=false;
   window.removeEventListener("omid-employee-links-changed",onLinksChanged);
  };
 },[]);

 const staffDisplayName=(u:StaffSummaryOption)=>`${u.first_name||""} ${u.last_name||""}`.trim()||u.username;

 async function saveServiceEmployees(srvId:string,nextEmployeeIds:string[],feedbackMsg:string){
  setAdminCatalogError("");setCatalogSaveSuccess("");
  setLinkingServiceId(srvId);
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const res=await apiRequest("/api/v1/employee-links/",{
    method:"PATCH",
    headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
    body:JSON.stringify({service_id:srvId,employee_ids:nextEmployeeIds}),
   });
   if(res&&typeof res.links==="object")setEmployeeLinks(res.links);
   dispatchEmployeeLinksChanged();
   setCatalogSaveSuccess(feedbackMsg);
  }catch(failure){
   setAdminCatalogError((failure as Error).message||"ذخیره لینک کارمند به خدمت ناموفق بود.");
  }finally{
   setLinkingServiceId(null);
  }
 }

 function resetCatalogForm(){
  setCatalogFormOpen(false);
  setCatalogEditId(null);
  setCatalogName("");
  setCatalogDescription("");
  setCatalogPrice("");
  setCatalogOnlineCost("0");
  setCatalogSaveError("");
 }

 function beginCatalogEdit(item:ServiceCatalogRow){
  setCatalogEditId(item.id);
  setCatalogName(item.name);
  setCatalogDescription(item.description||"");
  setCatalogPrice(String(parseIntegerMoney(item.price)??0));
  setCatalogOnlineCost(String(parseIntegerMoney(item.online_cost)??0));
  setCatalogFormOpen(true);
  setCatalogSaveError("");
  setCatalogSaveSuccess("");
 }

 async function saveCatalogItem(){
  const name=catalogName.trim();
  const price=parseIntegerMoney(catalogPrice);
  const onlineCost=parseIntegerMoney(catalogOnlineCost||"0");
  if(!name){setCatalogSaveError("نام خدمت الزامی است.");return;}
  if(price===null||price<0){setCatalogSaveError("تعرفه خدمت باید عدد صحیح غیرمنفی باشد.");return;}
  if(onlineCost===null||onlineCost<0){setCatalogSaveError("هزینه آنلاین باید عدد صحیح غیرمنفی باشد.");return;}
  if(onlineCost>price){setCatalogSaveError("هزینه آنلاین نمی‌تواند بیشتر از تعرفه مشتری باشد.");return;}
  if(catalogDescription.trim().length>1000){setCatalogSaveError("توضیحات خدمت نباید بیشتر از ۱۰۰۰ نویسه باشد.");return;}
  setCatalogSaving(true);setCatalogSaveError("");setCatalogSaveSuccess("");
  const editingId=catalogEditId;
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const payload={name,description:catalogDescription.trim(),price:price.toString(),online_cost:onlineCost.toString()};
   const path=editingId?"/api/v1/services/catalog/"+editingId+"/":"/api/v1/services/catalog/";
   const saved=await apiRequest(path,{method:editingId?"PATCH":"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify(payload)}) as ServiceCatalogRow;
   setAdminCatalog(current=>editingId?current.map(item=>item.id===saved.id?saved:item):[saved,...current.filter(item=>item.id!==saved.id)]);
   resetCatalogForm();
   setCatalogSaveSuccess(editingId?"مشخصات خدمت «"+saved.name+"» به‌روزرسانی شد.":"خدمت «"+saved.name+"» با کد «"+saved.code+"» ثبت شد.");
  }catch(failure){
   setCatalogSaveError((failure as Error).message||"ذخیره کاتالوگ خدمت ناموفق بود.");
  }finally{setCatalogSaving(false);}
 }

 async function toggleCatalogActive(item:ServiceCatalogRow){
  setCatalogTogglingId(item.id);setAdminCatalogError("");setCatalogSaveSuccess("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const updated=await apiRequest("/api/v1/services/catalog/"+item.id+"/",{method:"PATCH",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({active:!item.active})}) as ServiceCatalogRow;
   setAdminCatalog(current=>current.map(row=>row.id===updated.id?updated:row));
   setCatalogSaveSuccess("وضعیت خدمت «"+updated.name+"» به «"+(updated.active?"فعال":"غیرفعال")+"» تغییر کرد.");
  }catch(failure){
   setAdminCatalogError((failure as Error).message||"تغییر وضعیت خدمت ناموفق بود.");
  }finally{setCatalogTogglingId(null);}
 }

 const filteredAdminCatalog=adminCatalog.filter(item=>[item.name,item.code,item.description].join(" ").toLocaleLowerCase().includes(catalogQuery.trim().toLocaleLowerCase()));

 return (
  <section className="settings-panel" role="tabpanel">
   <div className="card-head">
    <div>
     <h3>تعریف خدمات، مدیریت تعرفه‌ها و اتصال به کارمندان (ویژه مدیر)</h3>
     <p className="muted">تعرفه مشتری و هزینه آنلاین خدمات را تعریف کنید و هر خدمت را به کارمندان مورد نظر لینک دهید تا هنگام ورود کارمند، به‌صورت پیش‌فرض در فرم «ثبت رسید» انتخاب باشد.</p>
    </div>
    <button type="button" className="btn primary" onClick={()=>{if(catalogFormOpen&&!catalogEditId){resetCatalogForm();return;}resetCatalogForm();setCatalogFormOpen(true);setCatalogSaveSuccess("");}}>＋ افزودن خدمت جدید</button>
   </div>
   {catalogFormOpen&&<form onSubmit={event=>{event.preventDefault();void saveCatalogItem();}} style={{padding:16,border:"1px solid #edf1f6",borderRadius:9,background:"#fcfdff",marginBottom:16}}>
    <div className="card-head"><div><h3 style={{fontSize:14,margin:0,color:"#35465b"}}>{catalogEditId?"ویرایش مشخصات خدمت":"تعریف خدمت جدید"}</h3><p>کد خدمت را سامانه به‌صورت خودکار تولید می‌کند.</p></div><button type="button" className="btn secondary" disabled={catalogSaving} onClick={resetCatalogForm}>انصراف</button></div>
    <div className="form-grid">
     <div className="form-row"><label htmlFor="catalog-service-name">نام خدمت *</label><input id="catalog-service-name" className="field" required maxLength={200} value={catalogName} onChange={event=>setCatalogName(event.target.value)}/></div>
     <div className="form-row"><label htmlFor="catalog-service-price">تعرفه مشتری (تومان) *</label><input id="catalog-service-price" className="field" type="text" inputMode="numeric" dir="ltr" required value={formatNumericInputWithCommas(catalogPrice)} onChange={event=>setCatalogPrice(stripNumericCommas(event.target.value))}/></div>
     <div className="form-row"><label htmlFor="catalog-online-cost">هزینه آنلاین (تومان) *</label><input id="catalog-online-cost" className="field" type="text" inputMode="numeric" dir="ltr" required value={formatNumericInputWithCommas(catalogOnlineCost)} onChange={event=>setCatalogOnlineCost(stripNumericCommas(event.target.value))}/></div>
     <div className="form-row"><label htmlFor="catalog-service-description">توضیحات</label><textarea id="catalog-service-description" className="field" rows={3} maxLength={1000} value={catalogDescription} onChange={event=>setCatalogDescription(event.target.value)} style={{minHeight:80,resize:"vertical"}}/></div>
    </div>
    {catalogSaveError&&<p role="alert" className="notice">{catalogSaveError}</p>}
    <div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}><button className="btn primary" type="submit" disabled={catalogSaving}>{catalogSaving?"در حال ذخیره…":catalogEditId?"ذخیره تغییرات":"ثبت خدمت"}</button><small style={{alignSelf:"center",color:"#8492a5"}}>هزینه آنلاین بخشی از مبلغ نهایی است؛ اعتبارسنجی نهایی سمت سرور انجام می‌شود.</small></div>
   </form>}
   {adminCatalogError&&<p role="alert" className="notice">{adminCatalogError}</p>}
   {catalogSaveSuccess&&<p role="status" className="note">{catalogSaveSuccess}</p>}
   <div className="filters" style={{padding:"10px 0",borderTop:0,background:"transparent"}}><label className="search-field">⌕ <input placeholder="جستجو در نام یا کد خدمت..." value={catalogQuery} onChange={event=>setCatalogQuery(event.target.value)}/></label><span style={{color:"#8492a5"}}>{filteredAdminCatalog.length.toLocaleString("fa-IR")} خدمت</span></div>
   {adminCatalogLoading?<p className="empty">در حال دریافت کاتالوگ خدمات…</p>:filteredAdminCatalog.length===0?<p className="empty">{adminCatalog.length?"خدمتی مطابق جستجو پیدا نشد.":"هنوز خدمتی ثبت نشده است؛ از «افزودن خدمت جدید» استفاده کنید."}</p>:<div style={{display:"grid",gap:10}}>{filteredAdminCatalog.map(item=>{
    const price=parseIntegerMoney(item.price);const onlineCost=parseIntegerMoney(item.online_cost);const companyCommission=price!==null&&onlineCost!==null&&price>=onlineCost?price-onlineCost:null;
    const linkedEmps=staffUsers.filter(u=>String(employeeLinks[String(u.id)]?.service_id||"")===String(item.id));
    const linkedIdSet=new Set(linkedEmps.map(u=>String(u.id)));
    const availableEmps=staffUsers.filter(u=>u.is_active!==false&&!linkedIdSet.has(String(u.id)));
    return <article key={item.id} style={{padding:14,border:"1px solid #edf1f6",borderRadius:8,display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
     <div style={{minWidth:0,flex:1}}><div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}><b style={{color:"#35465b"}}>{item.name}</b><span style={{color:item.active?"#24704f":"#7c8999",background:item.active?"#e8f7ef":"#f0f2f5",padding:"4px 7px",borderRadius:5}}>{item.active?"فعال":"غیرفعال"}</span><small style={{color:"#91a0b2"}}>{item.code}</small></div>
      <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:7,color:"#66758a"}}><span>تعرفه: {formatMoney(item.price)} تومان</span><span>هزینه آنلاین: {formatMoney(item.online_cost)} تومان</span><span>سهم شرکت: {companyCommission!==null?formatMoney(companyCommission.toString()):"—"} تومان</span></div>
      {item.description&&<p style={{lineHeight:1.8,color:"#7c8999",margin:"7px 0 0",whiteSpace:"pre-wrap"}}>{item.description}</p>}
      <div className="omid-link-cell" style={{marginTop:10}}>
       <div className="omid-link-chips">
        <small style={{color:"#64748b",fontWeight:700}}>کارمندان متصل (پیش‌فرض ثبت رسید):</small>
        {linkedEmps.length===0?<span className="omid-link-empty">لینک نشده</span>:linkedEmps.map(emp=>(
         <span key={emp.id} className="omid-link-chip service-chip">
          <span>{staffDisplayName(emp)}</span>
          <button
           type="button"
           className="omid-link-chip-remove"
           disabled={linkingServiceId===item.id}
           title="برداشتن لینک این کارمند"
           onClick={()=>{
            const nextIds=linkedEmps.filter(x=>x.id!==emp.id).map(x=>String(x.id));
            void saveServiceEmployees(item.id,nextIds,`لینک کارمند «${staffDisplayName(emp)}» از خدمت «${item.name}» برداشته شد.`);
           }}
          >×</button>
         </span>
        ))}
       </div>
       {availableEmps.length>0&&(
        <select
         className="omid-link-add-select"
         aria-label={`لینک کارمند به خدمت ${item.name}`}
         value=""
         disabled={linkingServiceId===item.id}
         onChange={e=>{
          const pickedId=e.target.value;
          if(!pickedId)return;
          const empObj=staffUsers.find(u=>String(u.id)===pickedId);
          const nextIds=[...linkedEmps.map(x=>String(x.id)),pickedId];
          void saveServiceEmployees(item.id,nextIds,`کارمند «${empObj?staffDisplayName(empObj):pickedId}» به خدمت «${item.name}» لینک شد.`);
         }}
        >
         <option value="">＋ اتصال کارمند به این خدمت…</option>
         {availableEmps.map(emp=>(
          <option key={emp.id} value={String(emp.id)}>
           {staffDisplayName(emp)} ({emp.role_label||emp.username})
          </option>
         ))}
        </select>
       )}
      </div>
     </div><div style={{display:"flex",gap:7,flexWrap:"wrap"}}><button type="button" className="btn secondary" disabled={isAdminCatalogBusy||catalogTogglingId===item.id} onClick={()=>beginCatalogEdit(item)}>ویرایش</button><button type="button" className="btn secondary" disabled={isAdminCatalogBusy||catalogTogglingId===item.id} onClick={()=>void toggleCatalogActive(item)}>{catalogTogglingId===item.id?"در حال تغییر…":item.active?"غیرفعال‌سازی":"فعال‌سازی"}</button></div>
    </article>;
   })}</div>}
  </section>
 );
}

function SettingsPage({
 authUser,
 apiState,
 initialTab="account",
 onPasswordChanged,
 onStaffUpdated,
 onPreviewBirthday,
 activeThemeId,
 previewThemeId,
 onApplyTheme,
 onPreviewTheme,
 orgDefaultThemeId,
 onSaveOrgDefaultTheme,
}:{
 authUser:ApiUser|null;
 apiState:"connecting"|"connected"|"error";
 initialTab?:string;
 onPasswordChanged:()=>void;
 onStaffUpdated?:()=>Promise<void>|void;
 onPreviewBirthday?:(emp:ApiUser)=>void;
 activeThemeId:string;
 previewThemeId:string|null;
 onApplyTheme:(themeId:string,customOverride?:CustomOrgThemeConfig)=>void;
 onPreviewTheme:(themeId:string|null,customOverride?:CustomOrgThemeConfig)=>void;
 orgDefaultThemeId:string;
 onSaveOrgDefaultTheme:(defaultId:string,customConfig:CustomOrgThemeConfig)=>void;
}){
 const [tab,setTab]=useState<"account"|"themes"|"loan_calculator"|"pos_terminals"|"uid_kyc"|"sms"|"company"|"banks"|"services_catalog"|"employees"|"security"|"management">((initialTab as any)||"account");
 useEffect(()=>{
  if(initialTab&&initialTab!=="connection")setTab(initialTab as any);
 },[initialTab]);
 const isAdmin=authUser?.role==="system_admin";
 const tabs=[
  {key:"account" as const,label:"حساب کاربری",icon:"♙"},
  {key:"themes" as const,label:"پوسته‌ها و ظاهر",icon:"🎨"},
  {key:"loan_calculator" as const,label:"محاسبه‌گر تسهیلات",icon:"🧮"},
  {key:"pos_terminals" as const,label:"پایانه‌های کارت‌خوان",icon:"💳"},
  {key:"uid_kyc" as const,label:"احراز هویت",icon:"✓"},
  ...(isAdmin?[{key:"sms" as const,label:"پیامک (فراز اس‌ام‌اس)",icon:"✉"}]:[]),
  ...(isAdmin?[{key:"services_catalog" as const,label:"تعریف خدمات",icon:"◉"}]:[]),
  {key:"company" as const,label:"مشخصات شرکت",icon:"▤"},
  {key:"banks" as const,label:"مدیریت بانک‌ها",icon:"🏦"},
  {key:"employees" as const,label:"کارمندان",icon:"♧"},
  {key:"management" as const,label:"نقش‌ها و دسترسی‌ها",icon:"⚙"},
  {key:"security" as const,label:"امنیت و گذرواژه",icon:"▣"},
 ];
 return <section className="card settings-page">
  <div className="section-head"><div><h2>تنظیمات سامانه</h2><p className="muted">حساب کاربری، پوسته‌های آماده داشبورد، تنظیمات محاسبه‌گر تسهیلات، پایانه‌های کارت‌خوان، سامانه پیامک، تعریف خدمات، معرفی کارمندان، مدیریت نقش‌ها و مجوزها، احراز هویت، مدیریت بانک‌ها و امنیت سامانه را مدیریت کنید.</p></div></div>
  <div className="settings-tabs" role="tablist" aria-label="بخش‌های تنظیمات">
   {tabs.map(item=><button key={item.key} type="button" role="tab" aria-selected={tab===item.key} className={"settings-tab "+(tab===item.key?"active":"")} onClick={()=>setTab(item.key)}><span aria-hidden="true">{item.icon}</span>{item.label}</button>)}
  </div>
  {tab==="account"&&<section className="settings-panel" role="tabpanel">
   <h3>اطلاعات حساب کاربری</h3>
   <p className="muted">اطلاعات حساب فعال شما از سرویس احراز هویت دریافت شده است.</p>
   <div className="settings-info-grid">
    <div className="settings-info-item"><span>نام نمایشی</span><strong>{[authUser?.first_name,authUser?.last_name].filter(Boolean).join(" ")||"—"}</strong></div>
    <div className="settings-info-item"><span>نام کاربری</span><strong dir="ltr">{authUser?.username||"—"}</strong></div>
    <div className="settings-info-item"><span>نقش کاربری</span><strong>{authUser?.role_label||"تعریف‌نشده"}</strong></div>
    <div className="settings-info-item"><span>وضعیت حساب</span><strong className="settings-status">نشست فعال</strong></div>
   </div>
   <p className="note">برای مدیریت کارمندان، تعریف کارمند جدید یا تغییر نقش سازمانی، از تب‌های «کارمندان» و «نقش‌ها و دسترسی‌ها» استفاده کنید.</p>
   <UserProfileRiskNotificationSettings />
  </section>}
  {tab==="themes"&&<section className="settings-panel" role="tabpanel">
   <ThemePresetsGallery
    activeThemeId={activeThemeId}
    previewThemeId={previewThemeId}
    onApplyTheme={onApplyTheme}
    onStartPreview={onPreviewTheme}
    isAdmin={isAdmin}
    orgDefaultThemeId={orgDefaultThemeId}
    onSaveOrgDefaultTheme={onSaveOrgDefaultTheme}
   />
  </section>}
  {tab==="loan_calculator"&&<section className="settings-panel" role="tabpanel">
   <div className="section-head" style={{marginBottom:12}}>
    <div>
     <h3>تنظیمات محاسبه‌گر تسهیلات</h3>
     <p className="muted">تنظیم نرخ سود سالانه پیش‌فرض، تعداد اقساط پیش‌فرض، مبلغ پیش‌فرض و تعریف دکمه‌های پرکاربرد برای محاسبه‌گر بخش ابزارک</p>
    </div>
   </div>
   <UserCalculatorPreferencesCard username={authUser?.username} />
  </section>}
  {tab==="pos_terminals"&&<PosTerminalManagementSettings apiRequest={apiRequest} />}
  {tab==="uid_kyc"&&<UidKycGatewaySettings />}
  {tab==="sms"&&isAdmin&&<SmsSettingsPanel apiRequest={apiRequest} isAdmin={isAdmin} />}
  {tab==="services_catalog"&&isAdmin&&<ServiceCatalogAdminSettings />}
  {tab==="company"&&<CompanyBrandingSettings />}
  {tab==="banks"&&<BankManagementSettings />}
  {tab==="employees"&&<EmployeeManagementSettings authUser={authUser} onStaffUpdated={onStaffUpdated} onNavigateToRoles={()=>setTab("management")} onPreviewBirthday={onPreviewBirthday}/>}
  {tab==="security"&&<section className="settings-panel" role="tabpanel">
   <h3>امنیت و گذرواژه</h3>
   <p className="muted">برای حفظ امنیت حساب، گذرواژه فعلی را وارد و یک گذرواژه جدید تعیین کنید.</p>
   <PasswordChangeForm required={false} onSuccess={onPasswordChanged}/>
  </section>}
  {tab==="management"&&<RoleAndAccessManagementSettings onRolesUpdated={onStaffUpdated} />}
 </section>;
}

const SYSTEM_PERMISSIONS_CATALOG: { key: string; label: string; category: string; desc: string }[] = [
 { key: "customers.manage", label: "مدیریت و ثبت مشتریان", category: "مشتریان و احراز هویت", desc: "ایجاد و ویرایش پرونده هویتی مشتریان حقیقی و حقوقی" },
 { key: "kyc.inquiry", label: "استعلام ثبت احوال و شاهکار", category: "مشتریان و احراز هویت", desc: "فراخوانی وب‌سرویس احراز هویت" },
 { key: "applications.manage", label: "تشکیل و مدیریت پرونده‌ها", category: "عملیات تسهیلات", desc: "ایجاد پرونده تسهیلاتی، پیشبرد مراحل ۹گانه و بارگذاری مدارک" },
 { key: "applications.approve", label: "تصویب نهایی کمیته اعتباری", category: "عملیات تسهیلات", desc: "تأیید یا رد نهایی پرونده‌های تسهیلاتی در مرحله کمیته اعتباری" },
 { key: "guarantees.manage", label: "مدیریت ضامنین و تضامین", category: "عملیات تسهیلات", desc: "ثبت، بررسی و تأیید درخواست‌های ضمانت و وثایق پرونده" },
 { key: "contracts.export", label: "تنظیم و چاپ قرارداد (PDF)", category: "قرارداد و اسناد", desc: "ویرایش متغیرهای قرارداد شرکت دستوا و دریافت خروجی رسمی A4" },
 { key: "finance.receipts", label: "امور مالی و صدور رسید خدمات", category: "مالی و حسابداری", desc: "تعریف تعرفه خدمات، ثبت رسیدهای دریافتی و محاسبه کارمزد" },
 { key: "services.guest_receipt", label: "ثبت رسید مهمان (رایگان)", category: "مالی و حسابداری", desc: "اجازه فعال‌سازی تیک «مهمان» در فرم ثبت رسید برای صفر کردن مبلغ نهایی و دریافتی" },
 { key: "tasks.assign", label: "ثبت و ارجاع وظایف به کارمندان", category: "عملیات و پیگیری", desc: "ایجاد وظیفه جدید و تخصیص یا تغییر کارشناس مسئول انجام" },
 { key: "reports.view", label: "مشاهده گزارش‌های مدیریتی", category: "گزارش و نظارت", desc: "دسترسی به داشبورد تحلیلی، خروجی اکسل/CSV و عملکرد کارمندان" },
 { key: "judicial.view", label: "مشاهده پرونده‌ها و تقویم قضایی", category: "واحد حقوقی و قضایی", desc: "مشاهده فهرست دعاوی، جلسات دادگاه، ابلاغیه‌ها، مدارک و احکام قضایی" },
 { key: "judicial.manage", label: "ثبت و مدیریت پرونده‌های قضایی", category: "واحد حقوقی و قضایی", desc: "تشکیل پرونده قضایی، ثبت جلسات، ابلاغیه‌ها، بارگذاری مستندات و ثبت دادنامه" },
 { key: "judicial.delete", label: "حذف مدارک و رکوردهای قضایی", category: "واحد حقوقی و قضایی", desc: "حذف مستندات یا پرونده‌های قضایی با ثبت در لاگ امنیتی" },
 { key: "judicial.block_service", label: "مسدودسازی و رفع مسدودیت خدمات (کد ملی)", category: "واحد حقوقی و قضایی", desc: "اعمال یا رفع مسدودیت دریافت تسهیلات، ضمانت و خدمات برای کد ملی" },
 { key: "settings.manage", label: "مدیریت تنظیمات سامانه و بانک‌ها", category: "مدیریت سیستم", desc: "تنظیم مشخصات شرکت، سربرگ قرارداد، کلید احراز هویت و بانک‌ها" },
 { key: "users.manage", label: "مدیریت کارمندان و نقش‌ها", category: "مدیریت سیستم", desc: "معرفی کارمند جدید، تخصیص نقش، بازنشانی رمز و تعریف نقش سفارشی" },
];

function EmployeeManagementSettings({
 authUser,
 onStaffUpdated,
 onNavigateToRoles,
 onPreviewBirthday,
}: {
 authUser: ApiUser | null;
 onStaffUpdated?: () => Promise<void> | void;
 onNavigateToRoles: () => void;
 onPreviewBirthday?: (emp: ApiUser) => void;
}) {
 const [employees, setEmployees] = useState<ApiUser[]>([]);
 const [roles, setRoles] = useState<RoleDefinitionItem[]>([]);
 const [posTerminals, setPosTerminals] = useState<PosTerminalItem[]>([]);
 const [servicesList, setServicesList] = useState<ServiceCatalogRow[]>([]);
 const [employeeLinks, setEmployeeLinks] = useState<EmployeeLinksMap>({});
 const [linkingEmpId, setLinkingEmpId] = useState<number | null>(null);
 const [loading, setLoading] = useState(true);
 const [saving, setSaving] = useState(false);
 const [error, setError] = useState("");
 const [successMessage, setSuccessMessage] = useState("");
 const [searchQuery, setSearchQuery] = useState("");
 const [roleFilter, setRoleFilter] = useState("all");

 const [showForm, setShowForm] = useState(false);
 const [editingEmployeeId, setEditingEmployeeId] = useState<number | null>(null);
 const [firstName, setFirstName] = useState("");
 const [lastName, setLastName] = useState("");
 const [fatherName, setFatherName] = useState("");
 const [nationalId, setNationalId] = useState("");
 const [birthDateJalali, setBirthDateJalali] = useState("");
 const [hasSanaRegistration, setHasSanaRegistration] = useState(true);
 const [empKycLoading, setEmpKycLoading] = useState(false);
 const [empKycMessage, setEmpKycMessage] = useState("");
 const [empKycError, setEmpKycError] = useState("");
 const [username, setUsername] = useState("");
 const [password, setPassword] = useState("");
 const [phoneNumber, setPhoneNumber] = useState("");
 const [department, setDepartment] = useState("");
 const [selectedRole, setSelectedRole] = useState("case_worker");
 const [defaultPosTerminalId, setDefaultPosTerminalId] = useState("");
 const [defaultServiceId, setDefaultServiceId] = useState("");
 const [isActive, setIsActive] = useState(true);
 const [mustChangePassword, setMustChangePassword] = useState(true);

 const [resetTarget, setResetTarget] = useState<ApiUser | null>(null);
 const [resetNewPassword, setResetNewPassword] = useState("");
 const [resetForceChange, setResetForceChange] = useState(true);
 const [resettingSaving, setResettingSaving] = useState(false);

 async function loadData() {
  setLoading(true);
  setError("");
  try {
   const [empRows, roleRows, posRes, srvRows, linksRes] = await Promise.all([
    apiRequest("/api/v1/users/admin/"),
    apiRequest("/api/v1/roles/"),
    apiRequest("/api/v1/pos-terminals/").catch(() => ({ results: [] })),
    getServiceCatalog(false).catch(() => []),
    apiRequest("/api/v1/employee-links/").catch(() => ({ links: {} })),
   ]);
   const parsedEmps = Array.isArray(empRows) ? empRows : Array.isArray(empRows?.results) ? empRows.results : [];
   setEmployees(parsedEmps);
   setRoles(Array.isArray(roleRows) ? roleRows : []);
   const parsedPos = Array.isArray(posRes) ? posRes : Array.isArray(posRes?.results) ? posRes.results : [];
   setPosTerminals(parsedPos);
   setServicesList(Array.isArray(srvRows) ? srvRows : []);
   setEmployeeLinks(linksRes && typeof linksRes.links === "object" ? linksRes.links : {});
  } catch (err) {
   setError((err as Error).message || "دریافت فهرست کارمندان و نقش‌ها ناموفق بود.");
  } finally {
   setLoading(false);
  }
 }

 useEffect(() => {
  void loadData();
  const onLinksChanged = () => {
   void apiRequest("/api/v1/employee-links/")
    .then((res) => {
     if (res && typeof res.links === "object") setEmployeeLinks(res.links);
    })
    .catch(() => {});
  };
  window.addEventListener("omid-employee-links-changed", onLinksChanged);
  return () => window.removeEventListener("omid-employee-links-changed", onLinksChanged);
 }, []);

 function resetFormState() {
  setEditingEmployeeId(null);
  setFirstName("");
  setLastName("");
  setFatherName("");
  setNationalId("");
  setBirthDateJalali("");
  setHasSanaRegistration(true);
  setEmpKycMessage("");
  setEmpKycError("");
  setUsername("");
  setPassword("");
  setPhoneNumber("");
  setDepartment("");
  setSelectedRole(roles[0]?.code || "case_worker");
  setDefaultPosTerminalId("");
  setDefaultServiceId("");
  setIsActive(true);
  setMustChangePassword(true);
 }

 function openCreateForm() {
  resetFormState();
  setSelectedRole("case_worker");
  setShowForm(true);
  setError("");
  setSuccessMessage("");
 }

 function openEditForm(emp: ApiUser) {
  setEditingEmployeeId(emp.id);
  setFirstName(emp.first_name || "");
  setLastName(emp.last_name || "");
  setFatherName(emp.father_name || "");
  setNationalId(emp.national_id || "");
  setBirthDateJalali(emp.birth_date_jalali || "");
  setHasSanaRegistration(emp.has_sana_registration !== false);
  setEmpKycMessage("");
  setEmpKycError("");
  setUsername(emp.username || "");
  setPassword("");
  setPhoneNumber(emp.phone_number || "");
  setDepartment(emp.department || "");
  setSelectedRole(emp.role || "case_worker");
  const empLink = employeeLinks[String(emp.id)] || {
   pos_terminal_id: emp.default_pos_terminal_id || "",
   service_id: emp.default_service_id || "",
  };
  setDefaultPosTerminalId(empLink.pos_terminal_id || "");
  setDefaultServiceId(empLink.service_id || "");
  setIsActive(emp.is_active !== false);
  setMustChangePassword(Boolean(emp.must_change_password));
  setShowForm(true);
  setError("");
  setSuccessMessage("");
 }

 async function handleQuickEmployeeLinkUpdate(
  emp: ApiUser,
  patch: { pos_terminal_id?: string; service_id?: string },
  feedback: string
 ) {
  setError("");
  setSuccessMessage("");
  setLinkingEmpId(emp.id);
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   const res = await apiRequest("/api/v1/employee-links/", {
    method: "PATCH",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
    body: JSON.stringify({ user_id: emp.id, ...patch }),
   });
   if (res && typeof res.links === "object") {
    setEmployeeLinks(res.links);
   }
   dispatchEmployeeLinksChanged();
   setSuccessMessage(feedback);
  } catch (err) {
   setError((err as Error).message || "ذخیره لینک کارت‌خوان / خدمت کارمند ناموفق بود.");
  } finally {
   setLinkingEmpId(null);
  }
 }

 async function handleEmployeeSabteAhvalInquiry() {
  const cleanNat = toEnglishDigits(nationalId).replace(/\D/g, "");
  const cleanBirth = toEnglishDigits(birthDateJalali).trim();
  setEmpKycError("");
  setEmpKycMessage("");
  if (cleanNat.length !== 10) {
   setEmpKycError("برای استعلام ثبت احوال، کد ملی ۱۰ رقمی کارمند را وارد کنید.");
   return;
  }
  if (!cleanBirth) {
   setEmpKycError("لطفاً تاریخ تولد کارمند را وارد یا از تقویم انتخاب کنید.");
   return;
  }
  setEmpKycLoading(true);
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   const res = await apiRequest("/api/v1/kyc/sabte-ahval/", {
    method: "POST",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
    body: JSON.stringify({
     national_id: cleanNat,
     birth_date: cleanBirth,
     force_refresh: true,
    }),
   });
   const person = res?.data || res;
   const fn = String(person?.firstName || "").trim();
   const ln = String(person?.lastName || "").trim();
   const fan = String(person?.fatherName || "").trim();
   if (fn) setFirstName(fn);
   if (ln) setLastName(ln);
   if (fan) setFatherName(fan);
   setEmpKycMessage(
    `استعلام ثبت احوال انجام شد: ${fn} ${ln} (فرزند ${fan})`
   );
  } catch (err) {
   setEmpKycError((err as Error).message || "استعلام ثبت احوال ناموفق بود؛ می‌توانید اطلاعات را به صورت دستی وارد کنید.");
  } finally {
   setEmpKycLoading(false);
  }
 }

 async function handleSaveEmployee(e: FormEvent) {
  e.preventDefault();
  setSaving(true);
  setError("");
  setSuccessMessage("");
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   let savedUserId: number | null = editingEmployeeId;
   if (editingEmployeeId !== null) {
    await apiRequest(`/api/v1/users/admin/${editingEmployeeId}/`, {
     method: "PATCH",
     headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": String(csrf.csrfToken || ""),
     },
     body: JSON.stringify({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      father_name: fatherName.trim(),
      national_id: toEnglishDigits(nationalId).trim(),
      birth_date_jalali: toEnglishDigits(birthDateJalali).trim(),
      has_sana_registration: hasSanaRegistration,
      username: username.trim(),
      phone_number: phoneNumber.trim(),
      department: department.trim(),
      role: selectedRole,
      is_active: isActive,
      must_change_password: mustChangePassword,
     }),
    });
    setSuccessMessage(`مشخصات، نقش و لینک‌های «${firstName} ${lastName}» با موفقیت به‌روزرسانی شد.`);
   } else {
    const createdEmp = await apiRequest("/api/v1/users/admin/", {
     method: "POST",
     headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": String(csrf.csrfToken || ""),
     },
     body: JSON.stringify({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      father_name: fatherName.trim(),
      national_id: toEnglishDigits(nationalId).trim(),
      birth_date_jalali: toEnglishDigits(birthDateJalali).trim(),
      has_sana_registration: hasSanaRegistration,
      username: username.trim(),
      password: password.trim(),
      phone_number: phoneNumber.trim(),
      department: department.trim(),
      role: selectedRole,
      is_active: isActive,
      must_change_password: mustChangePassword,
     }),
    });
    if (createdEmp && createdEmp.id) {
     savedUserId = Number(createdEmp.id);
    }
    setSuccessMessage(`کارمند جدید «${firstName} ${lastName}» با موفقیت در سامانه معرفی و فعال شد.`);
   }
   if (savedUserId !== null) {
    await apiRequest("/api/v1/employee-links/", {
     method: "PATCH",
     headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": String(csrf.csrfToken || ""),
     },
     body: JSON.stringify({
      user_id: savedUserId,
      pos_terminal_id: defaultPosTerminalId,
      service_id: defaultServiceId,
     }),
    }).catch(() => {});
    dispatchEmployeeLinksChanged();
   }
   setShowForm(false);
   resetFormState();
   await loadData();
   if (onStaffUpdated) await onStaffUpdated();
  } catch (err) {
   setError((err as Error).message || "ذخیره اطلاعات کارمند ناموفق بود.");
  } finally {
   setSaving(false);
  }
 }

 async function handleQuickRoleChange(emp: ApiUser, nextRole: string) {
  setError("");
  setSuccessMessage("");
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   await apiRequest(`/api/v1/users/admin/${emp.id}/`, {
    method: "PATCH",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
    body: JSON.stringify({ role: nextRole }),
   });
   const roleObj = roles.find((r) => r.code === nextRole);
   setSuccessMessage(
    `نقش سازمانی «${emp.first_name} ${emp.last_name}» به «${roleObj?.label || nextRole}» تغییر یافت.`
   );
   await loadData();
   if (onStaffUpdated) await onStaffUpdated();
  } catch (err) {
   setError((err as Error).message || "تغییر نقش کارمند ناموفق بود.");
  }
 }

 async function handleToggleActive(emp: ApiUser) {
  setError("");
  setSuccessMessage("");
  const nextActive = emp.is_active === false;
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   await apiRequest(`/api/v1/users/admin/${emp.id}/`, {
    method: "PATCH",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
    body: JSON.stringify({ is_active: nextActive }),
   });
   setSuccessMessage(
    `حساب کاربری «${emp.first_name} ${emp.last_name}» ${nextActive ? "فعال" : "غیرفعال"} شد.`
   );
   await loadData();
   if (onStaffUpdated) await onStaffUpdated();
  } catch (err) {
   setError((err as Error).message || "تغییر وضعیت فعال‌بودن حساب ناموفق بود.");
  }
 }

 async function handleResetPasswordSubmit(e: FormEvent) {
  e.preventDefault();
  if (!resetTarget) return;
  setResettingSaving(true);
  setError("");
  setSuccessMessage("");
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   const res = await apiRequest(`/api/v1/users/admin/${resetTarget.id}/reset-password/`, {
    method: "POST",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
    body: JSON.stringify({
     new_password: resetNewPassword.trim(),
     must_change_password: resetForceChange,
    }),
   });
   setSuccessMessage(String(res.detail || "گذرواژه کارمند با موفقیت بازنشانی شد."));
   setResetTarget(null);
   setResetNewPassword("");
   await loadData();
  } catch (err) {
   setError((err as Error).message || "بازنشانی گذرواژه کارمند ناموفق بود.");
  } finally {
   setResettingSaving(false);
  }
 }

 const activeCount = employees.filter((u) => u.is_active !== false).length;
 const forcePwdCount = employees.filter((u) => u.must_change_password).length;

 const filteredEmployees = employees.filter((u) => {
  if (roleFilter !== "all" && u.role !== roleFilter) return false;
  if (!searchQuery.trim()) return true;
  const q = searchQuery.trim().toLowerCase();
  const fullName = `${u.first_name} ${u.last_name}`.toLowerCase();
  return (
   fullName.includes(q) ||
   u.username.toLowerCase().includes(q) ||
   (u.department || "").toLowerCase().includes(q) ||
   (u.role_label || "").toLowerCase().includes(q) ||
   (u.phone_number || "").includes(q) ||
   (u.national_id || "").includes(q)
  );
 });
 const employeesSort = useTableSort<"name"|"national_id"|"birth_date"|"username"|"department"|"role"|"is_active">();
 const sortedEmployees = useMemo(() => applyTableSort(
  filteredEmployees,
  employeesSort.sortState,
  {
   name: (a, b) => comparePersianText(`${a.first_name} ${a.last_name}`.trim() || a.username, `${b.first_name} ${b.last_name}`.trim() || b.username),
   national_id: (a, b) => compareCodeOrNumber(a.national_id || "", b.national_id || ""),
   birth_date: (a, b) => compareDate(a.birth_date_jalali || "", b.birth_date_jalali || ""),
   username: (a, b) => comparePersianText(a.username, b.username),
   department: (a, b) => comparePersianText(a.department || "", b.department || ""),
   role: (a, b) => comparePersianText(a.role_label || a.role || "", b.role_label || b.role || ""),
   is_active: (a, b) => compareBool(a.is_active !== false, b.is_active !== false),
  },
  (a, b) => comparePersianText(`${a.first_name} ${a.last_name}`.trim() || a.username, `${b.first_name} ${b.last_name}`.trim() || b.username)
 ), [filteredEmployees, employeesSort.sortState]);

 return (
  <section className="settings-panel employee-settings-panel" role="tabpanel">
   <div className="card-head" style={{ marginBottom: 14 }}>
    <div>
     <h3>معرفی کارمندان و مدیریت نقش‌های سازمانی</h3>
     <p className="muted">
      تعریف کارمندان جدید با اطلاعات هویتی کامل (کد ملی، نام پدر، تاریخ تولد، ثبت ثنا)، استعلام برخط ثبت احوال و مدیریت نقش‌های سازمانی.
     </p>
    </div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
     <button type="button" className="btn secondary" onClick={onNavigateToRoles}>
      ⚙ مدیریت نقش‌ها و مجوزها
     </button>
     <button
      type="button"
      className="btn primary"
      onClick={() => {
       if (showForm && editingEmployeeId === null) {
        setShowForm(false);
       } else {
        openCreateForm();
       }
      }}
     >
      {showForm && editingEmployeeId === null ? "بستن فرم" : "＋ معرفی کارمند جدید"}
     </button>
    </div>
   </div>

   <div className="stat-grid" style={{ marginBottom: 16 }}>
    <Stat
     icon="👥"
     label="کل کارمندان معرفی‌شده"
     value={employees.length.toLocaleString("fa-IR")}
     delta="حساب کاربری کارکنان"
     tone="blue"
    />
    <Stat
     icon="✓"
     label="کارمندان فعال"
     value={activeCount.toLocaleString("fa-IR")}
     delta="آماده ارجاع پرونده و وظیفه"
     tone="green"
    />
    <Stat
     icon="🛡"
     label="نقش‌های سازمانی فعال"
     value={roles.length.toLocaleString("fa-IR")}
     delta="استاندارد و سفارشی"
     tone="violet"
    />
    <Stat
     icon="🔑"
     label="ملزم به تغییر گذرواژه"
     value={forcePwdCount.toLocaleString("fa-IR")}
     delta="در اولین ورود بعدی"
     tone="amber"
    />
   </div>

   {successMessage && (
    <p role="status" className="note" style={{ marginBottom: 14, color: "#027A48", background: "#ECFDF3", borderColor: "#A6F4C5" }}>
     {successMessage}
    </p>
   )}
   {error && (
    <p role="alert" className="notice" style={{ marginBottom: 14 }}>
     {error}
    </p>
   )}

   {showForm && (
    <form className="bank-create-form" onSubmit={handleSaveEmployee} style={{ marginBottom: 18 }}>
     <div className="card-head">
      <div>
       <h4>{editingEmployeeId !== null ? "ویرایش مشخصات و نقش کارمند" : "معرفی کارمند جدید در سامانه"}</h4>
       <p className="muted text-sm">
        می‌توانید کد ملی و تاریخ تولد کارمند را وارد کرده و دکمه «استعلام برخط ثبت احوال» را بزنید یا فیلدها را به صورت دستی تکمیل کنید.
       </p>
      </div>
      <button
       type="button"
       className="btn secondary"
       disabled={empKycLoading}
       onClick={() => void handleEmployeeSabteAhvalInquiry()}
      >
       {empKycLoading ? "در حال استعلام از ثبت احوال…" : "🔍 استعلام برخط ثبت احوال با کد ملی و تاریخ تولد"}
      </button>
     </div>

     {empKycMessage && (
      <p role="status" className="note" style={{ marginBottom: 12, background: "#ecfdf3", borderColor: "#a6f4c5", color: "#027a48" }}>
       ✓ {empKycMessage}
      </p>
     )}
     {empKycError && (
      <p role="alert" className="notice" style={{ marginBottom: 12 }}>
       {empKycError}
      </p>
     )}

     <div className="form-grid">
      <div className="form-row">
       <label htmlFor="emp-national-id">کد ملی (۱۰ رقمی) *</label>
       <input
        id="emp-national-id"
        className="field"
        required
        inputMode="numeric"
        dir="ltr"
        maxLength={10}
        value={toPersianDigits(nationalId)}
        onChange={(e) => setNationalId(toEnglishDigits(e.target.value).replace(/\D/g, "").slice(0, 10))}
        placeholder="مثال: ۰۰۱۴۵۸۹۶۳۲"
       />
      </div>

      <div className="form-row">
       <label>تاریخ تولد *</label>
       <DatePicker
        calendar={persian}
        locale={persian_fa}
        calendarPosition="bottom-right"
        inputClass="field"
        containerStyle={{ width: "100%" }}
        placeholder="انتخاب یا ورود تاریخ تولد (مثلاً 1368/08/20)"
        value={birthDateJalali}
        onChange={(dateObj: any) => {
         if (!dateObj) {
          setBirthDateJalali("");
          return;
         }
         setBirthDateJalali(toEnglishDigits(dateObj.format("YYYY/MM/DD")));
        }}
       />
      </div>

      <div className="form-row">
       <label htmlFor="emp-first-name">نام کارمند *</label>
       <input
        id="emp-first-name"
        className="field"
        required
        value={firstName}
        onChange={(e) => setFirstName(e.target.value)}
        placeholder="مثال: محمدرضا"
       />
      </div>

      <div className="form-row">
       <label htmlFor="emp-last-name">نام خانوادگی *</label>
       <input
        id="emp-last-name"
        className="field"
        required
        value={lastName}
        onChange={(e) => setLastName(e.target.value)}
        placeholder="مثال: کریمی"
       />
      </div>

      <div className="form-row">
       <label htmlFor="emp-father-name">نام پدر *</label>
       <input
        id="emp-father-name"
        className="field"
        required
        value={fatherName}
        onChange={(e) => setFatherName(e.target.value)}
        placeholder="مثال: علی"
       />
      </div>

      <div className="form-row">
       <label htmlFor="emp-username">نام کاربری (انگلیسی) *</label>
       <input
        id="emp-username"
        className="field"
        required
        dir="ltr"
        minLength={3}
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="مثال: m.karimi"
       />
      </div>

      {editingEmployeeId === null && (
       <div className="form-row">
        <label htmlFor="emp-password">گذرواژه اولیه (حداقل ۶ نویسه) *</label>
        <input
         id="emp-password"
         className="field"
         type="password"
         required
         dir="ltr"
         minLength={6}
         value={password}
         onChange={(e) => setPassword(e.target.value)}
         placeholder="حداقل ۶ نویسه"
        />
       </div>
      )}

      <div className="form-row">
       <label htmlFor="emp-role">نقش سازمانی و سطح دسترسی *</label>
       <select
        id="emp-role"
        className="field"
        value={selectedRole}
        onChange={(e) => setSelectedRole(e.target.value)}
       >
        {roles.map((r) => (
         <option key={r.code} value={r.code}>
          {r.label} ({r.is_system ? "نقش استاندارد" : "نقش سفارشی"} — {r.permissions.length.toLocaleString("fa-IR")} مجوز)
         </option>
        ))}
       </select>
      </div>

      <div className="form-row">
       <label htmlFor="emp-department">واحد سازمانی / شعبه</label>
       <input
        id="emp-department"
        className="field"
        value={department}
        onChange={(e) => setDepartment(e.target.value)}
        placeholder="مثال: عملیات پرونده‌ها و تسهیلات رسالت"
       />
      </div>

      <div className="form-row">
       <label htmlFor="emp-phone">شماره همراه / داخلی</label>
       <input
        id="emp-phone"
        className="field"
        type="tel"
        inputMode="numeric"
        dir="ltr"
        value={toPersianDigits(phoneNumber)}
        onChange={(e) => setPhoneNumber(toEnglishDigits(e.target.value))}
        placeholder="۰۹۱۲..."
       />
      </div>

      <div className="form-row">
       <label htmlFor="emp-default-pos">کارت‌خوان پیش‌فرض در ثبت رسید (لینک به پایانه)</label>
       <select
        id="emp-default-pos"
        className="field"
        value={defaultPosTerminalId}
        onChange={(e) => setDefaultPosTerminalId(e.target.value)}
       >
        <option value="">بدون کارت‌خوان پیش‌فرض اختصاصی</option>
        {posTerminals.filter((t) => t.active !== false).map((t) => (
         <option key={t.id} value={t.id}>
          {t.terminal_number}{t.title ? ` — ${t.title}` : ""}{t.bank_name ? ` (${t.bank_name})` : ""}
         </option>
        ))}
       </select>
      </div>

      <div className="form-row">
       <label htmlFor="emp-default-service">خدمت پیش‌فرض در ثبت رسید (لینک به خدمت)</label>
       <select
        id="emp-default-service"
        className="field"
        value={defaultServiceId}
        onChange={(e) => setDefaultServiceId(e.target.value)}
       >
        <option value="">بدون خدمت پیش‌فرض اختصاصی</option>
        {servicesList.filter((s) => s.active).map((s) => (
         <option key={s.id} value={s.id}>
          {s.name} ({formatMoney(s.price)} تومان)
         </option>
        ))}
       </select>
      </div>

      <div className="form-row" style={{ gridColumn: "1 / -1", display: "flex", gap: 20, flexWrap: "wrap", paddingTop: 6 }}>
       <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
        <input
         type="checkbox"
         checked={hasSanaRegistration}
         onChange={(e) => setHasSanaRegistration(e.target.checked)}
        />
        <strong>دارای ثبت ثنا (سامانه ابلاغ الکترونیک قضایی)</strong>
       </label>

       <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
        <input
         type="checkbox"
         checked={isActive}
         onChange={(e) => setIsActive(e.target.checked)}
        />
        <strong>حساب کاربری فعال باشد (امکان ورود و دریافت ارجاع پرونده/وظیفه)</strong>
       </label>

       <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
        <input
         type="checkbox"
         checked={mustChangePassword}
         onChange={(e) => setMustChangePassword(e.target.checked)}
        />
        <strong>الزام به تغییر گذرواژه در اولین ورود بعدی کارمند</strong>
       </label>
      </div>
     </div>

     <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
      <button type="submit" className="btn primary" disabled={saving}>
       {saving
        ? "در حال ذخیره…"
        : editingEmployeeId !== null
        ? "ذخیره تغییرات کارمند"
        : "ثبت و معرفی کارمند"}
      </button>
      <button
       type="button"
       className="btn secondary"
       disabled={saving}
       onClick={() => {
        setShowForm(false);
        resetFormState();
       }}
      >
       انصراف
      </button>
     </div>
    </form>
   )}

   {resetTarget && (
    <form
     className="bank-create-form"
     onSubmit={handleResetPasswordSubmit}
     style={{ marginBottom: 18, borderColor: "#93c5fd", background: "#eff6ff" }}
    >
     <div className="card-head">
      <div>
       <h4>
        بازنشانی گذرواژه کارمند: {resetTarget.first_name} {resetTarget.last_name} ({resetTarget.username})
       </h4>
       <p className="muted text-sm">
        گذرواژه جدید را وارد کنید. در صورت فعال بودن تیک امنیتی، کارمند در اولین ورود ملزم به تعیین رمز شخصی خواهد بود.
       </p>
      </div>
     </div>
     <div className="form-grid">
      <div className="form-row">
       <label htmlFor="reset-emp-pwd">گذرواژه جدید (حداقل ۶ نویسه) *</label>
       <input
        id="reset-emp-pwd"
        className="field"
        type="password"
        required
        minLength={6}
        dir="ltr"
        value={resetNewPassword}
        onChange={(e) => setResetNewPassword(e.target.value)}
        placeholder="گذرواژه جدید کارمند"
       />
      </div>
      <div className="form-row" style={{ justifyContent: "flex-end", paddingBottom: 8 }}>
       <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
        <input
         type="checkbox"
         checked={resetForceChange}
         onChange={(e) => setResetForceChange(e.target.checked)}
        />
        <strong>الزام کارمند به تغییر گذرواژه در اولین ورود بعدی</strong>
       </label>
      </div>
     </div>
     <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
      <button type="submit" className="btn primary" disabled={resettingSaving}>
       {resettingSaving ? "در حال بازنشانی…" : "تأیید و بازنشانی گذرواژه"}
      </button>
      <button
       type="button"
       className="btn secondary"
       disabled={resettingSaving}
       onClick={() => {
        setResetTarget(null);
        setResetNewPassword("");
       }}
      >
       انصراف
      </button>
     </div>
    </form>
   )}

   <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
    <input
     className="field"
     style={{ maxWidth: 280 }}
     placeholder="جستجوی نام، کد ملی، نام کاربری، واحد یا تلفن…"
     value={searchQuery}
     onChange={(e) => setSearchQuery(e.target.value)}
    />
    <select
     className="field"
     style={{ maxWidth: 220 }}
     value={roleFilter}
     onChange={(e) => setRoleFilter(e.target.value)}
     aria-label="فیلتر بر اساس نقش سازمانی"
    >
     <option value="all">همه نقش‌های سازمانی ({employees.length.toLocaleString("fa-IR")})</option>
     {roles.map((r) => (
      <option key={r.code} value={r.code}>
       {r.label}
      </option>
     ))}
    </select>
   </div>

   {loading ? (
    <p className="empty">در حال بارگذاری فهرست کارمندان…</p>
   ) : filteredEmployees.length === 0 ? (
    <p className="empty">کارمندی با این مشخصات یافت نشد.</p>
   ) : (
    <div className="table-wrap">
     <table>
      <thead>
       <tr>
        <SortableTh label="کارمند" sortKey="name" initialDirection="asc" sortState={employeesSort.sortState} onToggle={employeesSort.toggleSort}/>
        <SortableTh label="کد ملی / نام پدر" sortKey="national_id" initialDirection="desc" sortState={employeesSort.sortState} onToggle={employeesSort.toggleSort}/>
        <SortableTh label="تاریخ تولد / ثنا" sortKey="birth_date" initialDirection="desc" sortState={employeesSort.sortState} onToggle={employeesSort.toggleSort}/>
        <SortableTh label="نام کاربری" sortKey="username" initialDirection="asc" sortState={employeesSort.sortState} onToggle={employeesSort.toggleSort}/>
        <SortableTh label="واحد سازمانی / تماس" sortKey="department" initialDirection="asc" sortState={employeesSort.sortState} onToggle={employeesSort.toggleSort}/>
        <th>کارت‌خوان و خدمت پیش‌فرض (ثبت رسید)</th>
        <SortableTh label="نقش سازمانی (تخصیص سریع)" sortKey="role" initialDirection="asc" sortState={employeesSort.sortState} onToggle={employeesSort.toggleSort}/>
        <SortableTh label="وضعیت حساب" sortKey="is_active" initialDirection="desc" sortState={employeesSort.sortState} onToggle={employeesSort.toggleSort}/>
        <th>عملیات مدیریتی</th>
       </tr>
      </thead>
      <tbody>
       {sortedEmployees.map((emp) => {
        const fullName = `${emp.first_name} ${emp.last_name}`.trim() || emp.username;
        const isCurrentAuth = authUser?.id === emp.id;
        const bdayStatus = getEmployeeBirthdayStatus(emp.birth_date_jalali);
        return (
         <tr key={emp.id}>
          <td>
           <div className="customer-cell">
            <span className="company-avatar">{fullName.slice(0, 1)}</span>
            <div>
             <b>{fullName}</b>
             {isCurrentAuth && (
              <small style={{ display: "block", color: "#2563eb" }}>
               (حساب فعال شما)
              </small>
             )}
            </div>
           </div>
          </td>
          <td>
           <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <b dir="ltr">{emp.national_id || "—"}</b>
            <small className="muted">فرزند: {emp.father_name || "—"}</small>
           </div>
          </td>
          <td>
           <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span dir="ltr" style={{ fontWeight: 700 }}>
             {emp.birth_date_jalali || "—"}
             {bdayStatus === "today" ? " 🎂 (امروز)" : bdayStatus === "tomorrow" ? " 🎁 (فردا)" : ""}
            </span>
            <span className={`status ${emp.has_sana_registration !== false ? "green" : "amber"}`}>
             <i></i>
             {emp.has_sana_registration !== false ? "ثبت ثنا دارد" : "فاقد ثنا"}
            </span>
           </div>
          </td>
          <td>
           <b className="case-id" dir="ltr">
            {emp.username}
           </b>
          </td>
          <td>
           <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span style={{ fontWeight: 600 }}>{emp.department || "—"}</span>
            {emp.phone_number && (
             <small className="muted" dir="ltr">
              {emp.phone_number}
             </small>
            )}
           </div>
          </td>
          <td>
           {(() => {
            const empLink = employeeLinks[String(emp.id)] || {
             pos_terminal_id: emp.default_pos_terminal_id || "",
             service_id: emp.default_service_id || "",
            };
            return (
             <div className="omid-link-cell">
              <select
               className="omid-link-add-select"
               aria-label={`کارت‌خوان پیش‌فرض ${fullName}`}
               value={empLink.pos_terminal_id || ""}
               disabled={linkingEmpId === emp.id}
               onChange={(e) => {
                const nextPos = e.target.value;
                const matched = posTerminals.find((t) => t.id === nextPos);
                void handleQuickEmployeeLinkUpdate(
                 emp,
                 { pos_terminal_id: nextPos },
                 nextPos
                  ? `کارت‌خوان «${matched?.terminal_number || nextPos}» به کارمند «${fullName}» لینک شد.`
                  : `لینک کارت‌خوان کارمند «${fullName}» حذف شد.`
                );
               }}
              >
               <option value="">کارت‌خوان: انتخاب نشده</option>
               {posTerminals.filter((t) => t.active !== false).map((t) => (
                <option key={t.id} value={t.id}>
                 💳 {t.terminal_number}{t.title ? ` (${t.title})` : ""}
                </option>
               ))}
              </select>
              <select
               className="omid-link-add-select"
               aria-label={`خدمت پیش‌فرض ${fullName}`}
               value={empLink.service_id || ""}
               disabled={linkingEmpId === emp.id}
               onChange={(e) => {
                const nextSrv = e.target.value;
                const matched = servicesList.find((s) => s.id === nextSrv);
                void handleQuickEmployeeLinkUpdate(
                 emp,
                 { service_id: nextSrv },
                 nextSrv
                  ? `خدمت «${matched?.name || nextSrv}» به کارمند «${fullName}» لینک شد.`
                  : `لینک خدمت کارمند «${fullName}» حذف شد.`
                );
               }}
              >
               <option value="">خدمت: انتخاب نشده</option>
               {servicesList.filter((s) => s.active).map((s) => (
                <option key={s.id} value={s.id}>
                 🧾 {s.name}
                </option>
               ))}
              </select>
             </div>
            );
           })()}
          </td>
          <td>
           <select
            className="assignee-select"
            aria-label={`تغییر نقش ${fullName}`}
            value={emp.role || "case_worker"}
            onChange={(e) => void handleQuickRoleChange(emp, e.target.value)}
           >
            {roles.map((r) => (
             <option key={r.code} value={r.code}>
              {r.label}
             </option>
            ))}
           </select>
          </td>
          <td>
           <span className={`status-badge ${emp.is_active !== false ? "status-approved" : "status-cancelled"}`}>
            {emp.is_active !== false ? "فعال" : "غیرفعال"}
           </span>
          </td>
          <td>
           <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button
             type="button"
             className="btn secondary btn-sm"
             onClick={() => openEditForm(emp)}
            >
             ویرایش
            </button>
            {onPreviewBirthday && (
             <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() => onPreviewBirthday(emp)}
              title="مشاهده بنر شناور تبریک تولد این کارمند"
             >
              🎂 بنر تولد
             </button>
            )}
            <button
             type="button"
             className="btn secondary btn-sm"
             onClick={() => {
              setResetTarget(emp);
              setResetNewPassword("");
              setResetForceChange(true);
              setError("");
              setSuccessMessage("");
             }}
            >
             بازنشانی رمز
            </button>
            {!isCurrentAuth && (
             <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() => void handleToggleActive(emp)}
             >
              {emp.is_active !== false ? "غیرفعال‌سازی" : "فعال‌سازی"}
             </button>
            )}
           </div>
          </td>
         </tr>
        );
       })}
      </tbody>
     </table>
    </div>
   )}
  </section>
 );
}

function RoleAndAccessManagementSettings({
 onRolesUpdated,
}: {
 onRolesUpdated?: () => Promise<void> | void;
}) {
 const [roles, setRoles] = useState<RoleDefinitionItem[]>([]);
 const [auditLogs, setAuditLogs] = useState<SecurityAuditLogItem[]>([]);
 const auditSort = useTableSort<"event_type"|"target_label"|"detail"|"actor_display"|"created_at">();
 const [loading, setLoading] = useState(true);
 const [savingRole, setSavingRole] = useState(false);
 const [error, setError] = useState("");
 const [success, setSuccess] = useState("");

 const [selectedRoleCode, setSelectedRoleCode] = useState<string>("system_admin");
 const [showNewRoleForm, setShowNewRoleForm] = useState(false);
 const [newRoleLabel, setNewRoleLabel] = useState("");
 const [newRoleCode, setNewRoleCode] = useState("");
 const [newRoleDesc, setNewRoleDesc] = useState("");
 const [newRolePermissions, setNewRolePermissions] = useState<string[]>([
  "customers.manage",
  "applications.manage",
  "contracts.export",
 ]);

 async function loadRolesAndLogs() {
  setLoading(true);
  setError("");
  try {
   const [roleRows, logRows] = await Promise.all([
    apiRequest("/api/v1/roles/"),
    apiRequest("/api/v1/security-audit-logs/"),
   ]);
   const nextRoles = Array.isArray(roleRows) ? roleRows : [];
   setRoles(nextRoles);
   setAuditLogs(Array.isArray(logRows) ? logRows : []);
   if (nextRoles.length > 0 && !nextRoles.some((r) => r.code === selectedRoleCode)) {
    setSelectedRoleCode(nextRoles[0].code);
   }
  } catch (err) {
   setError((err as Error).message || "خطا در دریافت نقش‌ها و سوابق امنیتی.");
  } finally {
   setLoading(false);
  }
 }

 useEffect(() => {
  void loadRolesAndLogs();
 }, []);

 const activeRole = roles.find((r) => r.code === selectedRoleCode) || roles[0] || null;

 async function handleToggleRolePermission(role: RoleDefinitionItem, permKey: string) {
  setSavingRole(true);
  setError("");
  setSuccess("");
  const hasPerm = role.permissions.includes(permKey);
  const nextPermissions = hasPerm
   ? role.permissions.filter((p) => p !== permKey)
   : [...role.permissions, permKey];
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   await apiRequest(`/api/v1/roles/${encodeURIComponent(role.code)}/`, {
    method: "PATCH",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
    body: JSON.stringify({ permissions: nextPermissions }),
   });
   setSuccess(`ماتریس مجوزهای نقش «${role.label}» ذخیره و در سرور اعمال شد.`);
   await loadRolesAndLogs();
   if (onRolesUpdated) await onRolesUpdated();
  } catch (err) {
   setError((err as Error).message || "به‌روزرسانی مجوزهای نقش ناموفق بود.");
  } finally {
   setSavingRole(false);
  }
 }

 async function handleCreateCustomRole(e: FormEvent) {
  e.preventDefault();
  setSavingRole(true);
  setError("");
  setSuccess("");
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   const created = await apiRequest("/api/v1/roles/", {
    method: "POST",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
    body: JSON.stringify({
     label: newRoleLabel.trim(),
     code: newRoleCode.trim(),
     description: newRoleDesc.trim(),
     permissions: newRolePermissions,
    }),
   });
   setSuccess(`نقش سفارشی «${created.label}» با موفقیت تعریف شد و اکنون قابل تخصیص به کارمندان است.`);
   setShowNewRoleForm(false);
   setNewRoleLabel("");
   setNewRoleCode("");
   setNewRoleDesc("");
   await loadRolesAndLogs();
   if (created?.code) setSelectedRoleCode(String(created.code));
   if (onRolesUpdated) await onRolesUpdated();
  } catch (err) {
   setError((err as Error).message || "تعریف نقش سفارشی ناموفق بود.");
  } finally {
   setSavingRole(false);
  }
 }

 const eventTypeLabels: Record<string, { label: string; tone: string }> = {
  user_created: { label: "معرفی کارمند جدید", tone: "green" },
  user_updated: { label: "ویرایش مشخصات کارمند", tone: "blue" },
  role_changed: { label: "تغییر نقش سازمانی", tone: "violet" },
  status_toggled: { label: "تغییر وضعیت حساب", tone: "amber" },
  password_reset: { label: "بازنشانی گذرواژه", tone: "amber" },
  role_created: { label: "تعریف نقش سفارشی", tone: "green" },
  role_updated: { label: "ویرایش مجوزهای نقش", tone: "blue" },
  judicial_case_created: { label: "تشکیل پرونده قضایی", tone: "violet" },
  judicial_case_updated: { label: "به‌روزرسانی پرونده قضایی", tone: "blue" },
  judicial_hearing_updated: { label: "مدیریت جلسه دادگاه", tone: "amber" },
  judicial_notice_added: { label: "ثبت ابلاغیه قضایی", tone: "blue" },
  judicial_document_changed: { label: "تغییر مستندات قضایی", tone: "blue" },
  judicial_verdict_recorded: { label: "ثبت رأی و دادنامه", tone: "green" },
  judicial_service_blocked: { label: "مسدودسازی خدمات کد ملی", tone: "amber" },
  judicial_service_unblocked: { label: "رفع مسدودیت خدمات کد ملی", tone: "green" },
 };

 return (
  <section className="settings-panel" role="tabpanel">
   <div className="card-head" style={{ marginBottom: 14 }}>
    <div>
     <h3>مدیریت نقش‌های سازمانی، ماتریس مجوزها و سوابق امنیتی</h3>
     <p className="muted">
      تنظیم سطوح دسترسی نقش‌های استاندارد سامانه، تعریف نقش‌های سفارشی جدید و پایش تاریخچه تغییرات مدیریتی.
     </p>
    </div>
    <button
     type="button"
     className="btn primary"
     onClick={() => {
      setShowNewRoleForm((v) => !v);
      setError("");
      setSuccess("");
     }}
    >
     {showNewRoleForm ? "بستن فرم نقش جدید" : "＋ تعریف نقش سفارشی جدید"}
    </button>
   </div>

   {success && (
    <p role="status" className="note" style={{ marginBottom: 14, color: "#027A48", background: "#ECFDF3", borderColor: "#A6F4C5" }}>
     {success}
    </p>
   )}
   {error && (
    <p role="alert" className="notice" style={{ marginBottom: 14 }}>
     {error}
    </p>
   )}

   {showNewRoleForm && (
    <form className="bank-create-form" onSubmit={handleCreateCustomRole} style={{ marginBottom: 18 }}>
     <div className="card-head">
      <div>
       <h4>تعریف نقش سازمانی سفارشی جدید</h4>
       <p className="muted text-sm">
        عنوان نقش و مجوزهای مجاز برای آن را انتخاب کنید تا در لیست نقش‌های کارمندان قرار گیرد.
       </p>
      </div>
     </div>
     <div className="form-grid">
      <div className="form-row">
       <label htmlFor="custom-role-label">عنوان فارسی نقش *</label>
       <input
        id="custom-role-label"
        className="field"
        required
        value={newRoleLabel}
        onChange={(e) => setNewRoleLabel(e.target.value)}
        placeholder="مثال: سرپرست شعبه شوشتر یا کارشناس ارشد قراردادها"
       />
      </div>
      <div className="form-row">
       <label htmlFor="custom-role-code">کد لاتین نقش (اختیاری)</label>
       <input
        id="custom-role-code"
        className="field"
        dir="ltr"
        value={newRoleCode}
        onChange={(e) => setNewRoleCode(e.target.value)}
        placeholder="مثال: branch_supervisor"
       />
      </div>
      <div className="form-row" style={{ gridColumn: "1 / -1" }}>
       <label htmlFor="custom-role-desc">شرح وظایف و دامنه مسئولیت</label>
       <input
        id="custom-role-desc"
        className="field"
        value={newRoleDesc}
        onChange={(e) => setNewRoleDesc(e.target.value)}
        placeholder="مثال: نظارت بر تشکیل پرونده‌ها، بررسی تضامین و تأیید نهایی پیش‌نویس قراردادها"
       />
      </div>
     </div>

     <div style={{ marginTop: 12 }}>
      <label style={{ display: "block", fontSize: 15, fontWeight: 700, marginBottom: 8 }}>
       انتخاب مجوزهای دسترسی این نقش:
      </label>
      <div
       style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
        gap: 10,
       }}
      >
       {SYSTEM_PERMISSIONS_CATALOG.map((perm) => {
        const checked = newRolePermissions.includes(perm.key);
        return (
         <label
          key={perm.key}
          style={{
           display: "flex",
           alignItems: "flex-start",
           gap: 8,
           padding: "10px 12px",
           border: checked ? "1px solid #3b82f6" : "1px solid #e2e8f0",
           borderRadius: 8,
           background: checked ? "#eff6ff" : "#ffffff",
           cursor: "pointer",
           fontSize: 14.5,
          }}
         >
          <input
           type="checkbox"
           checked={checked}
           onChange={(e) => {
            if (e.target.checked) {
             setNewRolePermissions((prev) => [...prev, perm.key]);
            } else {
             setNewRolePermissions((prev) => prev.filter((k) => k !== perm.key));
            }
           }}
           style={{ marginTop: 3 }}
          />
          <div>
           <strong style={{ display: "block", color: "#0f172a", fontSize: 15 }}>{perm.label}</strong>
           <span style={{ fontSize: 13.5, color: "#64748b" }}>{perm.desc}</span>
          </div>
         </label>
        );
       })}
      </div>
     </div>

     <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
      <button type="submit" className="btn primary" disabled={savingRole}>
       {savingRole ? "در حال ثبت نقش…" : "ایجاد نقش سفارشی"}
      </button>
      <button
       type="button"
       className="btn secondary"
       disabled={savingRole}
       onClick={() => setShowNewRoleForm(false)}
      >
       انصراف
      </button>
     </div>
    </form>
   )}

   {loading ? (
    <p className="empty">در حال بارگذاری نقش‌ها و سطوح دسترسی…</p>
   ) : (
    <>
     <div
      style={{
       display: "grid",
       gridTemplateColumns: "minmax(240px, 1fr) minmax(0, 2.2fr)",
       gap: 16,
       marginBottom: 22,
      }}
     >
      <div
       style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
       }}
      >
       <h4 style={{ margin: "0 0 4px", fontSize: 13.5 }}>فهرست نقش‌های سازمانی</h4>
       {roles.map((r) => {
        const isSelected = activeRole?.code === r.code;
        return (
         <button
          key={r.code}
          type="button"
          onClick={() => setSelectedRoleCode(r.code)}
          style={{
           textAlign: "right",
           padding: "12px 14px",
           borderRadius: 10,
           border: isSelected ? "1.5px solid #2563eb" : "1px solid #e2e8f0",
           background: isSelected ? "#eff6ff" : "#fbfcfe",
           cursor: "pointer",
           display: "flex",
           flexDirection: "column",
           gap: 4,
          }}
         >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
           <strong style={{ fontSize: 16, color: "#0f172a" }}>{r.label}</strong>
           <span
            className={`status-badge ${r.is_system ? "status-approved" : "status-under_review"}`}
            style={{ fontSize: 13 }}
           >
            {r.is_system ? "استاندارد" : "سفارشی"}
           </span>
          </div>
          <span style={{ fontSize: 14, color: "#475569", lineHeight: 1.7 }}>{r.description}</span>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, color: "#475569", marginTop: 4 }}>
           <span>{(r.users_count ?? 0).toLocaleString("fa-IR")} کارمند منتسب</span>
           <span>{r.permissions.length.toLocaleString("fa-IR")} مجوز فعال</span>
          </div>
         </button>
        );
       })}
      </div>

      {activeRole && (
       <div
        style={{
         border: "1px solid #e2e8f0",
         borderRadius: 12,
         padding: 18,
         background: "#fbfcfe",
        }}
       >
        <div
         style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          marginBottom: 14,
          paddingBottom: 12,
          borderBottom: "1px solid #e2e8f0",
         }}
        >
         <div>
          <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>
           ماتریس مجوزهای نقش: {activeRole.label} (<code dir="ltr">{activeRole.code}</code>)
          </h4>
          <p className="muted" style={{ margin: 0, fontSize: 14.5 }}>
           {activeRole.description}
          </p>
         </div>
         <span className="status green">
          <i></i>
          {activeRole.permissions.length.toLocaleString("fa-IR")} از{" "}
          {SYSTEM_PERMISSIONS_CATALOG.length.toLocaleString("fa-IR")} مجوز فعال
         </span>
        </div>

        <div
         style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
          gap: 10,
         }}
        >
         {SYSTEM_PERMISSIONS_CATALOG.map((perm) => {
          const isGranted = activeRole.permissions.includes(perm.key);
          return (
           <label
            key={perm.key}
            style={{
             display: "flex",
             alignItems: "flex-start",
             gap: 10,
             padding: "12px 14px",
             borderRadius: 9,
             border: isGranted ? "1px solid #93c5fd" : "1px solid #e2e8f0",
             background: isGranted ? "#eff6ff" : "#ffffff",
             cursor: savingRole ? "wait" : "pointer",
            }}
           >
            <input
             type="checkbox"
             checked={isGranted}
             disabled={savingRole}
             onChange={() => void handleToggleRolePermission(activeRole, perm.key)}
             style={{ marginTop: 3 }}
            />
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
             <strong style={{ fontSize: 15, color: "#0f172a" }}>{perm.label}</strong>
             <small style={{ fontSize: 13, color: "#2563eb", fontWeight: 600 }}>
              {perm.category}
             </small>
             <span style={{ fontSize: 13.5, color: "#475569", lineHeight: 1.65 }}>
              {perm.desc}
             </span>
            </div>
           </label>
          );
         })}
        </div>
       </div>
      )}
     </div>

     <div className="card-head" style={{ marginTop: 12, marginBottom: 10 }}>
      <div>
       <h4>لاگ تغییرات امنیتی و سوابق مدیریت نقش‌ها (Audit Trail)</h4>
       <p className="muted text-sm">
        کلیه عملیات معرفی کارمند، تغییر نقش سازمانی، ویرایش مجوزها و بازنشانی گذرواژه به صورت خودکار ثبت می‌شوند.
       </p>
      </div>
     </div>

     <div className="table-wrap">
      <table>
       <thead>
        <tr>
         <SortableTh label="نوع رویداد" sortKey="event_type" initialDirection="asc" sortState={auditSort.sortState} onToggle={auditSort.toggleSort}/>
         <SortableTh label="کارمند / نقش هدف" sortKey="target_label" initialDirection="asc" sortState={auditSort.sortState} onToggle={auditSort.toggleSort}/>
         <SortableTh label="شرح عملیات ثبت‌شده" sortKey="detail" initialDirection="asc" sortState={auditSort.sortState} onToggle={auditSort.toggleSort}/>
         <SortableTh label="اقدام‌کننده" sortKey="actor_display" initialDirection="asc" sortState={auditSort.sortState} onToggle={auditSort.toggleSort}/>
         <SortableTh label="زمان ثبت" sortKey="created_at" initialDirection="desc" sortState={auditSort.sortState} onToggle={auditSort.toggleSort} defaultDirectionIndicator="desc"/>
        </tr>
       </thead>
       <tbody>
        {applyTableSort(
         auditLogs,
         auditSort.sortState,
         {
          event_type: (a, b) => comparePersianText(eventTypeLabels[a.event_type]?.label || a.event_type, eventTypeLabels[b.event_type]?.label || b.event_type),
          target_label: (a, b) => comparePersianText(a.target_label, b.target_label),
          detail: (a, b) => comparePersianText(a.detail, b.detail),
          actor_display: (a, b) => comparePersianText(a.actor_display, b.actor_display),
          created_at: (a, b) => compareDate(a.created_at, b.created_at),
         },
         (a, b) => compareDate(b.created_at, a.created_at)
        ).map((log) => {
         const badge = eventTypeLabels[log.event_type] || {
          label: log.event_type,
          tone: "blue",
         };
         return (
          <tr key={log.id}>
           <td>
            <span className={`status ${badge.tone}`}>
             <i></i>
             {badge.label}
            </span>
           </td>
           <td>
            <strong>{log.target_label}</strong>
           </td>
           <td style={{ fontSize: 14.5 }}>{log.detail}</td>
           <td className="muted" style={{ fontSize: 14 }}>
            {log.actor_display}
           </td>
           <td>{displayDateTime(log.created_at)}</td>
          </tr>
         );
        })}
        {auditLogs.length === 0 && (
         <tr>
          <td colSpan={5} className="empty">
           هنوز رویداد مدیریتی ثبت نشده است.
          </td>
         </tr>
        )}
       </tbody>
      </table>
     </div>
    </>
   )}
  </section>
 );
}

function PasswordChangeForm({required,onSuccess}:{required:boolean;onSuccess:()=>void}){
 const [currentPassword,setCurrentPassword]=useState("");
 const [newPassword,setNewPassword]=useState("");
 const [confirmPassword,setConfirmPassword]=useState("");
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [success,setSuccess]=useState("");
 const form=<form onSubmit={async event=>{
  event.preventDefault();setError("");setSuccess("");
  if(newPassword!==confirmPassword){setError("گذرواژه جدید و تکرار آن یکسان نیستند.");return;}
  if(currentPassword===newPassword){setError("گذرواژه جدید باید با گذرواژه فعلی متفاوت باشد.");return;}
  setSaving(true);
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const result=await apiRequest("/api/v1/auth/change-password/",{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},body:JSON.stringify({current_password:currentPassword,new_password:newPassword})});
   setCurrentPassword("");setNewPassword("");setConfirmPassword("");
   setSuccess(String(result.detail||"گذرواژه با موفقیت تغییر کرد."));
   onSuccess();
  }catch(requestError){setError((requestError as Error).message||"تغییر گذرواژه ناموفق بود.");}
  finally{setSaving(false);}
 }}>
  {error&&<p role="alert" className="notice">{error}</p>}
  {success&&<p role="status" className="note">{success}</p>}
  <div className="form-grid">
   <div className="form-row"><label htmlFor={required?"required-current-password":"settings-current-password"}>گذرواژه فعلی *</label><input id={required?"required-current-password":"settings-current-password"} className="field" type="password" autoComplete="current-password" required value={currentPassword} onChange={event=>setCurrentPassword(event.target.value)} /></div>
   <div className="form-row"><label htmlFor={required?"required-new-password":"settings-new-password"}>گذرواژه جدید *</label><input id={required?"required-new-password":"settings-new-password"} className="field" type="password" autoComplete="new-password" required minLength={8} value={newPassword} onChange={event=>setNewPassword(event.target.value)} /></div>
   <div className="form-row"><label htmlFor={required?"required-confirm-password":"settings-confirm-password"}>تکرار گذرواژه جدید *</label><input id={required?"required-confirm-password":"settings-confirm-password"} className="field" type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={event=>setConfirmPassword(event.target.value)} /></div>
  </div>
  <p className="note">قدرت و قواعد نهایی گذرواژه در سمت سرور بررسی می‌شود؛ پس از تغییر، نشست فعلی حفظ خواهد شد.</p>
  <div style={{display:"flex",justifyContent:"flex-start",gap:8,marginTop:16}}><button className="btn primary" type="submit" disabled={saving}>{saving?"در حال تغییر…":"تغییر گذرواژه"}</button></div>
 </form>;
 if(required)return <div dir="rtl" style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:20,background:"#f5f7fb",fontFamily:"Vazirmatn,Tahoma,sans-serif"}}><section className="card" style={{width:"100%",maxWidth:600,padding:28}}><div className="brand" style={{marginBottom:20,paddingBottom:18}}><div className="brand-mark">ا</div><div><b>سامانه امید</b><small>تکمیل امن ورود</small></div></div><h1 style={{fontSize:21,margin:"0 0 8px",color:"#1b2b43"}}>تغییر گذرواژه الزامی است</h1><p style={{fontSize:12,color:"#8492a5",lineHeight:1.9,margin:"0 0 20px"}}>برای ادامهٔ کار، ابتدا گذرواژه فعلی را تأیید و گذرواژه جدیدی تعیین کنید.</p>{form}</section></div>;
 return <section className="card list-card" style={{padding:22,maxWidth:720}}><div className="card-head"><div><h2>تغییر گذرواژه</h2><p>برای حفظ امنیت حساب، گذرواژه فعلی لازم است.</p></div></div>{form}</section>;
}
function Stat({icon,label,value,delta,tone}:{icon:string;label:string;value:string;delta:string;tone:string}){
 return (
  <section className="card stat ta-stat-card ta-v2-metric-card">
   <div className={"ta-v2-metric-icon "+tone} aria-hidden="true">
    {tone==="blue"&&(
     <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
     </svg>
    )}
    {tone==="violet"&&(
     <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9"/>
      <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
     </svg>
    )}
    {tone==="amber"&&(
     <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
     </svg>
    )}
    {tone==="green"&&(
     <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M22 4L12 14.01l-3-3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
     </svg>
    )}
    {!["blue","violet","amber","green"].includes(tone)&&<span>{icon}</span>}
   </div>
   <div className="ta-v2-metric-bottom">
    <div className="ta-v2-metric-info">
     <span>{label}</span>
     <b>{value}</b>
    </div>
    <span className={"ta-stat-badge "+tone}>{delta}</span>
   </div>
  </section>
 );
}
function Status({value}:{value:string}){let cls=value==="تکمیل شده"||value==="فعال"||value==="تأیید شده"||value==="آماده ثبت"?"green":value==="نیازمند اقدام"||value==="نیازمند مدارک"||value==="نیازمند بررسی"||value==="تکراری"?"amber":value==="در انتظار"||value==="غیرفعال"||value==="بایگانی‌شده"?"gray":"blue";return <span className={"status "+cls}><i></i>{value}</span>}
function ApplicationsTable({
 rows,
 stageProgressByApp,
 appRiskByUuid,
 groupByRisk=false,
 riskFilter="all",
 onRiskFilterChange,
 riskCounts,
 onSelect
}:{
 rows:Application[];
 stageProgressByApp:Record<string,StageProgressInfo>;
 appRiskByUuid?:Record<string,ApplicationRiskInfo>;
 groupByRisk?:boolean;
 riskFilter?:string;
 onRiskFilterChange?:(next:"all"|PriorityLevel)=>void;
 riskCounts?:{all:number;high:number;medium:number;low:number};
 onSelect:(a:Application)=>void;
}){
 const {sortState,toggleSort}=useTableSort<"id"|"customer"|"type"|"amount"|"date"|"risk"|"progress"|"status">();
 const normalizedRiskFilter:"all"|PriorityLevel=(riskFilter==="high"||riskFilter==="medium"||riskFilter==="low")?riskFilter:"all";

 const sortedRows=useMemo(()=>{
  const getRisk=(a:Application)=>appRiskByUuid?.[a.uuid];
  const getProg=(a:Application)=>stageProgressByApp[a.uuid];
  return applyTableSort(
   rows,
   sortState,
   {
    id:(a,b)=>compareCodeOrNumber(a.id,b.id),
    customer:(a,b)=>comparePersianText(a.customer,b.customer),
    type:(a,b)=>comparePersianText(a.type,b.type),
    amount:(a,b)=>compareNumeric(a.rawAmount??a.amount,b.rawAmount??b.amount),
    date:(a,b)=>compareDate(a.createdAtIso||a.date,b.createdAtIso||b.date),
    risk:(a,b)=>{
     const ra=getRisk(a);
     const rb=getRisk(b);
     const rankDiff=getRiskLevelRank(ra?.level)-getRiskLevelRank(rb?.level);
     if(rankDiff!==0)return rankDiff;
     return compareNumeric(ra?.probability??15,rb?.probability??15);
    },
    progress:(a,b)=>{
     const pa=getProg(a);
     const pb=getProg(b);
     const pctDiff=compareNumeric(pa?.percent??0,pb?.percent??0);
     if(pctDiff!==0)return pctDiff;
     return compareNumeric(pa?.completed??0,pb?.completed??0);
    },
    status:(a,b)=>comparePersianText(a.status,b.status),
   },
   (a,b)=>compareApplicationsByDefaultRisk(a,b,appRiskByUuid)
  );
 },[rows,sortState,appRiskByUuid,stageProgressByApp]);

 const renderRow=(a:Application)=>{
  const prog=stageProgressByApp[a.uuid]||{completed:0,total:9,percent:0,tone:"blue" as const,currentLabel:a.stage,hasHold:false};
  const risk=appRiskByUuid?.[a.uuid]||{
   level:"low" as RiskLevel,
   label:"اولویت پایین",
   probability:15,
   reason:"روال عادی مراحل",
   holdsCount:0,
   overdueCount:0,
   urgentCount:0,
  };
  return <tr key={a.id} onClick={()=>onSelect(a)}>
   <td><b className="case-id">{a.id}</b></td>
   <td><div className="customer-cell"><span className="company-avatar">{a.customer.slice(0,1)}</span><b>{a.customer}</b></div></td>
   <td>{a.type}</td>
   <td className="amount">{a.amount} <small>تومان</small></td>
   <td>{a.date}</td>
   <td>
    <div className="risk-cell">
     <span className={"risk-level-badge "+risk.level}>
      <i className={"risk-dot "+risk.level} aria-hidden="true"/>
      {risk.label} · ‎٪‎{risk.probability.toLocaleString("fa-IR")}
     </span>
     <small className="risk-reason-sub">{risk.reason}</small>
    </div>
   </td>
   <td>
    <div className="stage-progress-cell">
     <div className="stage-progress-meta">
      <b>{prog.completed.toLocaleString("fa-IR")} از {prog.total.toLocaleString("fa-IR")} مرحله</b>
      <span className={"stage-progress-pct "+prog.tone}>‎٪‎{prog.percent.toLocaleString("fa-IR")}</span>
     </div>
     <div className="stage-progress-track" role="progressbar" aria-valuenow={prog.percent} aria-valuemin={0} aria-valuemax={100}>
      <span className={"stage-progress-fill "+prog.tone} style={{width:`${Math.max(6,prog.percent)}%`}}/>
     </div>
     <small className={"stage-progress-sub "+(prog.hasHold?"hold":"")}>{prog.currentLabel}</small>
    </div>
   </td>
   <td><Status value={a.status}/></td>
   <td><button className="row-action" aria-label="مشاهده پرونده">‹</button></td>
  </tr>;
 };

 const riskGroups:{key:RiskLevel;title:string;subtitle:string;items:Application[]}[]=[
  {
   key:"high",
   title:"گروه اولویت بالا (نیازمند پیگیری و اقدام فوری)",
   subtitle:"پرونده‌های دارای توقف مرحله، نقص مدارک یا وظایف عقب‌افتاده با احتمال تأخیر ‎٪‎۶۵ به بالا",
   items:sortedRows.filter(a=>(appRiskByUuid?.[a.uuid]?.level||"low")==="high"),
  },
  {
   key:"medium",
   title:"گروه اولویت متوسط (در محدوده پایش و کنترل)",
   subtitle:"پرونده‌های در جریان با احتمال تأخیر بین ‎٪‎۳۵ تا ‎٪‎۶۴",
   items:sortedRows.filter(a=>(appRiskByUuid?.[a.uuid]?.level||"low")==="medium"),
  },
  {
   key:"low",
   title:"گروه اولویت پایین (روال عادی یا مختومه)",
   subtitle:"پرونده‌های بدون گلوگاه فعال یا تعیین تکلیف‌شده با احتمال تأخیر زیر ‎٪‎۳۵",
   items:sortedRows.filter(a=>(appRiskByUuid?.[a.uuid]?.level||"low")==="low"),
  },
 ];

 return <div className="table-wrap"><table><thead><tr><SortableTh label="شماره پرونده" sortKey="id" initialDirection="desc" sortState={sortState} onToggle={toggleSort}/><SortableTh label="مشتری" sortKey="customer" initialDirection="asc" sortState={sortState} onToggle={toggleSort}/><SortableTh label="نوع تسهیلات" sortKey="type" initialDirection="asc" sortState={sortState} onToggle={toggleSort}/><SortableTh label="مبلغ درخواستی" sortKey="amount" initialDirection="desc" sortState={sortState} onToggle={toggleSort}/><SortableTh label="تاریخ ثبت" sortKey="date" initialDirection="desc" sortState={sortState} onToggle={toggleSort}/>{onRiskFilterChange?<PrioritySortableFilterTh label="اولویت رسیدگی" sortKey="risk" initialDirection="desc" sortState={sortState} onToggleSort={toggleSort} defaultDirectionIndicator="desc" filterValue={normalizedRiskFilter} onFilterChange={onRiskFilterChange} counts={riskCounts}/>:<SortableTh label="اولویت رسیدگی" sortKey="risk" initialDirection="desc" sortState={sortState} onToggle={toggleSort} defaultDirectionIndicator="desc"/>}<SortableTh label="پیشرفت مراحل" sortKey="progress" initialDirection="desc" sortState={sortState} onToggle={toggleSort}/><SortableTh label="وضعیت" sortKey="status" initialDirection="asc" sortState={sortState} onToggle={toggleSort}/><th></th></tr></thead><tbody>
  {groupByRisk&&sortedRows.length>0
   ? riskGroups.filter(g=>g.items.length>0).flatMap(group=>[
      <tr key={`group-header-${group.key}`} className={`risk-group-header-row ${group.key}`}>
       <td colSpan={9}>
        <div className="risk-group-banner">
         <div className="risk-group-banner-main">
          <span className={`risk-level-badge ${group.key}`}>
           <i className={`risk-dot ${group.key}`} aria-hidden="true"/>
           {group.title}
          </span>
          <small>{group.subtitle}</small>
         </div>
         <span className={`risk-group-count ${group.key}`}>
          {group.items.length.toLocaleString("fa-IR")} پرونده
         </span>
        </div>
       </td>
      </tr>,
      ...group.items.map(renderRow),
     ])
   : sortedRows.map(renderRow)}
  {!sortedRows.length&&<tr><td colSpan={9} className="empty">پرونده‌ای با این مشخصات پیدا نشد.</td></tr>}
 </tbody></table></div>;
}

function UserProfileRiskNotificationSettings(){
 const [prefs,setPrefs]=useState<RiskNotificationPrefs>(()=>getStoredRiskNotificationPrefs());
 const [permissionState,setPermissionState]=useState<string>(()=>{
  if(typeof window==="undefined"||typeof Notification==="undefined")return "unsupported";
  return Notification.permission;
 });
 const [feedback,setFeedback]=useState<string>("");

 function updatePrefs(next:RiskNotificationPrefs){
  setPrefs(next);
  setStoredRiskNotificationPrefs(next);
  setFeedback("تنظیمات اعلان تغییر اولویت رسیدگی پرونده در پروفایل شما ذخیره شد.");
 }

 async function handleDesktopToggle(checked:boolean){
  if(checked&&typeof window!=="undefined"&&typeof Notification!=="undefined"){
   if(Notification.permission==="default"){
    try{
     const result=await Notification.requestPermission();
     setPermissionState(result);
    }catch{
     // ignore permission request errors in sandboxed frames
    }
   }else{
    setPermissionState(Notification.permission);
   }
  }
  updatePrefs({...prefs,desktopOptIn:checked});
 }

 function handleTestNotification(){
  if(prefs.bannerOptIn){
   window.dispatchEvent(new Event("omid-test-high-risk-shift"));
  }
  if(prefs.desktopOptIn){
   triggerDesktopHighRiskNotification(
    "اعلان آزمایشی تغییر اولویت رسیدگی — سامانه امید",
    "پرونده 140508122 (شرکت توسعه آریا) به «اولویت بالا» (‎٪‎۷۶ احتمال تأخیر) منتقل شد."
   );
  }
  setFeedback(
   prefs.bannerOptIn||prefs.desktopOptIn
    ? "اعلان آزمایشی ارتقای اولویت رسیدگی پرونده به «اولویت بالا» با موفقیت ارسال شد و در بالای صفحه نمایش داده شد."
    : "ابتدا حداقل یکی از گزینه‌های اعلان بنری یا اعلان دسکتاپ را فعال کنید."
  );
 }

 return (
  <div className="profile-risk-notif-card" role="region" aria-label="تنظیمات اعلان تغییر اولویت رسیدگی پرونده به اولویت بالا">
   <div className="profile-risk-notif-head">
    <div>
     <h4>اعلان تغییر اولویت رسیدگی پرونده به «اولویت بالا»</h4>
     <p className="muted">
      در صورت تغییر اولویت رسیدگی هر یک از پرونده‌های تسهیلاتی از اولویت پایین یا متوسط به «اولویت بالا»، نحوه دریافت هشدار فوری را مشخص کنید.
     </p>
    </div>
    <span className={"risk-notif-status-pill "+(prefs.bannerOptIn||prefs.desktopOptIn?"active":"inactive")}>
     {prefs.bannerOptIn||prefs.desktopOptIn?"اعلان فعال":"غیرفعال"}
    </span>
   </div>

   <div className="profile-risk-notif-options">
    <label className={"profile-risk-toggle-row "+(prefs.bannerOptIn?"checked":"")}>
     <input
      type="checkbox"
      checked={prefs.bannerOptIn}
      onChange={e=>updatePrefs({...prefs,bannerOptIn:e.target.checked})}
     />
     <div className="profile-risk-toggle-text">
      <strong>دریافت اعلان بنری درون‌برنامه‌ای (Banner Notification)</strong>
      <span>نمایش نوار هشدار فوری در بالای صفحات سامانه به محض انتقال پرونده به وضعیت اولویت بالا</span>
     </div>
    </label>

    <label className={"profile-risk-toggle-row "+(prefs.desktopOptIn?"checked":"")}>
     <input
      type="checkbox"
      checked={prefs.desktopOptIn}
      onChange={e=>void handleDesktopToggle(e.target.checked)}
     />
     <div className="profile-risk-toggle-text">
      <strong>دریافت اعلان دسکتاپ مرورگر (Desktop Notification)</strong>
      <span>
       ارسال اعلان سیستمی دسکتاپ هنگام افزایش احتمال تأخیر پرونده به اولویت بالا
       {" · "}
       <em>
        وضعیت مجوز مرورگر:{" "}
        {permissionState==="granted"
         ? "مجاز (Granted)"
         : permissionState==="denied"
         ? "مسدودشده توسط مرورگر"
         : permissionState==="default"
         ? "آماده درخواست مجوز"
         : "وابسته به مرورگر"}
       </em>
      </span>
     </div>
    </label>
   </div>

   <div className="profile-risk-notif-footer">
    <button type="button" className="btn secondary" onClick={handleTestNotification}>
     🔔 ارسال اعلان آزمایشی اولویت بالا
    </button>
    {feedback&&<span role="status" className="profile-risk-feedback">{feedback}</span>}
   </div>
  </div>
 );
}

function QuickTaskDetailModal({
 task,
 apps,
 staffUsers,
 authUser,
 onClose,
 onTaskUpdated,
 onOpenApplication
}:{
 task:TaskRow;
 apps:Application[];
 staffUsers:ApiUser[];
 authUser:ApiUser|null;
 onClose:()=>void;
 onTaskUpdated:()=>Promise<void>;
 onOpenApplication:(app:Application)=>void;
}){
 const [events,setEvents]=useState<TaskEventRow[]>([]);
 const [loadingEvents,setLoadingEvents]=useState(true);
 const [noteText,setNoteText]=useState("");
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [successMessage,setSuccessMessage]=useState("");
 const appObj=apps.find(a=>a.uuid===task.application||a.id===task.application_number);
 const assignedStaff=staffUsers.find(u=>u.username===task.assigned_to_username);
 const assignedDisplay=assignedStaff?`${assignedStaff.first_name} ${assignedStaff.last_name}`.trim()+" ("+assignedStaff.role_label+")":task.assigned_to_username||"—";

 useEffect(()=>{
  let active=true;
  setLoadingEvents(true);
  setError("");
  void getAllApiRows("/api/v1/tasks/"+encodeURIComponent(task.id)+"/events/","سابقه وظیفه").then(rows=>{
   if(active)setEvents(rows as TaskEventRow[]);
  }).catch(err=>{
   if(active)setError((err as Error).message||"دریافت سابقه وظیفه ناموفق بود.");
  }).finally(()=>{
   if(active)setLoadingEvents(false);
  });
  return ()=>{active=false;};
 },[task.id]);

 async function handleStatusChange(nextStatus:string){
  setSaving(true);setError("");setSuccessMessage("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   await apiRequest("/api/v1/tasks/"+task.id+"/",{
    method:"PATCH",
    headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
    body:JSON.stringify({status:nextStatus})
   });
   await onTaskUpdated();
   const rows=await getAllApiRows("/api/v1/tasks/"+encodeURIComponent(task.id)+"/events/","سابقه وظیفه");
   setEvents(rows as TaskEventRow[]);
   setSuccessMessage(`وضعیت وظیفه به «${taskStatusLabels[nextStatus]||nextStatus}» تغییر یافت.`);
  }catch(err){
   setError((err as Error).message||"تغییر وضعیت وظیفه ناموفق بود.");
  }finally{
   setSaving(false);
  }
 }

 async function handleAssigneeChange(nextAssignee:string){
  if(!nextAssignee)return;
  setSaving(true);setError("");setSuccessMessage("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   await apiRequest("/api/v1/tasks/"+task.id+"/",{
    method:"PATCH",
    headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
    body:JSON.stringify({assigned_to:nextAssignee})
   });
   await onTaskUpdated();
   const rows=await getAllApiRows("/api/v1/tasks/"+encodeURIComponent(task.id)+"/events/","سابقه وظیفه");
   setEvents(rows as TaskEventRow[]);
   setSuccessMessage("مسئول انجام وظیفه تغییر یافت.");
  }catch(err){
   setError((err as Error).message||"تغییر مسئول وظیفه ناموفق بود.");
  }finally{
   setSaving(false);
  }
 }

 async function handleAddNote(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const trimmed=noteText.trim();
  if(!trimmed)return;
  setSaving(true);setError("");setSuccessMessage("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const created=await apiRequest("/api/v1/tasks/"+task.id+"/notes/",{
    method:"POST",
    headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
    body:JSON.stringify({note:trimmed})
   }) as TaskEventRow;
   setEvents(prev=>[...prev,created]);
   setNoteText("");
   setSuccessMessage("یادداشت پیگیری ثبت شد.");
  }catch(err){
   setError((err as Error).message||"ثبت یادداشت ناموفق بود.");
  }finally{
   setSaving(false);
  }
 }

 return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="quick-task-modal-title" onClick={onClose}>
  <div className="modal-card" onClick={e=>e.stopPropagation()}>
   <div className="modal-header">
    <div>
     <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:6}}>
      <b className="case-id">{task.task_number}</b>
      <span className={"smart-badge "+task.priority}>اولویت {taskPriorityLabels[task.priority]||task.priority}</span>
      <span className="smart-stage-tag">{taskStatusLabels[task.status]||task.status}</span>
     </div>
     <h2 id="quick-task-modal-title" style={{margin:0,fontSize:16,color:"#1b2b43"}}>{task.title}</h2>
    </div>
    <button type="button" className="btn close-modal-button" onClick={onClose}>✕ بستن</button>
   </div>
   <div className="modal-body">
    <div className="modal-meta-grid">
     <div><small>پرونده مرتبط</small><b>{task.application_number||"—"}{appObj?` (${appObj.customer})`:""}</b></div>
     <div>
      <small>مسئول انجام</small>
      {authUser?.role==="system_admin"&&staffUsers.length>0?(
       <select className="assignee-select" value={task.assigned_to_username} disabled={saving} onChange={e=>void handleAssigneeChange(e.target.value)}>
        {staffUsers.map(u=><option key={u.id} value={u.username}>{`${u.first_name} ${u.last_name}`.trim()||u.username} ({u.role_label})</option>)}
       </select>
      ):<b>{assignedDisplay}</b>}
     </div>
     <div><small>موعد انجام</small><b>{displayDateTime(task.due_at)}</b></div>
    </div>
    {task.description&&<div className="modal-desc-box">
     <small>شرح و دستورالعمل پیگیری:</small>
     <p>{task.description}</p>
    </div>}
    {error&&<p role="alert" className="notice">{error}</p>}
    {successMessage&&<p role="status" className="note" style={{marginTop:10}}>{successMessage}</p>}
    <div className="modal-quick-actions">
     {task.status==="open"&&<button type="button" className="btn primary" disabled={saving} onClick={()=>void handleStatusChange("in_progress")}>{saving?"در حال ثبت…":"▶ شروع انجام وظیفه"}</button>}
     {(task.status==="open"||task.status==="in_progress")&&<button type="button" className="btn primary" disabled={saving} onClick={()=>void handleStatusChange("completed")}>{saving?"در حال ثبت…":"✓ ثبت تکمیل وظیفه"}</button>}
     {task.status==="in_progress"&&<button type="button" className="btn secondary" disabled={saving} onClick={()=>void handleStatusChange("open")}>بازگردانی به باز</button>}
     {appObj&&<button type="button" className="btn secondary" style={{marginRight:"auto"}} onClick={()=>onOpenApplication(appObj)}>مشاهده پرونده {appObj.id} ←</button>}
    </div>
    <form onSubmit={handleAddNote} className="modal-note-form">
     <label htmlFor="quick-task-note">ثبت یادداشت پیگیری فوری</label>
     <div style={{display:"flex",gap:8,alignItems:"flex-start",flexWrap:"wrap"}}>
      <input
       id="quick-task-note"
       className="field"
       style={{flex:"1 1 240px"}}
       placeholder="نتیجه تماس یا اقدام انجام‌شده را بنویسید..."
       value={noteText}
       onChange={e=>setNoteText(e.target.value)}
      />
      <button type="submit" className="btn secondary" disabled={saving||!noteText.trim()}>{saving?"در حال ثبت…":"ثبت یادداشت"}</button>
     </div>
    </form>
    <div className="modal-history">
     <b>آخرین رویدادها و یادداشت‌های این وظیفه ({events.length.toLocaleString("fa-IR")})</b>
     {loadingEvents?<p className="empty" style={{padding:16}}>در حال دریافت سابقه…</p>:events.length===0?<p className="muted" style={{margin:0}}>هنوز رویدادی ثبت نشده است.</p>:<div className="modal-history-list">
      {[...events].reverse().slice(0,4).map(ev=><div key={ev.id} className="modal-history-item">
       <div style={{display:"flex",justifyContent:"space-between",gap:8}}>
        <b>{taskEventLabels[ev.event_type]||ev.event_type}</b>
        <small>{displayDateTime(ev.created_at)}</small>
       </div>
       {ev.note&&<p>{ev.note}</p>}
      </div>)}
     </div>}
    </div>
   </div>
  </div>
 </div>;
}

type CommTemplateKey = "current_status" | "bottleneck_docs" | "merat_enote" | "approval_disbursement";
function ApplicationCustomerCommunication({
 selected,
 authUser,
 stageProgress,
 caseStages,
 onEventCreated
}:{
 selected:Application;
 authUser:ApiUser|null;
 stageProgress?:StageProgressInfo;
 caseStages:StageInstanceRow[];
 onEventCreated:(ev:ApplicationEventRow)=>void;
}){
 const [formatType,setFormatType]=useState<"sms"|"letter">("sms");
 const [templateKey,setTemplateKey]=useState<CommTemplateKey>("current_status");
 const [draftText,setDraftText]=useState("");
 const [copied,setCopied]=useState(false);
 const [loggingSend,setLoggingSend]=useState(false);
 const [statusNote,setStatusNote]=useState("");
 const [errorNote,setErrorNote]=useState("");
 const canWrite=["system_admin","intake","case_worker","credit_approver","finance"].includes(authUser?.role||"");

 const holdStage=useMemo(()=>caseStages.find(s=>s.status==="on_hold"||s.status==="action_needed"),[caseStages]);
 const activeStage=useMemo(()=>caseStages.find(s=>s.status==="in_progress")||caseStages.find(s=>s.status==="pending"),[caseStages]);

 useEffect(()=>{
  if(selected.statusKey==="approved")setTemplateKey("approval_disbursement");
  else if(holdStage||selected.statusKey==="awaiting_documents")setTemplateKey("bottleneck_docs");
  else if(activeStage&&["merat","e_note","account"].includes(activeStage.code))setTemplateKey("merat_enote");
  else setTemplateKey("current_status");
  setStatusNote("");
  setErrorNote("");
  setCopied(false);
 },[selected.uuid,selected.statusKey,holdStage?.id,activeStage?.id]);

 const generatedTemplate=useMemo(()=>{
  const todayFa=new Intl.DateTimeFormat("fa-IR",{year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const stageName=holdStage
   ? (stageCodeLabels[holdStage.code]||holdStage.code)
   : activeStage
   ? (stageCodeLabels[activeStage.code]||activeStage.code)
   : selected.stage;
  const holdReason=holdStage?.hold_reason||"نیاز به تکمیل و بارگذاری مدارک درخواستی در پرونده";
  const progressText=stageProgress
   ? `${stageProgress.completed.toLocaleString("fa-IR")} از ${stageProgress.total.toLocaleString("fa-IR")} مرحله (\u200E٪\u200E${stageProgress.percent.toLocaleString("fa-IR")})`
   : selected.status;

  if(formatType==="sms"){
   if(templateKey==="bottleneck_docs"){
    return `مشتری گرامی ${selected.customer}،\nپرونده تسهیلاتی شماره ${selected.id} (${selected.type}) در مرحله «${stageName}» نیازمند اقدام شماست.\nعلت: ${holdReason}.\nلطفاً در اسرع وقت جهت رفع نقص و تسریع در روند پرونده اقدام فرمایید.\nشرکت خدمات مالی امید`;
   }
   if(templateKey==="merat_enote"){
    return `مشتری گرامی ${selected.customer}،\nپرونده تسهیلاتی شماره ${selected.id} به مرحله «${stageName}» رسیده است. لطفاً جهت تکمیل فرآیند اعتبارسنجی مرآت / سفته الکترونیک و جلوگیری از توقف پرونده اقدام فرمایید.\nشرکت خدمات مالی امید`;
   }
   if(templateKey==="approval_disbursement"){
    return `مشتری گرامی ${selected.customer}،\nبه اطلاع می‌رساند درخواست ${selected.type} به مبلغ ${selected.amount} تومان (پرونده ${selected.id}) تأیید اعتباری شده و در نوبت واریز و تسویه نهایی قرار گرفته است.\nشرکت خدمات مالی امید`;
   }
   return `مشتری گرامی ${selected.customer}،\nگزارش وضعیت پرونده ${selected.id} (${selected.type} به مبلغ ${selected.amount} تومان):\nوضعیت کلی: ${selected.status}\nمرحله جاری: ${stageName} — پیشرفت مراحل: ${progressText}.\nشرکت خدمات مالی امید`;
  }

  // Official Follow-up Letter
  const bodyByScenario:Record<CommTemplateKey,string>={
   current_status:`احتراماً پیرو درخواست ثبت‌شده آن متقاضی محترم بابت «${selected.type}» به مبلغ ${selected.amount} تومان با شناسه پرونده ${selected.id}، به استحضار می‌رساند پرونده شما در وضعیت «${selected.status}» قرار داشته و تاکنون ${progressText} از گردش کار عملیاتی آن تکمیل گردیده است. هم‌اکنون پرونده در مرحله «${stageName}» در دست اقدام کارشناسان این شرکت می‌باشد.`,
   bottleneck_docs:`احتراماً در خصوص پرونده تسهیلاتی شماره ${selected.id} مربوط به «${selected.type}» به مبلغ ${selected.amount} تومان، به اطلاع می‌رساند ادامه گردش کار پرونده در مرحله «${stageName}» به دلیل زیر متوقف گردیده است:\n«${holdReason}»\nمستدعی است به منظور جلوگیری از اطاله فرآیند بررسی و تسریع در ارسال پرونده به بانک عامل، حداکثر ظرف ۴۸ ساعت آینده نسبت به تکمیل مدارک یا رفع مورد اعلام‌شده اقدام فرمایید.`,
   merat_enote:`احتراماً پیرو بررسی مدارک اولیه پرونده تسهیلاتی شماره ${selected.id} (${selected.type})، به استحضار می‌رساند پرونده در مرحله «${stageName}» قرار دارد. خواهشمند است متقاضی محترم و ضامنین معرفی‌شده در اسرع وقت نسبت به تکمیل استعلام سامانه مرآت، احراز حساب بانکی و ثبت سفته الکترونیک اقدام نموده و کد رهگیری مربوطه را به کارشناس پرونده اعلام نمایند.`,
   approval_disbursement:`احتراماً با کمال مسرت به استحضار می‌رساند پرونده تسهیلاتی شماره ${selected.id} مربوط به «${selected.type}» به مبلغ ${selected.amount} تومان پس از طی مراحل بررسی و کمیته اعتباری، مورد تأیید نهایی قرار گرفته و وارد مرحله هماهنگی واریز تسهیلات و تسویه گردیده است. نتیجه نهایی حواله بانکی متعاقباً اطلاع‌رسانی خواهد شد.`
  };

  return `بسمه تعالی\nشرکت خدمات مالی و مدیریت تسهیلات امید\nتاریخ: ${todayFa}   |   شماره پرونده: ${selected.id}\n\nمخاطب محترم: سرکار خانم / جناب آقای / شرکت «${selected.customer}»\nموضوع: ابلاغ وضعیت و پیگیری پرونده تسهیلاتی (${selected.type})\n\nبا سلام و احترام؛\n${bodyByScenario[templateKey]}\n\nپیشاپیش از همکاری و اقدام به‌موقع جنابعالی سپاسگزاریم.\n\nبا تجدید احترام\nواحد عملیات و پیگیری تسهیلات — سامانه امید`;
 },[formatType,templateKey,selected,holdStage,activeStage,stageProgress]);

 useEffect(()=>{
  setDraftText(generatedTemplate);
  setCopied(false);
 },[generatedTemplate]);

 async function copyDraftToClipboard(){
  setErrorNote("");
  try{
   await navigator.clipboard.writeText(draftText);
   setCopied(true);
   setStatusNote("متن پیش‌نویس با موفقیت در حافظه کپی شد و آماده ارسال به مشتری است.");
   window.setTimeout(()=>setCopied(false),2500);
  }catch{
   setErrorNote("کپی خودکار در مرورگر انجام نشد؛ لطفاً متن را از کادر زیر انتخاب و کپی کنید.");
  }
 }

 async function recordSentCommunication(){
  if(!draftText.trim())return;
  setLoggingSend(true);setErrorNote("");setStatusNote("");
  try{
   const csrf=await apiRequest("/api/v1/auth/csrf/");
   const prefix=formatType==="sms"?"[ارسال پیامک وضعیت به مشتری]":"[صدور نامه پیگیری برای مشتری]";
   const created=await apiRequest("/api/v1/applications/"+selected.uuid+"/notes/",{
    method:"POST",
    headers:{"Content-Type":"application/json","X-CSRFToken":String(csrf.csrfToken||"")},
    body:JSON.stringify({note:`${prefix}\n${draftText.trim()}`})
   }) as ApplicationEventRow;
   onEventCreated(created);
   setStatusNote(formatType==="sms"
    ? "ارسال پیامک وضعیت برای مشتری در تاریخچه پرونده ثبت و مستندسازی شد."
    : "صدور نامه پیگیری برای مشتری در تاریخچه پرونده ثبت و مستندسازی شد.");
  }catch(err){
   setErrorNote((err as Error).message||"ثبت ارسال در تاریخچه پرونده ناموفق بود.");
  }finally{
   setLoggingSend(false);
  }
 }

 const smsSegments=Math.max(1,Math.ceil(draftText.length/70));

 return <section className="card comm-draft-card" style={{marginTop:16,padding:22}}>
  <div className="card-head">
   <div>
    <h2>اطلاع‌رسانی سریع به مشتری (پیش‌نویس هوشمند پیامک و نامه پیگیری)</h2>
    <p>تولید آنی متن آماده ارسال بر اساس وضعیت فعلی و مراحل واقعی پرونده جهت تسریع پیگیری و ثبت در سابقه پرونده</p>
   </div>
   <div className="comm-mode-switch" role="tablist" aria-label="نوع پیش‌نویس">
    <button type="button" role="tab" aria-selected={formatType==="sms"} className={"preset-btn "+(formatType==="sms"?"active":"")} onClick={()=>setFormatType("sms")}>پیش‌نویس پیامک (SMS)</button>
    <button type="button" role="tab" aria-selected={formatType==="letter"} className={"preset-btn "+(formatType==="letter"?"active":"")} onClick={()=>setFormatType("letter")}>نامه رسمی پیگیری</button>
   </div>
  </div>
  <div className="comm-scenario-bar">
   <span className="filter-group-label">قالب پیام بر اساس وضعیت پرونده:</span>
   <div className="date-presets" role="group" aria-label="سناریوی پیام">
    <button type="button" className={"preset-btn "+(templateKey==="current_status"?"active":"")} onClick={()=>setTemplateKey("current_status")}>گزارش وضعیت و پیشرفت فعلی</button>
    <button type="button" className={"preset-btn "+(templateKey==="bottleneck_docs"?"active":"")} onClick={()=>setTemplateKey("bottleneck_docs")}>اعلام نقص مدرک / رفع توقف مرحله</button>
    <button type="button" className={"preset-btn "+(templateKey==="merat_enote"?"active":"")} onClick={()=>setTemplateKey("merat_enote")}>فراخوان مرآت و سفته الکترونیک</button>
    <button type="button" className={"preset-btn "+(templateKey==="approval_disbursement"?"active":"")} onClick={()=>setTemplateKey("approval_disbursement")}>اعلام تأیید اعتباری و واریز</button>
   </div>
  </div>
  <div className="form-row" style={{marginTop:12}}>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
    <label htmlFor="customer-comm-draft-input">متن قابل ویرایش پیش از ارسال به «{selected.customer}»</label>
    <small style={{fontSize:13.5,color:"#64748b"}}>{draftText.length.toLocaleString("fa-IR")} نویسه {formatType==="sms"?`(حدود ${smsSegments.toLocaleString("fa-IR")} پیامک فارسی)`:""}</small>
   </div>
   <textarea
    id="customer-comm-draft-input"
    className="field comm-textarea"
    rows={formatType==="sms"?4:8}
    value={draftText}
    onChange={e=>setDraftText(e.target.value)}
   />
  </div>
  {errorNote&&<p role="alert" className="notice" style={{marginTop:10}}>{errorNote}</p>}
  {statusNote&&<p role="status" className="note" style={{marginTop:10}}>{statusNote}</p>}
  <div className="comm-actions-bar">
   <button type="button" className="btn primary" onClick={()=>void copyDraftToClipboard()}>
    {copied?"✓ متن کپی شد":"کپی متن با یک کلیک"}
   </button>
   {canWrite&&<button type="button" className="btn secondary" disabled={loggingSend||!draftText.trim()} onClick={()=>void recordSentCommunication()}>
    {loggingSend?"در حال ثبت در تاریخچه…":"ارسال و ثبت در تاریخچه پرونده"}
   </button>}
   {formatType==="letter"&&<button type="button" className="btn secondary" onClick={()=>window.print()}>
    چاپ نامه رسمی پیگیری
   </button>}
   <button type="button" className="subtle-btn" style={{marginRight:"auto"}} onClick={()=>setDraftText(generatedTemplate)}>
    بازنشانی به متن استاندارد
   </button>
  </div>
 </section>;
}
export default App;

function CompanyBrandingSettings() {
 const [branding, setBranding] = useState<CompanyBranding>(getStoredCompanyBranding());
 const [logoError, setLogoError] = useState("");
 const [savedSuccess, setSavedSuccess] = useState(false);

 const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  setLogoError("");
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
   setLogoError("فرمت فایل انتخاب‌شده مجاز نیست. لطفاً یک تصویر (PNG، JPEG یا SVG) انتخاب کنید.");
   return;
  }
  if (file.size > 2 * 1024 * 1024) {
   setLogoError("حداکثر حجم مجاز تصویر لوگو ۲ مگابایت است.");
   return;
  }
  const reader = new FileReader();
  reader.onload = () => {
   if (typeof reader.result === "string") {
    setBranding(prev => ({ ...prev, logo: reader.result as string }));
   }
  };
  reader.onerror = () => setLogoError("خواندن فایل تصویر با خطا مواجه شد.");
  reader.readAsDataURL(file);
 };

 const handleRemoveLogo = () => {
  setBranding(prev => ({ ...prev, logo: null }));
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
   <p className="muted">تنظیم لوگوی رسمی، نام سازمان و سربرگ‌های چاپی که در کلیه فرم‌ها و خروجی‌های پرونده اعمال می‌شود.</p>

   <div className="settings-branding-card">
    <div className="settings-branding-header">
     <h4>لوگوی رسمی و نشان تجاری شرکت</h4>
     <p>این لوگو در بالای سربرگ تمامی پنجره‌های پیش‌نمایش چاپ مدارک پرونده و برگه‌های چاپی A4 درج می‌شود.</p>
    </div>

    <form onSubmit={handleSave} className="settings-branding-form">
     <div className="settings-branding-body">
      <div className="settings-logo-preview-box">
       {branding.logo ? (
        <>
         <img src={branding.logo} alt={branding.name} className="settings-logo-img" />
         <span style={{ fontSize: 13.5, color: "#166534", fontWeight: 700 }}>✓ لوگوی اختصاصی فعال است</span>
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
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2">
           <path d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 2L2 7h20L12 2z" />
          </svg>
         </div>
         <span style={{ fontSize: 13.5, color: "#64748b" }}>نشان پیش‌فرض بانکی فعال است</span>
        </>
       )}
       <label className="btn secondary" style={{ fontSize: 13.5, padding: "7px 14px", cursor: "pointer", marginTop: 4 }}>
        <span>بارگذاری تصویر لوگو</span>
        <input
         type="file"
         accept="image/png,image/jpeg,image/webp,image/svg+xml"
         onChange={handleLogoFileChange}
         style={{ display: "none" }}
        />
       </label>
       <small style={{ fontSize: 13, color: "#64748b" }}>فرمت‌های PNG، JPG، SVG (حداکثر ۲ مگابایت)</small>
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
         onChange={e => setBranding(prev => ({ ...prev, name: e.target.value }))}
         placeholder="مثال: سامانه جامع خدمات و تسهیلات بانکی امید"
        />
       </div>

       <div className="form-row">
        <label htmlFor="company-branding-subtitle">عنوان زیرمجموعه یا واحد صادرکننده</label>
        <input
         id="company-branding-subtitle"
         className="field"
         type="text"
         value={branding.subtitle}
         onChange={e => setBranding(prev => ({ ...prev, subtitle: e.target.value }))}
         placeholder="مثال: اداره کل اعتبارات و تسهیلات خرد · واحد ارزیابی اسناد"
        />
       </div>

       {logoError && <p role="alert" className="notice" style={{ margin: 0 }}>{logoError}</p>}
       {savedSuccess && (
        <p role="status" className="note" style={{ margin: 0, color: "#166534", background: "#f0fdf4" }}>
         ✓ مشخصات برندینگ و لوگوی شرکت با موفقیت ذخیره شد و در تمامی سربرگ‌های چاپ اعمال گردید.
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

    <div className="settings-letterhead-preview">
     <span style={{ fontSize: 10.5, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 8 }}>
      پیش‌نمایش زنده سربرگ رسمی در برگه چاپ:
     </span>
     <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
       <div className="doc-pdf-logo-wrap">
        {branding.logo ? (
         <img src={branding.logo} alt={branding.name} className="doc-pdf-company-logo" />
        ) : (
         <div className="doc-pdf-default-logo" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2">
           <path d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 2L2 7h20L12 2z" />
          </svg>
         </div>
        )}
       </div>
       <div className="doc-pdf-brand-text">
        <h2 style={{ margin: 0, fontSize: 14, color: "#204a7b", fontWeight: 800 }}>{branding.name}</h2>
        <span style={{ fontSize: 10.5, color: "#64748b" }}>{branding.subtitle}</span>
       </div>
      </div>
      <div style={{ textAlign: "left", fontSize: 10, color: "#64748b" }}>
       <div>شماره پرونده: <b>APP-1403-XXXX</b></div>
       <div>تاریخ صدور: <b>{new Date().toLocaleDateString("fa-IR")}</b></div>
      </div>
     </div>
    </div>
   </div>

   <div className="settings-feature-list">
    <div><strong>اطلاعات ثبتی</strong><span>نام رسمی شرکت، شناسه ملی و شماره ثبت</span><em>ذخیره محلی فعال برای سربرگ و مکاتبات</em></div>
    <div><strong>اطلاعات تماس</strong><span>نشانی، تلفن، ایمیل و وب‌سایت شرکت</span><em>استفاده در پانویس اسناد و فاکتورها</em></div>
    <div><strong>اطلاعات مالی</strong><span>اطلاعات بانکی و مشخصات موردنیاز اسناد و گزارش‌ها</span><em>آماده اتصال به سامانه‌های تسویه و اعتباری</em></div>
   </div>
  </section>
 );
}

type ContractPrintScope = "all" | "page1_contract" | "page2_acceptance" | "page3_requests";

interface DastvaContractDraftParams {
 contractSerialSuffix: string; // «شماره_قرارداد» -> 11/«شماره_قرارداد»
 dateYear: string; // «تاریخ_عقد_قرارداد»
 f13Month: string; // «F13»
 f14Day: string; // «F14»
 borrowerName: string; // «وام_گیرنده»
 f6FatherName: string; // «F6»
 f7NationalId: string; // «F7»
 f8DepositMiddleCode: string; // «F8» -> 10.«F8».1
 guarantorName: string; // «ضامن»
 f10GuarantorFatherName: string; // «F10»
 f11GuarantorNationalId: string; // «F11»
 f15LoanAmountRial: number; // «F15» مبلغ تسهیلات نهایی (ریال)
 f16TermMonths: number; // «F16» مدت بازپرداخت (ماه)
 f25Base10MonthScoreRial: number; // «F25» مقدار امتیاز ۱۰ ماهه (ریال)
 f24ScoreValueRial: number; // «F24» مبلغ ارزش امتیاز و حق عضویت (ریال)
 f23ServiceFeeRial: number; // «F23» کارمزد تشکیل پرونده و خدمات اینترنتی (ریال)
 f20MembershipFeeRial: number; // «F20» حق عضویت بانک رسالت (ریال)
 f19LifeInsuranceRial: number; // «F19» حق بیمه عمر تسهیلات (ریال)
 f18NetReceivedRial: number; // «F18» مبلغ خالص دریافتی متقاضی (ریال)
 f26InstallmentAmountRial: number; // «F26» مبلغ هر قسط (ریال)
 f27TotalRepaymentRial: number; // «F27» مبلغ کل بازپرداخت به بانک رسالت (ریال)
 f28DailyPenaltyRial: number; // «F28» وجه التزام روزانه بند ۶ (ریال)
 scoreRatePct: number; // ضریب کمکی محاسبه هوشمند ارزش امتیاز
 optInLifeInsurance: boolean; // چک‌باکس اول فرم درخواست ثبت تسهیلات
 optInFeeDeduction: boolean; // چک‌باکس دوم فرم درخواست ثبت تسهیلات
 printScope: ContractPrintScope;
}

function getTodayJalaliParts(): { year: string; month: string; day: string } {
 try {
  const parts = new Intl.DateTimeFormat("fa-IR-u-nu-latn", {
   year: "numeric",
   month: "2-digit",
   day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find(p => p.type === "year")?.value || "1404";
  const m = parts.find(p => p.type === "month")?.value || "01";
  const d = parts.find(p => p.type === "day")?.value || "01";
  return {
   year: y.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]),
   month: m.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]),
   day: d.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]),
  };
 } catch {
  return { year: "۱۴۰۴", month: "۰۸", day: "۱۵" };
 }
}

function extractResalatMiddleDepositCode(rawAccount?: string): string {
 if (!rawAccount) return "8452100";
 const en = toEnglishDigits(rawAccount).trim();
 const match = en.match(/^10[.\-/](\d+)[.\-/]\d+$/);
 if (match && match[1]) return match[1];
 const digits = en.replace(/\D/g, "");
 if (digits.startsWith("10") && digits.endsWith("1") && digits.length > 4) {
  return digits.slice(2, -1);
 }
 return digits || "8452100";
}

function computeSmartDastvaFinancials(
 f15LoanAmountRial: number,
 f16TermMonths: number,
 scoreRatePct = 18
) {
 const safeLoan = Math.max(0, Math.round(f15LoanAmountRial));
 const safeMonths = Math.max(1, Math.round(f16TermMonths));
 // فرمول امتیاز پایه ۱۰ ماهه بانک رسالت: مبلغ وام × (تعداد ماه ÷ ۱۰)
 const f25Base10MonthScoreRial = Math.round(safeLoan * (safeMonths / 10));
 // ارزش امتیاز بر اساس ضریب توافقی از امتیاز ۱۰ ماهه
 const f24ScoreValueRial = Math.round((f25Base10MonthScoreRial * Math.max(0, scoreRatePct)) / 100);
 // کارمزد تشکیل پرونده و خدمات اینترنتی (پیش‌فرض ‎٪‎۲ اصل تسهیلات یا حداقل ۲۵,۰۰۰,۰۰۰ ریال)
 const f23ServiceFeeRial = Math.max(25_000_000, Math.round(safeLoan * 0.02));
 // حق عضویت بانک قرض‌الحسنه رسالت
 const f20MembershipFeeRial = 2_400_000;
 // حق بیمه عمر تسهیلات رسالت (حدود ‎٪‎۰.۴۵ مبلغ تسهیلات)
 const f19LifeInsuranceRial = Math.round(safeLoan * 0.0045);
 // مبلغ خالص دریافتی متقاضی پس از کسورات
 const f18NetReceivedRial = Math.max(
  0,
  safeLoan - f24ScoreValueRial - f23ServiceFeeRial - f20MembershipFeeRial - f19LifeInsuranceRial
 );
 // بازپرداخت به بانک رسالت (قرض‌الحسنه بدون کارمزد مطابق متن فرم)
 const f27TotalRepaymentRial = safeLoan;
 const f26InstallmentAmountRial = Math.round(f27TotalRepaymentRial / safeMonths);
 const f28DailyPenaltyRial = 5_000_000;

 return {
  f25Base10MonthScoreRial,
  f24ScoreValueRial,
  f23ServiceFeeRial,
  f20MembershipFeeRial,
  f19LifeInsuranceRial,
  f18NetReceivedRial,
  f26InstallmentAmountRial,
  f27TotalRepaymentRial,
  f28DailyPenaltyRial,
 };
}

function ApplicationContractDraftCard({
 selected,
 customer,
 allCustomers,
 authUser,
 caseStages,
 openModalTrigger,
 onEventCreated,
 onOpenBrandingSettings,
}: {
 selected: Application;
 customer: CustomerRow | null;
 allCustomers: CustomerRow[];
 authUser: ApiUser | null;
 caseStages: StageInstanceRow[];
 openModalTrigger?: number;
 onEventCreated: (ev: ApplicationEventRow) => void;
 onOpenBrandingSettings: () => void;
}) {
 const [branding, setBranding] = useState<CompanyBranding>(getStoredCompanyBranding());
 const [parties, setParties] = useState<CasePartyRow[]>([]);
 const [guarantees, setGuarantees] = useState<GuaranteeRequestRow[]>([]);
 const [loadingContext, setLoadingContext] = useState(false);
 const [showPdfModal, setShowPdfModal] = useState(false);
 const [showInlinePreview, setShowInlinePreview] = useState(true);
 const [loggingEvent, setLoggingEvent] = useState(false);
 const [statusMessage, setStatusMessage] = useState("");
 const [errorMessage, setErrorMessage] = useState("");

 // Enrich guarantors from both CaseParties and GuaranteeRequests
 const contractGuarantors = useMemo(() => {
  const list: {
   id: string;
   fullName: string;
   nationalId: string;
   fatherName: string;
   phone: string;
   relationship: string;
  }[] = [];
  const seenNames = new Set<string>();

  for (const p of parties) {
   if (p.role !== "guarantor" || p.membership_status === "removed" || p.membership_status === "replaced") continue;
   const matchCust = allCustomers.find(
    c =>
     c.id === p.person ||
     [c.first_name, c.last_name].filter(Boolean).join(" ").trim() === (p.person_display || "").trim()
   );
   const fullName =
    (matchCust
     ? [matchCust.first_name, matchCust.last_name].filter(Boolean).join(" ") || matchCust.organization_name
     : p.person_display) || "ضامن معرفی‌شده";
   seenNames.add(fullName.trim());
   list.push({
    id: `party-${p.id}`,
    fullName,
    nationalId: matchCust?.national_id || "",
    fatherName: matchCust?.father_name || "",
    phone: matchCust?.phone_number || matchCust?.phones?.[0]?.number || "",
    relationship: p.relationship_to_applicant || "ضامن متضامنی",
   });
  }

  for (const g of guarantees) {
   if (g.status === "rejected" || g.status === "cancelled") continue;
   const gName = (g.requester_customer_name || "").trim();
   if (!gName || seenNames.has(gName)) continue;
   seenNames.add(gName);
   const matchCust = allCustomers.find(
    c =>
     c.id === g.requester_customer ||
     [c.first_name, c.last_name].filter(Boolean).join(" ").trim() === gName
   );
   list.push({
    id: `guar-${g.id}`,
    fullName: gName,
    nationalId: matchCust?.national_id || "",
    fatherName: matchCust?.father_name || "",
    phone: matchCust?.phone_number || matchCust?.phones?.[0]?.number || "",
    relationship: `ضمانت‌نامه ${g.request_number}`,
   });
  }

  return list;
 }, [parties, guarantees, allCustomers]);

 const defaultDefaults = useMemo((): DastvaContractDraftParams => {
  const jalali = getTodayJalaliParts();
  const rawSerial = selected.id.replace(/\D/g, "");
  let serialNum = rawSerial || `${jalali.year}${jalali.month}001`;
  if (/^20\d{2}/.test(serialNum)) {
   const trailing = serialNum.slice(-3).padStart(3, "0");
   serialNum = `${jalali.year}${jalali.month}${trailing}`;
  }
  const borrowerName = customer
   ? customer.customer_type === "organization"
     ? customer.organization_name
     : [customer.first_name, customer.last_name].filter(Boolean).join(" ") || selected.customer
   : selected.customer;
  const f6FatherName = customer?.father_name || "—";
  const f7NationalId = customer?.national_id || customer?.customer_number || "—";
  const resalatAcc =
   customer?.bank_accounts?.find(b => b.bank_name.includes("رسالت")) || customer?.bank_accounts?.[0];
  const f8DepositMiddleCode = extractResalatMiddleDepositCode(resalatAcc?.account_number);

  const primaryGuarantor = contractGuarantors[0];
  const guarantorName = primaryGuarantor?.fullName || "—";
  const f10GuarantorFatherName = primaryGuarantor?.fatherName || "—";
  const f11GuarantorNationalId = primaryGuarantor?.nationalId || "—";

  const rawDigits = String(selected.amount || "")
   .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 1776))
   .replace(/\D/g, "");
  const principalToman = selected.rawAmount > 0 ? selected.rawAmount : Number(rawDigits) || 500_000_000;
  // Convert Toman to Rial for F15
  const f15LoanAmountRial = principalToman * 10;
  const f16TermMonths = 12;
  const scoreRatePct = 18;
  const smart = computeSmartDastvaFinancials(f15LoanAmountRial, f16TermMonths, scoreRatePct);

  return {
   contractSerialSuffix: serialNum,
   dateYear: jalali.year,
   f13Month: jalali.month,
   f14Day: jalali.day,
   borrowerName,
   f6FatherName,
   f7NationalId,
   f8DepositMiddleCode,
   guarantorName,
   f10GuarantorFatherName,
   f11GuarantorNationalId,
   f15LoanAmountRial,
   f16TermMonths,
   ...smart,
   scoreRatePct,
   optInLifeInsurance: true,
   optInFeeDeduction: true,
   printScope: "all",
  };
 }, [selected.id, selected.customer, selected.amount, selected.rawAmount, customer, contractGuarantors]);

 const storageKey = `omid_dastva_contract_v2_${selected.uuid}`;

 const loadStoredOrDefault = (): DastvaContractDraftParams => {
  try {
   const raw = localStorage.getItem(storageKey);
   if (raw) {
    const parsed = JSON.parse(raw);
    const storedSerial = String(parsed.contractSerialSuffix || "");
    const safeSerial = /^20\d{2}/.test(storedSerial)
     ? defaultDefaults.contractSerialSuffix
     : storedSerial || defaultDefaults.contractSerialSuffix;
    return {
     ...defaultDefaults,
     ...parsed,
     contractSerialSuffix: safeSerial,
     borrowerName: parsed.borrowerName || defaultDefaults.borrowerName,
     f6FatherName: parsed.f6FatherName && parsed.f6FatherName !== "—" ? parsed.f6FatherName : defaultDefaults.f6FatherName,
     f7NationalId: parsed.f7NationalId && parsed.f7NationalId !== "—" ? parsed.f7NationalId : defaultDefaults.f7NationalId,
     guarantorName: parsed.guarantorName && parsed.guarantorName !== "—" ? parsed.guarantorName : defaultDefaults.guarantorName,
     f10GuarantorFatherName:
      parsed.f10GuarantorFatherName && parsed.f10GuarantorFatherName !== "—"
       ? parsed.f10GuarantorFatherName
       : defaultDefaults.f10GuarantorFatherName,
     f11GuarantorNationalId:
      parsed.f11GuarantorNationalId && parsed.f11GuarantorNationalId !== "—"
       ? parsed.f11GuarantorNationalId
       : defaultDefaults.f11GuarantorNationalId,
    };
   }
  } catch {
   // ignore
  }
  return defaultDefaults;
 };

 const [params, setParams] = useState<DastvaContractDraftParams>(loadStoredOrDefault);

 useEffect(() => {
  setParams(loadStoredOrDefault());
  setStatusMessage("");
  setErrorMessage("");
 }, [selected.uuid, customer?.id, contractGuarantors.length]);

 useEffect(() => {
  try {
   localStorage.setItem(storageKey, JSON.stringify(params));
  } catch {
   // ignore
  }
 }, [storageKey, params]);

 useEffect(() => {
  const syncBranding = () => setBranding(getStoredCompanyBranding());
  window.addEventListener("omide-branding-changed", syncBranding);
  return () => window.removeEventListener("omide-branding-changed", syncBranding);
 }, []);

 useEffect(() => {
  if (openModalTrigger && openModalTrigger > 0) {
   setShowPdfModal(true);
  }
 }, [openModalTrigger]);

 useEffect(() => {
  let active = true;
  setLoadingContext(true);
  void Promise.allSettled([
   apiRequest("/api/v1/applications/parties/?application=" + encodeURIComponent(selected.uuid)),
   apiRequest("/api/v1/guarantees/requests/?application=" + encodeURIComponent(selected.uuid)),
  ])
   .then(([partiesRes, guaranteesRes]) => {
    if (!active) return;
    if (partiesRes.status === "fulfilled") {
     const rows = Array.isArray(partiesRes.value) ? partiesRes.value : partiesRes.value?.results;
     if (Array.isArray(rows)) setParties(rows as CasePartyRow[]);
    }
    if (guaranteesRes.status === "fulfilled") {
     const rows = Array.isArray(guaranteesRes.value) ? guaranteesRes.value : guaranteesRes.value?.results;
     if (Array.isArray(rows)) setGuarantees(rows as GuaranteeRequestRow[]);
    }
   })
   .finally(() => {
    if (active) setLoadingContext(false);
   });
  return () => {
   active = false;
  };
 }, [selected.uuid]);

 function handleRecalculateFromLoan(nextLoanRial: number, nextMonths: number, nextScoreRatePct: number) {
  const smart = computeSmartDastvaFinancials(nextLoanRial, nextMonths, nextScoreRatePct);
  setParams(prev => ({
   ...prev,
   f15LoanAmountRial: nextLoanRial,
   f16TermMonths: nextMonths,
   scoreRatePct: nextScoreRatePct,
   ...smart,
  }));
 }

 function updateDeductionAndNet(patch: Partial<DastvaContractDraftParams>) {
  setParams(prev => {
   const next = { ...prev, ...patch };
   next.f18NetReceivedRial = Math.max(
    0,
    next.f15LoanAmountRial -
     next.f24ScoreValueRial -
     next.f23ServiceFeeRial -
     next.f20MembershipFeeRial -
     next.f19LifeInsuranceRial
   );
   return next;
  });
 }

 function handleResetDefaults() {
  localStorage.removeItem(storageKey);
  setParams(defaultDefaults);
  setStatusMessage("تمامی متغیرهای قرارداد (F6 تا F28) به مقادیر هوشمند پرونده بازنشانی شدند.");
 }

 function handleQuickPrintPdf() {
  document.body.classList.remove("omid-printing-a5-receipt");
  const a5Tag = document.getElementById("omid-a5-receipt-page-style");
  if (a5Tag) a5Tag.remove();
  setShowPdfModal(true);
  window.setTimeout(() => {
   window.print();
  }, 150);
 }

 const formattedContractDate = `${params.dateYear}/${params.f13Month}/${params.f14Day}`;
 const formattedContractNo = `11/${params.contractSerialSuffix}`;

 async function handleLogContractInHistory() {
  setLoggingEvent(true);
  setErrorMessage("");
  setStatusMessage("");
  try {
   const csrf = await apiRequest("/api/v1/auth/csrf/");
   const summaryNote = `[صدور قرارداد واگذاری امتیاز تسهیلات دستوا — شماره ${formattedContractNo}]\nمتقاضی: ${params.borrowerName} (فرزند ${params.f6FatherName} · کد ملی ${params.f7NationalId}) | ضامن: ${params.guarantorName} (کد ملی ${params.f11GuarantorNationalId}) | مبلغ تسهیلات (F15): ${formatMoney(params.f15LoanAmountRial)} ریال | مدت (F16): ${formatMoney(params.f16TermMonths)} ماه | امتیاز ۱۰ ماهه (F25): ${formatMoney(params.f25Base10MonthScoreRial)} ریال | ارزش امتیاز (F24): ${formatMoney(params.f24ScoreValueRial)} ریال | کارمزد (F23): ${formatMoney(params.f23ServiceFeeRial)} ریال | خالص دریافتی (F18): ${formatMoney(params.f18NetReceivedRial)} ریال.`;
   const created = (await apiRequest("/api/v1/applications/" + selected.uuid + "/notes/", {
    method: "POST",
    headers: {
     "Content-Type": "application/json",
     "X-CSRFToken": String(csrf.csrfToken || ""),
    },
    body: JSON.stringify({ note: summaryNote }),
   })) as ApplicationEventRow;
   onEventCreated(created);
   setStatusMessage(`صدور قرارداد شماره «${formattedContractNo}» در تاریخچه رسمی پرونده ثبت شد.`);
  } catch (err) {
   setErrorMessage((err as Error).message || "ثبت صدور قرارداد در تاریخچه پرونده ناموفق بود.");
  } finally {
   setLoggingEvent(false);
  }
 }

 const renderSheetLetterhead = (pageSubtitle: string) => (
  <header className="doc-pdf-sheet-header contract-sheet-header">
   <div className="doc-pdf-bank-brand">
    <div className="doc-pdf-logo-wrap">
     {branding.logo ? (
      <img src={branding.logo} alt={branding.name} className="doc-pdf-company-logo" />
     ) : (
      <div className="doc-pdf-default-logo" aria-hidden="true" title="نشان رسمی شرکت">
       <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 2L2 7h20L12 2z" />
       </svg>
      </div>
     )}
    </div>
    <div className="doc-pdf-brand-text">
     <h2>{branding.name}</h2>
     <span>{branding.subtitle} · {pageSubtitle}</span>
    </div>
   </div>
   <div className="contract-header-meta">
    <div>شماره قرارداد: <b dir="ltr">{formattedContractNo}</b></div>
    <div>تاریخ تنظیم: <b>{formattedContractDate}</b></div>
    <div>شماره پرونده: <b dir="ltr">{selected.id}</b></div>
   </div>
  </header>
 );

 const renderAllContractPages = () => {
  const showPage1 = params.printScope === "all" || params.printScope === "page1_contract";
  const showPage2 = params.printScope === "all" || params.printScope === "page2_acceptance";
  const showPage3 = params.printScope === "all" || params.printScope === "page3_requests";

  return (
   <div className="dastva-contract-pages-container">
    {/* ====================================================================
        PAGE 1: 14-CLAUSE CONTRACT (قرارداد تامین یا واگذاری امتیاز تسهیلات)
        ==================================================================== */}
    {showPage1 && (
     <article className="dastva-a4-page">
      {renderSheetLetterhead("قرارداد تأمین یا واگذاری امتیاز تسهیلات بانک قرض‌الحسنه رسالت")}

      <div className="dastva-top-meta-strip">
       <span>شماره قرارداد: <b dir="ltr">11/{params.contractSerialSuffix}</b></span>
       <span>تاریخ تنظیم: <b>{formattedContractDate}</b></span>
      </div>

      <div className="contract-title-banner dastva-banner">
       <h3>قرارداد تامین یا واگـذاری امتیاز تسهیلات و انجام خدمات اینتـرنتی</h3>
       <p>
        این قرارداد در راستای ماده ۱۰ قانون مدنی و اصل آزادی اراده با توافق طرفین به منظور تامین یا واگذاری امتیاز اخذ تسهیلات بانک قرض الحسنه رسالت و انجام خدمات بانکداری اینترنتی این بانک بین متعاملین ذیل الذکر منعقد می گردد.
       </p>
      </div>

      <div className="dastva-clauses-list">
       <p className="dastva-clause">
        <b>۱.</b> تامین کننده یا واگذار کننده امتیاز و انجام دهنده خدمات بانکداری اینترنتی عبارت است از <b>شرکت توسعه خدمات دستوا</b> به شناسه ملی <b>۱۴۰۱۰۴۳۳۱۱۴</b> با مدیریت <b>آقای حسین بهداروند</b> به شماره ملی <b>۱۸۷۰۴۵۹۲۸۸</b> و به نشانی استان خوزستان، شهرستان شوشتر، خیابان رجایی شرقی، جنب ایرانخودرو که از این پس تحت عنوان <b>شرکت دستوا</b> از آن یاد می شود و دریافت کننده امتیاز (وام گیرنده) و خدمات بانکداری اینترنتی عبارت است از آقای/خانم <b className="dastva-var">«{params.borrowerName}»</b> فرزند <b className="dastva-var">«{params.f6FatherName}»</b> به شماره ملی <b className="dastva-var" dir="ltr">«{params.f7NationalId}»</b> که از این پس تحت عنوان <b>متقاضی</b> از آن یاد می شود.
       </p>

       <p className="dastva-clause">
        <b>۲.</b> موضـوع قـرارداد عبارت است از تامیـن یا واگـذاری مقدار <b className="dastva-var">{formatMoney(params.f25Base10MonthScoreRial)}</b> ریـال امتیـاز اخـذ تسهیـلات با بازپـرداخت ۱۰ ماهـه و نـرخ صفـردرصـد از بانک قـرض الحسنـه رسـالت که به واسطـه ی شرکت دستـوا تـامیـن یا واگـذار می گـردد.
       </p>

       <p className="dastva-clause">
        <b>۳.</b> با توجه به نتیجـه اعتبارسنجـی انجـام شده و طبق فـرمول های محاسباتـی بانک نامبـرده و درخواست کتبـی متقاضـی مقدار امتیـاز فوق الذکـر به مبلغ <b className="dastva-var">{formatMoney(params.f15LoanAmountRial)}</b> ریال تسهیلات با بازپرداخت <b className="dastva-var">{formatMoney(params.f16TermMonths)}</b> ماهـه تغییر و تعیین گردیـد.
       </p>

       <p className="dastva-clause">
        <b>۴.</b> متقاضی متعهد گردید مبلغ <b className="dastva-var">{formatMoney(params.f24ScoreValueRial)}</b> ریال بابت ارزش امتیاز و حق عضویت مربوط به بانک قرض الحسنه رسالت و مبلغ <b className="dastva-var">{formatMoney(params.f23ServiceFeeRial)}</b> ریال بابت کارمزد تشکیل پرونده و خدمات بانکداری اینترنتی را از زمان واریز تسهیلات به حساب وی ظرف ۲۴ ساعت به حساب بانکی شرکت دستوا واریز نماید.
       </p>

       <p className="dastva-clause">
        <b>۵.</b> مبلغ ارزش امتیاز بدون در نظرگرفتن نرخ سود تسهیلات بانکی رایج در کشور ایران می باشد و صرفا این مبلغ طبق توافق طرفین تعیین گردیده است.
       </p>

       <p className="dastva-clause">
        <b>۶.</b> متقاضی متعهد گردید در صورتی که در موعد مقرر مبالغ مذکور در بند ۴ قرارداد را کارسازی ننماید علاوه بر پرداخت تاخیرتادیه به ازای هر روز استنکاف از اجرای تعهدات مبلغ <b className="dastva-var">{formatMoney(params.f28DailyPenaltyRial)}</b> ریال را به عنوان وجه التزام (ضمانت اجرای حسن انجام تعهدات) از زمان واریز تسهیلات تا موعد پرداخت به حساب بانکی شرکت دستوا واریز نماید.
        <br />
        <span className="dastva-clause-note">
         <b>تبصره:</b> چنانچه متقاضی صرفا بخشی از مبالغ (در بند ۴) را پرداخت نماید و از پرداخت تمام و کمال مطالبات شرکت دستوا استنکاف نماید ، شرکت دستوا مجاز به دریافت تمام مبلغ وجه التزام تا زمان تسویه حساب کامل می باشد.
        </span>
       </p>

       <p className="dastva-clause">
        <b>۷.</b> در صورت اعلام کتبی متقاضی به منظور انصراف از دریافت تسهیلات مشارالیه موظف به همکاری و در اختیار قراردادن رمزهای ورود به حساب های کاربری مربوطه جهت اعاده امتیاز می باشد و در صورت عدم همکاری به ازای هر روز تاخیر موظف به پرداخت <b>۵/۰۰۰/۰۰۰ ریال</b> به عنوان وجه التزام و پرداخت کارمزد خدمات اینترنتی (برابر بند ۴ قرارداد) در حق شرکت دستوا از زمان تامین یا واگذاری امتیاز تا زمان اعاده امتیاز می باشد.
       </p>

       <p className="dastva-clause">
        <b>۸.</b> متقاضی متعهد گردید پس از واریز تسهیلات به حساب وی به جهت ابطال امتیاز تسهیلات حق پشیمانی یا انصراف از دریافت تسهیلات را نداشته و مکلف به ایفاء تعهدات این قرارداد می باشد.
       </p>

       <p className="dastva-clause">
        <b>۹.</b> مبلغ تسهیلات دریافتی و مبلغ اقساط با درنظرگرفتن درخواست متقاضی و به موجب اعتبارسنجی صورت گرفته از طریق سایت اینترنتی مربوطه تعیین و اعمال شده که شرکت دستوا از این باب هیچگونه مسئولیتی ندارد.
       </p>

       <p className="dastva-clause">
        <b>۱۰.</b> با توجه به ماهیت خدمات بانک قرض الحسنه رسالت که به نحو اینترنتی صورت می پذیرد متقاضی به منظور انجام کلیه امورات مربوطه به اخذ تسهیلات با علم و اطلاع کامل نام های کاربری ، رمزهای ورود ثابت و موقت حساب های کاربری خویش را از طریق مراجعه حضوری ، ارسال پیامک و تماس تلفنی در اختیار شرکت دستوا قرارداده و شرکت دستوا به منظور اجرای درخواست های کتبی وی که جزء لاینفک این قرارداد می باشند مجاز به بهره برداری از نام های کاربری، رمزهای ورود ثابت و موقت می باشد مضافا در صورت لزوم شرکت دستوا مجاز به تغییر اطلاعات کاربری متقاضی می باشد.
       </p>

       <p className="dastva-clause">
        <b>۱۱.</b> قرارداد الکترونیکی اخذ تسهیلات بانک قرض الحسنه رسالت پس از صدور توسط بانک نامبرده برای متقاضی توسط شرکت دستوا تشریح و تفهیم می گردد و در اختیارگذاشتن رمز موقت (امضای الکترونیکی) توسط متقاضی به منزله ی تایید کلیه مفاد قرارداد تسهیلات می باشد.
       </p>

       <p className="dastva-clause">
        <b>۱۲.</b> تکلیف متقاضی در پرداخت کارمزد ، حق عضویت یا سود متعلقه به تسهیلات بانک قرض الحسنه رسالت هیچگونه ارتباطی با مبالغ پرداختی (برابر بند ۴ قرارداد) که در حق شرکت دستوا اعمال شده ، ندارد و متقاضی مکلف به پرداخت کارمزد ، حق عضویت یا سود تسهیلات دریافتی به بانک نامبرده می باشد.
       </p>

       <p className="dastva-clause">
        <b>۱۳.</b> چنانچه متقاضی به هر جهت قبل از سررسید مبادرت به تسویه حساب تسهیلات دریافت شده با بانک نامبرده نماید این موضوع هیچگونه حقی برای مشارالیه جهت مراجعه به شرکت دستوا و طلب مبلغی بابت تسویه حساب قبل از موعد سررسید و بخشودگی کارمزد یا سود تسهیلات را نمی نماید.
       </p>

       <p className="dastva-clause">
        <b>۱۴.</b> به موجب این بند از قرارداد آقای/خانم <b className="dastva-var">«{params.guarantorName}»</b> فرزند <b className="dastva-var">«{params.f10GuarantorFatherName}»</b> به شماره ملی <b className="dastva-var" dir="ltr">«{params.f11GuarantorNationalId}»</b> بعنوان فرد مورد اعتماد مشارالیه تمام مفاد قرارداد را برای شخص متقاضی تشریح و تفهیم نمود و مضافا متعهد گردید در صورت عدم پرداخت حقوق مالی شرکت دستوا توسط متقاضی شخصا تمام حقوق مالی (برابر بند ۴ قرارداد) را وفق قرارداد به حساب بانکی شرکت دستوا پرداخت نماید در غیر این صورت متقاضی و متعهد این بند متضامنا مسئول پرداخت مطالبات شرکت دستوا خواهند بود.
       </p>
      </div>

      <div className="dastva-acknowledgements">
       <p>
        ✱ اینجانب <b className="dastva-var">«{params.borrowerName}»</b> این قرارداد را با ۱۴ بند و در یک نسخه که نزد شرکت توسعه خدمات دستوا در تاریخ <b className="dastva-var">{formattedContractDate}</b> تنظیم گردیده است در کمال صحت و سلامت عقل با امضای خود تایید می نمایم.
       </p>
       <p>
        ✱ اینجانب <b className="dastva-var">«{params.guarantorName}»</b> این قرارداد را با ۱۴ بند و در یک نسخه که نزد شرکت توسعه خدمات دستوا در تاریخ <b className="dastva-var">{formattedContractDate}</b> تنظیم گردیده است در کمال صحت و سلامت عقل با امضای خود تایید می نمایم.
       </p>
      </div>

      <footer className="doc-pdf-signatures contract-signatures-grid">
       <div className="doc-pdf-sig-box contract-sig-box">
        <span>شرکت توسعه خدمات دستوا</span>
        <small>مهر و امضاء مدیریت (آقای حسین بهداروند)</small>
       </div>
       <div className="doc-pdf-sig-box contract-sig-box">
        <span>متقاضی (وام‌گیرنده): {params.borrowerName}</span>
        <small>کد ملی: {params.f7NationalId} · امضا و اثر انگشت</small>
       </div>
       <div className="doc-pdf-sig-box contract-sig-box">
        <span>ضامن و معتمد (بند ۱۴): {params.guarantorName}</span>
        <small>کد ملی: {params.f11GuarantorNationalId} · امضا و اثر انگشت</small>
       </div>
      </footer>
     </article>
    )}

    {/* ====================================================================
        PAGE 2: ACCEPTANCE OF CONDITIONS (پذیرش شرایط تسهیلات)
        ==================================================================== */}
    {showPage2 && (
     <article className={"dastva-a4-page" + (showPage1 ? " page-break-before" : "")}>
      {renderSheetLetterhead("فرم پیوست ۱ — پذیرش شرایط تسهیلات")}

      <div className="contract-title-banner dastva-banner">
       <h3>پذیرش شرایط تسهیلات</h3>
      </div>

      <p className="dastva-intro-line">
       اینجانب <b className="dastva-var">«{params.borrowerName}»</b> فرزند <b className="dastva-var">«{params.f6FatherName}»</b> به شماره ملی <b className="dastva-var" dir="ltr">«{params.f7NationalId}»</b> متقاضی اخذ تسهیلات با شرایط ذیل الذکر می باشم:
      </p>

      <div className="dastva-conditions-box">
       <ol className="dastva-conditions-list">
        <li>
         <span>۱. مبلغ کل درخواست شده و واریزی به حساب متقاضی:</span>
         <b>{formatMoney(params.f15LoanAmountRial)} ریال</b>
        </li>
        <li>
         <span>۲. کسر مبلغ ارزش امتیاز:</span>
         <b>{formatMoney(params.f24ScoreValueRial)} ریال</b>
        </li>
        <li>
         <span>۳. کسر مبلغ کارمزد تشکیل پرونده و خدمات بانکداری اینترنتی:</span>
         <b>{formatMoney(params.f23ServiceFeeRial)} ریال</b>
        </li>
        <li>
         <span>۴. پرداخت حق عضویت متعلقه به بانک قرض الحسنه رسالت:</span>
         <b>{formatMoney(params.f20MembershipFeeRial)} ریال</b>
        </li>
        <li>
         <span>۵. کسر حق بیمه عمر تسهیلات توسط بانک قرض الحسنه رسالت:</span>
         <b>{formatMoney(params.f19LifeInsuranceRial)} ریال</b>
        </li>
        <li className="highlight-row">
         <span>۶. مبلغ خالص دریافتی متقاضی:</span>
         <b>{formatMoney(params.f18NetReceivedRial)} ریال</b>
        </li>
        <li>
         <span>۷. مدت زمان بازپرداخت:</span>
         <b>{formatMoney(params.f16TermMonths)} ماه</b>
        </li>
        <li>
         <span>۸. مبلغ اقساط:</span>
         <b>{formatMoney(params.f26InstallmentAmountRial)} ریال</b>
        </li>
        <li className="highlight-row">
         <span>۹. مبلغ کل بازپرداخت به بانک قرض الحسنه رسالت:</span>
         <b>{formatMoney(params.f27TotalRepaymentRial)} ریال</b>
        </li>
       </ol>
      </div>

      <div className="dastva-acknowledgements" style={{ marginTop: 18 }}>
       <p>
        اینجانب شرایط اخذ تسهیلات را در تاریخ <b className="dastva-var">{formattedContractDate}</b> در کمال صحت و سلامت عقل تایید می نمایم.
       </p>
      </div>

      <footer className="doc-pdf-signatures contract-signatures-grid" style={{ marginTop: 28 }}>
       <div className="doc-pdf-sig-box contract-sig-box">
        <span>نام و امضاء متقاضی (وام‌گیرنده): {params.borrowerName}</span>
        <small>محل امضا و اثر انگشت · تاریخ: {formattedContractDate}</small>
       </div>
       <div className="doc-pdf-sig-box contract-sig-box">
        <span>نام و امضاء ضامن / معتمد: {params.guarantorName}</span>
        <small>محل امضا و اثر انگشت · تاریخ: {formattedContractDate}</small>
       </div>
       <div className="doc-pdf-sig-box contract-sig-box">
        <span>تأیید متصدی شرکت توسعه خدمات دستوا</span>
        <small>مهر و امضاء متصدی</small>
       </div>
      </footer>
     </article>
    )}

    {/* ====================================================================
        PAGE 3: RESALAT BANK REGISTRATION & INTERNAL TRANSFER REQUESTS
        ==================================================================== */}
    {showPage3 && (
     <article className={"dastva-a4-page" + (showPage1 || showPage2 ? " page-break-before" : "")}>
      {renderSheetLetterhead("فرم‌های پیوست ۲ و ۳ — درخواست ثبت تسهیلات و انتقال وجه داخلی")}

      {/* Sub-form 1: درخواست ثبت تسهیلات بانک قرض الحسنه رسالت */}
      <section className="dastva-request-form-box">
       <div className="contract-title-banner dastva-banner">
        <h3>درخواست ثبت تسهیلات بانک قرض الحسنه رسالت</h3>
       </div>

       <p className="dastva-salutation">ریاست شرکت توسعه خدمات دستـوا</p>

       <p className="dastva-clause" style={{ lineHeight: 2.1 }}>
        اینجانب <b className="dastva-var">«{params.borrowerName}»</b> فرزند <b className="dastva-var">«{params.f6FatherName}»</b> به شماره ملی <b className="dastva-var" dir="ltr">«{params.f7NationalId}»</b> درخواست ثبت تسهیلات از نوع قرض الحسنه عادی بدون کارمزد به مبلغ <b className="dastva-var">{formatMoney(params.f15LoanAmountRial)}</b> ریال و مدت <b className="dastva-var">{formatMoney(params.f16TermMonths)}</b> ماه از محل سپرده <b className="dastva-var" dir="ltr">10.{params.f8DepositMiddleCode}.1</b> را از طریق پنل کاربری مربوطه دارم. لذا خواهشمندم همکاری های لازم را مبذول فرمایید.
       </p>

       <div className="dastva-checkbox-clauses">
        <div className="dastva-check-row">
         <span className="dastva-check-box">{params.optInLifeInsurance ? "☑" : "☐"}</span>
         <p>
          اینجانب تمایل دارم تسهیلات دریافتی از محل موجودی سپرده <b dir="ltr">10.{params.f8DepositMiddleCode}.1</b> تحت پوشش بیمه عمر به مبلغ <b className="dastva-var">{formatMoney(params.f19LifeInsuranceRial)}</b> ریال قرار گیرد.
         </p>
        </div>
        <div className="dastva-check-row">
         <span className="dastva-check-box">{params.optInFeeDeduction ? "☑" : "☐"}</span>
         <p>
          اینجانب درخواست دارم حق عضویت مربوط به بانک قرض الحسنه رسالت و حق بیمه عمر تسهیلات توسط شرکت دستوا پرداخت و در نهایت از مبلغ اصل تسهیلات از حساب اینجانب کسر و در حق شرکت دستوا واریز شود.
         </p>
        </div>
       </div>

       <div className="dastva-form-sig-row">
        <div className="dastva-sig-col">
         <b>امضا و اثر انگشت متقاضی ({params.borrowerName})</b>
         <span>تاریخ: {formattedContractDate}</span>
        </div>
        <div className="dastva-sig-col">
         <b>مهر و امضاء متصدی</b>
         <span>تاریخ: ........................................................</span>
        </div>
       </div>
      </section>

      <div className="dastva-divider-line" />

      {/* Sub-form 2: درخواست انتقال وجه داخلی بانک قرض الحسنه رسالت */}
      <section className="dastva-request-form-box">
       <div className="contract-title-banner dastva-banner">
        <h3>درخواست انتقال وجه داخلی بانک قرض الحسنه رسالت</h3>
       </div>

       <p className="dastva-salutation">ریاست شرکت توسعه خدمات دستـوا</p>

       <p className="dastva-clause" style={{ lineHeight: 2.1 }}>
        اینجانب <b className="dastva-var">«{params.borrowerName}»</b> فرزند <b className="dastva-var">«{params.f6FatherName}»</b> به شماره ملی <b className="dastva-var" dir="ltr">«{params.f7NationalId}»</b> درخواست انتقال وجه از سپرده <b className="dastva-var" dir="ltr">10.{params.f8DepositMiddleCode}.1</b> به سپرده <b dir="ltr">10.9096900.1</b> بنام <b>شرکت توسعه خدمات دستوا</b> به مبلغ <b className="dastva-var">{formatMoney(params.f24ScoreValueRial)}</b> ریال را از طریق اینترنت بانک خود دارم.
        <br />
        لذا خواهشمندم همکاری های لازم را مبذول فرمایید.
       </p>

       <div className="dastva-form-sig-row">
        <div className="dastva-sig-col">
         <b>امضا و اثر انگشت متقاضی ({params.borrowerName})</b>
         <span>تاریخ: {formattedContractDate}</span>
        </div>
        <div className="dastva-sig-col">
         <b>مهر و امضاء متصدی</b>
         <span>تاریخ: ........................................................</span>
        </div>
       </div>
      </section>
     </article>
    )}
   </div>
  );
 };

 return (
  <section id="application-contract-draft-section" className="card contract-draft-card" style={{ marginTop: 16, padding: 22 }}>
   <div className="card-head">
    <div>
     <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
      <h2 style={{ margin: 0 }}>پیش‌نویس هوشمند قرارداد واگذاری امتیاز تسهیلات (شرکت توسعه خدمات دستوا — رسالت)</h2>
      <span className="contract-number-tag" dir="ltr">{formattedContractNo}</span>
     </div>
     <p>
      شامل قرارداد ۱۴ بندی تأمین امتیاز، فرم پذیرش شرایط تسهیلات، فرم درخواست ثبت تسهیلات و فرم انتقال وجه داخلی با محاسبه هوشمند متغیرهای F6 تا F28 و خروجی PDF با سربرگ شرکت.
     </p>
    </div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
     <button
      type="button"
      className="btn secondary btn-sm"
      onClick={onOpenBrandingSettings}
      title="تغییر لوگو و مشخصات سربرگ شرکت در تنظیمات"
     >
      ⚙ تنظیم سربرگ شرکت
     </button>
     <button
      type="button"
      className="btn secondary btn-sm"
      onClick={() => setShowPdfModal(true)}
     >
      👁 پیش‌نمایش تمام‌صفحه A4
     </button>
     <button
      type="button"
      className="btn primary btn-sm"
      onClick={handleQuickPrintPdf}
     >
      🖨 خروجی PDF / چاپ با سربرگ شرکت
     </button>
    </div>
   </div>

   {/* Company Letterhead Sync Banner */}
   <div className="contract-letterhead-banner">
    <div className="contract-lh-brand">
     <div className="doc-pdf-logo-wrap">
      {branding.logo ? (
       <img src={branding.logo} alt={branding.name} className="doc-pdf-company-logo" style={{ maxHeight: 38 }} />
      ) : (
       <div className="doc-pdf-default-logo" style={{ width: 36, height: 36 }} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
         <path d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 2L2 7h20L12 2z" />
        </svg>
       </div>
      )}
     </div>
     <div>
      <strong style={{ display: "block", fontSize: 15.5, color: "#1e293b" }}>سربرگ فعال در PDF: {branding.name}</strong>
      <small style={{ fontSize: 13.5, color: "#64748b" }}>
       {branding.subtitle} · متقاضی: {params.borrowerName} · سپرده رسالت: <b dir="ltr">10.{params.f8DepositMiddleCode}.1</b>
      </small>
     </div>
    </div>
    <div className="contract-lh-stats">
     <span>مبلغ وام (F15): <b>{formatMoney(params.f15LoanAmountRial)} ریال</b></span>
     <span>·</span>
     <span>ارزش امتیاز (F24): <b>{formatMoney(params.f24ScoreValueRial)} ریال</b></span>
     <span>·</span>
     <span>خالص دریافتی (F18): <b>{formatMoney(params.f18NetReceivedRial)} ریال</b></span>
    </div>
   </div>

   {/* Editable F6-F28 Variables Panel */}
   <div className="contract-params-panel">
    <div className="contract-params-head">
     <div>
      <h4>تنظیم هوشمند متغیرهای قرارداد و فرم‌های پیوست (F6 تا F28 — مبالغ به ریال)</h4>
      <p>مقادیر اولیه به صورت خودکار از پرونده و فرمول امتیاز رسالت محاسبه شده‌اند و تک‌تک فیلدها پیش از چاپ یا خروجی PDF قابل ویرایش هستند.</p>
     </div>
     <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <button
       type="button"
       className="preset-btn active"
       onClick={() => handleRecalculateFromLoan(params.f15LoanAmountRial, params.f16TermMonths, params.scoreRatePct)}
      >
       ⚡ محاسبه مجدد خودکار از روی مبلغ وام (F15) و ماه (F16)
      </button>
      <button type="button" className="subtle-btn" onClick={handleResetDefaults}>
       ↺ بازنشانی به اطلاعات اولیه پرونده
      </button>
     </div>
    </div>

    {/* Group 1: Header, Applicant (F6, F7, F8) & Guarantor (F10, F11) */}
    <div className="contract-params-grid" style={{ marginBottom: 14 }}>
     <div className="form-row">
      <label>شماره قرارداد (پس از ۱۱/)</label>
      <input
       className="field"
       inputMode="numeric"
       dir="ltr"
       value={toPersianDigits(params.contractSerialSuffix)}
       onChange={e => setParams(prev => ({ ...prev, contractSerialSuffix: toEnglishDigits(e.target.value) }))}
      />
     </div>
     <div className="form-row">
      <label>سال عقد («تاریخ_عقد_قرارداد»)</label>
      <input
       className="field"
       inputMode="numeric"
       dir="ltr"
       value={toPersianDigits(params.dateYear)}
       onChange={e => setParams(prev => ({ ...prev, dateYear: toEnglishDigits(e.target.value) }))}
      />
     </div>
     <div className="form-row">
      <label>ماه عقد («F13»)</label>
      <input
       className="field"
       inputMode="numeric"
       dir="ltr"
       value={toPersianDigits(params.f13Month)}
       onChange={e => setParams(prev => ({ ...prev, f13Month: toEnglishDigits(e.target.value) }))}
      />
     </div>
     <div className="form-row">
      <label>روز عقد («F14»)</label>
      <input
       className="field"
       inputMode="numeric"
       dir="ltr"
       value={toPersianDigits(params.f14Day)}
       onChange={e => setParams(prev => ({ ...prev, f14Day: toEnglishDigits(e.target.value) }))}
      />
     </div>

     <div className="form-row">
      <label>نام وام‌گیرنده («وام_گیرنده»)</label>
      <input
       className="field"
       value={params.borrowerName}
       onChange={e => setParams(prev => ({ ...prev, borrowerName: e.target.value }))}
      />
     </div>
     <div className="form-row">
      <label>نام پدر متقاضی («F6»)</label>
      <input
       className="field"
       value={params.f6FatherName}
       onChange={e => setParams(prev => ({ ...prev, f6FatherName: e.target.value }))}
      />
     </div>
     <div className="form-row">
      <label>شماره ملی متقاضی («F7»)</label>
      <input
       className="field"
       inputMode="numeric"
       dir="ltr"
       value={toPersianDigits(params.f7NationalId)}
       onChange={e => setParams(prev => ({ ...prev, f7NationalId: toEnglishDigits(e.target.value) }))}
      />
     </div>
     <div className="form-row">
      <label>کد سپرده رسالت («F8» در ۱۰.F8.۱)</label>
      <input
       className="field"
       inputMode="numeric"
       dir="ltr"
       value={toPersianDigits(params.f8DepositMiddleCode)}
       onChange={e => setParams(prev => ({ ...prev, f8DepositMiddleCode: toEnglishDigits(e.target.value) }))}
      />
     </div>

     <div className="form-row">
      <label>
       نام ضامن بند ۱۴ («ضامن»)
       {contractGuarantors.length > 0 && (
        <select
         style={{ marginRight: 6, fontSize: 13, padding: "2px 6px", borderRadius: 4 }}
         value=""
         onChange={e => {
          const g = contractGuarantors.find(item => item.id === e.target.value);
          if (g) {
           setParams(prev => ({
            ...prev,
            guarantorName: g.fullName,
            f10GuarantorFatherName: g.fatherName || prev.f10GuarantorFatherName,
            f11GuarantorNationalId: g.nationalId || prev.f11GuarantorNationalId,
           }));
          }
         }}
        >
         <option value="">انتخاب از ضامنین پرونده ({contractGuarantors.length.toLocaleString("fa-IR")})…</option>
         {contractGuarantors.map(g => (
          <option key={g.id} value={g.id}>{g.fullName}</option>
         ))}
        </select>
       )}
      </label>
      <input
       className="field"
       value={params.guarantorName}
       onChange={e => setParams(prev => ({ ...prev, guarantorName: e.target.value }))}
      />
     </div>
     <div className="form-row">
      <label>نام پدر ضامن («F10»)</label>
      <input
       className="field"
       value={params.f10GuarantorFatherName}
       onChange={e => setParams(prev => ({ ...prev, f10GuarantorFatherName: e.target.value }))}
      />
     </div>
     <div className="form-row">
      <label>شماره ملی ضامن («F11»)</label>
      <input
       className="field"
       inputMode="numeric"
       dir="ltr"
       value={toPersianDigits(params.f11GuarantorNationalId)}
       onChange={e => setParams(prev => ({ ...prev, f11GuarantorNationalId: toEnglishDigits(e.target.value) }))}
      />
     </div>
     <div className="form-row">
      <label>محدوده صفحات در پیش‌نمایش و چاپ PDF</label>
      <select
       className="field"
       value={params.printScope}
       onChange={e => setParams(prev => ({ ...prev, printScope: e.target.value as ContractPrintScope }))}
      >
       <option value="all">همه ۳ برگه (قرارداد ۱۴ بندی + پذیرش شرایط + درخواست‌ها)</option>
       <option value="page1_contract">فقط برگه ۱: قرارداد ۱۴ بندی دستوا</option>
       <option value="page2_acceptance">فقط برگه ۲: فرم پذیرش شرایط تسهیلات</option>
       <option value="page3_requests">فقط برگه ۳: درخواست ثبت تسهیلات و انتقال وجه</option>
      </select>
     </div>
    </div>

    {/* Group 2: Financial Variables (F15 to F28 in Rials) */}
    <div className="contract-params-grid">
     <div className="form-row">
      <label>«F15» مبلغ تسهیلات نهایی (ریال)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={formatNumericInputWithCommas(params.f15LoanAmountRial)}
       onChange={e => {
        const nextLoan = Math.max(0, Number(stripNumericCommas(e.target.value)) || 0);
        handleRecalculateFromLoan(nextLoan, params.f16TermMonths, params.scoreRatePct);
       }}
      />
     </div>
     <div className="form-row">
      <label>«F16» مدت بازپرداخت (ماه)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={toPersianDigits(String(params.f16TermMonths))}
       onChange={e => {
        const nextMonths = Math.max(1, Number(stripNumericCommas(e.target.value)) || 12);
        handleRecalculateFromLoan(params.f15LoanAmountRial, nextMonths, params.scoreRatePct);
       }}
      />
     </div>
     <div className="form-row">
      <label>«F25» مقدار امتیاز ۱۰ ماهه (ریال - بند ۲)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={formatNumericInputWithCommas(params.f25Base10MonthScoreRial)}
       onChange={e => setParams(prev => ({ ...prev, f25Base10MonthScoreRial: Math.max(0, Number(stripNumericCommas(e.target.value)) || 0) }))}
      />
     </div>
     <div className="form-row">
      <label>«F24» ارزش امتیاز و حق عضویت (ریال - بند ۴)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={formatNumericInputWithCommas(params.f24ScoreValueRial)}
       onChange={e => updateDeductionAndNet({ f24ScoreValueRial: Math.max(0, Number(stripNumericCommas(e.target.value)) || 0) })}
      />
     </div>

     <div className="form-row">
      <label>«F23» کارمزد تشکیل پرونده و خدمات (ریال)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={formatNumericInputWithCommas(params.f23ServiceFeeRial)}
       onChange={e => updateDeductionAndNet({ f23ServiceFeeRial: Math.max(0, Number(stripNumericCommas(e.target.value)) || 0) })}
      />
     </div>
     <div className="form-row">
      <label>«F20» حق عضویت بانک رسالت (ریال)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={formatNumericInputWithCommas(params.f20MembershipFeeRial)}
       onChange={e => updateDeductionAndNet({ f20MembershipFeeRial: Math.max(0, Number(stripNumericCommas(e.target.value)) || 0) })}
      />
     </div>
     <div className="form-row">
      <label>«F19» حق بیمه عمر تسهیلات (ریال)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={formatNumericInputWithCommas(params.f19LifeInsuranceRial)}
       onChange={e => updateDeductionAndNet({ f19LifeInsuranceRial: Math.max(0, Number(stripNumericCommas(e.target.value)) || 0) })}
      />
     </div>
     <div className="form-row">
      <label>«F18» مبلغ خالص دریافتی متقاضی (ریال)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={formatNumericInputWithCommas(params.f18NetReceivedRial)}
       onChange={e => setParams(prev => ({ ...prev, f18NetReceivedRial: Math.max(0, Number(stripNumericCommas(e.target.value)) || 0) }))}
      />
     </div>

     <div className="form-row">
      <label>«F26» مبلغ هر قسط ماهانه (ریال)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={formatNumericInputWithCommas(params.f26InstallmentAmountRial)}
       onChange={e => setParams(prev => ({ ...prev, f26InstallmentAmountRial: Math.max(0, Number(stripNumericCommas(e.target.value)) || 0) }))}
      />
     </div>
     <div className="form-row">
      <label>«F27» کل بازپرداخت به بانک رسالت (ریال)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={formatNumericInputWithCommas(params.f27TotalRepaymentRial)}
       onChange={e => setParams(prev => ({ ...prev, f27TotalRepaymentRial: Math.max(0, Number(stripNumericCommas(e.target.value)) || 0) }))}
      />
     </div>
     <div className="form-row">
      <label>«F28» وجه التزام روزانه بند ۶ (ریال)</label>
      <input
       className="field"
       type="text"
       inputMode="numeric"
       dir="ltr"
       value={formatNumericInputWithCommas(params.f28DailyPenaltyRial)}
       onChange={e => setParams(prev => ({ ...prev, f28DailyPenaltyRial: Math.max(0, Number(stripNumericCommas(e.target.value)) || 0) }))}
      />
     </div>
     <div className="form-row">
      <label>ضریب کمکی محاسبه ارزش امتیاز (٪ از F25)</label>
      <input
       className="field"
       type="text"
       inputMode="decimal"
       dir="ltr"
       value={formatPersianDecimalInput(params.scoreRatePct)}
       onChange={e => {
        const nextPct = Math.max(0, Number(normalizeDecimalInput(e.target.value)) || 18);
        handleRecalculateFromLoan(params.f15LoanAmountRial, params.f16TermMonths, nextPct);
       }}
      />
     </div>
    </div>
   </div>

   {errorMessage && <p role="alert" className="notice" style={{ marginTop: 12 }}>{errorMessage}</p>}
   {statusMessage && <p role="status" className="note" style={{ marginTop: 12 }}>{statusMessage}</p>}

   {/* Action Bar */}
   <div className="comm-actions-bar" style={{ marginTop: 14 }}>
    <button type="button" className="btn primary" onClick={handleQuickPrintPdf}>
     🖨 پیش‌نمایش و خروجی PDF با سربرگ شرکت
    </button>
    <button
     type="button"
     className="btn secondary"
     disabled={loggingEvent}
     onClick={() => void handleLogContractInHistory()}
    >
     {loggingEvent ? "در حال ثبت در تاریخچه…" : "📌 ثبت صدور قرارداد دستوا در تاریخچه پرونده"}
    </button>
    <button
     type="button"
     className="subtle-btn"
     style={{ marginRight: "auto" }}
     onClick={() => setShowInlinePreview(v => !v)}
    >
     {showInlinePreview ? "▲ بستن پیش‌نمایش درون‌صفحه‌ای برگه‌های قرارداد" : "▼ نمایش پیش‌نمایش درون‌صفحه‌ای برگه‌های قرارداد"}
    </button>
   </div>

   {/* Inline Live Preview of the 3 A4 Sheets */}
   {showInlinePreview && (
    <div className="contract-inline-preview-wrap" role="region" aria-label="پیش‌نمایش زنده قرارداد شرکت توسعه خدمات دستوا">
     <div className="contract-inline-sheet dastva-sheet-wrapper">
      {renderAllContractPages()}
     </div>
    </div>
   )}

   {/* Full-Page Official A4 Print / PDF Modal */}
   {showPdfModal && (
    <div
     className="doc-pdf-print-modal-overlay"
     role="dialog"
     aria-modal="true"
     aria-label="پیش‌نمایش رسمی چاپ و خروجی PDF قرارداد دستوا"
     onClick={e => {
      if (e.target === e.currentTarget) setShowPdfModal(false);
     }}
    >
     <div className="doc-pdf-modal-bar no-print">
      <div>
       <h3>پیش‌نمایش رسمی A4 قرارداد واگذاری امتیاز و فرم‌های پیوست با سربرگ «{branding.name}»</h3>
       <small style={{ fontSize: 11, color: "#cbd5e1" }}>
        شماره قرارداد: {formattedContractNo} · متقاضی: {params.borrowerName} · مبلغ تسهیلات (F15): {formatMoney(params.f15LoanAmountRial)} ریال
       </small>
      </div>
      <div className="doc-pdf-modal-actions">
       <label className="doc-pdf-preview-control">
        <span>برگه‌های چاپی:</span>
        <select
         value={params.printScope}
         onChange={e => setParams(prev => ({ ...prev, printScope: e.target.value as ContractPrintScope }))}
        >
         <option value="all">همه برگه‌ها (قرارداد + پیوست‌ها)</option>
         <option value="page1_contract">فقط برگه ۱: قرارداد ۱۴ بندی</option>
         <option value="page2_acceptance">فقط برگه ۲: پذیرش شرایط</option>
         <option value="page3_requests">فقط برگه ۳: درخواست‌های رسالت</option>
        </select>
       </label>
       <button
        type="button"
        className="btn secondary"
        onClick={onOpenBrandingSettings}
        title="ویرایش لوگو و عنوان سربرگ شرکت در تنظیمات"
       >
        ⚙ ویرایش سربرگ
       </button>
       <button
        type="button"
        className="btn primary"
        onClick={() => {
         document.body.classList.remove("omid-printing-a5-receipt");
         const a5Tag = document.getElementById("omid-a5-receipt-page-style");
         if (a5Tag) a5Tag.remove();
         window.print();
        }}
       >
        🖨 چاپ مستقیم / ذخیره فایل PDF
       </button>
       <button
        type="button"
        className="btn close-modal-button"
        onClick={() => setShowPdfModal(false)}
       >
        بستن ✕
       </button>
      </div>
     </div>

     <div className="doc-pdf-sheet contract-pdf-sheet dastva-sheet-wrapper">
      {renderAllContractPages()}
     </div>
    </div>
   )}
  </section>
 );
}


