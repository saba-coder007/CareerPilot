import test from 'node:test'
import assert from 'node:assert/strict'
import {setup,ready,ask,submit,validAnswer,answerLength,timeLeft} from '../src/engine/interview.js'

test('answer validation, skips, timeouts and final submission',()=>{
  const s={...setup('dev'),count:3}
  const questions=sampleQuestions('en','mixed',3)
  assert.throws(()=>ask(s,[],0))
  assert.throws(()=>ask(s,questions.map(q=>({...q,id:'x'})),0))
  assert.throws(()=>ask(s,questions.map(q=>({...q,kind:'hr'})),0))
  const first=ask(s,questions,0)
  assert.equal(timeLeft(first.deadline,0),'2:00')
  assert.equal(timeLeft(first.deadline,119999),'0:01')
  assert.equal(timeLeft(first.deadline,120000),'')
  assert.equal(answerLength('  👋  '),1)
  assert.equal(validAnswer('ა'.repeat(29)+'  '),false)
  assert.equal(submit(first,false,1),first)
  const second=submit({...first,draft:'ა'.repeat(30)},false,130000)
  assert.equal(second.deadline,250000)
  assert.equal(second.qa[0].answer.length,30)
  const done=submit(submit(second,true,1),true,2)
  assert.equal(done.phase,'waiting')
  assert.equal(done.qa[2].answer,'')
  assert.equal(submit(done,true,3),done)
})
import {sampleQuestions} from '../src/engine/interview-demo.js'
import en from '../src/i18n/en.json' with {type:'json'}
import ka from '../src/i18n/ka.json' with {type:'json'}

test('all 34 technical prompts have bilingual outlines, and retries rotate the set',()=>{
  for(const words of [en,ka]) {
    assert.equal(Object.keys(words).filter(k=>/^miQ\d+$/.test(k)).length,34)
    for(let n=1;n<=34;n++) assert.ok(words['miQ'+n] && words['miA'+n])
  }
  for(const level of ['basic','deep','mixed']) {
    const first=sampleQuestions('en',level,5,[],()=>0)
    const next=sampleQuestions('ka',level,5,first.map(q=>q.id),()=>0)
    assert.equal(new Set([...first,...next].map(q=>q.id)).size,10)
    assert.ok(first.every(q=>q.kind==='tech' && q.text===en['miQ'+q.id]))
    assert.ok(next.every(q=>q.kind==='tech' && q.text===ka['miQ'+q.id]))
    assert.equal(first.filter(q=>Number(q.id)<=20).length,{basic:5,deep:0,mixed:3}[level])
  }
})

test('setup reuses the target role and validates the available choices',()=>{
  assert.equal(ready(setup()),false)
  const s=setup('developer')
  assert.deepEqual(s,{phase:'setup',role:'developer',level:'mixed',count:5,timed:false})
  assert.ok(ready(s))
  for(const level of ['deep','basic']) assert.ok(ready({...s,level,count:3,timed:true}))
  for(const change of [{phase:'asking'},{level:'other'},{count:4},{timed:1}])
    assert.equal(ready({...s,...change}),false)
})
