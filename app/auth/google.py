"""Check a "Sign in with Google" ID token on the server (Google Identity Services).

Docs: https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
"""

import sys

from google.auth.exceptions import TransportError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from app.ai.review import setting

ISSUERS = {"accounts.google.com", "https://accounts.google.com"}
# Home PC clocks are often a few seconds off; without this Google's token looks "used too early".
CLOCK_SKEW_SECONDS = 60


class SignInFailed(ValueError):
    pass


def client_id() -> str:
    """The OAuth client ID from .env (GOOGLE_CLIENT_ID). It is public, but still kept out of code."""
    return setting("GOOGLE_CLIENT_ID")


def verify_credential(credential: str, verify=None) -> dict:
    """Return the checked claims (sub, email, name). `verify` can be replaced in tests."""
    audience = client_id()
    if not audience:
        raise SignInFailed("Google sign-in is not set up. Add GOOGLE_CLIENT_ID to .env.")
    if not credential or len(credential) > 4096:
        raise SignInFailed("Google sign-in failed. Try again.")
    try:
        claims = (verify or _google_verify)(credential, audience)
    except TransportError as exc:
        _log_problem(exc)
        raise SignInFailed("Could not reach Google to check the sign-in. Check the internet.") from exc
    except ValueError as exc:
        _log_problem(exc)
        raise SignInFailed("Google sign-in failed. Try again.") from exc
    if claims.get("iss") not in ISSUERS or claims.get("aud") != audience:
        _log_problem("wrong issuer or audience (check GOOGLE_CLIENT_ID)")
        raise SignInFailed("Google sign-in failed. Try again.")
    if not claims.get("sub") or not claims.get("email") or not claims.get("email_verified"):
        raise SignInFailed("Your Google email is not verified.")
    name = claims.get("given_name") or claims.get("name") or claims["email"].split("@")[0]
    return {"sub": str(claims["sub"]), "email": str(claims["email"]), "name": str(name)[:60]}


def _google_verify(credential: str, audience: str) -> dict:
    # Checks the signature with Google's public keys, the audience and the expiry time.
    return id_token.verify_oauth2_token(
        credential, google_requests.Request(), audience, clock_skew_in_seconds=CLOCK_SKEW_SECONDS
    )


def _log_problem(reason) -> None:
    """Print why sign-in failed to the server window. Never the token itself."""
    text = str(reason)
    if "segment" in text.lower():  # parse errors can quote part of the token
        text = "the token could not be read"
    print(f"[CareerPilot] Google sign-in failed: {type(reason).__name__}: {text[:160]}", file=sys.stderr)
