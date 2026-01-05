"use client";

import React, { useMemo, useCallback, useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FilterCondition, FilterOperator } from "@/types";
import { useQueryBuilder } from "./QueryBuilderContext";
import { getAllFilters } from "../filter-config";
import {
  OPERATORS,
  getOperatorsForType,
  generateFilterDisplayLabel,
  type ExtendedFilterDefinition,
} from "../filter-types";
import { ValueInput } from "./value-inputs/ValueInput";
import { DragHandle } from "./DndComponents";

interface QueryBuilderConditionProps {
  condition: FilterCondition;
  parentId: string;
  dragHandleProps?: Record<string, Function>;
  isDragging?: boolean;
}

export function QueryBuilderCondition({
  condition,
  parentId,
  dragHandleProps,
  isDragging,
}: QueryBuilderConditionProps) {
  const { removeNode, updateCondition, loadExposureOptions, exposureOptions } =
    useQueryBuilder();

  // Find the filter definition for this condition
  const filterDef = useMemo<ExtendedFilterDefinition | null>(() => {
    const allFilters = getAllFilters();

    if (condition.type === "column" && condition.column) {
      return allFilters.find((f) => f.column === condition.column) || null;
    }

    if (condition.type === "exposure" && condition.exposureType) {
      return (
        allFilters.find((f) => f.exposureType === condition.exposureType) ||
        null
      );
    }

    return null;
  }, [condition.type, condition.column, condition.exposureType]);

  // Get available operators for this filter type
  const availableOperators = useMemo(() => {
    if (!filterDef) return [];
    return getOperatorsForType(filterDef.dataType);
  }, [filterDef]);

  // Load exposure options if needed
  useEffect(() => {
    if (
      filterDef?.loadOptionsFrom &&
      filterDef.exposureType &&
      !exposureOptions[filterDef.exposureType]
    ) {
      loadExposureOptions(filterDef.exposureType, filterDef.loadOptionsFrom);
    }
  }, [filterDef, exposureOptions, loadExposureOptions]);

  // Handle operator change
  const handleOperatorChange = useCallback(
    (newOperator: string) => {
      const op = newOperator as FilterOperator;
      const opDef = OPERATORS[op];

      // Clear value if new operator doesn't require one
      const newValue = opDef.requiresValue ? condition.value : null;

      updateCondition(condition.id, {
        operator: op,
        value: newValue,
      });
    },
    [condition.id, condition.value, updateCondition]
  );

  // Cache all filters for label generation
  const allFilters = useMemo(() => getAllFilters(), []);

  // Handle value change
  const handleValueChange = useCallback(
    (newValue: any) => {
      // Create a temporary condition with the new value to generate the label
      const tempCondition: FilterCondition = {
        ...condition,
        value: newValue,
      };

      // Generate display label using centralized function
      const displayLabel = generateFilterDisplayLabel(tempCondition, allFilters);

      updateCondition(condition.id, {
        value: newValue,
        displayLabel,
      });
    },
    [condition, allFilters, updateCondition]
  );

  // Handle remove
  const handleRemove = useCallback(() => {
    removeNode(condition.id);
  }, [condition.id, removeNode]);

  if (!filterDef) {
    return (
      <div className="flex items-center gap-2 p-3 rounded-lg bg-state-negative/10 border border-state-negative/30">
        <span className="text-sm text-state-negative">
          Filtro no reconocido: {condition.column || condition.exposureType}
        </span>
        <button
          onClick={handleRemove}
          className="ml-auto p-1 rounded hover:bg-state-negative/20 text-state-negative"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 p-3 rounded-lg",
        "bg-white border border-border-light",
        "hover:border-border-medium transition-all duration-200",
        isDragging && "opacity-50 border-primary shadow-lg"
      )}
    >
      {/* Drag handle */}
      <DragHandle listeners={dragHandleProps} className="shrink-0" />

      {/* Field label */}
      <div className="shrink-0">
        <span className="text-sm font-medium text-text-primary">
          {filterDef.labelShort || filterDef.label}
        </span>
      </div>

      {/* Operator selector */}
      <Select value={condition.operator} onValueChange={handleOperatorChange}>
        <SelectTrigger className="w-40 h-8 text-sm">
          <SelectValue placeholder="Operador" />
        </SelectTrigger>
        <SelectContent>
          {availableOperators.map((op) => (
            <SelectItem key={op.value} value={op.value}>
              {op.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Value input (dynamic based on operator and type) */}
      {OPERATORS[condition.operator]?.requiresValue && (
        <div className="flex-1 min-w-0">
          <ValueInput
            filterDef={filterDef}
            operator={condition.operator}
            value={condition.value}
            onChange={handleValueChange}
            exposureSubtype={condition.exposureSubtype}
            onExposureSubtypeChange={(subtype) =>
              updateCondition(condition.id, { exposureSubtype: subtype })
            }
          />
        </div>
      )}

      {/* Remove button */}
      <button
        onClick={handleRemove}
        className={cn(
          "shrink-0 p-1.5 rounded-md",
          "text-text-muted hover:text-state-negative",
          "hover:bg-state-negative/10 transition-colors"
        )}
        title="Eliminar filtro"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
