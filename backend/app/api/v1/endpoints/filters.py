"""Filter endpoints - categories and exposure options."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas import ExposureOptionsResponse, ExposureType, FilterCategoriesResponse
from app.services import schema_service

router = APIRouter()


@router.get(
    "/categories",
    response_model=FilterCategoriesResponse,
    status_code=status.HTTP_200_OK,
    summary="Get filter categories",
    description="""
    Get the structure of filter categories for the advanced filters modal.

    Returns a tree of categories with:
    - Category metadata (id, label, icon)
    - Filter definitions (column, operators, options)
    - Nested subcategories (for exposures)
    """,
)
async def get_filter_categories() -> FilterCategoriesResponse:
    """Get filter categories for the UI."""
    return schema_service.get_filter_categories()


@router.get(
    "/exposure-options",
    response_model=ExposureOptionsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get exposure options",
    description="""
    Get available options for a specific exposure type.

    Query the database to find all unique exposure_subtypes
    for the given type, with counts of instruments having each.

    Useful for populating dropdowns in the filter UI.
    """,
)
async def get_exposure_options(
    type: ExposureType = Query(
        ...,
        description="Exposure type to get options for",
        examples=["countries", "equitysector"],
    ),
    db: AsyncSession = Depends(get_db),
) -> ExposureOptionsResponse:
    """Get available options for an exposure type."""
    # ExposureType is a Literal type - FastAPI/Pydantic validates automatically
    return await schema_service.get_exposure_options(db=db, exposure_type=type)
