"use client";

import React from "react";
import type { FilterOperator } from "@/types";
import type { ExtendedFilterDefinition } from "../../filter-types";
import { OPERATORS } from "../../filter-types";
import { TextValueInput } from "./TextValueInput";
import { NumberValueInput } from "./NumberValueInput";
import { RangeValueInput } from "./RangeValueInput";
import { MultiSelectValueInput } from "./MultiSelectValueInput";
import { BooleanValueInput } from "./BooleanValueInput";
import { DateValueInput } from "./DateValueInput";
import { CategoryValueInput } from "./CategoryValueInput";
import { ExposureValueInput } from "./ExposureValueInput";

export interface ValueInputProps {
  filterDef: ExtendedFilterDefinition;
  operator: FilterOperator;
  value: any;
  onChange: (value: any) => void;
  exposureSubtype?: string;
  onExposureSubtypeChange?: (subtype: string) => void;
}

export function ValueInput({
  filterDef,
  operator,
  value,
  onChange,
  exposureSubtype,
  onExposureSubtypeChange,
}: ValueInputProps) {
  const opDef = OPERATORS[operator];

  // No input needed for operators that don't require values
  if (!opDef?.requiresValue) {
    return null;
  }

  const { dataType } = filterDef;

  // Handle exposure types specially
  if (dataType === "exposure" || dataType === "exposure_fuzzy") {
    return (
      <ExposureValueInput
        filterDef={filterDef}
        operator={operator}
        value={value}
        onChange={onChange}
        exposureSubtype={exposureSubtype}
        onExposureSubtypeChange={onExposureSubtypeChange}
      />
    );
  }

  // Handle between operator (range input)
  if (operator === "between") {
    return (
      <RangeValueInput
        filterDef={filterDef}
        value={value}
        onChange={onChange}
      />
    );
  }

  // Handle in/not_in operators (multi-select)
  if (operator === "in" || operator === "not_in") {
    return (
      <MultiSelectValueInput
        filterDef={filterDef}
        value={value}
        onChange={onChange}
      />
    );
  }

  // Handle by data type
  switch (dataType) {
    case "text":
    case "text_fuzzy":
      return (
        <TextValueInput
          filterDef={filterDef}
          operator={operator}
          value={value}
          onChange={onChange}
        />
      );

    case "number":
      return (
        <NumberValueInput
          filterDef={filterDef}
          value={value}
          onChange={onChange}
        />
      );

    case "percent":
      return (
        <NumberValueInput
          filterDef={filterDef}
          value={value}
          onChange={onChange}
          isPercent
        />
      );

    case "category":
      return (
        <CategoryValueInput
          filterDef={filterDef}
          operator={operator}
          value={value}
          onChange={onChange}
        />
      );

    case "boolean":
      return (
        <BooleanValueInput
          value={value}
          onChange={onChange}
        />
      );

    case "date":
      return (
        <DateValueInput
          value={value}
          onChange={onChange}
        />
      );

    default:
      // Fallback to text input
      return (
        <TextValueInput
          filterDef={filterDef}
          operator={operator}
          value={value}
          onChange={onChange}
        />
      );
  }
}
