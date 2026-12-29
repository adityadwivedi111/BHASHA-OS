"""Every endpoint answers with the same envelope: {ok, data, error}."""
from fastapi.responses import JSONResponse


def ok(data):
    return {"ok": True, "data": data, "error": None}


def fail(status: int, code: str, message: str, headers: dict | None = None):
    return JSONResponse(
        status_code=status,
        content={"ok": False, "data": None, "error": {"code": code, "message": message}},
        headers=headers,
    )
