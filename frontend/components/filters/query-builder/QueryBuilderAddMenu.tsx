"use client";

import React, { useState, useMemo } from "react";
import { Search, ChevronRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useQueryBuilder } from "./QueryBuilderContext";
import { FILTER_CATEGORIES } from "../filter-config";
import type { FilterCategoryConfig, ExtendedFilterDefinition } from "../filter-types";

interface QueryBuilderAddMenuProps {
  groupId: string;
  children: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QueryBuilderAddMenu({
  groupId,
  children,
  open,
  onOpenChange,
}: QueryBuilderAddMenuProps) {
  const { addCondition } = useQueryBuilder();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Reset state when menu closes
  React.useEffect(() => {
    if (!open) {
      setSearchQuery("");
      setSelectedCategoryId(null);
    }
  }, [open]);

  // Flatten all filters for search
  const allFilters = useMemo(() => {
    const result: { filter: ExtendedFilterDefinition; categoryPath: string }[] = [];

    function traverse(cats: FilterCategoryConfig[], path: string[] = []) {
      for (const cat of cats) {
        const currentPath = [...path, cat.label];
        if (cat.filters) {
          for (const filter of cat.filters) {
            result.push({
              filter,
              categoryPath: currentPath.join(" > "),
            });
          }
        }
        if (cat.children) {
          traverse(cat.children, currentPath);
        }
      }
    }

    traverse(FILTER_CATEGORIES);
    return result;
  }, []);

  // Filter by search query
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];

    const query = searchQuery.toLowerCase();
    return allFilters.filter(
      ({ filter, categoryPath }) =>
        filter.label.toLowerCase().includes(query) ||
        (filter.labelShort && filter.labelShort.toLowerCase().includes(query)) ||
        (filter.column && filter.column.toLowerCase().includes(query)) ||
        categoryPath.toLowerCase().includes(query)
    );
  }, [searchQuery, allFilters]);

  // Get current category
  const selectedCategory = useMemo(() => {
    if (!selectedCategoryId) return null;

    function find(cats: FilterCategoryConfig[]): FilterCategoryConfig | null {
      for (const cat of cats) {
        if (cat.id === selectedCategoryId) return cat;
        if (cat.children) {
          const found = find(cat.children);
          if (found) return found;
        }
      }
      return null;
    }

    return find(FILTER_CATEGORIES);
  }, [selectedCategoryId]);

  // Handle filter selection
  const handleSelectFilter = (filter: ExtendedFilterDefinition) => {
    addCondition(groupId, filter);
    onOpenChange(false);
  };

  // Toggle category expansion
  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  // Render category with filters
  const renderCategory = (
    category: FilterCategoryConfig,
    depth: number = 0
  ) => {
    const hasChildren = category.children && category.children.length > 0;
    const hasFilters = category.filters && category.filters.length > 0;
    const isExpanded = expandedCategories.has(category.id);
    const Icon = category.icon;

    return (
      <div key={category.id} className="select-none">
        {/* Category header */}
        <button
          onClick={() => {
            if (hasChildren) {
              toggleCategory(category.id);
            } else if (hasFilters) {
              setSelectedCategoryId(category.id);
            }
          }}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 text-sm",
            "hover:bg-primary-light/50 rounded-md transition-colors",
            depth > 0 && "pl-6"
          )}
        >
          {hasChildren && (
            <ChevronRight
              className={cn(
                "h-4 w-4 text-text-muted transition-transform",
                isExpanded && "rotate-90"
              )}
            />
          )}
          {!hasChildren && <div className="w-4" />}
          <Icon className="h-4 w-4 text-text-muted" />
          <span className="text-text-primary">{category.label}</span>
          {hasFilters && (
            <span className="ml-auto text-xs text-text-muted">
              {category.filters!.length}
            </span>
          )}
        </button>

        {/* Expanded children */}
        {hasChildren && isExpanded && (
          <div className="ml-2">
            {category.children!.map((child) =>
              renderCategory(child, depth + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        className="w-80 p-0"
        align="start"
        side="bottom"
        sideOffset={4}
      >
        <div className="flex flex-col h-[400px]">
          {/* Search input */}
          <div className="p-3 border-b border-border-light">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <Input
                placeholder="Buscar filtros..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9"
                autoFocus
              />
            </div>
          </div>

          {/* Content area */}
          <ScrollArea className="flex-1">
            <div className="p-2">
              {/* Search results */}
              {searchQuery.trim() && (
                <div className="space-y-1">
                  {searchResults.length === 0 ? (
                    <div className="px-3 py-8 text-center text-sm text-text-muted">
                      No se encontraron filtros para &quot;{searchQuery}&quot;
                    </div>
                  ) : (
                    searchResults.map(({ filter, categoryPath }) => (
                      <button
                        key={filter.id}
                        onClick={() => handleSelectFilter(filter)}
                        className={cn(
                          "w-full flex flex-col items-start gap-0.5 px-3 py-2",
                          "hover:bg-primary-light rounded-md transition-colors",
                          "text-left"
                        )}
                      >
                        <span className="text-sm font-medium text-text-primary">
                          {filter.label}
                        </span>
                        <span className="text-xs text-text-muted">
                          {categoryPath}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* Category navigation (when not searching) */}
              {!searchQuery.trim() && !selectedCategory && (
                <div className="space-y-0.5">
                  {FILTER_CATEGORIES.map((cat) => renderCategory(cat))}
                </div>
              )}

              {/* Selected category filters */}
              {!searchQuery.trim() && selectedCategory && (
                <div>
                  {/* Back button */}
                  <button
                    onClick={() => setSelectedCategoryId(null)}
                    className={cn(
                      "w-full flex items-center gap-2 px-3 py-2 mb-2",
                      "text-sm text-primary hover:bg-primary-light/50",
                      "rounded-md transition-colors"
                    )}
                  >
                    <ChevronRight className="h-4 w-4 rotate-180" />
                    Volver
                  </button>

                  {/* Category title */}
                  <div className="px-3 py-1.5 text-xs font-medium text-text-muted uppercase tracking-wider">
                    {selectedCategory.label}
                  </div>

                  {/* Filter list */}
                  <div className="space-y-0.5">
                    {selectedCategory.filters?.map((filter) => (
                      <button
                        key={filter.id}
                        onClick={() => handleSelectFilter(filter)}
                        className={cn(
                          "w-full flex items-center justify-between px-3 py-2",
                          "text-sm text-text-primary",
                          "hover:bg-primary-light rounded-md transition-colors"
                        )}
                      >
                        <span>{filter.label}</span>
                        <Plus className="h-4 w-4 text-text-muted opacity-0 group-hover:opacity-100" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </PopoverContent>
    </Popover>
  );
}
