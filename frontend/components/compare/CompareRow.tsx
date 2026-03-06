"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface CompareRowProps {
  label: string;
  values: React.ReactNode[];
  /** Index of the "best" column (highlighted), or -1 for no highlight */
  bestIndex?: number;
  /** Alignment of value cells (default: "center") */
  align?: "center" | "left";
  className?: string;
}

export function CompareRow({ label, values, bestIndex = -1, align = "center", className }: CompareRowProps) {
  return (
    <div className={cn("grid items-center border-b border-gray-100 py-3", className)}
      style={{ gridTemplateColumns: `var(--compare-label-w, 180px) repeat(${values.length}, 1fr)` }}
    >
      <span className="text-xs md:text-sm text-gray-500 pr-4">{label}</span>
      {values.map((val, i) => (
        <div
          key={i}
          className={cn(
            "text-sm px-2",
            align !== "left" && "text-center",
            bestIndex === i && "font-semibold bg-green-50/80 rounded-md py-1 -my-1"
          )}
        >
          {val}
        </div>
      ))}
    </div>
  );
}

// ── Utility: find best index ───────────────────────────────────────────────

/**
 * Returns the index of the best numeric value.
 * "higher" = max is best, "lower" = min is best.
 * Returns -1 if fewer than 2 non-null values or all equal.
 */
export function findBestIndex(
  values: (number | null | undefined)[],
  mode: "higher" | "lower"
): number {
  const nums = values.map((v) => (v != null ? v : null));
  const valid = nums.filter((n) => n !== null) as number[];
  if (valid.length < 2) return -1;
  // Check if all equal
  if (valid.every((v) => v === valid[0])) return -1;
  const target = mode === "higher" ? Math.max(...valid) : Math.min(...valid);
  return nums.findIndex((n) => n === target);
}
