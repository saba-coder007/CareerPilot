import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, begin } from '../src/engine/daily.js'
import { progress } from '../src/engine/progress.js'
import { advance } from '../src/engine/play.js'

const now = Date.parse('2026-12-15T08:00:00Z')
const day = 86400000
const bank = Array.from({length:35}, (_,i)=>({topic:i%5, id:'q'+i, concept:'c'+i, tier:0}))

test('opening CareerPilot is free, starting a run costs one, exiting early earns no streak',()=>{
  const state = initial()
  assert.equal(progress(null,now).remaining,5)
  begin(state,bank,now)
  assert.equal(progress(state,now).active,true)
  state.run = null
  assert.equal(progress(state,now).remaining,4)
  assert.equal(progress(state,now).streak,0)
})

test('streaks count distinct completed days and survive the ten-report limit',()=>{
  const state = initial()
  for (let i=0;i<11;i++) {
    const start = now + i*day
    begin(state,bank,start)
    advance(state,start+210000)
  }
  assert.equal(state.history.length,10)
  const today = now+10*day
  begin(state,bank,today+300000)
  advance(state,today+510000)
  assert.equal(progress(state,today+510000).streak,11)
  assert.equal(progress(state,today+day).streak,11)
  assert.equal(progress(state,today+2*day).streak,0)
  assert.equal(progress(state,today+2*day).best,11)
})

test('Tbilisi midnight moves the checkmark to yesterday and resets attempts',()=>{
  const state = initial()
  begin(state,bank,now)
  advance(state,now+210000)
  const midnight=Date.parse('2026-12-15T20:00:00Z')
  assert.equal(progress(state,midnight-1).week.at(-1).done,true)
  const next = progress(state,midnight)
  assert.equal(next.remaining,5)
  assert.equal(next.week.at(-2).done,true)
  assert.equal(next.week.at(-1).done,false)
})
