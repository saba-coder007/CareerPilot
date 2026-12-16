import test from 'node:test'
import assert from 'node:assert/strict'
import { loadPack, packId, resolveAnswer, startRun, tick, submit, summary, goodSave, finish, launch } from '../src/engine/expedition.js'
import sample from '../../packs/dev-sample.json' with {type:'json'}
import { initial } from '../src/engine/daily.js'

const seed = Date.parse('2026-12-15T12:00:00Z')
const bank = loadPack(sample,sample.id)
const run = startRun(bank,'daily',seed)
test('quick drills exhaust every concept before repeating and reject forged history',()=>{
  const drills=Array.from({length:525},(_,i)=>({...bank[0],id:'drill-'+i,drill:true}))
  let data=initial()
  const unique=new Set()
  for(let i=0;i<75;i++){
    data=launch({...data,run:null},drills,'drill',seed+i)
    data.run.ids.forEach(id=>unique.add(id))
  }
  assert.equal(unique.size,525)
  assert.ok(goodSave(data,drills))
  assert.equal(goodSave({...data,seen:{poison:'string'}},drills),false)
})
test('each correct tier earns its value, perfect runs record a Tbilisi best',()=>{
  let r=run
  for(let i=0;i<7;i++) {
    r=tick(r,r.until)
    const q=bank.find(q=>q.id===r.ids[i])
    r=submit(r,bank,q.answers.find(a=>a.tier==='peak').text,r.until-1).run
    assert.equal(r.results[i].tier,'peak')
    r=tick(r,r.until)
    r=tick(r,r.until)
  }
  assert.equal(summary(r).altitude,4900)
  assert.equal(finish(initial(),r).days[run.day].best,700)
})
test('only daily starts cost attempts, with five per Tbilisi day',()=>{
  let data=initial()
  for(let i=0;i<5;i++) data={...launch(data,bank,'daily',seed+i),run:null}
  assert.equal(launch(data,bank,'daily',seed+5).run,null)
  assert.ok(launch(data,bank,'practice',seed+5).run)
  assert.ok(launch(data,bank,'daily',seed+86400000).run)
})
test('pack format, strict names, five tiers and unique spellings',()=>{
  assert.equal(bank.length,7)
  assert.equal(packId(null),'dev-sample')
  for (const id of ['','../x','a/b','x.json','a'.repeat(65)]) assert.throws(()=>packId(id))
  assert.throws(()=>loadPack({...sample,x:true},sample.id))
  assert.throws(()=>loadPack({...sample,reviewed:true},sample.id))
  const copy = structuredClone(sample)
  copy.rounds[0].answers[3].text = 'LIST'
  assert.throws(()=>loadPack(copy,sample.id))
})
test('best match across answers, including aliases and ambiguous typos',()=>{
  const a=bank[0].answers
  assert.equal(resolveAnswer('LiSt',a).answer.text,'list')
  assert.equal(resolveAnswer('frozense',a).kind,'suggest')
  assert.equal(resolveAnswer('dictionary',a).answer.text,'dict')
  assert.equal(resolveAnswer('frozzzz',a).kind,'miss')
  assert.equal(resolveAnswer('grape',['grapev','graper'].map(text=>({text,aliases:[]}))).kind,'miss')
})
test('spelling suggestions show the nearest accepted spelling, including aliases',()=>{
  for(const [index,guess,spelling] of [
    [0,'lsit','list'],[0,'lst','list'],[0,'dictt','dict'],[0,'ste','set'],
    [0,'dictionry','dictionary'],[0,'froznest','frozenset'],
    [1,'ordr by','ORDER BY'],[2,'git branch --lsit','git branch --list'],
    [4,'standrd deviaton','standard deviation'],[6,'COUT','COUNT']
  ]) {
    const result=resolveAnswer(guess,bank[index].answers)
    assert.equal(result.kind,'suggest',guess)
    assert.equal(result.spelling,spelling,guess)
  }
  const choices=(...words)=>words.map(text=>({text,aliases:[]}))
  assert.equal(resolveAnswer('ცვლდი',choices('ცვლადი')).spelling,'ცვლადი')
  assert.equal(resolveAnswer('teat',choices('test','team')).kind,'miss')
  assert.equal(resolveAnswer('test',choices('text','test')).kind,'exact')
  assert.equal(resolveAnswer('devloper',choices('developers','developer')).spelling,'developer')
  for(const [input,word] of [['GET','SET'],['MIN','MAX'],['200','201'],['C++','C#'],
    ['ipv4','ipv6'],['git branch -list','git branch --list'],['ab','abc'],['xxxx','list']]) {
    assert.equal(resolveAnswer(input,choices(word)).kind,'miss',input)
  }
})
test('a known wrong drill answer cannot be confirmed as a spelling fix',()=>{
  const q={id:'sample',answers:[{text:'stack',aliases:[],tier:'valley'}],mistakes:[{guess:'stock'}]}
  const r=tick({...run,mode:'drill',ids:[q.id]},seed+3000)
  assert.equal(submit(r,[q],'stock',r.until-500,'stack').kind,'miss')
  assert.equal(submit(r,[q],'stcak',r.until-500).spelling,'stack')
})
test('confirming an alias records the canonical answer exactly once within the original deadline',()=>{
  const r=tick({...run,ids:bank.map(q=>q.id)},seed+3000)
  const typo='dictionry'
  const prompt=submit(r,bank,typo,r.until-500)
  assert.equal(prompt.spelling,'dictionary')
  assert.deepEqual(prompt.run,r)
  assert.equal(submit(r,bank,typo,r.until-200,'list').kind,'suggest')
  const hit=submit(r,bank,typo,r.until-100,prompt.spelling)
  assert.deepEqual(hit,submit(r,bank,'dict',r.until-100))
  assert.equal(hit.run.results[0].text,'dict')
  assert.equal(hit.run.results[0].misses,0)
  assert.equal(submit(hit.run,bank,typo,r.until-50,prompt.spelling).run.results.length,1)
  assert.equal(submit(r,bank,typo,r.until,prompt.spelling).run.results[0].status,'timeout')
  assert.equal(submit(r,bank,'lsit',r.until-100,prompt.spelling).kind,'suggest')
})
test('custom packs keep their order within a Tbilisi half-day',()=>{
  assert.deepEqual(startRun(bank,'daily',seed+1).ids,run.ids)
  assert.notDeepEqual(startRun(bank,'daily',seed-43200000).ids,run.ids)
  assert.notDeepEqual(run.ids,startRun(bank,'daily',seed+86400000).ids)
  assert.equal(new Set(run.ids).size,7)
  assert.notDeepEqual(run.ids,startRun(bank,'practice',seed+1).ids)
})
test('preview, retry, confirmation, climb and badge all have deadlines',()=>{
  const r={...run,ids:bank.map(q=>q.id)}
  assert.equal(submit(r,bank,'list',seed).run.phase,'preview')
  const miss=submit(r,bank,'bad',seed+3000)
  assert.equal(miss.kind,'miss')
  assert.equal(miss.run.misses,1)
  const suggestion=submit(miss.run,bank,'frozense',seed+3100)
  assert.equal(suggestion.kind,'suggest')
  const win=submit(suggestion.run,bank,'frozense',seed+3200,suggestion.answer.text)
  assert.equal(win.run.phase,'climb')
  assert.equal(win.run.results[0].tier,'peak')
  assert.equal(tick(win.run,seed+7200).phase,'badge')
  assert.equal(tick(win.run,seed+9400).phase,'preview')
  assert.equal(r.phase,'preview')
  assert.equal(submit(r,bank,'list',seed+28000).run.results[0].tier,null)
  const ended=tick(r,seed+400000)
  assert.equal(ended.phase,'done')
  assert.equal(summary(ended).score,0)
  assert.equal(ended.results.length,7)
})
test('save rejects tampering, practice never awards daily records',()=>{
  const ended=tick(run,seed+400000)
  const state=finish(initial(),ended)
  assert.equal(state.days[run.day].completed,true)
  assert.equal(state.history.length,1)
  assert.equal(goodSave(state,bank),true)
  assert.equal(goodSave({...state,run:{...run,ids:['bogus']}},bank),false)
  assert.equal(goodSave({...state,days:{bad:{used:-1}}},bank),false)
  assert.equal(goodSave({...state,history:[{...ended,results:[]}]},bank),false)
  assert.deepEqual(finish(initial(),{...ended,mode:'practice'}).days,{})
})
