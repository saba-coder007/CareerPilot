"""Extract plain text from an uploaded CV (PDF or DOCX).

Security rules: only PDF/DOCX, max 5 MB, max 5 PDF pages, nothing in the file is executed,
and the text is never stored or logged here.
"""

import zipfile
from dataclasses import dataclass, field
from io import BytesIO

from docx import Document
from docx.oxml.ns import qn
from pypdf import PdfReader

from app.cv import ocr

MAX_BYTES = 5 * 1024 * 1024
MAX_PDF_PAGES = 5
MAX_DOCX_UNZIPPED_BYTES = 30 * 1024 * 1024
PDF_MAGIC = b"%PDF-"
ZIP_MAGIC = b"PK\x03\x04"
MIN_PAGE_CHARS = 40  # a page with less text than this is probably a picture: try OCR


class CVParseError(ValueError):
    """The file cannot be accepted or read. The message is safe to show to the user."""


@dataclass
class ParsedCV:
    text: str
    pages: int = 1
    empty_pages: list[int] = field(default_factory=list)  # 1-based PDF page numbers without text
    ocr_pages: list[int] = field(default_factory=list)  # pages read from a picture with OCR

    @property
    def unreadable_pages(self) -> list[int]:
        """Empty pages that matter. A blank last page of a longer PDF is fine."""
        return [n for n in self.empty_pages if not (n == self.pages and self.pages > 1)]


def extract_text(filename: str, data: bytes) -> str:
    """Return the CV's text with clean lines, or raise CVParseError."""
    return parse_cv(filename, data).text


def parse_cv(filename: str, data: bytes) -> ParsedCV:
    """Like extract_text, but also reports PDF pages that had no readable text.

    A page without text is usually an image or text drawn as shapes (e.g. "Print to PDF" in a browser).
    """
    if not data:
        raise CVParseError("The file is empty.")
    if len(data) > MAX_BYTES:
        raise CVParseError("The file is larger than 5 MB.")

    name = filename.lower()
    if name.endswith(".pdf"):
        if not data.startswith(PDF_MAGIC):
            raise CVParseError("This file is not a real PDF.")
        page_texts = [_clean(page) for page in _pdf_pages(data)]
        weak = [n for n, page in enumerate(page_texts, start=1) if len(page) < MIN_PAGE_CHARS]
        read = []
        for number, text in ocr.read_pages(data, weak).items():
            text = _clean(text)
            if len(text) > len(page_texts[number - 1]):
                page_texts[number - 1] = text
                read.append(number)
        empty = [number for number, page in enumerate(page_texts, start=1) if not page]
        text = "\n".join(page for page in page_texts if page)
        result = ParsedCV(text, len(page_texts), empty, sorted(read))
    elif name.endswith(".docx"):
        if not data.startswith(ZIP_MAGIC):
            raise CVParseError("This file is not a real DOCX.")
        result = ParsedCV(_clean(_docx_text(data)))
    else:
        raise CVParseError("Only PDF and DOCX files are supported.")

    if not result.text:
        raise CVParseError(
            "No text found. The file is probably saved as images. "
            "Export it again from Word or Google Docs."
        )
    return result


def _pdf_pages(data: bytes) -> list[str]:
    try:
        reader = PdfReader(BytesIO(data))
        if reader.is_encrypted:
            raise CVParseError("Password-protected PDFs are not supported.")
        if len(reader.pages) > MAX_PDF_PAGES:
            raise CVParseError(f"The PDF has more than {MAX_PDF_PAGES} pages.")
        return [page.extract_text() or "" for page in reader.pages]
    except CVParseError:
        raise
    except Exception as exc:
        raise CVParseError("Could not read the PDF.") from exc


def _docx_text(data: bytes) -> str:
    try:
        with zipfile.ZipFile(BytesIO(data)) as archive:
            unzipped = sum(info.file_size for info in archive.infolist())
        if unzipped > MAX_DOCX_UNZIPPED_BYTES:
            raise CVParseError("The DOCX file is too large when unpacked.")
        document = Document(BytesIO(data))
    except CVParseError:
        raise
    except Exception as exc:
        raise CVParseError("Could not read the DOCX.") from exc

    header, footer = [], []
    for section in document.sections:  # name and contact lines often sit in the header
        for part in (section.header, section.first_page_header):
            header.extend(paragraph.text for paragraph in part.paragraphs)
        footer.extend(paragraph.text for paragraph in section.footer.paragraphs)
    parts = list(dict.fromkeys(header))  # every section repeats the same header
    parts.extend(paragraph.text for paragraph in document.paragraphs)
    for table in document.tables:
        for row in table.rows:
            parts.append(" | ".join(cell.text for cell in row.cells))
    parts.extend(_text_boxes(document.element.body))
    parts.extend(dict.fromkeys(footer))
    return "\n".join(parts)


def _text_boxes(body) -> list[str]:
    """Text inside text boxes and shapes (many CV templates use them for whole columns).

    Word stores each box twice (new format + old "Fallback" copy), so the Fallback copy is skipped.
    """
    fallback = "{http://schemas.openxmlformats.org/markup-compatibility/2006}Fallback"
    lines = []
    for box in body.iter(qn("w:txbxContent")):
        parent, skip = box.getparent(), False
        while parent is not None:
            if parent.tag == fallback:
                skip = True
                break
            parent = parent.getparent()
        if skip:
            continue
        for paragraph in box.iter(qn("w:p")):
            lines.append("".join(node.text or "" for node in paragraph.iter(qn("w:t"))))
    return lines


def _clean(text: str) -> str:
    """Collapse repeated spaces inside lines and drop empty lines."""
    lines = (" ".join(line.split()) for line in text.splitlines())
    return "\n".join(line for line in lines if line)
