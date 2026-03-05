"use client";

import { useCallback, useRef } from "react";
import { useSearchStore } from "@/lib/store";
import { api } from "@/lib/api";
import type { QuerySpec } from "@/types";
import type { FollowUpSuggestion } from "@/types/api";

// Maximum number of conversation turns to send as context
const MAX_CONVERSATION_TURNS = 5;

/**
 * Hook for executing natural language searches using SSE streaming.
 *
 * Key difference from useNLSearch:
 * - Sends QuerySpec to the store as soon as the agent executes execute_query (~5-6s)
 * - Table shows data while AI continues generating message and follow-ups (~4-5s more)
 * - Uses isAIThinking (store) instead of isLoading for the AI thinking state
 *
 * Supports two modes:
 * 1. New search (searchNL): Clears conversation history, starts fresh
 * 2. Follow-up (searchFollowUp): Sends conversation context for refinement
 */
export function useNLSearchStream(lang?: string) {
  const abortControllerRef = useRef<AbortController | null>(null);
  const isStreamingRef = useRef(false);

  const abort = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const executeStream = useCallback(
    async (query: string, isFollowUp: boolean) => {
      // Abort previous stream
      abort();

      const store = useSearchStore.getState();
      const {
        conversationHistory,
        setLoading,
        setAIThinking,
        setQuerySpec,
        setAIMessage,
        setFollowUps,
        setUserQuery,
        setSearchDescription,
        addConversationTurn,
        clearConversation,
      } = store;

      // Start loading states
      setLoading(true);
      setAIThinking(true);
      setAIMessage(null);
      setFollowUps([]);
      setUserQuery(query);
      setSearchDescription(null);

      if (!isFollowUp) {
        clearConversation();
      }

      const abortController = new AbortController();
      abortControllerRef.current = abortController;
      isStreamingRef.current = true;

      // Build context for follow-ups
      const context =
        isFollowUp && conversationHistory.length > 0
          ? {
              conversationHistory: conversationHistory.slice(
                -MAX_CONVERSATION_TURNS
              ),
            }
          : undefined;

      // Accumulate data for conversation turn
      let receivedQuerySpec: QuerySpec | null = null;
      let receivedAIMessage: string | null = null;
      let receivedExplanation = "";
      let receivedSearchDescription = "";
      let receivedFollowUps: FollowUpSuggestion[] = [];

      try {
        for await (const event of api.searchNLStream(
          query,
          context,
          abortController.signal,
          lang
        )) {
          switch (event.event) {
            case "query_spec": {
              const data = event.data as {
                query_spec: QuerySpec;
                total_count: number | null;
              };
              receivedQuerySpec = data.query_spec;
              // Apply QuerySpec immediately — table unlocks
              setQuerySpec(data.query_spec);
              setLoading(false);
              break;
            }
            case "ai_message": {
              receivedAIMessage = event.data as string;
              setAIMessage(receivedAIMessage);
              // NOTE: Do NOT setAIThinking(false) here — wait until "done"
              // so that conversationHistory turn exists when isSearching→false
              break;
            }
            case "explanation": {
              receivedExplanation = event.data as string;
              break;
            }
            case "search_description": {
              receivedSearchDescription = event.data as string;
              setSearchDescription(receivedSearchDescription || null);
              break;
            }
            case "follow_ups": {
              receivedFollowUps = event.data as FollowUpSuggestion[];
              setFollowUps(receivedFollowUps);
              break;
            }
            case "done": {
              // Add conversation turn with all accumulated data
              if (receivedQuerySpec && receivedAIMessage) {
                addConversationTurn({
                  userQuery: query,
                  aiResponse: receivedAIMessage,
                  explanation: receivedExplanation,
                  appliedFilters: receivedQuerySpec.filters,
                  appliedQuerySpec: receivedQuerySpec,
                });
              }
              // Clear thinking AFTER turn is added so lastTurn exists when isSearching→false
              setAIThinking(false);
              break;
            }
            case "error": {
              const errorMsg = event.data as string;
              setAIMessage(`Error: ${errorMsg}`);
              setFollowUps([]);
              setLoading(false);
              setAIThinking(false);
              break;
            }
          }
        }
      } catch (err) {
        // Ignore abort errors
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        console.error("NL Search stream error:", err);
        const currentStore = useSearchStore.getState();
        // Only update if this is still the active stream
        if (abortControllerRef.current === abortController) {
          if (!receivedQuerySpec) {
            // No QuerySpec received yet — show error
            currentStore.setAIMessage(
              `Error: ${err instanceof Error ? err.message : "Error de conexión"}`
            );
          }
          currentStore.setLoading(false);
          currentStore.setAIThinking(false);
        }
      } finally {
        if (abortControllerRef.current === abortController) {
          isStreamingRef.current = false;
          abortControllerRef.current = null;
          // Ensure loading states are cleared
          const finalStore = useSearchStore.getState();
          if (finalStore.isLoading) finalStore.setLoading(false);
          if (finalStore.isAIThinking) finalStore.setAIThinking(false);
        }
      }
    },
    [abort, lang]
  );

  const searchNL = useCallback(
    (query: string) => executeStream(query, false),
    [executeStream]
  );

  const searchFollowUp = useCallback(
    (query: string) => executeStream(query, true),
    [executeStream]
  );

  return {
    /** Execute a new natural language search (clears conversation history) */
    searchNL,
    /** Execute a follow-up search (sends conversation context) */
    searchFollowUp,
    /** Abort the current stream */
    abort,
  };
}
