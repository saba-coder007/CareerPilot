# CareerPilot

Helps CS/AI juniors in Georgia (especially Tbilisi) get noticed and prepare for interviews.

> Status: early development (v0.1.0 MVP in progress).

## Static dashboard preview

- **CV Analyzer** checks pasted text in the browser and explains four scoring criteria.
- **Find jobs** lets you search, filter and save sample roles in Georgia.
- **Interview Climb** includes a seven-round daily challenge, practice and short-answer drills.

## CareerPilot app (backend + web UI)

- **Backend:** FastAPI in `app/api/server.py`. It reads PDF/DOCX CVs in memory, asks Google Gemini for a review, and serves job search links and learning roadmaps.
- **Web UI:** plain HTML/CSS/JS in `app/web/`, served by the backend. English and Georgian.
- **AI review:** `app/ai/review.py`. Before the CV is sent, `app/ai/redact.py` removes the name, email, phone, links, ID, birth date and address lines. See [PRIVACY.md](PRIVACY.md).

### Gemini API key (free)

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey) (18+ only).
2. Copy `.env.example` to `.env` in the repo root and put the key there. `.env` is ignored by git: never commit a key.

## Run everything locally (app + game)

One command starts the backend + web UI and the Interview Climb game on your own computer and opens the app in the browser. The app's "Play Interview Climb" button opens the game. Both servers listen only on `127.0.0.1`. Press Ctrl+C to stop them.

```sh
python -m pip install -r requirements.txt
python scripts/run_local.py
```

- CareerPilot app: http://localhost:8501/
- Game: http://localhost:8000/game/

For demos use the fictional CV in [docs/demo](docs/demo/), never a real one.

## Start the static dashboard

Run the static preview from the project root with Python 3.12. The preview only serves the site files on loopback. No JavaScript installation or build is required.

```sh
python game/serve.py --port 8000
```

Open [CareerPilot](http://localhost:8000/) or [Interview Climb](http://localhost:8000/game/). Both entry points share the same navigation and progress on the same origin. A daily start uses one of five attempts. Practice and drills are unlimited. Daily attempts reset at midnight in Tbilisi.

See the [Georgian walkthrough](game/README.md) for tests and implementation details. The existing optional Vite entry under `app/ui` loads the same modules.

Daily and practice use the unreviewed [development pack](packs/dev-sample.json) in the [v1 format](docs/PACK_FORMAT.md). Quick drills use 525 separate [short-answer questions](game/questions). Both sets are AI-generated development material pending independent fact-checking. The interface is available in English and Georgian. The question content is English.

## Privacy

CVs and pasted text are processed in memory only and never stored. See [PRIVACY.md](PRIVACY.md).

## Disclaimer

CareerPilot gives no job guarantee and is not career or legal advice. AI-generated drafts may be wrong.

## Authors and contributions

- **saba-coder007** - app (CV, job links)
- **Dev B** - game (Interview Climb)

## License

[MIT](LICENSE)
