"""Focus List management endpoints (SQL-direct)."""

import asyncio
import logging
import threading

from fastapi import APIRouter

from app.api.dependencies import AdminUser, CurrentUser, DatabaseDep
from app.schemas.focus_list import (
    FocusListAddInstruments,
    FocusListInstrument,
    FocusListRename,
    FocusListSummary,
)
from app.services.focus_list_service import focus_list_service, refresh_instruments_view

logger = logging.getLogger(__name__)

router = APIRouter()

# ---------------------------------------------------------------------------
# Debounced materialized view refresh
# ---------------------------------------------------------------------------
# Multiple rapid mutations (e.g. toggling checkboxes fast) coalesce into a
# single refresh that fires 2 s after the *last* mutation.
# ---------------------------------------------------------------------------

_refresh_timer: threading.Timer | None = None
_refresh_lock = threading.Lock()
_refresh_loop: asyncio.AbstractEventLoop | None = None
_REFRESH_DELAY = 2.0  # seconds of inactivity before firing


def _schedule_refresh() -> None:
    """Schedule (or reschedule) a debounced materialized view refresh."""
    global _refresh_timer, _refresh_loop
    # Capture the running event loop (uvicorn's) so the timer thread can
    # schedule the coroutine back on it instead of creating a new loop.
    _refresh_loop = asyncio.get_running_loop()
    with _refresh_lock:
        if _refresh_timer is not None:
            _refresh_timer.cancel()
        _refresh_timer = threading.Timer(_REFRESH_DELAY, _run_refresh)
        _refresh_timer.daemon = True
        _refresh_timer.start()


def _run_refresh() -> None:
    """Schedule the async refresh on uvicorn's event loop (from timer thread)."""
    global _refresh_timer
    with _refresh_lock:
        _refresh_timer = None
    try:
        if _refresh_loop is not None and _refresh_loop.is_running():
            _refresh_loop.call_soon_threadsafe(
                asyncio.ensure_future, refresh_instruments_view()
            )
        else:
            logger.warning("No running event loop for background refresh")
    except Exception:
        logger.exception("Background refresh failed")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.get(
    "/focus-lists",
    summary="List all focus lists",
    response_model=list[FocusListSummary],
)
async def list_focus_lists(
    admin: AdminUser,
    db: DatabaseDep,
) -> list[dict]:
    return await focus_list_service.list_focus_lists(db)


@router.get(
    "/focus-lists/instrument/{instrument_id}",
    summary="Get focus lists for an instrument",
)
async def get_instrument_lists(
    instrument_id: str,
    user: CurrentUser,
    db: DatabaseDep,
) -> list[str]:
    return await focus_list_service.get_lists_for_instrument(db, instrument_id)


@router.get(
    "/focus-lists/{name}/instruments",
    summary="Get instruments in a focus list",
    response_model=list[FocusListInstrument],
)
async def get_focus_list_instruments(
    name: str,
    admin: AdminUser,
    db: DatabaseDep,
) -> list[dict]:
    return await focus_list_service.get_instruments(db, name)


@router.post(
    "/focus-lists/{name}/instruments",
    summary="Add instruments to a focus list",
)
async def add_instruments(
    name: str,
    body: FocusListAddInstruments,
    admin: AdminUser,
    db: DatabaseDep,
) -> dict:
    count = await focus_list_service.add_instruments(db, name, body.instrument_ids)
    await db.commit()
    _schedule_refresh()
    return {"added": count}


@router.delete(
    "/focus-lists/{name}/instruments",
    summary="Remove instruments from a focus list",
)
async def remove_instruments(
    name: str,
    body: FocusListAddInstruments,
    admin: AdminUser,
    db: DatabaseDep,
) -> dict:
    count = await focus_list_service.remove_instruments(db, name, body.instrument_ids)
    await db.commit()
    _schedule_refresh()
    return {"removed": count}


@router.put(
    "/focus-lists/{name}/rename",
    summary="Rename a focus list",
)
async def rename_focus_list(
    name: str,
    body: FocusListRename,
    admin: AdminUser,
    db: DatabaseDep,
) -> dict:
    count = await focus_list_service.rename_list(db, name, body.new_name)
    await db.commit()
    _schedule_refresh()
    return {"renamed": count}


@router.delete(
    "/focus-lists/{name}",
    status_code=204,
    summary="Delete a focus list",
)
async def delete_focus_list(
    name: str,
    admin: AdminUser,
    db: DatabaseDep,
) -> None:
    await focus_list_service.delete_list(db, name)
    await db.commit()
    _schedule_refresh()
