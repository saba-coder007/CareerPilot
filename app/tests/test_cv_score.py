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


def achievements_of(report):
    return next(check for check in report.checks if check.key == "achievements")


def test_max_score_parts_for_good_cv():
    report = score_cv(GOOD_CV + " filler" * 250)
    points = {check.key: check.points for check in report.checks}
    assert points == {
        "sections": 24,
        "contact": 6,
        "skills": 25,
        "achievements": 25,
        "length": 20,
    }
    assert report.total == 100


def test_empty_cv_scores_zero_with_reasons_and_fixes():
    report = score_cv("hello")
    assert report.total == 0
    assert all(check.why and check.fixes for check in report.checks)


def test_full_checks_need_no_fixes():
    report = score_cv(GOOD_CV + " filler" * 250)
    assert all(check.is_full and not check.fixes for check in report.checks)


def test_georgian_section_headings():
    report = score_cv("გამოცდილება\nგანათლება\nუნარები\nპროექტები")
    assert report.checks[0].points == 24


def test_missing_sections_are_named():
    check = score_cv("Experience\nSkills").checks[0]
    assert "Missing: Education, Projects" in check.why
    assert len(check.fixes) == 2


def test_skills_match_whole_words_only():
    assert find_skills("javascript developer") == ["javascript"]
    assert find_skills("c++ and c# and c") == ["c++", "c#"]
    assert find_skills("scikit-learn, sql") == ["sql", "scikit-learn"]


def test_years_are_not_achievements():
    report = score_cv("Built tools in 2024\nLed a team in 2023")
    achievements = achievements_of(report)
    assert achievements.points == 0


def test_verb_forms_are_recognized():
    report = score_cv("Developed an app with 1,200 users\nAnalyzing 50,000 records with SQL")
    achievements = achievements_of(report)
    assert achievements.points == 10


def test_too_little_text_is_flagged():
    assert score_cv("Python SQL Docker").too_little_text
    assert not score_cv("word " * 200).too_little_text


def test_combined_and_decorated_headings():
    report = score_cv("WORK EXPERIENCE / PROJECTS\nEducation:\nTechnical Skills")
    assert report.checks[0].points == 24


def test_long_sentence_is_not_a_heading():
    text = "I have a lot of experience with many different projects in teams."
    assert "Missing: Experience" in score_cv(text).checks[0].why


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
    achievements = achievements_of(score_cv(text))
    assert achievements.points == 20


def test_plural_and_new_skills():
    found = find_skills("rest apis, pl/sql, next.js, redis, ci/cd")
    for skill in ("rest api", "pl/sql", "next.js", "redis", "ci/cd"):
        assert skill in found


def test_student_experience_tip():
    fixes = score_cv("Education\nSkills\nProjects").checks[0].fixes
    assert "Internships" in fixes[0]


def test_contact_names_what_is_missing():
    check = score_cv("me@example.com").checks[1]
    assert "Missing: phone number, LinkedIn or GitHub link" in check.why


def test_achievement_fix_points_to_lines_without_numbers():
    text = "Developed a website for a local shop\nLed the student robotics club team"
    fixes = achievements_of(score_cv(text)).fixes
    assert len(fixes) == 2
    assert "Developed a website for a local shop" in fixes[0]


def test_length_fix_says_shorter_or_longer():
    assert "more detail" in score_cv("word " * 100).checks[4].fixes[0]
    assert "shorter" in score_cv("word " * 1000).checks[4].fixes[0]


GEORGIAN_CV = """ნინო მაგალითი (გამოგონილი)
nino@example.com | +995 555 12 34 56 | github.com/nino-example
სამუშაო გამოცდილება
მონაცემთა ანალიტიკოსი (სტაჟიორი), მაგალითი შპს, 2025
ანგარიშების მომზადების დრო 30%-ით შევამცირე Python-ით და SQL-ით
ავტომატიზაცია გავუკეთე 12 ყოველკვირეულ ანგარიშს
ავაწყე დაშბორდი, რომელსაც 40 მენეჯერი იყენებს
გავზარდე გამოკითხვაში მონაწილეობა 20%-ით
შევქმენი მონაცემების შემოწმების სისტემა, შეცდომები 15%-ით შემცირდა
განათლება
კომპიუტერული მეცნიერებების ბაკალავრი, 2026
ტექნიკური უნარები
Python, SQL, pandas, Power BI, Git, სტატისტიკა
პროექტები
მომხმარებლების გადინების პროგნოზი scikit-learn-ით
"""


def test_georgian_cv_gets_full_points():
    report = score_cv(GEORGIAN_CV + " სიტყვა" * 250)
    assert {check.key: check.is_full for check in report.checks} == {
        "sections": True,
        "contact": True,
        "skills": True,
        "achievements": True,
        "length": True,
    }
    assert "statistics" in report.skills_found


def test_georgian_capital_letters_headings():
    # Georgian "capital" letters (Mtavruli) are lowered to normal letters.
    report = score_cv("ᲒᲐᲛᲝᲪᲓᲘᲚᲔᲑᲐ\nᲒᲐᲜᲐᲗᲚᲔᲑᲐ\nᲣᲜᲐᲠᲔᲑᲘ\nᲞᲠᲝᲔᲥᲢᲔᲑᲘ")
    assert report.checks[0].points == 24


def test_georgian_number_words_count():
    assert achievements_of(score_cv("ათასობით მომხმარებლისთვის შევქმენი აპლიკაცია")).points == 5


def test_review_in_georgian():
    check = score_cv("me@example.com", lang="ka").checks[1]
    assert check.name == "კონტაქტი"
    assert "აკლია: ტელეფონის ნომერი, LinkedIn-ის ან GitHub-ის ბმული" in check.why
    assert check.fixes


def test_same_points_in_both_languages():
    english = score_cv(GEORGIAN_CV, lang="en")
    georgian = score_cv(GEORGIAN_CV, lang="ka")
    assert [c.points for c in english.checks] == [c.points for c in georgian.checks]
