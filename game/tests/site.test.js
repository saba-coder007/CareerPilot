import test from 'node:test'
import assert from 'node:assert/strict'
import en from '../src/i18n/en.json' with {type:'json'}
import ka from '../src/i18n/ka.json' with {type:'json'}

test('the two interfaces have the same keys and placeholders',()=>{
  assert.deepEqual(Object.keys(en).sort(),Object.keys(ka).sort())
  for(const key of Object.keys(en)){
    const args=s=>Array.from(s.matchAll(/\{(\w+)\}/g),m=>m[1]).sort()
    assert.deepEqual(args(en[key]),args(ka[key]),key)
  }
})
