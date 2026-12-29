"""Firestore persistence. Every operation is scoped to the verified uid."""
from datetime import datetime, timezone

from firebase_admin import firestore
from google.api_core.exceptions import AlreadyExists


class FirestoreReminders:
    def __init__(self, app):
        self._col = firestore.client(app).collection("reminders")

    def create(self, uid: str, reminder_id: str, title: str, scheduled_at: datetime) -> dict:
        ref = self._col.document(reminder_id)
        record = {"reminderId": reminder_id, "uid": uid, "title": title, "scheduledAt": scheduled_at,
                  "status": "pending", "createdAt": datetime.now(timezone.utc)}
        try:
            ref.create(record)
        except AlreadyExists:  # a repeated confirm must not duplicate or overwrite
            record = ref.get().to_dict()
            if record["uid"] != uid:
                raise PermissionError
        return public(record)

    def list(self, uid: str) -> list[dict]:
        docs = self._col.where(filter=firestore.FieldFilter("uid", "==", uid)).stream()
        return sorted((public(d.to_dict()) for d in docs), key=lambda r: r["scheduledAt"])

    def update(self, uid: str, reminder_id: str, title: str, scheduled_at: datetime) -> dict | None:
        ref = self._col.document(reminder_id)
        snapshot = ref.get()
        if not snapshot.exists or snapshot.to_dict()["uid"] != uid:
            return None
        changes = {"title": title, "scheduledAt": scheduled_at}
        ref.update(changes)
        return public({**snapshot.to_dict(), **changes})

    def delete(self, uid: str, reminder_id: str) -> bool:
        ref = self._col.document(reminder_id)
        snapshot = ref.get()
        if not snapshot.exists or snapshot.to_dict()["uid"] != uid:
            return False
        ref.delete()
        return True


def public(record: dict) -> dict:
    return {"reminderId": record["reminderId"], "title": record["title"], "status": record["status"],
            "scheduledAt": record["scheduledAt"].isoformat()}
