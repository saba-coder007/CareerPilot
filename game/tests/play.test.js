import test from 'node:test'
import assert from 'node:assert/strict'
import { match } from '../src/engine/match.js'
import { begin, initial } from '../src/engine/daily.js'
import { advance, answer, token, score, breakdown } from '../src/engine/play.js'

const bank = Array.from({length:35}, (_, i) => ({
  topic: i % 5, id: 'q'+i, concept:'c'+i, tier: 4, answer:'HAVING', aliases:['group filter'],
  mistakes:[{guess:'WHERE', note:'WHERE filters individual rows.'}]
}))
const lookup = new Map(bank.map(q => [q.id,q]))
function ready() {
  const s = initial()
  begin(s, bank, 0)
  advance(s,3000)
  return s
}

test('technical punctuation, aliases and typo safeguards', () => {
  const attempt = (input, correct, aliases=[]) => match(input,{answer:correct, aliases})
  for (const [a,b] of [['C','C++'],['C#','C++'],['-1','1'],['.5','5'],['BFS','DFS'],['GET','SET'],['HAVING','SAVING'],['200','201']]) {
    assert.notEqual(attempt(a,b),'exact')
  }
  assert.equal(attempt(' bfs ','DFS'),'miss')
  assert.equal(attempt('Scikit Learn','scikit-learn'),'exact')
  assert.equal(attempt('HAVNG','HAVING'),'suggest')
  assert.equal(attempt('abdcef','abcdef',['abdceg']),'miss')
  assert.equal(attempt('js','JavaScript',['JS']),'exact')
})

test('failed guesses do not restart timer, typo requires confirmation, double submit ignored', () => {
  const s=ready(), run=s.run, key=token(run)
  const submit = (guess, confirm=false) => answer(s,lookup,4000,key,guess,confirm)
  assert.equal(submit('where'),'miss')
  assert.equal(run.mistake,0)
  assert.equal(submit('havng'),'suggest')
  assert.equal(run.until,28000)
  submit('havng',true)
  submit('having')
  assert.equal(run.results.length,1)
  assert.equal(run.results[0].status,'recovered')
  assert.equal(JSON.stringify(s).includes('havng'),false)
  assert.deepEqual(score(run,lookup),{points:100,max:700,altitude:700,correct:1})
  advance(s,8200)
  answer(s,lookup,8200,key,'having')
  assert.equal(run.results.length,1)
})

test('deadline is exclusive and a suspended tab catches up exactly once', () => {
  const s=ready()
  answer(s,lookup,28000,token(s.run),'having')
  assert.equal(s.run.results[0].status,'blank')
  advance(s,204400)
  advance(s,204401)
  assert.equal(s.run,null)
  assert.equal(s.history.length,1)
  assert.equal(s.history[0].results.length,7)
  assert.equal(breakdown(s.history,lookup).every(r=>r.rank==='tie'),true)
})

test('reports separate misses, retries, timeouts, skips and perfect answers', () => {
  const s=ready()
  answer(s,lookup,5000,token(s.run),'where')
  advance(s,32200)
  answer(s,lookup,32200,token(s.run),null)
  assert.deepEqual(s.run.results.map(r=>r.status),['timeout','skip'])
  const run={ids:['q0','q5','q1','q2'],results:['first','first','timeout','recovered'].map(status=>({status,misses:1}))}
  const rows=breakdown([run],lookup)
  assert.deepEqual(rows.map(r=>r.rank),['strong','strong','weak'])
  assert.equal(rows[2].timeouts,1)
  assert.ok(breakdown([run],lookup,5).every(r=>r.rank==='few'))
  run.results.forEach(r=>r.status='first')
  assert.equal(score(run,lookup).correct,4)
  assert.ok(breakdown([run],lookup).every(r=>r.rank==='tie'))
})
