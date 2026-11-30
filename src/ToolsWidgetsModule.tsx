import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface EmployeeLinkEntry {
  pos_terminal_id: string;
  service_id: string;
}

export type EmployeeLinksMap = Record<string, EmployeeLinkEntry>;

export interface StaffSummaryOption {
  id: number;
  username: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  role_label?: string | null;
  is_active?: boolean;
  default_pos_terminal_id?: string;
  default_service_id?: string;
}

export function dispatchEmployeeLinksChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("omid-employee-links-changed"));
  }
}

export interface SearchableComboboxOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  badgeTone?: "danger" | "info" | "success" | "neutral";
  searchText?: string;
  raw?: any;
}

export function SearchableCombobox({
  id,
  value,
  selectedLabel,
  onChange,
  options,
  onSearch,
  loading = false,
  totalCount,
  placeholder = "تایپ نام، کد ملی یا موبایل برای جستجو و انتخاب...",
  emptyText = "موردی یافت نشد.",
  disabled = false,
  required = false,
  clearable = true,
  className = "",
  ariaLabel,
}: {
  id?: string;
  value: string;
  selectedLabel?: string;
  onChange: (nextValue: string, option: SearchableComboboxOption | null) => void;
  options: SearchableComboboxOption[];
  onSearch?: (query: string) => void;
  loading?: boolean;
  totalCount?: number;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const matchedSelected = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const resolvedLabel = useMemo(() => {
    if (!value) return "";
    if (matchedSelected) {
      return matchedSelected.sublabel
        ? `${matchedSelected.label} — ${matchedSelected.sublabel}`
        : matchedSelected.label;
    }
    return selectedLabel || "";
  }, [value, matchedSelected, selectedLabel]);

  // Sync display text when closed or when value changes externally
  useEffect(() => {
    if (!open || !isTyping) {
      setInputText(resolvedLabel);
    }
  }, [resolvedLabel, open, isTyping]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setIsTyping(false);
        setInputText(resolvedLabel);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open, resolvedLabel]);

  // Local filtering when onSearch is NOT provided
  const visibleOptions = useMemo(() => {
    if (onSearch) return options;
    if (!isTyping) return options;
    const normalized = normalizeToEnglishDigits(inputText).trim().toLowerCase();
    if (!normalized) return options;
    const tokens = normalized.split(/\s+/).filter(Boolean);
    return options.filter((opt) => {
      const hay = normalizeToEnglishDigits(
        [opt.label, opt.sublabel, opt.badge, opt.searchText].filter(Boolean).join(" ")
      ).toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [options, onSearch, isTyping, inputText]);

  useEffect(() => {
    setActiveIndex(0);
  }, [visibleOptions.length, open]);

  const handleOpen = () => {
    if (disabled) return;
    if (!open) {
      setOpen(true);
      setIsTyping(false);
      if (onSearch) {
        onSearch("");
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setInputText(next);
    setIsTyping(true);
    if (!open) setOpen(true);
    if (onSearch) {
      onSearch(next);
    }
  };

  const handleSelectOption = (opt: SearchableComboboxOption) => {
    const display = opt.sublabel ? `${opt.label} — ${opt.sublabel}` : opt.label;
    onChange(opt.value, opt);
    setInputText(display);
    setIsTyping(false);
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onChange("", null);
    setInputText("");
    setIsTyping(true);
    setOpen(true);
    if (onSearch) onSearch("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        handleOpen();
        return;
      }
      setActiveIndex((prev) => (visibleOptions.length > 0 ? (prev + 1) % visibleOptions.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        handleOpen();
        return;
      }
      setActiveIndex((prev) =>
        visibleOptions.length > 0 ? (prev - 1 + visibleOptions.length) % visibleOptions.length : 0
      );
    } else if (e.key === "Enter") {
      if (open && visibleOptions.length > 0) {
        e.preventDefault();
        const picked = visibleOptions[Math.min(activeIndex, visibleOptions.length - 1)];
        if (picked) handleSelectOption(picked);
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setIsTyping(false);
        setInputText(resolvedLabel);
      }
    }
  };

  return (
    <div ref={containerRef} className={`omid-combobox ${open ? "is-open" : ""} ${className}`}>
      <div className="omid-combobox-control">
        <input
          ref={inputRef}
          id={id}
          type="text"
          className="field omid-combobox-input"
          autoComplete="off"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-autocomplete="list"
          role="combobox"
          placeholder={placeholder}
          value={inputText}
          onFocus={() => {
            handleOpen();
            if (value && !isTyping) {
              inputRef.current?.select();
            }
          }}
          onClick={() => handleOpen()}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
        />
        {required && (
          <input
            type="text"
            tabIndex={-1}
            aria-hidden="true"
            required
            value={value}
            onChange={() => {}}
            className="omid-combobox-hidden-required"
          />
        )}
        <div className="omid-combobox-actions">
          {loading && <span className="omid-combobox-spinner" aria-label="در حال جستجو" />}
          {clearable && !disabled && (value || (isTyping && inputText)) && (
            <button
              type="button"
              className="omid-combobox-clear"
              title="پاک کردن انتخاب"
              aria-label="پاک کردن انتخاب"
              onMouseDown={handleClear}
            >
              ×
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            className="omid-combobox-chevron"
            disabled={disabled}
            aria-label="باز کردن فهرست"
            onMouseDown={(e) => {
              e.preventDefault();
              if (disabled) return;
              if (open) {
                setOpen(false);
                setIsTyping(false);
                setInputText(resolvedLabel);
              } else {
                handleOpen();
                inputRef.current?.focus();
              }
            }}
          >
            ▾
          </button>
        </div>
      </div>

      {open && !disabled && (
        <div className="omid-combobox-menu" role="listbox">
          {loading && visibleOptions.length === 0 ? (
            <div className="omid-combobox-state">در حال جستجو در پایگاه داده…</div>
          ) : visibleOptions.length === 0 ? (
            <div className="omid-combobox-state">{emptyText}</div>
          ) : (
            <ul className="omid-combobox-list">
              {visibleOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isActive = idx === activeIndex;
                return (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    className={`omid-combobox-option ${isSelected ? "is-selected" : ""} ${isActive ? "is-active" : ""}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectOption(opt);
                    }}
                  >
                    <div className="omid-combobox-option-main">
                      <span className="omid-combobox-option-label">{opt.label}</span>
                      {opt.badge && (
                        <span className={`omid-combobox-badge tone-${opt.badgeTone || "neutral"}`}>
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    {opt.sublabel && (
                      <div className="omid-combobox-option-sub">{opt.sublabel}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {typeof totalCount === "number" && totalCount > visibleOptions.length && (
            <div className="omid-combobox-footer">
              نمایش {visibleOptions.length.toLocaleString("fa-IR")} از {totalCount.toLocaleString("fa-IR")} مورد — برای نتیجه دقیق‌تر نام، کد ملی یا موبایل را تایپ کنید
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function formatCustomerOption(c: any): SearchableComboboxOption {
  const fullName =
    c.customer_type === "organization"
      ? c.organization_name || "شخص حقوقی"
      : [c.first_name, c.last_name].filter(Boolean).join(" ").trim() || c.customer_number || "مشتری";
  const nationalId = String(c.national_id || "").trim();
  const customerNum = String(c.customer_number || "").trim();
  const phone = String(c.phone_number || "").trim();
  const parts: string[] = [];
  if (nationalId) {
    parts.push(`کد ملی: ${nationalId}`);
  } else if (customerNum) {
    parts.push(`شماره: ${customerNum}`);
  }
  if (phone) {
    parts.push(`موبایل: ${phone}`);
  }
  if (customerNum && nationalId && customerNum !== nationalId) {
    parts.push(`کد: ${customerNum}`);
  }
  const blocked = Boolean(c.service_restriction?.is_blocked);
  return {
    value: String(c.id),
    label: fullName,
    sublabel: parts.join(" | "),
    badge: blocked ? "⛔ مسدود خدمات قضایی" : undefined,
    badgeTone: blocked ? "danger" : undefined,
    searchText: [fullName, nationalId, customerNum, phone].filter(Boolean).join(" "),
    raw: c,
  };
}

export function CustomerSearchCombobox({
  id,
  value,
  selectedCustomer,
  onChange,
  apiRequest,
  statusFilter = "active",
  excludeIds,
  placeholder = "جستجو و انتخاب مشتری (نام، کد ملی، موبایل)...",
  disabled = false,
  required = false,
  clearable = true,
  className = "",
  ariaLabel = "انتخاب مشتری",
}: {
  id?: string;
  value: string;
  selectedCustomer?: any | null;
  onChange: (customerId: string, customerObj: any | null) => void;
  apiRequest: (path: string, init?: RequestInit) => Promise<any>;
  statusFilter?: string;
  excludeIds?: string[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [pickedCache, setPickedCache] = useState<any | null>(selectedCustomer || null);
  const debounceRef = useRef<number | null>(null);
  const reqSeqRef = useRef(0);

  useEffect(() => {
    if (selectedCustomer && String(selectedCustomer.id) === String(value)) {
      setPickedCache(selectedCustomer);
    } else if (!value) {
      setPickedCache(null);
    }
  }, [selectedCustomer, value]);

  const fetchCustomers = useCallback(
    async (rawQuery: string) => {
      const seq = ++reqSeqRef.current;
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("page_size", "30");
        if (statusFilter) params.set("status", statusFilter);
        const q = normalizeToEnglishDigits(rawQuery).trim();
        if (q) params.set("search", q);
        const res = await apiRequest(`/api/v1/customers/?${params.toString()}`);
        if (seq !== reqSeqRef.current) return;
        const rows = Array.isArray(res) ? res : Array.isArray(res?.results) ? res.results : [];
        const count = typeof res?.count === "number" ? res.count : rows.length;
        setItems(rows);
        setTotalCount(count);
      } catch {
        if (seq === reqSeqRef.current) {
          setItems([]);
          setTotalCount(0);
        }
      } finally {
        if (seq === reqSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [apiRequest, statusFilter]
  );

  // Preload initial top 30 once so clicking opens immediately
  useEffect(() => {
    void fetchCustomers("");
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [fetchCustomers]);

  const handleSearch = useCallback(
    (q: string) => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(() => {
        void fetchCustomers(q);
      }, 220);
    },
    [fetchCustomers]
  );

  const excludeSet = useMemo(() => new Set((excludeIds || []).map(String)), [excludeIds]);

  const options = useMemo(
    () =>
      items
        .filter((c) => !excludeSet.has(String(c.id)))
        .map(formatCustomerOption),
    [items, excludeSet]
  );

  const selectedLabel = useMemo(() => {
    if (!value) return "";
    const target = pickedCache && String(pickedCache.id) === String(value) ? pickedCache : null;
    if (!target) return "";
    const opt = formatCustomerOption(target);
    return opt.sublabel ? `${opt.label} — ${opt.sublabel}` : opt.label;
  }, [value, pickedCache]);

  return (
    <SearchableCombobox
      id={id}
      value={value}
      selectedLabel={selectedLabel}
      onChange={(nextVal, opt) => {
        const raw = opt?.raw || null;
        setPickedCache(raw);
        onChange(nextVal, raw);
      }}
      options={options}
      onSearch={handleSearch}
      loading={loading}
      totalCount={totalCount}
      placeholder={placeholder}
      emptyText="مشتری منطبق با جستجو یافت نشد."
      disabled={disabled}
      required={required}
      clearable={clearable}
      className={className}
      ariaLabel={ariaLabel}
    />
  );
}

export function formatApplicationOption(app: any): SearchableComboboxOption {
  const num = String(app.application_number || app.id || "").trim();
  const custName = String(app.customer_name || "").trim();
  const product = String(app.product_type || "").trim();
  const subParts = [product, app.customer_national_id ? `کد ملی: ${app.customer_national_id}` : ""].filter(Boolean);
  return {
    value: String(app.id),
    label: custName ? `${num} — ${custName}` : num,
    sublabel: subParts.join(" | "),
    searchText: [num, custName, product, app.customer_national_id, app.customer_phone].filter(Boolean).join(" "),
    raw: app,
  };
}

export function ApplicationSearchCombobox({
  id,
  value,
  selectedApplication,
  onChange,
  apiRequest,
  placeholder = "جستجو و انتخاب پرونده (شماره پرونده، نام مشتری، کد ملی، موبایل)...",
  disabled = false,
  required = false,
  clearable = true,
  className = "",
  ariaLabel = "انتخاب پرونده تسهیلاتی",
}: {
  id?: string;
  value: string;
  selectedApplication?: any | null;
  onChange: (applicationId: string, applicationObj: any | null) => void;
  apiRequest: (path: string, init?: RequestInit) => Promise<any>;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [pickedCache, setPickedCache] = useState<any | null>(selectedApplication || null);
  const debounceRef = useRef<number | null>(null);
  const reqSeqRef = useRef(0);

  useEffect(() => {
    if (selectedApplication && String(selectedApplication.id) === String(value)) {
      setPickedCache(selectedApplication);
    } else if (!value) {
      setPickedCache(null);
    }
  }, [selectedApplication, value]);

  const fetchApplications = useCallback(
    async (rawQuery: string) => {
      const seq = ++reqSeqRef.current;
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("page_size", "30");
        const q = normalizeToEnglishDigits(rawQuery).trim();
        if (q) params.set("search", q);
        const res = await apiRequest(`/api/v1/applications/?${params.toString()}`);
        if (seq !== reqSeqRef.current) return;
        const rows = Array.isArray(res) ? res : Array.isArray(res?.results) ? res.results : [];
        const count = typeof res?.count === "number" ? res.count : rows.length;
        setItems(rows);
        setTotalCount(count);
      } catch {
        if (seq === reqSeqRef.current) {
          setItems([]);
          setTotalCount(0);
        }
      } finally {
        if (seq === reqSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [apiRequest]
  );

  useEffect(() => {
    void fetchApplications("");
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [fetchApplications]);

  const handleSearch = useCallback(
    (q: string) => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(() => {
        void fetchApplications(q);
      }, 220);
    },
    [fetchApplications]
  );

  const options = useMemo(() => items.map(formatApplicationOption), [items]);

  const selectedLabel = useMemo(() => {
    if (!value) return "";
    const target = pickedCache && String(pickedCache.id) === String(value) ? pickedCache : null;
    if (!target) return "";
    const opt = formatApplicationOption(target);
    return opt.sublabel ? `${opt.label} — ${opt.sublabel}` : opt.label;
  }, [value, pickedCache]);

  return (
    <SearchableCombobox
      id={id}
      value={value}
      selectedLabel={selectedLabel}
      onChange={(nextVal, opt) => {
        const raw = opt?.raw || null;
        setPickedCache(raw);
        onChange(nextVal, raw);
      }}
      options={options}
      onSearch={handleSearch}
      loading={loading}
      totalCount={totalCount}
      placeholder={placeholder}
      emptyText="پرونده‌ای منطبق با جستجو یافت نشد."
      disabled={disabled}
      required={required}
      clearable={clearable}
      className={className}
      ariaLabel={ariaLabel}
    />
  );
}

export interface PosTerminalItem {
  id: string;
  terminal_number: string;
  title: string;
  bank_name: string;
  active: boolean;
  created_at?: string;
}

export interface PrintableReceiptRow {
  id: string;
  receipt_number: string;
  customer_name: string;
  customer_national_id?: string;
  customer_phone?: string;
  service_name: string;
  service_code?: string;
  service_description_snapshot?: string;
  price: string;
  discount: string;
  total: string;
  paid: string;
  amount_due: string;
  payment_method: string;
  is_guest?: boolean;
  pos_terminal_number?: string;
  pos_terminal_label?: string;
  application_id?: string;
  application_number?: string;
  party_role?: string;
  party_role_label?: string;
  auto_stage_code?: string;
  auto_stage_label?: string;
  auto_stage_completed?: boolean;
  performed_by_name?: string;
  created_by_username?: string;
  note?: string;
  created_at: string;
}

export interface CompanyBrandingInfo {
  name: string;
  subtitle: string;
  logo: string;
}

export function normalizeToEnglishDigits(value: unknown): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩";
  const english = "01234567890123456789";
  let result = String(value ?? "");
  for (let i = 0; i < persian.length; i++) {
    result = result.split(persian[i]).join(english[i]);
  }
  return result;
}

export function toPersianDigits(value: unknown): string {
  const english = "0123456789٠١٢٣٤٥٦٧٨٩";
  const persian = "۰۱۲۳۴۵۶۷۸۹۰۱۲۳۴۵۶۷۸۹";
  let result = String(value ?? "");
  for (let i = 0; i < english.length; i++) {
    result = result.split(english[i]).join(persian[i]);
  }
  return result;
}

/**
 * Strip thousand separators and non-digit characters, returning pure ASCII integer digits.
 */
export function stripNumericCommas(value: unknown): string {
  return normalizeToEnglishDigits(value).replace(/[^\d]/g, "");
}

/**
 * Normalize a decimal numeric string from Persian/Arabic/English input into canonical ASCII digits with at most one dot.
 */
export function normalizeDecimalInput(value: unknown): string {
  const normalized = normalizeToEnglishDigits(value)
    .replace(/[٫،/]/g, ".")
    .replace(/[^\d.]/g, "");
  const dotIdx = normalized.indexOf(".");
  if (dotIdx === -1) return normalized;
  return normalized.slice(0, dotIdx + 1) + normalized.slice(dotIdx + 1).replace(/\./g, "");
}

/**
 * Format a decimal/numeric input value for display using Persian digits.
 */
export function formatPersianDecimalInput(value: unknown): string {
  return toPersianDigits(String(value ?? ""));
}

/**
 * Format an integer numeric input string with comma thousand separators and Persian digits (e.g. "1250000" -> "۱,۲۵۰,۰۰۰").
 */
export function formatNumericInputWithCommas(value: unknown): string {
  const digits = stripNumericCommas(value);
  if (!digits) return "";
  const cleaned = digits.replace(/^0+(?=\d)/, "");
  return toPersianDigits(cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
}

/**
 * Validate Iranian 10-digit postal code according to Iran Post standards.
 * Rules:
 * - Exactly 10 digits (after stripping dashes/spaces and converting Persian digits).
 * - First 5 digits cannot contain 0 or 2 (Iran Post standard).
 * - All 10 digits cannot be identical (e.g. 1111111111).
 * - Last 4 digits cannot be 0000.
 */
export function validateIranianPostalCode(raw: string): {
  valid: boolean;
  cleaned: string;
  formatted: string;
  error?: string;
} {
  const cleaned = normalizeToEnglishDigits(raw).replace(/[\s-]/g, "").replace(/\D/g, "");
  const formatted =
    cleaned.length > 5 ? `${cleaned.slice(0, 5)}-${cleaned.slice(5, 10)}` : cleaned;

  if (!cleaned) {
    return { valid: false, cleaned, formatted, error: "این فیلد اجباری است." };
  }
  if (cleaned.length !== 10) {
    return {
      valid: false,
      cleaned,
      formatted,
      error: "کدپستی ایران باید دقیقاً ۱۰ رقم باشد (مثال: 15875-43211).",
    };
  }
  if (/^(\d)\1{9}$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      formatted,
      error: "کدپستی نمی‌تواند شامل ارقام تکراری یکسان باشد.",
    };
  }
  if (!/^[13456789]{5}[0-9]{5}$/.test(cleaned) || cleaned.slice(6) === "0000") {
    return {
      valid: false,
      cleaned,
      formatted,
      error: "فرمت کدپستی مطابق استاندارد پست ایران نیست (پنج رقم اول نمی‌تواند شامل ۰ یا ۲ باشد).",
    };
  }
  return { valid: true, cleaned, formatted };
}

export function formatIranianPostalCodeDisplay(raw: string): string {
  const digits = normalizeToEnglishDigits(raw).replace(/\D/g, "").slice(0, 10);
  if (digits.length > 5) {
    return toPersianDigits(`${digits.slice(0, 5)}-${digits.slice(5)}`);
  }
  return toPersianDigits(digits);
}

/**
 * Format a numeric value for calculator display with comma thousand separators and Persian digits, preserving decimals.
 */
function formatCalcNumber(numStr: string): string {
  if (!numStr || numStr === "خطا" || numStr === "NaN" || numStr === "Infinity" || numStr === "-Infinity") {
    return numStr === "خطا" ? "خطا (تقسیم بر صفر)" : toPersianDigits(numStr || "0");
  }
  const isNeg = numStr.startsWith("-");
  const unsigned = isNeg ? numStr.slice(1) : numStr;
  const parts = unsigned.split(".");
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (parts.length > 1) {
    return toPersianDigits(`${isNeg ? "-" : ""}${intPart}.${parts[1]}`);
  }
  return toPersianDigits(`${isNeg ? "-" : ""}${intPart}`);
}

interface CalcHistoryEntry {
  id: string;
  expression: string;
  result: string;
}

export function StandardCalculatorPage() {
  const [display, setDisplay] = useState<string>("0");
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<"+" | "-" | "*" | "/" | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);
  const [expressionPreview, setExpressionPreview] = useState<string>("");
  const [history, setHistory] = useState<CalcHistoryEntry[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const opSymbol = (op: "+" | "-" | "*" | "/") =>
    op === "*" ? "×" : op === "/" ? "÷" : op === "-" ? "−" : "+";

  const compute = useCallback((a: number, b: number, op: "+" | "-" | "*" | "/"): number | null => {
    if (op === "+") return a + b;
    if (op === "-") return a - b;
    if (op === "*") return a * b;
    if (op === "/") {
      if (b === 0) return null;
      return a / b;
    }
    return b;
  }, []);

  const roundResult = (val: number): string => {
    const rounded = Math.round(val * 1e10) / 1e10;
    return String(rounded);
  };

  const inputDigit = useCallback(
    (digit: string) => {
      if (display === "خطا") {
        setDisplay(digit);
        setPreviousValue(null);
        setOperator(null);
        setWaitingForOperand(false);
        setExpressionPreview("");
        return;
      }
      if (waitingForOperand) {
        setDisplay(digit);
        setWaitingForOperand(false);
      } else {
        setDisplay((prev) => (prev === "0" ? digit : prev.length < 16 ? prev + digit : prev));
      }
    },
    [display, waitingForOperand]
  );

  const inputDecimal = useCallback(() => {
    if (display === "خطا") {
      setDisplay("0.");
      setWaitingForOperand(false);
      return;
    }
    if (waitingForOperand) {
      setDisplay("0.");
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes(".")) {
      setDisplay((prev) => prev + ".");
    }
  }, [display, waitingForOperand]);

  const clearAll = useCallback(() => {
    setDisplay("0");
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(false);
    setExpressionPreview("");
  }, []);

  const backspace = useCallback(() => {
    if (display === "خطا" || waitingForOperand) {
      setDisplay("0");
      setWaitingForOperand(false);
      return;
    }
    setDisplay((prev) => {
      if (prev.length <= 1 || (prev.length === 2 && prev.startsWith("-"))) return "0";
      return prev.slice(0, -1);
    });
  }, [display, waitingForOperand]);

  const toggleSign = useCallback(() => {
    if (display === "0" || display === "خطا") return;
    setDisplay((prev) => (prev.startsWith("-") ? prev.slice(1) : "-" + prev));
  }, [display]);

  const applyPercent = useCallback(() => {
    if (display === "خطا") return;
    const val = parseFloat(display);
    if (!Number.isFinite(val)) return;
    setDisplay(roundResult(val / 100));
  }, [display]);

  const handleOperator = useCallback(
    (nextOp: "+" | "-" | "*" | "/") => {
      if (display === "خطا") return;
      const inputValue = parseFloat(display);
      if (!Number.isFinite(inputValue)) return;

      if (previousValue === null) {
        setPreviousValue(inputValue);
        setExpressionPreview(`${formatCalcNumber(String(inputValue))} ${opSymbol(nextOp)}`);
      } else if (operator && !waitingForOperand) {
        const result = compute(previousValue, inputValue, operator);
        if (result === null) {
          setDisplay("خطا");
          setPreviousValue(null);
          setOperator(null);
          setWaitingForOperand(false);
          setExpressionPreview("");
          return;
        }
        const formattedRes = roundResult(result);
        setDisplay(formattedRes);
        setPreviousValue(result);
        setExpressionPreview(`${formatCalcNumber(formattedRes)} ${opSymbol(nextOp)}`);
      } else {
        setExpressionPreview(`${formatCalcNumber(String(previousValue))} ${opSymbol(nextOp)}`);
      }

      setWaitingForOperand(true);
      setOperator(nextOp);
    },
    [compute, display, operator, previousValue, waitingForOperand]
  );

  const handleEquals = useCallback(() => {
    if (display === "خطا" || operator === null || previousValue === null) return;
    const inputValue = parseFloat(display);
    if (!Number.isFinite(inputValue)) return;
    const result = compute(previousValue, inputValue, operator);
    if (result === null) {
      setDisplay("خطا");
      setPreviousValue(null);
      setOperator(null);
      setWaitingForOperand(false);
      setExpressionPreview("");
      return;
    }
    const resStr = roundResult(result);
    const expr = `${formatCalcNumber(String(previousValue))} ${opSymbol(operator)} ${formatCalcNumber(String(inputValue))} =`;
    setHistory((prev) => [
      { id: String(Date.now()) + Math.random().toString(36).slice(2, 6), expression: expr, result: resStr },
      ...prev.slice(0, 14),
    ]);
    setDisplay(resStr);
    setExpressionPreview(expr);
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(true);
  }, [compute, display, operator, previousValue]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      const key = normalizeToEnglishDigits(e.key);
      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        inputDigit(key);
      } else if (key === "." || key === "/") {
        if (key === ".") {
          e.preventDefault();
          inputDecimal();
        } else {
          e.preventDefault();
          handleOperator("/");
        }
      } else if (key === "+" || key === "-" || key === "*") {
        e.preventDefault();
        handleOperator(key);
      } else if (key === "Enter" || key === "=") {
        e.preventDefault();
        handleEquals();
      } else if (key === "Backspace") {
        e.preventDefault();
        backspace();
      } else if (key === "Escape" || key === "Delete") {
        e.preventDefault();
        clearAll();
      } else if (key === "%") {
        e.preventDefault();
        applyPercent();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [applyPercent, backspace, clearAll, handleEquals, handleOperator, inputDecimal, inputDigit]);

  const copyResult = (text: string, id: string) => {
    try {
      void navigator.clipboard?.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className="card omid-calc-shell" dir="rtl">
      <div className="card-head">
        <div>
          <h2>ماشین‌حساب</h2>
        </div>
        <button
          type="button"
          className="btn secondary"
          onClick={() => copyResult(display, "main")}
        >
          {copiedId === "main" ? "✓ کپی شد" : "کپی نتیجه"}
        </button>
      </div>

      <div className="omid-calc-grid">
        <div className="omid-calc-device" role="region" aria-label="ماشین حساب">
          <div className="omid-calc-screen" dir="ltr">
            <div className="omid-calc-expr">{expressionPreview || "\u00A0"}</div>
            <div className="omid-calc-value">{formatCalcNumber(display)}</div>
          </div>

          <div className="omid-calc-keypad" dir="ltr">
            <button type="button" className="omid-calc-btn fn" onClick={clearAll}>C</button>
            <button type="button" className="omid-calc-btn fn" onClick={backspace} aria-label="حذف رقم آخر">⌫</button>
            <button type="button" className="omid-calc-btn fn" onClick={applyPercent}>%</button>
            <button
              type="button"
              className={"omid-calc-btn op " + (operator === "/" ? "active" : "")}
              onClick={() => handleOperator("/")}
            >
              ÷
            </button>

            <button type="button" className="omid-calc-btn num" onClick={() => inputDigit("7")}>۷</button>
            <button type="button" className="omid-calc-btn num" onClick={() => inputDigit("8")}>۸</button>
            <button type="button" className="omid-calc-btn num" onClick={() => inputDigit("9")}>۹</button>
            <button
              type="button"
              className={"omid-calc-btn op " + (operator === "*" ? "active" : "")}
              onClick={() => handleOperator("*")}
            >
              ×
            </button>

            <button type="button" className="omid-calc-btn num" onClick={() => inputDigit("4")}>۴</button>
            <button type="button" className="omid-calc-btn num" onClick={() => inputDigit("5")}>۵</button>
            <button type="button" className="omid-calc-btn num" onClick={() => inputDigit("6")}>۶</button>
            <button
              type="button"
              className={"omid-calc-btn op " + (operator === "-" ? "active" : "")}
              onClick={() => handleOperator("-")}
            >
              −
            </button>

            <button type="button" className="omid-calc-btn num" onClick={() => inputDigit("1")}>۱</button>
            <button type="button" className="omid-calc-btn num" onClick={() => inputDigit("2")}>۲</button>
            <button type="button" className="omid-calc-btn num" onClick={() => inputDigit("3")}>۳</button>
            <button
              type="button"
              className={"omid-calc-btn op " + (operator === "+" ? "active" : "")}
              onClick={() => handleOperator("+")}
            >
              +
            </button>

            <button type="button" className="omid-calc-btn fn" onClick={toggleSign}>±</button>
            <button type="button" className="omid-calc-btn num" onClick={() => inputDigit("0")}>۰</button>
            <button type="button" className="omid-calc-btn num" onClick={inputDecimal}>.</button>
            <button type="button" className="omid-calc-btn eq" onClick={handleEquals}>=</button>
          </div>
        </div>

        <aside className="omid-calc-history">
          <div className="omid-calc-history-head">
            <h4>تاریخچه محاسبات</h4>
            {history.length > 0 && (
              <button type="button" className="subtle-btn" onClick={() => setHistory([])}>
                پاک‌سازی
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="empty" style={{ padding: "28px 12px" }}>
              هنوز محاسبه‌ای ثبت نشده است. می‌توانید با کلیک یا صفحه‌کلید محاسبه کنید.
            </p>
          ) : (
            <div className="omid-calc-history-list">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="omid-calc-history-item"
                  onClick={() => {
                    setDisplay(item.result);
                    setWaitingForOperand(false);
                  }}
                  title="کلیک برای بازگرداندن این عدد در نمایشگر"
                >
                  <span className="expr" dir="ltr">{item.expression}</span>
                  <strong className="res" dir="ltr">{formatCalcNumber(item.result)}</strong>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

/**
 * Official A5 Vertical (Portrait) Printable Service Receipt Modal
 */
export function A5ReceiptPrintModal({
  receipt,
  branding,
  paymentMethodLabels,
  formatMoneyFn,
  displayDateTimeFn,
  onClose,
}: {
  receipt: PrintableReceiptRow;
  branding: CompanyBrandingInfo;
  paymentMethodLabels: Record<string, string>;
  formatMoneyFn: (v: string | number) => string;
  displayDateTimeFn: (v: string | null | undefined) => string;
  onClose: () => void;
}) {
  const handlePrintA5 = () => {
    const styleId = "omid-a5-receipt-page-style";
    let styleTag = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleTag) {
      styleTag = document.createElement("style");
      styleTag.id = styleId;
      document.head.appendChild(styleTag);
    }
    styleTag.textContent = `@page { size: A5 portrait; margin: 8mm; }`;
    document.body.classList.add("omid-printing-a5-receipt");

    const cleanup = () => {
      document.body.classList.remove("omid-printing-a5-receipt");
      const existing = document.getElementById(styleId);
      if (existing) existing.remove();
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const isGuest = Boolean(receipt.is_guest) || (Number(receipt.total) === 0 && Number(receipt.price) > 0);

  return (
    <div
      className="doc-pdf-print-modal-overlay omid-a5-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="چاپ رسید خدمات A5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="doc-pdf-modal-bar no-print" style={{ maxWidth: 640, width: "100%" }}>
        <div>
          <h3>پیش‌نمایش چاپ رسید خدمات (قطع استاندارد A5 عمودی)</h3>
          <small style={{ fontSize: 13.5, color: "#cbd5e1" }}>
            شماره رسید: {receipt.receipt_number} · مشتری: {receipt.customer_name}
          </small>
        </div>
        <div className="doc-pdf-modal-actions">
          <button type="button" className="btn primary" onClick={handlePrintA5}>
            🖨 چاپ رسید (A5)
          </button>
          <button type="button" className="btn close-modal-button" onClick={onClose}>
            بستن ✕
          </button>
        </div>
      </div>

      <div className="omid-a5-receipt-sheet" dir="rtl">
        {/* Letterhead */}
        <header className="omid-a5-header">
          <div className="omid-a5-brand">
            <div className="omid-a5-logo">
              {branding.logo ? (
                <img src={branding.logo} alt={branding.name} />
              ) : (
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 2L2 7h20L12 2z" />
                </svg>
              )}
            </div>
            <div>
              <h2>{branding.name || "سامانه جامع امید"}</h2>
              <span>{branding.subtitle || "مدیریت تسهیلات و خدمات اعتباری"}</span>
            </div>
          </div>
          <div className="omid-a5-meta">
            <div>
              <span>شماره رسید:</span>
              <strong dir="ltr">{receipt.receipt_number}</strong>
            </div>
            <div>
              <span>تاریخ صدور:</span>
              <strong>{displayDateTimeFn(receipt.created_at)}</strong>
            </div>
          </div>
        </header>

        <div className="omid-a5-title-bar">
          <h3>رسید رسمی ارائه خدمات</h3>
          {isGuest && <span className="omid-a5-guest-tag">مهمان (رایگان)</span>}
        </div>

        {/* Customer & Service Details */}
        <div className="omid-a5-info-grid">
          <div className="omid-a5-info-item">
            <small>نام مشتری / متقاضی</small>
            <b>{receipt.customer_name || "—"}</b>
          </div>
          <div className="omid-a5-info-item">
            <small>کد ملی</small>
            <b dir="ltr">{receipt.customer_national_id || "—"}</b>
          </div>
          <div className="omid-a5-info-item">
            <small>شماره تماس</small>
            <b dir="ltr">{receipt.customer_phone || "—"}</b>
          </div>
          <div className="omid-a5-info-item">
            <small>کارشناس ثبت‌کننده</small>
            <b>{receipt.performed_by_name || receipt.created_by_username || "—"}</b>
          </div>
          {receipt.application_number && (
            <div className="omid-a5-info-item">
              <small>شماره پرونده تسهیلات</small>
              <b dir="ltr">
                {toPersianDigits(receipt.application_number)}
                {receipt.party_role_label ? ` (${receipt.party_role_label})` : ""}
              </b>
            </div>
          )}
        </div>

        {/* Service & Financial Table */}
        <table className="omid-a5-table">
          <thead>
            <tr>
              <th>شرح خدمت</th>
              <th style={{ width: "34%" }}>مبلغ (تومان)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>{receipt.service_name}</strong>
                {receipt.service_description_snapshot && (
                  <small className="omid-a5-desc">{receipt.service_description_snapshot}</small>
                )}
              </td>
              <td className="omid-a5-num">{formatMoneyFn(receipt.price)} تومان</td>
            </tr>
          </tbody>
        </table>

        {/* Summary Box */}
        <div className="omid-a5-summary">
          <div className="omid-a5-summary-row">
            <span>نوع رسید:</span>
            <strong>{isGuest ? "مهمان (رایگان)" : "عادی"}</strong>
          </div>
          <div className="omid-a5-summary-row">
            <span>روش پرداخت:</span>
            <strong>
              {isGuest
                ? "مهمان — بدون دریافت وجه"
                : paymentMethodLabels[receipt.payment_method] || receipt.payment_method}
            </strong>
          </div>
          {!isGuest && receipt.payment_method === "pos" && receipt.pos_terminal_number && (
            <div className="omid-a5-summary-row">
              <span>شماره پایانه کارت‌خوان:</span>
              <strong dir="ltr">
                {receipt.pos_terminal_number}
                {receipt.pos_terminal_label ? ` (${receipt.pos_terminal_label})` : ""}
              </strong>
            </div>
          )}
          <div className="omid-a5-summary-row highlight">
            <span>مبلغ نهایی قابل پرداخت:</span>
            <strong>{formatMoneyFn(receipt.total)} تومان</strong>
          </div>
          <div className="omid-a5-summary-row">
            <span>مبلغ دریافتی:</span>
            <strong>{formatMoneyFn(receipt.paid)} تومان</strong>
          </div>
          <div className="omid-a5-summary-row">
            <span>مانده:</span>
            <strong>{formatMoneyFn(receipt.amount_due)} تومان</strong>
          </div>
        </div>

        {receipt.note && (
          <div className="omid-a5-note">
            <strong>توضیحات:</strong> {receipt.note}
          </div>
        )}

        {/* Signature & Stamp Boxes */}
        <footer className="omid-a5-signatures">
          <div className="omid-a5-sign-box">
            <strong>مهر و امضای صندوق / کارشناس</strong>
            <span>{receipt.performed_by_name || receipt.created_by_username || ""}</span>
          </div>
          <div className="omid-a5-sign-box">
            <strong>امضای مشتری / تحویل‌گیرنده</strong>
            <span>{receipt.customer_name || ""}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

/**
 * POS Terminal Numbers Management in Settings
 */
export function PosTerminalManagementSettings({
  apiRequest,
}: {
  apiRequest: (path: string, init?: RequestInit) => Promise<any>;
}) {
  const [terminals, setTerminals] = useState<PosTerminalItem[]>([]);
  const [staffUsers, setStaffUsers] = useState<StaffSummaryOption[]>([]);
  const [employeeLinks, setEmployeeLinks] = useState<EmployeeLinksMap>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [terminalNumber, setTerminalNumber] = useState("");
  const [title, setTitle] = useState("");
  const [bankName, setBankName] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [posRes, staffRes, linksRes] = await Promise.all([
        apiRequest("/api/v1/pos-terminals/"),
        apiRequest("/api/v1/users/staff/").catch(() => ({ results: [] })),
        apiRequest("/api/v1/employee-links/").catch(() => ({ links: {} })),
      ]);
      const rows = Array.isArray(posRes) ? posRes : posRes?.results;
      setTerminals(Array.isArray(rows) ? rows : []);
      const staffRows = Array.isArray(staffRes) ? staffRes : staffRes?.results;
      setStaffUsers(Array.isArray(staffRows) ? staffRows : []);
      setEmployeeLinks(linksRes && typeof linksRes.links === "object" ? linksRes.links : {});
    } catch (err) {
      setError((err as Error).message || "دریافت فهرست پایانه‌های کارت‌خوان ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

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
  }, [loadData, apiRequest]);

  const getLinkedEmployees = useCallback(
    (termId: string) =>
      staffUsers.filter((u) => String(employeeLinks[String(u.id)]?.pos_terminal_id || "") === String(termId)),
    [staffUsers, employeeLinks]
  );

  const saveTerminalEmployees = async (termId: string, nextEmployeeIds: string[], feedbackMsg: string) => {
    setError("");
    setSuccess("");
    setLinkingId(termId);
    try {
      const csrf = await apiRequest("/api/v1/auth/csrf/");
      const res = await apiRequest("/api/v1/employee-links/", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": String(csrf.csrfToken || ""),
        },
        body: JSON.stringify({
          pos_terminal_id: termId,
          employee_ids: nextEmployeeIds,
        }),
      });
      if (res && typeof res.links === "object") {
        setEmployeeLinks(res.links);
      }
      dispatchEmployeeLinksChanged();
      setSuccess(feedbackMsg);
    } catch (err) {
      setError((err as Error).message || "ذخیره لینک کارمند به کارت‌خوان ناموفق بود.");
    } finally {
      setLinkingId(null);
    }
  };

  const handleAddTerminal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    const cleanedNum = normalizeToEnglishDigits(terminalNumber).trim();
    if (!cleanedNum) {
      setError("شماره پایانه کارت‌خوان الزامی است.");
      return;
    }
    setSaving(true);
    try {
      const csrf = await apiRequest("/api/v1/auth/csrf/");
      const created = (await apiRequest("/api/v1/pos-terminals/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": String(csrf.csrfToken || ""),
        },
        body: JSON.stringify({
          terminal_number: cleanedNum,
          title: title.trim(),
          bank_name: bankName.trim(),
          active: true,
        }),
      })) as PosTerminalItem;
      setTerminals((prev) => [created, ...prev]);
      setTerminalNumber("");
      setTitle("");
      setBankName("");
      setSuccess(`پایانه کارت‌خوان شماره «${created.terminal_number}» با موفقیت ثبت شد.`);
    } catch (err) {
      setError((err as Error).message || "ثبت پایانه کارت‌خوان ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (term: PosTerminalItem) => {
    setError("");
    setSuccess("");
    try {
      const csrf = await apiRequest("/api/v1/auth/csrf/");
      const updated = (await apiRequest(`/api/v1/pos-terminals/${term.id}/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": String(csrf.csrfToken || ""),
        },
        body: JSON.stringify({ active: !term.active }),
      })) as PosTerminalItem;
      setTerminals((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSuccess(updated.active ? "پایانه کارت‌خوان فعال شد." : "پایانه کارت‌خوان غیرفعال شد.");
    } catch (err) {
      setError((err as Error).message || "تغییر وضعیت پایانه ناموفق بود.");
    }
  };

  const deleteTerminal = async (term: PosTerminalItem) => {
    setError("");
    setSuccess("");
    try {
      const csrf = await apiRequest("/api/v1/auth/csrf/");
      await apiRequest(`/api/v1/pos-terminals/${term.id}/`, {
        method: "DELETE",
        headers: {
          "X-CSRFToken": String(csrf.csrfToken || ""),
        },
      });
      setTerminals((prev) => prev.filter((t) => t.id !== term.id));
      setEmployeeLinks((prev) => {
        const next: EmployeeLinksMap = {};
        for (const [uid, entry] of Object.entries(prev)) {
          if (entry.pos_terminal_id === term.id) {
            if (entry.service_id) next[uid] = { pos_terminal_id: "", service_id: entry.service_id };
          } else {
            next[uid] = entry;
          }
        }
        return next;
      });
      dispatchEmployeeLinksChanged();
      setSuccess(`پایانه شماره «${term.terminal_number}» حذف شد.`);
    } catch (err) {
      setError((err as Error).message || "حذف پایانه کارت‌خوان ناموفق بود.");
    }
  };

  const staffDisplayName = (u: StaffSummaryOption) =>
    `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.username;

  return (
    <section className="settings-panel" role="tabpanel">
      <div className="section-head" style={{ marginBottom: 14 }}>
        <div>
          <h3>مدیریت شماره پایانه‌های کارت‌خوان (POS) و اتصال به کارمندان</h3>
          <p className="muted">
            شماره پایانه‌های کارت‌خوان دفتر را ثبت کنید و هر پایانه را به کارمندان مورد نظر لینک دهید تا هنگام ورود کارمند، در فرم «ثبت رسید» به‌صورت پیش‌فرض انتخاب باشد.
          </p>
        </div>
      </div>

      <form
        noValidate
        onSubmit={handleAddTerminal}
        style={{
          padding: 16,
          border: "1px solid var(--ta-stroke, #e2e8f0)",
          borderRadius: 12,
          marginBottom: 18,
          background: "var(--ta-card-subtle, #f8fafc)",
        }}
      >
        <div className="form-grid">
          <div className="form-row">
            <label htmlFor="pos-terminal-number">شماره پایانه کارت‌خوان *</label>
            <input
              id="pos-terminal-number"
              className="field"
              type="text"
              inputMode="numeric"
              dir="ltr"
              placeholder="مثال: ۸۱۲۴۰۹۱۵"
              value={toPersianDigits(terminalNumber)}
              onChange={(e) => setTerminalNumber(normalizeToEnglishDigits(e.target.value))}
            />
          </div>
          <div className="form-row">
            <label htmlFor="pos-terminal-title">عنوان / محل استقرار (اختیاری)</label>
            <input
              id="pos-terminal-title"
              className="field"
              placeholder="مثال: کارت‌خوان پذیرش ۱"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="form-row">
            <label htmlFor="pos-terminal-bank">بانک متصل (اختیاری)</label>
            <input
              id="pos-terminal-bank"
              className="field"
              placeholder="مثال: بانک ملی ایران"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
          </div>
        </div>
        <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? "در حال ثبت…" : "＋ افزودن پایانه کارت‌خوان"}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="notice">{error}</p>}
      {success && <p role="status" className="note">{success}</p>}

      {loading ? (
        <p className="empty">در حال دریافت فهرست پایانه‌ها…</p>
      ) : terminals.length === 0 ? (
        <p className="empty">هیچ شماره پایانه کارت‌خوانی ثبت نشده است.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>شماره پایانه</th>
                <th>عنوان / محل</th>
                <th>بانک متصل</th>
                <th>کارمندان متصل (پیش‌فرض ثبت رسید)</th>
                <th>وضعیت</th>
                <th>اقدام</th>
              </tr>
            </thead>
            <tbody>
              {terminals.map((term) => {
                const linked = getLinkedEmployees(term.id);
                const linkedIdSet = new Set(linked.map((u) => String(u.id)));
                const availableToLink = staffUsers.filter(
                  (u) => u.is_active !== false && !linkedIdSet.has(String(u.id))
                );
                return (
                  <tr key={term.id}>
                    <td><b className="case-id" dir="ltr">{term.terminal_number}</b></td>
                    <td>{term.title || "—"}</td>
                    <td>{term.bank_name || "—"}</td>
                    <td>
                      <div className="omid-link-cell">
                        <div className="omid-link-chips">
                          {linked.length === 0 ? (
                            <span className="omid-link-empty">لینک نشده</span>
                          ) : (
                            linked.map((emp) => (
                              <span key={emp.id} className="omid-link-chip">
                                <span>{staffDisplayName(emp)}</span>
                                <button
                                  type="button"
                                  className="omid-link-chip-remove"
                                  disabled={linkingId === term.id}
                                  title="حذف لینک این کارمند"
                                  onClick={() => {
                                    const nextIds = linked
                                      .filter((item) => item.id !== emp.id)
                                      .map((item) => String(item.id));
                                    void saveTerminalEmployees(
                                      term.id,
                                      nextIds,
                                      `لینک کارمند «${staffDisplayName(emp)}» از پایانه ${term.terminal_number} برداشته شد.`
                                    );
                                  }}
                                >
                                  ×
                                </button>
                              </span>
                            ))
                          )}
                        </div>
                        {availableToLink.length > 0 && (
                          <select
                            className="omid-link-add-select"
                            aria-label={`لینک کارمند به پایانه ${term.terminal_number}`}
                            value=""
                            disabled={linkingId === term.id}
                            onChange={(e) => {
                              const pickedId = e.target.value;
                              if (!pickedId) return;
                              const empObj = staffUsers.find((u) => String(u.id) === pickedId);
                              const nextIds = [...linked.map((item) => String(item.id)), pickedId];
                              void saveTerminalEmployees(
                                term.id,
                                nextIds,
                                `کارمند «${empObj ? staffDisplayName(empObj) : pickedId}» به پایانه ${term.terminal_number} لینک شد.`
                              );
                            }}
                          >
                            <option value="">＋ اتصال کارمند به این کارت‌خوان…</option>
                            {availableToLink.map((emp) => (
                              <option key={emp.id} value={String(emp.id)}>
                                {staffDisplayName(emp)} ({emp.role_label || emp.username})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          color: term.active ? "#065f46" : "#64748b",
                          background: term.active ? "#d1fae5" : "#f1f5f9",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {term.active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn secondary btn-sm"
                          onClick={() => void toggleActive(term)}
                        >
                          {term.active ? "غیرفعال‌سازی" : "فعال‌سازی"}
                        </button>
                        <button
                          type="button"
                          className="btn-danger-outline btn-sm"
                          onClick={() => void deleteTerminal(term)}
                        >
                          حذف
                        </button>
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
