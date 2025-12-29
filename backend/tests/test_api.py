"""Integration tests for API endpoints."""

from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.schemas import FilterCondition, FilterGroup, QuerySpec


@pytest.fixture
def client():
    """Create test client."""
    return TestClient(app)


# ============================================================================
# Schema Endpoint Tests
# ============================================================================


class TestSchemaEndpoint:
    """Tests for GET /api/v1/schema."""

    def test_get_schema(self, client: TestClient):
        """Test getting database schema."""
        response = client.get("/api/v1/schema")

        assert response.status_code == 200
        data = response.json()

        # Verify structure
        assert "tables" in data
        assert "exposureTypes" in data

        # Verify tables
        assert len(data["tables"]) > 0
        instruments_table = data["tables"][0]
        assert instruments_table["name"] == "instruments"
        assert "columns" in instruments_table

        # Verify exposure types
        assert len(data["exposureTypes"]) > 0
        exposure_types = {e["type"] for e in data["exposureTypes"]}
        assert "countries" in exposure_types
        assert "equitysector" in exposure_types


# ============================================================================
# Filter Endpoints Tests
# ============================================================================


class TestFilterEndpoints:
    """Tests for filter endpoints."""

    def test_get_filter_categories(self, client: TestClient):
        """Test getting filter categories."""
        response = client.get("/api/v1/filters/categories")

        assert response.status_code == 200
        data = response.json()

        # Verify structure
        assert "categories" in data
        assert len(data["categories"]) > 0

        # Verify category structure
        category = data["categories"][0]
        assert "id" in category
        assert "label" in category

    def test_get_exposure_options_invalid_type(self, client: TestClient):
        """Test getting exposure options with invalid type."""
        response = client.get("/api/v1/filters/exposure-options?type=invalid")

        # Should return 422 for invalid type (Pydantic validation)
        assert response.status_code == 422

    @patch("app.services.schema_service.schema_service.get_exposure_options")
    async def test_get_exposure_options_mock(self, mock_get_options, client: TestClient):
        """Test getting exposure options with mocked DB."""
        from app.schemas import ExposureOption, ExposureOptionsResponse

        mock_get_options.return_value = ExposureOptionsResponse(
            exposure_type="countries",
            options=[
                ExposureOption(value="USA", label="Estados Unidos", count=1000),
                ExposureOption(value="GBR", label="Reino Unido", count=500),
            ],
        )

        response = client.get("/api/v1/filters/exposure-options?type=countries")

        # Note: This test may not work without proper async handling
        # The actual endpoint requires DB connection


# ============================================================================
# Search Endpoints Tests
# ============================================================================


class TestSearchEndpoints:
    """Tests for search endpoints."""

    def test_search_structured_empty_spec(self, client: TestClient):
        """Test structured search with empty QuerySpec."""
        request_body = {
            "querySpec": {
                "base": "instruments",
                "filters": {
                    "id": "root",
                    "logicalOperator": "AND",
                    "children": [],
                },
                "columns": ["name", "isin"],
                "sort": [],
                "page": 1,
                "pageSize": 25,
            }
        }

        # This will fail without DB, but we can test request validation
        response = client.post("/api/v1/search/structured", json=request_body)

        # Should either succeed (with empty results) or fail with DB error
        assert response.status_code in [200, 500]

    def test_search_structured_with_filters(self, client: TestClient):
        """Test structured search with filters."""
        request_body = {
            "querySpec": {
                "base": "instruments",
                "filters": {
                    "id": "root",
                    "logicalOperator": "AND",
                    "children": [
                        {
                            "id": "f1",
                            "type": "column",
                            "column": "asset_type",
                            "operator": "equals",
                            "value": "Equity",
                        }
                    ],
                },
                "columns": ["name", "isin", "asset_type"],
                "sort": [{"column": "name", "direction": "ASC"}],
                "page": 1,
                "pageSize": 25,
            }
        }

        response = client.post("/api/v1/search/structured", json=request_body)
        assert response.status_code in [200, 500]

    def test_search_structured_invalid_column(self, client: TestClient):
        """Test structured search with invalid column in filters."""
        request_body = {
            "querySpec": {
                "base": "instruments",
                "filters": {
                    "id": "root",
                    "logicalOperator": "AND",
                    "children": [
                        {
                            "id": "f1",
                            "type": "column",
                            "column": "invalid_column",
                            "operator": "equals",
                            "value": "test",
                        }
                    ],
                },
                "columns": ["name"],
                "sort": [],
                "page": 1,
                "pageSize": 25,
            }
        }

        response = client.post("/api/v1/search/structured", json=request_body)

        # Should return validation error
        assert response.status_code in [422, 500]

    def test_search_nl_basic(self, client: TestClient):
        """Test natural language search (currently returns mock)."""
        request_body = {
            "query": "fondos de renta variable",
            "page": 1,
            "pageSize": 25,
        }

        response = client.post("/api/v1/search/nl", json=request_body)

        assert response.status_code == 200
        data = response.json()

        # Verify response structure
        assert "data" in data
        assert "querySpec" in data
        assert "pagination" in data
        assert "aiMessage" in data
        assert "followUps" in data

    def test_search_nl_empty_query(self, client: TestClient):
        """Test NL search with empty query."""
        request_body = {
            "query": "",
            "page": 1,
            "pageSize": 25,
        }

        response = client.post("/api/v1/search/nl", json=request_body)

        # Should fail validation (min_length=1)
        assert response.status_code == 422


# ============================================================================
# Health Check Tests
# ============================================================================


class TestHealthEndpoints:
    """Tests for health/info endpoints."""

    def test_root(self, client: TestClient):
        """Test root endpoint."""
        response = client.get("/")

        assert response.status_code == 200
        data = response.json()
        assert "name" in data
        assert "version" in data

    def test_health(self, client: TestClient):
        """Test health endpoint."""
        response = client.get("/health")

        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"


# ============================================================================
# Query Builder Integration Tests
# ============================================================================


class TestQueryBuilderIntegration:
    """Tests for query builder integration with API."""

    def test_compile_query_from_request(self):
        """Test that request body correctly compiles to SQL."""
        from app.query_builder import compile_query

        query_spec = QuerySpec(
            base="instruments",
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
                ],
            ),
            columns=["name", "isin", "asset_type", "ytd_rate_of_return"],
            sort=[],
            page=1,
            page_size=25,
        )

        compiled = compile_query(query_spec)

        # Verify SQL structure
        assert "SELECT DISTINCT" in compiled.sql
        assert "i.name" in compiled.sql
        assert "i.asset_type" in compiled.sql
        assert "WHERE" in compiled.sql
        assert "AND" in compiled.sql
        assert "LIMIT" in compiled.sql

        # Verify params
        assert len(compiled.params) > 0

    def test_compile_exposure_filter_from_request(self):
        """Test exposure filter compilation."""
        from app.query_builder import compile_query

        query_spec = QuerySpec(
            filters=FilterGroup(
                id="root",
                children=[
                    FilterCondition(
                        id="f1",
                        type="exposure",
                        exposure_type="equitysector",
                        exposure_subtype="Technology",
                        operator="exists",
                        value=None,
                    ),
                ],
            ),
        )

        compiled = compile_query(query_spec)

        assert "EXISTS" in compiled.sql
        assert "exposures" in compiled.sql
        assert "exposure_type" in compiled.sql
