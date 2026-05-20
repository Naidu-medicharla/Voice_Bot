# Bablu (BABLU) — Local AI Voice Assistant

Ambient, OS-style voice assistant with a cinematic UI.

## Wake / Sleep

- Wake phrase: **"Bablu legu"**
- Sleep phrase: **"paduko inka"**

On startup Bablu is **sleeping**. While sleeping it ignores all speech **except** wake/sleep detection.

## Requirements

- Node.js 18+ (tested with Node 24)
- Python 3.11+
- Ollama installed and running locally
- Piper (CLI) available in PATH (or set `PIPER_EXE`)

## Quick start (Windows PowerShell)

### 1) Ollama

```powershell
ollama pull phi3:mini
ollama pull tinyllama
ollama serve
```

### 2) Backend

```powershell
cd Bablu\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python run.py
```

Piper setup notes:

- Download the `piper` executable for Windows and put it on PATH, or set `PIPER_EXE` in `Bablu/backend/.env`.
- Place your `.onnx` voice model at the path in `PIPER_MODEL_PATH` (default `Bablu/backend/models/tts/en_US-lessac-medium.onnx`).

### 3) Frontend

```powershell
cd Bablu\frontend
npm install
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- WS: `ws://localhost:8000/ws/{session_id}`

## Notes

- STT uses `faster-whisper` (tiny by default)
- TTS uses Piper via CLI with `en_US-lessac-medium` by default
