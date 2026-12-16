import {button,el,icon,link,t} from './elements.js'
import {roleList,skillPlan,askCoach} from '../engine/api.js'
import {arrive,fillRoadmap,gauge,lang,outLink,problem,redraw,uploadPanel,waiting} from './career.js'

// Skill Insights: a serious skills coach, separate from the game.
// Three steps: 1. the CV (uploaded here or on the CV page), 2. the target role,
// 3. the AI coach's plan for that role with free official links, and follow-up questions.
// Plans and answers live only in page memory (ctx.plans, ctx.coachChats).

export {practiceButton,leaderboard} from './practice.js'

const planKey=ctx=>ctx.role+'|'+lang()

function stepHead(number,title,state) {
  return el('div','step-head '+state,el('span','step-number',state==='done'?icon('tick'):String(number)),el('h2','',title))
}

function cvStep(ctx) {
  if(!ctx.review || !ctx.cvFile) {
    const box=el('section','panel coach-step',stepHead(1,t('stepCV'),'current'),el('p','',t('needCV')))
    box.append(uploadPanel(ctx))
    return box
  }
  return el('section','panel coach-step',stepHead(1,t('stepCV'),'done'),
    el('div','row wrap cv-ready',gauge(ctx.review.score),el('div','',el('strong','',ctx.cvFile.name),
      el('p','',ctx.review.summary))),
    el('div','row wrap',link('cv','link',t('viewReport'),icon('arrow')),link('cv','link',t('changeCV'))))
}

function roleStep(ctx,page) {
  const ready=Boolean(ctx.review && ctx.cvFile)
  const box=el('section','panel coach-step',stepHead(2,t('stepRole'),!ready?'locked':ctx.role?'done':'current'))
  if(!ready) {
    box.append(el('p','muted',t('needCV')))
    return box
  }
  box.append(el('p','',t('pickRole')))
  const chips=el('div','row wrap role-chips')
  const pick=key=>{
    ctx.role=key
    redraw(ctx)
  }
  const chipFor=new Map()
  for(const role of ctx.review.roles) {
    const chip=button(role.label,()=>pick(role.key),ctx.role===role.key?'primary':'light')
    chip.setAttribute('aria-pressed',String(ctx.role===role.key))
    chipFor.set(role.key,chip)
    chips.append(chip)
  }
  const select=el('select')
  select.setAttribute('aria-label',t('otherRole'))
  select.add(new Option(t('otherRole')+'…',''))
  select.disabled=true
  select.onchange=()=>{if(select.value) pick(select.value)}
  box.append(chips,el('label','row wrap other-role',t('otherRole'),select))
  roleList(lang()).then(roles=>{
    if(!ctx.current(page)) return
    for(const r of roles) {
      select.add(new Option(r.label,r.key))
      if(chipFor.has(r.key)) chipFor.get(r.key).textContent=r.label
    }
    if(ctx.role && !ctx.review.roles.some(r=>r.key===ctx.role)) select.value=ctx.role
    select.disabled=false
  }).catch(()=>{})
  return box
}

function planStep(ctx,page) {
  const box=el('section','panel coach-step coach-plan')
  const ready=Boolean(ctx.review && ctx.cvFile && ctx.role)
  const plan=ready?ctx.plans?.[planKey(ctx)]:null
  box.append(stepHead(3,t('stepPlan'),!ready?'locked':plan?'done':'current'))
  if(!ready) {
    box.append(el('p','muted',t(ctx.review?'needRole':'needCV')))
    return box
  }
  if(!plan) {
    const status=el('p','cv-status')
    status.setAttribute('role','status')
    box.append(status)
    const failed=ctx.planErrors?.[planKey(ctx)]
    if(failed && !ctx.coachBusy) {
      // No automatic retry: every try uses the free AI quota.
      status.className='cv-status warning'
      status.textContent=failed
      box.append(button(t('tryAgain'),()=>{
        delete ctx.planErrors[planKey(ctx)]
        redraw(ctx)
      },'primary'))
      // The basic roadmap needs no AI, so the user still gets free links.
      const road=el('div','road-box',el('p','muted',t('loading')))
      box.append(el('section','roadmap',el('h3','',icon('book'),t('roadTitle')),el('p','muted',t('roadFallback')),road))
      fillRoadmap(ctx,road,ctx.role)
    }else {
      loadPlan(ctx,page,status)
      // Placeholder cards while the coach writes the plan.
      box.append(el('div','skill-grid',...[0,1,2,3].map(()=>el('div','skill-card skel-card',
        el('div','skel skel-line short'),el('div','skel skel-line'),el('div','skel skel-line')))))
    }
    return box
  }
  box.append(planView(ctx,plan),askBox(ctx,plan))
  return box
}

async function loadPlan(ctx,page,status) {
  if(ctx.coachBusy) {
    waiting({busy:true,busySince:ctx.coachSince},status,'planWorking')
    return
  }
  const key=planKey(ctx)
  ctx.coachBusy=true
  ctx.coachSince=Date.now()
  const timer={busy:true,busySince:ctx.coachSince}
  waiting(timer,status,'planWorking')
  try {
    const plan=await skillPlan(ctx.cvFile,ctx.role,lang())
    ctx.plans??={}
    ctx.plans[key]=plan
    ctx.requirements??={}
    ctx.requirements[plan.role]=plan.skills.map(step=>step.skill)
  }catch(error) {
    ctx.planErrors??={}
    ctx.planErrors[key]=problem(error)
  }finally {
    timer.busy=false
    ctx.coachBusy=false
  }
  if(ctx.current(page)) redraw(ctx)
}

function planView(ctx,plan) {
  const have=plan.skills.filter(s=>s.status==='have')
  const strengthen=plan.skills.filter(s=>s.status==='strengthen')
  const learn=plan.skills.filter(s=>s.status==='learn')
  const bar=el('div','road-bar',el('span'))
  bar.firstChild.style.setProperty('--done',String(have.length/Math.max(1,plan.skills.length)))
  bar.classList.add('plan-bar')
  const out=el('div','coach-body',
    el('p','coach-summary',plan.summary),
    el('p','',t('planProgress',{have:have.length,total:plan.skills.length,role:plan.label})),bar)
  if(have.length) {
    const list=el('ul','plain-list have-list')
    for(const s of have) list.append(el('li','',el('strong','',icon('tick'),s.name),s.note?el('span','',' · '+s.note):null))
    out.append(el('h3','',t('haveTitle')),list)
  }
  if(strengthen.length) {
    out.append(el('h3','',t('strengthenTitle')),el('div','skill-grid',...strengthen.map(s=>skillCard(s,null))))
  }
  if(learn.length) {
    out.append(el('h3','',t('learnTitle')),el('div','skill-grid',...learn.map((s,i)=>skillCard(s,i+1))))
  }
  out.append(el('small','muted',t('aiNote')))
  return arrive(plan,out)
}

function skillCard(step,number) {
  const card=el('article','skill-card',el('div','row between wrap',
    el('h4','',number?el('span','step-number small',String(number)):null,step.name)),
    step.note?el('p','',step.note):null)
  if(step.steps.length) {
    const list=el('ol','')
    for(const item of step.steps) list.append(el('li','',item))
    card.append(el('strong','',t('startWith')),list)
  }
  if(step.project) card.append(el('p','',el('strong','',t('practiceProject')+': '),step.project))
  card.append(outLink(step.link_url,'learn-link',t('freeLink')+': '+step.link_title,' ↗'))
  return card
}

function askBox(ctx,plan) {
  const key=planKey(ctx)
  ctx.coachChats??={}
  const chat=ctx.coachChats[key]??=[]
  const left=ctx.coachLeft?.[key]??plan.questions_left
  const log=el('div','coach-chat')
  log.setAttribute('aria-live','polite')
  for(const turn of chat) {
    log.append(el('p','chat-q',el('strong','',t('you')+': '),turn.q),
      arrive(turn,el('p','chat-a',el('strong','',t('coach')+': '),turn.a)))
  }
  const input=el('textarea','entry')
  input.rows=2
  input.maxLength=500
  if(!chat.length) input.placeholder=t('askPlaceholder')
  input.setAttribute('aria-label',t('askTitle'))
  const status=el('p','cv-status')
  status.setAttribute('role','status')
  const ask=el('button','primary',t('askButton'))
  ask.disabled=left<=0
  const form=el('form','coach-ask',input,el('div','row between wrap',el('small','muted',t('questionsLeft',{n:left})),ask),status)
  form.onsubmit=async e=>{
    e.preventDefault()
    const question=input.value.trim()
    if(!question || ctx.coachBusy) return
    ctx.coachBusy=true
    ask.disabled=true
    status.className='cv-status'
    const timer={busy:true,busySince:Date.now()}
    waiting(timer,status,'askWorking')
    // Show the question at once and "typing" dots while the coach answers.
    const asked=el('p','chat-q',el('strong','',t('you')+': '),question)
    const typing=el('p','chat-a typing',el('span'),el('span'),el('span'))
    typing.setAttribute('aria-label',t('askWorking'))
    log.append(asked,typing)
    input.value=''
    try {
      const reply=await askCoach(ctx.cvFile,ctx.role,lang(),question,chat)
      chat.push({q:question,a:reply.answer})
      ctx.coachLeft??={}
      ctx.coachLeft[key]=reply.questions_left
      timer.busy=false
      ctx.coachBusy=false
      if(ctx.current(form)) {
        redraw(ctx)
        const next=document.querySelector('.coach-ask')
        next?.scrollIntoView({block:'nearest'})
        next?.querySelector('textarea')?.focus({preventScroll:true})
      }
    }catch(error) {
      typing.remove()
      asked.remove()
      input.value=question
      status.className='cv-status warning'
      status.textContent=problem(error)
    }finally {
      timer.busy=false
      ctx.coachBusy=false
      ask.disabled=(ctx.coachLeft?.[key]??left)<=0
    }
  }
  return el('section','coach-ask-box',el('h3','',t('askTitle')),el('p','',t('askHint')),log,form)
}

export function insights(ctx) {
  const page=el('div','reading wide insight-page coach-page')
  page.append(el('h1','',t('insights')),el('p','subtitle',t('coachIntro')),
    cvStep(ctx),roleStep(ctx,page),planStep(ctx,page))
  return page
}
