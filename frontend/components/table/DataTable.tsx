"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { ArrowUpDown, ArrowUp, ArrowDown, AlertCircle, ArrowDownUp, ChevronLeft, ChevronRight, Star, MoreVertical, Copy, Check, Eye, ShoppingCart, GitCompare } from "lucide-react";
import { cn, formatReturnES, formatTERES, getProductTypeLabel, getAssetTypeLabel } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useSearchQuery, useRecentlyViewed, useIsMobile } from "@/lib/hooks";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import { FundListCard } from "./FundListCard";
import { FundListCardSkeletonList } from "./FundListCardSkeleton";
import { MobileSortDrawer } from "./MobileSortDrawer";
import type { Instrument } from "@/types/api";

// ── Types ────────────────────────────────────────────────────────────────────

export type TableViewTab = "general" | "rentabilidades" | "comisiones" | "mercado" | "operativa" | "ratios" | "otros";

interface Column {
  key: keyof Instrument | "actions" | "buy";
  label: string;
  sortable?: boolean;
  width: string;
  headerClassName?: string;
  cellClassName?: string;
  render?: (value: any, instrument: Instrument) => React.ReactNode;
}

interface GroupedHeader {
  keys: Set<string>;
  label: TranslationKey;
}

// ── Sort label keys (for mobile sort drawer) ─────────────────────────────────

const SORT_LABEL_KEYS: Record<string, TranslationKey> = {
  name: "table.name",
  product_type: "table.type",
  currency: "table.currency",
  asset_type: "table.category",
  ytd_rate_of_return: "table.ytd",
  rate_1y: "table.1y",
  rate_3ya: "table.3y",
  rate_5ya: "table.5y",
  total_expense_ratio: "table.ter",
  risk: "table.riskLevel",
  management_fee: "table.managementFee",
  performance_fee: "table.performanceFee",
  subscription_fee: "table.subscriptionFee",
  redemption_fee: "table.redemptionFee",
  geography: "table.geography",
  sector_or_theme: "table.sector",
  standard_deviation_1y: "table.volatility",
  sharpe_ratio_1y: "table.sharpe",
  drawdown_1y: "table.drawdown",
  alpha_1y: "risk.alpha",
  beta_1y: "risk.beta",
};

// ── Grouped headers per tab ──────────────────────────────────────────────────

const GROUPED_HEADERS: Record<TableViewTab, GroupedHeader[]> = {
  general: [
    { keys: new Set(["ytd_rate_of_return", "rate_1y", "rate_3ya", "rate_5ya", "total_expense_ratio"]), label: "table.annualizedReturn" },
  ],
  rentabilidades: [
    { keys: new Set(["ytd_rate_of_return", "rate_1y", "rate_3ya", "rate_5ya"]), label: "table.annualizedReturn" },
    { keys: new Set(["performance_2025", "performance_2024", "performance_2023", "performance_2022"]), label: "table.annualReturn" },
  ],
  comisiones: [],
  mercado: [],
  operativa: [],
  ratios: [
    { keys: new Set(["standard_deviation_1y", "standard_deviation_3y"]), label: "table.volatility" },
    { keys: new Set(["drawdown_1y", "drawdown_3y"]), label: "table.drawdown" },
    { keys: new Set(["sharpe_ratio_1y", "sharpe_ratio_3y"]), label: "table.sharpe" },
    { keys: new Set(["alpha_1y", "alpha_3y", "beta_1y"]), label: "table.alphaBeta" },
  ],
  otros: [],
};

// ── Min-width per tab ────────────────────────────────────────────────────────

const TAB_MIN_WIDTH: Record<TableViewTab, string> = {
  general: "min-w-[960px]",
  rentabilidades: "min-w-[1100px]",
  comisiones: "min-w-[900px]",
  mercado: "min-w-[950px]",
  operativa: "min-w-[1000px]",
  ratios: "min-w-[1150px]",
  otros: "min-w-[1050px]",
};

// ── Render helpers ───────────────────────────────────────────────────────────

function returnColorClass(value: number | null | undefined): string {
  if (value == null) return "text-text-muted";
  return value >= 0 ? "text-positive" : "text-negative";
}

function renderReturn(value: number | null | undefined): React.ReactNode {
  return (
    <span className={cn("text-sm font-medium tabular-nums", returnColorClass(value))}>
      {formatReturnES(value)}
    </span>
  );
}

function renderPercent(value: number | null | undefined): React.ReactNode {
  return (
    <span className={cn("text-sm tabular-nums", returnColorClass(value))}>
      {formatReturnES(value)}
    </span>
  );
}

function renderRatio(value: number | null | undefined): React.ReactNode {
  if (value == null) return <span className="text-sm text-text-muted">-</span>;
  return (
    <span className={cn("text-sm tabular-nums", value >= 0 ? "text-positive" : "text-negative")}>
      {value.toFixed(2)}
    </span>
  );
}

function renderText(value: string | null | undefined): React.ReactNode {
  return <span className="text-sm text-text-secondary">{value || "-"}</span>;
}

function renderIndicator(value: string | null | undefined): React.ReactNode {
  if (!value) return <span className="text-sm text-text-muted">-</span>;
  const isYes = value === "S" || value === "Si" || value === "Sí";
  return <span className={cn("text-sm font-medium", isYes ? "text-positive" : "text-text-muted")}>{value}</span>;
}

// ── Sub-components ──────────────────────────────────────────────────────────

function TableCopyIsin({ isin }: { isin: string | null }) {
  const [copied, setCopied] = useState(false);
  if (!isin) return null;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(isin);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary transition-colors"
    >
      <span className="font-mono">{isin}</span>
      {copied ? (
        <Check className="h-3 w-3 text-positive" />
      ) : (
        <Copy className="h-3 w-3 opacity-0 group-hover/row:opacity-60" />
      )}
    </button>
  );
}


function CompareMenuItem({
  instrument,
  t,
}: {
  instrument: Instrument;
  t: (key: TranslationKey) => string;
}) {
  const comparisonIds = useSearchStore((s) => s.comparisonIds);
  const addToComparison = useSearchStore((s) => s.addToComparison);
  const removeFromComparison = useSearchStore((s) => s.removeFromComparison);
  const isInComparison = comparisonIds.includes(String(instrument.id));
  const isFull = comparisonIds.length >= 3;

  return (
    <button
      className={cn(
        "flex items-center gap-2 w-full px-3 py-2 text-sm rounded",
        isInComparison
          ? "text-primary font-medium hover:bg-gray-50"
          : isFull
            ? "text-text-muted cursor-not-allowed"
            : "text-text-primary hover:bg-gray-50"
      )}
      disabled={!isInComparison && isFull}
      onClick={(e) => {
        e.stopPropagation();
        if (isInComparison) {
          removeFromComparison(String(instrument.id));
        } else {
          addToComparison(String(instrument.id));
        }
      }}
    >
      <GitCompare className="h-4 w-4" />
      {isInComparison ? t("compare.removeFund") : t("table.compare")}
    </button>
  );
}

function RowActionsMenu({
  instrument,
  router,
  t,
}: {
  instrument: Instrument;
  router: AppRouterInstance;
  t: (key: TranslationKey) => string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          onClick={(e) => e.stopPropagation()}
          className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-gray-100 transition-colors"
          aria-label={t("table.moreOptions")}
        >
          <MoreVertical className="h-4 w-4 text-text-muted" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-44 p-1" onClick={(e) => e.stopPropagation()}>
        <button
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-text-primary hover:bg-gray-50 rounded"
          onClick={(e) => { e.stopPropagation(); router.push(`/product/${instrument.id}`); }}
        >
          <Eye className="h-4 w-4" />
          {t("table.viewDetail")}
        </button>
        <button
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-text-primary hover:bg-gray-50 rounded"
          onClick={(e) => { e.stopPropagation(); router.push(`/product/${instrument.id}/purchase`); }}
        >
          <ShoppingCart className="h-4 w-4" />
          {t("action.buy")}
        </button>
        <CompareMenuItem instrument={instrument} t={t} />
      </PopoverContent>
    </Popover>
  );
}

// ── Reusable column factories ────────────────────────────────────────────────

function nameColumn(t: (key: TranslationKey) => string): Column {
  return {
    key: "name",
    label: t("table.name"),
    sortable: true,
    width: "w-[300px]",
    render: (value, instrument) => (
      <div className="flex items-center gap-2.5">
        <InstrumentLogo
          ticker={instrument.ticker}
          managementCompany={instrument.management_company_name}
          isin={instrument.isin}
          name={instrument.name}
          size="sm"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {instrument.focus_list && (
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Star className="h-3.5 w-3.5 shrink-0 fill-yellow-400 text-yellow-400" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{instrument.focus_list}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="font-medium text-[#1a3bdf] hover:underline truncate">{value}</span>
                </TooltipTrigger>
                <TooltipContent side="bottom" align="start" className="max-w-xs">
                  <p>{value}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="text-xs text-text-muted truncate flex items-center gap-1">
            <TableCopyIsin isin={instrument.isin} />
            {instrument.management_company_name && <span>· {instrument.management_company_name}</span>}
          </div>
        </div>
      </div>
    ),
  };
}

function actionsColumn(t: (key: TranslationKey) => string, router: AppRouterInstance): Column {
  return {
    key: "actions",
    label: "",
    sortable: false,
    width: "w-[40px]",
    headerClassName: "pl-1 pr-4",
    cellClassName: "pl-1 pr-4",
    render: (_value, instrument) => (
      <div className="flex justify-end">
        <RowActionsMenu instrument={instrument} router={router} t={t} />
      </div>
    ),
  };
}

function buyColumn(t: (key: TranslationKey) => string, router: AppRouterInstance): Column {
  return {
    key: "buy",
    label: "",
    sortable: false,
    width: "w-[48px]",
    headerClassName: "pl-1.5 pr-1",
    cellClassName: "pl-1.5 pr-1",
    render: (_value, instrument) => (
      <div className="flex justify-end">
        <Button
          size="icon-sm"
          className="shrink-0 bg-primary text-white hover:bg-primary/90"
          aria-label={t("action.buy")}
          title={t("action.buy")}
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/product/${instrument.id}/purchase`);
          }}
        >
          <ShoppingCart className="h-3.5 w-3.5" />
        </Button>
      </div>
    ),
  };
}

// ── Column definitions per tab ───────────────────────────────────────────────

function getColumns(t: (key: TranslationKey) => string, router: AppRouterInstance, viewTab: TableViewTab): Column[] {
  const name = nameColumn(t);
  const actions = actionsColumn(t, router);
  const buy = buyColumn(t, router);
  const trailingActions = [buy, actions];

  switch (viewTab) {
    case "general":
      return [
        name,
        { key: "product_type", label: t("table.type"), sortable: true, width: "w-[90px]", render: (v) => <span className="text-sm text-text-secondary">{getProductTypeLabel(v || "", t)}</span> },
        { key: "currency", label: t("table.currency"), sortable: true, width: "w-[72px]", render: (v) => renderText(v) },
        { key: "asset_type", label: t("table.category"), sortable: true, width: "w-[110px]", render: (v) => <span className="text-sm text-text-secondary">{getAssetTypeLabel(v || "", t)}</span> },
        { key: "ytd_rate_of_return", label: new Date().getFullYear().toString(), sortable: true, width: "w-[70px]", render: (v) => renderReturn(v) },
        { key: "rate_1y", label: "1A", sortable: true, width: "w-[60px]", render: (v) => renderReturn(v) },
        { key: "rate_3ya", label: "3A", sortable: true, width: "w-[60px]", render: (v) => renderReturn(v) },
        { key: "rate_5ya", label: "5A", sortable: true, width: "w-[60px]", render: (v) => renderReturn(v) },
        { key: "total_expense_ratio", label: t("table.ter"), sortable: true, width: "w-[65px]", render: (v) => <span className="text-sm text-text-secondary tabular-nums">{formatTERES(v)}</span> },
        ...trailingActions,
      ];

    case "rentabilidades":
      return [
        name,
        // Annualized
        { key: "ytd_rate_of_return", label: new Date().getFullYear().toString(), sortable: true, width: "w-[70px]", render: (v) => renderReturn(v) },
        { key: "rate_1y", label: "1A", sortable: true, width: "w-[60px]", render: (v) => renderReturn(v) },
        { key: "rate_3ya", label: "3A", sortable: true, width: "w-[60px]", render: (v) => renderReturn(v) },
        { key: "rate_5ya", label: "5A", sortable: true, width: "w-[60px]", render: (v) => renderReturn(v) },
        // Yearly
        { key: "performance_2025", label: "2025", sortable: true, width: "w-[70px]", render: (v) => renderReturn(v) },
        { key: "performance_2024", label: "2024", sortable: true, width: "w-[70px]", render: (v) => renderReturn(v) },
        { key: "performance_2023", label: "2023", sortable: true, width: "w-[70px]", render: (v) => renderReturn(v) },
        { key: "performance_2022", label: "2022", sortable: true, width: "w-[70px]", render: (v) => renderReturn(v) },
        ...trailingActions,
      ];

    case "comisiones":
      return [
        name,
        { key: "total_expense_ratio", label: t("table.ter"), sortable: true, width: "w-[100px]", render: (v) => <span className="text-sm text-text-secondary tabular-nums">{formatTERES(v)}</span> },
        { key: "management_fee", label: t("table.managementFee"), sortable: true, width: "w-[120px]", render: (v) => <span className="text-sm text-text-secondary tabular-nums">{formatTERES(v)}</span> },
        { key: "performance_fee", label: t("table.performanceFee"), sortable: true, width: "w-[120px]", render: (v) => <span className="text-sm text-text-secondary tabular-nums">{formatTERES(v)}</span> },
        ...trailingActions,
      ];

    case "mercado":
      return [
        name,
        { key: "product_type", label: t("table.type"), sortable: true, width: "w-[90px]", render: (v) => <span className="text-sm text-text-secondary">{getProductTypeLabel(v || "", t)}</span> },
        { key: "currency", label: t("table.currency"), sortable: true, width: "w-[50px]", render: (v) => renderText(v) },
        { key: "market", label: t("table.market"), sortable: true, width: "w-[100px]", render: (v) => renderText(v) },
        { key: "market_code", label: t("table.marketCode"), sortable: true, width: "w-[100px]", render: (v) => renderText(v) },
        { key: "geography", label: t("table.geography"), sortable: true, width: "w-[110px]", render: (v) => renderText(v) },
        { key: "sector_or_theme", label: t("table.sector"), sortable: true, width: "w-[120px]", render: (v) => renderText(v) },
        ...trailingActions,
      ];

    case "operativa":
      return [
        name,
        { key: "transferable", label: t("table.transferable"), sortable: true, width: "w-[90px]", render: (v) => renderIndicator(v) },
        { key: "ucit_iic_indicator", label: t("table.ucits"), sortable: true, width: "w-[70px]", render: (v) => renderIndicator(v) },
        { key: "complexity_indicator", label: t("table.complex"), sortable: true, width: "w-[80px]", render: (v) => renderIndicator(v) },
        { key: "fund_of_funds_indicator", label: t("table.fundOfFunds"), sortable: true, width: "w-[95px]", render: (v) => renderIndicator(v) },
        { key: "nav_hedge_indicator", label: t("table.navHedge"), sortable: true, width: "w-[95px]", render: (v) => renderIndicator(v) },
        { key: "fund_closing_status", label: t("table.closingStatus"), sortable: true, width: "w-[80px]", render: (v) => renderText(v) },
        { key: "distribution_type", label: t("table.distributionType"), sortable: true, width: "w-[100px]", render: (v) => renderText(v) },
        ...trailingActions,
      ];

    case "ratios":
      return [
        name,
        // Volatility
        { key: "standard_deviation_1y", label: "1A", sortable: true, width: "w-[60px]", render: (v) => renderPercent(v) },
        { key: "standard_deviation_3y", label: "3A", sortable: true, width: "w-[60px]", render: (v) => renderPercent(v) },
        // Drawdown
        { key: "drawdown_1y", label: "1A", sortable: true, width: "w-[60px]", render: (v) => renderPercent(v) },
        { key: "drawdown_3y", label: "3A", sortable: true, width: "w-[60px]", render: (v) => renderPercent(v) },
        // Sharpe
        { key: "sharpe_ratio_1y", label: "1A", sortable: true, width: "w-[60px]", render: (v) => renderRatio(v) },
        { key: "sharpe_ratio_3y", label: "3A", sortable: true, width: "w-[60px]", render: (v) => renderRatio(v) },
        // Alpha / Beta
        { key: "alpha_1y", label: "α 1A", sortable: true, width: "w-[65px]", render: (v) => renderRatio(v) },
        { key: "alpha_3y", label: "α 3A", sortable: true, width: "w-[65px]", render: (v) => renderRatio(v) },
        { key: "beta_1y", label: "β 1A", sortable: true, width: "w-[65px]", render: (v) => renderRatio(v) },
        ...trailingActions,
      ];

    case "otros":
      return [
        name,
        { key: "management_type", label: t("table.managementType"), sortable: true, width: "w-[100px]", render: (v) => renderText(v) },
        { key: "market_capitalisation", label: t("table.marketCap"), sortable: true, width: "w-[110px]", render: (v) => renderText(v) },
        { key: "risk", label: t("table.riskLevel"), sortable: true, width: "w-[60px]", render: (v) => <span className="text-sm text-text-secondary tabular-nums">{v != null ? `${v}/7` : "-"}</span> },
        { key: "sustainability_article", label: t("table.sfdrArticle"), sortable: true, width: "w-[80px]", render: (v) => renderText(v) },
        { key: "distributes_dividends", label: t("table.dividends"), sortable: true, width: "w-[90px]", render: (v) => renderIndicator(v) },
        { key: "fixed_income_term", label: t("table.fiTerm"), sortable: true, width: "w-[90px]", render: (v) => renderText(v) },
        { key: "fixed_income_type", label: t("table.fiType"), sortable: true, width: "w-[90px]", render: (v) => renderText(v) },
        { key: "fixed_income_credit_quality", label: t("table.fiCreditQuality"), sortable: true, width: "w-[90px]", render: (v) => renderText(v) },
        ...trailingActions,
      ];
  }
}

// ── Grouped header row builder ───────────────────────────────────────────────

function buildGroupedHeaderRow(
  columns: Column[],
  groups: GroupedHeader[],
  t: (key: TranslationKey) => string
): React.ReactNode[] {
  const cells: React.ReactNode[] = [];
  let i = 0;

  while (i < columns.length) {
    const col = columns[i];
    // Check if this column belongs to any group
    const group = groups.find((g) => g.keys.has(col.key));

    if (group) {
      // Count consecutive columns in this group
      let span = 0;
      while (i + span < columns.length && group.keys.has(columns[i + span].key)) span++;
      cells.push(
        <th
          key={`group-${col.key}`}
          colSpan={span}
          className="px-3 pt-2.5 pb-0 text-center text-xs font-medium text-text-muted border-b-0"
        >
          {t(group.label)}
        </th>
      );
      i += span;
    } else {
      cells.push(
        <th key={col.key} className={cn("px-3 pt-2.5 pb-0", col.width)} />
      );
      i++;
    }
  }
  return cells;
}

// ── Main DataTable component ─────────────────────────────────────────────────

interface DataTableProps {
  className?: string;
  viewTab?: TableViewTab;
}

export function DataTable({ className, viewTab = "general" }: DataTableProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { querySpec, toggleSort, setPage } = useSearchStore();
  const isAILoading = useSearchStore((state) => state.isLoading);
  const { data, isPending, isError, error } = useSearchQuery();
  const { addFund } = useRecentlyViewed();
  const isMobile = useIsMobile();
  const [sortDrawerOpen, setSortDrawerOpen] = useState(false);

  const columns = useMemo(() => getColumns(t, router, viewTab), [t, router, viewTab]);
  const groups = GROUPED_HEADERS[viewTab];
  const hasGroups = groups.length > 0;

  // Skip focus_list to determine the visually active sort column
  const currentSort = querySpec.sort.find(s => s.column !== "focus_list") ?? null;
  const quickSearchTerm = useSearchStore((state) => state.quickSearchTerm);
  const isRelevanceMode = quickSearchTerm.trim().length >= 2 && !currentSort;

  const handleRowClick = (instrument: Instrument) => {
    addFund(String(instrument.id));
    router.push(`/product/${instrument.id}`);
  };

  const getSortIcon = (columnKey: string) => {
    if (!isRelevanceMode && currentSort?.column === columnKey) {
      const Icon = currentSort.direction === "ASC" ? ArrowUp : ArrowDown;
      return <Icon className="h-4 w-4 shrink-0 text-primary" />;
    }
    return <ArrowUpDown className="h-4 w-4 shrink-0 text-text-muted" />;
  };

  if (isPending || isAILoading) {
    if (isMobile) {
      return (
        <div className={cn("w-full", className)}>
          {/* Mobile loading header */}
          <div className="flex items-center justify-between mb-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
          <FundListCardSkeletonList count={6} />
        </div>
      );
    }

    return (
      <div className={cn("w-full", className)}>
        <div className="flex justify-between items-center mb-4">
          <Skeleton className="h-5 w-40" />
        </div>
        <div className="rounded-xl border border-border-light overflow-hidden">
          <table className="w-full table-fixed">
            <thead className="bg-background-sidebar">
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className={cn("py-2", col.headerClassName ?? "px-3", col.width)}>
                    <Skeleton className="h-4 w-full" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {Array.from({ length: 10 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((col) => (
                    <td key={col.key} className={cn("py-3", col.cellClassName ?? "px-3", col.width)}>
                      <Skeleton className="h-6 w-full" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={cn("w-full", className)}>
        <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-red-800 mb-2">
            {t("table.errorLoading")}
          </h3>
          <p className="text-sm text-red-600">
            {error instanceof Error ? error.message : "Error desconocido"}
          </p>
          <p className="text-xs text-red-500 mt-2">
            Verifica que el backend esté corriendo en http://localhost:8001
          </p>
        </div>
      </div>
    );
  }

  const instruments = data?.data || [];
  const pagination = data?.pagination || {
    page: 1,
    pageSize: 25,
    totalCount: 0,
    totalPages: 0,
  };

  const sortLabel = isRelevanceMode
    ? t("table.relevance")
    : t(SORT_LABEL_KEYS[currentSort?.column ?? ""] ?? "table.name");

  return (
    <div className={cn("w-full", className)}>
      {isMobile ? (
        <>
          {/* Mobile Header: Count + Sort Button */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-text-secondary">
              <span className="font-medium text-text-primary">
                {pagination.totalCount.toLocaleString()}
              </span>{" "}
              {t("table.results")}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-2"
              onClick={() => setSortDrawerOpen(true)}
            >
              <ArrowDownUp className="h-4 w-4" />
              <span>{sortLabel}</span>
              {!isRelevanceMode && currentSort && (
                <span className="text-primary">
                  {currentSort.direction === "ASC" ? "↑" : "↓"}
                </span>
              )}
            </Button>
          </div>

          {/* Mobile: Empty State */}
          {instruments.length === 0 ? (
            <div className="bg-background-content rounded-xl border border-border-light p-8 text-center">
              <p className="text-text-muted mb-2">
                {t("table.noResults")}
              </p>
              <p className="text-sm text-text-secondary">
                Prueba con otros filtros o usa{" "}
                <span className="font-medium text-primary">{t("search.withAI")}</span>
              </p>
            </div>
          ) : (
            /* Mobile: Card List */
            <div className="space-y-3">
              {instruments.map((instrument, index) => (
                <FundListCard
                  key={instrument.id}
                  instrument={instrument}
                  onClick={() => handleRowClick(instrument)}
                  onBuyClick={(id) => router.push(`/product/${id}/purchase`)}
                  animationDelay={Math.min(index * 30, 300)}
                />
              ))}
            </div>
          )}

          {/* Mobile Sort Drawer */}
          <MobileSortDrawer
            currentSort={currentSort}
            onSortChange={toggleSort}
            open={sortDrawerOpen}
            onOpenChange={setSortDrawerOpen}
            isRelevanceMode={isRelevanceMode}
          />
        </>
      ) : (
        <>
          {/* Desktop: Table */}
          <div className="rounded-xl border border-border-light overflow-hidden">
            <div className="overflow-x-auto">
              <table className={cn("w-full table-fixed", TAB_MIN_WIDTH[viewTab])}>
                {/* Table Header */}
                <thead className="bg-background-sidebar">
                  {/* Grouped header row (only if tab has groups) */}
                  {hasGroups && (
                    <tr>
                      {buildGroupedHeaderRow(columns, groups, t)}
                    </tr>
                  )}
                  {/* Column headers */}
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column.key}
                        className={cn(
                          "py-2 text-left text-xs font-semibold text-text-secondary tracking-wider",
                          column.headerClassName ?? "px-3",
                          column.width,
                          column.sortable &&
                            "cursor-pointer select-none hover:text-text-primary transition-colors"
                        )}
                        onClick={() => column.sortable && toggleSort(column.key)}
                      >
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="truncate">{column.label}</span>
                          {column.sortable && getSortIcon(column.key)}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* Table Body */}
                <tbody className="divide-y divide-border-light bg-background-content">
                  {instruments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length}
                        className="px-4 py-12 text-center"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <p className="text-text-muted">
                            {t("table.noResultsFilters")}
                          </p>
                          <p className="text-sm text-text-secondary">
                            Pulsa{" "}
                            <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono">
                              Enter
                            </kbd>{" "}
                            o usa el botón{" "}
                            <span className="font-medium text-primary">
                              {t("search.withAI")}
                            </span>{" "}
                            para una búsqueda inteligente
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    instruments.map((instrument, index) => (
                      <tr
                        key={instrument.id}
                        className={cn(
                          "transition-all duration-200",
                          "hover:bg-primary/[0.03]",
                          "cursor-pointer group/row",
                          "opacity-0 animate-drop-in"
                        )}
                        style={{
                          animationDelay: `${Math.min(index * 20, 400)}ms`,
                          animationFillMode: "forwards"
                        }}
                        onClick={() => handleRowClick(instrument)}
                      >
                        {columns.map((column) => (
                          <td
                            key={column.key}
                            className={cn("py-3", column.cellClassName ?? "px-3", column.width)}
                          >
                            {column.render
                              ? column.render(
                                  instrument[column.key as keyof Instrument],
                                  instrument
                                )
                              : instrument[column.key as keyof Instrument] ?? "-"}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Desktop: Results Count */}
          {instruments.length > 0 && (
            <p className="text-sm text-text-secondary text-right mt-2">
              {t("table.showing")}{" "}
              <span className="font-medium text-text-primary">
                {(pagination.page - 1) * pagination.pageSize + 1}-
                {Math.min(pagination.page * pagination.pageSize, pagination.totalCount)}
              </span>{" "}
              de{" "}
              <span className="font-medium text-text-primary">
                {pagination.totalCount.toLocaleString()}
              </span>{" "}
              {t("table.results")}
            </p>
          )}
        </>
      )}

      {/* Pagination (shared) */}
      <Pagination
        currentPage={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();

  const pages = useMemo(() => {
    const items: (number | "...")[] = [];

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        items.push(i);
      }
    } else {
      items.push(1);

      if (currentPage > 3) {
        items.push("...");
      }

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        items.push(i);
      }

      if (currentPage < totalPages - 2) {
        items.push("...");
      }

      items.push(totalPages);
    }

    return items;
  }, [currentPage, totalPages]);

  if (totalPages <= 1) return null;

  // Mobile: Simplified pagination with large touch targets
  if (isMobile) {
    return (
      <div className="sticky bottom-0 bg-background-content border-t border-border-light p-4 -mx-4 mt-4">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={cn(
              "flex-1 h-11 px-4 rounded-xl text-sm font-medium",
              "bg-background-sidebar text-text-primary",
              "hover:bg-primary-light hover:text-primary",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              "transition-all duration-150"
            )}
          >
            {t("table.previous")}
          </button>

          <span className="text-sm text-text-secondary whitespace-nowrap">
            {currentPage} / {totalPages}
          </span>

          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={cn(
              "flex-1 h-11 px-4 rounded-xl text-sm font-medium",
              "bg-primary text-white",
              "hover:bg-primary-hover",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              "transition-all duration-150"
            )}
          >
            {t("table.next")}
          </button>
        </div>
      </div>
    );
  }

  // Desktop: Standard pagination with page numbers
  return (
    <div className="flex items-center justify-center gap-1 mt-6">
      {/* Previous */}
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className={cn(
          "p-2 rounded-lg text-text-secondary",
          "hover:bg-background-sidebar hover:text-text-primary",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          "transition-all duration-150"
        )}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      {/* Page Numbers */}
      {pages.map((page, index) =>
        page === "..." ? (
          <span key={`dots-${index}`} className="px-2 text-text-muted">
            ...
          </span>
        ) : (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={cn(
              "min-w-[36px] h-9 px-3 rounded-lg text-sm font-medium",
              "transition-all duration-150",
              page === currentPage
                ? "bg-primary text-white shadow-soft"
                : "text-text-secondary hover:bg-background-sidebar hover:text-text-primary"
            )}
          >
            {page}
          </button>
        )
      )}

      {/* Next */}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className={cn(
          "p-2 rounded-lg text-text-secondary",
          "hover:bg-background-sidebar hover:text-text-primary",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          "transition-all duration-150"
        )}
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
