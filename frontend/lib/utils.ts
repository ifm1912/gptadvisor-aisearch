import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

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

// Product type translations (IF, EQ, ETF -> Fondo, Acción, ETF)
const PRODUCT_TYPE_LABELS: Record<string, string> = {
  IF: "Fondo",
  EQ: "Acción",
  ETF: "ETF",
};

// Asset type translations
const ASSET_TYPE_LABELS: Record<string, string> = {
  Alternative: "Alternativo",
  Commodities: "Materias Primas",
  Equity: "Renta Variable",
  "Fixed Income": "Renta Fija",
  Mixed: "Mixto",
  Monetary: "Monetario",
  "Multi-Asset": "Multi-Activo",
};

/**
 * Translate product_type code to user-friendly Spanish label
 */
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
