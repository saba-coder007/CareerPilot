import {cfg,t,el,button,link,icon,tool,stat,tier,label,meters} from './elements.js'
import {summary,launch,submit,tick,finish} from '../engine/expedition.js'
import {ease,climbTime,totals} from '../engine/scoring.js'
import {countdown} from '../engine/timer.js'
import {remaining} from '../engine/daily.js'
import {focusDrills} from '../engine/focus.js'
import {practiceButton} from './insights.js'

export function gameHome(ctx) {
  const left=remaining(ctx.data,Date.now())
  const running=ctx.data.run
  // With an uploaded CV, quick drills cover the topics of the roles the AI suggested.
  const roleKeys=ctx.review?ctx.review.roles.map(r=>r.key):[]
  const pool=focusDrills(ctx.drills,roleKeys)
  const start=mode=>ctx.change(data=>launch(data,mode==='drill'?pool:ctx.bank,mode,Date.now()),()=>{
    ctx.audio.play('start')
    ctx.draw()
  })
  const daily=button(t('daily'),()=>start('daily'),'primary')
  daily.prepend(icon('play'))
  daily.disabled=!left
  const practice=button(t('practice'),()=>start('practice'))
  practice.prepend(icon('climb'))
  const forCV=pool!==ctx.drills
  const drillLabel=forCV?t('drillCV',{n:pool.length,role:ctx.review.roles[0].label}):t('drillText',{n:pool.length})
  const drills=button(t('drill')+' · '+drillLabel,()=>start('drill'),forCV?'primary':'link')
  drills.append(icon('arrow'))
  const guide=el('details','guide',el('summary','',t('guide')),el('p','',t('rules')),
    el('div','badges',...cfg.tiers.map(v=>el('span','tag',label(v.id)+' +'+v.points))))
  const panel=el('div','base panel',el('span','kicker',icon('flag'),ctx.pack.title),
    el('h1','',t('climb')),el('p','',t(ctx.review?'heroCV':'hero')),
    el('div','row facts',el('span','',icon('question'),t('rounds',{n:cfg.rounds})),
      el('span','',icon('clock'),t('time',{n:cfg.answer/1000})),el('span','',icon('climb'),t('top',{n:totals([]).max*cfg.meters}))),
    el('div','row options',daily,practice),
    el('small','',left?t('remaining',{n:left,max:cfg.tries}):t('reset')),
    el('div','row wrap drill-options',practiceButton(ctx),drills),guide)
  if(!ctx.pack.reviewed) panel.append(el('small','pack-note',t('packLabel')))
  if(running) return play(ctx)
  return el('section','basecamp',ctx.land('home').canvas,panel,
    el('div','row utility',link('leaderboard','tool',icon('trophy'),el('span','sr',t('leaderboard'))),link('history','light',icon('book'),t('history')),ctx.volume()))
}

function play(ctx) {
  const land=ctx.land('playing')
  const box=el('section','playing',land.canvas)
  const points=stat('points',''),height=stat('altitude',''),round=el('strong','')
  const hud=el('div','hud',points,round,height)
  const card=el('section','prompt panel'), dock=el('div','dock')
  const status=el('p','status')
  const leave=tool('close','exit',()=>{
    const cancel=button(t('cancel'),()=>dialog.close())
    const runStart=ctx.data.run.start
    const exit=button(t('exit'),()=>{
      dialog.close()
      ctx.change(d=>d.run?.start===runStart?{...d,run:null}:d,ctx.draw)
    },'danger')
    const dialog=el('dialog','panel',el('p','',t('quit')),el('div','row',cancel,exit))
    dialog.onclose=()=>{dialog.remove();dock.querySelector('input')?.focus()}
    box.append(dialog)
    dialog.showModal()
  })
  box.append(hud,el('div','row utility',ctx.volume(),leave),card,dock)
  let token='',lastWarning=0,ring,waiting=false,delayScore=false
  function show(r,q,row) {
    ctx.escape=()=>leave.click()
    const phase=r.phase,asking=phase==='answer',moving=phase==='climb'
    const current=r.results.length+Number(!row)
    round.textContent=t('round',{n:current,max:cfg.rounds})
    const headline=el('h1','',q.prompt)
    const type=el('span','kicker',t(q.topic))
    card.replaceChildren(type,headline)
    card.className='prompt panel '+phase
    status.textContent=''
    status.className='status'
    dock.replaceChildren()
    ring=null
    lastWarning=0
    if(!row) {
      ring=el('strong','timer')
      if(!asking) {
        card.prepend(ring)
        dock.append(el('span','ready',t('ready')))
        ctx.say(q.prompt)
      } else {
        const field=el('input','entry')
        field.placeholder=t('type')
        field.setAttribute('aria-label',t('type'))
        field.autocomplete='off'
        field.autocapitalize='none'
        field.spellcheck=false
        field.maxLength=cfg.answerLimit
        const send=el('button','primary',t('submit'))
        const skip=button(t('skip'),()=>respond(null),'skip')
        const form=el('form','answer-form',ring,field,send,skip)
        let pending=null
        function clearSuggestion() {
          if(status.textContent) ctx.say('')
          pending=null
          status.textContent=''
          status.className='status'
          send.textContent=t('submit')
          send.removeAttribute('aria-label')
        }
        function edit() {
          clearSuggestion()
          field.focus()
          field.select()
        }
        field.oninput=clearSuggestion
        form.onkeydown=e=>{
          if(e.key==='Enter' && (e.repeat || e.isComposing)) e.preventDefault()
        }
        form.onsubmit=e=>{
          e.preventDefault()
          if(field.value.trim()) respond(field.value.trim())
        }
        ctx.escape=()=>{
          if(pending) edit()
          else leave.click()
        }
        dock.append(status,form)
        queueMicrotask(()=>field.focus({preventScroll:true}))
        function respond(value) {
          if(waiting) return
          const confirmation=pending?.guess===value ? pending.spelling : null
          waiting=true
          ctx.audio.play('submit')
          let outcome
          ctx.change(data=>{
            const live=data.run
            if(live?.start!==r.start || live.until!==r.until || live.phase!=='answer') return data
            outcome=submit(live,ctx.all,value,Date.now(),confirmation)
            return {...data,run:outcome.run}
          },()=>{
            waiting=false
            if(!ctx.current(box)) return
            if(outcome?.kind==='miss') {
              ctx.audio.play('reject')
              card.classList.remove('shake')
              void card.offsetWidth
              card.classList.add('shake')
              if(field.value.trim()===value) {
                clearSuggestion()
                status.textContent=t('miss')
                field.select()
                ctx.say(status.textContent)
              }
            } else if(outcome?.kind==='suggest' && field.value.trim()===value) {
              pending={guess:value,spelling:outcome.spelling}
              const message=t('suggest',{term:pending.spelling})
              status.className='status correction'
              status.replaceChildren(el('span','',message),button(t('editAnswer'),edit,'link'))
              send.replaceChildren(icon('tick'),t('confirm'))
              send.setAttribute('aria-label',t('confirm')+' '+pending.spelling)
              ctx.say(message)
              field.focus()
            }
            update()
          })
        }
      }
    } else if(moving) {
      delayScore=row.tier==='peak'
      if(row.tier) ctx.audio.play(row.tier)
      else ctx.audio.play('reject')
      const message=row.tier?row.text+' · '+t('climbing'):t(row.status==='skip'?'skipLabel':'timeout')
      card.replaceChildren(el('h1','',message))
      ctx.say(message)
    } else {
      const answer=q.answers.find(a=>a.text===row.text)??q.answers[0]
      const name=row.tier?label(row.tier)+'  +'+tier(row.tier).points:t('example')+' · +0'
      card.replaceChildren(el('span','kicker',name),el('h1','',answer.text),el('p','',answer.note))
      ctx.say([name,answer.text,answer.note].join('. '))
    }
  }
  function update(){
    if(waiting || !ctx.current(box)) return
    const now=Date.now(), r=ctx.data.run
    if(!r) return ctx.draw()
    if(now>=r.until || r.phase==='done') {
      waiting=true
      let ended
      ctx.change(d=>{
        if(!d.run) return d
        const next=tick(d.run,now)
        if(next.phase==='done') {
          ended=next
          return finish(d,next)
        }
        return {...d,run:next}
      },()=>{
        waiting=false
        if(!ctx.current(box)) return
        if(ended) ctx.report(ended)
        else update()
      })
      return
    }
    const moving=r.phase==='climb'
    const row=moving || r.phase==='badge'?r.results.at(-1):null
    const question=ctx.byId.get(r.ids[r.results.length-Number(Boolean(row))])
    const mark=r.phase+r.until
    if(mark!==token) {
      token=mark
      show(r,question,row)
    }
    const total=summary(r)
    const duration=moving?climbTime(row.tier):cfg[r.phase]
    const elapsed=duration-(r.until-now)
    const f=Math.max(0,elapsed/duration)
    const gain=moving && row.tier?tier(row.tier).points:0
    const score=total.score-Math.round(gain*(1-ease(f)))
    if(moving && delayScore && elapsed>=cfg.peakDelay) {
      delayScore=false
      ctx.audio.play('fanfare')
    }
    points.lastChild.textContent=(moving && delayScore?total.score-gain:score)+' / '+total.max
    height.lastChild.textContent=meters(score*cfg.meters)
    land.update((ctx.reduced()?total.score:score)*cfg.meters,moving?row.tier??'slip':r.phase,f)
    if(ring) {
      const time=countdown(r.until,now)
      const urgent=r.phase==='answer' && time.urgent
      ring.textContent=time.seconds
      ring.classList.toggle('urgent',urgent)
      ring.style.setProperty('--remaining',(1-f)*360+'deg')
      ring.setAttribute('aria-label',t('seconds',{n:time.seconds}))
      if(urgent && time.seconds!==lastWarning) {
        lastWarning=time.seconds
        ctx.audio.play('warning')
      }
    }
  }
  ctx.tick=update
  return box
}
