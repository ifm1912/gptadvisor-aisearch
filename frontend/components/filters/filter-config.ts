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
    i18nKey: "filterCat.identification",
    icon: Tag,
    filters: [
      { id: "name", column: "name", label: "Nombre", i18nKey: "filter.name", dataType: "text_fuzzy", operators: [...TEXT_FUZZY_OPS], isFuzzy: true },
      { id: "isin", column: "isin", label: "ISIN", i18nKey: "filter.isin", dataType: "text", operators: [...TEXT_OPS] },
      { id: "ticker", column: "ticker", label: "Ticker", i18nKey: "filter.ticker", dataType: "text", operators: [...TEXT_OPS] },
      { id: "market", column: "market", label: "Mercado", i18nKey: "filter.market", dataType: "text", operators: [...TEXT_OPS] },
      { id: "market_code", column: "market_code", label: "Código Mercado", i18nKey: "filter.marketCode", dataType: "text", operators: [...TEXT_OPS] },
    ],
  },

  // 2. Commissions (3 fields - only those in the view)
  {
    id: "commissions",
    label: "Comisiones",
    i18nKey: "filterCat.fees",
    icon: DollarSign,
    filters: [
      { id: "total_expense_ratio", column: "total_expense_ratio", label: "TER", labelShort: "TER", i18nKey: "filter.ter", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "management_fee", column: "management_fee", label: "Comisión de gestión", labelShort: "Com. Gest.", i18nKey: "filter.managementFee", i18nKeyShort: "filter.managementFeeShort", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_fee", column: "performance_fee", label: "Comisión de éxito", labelShort: "Com. Éxito", i18nKey: "filter.performanceFee", i18nKeyShort: "filter.performanceFeeShort", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
    ],
  },

  // 3. Returns (13 fields)
  {
    id: "returns",
    label: "Rentabilidades",
    i18nKey: "filterCat.returns",
    icon: TrendingUp,
    filters: [
      { id: "ytd_rate_of_return", column: "ytd_rate_of_return", label: "Rent. YTD", i18nKey: "filter.returnYTD", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "mtd_rate_of_return", column: "mtd_rate_of_return", label: "Rent. MTD", i18nKey: "filter.returnMTD", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "rate_3m", column: "rate_3m", label: "Rent. 3 meses", i18nKey: "filter.return3M", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "rate_6m", column: "rate_6m", label: "Rent. 6 meses", i18nKey: "filter.return6M", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "rate_1y", column: "rate_1y", label: "Rent. 1 año", i18nKey: "filter.return1Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "rate_3ya", column: "rate_3ya", label: "Rent. 3 años (anual.)", i18nKey: "filter.return3Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "rate_5ya", column: "rate_5ya", label: "Rent. 5 años (anual.)", i18nKey: "filter.return5Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2019", column: "performance_2019", label: "Rent. 2019", i18nKey: "filter.return2019", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2020", column: "performance_2020", label: "Rent. 2020", i18nKey: "filter.return2020", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2021", column: "performance_2021", label: "Rent. 2021", i18nKey: "filter.return2021", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2022", column: "performance_2022", label: "Rent. 2022", i18nKey: "filter.return2022", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2023", column: "performance_2023", label: "Rent. 2023", i18nKey: "filter.return2023", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2024", column: "performance_2024", label: "Rent. 2024", i18nKey: "filter.return2024", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
      { id: "performance_2025", column: "performance_2025", label: "Rent. 2025", i18nKey: "filter.return2025", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
    ],
  },

  // 4. Risk (27 fields split into subcategories)
  {
    id: "risk",
    label: "Riesgo",
    i18nKey: "filterCat.risk",
    icon: AlertTriangle,
    children: [
      // 4.1 Volatility (9 fields)
      {
        id: "risk_volatility",
        label: "Volatilidad",
        i18nKey: "filterSub.volatility",
        icon: BarChart3,
        filters: [
          { id: "standard_deviation_1y", column: "standard_deviation_1y", label: "Volatilidad 1 año", i18nKey: "filter.vol1Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "standard_deviation_3y", column: "standard_deviation_3y", label: "Volatilidad 3 años", i18nKey: "filter.vol3Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "standard_deviation_5y", column: "standard_deviation_5y", label: "Volatilidad 5 años", i18nKey: "filter.vol5Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "drawdown_1y", column: "drawdown_1y", label: "Drawdown 1 año", i18nKey: "filter.drawdown1Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "drawdown_3y", column: "drawdown_3y", label: "Drawdown 3 años", i18nKey: "filter.drawdown3Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "drawdown_5y", column: "drawdown_5y", label: "Drawdown 5 años", i18nKey: "filter.drawdown5Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "tracking_error_1y", column: "tracking_error_1y", label: "Tracking Error 1 año", i18nKey: "filter.trackingError1Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "tracking_error_3y", column: "tracking_error_3y", label: "Tracking Error 3 años", i18nKey: "filter.trackingError3Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
          { id: "tracking_error_5y", column: "tracking_error_5y", label: "Tracking Error 5 años", i18nKey: "filter.trackingError5Y", dataType: "percent", operators: [...PERCENT_OPS], unit: "percent" },
        ],
      },
      // 4.2 Ratios (18 fields)
      {
        id: "risk_ratios",
        label: "Ratios",
        i18nKey: "filterSub.ratios",
        icon: BarChart3,
        filters: [
          { id: "sharpe_ratio_1y", column: "sharpe_ratio_1y", label: "Sharpe 1 año", i18nKey: "filter.sharpe1Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "sharpe_ratio_3y", column: "sharpe_ratio_3y", label: "Sharpe 3 años", i18nKey: "filter.sharpe3Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "sharpe_ratio_5y", column: "sharpe_ratio_5y", label: "Sharpe 5 años", i18nKey: "filter.sharpe5Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "alpha_1y", column: "alpha_1y", label: "Alpha 1 año", i18nKey: "filter.alpha1Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "alpha_3y", column: "alpha_3y", label: "Alpha 3 años", i18nKey: "filter.alpha3Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "alpha_5y", column: "alpha_5y", label: "Alpha 5 años", i18nKey: "filter.alpha5Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "beta_1y", column: "beta_1y", label: "Beta 1 año", i18nKey: "filter.beta1Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "beta_3y", column: "beta_3y", label: "Beta 3 años", i18nKey: "filter.beta3Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "beta_5y", column: "beta_5y", label: "Beta 5 años", i18nKey: "filter.beta5Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "r_squared_1y", column: "r_squared_1y", label: "R2 1 año", i18nKey: "filter.r21Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "r_squared_3y", column: "r_squared_3y", label: "R2 3 años", i18nKey: "filter.r23Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "r_squared_5y", column: "r_squared_5y", label: "R2 5 años", i18nKey: "filter.r25Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "information_ratio_1y", column: "information_ratio_1y", label: "Info Ratio 1 año", i18nKey: "filter.ir1Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "information_ratio_3y", column: "information_ratio_3y", label: "Info Ratio 3 años", i18nKey: "filter.ir3Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "information_ratio_5y", column: "information_ratio_5y", label: "Info Ratio 5 años", i18nKey: "filter.ir5Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "correlation_1y", column: "correlation_1y", label: "Correlación 1 año", i18nKey: "filter.corr1Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "correlation_3y", column: "correlation_3y", label: "Correlación 3 años", i18nKey: "filter.corr3Y", dataType: "number", operators: [...NUMBER_OPS] },
          { id: "correlation_5y", column: "correlation_5y", label: "Correlación 5 años", i18nKey: "filter.corr5Y", dataType: "number", operators: [...NUMBER_OPS] },
        ],
      },
    ],
  },

  // 5. Classification (7 fields - removed style, added distribution_type)
  {
    id: "classification",
    label: "Clasificación",
    i18nKey: "filterCat.classification",
    icon: Layers,
    filters: [
      {
        id: "asset_type", column: "asset_type", label: "Categoría", i18nKey: "filter.category", dataType: "category", operators: [...CATEGORY_OPS],
        options: [
          { value: "Alternative", label: "Alternativo", i18nKey: "option.alternative" },
          { value: "Commodities", label: "Materias Primas", i18nKey: "option.commodities" },
          { value: "Equity", label: "Renta Variable", i18nKey: "option.equity" },
          { value: "Fixed Income", label: "Renta Fija", i18nKey: "option.fixedIncome" },
          { value: "Mixed", label: "Mixto", i18nKey: "option.mixed" },
          { value: "Monetary", label: "Monetario", i18nKey: "option.monetary" },
          { value: "Multi-Asset", label: "Multi-Activo", i18nKey: "option.multiAsset" },
        ],
      },
      {
        id: "product_type",
        column: "product_type",
        label: "Tipo de producto",
        i18nKey: "filter.productType",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        options: [
          { value: "IF", label: "Fondo", i18nKey: "option.fund" },
          { value: "ETF", label: "ETF", i18nKey: "option.etf" },
          { value: "EQ", label: "Acción", i18nKey: "option.stock" },
        ],
      },
      { id: "management_type", column: "management_type", label: "Tipo gestión", i18nKey: "filter.managementType", dataType: "category", operators: [...CATEGORY_OPS], loadOptionsFrom: "/api/v1/filters/column-options?column=management_type" },
      {
        id: "market_capitalisation",
        column: "market_capitalisation",
        label: "Capitalización",
        i18nKey: "filter.marketCap",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Large Cap", label: "Gran Capitalización", i18nKey: "option.largeCap" },
          { value: "Mid Cap", label: "Mediana Capitalización", i18nKey: "option.midCap" },
          { value: "Small Cap", label: "Pequeña Capitalización", i18nKey: "option.smallCap" },
        ],
      },
      {
        id: "distribution_type",
        column: "distribution_type",
        label: "Tipo distribución",
        i18nKey: "filter.distributionType",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Accumulation", label: "Acumulación", i18nKey: "option.accumulation" },
          { value: "Distribution", label: "Distribución", i18nKey: "option.distribution" },
        ],
      },
      {
        id: "geography",
        column: "geography",
        label: "Geografía",
        i18nKey: "filter.geography",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Global", label: "Global", i18nKey: "geo.global" },
          { value: "USA", label: "Estados Unidos", i18nKey: "geo.usa" },
          { value: "Europe", label: "Europa", i18nKey: "geo.europe" },
          { value: "Emerging Markets", label: "Mercados Emergentes", i18nKey: "geo.emergingMarkets" },
          { value: "Japan", label: "Japón", i18nKey: "geo.japan" },
          { value: "China", label: "China", i18nKey: "geo.china" },
          { value: "Asia", label: "Asia", i18nKey: "geo.asia" },
          { value: "Germany", label: "Alemania", i18nKey: "geo.germany" },
          { value: "Italy", label: "Italia", i18nKey: "geo.italy" },
          { value: "France", label: "Francia", i18nKey: "geo.france" },
          { value: "United Kingdom", label: "Reino Unido", i18nKey: "geo.uk" },
          { value: "India", label: "India", i18nKey: "geo.india" },
          { value: "Spain", label: "España", i18nKey: "geo.spain" },
          { value: "Pacific", label: "Pacífico", i18nKey: "geo.pacific" },
          { value: "Canada", label: "Canadá", i18nKey: "geo.canada" },
          { value: "Switzerland", label: "Suiza", i18nKey: "geo.switzerland" },
          { value: "Brazil", label: "Brasil", i18nKey: "geo.brazil" },
          { value: "Latin America", label: "Latinoamérica", i18nKey: "geo.latam" },
          { value: "Australia", label: "Australia", i18nKey: "geo.australia" },
          { value: "Nordic", label: "Nórdico", i18nKey: "geo.nordic" },
          { value: "Sweden", label: "Suecia", i18nKey: "geo.sweden" },
          { value: "Norway", label: "Noruega", i18nKey: "geo.norway" },
          { value: "New Zealand", label: "Nueva Zelanda", i18nKey: "geo.newZealand" },
          { value: "Taiwan", label: "Taiwán", i18nKey: "geo.taiwan" },
          { value: "Singapore", label: "Singapur", i18nKey: "geo.singapore" },
          { value: "Poland", label: "Polonia", i18nKey: "geo.poland" },
          { value: "Frontier Markets", label: "Mercados Frontera", i18nKey: "geo.frontierMarkets" },
          { value: "Vietnam", label: "Vietnam", i18nKey: "geo.vietnam" },
          { value: "Africa", label: "África", i18nKey: "geo.africa" },
          { value: "Middle East", label: "Oriente Medio", i18nKey: "geo.middleEast" },
          { value: "Hong Kong", label: "Hong Kong", i18nKey: "geo.hongKong" },
          { value: "Bermuda", label: "Bermudas", i18nKey: "geo.bermuda" },
          { value: "Denmark", label: "Dinamarca", i18nKey: "geo.denmark" },
          { value: "South Korea", label: "Corea del Sur", i18nKey: "geo.southKorea" },
          { value: "Korea", label: "Corea", i18nKey: "geo.korea" },
          { value: "Russia", label: "Rusia", i18nKey: "geo.russia" },
          { value: "Indonesia", label: "Indonesia", i18nKey: "geo.indonesia" },
          { value: "Luxembourg", label: "Luxemburgo", i18nKey: "geo.luxembourg" },
          { value: "Ireland", label: "Irlanda", i18nKey: "geo.ireland" },
          { value: "Mexico", label: "México", i18nKey: "geo.mexico" },
        ],
      },
      {
        id: "currency",
        column: "currency",
        label: "Divisa",
        i18nKey: "filter.currency",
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
        i18nKey: "filter.sectorTheme",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Technology", label: "Tecnología", i18nKey: "option.technology" },
          { value: "Industry", label: "Industria", i18nKey: "option.industry" },
          { value: "Financial Services", label: "Servicios Financieros", i18nKey: "option.financialServices" },
          { value: "Health", label: "Salud", i18nKey: "option.health" },
          { value: "Real Estate", label: "Inmobiliario", i18nKey: "option.realEstate" },
          { value: "Materials", label: "Materiales", i18nKey: "option.materials" },
          { value: "Consumer Cyclical", label: "Consumo Cíclico", i18nKey: "option.consumerCyclical" },
          { value: "Infrastructure", label: "Infraestructura", i18nKey: "option.infrastructure" },
          { value: "Utilities", label: "Servicios Públicos", i18nKey: "option.utilities" },
          { value: "Consumer Defensive", label: "Consumo Defensivo", i18nKey: "option.consumerDefensive" },
          { value: "Energy", label: "Energía", i18nKey: "option.energy" },
          { value: "Gold", label: "Oro", i18nKey: "option.gold" },
          { value: "Biotechnology", label: "Biotecnología", i18nKey: "option.biotechnology" },
          { value: "Defense", label: "Defensa", i18nKey: "option.defense" },
          { value: "Communication Services", label: "Servicios de Comunicación", i18nKey: "option.communicationServices" },
          { value: "Consumer Staples", label: "Bienes de Consumo Básico", i18nKey: "option.consumerStaples" },
          { value: "Finance", label: "Finanzas", i18nKey: "option.finance" },
          { value: "Venture Capital Fund", label: "Fondo de Capital Riesgo", i18nKey: "option.ventureCapital" },
        ],
      },
    ],
  },

  // 6. Fixed Income (3 fields)
  {
    id: "fixed_income",
    label: "Renta Fija",
    i18nKey: "filterCat.fixedIncome",
    icon: Landmark,
    filters: [
      {
        id: "fixed_income_term",
        column: "fixed_income_term",
        label: "Plazo RF",
        i18nKey: "filter.fiTerm",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Short-term", label: "Corto Plazo", i18nKey: "option.shortTerm" },
          { value: "Long-term", label: "Largo Plazo", i18nKey: "option.longTerm" },
        ],
      },
      {
        id: "fixed_income_type",
        column: "fixed_income_type",
        label: "Tipo RF",
        i18nKey: "filter.fiType",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        useContainsOperator: true,
        options: [
          { value: "Aggregate", label: "Agregado", i18nKey: "option.aggregate" },
          { value: "Corporate", label: "Corporativo", i18nKey: "option.corporate" },
          { value: "Government", label: "Gubernamental", i18nKey: "option.government" },
          { value: "Inflation-Indexed", label: "Indexado a Inflación", i18nKey: "option.inflationLinked" },
        ],
      },
      { id: "fixed_income_credit_quality", column: "fixed_income_credit_quality", label: "Calidad crediticia", i18nKey: "filter.creditQuality", dataType: "category", operators: [...CATEGORY_OPS], loadOptionsFrom: "/api/v1/filters/column-options?column=fixed_income_credit_quality" },
    ],
  },

  // 7. Indicators (9 fields - updated to match view)
  {
    id: "indicators",
    label: "Indicadores",
    i18nKey: "filterCat.indicators",
    icon: ToggleLeft,
    filters: [
      {
        id: "risk",
        column: "risk",
        label: "Nivel de riesgo (1-7)",
        i18nKey: "filter.riskLevel",
        dataType: "category",
        operators: [...CATEGORY_OPS],
        options: [
          { value: "0", label: "0 - Riesgo mínimo", i18nKey: "risk.0" },
          { value: "1", label: "1 - Muy bajo", i18nKey: "risk.1" },
          { value: "2", label: "2 - Bajo", i18nKey: "risk.2" },
          { value: "3", label: "3 - Moderado bajo", i18nKey: "risk.3" },
          { value: "4", label: "4 - Moderado", i18nKey: "risk.4" },
          { value: "5", label: "5 - Moderado alto", i18nKey: "risk.5" },
          { value: "6", label: "6 - Alto", i18nKey: "risk.6" },
          { value: "7", label: "7 - Muy alto", i18nKey: "risk.7" },
        ],
      },
      { id: "ucit_iic_indicator", column: "ucit_iic_indicator", label: "Es UCITS/IIC", i18nKey: "filter.ucits", dataType: "boolean", operators: [...BOOLEAN_OPS] },
      { id: "nav_hedge_indicator", column: "nav_hedge_indicator", label: "NAV cubierto", i18nKey: "filter.navHedge", dataType: "boolean", operators: [...BOOLEAN_OPS] },
      { id: "fund_of_funds_indicator", column: "fund_of_funds_indicator", label: "Es fondo de fondos", i18nKey: "filter.fundOfFunds", dataType: "boolean", operators: [...BOOLEAN_OPS] },
      { id: "complexity_indicator", column: "complexity_indicator", label: "Es complejo", i18nKey: "filter.complex", dataType: "boolean", operators: [...BOOLEAN_OPS] },
      { id: "transferable", column: "transferable", label: "Es traspasable", i18nKey: "filter.transferable", dataType: "boolean", operators: [...BOOLEAN_OPS] },
      { id: "fund_closing_status", column: "fund_closing_status", label: "Estado cierre", i18nKey: "filter.closingStatus", dataType: "text", operators: [...TEXT_OPS] },
      { id: "sustainability_article", column: "sustainability_article", label: "Artículo SFDR", i18nKey: "filter.sfdrArticle", dataType: "category", operators: [...CATEGORY_OPS], loadOptionsFrom: "/api/v1/filters/column-options?column=sustainability_article" },
      { id: "distributes_dividends", column: "distributes_dividends", label: "Distribuye dividendos", i18nKey: "filter.dividends", dataType: "boolean", operators: [...BOOLEAN_OPS] },
    ],
  },

  // 8. Exposure (6 types)
  {
    id: "exposure",
    label: "Exposición",
    i18nKey: "filterCat.exposure",
    icon: Globe,
    children: [
      {
        id: "exposure_countries",
        label: "Países",
        i18nKey: "filterSub.countries",
        icon: Globe,
        filters: [
          { id: "exp_countries", exposureType: "country", label: "País", i18nKey: "filter.country", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=country" },
        ],
      },
      {
        id: "exposure_sectors",
        label: "Sectores",
        i18nKey: "filterSub.sectors",
        icon: Layers,
        filters: [
          { id: "exp_equitysector", exposureType: "equitySector", label: "Sector RV", i18nKey: "filter.equitySector", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=equitySector" },
          { id: "exp_bondsector", exposureType: "bondSector", label: "Sector RF", i18nKey: "filter.bondSector", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=bondSector" },
        ],
      },
      {
        id: "exposure_currencies",
        label: "Divisas",
        i18nKey: "filterSub.currencies",
        icon: DollarSign,
        filters: [
          { id: "exp_currencies", exposureType: "currency", label: "Divisa exposición", i18nKey: "filter.currencyExposure", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=currency" },
        ],
      },
      {
        id: "exposure_assettype",
        label: "Tipo Activo",
        i18nKey: "filterSub.assetType",
        icon: Layers,
        filters: [
          { id: "exp_assettype", exposureType: "assetType", label: "Tipo activo exposición", i18nKey: "filter.assetTypeExposure", dataType: "exposure", operators: [...EXPOSURE_OPS], loadOptionsFrom: "/api/v1/filters/exposure-options?type=assetType" },
        ],
      },
      {
        id: "exposure_positions",
        label: "Top 10 Posiciones",
        i18nKey: "filterSub.top10",
        icon: BarChart3,
        filters: [
          { id: "exp_top10positions", exposureType: "topTenPositions", label: "Posición", i18nKey: "filter.position", dataType: "exposure_fuzzy", operators: [...EXPOSURE_FUZZY_OPS] },
        ],
      },
    ],
  },

  // 9. Manager & Special (3 text fields)
  {
    id: "manager",
    label: "Gestora y Otros",
    i18nKey: "filterCat.manager",
    icon: Building,
    filters: [
      { id: "management_company_name", column: "management_company_name", label: "Gestora", i18nKey: "filter.manager", dataType: "text_fuzzy", operators: [...TEXT_FUZZY_OPS], isFuzzy: true },
      { id: "focus_list", column: "focus_list", label: "Lista destacada", i18nKey: "filter.focusList", dataType: "text_fuzzy", operators: [...TEXT_FUZZY_OPS], isFuzzy: true },
      { id: "fund_group_code", column: "fund_group_code", label: "Código grupo", i18nKey: "filter.fundGroupCode", dataType: "text", operators: [...TEXT_OPS] },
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
