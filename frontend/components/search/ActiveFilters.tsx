"use client";

import React from "react";
import { X, SlidersHorizontal, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSearchStore } from "@/lib/store";
import { isFilterGroup } from "@/lib/utils";
import { getAllFilters } from "@/components/filters/filter-config";
import { generateFilterDisplayLabel } from "@/components/filters/filter-types";
import { useTranslation } from "@/lib/i18n";
import type { FilterCondition, FilterGroup } from "@/types";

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
  // If a custom displayLabel is set (e.g. from AI search), use it directly
  if (filter.displayLabel) return filter.displayLabel;
  // Otherwise generate label using centralized function
  return generateFilterDisplayLabel(filter, ALL_FILTERS, t);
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


  // If no filters and no toggle, don't render anything
  if (!hasFilters && !hasToggle) {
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
