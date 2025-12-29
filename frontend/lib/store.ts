import { create } from "zustand";
import { generateId } from "./utils";
import type {
  Fund,
  QuerySpec,
  FilterGroup,
  FilterCondition,
  SortCriteria,
  QuickFilter,
} from "@/types";

interface SearchState {
  // Query State
  querySpec: QuerySpec;
  searchQuery: string;

  // Data
  funds: Fund[];
  totalCount: number;

  // UI State
  isLoading: boolean;
  sidebarCollapsed: boolean;
  advancedFiltersOpen: boolean;

  // AI Message
  aiMessage: string | null;
  followUps: string[];

  // Quick Filters
  activeQuickFilters: string[];

  // Actions
  setSearchQuery: (query: string) => void;
  executeSearch: (query?: string) => void;
  setFunds: (funds: Fund[]) => void;
  setLoading: (loading: boolean) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleAdvancedFilters: () => void;
  setAdvancedFiltersOpen: (open: boolean) => void;

  // Filter Actions
  addFilter: (filter: FilterCondition) => void;
  removeFilter: (filterId: string) => void;
  clearAllFilters: () => void;
  updateFilters: (filters: FilterGroup) => void;
  toggleQuickFilter: (filterId: string) => void;

  // Sort Actions
  setSort: (sort: SortCriteria[]) => void;
  toggleSort: (column: string) => void;

  // Pagination Actions
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;

  // AI Actions
  setAIMessage: (message: string | null) => void;
  setFollowUps: (followUps: string[]) => void;
}

const initialQuerySpec: QuerySpec = {
  base: "funds",
  filters: {
    id: "root",
    logicalOperator: "AND",
    children: [],
  },
  columns: [
    "name",
    "category",
    "aum",
    "ter",
    "rating",
    "return1y",
    "return3y",
  ],
  sort: [{ column: "aum", direction: "DESC" }],
  page: 1,
  pageSize: 10,
};

export const useSearchStore = create<SearchState>((set, get) => ({
  // Initial State
  querySpec: initialQuerySpec,
  searchQuery: "",
  funds: [],
  totalCount: 0,
  isLoading: false,
  sidebarCollapsed: false,
  advancedFiltersOpen: false,
  aiMessage: null,
  followUps: [],
  activeQuickFilters: [],

  // Basic Actions
  setSearchQuery: (query) => set({ searchQuery: query }),

  executeSearch: (query) => {
    const searchQuery = query ?? get().searchQuery;
    set({ isLoading: true, searchQuery });

    // Simulate API call
    setTimeout(() => {
      set({
        isLoading: false,
        aiMessage: searchQuery
          ? `He encontrado fondos que coinciden con "${searchQuery}". Los resultados están ordenados por patrimonio gestionado.`
          : null,
        followUps: searchQuery
          ? [
              "¿Quieres ver solo fondos con TER < 0.5%?",
              "¿Filtrar por rating de 5 estrellas?",
              "¿Mostrar solo fondos de Europa?",
            ]
          : [],
      });
    }, 800);
  },

  setFunds: (funds) =>
    set({ funds, totalCount: funds.length }),

  setLoading: (loading) => set({ isLoading: loading }),

  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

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
      querySpec: {
        ...state.querySpec,
        filters: {
          id: "root",
          logicalOperator: "AND",
          children: [],
        },
        page: 1,
      },
      activeQuickFilters: [],
    })),

  updateFilters: (filters) =>
    set((state) => ({
      querySpec: {
        ...state.querySpec,
        filters,
        page: 1,
      },
    })),

  toggleQuickFilter: (filterId) =>
    set((state) => {
      const isActive = state.activeQuickFilters.includes(filterId);
      return {
        activeQuickFilters: isActive
          ? state.activeQuickFilters.filter((id) => id !== filterId)
          : [...state.activeQuickFilters, filterId],
      };
    }),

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
      const currentSort = state.querySpec.sort[0];
      let newDirection: "ASC" | "DESC" = "DESC";

      if (currentSort?.column === column) {
        newDirection = currentSort.direction === "DESC" ? "ASC" : "DESC";
      }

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

  // AI Actions
  setAIMessage: (message) => set({ aiMessage: message }),
  setFollowUps: (followUps) => set({ followUps }),
}));

// Quick Filters Data
export const quickFilters: QuickFilter[] = [
  {
    id: "equity",
    label: "Equity",
    category: "type",
    filterCondition: {
      type: "column",
      column: "category",
      operator: "contains",
      value: "Blend",
    },
  },
  {
    id: "fixed-income",
    label: "Fixed Income",
    category: "type",
    filterCondition: {
      type: "column",
      column: "category",
      operator: "contains",
      value: "Bond",
    },
  },
  {
    id: "alternative",
    label: "Alternative",
    category: "type",
    filterCondition: {
      type: "column",
      column: "category",
      operator: "contains",
      value: "Alternative",
    },
  },
  {
    id: "us",
    label: "US",
    category: "region",
    filterCondition: {
      type: "column",
      column: "region",
      operator: "equals",
      value: "US",
    },
  },
  {
    id: "europe",
    label: "Europe",
    category: "region",
    filterCondition: {
      type: "column",
      column: "region",
      operator: "equals",
      value: "Europe",
    },
  },
  {
    id: "global",
    label: "Global",
    category: "region",
    filterCondition: {
      type: "column",
      column: "region",
      operator: "equals",
      value: "Global",
    },
  },
  {
    id: "esg",
    label: "ESG",
    category: "other",
    filterCondition: {
      type: "column",
      column: "name",
      operator: "contains",
      value: "ESG",
    },
  },
  {
    id: "rating-4plus",
    label: "4★+",
    category: "rating",
    filterCondition: {
      type: "column",
      column: "rating",
      operator: "gte",
      value: 4,
    },
  },
];
