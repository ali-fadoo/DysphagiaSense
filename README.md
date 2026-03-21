# SwallowGuard

**Acoustic dysphagia risk screening — record a swallow, get an instant AI-powered assessment.**

SwallowGuard captures a short swallow audio clip, extracts acoustic features using signal processing, applies a rule-based risk classifier, and generates a plain-language explanation powered by Google Gemini. It is explicitly a **screening tool, not a diagnostic device**.

Built in ~12 hours for **MacHack**.

---

## Table of Contents

- [Demo Flow](#demo-flow)
- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
  - [Audio Pipeline](#audio-pipeline)
  - [Feature Extraction](#feature-extraction)
  - [Risk Classifier](#risk-classifier)
  - [Gemini Explanation](#gemini-explanation)
- [Frontend Features](#frontend-features)
- [API Reference](#api-reference)
- [Setup & Running Locally](#setup--running-locally)
  - [Prerequisites](#prerequisites)
  - [Backend](#backend)
  - [Frontend](#frontend)
  - [iPhone / Network Access](#iphone--network-access)
- [Configuration](#configuration)
- [Design Decisions](#design-decisions)
- [Disclaimer](#disclaimer)

---

## Demo Flow

1. **Create a profile** — enter your name, pick up where you left off across sessions.
2. **Record or upload** — tap _Start Recording_ for live mic capture, or upload an existing `.mp3`, `.wav`, `.m4a`, `.webm`, or `.ogg` file.
3. **Analyze** — audio is sent to the backend, processed through the full acoustic pipeline, and scored.
4. **View results** — animated risk gauge (Low / Medium / High), radar chart of acoustic metrics, AI-generated summary and guidance, and detailed flag breakdown.
5. **Track history** — every screening is saved per-user in localStorage with an area chart showing risk score trends over time.

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────┐
│                    Browser / iPhone                   │
│                                                        │
│  React + Vite (HTTPS, port 5173)                      │
│  ┌────────────┐  ┌───────────────┐  ┌──────────────┐ │
│  │ UserSelect │  │  RecordScreen │  │ ResultScreen │ │
│  │  Screen    │  │  + Waveform   │  │ + Radar/Gauge│ │
│  └────────────┘  └──────┬────────┘  └──────────────┘ │
│                          │ FormData (audio blob)       │
└──────────────────────────┼─────────────────────────────┘
                           │ POST /api/analyze
                           ▼
┌──────────────────────────────────────────────────────┐
│                  FastAPI (port 8000)                  │
│                                                        │
│  ┌─────────────────┐                                  │
│  │  audio_processor│  pydub format retry loop         │
│  │                 │  → librosa feature extraction    │
│  └────────┬────────┘                                  │
│           │ SwallowFeatures                            │
│  ┌────────▼────────┐                                  │
│  │ risk_classifier │  8 acoustic rules, point scoring │
│  └────────┬────────┘                                  │
│           │ (risk_level, score, flags)                 │
│  ┌────────▼────────┐                                  │
│  │  explanation    │  Gemini 2.5 Flash + fallback     │
│  └────────┬────────┘                                  │
│           │ AnalysisResponse (JSON)                    │
└──────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend framework | React 18 + TypeScript (Vite) |
| Charts | recharts (RadarChart, AreaChart) |
| Audio capture | MediaRecorder API (Web Audio API for waveform) |
| Frontend HTTPS | `@vitejs/plugin-basic-ssl` |
| Backend framework | FastAPI + uvicorn |
| Audio decoding | pydub + ffmpeg |
| Audio analysis | librosa + NumPy |
| AI explanations | Google Gemini 2.5 Flash (`google-genai`) |
| Local persistence | localStorage (user profiles + per-user history) |

---

## Project Structure

```
DysphagiaSense/
├── backend/
│   ├── .env                        # Your GEMINI_API_KEY (not committed)
│   ├── .env.example                # Template
│   ├── requirements.txt
│   ├── config.py                   # Settings, constants, disclaimer text
│   ├── main.py                     # FastAPI app + CORS middleware
│   ├── routers/
│   │   └── analyze.py              # GET /api/health, POST /api/analyze
│   ├── schemas/
│   │   └── response.py             # Pydantic models (AnalysisResponse, FeatureData, FlagData)
│   └── services/
│       ├── audio_processor.py      # Format conversion + librosa feature extraction
│       ├── risk_classifier.py      # 8-rule point-based scorer
│       └── explanation.py          # Gemini integration + template fallback
└── frontend/
    ├── vite.config.ts              # HTTPS plugin, host: true, /api proxy
    ├── index.html                  # Mobile-optimized meta tags
    └── src/
        ├── App.tsx                 # Screen state machine, user/waveform orchestration
        ├── App.css                 # Dark glassmorphism design system (~1200 lines)
        ├── types/index.ts          # All shared TypeScript types
        ├── services/
        │   └── api.ts              # analyzeSwallow(), healthCheck()
        ├── hooks/
        │   ├── useAudioRecorder.ts # MediaRecorder + Safari MIME negotiation
        │   ├── useWaveform.ts      # Web Audio API AnalyserNode → canvas
        │   ├── useHistory.ts       # Per-user localStorage history
        │   └── useUsers.ts         # User CRUD + active user in localStorage
        └── components/
            ├── UserSelectScreen.tsx   # Profile picker / creation
            ├── UserMenu.tsx           # Header dropdown (switch / delete / logout)
            ├── Header.tsx             # App header with logo + user menu
            ├── WelcomeScreen.tsx      # Hero section + feature cards + history panel
            ├── RecordScreen.tsx       # Waveform canvas, timer, file upload
            ├── ResultScreen.tsx       # Risk gauge, radar chart, flags, metrics
            ├── RiskGauge.tsx          # SVG gauge with animated needle
            ├── FeatureRadarChart.tsx  # recharts RadarChart (6 acoustic axes)
            ├── HistoryPanel.tsx       # Area chart + scrollable entry list
            ├── WaveformVisualizer.tsx # Canvas waveform wrapper
            └── Disclaimer.tsx        # Medical disclaimer (compact + full variants)
```

---

## How It Works

### Audio Pipeline

The backend receives the audio blob as a multipart upload. Because browsers (especially Safari/iOS) sometimes send MP4/AAC containers with misleading MIME types, the temp file is saved **without an extension** so ffmpeg uses magic-byte detection. A format retry loop then tries: auto → mp4 → webm → ogg → mp3 → wav → aac until one succeeds.

```python
_FORMAT_FALLBACKS = [None, "mp4", "webm", "ogg", "mp3", "wav", "aac"]

for fmt in _FORMAT_FALLBACKS:
    try:
        audio_segment = AudioSegment.from_file(file_path, format=fmt)
        break
    except Exception:
        continue
```

The decoded segment is exported to an in-memory WAV buffer and passed to librosa. Audio is:
- Validated: must be ≥ 1 second, not silent.
- Clamped: trimmed to 15 seconds if longer.
- Normalized: peak amplitude scaled to `[-1, 1]`.

### Feature Extraction

librosa extracts 12+ acoustic features relevant to swallowing dysfunction:

| Feature | Why it matters |
|---|---|
| `duration_sec` | Prolonged swallows suggest difficulty |
| `rms_energy_mean` / `rms_energy_std` | Energy level and consistency |
| `spectral_centroid_mean` | Unusual spectral profiles can indicate aspiration |
| `spectral_bandwidth_mean` | Spread of energy across frequencies |
| `zero_crossing_rate_mean` | High ZCR = turbulent / cough-like sounds |
| `mfcc_means` (13 coefficients) | Timbral fingerprint of the swallow |
| `num_energy_peaks` | Onset detection — multiple peaks suggest coughing or repeated attempts |
| `peak_to_peak_time` | Time between first and last sound event |
| `has_post_swallow_activity` | Energy in last 30% of clip (residue, wet voice, cough) |
| `signal_to_noise_ratio` | Low SNR reduces feature reliability |

### Risk Classifier

A transparent, tunable, point-based rule engine — no ML model, no training data required.

**8 rules:**

| Rule | Condition | Points |
|---|---|---|
| Long duration | > 8 s | 3 |
| Moderate duration | > 5 s | 1 |
| Many energy peaks | ≥ 5 | 4 |
| Some energy peaks | ≥ 3 | 2 |
| Post-swallow activity | yes | 3 |
| High zero-crossing rate | ZCR > 0.15 | 3 |
| Moderate ZCR | ZCR > 0.10 | 1 |
| Energy irregularity (CV) | > 1.5 | 3 |
| Moderate irregularity | CV > 1.0 | 1 |
| Weak signal | RMS mean < 0.02 | 2 |
| High spectral centroid | > 3000 Hz | 2 |
| Low SNR | < 5 dB | 1 |

**Thresholds:**

| Score | Risk Level |
|---|---|
| 0 – 4 | Low |
| 5 – 10 | Medium |
| ≥ 11 | High |

### Gemini Explanation

Triggered flags and audio metrics are sent to **Gemini 2.5 Flash** with a structured prompt requesting a `SUMMARY:` / `GUIDANCE:` response in plain language (6th-grade reading level, warm tone, never claims diagnosis).

If Gemini is unavailable or the API key is missing, a full **template fallback** system generates explanations from the triggered flag descriptions — the app never fails silently.

---

## Frontend Features

- **Live waveform** — Web Audio API `AnalyserNode` drives a canvas waveform visualizer during recording, with mirrored frequency bars and HSL color cycling.
- **Real-time timer** — shows elapsed recording time.
- **File upload** — drag-friendly file input supporting `.mp3`, `.wav`, `.m4a`, `.webm`, `.ogg`.
- **Animated risk gauge** — SVG arc gauge with spring-physics needle transition to Low / Medium / High.
- **Acoustic radar chart** — recharts `RadarChart` normalizing 6 key features against typical baselines.
- **History panel** — recharts `AreaChart` plotting risk scores over time, scrollable list of past screenings.
- **User profiles** — per-user history, avatar colors, create / switch / delete — all stored in `localStorage`.
- **Glassmorphism dark UI** — CSS custom properties, `backdrop-filter` cards, gradient accents, responsive layout.
- **Safari / iOS compatibility** — MIME type negotiation (`audio/mp4` → `audio/webm` → `audio/ogg` → `audio/wav`), HTTPS via self-signed cert for mic access over network URLs.

---

## API Reference

### `GET /api/health`

```json
{ "status": "healthy", "version": "0.1.0" }
```

### `POST /api/analyze`

**Request:** `multipart/form-data` with field `audio` containing the audio file.

**Response:**

```json
{
  "risk_level": "Medium",
  "risk_score": 6,
  "confidence_note": "Based on acoustic screening analysis",
  "reason_summary": "Your swallowing sound screening detected some features worth noting...",
  "guidance": "Consider paying closer attention to how you feel when eating...",
  "disclaimer": "This is a screening tool only, not a medical diagnosis...",
  "features": {
    "duration_sec": 3.2,
    "rms_energy_mean": 0.18,
    "rms_energy_std": 0.09,
    "spectral_centroid_mean": 1842.5,
    "spectral_bandwidth_mean": 1205.3,
    "zero_crossing_rate_mean": 0.11,
    "num_energy_peaks": 3,
    "peak_to_peak_time": 1.8,
    "has_post_swallow_activity": true,
    "signal_to_noise_ratio": 12.4
  },
  "flags": [
    {
      "name": "some_peaks",
      "points": 2,
      "description": "Several distinct sound events detected"
    },
    {
      "name": "post_swallow",
      "points": 3,
      "description": "Significant sound activity detected after the main swallow"
    }
  ]
}
```

**Error responses:**
- `413` — file exceeds 10 MB limit
- `500` — audio decoding or analysis failure (detail in response body)

---

## Setup & Running Locally

### Prerequisites

```bash
# macOS
brew install ffmpeg        # Required for pydub audio decoding
brew install python@3.11   # Python 3.11+
node --version             # Node.js 18+
```

### Backend

```bash
cd backend

# Create virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure Gemini API key
cp .env.example .env
# Edit .env and set: GEMINI_API_KEY=your-key-here

# Start the server
python main.py
# → http://localhost:8000
# → http://localhost:8000/docs  (Swagger UI)
```

Verify it's running:

```bash
curl localhost:8000/api/health
# {"status":"healthy","version":"0.1.0"}
```

### Frontend

```bash
cd frontend

npm install

npm run dev
# → https://localhost:5173
```

> The frontend runs on **HTTPS** (self-signed cert via `@vitejs/plugin-basic-ssl`). Your browser will show a security warning — click "Advanced" → "Proceed" to accept the self-signed certificate. This is required for microphone access.

The Vite dev server proxies all `/api/*` requests to `http://localhost:8000`, so no CORS configuration is needed during development.

### iPhone / Network Access

Because the frontend uses HTTPS, microphone access works over your local network:

1. Find your Mac's local IP:
   ```bash
   ipconfig getifaddr en0
   # e.g. 192.168.1.42
   ```

2. Open `https://192.168.1.42:5173` on your iPhone.

3. Safari will show a certificate warning — tap **Advanced** → **visit this website** to proceed.

4. Microphone permission will be requested on first recording.

> The backend runs on plain HTTP (`http://localhost:8000`) but is only accessed via the Vite proxy on the same machine — it never receives direct cross-origin requests from the phone.

---

## Configuration

All backend configuration lives in `backend/config.py`:

| Setting | Default | Description |
|---|---|---|
| `HOST` | `0.0.0.0` | Server bind address |
| `PORT` | `8000` | Server port |
| `ALLOWED_ORIGINS` | `["*"]` | CORS origins (open for local dev) |
| `SAMPLE_RATE` | `22050` | librosa resampling target (Hz) |
| `MAX_AUDIO_DURATION_SEC` | `15` | Audio clipped to this length |
| `MIN_AUDIO_DURATION_SEC` | `1` | Shorter clips rejected |
| `MAX_FILE_SIZE_MB` | `10` | Upload size limit |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model ID |

Environment variables (`.env`):

```bash
GEMINI_API_KEY=your-gemini-api-key-here
```

---

## Design Decisions

**Rule-based classifier over ML** — For a 12-hour hackathon with no labeled training data, rule-based scoring is transparent, tunable, and demo-reliable. Each rule maps to a clinically motivated acoustic observation.

**pydub + ffmpeg for format conversion** — librosa cannot decode AAC/MP4 directly. pydub wraps ffmpeg and handles the full codec zoo. The format retry loop with no-extension temp files was the key fix for Safari recording compatibility.

**Gemini for explanations only, not classification** — The risk score is deterministic and auditable. Gemini adds warmth and readability to the output without being in the critical path — a full template fallback ensures the app works without an API key.

**Vite proxy for CORS** — All API calls go through the Vite dev server's `/api` proxy to `localhost:8000`. Zero CORS configuration required, and the backend never needs to be exposed to the network.

**localStorage for user data** — Simple, zero-dependency persistence for demo purposes. Users and per-user history are stored under keys `swallowguard_users`, `swallowguard_active_user`, and `swallowguard_history_{userId}`.

**HTTPS for mic access** — `getUserMedia()` requires a secure context for any non-localhost origin. `@vitejs/plugin-basic-ssl` injects a self-signed cert so the dev server can serve HTTPS to phones on the local network.

---

## Disclaimer

SwallowGuard is a **screening tool only**. It does not replace professional medical evaluation. The acoustic analysis is based on general signal processing heuristics and has not been clinically validated. If you have concerns about swallowing difficulties, please consult a healthcare professional or speech-language pathologist.
