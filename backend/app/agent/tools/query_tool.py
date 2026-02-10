"""Execute query tool for the agent."""

import json
import logging
import time
from contextvars import ContextVar

from langchain_core.tools import tool
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.query_builder import compile_query
from app.schemas.query import QuerySpec

logger = logging.getLogger(__name__)

# Context variable to track tool calls per request
_tool_call_count: ContextVar[int] = ContextVar("tool_call_count", default=0)


def reset_tool_call_count():
    """Reset tool call counter (call at start of each agent request)."""
    _tool_call_count.set(0)


def get_tool_call_count() -> int:
    """Get current tool call count."""
    return _tool_call_count.get()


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
        # Track tool calls
        call_num = _tool_call_count.get() + 1
        _tool_call_count.set(call_num)
        start_time = time.perf_counter()

        logger.info(f"[PERF] execute_query call #{call_num} started")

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

            elapsed_ms = (time.perf_counter() - start_time) * 1000
            logger.info(f"[PERF] execute_query call #{call_num} completed: {total_count} results in {elapsed_ms:.0f}ms")

            # Emit QuerySpec via stream writer for SSE streaming
            try:
                from langgraph.config import get_stream_writer
                writer = get_stream_writer()
                writer({
                    "event": "query_spec",
                    "data": {
                        "query_spec": query_spec.model_dump(by_alias=True),
                        "total_count": total_count,
                    }
                })
            except Exception:
                pass  # No stream context (ainvoke path) — expected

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
