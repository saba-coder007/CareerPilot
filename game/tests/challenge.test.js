import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {challengeBank,dailyRoute} from '../src/engine/challenge.js'
import {initial,remaining} from '../src/engine/daily.js'
import {launch,finish,submit,summary,goodSave,nextQuestion,reachedSummit,tick,choiceOrder,restoreSave} from '../src/engine/expedition.js'
import {scoreCode,readScore} from '../src/engine/insights.js'
import cfg from '../src/config/theme.json' with {type:'json'}
import en from '../src/i18n/en.json' with {type:'json'}
import ka from '../src/i18n/ka.json' with {type:'json'}

const bank=challengeBank(cfg.topics.flatMap(topic=>{
  const file=new URL('../questions/'+topic+'.json',import.meta.url)
  return JSON.parse(readFileSync(file)).questions.map(q=>({
    id:'drill-'+q.id,prompt:q.prompt,answers:[{text:q.answer,note:q.note}]
  }))
}))
const byId=new Map(bank.map(q=>[q.id,q]))
const noon=Date.parse('2026-12-16T12:00:00+04:00')

test('each daily card has four distinct options, a key and a short explanation',()=>{
  assert.equal(bank.length,byId.size)
  assert.ok(bank.length>=400)
  for(const q of bank) {
    const options=choiceOrder(q,{start:noon})
    assert.equal(options.length,4,q.id)
    assert.equal(new Set(options.map(o=>o.trim().toLowerCase())).size,4,q.id)
    assert.ok(options.every(Boolean) && options.includes(q.answers[0].text),q.id)
    assert.ok(q.answers[0].note && q.answers[0].note.split(/[.!?] +/).length<=2,q.id)
    assert.ok(en[q.topic] && ka[q.topic],q.topic)
  }
})

test('one question per level, stable within 12 hours and fresh at noon and midnight',()=>{
  const morning=dailyRoute(bank,noon-1)
  assert.deepEqual(morning,dailyRoute(bank,noon-43200000))
  const seen=new Set()
  let previous=morning
  for(let window=0;window<100;window++) {
    const ids=dailyRoute(bank,noon+43200000*window)
    assert.equal(new Set([...ids,...previous]).size,28)
    assert.deepEqual(ids.map(id=>byId.get(id).level),Array.from({length:14},(_,i)=>i+1))
    ids.forEach(id=>seen.add(id))
    previous=ids
  }
  assert.equal(seen.size,bank.length)
})

for(const mistake of ['none','wrong','timeout']) {
  test('complete daily climb with '+mistake+' and verify score, summit, history and sharing',()=>{
    const state=launch(initial(),bank,'daily',noon)
    let r=state.run,now=noon
    const perfect=mistake==='none'
    assert.equal(remaining(state,noon),4)
    for(const [i,id] of r.ids.entries()) {
      const q=byId.get(id)
      const miss=i===5 && !perfect
      assert.equal(reachedSummit(r),false)
      r=miss && mistake==='timeout'?tick(r,r.until):submit(r,bank,q.choices[miss?1:0],now+100).run
      assert.equal(r.results.at(-1).status,miss?mistake:'hit')
      r=tick(r,r.until)
      assert.equal(r.phase,'badge')
      assert.ok(goodSave({...state,run:r},bank))
      assert.equal(reachedSummit(r),perfect && i===13)
      now=r.until-50
      r=nextQuestion(r,now)
    }
    assert.equal(r.phase,'done')
    const score=perfect?700:650
    assert.deepEqual(summary(r),{score,max:700,altitude:score*7})
    const saved=finish(state,r)
    assert.deepEqual(restoreSave({...state,run:r},bank),saved)
    assert.throws(()=>restoreSave({...state,run:{...r,results:[]}},bank),SyntaxError)
    assert.ok(goodSave(saved,bank))
    assert.equal(saved.days[r.day].best,score)
    const code=scoreCode(r,cfg.pack)
    assert.equal(readScore(code,cfg.pack,r.day),score)
    assert.equal(readScore(code+'1',cfg.pack,r.day),null)
    assert.equal(readScore(code.slice(0,-1)+'9',cfg.pack,r.day),null)
  })
}
