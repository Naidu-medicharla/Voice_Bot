from __future__ import annotations

import asyncio
from typing import Any, Dict, Optional

from fastapi import WebSocket

from app.core.logging import logger


class WebSocketManager:
    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._connections: Dict[str, WebSocket] = {}

    async def register(self, session_id: str, websocket: WebSocket) -> None:
        async with self._lock:
            self._connections[session_id] = websocket
        logger.info({"event": "ws_register", "session_id": session_id})

    async def unregister(self, session_id: str) -> None:
        async with self._lock:
            self._connections.pop(session_id, None)
        logger.info({"event": "ws_unregister", "session_id": session_id})

    async def shutdown(self) -> None:
        async with self._lock:
            conns = list(self._connections.items())
            self._connections.clear()
        for session_id, ws in conns:
            try:
                await ws.close()
            except Exception:
                logger.exception({"event": "ws_close_failed", "session_id": session_id})

    async def send_json(self, session_id: str, payload: Dict[str, Any]) -> None:
        ws: Optional[WebSocket]
        async with self._lock:
            ws = self._connections.get(session_id)
        if ws is None:
            return
        try:
            await ws.send_json(payload)
        except Exception:
            logger.exception({"event": "ws_send_failed", "session_id": session_id, "payload_type": payload.get("type")})

    async def send_log(self, session_id: str, level: str, message: str) -> None:
        logger.debug({"event": "ws_out_log", "session_id": session_id, "level": level, "message": message})
        await self.send_json(session_id, {"type": "log", "level": level, "message": message})

    async def send_state(self, session_id: str, state: str, *, online: bool | None = None) -> None:
        payload: Dict[str, Any] = {"type": "state_update", "state": state}
        if online is not None:
            payload["online"] = online
        await self.send_json(session_id, payload)
