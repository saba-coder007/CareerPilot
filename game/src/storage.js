import { initial } from './engine/daily.js'
import cfg from './config/theme.json' with {type:'json'}

export const key = 'cp:climb:v1'
export function readProgressData() {
  try { return JSON.parse(localStorage.getItem(key)) }
  catch { return null }
}
const isObject = x => x && typeof x === 'object' && !Array.isArray(x)
function valid(data, lookup) {
  function validRun(run) {
    return typeof run.id === 'string' && typeof run.day === 'string' &&
      Array.isArray(run.ids) && run.ids.length === cfg.rounds && run.ids.every(id=>lookup.has(id)) &&
      Number.isFinite(run.until) && ['preview','answer','feedback'].includes(run.phase) &&
      Array.isArray(run.results) && run.results.length <= cfg.rounds &&
      (run.phase === 'feedback' ? run.results.length > 0 : run.results.length < cfg.rounds) &&
      run.results.every(r=>['first','recovered','blank','timeout','skip'].includes(r.status) && Number.isInteger(r.misses))
  }
  return isObject(data) && isObject(data.days) && isObject(data.prefs) && isObject(data.seen) &&
    Object.values(data.seen).every(v=>typeof v==='string') &&
    Object.values(data.days).every(d=>Number.isInteger(d.used) && d.used >= 0 && d.used <= cfg.tries &&
      Array.isArray(d.order) && cfg.topics.every(t=>d.order.includes(t))) &&
    (!data.run || validRun(data.run)) && Array.isArray(data.history) &&
    data.history.every(run=>validRun(run) && run.results.length===cfg.rounds)
}

// Keep a current in-memory snapshot if browser storage stops accepting writes.
export function createStore(lookup, environment = globalThis) {
  let memory = initial(), disabled = false, damaged = false
  function read() {
    if (!disabled) {
      try {
        const value = environment.localStorage.getItem(key)
        if (value === null) memory = initial()
        else {
          const parsed = JSON.parse(value)
          if (!valid(parsed,lookup)) throw new SyntaxError()
          memory = parsed
        }
      } catch (error) {
        disabled = true
        damaged = error instanceof SyntaxError || error instanceof TypeError
      }
    }
    return structuredClone(memory)
  }
  function change(fn) {
    const transaction = () => {
      const state = read()
      const value = fn(state)
      if (!disabled) {
        try { environment.localStorage.setItem(key,JSON.stringify(state)) }
        catch { disabled = true }
      }
      memory = state
      return {state,value}
    }
    const locks = environment.navigator?.locks
    return locks ? locks.request(key,transaction) : Promise.resolve(transaction())
  }
  return { read, change, warning:()=>damaged ? 'damaged' : disabled ? 'temporary' : '' }
}
