"""Unit tests for auth header parsing, subject claim validation, and JWKS caching."""

import pytest
from fastapi import HTTPException

import main


def test_bearer_token_is_case_insensitive():
    assert main._bearer_token("Bearer abc.def.ghi") == "abc.def.ghi"
    assert main._bearer_token("bearer   abc.def.ghi  ") == "abc.def.ghi"
    assert main._bearer_token("BEARER token123") == "token123"
    assert main._bearer_token("Basic dXNlcjpwYXNz") == ""
    assert main._bearer_token("Bearer   ") == ""
    assert main._bearer_token("") == ""


def test_require_sub_rejects_missing_or_blank_subject():
    assert main._require_sub({"sub": "user-123"}) == "user-123"
    assert main._require_sub({"sub": "  user-456  "}) == "user-456"
    for payload in ({}, {"sub": ""}, {"sub": "   "}, {"sub": None}, {"sub": 123}):
        with pytest.raises(HTTPException) as exc_info:
            main._require_sub(payload)
        assert exc_info.value.status_code == 401


def test_get_jwks_client_caches_by_url(monkeypatch):
    monkeypatch.setattr(main, "_jwks_clients", {})
    calls = []

    class FakeClient:
        def __init__(self, url):
            calls.append(url)
            self.url = url

    first = main._get_jwks_client("https://example.supabase.co/auth/v1/.well-known/jwks.json", FakeClient)
    second = main._get_jwks_client("https://example.supabase.co/auth/v1/.well-known/jwks.json", FakeClient)
    assert first is second
    assert len(calls) == 1
