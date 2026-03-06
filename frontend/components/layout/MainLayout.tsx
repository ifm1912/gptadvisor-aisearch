"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Sidebar, type ActiveView } from "./Sidebar";
import { QuickActions } from "./QuickActions";
import { useTranslation } from "@/lib/i18n";

/** Decorative background color per view — soft color band across the top */
const VIEW_COLORS: Record<ActiveView, string> = {
  home: "#ead8f3",      // soft purple
  explore: "#feead2",   // soft orange
  activity: "#ddf7fc",  // soft cyan
};

/** Main routes that show the decorative color band */
const MAIN_ROUTES = new Set(["/inicio", "/explorar", "/actividad"]);

/** Routes where right sidebar (QuickActions) is hidden so content goes full-width */
const WIDE_CONTENT_PREFIXES = ["/explorar/fondos", "/product/", "/comparar"];

function getActiveView(pathname: string): ActiveView {
  if (pathname.startsWith("/inicio")) return "home";
  if (pathname.startsWith("/actividad")) return "activity";
  return "explore"; // /explorar, /explorar/fondos, /product/...
}

function isMainRoute(pathname: string): boolean {
  return MAIN_ROUTES.has(pathname);
}

interface MainLayoutProps {
  children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const activeView = getActiveView(pathname);
  const showColorBand = isMainRoute(pathname);
  const hideQuickActions = WIDE_CONTENT_PREFIXES.some((p) => pathname.startsWith(p));

  return (
    <div className="min-h-screen bg-[#fafafa] relative">
      {/* Decorative color band — scrolls away with content */}
      <div
        key={activeView}
        aria-hidden
        className="absolute top-0 left-0 right-0 pointer-events-none z-0"
        style={{
          height: showColorBand ? 200 : 64,
          backgroundColor: VIEW_COLORS[activeView],
        }}
      />

      {/* Header */}
      <Header bandColor={VIEW_COLORS[activeView]} />

      {/* Main body below header */}
      <div className="pt-[68px] min-h-screen flex flex-col relative z-10">
        {/* Content area: sidebar + main + quick actions */}
        <div className="flex-1 flex gap-6 xl:gap-10 px-6 lg:px-10 xl:px-16 2xl:px-24 py-6 max-w-[1600px] mx-auto w-full">
          {/* Left sidebar */}
          <Sidebar activeView={activeView} />

          {/* Central content */}
          <main className="flex-1 min-w-0">
            {children}
          </main>

          {/* Right sidebar - quick actions (hidden on wide-content pages) */}
          {!hideQuickActions && <QuickActions pushBelowBand={showColorBand} />}
        </div>

        {/* Footer */}
        <footer className="py-6 text-center">
          <p className="text-xs text-gray-400">
            &copy; {t("layout.footer")}
          </p>
        </footer>
      </div>
    </div>
  );
}
