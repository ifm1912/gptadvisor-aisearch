"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { FundCardsRow } from "./FundCardsRow";
import {
  useRecentlyViewed,
  useFeaturedFunds,
  useRecentlyViewedFunds,
} from "@/lib/hooks";
import { useSearchStore } from "@/lib/store";
import type { FundCardData } from "@/types/api";

interface HomeStateProps {
  /** Additional CSS classes */
  className?: string;
}

/**
 * Home state container - displays when no search/filters are active.
 *
 * Shows two sections:
 * 1. Recently viewed funds (from localStorage)
 * 2. Featured/popular funds (from backend config)
 */
export function HomeState({ className }: HomeStateProps) {
  // Recently viewed state from localStorage
  const { fundIds: recentFundIds, isLoaded, addFund } = useRecentlyViewed();
  const { setSelectedFundId } = useSearchStore();

  // Fetch recently viewed funds from API
  const {
    data: recentData,
    isLoading: isLoadingRecent,
  } = useRecentlyViewedFunds(recentFundIds, isLoaded);

  // Fetch featured funds from API
  const {
    data: featuredData,
    isLoading: isLoadingFeatured,
  } = useFeaturedFunds();

  // Handler for when a fund card is clicked
  const handleFundClick = (fund: FundCardData) => {
    // Track in recently viewed
    addFund(fund.id);
    // Open product detail modal
    setSelectedFundId(fund.id);
  };

  return (
    <div className={cn("space-y-8", className)}>
      {/* Recently Viewed Section */}
      {(isLoaded && recentFundIds.length > 0) && (
        <FundCardsRow
          title="Instrumentos vistos recientemente"
          funds={recentData?.funds || []}
          isLoading={isLoadingRecent}
          onFundClick={handleFundClick}
        />
      )}

      {/* Featured Funds Section */}
      <FundCardsRow
        title="Instrumentos destacados"
        funds={featuredData?.funds || []}
        isLoading={isLoadingFeatured}
        onFundClick={handleFundClick}
        emptyMessage="No hay instrumentos destacados configurados"
      />
    </div>
  );
}
