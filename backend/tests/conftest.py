"""Pytest configuration and fixtures."""

import pytest

from app.schemas.query import FilterCondition, FilterGroup, QuerySpec, SortCriteria


@pytest.fixture
def empty_query_spec() -> QuerySpec:
    """Create an empty QuerySpec with defaults."""
    return QuerySpec()


@pytest.fixture
def simple_query_spec() -> QuerySpec:
    """Create a simple QuerySpec with one filter."""
    return QuerySpec(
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
                )
            ],
        ),
        columns=["name", "isin", "asset_type"],
        sort=[SortCriteria(column="name", direction="ASC")],
    )


@pytest.fixture
def exposure_query_spec() -> QuerySpec:
    """Create a QuerySpec with exposure filter."""
    return QuerySpec(
        filters=FilterGroup(
            id="root",
            logical_operator="AND",
            children=[
                FilterCondition(
                    id="f1",
                    type="exposure",
                    exposure_type="countries",
                    exposure_subtype="USA",
                    exposure_field="weight",
                    operator="gt",
                    value=0.2,
                )
            ],
        ),
        columns=["name", "isin"],
    )


@pytest.fixture
def nested_query_spec() -> QuerySpec:
    """Create a QuerySpec with nested filter groups."""
    return QuerySpec(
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
                            type="column",
                            column="geography",
                            operator="equals",
                            value="USA",
                        ),
                        FilterCondition(
                            id="f3",
                            type="column",
                            column="geography",
                            operator="equals",
                            value="Europe",
                        ),
                    ],
                ),
            ],
        ),
    )


@pytest.fixture
def fuzzy_query_spec() -> QuerySpec:
    """Create a QuerySpec with fuzzy search."""
    return QuerySpec(
        filters=FilterGroup(
            id="root",
            logical_operator="AND",
            children=[
                FilterCondition(
                    id="f1",
                    type="column",
                    column="name",
                    operator="fuzzy",
                    value="technology growth",
                )
            ],
        ),
    )
