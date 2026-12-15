"""Job roles we can suggest from the skills in a CV.

Each role has an English and a Georgian search phrase, because job ads in Georgia
are written in both languages. Edit this list in a PR.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class Role:
    key: str
    label_en: str
    label_ka: str
    # Short search words, always whole words. Both job sites match parts of words, so
    # "ანალიტიკოსი" also finds "ანალიტიკოსის". One or two words give the most results.
    queries: tuple[str, ...]
    skills: frozenset[str]

    def label(self, lang: str) -> str:
        return self.label_ka if lang == "ka" else self.label_en


PROGRAMMING = frozenset({
    "python", "java", "javascript", "typescript", "c++", "c#", "php", "kotlin", "swift", "git",
})

# Search words checked on myjobs.ge and hr.ge on 2026-12-15:
# "data analyst" found 1 ad on hr.ge, a single word like "ანალიტიკოსი" finds many more.
ROLES = (
    Role(
        "data_analyst", "Data analyst", "მონაცემთა ანალიტიკოსი", ("analyst", "ანალიტიკოსი"),
        frozenset({
            "sql", "excel", "power bi", "tableau", "pandas", "statistics",
            "data visualization", "a/b testing", "python", "etl",
        }),
    ),
    Role(
        "data_scientist", "Data scientist / ML", "Data Scientist / ML",
        ("machine learning", "მანქანური"),
        frozenset({
            "scikit-learn", "pytorch", "tensorflow", "keras", "machine learning",
            "deep learning", "nlp", "computer vision", "llm", "numpy",
        }),
    ),
    Role(
        "data_engineer", "Data engineer", "მონაცემთა ინჟინერი", ("data engineer", "მონაცემთა"),
        frozenset({"spark", "airflow", "etl", "data warehousing", "postgresql", "sql", "python"}),
    ),
    Role(
        "software_developer", "Software developer", "პროგრამისტი / დეველოპერი",
        ("developer", "დეველოპერი", "პროგრამისტი"),
        PROGRAMMING,
    ),
    Role(
        "python_developer", "Python developer", "Python დეველოპერი", ("python",),
        frozenset({"python", "django", "flask", "fastapi", "celery"}),
    ),
    Role(
        "backend_developer", "Backend developer", "Backend დეველოპერი", ("backend",),
        frozenset({
            "node.js", "java", "c#", ".net", "php", "django", "flask", "fastapi", "rest api",
            "postgresql", "mysql", "mongodb", "redis",
        }),
    ),
    Role(
        "frontend_developer", "Frontend developer", "Frontend დეველოპერი", ("frontend",),
        frozenset({"javascript", "typescript", "react", "next.js", "vue", "angular", "html", "css"}),
    ),
    Role(
        "mobile_developer", "Mobile developer", "მობილური დეველოპერი",
        ("android", "მობილური დეველოპერი"),
        frozenset({"kotlin", "swift", "flutter"}),
    ),
    Role(
        "qa_engineer", "QA engineer", "QA ინჟინერი", ("QA", "ტესტერი"),
        frozenset({"selenium", "playwright", "jira"}),
    ),
    Role(
        "devops_engineer", "DevOps engineer", "DevOps ინჟინერი", ("devops",),
        frozenset({
            "docker", "kubernetes", "terraform", "aws", "azure", "gcp", "ci/cd", "linux", "bash",
        }),
    ),
    Role(
        "ui_ux_designer", "UI/UX designer", "UI/UX დიზაინერი", ("UI/UX", "დიზაინერი"),
        frozenset({"figma"}),
    ),
)
ROLES_BY_KEY = {role.key: role for role in ROLES}


def suggest_roles(skills: list[str], limit: int = 3) -> list[Role]:
    """Roles that share the most skills with the CV, best first."""
    found = set(skills)
    scored = [(len(role.skills & found), index, role) for index, role in enumerate(ROLES)]
    matching = [item for item in scored if item[0] > 0]
    matching.sort(key=lambda item: (-item[0], item[1]))
    return [role for _, _, role in matching[:limit]]
