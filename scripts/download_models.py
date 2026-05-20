from __future__ import annotations

import os
import sys
import urllib.request
from pathlib import Path

PIPER_URL_ONNX = (
    "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx"
)
PIPER_URL_JSON = (
    "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx.json"
)

def download(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    print(f"Downloading {url} -> {dest}")
    urllib.request.urlretrieve(url, dest)


def main() -> int:
    repo_root = Path(__file__).resolve().parents[1]
    backend_dir = repo_root / "backend"
    tts_dir = backend_dir / "models" / "tts"

    download(PIPER_URL_ONNX, tts_dir / "en_US-lessac-medium.onnx")
    download(PIPER_URL_JSON, tts_dir / "en_US-lessac-medium.onnx.json")

    print("Done.")
    print("Reminder: install Ollama and run: ollama pull phi3:mini")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
