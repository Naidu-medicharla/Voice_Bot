from __future__ import annotations

import re
from app.core.logging import logger


_whitespace = re.compile(r"\s+")


def normalize_text(text: str) -> str:
    text = text.lower().strip()
    text = _whitespace.sub(" ", text)
    logger.debug({"event": "normalize_text", "input_len": len(text)})
    return text
