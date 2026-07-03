"""
main.py — ACRA FastAPI Backend
Adaptive Color Re-Encoding System

Endpoints
---------
POST   /process               Upload image → run CVD pipeline → return job
GET    /jobs                  List all active jobs for authenticated user
GET    /jobs/{job_id}         Full job detail with metrics + boxes
DELETE /jobs/{job_id}         Delete job and its images
GET    /health                Server / model health check

POST   /test-runs             Run pipeline, store result permanently (no expiry)
GET    /test-runs             List all test runs for user
GET    /test-runs/analytics   Aggregate stats + per-metric distributions
DELETE /test-runs/{run_id}    Delete one test run
DELETE /test-runs             Clear all test runs for user

Run locally:
    cd code
    uvicorn main:app --reload --port 8000
"""

from __future__ import annotations

import io
import os
import sys
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
from PIL import Image
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")
load_dotenv(Path(__file__).parent.parent / ".env")

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware

BASE_DIR = Path(__file__).parent
sys.path.insert(0, str(BASE_DIR))

from pipeline.segmentation import resolve_seg_model, _load_model as _load_seg_model

SEG_MODEL_PATH: Optional[str] = resolve_seg_model()

# ── Config ─────────────────────────────────────────────────────────────────────
SKIP_AUTH            = os.getenv("SKIP_AUTH", "true").lower() == "true"
SUPABASE_URL         = os.getenv("SUPABASE_URL", "")
SUPABASE_JWT_SECRET  = os.getenv("SUPABASE_JWT_SECRET", "")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
STORAGE_BUCKET       = os.getenv("STORAGE_BUCKET", "acra-images")
JOB_EXPIRY_HOURS     = int(os.getenv("JOB_EXPIRY_HOURS", "24"))
PURGE_INTERVAL_S     = int(os.getenv("PURGE_INTERVAL_SECONDS", "3600"))
CORS_ORIGINS         = [
    o.strip()
    for o in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://localhost:3000",
    ).split(",")
    if o.strip()
]
MAX_IMAGE_BYTES = 10 * 1024 * 1024
ALLOWED_MIMES = {
    "image/jpeg", "image/png", "image/webp", "image/gif",
    "image/bmp", "image/tiff", "image/avif", "image/heic", "image/heif",
}

# ── Thread pool ────────────────────────────────────────────────────────────────
_executor = ThreadPoolExecutor(max_workers=2)

# ── YOLO model cache ───────────────────────────────────────────────────────────
_yolo_model   = None
_model_loaded = False
_startup_time = time.time()


def _load_yolo() -> None:
    _ensure_yolo_loaded()


def _ensure_yolo_loaded() -> bool:
    global _yolo_model, _model_loaded, SEG_MODEL_PATH
    if _model_loaded and _yolo_model is not None and SEG_MODEL_PATH:
        return True
    SEG_MODEL_PATH = resolve_seg_model()
    if not SEG_MODEL_PATH:
        print("[ACRA] No YOLO model found — place acra_medium_v7_best.onnx in code/ or set SEG_MODEL_PATH")
        _model_loaded = False
        return False
    try:
        _yolo_model = _load_seg_model(SEG_MODEL_PATH)
        _model_loaded = True
        print(f"[ACRA] Model loaded: {SEG_MODEL_PATH}")
        return True
    except Exception as exc:
        print(f"[ACRA] Warning: could not load model: {exc}")
        _model_loaded = False
        return False


# ── Supabase client ────────────────────────────────────────────────────────────
_sb_client = None


def _get_sb():
    global _sb_client
    if _sb_client is not None:
        return _sb_client
    if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured as environment variables"
        )
    from supabase import create_client
    _sb_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    return _sb_client


# ── Image helpers ──────────────────────────────────────────────────────────────
def _img_to_jpeg_bytes(img_np: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(img_np).save(buf, format="JPEG", quality=92)
    return buf.getvalue()


def _upload_image(img_np: np.ndarray, storage_path: str) -> str:
    data = _img_to_jpeg_bytes(img_np)
    sb = _get_sb()
    sb.storage.from_(STORAGE_BUCKET).upload(
        path=storage_path,
        file=data,
        file_options={"content-type": "image/jpeg", "upsert": "true"},
    )
    return sb.storage.from_(STORAGE_BUCKET).get_public_url(storage_path)


def _delete_images(prefix: str) -> None:
    try:
        _get_sb().storage.from_(STORAGE_BUCKET).remove(
            [f"{prefix}/original.jpg", f"{prefix}/corrected.jpg"]
        )
    except Exception:
        pass


# ── Lifespan ───────────────────────────────────────────────────────────────────
async def _purge_loop() -> None:
    import asyncio
    while True:
        try:
            _purge_expired()
        except Exception as exc:
            print(f"[ACRA] Purge error: {exc}")
        await asyncio.sleep(PURGE_INTERVAL_S)


@asynccontextmanager
async def lifespan(app: FastAPI):
    import asyncio
    loop = asyncio.get_event_loop()
    await loop.run_in_executor(_executor, _load_yolo)
    purge_task = asyncio.create_task(_purge_loop())
    yield
    purge_task.cancel()


# ── App ────────────────────────────────────────────────────────────────────────
app = FastAPI(title="ACRA", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Auth ───────────────────────────────────────────────────────────────────────
def _extract_user_id(request: Request) -> str:
    auth  = request.headers.get("Authorization", "")
    token = auth.removeprefix("Bearer ").strip()

    if SKIP_AUTH:
        if token.startswith("mock-token-"):
            return "local-dev-user"
        if token:
            # Derive a stable user id from the JWT sub claim without full verification
            try:
                import base64, json as _json
                payload_b64 = token.split(".")[1]
                payload_b64 += "=" * (-len(payload_b64) % 4)
                sub = _json.loads(base64.urlsafe_b64decode(payload_b64)).get("sub", "")
                if sub:
                    return sub
            except Exception:
                pass
        return "local-dev-user"

    if not token:
        raise HTTPException(status_code=401, detail="Missing authorization token")

    try:
        import jwt as pyjwt
        from jwt import PyJWKClient

        if SUPABASE_URL:
            try:
                jwks_client = PyJWKClient(f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json")
                signing_key = jwks_client.get_signing_key_from_jwt(token)
                payload = pyjwt.decode(
                    token, signing_key.key,
                    algorithms=["ES256", "RS256", "HS256"],
                    options={"verify_aud": False},
                )
                return payload.get("sub", "unknown")
            except Exception:
                pass

        if SUPABASE_JWT_SECRET:
            payload = pyjwt.decode(
                token, SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                options={"verify_aud": False},
            )
            return payload.get("sub", "unknown")

        raise HTTPException(status_code=401, detail="No JWT verification method configured")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


# ── Class mapping ──────────────────────────────────────────────────────────────
def _map_class(class_name: str) -> str:
    KNOWN = {"roi-color", "roi-object", "roi-text", "roi-symbol", "exclude-person"}
    canonical = class_name.lower().strip().replace("_", "-").replace(" ", "-")
    if canonical in KNOWN:
        return canonical
    name = class_name.lower()
    if any(k in name for k in ("person", "human", "face", "people")):
        return "exclude-person"
    if any(k in name for k in ("symbol", "icon", "logo", "mark", "check", "sign")):
        return "roi-symbol"
    if any(k in name for k in ("color", "colour", "swatch", "palette")):
        return "roi-color"
    if any(k in name for k in ("text", "word", "letter", "label")):
        return "roi-text"
    return "roi-object"


# ── YOLO inference for bounding boxes ─────────────────────────────────────────
def _run_yolo_boxes(img_np: np.ndarray, conf_threshold: float) -> List[Dict]:
    if not _ensure_yolo_loaded():
        return []
    try:
        from pipeline.segmentation import _preprocess, _postprocess, _get_class_names
        session = _load_seg_model(SEG_MODEL_PATH)
        h, w = img_np.shape[:2]
        blob, scale, pad_x, pad_y = _preprocess(img_np, 640)
        input_name = session.get_inputs()[0].name
        raw_output = session.run(None, {input_name: blob})[0]
        id_to_name = _get_class_names(session)
        det_boxes, det_confs, det_names = _postprocess(
            raw_output, conf_threshold, 0.45, scale, pad_x, pad_y, h, w, id_to_name
        )
        boxes: List[Dict] = []
        for xyxy, conf, class_name in zip(det_boxes, det_confs, det_names):
            x1, y1, x2, y2 = int(xyxy[0]), int(xyxy[1]), int(xyxy[2]), int(xyxy[3])
            boxes.append({
                "x1": x1, "y1": y1, "x2": x2, "y2": y2,
                "class": _map_class(class_name),
                "conf": round(float(conf), 4),
            })
        return boxes
    except Exception as exc:
        print(f"[ACRA] YOLO box inference error: {exc}")
        return []


# ── Pipeline runner (blocking — runs in thread pool) ──────────────────────────
def _run_pipeline_sync(
    img_np: np.ndarray,
    cvd_type: str,
    severity: float,
    conf_threshold: float,
    use_segmentation: bool = True,
    seg_soft: float = 3.5,
    n_clusters: Optional[int] = None,
    seg_clusters_per_roi: Optional[int] = None,
) -> tuple:
    import math
    from pipeline import run_full_pipeline

    seg_ready = use_segmentation and _ensure_yolo_loaded()

    orig_h, orig_w = img_np.shape[:2]
    max_proc = 1_500_000
    n_orig   = orig_h * orig_w
    if n_orig > max_proc:
        scale  = math.sqrt(max_proc / n_orig)
        proc_w = max(1, int(orig_w * scale))
        proc_h = max(1, int(orig_h * scale))
        seg_img = np.array(
            Image.fromarray(img_np).resize((proc_w, proc_h), Image.Resampling.BOX),
            dtype=np.uint8,
        )
        sx, sy = orig_w / proc_w, orig_h / proc_h
    else:
        seg_img = img_np
        sx = sy = 1.0

    corrected_uint8, raw_metrics = run_full_pipeline(
        img_np, severity, cvd_type,
        n_clusters=n_clusters,
        use_segmentation=seg_ready,
        seg_model=SEG_MODEL_PATH,
        seg_conf=conf_threshold,
        seg_soft=seg_soft,
        seg_clusters_per_roi=seg_clusters_per_roi,
        max_proc_pixels=max_proc,
    )

    timings = raw_metrics.get("_stage_timings")
    if timings:
        print(f"[ACRA] stage timings (s): {timings}")

    boxes: List[Dict] = []
    if seg_ready:
        for box in _run_yolo_boxes(seg_img, conf_threshold):
            boxes.append({
                **box,
                "x1": int(round(box["x1"] * sx)),
                "y1": int(round(box["y1"] * sy)),
                "x2": int(round(box["x2"] * sx)),
                "y2": int(round(box["y2"] * sy)),
            })

    metrics = {
        "delta_e_improvement":      float(raw_metrics.get("de_improvement", 0.0)),
        "de_before_mean":           float(raw_metrics.get("de_before_mean", 0.0)),
        "de_after_mean":            float(raw_metrics.get("de_after_mean", 0.0)),
        "conflict_resolution_rate": float(raw_metrics.get("conflict_resolution_rate", 0.0)),
        "naturalness_preservation": float(raw_metrics.get("naturalness_preservation", 0.0)),
        "boxes_detected":           len(boxes),
        "conflicts_found":          int(raw_metrics.get("n_conflicts_total", 0)),
        "auto_clusters":            int(raw_metrics.get("auto_clusters", 0)),
        "inference_ms":             float(raw_metrics.get("inference_ms", 0.0)),
        "segmentation_active":      seg_ready,
        "seg_class_names":          raw_metrics.get("seg_class_names"),
        "already_accessible":       bool(raw_metrics.get("already_accessible", False)),
        "pass_de_improvement":      bool(raw_metrics.get("pass_de_improvement", False)),
        "pass_resolution_rate":     bool(raw_metrics.get("pass_resolution_rate", False)),
        "pass_naturalness":         bool(raw_metrics.get("pass_naturalness", False)),
    }

    return corrected_uint8, metrics, boxes


# ── Upload validation ──────────────────────────────────────────────────────────
async def _validate_upload(
    image: UploadFile,
    cvd_type: str,
    severity: float,
    conf_threshold: float,
    seg_soft: float,
    use_segmentation: int,
    n_clusters: Optional[int],
    seg_clusters_per_roi: Optional[int],
    max_dim: Optional[int] = None,
) -> tuple:
    if image.content_type not in ALLOWED_MIMES:
        raise HTTPException(400, detail="Unsupported image format. Accepted: JPEG, PNG, WebP, GIF, BMP, TIFF, AVIF, HEIC.")

    raw_bytes = await image.read()
    if len(raw_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(400, detail="File size must be under 10 MB.")

    if cvd_type not in ("protan", "deutan"):
        raise HTTPException(400, detail="cvd_type must be 'protan' or 'deutan'.")

    params = {
        "severity":              max(0.0, min(1.0, float(severity))),
        "conf_threshold":        max(0.1, min(0.9, float(conf_threshold))),
        "seg_soft":              max(0.0, min(8.0, float(seg_soft))),
        "use_seg_bool":          bool(use_segmentation),
        "n_clusters":            max(2, min(100, int(n_clusters))) if n_clusters is not None else None,
        "seg_clusters_per_roi":  max(2, min(8, int(seg_clusters_per_roi))) if seg_clusters_per_roi is not None else None,
    }

    try:
        pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        if max_dim is not None and max(pil_img.size) > max_dim:
            pil_img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
        img_np = np.array(pil_img, dtype=np.uint8)
    except Exception:
        raise HTTPException(400, detail="Could not decode image file.")

    return img_np, params


# ── Response serializers ───────────────────────────────────────────────────────
def _job_to_response(row: dict) -> Dict[str, Any]:
    return {
        "job_id":               row["job_id"],
        "cvd_type":             row["cvd_type"],
        "severity":             row["severity"],
        "conf_threshold":       row["conf_threshold"],
        "use_segmentation":     bool(row.get("use_segmentation", True)),
        "seg_soft":             row.get("seg_soft", 3.5),
        "n_clusters":           row.get("n_clusters"),
        "seg_clusters_per_roi": row.get("seg_clusters_per_roi", 3),
        "created_at":           row["created_at"],
        "expires_at":           row["expires_at"],
        "original_url":         row["original_url"],
        "corrected_url":        row["corrected_url"],
        "metrics":              row["metrics"],
        "boxes":                row["boxes"],
    }


def _run_to_response(row: dict) -> Dict[str, Any]:
    return {
        "run_id":               row["run_id"],
        "filename":             row["filename"],
        "cvd_type":             row["cvd_type"],
        "severity":             row["severity"],
        "conf_threshold":       row["conf_threshold"],
        "use_segmentation":     bool(row.get("use_segmentation", True)),
        "seg_soft":             row.get("seg_soft", 3.5),
        "n_clusters":           row.get("n_clusters"),
        "seg_clusters_per_roi": row.get("seg_clusters_per_roi", 3),
        "created_at":           row["created_at"],
        "original_url":         row["original_url"],
        "corrected_url":        row["corrected_url"],
        "metrics":              row["metrics"],
        "boxes":                row["boxes"],
    }


# ── Routes ─────────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {
        "status":             "ok",
        "model_loaded":       _model_loaded,
        "model_path":         SEG_MODEL_PATH,
        "segmentation_ready": bool(SEG_MODEL_PATH and Path(SEG_MODEL_PATH).is_file()),
        "uptime_seconds":     round(time.time() - _startup_time, 1),
    }


@app.post("/process")
async def process_image(
    request:              Request,
    image:                UploadFile    = File(...),
    cvd_type:             str           = Form(...),
    severity:             float         = Form(...),
    conf_threshold:       float         = Form(...),
    use_segmentation:     int           = Form(1),
    seg_soft:             float         = Form(3.5),
    n_clusters:           Optional[int] = Form(None),
    seg_clusters_per_roi: Optional[int] = Form(None),
):
    user_id = _extract_user_id(request)

    img_np, params = await _validate_upload(
        image, cvd_type, severity, conf_threshold, seg_soft,
        use_segmentation, n_clusters, seg_clusters_per_roi, max_dim=1920,
    )
    severity             = params["severity"]
    conf_threshold       = params["conf_threshold"]
    seg_soft             = params["seg_soft"]
    use_seg_bool         = params["use_seg_bool"]
    n_clusters           = params["n_clusters"]
    seg_clusters_per_roi = params["seg_clusters_per_roi"]

    import asyncio
    from functools import partial
    t0   = time.time()
    loop = asyncio.get_event_loop()

    try:
        corrected_uint8, metrics, boxes = await loop.run_in_executor(
            _executor,
            partial(
                _run_pipeline_sync,
                img_np, cvd_type, severity, conf_threshold,
                use_seg_bool, seg_soft, n_clusters, seg_clusters_per_roi,
            ),
        )
    except Exception as exc:
        raise HTTPException(500, detail=f"Pipeline error: {exc}")

    metrics["inference_ms"] = round((time.time() - t0) * 1000, 1)

    job_id     = str(uuid.uuid4())
    now        = datetime.now(timezone.utc)
    expires_at = now + timedelta(hours=JOB_EXPIRY_HOURS)

    orig_url      = await loop.run_in_executor(_executor, _upload_image, img_np,          f"jobs/{job_id}/original.jpg")
    corrected_url = await loop.run_in_executor(_executor, _upload_image, corrected_uint8, f"jobs/{job_id}/corrected.jpg")

    row = {
        "job_id":               job_id,
        "user_id":              user_id,
        "cvd_type":             cvd_type,
        "severity":             severity,
        "conf_threshold":       conf_threshold,
        "use_segmentation":     use_seg_bool,
        "seg_soft":             seg_soft,
        "n_clusters":           n_clusters,
        "seg_clusters_per_roi": seg_clusters_per_roi if seg_clusters_per_roi is not None else 3,
        "created_at":           now.isoformat(),
        "expires_at":           expires_at.isoformat(),
        "original_url":         orig_url,
        "corrected_url":        corrected_url,
        "metrics":              metrics,
        "boxes":                boxes,
    }
    _get_sb().table("jobs").insert(row).execute()

    return _job_to_response(row)


@app.get("/jobs")
def list_jobs(request: Request):
    user_id = _extract_user_id(request)
    _purge_expired()
    result = (
        _get_sb().table("jobs")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return [_job_to_response(r) for r in result.data]


@app.get("/jobs/{job_id}")
def get_job(job_id: str, request: Request):
    user_id = _extract_user_id(request)
    result  = (
        _get_sb().table("jobs")
        .select("*")
        .eq("job_id", job_id)
        .eq("user_id", user_id)
        .execute()
    )
    if not result.data:
        raise HTTPException(404, detail="Job not found or has expired.")
    return _job_to_response(result.data[0])


@app.delete("/jobs/{job_id}")
def delete_job(job_id: str, request: Request):
    user_id = _extract_user_id(request)
    result  = (
        _get_sb().table("jobs")
        .select("job_id")
        .eq("job_id", job_id)
        .eq("user_id", user_id)
        .execute()
    )
    if not result.data:
        raise HTTPException(404, detail="Job not found.")
    _get_sb().table("jobs").delete().eq("job_id", job_id).execute()
    _delete_images(f"jobs/{job_id}")
    return {"deleted": job_id}


# ── Test-runs ──────────────────────────────────────────────────────────────────

@app.post("/test-runs")
async def create_test_run(
    request:              Request,
    image:                UploadFile    = File(...),
    cvd_type:             str           = Form(...),
    severity:             float         = Form(...),
    conf_threshold:       float         = Form(...),
    use_segmentation:     int           = Form(1),
    seg_soft:             float         = Form(3.5),
    n_clusters:           Optional[int] = Form(None),
    seg_clusters_per_roi: Optional[int] = Form(None),
):
    user_id  = _extract_user_id(request)
    filename = image.filename or "image.jpg"

    img_np, params = await _validate_upload(
        image, cvd_type, severity, conf_threshold, seg_soft,
        use_segmentation, n_clusters, seg_clusters_per_roi,
    )
    severity             = params["severity"]
    conf_threshold       = params["conf_threshold"]
    seg_soft             = params["seg_soft"]
    use_seg_bool         = params["use_seg_bool"]
    n_clusters           = params["n_clusters"]
    seg_clusters_per_roi = params["seg_clusters_per_roi"]

    import asyncio
    from functools import partial
    t0   = time.time()
    loop = asyncio.get_event_loop()

    try:
        corrected_uint8, metrics, boxes = await loop.run_in_executor(
            _executor,
            partial(
                _run_pipeline_sync,
                img_np, cvd_type, severity, conf_threshold,
                use_seg_bool, seg_soft, n_clusters, seg_clusters_per_roi,
            ),
        )
    except Exception as exc:
        raise HTTPException(500, detail=f"Pipeline error: {exc}")

    metrics["inference_ms"] = round((time.time() - t0) * 1000, 1)

    run_id = str(uuid.uuid4())
    now    = datetime.now(timezone.utc)

    orig_url      = await loop.run_in_executor(_executor, _upload_image, img_np,          f"test-runs/{run_id}/original.jpg")
    corrected_url = await loop.run_in_executor(_executor, _upload_image, corrected_uint8, f"test-runs/{run_id}/corrected.jpg")

    row = {
        "run_id":               run_id,
        "user_id":              user_id,
        "filename":             filename,
        "cvd_type":             cvd_type,
        "severity":             severity,
        "conf_threshold":       conf_threshold,
        "use_segmentation":     use_seg_bool,
        "seg_soft":             seg_soft,
        "n_clusters":           n_clusters,
        "seg_clusters_per_roi": seg_clusters_per_roi if seg_clusters_per_roi is not None else 3,
        "created_at":           now.isoformat(),
        "original_url":         orig_url,
        "corrected_url":        corrected_url,
        "metrics":              metrics,
        "boxes":                boxes,
        "de_improvement":       float(metrics.get("delta_e_improvement", 0.0)),
        "conflict_resolution":  float(metrics.get("conflict_resolution_rate", 0.0)),
        "naturalness":          float(metrics.get("naturalness_preservation", 0.0)),
        "conflicts_found":      int(metrics.get("conflicts_found", 0)),
        "boxes_detected":       int(metrics.get("boxes_detected", 0)),
        "inference_ms":         float(metrics.get("inference_ms", 0)),
        "pass_de":              bool(metrics.get("pass_de_improvement", False)),
        "pass_resolution":      bool(metrics.get("pass_resolution_rate", False)),
        "pass_naturalness":     bool(metrics.get("pass_naturalness", False)),
    }
    _get_sb().table("test_runs").insert(row).execute()

    return _run_to_response(row)


@app.get("/test-runs/analytics")
def test_analytics(request: Request):
    user_id = _extract_user_id(request)
    result  = (
        _get_sb().table("test_runs")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    rows = result.data

    if not rows:
        return {"total": 0, "runs": []}

    total = len(rows)

    def col(name):
        return [r[name] for r in rows if r.get(name) is not None]

    def avg(vals): return sum(vals) / len(vals) if vals else 0.0
    def mn(vals):  return min(vals) if vals else 0.0
    def mx(vals):  return max(vals) if vals else 0.0

    de_vals  = col("de_improvement")
    res_vals = col("conflict_resolution")
    nat_vals = col("naturalness")

    return {
        "total": total,
        "averages": {
            "de_improvement":      round(avg(de_vals),  2),
            "conflict_resolution": round(avg(res_vals), 4),
            "naturalness":         round(avg(nat_vals), 2),
        },
        "minimums": {
            "de_improvement":      round(mn(de_vals),  2),
            "conflict_resolution": round(mn(res_vals), 4),
            "naturalness":         round(mn(nat_vals), 2),
        },
        "maximums": {
            "de_improvement":      round(mx(de_vals),  2),
            "conflict_resolution": round(mx(res_vals), 4),
            "naturalness":         round(mx(nat_vals), 2),
        },
        "pass_rates": {
            "de_improvement":      round(sum(1 for r in rows if r.get("pass_de")) / total, 4),
            "conflict_resolution": round(sum(1 for r in rows if r.get("pass_resolution")) / total, 4),
            "naturalness":         round(sum(1 for r in rows if r.get("pass_naturalness")) / total, 4),
        },
        "targets": {
            "de_improvement":      15.0,
            "conflict_resolution": 0.80,
            "naturalness":         12.0,
        },
        "runs": [_run_to_response(r) for r in rows],
    }


@app.get("/test-runs")
def list_test_runs(request: Request):
    user_id = _extract_user_id(request)
    result  = (
        _get_sb().table("test_runs")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return [_run_to_response(r) for r in result.data]


@app.delete("/test-runs/{run_id}")
def delete_test_run(run_id: str, request: Request):
    user_id = _extract_user_id(request)
    result  = (
        _get_sb().table("test_runs")
        .select("run_id")
        .eq("run_id", run_id)
        .eq("user_id", user_id)
        .execute()
    )
    if not result.data:
        raise HTTPException(404, detail="Test run not found.")
    _get_sb().table("test_runs").delete().eq("run_id", run_id).execute()
    _delete_images(f"test-runs/{run_id}")
    return {"deleted": run_id}


@app.delete("/test-runs")
def clear_test_runs(request: Request):
    user_id = _extract_user_id(request)
    result  = (
        _get_sb().table("test_runs")
        .select("run_id")
        .eq("user_id", user_id)
        .execute()
    )
    for r in result.data:
        _delete_images(f"test-runs/{r['run_id']}")
    _get_sb().table("test_runs").delete().eq("user_id", user_id).execute()
    return {"cleared": len(result.data)}


# ── Expiry cleanup ─────────────────────────────────────────────────────────────
def _purge_expired() -> None:
    now = datetime.now(timezone.utc).isoformat()
    try:
        sb      = _get_sb()
        expired = sb.table("jobs").select("job_id").lt("expires_at", now).execute()
        for r in expired.data:
            _delete_images(f"jobs/{r['job_id']}")
        sb.table("jobs").delete().lt("expires_at", now).execute()
    except Exception as exc:
        print(f"[ACRA] Purge error: {exc}")
