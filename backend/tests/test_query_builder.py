"""Tests for the query builder module."""

import pytest

from app.core.exceptions import (
    InvalidColumnError,
    InvalidExposureTypeError,
    InvalidOperatorError,
    InvalidQuerySpecError,
    MaxDepthExceededError,
)
from app.query_builder import (
    COLUMN_TYPES,
    FUZZY_SIMILARITY_COLUMNS,
    FUZZY_WORD_SIMILARITY_COLUMNS,
    VALID_EXPOSURE_TYPES,
    DataType,
    FuzzyType,
    compile_query,
    get_column_type,
    get_fuzzy_type,
    get_operator,
    is_fuzzy_column,
    is_operator_valid_for_type,
    validate_query_spec,
)
from app.schemas.query import FilterCondition, FilterGroup, QuerySpec, SortCriteria


# ============================================================================
# Operator Tests
# ============================================================================


class TestOperators:
    """Tests for operator definitions."""

    def test_get_operator_valid(self):
        """Test getting a valid operator."""
        op = get_operator("equals")
        assert op is not None
        assert op.name == "equals"

    def test_get_operator_invalid(self):
        """Test getting an invalid operator returns None."""
        op = get_operator("invalid_operator")
        assert op is None

    def test_column_type_lookup(self):
        """Test column type lookup."""
        assert get_column_type("name") == DataType.TEXT
        assert get_column_type("total_expense_ratio") == DataType.PERCENT
        assert get_column_type("sharpe_ratio_1y") == DataType.NUMBER
        assert get_column_type("asset_type") == DataType.CATEGORY

    def test_invalid_column_type(self):
        """Test invalid column returns None."""
        assert get_column_type("invalid_column") is None

    def test_operator_valid_for_type(self):
        """Test operator validity for types."""
        assert is_operator_valid_for_type("equals", DataType.TEXT)
        assert is_operator_valid_for_type("gt", DataType.NUMBER)
        assert is_operator_valid_for_type("contains", DataType.TEXT)
        assert not is_operator_valid_for_type("gt", DataType.TEXT)
        assert not is_operator_valid_for_type("contains", DataType.NUMBER)


# ============================================================================
# Fuzzy Search Tests
# ============================================================================


class TestFuzzySearch:
    """Tests for fuzzy search configuration."""

    def test_fuzzy_columns(self):
        """Test fuzzy column detection."""
        assert is_fuzzy_column("name")
        assert is_fuzzy_column("management_company_name")
        assert is_fuzzy_column("focus_list")
        assert not is_fuzzy_column("isin")
        assert not is_fuzzy_column("asset_type")

    def test_fuzzy_type_word_similarity(self):
        """Test word_similarity fuzzy type for all fuzzy columns.

        All fuzzy columns use word_similarity (%>) because it handles
        multi-word fields better (e.g., 'latin' matches 'Latin American').
        """
        # All columns use word_similarity now
        assert get_fuzzy_type("name") == FuzzyType.WORD_SIMILARITY
        assert get_fuzzy_type("management_company_name") == FuzzyType.WORD_SIMILARITY
        assert get_fuzzy_type("focus_list") == FuzzyType.WORD_SIMILARITY

        # All fuzzy columns should be in FUZZY_WORD_SIMILARITY_COLUMNS
        assert "name" in FUZZY_WORD_SIMILARITY_COLUMNS
        assert "management_company_name" in FUZZY_WORD_SIMILARITY_COLUMNS
        assert "focus_list" in FUZZY_WORD_SIMILARITY_COLUMNS

        # FUZZY_SIMILARITY_COLUMNS should be empty
        assert len(FUZZY_SIMILARITY_COLUMNS) == 0

    def test_non_fuzzy_column_returns_none(self):
        """Test non-fuzzy column returns None."""
        assert get_fuzzy_type("isin") is None
        assert get_fuzzy_type("asset_type") is None


# ============================================================================
# Validator Tests
# ============================================================================


class TestValidator:
    """Tests for QuerySpec validation."""

    def test_validate_empty_query(self, empty_query_spec: QuerySpec):
        """Test validating an empty query (should pass)."""
        validate_query_spec(empty_query_spec)

    def test_validate_simple_query(self, simple_query_spec: QuerySpec):
        """Test validating a simple query."""
        validate_query_spec(simple_query_spec)

    def test_validate_nested_query(self, nested_query_spec: QuerySpec):
        """Test validating a nested query."""
        validate_query_spec(nested_query_spec)

    def test_invalid_base_table(self):
        """Test invalid base table raises error."""
        spec = QuerySpec(base="invalid_table")
        with pytest.raises(InvalidQuerySpecError) as exc_info:
            validate_query_spec(spec)
        assert "invalid_table" in str(exc_info.value.message)

    def test_invalid_column(self):
        """Test invalid column raises error."""
        spec = QuerySpec(columns=["name", "invalid_column"])
        with pytest.raises(InvalidColumnError) as exc_info:
            validate_query_spec(spec)
        assert exc_info.value.code == "INVALID_COLUMN"

    def test_invalid_sort_column(self):
        """Test invalid sort column raises error."""
        spec = QuerySpec(sort=[SortCriteria(column="invalid_column")])
        with pytest.raises(InvalidColumnError):
            validate_query_spec(spec)

    def test_invalid_operator_for_column(self):
        """Test invalid operator for column type raises error."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="asset_type",  # CATEGORY type
                        operator="gt",  # gt not valid for CATEGORY
                        value="test",
                    )
                ],
            )
        )
        with pytest.raises(InvalidOperatorError):
            validate_query_spec(spec)

    def test_invalid_exposure_type(self):
        """Test invalid exposure type raises error at Pydantic level."""
        # Pydantic validates exposure_type before our validator runs
        # This is correct behavior - validation happens at schema level
        from pydantic import ValidationError as PydanticValidationError

        with pytest.raises(PydanticValidationError) as exc_info:
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="invalid_type",  # Invalid type
                operator="exists",
                value=None,
            )
        assert "exposure_type" in str(exc_info.value)

    def test_max_depth_exceeded(self):
        """Test max depth exceeded raises error."""
        # Create deeply nested groups (7 levels deep)
        current_group = FilterGroup(
            id="g7",
            children=[
                FilterCondition(
                    id="f1",
                    type="column",
                    column="name",
                    operator="equals",
                    value="test",
                )
            ],
        )
        for i in range(6, 0, -1):
            current_group = FilterGroup(id=f"g{i}", children=[current_group])

        spec = QuerySpec(filters=current_group)
        with pytest.raises(MaxDepthExceededError):
            validate_query_spec(spec)

    def test_between_requires_array(self):
        """Test between operator requires array value."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="total_expense_ratio",
                        operator="between",
                        value=0.5,  # Should be [min, max]
                    )
                ],
            )
        )
        with pytest.raises(InvalidQuerySpecError) as exc_info:
            validate_query_spec(spec)
        assert "between" in str(exc_info.value.message).lower()

    def test_in_requires_array(self):
        """Test 'in' operator requires array value."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="asset_type",
                        operator="in",
                        value="Equity",  # Should be array
                    )
                ],
            )
        )
        with pytest.raises(InvalidQuerySpecError):
            validate_query_spec(spec)


# ============================================================================
# Compiler Tests
# ============================================================================


class TestCompiler:
    """Tests for QuerySpec compilation."""

    def test_compile_empty_query(self, empty_query_spec: QuerySpec):
        """Test compiling an empty query."""
        from app.core.config import settings

        result = compile_query(empty_query_spec)
        assert "SELECT DISTINCT" in result.sql
        assert f"FROM {settings.table_instruments}" in result.sql
        # Empty query has no WHERE clause
        assert "WHERE" not in result.sql
        assert "ORDER BY" in result.sql
        assert "LIMIT" in result.sql

    def test_compile_simple_query(self, simple_query_spec: QuerySpec):
        """Test compiling a simple query."""
        result = compile_query(simple_query_spec)
        assert "SELECT DISTINCT" in result.sql
        assert "i.name" in result.sql
        assert "i.isin" in result.sql
        assert "i.asset_type" in result.sql
        assert "WHERE" in result.sql
        # Check for parameterized query
        assert ":p_" in result.sql or any(k.startswith("p_") for k in result.params)

    def test_compile_exposure_filter(self, exposure_query_spec: QuerySpec):
        """Test compiling exposure filter with EXISTS subquery."""
        from app.core.config import settings

        result = compile_query(exposure_query_spec)
        assert "EXISTS" in result.sql
        assert settings.table_exposures in result.sql
        assert "e.exposure_type" in result.sql
        assert "e.weight" in result.sql

    def test_compile_nested_groups(self, nested_query_spec: QuerySpec):
        """Test compiling nested AND/OR groups."""
        result = compile_query(nested_query_spec)
        assert "AND" in result.sql
        assert "OR" in result.sql

    def test_compile_fuzzy_similarity(self, fuzzy_query_spec: QuerySpec):
        """Test compiling fuzzy search with % operator."""
        result = compile_query(fuzzy_query_spec)
        assert "%" in result.sql
        assert "i.name" in result.sql

    def test_compile_fuzzy_word_similarity(self):
        """Test compiling fuzzy search with %> operator."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="management_company_name",
                        operator="fuzzy",
                        value="BlackRock",
                    )
                ],
            )
        )
        result = compile_query(spec)
        assert "%>" in result.sql
        assert "i.management_company_name" in result.sql

    def test_compile_contains_operator(self):
        """Test compiling contains operator with ILIKE."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="name",
                        operator="contains",
                        value="technology",
                    )
                ],
            )
        )
        result = compile_query(spec)
        assert "ILIKE" in result.sql

    def test_compile_between_operator(self):
        """Test compiling between operator."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="total_expense_ratio",
                        operator="between",
                        value=[0.001, 0.02],
                    )
                ],
            )
        )
        result = compile_query(spec)
        assert "BETWEEN" in result.sql

    def test_compile_in_operator(self):
        """Test compiling IN operator."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="asset_type",
                        operator="in",
                        value=["Equity", "Fixed Income"],
                    )
                ],
            )
        )
        result = compile_query(spec)
        assert "IN" in result.sql

    def test_compile_default_sort(self):
        """Test that query without sort uses default sort by name."""
        spec = QuerySpec(sort=[])  # Explicitly empty sort
        result = compile_query(spec)
        assert "ORDER BY" in result.sql
        assert "i.name ASC NULLS LAST" in result.sql

    def test_compile_user_sort(self):
        """Test that user-specified sort is used."""
        result = compile_query(QuerySpec())  # Has default sort ytd_rate_of_return DESC
        assert "ORDER BY" in result.sql
        assert "i.ytd_rate_of_return DESC NULLS LAST" in result.sql

    def test_compile_sort_nulls_last(self):
        """Test that NULLS LAST is always added to ORDER BY."""
        spec = QuerySpec(sort=[SortCriteria(column="total_expense_ratio", direction="DESC")])
        result = compile_query(spec)
        assert "i.total_expense_ratio DESC NULLS LAST" in result.sql

        # Also test ASC direction
        spec_asc = QuerySpec(sort=[SortCriteria(column="name", direction="ASC")])
        result_asc = compile_query(spec_asc)
        assert "i.name ASC NULLS LAST" in result_asc.sql

    def test_compile_generates_count_query(self):
        """Test that count query is generated."""
        result = compile_query(QuerySpec())
        assert "SELECT COUNT(*)" in result.count_sql
        assert "LIMIT" not in result.count_sql
        assert "OFFSET" not in result.count_sql
        assert "ORDER BY" not in result.count_sql

    def test_compile_pagination(self):
        """Test pagination in compiled query."""
        spec = QuerySpec(page=2, page_size=50)
        result = compile_query(spec)
        assert "LIMIT" in result.sql
        assert "OFFSET" in result.sql
        # Check params include offset calculation (page 2 = offset 50)
        offset_param = [k for k in result.params if "offset" in k]
        assert len(offset_param) > 0
        assert result.params[offset_param[0]] == 50

    def test_compile_top10positions_fuzzy(self):
        """Test fuzzy search on top10positions exposure."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="exposure",
                        exposure_type="topTenPositions",
                        operator="fuzzy",
                        value="NVIDIA",
                    )
                ],
            )
        )
        result = compile_query(spec)
        assert "EXISTS" in result.sql
        assert "%>" in result.sql

    def test_compile_top10positions_weight_gte(self):
        """Test topTenPositions with weight >= filter uses fuzzy subtype matching."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="exposure",
                        exposure_type="topTenPositions",
                        exposure_subtype="Apple",
                        exposure_field="weight",
                        operator="gte",
                        value=0.05,
                    )
                ],
            )
        )
        result = compile_query(spec)
        assert "EXISTS" in result.sql
        # Should use %> for fuzzy subtype matching (not = for exact match)
        assert "%>" in result.sql
        assert ">=" in result.sql
        assert "e.weight" in result.sql

    def test_compile_country_weight_gte_uses_exact_match(self):
        """Test that non-topTenPositions weight filter uses exact subtype matching."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="exposure",
                        exposure_type="country",
                        exposure_subtype="USA",
                        exposure_field="weight",
                        operator="gte",
                        value=0.10,
                    )
                ],
            )
        )
        result = compile_query(spec)
        assert "EXISTS" in result.sql
        assert "e.weight >=" in result.sql
        # For country, subtype should be exact match (=), not fuzzy (%>)
        assert "e.exposure_subtype =" in result.sql


# ============================================================================
# Fuzzy Relevance Ordering Tests
# ============================================================================


class TestFuzzyRelevanceOrdering:
    """Tests for fuzzy search relevance-based ordering."""

    def test_fuzzy_search_adds_relevance_score_column(self, fuzzy_query_spec: QuerySpec):
        """Test that fuzzy search adds _relevance_score to SELECT."""
        result = compile_query(fuzzy_query_spec)
        assert "_relevance_score" in result.sql
        assert "SELECT DISTINCT" in result.sql

    def test_fuzzy_search_orders_by_relevance_first(self, fuzzy_query_spec: QuerySpec):
        """Test that fuzzy search orders by _relevance_score DESC first."""
        result = compile_query(fuzzy_query_spec)
        assert "_relevance_score DESC" in result.sql
        # Relevance should come before other ORDER BY columns
        order_idx = result.sql.index("ORDER BY")
        score_idx = result.sql.index("_relevance_score DESC")
        assert score_idx > order_idx

    def test_fuzzy_search_uses_word_similarity_for_name(self, fuzzy_query_spec: QuerySpec):
        """Test that 'name' column uses word_similarity() function for scoring.

        word_similarity is better for multi-word fields like fund names
        where we want to match individual words (e.g., 'latin' matches 'Latin American').
        """
        result = compile_query(fuzzy_query_spec)
        assert "word_similarity(i.name," in result.sql

    def test_fuzzy_search_uses_word_similarity_for_management_company(self):
        """Test that 'management_company_name' uses word_similarity() for scoring."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="management_company_name",
                        operator="fuzzy",
                        value="BlackRock",
                    )
                ],
            )
        )
        result = compile_query(spec)
        assert "word_similarity(i.management_company_name," in result.sql
        assert "_relevance_score DESC" in result.sql

    def test_multiple_fuzzy_columns_uses_greatest(self):
        """Test that multiple fuzzy columns use GREATEST() for combined score."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                logical_operator="OR",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="name",
                        operator="fuzzy",
                        value="tech",
                    ),
                    FilterCondition(
                        id="f2",
                        type="column",
                        column="management_company_name",
                        operator="fuzzy",
                        value="tech",
                    ),
                ],
            )
        )
        result = compile_query(spec)
        assert "GREATEST(" in result.sql
        # All fuzzy columns now use word_similarity
        assert "word_similarity(i.name," in result.sql
        assert "word_similarity(i.management_company_name," in result.sql
        assert "_relevance_score DESC" in result.sql

    def test_non_fuzzy_query_has_no_relevance_score(self, simple_query_spec: QuerySpec):
        """Test that non-fuzzy queries don't add relevance score."""
        result = compile_query(simple_query_spec)
        assert "_relevance_score" not in result.sql
        assert "similarity(" not in result.sql

    def test_fuzzy_search_preserves_user_sort_after_relevance(self):
        """Test that user sort is preserved after relevance ordering."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="name",
                        operator="fuzzy",
                        value="technology",
                    )
                ],
            ),
            sort=[SortCriteria(column="ytd_rate_of_return", direction="DESC")],
        )
        result = compile_query(spec)
        # Relevance score should come first
        relevance_idx = result.sql.index("_relevance_score DESC")
        ytd_idx = result.sql.index("i.ytd_rate_of_return DESC")
        assert relevance_idx < ytd_idx

    def test_fuzzy_search_adds_name_tiebreaker(self):
        """Test that fuzzy search adds name as final tiebreaker."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="name",
                        operator="fuzzy",
                        value="tech",
                    )
                ],
            ),
            sort=[],  # No user sort
        )
        result = compile_query(spec)
        assert "i.name ASC NULLS LAST" in result.sql

    def test_exposure_fuzzy_does_not_add_relevance_score(self):
        """Test that exposure fuzzy filters don't add relevance score to SELECT."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="exposure",
                        exposure_type="topTenPositions",
                        operator="fuzzy",
                        value="NVIDIA",
                    )
                ],
            )
        )
        result = compile_query(spec)
        # Exposure fuzzy should not add _relevance_score column
        # (only column filters do)
        assert "AS _relevance_score" not in result.sql

    def test_multi_token_fuzzy_averages_scores(self):
        """Test that multiple tokens are averaged in relevance score.

        For search "small caps santander", the score should be:
        (word_similarity(name, 'small') + word_similarity(name, 'caps') + word_similarity(name, 'santander')) / 3.0
        """
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                logical_operator="AND",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="name",
                        operator="fuzzy",
                        value="small",
                    ),
                    FilterCondition(
                        id="f2",
                        type="column",
                        column="name",
                        operator="fuzzy",
                        value="caps",
                    ),
                    FilterCondition(
                        id="f3",
                        type="column",
                        column="name",
                        operator="fuzzy",
                        value="santander",
                    ),
                ],
            )
        )
        result = compile_query(spec)
        # Should have division by 3.0 for averaging 3 tokens
        assert "/ 3.0" in result.sql
        # Should have all three terms
        assert "word_similarity(i.name," in result.sql
        assert "_relevance_score DESC" in result.sql


# ============================================================================
# Integration Tests
# ============================================================================


class TestIntegration:
    """Integration tests for the complete query builder pipeline."""

    def test_complex_query(self):
        """Test a complex real-world query."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                logical_operator="AND",
                children=[
                    FilterCondition(
                        id="f1",
                        type="column",
                        column="asset_type",
                        operator="equals",
                        value="Equity",
                    ),
                    FilterCondition(
                        id="f2",
                        type="column",
                        column="ytd_rate_of_return",
                        operator="gt",
                        value=0,
                    ),
                    FilterCondition(
                        id="f3",
                        type="column",
                        column="total_expense_ratio",
                        operator="lt",
                        value=0.02,
                    ),
                    FilterCondition(
                        id="f4",
                        type="exposure",
                        exposure_type="equitySector",
                        exposure_subtype="Technology",
                        operator="exists",
                        value=None,
                    ),
                    FilterGroup(
                        id="g1",
                        logical_operator="OR",
                        children=[
                            FilterCondition(
                                id="f5",
                                type="column",
                                column="geography",
                                operator="equals",
                                value="USA",
                            ),
                            FilterCondition(
                                id="f6",
                                type="column",
                                column="geography",
                                operator="equals",
                                value="Global",
                            ),
                        ],
                    ),
                ],
            ),
            columns=["name", "isin", "asset_type", "ytd_rate_of_return", "total_expense_ratio"],
            sort=[SortCriteria(column="ytd_rate_of_return", direction="DESC")],
            page=1,
            page_size=25,
        )

        result = compile_query(spec)

        # Verify structure
        assert "SELECT DISTINCT" in result.sql
        assert "i.name" in result.sql
        # Table name may be "instruments" or configured via env (e.g., "gpt_commonlayer.csv_instruments_...")
        assert "FROM" in result.sql and " i\n" in result.sql  # Check for table alias
        assert "WHERE" in result.sql
        assert "EXISTS" in result.sql
        assert "ORDER BY" in result.sql
        assert "LIMIT" in result.sql

        # Verify operators
        assert "AND" in result.sql
        assert "OR" in result.sql

        # Verify params are populated
        assert len(result.params) > 0
