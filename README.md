---
title: ACRA Backend
emoji: 🎨
colorFrom: blue
colorTo: purple
sdk: docker
pinned: false
---

# ACRA - Adaptive Color Re-Encoding System

Color accessibility tool that re-encodes images so color-blind (CVD) users can distinguish colors that would otherwise look identical to them.

---

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Python](https://www.python.org/) 3.12+
- A [Supabase](https://supabase.com/) project (optional - app works in mock mode without it)

---

## Quick start (Windows)

```powershell
cd ACRA
.\start-dev.ps1
```

The script creates the Python venv, installs backend + frontend dependencies if missing, creates `code\.env` from the example, and launches both servers:

- Frontend → `http://localhost:5173`
- Backend → `http://localhost:8000`

---

## Manual setup

### 1. Install frontend dependencies

```powershell
npm install
```

### 2. Configure frontend environment variables

Create `.env.local` in the project root:

```env
VITE_API_URL=http://localhost:8000
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

> The template for this file is the root `.env.example` (`cp .env.example .env.local`).

> **No Supabase?** Leave `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` out entirely. The app runs in **mock mode** - auth and job history are stored in your browser with no backend required for auth.

### 3. Set up the Python backend

```powershell
cd code
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Copy `code\.env.example` to `code\.env` and adjust if needed:

```env
SKIP_AUTH=false
SUPABASE_JWT_SECRET=
BASE_URL=http://localhost:8000
DATA_DIR=
PURGE_INTERVAL_SECONDS=60
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
ACRA_LEGACY_REENCODING=false
```

> For local development without Supabase, set `SKIP_AUTH=true` in `code\.env`. Authentication is off only when this is set explicitly; a missing value keeps it on.
>
> `SKIP_AUTH=false` is the production setting and needs `SUPABASE_JWT_SECRET`. Add your deployed frontend URL to `CORS_ORIGINS`.
>
> Job image access is fixed at 24 hours (`JOB_EXPIRY_HOURS` in `main.py`, not an env var). `PURGE_INTERVAL_SECONDS` is capped at 60 while the server is running.

### 4. Place the ONNX model

Put a trained YOLO model in `code/`. Unless `SEG_MODEL_PATH` is set, the backend uses the first of these files that exists:

```
code/acra-v124-best.onnx
code/acra_v124_1280.onnx
code/acra-v79-stage1-best.onnx
code/acra_medium_v7_best.onnx
```

The Docker image downloads `acra_v124_1280.onnx` (see `Dockerfile`). Model files are not committed to the repo.

> Without the model the backend still starts, but YOLO segmentation is disabled and the pipeline falls back to FCM-only mode.

### 5. Run the system

Open **two terminals**:

**Terminal 1 - Frontend (Vite dev server)**
```powershell
npm run dev
```
Opens at `http://localhost:5173`

**Terminal 2 - Backend (FastAPI)**
```powershell
cd code
.\.venv\Scripts\python.exe server.py
```
*(Press `Ctrl + C` anytime to stop)*

### 6. First login

- **Mock mode** (no Supabase): go to `/register`, create any account, then log in.
- **Supabase mode**: go to `/register`, create an account. If login fails, disable **Confirm email** in your Supabase dashboard under Authentication → Configuration → Sign In / Providers → Email.

---

## Project structure

```
ACRA/
├── src/                        # React frontend (Vite + Tailwind)
│   ├── pages/                  # Route pages (Login, Register, Dashboard, Bulk, Results,
│   │                           #   History, Demo/Test Lab, Account, About, Legal)
│   ├── components/             # Shared UI (layout, upload, results, dashboard, account, ui)
│   ├── device/                 # In-browser (offline) processing engine
│   ├── hooks/                  # useAuth, useTheme, useJob, useImageAnalysis, ...
│   └── lib/                    # supabase.js, api.js (Axios client), metricsExport.js, ...
├── code/                       # Python backend (FastAPI)
│   ├── main.py                 # FastAPI app - all endpoints
│   ├── pipeline/               # CVD re-encoding pipeline
│   │   ├── cvd_simulation.py   # CVD simulation (Machado 2009 by default; Brettel 1997, Viénot 1999)
│   │   ├── clahe.py            # CLAHE contrast preprocessing
│   │   ├── auto_clusters.py    # Auto cluster-count estimation
│   │   ├── fcm.py              # Fuzzy C-Means clustering (CIELAB)
│   │   ├── segmentation.py     # YOLO ROI detection + per-ROI FCM
│   │   ├── conflict.py         # CIEDE2000 conflict detection
│   │   ├── reencoding.py       # Guarded LCH re-encoding
│   │   ├── reencoding_mild.py  # Milder re-encoder (default; ACRA_LEGACY_REENCODING=true uses the old one)
│   │   └── metrics.py          # Validation metrics
│   ├── requirements.txt
│   ├── requirements-dev.txt    # Extra packages for the backend tests
│   ├── tests/                  # Backend pytest suite
│   ├── .env.example            # Backend env template
│   ├── acra_medium_v7_best.onnx  # YOLO model (not in repo)
│   ├── jobs.db                 # SQLite (auto-created, not committed)
│   └── static/                 # Job + test-run images (auto-created, not committed)
├── docs/                       # Thesis notes, reviews, deployment and manual docs
├── Dockerfile                  # Backend image (downloads the pinned ONNX model)
├── start-dev.ps1               # One-command local startup (Windows)
├── .env.example                # Frontend env template
└── .env.local                  # Frontend env vars (not committed)
```

---

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | Service info (links to `/health`) |
| `GET` | `/health` | Server + model status |
| `GET` | `/device-engine` | Offline engine package for in-browser processing |
| `POST` | `/process` | Run CVD pipeline on an image |
| `GET` | `/metrics/export` | Export metrics for all your stored images (`?format=csv` or `json`) |
| `GET` | `/jobs` | List your processed jobs |
| `GET` | `/jobs/{id}` | Get one job with metrics |
| `GET` | `/jobs/{id}/metrics` | Export one job's metrics (`?format=csv` or `json`) |
| `GET` | `/images/{collection}/{record_id}/{filename}` | Fetch a stored image you own (`original.jpg`, `corrected.jpg`, `thumb.jpg`) |
| `DELETE` | `/jobs/{id}` | Delete a job |
| `DELETE` | `/account` | Delete your account, stored images and rows |
| `POST` | `/test-runs` | Retain diagnostic metrics; image access expires after 24 hours |
| `GET` | `/test-runs` | List all test runs |
| `GET` | `/test-runs/analytics` | Aggregate metrics across all runs |
| `DELETE` | `/test-runs/{id}` | Delete one test run |
| `DELETE` | `/test-runs` | Clear all test runs |

### `/process` form fields

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `image` | file | required | JPEG, PNG, WebP, GIF, BMP, TIFF, AVIF or HEIC/HEIF, max 10 MB |
| `cvd_type` | string | required | `deutan` or `protan` |
| `severity` | float | required | 0.0–1.0 |
| `conf_threshold` | float | required | YOLO detection confidence, clamped to 0.1–0.9 (the web app sends `0.45`) |
| `use_segmentation` | int | `1` | `1` = YOLO+FCM, `0` = FCM only |
| `seg_soft` | float | `3.5` | Mask edge softness (0–8; the web app sends `8.0`) |
| `n_clusters` | int | auto | Manual FCM cluster count (2–100) |
| `seg_clusters_per_roi` | int | `3` | FCM sub-clusters per YOLO region (2–8) |

---

## Pipeline overview

```
Upload → Normalize (sRGB→linear) → CVD Simulate (DaltonLens Machado 2009)
       → CIELAB convert → CLAHE contrast → Cluster (FCM or YOLO+FCM)
       → Conflict detect (CIEDE2000) → LCH re-encode (lightness push)
       → Reconstruct (fuzzy membership blend) → sRGB output
       → Validate (ΔE, conflict resolution rate, naturalness, WCAG)
```

Authors: Martinez, John Andrei M. · Gallo, Dave Andre A. · Balcarse · Torres

---

## Tests and checks

Backend (from `code/`):

```bash
pip install -r requirements.txt -r requirements-dev.txt
pytest
```

Frontend (from the project root):

```bash
npm test          # vitest
npm run lint      # eslint, fails on warnings
npm run build     # production build into dist/
```
