"""API rules and ownership checks against in-memory fakes, not real Firestore."""
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from app.api.records import note_store, task_store
from app.core.auth import current_user
from app.main import app
from app.store.records import FirestoreRecords

client = TestClient(app)
ID = "8c1b6f0e-3b0a-4a4e-9c55-2f0a5b9a1111"


class Doc:
    def __init__(self, data):
        self.data, self.exists = data, data is not None

    def to_dict(self):
        return dict(self.data)


class Ref:
    def __init__(self, docs, key):
        self.docs, self.key = docs, key

    def get(self):
        return Doc(self.docs.get(self.key))

    def update(self, data):
        self.docs[self.key].update(data)

    def delete(self):
        del self.docs[self.key]


class Col:
    def __init__(self):
        self.docs = {ID: {"taskId": ID, "uid": "owner", "title": "Mine", "createdAt": datetime.now(timezone.utc)}}

    def document(self, key):
        return Ref(self.docs, key)


def store():
    db = FirestoreRecords.__new__(FirestoreRecords)
    db._col, db._id = Col(), "taskId"
    return db


def test_other_user_cannot_change_or_delete():
    db = store()
    assert db.update("intruder", ID, {"title": "x"}) is None
    assert db.delete("intruder", ID) is False
    assert db._col.docs[ID]["title"] == "Mine"


def test_owner_can_update_and_uid_is_not_returned():
    out = store().update("owner", ID, {"title": "New"})
    assert out["title"] == "New" and "uid" not in out


@pytest.mark.parametrize("path", ["tasks", "notes"])
def test_requires_sign_in(path):
    assert client.get(f"/api/{path}").status_code == 401
    assert client.post(f"/api/{path}", json={"title": "x"}).status_code == 401


@pytest.fixture
def signed_in():
    seen = []

    class Fake:
        def create(self, uid, data):
            seen.append((uid, data))
            return data

    app.dependency_overrides[current_user] = lambda: {"uid": "u1"}
    app.dependency_overrides[task_store] = app.dependency_overrides[note_store] = Fake
    yield seen
    app.dependency_overrides.clear()


def test_create_ignores_client_uid(signed_in):
    assert client.post("/api/tasks", json={"title": " Homework ", "uid": "other"}).status_code == 200
    assert signed_in == [("u1", {"title": "Homework", "description": "", "dueDate": "", "status": "pending"})]


@pytest.mark.parametrize("path,body", [("tasks", {"title": " "}), ("tasks", {"title": "a", "dueDate": "2027-02-30"}),
                                       ("tasks", {"title": "a", "status": "other"}), ("notes", {"title": "a", "content": "x" * 5001})])
def test_rejects_bad_input(signed_in, path, body):
    assert client.post(f"/api/{path}", json=body).status_code == 422
    assert signed_in == []
