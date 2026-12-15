from string import Formatter

from app.i18n import LANGUAGES, TEXTS, t


def placeholders(text: str) -> set[str]:
    return {name for _, name, _, _ in Formatter().parse(text) if name}


def test_every_language_has_every_key():
    for lang in LANGUAGES:
        assert TEXTS[lang].keys() == TEXTS["en"].keys()


def test_placeholders_match_between_languages():
    for key, english in TEXTS["en"].items():
        assert placeholders(TEXTS["ka"][key]) == placeholders(english), key


def test_unknown_language_falls_back_to_english():
    assert t("fr", "ui.why") == "Why"
