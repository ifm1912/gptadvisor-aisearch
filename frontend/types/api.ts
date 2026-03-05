/**
 * API Types - DTOs matching the backend responses
 */

import type { QuerySpec, FilterOperator, FilterCategory, FilterDefinition, FilterGroup } from "./index";

// ============================================================================
// Instrument Types (Backend data model)
// ============================================================================

export interface Instrument {
  id: number;
  name: string;
  isin: string | null;
  ticker: string | null;
  market: string | null;
  // Classification
  product_type: string | null;
  asset_type: string | null;
  class_type: string | null;
  management_type: string | null;
  style: string | null;
  market_capitalisation: string | null;
  // Geography
  geography: string | null;
  currency: string | null;
  sector_or_theme: string | null;
  // Fees
  total_expense_ratio: number | null;
  management_fee: number | null;
  subscription_fee: number | null;
  redemption_fee: number | null;
  // Returns
  ytd_rate_of_return: number | null;
  mtd_rate_of_return: number | null;
  rate_3m: number | null;
  rate_6m: number | null;
  rate_1y: number | null;
  rate_3ya: number | null;
  rate_5ya: number | null;
  // Fees (additional)
  performance_fee: number | null;
  // Returns (historical by year)
  performance_2019: number | null;
  performance_2020: number | null;
  performance_2021: number | null;
  performance_2022: number | null;
  performance_2023: number | null;
  performance_2024: number | null;
  performance_2025: number | null;
  // Risk
  risk: number | null;
  standard_deviation_1y: number | null;
  standard_deviation_3y: number | null;
  standard_deviation_5y: number | null;
  sharpe_ratio_1y: number | null;
  sharpe_ratio_3y: number | null;
  sharpe_ratio_5y: number | null;
  drawdown_1y: number | null;
  drawdown_3y: number | null;
  drawdown_5y: number | null;
  alpha_1y: number | null;
  alpha_3y: number | null;
  alpha_5y: number | null;
  beta_1y: number | null;
  beta_3y: number | null;
  beta_5y: number | null;
  // Manager
  management_company_name: string | null;
  focus_list: string | null;
  // Market
  market_code: string | null;
  distribution_type: string | null;
  // Indicators
  ethic_fund_indicator: string | null;
  transferable: string | null;
  ucit_iic_indicator: string | null;
  nav_hedge_indicator: string | null;
  fund_of_funds_indicator: string | null;
  complexity_indicator: string | null;
  fund_closing_status: string | null;
  // Other
  sustainability_article: string | null;
  distributes_dividends: string | null;
  fund_group_code: string | null;
  fixed_income_term: string | null;
  fixed_income_type: string | null;
  fixed_income_credit_quality: string | null;
}

// ============================================================================
// Pagination Types
// ============================================================================

export interface Pagination {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

// ============================================================================
// Search Responses
// ============================================================================

export interface SearchStructuredResponse {
  data: Instrument[];
  querySpec: QuerySpec;
  pagination: Pagination;
}

export interface FollowUpSuggestion {
  displayText: string;
  fullQuery: string;
  querySpec?: QuerySpec;  // Pre-computed QuerySpec for immediate filter application
}

export interface SearchNLResponse {
  querySpec: QuerySpec;
  aiMessage: string;
  explanation: string;
  followUps: FollowUpSuggestion[];
  searchDescription: string;  // One-line description of the search (max 80 chars)
}

export interface QuickSearchResponse {
  data: Instrument[];
  pagination: Pagination;
  searchTerm: string;
}

// ============================================================================
// Filter Responses
// ============================================================================

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

export interface APIFilterDefinition {
  id: string;
  label: string;
  column?: string;
  exposureType?: string;
  dataType: "text" | "number" | "percent" | "category" | "date" | "exposure";
  operators: FilterOperator[];
  options?: FilterOption[];
  loadOptionsFrom?: string;
}

export interface APIFilterCategory {
  id: string;
  label: string;
  icon?: string;
  children?: APIFilterCategory[];
  filters?: APIFilterDefinition[];
}

export interface FilterCategoriesResponse {
  categories: APIFilterCategory[];
}

export interface ExposureOption {
  value: string;
  label: string;
  count: number;
}

export interface ExposureOptionsResponse {
  exposureType: string;
  options: ExposureOption[];
}

export interface ColumnOption {
  value: string;
  label: string;
  count: number;
}

export interface ColumnOptionsResponse {
  column: string;
  options: ColumnOption[];
}

export interface TextSearchOption {
  value: string;
  label: string;
  count: number;
}

export interface TextSearchResponse {
  column: string;
  query: string;
  options: TextSearchOption[];
}

// ============================================================================
// Schema Types
// ============================================================================

export interface ColumnSchema {
  name: string;
  type: string;
  description: string;
  nullable?: boolean;
  searchType?: "exact" | "fuzzy";
  possibleValues?: string[];
  format?: string;
}

export interface TableSchema {
  name: string;
  description: string;
  columns: ColumnSchema[];
}

export interface ExposureTypeSchema {
  type: string;
  description: string;
  subtypes: string[] | null;
  useFuzzy: boolean;
}

export interface SchemaResponse {
  tables: TableSchema[];
  exposureTypes: ExposureTypeSchema[];
}

// ============================================================================
// Fund Card Types (Home State)
// ============================================================================

export interface FundCardData {
  id: string;  // UUID string
  name: string;
  isin: string | null;
  ticker: string | null;
  management_company_name: string | null;
  product_type: string | null;
  rate_3m: number | null;
  sparkline_data: number[];
}

export interface FeaturedFundsResponse {
  funds: FundCardData[];
}

// ============================================================================
// SSE Streaming Types
// ============================================================================

export type SSEEventType = "status" | "query_spec" | "ai_message"
  | "explanation" | "search_description" | "follow_ups" | "done" | "error";

export interface SSEEvent {
  event: SSEEventType;
  data: unknown;
}

// ============================================================================
// Error Types
// ============================================================================

export interface APIError {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

// ============================================================================
// Conversation Types (for follow-up context)
// ============================================================================

export interface ConversationTurn {
  userQuery: string;
  aiResponse: string;
  explanation: string;
  appliedFilters: FilterGroup;
  appliedQuerySpec?: QuerySpec;
}

export interface SearchContext {
  conversationHistory: ConversationTurn[];
}

// ============================================================================
// Request Types
// ============================================================================

export interface SearchStructuredRequest {
  querySpec: QuerySpec;
}

export interface SearchNLRequest {
  query: string;
  context?: SearchContext;
}

// ============================================================================
// Analyze Types (for pre-computed follow-ups)
// ============================================================================

export interface AnalyzeRequest {
  appliedQuerySpec: QuerySpec;  // The QuerySpec that was applied
  resultCount: number;          // Number of results from the applied QuerySpec
  context?: SearchContext;      // Optional conversation context
}

export interface AnalyzeResponse {
  aiMessage: string;            // AI explanation of the results
  explanation: string;          // Detailed context
  followUps: FollowUpSuggestion[];  // New suggestions with pre-computed querySpecs
  searchDescription: string;    // One-line description of the search
}
