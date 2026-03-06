"use client";

import React from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CompareFloatingBar } from "@/components/compare/CompareFloatingBar";

export default function MainAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TooltipProvider delayDuration={300}>
      <MainLayout>{children}</MainLayout>
      <CompareFloatingBar />
    </TooltipProvider>
  );
}
