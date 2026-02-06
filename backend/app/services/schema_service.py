"""Schema service - provides metadata about the database schema."""

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.query_builder.operators import COLUMN_TYPES, DataType
from app.schemas import (
    ColumnOption,
    ColumnOptionsResponse,
    ExposureOption,
    ExposureOptionsResponse,
    ExposureType,
    FilterCategoriesResponse,
    FilterCategory,
    FilterDefinition,
    FilterOption,
    Operator,
    SchemaResponse,
    TextSearchOption,
    TextSearchResponse,
)
from app.schemas.schema import ColumnSchema, ExposureTypeSchema, TableSchema
from app.services.column_labels import CATEGORY_MAPPING, get_column_label


# Mapping from DataType to filter dataType string
DATA_TYPE_MAP: dict[DataType, str] = {
    DataType.TEXT: "text",
    DataType.NUMBER: "number",
    DataType.PERCENT: "percent",
    DataType.CATEGORY: "category",
    DataType.DATE: "date",
    DataType.BOOLEAN: "boolean",
    DataType.EXPOSURE: "exposure",
}

# Operators available per data type
OPERATORS_BY_TYPE: dict[DataType, list[Operator]] = {
    DataType.TEXT: ["contains", "not_contains", "equals", "not_equals", "is_empty", "is_not_empty"],
    DataType.NUMBER: ["equals", "not_equals", "gt", "gte", "lt", "lte", "between", "is_empty", "is_not_empty"],
    DataType.PERCENT: ["equals", "not_equals", "gt", "gte", "lt", "lte", "between", "is_empty", "is_not_empty"],
    DataType.CATEGORY: ["equals", "not_equals", "in", "not_in", "is_empty", "is_not_empty"],
    DataType.DATE: ["equals", "gt", "gte", "lt", "lte", "between", "is_empty", "is_not_empty"],
    DataType.BOOLEAN: ["equals", "is_empty", "is_not_empty"],
    DataType.EXPOSURE: ["exists", "gt", "gte", "lt", "lte"],
}

# Columns with fuzzy search
FUZZY_COLUMNS = {"name", "management_company_name", "focus_list", "equity_issuer_description"}


class SchemaService:
    """
    Service for providing schema metadata.

    Used by:
    - Agent's get_schema tool
    - Filter categories endpoint
    - Exposure options endpoint
    - Column options endpoint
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

    async def get_column_options(
        self,
        db: AsyncSession,
        column: str,
    ) -> ColumnOptionsResponse:
        """
        Get unique values for a categorical column from the database.

        Only works for columns with DataType.CATEGORY.
        """
        # Validate column exists
        if column not in COLUMN_TYPES:
            raise ValueError(f"Column '{column}' not found")

        # Validate column is categorical
        if COLUMN_TYPES[column] != DataType.CATEGORY:
            raise ValueError(f"Column '{column}' is not categorical")

        # Query unique values with counts
        query = text(f"""
            SELECT
                {column} as value,
                {column} as label,
                COUNT(*) as count
            FROM {settings.table_instruments}
            WHERE {column} IS NOT NULL
            GROUP BY {column}
            ORDER BY count DESC
            LIMIT 100
        """)

        result = await db.execute(query)
        rows = result.fetchall()

        options = [
            ColumnOption(
                value=str(row.value),
                label=str(row.label),
                count=row.count,
            )
            for row in rows
        ]

        return ColumnOptionsResponse(
            column=column,
            options=options,
        )

    async def search_text_column(
        self,
        db: AsyncSession,
        column: str,
        query: str,
        limit: int = 20,
    ) -> TextSearchResponse:
        """
        Search unique values in a TEXT column using ILIKE.

        Only works for columns in FUZZY_COLUMNS (security).
        Returns matching values ordered by frequency.
        """
        # Validate column allows text search
        if column not in FUZZY_COLUMNS:
            raise ValueError(f"Column '{column}' does not support text search")

        # Query with ILIKE and DISTINCT, ordered by frequency
        query_sql = text(f"""
            SELECT DISTINCT {column} as value, COUNT(*) as count
            FROM {settings.table_instruments}
            WHERE {column} ILIKE :pattern
              AND {column} IS NOT NULL
            GROUP BY {column}
            ORDER BY count DESC
            LIMIT :limit
        """)

        result = await db.execute(query_sql, {
            "pattern": f"%{query}%",
            "limit": limit,
        })
        rows = result.fetchall()

        options = [
            TextSearchOption(
                value=str(row.value),
                label=str(row.value),
                count=row.count,
            )
            for row in rows
        ]

        return TextSearchResponse(
            column=column,
            query=query,
            options=options,
        )

    async def get_text_column_options(
        self,
        db: AsyncSession,
        column: str,
        limit: int = 100,
    ) -> ColumnOptionsResponse:
        """
        Get most frequent values for a TEXT column (no filter).

        Only works for columns in FUZZY_COLUMNS (security).
        Returns values ordered alphabetically.
        """
        # Validate column allows text search
        if column not in FUZZY_COLUMNS:
            raise ValueError(f"Column '{column}' does not support text search")

        # Query unique values ordered alphabetically
        query_sql = text(f"""
            SELECT {column} as value, COUNT(*) as count
            FROM {settings.table_instruments}
            WHERE {column} IS NOT NULL
            GROUP BY {column}
            ORDER BY {column} ASC
            LIMIT :limit
        """)

        result = await db.execute(query_sql, {"limit": limit})
        rows = result.fetchall()

        options = [
            ColumnOption(
                value=str(row.value),
                label=str(row.value),
                count=row.count,
            )
            for row in rows
        ]

        return ColumnOptionsResponse(
            column=column,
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
                type="country",
                description="Geographic exposure by country",
                subtypes=["USA", "GBR", "DEU", "FRA", "ESP", "JPN", "CHN", "CHE", "NLD", "ITA"],
                use_fuzzy=False,
            ),
            ExposureTypeSchema(
                type="equitySector",
                description="Equity sector exposure",
                subtypes=["Technology", "Healthcare", "Financial Services", "Consumer Cyclical", "Industrials", "Energy"],
                use_fuzzy=False,
            ),
            ExposureTypeSchema(
                type="bondSector",
                description="Fixed income sector exposure",
                subtypes=["Corporate Bond", "Government", "Agency Mortgage Backed", "Covered Bond"],
                use_fuzzy=False,
            ),
            ExposureTypeSchema(
                type="currency",
                description="Currency exposure",
                subtypes=["USD", "EUR", "GBP", "JPY", "CHF"],
                use_fuzzy=False,
            ),
            ExposureTypeSchema(
                type="assetType",
                description="Asset type exposure",
                subtypes=["EQUITY", "FIXED INCOME", "MONETARY", "Cash", "Bond", "Stock"],
                use_fuzzy=False,
            ),
            ExposureTypeSchema(
                type="topTenPositions",
                description="Top 10 holdings - use fuzzy search",
                subtypes=None,
                use_fuzzy=True,
            ),
        ]

    def _build_filter_categories(self) -> list[FilterCategory]:
        """
        Build filter categories from COLUMN_TYPES and CATEGORY_MAPPING.

        Generates comprehensive filter categories for the UI automatically
        from the column definitions in operators.py.
        """
        categories: list[FilterCategory] = []

        for cat_id, cat_config in CATEGORY_MAPPING.items():
            filters: list[FilterDefinition] = []

            for column in cat_config.get("columns", []):
                if column not in COLUMN_TYPES:
                    continue

                data_type = COLUMN_TYPES[column]
                filter_data_type = DATA_TYPE_MAP.get(data_type, "text")
                operators = OPERATORS_BY_TYPE.get(data_type, [])

                # Add fuzzy operator for text columns that support it
                if column in FUZZY_COLUMNS and "fuzzy" not in operators:
                    operators = list(operators) + ["fuzzy"]

                filter_def = FilterDefinition(
                    id=column,
                    label=get_column_label(column),
                    column=column,
                    data_type=filter_data_type,
                    operators=operators,
                )

                # For category columns, add load_options_from endpoint
                if data_type == DataType.CATEGORY:
                    filter_def.load_options_from = f"/api/v1/filters/column-options?column={column}"

                filters.append(filter_def)

            if filters:
                categories.append(
                    FilterCategory(
                        id=cat_id,
                        label=cat_config["label"],
                        icon=cat_config.get("icon"),
                        filters=filters,
                    )
                )

        # Add exposure category with children
        exposure_category = self._build_exposure_category()
        categories.append(exposure_category)

        return categories

    def _build_exposure_category(self) -> FilterCategory:
        """Build the exposure filter category with subcategories."""
        return FilterCategory(
            id="exposure",
            label="Exposicion",
            icon="pie-chart",
            children=[
                FilterCategory(
                    id="exp_countries",
                    label="Paises",
                    filters=[
                        FilterDefinition(
                            id="exp_country",
                            label="Pais",
                            exposure_type="country",
                            data_type="exposure",
                            operators=["exists", "gt", "gte", "lt", "lte"],
                            load_options_from="/api/v1/filters/exposure-options?type=country",
                        ),
                    ],
                ),
                FilterCategory(
                    id="exp_equitysector",
                    label="Sectores RV",
                    filters=[
                        FilterDefinition(
                            id="exp_sector",
                            label="Sector RV",
                            exposure_type="equitySector",
                            data_type="exposure",
                            operators=["exists", "gt", "gte", "lt", "lte"],
                            load_options_from="/api/v1/filters/exposure-options?type=equitySector",
                        ),
                    ],
                ),
                FilterCategory(
                    id="exp_bondsector",
                    label="Sectores RF",
                    filters=[
                        FilterDefinition(
                            id="exp_bond_sector",
                            label="Sector RF",
                            exposure_type="bondSector",
                            data_type="exposure",
                            operators=["exists", "gt", "gte", "lt", "lte"],
                            load_options_from="/api/v1/filters/exposure-options?type=bondSector",
                        ),
                    ],
                ),
                FilterCategory(
                    id="exp_currencies",
                    label="Divisas",
                    filters=[
                        FilterDefinition(
                            id="exp_currency",
                            label="Divisa",
                            exposure_type="currency",
                            data_type="exposure",
                            operators=["exists", "gt", "gte", "lt", "lte"],
                            load_options_from="/api/v1/filters/exposure-options?type=currency",
                        ),
                    ],
                ),
                FilterCategory(
                    id="exp_assettype",
                    label="Tipo de Activo",
                    filters=[
                        FilterDefinition(
                            id="exp_asset",
                            label="Tipo de Activo",
                            exposure_type="assetType",
                            data_type="exposure",
                            operators=["exists", "gt", "gte", "lt", "lte"],
                            load_options_from="/api/v1/filters/exposure-options?type=assetType",
                        ),
                    ],
                ),
                FilterCategory(
                    id="exp_top10",
                    label="Top 10 Posiciones",
                    filters=[
                        FilterDefinition(
                            id="exp_position",
                            label="Posicion",
                            exposure_type="topTenPositions",
                            data_type="exposure",
                            operators=["fuzzy", "gt", "gte", "lt", "lte"],
                        ),
                    ],
                ),
            ],
        )

    def _get_exposure_label(self, exposure_type: ExposureType, value: str) -> str:
        """Get human-readable label for an exposure value."""
        # Country codes to names
        country_labels = {
            "USA": "Estados Unidos",
            "GBR": "Reino Unido",
            "DEU": "Alemania",
            "FRA": "Francia",
            "ESP": "Espana",
            "JPN": "Japon",
            "CHN": "China",
            "CHE": "Suiza",
            "NLD": "Paises Bajos",
            "ITA": "Italia",
        }

        if exposure_type == "country" and value in country_labels:
            return country_labels[value]

        return value


# Singleton instance
schema_service = SchemaService()
