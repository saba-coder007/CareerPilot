"""Small text helpers for the Streamlit page."""

MARKDOWN_SPECIAL = "\\`*_[]#$<>~|"


def escape_markdown(text: str) -> str:
    """CV lines can contain $, * or _ that Markdown would turn into formatting."""
    return "".join("\\" + char if char in MARKDOWN_SPECIAL else char for char in text)
