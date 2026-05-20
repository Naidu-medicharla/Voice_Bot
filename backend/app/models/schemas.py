from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class ConversationRecord(BaseModel):
    id: int
    session_id: str
    role: Literal["user", "assistant"]
    content: str
    timestamp: datetime
