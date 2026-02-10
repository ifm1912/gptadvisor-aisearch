"""Pytest configuration and fixtures."""

import asyncio

import pytest
from fastapi.testclient import TestClient

from app.core.auth_database import auth_session_maker, init_auth_db
from app.core.rate_limit import limiter
from app.main import app
from app.schemas.query import FilterCondition, FilterGroup, QuerySpec, SortCriteria
from app.services.auth_service import auth_service

# Disable rate limiting in tests
limiter.enabled = False


# ============================================================================
# Auth Fixtures
# ============================================================================


@pytest.fixture(autouse=True, scope="session")
def init_auth():
    """Initialize auth DB once for the entire test session."""
    asyncio.run(init_auth_db())


@pytest.fixture(scope="session")
def _session_admin_user():
    """Create admin user once for session (reset state if existing)."""
    async def _create():
        async with auth_session_maker() as db:
            from sqlalchemy import select
            from app.models.user import User

            result = await db.execute(select(User).where(User.username == "testadmin"))
            existing = result.scalar_one_or_none()
            if existing:
                # Reset to known good state
                existing.hashed_password = auth_service.hash_password("AdminPass123")
                existing.token_version = 0
                existing.failed_login_attempts = 0
                existing.locked_until = None
                existing.is_active = 1
                await db.commit()
                return existing

            user = await auth_service.create_user(
                db=db,
                username="testadmin",
                email="admin@test.com",
                password="AdminPass123",
                role="admin",
            )
            await db.commit()
            return user

    return asyncio.run(_create())


@pytest.fixture
def authenticated_client(_session_admin_user):
    """TestClient that is pre-authenticated as admin."""
    client = TestClient(app)
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.com", "password": "AdminPass123"},
        headers={"X-Requested-With": "XMLHttpRequest"},
    )
    assert response.status_code == 200, f"Login failed: {response.text}"
    return client


# ============================================================================
# QuerySpec Fixtures
# ============================================================================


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
                    exposure_type="country",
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
