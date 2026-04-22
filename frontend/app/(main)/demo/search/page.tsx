"use client";

import { DemoSearchPage } from "@/components/demo/DemoSearchPage";
import { DemoQuickActions } from "@/components/demo/DemoQuickActions";

export default function DemoSearchRoute() {
  return (
    <div className="flex gap-8">
      <div className="flex-1 min-w-0">
        <DemoSearchPage />
      </div>
      <DemoQuickActions />
    </div>
  );
}
