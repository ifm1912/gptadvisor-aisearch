"use client";

import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { FundCardsRow } from "./FundCardsRow";
import {
  useRecentlyViewed,
  useFeaturedFunds,
  useRecentlyViewedFunds,
} from "@/lib/hooks";
import type { FundCardData } from "@/types/api";

interface HomeStateProps {
  className?: string;
}

export function HomeState({ className }: HomeStateProps) {
  const router = useRouter();
  const { fundIds: recentFundIds, isLoaded, addFund } = useRecentlyViewed();
  const { data: recentData, isLoading: isLoadingRecent } = useRecentlyViewedFunds(recentFundIds, isLoaded);
  const { data: featuredData, isLoading: isLoadingFeatured } = useFeaturedFunds();

  const handleFundClick = (fund: FundCardData) => {
    addFund(fund.id);
    router.push(`/product/${fund.id}`);
  };

  return (
    <div className={cn("space-y-10 md:space-y-12", className)}>
      {isLoaded && recentFundIds.length > 0 && (
        <FundCardsRow
          title="Vistos recientemente"
          funds={recentData?.funds || []}
          isLoading={isLoadingRecent}
          onFundClick={handleFundClick}
        />
      )}

      <FundCardsRow
        title="Inversores como tú están viendo"
        funds={featuredData?.funds || []}
        isLoading={isLoadingFeatured}
        onFundClick={handleFundClick}
        emptyMessage="No hay instrumentos destacados configurados"
      />
    </div>
  );
}
