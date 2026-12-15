"""Transparent, rule-based CV score (0-100). No AI: every point can be explained."""

import re
from dataclasses import dataclass, field

from app.cv.skills import SKILLS

SECTIONS = {
    "Experience": (
        "experience", "work history", "employment", "internship", "volunteer", "გამოცდილება",
    ),
    "Education": ("education", "განათლება"),
    "Skills": ("skills", "technologies", "competencies", "უნარები"),
    "Projects": ("project", "პროექტ"),
}
# Word beginnings, so "develop" matches developed / developing / develops.
ACTION_VERBS = (
    "increas", "reduc", "improv", "built", "build", "creat", "led", "lead", "saved", "grew",
    "automat", "cut", "launch", "decreas", "achiev", "deliver", "optimi", "develop",
    "implement", "design", "analy", "process", "deploy", "train", "manag", "migrat",
    "integrat", "won", "rank", "produc", "generat", "accelerat", "boost", "doubl", "tripl",
)
VERB = re.compile(r"\b(?:" + "|".join(ACTION_VERBS) + r")\w*")
MIN_WORDS = 120
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
PHONE = re.compile(r"\+?\d[\d\s()-]{7,}\d")
# 30%, ~50 %, 10,000, 2.5x, or words like "millions" - but not years like 2024.
NUMBER = re.compile(
    r"\d+(?:[.,]\d+)?\s?%"
    r"|\b(?!(?:19|20)\d\d\b)\d[\d,.]*\d\b"
    r"|\b\d+(?:\.\d+)?x\b"
    r"|\b(?:dozens|hundreds|thousands|millions|billions)\b"
)


@dataclass
class Check:
    name: str
    points: int
    max_points: int
    tip: str


@dataclass
class ScoreReport:
    checks: list[Check]
    skills_found: list[str] = field(default_factory=list)
    word_count: int = 0

    @property
    def total(self) -> int:
        return sum(check.points for check in self.checks)

    @property
    def too_little_text(self) -> bool:
        """Very little readable text usually means the PDF is saved as images or shapes."""
        return self.word_count < MIN_WORDS


def score_cv(text: str) -> ScoreReport:
    lowered = text.lower()
    lines = [line.strip().lower() for line in text.splitlines() if line.strip()]
    skills = find_skills(lowered)
    checks = [
        _sections_check(lines),
        _contact_check(text),
        _skills_check(skills),
        _achievements_check(lines),
        _length_check(text),
    ]
    return ScoreReport(checks=checks, skills_found=skills, word_count=len(text.split()))


def find_skills(lowered: str) -> list[str]:
    """Skills from SKILLS that appear as whole words (so 'java' does not match 'javascript')."""
    found = []
    for skill in SKILLS:
        # Whole word only, an optional plural "s" is allowed ("REST APIs").
        pattern = r"(?<![\w+#])" + re.escape(skill) + r"s?(?![\w+#])"
        if re.search(pattern, lowered):
            found.append(skill)
    return found


def _sections_check(lines: list[str]) -> Check:
    headings = [line for line in lines if _looks_like_heading(line)]
    missing = [
        name
        for name, words in SECTIONS.items()
        if not any(word in heading for heading in headings for word in words)
    ]
    points = 6 * (len(SECTIONS) - len(missing))
    if not missing:
        tip = "All main sections found."
    else:
        tip = "Add sections: " + ", ".join(missing)
        if "Experience" in missing:
            tip += ". No job yet? Internships, volunteering or teaching assistant work count."
    return Check("Sections", points, 24, tip)


def _looks_like_heading(line: str) -> bool:
    """Short lines like 'Skills', 'WORK EXPERIENCE / PROJECTS' or 'განათლება:'."""
    return len(line.split()) <= 6 and not line.endswith(".")


def _contact_check(text: str) -> Check:
    has_email = bool(EMAIL.search(text))
    has_phone = bool(PHONE.search(text))
    # Many PDFs show only the word "LinkedIn" as a clickable link, so the word is enough.
    has_link = "linkedin" in text.lower() or "github" in text.lower()
    points = 2 * has_email + 2 * has_phone + 2 * has_link
    tip = "Contact details look complete." if points == 6 else (
        "Add an email, a phone number and a LinkedIn or GitHub link."
    )
    return Check("Contact", points, 6, tip)


def _skills_check(skills: list[str]) -> Check:
    points = min(len(skills), 5) * 5
    tip = (
        "Good: clear technical skills."
        if points == 25
        else "Name concrete tools (e.g. Python, SQL, pandas) instead of general words."
    )
    return Check("Technical skills", points, 25, tip)


def _achievements_check(lines: list[str]) -> Check:
    quantified = [
        line for line in lines
        if NUMBER.search(line) and VERB.search(line)
    ]
    points = min(len(quantified), 5) * 5
    tip = (
        "Strong: results are measured."
        if points == 25
        else "Show results with numbers, e.g. 'Reduced report time by 30%'."
    )
    return Check("Measured achievements", points, 25, tip)


def _length_check(text: str) -> Check:
    words = len(text.split())
    if 250 <= words <= 800:
        points, tip = 20, f"Good length ({words} words)."
    elif 150 <= words < 250 or 800 < words <= 1200:
        points, tip = 10, f"{words} words. Aim for 250-800 (about one page)."
    else:
        points, tip = 0, f"{words} words. Aim for 250-800 (about one page)."
    return Check("Length", points, 20, tip)
