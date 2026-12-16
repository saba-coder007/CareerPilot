import cfg from '../config/theme.json' with {type:'json'}
import { dayKey, questionWindow, remaining } from './daily.js'
import {dailyRoute} from './challenge.js'
import { resolveAnswer, misconception } from './match.js'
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

export { resolveAnswer }

// A topic question has one correct answer. Every topic mix can reach the summit.
export function answersFor(q,mode) {
  return q.drill && mode!=='drill'
    ? q.answers.map(a=>({...a,tier:'peak'}))
    : q.answers
}

function shuffle(ids,seed) {
  let n=2166136261
  for(const c of String(seed)) n=Math.imul(n^c.charCodeAt(0),16777619)
  for(let i=ids.length-1;i>0;i--) {
    n=(Math.imul(n,1664525)+1013904223)>>>0
    const j=Math.floor(n/4294967296*(i+1))
    ;[ids[i],ids[j]]=[ids[j],ids[i]]
  }
  return ids
}
export function route(bank,seed,seen={}) {
  const ids=shuffle(bank.map(q=>q.id),seed)
  return ids.sort((a,b)=>(seen[a]??0)-(seen[b]??0)).slice(0,cfg.rounds)
}
export const isChallenge=run=>/^cs-(?:drill-|basics-|systems-|theory-|ai-)/.test(run.ids?.[0])
export const isQuiz=run=>isChallenge(run) || /^lang-/.test(run.ids[0])
export const reachedSummit=run=>isChallenge(run) && run.results.length===cfg.dailyRounds &&
  run.results.every(row=>row.status==='hit')
export const choiceOrder=(q,run)=>shuffle([...q.choices],q.id+'/'+run.start)
export const quizMoveMs=900
const quizAnswer=(mode,now)=>({phase:'answer',until:mode==='practice'?Number.MAX_SAFE_INTEGER:now+cfg.answer})
// Interleave the chosen topics. Each half-day takes the next seven cards
// from a stable deck, so reloading can't reroll the daily questions.
function topicRoute(bank,mode,now,seen) {
  const daily=mode==='daily'
  const topics=[...new Set(bank.map(q=>q.topic))].sort()
  if(!daily) shuffle(topics,now)
  const decks=topics.map(topic=>{
    const cards=bank.filter(q=>q.topic===topic)
    return daily?shuffle(cards.map(q=>q.id),topic):route(cards,now+topic,seen)
  })
  const offset=daily?questionWindow(now)*cfg.rounds:0
  const ids=Array.from({length:cfg.rounds},(_,i)=>{
    const index=offset+i
    const deck=decks[index%decks.length]
    return deck[Math.floor(index/decks.length)%deck.length]
  })
  return shuffle(ids,daily?questionWindow(now):now)
}
export function startRun(bank,mode,now,seen={}) {
  const day=dayKey(now)
  const quiz=Boolean(bank[0]?.choices)
  const ids=bank[0]?.level?dailyRoute(bank,now):(quiz || bank[0]?.drill) && mode!=='drill'
    ?topicRoute(bank,mode,now,seen)
    :route(bank,mode==='daily'?questionWindow(now):now,seen)
  const opening=quiz?quizAnswer(mode,now):phase('preview',now)
  return {day,mode,start:now,ids,results:[],misses:0,...opening}
}
export function launch(state,bank,mode,now) {
  if (state.run || mode==='daily' && !remaining(state,now)) return state
  const run=startRun(bank,mode,now,state.seen)
  if(!isChallenge(run) && (bank[0]?.drill || bank[0]?.choices)) {
    const seen={...state.seen}
    for(const id of run.ids) seen[id]=now
    state={...state,seen}
  }
  if (mode!=='daily') return {...state,run}
  const d=state.days[run.day]??{used:0}
  return {...state,run,days:{...state.days,[run.day]:{...d,used:d.used+1}}}
}
export const summary=run=>{
  if(!isChallenge(run)) return totals(run.results.map(r=>r.tier))
  const score=run.results.filter(row=>row.status==='hit').length*cfg.dailyTier.points
  return {score,altitude:score*cfg.meters,max:cfg.dailyRounds*cfg.dailyTier.points}
}
function record(run,now,answer,status,wrong='') {
  const tier=answer?.tier??null
  const row={tier,text:answer?.text??wrong,status,misses:run.misses}
  const motion=isQuiz(run)?{phase:'climb',until:now+quizMoveMs}:phase('climb',now,tier)
  return {...run,misses:0,results:[...run.results,row],...motion}
}
export function nextQuestion(run,now) {
  if(!isQuiz(run) || run.phase!=='badge') return run
  return run.results.length===run.ids.length?{...run,phase:'done',until:now}:{...run,...quizAnswer(run.mode,now)}
}
export function tick(run,now) {
  let r=run
  while (r.phase!=='done' && now>=r.until) {
    if(r.phase==='answer') r=record(r,r.until,null,'timeout')
    else if(isQuiz(r) && r.phase==='climb') {
      const delay=isChallenge(r) && !r.results.at(-1).tier?8500:4000
      r={...r,phase:'badge',until:r.mode==='practice'?Number.MAX_SAFE_INTEGER:r.until+delay}
    }
    else if(isQuiz(r) && r.phase==='badge') r=nextQuestion(r,r.until)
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
  if(q.choices) {
    if(!q.choices.includes(input)) return {run:r,kind:'miss'}
    if(input!==q.answers[0].text) return {run:record(r,now,null,'wrong',input),kind:'wrong'}
    return {run:record(r,now,q.answers[0],'hit'),kind:'hit'}
  }
  const {kind,answer,spelling}=resolveAnswer(input,answersFor(q,r.mode))
  if(kind==='miss' || (kind==='suggest' && misconception(input,q)!==null)) {
    return {run:{...r,misses:r.misses+1},kind:'miss'}
  }
  if(kind==='suggest' && spelling!==confirmation) return {run:r,kind,answer,spelling}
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
// Older quizzes could save the final button click just before writing the report.
export function restoreSave(state,bank) {
  if(goodSave(state,bank)) return state
  const run=state?.run
  if(run?.phase==='done' &&
     goodSave({...state,run:null},bank) && goodSave({...state,run:null,history:[run]},bank)) {
    return finish(state,run)
  }
  throw new SyntaxError('damaged')
}
export function goodSave(state,bank) {
  const ids=new Set(bank.filter(q=>q.drill || q.choices).map(q=>q.id))
  const date=s=>typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s))
  const validRun=(r,ended)=>{
    const count=r && isChallenge(r)?cfg.dailyRounds:cfg.rounds
    if(!only(r,['day','mode','start','ids','results','misses','phase','until']) ||
       !date(r.day) || !['daily','practice','drill'].includes(r.mode) ||
       !Number.isSafeInteger(r.start) || !Number.isSafeInteger(r.until) || r.until<r.start ||
       !Number.isInteger(r.misses) || r.misses<0 || !Array.isArray(r.ids) ||
       r.ids.length!==count || new Set(r.ids).size!==count ||
       !Array.isArray(r.results) || r.results.length>count) return false
    const n=r.results.length
    if(ended ? r.phase!=='done'||n!==count :
      !(['preview','answer'].includes(r.phase) && n<count || ['climb','badge'].includes(r.phase) && n>0)) return false
    return r.ids.every((id,i)=>{
      const q=bank.find(x=>x.id===id)
      if(isChallenge(r) ? r.mode!=='daily' || q?.level!==i+1 : q?.level) return false
      if(!q || (r.mode==='drill' && !q.drill) || Boolean(q.choices)!==isQuiz(r) ||
        Boolean(q.drill || q.choices)!==ids.has(r.ids[0])) return false
      if(i>=n) return true
      const a=r.results[i]
      return only(a,['text','tier','status','misses']) && Number.isInteger(a.misses) && a.misses>=0 &&
        (a.status==='hit'?answersFor(q,r.mode).some(b=>b.text===a.text && b.tier===a.tier):
        a.status==='wrong'?q.choices?.includes(a.text) && a.text!==q.answers[0].text && a.tier===null:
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
