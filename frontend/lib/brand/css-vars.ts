import type { BrandConfig } from "./types";
import { hexToRgb } from "./utils";

/**
 * Convert brand config's primary and accent colors to CSS variable key-value pairs.
 * Values use space-separated RGB format for Tailwind compatibility:
 * `rgb(var(--color-primary) / <alpha-value>)`
 */
export function brandToCSSVars(config: BrandConfig): Record<string, string> {
  const p = config.colors.primary;
  const a = config.colors.accent;

  return {
    // Font families
    "--font-display": config.fonts.display.map(f => f.includes(" ") ? `'${f}'` : f).join(", "),
    "--font-body": config.fonts.body.map(f => f.includes(" ") ? `'${f}'` : f).join(", "),

    "--color-primary": hexToRgb(p.DEFAULT),
    "--color-primary-hover": hexToRgb(p.hover),
    "--color-primary-light": hexToRgb(p.light),
    "--color-primary-50": hexToRgb(p[50]),
    "--color-primary-100": hexToRgb(p[100]),
    "--color-primary-200": hexToRgb(p[200]),
    "--color-primary-300": hexToRgb(p[300]),
    "--color-primary-400": hexToRgb(p[400]),
    "--color-primary-500": hexToRgb(p[500]),
    "--color-primary-600": hexToRgb(p[600]),
    "--color-primary-700": hexToRgb(p[700]),
    "--color-primary-800": hexToRgb(p[800]),
    "--color-primary-900": hexToRgb(p[900]),
    "--color-accent": hexToRgb(a.DEFAULT),
    "--color-accent-light": hexToRgb(a.light),
    "--color-accent-dark": hexToRgb(a.dark),
  };
}

/**
 * Convert CSS variable map to a CSS string for inline <style> tags (SSR).
 */
export function cssVarsToString(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([key, value]) => `${key}: ${value};`)
    .join(" ");
}

/**
 * Apply CSS variables to document.documentElement at runtime.
 */
export function applyCSSVars(vars: Record<string, string>): void {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
}
