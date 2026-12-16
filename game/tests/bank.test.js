import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import cfg from '../src/config/theme.json' with {type:'json'}
import { validate } from '../src/engine/bank.js'
import { match, misconception } from '../src/engine/match.js'
import { initial, begin } from '../src/engine/daily.js'
import {launch,goodSave,tick,finish,submit,summary} from '../src/engine/expedition.js'
import { answer, token, advance, score } from '../src/engine/play.js'

const packs = cfg.topics.map(name=>JSON.parse(readFileSync(new URL('../questions/'+name+'.json',import.meta.url))))
const bank = validate(packs)
const lookup = new Map(bank.map(q=>[q.id,q]))

const shortAnswers=bank.map(q=>({...q,drill:true,answers:[{text:q.answer,aliases:q.aliases,tier:cfg.tiers[q.tier].id}]}))
const noon=Date.parse('2026-12-16T12:00:00+04:00')
test('a perfect topic climb reaches the summit and can be restored',()=>{
  const state=launch(initial(),shortAnswers,'daily',noon)
  let run=state.run
  for(const id of run.ids) {
    run=tick(run,run.until)
    run=submit(run,shortAnswers,lookup.get(id).answer,run.until-1).run
    run=tick(run,run.until)
    run=tick(run,run.until)
  }
  assert.equal(summary(run).score,summary(run).max)
  assert.ok(goodSave(finish(state,run),shortAnswers))
})
test('daily topics rotate at Tbilisi noon and midnight without changing active runs or adding attempts',()=>{
  const start=(state,time)=>launch(state,shortAnswers,'daily',time)
  const morning=start(initial(),noon-1)
  assert.deepEqual(morning.run.ids,start(initial(),noon-43200000).run.ids)
  assert.equal(start(morning,noon),morning)
  const completed=finish(morning,tick(morning.run,noon+400000))
  const afternoon=start(completed,noon+400001)
  assert.equal(afternoon.days['2026-12-16'].used,2)
  assert.equal(afternoon.days['2026-12-16'].completed,true)
  assert.ok(goodSave(afternoon,shortAnswers))
  assert.deepEqual(afternoon.run.ids,start(initial(),noon).run.ids)
  assert.deepEqual(afternoon.run.ids,start(initial(),noon+43200000-1).run.ids)
  const tomorrow=start({...afternoon,run:null},noon+43200000)
  assert.equal(tomorrow.days['2026-12-17'].used,1)
  assert.equal(new Set([...morning.run.ids,...afternoon.run.ids,...tomorrow.run.ids]).size,21)
})

test('all topic combinations give seven distinct questions from exactly the chosen topics',()=>{
  for(let mask=1;mask<2**cfg.topics.length;mask++) {
    const topics=cfg.topics.filter((_,i)=>mask & (1<<i))
    const pool=shortAnswers.filter(q=>topics.includes(q.topic))
    for(const mode of ['daily','practice']) {
      const state=launch(initial(),pool,mode,noon)
      const ids=state.run.ids
      assert.equal(new Set(ids).size,7)
      assert.deepEqual(new Set(ids.map(id=>lookup.get(id).topic)),new Set(topics))
      assert.ok(goodSave(state,shortAnswers))
      if(mode==='practice') assert.deepEqual(state.days,{})
      const next=launch({...state,run:null},pool,mode,noon+43200000)
      assert.equal(new Set([...ids,...next.run.ids]).size,14)
    }
  }
})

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
