"""Flatten stored job and test-run metrics into one export row.

Every image is kept. A failed pass flag or a no-conflict image is a row,
not a reason to drop it.
"""

from __future__ import annotations

import csv
import io
import json
import math
from typing import Any, Dict, Iterable, List, Optional


COLUMNS = [
    "source",
    "id",
    "filename",
    "created_at",
    "cvd_type",
    "severity",
    "de_before",
    "de_after",
    "de_improvement",
    "conflicts_found",
    "conflicts_resolved",
    "conflict_resolution_rate",
    "new_conflicts",
    "unresolved_conflicts",
    "new_conflict_pairs",
    "unresolved_pairs",
    "naturalness",
    "no_conflict",
    "pass_de",
    "pass_resolution",
    "pass_naturalness",
]


def _metrics(value: Any) -> dict:
    if isinstance(value, str):
        try:
            parsed = json.loads(value)
        except (TypeError, ValueError):
            return {}
        return parsed if isinstance(parsed, dict) else {}
    return dict(value) if isinstance(value, dict) else {}


def _num(value: Any, digits: int = 6) -> Optional[float]:
    if value is None or value == "" or isinstance(value, bool):
        return None
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return None
    return round(parsed, digits) if math.isfinite(parsed) else None


def _int(value: Any, default: int = 0) -> int:
    if value is None or value == "" or isinstance(value, bool):
        return default
    if isinstance(value, float):
        return int(value) if math.isfinite(value) else default
    try:
        return int(value)
    except (TypeError, ValueError, OverflowError):
        return default


def _pairs(raw: Any) -> List[List[int]]:
    if not isinstance(raw, (list, tuple)):
        return []
    out = []
    for pair in raw:
        if isinstance(pair, (list, tuple)) and len(pair) == 2:
            out.append([_int(pair[0]), _int(pair[1])])
    return out


def _pair_text(pairs: List[List[int]]) -> str:
    return ";".join(f"{a}-{b}" for a, b in pairs)


def _flag(metrics: dict, metrics_key: str, row: dict, row_key: str) -> bool:
    if metrics.get(metrics_key) is not None:
        return metrics.get(metrics_key) is True
    if row_key in row and row.get(row_key) is not None:
        return row.get(row_key) is True
    return False


def _first_not_none(*values: Any) -> Any:
    for v in values:
        if v is not None:
            return v
    return None


def metric_row(source: str, row: dict) -> dict:
    """One spreadsheet row. Caller decides which records to pass; this never filters."""
    metrics = _metrics(row.get("metrics"))
    diag = metrics.get("conflict_diagnostics") or {}
    if not isinstance(diag, dict):
        diag = {}

    found = _first_not_none(
        metrics.get("conflicts_found"),
        metrics.get("n_conflicts_total"),
        row.get("conflicts_found"),
    )
    found_n = _int(found, 0)

    resolved = metrics.get("n_conflicts_resolved")
    resolved_pairs = _pairs(diag.get("resolved_pairs"))
    if resolved is None:
        resolved_n = len(resolved_pairs)
    else:
        resolved_n = _int(resolved, 0)

    new_pairs = _pairs(diag.get("new_pairs"))
    unresolved_pairs = _pairs(diag.get("unresolved_pairs"))
    no_conflict = bool(metrics.get("already_accessible")) or found_n == 0

    record_id = row.get("job_id") or row.get("run_id") or row.get("id") or ""
    return {
        "source": source,
        "id": str(record_id),
        "filename": row.get("filename") or "",
        "created_at": row.get("created_at") or "",
        "cvd_type": row.get("cvd_type") or "",
        "severity": _num(row.get("severity")),
        "de_before": _num(metrics.get("de_before_mean")),
        "de_after": _num(metrics.get("de_after_mean")),
        "de_improvement": _num(
            _first_not_none(
                metrics.get("delta_e_improvement"),
                metrics.get("de_improvement"),
                row.get("de_improvement"),
            )
        ),
        "conflicts_found": found_n,
        "conflicts_resolved": resolved_n,
        "conflict_resolution_rate": _num(
            _first_not_none(
                metrics.get("conflict_resolution_rate"),
                row.get("conflict_resolution"),
            )
        ),
        "new_conflicts": len(new_pairs),
        "unresolved_conflicts": len(unresolved_pairs),
        "new_conflict_pairs": _pair_text(new_pairs),
        "unresolved_pairs": _pair_text(unresolved_pairs),
        "naturalness": _num(
            _first_not_none(
                metrics.get("naturalness_preservation"),
                row.get("naturalness"),
            )
        ),
        "no_conflict": no_conflict,
        "pass_de": _flag(metrics, "pass_de_improvement", row, "pass_de"),
        "pass_resolution": _flag(metrics, "pass_resolution_rate", row, "pass_resolution"),
        "pass_naturalness": _flag(metrics, "pass_naturalness", row, "pass_naturalness"),
    }


def _strip_leading_invisible(value: str) -> str:
    import unicodedata

    idx = 0
    while idx < len(value):
        ch = value[idx]
        if (
            ch.isspace()
            or ord(ch) < 0x20
            or ord(ch) == 0x7F
            or unicodedata.category(ch) in {"Cc", "Cf"}
        ):
            idx += 1
        else:
            break
    return value[idx:]


def to_csv(rows: Iterable[dict]) -> str:
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=COLUMNS, lineterminator="\n", extrasaction="ignore")
    writer.writeheader()
    for row in rows:
        flat = {}
        for key in COLUMNS:
            value = row.get(key, "")
            if isinstance(value, bool):
                flat[key] = "true" if value else "false"
            elif value is None:
                flat[key] = ""
            elif isinstance(value, str) and (
                value.startswith(("\t", "\r", "\n", "\x0b", "\x0c"))
                or _strip_leading_invisible(value).startswith(("=", "+", "-", "@"))
            ):
                # Uploaded filenames must remain text when opened in a spreadsheet.
                flat[key] = "'" + value
            else:
                flat[key] = value
        writer.writerow(flat)
    return buf.getvalue()


def to_json(rows: Iterable[dict]) -> str:
    return json.dumps(list(rows), indent=2)
