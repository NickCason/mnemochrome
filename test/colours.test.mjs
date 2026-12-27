import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FIRST, colour, today, next, until, judge, day } from '../src/game/colours.js'
import { mix, look, seen, PIGMENTS } from '../src/paint/pigments.js'
import { toRGB, toLab, shown, steps } from '../src/paint/light.js'

test('every colour can be made from the tubes on the table, a screen can show it, and it is none of the tubes', () => {
  const all = [...FIRST, ...Array.from({ length: 300 }, (_, i) => colour(i + 1)), ...Array.from({ length: 60 }, (_, i) => colour(i + 1, 4, 'quiet')), ...['pearl', 'metal', 'glitter', 'shift'].flatMap((k) => Array.from({ length: 40 }, (_, i) => colour(i + 1, 5, k)))]
  for (const c of all) {
    assert.ok(c, 'there is one'); for (const k in c.parts) assert.ok(c.tubes.includes(k) && PIGMENTS[k]); assert.ok(shown(toRGB(mix(c.parts))), JSON.stringify(c.parts)); assert.ok(c.tubes.length <= 7)
    for (const t of c.tubes) assert.ok(judge(c.parts, { [t]: 1 }).all > 8, `${t} alone is too close to ${JSON.stringify(c.parts)}`)
    assert.ok(judge(c.parts, c.parts).all < 1e-6)
  }
})
test('today is the same for everybody, and tomorrow is another one', () => {
  const a = new Date(2026, 11, 26, 8), b = new Date(2026, 11, 26, 23), c = new Date(2026, 11, 27, 1); assert.equal(day(a), 0); assert.deepEqual(today(a), today(b)); assert.notDeepEqual(today(a).parts, today(c).parts)
})
test('twice as much of everything is the same colour; the steps say in what they differ', () => {
  const p = { yellow: 2, phthalo: 0.3, white: 1 }; assert.ok(judge(p, { yellow: 4, phthalo: 0.6, white: 2 }).all < 1e-6)
  assert.ok(judge(p, { ...p, white: 4 }).light > 2); assert.ok(judge({ red: 1, white: 1 }, { red: 1, white: 1, umber: 1 }).vivid < -2); assert.ok(next(50).n === 50)
})

test('they are beautiful often: most of them are clear and luminous', () => {
  const v = Array.from({ length: 200 }, (_, i) => { const l = toLab(mix(colour(i * 31 + 5).parts)); return Math.hypot(l[1], l[2]) }).sort((a, b) => a - b); assert.ok(v[100] > 42, `half of them are more vivid than ${v[100]}`); assert.ok(v[10] > 22, `nine in ten are more vivid than ${v[10]}`)
  const way = Array(6).fill(0); for (let n = 6; n < 126; n++) { const l = toLab(mix(next(n, 5).parts)); way[Math.floor((((Math.atan2(l[2], l[1]) * 180) / Math.PI + 360) % 360) / 60)]++ } assert.ok(Math.min(...way) > 7, `from all sides: ${way}`)
})
test('flakes make it change with the light, and it only fits if it fits under every angle', () => {
  const p = { silver: 3, magenta: 0.6 }, q = seen(look(p)).map((c) => c.reduce((a, b) => a + b)); assert.ok(q[0] > 1.6 * q[1] && q[1] > 1.2 * q[2]); assert.ok(judge(p, { silver: 6, magenta: 1.2 }).all < 1e-6); assert.equal(judge(p, p).angles.length, 3)
  const s = seen(look({ shift: 3, black: 0.4 })); assert.ok(s[0][0] > s[0][1] && s[2][1] > s[2][0], 'violet towards the light, green away from it')
})

test('the tubes change every round: no set comes back within six rounds', () => {
  for (const salt of [5, 4242, 987654]) { const sets = Array.from({ length: 80 }, (_, n) => [...next(n, salt).tubes].sort().join()); for (let n = 1; n < sets.length; n++) for (let k = 1; k <= 6 && n - k >= 6; k++) assert.notEqual(sets[n], sets[n - k], `round ${n} has the tubes of round ${n - k}`) }
})
test('every third round gleams, pearl, metal, glitter and color shift in turn, and flakes stay in the majority', () => {
  const kinds = Array.from({ length: 48 }, (_, i) => next(FIRST.length + i, 7).kind); assert.deepEqual(kinds.filter((_, i) => i % 3 === 0).slice(0, 5), ['pearl', 'metal', 'glitter', 'shift', 'pearl']); assert.ok(kinds.every((k, i) => (['clear', 'quiet'].includes(k)) === (i % 3 !== 0)))
  for (let i = 0; i < 48; i += 3) { const { parts, tubes } = next(FIRST.length + i, 7), all = Object.values(parts).reduce((a, b) => a + b, 0); assert.ok(parts[tubes[0]] / all > 0.5, JSON.stringify(parts)); assert.ok(PIGMENTS[tubes[0]].flake) }
  assert.equal(next(until(23, 'pearl'), 99).kind, 'pearl'); assert.ok(until(23, 'pearl') < 35)
})
test('each kind changes in its own way: metal in brightness, pearl in hue and hardly in brightness', () => {
  const of = (p) => seen(look(p)).map((c) => ({ y: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], warm: (c[0] - c[2]) / (c[0] + c[1] + c[2]) })), m = of({ silver: 1 }), p = of({ pearl: 1 }), s = seen(look({ shift: 1 }))
  assert.ok(m[0].y > 5 * m[2].y); assert.ok(p[0].y < 2.2 * p[2].y); assert.ok(p[0].warm > p[1].warm && p[1].warm > p[2].warm && p[0].warm - p[2].warm > 0.08); assert.ok(s[0][2] > s[0][1] && s[1][2] > s[1][0] && s[2][1] > s[2][2])
})
