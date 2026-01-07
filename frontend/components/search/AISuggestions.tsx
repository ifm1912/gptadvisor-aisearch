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
      <div
        className={cn(
          "flex items-center gap-2 mb-3",
          "opacity-0 animate-fade-in-up"
        )}
        style={{ animationDelay: "100ms", animationFillMode: "forwards" }}
      >
        {isSearching ? (
          <Loader2 className="h-4 w-4 text-primary animate-spin" />
        ) : (
          <Sparkles className="h-4 w-4 text-primary animate-pulse-soft" />
        )}
        <span className="text-sm font-medium text-text-secondary">
          {isSearching ? "Procesando consulta..." : "Inversores como tu tambien preguntan:"}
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
              "px-3.5 py-2 rounded-xl",
              "text-sm text-text-secondary",
              "bg-white/80 backdrop-blur-sm",
              "border border-border-light",
              "shadow-sm",
              "transition-all duration-250",
              "hover:border-primary/40 hover:bg-white hover:text-primary",
              "hover:shadow-soft hover:-translate-y-0.5",
              "active:scale-[0.97] active:translate-y-0",
              "opacity-0 animate-chip-in",
              "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            )}
            style={{
              animationDelay: `${200 + index * 60}ms`,
              animationFillMode: "forwards"
            }}
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
