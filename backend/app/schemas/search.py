"""Search request and response schemas."""

from typing import Any

from pydantic import BaseModel, Field

from app.schemas.common import Pagination
from app.schemas.query import QuerySpec


class SearchNLRequest(BaseModel):
    """Request body for natural language search."""

    query: str = Field(
        min_length=1,
        max_length=1000,
        description="Natural language search query",
        examples=["fondos de renta variable con exposición a tecnología"],
    )
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=25, ge=1, le=100, alias="pageSize")

    model_config = {"populate_by_name": True}


class SearchStructuredRequest(BaseModel):
    """Request body for structured search with QuerySpec."""

    query_spec: QuerySpec = Field(alias="querySpec")

    model_config = {"populate_by_name": True}


class SearchNLResponse(BaseModel):
    """Response for natural language search."""

    data: list[dict[str, Any]] = Field(description="Search results")
    query_spec: QuerySpec = Field(alias="querySpec", description="Generated QuerySpec")
    pagination: Pagination
    ai_message: str = Field(alias="aiMessage", description="AI explanation of results")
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
