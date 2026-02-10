"""Filter endpoints - categories and exposure options."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import CurrentUser
from app.core.database import get_db
from app.schemas import (
    ColumnOptionsResponse,
    ExposureOptionsResponse,
    ExposureType,
    FilterCategoriesResponse,
    TextSearchResponse,
)
from app.services.schema_service import schema_service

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
async def get_filter_categories(user: CurrentUser) -> FilterCategoriesResponse:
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
    user: CurrentUser,
    type: ExposureType = Query(
        ...,
        description="Exposure type to get options for",
        examples=["country", "equitySector"],
    ),
    db: AsyncSession = Depends(get_db),
) -> ExposureOptionsResponse:
    """Get available options for an exposure type."""
    # ExposureType is a Literal type - FastAPI/Pydantic validates automatically
    return await schema_service.get_exposure_options(db=db, exposure_type=type)


@router.get(
    "/column-options",
    response_model=ColumnOptionsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get column options",
    description="""
    Get unique values for a categorical column from the database.

    Only works for columns with categorical data type.
    Returns up to 100 unique values with their counts.

    Useful for populating dropdown filters in the UI.
    """,
)
async def get_column_options(
    user: CurrentUser,
    column: str = Query(
        ...,
        description="Column name to get options for",
        examples=["asset_type", "geography", "currency"],
    ),
    db: AsyncSession = Depends(get_db),
) -> ColumnOptionsResponse:
    """Get unique values for a categorical column."""
    try:
        return await schema_service.get_column_options(db=db, column=column)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.get(
    "/text-options",
    response_model=ColumnOptionsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get text column options",
    description="""
    Get unique values for a TEXT column from the database (no filter).

    Only works for columns that support fuzzy text search:
    - name
    - management_company_name
    - focus_list
    - equity_issuer_description

    Returns values ordered alphabetically.
    Useful for populating initial dropdown options before user types.
    """,
)
async def get_text_column_options(
    user: CurrentUser,
    column: str = Query(
        ...,
        description="Column name to get options for",
        examples=["management_company_name"],
    ),
    limit: int = Query(
        default=100,
        ge=1,
        le=500,
        description="Maximum number of results",
    ),
    db: AsyncSession = Depends(get_db),
) -> ColumnOptionsResponse:
    """Get unique values for a text column."""
    try:
        return await schema_service.get_text_column_options(
            db=db,
            column=column,
            limit=limit,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.get(
    "/search-text",
    response_model=TextSearchResponse,
    status_code=status.HTTP_200_OK,
    summary="Search text column values",
    description="""
    Search unique values in a TEXT column using ILIKE pattern matching.

    Only works for columns that support fuzzy text search:
    - name
    - management_company_name
    - focus_list
    - equity_issuer_description

    Returns matching values ordered by frequency (most common first).
    Useful for implementing autocomplete/typeahead in the UI.
    Minimum 1 character required.
    """,
)
async def search_text_column(
    user: CurrentUser,
    column: str = Query(
        ...,
        description="Column name to search",
        examples=["management_company_name"],
    ),
    q: str = Query(
        ...,
        min_length=1,
        description="Search query (min 1 character)",
        examples=["black"],
    ),
    limit: int = Query(
        default=20,
        ge=1,
        le=50,
        description="Maximum number of results",
    ),
    db: AsyncSession = Depends(get_db),
) -> TextSearchResponse:
    """Search unique values in a text column."""
    try:
        return await schema_service.search_text_column(
            db=db,
            column=column,
            query=q,
            limit=limit,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
