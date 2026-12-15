"""Preview only the static CareerPilot runtime on loopback, without directory listings."""

import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

GAME = Path(__file__).resolve().parent
QUESTIONS = GAME / "questions"
TYPES = {
    ".json": "application/json",
    ".js": "text/javascript",
    ".html": "text/html",
    ".css": "text/css",
    ".png": "image/png",
}
FILES = {
    "/game/" + name: GAME / name
    for name in ("index.html", "styles.css")
}
FILES["/"] = FILES["/index.html"] = GAME.parent / "index.html"
FILES["/app/ui/src/styles.css"] = GAME.parent / "app" / "ui" / "src" / "styles.css"
FILES.update({
    "/packs/" + path.name: path
    for path in (GAME.parent / "packs").glob("*.json")
    if path.stem.isascii() and path.stem.replace("-", "").isalnum()
})
FILES.update({
    "/game/" + str(path.relative_to(GAME).as_posix()): path
    for path in (GAME / "src").rglob("*")
    if path.suffix in (".js", ".json") and path.resolve().is_relative_to(GAME)
})
FILES.update({
    f"/game/questions/{topic}.json": QUESTIONS / f"{topic}.json"
    for topic in ("code", "algo", "sql", "web", "ml")
})
FILES["/game/"] = FILES["/game/index.html"]


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/game":
            self.send_response(302)
            self.send_header("Location", "/game/")
            self.end_headers()
            return
        file = FILES.get(path)
        if file is None or file.is_symlink() or not file.is_file():
            self.send_error(404)
            return
        data = file.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", TYPES[file.suffix])
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        print(f"CareerPilot: http://localhost:{args.port}/", flush=True)
        server.serve_forever()
