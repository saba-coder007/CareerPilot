from app.jobs.links import JOB_SITES, MAX_QUERY_LENGTH, build_job_links, clean_query


def test_one_link_per_site():
    links = build_job_links("python developer")
    assert [link.site for link in links] == [site.name for site in JOB_SITES]


def test_links_use_https():
    for link in build_job_links("python"):
        assert link.url.startswith("https://")


def test_known_urls():
    urls = {link.site: link.url for link in build_job_links("python developer")}
    assert urls["myjobs.ge"] == "https://myjobs.ge/vacancy?keyword=python+developer"
    assert urls["hr.ge"] == "https://www.hr.ge/search-posting?q=python+developer"


def test_special_characters_are_encoded():
    url = build_job_links("C# & .NET")[0].url
    assert url == "https://myjobs.ge/vacancy?keyword=C%23+%26+.NET"


def test_georgian_text_is_encoded():
    url = build_job_links("დეველოპერი")[0].url
    assert "დ" not in url
    assert url.startswith("https://myjobs.ge/vacancy?keyword=%E1%83%93")


def test_clean_query_joins_spaces_and_cuts_length():
    assert clean_query("  data \n  analyst  ") == "data analyst"
    assert len(clean_query("a" * 500)) == MAX_QUERY_LENGTH


def test_empty_query_gives_no_links():
    assert build_job_links("") == []
    assert build_job_links("   \n ") == []
