"""Schemas for fund card display (Home State feature)."""

from pydantic import BaseModel, Field


class FundCardData(BaseModel):
    """Data for displaying a fund card in the home state."""

    id: str  # UUID string
    name: str
    isin: str | None = None
    ticker: str | None = None
    management_company_name: str | None = None
    product_type: str | None = None
    rate_3m: float | None = None
    sparkline_data: list[float] = Field(default_factory=list)

    model_config = {"populate_by_name": True}


class FeaturedFundsResponse(BaseModel):
    """Response for featured/popular funds endpoint."""

    funds: list[FundCardData]


class FundsByIdsRequest(BaseModel):
    """Request schema for fetching funds by IDs."""

    ids: list[str] = Field(..., min_length=1, max_length=20)  # UUID strings
