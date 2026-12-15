import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, begin, remaining, dayKey, resetAt } from '../src/engine/daily.js'

const now = Date.parse('2026-12-15T19:59:59Z')
const day = 86400000
const fixture = Array.from({ length: 105 }, (_, i) => ({
  topic: i % 5, id: 'q' + i, concept: 'c' + i, tier: i % 3
}))
function seeded() {
  let x = 47
  return () => (x = x * 16807 % 2147483647) / 2147483647
}

test('Tbilisi date changes at local midnight', () => {
  assert.equal(dayKey(now), '2026-12-15')
  assert.equal(resetAt(now), now + 1000)
  assert.equal(dayKey(now + 1000), '2026-12-16')
})

test('five attempts per day, no repeated concepts in three days even with a paraphrase', () => {
  const rng = seeded()
  const bank = [...fixture, { ...fixture[0], id: 'alternate' }]
  let state = initial()
  const sampled = new Set()
  for (let d = 0; d < 3; d++) {
    const t = now + d * day
    const counts = [0, 0, 0, 0, 0]
    for (let n = 0; n < 5; n++) {
      assert.equal(remaining(state, t), 5 - n)
      begin(state, bank, t, rng)
      const run = structuredClone(state.run)
      begin(state, bank, t, rng)
      assert.deepEqual(state.run, run)
      const topics = {}
      for (const id of run.ids) {
        const q = bank.find(item => item.id === id)
        sampled.add(q.concept)
        counts[q.topic]++
        topics[q.topic] = (topics[q.topic] || 0) + 1
      }
      assert.deepEqual(Object.values(topics).sort(), [2, 2, 3])
      state.run = null
      state = JSON.parse(JSON.stringify(state))
    }
    assert.deepEqual(counts, [7, 7, 7, 7, 7])
    begin(state, bank, t, rng)
    assert.equal(state.run, null)
  }
  assert.equal(sampled.size, 105)
  begin(state, bank, now + 3 * day, rng)
  for (const id of state.run.ids) assert.ok(sampled.has(bank.find(q => q.id === id).concept))
})

test('a short bank cannot charge a start', () => {
  const state = initial()
  assert.throws(() => begin(state, fixture.slice(0, 34), now, seeded()))
  assert.deepEqual(state, initial())
})

test('a climb spanning midnight remains charged to its original day', () => {
  const state = initial()
  begin(state, fixture, now, seeded())
  begin(state, fixture, now + 1000, seeded())
  assert.equal(remaining(state, now + 1000), 5)
  assert.equal(state.run.day, dayKey(now))
})
