"use client";

import { Badge } from "@/components/ui/badge";
import type { InstrumentInfo } from "@/types/product";
import { Building2, MapPin, Calendar, Shield, RefreshCw, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProductHeaderProps {
  instrument: InstrumentInfo;
}

function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return "N/A";
  // API returns values already in percentage format (5.25 = 5.25%)
  return `${value.toFixed(2)}%`;
}

function formatCurrency(value: number | null | undefined, currency?: string | null): string {
  if (value === null || value === undefined) return "N/A";
  const currencyCode = currency || "EUR";
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(value);
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "N/A";
  try {
    return new Intl.DateTimeFormat("es-ES", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

function formatUpdateDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  try {
    return new Intl.DateTimeFormat("es-ES", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

function MetricCard({
  label,
  value,
  isPositive,
  showColor = false,
  hasValue = true,
}: {
  label: string;
  value: string;
  isPositive?: boolean;
  showColor?: boolean;
  hasValue?: boolean;
}) {
  // Show gray for N/A values, colored only when we have actual data
  const colorClass = !hasValue
    ? "text-text-muted"
    : showColor
    ? isPositive
      ? "text-green-600"
      : "text-red-600"
    : "text-text-primary";

  return (
    <div className="text-center p-3 bg-background-sidebar/50 rounded-lg">
      <div className="text-xs text-text-muted mb-1">{label}</div>
      <div className={`text-lg font-semibold ${colorClass}`}>{value}</div>
    </div>
  );
}

export function ProductHeader({ instrument }: ProductHeaderProps) {
  const ytdReturn = instrument.ytdRateOfReturn;
  const return1Y = instrument.rate1Y;
  const return3Y = instrument.rate3Ya;
  const ter = instrument.totalExpenseRatio;

  return (
    <div className="space-y-4">
      {/* Management company and metadata */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-sm text-text-secondary min-w-0 flex-1">
          {instrument.managementCompanyName && (
            <div className="flex items-center gap-1.5">
              <Building2 className="h-4 w-4 shrink-0" />
              <span>{instrument.managementCompanyName}</span>
            </div>
          )}
          {instrument.geography && (
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>{instrument.geography}</span>
            </div>
          )}
          {instrument.inceptionDate && (
            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 shrink-0" />
              <span>Inception: {formatDate(instrument.inceptionDate)}</span>
            </div>
          )}
          {instrument.navDate && (
            <div className="flex items-center gap-1.5">
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              <span>Última actualización: {formatUpdateDate(instrument.navDate)}</span>
            </div>
          )}
        </div>
        <Button size="lg" className="shrink-0" onClick={() => {}}>
          <ShoppingCart className="h-4 w-4 mr-2" />
          Comprar
        </Button>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap gap-2">
        {instrument.assetType && (
          <Badge variant="outline">{instrument.assetType}</Badge>
        )}
        {instrument.morningstarCategory && (
          <Badge variant="outline">{instrument.morningstarCategory}</Badge>
        )}
        {instrument.sfdrClassification && (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            {instrument.sfdrClassification}
          </Badge>
        )}
        {instrument.sriRisk && (
          <Badge variant="outline" className="flex items-center gap-1">
            <Shield className="h-3 w-3" />
            SRI: {instrument.sriRisk}/7
          </Badge>
        )}
        {instrument.focusList && (
          <Badge variant="default" className="bg-primary text-white">
            {instrument.focusList}
          </Badge>
        )}
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <MetricCard
          label="NAV"
          value={formatCurrency(instrument.nav, instrument.currency)}
          hasValue={instrument.nav !== null && instrument.nav !== undefined}
        />
        <MetricCard
          label="YTD"
          value={formatPercent(ytdReturn)}
          isPositive={ytdReturn !== null && ytdReturn >= 0}
          showColor
          hasValue={ytdReturn !== null && ytdReturn !== undefined}
        />
        <MetricCard
          label="1Y"
          value={formatPercent(return1Y)}
          isPositive={return1Y !== null && return1Y >= 0}
          showColor
          hasValue={return1Y !== null && return1Y !== undefined}
        />
        <MetricCard
          label="3Y Ann."
          value={formatPercent(return3Y)}
          isPositive={return3Y !== null && return3Y >= 0}
          showColor
          hasValue={return3Y !== null && return3Y !== undefined}
        />
        <MetricCard
          label="TER"
          value={formatPercent(ter)}
          hasValue={ter !== null && ter !== undefined}
        />
        <MetricCard
          label="Currency"
          value={instrument.currency || "N/A"}
          hasValue={!!instrument.currency}
        />
      </div>
    </div>
  );
}
