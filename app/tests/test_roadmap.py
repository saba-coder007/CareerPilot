from app.cv.skills import SKILLS
from app.jobs.roles import ROLES
from app.roadmap.plan import RESOURCES, ROADMAPS, build_roadmap


def test_every_role_has_a_roadmap():
    assert set(ROADMAPS) == {role.key for role in ROLES}


def test_every_roadmap_skill_has_a_learning_page():
    for role_key, skills in ROADMAPS.items():
        assert 3 <= len(skills) <= 6, role_key
        assert len(set(skills)) == len(skills), role_key
        for skill in skills:
            assert skill in RESOURCES, (role_key, skill)


def test_learning_pages_are_safe_links():
    for skill, resource in RESOURCES.items():
        assert resource.skill == skill
        # The CV analyzer must be able to find the skill, or it would never be marked as done.
        assert skill in SKILLS, skill
        assert resource.url.startswith("https://"), skill
        assert " " not in resource.url and "?" not in resource.url, skill


def test_cv_skills_are_marked_as_done_and_order_is_kept():
    roadmap = build_roadmap("data_analyst", ["sql", "python", "docker"])
    assert [step.skill for step in roadmap.have] == ["sql", "python"]
    assert [step.skill for step in roadmap.to_learn] == ["excel", "power bi", "pandas", "statistics"]
    assert roadmap.total == 6


def test_without_cv_everything_is_to_learn():
    roadmap = build_roadmap("ui_ux_designer", [])
    assert roadmap.have == ()
    assert [step.name for step in roadmap.to_learn] == ["Figma", "HTML", "CSS"]
