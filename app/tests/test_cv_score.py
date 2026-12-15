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


def test_verb_forms_are_recognized():
    report = score_cv("Developed an app with 1,200 users\nAnalyzing 50,000 records with SQL")
    achievements = next(c for c in report.checks if c.name == "Measured achievements")
    assert achievements.points == 10


def test_too_little_text_is_flagged():
    assert score_cv("Python SQL Docker").too_little_text
    assert not score_cv("word " * 200).too_little_text


def test_combined_and_decorated_headings():
    report = score_cv("WORK EXPERIENCE / PROJECTS\nEducation:\nTechnical Skills")
    assert report.checks[0].points == 24


def test_long_sentence_is_not_a_heading():
    tip = score_cv("I have a lot of experience with many different projects in teams.").checks[0].tip
    assert "Experience" in tip


def test_linkedin_word_counts_as_link():
    contact = score_cv("me@example.com\n+995 555 12 34 56\nLinkedIn").checks[1]
    assert contact.points == 6


def test_more_number_formats_count_as_achievements():
    text = (
        "Built a platform for over 10,000 users\n"
        "Improved load time ~40 %\n"
        "Produced videos with millions of views\n"
        "Optimized queries 3x faster"
    )
    achievements = next(c for c in score_cv(text).checks if c.name == "Measured achievements")
    assert achievements.points == 20


def test_plural_and_new_skills():
    found = find_skills("rest apis, pl/sql, next.js, redis, ci/cd")
    for skill in ("rest api", "pl/sql", "next.js", "redis", "ci/cd"):
        assert skill in found


def test_student_experience_tip():
    tip = score_cv("Education\nSkills\nProjects").checks[0].tip
    assert "Internships" in tip
