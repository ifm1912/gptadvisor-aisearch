"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import type { FilterOperator } from "@/types";
import type { ExtendedFilterDefinition } from "../../filter-types";

interface TextValueInputProps {
  filterDef: ExtendedFilterDefinition;
  operator: FilterOperator;
  value: any;
  onChange: (value: string) => void;
}

export function TextValueInput({
  filterDef,
  operator,
  value,
  onChange,
}: TextValueInputProps) {
  const isFuzzy = operator === "fuzzy";

  return (
    <Input
      type="text"
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      placeholder={
        isFuzzy
          ? "Busqueda aproximada..."
          : `Valor para ${filterDef.labelShort || filterDef.label}`
      }
      className="h-8 text-sm"
    />
  );
}
