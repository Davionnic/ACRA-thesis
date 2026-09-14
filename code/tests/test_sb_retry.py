"""_sb_retry: one retry on a dropped connection, no more.

_get_sb() builds the Supabase client once and reuses its httpx connections for
the server's whole lifetime, so a connection Supabase closed from its side can
be handed back out and fail instantly on the next request -- the exact "Failed
to save job: Server disconnected" a batch run reported. _sb_retry exists to
retry that one case; this file is the check that it actually does, and that it
does not silently eat a real, persistent failure.
"""
import httpx
import pytest

from main import _sb_retry


def test_succeeds_first_try_without_retrying():
    calls = []

    def fn():
        calls.append(1)
        return "ok"

    assert _sb_retry(fn) == "ok"
    assert len(calls) == 1


def test_retries_once_after_a_dropped_connection():
    calls = []

    def fn():
        calls.append(1)
        if len(calls) == 1:
            raise httpx.RemoteProtocolError("Server disconnected without sending a response")
        return "ok"

    assert _sb_retry(fn) == "ok"
    assert len(calls) == 2


def test_gives_up_after_the_second_failure():
    calls = []

    def fn():
        calls.append(1)
        raise httpx.RemoteProtocolError("Server disconnected without sending a response")

    with pytest.raises(httpx.RemoteProtocolError):
        _sb_retry(fn)
    assert len(calls) == 2   # tried, retried, then let it through -- not a silent swallow


def test_does_not_retry_a_real_application_error():
    calls = []

    def fn():
        calls.append(1)
        raise ValueError("duplicate key value violates unique constraint")

    with pytest.raises(ValueError):
        _sb_retry(fn)
    assert len(calls) == 1   # not a transport problem, retrying would not help
