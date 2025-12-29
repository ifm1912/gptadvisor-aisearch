"use client";

import React, { useMemo } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown, Star } from "lucide-react";
import { cn, formatCurrency, formatPercent, formatTER } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { mockFunds } from "@/data/mockFunds";
import { Skeleton } from "@/components/ui/skeleton";
import type { Fund } from "@/types";

interface Column {
  key: keyof Fund | "actions";
  label: string;
  sortable?: boolean;
  width: string;
  render?: (value: any, fund: Fund) => React.ReactNode;
}

const columns: Column[] = [
  {
    key: "name",
    label: "Nombre",
    sortable: true,
    width: "w-[280px]",
    render: (value, fund) => (
      <div>
        <div className="font-medium text-text-primary">{value}</div>
        <div className="text-xs text-text-muted">
          {fund.ticker} · {fund.manager}
        </div>
      </div>
    ),
  },
  {
    key: "category",
    label: "Categoría",
    sortable: true,
    width: "w-[200px]",
    render: (value) => (
      <span className="text-sm text-text-secondary">{value}</span>
    ),
  },
  {
    key: "aum",
    label: "AUM",
    sortable: true,
    width: "w-[100px]",
    render: (value) => (
      <span className="text-sm font-medium text-text-primary tabular-nums">
        {formatCurrency(value)}
      </span>
    ),
  },
  {
    key: "ter",
    label: "TER",
    sortable: true,
    width: "w-[80px]",
    render: (value) => (
      <span className="text-sm text-text-secondary tabular-nums">
        {formatTER(value)}
      </span>
    ),
  },
  {
    key: "rating",
    label: "Rating",
    sortable: true,
    width: "w-[120px]",
    render: (value) => (
      <div className="flex gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={cn(
              "h-4 w-4",
              i < value
                ? "fill-rating text-rating"
                : "fill-transparent text-border-medium"
            )}
          />
        ))}
      </div>
    ),
  },
  {
    key: "return1y",
    label: "Rent 1Y",
    sortable: true,
    width: "w-[100px]",
    render: (value) => (
      <span
        className={cn(
          "text-sm font-medium tabular-nums",
          value >= 0 ? "text-positive" : "text-negative"
        )}
      >
        {formatPercent(value)}
      </span>
    ),
  },
  {
    key: "return3y",
    label: "Rent 3Y",
    sortable: true,
    width: "w-[100px]",
    render: (value) => (
      <span
        className={cn(
          "text-sm font-medium tabular-nums",
          value >= 0 ? "text-positive" : "text-negative"
        )}
      >
        {formatPercent(value)}
      </span>
    ),
  },
];

interface DataTableProps {
  className?: string;
}

export function DataTable({ className }: DataTableProps) {
  const { querySpec, toggleSort, isLoading, setPage } = useSearchStore();

  // Sort and paginate the mock data
  const sortedAndPaginatedData = useMemo(() => {
    let data = [...mockFunds];

    // Sort
    if (querySpec.sort.length > 0) {
      const { column, direction } = querySpec.sort[0];
      data.sort((a, b) => {
        const aVal = a[column as keyof Fund];
        const bVal = b[column as keyof Fund];

        if (typeof aVal === "number" && typeof bVal === "number") {
          return direction === "ASC" ? aVal - bVal : bVal - aVal;
        }

        if (typeof aVal === "string" && typeof bVal === "string") {
          return direction === "ASC"
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        }

        return 0;
      });
    }

    // Paginate
    const start = (querySpec.page - 1) * querySpec.pageSize;
    const end = start + querySpec.pageSize;

    return {
      data: data.slice(start, end),
      total: data.length,
      totalPages: Math.ceil(data.length / querySpec.pageSize),
    };
  }, [querySpec.sort, querySpec.page, querySpec.pageSize]);

  const getSortIcon = (columnKey: string) => {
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

  if (isLoading) {
    return (
      <div className={cn("w-full", className)}>
        {/* Loading Header */}
        <div className="flex justify-between items-center mb-4">
          <Skeleton className="h-5 w-40" />
        </div>

        {/* Loading Table */}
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
              {Array.from({ length: 5 }).map((_, i) => (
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

  return (
    <div className={cn("w-full", className)}>
      {/* Results Count */}
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-text-secondary">
          Mostrando{" "}
          <span className="font-medium text-text-primary">
            {(querySpec.page - 1) * querySpec.pageSize + 1}-
            {Math.min(querySpec.page * querySpec.pageSize, sortedAndPaginatedData.total)}
          </span>{" "}
          de{" "}
          <span className="font-medium text-text-primary">
            {sortedAndPaginatedData.total}
          </span>{" "}
          fondos
        </p>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border-light overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full table-fixed min-w-[980px]">
            {/* Table Header */}
            <thead className="bg-background-sidebar">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    className={cn(
                      "px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider",
                      column.width,
                      column.sortable && "cursor-pointer select-none hover:text-text-primary transition-colors"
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
              {sortedAndPaginatedData.data.map((fund, index) => (
                <tr
                  key={fund.id}
                  className={cn(
                    "hover:bg-background-sidebar/50 transition-colors duration-150",
                    "animate-fade-in"
                  )}
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn("px-4 py-4", column.width)}
                    >
                      {column.render
                        ? column.render(fund[column.key as keyof Fund], fund)
                        : fund[column.key as keyof Fund]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <Pagination
        currentPage={querySpec.page}
        totalPages={sortedAndPaginatedData.totalPages}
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
