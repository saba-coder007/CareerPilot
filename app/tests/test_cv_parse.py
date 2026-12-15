import zipfile
from io import BytesIO
from pathlib import Path

import pytest
from docx import Document
from pypdf import PdfReader, PdfWriter

from app.cv.parse import MAX_BYTES, CVParseError, extract_text, parse_cv

FIXTURES = Path(__file__).parent / "fixtures"


def make_docx(paragraphs, table=None):
    document = Document()
    for text in paragraphs:
        document.add_paragraph(text)
    if table:
        grid = document.add_table(rows=len(table), cols=len(table[0]))
        for r, row in enumerate(table):
            for c, value in enumerate(row):
                grid.cell(r, c).text = value
    buffer = BytesIO()
    document.save(buffer)
    return buffer.getvalue()


def make_pdf(pages=1, password=None):
    writer = PdfWriter()
    for _ in range(pages):
        writer.add_blank_page(width=200, height=200)
    if password:
        writer.encrypt(password)
    buffer = BytesIO()
    writer.write(buffer)
    return buffer.getvalue()


def test_pdf_text_is_extracted():
    data = (FIXTURES / "sample_cv.pdf").read_bytes()
    text = extract_text("Sample_CV.PDF", data)
    assert "Data Analyst" in text
    assert "Python" in text


def test_docx_keeps_georgian_and_english():
    data = make_docx(["ნინო მაგალითი", "Skills:   Python,  SQL"])
    assert extract_text("cv.docx", data) == "ნინო მაგალითი\nSkills: Python, SQL"


def test_docx_tables_are_read():
    data = make_docx(["Experience"], table=[["2024", "Intern, Example LLC"]])
    assert "2024 | Intern, Example LLC" in extract_text("cv.docx", data)


@pytest.mark.parametrize(
    ("filename", "data", "message"),
    [
        ("cv.pdf", b"", "empty"),
        ("cv.pdf", b"%PDF-" + b"0" * MAX_BYTES, "5 MB"),
        ("cv.txt", b"hello", "Only PDF and DOCX"),
        ("cv.exe", b"MZ", "Only PDF and DOCX"),
        ("cv.pdf", b"not a pdf", "not a real PDF"),
        ("cv.docx", b"%PDF-1.7", "not a real DOCX"),
        ("cv.pdf", b"%PDF-1.7 broken", "Could not read"),
    ],
)
def test_bad_files_are_rejected(filename, data, message):
    with pytest.raises(CVParseError, match=message):
        extract_text(filename, data)


def test_too_many_pdf_pages():
    with pytest.raises(CVParseError, match="more than 5 pages"):
        extract_text("cv.pdf", make_pdf(pages=6))


def test_encrypted_pdf():
    with pytest.raises(CVParseError, match="Password-protected"):
        extract_text("cv.pdf", make_pdf(password="secret"))


def test_pdf_without_text():
    with pytest.raises(CVParseError, match="No text found"):
        extract_text("cv.pdf", make_pdf())


def test_docx_zip_bomb_is_rejected():
    buffer = BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("word/document.xml", b"0" * (31 * 1024 * 1024))
    with pytest.raises(CVParseError, match="too large when unpacked"):
        extract_text("cv.docx", buffer.getvalue())


def test_pages_without_text_are_reported():
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)
    for page in PdfReader(FIXTURES / "sample_cv.pdf").pages:
        writer.add_page(page)
    buffer = BytesIO()
    writer.write(buffer)
    parsed = parse_cv("cv.pdf", buffer.getvalue())
    assert parsed.pages == 2
    assert parsed.empty_pages == [1]
    assert "Data Analyst" in parsed.text
