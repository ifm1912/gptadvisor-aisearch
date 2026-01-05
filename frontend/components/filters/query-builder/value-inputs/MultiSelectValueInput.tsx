"use client";

import React, { useState, useRef, KeyboardEvent } from "react";
import { X, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ExtendedFilterDefinition } from "../../filter-types";

interface MultiSelectValueInputProps {
  filterDef: ExtendedFilterDefinition;
  value: any;
  onChange: (value: string[]) => void;
}

export function MultiSelectValueInput({
  filterDef,
  value,
  onChange,
}: MultiSelectValueInputProps) {
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Ensure value is always an array
  const values: string[] = Array.isArray(value) ? value : [];

  // Add a new value
  const addValue = (newValue: string) => {
    const trimmed = newValue.trim();
    if (trimmed && !values.includes(trimmed)) {
      onChange([...values, trimmed]);
    }
    setInputValue("");
  };

  // Remove a value
  const removeValue = (index: number) => {
    const newValues = values.filter((_, i) => i !== index);
    onChange(newValues);
  };

  // Handle keyboard events
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputValue.trim()) {
      e.preventDefault();
      addValue(inputValue);
    } else if (e.key === "Backspace" && !inputValue && values.length > 0) {
      removeValue(values.length - 1);
    }
  };

  // If there are predefined options, show them as suggestions
  const hasOptions = filterDef.options && filterDef.options.length > 0;
  const availableOptions = hasOptions
    ? filterDef.options!.filter((opt) => !values.includes(opt.value))
    : [];

  return (
    <div className="space-y-2">
      {/* Tags display */}
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((val, index) => (
            <Badge
              key={`${val}-${index}`}
              variant="secondary"
              className="pl-2 pr-1 py-0.5 gap-1"
            >
              <span className="text-xs">{val}</span>
              <button
                onClick={() => removeValue(index)}
                className="hover:bg-white/30 rounded p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Input for adding new values */}
      <div className="flex gap-2">
        <Input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            hasOptions
              ? "Selecciona o escribe..."
              : "Escribe y presiona Enter..."
          }
          className="h-8 text-sm flex-1"
          list={hasOptions ? `${filterDef.id}-options` : undefined}
        />
        {inputValue.trim() && (
          <button
            onClick={() => addValue(inputValue)}
            className={cn(
              "shrink-0 h-8 px-2 rounded-md",
              "bg-primary text-white text-sm",
              "hover:bg-primary/90 transition-colors"
            )}
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Datalist for options */}
      {hasOptions && (
        <datalist id={`${filterDef.id}-options`}>
          {availableOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </datalist>
      )}

      {/* Quick options (show first 5 available) */}
      {hasOptions && availableOptions.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {availableOptions.slice(0, 5).map((opt) => (
            <button
              key={opt.value}
              onClick={() => addValue(opt.value)}
              className={cn(
                "text-xs px-2 py-0.5 rounded-full",
                "bg-background-sidebar text-text-secondary",
                "hover:bg-primary-light hover:text-primary",
                "transition-colors"
              )}
            >
              + {opt.label}
            </button>
          ))}
          {availableOptions.length > 5 && (
            <span className="text-xs text-text-muted px-1">
              +{availableOptions.length - 5} mas
            </span>
          )}
        </div>
      )}
    </div>
  );
}
