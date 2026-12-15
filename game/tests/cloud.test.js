import test from 'node:test'
import assert from 'node:assert/strict'
import { richer } from '../src/engine/cloud.js'

test('after sign-in the save with more progress wins',()=>{
  const empty={days:{},history:[]}
  const played={days:{'2026-12-15':{used:1}},history:[{id:'r1'}]}
  assert.equal(richer(empty,played),'remote')
  assert.equal(richer(played,empty),'local')
  assert.equal(richer(played,played),'local')
  assert.equal(richer(played,null),'local')
})
