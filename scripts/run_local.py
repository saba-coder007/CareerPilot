"""Start CareerPilot on your own computer: dashboard, AI CV review and Interview Climb in one place.

Run from the repository root:  .venv\\Scripts\\python scripts/run_local.py
The server listens only on 127.0.0.1, so nobody else on the network can open it.
Press Ctrl+C once to stop it.
"""

import argparse
import subprocess
import sys
import time
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PORT = 8501


def command(port: int = PORT) -> list[str]:
    """The server command. It uses the same Python that runs this script (the .venv)."""
    return [
        sys.executable, "-m", "uvicorn", "app.api.server:app",
        "--host", "127.0.0.1",
        "--port", str(port),
    ]


def urls(port: int = PORT) -> dict[str, str]:
    return {
        "app": f"http://localhost:{port}/",
        "game": f"http://localhost:{port}/#climb",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--no-browser", action="store_true", help="do not open a browser tab")
    args = parser.parse_args()

    server = subprocess.Popen(command(), cwd=ROOT)
    print(f"\nCareerPilot is starting: {urls()['app']}")
    print("Press Ctrl+C to stop.\n", flush=True)

    time.sleep(3)  # give the server a moment before opening the tab
    if not args.no_browser:
        webbrowser.open(urls()["app"])

    try:
        return server.wait()
    except KeyboardInterrupt:
        return 0
    finally:
        if server.poll() is None:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()


if __name__ == "__main__":
    sys.exit(main())
