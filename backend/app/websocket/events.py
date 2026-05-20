from __future__ import annotations

from typing import Literal, TypedDict


class ClientAudioChunk(TypedDict):
    type: Literal["audio_chunk"]
    session_id: str
    data: str  # base64 PCM16LE
    sample_rate: int


class ClientStateChange(TypedDict):
    type: Literal["state_change"]
    state: Literal["listening", "sleeping"]


ClientMessage = ClientAudioChunk | ClientStateChange


class ServerStateUpdate(TypedDict):
    type: Literal["state_update"]
    state: Literal["sleeping", "listening", "thinking", "responding", "error", "offline"]


class ServerTranscript(TypedDict):
    type: Literal["transcript"]
    text: str


class ServerLLMToken(TypedDict):
    type: Literal["llm_token"]
    token: str
    is_final: bool


class ServerTTSAudio(TypedDict):
    type: Literal["tts_audio"]
    data: str
    is_final: bool


class ServerWakeDetected(TypedDict):
    type: Literal["wake_detected"]
    phrase: str


class ServerSleepDetected(TypedDict):
    type: Literal["sleep_detected"]
    phrase: str


class ServerLog(TypedDict):
    type: Literal["log"]
    level: Literal["info", "warning", "error"]
    message: str


ServerMessage = (
    ServerStateUpdate
    | ServerTranscript
    | ServerLLMToken
    | ServerTTSAudio
    | ServerWakeDetected
    | ServerSleepDetected
    | ServerLog
)
