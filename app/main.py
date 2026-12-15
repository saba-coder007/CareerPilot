"""CareerPilot - Streamlit app (local mode). Run: streamlit run app/main.py"""

import streamlit as st

from app.cv.parse import CVParseError, parse_cv
from app.cv.score import score_cv

st.set_page_config(page_title="CareerPilot", page_icon="🧭")

st.title("CareerPilot")
st.caption(
    "Your CV is processed in memory only and is never stored. "
    "This is not career advice and gives no job guarantee."
)

st.header("CV Analyzer")
uploaded = st.file_uploader("Upload your CV (PDF or DOCX, max 5 MB)", type=["pdf", "docx"])

if uploaded is not None:
    try:
        parsed = parse_cv(uploaded.name, uploaded.getvalue())
    except CVParseError as error:
        st.error(str(error))
        st.stop()

    text = parsed.text
    if parsed.empty_pages:
        pages = ", ".join(str(number) for number in parsed.empty_pages)
        st.warning(
            f"Page(s) {pages} of {parsed.pages} have no readable text. They are probably images "
            "or 'printed' from a browser. Application systems cannot read them either. "
            "Export the CV again from Word or Google Docs."
        )

    report = score_cv(text)
    if report.too_little_text:
        st.warning(
            f"We could only read {report.word_count} words from this file. "
            "It is probably saved as images or shapes (for example printed from a browser). "
            "Export it again from Word or Google Docs as PDF or DOCX. "
            "Many company application systems would also fail to read it."
        )
        with st.expander("Extracted text"):
            st.text(text)
        st.stop()

    st.metric("CV score", f"{report.total} / 100")

    st.subheader("How the score was calculated")
    st.dataframe(
        [
            {"Check": c.name, "Points": f"{c.points} / {c.max_points}", "Tip": c.tip}
            for c in report.checks
        ],
        hide_index=True,
    )

    st.subheader("Skills we found")
    if report.skills_found:
        st.text(", ".join(report.skills_found))
    else:
        st.text("No skills from our list were found.")

    with st.expander("Extracted text"):
        st.text(text)
