"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { aiSuggestions } from "@/data/mockFunds";

interface AISuggestionsProps {
  className?: string;
}

export function AISuggestions({ className }: AISuggestionsProps) {
  const { setSearchQuery, executeSearch } = useSearchStore();

  const handleSuggestionClick = (suggestion: string) => {
    setSearchQuery(suggestion);
    executeSearch(suggestion);
  };

  return (
    <div className={cn("w-full", className)}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="h-4 w-4 text-primary animate-pulse-soft" />
        <span className="text-sm font-medium text-text-secondary">
          Sugerencias IA
        </span>
      </div>

      {/* Suggestions Chips */}
      <div className="flex flex-wrap gap-2">
        {aiSuggestions.map((suggestion, index) => (
          <button
            key={suggestion}
            onClick={() => handleSuggestionClick(suggestion)}
            className={cn(
              "px-3 py-1.5 rounded-lg",
              "text-sm text-text-secondary",
              "bg-background-sidebar border border-border-light",
              "transition-all duration-200",
              "hover:border-primary hover:bg-primary-light hover:text-primary",
              "hover:shadow-soft",
              "active:scale-95",
              "animate-fade-in"
            )}
            style={{
              animationDelay: `${index * 50}ms`,
            }}
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
