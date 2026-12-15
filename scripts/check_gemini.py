"""Check that this computer can talk to Gemini with the key in .env.

Run from the repository root:  .venv\\Scripts\\python scripts/check_gemini.py
Add --review to also send one short FICTIONAL CV and time the AI review (uses 1 free call).
It never prints the key. It only lists model names and the error type if something fails.
"""

import argparse
import json
import ssl
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.ai.review import API_ROOT, AIUnavailable, load_api_key, model_name, review_cv

FICTIONAL_CV = """Nika Example
Junior Data Analyst
Experience
Data Analyst Intern, Example Bank, 2024-2025
Built 12 Power BI dashboards for 3 teams and cut weekly report time by 40%.
Cleaned sales data with Python and pandas.
Education
BSc Computer Science, Example University, 2021-2025
Skills: Python, SQL, Excel, Power BI, Git"""


def try_review(lang: str) -> int:
    print("Sending a short fictional CV for review...", flush=True)
    started = time.monotonic()
    try:
        review = review_cv(FICTIONAL_CV, lang)
    except AIUnavailable as exc:
        print(f"FAIL after {time.monotonic() - started:.1f} s: {exc}")
        return 1
    print(f"OK: review in {time.monotonic() - started:.1f} s by {review.model}. Score {review.score}.")
    print(f"   {len(review.strengths)} strengths, {len(review.fixes)} fixes, roles: {review.roles}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Check the Gemini connection.")
    parser.add_argument("--review", action="store_true", help="also time one fictional review")
    parser.add_argument("--lang", choices=["en", "ka"], default="en", help="review language")
    args = parser.parse_args()
    key = load_api_key()
    print(f"Python: {sys.version.split()[0]}, OpenSSL: {ssl.OPENSSL_VERSION}")
    if not key:
        print("FAIL: no GEMINI_API_KEY in .env (did you save the file?)")
        return 1
    print(f"Key found: yes ({len(key)} characters). Model in use: {model_name()}")

    request = urllib.request.Request(f"{API_ROOT}?pageSize=200", headers={"x-goog-api-key": key})
    started = time.monotonic()
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        print(f"FAIL: Google answered HTTP {exc.code}. 400/403 = the key is wrong or deleted.")
        return 1
    except urllib.error.URLError as exc:
        print(f"FAIL: could not connect: {type(exc.reason).__name__}: {exc.reason}")
        return 1
    except Exception as exc:  # noqa: BLE001 - show any other problem by name
        print(f"FAIL: {type(exc).__name__}: {exc}")
        return 1

    seconds = time.monotonic() - started
    names = sorted(
        model["name"].removeprefix("models/")
        for model in data.get("models", [])
        if "generateContent" in model.get("supportedGenerationMethods", [])
    )
    print(f"OK: connected to Gemini in {seconds:.1f} s. {len(names)} models can generate text.")
    print("Model in use is available:", "yes" if model_name() in names else "NO")
    for name in names:
        if "flash" in name or "hydrogen" in name:
            print("  ", name)
    return try_review(args.lang) if args.review else 0


if __name__ == "__main__":
    sys.exit(main())
