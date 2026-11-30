import { useCallback, useState, type CSSProperties } from "react";

export type SortDirection = "asc" | "desc";

export type SortState<K extends string = string> = {
  key: K;
  direction: SortDirection;
} | null;

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Convert Persian/Arabic-Indic digits to ASCII digits and normalize Persian Yeh/Kaf for reliable sorting. */
export function toSortAsciiDigits(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/‌/g, " ")
    .trim();
}

const persianCollator = new Intl.Collator("fa-IR", {
  numeric: true,
  sensitivity: "base",
});

/** Compare two Persian/Latin text values alphabetically (الف تا ی). */
export function comparePersianText(a: unknown, b: unknown): number {
  const sa = toSortAsciiDigits(a);
  const sb = toSortAsciiDigits(b);
  const aEmpty = !sa || sa === "—";
  const bEmpty = !sb || sb === "—";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;
  return persianCollator.compare(sa, sb);
}

/** Extract a numeric value from a number or formatted numeric string (supports Persian digits, commas, currency suffixes). */
export function parseSortableNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : Number.NEGATIVE_INFINITY;
  if (value === null || value === undefined) return Number.NEGATIVE_INFINITY;
  const ascii = toSortAsciiDigits(value)
    .replace(/[,٬،\s]/g, "")
    .replace(/[^\d.+-]/g, "");
  if (!ascii) return Number.NEGATIVE_INFINITY;
  const parsed = Number(ascii);
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

/** Compare two numeric values ascending (smaller first). */
export function compareNumeric(a: unknown, b: unknown): number {
  const na = parseSortableNumber(a);
  const nb = parseSortableNumber(b);
  if (na === nb) return 0;
  return na < nb ? -1 : 1;
}

/**
 * Compare identifiers / case numbers / national IDs / phone numbers naturally
 * (pure numeric values compare numerically, alphanumeric codes like OMD-1001 compare naturally via numeric collator).
 */
export function compareCodeOrNumber(a: unknown, b: unknown): number {
  const sa = toSortAsciiDigits(a);
  const sb = toSortAsciiDigits(b);
  const aEmpty = !sa || sa === "—";
  const bEmpty = !sb || sb === "—";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return -1;
  if (bEmpty) return 1;

  const digitsA = sa.replace(/[-_\s]/g, "");
  const digitsB = sb.replace(/[-_\s]/g, "");
  if (/^\d+$/.test(digitsA) && /^\d+$/.test(digitsB)) {
    if (digitsA.length !== digitsB.length) return digitsA.length - digitsB.length;
    return digitsA.localeCompare(digitsB, "en");
  }
  return persianCollator.compare(sa, sb);
}

/** Parse ISO date, Date object, timestamp, or YYYY/MM/DD string into a comparable timestamp or sortable integer. */
export function parseSortableDate(value: unknown): number {
  if (value === null || value === undefined || value === "") return Number.NEGATIVE_INFINITY;
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : Number.NEGATIVE_INFINITY;
  }
  if (typeof value === "number") return Number.isFinite(value) ? value : Number.NEGATIVE_INFINITY;

  const s = toSortAsciiDigits(value);
  if (!s || s === "—") return Number.NEGATIVE_INFINITY;

  // Handle Jalali YYYY/MM/DD or YYYY-MM-DD (year 1300..1599) cleanly
  const jalaliMatch = s.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:[\sT]+(\d{1,2}):(\d{2}))?/);
  if (jalaliMatch) {
    const year = Number(jalaliMatch[1]);
    if (year >= 1200 && year <= 1600) {
      const m = Number(jalaliMatch[2]);
      const d = Number(jalaliMatch[3]);
      const hh = Number(jalaliMatch[4] || 0);
      const mm = Number(jalaliMatch[5] || 0);
      return (((year * 100 + m) * 100 + d) * 100 + hh) * 100 + mm;
    }
  }

  const ms = Date.parse(s);
  return Number.isFinite(ms) ? ms : Number.NEGATIVE_INFINITY;
}

/** Compare two dates ascending (older first, newer last). */
export function compareDate(a: unknown, b: unknown): number {
  const ta = parseSortableDate(a);
  const tb = parseSortableDate(b);
  if (ta === tb) return 0;
  return ta < tb ? -1 : 1;
}

/** Compare booleans ascending (false before true). */
export function compareBool(a: unknown, b: unknown): number {
  return (a ? 1 : 0) - (b ? 1 : 0);
}

/**
 * 3-state table column sorting hook:
 * - Click 1: `initialDirection` (asc for alphabetical text, desc for numeric/date/risk)
 * - Click 2: opposite direction
 * - Click 3: `null` (reverts to table's default sort order)
 */
export function useTableSort<K extends string>(initialState: SortState<K> = null) {
  const [sortState, setSortState] = useState<SortState<K>>(initialState);

  const toggleSort = useCallback((key: K, initialDirection: SortDirection) => {
    setSortState((prev) => {
      if (!prev || prev.key !== key) {
        return { key, direction: initialDirection };
      }
      if (prev.direction === initialDirection) {
        return { key, direction: initialDirection === "asc" ? "desc" : "asc" };
      }
      return null;
    });
  }, []);

  const resetSort = useCallback(() => {
    setSortState(null);
  }, []);

  return { sortState, setSortState, toggleSort, resetSort };
}

/**
 * Apply active column sort or fallback to the table's default comparator.
 * All column comparators should return ascending order (<0 if a < b).
 */
export function applyTableSort<T, K extends string>(
  rows: readonly T[],
  sortState: SortState<K>,
  comparators: Record<K, (a: T, b: T) => number>,
  defaultComparator?: (a: T, b: T) => number
): T[] {
  const copy = [...rows];
  if (!sortState) {
    if (defaultComparator) {
      copy.sort(defaultComparator);
    }
    return copy;
  }

  const colCmp = comparators[sortState.key];
  if (!colCmp) {
    if (defaultComparator) copy.sort(defaultComparator);
    return copy;
  }

  const mult = sortState.direction === "asc" ? 1 : -1;
  copy.sort((a, b) => {
    const primary = colCmp(a, b) * mult;
    if (primary !== 0) return primary;
    return defaultComparator ? defaultComparator(a, b) : 0;
  });
  return copy;
}

export interface SortableThProps<K extends string> {
  label: string;
  sortKey: K;
  initialDirection: SortDirection;
  sortState: SortState<K>;
  onToggle: (key: K, initialDirection: SortDirection) => void;
  /** Optional: highlight subtly as default descending/ascending sort when sortState is null. */
  defaultDirectionIndicator?: SortDirection;
  className?: string;
  style?: CSSProperties;
}

export function SortableTh<K extends string>({
  label,
  sortKey,
  initialDirection,
  sortState,
  onToggle,
  defaultDirectionIndicator,
  className,
  style,
}: SortableThProps<K>) {
  const isActive = sortState?.key === sortKey;
  const activeDir: SortDirection | null = isActive ? sortState!.direction : null;
  const isDefaultHint = !sortState && Boolean(defaultDirectionIndicator);
  const visualDir: SortDirection | null = activeDir || (isDefaultHint ? defaultDirectionIndicator! : null);

  const ariaSort: "ascending" | "descending" | "none" =
    activeDir === "asc" ? "ascending" : activeDir === "desc" ? "descending" : "none";

  let titleText: string;
  if (!isActive) {
    titleText =
      initialDirection === "asc"
        ? `مرتب‌سازی بر اساس ${label} (الف تا ی)`
        : `مرتب‌سازی بر اساس ${label} (زیاد به کم / جدیدترین)`;
  } else if (activeDir === initialDirection) {
    titleText =
      initialDirection === "asc"
        ? `مرتب‌سازی بر اساس ${label} (ی تا الف)`
        : `مرتب‌سازی بر اساس ${label} (کم به زیاد / قدیمی‌ترین)`;
  } else {
    titleText = `بازگشت به چینش پیش‌فرض جدول`;
  }

  return (
    <th
      className={`omid-sort-th${isActive ? " is-sorted" : ""}${isDefaultHint ? " is-default-sorted" : ""}${
        className ? ` ${className}` : ""
      }`}
      style={style}
      aria-sort={ariaSort}
    >
      <button
        type="button"
        className={`omid-sort-th-btn${isActive ? " active" : ""}${isDefaultHint ? " default-active" : ""}`}
        onClick={() => onToggle(sortKey, initialDirection)}
        title={titleText}
      >
        <span className="omid-sort-th-label">{label}</span>
        <span className="omid-sort-icon" aria-hidden="true">
          <svg width="12" height="14" viewBox="0 0 12 14" fill="none">
            <path
              d="M6 1.5L9.5 5.5H2.5L6 1.5Z"
              className={`omid-sort-arrow-up${visualDir === "asc" ? " on" : ""}`}
            />
            <path
              d="M6 12.5L2.5 8.5H9.5L6 12.5Z"
              className={`omid-sort-arrow-down${visualDir === "desc" ? " on" : ""}`}
            />
          </svg>
        </span>
      </button>
    </th>
  );
}
