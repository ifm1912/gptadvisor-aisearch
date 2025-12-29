"""Schema service - provides metadata about the database schema."""

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.schemas import (
    ExposureOption,
    ExposureOptionsResponse,
    ExposureType,
    FilterCategoriesResponse,
    FilterCategory,
    FilterDefinition,
    FilterOption,
    SchemaResponse,
)
from app.schemas.schema import ColumnSchema, ExposureTypeSchema, TableSchema


class SchemaService:
    """
    Service for providing schema metadata.

    Used by:
    - Agent's get_schema tool
    - Filter categories endpoint
    - Exposure options endpoint
    """

    def get_schema(self) -> SchemaResponse:
        """
        Get full schema for the agent.

        Returns comprehensive database schema including:
        - Table and column definitions
        - Exposure types and subtypes
        """
        return SchemaResponse(
            tables=self._get_tables_schema(),
            exposure_types=self._get_exposure_types(),
        )

    def get_filter_categories(self) -> FilterCategoriesResponse:
        """Get filter categories for the advanced filters UI."""
        return FilterCategoriesResponse(categories=self._build_filter_categories())

    async def get_exposure_options(
        self,
        db: AsyncSession,
        exposure_type: ExposureType,
    ) -> ExposureOptionsResponse:
        """
        Get available options for an exposure type.

        Queries the database to get unique exposure_subtypes
        with counts of instruments having each exposure.
        """
        query = text(f"""
            SELECT
                e.exposure_subtype as value,
                e.exposure_subtype as label,
                COUNT(DISTINCT e.instrument_id) as count
            FROM {settings.table_exposures} e
            WHERE e.exposure_type = :exposure_type
            GROUP BY e.exposure_subtype
            ORDER BY count DESC
            LIMIT 100
        """)

        result = await db.execute(query, {"exposure_type": exposure_type})
        rows = result.fetchall()

        options = [
            ExposureOption(
                value=row.value,
                label=self._get_exposure_label(exposure_type, row.value),
                count=row.count,
            )
            for row in rows
        ]

        return ExposureOptionsResponse(
            exposure_type=exposure_type,
            options=options,
        )

    def _get_tables_schema(self) -> list[TableSchema]:
        """Build tables schema for the agent."""
        # Key columns the agent needs to know about
        instrument_columns = [
            ColumnSchema(
                name="id", type="integer", description="Unique identifier", nullable=False
            ),
            ColumnSchema(
                name="name",
                type="text",
                description="Fund name",
                nullable=False,
                search_type="fuzzy",
            ),
            ColumnSchema(
                name="isin", type="varchar(50)", description="ISIN code", search_type="exact"
            ),
            ColumnSchema(
                name="asset_type",
                type="varchar(100)",
                description="Asset type",
                possible_values=["Alternative", "Commodities", "Equity", "Fixed Income", "Mixed", "Monetary"],
            ),
            ColumnSchema(
                name="class_type",
                type="varchar(50)",
                description="Class type: 1=Retail, 2=Private, 3=Institutional",
                possible_values=["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
            ),
            ColumnSchema(
                name="product_type",
                type="varchar(50)",
                description="Product type",
                possible_values=["IF", "ETF", "EQ", "ETC", "ETN"],
            ),
            ColumnSchema(
                name="total_expense_ratio",
                type="numeric",
                description="TER (0.02 = 2%)",
                format="Decimal percentage",
            ),
            ColumnSchema(
                name="ytd_rate_of_return",
                type="numeric",
                description="Year-to-date return",
                format="Decimal percentage",
            ),
            ColumnSchema(
                name="rate_1y",
                type="numeric",
                description="1-year return",
                format="Decimal percentage",
            ),
            ColumnSchema(
                name="rate_3ya",
                type="numeric",
                description="3-year annualized return",
                format="Decimal percentage",
            ),
            ColumnSchema(
                name="management_company_name",
                type="text",
                description="Management company",
                search_type="fuzzy",
            ),
            ColumnSchema(
                name="geography",
                type="varchar(100)",
                description="Geographic focus",
                possible_values=["Global", "USA", "Europe", "Emerging Markets", "Japan", "Spain"],
            ),
            ColumnSchema(
                name="focus_list",
                type="text",
                description="Focus lists (prioritize 'Favoritos Andbank')",
                search_type="fuzzy",
            ),
        ]

        return [
            TableSchema(
                name="instruments",
                description="Investment funds, ETFs, and other instruments (~50,000 records)",
                columns=instrument_columns,
            )
        ]

    def _get_exposure_types(self) -> list[ExposureTypeSchema]:
        """Build exposure types schema."""
        return [
            ExposureTypeSchema(
                type="countries",
                description="Geographic exposure by country",
                subtypes=["USA", "GBR", "DEU", "FRA", "ESP", "JPN", "CHN", "CHE", "NLD", "ITA"],
                use_fuzzy=False,
            ),
            ExposureTypeSchema(
                type="equitysector",
                description="Equity sector exposure",
                subtypes=["Technology", "Healthcare", "Financial Services", "Consumer Cyclical", "Industrials", "Energy"],
                use_fuzzy=False,
            ),
            ExposureTypeSchema(
                type="bondsector",
                description="Fixed income sector exposure",
                subtypes=["Corporate Bond", "Government", "Agency Mortgage Backed", "Covered Bond"],
                use_fuzzy=False,
            ),
            ExposureTypeSchema(
                type="currencies",
                description="Currency exposure",
                subtypes=["USD", "EUR", "GBP", "JPY", "CHF"],
                use_fuzzy=False,
            ),
            ExposureTypeSchema(
                type="assettype",
                description="Asset type exposure",
                subtypes=["EQUITY", "FIXED INCOME", "MONETARY", "Cash", "Bond", "Stock"],
                use_fuzzy=False,
            ),
            ExposureTypeSchema(
                type="top10positions",
                description="Top 10 holdings - use fuzzy search",
                subtypes=None,
                use_fuzzy=True,
            ),
        ]

    def _build_filter_categories(self) -> list[FilterCategory]:
        """Build filter categories for the UI."""
        return [
            FilterCategory(
                id="general",
                label="General",
                icon="info",
                filters=[
                    FilterDefinition(
                        id="name",
                        label="Nombre",
                        column="name",
                        data_type="text",
                        operators=["contains", "fuzzy"],
                    ),
                    FilterDefinition(
                        id="isin",
                        label="ISIN",
                        column="isin",
                        data_type="text",
                        operators=["equals", "contains"],
                    ),
                    FilterDefinition(
                        id="asset_type",
                        label="Tipo de activo",
                        column="asset_type",
                        data_type="category",
                        operators=["equals", "in"],
                        options=[
                            FilterOption(value="Equity", label="Renta Variable"),
                            FilterOption(value="Fixed Income", label="Renta Fija"),
                            FilterOption(value="Mixed", label="Mixto"),
                            FilterOption(value="Alternative", label="Alternativo"),
                            FilterOption(value="Monetary", label="Monetario"),
                        ],
                    ),
                ],
            ),
            FilterCategory(
                id="costs",
                label="Costes",
                icon="coins",
                filters=[
                    FilterDefinition(
                        id="ter",
                        label="TER",
                        column="total_expense_ratio",
                        data_type="percent",
                        operators=["lt", "lte", "gt", "gte", "between"],
                    ),
                    FilterDefinition(
                        id="management_fee",
                        label="Comisión de gestión",
                        column="management_fee",
                        data_type="percent",
                        operators=["lt", "lte", "gt", "gte", "between"],
                    ),
                ],
            ),
            FilterCategory(
                id="returns",
                label="Rentabilidades",
                icon="trending-up",
                filters=[
                    FilterDefinition(
                        id="ytd_return",
                        label="Rentabilidad YTD",
                        column="ytd_rate_of_return",
                        data_type="percent",
                        operators=["gt", "gte", "lt", "lte", "between"],
                    ),
                    FilterDefinition(
                        id="return_1y",
                        label="Rentabilidad 1 año",
                        column="rate_1y",
                        data_type="percent",
                        operators=["gt", "gte", "lt", "lte", "between"],
                    ),
                ],
            ),
            FilterCategory(
                id="exposure",
                label="Exposición",
                icon="globe",
                children=[
                    FilterCategory(
                        id="exposure_countries",
                        label="Países",
                        filters=[
                            FilterDefinition(
                                id="exp_country",
                                label="País",
                                exposure_type="countries",
                                data_type="exposure",
                                operators=["exists", "gt", "gte"],
                                load_options_from="/api/v1/filters/exposure-options?type=countries",
                            ),
                        ],
                    ),
                    FilterCategory(
                        id="exposure_sectors",
                        label="Sectores",
                        filters=[
                            FilterDefinition(
                                id="exp_sector",
                                label="Sector",
                                exposure_type="equitysector",
                                data_type="exposure",
                                operators=["exists", "gt", "gte"],
                                load_options_from="/api/v1/filters/exposure-options?type=equitysector",
                            ),
                        ],
                    ),
                ],
            ),
        ]

    def _get_exposure_label(self, exposure_type: ExposureType, value: str) -> str:
        """Get human-readable label for an exposure value."""
        # Country codes to names
        country_labels = {
            "USA": "Estados Unidos",
            "GBR": "Reino Unido",
            "DEU": "Alemania",
            "FRA": "Francia",
            "ESP": "España",
            "JPN": "Japón",
            "CHN": "China",
            "CHE": "Suiza",
            "NLD": "Países Bajos",
            "ITA": "Italia",
        }

        if exposure_type == "countries" and value in country_labels:
            return country_labels[value]

        return value


# Singleton instance
schema_service = SchemaService()
