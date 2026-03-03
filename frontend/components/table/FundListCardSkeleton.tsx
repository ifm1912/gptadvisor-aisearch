"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface FundListCardSkeletonProps {
  className?: string;
}

export function FundListCardSkeleton({ className }: FundListCardSkeletonProps) {
  return (
    <div
      className={cn(
        "bg-background-content rounded-xl border border-border-light p-4",
        "shadow-soft",
        className
      )}
    >
      {/* Top row: Badge + Button */}
      <div className="flex items-center justify-between mb-2">
        <Skeleton className="h-5 w-16 rounded-lg" />
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>

      {/* Fund name (2 lines) */}
      <Skeleton className="h-5 w-full mb-1" />
      <Skeleton className="h-5 w-3/4 mb-1" />

      {/* ISIN and management company */}
      <Skeleton className="h-4 w-2/3 mb-3" />

      {/* Bottom row */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
    </div>
  );
}

export function FundListCardSkeletonList({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <FundListCardSkeleton key={i} />
      ))}
    </div>
  );
}
