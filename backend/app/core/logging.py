from __future__ import annotations

import json
import sys
from typing import Any

from loguru import logger as _logger

logger = _logger


def configure_logging(*, debug: bool) -> None:
    logger.remove()

    def _sink(message: Any) -> None:
        record = message.record
        payload = {
            "time": record["time"].isoformat(),
            "level": record["level"].name.lower(),
            "message": record["message"],
        }
        if isinstance(record["extra"], dict) and record["extra"]:
            payload.update(record["extra"])
        sys.stdout.write(json.dumps(payload, ensure_ascii=False) + "\n")

    logger.add(_sink, level="DEBUG" if debug else "INFO")
