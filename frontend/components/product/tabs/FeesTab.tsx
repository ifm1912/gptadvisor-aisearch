"use client";

import type { InstrumentInfo } from "@/types/product";
import { useTranslation } from "@/lib/i18n";

interface FeesTabProps {
  instrument: InstrumentInfo;
}

function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${(value * 100).toFixed(2)}%`;
}

function FeeRow({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description?: string;
}) {
  return (
    <div className="flex justify-between items-start py-3 border-b border-border-light last:border-0">
      <div>
        <div className="font-medium text-text-primary">{label}</div>
        {description && (
          <div className="text-xs text-text-muted mt-0.5">{description}</div>
        )}
      </div>
      <div className="text-sm font-semibold text-text-primary">{value}</div>
    </div>
  );
}

export function FeesTab({ instrument }: FeesTabProps) {
  const { t } = useTranslation();

  const hasFees =
    instrument.totalExpenseRatio !== null ||
    instrument.ongoingCharges !== null ||
    instrument.maxEntryCharge !== null ||
    instrument.maxExitCharge !== null ||
    instrument.maxAnnualCharge !== null ||
    instrument.performanceFee !== null;

  if (!hasFees) {
    return (
      <div className="text-center py-12 text-text-muted">
        {t("fees.noData")}
      </div>
    );
  }

  const hasMainFees =
    instrument.totalExpenseRatio != null || instrument.ongoingCharges != null;
  const hasTransactionFees =
    instrument.maxEntryCharge != null || instrument.maxExitCharge != null;
  const hasManagementFees =
    instrument.maxAnnualCharge != null || instrument.performanceFee != null;

  return (
    <div className="space-y-6">
      {/* Main fees */}
      {hasMainFees && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            {t("fees.mainCosts")}
          </h3>
          <div>
            {instrument.totalExpenseRatio != null && (
              <FeeRow
                label="TER (Total Expense Ratio)"
                value={formatPercent(instrument.totalExpenseRatio)}
                description={t("fees.terDesc")}
              />
            )}
            {instrument.ongoingCharges != null && (
              <FeeRow
                label={t("fees.ongoingCharges")}
                value={formatPercent(instrument.ongoingCharges)}
                description={t("fees.ongoingChargesDesc")}
              />
            )}
          </div>
        </div>
      )}

      {/* Transaction fees */}
      {hasTransactionFees && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            {t("fees.transactionFees")}
          </h3>
          <div>
            {instrument.maxEntryCharge != null && (
              <FeeRow
                label={t("fees.maxEntry")}
                value={formatPercent(instrument.maxEntryCharge)}
                description={t("fees.maxEntryDesc")}
              />
            )}
            {instrument.maxExitCharge != null && (
              <FeeRow
                label={t("fees.maxExit")}
                value={formatPercent(instrument.maxExitCharge)}
                description={t("fees.maxExitDesc")}
              />
            )}
          </div>
        </div>
      )}

      {/* Management fees */}
      {hasManagementFees && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            {t("fees.managementFees")}
          </h3>
          <div>
            {instrument.maxAnnualCharge != null && (
              <FeeRow
                label={t("fees.maxAnnual")}
                value={formatPercent(instrument.maxAnnualCharge)}
                description={t("fees.maxAnnualDesc")}
              />
            )}
            {instrument.performanceFee != null && (
              <FeeRow
                label={t("fees.performanceFee")}
                value={formatPercent(instrument.performanceFee)}
                description={t("fees.performanceFeeDesc")}
              />
            )}
          </div>
        </div>
      )}

      {/* Fee explanation */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <h4 className="text-sm font-medium text-amber-800 mb-2">
          {t("fees.note")}
        </h4>
        <p className="text-xs text-amber-700">
          {t("fees.disclaimer")}
        </p>
      </div>
    </div>
  );
}
