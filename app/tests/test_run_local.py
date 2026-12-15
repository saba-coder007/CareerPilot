import importlib.util
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "run_local.py"
spec = importlib.util.spec_from_file_location("run_local", SCRIPT)
run_local = importlib.util.module_from_spec(spec)
spec.loader.exec_module(run_local)


def test_server_listens_only_on_this_computer():
    cmd = run_local.command()
    assert cmd[cmd.index("--host") + 1] == "127.0.0.1"
    assert "app.api.server:app" in cmd


def test_everything_is_on_one_address():
    assert run_local.urls(8501) == {
        "app": "http://localhost:8501/",
        "game": "http://localhost:8501/#climb",
    }
