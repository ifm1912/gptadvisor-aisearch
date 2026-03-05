import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { type TranslationKey } from "@/lib/i18n";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  value: number,
  currency: string = "USD",
  compact: boolean = true
): string {
  if (compact) {
    if (value >= 1e12) {
      return `$${(value / 1e12).toFixed(1)}T`;
    }
    if (value >= 1e9) {
      return `$${(value / 1e9).toFixed(0)}B`;
    }
    if (value >= 1e6) {
      return `$${(value / 1e6).toFixed(0)}M`;
    }
    if (value >= 1e3) {
      return `$${(value / 1e3).toFixed(0)}K`;
    }
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercent(value: number, decimals: number = 2): string {
  const percent = value * 100;
  const sign = percent >= 0 ? "+" : "";
  return `${sign}${percent.toFixed(decimals)}%`;
}

export function formatTER(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

export function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      func(...args);
    }, wait);
  };
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function isFilterGroup(
  item: any
): item is { logicalOperator: "AND" | "OR"; children: any[] } {
  return "logicalOperator" in item && "children" in item;
}

// Product type translations (IF, EQ, ETF -> Fondo, Accion, ETF)
export const PRODUCT_TYPE_LABELS: Record<string, string> = {
  IF: "Fondo",
  EQ: "Accion",
  ETF: "ETF",
};

// Asset type translations
export const ASSET_TYPE_LABELS: Record<string, string> = {
  Alternative: "Alternativo",
  Commodities: "Materias Primas",
  Equity: "Renta Variable",
  "Fixed Income": "Renta Fija",
  Mixed: "Mixto",
  Monetary: "Monetario",
  "Multi-Asset": "Multi-Activo",
};

// Translated versions — maps codes to i18n keys
const PRODUCT_TYPE_KEYS: Record<string, TranslationKey> = {
  IF: "option.fund",
  EQ: "option.stock",
};

const ASSET_TYPE_KEYS: Record<string, TranslationKey> = {
  Alternative: "option.alternative",
  Commodities: "option.commodities",
  Equity: "option.equity",
  "Fixed Income": "option.fixedIncome",
  Mixed: "option.mixed",
  "Money Market": "option.monetary",
  "Multi Asset / Others": "option.multiAsset",
};

export function getProductTypeLabel(code: string, t: (key: TranslationKey) => string): string {
  const key = PRODUCT_TYPE_KEYS[code];
  return key ? t(key) : code;
}

export function getAssetTypeLabel(type: string, t: (key: TranslationKey) => string): string {
  const key = ASSET_TYPE_KEYS[type];
  return key ? t(key) : type;
}

/**
 * Convert short language code ("es", "en") to full Intl locale string.
 */
export function langToLocale(lang: string): string {
  return lang === "en" ? "en-US" : "es-ES";
}

/**
 * Format a date string using Intl.DateTimeFormat.
 * @param dateStr - ISO date string (nullable)
 * @param locale  - full locale like "es-ES" or "en-US"
 * @param month   - month format: "short" (ene 2024) or "long" (enero 2024)
 */
export function formatDate(
  dateStr: string | null | undefined,
  locale: string = "es-ES",
  month: "short" | "long" = "short"
): string {
  if (!dateStr) return "N/A";
  try {
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month,
      day: "numeric",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

/**
 * Format a currency value with Intl (for purchase flows, detail pages, etc.).
 * Distinct from the compact `formatCurrency` used in tables/cards.
 */
export function formatLocalCurrency(
  value: number | null | undefined,
  currency: string = "EUR",
  locale: string = "es-ES",
  maxDecimals: number = 2
): string {
  if (value == null) return "N/A";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

/**
 * Truncate a string with an ellipsis character if it exceeds maxLen.
 */
export function truncate(str: string, maxLen: number): string {
  return str.length > maxLen ? `${str.substring(0, maxLen)}…` : str;
}

/**
 * Translate product_type code to user-friendly Spanish label
 */
/**
 * Format a return value for ES locale: 0.0783 -> "7,83", -0.0153 -> "-1,53", null -> "-"
 * No sign prefix, no % suffix.
 */
export function formatReturnES(value: number | null | undefined): string {
  if (value == null) return "-";
  const percent = value * 100;
  return percent.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Format TER for ES locale: 0.0006 -> "0,06", null -> "-"
 */
export function formatTERES(value: number | null | undefined): string {
  if (value == null) return "-";
  const percent = value * 100;
  return percent.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatProductType(value: string | null | undefined): string {
  if (!value) return "-";
  return PRODUCT_TYPE_LABELS[value] || value;
}

/**
 * Translate asset_type to user-friendly Spanish label
 */
export function formatAssetType(value: string | null | undefined): string {
  if (!value) return "-";
  return ASSET_TYPE_LABELS[value] || value;
}

