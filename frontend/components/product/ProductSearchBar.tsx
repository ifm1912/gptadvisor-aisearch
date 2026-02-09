"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, Sparkles, Loader2, X, ChevronRight } from "lucide-react";
import { cn, debounce } from "@/lib/utils";
import { api } from "@/lib/api";
import { useSearchStore } from "@/lib/store";
import { useNLSearchStream, useGetFundsByIds, useRecentlyViewed } from "@/lib/hooks";
import { Badge } from "@/components/ui/badge";
import type { Instrument } from "@/types/api";

interface ProductSearchBarProps {
  className?: string;
}

const formatPercent = (val: number | null | undefined) => {
  if (val === null || val === undefined) return null;
  const value = val * 100;
  const sign = value >= 0 ? "+" : "";
  return (
    <span
      className={cn(
        "flex items-center text-xs font-semibold",
        value >= 0 ? "text-green-600" : "text-red-600"
      )}
    >
      {sign}
      {value.toFixed(2)}%
    </span>
  );
};

function RecentFunds() {
  const { fundIds: recentlyViewedIds, clearAll: clearRecentlyViewed } = useRecentlyViewed();
  const { funds, isLoading } = useGetFundsByIds(recentlyViewedIds);

  if (isLoading || funds.length === 0) {
    return null;
  }

  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs font-semibold text-text-secondary px-1">
          Recientes
        </h4>
        <button
          onClick={(e) => {
            e.stopPropagation();
            clearRecentlyViewed();
          }}
          className="text-xs text-text-secondary hover:text-text-primary hover:bg-gray-100 rounded-md px-1 py-0.5"
        >
          Limpiar
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {funds.map((fund) => (
          <FundChip key={fund.id} fund={fund} />
        ))}
      </div>
    </div>
  );
}

// Separate component for fund chip to avoid re-rendering issues
function FundChip({ fund }: { fund: Instrument }) {
  const router = useRouter();
  return (
    <button
      onClick={() => router.push(`/product/${fund.id}`)}
      className="bg-gray-50 hover:bg-gray-100 border rounded-full px-3 py-1.5 text-sm text-text-primary transition-colors text-left"
    >
      <p className="font-medium truncate">{fund.name}</p>
      <p className="text-xs text-text-secondary">{fund.isin}</p>
    </button>
  );
}


export function ProductSearchBar({ className }: ProductSearchBarProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState<Instrument[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { setUserQuery } = useSearchStore();
  const { searchNL } = useNLSearchStream();
  const isNLSearching = useSearchStore((state) => state.isLoading || state.isAIThinking);
  const { hasRecentlyViewed } = useRecentlyViewed(); // Get the status from useRecentlyViewed

  const showDropdown = isFocused && (searchTerm.length > 1 || hasRecentlyViewed);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setIsFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const debouncedSearch = useCallback(
    debounce(async (term: string) => {
      if (term.trim().length < 2) {
        setResults([]);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const res = await api.searchStructured({
          base: "instruments",
          filters: {
            id: "product_search",
            logicalOperator: "OR",
            children: [
              {
                id: "ps_name",
                type: "column",
                column: "name",
                operator: "fuzzy",
                value: term.trim(),
              },
              {
                id: "ps_isin",
                type: "column",
                column: "isin",
                operator: "contains",
                value: term.trim(),
              },
            ],
          },
          columns: [
            "name",
            "isin",
            "management_company_name",
            "ytd_rate_of_return",
          ],
          sort: [{ column: "ytd_rate_of_return", direction: "DESC" }],
          page: 1,
          pageSize: 5,
        });
        setResults(res.data);
      } catch (error) {
        console.error("Search failed:", error);
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    }, 300),
    []
  );

  const handleChange = (value: string) => {
    setSearchTerm(value);
    debouncedSearch(value);
  };

  const clearSearch = () => {
    setSearchTerm("");
    setResults([]);
    inputRef.current?.focus();
  };

  const handleSelectFund = (fundId: number) => {
    router.push(`/product/${fundId}`);
    setSearchTerm("");
    setIsFocused(false);
    setResults([]);
  };

  const handleAISearch = () => {
    if (searchTerm.trim().length < 2 || isNLSearching) return;
    const query = searchTerm.trim();
    // Sets query context and runs AI search from product context
    setUserQuery(query);
    searchNL(query);
    router.push("/");
    setSearchTerm("");
    setIsFocused(false);
    setResults([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleAISearch();
    }
  };

  const showRecents = searchTerm.length === 0 && hasRecentlyViewed;
  const showResults = searchTerm.length >= 2;

  return (
    <div className={cn("relative w-full", className)}>
      <div
        className={cn(
          "relative flex items-center gap-2 h-11",
          "bg-white rounded-xl border",
          "transition-all duration-200",
          isFocused
            ? "border-primary shadow-md"
            : "border-gray-200 hover:border-gray-300"
        )}
      >
        <Search className="h-5 w-5 text-gray-400 shrink-0 ml-3" />
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          placeholder="Buscar fondos por nombre, ISIN..."
          className="flex-1 h-full bg-transparent text-sm text-text-primary placeholder:text-gray-400 outline-none border-none"
        />
        {isLoading && (
          <Loader2 className="h-4 w-4 text-gray-400 animate-spin mr-3" />
        )}
        {!isLoading && searchTerm && (
          <button
            onClick={clearSearch}
            className="h-6 w-6 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 mr-2"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 mt-2 z-50 bg-white rounded-xl border border-gray-200 shadow-lg max-h-[480px] overflow-y-auto"
        >
          {showRecents && <RecentFunds />}

          {showResults && (
            <div className="p-1">
              {results.length > 0 && (
                <h4 className="text-xs font-semibold text-text-secondary px-3 pt-2 pb-1">
                  Resultados
                </h4>
              )}

              {isLoading && results.length === 0 && (
                <div className="px-3 py-4 text-center text-sm text-text-secondary">
                  Buscando...
                </div>
              )}

              {!isLoading && results.length === 0 && (
                <div className="px-3 py-4 text-center text-sm text-text-secondary">
                  No se encontraron fondos.
                </div>
              )}

              {results.map((fund) => (
                <button
                  key={fund.id}
                  onClick={() => handleSelectFund(fund.id)}
                  className="w-full text-left p-3 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-text-primary truncate">
                      {fund.name}
                    </p>
                    <p className="text-xs text-text-secondary truncate">
                      {fund.isin}
                      {fund.management_company_name &&
                        ` · ${fund.management_company_name}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {fund.ytd_rate_of_return !== undefined && fund.ytd_rate_of_return !== null && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-medium uppercase tracking-wide text-text-muted">
                          YTD
                        </span>
                        <Badge variant={fund.ytd_rate_of_return >= 0 ? "positive" : "negative"}>
                          {formatPercent(fund.ytd_rate_of_return)}
                        </Badge>
                      </div>
                    )}
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>
                </button>
              ))}
            </div>
          )}
          
          {showResults && (
             <button
              onClick={handleAISearch}
              disabled={isNLSearching}
              className="w-full text-left px-3 py-3 bg-gray-50 hover:bg-gray-100 transition-colors flex items-center gap-2.5 border-t"
            >
              <Sparkles className="h-5 w-5 text-primary shrink-0" />
              <span className="text-sm text-text-primary font-medium truncate">
                {isNLSearching ? "Buscando con IA..." : <>Buscar con IA: &ldquo;{searchTerm}&rdquo;</>}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
