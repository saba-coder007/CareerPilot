import test from 'node:test'
import assert from 'node:assert/strict'
import {skillRows,personalizedPool,rankings,category,readScore,scoreCode} from '../src/engine/insights.js'
import {initial} from '../src/engine/daily.js'
import {launch} from '../src/engine/expedition.js'

const drills=['algo-edge','algo-tree','algo-array'].flatMap(concept=>
  Array.from({length:8},(_,i)=>({id:concept+i,concept,topic:'algo',drill:true})))
const history=[{ids:drills.map(q=>q.id),results:drills.map((_,i)=>({
  status:i<8 || i===8 || i===9?'timeout':'hit',misses:0
}))}]

test('CV mentions and LeetCode volume do not award game proficiency',()=>{
  const rows=skillRows(drills,[],['graphs'],{graphs:90},'backend_developer')
  const graph=rows.find(r=>r.key==='graphs')
  assert.equal(graph.rate,null)
  assert.equal(graph.mentioned,true)
  assert.equal(graph.solved,90)
  assert.equal(category({concept:'algo-memoization',topic:'algo'}),'dp')
  assert.equal(category({concept:'web-delete',topic:'web'}),'http')
  assert.equal(category({concept:'sql-delete',topic:'sql'}),'sql')
})
test('share codes compare only daily scores from the same day and question pack',()=>{
  const day='2026-12-16',pack='dev-sample'
  const run={mode:'daily',day,results:Array.from({length:7},()=>({tier:'peak'}))}
  const code=scoreCode(run,pack)
  assert.equal(readScore('My climb\n'+code,pack,day),700)
  assert.equal(readScore(code,pack,'2026-12-17'),null)
  assert.equal(readScore(code,'other',day),null)
  assert.equal(readScore(code+'0',pack,day),null)
  assert.equal(scoreCode({...run,mode:'practice'},pack),'')
})
test('personalized rounds use 4/2/1, remain unique, and avoid recently seen questions',()=>{
  const rows=skillRows(drills,history,[],{},'backend_developer')
  const pool=personalizedPool(drills,rows,{},100)
  assert.deepEqual(['graphs','trees','arrays'].map(k=>pool.filter(q=>category(q)===k).length),[4,2,1])
  const state=launch(initial(),pool,'drill',100)
  assert.equal(new Set(state.run.ids).size,7)
  const next=personalizedPool(drills,rows,state.seen,101)
  assert.ok(next.every(q=>!state.seen[q.id]))
  assert.equal(personalizedPool(drills,skillRows(drills,[],[],{},'backend_developer'),{},42).length,7)
})
test('target requirements, missing evidence and low practice counts guide diagnostic order',()=>{
  const bank=['sql','web','ml'].map(topic=>({topic,id:topic,drill:true}))
  const rows=skillRows(bank,[],['sql'],{},'backend_developer',['sql','html'])
  assert.equal(rows[0].key,'web')
  assert.ok(rows[0].required)
  assert.equal(skillRows(drills,[],[],{trees:1,graphs:30},'backend_developer')[0].key,'trees')
})
test('first-try trend uses recent results, counting retried hits as practice',()=>{
  const bank=[{topic:'sql',id:'q',drill:true}]
  const recent=[0,0,0,1,1,1].map(misses=>({ids:['q'],results:[{status:'hit',misses}]}))
  const [row]=skillRows(bank,recent,[],{},'backend_developer')
  assert.equal(row.rate,50)
  assert.equal(row.delta,100)
  assert.equal(row.band,'focus')
})
test('leaderboards separate modes and rank completed personal bests',()=>{
  const data={days:{'2026-01-01':{completed:true,best:50},'2026-01-02':{used:1},
    '2026-01-03':{completed:true,best:90}},history:[{mode:'practice',day:'2026-01-01',results:[{tier:'peak'}]}]}
  assert.deepEqual(rankings(data,'daily').map(row=>row.score),[90,50])
  assert.equal(rankings(data,'practice')[0].score,100)
  assert.equal(rankings(data,'drill').length,0)
})
