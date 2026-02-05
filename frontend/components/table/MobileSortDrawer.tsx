"use client";

import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import type { SortCriteria } from "@/types";

interface SortOption {
  column: string;
  label: string;
}

const sortOptions: SortOption[] = [
  { column: "name", label: "Nombre" },
  { column: "product_type", label: "Tipo de Producto" },
  { column: "asset_type", label: "Categoría" },
  { column: "market", label: "Mercado" },
  { column: "total_expense_ratio", label: "TER" },
  { column: "ytd_rate_of_return", label: "YTD" },
  { column: "rate_1y", label: "1 Año" },
  { column: "rate_3ya", label: "3 Años" },
];

interface MobileSortDrawerProps {
  currentSort: SortCriteria | null;
  onSortChange: (column: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isRelevanceMode?: boolean;
}

export function MobileSortDrawer({
  currentSort,
  onSortChange,
  open,
  onOpenChange,
  isRelevanceMode = false,
}: MobileSortDrawerProps) {
  const handleSelect = (column: string) => {
    onSortChange(column);
    onOpenChange(false);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85vh]">
        <DrawerHeader className="text-left border-b border-border-light pb-4">
          <DrawerTitle>Ordenar por</DrawerTitle>
        </DrawerHeader>

        <div className="px-4 py-2 overflow-y-auto">
          {/* Relevance option - only shown when search is active */}
          {isRelevanceMode && (
            <div
              className={cn(
                "w-full flex items-center justify-between",
                "px-3 py-3.5 rounded-xl",
                "text-left text-base",
                "bg-primary-light text-primary font-medium"
              )}
            >
              <span>Relevancia</span>
              <Check className="h-5 w-5 text-primary" />
            </div>
          )}

          {sortOptions.map((option) => {
            const isSelected = !isRelevanceMode && currentSort?.column === option.column;
            const direction = isSelected ? currentSort?.direction : null;

            return (
              <button
                key={option.column}
                className={cn(
                  "w-full flex items-center justify-between",
                  "px-3 py-3.5 rounded-xl",
                  "text-left text-base",
                  "transition-all duration-150",
                  "active:scale-[0.98]",
                  isSelected
                    ? "bg-primary-light text-primary font-medium"
                    : "text-text-primary hover:bg-background-sidebar"
                )}
                onClick={() => handleSelect(option.column)}
              >
                <span>{option.label}</span>
                <div className="flex items-center gap-2">
                  {isSelected && direction && (
                    <span className="text-sm text-primary">
                      {direction === "ASC" ? "↑" : "↓"}
                    </span>
                  )}
                  {isSelected && (
                    <Check className="h-5 w-5 text-primary" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Safe area padding for iOS */}
        <div className="h-6" />
      </DrawerContent>
    </Drawer>
  );
}
