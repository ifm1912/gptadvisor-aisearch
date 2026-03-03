"""Search endpoints - natural language, structured, and quick text search."""

import json

from fastapi import APIRouter, Depends, Query, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import CurrentUser
from app.core.config import settings
from app.core.database import get_db
from app.core.rate_limit import limiter
from app.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    QuickSearchResponse,
    SearchNLRequest,
    SearchNLResponse,
    SearchStructuredRequest,
    SearchStructuredResponse,
)
from app.services.brand_service import brand_service
from app.services.search_service import search_service


_VALID_LANGS = {"es", "en"}


def _resolve_lang(request_lang: str | None) -> str:
    """Resolve effective language: request > brand profile > 'es'."""
    if request_lang:
        return request_lang
    profile_lang = brand_service.get_active_profile().get("lang")
    return profile_lang if profile_lang in _VALID_LANGS else "es"

router = APIRouter()


# Note: AsyncSession and get_db are used by both /nl and /structured endpoints


@router.post(
    "/nl",
    response_model=SearchNLResponse,
    status_code=status.HTTP_200_OK,
    summary="Natural language to QuerySpec",
    description="""
    Translate a natural language query into a structured QuerySpec.

    Uses an AI agent (LangGraph) to interpret the query and generate
    a structured QuerySpec. The agent tests the QuerySpec against the
    database and refines it iteratively until it answers the user's question.

    Returns the QuerySpec with AI explanation and follow-up suggestions.

    **Important**: This endpoint does NOT return search results.
    Call `/search/structured` with the returned QuerySpec to get results.

    **Rate limited**: Max 10 requests/minute per IP.
    """,
)
@limiter.limit(f"{settings.rate_limit_requests}/minute")
async def search_natural_language(
    request: Request,
    search_request: SearchNLRequest,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
) -> SearchNLResponse:
    """
    Generate a QuerySpec from natural language.

    The AI agent will:
    1. Use the schema embedded in its system prompt
    2. Generate an initial QuerySpec
    3. Test it with execute_query() to see real results
    4. Refine the QuerySpec if results don't answer the question
    5. Return the final validated QuerySpec

    The frontend should then call /search/structured with the QuerySpec.
    """
    lang = _resolve_lang(search_request.lang)
    return await search_service.search_nl(
        query=search_request.query,
        db=db,
        context=search_request.context,
        lang=lang,
    )


@router.post(
    "/nl/stream",
    status_code=status.HTTP_200_OK,
    summary="Natural language to QuerySpec (SSE streaming)",
    description="""
    Stream translation of a natural language query into a structured QuerySpec.

    Uses Server-Sent Events (SSE) to stream results progressively:
    1. `query_spec` event: QuerySpec + total_count (sent as soon as agent executes query)
    2. `ai_message` event: AI explanation
    3. `explanation` event: Detailed explanation
    4. `search_description` event: One-line search summary
    5. `follow_ups` event: Follow-up suggestions
    6. `done` event: Stream complete
    7. `error` event: Error occurred

    This allows the frontend to show search results while the AI
    is still generating the message and follow-ups.
    """,
)
@limiter.limit(f"{settings.rate_limit_requests}/minute")
async def search_natural_language_stream(
    request: Request,
    search_request: SearchNLRequest,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    """Stream QuerySpec and AI response as SSE events."""

    lang = _resolve_lang(search_request.lang)

    async def event_generator():
        async for event in search_service.search_nl_stream(
            query=search_request.query,
            db=db,
            context=search_request.context,
            lang=lang,
        ):
            event_type = event.get("event", "message")
            data = event.get("data")
            yield f"event: {event_type}\ndata: {json.dumps(data, default=str, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post(
    "/nl/analyze",
    response_model=AnalyzeResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze applied QuerySpec",
    description="""
    Analyze results from an already-applied QuerySpec.

    This endpoint is called when the frontend applies a pre-computed QuerySpec
    from a follow-up suggestion and wants the AI to analyze the results in parallel.

    The AI will:
    1. Analyze what the applied filters mean
    2. Generate insights about the results
    3. Suggest new follow-ups with pre-computed QuerySpecs
    4. Return a search description summarizing the search

    **Use case**: When user clicks a follow-up chip with a pre-computed QuerySpec,
    the frontend applies it immediately for instant results, then calls this
    endpoint for AI analysis in the background.

    **Rate limited**: Max 10 requests/minute per IP.
    """,
)
@limiter.limit(f"{settings.rate_limit_requests}/minute")
async def analyze_query_spec(
    request: Request,
    analyze_request: AnalyzeRequest,
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
) -> AnalyzeResponse:
    """
    Analyze an already-applied QuerySpec.

    The AI agent will analyze the applied filters and result count,
    then provide insights and new follow-up suggestions.
    """
    lang = _resolve_lang(analyze_request.lang)
    return await search_service.analyze_query_spec(
        db=db,
        applied_query_spec=analyze_request.applied_query_spec,
        result_count=analyze_request.result_count,
        context=analyze_request.context,
        lang=lang,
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
    user: CurrentUser,
    db: AsyncSession = Depends(get_db),
) -> SearchStructuredResponse:
    """Execute a structured search using QuerySpec."""
    return await search_service.search_structured(
        db=db,
        query_spec=request.query_spec,
    )


@router.get(
    "/quick",
    response_model=QuickSearchResponse,
    status_code=status.HTTP_200_OK,
    summary="Quick text search",
    description="""
    Search instruments by name, ISIN, or management company.

    This is a simple text search endpoint for the search bar.
    It searches across multiple fields using a combination of:
    - **ISIN**: Prefix match (case-insensitive)
    - **Name**: Fuzzy similarity search (tolerates typos)
    - **Management Company**: Word similarity search

    Results are ordered by relevance:
    1. Exact ISIN matches first
    2. Then by name similarity score
    3. Then alphabetically

    **Parameters:**
    - `q`: Search term (2-100 characters)
    - `page`: Page number (default: 1)
    - `page_size`: Results per page (default: 25, max: 100)
    """,
)
async def quick_search(
    user: CurrentUser,
    q: str = Query(
        ...,
        min_length=2,
        max_length=100,
        description="Search term (minimum 2 characters)",
        examples=["Fidelity", "ES0138", "BlackRock"],
    ),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(25, ge=1, le=100, description="Results per page"),
    db: AsyncSession = Depends(get_db),
) -> QuickSearchResponse:
    """
    Quick text search for the search bar.

    Searches across name, ISIN, and management company using
    a combination of exact matching (ISIN) and fuzzy search (name, company).
    """
    return await search_service.quick_search(
        db=db,
        term=q,
        page=page,
        page_size=page_size,
    )
