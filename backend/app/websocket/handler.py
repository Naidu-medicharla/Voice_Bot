from __future__ import annotations

import asyncio
import base64
from dataclasses import dataclass
from typing import Literal, Optional

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.config import Settings
from app.core.logging import logger
from app.memory.conversation_store import ConversationStore
from app.services.llm_service import LLMService
from app.services.stt_service import STTService
from app.services.tts_service import TTSService
from app.utils.text_utils import normalize_text
from app.websocket.manager import WebSocketManager

router = APIRouter()

AssistantState = Literal["idle", "listening", "thinking", "responding", "error"]


@dataclass
class SessionRuntime:
    session_id: str
    ws: WebSocket
    state: AssistantState = "idle"
    online: bool = False
    lock: asyncio.Lock = asyncio.Lock()
    interrupt_event: asyncio.Event = asyncio.Event()
    tasks: list[asyncio.Task] = None  # type: ignore[assignment]

    def __post_init__(self) -> None:
        if self.tasks is None:
            self.tasks = []


async def _safe_put(q: asyncio.Queue[bytes], item: bytes) -> None:
    try:
        q.put_nowait(item)
    except asyncio.QueueFull:
        try:
            _ = q.get_nowait()
        except asyncio.QueueEmpty:
            return
        try:
            q.put_nowait(item)
        except asyncio.QueueFull:
            return


async def _set_state(manager: WebSocketManager, runtime: SessionRuntime, state: AssistantState) -> None:
    runtime.state = state
    await manager.send_state(runtime.session_id, state, online=runtime.online)


async def _set_online(manager: WebSocketManager, runtime: SessionRuntime, online: bool) -> None:
    runtime.online = online
    await manager.send_state(runtime.session_id, runtime.state, online=runtime.online)


async def _handle_utterance(
    *,
    settings: Settings,
    manager: WebSocketManager,
    runtime: SessionRuntime,
    conversation_store: ConversationStore,
    stt: STTService,
    llm: LLMService,
    tts: TTSService,
    audio: bytes,
) -> None:
    await manager.send_log(runtime.session_id, "info", f"utterance_received bytes={len(audio)}")

    try:
        text = await stt.transcribe_pcm16(audio, language=None)
    except Exception as e:
        await manager.send_log(runtime.session_id, "error", f"stt_failed: {e}")
        await _set_state(manager, runtime, "error")
        return

    # Log the raw STT transcript on the server for debugging/traceability
    logger.info({"event": "stt_transcript", "session_id": runtime.session_id, "transcript": text})
    text_norm = normalize_text(text)
    await manager.send_log(runtime.session_id, "info", f"stt_text={text_norm!r}")
    if not text_norm:
        await manager.send_log(runtime.session_id, "warning", "empty_transcript")
        await _set_state(manager, runtime, "idle")
        return

    # Always show transcript to UI
    await manager.send_json(runtime.session_id, {"type": "transcript", "text": text})

    wake_norm = normalize_text(settings.wake_phrase)
    sleep_norm = normalize_text(settings.sleep_phrase)

    # Deactivation phrase always works once online.
    if runtime.online and sleep_norm and sleep_norm in text_norm:
        await manager.send_log(runtime.session_id, "info", f"deactivated_by_phrase phrase={settings.sleep_phrase!r}")
        await _set_online(manager, runtime, False)
        await _set_state(manager, runtime, "idle")
        return

    # Activation gate: first usable utterance must contain wake phrase.
    if not runtime.online:
        if wake_norm and wake_norm in text_norm:
            await manager.send_log(runtime.session_id, "info", f"activated_by_phrase phrase={settings.wake_phrase!r}")
            await _set_online(manager, runtime, True)
        else:
            await manager.send_log(
                runtime.session_id,
                "warning",
                f"ignored_until_activation need_phrase={settings.wake_phrase!r}",
            )
            await _set_state(manager, runtime, "idle")
            return

    # Online: proceed to LLM
    async with runtime.lock:
        await _set_state(manager, runtime, "thinking")

        await manager.send_log(runtime.session_id, "info", "llm_request history=0")
        full = ""
        await _set_state(manager, runtime, "responding")

        try:
            async for token in llm.generate_stream(user_text=text, interrupt_event=runtime.interrupt_event):
                full += token
                await manager.send_json(
                    runtime.session_id,
                    {"type": "llm_token", "token": token, "is_final": False},
                )
        except Exception as e:
            await manager.send_log(runtime.session_id, "error", f"llm_failed: {e}")
            await _set_state(manager, runtime, "error")
            return

        full = full.strip()
        await manager.send_json(runtime.session_id, {"type": "llm_token", "token": "", "is_final": True})

        # Log the final LLM response text on the server
        logger.info({"event": "llm_response", "session_id": runtime.session_id, "response": full})

        if full:
            try:
                await manager.send_log(runtime.session_id, "info", "tts_start")
                wav = await tts.synthesize_wav(full)
                b64 = base64.b64encode(wav).decode("ascii")
                await manager.send_json(runtime.session_id, {"type": "tts_audio", "data": b64, "is_final": True})
                await manager.send_log(runtime.session_id, "info", f"tts_done bytes={len(wav)}")
            except Exception as e:
                await manager.send_log(runtime.session_id, "error", f"tts_failed: {e}")
                await _set_state(manager, runtime, "error")
                return

        await _set_state(manager, runtime, "idle")


@router.websocket("/ws/{session_id}")
async def ws_endpoint(websocket: WebSocket, session_id: str) -> None:
    await websocket.accept()
    logger.info({"event": "ws_accepted", "session_id": session_id})

    settings: Settings = websocket.app.state.settings
    manager: WebSocketManager = websocket.app.state.ws_manager
    conversation_store: ConversationStore = websocket.app.state.conversation_store

    # Lazy singleton services
    if not hasattr(websocket.app.state, "stt_service"):
        websocket.app.state.stt_service = STTService(settings)
        logger.info({"event": "stt_service_created"})
    if not hasattr(websocket.app.state, "llm_service"):
        websocket.app.state.llm_service = LLMService(settings)
        logger.info({"event": "llm_service_created"})
    if not hasattr(websocket.app.state, "tts_service"):
        websocket.app.state.tts_service = TTSService(settings)
        logger.info({"event": "tts_service_created"})

    stt: STTService = websocket.app.state.stt_service
    llm: LLMService = websocket.app.state.llm_service
    tts: TTSService = websocket.app.state.tts_service

    runtime = SessionRuntime(session_id=session_id, ws=websocket)

    await manager.register(session_id, websocket)
    await manager.send_state(session_id, "idle", online=False)
    await manager.send_log(session_id, "info", "connected")

    try:
        while True:
            msg = await websocket.receive_json()
            msg_type = msg.get("type")

            if msg_type == "begin_listen":
                await manager.send_log(session_id, "info", "client_begin_listen")
                runtime.interrupt_event.clear()
                await _set_state(manager, runtime, "listening")
                continue

            if msg_type == "audio_utterance":
                b64 = msg.get("data")
                if not isinstance(b64, str):
                    continue
                try:
                    audio = base64.b64decode(b64)
                except Exception as e:
                    await manager.send_log(session_id, "warning", f"bad_audio_base64: {e}")
                    continue

                if runtime.state != "listening":
                    await manager.send_log(session_id, "warning", f"utterance_ignored state={runtime.state}")
                    continue

                logger.debug({"event": "audio_utterance_received", "session_id": session_id, "state": runtime.state, "size": len(b64) if isinstance(b64, str) else None})

                # Process serially to keep state clean.
                await _handle_utterance(
                    settings=settings,
                    manager=manager,
                    runtime=runtime,
                    conversation_store=conversation_store,
                    stt=stt,
                    llm=llm,
                    tts=tts,
                    audio=audio,
                )
                continue

            if msg_type == "text_message":
                # Text-mode: user sent text instead of audio. Require wake phrase to activate.
                text = msg.get("text")
                if not isinstance(text, str):
                    continue

                # Normalize activation/deactivation phrases
                wake_norm = normalize_text(settings.wake_phrase)
                sleep_norm = normalize_text(settings.sleep_phrase)

                logger.info({"event": "text_received", "session_id": session_id, "text": text})
                text_norm = normalize_text(text)

                # Deactivation phrase when online
                if runtime.online and sleep_norm and sleep_norm in text_norm:
                    await manager.send_log(session_id, "info", f"deactivated_by_phrase phrase={settings.sleep_phrase!r}")
                    await _set_online(manager, runtime, False)
                    await _set_state(manager, runtime, "idle")
                    continue

            if msg_type == "client_event":
                # Receive client-side events for auditing (e.g. attempted empty sends)
                event = msg.get("event")
                details = msg.get("details")
                logger.info({"event": "client_event", "session_id": session_id, "client_event": event, "details": details})
                await manager.send_log(session_id, "info", f"client_event_received: {event}")
                continue

            # Unknown or unhandled message types
            if msg_type is not None:
                logger.debug({"event": "unknown_msg_type", "session_id": session_id, "type": msg_type})

                # Activation gate
                if not runtime.online:
                    if wake_norm and wake_norm in text_norm:
                        await manager.send_log(session_id, "info", f"activated_by_phrase phrase={settings.wake_phrase!r}")
                        await _set_online(manager, runtime, True)
                    else:
                        await manager.send_log(session_id, "warning", f"ignored_until_activation need_phrase={settings.wake_phrase!r}")
                        await _set_state(manager, runtime, "idle")
                        continue

                # Online: send text to LLM and stream response back
                async with runtime.lock:
                    await _set_state(manager, runtime, "thinking")

                    await manager.send_log(session_id, "info", "llm_request history=0 mode=text")
                    full = ""
                    await _set_state(manager, runtime, "responding")

                    try:
                        async for token in llm.generate_stream(user_text=text, interrupt_event=runtime.interrupt_event):
                            full += token
                    except Exception as e:
                        await manager.send_log(runtime.session_id, "error", f"llm_failed: {e}")
                        await _set_state(manager, runtime, "error")
                        continue

                    full = full.strip()

                    # Log and persist
                    logger.info({"event": "llm_response", "session_id": runtime.session_id, "response": full})

                    if full:
                        # Synthesize TTS and send audio back to client (text-mode responses should speak)
                        try:
                            await manager.send_log(runtime.session_id, "info", "tts_start")
                            wav = await tts.synthesize_wav(full)
                            b64 = base64.b64encode(wav).decode("ascii")
                            await manager.send_json(runtime.session_id, {"type": "tts_audio", "data": b64, "is_final": True})
                            await manager.send_log(runtime.session_id, "info", f"tts_done bytes={len(wav)}")
                        except Exception as e:
                            await manager.send_log(runtime.session_id, "error", f"tts_failed: {e}")
                            await _set_state(manager, runtime, "error")
                            continue

                    await _set_state(manager, runtime, "idle")
                    continue

    except WebSocketDisconnect:
        logger.info({"event": "ws_disconnect", "session_id": session_id})
    except Exception as e:
        logger.exception({"event": "ws_unhandled_error", "session_id": session_id, "error": str(e)})
    finally:
        for t in runtime.tasks:
            t.cancel()
        await manager.unregister(session_id)
        logger.info({"event": "ws_cleanup", "session_id": session_id})
