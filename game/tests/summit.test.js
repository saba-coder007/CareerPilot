import test from 'node:test'
import assert from 'node:assert/strict'
import { points, totals, ease, climbTime } from '../src/engine/scoring.js'
import { countdown, phase } from '../src/engine/timer.js'

test('all elevations come from the answer, including the 4900 m ceiling',()=>{
  assert.deepEqual(['valley','foothill','ridge','summit','peak',null].map(points),[10,30,60,85,100,0])
  assert.throws(()=>points('unknown'))
  assert.deepEqual(totals(Array(7).fill('peak')), {score:700, altitude:4900, max:700})
  assert.deepEqual(totals(['valley','summit',null]), {score:95, altitude:665, max:700})
  assert.throws(()=>totals(Array(8).fill('peak')))
})
test('climbs ease in and out without overshooting and harder tiers take longer',()=>{
  assert.deepEqual([-1,0,.5,1,2].map(ease),[0,0,.5,1,1])
  assert.ok(ease(.25)<.25 && ease(.75)>.75)
  assert.deepEqual(['valley','foothill','ridge','summit','peak'].map(climbTime),[2000,2500,3000,3500,4000])
})
test('absolute deadlines, warning and timeout boundaries survive suspended tabs',()=>{
  assert.deepEqual(phase('preview',100),{phase:'preview',until:3100})
  assert.deepEqual(phase('answer',100),{phase:'answer',until:25100})
  assert.equal(phase('climb',100,'peak').until,4100)
  assert.equal(phase('badge',100).until,2300)
  assert.throws(()=>phase('mystery',100))
  assert.equal(countdown(25100,22099).urgent,false)
  assert.deepEqual(countdown(25100,22100),{seconds:3,urgent:true,expired:false})
  assert.deepEqual(countdown(25100,30000),{seconds:0,urgent:false,expired:true})
})
