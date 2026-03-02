"use client";

import type { RiskMetrics, PeriodMetric } from "@/types/product";
import { useTranslation } from "@/lib/i18n";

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
  const { t } = useTranslation();

  if (!risks) {
    return (
      <div className="text-center py-12 text-text-muted">
        {t("risk.noData")}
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
            {t("risk.volDrawdown")}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="py-2 text-left font-medium text-text-secondary">{t("risk.metric")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.1y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.3y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.5y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.10y")}</th>
                </tr>
              </thead>
              <tbody>
                <RiskMetricRow
                  label={t("risk.stdDev")}
                  metric={risks.standardDeviation}
                  isPercent
                  description={t("risk.stdDevDesc")}
                />
                <RiskMetricRow
                  label={t("risk.downsideDev")}
                  metric={risks.downsideDeviation}
                  isPercent
                  description={t("risk.downsideDevDesc")}
                />
                <RiskMetricRow
                  label={t("risk.maxDrawdown")}
                  metric={risks.maxDrawdown}
                  isPercent
                  description={t("risk.maxDrawdownDesc")}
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
            {t("risk.adjustedReturns")}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="py-2 text-left font-medium text-text-secondary">{t("risk.metric")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.1y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.3y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.5y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.10y")}</th>
                </tr>
              </thead>
              <tbody>
                <RiskMetricRow
                  label={t("risk.sharpe")}
                  metric={risks.sharpeRatio}
                  description={t("risk.sharpeDesc")}
                />
                <RiskMetricRow
                  label={t("risk.sortino")}
                  metric={risks.sortinoRatio}
                  description={t("risk.sortinoDesc")}
                />
                <RiskMetricRow
                  label={t("risk.treynor")}
                  metric={risks.treynorRatio}
                  description={t("risk.treynorDesc")}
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
            {t("risk.marketMetrics")}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="py-2 text-left font-medium text-text-secondary">{t("risk.metric")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.1y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.3y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.5y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.10y")}</th>
                </tr>
              </thead>
              <tbody>
                <RiskMetricRow
                  label={t("risk.alpha")}
                  metric={risks.alpha}
                  isPercent
                  description={t("risk.alphaDesc")}
                />
                <RiskMetricRow
                  label={t("risk.beta")}
                  metric={risks.beta}
                  description={t("risk.betaDesc")}
                />
                <RiskMetricRow
                  label={t("risk.rSquared")}
                  metric={risks.rSquared}
                  description={t("risk.rSquaredDesc")}
                />
                <RiskMetricRow
                  label={t("risk.correlation")}
                  metric={risks.correlation}
                  description={t("risk.correlationDesc")}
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
            {t("risk.otherMetrics")}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="py-2 text-left font-medium text-text-secondary">{t("risk.metric")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.1y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.3y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.5y")}</th>
                  <th className="py-2 px-3 text-right font-medium text-text-secondary">{t("table.10y")}</th>
                </tr>
              </thead>
              <tbody>
                <RiskMetricRow
                  label={t("risk.var95")}
                  metric={risks.var95}
                  isPercent
                  description={t("risk.var95Desc")}
                />
                <RiskMetricRow
                  label={t("risk.trackingError")}
                  metric={risks.trackingError}
                  isPercent
                  description={t("risk.trackingErrorDesc")}
                />
                <RiskMetricRow
                  label={t("risk.infoRatio")}
                  metric={risks.informationRatio}
                  description={t("risk.infoRatioDesc")}
                />
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
