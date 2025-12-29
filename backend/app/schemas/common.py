"""Common schemas shared across the application."""

from typing import Any

from pydantic import BaseModel, Field

from app.schemas.query import ExposureType


class Pagination(BaseModel):
    """Pagination info for search results."""

    page: int = Field(ge=1)
    page_size: int = Field(ge=1, le=100, alias="pageSize")
    total_count: int = Field(ge=0, alias="totalCount")
    total_pages: int = Field(ge=0, alias="totalPages")

    model_config = {"populate_by_name": True}

    @classmethod
    def create(cls, page: int, page_size: int, total_count: int) -> "Pagination":
        """Factory method to create pagination with calculated total_pages."""
        total_pages = (total_count + page_size - 1) // page_size if total_count > 0 else 0
        return cls(
            page=page,
            page_size=page_size,
            total_count=total_count,
            total_pages=total_pages,
        )


class ExposureSummary(BaseModel):
    """Summary of a single exposure for display in results."""

    type: ExposureType
    subtype: str
    weight: float = Field(ge=0, le=1, description="Weight as decimal (0.45 = 45%)")


class ErrorDetail(BaseModel):
    """Error detail information."""

    code: str
    message: str
    details: dict[str, Any] | None = None


class ErrorResponse(BaseModel):
    """Standard error response format."""

    error: ErrorDetail

    @classmethod
    def from_exception(cls, code: str, message: str, details: dict | None = None) -> "ErrorResponse":
        """Create error response from exception details."""
        return cls(error=ErrorDetail(code=code, message=message, details=details))
