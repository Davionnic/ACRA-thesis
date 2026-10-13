"""Export keeps failed images and images that had nothing to resolve."""

import csv
import io
import json

from metrics_export import metric_row, to_csv, to_json


def _failed():
    return {
        "job_id": "fail-1",
        "created_at": "2026-10-12T01:00:00+00:00",
        "cvd_type": "deutan",
        "severity": 0.8,
        "metrics": {
            "de_before_mean": 15.4,
            "de_after_mean": 28.3,
            "delta_e_improvement": 12.9,
            "conflict_resolution_rate": 0.5,
            "conflicts_found": 2,
            "n_conflicts_resolved": 1,
            "naturalness_preservation": 2.8,
            "already_accessible": False,
            "pass_de_improvement": False,
            "pass_resolution_rate": False,
            "pass_naturalness": True,
            "conflict_diagnostics": {
                "resolved_pairs": [[1, 2]],
                "unresolved_pairs": [[3, 4]],
                "new_pairs": [[4, 5]],
            },
        },
    }


def _no_conflict():
    return {
        "job_id": "clear-1",
        "filename": "poster.png",
        "created_at": "2026-10-12T02:00:00+00:00",
        "cvd_type": "deutan",
        "severity": 1.0,
        "metrics": {
            "de_before_mean": 0.0,
            "de_after_mean": 0.0,
            "delta_e_improvement": 0.0,
            "conflict_resolution_rate": 1.0,
            "conflicts_found": 0,
            "n_conflicts_resolved": 0,
            "naturalness_preservation": 0.0,
            "already_accessible": True,
            "pass_de_improvement": True,
            "pass_resolution_rate": True,
            "pass_naturalness": True,
            "conflict_diagnostics": {
                "resolved_pairs": [],
                "unresolved_pairs": [],
                "new_pairs": [],
            },
        },
    }


def test_failed_and_no_conflict_rows_both_export():
    rows = [metric_row("job", _failed()), metric_row("job", _no_conflict())]
    parsed = list(csv.DictReader(io.StringIO(to_csv(rows))))

    assert [r["id"] for r in parsed] == ["fail-1", "clear-1"]

    failed = parsed[0]
    assert failed["de_before"] == "15.4"
    assert failed["de_after"] == "28.3"
    assert failed["conflicts_resolved"] == "1"
    assert failed["new_conflicts"] == "1"
    assert failed["new_conflict_pairs"] == "4-5"
    assert failed["unresolved_pairs"] == "3-4"
    assert failed["naturalness"] == "2.8"
    assert failed["no_conflict"] == "false"
    assert failed["pass_de"] == "false"
    assert failed["pass_resolution"] == "false"
    assert failed["pass_naturalness"] == "true"

    clear = parsed[1]
    assert clear["filename"] == "poster.png"
    assert clear["conflicts_found"] == "0"
    assert clear["no_conflict"] == "true"
    assert clear["pass_de"] == "true"
    assert clear["pass_resolution"] == "true"
    assert clear["new_conflicts"] == "0"


def test_export_fills_regions_clusters_rules_and_v79_commit():
    row = metric_row("job", _failed())
    assert row["regions"] == 0
    assert row["color_clusters"] == 0
    assert "LANCZOS" in row["resize_rule"]
    assert "squared fuzzy membership" in row["weighting_rule"]
    assert row["model_commit"] == "98d5d50673455be1374e0e3e48aeffb7666ed371"

    named = _failed()
    named["metrics"] = {
        **named["metrics"],
        "boxes_detected": 4,
        "auto_clusters": 33,
    }
    filled = metric_row("job", named)
    assert filled["regions"] == 4
    assert filled["color_clusters"] == 33


def test_job_uses_uploaded_image_name_from_metrics():
    job = _failed()
    job["metrics"] = {**job["metrics"], "image_name": "poster-scan.jpg"}
    row = metric_row("job", job)
    assert row["filename"] == "poster-scan.jpg"


def test_json_keeps_numbers_and_flags():
    payload = json.loads(to_json([metric_row("test_run", _no_conflict())]))
    assert payload[0]["source"] == "test_run"
    assert payload[0]["no_conflict"] is True
    assert payload[0]["de_before"] == 0.0
    assert payload[0]["pass_naturalness"] is True
