"use client";

import React from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { SearchBar } from "@/components/search/SearchBar";
import { AISuggestions } from "@/components/search/AISuggestions";
import { AIMessageBox } from "@/components/search/AIMessageBox";
import { QuickFilters } from "@/components/search/QuickFilters";
import { ActiveFilters } from "@/components/search/ActiveFilters";
import { DataTable } from "@/components/table/DataTable";
// Old complex QueryBuilder - disabled in favor of SimpleFiltersModal
// import { QueryBuilder } from "@/components/filters/query-builder";
import { SimpleFiltersModal } from "@/components/filters/SimpleFiltersModal";
import { TooltipProvider } from "@/components/ui/tooltip";
import { HomeState } from "@/components/home";
import { useHomeState } from "@/lib/hooks";
import { useSearchStore } from "@/lib/store";

export default function SearchPage() {
  const isHomeState = useHomeState();
  const userQuery = useSearchStore((state) => state.userQuery);
  const isLoading = useSearchStore((state) => state.isLoading);
  const hasAISearch = userQuery !== null || isLoading;

  return (
    <TooltipProvider delayDuration={300}>
      <MainLayout>
        <div className="p-6 lg:p-8 space-y-6">
          {/* HOME STATE: Show AI suggestions before search bar */}
          {isHomeState && <AISuggestions />}

          {/* AI SEARCH STATE: Show AI response box (query + response) BEFORE search bar */}
          {hasAISearch && <AIMessageBox />}

          {/* Search Bar - always visible */}
          <SearchBar />

          {/* Home State (cards) - shown only in home state, before filters */}
          {isHomeState && <HomeState />}

          {/* All Instruments Section - with title in home state */}
          <div className="space-y-3">
            {isHomeState && (
              <h2 className="text-sm font-medium text-text-secondary">
                Todos los instrumentos
              </h2>
            )}

            {/* Quick Filters */}
            <QuickFilters />

            {/* Active Filters - only when not in home state */}
            {!isHomeState && <ActiveFilters />}

            {/* Data Table - always shown */}
            <DataTable />
          </div>
        </div>

        {/* Advanced Filters Modal - Using simplified version */}
        <SimpleFiltersModal />
      </MainLayout>
    </TooltipProvider>
  );
}
