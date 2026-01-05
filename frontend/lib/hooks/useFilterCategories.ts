"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { FilterCategoriesResponse } from "@/types/api";

/**
 * Hook for loading filter categories from the backend
 * Categories rarely change, so we use a long stale time
 */
export function useFilterCategories() {
  return useQuery<FilterCategoriesResponse>({
    queryKey: ["filterCategories"],
    queryFn: () => api.getFilterCategories(),
    staleTime: Infinity, // Categories rarely change
  });
}
