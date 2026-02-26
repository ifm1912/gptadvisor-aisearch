export type OperationType = "subscription" | "market_order" | "share_purchase";

export type OrderType = "market" | "limit" | "stop";

export type AmountMode = "amount" | "shares";

export type PurchaseFrequency = "monthly" | "quarterly" | "semiannual" | "annual";

export type PurchaseFlowStep = "form" | "confirming" | "processing" | "success";

export interface AccountInfo {
  accountName: string;
  accountNumber: string;
  availableBalance: number;
  currency: string;
  holders: string[];
}

export interface PurchaseFormState {
  amount: string;
  amountMode: AmountMode;
  orderType: OrderType;
  limitPrice: string;
  periodicSubscription: boolean;
  frequency: PurchaseFrequency;
}

export interface PurchaseSummary {
  productName: string;
  isin: string | null;
  operationType: OperationType;
  amount: number;
  amountMode: AmountMode;
  currency: string;
  orderType?: OrderType;
  limitPrice?: number;
  periodicSubscription: boolean;
  frequency?: PurchaseFrequency;
  estimatedNav: number | null;
  estimatedCommission: number;
  accountNumber: string;
  holder: string;
}

export interface ProductPurchaseConfig {
  operationType: OperationType;
  title: string;
  amountLabel: string;
  supportsPeriodicSubscription: boolean;
  supportsOrderType: boolean;
  supportsAmountMode: boolean;
  defaultAmountMode: AmountMode;
  commissionLabel: string;
  estimatedDateLabel: string;
}
