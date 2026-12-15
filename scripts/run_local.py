"""Start CareerPilot on your own computer: the backend + web UI and the Interview Climb game.

Run from the repository root:  .venv\\Scripts\\python scripts/run_local.py
Both servers listen only on 127.0.0.1, so nobody else on the network can open them.
Press Ctrl+C once to stop both.
"""

import argparse
import subprocess
import sys
import time
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP_PORT = 8501
GAME_PORT = 8000


def commands(app_port: int = APP_PORT, game_port: int = GAME_PORT) -> dict[str, list[str]]:
    """The two server commands. They use the same Python that runs this script (the .venv)."""
    python = sys.executable
    return {
        "app": [
            python, "-m", "uvicorn", "app.api.server:app",
            "--host", "127.0.0.1",
            "--port", str(app_port),
        ],
        "game": [python, "game/serve.py", "--port", str(game_port)],
    }


def urls(app_port: int = APP_PORT, game_port: int = GAME_PORT) -> dict[str, str]:
    return {
        "app": f"http://localhost:{app_port}/",
        "game": f"http://localhost:{game_port}/game/",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--no-browser", action="store_true", help="do not open browser tabs")
    args = parser.parse_args()

    processes = {name: subprocess.Popen(cmd, cwd=ROOT) for name, cmd in commands().items()}
    print("\nCareerPilot is starting:")
    for name, url in urls().items():
        print(f"  {name:5} {url}")
    print("Press Ctrl+C to stop.\n", flush=True)

    time.sleep(3)  # give the backend a moment before opening the tab
    if not args.no_browser:
        # One tab is enough: the app's sidebar button opens the game.
        webbrowser.open(urls()["app"])

    try:
        # Stop everything if one server stops on its own (for example, a port is already in use).
        while all(process.poll() is None for process in processes.values()):
            time.sleep(0.5)
        print("One server stopped. Stopping the other one too.")
        return 1
    except KeyboardInterrupt:
        return 0
    finally:
        for process in processes.values():
            if process.poll() is None:
                process.terminate()
        for process in processes.values():
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()


if __name__ == "__main__":
    sys.exit(main())
