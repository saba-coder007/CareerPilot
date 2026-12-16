import {button,cfg,el,icon,link,meters,t} from './elements.js'
import {personalizedPool,rankings,skillRows,readScore} from '../engine/insights.js'
import {dayKey} from '../engine/daily.js'
import {launch} from '../engine/expedition.js'
import {scoreMountains} from './scene.js'

// Interview Climb practice and leaderboards. Skill Insights (insights.js) does not use these:
// the climb only reads the target role and the CV skills to pick drills.

const target=ctx=>ctx.role??ctx.review?.roles[0]?.key??'backend_developer'
const analyze=(ctx,data)=>skillRows(ctx.all,data.history,ctx.review?.skills??[],ctx.leetcode?.counts??{},
  target(ctx),ctx.requirements?.[target(ctx)])

export function practiceButton(ctx) {
  if(ctx.data.run) return link('climb','primary',t('resume'),icon('arrow'))
  const play=button(t('adaptive'),()=>ctx.change(data=>{
    if(data.run) return data
    const pool=personalizedPool(ctx.drills,analyze(ctx,data),data.seen)
    return launch(data,pool,'drill',Date.now())
  },()=>{
    ctx.audio.play('start')
    if(location.hash==='#climb') ctx.draw()
    else location.hash='climb'
  }),'primary')
  play.prepend(icon('play'))
  return play
}

function friendEntries(ctx,box,refresh) {
  const day=dayKey(Date.now())
  if(ctx.friends?.day!==day) ctx.friends={day,entries:new Map()}
  const entries=ctx.friends.entries
  const name=el('input','entry')
  name.maxLength=24
  name.placeholder=t('nickname')
  name.setAttribute('aria-label',name.placeholder)
  const code=el('textarea','entry')
  code.maxLength=600
  code.rows=2
  code.placeholder=t('pasteScore')
  code.setAttribute('aria-label',code.placeholder)
  const error=el('small','warning')
  error.setAttribute('role','alert')
  const form=el('form','row wrap friend-form',name,code,el('button','primary',t('addScore')))
  form.onsubmit=e=>{
    e.preventDefault()
    const score=readScore(code.value,ctx.pack.id,day)
    const alias=name.value.trim()
    if(score===null || !alias || alias.toLowerCase()===t('you').toLowerCase()) {
      error.textContent=t('wrongCode')
      return
    }
    entries.set(alias,Math.max(score,entries.get(alias)??0))
    refresh()
  }
  box.append(el('p','',t('friendHelp')),form,error)
  const list=Array.from(entries,([name,score])=>({name,score}))
  const own=ctx.data.days[day]
  if(own?.completed) list.push({name:t('you'),score:own.best})
  return list.sort((a,b)=>b.score-a.score)
}

export function leaderboard(ctx) {
  const best=rankings(ctx.data,'daily')[0]
  const record=el('section','panel mountain-card summit-record',scoreMountains(),
    el('h2','',icon('flag'),t('highestClimb')),
    el('strong','big',meters((best?.score??0)*cfg.meters)),
    el('small','',best?best.score+' '+t('points')+' · '+best.day:t('noScores')))
  const box=el('section','panel rank-list')
  const controls=el('div','row wrap rank-tabs')
  function show(mode) {
    for(const tab of controls.children) tab.setAttribute('aria-pressed',String(tab.dataset.mode===mode))
    box.replaceChildren()
    const list=mode==='friends'?friendEntries(ctx,box,()=>show(mode)):rankings(ctx.data,mode)
    if(mode!=='friends') box.append(el('p','',t(mode==='daily'?'rankDays':'rankRecent')))
    if(!list.length) {
      box.append(el('div','rank-empty',icon('trophy'),el('h2','',t('noScores')),link('climb','primary',t('climb'),icon('arrow'))))
      return
    }
    let rank=0
    list.forEach(({day,score,run,name},i)=>{
      if(!i || list[i-1].score!==score) rank=i+1
      const row=el('div','rank-row',el('span','rank-number','#'+rank),el('strong','',name??day),
        el('span','',meters(score*cfg.meters)),el('strong','',score+' '+t('points')))
      if(run) row.append(button(t('viewReport'),()=>ctx.report(run),'link'))
      if(name && ctx.friends.entries.has(name)) row.append(button(t('removeFriend'),()=>{
        ctx.friends.entries.delete(name)
        show(mode)
      },'link'))
      box.append(row)
    })
  }
  for(const mode of ['daily','drill','friends']) {
    const tab=button(t(mode),()=>show(mode),'light')
    tab.dataset.mode=mode
    controls.append(tab)
  }
  show('daily')
  return el('div','reading insight-page',el('div','row between wrap',el('h1','',t('leaderboard')),link('history','link',icon('book'),t('history'))),
    record,el('p','',t('localBoard')),controls,box)
}
