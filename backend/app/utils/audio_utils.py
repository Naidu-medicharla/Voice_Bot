from __future__ import annotations

from typing import Tuple

import numpy as np
from app.core.logging import logger


def pcm16le_to_float32(audio_bytes: bytes) -> np.ndarray:
    audio_i16 = np.frombuffer(audio_bytes, dtype=np.int16)
    audio_f32 = audio_i16.astype(np.float32) / 32768.0
    logger.debug({"event": "pcm16_to_float32", "samples": audio_i16.size})
    return audio_f32


def ensure_mono_16k(sample_rate: int) -> Tuple[int, bool]:
    # Frontend is expected to send 16kHz mono PCM16LE.
    # We currently do not resample on the backend.
    return sample_rate, sample_rate == 16000
