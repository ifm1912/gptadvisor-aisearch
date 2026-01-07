"use client";

import React from "react";
import { cn } from "@/lib/utils";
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

/**
 * Skeleton card for loading state.
 */
function FundCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-border-light",
        "p-4 min-w-[200px] max-w-[280px] w-full",
        "animate-pulse"
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Badge skeleton */}
      <div className="absolute top-3 right-3 w-12 h-5 bg-background-sidebar rounded-lg" />

      {/* Title skeleton */}
      <div className="h-4 bg-background-sidebar rounded w-3/4 mb-2" />
      <div className="h-4 bg-background-sidebar rounded w-1/2 mb-1" />

      {/* Secondary text skeleton */}
      <div className="h-3 bg-background-sidebar rounded w-2/3 mb-3" />

      {/* Bottom row skeleton */}
      <div className="flex items-center justify-between">
        <div className="h-5 bg-background-sidebar rounded w-16" />
        <div className="h-7 bg-background-sidebar rounded w-20" />
      </div>
    </div>
  );
}

/**
 * Row of fund cards with a title.
 *
 * Features:
 * - Responsive grid layout (2 cards mobile, 3-4 tablet, 5 desktop)
 * - Loading skeletons
 * - Empty state message
 * - Staggered animation
 */
export function FundCardsRow({
  title,
  funds,
  isLoading = false,
  onFundClick,
  emptyMessage,
  className,
}: FundCardsRowProps) {
  // Show skeletons while loading
  if (isLoading) {
    return (
      <div className={cn("space-y-3", className)}>
        {/* Title */}
        <h2 className="text-sm font-medium text-text-secondary">{title}</h2>

        {/* Skeleton cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <FundCardSkeleton key={index} delay={index * 50} />
          ))}
        </div>
      </div>
    );
  }

  // Show empty message if no funds
  if (funds.length === 0 && emptyMessage) {
    return (
      <div className={cn("space-y-3", className)}>
        {/* Title */}
        <h2 className="text-sm font-medium text-text-secondary">{title}</h2>

        {/* Empty state */}
        <div className="py-6 text-center text-sm text-text-muted">
          {emptyMessage}
        </div>
      </div>
    );
  }

  // Don't render anything if no funds and no empty message
  if (funds.length === 0) {
    return null;
  }

  return (
    <div className={cn("space-y-3", className)}>
      {/* Title */}
      <h2 className="text-sm font-medium text-text-secondary">{title}</h2>

      {/* Fund cards grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {funds.map((fund, index) => (
          <FundCard
            key={fund.id}
            fund={fund}
            onClick={() => onFundClick?.(fund)}
            animationDelay={index * 50}
          />
        ))}
      </div>
    </div>
  );
}
