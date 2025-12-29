"""Schema-related schemas for the agent's get_schema tool."""

from pydantic import BaseModel, Field

from app.schemas.query import ExposureType


class ColumnSchema(BaseModel):
    """Schema for a single database column."""

    name: str
    type: str = Field(description="SQL data type")
    description: str
    nullable: bool = True
    search_type: str | None = Field(
        default=None,
        alias="searchType",
        description="Search type: exact, contains, fuzzy",
    )
    possible_values: list[str] | None = Field(
        default=None,
        alias="possibleValues",
        description="Possible values for categorical columns",
    )
    format: str | None = Field(
        default=None,
        description="Value format description",
    )

    model_config = {"populate_by_name": True}


class TableSchema(BaseModel):
    """Schema for a database table."""

    name: str
    description: str
    columns: list[ColumnSchema]


class ExposureTypeSchema(BaseModel):
    """Schema for an exposure type."""

    type: ExposureType
    description: str
    subtypes: list[str] | None = Field(
        description="Available subtypes, null for free-text (top10positions)"
    )
    use_fuzzy: bool = Field(
        alias="useFuzzy",
        description="Whether to use fuzzy search for this type",
    )

    model_config = {"populate_by_name": True}


class SchemaResponse(BaseModel):
    """Full schema response for the agent's get_schema tool."""

    tables: list[TableSchema]
    exposure_types: list[ExposureTypeSchema] = Field(alias="exposureTypes")

    model_config = {"populate_by_name": True}
