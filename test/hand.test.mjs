import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Tube, flowed } from '../src/paint/hand.js'
/** A tube over a glass that only takes notes, and a clock that runs at so many pictures a second. */
const tube = (o = {}) => { const bits = [], done = [], t = new Tube({ rim: 5.2, squeeze: (k, v, x, y) => bits.push([v, x, y]) }, 0, 'cerulean', { x: 6, y: 2, a: 0 }, [2, 0], 1.25, 0.018), wait = (s, each) => { const n = Math.round(s * (o.fps || 60)); for (let i = 0; i < n; i++) { each?.((i + 1) / n); const v = t.step(1 / (o.fps || 60)); if (v) done.push(v) } }; return { t, bits, done, wait } }
const all = (bits) => bits.reduce((s, b) => s + b[0], 0), far = (bits, x, y) => Math.max(...bits.map((b) => Math.hypot(b[1] - x, b[2] - y))), near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`)
for (const fps of [144, 60, 20]) {
  test(`a click is enough, even if the hand is gone before the tube is there (${fps} pictures a second)`, () => {
    const { t, bits, done, wait } = tube({ fps }); t.hold([-3, 3]); wait(0.5); t.hold([1.5, 1]); t.squeeze(); wait(0.05); t.let(); wait(1, (u) => t.hold([1.5 + 9 * u, 1 + 4 * u])); near(all(bits), 0.018, 1e-6); assert.ok(far(bits, 1.5, 1) < 0.1); assert.equal(done.length, 1); assert.ok(!t.jobs.length)
  })
  test(`three quick clicks are three drops, each where it was asked for (${fps} pictures a second)`, () => {
    const { t, bits, done, wait } = tube({ fps }), P = [[1, 2], [-3, -1], [3, -3]]; t.hold([0, 0]); wait(0.3); for (const p of P) { t.hold(p); t.squeeze(); wait(0.05); t.let(); wait(0.05, (u) => t.hold([p[0] + u, p[1]])) } t.hold([9, 9]); wait(1.2)
    assert.equal(done.length, 3); for (const p of P) near(all(bits.filter((b) => Math.hypot(b[1] - p[0], b[2] - p[1]) < 0.15)), 0.018, 1e-6)
  })
  test(`what comes out depends on how long it is pressed (${fps} pictures a second)`, () => {
    for (const s of [0.3, 0.8, 1.5]) { const { t, bits, wait } = tube({ fps }); t.hold([0, 0]); wait(0.4); t.squeeze(); wait(s); t.let(); wait(0.5); near(all(bits), 1.25 * flowed(s), 0.08 * 1.25 * flowed(s)) }
  })
}
test('it draws along the way of the hand, from where the press began to where it ended', () => {
  const { t, bits, wait } = tube(), way = (u) => [-3 + 6 * u, 1.5 * Math.sin(u * 6)]; t.hold(way(0)); wait(0.4); t.squeeze(); wait(1.2, (u) => t.hold(way(u))); t.let(); wait(0.5)
  const off = bits.map((b) => Math.min(...Array.from({ length: 200 }, (_, i) => Math.hypot(b[1] - way(i / 199)[0], b[2] - way(i / 199)[1])))); assert.ok(Math.max(...off) < 0.3, `it left the way by ${Math.max(...off)}`); assert.ok(Math.hypot(bits[0][1] + 3, bits[0][2]) < 0.1); const e = bits.at(-1), w = way(1); assert.ok(Math.hypot(e[1] - w[0], e[2] - w[1]) < 0.3)
})
test('close to the edge it still lands on the glass, beside the glass nothing comes out, and with no time left it is done at once', () => {
  const { t, bits, done, wait } = tube(); t.hold([5.15, -1]); t.squeeze(); wait(0.05); t.let(); wait(0.6); assert.equal(done.length, 1); assert.ok(bits.every((b) => b[1] < 4.9 && b[1] > 4.7)); bits.length = 0
  t.hold([7, 0]); t.squeeze(); wait(0.5); t.let(); wait(0.6); assert.equal(bits.length, 0); assert.ok(!t.jobs.length); t.hold([-2, -2]); t.squeeze(); t.let(); near(t.finish(), 0.018, 1e-6); assert.ok(far(bits, -2, -2) < 0.1)
})
