from __future__ import annotations

import asyncio
from concurrent.futures import ThreadPoolExecutor
from typing import Optional

from faster_whisper import WhisperModel
import httpx

from app.core.config import Settings
from app.utils.audio_utils import pcm16le_to_float32
from app.core.logging import logger


class STTService:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._executor = ThreadPoolExecutor(max_workers=2)
        # If Sarvam is configured, prefer remote STT. Otherwise load local Whisper model.
        self._model = None
        if not (settings.sarvam_api_key and settings.sarvam_stt_model):
            self._model = WhisperModel(
                settings.whisper_model_size,
                device=settings.whisper_device,
                compute_type=settings.whisper_compute_type,
            )
            logger.info({"event": "stt_model_loaded", "model": settings.whisper_model_size, "device": settings.whisper_device})
        # async http client for remote STT
        self._http: httpx.AsyncClient | None = None
        if settings.sarvam_api_key and settings.sarvam_stt_model:
            self._http = httpx.AsyncClient(timeout=60.0)

    async def transcribe_pcm16(self, audio_bytes: bytes, *, language: Optional[str] = None) -> str:
        loop = asyncio.get_running_loop()
        audio = pcm16le_to_float32(audio_bytes)
        logger.debug({"event": "stt_transcribe_start", "length": len(audio_bytes)})
        # If Sarvam is configured, call remote STT endpoint.
        if self._settings.sarvam_api_key and self._settings.sarvam_stt_model:
            try:
                url = f"{self._settings.sarvam_base_url.rstrip('/')}/stt"
                headers = {"Authorization": f"Bearer {self._settings.sarvam_api_key}"}
                files = {"file": ("audio.wav", audio_bytes, "audio/wav")}
                data = {"model": self._settings.sarvam_stt_model}
                if language or self._settings.sarvam_language:
                    data["language"] = language or self._settings.sarvam_language

                logger.info({"event": "stt_remote_request", "url": url, "model": self._settings.sarvam_stt_model})
                if self._http is None:
                    # create a temporary client
                    async with httpx.AsyncClient(timeout=60.0) as client:
                        r = await client.post(url, headers=headers, files=files, data=data)
                else:
                    r = await self._http.post(url, headers=headers, files=files, data=data)
                r.raise_for_status()
                body = r.json()
                # Expecting response like {"transcript": "..."}
                transcript = body.get("transcript") or body.get("text") or ""
                logger.debug({"event": "stt_remote_done", "len": len(transcript)})
                if transcript:
                    return transcript
            except Exception as e:
                logger.exception({"event": "stt_remote_failed", "error": str(e)})

        # Fallback to local Whisper model if available
        if self._model is None:
            raise RuntimeError("No STT model configured (Sarvam not configured and Whisper model failed to load).")

        def _run() -> str:
            segments, _info = self._model.transcribe(audio, language=language)
            text = " ".join(seg.text.strip() for seg in segments if seg.text)
            return text.strip()

        try:
            return await loop.run_in_executor(self._executor, _run)
        except Exception as e:
            logger.exception({"event": "stt_transcribe_failed", "error": str(e)})
            raise
