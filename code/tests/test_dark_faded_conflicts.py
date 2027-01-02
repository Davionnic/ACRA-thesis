"""
test_dark_faded_conflicts.py
-----------------------------
Regression test suite verifying that luminance-scaled thresholds correctly
detect and resolve color conflicts in dark and faded color pairs under CVD
simulation, while strictly preserving neutral black text, white paper, and grays.
"""

import numpy as np
import pytest
from pipeline.__init__ import _linear_to_lab_f32, _srgb_to_linear_f32
from pipeline.conflict import delta_e_ciede2000, detect_conflicts
from pipeline.cvd_simulation import get_simulation_matrix
from pipeline.reencoding import _simulate_lab_center, reencode, _is_neutral


def _srgb_to_lab(rgb: list) -> np.ndarray:
    u = np.array([[rgb]], dtype=np.uint8)
    return _linear_to_lab_f32(_srgb_to_linear_f32(u))[0, 0]


def test_neutral_text_and_paper_protected():
    """Black text and white paper must never be flagged as conflicts and never moved."""
    sim_m = get_simulation_matrix(1.0, "deutan")
    black_text = _srgb_to_lab([10, 10, 10])
    white_paper = _srgb_to_lab([245, 245, 245])
    gray = _srgb_to_lab([128, 128, 128])

    centers = np.array([black_text, white_paper, gray])
    assert _is_neutral(black_text), "Black text should be identified as neutral"
    assert _is_neutral(white_paper), "White paper should be identified as neutral"
    assert _is_neutral(gray), "Gray should be identified as neutral"

    sim_c = _simulate_lab_center(centers, sim_m)
    conflicts = detect_conflicts(centers, sim_c, "deutan")
    assert len(conflicts) == 0, f"Expected 0 conflicts for neutral elements, got {conflicts}"

    reenc = reencode(centers, conflicts, 1.0, "deutan")
    np.testing.assert_allclose(centers, reenc, atol=1e-5, err_msg="Neutrals must not move")


@pytest.mark.parametrize("cvd_type", ["deutan", "protan"])
def test_dark_saturated_red_green_detected_and_resolved(cvd_type):
    """Very dark saturated red and green (rgb ~25) must be detected and resolved."""
    sim_m = get_simulation_matrix(1.0, cvd_type)
    dark_red = _srgb_to_lab([25, 8, 8])
    dark_green = _srgb_to_lab([8, 25, 8])

    centers = np.array([dark_red, dark_green])
    assert not _is_neutral(dark_red), "Dark red should not be classified as neutral ink"
    assert not _is_neutral(dark_green), "Dark green should not be classified as neutral ink"

    sim_c = _simulate_lab_center(centers, sim_m)
    de_sim_before = delta_e_ciede2000(sim_c[0], sim_c[1])
    assert de_sim_before < 10.0, f"Simulated difference should be small (collapse), got {de_sim_before}"

    conflicts = detect_conflicts(centers, sim_c, cvd_type)
    assert (0, 1) in conflicts or (1, 0) in conflicts, f"Dark red/green must be flagged as conflict, got {conflicts}"

    reenc = reencode(centers, conflicts, 1.0, cvd_type)
    sim_reenc = _simulate_lab_center(reenc, sim_m)
    de_sim_after = delta_e_ciede2000(sim_reenc[0], sim_reenc[1])
    assert de_sim_after > 15.0, f"Simulated difference after re-encoding must exceed 15.0, got {de_sim_after}"


@pytest.mark.parametrize("cvd_type", ["deutan", "protan"])
def test_faded_pastel_pink_mint_detected_and_resolved(cvd_type):
    """Pastel pink and mint green must be detected as conflict and resolved."""
    sim_m = get_simulation_matrix(1.0, cvd_type)
    pastel_pink = _srgb_to_lab([255, 190, 200])
    mint_green = _srgb_to_lab([190, 255, 200])

    centers = np.array([pastel_pink, mint_green])
    sim_c = _simulate_lab_center(centers, sim_m)
    conflicts = detect_conflicts(centers, sim_c, cvd_type)
    assert (0, 1) in conflicts or (1, 0) in conflicts, f"Pastel pink/mint must be flagged as conflict, got {conflicts}"

    reenc = reencode(centers, conflicts, 1.0, cvd_type)
    sim_reenc = _simulate_lab_center(reenc, sim_m)
    de_sim_after = delta_e_ciede2000(sim_reenc[0], sim_reenc[1])
    assert de_sim_after > 15.0, f"Simulated difference after re-encoding must exceed 15.0, got {de_sim_after}"


def test_metrics_retains_dark_rg_pair_when_high_chroma_pair_present():
    """Low-chroma dark RG conflict must stay in after_pairs even if another pair is bright."""
    from pipeline.metrics import compute_metrics

    sim_m = get_simulation_matrix(1.0, "deutan")
    dark_red = _srgb_to_lab([25, 8, 8])
    dark_green = _srgb_to_lab([8, 25, 8])
    bright_a_orig = np.array([60.0, 45.0, 20.0], dtype=np.float64)
    bright_b_orig = np.array([85.0, -40.0, 20.0], dtype=np.float64)
    bright_a_corr = np.array([60.0, 45.0, 20.0], dtype=np.float64)
    bright_b_corr = np.array([60.0, -40.0, 20.0], dtype=np.float64)

    centers_orig = np.array([dark_red, dark_green, bright_a_orig, bright_b_orig], dtype=np.float64)
    centers_corr = np.array([dark_red, dark_green, bright_a_corr, bright_b_corr], dtype=np.float64)
    sim_orig = _simulate_lab_center(centers_orig, sim_m)
    img = np.zeros((20, 20, 3), dtype=np.float64)
    m = compute_metrics(
        img, img, 1.0, "deutan",
        centers_orig=centers_orig,
        centers_sim=sim_orig,
        centers_corr=centers_corr,
        cluster_weights=np.array([0.25, 0.25, 0.25, 0.25]),
    )
    assert [0, 1] in m["conflict_diagnostics"]["after_pairs"]
    assert m["conflict_resolution_rate"] == 0.0


def test_detect_conflicts_does_not_prune_near_neutral_ciede2000_pair():
    centers = np.array([[20.0, 5.5, 2.0], [20.0, -5.5, 2.0]], dtype=np.float64)
    sim = _simulate_lab_center(centers, get_simulation_matrix(1.0, "deutan"))
    conflicts = detect_conflicts(centers, sim, "deutan", use_fast=False)
    assert (0, 1) in conflicts or (1, 0) in conflicts

