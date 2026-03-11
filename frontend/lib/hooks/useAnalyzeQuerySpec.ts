"use client";

import { useMutation } from "@tanstack/react-query";
import { useSearchStore } from "@/lib/store";
import { api } from "@/lib/api";
import type { QuerySpec } from "@/types";
import type { AnalyzeResponse } from "@/types/api";

// Maximum number of conversation turns to send as context
const MAX_CONVERSATION_TURNS = 5;

/**
 * Hook for analyzing an already-applied QuerySpec.
 *
 * This is used when a follow-up has a pre-computed QuerySpec:
 * 1. Frontend applies QuerySpec immediately (instant results)
 * 2. This hook calls /search/nl/analyze in the background
 * 3. AI analyzes the results and provides new suggestions
 *
 * The user sees results immediately while the AI works in parallel.
 */
export function useAnalyzeQuerySpec(lang?: string) {
  const {
    conversationHistory,
    setAIMessage,
    setFollowUps,
    setSearchDescription,
    addConversationTurn,
  } = useSearchStore();

  const mutation = useMutation<
    AnalyzeResponse,
    Error,
    { querySpec: QuerySpec; displayText: string }
  >({
    mutationFn: async ({ querySpec }) => {
      // Build context for the agent (limit to last N turns)
      // Neutralize the last turn's aiResponse to prevent the LLM from
      // repeating stale counts from the previous analysis
      const context =
        conversationHistory.length > 0
          ? {
              conversationHistory: conversationHistory
                .slice(-MAX_CONVERSATION_TURNS)
                .map((turn) => ({
                  ...turn,
                  aiResponse: "[see current results for accurate count]",
                })),
            }
          : undefined;

      // resultCount=0 tells backend to re-execute the query and get the real count
      return api.analyzeQuerySpec(querySpec, 0, context, lang);
    },
    onMutate: () => {
      // NOTE: We do NOT call setLoading(true) here because:
      // - The table data loads independently via useSearchQuery
      // - setLoading(true) would block the table from showing results
      // - We use isAnalyzing from this hook to show the "thinking" state

      // Clear previous AI message while analyzing
      setAIMessage(null);
      setFollowUps([]);
      // Clear search description immediately (will be set when analysis completes)
      setSearchDescription(null);
    },
    onSuccess: (data, { querySpec, displayText }) => {
      // Update AI message, follow-ups, and search description
      setAIMessage(data.aiMessage);
      setFollowUps(data.followUps);
      setSearchDescription(data.searchDescription || null);

      // Add this turn to conversation history
      addConversationTurn({
        userQuery: displayText,
        aiResponse: data.aiMessage,
        explanation: data.explanation,
        appliedFilters: querySpec.filters,
        appliedQuerySpec: querySpec,
      });
    },
    onError: (error) => {
      console.error("Analyze QuerySpec error:", error);
      setAIMessage(`Error: ${error.message}`);
      setFollowUps([]);
    },
  });

  return {
    /** Analyze an already-applied QuerySpec in the background */
    analyzeQuerySpec: (querySpec: QuerySpec, displayText: string) =>
      mutation.mutate({ querySpec, displayText }),
    isAnalyzing: mutation.isPending,
    error: mutation.error,
  };
}
