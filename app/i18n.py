"""All user-facing text in English and Georgian. Add a key to BOTH languages."""

LANGUAGES = {"en": "English", "ka": "ქართული"}

TEXTS = {
    "en": {
        # page
        "ui.privacy": (
            "Your CV is processed in memory only and is never stored. "
            "This is not career advice and gives no job guarantee."
        ),
        "ui.cv_header": "CV Analyzer",
        "ui.upload": "Upload your CV (PDF or DOCX, max 5 MB). English and Georgian CVs work.",
        "ui.empty_pages": (
            "Page(s) {pages} of {total} have no readable text. They are probably images or "
            "'printed' from a browser. Application systems cannot read them either. "
            "Export the CV again from Word or Google Docs."
        ),
        "ui.too_little": (
            "We could only read {words} words from this file. It is probably saved as images or "
            "shapes (for example printed from a browser). Export it again from Word or Google Docs "
            "as PDF or DOCX. Many company application systems would also fail to read it."
        ),
        "ui.score": "CV score",
        "ui.review": "Review: why you got this score and what to change",
        "ui.why": "Why",
        "ui.change": "What to change",
        "ui.nothing": "Nothing to change here. 👍",
        # job search
        "jobs.header": "Find jobs",
        "jobs.caption": (
            "The buttons open the job site in a new tab. Only your search words are sent, "
            "never your CV. CareerPilot does not copy or store job ads "
            "and is not affiliated with these job sites."
        ),
        "jobs.role": "What do you want to search for?",
        "jobs.suggested": "⭐ {label} (matches your CV)",
        "jobs.custom": "Type my own",
        "jobs.custom_input": "Job title or skill",
        "jobs.hint": "Type a job title or skill, for example 'junior python developer'.",
        "jobs.both_languages": (
            "We use short search words in English and Georgian, so you see as many ads "
            "as possible."
        ),
        # learning roadmap
        "road.header": "Learning roadmap",
        "road.caption": (
            "Free official learning pages, in the order we suggest. The links open other "
            "websites; CareerPilot is not affiliated with them and sends them none of your data."
        ),
        "road.pick_role": "Choose a role above to see what to learn for it.",
        "road.no_cv": "Upload your CV above and we will mark the skills you already have.",
        "road.progress": "{role}: your CV shows {have} of {total} key skills",
        "road.have": "Already in your CV",
        "road.next": "Learn next",
        "road.done": "Your CV already shows every key skill for this role. 🎉",
        # score: check names
        "check.sections": "Sections",
        "check.contact": "Contact",
        "check.skills": "Technical skills",
        "check.achievements": "Measured achievements",
        "check.length": "Length",
        # score: shared words
        "word.none": "none",
        "word.and": " and ",
        "why.missing": " Missing: {missing}.",
        # sections
        "section.Experience": "Experience",
        "section.Education": "Education",
        "section.Skills": "Skills",
        "section.Projects": "Projects",
        "sections.why": "Headings we found: {found}.",
        "sections.fix.Experience": (
            "Add an 'Experience' heading. For each role write the job title, company and dates, "
            "then 2-4 bullet points. No job yet? Internships, volunteering or teaching assistant "
            "work count."
        ),
        "sections.fix.Education": "Add an 'Education' heading with your degree, university and years.",
        "sections.fix.Skills": (
            "Add a 'Skills' heading and list the concrete tools you use, for example Python, SQL, Git."
        ),
        "sections.fix.Projects": (
            "Add a 'Projects' heading with 1-3 projects: what you built, which tools you used "
            "and a GitHub link."
        ),
        # contact
        "contact.email": "email",
        "contact.phone": "phone number",
        "contact.link": "LinkedIn or GitHub link",
        "contact.why": "We found: {found}.",
        "contact.why_none": "We found no contact details.",
        "contact.fix": "Add your {missing} at the top, next to your name.",
        # skills
        "skills.why": "We recognized {count} tool(s): {skills}.",
        "skills.why_none": "We did not recognize any concrete tools or technologies.",
        "skills.fix_more": (
            "Name {count} more concrete tool(s) you really use in your 'Skills' section, for "
            "example Python, SQL, Excel, Git or Figma. Avoid general words like 'computer skills'."
        ),
        "skills.fix_mention": (
            "Mention the same tools in your Experience and Projects bullets, so readers see "
            "where you used them."
        ),
        # achievements
        "ach.why": (
            "{count} line(s) describe an action and show a result with a number. "
            "Full points need 5."
        ),
        "ach.fix_line": (
            'Add a number to this line: "{line}" (for example how many people or users, '
            "how much time you saved, or what percent)."
        ),
        "ach.fix_generic": (
            "Write bullet points that start with an action verb and end with a measurable "
            "result, for example 'Reduced report time by 30%'."
        ),
        # length
        "len.why": "Your CV has {words} words. The best range is 250-800 (one to two pages).",
        "len.fix_short": (
            "Add more detail: 2-4 bullet points for each role and project, "
            "and a short summary at the top."
        ),
        "len.fix_long": (
            "Make it shorter: remove old or unrelated jobs, long paragraphs and skills you repeat."
        ),
    },
    "ka": {
        # page
        "ui.privacy": (
            "შენი CV მუშავდება მხოლოდ მეხსიერებაში და არსად ინახება. "
            "ეს არ არის კარიერული რჩევა და სამსახურს არ გპირდება."
        ),
        "ui.cv_header": "CV-ის ანალიზი",
        "ui.upload": "ატვირთე CV (PDF ან DOCX, მაქს. 5 MB). ქართული და ინგლისური CV-ები ორივე მუშაობს.",
        "ui.empty_pages": (
            "{total} გვერდიდან {pages} გვერდზე ტექსტი ვერ წავიკითხეთ. ალბათ სურათია ან "
            "ბრაუზერიდანაა „დაპრინტული“. კომპანიების სისტემებიც ვერ წაიკითხავენ. "
            "CV თავიდან შეინახე Word-იდან ან Google Docs-იდან."
        ),
        "ui.too_little": (
            "ამ ფაილიდან მხოლოდ {words} სიტყვა წავიკითხეთ. ალბათ სურათებად ან ფიგურებად არის "
            "შენახული (მაგალითად ბრაუზერიდან დაპრინტული). თავიდან შეინახე Word-იდან ან "
            "Google Docs-იდან PDF ან DOCX ფორმატში. ბევრი კომპანიის სისტემაც ვერ წაიკითხავს."
        ),
        "ui.score": "CV-ის ქულა",
        "ui.review": "განხილვა: რატომ მიიღე ეს ქულა და რა შეცვალო",
        "ui.why": "რატომ",
        "ui.change": "რა შეცვალო",
        "ui.nothing": "აქ შესაცვლელი არაფერია. 👍",
        # job search
        "jobs.header": "ვაკანსიების ძებნა",
        "jobs.caption": (
            "ღილაკი საიტს ახალ ტაბში ხსნის. იგზავნება მხოლოდ საძიებო სიტყვები, CV არასოდეს. "
            "CareerPilot ვაკანსიებს არ აკოპირებს და არ ინახავს და ამ საიტებთან "
            "დაკავშირებული არ არის."
        ),
        "jobs.role": "რას ეძებ?",
        "jobs.suggested": "⭐ {label} (შენს CV-ს ემთხვევა)",
        "jobs.custom": "ჩემით ჩავწერ",
        "jobs.custom_input": "პოზიცია ან უნარი",
        "jobs.hint": "ჩაწერე პოზიცია ან უნარი, მაგალითად „junior python developer“.",
        "jobs.both_languages": (
            "ვიყენებთ მოკლე საძიებო სიტყვებს ინგლისურად და ქართულად, "
            "რომ რაც შეიძლება მეტი განცხადება ნახო."
        ),
        # learning roadmap
        "road.header": "სასწავლო გეგმა",
        "road.caption": (
            "უფასო ოფიციალური სასწავლო გვერდები, ჩვენ მიერ შემოთავაზებული თანმიმდევრობით. "
            "ლინკები სხვა საიტებს ხსნის; CareerPilot მათთან დაკავშირებული არ არის და შენს "
            "მონაცემებს არ უგზავნის."
        ),
        "road.pick_role": "აირჩიე როლი ზემოთ და ნახავ, რა უნდა ისწავლო.",
        "road.no_cv": "ატვირთე CV ზემოთ და მოვნიშნავთ, რომელი უნარები უკვე გაქვს.",
        "road.progress": "{role}: შენს CV-ში ჩანს {have} / {total} მთავარი უნარი",
        "road.have": "უკვე გაქვს CV-ში",
        "road.next": "შემდეგ ისწავლე",
        "road.done": "შენს CV-ში ამ როლის ყველა მთავარი უნარი ჩანს. 🎉",
        # score: check names
        "check.sections": "სექციები",
        "check.contact": "კონტაქტი",
        "check.skills": "ტექნიკური უნარები",
        "check.achievements": "გაზომვადი მიღწევები",
        "check.length": "სიგრძე",
        # score: shared words
        "word.none": "არცერთი",
        "word.and": " და ",
        "why.missing": " აკლია: {missing}.",
        # sections
        "section.Experience": "გამოცდილება",
        "section.Education": "განათლება",
        "section.Skills": "უნარები",
        "section.Projects": "პროექტები",
        "sections.why": "ნაპოვნი სათაურები: {found}.",
        "sections.fix.Experience": (
            "დაამატე სათაური „გამოცდილება“. თითოეულ პოზიციაზე დაწერე თანამდებობა, კომპანია და "
            "თარიღები, შემდეგ 2-4 პუნქტი. სამსახური ჯერ არ გქონია? სტაჟირება, მოხალისეობა ან "
            "ასისტენტობაც ითვლება."
        ),
        "sections.fix.Education": "დაამატე სათაური „განათლება“: ხარისხი, უნივერსიტეტი და წლები.",
        "sections.fix.Skills": (
            "დაამატე სათაური „უნარები“ და ჩამოწერე კონკრეტული ხელსაწყოები, "
            "მაგალითად Python, SQL, Git."
        ),
        "sections.fix.Projects": (
            "დაამატე სათაური „პროექტები“ 1-3 პროექტით: რა ააწყვე, რომელი ხელსაწყოებით "
            "და GitHub-ის ბმული."
        ),
        # contact
        "contact.email": "ელფოსტა",
        "contact.phone": "ტელეფონის ნომერი",
        "contact.link": "LinkedIn-ის ან GitHub-ის ბმული",
        "contact.why": "ვიპოვეთ: {found}.",
        "contact.why_none": "საკონტაქტო ინფორმაცია ვერ ვიპოვეთ.",
        "contact.fix": "CV-ის თავში, სახელის გვერდით დაამატე: {missing}.",
        # skills
        "skills.why": "ვიცანით {count} ხელსაწყო: {skills}.",
        "skills.why_none": "კონკრეტული ხელსაწყოები ან ტექნოლოგიები ვერ ვიცანით.",
        "skills.fix_more": (
            "„უნარების“ სექციაში დაამატე კიდევ {count} კონკრეტული ხელსაწყო, რომელსაც რეალურად "
            "იყენებ, მაგალითად Python, SQL, Excel, Git ან Figma. მოერიდე ზოგად სიტყვებს, "
            "მაგალითად „კომპიუტერული უნარები“."
        ),
        "skills.fix_mention": (
            "იგივე ხელსაწყოები ახსენე გამოცდილებისა და პროექტების პუნქტებშიც, "
            "რომ მკითხველმა დაინახოს, სად გამოიყენე."
        ),
        # achievements
        "ach.why": (
            "{count} ხაზი აღწერს ქმედებას და შედეგს რიცხვით აჩვენებს. "
            "სრული ქულისთვის 5 ასეთი ხაზია საჭირო."
        ),
        "ach.fix_line": (
            "ამ ხაზს რიცხვი დაუმატე: „{line}“ (მაგალითად რამდენ ადამიანს ან მომხმარებელს "
            "მოემსახურე, რამდენი დრო დაზოგე ან რამდენი პროცენტით გააუმჯობესე)."
        ),
        "ach.fix_generic": (
            "დაწერე პუნქტები, რომლებიც ქმედებით იწყება და გაზომვადი შედეგით მთავრდება, "
            "მაგალითად „ანგარიშის მომზადების დრო 30%-ით შევამცირე“."
        ),
        # length
        "len.why": "შენს CV-ში {words} სიტყვაა. საუკეთესოა 250-800 (ერთი-ორი გვერდი).",
        "len.fix_short": (
            "დაამატე მეტი დეტალი: თითოეულ პოზიციასა და პროექტზე 2-4 პუნქტი "
            "და მოკლე შესავალი CV-ის თავში."
        ),
        "len.fix_long": (
            "შეამოკლე: ამოიღე ძველი ან შეუსაბამო სამსახურები, გრძელი აბზაცები "
            "და გამეორებული უნარები."
        ),
    },
}


def t(lang: str, key: str, **values: object) -> str:
    """Text for a key in the chosen language (English if the language is unknown)."""
    texts = TEXTS.get(lang, TEXTS["en"])
    return texts[key].format(**values)
