export function setup(role) {
  return {phase:'setup',role:role??'',level:'mixed',count:5,timed:false}
}

export function ready(state) {
  return state.phase==='setup' && Boolean(state.role) && ['mixed','basic','deep'].includes(state.level)
    && [3,5].includes(state.count) && typeof state.timed==='boolean'
}
