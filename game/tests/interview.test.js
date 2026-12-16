import test from 'node:test'
import assert from 'node:assert/strict'
import {setup,ready,ask,restart,submit,validAnswer,answerLength,timeLeft} from '../src/engine/interview.js'

test('a single HR question is valid even when more were requested',()=>{
  const question={id:'q1',kind:'hr',text:'How do you handle conflicting priorities?',tip:''}
  const state=ask({...setup('dev'),kind:'hr'},[question],0)
  assert.equal(state.count,1)
  assert.equal(submit(state,true,1).phase,'empty')
  assert.equal(submit({...state,draft:'x'.repeat(30)},false,1).phase,'waiting')
  assert.equal(restart(state).kind,'hr')
})

test('four mixed questions complete a five-question request and retry asks for five',()=>{
  const s=setup('dev')
  const questions=sampleQuestions('en','mixed',4)
  questions[0].kind='hr'
  let state=ask(s,questions,0)
  assert.equal(state.count,4)
  for(let i=0;i<4;i++) {
    assert.equal(state.phase,'asking')
    state=i===0?submit({...state,draft:'x'.repeat(30)},false,i):submit(state,true,i)
  }
  assert.equal(state.phase,'waiting')
  const retry=restart(state)
  assert.ok(ready(retry))
  assert.equal(retry.count,5)
  assert.equal(retry.qa,undefined)
})

test('skipping every question ends without asking the AI',()=>{
  let state=ask({...setup('dev'),count:3},sampleQuestions('en','mixed',3),0)
  for(let i=0;i<3;i++) state=submit(state,true,i)
  assert.equal(state.phase,'empty')
  assert.equal(state.qa.every(pair=>pair.answer===''),true)
  assert.equal(restart(state).phase,'setup')
})

test('empty and oversized question lists are rejected',()=>{
  const s={...setup('dev'),count:3}
  assert.throws(()=>ask(s,[],0))
  assert.throws(()=>ask(s,sampleQuestions('en','mixed',4),0))
})

test('answer validation, skips, timeouts and final submission',()=>{
  const s={...setup('dev'),count:3}
  const questions=sampleQuestions('en','mixed',3)
  assert.throws(()=>ask(s,questions.map(q=>({...q,id:'x'})),0))
  assert.throws(()=>ask(s,questions.map(q=>({...q,kind:'unknown'})),0))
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
import {sampleQuestions,demoFeedback,hybridQuestions} from '../src/engine/interview-demo.js'
import {scenarioIds} from '../src/engine/scenarios.js'
import {validReport} from '../src/engine/interview.js'
import {startInterview,interviewFeedback} from '../src/engine/api.js'
import en from '../src/i18n/en.json' with {type:'json'}
import ka from '../src/i18n/ka.json' with {type:'json'}

test('hybrid sessions alternate technical sources, honor length, and rotate both pools',()=>{
  const roles=['software_developer','backend_developer','frontend_developer','python_developer',
    'mobile_developer','data_engineer','data_analyst','data_scientist','devops_engineer','ui_ux_designer','qa_engineer']
  for(const role of roles) for(const count of [3,5]) {
    const state={...setup(role),count}
    const first=hybridQuestions('en',state,[],()=>0)
    const second=hybridQuestions('ka',{...state,questions:first},[],()=>0)
    assert.equal(new Set([...first,...second].map(q=>q.id)).size,count*2)
    for(const questions of [first,second]) {
      assert.equal(ask(state,questions,0).phase,'asking')
      questions.forEach((q,i)=>assert.equal(q.id.startsWith('scenario'),i%2===1))
    }
  }
  for(const words of [en,ka]) {
    for(let i=0;i<30;i++) assert.ok(words['scenarioQ'+i] && words['scenarioA'+i])
  }
})

test('skills prioritize a relevant scenario within the selected role',()=>{
  assert.deepEqual(scenarioIds('backend_developer',['POSTGRESQL'],1,[],()=>0),['scenario10'])
  assert.deepEqual(scenarioIds('frontend_developer',['css'],1,[],()=>0),['scenario13'])
  assert.deepEqual(scenarioIds('backend_developer',['React'],1,[],()=>0),['scenario10'])
  const previous=scenarioIds('new_role',[],2)
  assert.equal(scenarioIds('new_role',[],2,previous).length,2)
})

test('both requests use only the contracted fields, including empty skipped answers',async t=>{
  const file=new File(['example'],'example.pdf')
  const qa=[{id:'1',question:'Question',answer:''}]
  const requests=[]
  t.mock.method(globalThis,'fetch',async(url,{method,body})=>{
    requests.push([url,method,Object.fromEntries(body)])
    return Response.json({})
  })
  await startInterview(file,'dev','ka','tech',3)
  await interviewFeedback(file,'dev','ka',qa)
  const common={file,role:'dev',lang:'ka'}
  assert.deepEqual(requests,[
    ['/api/interview/start','POST',{...common,kind:'tech',count:'3'}],
    ['/api/interview/feedback','POST',{...common,qa:JSON.stringify(qa)}]
  ])
})

test('a report must cover submitted IDs with bounded scores and plain text',async()=>{
  const qa=[{id:'1',answer:'sample'},{id:'scenario2',answer:''},{id:'34',answer:''}]
  const report=await demoFeedback('ka',qa)
  assert.ok(validReport(report,qa))
  assert.equal(report.answers[1].better,ka.scenarioA2)
  assert.equal(report.answers[2].better,ka.miA34)
  for(const change of [{score:101},{parts:{...report.parts,clarity:-1}},{answers:[]},
    {answers:[report.answers[0],report.answers[0],report.answers[2]]},{summary:{}},{next_steps:[false]}])
    assert.equal(validReport({...report,...change},qa),false)
})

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
  assert.deepEqual(s,{phase:'setup',role:'developer',kind:'mixed',level:'mixed',count:5,timed:false})
  for(const kind of ['tech','hr']) assert.ok(ready({...s,kind}))
  assert.equal(ready({...s,kind:'invalid'}),false)
  assert.ok(ready(s))
  for(const level of ['deep','basic']) assert.ok(ready({...s,level,count:3,timed:true}))
  for(const change of [{phase:'asking'},{level:'other'},{count:4},{timed:1}])
    assert.equal(ready({...s,...change}),false)
})
