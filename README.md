# CareerPilot

Helps CS/AI juniors in Georgia (especially Tbilisi) get noticed and prepare for interviews.

> Status: early development (v0.1.0 MVP in progress).

## Skill Insights and practice

CV Analyzer uses the existing backend review only. There is no local scan fallback. **Skill Insights** also works without a CV.

Choose a target role and add LeetCode solved counts manually or try the labeled sample. The optional username is a label only. CV data and manual counts clear on page refresh. A skill missing from the CV review is not proof of a knowledge gap.

The dashboard tracks first-try accuracy over the last ten completed climbs. After six attempts at a topic it compares the latest three with the previous three. Personalized drills aim for four questions below 60% accuracy, two developing questions and one retention question (80% or higher with at least three attempts). Fresh questions and untested topics fill gaps. These drills do not spend daily attempts.

The trophy opens local leaderboards for daily bests and recent Skill Insights drills. For a same-day comparison use **Copy result** on a completed daily report and paste the shared text into **Friends**. The code contains the pack, date and 14 hit or miss markers. Friend results are unverified, clear on refresh and never go to a public board.

## What it does

Everything starts from the CV you upload, on one address (one browser tab):

- **AI CV review:** upload a PDF or DOCX. Google Gemini gives a score, strengths, fixes and the roles that fit.
- **Find jobs:** for those roles, plain links to the search pages of myjobs.ge and hr.ge (no scraping, not affiliated).
- **Learning roadmap:** the key skills for the role, which ones your CV already shows, and free official links for the rest.
- **Interview Climb** has one Daily Climb with 14 increasingly difficult questions about CS and AI. Each round offers four choices and 25 seconds. Each hit earns 50 points and 350 m. A perfect 700 reaches the summit. Questions rotate at midnight and noon in Tbilisi. Five attempts reset at midnight. Personalized drills start in Skill Insights.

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

`python game/serve.py --port 8000` still serves the dashboard and game without the backend (no CV review, no job links).
See the [Georgian walkthrough](game/README.md) for the game's tests and implementation details.

The [daily challenge](game/src/engine/challenge.js) draws from the shared [question bank](game/questions) and adds hardware, systems, theory and applied AI questions. Skill Insights uses 525 short-answer questions. Previous results remain readable. Questions are in English and await independent review. The interface is available in English and Georgian.

## Privacy

CVs and pasted text are processed in memory only and never stored. See [PRIVACY.md](PRIVACY.md).

## Disclaimer

CareerPilot gives no job guarantee and is not career or legal advice. AI-generated drafts may be wrong.

## Authors and contributions

- **saba-coder007** - app (CV, job links)
- **Dev B** - game (Interview Climb)

## License

[MIT](LICENSE)
