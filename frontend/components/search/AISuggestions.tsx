"use client";

import React, { useState, useEffect } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNLSearch } from "@/lib/hooks";
import { useSearchStore } from "@/lib/store";
import { aiSuggestions } from "@/data/mockFunds";

interface AISuggestionsProps {
  className?: string;
}

const LOADING_MESSAGES = [
  "Analizando tu consulta...",
  "Buscando fondos relevantes...",
  "Procesando filtros...",
  "Preparando resultados...",
];

export function AISuggestions({ className }: AISuggestionsProps) {
  const { searchNL, isSearching } = useNLSearch();
  const { setQuickSearchTerm } = useSearchStore();
  const [activeSuggestion, setActiveSuggestion] = useState<string | null>(null);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);

  // Limpiar la sugerencia activa cuando termina la búsqueda
  useEffect(() => {
    if (!isSearching) {
      setActiveSuggestion(null);
      setLoadingMessageIndex(0);
    }
  }, [isSearching]);

  // Rotar mensajes de carga
  useEffect(() => {
    if (!isSearching) return;

    const interval = setInterval(() => {
      setLoadingMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [isSearching]);

  const handleSuggestionClick = (suggestion: string) => {
    setActiveSuggestion(suggestion);
    setQuickSearchTerm(suggestion);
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
          {isSearching ? LOADING_MESSAGES[loadingMessageIndex] : "Inversores como tú también preguntan:"}
        </span>
      </div>

      {/* Suggestions Chips */}
      <div className="flex flex-wrap gap-2">
        {aiSuggestions.map((suggestion, index) => {
          const isActive = activeSuggestion === suggestion && isSearching;
          const isOtherActive = activeSuggestion !== null && activeSuggestion !== suggestion && isSearching;

          return (
            <button
              key={suggestion}
              onClick={() => handleSuggestionClick(suggestion)}
              disabled={isSearching}
              className={cn(
                "px-3.5 py-2 rounded-xl",
                "text-sm",
                "backdrop-blur-sm",
                "shadow-sm",
                "transition-all duration-200",
                "opacity-0 animate-chip-in",
                "group",
                // Estado activo (sugerencia clicada durante la carga)
                isActive ? [
                  "bg-primary/10 border border-primary/50 text-primary",
                  "shadow-glow",
                ] : [
                  "text-text-secondary",
                  "bg-white/80",
                  "border border-border-light",
                  "hover:border-primary/40 hover:bg-white hover:text-primary",
                  "hover:shadow-soft hover:-translate-y-0.5",
                  "active:scale-[0.97] active:translate-y-0",
                ],
                // Estado deshabilitado (otras sugerencias durante la carga)
                isOtherActive && "opacity-40 cursor-not-allowed hover:translate-y-0 hover:border-border-light hover:bg-white/80 hover:text-text-secondary"
              )}
              style={{
                animationDelay: `${200 + index * 60}ms`,
                animationFillMode: "forwards"
              }}
            >
              <span className="flex items-center gap-2">
                {isActive && (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
                {suggestion}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
