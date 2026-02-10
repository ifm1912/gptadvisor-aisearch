"""Schema endpoint - database schema for the agent."""

from fastapi import APIRouter, status

from app.api.dependencies import CurrentUser
from app.schemas import SchemaResponse
from app.services.schema_service import schema_service

router = APIRouter()


@router.get(
    "",
    response_model=SchemaResponse,
    status_code=status.HTTP_200_OK,
    summary="Get database schema",
    description="""
    Get the full database schema.

    Used internally by the LangGraph agent to understand:
    - Available tables and columns
    - Column types and possible values
    - Exposure types and subtypes
    - Default filters to apply
    - Business rules to follow

    Can also be used by the frontend for validation.
    """,
)
async def get_schema(user: CurrentUser) -> SchemaResponse:
    """Get the database schema for the agent."""
    return schema_service.get_schema()
