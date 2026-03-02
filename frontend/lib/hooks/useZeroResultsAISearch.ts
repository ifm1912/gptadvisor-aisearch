"use client";

import { useSearchStore } from "@/lib/store";
import { useBrand } from "@/lib/brand";
import { useNLSearchStream } from "./useNLSearchStream";

/**
 * Hook for AI search when traditional search returns zero results.
 *
 * This hook encapsulates the logic for detecting when a search has returned
 * zero results and providing the ability to trigger an AI-powered search.
 *
 * @returns {Object}
 * - hasZeroResults: whether the last search returned 0 results with a valid search term
 * - canTriggerAISearch: whether AI search can be triggered (no pending search, no existing AI message)
 * - triggerAISearch: function to trigger AI search with the given query
 * - isAISearching: whether AI search is currently in progress
 */
export function useZeroResultsAISearch() {
  const lastResultCount = useSearchStore((state) => state.lastResultCount);
  const quickSearchTerm = useSearchStore((state) => state.quickSearchTerm);
  const aiMessage = useSearchStore((state) => state.aiMessage);
  const isLoading = useSearchStore((state) => state.isLoading);
  const isAIThinking = useSearchStore((state) => state.isAIThinking);

  const { config } = useBrand();
  const { searchNL } = useNLSearchStream(config.metadata.locale);
  const isSearching = isLoading || isAIThinking;

  // Zero results when: we have a search term >= 2 chars AND result count is exactly 0
  const hasZeroResults =
    lastResultCount === 0 && quickSearchTerm.trim().length >= 2;

  // Can trigger if: has zero results AND not already searching AND no AI message displayed
  const canTriggerAISearch = hasZeroResults && !isSearching && !aiMessage;

  const triggerAISearch = (query: string) => {
    if (query.trim().length >= 2) {
      searchNL(query);
    }
  };

  return {
    hasZeroResults,
    canTriggerAISearch,
    triggerAISearch,
    isAISearching: isSearching,
  };
}
