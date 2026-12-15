"""Remove personal details from CV text before it is sent to Google Gemini.

Gemini's free tier terms say: do not send personal information. So every CV goes
through redact() first. We remove the name line at the top, emails, phone numbers,
links, ID numbers, birth dates and address lines. Skills, jobs and studies stay.
"""

import re
from dataclasses import dataclass

EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
LINK = re.compile(
    r"(?:https?://|www\.)\S+|\b(?:linkedin|github|facebook|instagram)\.com/\S+", re.IGNORECASE
)
# Phone numbers: 9 or more digits with optional +, spaces, dashes, dots or brackets.
PHONE = re.compile(r"(?<![\w.])\+?\(?\d[\d\s().-]{7,}\d(?![\w.])")
# Georgian personal ID: 11 digits.
PERSONAL_ID = re.compile(r"\b\d{11}\b")
FULL_DATE = re.compile(r"\b\d{1,2}[./-]\d{1,2}[./-](?:19|20)\d{2}\b")
PRIVATE_LINE = re.compile(
    r"\b(?:address|street|str\.|apt\.?|date of birth|birth ?date|born|nationality|"
    r"marital status|gender|personal id|id number|passport)\b|"
    r"მისამართ|ქუჩ|დაბადებ|მოქალაქეობ|ოჯახურ|სქესი|პირადი ნომ|პასპორტ",
    re.IGNORECASE,
)
HEADING_WORDS = re.compile(
    r"\b(?:cv|resume|résumé|curriculum|vitae|profile|summary|contact|experience|education|"
    r"skills|developer|engineer|analyst|student|manager|designer)\b|რეზიუმე|განათლება|გამოცდილება",
    re.IGNORECASE,
)
NAME_WORD = re.compile(r"^[A-Za-zÀ-ÿ'’-]+$|^[ა-ჿ'’-]+$")

EMAIL_MARK = "[email]"
PHONE_MARK = "[phone]"
LINK_MARK = "[link]"
ID_MARK = "[id]"
DATE_MARK = "[date]"
NAME_MARK = "[name]"
PRIVATE_MARK = "[personal details removed]"


@dataclass
class Redacted:
    text: str
    removed: int  # how many personal details were removed


def redact(text: str) -> Redacted:
    removed = 0
    lines = text.splitlines()

    # The first real line of a CV is almost always the person's name.
    for index, line in enumerate(lines):
        if line.strip():
            if _looks_like_name(line):
                lines[index] = NAME_MARK
                removed += 1
            break

    clean_lines = []
    for line in lines:
        if PRIVATE_LINE.search(line):
            clean_lines.append(PRIVATE_MARK)
            removed += 1
            continue
        for pattern, mark in (
            (EMAIL, EMAIL_MARK),
            (LINK, LINK_MARK),
            (PERSONAL_ID, ID_MARK),
            (FULL_DATE, DATE_MARK),
        ):
            line, count = pattern.subn(mark, line)
            removed += count
        phones = [match for match in PHONE.finditer(line) if _is_phone(match.group())]
        for match in reversed(phones):
            line = line[: match.start()] + PHONE_MARK + line[match.end() :]
        removed += len(phones)
        clean_lines.append(line)
    return Redacted("\n".join(clean_lines), removed)


def _is_phone(found: str) -> bool:
    """Only real phone numbers (9+ digits). Year ranges like 2024-2025 stay."""
    return sum(char.isdigit() for char in found) >= 9


def _looks_like_name(line: str) -> bool:
    words = line.replace(",", " ").split()
    if not 2 <= len(words) <= 4 or HEADING_WORDS.search(line):
        return False
    return all(NAME_WORD.match(word) for word in words)
