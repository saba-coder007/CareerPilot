"""Read PDF pages that are pictures, on this computer only (Tesseract OCR).

Some CVs (Canva, scans, "Print to PDF") have pages where the text is an image, so pypdf
finds nothing. Here those pages are drawn as pictures and read with Tesseract, a free
open-source OCR program. Nothing leaves the computer and nothing is saved to disk.

Tesseract is optional. Without it the pages stay empty and the server says how to fix it.
"""

import os
import shutil
import subprocess
from functools import lru_cache
from io import BytesIO
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LOCAL_TESSDATA = ROOT / "data" / "tessdata"  # filled by scripts/get_ocr_languages.py (gitignored)
WANTED_LANGUAGES = ("eng", "kat")  # English and Georgian
SCALE = 300 / 72  # draw pages at 300 dpi: sharp enough for OCR
TIMEOUT_SECONDS = 30  # per page
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)  # Windows: no black console window


def tesseract_cmd() -> str | None:
    """Where tesseract is: TESSERACT_CMD, the PATH, or the usual Windows install folders."""
    configured = os.environ.get("TESSERACT_CMD", "").strip()
    if configured and Path(configured).is_file():
        return configured
    found = shutil.which("tesseract")
    if found:
        return found
    folders = [os.environ.get("ProgramFiles"), os.environ.get("LOCALAPPDATA")]
    for folder in filter(None, folders):
        for candidate in (
            Path(folder) / "Tesseract-OCR" / "tesseract.exe",
            Path(folder) / "Programs" / "Tesseract-OCR" / "tesseract.exe",
        ):
            if candidate.is_file():
                return str(candidate)
    return None


def _tessdata_args() -> tuple[str, ...]:
    if any(LOCAL_TESSDATA.glob("*.traineddata")):
        return ("--tessdata-dir", str(LOCAL_TESSDATA))
    return ()


@lru_cache(maxsize=4)
def _languages(cmd: str, tessdata: tuple[str, ...]) -> str | None:
    """The wanted languages that this Tesseract has, like "eng+kat"."""
    try:
        result = subprocess.run(
            [cmd, *tessdata, "--list-langs"],
            capture_output=True,
            check=False,
            text=True,
            timeout=10,
            creationflags=NO_WINDOW,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    have = {line.strip() for line in (result.stdout + result.stderr).splitlines()}
    found = [lang for lang in WANTED_LANGUAGES if lang in have]
    return "+".join(found) or None


def status() -> dict:
    """For /api/health and check scripts: is OCR ready, and with which languages."""
    cmd = tesseract_cmd()
    languages = _languages(cmd, _tessdata_args()) if cmd else None
    return {"ready": bool(languages), "languages": languages or ""}


def read_pages(pdf: bytes, numbers: list[int]) -> dict[int, str]:
    """OCR the given 1-based page numbers. Returns {page: text}; {} if OCR is not available."""
    cmd = tesseract_cmd()
    if not cmd or not numbers:
        return {}
    tessdata = _tessdata_args()
    languages = _languages(cmd, tessdata)
    if not languages:
        return {}
    try:
        import pypdfium2 as pdfium
    except ImportError:
        return {}

    texts: dict[int, str] = {}
    broken = (pdfium.PdfiumError, OSError, ValueError)
    try:
        document = pdfium.PdfDocument(pdf)
    except broken:
        return {}
    try:
        for number in numbers:
            if not 1 <= number <= len(document):
                continue
            image = document[number - 1].render(scale=SCALE).to_pil()
            png = BytesIO()
            image.save(png, format="PNG")
            try:
                result = subprocess.run(
                    [cmd, *tessdata, "stdin", "stdout", "-l", languages, "--psm", "3"],
                    input=png.getvalue(),
                    capture_output=True,
                    check=False,
                    timeout=TIMEOUT_SECONDS,
                    creationflags=NO_WINDOW,
                )
            except (OSError, subprocess.SubprocessError):
                continue
            if result.returncode == 0:
                texts[number] = result.stdout.decode("utf-8", errors="replace")
    except broken:
        return texts
    finally:
        document.close()
    return texts
