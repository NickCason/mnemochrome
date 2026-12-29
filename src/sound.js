// What it sounds like, close up. Real recordings, cut into small pieces (tools/sounds): soft paint, a blade on glass, tubes, the airbrush, tape. What goes on for a while is put together from grains of a tenth of a second while it happens,
// so it follows the hand: how fast it goes, how much paint lies under the blade, how far the tape is off. Everything stands in the same small room.
import { KIT, NOTE } from './game/kit.js'
const { max, min, random, floor } = Math, any = (a, b) => a + random() * (b - a), CHORD = { D3: 146.83, A3: 220, D4: 293.66, E4: 329.63, F4: 349.23, 'F#4': 369.99, A4: 440, B4: 493.88, D5: 587.33, 'F#5': 739.99, A5: 880, D6: 1174.66 }
/** How loud each is next to the stirring, which is what one hears most and what everything else goes by: tubes and airbrush a little above it, the palette, the cloth and the tools too, the tape and the notes at the end clearly, birds, tube and candle far below. (Every one of them recorded by itself and compared as an ear hears it.) */
const LEVEL = { squirt: 0.22, drop: 0.24, foil: 0.6, land: 0.45, cloth: 0.2, squeak: 0.2, tool: 0.26, edge: 0.3, spray: 0.21, tape: 0.3, key: 0.3, bowl: 0.34, match: 0.42, clink: 0.5, birds: 0.14, hum: 0.3, crackle: 0.18 }, LOW = 0.45
const COUNT = {}; for (const k in KIT) { const n = k.replace(/\d+$/, ''); if (n !== k) COUNT[n] = (COUNT[n] || 0) + 1 }
export class Sound {
  constructor(url) { Object.assign(this, { url, on: true, c: null, kit: null, beds: {}, late: 0, last: {} }) }
  /** Browsers only allow it after a touch or a key. */
  wake() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return } const C = window.AudioContext || window.webkitAudioContext; if (!C) return
    const c = (this.c = new C()), k = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = this.on ? 1 : 0; k.threshold.value = -14; k.ratio.value = 4; k.attack.value = 0.004; k.release.value = 0.16; this.out.connect(k).connect(c.destination)
    // the room: a few early echoes from the table and the walls, and a short dull tail
    const n = floor(c.sampleRate * 0.75), b = c.createBuffer(2, n, c.sampleRate); for (let e = 0; e < 2; e++) { const d = b.getChannelData(e); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, w = (random() * 2 - 1) * Math.exp(-t * 9.5) * 0.30, a = min(1, 0.10 + t * 1.6); l += (w - l) * (1 - a * 0.86); d[i] = l } for (const [t, a] of [[0.0043, 0.5], [0.0091, -0.34], [0.0137, 0.30], [0.0212, -0.22], [0.0308, 0.17], [0.0423, -0.12]]) d[floor((t + e * 0.0011) * c.sampleRate)] += a }
    this.room = c.createConvolver(); this.room.normalize = false; this.room.buffer = b; const r = c.createGain(); r.gain.value = 0.34; this.room.connect(r).connect(this.out); this.load()
  }
  async load() {
    try {
      const d = await (await fetch(this.url)).arrayBuffer(), a = await new Promise((y, n) => { const p = this.c.decodeAudioData(d, y, n); p?.catch?.(n) }), x = a.getChannelData(0); let i = 0; for (let j = 0; j < a.sampleRate * 0.3; j++) if (Math.abs(x[j]) > Math.abs(x[i])) i = j
      this.late = i / a.sampleRate - 0.1; this.kit = a // some browsers begin an mp3 a little later: the click at its beginning says how much
    } catch {}
  }
  _out(pan, wet, lp) { const { c } = this, g = c.createGain(), p = c.createStereoPanner?.(); let h = g; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.4; g.connect(f); h = f; g.f = f } if (p) { p.pan.value = pan; h.connect(p); h = p; g.p = p } h.connect(this.out); const w = c.createGain(); w.gain.value = wet; h.connect(w).connect(this.room); return g }
  /** One of the pieces, once. name: with its number, or without: then any of them, but not the same twice in a row. */
  hit(name, much = 1, { rate = 1, pan = 0, wet = 0.6, at = 0, lp = 0, from = 0, long = 9 } = {}) {
    if (!this.kit) return; let k = name; if (!KIT[k]) { const n = COUNT[name]; if (!n) return; let i = floor(random() * n); if (n > 1 && i === this.last[name]) i = (i + 1) % n; this.last[name] = i; k = name + i }
    much *= LEVEL[k.replace(/\d+$/, '')] ?? 1; const { c } = this, s = c.createBufferSource(), t = c.currentTime + at, g = this._out(pan, wet, lp), [a, l] = KIT[k], d = min(long, l - from); s.buffer = this.kit; s.playbackRate.value = rate; g.gain.setValueAtTime(much, t); if (d < l - from) { g.gain.setValueAtTime(much, t + (d * 0.7) / rate); g.gain.linearRampToValueAtTime(0, t + d / rate) } s.connect(g); s.start(t, a + this.late + from, d); return s
  }
  /** A texture that goes on while something goes on: how loud it is this moment; rate: higher or lower; lp: how dull; at: where in the recording to take from (0 to 1), or anywhere. */
  bed(name, much, { rate = 1, pan = 0, lp = 12000, at = null, wet = 0.45, grain = 0.15 } = {}) {
    if (!this.kit) return; much *= LEVEL[name] ?? 1; const { c } = this, t = c.currentTime; let b = this.beds[name]; if (!b) { if (much < 0.001) return; b = this.beds[name] = { g: this._out(pan, wet, lp), next: 0, much: 0 }; b.g.gain.value = 0 }
    b.much = much; b.g.gain.setTargetAtTime(much, t, much > b.g.gain.value ? 0.018 : 0.045); b.g.p?.pan.setTargetAtTime(pan, t, 0.05); b.g.f.frequency.setTargetAtTime(lp, t, 0.04); if (much < 0.001) { b.next = 0; return }
    if (b.next < t) b.next = t; const [a, l] = KIT[name]; while (b.next < t + 0.09) { const d = grain * any(0.8, 1.25), s = c.createBufferSource(), g = c.createGain(), r = rate * any(0.95, 1.06), o = max(0, l - d * r - 0.01), from = at === null ? random() * o : min(o, max(0, at * o + any(-0.02, 0.02))); s.buffer = this.kit; s.playbackRate.value = r; g.gain.setValueAtTime(0, b.next); g.gain.linearRampToValueAtTime(1, b.next + d * 0.5); g.gain.linearRampToValueAtTime(0, b.next + d); s.connect(g).connect(b.g); s.start(b.next, a + this.late + from, d * r + 0.01); b.next += d * 0.5 }
  }
  /** Something heavy is set down: the low part, which no small recording has. */
  thud(much = 0.4, low = 78, long = 0.16) { if (!this.c) return; much *= LOW; const { c } = this, t = c.currentTime, o = c.createOscillator(), g = this._out(0, 0.3, 0); o.frequency.setValueAtTime(low * 1.6, t); o.frequency.exponentialRampToValueAtTime(low, t + 0.04); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(much, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + long); o.connect(g); o.start(t); o.stop(t + long + 0.05) }
  /** Air: the glass is turned over. Soft and low, more felt than heard. */
  whoosh(long = 0.8, much = 0.10) {
    if (!this.c) return; const { c } = this, t = c.currentTime, n = floor(c.sampleRate * long), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l += (random() * 2 - 1 - l) * 0.05; d[i] = l * 7 }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = this._out(0, 0.4, 0); s.buffer = b; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(150, t); f.frequency.linearRampToValueAtTime(420, t + long * 0.5); f.frequency.linearRampToValueAtTime(140, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(much * LOW, t + long * 0.45); g.gain.linearRampToValueAtTime(0, t + long); s.connect(f).connect(g); s.start(t)
  }
  /** A note on the kalimba (or the bowl). */
  note(hz, much = 0.3, at = 0, pan = 0, of = 'key') { const k = of === 'bowl' ? 'bowl0' : hz > 300 ? 'key1' : 'key0'; this.hit(k, much, { rate: hz / NOTE[k], at, pan, wet: 1.1, lp: of === 'bowl' ? 0 : 5200 }) }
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
  light(name) { this.hit('switch', 0.24, { rate: name === 'candle' ? 0.9 : 1 }); if (name === 'candle') this.hit('match', 0.55, { at: 0.12, pan: 0.5 }); if (name === 'tube') for (const [t, m] of [[0.36, 0.20], [0.56, 0.26], [0.70, 0.16], [0.84, 0.30]]) this.hit('clink', m, { at: t, rate: any(1.5, 1.8), long: 0.12, wet: 0.9 }) }
  mute(m) { this.on = !m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 1, this.c.currentTime, 0.02) }
}
