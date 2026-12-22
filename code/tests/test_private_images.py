"""Image access checks ownership and the deadline without waiting for purge."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import jwt
import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def images(monkeypatch, tmp_path):
    import main
    import local_store

    static, db = local_store.init_paths(tmp_path)
    pool = ThreadPoolExecutor(max_workers=2)
    for name, value in {
        'USE_LOCAL': True, 'DB_PATH': db, 'STATIC_DIR': static,
        'SKIP_AUTH': False, 'SUPABASE_URL': '', '_executor': pool,
        'SUPABASE_JWT_SECRET': 'private-image-test-key-at-least-32-characters',
    }.items():
        monkeypatch.setattr(main, name, value)
    now = datetime.now(timezone.utc)

    def headers(user):
        token = jwt.encode({'sub': user, 'exp': now + timedelta(minutes=5)},
                           main.SUPABASE_JWT_SECRET, algorithm='HS256')
        return {'Authorization': 'Bearer ' + token}

    def insert(identifier='owned', age=0, test_run=False):
        collection = 'test-runs' if test_run else 'jobs'
        row = dict(
            user_id='alice', cvd_type='deutan', severity=1, conf_threshold=.45,
            seg_soft=8, use_segmentation=True, n_clusters=None,
            seg_clusters_per_roi=3, created_at=(now-timedelta(hours=age)).isoformat(),
            original_url=f'http://localhost:8000/static/{collection}/{identifier}/original.jpg',
            corrected_url=f'http://localhost:8000/static/{collection}/{identifier}/corrected.jpg',
            metrics={'naturalness_preservation': 2.5}, boxes=[],
        )
        if test_run:
            row.update(run_id=identifier, filename='audit.jpg')
            row.update({key: None for key in (
                'de_improvement', 'conflict_resolution', 'naturalness', 'conflicts_found',
                'boxes_detected', 'inference_ms', 'pass_de', 'pass_resolution', 'pass_naturalness',
            )})
            local_store.insert_test_run(db, row)
        else:
            row.update(job_id=identifier, expires_at=(now+timedelta(hours=24-age)).isoformat())
            local_store.insert_job(db, row)
        for filename in ('original.jpg', 'corrected.jpg', 'thumb.jpg'):
            local_store.save_image(static, f'{collection}/{identifier}/{filename}', b'image-bytes')
        return row

    yield SimpleNamespace(main=main, store=local_store, db=db, static=static,
                          client=TestClient(main.app), headers=headers, insert=insert)
    pool.shutdown()


@pytest.mark.parametrize('test_run', [False, True])
@pytest.mark.parametrize('filename', ['original.jpg', 'corrected.jpg', 'thumb.jpg'])
def test_images_require_owner(images, test_run, filename):
    images.insert(test_run=test_run)
    collection = 'test-runs' if test_run else 'jobs'
    url = f'/images/{collection}/owned/{filename}'
    assert images.client.get(url).status_code == 401
    assert images.client.get(url, headers=images.headers('bob')).status_code == 404
    response = images.client.get(url, headers=images.headers('alice'))
    assert response.status_code == 200
    assert response.content == b'image-bytes'
    assert 'no-store' in response.headers['cache-control']
    assert 'private' in response.headers['cache-control']
    assert images.client.get(f'/static/{collection}/owned/{filename}').status_code == 404


@pytest.mark.parametrize('test_run', [False, True])
def test_expired_images_denied_before_cleanup(images, test_run):
    images.insert(age=24, test_run=test_run)
    collection = 'test-runs' if test_run else 'jobs'
    response = images.client.get(f'/images/{collection}/owned/original.jpg', headers=images.headers('alice'))
    assert response.status_code == 404
    assert (images.static / collection / 'owned/original.jpg').exists()
    if not test_run:
        assert images.client.get('/jobs/owned', headers=images.headers('alice')).status_code == 404


def test_old_job_urls_are_serialized_as_private(images):
    images.insert()
    row = images.client.get('/jobs/owned', headers=images.headers('alice')).json()
    assert row['original_url'].endswith('/images/jobs/owned/original.jpg')
    assert row['thumb_url'].endswith('/images/jobs/owned/thumb.jpg')


def test_cleanup_removes_diagnostic_images_but_preserves_metrics(images):
    images.insert(age=25, test_run=True)
    images.main._purge_expired()
    assert not (images.static / 'test-runs/owned').exists()
    row = images.store.get_test_run(images.db, 'owned', 'alice')
    assert row['metrics'] == {'naturalness_preservation': 2.5}
    assert row['original_url'] == row['corrected_url'] == ''


def test_storage_deletion_failure_keeps_retry_record(images, monkeypatch):
    images.insert(age=25)
    def fail(*args):
        raise OSError('controlled deletion failure')
    monkeypatch.setattr(images.store, 'delete_images', fail)
    images.main._purge_expired()
    assert images.store.get_job(images.db, 'owned', 'alice') is not None


def test_storage_bucket_must_be_private(images, monkeypatch):
    calls = []
    class Storage:
        public = True
        def get_bucket(self, bucket):
            return SimpleNamespace(public=self.public)
        def update_bucket(self, bucket, options):
            calls.append((bucket, options))
            self.public = options['public']
    monkeypatch.setattr(images.main, 'USE_LOCAL', False)
    monkeypatch.setattr(images.main, '_get_sb', lambda: SimpleNamespace(storage=Storage()))
    images.main._ensure_private_storage()
    assert calls == [(images.main.STORAGE_BUCKET, {'public': False})]


def test_account_deletion_removes_diagnostic_images(images):
    images.insert()
    images.insert(identifier='diagnostic', test_run=True)
    response = images.client.delete('/account', headers=images.headers('alice'))
    assert response.status_code == 200
    assert not (images.static / 'jobs/owned').exists()
    assert not (images.static / 'test-runs/diagnostic').exists()


def test_manual_deletion_failure_preserves_record_for_retry(images, monkeypatch):
    images.insert()
    def fail(*args):
        raise OSError('controlled storage failure')
    monkeypatch.setattr(images.main, '_delete_images', fail)
    with pytest.raises(OSError):
        images.client.delete('/jobs/owned', headers=images.headers('alice'))
    assert images.store.get_job(images.db, 'owned', 'alice') is not None
