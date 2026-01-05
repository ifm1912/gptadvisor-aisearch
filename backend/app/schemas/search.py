"""Search request and response schemas."""

from typing import Any

from pydantic import BaseModel, Field

from app.schemas.common import Pagination
from app.schemas.query import QuerySpec

# Re-export Pagination for backwards compatibility
__all__ = [
    "SearchNLRequest",
    "SearchNLResponse",
    "SearchStructuredRequest",
    "SearchStructuredResponse",
    "QuickSearchResponse",
    "Pagination",
]


class SearchNLRequest(BaseModel):
    """Request body for natural language search."""

    query: str = Field(
        min_length=1,
        max_length=1000,
        description="Natural language search query",
        examples=["fondos de renta variable con exposición a tecnología"],
    )


class SearchStructuredRequest(BaseModel):
    """Request body for structured search with QuerySpec."""

    query_spec: QuerySpec = Field(alias="querySpec")

    model_config = {"populate_by_name": True}


class SearchNLResponse(BaseModel):
    """
    Response for natural language search.

    Returns only the QuerySpec and AI message - no data.
    The frontend should call /search/structured with the QuerySpec to get results.
    """

    query_spec: QuerySpec = Field(alias="querySpec", description="Generated QuerySpec")
    ai_message: str = Field(alias="aiMessage", description="AI explanation of the search")
    follow_ups: list[str] = Field(
        alias="followUps",
        description="Suggested follow-up queries",
        default_factory=list,
    )

    model_config = {"populate_by_name": True}


class SearchStructuredResponse(BaseModel):
    """Response for structured search (no AI message)."""

    data: list[dict[str, Any]] = Field(description="Search results")
    query_spec: QuerySpec = Field(alias="querySpec")
    pagination: Pagination

    model_config = {"populate_by_name": True}


class QuickSearchResponse(BaseModel):
    """
    Response for quick text search.

    Searches across name, ISIN, and management company using
    a combination of ILIKE and fuzzy (pg_trgm) matching.
    """

    data: list[dict[str, Any]] = Field(description="Search results")
    pagination: Pagination
    search_term: str = Field(alias="searchTerm", description="The search term used")

    model_config = {"populate_by_name": True}
