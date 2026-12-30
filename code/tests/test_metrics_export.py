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


def test_json_keeps_numbers_and_flags():
    payload = json.loads(to_json([metric_row("test_run", _no_conflict())]))
    assert payload[0]["source"] == "test_run"
    assert payload[0]["no_conflict"] is True
    assert payload[0]["de_before"] == 0.0
    assert payload[0]["pass_naturalness"] is True


def test_non_finite_and_bool_metrics_become_none():
    row = metric_row(
        "job",
        {
            **_failed(),
            "severity": float("nan"),
            "metrics": {
                **_failed()["metrics"],
                "de_before_mean": float("inf"),
                "de_after_mean": float("-inf"),
                "naturalness_preservation": True,
            },
        },
    )
    assert row["severity"] is None
    assert row["de_before"] is None
    assert row["de_after"] is None
    assert row["naturalness"] is None
    assert json.loads(to_json([row]))[0]["severity"] is None


def test_non_finite_and_bool_integer_metrics_fall_back_to_default():
    row = metric_row(
        "job",
        {
            **_failed(),
            "metrics": {
                **_failed()["metrics"],
                "conflicts_found": float("inf"),
                "n_conflicts_resolved": float("nan"),
                "conflict_diagnostics": {
                    "resolved_pairs": [[True, 2]],
                    "unresolved_pairs": [[float("-inf"), 4]],
                    "new_pairs": [[float("inf"), True]],
                },
            },
        },
    )
    assert row["conflicts_found"] == 0
    assert row["conflicts_resolved"] == 0
    assert row["unresolved_pairs"] == "0-4"
    assert row["new_conflict_pairs"] == "0-0"

    bool_row = metric_row(
        "job",
        {**_failed(), "metrics": {**_failed()["metrics"], "conflicts_found": True}},
    )
    assert bool_row["conflicts_found"] == 0


def test_csv_filename_is_text_not_a_formula():
    row = metric_row("job", {**_failed(), "filename": '=HYPERLINK("example")'})
    parsed = list(csv.DictReader(io.StringIO(to_csv([row]))))
    assert parsed[0]["filename"] == '\'=HYPERLINK("example")'
    assert json.loads(to_json([row]))[0]["filename"] == '=HYPERLINK("example")'

    tab_row = metric_row("job", {**_failed(), "filename": "\tnotes.png"})
    tab_parsed = list(csv.DictReader(io.StringIO(to_csv([tab_row]))))
    assert tab_parsed[0]["filename"] == "'\tnotes.png"

    for tricky in ("\x01=1+1", "\ufeff=CMD()", "\u200b+SUM(A1:A2)"):
        tricky_row = metric_row("job", {**_failed(), "filename": tricky})
        tricky_parsed = list(csv.DictReader(io.StringIO(to_csv([tricky_row]))))
        assert tricky_parsed[0]["filename"] == "'" + tricky

    bad_pairs = metric_row(
        "job",
        {**_failed(), "metrics": {"conflict_diagnostics": {"resolved_pairs": 123}}},
    )
    assert bad_pairs["conflicts_resolved"] == 0


def test_pass_flags_require_strict_boolean_true():
    row = metric_row(
        "job",
        {
            **_failed(),
            "metrics": {
                **_failed()["metrics"],
                "pass_de_improvement": "false",
                "pass_resolution_rate": 0.5,
                "pass_naturalness": True,
            },
        },
    )
    assert row["pass_de"] is False
    assert row["pass_resolution"] is False
    assert row["pass_naturalness"] is True


def test_metric_row_falls_back_when_metrics_keys_are_none_or_omitted():
    null_metrics_row = metric_row(
        "test_run",
        {
            "run_id": "r-null",
            "pass_de": True,
            "metrics": {
                "delta_e_improvement": None,
                "de_improvement": 16.2,
                "pass_de_improvement": None,
            },
        },
    )
    assert null_metrics_row["de_improvement"] == 16.2
    assert null_metrics_row["pass_de"] is True

    top_level_row = metric_row(
        "test_run",
        {
            "run_id": "r-top",
            "de_improvement": 18.0,
            "conflicts_found": 3,
            "conflict_resolution": 0.9,
            "naturalness": 3.2,
            "pass_de": True,
            "pass_resolution": False,
            "pass_naturalness": True,
            "metrics": {},
        },
    )
    assert top_level_row["de_improvement"] == 18.0
    assert top_level_row["conflicts_found"] == 3
    assert top_level_row["conflict_resolution_rate"] == 0.9
    assert top_level_row["naturalness"] == 3.2
    assert top_level_row["no_conflict"] is False
    assert top_level_row["pass_de"] is True
    assert top_level_row["pass_resolution"] is False
    assert top_level_row["pass_naturalness"] is True


def test_export_routes_auth_ownership_expiry_and_all_verdicts(monkeypatch, tmp_path, request):
    import main
    import local_store
    import jwt
    from datetime import datetime, timedelta, timezone
    from fastapi.testclient import TestClient
    from concurrent.futures import ThreadPoolExecutor

    pool = ThreadPoolExecutor(max_workers=2)
    monkeypatch.setattr(main, "_executor", pool)
    request.addfinalizer(pool.shutdown)

    _, db = local_store.init_paths(tmp_path)
    monkeypatch.setattr(main, "DB_PATH", db)
    monkeypatch.setattr(main, "USE_LOCAL", True)
    monkeypatch.setattr(main, "SKIP_AUTH", False)
    monkeypatch.setattr(main, "SUPABASE_URL", "")
    monkeypatch.setattr(main, "SUPABASE_JWT_SECRET", "test-only-export-signing-key-with-32-characters")
    now = datetime.now(timezone.utc)
    def headers(user):
        token = jwt.encode({"sub": user, "exp": now + timedelta(minutes=5)}, main.SUPABASE_JWT_SECRET, algorithm="HS256")
        return {"Authorization": "Bearer " + token}
    def insert(identifier, owner, metrics, expired=False):
        local_store.insert_job(db, {
            "job_id": identifier, "user_id": owner, "cvd_type": "deutan", "severity": 0.8,
            "conf_threshold": 0.45, "use_segmentation": 1, "seg_soft": 8,
            "n_clusters": None, "seg_clusters_per_roi": None,
            "created_at": now.isoformat(),
            "expires_at": (now + timedelta(hours=-1 if expired else 1)).isoformat(),
            "original_url": "", "corrected_url": "", "metrics": metrics, "boxes": [],
        })
    insert("failure", "alice", _failed()["metrics"])
    insert("clear", "alice", _no_conflict()["metrics"])
    insert("other", "bob", _failed()["metrics"])
    insert("expired", "alice", _failed()["metrics"], expired=True)
    client = TestClient(main.app)
    assert client.get("/metrics/export").status_code == 401
    assert client.get("/jobs/other/metrics", headers=headers("alice")).status_code == 404
    assert client.get("/jobs/expired/metrics", headers=headers("alice")).status_code == 404
    response = client.get("/metrics/export?format=json", headers=headers("alice"))
    assert response.status_code == 200
    rows = {row["id"]: row for row in response.json()}
    assert set(rows) == {"failure", "clear"}
    assert rows["failure"]["pass_resolution"] is False
    assert rows["clear"]["no_conflict"] is True
    assert client.get("/metrics/export?format=xml", headers=headers("alice")).status_code == 400


def test_export_and_list_enforce_image_deadline_with_timezone_offsets_and_cap(
    monkeypatch, tmp_path, request
):
    import main
    import local_store
    import jwt
    from datetime import datetime, timedelta, timezone
    from fastapi.testclient import TestClient
    from concurrent.futures import ThreadPoolExecutor

    pool = ThreadPoolExecutor(max_workers=2)
    monkeypatch.setattr(main, "_executor", pool)
    request.addfinalizer(pool.shutdown)

    _, db = local_store.init_paths(tmp_path)
    monkeypatch.setattr(main, "DB_PATH", db)
    monkeypatch.setattr(main, "USE_LOCAL", True)
    monkeypatch.setattr(main, "SKIP_AUTH", False)
    monkeypatch.setattr(main, "SUPABASE_URL", "")
    monkeypatch.setattr(main, "SUPABASE_JWT_SECRET", "test-only-export-signing-key-with-32-characters")
    now = datetime.now(timezone.utc)
    token = jwt.encode(
        {"sub": "alice", "exp": now + timedelta(minutes=5)},
        main.SUPABASE_JWT_SECRET,
        algorithm="HS256",
    )
    hdr = {"Authorization": "Bearer " + token}

    def insert(job_id, created_at, expires_at):
        local_store.insert_job(db, {
            "job_id": job_id, "user_id": "alice", "cvd_type": "deutan", "severity": 0.8,
            "conf_threshold": 0.45, "use_segmentation": 1, "seg_soft": 8,
            "n_clusters": None, "seg_clusters_per_roi": None,
            "created_at": created_at, "expires_at": expires_at,
            "original_url": "", "corrected_url": "", "metrics": _failed()["metrics"], "boxes": [],
        })

    # Expired 1 minute ago formatted with trailing Z (lexicographically > "+00:00" if compared raw)
    insert("expired-z", (now - timedelta(hours=1)).isoformat(), (now - timedelta(minutes=1)).strftime("%Y-%m-%dT%H:%M:%SZ"))
    # Created >24h ago even though expires_at is still in the future
    insert("past-cap", (now - timedelta(hours=25)).isoformat(), (now + timedelta(hours=5)).isoformat())
    # Still valid
    insert("active", now.isoformat(), (now + timedelta(hours=1)).isoformat())

    client = TestClient(main.app)
    listed = {r["job_id"] for r in client.get("/jobs", headers=hdr).json()}
    exported = {r["id"] for r in client.get("/metrics/export?format=json", headers=hdr).json()}
    assert listed == {"active"}
    assert exported == {"active"}
    assert client.get("/jobs/expired-z/metrics", headers=hdr).status_code == 404
    assert client.get("/jobs/past-cap/metrics", headers=hdr).status_code == 404


def test_remote_export_does_not_silently_stop_at_5000_rows(monkeypatch):
    import main
    class Query:
        def table(self, _): return self
        def select(self, _): return self
        def eq(self, _, value):
            assert value == "alice"
            return self
        def order(self, *args, **kwargs): return self
        def range(self, start, end):
            self.start, self.end = start, end
            return self
        def execute(self):
            from types import SimpleNamespace
            return SimpleNamespace(data=[{"job_id": i} for i in range(self.start, min(self.end + 1, 5001))])
    monkeypatch.setattr(main, "_get_sb", lambda: Query())
    assert len(main._remote_user_rows("jobs", "alice")) == 5001


def test_remote_clear_and_analytics_paginate_past_1000_rows(monkeypatch):
    from fastapi.testclient import TestClient
    import main
    from types import SimpleNamespace

    runs = [
        {
            "run_id": f"r{i}",
            "cvd_type": "deutan",
            "severity": 1.0,
            "conf_threshold": 0.5,
            "created_at": "2026-01-01T00:00:00+00:00",
            "de_improvement": 10.0,
            "conflict_resolution": 1.0,
            "naturalness": 0.9,
            "pass_de": True,
            "pass_resolution": True,
            "pass_naturalness": True,
        }
        for i in range(1250)
    ]
    deleted_prefixes = []

    class FakeQuery:
        def __init__(self, table):
            self.table = table
            self.start = 0
            self.end = None
            self.is_delete = False
        def select(self, cols): return self
        def eq(self, _, __): return self
        def order(self, *args, **kwargs): return self
        def range(self, start, end):
            self.start, self.end = start, end
            return self
        def delete(self):
            self.is_delete = True
            return self
        def execute(self):
            if self.is_delete:
                return SimpleNamespace(data=[])
            cap = 1000 if self.end is None else self.end + 1
            return SimpleNamespace(data=runs[self.start:cap])

    class FakeSb:
        def table(self, name): return FakeQuery(name)

    monkeypatch.setattr(main, "USE_LOCAL", False)
    monkeypatch.setattr(main, "_get_sb", lambda: FakeSb())
    monkeypatch.setattr(main, "_extract_user_id", lambda _req: "alice")
    monkeypatch.setattr(main, "_delete_images", lambda prefix: deleted_prefixes.append(prefix))

    client = TestClient(main.app)
    stats = client.get("/test-runs/analytics").json()
    assert stats["total"] == 1250
    cleared = client.delete("/test-runs").json()
    assert cleared["cleared"] == 1250
    assert len(deleted_prefixes) == 1250


def test_image_deadline_normalizes_naive_and_aware_timestamps():
    from datetime import datetime, timedelta, timezone
    import main

    deadline = main._image_deadline(
        {"created_at": "2026-01-01T00:00:00", "expires_at": "2026-01-01T12:00:00+00:00"}
    )
    assert deadline == datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)

    naive_now = (datetime.now(timezone.utc) - timedelta(minutes=5)).replace(tzinfo=None).isoformat()
    assert main._image_url({"run_id": "r1", "created_at": naive_now}, "test-runs", "original.jpg") == (
        "/images/test-runs/r1/original.jpg"
    )
