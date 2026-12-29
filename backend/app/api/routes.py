from fastapi import APIRouter, Depends

from ..core.auth import current_user
from ..core.config import Settings, get_settings
from ..core.responses import ok
from ..providers import base as providers

router = APIRouter(prefix="/api")


@router.get("/health")
def health(settings: Settings = Depends(get_settings)):
    return ok({
        "status": "up",
        "auth_configured": bool(settings.firebase_project_id),
        "capabilities": providers.status(),
        "guest_ai": settings.allow_guest_ai,
    })


@router.get("/me")
def me(user: dict = Depends(current_user)):
    return ok(user)
