"""Personal details must be removed before a CV goes to Gemini. Fictional data only."""

from app.ai.redact import redact

CV = """Nika Example
Tbilisi, Example street 12
nika.example@example.com | +995 555 12 34 56 | linkedin.com/in/nika-example
Date of birth: 01.02.2001
Experience
Data Analyst Intern, Example Bank, 2024-2025
Built 12 Power BI dashboards for 3 teams and cut report time by 40%.
Personal ID 01234567890
Skills: Python, SQL, Excel"""


def test_contact_details_are_removed():
    result = redact(CV)
    for secret in (
        "Nika", "Example street", "nika.example@example.com", "555 12 34 56",
        "linkedin.com", "01.02.2001", "01234567890",
    ):
        assert secret not in result.text
    assert result.removed >= 7


def test_work_details_stay():
    text = redact(CV).text
    assert "Data Analyst Intern, Example Bank, 2024-2025" in text
    assert "Built 12 Power BI dashboards for 3 teams and cut report time by 40%." in text
    assert "Skills: Python, SQL, Excel" in text


def test_georgian_name_and_phone_are_removed():
    text = redact("ნიკა მაგალითაძე\nტელ: 555 123 456\nმისამართი: თბილისი\nგამოცდილება").text
    assert "ნიკა" not in text
    assert "555 123 456" not in text
    assert "თბილისი" not in text
    assert "გამოცდილება" in text


def test_a_heading_on_the_first_line_is_kept():
    assert redact("Curriculum Vitae\nPython developer").text.startswith("Curriculum Vitae")


def test_links_are_removed():
    text = redact("Portfolio: https://example.com/me and github.com/someone").text
    assert "example.com" not in text and "github.com" not in text
