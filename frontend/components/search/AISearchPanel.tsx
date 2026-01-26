"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Sparkles,
  Search,
  Send,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useNLSearch, useIsMobile } from "@/lib/hooks";
import type { ConversationTurn, FollowUpSuggestion } from "@/types/api";

// ─── Shared utilities (from former AIMessageBox) ─────────────────────────────

const THINKING_MESSAGES = [
  "Analizando tu consulta...",
  "Buscando fondos relevantes...",
  "Procesando filtros...",
  "Preparando resultados...",
];

function ThinkingIndicator() {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % THINKING_MESSAGES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-text-secondary animate-fade-in" key={messageIndex}>
          {THINKING_MESSAGES[messageIndex]}
        </span>
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-primary animate-thinking-dots"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
          ))}
        </span>
      </div>
      <div className="space-y-2">
        <div className="h-4 rounded-md bg-primary/10 overflow-hidden relative w-full">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent animate-skeleton-shimmer" />
        </div>
        <div className="h-4 rounded-md bg-primary/10 overflow-hidden relative w-3/4">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent animate-skeleton-shimmer" style={{ animationDelay: "0.2s" }} />
        </div>
        <div className="h-4 rounded-md bg-primary/10 overflow-hidden relative w-5/6">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent animate-skeleton-shimmer" style={{ animationDelay: "0.4s" }} />
        </div>
      </div>
      <div className="h-0.5 rounded-full bg-primary/10 overflow-hidden mt-4">
        <div className="h-full bg-primary/40 animate-loading-bar rounded-full" />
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

function TypewriterText({
  text,
  onComplete,
}: {
  text: string;
  onComplete?: () => void;
}) {
  const [displayedText, setDisplayedText] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const indexRef = useRef(0);
  const textRef = useRef(text);

  const { speed, charsPerTick } = useMemo(() => {
    const length = text.length;
    if (length > 300) return { speed: 3, charsPerTick: 5 };
    if (length > 150) return { speed: 4, charsPerTick: 3 };
    return { speed: 5, charsPerTick: 2 };
  }, [text.length]);

  useEffect(() => {
    if (textRef.current !== text) {
      setDisplayedText("");
      indexRef.current = 0;
      setIsComplete(false);
      textRef.current = text;
    }

    const interval = setInterval(() => {
      if (indexRef.current < text.length) {
        const charsToAdd = Math.min(charsPerTick, text.length - indexRef.current);
        indexRef.current += charsToAdd;
        setDisplayedText(text.slice(0, indexRef.current));
      } else {
        clearInterval(interval);
        if (!isComplete) {
          setIsComplete(true);
          onComplete?.();
        }
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed, charsPerTick, onComplete, isComplete]);

  const parsedContent = useMemo(() => {
    return parseMarkdownText(displayedText);
  }, [displayedText]);

  return (
    <span>
      {parsedContent}
      {!isComplete && (
        <span className="inline-block w-0.5 h-4 bg-primary ml-0.5 animate-pulse align-middle" />
      )}
    </span>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function AISearchHeader({
  lastQuery,
  previousCount,
  historyExpanded,
  onToggleHistory,
  onNewSearch,
  isMobile,
}: {
  lastQuery: string;
  previousCount: number;
  historyExpanded: boolean;
  onToggleHistory: () => void;
  onNewSearch: () => void;
  isMobile: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      {/* Search icon */}
      <div className="flex-shrink-0">
        <div className="h-8 w-8 rounded-full flex items-center justify-center bg-gray-200">
          <Search className="h-4 w-4 text-gray-600" />
        </div>
      </div>

      {/* Last query with label */}
      <p
        className={cn(
          "flex-1 min-w-0 text-sm truncate",
          isMobile && "max-w-[180px]"
        )}
      >
        <span className="text-text-secondary">Tu búsqueda: </span>
        <span className="font-medium text-text-primary">&ldquo;{lastQuery}&rdquo;</span>
      </p>

      {/* Previous turns badge */}
      {previousCount > 0 && (
        <button
          onClick={onToggleHistory}
          className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-md",
            "text-xs font-medium text-text-secondary",
            "hover:bg-gray-200 transition-colors",
            "whitespace-nowrap"
          )}
        >
          {previousCount} {previousCount === 1 ? "anterior" : "anteriores"}
          {historyExpanded ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </button>
      )}

      {/* New search button */}
      <button
        onClick={onNewSearch}
        className={cn(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-lg",
          "text-xs font-medium text-text-secondary",
          "hover:bg-gray-200 hover:text-text-primary transition-colors",
          "whitespace-nowrap"
        )}
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {!isMobile && <span>Nueva búsqueda</span>}
      </button>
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
            <div className="h-6 w-6 rounded-full flex items-center justify-center bg-primary/20 flex-shrink-0">
              <Sparkles className="h-3 w-3 text-primary" />
            </div>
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
  expanded,
  onChipClick,
  onSubmit,
  isSearching,
  activeFollowUp,
  isMobile,
}: {
  followUps: FollowUpSuggestion[];
  expanded: boolean;
  onChipClick: (followUp: FollowUpSuggestion) => void;
  onSubmit: (query: string) => void;
  isSearching: boolean;
  activeFollowUp: FollowUpSuggestion | null;
  isMobile: boolean;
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
        "overflow-hidden transition-all duration-300 ease-in-out",
        expanded ? "max-h-[300px] opacity-100 mt-3 pt-3 border-t border-gray-200" : "max-h-0 opacity-0"
      )}
    >
      {/* Chips */}
      {followUps.length > 0 && (
        <div className="flex flex-wrap gap-2 md:gap-2 overflow-x-auto pb-2 px-4">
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
                  "flex items-center gap-1.5 px-3 py-2 rounded-lg",
                  "text-sm whitespace-nowrap",
                  "transition-all duration-200",
                  "animate-chip-in",
                  isActive
                    ? "bg-primary/10 border border-primary/50 text-primary"
                    : [
                        "bg-gray-50 border border-gray-300",
                        "text-text-secondary",
                        "hover:bg-white hover:border-primary/50 hover:text-primary hover:shadow-soft",
                      ],
                  isOtherActive && "opacity-40 cursor-not-allowed"
                )}
                style={{ animationDelay: `${index * 60}ms` }}
              >
                {isActive ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3 opacity-60" />
                )}
                {followUp.displayText}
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
            "focus-within:border-primary focus-within:bg-white focus-within:shadow-sm"
          )}
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={isMobile ? "Pregunta de seguimiento..." : "Pregunta de seguimiento..."}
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
    isLoading,
    userQuery,
    conversationHistory,
    aiSuggestionsExpanded,
    exitAIMode,
    setAISuggestionsExpanded,
    setUserQuery,
  } = useSearchStore();

  const { searchNL, isSearching: isFollowUpSearching } = useNLSearch();
  const isMobile = useIsMobile();

  const isSearching = isLoading || isFollowUpSearching;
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
      // Update search bar with complete query
      setUserQuery(followUp.fullQuery);
      // Execute as NEW search (not follow-up) with complete query
      searchNL(followUp.fullQuery);
    },
    [searchNL, setUserQuery]
  );

  const handleRefinementSubmit = useCallback(
    (refinement: string) => {
      // Get the last query from conversation history or current userQuery
      const lastQuery = conversationHistory.length > 0
        ? conversationHistory[conversationHistory.length - 1].userQuery
        : userQuery || "";

      // Combine with comma for natural reading
      const fullQuery = lastQuery
        ? `${lastQuery}, ${refinement.toLowerCase()}`
        : refinement;

      // Update search bar with complete query
      setUserQuery(fullQuery);
      // Execute as NEW search
      searchNL(fullQuery);
    },
    [searchNL, setUserQuery, conversationHistory, userQuery]
  );

  const handleNewSearch = useCallback(() => {
    exitAIMode();
  }, [exitAIMode]);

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

  // During loading, show the query being processed; otherwise show the last completed turn's query
  const lastQuery = isSearching ? (userQuery || "") : (lastTurn?.userQuery || userQuery || "");

  if (!userQuery && !hasHistory) return null;

  return (
    <div
      className={cn(
        "w-full space-y-3 animate-fade-in-up",
        className
      )}
    >
      {/* Block 1: Tu búsqueda - Gray background */}
      <div className="rounded-xl bg-gray-100 border border-gray-200 overflow-hidden">
        {/* Header: last query + history badge + new search */}
        <AISearchHeader
          lastQuery={lastQuery}
          previousCount={previousTurns.length}
          historyExpanded={historyExpanded}
          onToggleHistory={() => setHistoryExpanded(!historyExpanded)}
          onNewSearch={handleNewSearch}
          isMobile={isMobile}
        />

        {/* Expanded history (previous turns) */}
        {historyExpanded && previousTurns.length > 0 && (
          <ExpandedHistory turns={previousTurns} />
        )}
      </div>

      {/* Block 2: AI Response - No container, just logo and text */}
      {(isSearching || lastTurn) && (
        <>
          {/* Current response OR loading state */}
          {isSearching ? (
            <div className="flex gap-3 px-4">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 rounded-full flex items-center justify-center bg-primary/20 animate-pulse">
                  <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
                </div>
              </div>
              <div className="flex-1 min-w-0 pt-1">
                <ThinkingIndicator />
              </div>
            </div>
          ) : lastTurn ? (
            <>
              <div className="px-4">
                <div className="flex items-start gap-3">
                  {/* Left: Icon + Response */}
                  <div className="flex gap-3 flex-1 min-w-0">
                    <div className="flex-shrink-0">
                      <div className="h-8 w-8 rounded-full flex items-center justify-center bg-primary/20">
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 pt-1">
                      <div className="text-sm text-text-primary leading-relaxed">
                        <TypewriterText
                          key={`typewriter-${conversationHistory.length}`}
                          text={lastTurn.aiResponse}
                          onComplete={handleTypewriterComplete}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right: Refinar con IA button */}
                  {showFollowUps && (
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
                      <Sparkles className="h-3.5 w-3.5" />
                      {!isMobile && <span>Refinar con IA</span>}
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
              {showFollowUps && (
                <SuggestionChipsContent
                  followUps={followUps}
                  expanded={aiSuggestionsExpanded}
                  onChipClick={handleFollowUpClick}
                  onSubmit={handleRefinementSubmit}
                  isSearching={isSearching}
                  activeFollowUp={activeFollowUp}
                  isMobile={isMobile}
                />
              )}
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
