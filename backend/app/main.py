from __future__ import annotations

from fastapi import FastAPI

from app.api.router import api_router
from app.core.config import get_settings
from app.core.logging import logger
from app.memory.conversation_store import ConversationStore
from app.websocket.manager import WebSocketManager


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(title="Bablu Backend", version="1.0.0", debug=settings.debug)
    app.include_router(api_router)

    app.state.settings = settings
    app.state.ws_manager = WebSocketManager()
    app.state.conversation_store = ConversationStore(settings.database_path)

    @app.on_event("startup")
    async def _startup() -> None:
        await app.state.conversation_store.initialize()
        logger.info({"event": "startup", "message": "backend_started"})

    @app.on_event("shutdown")
    async def _shutdown() -> None:
        await app.state.ws_manager.shutdown()
        await app.state.conversation_store.close()
        logger.info({"event": "shutdown", "message": "backend_stopped"})

    return app


app = create_app()
