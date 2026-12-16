"""The skill coach, with a fake Gemini `post`: no key, no network, fictional CV text only."""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.ai import coach
from app.ai import review as review_module
from app.api import server
from app.roadmap.plan import RESOURCES, ROADMAPS

FAKE_KEY = "test-key-not-real"
CV = "Nika Example\nnika@example.com\nProjects\nBuilt 3 dashboards in Excel and SQL for a student club."
SAMPLE_PDF = Path(__file__).parent / "fixtures" / "sample_cv.pdf"


@pytest.fixture(autouse=True)
def fresh_state(monkeypatch, tmp_path):
    monkeypatch.setattr(review_module, "_calls_used", 0)
    monkeypatch.setattr(review_module, "ENV_FILE", tmp_path / ".env")
    monkeypatch.setattr(coach, "_plans", {})
    monkeypatch.setattr(coach, "_questions", {})
    for name in ("GEMINI_API_KEY", "GEMINI_MODEL", "LLM_CALLS_PER_SESSION"):
        monkeypatch.delenv(name, raising=False)


def answer(data) -> dict:
    return {"candidates": [{"content": {"parts": [{"text": json.dumps(data)}]}}]}


PLAN = {
    "summary": "Good start with SQL. Learn Python next.",
    "skills": [
        {"skill": "python", "status": "learn", "note": "Analysts automate reports with it.",
         "steps": ["Variables and lists", "Reading CSV files", "Loops", "too many"],
         "project": "Clean a public dataset. See https://evil.example/x"},
        {"skill": "excel", "status": "have", "note": "3 dashboards for a club.", "steps": ["x"]},
        {"skill": "sql", "status": "strengthen", "note": "Only simple queries.", "steps": ["JOINs"]},
        {"skill": "made-up", "status": "have", "note": "?"},
        {"skill": "excel", "status": "learn", "note": "duplicate"},
    ],
}


def test_plan_covers_every_role_skill_with_official_links():
    sent = {}

    def fake_post(url, payload, key):
        sent["payload"] = payload
        return answer(PLAN)

    plan = coach.skill_plan(CV, "data_analyst", "ka", post=fake_post, api_key=FAKE_KEY)
    body = json.dumps(sent["payload"], ensure_ascii=False)
    assert "nika@example.com" not in body and "Nika Example" not in body
    assert "Georgian" in sent["payload"]["systemInstruction"]["parts"][0]["text"]
    assert [step.skill for step in plan.skills][:3] == ["excel", "sql", "python"]  # have, strengthen, learn
    assert {step.skill for step in plan.skills} == set(ROADMAPS["data_analyst"])
    for step in plan.skills:
        assert step.link_url == RESOURCES[step.skill].url
    python = next(step for step in plan.skills if step.skill == "python")
    assert len(python.steps) == 3 and "http" not in python.project
    excel = next(step for step in plan.skills if step.skill == "excel")
    assert excel.steps == [] and excel.status == "have"


def test_same_cv_and_role_reuses_the_plan(monkeypatch):
    monkeypatch.setenv("LLM_CALLS_PER_SESSION", "1")
    calls = []

    def fake_post(url, payload, key):
        calls.append(1)
        return answer(PLAN)

    coach.skill_plan(CV, "data_analyst", "en", post=fake_post, api_key=FAKE_KEY)
    coach.skill_plan(CV, "data_analyst", "en", post=fake_post, api_key=FAKE_KEY)
    assert len(calls) == 1


def test_ask_removes_links_and_limits_questions():
    seen = []

    def fake_post(url, payload, key):
        seen.append(payload["contents"][0]["parts"][0]["text"])
        return answer({"answer": "Start with the Python Tutorial: https://docs.python.org/3/tutorial/ ."})

    history = [{"q": "my email is nika@example.com, what first?", "a": "SQL first."}]
    text = coach.ask_coach(CV, "data_analyst", "en", "How long for Python?", history,
                           post=fake_post, api_key=FAKE_KEY)
    assert "http" not in text and "Python Tutorial" in text
    assert "nika@example.com" not in seen[0]
    for _ in range(coach.QUESTIONS_PER_PLAN - 1):
        coach.ask_coach(CV, "data_analyst", "en", "More?", post=fake_post, api_key=FAKE_KEY)
    with pytest.raises(review_module.AIUnavailable, match="questions"):
        coach.ask_coach(CV, "data_analyst", "en", "One more?", post=fake_post, api_key=FAKE_KEY)
    assert coach.questions_left(CV, "data_analyst") == 0


def test_empty_question_and_unknown_role_are_refused():
    with pytest.raises(ValueError):
        coach.ask_coach(CV, "data_analyst", "en", "   ", api_key=FAKE_KEY)
    with pytest.raises(ValueError):
        coach.skill_plan(CV, "astronaut", "en", api_key=FAKE_KEY)


def test_plan_and_ask_endpoints(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", FAKE_KEY)

    def fake_post(url, payload, key):
        if "answer" in json.dumps(payload["generationConfig"]):
            return answer({"answer": "Practice JOINs on a small dataset."})
        return answer(PLAN)

    monkeypatch.setattr(review_module, "_post", fake_post)
    client = TestClient(server.app)
    files = {"file": ("cv.pdf", SAMPLE_PDF.read_bytes(), "application/pdf")}
    plan = client.post("/api/skills/plan", files=files, data={"role": "data_analyst", "lang": "en"})
    assert plan.status_code == 200
    body = plan.json()
    assert body["label"] and body["questions_left"] == coach.QUESTIONS_PER_PLAN
    assert all(step["link_url"].startswith("https://") for step in body["skills"])
    asked = client.post("/api/skills/ask", files=files,
                        data={"role": "data_analyst", "question": "What next?", "history": "not json"})
    assert asked.status_code == 200 and asked.json()["questions_left"] == coach.QUESTIONS_PER_PLAN - 1
    assert client.post("/api/skills/plan", files=files, data={"role": "nope"}).status_code == 404
    assert client.post("/api/skills/ask", files=files,
                       data={"role": "data_analyst", "question": " "}).status_code == 400
