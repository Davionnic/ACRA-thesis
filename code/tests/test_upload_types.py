"""The upload gate must not reject a format it claims to accept.

Regression: iPhone photos are HEIC. Windows has no MIME entry for .heic, so the
browser sends content_type "" or application/octet-stream. The old check was
`if image.content_type not in ALLOWED_MIMES` -- which rejected the file with
"Unsupported image format ... HEIC", naming the very format it had just refused.
"""
import sys
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from main import _is_allowed_upload  # noqa: E402


def up(content_type, filename):
    return SimpleNamespace(content_type=content_type, filename=filename)


def test_normal_mime_types_pass():
    assert _is_allowed_upload(up("image/jpeg", "a.jpg"))
    assert _is_allowed_upload(up("image/png", "a.png"))
    assert _is_allowed_upload(up("image/heic", "a.heic"))


def test_heic_with_no_mime_from_the_browser_passes():
    # The actual failure the reviewer hit.
    assert _is_allowed_upload(up("", "IMG_0042.HEIC"))
    assert _is_allowed_upload(up("application/octet-stream", "IMG_0042.heic"))


def test_mime_with_parameters_is_handled():
    assert _is_allowed_upload(up("image/jpeg; charset=binary", "a.jpg"))


def test_genuinely_unsupported_is_still_refused():
    assert not _is_allowed_upload(up("application/pdf", "poster.pdf"))
    assert not _is_allowed_upload(up("video/mp4", "clip.mp4"))
    assert not _is_allowed_upload(up("text/html", "page.html"))


def test_unknown_mime_falls_back_to_extension_and_still_refuses_junk():
    assert not _is_allowed_upload(up("", "notes.txt"))
    assert not _is_allowed_upload(up("application/octet-stream", "payload.exe"))
    assert not _is_allowed_upload(up("", "noextension"))


def test_pillow_can_actually_open_heic():
    """Accepting HEIC at the gate is useless if Pillow cannot then decode it.

    Importing main runs pillow_heif.register_heif_opener(), which adds .heic to
    Pillow's decoder table. If that registration is ever dropped, uploads pass
    validation and then fail inside Image.open() -- which is exactly the bug
    this pair of fixes closes.
    """
    from PIL import Image

    assert Image.registered_extensions().get(".heic") is not None, (
        "Pillow has no .heic decoder registered -- pillow_heif.register_heif_opener() "
        "did not run, so uploads accepted at the gate will die in Image.open()."
    )


def test_auth_is_off_by_default(monkeypatch):
    """A missing SKIP_AUTH must not disable authentication.

    The default used to be "true", so any deployment that forgot to set the
    variable served an API that accepted every request. Production was safe
    only because the Space happened to set it -- that is luck, not a control.
    """
    import os
    import importlib
    import dotenv
    import main as _main

    monkeypatch.delenv("SKIP_AUTH", raising=False)
    monkeypatch.setattr(dotenv, "load_dotenv", lambda *args, **kwargs: None)
    try:
        importlib.reload(_main)
        assert _main.SKIP_AUTH is False, (
            "SKIP_AUTH defaults to on -- an unset variable disables auth."
        )
    finally:
        monkeypatch.undo()
        importlib.reload(_main)
