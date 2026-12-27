import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tally, form, verdict, lit, minutes } from '../src/game/words.js'
import { apart, ultra, next, WAY } from '../src/game/colours.js'
const board = (steps, time, ml) => [0, steps, 1, '#000', '#000', time, ml], of = (t, k) => t.l.find((x) => x.key === k)
test('one sees oneself get better: next to one’s usual numbers, and in plain words', () => {
  const old = Array.from({ length: 12 }, (_, i) => board(3 - i * 0.05, 200, 6)), t = tally(board(1.2, 150, 6.1), old); assert.ok(of(t, 'apart').better && of(t, 'time').better && !of(t, 'paint').better); assert.equal(of(t, 'time').usual, 200); assert.equal(t.said, 'Your closest so far.')
  assert.equal(tally(board(2.6, 150, 4), [...old, board(0.1, 100, 2)]).said, 'Faster and with less paint than usual.'); assert.equal(tally(board(2.7, 300, 9), old).said, '')
})
test('fast and thrifty only counts on a board that is good at all', () => { const old = Array.from({ length: 6 }, () => board(3, 200, 6)), t = tally(board(18, 5, 0.1), old); assert.ok(!t.l.some((x) => x.better || x.best)); assert.equal(t.said, '') })
test('boards from before there was a clock do not disturb', () => { const old = [[1, 2.2, 1, '#000', '#000'], [2, 2.8, 2]], t = tally(board(1, 100, 3), old); assert.equal(of(t, 'time').usual, null); assert.ok(of(t, 'apart').usual > 2); assert.equal(tally(board(1, 60, 2), []).said, ''); assert.equal(form(old), null) })
test('the title shows how it has been lately, next to before', () => { const f = form(Array.from({ length: 30 }, (_, i) => board(i < 20 ? 6 : 2, i < 20 ? 300 : 120, i < 20 ? 9 : 4))); assert.deepEqual(f.map((x) => [x.now, x.usual]), [[2, 6], [120, 300], [4, 9]]) })
test('up to four steps is good work, and is called so', () => { const h = (n) => verdict({ all: n, light: 0, vivid: 0, hue: 0, C1: 0, C2: 0, h1: 0, h2: 0 }).head; assert.deepEqual([0.4, 1.5, 3.9, 6, 20].map(h), ['No seam.', 'Almost no seam.', 'Close.', 'A seam.', 'Two colors.']); assert.equal(minutes(125), '2:05'); assert.match(lit('by lamplight', 0.4, 3, 'in daylight').small, /comes out/) })
test('ultra hard: seen in one light, mixed in another; whoever finds the recipe has no seam in either', () => {
  for (let u = 0; u < 24; u++) { const c = ultra(u, 9); assert.notEqual(c.lights[0], c.lights[1]); for (const l of c.lights) { assert.ok(apart(c.parts, c.parts, l).all < 1e-6); assert.ok(apart(c.parts, { ...c.parts, black: 1 }, l).all > 1) } } assert.ok(Array.from({ length: 60 }, (_, i) => next(WAY.length + i)).some((c) => c.lights) && !Array.from({ length: WAY.length + 20 }, (_, i) => next(i)).some((c) => c.lights))
})
