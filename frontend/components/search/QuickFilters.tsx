"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ChevronDown, ChevronUp, X, Search, Loader2, SlidersHorizontal } from "lucide-react";
import { cn, debounce } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useIsMobile } from "@/lib/hooks";
import { api } from "@/lib/api";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { findFilterById, findFilterByColumn, getAllFilters } from "@/components/filters/filter-config";
import { generateFilterDisplayLabel } from "@/components/filters/filter-types";
import type { ColumnOption, TextSearchOption } from "@/types/api";
import type { FilterCondition, FilterGroup } from "@/types";

interface QuickFiltersProps {
  className?: string;
}

// IDs for quick filter tracking
const QUICK_FILTER_PREFIX = "quick_";

/**
 * Find filter value in querySpec for a given column
 */
function findFilterValueInQuerySpec(
  filters: FilterGroup,
  column: string
): string | number | null {
  for (const child of filters.children) {
    if ("column" in child && child.column === column) {
      return child.value as string | number;
    }
    if ("logicalOperator" in child && "children" in child) {
      const found = findFilterValueInQuerySpec(child as FilterGroup, column);
      if (found !== null) return found;
    }
  }
  return null;
}

/**
 * Add or update a filter in the filters tree
 */
function upsertFilter(
  filters: FilterGroup,
  condition: FilterCondition
): FilterGroup {
  const existingIndex = filters.children.findIndex(
    (child) => "id" in child && child.id === condition.id
  );

  if (existingIndex >= 0) {
    const newChildren = [...filters.children];
    newChildren[existingIndex] = condition;
    return { ...filters, children: newChildren };
  }

  return {
    ...filters,
    children: [...filters.children, condition],
  };
}

/**
 * Remove a filter by its id prefix and column
 */
function removeFilterById(filters: FilterGroup, id: string): FilterGroup {
  return {
    ...filters,
    children: filters.children.filter(
      (child) => !("id" in child && child.id === id)
    ),
  };
}

export function QuickFilters({ className }: QuickFiltersProps) {
  const { querySpec, updateFilters, setAdvancedFiltersOpen } = useSearchStore();

  // Mobile detection and collapsed state
  const isMobile = useIsMobile();
  const [expanded, setExpanded] = useState(false);

  // Options loaded from API
  const [currencyOptions, setCurrencyOptions] = useState<ColumnOption[]>([]);
  const [managerOptions, setManagerOptions] = useState<ColumnOption[]>([]);
  const [managerSuggestions, setManagerSuggestions] = useState<TextSearchOption[]>([]);

  // Manager combobox state
  const [managerOpen, setManagerOpen] = useState(false);
  const [managerSearch, setManagerSearch] = useState("");
  const [managerLoading, setManagerLoading] = useState(false);
  const [managerInitialLoaded, setManagerInitialLoaded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Static options from filter-config
  const productTypeFilter = findFilterById("product_type");
  const productTypeOptions = productTypeFilter?.options || [];

  const assetTypeFilter = findFilterById("asset_type");
  const assetTypeOptions = assetTypeFilter?.options || [];

  const riskFilter = findFilterById("risk");
  const riskOptions = riskFilter?.options || [];

  // Get current values from querySpec
  const getCurrentValue = (column: string) =>
    findFilterValueInQuerySpec(querySpec.filters, column);

  const assetTypeValue = getCurrentValue("asset_type") as string | null;
  const productTypeValue = getCurrentValue("product_type") as string | null;
  const currencyValue = getCurrentValue("currency") as string | null;
  const managerValue = getCurrentValue("management_company_name") as string | null;
  const riskValue = getCurrentValue("risk");

  // Load initial options on mount
  useEffect(() => {
    api.getColumnOptions("currency").then((res) => setCurrencyOptions(res.options));
  }, []);

  // Load manager options when popover opens (only once)
  useEffect(() => {
    if (managerOpen && !managerInitialLoaded) {
      setManagerLoading(true);
      api.getTextColumnOptions("management_company_name").then((res) => {
        // Backend already returns alphabetically sorted
        setManagerOptions(res.options);
        setManagerInitialLoaded(true);
        setManagerLoading(false);
      }).catch(() => {
        setManagerLoading(false);
      });
    }
  }, [managerOpen, managerInitialLoaded]);

  // Search managers with debounce
  const searchManagers = useCallback(
    debounce(async (query: string) => {
      if (query.length < 1) {
        setManagerSuggestions([]);
        setManagerLoading(false);
        return;
      }
      setManagerLoading(true);
      try {
        const res = await api.searchTextColumn("management_company_name", query);
        setManagerSuggestions(res.options);
      } catch {
        setManagerSuggestions([]);
      } finally {
        setManagerLoading(false);
      }
    }, 300),
    []
  );

  // Handle manager search input change
  const handleManagerSearchChange = (value: string) => {
    setManagerSearch(value);
    setManagerLoading(true);
    searchManagers(value);
  };

  // Cache all filters for label generation
  const allFilters = getAllFilters();

  // Apply a filter to the store
  const setFilterValue = (
    column: string,
    value: string | number,
    operator: string = "equals"
  ) => {
    // Create the condition first
    const condition: FilterCondition = {
      id: `${QUICK_FILTER_PREFIX}${column}`,
      type: "column",
      column,
      operator: operator as FilterCondition["operator"],
      value,
      displayLabel: "", // Will be set below
    };

    // Generate display label using centralized function
    condition.displayLabel = generateFilterDisplayLabel(condition, allFilters);

    const newFilters = upsertFilter(querySpec.filters, condition);
    updateFilters(newFilters);
  };

  // Clear a filter
  const clearFilter = (column: string) => {
    const newFilters = removeFilterById(
      querySpec.filters,
      `${QUICK_FILTER_PREFIX}${column}`
    );
    updateFilters(newFilters);
  };

  // Handle manager selection
  const handleManagerSelect = (value: string) => {
    setFilterValue("management_company_name", value, "equals");
    setManagerOpen(false);
    setManagerSearch("");
    setManagerSuggestions([]);
  };

  return (
    <div className={cn("w-full", className)}>
      {/* Filter Fields */}
      <div className="flex flex-wrap gap-2 md:gap-3 items-center justify-between">
        {/* Quick Filters Group */}
        <div className="flex flex-wrap gap-2 md:gap-3 items-center">
        {/* 1. Product Type */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-auto md:w-[160px] h-11 md:h-9 justify-between font-normal bg-white",
                !productTypeValue && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {productTypeValue
                  ? productTypeOptions.find(o => o.value === productTypeValue)?.label || productTypeValue
                  : isMobile ? "Producto" : "Tipo de producto"}
              </span>
              {productTypeValue ? (
                <X
                  className="ml-2 h-4 w-4 shrink-0 opacity-50 hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearFilter("product_type");
                  }}
                />
              ) : (
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[160px] p-1" align="start">
            {productTypeOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setFilterValue("product_type", opt.value)}
                className={cn(
                  "relative flex w-full cursor-pointer select-none items-center rounded-lg px-2 py-1.5 text-sm outline-none",
                  "hover:bg-primary-light hover:text-text-primary",
                  "transition-colors duration-150",
                  productTypeValue === opt.value && "bg-primary-light"
                )}
              >
                {opt.label}
              </button>
            ))}
          </PopoverContent>
        </Popover>

        {/* 2. Asset Type (Categoría) */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-auto md:w-[160px] h-11 md:h-9 justify-between font-normal bg-white",
                !assetTypeValue && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {assetTypeValue
                  ? assetTypeOptions.find(o => o.value === assetTypeValue)?.label || assetTypeValue
                  : "Categoría"}
              </span>
              {assetTypeValue ? (
                <X
                  className="ml-2 h-4 w-4 shrink-0 opacity-50 hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearFilter("asset_type");
                  }}
                />
              ) : (
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[160px] p-1" align="start">
            {assetTypeOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setFilterValue("asset_type", opt.value, "contains")}
                className={cn(
                  "relative flex w-full cursor-pointer select-none items-center rounded-lg px-2 py-1.5 text-sm outline-none",
                  "hover:bg-primary-light hover:text-text-primary",
                  "transition-colors duration-150",
                  assetTypeValue === opt.value && "bg-primary-light"
                )}
              >
                {opt.label}
              </button>
            ))}
          </PopoverContent>
        </Popover>

        {/* Mobile: Show expand button after 2 filters */}
        {isMobile && !expanded && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(true)}
            className="h-11 px-3 text-primary hover:text-primary hover:bg-primary-light"
          >
            +3 filtros
            <ChevronDown className="ml-1 h-4 w-4" />
          </Button>
        )}

        {/* Collapsible filters 3-5 (always visible on desktop, collapsible on mobile) */}
        {(!isMobile || expanded) && (
          <>
        {/* 3. Currency */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-[130px] h-11 md:h-9 justify-between font-normal bg-white",
                !currencyValue && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {currencyValue
                  ? currencyOptions.find(o => o.value === currencyValue)?.label || currencyValue
                  : "Divisa"}
              </span>
              {currencyValue ? (
                <X
                  className="ml-2 h-4 w-4 shrink-0 opacity-50 hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearFilter("currency");
                  }}
                />
              ) : (
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[130px] p-1 max-h-[200px] overflow-y-auto" align="start">
            {currencyOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setFilterValue("currency", opt.value)}
                className={cn(
                  "relative flex w-full cursor-pointer select-none items-center rounded-lg px-2 py-1.5 text-sm outline-none",
                  "hover:bg-primary-light hover:text-text-primary",
                  "transition-colors duration-150",
                  currencyValue === opt.value && "bg-primary-light"
                )}
              >
                {opt.label}
              </button>
            ))}
          </PopoverContent>
        </Popover>

        {/* 4. Risk */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-auto md:w-[140px] h-11 md:h-9 justify-between font-normal bg-white",
                !riskValue && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {riskValue
                  ? riskOptions.find(o => o.value === String(riskValue))?.label || `Riesgo ${riskValue}`
                  : "Riesgo"}
              </span>
              {riskValue ? (
                <X
                  className="ml-2 h-4 w-4 shrink-0 opacity-50 hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearFilter("risk");
                  }}
                />
              ) : (
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[200px] p-1" align="start">
            {riskOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setFilterValue("risk", parseInt(opt.value, 10))}
                className={cn(
                  "relative flex w-full cursor-pointer select-none items-center rounded-lg px-2 py-1.5 text-sm outline-none",
                  "hover:bg-primary-light hover:text-text-primary",
                  "transition-colors duration-150",
                  String(riskValue) === opt.value && "bg-primary-light"
                )}
              >
                {opt.label}
              </button>
            ))}
          </PopoverContent>
        </Popover>

        {/* 5. Manager (Combobox with autocomplete) */}
        <Popover open={managerOpen} onOpenChange={setManagerOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={managerOpen}
              className={cn(
                "w-auto md:w-[200px] h-11 md:h-9 justify-between font-normal bg-white",
                !managerValue && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {managerValue || (isMobile ? "Gestora" : "Gestora...")}
              </span>
              {managerValue ? (
                <X
                  className="ml-2 h-4 w-4 shrink-0 opacity-50 hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearFilter("management_company_name");
                  }}
                />
              ) : (
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[280px] p-0" align="start">
            <div className="flex items-center border-b border-border-light px-3">
              <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
              <Input
                ref={inputRef}
                placeholder="Buscar gestora..."
                value={managerSearch}
                onChange={(e) => handleManagerSearchChange(e.target.value)}
                className="h-10 border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              {managerLoading && (
                <Loader2 className="h-4 w-4 animate-spin opacity-50" />
              )}
            </div>
            <div className="max-h-[200px] overflow-y-auto p-1">
              {managerSearch.length >= 1 ? (
                // Show search results
                managerSuggestions.length === 0 && !managerLoading ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Sin resultados
                  </p>
                ) : (
                  managerSuggestions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => handleManagerSelect(opt.value)}
                      className={cn(
                        "relative flex w-full cursor-pointer select-none items-center justify-between rounded-lg px-2 py-1.5 text-sm outline-none",
                        "hover:bg-primary-light hover:text-text-primary",
                        "transition-colors duration-150"
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      <span className="text-xs text-muted-foreground">
                        ({opt.count})
                      </span>
                    </button>
                  ))
                )
              ) : (
                // Show initial alphabetically sorted options
                managerOptions.length === 0 && managerLoading ? (
                  <div className="py-6 flex justify-center">
                    <Loader2 className="h-4 w-4 animate-spin opacity-50" />
                  </div>
                ) : managerOptions.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Cargando gestoras...
                  </p>
                ) : (
                  managerOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => handleManagerSelect(opt.value)}
                      className={cn(
                        "relative flex w-full cursor-pointer select-none items-center justify-between rounded-lg px-2 py-1.5 text-sm outline-none",
                        "hover:bg-primary-light hover:text-text-primary",
                        "transition-colors duration-150"
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      <span className="text-xs text-muted-foreground">
                        ({opt.count})
                      </span>
                    </button>
                  ))
                )
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Mobile: Show collapse button when expanded */}
        {isMobile && expanded && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(false)}
            className="h-11 px-3 text-text-muted hover:text-text-primary"
          >
            Menos
            <ChevronUp className="ml-1 h-4 w-4" />
          </Button>
        )}
          </>
        )}
        </div>

        {/* Advanced Filters Button */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAdvancedFiltersOpen(true)}
          className={cn(
            "h-11 md:h-9 px-3 gap-2",
            "hover:border-primary hover:bg-primary-light hover:text-primary",
            isMobile && "w-full mt-2" // Full width on mobile
          )}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden md:inline">Filtros Avanzados</span>
          <span className="md:hidden">Avanzados</span>
        </Button>
      </div>
    </div>
  );
}
