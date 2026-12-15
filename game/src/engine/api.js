// Calls to the CareerPilot backend (app/api/server.py) on the same address.
// The CV file goes only to /api/cv/review. Nothing here is saved in localStorage.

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
