import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Blend, DABS, GROUPS, MIXES, SOUNDS } from '../src/game/mixer.js'
import { EVEN, KIT, MORE, NOTE } from '../src/game/kit.js'
import { Loose, SETS } from '../src/game/loose.js'
import { PIGMENTS } from '../src/paint/pigments.js'
const later = (b, s, dt = 1 / 60) => { for (let t = 0; t < s; t += dt) b.step(dt); return b }, has = (n) => n in KIT || n in MORE || `${n}0` in KIT || `${n}0` in MORE

test('every dab has a sound, and every paint it is squeezed from is in the box', () => {
  const as = { glide: 'blade', lotion: 'paint', clock: 'tick' }; for (const g of GROUPS) { assert.ok(Object.keys(g.all).length <= 8, 'they fit on a phone'); for (const [k, [name, dab]] of Object.entries(g.all)) { assert.ok(name && Object.keys(dab).every((p) => PIGMENTS[p]), k); if (g.key !== 'rest' && k !== 'light') assert.ok(has(as[k] || k), `there is no ${k}`) } }
  for (const [k, [, dab, is]] of Object.entries(MIXES)) { assert.ok(Object.keys(dab).every((p) => PIGMENTS[p])); for (const n in is || {}) assert.ok(SOUNDS[n], `${k}: ${n}`) } assert.equal(new Set(DABS.map(([k]) => k)).size, DABS.length); assert.ok(Object.values(EVEN).every((v) => v > 0.1 && v < 6)); assert.ok(NOTE.key0 > 0)
  const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/sound.js', import.meta.url), 'utf8'); for (const [, n] of src.matchAll(/(?:hit|bed)\('([a-z]+)'/g)) assert.ok(has(n), `the game plays ${n}, and there is none`)
})
test('it comes as the house blend, and nothing is written down as long as nobody changes it', () => {
  const b = new Blend(); assert.equal(b.save(), undefined); assert.ok(b.of('lotion') > 0 && b.of('squelch') === 0); b.set('butter', 60); assert.deepEqual(new Blend(b.save()).is, b.is); b.take('house'); assert.equal(b.save(), undefined)
})
test('sounds fade in and out, several at once, and twice as far up is four times as loud', () => {
  const b = new Blend({ is: { lotion: 40, tape: 50 }, s: 1 }), one = (40 / 160) ** 2; assert.ok(Math.abs(b.of('lotion') - one) < 1e-9 && b.of('tape') === 1); b.set('butter', 40); b.set('foam', 80); b.set('lotion', 0); later(b, 0.1); assert.ok(b.of('butter') > 0.05 * one && b.of('butter') < 0.5 * one, 'not all at once'); later(b, 5); assert.ok(Math.abs(b.of('butter') / one - 1) < 0.01 && Math.abs(b.of('foam') / one - 4) < 0.03); assert.equal(b.of('lotion'), 0); assert.deepEqual(b.on('paint').map(([k]) => k).sort(), ['butter', 'foam'])
})
test('come and go: every sound swells and fades by itself, never the tools, and never the one that is being set', () => {
  const b = new Blend(); b.come = true; b.set('butter', 50); b.set('foam', 50); b.held = 'foam'; later(b, 8); let lo = 9, hi = 0; for (let i = 0; i < 900; i++) { b.step(1 / 20); lo = Math.min(lo, b.of('butter') * 10.24); hi = Math.max(hi, b.of('butter') * 10.24); assert.ok(Math.abs(b.of('foam') * 10.24 - 1) < 0.02); assert.ok(Math.abs(b.of('tape') - 1) < 0.02) } assert.ok(lo < 0.25 && hi > 0.8, `${lo} to ${hi}`)
})
test('a whole blend keeps what somebody has set for the tools; a surprise is always something', () => {
  const b = new Blend(); b.set('tape', 80); b.set('spray', 0); b.take('fireside'); assert.equal(b.get('tape'), 80); assert.equal(b.get('spray'), 0); assert.ok(b.get('purr') && !b.get('spoon') && b.more); for (let i = 0; i < 60; i++) { b.take('dice'); const of = (g) => Object.keys(b.is).filter((k) => SOUNDS[k].group === g).length; assert.ok(of('blade') >= 1 && of('paint') >= 1 && of('glass') >= 1 && of('room') <= 2) }
  assert.equal(new Blend({ is: { nonsense: 50, butter: 900 } }).get('butter'), 100); assert.equal(new Blend({ is: { butter: 10, tape: 50 } }).get('butter'), 32, 'what was written down on the coarse scale still sounds the same'); assert.equal(new Blend({ is: { butter: 10, tape: 50 } }).get('tape'), 50)
})
test('by itself the knife squeezes, stirs, scrapes and begins again, stays on the glass, and lets go at once', () => {
  for (const s of SETS) assert.ok(s.length >= 3 && s.length <= 4 && s.every((k) => PIGMENTS[k])); globalThis.document ??= { hidden: false }
  const seen = { colors: 0, tubes: 0, ways: 0, wiped: 0 }, K = { down: false, put(p, tool) { this.down = true; this.tool = tool; this.want = p; seen.ways++ }, up() { this.down = false } }, tube = () => ({ jobs: [], pressed: false, hold() {}, squeeze() { this.jobs.push(1); this.pressed = true; seen.tubes++ }, back() { this.pressed = false; this.jobs = [] } })
  const g = { knife: K, tubes: [tube(), tube(), tube()], glass: { on: [0, 0, 0] }, wiping: undefined, others() { seen.colors++ } }, l = new Loose(g); let far = 0; for (let t = 0; t < 420; t += 1 / 30) { l.step(1 / 30); if (K.down) far = Math.max(far, Math.abs(K.want[0]), Math.abs(K.want[1])) }
  assert.ok(seen.colors >= 2 && seen.tubes >= 9 && seen.ways > 20, JSON.stringify(seen)); assert.ok(far < 5.2, `never further than ${far}`); while (!l.now?.way) l.step(1 / 30); assert.ok(K.down); l.pause(); assert.ok(!K.down && !l.now)
})
