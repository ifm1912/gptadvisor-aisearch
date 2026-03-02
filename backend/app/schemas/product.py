"""Product detail schemas for fund/instrument data."""

from pydantic import BaseModel, Field


# =============================================================================
# Instrument/Basic Info Schemas
# =============================================================================


class InstrumentInfo(BaseModel):
    """Basic instrument information."""

    id: str
    name: str
    isin: str | None = None
    ticker: str | None = None
    currency: str | None = None
    asset_type: str | None = Field(None, alias="assetType")
    management_company_name: str | None = Field(None, alias="managementCompanyName")
    benchmark_id: str | None = Field(None, alias="benchmarkId")
    benchmark_name: str | None = Field(None, alias="benchmarkName")
    inception_date: str | None = Field(None, alias="inceptionDate")
    legal_structure: str | None = Field(None, alias="legalStructure")
    domicile: str | None = Field(None, alias="domicile")
    geography: str | None = None
    focus_list: str | None = Field(None, alias="focusList")
    sri_risk: int | None = Field(None, alias="sriRisk")
    description: str | None = Field(None, description="Fund description/investment objective")

    # Key metrics for header display
    nav: float | None = None
    nav_date: str | None = Field(None, alias="navDate")
    ytd_rate_of_return: float | None = Field(None, alias="ytdRateOfReturn")
    rate_1y: float | None = Field(None, alias="rate1Y")
    rate_3ya: float | None = Field(None, alias="rate3Ya")
    rate_5ya: float | None = Field(None, alias="rate5Ya")
    total_expense_ratio: float | None = Field(None, alias="totalExpenseRatio")
    ongoing_charges: float | None = Field(None, alias="ongoingCharges")

    # Fee details
    max_entry_charge: float | None = Field(None, alias="maxEntryCharge")
    max_exit_charge: float | None = Field(None, alias="maxExitCharge")
    max_annual_charge: float | None = Field(None, alias="maxAnnualCharge")
    performance_fee: float | None = Field(None, alias="performanceFee")

    # Additional metadata
    morningstar_category: str | None = Field(None, alias="morningstarCategory")
    sfdr_classification: str | None = Field(None, alias="sfdrClassification")
    fund_size: float | None = Field(None, alias="fundSize")
    fund_size_date: str | None = Field(None, alias="fundSizeDate")
    product_type: str | None = Field(None, alias="productType")

    model_config = {"populate_by_name": True}


# =============================================================================
# Performance Schemas
# =============================================================================


class PerformancePoint(BaseModel):
    """Single data point in performance time series."""

    date: str
    value: float
    benchmark: float | None = None


class AccumulatedMetrics(BaseModel):
    """Accumulated return metrics for different periods."""

    mtd: float | None = Field(None, alias="MTD")
    m3: float | None = Field(None, alias="M3")
    m6: float | None = Field(None, alias="M6")
    ytd: float | None = Field(None, alias="YTD")
    y1: float | None = Field(None, alias="Y1")
    y3a: float | None = Field(None, alias="Y3A")  # Annualized
    y5a: float | None = Field(None, alias="Y5A")  # Annualized
    y10a: float | None = Field(None, alias="Y10A")  # Annualized
    selected_period: float | None = Field(None, alias="selectedPeriod")

    model_config = {"populate_by_name": True}


class YearlyReturn(BaseModel):
    """Return for a specific calendar year."""

    year: str
    fund: float | None = None
    benchmark: float | None = None


class PerformanceData(BaseModel):
    """Performance data including time series and metrics."""

    series: list[PerformancePoint] = Field(default_factory=list)
    fund_accumulated: AccumulatedMetrics | None = Field(None, alias="fundAccumulated")
    benchmark_accumulated: AccumulatedMetrics | None = Field(None, alias="benchmarkAccumulated")
    yearly_returns: list[YearlyReturn] = Field(default_factory=list, alias="yearlyReturns")

    model_config = {"populate_by_name": True}


# =============================================================================
# Risk Schemas
# =============================================================================


class PeriodMetric(BaseModel):
    """Metric value for different time periods."""

    y1: float | None = Field(None, alias="Y1")
    y3: float | None = Field(None, alias="Y3")
    y5: float | None = Field(None, alias="Y5")
    y10: float | None = Field(None, alias="Y10")

    model_config = {"populate_by_name": True}


class RiskMetrics(BaseModel):
    """Risk metrics for an instrument."""

    # Volatility
    standard_deviation: PeriodMetric | None = Field(None, alias="standardDeviation")
    downside_deviation: PeriodMetric | None = Field(None, alias="downsideDeviation")

    # Drawdown
    max_drawdown: PeriodMetric | None = Field(None, alias="maxDrawdown")

    # Risk-adjusted returns
    sharpe_ratio: PeriodMetric | None = Field(None, alias="sharpeRatio")
    sortino_ratio: PeriodMetric | None = Field(None, alias="sortinoRatio")
    treynor_ratio: PeriodMetric | None = Field(None, alias="treynorRatio")

    # Alpha/Beta
    alpha: PeriodMetric | None = None
    beta: PeriodMetric | None = None

    # Correlation
    r_squared: PeriodMetric | None = Field(None, alias="rSquared")
    correlation: PeriodMetric | None = None

    # Additional
    var_95: PeriodMetric | None = Field(None, alias="var95")
    tracking_error: PeriodMetric | None = Field(None, alias="trackingError")
    information_ratio: PeriodMetric | None = Field(None, alias="informationRatio")

    model_config = {"populate_by_name": True}


# =============================================================================
# Exposure Schemas
# =============================================================================


class ExposureItem(BaseModel):
    """Single exposure item with name and weight."""

    name: str
    weight: float = Field(description="Weight as decimal (0.45 = 45%)")
    code: str | None = None


class ExposureData(BaseModel):
    """All exposure/holdings data for an instrument."""

    country: list[ExposureItem] = Field(default_factory=list)
    equity_sector: list[ExposureItem] = Field(default_factory=list, alias="equitySector")
    bond_sector: list[ExposureItem] = Field(default_factory=list, alias="bondSector")
    maturity: list[ExposureItem] = Field(default_factory=list)
    credit_quality: list[ExposureItem] = Field(default_factory=list, alias="creditQuality")
    market_cap: list[ExposureItem] = Field(default_factory=list, alias="marketCap")
    asset_class: list[ExposureItem] = Field(default_factory=list, alias="assetClass")
    currency: list[ExposureItem] = Field(default_factory=list)
    top10_positions: list[ExposureItem] = Field(default_factory=list, alias="top10Positions")

    model_config = {"populate_by_name": True}


# =============================================================================
# Document Schemas
# =============================================================================


class DocumentInfo(BaseModel):
    """Information about a fund document."""

    id: str
    name: str
    type: str
    document_type: str | None = Field(None, alias="documentType")
    language: str | None = None
    date: str | None = None
    url: str | None = None

    model_config = {"populate_by_name": True}


# =============================================================================
# Combined Response Schemas
# =============================================================================


class ProductDetailResponse(BaseModel):
    """
    Complete product detail response.

    Combines data from multiple API calls into a single response
    for the frontend product detail modal.
    """

    instrument: InstrumentInfo
    performance: PerformanceData | None = None
    risks: RiskMetrics | None = None
    exposures: ExposureData | None = None
    documents: list[DocumentInfo] = Field(default_factory=list)

    model_config = {"populate_by_name": True}


class PerformanceRequest(BaseModel):
    """Request for performance data with date range."""

    start_date: str | None = Field(None, alias="startDate", description="ISO date YYYY-MM-DD")
    end_date: str | None = Field(None, alias="endDate", description="ISO date YYYY-MM-DD")

    model_config = {"populate_by_name": True}


class PerformanceResponse(BaseModel):
    """Response for performance-only endpoint."""

    performance: PerformanceData
    instrument_id: str = Field(alias="instrumentId")
    benchmark_id: str | None = Field(None, alias="benchmarkId")

    model_config = {"populate_by_name": True}
