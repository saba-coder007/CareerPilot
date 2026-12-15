"""CareerPilot backend: a small FastAPI server for the web UI in app/web.

Run it with scripts/run_local.py. It listens only on 127.0.0.1.
Uploaded CVs are read in memory, sent only to the local AI, and never saved or logged.
"""

from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.ai.review import AIUnavailable, ai_status, review_cv
from app.cv.parse import MAX_BYTES, CVParseError, parse_cv
from app.cv.skills import SKILLS
from app.jobs.links import build_job_links
from app.jobs.roles import ROLES, ROLES_BY_KEY
from app.roadmap.plan import build_roadmap

WEB_DIR = Path(__file__).resolve().parent.parent / "web"
LANGS = ("en", "ka")

# Only our own files may run in the page. AI text is shown with textContent, never as HTML.
SECURITY_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
        "connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; "
        "form-action 'self'"
    ),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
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
    return {"ok": True, "ai": ai_status()}


@app.get("/api/roles")
def roles(lang: str = "en") -> list[dict]:
    return [{"key": role.key, "label": role.label(_lang(lang))} for role in ROLES]


@app.post("/api/cv/review")
async def cv_review(
    file: Annotated[UploadFile, File()], lang: Annotated[str, Form()] = "en"
) -> dict:
    data = await file.read(MAX_BYTES + 1)  # read one byte more, so parse_cv sees "too large"
    try:
        parsed = parse_cv(file.filename or "", data)
    except CVParseError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    finally:
        del data
    try:
        review = review_cv(parsed.text, _lang(lang))
    except AIUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    result = review.to_dict()
    result["roles"] = [
        {"key": key, "label": ROLES_BY_KEY[key].label(_lang(lang))} for key in review.roles
    ]
    result["empty_pages"] = parsed.empty_pages
    return result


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


@app.get("/", include_in_schema=False)
def index() -> FileResponse:
    return FileResponse(WEB_DIR / "index.html")


app.mount("/static", StaticFiles(directory=WEB_DIR), name="static")
