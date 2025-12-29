"use client";

import React, { useState, useMemo } from "react";
import {
  Info,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Globe,
  MoreHorizontal,
  ChevronRight,
  Plus,
  X,
} from "lucide-react";
import { cn, generateId } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useSearchStore } from "@/lib/store";
import type { FilterCategory, FilterDefinition, FilterCondition, FilterGroup, FilterOperator } from "@/types";

// Filter Categories Configuration
const filterCategories: FilterCategory[] = [
  {
    id: "general",
    label: "General",
    icon: "info",
    filters: [
      { id: "name", label: "Nombre", column: "name", dataType: "text", operators: ["contains", "not_contains", "equals"] },
      { id: "ticker", label: "Ticker", column: "ticker", dataType: "text", operators: ["equals", "contains"] },
      { id: "manager", label: "Gestora", column: "manager", dataType: "text", operators: ["equals", "contains"] },
      { id: "category", label: "Categoría", column: "category", dataType: "category", operators: ["equals", "in"], options: ["Large Blend", "Large Growth", "Large Value", "Mid-Cap Blend", "Small Blend", "Foreign Large Blend"] },
    ],
  },
  {
    id: "costs",
    label: "Costes",
    icon: "dollar",
    filters: [
      { id: "ter", label: "TER", column: "ter", dataType: "percent", operators: ["lt", "lte", "gt", "gte", "between"] },
    ],
  },
  {
    id: "returns",
    label: "Rentabilidades",
    icon: "trending",
    filters: [
      { id: "return1y", label: "Rentabilidad 1 año", column: "return1y", dataType: "percent", operators: ["gt", "gte", "lt", "lte", "between"] },
      { id: "return3y", label: "Rentabilidad 3 años", column: "return3y", dataType: "percent", operators: ["gt", "gte", "lt", "lte", "between"] },
      { id: "ytdReturn", label: "Rentabilidad YTD", column: "ytdReturn", dataType: "percent", operators: ["gt", "gte", "lt", "lte", "between"] },
    ],
  },
  {
    id: "risk",
    label: "Riesgo",
    icon: "alert",
    filters: [
      { id: "volatility", label: "Volatilidad", column: "volatility", dataType: "percent", operators: ["lt", "lte", "gt", "gte"] },
      { id: "sharpeRatio", label: "Sharpe Ratio", column: "sharpeRatio", dataType: "number", operators: ["gt", "gte", "lt", "lte"] },
    ],
  },
  {
    id: "exposure",
    label: "Exposición",
    icon: "globe",
    children: [
      {
        id: "exposure_region",
        label: "Regiones",
        filters: [
          { id: "region_us", label: "US", column: "region", dataType: "category", operators: ["equals"] },
          { id: "region_europe", label: "Europe", column: "region", dataType: "category", operators: ["equals"] },
          { id: "region_global", label: "Global", column: "region", dataType: "category", operators: ["equals"] },
        ],
      },
    ],
  },
  {
    id: "other",
    label: "Otros",
    icon: "more",
    filters: [
      { id: "aum", label: "Patrimonio (AUM)", column: "aum", dataType: "number", operators: ["gt", "gte", "lt", "lte", "between"] },
      { id: "rating", label: "Rating", column: "rating", dataType: "number", operators: ["gte", "equals"] },
    ],
  },
];

const operatorLabels: Record<FilterOperator, string> = {
  equals: "igual a",
  not_equals: "distinto de",
  contains: "contiene",
  not_contains: "no contiene",
  gt: "mayor que",
  gte: "mayor o igual que",
  lt: "menor que",
  lte: "menor o igual que",
  between: "entre",
  in: "está en",
  not_in: "no está en",
  is_empty: "está vacío",
  is_not_empty: "no está vacío",
  exists: "existe",
  fuzzy: "contiene (aproximado)",
};

const getCategoryIcon = (icon?: string) => {
  switch (icon) {
    case "info":
      return <Info className="h-4 w-4" />;
    case "dollar":
      return <DollarSign className="h-4 w-4" />;
    case "trending":
      return <TrendingUp className="h-4 w-4" />;
    case "alert":
      return <AlertTriangle className="h-4 w-4" />;
    case "globe":
      return <Globe className="h-4 w-4" />;
    case "more":
      return <MoreHorizontal className="h-4 w-4" />;
    default:
      return <Info className="h-4 w-4" />;
  }
};

interface AdvancedFiltersModalProps {
  className?: string;
}

export function AdvancedFiltersModal({ className }: AdvancedFiltersModalProps) {
  const {
    advancedFiltersOpen,
    setAdvancedFiltersOpen,
    querySpec,
    updateFilters,
    clearAllFilters,
  } = useSearchStore();

  const [selectedCategory, setSelectedCategory] = useState<string>("general");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
  const [workingFilters, setWorkingFilters] = useState<FilterGroup>(querySpec.filters);
  const [activeFilterConfig, setActiveFilterConfig] = useState<{
    filter: FilterDefinition;
    operator: FilterOperator;
    value: string;
  } | null>(null);

  // Get filters for current category
  const currentFilters = useMemo(() => {
    const category = filterCategories.find((c) => c.id === selectedCategory);
    if (!category) return [];

    if (selectedSubcategory && category.children) {
      const subcategory = category.children.find((c) => c.id === selectedSubcategory);
      return subcategory?.filters || [];
    }

    return category.filters || [];
  }, [selectedCategory, selectedSubcategory]);

  const handleAddFilter = (filter: FilterDefinition) => {
    setActiveFilterConfig({
      filter,
      operator: filter.operators[0],
      value: "",
    });
  };

  const handleConfirmFilter = () => {
    if (!activeFilterConfig) return;

    const { filter, operator, value } = activeFilterConfig;

    // Format display label
    let displayValue = value;
    if (filter.dataType === "percent") {
      displayValue = `${parseFloat(value) * 100}%`;
    }

    const newCondition: FilterCondition = {
      id: generateId(),
      type: "column",
      column: filter.column,
      operator,
      value: filter.dataType === "percent" ? parseFloat(value) / 100 : value,
      displayLabel: `${filter.label} ${operatorLabels[operator]} ${displayValue}`,
    };

    setWorkingFilters((prev) => ({
      ...prev,
      children: [...prev.children, newCondition],
    }));

    setActiveFilterConfig(null);
  };

  const handleRemoveFilter = (filterId: string) => {
    setWorkingFilters((prev) => ({
      ...prev,
      children: prev.children.filter((c) => c.id !== filterId),
    }));
  };

  const handleApply = () => {
    updateFilters(workingFilters);
    setAdvancedFiltersOpen(false);
  };

  const handleClear = () => {
    setWorkingFilters({
      id: "root",
      logicalOperator: "AND",
      children: [],
    });
  };

  // Reset working filters when modal opens
  React.useEffect(() => {
    if (advancedFiltersOpen) {
      setWorkingFilters(querySpec.filters);
    }
  }, [advancedFiltersOpen, querySpec.filters]);

  return (
    <Dialog open={advancedFiltersOpen} onOpenChange={setAdvancedFiltersOpen}>
      <DialogContent className="max-w-4xl h-[600px] flex flex-col p-0">
        <DialogHeader className="px-6 py-4 border-b border-border-light">
          <DialogTitle>Filtros Avanzados</DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex overflow-hidden">
          {/* Column 1: Categories */}
          <div className="w-48 border-r border-border-light bg-background-sidebar/50">
            <ScrollArea className="h-full">
              <div className="p-3 space-y-1">
                {filterCategories.map((category) => (
                  <div key={category.id}>
                    <button
                      onClick={() => {
                        setSelectedCategory(category.id);
                        setSelectedSubcategory(null);
                      }}
                      className={cn(
                        "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm",
                        "transition-all duration-150",
                        selectedCategory === category.id && !selectedSubcategory
                          ? "bg-primary-light text-primary font-medium"
                          : "text-text-secondary hover:bg-background-app hover:text-text-primary"
                      )}
                    >
                      {getCategoryIcon(category.icon)}
                      <span>{category.label}</span>
                      {category.children && (
                        <ChevronRight className="h-3 w-3 ml-auto" />
                      )}
                    </button>

                    {/* Subcategories */}
                    {category.children && selectedCategory === category.id && (
                      <div className="ml-4 mt-1 space-y-1">
                        {category.children.map((sub) => (
                          <button
                            key={sub.id}
                            onClick={() => setSelectedSubcategory(sub.id)}
                            className={cn(
                              "w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm",
                              "transition-all duration-150",
                              selectedSubcategory === sub.id
                                ? "bg-primary-light text-primary font-medium"
                                : "text-text-muted hover:bg-background-app hover:text-text-secondary"
                            )}
                          >
                            <span>{sub.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Column 2: Available Filters */}
          <div className="w-56 border-r border-border-light">
            <ScrollArea className="h-full">
              <div className="p-3 space-y-1">
                <p className="px-2 py-1 text-xs font-medium text-text-muted uppercase tracking-wider">
                  Filtros disponibles
                </p>
                {currentFilters.map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => handleAddFilter(filter)}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm",
                      "text-text-secondary hover:bg-primary-light hover:text-primary",
                      "transition-all duration-150"
                    )}
                  >
                    <span>{filter.label}</span>
                    <Plus className="h-4 w-4 opacity-0 group-hover:opacity-100" />
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Column 3: Applied Filters */}
          <div className="flex-1 flex flex-col">
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-4">
                <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                  Filtros aplicados
                </p>

                {/* Filter Configuration Form */}
                {activeFilterConfig && (
                  <div className="p-4 rounded-xl border border-primary bg-primary-light/30 space-y-3 animate-scale-in">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-text-primary">
                        {activeFilterConfig.filter.label}
                      </span>
                      <button
                        onClick={() => setActiveFilterConfig(null)}
                        className="p-1 rounded hover:bg-white"
                      >
                        <X className="h-4 w-4 text-text-muted" />
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <Select
                        value={activeFilterConfig.operator}
                        onValueChange={(v) =>
                          setActiveFilterConfig((prev) =>
                            prev ? { ...prev, operator: v as FilterOperator } : null
                          )
                        }
                      >
                        <SelectTrigger className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {activeFilterConfig.filter.operators.map((op) => (
                            <SelectItem key={op} value={op}>
                              {operatorLabels[op]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Input
                        type={
                          activeFilterConfig.filter.dataType === "number" ||
                          activeFilterConfig.filter.dataType === "percent"
                            ? "number"
                            : "text"
                        }
                        value={activeFilterConfig.value}
                        onChange={(e) =>
                          setActiveFilterConfig((prev) =>
                            prev ? { ...prev, value: e.target.value } : null
                          )
                        }
                        placeholder={
                          activeFilterConfig.filter.dataType === "percent"
                            ? "ej: 5 (para 5%)"
                            : "Valor..."
                        }
                        className="flex-1"
                      />

                      <Button size="sm" onClick={handleConfirmFilter}>
                        Añadir
                      </Button>
                    </div>
                  </div>
                )}

                {/* Applied Filters Tree */}
                {workingFilters.children.length > 0 ? (
                  <div className="p-4 rounded-xl border border-border-light space-y-2">
                    <div className="flex items-center gap-2 mb-3">
                      <Select
                        value={workingFilters.logicalOperator}
                        onValueChange={(v) =>
                          setWorkingFilters((prev) => ({
                            ...prev,
                            logicalOperator: v as "AND" | "OR",
                          }))
                        }
                      >
                        <SelectTrigger className="w-20 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="AND">AND</SelectItem>
                          <SelectItem value="OR">OR</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      {workingFilters.children.map((child) => {
                        if ("displayLabel" in child) {
                          const condition = child as FilterCondition;
                          return (
                            <div
                              key={condition.id}
                              className="flex items-center justify-between p-2 rounded-lg bg-background-sidebar"
                            >
                              <span className="text-sm text-text-primary">
                                {condition.displayLabel}
                              </span>
                              <button
                                onClick={() => handleRemoveFilter(condition.id)}
                                className="p-1 rounded hover:bg-white"
                              >
                                <X className="h-3.5 w-3.5 text-text-muted" />
                              </button>
                            </div>
                          );
                        }
                        return null;
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-text-muted">
                    <p className="text-sm">No hay filtros aplicados</p>
                    <p className="text-xs mt-1">
                      Selecciona un filtro de la lista
                    </p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </div>

        <DialogFooter className="px-6 py-4">
          <Button variant="outline" onClick={handleClear}>
            Limpiar todo
          </Button>
          <Button onClick={handleApply}>Aplicar filtros</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
