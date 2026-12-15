import cfg from '../config/theme.json' with {type:'json'}
import { dayKey, remaining } from './daily.js'
import { match } from './match.js'
import { normalize } from './normalize.js'
import { totals } from './scoring.js'
import { phase } from './timer.js'

const idPattern = /^[a-z0-9-]{1,64}$/
const person = s=>typeof s==='string' && /^[a-z0-9-]{1,40}$/.test(s)
const text = (s,max=80)=>typeof s==='string' && s.trim().length && [...s].length<=max
const only = (obj,keys)=>obj && typeof obj==='object' && !Array.isArray(obj) && Object.keys(obj).every(k=>keys.includes(k))
function requireValid(condition) {
  if (!condition) throw new Error('badBank')
}
export function packId(input) {
  const id = input ?? cfg.pack
  requireValid(typeof id==='string' && idPattern.test(id))
  return id
}

export function loadPack(pack,id) {
  requireValid(only(pack,['schemaVersion','id','title','track','language','author','reviewer','reviewed','rounds']) &&
    pack.schemaVersion===1 && pack.id===packId(id) && text(pack.title) && person(pack.track) &&
    ['en','ka'].includes(pack.language) && person(pack.author) && typeof pack.reviewed==='boolean' &&
    (!pack.reviewed && !('reviewer' in pack) || person(pack.reviewer)) &&
    Array.isArray(pack.rounds) && pack.rounds.length>=cfg.rounds && pack.rounds.length<=50)
  return pack.rounds.map((round,i)=>{
    requireValid(only(round,['prompt','answers']) && text(round.prompt,200) &&
      Array.isArray(round.answers) && round.answers.length>=8 && round.answers.length<=200)
    const used = new Set(), tiers = new Set()
    for(const a of round.answers) {
      requireValid(only(a,['text','aliases','tier','note']) && text(a.text) && text(a.note,200) &&
        cfg.tiers.some(t=>t.id===a.tier) && Array.isArray(a.aliases) && a.aliases.length<=10)
      tiers.add(a.tier)
      for (const word of [a.text,...a.aliases]) {
        requireValid(text(word))
        const key=normalize(word)
        requireValid(key && !used.has(key))
        used.add(key)
      }
    }
    requireValid(tiers.size===cfg.tiers.length)
    const topic = /Python/i.test(round.prompt)?'python':/SQL/i.test(round.prompt)?'sql':
      /Git\b/i.test(round.prompt)?'git':/HTTP/i.test(round.prompt)?'http':id===cfg.pack?'analysis':'general'
    return {...round,id:id+'-'+i,topic}
  })
}

export function resolveAnswer(input,answers) {
  const close = []
  for (const answer of answers) {
    const kind=match(input,{answer:answer.text,aliases:answer.aliases})
    if (kind==='exact') return {kind,answer}
    if (kind==='suggest') close.push(answer)
  }
  return close.length===1 ? {kind:'suggest',answer:close[0]} : {kind:'miss'}
}

// A stable shuffle makes the day's route identical after a reload.
export function route(bank,seed,seen={}) {
  let n=2166136261
  for(const c of String(seed)) n=Math.imul(n^c.charCodeAt(0),16777619)
  const ids=bank.map(q=>q.id)
  for(let i=ids.length-1;i>0;i--) {
    n=(Math.imul(n,1664525)+1013904223)>>>0
    const j=Math.floor(n/4294967296*(i+1))
    ;[ids[i],ids[j]]=[ids[j],ids[i]]
  }
  // Preserve the shuffled order among questions of equal age.
  return ids.sort((a,b)=>(seen[a]??0)-(seen[b]??0)).slice(0,cfg.rounds)
}
export function startRun(bank,mode,now) {
  const day=dayKey(now)
  return {day,mode,start:now,ids:route(bank,mode==='daily'?day:now),results:[],misses:0,...phase('preview',now)}
}
export function launch(state,bank,mode,now) {
  if (state.run || mode==='daily' && !remaining(state,now)) return state
  const run=startRun(bank,mode,now)
  if(mode==='drill') {
    run.ids=route(bank,now,state.seen)
    const seen={...state.seen}
    for(const id of run.ids) seen[id]=now
    return {...state,run,seen}
  }
  if (mode!=='daily') return {...state,run}
  const d=state.days[run.day]??{used:0}
  return {...state,run,days:{...state.days,[run.day]:{...d,used:d.used+1}}}
}
export const summary=run=>totals(run.results.map(r=>r.tier))
function record(run,now,answer,status) {
  const tier=answer?.tier??null
  const row={tier,text:answer?.text??'',status,misses:run.misses}
  return {...run,misses:0,results:[...run.results,row],...phase('climb',now,tier)}
}
export function tick(run,now) {
  let r=run
  while (r.phase!=='done' && now>=r.until) {
    if(r.phase==='answer') r=record(r,r.until,null,'timeout')
    else if(r.phase==='badge' && r.results.length===cfg.rounds) r={...r,phase:'done'}
    else {
      const next={preview:'answer',climb:'badge',badge:'preview'}[r.phase]
      r={...r,...phase(next,r.until)}
    }
  }
  return r
}
export function submit(run,bank,input,now,confirmation) {
  const r=tick(run,now)
  if (r.phase!=='answer' || run.results.length!==r.results.length) return {run:r,kind:'late'}
  if (input===null) return {run:record(r,now,null,'skip'),kind:'skip'}
  const q=bank.find(item=>item.id===r.ids[r.results.length])
  const {kind,answer}=resolveAnswer(input,q.answers)
  if(kind==='miss') return {run:{...r,misses:r.misses+1},kind}
  if(kind==='suggest' && answer.text!==confirmation) return {run:r,kind,answer}
  return {run:record(r,now,answer,'hit'),kind:'hit'}
}
export function finish(state,run) {
  const days={...state.days}
  if(run.mode==='daily') {
    const d=days[run.day]??{used:1}
    days[run.day]={...d,completed:true,best:Math.max(d.best??0,summary(run).score)}
  }
  return {...state,days,run:null,history:[run,...state.history].slice(0,cfg.history)}
}
export function goodSave(state,bank) {
  const ids=new Set(bank.filter(q=>q.drill).map(q=>q.id))
  const date=s=>typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s))
  const validRun=(r,ended)=>{
    if(!only(r,['day','mode','start','ids','results','misses','phase','until']) ||
       !date(r.day) || !['daily','practice','drill'].includes(r.mode) ||
       !Number.isSafeInteger(r.start) || !Number.isSafeInteger(r.until) || r.until<r.start ||
       !Number.isInteger(r.misses) || r.misses<0 || !Array.isArray(r.ids) ||
       r.ids.length!==cfg.rounds || new Set(r.ids).size!==cfg.rounds ||
       !Array.isArray(r.results) || r.results.length>cfg.rounds) return false
    const n=r.results.length
    if(ended ? r.phase!=='done'||n!==cfg.rounds :
      !(['preview','answer'].includes(r.phase) && n<cfg.rounds || ['climb','badge'].includes(r.phase) && n>0)) return false
    return r.ids.every((id,i)=>{
      const q=bank.find(x=>x.id===id)
      if(!q || Boolean(q.drill)!==(r.mode==='drill')) return false
      if(i>=n) return true
      const a=r.results[i]
      return only(a,['text','tier','status','misses']) && Number.isInteger(a.misses) && a.misses>=0 &&
        (a.status==='hit'?q.answers.some(b=>b.text===a.text && b.tier===a.tier):
        ['skip','timeout'].includes(a.status) && a.tier===null && a.text==='')
    })
  }
  return Boolean(only(state,['days','seen','prefs','history','run']) && state.days && typeof state.days==='object' &&
    only(state.prefs,[]) && state.seen && typeof state.seen==='object' && !Array.isArray(state.seen) &&
    Object.entries(state.seen).every(([id,stamp])=>ids.has(id) && Number.isSafeInteger(stamp) && stamp>0) &&
    !Array.isArray(state.days) && Object.entries(state.days).every(([k,v])=>date(k) &&
      only(v,['used','best','completed']) && Number.isInteger(v.used) && v.used>=0 && v.used<=cfg.tries &&
      (v.completed===undefined || typeof v.completed==='boolean') &&
      (v.best===undefined || Number.isInteger(v.best) && v.best>=0 && v.best<=totals([]).max)) &&
    (state.run===null || validRun(state.run,false)) && Array.isArray(state.history) &&
    state.history.length<=cfg.history && state.history.every(r=>validRun(r,true)))
}
