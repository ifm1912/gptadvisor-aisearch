"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { ChevronRight, ChevronDown, ChevronUp, Loader2, X, Sparkles, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useNLSearch } from "@/lib/hooks";
import type { ConversationTurn } from "@/types/api";

interface AIMessageBoxProps {
  className?: string;
}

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
  const lines = text.split('\n');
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
  onComplete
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

/**
 * Renders a single conversation turn (user query + AI response)
 */
function ConversationTurnItem({
  turn,
  isLast,
  showTypewriter,
  onTypewriterComplete,
}: {
  turn: ConversationTurn;
  isLast: boolean;
  showTypewriter: boolean;
  onTypewriterComplete?: () => void;
}) {
  const parsedResponse = useMemo(() => parseMarkdownText(turn.aiResponse), [turn.aiResponse]);

  return (
    <div className="space-y-0">
      {/* User Query */}
      <div className="px-4 pt-4 pb-3 border-b border-primary/10">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <div className="h-8 w-8 rounded-full flex items-center justify-center bg-primary/10">
              <Search className="h-3.5 w-3.5 text-primary" />
            </div>
          </div>
          <p className="text-sm font-medium text-text-primary leading-relaxed pt-1.5">
            "{turn.userQuery}"
          </p>
        </div>
      </div>

      {/* AI Response */}
      <div className={cn(
        "px-4 py-3 flex gap-3",
        !isLast && "border-b border-primary/5 bg-primary/[0.02]"
      )}>
        <div className="flex-shrink-0">
          <div className="h-8 w-8 rounded-full flex items-center justify-center bg-primary/20">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
          </div>
        </div>
        <div className="flex-1 min-w-0 pt-1">
          <div className="text-sm text-text-primary leading-relaxed">
            {isLast && showTypewriter ? (
              <TypewriterText text={turn.aiResponse} onComplete={onTypewriterComplete} />
            ) : (
              parsedResponse
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AIMessageBox({ className }: AIMessageBoxProps) {
  const {
    aiMessage,
    followUps,
    isLoading,
    setAIMessage,
    setFollowUps,
    userQuery,
    setUserQuery,
    conversationHistory,
    clearConversation,
  } = useSearchStore();
  const { searchFollowUp, isSearching: isFollowUpSearching } = useNLSearch();

  const isSearching = isLoading || isFollowUpSearching;
  const [isExpanded, setIsExpanded] = useState(false);
  const [showFollowUps, setShowFollowUps] = useState(false);
  const [messageKey, setMessageKey] = useState(0);
  const [activeFollowUp, setActiveFollowUp] = useState<string | null>(null);
  const prevHistoryLengthRef = useRef(0);

  // Detect new message and trigger animations
  useEffect(() => {
    if (conversationHistory.length > prevHistoryLengthRef.current) {
      setShowFollowUps(false);
      setMessageKey(prev => prev + 1);
      setActiveFollowUp(null);
    }
    prevHistoryLengthRef.current = conversationHistory.length;
  }, [conversationHistory.length]);

  // Clear active follow-up when search completes
  useEffect(() => {
    if (!isSearching) {
      setActiveFollowUp(null);
    }
  }, [isSearching]);

  const handleFollowUpClick = useCallback((followUp: string) => {
    setActiveFollowUp(followUp);
    searchFollowUp(followUp);
  }, [searchFollowUp]);

  const handleDismiss = useCallback(() => {
    setAIMessage(null);
    setFollowUps([]);
    setUserQuery(null);
    clearConversation();
    setIsExpanded(false);
  }, [setAIMessage, setFollowUps, setUserQuery, clearConversation]);

  const handleTypewriterComplete = useCallback(() => {
    setTimeout(() => setShowFollowUps(true), 150);
  }, []);

  const toggleExpanded = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  // Determine what to show
  const hasHistory = conversationHistory.length > 0;
  const hasPreviousTurns = conversationHistory.length > 1;
  const lastTurn = hasHistory ? conversationHistory[conversationHistory.length - 1] : null;
  const previousTurns = hasPreviousTurns ? conversationHistory.slice(0, -1) : [];

  // Show if there's history, loading, or pending query
  const isCurrentlySearching = isSearching && userQuery;
  const shouldShow = hasHistory || isCurrentlySearching;

  if (!shouldShow) return null;

  return (
    <div
      key={messageKey}
      className={cn(
        "w-full rounded-xl",
        "bg-[#fbf1ea]",
        "border border-primary/20",
        "relative overflow-hidden",
        "animate-fade-in-up",
        className
      )}
    >
      {/* Dismiss button */}
      <button
        onClick={handleDismiss}
        className={cn(
          "absolute top-2 right-2 p-2 rounded-lg",
          "hover:bg-primary/10 transition-all duration-200",
          "hover:scale-110 active:scale-95",
          "z-20"
        )}
        aria-label="Cerrar conversación"
      >
        <X className="h-4 w-4 text-text-muted hover:text-text-primary transition-colors" />
      </button>

      {/* Expand/Collapse button for previous turns */}
      {hasPreviousTurns && (
        <button
          onClick={toggleExpanded}
          className={cn(
            "w-full px-4 py-2.5 flex items-center justify-center gap-2",
            "text-xs font-medium text-text-secondary",
            "hover:bg-primary/5 transition-colors",
            "border-b border-primary/10"
          )}
        >
          {isExpanded ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Ocultar conversación anterior ({previousTurns.length} {previousTurns.length === 1 ? 'mensaje' : 'mensajes'})
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Ver conversación anterior ({previousTurns.length} {previousTurns.length === 1 ? 'mensaje' : 'mensajes'})
            </>
          )}
        </button>
      )}

      {/* Previous turns (collapsible) */}
      {isExpanded && previousTurns.length > 0 && (
        <div className="border-b border-primary/10 bg-primary/[0.02]">
          {previousTurns.map((turn, index) => (
            <ConversationTurnItem
              key={index}
              turn={turn}
              isLast={false}
              showTypewriter={false}
            />
          ))}
        </div>
      )}

      {/* Last turn OR current loading state */}
      {lastTurn ? (
        <ConversationTurnItem
          key={`last-${conversationHistory.length}`}
          turn={lastTurn}
          isLast={true}
          showTypewriter={true}
          onTypewriterComplete={handleTypewriterComplete}
        />
      ) : isCurrentlySearching ? (
        <>
          {/* User Query (pending) */}
          <div className="px-4 pt-4 pb-3 border-b border-primary/10">
            <div className="flex items-start gap-3 pr-6">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 rounded-full flex items-center justify-center bg-primary/10">
                  <Search className="h-3.5 w-3.5 text-primary" />
                </div>
              </div>
              <p className="text-sm font-medium text-text-primary leading-relaxed pt-1.5">
                "{userQuery}"
              </p>
            </div>
          </div>

          {/* Loading indicator */}
          <div className="p-4 flex gap-3">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 rounded-full flex items-center justify-center bg-primary/20 animate-pulse">
                <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
              </div>
            </div>
            <div className="flex-1 min-w-0 pt-1">
              <ThinkingIndicator />
            </div>
          </div>
        </>
      ) : null}

      {/* Follow-up Suggestions (only for last message) */}
      {followUps.length > 0 && showFollowUps && !isSearching && (
        <div className="px-4 pb-4 space-y-2">
          <p className="text-xs font-medium text-text-muted uppercase tracking-wide animate-fade-in-up">
            Sugerencias
          </p>
          <div className="space-y-1.5">
            {followUps.map((followUp, index) => {
              const isActive = activeFollowUp === followUp && isSearching;
              const isOtherActive = activeFollowUp !== null && activeFollowUp !== followUp && isSearching;

              return (
                <button
                  key={index}
                  onClick={() => handleFollowUpClick(followUp)}
                  disabled={isSearching}
                  className={cn(
                    "flex items-center gap-2 w-full text-left",
                    "px-3 py-2.5 rounded-lg",
                    "text-sm",
                    "backdrop-blur-sm",
                    "transition-all duration-200",
                    "group",
                    "animate-chip-in",
                    isActive ? [
                      "bg-primary/10 border-primary/50 text-primary",
                      "shadow-glow",
                    ] : [
                      "text-text-secondary",
                      "bg-white/70",
                      "border border-transparent",
                      "hover:bg-white hover:border-primary/30 hover:shadow-soft",
                      "hover:translate-x-1",
                    ],
                    isOtherActive && "opacity-40 cursor-not-allowed hover:translate-x-0 hover:border-transparent hover:bg-white/70"
                  )}
                  style={{
                    animationDelay: `${index * 80}ms`
                  }}
                >
                  {isActive ? (
                    <Loader2 className="h-3.5 w-3.5 text-primary animate-spin flex-shrink-0" />
                  ) : (
                    <ChevronRight
                      className={cn(
                        "h-3.5 w-3.5 text-primary flex-shrink-0",
                        "opacity-0 -translate-x-1",
                        "group-hover:opacity-100 group-hover:translate-x-0",
                        "transition-all duration-200"
                      )}
                    />
                  )}
                  <span className={cn(
                    "transition-colors duration-200",
                    isActive ? "text-primary" : "group-hover:text-primary"
                  )}>
                    {followUp}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
