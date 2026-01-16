"use client";

import React, { useCallback, useState, useEffect } from "react";
import { Search, Loader2, X, Sparkles, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useSearchQuery, useZeroResultsAISearch, useNLSearch, useIsMobile } from "@/lib/hooks";

const DEBOUNCE_MS = 300;

interface SearchBarProps {
  className?: string;
}

export function SearchBar({ className }: SearchBarProps) {
  const {
    quickSearchTerm,
    setQuickSearchTerm,
    clearQuickSearch,
    userQuery,
  } = useSearchStore();

  const { isPending } = useSearchQuery();
  const { hasZeroResults, canTriggerAISearch, triggerAISearch, isAISearching } =
    useZeroResultsAISearch();
  const { searchFollowUp, isSearching: isFollowUpSearching } = useNLSearch();

  // Check if we're in AI conversation mode
  const hasAIConversation = userQuery !== null;

  // Mobile detection for shorter placeholders
  const isMobile = useIsMobile();

  // Local input state for immediate UI feedback
  const [inputValue, setInputValue] = useState(quickSearchTerm);
  // Track if user pressed Enter to trigger AI search when results are 0
  const [pendingAISearch, setPendingAISearch] = useState(false);

  // Sync local state when store changes (e.g., clearQuickSearch)
  useEffect(() => {
    setInputValue(quickSearchTerm);
  }, [quickSearchTerm]);

  // Debounce the store update (only in traditional mode)
  useEffect(() => {
    // Skip debounce in AI conversation mode
    if (hasAIConversation) return;

    const timer = setTimeout(() => {
      if (inputValue !== quickSearchTerm) {
        setQuickSearchTerm(inputValue);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [inputValue, quickSearchTerm, setQuickSearchTerm, hasAIConversation]);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setInputValue(e.target.value);
    },
    []
  );

  const handleClear = useCallback(() => {
    setInputValue("");
    clearQuickSearch();
  }, [clearQuickSearch]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      if (hasAIConversation) {
        // AI conversation mode: send as follow-up
        if (inputValue.trim().length >= 2) {
          searchFollowUp(inputValue.trim());
          setInputValue(""); // Clear input after sending
        }
      } else {
        // Traditional mode: trigger search on Enter
        if (inputValue !== quickSearchTerm) {
          setQuickSearchTerm(inputValue);
        }
        // Mark pending AI search - will trigger if results are 0
        if (inputValue.trim().length >= 2) {
          setPendingAISearch(true);
        }
      }
    },
    [inputValue, quickSearchTerm, setQuickSearchTerm, hasAIConversation, searchFollowUp]
  );

  // Effect to trigger AI search when pending and zero results confirmed
  useEffect(() => {
    if (pendingAISearch && hasZeroResults && canTriggerAISearch) {
      triggerAISearch(inputValue);
      setPendingAISearch(false);
    } else if (pendingAISearch && !isPending && !hasZeroResults) {
      // Search completed with results - clear pending
      setPendingAISearch(false);
    }
  }, [
    pendingAISearch,
    hasZeroResults,
    canTriggerAISearch,
    isPending,
    inputValue,
    triggerAISearch,
  ]);

  return (
    <form onSubmit={handleSubmit} className={cn("w-full", className)}>
      <div
        className={cn(
          "relative flex items-center gap-2",
          "h-14 px-4",
          "bg-white rounded-2xl",
          "border border-border-light",
          "shadow-search",
          "transition-all duration-300",
          "focus-within:border-primary focus-within:shadow-glow focus-within:ring-4 focus-within:ring-primary/10",
          "group"
        )}
      >
        {/* Icon changes based on mode */}
        {isPending || isFollowUpSearching ? (
          <Loader2 className="h-5 w-5 text-primary flex-shrink-0 animate-spin" />
        ) : hasAIConversation ? (
          <MessageSquare
            className={cn(
              "h-5 w-5 text-primary flex-shrink-0",
              "transition-colors duration-200"
            )}
          />
        ) : (
          <Search
            className={cn(
              "h-5 w-5 text-text-muted flex-shrink-0",
              "transition-colors duration-200",
              "group-focus-within:text-primary"
            )}
          />
        )}

        {/* Input with dynamic placeholder - shorter on mobile */}
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          placeholder={
            hasAIConversation
              ? isMobile
                ? "Refina o pregunta..."
                : "Refina tu búsqueda o haz otra pregunta..."
              : isMobile
                ? "Buscar fondos o preguntar..."
                : "Buscar por nombre, ISIN, gestora o pregunta lo que quieras"
          }
          className={cn(
            "flex-1 h-full bg-transparent",
            "text-base text-text-primary placeholder:text-text-muted",
            "outline-none border-none",
            "font-body"
          )}
        />

        {/* Clear Button (only show when there's text) - 44px touch target on mobile */}
        {inputValue && (
          <button
            type="button"
            onClick={handleClear}
            className={cn(
              "h-11 w-11 md:h-8 md:w-8 flex items-center justify-center rounded-full",
              "text-text-muted hover:text-text-primary hover:bg-background-sidebar",
              "transition-colors duration-150"
            )}
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* AI Search Button (only when zero results and not in AI conversation mode) */}
        {!hasAIConversation && hasZeroResults && inputValue.trim().length >= 2 && (
          <button
            type="button"
            onClick={() => triggerAISearch(inputValue)}
            disabled={isAISearching}
            className={cn(
              "flex items-center gap-1.5 px-3 py-2 md:py-1.5 rounded-lg",
              "text-sm font-medium whitespace-nowrap",
              "bg-primary text-white",
              "hover:bg-primary/90",
              "transition-all duration-200",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              "min-h-[44px] md:min-h-0" // 44px touch target on mobile
            )}
          >
            {isAISearching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {isMobile ? "IA" : "Buscar con IA"}
          </button>
        )}
      </div>
    </form>
  );
}
