#!/usr/bin/env python3
from __future__ import annotations

import argparse
import asyncio

from dotenv import load_dotenv

from app.core.config import Settings
from app.services.llm_service import LLMService


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Smoke test the LLM service")
    parser.add_argument("--text", default="ఎలా ఉన్నావు", help="User text to send to the model")
    return parser.parse_args()


async def main() -> None:
    load_dotenv()
    args = parse_args()
    settings = Settings()
    service = LLMService(settings)

    try:
        print("=== LLM Smoke Test ===")
        print(f"Input: {args.text}")
        print("Output:")
        full = []
        async for token in service.generate_stream(user_text=args.text):
            print(token, end="", flush=True)
            full.append(token)
        print()
        print("---")
        print("Full response:")
        print("".join(full))
    finally:
        await service.aclose()


if __name__ == "__main__":
    asyncio.run(main())
