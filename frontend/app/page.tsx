"use client";

import React, { useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { SearchBar } from "@/components/search/SearchBar";
import { AISuggestions } from "@/components/search/AISuggestions";
import { AISearchPanel } from "@/components/search/AISearchPanel";
import { QuickFilters } from "@/components/search/QuickFilters";
import { ActiveFilters } from "@/components/search/ActiveFilters";
import { DataTable } from "@/components/table/DataTable";
import { SimpleFiltersModal } from "@/components/filters/SimpleFiltersModal";
import { ProductDetailModal } from "@/components/product";
import { TooltipProvider } from "@/components/ui/tooltip";
import { HomeState } from "@/components/home";
import { useHomeState, useIsMobile } from "@/lib/hooks";
import { useSearchStore } from "@/lib/store";

export default function SearchPage() {
  const isHomeState = useHomeState();
  const userQuery = useSearchStore((state) => state.userQuery);
  const isLoading = useSearchStore((state) => state.isLoading);
  const conversationHistory = useSearchStore((state) => state.conversationHistory);
  const selectedFundId = useSearchStore((state) => state.selectedFundId);
  const setSelectedFundId = useSearchStore((state) => state.setSelectedFundId);
  const isMobile = useIsMobile();

  const hasAISearch = userQuery !== null || isLoading || conversationHistory.length > 0;
  const [filtersOpen, setFiltersOpen] = useState(false);

  return (
    <TooltipProvider delayDuration={300}>
      <MainLayout>
        <div className="p-5 md:p-8 lg:p-10 space-y-4 md:space-y-6">
          {hasAISearch ? (
            <>
              {/* AI MODE */}
              <AISearchPanel />

              <div className="space-y-3">
                {/* Active Filters with toggle button - always visible */}
                <ActiveFilters
                  filtersOpen={filtersOpen}
                  onToggleFilters={() => setFiltersOpen(!filtersOpen)}
                />

                {/* QuickFilters - expandable via the toggle in ActiveFilters */}
                {filtersOpen && (
                  <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                    <QuickFilters />
                  </div>
                )}

                <DataTable />
              </div>
            </>
          ) : (
            <>
              {/* NORMAL MODE */}
              {isMobile ? (
                <>
                  <SearchBar />
                  {isHomeState && <AISuggestions />}
                </>
              ) : (
                <>
                  {isHomeState && <AISuggestions />}
                  <SearchBar />
                </>
              )}

              {isHomeState && <HomeState />}

              <div className="space-y-3">
                {isHomeState && (
                  <h2 className="text-sm font-medium text-text-secondary">
                    Todos los instrumentos
                  </h2>
                )}
                <QuickFilters />
                {!isHomeState && <ActiveFilters />}
                <DataTable />
              </div>
            </>
          )}
        </div>

        <SimpleFiltersModal />

        <ProductDetailModal
          fundId={selectedFundId}
          onClose={() => setSelectedFundId(null)}
        />
      </MainLayout>
    </TooltipProvider>
  );
}
