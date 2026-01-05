"use client";

import React from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNLSearch } from "@/lib/hooks";
import { aiSuggestions } from "@/data/mockFunds";

interface AISuggestionsProps {
  className?: string;
}

export function AISuggestions({ className }: AISuggestionsProps) {
  const { searchNL, isSearching } = useNLSearch();

  const handleSuggestionClick = (suggestion: string) => {
    searchNL(suggestion);
  };

  return (
    <div className={cn("w-full", className)}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        {isSearching ? (
          <Loader2 className="h-4 w-4 text-primary animate-spin" />
        ) : (
          <Sparkles className="h-4 w-4 text-primary animate-pulse-soft" />
        )}
        <span className="text-sm font-medium text-text-secondary">
          {isSearching ? "Procesando consulta..." : "Inversores como tu también preguntan:"}
        </span>
      </div>

      {/* Suggestions Chips */}
      <div className="flex flex-wrap gap-2">
        {aiSuggestions.map((suggestion, index) => (
          <button
            key={suggestion}
            onClick={() => handleSuggestionClick(suggestion)}
            disabled={isSearching}
            className={cn(
              "px-3 py-1.5 rounded-lg",
              "text-sm text-text-secondary",
              "bg-background-sidebar border border-border-light",
              "transition-all duration-200",
              "hover:border-primary hover:bg-primary-light hover:text-primary",
              "hover:shadow-soft",
              "active:scale-95",
              "animate-fade-in",
              "disabled:opacity-50 disabled:cursor-not-allowed"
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
