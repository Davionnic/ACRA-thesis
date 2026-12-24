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
