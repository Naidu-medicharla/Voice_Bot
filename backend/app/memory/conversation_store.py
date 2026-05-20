from __future__ import annotations

import asyncio
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import List

import aiosqlite
from app.core.logging import logger


@dataclass(frozen=True)
class ConversationMessage:
    session_id: str
    role: str  # 'user' | 'assistant'
    content: str
    timestamp: str


class ConversationStore:
    def __init__(self, database_path: str) -> None:
        db_path = Path(database_path)
        if not db_path.is_absolute():
            # Resolve relative paths against the backend directory, not the current working directory.
            backend_root = Path(__file__).resolve().parents[2]
            db_path = backend_root / db_path

        self._database_path = db_path
        self._conn: aiosqlite.Connection | None = None
        self._lock = asyncio.Lock()
        logger.debug({"event": "conversation_store_init", "database_path": str(self._database_path)})

    async def initialize(self) -> None:
        async with self._lock:
            if self._conn is not None:
                return
            self._database_path.parent.mkdir(parents=True, exist_ok=True)
            self._conn = await aiosqlite.connect(str(self._database_path))
            await self._conn.execute("PRAGMA journal_mode=WAL;")
            await self._conn.execute(
                """
                CREATE TABLE IF NOT EXISTS conversations (
                  id INTEGER PRIMARY KEY AUTOINCREMENT,
                  session_id TEXT NOT NULL,
                  role TEXT NOT NULL,
                  content TEXT NOT NULL,
                  timestamp TEXT NOT NULL
                );
                """
            )
            await self._conn.commit()
            logger.info({"event": "conversation_store_initialized", "database_path": str(self._database_path)})

    async def close(self) -> None:
        async with self._lock:
            if self._conn is None:
                return
            await self._conn.close()
            self._conn = None
            logger.info({"event": "conversation_store_closed"})

    async def add_message(self, session_id: str, role: str, content: str) -> None:
        ts = datetime.now(timezone.utc).isoformat()
        async with self._lock:
            assert self._conn is not None
            await self._conn.execute(
                "INSERT INTO conversations(session_id, role, content, timestamp) VALUES (?, ?, ?, ?)",
                (session_id, role, content, ts),
            )
            await self._conn.commit()
        logger.debug({"event": "conversation_added", "session_id": session_id, "role": role, "ts": ts})

    async def get_recent(self, session_id: str, limit: int) -> List[ConversationMessage]:
        async with self._lock:
            assert self._conn is not None
            cur = await self._conn.execute(
                "SELECT session_id, role, content, timestamp FROM conversations WHERE session_id = ? ORDER BY id DESC LIMIT ?",
                (session_id, limit),
            )
            rows = await cur.fetchall()

        # return oldest->newest
        messages = [ConversationMessage(*row) for row in rows][::-1]
        logger.debug({"event": "conversation_get_recent", "session_id": session_id, "returned": len(messages)})
        return messages
