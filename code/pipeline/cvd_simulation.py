"""
cvd_simulation.py
-----------------
Physiologically accurate Color Vision Deficiency (CVD) simulation based on
the state-of-the-art implementations in DaltonLens:
https://github.com/DaltonLens/DaltonLens-Python
https://daltonlens.org/understanding-cvd-simulation/

Models Implemented:
1. Brettel, Viénot & Mollon (1997) - GOLD STANDARD REFERENCE
   Computerized simulation of color appearance for dichromats.
   Divides the LMS color space into two half-planes anchored at 475 nm (blue)
   and 575 nm (yellow), meeting along the neutral (white) axis and passing
   through the confusion axis. For Deutans (M-cone loss/deficiency), the M cone
   coordinate is projected onto Plane 1 or Plane 2 depending on which side of
   the separation plane the color lies.
   Severity interpolation (Flatla & Gutwin, DaltonLens):
     C_sim(s) = (1 - s) * C_orig + s * C_brettel

2. Viénot, Brettel & Mollon (1999) - SINGLE-MATRIX FAST PATH
   Digital video colourmaps for checking the legibility of displays by dichromats.
   Exact single-projection-plane simplification adapted to modern sRGB displays
   using Smith & Pokorny (1975) fundamentals. Provides the 3x3 matrix for SVG
   feColorMatrix filters and linear color space operations with zero blue leakage.

Fundamentals:
  Smith & Pokorny (1975) cone fundamentals adapted to sRGB/Rec.709 displays
  with strict white point preservation ([1, 1, 1] -> [1, 1, 1]).
"""

import numpy as np
from typing import Optional, Union


# ── Smith & Pokorny (1975) LMS Color Model adapted to sRGB (BT.709) ─────────
# Recommended by DaltonLens for CVD simulation on standard digital displays.
LMS_FROM_LINEAR_RGB = np.array([
    [0.17885956, 0.43997117, 0.03596577],
    [0.03380394, 0.27515242, 0.03620635],
    [0.00031087, 0.00191661, 0.01528089],
], dtype=np.float64)

LINEAR_RGB_FROM_LMS = np.array([
    [  8.00532950, -12.88195628,  11.68065329],
    [ -0.97821211,   5.26945022, -10.18300682],
    [ -0.04016557,  -0.39885551,  66.48079320],
], dtype=np.float64)


# ── Brettel et al. (1997) Two-Half-Plane Parameters ──────────────────────────
# Precomputed using DaltonLens with sRGB Smith-Pokorny 1975 fundamentals,
# 475 nm and 575 nm monochromatic anchors, and RGB white point preservation.
BRETTEL_PARAMS = {
    "deutan": {
        "lms_index": 1,  # Projects M cone
        # Normal of the separation plane going through the neutral diagonal
        "n_sep": np.array([-0.01750837, 0.0, 0.6547965], dtype=np.float64),
        # Plane 1 projection row (dot(LMS, n_sep) >= 0)
        "h1": np.array([0.46165083, 0.0, 2.44884919], dtype=np.float64),
        # Plane 2 projection row (dot(LMS, n_sep) < 0)
        "h2": np.array([0.45788735, 0.0, 2.58959961], dtype=np.float64),
    },
    "protan": {
        "lms_index": 0,  # Projects L cone
        "n_sep": np.array([0.0, 0.01750837, -0.34516271], dtype=np.float64),
        "h1": np.array([0.0, 2.18394328, -5.65553865], dtype=np.float64),
        "h2": np.array([0.0, 2.16613931, -5.30454850], dtype=np.float64),
    },
}


# ── Brettel et al. (1997) Full Dichromacy Linear RGB Matrices ────────────────
# Derived from DaltonLens-Python Simulator_Brettel1997 (sRGB Smith-Pokorny 1975).
# Exactly preserves white point [1, 1, 1] and aligns single-matrix operations
# with the reference output of DaltonLens website.
BRETTEL_MATRICES = {
    "deutan": np.array([
        [ 0.36604,  0.87647, -0.24251],
        [ 0.25933,  0.64147,  0.09920],
        [-0.01963,  0.02714,  0.99249],
    ], dtype=np.float64),
    "protan": np.array([
        [ 0.14312,  1.18474, -0.32786],
        [ 0.10471,  0.85523,  0.04006],
        [ 0.00430, -0.00594,  1.00164],
    ], dtype=np.float64),
}

# ── Viénot et al. (1999) Single-Matrix Projection in Linear RGB ──────────────
# Single-plane simplification from DaltonLens (Simulator_Vienot1999 with SmithPokorny75).
VIENOT_MATRICES = {
    "deutan": np.array([
        [ 0.29031,  0.70969,  0.00000],
        [ 0.29031,  0.70969,  0.00000],
        [-0.02197,  0.02197,  1.00000],
    ], dtype=np.float64),
    "protan": np.array([
        [ 0.10889,  0.89111,  0.00000],
        [ 0.10889,  0.89111,  0.00000],
        [ 0.00447, -0.00447,  1.00000],
    ], dtype=np.float64),
}


def _linear_to_srgb(c: np.ndarray) -> np.ndarray:
    """Apply standard sRGB gamma electro-optical transfer function."""
    c = np.clip(c, 0.0, 1.0).astype(np.float32)
    return np.where(
        c <= 0.0031308,
        c * 12.92,
        1.055 * (c ** (1.0 / 2.4)) - 0.055
    ).astype(np.float32)


def simulate_cvd_brettel1997(
    image_linear: np.ndarray,
    severity: float = 1.0,
    cvd_type: str = "deutan",
) -> np.ndarray:
    """
    Simulate CVD perception using Brettel et al. (1997) two-half-plane projection.
    This is the most scientifically accurate dichromacy/anomalous-trichromacy model.

    Parameters
    ----------
    image_linear : np.ndarray
        Linear RGB image (shape (H, W, 3) or (N, 3)), float32/float64, in [0, 1].
    severity : float
        CVD severity in [0.0, 1.0]. 0 = normal vision, 1 = complete dichromacy.
    cvd_type : str
        'deutan' or 'protan'.

    Returns
    -------
    np.ndarray
        Simulated linear RGB image with the same shape.
    """
    if cvd_type not in BRETTEL_PARAMS:
        raise ValueError(f"cvd_type must be 'deutan' or 'protan', got: {cvd_type!r}")

    severity = float(np.clip(severity, 0.0, 1.0))
    if severity <= 0.0:
        return image_linear.copy().astype(np.float32)

    orig_shape = image_linear.shape
    flat = image_linear.reshape(-1, 3).astype(np.float64)

    # 1. Linear RGB -> LMS (Smith-Pokorny 1975)
    lms = flat @ LMS_FROM_LINEAR_RGB.T

    # 2. Select projection half-plane based on separation normal
    params = BRETTEL_PARAMS[cvd_type]
    idx = params["lms_index"]
    n_sep = params["n_sep"]
    h1 = params["h1"]
    h2 = params["h2"]

    mask_h2 = (lms @ n_sep) < 0.0

    lms_sim = lms.copy()
    lms_sim[~mask_h2, idx] = lms[~mask_h2] @ h1
    lms_sim[mask_h2, idx] = lms[mask_h2] @ h2

    # 3. LMS -> Linear RGB
    dichromat = lms_sim @ LINEAR_RGB_FROM_LMS.T

    # 4. Severity interpolation (anomalous trichromacy)
    if severity < 0.99999:
        sim_linear = (1.0 - severity) * flat + severity * dichromat
    else:
        sim_linear = dichromat

    return sim_linear.reshape(orig_shape).astype(np.float32)


def simulate_cvd_vienot1999(
    image_linear: np.ndarray,
    severity: float = 1.0,
    cvd_type: str = "deutan",
) -> np.ndarray:
    """
    Simulate CVD perception using Viénot et al. (1999) single-plane projection.
    Equivalent to applying get_simulation_matrix(severity, cvd_type).
    """
    sim_matrix = get_simulation_matrix(severity, cvd_type)
    orig_shape = image_linear.shape
    flat = image_linear.reshape(-1, 3).astype(np.float64)
    sim_linear = flat @ sim_matrix.T
    return sim_linear.reshape(orig_shape).astype(np.float32)


def simulate_cvd(
    image_linear: np.ndarray,
    severity: float,
    cvd_type: str,
    method: str = "brettel1997",
) -> np.ndarray:
    """
    Simulate CVD perception of a linear RGB image and return a display-ready sRGB image.

    Parameters
    ----------
    image_linear : np.ndarray
        Linear RGB image, shape (H, W, 3), float32, values in [0, 1].
    severity : float
        CVD severity in [0.0, 1.0]. 0 = normal vision, 1 = full dichromacy.
    cvd_type : str
        'protan' or 'deutan'.
    method : str
        'brettel1997' (most accurate, default) or 'vienot1999'.

    Returns
    -------
    np.ndarray
        Simulated sRGB image, shape (H, W, 3), float32, values in [0, 1].
    """
    if method == "brettel1997":
        sim_linear = simulate_cvd_brettel1997(image_linear, severity, cvd_type)
    elif method == "vienot1999":
        sim_linear = simulate_cvd_vienot1999(image_linear, severity, cvd_type)
    else:
        raise ValueError(f"Unknown simulation method: {method!r}. Choose 'brettel1997' or 'vienot1999'.")

    sim_linear = np.clip(sim_linear, 0.0, 1.0).astype(np.float32)
    return _linear_to_srgb(sim_linear)


def get_simulation_matrix(severity: float, cvd_type: str, model: str = "brettel1997") -> np.ndarray:
    """
    Return the combined Linear RGB → simulated Linear RGB 3x3 matrix.
    Defaults to Brettel et al. (1997) model (matching DaltonLens reference output).
    """
    matrices = VIENOT_MATRICES if model == "vienot1999" else BRETTEL_MATRICES

    if cvd_type not in matrices:
        raise ValueError(f"cvd_type must be 'protan' or 'deutan', got: {cvd_type!r}")

    severity = float(np.clip(severity, 0.0, 1.0))
    m_dichromat = matrices[cvd_type]
    return (1.0 - severity) * np.eye(3, dtype=np.float64) + severity * m_dichromat
