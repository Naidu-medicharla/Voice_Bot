from __future__ import annotations

import uvicorn

from app.core.config import get_settings
from app.core.logging import configure_logging, logger


def main() -> None:
    settings = get_settings()
    configure_logging(debug=settings.debug)
    logger.info({"event": "process_start", "host": settings.host, "port": settings.port, "debug": settings.debug})

    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_config=None,
    )


if __name__ == "__main__":
    main()
