"""
Query Builder Module.

Compiles QuerySpec structures into executable SQL queries.
"""

from .compiler import CompiledQuery, QueryCompiler, compile_query, compile_to_sql, extract_exposure_filters
from .exposure_query import build_matched_exposures_query
from .operators import (
    COLUMN_TYPES,
    FUZZY_COLUMNS,
    FUZZY_SIMILARITY_COLUMNS,
    FUZZY_WORD_SIMILARITY_COLUMNS,
    OPERATORS,
    VALID_EXPOSURE_TYPES,
    DataType,
    FuzzyType,
    OperatorInfo,
    format_value_for_sql,
    get_column_type,
    get_fuzzy_operator_for_column,
    get_fuzzy_type,
    get_operator,
    is_fuzzy_column,
    is_operator_valid_for_type,
    is_valid_exposure_type,
)
from .validators import (
    MAX_CONDITIONS_PER_GROUP,
    MAX_FILTER_DEPTH,
    get_valid_operators_for_column,
    get_valid_operators_for_type,
    validate_query_spec,
)

__all__ = [
    # Compiler
    "CompiledQuery",
    "QueryCompiler",
    "compile_query",
    "compile_to_sql",
    "extract_exposure_filters",
    # Exposure Query
    "build_matched_exposures_query",
    # Operators
    "COLUMN_TYPES",
    "FUZZY_COLUMNS",
    "FUZZY_SIMILARITY_COLUMNS",
    "FUZZY_WORD_SIMILARITY_COLUMNS",
    "OPERATORS",
    "VALID_EXPOSURE_TYPES",
    "DataType",
    "FuzzyType",
    "OperatorInfo",
    "format_value_for_sql",
    "get_column_type",
    "get_fuzzy_operator_for_column",
    "get_fuzzy_type",
    "get_operator",
    "is_fuzzy_column",
    "is_operator_valid_for_type",
    "is_valid_exposure_type",
    # Validators
    "MAX_CONDITIONS_PER_GROUP",
    "MAX_FILTER_DEPTH",
    "get_valid_operators_for_column",
    "get_valid_operators_for_type",
    "validate_query_spec",
]
