"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Loader2,
  X,
  RotateCcw,
  Telescope,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Send,
  ShoppingCart,
  Copy,
  Check,
} from "lucide-react";
import { cn, formatReturnES, formatTERES } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DEMO_ETF_INSTRUMENTS, DEMO_AI_RESPONSE } from "@/data/mock/ai-etf-demo";
import type { Instrument } from "@/types/api";

// =============================================================================
// Types
// =============================================================================

type DemoPhase = "IDLE" | "SEARCHING" | "RESULTS" | "DEEP_DIVE";

// =============================================================================
// Thinking messages (from existing AISearchPanel)
// =============================================================================

const THINKING_MESSAGES = [
  "Finding the best products for you...",
  "Analyzing investment options...",
  "Finding instruments that match your search...",
  "Preparing personalized recommendations...",
];

// =============================================================================
// AI Orb (replicating the real one from AISearchPanel)
// =============================================================================

function AIOrb({ isActive }: { isActive: boolean }) {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % THINKING_MESSAGES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [isActive]);

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "relative flex-shrink-0 flex items-center justify-center rounded-full transition-all duration-500 ease-out",
          isActive ? "h-11 w-11" : "h-8 w-8"
        )}
      >
        <div
          className={cn(
            "absolute inset-0 rounded-full ai-orb transition-opacity duration-500",
            isActive ? "opacity-100 animate-orb-spin" : "opacity-0"
          )}
        />
        <div
          className={cn(
            "absolute rounded-full transition-all duration-500",
            isActive ? "inset-[3px] ai-orb-inner" : "inset-0 bg-primary/10"
          )}
        />
        <div className={cn("relative z-10 flex items-center justify-center", isActive && "animate-orb-pulse")}>
          <span
            className={cn(
              "font-bold text-primary leading-none tracking-tight transition-all duration-500",
              isActive ? "text-xs" : "text-[10px]"
            )}
          >
            AI
          </span>
        </div>
      </div>

      <div
        className={cn(
          "flex flex-col gap-1.5 flex-1 transition-all duration-400",
          isActive
            ? "opacity-100 translate-x-0"
            : "opacity-0 -translate-x-2 pointer-events-none absolute"
        )}
      >
        <span className="text-sm text-text-secondary animate-fade-in" key={messageIndex}>
          {THINKING_MESSAGES[messageIndex]}
        </span>
      </div>
    </div>
  );
}

// =============================================================================
// Skeleton Rows (during searching phase)
// =============================================================================

function SkeletonRows() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 p-4 rounded-xl border border-border-light"
          style={{ animationDelay: `${i * 100}ms` }}
        >
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

// =============================================================================
// Fund List Card (simplified from FundListCard)
// =============================================================================

function DemoFundCard({
  instrument,
  onClick,
  animationDelay = 0,
}: {
  instrument: Instrument;
  onClick: () => void;
  animationDelay?: number;
}) {
  const { t } = useTranslation();
  const ytd = instrument.ytd_rate_of_return;
  const ter = instrument.total_expense_ratio;
  const [isinCopied, setIsinCopied] = useState(false);

  const handleCopyIsin = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (instrument.isin) {
      navigator.clipboard.writeText(instrument.isin);
      setIsinCopied(true);
      setTimeout(() => setIsinCopied(false), 1500);
    }
  };

  return (
    <div
      className={cn(
        "bg-background-content rounded-xl border border-border-light p-4",
        "shadow-soft hover:shadow-card",
        "transition-all duration-200",
        "cursor-pointer active:scale-[0.99]",
        "opacity-0 animate-drop-in"
      )}
      style={{ animationDelay: `${animationDelay}ms`, animationFillMode: "forwards" }}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <InstrumentLogo name={instrument.name} managementCompany={instrument.management_company_name} size="md" />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-text-primary line-clamp-2 leading-tight">
                {instrument.name}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                {instrument.isin && (
                  <button
                    onClick={handleCopyIsin}
                    className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary transition-colors"
                  >
                    <span className="font-mono">{instrument.isin}</span>
                    {isinCopied ? <Check className="h-3 w-3 text-positive" /> : <Copy className="h-3 w-3" />}
                  </button>
                )}
                {instrument.product_type && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                    {instrument.product_type}
                  </Badge>
                )}
              </div>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onClick();
              }}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg",
                "text-xs font-medium text-primary",
                "bg-primary/5 hover:bg-primary/10",
                "transition-colors flex-shrink-0"
              )}
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              {t("compare.buy")}
            </button>
          </div>

          <div className="flex items-center gap-4 mt-3">
            <div className="text-xs">
              <span className="text-text-muted">{t("table.ytd")}: </span>
              <span className={cn("font-semibold", ytd && ytd > 0 ? "text-positive" : "text-negative")}>
                {formatReturnES(ytd)}
              </span>
            </div>
            <div className="text-xs">
              <span className="text-text-muted">{t("table.1y")}: </span>
              <span className={cn("font-semibold", instrument.rate_1y && instrument.rate_1y > 0 ? "text-positive" : "text-negative")}>
                {formatReturnES(instrument.rate_1y)}
              </span>
            </div>
            <div className="text-xs">
              <span className="text-text-muted">{t("table.ter")}: </span>
              <span className="font-semibold text-text-primary">{formatTERES(ter)}</span>
            </div>
            {instrument.management_company_name && (
              <div className="text-xs text-text-muted hidden sm:block">
                {instrument.management_company_name}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Sentence Reveal Animation
// =============================================================================

function SentenceReveal({ text, onComplete }: { text: string; onComplete?: () => void }) {
  const [visibleCount, setVisibleCount] = useState(0);
  const sentences = useMemo(() => text.split(/(?<=[.!?])\s+|\n+/).filter((s) => s.trim().length > 0), [text]);

  useEffect(() => {
    if (visibleCount >= sentences.length) {
      onComplete?.();
      return;
    }
    const timer = setTimeout(() => setVisibleCount((c) => c + 1), visibleCount === 0 ? 50 : 120);
    return () => clearTimeout(timer);
  }, [visibleCount, sentences.length, onComplete]);

  return (
    <span>
      {sentences.map((sentence, i) => {
        if (i >= visibleCount) return null;
        // Parse bold markdown
        const parts = sentence.split(/(\*\*[^*]+\*\*)/g);
        return (
          <span
            key={`s-${i}`}
            className="inline opacity-0 animate-sentence-reveal"
            style={{ animationDelay: `${i * 120}ms`, animationFillMode: "forwards" }}
          >
            {parts.map((part, j) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return (
                  <strong key={j} className="font-semibold text-text-primary">
                    {part.slice(2, -2)}
                  </strong>
                );
              }
              return <span key={j}>{part}</span>;
            })}
            {i < sentences.length - 1 ? " " : ""}
          </span>
        );
      })}
    </span>
  );
}

// =============================================================================
// Main DemoSearchPage
// =============================================================================

export function DemoSearchPage() {
  const { t } = useTranslation();
  const router = useRouter();

  // ── State machine ──
  const [phase, setPhase] = useState<DemoPhase>("IDLE");
  const [inputValue, setInputValue] = useState("");
  const [showFollowUps, setShowFollowUps] = useState(false);
  const [deepDiveExpanded, setDeepDiveExpanded] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout>>();

  const aiData = DEMO_AI_RESPONSE;
  const instruments = DEMO_ETF_INSTRUMENTS;

  // ── Trigger AI Search ──
  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = inputValue.trim();
      if (!trimmed || phase === "SEARCHING") return;

      setPhase("SEARCHING");
      setShowFollowUps(false);
      setDeepDiveExpanded(false);

      // Simulate AI search delay
      searchTimerRef.current = setTimeout(() => {
        setPhase("RESULTS");
      }, 3500);
    },
    [inputValue, phase]
  );

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  const handleTypewriterComplete = useCallback(() => {
    setTimeout(() => setShowFollowUps(true), 150);
  }, []);

  const handleToggleDeepDive = useCallback(() => {
    setDeepDiveExpanded((prev) => !prev);
    if (!deepDiveExpanded) {
      setPhase("DEEP_DIVE");
    }
  }, [deepDiveExpanded]);

  const handleNewSearch = useCallback(() => {
    setPhase("IDLE");
    setInputValue("");
    setShowFollowUps(false);
    setDeepDiveExpanded(false);
  }, []);

  const handleFundClick = useCallback(
    (fundId: number) => {
      router.push(`/demo/product/${fundId}`);
    },
    [router]
  );

  const isSearching = phase === "SEARCHING";
  const hasResults = phase === "RESULTS" || phase === "DEEP_DIVE";

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm">
        <Link href="/demo" className="text-[#1a3bdf] font-medium hover:underline">
          {t("buscador.breadcrumbProductos")}
        </Link>
        <span className="text-gray-400">·</span>
        <span className="text-gray-600">{t("buscador.breadcrumbBuscador")}</span>
      </nav>

      {/* Title */}
      <h2 className="text-2xl font-bold text-gray-900">{t("buscador.title")}</h2>

      {/* Search row */}
      <div className="flex items-center gap-4">
        {hasResults || isSearching ? (
          /* Static locked search bar */
          <div className="flex-1 max-w-[600px]">
            <div
              className={cn(
                "flex items-center gap-3",
                "h-12 px-4",
                "bg-gray-100 rounded-xl",
                "border border-gray-200",
                "transition-all duration-300"
              )}
            >
              <Search className="h-4 w-4 text-gray-500 flex-shrink-0" />
              <p className="flex-1 min-w-0 text-sm truncate">
                <span className="font-medium text-gray-900">{aiData.reformulatedQuery}</span>
              </p>
              <button
                onClick={handleNewSearch}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg",
                  "text-xs font-medium text-gray-500",
                  "hover:bg-gray-200 hover:text-gray-700 transition-colors",
                  "whitespace-nowrap"
                )}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{t("search.newSearch")}</span>
              </button>
            </div>
          </div>
        ) : (
          /* Editable search input */
          <form onSubmit={handleSubmit} className="flex-1 max-w-[600px]">
            <div
              className={cn(
                "relative flex items-center",
                "h-12 px-4",
                "bg-white rounded-xl",
                "border border-gray-200",
                "transition-all duration-200",
                "focus-within:border-[#1a3bdf] focus-within:ring-2 focus-within:ring-[#1a3bdf]/10"
              )}
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={t("buscador.searchPlaceholder")}
                className={cn(
                  "flex-1 h-full bg-transparent",
                  "text-sm text-gray-900 placeholder:text-gray-400",
                  "outline-none border-none"
                )}
                autoFocus
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => setInputValue("")}
                  className="h-7 w-7 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 mr-1"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button type="submit" className="flex-shrink-0">
                <Search className="h-5 w-5 text-gray-400 hover:text-gray-600 transition-colors" />
              </button>
            </div>
          </form>
        )}
      </div>

      {/* AI Suggestions (idle state) */}
      {phase === "IDLE" && !inputValue && (
        <div className="space-y-3">
          <p className="text-sm text-text-muted">{t("search.suggestions")}</p>
          <div className="flex flex-wrap gap-2">
            {["Funds investing in AI", "I want exposure to gold", "Best YTD returns", "European fixed income"].map(
              (suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    setInputValue(suggestion);
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm",
                    "border border-gray-200 bg-gray-50/70",
                    "text-text-secondary hover:bg-primary/5 hover:text-primary hover:border-primary/20",
                    "transition-all duration-200"
                  )}
                >
                  {suggestion}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Filter chips (after search) */}
      {hasResults && (
        <div className="flex items-center gap-2 flex-wrap">
          {aiData.filterChips.map((chip) => (
            <span
              key={chip.field}
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full",
                "text-xs font-medium",
                "bg-primary/10 text-primary"
              )}
            >
              {chip.label}
            </span>
          ))}
        </div>
      )}

      {/* AI Panel: Orb + Response + Deep Dive */}
      {(isSearching || hasResults) && (
        <section className="w-full space-y-3 animate-border-draw">
          <div className="px-4">
            <div className="flex items-start gap-3">
              <div className="flex gap-3 flex-1 min-w-0">
                <AIOrb isActive={isSearching} />
                {!isSearching && hasResults && (
                  <div className="flex-1 min-w-0 pt-1">
                    <div className="text-sm text-text-primary leading-relaxed">
                      <SentenceReveal text={aiData.aiMessage} onComplete={handleTypewriterComplete} />
                    </div>
                  </div>
                )}
              </div>

              {/* Deep dive button */}
              {!isSearching && showFollowUps && (
                <button
                  onClick={handleToggleDeepDive}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg flex-shrink-0",
                    "text-xs font-medium",
                    "transition-all duration-200",
                    "whitespace-nowrap",
                    deepDiveExpanded
                      ? "bg-primary/10 text-primary"
                      : "text-text-secondary hover:bg-primary/5 hover:text-primary"
                  )}
                >
                  <Telescope className="h-3.5 w-3.5" />
                  <span>{t("search.refineWithAI")}</span>
                  {deepDiveExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
          </div>

          {/* Deep dive expandable section */}
          {!isSearching && showFollowUps && (
            <div
              className={cn(
                "transition-all duration-300 ease-in-out",
                deepDiveExpanded
                  ? "opacity-100 mt-3 pt-3 border-t border-gray-200 max-h-[60vh] overflow-y-auto"
                  : "max-h-0 opacity-0 overflow-hidden"
              )}
            >
              {/* Explanation */}
              <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line px-4 pb-3">
                {aiData.deepDiveExplanation}
              </p>

              {/* Follow-up suggestions */}
              <div className="flex flex-col items-start gap-1.5 px-4 pb-2">
                {aiData.followUpSuggestions.map((followUp, index) => (
                  <button
                    key={index}
                    className={cn(
                      "inline-flex items-center gap-2 px-3 py-1.5 rounded-lg w-fit",
                      "text-sm text-left",
                      "transition-all duration-200",
                      "opacity-0 animate-slide-in",
                      "text-text-secondary",
                      "border border-gray-200 bg-gray-50/70",
                      "hover:bg-primary/5 hover:text-primary hover:border-primary/20"
                    )}
                    style={{ animationDelay: `${index * 60}ms`, animationFillMode: "forwards" }}
                  >
                    <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 opacity-40" />
                    <span className="line-clamp-1">{followUp.displayText}</span>
                  </button>
                ))}
              </div>

              {/* Refinement input */}
              <div className="pt-1 pb-2 px-4">
                <div
                  className={cn(
                    "flex items-center gap-2",
                    "h-11 px-3",
                    "bg-gray-50 rounded-xl",
                    "border border-gray-300",
                    "transition-all duration-200",
                    "focus-within:border-primary focus-within:bg-background-content focus-within:shadow-sm"
                  )}
                >
                  <input
                    type="text"
                    placeholder={t("search.followUp")}
                    className={cn(
                      "flex-1 h-full bg-transparent",
                      "text-sm text-text-primary placeholder:text-text-muted",
                      "outline-none border-none"
                    )}
                  />
                  <button
                    className={cn(
                      "h-7 w-7 flex items-center justify-center rounded-lg",
                      "text-white bg-primary",
                      "hover:bg-primary/90",
                      "transition-all duration-200",
                      "disabled:opacity-30 disabled:cursor-not-allowed"
                    )}
                    disabled
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Separator + Results count */}
      <hr className="border-gray-100" />
      <div className="flex items-center gap-3 text-sm">
        <span className="text-gray-500">{t("buscador.searchResult")}</span>
        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-gray-100 text-sm font-semibold text-gray-900">
          {isSearching ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : hasResults ? (
            `${instruments.length} ${t("buscador.funds")}`
          ) : (
            "98,756 instruments"
          )}
        </span>
      </div>

      {/* Skeleton during search */}
      {isSearching && <SkeletonRows />}

      {/* Fund cards (results) */}
      {hasResults && (
        <div className="space-y-2">
          {instruments.map((instrument, i) => (
            <DemoFundCard
              key={instrument.id}
              instrument={instrument}
              onClick={() => handleFundClick(instrument.id)}
              animationDelay={i * 80}
            />
          ))}
        </div>
      )}
    </div>
  );
}
