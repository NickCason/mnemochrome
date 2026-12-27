// The hands: what squeezes paint out in ropes, and what leads the knife. They only know the glass.
const TAU = Math.PI * 2
/** A rope of paint that lays itself round a place, outwards and then a second layer inwards. */
export class Rope {
  constructor(glass, k, x, y, r = 0.27) { Object.assign(this, { glass, k, x, y, r, a: Math.random() * TAU, rho: 0.05, out: 1, at: [x, y], rest: 0 }) }
  /** So much more of it, in cubic centimetres. */
  flow(volume) {
    const { r } = this, bit = 0.034 * Math.PI * r * r * 0.86; this.rest += volume
    while (this.rest >= bit) {
      this.rest -= bit; const ds = 0.034, q = Math.max(this.rho, 0.17); this.a += ds / q; this.rho += (this.out * (r * 1.72) * ds) / (TAU * q)
      if (this.rho > 0.98) this.out = -1; else if (this.rho < 0.05) this.out = 1
      this.at = [this.x + this.rho * Math.cos(this.a), this.y + this.rho * Math.sin(this.a)]; this.glass.squeeze(this.k, bit, ...this.at, r)
    }
  }
}
const { hypot, exp, min, max, PI, atan2, abs } = Math
/** The knife: goes the way it is shown, a little behind, and turns its blade across it as far as a wrist can. What one sees of the blade is what touches the paint. */
export class Knife {
  constructor(glass) { Object.assign(this, { glass, at: null, path: [], down: false, a: -0.95, lift: 1, speed: 0, way: [0, -1] }) }
  /** Where it should go next. */
  set want(p) { if (this.down) { const l = this.path.at(-1) || this.at; if (!l || hypot(p[0] - l[0], p[1] - l[1]) > 0.02) this.path.push([...p]); else if (this.path.length) this.path[this.path.length - 1] = [...p] } else this.path = [[...p]]; if (!this.at) this.at = [...p] }
  get want() { return this.path.at(-1) || this.at }
  /** Sets it down at once, right here. */
  put(p) { this.at = [...p]; this.path = []; this.down = true; this.fresh = true }
  /** One moment. Says how far it went on the glass. */
  step(dt, most = 0.62) {
    const { glass } = this; if (!this.at) return 0
    let rest = 0, l = this.at; for (const p of this.path) (rest += hypot(p[0] - l[0], p[1] - l[1])), (l = p)
    this.lift += ((this.down ? 0 : 0.8) - this.lift) * (1 - exp(-dt * 22)); let go = rest * (1 - exp(-dt * 24)); if (this.down) go = min(go, most); this.speed += (go / max(dt, 1e-3) - this.speed) * (1 - exp(-dt * 10)); let went = 0
    if (this.down && this.fresh) { this.fresh = false; glass.seed = Math.random() * 90; glass.way = 0 }
    while (go > 1e-4 && this.path.length) {
      const p = this.path[0], d = hypot(p[0] - this.at[0], p[1] - this.at[1]); if (d < 1e-4) { this.path.shift(); continue }
      const s = min(d, go, 0.12), was = this.a, q = [(p[0] - this.at[0]) / d, (p[1] - this.at[1]) / d], to = [this.at[0] + q[0] * s, this.at[1] + q[1] * s], e = 1 - exp(-s * 2.4); this.way = [this.way[0] + (q[0] - this.way[0]) * e, this.way[1] + (q[1] - this.way[1]) * e]
      if (hypot(...this.way) > 0.25) { let a = atan2(this.way[1], this.way[0]) + PI / 2; const mid = -0.95; while (a > mid + PI / 2) a -= PI; while (a < mid - PI / 2) a += PI; const d = (max(mid - 0.8, min(mid + 0.8, a)) - this.a) * (1 - exp(-s * 2.2)); this.a += max(-s * 0.9, min(s * 0.9, d)) } // the handle stays towards the hand: down and to the right
      if (this.down) { const m = glass.rim - 0.1, c = (v) => v.map((x) => max(-m, min(m, x))); glass.stroke(c(this.at), c(to), { a: this.a, turned: was }) }
      this.at = to; went += s; go -= s; if (s >= d - 1e-6) this.path.shift()
    }
    if (!this.down) glass.held = null
    return this.down ? went : 0
  }
}
