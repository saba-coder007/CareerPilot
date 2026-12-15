import cfg from '../config/theme.json' with {type:'json'}

export function points(id) {
  if (id === null) return 0
  const tier = cfg.tiers.find(t=>t.id===id)
  if (!tier) throw new RangeError('tier')
  return tier.points
}

export function totals(tiers) {
  if (tiers.length > cfg.rounds) throw new RangeError('rounds')
  const score = tiers.reduce((sum,id)=>sum+points(id),0)
  const max = cfg.rounds * Math.max(...cfg.tiers.map(t=>t.points))
  return {score,altitude:score*cfg.meters,max}
}

export function ease(fraction) {
  const t = Math.min(1,Math.max(0,fraction))
  return t*t*(3-2*t)
}

export function climbTime(id) {
  return id === null ? cfg.slip : cfg.tiers.find(t=>t.id===id).climb
}
