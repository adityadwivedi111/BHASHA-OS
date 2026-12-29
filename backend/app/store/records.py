"""Owner-scoped Firestore CRUD for tasks and notes."""
from datetime import datetime, timezone
from uuid import uuid4

from firebase_admin import firestore


class FirestoreRecords:
    def __init__(self, app, collection: str, id_field: str):
        self._col = firestore.client(app).collection(collection)
        self._id = id_field

    def _public(self, record: dict) -> dict:
        out = {k: v for k, v in record.items() if k != "uid"}
        out["createdAt"] = record["createdAt"].isoformat()
        return out

    def _owned(self, uid: str, record_id: str):
        ref = self._col.document(record_id)
        snapshot = ref.get()
        if not snapshot.exists or snapshot.to_dict()["uid"] != uid:
            return None, None
        return ref, snapshot.to_dict()

    def create(self, uid: str, data: dict) -> dict:
        record_id = str(uuid4())
        record = {**data, self._id: record_id, "uid": uid, "createdAt": datetime.now(timezone.utc)}
        self._col.document(record_id).create(record)
        return self._public(record)

    def list(self, uid: str) -> list[dict]:
        docs = self._col.where(filter=firestore.FieldFilter("uid", "==", uid)).stream()
        return sorted((self._public(d.to_dict()) for d in docs), key=lambda r: r["createdAt"], reverse=True)

    def update(self, uid: str, record_id: str, data: dict) -> dict | None:
        ref, record = self._owned(uid, record_id)
        if ref is None:
            return None
        ref.update(data)
        return self._public({**record, **data})

    def delete(self, uid: str, record_id: str) -> bool:
        ref, _ = self._owned(uid, record_id)
        if ref is None:
            return False
        ref.delete()
        return True
