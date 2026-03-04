"""Product endpoints - fund/instrument detail data."""

import json
import logging
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.dependencies import CurrentUser

from app.core.config import settings
from app.core.exceptions import ExternalAPIError
from app.schemas.product import (
    AccumulatedMetrics,
    DocumentInfo,
    ExposureData,
    ExposureItem,
    InstrumentInfo,
    PerformanceData,
    PerformancePoint,
    PerformanceResponse,
    PeriodMetric,
    ProductDetailResponse,
    RiskMetrics,
    YearlyReturn,
)
from app.services.brand_service import brand_service
from app.services.gptadvisor_api_service import gptadvisor_api_service
from app.services.translation_service import translation_service

logger = logging.getLogger(__name__)

# Load instrument overrides (manual patches for missing API data)
_OVERRIDES_PATH = Path(__file__).resolve().parents[4] / "data" / "instrument_overrides.json"
_instrument_overrides: dict[str, dict[str, Any]] = {}
if _OVERRIDES_PATH.exists():
    with open(_OVERRIDES_PATH) as f:
        _raw = json.load(f)
        _instrument_overrides = {k: v for k, v in _raw.items() if not k.startswith("_")}


def _apply_overrides(instrument: InstrumentInfo) -> InstrumentInfo:
    """Fill null fields from instrument_overrides.json (does not overwrite existing data)."""
    overrides = _instrument_overrides.get(instrument.id)
    if not overrides:
        return instrument
    updates = {
        k: v for k, v in overrides.items()
        if k != "name" and hasattr(instrument, k) and getattr(instrument, k) is None
    }
    if updates:
        logger.debug(f"Applying overrides for {instrument.id}: {list(updates.keys())}")
        return instrument.model_copy(update=updates)
    return instrument


router = APIRouter()


def transform_instrument(data: dict[str, Any]) -> InstrumentInfo:
    """Transform raw instrument API response to schema."""
    # Handle nested currency object: {'code': 'EUR', 'name': 'Euro'} -> 'EUR'
    currency_raw = data.get("currency")
    currency = currency_raw.get("code") if isinstance(currency_raw, dict) else currency_raw

    # Handle nested nav object: {'value': 593.13, 'variation': ..., 'date': ...} -> 593.13
    nav_raw = data.get("nav")
    if isinstance(nav_raw, dict):
        nav = nav_raw.get("value")
        nav_date = nav_raw.get("date")
    else:
        nav = nav_raw
        nav_date = data.get("navDate") or data.get("nav_date")

    # Handle nested managementCompany object: {'name': 'Santander'} -> 'Santander'
    mgmt_company_raw = data.get("managementCompany")
    management_company = (
        mgmt_company_raw.get("name")
        if isinstance(mgmt_company_raw, dict)
        else data.get("managementCompanyName") or data.get("management_company_name")
    )

    # Handle benchmarks array: [{'id': '...', 'name': '...'}] -> id, name
    benchmarks = data.get("benchmarks", [])
    benchmark_id = None
    benchmark_name = None
    if isinstance(benchmarks, list) and benchmarks:
        benchmark_id = benchmarks[0].get("id")
        benchmark_name = benchmarks[0].get("name")
    else:
        benchmark_id = data.get("benchmarkId") or data.get("benchmark_id")
        benchmark_name = data.get("benchmarkName") or data.get("benchmark_name")

    # Handle category array for asset_type and geography
    categories = data.get("category", [])
    asset_type = None
    geography = None
    for cat in categories:
        if isinstance(cat, dict):
            cat_type = cat.get("type")
            cat_name = cat.get("name")
            if cat_type == "asset_type" and not asset_type:
                asset_type = cat_name
            elif cat_type == "geography" and not geography:
                geography = cat_name

    # Fallback to direct fields if not in categories
    if not asset_type:
        asset_type = data.get("assetType") or data.get("asset_type")
    if not geography:
        geography = data.get("geography")

    # Handle nested fees object
    fees = data.get("fees", {})
    total_expense_ratio = _extract_fee_value(fees.get("totalExpenseRatio")) or data.get("totalExpenseRatio")
    ongoing_charges = _extract_fee_value(fees.get("ongoingCharges")) or data.get("ongoingCharges")
    max_entry_charge = _extract_fee_value(fees.get("subscriptionMaxFee")) or data.get("maxEntryCharge")
    max_exit_charge = _extract_fee_value(fees.get("redemptionMaxFee")) or data.get("maxExitCharge")
    max_annual_charge = _extract_fee_value(fees.get("managementMaxFee")) or data.get("maxAnnualCharge")
    performance_fee = _extract_fee_value(fees.get("performanceFee")) or data.get("performanceFee")

    # SRI risk from srri field
    sri_risk = data.get("srri") or data.get("sriRisk") or data.get("sri_risk")

    # Description/investment objective
    description = (
        data.get("description")
        or data.get("investmentObjective")
        or data.get("investment_objective")
        or data.get("objective")
    )

    return InstrumentInfo(
        id=str(data.get("id", "")),
        name=data.get("name", ""),
        isin=data.get("isin"),
        ticker=data.get("ticker"),
        currency=currency,
        asset_type=asset_type,
        management_company_name=management_company,
        benchmark_id=benchmark_id,
        benchmark_name=benchmark_name,
        inception_date=data.get("inceptionDate") or data.get("inception_date"),
        legal_structure=data.get("legalStructure") or data.get("legal_structure"),
        domicile=data.get("domicile"),
        geography=geography,
        focus_list=data.get("focusList") or data.get("focus_list"),
        sri_risk=sri_risk,
        description=description,
        nav=nav,
        nav_date=nav_date,
        ytd_rate_of_return=data.get("ytdRateOfReturn") or data.get("ytd_rate_of_return"),
        rate_1y=data.get("rate1Y") or data.get("rate_1y"),
        rate_3ya=data.get("rate3Ya") or data.get("rate_3ya"),
        rate_5ya=data.get("rate5Ya") or data.get("rate_5ya"),
        total_expense_ratio=total_expense_ratio,
        ongoing_charges=ongoing_charges,
        max_entry_charge=max_entry_charge,
        max_exit_charge=max_exit_charge,
        max_annual_charge=max_annual_charge,
        performance_fee=performance_fee,
        morningstar_category=data.get("morningstarCategory") or data.get("morningstar_category"),
        sfdr_classification=data.get("sfdrClassification") or data.get("sfdr_classification"),
        fund_size=data.get("fundSize") or data.get("fund_size") or data.get("netAsset") or data.get("fundNetAsset"),
        fund_size_date=data.get("fundSizeDate") or data.get("fund_size_date"),
        product_type=data.get("productType") or data.get("product_type"),
    )


def _extract_fee_value(fee_obj: dict[str, Any] | float | None) -> float | None:
    """Extract numeric value from fee object or return as-is if already numeric."""
    if fee_obj is None:
        return None
    if isinstance(fee_obj, dict):
        return fee_obj.get("value")
    return fee_obj


def _merge_fund_benchmark_series(
    fund_series: list[dict[str, Any]],
    benchmark_series: list[dict[str, Any]],
) -> list[PerformancePoint]:
    """
    Merge fund and benchmark time series by date.

    Uses fund dates as the primary timeline.

    Args:
        fund_series: List of {date, value} dicts for the fund
        benchmark_series: List of {date, value} dicts for the benchmark

    Returns:
        List of PerformancePoint with both value and benchmark
    """
    # Case: no fund data
    if not fund_series:
        return []

    # Case: no benchmark data
    if not benchmark_series:
        return [
            PerformancePoint(
                date=point.get("date", ""),
                value=point.get("value", 0),
                benchmark=None,
            )
            for point in fund_series
        ]

    # Build benchmark lookup by date for O(1) access
    benchmark_by_date: dict[str, float] = {}
    for point in benchmark_series:
        date_str = point.get("date", "")
        value = point.get("value")
        if date_str and value is not None:
            benchmark_by_date[date_str] = value

    # Merge using fund dates as reference
    merged: list[PerformancePoint] = []
    for point in fund_series:
        date_str = point.get("date", "")
        fund_value = point.get("value")

        if fund_value is None:
            continue

        merged.append(PerformancePoint(
            date=date_str,
            value=fund_value,
            benchmark=benchmark_by_date.get(date_str),
        ))

    return merged


def transform_performance(
    data: dict[str, Any],
    instrument_id: str | None = None,
    benchmark_id: str | None = None,
) -> PerformanceData:
    """
    Transform raw performance API response to schema.

    The API may return data in different formats:
    1. Direct format: { fundAccumulated: {...}, benchmarkAccumulated: {...}, ... }
    2. Metrics format: { metrics: { "instrument_id": { accumulated: {...}, series: [...] }, "benchmark_id": {...} } }

    Args:
        data: Raw API response
        instrument_id: Main instrument UUID (to identify fund vs benchmark in metrics)
        benchmark_id: Benchmark UUID (to identify benchmark metrics)
    """
    metrics = data.get("metrics", {})

    # The performance array contains mixed data from all instruments.
    # Each point has {date, value, product} where 'product' is the instrument ID.
    raw_performance = data.get("performance") or data.get("series", [])

    # === Separate fund and benchmark series by product ID ===
    fund_series_raw: list[dict] = []
    benchmark_series_raw: list[dict] = []

    for point in raw_performance:
        product_id = point.get("product")
        if product_id == instrument_id:
            fund_series_raw.append(point)
        elif product_id == benchmark_id:
            benchmark_series_raw.append(point)
        elif not instrument_id:
            # If no instrument_id specified, treat first encountered as fund
            fund_series_raw.append(point)

    # === Merge series by date ===
    series = _merge_fund_benchmark_series(fund_series_raw, benchmark_series_raw)

    # Try to extract accumulated metrics from 'metrics' object (per-instrument format)
    fund_acc_raw = None
    bench_acc_raw = None

    if metrics and instrument_id:
        # New format: metrics keyed by instrument ID
        for inst_id, inst_metrics in metrics.items():
            if isinstance(inst_metrics, dict):
                if inst_id == benchmark_id:
                    bench_acc_raw = inst_metrics.get("accumulated", {})
                elif inst_id == instrument_id:
                    fund_acc_raw = inst_metrics.get("accumulated", {})
                else:
                    # First non-benchmark instrument is the fund
                    if not fund_acc_raw:
                        fund_acc_raw = inst_metrics.get("accumulated", {})

    # Fallback to direct format if metrics format didn't provide data
    if not fund_acc_raw:
        fund_acc_raw = data.get("fundAccumulated") or data.get("accumulated", {})
    if not bench_acc_raw:
        bench_acc_raw = data.get("benchmarkAccumulated", {})

    def build_accumulated(raw: dict) -> AccumulatedMetrics | None:
        """Build AccumulatedMetrics from raw dict, trying multiple key variants."""
        if not raw:
            return None
        return AccumulatedMetrics(
            mtd=raw.get("MTD"),
            m3=raw.get("M3"),
            m6=raw.get("M6"),
            ytd=raw.get("YTD"),
            y1=raw.get("Y1") or raw.get("1Y"),
            # Annualized returns: API uses YA3/YA5/YA10 format
            y3a=raw.get("YA3") or raw.get("Y3A") or raw.get("Y3"),
            y5a=raw.get("YA5") or raw.get("Y5A") or raw.get("Y5"),
            y10a=raw.get("YA10") or raw.get("Y10A") or raw.get("Y10"),
            selected_period=raw.get("selectedPeriod"),
        )

    fund_accumulated = build_accumulated(fund_acc_raw)
    benchmark_accumulated = build_accumulated(bench_acc_raw)

    # Transform yearly returns
    yearly_returns = []
    raw_yearly = data.get("yearlyReturns") or data.get("years", [])
    for yr in raw_yearly:
        yearly_returns.append(YearlyReturn(
            year=str(yr.get("year", "")),
            fund=yr.get("fund") or yr.get("value"),
            benchmark=yr.get("benchmark"),
        ))

    return PerformanceData(
        series=series,
        fund_accumulated=fund_accumulated,
        benchmark_accumulated=benchmark_accumulated,
        yearly_returns=yearly_returns,
    )


def transform_period_metric(data: dict[str, Any] | None) -> PeriodMetric | None:
    """Transform a period metric dict to schema."""
    if not data:
        return None
    return PeriodMetric(
        y1=data.get("Y1") or data.get("1Y"),
        y3=data.get("Y3") or data.get("3Y"),
        y5=data.get("Y5") or data.get("5Y"),
        y10=data.get("Y10") or data.get("10Y"),
    )


def transform_risks(data: dict[str, Any]) -> RiskMetrics:
    """Transform raw risk API response to schema."""
    return RiskMetrics(
        standard_deviation=transform_period_metric(data.get("standardDeviation")),
        downside_deviation=transform_period_metric(data.get("downsideDeviation")),
        max_drawdown=transform_period_metric(data.get("maxDrawdown")),
        sharpe_ratio=transform_period_metric(data.get("sharpeRatio")),
        sortino_ratio=transform_period_metric(data.get("sortinoRatio")),
        treynor_ratio=transform_period_metric(data.get("treynorRatio")),
        alpha=transform_period_metric(data.get("alpha")),
        beta=transform_period_metric(data.get("beta")),
        r_squared=transform_period_metric(data.get("rSquared") or data.get("r2")),
        correlation=transform_period_metric(data.get("correlation")),
        var_95=transform_period_metric(data.get("var95") or data.get("VaR95")),
        tracking_error=transform_period_metric(data.get("trackingError")),
        information_ratio=transform_period_metric(data.get("informationRatio")),
    )


def transform_exposure_list(items: list[dict[str, Any]] | None) -> list[ExposureItem]:
    """Transform a list of exposure items."""
    if not items:
        return []
    return [
        ExposureItem(
            name=item.get("name", ""),
            weight=item.get("weight", 0),
            code=item.get("code"),
        )
        for item in items
    ]


def transform_exposure(data: dict[str, Any]) -> ExposureData:
    """Transform raw exposure API response to schema."""
    # API returns data inside 'exposures' object
    exposures = data.get("exposures", data)

    return ExposureData(
        country=transform_exposure_list(exposures.get("country")),
        equity_sector=transform_exposure_list(exposures.get("equitySector") or exposures.get("sector")),
        bond_sector=transform_exposure_list(exposures.get("bondSector")),
        maturity=transform_exposure_list(exposures.get("maturity")),
        credit_quality=transform_exposure_list(exposures.get("creditQuality") or exposures.get("creditRating")),
        market_cap=transform_exposure_list(exposures.get("marketCap")),
        asset_class=transform_exposure_list(exposures.get("assetClass") or exposures.get("assetType")),
        currency=transform_exposure_list(exposures.get("currency")),
        top10_positions=transform_exposure_list(exposures.get("topTenPositions") or exposures.get("top10Positions") or exposures.get("top10")),
    )


def _build_document_download_url(relative_url: str) -> str:
    """Build a full download URL using the FundInfo direct URL."""
    base = settings.fund_info_base_url.rstrip("/")
    path = relative_url if relative_url.startswith("/") else f"/{relative_url}"
    return f"{base}{path}"


# Mapping from API doc type IDs to human-readable Spanish names
_DOC_TYPE_NAMES: dict[str, str] = {
    "KID": "Documento de Datos Fundamentales (KID)",
    "MR": "Informe mensual",
    "MC": "Informe comercial",
    "BRO": "Folleto",
    "SP": "Informe semestral",
}


def transform_documents(data: dict[str, Any]) -> list[DocumentInfo]:
    """
    Transform raw documents API response to schema.

    The API returns:
    {
      "status": 1, "message": "Success",
      "data": [{
        "document": {"name": "...", "type": {"id": "KID", "name": "..."}, "date": "..."},
        "url": "/document/...",
        "lang": "EN",
        "filesize": "...",
        "country": "..."
      }]
    }
    """
    # New format: data[] array with nested document objects
    docs_raw = data.get("data", [])

    if docs_raw and isinstance(docs_raw, list):
        result = []
        for item in docs_raw:
            doc = item.get("document", {})
            doc_type_obj = doc.get("type", {})

            # Type can be {"id": "KID", "name": "..."} or a string
            if isinstance(doc_type_obj, dict):
                doc_type_id = doc_type_obj.get("id", "")
                doc_type_name = doc_type_obj.get("name", "")
            else:
                doc_type_id = str(doc_type_obj)
                doc_type_name = ""

            # Use our mapping for a consistent Spanish display name
            doc_type_name = _DOC_TYPE_NAMES.get(doc_type_id, doc_type_name or doc_type_id)

            # Build full download URL from relative path
            raw_url = item.get("url", "")
            url = _build_document_download_url(raw_url) if raw_url else None

            result.append(DocumentInfo(
                id=doc.get("name", ""),
                name=doc_type_name or doc_type_id,
                type=doc_type_id.lower(),
                document_type=doc_type_id.lower(),
                language=item.get("lang"),
                date=doc.get("date"),
                url=url,
            ))
        return result

    # Fallback: old flat format
    docs = data.get("documents", [])
    if not docs and isinstance(data, list):
        docs = data

    return [
        DocumentInfo(
            id=str(doc.get("id", "")),
            name=doc.get("name", ""),
            type=doc.get("type", ""),
            document_type=doc.get("documentType"),
            language=doc.get("language"),
            date=doc.get("date"),
            url=doc.get("url"),
        )
        for doc in docs
    ]


@router.get(
    "/{instrument_id}",
    response_model=ProductDetailResponse,
    status_code=status.HTTP_200_OK,
    summary="Get complete product detail",
    description="""
    Returns complete product detail for the fund/instrument.

    Makes parallel calls to GPTAdvisor Data API to fetch:
    - Instrument basic info
    - Performance data (5 year default)
    - Risk metrics
    - Exposure/holdings data
    - Documents

    Returns combined data for the product detail modal.
    """,
)
async def get_product_detail(
    instrument_id: str,
    user: CurrentUser,
) -> ProductDetailResponse:
    """Get complete product detail for the modal."""
    try:
        logger.info(f"Fetching product detail: {instrument_id}")

        # Fetch all data from GPTAdvisor API
        raw_data = await gptadvisor_api_service.get_full_product_detail(instrument_id)

        # Transform responses to our schema
        instrument = transform_instrument(raw_data.get("instrument", {}))
        instrument = _apply_overrides(instrument)

        # Get benchmark ID for proper performance transformation
        benchmark_id = instrument.benchmark_id

        raw_performance = raw_data.get("performance")
        performance = transform_performance(
            raw_performance,
            instrument_id=instrument_id,
            benchmark_id=benchmark_id,
        ) if raw_performance else None

        # Populate KPIs from performance accumulated data if not available in instrument
        if performance and performance.fund_accumulated:
            acc = performance.fund_accumulated
            kpi_mapping = {
                "ytd_rate_of_return": acc.ytd,
                "rate_1y": acc.y1,
                "rate_3ya": acc.y3a,
                "rate_5ya": acc.y5a,
            }
            updates = {
                k: v for k, v in kpi_mapping.items()
                if v is not None and getattr(instrument, k) is None
            }
            if updates:
                instrument = instrument.model_copy(update=updates)

        # Translate description only when the active language is not English
        profile_lang = brand_service.get_active_profile().get("lang", "es")
        if instrument.description and profile_lang != "en":
            translated = await translation_service.translate_to_spanish(
                instrument.description, cache_key=instrument_id
            )
            if translated != instrument.description:
                instrument = instrument.model_copy(update={"description": translated})

        raw_risks = raw_data.get("risks")
        raw_exposure = raw_data.get("exposure")
        risks = transform_risks(raw_risks) if raw_risks else None
        exposures = transform_exposure(raw_exposure) if raw_exposure else None
        documents = transform_documents(raw_data.get("documents", {}))

        return ProductDetailResponse(
            instrument=instrument,
            performance=performance,
            risks=risks,
            exposures=exposures,
            documents=documents,
        )

    except ExternalAPIError:
        raise
    except Exception as e:
        logger.error(f"Error fetching product detail: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching product detail: {str(e)}",
        )


@router.get(
    "/{instrument_id}/performance",
    response_model=PerformanceResponse,
    status_code=status.HTTP_200_OK,
    summary="Get performance data with date range",
    description="""
    Returns performance data for the instrument with optional date range.

    Used when changing the chart period in the product detail modal.
    Default range is 5 years if not specified.
    """,
)
async def get_product_performance(
    instrument_id: str,
    user: CurrentUser,
    start_date: str | None = Query(
        None,
        alias="startDate",
        description="Start date in YYYY-MM-DD format",
    ),
    end_date: str | None = Query(
        None,
        alias="endDate",
        description="End date in YYYY-MM-DD format",
    ),
) -> PerformanceResponse:
    """Get performance data for a specific date range."""
    try:
        logger.info(f"Fetching performance: {instrument_id} ({start_date} to {end_date})")

        # First get instrument to find benchmark ID
        instrument_data = await gptadvisor_api_service.get_instrument(instrument_id)
        if not instrument_data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Instrument not found: {instrument_id}",
            )

        # Get benchmark ID - check benchmarks[] array first
        benchmarks = instrument_data.get("benchmarks", [])
        if isinstance(benchmarks, list) and benchmarks:
            benchmark_id = benchmarks[0].get("id")
        else:
            benchmark_id = instrument_data.get("benchmarkId") or instrument_data.get("benchmark_id")

        # Build instrument list
        instrument_ids = [instrument_id]
        if benchmark_id:
            instrument_ids.append(benchmark_id)

        # Fetch performance
        raw_performance = await gptadvisor_api_service.get_performance(
            instrument_ids,
            start_date=start_date,
            end_date=end_date,
        )

        performance = transform_performance(
            raw_performance,
            instrument_id=instrument_id,
            benchmark_id=benchmark_id,
        )

        return PerformanceResponse(
            performance=performance,
            instrument_id=instrument_id,
            benchmark_id=benchmark_id,
        )

    except HTTPException:
        raise
    except ExternalAPIError:
        raise
    except Exception as e:
        logger.error(f"Error fetching performance: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching performance: {str(e)}",
        )


@router.get(
    "/{instrument_id}/documents",
    response_model=list[DocumentInfo],
    status_code=status.HTTP_200_OK,
    summary="Get fund documents",
    description="Returns list of documents available for the fund.",
)
async def get_product_documents(
    instrument_id: str,
    user: CurrentUser,
) -> list[DocumentInfo]:
    """Get documents for a fund."""
    try:
        logger.info(f"Fetching documents: {instrument_id}")

        raw_documents = await gptadvisor_api_service.get_documents(instrument_id)
        return transform_documents(raw_documents)

    except ExternalAPIError:
        raise
    except Exception as e:
        logger.error(f"Error fetching documents: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching documents: {str(e)}",
        )
