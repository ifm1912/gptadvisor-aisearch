"use client";

import type { RiskMetrics, PeriodMetric } from "@/types/product";

interface RiskTabProps {
  risks: RiskMetrics | null;
}

/**
 * Format risk metric value for display.
 * API returns values already in the correct format:
 * - Percentages: 13.5 = 13.5% (for volatility, drawdown, alpha, etc.)
 * - Ratios: 1.25 = 1.25 (for Sharpe, Sortino, Beta, etc.)
 */
function formatValue(
  value: number | null | undefined,
  isPercent = false
): string {
  if (value === null || value === undefined) return "—";

  if (isPercent) {
    // API returns values already in percentage format (13.5 = 13.5%)
    return `${value.toFixed(2)}%`;
  }
  return value.toFixed(2);
}

function RiskMetricRow({
  label,
  metric,
  isPercent = false,
  description,
}: {
  label: string;
  metric: PeriodMetric | null | undefined;
  isPercent?: boolean;
  description?: string;
}) {
  if (!metric) return null;

  return (
    <tr className="border-b border-border-light last:border-0 hover:bg-background-sidebar/30">
      <td className="py-3">
        <div className="font-medium text-text-primary">{label}</div>
        {description && (
          <div className="text-xs text-text-muted mt-0.5">{description}</div>
        )}
      </td>
      <td className="py-3 px-3 text-right text-text-primary">
        {formatValue(metric.Y1, isPercent)}
      </td>
      <td className="py-3 px-3 text-right text-text-primary">
        {formatValue(metric.Y3, isPercent)}
      </td>
      <td className="py-3 px-3 text-right text-text-primary">
        {formatValue(metric.Y5, isPercent)}
      </td>
      <td className="py-3 px-3 text-right text-text-primary">
        {formatValue(metric.Y10, isPercent)}
      </td>
    </tr>
  );
}

export function RiskTab({ risks }: RiskTabProps) {
  if (!risks) {
    return (
      <div className="text-center py-12 text-text-muted">
        No hay datos de riesgo disponibles
      </div>
    );
  }

  const hasVolatilityMetrics =
    risks.standardDeviation || risks.downsideDeviation || risks.maxDrawdown;
  const hasRiskAdjustedMetrics =
    risks.sharpeRatio || risks.sortinoRatio || risks.treynorRatio;
  const hasMarketMetrics =
    risks.alpha || risks.beta || risks.rSquared || risks.correlation;
  const hasOtherMetrics =
    risks.var95 || risks.trackingError || risks.informationRatio;

  return (
    <div className="space-y-6">
      {/* Volatility metrics */}
      {hasVolatilityMetrics && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            Volatilidad y drawdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="py-2 text-left font-medium text-text-secondary">Métrica</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">1 Año</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">3 Años</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">5 Años</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">10 Años</th>
                </tr>
              </thead>
              <tbody>
                <RiskMetricRow
                  label="Desviación estándar"
                  metric={risks.standardDeviation}
                  isPercent
                  description="Medida de la volatilidad del fondo"
                />
                <RiskMetricRow
                  label="Desviación a la baja"
                  metric={risks.downsideDeviation}
                  isPercent
                  description="Volatilidad de los rendimientos negativos"
                />
                <RiskMetricRow
                  label="Máximo drawdown"
                  metric={risks.maxDrawdown}
                  isPercent
                  description="Máxima pérdida desde un pico"
                />
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Risk-adjusted returns */}
      {hasRiskAdjustedMetrics && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            Rentabilidad ajustada al riesgo
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="py-2 text-left font-medium text-text-secondary">Métrica</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">1 Año</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">3 Años</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">5 Años</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">10 Años</th>
                </tr>
              </thead>
              <tbody>
                <RiskMetricRow
                  label="Ratio de Sharpe"
                  metric={risks.sharpeRatio}
                  description="Exceso de rentabilidad por unidad de riesgo total"
                />
                <RiskMetricRow
                  label="Ratio de Sortino"
                  metric={risks.sortinoRatio}
                  description="Exceso de rentabilidad por unidad de riesgo a la baja"
                />
                <RiskMetricRow
                  label="Ratio de Treynor"
                  metric={risks.treynorRatio}
                  description="Exceso de rentabilidad por unidad de riesgo de mercado"
                />
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Market correlation metrics */}
      {hasMarketMetrics && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            Métricas de mercado
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="py-2 text-left font-medium text-text-secondary">Métrica</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">1 Año</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">3 Años</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">5 Años</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">10 Años</th>
                </tr>
              </thead>
              <tbody>
                <RiskMetricRow
                  label="Alpha"
                  metric={risks.alpha}
                  isPercent
                  description="Rentabilidad en exceso respecto al benchmark"
                />
                <RiskMetricRow
                  label="Beta"
                  metric={risks.beta}
                  description="Sensibilidad al movimiento del mercado"
                />
                <RiskMetricRow
                  label="R-cuadrado"
                  metric={risks.rSquared}
                  description="Proporción de varianza explicada por el benchmark"
                />
                <RiskMetricRow
                  label="Correlación"
                  metric={risks.correlation}
                  description="Relación lineal con el benchmark"
                />
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Other metrics */}
      {hasOtherMetrics && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            Otras métricas
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="py-2 text-left font-medium text-text-secondary">Métrica</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">1 Año</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">3 Años</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">5 Años</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">10 Años</th>
                </tr>
              </thead>
              <tbody>
                <RiskMetricRow
                  label="VaR 95%"
                  metric={risks.var95}
                  isPercent
                  description="Pérdida máxima esperada con 95% de confianza"
                />
                <RiskMetricRow
                  label="Tracking Error"
                  metric={risks.trackingError}
                  isPercent
                  description="Desviación respecto al benchmark"
                />
                <RiskMetricRow
                  label="Ratio de Información"
                  metric={risks.informationRatio}
                  description="Alpha dividido por tracking error"
                />
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
