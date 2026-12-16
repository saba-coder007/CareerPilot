// Calls to the CareerPilot backend (app/api/server.py) on the same address.
// Each request uses the current file in memory. Nothing here is saved in localStorage.

async function call(path,options) {
  let response
  try {
    response=await fetch(path,options)
  }catch {
    throw Error('offline')
  }
  let body=null
  try {body=await response.json()}catch {/* not JSON */}
  if(!response.ok) {
    const error=Error((body && typeof body.detail==='string') ? body.detail : 'failed')
    error.status=response.status
    throw error
  }
  return body
}

export function reviewCV(file,lang) {
  const form=new FormData()
  form.append('file',file)
  form.append('lang',lang)
  return call('/api/cv/review',{method:'POST',body:form})
}

// Skill coach: the CV file is sent again with each call, so the server never has to keep it.
export function skillPlan(file,role,lang) {
  const form=new FormData()
  form.append('file',file)
  form.append('role',role)
  form.append('lang',lang)
  return call('/api/skills/plan',{method:'POST',body:form})
}

export function askCoach(file,role,lang,question,history) {
  const form=new FormData()
  form.append('file',file)
  form.append('role',role)
  form.append('lang',lang)
  form.append('question',question)
  form.append('history',JSON.stringify(history))
  return call('/api/skills/ask',{method:'POST',body:form})
}

const rolesByLang=new Map()
export async function roleList(lang) {
  if(!rolesByLang.has(lang)) rolesByLang.set(lang,call('/api/roles?lang='+encodeURIComponent(lang)))
  try {return await rolesByLang.get(lang)}
  catch(error) {rolesByLang.delete(lang);throw error}
}

export function jobSearches(role,lang) {
  return call('/api/jobs?'+new URLSearchParams({role,lang}))
}

export function roadmap(role,skills) {
  const query=new URLSearchParams({role})
  for(const skill of skills) query.append('skills',skill)
  return call('/api/roadmap?'+query)
}

export function health() {
  return call('/api/health')
}

function interviewCall(path,file,role,lang,fields) {
  const form=new FormData()
  for(const [key,value] of Object.entries({file,role,lang,...fields})) form.append(key,value)
  return call('/api/interview/'+path,{method:'POST',body:form})
}

export function startInterview(file,role,lang,kind,count) {
  return interviewCall('start',file,role,lang,{kind,count})
}

export function interviewFeedback(file,role,lang,qa) {
  return interviewCall('feedback',file,role,lang,{qa:JSON.stringify(qa)})
}
