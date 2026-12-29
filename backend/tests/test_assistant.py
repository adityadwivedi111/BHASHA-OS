"""Fake model and store: checks our rules, not Gemini or Firestore."""
import asyncio
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient

from app.actions.assistant import propose
from app.api.assistant import reminder_store
from app.core import ratelimit
from app.core.auth import current_user
from app.core.config import Settings, get_settings
from app.main import app
from app.providers import base as providers

client = TestClient(app)
NOW = datetime(2026, 12, 31, 20, 0, tzinfo=ZoneInfo("Asia/Kolkata"))


class Model(providers.LanguageModel):
    def __init__(self, **over):
        self.out = {"intent": "create_reminder", "title": "Bijli bill", "date": "2027-01-01", "time": "09:00", **over}

    async def complete_json(self, system, user, schema):
        self.system = system
        return self.out


class Store:
    def __init__(self):
        self.saved = []

    def create(self, uid, rid, title, when):
        self.saved.append((uid, rid, title, when.isoformat()))
        return {"reminderId": rid}

    def delete(self, uid, rid):
        return False


@pytest.fixture(autouse=True)
def clean():
    ratelimit._hits.clear()
    providers._registry.clear()
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None)
    yield
    providers._registry.clear()
    app.dependency_overrides.clear()


def ask(model):
    return asyncio.run(propose(model, ["kal 9 baje yaad dilana"], "Asia/Kolkata", "hi", NOW))


def test_proposal_uses_users_clock():
    model = Model()
    out = ask(model)
    assert out["status"] == "proposal" and out["proposal"]["date"] == "2027-01-01"
    assert "2026-12-31 20:00" in model.system


@pytest.mark.parametrize("over", [{"time": ""}, {"date": ""}, {"date": "2027-02-30"}, {"time": "25:00"}, {"date": "2026-12-31", "time": "08:00"}, {"title": " "}])
def test_missing_or_bad_fields_ask_again(over):
    out = ask(Model(**over))
    assert out["status"] == "clarify" and out["proposal"] is None


def test_other_requests_are_unsupported():
    assert ask(Model(intent="unsupported"))["status"] == "unsupported"


BODY = {"messages": ["hello"], "timezone": "Asia/Kolkata"}


def test_guest_blocked_by_default():
    providers.register("language_model", Model())
    assert client.post("/api/assistant/message", json=BODY).status_code == 401


def test_guest_allowed_when_opted_in_and_rate_limited():
    providers.register("language_model", Model(intent="unsupported"))
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, allow_guest_ai=True)
    codes = [client.post("/api/assistant/message", json=BODY).status_code for _ in range(11)]
    assert codes == [200] * 10 + [429]


def test_no_model_is_503():
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, allow_guest_ai=True)
    assert client.post("/api/assistant/message", json=BODY).status_code == 503


EXEC = {"id": "8c1b6f0e-3b0a-4a4e-9c55-2f0a5b9a1111", "tool": "create_reminder", "title": "Bill", "date": "2099-01-01", "time": "09:00", "timezone": "Asia/Kolkata"}


def signed_in():
    store = Store()
    app.dependency_overrides[current_user] = lambda: {"uid": "u1"}
    app.dependency_overrides[reminder_store] = lambda: store
    return store


def test_execute_needs_sign_in():
    assert client.post("/api/assistant/execute", json=EXEC).status_code == 401
    assert client.get("/api/reminders").status_code == 401


def test_execute_saves_for_verified_user_in_utc():
    store = signed_in()
    assert client.post("/api/assistant/execute", json={**EXEC, "uid": "someone-else"}).status_code == 200
    assert store.saved == [("u1", EXEC["id"], "Bill", "2099-01-01T03:30:00+00:00")]


@pytest.mark.parametrize("over", [{"date": "2000-01-01"}, {"date": "2099-02-30"}, {"tool": "rm"}, {"title": ""}, {"timezone": "Mars/Base"}])
def test_execute_rejects_bad_input(over):
    store = signed_in()
    assert client.post("/api/assistant/execute", json={**EXEC, **over}).status_code == 422
    assert store.saved == []


def test_delete_of_unowned_reminder_is_404():
    signed_in()
    assert client.delete(f"/api/reminders/{EXEC['id']}").status_code == 404
