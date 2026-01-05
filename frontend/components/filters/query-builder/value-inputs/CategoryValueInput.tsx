"use client";

import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import type { FilterOperator } from "@/types";
import type { ExtendedFilterDefinition } from "../../filter-types";

interface CategoryValueInputProps {
  filterDef: ExtendedFilterDefinition;
  operator: FilterOperator;
  value: any;
  onChange: (value: string) => void;
}

export function CategoryValueInput({
  filterDef,
  operator,
  value,
  onChange,
}: CategoryValueInputProps) {
  const hasOptions = filterDef.options && filterDef.options.length > 0;

  // For contains/not_contains, use text input
  if (operator === "contains" || operator === "not_contains") {
    return (
      <Input
        type="text"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`Buscar en ${filterDef.label}...`}
        className="h-8 text-sm"
      />
    );
  }

  // For equals with options, use select
  if (hasOptions) {
    return (
      <Select value={value || ""} onValueChange={onChange}>
        <SelectTrigger className="h-8 text-sm min-w-[150px]">
          <SelectValue placeholder="Seleccionar..." />
        </SelectTrigger>
        <SelectContent>
          {filterDef.options!.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  // Fallback to text input
  return (
    <Input
      type="text"
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      placeholder={`Valor para ${filterDef.label}`}
      className="h-8 text-sm"
    />
  );
}
