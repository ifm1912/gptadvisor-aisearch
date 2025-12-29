"""Shared API dependencies."""

from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db

# Type alias for database session dependency
DatabaseDep = Annotated[AsyncSession, Depends(get_db)]


# Future: Add authentication dependencies here
# async def get_current_user(...) -> User:
#     ...
#
# CurrentUser = Annotated[User, Depends(get_current_user)]
