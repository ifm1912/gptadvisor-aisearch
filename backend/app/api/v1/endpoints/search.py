"""Search endpoints - natural language and structured search."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas import (
    SearchNLRequest,
    SearchNLResponse,
    SearchStructuredRequest,
    SearchStructuredResponse,
)
from app.services import search_service

router = APIRouter()


@router.post(
    "/nl",
    response_model=SearchNLResponse,
    status_code=status.HTTP_200_OK,
    summary="Natural language search",
    description="""
    Search for instruments using natural language.

    Uses an AI agent (LangGraph) to interpret the query and generate
    a structured QuerySpec. Returns results with AI explanation and
    follow-up suggestions.

    **Rate limited**: Max 10 requests/minute per IP.
    """,
)
async def search_natural_language(
    request: SearchNLRequest,
    db: AsyncSession = Depends(get_db),
) -> SearchNLResponse:
    """
    Execute a natural language search.

    The AI agent will:
    1. Interpret the query
    2. Generate appropriate filters
    3. Execute the search
    4. Provide explanation and suggestions
    """
    return await search_service.search_nl(
        db=db,
        query=request.query,
        page=request.page,
        page_size=request.page_size,
    )


@router.post(
    "/structured",
    response_model=SearchStructuredResponse,
    status_code=status.HTTP_200_OK,
    summary="Structured search",
    description="""
    Search for instruments using a structured QuerySpec.

    Use this endpoint for:
    - Pagination (changing pages)
    - Sorting (clicking column headers)
    - Adding/removing filters from the UI

    Does NOT use AI - direct query execution.
    """,
)
async def search_structured(
    request: SearchStructuredRequest,
    db: AsyncSession = Depends(get_db),
) -> SearchStructuredResponse:
    """Execute a structured search using QuerySpec."""
    return await search_service.search_structured(
        db=db,
        query_spec=request.query_spec,
    )
