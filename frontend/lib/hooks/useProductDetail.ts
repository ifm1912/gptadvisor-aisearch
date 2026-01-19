"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ProductDetailResponse, PerformanceResponse } from "@/types/product";

/**
 * Hook for fetching complete product detail for the modal.
 *
 * @param instrumentId - The instrument UUID
 * @param enabled - Whether to enable the query (default: true)
 */
export function useProductDetail(instrumentId: string | null, enabled = true) {
  return useQuery<ProductDetailResponse>({
    queryKey: ["product-detail", instrumentId],
    queryFn: () => api.getProductDetail(instrumentId!),
    staleTime: 2 * 60 * 1000, // 2 minutes
    enabled: enabled && !!instrumentId,
  });
}

/**
 * Hook for fetching performance data with custom date range.
 *
 * Used when changing the chart period in the product detail modal.
 *
 * @param instrumentId - The instrument UUID
 * @param startDate - Start date (ISO format YYYY-MM-DD)
 * @param endDate - End date (ISO format YYYY-MM-DD)
 * @param enabled - Whether to enable the query
 */
export function useProductPerformance(
  instrumentId: string | null,
  startDate?: string,
  endDate?: string,
  enabled = true
) {
  return useQuery<PerformanceResponse>({
    queryKey: ["product-performance", instrumentId, startDate, endDate],
    queryFn: () => api.getProductPerformance(instrumentId!, startDate, endDate),
    staleTime: 2 * 60 * 1000, // 2 minutes
    enabled: enabled && !!instrumentId,
  });
}

/**
 * Calculate date range for a given performance period.
 *
 * @param period - The period identifier (1M, 3M, 6M, YTD, 1Y, 3Y, 5Y, MAX)
 * @returns Object with startDate and endDate in ISO format
 */
export function getDateRangeForPeriod(period: string): { startDate: string; endDate: string } {
  const endDate = new Date();
  let startDate = new Date();

  switch (period) {
    case "1M":
      startDate.setMonth(startDate.getMonth() - 1);
      break;
    case "3M":
      startDate.setMonth(startDate.getMonth() - 3);
      break;
    case "6M":
      startDate.setMonth(startDate.getMonth() - 6);
      break;
    case "YTD":
      startDate = new Date(startDate.getFullYear(), 0, 1);
      break;
    case "1Y":
      startDate.setFullYear(startDate.getFullYear() - 1);
      break;
    case "3Y":
      startDate.setFullYear(startDate.getFullYear() - 3);
      break;
    case "5Y":
      startDate.setFullYear(startDate.getFullYear() - 5);
      break;
    case "MAX":
    default:
      // For MAX, use 10 years or let API decide
      startDate.setFullYear(startDate.getFullYear() - 10);
      break;
  }

  return {
    startDate: startDate.toISOString().split("T")[0],
    endDate: endDate.toISOString().split("T")[0],
  };
}
