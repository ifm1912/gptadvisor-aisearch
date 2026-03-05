import type { FilterCondition, FilterGroup } from "@/types";
import { getAllFilters } from "@/components/filters/filter-config";
import { generateFilterDisplayLabel } from "@/components/filters/filter-types";

// ID prefixes for quick/retail filter tracking
const QUICK_FILTER_PREFIX = "quick_";
const QUICK_GROUP_PREFIX = "quick_group_";

/**
 * Find ALL filter values in querySpec for a given column.
 * Returns string[] by detecting:
 * - Single FilterCondition with matching column (returns [value])
 * - OR FilterGroup where all children target the same column (returns all values)
 * - "in" operator with array value (expands to individual strings)
 */
export function findFilterValuesInQuerySpec(
  filters: FilterGroup,
  column: string
): string[] {
  const values: string[] = [];

  for (const child of filters.children) {
    // Single condition
    if ("column" in child && child.column === column) {
      const val = child.value;
      if (Array.isArray(val)) {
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
 */
export function removeFiltersForColumn(filters: FilterGroup, column: string): FilterGroup {
  return {
    ...filters,
    children: filters.children.filter((child) => {
      if ("column" in child && child.column === column) {
        return false;
      }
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
 * - If 1 value: creates single FilterCondition
 * - If 2+ values: creates OR FilterGroup with individual conditions
 */
export function upsertMultiSelectFilter(
  filters: FilterGroup,
  column: string,
  values: string[],
  operator: FilterCondition["operator"]
): FilterGroup {
  const allFilters = getAllFilters();
  let newFilters = removeFiltersForColumn(filters, column);

  if (values.length === 0) {
    return newFilters;
  }

  if (values.length === 1) {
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
