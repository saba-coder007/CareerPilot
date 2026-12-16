"""Download the English and Georgian OCR language files for Tesseract (free, one time).

Run:  .venv\\Scripts\\python scripts\\get_ocr_languages.py

The files come from the official tesseract-ocr/tessdata_fast repository (Apache-2.0) and go to
data/tessdata/ (gitignored). Each file is checked against a fixed SHA-256, so a changed or
broken download is refused. CareerPilot then uses this folder automatically.
"""

import hashlib
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "data" / "tessdata"
SOURCE = "https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/{name}.traineddata"
FILES = {  # checked 2026-12-16
    "eng": "7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2",
    "kat": "557abb6f1c68bc1b286f1bdd00bb6b82f85a427a91899807dab6c2f6c7986731",
}
MAX_BYTES = 20 * 1024 * 1024


def download(name: str, sha256: str) -> None:
    path = TARGET / f"{name}.traineddata"
    if path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == sha256:
        print(f"{name}: already here")
        return
    with urllib.request.urlopen(SOURCE.format(name=name), timeout=60) as answer:  # fixed https URL
        data = answer.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES or hashlib.sha256(data).hexdigest() != sha256:
        sys.exit(f"{name}: the downloaded file is not the expected one. Nothing was saved.")
    path.write_bytes(data)
    print(f"{name}: saved ({len(data) // 1024} KB)")


def main() -> None:
    TARGET.mkdir(parents=True, exist_ok=True)
    for name, sha256 in FILES.items():
        download(name, sha256)

    from app.cv import ocr  # after the download, so the check sees the new files

    ocr._languages.cache_clear()
    state = ocr.status()
    if state["ready"]:
        print(f"OCR is ready. Languages: {state['languages']}")
    else:
        print("Language files are ready, but Tesseract itself was not found.")
        print("Install it with:  winget install --id UB-Mannheim.TesseractOCR -e")


if __name__ == "__main__":
    sys.path.insert(0, str(ROOT))
    main()
