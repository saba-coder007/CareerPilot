from app.cv.score import find_skills, score_cv

GOOD_CV = """Nino Example (fictional)
nino@example.com | +995 555 12 34 56 | linkedin.com/in/nino-example
Experience
Data Analyst Intern, Example LLC, 2025
Reduced report preparation time by 30% with Python and SQL
Automated 12 weekly Excel reports
Built a dashboard used by 40 managers
Improved data quality checks, cutting errors by 15%
Increased survey response rate by 20%
Education
BSc Computer Science, 2026
Skills
Python, SQL, pandas, Power BI, Git
Projects
Churn prediction with scikit-learn
"""


def test_max_score_parts_for_good_cv():
    report = score_cv(GOOD_CV + " filler" * 250)
    points = {check.name: check.points for check in report.checks}
    assert points == {
        "Sections": 24,
        "Contact": 6,
        "Technical skills": 25,
        "Measured achievements": 25,
        "Length": 20,
    }
    assert report.total == 100


def test_empty_cv_scores_zero_with_tips():
    report = score_cv("hello")
    assert report.total == 0
    assert all(check.tip for check in report.checks)


def test_georgian_section_headings():
    report = score_cv("გამოცდილება\nგანათლება\nუნარები\nპროექტები")
    assert report.checks[0].points == 24


def test_missing_sections_are_named():
    tip = score_cv("Experience\nSkills").checks[0].tip
    assert "Education" in tip and "Projects" in tip


def test_skills_match_whole_words_only():
    assert find_skills("javascript developer") == ["javascript"]
    assert find_skills("c++ and c# and c") == ["c++", "c#"]
    assert find_skills("scikit-learn, sql") == ["sql", "scikit-learn"]


def test_years_are_not_achievements():
    report = score_cv("Built tools in 2024\nLed a team in 2023")
    achievements = next(c for c in report.checks if c.name == "Measured achievements")
    assert achievements.points == 0
