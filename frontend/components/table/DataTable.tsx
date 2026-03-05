"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpDown, ArrowUp, ArrowDown, AlertCircle, ShoppingCart, ArrowDownUp, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { cn, formatPercent, formatTER, getProductTypeLabel, getAssetTypeLabel } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useSearchQuery, useRecentlyViewed, useIsMobile } from "@/lib/hooks";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { InstrumentLogo } from "@/components/ui/instrument-logo";
import { FundListCard } from "./FundListCard";
import { FundListCardSkeletonList } from "./FundListCardSkeleton";
import { MobileSortDrawer } from "./MobileSortDrawer";
import type { Instrument } from "@/types/api";

const SORT_LABEL_KEYS: Record<string, TranslationKey> = {
  name: "table.name",
  product_type: "table.type",
  asset_type: "table.category",
  total_expense_ratio: "table.ter",
  ytd_rate_of_return: "table.ytd",
  rate_1y: "table.1y",
  rate_3ya: "table.3y",
};

interface Column {
  key: keyof Instrument | "actions";
  label: string;
  sortable?: boolean;
  width: string;
  render?: (value: any, instrument: Instrument) => React.ReactNode;
}

function returnColorClass(value: number | null | undefined): string {
  if (value == null) return "text-text-muted";
  return value >= 0 ? "text-positive" : "text-negative";
}

function renderReturn(value: number | null | undefined): React.ReactNode {
  return (
    <span className={cn("text-sm font-medium tabular-nums", returnColorClass(value))}>
      {value != null ? formatPercent(value) : "-"}
    </span>
  );
}

function getColumns(onBuyClick: (instrument: Instrument) => void, t: (key: TranslationKey) => string): Column[] {
  return [
    {
      key: "name",
      label: t("table.name"),
      sortable: true,
      width: "w-[360px]",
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
                    <span className="font-medium text-text-primary truncate">{value}</span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" align="start" className="max-w-xs">
                    <p>{value}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="text-xs text-text-muted truncate">
              {instrument.isin} {instrument.management_company_name && `· ${instrument.management_company_name}`}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "product_type",
      label: t("table.productType"),
      sortable: true,
      width: "w-[130px]",
      render: (value) => (
        <span className="text-sm text-text-secondary">{getProductTypeLabel(value || "", t)}</span>
      ),
    },
    {
      key: "asset_type",
      label: t("table.category"),
      sortable: true,
      width: "w-[130px]",
      render: (value) => (
        <span className="text-sm text-text-secondary">{getAssetTypeLabel(value || "", t)}</span>
      ),
    },
    {
      key: "total_expense_ratio",
      label: t("table.ter"),
      sortable: true,
      width: "w-[80px]",
      render: (value) => (
        <span className="text-sm text-text-secondary tabular-nums">
          {value != null ? formatTER(value) : "-"}
        </span>
      ),
    },
    {
      key: "ytd_rate_of_return",
      label: t("table.ytd"),
      sortable: true,
      width: "w-[90px]",
      render: (value) => renderReturn(value),
    },
    {
      key: "rate_1y",
      label: t("table.1y"),
      sortable: true,
      width: "w-[90px]",
      render: (value) => renderReturn(value),
    },
    {
      key: "rate_3ya",
      label: t("table.3y"),
      sortable: true,
      width: "w-[90px]",
      render: (value) => renderReturn(value),
    },
    {
      key: "actions",
      label: "",
      sortable: false,
      width: "w-[110px]",
      render: (_value, instrument) => (
        <Button
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onBuyClick(instrument);
          }}
        >
          <ShoppingCart className="h-3.5 w-3.5 mr-1.5" />
          {t("action.buy")}
        </Button>
      ),
    },
  ];
}

interface DataTableProps {
  className?: string;
}

export function DataTable({ className }: DataTableProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { querySpec, toggleSort, setPage } = useSearchStore();
  const isAILoading = useSearchStore((state) => state.isLoading);
  const { data, isPending, isError, error } = useSearchQuery();
  const { addFund } = useRecentlyViewed();
  const isMobile = useIsMobile();
  const [sortDrawerOpen, setSortDrawerOpen] = useState(false);

  const handleBuyClick = useCallback((instrument: Instrument) => {
    router.push(`/product/${instrument.id}/purchase`);
  }, [router]);

  const columns = useMemo(() => getColumns(handleBuyClick, t), [handleBuyClick, t]);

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
      return <Icon className="h-4 w-4 text-primary" />;
    }
    return <ArrowUpDown className="h-4 w-4 text-text-muted" />;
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
                  <th key={col.key} className={cn("px-4 py-3", col.width)}>
                    <Skeleton className="h-4 w-full" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {Array.from({ length: 10 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((col) => (
                    <td key={col.key} className={cn("px-4 py-4", col.width)}>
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
              <table className="w-full table-fixed min-w-[1170px]">
                {/* Table Header */}
                <thead className="bg-background-sidebar">
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column.key}
                        className={cn(
                          "px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider",
                          column.width,
                          column.sortable &&
                            "cursor-pointer select-none hover:text-text-primary transition-colors"
                        )}
                        onClick={() => column.sortable && toggleSort(column.key)}
                      >
                        <div className="flex items-center gap-2">
                          <span>{column.label}</span>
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
                          "cursor-pointer",
                          "opacity-0 animate-row-in"
                        )}
                        style={{
                          animationDelay: `${Math.min(index * 25, 500)}ms`,
                          animationFillMode: "forwards"
                        }}
                        onClick={() => handleRowClick(instrument)}
                      >
                        {columns.map((column) => (
                          <td
                            key={column.key}
                            className={cn("px-4 py-4", column.width)}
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
