"""Mock interview, with a fake Gemini `post`: no key, no network, fictional CV text only."""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.ai import interview
from app.ai import review as review_module
from app.api import server

FAKE_KEY = "test-key-not-real"
CV = "Nika Example\nnika@example.com\n+995 555 12 34 56\nProjects\nBuilt 3 dashboards in Excel and SQL for a student club."
SAMPLE_PDF = Path(__file__).parent / "fixtures" / "sample_cv.pdf"
LONG = "In my student club project I built three Excel dashboards and cut report time by half."


@pytest.fixture(autouse=True)
def fresh_state(monkeypatch, tmp_path):
    monkeypatch.setattr(review_module, "_calls_used", 0)
    monkeypatch.setattr(review_module, "ENV_FILE", tmp_path / ".env")
    monkeypatch.setattr(interview, "_asked", {})
    for name in ("GEMINI_API_KEY", "GEMINI_MODEL", "LLM_CALLS_PER_SESSION"):
        monkeypatch.delenv(name, raising=False)


def answer(data) -> dict:
    return {"candidates": [{"content": {"parts": [{"text": json.dumps(data)}]}}]}


QUESTIONS = {
    "questions": [
        {"text": "Tell me about  the dashboards you built.", "kind": "hr", "tip": "Use STAR."},
        {"text": "How would you JOIN two tables? See https://evil.example", "kind": "tech", "tip": "Explain."},
        {"text": "Tell me about the dashboards you built.", "kind": "hr", "tip": "duplicate"},
        {"text": "Why data analysis?", "kind": "weird", "tip": ""},
        {"text": "", "kind": "hr", "tip": "empty"},
        {"text": "Describe a conflict in a team.", "kind": "hr", "tip": "Be honest."},
        {"text": "One too many?", "kind": "hr", "tip": ""},
    ]
}


def test_questions_are_cleaned_and_personal_details_never_sent():
    sent = {}

    def fake_post(url, payload, key):
        sent["payload"] = payload
        return answer(QUESTIONS)

    questions = interview.start_interview(CV, "data_analyst", "ka", "mixed", 3, post=fake_post, api_key=FAKE_KEY)
    body = json.dumps(sent["payload"], ensure_ascii=False)
    assert "nika@example.com" not in body and "Nika Example" not in body and "555 12 34" not in body
    assert "Georgian" in sent["payload"]["systemInstruction"]["parts"][0]["text"]
    assert [q.id for q in questions] == ["q1", "q2", "q3"]
    assert questions[0].text == "Tell me about the dashboards you built."
    assert "http" not in questions[1].text and questions[1].kind == "tech"
    assert questions[2].kind == "hr"  # unknown kind falls back


def test_next_round_asks_the_model_for_different_questions():
    prompts = []

    def fake_post(url, payload, key):
        prompts.append(payload["contents"][0]["parts"][0]["text"])
        return answer(QUESTIONS)

    interview.start_interview(CV, "data_analyst", "en", "hr", 3, post=fake_post, api_key=FAKE_KEY)
    interview.start_interview(CV, "data_analyst", "en", "hr", 3, post=fake_post, api_key=FAKE_KEY)
    assert "(none)" in prompts[0]
    assert "Tell me about the dashboards you built." in prompts[1]


def test_bad_kind_and_count_fall_back_to_defaults():
    sent = {}

    def fake_post(url, payload, key):
        sent["payload"] = payload
        return answer(QUESTIONS)

    questions = interview.start_interview(CV, "data_analyst", "en", "drop table", 99, post=fake_post, api_key=FAKE_KEY)
    assert len(questions) == 5
    system = sent["payload"]["systemInstruction"]["parts"][0]["text"]
    assert "Ask exactly 5 questions" in system and "Mix behavioural" in system


FEEDBACK = {
    "parts": {"relevance": 15, "structure": 25, "evidence": -3, "depth": "12", "clarity": 14.7},
    "summary": "Good examples, add numbers. https://evil.example",
    "answers": [
        {"id": "q2", "good": "", "improve": "Answer the question.", "better": "Explain a JOIN key."},
        {"id": "q1", "good": "Real project.", "improve": "Add the result.", "better": "Say what changed."},
        {"id": "q9", "good": "x", "improve": "x", "better": "x"},
    ],
    "next_steps": ["Practise STAR", "Learn JOINs", "Time yourself", "too many"],
}


def test_feedback_score_is_the_sum_of_clamped_parts_and_answers_are_redacted():
    sent = {}

    def fake_post(url, payload, key):
        sent["payload"] = payload
        return answer(FEEDBACK)

    qa = [
        {"id": "q1", "question": "Tell me about your dashboards.", "answer": LONG + " Mail me at nika@example.com"},
        {"id": "q2", "question": "How would you JOIN two tables?", "answer": "idk"},
    ]
    result = interview.interview_feedback(CV, "data_analyst", "en", qa, post=fake_post, api_key=FAKE_KEY)
    body = json.dumps(sent["payload"], ensure_ascii=False)
    assert "nika@example.com" not in body
    user = sent["payload"]["contents"][0]["parts"][0]["text"]
    assert '"answer": ""' in user and "idk" not in user  # too short: sent as skipped
    assert result.parts == {"relevance": 15, "structure": 20, "evidence": 0, "depth": 0, "clarity": 14}
    assert result.score == 49
    assert [a.id for a in result.answers] == ["q1", "q2"]
    assert result.answers[0].good == "Real project."
    assert "http" not in result.summary
    assert result.next_steps == ["Practise STAR", "Learn JOINs", "Time yourself"]


def test_no_real_answer_means_no_ai_call():
    def fake_post(url, payload, key):
        raise AssertionError("should not call the AI")

    qa = [{"id": "q1", "question": "Why this role?", "answer": "  "}, {"id": "q2", "question": "Hi?", "answer": "ok"}]
    with pytest.raises(ValueError):
        interview.interview_feedback(CV, "data_analyst", "en", qa, post=fake_post, api_key=FAKE_KEY)
    with pytest.raises(ValueError):
        interview.interview_feedback(CV, "data_analyst", "en", "not a list", post=fake_post, api_key=FAKE_KEY)


def test_unknown_role_is_refused():
    with pytest.raises(ValueError):
        interview.start_interview(CV, "astronaut", "en", api_key=FAKE_KEY)


def test_api_start_and_feedback(monkeypatch):
    replies = [answer(QUESTIONS), answer(FEEDBACK)]
    monkeypatch.setenv("GEMINI_API_KEY", FAKE_KEY)
    monkeypatch.setattr(review_module, "_post", lambda url, payload, key: replies.pop(0))
    client = TestClient(server.app)
    pdf = SAMPLE_PDF.read_bytes()

    start = client.post(
        "/api/interview/start",
        files={"file": ("cv.pdf", pdf, "application/pdf")},
        data={"role": "data_analyst", "lang": "en", "kind": "tech", "count": "3"},
    )
    assert start.status_code == 200, start.text
    questions = start.json()["questions"]
    assert len(questions) == 3 and set(questions[0]) == {"id", "text", "kind", "tip"}

    qa = [{"id": q["id"], "question": q["text"], "answer": LONG} for q in questions]
    feedback = client.post(
        "/api/interview/feedback",
        files={"file": ("cv.pdf", pdf, "application/pdf")},
        data={"role": "data_analyst", "lang": "en", "qa": json.dumps(qa)},
    )
    assert feedback.status_code == 200, feedback.text
    body = feedback.json()
    assert set(body) >= {"score", "parts", "summary", "answers", "next_steps", "seconds"}
    assert [a["id"] for a in body["answers"]] == ["q1", "q2", "q3"]


def test_api_feedback_errors():
    client = TestClient(server.app)
    pdf = SAMPLE_PDF.read_bytes()
    bad = client.post(
        "/api/interview/feedback",
        files={"file": ("cv.pdf", pdf, "application/pdf")},
        data={"role": "data_analyst", "qa": "{not json"},
    )
    assert bad.status_code == 400
    unknown = client.post(
        "/api/interview/start",
        files={"file": ("cv.pdf", pdf, "application/pdf")},
        data={"role": "astronaut"},
    )
    assert unknown.status_code == 404
