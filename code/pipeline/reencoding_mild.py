"""
Milder dynamic re-encoding (default pipeline path).

Today's mixer stays in reencoding.py as reencode / enforce_rg_separation.
Set ACRA_LEGACY_REENCODING=1 (or run_full_pipeline(use_legacy_reencoding=True))
to use that path. This module only nudges L* enough to stop a CVD collapse.
"""
from typing import List, Optional, Tuple

import numpy as np

from .conflict import delta_e_cie76, delta_e_ciede2000
from .cvd_simulation import get_simulation_matrix
from .reencoding import (
    ORTHOGONAL_DIRECTIONS,
    _candidate_center,
    _chroma,
    _classify_pair,
    _clipping_penalty,
    _effective_target_gap,
    _green_strength,
    _is_green,
    _is_neutral,
    _is_red,
    _red_strength,
    _simulate_lab_center,
    enforce_rg_separation,
    reencode,
)

MILD_MAX_DELTA_L = 12.0
MILD_GAP_CAP = 14.0
MILD_POLARITY = 1.0
MILD_CHROMA_RETAIN = 0.45
MILD_RESCAN_PASSES = 2


def _classify_pair_mild(centers: np.ndarray, ci: int, cj: int) -> Tuple[int, int, bool]:
    """Keep the already-lighter side lighter as soon as |dL| >= 1."""
    c1_red, c1_green = _is_red(centers[ci]), _is_green(centers[ci])
    c2_red, c2_green = _is_red(centers[cj]), _is_green(centers[cj])
    is_rg_pair = (c1_red and c2_green) or (c1_green and c2_red)

    l_diff = float(centers[ci][0]) - float(centers[cj][0])
    if abs(l_diff) >= MILD_POLARITY:
        if l_diff < 0:
            return ci, cj, is_rg_pair
        return cj, ci, is_rg_pair

    # True tie: split later; still tag the pair type. Prefer existing L order.
    if centers[ci][0] <= centers[cj][0]:
        return ci, cj, is_rg_pair
    return cj, ci, is_rg_pair


def reencode_mild(
    centers: np.ndarray,
    conflict_pairs: List[Tuple[int, int]],
    severity: float,
    cvd_type: str,
    use_fast: bool = False,
    target_de: float = 24.0,
    target_rg_l_gap: float = 30.0,
    allow_chroma_shift: bool = True,
    max_delta_l: float = 38.0,
    max_delta_chroma: float = 10.0,
    refinement_passes: int = 2,
    cluster_labels: Optional[List[str]] = None,
    pinned_indices: Optional[set] = None,
) -> np.ndarray:
    """Same search as reencode, but polarity at 1 L* and a 12-point cap."""
    original_centers = centers.copy().astype(np.float64)
    modified_centers = original_centers.copy()
    if not conflict_pairs:
        return modified_centers

    sim_matrix = get_simulation_matrix(severity, cvd_type)
    delta_e_fn = delta_e_cie76 if use_fast else delta_e_ciede2000
    l_cap = min(float(max_delta_l), MILD_MAX_DELTA_L)

    protected = np.array([_is_neutral(c) for c in original_centers], dtype=bool)
    if cluster_labels is not None:
        for idx, lbl in enumerate(cluster_labels):
            if idx < len(protected):
                nl = lbl.lower()
                if idx == 0 or "person" in nl or "exclude" in nl or "paper" in nl or "background" in nl or ("text" in nl and _is_neutral(original_centers[idx])):
                    protected[idx] = True
    if pinned_indices is not None:
        for idx in pinned_indices:
            if idx < len(protected):
                protected[idx] = True

    effective_base_gap = min(
        _effective_target_gap(severity, cvd_type, target_rg_l_gap),
        MILD_GAP_CAP,
    )

    dark_steps = np.array([0.0, -3.0, -6.0, -9.0, -12.0])
    light_steps = np.array([0.0, 3.0, 6.0, 9.0, 12.0])
    neutral_chroma = [1.0]
    red_chroma = [1.0, 1.08] if allow_chroma_shift else neutral_chroma
    green_chroma = [1.0, 1.06] if allow_chroma_shift else neutral_chroma
    other_chroma = [1.0, 1.06] if allow_chroma_shift else neutral_chroma
    ortho_dir = ORTHOGONAL_DIRECTIONS.get(cvd_type) if (allow_chroma_shift and cvd_type in ORTHOGONAL_DIRECTIONS) else None
    ortho_steps = np.array([0.0, 1.0, -1.0]) if ortho_dir is not None else np.array([0.0])

    def _pair_is_flagged(ci: int, cj: int) -> bool:
        if protected[ci] and protected[cj]:
            return False
        sim_i = _simulate_lab_center(modified_centers[ci], sim_matrix)
        sim_j = _simulate_lab_center(modified_centers[cj], sim_matrix)
        de_sim = delta_e_fn(sim_i, sim_j)
        _, _, is_rg = _classify_pair_mild(original_centers, ci, cj)
        pair_thresh = 20.0 if is_rg else 18.0
        l_thresh = 14.0 if is_rg else 12.0
        if de_sim >= pair_thresh or abs(float(sim_i[0]) - float(sim_j[0])) >= l_thresh:
            return False
        return True

    for _pass in range(max(1, refinement_passes)):
        changed = False
        for ci, cj in conflict_pairs:
            if not _pair_is_flagged(ci, cj):
                continue
            dark_idx, light_idx, is_rg_pair = _classify_pair_mild(original_centers, ci, cj)
            if protected[dark_idx] and protected[light_idx]:
                continue

            orig_dark_l = float(original_centers[dark_idx][0])
            orig_light_l = float(original_centers[light_idx][0])
            dark_is_red = _is_red(original_centers[dark_idx])
            dark_is_green = _is_green(original_centers[dark_idx])
            light_is_green = _is_green(original_centers[light_idx])

            if is_rg_pair:
                red_c = original_centers[dark_idx] if dark_is_red else original_centers[light_idx]
                green_c = original_centers[dark_idx] if dark_is_green else original_centers[light_idx]
                rg_gap_target = min(
                    effective_base_gap + 2.0 * min(_red_strength(red_c), _green_strength(green_c)),
                    MILD_GAP_CAP,
                )
                pair_dark_steps = dark_steps
                pair_light_steps = light_steps
                dark_chroma_options = red_chroma if dark_is_red else green_chroma
                light_chroma_options = green_chroma if light_is_green else red_chroma
            else:
                rg_gap_target = min(effective_base_gap, MILD_GAP_CAP)
                pair_dark_steps = dark_steps
                pair_light_steps = light_steps
                dark_chroma_options = other_chroma
                light_chroma_options = other_chroma

            dark_l_budget = light_l_budget = l_cap
            dark_base = modified_centers[dark_idx]
            light_base = modified_centers[light_idx]
            if protected[dark_idx]:
                pair_dark_steps = np.array([0.0])
                dark_chroma_options = neutral_chroma
                dark_l_budget = 0.0
            if protected[light_idx]:
                pair_light_steps = np.array([0.0])
                light_chroma_options = neutral_chroma
                light_l_budget = 0.0

            best_score = -np.inf
            best_dark = dark_base.copy()
            best_light = light_base.copy()

            for dl_dark in pair_dark_steps:
                for dl_light in pair_light_steps:
                    for c_dark in dark_chroma_options:
                        for c_light in light_chroma_options:
                            for o_step in ortho_steps:
                                cand_dark = _candidate_center(
                                    dark_base, dl_dark, c_dark, max_delta_chroma,
                                    ortho_dir=ortho_dir, ortho_step=-o_step,
                                )
                                cand_light = _candidate_center(
                                    light_base, dl_light, c_light, max_delta_chroma,
                                    ortho_dir=ortho_dir, ortho_step=o_step,
                                )
                                if abs(float(cand_dark[0]) - orig_dark_l) > dark_l_budget:
                                    continue
                                if abs(float(cand_light[0]) - orig_light_l) > light_l_budget:
                                    continue
                                # Split the work: reject one-sided 12-point slams when both can move.
                                if dark_l_budget > 0 and light_l_budget > 0:
                                    if abs(dl_dark) > 9.0 and abs(dl_light) < 1e-6:
                                        continue
                                    if abs(dl_light) > 9.0 and abs(dl_dark) < 1e-6:
                                        continue

                                sim_dark = _simulate_lab_center(cand_dark, sim_matrix)
                                sim_light = _simulate_lab_center(cand_light, sim_matrix)
                                de_sim = delta_e_fn(sim_dark, sim_light)
                                l_gap = float(cand_light[0] - cand_dark[0])
                                mean_drift = 0.5 * (
                                    delta_e_fn(original_centers[dark_idx], cand_dark)
                                    + delta_e_fn(original_centers[light_idx], cand_light)
                                )

                                score = 0.0
                                score += min(de_sim, target_de + 8.0) * 20.0
                                if is_rg_pair and l_gap < 0.0:
                                    score -= 400.0
                                if de_sim >= 20.0:
                                    score += 160.0
                                    score -= max(0.0, l_gap - rg_gap_target) * 6.0
                                else:
                                    score += min(max(l_gap, 0.0), rg_gap_target) * 6.0
                                    score -= max(0.0, 20.0 - de_sim) * 40.0
                                score -= max(0.0, mean_drift - 12.0) * 8.0
                                score -= _clipping_penalty(cand_dark) * 8.0
                                score -= _clipping_penalty(cand_light) * 8.0
                                if score > best_score:
                                    best_score = score
                                    best_dark = cand_dark
                                    best_light = cand_light

            if (
                delta_e_fn(modified_centers[dark_idx], best_dark) > 1e-6
                or delta_e_fn(modified_centers[light_idx], best_light) > 1e-6
            ):
                changed = True
            modified_centers[dark_idx] = best_dark
            modified_centers[light_idx] = best_light
        if not changed:
            break
    return modified_centers


def enforce_rg_separation_mild(
    centers: np.ndarray,
    target_gap: Optional[float] = None,
    l_min: float = 5.0,
    l_max: float = 95.0,
    conflict_pairs: Optional[List[Tuple[int, int]]] = None,
    cluster_labels: Optional[List[str]] = None,
    pinned_indices: Optional[set] = None,
    severity: float = 1.0,
    cvd_type: str = "deutan",
    original_centers: Optional[np.ndarray] = None,
    max_delta_l: Optional[float] = None,
) -> np.ndarray:
    """Safety net with a 14-point gap cap and 12-point per-color cap."""
    if target_gap is None:
        target_gap = _effective_target_gap(severity, cvd_type, base_target=30.0)
    target_gap = min(float(target_gap), MILD_GAP_CAP)
    cap = MILD_MAX_DELTA_L if max_delta_l is None else min(float(max_delta_l), MILD_MAX_DELTA_L)
    return enforce_rg_separation(
        centers,
        target_gap=target_gap,
        l_min=l_min,
        l_max=l_max,
        conflict_pairs=conflict_pairs,
        cluster_labels=cluster_labels,
        pinned_indices=pinned_indices,
        severity=severity,
        cvd_type=cvd_type,
        original_centers=original_centers,
        max_delta_l=cap,
    )


def rescan_and_reencode_mild(
    original_centers,
    modified_centers,
    severity,
    cvd_type,
    *,
    use_fast=False,
    cluster_labels=None,
    pinned_indices=None,
    cluster_weights=None,
    conflict_max_clusters=None,
    already_seen=None,
    **reencode_kwargs,
):
    """Re-detect conflicts on the whole image after a mix; re-encode leftovers."""
    import numpy as np
    from .conflict import detect_conflicts
    from .reencoding import _simulate_lab_center
    from .cvd_simulation import get_simulation_matrix

    sim_matrix = get_simulation_matrix(severity, cvd_type)
    seen = set(tuple(sorted(p)) for p in (already_seen or []))
    found_all = []
    modified_centers = np.asarray(modified_centers, dtype=np.float64).copy()

    for _ in range(MILD_RESCAN_PASSES):
        sim_after = _simulate_lab_center(modified_centers, sim_matrix)
        found = detect_conflicts(
            original_centers,
            sim_after,
            cvd_type,
            use_fast=use_fast,
            max_clusters=conflict_max_clusters,
            cluster_weights=cluster_weights,
            cluster_labels=cluster_labels,
            pinned_indices=pinned_indices,
            after_reencode=True,
        )
        if not found:
            break

        found_all.extend(found)
        for p in found:
            seen.add(tuple(sorted(p)))

        modified_centers = reencode_mild(
            modified_centers,
            found,
            severity,
            cvd_type,
            use_fast=use_fast,
            cluster_labels=cluster_labels,
            pinned_indices=pinned_indices,
            **reencode_kwargs,
        )
        modified_centers = enforce_rg_separation_mild(
            modified_centers,
            conflict_pairs=found,
            cluster_labels=cluster_labels,
            pinned_indices=pinned_indices,
            original_centers=original_centers,
            severity=severity,
            cvd_type=cvd_type,
            max_delta_l=reencode_kwargs.get("max_delta_l"),
        )

    return modified_centers, found_all


def reencode_legacy(*args, **kwargs):
    """Today's mixer. Kept so the team can A/B without git archaeology."""
    return reencode(*args, **kwargs)
