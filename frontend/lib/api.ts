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
