"""The reminder tool: the model may only suggest fields; this code decides."""
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from pydantic import BaseModel, Field, field_validator


class ReminderInput(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    timezone: str = Field(max_length=64)

    @field_validator("title")
    @classmethod
    def not_blank(cls, value):
        if not value.strip():
            raise ValueError("blank title")
        return value.strip()

    @field_validator("timezone")
    @classmethod
    def known_zone(cls, value):
        try:
            ZoneInfo(value)
        except Exception:
            raise ValueError("unknown timezone")
        return value

    def scheduled_at(self) -> datetime:
        """Raises ValueError for impossible dates such as 30 February."""
        local = datetime.strptime(f"{self.date} {self.time}", "%Y-%m-%d %H:%M")
        return local.replace(tzinfo=ZoneInfo(self.timezone)).astimezone(timezone.utc)
