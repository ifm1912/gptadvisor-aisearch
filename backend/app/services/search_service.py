"""Search service - business logic for search operations."""

import logging
from typing import Any

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import DatabaseError
from app.query_builder import compile_query
from app.schemas import Pagination, QuerySpec, SearchNLResponse, SearchStructuredResponse

logger = logging.getLogger(__name__)


class SearchService:
    """
    Service for handling search operations.

    Separates business logic from route handlers.
    """

    async def search_structured(
        self,
        db: AsyncSession,
        query_spec: QuerySpec,
    ) -> SearchStructuredResponse:
        """
        Execute a structured search using QuerySpec.

        This method:
        1. Compiles QuerySpec to SQL using the query builder
        2. Executes the query against the database
        3. Returns formatted results with pagination

        Args:
            db: Database session
            query_spec: The query specification

        Returns:
            SearchStructuredResponse with results and pagination
        """
        try:
            # Compile QuerySpec to SQL
            compiled = compile_query(query_spec)

            logger.debug(f"Compiled SQL: {compiled.sql}")
            logger.debug(f"Params: {compiled.params}")

            # Execute count query first
            count_result = await db.execute(text(compiled.count_sql), compiled.params)
            total_count = count_result.scalar() or 0

            # Execute main query
            result = await db.execute(text(compiled.sql), compiled.params)
            rows = result.mappings().all()

            # Convert rows to list of dicts
            data = [dict(row) for row in rows]

            return SearchStructuredResponse(
                data=data,
                query_spec=query_spec,
                pagination=Pagination.create(
                    page=query_spec.page,
                    page_size=query_spec.page_size,
                    total_count=total_count,
                ),
            )

        except Exception as e:
            logger.error(f"Search error: {e}")
            raise DatabaseError(
                message="Error executing search query",
                details={"error": str(e)},
            )

    async def search_nl(
        self,
        db: AsyncSession,
        query: str,
        page: int = 1,
        page_size: int = 25,
    ) -> SearchNLResponse:
        """
        Execute a natural language search.

        This method:
        1. Passes query to the LangGraph agent
        2. Agent generates QuerySpec
        3. Executes the query
        4. Returns results with AI message and follow-ups

        Args:
            db: Database session
            query: Natural language query
            page: Page number
            page_size: Results per page

        Returns:
            SearchNLResponse with results, AI message, and suggestions
        """
        # TODO: Implement with LangGraph agent in Iteration 4
        # For now, return mock response indicating NL search is not yet implemented
        mock_query_spec = QuerySpec(page=page, page_size=page_size)

        return SearchNLResponse(
            data=[],
            query_spec=mock_query_spec,
            pagination=Pagination.create(
                page=page,
                page_size=page_size,
                total_count=0,
            ),
            ai_message=f'La búsqueda por lenguaje natural aún no está implementada. Query: "{query}"',
            follow_ups=[
                "Usa la búsqueda estructurada mientras tanto",
                "La funcionalidad de IA estará disponible pronto",
            ],
        )


# Singleton instance
search_service = SearchService()
