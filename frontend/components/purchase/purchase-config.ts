import type { AccountInfo, ProductPurchaseConfig } from "@/types/purchase";

const PURCHASE_CONFIGS: Record<string, ProductPurchaseConfig> = {
  IF: {
    operationType: "subscription",
    title: "Compra",
    amountLabel: "Importe a suscribir",
    supportsPeriodicSubscription: true,
    supportsOrderType: false,
    supportsAmountMode: false,
    defaultAmountMode: "amount",
    commissionLabel: "Comisión de suscripción",
    estimatedDateLabel: "Fecha estimada de ejecución",
  },
  ETF: {
    operationType: "market_order",
    title: "Compra",
    amountLabel: "Importe o participaciones",
    supportsPeriodicSubscription: false,
    supportsOrderType: true,
    supportsAmountMode: true,
    defaultAmountMode: "amount",
    commissionLabel: "Comisión de compraventa",
    estimatedDateLabel: "Fecha estimada de liquidación",
  },
  EQ: {
    operationType: "share_purchase",
    title: "Suscripción",
    amountLabel: "Importe o acciones",
    supportsPeriodicSubscription: false,
    supportsOrderType: true,
    supportsAmountMode: true,
    defaultAmountMode: "shares",
    commissionLabel: "Comisión de compraventa",
    estimatedDateLabel: "Fecha estimada de liquidación",
  },
};

export function getPurchaseConfig(productType: string | null | undefined): ProductPurchaseConfig {
  return (productType && PURCHASE_CONFIGS[productType]) || PURCHASE_CONFIGS.IF;
}

export function getMockAccount(userName: string): AccountInfo {
  return {
    accountName: "Cuenta Corriente",
    accountNumber: "ES91 0049 **** **** **** 1234",
    availableBalance: 25340.75,
    currency: "EUR",
    holders: ["David Andrew"],
  };
}

export function generateOperationRef(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const random = Math.floor(Math.random() * 900000 + 100000);
  return `OP-${dateStr}-${random}`;
}

export function estimateCommission(
  productType: string | null | undefined,
  amount: number
): number {
  if (!amount || amount <= 0) return 0;
  switch (productType) {
    case "IF":
      return amount * 0.005;
    case "ETF":
      return Math.max(amount * 0.001, 4.95);
    case "EQ":
      return Math.max(amount * 0.0015, 5.95);
    default:
      return amount * 0.005;
  }
}

export function getEstimatedDate(productType: string | null | undefined, lang: string = "es"): string {
  const daysToAdd = productType === "IF" ? 1 : 2;
  const result = new Date();
  let added = 0;
  while (added < daysToAdd) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) added++;
  }
  const locale = lang === "en" ? "en-US" : "es-ES";
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(result);
}
