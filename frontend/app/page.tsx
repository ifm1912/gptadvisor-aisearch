"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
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
                {/* Collapsible Filters */}
                <div>
                  <button
                    onClick={() => setFiltersOpen(!filtersOpen)}
                    className={cn(
                      "flex items-center gap-1.5 text-sm text-text-muted",
                      "hover:text-text-primary transition-colors duration-150"
                    )}
                  >
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform duration-200",
                        filtersOpen && "rotate-180"
                      )}
                    />
                    Filtros
                  </button>

                  {filtersOpen && (
                    <div className="mt-2 space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
                      <QuickFilters />
                      <ActiveFilters />
                    </div>
                  )}
                </div>

                {/* Active Filters chips - always visible when filters exist */}
                {!filtersOpen && <ActiveFilters />}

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
