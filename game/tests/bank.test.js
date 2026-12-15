import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import cfg from '../src/config/theme.json' with {type:'json'}
import { validate } from '../src/engine/bank.js'
import { match, misconception } from '../src/engine/match.js'
import { initial, begin } from '../src/engine/daily.js'
import { answer, token, advance, score } from '../src/engine/play.js'

const packs = cfg.topics.map(name=>JSON.parse(readFileSync(new URL('../questions/'+name+'.json',import.meta.url))))
const bank = validate(packs)
const lookup = new Map(bank.map(q=>[q.id,q]))

test('five balanced banks with distinct concepts, exact answers and accepted aliases',()=>{
  assert.equal(new Set(bank.map(q=>q.concept)).size,bank.length)
  for (const topic of cfg.topics) {
    const questions = bank.filter(q=>q.topic===topic)
    assert.ok(questions.length >= 105)
    assert.equal(new Set(questions.map(q=>q.tier)).size,5)
  }
  for (const q of bank) {
    assert.ok(q.prompt.length <= 120)
    for (const a of [q.answer,...q.aliases]) assert.equal(match(a,q),'exact',q.id + ' ' + a)
    for (const [i,m] of (q.mistakes ?? []).entries()) {
      assert.equal(match(m.guess,q),'miss',q.id)
      assert.equal(misconception(m.guess,q),i)
    }
  }
  assert.throws(()=>validate([...packs,packs[0]]),/badBank/)
  assert.throws(()=>validate(packs.slice(1)),/shortBank/)
  assert.throws(()=>validate([{reviewed:false,questions:[{}]}]),/badBank/)
})

test('75 complete runs without repetition, sixth run blocked, rotation restarts oldest first',()=>{
  const seen = new Set(), firstDay = new Set()
  let s=initial()
  for (let day=0;day<16;day++) {
    let now=Date.UTC(2026,11,15+day)
    for(let n=0;n<5;n++) {
      begin(s,bank,now)
      const run=s.run
      assert.equal(run.ids.length,7)
      for (const id of run.ids) {
        if(day===0) firstDay.add(id)
        if(day<15) assert.ok(!seen.has(id))
        else assert.ok(firstDay.has(id))
        seen.add(id)
        advance(s,now+=cfg.preview)
        answer(s,lookup,now+=500,token(run),lookup.get(id).answer)
        advance(s,now+=cfg.feedback)
      }
      assert.equal(s.run,null)
      assert.equal(score(s.history[0],lookup).correct,7)
      s=JSON.parse(JSON.stringify(s))
    }
    begin(s,bank,now)
    assert.equal(s.run,null)
  }
  assert.equal(seen.size,525)
  assert.equal(s.history.length,10)
})
