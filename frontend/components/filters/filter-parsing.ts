/**
 * Centralized filter parsing utilities
 *
 * This module provides:
 * - EDITABLE_OPERATORS: Which operators are editable per data type
 * - ParsedFilter: Result type from parsing
 * - parseAllFilters: Main entry point to parse QuerySpec filters
 *
 * Used by SimpleFiltersModal to recognize AI-generated filters
 */

import type { FilterCondition, FilterGroup, FilterOperator } from "@/types";
import type { DataType, ExtendedFilterDefinition } from "./filter-types";
import {
  findFilterDefinition,
  generateFilterDisplayLabel,
  resolveLabel,
} from "./filter-types";

// ============================================================================
// Types
// ============================================================================

/**
 * Simple filter value representation for the modal UI.
 * This is the internal state used by SimpleFiltersModal.
 */
export interface SimpleFilterValue {
  filterId: string;
  filterDef: ExtendedFilterDefinition;

  // Text fields
  textValue?: string;
  textMode?: "contains" | "fuzzy";

  // Category multi-select
  selectedValues?: string[];

  // Numeric/Percent range
  rangeMode?: "range" | "gt" | "lt";
  rangeMin?: number;
  rangeMax?: number;
  singleValue?: number;

  // Boolean
  booleanValue?: boolean | null;

  // Exposure
  exposureSubtype?: string;
  exposureMode?: "exists" | "gte";
  exposureWeight?: number; // As percentage (0-100)
}

/**
 * Result of parsing a FilterCondition from QuerySpec
 */
export interface ParsedFilter {
  /** The original FilterCondition or FilterGroup from QuerySpec */
  original: FilterCondition | FilterGroup;

  /** Whether this filter can be edited in SimpleFiltersModal */
  isEditable: boolean;

  /** If editable, the SimpleFilterValue representation */
  simpleValue?: SimpleFilterValue;

  /** The filter definition (if found) */
  filterDef?: ExtendedFilterDefinition;

  /** Display label for UI */
  displayLabel: string;

  /** Reason why not editable (if applicable) */
  notEditableReason?: string;
}

/**
 * Result of parseAllFilters
 */
export interface ParseAllFiltersResult {
  /** Filters that can be edited in the modal UI */
  editableFilters: Map<string, SimpleFilterValue>;

  /** Filters that cannot be edited (shown as read-only badges) */
  readOnlyFilters: ParsedFilter[];

  /** The search text group (preserved separately) */
  searchTextGroup?: FilterGroup | FilterCondition;
}

// ============================================================================
// Editable Operators Configuration
// ============================================================================

/**
 * Operators that can be edited in the simplified modal UI.
 * Any operator NOT in this list for its data type = read-only filter.
 */
export const EDITABLE_OPERATORS: Partial<Record<DataType, FilterOperator[]>> = {
  category: ["equals", "contains", "in"], // All map to multi-select
  text: ["contains", "fuzzy"],
  text_fuzzy: ["contains", "fuzzy"],
  number: ["between", "gt", "gte", "lt", "lte", "equals"],
  percent: ["between", "gt", "gte", "lt", "lte", "equals"],
  boolean: ["equals"],
  exposure: ["exists", "gte"],
  exposure_fuzzy: ["fuzzy", "gte"],
  date: ["between", "gt", "gte", "lt", "lte"],
};

/**
 * Check if an operator is editable for a given data type
 */
export function isOperatorEditable(
  operator: FilterOperator,
  dataType: DataType
): boolean {
  const editableOps = EDITABLE_OPERATORS[dataType];
  return editableOps?.includes(operator) ?? false;
}

// ============================================================================
// Parsing Functions
// ============================================================================

/**
 * Convert a FilterCondition to SimpleFilterValue
 * Handles operator normalization (equals/contains -> multi-select)
 */
function conditionToSimpleValue(
  condition: FilterCondition,
  filterDef: ExtendedFilterDefinition
): SimpleFilterValue {
  const base: SimpleFilterValue = {
    filterId: filterDef.id,
    filterDef,
  };

  // Category fields - normalize equals/contains/in to multi-select
  if (filterDef.dataType === "category") {
    if (condition.operator === "in" && Array.isArray(condition.value)) {
      return { ...base, selectedValues: condition.value.map(String) };
    }
    // Both equals and contains map to single-value selection
    if (
      condition.operator === "equals" ||
      condition.operator === "contains"
    ) {
      return { ...base, selectedValues: [String(condition.value)] };
    }
  }

  // Text fields
  if (
    filterDef.dataType === "text" ||
    filterDef.dataType === "text_fuzzy"
  ) {
    return {
      ...base,
      textValue: String(condition.value || ""),
      textMode: condition.operator === "fuzzy" ? "fuzzy" : "contains",
    };
  }

  // Numeric fields
  if (
    filterDef.dataType === "number" ||
    filterDef.dataType === "percent"
  ) {
    const multiplier = filterDef.unit === "percent" ? 100 : 1;

    if (condition.operator === "between" && Array.isArray(condition.value)) {
      return {
        ...base,
        rangeMode: "range",
        rangeMin: condition.value[0] * multiplier,
        rangeMax: condition.value[1] * multiplier,
      };
    }
    if (condition.operator === "gte") {
      return {
        ...base,
        rangeMode: "range",
        rangeMin: Number(condition.value) * multiplier,
      };
    }
    if (condition.operator === "lte") {
      return {
        ...base,
        rangeMode: "range",
        rangeMax: Number(condition.value) * multiplier,
      };
    }
    if (condition.operator === "gt") {
      return {
        ...base,
        rangeMode: "gt",
        singleValue: Number(condition.value) * multiplier,
      };
    }
    if (condition.operator === "lt") {
      return {
        ...base,
        rangeMode: "lt",
        singleValue: Number(condition.value) * multiplier,
      };
    }
    if (condition.operator === "equals") {
      return {
        ...base,
        rangeMode: "range",
        rangeMin: Number(condition.value) * multiplier,
        rangeMax: Number(condition.value) * multiplier,
      };
    }
  }

  // Boolean fields
  if (filterDef.dataType === "boolean") {
    return { ...base, booleanValue: condition.value === true };
  }

  // Exposure fields
  if (filterDef.dataType === "exposure") {
    if (condition.operator === "exists") {
      return {
        ...base,
        exposureSubtype: condition.exposureSubtype,
        exposureMode: "exists",
      };
    }
    if (
      condition.operator === "gte" &&
      condition.exposureField === "weight"
    ) {
      return {
        ...base,
        exposureSubtype: condition.exposureSubtype,
        exposureMode: "gte",
        exposureWeight: Number(condition.value) * 100,
      };
    }
  }

  // Exposure fuzzy fields
  if (filterDef.dataType === "exposure_fuzzy") {
    if (
      condition.operator === "gte" &&
      condition.exposureField === "weight"
    ) {
      return {
        ...base,
        textValue: condition.exposureSubtype || "",
        exposureMode: "gte",
        exposureWeight: Number(condition.value) * 100,
      };
    }
    return {
      ...base,
      textValue: condition.exposureSubtype || String(condition.value || ""),
      exposureMode: "exists",
    };
  }

  return base;
}

/**
 * Parse a single FilterCondition into a ParsedFilter
 */
function parseFilterCondition(
  condition: FilterCondition,
  allFilters: ExtendedFilterDefinition[],
  t?: (key: string) => string
): ParsedFilter {
  const filterDef = findFilterDefinition(condition, allFilters);
  const displayLabel = generateFilterDisplayLabel(condition, allFilters, t);

  // No filter definition = read-only
  if (!filterDef) {
    return {
      original: condition,
      isEditable: false,
      filterDef: undefined,
      displayLabel,
      notEditableReason: t?.("filters.unknownField") ?? "Campo de filtro desconocido",
    };
  }

  // Check if operator is editable
  if (!isOperatorEditable(condition.operator, filterDef.dataType)) {
    return {
      original: condition,
      isEditable: false,
      filterDef,
      displayLabel,
      notEditableReason: (t?.("filters.operatorNotSupported") ?? `Operador "${condition.operator}" no soportado en la UI`).replace("{op}", condition.operator),
    };
  }

  // Convert to SimpleFilterValue
  const simpleValue = conditionToSimpleValue(condition, filterDef);

  return {
    original: condition,
    isEditable: true,
    filterDef,
    displayLabel,
    simpleValue,
  };
}

/**
 * Try to parse an OR group as a multi-select category filter.
 * Returns null if not a valid multi-select OR group.
 */
function parseOrGroupAsMultiSelect(
  group: FilterGroup,
  allFilters: ExtendedFilterDefinition[],
  t?: (key: string) => string
): ParsedFilter | null {
  if (group.logicalOperator !== "OR" || group.children.length === 0) {
    return null;
  }

  const firstChild = group.children[0];
  if (!("column" in firstChild) || firstChild.type !== "column") {
    return null;
  }

  const filterDef = allFilters.find((f) => f.column === firstChild.column);
  if (!filterDef || filterDef.dataType !== "category") {
    return null;
  }

  // Collect all values from OR children
  const selectedValues: string[] = [];
  for (const child of group.children) {
    if ("value" in child && child.type === "column") {
      selectedValues.push(String(child.value));
    }
  }

  if (selectedValues.length === 0) {
    return null;
  }

  // Check that all children have editable operators
  const allEditable = group.children.every((child) => {
    if ("operator" in child) {
      return isOperatorEditable(child.operator, "category");
    }
    return false;
  });

  if (!allEditable) {
    return null;
  }

  return {
    original: group,
    isEditable: true,
    filterDef,
    displayLabel: `${resolveLabel(filterDef.i18nKeyShort, filterDef.labelShort || "", t) || resolveLabel(filterDef.i18nKey, filterDef.label, t)}: ${t ? t("filters.nValues").replace("{n}", String(selectedValues.length)) : `${selectedValues.length} valores`}`,
    simpleValue: {
      filterId: filterDef.id,
      filterDef,
      selectedValues,
    },
  };
}

/**
 * Main entry point: Parse all filters from a FilterGroup
 *
 * @param filterGroup - The root FilterGroup from QuerySpec.filters
 * @param allFilterDefs - All filter definitions from FILTER_CATEGORIES
 * @param searchGroupId - ID prefix for search text group (to exclude)
 * @returns Object with editableFilters map, readOnlyFilters array, and searchTextGroup
 */
export function parseAllFilters(
  filterGroup: FilterGroup,
  allFilterDefs: ExtendedFilterDefinition[],
  searchGroupId: string,
  t?: (key: string) => string
): ParseAllFiltersResult {
  const editableFilters = new Map<string, SimpleFilterValue>();
  const readOnlyFilters: ParsedFilter[] = [];
  let searchTextGroup: FilterGroup | FilterCondition | undefined;

  function processGroup(group: FilterGroup) {
    // Check if this is the search text group
    if (group.id === searchGroupId || group.id?.startsWith(searchGroupId)) {
      searchTextGroup = group;
      return;
    }

    for (const child of group.children) {
      // Skip search text group items
      if (
        "id" in child &&
        (child.id === searchGroupId || child.id?.startsWith(searchGroupId))
      ) {
        searchTextGroup = child;
        continue;
      }

      if ("logicalOperator" in child) {
        // It's a FilterGroup - check if it's a multi-select OR group
        const childGroup = child as FilterGroup;
        const multiSelectResult = parseOrGroupAsMultiSelect(
          childGroup,
          allFilterDefs,
          t
        );

        if (multiSelectResult) {
          // Successfully parsed as multi-select
          if (multiSelectResult.simpleValue) {
            editableFilters.set(
              multiSelectResult.simpleValue.filterId,
              multiSelectResult.simpleValue
            );
          }
        } else {
          // Recurse into the group
          processGroup(childGroup);
        }
      } else {
        // It's a FilterCondition
        const condition = child as FilterCondition;
        const parsed = parseFilterCondition(condition, allFilterDefs, t);

        if (parsed.isEditable && parsed.simpleValue) {
          // Merge with existing if same filter ID (for accumulating values)
          const existing = editableFilters.get(parsed.simpleValue.filterId);
          if (existing && existing.selectedValues && parsed.simpleValue.selectedValues) {
            // Merge selected values (deduplicate)
            const mergedSet = new Set([
              ...existing.selectedValues,
              ...parsed.simpleValue.selectedValues,
            ]);
            existing.selectedValues = Array.from(mergedSet);
          } else {
            editableFilters.set(parsed.simpleValue.filterId, parsed.simpleValue);
          }
        } else {
          readOnlyFilters.push(parsed);
        }
      }
    }
  }

  processGroup(filterGroup);

  return {
    editableFilters,
    readOnlyFilters,
    searchTextGroup,
  };
}
