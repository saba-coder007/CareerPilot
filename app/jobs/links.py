"""Build search links for job sites in Georgia.

CareerPilot does not copy or store job ads. We only build a link to the job
site's own search page, and the user opens it in their browser.
Only the short search word goes into the link, never text from the CV.
"""

from dataclasses import dataclass
from urllib.parse import urlencode

MAX_QUERY_LENGTH = 60


@dataclass(frozen=True)
class JobSite:
    name: str
    search_url: str
    query_param: str
    extra_params: tuple[tuple[str, str], ...] = ()


@dataclass(frozen=True)
class JobLink:
    site: str
    url: str


# Search URLs checked by hand on 2026-12-15.
# Only plain links to public search pages: no scraping, no logos, no copied job ads.
JOB_SITES = (
    JobSite("myjobs.ge", "https://myjobs.ge/vacancy", "keyword"),
    JobSite("hr.ge", "https://www.hr.ge/search-posting", "q"),
)


def clean_query(raw: str) -> str:
    """Join extra spaces and cut very long text, so the link stays short."""
    query = " ".join(raw.split())
    return query[:MAX_QUERY_LENGTH].strip()


def build_job_links(raw_query: str, sites: tuple[JobSite, ...] = JOB_SITES) -> list[JobLink]:
    """Return one search link per job site, or an empty list for an empty query."""
    query = clean_query(raw_query)
    if not query:
        return []
    links = []
    for site in sites:
        params = {site.query_param: query, **dict(site.extra_params)}
        links.append(JobLink(site.name, f"{site.search_url}?{urlencode(params)}"))
    return links
