import pytest
from fastapi.testclient import TestClient

from app.core import auth
from app.core.config import Settings, get_settings
from app.main import app
from app.providers import base as providers

client = TestClient(app)


@pytest.fixture(autouse=True)
def unconfigured():
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, firebase_project_id="")
    yield
    app.dependency_overrides.clear()


def configured():
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, firebase_project_id="demo")


def test_health_reports_nothing_configured():
    data = client.get("/api/health").json()["data"]
    assert data["status"] == "up"
    assert data["auth_configured"] is False
    assert not any(c["configured"] for c in data["capabilities"].values())


def test_me_requires_token():
    res = client.get("/api/me")
    assert res.status_code == 401
    assert res.json()["ok"] is False


def test_me_fails_closed_without_firebase():
    res = client.get("/api/me", headers={"Authorization": "Bearer anything"})
    assert res.status_code == 503


def test_bad_token_rejected_without_leaking_detail(monkeypatch):
    configured()
    monkeypatch.setattr(auth, "_firebase_app", lambda s: None)

    def boom(*a, **k):
        raise ValueError("secret internals")

    monkeypatch.setattr(auth.firebase_auth, "verify_id_token", boom)
    res = client.get("/api/me", headers={"Authorization": "Bearer bad"})
    assert res.status_code == 401
    assert "secret" not in res.text


def test_valid_token_returns_only_that_user(monkeypatch):
    configured()
    monkeypatch.setattr(auth, "_firebase_app", lambda s: None)
    monkeypatch.setattr(auth.firebase_auth, "verify_id_token", lambda *a, **k: {"uid": "u1", "email": "a@b.co"})
    res = client.get("/api/me", headers={"Authorization": "Bearer good"})
    assert res.json()["data"] == {"uid": "u1", "email": "a@b.co"}


def test_unconfigured_provider_raises():
    with pytest.raises(providers.ProviderNotConfigured):
        providers.get_provider("language_model")


def test_cors_rejects_unknown_origin():
    res = client.get("/api/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in res.headers
