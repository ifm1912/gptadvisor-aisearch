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
} from "@/types/api";
import type {
  ProductDetailResponse,
  PerformanceResponse,
  DocumentInfo,
} from "@/types/product";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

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
      errorData.error?.message || `HTTP error ${response.status}`
    );
  }
  return response.json();
}

/**
 * API client with typed methods for each endpoint
 */
export const api = {
  /**
   * Execute a structured search with QuerySpec
   * POST /search/structured
   */
  async searchStructured(querySpec: QuerySpec): Promise<SearchStructuredResponse> {
    const transformed = transformQuerySpec(querySpec);
    const response = await fetch(`${API_BASE}/search/structured`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ querySpec: transformed }),
    });
    return handleResponse<SearchStructuredResponse>(response);
  },

  /**
   * Natural language search (uses AI agent)
   * POST /search/nl
   *
   * @param query - The natural language query
   * @param context - Optional conversation context for follow-up refinements
   */
  async searchNL(query: string, context?: SearchContext): Promise<SearchNLResponse> {
    const response = await fetch(`${API_BASE}/search/nl`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, context }),
    });
    return handleResponse<SearchNLResponse>(response);
  },

  /**
   * Analyze an already-applied QuerySpec (for pre-computed follow-ups)
   * POST /search/nl/analyze
   *
   * Called when the frontend applies a pre-computed QuerySpec from a follow-up
   * and wants the AI to analyze the results in parallel.
   *
   * @param querySpec - The QuerySpec that was applied
   * @param resultCount - Number of results from the applied QuerySpec
   * @param context - Optional conversation context
   */
  async analyzeQuerySpec(
    querySpec: QuerySpec,
    resultCount: number,
    context?: SearchContext
  ): Promise<AnalyzeResponse> {
    const transformed = transformQuerySpec(querySpec);
    const response = await fetch(`${API_BASE}/search/nl/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appliedQuerySpec: transformed,
        resultCount,
        context,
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
    const response = await fetch(`${API_BASE}/search/quick?${params}`);
    return handleResponse<QuickSearchResponse>(response);
  },

  /**
   * Get filter categories for the UI
   * GET /filters/categories
   */
  async getFilterCategories(): Promise<FilterCategoriesResponse> {
    const response = await fetch(`${API_BASE}/filters/categories`);
    return handleResponse<FilterCategoriesResponse>(response);
  },

  /**
   * Get exposure options for a specific type
   * GET /filters/exposure-options?type={type}
   */
  async getExposureOptions(type: string): Promise<ExposureOptionsResponse> {
    const response = await fetch(`${API_BASE}/filters/exposure-options?type=${encodeURIComponent(type)}`);
    return handleResponse<ExposureOptionsResponse>(response);
  },

  /**
   * Get column options for a categorical column
   * GET /filters/column-options?column={column}
   */
  async getColumnOptions(column: string): Promise<ColumnOptionsResponse> {
    const response = await fetch(`${API_BASE}/filters/column-options?column=${encodeURIComponent(column)}`);
    return handleResponse<ColumnOptionsResponse>(response);
  },

  /**
   * Get database schema (for agent)
   * GET /schema
   */
  async getSchema(): Promise<SchemaResponse> {
    const response = await fetch(`${API_BASE}/schema`);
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
    const response = await fetch(`${API_BASE}/filters/search-text?${params}`);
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
    const response = await fetch(`${API_BASE}/filters/text-options?${params}`);
    return handleResponse<ColumnOptionsResponse>(response);
  },

  /**
   * Get featured/popular funds for home state
   * GET /funds/featured
   */
  async getFeaturedFunds(): Promise<FeaturedFundsResponse> {
    const response = await fetch(`${API_BASE}/funds/featured`);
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
    const response = await fetch(`${API_BASE}/funds/by-ids?${params}`);
    return handleResponse<FeaturedFundsResponse>(response);
  },

  /**
   * Natural language search with SSE streaming
   * POST /search/nl/stream
   *
   * Yields SSE events progressively: query_spec first, then ai_message, follow_ups, etc.
   */
  async *searchNLStream(
    query: string,
    context?: SearchContext,
    signal?: AbortSignal
  ): AsyncGenerator<SSEEvent> {
    const response = await fetch(`${API_BASE}/search/nl/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, context }),
      signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new APIError(
        response.status,
        errorData.error?.code || "UNKNOWN_ERROR",
        errorData.error?.message || `HTTP error ${response.status}`
      );
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE events from buffer
        const lines = buffer.split("\n");
        buffer = lines.pop() || ""; // Keep incomplete last line in buffer

        let currentEvent: SSEEventType | null = null;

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
    const response = await fetch(`${API_BASE}/product/${encodeURIComponent(instrumentId)}`);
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
    const response = await fetch(url);
    return handleResponse<PerformanceResponse>(response);
  },

  /**
   * Get documents for a fund
   * GET /product/{id}/documents
   */
  async getProductDocuments(instrumentId: string): Promise<DocumentInfo[]> {
    const response = await fetch(`${API_BASE}/product/${encodeURIComponent(instrumentId)}/documents`);
    return handleResponse<DocumentInfo[]>(response);
  },
};

export { APIError };
