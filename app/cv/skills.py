"""Skill keywords we look for in CVs. Lowercase. Edit these lists in a PR, not in code elsewhere."""

import re

SKILLS = (
    # languages
    "python", "sql", "pl/sql", "java", "javascript", "typescript", "c++", "c#", "bash",
    "html", "css", "php", "kotlin", "swift",
    # data and ML
    "excel", "power bi", "tableau", "pandas", "numpy", "matplotlib", "scikit-learn", "pytorch",
    "tensorflow", "keras", "statistics", "machine learning", "deep learning", "nlp",
    "computer vision", "llm", "data visualization", "a/b testing", "etl", "data warehousing",
    "spark", "airflow",
    # databases
    "postgresql", "mysql", "sqlite", "oracle", "mongodb", "redis",
    # backend, frontend, mobile
    "fastapi", "django", "flask", "rest api", "node.js", ".net", "react", "next.js", "vue",
    "angular", "flutter",
    # tools, testing, cloud, design
    "git", "docker", "kubernetes", "terraform", "ci/cd", "linux", "aws", "azure", "gcp",
    "celery", "playwright", "selenium", "jira", "figma",
)

# Georgian words for the same skills. The CV can say "სტატისტიკა", we show "statistics".
GEORGIAN_ALIASES = {
    "სტატისტიკ": "statistics",
    "მანქანური სწავლ": "machine learning",
    "ღრმა სწავლ": "deep learning",
    "მონაცემთა ვიზუალიზაცი": "data visualization",
    "ექსელ": "excel",
}


def find_skills(lowered: str) -> list[str]:
    """Skills that appear as whole words (so 'java' does not match 'javascript')."""
    found = []
    for skill in SKILLS:
        # Whole word only, an optional plural "s" is allowed ("REST APIs").
        pattern = r"(?<![\w+#])" + re.escape(skill) + r"s?(?![\w+#])"
        if re.search(pattern, lowered):
            found.append(skill)
    for georgian, skill in GEORGIAN_ALIASES.items():
        if skill not in found and re.search(r"\b" + re.escape(georgian), lowered):
            found.append(skill)
    return found
