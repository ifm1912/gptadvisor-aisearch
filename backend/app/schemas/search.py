"""Search request and response schemas."""

from typing import Any

from pydantic import BaseModel, Field

from app.schemas.common import Pagination
from app.schemas.query import FilterGroup, QuerySpec

# Re-export Pagination for backwards compatibility
__all__ = [
    "AnalyzeRequest",
    "AnalyzeResponse",
    "ConversationTurn",
    "FollowUpSuggestion",
    "MatchedExposure",
    "SearchContext",
    "SearchNLRequest",
    "SearchNLResponse",
    "SearchStructuredRequest",
    "SearchStructuredResponse",
    "QuickSearchResponse",
    "Pagination",
]


class MatchedExposure(BaseModel):
    """
    An exposure record that matched the filter criteria.

    This is returned alongside search results when exposure filters are applied,
    allowing verification that the filters worked correctly.
    """

    exposure_type: str = Field(alias="exposureType", description="Type of exposure (e.g., 'country', 'equitySector')")
    exposure_subtype: str = Field(alias="exposureSubtype", description="Specific value (e.g., 'USA', 'Technology')")
    weight: float | None = Field(default=None, description="Weight/percentage of exposure (0.0-1.0)")

    model_config = {"populate_by_name": True}


class ConversationTurn(BaseModel):
    """A single turn in the search conversation history."""

    user_query: str = Field(alias="userQuery", description="User's query in this turn")
    ai_response: str = Field(alias="aiResponse", description="AI's response message")
    explanation: str = Field(
        alias="explanation",
        default="",
        description="Detailed explanation of filters and results"
    )
    applied_filters: FilterGroup = Field(
        alias="appliedFilters", description="Filters applied in this turn"
    )
    applied_query_spec: QuerySpec | None = Field(
        default=None,
        alias="appliedQuerySpec",
        description="Full QuerySpec applied in this turn (filters, sort, columns, pagination)",
    )

    model_config = {"populate_by_name": True}


class SearchContext(BaseModel):
    """Conversation context for search refinement."""

    conversation_history: list[ConversationTurn] = Field(
        default_factory=list,
        alias="conversationHistory",
        description="History of conversation turns for refinement",
    )

    model_config = {"populate_by_name": True}


class SearchNLRequest(BaseModel):
    """Request body for natural language search."""

    query: str = Field(
        min_length=1,
        max_length=1000,
        description="Natural language search query",
        examples=["fondos de renta variable con exposición a tecnología"],
    )
    context: SearchContext | None = Field(
        default=None,
        description="Conversation context for follow-up refinements",
    )
    lang: str | None = Field(
        default=None,
        pattern=r"^(es|en)$",
        description="Response language (es or en). Falls back to brand profile lang, then 'es'.",
    )


class SearchStructuredRequest(BaseModel):
    """Request body for structured search with QuerySpec."""

    query_spec: QuerySpec = Field(alias="querySpec")

    model_config = {"populate_by_name": True}


class FollowUpSuggestion(BaseModel):
    """A complete search suggestion for refining results."""

    display_text: str = Field(
        alias="displayText",
        description="Short text for the chip UI (max 60 chars)",
    )
    full_query: str = Field(
        alias="fullQuery",
        description="Complete self-contained query including context + refinement",
    )
    query_spec: QuerySpec | None = Field(
        alias="querySpec",
        default=None,
        description="Pre-computed QuerySpec for immediate filter application",
    )

    model_config = {"populate_by_name": True}


class SearchNLResponse(BaseModel):
    """
    Response for natural language search.

    Returns only the QuerySpec and AI message - no data.
    The frontend should call /search/structured with the QuerySpec to get results.
    """

    query_spec: QuerySpec = Field(alias="querySpec", description="Generated QuerySpec")
    ai_message: str = Field(alias="aiMessage", description="AI explanation of the search")
    explanation: str = Field(
        alias="explanation",
        default="",
        description="Detailed explanation (4-6 lines)"
    )
    follow_ups: list[FollowUpSuggestion] = Field(
        alias="followUps",
        description="Suggested follow-up queries with display_text and full_query",
        default_factory=list,
    )
    search_description: str = Field(
        alias="searchDescription",
        default="",
        description="One-line description of the complete search (max 80 chars)",
    )

    model_config = {"populate_by_name": True}


class SearchStructuredResponse(BaseModel):
    """
    Response for structured search (no AI message).

    When exposure filters are applied, each result in `data` will include
    a `matched_exposures` field with the exposure data that matched the filters.
    """

    data: list[dict[str, Any]] = Field(description="Search results")
    query_spec: QuerySpec = Field(alias="querySpec")
    pagination: Pagination
    has_exposure_data: bool = Field(
        default=False,
        alias="hasExposureData",
        description="True when results include matched_exposures (exposure filters were applied)",
    )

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


class AnalyzeRequest(BaseModel):
    """Request to analyze results from an already-applied QuerySpec."""

    applied_query_spec: QuerySpec = Field(
        alias="appliedQuerySpec",
        description="The QuerySpec that was applied by the frontend",
    )
    result_count: int = Field(
        alias="resultCount",
        description="Number of results from the applied QuerySpec",
    )
    context: SearchContext | None = Field(
        default=None,
        description="Conversation context for follow-up refinements",
    )
    lang: str | None = Field(
        default=None,
        pattern=r"^(es|en)$",
        description="Response language (es or en). Falls back to brand profile lang, then 'es'.",
    )

    model_config = {"populate_by_name": True}


class AnalyzeResponse(BaseModel):
    """Response with AI analysis of applied QuerySpec results."""

    ai_message: str = Field(
        alias="aiMessage",
        description="AI explanation of the search results",
    )
    explanation: str = Field(
        alias="explanation",
        default="",
        description="Detailed explanation of the results",
    )
    follow_ups: list[FollowUpSuggestion] = Field(
        alias="followUps",
        description="Suggested follow-up queries with pre-computed querySpecs",
        default_factory=list,
    )
    search_description: str = Field(
        alias="searchDescription",
        default="",
        description="One-line description of the complete search (max 80 chars)",
    )

    model_config = {"populate_by_name": True}
