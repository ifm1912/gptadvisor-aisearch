"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpDown, ArrowUp, ArrowDown, AlertCircle, ShoppingCart, ArrowDownUp } from "lucide-react";
import { cn, formatPercent, formatTER, formatProductType, formatAssetType } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useSearchQuery, useRecentlyViewed, useIsMobile } from "@/lib/hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { FundListCard } from "./FundListCard";
import { FundListCardSkeletonList } from "./FundListCardSkeleton";
import { MobileSortDrawer } from "./MobileSortDrawer";
import type { Instrument } from "@/types/api";

interface Column {
  key: keyof Instrument | "actions";
  label: string;
  sortable?: boolean;
  width: string;
  render?: (value: any, instrument: Instrument) => React.ReactNode;
}

function getColumns(onBuyClick: (instrument: Instrument) => void): Column[] {
  return [
    {
      key: "name",
      label: "Nombre",
      sortable: true,
      width: "w-[280px]",
      render: (value, instrument) => (
        <div>
          <div className="font-medium text-text-primary">{value}</div>
          <div className="text-xs text-text-muted">
            {instrument.isin} {instrument.management_company_name && `· ${instrument.management_company_name}`}
          </div>
        </div>
      ),
    },
    {
      key: "product_type",
      label: "Tipo de Producto",
      sortable: true,
      width: "w-[130px]",
      render: (value) => (
        <span className="text-sm text-text-secondary">{formatProductType(value)}</span>
      ),
    },
    {
      key: "asset_type",
      label: "Categoría",
      sortable: true,
      width: "w-[130px]",
      render: (value) => (
        <span className="text-sm text-text-secondary">{formatAssetType(value)}</span>
      ),
    },
    {
      key: "market",
      label: "Mercado",
      sortable: true,
      width: "w-[100px]",
      render: (value) => (
        <span className="text-sm text-text-secondary">{value || "-"}</span>
      ),
    },
    {
      key: "total_expense_ratio",
      label: "TER",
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
      label: "YTD",
      sortable: true,
      width: "w-[90px]",
      render: (value) => (
        <span
          className={cn(
            "text-sm font-medium tabular-nums",
            value != null
              ? value >= 0
                ? "text-positive"
                : "text-negative"
              : "text-text-muted"
          )}
        >
          {value != null ? formatPercent(value) : "-"}
        </span>
      ),
    },
    {
      key: "rate_1y",
      label: "1 Año",
      sortable: true,
      width: "w-[90px]",
      render: (value) => (
        <span
          className={cn(
            "text-sm font-medium tabular-nums",
            value != null
              ? value >= 0
                ? "text-positive"
                : "text-negative"
              : "text-text-muted"
          )}
        >
          {value != null ? formatPercent(value) : "-"}
        </span>
      ),
    },
    {
      key: "rate_3ya",
      label: "3 Años",
      sortable: true,
      width: "w-[90px]",
      render: (value) => (
        <span
          className={cn(
            "text-sm font-medium tabular-nums",
            value != null
              ? value >= 0
                ? "text-positive"
                : "text-negative"
              : "text-text-muted"
          )}
        >
          {value != null ? formatPercent(value) : "-"}
        </span>
      ),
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
          Comprar
        </Button>
      ),
    },
  ];
}

interface DataTableProps {
  className?: string;
}

export function DataTable({ className }: DataTableProps) {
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

  const columns = useMemo(() => getColumns(handleBuyClick), [handleBuyClick]);

  const currentSort = querySpec.sort[0] || null;
  const quickSearchTerm = useSearchStore((state) => state.quickSearchTerm);
  // Relevance mode: active search with no explicit sort (backend sorts by relevance)
  const isRelevanceMode = quickSearchTerm.trim().length >= 2 && !currentSort;

  // Handler for row clicks - tracks recently viewed and navigates to product page
  const handleRowClick = (instrument: Instrument) => {
    addFund(String(instrument.id));
    router.push(`/product/${instrument.id}`);
  };

  const getSortIcon = (columnKey: string) => {
    // In relevance mode, no column is highlighted
    if (isRelevanceMode) {
      return <ArrowUpDown className="h-4 w-4 text-text-muted" />;
    }

    const sortCriteria = querySpec.sort[0];
    if (!sortCriteria || sortCriteria.column !== columnKey) {
      return <ArrowUpDown className="h-4 w-4 text-text-muted" />;
    }
    return sortCriteria.direction === "ASC" ? (
      <ArrowUp className="h-4 w-4 text-primary" />
    ) : (
      <ArrowDown className="h-4 w-4 text-primary" />
    );
  };

  // Loading state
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

  // Error state
  if (isError) {
    return (
      <div className={cn("w-full", className)}>
        <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-red-800 mb-2">
            Error al cargar los datos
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

  // Get current sort label for mobile header
  const getSortLabel = () => {
    // Show "Relevancia" when there's an active search without explicit sort
    if (isRelevanceMode) return "Relevancia";

    if (!currentSort) return "Nombre";
    const sortLabels: Record<string, string> = {
      name: "Nombre",
      product_type: "Tipo",
      asset_type: "Categoría",
      market: "Mercado",
      total_expense_ratio: "TER",
      ytd_rate_of_return: "YTD",
      rate_1y: "1 Año",
      rate_3ya: "3 Años",
    };
    return sortLabels[currentSort.column] || "Nombre";
  };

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
              resultados
            </p>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-2"
              onClick={() => setSortDrawerOpen(true)}
            >
              <ArrowDownUp className="h-4 w-4" />
              <span>{getSortLabel()}</span>
              {!isRelevanceMode && currentSort && (
                <span className="text-primary">
                  {currentSort.direction === "ASC" ? "↑" : "↓"}
                </span>
              )}
            </Button>
          </div>

          {/* Mobile: Empty State */}
          {instruments.length === 0 ? (
            <div className="bg-white rounded-xl border border-border-light p-8 text-center">
              <p className="text-text-muted mb-2">
                No se encontraron resultados
              </p>
              <p className="text-sm text-text-secondary">
                Prueba con otros filtros o usa{" "}
                <span className="font-medium text-primary">Buscar con IA</span>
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
              <table className="w-full table-fixed min-w-[1090px]">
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
                <tbody className="divide-y divide-border-light bg-white">
                  {instruments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length}
                        className="px-4 py-12 text-center"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <p className="text-text-muted">
                            No se encontraron resultados con los filtros actuales
                          </p>
                          <p className="text-sm text-text-secondary">
                            Pulsa{" "}
                            <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono">
                              Enter
                            </kbd>{" "}
                            o usa el botón{" "}
                            <span className="font-medium text-primary">
                              Buscar con IA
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
              Mostrando{" "}
              <span className="font-medium text-text-primary">
                {(pagination.page - 1) * pagination.pageSize + 1}-
                {Math.min(pagination.page * pagination.pageSize, pagination.totalCount)}
              </span>{" "}
              de{" "}
              <span className="font-medium text-text-primary">
                {pagination.totalCount.toLocaleString()}
              </span>{" "}
              resultados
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

// Pagination Component
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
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
      <div className="sticky bottom-0 bg-white border-t border-border-light p-4 -mx-4 mt-4">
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
            Anterior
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
            Siguiente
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
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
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
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>
    </div>
  );
}
