// Fund Types
export interface Fund {
  id: string;
  name: string;
  ticker: string;
  manager: string;
  category: string;
  region: string;
  aum: number;
  ter: number;
  rating: number;
  return1y: number;
  return3y: number;
  return5y?: number;
  ytdReturn?: number;
  volatility?: number;
  sharpeRatio?: number;
  currency?: string;
  inceptionDate?: string;
}

// Matched Exposure - returned when exposure filters are applied
export interface MatchedExposure {
  exposureType: string;
  exposureSubtype: string;
  weight: number | null;
}

// Search result with optional matched exposures
export interface SearchResult {
  id: number;
  name: string;
  isin?: string;
  asset_type?: string;
  ytd_rate_of_return?: number;
  total_expense_ratio?: number;
  [key: string]: unknown;
  matched_exposures?: MatchedExposure[];
}

// Filter Types
export type FilterOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "not_contains"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "in"
  | "not_in"
  | "is_empty"
  | "is_not_empty"
  | "exists"
  | "fuzzy";

export interface FilterCondition {
  id: string;
  type: "column" | "exposure";
  column?: string;
  exposureType?: string;
  exposureSubtype?: string;
  exposureField?: "subtype" | "weight";
  operator: FilterOperator;
  value: any;
  displayLabel?: string; // Optional - used for UI display only
}

export interface FilterGroup {
  id: string;
  logicalOperator: "AND" | "OR";
  children: (FilterCondition | FilterGroup)[];
}

export interface SortCriteria {
  column: string;
  direction: "ASC" | "DESC";
}

export interface QuerySpec {
  base: string;
  filters: FilterGroup;
  columns: string[];
  sort: SortCriteria[];
  page: number;
  pageSize: number;
}

export interface PaginationInfo {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

// Structured search response from API
export interface SearchStructuredResponse {
  data: SearchResult[];
  querySpec: QuerySpec;
  pagination: PaginationInfo;
  hasExposureData: boolean;
}

// Quick Filter Types
export interface QuickFilter {
  id: string;
  label: string;
  category: "type" | "region" | "rating" | "other";
  filterCondition: Partial<FilterCondition>;
}

// Filter Category for Advanced Modal
export interface FilterDefinition {
  id: string;
  label: string;
  column?: string;
  exposureType?: string;
  dataType: "text" | "number" | "percent" | "category" | "date" | "exposure";
  operators: FilterOperator[];
  options?: string[];
}

export interface FilterCategory {
  id: string;
  label: string;
  icon?: string;
  children?: FilterCategory[];
  filters?: FilterDefinition[];
}

// Navigation Types
export interface NavItem {
  id: string;
  label: string;
  icon: string;
  href: string;
  active?: boolean;
}

// UI State Types
export interface UIState {
  sidebarCollapsed: boolean;
  advancedFiltersOpen: boolean;
  isLoading: boolean;
  searchQuery: string;
}
