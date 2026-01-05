"""LangGraph agent for natural language fund search.

Uses LangGraph 1.0+ create_react_agent with structured output.
"""
import logging

from pydantic import BaseModel, Field
from langgraph.prebuilt import create_react_agent
from langchain_openai import ChatOpenAI
from langchain_anthropic import ChatAnthropic
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.schemas.query import QuerySpec

from .prompts import load_system_prompt
from .tools import create_execute_query_tool

logger = logging.getLogger(__name__)


def create_chat_model():
    """
    Factory function to create the LLM model based on configuration.

    Returns the appropriate chat model (OpenAI or Anthropic) based on
    the LLM_PROVIDER environment variable.

    Returns:
        Configured chat model instance.
    """
    if settings.llm_provider == "anthropic":
        logger.info(f"Using Anthropic model: {settings.anthropic_model}")
        return ChatAnthropic(
            model=settings.anthropic_model,
            api_key=settings.anthropic_api_key,
            temperature=0,
        )

    # Default: OpenAI
    logger.info(f"Using OpenAI model: {settings.openai_model}")
    return ChatOpenAI(
        model=settings.openai_model,
        api_key=settings.openai_api_key,
        temperature=0,
    )


class AgentResponse(BaseModel):
    """Structured output from the agent."""

    query_spec: QuerySpec = Field(
        description="The structured QuerySpec to execute the search"
    )
    ai_message: str = Field(
        description="Brief message in Spanish explaining the search"
    )
    follow_ups: list[str] = Field(
        default_factory=list,
        description="2-3 suggestions for refining the search (in Spanish)"
    )


def create_search_agent(db: AsyncSession):
    """
    Create the search agent with LangGraph's create_react_agent.

    Uses LangGraph 1.0+ API with:
    - model: ChatAnthropic or ChatOpenAI instance
    - tools: list of tools (execute_query)
    - prompt: system prompt with schema
    - response_format: Pydantic model for structured output

    Args:
        db: AsyncSession for database operations (used by execute_query tool)

    Returns:
        A compiled LangGraph agent ready to invoke.
    """
    # Create execute_query tool with db closure
    execute_query = create_execute_query_tool(db)

    # Initialize the model using factory function
    model = create_chat_model()

    # Load system prompt from markdown file (includes full schema)
    system_prompt = load_system_prompt()

    # Create the agent using LangGraph 1.0+ create_react_agent
    # response_format enables structured output via AgentResponse
    agent = create_react_agent(
        model=model,
        tools=[execute_query],
        prompt=system_prompt,
        response_format=AgentResponse,
    )

    return agent


async def run_search_agent(query: str, db: AsyncSession) -> AgentResponse:
    """
    Run the search agent with a natural language query.

    Args:
        query: The user's natural language search query.
        db: AsyncSession for database operations (used by execute_query tool).

    Returns:
        AgentResponse with query_spec, ai_message, and follow_ups.

    Raises:
        ValueError: If the agent fails to generate a valid response.
    """
    agent = create_search_agent(db)

    result = await agent.ainvoke(
        {"messages": [{"role": "user", "content": query}]},
        config={"recursion_limit": settings.agent_max_iterations},
    )

    # In LangGraph 1.0+, structured output is in "structured_response"
    if "structured_response" in result and result["structured_response"]:
        return result["structured_response"]

    # Fallback: try to extract from messages
    messages = result.get("messages", [])
    if not messages:
        raise ValueError("Agent returned no messages")

    logger.debug(f"Agent messages: {messages}")

    last_message = messages[-1]

    # Try to get parsed structured output from message
    if hasattr(last_message, "parsed") and last_message.parsed:
        return last_message.parsed

    # Fallback: try to parse the content as AgentResponse
    if hasattr(last_message, "content"):
        try:
            return AgentResponse.model_validate_json(last_message.content)
        except Exception:
            pass

    raise ValueError(
        f"Could not extract AgentResponse from agent output: {last_message}"
    )
