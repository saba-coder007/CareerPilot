"""Transparent, rule-based CV score (0-100). No AI: every point can be explained.

Works for English and Georgian CVs. The review text comes in the language the user picks.
"""

import re
from dataclasses import dataclass, field

from app.cv.skills import find_skills
from app.i18n import t

# Words that mark a section heading. Georgian words are word beginnings ("უნარ" = უნარები).
SECTIONS = {
    "Experience": (
        "experience", "work history", "employment", "internship", "volunteer",
        "გამოცდილება", "სამუშაო", "სტაჟირება", "მოხალისე",
    ),
    "Education": ("education", "განათლება"),
    "Skills": ("skills", "technologies", "competencies", "უნარ", "კომპეტენცი", "ტექნოლოგი"),
    "Projects": ("project", "პროექტ"),
}
# Word beginnings, so "develop" matches developed / developing / develops.
ACTION_VERBS = (
    "increas", "reduc", "improv", "built", "build", "creat", "led", "lead", "saved", "grew",
    "automat", "cut", "launch", "decreas", "achiev", "deliver", "optimi", "develop",
    "implement", "design", "analy", "process", "deploy", "train", "manag", "migrat",
    "integrat", "won", "rank", "produc", "generat", "accelerat", "boost", "doubl", "tripl",
)
# Georgian verbs and action nouns (I increased, increase, I reduced, ...).
GEORGIAN_ACTION_VERBS = (
    "გავზარდ", "გაიზარდ", "გაზრდ", "შევამცირ", "შემცირ", "გავაუმჯობეს", "გაუმჯობეს",
    "შევქმენ", "შექმნ", "ავაწყ", "ავაშენ", "დავნერგ", "დანერგ", "შევიმუშავ", "შემუშავ",
    "განვავითარ", "განვითარ", "ვმართავ", "მართვ", "ვხელმძღვანელობ", "ხელმძღვანელ",
    "დავაპროგრამ", "გავაანალიზ", "გაანალიზ", "ანალიზ", "ავტომატიზ", "გავაავტომატიზ",
    "მოვამზად", "გავუშვ", "მოვიგ", "დავაპროექტ", "ოპტიმიზ", "გავაოპტიმიზ", "ვასწავლ",
    "მივაღწი", "ინტეგრ", "დავაორგანიზ", "ორგანიზ",
)
VERB = re.compile(r"\b(?:" + "|".join(ACTION_VERBS + GEORGIAN_ACTION_VERBS) + r")\w*")
MIN_WORDS = 120
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
PHONE = re.compile(r"\+?\d[\d\s()-]{7,}\d")
# 30%, ~50 %, 10,000, 2.5x, or words like "millions" / "ათასობით" - but not years like 2024.
NUMBER = re.compile(
    r"\d+(?:[.,]\d+)?\s?%"
    r"|\b(?!(?:19|20)\d\d\b)\d[\d,.]*\d\b"
    r"|\b\d+(?:\.\d+)?x\b"
    r"|\b(?:dozens|hundreds|thousands|millions|billions)\b"
    r"|\b(?:ათეულობით|ასობით|ათასობით|მილიონობით)\b"
)


@dataclass
class Check:
    key: str
    name: str
    points: int
    max_points: int
    why: str
    fixes: list[str] = field(default_factory=list)

    @property
    def is_full(self) -> bool:
        return self.points == self.max_points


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


def score_cv(text: str, lang: str = "en") -> ScoreReport:
    """Score a CV. `lang` is the language of the review text ("en" or "ka")."""
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    skills = find_skills(text.lower())
    checks = [
        _sections_check(lines, lang),
        _contact_check(text, lang),
        _skills_check(skills, lang),
        _achievements_check(lines, lang),
        _length_check(text, lang),
    ]
    return ScoreReport(checks=checks, skills_found=skills, word_count=len(text.split()))


def _sections_check(lines: list[str], lang: str) -> Check:
    headings = [line.lower() for line in lines if _looks_like_heading(line)]
    found = [
        name
        for name, words in SECTIONS.items()
        if any(word in heading for heading in headings for word in words)
    ]
    missing = [name for name in SECTIONS if name not in found]
    names_found = [t(lang, f"section.{name}") for name in found]
    why = t(lang, "sections.why", found=", ".join(names_found) or t(lang, "word.none"))
    if missing:
        why += t(lang, "why.missing", missing=", ".join(t(lang, f"section.{n}") for n in missing))
    fixes = [t(lang, f"sections.fix.{name}") for name in missing]
    return Check("sections", t(lang, "check.sections"), 6 * len(found), 24, why, fixes)


def _looks_like_heading(line: str) -> bool:
    """Short lines like 'Skills', 'WORK EXPERIENCE / PROJECTS' or 'განათლება:'."""
    return len(line.split()) <= 6 and not line.endswith(".")


def _contact_check(text: str, lang: str) -> Check:
    lowered = text.lower()
    # Many PDFs show only the word "LinkedIn" as a clickable link, so the word is enough.
    parts = {
        "contact.email": bool(EMAIL.search(text)),
        "contact.phone": bool(PHONE.search(text)),
        "contact.link": "linkedin" in lowered or "github" in lowered,
    }
    found = [t(lang, key) for key, ok in parts.items() if ok]
    missing = [t(lang, key) for key, ok in parts.items() if not ok]
    why = t(lang, "contact.why", found=", ".join(found)) if found else t(lang, "contact.why_none")
    fixes = []
    if missing:
        why += t(lang, "why.missing", missing=", ".join(missing))
        fixes.append(t(lang, "contact.fix", missing=t(lang, "word.and").join(missing)))
    return Check("contact", t(lang, "check.contact"), 2 * len(found), 6, why, fixes)


def _skills_check(skills: list[str], lang: str) -> Check:
    points = min(len(skills), 5) * 5
    if skills:
        why = t(lang, "skills.why", count=len(skills), skills=", ".join(skills))
    else:
        why = t(lang, "skills.why_none")
    fixes = []
    if len(skills) < 5:
        fixes.append(t(lang, "skills.fix_more", count=5 - len(skills)))
        fixes.append(t(lang, "skills.fix_mention"))
    return Check("skills", t(lang, "check.skills"), points, 25, why, fixes)


def _achievements_check(lines: list[str], lang: str) -> Check:
    quantified = [line for line in lines if NUMBER.search(line) and VERB.search(line.lower())]
    points = min(len(quantified), 5) * 5
    why = t(lang, "ach.why", count=len(quantified))
    fixes = []
    if len(quantified) < 5:
        # Bullets that already describe an action but have no number yet.
        no_number = [
            line for line in lines
            if VERB.search(line.lower()) and not NUMBER.search(line) and len(line.split()) >= 4
        ]
        fixes = [t(lang, "ach.fix_line", line=_shorten(line)) for line in no_number[:3]]
        if not no_number:
            fixes.append(t(lang, "ach.fix_generic"))
    return Check("achievements", t(lang, "check.achievements"), points, 25, why, fixes)


def _shorten(line: str, limit: int = 90) -> str:
    return line if len(line) <= limit else line[: limit - 3].rstrip() + "..."


def _length_check(text: str, lang: str) -> Check:
    words = len(text.split())
    why = t(lang, "len.why", words=words)
    name = t(lang, "check.length")
    if 250 <= words <= 800:
        return Check("length", name, 20, 20, why)
    points = 10 if (150 <= words < 250 or 800 < words <= 1200) else 0
    fix = t(lang, "len.fix_short") if words < 250 else t(lang, "len.fix_long")
    return Check("length", name, points, 20, why, [fix])
