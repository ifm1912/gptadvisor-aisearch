"use client";

import { useState } from "react";
import type { ExposureData, ExposureItem } from "@/types/product";
import { ExposureBarChart } from "../charts/ExposureBarChart";
import { HoldingsTreemap } from "../charts/HoldingsTreemap";
import { Button } from "@/components/ui/button";
import { BarChart3, Table2, LayoutGrid, List } from "lucide-react";

interface ExposuresTabProps {
  exposures: ExposureData | null;
}

type ViewMode = "chart" | "table";

function ExposureTable({ items }: { items: ExposureItem[] }) {
  const sortedItems = [...items].sort((a, b) => b.weight - a.weight);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border-light">
            <th className="py-2 text-left font-medium text-text-secondary">Nombre</th>
            <th className="py-2 px-3 text-right font-medium text-text-secondary">Peso</th>
          </tr>
        </thead>
        <tbody>
          {sortedItems.map((item) => (
            <tr key={item.name} className="border-b border-border-light last:border-0 hover:bg-background-sidebar/30">
              <td className="py-2 text-text-primary">{item.name}</td>
              <td className="py-2 px-3 text-right text-text-primary font-medium">
                {(item.weight * 100).toFixed(2)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExposureSection({
  title,
  items,
  sectionKey,
  viewModes,
  onToggleView,
}: {
  title: string;
  items: ExposureItem[];
  sectionKey: string;
  viewModes: Record<string, ViewMode>;
  onToggleView: (key: string) => void;
}) {
  if (!items || items.length === 0) return null;

  const viewMode = viewModes[sectionKey] || "chart";

  return (
    <div className="bg-background-sidebar/30 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-text-primary">{title}</h3>
        <div className="flex gap-1">
          <Button
            variant={viewMode === "chart" ? "default" : "outline"}
            size="sm"
            className="h-7 w-7 p-0"
            onClick={() => viewMode !== "chart" && onToggleView(sectionKey)}
            title="Ver gráfico"
          >
            <BarChart3 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant={viewMode === "table" ? "default" : "outline"}
            size="sm"
            className="h-7 w-7 p-0"
            onClick={() => viewMode !== "table" && onToggleView(sectionKey)}
            title="Ver tabla"
          >
            <Table2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      {viewMode === "chart" ? (
        <ExposureBarChart items={items} />
      ) : (
        <ExposureTable items={items} />
      )}
    </div>
  );
}

type PositionsViewMode = "treemap" | "list";

function PositionsList({
  items,
  viewMode,
  onToggleView,
}: {
  items: ExposureItem[];
  viewMode: PositionsViewMode;
  onToggleView: () => void;
}) {
  if (!items || items.length === 0) return null;

  return (
    <div className="bg-background-sidebar/30 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-text-primary">
          Top 10 posiciones
        </h3>
        <div className="flex gap-1">
          <Button
            variant={viewMode === "treemap" ? "default" : "outline"}
            size="sm"
            className="h-7 w-7 p-0"
            onClick={() => viewMode !== "treemap" && onToggleView()}
            title="Ver treemap"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "outline"}
            size="sm"
            className="h-7 w-7 p-0"
            onClick={() => viewMode !== "list" && onToggleView()}
            title="Ver lista"
          >
            <List className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {viewMode === "treemap" ? (
        <HoldingsTreemap items={items} />
      ) : (
        <div className="space-y-2">
          {items.map((item, index) => (
            <div
              key={item.name}
              className="flex items-center justify-between py-2 border-b border-border-light last:border-0"
            >
              <div className="flex items-center gap-3">
                <span className="text-xs text-text-muted w-5">{index + 1}</span>
                <span className="text-sm text-text-primary truncate max-w-[200px] sm:max-w-none">
                  {item.name}
                </span>
              </div>
              <span className="text-sm font-medium text-text-primary">
                {(item.weight * 100).toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ExposuresTab({ exposures }: ExposuresTabProps) {
  const [viewModes, setViewModes] = useState<Record<string, ViewMode>>({});
  const [positionsViewMode, setPositionsViewMode] = useState<PositionsViewMode>("treemap");

  const toggleView = (key: string) => {
    setViewModes((prev) => ({
      ...prev,
      [key]: prev[key] === "table" ? "chart" : "table",
    }));
  };

  const togglePositionsView = () => {
    setPositionsViewMode((prev) => (prev === "treemap" ? "list" : "treemap"));
  };

  if (!exposures) {
    return (
      <div className="text-center py-12 text-text-muted">
        No hay datos de exposición disponibles
      </div>
    );
  }

  const hasAnyData =
    exposures.country?.length > 0 ||
    exposures.equitySector?.length > 0 ||
    exposures.bondSector?.length > 0 ||
    exposures.maturity?.length > 0 ||
    exposures.creditQuality?.length > 0 ||
    exposures.marketCap?.length > 0 ||
    exposures.assetClass?.length > 0 ||
    exposures.currency?.length > 0 ||
    exposures.top10Positions?.length > 0;

  if (!hasAnyData) {
    return (
      <div className="text-center py-12 text-text-muted">
        No hay datos de exposición disponibles
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <ExposureSection
          title="Distribución geográfica"
          items={exposures.country}
          sectionKey="country"
          viewModes={viewModes}
          onToggleView={toggleView}
        />
        <ExposureSection
          title="Distribución por divisa"
          items={exposures.currency}
          sectionKey="currency"
          viewModes={viewModes}
          onToggleView={toggleView}
        />
        <ExposureSection
          title="Sectores de renta variable"
          items={exposures.equitySector}
          sectionKey="equitySector"
          viewModes={viewModes}
          onToggleView={toggleView}
        />
        <ExposureSection
          title="Sectores de renta fija"
          items={exposures.bondSector}
          sectionKey="bondSector"
          viewModes={viewModes}
          onToggleView={toggleView}
        />
        <ExposureSection
          title="Capitalización de mercado"
          items={exposures.marketCap}
          sectionKey="marketCap"
          viewModes={viewModes}
          onToggleView={toggleView}
        />
        <ExposureSection
          title="Clase de activo"
          items={exposures.assetClass}
          sectionKey="assetClass"
          viewModes={viewModes}
          onToggleView={toggleView}
        />
        <ExposureSection
          title="Vencimiento (Renta Fija)"
          items={exposures.maturity}
          sectionKey="maturity"
          viewModes={viewModes}
          onToggleView={toggleView}
        />
        <ExposureSection
          title="Calidad crediticia"
          items={exposures.creditQuality}
          sectionKey="creditQuality"
          viewModes={viewModes}
          onToggleView={toggleView}
        />
      </div>

      {exposures.top10Positions?.length > 0 && (
        <PositionsList
          items={exposures.top10Positions}
          viewMode={positionsViewMode}
          onToggleView={togglePositionsView}
        />
      )}
    </div>
  );
}
