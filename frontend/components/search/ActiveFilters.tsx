"use client";

import React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSearchStore } from "@/lib/store";
import { isFilterGroup } from "@/lib/utils";
import type { FilterCondition, FilterGroup } from "@/types";

interface ActiveFiltersProps {
  className?: string;
}

export function ActiveFilters({ className }: ActiveFiltersProps) {
  const { querySpec, removeFilter, clearAllFilters } = useSearchStore();

  // Flatten all filter conditions from the filter tree
  const getAllConditions = (
    group: FilterGroup
  ): FilterCondition[] => {
    const conditions: FilterCondition[] = [];

    for (const child of group.children) {
      if (isFilterGroup(child)) {
        conditions.push(...getAllConditions(child as FilterGroup));
      } else {
        conditions.push(child as FilterCondition);
      }
    }

    return conditions;
  };

  const activeFilters = getAllConditions(querySpec.filters);

  if (activeFilters.length === 0) {
    return null;
  }

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center flex-wrap gap-2">
        <span className="text-sm text-text-secondary mr-1">
          Filtros activos:
        </span>

        {activeFilters.map((filter) => (
          <Badge
            key={filter.id}
            variant="filter"
            className="animate-scale-in pr-1"
          >
            <span>{filter.displayLabel}</span>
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

        <Button
          variant="link"
          size="sm"
          onClick={clearAllFilters}
          className="text-text-muted hover:text-primary h-auto p-0 ml-2"
        >
          Limpiar todos
        </Button>
      </div>
    </div>
  );
}
