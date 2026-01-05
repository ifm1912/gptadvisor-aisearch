"use client";

import React, { useEffect, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { FilterOperator } from "@/types";
import type { ExtendedFilterDefinition, FilterOption } from "../../filter-types";
import { useQueryBuilder } from "../QueryBuilderContext";

interface ExposureValueInputProps {
  filterDef: ExtendedFilterDefinition;
  operator: FilterOperator;
  value: any;
  onChange: (value: any) => void;
  exposureSubtype?: string;
  onExposureSubtypeChange?: (subtype: string) => void;
}

export function ExposureValueInput({
  filterDef,
  operator,
  value,
  onChange,
  exposureSubtype,
  onExposureSubtypeChange,
}: ExposureValueInputProps) {
  const { exposureOptions, loadingExposureOptions, loadExposureOptions } =
    useQueryBuilder();

  const exposureType = filterDef.exposureType;

  // Load options on mount if needed
  useEffect(() => {
    if (filterDef.loadOptionsFrom && exposureType) {
      loadExposureOptions(exposureType, filterDef.loadOptionsFrom);
    }
  }, [filterDef.loadOptionsFrom, exposureType, loadExposureOptions]);

  const options: FilterOption[] = exposureType
    ? exposureOptions[exposureType] || []
    : [];
  const isLoading = exposureType
    ? loadingExposureOptions[exposureType]
    : false;

  // For fuzzy exposure (top10positions)
  if (filterDef.dataType === "exposure_fuzzy") {
    return (
      <Input
        type="text"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Buscar en posiciones..."
        className="h-8 text-sm"
      />
    );
  }

  // For exists operator, just need the subtype selection
  if (operator === "exists") {
    if (isLoading) {
      return <Skeleton className="h-8 w-40" />;
    }

    return (
      <Select
        value={exposureSubtype || ""}
        onValueChange={(val) => onExposureSubtypeChange?.(val)}
      >
        <SelectTrigger className="h-8 text-sm min-w-[150px]">
          <SelectValue placeholder={`Seleccionar ${filterDef.label}...`} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
          {options.length === 0 && (
            <div className="px-2 py-1.5 text-sm text-text-muted">
              No hay opciones disponibles
            </div>
          )}
        </SelectContent>
      </Select>
    );
  }

  // For weight comparison operators (gt, gte, lt, lte)
  // Need both subtype selection AND weight value
  const [weightInput, setWeightInput] = useState<string>(
    value !== null && value !== undefined ? String(value * 100) : ""
  );

  useEffect(() => {
    if (value !== null && value !== undefined) {
      setWeightInput(String(value * 100));
    } else {
      setWeightInput("");
    }
  }, [value]);

  const handleWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setWeightInput(raw);

    if (raw === "") {
      onChange(null);
      return;
    }

    const parsed = parseFloat(raw);
    if (!isNaN(parsed)) {
      // Convert from % to decimal
      onChange(parsed / 100);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {/* Subtype selector */}
      {isLoading ? (
        <Skeleton className="h-8 w-32" />
      ) : (
        <Select
          value={exposureSubtype || ""}
          onValueChange={(val) => onExposureSubtypeChange?.(val)}
        >
          <SelectTrigger className="h-8 text-sm w-32">
            <SelectValue placeholder="Subtipo..." />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Weight input */}
      <div className="relative flex-1 min-w-[80px]">
        <Input
          type="text"
          inputMode="decimal"
          value={weightInput}
          onChange={handleWeightChange}
          placeholder="Peso"
          className="h-8 text-sm pr-6"
        />
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-text-muted">
          %
        </span>
      </div>
    </div>
  );
}
