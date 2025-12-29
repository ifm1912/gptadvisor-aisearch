"""SQL operator mappings and definitions."""

from dataclasses import dataclass
from enum import Enum
from typing import Any


class DataType(str, Enum):
    """Column data types for operator validation."""

    TEXT = "text"
    NUMBER = "number"
    PERCENT = "percent"
    CATEGORY = "category"
    DATE = "date"
    BOOLEAN = "boolean"
    EXPOSURE = "exposure"


class FuzzyType(str, Enum):
    """Types of fuzzy search operators in pg_trgm."""

    SIMILARITY = "similarity"  # % operator - full string similarity
    WORD_SIMILARITY = "word_similarity"  # %> operator - word-level similarity


@dataclass(frozen=True)
class OperatorInfo:
    """Information about a SQL operator."""

    name: str
    sql_template: str
    requires_value: bool = True
    is_array_value: bool = False
    valid_types: frozenset[DataType] = frozenset(DataType)


# ============================================================================
# Operator Definitions
# ============================================================================

OPERATORS: dict[str, OperatorInfo] = {
    "equals": OperatorInfo(
        name="equals",
        sql_template="{column} = {value}",
        valid_types=frozenset({DataType.TEXT, DataType.NUMBER, DataType.PERCENT, DataType.CATEGORY, DataType.BOOLEAN}),
    ),
    "not_equals": OperatorInfo(
        name="not_equals",
        sql_template="{column} != {value}",
        valid_types=frozenset({DataType.TEXT, DataType.NUMBER, DataType.PERCENT, DataType.CATEGORY, DataType.BOOLEAN}),
    ),
    "contains": OperatorInfo(
        name="contains",
        sql_template="{column} ILIKE {value}",
        valid_types=frozenset({DataType.TEXT, DataType.CATEGORY}),
    ),
    "not_contains": OperatorInfo(
        name="not_contains",
        sql_template="{column} NOT ILIKE {value}",
        valid_types=frozenset({DataType.TEXT, DataType.CATEGORY}),
    ),
    "gt": OperatorInfo(
        name="gt",
        sql_template="{column} > {value}",
        valid_types=frozenset({DataType.NUMBER, DataType.PERCENT, DataType.DATE}),
    ),
    "gte": OperatorInfo(
        name="gte",
        sql_template="{column} >= {value}",
        valid_types=frozenset({DataType.NUMBER, DataType.PERCENT, DataType.DATE}),
    ),
    "lt": OperatorInfo(
        name="lt",
        sql_template="{column} < {value}",
        valid_types=frozenset({DataType.NUMBER, DataType.PERCENT, DataType.DATE}),
    ),
    "lte": OperatorInfo(
        name="lte",
        sql_template="{column} <= {value}",
        valid_types=frozenset({DataType.NUMBER, DataType.PERCENT, DataType.DATE}),
    ),
    "between": OperatorInfo(
        name="between",
        sql_template="{column} BETWEEN {value_min} AND {value_max}",
        is_array_value=True,
        valid_types=frozenset({DataType.NUMBER, DataType.PERCENT, DataType.DATE}),
    ),
    "in": OperatorInfo(
        name="in",
        sql_template="{column} IN ({values})",
        is_array_value=True,
        valid_types=frozenset({DataType.TEXT, DataType.NUMBER, DataType.CATEGORY}),
    ),
    "not_in": OperatorInfo(
        name="not_in",
        sql_template="{column} NOT IN ({values})",
        is_array_value=True,
        valid_types=frozenset({DataType.TEXT, DataType.NUMBER, DataType.CATEGORY}),
    ),
    "is_empty": OperatorInfo(
        name="is_empty",
        sql_template="{column} IS NULL",
        requires_value=False,
        valid_types=frozenset(DataType),  # All types
    ),
    "is_not_empty": OperatorInfo(
        name="is_not_empty",
        sql_template="{column} IS NOT NULL",
        requires_value=False,
        valid_types=frozenset(DataType),  # All types
    ),
    "exists": OperatorInfo(
        name="exists",
        sql_template="EXISTS_SUBQUERY",  # Handled specially for exposures
        requires_value=False,
        valid_types=frozenset({DataType.EXPOSURE}),
    ),
    "fuzzy": OperatorInfo(
        name="fuzzy",
        sql_template="{column} % {value}",  # pg_trgm similarity (default)
        valid_types=frozenset({DataType.TEXT}),
    ),
    "fuzzy_word": OperatorInfo(
        name="fuzzy_word",
        sql_template="{column} %> {value}",  # pg_trgm word_similarity
        valid_types=frozenset({DataType.TEXT}),
    ),
}


# ============================================================================
# Column Schema Definition
# ============================================================================

# Maps column names to their data types for validation
COLUMN_TYPES: dict[str, DataType] = {
    # Identification
    "id": DataType.NUMBER,
    "market": DataType.TEXT,
    "ticker": DataType.TEXT,
    "isin": DataType.TEXT,
    "name": DataType.TEXT,
    # Fees (percent format: 0.02 = 2%)
    "redemption_fee": DataType.PERCENT,
    "subscription_fee": DataType.PERCENT,
    "custody_fee": DataType.PERCENT,
    "management_fee": DataType.PERCENT,
    "performance_fee": DataType.PERCENT,
    "maximum_redemption_fee": DataType.PERCENT,
    "maximum_subscription_fee": DataType.PERCENT,
    "rebate": DataType.PERCENT,
    "distribution_fee": DataType.PERCENT,
    "maximum_prospectus_fee": DataType.PERCENT,
    "total_expense_ratio": DataType.PERCENT,
    # Minimums
    "minimum_first_investment_amount": DataType.NUMBER,
    "currency_of_the_minimum_first_investment_amount": DataType.TEXT,
    "minimum_number_of_first_investment_shares": DataType.NUMBER,
    "minimum_successive_investments_amount": DataType.NUMBER,
    "currency_of_the_minimum_successive_investments_amount": DataType.TEXT,
    "minimum_number_of_successive_investments_shares": DataType.NUMBER,
    "minimum_holding_amount": DataType.TEXT,
    "currency_of_the_minimum_holding_amount": DataType.TEXT,
    "minimum_number_of_shares_to_hold": DataType.NUMBER,
    "minimum_refund_amount": DataType.TEXT,
    "currency_of_the_minimum_redemption_amount": DataType.TEXT,
    "minimum_number_of_shares_to_redeem": DataType.TEXT,
    # Classification
    "product_type": DataType.CATEGORY,
    "asset_type": DataType.CATEGORY,
    "class_type": DataType.CATEGORY,
    "management_type": DataType.CATEGORY,
    "style": DataType.CATEGORY,
    "market_capitalisation": DataType.CATEGORY,
    # Geographic & Sector
    "geography": DataType.CATEGORY,
    "currency": DataType.CATEGORY,
    "sector_or_theme": DataType.CATEGORY,
    # Fixed Income
    "fixed_income_term": DataType.CATEGORY,
    "fixed_income_type": DataType.CATEGORY,
    "fixed_income_credit_quality": DataType.CATEGORY,
    # Indicators (S/N)
    "institutional_fund_indicator": DataType.BOOLEAN,
    "guarantee_indicator": DataType.BOOLEAN,
    "ethic_fund_indicator": DataType.BOOLEAN,
    "nav_hedge_indicator": DataType.BOOLEAN,
    "fund_of_funds_indicator": DataType.BOOLEAN,
    "complexity_indicator": DataType.BOOLEAN,
    "transferable": DataType.BOOLEAN,
    # Performance (percent format: 0.12 = 12%)
    "performance_2019": DataType.PERCENT,
    "performance_2020": DataType.PERCENT,
    "performance_2021": DataType.PERCENT,
    "performance_2022": DataType.PERCENT,
    "performance_2023": DataType.PERCENT,
    "performance_2024": DataType.PERCENT,
    "ytd_rate_of_return": DataType.PERCENT,
    "mtd_rate_of_return": DataType.PERCENT,
    "rate_3m": DataType.PERCENT,
    "rate_6m": DataType.PERCENT,
    "rate_1y": DataType.PERCENT,
    "rate_3ya": DataType.PERCENT,
    "rate_5ya": DataType.PERCENT,
    # Risk
    "drawdown_1y": DataType.PERCENT,
    "drawdown_3y": DataType.PERCENT,
    "drawdown_5y": DataType.PERCENT,
    "standard_deviation_1y": DataType.PERCENT,
    "standard_deviation_3y": DataType.PERCENT,
    "standard_deviation_5y": DataType.PERCENT,
    "sharpe_ratio_1y": DataType.NUMBER,
    "sharpe_ratio_3y": DataType.NUMBER,
    "sharpe_ratio_5y": DataType.NUMBER,
    "alpha_1y": DataType.NUMBER,
    "alpha_3y": DataType.NUMBER,
    "alpha_5y": DataType.NUMBER,
    "beta_1y": DataType.NUMBER,
    "beta_3y": DataType.NUMBER,
    "beta_5y": DataType.NUMBER,
    "r_squared_1y": DataType.NUMBER,
    "r_squared_3y": DataType.NUMBER,
    "r_squared_5y": DataType.NUMBER,
    "tracking_error_1y": DataType.PERCENT,
    "tracking_error_3y": DataType.PERCENT,
    "tracking_error_5y": DataType.PERCENT,
    "information_ratio_1y": DataType.NUMBER,
    "information_ratio_3y": DataType.NUMBER,
    "information_ratio_5y": DataType.NUMBER,
    "correlation_1y": DataType.NUMBER,
    "correlation_3y": DataType.NUMBER,
    "correlation_5y": DataType.NUMBER,
    # Operational
    "nav_periodicity": DataType.TEXT,
    "nav_frequency": DataType.CATEGORY,
    "nav_posting_frequency": DataType.TEXT,
    "cutoff_time": DataType.NUMBER,
    "subscription_settlement_period": DataType.NUMBER,
    "redemption_settlement_period": DataType.NUMBER,
    "minimum_holding_term": DataType.TEXT,
    # Special
    "management_company_name": DataType.TEXT,
    "fund_group_code": DataType.TEXT,
    "focus_list": DataType.TEXT,
    "benchmark": DataType.TEXT,
    "proprietary_product": DataType.TEXT,
    # Price
    "price": DataType.NUMBER,
    "price_currency": DataType.TEXT,
    "price_date": DataType.DATE,
    # Equity specific
    "market_code": DataType.TEXT,
    "equity_trade_currency": DataType.TEXT,
    "equity_face_value_currency": DataType.TEXT,
    "equity_issuer_description": DataType.TEXT,
}


# ============================================================================
# Fuzzy Search Configuration
# ============================================================================

# Columns that use % (similarity) - matches entire string
FUZZY_SIMILARITY_COLUMNS: frozenset[str] = frozenset({
    "name",
})

# Columns that use %> (word_similarity) - matches individual words
FUZZY_WORD_SIMILARITY_COLUMNS: frozenset[str] = frozenset({
    "management_company_name",
    "focus_list",
    "equity_issuer_description",
})

# Combined set of all fuzzy columns
FUZZY_COLUMNS: frozenset[str] = FUZZY_SIMILARITY_COLUMNS | FUZZY_WORD_SIMILARITY_COLUMNS


# Valid exposure types
VALID_EXPOSURE_TYPES: frozenset[str] = frozenset({
    "assettype",
    "bondsector",
    "countries",
    "currencies",
    "equitysector",
    "top10positions",
})


# ============================================================================
# Helper Functions
# ============================================================================


def get_operator(name: str) -> OperatorInfo | None:
    """Get operator info by name."""
    return OPERATORS.get(name)


def get_column_type(column: str) -> DataType | None:
    """Get column data type."""
    return COLUMN_TYPES.get(column)


def is_operator_valid_for_type(operator: str, data_type: DataType) -> bool:
    """Check if an operator is valid for a given data type."""
    op = get_operator(operator)
    if op is None:
        return False
    return data_type in op.valid_types


def is_fuzzy_column(column: str) -> bool:
    """Check if a column should use fuzzy search."""
    return column in FUZZY_COLUMNS


def get_fuzzy_type(column: str) -> FuzzyType | None:
    """
    Get the type of fuzzy search to use for a column.

    Returns:
        FuzzyType.SIMILARITY for 'name' column (uses % operator)
        FuzzyType.WORD_SIMILARITY for other fuzzy columns (uses %> operator)
        None if column is not a fuzzy column
    """
    if column in FUZZY_SIMILARITY_COLUMNS:
        return FuzzyType.SIMILARITY
    elif column in FUZZY_WORD_SIMILARITY_COLUMNS:
        return FuzzyType.WORD_SIMILARITY
    return None


def get_fuzzy_operator_for_column(column: str) -> str:
    """
    Get the appropriate fuzzy operator for a column.

    Returns:
        '%' for similarity (name)
        '%>' for word_similarity (management_company_name, focus_list, etc.)
    """
    fuzzy_type = get_fuzzy_type(column)
    if fuzzy_type == FuzzyType.SIMILARITY:
        return "%"
    elif fuzzy_type == FuzzyType.WORD_SIMILARITY:
        return "%>"
    return "%"  # Default to similarity


def is_valid_exposure_type(exposure_type: str) -> bool:
    """Check if an exposure type is valid."""
    return exposure_type in VALID_EXPOSURE_TYPES


def format_value_for_sql(value: Any, operator: str) -> str:
    """
    Format a value for SQL based on the operator type.

    Note: In production, use parameterized queries instead.
    This function is for generating human-readable SQL representations.
    """
    op = get_operator(operator)

    if op and operator in ("contains", "not_contains"):
        # ILIKE requires wrapping with %
        if isinstance(value, str):
            escaped = value.replace("'", "''")
            return f"'%{escaped}%'"
        return f"'%{value}%'"
    elif isinstance(value, str):
        # Escape single quotes
        escaped = value.replace("'", "''")
        return f"'{escaped}'"
    elif isinstance(value, bool):
        return "'S'" if value else "'N'"
    elif value is None:
        return "NULL"
    else:
        return str(value)
