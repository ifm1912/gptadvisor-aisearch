"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Loader2,
  Search,
  Send,
  Telescope,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useNLSearchStream, useAnalyzeQuerySpec, useIsMobile } from "@/lib/hooks";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { useBrand } from "@/lib/brand";
import type { ConversationTurn, FollowUpSuggestion } from "@/types/api";

// ─── Shared utilities (from former AIMessageBox) ─────────────────────────────

const THINKING_KEYS: TranslationKey[] = [
  "ai.thinking.1",
  "ai.thinking.2",
  "ai.thinking.3",
  "ai.thinking.4",
];

const THINKING_COUNT_KEYS: TranslationKey[] = [
  "ai.thinkingCount.1",
  "ai.thinkingCount.2",
  "ai.thinkingCount.3",
  "ai.thinkingCount.4",
];

function AIOrb({
  isActive,
  resultCount,
  t,
}: {
  isActive: boolean;
  resultCount?: number | null;
  t: (key: TranslationKey) => string;
}) {
  const [messageIndex, setMessageIndex] = useState(0);
  const keys = resultCount && resultCount > 0 ? THINKING_COUNT_KEYS : THINKING_KEYS;

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % keys.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [isActive, keys.length]);

  const message =
    resultCount && resultCount > 0
      ? t(keys[messageIndex]).replace("{count}", resultCount.toString())
      : t(keys[messageIndex]);

  return (
    <div className="flex items-center gap-3">
      {/* Orb / Badge container — same DOM node, CSS transitions morph it */}
      <div
        className={cn(
          "relative flex-shrink-0 flex items-center justify-center rounded-full transition-all duration-500 ease-out",
          isActive ? "h-11 w-11" : "h-8 w-8"
        )}
      >
        {/* Spinning gradient ring */}
        <div
          className={cn(
            "absolute inset-0 rounded-full ai-orb transition-opacity duration-500",
            isActive ? "opacity-100 animate-orb-spin" : "opacity-0"
          )}
        />
        {/* Inner circle */}
        <div
          className={cn(
            "absolute rounded-full transition-all duration-500",
            isActive
              ? "inset-[3px] ai-orb-inner"
              : "inset-0 bg-primary/10"
          )}
        />
        {/* Pulse wrapper */}
        <div
          className={cn(
            "relative z-10 flex items-center justify-center",
            isActive && "animate-orb-pulse"
          )}
        >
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

      {/* Status text — only when active */}
      <div
        className={cn(
          "flex flex-col gap-1.5 flex-1 transition-all duration-400",
          isActive
            ? "opacity-100 translate-x-0"
            : "opacity-0 -translate-x-2 pointer-events-none absolute"
        )}
      >
        <span
          className="text-sm text-text-secondary animate-fade-in"
          key={messageIndex}
        >
          {message}
        </span>
      </div>
    </div>
  );
}

function parseMarkdownText(text: string): React.ReactNode[] {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      elements.push(<br key={`br-${lineIndex}`} />);
    }

    const boldPattern = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;
    let lastIndex = 0;
    let match;
    const lineElements: React.ReactNode[] = [];
    let partIndex = 0;

    while ((match = boldPattern.exec(line)) !== null) {
      if (match.index > lastIndex) {
        lineElements.push(
          <span key={`text-${lineIndex}-${partIndex++}`}>
            {line.slice(lastIndex, match.index)}
          </span>
        );
      }

      const boldText = match[1] || match[2];
      lineElements.push(
        <strong key={`bold-${lineIndex}-${partIndex++}`} className="font-semibold text-text-primary">
          {boldText}
        </strong>
      );

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < line.length) {
      lineElements.push(
        <span key={`text-${lineIndex}-${partIndex++}`}>
          {line.slice(lastIndex)}
        </span>
      );
    }

    if (lineElements.length === 0 && line.length > 0) {
      lineElements.push(<span key={`text-${lineIndex}-0`}>{line}</span>);
    }

    elements.push(...lineElements);
  });

  return elements;
}

function SentenceReveal({
  text,
  onComplete,
}: {
  text: string;
  onComplete?: () => void;
}) {
  const [visibleCount, setVisibleCount] = useState(0);
  const textRef = useRef(text);

  const sentences = useMemo(() => {
    // Split by sentence-ending punctuation or newlines, keeping non-empty parts
    return text.split(/(?<=[.!?])\s+|\n+/).filter((s) => s.trim().length > 0);
  }, [text]);

  useEffect(() => {
    if (textRef.current !== text) {
      setVisibleCount(0);
      textRef.current = text;
    }

    if (visibleCount >= sentences.length) {
      onComplete?.();
      return;
    }

    const timer = setTimeout(
      () => setVisibleCount((c) => c + 1),
      visibleCount === 0 ? 50 : 120
    );
    return () => clearTimeout(timer);
  }, [text, visibleCount, sentences.length, onComplete]);

  return (
    <span>
      {sentences.map((sentence, i) => {
        if (i >= visibleCount) return null;
        const parsed = parseMarkdownText(sentence);
        return (
          <span
            key={`s-${i}`}
            className="inline opacity-0 animate-sentence-reveal"
            style={{ animationDelay: `${i * 120}ms`, animationFillMode: "forwards" }}
          >
            {parsed}
            {i < sentences.length - 1 ? " " : ""}
          </span>
        );
      })}
    </span>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function AIBadge({ className }: { className?: string }) {
  return (
    <div className={cn("h-8 w-8 rounded-full flex items-center justify-center bg-primary/10", className)}>
      <span className="text-[10px] font-bold text-primary leading-none tracking-tight">AI</span>
    </div>
  );
}

function ExpandedHistory({ turns }: { turns: ConversationTurn[] }) {
  return (
    <div className="border-t border-gray-200 bg-gray-50 max-h-[300px] overflow-y-auto">
      {turns.map((turn, index) => (
        <div key={index} className="px-4 py-3 border-b border-gray-200 last:border-b-0">
          {/* User query */}
          <div className="flex items-start gap-2 mb-2">
            <div className="h-6 w-6 rounded-full flex items-center justify-center bg-gray-200 flex-shrink-0">
              <Search className="h-3 w-3 text-gray-600" />
            </div>
            <p className="text-xs font-medium text-text-primary pt-0.5">
              &ldquo;{turn.userQuery}&rdquo;
            </p>
          </div>
          {/* AI response (truncated) */}
          <div className="flex items-start gap-2">
            <AIBadge className="h-6 w-6 flex-shrink-0" />
            <p className="text-xs text-text-secondary line-clamp-2 pt-0.5">
              {parseMarkdownText(turn.aiResponse)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function SuggestionChipsContent({
  followUps,
  explanation,
  expanded,
  onChipClick,
  onSubmit,
  isSearching,
  activeFollowUp,
  isMobile,
  t,
}: {
  followUps: FollowUpSuggestion[];
  explanation: string | null;
  expanded: boolean;
  onChipClick: (followUp: FollowUpSuggestion) => void;
  onSubmit: (query: string) => void;
  isSearching: boolean;
  activeFollowUp: FollowUpSuggestion | null;
  isMobile: boolean;
  t: (key: TranslationKey) => string;
}) {
  const [inputValue, setInputValue] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim().length >= 2 && !isSearching) {
      onSubmit(inputValue.trim());
      setInputValue("");
    }
  };

  return (
    <div
      className={cn(
        "transition-all duration-300 ease-in-out",
        expanded
          ? [
              "opacity-100 mt-3 pt-3 border-t border-gray-200",
              isMobile ? "max-h-none" : "max-h-[60vh] overflow-y-auto"
            ]
          : "max-h-0 opacity-0 overflow-hidden"
      )}
    >
      {/* Explanation - plain text above chips */}
      {explanation && (
        <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line px-4 pb-3">
          {explanation}
        </p>
      )}

      {/* Follow-up list (vertical, Perplexity-style) */}
      {followUps.length > 0 && (
        <div className="flex flex-col items-start gap-1.5 px-4 pb-2">
          {followUps.map((followUp, index) => {
            const isActive = activeFollowUp?.fullQuery === followUp.fullQuery && isSearching;
            const isOtherActive = activeFollowUp !== null && activeFollowUp.fullQuery !== followUp.fullQuery && isSearching;

            return (
              <button
                key={index}
                onClick={() => onChipClick(followUp)}
                disabled={isSearching}
                title={followUp.fullQuery}
                className={cn(
                  "inline-flex items-center gap-2 px-3 py-1.5 rounded-lg w-fit",
                  "text-sm text-left",
                  "transition-all duration-200",
                  "opacity-0 animate-slide-in",
                  isActive
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : [
                        "text-text-secondary",
                        "border border-gray-200 bg-gray-50/70",
                        "hover:bg-primary/5 hover:text-primary hover:border-primary/20",
                      ],
                  isOtherActive && "opacity-40 cursor-not-allowed"
                )}
                style={{ animationDelay: `${index * 60}ms`, animationFillMode: "forwards" }}
              >
                {isActive ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin flex-shrink-0" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 opacity-40" />
                )}
                <span className="line-clamp-1">{followUp.displayText}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Refinement Input */}
      <form onSubmit={handleSubmit} className="pt-1 pb-2 px-4">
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
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={t("search.followUp")}
            disabled={isSearching}
            className={cn(
              "flex-1 h-full bg-transparent",
              "text-sm text-text-primary placeholder:text-text-muted",
              "outline-none border-none",
              "disabled:opacity-50"
            )}
          />
          <button
            type="submit"
            disabled={inputValue.trim().length < 2 || isSearching}
            className={cn(
              "h-7 w-7 flex items-center justify-center rounded-lg",
              "text-white bg-primary",
              "hover:bg-primary/90",
              "transition-all duration-200",
              "disabled:opacity-30 disabled:cursor-not-allowed"
            )}
          >
            {isSearching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

interface AISearchPanelProps {
  className?: string;
}

export function AISearchPanel({ className }: AISearchPanelProps) {
  const {
    followUps,
    isAIThinking,
    userQuery,
    conversationHistory,
    aiSuggestionsExpanded,
    lastResultCount,
    setAISuggestionsExpanded,
    setUserQuery,
    setQuerySpec,
    setSearchDescription,
  } = useSearchStore();

  const { t } = useTranslation();
  const { config } = useBrand();
  const locale = config.metadata.locale;
  const { searchFollowUp } = useNLSearchStream(locale);
  const { analyzeQuerySpec, isAnalyzing } = useAnalyzeQuerySpec(locale);
  const isMobile = useIsMobile();

  const isSearching = isAIThinking || isAnalyzing;
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [showFollowUps, setShowFollowUps] = useState(false);
  const [activeFollowUp, setActiveFollowUp] = useState<FollowUpSuggestion | null>(null);
  const prevHistoryLengthRef = useRef(0);

  // Detect new message and trigger animations
  useEffect(() => {
    if (conversationHistory.length > prevHistoryLengthRef.current) {
      setShowFollowUps(false);
      setActiveFollowUp(null);
      // Collapse history when new turn arrives
      setHistoryExpanded(false);
    }
    prevHistoryLengthRef.current = conversationHistory.length;
  }, [conversationHistory.length]);

  // Clear active follow-up when search completes
  useEffect(() => {
    if (!isSearching) {
      setActiveFollowUp(null);
    }
  }, [isSearching]);

  const handleFollowUpClick = useCallback(
    (followUp: FollowUpSuggestion) => {
      setActiveFollowUp(followUp);

      if (followUp.querySpec) {
        // Fast path: apply immediately, analyze in background
        setSearchDescription(null);
        setUserQuery(followUp.displayText);
        setQuerySpec(followUp.querySpec);
        analyzeQuerySpec(followUp.querySpec, followUp.displayText);
      } else {
        // Fallback: send to agent
        setUserQuery(followUp.fullQuery);
        searchFollowUp(followUp.fullQuery);
      }
    },
    [searchFollowUp, analyzeQuerySpec, setUserQuery, setQuerySpec, setSearchDescription]
  );

  const handleRefinementSubmit = useCallback(
    (refinement: string) => {
      setUserQuery(refinement);
      searchFollowUp(refinement);
    },
    [searchFollowUp, setUserQuery]
  );

  const handleTypewriterComplete = useCallback(() => {
    setTimeout(() => setShowFollowUps(true), 150);
  }, []);

  const handleToggleSuggestions = useCallback(() => {
    setAISuggestionsExpanded(!aiSuggestionsExpanded);
  }, [aiSuggestionsExpanded, setAISuggestionsExpanded]);

  // Determine what to show
  const hasHistory = conversationHistory.length > 0;
  const hasPreviousTurns = conversationHistory.length > 1;
  const lastTurn = hasHistory ? conversationHistory[conversationHistory.length - 1] : null;
  const previousTurns = hasPreviousTurns ? conversationHistory.slice(0, -1) : [];

  if (!userQuery && !hasHistory) return null;

  return (
    <div
      className={cn(
        "w-full space-y-3 animate-border-draw",
        className
      )}
    >
      {/* Previous turns history (collapsible) */}
      {hasPreviousTurns && (
        <div className="animate-content-reveal" style={{ animationDelay: "0.25s", animationFillMode: "both" }}>
          <button
            onClick={() => setHistoryExpanded(!historyExpanded)}
            className={cn(
              "flex items-center gap-1 px-2 py-1 rounded-md",
              "text-xs font-medium text-text-secondary",
              "hover:bg-gray-200 transition-colors"
            )}
          >
            {previousTurns.length} {previousTurns.length === 1 ? t("search.previous_one") : t("search.previous_other")}
            {historyExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          {historyExpanded && (
            <div className="mt-2 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden">
              <ExpandedHistory turns={previousTurns} />
            </div>
          )}
        </div>
      )}

      {/* AI Orb (always mounted) + Response */}
      {(isSearching || lastTurn) && (
        <>
          <div className="px-4">
            <div className="flex items-start gap-3">
              {/* Left: Orb + Response */}
              <div className="flex gap-3 flex-1 min-w-0">
                <AIOrb
                  isActive={isSearching}
                  resultCount={isAnalyzing ? lastResultCount : null}
                  t={t}
                />
                {!isSearching && lastTurn && (
                  <div className="flex-1 min-w-0 pt-1">
                    <div className="text-sm text-text-primary leading-relaxed">
                      <SentenceReveal
                        key={`reveal-${conversationHistory.length}`}
                        text={lastTurn.aiResponse}
                        onComplete={handleTypewriterComplete}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Deep dive button */}
              {!isSearching && showFollowUps && (
                <button
                  onClick={handleToggleSuggestions}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg flex-shrink-0",
                    "text-xs font-medium",
                    "transition-all duration-200",
                    "whitespace-nowrap",
                    aiSuggestionsExpanded
                      ? "bg-primary/10 text-primary"
                      : "text-text-secondary hover:bg-primary/5 hover:text-primary"
                  )}
                >
                  <Telescope className="h-3.5 w-3.5" />
                  {!isMobile && <span>{t("search.refineWithAI")}</span>}
                  {aiSuggestionsExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Expandable chips + input */}
          {!isSearching && showFollowUps && (
            <SuggestionChipsContent
              followUps={followUps}
              explanation={lastTurn?.explanation || null}
              expanded={aiSuggestionsExpanded}
              onChipClick={handleFollowUpClick}
              onSubmit={handleRefinementSubmit}
              isSearching={isSearching}
              activeFollowUp={activeFollowUp}
              isMobile={isMobile}
              t={t}
            />
          )}
        </>
      )}
    </div>
  );
}
