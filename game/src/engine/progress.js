import { dayKey, remaining } from './daily.js'

const dayMs = 86400000

export function progress(data, now) {
  const today = dayKey(now)
  const midnight = Date.parse(today)
  const days = data?.days ?? {}
  const completed = new Set([
    ...Object.keys(days).filter(date=>days[date]?.completed),
    ...(data?.history ?? []).map(run=>run.day)
  ])
  let previous, count = 0, best = 0
  for (const date of [...completed].sort()) {
    const ms = Date.parse(date)
    count = previous === ms - dayMs ? count + 1 : 1
    previous = ms
    best = Math.max(best,count)
  }
  return {
    active: Boolean(data?.run),
    remaining: remaining({days},now),
    streak: previous >= midnight - dayMs ? count : 0,
    best,
    week: Array.from({length:7},(_,index)=>{
      const date = new Date(midnight + (index - 6) * dayMs)
      return {
        name: date.toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'}),
        done: completed.has(date.toISOString().slice(0,10))
      }
    })
  }
}
