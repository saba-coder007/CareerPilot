import test from 'node:test'
import assert from 'node:assert/strict'
import { cvChecks } from '../src/engine/cv.js'
import en from '../src/i18n/en.json' with {type:'json'}
import ka from '../src/i18n/ka.json' with {type:'json'}

test('the two interfaces have the same keys and placeholders',()=>{
  assert.deepEqual(Object.keys(en).sort(),Object.keys(ka).sort())
  for(const key of Object.keys(en)){
    const args=s=>Array.from(s.matchAll(/\{(\w+)\}/g),m=>m[1]).sort()
    assert.deepEqual(args(en[key]),args(ka[key]),key)
  }
})
test('a CV score is explainable, bounded and works with Georgian headings',()=>{
  const score=s=>cvChecks(s).reduce((n,row)=>n+row[1],0)
  assert.equal(score(''),0)
  assert.equal(score('განათლება\nგამოცდილება\nპროექტები\nუნარები'),24)
  assert.equal(score('Python python PYTHON'),6)
  assert.equal(score('Experience\nSkills\nProjects\nEducation\nBuilt 8 tools\nSQL Java C++ Python Git\na@example.org https://example.org'),100)
  assert.equal(score(en.sampleCV),score(ka.sampleCV))
})
