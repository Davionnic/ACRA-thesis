# LOCAL version of Kaggle/notebooks/reenc-audit/audit.py, run on John's PC with
# a thread cap (set OMP/OPENBLAS env vars before launching). Live-site settings.
import subprocess, sys, json, time, os
from pathlib import Path
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
CODE = ROOT / "code"
sys.path.insert(0, str(CODE))
OUT = Path(os.environ.get("OUTD", ROOT / "Kaggle/out/reenc-audit-local")); OUT.mkdir(parents=True, exist_ok=True)
REPORT = {}
def say(*a):
    print(*a, flush=True)
t = subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider"], cwd=CODE, capture_output=True, text=True)
tail = (t.stdout + t.stderr).strip().splitlines()[-5:]
say("== Part 0: pytest", " | ".join(tail)); REPORT["pytest"] = tail
import colour
import skimage.color as skc
from daltonlens import simulate
import pipeline as P
from pipeline.conflict import delta_e_ciede2000
from pipeline.cvd_simulation import get_simulation_matrix, simulate_cvd

rng = np.random.default_rng(0)

# -- A1: CIEDE2000 vs colour-science and scikit-image --------------------------
lab1 = np.c_[rng.uniform(0, 100, 3000), rng.uniform(-90, 90, 3000), rng.uniform(-90, 90, 3000)]
lab2 = lab1 + rng.normal(0, 20, lab1.shape)
lab2[:, 0] = np.clip(lab2[:, 0], 0, 100)
ours = np.array([delta_e_ciede2000(a, b) for a, b in zip(lab1, lab2)])
cs = colour.delta_E(lab1, lab2, method="CIE 2000")
sk = skc.deltaE_ciede2000(lab1, lab2)
REPORT["A1_ciede2000_max_abs_err_vs_colour"] = float(np.max(np.abs(ours - cs)))
REPORT["A1_ciede2000_max_abs_err_vs_skimage"] = float(np.max(np.abs(ours - sk)))
say("== A1 CIEDE2000 (3000 random pairs):", REPORT["A1_ciede2000_max_abs_err_vs_colour"],
    REPORT["A1_ciede2000_max_abs_err_vs_skimage"])

# -- A2: sRGB -> CIELAB and back ------------------------------------------------
srgb8 = rng.integers(0, 256, (1, 5000, 3), dtype=np.uint8)
lab_ours = P._linear_to_lab_f32(P._srgb_to_linear_f32(srgb8)).reshape(-1, 3)
lab_sk = skc.rgb2lab(srgb8).reshape(-1, 3)
back = np.rint(P._lab_to_srgb_f32(lab_ours.reshape(1, -1, 3)) * 255).reshape(-1, 3)
REPORT["A2_lab_vs_skimage_max_de00"] = float(skc.deltaE_ciede2000(lab_ours, lab_sk).max())
REPORT["A2_roundtrip_max_rgb_err"] = int(np.abs(back - srgb8.reshape(-1, 3)).max())
say("== A2 Lab (5000 colours):", REPORT["A2_lab_vs_skimage_max_de00"], REPORT["A2_roundtrip_max_rgb_err"])

# -- A3: deutan simulation vs published models -----------------------------------
lin = P._srgb_to_linear_f32(srgb8).reshape(-1, 3).astype(np.float64)


def to_lab(l):
    return P._linear_to_lab_f32(np.clip(l, 0, 1).astype(np.float32).reshape(1, -1, 3)).reshape(-1, 3)


a3 = {}
for s in (0.2, 0.4, 0.6, 0.8, 1.0):
    M = get_simulation_matrix(s, "deutan")
    mach = colour.matrix_cvd_Machado2009("Deuteranomaly", s)
    d = skc.deltaE_ciede2000(to_lab(lin @ M.T), to_lab(lin @ mach.T))
    grey = np.full((1, 3), 0.5)
    a3[str(s)] = {"median_de00_vs_machado": round(float(np.median(d)), 3),
                  "p95_de00_vs_machado": round(float(np.percentile(d, 95)), 3),
                  "grey_max_shift": float(np.abs(grey @ M.T - grey).max())}
vien = simulate.Simulator_Vienot1999()
ours_full = simulate_cvd(P._srgb_to_linear_f32(srgb8), 1.0, "deutan")
dv = skc.deltaE_ciede2000(skc.rgb2lab(ours_full).reshape(-1, 3),
                          skc.rgb2lab(vien.simulate_cvd(srgb8, simulate.Deficiency.DEUTAN, severity=1.0)).reshape(-1, 3))
a3["vienot1999_full_median_de00"] = round(float(np.median(dv)), 3)
a3["vienot1999_full_p95_de00"] = round(float(np.percentile(dv, 95)), 3)
REPORT["A3_simulation"] = a3
say("== A3 simulation:", json.dumps(a3, indent=1))
(OUT / "audit_report.json").write_text(json.dumps(REPORT, indent=1, default=str))

# -- B: end-to-end on the 50 bench posters ---------------------------------------
ONNX = str(CODE / "acra_medium_v7_best.onnx")
imgs = sorted((ROOT / "Kaggle/bench/data/test/images").iterdir())
assert len(imgs) == 50, len(imgs)


def rg_sets(lab):
    a, b = lab[..., 1], lab[..., 2]
    ch = np.hypot(a, b)
    red = (a > 15) & (ch > 20)
    green = (a < -15) & (ch > 20)
    return red, green


def machado_lab(img8, s):
    M = colour.matrix_cvd_Machado2009("Deuteranomaly", s)
    l = P._srgb_to_linear_f32(img8).reshape(-1, 3) @ M.T
    return to_lab(l).reshape(img8.shape)


rows = []
for s in (0.8, 1.0):
    for n_img, ip in enumerate(imgs):
        img = np.asarray(Image.open(ip).convert("RGB"))
        t0 = time.time()
        out, m = P.run_full_pipeline(img, s, "deutan", use_segmentation=True, seg_model=ONNX,
                                     seg_conf=0.45, seg_soft=8.0, max_proc_pixels=1_500_000)
        secs = time.time() - t0
        assert out.shape == img.shape and out.dtype == np.uint8
        repeat_same = None
        if n_img < 10:
            out2, m2 = P.run_full_pipeline(img, s, "deutan", use_segmentation=True, seg_model=ONNX,
                                           seg_conf=0.45, seg_soft=8.0, max_proc_pixels=1_500_000)
            repeat_same = bool(np.array_equal(out, out2)) and all(m.get(k) == m2.get(k) for k in (
                "n_conflicts_total", "n_conflicts_resolved", "de_improvement", "naturalness_preservation"))
        lab_o = P._linear_to_lab_f32(P._srgb_to_linear_f32(img))
        lab_c = P._linear_to_lab_f32(P._srgb_to_linear_f32(out))
        red, green = rg_sets(lab_o)
        keys = ("de_improvement", "de_before_mean", "de_after_mean", "conflict_resolution_rate",
                "n_conflicts_total", "n_conflicts_resolved", "naturalness_preservation",
                "pass_de_improvement", "pass_resolution_rate", "pass_naturalness", "already_accessible")
        rep = {k: m.get(k) for k in keys}
        r = {"img": ip.name, "severity": s, "secs": round(secs, 1),
             "repeat_identical": repeat_same, "n_red_px": int(red.sum()), "n_green_px": int(green.sum()), "reported": rep}
        n_tot = rep["n_conflicts_total"]
        r["ok_de_sum"] = abs(rep["de_improvement"] - (rep["de_after_mean"] - rep["de_before_mean"])) < 1e-6
        r["ok_counts"] = 0 <= rep["n_conflicts_resolved"] <= n_tot
        r["ok_rate"] = (rep["conflict_resolution_rate"] == 1.0) if n_tot == 0 else \
            abs(rep["conflict_resolution_rate"] - rep["n_conflicts_resolved"] / n_tot) < 1e-9
        r["ok_pass_nat"] = rep["pass_naturalness"] == (rep["naturalness_preservation"] < 12.0)
        r["ok_pass_rate"] = rep["pass_resolution_rate"] == (rep["conflict_resolution_rate"] > 0.80)
        dpx = skc.deltaE_ciede2000(lab_o.reshape(-1, 3), lab_c.reshape(-1, 3))
        ch = dpx > 1.0
        r["px_changed_pct"] = round(float(ch.mean() * 100), 2)
        r["px_mean_de00_changed"] = round(float(dpx[ch].mean()), 3) if ch.any() else 0.0
        r["px_p99_de00"] = round(float(np.percentile(dpx, 99)), 3)
        # colour change outside red/green pixels (should be small)
        other = ~(red | green)
        r["px_mean_de00_non_rg"] = round(float(dpx[other.reshape(-1)].mean()), 3) if other.any() else 0.0
        pb = [b for b in m.get("yolo_boxes", []) if b["class"] == "exclude-person"]
        if pb:
            mask = np.zeros(img.shape[:2], bool)
            for b in pb:
                mask[b["y1"]:b["y2"], b["x1"]:b["x2"]] = True
            r["person_px_max_rgb_change"] = int(np.abs(out[mask].astype(int) - img[mask].astype(int)).max())
        if red.sum() > 200 and green.sum() > 200:
            so, sc = machado_lab(img, s), machado_lab(out, s)

            def sep(L):
                return float(skc.deltaE_ciede2000(np.median(L[red], 0)[None], np.median(L[green], 0)[None])[0])
            r["indep_rg_sep_before"] = round(sep(so), 2)
            r["indep_rg_sep_after"] = round(sep(sc), 2)
            r["normal_rg_sep_before"] = round(sep(lab_o), 2)
            def own_lab(img8):
                return P._linear_to_lab_f32(P._srgb_to_linear_f32(
                    np.rint(simulate_cvd(P._srgb_to_linear_f32(img8), s, "deutan") * 255).astype(np.uint8)))
            r["own_rg_sep_before"] = round(sep(own_lab(img)), 2)
            r["own_rg_sep_after"] = round(sep(own_lab(out)), 2)
        rows.append(r)
        say(f"s={s} {ip.name[:36]:36s} {secs:5.1f}s conf={n_tot} res={rep['conflict_resolution_rate']:.2f} "
            f"nat={rep['naturalness_preservation']:.2f} pxnat={r['px_mean_de00_changed']} "
            f"chg%={r['px_changed_pct']} sep={r.get('indep_rg_sep_before')}->{r.get('indep_rg_sep_after')} "
            f"person={r.get('person_px_max_rgb_change')}")
        (OUT / "audit_rows.json").write_text(json.dumps(rows, indent=1, default=str))

# -- C: no-op checks -------------------------------------------------------------
g = np.tile(np.linspace(0, 255, 256).astype(np.uint8)[None, :, None], (64, 1, 3))
out_g, m_g = P.run_full_pipeline(g, 1.0, "deutan", use_segmentation=False)
REPORT["C_greyscale_max_change"] = int(np.abs(out_g.astype(int) - g.astype(int)).max())
REPORT["C_greyscale_conflicts"] = m_g.get("n_conflicts_total")
img0 = np.asarray(Image.open(imgs[0]).convert("RGB"))
out0, m0 = P.run_full_pipeline(img0, 0.0, "deutan", use_segmentation=False)
REPORT["C_severity0_max_change"] = int(np.abs(out0.astype(int) - img0.astype(int)).max())
REPORT["C_severity0_conflicts"] = m0.get("n_conflicts_total")
say("== C:", {k: v for k, v in REPORT.items() if k.startswith("C_")})
REPORT["rows"] = len(rows)
(OUT / "audit_report.json").write_text(json.dumps(REPORT, indent=1, default=str))
say("done")
