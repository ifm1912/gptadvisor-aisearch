"use client";

import React from "react";
import Link from "next/link";
import { Eye, HelpCircle, MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBrand } from "@/lib/brand";
import { useTranslation } from "@/lib/i18n";

interface HeaderProps {
  className?: string;
  bandColor?: string;
}

export function Header({ className, bandColor }: HeaderProps) {
  const { config } = useBrand();
  const { t } = useTranslation();

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-40 h-16",
          "flex items-center px-3 md:px-6 lg:px-10 xl:px-16 2xl:px-24",
          className
        )}
        style={{ backgroundColor: bandColor ?? "#fafafa" }}
      >
        {/* Logo Section */}
        <Link href="/" className="flex items-center shrink-0 relative z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={config.assets.logo.src}
            alt={config.assets.logo.alt}
            className="object-contain object-left"
            style={{
              maxHeight: 36,
              maxWidth: 200,
              width: "auto",
              height: "auto",
            }}
          />
        </Link>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right Section - Pill buttons */}
        <div className="flex items-center gap-1.5 md:gap-3 shrink-0 relative z-10">
          {/* Ocultar button */}
          <button
            className={cn(
              "flex items-center gap-2 p-2 md:px-4 md:py-2 rounded-full",
              "border border-gray-200 bg-white/80 backdrop-blur-sm",
              "text-sm font-medium text-gray-700",
              "hover:bg-gray-50 transition-colors"
            )}
          >
            <Eye className="h-4 w-4" />
            <span className="hidden md:inline">{t("layout.hide")}</span>
          </button>

          {/* Ayuda button */}
          <button
            className={cn(
              "flex items-center gap-2 p-2 md:px-4 md:py-2 rounded-full",
              "border border-gray-200 bg-white/80 backdrop-blur-sm",
              "text-sm font-medium text-gray-700",
              "hover:bg-gray-50 transition-colors"
            )}
          >
            <HelpCircle className="h-4 w-4" />
            <span className="hidden md:inline">{t("layout.help")}</span>
          </button>

          {/* Yo button */}
          <button
            className={cn(
              "flex items-center gap-2 p-2 md:px-4 md:py-2 rounded-full",
              "border border-gray-200 bg-white/80 backdrop-blur-sm",
              "text-sm font-medium text-gray-700",
              "hover:bg-gray-50 transition-colors"
            )}
          >
            <MoreVertical className="h-4 w-4" />
            <span className="hidden md:inline">{t("layout.me")}</span>
          </button>
        </div>
      </header>

    </>
  );
}
