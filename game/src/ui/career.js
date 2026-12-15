import {cvChecks as checks} from '../engine/cv.js'
import {cfg,t,button,el,link,icon,tool,choose,meters} from './elements.js'
import {progress} from '../engine/progress.js'
import {summary} from '../engine/expedition.js'
import {dayKey} from '../engine/daily.js'

const roles=[
  ['Orbit Labs','frontend','tbilisi','hybrid','full','React, TypeScript, CSS'],
  ['Layer','machine','georgia','remote','intern','Python, pandas, scikit-learn'],
  ['Flux Studio','pythonDev','tbilisi','onsite','full','Python, Django, SQL'],
  ['Sonar','analyst','batumi','hybrid','intern','SQL, Excel, Python'],
  ['North Peak','qa','georgia','remote','full','JavaScript, Playwright, Git'],
  ['Modula','backend','tbilisi','onsite','intern','Node.js, PostgreSQL, Git']
]

export function jobs(ctx,page) {
  const compact=page==='dashboard', saved=page==='saved'
  const list=el('div','job-list')
  const input=el('input')
  input.type='search'
  input.placeholder=t('search')
  input.setAttribute('aria-label',input.placeholder)
  const select=choose(['mode','remote','hybrid','onsite'],'mode',refresh,'mode')
  input.oninput=refresh
  const heading=el('div','row between wrap',el('h2','',icon('jobs'),t(compact?'roles':saved?'saved':'all')),
    compact?link('jobs','link',t('viewAll'),icon('arrow')):link(saved?'jobs':'saved','link',icon('save'),t(saved?'all':'saved')))
  const panel=el('section','panel jobs',heading)
  if(!compact) panel.append(el('div','row filters',el('label','search',icon('search'),input),select))
  panel.append(list)
  function refresh() {
    list.replaceChildren()
    for(const [i,[company,role,place,mode,kind,tech]] of roles.entries()) {
      if(compact && i>=3) break
      if(saved && !ctx.settings.saved.includes(company) || select.value!=='mode' && mode!==select.value) continue
      const desc=[company,t(role),t(place),t(mode),t(kind),tech].join(' ')
      if(!desc.toLowerCase().includes(input.value.trim().toLowerCase())) continue
      const mark=tool('save','save',()=>{
        const arr=ctx.settings.saved
        ctx.settings.saved=arr.includes(company)?arr.filter(s=>s!==company):[...arr,company]
        ctx.saveSettings()
        if(saved) refresh()
        else paint()
      })
      function paint(){
        const active=ctx.settings.saved.includes(company)
        mark.setAttribute('aria-pressed',active)
        mark.setAttribute('aria-label',t(active?'unsave':'save')+' '+t(role))
        mark.title=t(active?'unsave':'save')
      }
      paint()
      list.append(el('div','row job',el('span','logo logo'+i,company[0]),
        el('details','',el('summary','',el('strong','',t(role)),el('small','',company+' · '+t(place))),
          el('p','',tech),el('small','',t(kind)+' · '+t(mode))),
        el('span','tag',t(mode)),mark))
    }
    if(!list.children.length) list.append(el('p','empty',t('none')))
  }
  refresh()
  return compact?panel:el('div','reading',el('h1','',t('jobs')),el('p','subtitle',t('openings')),panel)
}


function scoreCard(ctx) {
  const sample=!ctx.cv
  const points=checks(ctx.cv||t('sampleCV')).reduce((sum,c)=>sum+c[1],0)
  const meter=el('strong','gauge',el('span','',points,el('small','','/100')))
  meter.style.setProperty('--remaining',points*3.6+'deg')
  return el('section','panel cv-summary',el('h2','',icon('cv'),t('cvTitle')),
    el('div','row',meter,el('div','',el('small','tag',t(sample?'sampleScore':'yourCV')),el('p','',t('cvTip')))),
    link('cv','light',t(sample?'cvOpen':'viewReport'),icon('arrow')))
}
export function cvPage(ctx) {
  const input=el('textarea')
  input.value=ctx.cv
  input.placeholder=t('paste')
  input.setAttribute('aria-label',t('yourCV'))
  const output=el('section','panel')
  output.setAttribute('aria-live','polite')
  const update=()=>{
    ctx.cv=input.value.trim()
    output.replaceChildren(el('h2','',t('checks')))
    if(!ctx.cv) return output.append(el('p','',t('emptyCV')))
    const result=checks(ctx.cv)
    output.append(el('h1','cv-total',result.reduce((sum,row)=>sum+row[1],0)+' / 100'))
    for(const [name,score,max] of result) output.append(el('div','check',
      el('div','row between',el('strong','',t(name)),el('b','',score+'/'+max)),el('p','',t(score===max?'complete':name+'Tip'))))
  }
  update()
  const entry=el('section','panel text-input',el('div','row between',el('h2','',t('yourCV')),
    button(t('sample'),()=>{input.value=t('sampleCV');update()},'link')),input,
    el('div','row',button(t('cvOpen'),update,'primary'),button(t('clear'),()=>{input.value='';update()})))
  return el('div','reading wide',el('h1','',t('cv')),el('p','subtitle',t('cvIntro')),el('div','report-grid',entry,output))
}

export function dashboard(ctx) {
  const now=Date.now(),state=ctx.data
  const info=progress({...state,history:[]},now)
  const best=Math.max(0,...Object.values(state.days).map(d=>d.best??0))
  const date=new Date(now).toLocaleDateString(document.documentElement.lang,{weekday:'short',month:'long',day:'numeric',timeZone:cfg.timezone})
  const hero=el('section','feature',ctx.land('banner').canvas,el('div','banner-text',
    el('span','kicker',icon('zap'),t('challenge')),el('h1','',t('climb')),el('p','',t('hero')),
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
  const recent=el('section','panel recent',el('div','row between',el('h2','',icon('flag'),t('bestScore')),link('history','link',t('history'),icon('arrow'))),
    el('strong','big',best+' / '+summary({results:[]}).max),el('small','',t('daily')+' · '+meters(best*cfg.meters)))
  const last=state.history.at(0)
  if(last) recent.append(button(last.day+' · '+t(last.mode)+' · '+summary(last).score+'/'+summary(last).max,()=>ctx.report(last),'link'))
  return el('div','dashboard',el('div','row between greeting',el('div','',el('h1','',t(ctx.previewUser?'hello':'guestHello')),el('p','',t('subtitle'))),
    el('time','row',icon('calendar'),date)),
    el('div','grid',hero,streak,jobs(ctx,'dashboard'),el('div','stack',scoreCard(ctx),recent)))
}
