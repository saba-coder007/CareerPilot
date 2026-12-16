import {button,cfg,el,icon,link,meters,t} from './elements.js'
import {roleList,roadmap} from '../engine/api.js'
import {category,leetTopics,personalizedPool,rankings,skillRows,readScore} from '../engine/insights.js'
import {dayKey} from '../engine/daily.js'
import {launch} from '../engine/expedition.js'
import {scoreMountains} from './scene.js'

const target=ctx=>ctx.role??ctx.review?.roles[0]?.key??'backend_developer'
const analyze=(ctx,data)=>skillRows(ctx.all,data.history,ctx.review?.skills??[],ctx.leetcode?.counts??{},
  target(ctx),ctx.requirements?.[target(ctx)])

function practiceButton(ctx) {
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

function editCounts(ctx) {
  const dialog=el('dialog','panel stats-editor')
  const handle=el('input','entry')
  handle.placeholder='username'
  handle.maxLength=32
  handle.value=ctx.leetcode?.handle??''
  const inputs=leetTopics.map(key=>{
    const input=el('input','entry')
    input.type='number'
    input.min=0
    input.max=99999
    input.placeholder='–'
    input.value=ctx.leetcode?.sample?'':ctx.leetcode?.counts[key]??''
    return input
  })
  const clear=button(t('removeStats'),()=>save(null),'link')
  function save(value) {
    ctx.leetcode=value
    dialog.close()
    ctx.draw()
  }
  const form=el('form','',el('div','row between',el('h2','','LeetCode'),button(t('cancel'),()=>dialog.close(),'link')),
    el('p','',t('manualInfo')),el('label','field',t('handle'),handle),el('div','count-fields',...inputs.map((n,i)=>el('label','field',t(leetTopics[i]),n))),
    el('div','row between wrap',el('button','primary',t('saveStats')),ctx.leetcode?clear:null))
  form.onsubmit=e=>{
    e.preventDefault()
    const counts={}
    inputs.forEach((n,i)=>{if(n.value!=='') counts[leetTopics[i]]=n.valueAsNumber})
    save(Object.keys(counts).length?{counts,handle:handle.value.trim()}:null)
  }
  dialog.append(form)
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}

function statsSource(ctx) {
  const stats=ctx.leetcode
  const sample=button(t('sampleStats'),()=>{
    ctx.leetcode={sample:true,counts:{arrays:52,strings:39,hashes:22,trees:9,graphs:4,dp:2}}
    ctx.draw()
  },'link')
  return el('section','panel insight-source',el('h2','',icon('codeMark'),'LeetCode',
    stats?.sample?el('span','tag',t('demo')):null),
    el('p','',stats?.handle?'@'+stats.handle+' · ':'',stats?t('countsLoaded',{n:Object.keys(stats.counts).length}):t('statsHint')),
    el('div','row wrap',button(t(stats?'editStats':'addStats'),()=>editCounts(ctx),'link'),!stats?sample:null))
}

function skillTable(ctx,rows) {
  const table=el('section','panel insights-table',el('h2','',icon('insights'),t('topics')),
    el('p','',t('measureHint')),el('div','skill-row skill-head',...['skillName','cvMention','lcSolved','gameRate','planAction'].map(key=>el('small','',t(key)))))
  for(const row of rows) {
    const {key,band,rate,attempts,delta}=row
    const meter=el('div','road-bar',el('span'))
    meter.firstChild.style.setProperty('--done',(rate??0)/100)
    const label=ctx.review?t(row.mentioned?'listed':'notListed'):'–'
    const score=el('div','skill-score',rate===null?el('small','',t('untested')):
      el('div','row wrap',el('strong','',rate+'%'),el('small','',attempts.filter(Boolean).length+'/'+attempts.length),
        delta!==null?el('small','',t('changePP',{n:(delta>0?'+':'')+delta})):null),meter)
    const solved=row.solved===null?'–':row.solved+(ctx.leetcode?.sample?' *':'')
    table.append(el('div','skill-row '+band,el('strong','',t(key),row.required?el('small','role-match',t('roleSkill')):null),
      el('span','signal',el('small','mobile-key','CV · '),label),
      el('span','signal',el('small','mobile-key','LeetCode · '),solved),
      score,el('span','tag',t(band==='untested'?'diagnose':band))))
  }
  if(ctx.leetcode?.sample) table.append(el('small','',t('sampleNote')))
  return table
}

async function fillPlan(ctx,box,select,refresh) {
  try {
    const roles=await roleList(document.documentElement.lang)
    if(!ctx.current(box)) return
    for(const r of roles) select.add(new Option(r.label,r.key))
    select.value=target(ctx)
    select.disabled=false
    const role=target(ctx)
    const plan=await roadmap(role,ctx.review?.skills??[])
    if(!ctx.current(box)) return
    ctx.requirements??={}
    ctx.requirements[role]=[...plan.have,...plan.to_learn].map(step=>step.skill)
    refresh()
    const list=el('div','study-links')
    for(const step of plan.to_learn) {
      const a=el('a','row between',el('span','',el('strong','',step.name),el('small','',step.title)),icon('arrow'))
      a.href=step.url
      a.target='_blank'
      a.rel='noopener noreferrer'
      list.append(a)
    }
    box.replaceChildren(el('h2','',icon('book'),t('roadTitle')),
      el('p','',ctx.review?t('roadProgress',{role:select.selectedOptions[0].text,have:plan.have.length,total:plan.total}):t('noEvidence')),
      el('div','row wrap',...plan.have.map(step=>el('span','tag',icon('tick'),step.name))),
      plan.to_learn.length?el('strong','',t('roadNext')):el('p','',t('roadDone')),list)
  } catch {
    if(ctx.current(box)) box.replaceChildren(el('p','',t('aiOffline')))
  }
}

export function insights(ctx) {
  const select=el('select')
  select.disabled=true
  select.setAttribute('aria-label',t('targetRole'))
  select.onchange=()=>{ctx.role=select.value;ctx.draw()}
  const plan=el('section','panel insight-plan',el('p','',t('loading')))
  const cv=el('section','panel insight-source',el('h2','',icon('cv'),t('yourCV')),
    el('p','',ctx.review?t('reviewSkills',{n:ctx.review.skills.length}):t('cvHint')),
    link('cv','link',t(ctx.review?'viewReport':'cvUpload'),icon('arrow')))
  const heading=el('div','row between wrap insight-title',el('h1','',t('insights')),
    el('label','row wrap',t('targetRole'),select))
  const page=el('div','reading wide insight-page')
  function refresh() {
    const rows=analyze(ctx,ctx.data)
    page.replaceChildren(heading,nextPractice(ctx,rows),el('div','insight-sources',cv,statsSource(ctx)),
      el('div','insight-body',skillTable(ctx,rows),plan))
  }
  refresh()
  fillPlan(ctx,plan,select,refresh)
  return page
}

function nextPractice(ctx,rows) {
  const first=rows.find(r=>r.band==='focus' && r.drills)??rows.find(r=>r.drills)
  const drill=ctx.drills.find(q=>category(q)===first.key && !ctx.data.seen[q.id])??
    ctx.drills.find(q=>category(q)===first.key)
  const reason=first.band==='focus'?(first.mentioned?'verifyClaim':'weakReason'):
    first.rate!==null?'steadyReason':first.mentioned?'checkClaim':first.solved!==null?'solveReason':'diagnosticReason'
  return el('section','panel focus-plan',el('div','',el('span','kicker',icon('climb'),t('nextPractice')),
    el('h2','',t(first.key)),el('p','',t(reason,{n:first.solved})),
    el('p','',el('strong','',t('exercise')+' '),drill.exercise)),
    el('div','practice-action',practiceButton(ctx),el('small','',t('mixHint'))))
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
