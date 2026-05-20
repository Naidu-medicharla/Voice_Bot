# Bablu Architecture

## High-level

- Frontend: React + Vite, Web Audio capture + Canvas visualizers, Framer Motion for orb animations.
- Backend: FastAPI + WebSocket endpoint per session.
- Wake/sleep detection runs as an independent background task per session and can transition the assistant state.

## States

`sleeping` → `listening` → `thinking` → `responding` (or `error`/`offline`).

## WebSocket flow

1. Client connects to `/ws/{session_id}`.
2. Server immediately sends `state_update` (`sleeping`).
3. Client streams `audio_chunk` messages (2s chunks).
4. Wake detector consumes chunks always; main pipeline consumes chunks only in `listening`.
5. LLM tokens stream back as `llm_token`; final TTS WAV arrives as `tts_audio`.
