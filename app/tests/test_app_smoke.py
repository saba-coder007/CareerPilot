from pathlib import Path

from streamlit.testing.v1 import AppTest

APP = Path(__file__).resolve().parents[1] / "main.py"


def test_app_starts_without_errors():
    app = AppTest.from_file(str(APP)).run()
    assert not app.exception
    assert app.title[0].value == "CareerPilot"
