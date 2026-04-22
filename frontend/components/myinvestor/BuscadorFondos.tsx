"use client";

import React, { useCallback, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, Loader2, X, RotateCcw, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { cn, generateId } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useSearchQuery, useZeroResultsAISearch, useNLSearchStream } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";
import { useBrand } from "@/lib/brand";

import { AISearchPanel } from "@/components/search/AISearchPanel";
import { AISuggestions } from "@/components/search/AISuggestions";
import { ActiveFilters } from "@/components/search/ActiveFilters";
import { DataTable, type TableViewTab } from "@/components/table/DataTable";
import { SimpleFiltersModal } from "@/components/filters/SimpleFiltersModal";
import { RetailFiltersModal } from "@/components/filters/RetailFiltersModal";
import type { SortCriteria } from "@/types";

/* ──────────────────── Constants ──────────────────── */

const DEBOUNCE_MS = 300;

/* ──────────────────── Table View Tabs ──────────────────── */

interface ViewTabDef {
  id: TableViewTab;
  labelKey: string;
}

const VIEW_TABS: ViewTabDef[] = [
  { id: "general", labelKey: "buscador.tabGeneral" },
  { id: "rentabilidades", labelKey: "buscador.tabRentabilidades" },
  { id: "comisiones", labelKey: "buscador.tabComisiones" },
  { id: "mercado", labelKey: "buscador.tabMercado" },
  { id: "operativa", labelKey: "buscador.tabOperativa" },
  { id: "ratios", labelKey: "buscador.tabRatios" },
  { id: "otros", labelKey: "buscador.tabOtros" },
];

/* ──────────────────── Sort Labels ──────────────────── */

const SORT_COLUMN_LABELS: Record<string, string> = {
  name: "table.name",
  product_type: "table.type",
  asset_type: "table.category",
  market: "table.market",
  currency: "table.currency",
  total_expense_ratio: "table.ter",
  ytd_rate_of_return: "table.ytd",
  rate_1y: "table.1y",
  rate_3ya: "table.3y",
  rate_5ya: "table.5y",
  risk: "table.riskLevel",
  management_fee: "table.managementFee",
  performance_fee: "table.performanceFee",
  standard_deviation_1y: "table.volatility",
  sharpe_ratio_1y: "table.sharpe",
  management_company_name: "table.name",
  geography: "table.geography",
  sector_or_theme: "table.sector",
};

function getSortLabel(sort: SortCriteria, t: (key: string) => string): string {
  const key = SORT_COLUMN_LABELS[sort.column];
  return key ? t(key) : sort.column.replace(/_/g, " ");
}

/* ──────────────────── Component ──────────────────── */

export function BuscadorFondos() {
  const { t } = useTranslation();
  const { config } = useBrand();
  const router = useRouter();

  /* ── Store state ── */
  const quickSearchTerm = useSearchStore((state) => state.quickSearchTerm);
  const setQuickSearchTerm = useSearchStore((state) => state.setQuickSearchTerm);
  const clearQuickSearch = useSearchStore((state) => state.clearQuickSearch);
  const userQuery = useSearchStore((state) => state.userQuery);
  const isLoading = useSearchStore((state) => state.isLoading);
  const isAIThinking = useSearchStore((state) => state.isAIThinking);
  const conversationHistory = useSearchStore((state) => state.conversationHistory);
  const searchDescription = useSearchStore((state) => state.searchDescription);
  const clearAllFilters = useSearchStore((state) => state.clearAllFilters);

  const querySpec = useSearchStore((state) => state.querySpec);

  const hasAISearch = userQuery !== null || isLoading || conversationHistory.length > 0;

  // Sort indicator data
  const activeSorts = querySpec.sort.filter(s => s.column !== "focus_list");
  const isDefaultSort = activeSorts.length === 1 && activeSorts[0].column === "ytd_rate_of_return" && activeSorts[0].direction === "DESC";
  const showSorts = activeSorts.length > 0 && !isDefaultSort;

  /* ── Search hooks ── */
  const { data, isPending } = useSearchQuery();
  const { hasZeroResults, canTriggerAISearch, triggerAISearch, isAISearching } =
    useZeroResultsAISearch();
  const { searchNL } = useNLSearchStream(config.metadata.locale);

  /* ── Local state ── */
  const [inputValue, setInputValue] = useState(quickSearchTerm);
  const [pendingAISearch, setPendingAISearch] = useState(false);
  const [activeViewTab, setActiveViewTab] = useState<TableViewTab>("general");
  const [retailFiltersOpen, setRetailFiltersOpen] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  const handleNewSearch = useCallback(() => {
    if (isNavigating) return;
    setIsNavigating(true);
    router.push(`/explorar/fondos/s/${generateId()}`);
  }, [isNavigating, router]);

  const totalCount = data?.pagination?.totalCount ?? 0;

  // Sync local input with store
  useEffect(() => {
    setInputValue(quickSearchTerm);
  }, [quickSearchTerm]);

  // Debounce the store update
  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputValue !== quickSearchTerm) {
        setQuickSearchTerm(inputValue);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [inputValue, quickSearchTerm, setQuickSearchTerm]);

  // AI search trigger on zero results
  useEffect(() => {
    if (pendingAISearch && hasZeroResults && canTriggerAISearch) {
      triggerAISearch(inputValue);
      setPendingAISearch(false);
    } else if (pendingAISearch && !isPending && !hasZeroResults) {
      setPendingAISearch(false);
    }
  }, [pendingAISearch, hasZeroResults, canTriggerAISearch, isPending, inputValue, triggerAISearch]);

  /* ── Handlers ── */
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setInputValue(e.target.value);
    },
    []
  );

  const handleClear = useCallback(() => {
    setInputValue("");
    clearQuickSearch();
  }, [clearQuickSearch]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      const trimmed = inputValue.trim();
      if (!trimmed) return;

      // Heuristic: if the text has 2+ words and doesn't look like an ISIN, treat as NL query
      const words = trimmed.split(/\s+/);
      const looksLikeISIN = /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/i.test(trimmed);

      if (words.length >= 2 && !looksLikeISIN) {
        // Natural language search
        searchNL(trimmed);
      } else {
        // Quick search
        if (inputValue !== quickSearchTerm) {
          setQuickSearchTerm(inputValue);
        }
        if (trimmed.length >= 2) {
          setPendingAISearch(true);
        }
      }
    },
    [inputValue, quickSearchTerm, setQuickSearchTerm, searchNL]
  );

  return (
    <>
      <div className="space-y-5">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-sm">
          <Link
            href="/explorar"
            className="text-[#1a3bdf] font-medium hover:underline flex items-center gap-1"
          >
            {t("buscador.breadcrumbProductos")}
          </Link>
          <span className="text-gray-400">·</span>
          <span className="text-gray-600">
            {t("buscador.breadcrumbBuscador")}
          </span>
        </nav>

        {/* Title */}
        <h2 className="text-2xl font-bold text-gray-900">
          {t("buscador.title")}
        </h2>

        {/* Search row */}
        <div className="flex items-center gap-4">
          {hasAISearch ? (
            /* ── AI active: static bar showing user query ── */
            <div className="flex-1 max-w-[600px]">
              <div
                className={cn(
                  "flex items-center gap-3",
                  "h-12 px-4",
                  "bg-gray-100 rounded-xl",
                  "border border-gray-200",
                  "transition-all duration-300"
                )}
              >
                <Search className="h-4 w-4 text-gray-500 flex-shrink-0" />
                <p className="flex-1 min-w-0 text-sm truncate" title={searchDescription || userQuery || ""}>
                  <span className="font-medium text-gray-900">
                    {searchDescription || (userQuery ? `"${userQuery}"` : "")}
                  </span>
                </p>
                <button
                  onClick={handleNewSearch}
                  className={cn(
                    "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg",
                    "text-xs font-medium text-gray-500",
                    "hover:bg-gray-200 hover:text-gray-700 transition-colors",
                    "whitespace-nowrap"
                  )}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{t("search.newSearch")}</span>
                </button>
              </div>
            </div>
          ) : (
            /* ── Normal: editable search input ── */
            <form onSubmit={handleSubmit} className="flex-1 max-w-[600px]">
              <div
                className={cn(
                  "relative flex items-center",
                  "h-12 px-4",
                  "bg-white rounded-xl",
                  "border border-gray-200",
                  "transition-all duration-200",
                  "focus-within:border-[#1a3bdf] focus-within:ring-2 focus-within:ring-[#1a3bdf]/10"
                )}
              >
                <input
                  type="text"
                  value={inputValue}
                  onChange={handleInputChange}
                  placeholder={t("buscador.searchPlaceholder")}
                  className={cn(
                    "flex-1 h-full bg-transparent",
                    "text-sm text-gray-900 placeholder:text-gray-400",
                    "outline-none border-none"
                  )}
                />

                {/* Clear button */}
                {inputValue && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="h-7 w-7 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 mr-1"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {/* Search / loading icon */}
                {isPending ? (
                  <Loader2 className="h-5 w-5 text-gray-400 animate-spin flex-shrink-0" />
                ) : (
                  <button type="submit" className="flex-shrink-0">
                    <Search className="h-5 w-5 text-gray-400 hover:text-gray-600 transition-colors" />
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Filters button */}
          <button
            onClick={() => setRetailFiltersOpen(true)}
            className={cn(
              "flex items-center gap-2 px-3 py-2.5 rounded-lg",
              "text-sm font-medium text-[#1a3bdf]",
              "hover:bg-blue-50 transition-colors",
              "whitespace-nowrap"
            )}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t("buscador.advancedFilters")}
          </button>
        </div>

        {/* AI Suggestions (when no AI search active) */}
        {!hasAISearch && !quickSearchTerm && (
          <AISuggestions />
        )}

        {/* AI Search Panel (when AI search is active) */}
        {hasAISearch && (
          <section>
            <AISearchPanel />
          </section>
        )}

        {/* Active filters bar */}
        <ActiveFilters />

        <hr className="border-gray-100" />

        {/* Results count + Sort */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-3">
            <span className="text-gray-500">
              {t("buscador.searchResult")}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-gray-100 text-sm font-semibold text-gray-900">
              {totalCount.toLocaleString()} {t("buscador.funds")}
            </span>
          </div>

          {showSorts && (
            <span className="inline-flex items-center gap-1.5 text-xs text-text-muted whitespace-nowrap">
              <ArrowUpDown className="h-3 w-3 flex-shrink-0" />
              {activeSorts.map((sort, i) => (
                <span key={`sort-${sort.column}-${i}`} className="inline-flex items-center gap-0.5">
                  {i > 0 && <span className="text-border-medium">,</span>}
                  {sort.direction === "ASC" ? (
                    <ArrowUp className="h-3 w-3" />
                  ) : (
                    <ArrowDown className="h-3 w-3" />
                  )}
                  {getSortLabel(sort, t as (k: string) => string)}
                </span>
              ))}
            </span>
          )}
        </div>

        {/* View tabs */}
        <div className="relative">
          <div className="flex items-center gap-4 md:gap-6 border-b border-gray-100 overflow-x-auto scrollbar-hide">
            {VIEW_TABS.map(({ id, labelKey }) => {
              const isActive = activeViewTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveViewTab(id)}
                  className={cn(
                    "relative pb-3 text-sm font-medium transition-colors whitespace-nowrap",
                    isActive
                      ? "text-[#1a3bdf]"
                      : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  {t(labelKey as any)}
                  {isActive && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#1a3bdf]" />
                  )}
                </button>
              );
            })}
          </div>
          <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent pointer-events-none md:hidden" />
        </div>

        {/* Data Table */}
        <DataTable viewTab={activeViewTab} />
      </div>

      {/* Retail filters modal */}
      <RetailFiltersModal open={retailFiltersOpen} onOpenChange={setRetailFiltersOpen} />

      {/* SimpleFiltersModal (reads open state from store) */}
      <SimpleFiltersModal />
    </>
  );
}
