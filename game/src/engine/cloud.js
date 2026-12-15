// Signed-in users: Google sign-in and saving game progress on the CareerPilot server.
// Without a server (static preview) every call fails quietly and the game stays local-only.

async function call(path,options={}) {
  const response=await fetch(path,{credentials:'same-origin',...options,
    headers:{'Content-Type':'application/json',...options.headers}})
  let body=null
  try {body=await response.json()}catch {/* not JSON */}
  if(!response.ok) {
    const error=Error((body && typeof body.detail==='string') ? body.detail : 'failed')
    error.status=response.status
    throw error
  }
  return body
}

export async function authConfig() {
  try {return (await call('/api/auth/config')).google_client_id}
  catch {return null}
}

export async function currentUser() {
  try {return await call('/api/me')}
  catch {return null}
}

export const signIn=credential=>call('/api/auth/google',{method:'POST',body:JSON.stringify({credential})})
export const signOut=()=>call('/api/auth/logout',{method:'POST'})
export const deleteAccount=()=>call('/api/account',{method:'DELETE'})
export const pull=async()=>(await call('/api/progress')).progress
export const push=progress=>call('/api/progress',{method:'PUT',body:JSON.stringify({progress})})

// Which save has more finished climbs? Used once after sign-in to pick server or browser data.
export function richer(local,remote) {
  const count=data=>(data?.history?.length??0)+Object.keys(data?.days??{}).length
  return count(remote)>count(local) ? 'remote' : 'local'
}

let gisLoading
// Google's own sign-in library and button (https://accounts.google.com/gsi/client).
export function loadGoogle() {
  if(window.google?.accounts?.id) return Promise.resolve(window.google)
  gisLoading??=new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://accounts.google.com/gsi/client'
    script.async=true
    script.onload=()=>resolve(window.google)
    script.onerror=()=>{gisLoading=null;reject(Error('gsi'))}
    document.head.append(script)
  })
  return gisLoading
}
