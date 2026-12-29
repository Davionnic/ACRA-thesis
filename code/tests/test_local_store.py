"""Path confinement tests for local_store image helpers."""

import pytest

import local_store


def test_save_and_delete_images_reject_paths_escaping_static_dir(tmp_path):
    static_dir = tmp_path / "static"
    static_dir.mkdir()
    sentinel = tmp_path / "keep.txt"
    sentinel.write_text("keep", encoding="utf-8")

    for bad in ("", ".", "../keep.txt", "jobs/../../keep.txt", str(tmp_path / "other")):
        with pytest.raises(ValueError, match="escapes static directory"):
            local_store.save_image(static_dir, bad, b"x")
        with pytest.raises(ValueError, match="escapes static directory"):
            local_store.delete_images(static_dir, bad)

    assert sentinel.read_text(encoding="utf-8") == "keep"
    local_store.save_image(static_dir, "jobs/j1/orig.png", b"png")
    assert (static_dir / "jobs/j1/orig.png").read_bytes() == b"png"
    local_store.delete_images(static_dir, "jobs/j1")
    assert not (static_dir / "jobs/j1").exists()


def test_purge_expired_compares_timezone_offsets_and_preserves_none_flags(tmp_path):
    from datetime import UTC, datetime, timedelta, timezone

    db_path = tmp_path / "jobs.db"
    static_dir = tmp_path / "static"
    static_dir.mkdir()
    local_store.init_db(db_path)

    tz_plus_530 = timezone(timedelta(hours=5, minutes=30))
    expired_offset = (datetime.now(tz_plus_530) - timedelta(minutes=30)).isoformat()
    local_store.insert_job(
        db_path,
        {
            "job_id": "exp-offset",
            "user_id": "u1",
            "created_at": datetime.now(UTC).isoformat(),
            "expires_at": expired_offset,
            "cvd_type": "deutan",
            "severity": 1.0,
            "conf_threshold": 0.5,
            "use_segmentation": True,
            "seg_soft": 3.5,
            "n_clusters": None,
            "seg_clusters_per_roi": 4,
            "original_url": "",
            "corrected_url": "",
            "metrics": {},
            "boxes": [],
        },
    )
    local_store.purge_expired(db_path, static_dir)
    assert local_store.get_job(db_path, "exp-offset", "u1") is None

    local_store.insert_test_run(
        db_path,
        {
            "run_id": "run-none",
            "user_id": "u1",
            "filename": "sample.png",
            "created_at": datetime.now(UTC).isoformat(),
            "cvd_type": "deutan",
            "severity": 1.0,
            "conf_threshold": 0.5,
            "use_segmentation": True,
            "seg_soft": 3.5,
            "n_clusters": None,
            "seg_clusters_per_roi": 4,
            "original_url": "",
            "corrected_url": "",
            "metrics": {},
            "boxes": [],
            "de_improvement": None,
            "conflict_resolution": None,
            "naturalness": None,
            "conflicts_found": 0,
            "boxes_detected": 0,
            "inference_ms": 10.0,
            "pass_de": None,
            "pass_resolution": True,
            "pass_naturalness": False,
        },
    )
    stored = local_store.get_test_run(db_path, "run-none", "u1")
    assert stored["pass_de"] is None
    assert stored["pass_resolution"] is True
    assert stored["pass_naturalness"] is False

    old_created = (datetime.now(timezone.utc) - timedelta(hours=25)).isoformat()
    future_exp = (datetime.now(timezone.utc) + timedelta(hours=5)).isoformat()
    local_store.save_image(static_dir, "jobs/cap-job/orig.png", b"img")
    local_store.insert_job(
        db_path,
        {
            "job_id": "cap-job",
            "user_id": "u1",
            "created_at": old_created,
            "expires_at": future_exp,
            "cvd_type": "deutan",
            "severity": 1.0,
            "conf_threshold": 0.5,
            "use_segmentation": True,
            "seg_soft": 3.5,
            "n_clusters": None,
            "seg_clusters_per_roi": 4,
            "original_url": "/static/jobs/cap-job/orig.png",
            "corrected_url": "",
            "metrics": {},
            "boxes": [],
        },
    )
    local_store.save_image(static_dir, "test-runs/corr-only/corr.png", b"img")
    local_store.insert_test_run(
        db_path,
        {
            "run_id": "corr-only",
            "user_id": "u1",
            "filename": "c.png",
            "created_at": old_created,
            "cvd_type": "deutan",
            "severity": 1.0,
            "conf_threshold": 0.5,
            "use_segmentation": True,
            "seg_soft": 3.5,
            "n_clusters": None,
            "seg_clusters_per_roi": 4,
            "original_url": "",
            "corrected_url": "/static/test-runs/corr-only/corr.png",
            "metrics": {},
            "boxes": [],
            "de_improvement": None,
            "conflict_resolution": None,
            "naturalness": None,
            "conflicts_found": 0,
            "boxes_detected": 0,
            "inference_ms": 5.0,
            "pass_de": None,
            "pass_resolution": None,
            "pass_naturalness": None,
        },
    )
    local_store.purge_expired(db_path, static_dir)
    assert local_store.get_job(db_path, "cap-job", "u1") is None
    assert not (static_dir / "jobs/cap-job").exists()
    cleared_run = local_store.get_test_run(db_path, "corr-only", "u1")
    assert cleared_run["corrected_url"] == ""
    assert not (static_dir / "test-runs/corr-only").exists()
