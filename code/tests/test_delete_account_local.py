"""The local delete_account response reports how many image jobs were removed."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def local_app(monkeypatch, tmp_path):
    import local_store
    import main

    static, db = local_store.init_paths(tmp_path)
    pool = ThreadPoolExecutor(max_workers=2)
    for name, value in {
        "USE_LOCAL": True,
        "SKIP_AUTH": True,
        "DB_PATH": db,
        "STATIC_DIR": static,
        "_executor": pool,
    }.items():
        monkeypatch.setattr(main, name, value)
    yield local_store, db, static, TestClient(main.app)
    pool.shutdown()


def _add_job(local_store, db, static, job_id, user_id="local-dev-user"):
    now = datetime.now(timezone.utc)
    local_store.insert_job(db, {
        "job_id": job_id,
        "user_id": user_id,
        "cvd_type": "deutan",
        "severity": 1,
        "conf_threshold": 0.45,
        "seg_soft": 8,
        "use_segmentation": True,
        "n_clusters": None,
        "seg_clusters_per_roi": 3,
        "created_at": now.isoformat(),
        "expires_at": (now + timedelta(hours=24)).isoformat(),
        "original_url": f"http://localhost:8000/static/jobs/{job_id}/original.jpg",
        "corrected_url": f"http://localhost:8000/static/jobs/{job_id}/corrected.jpg",
        "metrics": {},
        "boxes": [],
    })
    local_store.save_image(static, f"jobs/{job_id}/original.jpg", b"image-bytes")


def test_local_delete_account_reports_jobs_removed(local_app):
    local_store, db, static, client = local_app
    _add_job(local_store, db, static, "job-a")
    _add_job(local_store, db, static, "job-b")
    _add_job(local_store, db, static, "other-user-job", user_id="someone-else")

    response = client.delete("/account")

    assert response.status_code == 200
    body = response.json()
    assert body["deleted"] is True
    assert body["jobs_removed"] == 2
    assert local_store.list_jobs(db, "local-dev-user") == []
    assert len(local_store.list_jobs(db, "someone-else")) == 1


def test_local_delete_account_reports_zero_when_there_are_no_jobs(local_app):
    _, _, _, client = local_app

    response = client.delete("/account")

    assert response.status_code == 200
    assert response.json()["jobs_removed"] == 0
