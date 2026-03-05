"use client";

import React, { useState, useEffect } from "react";
import {
  Loader2,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Cpu,
  Clock,
  TrendingUp,
  Landmark,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useNLSearchStream, useIsMobile } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";
import { useBrand } from "@/lib/brand";
import { aiSuggestionKeys } from "@/data/mockFunds";

const SUGGESTION_ICONS: LucideIcon[] = [
  CircleDollarSign,
  Cpu,
  Clock,
  TrendingUp,
  Landmark,
];

interface AISuggestionsProps {
  className?: string;
}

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
    }
  }, [isSearching]);

  const handleSuggestionClick = (suggestion: string) => {
    setActiveSuggestion(suggestion);
    searchNL(suggestion);
  };

  return (
    <div className={cn("w-full", className)}>
      {/* Suggestions Chips */}
      <div className="flex flex-wrap gap-2">
        {visibleSuggestions.map((key, index) => {
          const label = t(key);
          const isActive = activeSuggestion === label && isSearching;
          const isOtherActive = activeSuggestion !== null && activeSuggestion !== label && isSearching;
          const origIndex = aiSuggestionKeys.indexOf(key);
          const Icon = SUGGESTION_ICONS[origIndex] ?? null;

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
                "opacity-0 animate-curtain-reveal",
                "group",
                "min-h-[44px] md:min-h-0", // 44px touch target on mobile
                // Estado activo (sugerencia clicada durante la carga)
                isActive ? [
                  "bg-primary/10 border border-primary/50 text-primary",
                  "shadow-glow",
                ] : [
                  "text-text-secondary",
                  "bg-background-content/80",
                  "border border-border-light",
                  "hover:border-primary/40 hover:bg-background-content hover:text-primary",
                  "hover:shadow-soft hover:-translate-y-0.5",
                  "active:scale-[0.97] active:translate-y-0",
                ],
                // Estado deshabilitado (otras sugerencias durante la carga)
                isOtherActive && "opacity-40 cursor-not-allowed hover:translate-y-0 hover:border-border-light hover:bg-background-content/80 hover:text-text-secondary"
              )}
              style={{
                animationDelay: `${200 + index * 80}ms`,
                animationFillMode: "forwards"
              }}
            >
              <span className="flex items-center gap-2">
                {isActive ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : Icon ? (
                  <Icon className="h-3.5 w-3.5 opacity-50" />
                ) : null}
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
              "opacity-0 animate-curtain-reveal"
            )}
            style={{
              animationDelay: `${200 + MOBILE_VISIBLE_COUNT * 80}ms`,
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
