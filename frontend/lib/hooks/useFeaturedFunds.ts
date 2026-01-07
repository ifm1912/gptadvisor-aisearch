"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { FeaturedFundsResponse } from "@/types/api";

/**
 * Hook for fetching featured/popular funds for the home state.
 *
 * Uses a longer stale time since featured funds rarely change.
 */
export function useFeaturedFunds() {
  return useQuery<FeaturedFundsResponse>({
    queryKey: ["featured-funds"],
    queryFn: () => api.getFeaturedFunds(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook for fetching funds by IDs (for recently viewed).
 *
 * Only fetches when IDs are provided and loaded from localStorage.
 */
export function useRecentlyViewedFunds(fundIds: string[], isLoaded: boolean) {
  return useQuery<FeaturedFundsResponse>({
    queryKey: ["recently-viewed-funds", fundIds],
    queryFn: () => api.getFundsByIds(fundIds),
    staleTime: 30_000, // 30 seconds
    enabled: isLoaded && fundIds.length > 0,
  });
}
