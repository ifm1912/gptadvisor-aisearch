"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface CompareSectionProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function CompareSection({ title, icon, children, className }: CompareSectionProps) {
  return (
    <section className={cn("py-8", className)}>
      <div className="flex items-center gap-2 mb-6">
        {icon && <span className="text-primary">{icon}</span>}
        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      </div>
      <div className="space-y-0">{children}</div>
    </section>
  );
}
