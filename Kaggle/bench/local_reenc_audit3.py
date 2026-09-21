# Third re-encoding audit, run after the Machado 2009 merge.
# Read-only: it changes nothing, it only measures. Live-site settings.
#
# Run it with a thread cap so the PC stays usable:
#   OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=4 python Kaggle/bench/local_reenc_audit3.py
#
# What is new versus audit 2: the simulation model changed from Brettel 1997 to
# Machado 2009, which is what the thesis specifies. Machado is a pure 3x3
# matrix, so the "metrics judge with a matrix while the user is shown a
# different two-half-plane model" gap that audit 2 measured should now be
# exactly zero. Section D checks that instead of assuming it.
import subprocess, sys, json, time, os
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
CODE = ROOT / "code"
sys.path.insert(0, str(CODE))
OUT = Path(os.environ.get("OUTD", ROOT / "Kaggle/out/reenc-audit3"))
OUT.mkdir(parents=True, exist_ok=True)
REPORT = {}


def say(*a):
    print(*a, flush=True)


def save():
    (OUT / "audit_report.json").write_text(json.dumps(REPORT, indent=1, default=str))


t = subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider"],
                   cwd=CODE, capture_output=True, text=True)
REPORT["pytest"] = (t.stdout + t.stderr).strip().splitlines()[-1:]
say("== pytest:", REPORT["pytest"])

import colour
import skimage.color as skc
from daltonlens import simulate
import pipeline as P
from pipeline.conflict import delta_e_ciede2000
from pipeline.cvd_simulation import (get_simulation_matrix, simulate_cvd,
                                     simulate_cvd_machado2009,
                                     simulate_cvd_brettel1997)

rng = np.random.default_rng(0)
srgb8 = rng.integers(0, 256, (1, 5000, 3), dtype=np.uint8)
lin = P._srgb_to_linear_f32(srgb8).reshape(-1, 3).astype(np.float64)


def to_lab(flat):
    return P._linear_to_lab_f32(np.clip(flat, 0, 1).astype(np.float32)
                                .reshape(1, -1, 3)).reshape(-1, 3)


# -- A colour difference + colour space (unchanged code, re-checked) -----------
lab1 = np.c_[rng.uniform(0, 100, 3000), rng.uniform(-90, 90, 3000), rng.uniform(-90, 90, 3000)]
lab2 = lab1 + rng.normal(0, 20, lab1.shape)
lab2[:, 0] = np.clip(lab2[:, 0], 0, 100)
ours = np.array([delta_e_ciede2000(a, b) for a, b in zip(lab1, lab2)])
REPORT["A1_ciede2000_max_err_vs_colour"] = float(np.max(np.abs(ours - colour.delta_E(lab1, lab2, method="CIE 2000"))))
REPORT["A1_ciede2000_max_err_vs_skimage"] = float(np.max(np.abs(ours - skc.deltaE_ciede2000(lab1, lab2))))
lab_ours = P._linear_to_lab_f32(P._srgb_to_linear_f32(srgb8)).reshape(-1, 3)
REPORT["A2_lab_vs_skimage_max_de00"] = float(skc.deltaE_ciede2000(lab_ours, skc.rgb2lab(srgb8).reshape(-1, 3)).max())
REPORT["A2_roundtrip_max_rgb_err"] = int(np.abs(
    np.rint(P._lab_to_srgb_f32(lab_ours.reshape(1, -1, 3)) * 255).reshape(-1, 3) - srgb8.reshape(-1, 3)).max())
say("== A:", {k: v for k, v in REPORT.items() if k.startswith("A")})
save()

# -- B the new Machado model vs the DaltonLens reference ----------------------
dl_mach = simulate.Simulator_Machado2009()
dl_brettel = simulate.Simulator_Brettel1997()
b = {}
for s in (0.2, 0.4, 0.5, 0.6, 0.8, 1.0):
    ours_img = np.rint(simulate_cvd(P._srgb_to_linear_f32(srgb8), s, "deutan") * 255).astype(np.uint8)
    ref = dl_mach.simulate_cvd(srgb8, simulate.Deficiency.DEUTAN, severity=s)
    d = skc.deltaE_ciede2000(skc.rgb2lab(ours_img).reshape(-1, 3), skc.rgb2lab(ref).reshape(-1, 3))
    # how far the OLD model (audit 2's Brettel) sits from the new one, so the
    # cost of the switch is a number rather than a claim
    dbr = skc.deltaE_ciede2000(to_lab(simulate_cvd_machado2009(lin, s, "deutan")),
                               to_lab(simulate_cvd_brettel1997(lin, s, "deutan")))
    b[str(s)] = {
        "vs_daltonlens_machado_median": round(float(np.median(d)), 4),
        "vs_daltonlens_machado_p95": round(float(np.percentile(d, 95)), 4),
        "vs_daltonlens_machado_max": round(float(d.max()), 4),
        "machado_vs_brettel_median": round(float(np.median(dbr)), 3),
        "machado_vs_brettel_p95": round(float(np.percentile(dbr, 95)), 3),
        # grey must stay grey: a CVD sim that tints neutrals is broken
        "grey_max_shift": float(np.abs(np.full((1, 3), 0.5) @ get_simulation_matrix(s, "deutan").T
                                       - np.full((1, 3), 0.5)).max()),
    }
REPORT["B_simulation"] = b
say("== B:", json.dumps(b, indent=1))
save()

# -- C severity interpolation is continuous -----------------------------------
# Machado ships matrices every 0.1 and the code blends between them. A jump at a
# step boundary would show as a kink here.
steps = np.arange(0.0, 1.001, 0.02)
prev, kinks, deltas = None, [], []
for s in steps:
    m = get_simulation_matrix(float(s), "deutan")
    if prev is not None:
        deltas.append(float(np.abs(m - prev).max()))
    prev = m
REPORT["C_interp_max_step"] = round(max(deltas), 5)
REPORT["C_interp_mean_step"] = round(float(np.mean(deltas)), 5)
REPORT["C_interp_ratio_max_over_mean"] = round(max(deltas) / float(np.mean(deltas)), 2)
REPORT["C_severity0_is_identity"] = bool(np.allclose(get_simulation_matrix(0.0, "deutan"), np.eye(3)))
say("== C:", {k: v for k, v in REPORT.items() if k.startswith("C_")})
save()

# -- D the metrics matrix IS the displayed model now --------------------------
# Audit 2 measured a 0.05-0.34 dE gap here because the metrics used a single
# matrix while the user saw the two-half-plane Brettel model. Machado is a pure
# matrix, so this should be exactly zero.
dgap = {}
for s in (0.2, 0.5, 0.8, 1.0):
    mat = lin @ get_simulation_matrix(s, "deutan").T
    full = simulate_cvd_machado2009(lin, s, "deutan")
    dgap[str(s)] = float(np.abs(mat - full).max())
REPORT["D_matrix_vs_full_max_abs"] = dgap
say("== D:", dgap)
save()

# -- E end to end, live settings ----------------------------------------------
ONNX = str(CODE / "acra_medium_v7_best.onnx")
imgs = sorted((ROOT / "Kaggle/bench/data/test/images").iterdir())
SEV_LIST, CONF, SOFT = (0.8, 1.0), 0.45, 8.0


def rg_sets(lab):
    a, bb = lab[..., 1], lab[..., 2]
    ch = np.hypot(a, bb)
    return (a > 15) & (ch > 20), (a < -15) & (ch > 20)


rows = []
for s in SEV_LIST:
    for n_img, ip in enumerate(imgs):
        img = np.asarray(Image.open(ip).convert("RGB"))
        t0 = time.time()
        out, m = P.run_full_pipeline(img, s, "deutan", use_segmentation=True, seg_model=ONNX,
                                     seg_conf=CONF, seg_soft=SOFT, max_proc_pixels=1_500_000)
        secs = time.time() - t0
        repeat_same = None
        if n_img < 10:
            out2, m2 = P.run_full_pipeline(img, s, "deutan", use_segmentation=True, seg_model=ONNX,
                                           seg_conf=CONF, seg_soft=SOFT, max_proc_pixels=1_500_000)
            repeat_same = bool(np.array_equal(out, out2)) and all(
                m.get(k) == m2.get(k) for k in ("n_conflicts_total", "n_conflicts_resolved",
                                                "de_improvement", "naturalness_preservation"))
        lab_o = P._linear_to_lab_f32(P._srgb_to_linear_f32(img))
        lab_c = P._linear_to_lab_f32(P._srgb_to_linear_f32(out))
        red, green = rg_sets(lab_o)
        keys = ("de_improvement", "de_before_mean", "de_after_mean", "conflict_resolution_rate",
                "n_conflicts_total", "n_conflicts_resolved", "naturalness_preservation",
                "pass_de_improvement", "pass_resolution_rate", "pass_naturalness", "already_accessible")
        rep = {k: m.get(k) for k in keys}
        n_tot = rep["n_conflicts_total"]
        r = {"img": ip.name, "severity": s, "secs": round(secs, 1), "repeat_identical": repeat_same,
             "n_red_px": int(red.sum()), "n_green_px": int(green.sum()), "reported": rep}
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
        r["px_identical"] = bool(np.array_equal(out, img))
        pb = [x for x in m.get("yolo_boxes", []) if x["class"] == "exclude-person"]
        if pb:
            mask = np.zeros(img.shape[:2], bool)
            for x in pb:
                mask[x["y1"]:x["y2"], x["x1"]:x["x2"]] = True
            r["person_px_max_rgb_change"] = int(np.abs(out[mask].astype(int) - img[mask].astype(int)).max())
        if red.sum() > 200 and green.sum() > 200:
            def sep(L):
                return float(skc.deltaE_ciede2000(np.median(L[red], 0)[None], np.median(L[green], 0)[None])[0])

            def dl_lab(img8):
                return skc.rgb2lab(dl_mach.simulate_cvd(img8, simulate.Deficiency.DEUTAN, severity=s))
            r["dl_sep_before"] = round(sep(dl_lab(img)), 2)
            r["dl_sep_after"] = round(sep(dl_lab(out)), 2)
            r["normal_sep_before"] = round(sep(lab_o), 2)
            r["normal_sep_after"] = round(sep(lab_c), 2)
        rows.append(r)
        say(f"s={s} {ip.name[:32]:32s} {secs:5.1f}s conf={n_tot} res={rep['conflict_resolution_rate']:.2f} "
            f"nat={rep['naturalness_preservation']:.2f} chg%={r['px_changed_pct']} "
            f"sep={r.get('dl_sep_before')}->{r.get('dl_sep_after')} person={r.get('person_px_max_rgb_change')}")
        (OUT / "audit_rows.json").write_text(json.dumps(rows, indent=1, default=str))

# -- F nothing-should-change checks -------------------------------------------
g = np.tile(np.linspace(0, 255, 256).astype(np.uint8)[None, :, None], (64, 1, 3))
out_g, m_g = P.run_full_pipeline(g, 1.0, "deutan", use_segmentation=False)
REPORT["F_greyscale_max_change"] = int(np.abs(out_g.astype(int) - g.astype(int)).max())
img0 = np.asarray(Image.open(imgs[0]).convert("RGB"))
out0, m0 = P.run_full_pipeline(img0, 0.0, "deutan", use_segmentation=False)
REPORT["F_severity0_max_change"] = int(np.abs(out0.astype(int) - img0.astype(int)).max())
REPORT["F_severity0_conflicts"] = m0.get("n_conflicts_total")
REPORT["rows"] = len(rows)
save()
say("== F:", {k: v for k, v in REPORT.items() if k.startswith("F_")})
say("done")
