"use client";

import type { ProductDetailResponse } from "@/types/product";
import { PerformanceLineChart } from "../charts/PerformanceLineChart";

interface SummaryTabProps {
  data: ProductDetailResponse;
}

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex justify-between py-2 border-b border-border-light last:border-0">
      <span className="text-sm text-text-secondary">{label}</span>
      <span className="text-sm font-medium text-text-primary">{value}</span>
    </div>
  );
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "N/A";
  try {
    return new Intl.DateTimeFormat("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined) return "N/A";
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function SummaryTab({ data }: SummaryTabProps) {
  const { instrument, performance } = data;

  return (
    <div className="space-y-6">
      {/* Fund Description */}
      {instrument.description && (
        <div className="bg-background-sidebar/30 rounded-lg p-4 border-l-4 border-primary">
          <h3 className="text-sm font-medium text-text-primary mb-2">
            Objetivo de inversión
          </h3>
          <p className="text-sm text-text-secondary leading-relaxed">
            {instrument.description}
          </p>
        </div>
      )}

      {/* Performance Chart */}
      {performance && performance.series.length > 0 && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            Evolución del valor liquidativo
          </h3>
          <PerformanceLineChart
            series={performance.series}
            fundName={instrument.name}
            benchmarkName={instrument.benchmarkName}
          />
        </div>
      )}

      {/* Fund Information */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            Información del fondo
          </h3>
          <div className="space-y-0">
            <InfoRow label="ISIN" value={instrument.isin} />
            <InfoRow label="Gestora" value={instrument.managementCompanyName} />
            <InfoRow label="Tipo de activo" value={instrument.assetType} />
            <InfoRow label="Divisa" value={instrument.currency} />
            <InfoRow label="Geografía" value={instrument.geography} />
            <InfoRow label="Fecha de inicio" value={formatDate(instrument.inceptionDate)} />
          </div>
        </div>

        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            Clasificación y estructura
          </h3>
          <div className="space-y-0">
            <InfoRow label="Categoría Morningstar" value={instrument.morningstarCategory} />
            <InfoRow label="Estructura legal" value={instrument.legalStructure} />
            <InfoRow label="Domicilio" value={instrument.domicile} />
            <InfoRow label="Clasificación SFDR" value={instrument.sfdrClassification} />
            <InfoRow label="Riesgo SRI" value={instrument.sriRisk ? `${instrument.sriRisk}/7` : undefined} />
            <InfoRow label="Patrimonio" value={formatMoney(instrument.fundSize)} />
          </div>
        </div>
      </div>

      {/* Benchmark Info */}
      {instrument.benchmarkName && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-2">
            Índice de referencia
          </h3>
          <p className="text-sm text-text-secondary">{instrument.benchmarkName}</p>
        </div>
      )}
    </div>
  );
}
