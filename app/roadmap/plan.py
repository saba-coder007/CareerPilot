"""Learning roadmap: which skills a role needs, which the CV already shows, and where to learn the rest.

We only link to free, official learning pages. We do not copy their text, logos or images,
and no user data goes into the links. Every link was opened and checked by hand on 2026-12-15.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class Resource:
    skill: str  # the key used by app.cv.skills, e.g. "power bi"
    name: str  # how we show the skill, e.g. "Power BI"
    title: str  # the page we link to
    url: str


RESOURCES = {
    resource.skill: resource
    for resource in (
        Resource("excel", "Excel", "Microsoft Support: Excel help & learning",
                 "https://support.microsoft.com/en-us/excel"),
        Resource("sql", "SQL", "PostgreSQL docs: The SQL Language",
                 "https://www.postgresql.org/docs/current/tutorial-sql.html"),
        Resource("power bi", "Power BI", "Microsoft Learn: Power BI training",
                 "https://learn.microsoft.com/en-us/training/powerplatform/power-bi"),
        Resource("python", "Python", "The Python Tutorial",
                 "https://docs.python.org/3/tutorial/"),
        Resource("pandas", "pandas", "pandas: Getting started",
                 "https://pandas.pydata.org/docs/getting_started/index.html"),
        Resource("statistics", "Statistics", "Khan Academy: Statistics and probability",
                 "https://www.khanacademy.org/math/statistics-probability"),
        Resource("numpy", "NumPy", "NumPy: the absolute basics for beginners",
                 "https://numpy.org/doc/stable/user/absolute_beginners.html"),
        Resource("scikit-learn", "scikit-learn", "scikit-learn: Getting started",
                 "https://scikit-learn.org/stable/getting_started.html"),
        Resource("pytorch", "PyTorch", "PyTorch: Learn the basics",
                 "https://docs.pytorch.org/tutorials/beginner/basics/intro.html"),
        Resource("airflow", "Airflow", "Apache Airflow: Tutorials",
                 "https://airflow.apache.org/docs/apache-airflow/stable/tutorial/index.html"),
        Resource("spark", "Spark", "Apache Spark: Quick start",
                 "https://spark.apache.org/docs/latest/quick-start.html"),
        Resource("docker", "Docker", "Docker docs: Get started",
                 "https://docs.docker.com/get-started/"),
        Resource("git", "Git", "Pro Git book (free)",
                 "https://git-scm.com/book/en/v2"),
        Resource("java", "Java", "Dev.java: Learn Java",
                 "https://dev.java/learn/"),
        Resource("javascript", "JavaScript", "MDN: JavaScript Guide",
                 "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide"),
        Resource("typescript", "TypeScript", "The TypeScript Handbook",
                 "https://www.typescriptlang.org/docs/handbook/intro.html"),
        Resource("django", "Django", "Django: Writing your first Django app",
                 "https://docs.djangoproject.com/en/stable/intro/tutorial01/"),
        Resource("fastapi", "FastAPI", "FastAPI: Tutorial - User Guide",
                 "https://fastapi.tiangolo.com/tutorial/"),
        Resource("rest api", "REST API / HTTP", "MDN: Overview of HTTP",
                 "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview"),
        Resource("node.js", "Node.js", "Node.js Learn: Introduction to Node.js",
                 "https://nodejs.org/en/learn/getting-started/introduction-to-nodejs"),
        Resource("redis", "Redis", "Redis docs: Quick starts",
                 "https://redis.io/docs/latest/develop/get-started/"),
        Resource("html", "HTML", "MDN: Structuring content with HTML",
                 "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content"),
        Resource("css", "CSS", "MDN: CSS styling basics",
                 "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics"),
        Resource("react", "React", "React: Quick Start",
                 "https://react.dev/learn"),
        Resource("kotlin", "Kotlin", "Kotlin: Get started",
                 "https://kotlinlang.org/docs/getting-started.html"),
        Resource("swift", "Swift", "The Swift Programming Language",
                 "https://docs.swift.org/latest/documentation/the-swift-programming-language/"),
        Resource("flutter", "Flutter", "Flutter: Get started",
                 "https://docs.flutter.dev/get-started"),
        Resource("selenium", "Selenium", "Selenium documentation",
                 "https://www.selenium.dev/documentation/"),
        Resource("playwright", "Playwright", "Playwright: Installation",
                 "https://playwright.dev/docs/intro"),
        Resource("jira", "Jira", "Atlassian: Get started with Jira",
                 "https://www.atlassian.com/software/jira/guides"),
        Resource("linux", "Linux", "Ubuntu: The Linux command line for beginners",
                 "https://ubuntu.com/tutorials/command-line-for-beginners"),
        Resource("ci/cd", "CI/CD", "GitHub Actions documentation",
                 "https://docs.github.com/en/actions"),
        Resource("kubernetes", "Kubernetes", "Kubernetes: Learn Kubernetes basics",
                 "https://kubernetes.io/docs/tutorials/kubernetes-basics/"),
        Resource("terraform", "Terraform", "HashiCorp: Terraform tutorials",
                 "https://developer.hashicorp.com/terraform/tutorials"),
        Resource("figma", "Figma", "Figma Learn",
                 "https://help.figma.com/hc/en-us"),
    )
}

# Skills per role, most important first: learn them in this order.
ROADMAPS = {
    "data_analyst": ("excel", "sql", "power bi", "python", "pandas", "statistics"),
    "data_scientist": ("python", "numpy", "pandas", "statistics", "scikit-learn", "pytorch"),
    "data_engineer": ("sql", "python", "git", "airflow", "spark", "docker"),
    "software_developer": ("git", "python", "javascript", "java", "sql"),
    "python_developer": ("python", "git", "sql", "django", "fastapi", "docker"),
    "backend_developer": ("git", "sql", "rest api", "node.js", "redis", "docker"),
    "frontend_developer": ("git", "html", "css", "javascript", "typescript", "react"),
    "mobile_developer": ("git", "kotlin", "swift", "flutter"),
    "qa_engineer": ("git", "python", "sql", "selenium", "playwright", "jira"),
    "devops_engineer": ("linux", "git", "docker", "ci/cd", "kubernetes", "terraform"),
    "ui_ux_designer": ("figma", "html", "css"),
}


@dataclass(frozen=True)
class Roadmap:
    have: tuple[Resource, ...]  # skills the CV already shows
    to_learn: tuple[Resource, ...]  # missing skills, in learning order

    @property
    def total(self) -> int:
        return len(self.have) + len(self.to_learn)


def build_roadmap(role_key: str, cv_skills: list[str]) -> Roadmap:
    """Split the role's skills into the ones the CV shows and the ones to learn next."""
    found = set(cv_skills)
    steps = [RESOURCES[skill] for skill in ROADMAPS[role_key]]
    return Roadmap(
        have=tuple(step for step in steps if step.skill in found),
        to_learn=tuple(step for step in steps if step.skill not in found),
    )
