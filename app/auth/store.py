"""Local storage for signed-in users: a small SQLite file on this computer (data/careerpilot.db).

We keep only what is needed to save game progress between visits:
- the Google account id ("sub"), email and first name,
- the game data (streaks, climb history) and the settings.
CVs, CV text and AI reviews are never stored here.
"""

import json
import os
import sqlite3
import time
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MAX_PROGRESS_BYTES = 256 * 1024

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    google_sub TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS progress (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL
);
"""


class ProgressTooLarge(ValueError):
    pass


def data_dir() -> Path:
    """data/ in the repo root (ignored by git). Tests point it somewhere else."""
    folder = Path(os.environ.get("CAREERPILOT_DATA_DIR", ROOT / "data"))
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def _connect() -> sqlite3.Connection:
    connection = sqlite3.connect(data_dir() / "careerpilot.db")
    connection.execute("PRAGMA foreign_keys = ON")
    connection.executescript(SCHEMA)
    return connection


def upsert_user(google_sub: str, email: str, name: str) -> int:
    with closing(_connect()) as db, db:
        db.execute(
            "INSERT INTO users (google_sub, email, name, created_at) VALUES (?, ?, ?, ?) "
            "ON CONFLICT(google_sub) DO UPDATE SET email = excluded.email, name = excluded.name",
            (google_sub, email, name, int(time.time())),
        )
        row = db.execute("SELECT id FROM users WHERE google_sub = ?", (google_sub,)).fetchone()
    return row[0]


def get_user(user_id: int) -> dict | None:
    with closing(_connect()) as db:
        row = db.execute("SELECT id, email, name FROM users WHERE id = ?", (user_id,)).fetchone()
    return {"id": row[0], "email": row[1], "name": row[2]} if row else None


def load_progress(user_id: int) -> dict | None:
    with closing(_connect()) as db:
        row = db.execute(
            "SELECT data, updated_at FROM progress WHERE user_id = ?", (user_id,)
        ).fetchone()
    if not row:
        return None
    return {"progress": json.loads(row[0]), "updated_at": row[1]}


def save_progress(user_id: int, progress: dict) -> int:
    text = json.dumps(progress, ensure_ascii=False, separators=(",", ":"))
    if len(text.encode("utf-8")) > MAX_PROGRESS_BYTES:
        raise ProgressTooLarge("Progress is too large.")
    now = int(time.time())
    with closing(_connect()) as db, db:
        db.execute(
            "INSERT INTO progress (user_id, data, updated_at) VALUES (?, ?, ?) "
            "ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
            (user_id, text, now),
        )
    return now


def delete_user(user_id: int) -> None:
    with closing(_connect()) as db, db:
        db.execute("DELETE FROM users WHERE id = ?", (user_id,))
