"""
pipeline/__init__.py - float32-optimized full pipeline
Performance targets:
  420×420   : < 1s
  1920×1080 : < 4s
  3300×2550 : < 10s
"""
import os
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")
import numpy as np
from typing import Callable, Tuple, Dict, Optional
from PIL import Image
from concurrent.futures import ThreadPoolExecutor

try:
    _RESAMPLE_NEAREST = Image.Resampling.NEAREST
except AttributeError:
    _RESAMPLE_NEAREST = Image.NEAREST

from .clahe import apply_clahe_lab
from .cvd_simulation import simulate_cvd, get_simulation_matrix
from .fcm import run_fcm
from .conflict import detect_conflicts
from .reencoding import reencode, enforce_rg_separation, _simulate_lab_center
from .metrics import compute_metrics
from .auto_clusters import estimate_n_clusters


_CHROMA_SHIFT_RETAIN = 0.15


def _legacy_reencoding_requested(explicit: Optional[bool] = None) -> bool:
    if explicit is not None:
        return bool(explicit)
    return os.environ.get("ACRA_LEGACY_REENCODING", "").strip().lower() in {"1", "true", "yes", "on"}


def _srgb_to_linear_f32(img_uint8):
    img = img_uint8.astype(np.float32) / 255.0
    return _srgb_float_to_linear_f32(img)


def _srgb_float_to_linear_f32(srgb: np.ndarray) -> np.ndarray:
    srgb = srgb.astype(np.float32)
    return np.where(
        srgb <= 0.04045,
        srgb / 12.92,
        ((srgb + 0.055) / 1.055) ** 2.4,
    ).astype(np.float32)


def _clahe_preprocess_to_linear(img_uint8: np.ndarray) -> np.ndarray:
    """CLAHE on LAB L*, back to sRGB, then linearize for CVD simulation."""
    lab = _linear_to_lab_f32(_srgb_to_linear_f32(img_uint8))
    lab = apply_clahe_lab(lab)
    return _srgb_float_to_linear_f32(_lab_to_srgb_f32(lab))


def _linear_to_lab_f32(linear):
    M = np.array([[0.4124564, 0.3575761, 0.1804375],
                  [0.2126729, 0.7151522, 0.0721750],
                  [0.0193339, 0.1191920, 0.9503041]], dtype=np.float32)
    shape = linear.shape
    flat = linear.reshape(-1, 3).astype(np.float32)
    xyz = flat @ M.T
    xyz[:, 0] /= 0.95047; xyz[:, 1] /= 1.00000; xyz[:, 2] /= 1.08883
    d3 = float((6/29)**3); d23 = float(3*(6/29)**2)
    fxyz = np.where(xyz > d3, np.cbrt(xyz), xyz / d23 + 4/29).astype(np.float32)
    L = 116*fxyz[:,1]-16; a = 500*(fxyz[:,0]-fxyz[:,1]); b = 200*(fxyz[:,1]-fxyz[:,2])
    return np.stack([L, a, b], -1).reshape(shape)


def _lab_to_linear_f32(lab):
    """CIELAB → linear RGB in [0, 1], matching the pixel processing path."""
    M = np.array([[3.2404542,-1.5371385,-0.4985314],
                  [-0.9692660, 1.8760108, 0.0415560],
                  [ 0.0556434,-0.2040259, 1.0572252]], dtype=np.float32)
    shape = lab.shape
    flat = lab.reshape(-1, 3).astype(np.float32)
    fy=(flat[:,0]+16)/116; fx=flat[:,1]/500+fy; fz=fy-flat[:,2]/200
    d23 = float(3*(6/29)**2); d = 6/29
    def fi(t): return np.where(t > d, t**3, d23*(t-4/29))
    X=fi(fx)*0.95047; Y=fi(fy)*1.00000; Z=fi(fz)*1.08883
    lin = np.clip(np.stack([X,Y,Z],-1).astype(np.float32) @ M.T, 0.0, 1.0)
    return lin.reshape(shape)


def _lab_to_srgb_f32(lab):
    lin = _lab_to_linear_f32(lab)
    srgb = np.where(lin<=0.0031308, lin*12.92, 1.055*lin**(1/2.4)-0.055)
    return np.clip(srgb, 0.0, 1.0).astype(np.float32)


def _resize_rgb_uint8(img: np.ndarray, size: Tuple[int, int], resample: int) -> np.ndarray:
    """Resize an RGB uint8 image with Pillow and return a NumPy array."""
    return np.array(Image.fromarray(img).resize(size, resample=resample), dtype=np.uint8)


def _resize_lab_f32(lab: np.ndarray, size: Tuple[int, int], resample: int) -> np.ndarray:
    """Resize a float32 LAB image with Pillow and return a NumPy array."""
    channels = []
    for idx in range(3):
        channel = Image.fromarray(lab[..., idx].astype(np.float32))
        channel = channel.resize(size, resample=resample)
        channels.append(np.array(channel, dtype=np.float32))
    return np.stack(channels, axis=-1)


def _build_cluster_overlay(
    memberships: np.ndarray,
    centers: np.ndarray,
    shape: Tuple[int, int],
    output_size: Tuple[int, int],
    alpha: int = 122,
) -> Tuple[np.ndarray, list]:
    """Build an RGBA cluster-label overlay and compact legend metadata using actual colors."""
    h, w = shape
    labels = np.argmax(memberships, axis=1).reshape(h, w).astype(np.uint8)
    n_clusters = memberships.shape[1]
    centers_srgb_f32 = _lab_to_srgb_f32(centers.astype(np.float32))
    colors = np.clip(centers_srgb_f32 * 255.0, 0, 255).astype(np.uint8)

    if output_size != (w, h):
        labels = np.array(
            Image.fromarray(labels).resize(output_size, resample=_RESAMPLE_NEAREST),
            dtype=np.uint8,
        )

    overlay = np.zeros((labels.shape[0], labels.shape[1], 4), dtype=np.uint8)
    overlay[..., :3] = colors[labels]
    overlay[..., 3] = alpha

    counts = np.bincount(labels.reshape(-1), minlength=n_clusters)
    total = max(1, int(counts.sum()))
    legend = [
        {
            "index": int(i + 1),
            "color": f"#{int(colors[i, 0]):02x}{int(colors[i, 1]):02x}{int(colors[i, 2]):02x}",
            "percent": float(counts[i] / total * 100.0),
        }
        for i in range(n_clusters)
    ]
    return overlay, legend


def _run_full_pipeline_core(
    image_input,
    severity: float,
    cvd_type: str,
    n_clusters: int = None,
    progress_callback: Optional[Callable[[int, str, str], None]] = None,
    use_segmentation: bool = True,
    seg_model: Optional[str] = None,
    seg_conf: float = 0.25,
    seg_soft: float = 3.5,
    seg_imgsz: Optional[int] = None,
    seg_clusters_per_roi: Optional[int] = None,
    conflict_max_clusters: Optional[int] = None,
    seg_require_red_green: bool = True,
    max_proc_pixels: int = 1_500_000,
    fast_conflicts: bool = False,
    compute_validation_metrics: bool = True,
    target_de: float = 24.0,
    target_rg_l_gap: float = 30.0,
    allow_chroma_shift: bool = True,
    max_delta_l: float = 38.0,
    # Chroma budget per cluster center (a*/b* plane). It bounds BOTH the chroma
    # rescale and the blue-yellow orthogonal shift (scaled by 0.5 per step, so
    # the max ortho move equals this value). Was 10.0 -- the thesis cap -- but
    # at full budget a separated green drifted far enough down b* to read as
    # BLUE in the deuteranopia view. Measured on the failing demo image:
    # 7.0 drops conflict resolution to 3/4 (under the 80% gate) because a
    # red-green pair needs the chroma room to reach its simulated L* exit;
    # 8.0 restores 4/4 with naturalness unchanged (0.59 vs 0.66, gate is 12).
    max_delta_chroma: float = 8.0,
    refinement_passes: int = 3,
    use_legacy_reencoding: Optional[bool] = None,
) -> Tuple[np.ndarray, Dict]:
    """Full CVD re-encoding pipeline (float32 optimized).

    Default is the milder mixer plus a whole-image rescan after the first mix.
    Set use_legacy_reencoding=True or ACRA_LEGACY_REENCODING=1 for today's mixer.
    """
    def report(percent: int, title: str, detail: str = "") -> None:
        if progress_callback is not None:
            progress_callback(percent, title, detail)

    import time as _time
    _timings: Dict[str, float] = {}
    _t_mark = [_time.perf_counter()]

    def _lap(stage: str) -> None:
        now = _time.perf_counter()
        _timings[stage] = _timings.get(stage, 0.0) + (now - _t_mark[0])
        _t_mark[0] = now

    import math
    report(5, "Loading image", "Preparing the uploaded image for processing.")
    if isinstance(image_input, str):
        try:
            img_uint8 = np.array(Image.open(image_input).convert("RGB"), dtype=np.uint8)
        except Exception as exc:
            raise FileNotFoundError(image_input) from exc
    elif isinstance(image_input, np.ndarray) and image_input.dtype == np.uint8:
        img_uint8 = image_input
    else:
        raise TypeError(f"Expected str or uint8 ndarray")

    orig_h, orig_w = img_uint8.shape[:2]
    n_orig = orig_h * orig_w
    if n_orig > max_proc_pixels:
        scale  = math.sqrt(max_proc_pixels / n_orig)
        proc_w = max(1, int(orig_w * scale))
        proc_h = max(1, int(orig_h * scale))
        img_proc = _resize_rgb_uint8(img_uint8, (proc_w, proc_h), Image.Resampling.BOX)
    else:
        img_proc = img_uint8

    _lap("load")
    report(12, "Normalizing image", "Applying CLAHE on LAB L*, then converting to linear RGB.")

    def _compute_high_res_lab(img):
        return _linear_to_lab_f32(_srgb_to_linear_f32(img))

    with ThreadPoolExecutor(max_workers=2) as _ex:
        future_img_lab_orig_hr = _ex.submit(_compute_high_res_lab, img_uint8)
        future_linear_clahe = _ex.submit(_clahe_preprocess_to_linear, img_proc)
        img_linear_clahe = future_linear_clahe.result()
        _lap("normalize")
        report(22, "Simulating CVD perception", "Applying the DaltonLens Machado 2009 color vision deficiency model.")
        future_sim_srgb = _ex.submit(simulate_cvd, img_linear_clahe, severity, cvd_type)
        future_lab_clahe = _ex.submit(_linear_to_lab_f32, img_linear_clahe)
        img_sim_srgb = future_sim_srgb.result()
        img_lab_clahe = future_lab_clahe.result()

    if n_orig > max_proc_pixels:
        sim_uint8 = np.rint(np.clip(img_sim_srgb, 0, 1) * 255).astype(np.uint8)
        sim_uint8 = _resize_rgb_uint8(sim_uint8, (orig_w, orig_h), Image.Resampling.BICUBIC)
        img_sim_srgb = sim_uint8.astype(np.float32) / 255.0
    _lap("cvd_sim + cielab")

    report(32, "Converting color space", "Mapping image colors into CIELAB for perceptual comparison.")
    h, w = img_lab_clahe.shape[:2]
    n_pixels = h * w
    seg_class_names = None
    yolo_boxes_proc: list = []

    if use_segmentation:
        report(42, "Running semantic segmentation", "Detecting objects with YOLOv8.")
        from .segmentation import run_yolo_segmentation
        centers, W, seg_class_names, yolo_boxes_proc = run_yolo_segmentation(
            img_uint8=img_proc,
            img_lab=img_lab_clahe,
            model_path=seg_model,
            conf_threshold=seg_conf,
            soft_edge_radius=seg_soft,
            imgsz=seg_imgsz,
            require_red_green=seg_require_red_green,
            clusters_per_roi=seg_clusters_per_roi,
        )
        actual_clusters = len(centers)
        report(60, "Segmentation complete", f"Found {actual_clusters} semantic regions.")
    else:
        if n_pixels < 32 * 32:
            actual_clusters = 3
        elif n_clusters is None:
            report(42, "Estimating cluster count", "Analyzing image color complexity.")
            actual_clusters = estimate_n_clusters(img_lab_clahe)
        else:
            actual_clusters = n_clusters
        report(50, "Clustering colors", f"Running Fuzzy C-Means with {actual_clusters} clusters.")
        centers, W = run_fcm(img_lab_clahe, n_clusters=actual_clusters)

    cluster_overlay, cluster_legend = _build_cluster_overlay(
        W, centers, (h, w), (orig_w, orig_h),
    )
    if seg_class_names is not None:
        for i, item in enumerate(cluster_legend):
            if i < len(seg_class_names):
                item["label"] = seg_class_names[i]

    cluster_weights = W.astype(np.float64).sum(axis=0)
    cluster_weights /= max(float(cluster_weights.sum()), 1e-6)
    _lap("segmentation/clustering")

    pinned_indices = set()
    if use_segmentation and seg_class_names is not None:
        for i, name in enumerate(seg_class_names):
            nl = name.lower()
            if i == 0 or 'person' in nl or 'exclude' in nl:
                pinned_indices.add(i)

    report(64, "Detecting color conflicts", "Checking which color clusters collapse under CVD simulation.")
    sim_matrix  = get_simulation_matrix(severity, cvd_type)
    sim_centers = _simulate_lab_center(centers, sim_matrix)
    conflicts   = detect_conflicts(
        centers,
        sim_centers,
        cvd_type,
        use_fast=fast_conflicts,
        max_clusters=conflict_max_clusters,
        cluster_weights=cluster_weights,
        max_conflicts=None,
        cluster_labels=seg_class_names,
        pinned_indices=pinned_indices,
    )
    detected_conflicts_count = len(conflicts)
    _lap("conflict_detection")

    report(74, "Re-encoding conflicts", f"Optimizing {len(conflicts)} conflicting cluster pairs.")
    legacy = _legacy_reencoding_requested(use_legacy_reencoding)
    rescanned = []
    from .reencoding import _effective_target_gap, _is_neutral
    effective_rg_gap = _effective_target_gap(severity, cvd_type, target_rg_l_gap)

    if legacy:
        mod_centers = reencode(
            centers, conflicts, severity, cvd_type,
            use_fast=fast_conflicts, target_de=target_de, target_rg_l_gap=target_rg_l_gap,
            allow_chroma_shift=allow_chroma_shift, max_delta_l=max_delta_l,
            max_delta_chroma=max_delta_chroma, refinement_passes=refinement_passes,
            cluster_labels=seg_class_names, pinned_indices=pinned_indices,
        )
        mod_centers = enforce_rg_separation(
            mod_centers, target_gap=effective_rg_gap, conflict_pairs=conflicts,
            cluster_labels=seg_class_names, pinned_indices=pinned_indices,
            original_centers=centers, max_delta_l=max_delta_l,
            severity=severity, cvd_type=cvd_type,
        )
    else:
        from .reencoding_mild import (
            reencode_mild, enforce_rg_separation_mild, rescan_and_reencode_mild,
            _trace_reset, _TRACE, _total_l_cap,
        )
        _trace_reset()
        mod_centers = reencode_mild(
            centers, conflicts, severity, cvd_type,
            use_fast=fast_conflicts, target_de=target_de, target_rg_l_gap=target_rg_l_gap,
            allow_chroma_shift=allow_chroma_shift, max_delta_l=max_delta_l,
            max_delta_chroma=max_delta_chroma, refinement_passes=refinement_passes,
            cluster_labels=seg_class_names, pinned_indices=pinned_indices,
        )
        _stage_after_mix = mod_centers.copy()
        mod_centers = enforce_rg_separation_mild(
            mod_centers, target_gap=effective_rg_gap, conflict_pairs=conflicts,
            cluster_labels=seg_class_names, pinned_indices=pinned_indices,
            original_centers=centers, max_delta_l=max_delta_l,
            severity=severity, cvd_type=cvd_type,
        )
        _push_after_enforce = dict(_TRACE["push_dl"])
        _stage_after_enforce = mod_centers.copy()
        mod_centers, rescanned = rescan_and_reencode_mild(
            centers, mod_centers, severity, cvd_type,
            use_fast=fast_conflicts, cluster_labels=seg_class_names,
            pinned_indices=pinned_indices, cluster_weights=cluster_weights,
            conflict_max_clusters=conflict_max_clusters, already_seen=conflicts,
            target_de=target_de, target_rg_l_gap=target_rg_l_gap,
            allow_chroma_shift=allow_chroma_shift, max_delta_l=max_delta_l,
            max_delta_chroma=max_delta_chroma, refinement_passes=refinement_passes,
        )
        _cap12 = _total_l_cap(max_delta_l)
        if _cap12 is not None:
            mod_centers = mod_centers.copy()
            mod_centers[:, 0] = np.clip(mod_centers[:, 0], centers[:, 0] - _cap12, centers[:, 0] + _cap12)
    _lap("reencoding")

    report(82, "Reconstructing image", "Blending modified cluster colors back into every pixel.")
    shifts = (mod_centers - centers).astype(np.float32)
    if len(conflicts) == 0 and (legacy or len(rescanned) == 0):
        shifts = np.zeros_like(shifts)

    if legacy:
        chroma_retain = _CHROMA_SHIFT_RETAIN
    else:
        from .reencoding_mild import MILD_CHROMA_RETAIN
        chroma_retain = MILD_CHROMA_RETAIN
    shifts[:, 1] *= chroma_retain
    shifts[:, 2] *= chroma_retain

    # Green naturalness guard: never allow a negative b* shift on green clusters (prevents turning blue in normal vision)
    for i in range(len(centers)):
        if float(centers[i, 1]) < -2.0 and float(centers[i, 2]) > 0.0:
            if shifts[i, 2] < 0.0:
                shifts[i, 2] = 0.0
    if use_segmentation and seg_class_names is not None:
        for i, name in enumerate(seg_class_names):
            nl = name.lower()
            if i == 0 or 'person' in nl or 'exclude' in nl or 'background' in nl or 'paper' in nl or ('text' in nl and _is_neutral(centers[i])):
                shifts[i] = 0.0
    W_sharp = W.astype(np.float32)
    W_sharp = W_sharp * W_sharp

    from scipy.ndimage import uniform_filter
    proc_h, proc_w = img_lab_clahe.shape[:2]
    W_2d = W_sharp.reshape(proc_h, proc_w, -1)
    for ch in range(W_2d.shape[2]):
        W_2d[..., ch] = uniform_filter(W_2d[..., ch], size=3, mode='nearest')
    W_sharp = W_2d.reshape(-1, W_2d.shape[2])
    W_sharp /= W_sharp.sum(axis=1, keepdims=True).clip(1e-6, None)

    pixel_shifts_flat = W_sharp @ shifts
    pixel_shifts = pixel_shifts_flat.reshape(proc_h, proc_w, 3)

    from scipy.ndimage import gaussian_filter
    pixel_shifts = gaussian_filter(pixel_shifts, sigma=(1.5, 1.5, 0), mode='nearest')

    protect = None
    if use_segmentation and yolo_boxes_proc:
        from .segmentation import build_protection_mask
        protect = build_protection_mask(yolo_boxes_proc, proc_h, proc_w, seg_soft)
        if protect is not None:
            pixel_shifts *= (1.0 - protect)[..., None]
    protect_out = protect

    if n_orig > max_proc_pixels:
        pixel_shifts = _resize_lab_f32(pixel_shifts, (orig_w, orig_h), Image.Resampling.BICUBIC)
        if protect is not None:
            protect_out = np.asarray(
                Image.fromarray(protect, mode="F").resize(
                    (orig_w, orig_h), Image.Resampling.BILINEAR),
                dtype=np.float32,
            )
            pixel_shifts *= (1.0 - protect_out)[..., None]

    img_lab_orig = future_img_lab_orig_hr.result()
    corrected_lab = img_lab_orig + pixel_shifts
    corrected_lab[..., 0] = np.clip(corrected_lab[..., 0], 0.0, 100.0)
    corrected_lab[..., 1] = np.clip(corrected_lab[..., 1], -128.0, 127.0)
    corrected_lab[..., 2] = np.clip(corrected_lab[..., 2], -128.0, 127.0)
    corrected_lab_full = corrected_lab
    centers_delivered_tr = (centers + shifts).astype(np.float64)
    _lap("reconstruction")

    report(88, "Converting output", "Returning corrected CIELAB colors to display-ready sRGB.")
    # np.rint, not a bare astype: astype CHOPS the decimal (254.9 -> 254), so
    # every pixel came back up to one step darker. Measured 18 Sep: on a poster
    # with nothing to fix, 83.5% of pixels changed; with rint, 0%.
    corrected_srgb = np.rint(_lab_to_srgb_f32(corrected_lab_full) * 255).astype(np.uint8)
    if protect_out is not None:
        _a = protect_out[..., None]
        corrected_srgb = np.rint(
            img_uint8.astype(np.float32) * _a + corrected_srgb.astype(np.float32) * (1.0 - _a)
        ).astype(np.uint8)
    _lap("lab_to_srgb")

    report(94, "Computing validation metrics", "Measuring conflict resolution and naturalness.")
    if compute_validation_metrics:
        m_lab_orig, m_lab_corr = img_lab_orig, corrected_lab
        m_h, m_w = m_lab_orig.shape[:2]
        if m_h * m_w > max_proc_pixels:
            m_scale = math.sqrt(max_proc_pixels / (m_h * m_w))
            m_size  = (max(1, int(m_w * m_scale)), max(1, int(m_h * m_scale)))
            m_lab_orig = _resize_lab_f32(m_lab_orig, m_size, Image.Resampling.BOX)
            m_lab_corr = _resize_lab_f32(m_lab_corr, m_size, Image.Resampling.BOX)
        centers_delivered = (centers + shifts).astype(np.float64)
        metrics = compute_metrics(
            m_lab_orig.astype(np.float64), m_lab_corr.astype(np.float64),
            severity, cvd_type,
            centers_orig=centers, centers_sim=sim_centers, centers_corr=centers_delivered,
            cluster_weights=cluster_weights, use_fast=fast_conflicts,
            cluster_labels=seg_class_names, pinned_indices=pinned_indices,
        )
        metrics.setdefault('conflict_diagnostics', {}).update({
            'detected_conflicts': int(detected_conflicts_count),
            'sent_to_reencoding': int(len(conflicts)),
            'conflict_cap': None,
            'conflict_cap_reached': False,
            'rescanned_conflicts': int(len(rescanned) if not legacy else 0),
        })
    else:
        metrics = {}
    if not legacy:
        _final_push = dict(_TRACE["push_dl"])
        trace = []
        for i in range(len(centers)):
            dl_total = float(centers_delivered_tr[i, 0] - centers[i, 0])
            push = float(_final_push.get(i, 0.0))
            trace.append({
                "cluster": i,
                "label": (seg_class_names[i] if seg_class_names is not None and i < len(seg_class_names) else ""),
                "orig_L": float(centers[i, 0]), "orig_a": float(centers[i, 1]), "orig_b": float(centers[i, 2]),
                "mix_L": float(_stage_after_mix[i, 0]),
                "enforce_L": float(_stage_after_enforce[i, 0]),
                "final_raw_L": float(mod_centers[i, 0]), "final_raw_a": float(mod_centers[i, 1]), "final_raw_b": float(mod_centers[i, 2]),
                "final_L": float(centers_delivered_tr[i, 0]), "final_a": float(centers_delivered_tr[i, 1]), "final_b": float(centers_delivered_tr[i, 2]),
                "abs_dL_total": abs(dl_total),
                "dL_push": push,
                "dL_push_first_enforce": float(_push_after_enforce.get(i, 0.0)),
                "dL_other": dl_total - push,
            })
        metrics["center_trace"] = trace
    _lap("metrics")
    metrics['_sim_srgb'] = img_sim_srgb
    metrics['auto_clusters'] = actual_clusters
    metrics['cluster_overlay_uint8'] = cluster_overlay
    metrics['cluster_legend'] = cluster_legend
    metrics['_stage_timings'] = _timings
    if seg_class_names is not None:
        metrics['seg_class_names'] = seg_class_names

    proc_h, proc_w = img_proc.shape[:2]
    sx = orig_w / max(proc_w, 1)
    sy = orig_h / max(proc_h, 1)
    metrics['yolo_boxes'] = [
        {
            "x1": int(round(box["x1"] * sx)),
            "y1": int(round(box["y1"] * sy)),
            "x2": int(round(box["x2"] * sx)),
            "y2": int(round(box["y2"] * sy)),
            "class": box["class"],
            "conf": box["conf"],
        }
        for box in (yolo_boxes_proc or [])
    ]
    return corrected_srgb, metrics


_FALLBACK_RULES = ("pass_de_improvement", "pass_resolution_rate", "pass_naturalness")


def _passes_all(m: Dict) -> bool:
    return all(bool(m.get(k, False)) for k in _FALLBACK_RULES)


def run_full_pipeline(image_input, severity: float, cvd_type: str, *args, **kwargs):
    """Entry point. ACRA_FIX=guarded12_fb runs guarded12 first and keeps it if
    it passes all three rules; only when it fails does it also run the
    baseline, and it outputs the baseline only if the baseline passes all
    three. The chosen path is recorded in metrics['fallback_choice']."""
    from . import reencoding_mild as _rm
    if os.environ.get("ACRA_FIX", "").strip().lower() != "guarded12_fb" or _rm._FIX_OVERRIDE is not None:
        return _run_full_pipeline_core(image_input, severity, cvd_type, *args, **kwargs)
    kwargs = dict(kwargs)
    kwargs["compute_validation_metrics"] = True
    try:
        _rm._FIX_OVERRIDE = "guarded12"
        out_g, m_g = _run_full_pipeline_core(image_input, severity, cvd_type, *args, **kwargs)
        if _passes_all(m_g):
            m_g["fallback_choice"] = "guarded12"
            return out_g, m_g
        _rm._FIX_OVERRIDE = "baseline"
        out_b, m_b = _run_full_pipeline_core(image_input, severity, cvd_type, *args, **kwargs)
    finally:
        _rm._FIX_OVERRIDE = None
    if _passes_all(m_b):
        m_b["fallback_choice"] = "baseline"
        return out_b, m_b
    m_g["fallback_choice"] = "guarded12 (baseline also fails)"
    return out_g, m_g
