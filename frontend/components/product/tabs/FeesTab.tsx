"use client";

import type { InstrumentInfo } from "@/types/product";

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
        No hay datos de comisiones disponibles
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
            Costes principales
          </h3>
          <div>
            {instrument.totalExpenseRatio != null && (
              <FeeRow
                label="TER (Total Expense Ratio)"
                value={formatPercent(instrument.totalExpenseRatio)}
                description="Ratio total de gastos anuales"
              />
            )}
            {instrument.ongoingCharges != null && (
              <FeeRow
                label="Gastos corrientes"
                value={formatPercent(instrument.ongoingCharges)}
                description="Costes recurrentes anuales"
              />
            )}
          </div>
        </div>
      )}

      {/* Transaction fees */}
      {hasTransactionFees && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            Comisiones de transacción
          </h3>
          <div>
            {instrument.maxEntryCharge != null && (
              <FeeRow
                label="Comisión máxima de suscripción"
                value={formatPercent(instrument.maxEntryCharge)}
                description="Coste máximo al comprar participaciones"
              />
            )}
            {instrument.maxExitCharge != null && (
              <FeeRow
                label="Comisión máxima de reembolso"
                value={formatPercent(instrument.maxExitCharge)}
                description="Coste máximo al vender participaciones"
              />
            )}
          </div>
        </div>
      )}

      {/* Management fees */}
      {hasManagementFees && (
        <div className="bg-background-sidebar/30 rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4">
            Comisiones de gestión
          </h3>
          <div>
            {instrument.maxAnnualCharge != null && (
              <FeeRow
                label="Comisión máxima de gestión"
                value={formatPercent(instrument.maxAnnualCharge)}
                description="Comisión anual de la gestora"
              />
            )}
            {instrument.performanceFee != null && (
              <FeeRow
                label="Comisión de éxito"
                value={formatPercent(instrument.performanceFee)}
                description="Comisión sobre rentabilidad"
              />
            )}
          </div>
        </div>
      )}

      {/* Fee explanation */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <h4 className="text-sm font-medium text-amber-800 mb-2">
          Nota sobre comisiones
        </h4>
        <p className="text-xs text-amber-700">
          Los costes mostrados son los máximos permitidos según el folleto del fondo.
          Las comisiones reales pueden ser inferiores. El TER incluye todos los gastos
          corrientes del fondo excepto costes de transacción y comisiones de éxito.
        </p>
      </div>
    </div>
  );
}
