import cfg from '../config/theme.json' with {type:'json'}
import { match, misconception } from './match.js'

export const token = run => run && run.id + ':' + run.results.length + ':' + run.phase
export const correct = result => ['first','recovered'].includes(result?.status)
export const current = run => run.ids[run.results.length - Number(run.phase === 'feedback')]

function finishRound(run, status, at) {
  run.results.push({ status, misses:run.misses, mistake:run.mistake })
  run.misses = 0
  run.mistake = null
  run.phase = 'feedback'
  run.until = at + cfg.feedback
}

// Always step from the previous deadline, even after a reload or suspended tab.
export function advance(state, now) {
  const run = state.run
  while (run && now >= run.until) {
    if (run.phase === 'preview') {
      run.phase = 'answer'
      run.until += cfg.answer
    } else if (run.phase === 'answer') {
      finishRound(run,run.misses ? 'timeout' : 'blank',run.until)
    } else if (run.results.length === run.ids.length) {
      // Retain streaks beyond the ten reports kept in the logbook.
      state.days[run.day].completed = true
      state.history = [run,...state.history].slice(0,cfg.history)
      state.run = null
      return
    } else {
      run.phase = 'preview'
      run.until += cfg.preview
    }
  }
}

export function answer(state, lookup, now, expected, text, confirmed = false) {
  advance(state,now)
  const run = state.run
  if (run?.phase !== 'answer' || token(run) !== expected) return
  if (text === null) {
    finishRound(run,'skip',now)
    return 'skip'
  }
  if (!text.trim()) return
  const q = lookup.get(current(run))
  const result = match(text,q)
  if (result === 'suggest' && !confirmed) return result
  if (result === 'miss') {
    run.misses++
    run.mistake = misconception(text,q)
  } else finishRound(run,run.misses ? 'recovered' : 'first',now)
  return result
}

export function score(run,lookup) {
  let points = 0, max = 0
  run.ids.forEach((id,i) => {
    const value = cfg.tiers[lookup.get(id).tier].points
    max += value
    if (correct(run.results[i])) points += value
  })
  return { points, max, altitude:points * cfg.meters, correct:run.results.filter(correct).length }
}

export function breakdown(runs,lookup,minimum=1) {
  const byTopic = new Map()
  for (const run of runs) run.results.forEach((result,i) => {
    const {topic} = lookup.get(run.ids[i])
    const row = byTopic.get(topic) ?? {topic,asked:0,hits:0,retries:0,timeouts:0}
    row.asked++
    if (correct(result)) row.hits++
    row.retries += result.misses
    if (['timeout','blank'].includes(result.status)) row.timeouts++
    row.rate = row.hits / row.asked
    byTopic.set(topic,row)
  })
  const rows = [...byTopic.values()].sort((a,b)=>b.rate-a.rate)
  const eligible = rows.filter(r=>r.asked >= minimum)
  const high = eligible[0]?.rate, low = eligible.at(-1)?.rate
  for (const r of rows) {
    r.rank = r.asked < minimum ? 'few' : eligible.length < 2 ? 'single' :
      high === low ? 'tie' : r.rate === high ? 'strong' : r.rate === low ? 'weak' : 'middle'
  }
  return rows
}
