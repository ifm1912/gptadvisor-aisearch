"""Search service - business logic for search operations."""

import asyncio
import json
import logging
import re
import time
from collections import defaultdict
from collections.abc import AsyncGenerator

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.agent import run_search_agent, serialize_follow_ups, stream_search_agent
from app.core.config import settings
from app.core.exceptions import AgentError, DatabaseError
from app.services.brand_service import brand_service
from app.query_builder import build_matched_exposures_query, compile_query, extract_exposure_filters
from app.schemas import (
    AnalyzeResponse,
    Pagination,
    QuerySpec,
    QuickSearchResponse,
    SearchContext,
    SearchNLResponse,
    SearchStructuredResponse,
)

logger = logging.getLogger(__name__)


def _normalize_query_for_cache(query: str) -> str:
    """Normalize query for stable cache keys and allowlist checks."""
    return " ".join(query.strip().lower().split())


def _get_cacheable_queries() -> set[str]:
    """Get normalized allowlist queries configured for NL cache."""
    return {
        _normalize_query_for_cache(item)
        for item in settings.nl_search_cache_allowlist.split(",")
        if item.strip()
    }


def _get_model_for_cache_key() -> str:
    """Get active model name for cache key versioning."""
    if settings.llm_provider == "anthropic":
        return settings.anthropic_model
    return settings.openai_model


def _convert_follow_ups(agent_response) -> list[dict]:
    """Convert agent FollowUpSuggestion instances to dicts for API schemas."""
    return [
        {
            "display_text": fu.display_text,
            "full_query": fu.full_query,
            "query_spec": fu.query_spec,
        }
        for fu in agent_response.follow_ups
    ]


def _get_active_entity() -> str:
    """Get entity name from active brand profile, falling back to 'Santander'."""
    return brand_service.get_active_profile().get("entity") or "Santander"


def _fix_stale_count(ai_message: str, real_count: int) -> str:
    """
    Replace any stale result count in the AI message with the real count.

    The LLM sometimes echoes counts from conversation history instead of
    using the actual result count we provided. This post-processes the
    ai_message to fix that.

    Only replaces counts that appear in bold (**N fondos** or **N funds**)
    pattern, which is the standard format used by the LLM.
    """
    def _format_count(n: int) -> str:
        """Format count with dots as thousands separator (Spanish style)."""
        return f"{n:,}".replace(",", ".")

    real_formatted = _format_count(real_count)

    # Pattern: number (with optional dots/commas as thousands separators)
    # followed by common fund-related words in English or Spanish
    # This matches patterns like "4,158 funds", "4.158 fondos", "1,606 equity funds"
    pattern = r'([\d][,.\d]*)\s+(fond\w+|funds?\b|ETFs?\b|instrument\w+|result\w+|product\w+|opcione\w+)'

    def replacer(match: re.Match) -> str:
        found_num_str = match.group(1)
        # Normalize: remove dots/commas to get raw number
        raw = found_num_str.replace(".", "").replace(",", "")
        try:
            found_num = int(raw)
        except ValueError:
            return match.group(0)
        # Only replace if the number is wrong and looks like a count (> 0)
        if found_num != real_count and found_num > 0:
            logger.info(f"Fixing stale count in ai_message: {found_num} → {real_count}")
            return f"{real_formatted} {match.group(2)}"
        return match.group(0)

    return re.sub(pattern, replacer, ai_message)


class SearchService:
    """
    Service for handling search operations.

    Separates business logic from route handlers.
    """

    def __init__(self):
        self._nl_cache: dict[str, tuple[float, dict]] = {}
        self._nl_cache_lock = asyncio.Lock()

    async def _get_cached_nl_response(self, cache_key: str) -> dict | None:
        """Get cached NL response if present and not expired."""
        now = time.time()
        async with self._nl_cache_lock:
            # Opportunistic cleanup of expired entries
            expired_keys = [
                key for key, (expires_at, _) in self._nl_cache.items()
                if expires_at <= now
            ]
            for key in expired_keys:
                self._nl_cache.pop(key, None)

            entry = self._nl_cache.get(cache_key)
            if not entry:
                return None
            _, payload = entry
            return payload

    async def _set_cached_nl_response(self, cache_key: str, response: SearchNLResponse) -> None:
        """Store NL response in cache with configured TTL."""
        ttl = settings.nl_search_cache_ttl_seconds
        if ttl <= 0:
            return

        expires_at = time.time() + ttl
        async with self._nl_cache_lock:
            self._nl_cache[cache_key] = (expires_at, response.model_dump())

    def _should_cache_nl_query(self, query: str, context: SearchContext | None) -> bool:
        """Determine if this NL request is eligible for cache."""
        if not settings.nl_search_cache_enabled:
            return False

        if settings.nl_search_cache_ttl_seconds <= 0:
            return False

        if context and context.conversation_history:
            return False

        normalized_query = _normalize_query_for_cache(query)
        return normalized_query in _get_cacheable_queries()

    def _build_nl_cache_key(self, query: str, lang: str = "es") -> str:
        """Build NL cache key scoped by provider/model, language, and query."""
        normalized_query = _normalize_query_for_cache(query)
        model_name = _get_model_for_cache_key()
        return f"nl:{settings.llm_provider}:{model_name}:{lang}:{normalized_query}"

    async def clear_nl_cache(self) -> None:
        """Clear in-memory NL cache (useful for tests)."""
        async with self._nl_cache_lock:
            self._nl_cache.clear()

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
        3. If exposure filters exist, fetches matched exposures and enriches results
        4. Returns formatted results with pagination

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

            # Set pg_trgm similarity threshold for this transaction
            await db.execute(
                text(f"SET LOCAL pg_trgm.similarity_threshold = {settings.fuzzy_threshold}")
            )

            # Execute count query first
            count_result = await db.execute(text(compiled.count_sql), compiled.params)
            total_count = count_result.scalar() or 0

            # Execute main query
            result = await db.execute(text(compiled.sql), compiled.params)
            rows = result.mappings().all()

            # Convert rows to list of dicts
            data = [dict(row) for row in rows]

            # Extract exposure filters and enrich results if any exist
            exposure_filters = extract_exposure_filters(query_spec)
            has_exposure_data = False

            if exposure_filters and data:
                # Get instrument IDs from results
                instrument_ids = [row["id"] for row in data if "id" in row]

                if instrument_ids:
                    # Build and execute exposure query
                    exp_sql, exp_params = build_matched_exposures_query(
                        instrument_ids, exposure_filters
                    )

                    if exp_sql:
                        logger.debug(f"Exposure SQL: {exp_sql}")
                        logger.debug(f"Exposure params: {exp_params}")

                        exp_result = await db.execute(text(exp_sql), exp_params)
                        exp_rows = exp_result.mappings().all()

                        # Group exposures by instrument_id
                        exposures_by_instrument: dict[int, list[dict]] = defaultdict(list)
                        for exp_row in exp_rows:
                            instrument_id = exp_row["instrument_id"]
                            exposures_by_instrument[instrument_id].append({
                                "exposureType": exp_row["exposure_type"],
                                "exposureSubtype": exp_row["exposure_subtype"],
                                "weight": exp_row["weight"],
                            })

                        # Add matched_exposures to each result
                        for row in data:
                            instrument_id = row.get("id")
                            if instrument_id in exposures_by_instrument:
                                row["matched_exposures"] = exposures_by_instrument[instrument_id]
                            else:
                                row["matched_exposures"] = []

                        has_exposure_data = True

            return SearchStructuredResponse(
                data=data,
                query_spec=query_spec,
                pagination=Pagination.create(
                    page=query_spec.page,
                    page_size=query_spec.page_size,
                    total_count=total_count,
                ),
                has_exposure_data=has_exposure_data,
            )

        except Exception as e:
            logger.error(f"Search error: {e}")
            raise DatabaseError(
                message="Error executing search query",
                details={"error": str(e)},
            )

    async def search_nl(
        self,
        query: str,
        db: AsyncSession,
        context: SearchContext | None = None,
        lang: str = "es",
    ) -> SearchNLResponse:
        """
        Generate a QuerySpec from a natural language query.

        This method:
        1. Passes query to the LangGraph agent
        2. Agent uses schema embedded in system prompt
        3. Agent generates QuerySpec and tests it with execute_query()
        4. Agent iterates to refine the QuerySpec if needed
        5. Returns QuerySpec with AI message and follow-ups

        Note: Does NOT return the search results. The frontend should call
        /search/structured with the returned QuerySpec to get results.

        Args:
            query: Natural language query
            db: Database session for the agent's execute_query tool
            context: Optional conversation context for follow-up refinements

        Returns:
            SearchNLResponse with QuerySpec, AI message, and suggestions
        """
        try:
            logger.info(f"Processing NL query: {query}")
            if context and context.conversation_history:
                logger.info(f"With conversation context: {len(context.conversation_history)} turns")

            cache_key = (
                self._build_nl_cache_key(query, lang=lang)
                if self._should_cache_nl_query(query, context)
                else None
            )

            if cache_key:
                cached_payload = await self._get_cached_nl_response(cache_key)
                if cached_payload:
                    logger.info(f"NL cache hit for query: {query}")
                    return SearchNLResponse.model_validate(cached_payload)

            # Run the agent to generate QuerySpec (agent can test queries using db)
            agent_response = await run_search_agent(
                query, db, context, entity=_get_active_entity(), lang=lang
            )

            logger.info(f"Agent generated QuerySpec: {agent_response.query_spec}")

            response = SearchNLResponse(
                query_spec=agent_response.query_spec,
                ai_message=agent_response.ai_message,
                explanation=agent_response.explanation,
                follow_ups=_convert_follow_ups(agent_response),
                search_description=agent_response.search_description,
            )
            if cache_key:
                await self._set_cached_nl_response(cache_key, response)

            return response

        except Exception as e:
            logger.error(f"Agent error: {e}")
            raise AgentError(
                message="Error processing natural language query",
                details={"error": str(e), "query": query},
            )

    async def search_nl_stream(
        self,
        query: str,
        db: AsyncSession,
        context: SearchContext | None = None,
        lang: str = "es",
    ) -> AsyncGenerator[dict, None]:
        """
        Stream NL search results as SSE events.

        Checks cache first. If hit, yields all events immediately.
        Otherwise delegates to stream_search_agent and yields events as they arrive.
        Accumulates data to cache at the end if applicable.

        Args:
            query: Natural language query
            db: Database session
            context: Optional conversation context

        Yields:
            SSE event dicts with "event" and "data" keys
        """
        cache_key = (
            self._build_nl_cache_key(query, lang=lang)
            if self._should_cache_nl_query(query, context)
            else None
        )

        # Check cache
        if cache_key:
            cached_payload = await self._get_cached_nl_response(cache_key)
            if cached_payload:
                logger.info(f"NL stream cache hit for query: {query}")
                resp = SearchNLResponse.model_validate(cached_payload)
                yield {
                    "event": "query_spec",
                    "data": {
                        "query_spec": resp.query_spec.model_dump(by_alias=True),
                        "total_count": None,
                    },
                }
                yield {"event": "ai_message", "data": resp.ai_message}
                yield {"event": "explanation", "data": resp.explanation}
                yield {"event": "search_description", "data": resp.search_description}
                yield {
                    "event": "follow_ups",
                    "data": serialize_follow_ups(resp.follow_ups),
                }
                yield {"event": "done", "data": None}
                return

        # Stream from agent
        entity = _get_active_entity()
        accumulated = {}
        try:
            async for event in stream_search_agent(query, db, context, entity=entity, lang=lang):
                yield event

                # Accumulate for caching
                event_type = event.get("event")
                if event_type in ("query_spec", "ai_message", "explanation", "search_description", "follow_ups"):
                    accumulated[event_type] = event.get("data")

            # Cache if applicable
            if cache_key and "query_spec" in accumulated and "ai_message" in accumulated:
                try:
                    qs_data = accumulated["query_spec"].get("query_spec", {})
                    follow_ups_data = accumulated.get("follow_ups", [])
                    response = SearchNLResponse(
                        query_spec=QuerySpec.model_validate(qs_data),
                        ai_message=accumulated.get("ai_message", ""),
                        explanation=accumulated.get("explanation", ""),
                        follow_ups=follow_ups_data,
                        search_description=accumulated.get("search_description", ""),
                    )
                    await self._set_cached_nl_response(cache_key, response)
                except Exception as e:
                    logger.warning(f"Failed to cache stream response: {e}")

        except Exception as e:
            logger.error(f"Stream search error: {e}")
            yield {"event": "error", "data": f"Error procesando la consulta: {str(e)}"}

    async def quick_search(
        self,
        db: AsyncSession,
        term: str,
        page: int = 1,
        page_size: int = 25,
    ) -> QuickSearchResponse:
        """
        Quick text search across name, ISIN, and management company.

        Search strategy:
        - ISIN: Case-insensitive prefix match (ILIKE 'term%')
        - Name: Fuzzy similarity search (pg_trgm %)
        - Management company: Word similarity search (pg_trgm %>)

        Results are ordered by:
        1. Exact ISIN prefix matches first
        2. Then by name similarity score
        3. Then alphabetically by name

        Args:
            db: Database session
            term: Search term (minimum 2 characters)
            page: Page number (1-based)
            page_size: Results per page (max 100)

        Returns:
            QuickSearchResponse with results and pagination
        """
        try:
            logger.debug(f"Quick search: term='{term}', page={page}, page_size={page_size}")

            # Calculate offset
            offset = (page - 1) * page_size

            # Build the search query with OR conditions
            # Using parameterized queries for safety
            # Use settings.table_instruments to support different schemas
            # Note: ORDER BY expressions must be in SELECT when using DISTINCT
            search_sql = f"""
                SELECT DISTINCT
                    i.id,
                    i.name,
                    i.isin,
                    i.management_company_name,
                    i.asset_type,
                    i.total_expense_ratio,
                    i.ytd_rate_of_return,
                    i.rate_1y,
                    i.rate_3ya,
                    i.geography,
                    -- Computed columns for ordering (required by DISTINCT)
                    CASE WHEN LOWER(i.isin) LIKE LOWER(:term_prefix) THEN 0 ELSE 1 END AS isin_match_rank,
                    similarity(i.name, :term) AS name_similarity
                FROM {settings.table_instruments} i
                WHERE
                    -- ISIN: prefix match (case-insensitive)
                    LOWER(i.isin) LIKE LOWER(:term_prefix)
                    OR
                    -- Name: fuzzy similarity (pg_trgm)
                    i.name % :term
                    OR
                    -- Management company: word similarity (pg_trgm)
                    i.management_company_name %> :term
                ORDER BY
                    isin_match_rank,
                    name_similarity DESC,
                    i.name ASC
                LIMIT :limit OFFSET :offset
            """

            # Count query for pagination
            count_sql = f"""
                SELECT COUNT(DISTINCT i.id)
                FROM {settings.table_instruments} i
                WHERE
                    LOWER(i.isin) LIKE LOWER(:term_prefix)
                    OR i.name % :term
                    OR i.management_company_name %> :term
            """

            # Params with term_prefix for ISIN LIKE
            params = {
                "term": term,
                "term_prefix": f"{term}%",
                "limit": page_size,
                "offset": offset,
            }

            # Set pg_trgm similarity threshold for this transaction
            await db.execute(
                text(f"SET LOCAL pg_trgm.similarity_threshold = {settings.fuzzy_threshold}")
            )

            # Execute count query
            count_result = await db.execute(text(count_sql), params)
            total_count = count_result.scalar() or 0

            # Execute search query
            result = await db.execute(text(search_sql), params)
            rows = result.mappings().all()

            # Convert to list of dicts
            data = [dict(row) for row in rows]

            logger.debug(f"Quick search found {total_count} results, returning {len(data)}")

            return QuickSearchResponse(
                data=data,
                pagination=Pagination.create(
                    page=page,
                    page_size=page_size,
                    total_count=total_count,
                ),
                search_term=term,
            )

        except Exception as e:
            logger.error(f"Quick search error: {e}")
            raise DatabaseError(
                message="Error executing quick search",
                details={"error": str(e), "term": term},
            )

    async def analyze_query_spec(
        self,
        db: AsyncSession,
        applied_query_spec: QuerySpec,
        result_count: int,
        context: SearchContext | None = None,
        lang: str = "es",
    ) -> AnalyzeResponse:
        """
        Analyze an already-applied QuerySpec and provide AI insights.

        This method is called when the frontend applies a pre-computed QuerySpec
        from a follow-up and wants the agent to analyze the results in parallel.

        The agent receives the QuerySpec that was applied and the result count,
        then provides:
        - ai_message: Explanation of the results
        - explanation: Detailed context
        - follow_ups: New suggestions with pre-computed querySpecs
        - search_description: Summary of the current search

        Args:
            db: Database session for the agent's execute_query tool
            applied_query_spec: The QuerySpec that was already applied
            result_count: Number of results from the applied QuerySpec
            context: Optional conversation context

        Returns:
            AnalyzeResponse with AI analysis and new follow-ups
        """
        try:
            # Execute real query to get accurate count and sample rows
            # (frontend count may be stale due to race condition)
            sample_rows: list[dict] = []
            try:
                sample_spec = applied_query_spec.model_copy(update={"page": 1, "page_size": 25})
                compiled = compile_query(sample_spec)
                await db.execute(
                    text(f"SET LOCAL pg_trgm.similarity_threshold = {settings.fuzzy_threshold}")
                )
                count_result = await db.execute(text(compiled.count_sql), compiled.params)
                result_count = count_result.scalar() or 0
                result = await db.execute(text(compiled.sql), compiled.params)
                sample_rows = [dict(row) for row in result.mappings().all()]
            except Exception as e:
                logger.warning(f"Sample query failed in analyze, using frontend count: {e}")

            logger.info(f"Analyzing applied QuerySpec with {result_count} results ({len(sample_rows)} sample rows)")

            # Build the analyze prompt for the agent
            query_spec_json = applied_query_spec.model_dump_json(indent=2)

            # Format sample rows for the prompt
            sample_text = ""
            if sample_rows:
                sample_text = f"\n\nSample results (first {len(sample_rows)} of {result_count}):\n{json.dumps(sample_rows, default=str, ensure_ascii=False, indent=2)}"

            analyze_prompt = f"""ANALYZE APPLIED QUERYSPEC

Applied QuerySpec:
{query_spec_json}

CURRENT RESULT COUNT: {result_count}
{sample_text}

CRITICAL: The current search returns exactly {result_count} results. You MUST use this number ({result_count}) in your ai_message. Any other count from conversation history is STALE and WRONG. The filters have changed since the last turn.

Analyze these results and provide follow-up suggestions. Remember:
1. Return the SAME applied_query_spec as query_spec (no changes)
2. Generate ai_message explaining what was found — mention {result_count} results
3. Generate follow_ups with NEW querySpecs (building on the applied one)
4. Generate search_description summarizing the current search"""

            # Run the agent with the analyze prompt
            agent_response = await run_search_agent(
                analyze_prompt, db, context, entity=_get_active_entity(), lang=lang
            )

            logger.info(f"Agent analysis complete: {agent_response.ai_message}")

            # Post-process: fix stale count in ai_message if the LLM ignored our instruction
            ai_message = _fix_stale_count(agent_response.ai_message, result_count)

            return AnalyzeResponse(
                ai_message=ai_message,
                explanation=agent_response.explanation,
                follow_ups=_convert_follow_ups(agent_response),
                search_description=agent_response.search_description,
            )

        except Exception as e:
            logger.error(f"Analyze error: {e}")
            raise AgentError(
                message="Error analyzing query results",
                details={"error": str(e), "result_count": result_count},
            )


# Singleton instance
search_service = SearchService()
