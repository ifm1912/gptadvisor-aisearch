"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ColumnOptionsResponse } from "@/types/api";

/**
 * Hook for loading column options dynamically
 * Only fetches when column is provided
 */
export function useColumnOptions(column: string | null) {
  return useQuery<ColumnOptionsResponse>({
    queryKey: ["columnOptions", column],
    queryFn: () => api.getColumnOptions(column!),
    enabled: !!column,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
