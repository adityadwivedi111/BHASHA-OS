from datetime import date
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator

from ..core.auth import _firebase_app, current_user
from ..core.config import Settings, get_settings
from ..core.responses import ok
from ..store.records import FirestoreRecords

router = APIRouter(prefix="/api")


class Titled(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    title: str = Field(min_length=1, max_length=200)


class TaskIn(Titled):
    description: str = Field(default="", max_length=2000)
    dueDate: str = ""
    status: Literal["pending", "done"] = "pending"

    @field_validator("dueDate")
    @classmethod
    def real_date(cls, value):
        if value and date.fromisoformat(value).isoformat() != value:
            raise ValueError("use YYYY-MM-DD")
        return value


class NoteIn(Titled):
    content: str = Field(default="", max_length=5000)


def guarded(action):
    try:
        return action()
    except Exception:
        raise HTTPException(502, "The database request failed.")


def add_routes(name: str, id_field: str, model: type[BaseModel]):
    def store(settings: Settings = Depends(get_settings), user: dict = Depends(current_user)):
        return FirestoreRecords(_firebase_app(settings), name, id_field)

    def list_(user: dict = Depends(current_user), db=Depends(store)):
        return ok(guarded(lambda: db.list(user["uid"])))

    def create(body: model, user: dict = Depends(current_user), db=Depends(store)):
        return ok(guarded(lambda: db.create(user["uid"], body.model_dump())))

    def update(record_id: UUID, body: model, user: dict = Depends(current_user), db=Depends(store)):
        record = guarded(lambda: db.update(user["uid"], str(record_id), body.model_dump()))
        if record is None:
            raise HTTPException(404, "Not found.")
        return ok(record)

    def delete(record_id: UUID, user: dict = Depends(current_user), db=Depends(store)):
        if not guarded(lambda: db.delete(user["uid"], str(record_id))):
            raise HTTPException(404, "Not found.")
        return ok({"deleted": True})

    router.add_api_route(f"/{name}", list_, methods=["GET"])
    router.add_api_route(f"/{name}", create, methods=["POST"])
    router.add_api_route(f"/{name}/{{record_id}}", update, methods=["PUT"])
    router.add_api_route(f"/{name}/{{record_id}}", delete, methods=["DELETE"])
    return store


task_store = add_routes("tasks", "taskId", TaskIn)
note_store = add_routes("notes", "noteId", NoteIn)
