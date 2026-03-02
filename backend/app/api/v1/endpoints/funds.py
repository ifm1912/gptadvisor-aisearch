"""Funds endpoints - featured funds and fund card data for home state."""

import random
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import CurrentUser
from app.core.config import settings
from app.core.database import get_db
from app.schemas.funds import FeaturedFundsResponse, FundCardData

router = APIRouter()


def generate_mock_sparkline(rate_3m: float | None) -> list[float]:
    """
    Generate 12 mock data points simulating 3 months of weekly data.

    The sparkline starts at 100 and ends at a value reflecting the 3-month return.
    Intermediate points have random noise to create a realistic looking chart.
    """
    if rate_3m is None:
        rate_3m = 0.0

    start = 100.0
    end = start * (1 + rate_3m)

    points = []
    for i in range(12):
        progress = i / 11
        base = start + (end - start) * progress
        # Add some noise, but less for the first and last points
        if i == 0:
            noise = 0
        elif i == 11:
            noise = 0
        else:
            noise = random.uniform(-2, 2)
        points.append(round(base + noise, 2))

    # Ensure endpoints are exact
    points[0] = round(start, 2)
    points[-1] = round(end, 2)

    return points


async def get_funds_by_ids(
    db: AsyncSession,
    fund_ids: list[str],
) -> list[FundCardData]:
    """Fetch funds by their IDs and return card data."""
    if not fund_ids:
        return []

    # Build a simple IN clause with string literals for UUIDs
    # This is safe since we control the UUID format
    quoted_ids = ", ".join([f"'{fid}'" for fid in fund_ids])

    raw_query = text(f"""
        SELECT id, name, isin, ticker, management_company_name, product_type, rate_3m
        FROM {settings.table_instruments}
        WHERE id::text IN ({quoted_ids})
    """)

    result = await db.execute(raw_query)
    rows = result.fetchall()

    # Create a mapping for ordering results by input ID order
    # Convert UUID to string for comparison
    id_to_row = {str(row.id): row for row in rows}

    funds = []
    for fid in fund_ids:
        if fid in id_to_row:
            row = id_to_row[fid]
            funds.append(
                FundCardData(
                    id=str(row.id),  # Ensure UUID is converted to string
                    name=row.name,
                    isin=row.isin,
                    ticker=row.ticker,
                    management_company_name=row.management_company_name,
                    product_type=row.product_type,
                    rate_3m=float(row.rate_3m) if row.rate_3m is not None else None,
                    sparkline_data=generate_mock_sparkline(row.rate_3m),
                )
            )

    return funds


@router.get(
    "/featured",
    response_model=FeaturedFundsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get featured/popular funds",
    description="""
    Returns the featured funds configured in the POPULAR_FUND_IDS environment variable.

    These funds are displayed on the home state before the user starts searching.
    Each fund includes sparkline data for visualization.
    """,
)
async def get_featured_funds(
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
) -> FeaturedFundsResponse:
    """Get featured funds for the home state display."""
    # Parse fund IDs from settings (UUIDs as strings)
    fund_ids_str = settings.popular_fund_ids.strip()
    if not fund_ids_str:
        return FeaturedFundsResponse(funds=[])

    fund_ids = [fid.strip() for fid in fund_ids_str.split(",") if fid.strip()]

    funds = await get_funds_by_ids(db, fund_ids)
    return FeaturedFundsResponse(funds=funds)


@router.get(
    "/by-ids",
    response_model=FeaturedFundsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get funds by IDs",
    description="""
    Returns fund card data for the specified IDs.

    Used to fetch recently viewed funds stored in the client's localStorage.
    Maximum 20 IDs per request.
    """,
)
async def get_funds_by_ids_endpoint(
    user: CurrentUser,
    ids: Annotated[
        str,
        Query(
            description="Comma-separated list of fund UUIDs (max 20)",
            examples=["d584246c-3694-4267-9a7a-a014c55c382e,394499d5-d2fc-496e-b7b7-5b0afdd24566"],
        ),
    ],
    db: AsyncSession = Depends(get_db),
) -> FeaturedFundsResponse:
    """Get funds by their IDs for recently viewed display."""
    # Parse UUIDs from comma-separated string
    fund_ids = [fid.strip() for fid in ids.split(",") if fid.strip()]

    # Limit to 20 IDs
    fund_ids = fund_ids[:20]

    if not fund_ids:
        return FeaturedFundsResponse(funds=[])

    funds = await get_funds_by_ids(db, fund_ids)
    return FeaturedFundsResponse(funds=funds)
