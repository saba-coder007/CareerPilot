import {el,icon,link,button,t} from './elements.js'
import {lang,problem,redraw} from './career.js'
import {roleList,startInterview,interviewFeedback} from '../engine/api.js'
import {setup,ready,ask,submit,answerLength,validAnswer,timeLeft} from '../engine/interview.js'
import {demoStart,demoFeedback} from '../engine/interview-demo.js'

const query=new URLSearchParams(location.search)
const demo=query.get('fake')==='1'

function options(state,key,choices,title) {
  const group=el('fieldset','mi-options',el('legend','',t(title)))
  for(const value of choices) {
    const radio=el('input')
    radio.type='radio'
    radio.name=key
    radio.checked=state[key]===value
    radio.onchange=()=>state[key]=value
    group.append(el('label','',radio,el('span','',t('mi_'+value))))
  }
  return group
}

function preferences(ctx,state,page) {
  const select=el('select')
  select.disabled=true
  select.add(new Option(t('loading'),''))
  const timer=el('input')
  timer.type='checkbox'
  timer.checked=state.timed
  timer.onchange=()=>state.timed=timer.checked
  const start=button(t('miStart'),()=>begin(ctx,state),'primary')
  start.append(icon('arrow'))
  start.disabled=true
  const error=el('div')
  error.setAttribute('role','alert')
  const pick=()=>{
    state.role=select.value
    start.disabled=!ready(state)
  }
  select.onchange=pick
  roleList(lang()).then(roles=>{
    if(!ctx.current(page)) return
    select.replaceChildren(new Option(t('miChoose'),''))
    for(const role of roles) select.add(new Option(role.label,role.key))
    select.value=state.role || ctx.role || ctx.review?.roles[0]?.key || ''
    select.disabled=false
    pick()
  }).catch(err=>{
    if(!ctx.current(page)) return
    select.replaceChildren(new Option(t('miChoose'),''))
    error.append(el('p','warning',problem(err)),button(t('tryAgain'),()=>redraw(ctx),'link'))
  })
  const form=el('section','panel mi-stack',
    el('label','field',t('targetRole'),select),
    demo?options(state,'level',['basic','deep','mixed'],'miType'):el('strong','row',icon('codeMark'),t('miTechnical')),
    options(state,'count',[3,5],'miLength'),
    el('label','row mi-toggle',timer,icon('clock'),t('miTimer')),error,start)
  const guide=el('aside','panel mi-stack mi-guide',
    el('h2','',icon('question'),t('miGuide')),
    ...[1,2,3].map(n=>el('div','row',el('span','step-number',String(n)),
      el('p','',t(demo && n!==2?'miDemo'+n:'miStep'+n)))),
    el('small','privacy-note',t(demo?'miDemoPrivacy':'miPrivacy')))
  return el('div','mi-grid',form,guide)
}

export function interview(ctx) {
  const page=el('div','reading mi-page',el('h1','',t('interview')))
  const sample=demo && query.get('sample')==='1' && !ctx.cvFile
  if(!ctx.cvFile && !sample) {
    page.append(el('section','panel need-cv',el('h2','',icon('cv'),t('miNeed')),
      link('cv','primary',t('cvUpload'),icon('arrow'))))
    return page
  }
  if(demo) page.append(el('p','note',t(sample?'miSample':'miDemo')))
  const state=ctx.interview??=setup(ctx.role || (sample?'software_developer':''))
  if(state.error) {
    const warning=el('p','warning',problem(state.error))
    warning.setAttribute('role','alert')
    page.append(warning)
  }
  if(state.phase==='setup') page.append(preferences(ctx,state,page))
  else if(state.phase==='asking') page.append(conversation(state),editor(ctx,state))
  else if(state.phase==='retry') page.append(conversation(state),button(t('tryAgain'),()=>finish(ctx,state),'primary'))
  else if(state.phase==='report') page.append(el('p','',state.report.summary))
  else page.append(el('p','cv-status',t(state.phase==='starting'?'miStarting':'miWaiting')))
  return page
}

function show(ctx,state,focus=false) {
  ctx.interview=state
  if(location.hash!=='#interview') return
  redraw(ctx)
  if(focus) {
    const editor=document.querySelector('.mi-editor')
    editor?.querySelector('textarea').focus({preventScroll:true})
    editor?.scrollIntoView({block:'nearest'})
  }
}

async function begin(ctx,state) {
  if(!ready(state)) return
  const pending={...state,phase:'starting',language:lang(),error:null}
  show(ctx,pending)
  try {
    const data=demo?await demoStart(pending.language,state):
      await startInterview(ctx.cvFile,state.role,pending.language,'tech',state.count)
    if(ctx.interview===pending) show(ctx,ask(pending,data?.questions,Date.now()),true)
  } catch(error) {
    if(ctx.interview===pending) show(ctx,{...state,error})
  }
}

function conversation(state) {
  const log=el('div','coach-chat')
  for(const pair of state.qa) log.append(el('p','chat-a',pair.question),el('p','chat-q',pair.answer||t('skipLabel')))
  return state.qa.length?log:null
}

function editor(ctx,state) {
  const index=state.qa.length
  const question=state.questions[index]
  const dots=el('div','row mi-dots',...state.questions.map((_,i)=>el('span',i<=index?'active':'')))
  const clock=el('strong','mi-clock')
  if(state.timed) ctx.tick=()=>{
    clock.textContent=timeLeft(state.deadline,Date.now()) || t('miUp')
  }
  const heading=el('h2','',question.text)
  heading.id='mi-question'
  const input=el('textarea','entry')
  input.rows=5
  input.value=state.draft
  input.placeholder=t('miPlaceholder')
  input.setAttribute('aria-labelledby',heading.id)
  input.setAttribute('aria-describedby','mi-counter')
  const counter=el('small')
  counter.id='mi-counter'
  const send=skip=>{
    if(ctx.interview!==state) return
    const next=submit(state,skip,Date.now())
    if(next.phase==='waiting') finish(ctx,next)
    else if(next!==state) show(ctx,next,true)
  }
  const submitButton=button(t('miSend'),()=>send(false),'primary')
  input.oninput=()=>{
    state.draft=input.value
    counter.textContent=t('miCounter',{n:answerLength(state.draft)})
    submitButton.disabled=!validAnswer(state.draft)
  }
  input.oninput()
  input.onkeydown=e=>{
    if(e.key!=='Enter' || e.shiftKey || e.isComposing) return
    e.preventDefault()
    if(!e.repeat) submitButton.click()
  }
  const end=button(t('miEnd'),()=>{
    if(!confirm(t('miConfirm'))) return
    if(state.qa.length) finish(ctx,state)
    else show(ctx,setup(state.role))
  },'link')
  return el('section','panel mi-stack mi-editor',
    el('div','row wrap between',el('strong','',t('miProgress',{n:index+1,total:state.count})),dots,state.timed?clock:null),
    el('div','row mi-prompt',el('span','step-number','CP'),el('div','',heading,el('p','',question.tip))),
    el('div','',input,el('div','row wrap between',counter,el('small','',t('miKeys')))),
    el('div','row between wrap',end,el('div','row',button(t('skip'),()=>send(true)),submitButton)))
}

async function finish(ctx,state) {
  const pending={...state,phase:'waiting',error:null}
  show(ctx,pending)
  try {
    const report=demo?await demoFeedback(state.language,state.qa):
      await interviewFeedback(ctx.cvFile,state.role,state.language,state.qa)
    if(ctx.interview===pending) show(ctx,{...pending,phase:'report',report})
  } catch(error) {
    if(ctx.interview===pending) show(ctx,{...pending,phase:'retry',error})
  }
}
