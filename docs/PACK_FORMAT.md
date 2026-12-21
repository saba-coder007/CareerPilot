# Pack format (v1)

A **pack** is one JSON file in `packs/` with question rounds for Interview Climb.
It is the contract between the Python app (Saba Edisherashvili) and the game (Saba Kavtiashvili).
The machine-readable version is [`packs/pack.schema.json`](../packs/pack.schema.json).
If you change one, change the other in the same pull request.

## Top-level fields

| Field | Type | Rules |
|-------|------|-------|
| `schemaVersion` | number | Always `1` |
| `id` | string | `a-z`, `0-9`, `-`, 1-64 chars. Must equal the file name without `.json` |
| `title` | string | 1-80 chars, shown to players |
| `track` | string | e.g. `ml-engineer`, `data-analyst` (`a-z0-9-`) |
| `language` | `"en"` or `"ka"` | Language of prompts and answers |
| `reviewed` | boolean | `true` only after the other developer fact-checked it |
| `author` | string | Who wrote it (`a-z0-9-`) |
| `reviewer` | string | Required when `reviewed` is `true` |
| `rounds` | array | 1-50 rounds |

Unknown fields are rejected.

## Round

| Field | Rules |
|-------|-------|
| `prompt` | 1-200 chars. Must have objectively checkable answers ("Name a ..."). Open-ended or behavioral questions go to Coach, not to packs |
| `answers` | 8-200 answers (target: 12+) |

## Answer

| Field | Rules |
|-------|-------|
| `text` | 1-80 chars, the canonical answer shown in the study sheet |
| `tier` | `valley` (10), `foothill` (30), `ridge` (60), `summit` (85), `peak` (100) |
| `aliases` | 0-10 other accepted spellings, e.g. `["L2 regularization"]` for "Weight decay" |
| `note` | 1-200 chars, one-line explanation. Must be true and verifiable |

Tier guide: **valley** = what most juniors say first, **foothill** = correct and standard,
**ridge** = shows hands-on experience, **summit** = advanced, less commonly known,
**peak** = rare, senior-level or niche-but-real.

## Rules the schema cannot check (checked by validator code)

1. Every round should cover all five tiers.
2. No two answers or aliases in one round may normalize to the same key
   (normalization: see `game/src/engine/normalize.js`), e.g. "Scikit-learn" and "scikit learn".
3. Public demo packs are hand-written by us, never AI-generated, and must be `reviewed: true`.

## Review checklist (for the reviewer)

- [ ] Every note is factually correct (check a primary source if unsure)
- [ ] Tiers feel right: would a junior say this first? Is "peak" really rare but real?
- [ ] Common spellings are in `aliases`
- [ ] No real person's data, no copied text from other games or sites
