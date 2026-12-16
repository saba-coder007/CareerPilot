import {cfg,el,t,icon,tool,button,link,choose,download} from './elements.js'
import {loadPack,packId,goodSave,restoreSave} from '../engine/expedition.js'
import {dayKey,initial} from '../engine/daily.js'
import {validate} from '../engine/bank.js'
import {languageBank} from '../engine/languages.js'
import {challengeBank} from '../engine/challenge.js'
import {scene,paintScoreMountains} from './scene.js'
import {sound} from './sound.js'
import {gameHome} from './game.js'
import {logbook,report} from './reports.js'
import {dashboard,cvPage} from './career.js'
import {accountPages,accountPage,accountControl} from './account.js'
import {insights,leaderboard} from './insights.js'
import {interview} from './interview.js'
import {authConfig,currentUser,pull,push,richer,deleteAccount} from '../engine/cloud.js'

const defaults=()=>({language:'en',reduce:false,large:false,muted:false,saved:[]})
const prefsKey='cp:settings'
function validPrefs(s) {
  return s && ['en','ka'].includes(s.language) && ['large','reduce','muted'].every(k=>typeof s[k]==='boolean') &&
    Array.isArray(s.saved) && s.saved.every(c=>typeof c==='string' && c.length<=80)
}
function preferences(ctx) {
  const box=el('section','panel preferences',el('h1','',t('settings')))
  box.append(el('label','row between',t('language'),choose(['en','ka'],ctx.settings.language,v=>{
    ctx.settings.language=v
    ctx.saveSettings()
    ctx.draw()
  },'language')))
  for(const field of ['muted','large','reduce']) {
    const toggle=el('input')
    toggle.type='checkbox'
    toggle.checked=field==='muted'?!ctx.settings.muted:ctx.settings[field]
    toggle.onchange=()=>{
      ctx.settings[field]=field==='muted'?!toggle.checked:toggle.checked
      ctx.saveSettings()
      if(field==='muted') {ctx.audio.unlock();ctx.audio.play('start')}
      ctx.apply()
    }
    box.append(el('label','row between',t(field==='muted'?'sound':field),toggle))
  }
  const save=button(t('download'),()=>download(JSON.stringify({
    version:2,pack:ctx.pack.id,settings:ctx.settings,data:ctx.data
  },null,2),'careerpilot.json','application/json'))
  const file=el('input')
  file.hidden=true
  file.type='file'
  file.tabIndex=-1
  file.accept='.json'
  file.setAttribute('aria-label',t('import'))
  file.onchange=async()=>{
    try {
      const backup=JSON.parse(await file.files[0].text())
      if(backup.version!==2 || backup.pack!==ctx.pack.id || !validPrefs(backup.settings) ||
         !goodSave(backup.data,ctx.all)) throw Error()
      if(confirm(t('replace'))) {
        ctx.settings=backup.settings
        ctx.saveSettings()
        ctx.change(()=>backup.data,ctx.draw)
      }
    }catch {ctx.warn('invalid')}
    file.value=''
  }
  box.append(el('h2','',t('data')),el('p','',t('privacy')),
    el('div','row wrap',save,button(t('import'),()=>file.click()),file,
      button(t('delete'),()=>{if(confirm(t('erase'))) ctx.erase()},'danger')))
  return el('div','reading',box)
}

function navigation(ctx,page) {
  const nav=el('nav')
  nav.setAttribute('aria-label',t('nav'))
  for(const id of ['dashboard','cv','insights','interview','climb']) {
    const a=link(id,'',icon(id),el('span','',t(id)))
    if(id===(['jobs','saved'].includes(page)?'cv':page)) a.setAttribute('aria-current','page')
    nav.append(a)
  }
  const logo=link('dashboard','brand',icon('compass'),t('brand'))
  const language=button(ctx.settings.language==='en'?'KA':'EN',()=>{
    ctx.settings.language=ctx.settings.language==='en'?'ka':'en'
    ctx.saveSettings()
    ctx.draw()
  },'tool lang')
  language.title=t('language')
  const actions=el('div','row top-tools',language,
    link('leaderboard','tool',icon('trophy'),el('span','sr',t('leaderboard'))),
    link('settings','tool',icon('settings'),el('span','sr',t('settings'))))
  const auth=accountPages.includes(page)
  if(auth) actions.replaceChildren(language)
  const account=accountControl(ctx,page)
  if(account) actions.append(account)
  return el('header',auth?'site-header auth-header':'site-header',el('div','row container',logo,auth?null:nav,actions))
}

export async function boot(load,defaultPage='dashboard') {
  const root=document.getElementById('root')
  const notice=el('div','notice'),live=el('div','sr')
  notice.setAttribute('role','status')
  live.setAttribute('aria-live','polite')
  root.after(live,notice)
  for(const [k,v] of Object.entries(cfg.colors)) document.documentElement.style.setProperty('--'+k,v)
  for(const [k,v] of Object.entries({...cfg.motion,shake:cfg.shake})) {
    if(k!=='fps') document.documentElement.style.setProperty('--'+k,v+'ms')
  }
  const ctx={settings:defaults(),data:initial(),cv:'',say:s=>live.textContent=s,warn:key=>notice.textContent=t(key)}
  let key,offline=false
  try {
    const id=packId(new URLSearchParams(location.search).get('pack'))
    const [pack,packs]=await load(id)
    ctx.pack=pack
    ctx.bank=loadPack(pack,id)
    ctx.drills=validate(packs).map(q=>({id:'drill-'+q.id,topic:q.topic,concept:q.concept,exercise:q.exercise,prompt:q.prompt,drill:true,mistakes:q.mistakes,
      answers:[{text:q.answer,aliases:q.aliases,note:q.note,tier:cfg.tiers[q.tier].id}]}))
    ctx.daily=challengeBank(ctx.drills)
    ctx.all=[...ctx.bank,...ctx.drills,...languageBank,...ctx.daily]
    ctx.byId=new Map(ctx.all.map(q=>[q.id,q]))
    key='cp:climb:v2:'+id
  }catch(error){
    console.error(error)
    const reset=link('climb','primary',t('defaultPack'))
    reset.href=location.pathname+'#climb'
    root.append(el('div','reading panel',el('p','',t('badBank')),reset))
    return
  }
  function read() {
    if(offline) return ctx.data
    try {
      const raw=localStorage.getItem(key)
      if(!raw) return initial()
      return restoreSave(JSON.parse(raw),ctx.all)
    }catch(e) {
      offline=true
      ctx.warn(e instanceof SyntaxError?'damaged':'temporary')
      return ctx.data
    }
  }
  ctx.data=read()
  try {
    const stored=JSON.parse(localStorage.getItem(prefsKey))
    if(validPrefs(stored)) ctx.settings=stored
  }catch{ctx.warn('temporary')}
  // Signed-in users: send the newest progress to the server, at most once per second.
  let pushTimer
  ctx.queuePush=()=>{
    if(!ctx.user) return
    clearTimeout(pushTimer)
    pushTimer=setTimeout(()=>push({data:ctx.data,settings:ctx.settings}).catch(()=>ctx.warn('syncFailed')),1000)
  }
  ctx.saveSettings=()=>{
    try {localStorage.setItem(prefsKey,JSON.stringify(ctx.settings))}
    catch{ctx.warn('temporary')}
    ctx.queuePush()
  }
  ctx.change=(operation,after)=>{
    const apply=()=>{
      ctx.data=operation(read())
      if(!offline) {
        try{localStorage.setItem(key,JSON.stringify(ctx.data))}
        catch {offline=true;ctx.warn('temporary')}
      }
      ctx.queuePush()
      after()
    }
    if(navigator.locks) return navigator.locks.request(key,apply)
    apply()
  }
  ctx.erase=()=>{
    // Signed in: also delete the account and its saved progress on the server.
    if(ctx.user) deleteAccount().catch(()=>ctx.warn('syncFailed'))
    ctx.user=null
    try {
      localStorage.removeItem(key)
      localStorage.removeItem(prefsKey)
      offline=false
      notice.textContent=''
    }catch{ctx.warn('temporary')}
    ctx.settings=defaults()
    ctx.data=initial()
    ctx.selected=null
    ctx.cv=''
    ctx.cvFile=null
    ctx.interview=null
    ctx.sampleInterview=null
    ctx.review=null
    ctx.role=null
    ctx.leetcode=null
    ctx.friends=null
    ctx.draw()
  }
  // After sign-in: keep whichever save has more progress, then keep both in step.
  ctx.afterSignIn=async()=>{
    let remote=null
    try {remote=await pull()}catch {return}
    if(remote?.data && goodSave(remote.data,ctx.all) && richer(ctx.data,remote.data)==='remote') {
      if(validPrefs(remote.settings)) {
        ctx.settings=remote.settings
        try {localStorage.setItem(prefsKey,JSON.stringify(ctx.settings))}catch{ctx.warn('temporary')}
      }
      await ctx.change(()=>remote.data,()=>{})
    } else {
      await push({data:ctx.data,settings:ctx.settings}).catch(()=>ctx.warn('syncFailed'))
    }
  }
  ctx.authClient=await authConfig()
  ctx.user=ctx.authClient?await currentUser():null
  if(ctx.user) await ctx.afterSignIn()
  ctx.apply=()=>{
    document.documentElement.lang=ctx.settings.language
    document.documentElement.classList.toggle('large',ctx.settings.large)
    document.documentElement.classList.toggle('reduce',ctx.settings.reduce)
  }
  ctx.audio=sound(()=>ctx.settings.muted)
  document.addEventListener('click',ctx.audio.unlock,true)
  ctx.volume=()=>{
    const control=tool(ctx.settings.muted?'silent':'sound',ctx.settings.muted?'unmute':'mute',()=>{
      ctx.settings.muted=!ctx.settings.muted
      ctx.saveSettings()
      ctx.audio.unlock()
      ctx.audio.play('start')
      const replacement=ctx.volume()
      control.replaceWith(replacement)
      replacement.focus()
    })
    return control
  }
  let landscape,day
  const scoreCards=new ResizeObserver(entries=>{
    for(const {target} of entries) if(target.isConnected) paintScoreMountains(target)
  })
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  ctx.reduced=()=>ctx.settings.reduce||reduced.matches
  ctx.land=mode=>landscape=scene(ctx.reduced,mode)
  ctx.current=box=>root.contains(box)
  const route=()=>location.hash.slice(1)||defaultPage
  ctx.report=run=>{
    ctx.selected=run
    if(route()==='report') ctx.draw()
    else location.hash='report'
  }
  ctx.draw=()=>{
    ctx.apply()
    landscape?.stop()
    scoreCards.disconnect()
    landscape=null
    ctx.tick=ctx.escape=null
    ctx.say('')
    day=dayKey(Date.now())
    const page=route()
    const playing=page==='climb' && ctx.data.run
    const auth=accountPages.includes(page)
    const content=auth?accountPage(ctx,page):page==='climb'?gameHome(ctx):page==='cv'||page==='jobs'||page==='saved'?cvPage(ctx):
      page==='insights'?insights(ctx):page==='interview'?interview(ctx):page==='leaderboard'?leaderboard(ctx):
      page==='settings'?preferences(ctx):
      page==='history'?logbook(ctx):page==='report' && ctx.data.history.length?
        report(ctx,ctx.selected??ctx.data.history[0]):dashboard(ctx)
    root.replaceChildren()
    if(!playing) root.append(navigation(ctx,page))
    root.append(el('main',page==='climb'?'game':auth?'container account-page':'container',content))
    for(const canvas of root.querySelectorAll('.score-mountains')) scoreCards.observe(canvas)
    document.title=(page==='report'?t('result'):auth || ['cv','settings','climb','history','insights','interview','leaderboard'].includes(page)?t(page):['jobs','saved'].includes(page)?t('cv'):t('dashboard'))+' · '+t('brand')
    window.scrollTo(0,0)
    landscape?.start()
    ctx.tick?.()
  }
  window.addEventListener('hashchange',ctx.draw)
  window.addEventListener('storage',e=>{
    if(e.key===key || e.key===null) {
      ctx.data=read()
      if(route()==='climb' && ctx.tick && ctx.data.run) ctx.tick()
      else {ctx.selected=null;ctx.draw()}
    }
  })
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape' || document.querySelector('dialog[open]')) return
    if(ctx.escape) ctx.escape()
    else location.hash=['report','history'].includes(route())?'climb':'dashboard'
  })
  ctx.draw()
  setInterval(()=>{
    if(ctx.tick) ctx.tick()
    else if(day!==dayKey(Date.now())) ctx.draw()
  },cfg.tick)
}
