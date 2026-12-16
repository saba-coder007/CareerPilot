"""Backend endpoints. The AI is replaced by a fake, so tests need no key and no internet."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.ai.review import AIUnavailable, Review
from app.api import server

SAMPLE_PDF = Path(__file__).parent / "fixtures" / "sample_cv.pdf"


@pytest.fixture
def client():
    return TestClient(server.app)


def test_local_scan_removed(client):
    assert client.post("/api/cv/skills").status_code in (404, 405)


def fake_review(text, lang):
    return Review(72, "ok", ["a"], [], ["python", "sql"], ["data_analyst"], redacted=3)


def test_dashboard_has_security_headers(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "game/src/main.js" in response.text
    assert "script-src 'self'" in response.headers["content-security-policy"]
    assert response.headers["x-content-type-options"] == "nosniff"


def test_game_and_its_files_are_served(client):
    assert client.get("/game", follow_redirects=False).headers["location"] == "/game/"
    assert client.get("/game/").status_code == 200
    script = client.get("/game/src/main.js")
    assert script.status_code == 200
    assert script.headers["content-type"].startswith("text/javascript")
    assert client.get("/game/questions/sql.json").status_code == 200


def test_files_outside_the_allow_list_are_hidden(client):
    for path in ("/.env", "/app/api/server.py", "/game/serve.py", "/requirements.txt", "/../x",
                 "/data/careerpilot.db", "/data/session.key"):
        assert client.get(path).status_code == 404, path


def test_api_docs_are_off(client):
    assert client.get("/docs").status_code == 404


def test_health_never_shows_the_key(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "secret-value")
    body = client.get("/api/health").text
    assert "secret-value" not in body
    assert '"key_set":true' in body


def test_roles_in_both_languages(client):
    en = client.get("/api/roles?lang=en").json()
    ka = client.get("/api/roles?lang=ka").json()
    assert en[0]["key"] == ka[0]["key"] == "data_analyst"
    assert en[0]["label"] != ka[0]["label"]


def test_cv_review_returns_ai_result(client, monkeypatch):
    monkeypatch.setattr(server, "review_cv", fake_review)
    with SAMPLE_PDF.open("rb") as file:
        response = client.post(
            "/api/cv/review", files={"file": ("cv.pdf", file, "application/pdf")}, data={"lang": "ka"}
        )
    assert response.status_code == 200
    body = response.json()
    assert body["score"] == 72
    assert body["roles"] == [{"key": "data_analyst", "label": "მონაცემთა ანალიტიკოსი"}]
    assert body["redacted"] == 3


def test_wrong_file_type_is_rejected(client):
    response = client.post("/api/cv/review", files={"file": ("cv.txt", b"hello", "text/plain")})
    assert response.status_code == 400
    assert "PDF and DOCX" in response.json()["detail"]


def test_too_large_file_is_rejected(client):
    big = b"%PDF-" + b"0" * (5 * 1024 * 1024)
    response = client.post("/api/cv/review", files={"file": ("cv.pdf", big, "application/pdf")})
    assert response.status_code == 400
    assert "5 MB" in response.json()["detail"]


def test_ai_problem_is_503(client, monkeypatch):
    def broken(text, lang):
        raise AIUnavailable("No Gemini API key.")

    monkeypatch.setattr(server, "review_cv", broken)
    with SAMPLE_PDF.open("rb") as file:
        response = client.post("/api/cv/review", files={"file": ("cv.pdf", file)})
    assert response.status_code == 503
    assert response.json()["detail"] == "No Gemini API key."


def test_job_links_for_a_role(client):
    body = client.get("/api/jobs?role=data_analyst&lang=ka").json()
    urls = [link["url"] for search in body["searches"] for link in search["links"]]
    assert "https://myjobs.ge/vacancy?keyword=analyst" in urls
    assert all(url.startswith("https://") for url in urls)


def test_unknown_role_is_404(client):
    assert client.get("/api/jobs?role=nope").status_code == 404
    assert client.get("/api/roadmap?role=nope").status_code == 404


def test_roadmap_marks_known_skills(client):
    body = client.get("/api/roadmap?role=data_analyst&skills=sql&skills=python&skills=<b>").json()
    assert [step["skill"] for step in body["have"]] == ["sql", "python"]
    assert body["total"] == 6


def test_cv_with_an_unreadable_page_is_not_scored(client, monkeypatch):
    from io import BytesIO

    from pypdf import PdfReader, PdfWriter

    from app.cv import ocr

    monkeypatch.setattr(ocr, "tesseract_cmd", lambda: None)
    called = []
    monkeypatch.setattr(server, "review_cv", lambda *args: called.append(args))
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)  # page 1: a "picture" with no text
    for page in PdfReader(SAMPLE_PDF).pages:
        writer.add_page(page)
    buffer = BytesIO()
    writer.write(buffer)
    answer = client.post(
        "/api/cv/review", files={"file": ("cv.pdf", buffer.getvalue(), "application/pdf")}
    )
    assert answer.status_code == 400
    assert answer.json()["detail"] == "unreadable_pages:noocr:1"
    assert called == []  # no AI call for half a CV


def test_health_reports_ocr(client):
    assert set(client.get("/api/health").json()["ocr"]) == {"ready", "languages"}
