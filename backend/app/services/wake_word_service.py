from __future__ import annotations

import asyncio
from dataclasses import dataclass

from rapidfuzz import fuzz

from app.core.config import Settings
from app.core.constants import SLEEP_PHRASE_VARIANTS, WAKE_PHRASE_VARIANTS
from app.utils.text_utils import normalize_text
from app.core.logging import logger


@dataclass(frozen=True)
class WakeEvent:
    kind: str  # 'wake' | 'sleep'
    phrase: str
    transcript: str
    score: int


class WakeWordService:
    def __init__(
        self,
        *,
        settings: Settings,
        stt_service: object,
        threshold: int,
    ) -> None:
        self._settings = settings
        self._stt_service = stt_service
        self._threshold = threshold

    async def run(self, audio_queue: "asyncio.Queue[bytes]", event_queue: "asyncio.Queue[WakeEvent]") -> None:
        while True:
            audio = await audio_queue.get()
            transcript = ""
            try:
                transcript = await self._stt_service.transcribe_pcm16(audio, language=None)  # type: ignore[attr-defined]
            except Exception as e:
                logger.exception({"event": "wake_stt_failed", "error": str(e)})
                continue

            logger.debug({"event": "wake_transcript", "transcript_len": len(transcript)})
            t = normalize_text(transcript)
            if not t:
                continue

            for phrase in WAKE_PHRASE_VARIANTS:
                score = int(fuzz.partial_ratio(t, normalize_text(phrase)))
                if score >= self._threshold:
                    logger.info({"event": "wake_detected", "phrase": phrase, "score": score})
                    await event_queue.put(WakeEvent("wake", phrase, transcript, score))
                    break

            for phrase in SLEEP_PHRASE_VARIANTS:
                score = int(fuzz.partial_ratio(t, normalize_text(phrase)))
                if score >= self._threshold:
                    logger.info({"event": "sleep_detected", "phrase": phrase, "score": score})
                    await event_queue.put(WakeEvent("sleep", phrase, transcript, score))
                    break
