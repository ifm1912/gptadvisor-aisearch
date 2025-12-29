"use client";

import React, { useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { SearchBar } from "@/components/search/SearchBar";
import { AISuggestions } from "@/components/search/AISuggestions";
import { QuickFilters } from "@/components/search/QuickFilters";
import { ActiveFilters } from "@/components/search/ActiveFilters";
import { AIMessageBox } from "@/components/search/AIMessageBox";
import { DataTable } from "@/components/table/DataTable";
import { AdvancedFiltersModal } from "@/components/filters/AdvancedFiltersModal";
import { useSearchStore } from "@/lib/store";
import { mockFunds } from "@/data/mockFunds";
import { TooltipProvider } from "@/components/ui/tooltip";

export default function SearchPage() {
  const { setFunds } = useSearchStore();

  // Initialize with mock data
  useEffect(() => {
    setFunds(mockFunds);
  }, [setFunds]);

  return (
    <TooltipProvider delayDuration={300}>
      <MainLayout>
        <div className="p-6 lg:p-8 space-y-6">
          {/* AI Suggestions */}
          <AISuggestions />

          {/* Search Bar */}
          <SearchBar />

          {/* Quick Filters */}
          <QuickFilters />

          {/* Active Filters */}
          <ActiveFilters />

          {/* AI Message Box */}
          <AIMessageBox />

          {/* Data Table */}
          <DataTable />
        </div>

        {/* Advanced Filters Modal */}
        <AdvancedFiltersModal />
      </MainLayout>
    </TooltipProvider>
  );
}
