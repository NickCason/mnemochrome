import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BOX, WAY, colour, plan, decoys, today, next, judge, day } from '../src/game/colours.js'
import { mix, look, seen, PIGMENTS } from '../src/paint/pigments.js'
import { verdict } from '../src/game/words.js'
import { toRGB, toLab, shown } from '../src/paint/light.js'
const later = (n, salt = 7) => next(WAY.length + n, salt), flakes = (parts) => Object.keys(parts).filter((k) => PIGMENTS[k].flake)

test('every colour can be made from the tubes on the table, a screen can show it, and it is none of the tubes', () => {
  const all = [...WAY.map((_, n) => next(n)), ...Array.from({ length: 150 }, (_, i) => later(i)), ...Array.from({ length: 60 }, (_, i) => today(new Date(2026, 11, 26 + i, 12)))]
  for (const c of all) {
    for (const k in c.parts) assert.ok(c.tubes.includes(k) && PIGMENTS[k]); assert.ok(shown(toRGB(mix(c.parts))), JSON.stringify(c.parts)); assert.equal(new Set(c.tubes).size, c.tubes.length); assert.ok(judge(c.parts, c.parts).all < 1e-6)
    for (const t of c.tubes) assert.ok(judge(c.parts, { [t]: 1 }).all > 8, `${t} alone is too close to ${JSON.stringify(c.parts)}`)
  }
})
test('it ramps up: first only the right tubes, then one too many, then two, then those that gleam, and then the whole box for every colour', () => {
  assert.equal(BOX.length, 25); assert.equal(new Set(BOX).size, 25); const w = WAY.map((_, n) => next(n)); assert.deepEqual(w.map((c) => c.wrong), [0, 0, 0, 0, 0, 1, 1, 2, 2, 2, 0, 0, 1, 1, 2, 1, 2, 2])
  for (const c of w) assert.equal(c.tubes.length, Object.keys(c.parts).length + c.wrong); assert.ok(w.slice(0, 10).every((c) => !flakes(c.parts).length) && w.slice(10).every((c) => flakes(c.parts).length === 1))
  assert.deepEqual(w.flatMap((c) => c.fresh).sort(), [...BOX].sort(), 'every tube is new once'); assert.ok(w.every((c) => c.fresh.length)); for (let n = 0; n < 40; n++) { assert.equal(later(n).tubes, BOX); assert.equal(later(n).wrong, null) } assert.ok(later(0).first && !later(1).first)
})
test('with the whole box it gets crazier: more paints, and several effects in one', () => {
  const of = (a, b) => Array.from({ length: b - a }, (_, i) => later(a + i).parts), many = (l) => l.reduce((s, p) => s + flakes(p).length, 0) / l.length; assert.ok(many(of(0, 8)) < 0.6); assert.ok(many(of(20, 60)) > 1.2); assert.ok(of(20, 60).some((p) => flakes(p).length === 3))
  for (let m = 0; m < 60; m++) { const { parts } = later(m), { effects, paints } = plan(m); assert.equal(Object.keys(parts).length, paints); assert.equal(flakes(parts).length, effects) }
})
test('today is the same for everybody, and tomorrow is another one', () => {
  const a = new Date(2026, 11, 26, 8), b = new Date(2026, 11, 26, 23), c = new Date(2026, 11, 27, 1); assert.equal(day(a), 0); assert.deepEqual(today(a), today(b)); assert.notDeepEqual(today(a).parts, today(c).parts); assert.equal(today(a).tubes.length, Object.keys(today(a).parts).length + 2)
})
test('the wrong ones are tempting: they look like what is in it', () => { assert.deepEqual(decoys({ yellow: 2, cerulean: 1 }, 2).sort(), ['lemon', 'teal']); assert.ok(decoys({ gold: 3, rose: 0.3 }, 2).every((k) => ['copper', 'ember', 'red', 'magenta', 'silver'].includes(k))) })
test('twice as much of everything is the same colour; the steps say in what they differ', () => {
  const p = { yellow: 2, phthalo: 0.3, white: 1 }; assert.ok(judge(p, { yellow: 4, phthalo: 0.6, white: 2 }).all < 1e-6)
  assert.ok(judge(p, { ...p, white: 4 }).light > 2); assert.ok(judge({ red: 1, white: 1 }, { red: 1, white: 1, umber: 1 }).vivid < -2); assert.ok(judge({ glitter: 3, rose: 0.5 }, { glitter: 1.5, pearl: 1.5, rose: 0.5 }).glitter < -2)
})
test('they are beautiful often: most of them are clear and luminous, and from all round the wheel', () => {
  const l = Array.from({ length: 300 }, (_, i) => later(i, 5)).filter((c) => c.kind === 'clear').map((c) => toLab(mix(c.parts))), v = l.map((x) => Math.hypot(x[1], x[2])).sort((a, b) => a - b); assert.ok(v[v.length >> 1] > 40, `half of them are more vivid than ${v[v.length >> 1]}`)
  const way = Array(6).fill(0); for (const x of l) way[Math.floor((((Math.atan2(x[2], x[1]) * 180) / Math.PI + 360) % 360) / 60)]++; assert.ok(Math.min(...way) > l.length / 14, `from all sides: ${way}`)
})
test('flakes make it change with the light, and it only fits if it fits under every angle', () => {
  const p = { silver: 3, magenta: 0.6 }, q = seen(look(p)).map((c) => c.reduce((a, b) => a + b)); assert.ok(q[0] > 1.6 * q[1] && q[1] > 1.2 * q[2]); assert.ok(judge(p, { silver: 6, magenta: 1.2 }).all < 1e-6); assert.equal(judge(p, p).angles.length, 3)
  const s = seen(look({ shift: 3, black: 0.4 })); assert.ok(s[0][0] > s[0][1] && s[2][1] > s[2][0], 'violet towards the light, green away from it')
})
test('each kind changes in its own way: metal in brightness, pearl in hue and hardly in brightness', () => {
  const of = (p) => seen(look(p)).map((c) => ({ y: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], warm: (c[0] - c[2]) / (c[0] + c[1] + c[2]) })), m = of({ silver: 1 }), p = of({ pearl: 1 }), s = seen(look({ shift: 1 }))
  assert.ok(m[0].y > 5 * m[2].y); assert.ok(p[0].y < 2.2 * p[2].y); assert.ok(p[0].warm > p[1].warm && p[1].warm > p[2].warm && p[0].warm - p[2].warm > 0.08); assert.ok(s[0][2] > s[0][1] && s[1][2] > s[1][0] && s[2][1] > s[2][2])
})
test('holographic is no pearl: the rainbow is counted, and the words say when it is missing', () => {
  const p = { holo: 3, violet: 0.12 }, d = judge(p, { pearl: 3, violet: 0.12 }), r = judge({ holo: 2, silver: 1 }, { holo: 1, silver: 2 }); assert.ok(d.rainbow < -14 && d.all > 14, `${d.all}`); assert.match(verdict(d).say, /less rainbow/); assert.ok(r.rainbow < -4 && r.rainbow > d.rainbow)
  assert.equal(judge({ pearl: 3, rose: 0.4 }, { pearl: 2, rose: 0.4 }).rainbow, 0); assert.equal(look(p).spark.length, 4); assert.equal(next(WAY.length - 1).kind, 'holo')
})
