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

export default function SearchPage() {
  const isHomeState = useHomeState();

  return (
    <TooltipProvider delayDuration={300}>
      <MainLayout>
        <div className="p-6 lg:p-8 space-y-6">
          {/* AI Suggestions - shown only in home state */}
          {isHomeState && <AISuggestions />}

          {/* Search Bar */}
          <SearchBar />

          {/* AI Message Box (shown after NL search) */}
          <AIMessageBox />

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

            {/* Active Filters */}
            <ActiveFilters />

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
