#!/usr/bin/env python3
from __future__ import annotations

import argparse
import asyncio
from pathlib import Path

from dotenv import load_dotenv

from app.core.config import Settings
from app.services.tts_service import TTSService


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Smoke test the TTS service")
    parser.add_argument(
        "--text",
        default="నేను బాగానే ఉన్నాను, ధన్యవాదాలు! మీరు ఎలా ఉన్నారు?",
        help="Text to synthesize",
    )
    parser.add_argument("--output", default="tts_test_output.wav", help="Output WAV path")
    return parser.parse_args()


async def main() -> None:
    load_dotenv()
    args = parse_args()
    settings = Settings()
    service = TTSService(settings)

    try:
        print("=== TTS Smoke Test ===")
        print(f"Text: {args.text}")
        wav_bytes = await service.synthesize_wav(args.text)
        output_path = Path(args.output)
        output_path.write_bytes(wav_bytes)
        print(f"Wrote {len(wav_bytes)} bytes to {output_path.resolve()}")
    finally:
        await service._client.aclose()


if __name__ == "__main__":
    asyncio.run(main())
