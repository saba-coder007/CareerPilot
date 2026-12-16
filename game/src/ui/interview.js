import {el,icon,link,button,t} from './elements.js'
import {lang,problem,redraw,arrive,gauge,rubricList,thinkingPanel} from './career.js'
import {roleList,startInterview,interviewFeedback} from '../engine/api.js'
import {setup,ready,ask,restart,submit,answerLength,validAnswer,timeLeft,parts,validReport} from '../engine/interview.js'
import {demoStart,demoFeedback} from '../engine/interview-demo.js'

const query=new URLSearchParams(location.search)
const demo=query.get('fake')==='1'

function previewLink(ctx,style='light') {
  const start=button(t('miHybrid'),()=>show(ctx,{...setup(ctx.interview.role || ctx.role ||
    ctx.review?.roles[0]?.key || 'software_developer'),local:true}),style)
  start.append(icon('arrow'))
  return start
}

function options(state,key,choices,title,changed) {
  const group=el('fieldset','mi-options',el('legend','',t(title)))
  for(const value of choices) {
    const radio=el('input')
    radio.type='radio'
    radio.name=key
    radio.checked=state[key]===value
    radio.onchange=()=>{
      state[key]=value
      changed?.()
    }
    group.append(el('label','',radio,el('span','',t('mi_'+value))))
  }
  return group
}

function preferences(ctx,state,page,badge) {
  const local=state.local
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
    state.roleLabel=select.selectedOptions[0]?.text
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
  const guide=el('aside','panel mi-stack mi-guide')
  const refresh=()=>{
    const n=Math.floor(state.count/2)
    const blocks=el('div','mi-blocks',...Array.from({length:state.count},(_,i)=>
      el('span',i%2?'case':'',String(i+1))))
    blocks.setAttribute('aria-hidden','true')
    guide.replaceChildren(el('h2','',icon('book'),t(local?'miMix':'miGuide')),
      local?el('div','mi-breakdown',blocks,
        el('div','row',el('i',''),t('miCoreCount',{n:state.count-n})),
        el('div','row',el('i','case'),n===1?t('miCaseOne'):t('miCaseCount',{n}))):el('p','',t('miStep1')),
      el('p','',t(local?'miCases':'miStep2')),
      el('small','privacy-note',t(local?'miLocalNote':'miPrivacy')))
    if(!local) guide.append(previewLink(ctx))
  }
  refresh()
  const form=el('section','panel mi-stack mi-form',
    el('h2','',icon('settings'),t('miConfigure')),
    el('label','field',t('targetRole'),select),
    local?options(state,'level',['basic','deep','mixed'],'miFocus'):
      options(state,'kind',['hr','tech','mixed'],'miType',()=>badge.textContent=t('mi_'+state.kind)),
    options(state,'count',[3,5],'miLength',refresh),
    el('label','row mi-toggle',icon('clock'),t('miTimer'),timer),error,start)
  return el('div','mi-grid',form,guide)
}

export function interview(ctx) {
  const state=ctx.interview??={...setup(ctx.role || (demo?'software_developer':'')),local:demo}
  const badge=el('b','',t(state.local?'miBadge':!ctx.cvFile?'miType':'mi_'+state.kind))
  const page=el('div','reading mi-page',
    el('header','mi-heading',el('span','row',icon('interview'),badge),
      el('h1','',t('interview')),el('p','',state.phase==='setup'?t('miIntro'):state.roleLabel)))
  if(!ctx.cvFile && !state.local) {
    page.append(el('section','panel need-cv mi-welcome',
      el('h2','',icon('book'),t('miBadge')),el('p','',t('miCases')),previewLink(ctx,'primary'),
      el('div','row wrap',el('small','',t('miOptionalCV')),link('cv','link',t('cvUpload'),icon('arrow')))))
    return page
  }
  if(state.error) {
    const {message,status}=state.error
    const warning=el('p','warning',message==='busy'?t('miBusy'):message==='limit'||status===429?t('miLimit'):
      [404,405].includes(status)?t('miUnavailable'):problem(state.error))
    warning.setAttribute('role','alert')
    page.append(warning)
  }
  if(state.phase==='setup') {
    if(ctx.role && 'previousRole' in state && state.previousRole!==ctx.role) state.role=ctx.role
    state.previousRole=ctx.role
    page.append(preferences(ctx,state,page,badge))
  }
  else if(state.phase==='asking') page.append(conversation(state),editor(ctx,state))
  else if(state.phase==='retry') page.append(conversation(state),el('div','row wrap',
    state.error?.status===400?null:button(t('tryAgain'),()=>finish(ctx,state),'primary'),
    button(t('miStartOver'),()=>show(ctx,restart(state)),state.error?.status===400?'primary':'light')))
  else if(state.phase==='empty') page.append(conversation(state),el('section','panel mi-stack',
    el('p','',t('miAllSkipped')),el('div','row wrap',
      button(t('miStartOver'),()=>begin(ctx,restart(state)),'primary'),
      button(t('miSettings'),()=>show(ctx,restart(state)),'link'))))
  else if(state.phase==='report') page.append(results(ctx,state))
  else page.append(thinkingPanel({busy:true},{parts,prefix:'miPart_',title:state.phase==='starting'?'miStarting':'miWaiting',
    hint:'miWaitHint',tips:['miTip1','miTip2','miCompare']}))
  return page
}

function show(ctx,state,focus=false) {
  ctx.interview=state
  if(location.hash!=='#interview') return
  if(state.phase==='asking') redraw(ctx)
  else ctx.draw()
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
    const data=state.local?await demoStart(pending.language,state,ctx.review?.skills):
      await startInterview(ctx.cvFile,state.role,pending.language,state.kind,state.count)
    if(ctx.interview===pending) show(ctx,ask(pending,data?.questions,Date.now()),true)
  } catch(error) {
    if(ctx.interview===pending) show(ctx,{...state,error})
  }
}

// '' when empty: append(null) would print the word "null" on the page
function conversation(state) {
  const log=el('div','coach-chat')
  for(const pair of state.qa) log.append(el('p','chat-a',pair.question),el('p','chat-q',pair.answer||t('skipLabel')))
  return state.qa.length?log:''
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
    else if(next.phase==='empty') show(ctx,next)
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
    if(e.key!=='Enter' || e.shiftKey || e.isComposing || input.readOnly) return
    e.preventDefault()
    if(!e.repeat) submitButton.click()
  }
  const actions=el('div','row between wrap')
  const controls=()=>{
    input.readOnly=false
    ctx.escape=null
    actions.replaceChildren(button(t('miEnd'),confirmEnd,'link'),
      el('div','row',button(t('skip'),()=>send(true)),submitButton))
  }
  function confirmEnd() {
    input.readOnly=true
    const answered=state.qa.some(pair=>pair.answer)
    const keep=button(t('miKeep'),()=>{controls();input.focus()})
    ctx.escape=()=>keep.click()
    const yes=button(t('miYes'),()=>answered?finish(ctx,state):show(ctx,restart(state)),'primary')
    const prompt=el('strong','',t(answered?'miConfirm':'miCancel'))
    prompt.setAttribute('role','alert')
    actions.replaceChildren(prompt,el('div','row wrap',yes,keep))
    keep.focus()
    actions.scrollIntoView({block:'nearest'})
  }
  controls()
  return el('section','panel mi-stack mi-editor',
    el('div','row wrap between',el('strong','',t('miProgress',{n:index+1,total:state.count})),dots,state.timed?clock:null),
    el('div','row mi-prompt',el('span','step-number','CP'),el('div','',
      state.local?source(question.id):null,heading,el('p','',question.tip))),
    el('div','',input,el('div','row wrap between',counter,el('small','',t('miKeys')))),
    actions)
}

async function finish(ctx,state) {
  const pending={...state,phase:'waiting',error:null}
  show(ctx,pending)
  try {
    const report=state.local?await demoFeedback(state.language,state.qa):
      await interviewFeedback(ctx.cvFile,state.role,state.language,state.qa)
    if(ctx.interview!==pending) return
    if(!validReport(report,state.qa)) throw Error('failed')
    if(!state.local) {
      ctx.settings.lastInterview={score:report.score,date:Date.now()}
      ctx.saveSettings()
    }
    show(ctx,{...pending,phase:'report',report})
  } catch(error) {
    if(ctx.interview===pending) show(ctx,{...pending,phase:'retry',error})
  }
}

function source(id) {
  const scenario=id.startsWith('scenario')
  return el('span','mi-source'+(scenario?' case':''),icon(scenario?'codeMark':'book'),t(scenario?'miCase':'miCore'))
}

function results(ctx,state) {
  const report=state.report
  const summary=arrive(report,el('section','panel ai-review',
    state.local?el('p','note',t('miDemo')):null,
    el('div','row',gauge(report.score),el('div','',el('h2','',t('miReport')),el('p','',report.summary))),
    rubricList(report.parts,parts,'miPart_')))
  const cards=state.qa.map(({id,question,answer},i)=>{
    const item=report.answers.find(a=>a.id===id)
    const card=el('details','panel mi-answer',el('summary','',(i+1)+'. '+question),
      state.local?source(id):null,el('h3','',t('answer')),el('p','',answer || t('skipLabel')))
    for(const field of ['good','improve','better']) {
      card.append(el('h3','',t('mi_'+field)),el('p','',item[field]))
    }
    return card
  })
  const steps=el('section','panel mi-stack',el('h2','',t('miSteps')),
    el('ol','plain-list',...report.next_steps.slice(0,3).map(step=>el('li','',step))),
    el('div','row wrap',button(t('miAgain'),()=>begin(ctx,restart(state)),'primary'),link('insights','light',t('miInsights')),
      button(t('miSettings'),()=>show(ctx,restart(state)),'link')))
  return el('div','mi-stack',summary,el('h2','',t('review')),...cards,steps)
}
