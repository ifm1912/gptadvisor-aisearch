"use client";

import { useMutation } from "@tanstack/react-query";
import { useSearchStore } from "@/lib/store";
import { api } from "@/lib/api";
import type { SearchNLResponse } from "@/types/api";

/**
 * Hook for executing natural language searches using the AI agent.
 *
 * When a NL search is executed:
 * 1. Calls POST /search/nl with the query
 * 2. Receives QuerySpec, aiMessage, and followUps from the agent
 * 3. Updates the store with the new QuerySpec (triggers data reload)
 * 4. Updates aiMessage and followUps for display
 */
export function useNLSearch() {
  const { setQuerySpec, setAIMessage, setFollowUps, setLoading } = useSearchStore();

  const mutation = useMutation<SearchNLResponse, Error, string>({
    mutationFn: (query: string) => api.searchNL(query),
    onMutate: () => {
      setLoading(true);
      // Clear previous AI message while loading
      setAIMessage(null);
      setFollowUps([]);
    },
    onSuccess: (data) => {
      // Update store with the QuerySpec from the AI agent
      setQuerySpec(data.querySpec);
      // Update AI message and follow-ups
      setAIMessage(data.aiMessage);
      setFollowUps(data.followUps);
      setLoading(false);
    },
    onError: (error) => {
      console.error("NL Search error:", error);
      setAIMessage(`Error: ${error.message}`);
      setFollowUps([]);
      setLoading(false);
    },
  });

  return {
    searchNL: mutation.mutate,
    isSearching: mutation.isPending,
    error: mutation.error,
  };
}
