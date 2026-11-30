import React, { useEffect, useMemo, useRef, useState } from "react";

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

  useEffect(() => {
    if (!open || !isTyping) {
      setInputText(resolvedLabel);
    }
  }, [resolvedLabel, open, isTyping]);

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

export function stripNumericCommas(value: unknown): string {
  return normalizeToEnglishDigits(value).replace(/[^\d]/g, "");
}

export function normalizeDecimalInput(value: unknown): string {
  const normalized = normalizeToEnglishDigits(value)
    .replace(/[٫،/]/g, ".")
    .replace(/[^\d.]/g, "");
  const dotIdx = normalized.indexOf(".");
  if (dotIdx === -1) return normalized;
  return normalized.slice(0, dotIdx + 1) + normalized.slice(dotIdx + 1).replace(/\./g, "");
}

export function formatPersianDecimalInput(value: unknown): string {
  return toPersianDigits(String(value ?? ""));
}

export function formatNumericInputWithCommas(value: unknown): string {
  const digits = stripNumericCommas(value);
  if (!digits) return "";
  const cleaned = digits.replace(/^0+(?=\d)/, "");
  return toPersianDigits(cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
}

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
 * Official A5 Vertical (Portrait) Printable Financial Receipt Modal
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
      aria-label="چاپ رسید مالی A5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="doc-pdf-modal-bar no-print" style={{ maxWidth: 640, width: "100%" }}>
        <div>
          <h3>پیش‌نمایش چاپ رسید مالی (قطع استاندارد A5 عمودی)</h3>
          <small style={{ fontSize: 13.5, color: "#cbd5e1" }}>
            شماره رسید: {receipt.receipt_number} · طرف حساب: {receipt.customer_name}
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
              <h2>{branding.name || "سامانه کارشناسی هوشمند"}</h2>
              <span>{branding.subtitle || "واحد ارزیابی و امور مالی"}</span>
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
          <h3>رسید رسمی امور مالی</h3>
          {isGuest && <span className="omid-a5-guest-tag">معاف / رایگان</span>}
        </div>

        <div className="omid-a5-info-grid">
          <div className="omid-a5-info-item">
            <small>نام طرف حساب / متقاضی</small>
            <b>{receipt.customer_name || "—"}</b>
          </div>
          <div className="omid-a5-info-item">
            <small>کد ملی / شناسه</small>
            <b dir="ltr">{receipt.customer_national_id || "—"}</b>
          </div>
          <div className="omid-a5-info-item">
            <small>شماره تماس</small>
            <b dir="ltr">{receipt.customer_phone || "—"}</b>
          </div>
          <div className="omid-a5-info-item">
            <small>ثبت‌کننده</small>
            <b>{receipt.created_by_username || "—"}</b>
          </div>
        </div>

        <table className="omid-a5-table">
          <thead>
            <tr>
              <th>شرح تراکنش / ردیف مالی</th>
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

        <div className="omid-a5-summary">
          <div className="omid-a5-summary-row">
            <span>روش پرداخت:</span>
            <strong>
              {isGuest
                ? "معاف — بدون دریافت وجه"
                : paymentMethodLabels[receipt.payment_method] || receipt.payment_method}
            </strong>
          </div>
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

        <footer className="omid-a5-signatures">
          <div className="omid-a5-sign-box">
            <strong>مهر و امضای واحد مالی</strong>
            <span>{receipt.created_by_username || ""}</span>
          </div>
          <div className="omid-a5-sign-box">
            <strong>امضای پرداخت‌کننده / تحویل‌گیرنده</strong>
            <span>{receipt.customer_name || ""}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
