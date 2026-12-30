// What it sounds like, close up. Real recordings, cut into small pieces (tools/sounds): soft paint, a blade on glass, tubes, the airbrush, tape. What goes on for a while is put together from grains of a tenth of a second while it happens,
// so it follows the hand: how fast it goes, how much paint lies under the blade, how far the tape is off. Everything stands in the same small room.
import { CUT_MORE, KIT, MORE, NOTE } from './game/kit.js'
import { Keeper } from './sound/keeper.js'
import { body, buffer, room } from './sound/room.js'
const { max, min, random, floor, abs } = Math, any = (a, b) => a + random() * (b - a), CHORD = { D3: 146.83, A3: 220, D4: 293.66, E4: 329.63, F4: 349.23, 'F#4': 369.99, A4: 440, B4: 493.88, D5: 587.33, 'F#5': 739.99, A5: 880, D6: 1174.66 }
/** How loud each is next to the stirring, which is what one hears most and what everything else goes by: tubes and airbrush a little above it, the palette, the cloth and the tools too, the tape and the notes at the end clearly, birds, tube and candle far below. (Every one of them recorded by itself and compared as an ear hears it.) */
const LEVEL = { squirt: 0.034, drop: 0.044, foil: 0.11, land: 0.075, cloth: 0.034, squeak: 0.034, tool: 0.042, edge: 0.048, spray: 0.085, tape: 0.10, key: 0.062, bowl: 0.07, match: 0.08, clink: 0.1, switch: 0.6, birds: 0.14, hum: 0.3, crackle: 0.18 }, LOW = 0.075
/** Which dab on the sound panel each of them belongs to. */
const PART = { squirt: 'tubes', drop: 'tubes', foil: 'tubes', spray: 'spray', tape: 'tape', cloth: 'cloth', squeak: 'cloth', land: 'flip', key: 'notes', bowl: 'notes', switch: 'buttons', tool: 'buttons', edge: 'buttons', match: 'buttons', clink: 'buttons' }
const COUNT = {}, count = (l) => { for (const k in l) { const n = k.replace(/\d+$/, ''); if (n !== k) COUNT[n] = (COUNT[n] || 0) + 1 } }; count(KIT)
/**
 * One of the dials: how loud, how dull, how far to the left. It is only turned when it is to stand somewhere else than it was told last, and at most thirty times a second. Safari writes every order down and crosses none of them out as long as nothing sounds there, but reads the whole list with each new one:
 * told in every picture, it took longer over that after ten quiet minutes than over the paint. is: where it stands; up, down: how quickly it gets there; near, part: how much of a difference nobody hears.
 */
export const dial = (p, is, { up = 0.05, down = up, near = 0, part = 0.02 } = {}) => { let at = -1; return (v, t) => { if (v === is || (v !== 0 && ((t >= at && t - at < 0.03) || abs(v - is) <= near + part * abs(is)))) return; p.setTargetAtTime(v, t, v > is ? up : down); is = v; at = t } }
export class Sound {
  /** part(name): how much of that somebody wants to hear, 1 as it comes (game/mixer.js). aloud, tell: see sound/keeper.js. */
  constructor(url, part = () => 1, { aloud = false, tell } = {}) {
    Object.assign(this, { url, part, on: true, kit: null, beds: {}, late: [0, 0], last: {}, v: 1, around: false, wants: false, coming: false, lost: 0, again: 0, echoes: {}, odd: '' }); this.keeper = new Keeper((c) => this._build(c), { aloud, tell })
    for (const k of ['hit', 'bed', 'weave', 'thud', 'whoosh', 'place', 'head', 'mute', 'loud', 'bell']) { const f = this[k]; this[k] = (...a) => { try { return f.apply(this, a) } catch (e) { this.odd ||= `${k}: ${e?.message || e}`.slice(0, 90) } } } // whatever goes wrong with the sound, the game goes on
  }
  /** Browsers only allow it after a touch or a key; the keeper sees to that, and to it that it does not stop again. */
  get c() { return this.keeper.c }
  /** Can anything be heard just now? What is started while its time stands still would all come at once later. */
  get ready() { return !!this.kit && this.keeper.ready }
  /** Is everything here that somebody wants to hear? */
  get whole() { return !!this.kit && (!this.wants || !!this.kit[1]) }
  /** Everything that sounds goes through this. It is built again for every new context, so nothing may be left of the one before; only the recordings stay. */
  _build(c) {
    const k = c.createDynamicsCompressor(), out = (this.out = c.createGain()), echo = (b) => Object.assign(c.createConvolver(), { normalize: false, buffer: b }); out.gain.value = this.on ? this.v : 0; k.threshold.value = -14; k.ratio.value = 4; k.attack.value = 0.004; k.release.value = 0.16; out.connect(k).connect(c.destination)
    const [far, near] = (this.echoes[c.sampleRate] ||= [buffer(c, room()), buffer(c, body())]), r = c.createGain(); this.room = echo(far); r.gain.value = 0.34; this.room.connect(r).connect(out); this.body = echo(near); this.melt = c.createGain(); this.melt.gain.value = 0; this.melts = dial(this.melt.gain, 0, { up: 0.12, near: 0.01 }); this.body.connect(this.melt).connect(out)
    Object.assign(this, { beds: {}, hand: null, next: 0 }); if (this.around) { this.around = false; this.head(true) } this.load()
  }
  /** Sends for the recordings, and for the second half of them only when somebody wants any of it. What gets lost on the way is sent for again, each time a little later. */
  async load() {
    const { kit } = this, n = kit ? 1 : 0; if (this.coming || !this.c || (kit && (!this.wants || kit[1])) || performance.now() < this.again) return
    this.coming = true; const a = await Promise.race([this._file(n ? this.url.replace(/kit\.mp3.*/, `more.mp3?${CUT_MORE}`) : this.url, n), new Promise((y) => setTimeout(y, 30000, null))]); this.coming = false
    if (!a) return void (this.again = performance.now() + 1000 * 2 ** min(5, this.lost++)); this.lost = 0; if (!n) this.kit = [a]; else { this.kit[1] = a; for (const k in MORE) KIT[k] = [...MORE[k], 1]; count(MORE) } return this.load()
  }
  async _file(url, n) {
    try {
      const d = await (await fetch(url)).arrayBuffer(), a = await new Promise((y, n) => { const p = this.c.decodeAudioData(d, y, n); p?.catch?.(n) }), x = a.getChannelData(0); let i = 0; for (let j = 0; j < a.sampleRate * 0.3; j++) if (abs(x[j]) > abs(x[i])) i = j
      this.late[n] = i / a.sampleRate - 0.1; return a // some browsers begin an mp3 a little later: the click at its beginning says how much
    } catch { return null }
  }
  /** Everything else one can mix in. */
  more() { this.wants = true; this.load() }
  /** For headphones: what the hand does is heard where it is, as if one had one's head over the middle of the glass. x, y: from -1 to 1. */
  place(x, y) { const { hand: h, c } = this; if (!h || !this.around) return; const l = max(0.28, Math.hypot(x, y)), k = Math.hypot(x, y) > 1e-3 ? l / Math.hypot(x, y) : 0, t = c.currentTime; h.x(k ? x * k : 0, t); h.z(k ? -y * k : -l, t); h.close(1.3 - 0.38 * min(1.3, l), t) }
  head(on) {
    if (on === this.around && (!on || this.hand)) return; this.around = on; if (!this.c) return; const { c } = this
    if (on && !this.hand && c.createPanner) { const h = c.createPanner(); if (!h.positionX) return; Object.assign(h, { panningModel: 'HRTF', distanceModel: 'linear', rolloffFactor: 0 }); h.positionY.value = -0.12; h.positionZ.value = -0.3; h.near = c.createGain(); h.near.connect(h).connect(this.out); h.x = dial(h.positionX, 0, { near: 0.01 }); h.z = dial(h.positionZ, -0.3, { near: 0.01 }); h.close = dial(h.near.gain, 1, { near: 0.01 }); this.hand = h; this.place(0, 0.3) }
    for (const b of Object.values(this.beds)) b.loud(0, c.currentTime); this.beds = {}
    this.body.disconnect(); this.melt.disconnect(); this.body.connect(this.melt).connect(on && this.hand ? this.hand.near : this.out)
  }
  _out(pan, wet, lp, hand) { const { c } = this, g = c.createGain(), near = hand && this.around && this.hand, p = !near && c.createStereoPanner?.(); let h = g; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.4; g.connect(f); h = f; g.f = f } if (p) { p.pan.value = pan; h.connect(p); h = p; g.p = p } h.connect(near ? near.near : this.out); if (hand) h.connect(this.body); const w = c.createGain(); w.gain.value = wet; h.connect(w).connect(this.room); g.all = [g, g.f, g.p, w].filter(Boolean); return g }
  /** Where one of the textures sounds: made when it is first heard, louder and softer from then on, and gone when it has been silent for a while. to: how loud exactly; much: how much of it one hears, for the panel. */
  _bed(as, much, to, pan, lp, wet, hand) {
    const { beds, c } = this, t = c.currentTime, heard = much > 3e-4; let b = beds[as]; if (!b) { if (!heard) return null; const g = this._out(pan, wet, lp, hand); g.gain.value = 0; b = beds[as] = { g, next: 0, loud: dial(g.gain, 0, { up: 0.018, down: 0.045 }), side: g.p && dial(g.p.pan, pan, { near: 0.012, part: 0 }), dull: dial(g.f.frequency, lp, { up: 0.04, near: 4, part: 0.015 }) } }
    b.much = heard ? much : 0; if (!heard) { b.loud(0, t); b.next = 0; if (t - b.since > 4) { for (const n of b.g.all) n.disconnect(); delete beds[as] } return null }
    b.since = t; b.loud(to, t); b.side?.(pan, t); b.dull(lp, t); return b
  }
  /** One of the pieces, once. name: with its number, or without: then any of them, but not the same twice in a row. */
  hit(name, much = 1, { rate = 1, pan = 0, wet = 0.6, at = 0, lp = 0, from = 0, long = 9, hand = false } = {}) {
    if (!this.ready) return; let k = name; if (!KIT[k]) { const n = COUNT[name]; if (!n) return; let i = floor(random() * n); if (n > 1 && i === this.last[name]) i = (i + 1) % n; this.last[name] = i; k = name + i }
    if (!KIT[k]) return; const n0 = k.replace(/\d+$/, ''); if (!hand) much *= (LEVEL[n0] ?? 1) * (PART[n0] ? this.part(PART[n0]) : 1); if (much < 1e-4) return; const { c } = this, s = c.createBufferSource(), t = c.currentTime + at, g = this._out(pan, wet, lp, hand), [a, l, f = 0] = KIT[k], d = min(long, l - from); s.buffer = this.kit[f]; s.playbackRate.value = rate; g.gain.setValueAtTime(much, t); if (d < l - from) { g.gain.setValueAtTime(much, t + (d * 0.7) / rate); g.gain.linearRampToValueAtTime(0, t + d / rate) } s.connect(g); s.start(t, a + this.late[f] + from, d); return s
  }
  /** A texture that goes on while something goes on: how loud it is this moment; rate: higher or lower; lp: how dull; at: where in the recording to take from (0 to 1), or anywhere; as: its own name, where the same recording is used for two things. */
  bed(name, much, { rate = 1, pan = 0, lp = 12000, at = null, wet = 0.45, grain = 0.15, hand = false, as = name } = {}) {
    if (!this.ready || !KIT[name]) return; much *= (LEVEL[name] ?? 1) * (PART[name] ? this.part(PART[name]) : 1); const { c } = this, t = c.currentTime, b = this._bed(as, much, much, pan, lp, wet, hand); if (!b) return
    if (b.next < t) b.next = t; const [a, l, f = 0] = KIT[name]; while (b.next < t + 0.09) { const d = grain * any(0.8, 1.25), s = c.createBufferSource(), g = c.createGain(), r = rate * any(0.95, 1.06), o = max(0, l - d * r - 0.01), from = at === null ? random() * o : min(o, max(0, at * o + any(-0.02, 0.02))); s.buffer = this.kit[f]; s.playbackRate.value = r; g.gain.setValueAtTime(0, b.next); g.gain.linearRampToValueAtTime(1, b.next + d * 0.5); g.gain.linearRampToValueAtTime(0, b.next + d); s.connect(g).connect(b.g); s.start(b.next, a + this.late[f] + from, d * r + 0.01); b.next += d * 0.5 }
  }
  /** All the textures under the hand as one. They breathe together: every grain of one has its like in all the others, at the same moment, just as long, just as much higher or lower, just as loud. The more there are, the more of them one hears through the same body, and together they are hardly louder than one. all: [name, how much, how dull, rate] */
  weave(all, { pan = 0, wet = 0.45, grain = 0.15 } = {}) {
    if (!this.ready) return; const { c, beds } = this, t = c.currentTime, on = all.filter(([n, a]) => a > 3e-4 && KIT[n]), sum = on.reduce((s, [, a]) => s + a, 0), power = on.reduce((s, [, a]) => s + a * a, 0), many = power ? min(1, (sum * sum) / power - 1) : 0, even = power ? (max(...on.map(([, a]) => a)) / Math.sqrt(power)) ** 0.8 : 1
    this.melts(0.62 * many, t); for (const [n, a, lp] of all) if (KIT[n]) this._bed(n, a, a * even * (1 - 0.22 * many), pan, lp, wet, true)
    if (!on.length) { this.next = 0; return } if (!(this.next > t)) this.next = t
    while (this.next < t + 0.09) {
      const at = this.next, d = (grain + 0.09 * many) * any(0.8, 1.25), high = any(0.95, 1.06), loud = 1 + many * any(-0.15, 0.11)
      for (const [n, , , rate] of on) { const [a, l, f = 0] = KIT[n], r = rate * high, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.kit[f]; s.playbackRate.value = r; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + d * 0.5); g.gain.linearRampToValueAtTime(0, at + d); s.connect(g).connect(beds[n].g); s.start(at, a + this.late[f] + random() * max(0, l - d * r - 0.01), d * r + 0.01) }
      this.next += d * 0.5
    }
  }
  /** Something heavy is set down: the low part, which no small recording has. */
  thud(much = 0.4, low = 78, long = 0.16, part = 'flip') { if (!this.keeper.ready) return; much *= LOW * this.part(part); const { c } = this, t = c.currentTime, o = c.createOscillator(), g = this._out(0, 0.3, 0); o.frequency.setValueAtTime(low * 1.6, t); o.frequency.exponentialRampToValueAtTime(low, t + 0.04); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(much, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + long); o.connect(g); o.start(t); o.stop(t + long + 0.05) }
  /** Air: the glass is turned over. Soft and low, more felt than heard. */
  whoosh(long = 0.8, much = 0.10) {
    if (!this.keeper.ready) return; const { c } = this, t = c.currentTime, n = floor(c.sampleRate * long), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l += (random() * 2 - 1 - l) * 0.05; d[i] = l * 7 }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = this._out(0, 0.4, 0); s.buffer = b; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(150, t); f.frequency.linearRampToValueAtTime(420, t + long * 0.5); f.frequency.linearRampToValueAtTime(140, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(much * LOW * this.part('flip'), t + long * 0.45); g.gain.linearRampToValueAtTime(0, t + long); s.connect(f).connect(g); s.start(t)
  }
  /** A note on the kalimba (or the bowl). */
  note(hz, much = 0.3, at = 0, pan = 0, of = 'key', more = {}) { const k = of === 'bowl' ? 'bowl0' : hz > 300 ? 'key1' : 'key0'; this.hit(k, much, { rate: hz / NOTE[k], at, pan, wet: 1.1, lp: of === 'bowl' ? 0 : 5200, ...more }) }
  /** What a seam sounds like. Gone: a chord that opens, with glass above it. Close, up to four steps: two warm notes that go well together, the closer the higher. Further off: two dull ones that do not. */
  seam(steps) {
    if (!this.c) return; const N = CHORD
    if (steps < 1) { [['D3', 0], ['A3', 0.02], ['D4', 0.11], ['F#4', 0.22], ['A4', 0.33], ['D5', 0.46]].forEach(([n, at], i) => this.note(N[n], 0.22 - i * 0.012, at, (i % 2 ? 1 : -1) * 0.12 * i)); this.note(N.D5, 0.11, 0.30, 0, 'bowl'); this.note(N.A5, 0.055, 0.62, 0.3, 'bowl'); if (steps < 0.3) this.note(N.D6, 0.06, 0.9, -0.3, 'bowl') }
    else if (steps < 4) { const [a, b] = steps < 2 ? ['A4', 'D5'] : steps < 3 ? ['F#4', 'A4'] : ['D4', 'F#4']; this.note(N.D3, 0.20); this.note(N[a], 0.30, 0.02, -0.25); this.note(N[b], 0.28, 0.17, 0.25) }
    else { this.hit('key0', 0.30, { rate: 0.62, lp: 900, pan: -0.3, wet: 0.5 }); this.hit('key0', 0.26, { rate: 0.62 * 2 ** (min(1.5, 0.7 + steps * 0.02) / 12), lp: 800, at: 0.10, pan: 0.3, wet: 0.5 }) }
  }
  /** Something of one's own is better than ever before; or a new tube joins the box. */
  better(at = 0) { const N = CHORD; this.note(N.A5, 0.12, at, 0.2); this.note(N.D6, 0.12, at + 0.09, -0.1) }
  welcome(at = 0) { const N = CHORD; this.hit('clink', 0.35, { rate: 1.25, at }); this.note(N.D5, 0.14, at + 0.05, 0.3); this.note(N['F#5'], 0.12, at + 0.15, 0.35) }
  /** A light goes on, each in its own way. */
  light(name) { this.hit('switch', 0.065, { rate: name === 'candle' ? 0.9 : 1 }); if (name === 'candle') this.hit('match', 0.55, { at: 0.12, pan: 0.5 }); if (name === 'tube') for (const [t, m] of [[0.36, 0.20], [0.56, 0.26], [0.70, 0.16], [0.84, 0.30]]) this.hit('clink', m, { at: t, rate: any(1.5, 1.8), long: 0.12, wet: 0.9 }) }
  /** For whoever hears nothing: a bell of nothing but a few tones. It rings without any recording and past every volume but the one of the device itself. */
  bell(much = 0.3) { const { c } = this; if (!c) return; const t = c.currentTime + 0.03, g = c.createGain(); g.gain.value = much; g.connect(c.destination); for (const [f, a, l] of [[587.33, 0.5, 2.2], [880, 0.3, 1.7], [1174.66, 0.28, 1.4], [1762, 0.12, 0.9]]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + 0.008); e.gain.exponentialRampToValueAtTime(0.0004, t + l); o.connect(e).connect(g); o.start(t); o.stop(t + l + 0.05) } }
  mute(m) { this.on = !m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : this.v, this.c.currentTime, 0.02) }
  /** How loud all of it is: 1 as it comes. */
  loud(v) { this.v = v; if (this.c && this.on) this.out.gain.setTargetAtTime(v, this.c.currentTime, 0.05) }
}
