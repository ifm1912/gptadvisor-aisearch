"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchStore } from "@/lib/store";
import { api } from "@/lib/api";
import type { SearchStructuredResponse } from "@/types/api";

/**
 * Hook for executing searches using the unified QuerySpec approach.
 *
 * All searches (text search + filters) are now combined into a single QuerySpec
 * and executed via /search/structured. This ensures that:
 * - Text search and filters work together (AND logic)
 * - Pagination and sorting are consistent
 * - Single source of truth for search state
 */
export function useSearchQuery() {
  const querySpec = useSearchStore((state) => state.querySpec);
  const setLastResultCount = useSearchStore((state) => state.setLastResultCount);

  const query = useQuery<SearchStructuredResponse>({
    queryKey: ["search", querySpec],
    queryFn: () => api.searchStructured(querySpec),
    staleTime: 30_000,
  });

  // Sync result count to store for zero-results AI search feature
  useEffect(() => {
    if (query.data) {
      setLastResultCount(query.data.pagination.totalCount);
    }
  }, [query.data, setLastResultCount]);

  return {
    ...query,
    data: query.data
      ? {
          data: query.data.data,
          pagination: query.data.pagination,
        }
      : undefined,
  };
}
