"""LangGraph agent for natural language fund search.

Uses LangChain 1.x create_agent with structured output.
Includes Anthropic prompt caching for reduced latency and costs.
"""
import asyncio
import logging
import time
from collections.abc import AsyncGenerator

from pydantic import BaseModel, Field
from langchain.agents import create_agent
from langchain.chat_models import init_chat_model
from langchain.messages import SystemMessage
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.input_sanitizer import sanitize_user_query
from app.query_builder import compile_query
from app.query_builder.operators import COLUMN_TYPES
from app.schemas.query import QuerySpec, FilterCondition, FilterGroup
from app.schemas.search import SearchContext

from .prompts import load_system_prompt
from .tools import create_execute_query_tool, get_tool_call_count, reset_tool_call_count

logger = logging.getLogger(__name__)


def _get_model():
    """
    Initialize and return the chat model based on configuration.

    Uses init_chat_model with explicit API key from settings,
    keeping all configuration centralized in the Settings object.

    Returns:
        Initialized chat model (ChatAnthropic or ChatOpenAI).
    """
    if settings.llm_provider == "anthropic":
        logger.info(f"Using Anthropic model: {settings.anthropic_model}")
        return init_chat_model(
            model=settings.anthropic_model,
            model_provider="anthropic",
            api_key=settings.anthropic_api_key,
        )

    # Default: OpenAI
    logger.info(f"Using OpenAI model: {settings.openai_model}")
    return init_chat_model(
        model=settings.openai_model,
        model_provider="openai",
        api_key=settings.openai_api_key,
    )


def _create_system_prompt_with_caching(prompt_text: str) -> SystemMessage | str:
    """
    Create system prompt with caching support for Anthropic.

    For Anthropic: Returns SystemMessage with cache_control to enable
    prompt caching, reducing latency by ~80% and costs by ~90%.
    For OpenAI: Returns plain string (caching is automatic for prompts ≥1024 tokens).

    Args:
        prompt_text: The system prompt text to wrap.

    Returns:
        SystemMessage with cache_control for Anthropic, or plain string for OpenAI.
    """
    if settings.llm_provider == "anthropic":
        logger.info("Creating system prompt with Anthropic cache_control")
        return SystemMessage(
            content=[
                {
                    "type": "text",
                    "text": prompt_text,
                    "cache_control": {"type": "ephemeral"}
                }
            ]
        )

    # OpenAI: caching is automatic, no special structure needed
    return prompt_text


class FollowUpSuggestion(BaseModel):
    """A complete search suggestion for refining results."""

    display_text: str = Field(
        description=(
            "Short text for the chip UI (max 60 chars). "
            "Shows only the refinement part. Example: 'Con TER menor al 0.50%'"
        )
    )
    full_query: str = Field(
        description=(
            "Complete self-contained query including original context + refinement. "
            "Example: 'Fondos de tecnología con exposición a USA y TER menor al 0.50%'"
        )
    )
    query_spec: QuerySpec | None = Field(
        default=None,
        description=(
            "Pre-computed and VALIDATED QuerySpec for immediate filter application. "
            "Must be tested with execute_query before including. "
            "If validation fails, set to null."
        )
    )


class AgentResponse(BaseModel):
    """Structured output from the agent."""

    query_spec: QuerySpec = Field(
        description="The structured QuerySpec to execute the search"
    )
    ai_message: str = Field(
        description=(
            "Very short message in Spanish (1 sentence, max 150 chars). "
            "Include result count naturally. Example: "
            "'He encontrado 45 fondos de tecnología con TER bajo.'"
        )
    )
    explanation: str = Field(
        default="",
        description=(
            "Detailed explanation in Spanish (4-6 lines, ~400 chars). "
            "Explain: 1) What filters were applied and why, "
            "2) How to interpret the results."
        )
    )
    follow_ups: list[FollowUpSuggestion] = Field(
        default_factory=list,
        description="2-3 suggestions with display_text, full_query, and query_spec for each"
    )
    search_description: str = Field(
        default="",
        description=(
            "One-line summary of the search in plain Spanish (max 80 chars). "
            "No technical terms. Example: 'Fondos de tecnología con exposición a EE.UU.'"
        )
    )


def create_search_agent(db: AsyncSession, entity: str = "Santander", lang: str = "es"):
    """
    Create the search agent with LangChain's create_agent.

    Uses LangChain 1.x API with:
    - model: initialized chat model with API key from settings
    - tools: list of tools (execute_query)
    - system_prompt: SystemMessage with cache_control for Anthropic
    - response_format: Pydantic model for structured output

    Args:
        db: AsyncSession for database operations (used by execute_query tool)
        entity: Entity name to inject into the system prompt.

    Returns:
        A compiled agent graph ready to invoke.
    """
    # Create execute_query tool with db closure
    execute_query = create_execute_query_tool(db)

    # Initialize model with API key from settings
    model = _get_model()

    # Load system prompt from markdown file (includes full schema)
    system_prompt_text = load_system_prompt(entity, lang=lang)

    # Apply caching based on provider (Anthropic uses cache_control)
    system_prompt = _create_system_prompt_with_caching(system_prompt_text)

    # Create the agent using LangChain 1.x create_agent
    # response_format enables structured output via AgentResponse
    agent = create_agent(
        model=model,
        tools=[execute_query],
        system_prompt=system_prompt,
        response_format=AgentResponse,
    )

    return agent


def _log_cache_usage(messages: list) -> None:
    """
    Log cache usage statistics from agent messages.

    For Anthropic: logs cache_creation_input_tokens and cache_read_input_tokens
    For OpenAI: logs cached_tokens

    Args:
        messages: List of messages from agent invocation.
    """
    if not messages or settings.llm_provider != "anthropic":
        return

    for msg in messages:
        if hasattr(msg, "usage_metadata") and msg.usage_metadata:
            usage = msg.usage_metadata
            details = usage.get("input_token_details", {})

            if details:
                cache_created = details.get("cache_creation_input_tokens", 0)
                cache_read = details.get("cache_read_input_tokens", 0)

                if cache_created > 0:
                    logger.info(f"Anthropic cache CREATED: {cache_created} tokens")
                if cache_read > 0:
                    logger.info(f"Anthropic cache HIT: {cache_read} tokens read from cache")

                if cache_created == 0 and cache_read == 0:
                    logger.debug("No cache activity in this request")
            break  # Only log first message with usage


def _build_conversation_context(context: SearchContext) -> str:
    """
    Build conversation history text for refinement prompts.

    Args:
        context: SearchContext with conversation history.

    Returns:
        Formatted string with conversation history for the LLM.
    """
    lines = ["CONVERSATION HISTORY:", ""]

    for i, turn in enumerate(context.conversation_history, 1):
        lines.append(f"--- Turn {i} ---")
        lines.append(f"User: {turn.user_query}")
        lines.append(f"Assistant: {turn.ai_response}")
        if turn.applied_query_spec is not None:
            lines.append(f"Applied querySpec: {turn.applied_query_spec.model_dump_json()}")
        lines.append(f"Applied filters: {turn.applied_filters.model_dump_json()}")
        lines.append("")

    return "\n".join(lines)


def _build_user_content(query: str, context: SearchContext | None = None) -> str:
    """
    Build user message content from query and optional conversation context.

    Args:
        query: The user's natural language search query.
        context: Optional conversation context for follow-up refinements.

    Returns:
        Formatted user content string for the agent.
    """
    sanitized = sanitize_user_query(query)

    if context and context.conversation_history:
        conversation_text = _build_conversation_context(context)
        last_turn = context.conversation_history[-1]
        if last_turn.applied_query_spec is not None:
            current_state_text = f"""CURRENT QUERYSPEC (from last turn):
{last_turn.applied_query_spec.model_dump_json(indent=2)}"""
        else:
            current_state_text = f"""CURRENT FILTERS (from last turn):
{last_turn.applied_filters.model_dump_json(indent=2)}"""

        user_content = f"""REFINEMENT REQUEST

{conversation_text}
--- Current request ---
User: {sanitized}

{current_state_text}

IMPORTANT: This is a REFINEMENT of the conversation above.
- ADD new filters to the existing ones
- Keep all previous filters unless user explicitly asks to remove them
- Use AND logic to combine filters"""
        logger.info(f"Processing refinement request with {len(context.conversation_history)} turns")
    else:
        user_content = sanitized

    return user_content


async def run_search_agent(
    query: str,
    db: AsyncSession,
    context: SearchContext | None = None,
    entity: str = "Santander",
    lang: str = "es",
) -> AgentResponse:
    """
    Run the search agent with a natural language query.

    Args:
        query: The user's natural language search query.
        db: AsyncSession for database operations (used by execute_query tool).
        context: Optional conversation context for follow-up refinements.
        entity: Entity name to inject into the system prompt.

    Returns:
        AgentResponse with query_spec, ai_message, and follow_ups.

    Raises:
        ValueError: If the agent fails to generate a valid response.
    """
    # Reset tool call counter and start timing
    reset_tool_call_count()
    start_time = time.perf_counter()
    is_analyze = query.startswith("ANALYZE APPLIED QUERYSPEC")
    request_type = "ANALYZE" if is_analyze else "NL_SEARCH"

    logger.info(f"[PERF] {request_type} request started")

    agent = create_search_agent(db, entity, lang=lang)

    user_content = _build_user_content(query, context)

    result = await agent.ainvoke(
        {"messages": [{"role": "user", "content": user_content}]},
        config={"recursion_limit": settings.agent_max_iterations},
    )

    # Log cache usage for monitoring (Anthropic prompt caching)
    _log_cache_usage(result.get("messages", []))

    # In LangGraph 1.0+, structured output is in "structured_response"
    if "structured_response" in result and result["structured_response"]:
        return await _finalize_response(db, result["structured_response"], request_type, start_time)

    # Fallback: try to extract from messages
    messages = result.get("messages", [])
    if not messages:
        raise ValueError("Agent returned no messages")

    logger.debug(f"Agent messages: {messages}")

    last_message = messages[-1]

    # Try to get parsed structured output from message
    if hasattr(last_message, "parsed") and last_message.parsed:
        return await _finalize_response(db, last_message.parsed, request_type, start_time)

    # Fallback: try to parse the content as AgentResponse
    if hasattr(last_message, "content"):
        try:
            response = AgentResponse.model_validate_json(last_message.content)
            return await _finalize_response(db, response, request_type, start_time)
        except Exception:
            pass

    raise ValueError(
        f"Could not extract AgentResponse from agent output: {last_message}"
    )


async def stream_search_agent(
    query: str,
    db: AsyncSession,
    context: SearchContext | None = None,
    entity: str = "Santander",
    lang: str = "es",
) -> AsyncGenerator[dict, None]:
    """
    Stream search agent results via SSE events.

    Yields events as dicts with "event" and "data" keys:
    - status: Progress messages
    - query_spec: QuerySpec + total_count (emitted from execute_query tool)
    - ai_message: AI response text
    - explanation: Detailed explanation
    - search_description: One-line search summary
    - follow_ups: Follow-up suggestions
    - done: Stream complete
    - error: Error occurred

    Args:
        query: The user's natural language search query.
        db: AsyncSession for database operations.
        context: Optional conversation context for follow-up refinements.
        entity: Entity name to inject into the system prompt.

    Yields:
        SSE event dicts.
    """
    reset_tool_call_count()
    start_time = time.perf_counter()

    try:
        yield {"event": "status", "data": "Analizando tu consulta..."}

        agent = create_search_agent(db, entity, lang=lang)
        user_content = _build_user_content(query, context)

        query_spec_emitted = False
        agent_response: AgentResponse | None = None

        async for chunk in agent.astream(
            {"messages": [{"role": "user", "content": user_content}]},
            config={"recursion_limit": settings.agent_max_iterations},
            stream_mode=["custom", "values"],
        ):
            mode, event_data = chunk

            if mode == "custom":
                # Custom events from get_stream_writer() in execute_query tool
                if isinstance(event_data, dict) and event_data.get("event") == "query_spec":
                    query_spec_emitted = True
                    yield event_data

            elif mode == "values":
                # Values events contain the full state — capture the last one
                if isinstance(event_data, dict) and "structured_response" in event_data:
                    if event_data["structured_response"]:
                        agent_response = event_data["structured_response"]

        if agent_response is None:
            yield {"event": "error", "data": "El agente no generó una respuesta válida."}
            return

        # Validate follow-up querySpecs
        agent_response = await _validate_follow_up_queryspecs_parallel(db, agent_response)
        _log_perf_summary("NL_SEARCH_STREAM", start_time, agent_response)

        # If tool didn't emit query_spec (edge case), emit from final response
        if not query_spec_emitted:
            yield {
                "event": "query_spec",
                "data": {
                    "query_spec": agent_response.query_spec.model_dump(by_alias=True),
                    "total_count": None,
                },
            }

        # Emit remaining fields
        yield {"event": "ai_message", "data": agent_response.ai_message}
        yield {"event": "explanation", "data": agent_response.explanation}
        yield {"event": "search_description", "data": agent_response.search_description}
        yield {
            "event": "follow_ups",
            "data": serialize_follow_ups(agent_response.follow_ups),
        }
        yield {"event": "done", "data": None}

    except Exception as e:
        logger.error(f"Stream search agent error: {e}")
        yield {"event": "error", "data": "Error procesando la consulta. Inténtalo de nuevo."}


async def _finalize_response(
    db: AsyncSession,
    response: AgentResponse,
    request_type: str,
    start_time: float,
) -> AgentResponse:
    """Validate follow-up querySpecs in parallel and log performance summary."""
    response = await _validate_follow_up_queryspecs_parallel(db, response)
    _log_perf_summary(request_type, start_time, response)
    return response


def serialize_follow_ups(follow_ups: list[FollowUpSuggestion]) -> list[dict]:
    """Serialize follow-up suggestions to dicts for SSE/JSON responses."""
    return [
        {
            "displayText": fu.display_text,
            "fullQuery": fu.full_query,
            "querySpec": fu.query_spec.model_dump(by_alias=True) if fu.query_spec else None,
        }
        for fu in follow_ups
    ]


def _log_perf_summary(request_type: str, start_time: float, response: AgentResponse) -> None:
    """Log performance summary for the agent request."""
    elapsed_ms = (time.perf_counter() - start_time) * 1000
    tool_calls = get_tool_call_count()
    follow_ups_count = len(response.follow_ups)
    follow_ups_with_qs = sum(1 for f in response.follow_ups if f.query_spec is not None)

    logger.info(
        f"[PERF] {request_type} completed: "
        f"total={elapsed_ms:.0f}ms, "
        f"tool_calls={tool_calls}, "
        f"follow_ups={follow_ups_count} ({follow_ups_with_qs} with querySpec)"
    )


# Common LLM column name mistakes → correct column names
COLUMN_ALIASES: dict[str, str] = {
    "volatility_1y": "standard_deviation_1y",
    "volatility_3y": "standard_deviation_3y",
    "volatility_5y": "standard_deviation_5y",
    "ter": "total_expense_ratio",
    "expense_ratio": "total_expense_ratio",
    "return_1y": "rate_1y",
    "return_3y": "rate_3ya",
    "return_5y": "rate_5ya",
    "return_ytd": "ytd_rate_of_return",
}


def _fix_column_in_filter(node: FilterCondition | FilterGroup) -> None:
    """Recursively fix column aliases in a filter tree (mutates in place)."""
    if isinstance(node, FilterCondition):
        if node.column and node.column in COLUMN_ALIASES:
            logger.info(f"Auto-correcting column alias: {node.column} → {COLUMN_ALIASES[node.column]}")
            node.column = COLUMN_ALIASES[node.column]
    elif isinstance(node, FilterGroup):
        for child in node.children:
            _fix_column_in_filter(child)


def _fix_column_aliases(query_spec: QuerySpec) -> QuerySpec:
    """Auto-correct known column aliases in filters, sort, and columns."""
    # Fix filters
    _fix_column_in_filter(query_spec.filters)

    # Fix sort criteria (SortCriteria objects with .column attribute)
    for sort_item in query_spec.sort:
        if sort_item.column in COLUMN_ALIASES:
            logger.info(f"Auto-correcting sort column: {sort_item.column} → {COLUMN_ALIASES[sort_item.column]}")
            sort_item.column = COLUMN_ALIASES[sort_item.column]

    # Fix columns list
    query_spec.columns = [COLUMN_ALIASES.get(c, c) for c in query_spec.columns]

    return query_spec


def _collect_column_names(node: FilterCondition | FilterGroup) -> list[str]:
    """Recursively collect all column names used in filters."""
    columns = []
    if isinstance(node, FilterCondition):
        if node.type == "column" and node.column:
            columns.append(node.column)
    elif isinstance(node, FilterGroup):
        for child in node.children:
            columns.extend(_collect_column_names(child))
    return columns


def _validate_column_names(query_spec: QuerySpec) -> bool:
    """Validate that all column names in the QuerySpec exist in COLUMN_TYPES."""
    # Check filter columns
    filter_columns = _collect_column_names(query_spec.filters)
    for col in filter_columns:
        if col not in COLUMN_TYPES:
            logger.warning(f"Invalid column in filters: {col}")
            return False

    # Check sort columns
    for sort_item in query_spec.sort:
        if sort_item.column not in COLUMN_TYPES:
            logger.warning(f"Invalid column in sort: {sort_item.column}")
            return False

    return True


def _has_empty_children(node: dict) -> bool:
    """Check if a filter node has empty children (invalid structure)."""
    if isinstance(node, dict):
        # If it's a group node with empty children, it's invalid
        if "logicalOperator" in node and "children" in node:
            if not node["children"]:
                return True
            # Check nested children
            if any(_has_empty_children(child) for child in node["children"]):
                return True
    return False


async def _validate_single_queryspec(db: AsyncSession, query_spec: QuerySpec, index: int) -> tuple[int, bool]:
    """
    Validate a single QuerySpec by executing it against the database.

    Returns:
        Tuple of (index, is_valid)
    """
    try:
        # 1. Auto-correct known column aliases
        query_spec = _fix_column_aliases(query_spec)

        # 2. Validate that all column names exist
        if not _validate_column_names(query_spec):
            logger.warning(f"[PERF] Follow-up #{index} querySpec has invalid column names")
            return (index, False)

        # 3. Check for structural issues (empty children arrays)
        filters_dict = query_spec.filters.model_dump()
        if _has_empty_children(filters_dict):
            logger.warning(f"[PERF] Follow-up #{index} querySpec has empty children group")
            return (index, False)

        compiled = compile_query(query_spec)
        # Just run count query to validate - faster than full query
        count_result = await db.execute(text(compiled.count_sql), compiled.params)
        count = count_result.scalar() or 0
        logger.debug(f"[PERF] Follow-up #{index} querySpec validated: {count} results")

        # 4. Reject follow-ups with 0 results (useless for the user)
        if count == 0:
            logger.warning(f"[PERF] Follow-up #{index} querySpec returned 0 results, rejecting")
            return (index, False)

        return (index, True)
    except Exception as e:
        logger.warning(f"[PERF] Follow-up #{index} querySpec invalid: {e}")
        return (index, False)


async def _validate_follow_up_queryspecs_parallel(
    db: AsyncSession,
    response: AgentResponse
) -> AgentResponse:
    """
    Validate all follow-up querySpecs in parallel.

    Invalid querySpecs are set to None so frontend falls back to old flow.

    Args:
        db: Database session
        response: AgentResponse from the agent

    Returns:
        AgentResponse with invalid querySpecs set to None
    """
    if not response.follow_ups:
        return response

    # Collect querySpecs to validate
    to_validate = [
        (i, fu.query_spec)
        for i, fu in enumerate(response.follow_ups)
        if fu.query_spec is not None
    ]

    if not to_validate:
        return response

    start_time = time.perf_counter()
    logger.info(f"[PERF] Validating {len(to_validate)} follow-up querySpecs in parallel...")

    # Validate all in parallel
    tasks = [
        _validate_single_queryspec(db, qs, idx)
        for idx, qs in to_validate
    ]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    elapsed_ms = (time.perf_counter() - start_time) * 1000

    # Build set of invalid indices
    invalid_indices = set()
    for result in results:
        if isinstance(result, Exception):
            logger.error(f"[PERF] Validation error: {result}")
        elif not result[1]:  # (index, is_valid) where is_valid is False
            invalid_indices.add(result[0])

    valid_count = len(to_validate) - len(invalid_indices)
    logger.info(f"[PERF] Parallel validation completed: {valid_count}/{len(to_validate)} valid in {elapsed_ms:.0f}ms")

    # If all valid, return as-is
    if not invalid_indices:
        return response

    # Create new follow_ups list with invalid querySpecs set to None
    new_follow_ups = [
        fu.model_copy(update={"query_spec": None}) if i in invalid_indices else fu
        for i, fu in enumerate(response.follow_ups)
    ]

    return response.model_copy(update={"follow_ups": new_follow_ups})
