"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { ChevronRight, Loader2, X, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useNLSearch } from "@/lib/hooks";

interface AIMessageBoxProps {
  className?: string;
}

/**
 * Parses text with markdown-like formatting and returns React elements.
 * Supports:
 * - Line breaks (\n)
 * - Bold text (**text** or *text*)
 */
function parseMarkdownText(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      elements.push(<br key={`br-${lineIndex}`} />);
    }

    // Parse bold text: **text** or *text*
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
  speed = 5,
  onComplete
}: {
  text: string;
  speed?: number;
  onComplete?: () => void;
}) {
  const [displayedText, setDisplayedText] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const indexRef = useRef(0);
  const textRef = useRef(text);

  useEffect(() => {
    // Only reset if text actually changed
    if (textRef.current !== text) {
      setDisplayedText("");
      indexRef.current = 0;
      setIsComplete(false);
      textRef.current = text;
    }

    const interval = setInterval(() => {
      if (indexRef.current < text.length) {
        // Type 2-3 characters at a time for faster feel
        const charsToAdd = Math.min(2, text.length - indexRef.current);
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
  }, [text, speed, onComplete, isComplete]);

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

export function AIMessageBox({ className }: AIMessageBoxProps) {
  const { aiMessage, followUps, setAIMessage, setFollowUps } = useSearchStore();
  const { searchFollowUp, isSearching } = useNLSearch();
  const [showFollowUps, setShowFollowUps] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [messageKey, setMessageKey] = useState(0);
  const prevMessageRef = useRef<string | null>(null);

  useEffect(() => {
    if (aiMessage && aiMessage !== prevMessageRef.current) {
      // New message arrived - trigger animation
      setShowFollowUps(false);
      setHasAnimated(false);
      setMessageKey(prev => prev + 1);
      prevMessageRef.current = aiMessage;

      // Mark animation as completed after it plays
      requestAnimationFrame(() => {
        setTimeout(() => setHasAnimated(true), 600);
      });
    } else if (!aiMessage) {
      setShowFollowUps(false);
      setHasAnimated(false);
      prevMessageRef.current = null;
    }
  }, [aiMessage]);

  const handleFollowUpClick = useCallback((followUp: string) => {
    searchFollowUp(followUp);
  }, [searchFollowUp]);

  const handleDismiss = useCallback(() => {
    setAIMessage(null);
    setFollowUps([]);
  }, [setAIMessage, setFollowUps]);

  const handleTypewriterComplete = useCallback(() => {
    setTimeout(() => setShowFollowUps(true), 150);
  }, []);

  if (!aiMessage) return null;

  return (
    <div
      key={messageKey}
      className={cn(
        "w-full p-4 rounded-xl",
        "bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10",
        "border border-primary/20",
        "relative overflow-hidden",
        !hasAnimated && "animate-slide-up-spring",
        className
      )}
    >
      {/* Animated gradient background */}
      <div
        className={cn(
          "absolute inset-0 opacity-30",
          "bg-gradient-to-r from-primary/0 via-primary/10 to-primary/0",
          "animate-shimmer bg-[length:200%_100%]"
        )}
      />

      {/* Subtle glow effect */}
      <div className="absolute inset-0 animate-glow-pulse rounded-xl" />

      {/* Dismiss button */}
      <button
        onClick={handleDismiss}
        className={cn(
          "absolute top-2 right-2 p-2 rounded-lg",
          "hover:bg-primary/10 transition-all duration-200",
          "hover:scale-110 active:scale-95",
          "z-20"
        )}
        aria-label="Cerrar mensaje"
      >
        <X className="h-4 w-4 text-text-muted hover:text-text-primary transition-colors" />
      </button>

      {/* AI Message */}
      <div className="flex gap-3 pr-6 relative z-10">
        <div className="flex-shrink-0">
          <div
            className={cn(
              "h-9 w-9 rounded-full flex items-center justify-center",
              "bg-gradient-to-br from-primary/30 to-accent/20",
              "border border-primary/20"
            )}
          >
            {isSearching ? (
              <Loader2 className="h-4 w-4 text-primary animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 text-primary" />
            )}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm text-text-primary leading-relaxed">
            <TypewriterText
              key={messageKey}
              text={aiMessage}
              speed={5}
              onComplete={handleTypewriterComplete}
            />
          </div>

          {/* Follow-up Suggestions */}
          {followUps.length > 0 && !isSearching && showFollowUps && (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wide animate-fade-in-up">
                Sugerencias
              </p>
              <div className="space-y-1.5">
                {followUps.map((followUp, index) => (
                  <button
                    key={index}
                    onClick={() => handleFollowUpClick(followUp)}
                    disabled={isSearching}
                    className={cn(
                      "flex items-center gap-2 w-full text-left",
                      "px-3 py-2.5 rounded-lg",
                      "text-sm text-text-secondary",
                      "bg-white/70 backdrop-blur-sm",
                      "border border-transparent",
                      "transition-all duration-200",
                      "hover:bg-white hover:border-primary/30 hover:shadow-soft",
                      "hover:translate-x-1",
                      "group",
                      "disabled:opacity-50 disabled:cursor-not-allowed",
                      "animate-chip-in"
                    )}
                    style={{
                      animationDelay: `${index * 80}ms`
                    }}
                  >
                    <ChevronRight
                      className={cn(
                        "h-3.5 w-3.5 text-primary",
                        "opacity-0 -translate-x-1",
                        "group-hover:opacity-100 group-hover:translate-x-0",
                        "transition-all duration-200"
                      )}
                    />
                    <span className="group-hover:text-primary transition-colors duration-200">
                      {followUp}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
