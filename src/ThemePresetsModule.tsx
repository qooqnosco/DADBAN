import React, { useState, useEffect } from "react";

export interface ThemeTokens {
  primary: string;
  primaryHover: string;
  primarySoft: string;
  primaryBorder: string;
  canvasBg: string;
  cardBg: string;
  cardSubtle: string;
  stroke: string;
  tableHead: string;
  headingText: string;
  bodyText: string;
  mutedText: string;
  sidebarBg: string;
  sidebarBorder: string;
  sidebarText: string;
  sidebarMuted: string;
  sidebarHoverBg: string;
  sidebarActiveBg: string;
  sidebarActiveText: string;
  sidebarCardBg: string;
  topbarBg: string;
  formInputBg: string;
  chart1: string;
  chart2: string;
  chart3: string;
  shadowDefault: string;
  shadowCard: string;
  shadowFloating: string;
  darkSidebar: boolean;
}

export interface ThemePreset {
  id: string;
  order: number;
  nameEn: string;
  nameFa: string;
  tagline: string;
  psychology: string;
  category: "light" | "tinted" | "dark";
  categoryLabel: string;
  isDark: boolean;
  companionThemeId?: string;
  tokens: ThemeTokens;
}

export interface CustomOrgThemeConfig {
  nameFa: string;
  nameEn: string;
  primary: string;
  canvasBg: string;
  cardBg: string;
  sidebarBg: string;
  isDark: boolean;
  darkSidebar: boolean;
}

export const THEME_STORAGE_KEY = "omid_tailadmin_theme_preset";
export const CUSTOM_THEME_STORAGE_KEY = "omid_tailadmin_custom_theme";

export const DEFAULT_CUSTOM_ORG_THEME: CustomOrgThemeConfig = {
  nameFa: "پوسته اختصاصی سازمان",
  nameEn: "Organization Signature",
  primary: "#1D4ED8",
  canvasBg: "#F3F6FC",
  cardBg: "#FFFFFF",
  sidebarBg: "#0F2547",
  isDark: false,
  darkSidebar: true,
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return `rgba(37, 99, 235, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function buildCustomThemePreset(custom: CustomOrgThemeConfig): ThemePreset {
  const isDark = Boolean(custom.isDark);
  const darkSidebar = isDark || Boolean(custom.darkSidebar);
  const primary = custom.primary || "#1D4ED8";
  const canvasBg = custom.canvasBg || (isDark ? "#0D1321" : "#F3F6FC");
  const cardBg = custom.cardBg || (isDark ? "#162033" : "#FFFFFF");
  const sidebarBg = custom.sidebarBg || (darkSidebar ? "#0F2547" : "#FFFFFF");

  return {
    id: "custom-org",
    order: 10,
    nameEn: custom.nameEn || "Organization Signature",
    nameFa: custom.nameFa || "پوسته اختصاصی سازمان",
    tagline: "هویت بصری سفارشی سازمان؛ منطبق با رنگ سازمانی و برندینگ اختصاصی",
    psychology: "انعطاف‌پذیری کامل برای تطبیق داشبورد با رنگ‌بندی سازمانی شرکت",
    category: isDark ? "dark" : "tinted",
    categoryLabel: "سفارشی سازمان",
    isDark,
    tokens: {
      primary,
      primaryHover: primary,
      primarySoft: hexToRgba(primary, isDark ? 0.2 : 0.12),
      primaryBorder: hexToRgba(primary, 0.32),
      canvasBg,
      cardBg,
      cardSubtle: isDark ? hexToRgba("#FFFFFF", 0.04) : hexToRgba(primary, 0.04),
      stroke: isDark ? "#2D3B55" : "#DCE3F0",
      tableHead: isDark ? "#11192A" : hexToRgba(primary, 0.05),
      headingText: isDark ? "#F8FAFC" : "#0F172A",
      bodyText: isDark ? "#CBD5E1" : "#475569",
      mutedText: isDark ? "#94A3B8" : "#64748B",
      sidebarBg,
      sidebarBorder: darkSidebar ? "rgba(255, 255, 255, 0.1)" : "#DCE3F0",
      sidebarText: darkSidebar ? "#F1F5F9" : "#1E293B",
      sidebarMuted: darkSidebar ? "#94A3B8" : "#64748B",
      sidebarHoverBg: darkSidebar ? "rgba(255, 255, 255, 0.08)" : hexToRgba(primary, 0.06),
      sidebarActiveBg: darkSidebar ? primary : hexToRgba(primary, 0.12),
      sidebarActiveText: darkSidebar ? "#FFFFFF" : primary,
      sidebarCardBg: darkSidebar ? "rgba(255, 255, 255, 0.06)" : "#F8FAFC",
      topbarBg: isDark ? hexToRgba(cardBg, 0.92) : hexToRgba(cardBg, 0.94),
      formInputBg: isDark ? "#0F172A" : "#FFFFFF",
      chart1: primary,
      chart2: "#10B981",
      chart3: "#F59E0B",
      shadowDefault: isDark
        ? "0 2px 8px rgba(0, 0, 0, 0.35)"
        : `0 2px 8px ${hexToRgba(primary, 0.06)}`,
      shadowCard: isDark
        ? "0 8px 24px rgba(0, 0, 0, 0.4)"
        : `0 8px 24px -4px ${hexToRgba(primary, 0.09)}`,
      shadowFloating: isDark
        ? "0 16px 38px rgba(0, 0, 0, 0.5)"
        : `0 16px 36px -6px ${hexToRgba(primary, 0.14)}`,
      darkSidebar,
    },
  };
}

export const BUILTIN_THEME_PRESETS: ThemePreset[] = [
  {
    id: "azure-professional",
    order: 1,
    nameEn: "Azure Professional",
    nameFa: "آبی سازمانی",
    tagline: "اعتماد، ثبات و حرفه‌ای‌بودن",
    psychology: "مناسب محیط‌های بانکی، اعتباری و مالی رسمی با خوانایی بسیار بالا و کنتراست استاندارد.",
    category: "light",
    categoryLabel: "روشن کلاسیک",
    isDark: false,
    companionThemeId: "midnight-executive",
    tokens: {
      primary: "#2563EB",
      primaryHover: "#1D4ED8",
      primarySoft: "#EFF6FF",
      primaryBorder: "#BFDBFE",
      canvasBg: "#F1F5FB",
      cardBg: "#FFFFFF",
      cardSubtle: "#F8FAFC",
      stroke: "#E2E8F0",
      tableHead: "#F8FAFC",
      headingText: "#0F172A",
      bodyText: "#475569",
      mutedText: "#64748B",
      sidebarBg: "#FFFFFF",
      sidebarBorder: "#E2E8F0",
      sidebarText: "#1E293B",
      sidebarMuted: "#64748B",
      sidebarHoverBg: "#F1F5F9",
      sidebarActiveBg: "#EFF6FF",
      sidebarActiveText: "#2563EB",
      sidebarCardBg: "#F8FAFC",
      topbarBg: "rgba(255, 255, 255, 0.93)",
      formInputBg: "#FFFFFF",
      chart1: "#2563EB",
      chart2: "#0EA5E9",
      chart3: "#10B981",
      shadowDefault: "0px 1px 3px rgba(15, 23, 42, 0.06), 0px 1px 2px rgba(15, 23, 42, 0.04)",
      shadowCard: "0px 6px 20px -3px rgba(37, 99, 235, 0.08), 0px 2px 6px -1px rgba(15, 23, 42, 0.04)",
      shadowFloating: "0px 14px 34px -4px rgba(15, 23, 42, 0.08), 0px 4px 12px -2px rgba(37, 99, 235, 0.05)",
      darkSidebar: false,
    },
  },
  {
    id: "midnight-executive",
    order: 2,
    nameEn: "Midnight Executive",
    nameFa: "سرمه‌ای عمیق مدیریتی",
    tagline: "اقتدار، تمرکز و مدیریت کلان",
    psychology: "طراحی سرمه‌ای عمیق ویژه مدیران؛ کاهش خستگی چشم در تحلیل‌های طولانی و القای حس اقتدار.",
    category: "dark",
    categoryLabel: "تیره مدیریتی",
    isDark: true,
    companionThemeId: "azure-professional",
    tokens: {
      primary: "#3B82F6",
      primaryHover: "#2563EB",
      primarySoft: "rgba(59, 130, 246, 0.18)",
      primaryBorder: "rgba(59, 130, 246, 0.38)",
      canvasBg: "#0B1120",
      cardBg: "#131D33",
      cardSubtle: "#0F172A",
      stroke: "#23324E",
      tableHead: "#0F172A",
      headingText: "#F8FAFC",
      bodyText: "#CBD5E1",
      mutedText: "#94A3B8",
      sidebarBg: "#0F172A",
      sidebarBorder: "#1E293B",
      sidebarText: "#E2E8F0",
      sidebarMuted: "#94A3B8",
      sidebarHoverBg: "rgba(59, 130, 246, 0.1)",
      sidebarActiveBg: "#2563EB",
      sidebarActiveText: "#FFFFFF",
      sidebarCardBg: "#16223B",
      topbarBg: "rgba(19, 29, 51, 0.92)",
      formInputBg: "#0B1120",
      chart1: "#3B82F6",
      chart2: "#38BDF8",
      chart3: "#34D399",
      shadowDefault: "0px 2px 6px rgba(0, 0, 0, 0.35)",
      shadowCard: "0px 8px 24px -2px rgba(0, 0, 0, 0.45)",
      shadowFloating: "0px 18px 40px -4px rgba(0, 0, 0, 0.55)",
      darkSidebar: true,
    },
  },
  {
    id: "ocean-breeze",
    order: 3,
    nameEn: "Ocean Breeze",
    nameFa: "نسیم اقیانوسی",
    tagline: "فیروزه‌ای و آبی دریایی؛ آرامش، تعادل و شفافیت",
    psychology: "ترکیب سایدبار آبی اعماق اقیانوس با پس‌زمینه فیروزه‌ای ملایم؛ ایجاد حس طراوت، شفافیت و تمرکز آرام.",
    category: "tinted",
    categoryLabel: "روشن رنگی · سایدبار دریایی",
    isDark: false,
    tokens: {
      primary: "#0891B2",
      primaryHover: "#0E7490",
      primarySoft: "#CFFAFE",
      primaryBorder: "#67E8F9",
      canvasBg: "#ECFEFF",
      cardBg: "#FFFFFF",
      cardSubtle: "#F0FDFA",
      stroke: "#BAE6FD",
      tableHead: "#E0F2FE",
      headingText: "#083344",
      bodyText: "#155E75",
      mutedText: "#0E7490",
      sidebarBg: "#083344",
      sidebarBorder: "#164E63",
      sidebarText: "#ECFEFF",
      sidebarMuted: "#67E8F9",
      sidebarHoverBg: "rgba(6, 182, 212, 0.18)",
      sidebarActiveBg: "#06B6D4",
      sidebarActiveText: "#FFFFFF",
      sidebarCardBg: "rgba(255, 255, 255, 0.07)",
      topbarBg: "rgba(255, 255, 255, 0.92)",
      formInputBg: "#FFFFFF",
      chart1: "#0891B2",
      chart2: "#0284C7",
      chart3: "#14B8A6",
      shadowDefault: "0px 2px 5px rgba(8, 145, 178, 0.08)",
      shadowCard: "0px 8px 22px -3px rgba(8, 145, 178, 0.12)",
      shadowFloating: "0px 16px 36px -4px rgba(8, 51, 68, 0.18)",
      darkSidebar: true,
    },
  },
  {
    id: "emerald-forest",
    order: 4,
    nameEn: "Emerald Forest",
    nameFa: "جنگل زمردی",
    tagline: "سبز زمردی؛ رشد، پایداری و اطمینان مالی",
    psychology: "رنگ سبز زمردی نماد پویایی اقتصادی، توازن حساب‌ها، سودآوری و اطمینان خاطر در تصمیم‌گیری اعتباری است.",
    category: "tinted",
    categoryLabel: "روشن رنگی · سایدبار زمردی",
    isDark: false,
    tokens: {
      primary: "#059669",
      primaryHover: "#047857",
      primarySoft: "#D1FAE5",
      primaryBorder: "#6EE7B7",
      canvasBg: "#ECFDF5",
      cardBg: "#FFFFFF",
      cardSubtle: "#F0FDF4",
      stroke: "#A7F3D0",
      tableHead: "#D1FAE5",
      headingText: "#064E3B",
      bodyText: "#065F46",
      mutedText: "#047857",
      sidebarBg: "#064E3B",
      sidebarBorder: "#065F46",
      sidebarText: "#ECFDF5",
      sidebarMuted: "#6EE7B7",
      sidebarHoverBg: "rgba(16, 185, 129, 0.18)",
      sidebarActiveBg: "#10B981",
      sidebarActiveText: "#FFFFFF",
      sidebarCardBg: "rgba(255, 255, 255, 0.07)",
      topbarBg: "rgba(255, 255, 255, 0.92)",
      formInputBg: "#FFFFFF",
      chart1: "#059669",
      chart2: "#10B981",
      chart3: "#0D9488",
      shadowDefault: "0px 2px 5px rgba(5, 150, 105, 0.08)",
      shadowCard: "0px 8px 22px -3px rgba(5, 150, 105, 0.12)",
      shadowFloating: "0px 16px 36px -4px rgba(6, 78, 59, 0.18)",
      darkSidebar: true,
    },
  },
  {
    id: "lavender-studio",
    order: 5,
    nameEn: "Lavender Studio",
    nameFa: "استودیو اسطوخودوس",
    tagline: "بنفش ملایم؛ خلاقیت، نوآوری و ظرافت",
    psychology: "ترکیب بنفش سلطنتی و یاسی ملایم؛ القاگر فضای فین‌تک مدرن، هوشمندی و ظرافت طراحی.",
    category: "tinted",
    categoryLabel: "روشن رنگی · سایدبار بنفش",
    isDark: false,
    tokens: {
      primary: "#7C3AED",
      primaryHover: "#6D28D9",
      primarySoft: "#EDE9FE",
      primaryBorder: "#C4B5FD",
      canvasBg: "#F5F3FF",
      cardBg: "#FFFFFF",
      cardSubtle: "#FAF5FF",
      stroke: "#DDD6FE",
      tableHead: "#EDE9FE",
      headingText: "#2E1065",
      bodyText: "#4C1D95",
      mutedText: "#6D28D9",
      sidebarBg: "#2E1065",
      sidebarBorder: "#4C1D95",
      sidebarText: "#F5F3FF",
      sidebarMuted: "#C4B5FD",
      sidebarHoverBg: "rgba(139, 92, 246, 0.2)",
      sidebarActiveBg: "#8B5CF6",
      sidebarActiveText: "#FFFFFF",
      sidebarCardBg: "rgba(255, 255, 255, 0.07)",
      topbarBg: "rgba(255, 255, 255, 0.92)",
      formInputBg: "#FFFFFF",
      chart1: "#7C3AED",
      chart2: "#A855F7",
      chart3: "#EC4899",
      shadowDefault: "0px 2px 5px rgba(124, 58, 237, 0.08)",
      shadowCard: "0px 8px 22px -3px rgba(124, 58, 237, 0.12)",
      shadowFloating: "0px 16px 36px -4px rgba(46, 16, 101, 0.18)",
      darkSidebar: true,
    },
  },
  {
    id: "warm-sand",
    order: 6,
    nameEn: "Warm Sand",
    nameFa: "شن‌های گرم و اصیل",
    tagline: "کرم، بژ و قهوه‌ای؛ صمیمیت، گرما و اصالت",
    psychology: "پالت گرم خاکی و اسپرسو با پس‌زمینه کاغذی کرم؛ بدون خستگی نور آبی صفحه و بسیار دلنشین برای کار طولانی.",
    category: "tinted",
    categoryLabel: "روشن گرم · سایدبار قهوه‌ای",
    isDark: false,
    tokens: {
      primary: "#B45309",
      primaryHover: "#92400E",
      primarySoft: "#FEF3C7",
      primaryBorder: "#FCD34D",
      canvasBg: "#FAF5EE",
      cardBg: "#FFFDF9",
      cardSubtle: "#F5EFE6",
      stroke: "#E7DAC7",
      tableHead: "#F5EFE6",
      headingText: "#291D12",
      bodyText: "#57412D",
      mutedText: "#85684E",
      sidebarBg: "#291D12",
      sidebarBorder: "#423020",
      sidebarText: "#FAF5EE",
      sidebarMuted: "#D6C4B0",
      sidebarHoverBg: "rgba(217, 119, 6, 0.18)",
      sidebarActiveBg: "#D97706",
      sidebarActiveText: "#FFFFFF",
      sidebarCardBg: "rgba(255, 255, 255, 0.06)",
      topbarBg: "rgba(255, 253, 249, 0.93)",
      formInputBg: "#FFFDF9",
      chart1: "#B45309",
      chart2: "#D97706",
      chart3: "#059669",
      shadowDefault: "0px 2px 5px rgba(120, 53, 15, 0.07)",
      shadowCard: "0px 8px 22px -3px rgba(120, 53, 15, 0.1)",
      shadowFloating: "0px 16px 36px -4px rgba(41, 29, 18, 0.16)",
      darkSidebar: true,
    },
  },
  {
    id: "rose-quartz",
    order: 7,
    nameEn: "Rose Quartz",
    nameFa: "کوارتز رز",
    tagline: "صورتی چرک و رز؛ لطافت، تعامل و زیبایی",
    psychology: "ترکیب صورتی رز ملایم و زرشکی تیره؛ ایجاد محیطی گرم، انسانی، متمایز و پرانرژی برای ارتباط با مشتریان.",
    category: "tinted",
    categoryLabel: "روشن رنگی · سایدبار یاقوتی",
    isDark: false,
    tokens: {
      primary: "#E11D48",
      primaryHover: "#BE123C",
      primarySoft: "#FFE4E6",
      primaryBorder: "#FDA4AF",
      canvasBg: "#FFF1F2",
      cardBg: "#FFFFFF",
      cardSubtle: "#FFF5F6",
      stroke: "#FECDD3",
      tableHead: "#FFE4E6",
      headingText: "#4C0519",
      bodyText: "#881337",
      mutedText: "#9F1239",
      sidebarBg: "#4C0519",
      sidebarBorder: "#881337",
      sidebarText: "#FFF1F2",
      sidebarMuted: "#FDA4AF",
      sidebarHoverBg: "rgba(244, 63, 94, 0.2)",
      sidebarActiveBg: "#F43F5E",
      sidebarActiveText: "#FFFFFF",
      sidebarCardBg: "rgba(255, 255, 255, 0.07)",
      topbarBg: "rgba(255, 255, 255, 0.92)",
      formInputBg: "#FFFFFF",
      chart1: "#E11D48",
      chart2: "#FB7185",
      chart3: "#8B5CF6",
      shadowDefault: "0px 2px 5px rgba(225, 29, 72, 0.08)",
      shadowCard: "0px 8px 22px -3px rgba(225, 29, 72, 0.11)",
      shadowFloating: "0px 16px 36px -4px rgba(76, 5, 25, 0.18)",
      darkSidebar: true,
    },
  },
  {
    id: "graphite-minimal",
    order: 8,
    nameEn: "Graphite Minimal",
    nameFa: "گرافیت مینیمال",
    tagline: "طیف خاکستری و ذغالی؛ سادگی، تمرکز و نظم",
    psychology: "طراحی مونوکروم و ذغالی مدرن بدون حواس‌پرتی رنگی؛ ایده‌آل برای تمرکز عمیق روی جداول و اعداد.",
    category: "dark",
    categoryLabel: "تیره ذغالی",
    isDark: true,
    tokens: {
      primary: "#6366F1",
      primaryHover: "#4F46E5",
      primarySoft: "rgba(99, 102, 241, 0.18)",
      primaryBorder: "rgba(99, 102, 241, 0.4)",
      canvasBg: "#111215",
      cardBg: "#1A1C20",
      cardSubtle: "#14161A",
      stroke: "#2B2E36",
      tableHead: "#15171B",
      headingText: "#F4F4F6",
      bodyText: "#D1D5DB",
      mutedText: "#9CA3AF",
      sidebarBg: "#15171B",
      sidebarBorder: "#262930",
      sidebarText: "#E5E7EB",
      sidebarMuted: "#9CA3AF",
      sidebarHoverBg: "rgba(255, 255, 255, 0.06)",
      sidebarActiveBg: "#6366F1",
      sidebarActiveText: "#FFFFFF",
      sidebarCardBg: "#202329",
      topbarBg: "rgba(26, 28, 32, 0.92)",
      formInputBg: "#111215",
      chart1: "#6366F1",
      chart2: "#A1A1AA",
      chart3: "#10B981",
      shadowDefault: "0px 2px 6px rgba(0, 0, 0, 0.4)",
      shadowCard: "0px 8px 24px -2px rgba(0, 0, 0, 0.5)",
      shadowFloating: "0px 18px 42px -4px rgba(0, 0, 0, 0.6)",
      darkSidebar: true,
    },
  },
  {
    id: "obsidian-gold",
    order: 9,
    nameEn: "Obsidian Gold",
    nameFa: "ابسیدین و طلایی لوکس",
    tagline: "مشکی ابسیدین و طلایی؛ شکوه، بانکداری اختصاصی و تمایز",
    psychology: "ترکیب مشکی سنگی و کهربایی طلایی؛ طراحی لوکس ویژه خدمات VIP و مدیریت سرمایه‌گذاری.",
    category: "dark",
    categoryLabel: "تیره لوکس",
    isDark: true,
    tokens: {
      primary: "#D97706",
      primaryHover: "#B45309",
      primarySoft: "rgba(217, 119, 6, 0.2)",
      primaryBorder: "rgba(245, 158, 11, 0.42)",
      canvasBg: "#0C0A09",
      cardBg: "#1C1917",
      cardSubtle: "#141210",
      stroke: "#292524",
      tableHead: "#141210",
      headingText: "#FAFAF9",
      bodyText: "#E7E5E4",
      mutedText: "#A8A29E",
      sidebarBg: "#141210",
      sidebarBorder: "#292524",
      sidebarText: "#F5F5F4",
      sidebarMuted: "#A8A29E",
      sidebarHoverBg: "rgba(245, 158, 11, 0.12)",
      sidebarActiveBg: "#D97706",
      sidebarActiveText: "#FFFFFF",
      sidebarCardBg: "#231F1D",
      topbarBg: "rgba(28, 25, 23, 0.92)",
      formInputBg: "#0C0A09",
      chart1: "#F59E0B",
      chart2: "#D97706",
      chart3: "#10B981",
      shadowDefault: "0px 2px 6px rgba(0, 0, 0, 0.45)",
      shadowCard: "0px 8px 24px -2px rgba(0, 0, 0, 0.55)",
      shadowFloating: "0px 18px 42px -4px rgba(0, 0, 0, 0.65)",
      darkSidebar: true,
    },
  },
];

export function getStoredCustomOrgTheme(): CustomOrgThemeConfig {
  try {
    const raw = localStorage.getItem(CUSTOM_THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_CUSTOM_ORG_THEME;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_CUSTOM_ORG_THEME, ...parsed };
  } catch {
    return DEFAULT_CUSTOM_ORG_THEME;
  }
}

export function saveStoredCustomOrgTheme(config: CustomOrgThemeConfig): void {
  try {
    localStorage.setItem(CUSTOM_THEME_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function getAllThemePresets(customConfig?: CustomOrgThemeConfig): ThemePreset[] {
  const custom = customConfig || getStoredCustomOrgTheme();
  return [...BUILTIN_THEME_PRESETS, buildCustomThemePreset(custom)];
}

export function getThemePresetById(id: string, customConfig?: CustomOrgThemeConfig): ThemePreset {
  const all = getAllThemePresets(customConfig);
  return all.find((t) => t.id === id) || all[0];
}

export function getInitialThemePresetId(): string {
  try {
    const savedPreset = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedPreset) return savedPreset;
    const legacy = localStorage.getItem("omid_tailadmin_theme");
    if (legacy === "dark") return "midnight-executive";
  } catch {
    // ignore
  }
  return "azure-professional";
}

export function applyThemePresetToDOM(themeId: string, customConfig?: CustomOrgThemeConfig): ThemePreset {
  const preset = getThemePresetById(themeId, customConfig);
  const { tokens, isDark } = preset;
  if (typeof document === "undefined") return preset;

  const root = document.documentElement;
  root.setAttribute("data-theme", preset.id);
  root.setAttribute("data-sidebar-tone", tokens.darkSidebar ? "dark" : "light");
  root.classList.toggle("dark", isDark);
  if (document.body) {
    document.body.classList.toggle("dark", isDark);
    document.body.setAttribute("data-theme", preset.id);
  }

  const vars: Record<string, string> = {
    "--ta-primary": tokens.primary,
    "--ta-primary-hover": tokens.primaryHover,
    "--ta-primary-soft": tokens.primarySoft,
    "--ta-primary-border": tokens.primaryBorder,
    "--ta-whiten": tokens.canvasBg,
    "--ta-card-bg": tokens.cardBg,
    "--ta-card-subtle": tokens.cardSubtle,
    "--ta-stroke": tokens.stroke,
    "--ta-table-head": tokens.tableHead,
    "--ta-black": tokens.headingText,
    "--ta-body": tokens.bodyText,
    "--ta-muted": tokens.mutedText,
    "--ta-boxdark": tokens.cardBg,
    "--ta-boxdark-2": tokens.canvasBg,
    "--ta-strokedark": tokens.stroke,
    "--ta-form-strokedark": tokens.stroke,
    "--ta-form-input": tokens.formInputBg,
    "--ta-bodydark1": tokens.headingText,
    "--ta-bodydark2": tokens.mutedText,
    "--ta-sidebar-bg": tokens.sidebarBg,
    "--ta-sidebar-border": tokens.sidebarBorder,
    "--ta-sidebar-text": tokens.sidebarText,
    "--ta-sidebar-muted": tokens.sidebarMuted,
    "--ta-sidebar-hover-bg": tokens.sidebarHoverBg,
    "--ta-sidebar-active-bg": tokens.sidebarActiveBg,
    "--ta-sidebar-active-text": tokens.sidebarActiveText,
    "--ta-sidebar-card-bg": tokens.sidebarCardBg,
    "--ta-topbar-bg": tokens.topbarBg,
    "--ta-chart-1": tokens.chart1,
    "--ta-chart-2": tokens.chart2,
    "--ta-chart-3": tokens.chart3,
    "--ta-shadow-default": tokens.shadowDefault,
    "--ta-shadow-card": tokens.shadowCard,
    "--ta-shadow-floating": tokens.shadowFloating,
  };

  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", tokens.sidebarBg);
  }

  return preset;
}

/* Realistic Miniature Dashboard Preview Component */
function ThemeMiniDashboardPreview({ preset, isSelected }: { preset: ThemePreset; isSelected: boolean }) {
  const { tokens } = preset;
  return (
    <div
      className="ta-theme-mini-preview"
      style={{
        background: tokens.canvasBg,
        borderColor: isSelected ? tokens.primary : tokens.stroke,
      }}
      aria-hidden="true"
    >
      {/* Right Floating Sidebar in RTL */}
      <div
        className="ta-theme-mini-sidebar"
        style={{
          background: tokens.sidebarBg,
          borderColor: tokens.sidebarBorder,
        }}
      >
        <div className="ta-theme-mini-brand">
          <span className="ta-theme-mini-logo" style={{ background: tokens.primary }} />
          <span className="ta-theme-mini-brand-line" style={{ background: tokens.sidebarText, opacity: 0.85 }} />
        </div>
        <div
          className="ta-theme-mini-nav-item active"
          style={{
            background: tokens.sidebarActiveBg,
            color: tokens.sidebarActiveText,
          }}
        >
          <span className="ta-theme-mini-nav-dot" style={{ background: tokens.sidebarActiveText }} />
          <span className="ta-theme-mini-nav-bar" style={{ background: tokens.sidebarActiveText }} />
        </div>
        <div className="ta-theme-mini-nav-item">
          <span className="ta-theme-mini-nav-dot" style={{ background: tokens.sidebarMuted, opacity: 0.6 }} />
          <span className="ta-theme-mini-nav-bar" style={{ background: tokens.sidebarText, opacity: 0.45 }} />
        </div>
        <div className="ta-theme-mini-nav-item">
          <span className="ta-theme-mini-nav-dot" style={{ background: tokens.sidebarMuted, opacity: 0.6 }} />
          <span className="ta-theme-mini-nav-bar short" style={{ background: tokens.sidebarText, opacity: 0.45 }} />
        </div>
        <div
          className="ta-theme-mini-sidebar-foot"
          style={{ background: tokens.sidebarCardBg, borderColor: tokens.sidebarBorder }}
        >
          <span style={{ background: tokens.chart3, width: 6, height: 6, borderRadius: "50%" }} />
          <span style={{ background: tokens.sidebarMuted, height: 4, width: "60%", borderRadius: 3, opacity: 0.6 }} />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="ta-theme-mini-main">
        {/* Topbar */}
        <div
          className="ta-theme-mini-topbar"
          style={{
            background: tokens.cardBg,
            borderColor: tokens.stroke,
          }}
        >
          <span className="ta-theme-mini-search" style={{ background: tokens.cardSubtle, borderColor: tokens.stroke }} />
          <div className="ta-theme-mini-top-actions">
            <span className="ta-theme-mini-circle" style={{ background: tokens.primarySoft, borderColor: tokens.primaryBorder }} />
            <span className="ta-theme-mini-avatar" style={{ background: tokens.primary }} />
          </div>
        </div>

        {/* 3 KPI Cards */}
        <div className="ta-theme-mini-kpis">
          {[tokens.chart1, tokens.chart2, tokens.chart3].map((clr, idx) => (
            <div
              key={idx}
              className="ta-theme-mini-kpi-card"
              style={{
                background: tokens.cardBg,
                borderColor: tokens.stroke,
              }}
            >
              <span
                className="ta-theme-mini-kpi-icon"
                style={{ background: hexToRgba(clr, 0.18), border: `1px solid ${hexToRgba(clr, 0.35)}` }}
              />
              <span className="ta-theme-mini-kpi-val" style={{ background: tokens.headingText, opacity: 0.85 }} />
              <span className="ta-theme-mini-kpi-lbl" style={{ background: tokens.mutedText, opacity: 0.45 }} />
            </div>
          ))}
        </div>

        {/* Split Chart + Table Card */}
        <div className="ta-theme-mini-bottom">
          <div
            className="ta-theme-mini-chart-card"
            style={{
              background: tokens.cardBg,
              borderColor: tokens.stroke,
            }}
          >
            <div className="ta-theme-mini-chart-head">
              <span style={{ background: tokens.headingText, width: "42%", height: 5, borderRadius: 3, opacity: 0.8 }} />
              <span style={{ background: tokens.primarySoft, width: "24%", height: 6, borderRadius: 4 }} />
            </div>
            <div className="ta-theme-mini-bars">
              {[48, 75, 58, 92, 66, 84].map((h, i) => (
                <span
                  key={i}
                  className="ta-theme-mini-bar"
                  style={{
                    height: `${h}%`,
                    background: i % 2 === 0 ? tokens.primary : tokens.chart2,
                    opacity: i === 3 ? 1 : 0.78,
                  }}
                />
              ))}
            </div>
          </div>

          <div
            className="ta-theme-mini-table-card"
            style={{
              background: tokens.cardBg,
              borderColor: tokens.stroke,
            }}
          >
            <div className="ta-theme-mini-th" style={{ background: tokens.tableHead }} />
            <div className="ta-theme-mini-tr" style={{ borderColor: tokens.stroke }}>
              <span style={{ background: tokens.primary, width: "30%", height: 4, borderRadius: 2 }} />
              <span style={{ background: tokens.bodyText, width: "45%", height: 4, borderRadius: 2, opacity: 0.6 }} />
            </div>
            <div className="ta-theme-mini-tr" style={{ borderColor: tokens.stroke }}>
              <span style={{ background: tokens.chart3, width: "26%", height: 4, borderRadius: 2 }} />
              <span style={{ background: tokens.bodyText, width: "50%", height: 4, borderRadius: 2, opacity: 0.6 }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface ThemePresetsGalleryProps {
  activeThemeId: string;
  previewThemeId: string | null;
  onApplyTheme: (themeId: string, customOverride?: CustomOrgThemeConfig) => void;
  onStartPreview: (themeId: string | null) => void;
  isAdmin?: boolean;
  orgDefaultThemeId?: string;
  onSaveOrgDefaultTheme?: (themeId: string, customConfig: CustomOrgThemeConfig) => Promise<void> | void;
  compactModal?: boolean;
  onCloseModal?: () => void;
}

export function ThemePresetsGallery({
  activeThemeId,
  previewThemeId,
  onApplyTheme,
  onStartPreview,
  isAdmin = false,
  orgDefaultThemeId = "azure-professional",
  onSaveOrgDefaultTheme,
  compactModal = false,
  onCloseModal,
}: ThemePresetsGalleryProps) {
  const [filterCategory, setFilterCategory] = useState<"all" | "light" | "tinted" | "dark">("all");
  const [customConfig, setCustomConfig] = useState<CustomOrgThemeConfig>(() => getStoredCustomOrgTheme());
  const [selectedOrgDefault, setSelectedOrgDefault] = useState<string>(orgDefaultThemeId);
  const [savingOrgConfig, setSavingOrgConfig] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string>("");

  useEffect(() => {
    setSelectedOrgDefault(orgDefaultThemeId);
  }, [orgDefaultThemeId]);

  const allPresets = getAllThemePresets(customConfig);
  const filteredPresets = allPresets.filter((p) => {
    if (filterCategory === "all") return true;
    return p.category === filterCategory;
  });

  const effectiveId = previewThemeId || activeThemeId;
  const activePresetObj = getThemePresetById(activeThemeId, customConfig);
  const previewPresetObj = previewThemeId ? getThemePresetById(previewThemeId, customConfig) : null;

  function handleCustomFieldChange<K extends keyof CustomOrgThemeConfig>(key: K, value: CustomOrgThemeConfig[K]) {
    const next = { ...customConfig, [key]: value };
    setCustomConfig(next);
    saveStoredCustomOrgTheme(next);
    if (effectiveId === "custom-org") {
      applyThemePresetToDOM("custom-org", next);
    }
  }

  async function handleSaveOrgThemeSettings() {
    if (!onSaveOrgDefaultTheme) return;
    setSavingOrgConfig(true);
    setStatusNotice("");
    try {
      await onSaveOrgDefaultTheme(selectedOrgDefault, customConfig);
      setStatusNotice("پوسته پیش‌فرض سازمان و تنظیمات تم اختصاصی با موفقیت ذخیره شد.");
    } catch {
      setStatusNotice("تنظیمات در حافظه مرورگر ذخیره شد.");
    } finally {
      setSavingOrgConfig(false);
    }
  }

  return (
    <div className={"ta-theme-gallery-wrap " + (compactModal ? "is-modal" : "")} dir="rtl" style={{ position: "relative" }}>
      {compactModal && onCloseModal && (
        <button
          type="button"
          className="ta-theme-modal-close-x close-modal-button"
          onClick={onCloseModal}
          aria-label="بستن گالری تم"
          title="بستن"
        >
          ×
        </button>
      )}
      {/* Header Banner */}
      <div className="ta-theme-gallery-header" style={compactModal && onCloseModal ? { paddingLeft: 52 } : undefined}>
        <div className="ta-theme-gallery-title-col">
          <div className="ta-theme-gallery-kicker">
            <span>🎨 گالری پوسته‌های آماده (Theme Presets Gallery)</span>
            <span className="ta-theme-active-badge">
              پوسته فعال: <strong>{activePresetObj.nameFa} ({activePresetObj.nameEn})</strong>
            </span>
          </div>
          <h3>انتخاب هویت بصری و شخصیت رنگی داشبورد</h3>
          <p>
            با یک کلیک، فضای کامل داشبورد شامل سایدبار، هدر، پس‌زمینه، کارت‌ها، جداول و نمودارها را بر اساس روانشناسی رنگ دلخواه خود تغییر دهید.
          </p>
        </div>

        <div className="ta-theme-gallery-controls">
          <div className="ta-theme-filter-tabs" role="tablist" aria-label="فیلتر دسته پوسته‌ها">
            <button
              type="button"
              className={filterCategory === "all" ? "active" : ""}
              onClick={() => setFilterCategory("all")}
            >
              همه پوسته‌ها ({allPresets.length.toLocaleString("fa-IR")})
            </button>
            <button
              type="button"
              className={filterCategory === "light" ? "active" : ""}
              onClick={() => setFilterCategory("light")}
            >
              روشن کلاسیک
            </button>
            <button
              type="button"
              className={filterCategory === "tinted" ? "active" : ""}
              onClick={() => setFilterCategory("tinted")}
            >
              رنگی و سایدبار متمایز
            </button>
            <button
              type="button"
              className={filterCategory === "dark" ? "active" : ""}
              onClick={() => setFilterCategory("dark")}
            >
              تیره مدیریتی
            </button>
          </div>
        </div>
      </div>

      {/* Live Preview Banner when testing a theme before committing */}
      {previewPresetObj && previewPresetObj.id !== activeThemeId && (
        <div className="ta-theme-preview-banner" role="status">
          <div className="ta-theme-preview-banner-info">
            <span className="ta-theme-preview-dot" style={{ background: previewPresetObj.tokens.primary }} />
            <div>
              <strong>حالت پیش‌نمایش زنده: «{previewPresetObj.nameFa} ({previewPresetObj.nameEn})»</strong>
              <span>ظاهر کل سامانه به صورت آزمایشی تغییر کرده است. در صورت رضایت، آن را نهایی کنید.</span>
            </div>
          </div>
          <div className="ta-theme-preview-banner-actions">
            <button
              type="button"
              className="btn primary btn-sm"
              onClick={() => {
                onApplyTheme(previewPresetObj.id, customConfig);
                onStartPreview(null);
                setStatusNotice(`پوسته «${previewPresetObj.nameFa}» با موفقیت اعمال و ذخیره شد.`);
              }}
            >
              ✓ اعمال نهایی این تم
            </button>
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() => onStartPreview(null)}
            >
              بازگشت به پوسته قبلی
            </button>
          </div>
        </div>
      )}

      {statusNotice && (
        <div className="ta-theme-notice" role="status">
          <span>✓ {statusNotice}</span>
          <button type="button" className="subtle-btn" onClick={() => setStatusNotice("")}>✕</button>
        </div>
      )}

      {/* Theme Cards Grid */}
      <div className="ta-theme-cards-grid">
        {filteredPresets.map((preset) => {
          const isSelected = activeThemeId === preset.id;
          const isPreviewing = previewThemeId === preset.id;
          const swatches = [
            { label: "رنگ اصلی (Primary)", color: preset.tokens.primary },
            { label: "سایدبار (Sidebar)", color: preset.tokens.sidebarBg },
            { label: "بوم پس‌زمینه (Canvas)", color: preset.tokens.canvasBg },
            { label: "سطح کارت (Surface)", color: preset.tokens.cardBg },
            { label: "نمودار مکمل (Accent)", color: preset.tokens.chart2 },
          ];

          return (
            <article
              key={preset.id}
              className={
                "ta-theme-preset-card" +
                (isSelected ? " is-selected" : "") +
                (isPreviewing ? " is-previewing" : "")
              }
            >
              {/* Top Status Badge Overlay */}
              <div className="ta-theme-card-top-bar">
                <span className="ta-theme-order-num">
                  {preset.order.toLocaleString("fa-IR")}. {preset.nameEn}
                </span>
                <div className="ta-theme-card-badges">
                  <span className={"ta-theme-cat-tag " + preset.category}>{preset.categoryLabel}</span>
                  {isSelected && <span className="ta-theme-selected-pill">✓ فعال</span>}
                  {!isSelected && isPreviewing && <span className="ta-theme-preview-pill">👁 پیش‌نمایش</span>}
                </div>
              </div>

              {/* Miniature Dashboard Preview */}
              <div
                className="ta-theme-preview-click-area"
                onClick={() => {
                  onApplyTheme(preset.id, customConfig);
                  onStartPreview(null);
                  setStatusNotice(`پوسته «${preset.nameFa} (${preset.nameEn})» اعمال شد.`);
                }}
                title={`کلیک برای اعمال فوری تم ${preset.nameFa}`}
              >
                <ThemeMiniDashboardPreview preset={preset} isSelected={isSelected || isPreviewing} />
              </div>

              {/* Card Body */}
              <div className="ta-theme-card-body">
                <div className="ta-theme-card-titles">
                  <h4>{preset.nameFa}</h4>
                  <strong className="ta-theme-tagline">{preset.tagline}</strong>
                </div>
                <p className="ta-theme-psychology">{preset.psychology}</p>

                {/* Color Palette Swatches */}
                <div className="ta-theme-swatches-row" aria-label="پالت رنگ‌های اصلی تم">
                  <span className="ta-theme-swatches-label">پالت رنگ:</span>
                  <div className="ta-theme-swatches-list">
                    {swatches.map((sw, idx) => (
                      <span
                        key={idx}
                        className="ta-theme-swatch-item"
                        style={{ backgroundColor: sw.color }}
                        title={`${sw.label}: ${sw.color}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="ta-theme-card-actions">
                  <button
                    type="button"
                    className={"btn btn-sm " + (isSelected ? "secondary" : "primary")}
                    style={
                      !isSelected
                        ? {
                            backgroundColor: preset.tokens.primary,
                            borderColor: preset.tokens.primary,
                            color: "#FFFFFF",
                          }
                        : undefined
                    }
                    onClick={() => {
                      onApplyTheme(preset.id, customConfig);
                      onStartPreview(null);
                      setStatusNotice(`پوسته «${preset.nameFa} (${preset.nameEn})» با موفقیت فعال شد.`);
                    }}
                  >
                    {isSelected ? "✓ پوسته فعال فعلی" : "اعمال تم"}
                  </button>

                  {!isSelected && (
                    <button
                      type="button"
                      className={"btn secondary btn-sm " + (isPreviewing ? "active-preview" : "")}
                      onClick={() => onStartPreview(isPreviewing ? null : preset.id)}
                    >
                      {isPreviewing ? "لغو پیش‌نمایش" : "👁 پیش‌نمایش"}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Custom Organization Theme Builder & Default Preset Section */}
      <div className="ta-theme-org-builder-card">
        <div className="ta-theme-org-builder-head">
          <div>
            <h4>🏢 طراحی پوسته اختصاصی سازمان و تعیین تم پیش‌فرض کاربران</h4>
            <p className="muted">
              رنگ‌های اختصاصی برند یا سازمان خود را تنظیم کنید تا در کارت «۱۰. Custom Organization» اعمال شود، و پوسته پیش‌فرض سامانه برای کاربران جدید را مشخص نمایید.
            </p>
          </div>
          <button
            type="button"
            className="btn secondary btn-sm"
            onClick={() => {
              onApplyTheme("custom-org", customConfig);
              onStartPreview(null);
              setStatusNotice("پوسته اختصاصی سازمان روی داشبورد فعال شد.");
            }}
          >
            🎨 آزمایش و فعال‌سازی تم اختصاصی سازمان
          </button>
        </div>

        <div className="ta-theme-org-builder-grid">
          <div className="ta-theme-org-field">
            <label>نام فارسی تم سازمان</label>
            <input
              type="text"
              className="field"
              value={customConfig.nameFa}
              onChange={(e) => handleCustomFieldChange("nameFa", e.target.value)}
              placeholder="مثال: پوسته اختصاصی امید"
            />
          </div>

          <div className="ta-theme-org-field">
            <label>رنگ اصلی برند (Primary)</label>
            <div className="ta-theme-color-picker-row">
              <input
                type="color"
                value={customConfig.primary}
                onChange={(e) => handleCustomFieldChange("primary", e.target.value)}
              />
              <input
                type="text"
                dir="ltr"
                className="field"
                value={customConfig.primary}
                onChange={(e) => handleCustomFieldChange("primary", e.target.value)}
              />
            </div>
          </div>

          <div className="ta-theme-org-field">
            <label>رنگ سایدبار (Sidebar)</label>
            <div className="ta-theme-color-picker-row">
              <input
                type="color"
                value={customConfig.sidebarBg}
                onChange={(e) => handleCustomFieldChange("sidebarBg", e.target.value)}
              />
              <input
                type="text"
                dir="ltr"
                className="field"
                value={customConfig.sidebarBg}
                onChange={(e) => handleCustomFieldChange("sidebarBg", e.target.value)}
              />
            </div>
          </div>

          <div className="ta-theme-org-field">
            <label>رنگ بوم پس‌زمینه (Canvas)</label>
            <div className="ta-theme-color-picker-row">
              <input
                type="color"
                value={customConfig.canvasBg}
                onChange={(e) => handleCustomFieldChange("canvasBg", e.target.value)}
              />
              <input
                type="text"
                dir="ltr"
                className="field"
                value={customConfig.canvasBg}
                onChange={(e) => handleCustomFieldChange("canvasBg", e.target.value)}
              />
            </div>
          </div>

          <div className="ta-theme-org-field">
            <label>رنگ سطح کارت‌ها (Card Surface)</label>
            <div className="ta-theme-color-picker-row">
              <input
                type="color"
                value={customConfig.cardBg}
                onChange={(e) => handleCustomFieldChange("cardBg", e.target.value)}
              />
              <input
                type="text"
                dir="ltr"
                className="field"
                value={customConfig.cardBg}
                onChange={(e) => handleCustomFieldChange("cardBg", e.target.value)}
              />
            </div>
          </div>

          <div className="ta-theme-org-field">
            <label>پوسته پیش‌فرض برای کاربران جدید</label>
            <select
              className="field"
              value={selectedOrgDefault}
              onChange={(e) => setSelectedOrgDefault(e.target.value)}
              disabled={!isAdmin}
            >
              {allPresets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.order.toLocaleString("fa-IR")}. {p.nameFa} ({p.nameEn})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="ta-theme-org-builder-footer">
          <div className="ta-theme-org-toggles">
            <label className="ta-theme-check-label">
              <input
                type="checkbox"
                checked={customConfig.darkSidebar}
                onChange={(e) => handleCustomFieldChange("darkSidebar", e.target.checked)}
              />
              <span>متن روشن روی سایدبار تیره/رنگی</span>
            </label>
            <label className="ta-theme-check-label">
              <input
                type="checkbox"
                checked={customConfig.isDark}
                onChange={(e) => handleCustomFieldChange("isDark", e.target.checked)}
              />
              <span>حالت کلی تیره (Dark Surface Mode)</span>
            </label>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn secondary btn-sm"
              onClick={() => {
                setCustomConfig(DEFAULT_CUSTOM_ORG_THEME);
                saveStoredCustomOrgTheme(DEFAULT_CUSTOM_ORG_THEME);
                if (effectiveId === "custom-org") {
                  applyThemePresetToDOM("custom-org", DEFAULT_CUSTOM_ORG_THEME);
                }
              }}
            >
              بازنشانی رنگ‌های سفارشی
            </button>
            {isAdmin && onSaveOrgDefaultTheme && (
              <button
                type="button"
                className="btn primary btn-sm"
                disabled={savingOrgConfig}
                onClick={() => void handleSaveOrgThemeSettings()}
              >
                {savingOrgConfig ? "در حال ذخیره…" : "ذخیره تم پیش‌فرض سازمان"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
