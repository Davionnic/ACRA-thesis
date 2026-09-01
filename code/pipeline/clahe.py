"""Minimal CLAHE on CIELAB L* — gentle preprocessing before CVD simulation."""
from __future__ import annotations

import numpy as np
from typing import Tuple


def apply_clahe_lab(
    lab: np.ndarray,
    clip_limit: float = 1.2,
    tile_grid: Tuple[int, int] = (16, 16),
    strength: float = 0.25,
    n_bins: int = 128,
) -> np.ndarray:
    """
    Apply a light CLAHE pass on L* and blend back toward the original.

    ``strength`` keeps the effect subtle so clustering/conflict metrics stay stable.
    a* and b* are unchanged.
    """
    orig_l = lab[..., 0].astype(np.float32)
    clahe_l = _clahe_l(orig_l, clip_limit, tile_grid, n_bins)
    out = lab.astype(np.float32, copy=True)
    out[..., 0] = (1.0 - strength) * orig_l + strength * clahe_l
    return out


def _clahe_l(
    channel: np.ndarray,
    clip_limit: float,
    tile_grid: Tuple[int, int],
    n_bins: int,
) -> np.ndarray:
    h, w = channel.shape
    gy, gx = tile_grid
    tile_h = max(1, int(np.ceil(h / gy)))
    tile_w = max(1, int(np.ceil(w / gx)))
    out = np.empty_like(channel, dtype=np.float32)

    for ty in range(gy):
        y0 = min(ty * tile_h, h)
        y1 = min((ty + 1) * tile_h, h)
        if y0 >= y1:
            continue
        for tx in range(gx):
            x0 = min(tx * tile_w, w)
            x1 = min((tx + 1) * tile_w, w)
            if x0 >= x1:
                continue
            tile = channel[y0:y1, x0:x1]
            lut = _tile_lut(tile, clip_limit, n_bins)
            vals = np.clip(tile, 0.0, 100.0)
            idx = vals / 100.0 * (n_bins - 1)
            b0 = np.clip(np.floor(idx).astype(np.int32), 0, n_bins - 2)
            frac = (idx - b0).astype(np.float32)
            out[y0:y1, x0:x1] = lut[b0] * (1.0 - frac) + lut[b0 + 1] * frac

    return out


def _tile_lut(tile: np.ndarray, clip_limit: float, n_bins: int) -> np.ndarray:
    vals = np.clip(tile.ravel(), 0.0, 100.0)
    if vals.size == 0:
        return np.linspace(0.0, 100.0, n_bins, dtype=np.float32)

    bin_idx = np.minimum((vals / 100.0 * (n_bins - 1)).astype(np.int32), n_bins - 1)
    hist = np.bincount(bin_idx, minlength=n_bins).astype(np.float64)
    n_pixels = float(hist.sum())
    if n_pixels <= 0.0:
        return np.linspace(0.0, 100.0, n_bins, dtype=np.float32)

    clip_threshold = max(1.0, clip_limit * (n_pixels / n_bins))
    excess = np.maximum(hist - clip_threshold, 0.0)
    hist = np.minimum(hist, clip_threshold)
    hist += excess.sum() / n_bins

    cdf = np.cumsum(hist)
    if cdf[-1] <= 0.0:
        return np.linspace(0.0, 100.0, n_bins, dtype=np.float32)

    cdf /= cdf[-1]
    centers = np.linspace(0.0, 100.0, n_bins, dtype=np.float64)
    return np.interp(np.linspace(0.0, 1.0, n_bins), cdf, centers).astype(np.float32)
