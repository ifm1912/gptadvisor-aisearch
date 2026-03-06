"use client";

import { cn } from "@/lib/utils";

interface CompareRiskBarProps {
  level: number | null | undefined;
  className?: string;
}

const RISK_COLORS = [
  "bg-green-400",    // 1
  "bg-green-300",    // 2
  "bg-yellow-300",   // 3
  "bg-yellow-400",   // 4
  "bg-orange-400",   // 5
  "bg-orange-500",   // 6
  "bg-red-500",      // 7
];

export function CompareRiskBar({ level, className }: CompareRiskBarProps) {
  if (level == null) {
    return <span className="text-sm text-gray-400">-</span>;
  }

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <div className="flex gap-0.5">
        {Array.from({ length: 7 }, (_, i) => (
          <div
            key={i}
            className={cn(
              "w-4 h-5 rounded-sm transition-colors",
              i < level ? RISK_COLORS[i] : "bg-gray-200"
            )}
          />
        ))}
      </div>
      <span className="text-xs font-medium text-gray-600">{level}/7</span>
    </div>
  );
}
