// How gently the game goes about its drawing, from what it has written down.
import { test } from 'node:test'
import assert from 'node:assert/strict'
const DAY = 864e5, store = {}, real = Date.now; let now = real(), n = 0
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)) }
/** So many days, each with one long game that goes well: the way it went about it on each of them. */
const days = async (list, count, t = 900) => {
  store['mnemochrome.diary.2'] = JSON.stringify({ list }); Date.now = () => now; const seen = []; try { for (let d = 0; d < count; d++) { now += DAY; const m = await import(`../src/gl/diary.js?${n++}`), w = m.way(), e = new m.Entry({ way: w, no: m.named(m.without()), level: 0, kind: 'default', held: 0 }); seen.push(w); e.e.t = t; e.t0 = performance.now() - t * 1000; e.done('away') } } finally { Date.now = real } return seen
}
const fall = (o = {}) => ({ at: now, draws: 3, end: 'silent', way: 0, on: 'mix > sheet', slow: [], no: '', t: 20, ...o })
test('somebody whose card has stumbled once goes gently for a few days, and then as quickly as everybody else', async () => {
  assert.deepEqual(await days([fall()], 7), [1, 1, 0, 0, 0, 0, 0])
})
test('what an older way of drawing has stumbled over says nothing any more', async () => {
  assert.deepEqual(await days([fall({ draws: undefined, way: 2 })], 2), [0, 0])
})
test('after a very short game it stays as it is, and a second fall makes it gentler still', async () => {
  assert.deepEqual(await days([fall({ way: 1, end: 'away', t: 5 })], 2, 5), [1, 1]); assert.deepEqual(await days([fall(), fall({ way: 1 })], 5), [2, 2, 1, 0, 0])
})
test('nobody has ever stumbled: as quick as it can be', async () => { assert.deepEqual(await days([], 3), [0, 0, 0]) })
