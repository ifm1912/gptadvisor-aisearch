"use client";

import React, { useState, useEffect } from "react";
import { Sparkles, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useNLSearchStream, useIsMobile } from "@/lib/hooks";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { useBrand } from "@/lib/brand";
import { aiSuggestionKeys } from "@/data/mockFunds";

interface AISuggestionsProps {
  className?: string;
}

const LOADING_MESSAGE_KEYS: TranslationKey[] = [
  "ai.loading.1",
  "ai.loading.2",
  "ai.loading.3",
  "ai.loading.4",
];

// Number of visible suggestions on mobile when collapsed
const MOBILE_VISIBLE_COUNT = 3;

export function AISuggestions({ className }: AISuggestionsProps) {
  const { t } = useTranslation();
  const { config } = useBrand();
  const { searchNL } = useNLSearchStream(config.metadata.locale);
  const isLoading = useSearchStore((state) => state.isLoading);
  const isAIThinking = useSearchStore((state) => state.isAIThinking);
  const isSearching = isLoading || isAIThinking;
  const [activeSuggestion, setActiveSuggestion] = useState<string | null>(null);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const isMobile = useIsMobile();

  // Determine visible suggestions
  const visibleSuggestions = isMobile && !showAll
    ? aiSuggestionKeys.slice(0, MOBILE_VISIBLE_COUNT)
    : aiSuggestionKeys;
  const hiddenCount = aiSuggestionKeys.length - MOBILE_VISIBLE_COUNT;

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
      setLoadingMessageIndex((prev) => (prev + 1) % LOADING_MESSAGE_KEYS.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [isSearching]);

  const handleSuggestionClick = (suggestion: string) => {
    setActiveSuggestion(suggestion);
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
          {isSearching ? t(LOADING_MESSAGE_KEYS[loadingMessageIndex]) : t("search.suggestions")}
        </span>
      </div>

      {/* Suggestions Chips */}
      <div className="flex flex-wrap gap-2">
        {visibleSuggestions.map((key, index) => {
          const label = t(key);
          const isActive = activeSuggestion === label && isSearching;
          const isOtherActive = activeSuggestion !== null && activeSuggestion !== label && isSearching;

          return (
            <button
              key={key}
              onClick={() => handleSuggestionClick(label)}
              disabled={isSearching}
              className={cn(
                // Compact on mobile
                isMobile ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-sm",
                "rounded-xl",
                "backdrop-blur-sm",
                "shadow-sm",
                "transition-all duration-200",
                "opacity-0 animate-chip-in",
                "group",
                "min-h-[44px] md:min-h-0", // 44px touch target on mobile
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
                {label}
              </span>
            </button>
          );
        })}

        {/* Show more/less button on mobile */}
        {isMobile && hiddenCount > 0 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className={cn(
              "px-2.5 py-1.5 text-xs rounded-xl",
              "text-primary bg-primary-light/50",
              "border border-primary/20",
              "hover:bg-primary-light hover:border-primary/40",
              "transition-all duration-200",
              "flex items-center gap-1",
              "min-h-[44px]",
              "opacity-0 animate-chip-in"
            )}
            style={{
              animationDelay: `${200 + MOBILE_VISIBLE_COUNT * 60}ms`,
              animationFillMode: "forwards"
            }}
          >
            {showAll ? (
              <>
                {t("home.less")}
                <ChevronUp className="h-3 w-3" />
              </>
            ) : (
              <>
                {t("home.more").replace("{n}", String(hiddenCount))}
                <ChevronDown className="h-3 w-3" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
