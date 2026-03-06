"use client";

import { Suspense } from "react";
import { ComparePage } from "@/components/compare/ComparePage";

export default function CompararPage() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto px-4 py-16 text-center text-gray-400">Loading...</div>}>
      <ComparePage />
    </Suspense>
  );
}
