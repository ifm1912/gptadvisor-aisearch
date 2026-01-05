"""Filter-related schemas for the advanced filters UI."""

from pydantic import BaseModel, Field

from app.schemas.query import ExposureType, Operator


class FilterOption(BaseModel):
    """A single filter option for categorical filters."""

    value: str
    label: str
    count: int | None = Field(default=None, description="Number of instruments with this value")


class FilterDefinition(BaseModel):
    """Definition of a filter for the UI."""

    id: str
    label: str
    column: str | None = Field(default=None, description="Column name for column filters")
    exposure_type: ExposureType | None = Field(
        default=None,
        alias="exposureType",
        description="Exposure type for exposure filters",
    )
    data_type: str = Field(
        alias="dataType",
        description="Data type: text, number, percent, category, date, exposure",
    )
    operators: list[Operator] = Field(description="Available operators for this filter")
    options: list[FilterOption] | None = Field(
        default=None,
        description="Pre-loaded options for categorical filters",
    )
    load_options_from: str | None = Field(
        default=None,
        alias="loadOptionsFrom",
        description="Endpoint to load options dynamically",
    )

    model_config = {"populate_by_name": True}


class FilterCategory(BaseModel):
    """A category of filters (supports nesting)."""

    id: str
    label: str
    icon: str | None = Field(default=None, description="Lucide icon name")
    children: list["FilterCategory"] | None = Field(
        default=None,
        description="Nested subcategories",
    )
    filters: list[FilterDefinition] | None = Field(
        default=None,
        description="Filters in this category",
    )


class FilterCategoriesResponse(BaseModel):
    """Response for GET /filters/categories."""

    categories: list[FilterCategory]


class ExposureOption(BaseModel):
    """An exposure option with instrument count."""

    value: str = Field(description="exposure_subtype value")
    label: str = Field(description="Human-readable label")
    count: int = Field(description="Number of instruments with this exposure")


class ExposureOptionsResponse(BaseModel):
    """Response for GET /filters/exposure-options."""

    exposure_type: ExposureType = Field(alias="exposureType")
    options: list[ExposureOption]

    model_config = {"populate_by_name": True}


# Enable forward references
FilterCategory.model_rebuild()


class ColumnOption(BaseModel):
    """A single option for a categorical column."""

    value: str = Field(description="The actual value in the database")
    label: str = Field(description="Human-readable label")
    count: int = Field(description="Number of instruments with this value")


class ColumnOptionsResponse(BaseModel):
    """Response for GET /filters/column-options."""

    column: str = Field(description="The column name")
    options: list[ColumnOption]


class TextSearchOption(BaseModel):
    """A single option from text search results."""

    value: str = Field(description="The actual value in the database")
    label: str = Field(description="Human-readable label (same as value)")
    count: int = Field(description="Number of instruments with this value")


class TextSearchResponse(BaseModel):
    """Response for GET /filters/search-text."""

    column: str = Field(description="The column that was searched")
    query: str = Field(description="The search query used")
    options: list[TextSearchOption]
