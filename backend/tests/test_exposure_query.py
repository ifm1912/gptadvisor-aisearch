"""Tests for the exposure query builder module."""

import pytest

from app.query_builder import build_matched_exposures_query, extract_exposure_filters
from app.schemas.query import FilterCondition, FilterGroup, QuerySpec


# ============================================================================
# Extract Exposure Filters Tests
# ============================================================================


class TestExtractExposureFilters:
    """Tests for extracting exposure filters from QuerySpec."""

    def test_extract_from_empty_filters(self):
        """Test extracting from empty filters returns empty list."""
        spec = QuerySpec()
        filters = extract_exposure_filters(spec)
        assert filters == []

    def test_extract_from_column_only_filters(self):
        """Test extracting when only column filters exist."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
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
                        column="name",
                        operator="fuzzy",
                        value="test",
                    ),
                ],
            )
        )
        filters = extract_exposure_filters(spec)
        assert filters == []

    def test_extract_single_exposure_filter(self):
        """Test extracting a single exposure filter."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="exposure",
                        exposure_type="country",
                        exposure_subtype="USA",
                        operator="exists",
                        value=None,
                    )
                ],
            )
        )
        filters = extract_exposure_filters(spec)
        assert len(filters) == 1
        assert filters[0].exposure_type == "country"
        assert filters[0].exposure_subtype == "USA"

    def test_extract_multiple_exposure_filters(self):
        """Test extracting multiple exposure filters."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="exposure",
                        exposure_type="country",
                        exposure_subtype="USA",
                        operator="exists",
                        value=None,
                    ),
                    FilterCondition(
                        id="f2",
                        type="column",
                        column="asset_type",
                        operator="equals",
                        value="Equity",
                    ),
                    FilterCondition(
                        id="f3",
                        type="exposure",
                        exposure_type="equitySector",
                        exposure_subtype="Technology",
                        operator="exists",
                        value=None,
                    ),
                ],
            )
        )
        filters = extract_exposure_filters(spec)
        assert len(filters) == 2
        assert filters[0].exposure_type == "country"
        assert filters[1].exposure_type == "equitySector"

    def test_extract_from_nested_groups(self):
        """Test extracting from nested AND/OR groups."""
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
                    FilterGroup(
                        id="g1",
                        logical_operator="OR",
                        children=[
                            FilterCondition(
                                id="f2",
                                type="exposure",
                                exposure_type="country",
                                exposure_subtype="USA",
                                operator="exists",
                                value=None,
                            ),
                            FilterCondition(
                                id="f3",
                                type="exposure",
                                exposure_type="country",
                                exposure_subtype="GBR",
                                operator="exists",
                                value=None,
                            ),
                        ],
                    ),
                ],
            )
        )
        filters = extract_exposure_filters(spec)
        assert len(filters) == 2
        assert {f.exposure_subtype for f in filters} == {"USA", "GBR"}

    def test_extract_deep_nested_exposure(self):
        """Test extracting from deeply nested filters."""
        spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterGroup(
                        id="g1",
                        children=[
                            FilterGroup(
                                id="g2",
                                children=[
                                    FilterCondition(
                                        id="f1",
                                        type="exposure",
                                        exposure_type="topTenPositions",
                                        operator="fuzzy",
                                        value="Nvidia",
                                    )
                                ],
                            )
                        ],
                    )
                ],
            )
        )
        filters = extract_exposure_filters(spec)
        assert len(filters) == 1
        assert filters[0].exposure_type == "topTenPositions"
        assert filters[0].value == "Nvidia"


# ============================================================================
# Build Matched Exposures Query Tests
# ============================================================================


class TestBuildMatchedExposuresQuery:
    """Tests for building the matched exposures SQL query."""

    def test_empty_instrument_ids(self):
        """Test with empty instrument IDs returns empty query."""
        filters = [
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="country",
                exposure_subtype="USA",
                operator="exists",
                value=None,
            )
        ]
        sql, params = build_matched_exposures_query([], filters)
        assert sql == ""
        assert params == {}

    def test_empty_filters(self):
        """Test with empty filters returns empty query."""
        sql, params = build_matched_exposures_query([1, 2, 3], [])
        assert sql == ""
        assert params == {}

    def test_simple_exists_filter(self):
        """Test building query for simple exists filter."""
        from app.core.config import settings

        filters = [
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="country",
                exposure_subtype="USA",
                operator="exists",
                value=None,
            )
        ]
        sql, params = build_matched_exposures_query([1, 2, 3], filters)

        assert sql != ""
        assert f"FROM {settings.table_exposures}" in sql
        assert "e.instrument_id" in sql
        assert "e.exposure_type" in sql
        assert "e.exposure_subtype" in sql
        assert "e.weight" in sql
        # Check that params are populated
        assert len(params) > 0
        # Check for ids param
        ids_param = [k for k in params if "ids" in k]
        assert len(ids_param) == 1
        assert params[ids_param[0]] == [1, 2, 3]

    def test_weight_gte_filter(self):
        """Test building query for weight >= filter."""
        filters = [
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="country",
                exposure_subtype="USA",
                exposure_field="weight",
                operator="gte",
                value=0.1,
            )
        ]
        sql, params = build_matched_exposures_query([1], filters)

        assert "e.weight >=" in sql
        # Check weight param exists
        weight_params = [k for k in params if "weight" in k]
        assert len(weight_params) == 1
        assert params[weight_params[0]] == 0.1

    def test_fuzzy_top10positions_filter(self):
        """Test building query for fuzzy top10positions filter."""
        filters = [
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="topTenPositions",
                operator="fuzzy",
                value="Nvidia",
            )
        ]
        sql, params = build_matched_exposures_query([1, 2], filters)

        assert "%>" in sql  # Word similarity operator
        # Check fuzzy param exists
        fuzzy_params = [k for k in params if "fuzzy" in k]
        assert len(fuzzy_params) == 1
        assert params[fuzzy_params[0]] == "Nvidia"

    def test_top10positions_weight_filter(self):
        """Test topTenPositions with weight filter uses fuzzy subtype matching."""
        filters = [
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="topTenPositions",
                exposure_subtype="Apple",
                exposure_field="weight",
                operator="gte",
                value=0.05,
            )
        ]
        sql, params = build_matched_exposures_query([1, 2], filters)

        # Should use %> for fuzzy subtype matching (not = for exact match)
        assert "%>" in sql
        assert "e.weight >=" in sql
        # Check params
        fuzzy_params = [k for k in params if "exp_subtype" in k]
        assert len(fuzzy_params) == 1
        assert params[fuzzy_params[0]] == "Apple"
        weight_params = [k for k in params if "weight" in k]
        assert len(weight_params) == 1
        assert params[weight_params[0]] == 0.05

    def test_multiple_filters_or_combined(self):
        """Test multiple filters are combined with OR."""
        filters = [
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="country",
                exposure_subtype="USA",
                operator="exists",
                value=None,
            ),
            FilterCondition(
                id="f2",
                type="exposure",
                exposure_type="equitySector",
                exposure_subtype="Technology",
                operator="exists",
                value=None,
            ),
        ]
        sql, params = build_matched_exposures_query([1, 2, 3], filters)

        assert "OR" in sql
        # Should have 2 exposure type params
        exp_type_params = [k for k in params if "exp_type" in k]
        assert len(exp_type_params) == 2

    def test_weight_between_filter(self):
        """Test building query for weight BETWEEN filter."""
        filters = [
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="country",
                exposure_subtype="USA",
                exposure_field="weight",
                operator="between",
                value=[0.1, 0.5],
            )
        ]
        sql, params = build_matched_exposures_query([1], filters)

        assert "BETWEEN" in sql
        # Check min/max params
        weight_min_params = [k for k in params if "weight_min" in k]
        weight_max_params = [k for k in params if "weight_max" in k]
        assert len(weight_min_params) == 1
        assert len(weight_max_params) == 1
        assert params[weight_min_params[0]] == 0.1
        assert params[weight_max_params[0]] == 0.5

    def test_subtype_in_filter(self):
        """Test building query for subtype IN filter."""
        filters = [
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="country",
                exposure_field="subtype",
                operator="in",
                value=["USA", "GBR", "DEU"],
            )
        ]
        sql, params = build_matched_exposures_query([1], filters)

        assert "IN" in sql
        # Check subtype params
        subtype_params = [k for k in params if "exp_subtype" in k]
        assert len(subtype_params) == 3

    def test_subtype_contains_filter(self):
        """Test building query for subtype CONTAINS filter."""
        filters = [
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="country",
                exposure_field="subtype",
                operator="contains",
                value="Tech",
            )
        ]
        sql, params = build_matched_exposures_query([1], filters)

        assert "ILIKE" in sql
        # Check like param
        like_params = [k for k in params if "exp_subtype" in k]
        assert len(like_params) == 1
        assert params[like_params[0]] == "%Tech%"

    def test_order_by_weight(self):
        """Test results are ordered by instrument_id, exposure_type, weight."""
        filters = [
            FilterCondition(
                id="f1",
                type="exposure",
                exposure_type="country",
                exposure_subtype="USA",
                operator="exists",
                value=None,
            )
        ]
        sql, params = build_matched_exposures_query([1, 2], filters)

        assert "ORDER BY e.instrument_id" in sql
        assert "e.weight DESC NULLS LAST" in sql
