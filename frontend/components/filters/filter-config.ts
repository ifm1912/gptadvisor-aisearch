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
const EXPOSURE_FUZZY_OPS = ["fuzzy", "gte"] as const;

/**
 * Complete filter configuration aligned with data-model.md
 * Only includes columns that exist in the SQL view
 */
export const FILTER_CATEGORIES: FilterCategoryConfig[] = [
  // 1. Identification (5 fields)
  {
    id: "identification",
    label: "Identificación",
    icon: Tag,
    filters: [
      { id: "name", column: "name", label: "Nombre", dataType: "text_fuzzy", operators: [...TEXT_FUZZY_OPS], isFuzzy: true },
      { id: "isin", column: "isin", label: "ISIN", dataType: "text", operators: [...TEXT_OPS] },
      { id: "ticker", column: "ticker", label: "Ticker", dataType: "text", operators: [...TEXT_OPS] },
      { id: "market", column: "market", label: "Mercado", dataType: "text", operators: [...TEXT_OPS] },
      { id: "market_code", column: "market_code", label: "Código Mercado", dataType: "text", operators: [...TEXT_OPS] },
    ],
  },

  // 2. Commissions (3 fields - only those in the view)
  {
    id: "commissions",
    label: "Comisiones",
    icon: DollarSign,
    filters: [
      { id: "total_expense_ratio", column: "total_expense_ratio", label: "TER", labelShort: "TER", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "management_fee", column: "management_fee", label: "Comisión de gestión", labelShort: "Com. Gest.", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_fee", column: "performance_fee", label: "Comisión de éxito", labelShort: "Com. Éxito", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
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
      { id: "performance_2025", column: "performance_2025", label: "Rent. 2025", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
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
          { id: "correlation_1y", column: "correlation_1y", label: "Correlación 1 año", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "correlation_3y", column: "correlation_3y", label: "Correlación 3 años", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "correlation_5y", column: "correlation_5y", label: "Correlación 5 años", dataType: "number", operators: [...NUMBER_OPS] },
        ],
      },
    ],
  },

  // 5. Classification (7 fields - removed style, added distribution_type)
  {
    id: "classification",
    label: "Clasificación",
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
          { value: "IF", label: "Fondo" },
          { value: "ETF", label: "ETF" },
          { value: "EQ", label: "Acción" },
        ],
      },
      { id: "management_type", column: "management_type", label: "Tipo gestión", dataType: "category", operators: [...CATEGORY_OPS], loadOptionsFrom: "/api/v1/filters/column-options?column=management_type" },
      {
        id: "market_capitalisation",
        column: "market_capitalisation",
        label: "Capitalización",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Large Cap", label: "Gran Capitalización" },
          { value: "Mid Cap", label: "Mediana Capitalización" },
          { value: "Small Cap", label: "Pequeña Capitalización" },
        ],
      },
      {
        id: "distribution_type",
        column: "distribution_type",
        label: "Tipo distribución",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Accumulation", label: "Acumulación" },
          { value: "Distribution", label: "Distribución" },
        ],
      },
      {
        id: "geography",
        column: "geography",
        label: "Geografía",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Global", label: "Global" },
          { value: "USA", label: "Estados Unidos" },
          { value: "Europe", label: "Europa" },
          { value: "Emerging Markets", label: "Mercados Emergentes" },
          { value: "Japan", label: "Japón" },
          { value: "China", label: "China" },
          { value: "Asia", label: "Asia" },
          { value: "Germany", label: "Alemania" },
          { value: "Italy", label: "Italia" },
          { value: "France", label: "Francia" },
          { value: "United Kingdom", label: "Reino Unido" },
          { value: "India", label: "India" },
          { value: "Spain", label: "España" },
          { value: "Pacific", label: "Pacífico" },
          { value: "Canada", label: "Canadá" },
          { value: "Switzerland", label: "Suiza" },
          { value: "Brazil", label: "Brasil" },
          { value: "Latin America", label: "Latinoamérica" },
          { value: "Australia", label: "Australia" },
          { value: "Nordic", label: "Nórdico" },
          { value: "Sweden", label: "Suecia" },
          { value: "Norway", label: "Noruega" },
          { value: "New Zealand", label: "Nueva Zelanda" },
          { value: "Taiwan", label: "Taiwán" },
          { value: "Singapore", label: "Singapur" },
          { value: "Poland", label: "Polonia" },
          { value: "Frontier Markets", label: "Mercados Frontera" },
          { value: "Vietnam", label: "Vietnam" },
          { value: "Africa", label: "África" },
          { value: "Middle East", label: "Oriente Medio" },
          { value: "Hong Kong", label: "Hong Kong" },
          { value: "Bermuda", label: "Bermudas" },
          { value: "Denmark", label: "Dinamarca" },
          { value: "South Korea", label: "Corea del Sur" },
          { value: "Korea", label: "Corea" },
          { value: "Russia", label: "Rusia" },
          { value: "Indonesia", label: "Indonesia" },
          { value: "Luxembourg", label: "Luxemburgo" },
          { value: "Ireland", label: "Irlanda" },
          { value: "Mexico", label: "México" },
        ],
      },
      {
        id: "currency",
        column: "currency",
        label: "Divisa",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "EUR", label: "EUR" },
          { value: "USD", label: "USD" },
          { value: "GBP", label: "GBP" },
          { value: "CHF", label: "CHF" },
          { value: "JPY", label: "JPY" },
          { value: "SGD", label: "SGD" },
          { value: "SEK", label: "SEK" },
          { value: "AUD", label: "AUD" },
          { value: "HKD", label: "HKD" },
          { value: "NOK", label: "NOK" },
          { value: "CNH", label: "CNH" },
          { value: "CAD", label: "CAD" },
          { value: "PLN", label: "PLN" },
          { value: "CZK", label: "CZK" },
          { value: "ZAR", label: "ZAR" },
          { value: "NZD", label: "NZD" },
          { value: "DKK", label: "DKK" },
          { value: "Hedged", label: "Hedged" },
          { value: "CNY", label: "CNY" },
          { value: "HUF", label: "HUF" },
          { value: "BRL", label: "BRL" },
          { value: "MXN", label: "MXN" },
          { value: "CLP", label: "CLP" },
        ],
      },
      {
        id: "sector_or_theme",
        column: "sector_or_theme",
        label: "Sector/Temática",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Technology", label: "Tecnología" },
          { value: "Industry", label: "Industria" },
          { value: "Financial Services", label: "Servicios Financieros" },
          { value: "Health", label: "Salud" },
          { value: "Real Estate", label: "Inmobiliario" },
          { value: "Materials", label: "Materiales" },
          { value: "Consumer Cyclical", label: "Consumo Cíclico" },
          { value: "Infrastructure", label: "Infraestructura" },
          { value: "Utilities", label: "Servicios Públicos" },
          { value: "Consumer Defensive", label: "Consumo Defensivo" },
          { value: "Energy", label: "Energía" },
          { value: "Gold", label: "Oro" },
          { value: "Biotechnology", label: "Biotecnología" },
          { value: "Defense", label: "Defensa" },
          { value: "Communication Services", label: "Servicios de Comunicación" },
          { value: "Consumer Staples", label: "Bienes de Consumo Básico" },
          { value: "Finance", label: "Finanzas" },
          { value: "Venture Capital Fund", label: "Fondo de Capital Riesgo" },
        ],
      },
    ],
  },

  // 6. Fixed Income (3 fields)
  {
    id: "fixed_income",
    label: "Renta Fija",
    icon: Landmark,
    filters: [
      {
        id: "fixed_income_term",
        column: "fixed_income_term",
        label: "Plazo RF",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Short-term", label: "Corto Plazo" },
          { value: "Long-term", label: "Largo Plazo" },
        ],
      },
      {
        id: "fixed_income_type",
        column: "fixed_income_type",
        label: "Tipo RF",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Aggregate", label: "Agregado" },
          { value: "Corporate", label: "Corporativo" },
          { value: "Government", label: "Gubernamental" },
          { value: "Inflation-Indexed", label: "Indexado a Inflación" },
        ],
      },
      { id: "fixed_income_credit_quality", column: "fixed_income_credit_quality", label: "Calidad crediticia", dataType: "category", operators: [...CATEGORY_OPS], loadOptionsFrom: "/api/v1/filters/column-options?column=fixed_income_credit_quality" },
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
          { value: "0", label: "0 - Riesgo mínimo" },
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
      { id: "sustainability_article", column: "sustainability_article", label: "Artículo SFDR", dataType: "category", operators: [...CATEGORY_OPS], loadOptionsFrom: "/api/v1/filters/column-options?column=sustainability_article" },
      { id: "distributes_dividends", column: "distributes_dividends", label: "Distribuye dividendos", dataType: "boolean", operators: [...BOOLEAN_OPS] },
    ],
  },

  // 8. Exposure (6 types)
  {
    id: "exposure",
    label: "Exposición",
    icon: Globe,
    children: [
      {
        id: "exposure_countries",
        label: "Países",
        icon: Globe,
        filters: [
          { id: "exp_countries", exposureType: "country", label: "País", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=country" },
        ],
      },
      {
        id: "exposure_sectors",
        label: "Sectores",
        icon: Layers,
        filters: [
          { id: "exp_equitysector", exposureType: "equitySector", label: "Sector RV", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=equitySector" },
          { id: "exp_bondsector", exposureType: "bondSector", label: "Sector RF", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=bondSector" },
        ],
      },
      {
        id: "exposure_currencies",
        label: "Divisas",
        icon: DollarSign,
        filters: [
          { id: "exp_currencies", exposureType: "currency", label: "Divisa exposición", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=currency" },
        ],
      },
      {
        id: "exposure_assettype",
        label: "Tipo Activo",
        icon: Layers,
        filters: [
          { id: "exp_assettype", exposureType: "assetType", label: "Tipo activo exposición", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=assetType" },
        ],
      },
      {
        id: "exposure_positions",
        label: "Top 10 Posiciones",
        icon: BarChart3,
        filters: [
          { id: "exp_top10positions", exposureType: "topTenPositions", label: "Posición", dataType: "exposure_fuzzy", operators: [...EXPOSURE_FUZZY_OPS] },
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
      { id: "fund_group_code", column: "fund_group_code", label: "Código grupo", dataType: "text", operators: [...TEXT_OPS] },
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
