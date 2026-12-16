export function setup(role) {
  return {phase:'setup',role:role??'',kind:'mixed',level:'mixed',count:5,timed:false}
}

export function ready(state) {
  return state.phase==='setup' && Boolean(state.role) && ['mixed','basic','deep'].includes(state.level)
    && ['hr','tech','mixed'].includes(state.kind) && [3,5].includes(state.count) && typeof state.timed==='boolean'
}

export const answerLength=text=>Array.from(text.trim()).length
export const validAnswer=text=>answerLength(text)>=30

export const parts=['relevance','structure','evidence','depth','clarity']

export function validReport(report,qa) {
  const inRange=(n,limit)=>Number.isInteger(n) && n>=0 && n<=limit
  const text=s=>typeof s==='string'
  return inRange(report?.score,100) && parts.every(key=>inRange(report.parts?.[key],20)) &&
    text(report.summary) && Array.isArray(report.next_steps) && report.next_steps.every(text) &&
    Array.isArray(report.answers) && report.answers.length===qa.length &&
    qa.every(({id})=>report.answers.some(a=>a?.id===id && text(a.good) && text(a.improve) && text(a.better)))
}

export function timeLeft(deadline,now) {
  const seconds=Math.ceil((deadline-now)/1000)
  return seconds>0?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):''
}

export function ask(state,questions,now) {
  if(!Array.isArray(questions) || !questions.length || questions.length>state.count ||
    !questions.every(q=>['hr','tech'].includes(q?.kind) && typeof q.id==='string' && q.id &&
      typeof q.text==='string' && q.text.trim() && typeof q.tip==='string') ||
    new Set(questions.map(q=>q.id)).size!==questions.length) throw Error('failed')
  return {...state,phase:'asking',requestedCount:state.count,count:questions.length,questions,qa:[],draft:'',deadline:now+120000}
}

export function restart(state) {
  const {role,roleLabel,kind,level,timed,local,questions,requestedCount}=state
  return {...setup(role),roleLabel,kind,level,timed,local,questions,count:requestedCount}
}

export function submit(state,skip,now) {
  if(state.phase!=='asking' || (!skip && !validAnswer(state.draft))) return state
  const {id,text}=state.questions[state.qa.length]
  const qa=[...state.qa,{id,question:text,answer:skip?'':state.draft.trim()}]
  const done=qa.length===state.count
  // Every question skipped: there is nothing to review, so do not spend an AI call.
  const phase=!done?'asking':qa.some(pair=>pair.answer)?'waiting':'empty'
  return {...state,qa,draft:'',deadline:now+120000,phase}
}
