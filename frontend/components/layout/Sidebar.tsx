"use client";

import React from "react";
import Link from "next/link";
import { Home, Zap, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation, type TranslationKey } from "@/lib/i18n";

export type ActiveView = "home" | "explore" | "activity";

interface SidebarProps {
  activeView: ActiveView;
}

const NAV_ITEMS: { id: ActiveView; href: string; icon: typeof Home; labelKey: TranslationKey }[] = [
  { id: "home", href: "/inicio", icon: Home, labelKey: "nav.home" },
  { id: "explore", href: "/explorar/fondos", icon: Zap, labelKey: "nav.explore" },
  { id: "activity", href: "/actividad", icon: CalendarDays, labelKey: "nav.activity" },
];

export function Sidebar({ activeView }: SidebarProps) {
  const { t } = useTranslation();

  return (
    <nav className="w-[200px] shrink-0 hidden lg:block sticky top-[92px] self-start">
      <div className="bg-white rounded-2xl py-2 px-2 shadow-sm space-y-2">
        {NAV_ITEMS.map(({ id, href, icon: Icon, labelKey }) => {
          const isActive = activeView === id;
          return (
            <Link
              key={id}
              href={href}
              className={cn(
                "flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm transition-all",
                "hover:bg-gray-50",
                isActive
                  ? "bg-[#f5f5f5] font-semibold text-gray-900"
                  : "text-gray-600 font-medium"
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2 : 1.5} />
              <span>{t(labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
