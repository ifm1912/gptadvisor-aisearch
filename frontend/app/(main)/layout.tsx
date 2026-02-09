"use client";

import React from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { TooltipProvider } from "@/components/ui/tooltip";

export default function MainAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TooltipProvider delayDuration={300}>
      <MainLayout>{children}</MainLayout>
    </TooltipProvider>
  );
}
