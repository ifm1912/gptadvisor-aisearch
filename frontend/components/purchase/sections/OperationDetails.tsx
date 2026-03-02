"use client";

import type { InstrumentInfo } from "@/types/product";
import type { AccountInfo, ProductPurchaseConfig } from "@/types/purchase";
import { formatProductType } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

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
  const { t } = useTranslation();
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
      <div className="border rounded-xl p-4">
        <SectionTitle>{t("purchase.productData")}</SectionTitle>
        <div className="divide-y divide-border-light">
          <InfoRow label={t("table.name")} value={instrument.name} />
          <InfoRow label={t("purchase.isin")} value={instrument.isin} />
          <InfoRow label={t("purchase.type")} value={formatProductType(instrument.productType)} />
          <InfoRow label={t("purchase.manager")} value={instrument.managementCompanyName} />
          <InfoRow label={t("purchase.currency")} value={instrument.currency} />
          <InfoRow
            label={t("purchase.nav")}
            value={formatCurrency(instrument.nav, instrument.currency ?? "EUR")}
          />
          {instrument.navDate && (
            <InfoRow
              label={t("purchase.navDate")}
              value={new Intl.DateTimeFormat("es-ES", {
                year: "numeric",
                month: "short",
                day: "numeric",
              }).format(new Date(instrument.navDate))}
            />
          )}
        </div>
      </div>

      <div className="border rounded-xl p-4">
        <SectionTitle>{t("purchase.account")}</SectionTitle>
        <div className="divide-y divide-border-light">
          <InfoRow label={t("purchase.account")} value={account.accountName} />
          <InfoRow label={t("purchase.accountNumber")} value={account.accountNumber} />
          <InfoRow
            label={t("purchase.availableBalance")}
            value={
              <span className="text-positive font-semibold">
                {formatCurrency(account.availableBalance, account.currency)}
              </span>
            }
          />
        </div>
      </div>

      <div className="border rounded-xl p-4">
        <SectionTitle>{t("purchase.holders")}</SectionTitle>
        <div className="divide-y divide-border-light">
          {account.holders.map((holder, i) => (
            <InfoRow key={i} label={t("purchase.holder").replace("{n}", String(i + 1))} value={holder} />
          ))}
        </div>
      </div>
    </div>
  );
}
