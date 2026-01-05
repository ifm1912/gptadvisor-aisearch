"use client";

import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ExtendedFilterDefinition } from "../../filter-types";

interface RangeValueInputProps {
  filterDef: ExtendedFilterDefinition;
  value: any;
  onChange: (value: [number | null, number | null]) => void;
}

export function RangeValueInput({
  filterDef,
  value,
  onChange,
}: RangeValueInputProps) {
  const isPercent = filterDef.dataType === "percent";

  // Parse current value
  const currentMin = Array.isArray(value) ? value[0] : null;
  const currentMax = Array.isArray(value) ? value[1] : null;

  // Display values (convert from decimal to percent if needed)
  const displayMin = isPercent && currentMin !== null ? currentMin * 100 : currentMin;
  const displayMax = isPercent && currentMax !== null ? currentMax * 100 : currentMax;

  const [minInput, setMinInput] = useState<string>(
    displayMin !== null ? String(displayMin) : ""
  );
  const [maxInput, setMaxInput] = useState<string>(
    displayMax !== null ? String(displayMax) : ""
  );

  // Sync external value changes
  useEffect(() => {
    const newMin = isPercent && currentMin !== null ? currentMin * 100 : currentMin;
    const newMax = isPercent && currentMax !== null ? currentMax * 100 : currentMax;
    setMinInput(newMin !== null ? String(newMin) : "");
    setMaxInput(newMax !== null ? String(newMax) : "");
  }, [currentMin, currentMax, isPercent]);

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setMinInput(raw);

    const parsed = raw === "" ? null : parseFloat(raw);
    const finalMin = isPercent && parsed !== null ? parsed / 100 : parsed;

    onChange([
      isNaN(finalMin as number) ? null : finalMin,
      currentMax,
    ]);
  };

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setMaxInput(raw);

    const parsed = raw === "" ? null : parseFloat(raw);
    const finalMax = isPercent && parsed !== null ? parsed / 100 : parsed;

    onChange([
      currentMin,
      isNaN(finalMax as number) ? null : finalMax,
    ]);
  };

  const unit = isPercent ? "%" : filterDef.unit === "days" ? " dias" : "";

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Input
          type="text"
          inputMode="decimal"
          value={minInput}
          onChange={handleMinChange}
          placeholder="Min"
          className={cn("h-8 text-sm", unit && "pr-6")}
        />
        {unit && (
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-text-muted">
            {unit}
          </span>
        )}
      </div>
      <span className="text-sm text-text-muted shrink-0">y</span>
      <div className="relative flex-1">
        <Input
          type="text"
          inputMode="decimal"
          value={maxInput}
          onChange={handleMaxChange}
          placeholder="Max"
          className={cn("h-8 text-sm", unit && "pr-6")}
        />
        {unit && (
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-text-muted">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}
