"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Filter,
  Trash2,
  Search,
  X,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { useIsMobile } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";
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
import { Badge } from "@/components/ui/badge";
import { ConfirmationBanner } from "@/components/ui/confirmation-banner";
import { useSearchStore } from "@/lib/store";
import { generateId } from "@/lib/utils";
import type { FilterGroup, FilterCondition, FilterOperator } from "@/types";
import { FILTER_CATEGORIES, getAllFilters } from "./filter-config";
import type {
  FilterCategoryConfig,
  ExtendedFilterDefinition,
  FilterOption,
} from "./filter-types";
import {
  parseAllFilters,
  type ParsedFilter,
} from "./filter-parsing";
import { resolveLabel } from "./filter-types";
import { useTranslation, type TranslationKey } from "@/lib/i18n";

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
      // Use "contains" for comma-separated list fields, "equals" for exact match
      const operator: FilterOperator = filterDef.useContainsOperator ? "contains" : "equals";

      if (value.selectedValues.length === 1) {
        // Single value
        conditions.push({
          id: generateId(),
          type: "column",
          column: filterDef.column!,
          operator,
          value: value.selectedValues[0],
        });
      } else {
        // Multiple values = OR group
        const orGroup: FilterGroup = {
          id: generateId(),
          logicalOperator: "OR",
          children: value.selectedValues.map((v) => ({
            id: generateId(),
            type: "column" as const,
            column: filterDef.column!,
            operator,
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
      if (
        value.exposureMode === "gte" &&
        value.exposureWeight !== undefined
      ) {
        // Minimum weight mode
        conditions.push({
          id: generateId(),
          type: "exposure",
          exposureType: filterDef.exposureType!,
          exposureSubtype: value.textValue.trim(),
          exposureField: "weight",
          operator: "gte",
          value: value.exposureWeight / 100, // Convert to decimal
        });
      } else {
        // Fuzzy search mode (exists)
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
  }

  return conditions;
}

/**
 * Convert all simple filter values to a FilterGroup
 */
function buildFilterGroup(
  values: Map<string, SimpleFilterValue>,
  preserveSearchGroup?: FilterGroup | FilterCondition,
  preserveReadOnly?: (FilterCondition | FilterGroup)[]
): FilterGroup {
  const children: (FilterCondition | FilterGroup)[] = [];

  // Preserve search text group if it exists
  if (preserveSearchGroup) {
    children.push(preserveSearchGroup);
  }

  // Preserve read-only filters (AI-generated with unsupported operators)
  if (preserveReadOnly && preserveReadOnly.length > 0) {
    children.push(...preserveReadOnly);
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

/**
 * Parse existing FilterCondition/FilterGroup from querySpec back to SimpleFilterValue
 */
function parseExistingFilters(
  filterGroup: FilterGroup,
  allFilterDefs: ExtendedFilterDefinition[],
  searchGroupId: string
): Map<string, SimpleFilterValue> {
  const result = new Map<string, SimpleFilterValue>();

  function findFilterDefByColumn(column: string): ExtendedFilterDefinition | undefined {
    return allFilterDefs.find((f) => f.column === column);
  }

  function findFilterDefByExposureType(exposureType: string): ExtendedFilterDefinition | undefined {
    return allFilterDefs.find((f) => f.exposureType === exposureType);
  }

  function processCondition(condition: FilterCondition) {
    // Skip search text group
    if (condition.id === searchGroupId) return;

    if (condition.type === "column" && condition.column) {
      const filterDef = findFilterDefByColumn(condition.column);
      if (!filterDef) return;

      const existing = result.get(filterDef.id) || {
        filterId: filterDef.id,
        filterDef,
      };

      // Text fields
      if (filterDef.dataType === "text" || filterDef.dataType === "text_fuzzy") {
        existing.textValue = String(condition.value || "");
        existing.textMode = condition.operator === "fuzzy" ? "fuzzy" : "contains";
      }

      // Category fields - single value
      if (filterDef.dataType === "category") {
        if (condition.operator === "equals") {
          existing.selectedValues = [String(condition.value)];
        }
      }

      // Numeric/Percent fields
      if (filterDef.dataType === "number" || filterDef.dataType === "percent") {
        const multiplier = filterDef.unit === "percent" ? 100 : 1;

        if (condition.operator === "between" && Array.isArray(condition.value)) {
          existing.rangeMode = "range";
          existing.rangeMin = condition.value[0] * multiplier;
          existing.rangeMax = condition.value[1] * multiplier;
        } else if (condition.operator === "gte") {
          existing.rangeMode = "range";
          existing.rangeMin = Number(condition.value) * multiplier;
        } else if (condition.operator === "lte") {
          existing.rangeMode = "range";
          existing.rangeMax = Number(condition.value) * multiplier;
        } else if (condition.operator === "gt") {
          existing.rangeMode = "gt";
          existing.singleValue = Number(condition.value) * multiplier;
        } else if (condition.operator === "lt") {
          existing.rangeMode = "lt";
          existing.singleValue = Number(condition.value) * multiplier;
        }
      }

      // Boolean fields
      if (filterDef.dataType === "boolean") {
        existing.booleanValue = condition.value === true;
      }

      result.set(filterDef.id, existing);
    }

    // Exposure fields
    if (condition.type === "exposure" && condition.exposureType) {
      const filterDef = findFilterDefByExposureType(condition.exposureType);
      if (!filterDef) return;

      const existing = result.get(filterDef.id) || {
        filterId: filterDef.id,
        filterDef,
      };

      if (filterDef.dataType === "exposure") {
        existing.exposureSubtype = condition.exposureSubtype;
        if (condition.operator === "exists") {
          existing.exposureMode = "exists";
        } else if (condition.operator === "gte" && condition.exposureField === "weight") {
          existing.exposureMode = "gte";
          existing.exposureWeight = Number(condition.value) * 100;
        }
      }

      if (filterDef.dataType === "exposure_fuzzy") {
        existing.textValue = condition.exposureSubtype || String(condition.value || "");
        if (condition.operator === "gte" && condition.exposureField === "weight") {
          existing.exposureMode = "gte";
          existing.exposureWeight = Number(condition.value) * 100;
        } else {
          existing.exposureMode = "exists";
        }
      }

      result.set(filterDef.id, existing);
    }
  }

  function processGroup(group: FilterGroup) {
    // Skip search text group
    if (group.id === searchGroupId) return;

    for (const child of group.children) {
      if ("logicalOperator" in child) {
        // It's a FilterGroup
        const childGroup = child as FilterGroup;

        // Check if it's an OR group for category multi-select
        if (childGroup.logicalOperator === "OR" && childGroup.children.length > 0) {
          const firstChild = childGroup.children[0];
          if ("column" in firstChild && firstChild.type === "column") {
            const filterDef = findFilterDefByColumn(firstChild.column!);
            if (filterDef && filterDef.dataType === "category") {
              // Collect all values from the OR group
              const selectedValues: string[] = [];
              for (const orChild of childGroup.children) {
                if ("value" in orChild && orChild.type === "column") {
                  selectedValues.push(String(orChild.value));
                }
              }
              if (selectedValues.length > 0) {
                result.set(filterDef.id, {
                  filterId: filterDef.id,
                  filterDef,
                  selectedValues,
                });
              }
              continue;
            }
          }
        }

        // Otherwise recurse
        processGroup(childGroup);
      } else {
        // It's a FilterCondition
        processCondition(child as FilterCondition);
      }
    }
  }

  processGroup(filterGroup);
  return result;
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
  const { t } = useTranslation();
  const isFuzzy = filterDef.dataType === "text_fuzzy";
  const label = resolveLabel(filterDef.i18nKey, filterDef.label, t as (k: string) => string);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Input
          placeholder={t("filters.searchIn" as TranslationKey).replace("{label}", label.toLowerCase())}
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
          {t("filters.fuzzyEnabled" as TranslationKey)}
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
  isLoading?: boolean;
}

function CategoryFilterInput({
  filterDef,
  value,
  onChange,
  options,
  isLoading = false,
}: CategoryFilterInputProps) {
  const { t } = useTranslation();
  const rl = (key: string | undefined, fb: string) => resolveLabel(key, fb, t as (k: string) => string);
  const selectedValues = value.selectedValues || [];
  const [showAll, setShowAll] = useState(false);

  // Show loading state
  if (isLoading) {
    return (
      <div className="text-sm text-text-muted italic py-2 flex items-center gap-2">
        <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
        {t("filters.loadingOptions" as TranslationKey)}
      </div>
    );
  }

  // If no options after loading, show a message
  if (!options || options.length === 0) {
    return (
      <div className="text-sm text-text-muted italic py-2">
        {t("filters.noOptions" as TranslationKey)}
      </div>
    );
  }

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
            {t("filters.nSelected" as TranslationKey).replace("{n}", String(selectedValues.length))}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs"
            onClick={clearAll}
          >
            {t("filters.clearAllShort" as TranslationKey)}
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
            <span className="text-sm truncate">{rl(opt.i18nKey, opt.label)}</span>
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
              {t("action.showLess" as TranslationKey)}
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3 mr-1" />
              {t("filters.showNMore" as TranslationKey).replace("{n}", String(options.length - 8))}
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
  compact?: boolean;
}

type RangeMode = "range" | "gt" | "lt";

function NumericFilterInput({
  filterDef,
  value,
  onChange,
  compact = false,
}: NumericFilterInputProps) {
  const { t } = useTranslation();
  const isPercent = filterDef.unit === "percent";
  const unit = isPercent ? "%" : "";
  const mode = value.rangeMode || "range";

  const rangeModeLabel = (m: RangeMode) => {
    if (m === "range") return t("filters.between" as TranslationKey);
    if (m === "gt") return t("filters.greaterThan" as TranslationKey);
    return t("filters.lessThan" as TranslationKey);
  };

  // State for pending mode change confirmation
  const [pendingMode, setPendingMode] = useState<RangeMode | null>(null);

  // Check if current mode has values
  const hasCurrentValues = useMemo(() => {
    if (mode === "range") {
      return value.rangeMin !== undefined || value.rangeMax !== undefined;
    }
    return value.singleValue !== undefined;
  }, [mode, value.rangeMin, value.rangeMax, value.singleValue]);

  // Handle mode change request
  const handleModeChange = (newMode: RangeMode) => {
    if (newMode === mode) return;

    if (hasCurrentValues) {
      // Show confirmation
      setPendingMode(newMode);
    } else {
      // No values, change immediately
      applyModeChange(newMode);
    }
  };

  // Apply the mode change
  const applyModeChange = (newMode: RangeMode) => {
    if (newMode === "range") {
      onChange({ ...value, rangeMode: "range", singleValue: undefined });
    } else {
      onChange({
        ...value,
        rangeMode: newMode,
        rangeMin: undefined,
        rangeMax: undefined,
      });
    }
    setPendingMode(null);
  };

  // Compact version for grid layout
  if (compact) {
    return (
      <div className="space-y-2">
        {/* Compact mode selector */}
        <div className="flex gap-1">
          <Button
            variant={mode === "range" ? "default" : "outline"}
            size="sm"
            className="flex-1 text-xs h-7 px-2"
            onClick={() => handleModeChange("range")}
          >
            {rangeModeLabel("range")}
          </Button>
          <Button
            variant={mode === "gt" ? "default" : "outline"}
            size="sm"
            className="flex-1 text-xs h-7 px-2"
            onClick={() => handleModeChange("gt")}
          >
            &gt;
          </Button>
          <Button
            variant={mode === "lt" ? "default" : "outline"}
            size="sm"
            className="flex-1 text-xs h-7 px-2"
            onClick={() => handleModeChange("lt")}
          >
            &lt;
          </Button>
        </div>

        {/* Confirmation banner */}
        {pendingMode && (
          <ConfirmationBanner
            variant="warning"
            size="sm"
            message={t("filters.changeTo" as TranslationKey).replace("{mode}", rangeModeLabel(pendingMode))}
            description={t("filters.clearConfirm" as TranslationKey)}
            confirmText={t("filters.yes" as TranslationKey)}
            cancelText={t("filters.no" as TranslationKey)}
            onConfirm={() => applyModeChange(pendingMode)}
            onCancel={() => setPendingMode(null)}
          />
        )}

        {/* Compact input fields */}
        {mode === "range" ? (
          <div className="flex items-center gap-1">
            <div className="relative flex-1">
              <Input
                type="number"
                placeholder={t("filters.min" as TranslationKey)}
                value={value.rangeMin ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    rangeMode: "range",
                    rangeMin: e.target.value !== "" ? Number(e.target.value) : undefined,
                  })
                }
                className="h-8 text-sm pr-5"
              />
              {unit && (
                <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-text-muted text-xs">
                  {unit}
                </span>
              )}
            </div>
            <span className="text-text-muted text-xs">-</span>
            <div className="relative flex-1">
              <Input
                type="number"
                placeholder={t("filters.max" as TranslationKey)}
                value={value.rangeMax ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    rangeMode: "range",
                    rangeMax: e.target.value !== "" ? Number(e.target.value) : undefined,
                  })
                }
                className="h-8 text-sm pr-5"
              />
              {unit && (
                <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-text-muted text-xs">
                  {unit}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="relative">
            <Input
              type="number"
              placeholder={mode === "gt" ? t("filters.greaterThanPlaceholder" as TranslationKey) : t("filters.lessThanPlaceholder" as TranslationKey)}
              value={value.singleValue ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  rangeMode: mode,
                  singleValue: e.target.value !== "" ? Number(e.target.value) : undefined,
                })
              }
              className="h-8 text-sm pr-5"
            />
            {unit && (
              <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-text-muted text-xs">
                {unit}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Full version (original)
  return (
    <div className="space-y-3">
      {/* Mode selector */}
      <div className="flex gap-2">
        <Button
          variant={mode === "range" ? "default" : "outline"}
          size="sm"
          className="flex-1 text-xs"
          onClick={() => handleModeChange("range")}
        >
          {rangeModeLabel("range")}
        </Button>
        <Button
          variant={mode === "gt" ? "default" : "outline"}
          size="sm"
          className="flex-1 text-xs"
          onClick={() => handleModeChange("gt")}
        >
          {rangeModeLabel("gt")}
        </Button>
        <Button
          variant={mode === "lt" ? "default" : "outline"}
          size="sm"
          className="flex-1 text-xs"
          onClick={() => handleModeChange("lt")}
        >
          {rangeModeLabel("lt")}
        </Button>
      </div>

      {/* Confirmation banner */}
      {pendingMode && (
        <ConfirmationBanner
          variant="warning"
          size="sm"
          message={t("filters.changeFromTo" as TranslationKey).replace("{from}", rangeModeLabel(mode)).replace("{to}", rangeModeLabel(pendingMode))}
          description={t("filters.clearConfirmFilter" as TranslationKey)}
          confirmText={t("filters.change" as TranslationKey)}
          cancelText={t("filters.keep" as TranslationKey)}
          onConfirm={() => applyModeChange(pendingMode)}
          onCancel={() => setPendingMode(null)}
        />
      )}

      {/* Input fields based on mode */}
      {mode === "range" ? (
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Label className="text-xs text-text-muted">{t("filters.from" as TranslationKey)}</Label>
            <div className="relative">
              <Input
                type="number"
                placeholder={t("filters.min" as TranslationKey)}
                value={value.rangeMin ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    rangeMode: "range",
                    rangeMin: e.target.value !== "" ? Number(e.target.value) : undefined,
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
            <Label className="text-xs text-text-muted">{t("filters.to" as TranslationKey)}</Label>
            <div className="relative">
              <Input
                type="number"
                placeholder={t("filters.max" as TranslationKey)}
                value={value.rangeMax ?? ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    rangeMode: "range",
                    rangeMax: e.target.value !== "" ? Number(e.target.value) : undefined,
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
            placeholder={mode === "gt" ? t("filters.greaterThanPlaceholder" as TranslationKey) : t("filters.lessThanPlaceholder" as TranslationKey)}
            value={value.singleValue ?? ""}
            onChange={(e) =>
              onChange({
                ...value,
                rangeMode: mode,
                singleValue: e.target.value !== "" ? Number(e.target.value) : undefined,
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
  const { t } = useTranslation();
  const boolValue = value.booleanValue;

  return (
    <div className="flex gap-2">
      <Button
        variant={boolValue === null || boolValue === undefined ? "default" : "outline"}
        size="sm"
        className="flex-1"
        onClick={() => onChange({ ...value, booleanValue: null })}
      >
        {t("filters.any" as TranslationKey)}
      </Button>
      <Button
        variant={boolValue === true ? "default" : "outline"}
        size="sm"
        className="flex-1"
        onClick={() => onChange({ ...value, booleanValue: true })}
      >
        {t("filters.yes" as TranslationKey)}
      </Button>
      <Button
        variant={boolValue === false ? "default" : "outline"}
        size="sm"
        className="flex-1"
        onClick={() => onChange({ ...value, booleanValue: false })}
      >
        {t("filters.no" as TranslationKey)}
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
  const { t } = useTranslation();
  const rl = (key: string | undefined, fb: string) => resolveLabel(key, fb, t as (k: string) => string);
  const mode = value.exposureMode || "exists";
  const label = rl(filterDef.i18nKey, filterDef.label);

  return (
    <div className="space-y-3">
      {/* Subtype selector */}
      <div>
        <Label className="text-xs text-text-muted mb-1 block">
          {t("filters.select" as TranslationKey)} {label.toLowerCase()}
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
                loadingOptions ? t("filters.loading" as TranslationKey) : `${t("filters.select" as TranslationKey)} ${label.toLowerCase()}`
              }
            />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {rl(opt.i18nKey, opt.label)}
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
              {t("filters.hasExposure" as TranslationKey)}
            </Button>
            <Button
              variant={mode === "gte" ? "default" : "outline"}
              size="sm"
              className="flex-1 text-xs"
              onClick={() => onChange({ ...value, exposureMode: "gte" })}
            >
              {t("filters.minWeight" as TranslationKey)}
            </Button>
          </div>

          {mode === "gte" && (
            <div className="relative">
              <Input
                type="number"
                placeholder={t("filters.minWeight" as TranslationKey)}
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

interface ExposureFuzzyFilterInputProps {
  filterDef: ExtendedFilterDefinition;
  value: SimpleFilterValue;
  onChange: (value: SimpleFilterValue) => void;
}

function ExposureFuzzyFilterInput({
  filterDef,
  value,
  onChange,
}: ExposureFuzzyFilterInputProps) {
  const { t } = useTranslation();
  const label = resolveLabel(filterDef.i18nKey, filterDef.label, t as (k: string) => string);
  const mode = value.exposureMode || "exists";

  return (
    <div className="space-y-3">
      {/* Text input for company name */}
      <div className="flex items-center gap-2">
        <Input
          placeholder={t("filters.searchIn" as TranslationKey).replace("{label}", label.toLowerCase())}
          value={value.textValue || ""}
          onChange={(e) =>
            onChange({
              ...value,
              textValue: e.target.value,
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

      {/* Mode toggle - only show if text is entered */}
      {value.textValue && value.textValue.trim() && (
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
              {t("filters.hasPosition" as TranslationKey)}
            </Button>
            <Button
              variant={mode === "gte" ? "default" : "outline"}
              size="sm"
              className="flex-1 text-xs"
              onClick={() => onChange({ ...value, exposureMode: "gte" })}
            >
              {t("filters.minWeight" as TranslationKey)}
            </Button>
          </div>

          {mode === "gte" && (
            <div className="relative">
              <Input
                type="number"
                placeholder={t("filters.minWeight" as TranslationKey)}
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

          {mode === "exists" && (
            <p className="text-xs text-text-muted">
              {t("filters.fuzzyEnabled" as TranslationKey)}
            </p>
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
  columnOptions: Record<string, FilterOption[]>;
  loadingColumnOptions: Record<string, boolean>;
  onLoadColumnOptions: (column: string, endpoint: string) => void;
  compact?: boolean;
}

function FilterFieldHeader({ filterDef, hasValue, compact }: { filterDef: ExtendedFilterDefinition; hasValue: boolean; compact: boolean }) {
  const { t } = useTranslation();
  const rl = (key: string | undefined, fb: string) => resolveLabel(key, fb, t as (k: string) => string);
  const label = filterDef.i18nKeyShort
    ? rl(filterDef.i18nKeyShort, filterDef.labelShort || filterDef.label)
    : filterDef.labelShort
      ? filterDef.labelShort
      : rl(filterDef.i18nKey, filterDef.label);

  return (
    <div className={cn("flex items-center justify-between", compact ? "mb-2" : "mb-3")}>
      <h4 className={cn("font-medium text-text-primary", compact ? "text-xs" : "text-sm")}>
        {label}
      </h4>
      {hasValue && (
        <Badge variant="secondary" className="text-xs h-5 px-1.5">
          {t("admin.active" as TranslationKey)}
        </Badge>
      )}
    </div>
  );
}

function FilterField({
  filterDef,
  value,
  onChange,
  exposureOptions,
  loadingExposureOptions,
  onLoadExposureOptions,
  columnOptions,
  loadingColumnOptions,
  onLoadColumnOptions,
  compact = false,
}: FilterFieldProps) {
  // Load exposure options if needed (run once per exposureType)
  const exposureType = filterDef.exposureType;
  const loadOptionsFrom = filterDef.loadOptionsFrom;
  useEffect(() => {
    if (loadOptionsFrom && exposureType) {
      onLoadExposureOptions(exposureType, loadOptionsFrom);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exposureType, loadOptionsFrom]);

  // Load column options for category filters (run once per column)
  const columnName = filterDef.column;
  const dataType = filterDef.dataType;
  const hasStaticOptions = !!filterDef.options?.length;
  useEffect(() => {
    if (loadOptionsFrom && dataType === "category" && columnName && !hasStaticOptions) {
      onLoadColumnOptions(columnName, loadOptionsFrom);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnName, dataType, hasStaticOptions, loadOptionsFrom]);

  // Determine options: static options take priority, then dynamic column options
  const options = filterDef.options?.length
    ? filterDef.options
    : filterDef.column && columnOptions[filterDef.column]
      ? columnOptions[filterDef.column]
      : [];
  const isLoadingOptions = filterDef.column
    ? loadingColumnOptions[filterDef.column] || false
    : false;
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
        "rounded-lg border transition-colors",
        compact ? "p-3" : "p-4",
        hasValue
          ? "border-primary bg-primary-light/30"
          : "border-border-light bg-white"
      )}
    >
      <FilterFieldHeader filterDef={filterDef} hasValue={hasValue} compact={compact} />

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
          isLoading={isLoadingOptions}
        />
      )}

      {/* Numeric/Percent range */}
      {(filterDef.dataType === "number" ||
        filterDef.dataType === "percent") && (
        <NumericFilterInput
          filterDef={filterDef}
          value={value}
          onChange={onChange}
          compact={compact}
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

      {/* Exposure fuzzy (top10positions) with optional weight */}
      {filterDef.dataType === "exposure_fuzzy" && (
        <ExposureFuzzyFilterInput
          filterDef={filterDef}
          value={value}
          onChange={onChange}
        />
      )}
    </div>
  );
}

// ============================================================================
// Categories Sidebar
// ============================================================================

interface CategoriesSidebarProps {
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  filterValues: Map<string, SimpleFilterValue>;
  searchQuery: string;
}

function CategoriesSidebar({
  selectedCategoryId,
  onSelectCategory,
  filterValues,
  searchQuery,
}: CategoriesSidebarProps) {
  const { t } = useTranslation();
  const rl = (key: string | undefined, fb: string) => resolveLabel(key, fb, t as (k: string) => string);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(["risk", "exposure"]));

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

  // Count active filters in a category (including children)
  const countCategoryFilters = useCallback(
    (category: FilterCategoryConfig): number => {
      let count = 0;

      // Count filters in this category
      if (category.filters) {
        category.filters.forEach((f) => {
          const value = filterValues.get(f.id);
          if (value && simpleValueToConditions(value).length > 0) {
            count++;
          }
        });
      }

      // Count filters in children
      if (category.children) {
        category.children.forEach((child) => {
          count += countCategoryFilters(child);
        });
      }

      return count;
    },
    [filterValues]
  );

  const renderCategory = (
    category: FilterCategoryConfig,
    depth: number = 0
  ) => {
    const Icon = category.icon;
    const hasChildren = category.children && category.children.length > 0;
    const hasFilters = category.filters && category.filters.length > 0;
    const isExpanded = expandedIds.has(category.id);
    const isSelected = selectedCategoryId === category.id;
    const filterCount = countCategoryFilters(category);

    // Skip if searching and no match
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const hasMatchingFilters =
        category.filters?.some((f) =>
          f.label.toLowerCase().includes(query)
        ) ||
        category.children?.some((c) =>
          c.filters?.some((f) =>
            f.label.toLowerCase().includes(query)
          )
        );
      if (!hasMatchingFilters && !category.label.toLowerCase().includes(query)) {
        return null;
      }
    }

    return (
      <div key={category.id}>
        <button
          onClick={() => {
            if (hasChildren) {
              toggleExpand(category.id);
              // Select the first child with filters
              if (!isExpanded && category.children) {
                const firstChildWithFilters = category.children.find(c => c.filters && c.filters.length > 0);
                if (firstChildWithFilters) {
                  onSelectCategory(firstChildWithFilters.id);
                }
              }
            } else if (hasFilters) {
              onSelectCategory(category.id);
            }
          }}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2.5 text-sm rounded-lg transition-all duration-150",
            isSelected
              ? "bg-primary text-white font-medium shadow-sm"
              : "text-text-secondary hover:bg-background-sidebar hover:text-text-primary",
            depth > 0 && "ml-3 text-xs"
          )}
        >
          <Icon
            className={cn(
              "h-4 w-4 shrink-0",
              isSelected ? "text-white" : "text-text-muted"
            )}
          />
          <span className="truncate flex-1 text-left">{rl(category.i18nKey, category.label)}</span>
          {hasChildren && (
            <ChevronRight
              className={cn(
                "h-4 w-4 shrink-0 transition-transform duration-200",
                isExpanded && "rotate-90"
              )}
            />
          )}
          {filterCount > 0 && (
            <span
              className={cn(
                "text-xs px-1.5 py-0.5 rounded-full min-w-[20px] text-center",
                isSelected
                  ? "bg-white/20 text-white"
                  : "bg-primary text-white"
              )}
            >
              {filterCount}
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

// ============================================================================
// Category Content Panel
// ============================================================================

interface CategoryContentPanelProps {
  category: FilterCategoryConfig | null;
  filterValues: Map<string, SimpleFilterValue>;
  onFilterChange: (filterId: string, value: SimpleFilterValue) => void;
  exposureOptions: Record<string, FilterOption[]>;
  loadingExposureOptions: Record<string, boolean>;
  onLoadExposureOptions: (exposureType: string, endpoint: string) => void;
  columnOptions: Record<string, FilterOption[]>;
  loadingColumnOptions: Record<string, boolean>;
  onLoadColumnOptions: (column: string, endpoint: string) => void;
}

// Helper to check if a filter should be displayed in compact grid
function isCompactFilter(filterDef: ExtendedFilterDefinition): boolean {
  return filterDef.dataType === "number" || filterDef.dataType === "percent";
}

function CategoryContentPanel({
  category,
  filterValues,
  onFilterChange,
  exposureOptions,
  loadingExposureOptions,
  onLoadExposureOptions,
  columnOptions,
  loadingColumnOptions,
  onLoadColumnOptions,
}: CategoryContentPanelProps) {
  const { t } = useTranslation();
  const rl = (key: string | undefined, fb: string) => resolveLabel(key, fb, t as (k: string) => string);

  if (!category) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <div className="w-12 h-12 rounded-full bg-primary-light flex items-center justify-center mb-3">
          <Filter className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-sm font-medium text-text-primary mb-1">
          {t("filters.selectCategory" as TranslationKey)}
        </h3>
        <p className="text-xs text-text-muted">
          {t("filters.selectCategoryHint" as TranslationKey)}
        </p>
      </div>
    );
  }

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

  // Group filters by subcategory, and within each group separate compact from regular
  const groupedFilters = useMemo(() => {
    const groups = new Map<string, { compact: ExtendedFilterDefinition[]; regular: ExtendedFilterDefinition[] }>();

    allFilters.forEach(({ filter, subcategoryLabel }) => {
      const key = subcategoryLabel || "main";
      if (!groups.has(key)) {
        groups.set(key, { compact: [], regular: [] });
      }
      const group = groups.get(key)!;
      if (isCompactFilter(filter)) {
        group.compact.push(filter);
      } else {
        group.regular.push(filter);
      }
    });

    return groups;
  }, [allFilters]);

  // Helper to render a filter field
  const renderFilterField = (filterDef: ExtendedFilterDefinition, compact: boolean) => {
    const currentValue = filterValues.get(filterDef.id) || {
      filterId: filterDef.id,
      filterDef,
    };

    return (
      <FilterField
        key={filterDef.id}
        filterDef={filterDef}
        value={currentValue}
        onChange={(newValue) => onFilterChange(filterDef.id, newValue)}
        exposureOptions={exposureOptions}
        loadingExposureOptions={loadingExposureOptions}
        onLoadExposureOptions={onLoadExposureOptions}
        columnOptions={columnOptions}
        loadingColumnOptions={loadingColumnOptions}
        onLoadColumnOptions={onLoadColumnOptions}
        compact={compact}
      />
    );
  };

  return (
    <div className="h-full flex flex-col">
      {/* Category header */}
      <div className="px-4 py-2 border-b border-border-light bg-background-sidebar/30">
        <h3 className="font-medium text-text-primary flex items-center gap-2">
          {category.icon && <category.icon className="h-4 w-4 text-primary" />}
          {rl(category.i18nKey, category.label)}
        </h3>
        <p className="text-xs text-text-muted mt-0.5">
          {t("filters.filtersAvailable" as TranslationKey).replace("{n}", String(allFilters.length))}
        </p>
      </div>

      {/* Filters content */}
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-4">
          {Array.from(groupedFilters.entries()).map(([groupLabel, { compact, regular }]) => (
            <div key={groupLabel}>
              {groupLabel !== "main" && (
                <h3 className="text-sm font-semibold text-text-secondary mb-2 flex items-center gap-2">
                  <div className="h-px flex-1 bg-border-light" />
                  <span>{groupLabel}</span>
                  <div className="h-px flex-1 bg-border-light" />
                </h3>
              )}

              {/* Compact filters in 2-column grid */}
              {compact.length > 0 && (
                <div className="grid grid-cols-2 gap-2 mb-2">
                  {compact.map((filterDef) => renderFilterField(filterDef, true))}
                </div>
              )}

              {/* Regular filters in single column */}
              {regular.length > 0 && (
                <div className="space-y-2">
                  {regular.map((filterDef) => renderFilterField(filterDef, false))}
                </div>
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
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
  const { t } = useTranslation();
  const rl = (key: string | undefined, fb: string) => resolveLabel(key, fb, t as (k: string) => string);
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
            return opt ? rl(opt.i18nKey, opt.label) : v;
          });
          summary =
            labels.length <= 2 ? labels.join(", ") : t("filters.nValues" as TranslationKey).replace("{n}", String(labels.length));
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
          summary = value.booleanValue ? t("filters.yes" as TranslationKey) : t("filters.no" as TranslationKey);
        } else if (value.exposureSubtype) {
          summary =
            value.exposureMode === "gte" && value.exposureWeight
              ? `${value.exposureSubtype} ≥ ${value.exposureWeight}%`
              : value.exposureSubtype;
        }

        active.push({
          id,
          label: rl(filterDef.i18nKeyShort, filterDef.labelShort || "") || rl(filterDef.i18nKey, filterDef.label),
          summary,
        });
      }
    });

    return active;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterValues, t]);

  if (activeFilters.length === 0) {
    return null;
  }

  return (
    <div className="px-6 py-3 bg-background-sidebar border-b border-border-light">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-medium text-text-secondary">
          {t("filters.active" as TranslationKey)}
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

// Mobile view type for navigation
type MobileView = "categories" | "filters";

export function SimpleFiltersModal() {
  const {
    advancedFiltersOpen,
    setAdvancedFiltersOpen,
    querySpec,
    updateFilters,
  } = useSearchStore();
  const { t } = useTranslation();
  const rl = (key: string | undefined, fb: string) => resolveLabel(key, fb, t as (k: string) => string);

  // Responsive detection
  const isMobile = useIsMobile();

  // Local state for filter values
  const [filterValues, setFilterValues] = useState<Map<string, SimpleFilterValue>>(
    new Map()
  );
  // Read-only filters (AI-generated with unsupported operators like not_equals, not_contains)
  const [readOnlyFilters, setReadOnlyFilters] = useState<ParsedFilter[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("identification");
  const [searchQuery, setSearchQuery] = useState("");

  // Mobile navigation state
  const [mobileView, setMobileView] = useState<MobileView>("categories");

  // Dynamic options state (for exposures and category columns)
  const [exposureOptions, setExposureOptions] = useState<
    Record<string, FilterOption[]>
  >({});
  const [loadingExposureOptions, setLoadingExposureOptions] = useState<
    Record<string, boolean>
  >({});
  // Category column options (separate from exposure options)
  const [columnOptions, setColumnOptions] = useState<
    Record<string, FilterOption[]>
  >({});
  const [loadingColumnOptions, setLoadingColumnOptions] = useState<
    Record<string, boolean>
  >({});

  // Refs for stable guard checks in useCallback (avoids dependency loops)
  const exposureOptionsRef = React.useRef(exposureOptions);
  exposureOptionsRef.current = exposureOptions;
  const loadingExposureOptionsRef = React.useRef(loadingExposureOptions);
  loadingExposureOptionsRef.current = loadingExposureOptions;
  const columnOptionsRef = React.useRef(columnOptions);
  columnOptionsRef.current = columnOptions;
  const loadingColumnOptionsRef = React.useRef(loadingColumnOptions);
  loadingColumnOptionsRef.current = loadingColumnOptions;

  // Find search text group to preserve
  const searchTextGroup = useMemo(() => {
    return querySpec.filters.children.find(
      (child) => "id" in child && child.id === SEARCH_TEXT_GROUP_ID
    );
  }, [querySpec.filters.children]);

  // Get all filter definitions once
  const allFilterDefs = useMemo(() => getAllFilters(), []);

  // Initialize state when modal opens - parse existing filters
  useEffect(() => {
    if (advancedFiltersOpen) {
      // Parse existing filters using centralized parsing module
      // This handles AI-generated filters with different operators (contains, in, etc.)
      const { editableFilters, readOnlyFilters: readOnly } = parseAllFilters(
        querySpec.filters,
        allFilterDefs,
        SEARCH_TEXT_GROUP_ID,
        t as (k: string) => string
      );
      setFilterValues(editableFilters);
      setReadOnlyFilters(readOnly);
      setSearchQuery("");
      // Reset mobile view to categories when opening
      setMobileView("categories");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [advancedFiltersOpen, querySpec.filters, allFilterDefs]);

  // Load exposure options (uses authenticated api client)
  const loadExposureOptions = useCallback(
    async (exposureType: string, _endpoint: string) => {
      if (exposureOptionsRef.current[exposureType] || loadingExposureOptionsRef.current[exposureType]) {
        return;
      }

      setLoadingExposureOptions((prev) => ({ ...prev, [exposureType]: true }));
      loadingExposureOptionsRef.current[exposureType] = true;

      try {
        const data = await api.getExposureOptions(exposureType);
        const options: FilterOption[] = data.options.map((opt: { value: string; label: string } | string) =>
          typeof opt === "string" ? { value: opt, label: opt } : { value: opt.value, label: opt.label }
        );
        setExposureOptions((prev) => ({ ...prev, [exposureType]: options }));
        exposureOptionsRef.current[exposureType] = options;
      } catch (error) {
        console.error(`Failed to load exposure options for ${exposureType}:`, error);
      } finally {
        setLoadingExposureOptions((prev) => ({ ...prev, [exposureType]: false }));
        loadingExposureOptionsRef.current[exposureType] = false;
      }
    },
    [] // stable: uses refs instead of state for guard checks
  );

  // Load column options for category filters (uses authenticated api client)
  const loadColumnOptions = useCallback(
    async (column: string, _endpoint: string) => {
      if (columnOptionsRef.current[column] || loadingColumnOptionsRef.current[column]) {
        return;
      }

      setLoadingColumnOptions((prev) => ({ ...prev, [column]: true }));
      loadingColumnOptionsRef.current[column] = true;

      try {
        const data = await api.getColumnOptions(column);
        const options: FilterOption[] = data.options.map((opt: { value: string; label: string; count?: number }) => ({
          value: opt.value,
          label: opt.label,
        }));
        setColumnOptions((prev) => ({ ...prev, [column]: options }));
        columnOptionsRef.current[column] = options;
      } catch (error) {
        console.error(`Failed to load column options for ${column}:`, error);
      } finally {
        setLoadingColumnOptions((prev) => ({ ...prev, [column]: false }));
        loadingColumnOptionsRef.current[column] = false;
      }
    },
    [] // stable: uses refs instead of state for guard checks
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
    // Extract original conditions/groups from read-only filters to preserve them
    const readOnlyOriginals = readOnlyFilters.map((f) => f.original);
    const newFilters = buildFilterGroup(filterValues, searchTextGroup, readOnlyOriginals);
    updateFilters(newFilters);
    setAdvancedFiltersOpen(false);
  }, [filterValues, searchTextGroup, readOnlyFilters, updateFilters, setAdvancedFiltersOpen]);

  // Handle clear
  const handleClear = useCallback(() => {
    setFilterValues(new Map());
    setReadOnlyFilters([]);
  }, []);

  // Handle remove read-only filter
  const handleRemoveReadOnlyFilter = useCallback((filterId: string) => {
    setReadOnlyFilters((prev) => prev.filter((f) => f.original.id !== filterId));
  }, []);

  // Handle cancel
  const handleCancel = useCallback(() => {
    setAdvancedFiltersOpen(false);
  }, [setAdvancedFiltersOpen]);

  // Count active filters (including read-only)
  const activeFilterCount = countActiveFilters(filterValues) + readOnlyFilters.length;

  // Handle category selection in mobile - navigate to filters view
  const handleMobileCategorySelect = useCallback((categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setMobileView("filters");
  }, []);

  // Handle back navigation in mobile
  const handleMobileBack = useCallback(() => {
    setMobileView("categories");
  }, []);

  // Find selected category (including nested children)
  const selectedCategory = useMemo(() => {
    function findCategory(cats: FilterCategoryConfig[]): FilterCategoryConfig | null {
      for (const cat of cats) {
        if (cat.id === selectedCategoryId) return cat;
        if (cat.children) {
          const found = findCategory(cat.children);
          if (found) return found;
        }
      }
      return null;
    }
    return findCategory(FILTER_CATEGORIES);
  }, [selectedCategoryId]);

  // Shared content for both mobile and desktop
  const filtersContent = (
    <>
      {/* Active filters summary */}
      <ActiveFiltersSummary
        filterValues={filterValues}
        onRemoveFilter={handleRemoveFilter}
      />

      {/* Read-only filters section (AI-generated with unsupported operators) */}
      {readOnlyFilters.length > 0 && (
        <div className="px-4 md:px-6 py-3 bg-amber-50 border-b border-amber-200 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-amber-700">
              {t("filters.readOnly" as TranslationKey)}
            </span>
            {readOnlyFilters.map((filter) => (
              <Badge
                key={filter.original.id}
                variant="outline"
                className="flex items-center gap-1 pr-1 border-amber-300 bg-amber-100 text-amber-800"
              >
                <span>{filter.displayLabel}</span>
                <button
                  onClick={() => handleRemoveReadOnlyFilter(filter.original.id)}
                  className="ml-1 p-0.5 rounded hover:bg-amber-200"
                  title={t("filters.deleteFilter" as TranslationKey)}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
          <p className="text-xs text-amber-600 mt-1">
            {t("filters.aiGenerated" as TranslationKey)}
          </p>
        </div>
      )}
    </>
  );

  // Footer buttons for both mobile and desktop
  const footerButtons = (
    <div className="flex items-center justify-between w-full">
      <Button
        variant="ghost"
        onClick={handleClear}
        className="text-text-muted hover:text-negative h-11 md:h-9"
        disabled={activeFilterCount === 0}
      >
        <Trash2 className="h-4 w-4 mr-2" />
        <span className="hidden md:inline">{t("filters.clearAll" as TranslationKey)}</span>
        <span className="md:hidden">{t("filters.clearAllShort" as TranslationKey)}</span>
      </Button>
      <div className="flex gap-2">
        <Button variant="outline" onClick={handleCancel} className="h-11 md:h-9">
          {t("filters.cancel" as TranslationKey)}
        </Button>
        <Button onClick={handleApply} className="h-11 md:h-9">
          {t("filters.apply" as TranslationKey)}{activeFilterCount > 0 && ` (${activeFilterCount})`}
        </Button>
      </div>
    </div>
  );

  // ========== MOBILE VERSION: Drawer with list->detail navigation ==========
  if (isMobile) {
    return (
      <Drawer open={advancedFiltersOpen} onOpenChange={setAdvancedFiltersOpen}>
        <DrawerContent className="h-[90vh] max-h-[90vh] flex flex-col">
          <DrawerHeader className="border-b border-border-light px-4 py-3 shrink-0">
            <div className="flex items-center gap-2">
              {mobileView === "filters" && (
                <button
                  onClick={handleMobileBack}
                  className="p-2 -ml-2 rounded-lg hover:bg-background-sidebar transition-colors"
                  aria-label={t("filters.backToCategories" as TranslationKey)}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              <DrawerTitle className="flex items-center gap-2 flex-1">
                <Filter className="h-5 w-5 text-primary" />
                {mobileView === "categories" ? (
                  <>
                    {t("filters.advanced" as TranslationKey)}
                    {activeFilterCount > 0 && (
                      <Badge className="ml-2">{activeFilterCount}</Badge>
                    )}
                  </>
                ) : (
                  (selectedCategory ? rl(selectedCategory.i18nKey, selectedCategory.label) : t("filters.title" as TranslationKey))
                )}
              </DrawerTitle>
            </div>
          </DrawerHeader>

          {filtersContent}

          {/* Mobile Content - Categories List OR Filters Panel */}
          <div className="flex-1 overflow-y-auto">
            {mobileView === "categories" ? (
              /* Categories List View */
              <div className="p-4 space-y-2">
                {FILTER_CATEGORIES.map((category) => {
                  const Icon = category.icon;
                  const filterCount = countCategoryFilters(category, filterValues);
                  const hasChildren = category.children && category.children.length > 0;
                  const hasFilters = category.filters && category.filters.length > 0;

                  // For categories with children, show each child as a separate item
                  if (hasChildren && !hasFilters) {
                    return (
                      <div key={category.id} className="space-y-2">
                        <div className="flex items-center gap-2 px-2 py-1">
                          <Icon className="h-4 w-4 text-text-muted" />
                          <span className="text-sm font-medium text-text-secondary">
                            {rl(category.i18nKey, category.label)}
                          </span>
                        </div>
                        {category.children!.map((child) => {
                          const ChildIcon = child.icon;
                          const childFilterCount = countCategoryFilters(child, filterValues);
                          return (
                            <button
                              key={child.id}
                              onClick={() => handleMobileCategorySelect(child.id)}
                              className="w-full flex items-center gap-3 p-4 rounded-xl border border-border-light bg-white hover:bg-background-sidebar transition-colors ml-4"
                            >
                              <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
                                <ChildIcon className="h-5 w-5 text-primary" />
                              </div>
                              <div className="flex-1 text-left">
                                <span className="font-medium text-text-primary">
                                  {rl(child.i18nKey, child.label)}
                                </span>
                                <p className="text-xs text-text-muted">
                                  {t("filters.filtersCount" as TranslationKey).replace("{n}", String(child.filters?.length || 0))}
                                </p>
                              </div>
                              {childFilterCount > 0 && (
                                <Badge className="shrink-0">{childFilterCount}</Badge>
                              )}
                              <ChevronRight className="h-5 w-5 text-text-muted shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    );
                  }

                  // Regular category with filters
                  return (
                    <button
                      key={category.id}
                      onClick={() => handleMobileCategorySelect(category.id)}
                      className="w-full flex items-center gap-3 p-4 rounded-xl border border-border-light bg-white hover:bg-background-sidebar transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 text-left">
                        <span className="font-medium text-text-primary">
                          {rl(category.i18nKey, category.label)}
                        </span>
                        <p className="text-xs text-text-muted">
                          {t("filters.filtersCount" as TranslationKey).replace("{n}", String(category.filters?.length || 0))}
                        </p>
                      </div>
                      {filterCount > 0 && (
                        <Badge className="shrink-0">{filterCount}</Badge>
                      )}
                      <ChevronRight className="h-5 w-5 text-text-muted shrink-0" />
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Filters Panel View */
              <CategoryContentPanel
                category={selectedCategory}
                filterValues={filterValues}
                onFilterChange={handleFilterChange}
                exposureOptions={exposureOptions}
                loadingExposureOptions={loadingExposureOptions}
                onLoadExposureOptions={loadExposureOptions}
                columnOptions={columnOptions}
                loadingColumnOptions={loadingColumnOptions}
                onLoadColumnOptions={loadColumnOptions}
              />
            )}
          </div>

          <DrawerFooter className="border-t border-border-light px-4 py-3 shrink-0">
            {footerButtons}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  // ========== DESKTOP VERSION: Dialog with sidebar ==========
  return (
    <Dialog open={advancedFiltersOpen} onOpenChange={setAdvancedFiltersOpen}>
      <DialogContent className="max-w-4xl w-[95vw] h-[85vh] max-h-[700px] flex flex-col p-0">
        <DialogHeader className="px-6 py-4 border-b border-border-light shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-primary" />
            {t("filters.advanced" as TranslationKey)}
            {activeFilterCount > 0 && (
              <Badge className="ml-2">{activeFilterCount}</Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {filtersContent}

        {/* Main content: Sidebar + Filters */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar - Categories */}
          <div className="w-56 border-r border-border-light bg-background-sidebar/30 flex flex-col shrink-0">
            {/* Search */}
            <div className="p-3 border-b border-border-light">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <Input
                  placeholder={t("filters.searchFilters" as TranslationKey)}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-sm"
                />
              </div>
            </div>

            {/* Categories list */}
            <ScrollArea className="flex-1">
              <div className="p-3">
                <CategoriesSidebar
                  selectedCategoryId={selectedCategoryId}
                  onSelectCategory={setSelectedCategoryId}
                  filterValues={filterValues}
                  searchQuery={searchQuery}
                />
              </div>
            </ScrollArea>
          </div>

          {/* Right Content - Filters */}
          <div className="flex-1 bg-white overflow-hidden">
            <CategoryContentPanel
              category={selectedCategory}
              filterValues={filterValues}
              onFilterChange={handleFilterChange}
              exposureOptions={exposureOptions}
              loadingExposureOptions={loadingExposureOptions}
              onLoadExposureOptions={loadExposureOptions}
              columnOptions={columnOptions}
              loadingColumnOptions={loadingColumnOptions}
              onLoadColumnOptions={loadColumnOptions}
            />
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border-light shrink-0">
          {footerButtons}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Helper function to count filters in a category (used for mobile view)
function countCategoryFilters(
  category: FilterCategoryConfig,
  filterValues: Map<string, SimpleFilterValue>
): number {
  let count = 0;

  if (category.filters) {
    category.filters.forEach((f) => {
      const value = filterValues.get(f.id);
      if (value && simpleValueToConditions(value).length > 0) {
        count++;
      }
    });
  }

  if (category.children) {
    category.children.forEach((child) => {
      count += countCategoryFilters(child, filterValues);
    });
  }

  return count;
}
