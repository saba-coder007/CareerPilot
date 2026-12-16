import {cfg,t,button,el,link,icon,stat,tier,label,meters,download} from './elements.js'
import {answersFor,summary,reachedSummit} from '../engine/expedition.js'
import {scoreCode} from '../engine/insights.js'
import {scoreMountains} from './scene.js'

export function logbook(ctx) {
  const box=el('section','panel log',el('h1','',t('history')))
  for(const run of ctx.data.history) {
    const total=summary(run)
    const b=button(el('strong','',t(run.mode)),()=>ctx.report(run),'record')
    b.append(el('small','',run.day),el('b','',total.score+'/'+total.max),meters(total.altitude),icon('arrow'))
    box.append(b)
  }
  if(!ctx.data.history.length) box.append(el('p','',t('noRuns')))
  return el('div','reading',link('climb','link',icon('back'),t('back')),box)
}

// Elevations in meters, in the same order as theme.landmarks.
// https://en.wikipedia.org/wiki/Gori,_Georgia
// https://en.wikipedia.org/wiki/Mestia
// https://en.wikipedia.org/wiki/Mount_Leyli
// https://en.wikipedia.org/wiki/Tetnuldi
function chart(total) {
  const scale=total.max*cfg.meters
  const box=el('div','chart')
  for(const [key,height] of Object.entries(cfg.landmarks)) {
    const item=el('div','milestone',t(key),el('small','',meters(height)))
    item.style.bottom=100*height/scale+'%'
    box.append(item)
  }
  const mine=el('strong','marker',meters(total.altitude))
  mine.style.bottom=100*total.altitude/scale+'%'
  box.append(mine)
  return el('div','panel altitude mountain-card',scoreMountains(),el('h2','',icon('climb'),t('chart')),box)
}
function topicSummary(pairs) {
  const counts=new Map()
  for(const {q,r} of pairs) {
    const v=counts.get(q.topic)??{name:q.topic,n:0,hits:0}
    v.n++
    if(r.tier) v.hits++
    v.rate=v.hits/v.n
    counts.set(q.topic,v)
  }
  const list=[...counts.values()].sort((a,b)=>b.rate-a.rate)
  const box=el('section','topic-list',el('h2','',t('topics')))
  for(const row of list) {
    const rank=list[0].rate===list.at(-1).rate?'tied':row.rate===list[0].rate?'strong':row.rate===list.at(-1).rate?'weak':''
    box.append(el('div','row topic',el('b','',t(row.name)),
      el('span',rank,rank?t(rank):''),el('strong','',row.hits+'/'+row.n)))
  }
  return box
}
function markdown(text) {
  return String(text).replace(/[\r\n]+/g,' ').replace(/[\\<>\[\]*_`#|]/g,'\\$&')
}
export function report(ctx,run) {
  const total=summary(run)
  const pairs=run.results.map((r,i)=>({r,q:ctx.byId.get(run.ids[i])}))
  const emoji=pairs.map(({r})=>tier(r.tier)?.emoji??'⬜').join('')
  const missed=r=>t(r.status==='wrong'?'wrong':r.status==='skip'?'skipLabel':'timeout')
  const share=[t('climb')+' · '+run.day,emoji,total.score+'/'+total.max+' · '+t('points')+' · '+meters(total.altitude),scoreCode(run,ctx.pack.id)].filter(Boolean).join('\n')
  const copy=button(t('copy'),async()=>{
    try {await navigator.clipboard.writeText(share);copy.textContent=t('copied')}
    catch {
      const text=el('textarea','copy-area',share)
      text.readOnly=true
      copy.replaceWith(text)
      text.select()
    }
  })
  copy.prepend(icon('copy'))
  const intro=el('div','panel outcome',el('span','kicker',t(run.mode)+' · '+run.day),
    el('h1','',reachedSummit(run)?t('summitWin'):t('result')),el('div','row stats',stat('altitude',meters(total.altitude)),
    stat('points',total.score+'/'+total.max),stat('correct',pairs.filter(({r})=>r.tier).length+'/'+run.ids.length)),
    el('div','badges',...pairs.map(({r})=>el('span',r.tier?'tag':'tag weak',r.tier?label(r.tier):missed(r)))),
    el('div','row wrap',copy,link('climb','primary',t('back'),icon('arrow'))))
  const lines=['# '+share.replaceAll('\n','\n\n')]
  const save=button(t('export'),()=>download(lines.join('\n'),'climb-'+run.day+'.md','text/markdown'))
  save.prepend(icon('download'))
  const sheet=el('section','panel study',el('div','row between wrap',el('h2','',t('study')),save))
  pairs.forEach(({r,q},i)=>{
    const status=r.tier?label(r.tier)+' +'+tier(r.tier).points:missed(r)
    const item=el('details','review',el('summary','',el('span',r.tier?'strong':'weak',status),el('strong','',i+1+'. '+q.prompt)))
    item.open=!r.tier || r.misses>0
    const own=(r.text?t('answer')+' — '+r.text:status)+(q.choices?'':' · '+t('retries')+' '+r.misses)
    item.append(el('p','',own))
    lines.push('','## '+(i+1)+'. '+markdown(q.prompt),'',markdown(own))
    const options=answersFor(q,run.mode)
    for(const value of [...cfg.tiers,cfg.dailyTier]) {
      const answers=options.filter(a=>a.tier===value.id)
      if(!answers.length) continue
      const heading=label(value.id)+' · '+value.points
      lines.push('','### '+heading)
      item.append(el('h3','',heading))
      for(const a of answers) {
        const correct=r.text===a.text
        item.append(el('p',correct?'chosen':'',el('b','',(correct?'✓ ':'')+a.text+' — '),a.note))
        lines.push('- '+(correct?'✓ ':'')+'**'+markdown(a.text)+'** — '+markdown(a.note))
      }
    }
    sheet.append(item)
  })
  intro.append(topicSummary(pairs),el('div','row wrap',link('insights','link',icon('insights'),t('insights')),
    link('leaderboard','link',icon('trophy'),t('leaderboard'))))
  return el('div','reading',link('history','link',icon('book'),t('history')),
    el('div','report-grid',intro,chart(total)),sheet)
}
