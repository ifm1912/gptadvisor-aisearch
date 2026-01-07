"""QuerySpec validation logic."""

from app.core.exceptions import (
    InvalidColumnError,
    InvalidExposureTypeError,
    InvalidOperatorError,
    InvalidQuerySpecError,
    MaxDepthExceededError,
)
from app.schemas.query import FilterCondition, FilterGroup, QuerySpec

from .operators import (
    COLUMN_TYPES,
    OPERATORS,
    VALID_EXPOSURE_TYPES,
    DataType,
    get_column_type,
    get_operator,
    is_operator_valid_for_type,
)

# ============================================================================
# Constants
# ============================================================================

MAX_FILTER_DEPTH = 5
MAX_CONDITIONS_PER_GROUP = 20
VALID_BASES = frozenset({"instruments"})


# ============================================================================
# Validation Functions
# ============================================================================


def validate_query_spec(query_spec: QuerySpec) -> None:
    """
    Validate a complete QuerySpec.

    Raises:
        InvalidQuerySpecError: If base is invalid
        InvalidColumnError: If any column doesn't exist
        InvalidOperatorError: If operator is invalid for column type
        InvalidExposureTypeError: If exposure type is invalid
        MaxDepthExceededError: If filter nesting is too deep
    """
    # Validate base table
    if query_spec.base not in VALID_BASES:
        raise InvalidQuerySpecError(
            f"Invalid base table: '{query_spec.base}'",
            details={"valid_bases": list(VALID_BASES)},
        )

    # Validate columns to return
    for column in query_spec.columns:
        if column not in COLUMN_TYPES and column != "id":
            raise InvalidColumnError(column)

    # Validate sort columns
    for sort_criteria in query_spec.sort:
        if sort_criteria.column not in COLUMN_TYPES and sort_criteria.column != "id":
            raise InvalidColumnError(sort_criteria.column)

    # Validate filters recursively
    _validate_filter_group(query_spec.filters, depth=0)


def _validate_filter_group(group: FilterGroup, depth: int) -> None:
    """
    Recursively validate a filter group.

    Args:
        group: The filter group to validate
        depth: Current nesting depth

    Raises:
        MaxDepthExceededError: If nesting exceeds MAX_FILTER_DEPTH
        InvalidQuerySpecError: If group has too many conditions
    """
    # Check depth
    if depth > MAX_FILTER_DEPTH:
        raise MaxDepthExceededError(MAX_FILTER_DEPTH)

    # Check number of children
    if len(group.children) > MAX_CONDITIONS_PER_GROUP:
        raise InvalidQuerySpecError(
            f"Filter group exceeds maximum of {MAX_CONDITIONS_PER_GROUP} conditions",
            details={"max_conditions": MAX_CONDITIONS_PER_GROUP, "actual": len(group.children)},
        )

    # Validate each child
    for child in group.children:
        if isinstance(child, FilterCondition):
            _validate_filter_condition(child)
        elif isinstance(child, FilterGroup):
            _validate_filter_group(child, depth + 1)
        else:
            # Handle dict case (when parsing JSON)
            if isinstance(child, dict):
                if "children" in child:
                    # It's a FilterGroup
                    nested_group = FilterGroup.model_validate(child)
                    _validate_filter_group(nested_group, depth + 1)
                else:
                    # It's a FilterCondition
                    condition = FilterCondition.model_validate(child)
                    _validate_filter_condition(condition)


def _validate_filter_condition(condition: FilterCondition) -> None:
    """
    Validate a single filter condition.

    Raises:
        InvalidColumnError: If column doesn't exist
        InvalidOperatorError: If operator is invalid for column type
        InvalidExposureTypeError: If exposure type is invalid
    """
    if condition.is_column_filter():
        _validate_column_filter(condition)
    elif condition.is_exposure_filter():
        _validate_exposure_filter(condition)


def _validate_column_filter(condition: FilterCondition) -> None:
    """
    Validate a column filter.

    Raises:
        InvalidColumnError: If column doesn't exist
        InvalidOperatorError: If operator is invalid for column type
    """
    if not condition.column:
        raise InvalidQuerySpecError(
            "Column filter must have a column name",
            details={"filter_id": condition.id},
        )

    # Validate column exists
    column_type = get_column_type(condition.column)
    if column_type is None:
        raise InvalidColumnError(condition.column)

    # Validate operator exists
    operator = get_operator(condition.operator)
    if operator is None:
        raise InvalidOperatorError(
            condition.operator,
            condition.column,
            column_type.value,
        )

    # Validate operator is valid for column type
    if not is_operator_valid_for_type(condition.operator, column_type):
        raise InvalidOperatorError(
            condition.operator,
            condition.column,
            column_type.value,
        )

    # Validate value if required
    if operator.requires_value and condition.value is None:
        raise InvalidQuerySpecError(
            f"Operator '{condition.operator}' requires a value",
            details={"filter_id": condition.id, "operator": condition.operator},
        )

    # Validate array values for between/in operators
    if operator.is_array_value:
        _validate_array_value(condition)


def _validate_array_value(condition: FilterCondition) -> None:
    """Validate array values for between/in operators."""
    if condition.operator == "between":
        if not isinstance(condition.value, (list, tuple)) or len(condition.value) != 2:
            raise InvalidQuerySpecError(
                "Operator 'between' requires an array of exactly 2 values [min, max]",
                details={"filter_id": condition.id, "value": condition.value},
            )
    elif condition.operator in ("in", "not_in"):
        if not isinstance(condition.value, (list, tuple)):
            raise InvalidQuerySpecError(
                f"Operator '{condition.operator}' requires an array of values",
                details={"filter_id": condition.id, "value": condition.value},
            )
        if len(condition.value) == 0:
            raise InvalidQuerySpecError(
                f"Operator '{condition.operator}' requires at least one value",
                details={"filter_id": condition.id},
            )


def _validate_exposure_filter(condition: FilterCondition) -> None:
    """
    Validate an exposure filter.

    Raises:
        InvalidExposureTypeError: If exposure type is invalid
        InvalidQuerySpecError: If required fields are missing
    """
    if not condition.exposure_type:
        raise InvalidQuerySpecError(
            "Exposure filter must have an exposure_type",
            details={"filter_id": condition.id},
        )

    # Validate exposure type
    if condition.exposure_type not in VALID_EXPOSURE_TYPES:
        raise InvalidExposureTypeError(condition.exposure_type)

    # For exists operator, exposure_subtype is optional (can check any subtype)
    # For other operators, exposure_subtype and exposure_field may be required
    if condition.operator not in ("exists", "fuzzy"):
        if condition.exposure_field == "weight":
            # Weight comparisons require a numeric operator
            if condition.operator not in ("gt", "gte", "lt", "lte", "between", "equals"):
                raise InvalidOperatorError(
                    condition.operator,
                    f"exposure:{condition.exposure_type}:weight",
                    "percent",
                )

    # Validate operator
    operator = get_operator(condition.operator)
    if operator is None:
        raise InvalidOperatorError(
            condition.operator,
            f"exposure:{condition.exposure_type}",
            "exposure",
        )

    # For fuzzy search on topTenPositions, value is required
    if condition.operator == "fuzzy" and condition.exposure_type == "topTenPositions":
        if not condition.value:
            raise InvalidQuerySpecError(
                "Fuzzy search on topTenPositions requires a search value",
                details={"filter_id": condition.id},
            )


# ============================================================================
# Utility Functions
# ============================================================================


def get_valid_operators_for_column(column: str) -> list[str]:
    """
    Get list of valid operators for a column.

    Args:
        column: Column name

    Returns:
        List of valid operator names
    """
    column_type = get_column_type(column)
    if column_type is None:
        return []

    return [
        op_name
        for op_name, op_info in OPERATORS.items()
        if column_type in op_info.valid_types
    ]


def get_valid_operators_for_type(data_type: DataType) -> list[str]:
    """
    Get list of valid operators for a data type.

    Args:
        data_type: Data type

    Returns:
        List of valid operator names
    """
    return [op_name for op_name, op_info in OPERATORS.items() if data_type in op_info.valid_types]
