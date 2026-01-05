"use client";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { QuickSearchResponse } from "@/types/api";

/**
 * Custom hook for debouncing a value
 * @param value The value to debounce
 * @param delay Delay in milliseconds
 */
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

interface UseQuickSearchOptions {
  /** Minimum characters required to trigger search (default: 2) */
  minLength?: number;
  /** Debounce delay in milliseconds (default: 300) */
  debounceMs?: number;
  /** Page number (default: 1) */
  page?: number;
  /** Page size (default: 25) */
  pageSize?: number;
  /** Whether the search is enabled (default: true) */
  enabled?: boolean;
}

/**
 * Hook for quick text search with debounce
 *
 * Searches across name, ISIN, and management company using
 * a combination of exact matching (ISIN) and fuzzy search (name, company).
 *
 * @param searchTerm The term to search for
 * @param options Configuration options
 *
 * @example
 * ```tsx
 * const { data, isPending, isError } = useQuickSearch(inputValue);
 *
 * // With options
 * const { data } = useQuickSearch(inputValue, {
 *   minLength: 3,
 *   debounceMs: 500,
 *   pageSize: 10,
 * });
 * ```
 */
export function useQuickSearch(
  searchTerm: string,
  options: UseQuickSearchOptions = {}
) {
  const {
    minLength = 2,
    debounceMs = 300,
    page = 1,
    pageSize = 25,
    enabled = true,
  } = options;

  // Debounce the search term
  const debouncedTerm = useDebounce(searchTerm, debounceMs);

  // Only enable query when term meets minimum length
  const isValidTerm = debouncedTerm.trim().length >= minLength;

  return useQuery<QuickSearchResponse>({
    queryKey: ["quickSearch", debouncedTerm, page, pageSize],
    queryFn: () => api.quickSearch(debouncedTerm.trim(), page, pageSize),
    enabled: enabled && isValidTerm,
    staleTime: 30_000, // 30 seconds cache
  });
}

// Also export the debounce hook for reuse
export { useDebounce };
