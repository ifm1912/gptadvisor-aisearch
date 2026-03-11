import { create } from "zustand";
import { generateId } from "./utils";
import type {
  QuerySpec,
  FilterGroup,
  FilterCondition,
  SortCriteria,
} from "@/types";
import type { ConversationTurn, FollowUpSuggestion } from "@/types/api";
import type { SearchSession } from "./search-session";

// Special ID for the search text filter group
const SEARCH_TEXT_GROUP_ID = "search_text_group";

/**
 * Tokenizes a search term into individual words.
 * Filters out short words (< 2 chars) and normalizes whitespace.
 */
function tokenizeSearchTerm(term: string): string[] {
  return term
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length >= 2);
}

/**
 * Creates a filter group for a single token that must match in any searchable field.
 * Uses OR logic: token can match in name OR management_company OR isin.
 *
 * Strategy:
 * - name: fuzzy search (allows "latin" to match "latinoamerica", "Latin American", etc.)
 * - management_company_name: ILIKE (exact substring, more precise for company names)
 * - isin: ILIKE (exact substring for codes)
 */
function createTokenFilterGroup(token: string, index: number): FilterGroup {
  return {
    id: `${SEARCH_TEXT_GROUP_ID}_token_${index}`,
    logicalOperator: "OR",
    children: [
      {
        id: `${SEARCH_TEXT_GROUP_ID}_token_${index}_name`,
        type: "column",
        column: "name",
        operator: "fuzzy", // Fuzzy for flexible name matching
        value: token,
      },
      {
        id: `${SEARCH_TEXT_GROUP_ID}_token_${index}_isin`,
        type: "column",
        column: "isin",
        operator: "contains",
        value: token,
      },
      {
        id: `${SEARCH_TEXT_GROUP_ID}_token_${index}_mgmt`,
        type: "column",
        column: "management_company_name",
        operator: "contains", // ILIKE for precise company matching
        value: token,
      },
    ],
  };
}

/**
 * Creates a filter group for text search across name, ISIN, and management company.
 *
 * Strategy: Tokenize the search term and require ALL tokens to match.
 * Each token can match in ANY field (OR between fields).
 * This ensures "small caps santander" returns only small caps funds from Santander,
 * not ALL Santander funds.
 *
 * Example: "small caps santander" becomes:
 *   (name % 'small' OR mgmt % 'small' OR isin ILIKE '%small%')
 *   AND (name % 'caps' OR mgmt % 'caps' OR isin ILIKE '%caps%')
 *   AND (name % 'santander' OR mgmt % 'santander' OR isin ILIKE '%santander%')
 */
export function createSearchTextGroup(term: string): FilterGroup {
  const tokens = tokenizeSearchTerm(term);

  // If only one token or empty, use hybrid search
  // - name: fuzzy (flexible matching for fund names)
  // - isin: contains (exact for codes)
  // - management_company: contains (precise for company names)
  if (tokens.length <= 1) {
    const singleTerm = tokens[0] || term.trim();
    return {
      id: SEARCH_TEXT_GROUP_ID,
      logicalOperator: "OR",
      children: [
        {
          id: `${SEARCH_TEXT_GROUP_ID}_name`,
          type: "column",
          column: "name",
          operator: "fuzzy",
          value: singleTerm,
        },
        {
          id: `${SEARCH_TEXT_GROUP_ID}_isin`,
          type: "column",
          column: "isin",
          operator: "contains",
          value: singleTerm,
        },
        {
          id: `${SEARCH_TEXT_GROUP_ID}_mgmt`,
          type: "column",
          column: "management_company_name",
          operator: "contains",
          value: singleTerm,
        },
      ],
    };
  }

  // Multiple tokens: AND between tokens, OR between fields for each token
  return {
    id: SEARCH_TEXT_GROUP_ID,
    logicalOperator: "AND",
    children: tokens.map((token, index) => createTokenFilterGroup(token, index)),
  };
}

/**
 * Removes the search text group from filter children
 */
function removeSearchTextGroup(children: (FilterCondition | FilterGroup)[]): (FilterCondition | FilterGroup)[] {
  return children.filter((child) => {
    if ("id" in child && child.id === SEARCH_TEXT_GROUP_ID) return false;
    return true;
  });
}

/**
 * Updates or adds the search text group in filter children
 */
function updateSearchTextGroup(
  children: (FilterCondition | FilterGroup)[],
  term: string
): (FilterCondition | FilterGroup)[] {
  // Remove existing search group first
  const filtered = removeSearchTextGroup(children);

  // Add new search group if term is valid
  if (term.trim().length >= 2) {
    return [createSearchTextGroup(term.trim()), ...filtered];
  }

  return filtered;
}

interface SearchState {
  // Query State
  querySpec: QuerySpec;
  searchQuery: string; // Legacy - for NL search (hidden for now)
  quickSearchTerm: string; // Active quick search term

  // UI State
  isLoading: boolean;
  isAIThinking: boolean;
  advancedFiltersOpen: boolean;

  // AI Message
  aiMessage: string | null;
  followUps: FollowUpSuggestion[];
  userQuery: string | null; // User's original query for AI search display
  aiSuggestionsExpanded: boolean; // Toggle "Refinar con IA" chips section

  // Conversation History (for follow-up context)
  conversationHistory: ConversationTurn[];

  // Search Results State
  lastResultCount: number | null; // null = no search yet, 0+ = actual count

  // Search Description (from AI agent)
  searchDescription: string | null; // One-line description of the current search

  // Product Detail State
  selectedFundId: string | null; // ID of fund for product detail modal

  // Comparison State
  comparisonIds: string[]; // max 3 fund IDs

  // Actions
  setSearchQuery: (query: string) => void;
  setQuickSearchTerm: (term: string) => void;
  clearQuickSearch: () => void;
  setLoading: (loading: boolean) => void;
  setAIThinking: (thinking: boolean) => void;
  toggleAdvancedFilters: () => void;
  setAdvancedFiltersOpen: (open: boolean) => void;

  // Filter Actions
  addFilter: (filter: FilterCondition) => void;
  removeFilter: (filterId: string) => void;
  clearAllFilters: () => void;
  updateFilters: (filters: FilterGroup) => void;

  // Sort Actions
  setSort: (sort: SortCriteria[]) => void;
  toggleSort: (column: string) => void;

  // Pagination Actions
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;

  // Column Actions
  setColumns: (columns: string[]) => void;

  // AI Actions
  setAIMessage: (message: string | null) => void;
  setFollowUps: (followUps: FollowUpSuggestion[]) => void;
  setUserQuery: (query: string | null) => void;

  // Conversation History Actions
  addConversationTurn: (turn: ConversationTurn) => void;
  clearConversation: () => void;

  // AI Mode Actions
  setAISuggestionsExpanded: (expanded: boolean) => void;

  // QuerySpec Actions
  setQuerySpec: (querySpec: QuerySpec) => void;

  // Search Results Actions
  setLastResultCount: (count: number | null) => void;

  // Search Description Actions
  setSearchDescription: (description: string | null) => void;

  // Product Detail Actions
  setSelectedFundId: (fundId: string | null) => void;

  // Comparison Actions
  addToComparison: (id: string) => void;
  removeFromComparison: (id: string) => void;
  clearComparison: () => void;

  // Session Actions
  resetToSession: (session: SearchSession) => void;
  resetToEmpty: () => void;
}

// Default columns for instruments — includes ALL fields any tab may need
const DEFAULT_COLUMNS = [
  // General
  "name", "isin", "ticker", "management_company_name",
  "product_type", "asset_type", "market", "focus_list",
  "currency", "risk",
  // Returns
  "ytd_rate_of_return", "rate_1y", "rate_3ya", "rate_5ya",
  "performance_2022", "performance_2023", "performance_2024", "performance_2025",
  // Fees
  "total_expense_ratio", "management_fee", "performance_fee",
  // Market
  "market_code", "geography", "sector_or_theme",
  // Operativa
  "transferable", "ucit_iic_indicator", "complexity_indicator",
  "fund_of_funds_indicator", "nav_hedge_indicator",
  "fund_closing_status", "distribution_type",
  // Ratios
  "standard_deviation_1y", "standard_deviation_3y",
  "drawdown_1y", "drawdown_3y",
  "sharpe_ratio_1y", "sharpe_ratio_3y",
  "alpha_1y", "alpha_3y", "beta_1y",
  // Otros
  "management_type", "market_capitalisation",
  "sustainability_article", "distributes_dividends",
  "fixed_income_term", "fixed_income_type", "fixed_income_credit_quality",
];

const initialQuerySpec: QuerySpec = {
  base: "instruments",
  filters: {
    id: "root",
    logicalOperator: "AND",
    children: [],
  },
  columns: DEFAULT_COLUMNS,
  sort: [
    { column: "focus_list", direction: "DESC" },
    { column: "ytd_rate_of_return", direction: "DESC" },
  ],
  page: 1,
  pageSize: 20,
};

export const useSearchStore = create<SearchState>((set, get) => ({
  // Initial State
  querySpec: initialQuerySpec,
  searchQuery: "",
  quickSearchTerm: "",
  isLoading: false,
  isAIThinking: false,
  advancedFiltersOpen: false,
  aiMessage: null,
  followUps: [],
  userQuery: null,
  aiSuggestionsExpanded: false,
  conversationHistory: [],
  lastResultCount: null,
  searchDescription: null,
  selectedFundId: null,
  comparisonIds: [],

  // Basic Actions
  setSearchQuery: (query) => set({ searchQuery: query }),

  setQuickSearchTerm: (term) =>
    set((state) => {
      const hasValidSearch = term.trim().length >= 2;
      return {
        quickSearchTerm: term,
        lastResultCount: null, // Reset when search term changes
        querySpec: {
          ...state.querySpec,
          filters: {
            ...state.querySpec.filters,
            children: updateSearchTextGroup(state.querySpec.filters.children, term),
          },
          // Clear sort when fuzzy search is active (backend sorts by relevance)
          sort: hasValidSearch ? [] : state.querySpec.sort,
          page: 1, // Reset to first page on search change
        },
      };
    }),

  clearQuickSearch: () =>
    set((state) => ({
      quickSearchTerm: "",
      lastResultCount: null, // Reset when search cleared
      querySpec: {
        ...state.querySpec,
        filters: {
          ...state.querySpec.filters,
          children: removeSearchTextGroup(state.querySpec.filters.children),
        },
        // Restore default sort when search is cleared
        sort: [
          { column: "focus_list", direction: "DESC" },
          { column: "ytd_rate_of_return", direction: "DESC" },
        ],
        page: 1,
      },
    })),

  setLoading: (loading) => set({ isLoading: loading }),
  setAIThinking: (thinking) => set({ isAIThinking: thinking }),

  toggleAdvancedFilters: () =>
    set((state) => ({ advancedFiltersOpen: !state.advancedFiltersOpen })),

  setAdvancedFiltersOpen: (open) => set({ advancedFiltersOpen: open }),

  // Filter Actions
  addFilter: (filter) =>
    set((state) => ({
      querySpec: {
        ...state.querySpec,
        filters: {
          ...state.querySpec.filters,
          children: [...state.querySpec.filters.children, filter],
        },
        page: 1,
      },
    })),

  removeFilter: (filterId) =>
    set((state) => {
      const removeFromGroup = (group: FilterGroup): FilterGroup => ({
        ...group,
        children: group.children
          .filter((child) => {
            if ("id" in child && child.id === filterId) return false;
            return true;
          })
          .map((child) => {
            if ("logicalOperator" in child) {
              return removeFromGroup(child as FilterGroup);
            }
            return child;
          }),
      });

      return {
        querySpec: {
          ...state.querySpec,
          filters: removeFromGroup(state.querySpec.filters),
          page: 1,
        },
      };
    }),

  clearAllFilters: () =>
    set((state) => ({
      aiMessage: null,
      followUps: [],
      userQuery: null,
      conversationHistory: [],
      aiSuggestionsExpanded: false,
      searchDescription: null,
      quickSearchTerm: "",
      querySpec: {
        ...state.querySpec,
        filters: {
          id: "root",
          logicalOperator: "AND" as const,
          children: [],
        },
        // Restore default sort with focus_list priority
        sort: [
          { column: "focus_list", direction: "DESC" },
          { column: "ytd_rate_of_return", direction: "DESC" },
        ],
        page: 1,
      },
    })),

  updateFilters: (filters) =>
    set((state) => ({
      querySpec: {
        ...state.querySpec,
        filters,
        page: 1,
      },
    })),

  // Sort Actions
  setSort: (sort) =>
    set((state) => ({
      querySpec: {
        ...state.querySpec,
        sort,
        page: 1,
      },
    })),

  toggleSort: (column) =>
    set((state) => {
      // Find the "real" sort (skip focus_list priority)
      const currentSort = state.querySpec.sort.find(s => s.column !== "focus_list") ?? state.querySpec.sort[0];
      let newDirection: "ASC" | "DESC" = "DESC";

      if (currentSort?.column === column) {
        newDirection = currentSort.direction === "DESC" ? "ASC" : "DESC";
      }

      // User explicit sort replaces focus_list priority
      return {
        querySpec: {
          ...state.querySpec,
          sort: [{ column, direction: newDirection }],
          page: 1,
        },
      };
    }),

  // Pagination Actions
  setPage: (page) =>
    set((state) => ({
      querySpec: {
        ...state.querySpec,
        page,
      },
    })),

  setPageSize: (pageSize) =>
    set((state) => ({
      querySpec: {
        ...state.querySpec,
        pageSize,
        page: 1,
      },
    })),

  // Column Actions
  setColumns: (columns) =>
    set((state) => ({
      querySpec: {
        ...state.querySpec,
        columns,
      },
    })),

  // AI Actions
  setAIMessage: (message) => set({ aiMessage: message }),
  setFollowUps: (followUps) => set({ followUps }),
  setUserQuery: (query) => set({ userQuery: query }),

  // Conversation History Actions
  addConversationTurn: (turn) =>
    set((state) => ({
      conversationHistory: [...state.conversationHistory, turn],
    })),

  clearConversation: () => set({ conversationHistory: [] }),

  // AI Mode Actions
  setAISuggestionsExpanded: (expanded) => set({ aiSuggestionsExpanded: expanded }),

  // QuerySpec Actions
  setQuerySpec: (querySpec) =>
    set({
      querySpec: {
        ...querySpec,
        // Always use DEFAULT_COLUMNS regardless of what the agent returns
        columns: DEFAULT_COLUMNS,
      },
    }),

  // Search Results Actions
  setLastResultCount: (count) => set({ lastResultCount: count }),

  // Search Description Actions
  setSearchDescription: (description) => set({ searchDescription: description }),

  // Product Detail Actions
  setSelectedFundId: (fundId) => set({ selectedFundId: fundId }),

  // Comparison Actions
  addToComparison: (id) =>
    set((state) => {
      if (state.comparisonIds.length >= 3) return state;
      if (state.comparisonIds.includes(id)) return state;
      return { comparisonIds: [...state.comparisonIds, id] };
    }),

  removeFromComparison: (id) =>
    set((state) => ({
      comparisonIds: state.comparisonIds.filter((cid) => cid !== id),
    })),

  clearComparison: () => set({ comparisonIds: [] }),

  // Session Actions
  resetToSession: (session) =>
    set({
      querySpec: {
        ...session.querySpec,
        columns: DEFAULT_COLUMNS,
      },
      quickSearchTerm: session.quickSearchTerm,
      aiMessage: session.aiMessage,
      followUps: session.followUps,
      userQuery: session.userQuery,
      conversationHistory: session.conversationHistory,
      searchDescription: session.searchDescription,
      isLoading: false,
      isAIThinking: false,
    }),

  resetToEmpty: () =>
    set({
      querySpec: initialQuerySpec,
      quickSearchTerm: "",
      aiMessage: null,
      followUps: [],
      userQuery: null,
      conversationHistory: [],
      aiSuggestionsExpanded: false,
      searchDescription: null,
      isLoading: false,
      isAIThinking: false,
      lastResultCount: null,
    }),
}));
