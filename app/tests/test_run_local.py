import importlib.util
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "run_local.py"
spec = importlib.util.spec_from_file_location("run_local", SCRIPT)
run_local = importlib.util.module_from_spec(spec)
spec.loader.exec_module(run_local)


def test_app_listens_only_on_this_computer():
    app = run_local.commands()["app"]
    assert app[app.index("--host") + 1] == "127.0.0.1"
    assert "app.api.server:app" in app


def test_game_uses_its_own_server():
    assert run_local.commands(game_port=8123)["game"][1:] == ["game/serve.py", "--port", "8123"]


def test_urls_match_the_ports():
    assert run_local.urls(8501, 8000) == {
        "app": "http://localhost:8501/",
        "game": "http://localhost:8000/game/",
    }
