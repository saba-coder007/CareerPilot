# CareerPilot

Helps CS/AI juniors in Georgia (especially Tbilisi) get noticed and prepare for interviews.

> Status: early development (v0.1.0 MVP in progress).

## Skill Insights (AI skills coach)

Skill Insights has three steps:

1. **Your CV.** Upload it here or in AI CV review. The same file is used on every page.
2. **The job you aim for.** Roles that fit your CV come first. Any other role can be picked from the list.
3. **Your skills plan.** The AI coach sorts the key skills of that role into *already shown*, *make stronger* and *learn next, in order*. Each skill gets a short reason, up to three first steps, a practice project and one free official guide from [`app/roadmap/plan.py`](app/roadmap/plan.py). The AI never writes links itself.

Below the plan you can ask the coach up to five questions per CV and role. Answers stay on skills and learning. Skill Insights has no game parts. The plan and the answers are AI advice and can be wrong.

## Interview Climb practice

The dashboard tracks first-try accuracy over the last ten completed climbs. After six attempts at a topic it compares the latest three with the previous three. Personalized drills aim for four questions below 60% accuracy, two developing questions and one retention question (80% or higher with at least three attempts). Fresh questions and untested topics fill gaps. These drills do not spend daily attempts.

The trophy opens local leaderboards for daily bests and recent drills. For a same-day comparison use **Copy result** on a completed daily report and paste the shared text into **Friends**. The code contains the pack, date and 14 hit or miss markers. Friend results are unverified, clear on refresh and never go to a public board.

## What it does

Everything starts from the CV you upload, on one address (one browser tab):

- **AI CV review:** upload a PDF or DOCX. Google Gemini gives a score, strengths, fixes and the roles that fit. On the same page, job search links for the chosen role open myjobs.ge and hr.ge (plain links, no scraping, not affiliated).
- **Skill Insights:** pick the job you aim for. The AI coach shows which skills your CV already proves, what to strengthen and a learning roadmap in order, with free official links. If the AI is unavailable, the basic roadmap still shows.
- **Mock Interview:** the AI asks 3 or 5 HR, technical or mixed questions from your CV and role. You answer in writing and get a 0-100 score (relevance, structure, evidence, depth, clarity) with tips for every answer. Two AI calls per interview. Backend: `POST /api/interview/start` and `POST /api/interview/feedback`.
- **Interview Climb** has one Daily Climb with 14 increasingly difficult questions about CS and AI. Each round offers four choices and 25 seconds. Each hit earns 50 points and 350 m. A perfect 700 reaches the summit. Questions rotate at midnight and noon in Tbilisi. Five attempts reset at midnight.

## How it is built

- **Backend:** FastAPI in `app/api/server.py`. It reads CVs in memory, asks Gemini for the review (`app/ai/review.py`), serves job links and roadmaps, and serves the dashboard and game files.
- **Privacy:** before the CV is sent, `app/ai/redact.py` removes the name, email, phone, links, ID, birth date and address lines. See [PRIVACY.md](PRIVACY.md).
- **Dashboard and game:** plain JavaScript in `game/` (no build step), styles in `app/ui/src/styles.css` and `game/styles.css`. English and Georgian.

### Gemini API key (free)

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey) (18+ only).
2. Copy `.env.example` to `.env` in the repo root and put the key there. `.env` is ignored by git: never commit a key.
3. Check it: `python scripts/check_gemini.py --review` (sends one short fictional CV).

## Run locally

```sh
python -m pip install -r requirements.txt
python scripts/run_local.py
```

This starts one server on `127.0.0.1` and opens http://localhost:8501/ in the browser. Press Ctrl+C to stop it.

For demos use the fictional CV in [docs/demo](docs/demo/), never a real one.

### Reading CV pages that are pictures (optional, free)

Some CVs (Canva, scans, "Print to PDF") have pages where the text is a picture. CareerPilot then refuses to score the CV, because a score for half a CV would be wrong. To read such pages, install the free open-source [Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki) and the English and Georgian language files. Everything runs on your computer and nothing extra is sent anywhere.

```sh
winget install --id UB-Mannheim.TesseractOCR -e
python scripts/get_ocr_languages.py
```

The second command downloads `eng` and `kat` from the official [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast) repository into the gitignored `data/tessdata/` and checks their SHA-256. `http://localhost:8501/api/health` shows `"ocr": {"ready": true}` when it works.

`python game/serve.py --port 8000` still serves the dashboard and game without the backend (no CV review, no job links).
See the [Georgian walkthrough](game/README.md) for the game's tests and implementation details.

The [daily challenge](game/src/engine/challenge.js) draws from the shared [question bank](game/questions) and adds hardware, systems, theory and applied AI questions. Personalized drills use 525 short-answer questions. Previous results remain readable. Questions are in English and await independent review. The interface is available in English and Georgian.

## Privacy

CVs and pasted text are processed in memory only and never stored. See [PRIVACY.md](PRIVACY.md).

## Disclaimer

CareerPilot gives no job guarantee and is not career or legal advice. AI-generated drafts may be wrong.

## Authors and contributions

- **Saba Edisherashvili** ([saba-coder007](https://github.com/saba-coder007)) - app (CV, job links)
- **Saba Kavtiashvili** - game (Interview Climb)

## License

[MIT](LICENSE)
