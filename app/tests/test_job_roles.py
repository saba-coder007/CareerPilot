import re

from app.jobs.roles import ROLES, ROLES_BY_KEY, suggest_roles


def test_data_skills_suggest_data_analyst_first():
    roles = suggest_roles(["sql", "excel", "power bi", "python"])
    assert roles[0].key == "data_analyst"


def test_no_skills_no_suggestions():
    assert suggest_roles([]) == []


def test_suggestions_are_limited():
    assert len(suggest_roles(["python", "sql", "docker", "react", "figma"], limit=3)) == 3


def test_data_analyst_uses_short_words_in_both_languages():
    assert ROLES_BY_KEY["data_analyst"].queries == ("analyst", "ანალიტიკოსი")


def test_queries_are_short_and_unique():
    for role in ROLES:
        assert 1 <= len(role.queries) <= 3, role.key
        assert len(set(role.queries)) == len(role.queries), role.key
        for query in role.queries:
            assert len(query.split()) <= 2, (role.key, query)


def test_role_keys_are_unique_and_skills_known():
    from app.cv.skills import SKILLS

    assert len(ROLES_BY_KEY) == len(ROLES)
    for role in ROLES:
        assert role.skills <= set(SKILLS), role.key


GEORGIAN_LETTER = re.compile("[\u10d0-\u10ff]")
GEORGIAN_VOWELS = "აეიოუ"


def test_georgian_search_words_are_whole_words():
    # A whole Georgian word ends in a vowel ("ანალიტიკოსი"), a cut one does not ("ანალიტიკოს").
    for role in ROLES:
        for query in role.queries:
            for word in query.split():
                if GEORGIAN_LETTER.search(word):
                    assert word[-1] in GEORGIAN_VOWELS, (role.key, word)
