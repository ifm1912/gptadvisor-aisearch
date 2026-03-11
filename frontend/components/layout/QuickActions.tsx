"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Wallet,
  Percent,
  ArrowDownToLine,
  CalendarClock,
  TrendingUp,
  Flag,
  X,
} from "lucide-react";
import { useTranslation, type TranslationKey } from "@/lib/i18n";

interface ActionItem {
  labelKey: TranslationKey;
  icon: typeof ArrowRight;
  color: string;
  href?: string;
}

const ACTIONS: ActionItem[] = [
  { labelKey: "quickActions.transfer", icon: ArrowRight, color: "#4A90D9" },
  { labelKey: "quickActions.contribute", icon: Wallet, color: "#E8636A" },
  { labelKey: "quickActions.bizum", icon: Percent, color: "#7B5EA7" },
  { labelKey: "quickActions.bringFunds", icon: ArrowDownToLine, color: "#E8636A" },
  { labelKey: "quickActions.schedule", icon: CalendarClock, color: "#2BA89E" },
  { labelKey: "quickActions.buyFunds", icon: TrendingUp, color: "#3B5998", href: "/explorar/fondos" },
];

interface PromoItem {
  id: string;
  titleKey: TranslationKey;
  descKey: TranslationKey;
}

const PROMOS: PromoItem[] = [
  { id: "promo1", titleKey: "quickActions.promo1Title", descKey: "quickActions.promo1Desc" },
  { id: "promo2", titleKey: "quickActions.promo2Title", descKey: "quickActions.promo2Desc" },
];

interface QuickActionsProps {
  pushBelowBand?: boolean;
}

export function QuickActions({ pushBelowBand = false }: QuickActionsProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [dismissedPromos, setDismissedPromos] = useState<Set<string>>(new Set());

  const dismissPromo = (id: string) => {
    setDismissedPromos((prev) => new Set(prev).add(id));
  };

  const visiblePromos = PROMOS.filter((p) => !dismissedPromos.has(p.id));

  return (
    <aside className={`w-[320px] shrink-0 hidden xl:block space-y-6 ${pushBelowBand ? "pt-[132px]" : ""}`}>
      {/* Quick action buttons */}
      <div>
        <h4 className="text-lg font-bold text-gray-900 mb-4">
          {t("quickActions.title")}
        </h4>
        <div className="grid grid-cols-2 gap-4">
          {ACTIONS.map(({ labelKey, icon: Icon, color, href }) => (
            <button
              key={labelKey}
              onClick={href ? () => router.push(href) : undefined}
              className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-gray-50 transition-colors group"
            >
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center group-hover:bg-gray-100 transition-colors">
                <Icon className="h-5 w-5" style={{ color }} />
              </div>
              <span className="text-xs text-gray-700 text-center leading-tight font-medium">
                {t(labelKey)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* News and promotions */}
      {visiblePromos.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Flag className="h-4 w-4 text-gray-500" />
            <h4 className="text-base font-bold text-gray-900">
              {t("quickActions.newsTitle")}
            </h4>
          </div>
          <div className="space-y-3">
            {visiblePromos.map(({ id, titleKey, descKey }) => (
              <div
                key={id}
                className="relative bg-gray-50 rounded-xl p-4 pr-10"
              >
                <button
                  onClick={() => dismissPromo(id)}
                  className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
                <p className="text-sm font-semibold text-gray-900">
                  {t(titleKey)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {t(descKey)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
