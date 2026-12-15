"""Google sign-in and saved progress, with a fake Google check (no network, no real account)."""

import pytest
from fastapi.testclient import TestClient

from app.ai import review as review_module
from app.api import auth_routes, server
from app.auth import google, session

ORIGIN = {"origin": "http://testserver"}
CLAIMS = {"sub": "123", "email": "nika@example.com", "name": "Nika"}


@pytest.fixture(autouse=True)
def private_data(monkeypatch, tmp_path):
    monkeypatch.setenv("CAREERPILOT_DATA_DIR", str(tmp_path))
    monkeypatch.setattr(review_module, "ENV_FILE", tmp_path / ".env")
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-client.apps.googleusercontent.com")


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(auth_routes, "verify_credential", lambda credential: dict(CLAIMS))
    return TestClient(server.app)


def sign_in(client):
    return client.post("/api/auth/google", json={"credential": "fake"}, headers=ORIGIN)


def test_config_shows_the_public_client_id(client):
    assert client.get("/api/auth/config").json() == {
        "google_client_id": "test-client.apps.googleusercontent.com"
    }


def test_sign_in_sets_a_private_cookie(client):
    response = sign_in(client)
    assert response.status_code == 200
    assert response.json() == {"name": "Nika", "email": "nika@example.com"}
    cookie = response.headers["set-cookie"]
    assert "HttpOnly" in cookie and "SameSite=lax" in cookie
    assert client.get("/api/me").json()["name"] == "Nika"


def test_other_sites_cannot_sign_in_or_save(client):
    assert client.post("/api/auth/google", json={"credential": "x"}).status_code == 403
    sign_in(client)
    bad = {"origin": "https://evil.example"}
    assert client.put("/api/progress", json={"progress": {}}, headers=bad).status_code == 403


def test_progress_is_saved_per_user(client):
    assert client.get("/api/progress").status_code == 401
    sign_in(client)
    assert client.get("/api/progress").json()["progress"] is None
    saved = {"data": {"days": {"2026-12-16": {"used": 1}}}, "settings": {"language": "ka"}}
    assert client.put("/api/progress", json={"progress": saved}, headers=ORIGIN).status_code == 200
    assert client.get("/api/progress").json()["progress"] == saved


def test_huge_progress_is_refused(client):
    sign_in(client)
    huge = {"data": "x" * 300_000}
    assert client.put("/api/progress", json={"progress": huge}, headers=ORIGIN).status_code == 413


def test_sign_out_and_delete_account(client):
    sign_in(client)
    client.put("/api/progress", json={"progress": {"a": 1}}, headers=ORIGIN)
    assert client.post("/api/auth/logout", headers=ORIGIN).status_code == 200
    assert client.get("/api/me").status_code == 401
    sign_in(client)
    assert client.delete("/api/account", headers=ORIGIN).status_code == 200
    sign_in(client)
    assert client.get("/api/progress").json()["progress"] is None


def test_changed_or_expired_cookie_is_refused():
    token = session.make_token(7, now=1000)
    assert session.read_token(token, now=1001) == 7
    assert session.read_token(token.replace("7.", "8.", 1), now=1001) is None
    assert session.read_token(token, now=1000 + session.MAX_AGE_SECONDS + 1) is None
    assert session.read_token("nonsense") is None


def test_google_claims_are_checked():
    good = {
        "iss": "https://accounts.google.com", "aud": "test-client.apps.googleusercontent.com",
        "sub": "1", "email": "a@example.com", "email_verified": True, "given_name": "Ana",
    }
    assert google.verify_credential("t", verify=lambda c, a: good)["name"] == "Ana"
    for change in ({"iss": "evil"}, {"aud": "other"}, {"email_verified": False}):
        with pytest.raises(google.SignInFailed):
            google.verify_credential("t", verify=lambda c, a, change=change: {**good, **change})


def test_sign_in_needs_a_client_id(monkeypatch):
    monkeypatch.delenv("GOOGLE_CLIENT_ID")
    with pytest.raises(google.SignInFailed, match="GOOGLE_CLIENT_ID"):
        google.verify_credential("t", verify=lambda c, a: {})


def test_failed_check_is_logged_without_the_token(capsys):
    def too_early(credential, audience):
        raise ValueError("Token used too early, 1700000010 < 1700000000.")

    with pytest.raises(google.SignInFailed):
        google.verify_credential("secret-token", verify=too_early)
    log = capsys.readouterr().err
    assert "Token used too early" in log and "secret-token" not in log


def test_small_clock_difference_is_allowed():
    assert google.CLOCK_SKEW_SECONDS >= 10
