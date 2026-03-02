/**
 * Product Detail Types - DTOs for fund/instrument detail modal
 */

// =============================================================================
// Instrument/Basic Info Types
// =============================================================================

export interface InstrumentInfo {
  id: string;
  name: string;
  isin: string | null;
  ticker: string | null;
  currency: string | null;
  assetType: string | null;
  managementCompanyName: string | null;
  benchmarkId: string | null;
  benchmarkName: string | null;
  inceptionDate: string | null;
  legalStructure: string | null;
  domicile: string | null;
  geography: string | null;
  focusList: string | null;
  sriRisk: number | null;
  description: string | null;

  // Key metrics for header display
  nav: number | null;
  navDate: string | null;
  ytdRateOfReturn: number | null;
  rate1Y: number | null;
  rate3Ya: number | null;
  rate5Ya: number | null;
  totalExpenseRatio: number | null;
  ongoingCharges: number | null;

  // Fee details
  maxEntryCharge: number | null;
  maxExitCharge: number | null;
  maxAnnualCharge: number | null;
  performanceFee: number | null;

  // Additional metadata
  morningstarCategory: string | null;
  sfdrClassification: string | null;
  fundSize: number | null;
  fundSizeDate: string | null;
  productType: string | null;
}

// =============================================================================
// Performance Types
// =============================================================================

export interface PerformancePoint {
  date: string;
  value: number;
  benchmark?: number | null;
}

export interface AccumulatedMetrics {
  MTD: number | null;
  M3: number | null;
  M6: number | null;
  YTD: number | null;
  Y1: number | null;
  Y3A: number | null;
  Y5A: number | null;
  Y10A: number | null;
  selectedPeriod: number | null;
}

export interface YearlyReturn {
  year: string;
  fund: number | null;
  benchmark: number | null;
}

export interface PerformanceData {
  series: PerformancePoint[];
  fundAccumulated: AccumulatedMetrics | null;
  benchmarkAccumulated: AccumulatedMetrics | null;
  yearlyReturns: YearlyReturn[];
}

// =============================================================================
// Risk Types
// =============================================================================

export interface PeriodMetric {
  Y1: number | null;
  Y3: number | null;
  Y5: number | null;
  Y10: number | null;
}

export interface RiskMetrics {
  // Volatility
  standardDeviation: PeriodMetric | null;
  downsideDeviation: PeriodMetric | null;

  // Drawdown
  maxDrawdown: PeriodMetric | null;

  // Risk-adjusted returns
  sharpeRatio: PeriodMetric | null;
  sortinoRatio: PeriodMetric | null;
  treynorRatio: PeriodMetric | null;

  // Alpha/Beta
  alpha: PeriodMetric | null;
  beta: PeriodMetric | null;

  // Correlation
  rSquared: PeriodMetric | null;
  correlation: PeriodMetric | null;

  // Additional
  var95: PeriodMetric | null;
  trackingError: PeriodMetric | null;
  informationRatio: PeriodMetric | null;
}

// =============================================================================
// Exposure Types
// =============================================================================

export interface ExposureItem {
  name: string;
  weight: number; // Decimal (0.45 = 45%)
  code?: string | null;
}

export interface ExposureData {
  country: ExposureItem[];
  equitySector: ExposureItem[];
  bondSector: ExposureItem[];
  maturity: ExposureItem[];
  creditQuality: ExposureItem[];
  marketCap: ExposureItem[];
  assetClass: ExposureItem[];
  currency: ExposureItem[];
  top10Positions: ExposureItem[];
}

// =============================================================================
// Document Types
// =============================================================================

export interface DocumentInfo {
  id: string;
  name: string;
  type: string;
  documentType: string | null;
  language: string | null;
  date: string | null;
  url: string | null;
}

// =============================================================================
// Combined Response Types
// =============================================================================

export interface ProductDetailResponse {
  instrument: InstrumentInfo;
  performance: PerformanceData | null;
  risks: RiskMetrics | null;
  exposures: ExposureData | null;
  documents: DocumentInfo[];
}

export interface PerformanceResponse {
  performance: PerformanceData;
  instrumentId: string;
  benchmarkId: string | null;
}

// =============================================================================
// UI State Types
// =============================================================================

export type PerformancePeriod = "1M" | "3M" | "6M" | "YTD" | "1Y" | "3Y" | "5Y" | "MAX";

export type ProductTab = "summary" | "performance" | "risk" | "fees" | "exposures" | "documents";
