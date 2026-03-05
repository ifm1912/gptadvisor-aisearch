"use client";

import React from "react";
import { X, SlidersHorizontal, ChevronDown, ChevronUp, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSearchStore } from "@/lib/store";
import { isFilterGroup } from "@/lib/utils";
import { getAllFilters } from "@/components/filters/filter-config";
import { generateFilterDisplayLabel } from "@/components/filters/filter-types";
import { useTranslation } from "@/lib/i18n";
import type { FilterCondition, FilterGroup, SortCriteria } from "@/types";

interface ActiveFiltersProps {
  className?: string;
  /** Whether the filters panel is expanded (for AI mode) */
  filtersOpen?: boolean;
  /** Callback to toggle the filters panel (for AI mode) */
  onToggleFilters?: () => void;
}

// ID prefix for search text filters (managed by SearchBar, not shown here)
const SEARCH_TEXT_GROUP_ID = "search_text_group";

// Cache filter definitions
const ALL_FILTERS = getAllFilters();

/**
 * Get the display label for a filter condition
 * Always regenerates using the centralized function to ensure consistency
 */
function getFilterLabel(filter: FilterCondition, t?: (key: string) => string): string {
  // Always generate label using centralized function for consistency
  return generateFilterDisplayLabel(filter, ALL_FILTERS, t);
}

// Map sort column keys to human-readable labels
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

export function ActiveFilters({ className, filtersOpen, onToggleFilters }: ActiveFiltersProps) {
  const { t } = useTranslation();
  const { querySpec, removeFilter, clearAllFilters } = useSearchStore();

  // Flatten all filter conditions from the filter tree
  // Excludes the search text group and its children (those are shown in the search bar)
  const getAllConditions = (
    group: FilterGroup
  ): FilterCondition[] => {
    const conditions: FilterCondition[] = [];

    for (const child of group.children) {
      // Skip any item that belongs to the search text group
      if (child.id?.startsWith(SEARCH_TEXT_GROUP_ID)) {
        continue;
      }

      if (isFilterGroup(child)) {
        conditions.push(...getAllConditions(child as FilterGroup));
      } else {
        conditions.push(child as FilterCondition);
      }
    }

    return conditions;
  };

  const activeFilters = getAllConditions(querySpec.filters);
  const hasFilters = activeFilters.length > 0;
  const hasToggle = onToggleFilters !== undefined;

  // Show sort badges only for non-default sorts (exclude focus_list which is implicit)
  const activeSorts = querySpec.sort.filter(s => s.column !== "focus_list");
  const isDefaultSort = activeSorts.length === 1 && activeSorts[0].column === "ytd_rate_of_return" && activeSorts[0].direction === "DESC";
  const showSorts = activeSorts.length > 0 && !isDefaultSort;

  // If no filters, no sorts, and no toggle, don't render anything
  if (!hasFilters && !showSorts && !hasToggle) {
    return null;
  }

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center flex-wrap gap-2">
        {/* Filter pills */}
        {hasFilters && (
          <>
            {activeFilters.map((filter) => (
              <Badge
                key={filter.id}
                variant="filter"
                className="animate-scale-in pr-1"
              >
                <span>{getFilterLabel(filter, t as (k: string) => string)}</span>
                <button
                  onClick={() => removeFilter(filter.id)}
                  className={cn(
                    "ml-1 p-0.5 rounded hover:bg-primary/20",
                    "transition-colors duration-150"
                  )}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}

            {/* Clear all button - right next to pills */}
            <Button
              variant="link"
              size="sm"
              onClick={clearAllFilters}
              className="text-text-muted hover:text-primary h-auto p-0"
            >
              {t("filters.clearAllFilters")}
            </Button>
          </>
        )}

        {/* Sort indicator — right-aligned, plain text */}
        {showSorts && (
          <span className={cn("inline-flex items-center gap-1.5 text-xs text-text-muted whitespace-nowrap", !hasToggle && "ml-auto")}>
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

        {/* Filters toggle button (AI mode only) */}
        {hasToggle && (
          <button
            onClick={onToggleFilters}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-lg",
              "text-xs font-medium",
              "transition-all duration-200",
              "whitespace-nowrap ml-auto",
              filtersOpen
                ? "bg-gray-200 text-text-primary"
                : "text-text-secondary hover:bg-gray-100 hover:text-text-primary"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t("filters.title")}</span>
            {filtersOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
