"""Google Gemini adapter (generateContent REST). The key stays on the server."""
import json

import httpx
from jsonschema import Draft202012Validator

from .base import LanguageModel

URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


class ProviderError(RuntimeError):
    """A safe message: never carries the key, the prompt or the raw response."""


class GeminiLanguageModel(LanguageModel):
    def __init__(self, api_key: str, model: str, transport: httpx.AsyncBaseTransport | None = None):
        self._key = api_key
        self._model = model
        self._transport = transport

    async def complete_json(self, system: str, user: str, schema: dict) -> dict:
        body = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {"responseFormat": {"text": {"mimeType": "APPLICATION_JSON", "schema": schema}}},
        }
        try:
            async with httpx.AsyncClient(timeout=30, transport=self._transport) as client:
                res = await client.post(URL.format(model=self._model), headers={"x-goog-api-key": self._key}, json=body)
        except httpx.HTTPError:
            raise ProviderError("Could not reach the language service.")
        if res.status_code == 429:
            raise ProviderError("The language service usage limit was reached. Try again later.")
        if res.status_code != 200:
            raise ProviderError(f"The language service returned an error ({res.status_code}).")
        try:
            parts = res.json()["candidates"][0]["content"]["parts"]
            data = json.loads("".join(p.get("text", "") for p in parts if not p.get("thought")))
        except (KeyError, IndexError, TypeError, AttributeError, ValueError):
            raise ProviderError("The language service sent an unreadable reply.")
        # Model output is untrusted: check it here even though a schema was requested.
        if not isinstance(data, dict) or not Draft202012Validator(schema).is_valid(data):
            raise ProviderError("The language service reply did not match the expected format.")
        return data
