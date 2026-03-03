"""Focus List service — direct SQL operations on instrument_focus_list table."""

import logging

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings

logger = logging.getLogger(__name__)

TABLE = settings.table_focus_lists
ENTITY_ID = settings.focus_list_entity_id
REFRESH_FN = settings.refresh_instruments_function


class FocusListService:
    """CRUD operations for focus list assignments via raw SQL."""

    async def list_focus_lists(
        self, db: AsyncSession
    ) -> list[dict]:
        """List all distinct focus lists with instrument counts."""
        result = await db.execute(
            text(
                f"SELECT focus_list_name, COUNT(*) AS instrument_count "
                f"FROM {TABLE} "
                f"WHERE entity_id = :entity_id "
                f"GROUP BY focus_list_name "
                f"ORDER BY focus_list_name"
            ),
            {"entity_id": ENTITY_ID},
        )
        return [
            {"name": row.focus_list_name, "instrumentCount": row.instrument_count}
            for row in result
        ]

    async def get_instruments(
        self, db: AsyncSession, name: str
    ) -> list[dict]:
        """Get instruments in a focus list (with name/isin from instruments view)."""
        instruments_table = settings.table_instruments
        result = await db.execute(
            text(
                f"SELECT fl.instrument_id, i.name, i.isin "
                f"FROM {TABLE} fl "
                f"LEFT JOIN {instruments_table} i ON i.id::text = fl.instrument_id "
                f"WHERE fl.focus_list_name = :name AND fl.entity_id = :entity_id "
                f"ORDER BY i.name NULLS LAST"
            ),
            {"name": name, "entity_id": ENTITY_ID},
        )
        return [
            {
                "instrumentId": row.instrument_id,
                "name": row.name,
                "isin": row.isin,
            }
            for row in result
        ]

    async def get_lists_for_instrument(
        self, db: AsyncSession, instrument_id: str
    ) -> list[str]:
        """Get focus list names that contain a given instrument."""
        result = await db.execute(
            text(
                f"SELECT focus_list_name "
                f"FROM {TABLE} "
                f"WHERE instrument_id = :instrument_id AND entity_id = :entity_id "
                f"ORDER BY focus_list_name"
            ),
            {"instrument_id": instrument_id, "entity_id": ENTITY_ID},
        )
        return [row.focus_list_name for row in result]

    async def add_instruments(
        self, db: AsyncSession, name: str, instrument_ids: list[str]
    ) -> int:
        """Add instruments to a focus list. Returns number of rows inserted."""
        if not instrument_ids:
            return 0

        # Build VALUES clause with parameterized bindings
        values_parts = []
        params: dict = {"name": name, "entity_id": ENTITY_ID}
        for i, iid in enumerate(instrument_ids):
            values_parts.append(f"(:id_{i}, :name, :entity_id)")
            params[f"id_{i}"] = iid

        values_sql = ", ".join(values_parts)
        result = await db.execute(
            text(
                f"INSERT INTO {TABLE} (instrument_id, focus_list_name, entity_id) "
                f"VALUES {values_sql} "
                f"ON CONFLICT DO NOTHING"
            ),
            params,
        )
        return result.rowcount  # type: ignore[return-value]

    async def remove_instruments(
        self, db: AsyncSession, name: str, instrument_ids: list[str]
    ) -> int:
        """Remove instruments from a focus list. Returns number of rows deleted."""
        if not instrument_ids:
            return 0

        # Build IN clause
        placeholders = ", ".join(f":id_{i}" for i in range(len(instrument_ids)))
        params: dict = {"name": name, "entity_id": ENTITY_ID}
        for i, iid in enumerate(instrument_ids):
            params[f"id_{i}"] = iid

        result = await db.execute(
            text(
                f"DELETE FROM {TABLE} "
                f"WHERE focus_list_name = :name "
                f"AND entity_id = :entity_id "
                f"AND instrument_id IN ({placeholders})"
            ),
            params,
        )
        return result.rowcount  # type: ignore[return-value]

    async def rename_list(
        self, db: AsyncSession, old_name: str, new_name: str
    ) -> int:
        """Rename a focus list. Returns number of rows updated."""
        result = await db.execute(
            text(
                f"UPDATE {TABLE} "
                f"SET focus_list_name = :new_name "
                f"WHERE focus_list_name = :old_name AND entity_id = :entity_id"
            ),
            {"old_name": old_name, "new_name": new_name, "entity_id": ENTITY_ID},
        )
        return result.rowcount  # type: ignore[return-value]

    async def delete_list(
        self, db: AsyncSession, name: str
    ) -> int:
        """Delete all assignments for a focus list. Returns number of rows deleted."""
        result = await db.execute(
            text(
                f"DELETE FROM {TABLE} "
                f"WHERE focus_list_name = :name AND entity_id = :entity_id"
            ),
            {"name": name, "entity_id": ENTITY_ID},
        )
        return result.rowcount  # type: ignore[return-value]


focus_list_service = FocusListService()


async def refresh_instruments_view() -> None:
    """Refresh the materialized instruments view (runs as background task)."""
    from app.core.database import async_session_maker

    async with async_session_maker() as session:
        try:
            await session.execute(text(f"SELECT {REFRESH_FN}()"))
            await session.commit()
            logger.info("Materialized instruments view refreshed (background)")
        except Exception:
            logger.exception("Failed to refresh materialized instruments view")
