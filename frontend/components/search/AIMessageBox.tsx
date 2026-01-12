"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { ChevronRight, Loader2, X, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useNLSearch } from "@/lib/hooks";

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
    }, 4000); // Cambio más lento entre mensajes
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-3">
      {/* Mensaje de estado con animación */}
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

      {/* Skeleton lines */}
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

      {/* Progress bar sutil */}
      <div className="h-0.5 rounded-full bg-primary/10 overflow-hidden mt-4">
        <div className="h-full bg-primary/40 animate-loading-bar rounded-full" />
      </div>
    </div>
  );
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
  onComplete
}: {
  text: string;
  onComplete?: () => void;
}) {
  const [displayedText, setDisplayedText] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const indexRef = useRef(0);
  const textRef = useRef(text);

  // Adaptar velocidad según longitud: más rápido para textos largos
  const { speed, charsPerTick } = useMemo(() => {
    const length = text.length;
    if (length > 300) return { speed: 3, charsPerTick: 5 };
    if (length > 150) return { speed: 4, charsPerTick: 3 };
    return { speed: 5, charsPerTick: 2 };
  }, [text.length]);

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
        // Caracteres adaptativos por tick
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

export function AIMessageBox({ className }: AIMessageBoxProps) {
  const { aiMessage, followUps, isLoading, setAIMessage, setFollowUps } = useSearchStore();
  const { searchFollowUp, isSearching: isFollowUpSearching } = useNLSearch();

  // Use global isLoading from store (set by any NL search trigger)
  // This ensures the loading state is shared across all components
  const isSearching = isLoading || isFollowUpSearching;
  const [showFollowUps, setShowFollowUps] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [messageKey, setMessageKey] = useState(0);
  const [activeFollowUp, setActiveFollowUp] = useState<string | null>(null);
  const prevMessageRef = useRef<string | null>(null);

  useEffect(() => {
    if (aiMessage && aiMessage !== prevMessageRef.current) {
      // New message arrived - trigger animation
      setShowFollowUps(false);
      setHasAnimated(false);
      setMessageKey(prev => prev + 1);
      setActiveFollowUp(null); // Limpiar follow-up activo
      prevMessageRef.current = aiMessage;

      // Mark animation as completed after it plays
      requestAnimationFrame(() => {
        setTimeout(() => setHasAnimated(true), 600);
      });
    } else if (!aiMessage) {
      setShowFollowUps(false);
      setHasAnimated(false);
      setActiveFollowUp(null);
      prevMessageRef.current = null;
    }
  }, [aiMessage]);

  // Limpiar follow-up activo cuando termina la búsqueda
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
  }, [setAIMessage, setFollowUps]);

  const handleTypewriterComplete = useCallback(() => {
    setTimeout(() => setShowFollowUps(true), 150);
  }, []);

  // Mostrar si hay mensaje O si está buscando
  if (!aiMessage && !isSearching) return null;

  return (
    <div
      key={isSearching && !aiMessage ? "loading" : messageKey}
      className={cn(
        "w-full p-4 rounded-xl",
        "bg-[#fbf1ea]",
        "border border-primary/20",
        "relative overflow-hidden",
        "animate-fade-in-up",
        className
      )}
    >

      {/* Dismiss button - solo si hay mensaje */}
      {aiMessage && (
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
      )}

      {/* AI Message */}
      <div className="flex gap-3 pr-6 relative z-10">
        <div className="flex-shrink-0">
          <div
            className={cn(
              "h-9 w-9 rounded-full flex items-center justify-center",
              "bg-primary/20",
              isSearching && !aiMessage && "animate-pulse"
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
          {/* Estado de carga con skeleton */}
          {isSearching && !aiMessage ? (
            <ThinkingIndicator />
          ) : aiMessage ? (
            <div className="text-sm text-text-primary leading-relaxed">
              <TypewriterText
                key={messageKey}
                text={aiMessage}
                onComplete={handleTypewriterComplete}
              />
            </div>
          ) : null}

          {/* Follow-up Suggestions */}
          {followUps.length > 0 && showFollowUps && (
            <div className="mt-4 space-y-2">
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
                        // Estado activo (follow-up clicado durante la carga)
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
                        // Estado deshabilitado (otros follow-ups durante la carga)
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
      </div>
    </div>
  );
}
