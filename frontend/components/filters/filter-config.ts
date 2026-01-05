import {
  Tag,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Layers,
  Landmark,
  ToggleLeft,
  Globe,
  Building,
  BarChart3,
} from "lucide-react";
import type { FilterCategoryConfig, ExtendedFilterDefinition } from "./filter-types";

// Text operators (standard)
const TEXT_OPS = ["equals", "not_equals", "contains", "not_contains", "in", "not_in", "is_empty", "is_not_empty"] as const;

// Text operators with fuzzy support
const TEXT_FUZZY_OPS = ["equals", "not_equals", "contains", "not_contains", "fuzzy", "in", "not_in", "is_empty", "is_not_empty"] as const;

// Number operators
const NUMBER_OPS = ["equals", "not_equals", "gt", "gte", "lt", "lte", "between", "in", "not_in", "is_empty", "is_not_empty"] as const;

// Percent operators
const PERCENT_OPS = ["equals", "not_equals", "gt", "gte", "lt", "lte", "between", "is_empty", "is_not_empty"] as const;

// Category operators
const CATEGORY_OPS = ["equals", "not_equals", "contains", "not_contains", "in", "not_in", "is_empty", "is_not_empty"] as const;

// Boolean operators
const BOOLEAN_OPS = ["equals", "not_equals", "is_empty", "is_not_empty"] as const;

// Exposure operators
const EXPOSURE_OPS = ["exists", "gt", "gte", "lt", "lte"] as const;

// Exposure fuzzy operators
const EXPOSURE_FUZZY_OPS = ["fuzzy"] as const;

/**
 * Complete filter configuration aligned with data-model.md
 * Only includes columns that exist in the SQL view
 */
export const FILTER_CATEGORIES: FilterCategoryConfig[] = [
  // 1. Identification (5 fields)
  {
    id: "identification",
    label: "Identificacion",
    icon: Tag,
    filters: [
      { id: "name", column: "name", label: "Nombre", dataType: "text_fuzzy", operators: [...TEXT_FUZZY_OPS], isFuzzy: true },
      { id: "isin", column: "isin", label: "ISIN", dataType: "text", operators: [...TEXT_OPS] },
      { id: "ticker", column: "ticker", label: "Ticker", dataType: "text", operators: [...TEXT_OPS] },
      { id: "market", column: "market", label: "Mercado", dataType: "text", operators: [...TEXT_OPS] },
      { id: "market_code", column: "market_code", label: "Codigo Mercado", dataType: "text", operators: [...TEXT_OPS] },
    ],
  },

  // 2. Commissions (3 fields - only those in the view)
  {
    id: "commissions",
    label: "Comisiones",
    icon: DollarSign,
    filters: [
      { id: "total_expense_ratio", column: "total_expense_ratio", label: "TER", labelShort: "TER", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "management_fee", column: "management_fee", label: "Comision gestion", labelShort: "Com. Gest.", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_fee", column: "performance_fee", label: "Comision exito", labelShort: "Com. Exito", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
    ],
  },

  // 3. Returns (13 fields)
  {
    id: "returns",
    label: "Rentabilidades",
    icon: TrendingUp,
    filters: [
      { id: "ytd_rate_of_return", column: "ytd_rate_of_return", label: "Rent. YTD", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "mtd_rate_of_return", column: "mtd_rate_of_return", label: "Rent. MTD", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "rate_3m", column: "rate_3m", label: "Rent. 3 meses", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "rate_6m", column: "rate_6m", label: "Rent. 6 meses", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "rate_1y", column: "rate_1y", label: "Rent. 1 año", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "rate_3ya", column: "rate_3ya", label: "Rent. 3 años (anual.)", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "rate_5ya", column: "rate_5ya", label: "Rent. 5 años (anual.)", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2019", column: "performance_2019", label: "Rent. 2019", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2020", column: "performance_2020", label: "Rent. 2020", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2021", column: "performance_2021", label: "Rent. 2021", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2022", column: "performance_2022", label: "Rent. 2022", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2023", column: "performance_2023", label: "Rent. 2023", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2024", column: "performance_2024", label: "Rent. 2024", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
    ],
  },

  // 4. Risk (27 fields split into subcategories)
  {
    id: "risk",
    label: "Riesgo",
    icon: AlertTriangle,
    children: [
      // 4.1 Volatility (9 fields)
      {
        id: "risk_volatility",
        label: "Volatilidad",
        icon: BarChart3,
        filters: [
          { id: "standard_deviation_1y", column: "standard_deviation_1y", label: "Volatilidad 1 año", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "standard_deviation_3y", column: "standard_deviation_3y", label: "Volatilidad 3 años", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "standard_deviation_5y", column: "standard_deviation_5y", label: "Volatilidad 5 años", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "drawdown_1y", column: "drawdown_1y", label: "Drawdown 1 año", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "drawdown_3y", column: "drawdown_3y", label: "Drawdown 3 años", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "drawdown_5y", column: "drawdown_5y", label: "Drawdown 5 años", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "tracking_error_1y", column: "tracking_error_1y", label: "Tracking Error 1 año", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "tracking_error_3y", column: "tracking_error_3y", label: "Tracking Error 3 años", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "tracking_error_5y", column: "tracking_error_5y", label: "Tracking Error 5 años", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
        ],
      },
      // 4.2 Ratios (18 fields)
      {
        id: "risk_ratios",
        label: "Ratios",
        icon: BarChart3,
        filters: [
          { id: "sharpe_ratio_1y", column: "sharpe_ratio_1y", label: "Sharpe 1 año", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "sharpe_ratio_3y", column: "sharpe_ratio_3y", label: "Sharpe 3 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "sharpe_ratio_5y", column: "sharpe_ratio_5y", label: "Sharpe 5 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "alpha_1y", column: "alpha_1y", label: "Alpha 1 año", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "alpha_3y", column: "alpha_3y", label: "Alpha 3 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "alpha_5y", column: "alpha_5y", label: "Alpha 5 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "beta_1y", column: "beta_1y", label: "Beta 1 año", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "beta_3y", column: "beta_3y", label: "Beta 3 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "beta_5y", column: "beta_5y", label: "Beta 5 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "r_squared_1y", column: "r_squared_1y", label: "R2 1 año", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "r_squared_3y", column: "r_squared_3y", label: "R2 3 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "r_squared_5y", column: "r_squared_5y", label: "R2 5 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "information_ratio_1y", column: "information_ratio_1y", label: "Info Ratio 1 año", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "information_ratio_3y", column: "information_ratio_3y", label: "Info Ratio 3 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "information_ratio_5y", column: "information_ratio_5y", label: "Info Ratio 5 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "correlation_1y", column: "correlation_1y", label: "Correlacion 1 año", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "correlation_3y", column: "correlation_3y", label: "Correlacion 3 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "correlation_5y", column: "correlation_5y", label: "Correlacion 5 años", dataType: "number", operators: [...NUMBER_OPS] },
        ],
      },
    ],
  },

  // 5. Classification (7 fields - removed style, added distribution_type)
  {
    id: "classification",
    label: "Clasificacion",
    icon: Layers,
    filters: [
      {
        id: "asset_type", column: "asset_type", label: "Categoría", dataType: "category", operators: [...CATEGORY_OPS],
        options: [
          { value: "Alternative", label: "Alternativo" },
          { value: "Commodities", label: "Materias Primas" },
          { value: "Equity", label: "Renta Variable" },
          { value: "Fixed Income", label: "Renta Fija" },
          { value: "Mixed", label: "Mixto" },
          { value: "Monetary", label: "Monetario" },
          { value: "Multi-Asset", label: "Multi-Activo" },
        ],
      },
      {
        id: "product_type",
        column: "product_type",
        label: "Tipo de producto",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        options: [
          { value: "IF", label: "Fondo de Inversion" },
          { value: "ETF", label: "ETF" },
          { value: "EQ", label: "Accion" },
        ],
      },
      { id: "class_type", column: "class_type", label: "Clase", dataType: "category", operators: [...CATEGORY_OPS] },
      { id: "management_type", column: "management_type", label: "Tipo gestion", dataType: "category", operators: [...CATEGORY_OPS] },
      { id: "market_capitalisation", column: "market_capitalisation", label: "Capitalizacion", dataType: "category", operators: [...CATEGORY_OPS] },
      { id: "distribution_type", column: "distribution_type", label: "Tipo distribucion", dataType: "category", operators: [...CATEGORY_OPS] },
      { id: "geography", column: "geography", label: "Geografia", dataType: "category", operators: [...CATEGORY_OPS] },
      { id: "currency", column: "currency", label: "Divisa", dataType: "category", operators: [...CATEGORY_OPS] },
      { id: "sector_or_theme", column: "sector_or_theme", label: "Sector/Tematica", dataType: "category", operators: [...CATEGORY_OPS] },
    ],
  },

  // 6. Fixed Income (3 fields)
  {
    id: "fixed_income",
    label: "Renta Fija",
    icon: Landmark,
    filters: [
      { id: "fixed_income_term", column: "fixed_income_term", label: "Plazo RF", dataType: "category", operators: [...CATEGORY_OPS] },
      { id: "fixed_income_type", column: "fixed_income_type", label: "Tipo RF", dataType: "category", operators: [...CATEGORY_OPS] },
      { id: "fixed_income_credit_quality", column: "fixed_income_credit_quality", label: "Calidad crediticia", dataType: "category", operators: [...CATEGORY_OPS] },
    ],
  },

  // 7. Indicators (9 fields - updated to match view)
  {
    id: "indicators",
    label: "Indicadores",
    icon: ToggleLeft,
    filters: [
      {
        id: "risk",
        column: "risk",
        label: "Nivel de riesgo (1-7)",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        options: [
          { value: "0", label: "0 - Riesgo minimo" },
          { value: "1", label: "1 - Muy bajo" },
          { value: "2", label: "2 - Bajo" },
          { value: "3", label: "3 - Moderado bajo" },
          { value: "4", label: "4 - Moderado" },
          { value: "5", label: "5 - Moderado alto" },
          { value: "6", label: "6 - Alto" },
          { value: "7", label: "7 - Muy alto" },
        ],
      },
      { id: "ucit_iic_indicator", column: "ucit_iic_indicator", label: "Es UCITS/IIC", dataType: "boolean", operators: [...BOOLEAN_OPS] },
      { id: "nav_hedge_indicator", column: "nav_hedge_indicator", label: "NAV cubierto", dataType: "boolean", operators: [...BOOLEAN_OPS] },
      { id: "fund_of_funds_indicator", column: "fund_of_funds_indicator", label: "Es fondo de fondos", dataType: "boolean", operators: [...BOOLEAN_OPS] },
      { id: "complexity_indicator", column: "complexity_indicator", label: "Es complejo", dataType: "boolean", operators: [...BOOLEAN_OPS] },
      { id: "transferable", column: "transferable", label: "Es traspasable", dataType: "boolean", operators: [...BOOLEAN_OPS] },
      { id: "fund_closing_status", column: "fund_closing_status", label: "Estado cierre", dataType: "text", operators: [...TEXT_OPS] },
      { id: "sustainability_article", column: "sustainability_article", label: "Articulo SFDR", dataType: "category", operators: [...CATEGORY_OPS] },
      { id: "distributes_dividends", column: "distributes_dividends", label: "Distribuye dividendos", dataType: "boolean", operators: [...BOOLEAN_OPS] },
    ],
  },

  // 8. Exposure (6 types)
  {
    id: "exposure",
    label: "Exposicion",
    icon: Globe,
    children: [
      {
        id: "exposure_countries",
        label: "Paises",
        icon: Globe,
        filters: [
          { id: "exp_countries", exposureType: "countries", label: "Pais", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=countries" },
        ],
      },
      {
        id: "exposure_sectors",
        label: "Sectores",
        icon: Layers,
        filters: [
          { id: "exp_equitysector", exposureType: "equitysector", label: "Sector RV", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=equitysector" },
          { id: "exp_bondsector", exposureType: "bondsector", label: "Sector RF", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=bondsector" },
        ],
      },
      {
        id: "exposure_currencies",
        label: "Divisas",
        icon: DollarSign,
        filters: [
          { id: "exp_currencies", exposureType: "currencies", label: "Divisa exposicion", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=currencies" },
        ],
      },
      {
        id: "exposure_assettype",
        label: "Tipo Activo",
        icon: Layers,
        filters: [
          { id: "exp_assettype", exposureType: "assettype", label: "Tipo activo exposicion", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=assettype" },
        ],
      },
      {
        id: "exposure_positions",
        label: "Top 10 Posiciones",
        icon: BarChart3,
        filters: [
          { id: "exp_top10positions", exposureType: "top10positions", label: "Posicion", dataType: "exposure_fuzzy", operators: [...EXPOSURE_FUZZY_OPS] },
        ],
      },
    ],
  },

  // 9. Manager & Special (3 text fields)
  {
    id: "manager",
    label: "Gestora y Otros",
    icon: Building,
    filters: [
      { id: "management_company_name", column: "management_company_name", label: "Gestora", dataType: "text_fuzzy", operators: [...TEXT_FUZZY_OPS], isFuzzy: true },
      { id: "focus_list", column: "focus_list", label: "Lista destacada", dataType: "text_fuzzy", operators: [...TEXT_FUZZY_OPS], isFuzzy: true },
      { id: "fund_group_code", column: "fund_group_code", label: "Codigo grupo", dataType: "text", operators: [...TEXT_OPS] },
    ],
  },
];

/**
 * Flatten all filters from categories (including nested children)
 */
export function getAllFilters(categories: FilterCategoryConfig[] = FILTER_CATEGORIES): ExtendedFilterDefinition[] {
  const filters: ExtendedFilterDefinition[] = [];

  function traverse(cats: FilterCategoryConfig[]) {
    for (const cat of cats) {
      if (cat.filters) {
        filters.push(...cat.filters);
      }
      if (cat.children) {
        traverse(cat.children);
      }
    }
  }

  traverse(categories);
  return filters;
}

/**
 * Find a filter definition by id
 */
export function findFilterById(id: string): ExtendedFilterDefinition | undefined {
  return getAllFilters().find((f) => f.id === id);
}

/**
 * Find a filter definition by column name
 */
export function findFilterByColumn(column: string): ExtendedFilterDefinition | undefined {
  return getAllFilters().find((f) => f.column === column);
}

/**
 * Get filters grouped by category for UI display
 */
export function getFiltersByCategory(): Map<string, ExtendedFilterDefinition[]> {
  const result = new Map<string, ExtendedFilterDefinition[]>();

  function traverse(cats: FilterCategoryConfig[], parentLabel = "") {
    for (const cat of cats) {
      const label = parentLabel ? `${parentLabel} > ${cat.label}` : cat.label;
      if (cat.filters && cat.filters.length > 0) {
        result.set(label, cat.filters);
      }
      if (cat.children) {
        traverse(cat.children, cat.label);
      }
    }
  }

  traverse(FILTER_CATEGORIES);
  return result;
}

// ============================================================================
// Quick Filters Configuration
// ============================================================================

/**
 * IDs of the 4 quick filter fields shown in the compact form.
 * These map to columns in filter-config.ts definitions.
 */
export const QUICK_FILTER_IDS = [
  "product_type",
  "asset_type",
  "currency",
  "risk",
  "management_company_name",
] as const;

export type QuickFilterId = (typeof QUICK_FILTER_IDS)[number];

/**
 * Get filter definitions for quick filters
 */
export function getQuickFilterDefinitions(): ExtendedFilterDefinition[] {
  return QUICK_FILTER_IDS.map((id) => findFilterById(id)).filter(
    (f): f is ExtendedFilterDefinition => f !== undefined
  );
}

/**
 * Check if a filter ID is a quick filter
 */
export function isQuickFilter(id: string): id is QuickFilterId {
  return (QUICK_FILTER_IDS as readonly string[]).includes(id);
}
