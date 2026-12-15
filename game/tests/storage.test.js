import test from 'node:test'
import assert from 'node:assert/strict'
import { createStore } from '../src/storage.js'

test('blocked reads and quota failures keep current in-memory state',async()=>{
  for(const localStorage of [
    {getItem(){throw Error()}},
    {getItem:()=>null,setItem(){throw Error()}}
  ]) {
    const db=createStore(new Map(),{localStorage})
    await db.change(s=>s.prefs.large=true)
    assert.equal(db.read().prefs.large,true)
    assert.equal(db.warning(),'temporary')
  }
})

test('corrupt data never crashes or overwrites the original',async()=>{
  for (const text of ['{','{}','null']) {
    let writes=0
    const db=createStore(new Map(),{localStorage:{getItem:()=>text,setItem(){writes++}}})
    await db.change(s=>s.prefs.large=true)
    assert.equal(db.warning(),'damaged')
    assert.equal(writes,0)
  }
})
