"use client";

import React, { useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { mockActivities, type ActivityItem, type ActivityType } from "@/lib/mock/activity-data";
import {
  ShoppingCart,
  ArrowDown,
  Wallet,
  Bell,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";

type TabKey = "all" | "movements" | "notifications" | "promotions";

const ICON_MAP: Record<string, React.ElementType> = {
  "shopping-cart": ShoppingCart,
  "arrow-down": ArrowDown,
  wallet: Wallet,
  bell: Bell,
  "file-text": FileText,
};

function getFilteredItems(items: ActivityItem[], tab: TabKey): ActivityItem[] {
  switch (tab) {
    case "movements":
      return items.filter((i) => i.type === "movement");
    case "notifications":
      return items.filter((i) => i.type === "notification");
    case "promotions":
      return items.filter((i) => i.type === "promo");
    default:
      return items;
  }
}

function formatActivityDate(dateStr: string | undefined): string {
  if (!dateStr) return "";
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

function formatAmount(amount: number): string {
  const formatted = new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return formatted;
}

function PromoCard({ item }: { item: ActivityItem }) {
  const { t } = useTranslation();
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 flex items-center gap-4">
      <div className="relative shrink-0">
        <span className="absolute -top-2 -left-2 bg-[#e91e8c] text-white text-xs font-bold px-2 py-0.5 rounded-md z-10">
          Promo
        </span>
        {/* Placeholder gradient since promo images may not exist */}
        <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
          <span className="text-2xl">🎁</span>
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900">{item.title}</p>
        <p className="text-xs text-gray-500 mt-0.5">{item.subtitle}</p>
      </div>
      <a
        href={item.link || "#"}
        className="text-sm text-[#1a3bdf] font-medium hover:underline shrink-0"
      >
        {t("activity.viewPromo")}
      </a>
    </div>
  );
}

function MovementCard({ item }: { item: ActivityItem }) {
  const IconComp = item.icon ? ICON_MAP[item.icon] : ShoppingCart;
  const isPositive = (item.amount ?? 0) >= 0;

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 flex items-center gap-4">
      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
        {IconComp && <IconComp className="h-5 w-5 text-gray-600" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900">{item.title}</p>
        <p className="text-xs text-gray-500 mt-0.5">{item.subtitle}</p>
      </div>
      <div className="text-right shrink-0">
        {item.amount !== undefined && (
          <p
            className={cn(
              "text-sm font-semibold",
              isPositive ? "text-green-600" : "text-red-600"
            )}
          >
            {formatAmount(item.amount)}
          </p>
        )}
        {item.date && (
          <p className="text-xs text-gray-400 mt-0.5">
            {formatActivityDate(item.date)}
          </p>
        )}
      </div>
    </div>
  );
}

function NotificationCard({ item }: { item: ActivityItem }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 flex items-center gap-4">
      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
        <Bell className="h-5 w-5 text-gray-600" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900">{item.title}</p>
        <p className="text-xs text-gray-500 mt-0.5">{item.subtitle}</p>
      </div>
      {item.date && (
        <p className="text-xs text-gray-400 shrink-0">
          {formatActivityDate(item.date)}
        </p>
      )}
    </div>
  );
}

function ActivityCard({ item }: { item: ActivityItem }) {
  switch (item.type) {
    case "promo":
      return <PromoCard item={item} />;
    case "movement":
      return <MovementCard item={item} />;
    case "notification":
      return <NotificationCard item={item} />;
  }
}

export function ActividadPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabKey>("all");

  const tabs: { key: TabKey; label: string }[] = [
    { key: "all", label: t("activity.tabAll") },
    { key: "movements", label: t("activity.tabMovements") },
    { key: "notifications", label: t("activity.tabNotifications") },
    { key: "promotions", label: t("activity.tabPromotions") },
  ];

  const filteredItems = getFilteredItems(mockActivities, activeTab);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        {t("view.activityTitle")}
      </h2>

      {/* Tab bar */}
      <div className="flex gap-6 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "text-sm pb-1 transition-colors",
              activeTab === tab.key
                ? "font-bold text-gray-900"
                : "font-medium text-[#1a3bdf] hover:text-[#1a3bdf]/80"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Activity list */}
      <div className="space-y-3">
        {filteredItems.length === 0 ? (
          <p className="text-sm text-gray-500 py-8 text-center">
            {t("activity.noItems")}
          </p>
        ) : (
          filteredItems.map((item, idx) => (
            <ActivityCard key={idx} item={item} />
          ))
        )}
      </div>
    </div>
  );
}
