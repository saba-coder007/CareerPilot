import {cfg,t,el,button,link,icon,tool,stat,tier,label,meters} from './elements.js'
import {summary,launch,submit,tick,finish,isQuiz,reachedSummit,choiceOrder,nextQuestion,quizMoveMs} from '../engine/expedition.js'
import {ease,climbTime} from '../engine/scoring.js'
import {countdown} from '../engine/timer.js'
import {remaining} from '../engine/daily.js'

function difficulty() {
  const bars=el('div','difficulty-bars')
  for(let i=1;i<=cfg.dailyRounds;i++) {
    const bar=el('i')
    bar.style.height=(6+i*2)+'px'
    bar.style.opacity=String(.25+.75*i/cfg.dailyRounds)
    bars.append(bar)
  }
  return el('div','difficulty',bars,el('div','row between',el('span','',t('easyStart')),el('span','',t('expertFinish'))))
}

function celebrate(ctx,box) {
  ctx.audio.play('fanfare')
  if(ctx.reduced()) return
  const confetti=el('div','summit-confetti')
  confetti.setAttribute('aria-hidden','true')
  for(let i=0;i<28;i++) {
    const piece=el('i')
    piece.style.left=(3+i*3.45)+'%'
    piece.style.animationDelay=(i*137%560)+'ms'
    piece.style.setProperty('--drift',((i%7)-3)*15+'px')
    confetti.append(piece)
  }
  box.append(confetti)
  setTimeout(()=>confetti.remove(),2600)
}

export function gameHome(ctx) {
  if(ctx.data.run) return play(ctx)
  const left=remaining(ctx.data,Date.now())
  const daily=button(t('daily'),()=>ctx.change(data=>launch(data,ctx.daily,'daily',Date.now()),()=>{
    ctx.audio.play('start')
    ctx.draw()
  }),'primary')
  daily.prepend(icon('play'))
  daily.disabled=!left
  const guide=el('details','guide',el('summary','',t('guide')),el('p','',t('quizRules')))
  const panel=el('div','base panel',el('span','kicker',icon('flag'),t('dailyQuiz')),
    el('h1','',t('climb')),el('p','',t('topicIntro')),
    el('div','row facts',el('span','',icon('question'),t('rounds',{n:cfg.dailyRounds})),
      el('span','',icon('clock'),t('sprint',{n:cfg.answer/1000})),el('span','',icon('zap'),t('perAnswer'))),
    difficulty(),el('div','row options',daily),
    el('small','',left?t('remaining',{n:left,max:cfg.tries}):t('reset')),
    el('small','refresh-note',icon('clock'),t('questionReset')),guide)
  if(!ctx.pack.reviewed) panel.append(el('small','pack-note',t('packLabel')))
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
    const dialog=el('dialog','panel',el('p','',t(ctx.data.run.mode==='daily'?'quit':'quitPractice')),el('div','row',cancel,exit))
    dialog.onclose=()=>{dialog.remove();dock.querySelector('input')?.focus()}
    box.append(dialog)
    dialog.showModal()
  })
  box.append(hud,el('div','row utility',ctx.volume(),leave),card,dock)
  let token='',lastWarning=0,ring,waiting=false,delayScore=false
  function quizCard(r,q,row) {
    const timed=r.mode==='daily'
    const chain=r.results.length-1-r.results.findLastIndex(item=>item.status!=='hit')
    const streak=chain>=2?el('span','tag combo',icon('flame'),t('combo',{n:chain})):null
    const title=el('div','row quiz-title',el('span','tag',t(q.topic)),streak)
    const choose=(value)=>{
      if(waiting) return
      waiting=true
      let ended
      ctx.change(data=>{
        const live=data.run
        if(live?.start!==r.start || live.phase!==r.phase || live.results.length!==r.results.length) return data
        const now=Date.now()
        const run=row?nextQuestion(live,now):submit(live,ctx.all,value,now).run
        if(run.phase==='done') {
          ended=run
          return finish(data,run)
        }
        return {...data,run}
      },()=>{
        waiting=false
        if(!ctx.current(box)) return
        if(ended) ctx.report(ended)
        else update()
      })
    }
    if(!row) {
      if(timed) {
        ring=el('strong','timer')
        title.append(ring)
      } else title.append(el('small','',t('relaxed')))
      card.replaceChildren(title,el('h1','',q.prompt))
      const answers=choiceOrder(q,r).map((choice,i)=>button(
        el('span','choice-inner',el('b','',String.fromCharCode(65+i)),el('span','',choice)),
        ()=>choose(choice),'quiz-choice'))
      dock.append(el('div','quiz-choices',...answers))
      ctx.say(q.prompt)
      return
    }
    const result=row.tier?t('correct')+' +'+tier(row.tier).points:t(row.status==='wrong'?'wrong':row.status==='skip'?'skipLabel':'timeout')
    if(r.phase==='climb') {
      ctx.audio.play(row.tier?'submit':'reject')
      card.replaceChildren(el('h1','',result))
      ctx.say(result)
      return
    }
    const answer=q.answers[0]
    const next=button(t(r.results.length===r.ids.length?'seeScore':'nextQuiz'),()=>choose(null),'primary')
    next.append(icon('arrow'))
    title.append(el('strong',row.tier?'strong':'weak',result))
    card.replaceChildren(title,el('p','quiz-recap',q.prompt))
    if(!row.tier) card.append(el('small','',t('rightAnswer')))
    card.append(el('h1','',answer.text),el('p','',answer.note))
    const won=reachedSummit(r)
    if(won) {
      card.prepend(el('strong','summit-win',icon('trophy'),t('summitWin')))
      celebrate(ctx,box)
    }
    dock.append(next)
    ctx.say([won?t('summitWin'):result+'.',answer.text+'.',answer.note].join(' '))
  }
  function show(r,q,row) {
    ctx.escape=()=>leave.click()
    const phase=r.phase,asking=phase==='answer',moving=phase==='climb'
    const current=r.results.length+Number(!row)
    round.textContent=t('round',{n:current,max:r.ids.length})
    const headline=el('h1','',q.prompt)
    const type=el('span','kicker',t(q.topic))
    card.replaceChildren(type,headline)
    card.className='prompt panel '+phase
    status.textContent=''
    status.className='status'
    dock.replaceChildren()
    ring=null
    lastWarning=0
    if(q.choices) {
      box.classList.add('quiz-game')
      delayScore=false
      quizCard(r,q,row)
      return
    }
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
    const mark=r.phase+'/'+r.until+'/'+r.results.length
    if(mark!==token) {
      token=mark
      show(r,question,row)
    }
    const total=summary(r)
    const duration=moving?(isQuiz(r)?quizMoveMs:climbTime(row.tier)):cfg[r.phase]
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
    land.update((ctx.reduced()?total.score:score)*cfg.meters,moving?(row.tier==='correct'?'ridge':row.tier??'slip'):r.phase,f)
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
