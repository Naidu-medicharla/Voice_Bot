from __future__ import annotations

import base64
import asyncio
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import tempfile

from app.core.config import Settings
from app.core.logging import logger
import httpx


class TTSService:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._executor = ThreadPoolExecutor(max_workers=1)

        # httpx async client for remote TTS (Sarvam)
        self._client = httpx.AsyncClient(timeout=60.0)

    def _normalize_sarvam_speaker(self) -> str:
        speaker = (self._settings.sarvam_tts_voice or "shubh").strip().lower()
        allowed_speakers = {
            "shubh", "aditya", "ritu", "priya", "neha", "rahul", "pooja", "rohan",
            "simran", "kavya", "amit", "dev", "ishita", "shreya", "ratan", "varun",
            "manan", "sumit", "roopa", "kabir", "aayan", "ashutosh", "advait", "anand",
            "tanya", "tarun", "sunny", "mani", "gokul", "vijay", "shruti", "suhani",
            "mohit", "kavitha", "rehan", "soham", "rupali",
        }
        if speaker not in allowed_speakers:
            logger.warning({"event": "tts_speaker_fallback", "requested": speaker, "fallback": "shubh"})
            return "shubh"
        return speaker

    def _synthesize_with_piper_cli(self, text: str) -> bytes:
        model_path = Path(self._settings.piper_model_path)
        if not model_path.exists():
            logger.error({"event": "piper_model_missing", "path": str(model_path)})
            raise RuntimeError(f"Piper model not found: {model_path}")

        piper_exe = self._settings.piper_exe
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_path = Path(tmp.name)

        try:
            # Piper reads text from stdin and writes WAV to the output file.
            # https://github.com/rhasspy/piper
            logger.debug({"event": "tts_synthesize_start", "text_len": len(text)})
            subprocess.run(
                [piper_exe, "--model", str(model_path), "--output_file", str(tmp_path)],
                input=text,
                text=True,
                encoding="utf-8",
                check=True,
                capture_output=True,
            )
            data = tmp_path.read_bytes()
            logger.debug({"event": "tts_synthesize_done", "bytes": len(data)})
            return data
        except FileNotFoundError as e:
            logger.exception({"event": "piper_exe_missing", "exe": piper_exe})
            raise RuntimeError(
                f"Piper executable not found ({piper_exe}). Set PIPER_EXE in .env or add piper to PATH."
            ) from e
        except subprocess.CalledProcessError as e:
            stderr = (e.stderr or "").strip()
            logger.exception({"event": "piper_synthesis_failed", "stderr": stderr})
            raise RuntimeError(f"Piper synthesis failed: {stderr or e}") from e
        finally:
            try:
                tmp_path.unlink(missing_ok=True)
            except Exception:
                pass

    async def synthesize_wav(self, text: str) -> bytes:
        loop = asyncio.get_running_loop()

        # If Sarvam TTS is configured, try remote TTS first.
        if self._settings.sarvam_api_key and self._settings.sarvam_tts_model:
            try:
                base = self._settings.sarvam_base_url.rstrip("/")
                if base.endswith("/v1"):
                    base = base[:-3]
                url = f"{base}/text-to-speech"
                headers = {
                    "api-subscription-key": self._settings.sarvam_api_key,
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                }
                target_language = (self._settings.sarvam_tts_language or self._settings.sarvam_language or "te-IN").strip()
                payload = {
                    "model": self._settings.sarvam_tts_model,
                    "speaker": self._normalize_sarvam_speaker(),
                    "target_language_code": target_language,
                    "text": text,
                }
                logger.info({"event": "tts_remote_request", "model": self._settings.sarvam_tts_model, "speaker": payload["speaker"], "url": url, "payload": payload})
                r = await self._client.post(url, headers=headers, json=payload, timeout=60.0)
                logger.info({"event": "tts_remote_response", "status": r.status_code, "body": r.text})
                r.raise_for_status()
                body = r.json()
                audios = body.get("audios") if isinstance(body, dict) else None
                if isinstance(audios, list) and audios:
                    audio_b64 = audios[0]
                    if isinstance(audio_b64, str) and audio_b64:
                        audio_bytes = base64.b64decode(audio_b64)
                        logger.debug({"event": "tts_remote_done", "bytes": len(audio_bytes)})
                        return audio_bytes
                if r.content:
                    # Defensive fallback in case the API returns raw bytes in the future.
                    logger.debug({"event": "tts_remote_done_raw", "bytes": len(r.content)})
                    return r.content
                raise RuntimeError("Sarvam TTS returned no audio payload")
            except Exception as e:
                logger.exception({"event": "tts_remote_failed", "error": str(e)})

        def _run() -> bytes:
            return self._synthesize_with_piper_cli(text)

        return await loop.run_in_executor(self._executor, _run)
