"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Filter,
  Trash2,
  Search,
  X,
  ChevronDown,
  ChevronUp,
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useSearchStore } from "@/lib/store";
import { generateId } from "@/lib/utils";
import type { FilterGroup, FilterCondition, FilterOperator } from "@/types";
import { FILTER_CATEGORIES, getAllFilters } from "./filter-config";
import type {
  FilterCategoryConfig,
  ExtendedFilterDefinition,
  FilterOption,
} from "./filter-types";

// ============================================================================
// Types for simplified filter values
// ============================================================================

interface SimpleFilterValue {
  filterId: string;
  filterDef: ExtendedFilterDefinition;
  // For text fields
  textValue?: string;
  textMode?: "contains" | "fuzzy"; // simplified to 2 modes
  // For category fields (multi-select)
  selectedValues?: string[];
  // For numeric/percent fields (range)
  rangeMode?: "range" | "gt" | "lt"; // "range" = between, "gt" = greater than, "lt" = less than
  rangeMin?: number;
  rangeMax?: number;
  singleValue?: number;
  // For boolean fields
  booleanValue?: boolean | null; // null = any
  // For exposure fields
  exposureSubtype?: string;
  exposureMode?: "exists" | "gte"; // exists or minimum weight
  exposureWeight?: number;
}

// ============================================================================
// Utility functions
// ============================================================================

/**
 * Convert SimpleFilterValue to FilterCondition(s) for QuerySpec
 * Returns array because multi-select creates multiple conditions in an OR group
 */
function simpleValueToConditions(
  value: SimpleFilterValue
): (FilterCondition | FilterGroup)[] {
  const { filterDef } = value;
  const conditions: (FilterCondition | FilterGroup)[] = [];

  // Text fields
  if (filterDef.dataType === "text" || filterDef.dataType === "text_fuzzy") {
    if (value.textValue && value.textValue.trim()) {
      const operator: FilterOperator =
        filterDef.dataType === "text_fuzzy" && value.textMode === "fuzzy"
          ? "fuzzy"
          : "contains";
      conditions.push({
        id: generateId(),
        type: "column",
        column: filterDef.column!,
        operator,
        value: value.textValue.trim(),
      });
    }
  }

  // Category fields (multi-select = OR group)
  if (filterDef.dataType === "category") {
    if (value.selectedValues && value.selectedValues.length > 0) {
      if (value.selectedValues.length === 1) {
        // Single value = simple equals
        conditions.push({
          id: generateId(),
          type: "column",
          column: filterDef.column!,
          operator: "equals",
          value: value.selectedValues[0],
        });
      } else {
        // Multiple values = OR group with equals for each
        const orGroup: FilterGroup = {
          id: generateId(),
          logicalOperator: "OR",
          children: value.selectedValues.map((v) => ({
            id: generateId(),
            type: "column" as const,
            column: filterDef.column!,
            operator: "equals" as FilterOperator,
            value: v,
          })),
        };
        conditions.push(orGroup);
      }
    }
  }

  // Numeric/Percent fields (range)
  if (filterDef.dataType === "number" || filterDef.dataType === "percent") {
    const multiplier = filterDef.unit === "percent" ? 0.01 : 1;

    if (value.rangeMode === "range") {
      // Between - both min and max
      if (value.rangeMin !== undefined && value.rangeMax !== undefined) {
        conditions.push({
          id: generateId(),
          type: "column",
          column: filterDef.column!,
          operator: "between",
          value: [value.rangeMin * multiplier, value.rangeMax * multiplier],
        });
      } else if (value.rangeMin !== undefined) {
        conditions.push({
          id: generateId(),
          type: "column",
          column: filterDef.column!,
          operator: "gte",
          value: value.rangeMin * multiplier,
        });
      } else if (value.rangeMax !== undefined) {
        conditions.push({
          id: generateId(),
          type: "column",
          column: filterDef.column!,
          operator: "lte",
          value: value.rangeMax * multiplier,
        });
      }
    } else if (value.rangeMode === "gt" && value.singleValue !== undefined) {
      conditions.push({
        id: generateId(),
        type: "column",
        column: filterDef.column!,
        operator: "gt",
        value: value.singleValue * multiplier,
      });
    } else if (value.rangeMode === "lt" && value.singleValue !== undefined) {
      conditions.push({
        id: generateId(),
        type: "column",
        column: filterDef.column!,
        operator: "lt",
        value: value.singleValue * multiplier,
      });
    }
  }

  // Boolean fields
  if (filterDef.dataType === "boolean") {
    if (value.booleanValue !== null && value.booleanValue !== undefined) {
      conditions.push({
        id: generateId(),
        type: "column",
        column: filterDef.column!,
        operator: "equals",
        value: value.booleanValue,
      });
    }
  }

  // Exposure fields
  if (filterDef.dataType === "exposure") {
    if (value.exposureSubtype) {
      if (value.exposureMode === "exists") {
        conditions.push({
          id: generateId(),
          type: "exposure",
          exposureType: filterDef.exposureType!,
          exposureSubtype: value.exposureSubtype,
          exposureField: "subtype",
          operator: "exists",
          value: null,
        });
      } else if (
        value.exposureMode === "gte" &&
        value.exposureWeight !== undefined
      ) {
        conditions.push({
          id: generateId(),
          type: "exposure",
          exposureType: filterDef.exposureType!,
          exposureSubtype: value.exposureSubtype,
          exposureField: "weight",
          operator: "gte",
          value: value.exposureWeight / 100, // Convert to decimal
        });
      }
    }
  }

  // Exposure fuzzy (top10positions)
  if (filterDef.dataType === "exposure_fuzzy") {
    if (value.textValue && value.textValue.trim()) {
      conditions.push({
        id: generateId(),
        type: "exposure",
        exposureType: filterDef.exposureType!,
        exposureSubtype: value.textValue.trim(),
        exposureField: "subtype",
        operator: "fuzzy",
        value: value.textValue.trim(),
      });
    }
  }

  return conditions;
}

/**
 * Convert all simple filter values to a FilterGroup
 */
function buildFilterGroup(
  values: Map<string, SimpleFilterValue>,
  preserveSearchGroup?: FilterGroup | FilterCondition
): FilterGroup {
  const children: (FilterCondition | FilterGroup)[] = [];

  // Preserve search text group if it exists
  if (preserveSearchGroup) {
    children.push(preserveSearchGroup);
  }

  // Convert each simple filter value to conditions
  values.forEach((value) => {
    const conditions = simpleValueToConditions(value);
    children.push(...conditions);
  });

  return {
    id: "root",
    logicalOperator: "AND",
    children,
  };
}

/**
 * Count active filters in simple values
 */
function countActiveFilters(values: Map<string, SimpleFilterValue>): number {
  let count = 0;
  values.forEach((value) => {
    const conditions = simpleValueToConditions(value);
    if (conditions.length > 0) {
      count++;
    }
  });
  return count;
}

// ============================================================================
// Filter Input Components
// ============================================================================

interface TextFilterInputProps {
  filterDef: ExtendedFilterDefinition;
  value: SimpleFilterValue;
  onChange: (value: SimpleFilterValue) => void;
}

function TextFilterInput({ filterDef, value, onChange }: TextFilterInputProps) {
  const isFuzzy = filterDef.dataType === "text_fuzzy";

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Input
          placeholder={`Buscar ${filterDef.label.toLowerCase()}...`}
          value={value.textValue || ""}
          onChange={(e) =>
            onChange({
              ...value,
              textValue: e.target.value,
              textMode: isFuzzy ? "fuzzy" : "contains",
            })
          }
          className="flex-1"
        />
        {value.textValue && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => onChange({ ...value, textValue: "" })}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      {isFuzzy && (
        <p className="text-xs text-text-muted">
          Busqueda aproximada activada
        </p>
      )}
    </div>
  );
}

interface CategoryFilterInputProps {
  filterDef: ExtendedFilterDefinition;
  value: SimpleFilterValue;
  onChange: (value: SimpleFilterValue) => void;
  options: FilterOption[];
}

function CategoryFilterInput({
  filterDef,
  value,
  onChange,
  options,
}: CategoryFilterInputProps) {
  const selectedValues = value.selectedValues || [];
  const [showAll, setShowAll] = useState(false);

  const displayOptions = showAll ? options : options.slice(0, 8);
  const hasMore = options.length > 8;

  const toggleValue = (optValue: string) => {
    const newSelected = selectedValues.includes(optValue)
      ? selectedValues.filter((v) => v !== optValue)
      : [...selectedValues, optValue];
    onChange({ ...value, selectedValues: newSelected });
  };

  const clearAll = () => {
    onChange({ ...value, selectedValues: [] });
  };

  return (
    <div className="space-y-3">
      {selectedValues.length > 0 && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-text-muted">
            {selectedValues.length} seleccionado
            {selectedValues.length !== 1 ? "s" : ""}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs"
            onClick={clearAll}
          >
            Limpiar
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {displayOptions.map((opt) => (
          <label
            key={opt.value}
            className={cn(
              "flex items-center gap-2 p-2 rounded-md cursor-pointer transition-colors",
              "border",
              selectedValues.includes(opt.value)
                ? "border-primary bg-primary-light"
                : "border-border-light hover:bg-background-sidebar"
            )}
          >
            <Checkbox
              checked={selectedValues.includes(opt.value)}
              onCheckedChange={() => toggleValue(opt.value)}
            />
            <span className="text-sm truncate">{opt.label}</span>
          </label>
        ))}
      </div>

      {hasMore && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full text-xs"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? (
            <>
              <ChevronUp className="h-3 w-3 mr-1" />
              Mostrar menos
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3 mr-1" />
              Mostrar {options.length - 8} mas
            </>
          )}
        </Button>
      )}
    </div>
  );
}

interface NumericFilterInputProps {
  filterDef: ExtendedFilterDefinition;
  value: SimpleFilterValue;
  onChange: (value: SimpleFilterValue) => void;
}

function NumericFilterInput({
  filterDef,
  value,
  onChange,
}: NumericFilterInputProps) {
  const isPercent = filterDef.unit === "percent";
  const unit = isPercent ? "%" : "";
  const mode = value.rangeMode || "range";

  return (
    <div className="space-y-3">
      {/* Mode selector */}
      <div className="flex gap-2">
        <Button
          variant={mode === "range" ? "default" : "outline"}
          size="sm"
          className="flex-1 text-xs"
          onClick={() =>
            onChange({ ...value, rangeMode: "range", singleValue: undefined })
          }
        >
          Entre
        </Button>
        <Button
          variant={mode === "gt" ? "default" : "outline"}
          size="sm"
          className="flex-1 text-xs"
          onClick={() =>
            onChange({
              ...value,
              rangeMode: "gt",
              rangeMin: undefined,
              rangeMax: undefined,
            })
          }
        >
          Mayor que
        </Button>
        <Button
          variant={mode === "lt" ? "default" : "outline"}
          size="sm"
          className="flex-1 text-xs"
          onClick={() =>
            onChange({
              ...value,
              rangeMode: "lt",
              rangeMin: undefined,
              rangeMax: undefined,
            })
          }
        >
          Menor que
        </Button>
      </div>

      {/* Input fields based on mode */}
      {mode === "range" ? (
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Label className="text-xs text-text-muted">Desde</Label>
            <div className="relative">
              <Input
                type="number"
                placeholder="Min"
                value={value.rangeMin ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    rangeMin: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="pr-6"
              />
              {unit && (
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted text-sm">
                  {unit}
                </span>
              )}
            </div>
          </div>
          <span className="text-text-muted mt-5">—</span>
          <div className="flex-1">
            <Label className="text-xs text-text-muted">Hasta</Label>
            <div className="relative">
              <Input
                type="number"
                placeholder="Max"
                value={value.rangeMax ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    rangeMax: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="pr-6"
              />
              {unit && (
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted text-sm">
                  {unit}
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="relative">
          <Input
            type="number"
            placeholder={mode === "gt" ? "Mayor que..." : "Menor que..."}
            value={value.singleValue ?? ""}
            onChange={(e) =>
              onChange({
                ...value,
                singleValue: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="pr-6"
          />
          {unit && (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted text-sm">
              {unit}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

interface BooleanFilterInputProps {
  filterDef: ExtendedFilterDefinition;
  value: SimpleFilterValue;
  onChange: (value: SimpleFilterValue) => void;
}

function BooleanFilterInput({
  filterDef,
  value,
  onChange,
}: BooleanFilterInputProps) {
  const boolValue = value.booleanValue;

  return (
    <div className="flex gap-2">
      <Button
        variant={boolValue === null || boolValue === undefined ? "default" : "outline"}
        size="sm"
        className="flex-1"
        onClick={() => onChange({ ...value, booleanValue: null })}
      >
        Cualquiera
      </Button>
      <Button
        variant={boolValue === true ? "default" : "outline"}
        size="sm"
        className="flex-1"
        onClick={() => onChange({ ...value, booleanValue: true })}
      >
        Si
      </Button>
      <Button
        variant={boolValue === false ? "default" : "outline"}
        size="sm"
        className="flex-1"
        onClick={() => onChange({ ...value, booleanValue: false })}
      >
        No
      </Button>
    </div>
  );
}

interface ExposureFilterInputProps {
  filterDef: ExtendedFilterDefinition;
  value: SimpleFilterValue;
  onChange: (value: SimpleFilterValue) => void;
  options: FilterOption[];
  loadingOptions: boolean;
}

function ExposureFilterInput({
  filterDef,
  value,
  onChange,
  options,
  loadingOptions,
}: ExposureFilterInputProps) {
  const mode = value.exposureMode || "exists";

  return (
    <div className="space-y-3">
      {/* Subtype selector */}
      <div>
        <Label className="text-xs text-text-muted mb-1 block">
          Seleccionar {filterDef.label.toLowerCase()}
        </Label>
        <Select
          value={value.exposureSubtype || ""}
          onValueChange={(v) =>
            onChange({ ...value, exposureSubtype: v || undefined })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue
              placeholder={
                loadingOptions ? "Cargando..." : `Seleccionar ${filterDef.label.toLowerCase()}`
              }
            />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Mode selector - only show if subtype selected */}
      {value.exposureSubtype && (
        <>
          <div className="flex gap-2">
            <Button
              variant={mode === "exists" ? "default" : "outline"}
              size="sm"
              className="flex-1 text-xs"
              onClick={() =>
                onChange({ ...value, exposureMode: "exists", exposureWeight: undefined })
              }
            >
              Tiene exposicion
            </Button>
            <Button
              variant={mode === "gte" ? "default" : "outline"}
              size="sm"
              className="flex-1 text-xs"
              onClick={() => onChange({ ...value, exposureMode: "gte" })}
            >
              Peso minimo
            </Button>
          </div>

          {mode === "gte" && (
            <div className="relative">
              <Input
                type="number"
                placeholder="Peso minimo..."
                value={value.exposureWeight ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    exposureWeight: e.target.value
                      ? Number(e.target.value)
                      : undefined,
                  })
                }
                min={0}
                max={100}
                className="pr-6"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted text-sm">
                %
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ============================================================================
// Filter Field Component (Renders appropriate input for filter type)
// ============================================================================

interface FilterFieldProps {
  filterDef: ExtendedFilterDefinition;
  value: SimpleFilterValue;
  onChange: (value: SimpleFilterValue) => void;
  exposureOptions: Record<string, FilterOption[]>;
  loadingExposureOptions: Record<string, boolean>;
  onLoadExposureOptions: (exposureType: string, endpoint: string) => void;
}

function FilterField({
  filterDef,
  value,
  onChange,
  exposureOptions,
  loadingExposureOptions,
  onLoadExposureOptions,
}: FilterFieldProps) {
  // Load exposure options if needed
  useEffect(() => {
    if (
      filterDef.loadOptionsFrom &&
      filterDef.exposureType &&
      !exposureOptions[filterDef.exposureType]
    ) {
      onLoadExposureOptions(filterDef.exposureType, filterDef.loadOptionsFrom);
    }
  }, [filterDef, exposureOptions, onLoadExposureOptions]);

  const options = filterDef.options || [];
  const expOptions = filterDef.exposureType
    ? exposureOptions[filterDef.exposureType] || []
    : [];
  const loadingExp = filterDef.exposureType
    ? loadingExposureOptions[filterDef.exposureType] || false
    : false;

  // Check if filter has a value set
  const hasValue = useMemo(() => {
    const conditions = simpleValueToConditions(value);
    return conditions.length > 0;
  }, [value]);

  return (
    <div
      className={cn(
        "p-4 rounded-lg border transition-colors",
        hasValue
          ? "border-primary bg-primary-light/30"
          : "border-border-light bg-white"
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-text-primary text-sm">
          {filterDef.label}
        </h4>
        {hasValue && (
          <Badge variant="secondary" className="text-xs">
            Activo
          </Badge>
        )}
      </div>

      {/* Text input */}
      {(filterDef.dataType === "text" ||
        filterDef.dataType === "text_fuzzy") && (
        <TextFilterInput
          filterDef={filterDef}
          value={value}
          onChange={onChange}
        />
      )}

      {/* Category multi-select */}
      {filterDef.dataType === "category" && (
        <CategoryFilterInput
          filterDef={filterDef}
          value={value}
          onChange={onChange}
          options={options}
        />
      )}

      {/* Numeric/Percent range */}
      {(filterDef.dataType === "number" ||
        filterDef.dataType === "percent") && (
        <NumericFilterInput
          filterDef={filterDef}
          value={value}
          onChange={onChange}
        />
      )}

      {/* Boolean toggle */}
      {filterDef.dataType === "boolean" && (
        <BooleanFilterInput
          filterDef={filterDef}
          value={value}
          onChange={onChange}
        />
      )}

      {/* Exposure selector */}
      {filterDef.dataType === "exposure" && (
        <ExposureFilterInput
          filterDef={filterDef}
          value={value}
          onChange={onChange}
          options={expOptions}
          loadingOptions={loadingExp}
        />
      )}

      {/* Exposure fuzzy (top10positions) */}
      {filterDef.dataType === "exposure_fuzzy" && (
        <TextFilterInput
          filterDef={filterDef}
          value={value}
          onChange={onChange}
        />
      )}
    </div>
  );
}

// ============================================================================
// Category Tab Content
// ============================================================================

interface CategoryTabContentProps {
  category: FilterCategoryConfig;
  filterValues: Map<string, SimpleFilterValue>;
  onFilterChange: (filterId: string, value: SimpleFilterValue) => void;
  exposureOptions: Record<string, FilterOption[]>;
  loadingExposureOptions: Record<string, boolean>;
  onLoadExposureOptions: (exposureType: string, endpoint: string) => void;
}

function CategoryTabContent({
  category,
  filterValues,
  onFilterChange,
  exposureOptions,
  loadingExposureOptions,
  onLoadExposureOptions,
}: CategoryTabContentProps) {
  // Collect all filters from category and its children
  const allFilters = useMemo(() => {
    const filters: { filter: ExtendedFilterDefinition; subcategoryLabel?: string }[] = [];

    if (category.filters) {
      category.filters.forEach((f) => filters.push({ filter: f }));
    }

    if (category.children) {
      category.children.forEach((child) => {
        if (child.filters) {
          child.filters.forEach((f) =>
            filters.push({ filter: f, subcategoryLabel: child.label })
          );
        }
      });
    }

    return filters;
  }, [category]);

  // Group filters by subcategory
  const groupedFilters = useMemo(() => {
    const groups = new Map<string, ExtendedFilterDefinition[]>();

    allFilters.forEach(({ filter, subcategoryLabel }) => {
      const key = subcategoryLabel || "main";
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(filter);
    });

    return groups;
  }, [allFilters]);

  return (
    <ScrollArea className="h-[500px]">
      <div className="p-4 space-y-6">
        {Array.from(groupedFilters.entries()).map(([groupLabel, filters]) => (
          <div key={groupLabel}>
            {groupLabel !== "main" && (
              <h3 className="text-sm font-semibold text-text-secondary mb-3 flex items-center gap-2">
                <div className="h-px flex-1 bg-border-light" />
                <span>{groupLabel}</span>
                <div className="h-px flex-1 bg-border-light" />
              </h3>
            )}

            <div className="space-y-3">
              {filters.map((filterDef) => {
                const currentValue = filterValues.get(filterDef.id) || {
                  filterId: filterDef.id,
                  filterDef,
                };

                return (
                  <FilterField
                    key={filterDef.id}
                    filterDef={filterDef}
                    value={currentValue}
                    onChange={(newValue) =>
                      onFilterChange(filterDef.id, newValue)
                    }
                    exposureOptions={exposureOptions}
                    loadingExposureOptions={loadingExposureOptions}
                    onLoadExposureOptions={onLoadExposureOptions}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}

// ============================================================================
// Active Filters Summary
// ============================================================================

interface ActiveFiltersSummaryProps {
  filterValues: Map<string, SimpleFilterValue>;
  onRemoveFilter: (filterId: string) => void;
}

function ActiveFiltersSummary({
  filterValues,
  onRemoveFilter,
}: ActiveFiltersSummaryProps) {
  const activeFilters = useMemo(() => {
    const active: { id: string; label: string; summary: string }[] = [];

    filterValues.forEach((value, id) => {
      const conditions = simpleValueToConditions(value);
      if (conditions.length > 0) {
        let summary = "";
        const { filterDef } = value;

        // Generate summary based on type
        if (value.textValue) {
          summary = `"${value.textValue}"`;
        } else if (value.selectedValues && value.selectedValues.length > 0) {
          // Translate values using options
          const labels = value.selectedValues.map((v) => {
            const opt = filterDef.options?.find((o) => o.value === v);
            return opt?.label || v;
          });
          summary =
            labels.length <= 2 ? labels.join(", ") : `${labels.length} valores`;
        } else if (value.rangeMode === "range") {
          if (value.rangeMin !== undefined && value.rangeMax !== undefined) {
            summary = `${value.rangeMin} - ${value.rangeMax}${filterDef.unit === "percent" ? "%" : ""}`;
          } else if (value.rangeMin !== undefined) {
            summary = `≥ ${value.rangeMin}${filterDef.unit === "percent" ? "%" : ""}`;
          } else if (value.rangeMax !== undefined) {
            summary = `≤ ${value.rangeMax}${filterDef.unit === "percent" ? "%" : ""}`;
          }
        } else if (value.rangeMode === "gt" && value.singleValue !== undefined) {
          summary = `> ${value.singleValue}${filterDef.unit === "percent" ? "%" : ""}`;
        } else if (value.rangeMode === "lt" && value.singleValue !== undefined) {
          summary = `< ${value.singleValue}${filterDef.unit === "percent" ? "%" : ""}`;
        } else if (value.booleanValue !== null && value.booleanValue !== undefined) {
          summary = value.booleanValue ? "Si" : "No";
        } else if (value.exposureSubtype) {
          summary =
            value.exposureMode === "gte" && value.exposureWeight
              ? `${value.exposureSubtype} ≥ ${value.exposureWeight}%`
              : value.exposureSubtype;
        }

        active.push({
          id,
          label: filterDef.labelShort || filterDef.label,
          summary,
        });
      }
    });

    return active;
  }, [filterValues]);

  if (activeFilters.length === 0) {
    return null;
  }

  return (
    <div className="px-6 py-3 bg-background-sidebar border-b border-border-light">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-medium text-text-secondary">
          Filtros activos:
        </span>
        {activeFilters.map(({ id, label, summary }) => (
          <Badge
            key={id}
            variant="secondary"
            className="flex items-center gap-1 pr-1"
          >
            <span className="font-medium">{label}:</span>
            <span className="text-text-muted">{summary}</span>
            <button
              onClick={() => onRemoveFilter(id)}
              className="ml-1 p-0.5 rounded hover:bg-background-app"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

const SEARCH_TEXT_GROUP_ID = "search_text_group";

export function SimpleFiltersModal() {
  const {
    advancedFiltersOpen,
    setAdvancedFiltersOpen,
    querySpec,
    updateFilters,
  } = useSearchStore();

  // Local state for filter values
  const [filterValues, setFilterValues] = useState<Map<string, SimpleFilterValue>>(
    new Map()
  );
  const [activeTab, setActiveTab] = useState("identification");
  const [searchQuery, setSearchQuery] = useState("");

  // Exposure options state
  const [exposureOptions, setExposureOptions] = useState<
    Record<string, FilterOption[]>
  >({});
  const [loadingExposureOptions, setLoadingExposureOptions] = useState<
    Record<string, boolean>
  >({});

  // Find search text group to preserve
  const searchTextGroup = useMemo(() => {
    return querySpec.filters.children.find(
      (child) => "id" in child && child.id === SEARCH_TEXT_GROUP_ID
    );
  }, [querySpec.filters.children]);

  // Reset state when modal opens
  useEffect(() => {
    if (advancedFiltersOpen) {
      // Initialize filter values from current querySpec
      // For now, start fresh - could parse existing filters later
      setFilterValues(new Map());
      setSearchQuery("");
    }
  }, [advancedFiltersOpen]);

  // Load exposure options
  const loadExposureOptions = useCallback(
    async (exposureType: string, endpoint: string) => {
      if (exposureOptions[exposureType] || loadingExposureOptions[exposureType]) {
        return;
      }

      setLoadingExposureOptions((prev) => ({ ...prev, [exposureType]: true }));

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
        const fullUrl = endpoint.startsWith("http")
          ? endpoint
          : `${apiUrl}${endpoint.replace("/api/v1", "")}`;

        const response = await fetch(fullUrl);
        if (response.ok) {
          const data = await response.json();
          const options: FilterOption[] = data.options.map((opt: string) => ({
            value: opt,
            label: opt,
          }));
          setExposureOptions((prev) => ({ ...prev, [exposureType]: options }));
        }
      } catch (error) {
        console.error(`Failed to load exposure options for ${exposureType}:`, error);
      } finally {
        setLoadingExposureOptions((prev) => ({ ...prev, [exposureType]: false }));
      }
    },
    [exposureOptions, loadingExposureOptions]
  );

  // Handle filter value change
  const handleFilterChange = useCallback(
    (filterId: string, value: SimpleFilterValue) => {
      setFilterValues((prev) => {
        const next = new Map(prev);
        next.set(filterId, value);
        return next;
      });
    },
    []
  );

  // Handle remove filter
  const handleRemoveFilter = useCallback((filterId: string) => {
    setFilterValues((prev) => {
      const next = new Map(prev);
      const existing = next.get(filterId);
      if (existing) {
        // Reset the filter value
        next.set(filterId, {
          filterId,
          filterDef: existing.filterDef,
        });
      }
      return next;
    });
  }, []);

  // Handle apply
  const handleApply = useCallback(() => {
    const newFilters = buildFilterGroup(filterValues, searchTextGroup);
    updateFilters(newFilters);
    setAdvancedFiltersOpen(false);
  }, [filterValues, searchTextGroup, updateFilters, setAdvancedFiltersOpen]);

  // Handle clear
  const handleClear = useCallback(() => {
    setFilterValues(new Map());
  }, []);

  // Handle cancel
  const handleCancel = useCallback(() => {
    setAdvancedFiltersOpen(false);
  }, [setAdvancedFiltersOpen]);

  // Count active filters
  const activeFilterCount = countActiveFilters(filterValues);

  // Filter categories for search
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return FILTER_CATEGORIES;

    const query = searchQuery.toLowerCase();
    return FILTER_CATEGORIES.filter((cat) => {
      // Check category name
      if (cat.label.toLowerCase().includes(query)) return true;

      // Check filters in category
      if (cat.filters?.some((f) => f.label.toLowerCase().includes(query)))
        return true;

      // Check children
      if (
        cat.children?.some(
          (child) =>
            child.label.toLowerCase().includes(query) ||
            child.filters?.some((f) => f.label.toLowerCase().includes(query))
        )
      )
        return true;

      return false;
    });
  }, [searchQuery]);

  return (
    <Dialog open={advancedFiltersOpen} onOpenChange={setAdvancedFiltersOpen}>
      <DialogContent className="max-w-4xl w-[95vw] h-[85vh] max-h-[700px] flex flex-col p-0">
        <DialogHeader className="px-6 py-4 border-b border-border-light shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-primary" />
              Filtros
              {activeFilterCount > 0 && (
                <Badge className="ml-2">{activeFilterCount}</Badge>
              )}
            </DialogTitle>

            {/* Search */}
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <Input
                placeholder="Buscar filtros..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
            </div>
          </div>
        </DialogHeader>

        {/* Active filters summary */}
        <ActiveFiltersSummary
          filterValues={filterValues}
          onRemoveFilter={handleRemoveFilter}
        />

        {/* Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 flex flex-col overflow-hidden"
        >
          <div className="border-b border-border-light px-6">
            <TabsList className="h-12 bg-transparent p-0 gap-1">
              {filteredCategories.map((cat) => {
                // Count active filters in this category
                let catFilterCount = 0;
                const catFilters = cat.filters || [];
                const childFilters =
                  cat.children?.flatMap((c) => c.filters || []) || [];
                [...catFilters, ...childFilters].forEach((f) => {
                  const value = filterValues.get(f.id);
                  if (value && simpleValueToConditions(value).length > 0) {
                    catFilterCount++;
                  }
                });

                return (
                  <TabsTrigger
                    key={cat.id}
                    value={cat.id}
                    className={cn(
                      "data-[state=active]:bg-primary data-[state=active]:text-white",
                      "px-4 py-2 rounded-t-lg text-sm font-medium",
                      "transition-colors"
                    )}
                  >
                    <cat.icon className="h-4 w-4 mr-2" />
                    {cat.label}
                    {catFilterCount > 0 && (
                      <span className="ml-2 px-1.5 py-0.5 text-xs rounded-full bg-white/20">
                        {catFilterCount}
                      </span>
                    )}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>

          {/* Tab content */}
          {filteredCategories.map((cat) => (
            <TabsContent
              key={cat.id}
              value={cat.id}
              className="flex-1 overflow-hidden m-0"
            >
              <CategoryTabContent
                category={cat}
                filterValues={filterValues}
                onFilterChange={handleFilterChange}
                exposureOptions={exposureOptions}
                loadingExposureOptions={loadingExposureOptions}
                onLoadExposureOptions={loadExposureOptions}
              />
            </TabsContent>
          ))}
        </Tabs>

        <DialogFooter className="px-6 py-4 border-t border-border-light shrink-0">
          <div className="flex items-center justify-between w-full">
            <Button
              variant="ghost"
              onClick={handleClear}
              className="text-text-muted hover:text-state-negative"
              disabled={activeFilterCount === 0}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Limpiar todo
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleCancel}>
                Cancelar
              </Button>
              <Button onClick={handleApply}>
                Aplicar filtros
                {activeFilterCount > 0 && ` (${activeFilterCount})`}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
