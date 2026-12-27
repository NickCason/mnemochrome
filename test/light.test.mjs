import { test } from 'node:test'
import assert from 'node:assert/strict'
import { differenceCiede2000 } from 'culori'
import { steps, toLab, toRGB, rgbLab, hex, unhex, WHITE, toXYZ, XYZ, BANDS, LIGHTS, labIn, nextTo } from '../src/paint/light.js'
import { apartIn } from '../src/game/colours.js'
import { PIGMENTS, mix } from '../src/paint/pigments.js'
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ''} ${a} is not ${b}`)

test('what gives back everything is white, and grey is grey', () => {
  toXYZ(Array(12).fill(1)).forEach((x, i) => near(x, WHITE[i], 1e-9)); assert.equal(hex(toRGB(Array(12).fill(1))), '#ffffff')
  for (const r of [0.05, 0.2, 0.5, 0.8]) { const [, a, b] = toLab(Array(12).fill(r)); near(a, 0, 0.02); near(b, 0, 0.02) }
})
test('steps are those of CIEDE2000 (a few of the pairs of Sharma, Wu and Dalal, and a thousand against culori)', () => {
  for (const [p, q, d] of [[[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425], [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1.0], [[50, 2.5, 0], [73, 25, -18], 27.1492], [[50, 2.5, 0], [50, 3.1736, 0.5854], 1.0], [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644], [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082], [[22.7233, 20.0904, -46.694], [23.0331, 14.973, -42.5619], 2.0373]]) near(steps(p, q).all, d, 1e-4)
  const E = differenceCiede2000(); let s = 1; const r = () => (s = (s * 48271) % 2147483647) / 2147483647
  for (let i = 0; i < 1000; i++) { const [p, q] = [0, 1].map(() => [100 * r(), 160 * r() - 80, 160 * r() - 80]), l = ([l, a, b]) => ({ mode: 'lab65', l, a, b }); near(steps(p, q).all, E(l(p), l(q)), 1e-6) }
})
test('the way to the screen and back is the same', () => { for (const h of ['#ff0000', '#3e9e45', '#808080', '#123456']) assert.equal(hex(unhex(h)), h); near(rgbLab(unhex('#ffffff'))[0], 100, 1e-3) })
test('it mixes like paint: blue and yellow make green, white lightens, a touch of phthalo goes a long way, opposites make mud', () => {
  const lab = (p) => toLab(mix(p)), green = lab({ yellow: 1, phthalo: 0.15 }); assert.ok(green[1] < -15 && green[2] > 5, `green is ${green}`)
  assert.ok(lab({ white: 3, ultramarine: 1 })[0] > lab({ ultramarine: 1 })[0] + 20)
  assert.ok(steps(lab({ white: 20 }), lab({ white: 20, phthalo: 1 })).all > 12); assert.ok(steps(lab({ white: 20 }), lab({ white: 20, phthalo: 1 })).all > steps(lab({ white: 20 }), lab({ white: 20, cerulean: 1 })).all)
  const mud = lab({ red: 1, viridian: 1 }); assert.ok(Math.hypot(mud[1], mud[2]) < 25, `mud is ${mud}`)
  for (const k in PIGMENTS) { const one = mix({ [k]: 2 }); one.forEach((r, b) => near(r, PIGMENTS[k].gives[b], 1e-9, k)) }
})
test('the lights are the ones they are called: white lies where the tables of the CIE put it, and next to it gray stays gray', () => {
  for (const [l, x, y] of [['day', 0.3127, 0.329], ['lamp', 0.4476, 0.4074], ['tube', 0.3721, 0.3751]]) { const w = LIGHTS[l].white, s = w[0] + w[1] + w[2]; near(w[0] / s, x, 0.003, l); near(w[1] / s, y, 0.003, l) }
  for (const l in LIGHTS) { const [, a, b] = labIn(Array(12).fill(0.4), LIGHTS[l]); near(a, 0, 0.02, l); near(b, 0, 0.02, l); nextTo(LIGHTS[l])(Array(12).fill(1)).forEach((x) => near(x, 1, 1e-9, l)) }
})
test('the same paint is the same in every light, but two that only look the same by day come apart by lamplight', () => {
  for (const l in LIGHTS) near(apartIn(l, { magenta: 1, white: 3 }, { magenta: 2, white: 6 }), 0, 1e-9, l)
  const E = [0, 1, 2].map((c) => XYZ.map((v) => v[c])), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), base = []; for (const e of E) { let v = [...e]; for (const b of base) { const d = dot(v, b); v = v.map((x, i) => x - d * b[i]) } const n = Math.sqrt(dot(v, v)); base.push(v.map((x) => x / n)) }
  let u = BANDS.map((_, i) => (i % 4 < 2 ? 1 : -1)); for (const b of base) { const d = dot(u, b); u = u.map((x, i) => x - d * b[i]) } const one = Array(12).fill(0.5), two = one.map((x, i) => x + u[i] * 0.3)               // what is added cannot be seen by day
  near(steps(toLab(one), toLab(two)).all, 0, 1e-6); assert.ok(steps(labIn(one, LIGHTS.lamp), labIn(two, LIGHTS.lamp)).all > 2)
})
