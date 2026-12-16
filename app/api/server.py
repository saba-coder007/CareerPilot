"""CareerPilot backend: a small FastAPI server for the dashboard and Interview Climb.

Run it with scripts/run_local.py. It listens only on 127.0.0.1 and serves everything on one
address: the dashboard (index.html + game/), the question packs, and the /api endpoints.
Uploaded CVs are read in memory, redacted, sent to Gemini, and never saved or logged.
"""

import importlib.util
import json
import time
from dataclasses import asdict
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, RedirectResponse
from starlette.concurrency import run_in_threadpool

from app.ai import coach, interview
from app.ai.review import AIUnavailable, ai_status, review_cv
from app.api.auth_routes import router as auth_router
from app.cv import ocr
from app.cv.parse import MAX_BYTES, CVParseError, parse_cv
from app.cv.skills import SKILLS
from app.jobs.links import build_job_links
from app.jobs.roles import ROLES, ROLES_BY_KEY
from app.roadmap.plan import build_roadmap

ROOT = Path(__file__).resolve().parents[2]


def _load_site_files() -> tuple[dict[str, Path], dict[str, str]]:
    """Reuse the allow-list of public files from game/serve.py, so both servers serve the same."""
    spec = importlib.util.spec_from_file_location("game_serve", ROOT / "game" / "serve.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.FILES, module.TYPES


SITE_FILES, SITE_TYPES = _load_site_files()
LANGS = ("en", "ka")

# Only our own files may run in the page. AI text is shown with textContent, never as HTML.
# Only our own files and Google's sign-in library may run in the page.
# AI text is shown with textContent, never as HTML.
GOOGLE_GSI = "https://accounts.google.com/gsi/"
SECURITY_HEADERS = {
    "Content-Security-Policy": (
        f"default-src 'self'; script-src 'self' {GOOGLE_GSI}client; "
        # Google's sign-in library sets inline styles on its button, so styles allow 'unsafe-inline'.
        # Scripts stay strict: only our files and Google's library.
        f"style-src 'self' 'unsafe-inline' {GOOGLE_GSI}style; img-src 'self' data:; "
        f"connect-src 'self' {GOOGLE_GSI}; frame-src {GOOGLE_GSI}; object-src 'none'; "
        "base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
    ),
    "X-Content-Type-Options": "nosniff",
    # Google sign-in on http://localhost needs this referrer policy (see the GSI setup guide).
    "Referrer-Policy": "no-referrer-when-downgrade",
    "Cache-Control": "no-store",
}

app = FastAPI(title="CareerPilot", docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers.update(SECURITY_HEADERS)
    return response


def _lang(lang: str) -> str:
    return lang if lang in LANGS else "en"


def _role(key: str):
    role = ROLES_BY_KEY.get(key)
    if role is None:
        raise HTTPException(status_code=404, detail="Unknown role.")
    return role


@app.get("/api/health")
def health() -> dict:
    return {"ok": True, "ai": ai_status(), "ocr": ocr.status()}


@app.get("/api/roles")
def roles(lang: str = "en") -> list[dict]:
    return [{"key": role.key, "label": role.label(_lang(lang))} for role in ROLES]


async def _read_cv(file: UploadFile):
    """Read the uploaded CV in memory only.

    A CV with a page that cannot be read is refused: a score from half a CV would be wrong.
    The detail is a code that the page turns into a message in the user's language.
    """
    data = await file.read(MAX_BYTES + 1)  # read one byte more, so parse_cv sees "too large"
    try:
        parsed = await run_in_threadpool(parse_cv, file.filename or "", data)  # OCR can take seconds
    except CVParseError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    finally:
        del data
    if parsed.unreadable_pages:
        pages = ",".join(str(n) for n in parsed.unreadable_pages)
        why = "ocr" if ocr.status()["ready"] else "noocr"
        raise HTTPException(status_code=400, detail=f"unreadable_pages:{why}:{pages}")
    return parsed


@app.post("/api/cv/review")
async def cv_review(
    file: Annotated[UploadFile, File()], lang: Annotated[str, Form()] = "en"
) -> dict:
    parsed = await _read_cv(file)
    try:
        review = review_cv(parsed.text, _lang(lang))
    except AIUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    result = review.to_dict()
    result["roles"] = [
        {"key": key, "label": ROLES_BY_KEY[key].label(_lang(lang))} for key in review.roles
    ]
    result["empty_pages"] = parsed.empty_pages
    result["ocr_pages"] = parsed.ocr_pages
    return result


@app.post("/api/skills/plan")
async def skills_plan(
    file: Annotated[UploadFile, File()],
    role: Annotated[str, Form()],
    lang: Annotated[str, Form()] = "en",
) -> dict:
    """The skill coach's plan for one target role, with official free links."""
    chosen = _role(role)
    parsed = await _read_cv(file)
    try:
        plan = coach.skill_plan(parsed.text, chosen.key, _lang(lang))
    except AIUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    result = plan.to_dict()
    result["label"] = chosen.label(_lang(lang))
    result["questions_left"] = coach.questions_left(parsed.text, chosen.key)
    return result


@app.post("/api/skills/ask")
async def skills_ask(
    file: Annotated[UploadFile, File()],
    role: Annotated[str, Form()],
    question: Annotated[str, Form(max_length=coach.MAX_QUESTION)],
    lang: Annotated[str, Form()] = "en",
    history: Annotated[str, Form(max_length=20_000)] = "[]",
) -> dict:
    """One follow-up question to the skill coach. Nothing is stored."""
    chosen = _role(role)
    try:
        turns = json.loads(history)
    except ValueError:
        turns = []
    parsed = await _read_cv(file)
    try:
        answer = coach.ask_coach(
            parsed.text, chosen.key, _lang(lang), question, turns if isinstance(turns, list) else []
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except AIUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"answer": answer, "questions_left": coach.questions_left(parsed.text, chosen.key)}


@app.post("/api/interview/start")
async def interview_start(
    file: Annotated[UploadFile, File()],
    role: Annotated[str, Form()],
    lang: Annotated[str, Form()] = "en",
    kind: Annotated[str, Form()] = "mixed",
    count: Annotated[int, Form()] = 5,
) -> dict:
    """New mock interview questions from the CV and role. Nothing is stored."""
    chosen = _role(role)
    parsed = await _read_cv(file)
    started = time.monotonic()
    try:
        questions = interview.start_interview(parsed.text, chosen.key, _lang(lang), kind, count)
    except AIUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {
        "questions": [asdict(question) for question in questions],
        "label": chosen.label(_lang(lang)),
        "seconds": round(time.monotonic() - started, 1),
    }


@app.post("/api/interview/feedback")
async def interview_feedback(
    file: Annotated[UploadFile, File()],
    role: Annotated[str, Form()],
    qa: Annotated[str, Form(max_length=30_000)],
    lang: Annotated[str, Form()] = "en",
) -> dict:
    """Score the written answers of one mock interview. The answers are not stored."""
    chosen = _role(role)
    try:
        items = json.loads(qa)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Bad answers.") from exc
    parsed = await _read_cv(file)
    try:
        feedback = interview.interview_feedback(parsed.text, chosen.key, _lang(lang), items)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except AIUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return feedback.to_dict()


@app.get("/api/jobs")
def jobs(role: str, lang: str = "en") -> dict:
    chosen = _role(role)
    searches = [
        {"query": query, "links": [link.__dict__ for link in build_job_links(query)]}
        for query in chosen.queries
    ]
    return {"role": {"key": chosen.key, "label": chosen.label(_lang(lang))}, "searches": searches}


@app.get("/api/roadmap")
def roadmap(role: str, skills: Annotated[list[str] | None, Query()] = None) -> dict:
    _role(role)
    known = [skill for skill in skills or [] if skill in SKILLS]
    plan = build_roadmap(role, known)
    return {
        "have": [step.__dict__ for step in plan.have],
        "to_learn": [step.__dict__ for step in plan.to_learn],
        "total": plan.total,
    }


app.include_router(auth_router)


@app.get("/game", include_in_schema=False)
def game_redirect() -> RedirectResponse:
    return RedirectResponse("/game/")


@app.get("/{path:path}", include_in_schema=False)
def site_file(path: str) -> FileResponse:
    """Only files on the allow-list: no directory listings, no source outside it."""
    file = SITE_FILES.get("/" + path)
    if file is None or file.is_symlink() or not file.is_file():
        raise HTTPException(status_code=404, detail="Not found.")
    return FileResponse(file, media_type=SITE_TYPES[file.suffix])
