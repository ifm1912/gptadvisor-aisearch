"use client";

import React from "react";
import Link from "next/link";
import { TrendingUp, Leaf, PiggyBank, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

/* ──────────────────── Types ──────────────────── */

interface ProductCard {
  titleKey: string;
  descKey: string;
  icon: typeof TrendingUp;
  href?: string; // navigates to this route
}

const PRODUCTS: ProductCard[] = [
  {
    titleKey: "explore.cardFondos",
    descKey: "explore.cardFondosDesc",
    icon: TrendingUp,
    href: "/explorar/fondos",
  },
  {
    titleKey: "explore.cardFondosISR",
    descKey: "explore.cardFondosISRDesc",
    icon: Leaf,
  },
  {
    titleKey: "explore.cardPensiones",
    descKey: "explore.cardPensionesDesc",
    icon: PiggyBank,
  },
  {
    titleKey: "explore.cardAcciones",
    descKey: "explore.cardAccionesDesc",
    icon: BarChart3,
  },
];

/* ──────────────────── Component ──────────────────── */

export function InversionTab() {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      {/* Section header */}
      <div>
        <h3 className="text-lg font-bold text-gray-900">
          {t("explore.investmentProducts")}
        </h3>
        <button className="text-sm text-[#1a3bdf] font-medium hover:underline mt-0.5">
          {t("explore.investmentProductsLink")}
        </button>
      </div>

      {/* Product grid 2x2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {PRODUCTS.map((product) => {
          const Icon = product.icon;
          const cardContent = (
            <>
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Icon className="h-5 w-5 text-[#1a3bdf]" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-gray-900">
                  {t(product.titleKey as any)}
                </h4>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  {t(product.descKey as any)}
                </p>
              </div>
            </>
          );

          const sharedClasses = cn(
            "flex items-start gap-4 p-5 rounded-xl border border-gray-100 bg-white",
            "text-left transition-all hover:shadow-md hover:border-gray-200",
            product.href && "cursor-pointer"
          );

          if (product.href) {
            return (
              <Link
                key={product.titleKey}
                href={product.href}
                className={sharedClasses}
              >
                {cardContent}
              </Link>
            );
          }

          return (
            <div
              key={product.titleKey}
              className={sharedClasses}
            >
              {cardContent}
            </div>
          );
        })}
      </div>
    </div>
  );
}
