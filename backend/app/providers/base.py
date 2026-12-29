"""Provider-independent contracts. Real adapters arrive in Phase 3.

Until then every capability reports `configured: False` and calling it raises,
so nothing can return a made-up result.
"""
from abc import ABC, abstractmethod


class ProviderNotConfigured(RuntimeError):
    def __init__(self, capability: str):
        super().__init__(f"No provider is configured for {capability}.")
        self.capability = capability


class SpeechToText(ABC):
    @abstractmethod
    async def transcribe(self, audio: bytes, mime_type: str, language: str | None) -> str: ...


class TextToSpeech(ABC):
    @abstractmethod
    async def synthesize(self, text: str, language: str) -> bytes: ...


class LanguageModel(ABC):
    @abstractmethod
    async def complete_json(self, system: str, user: str, schema: dict) -> dict: ...


class Translator(ABC):
    @abstractmethod
    async def translate(self, text: str, source: str, target: str) -> str: ...


class DocumentExtractor(ABC):
    @abstractmethod
    async def extract_text(self, content: bytes, mime_type: str) -> str: ...


CAPABILITIES = {
    "speech_to_text": SpeechToText,
    "text_to_speech": TextToSpeech,
    "language_model": LanguageModel,
    "translation": Translator,
    "document_extraction": DocumentExtractor,
}

_registry: dict[str, object] = {}


def register(capability: str, provider: object) -> None:
    if not isinstance(provider, CAPABILITIES[capability]):
        raise TypeError(f"Provider does not implement {capability}.")
    _registry[capability] = provider


def get_provider(capability: str):
    if capability not in _registry:
        raise ProviderNotConfigured(capability)
    return _registry[capability]


def status() -> dict[str, dict]:
    return {name: {"configured": name in _registry} for name in CAPABILITIES}
