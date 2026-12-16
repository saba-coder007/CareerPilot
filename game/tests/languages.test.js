import test from 'node:test'
import assert from 'node:assert/strict'
import {languages,languageBank as bank} from '../src/engine/languages.js'
import {initial,remaining} from '../src/engine/daily.js'
import {choiceOrder,launch,submit,nextQuestion,tick,finish,goodSave,summary} from '../src/engine/expedition.js'
import {skillRows} from '../src/engine/insights.js'
import en from '../src/i18n/en.json' with {type:'json'}
import ka from '../src/i18n/ka.json' with {type:'json'}

const noon=Date.parse('2026-12-16T12:00:00+04:00')
const find=id=>bank.find(q=>q.id===id)
test('each language has 21 distinct questions with three choices and explanations',()=>{
  assert.equal(new Set(bank.map(q=>q.id)).size,bank.length)
  for(const lang of languages) {
    assert.ok(en[lang] && ka[lang])
    const pool=bank.filter(q=>q.topic===lang)
    assert.equal(new Set(pool.map(q=>q.prompt)).size,21)
    for(const q of pool) {
      assert.equal(new Set(q.choices).size,3)
      assert.ok(q.choices.every(Boolean) && q.answers[0].note)
      const options=choiceOrder(q,{start:noon})
      assert.deepEqual(new Set(options),new Set(q.choices))
      assert.ok(options.includes(q.answers[0].text))
    }
    const ids=[-1,0,1].flatMap(i=>launch(initial(),pool,'daily',noon+i*43200000).run.ids)
    assert.equal(new Set(ids).size,21)
  }
})
test('all language selections work for both modes and exclude unselected languages',()=>{
  for(let mask=1;mask<2**languages.length;mask++) {
    const selected=languages.filter((_,i)=>mask & (1<<i))
    const pool=bank.filter(q=>selected.includes(q.topic))
    for(const mode of ['daily','practice']) {
      const {run}=launch(initial(),pool,mode,noon)
      const topics=run.ids.map(id=>find(id).topic)
      assert.equal(new Set(run.ids).size,7)
      assert.ok(topics.every(lang=>selected.includes(lang)))
      assert.equal(new Set(topics).size,Math.min(7,selected.length))
    }
  }
})
test('practice waits on questions and explanations and retains wrong answers in reports',()=>{
  const data=launch(initial(),bank.filter(q=>q.topic==='ruby'),'practice',noon)
  let r=data.run,now=noon
  for(let i=0;i<7;i++) {
    now+=86400000
    assert.equal(tick(r,now),r)
    const q=find(r.ids[i])
    r=submit(r,bank,q.choices[i===0?1:0],now).run
    assert.equal(r.results[i].status,i===0?'wrong':'hit')
    now+=86400000
    r=tick(r,now)
    assert.equal(r.phase,'badge')
    assert.ok(goodSave(JSON.parse(JSON.stringify({...data,run:r})),bank))
    r=nextQuestion(r,now)
  }
  assert.equal(r.phase,'done')
  const done=finish(data,r)
  assert.equal(remaining(done,noon),5)
  assert.equal(summary(r).score,600)
  assert.ok(goodSave(done,bank))
  assert.equal(skillRows(bank,done.history,[],{},'').find(row=>row.key==='ruby').rate,86)
  r.results[0].text='made up'
  assert.equal(goodSave(done,bank),false)
})
test('daily language games expire and keep the same questions and attempt budget until noon',()=>{
  const data=launch(initial(),bank,'daily',noon)
  const repeat=launch({...data,run:null},bank,'daily',noon+1000)
  assert.deepEqual(data.run.ids,repeat.run.ids)
  assert.equal(remaining(repeat,noon),3)
  const timedOut=tick(data.run,noon+300000)
  assert.equal(timedOut.phase,'done')
  assert.ok(timedOut.results.every(row=>row.status==='timeout'))
  assert.ok(goodSave(finish(data,timedOut),bank))
})
