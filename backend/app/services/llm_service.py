from __future__ import annotations

import json
import re
from typing import AsyncGenerator

import httpx
from openai import AsyncOpenAI

from app.core.config import Settings
from app.core.logging import logger


SYSTEM_PROMPT = (
    "You are BABLU, a Telugu voice assistant.\n"
    "Rules:\n"
    "- Reply ONLY in Telugu.\n"
    "- Give ONLY the final answer.\n"
    "- Never explain reasoning.\n"
    "- Never think step-by-step.\n"
    "- Never output thinking text.\n"
    "- Never say phrases like 'Okay, the user asked'.\n"
    "- Never output <think> tags.\n"
    "- Keep responses short, natural, and voice-friendly.\n"
)

MAX_CONTENT_CHARS = 1200


def _contains_telugu(text: str) -> bool:
    return any(0x0C00 <= ord(ch) <= 0x0C7F for ch in text)


def _build_system_prompt(detected_language: str | None = None) -> str:
    if detected_language == "te-IN":
        return SYSTEM_PROMPT

    return (
        "You are BABLU, a concise voice assistant.\n"
        "Reply directly with the final answer only.\n"
        "Never explain reasoning.\n"
        "Keep responses short and natural.\n"
    )


def _remove_reasoning_blocks(text: str) -> str:
    if not text:
        return ""

    cleaned = text.strip()

    cleaned = re.sub(
        r"<think>.*?</think>",
        "",
        cleaned,
        flags=re.DOTALL | re.IGNORECASE,
    )

    reasoning_patterns = [
        r"^Okay,.*?(?=\n\n|\Z)",
        r"^Let me.*?(?=\n\n|\Z)",
        r"^I need to.*?(?=\n\n|\Z)",
        r"^The user.*?(?=\n\n|\Z)",
        r"^First,.*?(?=\n\n|\Z)",
        r"^Since.*?(?=\n\n|\Z)",
    ]

    for pattern in reasoning_patterns:
        cleaned = re.sub(
            pattern,
            "",
            cleaned,
            flags=re.DOTALL | re.IGNORECASE,
        ).strip()

    return cleaned.strip()


def _extract_final_answer(text: str) -> str:
    cleaned = _remove_reasoning_blocks(text)

    if not cleaned:
        return ""

    paragraphs = [
        paragraph.strip()
        for paragraph in cleaned.split("\n\n")
        if paragraph.strip()
    ]

    telugu_paragraphs = [paragraph for paragraph in paragraphs if _contains_telugu(paragraph)]

    if telugu_paragraphs:
        cleaned = telugu_paragraphs[-1]
    elif paragraphs:
        cleaned = paragraphs[-1]

    cleaned = cleaned.replace("</think>", "").strip()

    return cleaned[:MAX_CONTENT_CHARS]


class LLMService:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._client = httpx.AsyncClient(timeout=httpx.Timeout(60.0, read=60.0))
        self._groq_client: AsyncOpenAI | None = None

        if self._settings.groq_api_key:
            self._groq_client = AsyncOpenAI(
                api_key=self._settings.groq_api_key,
                base_url="https://api.groq.com/openai/v1",
            )

    async def aclose(self) -> None:
        await self._client.aclose()
        if self._groq_client is not None:
            await self._groq_client.close()

    async def generate_stream(
        self,
        *,
        user_text: str,
        interrupt_event: object | None = None,
    ) -> AsyncGenerator[str, None]:
        detected_lang = None

        if self._settings.sarvam_language:
            detected_lang = self._settings.sarvam_language
        elif _contains_telugu(user_text):
            detected_lang = "te-IN"

        system_prompt = _build_system_prompt(detected_lang)

        logger.debug({
            "event": "llm_prompt_built",
            "prompt_len": len(user_text),
            "detected_lang": detected_lang,
        })

        if self._groq_client is not None and self._settings.groq_model:
            try:
                logger.info({
                    "event": "llm_request_groq",
                    "model": self._settings.groq_model,
                })

                response = await self._groq_client.chat.completions.create(
                    model=self._settings.groq_model,
                    messages=[
                        {
                            "role": "system",
                            "content": system_prompt,
                        },
                        {
                            "role": "user",
                            "content": user_text.strip(),
                        },
                    ],
                    temperature=0.2,
                    max_tokens=self._settings.groq_max_tokens,
                    stop=["</think>"],
                )

                raw_content = response.choices[0].message.content or ""
                cleaned = _extract_final_answer(raw_content)

                logger.info({
                    "event": "cleaned_response",
                    "response": cleaned,
                })

                if cleaned:
                    yield cleaned
                    return

            except Exception as exc:
                logger.exception({
                    "event": "llm_groq_failed",
                    "model": self._settings.groq_model,
                    "error": str(exc),
                })

        async def _try_ollama_model(model: str) -> AsyncGenerator[str, None]:
            url = f"{self._settings.ollama_url.rstrip('/')}/api/generate"

            payload = {
                "model": model,
                "prompt": user_text,
                "stream": True,
            }

            logger.info({
                "event": "llm_request_ollama",
                "model": model,
            })

            async with self._client.stream(
                "POST",
                url,
                json=payload,
            ) as r:
                r.raise_for_status()

                chunks: list[str] = []

                async for line in r.aiter_lines():
                    if not line:
                        continue

                    data = json.loads(line)

                    if "response" in data and data["response"]:
                        chunks.append(data["response"])

                    if data.get("done"):
                        break

                final_text = _extract_final_answer("".join(chunks))

                if final_text:
                    yield final_text

        try:
            async for token in _try_ollama_model(self._settings.ollama_model):
                yield token

        except Exception:
            logger.exception({
                "event": "llm_ollama_primary_failed",
                "model": self._settings.ollama_model,
            })

            try:
                async for token in _try_ollama_model(self._settings.ollama_fallback_model):
                    yield token

            except Exception:
                logger.exception({
                    "event": "llm_ollama_fallback_failed",
                    "model": self._settings.ollama_fallback_model,
                })
