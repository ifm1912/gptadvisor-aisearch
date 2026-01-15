"use client";

import { useSearchStore } from "@/lib/store";

// ID used by the search text group in the store
const SEARCH_TEXT_GROUP_ID = "search_text_group";

/**
 * Hook to determine if the home state should be displayed.
 *
 * Home state is shown when:
 * - No quick search term (or less than 2 characters)
 * - No filters applied (excluding the search text group)
 * - No active AI conversation (no userQuery)
 *
 * When home state is active, we show fund cards instead of the DataTable.
 */
export function useHomeState(): boolean {
  const quickSearchTerm = useSearchStore((state) => state.quickSearchTerm);
  const filters = useSearchStore((state) => state.querySpec.filters);
  const userQuery = useSearchStore((state) => state.userQuery);
  const isLoading = useSearchStore((state) => state.isLoading);

  // Check if there's an active quick search (2+ characters)
  const hasQuickSearch = quickSearchTerm.trim().length >= 2;

  // Check if there are any filters (excluding the search text group)
  const hasFilters = filters.children.some((child) => {
    // Skip the search text group - it's managed separately
    if ("id" in child && child.id === SEARCH_TEXT_GROUP_ID) {
      return false;
    }
    return true;
  });

  // Check if there's an active AI conversation
  const hasAISearch = userQuery !== null || isLoading;

  // Show home state only when no search, no filters, and no AI conversation
  return !hasQuickSearch && !hasFilters && !hasAISearch;
}
