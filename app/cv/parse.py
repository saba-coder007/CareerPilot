"""Extract plain text from an uploaded CV (PDF or DOCX).

Security rules: only PDF/DOCX, max 5 MB, max 5 PDF pages, nothing in the file is executed,
and the text is never stored or logged here.
"""

import zipfile
from io import BytesIO

from docx import Document
from pypdf import PdfReader

MAX_BYTES = 5 * 1024 * 1024
MAX_PDF_PAGES = 5
MAX_DOCX_UNZIPPED_BYTES = 30 * 1024 * 1024
PDF_MAGIC = b"%PDF-"
ZIP_MAGIC = b"PK\x03\x04"


class CVParseError(ValueError):
    """The file cannot be accepted or read. The message is safe to show to the user."""


def extract_text(filename: str, data: bytes) -> str:
    """Return the CV's text with clean lines, or raise CVParseError."""
    if not data:
        raise CVParseError("The file is empty.")
    if len(data) > MAX_BYTES:
        raise CVParseError("The file is larger than 5 MB.")

    name = filename.lower()
    if name.endswith(".pdf"):
        if not data.startswith(PDF_MAGIC):
            raise CVParseError("This file is not a real PDF.")
        text = _pdf_text(data)
    elif name.endswith(".docx"):
        if not data.startswith(ZIP_MAGIC):
            raise CVParseError("This file is not a real DOCX.")
        text = _docx_text(data)
    else:
        raise CVParseError("Only PDF and DOCX files are supported.")

    text = _clean(text)
    if not text:
        raise CVParseError("No text found. Scanned PDFs (images) are not supported.")
    return text


def _pdf_text(data: bytes) -> str:
    try:
        reader = PdfReader(BytesIO(data))
        if reader.is_encrypted:
            raise CVParseError("Password-protected PDFs are not supported.")
        if len(reader.pages) > MAX_PDF_PAGES:
            raise CVParseError(f"The PDF has more than {MAX_PDF_PAGES} pages.")
        return "\n".join(page.extract_text() or "" for page in reader.pages)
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

    parts = [paragraph.text for paragraph in document.paragraphs]
    for table in document.tables:
        for row in table.rows:
            parts.append(" | ".join(cell.text for cell in row.cells))
    return "\n".join(parts)


def _clean(text: str) -> str:
    """Collapse repeated spaces inside lines and drop empty lines."""
    lines = (" ".join(line.split()) for line in text.splitlines())
    return "\n".join(line for line in lines if line)
