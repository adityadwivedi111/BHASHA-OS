"""Uses a fake transport: these check our handling, not Google's service."""
import asyncio
import json

import httpx
import pytest

from app.providers.gemini import GeminiLanguageModel, ProviderError

SCHEMA = {"type": "object", "properties": {"intent": {"type": "string"}}, "required": ["intent"], "additionalProperties": False}


def run(handler):
    model = GeminiLanguageModel("test-key", "test-model", httpx.MockTransport(handler))
    return asyncio.run(model.complete_json("sys", "kal yaad dilana", SCHEMA))


def reply(text):
    return lambda request: httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": text}]}}]})


def test_sends_key_in_header_not_url():
    def handler(request):
        assert request.headers["x-goog-api-key"] == "test-key"
        assert "test-key" not in str(request.url)
        assert json.loads(request.content)["generationConfig"]["responseFormat"]["text"]["schema"] == SCHEMA
        return reply('{"intent": "create_reminder"}')(request)

    assert run(handler) == {"intent": "create_reminder"}


@pytest.mark.parametrize("text", ["not json", "[1]", "{}", '{"intent": 5}', '{"intent": "x", "cmd": "rm"}'])
def test_rejects_invalid_output(text):
    with pytest.raises(ProviderError):
        run(reply(text))


@pytest.mark.parametrize("response", [httpx.Response(429), httpx.Response(500, text="test-key"), httpx.Response(200, json={}), httpx.Response(200, text="<html>")])
def test_failures_are_safe(response):
    with pytest.raises(ProviderError) as err:
        run(lambda request: response)
    assert "test-key" not in str(err.value)


def test_network_failure():
    def handler(request):
        raise httpx.ConnectError("boom")

    with pytest.raises(ProviderError):
        run(handler)
