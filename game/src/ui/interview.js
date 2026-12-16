import {el,icon,link,button,t} from './elements.js'
import {lang,problem,redraw} from './career.js'
import {roleList} from '../engine/api.js'
import {setup,ready} from '../engine/interview.js'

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
  page.append(preferences(ctx,state,page))
  return page
}

function begin(ctx,state) {
  if(ready(state)) ctx.say(t('miStart'))
}
