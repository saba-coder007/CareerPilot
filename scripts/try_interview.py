"""Try the mock interview in the terminal before the page exists (uses 2 free Gemini calls).

Run from the repository root:
    .venv\\Scripts\\python scripts/try_interview.py
Options: --lang ka, --kind hr|tech|mixed, --count 3|5, --role data_analyst,
--cv path\\to\\cv.pdf (default: the fictional demo CV), --auto (sample answers, no typing).
Type each answer and press Enter. An empty answer skips the question.
"""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.ai import interview
from app.ai.review import AIUnavailable
from app.cv.parse import parse_cv
from app.jobs.roles import ROLES_BY_KEY

DEMO_CV = Path(__file__).resolve().parents[1] / "docs" / "demo" / "demo_cv_fictional.docx"
SAMPLE_ANSWER = (
    "In my internship I built a weekly sales dashboard in Excel. The managers needed numbers faster, "
    "so I wrote SQL queries and cut the monthly report from 3 days to 4 hours."
)


def main() -> int:
    parser = argparse.ArgumentParser(description="Try the mock interview in the terminal.")
    parser.add_argument("--lang", choices=["en", "ka"], default="en")
    parser.add_argument("--kind", choices=list(interview.KINDS), default="mixed")
    parser.add_argument("--count", type=int, choices=list(interview.COUNTS), default=3)
    parser.add_argument("--role", choices=sorted(ROLES_BY_KEY), default="data_analyst")
    parser.add_argument("--cv", type=Path, default=DEMO_CV)
    parser.add_argument("--auto", action="store_true", help="use a sample answer instead of typing")
    args = parser.parse_args()

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # Georgian text in PowerShell
    if hasattr(sys.stdin, "reconfigure"):
        sys.stdin.reconfigure(encoding="utf-8")
    parsed = parse_cv(args.cv.name, args.cv.read_bytes())
    try:
        questions = interview.start_interview(parsed.text, args.role, args.lang, args.kind, args.count)
    except AIUnavailable as exc:
        print(f"FAIL: {exc}")
        return 1

    qa = []
    for number, question in enumerate(questions, 1):
        print(f"\nQuestion {number}/{len(questions)} [{question.kind}]: {question.text}")
        print(f"  Tip: {question.tip}")
        answer = SAMPLE_ANSWER if args.auto else input("  Your answer: ")
        if args.auto:
            print(f"  Your answer: {answer}")
        qa.append({"id": question.id, "question": question.text, "answer": answer})

    print("\nAsking the AI for feedback...")
    try:
        feedback = interview.interview_feedback(parsed.text, args.role, args.lang, qa)
    except (AIUnavailable, ValueError) as exc:
        print(f"FAIL: {exc}")
        return 1
    print(f"\nScore: {feedback.score}/100 in {feedback.seconds} s")
    for name, value in feedback.parts.items():
        print(f"  {name:<10} {'#' * value}{'.' * (interview.PART_MAX - value)} {value}/20")
    print(f"\n{feedback.summary}")
    for number, item in enumerate(feedback.answers, 1):
        print(f"\nQuestion {number}:")
        print(f"  Good:    {item.good}")
        print(f"  Improve: {item.improve}")
        print(f"  Better:  {item.better}")
    print("\nNext steps:")
    for step in feedback.next_steps:
        print(f"  - {step}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
