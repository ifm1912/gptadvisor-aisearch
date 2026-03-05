"use client";

import React, { useState } from "react";
import {
  Crown,
  CreditCard,
  Landmark,
  Briefcase,
  TrendingUp,
  Home,
  Banknote,
  Shield,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { InversionTab } from "./InversionTab";

/* ──────────────────── Types ──────────────────── */

type TabId =
  | "planPremium"
  | "cuentas"
  | "depositos"
  | "carteras"
  | "inversion"
  | "hipotecas"
  | "financiacion"
  | "seguros";

interface ExplorarTab {
  id: TabId;
  labelKey: string;
  icon: typeof Crown;
}

const TABS: ExplorarTab[] = [
  { id: "planPremium", labelKey: "explore.tabPlanPremium", icon: Crown },
  { id: "cuentas", labelKey: "explore.tabCuentas", icon: CreditCard },
  { id: "depositos", labelKey: "explore.tabDepositos", icon: Landmark },
  { id: "carteras", labelKey: "explore.tabCarteras", icon: Briefcase },
  { id: "inversion", labelKey: "explore.tabInversion", icon: TrendingUp },
  { id: "hipotecas", labelKey: "explore.tabHipotecas", icon: Home },
  { id: "financiacion", labelKey: "explore.tabFinanciacion", icon: Banknote },
  { id: "seguros", labelKey: "explore.tabSeguros", icon: Shield },
];

/* ──────────────────── Promo carousel ──────────────────── */

interface PromoCard {
  titleKey: string;
  descKey: string;
  gradient: string;
}

const PROMOS: PromoCard[] = [
  {
    titleKey: "explore.promo1Title",
    descKey: "explore.promo1Desc",
    gradient: "from-amber-50 to-amber-100",
  },
  {
    titleKey: "explore.promo2Title",
    descKey: "explore.promo2Desc",
    gradient: "from-rose-50 to-rose-100",
  },
  {
    titleKey: "explore.promo3Title",
    descKey: "explore.promo3Desc",
    gradient: "from-blue-50 to-blue-100",
  },
];

/* ──────────────────── Component ──────────────────── */

export function ExplorarPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabId>("inversion");
  const [promoIndex, setPromoIndex] = useState(0);

  const canPrev = promoIndex > 0;
  const canNext = promoIndex < PROMOS.length - 1;

  return (
    <div className="space-y-6">
      {/* Title */}
      <h2 className="text-2xl font-bold text-gray-900">
        {t("explore.title")}
      </h2>

      {/* Promo Carousel */}
      <div className="relative">
        <div className="flex gap-4 overflow-hidden">
          {PROMOS.map((promo, i) => (
            <div
              key={i}
              className={cn(
                "flex-shrink-0 w-[280px] rounded-2xl p-5 transition-transform duration-300",
                `bg-gradient-to-br ${promo.gradient}`
              )}
              style={{
                transform: `translateX(-${promoIndex * (280 + 16)}px)`,
              }}
            >
              <h3 className="text-sm font-bold text-gray-900">
                {t(promo.titleKey as any)}
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                {t(promo.descKey as any)}
              </p>
            </div>
          ))}
        </div>

        {/* Carousel controls */}
        {canPrev && (
          <button
            onClick={() => setPromoIndex((i) => i - 1)}
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center hover:bg-gray-50"
          >
            <ChevronLeft className="h-4 w-4 text-gray-600" />
          </button>
        )}
        {canNext && (
          <button
            onClick={() => setPromoIndex((i) => i + 1)}
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-3 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center hover:bg-gray-50"
          >
            <ChevronRight className="h-4 w-4 text-gray-600" />
          </button>
        )}
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
        {TABS.map(({ id, labelKey, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={cn(
                "flex flex-col items-center gap-1.5 px-4 py-3 rounded-xl min-w-[80px] transition-all text-center",
                isActive
                  ? "text-[#1a3bdf] border-b-2 border-[#1a3bdf]"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              )}
            >
              <Icon
                className="h-5 w-5"
                strokeWidth={isActive ? 2 : 1.5}
              />
              <span className="text-xs font-medium leading-tight whitespace-nowrap">
                {t(labelKey as any)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === "inversion" ? (
          <InversionTab />
        ) : (
          <div className="py-12 text-center">
            <p className="text-sm text-gray-400">
              {t("explore.comingSoon")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
