"""Signed session cookie: "user_id.expiry.signature" (HMAC-SHA256). No password is ever stored.

The signing key is random, kept in data/session.key (ignored by git), and made on first run.
"""

import hashlib
import hmac
import secrets
import time

from app.auth.store import data_dir

COOKIE = "cp_session"
MAX_AGE_SECONDS = 30 * 24 * 3600


def _key() -> bytes:
    path = data_dir() / "session.key"
    if not path.is_file():
        path.write_text(secrets.token_hex(32), encoding="ascii")
        try:
            path.chmod(0o600)
        except OSError:
            pass  # Windows keeps its own file permissions
    return bytes.fromhex(path.read_text(encoding="ascii").strip())


def _signature(payload: str) -> str:
    return hmac.new(_key(), payload.encode("ascii"), hashlib.sha256).hexdigest()


def make_token(user_id: int, now: float | None = None) -> str:
    expires = int((now or time.time()) + MAX_AGE_SECONDS)
    payload = f"{user_id}.{expires}"
    return f"{payload}.{_signature(payload)}"


def read_token(token: str | None, now: float | None = None) -> int | None:
    """The user id, or None if the cookie is missing, changed or expired."""
    if not token or token.count(".") != 2:
        return None
    user_id, expires, signature = token.split(".")
    if not (user_id.isdigit() and expires.isdigit()):
        return None
    if not hmac.compare_digest(signature, _signature(f"{user_id}.{expires}")):
        return None
    if int(expires) < (now or time.time()):
        return None
    return int(user_id)
