from pathlib import Path

from streamlit.testing.v1 import AppTest

from app.text import escape_markdown

APP = Path(__file__).resolve().parents[1] / "main.py"


def run_app() -> AppTest:
    return AppTest.from_file(str(APP)).run()


def button_urls(app: AppTest) -> list[str]:
    return [button.proto.url for button in app.get("link_button")]


def test_app_starts_in_english():
    app = run_app()
    assert not app.exception
    assert app.title[0].value == "CareerPilot"
    assert [header.value for header in app.header] == ["CV Analyzer", "Find jobs", "Learning roadmap"]


def test_language_switch_to_georgian():
    app = run_app()
    app.radio[0].set_value("ka").run()
    assert not app.exception
    assert [header.value for header in app.header] == ["CV-ის ანალიზი", "ვაკანსიების ძებნა", "სასწავლო გეგმა"]


def test_custom_search_shows_hint_then_buttons():
    app = run_app()
    assert app.info[0].value.startswith("Type a job title")
    app.text_input[0].input("python developer").run()
    assert not app.exception
    assert "https://myjobs.ge/vacancy?keyword=python+developer" in button_urls(app)
    assert len(button_urls(app)) == 2


def test_role_search_uses_short_english_and_georgian_words():
    app = run_app()
    app.selectbox[0].set_value("data_analyst").run()
    assert not app.exception
    urls = button_urls(app)
    assert len(urls) == 4
    assert "https://myjobs.ge/vacancy?keyword=analyst" in urls
    assert any("search-posting?q=%E1%83%90" in url for url in urls)  # ანალიტიკოსი


def test_switching_language_keeps_choices():
    app = run_app()
    app.selectbox[0].set_value("data_analyst").run()
    app.radio[0].set_value("ka").run()
    assert app.selectbox[0].value == "data_analyst"
    app.selectbox[0].set_value("custom").run()
    app.text_input[0].input("python").run()
    app.radio[0].set_value("en").run()
    assert app.text_input[0].value == "python"


def test_roadmap_asks_for_a_role_first():
    app = run_app()
    assert any(info.value.startswith("Choose a role above") for info in app.info)


def test_roadmap_lists_free_official_links_for_the_role():
    app = run_app()
    app.selectbox[0].set_value("data_analyst").run()
    assert not app.exception
    text = " ".join(block.value for block in app.markdown)
    assert "https://support.microsoft.com/en-us/excel" in text
    assert "https://docs.python.org/3/tutorial/" in text


def test_escape_markdown_keeps_cv_text_literal():
    assert escape_markdown("Saved $500 and $300") == "Saved \\$500 and \\$300"
    assert escape_markdown("C# *bold* _x_") == "C\\# \\*bold\\* \\_x\\_"
