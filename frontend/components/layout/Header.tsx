"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ProductSearchBar } from "@/components/product/ProductSearchBar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBrand } from "@/lib/brand";
import { useTranslation } from "@/lib/i18n";
import { useTheme } from "@/lib/hooks";

interface HeaderProps {
  className?: string;
}

export function Header({ className }: HeaderProps) {
  const pathname = usePathname();
  const isProductPage = pathname.startsWith("/product/");
  const { config } = useBrand();
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-40 h-14",
        "flex items-center px-4 lg:px-6",
        "bg-transparent",
        className
      )}
    >
      {/* Logo Section — constrained to header height */}
      <Link href="/" className="flex items-center justify-center ml-4 shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={config.assets.logo.src}
          alt={config.assets.logo.alt}
          className="object-contain object-left"
          style={{
            maxHeight: 32,
            maxWidth: 200,
            width: "auto",
            height: "auto",
          }}
        />
      </Link>

      {/* Product search in header (product detail pages only) */}
      <div className="flex-1 flex justify-center px-4">
        {isProductPage && (
          <ProductSearchBar className="w-full max-w-[560px] hidden md:block" />
        )}
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 shrink-0">
        <TooltipProvider delayDuration={300}>
          {/* Dark mode toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={toggleTheme}>
                {theme === "dark" ? (
                  <Sun className="h-5 w-5 text-text-secondary" />
                ) : (
                  <Moon className="h-5 w-5 text-text-secondary" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{theme === "dark" ? t("layout.lightMode") : t("layout.darkMode")}</p>
            </TooltipContent>
          </Tooltip>

          {/* Notifications */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5 text-text-secondary" />
                <span className="absolute top-2 right-2 h-2 w-2 bg-primary rounded-full animate-pulse" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{t("layout.notifications")}</p>
            </TooltipContent>
          </Tooltip>

          {/* User Avatar */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative h-9 w-9 rounded-full bg-gradient-to-br from-primary to-accent"
              >
                <span className="text-sm font-semibold text-white">DA</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{t("layout.myAccount")}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </header>
  );
}
