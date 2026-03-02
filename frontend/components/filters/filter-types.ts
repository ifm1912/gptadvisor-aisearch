import type { LucideIcon } from "lucide-react";
import type { FilterOperator } from "@/types";

// Data types for filter columns
export type DataType =
  | "text"
  | "text_fuzzy"
  | "number"
  | "percent"
  | "category"
  | "date"
  | "boolean"
  | "exposure"
  | "exposure_fuzzy";

// Exposure types matching backend (must match database values exactly)
export type ExposureType =
  | "country"
  | "equitySector"
  | "bondSector"
  | "currency"
  | "assetType"
  | "topTenPositions";

// Value type for operator inputs
export type ValueType = "single" | "range" | "array" | "none";

// Option for dropdowns and multi-selects
export interface FilterOption {
  value: string;
  label: string;
  i18nKey?: string;                       // Translation key (fallback: label)
}

// Operator metadata for UI rendering
export interface OperatorDefinition {
  value: FilterOperator;
  label: string;
  i18nKey?: string;                       // Translation key (fallback: label)
  requiresValue: boolean;
  valueType: ValueType;
}

// Extended filter definition with all column info
export interface ExtendedFilterDefinition {
  id: string;
  column?: string;                        // For column filters
  exposureType?: ExposureType;            // For exposure filters
  label: string;
  labelShort?: string;                    // Compact label for badges
  i18nKey?: string;                       // Translation key (fallback: label)
  i18nKeyShort?: string;                  // Translation key for short label
  dataType: DataType;
  operators: FilterOperator[];
  isFuzzy?: boolean;                      // Supports fuzzy search
  options?: FilterOption[];               // Static options (categories)
  loadOptionsFrom?: string;               // Dynamic options endpoint
  unit?: "percent" | "currency" | "days"; // Display formatting
  min?: number;                           // For range validation
  max?: number;
  step?: number;                          // For number inputs
  useContainsOperator?: boolean;          // Use "contains" instead of "equals" for category filters (for comma-separated values)
}

// Categories organized hierarchically
export interface FilterCategoryConfig {
  id: string;
  label: string;
  i18nKey?: string;                       // Translation key (fallback: label)
  icon: LucideIcon;
  children?: FilterCategoryConfig[];      // Subcategories
  filters?: ExtendedFilterDefinition[];
}

/**
 * Resolve a translated label from i18nKey, falling back to the static label.
 * Works both with and without a translation function.
 */
export function resolveLabel(
  i18nKey: string | undefined,
  fallback: string,
  t?: (key: string) => string
): string {
  if (i18nKey && t) {
    const translated = t(i18nKey);
    // If t returns the key itself, it means no translation was found → use fallback
    if (translated !== i18nKey) return translated;
  }
  return fallback;
}

// Operators configuration with metadata
export const OPERATORS: Record<FilterOperator, OperatorDefinition> = {
  equals: { value: "equals", label: "Igual a", i18nKey: "op.equals", requiresValue: true, valueType: "single" },
  not_equals: { value: "not_equals", label: "Distinto de", i18nKey: "op.notEquals", requiresValue: true, valueType: "single" },
  contains: { value: "contains", label: "Contiene", i18nKey: "op.contains", requiresValue: true, valueType: "single" },
  not_contains: { value: "not_contains", label: "No contiene", i18nKey: "op.notContains", requiresValue: true, valueType: "single" },
  gt: { value: "gt", label: "Mayor que", i18nKey: "op.gt", requiresValue: true, valueType: "single" },
  gte: { value: "gte", label: "Mayor o igual", i18nKey: "op.gte", requiresValue: true, valueType: "single" },
  lt: { value: "lt", label: "Menor que", i18nKey: "op.lt", requiresValue: true, valueType: "single" },
  lte: { value: "lte", label: "Menor o igual", i18nKey: "op.lte", requiresValue: true, valueType: "single" },
  between: { value: "between", label: "Entre", i18nKey: "op.between", requiresValue: true, valueType: "range" },
  in: { value: "in", label: "Es uno de", i18nKey: "op.in", requiresValue: true, valueType: "array" },
  not_in: { value: "not_in", label: "No es uno de", i18nKey: "op.notIn", requiresValue: true, valueType: "array" },
  is_empty: { value: "is_empty", label: "Es nulo", i18nKey: "op.isEmpty", requiresValue: false, valueType: "none" },
  is_not_empty: { value: "is_not_empty", label: "No es nulo", i18nKey: "op.isNotEmpty", requiresValue: false, valueType: "none" },
  exists: { value: "exists", label: "Existe", i18nKey: "op.exists", requiresValue: false, valueType: "none" },
  fuzzy: { value: "fuzzy", label: "Busqueda aproximada", i18nKey: "op.fuzzy", requiresValue: true, valueType: "single" },
};

// Operators available per data type
export const OPERATORS_BY_TYPE: Record<DataType, FilterOperator[]> = {
  text: ["equals", "not_equals", "contains", "not_contains", "in", "not_in", "is_empty", "is_not_empty"],
  text_fuzzy: ["equals", "not_equals", "contains", "not_contains", "fuzzy", "in", "not_in", "is_empty", "is_not_empty"],
  number: ["equals", "not_equals", "gt", "gte", "lt", "lte", "between", "in", "not_in", "is_empty", "is_not_empty"],
  percent: ["equals", "not_equals", "gt", "gte", "lt", "lte", "between", "is_empty", "is_not_empty"],
  category: ["equals", "not_equals", "contains", "not_contains", "in", "not_in", "is_empty", "is_not_empty"],
  date: ["gt", "gte", "lt", "lte", "between", "is_empty", "is_not_empty"],
  boolean: ["equals", "not_equals", "is_empty", "is_not_empty"],
  exposure: ["exists", "gt", "gte", "lt", "lte"],
  exposure_fuzzy: ["fuzzy", "gte"],
};

// Columns that support fuzzy search
export const FUZZY_COLUMNS = [
  "name",
  "management_company_name",
  "focus_list",
  "equity_issuer_description",
];

// Exposure types configuration
export const EXPOSURE_TYPES: {
  type: ExposureType;
  label: string;
  i18nKey?: string;
  loadOptionsFrom?: string;
  useFuzzy?: boolean;
}[] = [
  { type: "country", label: "Paises", i18nKey: "filter.country", loadOptionsFrom: "/api/v1/filters/exposure-options?type=country" },
  { type: "equitySector", label: "Sector RV", i18nKey: "filter.equitySector", loadOptionsFrom: "/api/v1/filters/exposure-options?type=equitySector" },
  { type: "bondSector", label: "Sector RF", i18nKey: "filter.bondSector", loadOptionsFrom: "/api/v1/filters/exposure-options?type=bondSector" },
  { type: "currency", label: "Divisas", i18nKey: "filter.currencyExposure", loadOptionsFrom: "/api/v1/filters/exposure-options?type=currency" },
  { type: "assetType", label: "Tipo activo", i18nKey: "filter.assetTypeExposure", loadOptionsFrom: "/api/v1/filters/exposure-options?type=assetType" },
  { type: "topTenPositions", label: "Top 10 posiciones", i18nKey: "filter.position", useFuzzy: true },
];

// Helper to get operator definition
export function getOperator(op: FilterOperator): OperatorDefinition {
  return OPERATORS[op];
}

// Helper to get operators for a data type
export function getOperatorsForType(dataType: DataType): OperatorDefinition[] {
  return OPERATORS_BY_TYPE[dataType].map((op) => OPERATORS[op]);
}

// Helper to check if column supports fuzzy
export function isFuzzyColumn(column: string): boolean {
  return FUZZY_COLUMNS.includes(column);
}

// ============================================================================
// Centralized Display Label Generation
// ============================================================================

import type { FilterCondition } from "@/types";

/**
 * Find a filter definition by column or exposure type
 */
export function findFilterDefinition(
  condition: FilterCondition,
  allFilters: ExtendedFilterDefinition[]
): ExtendedFilterDefinition | undefined {
  if (condition.type === "column" && condition.column) {
    return allFilters.find((f) => f.column === condition.column);
  }
  if (condition.type === "exposure" && condition.exposureType) {
    return allFilters.find((f) => f.exposureType === condition.exposureType);
  }
  return undefined;
}

/**
 * Get field label from filter definition, with optional i18n
 */
export function getFieldLabel(
  condition: FilterCondition,
  filterDef?: ExtendedFilterDefinition,
  t?: (key: string) => string
): string {
  if (filterDef) {
    // Prefer short label, then full label, both with i18n
    const shortLabel = resolveLabel(filterDef.i18nKeyShort, filterDef.labelShort || "", t);
    if (shortLabel) return shortLabel;
    return resolveLabel(filterDef.i18nKey, filterDef.label, t);
  }
  return condition.column || condition.exposureType || "Filter";
}

/**
 * Translate a raw value using filter options, with optional i18n
 */
export function translateValue(
  value: unknown,
  filterDef?: ExtendedFilterDefinition,
  t?: (key: string) => string
): string {
  if (value === null || value === undefined) return "";

  // If filter has options, try to find the label for the value
  if (filterDef?.options && typeof value === "string") {
    const option = filterDef.options.find((opt) => opt.value === value);
    if (option) return resolveLabel(option.i18nKey, option.label, t);
  }

  // Handle arrays
  if (Array.isArray(value)) {
    return value
      .map((v) => translateValue(v, filterDef, t))
      .join(", ");
  }

  // Format percentages
  if (filterDef?.unit === "percent" && typeof value === "number") {
    return `${(value * 100).toFixed(2)}%`;
  }

  return String(value);
}

/**
 * Format a filter value for display (handles between, arrays, etc.)
 */
export function formatFilterValue(
  value: unknown,
  operator: string,
  filterDef?: ExtendedFilterDefinition,
  t?: (key: string) => string
): string {
  if (value === null || value === undefined) return "";

  // Between operator: show "X and Y"
  if (operator === "between" && Array.isArray(value) && value.length === 2) {
    const v1 = translateValue(value[0], filterDef, t);
    const v2 = translateValue(value[1], filterDef, t);
    const andWord = t ? resolveLabel("filters.and", "y", t) : "y";
    return `${v1} ${andWord} ${v2}`;
  }

  return translateValue(value, filterDef, t);
}

// ISO country codes → i18n keys (for exposure filter chips)
const COUNTRY_I18N_KEYS: Record<string, string> = {
  USA: "geo.usa",
  GBR: "geo.uk",
  FRA: "geo.france",
  DEU: "geo.germany",
  ESP: "geo.spain",
  ITA: "geo.italy",
  JPN: "geo.japan",
  CHN: "geo.china",
  CHE: "geo.switzerland",
  CAN: "geo.canada",
  AUS: "geo.australia",
  NLD: "geo.netherlands",
  BRA: "geo.brazil",
  MEX: "geo.mexico",
  IND: "geo.india",
  KOR: "geo.southKorea",
  TWN: "geo.taiwan",
  HKG: "geo.hongKong",
  SGP: "geo.singapore",
  NOR: "geo.norway",
  SWE: "geo.sweden",
  DNK: "geo.denmark",
  FIN: "geo.finland",
  BEL: "geo.belgium",
  AUT: "geo.austria",
  IRL: "geo.ireland",
  PRT: "geo.portugal",
  GRC: "geo.greece",
  POL: "geo.poland",
  CZE: "geo.czechRepublic",
  HUN: "geo.hungary",
  ROU: "geo.romania",
  ZAF: "geo.southAfrica",
  ARE: "geo.uae",
  SAU: "geo.saudiArabia",
  ISR: "geo.israel",
  TUR: "geo.turkey",
  RUS: "geo.russia",
  IDN: "geo.indonesia",
  MYS: "geo.malaysia",
  THA: "geo.thailand",
  PHL: "geo.philippines",
  VNM: "geo.vietnam",
  NZL: "geo.newZealand",
  CHL: "geo.chile",
  COL: "geo.colombia",
  PER: "geo.peru",
  ARG: "geo.argentina",
  LUX: "geo.luxembourg",
};

// Spanish fallback labels for countries (used when no t function available)
const COUNTRY_LABELS_FALLBACK: Record<string, string> = {
  USA: "Estados Unidos", GBR: "Reino Unido", FRA: "Francia", DEU: "Alemania",
  ESP: "España", ITA: "Italia", JPN: "Japón", CHN: "China", CHE: "Suiza",
  CAN: "Canadá", AUS: "Australia", NLD: "Países Bajos", BRA: "Brasil",
  MEX: "México", IND: "India", KOR: "Corea del Sur", TWN: "Taiwán",
  HKG: "Hong Kong", SGP: "Singapur", NOR: "Noruega", SWE: "Suecia",
  DNK: "Dinamarca", FIN: "Finlandia", BEL: "Bélgica", AUT: "Austria",
  IRL: "Irlanda", PRT: "Portugal", GRC: "Grecia", POL: "Polonia",
  CZE: "Rep. Checa", HUN: "Hungría", ROU: "Rumanía", ZAF: "Sudáfrica",
  ARE: "EAU", SAU: "Arabia Saudí", ISR: "Israel", TUR: "Turquía",
  RUS: "Rusia", IDN: "Indonesia", MYS: "Malasia", THA: "Tailandia",
  PHL: "Filipinas", VNM: "Vietnam", NZL: "Nueva Zelanda", CHL: "Chile",
  COL: "Colombia", PER: "Perú", ARG: "Argentina", LUX: "Luxemburgo",
};

// Sector names → i18n keys (for equitySector exposure)
const SECTOR_I18N_KEYS: Record<string, string> = {
  Technology: "sector.technology",
  Healthcare: "sector.healthcare",
  "Financial Services": "sector.financialServices",
  Industrials: "sector.industrials",
  "Consumer Cyclical": "sector.consumerCyclical",
  "Consumer Defensive": "sector.consumerDefensive",
  Energy: "sector.energy",
  "Basic Materials": "sector.basicMaterials",
  "Real Estate": "sector.realEstate",
  Utilities: "sector.utilities",
  "Communication Services": "sector.communications",
};

// Spanish fallback labels for sectors
const SECTOR_LABELS_FALLBACK: Record<string, string> = {
  Technology: "Tecnología", Healthcare: "Salud",
  "Financial Services": "Servicios Financieros", Industrials: "Industrial",
  "Consumer Cyclical": "Consumo Cíclico", "Consumer Defensive": "Consumo Defensivo",
  Energy: "Energía", "Basic Materials": "Materiales Básicos",
  "Real Estate": "Inmobiliario", Utilities: "Servicios Públicos",
  "Communication Services": "Comunicaciones",
};

/**
 * Translate an exposure subtype value to a display label, with optional i18n
 */
function translateExposureSubtype(
  exposureType: string | undefined,
  value: string,
  t?: (key: string) => string
): string {
  if (!exposureType) return value;

  if (exposureType === "country") {
    const i18nKey = COUNTRY_I18N_KEYS[value];
    if (i18nKey) return resolveLabel(i18nKey, COUNTRY_LABELS_FALLBACK[value] || value, t);
    return COUNTRY_LABELS_FALLBACK[value] || value;
  }

  if (exposureType === "equitySector") {
    const i18nKey = SECTOR_I18N_KEYS[value];
    if (i18nKey) return resolveLabel(i18nKey, SECTOR_LABELS_FALLBACK[value] || value, t);
    return SECTOR_LABELS_FALLBACK[value] || value;
  }

  return value;
}

// Compact operator symbols for display labels
// Symbols that are words use i18nKey lookup
const OPERATOR_SYMBOLS: Record<string, string> = {
  equals: ":",
  not_equals: "≠",
  contains: "~",
  not_contains: "!~",
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
  between: ":",
  in: ":",
  not_in: "∉",
  is_empty: "vacío",
  is_not_empty: "no vacío",
  exists: "existe",
  fuzzy: "≈",
};

// i18n keys for operator symbols that contain words
const OPERATOR_SYMBOL_I18N_KEYS: Record<string, string> = {
  is_empty: "opSymbol.empty",
  is_not_empty: "opSymbol.notEmpty",
  exists: "opSymbol.exists",
};

/**
 * Get operator symbol, with optional i18n for word-based symbols
 */
function getOperatorSymbol(operator: string, t?: (key: string) => string): string {
  const i18nKey = OPERATOR_SYMBOL_I18N_KEYS[operator];
  if (i18nKey) {
    return resolveLabel(i18nKey, OPERATOR_SYMBOLS[operator] || operator, t);
  }
  return OPERATOR_SYMBOLS[operator] || operator;
}

/**
 * Generate a complete display label for a filter condition
 * This is the SINGLE source of truth for filter label generation.
 * Use this function everywhere you need to display a filter label.
 *
 * @param t - Optional translation function for i18n support
 */
export function generateFilterDisplayLabel(
  condition: FilterCondition,
  allFilters: ExtendedFilterDefinition[],
  t?: (key: string) => string
): string {
  const filterDef = findFilterDefinition(condition, allFilters);
  const fieldLabel = getFieldLabel(condition, filterDef, t);
  const opSymbol = getOperatorSymbol(condition.operator, t);
  const opDef = OPERATORS[condition.operator];

  // Exposure with subtype (exists operator) - check BEFORE requiresValue
  // because exists has requiresValue=false but we still want to show the subtype
  if (condition.type === "exposure" && condition.exposureSubtype && !opDef?.requiresValue) {
    const subtypeLabel = translateExposureSubtype(condition.exposureType, condition.exposureSubtype, t);
    return `${fieldLabel}: ${subtypeLabel}`;
  }

  // Operators without value (non-exposure)
  if (!opDef?.requiresValue) {
    return `${fieldLabel} ${opSymbol}`;
  }

  // Exposure with weight condition - show weight percentage
  if (condition.type === "exposure" && condition.exposureField === "weight" && condition.value !== undefined) {
    const weightOpSymbol = getOperatorSymbol(condition.operator, t);
    const weightPercent = `${(Number(condition.value) * 100).toFixed(0)}%`;
    if (condition.exposureSubtype) {
      const subtypeLabel = translateExposureSubtype(condition.exposureType, condition.exposureSubtype, t);
      return `${fieldLabel}: ${subtypeLabel} ${weightOpSymbol} ${weightPercent}`;
    }
    return `${fieldLabel} ${weightOpSymbol} ${weightPercent}`;
  }

  // Exposure with fuzzy search (topTenPositions)
  if (condition.type === "exposure" && condition.operator === "fuzzy" && condition.value) {
    return `${fieldLabel}: ${condition.value}`;
  }

  // Format value
  const displayValue = formatFilterValue(condition.value, condition.operator, filterDef, t);

  // For "between" operator, show range format
  if (condition.operator === "between") {
    return `${fieldLabel} ${displayValue}`;
  }

  // For colon-style operators (equals, in), no space before colon
  if (opSymbol === ":") {
    return `${fieldLabel}: ${displayValue}`;
  }

  return `${fieldLabel} ${opSymbol} ${displayValue}`;
}
