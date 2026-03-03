"""Focus List management schemas (SQL-direct model)."""

from pydantic import BaseModel, Field


class FocusListSummary(BaseModel):
    """A focus list name with instrument count."""

    name: str
    instrument_count: int = Field(alias="instrumentCount", default=0)

    model_config = {"populate_by_name": True}


class FocusListInstrument(BaseModel):
    """An instrument belonging to a focus list."""

    instrument_id: str = Field(alias="instrumentId")
    name: str | None = None
    isin: str | None = None

    model_config = {"populate_by_name": True}


class FocusListAddInstruments(BaseModel):
    """Add instrument IDs to a focus list."""

    instrument_ids: list[str] = Field(..., min_length=1, alias="instrumentIds")

    model_config = {"populate_by_name": True}


class FocusListRename(BaseModel):
    """Rename a focus list."""

    new_name: str = Field(..., min_length=1, max_length=200, alias="newName")

    model_config = {"populate_by_name": True}
