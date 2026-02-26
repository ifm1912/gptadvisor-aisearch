import type { AccountInfo, ProductPurchaseConfig } from "@/types/purchase";

/**
 * Purchase configuration per product type.
 * IF = Investment Fund (subscription), ETF = Exchange Traded Fund, EQ = Equity/Stock
 */
const PURCHASE_CONFIGS: Record<string, ProductPurchaseConfig> = {
  IF: {
    operationType: "subscription",
    title: "Suscripción de fondo",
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
    title: "Compra de ETF",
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
    title: "Compra de acciones",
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
  if (productType && productType in PURCHASE_CONFIGS) {
    return PURCHASE_CONFIGS[productType];
  }
  // Default to fund subscription
  return PURCHASE_CONFIGS.IF;
}

/**
 * Generate mock account data for demo purposes.
 */
export function getMockAccount(userName: string): AccountInfo {
  return {
    accountName: "Cuenta Corriente",
    accountNumber: "ES91 0049 **** **** **** 1234",
    availableBalance: 25340.75,
    currency: "EUR",
    holders: [userName || "Usuario Demo"],
  };
}

/**
 * Generate a mock operation reference number.
 */
export function generateOperationRef(): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
  const random = Math.floor(Math.random() * 900000 + 100000);
  return `OP-${dateStr}-${random}`;
}

/**
 * Estimate commission based on product type and amount.
 */
export function estimateCommission(
  productType: string | null | undefined,
  amount: number
): number {
  if (!amount || amount <= 0) return 0;
  switch (productType) {
    case "IF":
      return amount * 0.005; // 0.5% subscription fee
    case "ETF":
      return Math.max(amount * 0.001, 4.95); // 0.1% min 4.95€
    case "EQ":
      return Math.max(amount * 0.0015, 5.95); // 0.15% min 5.95€
    default:
      return amount * 0.005;
  }
}

/**
 * Get estimated execution date (T+1 for funds, T+2 for ETF/EQ).
 */
export function getEstimatedDate(productType: string | null | undefined): string {
  const now = new Date();
  const daysToAdd = productType === "IF" ? 1 : 2;
  let added = 0;
  const result = new Date(now);
  while (added < daysToAdd) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) added++;
  }
  return new Intl.DateTimeFormat("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(result);
}
