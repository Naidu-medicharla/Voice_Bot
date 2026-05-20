from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False

    # Ollama
    ollama_url: str = "http://localhost:11434"
    ollama_model: str = "phi3:mini"
    ollama_fallback_model: str = "tinyllama"

    # Sarvam (STT / TTS)
    sarvam_api_key: str = ""
    sarvam_base_url: str = "https://api.sarvam.ai/v1"
    sarvam_stt_model: str = ""
    sarvam_language: str | None = None
    sarvam_tts_model: str = ""
    sarvam_tts_voice: str = ""
    sarvam_tts_language: str | None = None

    # Groq (LLM)
    groq_api_key: str | None = None
    groq_model: str = "llama-3.1-8b-instant"
    groq_max_tokens: int = 512

    # STT
    whisper_model_size: str = "tiny"
    whisper_device: str = "cpu"
    whisper_compute_type: str = "int8"

    # TTS
    piper_voice: str = "en_US-lessac-medium"
    piper_model_path: str = "./models/tts/en_US-lessac-medium.onnx"
    piper_exe: str = "piper"

    # Wake word
    wake_phrase: str = "Bablu legu"
    sleep_phrase: str = "paduko inka"
    wake_fuzzy_threshold: int = 80

    # Database
    database_path: str = "./data/Bablu.db"

    # Session
    max_conversation_history: int = 10
    session_timeout_seconds: int = 1800

    # Audio
    audio_sample_rate: int = 16000
    audio_chunk_duration_ms: int = 2000


@lru_cache
def get_settings() -> Settings:
    return Settings()
