"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Search, Loader2, ChevronRight } from "lucide-react";
import { cn, debounce } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useIsMobile } from "@/lib/hooks";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { api } from "@/lib/api";
import { findFilterById } from "@/components/filters/filter-config";
import { resolveLabel } from "@/components/filters/filter-types";
import {
  findFilterValuesInQuerySpec,
  upsertMultiSelectFilter,
} from "@/components/filters/filter-utils";
import type { TextSearchOption } from "@/types/api";
import type { FilterGroup } from "@/types";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";

/* ──────────────────── Types ──────────────────── */

interface RetailFiltersModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface DraftState {
  product_type: string[];
  asset_type: string[];
  currency: string[];
  risk: string[];
  management_company_name: string[];
}

/* ──────────────────── Constants ──────────────────── */

const INITIAL_CURRENCY_COUNT = 8;

/* ──────────────────── Chip Component ──────────────────── */

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "px-3 py-1.5 rounded-full text-sm border transition-colors duration-150",
        selected
          ? "border-[#1a3bdf] bg-[#1a3bdf] text-white"
          : "border-gray-200 text-gray-700 hover:bg-gray-50"
      )}
    >
      {children}
    </button>
  );
}

/* ──────────────────── Main Component ──────────────────── */

export function RetailFiltersModal({ open, onOpenChange }: RetailFiltersModalProps) {
  const { t } = useTranslation();
  const rl = (key: string | undefined, fb: string) =>
    resolveLabel(key, fb, t as (k: string) => string);
  const isMobile = useIsMobile();

  const { querySpec, updateFilters, setAdvancedFiltersOpen } = useSearchStore();

  // Static options from filter-config
  const productTypeOptions = findFilterById("product_type")?.options || [];
  const assetTypeOptions = findFilterById("asset_type")?.options || [];
  const currencyOptions = findFilterById("currency")?.options || [];
  const riskOptions = findFilterById("risk")?.options || [];

  // Draft state (local copy while modal is open)
  const [draft, setDraft] = useState<DraftState>({
    product_type: [],
    asset_type: [],
    currency: [],
    risk: [],
    management_company_name: [],
  });

  // Currency expand/collapse
  const [currencyExpanded, setCurrencyExpanded] = useState(false);

  // Manager search state
  const [managerSearch, setManagerSearch] = useState("");
  const [managerSuggestions, setManagerSuggestions] = useState<TextSearchOption[]>([]);
  const [managerLoading, setManagerLoading] = useState(false);
  const managerInputRef = useRef<HTMLInputElement>(null);

  // Sync draft from store when modal opens
  useEffect(() => {
    if (open) {
      setDraft({
        product_type: findFilterValuesInQuerySpec(querySpec.filters, "product_type"),
        asset_type: findFilterValuesInQuerySpec(querySpec.filters, "asset_type"),
        currency: findFilterValuesInQuerySpec(querySpec.filters, "currency"),
        risk: findFilterValuesInQuerySpec(querySpec.filters, "risk"),
        management_company_name: findFilterValuesInQuerySpec(querySpec.filters, "management_company_name"),
      });
      setCurrencyExpanded(false);
      setManagerSearch("");
      setManagerSuggestions([]);
    }
  }, [open, querySpec.filters]);

  // Count total selected filters in draft
  const totalSelected = useMemo(
    () =>
      draft.product_type.length +
      draft.asset_type.length +
      draft.currency.length +
      draft.risk.length +
      draft.management_company_name.length,
    [draft]
  );

  // Toggle a value in a draft field
  const toggleDraft = (field: keyof DraftState, value: string) => {
    setDraft((prev) => {
      const current = prev[field];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [field]: next };
    });
  };

  // Manager search with debounce
  const searchManagers = useCallback(
    debounce(async (query: string) => {
      if (query.length < 2) {
        setManagerSuggestions([]);
        setManagerLoading(false);
        return;
      }
      setManagerLoading(true);
      try {
        const res = await api.searchTextColumn("management_company_name", query);
        setManagerSuggestions(res.options);
      } catch {
        setManagerSuggestions([]);
      } finally {
        setManagerLoading(false);
      }
    }, 300),
    []
  );

  const handleManagerSearchChange = (value: string) => {
    setManagerSearch(value);
    if (value.length >= 2) setManagerLoading(true);
    searchManagers(value);
  };

  const selectManager = (value: string) => {
    setDraft((prev) => {
      const current = prev.management_company_name;
      if (current.includes(value)) return prev;
      return { ...prev, management_company_name: [...current, value] };
    });
    setManagerSearch("");
    setManagerSuggestions([]);
  };

  const removeManager = (value: string) => {
    setDraft((prev) => ({
      ...prev,
      management_company_name: prev.management_company_name.filter((v) => v !== value),
    }));
  };

  // Apply draft to store
  const handleApply = () => {
    let filters: FilterGroup = querySpec.filters;

    // Apply each field with its correct operator
    const fields: { key: keyof DraftState; column: string; operator: "equals" | "contains" }[] = [
      { key: "product_type", column: "product_type", operator: "equals" },
      { key: "asset_type", column: "asset_type", operator: "contains" },
      { key: "currency", column: "currency", operator: "contains" },
      { key: "risk", column: "risk", operator: "equals" },
      { key: "management_company_name", column: "management_company_name", operator: "equals" },
    ];

    for (const { key, column, operator } of fields) {
      filters = upsertMultiSelectFilter(filters, column, draft[key], operator);
    }

    updateFilters(filters);
    onOpenChange(false);
  };

  // Open advanced filters
  const handleGoAdvanced = () => {
    onOpenChange(false);
    setAdvancedFiltersOpen(true);
  };

  // Visible currency options
  const visibleCurrencyOptions = currencyExpanded
    ? currencyOptions
    : currencyOptions.slice(0, INITIAL_CURRENCY_COUNT);
  const hiddenCurrencyCount = currencyOptions.length - INITIAL_CURRENCY_COUNT;

  /* ── Render body ── */
  const body = (
    <div className="space-y-6 py-2">
      {/* 1. Product Type */}
      <FilterSection label={t("filters.retailProductType" as TranslationKey)}>
        <div className="flex flex-wrap gap-2">
          {productTypeOptions.map((opt) => (
            <Chip
              key={opt.value}
              selected={draft.product_type.includes(opt.value)}
              onClick={() => toggleDraft("product_type", opt.value)}
            >
              {rl(opt.i18nKey, opt.label)}
            </Chip>
          ))}
        </div>
      </FilterSection>

      {/* 2. Category (asset_type) */}
      <FilterSection label={t("filters.retailCategory" as TranslationKey)}>
        <div className="flex flex-wrap gap-2">
          {assetTypeOptions.map((opt) => (
            <Chip
              key={opt.value}
              selected={draft.asset_type.includes(opt.value)}
              onClick={() => toggleDraft("asset_type", opt.value)}
            >
              {rl(opt.i18nKey, opt.label)}
            </Chip>
          ))}
        </div>
      </FilterSection>

      {/* 3. Currency */}
      <FilterSection label={t("filters.retailCurrency" as TranslationKey)}>
        <div className="flex flex-wrap gap-2">
          {visibleCurrencyOptions.map((opt) => (
            <Chip
              key={opt.value}
              selected={draft.currency.includes(opt.value)}
              onClick={() => toggleDraft("currency", opt.value)}
            >
              {opt.label}
            </Chip>
          ))}
          {!currencyExpanded && hiddenCurrencyCount > 0 && (
            <button
              type="button"
              onClick={() => setCurrencyExpanded(true)}
              className="px-3 py-1.5 rounded-full text-sm border border-dashed border-gray-300 text-gray-500 hover:bg-gray-50 transition-colors"
            >
              {t("filters.retailShowMore" as TranslationKey).replace("{n}", String(hiddenCurrencyCount))}
            </button>
          )}
        </div>
      </FilterSection>

      {/* 4. Risk Level */}
      <FilterSection label={t("filters.retailRisk" as TranslationKey)}>
        <div className="flex flex-wrap gap-2">
          {riskOptions.map((opt) => (
            <Chip
              key={opt.value}
              selected={draft.risk.includes(opt.value)}
              onClick={() => toggleDraft("risk", opt.value)}
            >
              {opt.value}
            </Chip>
          ))}
        </div>
      </FilterSection>

      {/* 5. Manager (autocomplete) */}
      <FilterSection label={t("filters.retailManager" as TranslationKey)}>
        {/* Selected managers as chips */}
        {draft.management_company_name.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {draft.management_company_name.map((name) => (
              <span
                key={name}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm border border-[#1a3bdf] bg-[#1a3bdf] text-white"
              >
                {name}
                <button
                  type="button"
                  onClick={() => removeManager(name)}
                  className="ml-0.5 hover:text-white/70"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Search input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            ref={managerInputRef}
            type="text"
            value={managerSearch}
            onChange={(e) => handleManagerSearchChange(e.target.value)}
            placeholder={t("filters.retailSearchManager" as TranslationKey)}
            className="w-full h-10 pl-9 pr-9 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-[#1a3bdf] focus:ring-2 focus:ring-[#1a3bdf]/10"
          />
          {managerLoading && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
          )}
        </div>

        {/* Suggestions dropdown */}
        {managerSearch.length >= 2 && managerSuggestions.length > 0 && (
          <div className="mt-1 border border-gray-200 rounded-lg bg-white max-h-[160px] overflow-y-auto shadow-sm">
            {managerSuggestions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => selectManager(opt.value)}
                className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 transition-colors"
              >
                <span className="truncate">{opt.label}</span>
                <span className="text-xs text-gray-400 ml-2">({opt.count})</span>
              </button>
            ))}
          </div>
        )}
      </FilterSection>
    </div>
  );

  /* ── Footer ── */
  const footer = (
    <div className="flex items-center justify-between">
      <button
        type="button"
        onClick={handleGoAdvanced}
        className="flex items-center gap-1 text-sm font-medium text-[#1a3bdf] hover:underline"
      >
        {t("filters.retailGoAdvanced" as TranslationKey)}
        <ChevronRight className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={handleApply}
        className="px-5 py-2.5 rounded-lg bg-[#1a3bdf] text-white text-sm font-medium hover:bg-[#1530b0] transition-colors"
      >
        {totalSelected > 0
          ? t("filters.retailApplyCount" as TranslationKey).replace("{n}", String(totalSelected))
          : t("filters.apply")}
      </button>
    </div>
  );

  /* ── Mobile: Drawer ── */
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[85vh]">
          <DrawerHeader className="text-left">
            <DrawerTitle className="text-lg font-semibold">
              {t("filters.retailTitle" as TranslationKey)}
            </DrawerTitle>
            <p className="text-sm text-gray-500 mt-0.5">
              {t("filters.retailSubtitle" as TranslationKey)}
            </p>
          </DrawerHeader>
          <div className="px-4 overflow-y-auto flex-1">{body}</div>
          <DrawerFooter className="border-t border-gray-100 pt-4">
            {footer}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  /* ── Desktop: Dialog ── */
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle className="text-lg font-semibold">
            {t("filters.retailTitle" as TranslationKey)}
          </DialogTitle>
          <p className="text-sm text-gray-500 mt-0.5">
            {t("filters.retailSubtitle" as TranslationKey)}
          </p>
        </DialogHeader>
        <div className="px-6 overflow-y-auto flex-1">{body}</div>
        <div className="px-6 pb-6 pt-4 border-t border-gray-100">{footer}</div>
      </DialogContent>
    </Dialog>
  );
}

/* ──────────────────── Section wrapper ──────────────────── */

function FilterSection({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
        {label}
      </h4>
      {children}
    </div>
  );
}
