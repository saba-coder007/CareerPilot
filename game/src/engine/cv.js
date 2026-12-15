export function cvChecks(text) {
  const headings=[/experience|გამოცდილება/i,/education|განათლება/i,/project|პროექტ/i,/skills|უნარები/i]
  const hits=headings.filter(re=>text.split('\n').some(line=>line.length<50 && re.test(line))).length
  const tools=new Set(text.toLowerCase().match(/\b(python|git|sql|java|pandas|react|excel|javascript|typescript|docker|aws|html|css|node|linux|figma|django|go|rust|c\+\+)(?!\w)/g))
  return [['sections',hits*6,24],['contact',(/\S+@\S+\.\S+/.test(text)?8:0)+(/https?:|linkedin|github/i.test(text)?8:0),16],
    ['skills',Math.min(5,tools.size)*6,30],['impact',text.split('\n').filter(line=>/built|improved|created|saved|cut|reduced|developed|შევქმენი|გავზარდე|შევამცირე/i.test(line) && /\d/.test(line)).length?30:0,30]]
}
