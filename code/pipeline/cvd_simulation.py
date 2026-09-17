"""
cvd_simulation.py
-----------------
Gallo, Dave Andre A. - Track A, Stage 2

Simulates how a CVD user perceives an image.
Dichromat projection in LMS space in the style of Viénot, Brettel & Mollon
(1999), blended linearly with normal vision by severity.

NOT Machado et al. (2009), which an earlier version of this comment claimed.
Measured 18 Sep 2026 on 5000 random colours (Kaggle acra-reenc-audit-run):
median CIEDE2000 1.1 against Viénot 1999 full deuteranopia (daltonlens), but
5.0 against colour-science's Machado 2009 matrices at severity 1.0.

Pipeline:
    Linear RGB → LMS (HPE D65) → apply M_sim(s) → LMS_sim
    → Linear RGB → sRGB (reapply gamma)

Severity s ∈ [0, 1]:
    0 = normal vision (identity matrix)
    1 = full dichromacy
"""

import numpy as np


# ── Color space conversion matrices: Linear sRGB → CIE XYZ → LMS ────────────
# sRGB (D65) to CIE 1931 XYZ
M_SRGB_TO_XYZ = np.array([
    [0.4124564, 0.3575761, 0.1804375],
    [0.2126729, 0.7151522, 0.0721750],
    [0.0193339, 0.1191920, 0.9503041],
], dtype=np.float64)

# Hunt-Pointer-Estévez normalized D65 matrix: CIE XYZ → LMS
HPE_XYZ_TO_LMS = np.array([
    [ 0.4002,  0.7076, -0.0808],
    [-0.2263,  1.1653,  0.0457],
    [ 0.0000,  0.0000,  0.9182],
], dtype=np.float64)

# Composite Linear sRGB → LMS (T = M_HPE @ M_sRGB)
HPE_RGB_TO_LMS = HPE_XYZ_TO_LMS @ M_SRGB_TO_XYZ
HPE_LMS_TO_RGB = np.linalg.inv(HPE_RGB_TO_LMS)

# ── Full dichromacy matrices in LMS space ─────────────────────────────────────
# Protanopia: L-cone row derived from remaining M and S channels with white point preservation
PROTAN_MATRIX = np.array([
    [0.0, 1.05118294, -0.05116099],
    [0.0, 1.0,        0.0        ],
    [0.0, 0.0,        1.0        ],
], dtype=np.float64)

# Deuteranopia: M-cone row derived from remaining L and S channels with white point preservation
DEUTAN_MATRIX = np.array([
    [1.0,        0.0, 0.0       ],
    [0.9513092,  0.0, 0.04866992],
    [0.0,        0.0, 1.0       ],
], dtype=np.float64)

DEFICIENCY_MATRICES = {
    "protan":  PROTAN_MATRIX,
    "deutan":  DEUTAN_MATRIX,
}


def _linear_to_srgb(c: np.ndarray) -> np.ndarray:
    """Apply sRGB gamma (linear → display-ready sRGB)."""
    c = np.clip(c, 0.0, 1.0).astype(np.float32)
    return np.where(
        c <= 0.0031308,
        c * 12.92,
        1.055 * (c ** (1.0 / 2.4)) - 0.055
    ).astype(np.float32)


def simulate_cvd(
    image_linear: np.ndarray,
    severity: float,
    cvd_type: str
) -> np.ndarray:
    """
    Simulate CVD perception of a linear RGB image.

    Parameters
    ----------
    image_linear : np.ndarray
        Linear RGB image, shape (H, W, 3), float32, values in [0, 1].
        Must be gamma-corrected BEFORE this call (normalization.py output).
    severity : float
        CVD severity ∈ [0.0, 1.0].  0 = normal vision, 1 = full dichromacy.
    cvd_type : str
        'protan' or 'deutan'.

    Returns
    -------
    np.ndarray
        Simulated sRGB image, shape (H, W, 3), float32, values in [0, 1].
    """
    if cvd_type not in DEFICIENCY_MATRICES:
        raise ValueError(f"cvd_type must be 'protan' or 'deutan', got: {cvd_type!r}")

    severity = float(np.clip(severity, 0.0, 1.0))
    M_deficiency = DEFICIENCY_MATRICES[cvd_type]

    # Severity-interpolated simulation matrix: M_sim(s) = (1-s)·I + s·M_deficiency
    M_sim = (1.0 - severity) * np.eye(3) + severity * M_deficiency

    # Full transform: Linear RGB → LMS → LMS_sim → Linear RGB
    # Combined matrix: HPE_LMS_TO_RGB @ M_sim @ HPE_RGB_TO_LMS
    M_full = HPE_LMS_TO_RGB @ M_sim @ HPE_RGB_TO_LMS

    # Apply to image
    h, w, _ = image_linear.shape
    img_flat = image_linear.reshape(-1, 3).astype(np.float64)
    sim_flat = img_flat @ M_full.T   # (N, 3) @ (3, 3)^T

    sim_linear = np.clip(sim_flat.reshape(h, w, 3), 0.0, 1.0).astype(np.float32)

    # Linear RGB → sRGB (reapply gamma)
    sim_srgb = _linear_to_srgb(sim_linear)
    return sim_srgb


def get_simulation_matrix(severity: float, cvd_type: str) -> np.ndarray:
    """
    Return the combined Linear RGB → simulated Linear RGB matrix.
    Useful for direct matrix application without image reshaping.
    """
    if cvd_type not in DEFICIENCY_MATRICES:
        raise ValueError(f"cvd_type must be 'protan' or 'deutan'")
    severity = float(np.clip(severity, 0.0, 1.0))
    M_deficiency = DEFICIENCY_MATRICES[cvd_type]
    M_sim = (1.0 - severity) * np.eye(3) + severity * M_deficiency
    return HPE_LMS_TO_RGB @ M_sim @ HPE_RGB_TO_LMS
