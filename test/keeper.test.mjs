// The keeper of the sound, in a small world of its own in which time only goes on when it is told to, and in which a tablet does to the sound what real ones do.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
const real = { setTimeout, setInterval, clearTimeout, performance: globalThis.performance, navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator') }
const put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true })
let W
/** speaker: the one loudspeaker all contexts of a page share. on: whether it really runs; who: those that have asked for it. It only starts when somebody asks who is the first, as in WebKit. */
function world({ session = true, agent = 'iPhone' } = {}) {
  W = { t: 0, timers: [], ears: {}, hidden: false, made: [], speaker: { on: false, who: new Set() }, touched: -1e9, deaf: false, never: false, last: 0, order: [] }
  put('performance', { now: () => W.t }); put('setTimeout', (f, ms = 0) => { const x = { f, at: W.t + ms }; W.timers.push(x); return x }); put('clearTimeout', (x) => (W.timers = W.timers.filter((y) => y !== x))); put('setInterval', (f, ms) => { const x = { f, at: W.t + ms, ms }; W.timers.push(x); return x })
  put('window', globalThis); put('addEventListener', (k, f) => (W.ears[k] ||= []).push(f)); put('document', { get hidden() { return W.hidden }, addEventListener: (k, f) => (W.ears[k] ||= []).push(f) })
  put('navigator', { userAgent: agent, maxTouchPoints: 5, ...(session ? { audioSession: { type: 'auto', state: 'inactive', addEventListener() {} } } : {}) }); put('Audio', class { constructor(src) { this.src = src; W.hush = this } setAttribute() {} play() { this.playing = true; return Promise.resolve() } pause() { this.playing = false } })
  put('AudioContext', class {
    constructor() { Object.assign(this, { state: 'suspended', time: 0, sampleRate: 48000, may: false }); W.made.push(this); W.order.push('new') }
    get currentTime() { return this.time }
    _to(s) { if (this.state === s) return; this.state = s; this.onstatechange?.() }
    resume() { if (W.t - W.touched < 1000) this.may = true; if (this.state === 'closed') return Promise.reject(new Error('closed')); if (this.state === 'running') return Promise.resolve(); if (!this.may || W.deaf || W.never) return new Promise(() => {}); const { speaker: s } = W; if (!s.who.size) s.on = true; s.who.add(this); this._to('running'); return Promise.resolve() }
    _off(s) { W.speaker.who.delete(this); if (!W.speaker.who.size) W.speaker.on = false; this._to(s); return Promise.resolve() }
    suspend() { return this.state === 'closed' ? Promise.reject(new Error('closed')) : this._off('suspended') }
    close() { W.order.push('close'); return this._off('closed') }
  })
}
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)) }
/** Lets so many milliseconds go by. */
const go = async (ms) => { for (const end = W.t + ms; W.t < end; ) { W.t += 10; for (const c of W.made) if (c.state === 'running' && W.speaker.on) c.time += 0.01; for (const x of W.timers.filter((x) => x.at <= W.t)) { if (x.ms) x.at += x.ms; else W.timers.splice(W.timers.indexOf(x), 1); x.f() } await settle() } }
const fire = (k, e = {}) => (W.ears[k] || []).forEach((f) => f({ type: k, ...e }))
const tap = async () => { fire('pointerdown', { pointerType: 'touch' }); await go(60); W.touched = W.t; fire('pointerup', { pointerType: 'touch' }); fire('touchend'); fire('click'); await settle() }
const interrupted = () => { for (const c of W.made) if (c.state === 'running') { W.speaker.who.delete(c); c._to('interrupted') } W.speaker.on = false }
const { Keeper } = await import('../src/sound/keeper.js')
const keeper = (o = {}) => { const built = [], said = []; const k = new Keeper((c) => built.push(c), { tell: (s) => said.push(s), ...o }); return { k, built, said } }
after(() => { put('setTimeout', real.setTimeout); put('setInterval', real.setInterval); put('clearTimeout', real.clearTimeout); put('performance', real.performance) })

test('it begins with the first touch, and a finger that only comes down is not enough', async () => {
  world(); const { k, built, said } = keeper(); await go(1000); assert.equal(k.c, null); assert.equal(k.ready, false); fire('pointerdown', { pointerType: 'touch' }); await go(2500); assert.equal(built.length, 1); assert.equal(k.c.state, 'suspended'); assert.ok(!said.includes('stopped'), 'nothing is wrong yet: the finger is still down')
  W.touched = W.t; fire('pointerup', { pointerType: 'touch' }); await go(900); assert.equal(k.state, 'well'); assert.ok(k.ready); assert.equal(built.length, 1); for (let i = 0; i < 8; i++) await tap(); assert.equal(W.made.length, 1, 'as long as it is well no touch does anything')
})
test('it says that it is running and stands still: off and on again, by itself', async () => {
  world(); const { k, built } = keeper(); await tap(); await go(1500); W.speaker.on = false; let gap = 0; for (let i = 0; i < 60; i++) { await go(50); if (!k.ready) gap += 50 } assert.ok(gap > 100, 'nothing is started while time stands still'); assert.ok(gap < 1500, `that is not for long: ${gap} ms`); assert.equal(k.state, 'well'); assert.ok(W.speaker.on && k.ready); assert.equal(built.length, 1, 'the same one'); assert.match(k.told, /stands still 1/)
})
test('interrupted, and deaf for a while: it is asked again until it comes back', async () => {
  world(); const { k, built, said } = keeper(); await tap(); await go(1500); interrupted(); W.deaf = true; await go(4000); assert.equal(k.state, 'stopped'); assert.ok(said.includes('stopped')); W.deaf = false; await go(5000); assert.equal(k.state, 'well'); assert.equal(built.length, 1)
})
test('in the background it is switched off, nothing is tried there, and it comes back', async () => {
  world(); const { k, built } = keeper(); await tap(); await go(1500); W.hidden = true; fire('visibilitychange'); await go(60000); assert.equal(k.c.state, 'suspended'); assert.equal(k.ready, false); assert.equal(built.length, 1); W.hidden = false; fire('visibilitychange'); await go(1200); assert.equal(k.state, 'well'); assert.ok(k.ready); assert.equal(built.length, 1)
  // the same when the system was quicker than the page and has only taken the loudspeaker away
  W.hidden = true; const c = k.c, off = c.suspend; c.suspend = () => new Promise(() => {}); fire('visibilitychange'); W.speaker.on = false; await go(30000); assert.equal(c.state, 'running'); c.suspend = off; W.hidden = false; fire('visibilitychange'); await go(1200); assert.equal(k.state, 'well'); assert.ok(W.speaker.on)
})
test('the old one never comes back: with a touch there is a new one, and the old one is closed first', async () => {
  world(); const { k, built, said } = keeper(); await tap(); await go(1500); const old = k.c; interrupted(); old.resume = () => new Promise(() => {}); await go(3000); assert.equal(k.state, 'stopped'); W.order = []; await tap(); await go(700); if (k.state !== 'well') { await tap(); await go(900) }
  assert.equal(k.state, 'well'); assert.equal(built.length, 2); assert.notEqual(k.c, old); assert.equal(old.state, 'closed'); assert.deepEqual(W.order, ['close', 'new'], 'or the new one would share a loudspeaker that is off'); assert.equal(said.at(-1), 'well'); assert.match(k.told, /made anew 1/)
})
test('nothing starts at all: it says so, and does not make a new one with every touch', async () => {
  world(); W.never = true; const { k, said } = keeper(); for (let i = 0; i < 40; i++) { await tap(); await go(400) } assert.equal(k.state, 'refused'); assert.ok(said.includes('refused')); assert.ok(W.made.length < 8, `${W.made.length} of them`); W.never = false; await go(9000); assert.equal(k.state, 'well', 'and should it come after all, that is noticed')
})
test('somebody hears nothing: made anew, and from then on it plays when the device is set to silent', async () => {
  world(); const { k, built } = keeper(); await tap(); await go(1500); assert.equal(navigator.audioSession.type, 'auto', 'not without being asked: other music would stop'); W.touched = W.t; let runs = null; k.mend().then((r) => (runs = r)); await go(1500); assert.equal(runs, true); assert.equal(built.length, 2); assert.equal(navigator.audioSession.type, 'playback'); assert.ok(k.aloud); k.loudly(false); assert.equal(navigator.audioSession.type, 'auto')
  W.never = true; runs = null; W.touched = W.t; k.mend().then((r) => (runs = r)); await go(4000); assert.equal(runs, false)
})
test('whoever wanted that once has it from the first sound on; older systems get half a second of silence to go by', async () => {
  world(); keeper({ aloud: true }); await tap(); assert.equal(navigator.audioSession.type, 'playback')
  world({ session: false }); const { k } = keeper(); await tap(); await go(1000); assert.equal(W.hush, undefined); W.touched = W.t; k.mend(); await go(500); assert.ok(W.hush.playing && W.hush.loop); W.hidden = true; fire('visibilitychange'); assert.ok(!W.hush.playing); W.hidden = false; fire('visibilitychange'); assert.ok(W.hush.playing)
  world({ session: false, agent: 'Windows' }); const o = keeper(); await tap(); o.k.mend(); await go(500); assert.equal(W.hush, undefined, 'only there')
})
