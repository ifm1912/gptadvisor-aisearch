"use client";

import { useMutation } from "@tanstack/react-query";
import { useSearchStore } from "@/lib/store";
import { api } from "@/lib/api";
import type { SearchNLResponse } from "@/types/api";

// Maximum number of conversation turns to send as context
const MAX_CONVERSATION_TURNS = 5;

/**
 * Hook for executing natural language searches using the AI agent.
 *
 * Supports two modes:
 * 1. New search (searchNL): Clears conversation history, starts fresh
 * 2. Follow-up (searchFollowUp): Sends conversation context for refinement
 *
 * When a NL search is executed:
 * 1. Calls POST /search/nl with the query (and optional context)
 * 2. Receives QuerySpec, aiMessage, and followUps from the agent
 * 3. Updates the store with the new QuerySpec (triggers data reload)
 * 4. Updates aiMessage and followUps for display
 * 5. Adds the turn to conversation history
 */
export function useNLSearch(lang?: string) {
  const {
    querySpec,
    conversationHistory,
    setQuerySpec,
    setAIMessage,
    setFollowUps,
    setLoading,
    addConversationTurn,
    clearConversation,
    setUserQuery,
    setSearchDescription,
  } = useSearchStore();

  const mutation = useMutation<
    SearchNLResponse,
    Error,
    { query: string; isFollowUp?: boolean }
  >({
    mutationFn: async ({ query, isFollowUp }) => {
      // Build context for follow-ups (limit to last N turns)
      const context =
        isFollowUp && conversationHistory.length > 0
          ? {
              conversationHistory: conversationHistory.slice(
                -MAX_CONVERSATION_TURNS
              ),
            }
          : undefined;

      return api.searchNL(query, context, lang);
    },
    onMutate: ({ query, isFollowUp }) => {
      setLoading(true);
      // Clear previous AI message while loading
      setAIMessage(null);
      setFollowUps([]);
      // Save user query for display
      setUserQuery(query);

      // New search = clear conversation history
      if (!isFollowUp) {
        clearConversation();
      }
    },
    onSuccess: (data, { query }) => {
      // Update store with the QuerySpec from the AI agent
      setQuerySpec(data.querySpec);
      // Update AI message, follow-ups, and search description
      setAIMessage(data.aiMessage);
      setFollowUps(data.followUps);
      setSearchDescription(data.searchDescription || null);
      setLoading(false);

      // Add this turn to conversation history
      addConversationTurn({
        userQuery: query,
        aiResponse: data.aiMessage,
        explanation: data.explanation,
        appliedFilters: data.querySpec.filters,
        appliedQuerySpec: data.querySpec,
      });
    },
    onError: (error) => {
      console.error("NL Search error:", error);
      setAIMessage(`Error: ${error.message}`);
      setFollowUps([]);
      setLoading(false);
    },
  });

  return {
    /** Execute a new natural language search (clears conversation history) */
    searchNL: (query: string) => mutation.mutate({ query, isFollowUp: false }),
    /** Execute a follow-up search (sends conversation context) */
    searchFollowUp: (query: string) =>
      mutation.mutate({ query, isFollowUp: true }),
    isSearching: mutation.isPending,
    error: mutation.error,
  };
}
