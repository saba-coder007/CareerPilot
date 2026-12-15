"""Sign in with Google and save game progress for signed-in users."""

from typing import Annotated

from fastapi import APIRouter, Body, Cookie, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool

from app.auth import session, store
from app.auth.google import SignInFailed, client_id, verify_credential

router = APIRouter(prefix="/api")


def _same_origin(request: Request) -> None:
    """Changes are accepted only from our own page (simple CSRF protection)."""
    origin = request.headers.get("origin")
    expected = f"{request.url.scheme}://{request.headers.get('host', '')}"
    if origin != expected:
        raise HTTPException(status_code=403, detail="Wrong origin.")


def _current_user(token: str | None) -> dict:
    user_id = session.read_token(token)
    user = store.get_user(user_id) if user_id else None
    if not user:
        raise HTTPException(status_code=401, detail="Not signed in.")
    return user


def _public(user: dict) -> dict:
    return {"name": user["name"], "email": user["email"]}


SessionCookie = Annotated[str | None, Cookie(alias=session.COOKIE)]


@router.get("/auth/config")
def auth_config() -> dict:
    return {"google_client_id": client_id() or None}


@router.post("/auth/google")
async def sign_in(
    request: Request, response: Response, credential: Annotated[str, Body(embed=True)]
) -> dict:
    _same_origin(request)
    try:
        claims = await run_in_threadpool(verify_credential, credential)
    except SignInFailed as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    user_id = store.upsert_user(claims["sub"], claims["email"], claims["name"])
    response.set_cookie(
        session.COOKIE,
        session.make_token(user_id),
        max_age=session.MAX_AGE_SECONDS,
        httponly=True,
        samesite="lax",
        path="/",
    )
    return _public(store.get_user(user_id))


@router.post("/auth/logout")
def sign_out(request: Request, response: Response) -> dict:
    _same_origin(request)
    response.delete_cookie(session.COOKIE, path="/")
    return {"ok": True}


@router.get("/me")
def me(cp_session: SessionCookie = None) -> dict:
    return _public(_current_user(cp_session))


@router.get("/progress")
def get_progress(cp_session: SessionCookie = None) -> dict:
    user = _current_user(cp_session)
    return store.load_progress(user["id"]) or {"progress": None, "updated_at": None}


@router.put("/progress")
def put_progress(
    request: Request, progress: Annotated[dict, Body(embed=True)], cp_session: SessionCookie = None
) -> dict:
    _same_origin(request)
    user = _current_user(cp_session)
    try:
        updated = store.save_progress(user["id"], progress)
    except store.ProgressTooLarge as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc
    return {"updated_at": updated}


@router.delete("/account")
def delete_account(request: Request, response: Response, cp_session: SessionCookie = None) -> dict:
    """Forget the user and their saved progress on this computer."""
    _same_origin(request)
    user = _current_user(cp_session)
    store.delete_user(user["id"])
    response.delete_cookie(session.COOKIE, path="/")
    return {"ok": True}
