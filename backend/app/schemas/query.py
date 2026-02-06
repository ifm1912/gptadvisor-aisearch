"""QuerySpec schemas - Core data structures for search queries."""

from typing import Annotated, Any, Literal
from uuid import uuid4

from pydantic import BaseModel, Field, field_validator


# ============================================================================
# Type Aliases
# ============================================================================

ExposureType = Literal[
    "assetType",
    "bondSector",
    "country",
    "currency",
    "equitySector",
    "topTenPositions",
]

Operator = Literal[
    "equals",
    "not_equals",
    "contains",
    "not_contains",
    "gt",
    "gte",
    "lt",
    "lte",
    "between",
    "in",
    "not_in",
    "is_empty",
    "is_not_empty",
    "exists",
    "fuzzy",
]

SortDirection = Literal["ASC", "DESC"]
LogicalOperator = Literal["AND", "OR"]


# ============================================================================
# Helper Functions
# ============================================================================


def generate_filter_id() -> str:
    """Generate a unique filter ID."""
    return f"f_{uuid4().hex[:8]}"


def generate_group_id() -> str:
    """Generate a unique group ID."""
    return f"g_{uuid4().hex[:8]}"


# ============================================================================
# Models
# ============================================================================


class SortCriteria(BaseModel):
    """Sorting criteria for query results."""

    column: str
    direction: SortDirection = "DESC"


class FilterCondition(BaseModel):
    """A single filter condition."""

    id: str = Field(default_factory=generate_filter_id)
    type: Literal["column", "exposure"]

    # For column filters
    column: str | None = Field(default=None)

    # For exposure filters
    exposure_type: ExposureType | None = Field(default=None, alias="exposureType")
    exposure_subtype: str | None = Field(default=None, alias="exposureSubtype")
    exposure_field: Literal["subtype", "weight"] | None = Field(
        default=None, alias="exposureField"
    )

    # Common
    operator: Operator
    value: Any = Field(default=None, description="Value(s) to compare against (optional for 'exists' operator)")
    display_label: str | None = Field(default=None, alias="displayLabel")

    model_config = {"populate_by_name": True}

    def is_column_filter(self) -> bool:
        """Check if this is a column filter."""
        return self.type == "column"

    def is_exposure_filter(self) -> bool:
        """Check if this is an exposure filter."""
        return self.type == "exposure"


class FilterGroup(BaseModel):
    """A group of filters combined with AND/OR logic. Supports nesting."""

    id: str = Field(default_factory=generate_group_id)
    logical_operator: LogicalOperator = Field(default="AND", alias="logicalOperator")
    children: list[Annotated["FilterCondition | FilterGroup", Field(discriminator=None)]] = Field(
        default_factory=list
    )

    model_config = {"populate_by_name": True}

    @field_validator("children", mode="before")
    @classmethod
    def parse_children(cls, v: list) -> list:
        """
        Parse children to correctly discriminate between FilterCondition and FilterGroup.

        The key discriminator is the 'type' field:
        - If 'type' is present -> FilterCondition
        - If 'children' or 'logicalOperator' present without 'type' -> FilterGroup
        """
        if not isinstance(v, list):
            return v

        parsed = []
        for item in v:
            if isinstance(item, dict):
                # Discriminate based on presence of 'type' field
                if "type" in item:
                    # It's a FilterCondition
                    parsed.append(FilterCondition.model_validate(item))
                elif "children" in item or "logicalOperator" in item:
                    # It's a FilterGroup
                    parsed.append(FilterGroup.model_validate(item))
                else:
                    # Default to treating as FilterGroup for backwards compatibility
                    parsed.append(FilterGroup.model_validate(item))
            else:
                # Already parsed object
                parsed.append(item)
        return parsed

    def is_empty(self) -> bool:
        """Check if the group has no children."""
        return len(self.children) == 0

    def add_condition(self, condition: "FilterCondition") -> None:
        """Add a filter condition to this group."""
        self.children.append(condition)

    def add_group(self, group: "FilterGroup") -> None:
        """Add a nested group to this group."""
        self.children.append(group)

    @classmethod
    def create_root(cls) -> "FilterGroup":
        """Create a root filter group with AND logic."""
        return cls(id="root", logical_operator="AND", children=[])


class QuerySpec(BaseModel):
    """
    Complete query specification.

    This is the central data structure that represents a search query,
    including filters, columns to return, sorting, and pagination.
    """

    base: str = Field(default="instruments")
    filters: FilterGroup = Field(default_factory=FilterGroup.create_root)
    columns: list[str] = Field(
        default_factory=lambda: [
            "name",
            "isin",
            "asset_type",
            "ytd_rate_of_return",
            "total_expense_ratio",
        ]
    )
    sort: list[SortCriteria] = Field(
        default_factory=lambda: [SortCriteria(column="ytd_rate_of_return", direction="DESC")]
    )
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=25, ge=1, le=100, alias="pageSize")

    model_config = {"populate_by_name": True}

    def with_page(self, page: int) -> "QuerySpec":
        """Return a copy with updated page."""
        return self.model_copy(update={"page": page})

    def with_sort(self, column: str, direction: SortDirection = "DESC") -> "QuerySpec":
        """Return a copy with updated sort."""
        return self.model_copy(update={"sort": [SortCriteria(column=column, direction=direction)]})

    def add_filter(self, condition: FilterCondition) -> "QuerySpec":
        """Return a copy with an added filter condition."""
        new_filters = self.filters.model_copy(deep=True)
        new_filters.children.append(condition)
        return self.model_copy(update={"filters": new_filters, "page": 1})


# Enable forward references
FilterGroup.model_rebuild()
