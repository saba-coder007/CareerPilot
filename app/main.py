"""CareerPilot - Streamlit app (local mode). Run: streamlit run app/main.py"""

import streamlit as st

from app.cv.parse import CVParseError, parse_cv
from app.cv.score import Check, score_cv
from app.i18n import LANGUAGES, t
from app.jobs.links import build_job_links
from app.jobs.roles import ROLES, ROLES_BY_KEY, suggest_roles
from app.text import escape_markdown

CUSTOM = "custom"


def show_cv_analyzer(lang: str) -> list[str]:
    """Show the CV upload and the review. Return the skills found (empty if none)."""
    st.header(t(lang, "ui.cv_header"))
    uploaded = st.file_uploader(t(lang, "ui.upload"), type=["pdf", "docx"], key="cv_file")
    if uploaded is None:
        return []

    try:
        parsed = parse_cv(uploaded.name, uploaded.getvalue())
    except CVParseError as error:
        st.error(str(error))
        return []

    if parsed.empty_pages:
        pages = ", ".join(str(number) for number in parsed.empty_pages)
        st.warning(t(lang, "ui.empty_pages", pages=pages, total=parsed.pages))

    report = score_cv(parsed.text, lang)
    if report.too_little_text:
        st.warning(t(lang, "ui.too_little", words=report.word_count))
        return []

    st.metric(t(lang, "ui.score"), f"{report.total} / 100")
    st.subheader(t(lang, "ui.review"))
    for check in report.checks:
        show_check(check, lang)

    return report.skills_found


def show_check(check: Check, lang: str) -> None:
    """One score part: the reason for the points and what to change."""
    icon = "✅" if check.is_full else "⚠️"
    title = f"{icon} {check.name}: {check.points} / {check.max_points}"
    with st.expander(title, expanded=not check.is_full):
        st.markdown(f"**{t(lang, 'ui.why')}:** {escape_markdown(check.why)}")
        if check.fixes:
            st.markdown(f"**{t(lang, 'ui.change')}:**")
            for fix in check.fixes:
                st.markdown(f"- {escape_markdown(fix)}")
        else:
            st.markdown(t(lang, "ui.nothing"))


def show_job_search(skills: list[str], lang: str) -> None:
    """Search buttons that open job sites with a role or the user's own words."""
    st.header(t(lang, "jobs.header"))
    st.caption(t(lang, "jobs.caption"))

    suggested = suggest_roles(skills)
    suggested_keys = [role.key for role in suggested]
    other_keys = [role.key for role in ROLES if role.key not in suggested_keys]
    # With a CV the best matching role comes first; without one the user types first.
    if suggested_keys:
        options = suggested_keys + [CUSTOM] + other_keys
    else:
        options = [CUSTOM] + other_keys

    def option_label(key: str) -> str:
        if key == CUSTOM:
            return t(lang, "jobs.custom")
        label = ROLES_BY_KEY[key].label(lang)
        return t(lang, "jobs.suggested", label=label) if key in suggested_keys else label

    choice = st.selectbox(
        t(lang, "jobs.role"), options, format_func=option_label, key="job_role"
    )

    if choice == CUSTOM:
        typed = st.text_input(t(lang, "jobs.custom_input"), max_chars=60, key="job_custom")
        queries = [typed.strip()] if typed.strip() else []
    else:
        queries = list(ROLES_BY_KEY[choice].queries)
        st.caption(t(lang, "jobs.both_languages"))

    if not queries:
        st.info(t(lang, "jobs.hint"))
        return

    for query in queries:
        links = build_job_links(query)
        for column, link in zip(st.columns(len(links)), links):
            column.link_button(f"{link.site}: {query}", link.url, width="stretch")


st.set_page_config(page_title="CareerPilot", page_icon="🧭")

# Every widget has a fixed key, so switching the language keeps the CV and the choices.
language = st.radio(
    "🌐",
    list(LANGUAGES),
    format_func=LANGUAGES.get,
    horizontal=True,
    label_visibility="collapsed",
    key="lang",
)
st.title("CareerPilot")
st.caption(t(language, "ui.privacy"))

found_skills = show_cv_analyzer(language)
st.divider()
show_job_search(found_skills, language)
