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
  /** Minimum similarity threshold for fuzzy search (0.0-1.0). Default 0.3 matches pg_trgm default. */
  fuzzyThreshold?: number;
}

export interface PaginationInfo {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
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
