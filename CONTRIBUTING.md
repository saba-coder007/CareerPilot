# Contributing

## Workflow (GitHub Flow)

1. Pick or open an issue.
2. Update main: `git switch main` then `git pull`.
3. Create a branch: `git switch -c feat/<dev>-<topic>`.
4. Make small commits using Conventional Commits:
   `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.
5. Before every commit: `git status` and `git diff --staged`.
6. Push and open a pull request (draft while unfinished). Fill in the template.
7. The **other** developer reviews: checks out the branch, runs it, leaves at least 1 question and 1 suggestion.
8. Squash merge, delete the branch, both pull main.

## Rules

- No direct pushes to `main`.
- Never approve your own pull request.
- Keep pull requests under ~300 changed lines.
- Until we are comfortable, merge `main` into the feature branch instead of rebasing.
- Never commit real CVs, scraped data, `.env` or keys.
- Content packs: one writes, the other fact-checks before `reviewed: true`.
- Pair-programmed commits get a `Co-authored-by:` trailer.
