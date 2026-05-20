from __future__ import annotations

from fastapi import APIRouter
from fastapi import Request

from app.core.logging import logger

router = APIRouter()


@router.get("/health")
async def health() -> dict:
    return {"status": "ok"}


@router.post("/client_log")
async def client_log(req: Request) -> dict:
    try:
        data = await req.json()
    except Exception:
        data = {"error": "invalid_json"}
    logger.info({"event": "client_log", "data": data})
    return {"status": "ok"}
