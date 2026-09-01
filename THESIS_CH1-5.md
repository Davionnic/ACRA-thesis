# ACRA — Thesis Reference Summary (Chapters 1–3)

**Title:** ACRA: Adaptive Color Re-Encoding Algorithm with CNN-Based Semantic Object Detection for Daltonism-Aware Enhancement of Public Visual Materials
**Authors:** Torres, Karylle G. · Martinez, John Andrei M. · Balcarse, Mary Rose G. · Gallo, Dave Andrei A.
**School:** Our Lady of Fatima University — Quezon City, BS Computer Science · Adviser: Luisa Mariano, MSCS (c)

---

## Chapter 1 — Introduction

**Problem:** Public visual materials (traffic signs, evacuation maps, safety posters, packaging) rely on color coding that collapses for red-green color-blind viewers ("perceptual collapse"). Existing fixes are inadequate: global filters (Daltonize, OS high-contrast) distort whole images and destroy meaning; accessible redesign can't handle arbitrary real-world images.

**Solution:** ACRA — a cloud web system that detects color-critical regions with a CNN (YOLOv8m), simulates deutan CVD (Machado 2009), finds color pairs that collapse (CIE76 fast pre-check + CIEDE2000 validation), and re-encodes them by adjusting **lightness** in LCH space — preserving original design meaning.

**Key facts:**
- Red-green CVD ≈ 95% of congenital color blindness; deutan type ≈ 6% of males; ~300M people worldwide; ~3M Filipinos (2.83%); only local prevalence study: Cruz et al. 2010 (5.17% of male Manila students).
- Target: Deuteranopia + Deuteranomaly only. Severity slider 0.0–1.0.
- ACRA is a **digital visual aid** — not a medical treatment or cure.

**Context (Philippines):** DOH waste color-coding (black/green/yellow/orange/red), PAGASA rainfall alerts (yellow/orange/red), DPWH road signage, LGU safety graphics — all use colors inside the deutan confusion zone. BP 344 (Accessibility Law) has no CVD color guidance.

**Statement of the Problem / Objectives (SOP 1–8):**
1. Conceptualize/plan the system (YOLOv8m + Machado model)
2. Design/develop it to detect and re-encode color conflicts
3. Evaluate CNN: Precision, Recall, F1, mAP50, mAP50-95
4. Evaluate re-encoding: ΔE Improvement per Conflict Pair, Conflict Resolution Rate, Naturalness Preservation
5. IT Experts evaluate via ISO/IEC 25010: Functional Suitability, Performance Efficiency, Interaction Capability, Reliability, Security
6. Optometrists: Functional Suitability, Performance Efficiency, Interaction Capability
7. Graphic Designers: Functional Suitability, Interaction Capability
8. Deutan CVD Respondents: Interaction Capability, Reliability

**Scope:** Single static images only (no video/stream/PDF). Web upload (single + bulk ≤50 images, ≤10 MB each; JPEG/PNG/WebP/GIF/BMP/TIFF/AVIF/HEIC). All processing server-side — FastAPI backend hosted on **Hugging Face Spaces** (Docker). Storage: Supabase (Postgres + Storage), per-user isolation via RLS, images auto-deleted after 24 h. Frontend: React on **Vercel**, desktop browsers. Registration required.

**Limitations:** Free-tier Supabase limits; latency network-dependent; no mobile app / camera capture; no achromatopsia or other CVD types; bound to Machado model; no continuous learning (manual dataset curation); optimized for the collected institutional dataset.

---

## Chapter 2 — RRL (key points only)

- **Vision science:** 3 cone types (L/M/S); trichromatic + opponent-process theory. Deutan = M-cone absent/shifted → red/green/yellow merge; **lightness perception stays intact** → luminance contrast is the reliable cue (W3C WCAG).
- **Color spaces:** RGB not perceptual; CIELAB is (L* = lightness, a* = red-green, b* = blue-yellow). Metrics computed in CIELAB.
- **Simulation models:** Brettel 1997 (LMS projection) → Viénot 1999 (fast single-plane) → **Machado 2009** (physiological, continuous severity 0–1; used by ACRA). All are diagnostic only — they show the deficit, don't fix it → the gap ACRA fills.
- **Color difference:** CIE76 = plain Euclidean distance in LAB (fast, overestimates in saturated regions). **CIEDE2000** = industry standard, weighted ΔL′/ΔC′/ΔH′ + rotation term; all ACRA pass/fail decisions use CIEDE2000; CIE76 only for fast pre-screening (two-pass hybrid).
- **CNN:** YOLOv8 = single-stage detector (boxes + classes + confidence in one pass). Recoloring works better on semantically meaningful regions than whole images (Tsekouras 2021, Choi 2019, Rigos 2020).
- **Re-encoding lit:** luminance adjustment beats hue rotation for deutan separability; naturalness preservation (minimal drift for normal viewers) is the key constraint; hue meaning is semantic (red = danger) and must not be swapped.
- **Cloud:** heavy ML inference belongs server-side; client = upload + display only (Jouini 2024, Ali 2024).
- **Synthesis / novelty:** first documented end-to-end semantic-aware, cloud-deployed CVD re-encoding framework calibrated to Philippine public materials.

---

## Chapter 3 — Methodology

**Research design:** Applied developmental; Iterative & Incremental SDLC (Agile-aligned). Two-tier evaluation: objective metrics + ISO/IEC 25010 Likert surveys. Timeline: Feb–May 2026 core development; evaluation continues to Dec 2026.

**Team roles:** ML Lead (CNN, training, ONNX export) · Re-encoding Lead (color math) · Data Collection Lead · Communications Lead · Documentation Lead.

### Tech stack (as deployed)

| Layer | Technology | Details |
|---|---|---|
| Frontend | React 18 + Vite + Tailwind CSS | SPA deployed on **Vercel** (`acra-sandy.vercel.app`); React Router pages: Login, Register, Dashboard, Single, Bulk, History, Results, TestLab; Axios API client; dark/light theme |
| Auth | Supabase Auth | Email/password + Google OAuth; JWT sessions; mock mode (localStorage) when Supabase env vars absent |
| Backend | FastAPI (Python 3.12) | Deployed on **Hugging Face Spaces** (Docker SDK, CPU); uvicorn server; 2-worker thread pool for pipeline jobs |
| ML inference | ONNX Runtime (CPU) | `acra_medium_v7_best.onnx` (YOLOv8m export, opset 12); session loaded once at startup, cached across requests; no PyTorch/ultralytics at runtime |
| Pipeline | NumPy + Pillow (pure Python) | Machado simulation, CIELAB conversion, FCM, CIEDE2000/CIE76, LCH re-encoding — no OpenCV dependency |
| Database | Supabase PostgreSQL | Job + test-run records (params, metrics JSONB, expiry); Row Level Security per user |
| Storage | Supabase Storage | `original.jpg` / `corrected.jpg` per job under user-scoped paths; public URLs returned to client |
| Training | Kaggle (NVIDIA T4) + Roboflow | Ultralytics YOLOv8 training; Roboflow annotation, augmentation, YOLOv8-TXT export |

### How the program works (request flow)

1. User signs in (Supabase JWT) and uploads an image with parameters: `cvd_type` (deutan/protan), `severity` (0–1), `conf_threshold` (default 0.25), `use_segmentation` (default on), `seg_soft` (mask feathering 0–8), optional `n_clusters` / `seg_clusters_per_roi`.
2. Frontend POSTs multipart form to `POST /process` on the HF Spaces backend with the JWT in the Authorization header.
3. Backend validates (MIME type, ≤10 MB, parameter clamping), verifies the JWT against Supabase JWKS, and runs the pipeline in a worker thread (Chapter-3 re-encoding pipeline below).
4. YOLO bounding boxes are also computed for the UI overlay; a cluster-color overlay + legend is generated for the TestLab view.
5. Original + corrected JPEGs upload to Supabase Storage; a job row (id, user_id, params, metrics, box list, expiry = now + 24 h) inserts into PostgreSQL.
6. Response returns image URLs + metrics; frontend renders original / simulated / corrected comparisons, boxes, and metric cards. History reads `GET /jobs`; an hourly server task purges jobs past 24 h (records + images).
7. Other endpoints: `GET /health` (model + server status), `GET/DELETE /jobs/{id}`, `POST/GET/DELETE /test-runs` + `GET /test-runs/analytics` (permanent experiment runs with aggregate stats for thesis metrics).

### Dataset
- Sources: smartphone field photos (QC/Metro Manila, unstaged, real lighting/glare/blur kept) + institution softcopies (OLFU, QC gov, barangays) + printed/rephotographed rare signs.
- Composition: Safety & Emergency 178 · Infrastructure & Navigation 129 · Commercial & Health 41 · Institutional & Educational 906 · Null 20 = **1,274 images / 33,774 annotations**.
- Augmentation (Roboflow, 3 outputs/example): flip, ±15° rotate, ±5° shear, ±10% hue, ±15% sat/brightness, ±10% exposure, ≤2.5px blur, ≤0.1% noise → **3,312 images** (80/10/10 split: 2,650/331/331).

### Annotation — 5 classes (per ACRA Annotation Guide)
| Class | Label | Do NOT label |
|---|---|---|
| roi-object | Full extent of a sign, label, document, or packaging unit | Backgrounds, walls, roads, sky |
| roi-text | Titles, headers, warnings, callouts — text visually DISTINCT from surroundings (bigger, bolder, isolated) | Dense uniform body paragraphs, ingredient lists, fine print |
| roi-color | Red or green regions where color = meaning (test: "if this were gray, would meaning be lost?" → yes = label) | Colored surfaces that are decoration, not information |
| roi-symbol | Icons, pictograms, logos, hazard symbols, QR codes/barcodes, illustrated characters on signs | Real humans (those are exclude-person) |
| exclude-person | Every real human — full body, partial, even a hand or face; when unsure, label anyway | Cartoon/illustrated people on signs (roi-symbol) |

Distribution: roi-text 65.9%, roi-symbol 18.3%, roi-color 8.1%, roi-object 5.7%, exclude-person 2.1%.

**7 golden rules:** (1) label EVERY relevant region, incl. small/background/edge ones; (2) draw boxes TIGHTLY; (3) one box per distinct region — never merge (3 signs on a pole = 3 boxes); (4) label partial regions at edges; (5) never label background; (6) always label exclude-person, however small; (7) roi-text = distinct text only, applied consistently every session.
**Hard constraints:** roi-text must NEVER overlap exclude-person (shrink the text box); use the MOST specific class; one region can carry multiple boxes (stop sign = roi-object + roi-text + roi-color).
**Decision tree (in order):** real human? → exclude-person · icon/pictogram/symbol? → roi-symbol (+roi-color if red/green) · red/green where color = meaning? → roi-color · visually distinct text? → roi-text · complete sign/label/packaging? → roi-object · else no label.
**Difficult images:** partial glare/blur/angle → label visible portions normally (imperfect images are valuable); 100% glare or total darkness → delete the image.

### CNN training
- YOLOv8m, ~25.9M params, 640×640, 8,400 anchor points.
- Stage 1: COCO weights, backbone frozen (10 layers), 25 epochs, lr 0.01, batch 16.
- Stage 2: full fine-tune, 30 epochs, lr 0.001, batch 16.
- Export ONNX (opset 12), loaded once at FastAPI startup. If mAP50 < 0.40 after Stage 1 → halt and review annotations.

### Re-encoding pipeline (as deployed)
1. Load; images > 1.5 MP processed on downsampled proxy (correction upscaled back bicubically).
2. Light **CLAHE** on LAB L\* (16×16 tiles, clip 1.2, 25% blend) → sRGB → linear RGB → CVD simulate (Machado severity matrix, LMS domain) → CIELAB. High-res original LAB kept separately for final reconstruction (CLAHE aids clustering/conflict detection only; blend keeps metrics stable).
3. Segmentation: YOLO boxes → color-constrained masks → per-region **FCM** (m=2.0, k-means++ init, stop |ΔW|<0.006 or 40 iters, 12k-pixel subsample; cluster budget scales with merged boxes, floor of 8 when region has both red+green; near-identical centers merged; neutral text/paper clusters pinned). HSV red/green fallback when YOLO finds nothing.
4. Conflict detection (two-pass): CIE76 pre-check → CIEDE2000. Threshold ΔE₀₀ < 20 (35 for red-green pairs); skip near-duplicates (orig ΔE < 12) and already-separated pairs (idempotence guard).
5. Re-encode: bounded candidate search on cluster centers — red pushed darker, green lighter; target simulated ΔE ≥ 24 and red-green L* gap ≥ 30; chroma change ≤ 10; deterministic green-lighter-than-red safety net.
6. Reconstruct: membership-weighted shift blend per pixel (L* shift full, only 15% of a*/b* kept); background/person clusters get zero shift → LAB → sRGB.
7. Output: corrected image + metrics dict (de_improvement, resolution_rate, naturalness, pass flags, sim preview).

### Thresholds (pass criteria)
| Metric | Min | Target |
|---|---|---|
| mAP50 | 0.50 | 0.70 |
| mAP50-95 | 0.30 | 0.45 |
| Precision | 0.60 | 0.70 |
| Recall | 0.55 | 0.65 |
| F1 | 0.57 | 0.67 |
| ΔE improvement | > 15 (or post ΔE₀₀ ≥ 20, or no conflicts) | — |
| Conflict resolution rate | > 80% | — |
| Naturalness ΔE₀₀ | < 12 | — |
| Server latency | < 5 s end-to-end | — |

exclude-person special rule: if class recall < 0.60, lower its confidence threshold to 0.30 (recoloring skin is worse than a false positive).

### Evaluation (ISO/IEC 25010, Likert 4-point)
- Groups (purposive, n=5 each; Nielsen & Landauer 1993 — 5 evaluators find ~85% of issues): IT Experts (all 5 characteristics) · Optometrists (FS, PE, IC) · Graphic Designers (FS, IC) · Deutan CVD respondents (IC, Rel; verified by diagnosis or 38-plate Ishihara).
- Scale: 4 = Strongly Agree … 1 = Strongly Disagree. Interpretation: 3.26–4.00 SA · 2.51–3.25 A · 1.76–2.50 D · 1.00–1.75 SD. **Pass = WM ≥ 2.51.**
- Stats: weighted mean per item, sample SD (n−1), characteristic-level and per-group grand means (no cross-group grand mean — groups rate different subsets).
- Instrument content-validated by a statistician.

### Ethics
- Government materials = public domain; institutional materials used with permission, research-only.
- No human subjects in development; evaluation phase uses informed consent, voluntary, minimal data.
- exclude-person class guarantees no person is ever recolored.
- User uploads: RLS isolation, 24 h auto-delete, never reused.
- Digital visual aid disclaimer everywhere.
