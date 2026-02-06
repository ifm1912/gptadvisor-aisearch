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
}

// Operator metadata for UI rendering
export interface OperatorDefinition {
  value: FilterOperator;
  label: string;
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
  icon: LucideIcon;
  children?: FilterCategoryConfig[];      // Subcategories
  filters?: ExtendedFilterDefinition[];
}

// Operators configuration with metadata
export const OPERATORS: Record<FilterOperator, OperatorDefinition> = {
  equals: { value: "equals", label: "Igual a", requiresValue: true, valueType: "single" },
  not_equals: { value: "not_equals", label: "Distinto de", requiresValue: true, valueType: "single" },
  contains: { value: "contains", label: "Contiene", requiresValue: true, valueType: "single" },
  not_contains: { value: "not_contains", label: "No contiene", requiresValue: true, valueType: "single" },
  gt: { value: "gt", label: "Mayor que", requiresValue: true, valueType: "single" },
  gte: { value: "gte", label: "Mayor o igual", requiresValue: true, valueType: "single" },
  lt: { value: "lt", label: "Menor que", requiresValue: true, valueType: "single" },
  lte: { value: "lte", label: "Menor o igual", requiresValue: true, valueType: "single" },
  between: { value: "between", label: "Entre", requiresValue: true, valueType: "range" },
  in: { value: "in", label: "Es uno de", requiresValue: true, valueType: "array" },
  not_in: { value: "not_in", label: "No es uno de", requiresValue: true, valueType: "array" },
  is_empty: { value: "is_empty", label: "Es nulo", requiresValue: false, valueType: "none" },
  is_not_empty: { value: "is_not_empty", label: "No es nulo", requiresValue: false, valueType: "none" },
  exists: { value: "exists", label: "Existe", requiresValue: false, valueType: "none" },
  fuzzy: { value: "fuzzy", label: "Busqueda aproximada", requiresValue: true, valueType: "single" },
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
  loadOptionsFrom?: string;
  useFuzzy?: boolean;
}[] = [
  { type: "country", label: "Paises", loadOptionsFrom: "/api/v1/filters/exposure-options?type=country" },
  { type: "equitySector", label: "Sector RV", loadOptionsFrom: "/api/v1/filters/exposure-options?type=equitySector" },
  { type: "bondSector", label: "Sector RF", loadOptionsFrom: "/api/v1/filters/exposure-options?type=bondSector" },
  { type: "currency", label: "Divisas", loadOptionsFrom: "/api/v1/filters/exposure-options?type=currency" },
  { type: "assetType", label: "Tipo activo", loadOptionsFrom: "/api/v1/filters/exposure-options?type=assetType" },
  { type: "topTenPositions", label: "Top 10 posiciones", useFuzzy: true },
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
 * Get field label from filter definition
 */
export function getFieldLabel(
  condition: FilterCondition,
  filterDef?: ExtendedFilterDefinition
): string {
  if (filterDef) {
    return filterDef.labelShort || filterDef.label;
  }
  return condition.column || condition.exposureType || "Filtro";
}

/**
 * Translate a raw value using filter options
 */
export function translateValue(
  value: unknown,
  filterDef?: ExtendedFilterDefinition
): string {
  if (value === null || value === undefined) return "";

  // If filter has options, try to find the label for the value
  if (filterDef?.options && typeof value === "string") {
    const option = filterDef.options.find((opt) => opt.value === value);
    if (option) return option.label;
  }

  // Handle arrays
  if (Array.isArray(value)) {
    return value
      .map((v) => translateValue(v, filterDef))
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
  filterDef?: ExtendedFilterDefinition
): string {
  if (value === null || value === undefined) return "";

  // Between operator: show "X y Y"
  if (operator === "between" && Array.isArray(value) && value.length === 2) {
    const v1 = translateValue(value[0], filterDef);
    const v2 = translateValue(value[1], filterDef);
    return `${v1} y ${v2}`;
  }

  return translateValue(value, filterDef);
}

// ISO country codes to display names (for exposure filter chips)
const COUNTRY_LABELS: Record<string, string> = {
  USA: "Estados Unidos",
  GBR: "Reino Unido",
  FRA: "Francia",
  DEU: "Alemania",
  ESP: "España",
  ITA: "Italia",
  JPN: "Japón",
  CHN: "China",
  CHE: "Suiza",
  CAN: "Canadá",
  AUS: "Australia",
  NLD: "Países Bajos",
  BRA: "Brasil",
  MEX: "México",
  IND: "India",
  KOR: "Corea del Sur",
  TWN: "Taiwán",
  HKG: "Hong Kong",
  SGP: "Singapur",
  NOR: "Noruega",
  SWE: "Suecia",
  DNK: "Dinamarca",
  FIN: "Finlandia",
  BEL: "Bélgica",
  AUT: "Austria",
  IRL: "Irlanda",
  PRT: "Portugal",
  GRC: "Grecia",
  POL: "Polonia",
  CZE: "Rep. Checa",
  HUN: "Hungría",
  ROU: "Rumanía",
  ZAF: "Sudáfrica",
  ARE: "EAU",
  SAU: "Arabia Saudí",
  ISR: "Israel",
  TUR: "Turquía",
  RUS: "Rusia",
  IDN: "Indonesia",
  MYS: "Malasia",
  THA: "Tailandia",
  PHL: "Filipinas",
  VNM: "Vietnam",
  NZL: "Nueva Zelanda",
  CHL: "Chile",
  COL: "Colombia",
  PER: "Perú",
  ARG: "Argentina",
  LUX: "Luxemburgo",
};

// Sector labels for equitySector exposure
const SECTOR_LABELS: Record<string, string> = {
  Technology: "Tecnología",
  Healthcare: "Salud",
  "Financial Services": "Servicios Financieros",
  Industrials: "Industrial",
  "Consumer Cyclical": "Consumo Cíclico",
  "Consumer Defensive": "Consumo Defensivo",
  Energy: "Energía",
  "Basic Materials": "Materiales Básicos",
  "Real Estate": "Inmobiliario",
  Utilities: "Servicios Públicos",
  "Communication Services": "Comunicaciones",
};

/**
 * Translate an exposure subtype value to a display label
 */
function translateExposureSubtype(exposureType: string | undefined, value: string): string {
  if (!exposureType) return value;

  if (exposureType === "country" && COUNTRY_LABELS[value]) {
    return COUNTRY_LABELS[value];
  }

  if (exposureType === "equitySector" && SECTOR_LABELS[value]) {
    return SECTOR_LABELS[value];
  }

  return value;
}

// Compact operator symbols for display labels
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

/**
 * Generate a complete display label for a filter condition
 * This is the SINGLE source of truth for filter label generation.
 * Use this function everywhere you need to display a filter label.
 */
export function generateFilterDisplayLabel(
  condition: FilterCondition,
  allFilters: ExtendedFilterDefinition[]
): string {
  const filterDef = findFilterDefinition(condition, allFilters);
  const fieldLabel = getFieldLabel(condition, filterDef);
  const opSymbol = OPERATOR_SYMBOLS[condition.operator] || condition.operator;
  const opDef = OPERATORS[condition.operator];

  // Exposure with subtype (exists operator) - check BEFORE requiresValue
  // because exists has requiresValue=false but we still want to show the subtype
  if (condition.type === "exposure" && condition.exposureSubtype && !opDef?.requiresValue) {
    const subtypeLabel = translateExposureSubtype(condition.exposureType, condition.exposureSubtype);
    return `${fieldLabel}: ${subtypeLabel}`;
  }

  // Operators without value (non-exposure)
  if (!opDef?.requiresValue) {
    return `${fieldLabel} ${opSymbol}`;
  }

  // Exposure with weight condition - show weight percentage
  if (condition.type === "exposure" && condition.exposureField === "weight" && condition.value !== undefined) {
    const weightOpSymbol = OPERATOR_SYMBOLS[condition.operator] || condition.operator;
    const weightPercent = `${(Number(condition.value) * 100).toFixed(0)}%`;
    if (condition.exposureSubtype) {
      const subtypeLabel = translateExposureSubtype(condition.exposureType, condition.exposureSubtype);
      return `${fieldLabel}: ${subtypeLabel} ${weightOpSymbol} ${weightPercent}`;
    }
    return `${fieldLabel} ${weightOpSymbol} ${weightPercent}`;
  }

  // Exposure with fuzzy search (topTenPositions)
  if (condition.type === "exposure" && condition.operator === "fuzzy" && condition.value) {
    return `${fieldLabel}: ${condition.value}`;
  }

  // Format value
  const displayValue = formatFilterValue(condition.value, condition.operator, filterDef);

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
