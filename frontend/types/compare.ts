/**
 * Compare Feature Types
 */

export interface ComparisonSection {
  id: string;
  titleKey: string; // i18n key
  icon?: string;
}

export interface CompareRowData {
  labelKey: string; // i18n key
  values: (string | number | null | undefined)[];
  /** "higher" = best is highest, "lower" = best is lowest, "none" = no highlight */
  bestMode?: "higher" | "lower" | "none";
  /** Override format: "return" = colored %, "percent" = %, "ratio" = 2dp, "risk" = SRI bar, "text" = plain */
  format?: "return" | "percent" | "ratio" | "risk" | "text" | "fee";
}

export type ComparePeriod = "1M" | "3M" | "6M" | "1Y" | "3Y" | "5Y";

export const MAX_COMPARISON_FUNDS = 3;
