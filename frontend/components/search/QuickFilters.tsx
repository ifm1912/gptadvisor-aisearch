"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { useSearchStore, quickFilters } from "@/lib/store";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface QuickFiltersProps {
  className?: string;
}

export function QuickFilters({ className }: QuickFiltersProps) {
  const { activeQuickFilters, toggleQuickFilter } = useSearchStore();

  return (
    <div className={cn("w-full", className)}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-sm font-medium text-text-secondary">
          Filtros rápidos
        </span>
      </div>

      {/* Scrollable Filters */}
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-2 pb-2">
          {quickFilters.map((filter) => {
            const isActive = activeQuickFilters.includes(filter.id);
            return (
              <button
                key={filter.id}
                onClick={() => toggleQuickFilter(filter.id)}
                className={cn(
                  "px-3 py-1.5 rounded-lg",
                  "text-sm font-medium whitespace-nowrap",
                  "border transition-all duration-200",
                  "active:scale-95",
                  isActive
                    ? "bg-primary-light border-primary text-primary shadow-soft"
                    : "bg-white border-border-medium text-text-secondary hover:border-primary hover:text-primary"
                )}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" className="h-2" />
      </ScrollArea>
    </div>
  );
}
