// AI-written technical scenarios, prepared in both languages for offline use.
const scenarios=[
  ['data_analyst','sql'],
  ['data_analyst','statistics'],
  ['data_scientist','machine learning'],
  ['data_scientist','python'],
  ['data_engineer','etl'],
  ['data_engineer','spark'],
  ['software_developer','git'],
  ['software_developer','java'],
  ['python_developer','python'],
  ['python_developer','fastapi'],
  ['backend_developer','postgresql'],
  ['backend_developer','rest api'],
  ['frontend_developer','react'],
  ['frontend_developer','css'],
  ['mobile_developer','android'],
  ['mobile_developer','flutter'],
  ['qa_engineer','playwright'],
  ['qa_engineer','selenium'],
  ['devops_engineer','kubernetes'],
  ['devops_engineer','docker'],
  ['ui_ux_designer','figma'],
  ['ui_ux_designer','css'],
  ['data','sql'],
  ['data','python'],
  ['services','redis'],
  ['services','python'],
  ['client','javascript'],
  ['client','figma'],
  ['quality','ci/cd'],
  ['quality','git'],
]
const families={
  data:['data_analyst','data_scientist','data_engineer'],
  services:['software_developer','python_developer','backend_developer'],
  client:['frontend_developer','mobile_developer','ui_ux_designer'],
  quality:['qa_engineer','devops_engineer']
}

export function scenarioIds(role,skills,count,previous=[],random=Math.random) {
  const family=Object.keys(families).find(key=>families[key].includes(role))
  if(!family) role='software_developer'
  const known=new Set(skills.map(s=>s.toLowerCase()))
  return scenarios.map(([target,skill],i)=>({
    id:'scenario'+i,target,
    priority:(known.has(skill)?3:0)+(target===role?1:0)+random()
  })).filter(({id,target})=>!previous.includes(id) && (target===role || target===(family || 'services')))
    .sort((a,b)=>b.priority-a.priority).slice(0,count).map(row=>row.id)
}

export function mixQuestions(core,personal) {
  const questions=[]
  for(const [index,q] of core.entries()) {
    questions.push(q)
    if(index<personal.length) questions.push(personal[index])
  }
  return questions
}
