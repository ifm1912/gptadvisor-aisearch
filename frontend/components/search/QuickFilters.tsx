"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { ChevronDown, ChevronUp, X, Search, Loader2 } from "lucide-react";
import { cn, debounce } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useIsMobile } from "@/lib/hooks";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { api } from "@/lib/api";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { findFilterById, getAllFilters } from "@/components/filters/filter-config";
import { generateFilterDisplayLabel, resolveLabel } from "@/components/filters/filter-types";
import type { ColumnOption, TextSearchOption } from "@/types/api";
import type { FilterCondition, FilterGroup } from "@/types";

interface QuickFiltersProps {
  className?: string;
}

// IDs for quick filter tracking
const QUICK_FILTER_PREFIX = "quick_";
const QUICK_GROUP_PREFIX = "quick_group_";

/**
 * Find ALL filter values in querySpec for a given column.
 * Returns string[] by detecting:
 * - Single FilterCondition with matching column (returns [value])
 * - OR FilterGroup where all children target the same column (returns all values)
 * - "in" operator with array value (expands to individual strings)
 */
function findFilterValuesInQuerySpec(
  filters: FilterGroup,
  column: string
): string[] {
  const values: string[] = [];

  for (const child of filters.children) {
    // Single condition
    if ("column" in child && child.column === column) {
      const val = child.value;
      if (Array.isArray(val)) {
        // "in" operator with array
        values.push(...val.map(String));
      } else if (val !== undefined && val !== null) {
        values.push(String(val));
      }
    }
    // OR group - check if all children target the same column
    if ("logicalOperator" in child && child.logicalOperator === "OR" && "children" in child) {
      const group = child as FilterGroup;
      const allSameColumn = group.children.every(
        (gc) => "column" in gc && gc.column === column
      );
      if (allSameColumn) {
        for (const gc of group.children) {
          if ("value" in gc && gc.value !== undefined && gc.value !== null) {
            const val = gc.value;
            if (Array.isArray(val)) {
              values.push(...val.map(String));
            } else {
              values.push(String(val));
            }
          }
        }
      }
    }
  }

  return values;
}

/**
 * Remove all filters for a column from root children.
 * Removes:
 * - Any single condition with matching column
 * - Any OR group where all children target the same column
 */
function removeFiltersForColumn(filters: FilterGroup, column: string): FilterGroup {
  return {
    ...filters,
    children: filters.children.filter((child) => {
      // Remove single condition
      if ("column" in child && child.column === column) {
        return false;
      }
      // Remove OR group where all children target the same column
      if ("logicalOperator" in child && child.logicalOperator === "OR" && "children" in child) {
        const group = child as FilterGroup;
        const allSameColumn = group.children.every(
          (gc) => "column" in gc && gc.column === column
        );
        if (allSameColumn) {
          return false;
        }
      }
      return true;
    }),
  };
}

/**
 * Create or update multi-select filter for a column.
 * - If 0 values: removes filter
 * - If 1 value: creates single FilterCondition (id: quick_{column})
 * - If 2+ values: creates OR FilterGroup (id: quick_group_{column}) with individual conditions
 */
function upsertMultiSelectFilter(
  filters: FilterGroup,
  column: string,
  values: string[],
  operator: FilterCondition["operator"],
  allFilters: ReturnType<typeof getAllFilters>
): FilterGroup {
  // Remove existing filters for this column
  let newFilters = removeFiltersForColumn(filters, column);

  if (values.length === 0) {
    return newFilters;
  }

  if (values.length === 1) {
    // Single condition
    const condition: FilterCondition = {
      id: `${QUICK_FILTER_PREFIX}${column}`,
      type: "column",
      column,
      operator,
      value: column === "risk" ? parseInt(values[0], 10) : values[0],
      displayLabel: "",
    };
    condition.displayLabel = generateFilterDisplayLabel(condition, allFilters);
    return {
      ...newFilters,
      children: [...newFilters.children, condition],
    };
  }

  // Multiple values - create OR group
  const orGroup: FilterGroup = {
    id: `${QUICK_GROUP_PREFIX}${column}`,
    logicalOperator: "OR",
    children: values.map((val, idx) => {
      const condition: FilterCondition = {
        id: `${QUICK_FILTER_PREFIX}${column}_${idx}`,
        type: "column",
        column,
        operator,
        value: column === "risk" ? parseInt(val, 10) : val,
        displayLabel: "",
      };
      condition.displayLabel = generateFilterDisplayLabel(condition, allFilters);
      return condition;
    }),
  };

  return {
    ...newFilters,
    children: [...newFilters.children, orGroup],
  };
}

/**
 * Get display label for multi-select button.
 * - 1-2 selected: comma-separated labels
 * - 3+ selected: "N seleccionados"
 * - 0 selected: placeholder
 */
function getMultiSelectButtonLabel(
  values: string[],
  options: { value: string; label: string; i18nKey?: string }[],
  placeholder: string,
  t: (key: TranslationKey) => string
): string {
  if (values.length === 0) {
    return placeholder;
  }
  if (values.length <= 2) {
    return values
      .map((v) => {
        const opt = options.find((o) => o.value === v);
        return opt ? resolveLabel(opt.i18nKey, opt.label, t as (k: string) => string) : v;
      })
      .join(", ");
  }
  return t("filters.nSelected").replace("{n}", String(values.length));
}

export function QuickFilters({ className }: QuickFiltersProps) {
  const { t } = useTranslation();
  const rl = (key: string | undefined, fb: string) => resolveLabel(key, fb, t as (k: string) => string);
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

  // Currency search state
  const [currencySearch, setCurrencySearch] = useState("");

  // Static options from filter-config
  const productTypeFilter = findFilterById("product_type");
  const productTypeOptions = productTypeFilter?.options || [];

  const assetTypeFilter = findFilterById("asset_type");
  const assetTypeOptions = assetTypeFilter?.options || [];

  const riskFilter = findFilterById("risk");
  const riskOptions = riskFilter?.options || [];

  // Cache all filters for label generation
  const allFilters = getAllFilters();

  // Get current values from querySpec (as arrays for multi-select)
  const productTypeValues = findFilterValuesInQuerySpec(querySpec.filters, "product_type");
  const assetTypeValues = findFilterValuesInQuerySpec(querySpec.filters, "asset_type");
  const currencyValues = findFilterValuesInQuerySpec(querySpec.filters, "currency");
  const riskValues = findFilterValuesInQuerySpec(querySpec.filters, "risk");
  const managerValues = findFilterValuesInQuerySpec(querySpec.filters, "management_company_name");
  const managerValue = managerValues.length > 0 ? managerValues[0] : null;

  // Filtered currency options based on search
  const filteredCurrencyOptions = useMemo(() => {
    if (!currencySearch.trim()) return currencyOptions;
    const search = currencySearch.toLowerCase();
    return currencyOptions.filter(
      (opt) =>
        opt.value.toLowerCase().includes(search) ||
        opt.label.toLowerCase().includes(search)
    );
  }, [currencyOptions, currencySearch]);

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

  // Toggle a value in multi-select filter
  const toggleFilterValue = (
    column: string,
    value: string,
    currentValues: string[],
    operator: FilterCondition["operator"]
  ) => {
    const newValues = currentValues.includes(value)
      ? currentValues.filter((v) => v !== value)
      : [...currentValues, value];

    const newFilters = upsertMultiSelectFilter(
      querySpec.filters,
      column,
      newValues,
      operator,
      allFilters
    );
    updateFilters(newFilters);
  };

  // Clear all values for a column
  const clearFilter = (column: string) => {
    const newFilters = removeFiltersForColumn(querySpec.filters, column);
    updateFilters(newFilters);
  };

  // Handle manager selection (single-select)
  const handleManagerSelect = (value: string) => {
    const newFilters = upsertMultiSelectFilter(
      querySpec.filters,
      "management_company_name",
      [value],
      "equals",
      allFilters
    );
    updateFilters(newFilters);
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
        {/* 1. Product Type (Multi-select) */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-auto md:w-[160px] h-11 md:h-9 justify-between font-normal bg-background-content",
                productTypeValues.length === 0 && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {getMultiSelectButtonLabel(
                  productTypeValues,
                  productTypeOptions,
                  isMobile ? t("table.type") : t("filter.productType"),
                  t
                )}
              </span>
              {productTypeValues.length > 0 ? (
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
          <PopoverContent className="w-[180px] p-1" align="start">
            {productTypeOptions.map((opt) => (
              <label
                key={opt.value}
                className={cn(
                  "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-lg px-2 py-1.5 text-sm outline-none",
                  "hover:bg-primary-light hover:text-text-primary",
                  "transition-colors duration-150",
                  productTypeValues.includes(opt.value) && "bg-primary-light"
                )}
              >
                <Checkbox
                  checked={productTypeValues.includes(opt.value)}
                  onCheckedChange={() =>
                    toggleFilterValue("product_type", opt.value, productTypeValues, "equals")
                  }
                />
                {rl(opt.i18nKey, opt.label)}
              </label>
            ))}
          </PopoverContent>
        </Popover>

        {/* 2. Asset Type (Categoría - Multi-select) */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-auto md:w-[160px] h-11 md:h-9 justify-between font-normal bg-background-content",
                assetTypeValues.length === 0 && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {getMultiSelectButtonLabel(
                  assetTypeValues,
                  assetTypeOptions,
                  t("filter.category"),
                  t
                )}
              </span>
              {assetTypeValues.length > 0 ? (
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
          <PopoverContent className="w-[180px] p-1 max-h-[250px] overflow-y-auto" align="start">
            {assetTypeOptions.map((opt) => (
              <label
                key={opt.value}
                className={cn(
                  "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-lg px-2 py-1.5 text-sm outline-none",
                  "hover:bg-primary-light hover:text-text-primary",
                  "transition-colors duration-150",
                  assetTypeValues.includes(opt.value) && "bg-primary-light"
                )}
              >
                <Checkbox
                  checked={assetTypeValues.includes(opt.value)}
                  onCheckedChange={() =>
                    toggleFilterValue("asset_type", opt.value, assetTypeValues, "contains")
                  }
                />
                {rl(opt.i18nKey, opt.label)}
              </label>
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
            {t("filters.moreFilters")}
            <ChevronDown className="ml-1 h-4 w-4" />
          </Button>
        )}

        {/* Collapsible filters 3-5 (always visible on desktop, collapsible on mobile) */}
        {(!isMobile || expanded) && (
          <>
        {/* 3. Currency (Multi-select with search) */}
        <Popover onOpenChange={(open) => { if (!open) setCurrencySearch(""); }}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-[130px] h-11 md:h-9 justify-between font-normal bg-background-content",
                currencyValues.length === 0 && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {getMultiSelectButtonLabel(
                  currencyValues,
                  currencyOptions,
                  t("filter.currency"),
                  t
                )}
              </span>
              {currencyValues.length > 0 ? (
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
          <PopoverContent className="w-[180px] p-0" align="start">
            <div className="flex items-center border-b border-border-light px-3">
              <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
              <Input
                placeholder={t("filters.search")}
                value={currencySearch}
                onChange={(e) => setCurrencySearch(e.target.value)}
                className="h-9 border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
              />
            </div>
            <div className="max-h-[200px] overflow-y-auto p-1">
              {filteredCurrencyOptions.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  {t("filters.noResults")}
                </p>
              ) : (
                filteredCurrencyOptions.map((opt) => (
                  <label
                    key={opt.value}
                    className={cn(
                      "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-lg px-2 py-1.5 text-sm outline-none",
                      "hover:bg-primary-light hover:text-text-primary",
                      "transition-colors duration-150",
                      currencyValues.includes(opt.value) && "bg-primary-light"
                    )}
                  >
                    <Checkbox
                      checked={currencyValues.includes(opt.value)}
                      onCheckedChange={() =>
                        toggleFilterValue("currency", opt.value, currencyValues, "contains")
                      }
                    />
                    {opt.label}
                  </label>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* 4. Risk (Multi-select) */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-auto md:w-[140px] h-11 md:h-9 justify-between font-normal bg-background-content",
                riskValues.length === 0 && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {getMultiSelectButtonLabel(
                  riskValues,
                  riskOptions,
                  t("filterCat.risk"),
                  t
                )}
              </span>
              {riskValues.length > 0 ? (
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
          <PopoverContent className="w-[220px] p-1 max-h-[280px] overflow-y-auto" align="start">
            {riskOptions.map((opt) => (
              <label
                key={opt.value}
                className={cn(
                  "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-lg px-2 py-1.5 text-sm outline-none",
                  "hover:bg-primary-light hover:text-text-primary",
                  "transition-colors duration-150",
                  riskValues.includes(opt.value) && "bg-primary-light"
                )}
              >
                <Checkbox
                  checked={riskValues.includes(opt.value)}
                  onCheckedChange={() =>
                    toggleFilterValue("risk", opt.value, riskValues, "equals")
                  }
                />
                {rl(opt.i18nKey, opt.label)}
              </label>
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
                "w-auto md:w-[200px] h-11 md:h-9 justify-between font-normal bg-background-content",
                !managerValue && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {managerValue || (isMobile ? t("product.manager") : `${t("product.manager")}...`)}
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
                placeholder={`${t("filters.search")}`}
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
                    {t("filters.noResults")}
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
                    {t("filters.loading")}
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
            {t("home.less")}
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
          <span className="hidden md:inline">{t("filters.advanced")}</span>
          <span className="md:hidden">{t("filters.advancedShort")}</span>
        </Button>
      </div>
    </div>
  );
}
