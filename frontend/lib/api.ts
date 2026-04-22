/**
 * API Client - Service layer for backend communication
 */

import type { QuerySpec, FilterCondition, FilterGroup } from "@/types";
import type {
  SearchStructuredResponse,
  SearchNLResponse,
  QuickSearchResponse,
  FilterCategoriesResponse,
  ExposureOptionsResponse,
  ColumnOptionsResponse,
  TextSearchResponse,
  SchemaResponse,
  FeaturedFundsResponse,
  SearchContext,
  AnalyzeResponse,
  SSEEvent,
  SSEEventType,
  FollowUpSuggestion,
} from "@/types/api";
import type {
  ProductDetailResponse,
  PerformanceResponse,
  DocumentInfo,
} from "@/types/product";
import {
  DEMO_ETF_INSTRUMENTS,
  DEMO_WAR_HEDGE_INSTRUMENTS,
  DEMO_AI_RESPONSE,
  DEMO_WAR_HEDGE_RESPONSE,
  DEMO_WAR_HEDGE_LOWEST_TER_RESPONSE,
  getDemoProductDetail,
} from "@/data/mock/ai-etf-demo";
import type {
  User,
  LoginRequest,
  LoginResponse,
  UserCreateRequest,
  UserUpdateRequest,
  ChangePasswordRequest,
  AdminResetPasswordRequest,
} from "@/types/auth";
import type {
  BrandProfile,
  BrandProfileListResponse,
  BrandProfileCreate,
  BrandProfileUpdate,
} from "@/types/admin";
import type {
  FocusListSummary,
  FocusListInstrument,
} from "@/types/focus-list";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001/api/v1";
const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

// ---------------------------------------------------------------------------
// Demo mode mock data (used when backend is unreachable)
// ---------------------------------------------------------------------------

const DEMO_INSTRUMENTS: import("@/types/api").Instrument[] = [
  { id: 1, name: "Amundi MSCI World UCITS ETF", isin: "LU1681043599", ticker: "CW8", market: "Euronext Paris", product_type: "ETF", asset_type: "Equity", class_type: "Global", management_type: "Passive", style: "Blend", market_capitalisation: "Large Cap", geography: "Global", currency: "EUR", sector_or_theme: null, total_expense_ratio: 0.38, management_fee: 0.30, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 8.52, mtd_rate_of_return: 1.2, rate_3m: 3.1, rate_6m: 5.8, rate_1y: 18.45, rate_3ya: 9.12, rate_5ya: 11.34, performance_fee: null, performance_2019: 28.5, performance_2020: 6.3, performance_2021: 31.1, performance_2022: -13.4, performance_2023: 19.5, performance_2024: 25.1, performance_2025: 8.52, risk: 5, standard_deviation_1y: 12.3, standard_deviation_3y: 14.8, standard_deviation_5y: 15.2, sharpe_ratio_1y: 1.12, sharpe_ratio_3y: 0.85, sharpe_ratio_5y: 0.92, drawdown_1y: -8.2, drawdown_3y: -18.5, drawdown_5y: -22.1, alpha_1y: 0.5, alpha_3y: 0.3, alpha_5y: 0.4, beta_1y: 0.98, beta_3y: 0.97, beta_5y: 0.98, management_company_name: "Amundi", focus_list: null, market_code: "EPA", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "UCITS", nav_hedge_indicator: null, fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: "Art. 8", distributes_dividends: "No", fund_group_code: null, fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null },
  { id: 2, name: "iShares Core MSCI Europe UCITS ETF", isin: "IE00B4K48X80", ticker: "IMAE", market: "Xetra", product_type: "ETF", asset_type: "Equity", class_type: "Europe", management_type: "Passive", style: "Blend", market_capitalisation: "Large Cap", geography: "Europe", currency: "EUR", sector_or_theme: null, total_expense_ratio: 0.12, management_fee: 0.12, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 10.2, mtd_rate_of_return: 2.1, rate_3m: 4.5, rate_6m: 7.2, rate_1y: 14.8, rate_3ya: 7.5, rate_5ya: 8.9, performance_fee: null, performance_2019: 26.1, performance_2020: -1.2, performance_2021: 25.3, performance_2022: -10.6, performance_2023: 15.8, performance_2024: 8.2, performance_2025: 10.2, risk: 5, standard_deviation_1y: 11.5, standard_deviation_3y: 13.2, standard_deviation_5y: 14.1, sharpe_ratio_1y: 0.95, sharpe_ratio_3y: 0.72, sharpe_ratio_5y: 0.78, drawdown_1y: -7.5, drawdown_3y: -15.2, drawdown_5y: -20.3, alpha_1y: 0.2, alpha_3y: 0.1, alpha_5y: 0.15, beta_1y: 0.99, beta_3y: 0.98, beta_5y: 0.99, management_company_name: "BlackRock", focus_list: "Selección MyInvestor", market_code: "XETR", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "UCITS", nav_hedge_indicator: null, fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: "Art. 8", distributes_dividends: "No", fund_group_code: null, fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null },
  { id: 3, name: "Vanguard Global Stock Index Fund", isin: "IE00B03HCZ61", ticker: null, market: "Dublin", product_type: "Fund", asset_type: "Equity", class_type: "Global", management_type: "Passive", style: "Blend", market_capitalisation: "Large Cap", geography: "Global", currency: "EUR", sector_or_theme: null, total_expense_ratio: 0.18, management_fee: 0.18, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 8.1, mtd_rate_of_return: 1.0, rate_3m: 2.9, rate_6m: 5.5, rate_1y: 17.9, rate_3ya: 8.8, rate_5ya: 10.9, performance_fee: null, performance_2019: 28.8, performance_2020: 6.6, performance_2021: 30.5, performance_2022: -13.0, performance_2023: 19.2, performance_2024: 24.8, performance_2025: 8.1, risk: 5, standard_deviation_1y: 12.1, standard_deviation_3y: 14.5, standard_deviation_5y: 15.0, sharpe_ratio_1y: 1.08, sharpe_ratio_3y: 0.82, sharpe_ratio_5y: 0.89, drawdown_1y: -8.0, drawdown_3y: -18.0, drawdown_5y: -21.5, alpha_1y: 0.3, alpha_3y: 0.2, alpha_5y: 0.3, beta_1y: 0.99, beta_3y: 0.98, beta_5y: 0.99, management_company_name: "Vanguard", focus_list: "Selección MyInvestor", market_code: "XDUB", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "UCITS", nav_hedge_indicator: null, fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: null, distributes_dividends: "No", fund_group_code: null, fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null },
  { id: 4, name: "Fidelity Global Technology Fund", isin: "LU1213836080", ticker: null, market: "Luxembourg", product_type: "Fund", asset_type: "Equity", class_type: "Sector", management_type: "Active", style: "Growth", market_capitalisation: "Large Cap", geography: "Global", currency: "EUR", sector_or_theme: "Technology", total_expense_ratio: 1.89, management_fee: 1.50, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 12.3, mtd_rate_of_return: 3.2, rate_3m: 6.8, rate_6m: 10.5, rate_1y: 28.5, rate_3ya: 12.1, rate_5ya: 18.2, performance_fee: null, performance_2019: 38.2, performance_2020: 32.5, performance_2021: 25.8, performance_2022: -28.5, performance_2023: 42.1, performance_2024: 30.2, performance_2025: 12.3, risk: 6, standard_deviation_1y: 18.2, standard_deviation_3y: 20.5, standard_deviation_5y: 19.8, sharpe_ratio_1y: 1.35, sharpe_ratio_3y: 0.78, sharpe_ratio_5y: 1.05, drawdown_1y: -12.5, drawdown_3y: -32.1, drawdown_5y: -32.1, alpha_1y: 3.2, alpha_3y: 1.8, alpha_5y: 2.5, beta_1y: 1.15, beta_3y: 1.12, beta_5y: 1.10, management_company_name: "Fidelity International", focus_list: null, market_code: "XLUX", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "UCITS", nav_hedge_indicator: null, fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: "Art. 8", distributes_dividends: "No", fund_group_code: null, fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null },
  { id: 5, name: "Robeco Global Consumer Trends", isin: "LU0187079347", ticker: null, market: "Luxembourg", product_type: "Fund", asset_type: "Equity", class_type: "Sector", management_type: "Active", style: "Growth", market_capitalisation: "Large Cap", geography: "Global", currency: "EUR", sector_or_theme: "Consumer", total_expense_ratio: 1.71, management_fee: 1.50, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 5.8, mtd_rate_of_return: 0.8, rate_3m: 2.1, rate_6m: 4.2, rate_1y: 15.2, rate_3ya: 3.5, rate_5ya: 8.1, performance_fee: null, performance_2019: 35.2, performance_2020: 25.8, performance_2021: 8.5, performance_2022: -32.1, performance_2023: 22.5, performance_2024: 15.8, performance_2025: 5.8, risk: 5, standard_deviation_1y: 14.5, standard_deviation_3y: 17.2, standard_deviation_5y: 18.5, sharpe_ratio_1y: 0.82, sharpe_ratio_3y: 0.35, sharpe_ratio_5y: 0.58, drawdown_1y: -10.2, drawdown_3y: -35.8, drawdown_5y: -35.8, alpha_1y: 1.5, alpha_3y: -0.5, alpha_5y: 0.8, beta_1y: 1.05, beta_3y: 1.08, beta_5y: 1.06, management_company_name: "Robeco", focus_list: null, market_code: "XLUX", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "UCITS", nav_hedge_indicator: null, fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: "Art. 8", distributes_dividends: "No", fund_group_code: null, fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null },
  { id: 6, name: "PIMCO GIS Income Fund", isin: "IE00B84J9L26", ticker: null, market: "Dublin", product_type: "Fund", asset_type: "Fixed Income", class_type: "Global", management_type: "Active", style: "Income", market_capitalisation: null, geography: "Global", currency: "EUR", sector_or_theme: null, total_expense_ratio: 1.52, management_fee: 1.20, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 2.1, mtd_rate_of_return: 0.4, rate_3m: 1.2, rate_6m: 2.5, rate_1y: 7.8, rate_3ya: 1.2, rate_5ya: 2.5, performance_fee: null, performance_2019: 8.5, performance_2020: 2.8, performance_2021: 1.5, performance_2022: -10.2, performance_2023: 8.5, performance_2024: 5.2, performance_2025: 2.1, risk: 3, standard_deviation_1y: 5.2, standard_deviation_3y: 6.8, standard_deviation_5y: 7.1, sharpe_ratio_1y: 0.95, sharpe_ratio_3y: 0.25, sharpe_ratio_5y: 0.42, drawdown_1y: -3.2, drawdown_3y: -12.5, drawdown_5y: -12.5, alpha_1y: 1.2, alpha_3y: 0.5, alpha_5y: 0.8, beta_1y: 0.85, beta_3y: 0.82, beta_5y: 0.80, management_company_name: "PIMCO", focus_list: "Selección MyInvestor", market_code: "XDUB", distribution_type: "Income", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "UCITS", nav_hedge_indicator: "EUR Hedged", fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: "Art. 8", distributes_dividends: "Sí", fund_group_code: null, fixed_income_term: "Mixed", fixed_income_type: "Multi-sector", fixed_income_credit_quality: "Investment Grade" },
  { id: 7, name: "Seilern World Growth Fund", isin: "IE00B2NXKW18", ticker: null, market: "Dublin", product_type: "Fund", asset_type: "Equity", class_type: "Global", management_type: "Active", style: "Growth", market_capitalisation: "Large Cap", geography: "Global", currency: "EUR", sector_or_theme: "Quality Growth", total_expense_ratio: 1.66, management_fee: 1.50, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 9.5, mtd_rate_of_return: 1.8, rate_3m: 4.2, rate_6m: 7.5, rate_1y: 22.1, rate_3ya: 6.8, rate_5ya: 12.5, performance_fee: null, performance_2019: 35.5, performance_2020: 18.2, performance_2021: 22.8, performance_2022: -25.1, performance_2023: 25.8, performance_2024: 22.5, performance_2025: 9.5, risk: 5, standard_deviation_1y: 14.8, standard_deviation_3y: 16.5, standard_deviation_5y: 17.2, sharpe_ratio_1y: 1.18, sharpe_ratio_3y: 0.55, sharpe_ratio_5y: 0.85, drawdown_1y: -9.8, drawdown_3y: -28.5, drawdown_5y: -28.5, alpha_1y: 2.5, alpha_3y: 0.8, alpha_5y: 1.8, beta_1y: 1.02, beta_3y: 1.05, beta_5y: 1.03, management_company_name: "Seilern Investment Management", focus_list: null, market_code: "XDUB", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "UCITS", nav_hedge_indicator: null, fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: "Art. 8", distributes_dividends: "No", fund_group_code: null, fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null },
  { id: 8, name: "Baelo Patrimonio FI", isin: "ES0110407097", ticker: null, market: "CNMV", product_type: "Fund", asset_type: "Mixed", class_type: "Balanced", management_type: "Active", style: "Value", market_capitalisation: null, geography: "Global", currency: "EUR", sector_or_theme: "Dividendos", total_expense_ratio: 0.69, management_fee: 0.59, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 4.2, mtd_rate_of_return: 0.6, rate_3m: 1.8, rate_6m: 3.5, rate_1y: 10.5, rate_3ya: 5.2, rate_5ya: 6.8, performance_fee: null, performance_2019: 18.2, performance_2020: -0.5, performance_2021: 15.8, performance_2022: -8.2, performance_2023: 12.5, performance_2024: 10.8, performance_2025: 4.2, risk: 4, standard_deviation_1y: 7.5, standard_deviation_3y: 9.2, standard_deviation_5y: 10.5, sharpe_ratio_1y: 0.98, sharpe_ratio_3y: 0.65, sharpe_ratio_5y: 0.72, drawdown_1y: -5.2, drawdown_3y: -12.8, drawdown_5y: -15.2, alpha_1y: 1.8, alpha_3y: 1.2, alpha_5y: 1.5, beta_1y: 0.65, beta_3y: 0.68, beta_5y: 0.70, management_company_name: "Baelo Asset Management", focus_list: "Selección MyInvestor", market_code: "CNMV", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "IIC", nav_hedge_indicator: null, fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: null, distributes_dividends: "No", fund_group_code: null, fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null },
  { id: 9, name: "Indexa RV Mixta Internacional 75", isin: "ES0148746008", ticker: null, market: "CNMV", product_type: "Fund", asset_type: "Mixed", class_type: "Aggressive", management_type: "Passive", style: "Blend", market_capitalisation: null, geography: "Global", currency: "EUR", sector_or_theme: null, total_expense_ratio: 0.28, management_fee: 0.15, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 6.8, mtd_rate_of_return: 1.1, rate_3m: 2.5, rate_6m: 4.8, rate_1y: 14.2, rate_3ya: 6.5, rate_5ya: 8.2, performance_fee: null, performance_2019: 20.5, performance_2020: 3.2, performance_2021: 18.5, performance_2022: -12.5, performance_2023: 15.2, performance_2024: 16.8, performance_2025: 6.8, risk: 4, standard_deviation_1y: 9.8, standard_deviation_3y: 12.1, standard_deviation_5y: 12.8, sharpe_ratio_1y: 1.05, sharpe_ratio_3y: 0.68, sharpe_ratio_5y: 0.75, drawdown_1y: -6.8, drawdown_3y: -16.2, drawdown_5y: -18.5, alpha_1y: 0.2, alpha_3y: 0.1, alpha_5y: 0.15, beta_1y: 0.78, beta_3y: 0.80, beta_5y: 0.79, management_company_name: "Indexa Capital", focus_list: null, market_code: "CNMV", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "IIC", nav_hedge_indicator: null, fund_of_funds_indicator: "Sí", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: null, distributes_dividends: "No", fund_group_code: null, fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null },
  { id: 10, name: "Flossbach von Storch Multiple Opportunities II", isin: "LU1038809395", ticker: null, market: "Luxembourg", product_type: "Fund", asset_type: "Mixed", class_type: "Flexible", management_type: "Active", style: "Flexible", market_capitalisation: null, geography: "Global", currency: "EUR", sector_or_theme: null, total_expense_ratio: 1.62, management_fee: 1.06, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 5.1, mtd_rate_of_return: 0.9, rate_3m: 2.2, rate_6m: 4.0, rate_1y: 12.8, rate_3ya: 4.5, rate_5ya: 6.2, performance_fee: 0.00, performance_2019: 22.5, performance_2020: 5.8, performance_2021: 12.2, performance_2022: -11.5, performance_2023: 10.8, performance_2024: 12.5, performance_2025: 5.1, risk: 4, standard_deviation_1y: 8.5, standard_deviation_3y: 10.2, standard_deviation_5y: 11.5, sharpe_ratio_1y: 1.05, sharpe_ratio_3y: 0.55, sharpe_ratio_5y: 0.62, drawdown_1y: -5.8, drawdown_3y: -15.2, drawdown_5y: -18.2, alpha_1y: 1.5, alpha_3y: 0.8, alpha_5y: 1.0, beta_1y: 0.55, beta_3y: 0.58, beta_5y: 0.60, management_company_name: "Flossbach von Storch", focus_list: null, market_code: "XLUX", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "UCITS", nav_hedge_indicator: null, fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: "Art. 8", distributes_dividends: "No", fund_group_code: null, fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null },
  { id: 11, name: "Xtrackers MSCI Emerging Markets UCITS ETF", isin: "IE00BTJRMP35", ticker: "XMME", market: "Xetra", product_type: "ETF", asset_type: "Equity", class_type: "Emerging Markets", management_type: "Passive", style: "Blend", market_capitalisation: "Large Cap", geography: "Emerging Markets", currency: "USD", sector_or_theme: null, total_expense_ratio: 0.18, management_fee: 0.18, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 3.2, mtd_rate_of_return: 0.5, rate_3m: 1.5, rate_6m: 2.8, rate_1y: 9.5, rate_3ya: -1.2, rate_5ya: 3.5, performance_fee: null, performance_2019: 18.8, performance_2020: 8.5, performance_2021: -2.5, performance_2022: -15.8, performance_2023: 8.2, performance_2024: 12.5, performance_2025: 3.2, risk: 5, standard_deviation_1y: 14.2, standard_deviation_3y: 16.5, standard_deviation_5y: 17.8, sharpe_ratio_1y: 0.52, sharpe_ratio_3y: -0.08, sharpe_ratio_5y: 0.22, drawdown_1y: -10.5, drawdown_3y: -22.5, drawdown_5y: -25.8, alpha_1y: -0.5, alpha_3y: -1.2, alpha_5y: -0.8, beta_1y: 1.02, beta_3y: 1.05, beta_5y: 1.03, management_company_name: "DWS (Xtrackers)", focus_list: null, market_code: "XETR", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "UCITS", nav_hedge_indicator: null, fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: null, distributes_dividends: "No", fund_group_code: null, fixed_income_term: null, fixed_income_type: null, fixed_income_credit_quality: null },
  { id: 12, name: "Vanguard EUR Government Bond Index Fund", isin: "IE00BH65QP47", ticker: null, market: "Dublin", product_type: "Fund", asset_type: "Fixed Income", class_type: "Government", management_type: "Passive", style: "Core", market_capitalisation: null, geography: "Europe", currency: "EUR", sector_or_theme: null, total_expense_ratio: 0.12, management_fee: 0.12, subscription_fee: null, redemption_fee: null, ytd_rate_of_return: 0.8, mtd_rate_of_return: 0.2, rate_3m: 0.5, rate_6m: 1.2, rate_1y: 3.5, rate_3ya: -2.5, rate_5ya: -0.5, performance_fee: null, performance_2019: 6.5, performance_2020: 4.8, performance_2021: -3.2, performance_2022: -18.5, performance_2023: 7.2, performance_2024: 2.5, performance_2025: 0.8, risk: 3, standard_deviation_1y: 5.8, standard_deviation_3y: 7.5, standard_deviation_5y: 6.8, sharpe_ratio_1y: 0.35, sharpe_ratio_3y: -0.35, sharpe_ratio_5y: -0.08, drawdown_1y: -4.2, drawdown_3y: -20.5, drawdown_5y: -20.5, alpha_1y: 0.0, alpha_3y: 0.0, alpha_5y: 0.0, beta_1y: 1.0, beta_3y: 1.0, beta_5y: 1.0, management_company_name: "Vanguard", focus_list: "Selección MyInvestor", market_code: "XDUB", distribution_type: "Accumulating", ethic_fund_indicator: null, transferable: "Sí", ucit_iic_indicator: "UCITS", nav_hedge_indicator: null, fund_of_funds_indicator: "No", complexity_indicator: "No complejo", fund_closing_status: "Open", sustainability_article: null, distributes_dividends: "No", fund_group_code: null, fixed_income_term: "Medium-Long", fixed_income_type: "Government", fixed_income_credit_quality: "Investment Grade" },
];

function getDemoSearchResponse(querySpec: import("@/types").QuerySpec): SearchStructuredResponse {
  // Check if there's an explicit `id in [...]` filter — if so, search ALL instrument sets
  // Otherwise, only use the base 12 DEMO_INSTRUMENTS (quick search pool)
  const hasIdFilter = querySpec.filters?.children?.some(
    (c: any) => c.type === "column" && c.column === "id" && c.operator === "in"
  );

  let filtered = hasIdFilter
    ? [...DEMO_INSTRUMENTS, ...DEMO_ETF_INSTRUMENTS, ...DEMO_WAR_HEDGE_INSTRUMENTS]
    : [...DEMO_INSTRUMENTS];

  // Apply filters from QuerySpec children
  if (querySpec.filters?.children) {
    for (const child of querySpec.filters.children) {
      const c = child as any;
      if (c.type === "column" && c.column && c.operator && c.value !== undefined) {
        if (c.operator === "fuzzy" && c.column === "name") {
          const term = String(c.value).toLowerCase();
          filtered = filtered.filter(
            (f) =>
              f.name.toLowerCase().includes(term) ||
              (f.isin && f.isin.toLowerCase().includes(term)) ||
              (f.management_company_name && f.management_company_name.toLowerCase().includes(term))
          );
        } else if (c.operator === "equals") {
          filtered = filtered.filter(
            (f) => String((f as any)[c.column]).toLowerCase() === String(c.value).toLowerCase()
          );
        } else if (c.operator === "in" && Array.isArray(c.value)) {
          const vals = c.value.map((v: any) => String(v).toLowerCase());
          filtered = filtered.filter((f) => vals.includes(String((f as any)[c.column]).toLowerCase()));
        } else if (c.operator === "lte") {
          filtered = filtered.filter((f) => ((f as any)[c.column] ?? Infinity) <= c.value);
        } else if (c.operator === "gte") {
          filtered = filtered.filter((f) => ((f as any)[c.column] ?? -Infinity) >= c.value);
        }
      }
    }
  }

  const page = querySpec.page || 1;
  const pageSize = querySpec.pageSize || 25;
  const start = (page - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  return {
    data: paged,
    querySpec,
    pagination: {
      page,
      pageSize,
      totalCount: filtered.length,
      totalPages: Math.ceil(filtered.length / pageSize),
    },
  };
}

// ---------------------------------------------------------------------------
// Demo NL scenario matching (for searchNLStream demo fallback)
// ---------------------------------------------------------------------------

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface DemoNLScenario {
  instruments: import("@/types/api").Instrument[];
  aiMessage: string;
  explanation: string;
  searchDescription: string;
  followUps: FollowUpSuggestion[];
  filterLabels?: string[];  // Friendly chip labels (e.g. ["AI", "iShares"])
}

function getDemoNLScenario(
  query: string,
  context?: SearchContext
): DemoNLScenario | null {
  const q = query.toLowerCase();

  // Check for war-hedge TER refinement follow-up
  const isWarContext =
    context?.conversationHistory?.some(
      (t) =>
        t.userQuery.toLowerCase().includes("war") ||
        t.userQuery.toLowerCase().includes("hedge") ||
        t.userQuery.toLowerCase().includes("geopolitical")
    ) ?? false;

  if (
    (q.includes("ter") || q.includes("lowest") || q.includes("cheapest")) &&
    isWarContext
  ) {
    // Lowest TER refinement of war-hedge flow
    const lowestTERInstruments = DEMO_WAR_HEDGE_INSTRUMENTS.filter((i) =>
      [2001, 2002, 2007].includes(i.id)
    );
    return {
      instruments: lowestTERInstruments,
      aiMessage: DEMO_WAR_HEDGE_LOWEST_TER_RESPONSE.aiMessage,
      explanation: DEMO_WAR_HEDGE_LOWEST_TER_RESPONSE.explanation,
      searchDescription: DEMO_WAR_HEDGE_LOWEST_TER_RESPONSE.searchDescription,
      followUps: DEMO_WAR_HEDGE_LOWEST_TER_RESPONSE.followUpSuggestions.map(
        (s) => ({ displayText: s.displayText, fullQuery: s.fullQuery })
      ),
      filterLabels: ["Lowest TER", "Geopolitical hedge"],
    };
  }

  // War / hedge / geopolitical → war-hedge flow
  if (
    q.includes("war") ||
    q.includes("hedge") ||
    q.includes("geopolitical") ||
    q.includes("conflict") ||
    q.includes("defense") ||
    q.includes("gold")
  ) {
    return {
      instruments: DEMO_WAR_HEDGE_INSTRUMENTS,
      aiMessage: DEMO_WAR_HEDGE_RESPONSE.aiMessage,
      explanation: DEMO_WAR_HEDGE_RESPONSE.explanation,
      searchDescription: DEMO_WAR_HEDGE_RESPONSE.searchDescription,
      followUps: DEMO_WAR_HEDGE_RESPONSE.followUpSuggestions.map((s) => ({
        displayText: s.displayText,
        fullQuery: s.fullQuery,
      })),
      filterLabels: ["Geopolitical hedge"],
    };
  }

  // AI / ETF / iShares / artificial / robotics → iShares AI ETF flow
  if (
    q.includes("ai") ||
    q.includes("etf") ||
    q.includes("ishares") ||
    q.includes("artificial") ||
    q.includes("robotics") ||
    q.includes("technology")
  ) {
    return {
      instruments: DEMO_ETF_INSTRUMENTS,
      aiMessage: DEMO_AI_RESPONSE.aiMessage,
      explanation: DEMO_AI_RESPONSE.deepDiveExplanation,
      searchDescription: "ETFs investing in AI",
      followUps: DEMO_AI_RESPONSE.followUpSuggestions.map((s) => ({
        displayText: s.displayText,
        fullQuery: s.fullQuery,
      })),
      filterLabels: ["ETF", "AI"],
    };
  }

  // Generic fallback — show all demo instruments
  const all = [...DEMO_INSTRUMENTS, ...DEMO_ETF_INSTRUMENTS, ...DEMO_WAR_HEDGE_INSTRUMENTS];
  return {
    instruments: all.slice(0, 12),
    aiMessage: `I found **${Math.min(all.length, 12)} products** matching your search. You can refine further using the follow-up suggestions below.`,
    explanation: "Showing a broad selection of available products across different asset classes and themes.",
    searchDescription: "General search results",
    followUps: [
      { displayText: "Show iShares AI ETFs", fullQuery: "AI iShares ETFs" },
      { displayText: "Hedge against geopolitical risk", fullQuery: "hedge against war" },
      { displayText: "Low cost passive funds", fullQuery: "passive funds with lowest TER" },
    ],
  };
}

function getDemoAnalyzeResponse(
  querySpec: QuerySpec,
  context?: SearchContext
): AnalyzeResponse {
  // Try to infer from context what the user searched
  const lastQuery = context?.conversationHistory?.slice(-1)[0]?.userQuery || "";
  const scenario = getDemoNLScenario(lastQuery, context);
  if (scenario) {
    return {
      aiMessage: scenario.aiMessage,
      explanation: scenario.explanation,
      followUps: scenario.followUps,
      searchDescription: scenario.searchDescription,
    };
  }
  return {
    aiMessage: "Here are the results based on your applied filters.",
    explanation: "The filters have been applied to narrow down the product selection.",
    followUps: [],
    searchDescription: "Filtered results",
  };
}

// Columns that require numeric values in the backend
const NUMERIC_COLUMNS = new Set([
  "risk",
  "id",
  "sharpe_ratio_1y", "sharpe_ratio_3y", "sharpe_ratio_5y",
  "alpha_1y", "alpha_3y", "alpha_5y",
  "beta_1y", "beta_3y", "beta_5y",
  "r_squared_1y", "r_squared_3y", "r_squared_5y",
  "information_ratio_1y", "information_ratio_3y", "information_ratio_5y",
  "correlation_1y", "correlation_3y", "correlation_5y",
]);

/**
 * Convert string values to numbers for numeric columns
 */
function coerceNumericValue(value: unknown, column: string): unknown {
  if (!NUMERIC_COLUMNS.has(column)) return value;

  if (typeof value === "string") {
    const num = value.includes(".") ? parseFloat(value) : parseInt(value, 10);
    return isNaN(num) ? value : num;
  }
  if (Array.isArray(value)) {
    return value.map(v => coerceNumericValue(v, column));
  }
  return value;
}

/**
 * Transform QuerySpec to ensure correct types before sending to backend
 */
function transformQuerySpec(querySpec: QuerySpec): QuerySpec {
  const transformChildren = (
    children: (FilterCondition | FilterGroup)[]
  ): (FilterCondition | FilterGroup)[] => {
    return children.map((child) => {
      // It's a filter condition (has column property)
      if ("column" in child && "value" in child && child.column) {
        return {
          ...child,
          value: coerceNumericValue(child.value, child.column),
        } as FilterCondition;
      }
      // It's a filter group (has children property)
      if ("children" in child && Array.isArray(child.children)) {
        return {
          ...child,
          children: transformChildren(child.children),
        } as FilterGroup;
      }
      return child;
    });
  };

  return {
    ...querySpec,
    filters: {
      ...querySpec.filters,
      children: transformChildren(querySpec.filters.children),
    },
  };
}

class APIError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
    this.name = "APIError";
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new APIError(
      response.status,
      errorData.error?.code || "UNKNOWN_ERROR",
      errorData.error?.message || errorData.detail || `HTTP error ${response.status}`
    );
  }
  // 204 No Content — nothing to parse
  if (response.status === 204) return undefined as T;
  return response.json();
}

// ==========================================================================
// Authenticated fetch wrapper
// ==========================================================================

let _isRefreshing = false;
let _refreshPromise: Promise<boolean> | null = null;

/**
 * Attempt to refresh the access token using the refresh cookie.
 * Returns true if refresh succeeded, false otherwise.
 */
async function tryRefreshToken(): Promise<boolean> {
  if (_isRefreshing && _refreshPromise) {
    return _refreshPromise;
  }
  _isRefreshing = true;
  _refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      _isRefreshing = false;
      _refreshPromise = null;
    }
  })();
  return _refreshPromise;
}

/**
 * Authenticated fetch: includes credentials (cookies) and X-Requested-With header.
 * On 401, attempts a silent token refresh and retries once.
 */
async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  // CSRF protection header for mutations
  const method = (init.method || "GET").toUpperCase();
  if (["POST", "PUT", "DELETE", "PATCH"].includes(method)) {
    headers.set("X-Requested-With", "XMLHttpRequest");
  }

  const doFetch = () =>
    fetch(url, {
      ...init,
      headers,
      credentials: "include",
    });

  let response = await doFetch();

  // Auto-refresh on 401
  if (response.status === 401) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      response = await doFetch();
    } else {
      // Redirect to login
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
  }

  return response;
}

/**
 * API client with typed methods for each endpoint
 */
export const api = {
  // ========================================================================
  // Auth endpoints
  // ========================================================================

  auth: {
    async login(data: LoginRequest): Promise<LoginResponse> {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        credentials: "include",
        body: JSON.stringify(data),
      });
      return handleResponse<LoginResponse>(response);
    },

    async logout(): Promise<void> {
      await authFetch(`${API_BASE}/auth/logout`, { method: "POST" });
    },

    async me(): Promise<User> {
      const response = await authFetch(`${API_BASE}/auth/me`);
      return handleResponse<User>(response);
    },

    async changePassword(data: ChangePasswordRequest): Promise<void> {
      const response = await authFetch(`${API_BASE}/auth/me/password`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      await handleResponse(response);
    },
  },

  // ========================================================================
  // Admin endpoints
  // ========================================================================

  admin: {
    async listUsers(): Promise<User[]> {
      const response = await authFetch(`${API_BASE}/admin/users`);
      return handleResponse<User[]>(response);
    },

    async createUser(data: UserCreateRequest): Promise<User> {
      const response = await authFetch(`${API_BASE}/admin/users`, {
        method: "POST",
        body: JSON.stringify(data),
      });
      return handleResponse<User>(response);
    },

    async getUser(id: number): Promise<User> {
      const response = await authFetch(`${API_BASE}/admin/users/${id}`);
      return handleResponse<User>(response);
    },

    async updateUser(id: number, data: UserUpdateRequest): Promise<User> {
      const response = await authFetch(`${API_BASE}/admin/users/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      return handleResponse<User>(response);
    },

    async deleteUser(id: number): Promise<void> {
      const response = await authFetch(`${API_BASE}/admin/users/${id}`, {
        method: "DELETE",
      });
      await handleResponse(response);
    },

    async resetPassword(id: number, data: AdminResetPasswordRequest): Promise<void> {
      const response = await authFetch(`${API_BASE}/admin/users/${id}/reset-password`, {
        method: "POST",
        body: JSON.stringify(data),
      });
      await handleResponse(response);
    },

    // Brand management
    async getBrand(): Promise<{ primaryColor: string; secondaryColor: string; logo?: { src: string; width: number; height: number } | null; favicon?: string | null }> {
      const response = await authFetch(`${API_BASE}/admin/brand`);
      return handleResponse(response);
    },

    async saveBrand(data: { primaryColor: string; secondaryColor: string; logo?: { src: string; width: number; height: number } | null; favicon?: string | null }): Promise<{ primaryColor: string; secondaryColor: string; logo?: { src: string; width: number; height: number } | null; favicon?: string | null }> {
      const response = await authFetch(`${API_BASE}/admin/brand`, {
        method: "POST",
        body: JSON.stringify(data),
      });
      return handleResponse(response);
    },

    async uploadLogo(file: File): Promise<{ src: string; width: number; height: number }> {
      const formData = new FormData();
      formData.append("file", file);
      const response = await authFetch(`${API_BASE}/admin/brand/upload-logo`, {
        method: "POST",
        body: formData,
      });
      return handleResponse(response);
    },

    async uploadFavicon(file: File): Promise<{ src: string }> {
      const formData = new FormData();
      formData.append("file", file);
      const response = await authFetch(`${API_BASE}/admin/brand/upload-favicon`, {
        method: "POST",
        body: formData,
      });
      return handleResponse(response);
    },

    // Profile management
    async listProfiles(): Promise<BrandProfileListResponse> {
      const response = await authFetch(`${API_BASE}/admin/brand/profiles`);
      return handleResponse(response);
    },

    async createProfile(data: BrandProfileCreate): Promise<BrandProfile> {
      const response = await authFetch(`${API_BASE}/admin/brand/profiles`, {
        method: "POST",
        body: JSON.stringify(data),
      });
      return handleResponse(response);
    },

    async getProfile(id: string): Promise<BrandProfile> {
      const response = await authFetch(`${API_BASE}/admin/brand/profiles/${encodeURIComponent(id)}`);
      return handleResponse(response);
    },

    async updateProfile(id: string, data: BrandProfileUpdate): Promise<BrandProfile> {
      const response = await authFetch(`${API_BASE}/admin/brand/profiles/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      return handleResponse(response);
    },

    async deleteProfile(id: string): Promise<void> {
      const response = await authFetch(`${API_BASE}/admin/brand/profiles/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      await handleResponse(response);
    },

    async activateProfile(id: string): Promise<BrandProfile> {
      const response = await authFetch(`${API_BASE}/admin/brand/profiles/${encodeURIComponent(id)}/activate`, {
        method: "POST",
      });
      return handleResponse(response);
    },

    async uploadProfileLogo(profileId: string, file: File): Promise<{ src: string; width: number; height: number }> {
      const formData = new FormData();
      formData.append("file", file);
      const response = await authFetch(`${API_BASE}/admin/brand/profiles/${encodeURIComponent(profileId)}/upload-logo`, {
        method: "POST",
        body: formData,
      });
      return handleResponse(response);
    },

    async uploadProfileFavicon(profileId: string, file: File): Promise<{ src: string }> {
      const formData = new FormData();
      formData.append("file", file);
      const response = await authFetch(`${API_BASE}/admin/brand/profiles/${encodeURIComponent(profileId)}/upload-favicon`, {
        method: "POST",
        body: formData,
      });
      return handleResponse(response);
    },
  },

  // ========================================================================
  // Focus Lists endpoints
  // ========================================================================

  focusLists: {
    async list(): Promise<FocusListSummary[]> {
      const response = await authFetch(`${API_BASE}/admin/focus-lists`);
      return handleResponse<FocusListSummary[]>(response);
    },

    async getInstruments(name: string): Promise<FocusListInstrument[]> {
      const response = await authFetch(`${API_BASE}/admin/focus-lists/${encodeURIComponent(name)}/instruments`);
      return handleResponse<FocusListInstrument[]>(response);
    },

    async getListsForInstrument(instrumentId: string): Promise<string[]> {
      const response = await authFetch(`${API_BASE}/admin/focus-lists/instrument/${encodeURIComponent(instrumentId)}`);
      return handleResponse<string[]>(response);
    },

    async addInstruments(name: string, instrumentIds: string[]): Promise<{ added: number }> {
      const response = await authFetch(`${API_BASE}/admin/focus-lists/${encodeURIComponent(name)}/instruments`, {
        method: "POST",
        body: JSON.stringify({ instrumentIds }),
      });
      return handleResponse(response);
    },

    async removeInstruments(name: string, instrumentIds: string[]): Promise<{ removed: number }> {
      const response = await authFetch(`${API_BASE}/admin/focus-lists/${encodeURIComponent(name)}/instruments`, {
        method: "DELETE",
        body: JSON.stringify({ instrumentIds }),
      });
      return handleResponse(response);
    },

    async rename(oldName: string, newName: string): Promise<{ renamed: number }> {
      const response = await authFetch(`${API_BASE}/admin/focus-lists/${encodeURIComponent(oldName)}/rename`, {
        method: "PUT",
        body: JSON.stringify({ newName }),
      });
      return handleResponse(response);
    },

    async delete(name: string): Promise<void> {
      const response = await authFetch(`${API_BASE}/admin/focus-lists/${encodeURIComponent(name)}`, {
        method: "DELETE",
      });
      await handleResponse(response);
    },
  },

  // ========================================================================
  // Search endpoints
  // ========================================================================

  /**
   * Execute a structured search with QuerySpec
   * POST /search/structured
   */
  async searchStructured(querySpec: QuerySpec): Promise<SearchStructuredResponse> {
    if (IS_DEMO_MODE) {
      try {
        const transformed = transformQuerySpec(querySpec);
        const response = await authFetch(`${API_BASE}/search/structured`, {
          method: "POST",
          body: JSON.stringify({ querySpec: transformed }),
        });
        return await handleResponse<SearchStructuredResponse>(response);
      } catch {
        return getDemoSearchResponse(querySpec);
      }
    }
    const transformed = transformQuerySpec(querySpec);
    const response = await authFetch(`${API_BASE}/search/structured`, {
      method: "POST",
      body: JSON.stringify({ querySpec: transformed }),
    });
    return handleResponse<SearchStructuredResponse>(response);
  },

  /**
   * Natural language search (uses AI agent)
   * POST /search/nl
   */
  async searchNL(query: string, context?: SearchContext, lang?: string): Promise<SearchNLResponse> {
    const response = await authFetch(`${API_BASE}/search/nl`, {
      method: "POST",
      body: JSON.stringify({ query, context, lang }),
    });
    return handleResponse<SearchNLResponse>(response);
  },

  /**
   * Analyze an already-applied QuerySpec (for pre-computed follow-ups)
   * POST /search/nl/analyze
   */
  async analyzeQuerySpec(
    querySpec: QuerySpec,
    resultCount: number,
    context?: SearchContext,
    lang?: string
  ): Promise<AnalyzeResponse> {
    if (IS_DEMO_MODE) {
      try {
        const transformed = transformQuerySpec(querySpec);
        const response = await authFetch(`${API_BASE}/search/nl/analyze`, {
          method: "POST",
          body: JSON.stringify({
            appliedQuerySpec: transformed,
            resultCount,
            context,
            lang,
          }),
        });
        return await handleResponse<AnalyzeResponse>(response);
      } catch {
        return getDemoAnalyzeResponse(querySpec, context);
      }
    }
    const transformed = transformQuerySpec(querySpec);
    const response = await authFetch(`${API_BASE}/search/nl/analyze`, {
      method: "POST",
      body: JSON.stringify({
        appliedQuerySpec: transformed,
        resultCount,
        context,
        lang,
      }),
    });
    return handleResponse<AnalyzeResponse>(response);
  },

  /**
   * Quick text search by name, ISIN, or management company
   * GET /search/quick
   */
  async quickSearch(
    term: string,
    page = 1,
    pageSize = 25
  ): Promise<QuickSearchResponse> {
    const params = new URLSearchParams({
      q: term,
      page: page.toString(),
      page_size: pageSize.toString(),
    });
    const response = await authFetch(`${API_BASE}/search/quick?${params}`);
    return handleResponse<QuickSearchResponse>(response);
  },

  /**
   * Get filter categories for the UI
   * GET /filters/categories
   */
  async getFilterCategories(): Promise<FilterCategoriesResponse> {
    if (IS_DEMO_MODE) {
      try {
        const response = await authFetch(`${API_BASE}/filters/categories`);
        return await handleResponse<FilterCategoriesResponse>(response);
      } catch {
        return { categories: [] };
      }
    }
    const response = await authFetch(`${API_BASE}/filters/categories`);
    return handleResponse<FilterCategoriesResponse>(response);
  },

  /**
   * Get exposure options for a specific type
   * GET /filters/exposure-options?type={type}
   */
  async getExposureOptions(type: string): Promise<ExposureOptionsResponse> {
    const response = await authFetch(`${API_BASE}/filters/exposure-options?type=${encodeURIComponent(type)}`);
    return handleResponse<ExposureOptionsResponse>(response);
  },

  /**
   * Get column options for a categorical column
   * GET /filters/column-options?column={column}
   */
  async getColumnOptions(column: string): Promise<ColumnOptionsResponse> {
    if (IS_DEMO_MODE) {
      try {
        const response = await authFetch(`${API_BASE}/filters/column-options?column=${encodeURIComponent(column)}`);
        return await handleResponse<ColumnOptionsResponse>(response);
      } catch {
        return { column, options: [] };
      }
    }
    const response = await authFetch(`${API_BASE}/filters/column-options?column=${encodeURIComponent(column)}`);
    return handleResponse<ColumnOptionsResponse>(response);
  },

  /**
   * Get database schema (for agent)
   * GET /schema
   */
  async getSchema(): Promise<SchemaResponse> {
    const response = await authFetch(`${API_BASE}/schema`);
    return handleResponse<SchemaResponse>(response);
  },

  /**
   * Search text column values for autocomplete
   * GET /filters/search-text?column={column}&q={query}&limit={limit}
   */
  async searchTextColumn(
    column: string,
    query: string,
    limit: number = 20
  ): Promise<TextSearchResponse> {
    if (query.length < 1) {
      return { column, query, options: [] };
    }
    const params = new URLSearchParams({
      column,
      q: query,
      limit: limit.toString(),
    });
    const response = await authFetch(`${API_BASE}/filters/search-text?${params}`);
    return handleResponse<TextSearchResponse>(response);
  },

  /**
   * Get text column options (no filter, alphabetically sorted)
   * GET /filters/text-options?column={column}&limit={limit}
   */
  async getTextColumnOptions(
    column: string,
    limit: number = 100
  ): Promise<ColumnOptionsResponse> {
    const params = new URLSearchParams({
      column,
      limit: limit.toString(),
    });
    const response = await authFetch(`${API_BASE}/filters/text-options?${params}`);
    return handleResponse<ColumnOptionsResponse>(response);
  },

  /**
   * Get featured/popular funds for home state
   * GET /funds/featured
   */
  async getFeaturedFunds(): Promise<FeaturedFundsResponse> {
    if (IS_DEMO_MODE) {
      try {
        const response = await authFetch(`${API_BASE}/funds/featured`);
        return await handleResponse<FeaturedFundsResponse>(response);
      } catch {
        return { funds: DEMO_INSTRUMENTS.slice(0, 6).map(f => ({ id: String(f.id), name: f.name, isin: f.isin, ticker: f.ticker, management_company_name: f.management_company_name, product_type: f.product_type, rate_3m: f.rate_3m, sparkline_data: [100, 102, 98, 105, 103, 108, 106, 110, 107, 112] })) };
      }
    }
    const response = await authFetch(`${API_BASE}/funds/featured`);
    return handleResponse<FeaturedFundsResponse>(response);
  },

  /**
   * Get funds by IDs (for recently viewed)
   * GET /funds/by-ids?ids={ids}
   */
  async getFundsByIds(ids: string[]): Promise<FeaturedFundsResponse> {
    if (ids.length === 0) {
      return { funds: [] };
    }
    const params = new URLSearchParams({
      ids: ids.join(","),
    });
    const response = await authFetch(`${API_BASE}/funds/by-ids?${params}`);
    return handleResponse<FeaturedFundsResponse>(response);
  },

  /**
   * Natural language search with SSE streaming
   * POST /search/nl/stream
   */
  async *searchNLStream(
    query: string,
    context?: SearchContext,
    signal?: AbortSignal,
    lang?: string
  ): AsyncGenerator<SSEEvent> {
    if (IS_DEMO_MODE) {
      const scenario = getDemoNLScenario(query, context);
      if (scenario) {
        // Build a QuerySpec that includes the scenario instruments by id
        const ids = scenario.instruments.map((i) => i.id);
        const demoQuerySpec: QuerySpec = {
          base: "instruments",
          filters: {
            logic: "and" as const,
            children: [
              {
                type: "column" as const,
                column: "id",
                operator: "in",
                value: ids,
                displayLabel: scenario.filterLabels?.[0],
              },
              // Add a second label chip if the scenario provides two labels
              ...(scenario.filterLabels && scenario.filterLabels.length > 1
                ? [{
                    type: "column" as const,
                    column: "id",
                    operator: "in" as const,
                    value: ids,
                    displayLabel: scenario.filterLabels[1],
                  }]
                : []),
            ],
          },
          columns: [
            "name", "isin", "product_type", "asset_type", "management_company_name",
            "total_expense_ratio", "ytd_rate_of_return", "rate_1y", "risk", "geography",
            "sector_or_theme", "currency",
          ],
          sort: [{ column: "ytd_rate_of_return", direction: "desc" }],
          page: 1,
          pageSize: 25,
        };

        // Simulate SSE events with realistic timing
        yield { event: "status" as SSEEventType, data: "Analyzing your query..." };
        await delay(600);
        yield { event: "status" as SSEEventType, data: "Searching products..." };
        await delay(800);
        yield {
          event: "query_spec" as SSEEventType,
          data: { query_spec: demoQuerySpec, total_count: scenario.instruments.length },
        };
        await delay(1200);
        yield { event: "ai_message" as SSEEventType, data: scenario.aiMessage };
        await delay(300);
        yield { event: "explanation" as SSEEventType, data: scenario.explanation };
        yield { event: "search_description" as SSEEventType, data: scenario.searchDescription };
        yield { event: "follow_ups" as SSEEventType, data: scenario.followUps };
        yield { event: "done" as SSEEventType, data: {} };
        return;
      }
    }

    const response = await authFetch(`${API_BASE}/search/nl/stream`, {
      method: "POST",
      body: JSON.stringify({ query, context, lang }),
      signal,
    });

    if (!response.ok) {
      await handleResponse(response);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let buffer = "";

    let currentEvent: SSEEventType | null = null;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE events from buffer
        const lines = buffer.split("\n");
        buffer = lines.pop() || ""; // Keep incomplete last line in buffer

        for (const line of lines) {
          if (line.startsWith("event: ")) {
            currentEvent = line.slice(7).trim() as SSEEventType;
          } else if (line.startsWith("data: ") && currentEvent) {
            try {
              const data = JSON.parse(line.slice(6));
              yield { event: currentEvent, data };
            } catch {
              // Skip malformed JSON
            }
            currentEvent = null;
          } else if (line === "") {
            currentEvent = null;
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  },

  // ==========================================================================
  // Product Detail Endpoints
  // ==========================================================================

  /**
   * Get complete product detail for modal
   * GET /product/{id}
   */
  async getProductDetail(instrumentId: string): Promise<ProductDetailResponse> {
    if (IS_DEMO_MODE) {
      try {
        const response = await authFetch(`${API_BASE}/product/${encodeURIComponent(instrumentId)}`);
        return await handleResponse<ProductDetailResponse>(response);
      } catch {
        return getDemoProductDetail(instrumentId);
      }
    }
    const response = await authFetch(`${API_BASE}/product/${encodeURIComponent(instrumentId)}`);
    return handleResponse<ProductDetailResponse>(response);
  },

  /**
   * Get performance data with optional date range
   * GET /product/{id}/performance
   */
  async getProductPerformance(
    instrumentId: string,
    startDate?: string,
    endDate?: string
  ): Promise<PerformanceResponse> {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);

    const queryString = params.toString();
    const url = `${API_BASE}/product/${encodeURIComponent(instrumentId)}/performance${queryString ? `?${queryString}` : ""}`;
    const response = await authFetch(url);
    return handleResponse<PerformanceResponse>(response);
  },

  /**
   * Get documents for a fund
   * GET /product/{id}/documents
   */
  async getProductDocuments(instrumentId: string): Promise<DocumentInfo[]> {
    const response = await authFetch(`${API_BASE}/product/${encodeURIComponent(instrumentId)}/documents`);
    return handleResponse<DocumentInfo[]>(response);
  },
};

export { APIError };
