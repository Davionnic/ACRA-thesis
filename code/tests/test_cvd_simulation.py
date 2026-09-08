import numpy as np
import pytest
from pipeline.cvd_simulation import get_simulation_matrix, simulate_cvd


def test_white_point_preservation():
    """White [1, 1, 1] must map to [1, 1, 1] under all severities and CVD types."""
    for cvd in ("deutan", "protan"):
        for sev in (0.0, 0.5, 1.0):
            M = get_simulation_matrix(sev, cvd)
            white_sim = np.array([1.0, 1.0, 1.0]) @ M.T
            np.testing.assert_allclose(
                white_sim, [1.0, 1.0, 1.0], atol=1e-3,
                err_msg=f"White point not preserved for {cvd} at sev={sev}"
            )


def test_deutan_red_green_collapse():
    """Under full deuteranopia, Row 0 and Row 1 must be identical (R_sim == G_sim)."""
    M_d = get_simulation_matrix(1.0, "deutan")
    # Row 0 and Row 1 should match
    np.testing.assert_allclose(M_d[0], M_d[1], atol=1e-4)
    # Blue channel leakage into R or G must be zero
    assert abs(M_d[0, 2]) < 1e-4
    assert abs(M_d[1, 2]) < 1e-4


def test_protan_red_green_collapse():
    """Under full protanopia, Row 0 and Row 1 must be identical (R_sim == G_sim)."""
    M_p = get_simulation_matrix(1.0, "protan")
    # Row 0 and Row 1 should match
    np.testing.assert_allclose(M_p[0], M_p[1], atol=1e-4)
    # Blue channel leakage into R or G must be zero
    assert abs(M_p[0, 2]) < 1e-4
    assert abs(M_p[1, 2]) < 1e-4


def test_blue_channel_preservation():
    """Pure blue [0, 0, 1] should not leak into red/green or produce negative values."""
    for cvd in ("deutan", "protan"):
        M = get_simulation_matrix(1.0, cvd)
        blue_sim = np.array([0.0, 0.0, 1.0]) @ M.T
        assert blue_sim[0] >= -1e-4
        assert blue_sim[1] >= -1e-4
        assert np.isclose(blue_sim[2], 1.0, atol=1e-3)


def test_severity_interpolation():
    """Severity 0.0 must be the identity transform; 1.0 is full dichromacy."""
    for cvd in ("deutan", "protan"):
        M_0 = get_simulation_matrix(0.0, cvd)
        np.testing.assert_allclose(M_0, np.eye(3), atol=1e-6)

        M_half = get_simulation_matrix(0.5, cvd)
        M_full = get_simulation_matrix(1.0, cvd)
        np.testing.assert_allclose(M_half, 0.5 * np.eye(3) + 0.5 * M_full, atol=1e-6)


def test_pink_to_blue_shift_deutan():
    """Pink [1.0, 0.4, 0.7] must collapse red/green and retain blue as dominant."""
    M_d = get_simulation_matrix(1.0, "deutan")
    pink = np.array([1.0, 0.4, 0.7])
    pink_sim = pink @ M_d.T
    # R_sim and G_sim must match
    assert np.isclose(pink_sim[0], pink_sim[1], atol=1e-3)
    # Blue must be noticeably higher than R and G (blue shift)
    assert pink_sim[2] > pink_sim[0] + 0.05
