// What it sounds like, close up. Real recordings, cut into small pieces (tools/sounds): soft paint, a blade on glass, tubes, the airbrush, tape. What goes on for a while is put together from grains of a tenth of a second while it happens,
// so it follows the hand: how fast it goes, how much paint lies under the blade, how far the tape is off. Everything stands in the same small room.
import { CUT_MORE, KIT, MORE, NOTE } from './game/kit.js'
const { max, min, random, floor } = Math, any = (a, b) => a + random() * (b - a), CHORD = { D3: 146.83, A3: 220, D4: 293.66, E4: 329.63, F4: 349.23, 'F#4': 369.99, A4: 440, B4: 493.88, D5: 587.33, 'F#5': 739.99, A5: 880, D6: 1174.66 }
/** How loud each is next to the stirring, which is what one hears most and what everything else goes by: tubes and airbrush a little above it, the palette, the cloth and the tools too, the tape and the notes at the end clearly, birds, tube and candle far below. (Every one of them recorded by itself and compared as an ear hears it.) */
const LEVEL = { squirt: 0.034, drop: 0.044, foil: 0.11, land: 0.075, cloth: 0.034, squeak: 0.034, tool: 0.042, edge: 0.048, spray: 0.085, tape: 0.10, key: 0.062, bowl: 0.07, match: 0.08, clink: 0.1, switch: 0.6, birds: 0.14, hum: 0.3, crackle: 0.18 }, LOW = 0.075
/** Which dab on the sound panel each of them belongs to. */
const PART = { squirt: 'tubes', drop: 'tubes', foil: 'tubes', spray: 'spray', tape: 'tape', cloth: 'cloth', squeak: 'cloth', land: 'flip', key: 'notes', bowl: 'notes', switch: 'buttons', tool: 'buttons', edge: 'buttons', match: 'buttons', clink: 'buttons' }
const COUNT = {}, count = (l) => { for (const k in l) { const n = k.replace(/\d+$/, ''); if (n !== k) COUNT[n] = (COUNT[n] || 0) + 1 } }; count(KIT)
export class Sound {
  /** part(name): how much of that somebody wants to hear, 1 as it comes (game/mixer.js). */
  constructor(url, part = () => 1) { Object.assign(this, { url, part, on: true, c: null, kit: null, beds: {}, late: [0, 0], last: {}, v: 1, around: false, wants: false }) }
  /** Browsers only allow it after a touch or a key. */
  wake() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return } const C = window.AudioContext || window.webkitAudioContext; if (!C) return
    const c = (this.c = new C()), k = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = this.on ? this.v : 0; k.threshold.value = -14; k.ratio.value = 4; k.attack.value = 0.004; k.release.value = 0.16; this.out.connect(k).connect(c.destination)
    // the room: a few early echoes from the table and the walls, and a short dull tail
    const n = floor(c.sampleRate * 0.75), b = c.createBuffer(2, n, c.sampleRate); for (let e = 0; e < 2; e++) { const d = b.getChannelData(e); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, w = (random() * 2 - 1) * Math.exp(-t * 9.5) * 0.30, a = min(1, 0.10 + t * 1.6); l += (w - l) * (1 - a * 0.86); d[i] = l } for (const [t, a] of [[0.0043, 0.5], [0.0091, -0.34], [0.0137, 0.30], [0.0212, -0.22], [0.0308, 0.17], [0.0423, -0.12]]) d[floor((t + e * 0.0011) * c.sampleRate)] += a }
    this.room = c.createConvolver(); this.room.normalize = false; this.room.buffer = b; const r = c.createGain(); r.gain.value = 0.34; this.room.connect(r).connect(this.out)
    // and one body: the same few hundredths of a second for all that sounds under the hand at once, so that it runs into one
    const m = floor(c.sampleRate * 0.11), q = c.createBuffer(2, m, c.sampleRate); for (let e = 0; e < 2; e++) { const d = q.getChannelData(e); let l = 0, w = 0; for (let i = 0; i < m; i++) { l += (random() * 2 - 1 - l) * 0.42; d[i] = l * Math.exp((-i / c.sampleRate) * 34) * min(1, i / 90); w += d[i] * d[i] } for (let i = 0; i < m; i++) d[i] /= Math.sqrt(w) }
    this.body = c.createConvolver(); this.body.normalize = false; this.body.buffer = q; this.melt = c.createGain(); this.melt.gain.value = 0; this.body.connect(this.melt).connect(this.out); this.load()
  }
  async load() { this.kit = null; const a = await this._file(this.url, 0); if (a) this.kit = [a]; if (this.wants) this.more() }
  async _file(url, n) {
    try {
      const d = await (await fetch(url)).arrayBuffer(), a = await new Promise((y, n) => { const p = this.c.decodeAudioData(d, y, n); p?.catch?.(n) }), x = a.getChannelData(0); let i = 0; for (let j = 0; j < a.sampleRate * 0.3; j++) if (Math.abs(x[j]) > Math.abs(x[i])) i = j
      this.late[n] = i / a.sampleRate - 0.1; return a // some browsers begin an mp3 a little later: the click at its beginning says how much
    } catch { return null }
  }
  /** Everything else one can mix in: sent for when somebody wants any of it. */
  async more() { this.wants = true; if (!this.kit || this.kit[1] || this.coming) return; this.coming = true; const a = await this._file(this.url.replace(/kit\.mp3.*/, `more.mp3?${CUT_MORE}`), 1); this.coming = false; if (!a) return; this.kit[1] = a; for (const k in MORE) KIT[k] = [...MORE[k], 1]; count(MORE) }
  /** For headphones: what the hand does is heard where it is, as if one had one's head over the middle of the glass. x, y: from -1 to 1. */
  place(x, y) { const { hand: h, c } = this; if (!h || !this.around) return; const l = Math.max(0.28, Math.hypot(x, y)), k = Math.hypot(x, y) > 1e-3 ? l / Math.hypot(x, y) : 0, t = c.currentTime, set = (p, v) => p.setTargetAtTime(v, t, 0.05); set(h.positionX, k ? x * k : 0); set(h.positionZ, k ? -y * k : -l); set(h.positionY, -0.12); h.near.gain.setTargetAtTime(1.3 - 0.38 * Math.min(1.3, l), t, 0.05) }
  head(on) {
    if (on === this.around && (!on || this.hand)) return; this.around = on; if (!this.c) return; const { c } = this
    if (on && !this.hand && c.createPanner) { const h = c.createPanner(); if (!h.positionX) return; Object.assign(h, { panningModel: 'HRTF', distanceModel: 'linear', rolloffFactor: 0 }); h.near = c.createGain(); h.near.connect(h).connect(this.out); this.hand = h; this.place(0, 0.3) }
    for (const b of Object.values(this.beds)) b.g.gain.setTargetAtTime(0, c.currentTime, 0.05); this.beds = {}
    this.body.disconnect(); this.melt.disconnect(); this.body.connect(this.melt).connect(on && this.hand ? this.hand.near : this.out)
  }
  _out(pan, wet, lp, hand) { const { c } = this, g = c.createGain(), near = hand && this.around && this.hand, p = !near && c.createStereoPanner?.(); let h = g; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.4; g.connect(f); h = f; g.f = f } if (p) { p.pan.value = pan; h.connect(p); h = p; g.p = p } h.connect(near ? near.near : this.out); if (hand) h.connect(this.body); const w = c.createGain(); w.gain.value = wet; h.connect(w).connect(this.room); return g }
  /** One of the pieces, once. name: with its number, or without: then any of them, but not the same twice in a row. */
  hit(name, much = 1, { rate = 1, pan = 0, wet = 0.6, at = 0, lp = 0, from = 0, long = 9, hand = false } = {}) {
    if (!this.kit) return; let k = name; if (!KIT[k]) { const n = COUNT[name]; if (!n) return; let i = floor(random() * n); if (n > 1 && i === this.last[name]) i = (i + 1) % n; this.last[name] = i; k = name + i }
    if (!KIT[k]) return; const n0 = k.replace(/\d+$/, ''); if (!hand) much *= (LEVEL[n0] ?? 1) * (PART[n0] ? this.part(PART[n0]) : 1); if (much < 1e-4) return; const { c } = this, s = c.createBufferSource(), t = c.currentTime + at, g = this._out(pan, wet, lp, hand), [a, l, f = 0] = KIT[k], d = min(long, l - from); s.buffer = this.kit[f]; s.playbackRate.value = rate; g.gain.setValueAtTime(much, t); if (d < l - from) { g.gain.setValueAtTime(much, t + (d * 0.7) / rate); g.gain.linearRampToValueAtTime(0, t + d / rate) } s.connect(g); s.start(t, a + this.late[f] + from, d); return s
  }
  /** A texture that goes on while something goes on: how loud it is this moment; rate: higher or lower; lp: how dull; at: where in the recording to take from (0 to 1), or anywhere; as: its own name, where the same recording is used for two things. */
  bed(name, much, { rate = 1, pan = 0, lp = 12000, at = null, wet = 0.45, grain = 0.15, hand = false, as = name } = {}) {
    if (!this.kit || !KIT[name]) return; much *= (LEVEL[name] ?? 1) * (PART[name] ? this.part(PART[name]) : 1); const { c } = this, t = c.currentTime; let b = this.beds[as]; if (!b) { if (much < 3e-4) return; b = this.beds[as] = { g: this._out(pan, wet, lp, hand), next: 0, much: 0 }; b.g.gain.value = 0 }
    b.much = much; b.g.gain.setTargetAtTime(much, t, much > b.g.gain.value ? 0.018 : 0.045); b.g.p?.pan.setTargetAtTime(pan, t, 0.05); b.g.f.frequency.setTargetAtTime(lp, t, 0.04); if (much < 3e-4) { b.next = 0; return }
    if (b.next < t) b.next = t; const [a, l, f = 0] = KIT[name]; while (b.next < t + 0.09) { const d = grain * any(0.8, 1.25), s = c.createBufferSource(), g = c.createGain(), r = rate * any(0.95, 1.06), o = max(0, l - d * r - 0.01), from = at === null ? random() * o : min(o, max(0, at * o + any(-0.02, 0.02))); s.buffer = this.kit[f]; s.playbackRate.value = r; g.gain.setValueAtTime(0, b.next); g.gain.linearRampToValueAtTime(1, b.next + d * 0.5); g.gain.linearRampToValueAtTime(0, b.next + d); s.connect(g).connect(b.g); s.start(b.next, a + this.late[f] + from, d * r + 0.01); b.next += d * 0.5 }
  }
  /** All the textures under the hand as one. They breathe together: every grain of one has its like in all the others, at the same moment, just as long, just as much higher or lower, just as loud. The more there are, the more of them one hears through the same body, and together they are hardly louder than one. all: [name, how much, how dull, rate] */
  weave(all, { pan = 0, wet = 0.45, grain = 0.15 } = {}) {
    if (!this.kit) return; const { c, beds } = this, t = c.currentTime, on = all.filter(([n, a]) => a > 3e-4 && KIT[n]), sum = on.reduce((s, [, a]) => s + a, 0), power = on.reduce((s, [, a]) => s + a * a, 0), many = power ? min(1, (sum * sum) / power - 1) : 0, even = power ? (max(...on.map(([, a]) => a)) / Math.sqrt(power)) ** 0.8 : 1
    this.melt.gain.setTargetAtTime(0.62 * many, t, 0.12)
    for (const [n, a, lp] of all) { let b = beds[n]; if (!b) { if (!(a > 3e-4 && KIT[n])) continue; b = beds[n] = { g: this._out(pan, wet, lp, true), much: 0 }; b.g.gain.value = 0 } const to = a > 3e-4 ? a * even * (1 - 0.22 * many) : 0; b.much = a; b.g.gain.setTargetAtTime(to, t, to > b.g.gain.value ? 0.018 : 0.045); b.g.p?.pan.setTargetAtTime(pan, t, 0.05); b.g.f.frequency.setTargetAtTime(lp, t, 0.04) }
    if (!on.length) { this.next = 0; return } if (!(this.next > t)) this.next = t
    while (this.next < t + 0.09) {
      const at = this.next, d = (grain + 0.09 * many) * any(0.8, 1.25), high = any(0.95, 1.06), loud = 1 + many * any(-0.15, 0.11)
      for (const [n, , , rate] of on) { const [a, l, f = 0] = KIT[n], r = rate * high, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.kit[f]; s.playbackRate.value = r; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + d * 0.5); g.gain.linearRampToValueAtTime(0, at + d); s.connect(g).connect(beds[n].g); s.start(at, a + this.late[f] + random() * max(0, l - d * r - 0.01), d * r + 0.01) }
      this.next += d * 0.5
    }
  }
  /** Something heavy is set down: the low part, which no small recording has. */
  thud(much = 0.4, low = 78, long = 0.16, part = 'flip') { if (!this.c) return; much *= LOW * this.part(part); const { c } = this, t = c.currentTime, o = c.createOscillator(), g = this._out(0, 0.3, 0); o.frequency.setValueAtTime(low * 1.6, t); o.frequency.exponentialRampToValueAtTime(low, t + 0.04); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(much, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + long); o.connect(g); o.start(t); o.stop(t + long + 0.05) }
  /** Air: the glass is turned over. Soft and low, more felt than heard. */
  whoosh(long = 0.8, much = 0.10) {
    if (!this.c) return; const { c } = this, t = c.currentTime, n = floor(c.sampleRate * long), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l += (random() * 2 - 1 - l) * 0.05; d[i] = l * 7 }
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
  mute(m) { this.on = !m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : this.v, this.c.currentTime, 0.02) }
  /** How loud all of it is: 1 as it comes. */
  loud(v) { this.v = v; if (this.c && this.on) this.out.gain.setTargetAtTime(v, this.c.currentTime, 0.05) }
}
