import test from 'node:test'
import assert from 'node:assert/strict'
import {setup,ready} from '../src/engine/interview.js'

test('setup reuses the target role and validates the available choices',()=>{
  assert.equal(ready(setup()),false)
  const s=setup('developer')
  assert.deepEqual(s,{phase:'setup',role:'developer',kind:'mixed',count:5,timed:false})
  assert.ok(ready(s))
  for(const kind of ['tech','hr']) assert.ok(ready({...s,kind,count:3,timed:true}))
  for(const change of [{phase:'asking'},{kind:'other'},{count:4},{timed:1}])
    assert.equal(ready({...s,...change}),false)
})
