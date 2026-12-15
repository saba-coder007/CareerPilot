// CareerPilot web UI. Plain JavaScript, no build step.
// Everything that comes from the server or the AI is shown with textContent, never innerHTML.
"use strict";

const TEXT = {
  en: {
    game: "🏔️ Play Interview Climb",
    hero_title: "Your CV, your next job, your learning plan.",
    hero_text: "Upload your CV, get an AI review, then search jobs in Georgia and see what to learn next.",
    cv_title: "AI review of your CV",
    cv_hint: "PDF or DOCX, up to 5 MB. English and Georgian CVs work.",
    drop: "Click to choose your CV, or drop it here",
    privacy: "Before your CV goes to Google Gemini, we remove your name, email, phone, links, ID, birth date and address. Nothing is saved. Google may use the rest of the text to improve its AI, so only upload what you are OK sharing. 18+ only.",
    analyze: "Analyze my CV",
    loading: "The AI is reading your CV. This can take up to a minute…",
    no_key: "The AI is not set up yet: add GEMINI_API_KEY to the .env file and restart.",
    score: "CV score",
    redacted: "{n} personal details were removed before sending.",
    other_lang: "This review is in the other language.",
    reanalyze: "Analyze again",
    empty_pages: "Pages without readable text: {pages}. They may be images; export the CV again from Word or Google Docs.",
    strengths: "What is good",
    fixes: "What to fix",
    none: "Nothing here.",
    jobs_title: "Find jobs",
    jobs_hint: "Pick a role. We open the job sites' own search pages in a new tab; we do not copy or store their ads.",
    role: "Role",
    suggested: "⭐ {label} (fits your CV)",
    not_affiliated: "CareerPilot is not affiliated with these job sites.",
    road_title: "Learning roadmap",
    road_hint: "Key skills for the role. Links go to free, official learning pages.",
    road_progress: "{role}: your CV shows {have} of {total} key skills",
    road_no_cv: "Upload your CV above and we will mark the skills you already have.",
    road_have: "Already in your CV",
    road_next: "Learn next",
    road_done: "Your CV already shows every key skill for this role. 🎉",
    footer: "CareerPilot runs on your own computer. Free and open source.",
    error: "Something went wrong. Try again.",
  },
  ka: {
    game: "🏔️ ითამაშე Interview Climb",
    hero_title: "შენი CV, შემდეგი სამსახური და სასწავლო გეგმა.",
    hero_text: "ატვირთე CV, მიიღე AI-ის შეფასება, მოძებნე ვაკანსიები საქართველოში და ნახე, რა ისწავლო შემდეგ.",
    cv_title: "CV-ის AI შეფასება",
    cv_hint: "PDF ან DOCX, მაქს. 5 MB. ქართული და ინგლისური CV-ები ორივე მუშაობს.",
    drop: "დააჭირე CV-ის ასარჩევად, ან ჩააგდე აქ",
    privacy: "სანამ CV Google Gemini-ს გაეგზავნება, ვშლით სახელს, ელფოსტას, ტელეფონს, ბმულებს, პირად ნომერს, დაბადების თარიღს და მისამართს. არაფერი ინახება. Google-მა დარჩენილი ტექსტი შეიძლება AI-ის გასაუმჯობესებლად გამოიყენოს, ამიტომ ატვირთე მხოლოდ ის, რისი გაზიარებაც არ გაწუხებს. მხოლოდ 18+.",
    analyze: "შეაფასე ჩემი CV",
    loading: "AI კითხულობს შენს CV-ს. შეიძლება ერთ წუთამდე დასჭირდეს…",
    no_key: "AI ჯერ არ არის მომართული: ჩაწერე GEMINI_API_KEY .env ფაილში და თავიდან ჩართე.",
    score: "CV-ის ქულა",
    redacted: "გაგზავნამდე წაიშალა {n} პირადი მონაცემი.",
    other_lang: "ეს შეფასება მეორე ენაზეა.",
    reanalyze: "ხელახლა შეფასება",
    empty_pages: "გვერდები, სადაც ტექსტი არ იკითხება: {pages}. შეიძლება სურათებია; CV თავიდან შეინახე Word-იდან ან Google Docs-იდან.",
    strengths: "რა არის კარგი",
    fixes: "რა გამოასწორო",
    none: "აქ არაფერია.",
    jobs_title: "ვაკანსიების ძებნა",
    jobs_hint: "აირჩიე როლი. ვაკანსიების საიტების საკუთარ ძებნის გვერდს ახალ ტაბში ვხსნით; მათ განცხადებებს არ ვაკოპირებთ და არ ვინახავთ.",
    role: "როლი",
    suggested: "⭐ {label} (შენს CV-ს ერგება)",
    not_affiliated: "CareerPilot ამ საიტებთან დაკავშირებული არ არის.",
    road_title: "სასწავლო გეგმა",
    road_hint: "როლის მთავარი უნარები. ბმულები უფასო, ოფიციალურ სასწავლო გვერდებზეა.",
    road_progress: "{role}: შენს CV-ში ჩანს {have} / {total} მთავარი უნარი",
    road_no_cv: "ატვირთე CV ზემოთ და მოვნიშნავთ, რომელი უნარები უკვე გაქვს.",
    road_have: "უკვე გაქვს CV-ში",
    road_next: "შემდეგ ისწავლე",
    road_done: "შენს CV-ში ამ როლის ყველა მთავარი უნარი ჩანს. 🎉",
    footer: "CareerPilot შენს კომპიუტერზე მუშაობს. უფასო და ღია კოდით.",
    error: "რაღაც შეცდომა მოხდა. სცადე თავიდან.",
  },
};

const state = {
  lang: localStorage.getItem("cp_lang") === "ka" ? "ka" : "en",
  file: null,
  review: null, // last AI review
  reviewLang: null,
  roles: [],
  role: null,
};

const $ = (id) => document.getElementById(id);

function t(key, values = {}) {
  let text = (TEXT[state.lang] && TEXT[state.lang][key]) || TEXT.en[key] || key;
  for (const [name, value] of Object.entries(values)) text = text.replaceAll(`{${name}}`, value);
  return text;
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function safeLink(url, text, className) {
  const a = el("a", text, className);
  // Only https links from our server lists, never javascript: or other schemes.
  a.href = url.startsWith("https://") ? url : "#";
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

async function api(path, options) {
  const response = await fetch(path, options);
  let body = null;
  try { body = await response.json(); } catch { /* not JSON */ }
  if (!response.ok) throw new Error((body && body.detail) || t("error"));
  return body;
}

// ---------- language ----------
function applyLanguage() {
  document.documentElement.lang = state.lang;
  for (const node of document.querySelectorAll("[data-i18n]")) node.textContent = t(node.dataset.i18n);
  for (const button of document.querySelectorAll("[data-lang]")) {
    button.classList.toggle("active", button.dataset.lang === state.lang);
  }
  if (state.file) $("drop-text").textContent = state.file.name;
  renderReview();
  loadRoles();
}

function setLanguage(lang) {
  state.lang = lang;
  localStorage.setItem("cp_lang", lang);
  applyLanguage(); // keeps the uploaded file and the review
}

// ---------- CV ----------
function chooseFile(file) {
  if (!file) return;
  state.file = file;
  $("drop-text").textContent = file.name;
  $("analyze").disabled = false;
  $("cv-error").hidden = true;
}

async function analyze() {
  if (!state.file) return;
  const form = new FormData();
  form.append("file", state.file);
  form.append("lang", state.lang);
  $("analyze").disabled = true;
  $("loading").hidden = false;
  $("cv-error").hidden = true;
  try {
    state.review = await api("/api/cv/review", { method: "POST", body: form });
    state.reviewLang = state.lang;
    if (state.review.roles.length) state.role = state.review.roles[0].key;
    renderReview();
    await loadRoles();
  } catch (error) {
    $("cv-error").textContent = error.message;
    $("cv-error").hidden = false;
  } finally {
    $("analyze").disabled = false;
    $("loading").hidden = true;
  }
}

function renderReview() {
  const review = state.review;
  $("result").hidden = !review;
  if (!review) return;

  $("score-value").textContent = review.score;
  const ring = $("score-ring");
  ring.style.setProperty("--score", review.score);
  ring.dataset.level = review.score >= 75 ? "good" : review.score >= 50 ? "ok" : "low";

  $("summary").textContent = review.summary;
  $("redacted").textContent = review.redacted ? t("redacted", { n: review.redacted }) : "";
  $("lang-note").hidden = state.reviewLang === state.lang;

  const empty = review.empty_pages || [];
  $("empty-pages").hidden = !empty.length;
  $("empty-pages").textContent = empty.length ? t("empty_pages", { pages: empty.join(", ") }) : "";

  const strengths = $("strengths");
  strengths.replaceChildren(
    ...(review.strengths.length ? review.strengths.map((s) => el("li", s)) : [el("li", t("none"), "muted")]),
  );
  const fixes = $("fixes");
  fixes.replaceChildren(
    ...(review.fixes.length
      ? review.fixes.map((fix) => {
          const li = el("li");
          li.append(el("strong", fix.problem), el("p", fix.suggestion));
          return li;
        })
      : [el("li", t("none"), "muted")]),
  );
}

// ---------- jobs ----------
async function loadRoles() {
  state.roles = await api(`/api/roles?lang=${state.lang}`);
  const suggested = state.review ? state.review.roles.map((r) => r.key) : [];
  const ordered = [
    ...state.roles.filter((r) => suggested.includes(r.key)),
    ...state.roles.filter((r) => !suggested.includes(r.key)),
  ];
  if (!state.role) state.role = ordered[0].key;
  const select = $("role");
  select.replaceChildren(
    ...ordered.map((role) => {
      const label = suggested.includes(role.key) ? t("suggested", { label: role.label }) : role.label;
      const option = el("option", label);
      option.value = role.key;
      return option;
    }),
  );
  select.value = state.role;
  await Promise.all([loadJobs(), loadRoadmap()]);
}

async function loadJobs() {
  const data = await api(`/api/jobs?role=${encodeURIComponent(state.role)}&lang=${state.lang}`);
  const box = $("job-links");
  box.replaceChildren(
    ...data.searches.flatMap((search) =>
      search.links.map((link) => safeLink(link.url, `${link.site}: ${search.query}`, "btn job")),
    ),
  );
}

async function loadRoadmap() {
  const skills = state.review ? state.review.skills : [];
  const query = new URLSearchParams({ role: state.role });
  for (const skill of skills) query.append("skills", skill);
  const plan = await api(`/api/roadmap?${query}`);
  const role = state.roles.find((r) => r.key === state.role);
  const box = $("roadmap");
  const parts = [];

  if (!state.review) parts.push(el("p", t("road_no_cv"), "notice info"));
  const progress = el("div", undefined, "progress");
  const bar = el("div", undefined, "bar");
  bar.style.setProperty("--done", plan.total ? plan.have.length / plan.total : 0);
  progress.append(bar);
  parts.push(
    el("p", t("road_progress", { role: role ? role.label : "", have: plan.have.length, total: plan.total }), "small"),
    progress,
  );

  if (plan.have.length) {
    const have = el("p");
    have.append(el("strong", `✅ ${t("road_have")}: `), document.createTextNode(plan.have.map((s) => s.name).join(", ")));
    parts.push(have);
  }
  if (!plan.to_learn.length) {
    parts.push(el("p", t("road_done"), "notice good"));
  } else {
    parts.push(el("h3", `📚 ${t("road_next")}`));
    const list = el("ol", undefined, "learn");
    for (const step of plan.to_learn) {
      const li = el("li");
      li.append(el("strong", step.name), document.createTextNode(" · "), safeLink(step.url, step.title));
      list.append(li);
    }
    parts.push(list);
  }
  box.replaceChildren(...parts);
}

// ---------- start ----------
async function checkHealth() {
  try {
    const health = await api("/api/health");
    $("key-warning").hidden = health.ai.key_set;
  } catch {
    /* the review call will show the error */
  }
}

document.addEventListener("DOMContentLoaded", () => {
  for (const button of document.querySelectorAll("[data-lang]")) {
    button.addEventListener("click", () => setLanguage(button.dataset.lang));
  }
  $("cv-file").addEventListener("change", (event) => chooseFile(event.target.files[0]));
  const drop = $("drop");
  drop.addEventListener("dragover", (event) => { event.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (event) => {
    event.preventDefault();
    drop.classList.remove("over");
    chooseFile(event.dataTransfer.files[0]);
  });
  $("analyze").addEventListener("click", analyze);
  $("reanalyze").addEventListener("click", analyze);
  $("role").addEventListener("change", (event) => {
    state.role = event.target.value;
    loadJobs();
    loadRoadmap();
  });
  applyLanguage();
  checkHealth();
});
