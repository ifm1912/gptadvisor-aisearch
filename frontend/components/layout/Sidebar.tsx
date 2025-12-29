"use client";

import React from "react";
import {
  LayoutDashboard,
  Search,
  Bookmark,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSearchStore } from "@/lib/store";

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  href: string;
  active?: boolean;
}

const navItems: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard className="h-5 w-5" />,
    href: "/dashboard",
  },
  {
    id: "search",
    label: "Búsqueda",
    icon: <Search className="h-5 w-5" />,
    href: "/",
    active: true,
  },
  {
    id: "saved",
    label: "Guardados",
    icon: <Bookmark className="h-5 w-5" />,
    href: "/saved",
  },
  {
    id: "settings",
    label: "Configuración",
    icon: <Settings className="h-5 w-5" />,
    href: "/settings",
  },
];

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const { sidebarCollapsed, toggleSidebar } = useSearchStore();

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "fixed left-0 top-16 bottom-0 z-30",
          "flex flex-col",
          "bg-transparent",
          "transition-all duration-300 ease-in-out",
          sidebarCollapsed ? "w-[72px]" : "w-60",
          "hidden md:flex",
          className
        )}
      >
        {/* Navigation */}
        <nav className="flex-1 py-4 px-3">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.id}>
                {sidebarCollapsed ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <a
                        href={item.href}
                        className={cn(
                          "flex items-center justify-center h-11 w-11 mx-auto rounded-xl",
                          "transition-all duration-200",
                          item.active
                            ? "bg-primary-light text-primary shadow-soft"
                            : "text-text-secondary hover:bg-background-app hover:text-text-primary"
                        )}
                      >
                        {item.icon}
                      </a>
                    </TooltipTrigger>
                    <TooltipContent side="right" sideOffset={8}>
                      <p>{item.label}</p>
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <a
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 h-11 px-3 rounded-xl",
                      "transition-all duration-200",
                      item.active
                        ? "bg-primary-light text-primary border-l-[3px] border-primary shadow-soft"
                        : "text-text-secondary hover:bg-background-app hover:text-text-primary"
                    )}
                  >
                    {item.icon}
                    <span
                      className={cn(
                        "font-medium text-sm transition-opacity duration-200",
                        sidebarCollapsed ? "opacity-0" : "opacity-100"
                      )}
                    >
                      {item.label}
                    </span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>

        {/* Collapse Button */}
        <div className="p-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size={sidebarCollapsed ? "icon" : "default"}
                onClick={toggleSidebar}
                className={cn(
                  "w-full justify-center",
                  sidebarCollapsed ? "h-11 w-11 mx-auto" : ""
                )}
              >
                {sidebarCollapsed ? (
                  <ChevronRight className="h-5 w-5" />
                ) : (
                  <>
                    <ChevronLeft className="h-5 w-5 mr-2" />
                    <span>Colapsar</span>
                  </>
                )}
              </Button>
            </TooltipTrigger>
            {sidebarCollapsed && (
              <TooltipContent side="right" sideOffset={8}>
                <p>Expandir</p>
              </TooltipContent>
            )}
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  );
}
