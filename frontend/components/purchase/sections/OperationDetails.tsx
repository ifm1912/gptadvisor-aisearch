"use client";

import type { InstrumentInfo } from "@/types/product";
import type { AccountInfo, ProductPurchaseConfig } from "@/types/purchase";
import { formatProductType } from "@/lib/utils";

interface InfoRowProps {
  label: string;
  value: React.ReactNode;
}

function InfoRow({ label, value }: InfoRowProps) {
  if (!value) return null;
  return (
    <div className="flex justify-between items-start py-2.5 px-3 text-sm">
      <span className="text-text-secondary">{label}</span>
      <span className="text-text-primary font-medium text-right max-w-[60%]">{value}</span>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="w-1 h-5 bg-primary rounded-full" />
      <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wide">
        {children}
      </h3>
    </div>
  );
}

interface OperationDetailsProps {
  instrument: InstrumentInfo;
  account: AccountInfo;
  config: ProductPurchaseConfig;
}

export function OperationDetails({ instrument, account, config }: OperationDetailsProps) {
  const formatCurrency = (value: number | null, currency: string = "EUR") => {
    if (value === null || value === undefined) return "N/A";
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(value);
  };

  return (
    <div className="space-y-6">
      {/* Product Info */}
      <div className="border rounded-xl p-4">
        <SectionTitle>Datos del producto</SectionTitle>
        <div className="divide-y divide-border-light">
          <InfoRow label="Nombre" value={instrument.name} />
          <InfoRow label="ISIN" value={instrument.isin} />
          <InfoRow label="Tipo" value={formatProductType(instrument.productType)} />
          <InfoRow label="Gestora" value={instrument.managementCompanyName} />
          <InfoRow label="Divisa" value={instrument.currency} />
          <InfoRow
            label="NAV"
            value={formatCurrency(instrument.nav, instrument.currency ?? "EUR")}
          />
          {instrument.navDate && (
            <InfoRow
              label="Fecha NAV"
              value={new Intl.DateTimeFormat("es-ES", {
                year: "numeric",
                month: "short",
                day: "numeric",
              }).format(new Date(instrument.navDate))}
            />
          )}
        </div>
      </div>

      {/* Account Info */}
      <div className="border rounded-xl p-4">
        <SectionTitle>Cuenta asociada</SectionTitle>
        <div className="divide-y divide-border-light">
          <InfoRow label="Cuenta" value={account.accountName} />
          <InfoRow label="Número" value={account.accountNumber} />
          <InfoRow
            label="Saldo disponible"
            value={
              <span className="text-positive font-semibold">
                {formatCurrency(account.availableBalance, account.currency)}
              </span>
            }
          />
        </div>
      </div>

      {/* Holders */}
      <div className="border rounded-xl p-4">
        <SectionTitle>Titulares</SectionTitle>
        <div className="divide-y divide-border-light">
          {account.holders.map((holder, i) => (
            <InfoRow key={i} label={`Titular ${i + 1}`} value={holder} />
          ))}
        </div>
      </div>
    </div>
  );
}
