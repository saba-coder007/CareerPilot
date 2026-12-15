import cfg from '../config/theme.json' with {type:'json'}
import { climbTime } from './scoring.js'

export function phase(name,start,tier=null) {
  if (!['preview','answer','climb','badge'].includes(name)) throw new RangeError('phase')
  const duration = name==='climb' ? climbTime(tier) : cfg[name]
  return {phase:name,until:start+duration}
}

export function countdown(until,now) {
  const ms = Math.max(0,until-now)
  return {seconds:Math.ceil(ms/1000),urgent:ms>0 && ms<=cfg.warning,expired:ms===0}
}
