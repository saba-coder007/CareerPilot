import cfg from '../config/theme.json' with { type: 'json' }

const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: cfg.timezone })
export const dayKey = now => calendar.format(now)
const clock = new Intl.DateTimeFormat('en-GB',{timeZone:cfg.timezone,hour:'2-digit',hourCycle:'h23'})
// Two question sets per calendar day. Tries, streaks and scores still use dayKey.
export function questionWindow(now) {
  return Date.parse(dayKey(now))/43200000 + Number(Number(clock.format(now))>=12)
}
export function resetAt(now) {
  const current = dayKey(now)
  let hi = now + 26 * 3600000
  while (hi - now > 1) {
    const mid = Math.floor((now + hi) / 2)
    if (dayKey(mid) === current) now = mid
    else hi = mid
  }
  return hi
}

export const initial = () => ({ days: {}, seen: {}, run: null, history: [], prefs: {} })
export const remaining = (state, now) => cfg.tries - (state.days[dayKey(now)]?.used ?? 0)

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

// A concept keeps its place in the rotation even when the wording changes.
function poolsFor(bank) {
  const pools = new Map()
  const concepts = new Set()
  for (const item of bank) {
    if (concepts.has(item.concept)) continue
    concepts.add(item.concept)
    if (!pools.has(item.topic)) pools.set(item.topic, [])
    pools.get(item.topic).push(item)
  }
  if (pools.size !== cfg.tries || [...pools.values()].some(p => p.length < cfg.rounds)) {
    throw new Error('shortBank')
  }
  return pools
}

export function begin(state, bank, now, random = Math.random) {
  if (state.run || !remaining(state, now)) return
  const pools = poolsFor(bank)
  const day = dayKey(now)
  const plan = state.days[day] ?? { used: 0, order: shuffle([...pools.keys()], random) }
  const chosen = []
  const age = q => state.seen[q.concept] ?? ''
  // The topic in front gets three slots. The following two each get two.
  for (const [offset, count] of [3, 2, 2].entries()) {
    const topic = plan.order[(plan.used + offset) % plan.order.length]
    const pool = shuffle(pools.get(topic).filter(q => age(q) !== day), random)
    const tiers = new Set()
    for (let i = 0; i < count; i++) {
      if (!pool.length) throw new Error('shortBank')
      pool.sort((a,b) => age(a).localeCompare(age(b)) ||
        Number(tiers.has(a.tier)) - Number(tiers.has(b.tier)))
      const q = pool.shift()
      tiers.add(q.tier)
      chosen.push(q)
    }
  }
  // Commit only after selection succeeds.
  plan.used++
  state.days[day] = plan
  for (const item of chosen) state.seen[item.concept] = day
  state.run = {
    id: day + '/' + plan.used, day, ids: shuffle(chosen, random).map(q => q.id),
    phase: 'preview', until: now + cfg.preview, results: [], misses: 0, mistake: null
  }
}
