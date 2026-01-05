"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface BooleanValueInputProps {
  value: any;
  onChange: (value: boolean) => void;
}

export function BooleanValueInput({
  value,
  onChange,
}: BooleanValueInputProps) {
  const isTrue = value === true;
  const isFalse = value === false;

  return (
    <div className="flex items-center gap-1 bg-background-sidebar rounded-lg p-0.5">
      <button
        onClick={() => onChange(true)}
        className={cn(
          "px-3 py-1 text-sm rounded-md transition-all",
          isTrue
            ? "bg-state-positive text-white font-medium"
            : "text-text-secondary hover:bg-white"
        )}
      >
        Si
      </button>
      <button
        onClick={() => onChange(false)}
        className={cn(
          "px-3 py-1 text-sm rounded-md transition-all",
          isFalse
            ? "bg-state-negative text-white font-medium"
            : "text-text-secondary hover:bg-white"
        )}
      >
        No
      </button>
    </div>
  );
}
