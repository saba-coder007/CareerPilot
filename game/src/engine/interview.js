export function setup(role) {
  return {phase:'setup',role:role??'',kind:'mixed',count:5,timed:false}
}

export function ready(state) {
  return state.phase==='setup' && Boolean(state.role) && ['mixed','hr','tech'].includes(state.kind)
    && [3,5].includes(state.count) && typeof state.timed==='boolean'
}
