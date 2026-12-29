from datetime import datetime, timezone
from typing import Annotated, Literal
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, Field, StringConstraints

from ..actions.assistant import propose
from ..actions.reminders import ReminderInput
from ..core import ratelimit
from ..core.auth import _firebase_app, current_user
from ..core.config import Settings, get_settings
from ..core.responses import ok
from ..providers import base as providers
from ..providers.gemini import ProviderError
from ..store.reminders import FirestoreReminders

router = APIRouter(prefix="/api")
Message = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class MessageIn(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=4)
    timezone: str = Field(max_length=64)
    language: Literal["en", "hi"] = "en"


class ExecuteIn(ReminderInput):
    id: UUID
    tool: Literal["create_reminder"]


def ai_caller(request: Request, authorization: str | None = Header(default=None), settings: Settings = Depends(get_settings)) -> str:
    """Signed-in users; guests only when the operator opts in."""
    if authorization or not settings.allow_guest_ai:
        key = current_user(authorization, settings)["uid"]
    else:
        key = f"guest:{request.client.host}"
    if not ratelimit.allow(key):
        raise HTTPException(429, "Too many requests. Wait a minute and try again.")
    return key


def reminder_store(settings: Settings = Depends(get_settings), user: dict = Depends(current_user)):
    return FirestoreReminders(_firebase_app(settings))


@router.post("/assistant/message")
async def message(body: MessageIn, _: str = Depends(ai_caller)):
    try:
        ZoneInfo(body.timezone)
    except Exception:
        raise HTTPException(422, "Unknown timezone.")
    try:
        model = providers.get_provider("language_model")
        return ok(await propose(model, body.messages, body.timezone, body.language))
    except providers.ProviderNotConfigured:
        raise HTTPException(503, "The language model is not configured on the server.")
    except ProviderError as err:
        raise HTTPException(502, str(err))


@router.post("/assistant/execute")
def execute(body: ExecuteIn, user: dict = Depends(current_user), store=Depends(reminder_store)):
    """Called only after the user presses Confirm; input is validated again."""
    try:
        when = body.scheduled_at()
    except ValueError:
        raise HTTPException(422, "That date does not exist.")
    if when <= datetime.now(timezone.utc):
        raise HTTPException(422, "That time has already passed.")
    try:
        return ok(store.create(user["uid"], str(body.id), body.title, when))
    except PermissionError:
        raise HTTPException(409, "This action cannot be saved. Ask again.")
    except Exception:
        raise HTTPException(502, "The reminder could not be saved.")


@router.get("/reminders")
def list_reminders(user: dict = Depends(current_user), store=Depends(reminder_store)):
    try:
        return ok(store.list(user["uid"]))
    except Exception:
        raise HTTPException(502, "Reminders could not be loaded.")


@router.put("/reminders/{reminder_id}")
def update_reminder(reminder_id: UUID, body: ReminderInput, user: dict = Depends(current_user), store=Depends(reminder_store)):
    try:
        when = body.scheduled_at()
    except ValueError:
        raise HTTPException(422, "That date does not exist.")
    if when <= datetime.now(timezone.utc):
        raise HTTPException(422, "That time has already passed.")
    try:
        record = store.update(user["uid"], str(reminder_id), body.title, when)
    except Exception:
        raise HTTPException(502, "The reminder could not be saved.")
    if record is None:
        raise HTTPException(404, "Reminder not found.")
    return ok(record)


@router.delete("/reminders/{reminder_id}")
def delete_reminder(reminder_id: UUID, user: dict = Depends(current_user), store=Depends(reminder_store)):
    try:
        found = store.delete(user["uid"], str(reminder_id))
    except Exception:
        raise HTTPException(502, "The reminder could not be deleted.")
    if not found:
        raise HTTPException(404, "Reminder not found.")
    return ok({"deleted": True})
