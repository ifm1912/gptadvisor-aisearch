"use client";

import React, { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { FundCard } from "./FundCard";
import type { FundCardData } from "@/types/api";

interface FundCardsRowProps {
  /** Section title */
  title: string;
  /** Funds to display */
  funds: FundCardData[];
  /** Whether the data is loading */
  isLoading?: boolean;
  /** Handler when a fund card is clicked */
  onFundClick?: (fund: FundCardData) => void;
  /** Message to show when no funds are available */
  emptyMessage?: string;
  /** Additional CSS classes */
  className?: string;
}

/** Card width including gap (280px card + 16px gap) */
const CARD_WIDTH = 296;
/** Number of clones on each side for infinite effect */
const CLONE_COUNT = 4;
/** Animation duration in ms */
const ANIMATION_DURATION = 300;

/**
 * Skeleton card for loading state.
 */
function FundCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-border-light",
        "p-4 min-w-[200px] max-w-[280px] w-full flex-shrink-0",
        "animate-pulse"
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="absolute top-3 right-3 w-12 h-5 bg-background-sidebar rounded-lg" />
      <div className="h-4 bg-background-sidebar rounded w-3/4 mb-2" />
      <div className="h-4 bg-background-sidebar rounded w-1/2 mb-1" />
      <div className="h-3 bg-background-sidebar rounded w-2/3 mb-3" />
      <div className="flex items-center justify-between">
        <div className="h-5 bg-background-sidebar rounded w-16" />
        <div className="h-7 bg-background-sidebar rounded w-20" />
      </div>
    </div>
  );
}

/**
 * Netflix-style carousel with CSS transform for smooth infinite scrolling.
 */
export function FundCardsRow({
  title,
  funds,
  isLoading = false,
  onFundClick,
  emptyMessage,
  className,
}: FundCardsRowProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [translateX, setTranslateX] = useState(0);

  // Create extended array with clones for infinite effect
  const extendedFunds = useMemo(() => {
    if (funds.length === 0) return [];
    if (funds.length <= CLONE_COUNT) return funds;

    const startClones = funds.slice(-CLONE_COUNT);
    const endClones = funds.slice(0, CLONE_COUNT);

    return [...startClones, ...funds, ...endClones];
  }, [funds]);

  // Where real content starts in the extended array
  const realStartIndex = funds.length > CLONE_COUNT ? CLONE_COUNT : 0;

  // Calculate visible cards
  const getVisibleCards = useCallback(() => {
    if (typeof window === 'undefined') return 4;
    const containerWidth = window.innerWidth - 300; // Approximate
    return Math.floor(containerWidth / CARD_WIDTH);
  }, []);

  // Initialize position
  useEffect(() => {
    if (funds.length > CLONE_COUNT) {
      setTranslateX(-realStartIndex * CARD_WIDTH);
      setCurrentIndex(0);
    }
  }, [funds.length, realStartIndex]);

  // Handle transition end for infinite loop
  const handleTransitionEnd = useCallback(() => {
    setIsAnimating(false);

    // Check if we need to jump to create infinite effect
    if (currentIndex >= funds.length) {
      // We're at end clones, jump to start
      const newIndex = currentIndex % funds.length;
      setCurrentIndex(newIndex);
      setTranslateX(-(realStartIndex + newIndex) * CARD_WIDTH);
    } else if (currentIndex < 0) {
      // We're at start clones, jump to end
      const newIndex = funds.length + currentIndex;
      setCurrentIndex(newIndex);
      setTranslateX(-(realStartIndex + newIndex) * CARD_WIDTH);
    }
  }, [currentIndex, funds.length, realStartIndex]);

  // Navigate to next card
  const handleNext = useCallback(() => {
    if (isAnimating || funds.length <= CLONE_COUNT) return;

    setIsAnimating(true);
    const newIndex = currentIndex + 1;
    setCurrentIndex(newIndex);
    setTranslateX(-(realStartIndex + newIndex) * CARD_WIDTH);
  }, [currentIndex, funds.length, realStartIndex, isAnimating]);

  // Navigate to previous card
  const handlePrevious = useCallback(() => {
    if (isAnimating || funds.length <= CLONE_COUNT) return;

    setIsAnimating(true);
    const newIndex = currentIndex - 1;
    setCurrentIndex(newIndex);
    setTranslateX(-(realStartIndex + newIndex) * CARD_WIDTH);
  }, [currentIndex, funds.length, realStartIndex, isAnimating]);

  // Loading state
  if (isLoading) {
    return (
      <div className={cn("space-y-3", className)}>
        <h2 className="text-sm font-medium text-text-secondary">{title}</h2>
        <div className="overflow-hidden">
          <div className="flex gap-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <FundCardSkeleton key={index} delay={index * 50} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Empty state
  if (funds.length === 0 && emptyMessage) {
    return (
      <div className={cn("space-y-3", className)}>
        <h2 className="text-sm font-medium text-text-secondary">{title}</h2>
        <div className="py-6 text-center text-sm text-text-muted">
          {emptyMessage}
        </div>
      </div>
    );
  }

  if (funds.length === 0) {
    return null;
  }

  const showArrows = funds.length > getVisibleCards();

  return (
    <div className={cn("space-y-3", className)}>
      <h2 className="text-sm font-medium text-text-secondary">{title}</h2>

      <div
        className="relative group"
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        role="region"
        aria-label={`Carrusel de ${title}`}
      >
        {/* Left Arrow */}
        {showArrows && (
          <button
            onClick={handlePrevious}
            disabled={isAnimating}
            className={cn(
              "absolute left-0 top-1/2 -translate-y-1/2 z-20",
              "w-10 h-10 rounded-full",
              "bg-white/95 backdrop-blur-sm shadow-elevated border border-border-light",
              "flex items-center justify-center",
              "text-text-secondary hover:text-text-primary hover:bg-white",
              "transition-all duration-200",
              "focus:outline-none focus:ring-2 focus:ring-primary/20",
              isHovering ? "opacity-100 -translate-x-1/2" : "opacity-0 translate-x-2",
              "disabled:opacity-50 disabled:cursor-not-allowed"
            )}
            aria-label="Ver fondos anteriores"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Right Arrow */}
        {showArrows && (
          <button
            onClick={handleNext}
            disabled={isAnimating}
            className={cn(
              "absolute right-0 top-1/2 -translate-y-1/2 z-20",
              "w-10 h-10 rounded-full",
              "bg-white/95 backdrop-blur-sm shadow-elevated border border-border-light",
              "flex items-center justify-center",
              "text-text-secondary hover:text-text-primary hover:bg-white",
              "transition-all duration-200",
              "focus:outline-none focus:ring-2 focus:ring-primary/20",
              isHovering ? "opacity-100 translate-x-1/2" : "opacity-0 -translate-x-2",
              "disabled:opacity-50 disabled:cursor-not-allowed"
            )}
            aria-label="Ver más fondos"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        {/* Carousel viewport */}
        <div className="overflow-hidden">
          {/* Sliding track */}
          <div
            ref={trackRef}
            className="flex gap-4"
            style={{
              transform: `translateX(${translateX}px)`,
              transition: isAnimating ? `transform ${ANIMATION_DURATION}ms ease-out` : 'none',
            }}
            onTransitionEnd={handleTransitionEnd}
          >
            {extendedFunds.map((fund, index) => (
              <FundCard
                key={`${fund.id}-${index}`}
                fund={fund}
                onClick={() => onFundClick?.(fund)}
                animationDelay={0}
                className="flex-shrink-0"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
