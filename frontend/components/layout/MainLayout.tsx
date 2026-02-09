"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { useSearchStore } from "@/lib/store";

interface MainLayoutProps {
  children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { sidebarCollapsed } = useSearchStore();

  return (
    <div className="min-h-screen bg-[#f6f6f6] relative overflow-hidden">
      {/* Background gradient blobs - hidden (same as background) */}
      <div
        className="fixed top-0 right-0 w-[800px] h-[800px] pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(246,246,246,0.35) 0%, transparent 60%)",
          transform: "translate(30%, -30%)",
        }}
      />
      <div
        className="fixed bottom-0 left-0 w-[800px] h-[800px] pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(246,246,246,0.35) 0%, transparent 60%)",
          transform: "translate(-30%, 30%)",
        }}
      />

      {/* Header */}
      <Header />

      {/* Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <main
        className={cn(
          "pt-14 min-h-screen transition-all duration-300 ease-in-out",
          // Sidebar offset
          "md:pl-[72px]",
          !sidebarCollapsed && "lg:pl-60"
        )}
      >
        {/* Content Container - The floating card */}
        <div
          className={cn(
            "h-[calc(100vh-56px)]",
            "p-2"
          )}
        >
          <div
            className={cn(
              "h-full w-full",
              "bg-background-content",
              "rounded-2xl lg:rounded-3xl",
              "shadow-card",
              "border border-border-light/50",
              "overflow-hidden",
              "flex flex-col",
              // Subtle gradient overlay at top
              "relative"
            )}
          >
            {/* Subtle top highlight */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />

            {/* Scrollable content area */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-2 md:px-4 lg:px-6">
              {children}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
