import cfg from '../config/theme.json' with {type:'json'}
const options=cfg.audio
export function sound(muted) {
  let ctx
  function unlock() {
    if (muted() || !window.AudioContext) return
    try {
      ctx ??= new AudioContext()
      if (ctx.state==='suspended') ctx.resume().catch(()=>{})
    } catch { /* The visual cues remain available. */ }
  }
  function play(name) {
    if(!ctx || muted()) return
    const tier=cfg.tiers.find(t=>t.id===name)
    const notes=tier?[tier.tone,tier.tone*1.25,tier.tone*1.5]:options[name]
    notes.forEach((hz,i)=>{
      const voice=ctx.createOscillator(), gain=ctx.createGain()
      const start=ctx.currentTime+i*options.gap
      voice.type=name==='reject'?'triangle':'sine'
      voice.frequency.value=hz
      gain.gain.setValueAtTime(0,start)
      gain.gain.linearRampToValueAtTime(options.volume,start+.012)
      gain.gain.exponentialRampToValueAtTime(.0001,start+options.note*2)
      voice.connect(gain).connect(ctx.destination)
      voice.start(start)
      voice.stop(start+options.note*2)
    })
  }
  return {unlock,play}
}
