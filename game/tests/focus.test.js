import test from 'node:test'
import assert from 'node:assert/strict'
import { ROLE_TOPICS, focusTopics, focusDrills } from '../src/engine/focus.js'
import cfg from '../src/config/theme.json' with {type:'json'}

const drills=[{id:'a',topic:'sql'},{id:'b',topic:'web'},{id:'c',topic:'ml'},{id:'d',topic:'code'}]

test('every role maps only to real game topics',()=>{
  for(const topics of Object.values(ROLE_TOPICS)) for(const topic of topics) assert.ok(cfg.topics.includes(topic),topic)
})
test('topics follow the roles in order without repeats',()=>{
  assert.deepEqual(focusTopics(['data_analyst','python_developer']),['sql','ml','code','algo'])
})
test('drills are filtered for the CV roles',()=>{
  assert.deepEqual(focusDrills(drills,['frontend_developer']).map(q=>q.id),['b','d'])
})
test('no CV or unknown roles keeps every drill',()=>{
  assert.equal(focusDrills(drills,[]),drills)
  assert.equal(focusDrills(drills,['astronaut']),drills)
})
