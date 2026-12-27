// What it sounds like, close up: wet paint out of a tube, steel on glass, the airbrush, tape that is pulled off. All of it is noise, shaped while it happens; there are no recordings.
const { max, min, random } = Math
export class Sound {
  constructor() { this.on = true; this.c = null; this.v = {} }
  /** Browsers only allow it after a touch or a key. */
  wake() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return } const C = window.AudioContext || window.webkitAudioContext; if (!C) return
    const c = (this.c = new C()), n = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; this.noise = n
    this.out = c.createGain(); this.out.gain.value = this.on ? 0.9 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; this.out.connect(k).connect(c.destination)
    // each of them runs all the time and is only opened: filters as [kind, frequency, resonance, gain]
    this.v = { squeeze: this._voice([['lowpass', 620, 3, 0.9], ['bandpass', 1250, 7, 0.5]]), knife: this._voice([['bandpass', 1900, 0.9, 0.7], ['bandpass', 5200, 2.2, 0.32], ['lowpass', 260, 1, 0.5]]), scraper: this._voice([['bandpass', 1150, 1.1, 0.9], ['bandpass', 3600, 3, 0.4], ['lowpass', 180, 1, 0.6]]), air: this._voice([['bandpass', 4300, 0.6, 1], ['highpass', 7000, 0.7, 0.55]]), tape: this._voice([['bandpass', 1500, 0.9, 1], ['bandpass', 3900, 1.4, 0.8]]), cloth: this._voice([['bandpass', 900, 0.6, 1]]) }
  }
  _voice(filters) {
    const { c } = this, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.noise; s.loop = true; s.loopStart = random(); g.gain.value = 0; const f = filters.map(([type, frequency, Q, gain]) => { const b = c.createBiquadFilter(), a = c.createGain(); b.type = type; b.frequency.value = frequency; b.Q.value = Q; a.gain.value = gain; s.connect(b).connect(a).connect(g); return { b, at: frequency } }); g.connect(this.out); s.start(); return { g, f, s }
  }
  /** Opens one of them so far, 0 to 1; pitch: higher or lower than usual. */
  play(name, much, pitch = 1, soft = 0.03) { const v = this.v[name]; if (!v) return; const t = this.c.currentTime; v.g.gain.setTargetAtTime(max(0, much), t, soft); for (const { b, at } of v.f) b.frequency.setTargetAtTime(min(at * pitch, 16000), t, 0.04) }
  /** A knock: something is put down. low: how deep, tick: how much glass is in it. */
  knock(much = 0.5, low = 150, tick = 0.3) {
    if (!this.c) return; const { c } = this, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(low * 1.7, t); o.frequency.exponentialRampToValueAtTime(low, t + 0.05); g.gain.setValueAtTime(much, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.2)
    if (tick) for (const [f, l] of [[2380, 0.09], [3910, 0.05], [6240, 0.03]]) { const p = c.createOscillator(), h = c.createGain(); p.frequency.value = f * (0.99 + random() * 0.02); h.gain.setValueAtTime(much * tick * 0.35, t); h.gain.exponentialRampToValueAtTime(0.0006, t + l); p.connect(h).connect(this.out); p.start(t); p.stop(t + l + 0.02) }
  }
  /** Steel is put down on wood, and another piece picked up. */
  clink(big) { this.knock(0.2, big ? 210 : 260, 0.7) }
  /** The palette goes through the air. */
  whoosh(long = 0.8) { if (!this.c) return; const { c } = this, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.Q.value = 0.8; b.frequency.setValueAtTime(260, t); b.frequency.linearRampToValueAtTime(720, t + long * 0.5); b.frequency.linearRampToValueAtTime(240, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + long * 0.45); g.gain.linearRampToValueAtTime(0, t + long); s.connect(b).connect(g).connect(this.out); s.start(t, random()); s.stop(t + long + 0.05) }
  /** Two tones, one for each half. steps: how far apart the two colors are; where there is no seam they are one and the same. */
  halves(steps) {
    if (!this.c) return; const { c } = this, t = c.currentTime + 0.05, off = steps < 1 ? 0 : min(2, 0.12 * steps), at = 261.63; [0, off].forEach((semi, i) => { for (const [m, a] of [[1, 0.13], [2, 0.05], [3, 0.022]]) { const o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner?.(); o.frequency.value = at * m * 2 ** (semi / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0008, t + 3.4); if (p) { p.pan.value = i ? 0.5 : -0.5; o.connect(g).connect(p).connect(this.out) } else o.connect(g).connect(this.out); o.start(t); o.stop(t + 3.5) } })
  }
  mute(m) { this.on = !m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 0.9, this.c.currentTime, 0.02) }
}
