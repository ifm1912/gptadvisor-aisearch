"use client";

import React, { useState, useCallback } from "react";
import { Search, SlidersHorizontal, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useSearchStore } from "@/lib/store";

interface SearchBarProps {
  className?: string;
}

export function SearchBar({ className }: SearchBarProps) {
  const {
    searchQuery,
    setSearchQuery,
    executeSearch,
    isLoading,
    setAdvancedFiltersOpen,
  } = useSearchStore();

  const [localQuery, setLocalQuery] = useState(searchQuery);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setSearchQuery(localQuery);
      executeSearch(localQuery);
    },
    [localQuery, setSearchQuery, executeSearch]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleSubmit(e);
      }
    },
    [handleSubmit]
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
        {/* Search Icon */}
        <Search
          className={cn(
            "h-5 w-5 text-text-muted flex-shrink-0",
            "transition-colors duration-200",
            "group-focus-within:text-primary"
          )}
        />

        {/* Input */}
        <input
          type="text"
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Pregunta sobre fondos de inversión..."
          className={cn(
            "flex-1 h-full bg-transparent",
            "text-base text-text-primary placeholder:text-text-muted",
            "outline-none border-none",
            "font-body"
          )}
        />

        {/* Filters Button */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAdvancedFiltersOpen(true)}
          className={cn(
            "h-9 px-3 gap-2",
            "border-border-medium",
            "hover:border-primary hover:bg-primary-light hover:text-primary"
          )}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">Filtros</span>
        </Button>

        {/* Search Button */}
        <Button
          type="submit"
          size="sm"
          disabled={isLoading}
          className="h-9 px-4 gap-2"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">Buscar</span>
        </Button>
      </div>
    </form>
  );
}
