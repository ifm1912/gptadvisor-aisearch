"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ExposureOptionsResponse } from "@/types/api";

/**
 * Hook for loading exposure options dynamically
 * Only fetches when type is provided
 */
export function useExposureOptions(type: string | null) {
  return useQuery<ExposureOptionsResponse>({
    queryKey: ["exposureOptions", type],
    queryFn: () => api.getExposureOptions(type!),
    enabled: !!type,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
