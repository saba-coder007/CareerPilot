import {cfg,t,button,el,link,icon,meters} from './elements.js'
import {progress} from '../engine/progress.js'
import {summary} from '../engine/expedition.js'
import {dayKey} from '../engine/daily.js'
import {scoreMountains} from './scene.js'
import {reviewCV,roleList,jobSearches,roadmap} from '../engine/api.js'

// The uploaded CV drives every page: the AI review, the roles, the job links and the roadmap.
// ctx.review lives only in memory. A refresh or "Delete my data" forgets it.

export const lang=()=>document.documentElement.lang==='ka'?'ka':'en'

// External links come only from our own server lists, and only https is allowed.
export function outLink(url,cls,...items) {
  const a=el('a',cls,...items)
  a.href=String(url).startsWith('https://')?url:'#'
  a.target='_blank'
  a.rel='noopener noreferrer'
  return a
}

export function gauge(score) {
  const meter=el('strong','gauge',el('span','',String(score??'–'),el('small','','/100')))
  meter.style.setProperty('--remaining',(score??0)*3.6+'deg')
  meter.dataset.score=String(score??0)
  return meter
}

// ---------- motion: new results arrive with a short animation, once ----------

const shown=new WeakSet()
export const calm=()=>document.documentElement.classList.contains('reduce') ||
  matchMedia('(prefers-reduced-motion: reduce)').matches

/* Animate `node` only the first time this result object is shown, not on every redraw. */
export function arrive(key,node) {
  if(!key || typeof key!=='object' || shown.has(key)) return node
  shown.add(key)
  if(calm()) return node
  node.classList.add('arrive')
  ;[...node.children].forEach((child,i)=>child.style.setProperty('--n',String(i)))
  for(const meter of node.querySelectorAll('.gauge[data-score]')) countUp(meter,Number(meter.dataset.score))
  return node
}

function countUp(meter,score) {
  const number=meter.querySelector('span')?.firstChild
  if(!number) return
  const start=performance.now(),length=1100
  const step=now=>{
    const p=Math.min(1,(now-start)/length),eased=1-(1-p)**3,value=Math.round(score*eased)
    number.textContent=String(value)
    meter.style.setProperty('--remaining',value*3.6+'deg')
    if(p<1 && meter.isConnected) requestAnimationFrame(step)
  }
  number.textContent='0'
  meter.style.setProperty('--remaining','0deg')
  requestAnimationFrame(step)
}

/* While the AI reads the CV: a calm placeholder of the review with short CV tips. */
export function thinkingPanel(ctx,{parts=RUBRIC,title='aiThinking',hint='aiThinkingHint',tips=['tip1','tip2','tip3','tip4','tip5']}={}) {
  const bars=el('ul','plain-list rubric-list')
  for(const part of parts) bars.append(el('li','',el('span','',t('rubric_'+part)),el('div','road-bar skel')))
  let n=Math.floor(Math.random()*tips.length)
  const tip=el('p','tip',t(tips[n]))
  const out=el('section','panel ai-review ai-thinking',
    el('div','row',el('div','skel skel-ring'),el('div','',el('h2','',t(title)),el('p','muted',t(hint)))),
    bars,tip)
  out.setAttribute('aria-busy','true')
  const timer=setInterval(()=>{
    if(!ctx.busy || !out.isConnected) return clearInterval(timer)
    n=(n+1)%tips.length
    tip.textContent=t(tips[n])
  },5000)
  return out
}

// Show the server's own reason (no key, limit used up, Gemini busy...) so it can be fixed.
export function problem(error) {
  if(error.message==='offline') return t('aiOffline')
  const unreadable=/^unreadable_pages:(ocr|noocr):([\d,]+)$/.exec(error.message??'')
  if(unreadable) return t(unreadable[1]==='ocr'?'unreadableOcr':'unreadableNoOcr',{pages:unreadable[2].replaceAll(',',', ')})
  if(error.message && error.message!=='failed') return error.message
  return error.status===503 ? t('reviewUnavailable') : t('aiFailed')
}

function chosenRole(ctx) {
  return ctx.role ?? ctx.review?.roles[0]?.key ?? null
}

function suggestedKeys(ctx) {
  return ctx.review ? ctx.review.roles.map(r=>r.key) : []
}

// ---------- CV ----------

function scoreCard(ctx) {
  const review=ctx.review
  const panel=el('section','panel cv-summary',el('h2','',icon('cv'),t('cvTitle')))
  if(!review) {
    panel.append(el('p','',t('cvStart')),link('cv','primary',t('cvUpload'),icon('arrow')))
    return panel
  }
  panel.append(el('div','row',gauge(review.score),el('div','',el('small','tag',t('aiReview')),el('p','',review.summary))),
    link('cv','light',t('viewReport'),icon('arrow')))
  return panel
}

function reviewPanel(ctx) {
  if(ctx.busy) return thinkingPanel(ctx)
  const review=ctx.review
  const out=el('section','panel ai-review')
  out.setAttribute('aria-live','polite')
  if(!review) {
    out.append(el('h2','',t('checks')),el('p','',t('emptyCV')))
    return out
  }
  out.append(el('div','row',gauge(review.score),el('div','',el('h2','',t('cvTitle')),el('p','',review.summary))))
  if(review.rubric) out.append(rubricList(review.rubric))
  if(review.redacted) out.append(el('small','muted',t('redacted',{n:review.redacted})))
  if(review.lang!==lang()) out.append(el('p','note',t('otherLang')))
  if(review.ocr_pages?.length) out.append(el('p','note',t('ocrPages',{pages:review.ocr_pages.join(', ')})))
  const strengths=el('ul','plain-list')
  for(const s of review.strengths) strengths.append(el('li','',s))
  if(!review.strengths.length) strengths.append(el('li','',t('nothing')))
  out.append(el('h3','',icon('tick'),t('strengths')),strengths)
  const fixes=el('ol','fix-list')
  for(const f of review.fixes) fixes.append(el('li','',el('strong','',f.problem),el('p','',f.suggestion)))
  if(!review.fixes.length) fixes.append(el('li','',t('nothing')))
  out.append(el('h3','',icon('flag'),t('fixes')),fixes)
  return arrive(review,out)
}

const RUBRIC=['structure','impact','skills','clarity','readiness']

// The score is the sum of five parts (0-20 each), so the user sees where points were lost.
export function rubricList(rubric,parts=RUBRIC) {
  const list=el('ul','plain-list rubric-list')
  for(const part of parts) {
    const value=Number(rubric[part] ?? 0)
    const bar=el('div','road-bar',el('span'))
    bar.firstChild.style.setProperty('--done',String(value/20))
    bar.firstChild.style.setProperty('--i',String(parts.indexOf(part)))
    list.append(el('li','',el('div','row between',el('span','',t('rubric_'+part)),el('b','',value+'/20')),bar))
  }
  return list
}

// Redraw the page but stay where the user is, instead of jumping to the top.
export function redraw(ctx) {
  const y=window.scrollY
  ctx.draw()
  window.scrollTo(0,y)
}

// The upload box: used on the CV page and in Skill Insights. After a review the page redraws.
export function uploadPanel(ctx) {
  const input=el('input')
  input.type='file'
  input.accept='.pdf,.docx'
  input.className='sr'
  input.id='cv-file'
  const name=el('span','file-name',ctx.cvFile?.name ?? t('dropHint'))
  const drop=el('label','drop-zone',icon('cv'),name,input)
  drop.htmlFor=input.id
  const status=el('p','cv-status')
  status.setAttribute('role','status')
  const analyze=button(t('cvOpen'),run,'primary')
  analyze.disabled=!ctx.cvFile
  const choose=file=>{
    if(!file) return
    ctx.cvFile=file
    ctx.interview=null
    name.textContent=file.name
    analyze.disabled=false
    status.textContent=''
  }
  input.onchange=()=>choose(input.files[0])
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
  drop.ondragleave=()=>drop.classList.remove('over')
  drop.ondrop=e=>{
    e.preventDefault()
    drop.classList.remove('over')
    choose(e.dataTransfer.files[0])
  }
  async function run() {
    if(!ctx.cvFile || ctx.busy) return
    ctx.busy=true
    analyze.disabled=true
    status.className='cv-status'
    ctx.busySince=Date.now()
    waiting(ctx,status)
    document.querySelector('.ai-review')?.replaceWith(thinkingPanel(ctx))
    const box=entry
    try {
      const review=await reviewCV(ctx.cvFile,lang())
      ctx.review={...review,lang:lang()}
      ctx.role=null
      ctx.changeCV=false
      ctx.busy=false
      if(ctx.current(box)) redraw(ctx)
    }catch(error) {
      status.className='cv-status warning'
      status.textContent=problem(error)
    }finally {
      ctx.busy=false
      analyze.disabled=!ctx.cvFile
      document.querySelector('.ai-thinking')?.replaceWith(reviewPanel(ctx))
    }
  }
  if(ctx.busy) waiting(ctx,status)
  const again=ctx.review && ctx.review.lang!==lang() && ctx.cvFile ?
    button(t('reanalyze'),run,'link') : null
  const entry=el('section','panel cv-upload',el('h2','',t('yourCV')),el('p','',t('uploadHint')),drop,
    el('small','privacy-note',t('cvPrivacy')),el('div','row wrap',analyze,again),status)
  return entry
}

export function cvPage(ctx) {
  const head=[el('h1','',t('cv')),el('p','subtitle',t('cvIntro'))]
  if(ctx.review && ctx.cvFile && !ctx.changeCV) {
    // After the review the big upload box is not needed: a small file bar keeps the review in view.
    return el('div','reading wide',...head,fileBar(ctx),
      el('div','report-grid',reviewPanel(ctx),jobsPanel(ctx)))
  }
  const left=el('div','stack',uploadPanel(ctx))
  if(ctx.review) left.append(jobsPanel(ctx))
  return el('div','reading wide',...head,el('div','report-grid',left,reviewPanel(ctx)))
}

function fileBar(ctx) {
  return el('section','panel file-bar',icon('cv'),el('strong','file-name',ctx.cvFile.name),
    button(t('changeFile'),()=>{
      ctx.changeCV=true
      redraw(ctx)
    },'light'))
}

// ---------- jobs and roadmap ----------

function needCV(text) {
  return el('div','need-cv',el('p','',t(text)),link('cv','primary',t('cvUpload'),icon('arrow')))
}

async function fillJobs(ctx,box,role,compact) {
  try {
    const data=await jobSearches(role,lang())
    if(!ctx.current(box)) return
    const links=el('div',compact?'job-links compact':'job-links')
    for(const search of data.searches) for(const link of search.links) {
      links.append(outLink(link.url,'light job-link',el('strong','',link.site),el('span','job-query',search.query),icon('arrow')))
    }
    box.replaceChildren(links)
  }catch(error) {
    if(ctx.current(box)) box.replaceChildren(el('p','warning',problem(error)))
  }
}

export async function fillRoadmap(ctx,box,role) {
  try {
    const [plan,roles]=await Promise.all([roadmap(role,ctx.review?.skills??[]),roleList(lang())])
    if(!ctx.current(box)) return
    const label=roles.find(r=>r.key===role)?.label ?? role
    const bar=el('div','road-bar',el('span',''))
    bar.firstChild.style.setProperty('--done',plan.total?plan.have.length/plan.total:0)
    const parts=[el('p','',t('roadProgress',{role:label,have:plan.have.length,total:plan.total})),bar]
    if(plan.have.length) parts.push(el('p','',el('strong','',t('roadHave')+': '),plan.have.map(s=>s.name).join(', ')))
    if(plan.to_learn.length) {
      const list=el('ol','learn-list')
      for(const step of plan.to_learn) list.append(el('li','',el('strong','',step.name),' · ',outLink(step.url,'learn-link',step.title)))
      parts.push(el('h3','',icon('book'),t('roadNext')),list)
    } else parts.push(el('p','note',t('roadDone')))
    box.replaceChildren(...parts)
  }catch(error) {
    if(ctx.current(box)) box.replaceChildren(el('p','warning',problem(error)))
  }
}

// Job search links on the CV page, for the role picked from the CV.
function jobsPanel(ctx) {
  const panel=el('section','panel jobs',el('h2','',icon('jobs'),t('jobsForCV')))
  const role=chosenRole(ctx)
  const links=el('div','job-box',el('p','muted',t('loading')))
  const select=el('select')
  select.setAttribute('aria-label',t('role'))
  const suggested=suggestedKeys(ctx)
  roleList(lang()).then(roles=>{
    if(!ctx.current(select)) return
    const ordered=[...roles.filter(r=>suggested.includes(r.key)),...roles.filter(r=>!suggested.includes(r.key))]
    for(const r of ordered) select.add(new Option(suggested.includes(r.key)?t('fits',{label:r.label}):r.label,r.key))
    select.value=role
  }).catch(()=>{})
  select.onchange=()=>{
    ctx.role=select.value
    redraw(ctx)
  }
  panel.append(el('label','field',t('role'),select),links,el('small','muted',t('notAffiliated')))
  if(role) fillJobs(ctx,links,role,true)
  return panel
}

// The small job card on the dashboard.
function jobsCard(ctx) {
  const panel=el('section','panel jobs',el('div','row between wrap',el('h2','',icon('jobs'),t('roles')),
    link('cv','link',t('viewAll'),icon('arrow'))))
  if(!ctx.review) {
    // Only one "Upload my CV" button on the dashboard: it is in the CV score card.
    panel.append(el('p','',t('jobsNeedCV')),link('cv','link',t('cv'),icon('arrow')))
    return panel
  }
  const role=chosenRole(ctx)
  const links=el('div','job-box',el('p','muted',t('loading')))
  const names=el('div','row wrap role-chips')
  for(const r of ctx.review.roles) names.append(link('cv','tag',r.label))
  panel.append(names,links)
  if(role) fillJobs(ctx,links,role,true)
  return panel
}

// ---------- dashboard ----------

export function dashboard(ctx) {
  const now=Date.now(),state=ctx.data
  const info=progress({...state,history:[]},now)
  const best=Math.max(0,...Object.values(state.days).map(d=>d.best??0))
  const date=new Date(now).toLocaleDateString(document.documentElement.lang,{weekday:'short',month:'long',day:'numeric',timeZone:cfg.timezone})
  const hero=el('section','feature',ctx.land('banner').canvas,el('div','banner-text',
    el('span','kicker',icon('zap'),t('challenge')),el('h1','',t('climb')),el('p','',t('topicIntro')),
    el('div','row wrap',link('climb','primary',t(info.active?'resume':'start'),icon('arrow')),
      el('small','',t('remaining',{n:info.remaining,max:cfg.tries})))))
  const days=n=>n===1?t('day'):t('days',{n})
  const week=el('div','week')
  const today=new Date(dayKey(now)).getUTCDay()
  info.week.forEach(({done},i)=>{
    week.append(el('div',done?'done':i===6?'current':'',t('week').split(',')[(today+i)%7],el('span','',done?icon('tick'):'')))
  })
  const streak=el('section','panel streak',el('h2','',icon('flame'),t('streak')),
    el('strong','big',days(info.streak)),el('p','',t(info.week.at(-1).done?'doneToday':'streakTip')),week,
    el('div','row best',icon('trophy'),t('best'),el('b','',days(info.best))))
  const recent=el('section','panel recent mountain-card',scoreMountains(),el('div','row between wrap',el('h2','',icon('flag'),t('bestScore')),link('leaderboard','link',icon('trophy'),t('leaderboard'))),
    el('strong','big',best+' / '+summary({results:[]}).max),el('small','',t('daily')+' · '+meters(best*cfg.meters)))
  const last=state.history.at(0)
  if(last) recent.append(button(last.day+' · '+t(last.mode)+' · '+summary(last).score+'/'+summary(last).max,()=>ctx.report(last),'link'))
  return el('div','dashboard',el('div','row between greeting',el('div','',el('h1','',ctx.user?t('hello',{name:ctx.user.name}):t('guestHello')),
    el('p','',t(ctx.review?'subtitleCV':'subtitle'))),
    el('time','row',icon('calendar'),date)),
    el('div','grid dash-grid',hero,streak,scoreCard(ctx),jobsCard(ctx),recent,interviewCard(ctx,now)))
}

function interviewCard(ctx,now) {
  const last=ctx.sampleInterview || ctx.settings.lastInterview
  if(!last || !Number.isInteger(last.score) || !Number.isFinite(last.date)) return null
  const days=(Date.parse(dayKey(last.date))-Date.parse(dayKey(now)))/86400000
  const date=new Intl.RelativeTimeFormat(lang(),{numeric:'auto'}).format(days,'day')
  return el('section','panel need-cv',el('h2','',icon('interview'),t('interview')),
    el('p','',t(ctx.sampleInterview?'miLastDemo':'miLast',{score:last.score,date})),
    link('interview','light',t('miOpen'),icon('arrow')))
}

/* While the AI works, count the seconds so the wait feels alive. */
export function waiting(ctx,status,message='aiWorking') {
  const show=()=>{
    const sec=Math.round((Date.now()-(ctx.busySince??Date.now()))/1000)
    status.textContent=`${t(message)} ${t('aiSeconds',{sec})}`
  }
  show()
  const timer=setInterval(()=>{
    if(!ctx.busy || !status.isConnected) return clearInterval(timer)
    show()
  },1000)
}
