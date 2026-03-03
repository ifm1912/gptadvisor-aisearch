"use client";

import React, { useCallback, useState, useEffect } from "react";
import { Search, Loader2, X, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useSearchQuery, useZeroResultsAISearch, useIsMobile } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";

const DEBOUNCE_MS = 300;

interface SearchBarProps {
  className?: string;
}

export function SearchBar({ className }: SearchBarProps) {
  const { t } = useTranslation();
  const {
    quickSearchTerm,
    setQuickSearchTerm,
    clearQuickSearch,
  } = useSearchStore();

  const { isPending } = useSearchQuery();
  const { hasZeroResults, canTriggerAISearch, triggerAISearch, isAISearching } =
    useZeroResultsAISearch();

  const isMobile = useIsMobile();

  // Local input state for immediate UI feedback
  const [inputValue, setInputValue] = useState(quickSearchTerm);
  // Track if user pressed Enter to trigger AI search when results are 0
  const [pendingAISearch, setPendingAISearch] = useState(false);

  // Sync local state when store changes (e.g., clearQuickSearch)
  useEffect(() => {
    setInputValue(quickSearchTerm);
  }, [quickSearchTerm]);

  // Debounce the store update
  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputValue !== quickSearchTerm) {
        setQuickSearchTerm(inputValue);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [inputValue, quickSearchTerm, setQuickSearchTerm]);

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
      // Trigger search on Enter
      if (inputValue !== quickSearchTerm) {
        setQuickSearchTerm(inputValue);
      }
      // Mark pending AI search - will trigger if results are 0
      if (inputValue.trim().length >= 2) {
        setPendingAISearch(true);
      }
    },
    [inputValue, quickSearchTerm, setQuickSearchTerm]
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
          "bg-background-content rounded-2xl",
          "border border-border-light",
          "shadow-search",
          "transition-all duration-300",
          "focus-within:border-primary focus-within:shadow-glow focus-within:ring-4 focus-within:ring-primary/10",
          "group"
        )}
      >
        {/* Search icon or loading */}
        {isPending ? (
          <Loader2 className="h-5 w-5 text-primary flex-shrink-0 animate-spin" />
        ) : (
          <Search
            className={cn(
              "h-5 w-5 text-text-muted flex-shrink-0",
              "transition-colors duration-200",
              "group-focus-within:text-primary"
            )}
          />
        )}

        {/* Input */}
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          placeholder={
            isMobile
              ? t("search.placeholderShort")
              : t("search.placeholder")
          }
          className={cn(
            "flex-1 h-full bg-transparent",
            "text-base text-text-primary placeholder:text-text-muted",
            "outline-none border-none",
            "font-body"
          )}
        />

        {/* Clear Button */}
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

        {/* AI Search Button (only when zero results) */}
        {hasZeroResults && inputValue.trim().length >= 2 && (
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
              "min-h-[44px] md:min-h-0"
            )}
          >
            {isAISearching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {isMobile ? t("search.withAIShort") : t("search.withAI")}
          </button>
        )}
      </div>
    </form>
  );
}
