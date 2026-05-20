#!/usr/bin/env python3
from __future__ import annotations

import argparse
import asyncio
import wave
from pathlib import Path

from dotenv import load_dotenv

from app.core.config import Settings
from app.services.stt_service import STTService


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Smoke test the STT service")
    parser.add_argument("--audio", required=True, help="Path to a mono 16-bit PCM WAV or raw PCM16LE file")
    parser.add_argument("--language", default=None, help="Optional language code, e.g. te-IN")
    return parser.parse_args()


def load_audio_bytes(path: Path) -> bytes:
    if path.suffix.lower() == ".wav":
        with wave.open(str(path), "rb") as wav_file:
            channels = wav_file.getnchannels()
            sample_width = wav_file.getsampwidth()
            frame_rate = wav_file.getframerate()
            if channels != 1:
                raise ValueError(f"Expected mono WAV, got {channels} channels")
            if sample_width != 2:
                raise ValueError(f"Expected 16-bit PCM WAV, got sample width {sample_width}")
            if frame_rate != 16000:
                raise ValueError(f"Expected 16kHz WAV, got {frame_rate}Hz")
            return wav_file.readframes(wav_file.getnframes())
    return path.read_bytes()


async def main() -> None:
    load_dotenv()
    args = parse_args()
    audio_path = Path(args.audio)
    if not audio_path.exists():
        raise FileNotFoundError(audio_path)

    settings = Settings()
    service = STTService(settings)
    try:
        audio_bytes = load_audio_bytes(audio_path)
        print("=== STT Smoke Test ===")
        print(f"Input file: {audio_path}")
        print(f"Bytes: {len(audio_bytes)}")
        text = await service.transcribe_pcm16(audio_bytes, language=args.language)
        print("Transcript:")
        print(text)
    finally:
        # STTService does not expose close; nothing to close here.
        pass


if __name__ == "__main__":
    asyncio.run(main())
