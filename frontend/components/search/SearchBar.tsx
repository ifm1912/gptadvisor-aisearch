"use client";

import React, { useCallback, useState, useEffect } from "react";
import { Search, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useSearchQuery } from "@/lib/hooks";

const DEBOUNCE_MS = 300;

interface SearchBarProps {
  className?: string;
}

export function SearchBar({ className }: SearchBarProps) {
  const {
    quickSearchTerm,
    setQuickSearchTerm,
    clearQuickSearch,
  } = useSearchStore();

  const { isPending } = useSearchQuery();

  // Local input state for immediate UI feedback
  const [inputValue, setInputValue] = useState(quickSearchTerm);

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
      // Immediately trigger search on Enter
      if (inputValue !== quickSearchTerm) {
        setQuickSearchTerm(inputValue);
      }
    },
    [inputValue, quickSearchTerm, setQuickSearchTerm]
  );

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
        {/* Search Icon or Loading */}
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
          placeholder="Buscar por nombre, ISIN o gestora..."
          className={cn(
            "flex-1 h-full bg-transparent",
            "text-base text-text-primary placeholder:text-text-muted",
            "outline-none border-none",
            "font-body"
          )}
        />

        {/* Clear Button (only show when there's text) */}
        {inputValue && (
          <button
            type="button"
            onClick={handleClear}
            className={cn(
              "h-8 w-8 flex items-center justify-center rounded-full",
              "text-text-muted hover:text-text-primary hover:bg-background-sidebar",
              "transition-colors duration-150"
            )}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </form>
  );
}
