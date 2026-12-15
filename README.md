# CareerPilot

Helps CS/AI juniors in Georgia (especially Tbilisi) get noticed and prepare for interviews.

> Status: early development (v0.1.0 MVP in progress).

## Features (MVP)

- **CV Analyzer** - upload PDF/DOCX, get a transparent rule-based score.
- **Find jobs** - one-click searches on Georgian job sites (link-out only, nothing is scraped).
- **Interview Climb** - a short daily game: name the deepest answer you know and climb the mountain.

## Quick start

The frontend demo uses sample data. With Node.js 24 and npm installed, run these commands from the project root.

```sh
cd app/ui
npm ci
npm run dev
```

Open the local address printed by Vite. Run `npm run build` in the same directory to type-check and build the UI.

## Privacy

CVs and pasted text are processed in memory only and never stored. See [PRIVACY.md](PRIVACY.md).

## Disclaimer

CareerPilot gives no job guarantee and is not career or legal advice. AI-generated drafts may be wrong.

## Credits

Inspired by the daily rare-answer game format of Krillion (krillion.io). Not affiliated.

## Authors and contributions

- **saba-coder007** - app (CV, job links)
- **Dev B** - game (Interview Climb)

## License

[MIT](LICENSE)
