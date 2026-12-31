from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException

from .api.assistant import router as assistant_router
from .api.records import router as records_router
from .api.routes import router
from .core.config import get_settings
from .core.responses import fail
from .providers import base as providers
from .providers.gemini import GeminiLanguageModel

settings = get_settings()
if settings.gemini_api_key:
    providers.register("language_model", GeminiLanguageModel(settings.gemini_api_key, settings.gemini_model))

app = FastAPI(title="BHASHA OS API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(router)
app.include_router(assistant_router)
app.include_router(records_router)


@app.exception_handler(HTTPException)
async def http_error(_: Request, exc: HTTPException):
    return fail(exc.status_code, f"http_{exc.status_code}", str(exc.detail), exc.headers)


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, __: RequestValidationError):
    return fail(422, "invalid_request", "The request was not valid.")
