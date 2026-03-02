"use client";

import React, { useState } from "react";
import { SearchBar } from "@/components/search/SearchBar";
import { AISuggestions } from "@/components/search/AISuggestions";
import { AISearchPanel } from "@/components/search/AISearchPanel";
import { QuickFilters } from "@/components/search/QuickFilters";
import { ActiveFilters } from "@/components/search/ActiveFilters";
import { DataTable } from "@/components/table/DataTable";
import { SimpleFiltersModal } from "@/components/filters/SimpleFiltersModal";
import { HomeState } from "@/components/home";
import { useHomeState } from "@/lib/hooks";
import { useSearchStore } from "@/lib/store";
import { useTranslation } from "@/lib/i18n";

export default function SearchPage() {
  const { t } = useTranslation();
  const isHomeState = useHomeState();
  const userQuery = useSearchStore((state) => state.userQuery);
  const isLoading = useSearchStore((state) => state.isLoading);
  const conversationHistory = useSearchStore((state) => state.conversationHistory);

  const hasAISearch = userQuery !== null || isLoading || conversationHistory.length > 0;
  const [filtersOpen, setFiltersOpen] = useState(false);

  return (
    <>
      <div className="mx-auto w-full max-w-[1280px] px-4 py-6 md:px-6 md:py-8 lg:px-8 lg:py-10 space-y-8 md:space-y-10">
        {hasAISearch ? (
          <>
            {/* AI MODE */}
            <section>
              <AISearchPanel />
            </section>

            <section className="space-y-4 md:space-y-5">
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
            </section>
          </>
        ) : (
          <>
            {/* NORMAL MODE */}
            <section className="space-y-4 md:space-y-5">
              <SearchBar />
              {isHomeState && <AISuggestions />}
            </section>

            {isHomeState && (
              <section>
                <HomeState />
              </section>
            )}

            <section className="space-y-4 md:space-y-5">
              {isHomeState && (
                <h2 className="text-sm font-medium text-text-secondary tracking-wide">
                  {t("search.explore")}
                </h2>
              )}

              {/* Active Filters with toggle button */}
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
            </section>
          </>
        )}
      </div>

      <SimpleFiltersModal />
    </>
  );
}
