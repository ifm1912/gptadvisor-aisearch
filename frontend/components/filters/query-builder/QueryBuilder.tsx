"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Filter,
  Trash2,
  Search,
  Plus,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSearchStore } from "@/lib/store";
import type { FilterGroup } from "@/types";
import { QueryBuilderProvider, useQueryBuilder } from "./QueryBuilderContext";
import { QueryBuilderGroup } from "./QueryBuilderGroup";
import { QueryBuilderDndProvider } from "./DndComponents";
import { FILTER_CATEGORIES } from "../filter-config";
import type {
  FilterCategoryConfig,
  ExtendedFilterDefinition,
} from "../filter-types";

interface QueryBuilderProps {
  className?: string;
}

// Categories Panel (Left)
function CategoriesPanel({
  selectedCategoryId,
  onSelectCategory,
  searchQuery,
}: {
  selectedCategoryId: string | null;
  onSelectCategory: (id: string) => void;
  searchQuery: string;
}) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const renderCategory = (
    category: FilterCategoryConfig,
    depth: number = 0
  ) => {
    const Icon = category.icon;
    const hasChildren = category.children && category.children.length > 0;
    const hasFilters = category.filters && category.filters.length > 0;
    const isExpanded = expandedIds.has(category.id);
    const isSelected = selectedCategoryId === category.id;

    // Skip if searching and no match
    if (searchQuery) {
      const hasMatchingFilters =
        category.filters?.some(
          (f) =>
            f.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
            f.column?.toLowerCase().includes(searchQuery.toLowerCase())
        ) ||
        category.children?.some((c) =>
          c.filters?.some(
            (f) =>
              f.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
              f.column?.toLowerCase().includes(searchQuery.toLowerCase())
          )
        );
      if (!hasMatchingFilters && !category.label.toLowerCase().includes(searchQuery.toLowerCase())) {
        return null;
      }
    }

    return (
      <div key={category.id}>
        <button
          onClick={() => {
            if (hasChildren) {
              toggleExpand(category.id);
            } else if (hasFilters) {
              onSelectCategory(category.id);
            }
          }}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2.5 text-sm rounded-lg transition-all duration-150",
            isSelected
              ? "bg-primary text-white font-medium shadow-sm"
              : "text-text-secondary hover:bg-background-sidebar hover:text-text-primary",
            depth > 0 && "ml-3"
          )}
        >
          <Icon className={cn("h-4 w-4 shrink-0", isSelected ? "text-white" : "text-text-muted")} />
          <span className="truncate flex-1 text-left">{category.label}</span>
          {hasChildren && (
            <ChevronRight
              className={cn(
                "h-4 w-4 shrink-0 transition-transform duration-200",
                isExpanded && "rotate-90"
              )}
            />
          )}
          {hasFilters && !hasChildren && (
            <span className={cn(
              "text-xs px-1.5 py-0.5 rounded-full",
              isSelected ? "bg-white/20 text-white" : "bg-background-app text-text-muted"
            )}>
              {category.filters!.length}
            </span>
          )}
        </button>

        {/* Subcategories */}
        {hasChildren && isExpanded && (
          <div className="mt-1 space-y-1">
            {category.children!.map((child) => renderCategory(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-1">
      {FILTER_CATEGORIES.map((cat) => renderCategory(cat))}
    </div>
  );
}

// Filters Panel (Middle)
function FiltersPanel({
  selectedCategoryId,
  searchQuery,
  onAddFilter,
}: {
  selectedCategoryId: string | null;
  searchQuery: string;
  onAddFilter: (filter: ExtendedFilterDefinition) => void;
}) {
  // Find selected category and its filters
  const { category, filters } = useMemo(() => {
    if (!selectedCategoryId) return { category: null, filters: [] };

    function findCategory(
      cats: FilterCategoryConfig[]
    ): FilterCategoryConfig | null {
      for (const cat of cats) {
        if (cat.id === selectedCategoryId) return cat;
        if (cat.children) {
          const found = findCategory(cat.children);
          if (found) return found;
        }
      }
      return null;
    }

    const cat = findCategory(FILTER_CATEGORIES);
    return { category: cat, filters: cat?.filters || [] };
  }, [selectedCategoryId]);

  // Filter by search query
  const filteredFilters = useMemo(() => {
    if (!searchQuery) return filters;
    const query = searchQuery.toLowerCase();
    return filters.filter(
      (f) =>
        f.label.toLowerCase().includes(query) ||
        f.labelShort?.toLowerCase().includes(query) ||
        f.column?.toLowerCase().includes(query)
    );
  }, [filters, searchQuery]);

  // All filters for global search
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

  // Global search results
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

  // Show search results if searching, otherwise show category filters
  const showSearchResults = searchQuery.trim().length > 0;

  if (!selectedCategoryId && !showSearchResults) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <div className="w-12 h-12 rounded-full bg-primary-light flex items-center justify-center mb-3">
          <Filter className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-sm font-medium text-text-primary mb-1">
          Selecciona una categoria
        </h3>
        <p className="text-xs text-text-muted">
          Elige una categoria de la izquierda para ver los filtros disponibles
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Category header */}
      {category && !showSearchResults && (
        <div className="px-4 py-3 border-b border-border-light">
          <h3 className="font-medium text-text-primary flex items-center gap-2">
            {category.icon && <category.icon className="h-4 w-4 text-primary" />}
            {category.label}
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            {filteredFilters.length} filtros disponibles
          </p>
        </div>
      )}

      {/* Search results header */}
      {showSearchResults && (
        <div className="px-4 py-3 border-b border-border-light">
          <h3 className="font-medium text-text-primary">
            Resultados de busqueda
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            {searchResults.length} filtros encontrados
          </p>
        </div>
      )}

      {/* Filters list */}
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-1">
          {showSearchResults ? (
            searchResults.length === 0 ? (
              <div className="text-center py-8 text-sm text-text-muted">
                No se encontraron filtros para &quot;{searchQuery}&quot;
              </div>
            ) : (
              searchResults.map(({ filter, categoryPath }) => (
                <button
                  key={filter.id}
                  onClick={() => onAddFilter(filter)}
                  className={cn(
                    "w-full flex flex-col items-start gap-0.5 px-3 py-2.5",
                    "hover:bg-primary-light rounded-lg transition-colors",
                    "text-left group"
                  )}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-sm font-medium text-text-primary">
                      {filter.label}
                    </span>
                    <Plus className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <span className="text-xs text-text-muted">{categoryPath}</span>
                </button>
              ))
            )
          ) : (
            filteredFilters.map((filter) => (
              <button
                key={filter.id}
                onClick={() => onAddFilter(filter)}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2.5",
                  "hover:bg-primary-light rounded-lg transition-colors",
                  "text-left group"
                )}
              >
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-text-primary">
                    {filter.label}
                  </span>
                  {filter.labelShort && filter.labelShort !== filter.label && (
                    <span className="text-xs text-text-muted">
                      {filter.labelShort}
                    </span>
                  )}
                </div>
                <Plus className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

// Query Tree Panel (Right) - Now a standalone component with DnD
function QueryTreePanel() {
  const { filters, clearAll } = useQueryBuilder();
  const hasFilters = filters.children.length > 0;

  return (
    <QueryBuilderDndProvider>
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-border-light flex items-center justify-between">
          <div>
            <h3 className="font-medium text-text-primary">Condiciones</h3>
            <p className="text-xs text-text-muted mt-0.5">
              {hasFilters
                ? `${countFilters(filters)} filtro${countFilters(filters) !== 1 ? "s" : ""} activo${countFilters(filters) !== 1 ? "s" : ""}`
                : "Sin filtros aplicados"}
            </p>
          </div>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAll}
              className="text-text-muted hover:text-state-negative h-8"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Limpiar
            </Button>
          )}
        </div>

        {/* Tree content */}
        <ScrollArea className="flex-1">
          <div className="p-4">
            <QueryBuilderGroup group={filters} depth={0} isRoot />
          </div>
        </ScrollArea>
      </div>
    </QueryBuilderDndProvider>
  );
}

// Helper to count filters
function countFilters(group: FilterGroup): number {
  let count = 0;
  for (const child of group.children) {
    if ("logicalOperator" in child) {
      count += countFilters(child as FilterGroup);
    } else {
      count += 1;
    }
  }
  return count;
}

// Inner component that uses context
function QueryBuilderContent({
  selectedCategoryId,
  onSelectCategory,
  searchQuery,
  onSearchChange,
}: {
  selectedCategoryId: string | null;
  onSelectCategory: (id: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}) {
  const { addCondition, filters } = useQueryBuilder();

  const handleAddFilter = useCallback(
    (filter: ExtendedFilterDefinition) => {
      addCondition(filters.id, filter);
    },
    [addCondition, filters.id]
  );

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Column 1: Categories */}
      <div className="w-60 border-r border-border-light bg-background-sidebar/30 flex flex-col">
        {/* Search */}
        <div className="p-3 border-b border-border-light">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <Input
              placeholder="Buscar filtros..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-3">
            <CategoriesPanel
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={onSelectCategory}
              searchQuery={searchQuery}
            />
          </div>
        </ScrollArea>
      </div>

      {/* Column 2: Filters (medium) */}
      <div className="w-64 border-r border-border-light bg-white">
        <FiltersPanel
          selectedCategoryId={selectedCategoryId}
          searchQuery={searchQuery}
          onAddFilter={handleAddFilter}
        />
      </div>

      {/* Column 3: Query Tree (widest) */}
      <div className="flex-1 bg-background-app/50">
        <QueryTreePanel />
      </div>
    </div>
  );
}

// Main component
export function QueryBuilder({ className }: QueryBuilderProps) {
  const {
    advancedFiltersOpen,
    setAdvancedFiltersOpen,
    querySpec,
    updateFilters,
  } = useSearchStore();

  // Local working state
  const [workingFilters, setWorkingFilters] = useState<FilterGroup>(
    querySpec.filters
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    "identification"
  );
  const [searchQuery, setSearchQuery] = useState("");

  // Reset state when modal opens
  useEffect(() => {
    if (advancedFiltersOpen) {
      // Deep clone to avoid mutating store state
      setWorkingFilters(JSON.parse(JSON.stringify(querySpec.filters)));
      setSearchQuery("");
    }
  }, [advancedFiltersOpen, querySpec.filters]);

  // Handle apply
  const handleApply = useCallback(() => {
    updateFilters(workingFilters);
    setAdvancedFiltersOpen(false);
  }, [workingFilters, updateFilters, setAdvancedFiltersOpen]);

  // Handle clear
  const handleClear = useCallback(() => {
    setWorkingFilters({
      id: "root",
      logicalOperator: "AND",
      children: [],
    });
  }, []);

  // Handle cancel
  const handleCancel = useCallback(() => {
    setAdvancedFiltersOpen(false);
  }, [setAdvancedFiltersOpen]);

  // Count active filters
  const filterCount = countFilters(workingFilters);

  return (
    <Dialog open={advancedFiltersOpen} onOpenChange={setAdvancedFiltersOpen}>
      <DialogContent
        className={cn(
          "max-w-6xl w-[95vw] h-[85vh] max-h-[800px] flex flex-col p-0",
          className
        )}
      >
        <DialogHeader className="px-6 py-4 border-b border-border-light shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-primary" />
              Filtros Avanzados
              {filterCount > 0 && (
                <span className="ml-2 px-2 py-0.5 text-xs font-medium rounded-full bg-primary text-white">
                  {filterCount}
                </span>
              )}
            </DialogTitle>
          </div>
        </DialogHeader>

        <QueryBuilderProvider
          filters={workingFilters}
          onFiltersChange={setWorkingFilters}
        >
          <QueryBuilderContent
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        </QueryBuilderProvider>

        <DialogFooter className="px-6 py-4 border-t border-border-light shrink-0">
          <div className="flex items-center justify-between w-full">
            <Button
              variant="ghost"
              onClick={handleClear}
              className="text-text-muted hover:text-state-negative"
              disabled={filterCount === 0}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Limpiar todo
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleCancel}>
                Cancelar
              </Button>
              <Button onClick={handleApply}>Aplicar filtros</Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
