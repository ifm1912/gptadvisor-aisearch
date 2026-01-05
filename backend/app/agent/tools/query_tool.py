"""Execute query tool for the agent."""

import json
import logging

from langchain_core.tools import tool
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.query_builder import compile_query
from app.schemas.query import QuerySpec

logger = logging.getLogger(__name__)


def create_execute_query_tool(db: AsyncSession):
    """
    Factory that creates execute_query tool with database access.

    Args:
        db: AsyncSession for database operations

    Returns:
        A LangChain tool that can execute QuerySpecs
    """

    @tool
    async def execute_query(query_spec_json: str) -> str:
        """
        Execute a QuerySpec against the database and return results.

        Use this tool to test your QuerySpec and see if the results
        answer the user's question. You can iterate and refine the
        QuerySpec based on the results.

        Args:
            query_spec_json: JSON string of the QuerySpec to execute

        Returns:
            JSON with:
            - total_count: Total number of matching funds
            - results: First 20 rows with all requested columns
            - error: Error message if query failed (null otherwise)
        """
        try:
            # Parse QuerySpec from JSON
            data = json.loads(query_spec_json)
            query_spec = QuerySpec.model_validate(data)

            # Force page 1 and limit to 20 results for testing
            query_spec = query_spec.model_copy(update={"page": 1, "page_size": 20})

            logger.debug(f"Executing QuerySpec: {query_spec.model_dump_json()}")

            # Compile to SQL
            compiled = compile_query(query_spec)

            logger.debug(f"Executing query: {compiled.sql}")
            logger.debug(f"With params: {compiled.params}")

            # Execute count query
            count_result = await db.execute(text(compiled.count_sql), compiled.params)
            total_count = count_result.scalar() or 0

            # Execute main query
            result = await db.execute(text(compiled.sql), compiled.params)
            rows = result.mappings().all()

            # Convert to list of dicts
            results = [dict(row) for row in rows]

            logger.info(f"Query returned {total_count} total results")
            logger.debug(f"Results: {results}")

            return json.dumps(
                {"total_count": total_count, "results": results, "error": None},
                default=str,
                ensure_ascii=False,
            )

        except json.JSONDecodeError as e:
            logger.warning(f"Invalid JSON in execute_query: {e}")
            return json.dumps(
                {
                    "total_count": 0,
                    "results": [],
                    "error": f"Invalid JSON: {str(e)}. Please provide a valid QuerySpec JSON.",
                }
            )

        except Exception as e:
            logger.error(f"Error executing query: {e}")
            return json.dumps(
                {
                    "total_count": 0,
                    "results": [],
                    "error": f"Query error: {str(e)}. Check your QuerySpec structure.",
                }
            )

    return execute_query
