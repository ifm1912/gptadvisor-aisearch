"use client";

import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ExtendedFilterDefinition } from "../../filter-types";

interface NumberValueInputProps {
  filterDef: ExtendedFilterDefinition;
  value: any;
  onChange: (value: number | null) => void;
  isPercent?: boolean;
}

export function NumberValueInput({
  filterDef,
  value,
  onChange,
  isPercent = false,
}: NumberValueInputProps) {
  // For percent, display as 0-100 but store as 0-1
  const displayValue = isPercent && typeof value === "number" ? value * 100 : value;

  const [inputValue, setInputValue] = useState<string>(
    displayValue !== null && displayValue !== undefined ? String(displayValue) : ""
  );

  // Sync external value changes
  useEffect(() => {
    const newDisplay = isPercent && typeof value === "number" ? value * 100 : value;
    if (newDisplay !== null && newDisplay !== undefined) {
      setInputValue(String(newDisplay));
    } else {
      setInputValue("");
    }
  }, [value, isPercent]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setInputValue(raw);

    if (raw === "" || raw === "-") {
      onChange(null);
      return;
    }

    const parsed = parseFloat(raw);
    if (!isNaN(parsed)) {
      // Convert back to decimal for percent
      const finalValue = isPercent ? parsed / 100 : parsed;
      onChange(finalValue);
    }
  };

  const handleBlur = () => {
    // Clean up the display on blur
    if (inputValue !== "" && inputValue !== "-") {
      const parsed = parseFloat(inputValue);
      if (!isNaN(parsed)) {
        setInputValue(String(parsed));
      }
    }
  };

  const getUnit = () => {
    if (isPercent) return "%";
    if (filterDef.unit === "currency") return "$";
    if (filterDef.unit === "days") return "dias";
    return "";
  };

  const unit = getUnit();

  return (
    <div className="relative flex items-center">
      <Input
        type="text"
        inputMode="decimal"
        value={inputValue}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder="0"
        className={cn("h-8 text-sm", unit && "pr-8")}
        step={filterDef.step || (isPercent ? 0.01 : 1)}
      />
      {unit && (
        <span className="absolute right-3 text-sm text-text-muted pointer-events-none">
          {unit}
        </span>
      )}
    </div>
  );
}
