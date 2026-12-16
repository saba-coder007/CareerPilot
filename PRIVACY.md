# Privacy

CV results, manually entered LeetCode counts, optional username and friend entries are kept in page memory until refresh. Saved game history supplies the personal rankings and topic trends. Copying a daily result includes the question pack ID, date and score tiers, without CV details or usernames.

CareerPilot is built to keep your data on your side.

## Public demo (GitHub Pages)

- Only the Interview Climb game and hand-written question packs.
- No uploads, no AI calls, no server, no database, no cookies, no analytics.
- Your streak, scores and settings stay in your browser's localStorage. You can export or delete them in the game.

## Local mode (on your own computer)

- CVs are processed in memory and discarded after the review. Only the redacted text goes to Gemini (see below).
- While the server runs, the last reviews are kept in memory (never on disk), keyed by a hash of the redacted text, so the same CV gets the same score and uses no new AI call. Stopping the server clears them.
- Nothing is logged or saved to disk by CareerPilot.
- If a PDF page is a picture, it is read with Tesseract OCR on the same computer (optional). The picture is
  kept in memory only and is never sent anywhere. Only the redacted text of the whole CV goes to Gemini.
- Job search buttons open the job sites directly. CareerPilot does not fetch or store their pages.

## AI CV review (Google Gemini)

- The CV review uses the Gemini API with the developer's own free API key, stored only in a local `.env` file.
- Before anything is sent, CareerPilot removes the name line, emails, phone numbers, links, personal ID numbers,
  full dates and address/birth/nationality lines (`app/ai/redact.py`). The removal is automatic and can miss things.
- On the free tier, Google may use the sent text to improve its products and human reviewers may read it.
  Google's terms say not to send personal information and require users to be 18 or older.
  Only upload CVs you are comfortable sharing in that way.
- CareerPilot does not save the CV, the text or the AI answer.
- The Skill Insights coach sends the same redacted CV text, the chosen role and your question to Gemini.
  Questions and earlier answers go through the same removal first. Plans and answers live only in server
  memory until the server stops. Do not write personal details in coach questions.
- Mock Interview sends the redacted CV text, the chosen role and your written answers to Gemini. Answers go
  through the same removal first and are not saved: only the questions already asked are kept in server
  memory, so the next round asks different ones. Do not write personal details in your answers.

## Google sign-in and saved progress

- Signing in is optional. It uses Google's own "Sign in with Google" button; CareerPilot never sees your password.
- From Google, CareerPilot keeps only your Google account id, email and first name.
- Saved per account: practice streaks, climb history and settings, in a SQLite file on the computer that runs
  CareerPilot (`data/careerpilot.db`, ignored by git). CVs, CV text and AI reviews are never saved.
- "Delete my data" in Settings deletes the account and its saved progress, and signs you out.

## Sample data

All sample CVs and job texts in this repository are fictional.
