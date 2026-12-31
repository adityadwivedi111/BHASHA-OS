"""Firebase ID-token verification. Fails closed: no config means no access."""
import firebase_admin
from fastapi import Depends, Header, HTTPException
from firebase_admin import auth as firebase_auth

from .config import Settings, get_settings


def _firebase_app(settings: Settings):
    try:
        return firebase_admin.get_app()
    except ValueError:
        # Uses GOOGLE_APPLICATION_CREDENTIALS from the process environment.
        return firebase_admin.initialize_app(options={"projectId": settings.firebase_project_id})


def current_user(
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> dict:
    scheme, _, token = (authorization or "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(401, "Sign in required.")
    if not settings.firebase_project_id:
        raise HTTPException(503, "Authentication is not configured on the server.")
    try:
        claims = firebase_auth.verify_id_token(token, app=_firebase_app(settings))
    except Exception:  # never leak verification details to the client
        raise HTTPException(401, "Invalid or expired session.")
    return {"uid": claims["uid"], "email": claims.get("email")}
