"use client";

import React, { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { FundCard } from "./FundCard";
import { useIsMobile } from "@/lib/hooks";
import type { FundCardData } from "@/types/api";
import { useTranslation } from "@/lib/i18n";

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
/** Mobile card width including gap (280px card + 16px gap) - same as desktop for consistent calculations */
const MOBILE_CARD_WIDTH = 296;
/** Number of clones on each side for infinite effect */
const CLONE_COUNT = 4;
/** Animation duration in ms */
const ANIMATION_DURATION = 300;
/** Minimum swipe distance to trigger navigation */
const SWIPE_THRESHOLD = 50;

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
  const { t } = useTranslation();
  const trackRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [translateX, setTranslateX] = useState(0);

  // Mobile detection
  const isMobile = useIsMobile();

  // Touch/swipe state
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // Get card width based on viewport
  const cardWidth = isMobile ? MOBILE_CARD_WIDTH : CARD_WIDTH;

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
    if (isMobile) return 1.2; // Show 1 card + peek of next
    const containerWidth = window.innerWidth - 300; // Approximate
    return Math.floor(containerWidth / cardWidth);
  }, [isMobile, cardWidth]);

  // Initialize position
  useEffect(() => {
    if (funds.length > CLONE_COUNT) {
      setTranslateX(-realStartIndex * cardWidth);
      setCurrentIndex(0);
    }
  }, [funds.length, realStartIndex, cardWidth]);

  // Handle transition end for infinite loop
  const handleTransitionEnd = useCallback(() => {
    // Check if we need to jump to create infinite effect
    if (currentIndex >= funds.length) {
      // We're at end clones, jump to start
      const newIndex = currentIndex % funds.length;
      // First disable animation, then wait for browser to apply transition:none before moving
      setIsAnimating(false);
      // Double rAF ensures the DOM has transition:none applied before we change position
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setCurrentIndex(newIndex);
          setTranslateX(-(realStartIndex + newIndex) * cardWidth);
        });
      });
    } else if (currentIndex < 0) {
      // We're at start clones, jump to end
      const newIndex = funds.length + currentIndex;
      setIsAnimating(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setCurrentIndex(newIndex);
          setTranslateX(-(realStartIndex + newIndex) * cardWidth);
        });
      });
    } else {
      setIsAnimating(false);
    }
  }, [currentIndex, funds.length, realStartIndex, cardWidth]);

  // Navigate to next card
  const handleNext = useCallback(() => {
    if (isAnimating || funds.length <= CLONE_COUNT) return;

    setIsAnimating(true);
    const newIndex = currentIndex + 1;
    setCurrentIndex(newIndex);
    setTranslateX(-(realStartIndex + newIndex) * cardWidth);
  }, [currentIndex, funds.length, realStartIndex, isAnimating, cardWidth]);

  // Navigate to previous card
  const handlePrevious = useCallback(() => {
    if (isAnimating || funds.length <= CLONE_COUNT) return;

    setIsAnimating(true);
    const newIndex = currentIndex - 1;
    setCurrentIndex(newIndex);
    setTranslateX(-(realStartIndex + newIndex) * cardWidth);
  }, [currentIndex, funds.length, realStartIndex, isAnimating, cardWidth]);

  // Navigate to specific page (for dots)
  const goToPage = useCallback((pageIndex: number) => {
    if (isAnimating || funds.length <= CLONE_COUNT) return;

    setIsAnimating(true);
    setCurrentIndex(pageIndex);
    setTranslateX(-(realStartIndex + pageIndex) * cardWidth);
  }, [funds.length, realStartIndex, isAnimating, cardWidth]);

  // Touch handlers for swipe
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > SWIPE_THRESHOLD;
    const isRightSwipe = distance < -SWIPE_THRESHOLD;

    if (isLeftSwipe) {
      handleNext();
    } else if (isRightSwipe) {
      handlePrevious();
    }

    setTouchStart(null);
    setTouchEnd(null);
  }, [touchStart, touchEnd, handleNext, handlePrevious]);

  // Calculate current page for dots (normalized to actual fund count)
  const normalizedIndex = useMemo(() => {
    if (funds.length === 0) return 0;
    let idx = currentIndex % funds.length;
    if (idx < 0) idx += funds.length;
    return idx;
  }, [currentIndex, funds.length]);

  // Total pages for dots
  const totalPages = funds.length;

  // Loading state
  if (isLoading) {
    return (
      <div className={cn("space-y-4 md:space-y-5", className)}>
        <h2 className="text-base font-medium text-text-secondary">{title}</h2>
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
      <div className={cn("space-y-4 md:space-y-5", className)}>
        <h2 className="text-base font-medium text-text-secondary">{title}</h2>
        <div className="py-6 text-center text-sm text-text-muted">
          {emptyMessage}
        </div>
      </div>
    );
  }

  if (funds.length === 0) {
    return null;
  }

  const showArrows = !isMobile && funds.length > getVisibleCards();

  return (
    <div className={cn("space-y-4 md:space-y-5", className)}>
      <h2 className="text-base font-medium text-text-secondary">{title}</h2>

      <div
        className="relative group"
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        role="region"
        aria-label={title}
      >
        {/* Left Arrow - hidden on mobile */}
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
            aria-label={t("table.previous")}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Right Arrow - hidden on mobile */}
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
            aria-label={t("table.next")}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        {/* Carousel viewport */}
        <div
          className={cn(
            "overflow-hidden py-3 -my-3",
            isMobile && "-mx-4 px-4" // Peek effect on mobile
          )}
          onTouchStart={isMobile ? handleTouchStart : undefined}
          onTouchMove={isMobile ? handleTouchMove : undefined}
          onTouchEnd={isMobile ? handleTouchEnd : undefined}
        >
          {/* Sliding track */}
          <div
            ref={trackRef}
            className={cn(
              "flex gap-4",
              isMobile && "touch-pan-x"
            )}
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

        {/* Pagination dots - only on mobile */}
        {isMobile && funds.length > 1 && (
          <div className="flex justify-center gap-1.5 mt-4" role="tablist">
            {Array.from({ length: Math.min(totalPages, 7) }).map((_, i) => {
              // For many pages, show: first, ..., current-1, current, current+1, ..., last
              let pageIndex = i;
              if (totalPages > 7) {
                if (i === 0) pageIndex = 0;
                else if (i === 6) pageIndex = totalPages - 1;
                else if (normalizedIndex <= 2) pageIndex = i;
                else if (normalizedIndex >= totalPages - 3) pageIndex = totalPages - 7 + i;
                else pageIndex = normalizedIndex - 3 + i;
              }

              const isActive = pageIndex === normalizedIndex;

              return (
                <button
                  key={pageIndex}
                  onClick={() => goToPage(pageIndex)}
                  disabled={isAnimating}
                  className={cn(
                    "transition-all duration-200 rounded-full",
                    isActive
                      ? "w-6 h-2 bg-primary"
                      : "w-2 h-2 bg-border-medium hover:bg-text-muted"
                  )}
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${pageIndex + 1} / ${totalPages}`}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
