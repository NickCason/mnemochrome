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
/** The knife: follows where one wants it, a little behind, and turns its blade across the way it goes. */
export class Knife {
  constructor(glass) { Object.assign(this, { glass, at: null, want: null, down: false, a: -0.95, lift: 1, speed: 0, way: [0, -1] }) }
  /** One moment. Says how far it went on the glass. */
  step(dt) {
    const { want, glass } = this; if (!want) return 0
    if (!this.at) this.at = [...want]
    const k = 1 - Math.exp(-dt * 26), from = this.at, to = [from[0] + (want[0] - from[0]) * k, from[1] + (want[1] - from[1]) * k], d = Math.hypot(to[0] - from[0], to[1] - from[1]); let went = 0
    this.lift += ((this.down ? 0 : 0.8) - this.lift) * (1 - Math.exp(-dt * 22)); this.speed += (d / Math.max(dt, 1e-3) - this.speed) * (1 - Math.exp(-dt * 10))
    if (this.down && d > 0.012) {
      if (this.fresh) { this.fresh = false; glass.seed = Math.random() * 90; glass.way = 0 }
      const m = [glass.w / 2 - 0.5, glass.h / 2 - 0.5], c = (p) => p.map((v, i) => Math.max(-m[i], Math.min(m[i], v))); glass.stroke(c(from), c(to)); went = d
    }
    if (d > 0.004) { // the handle stays towards the hand: down and to the right
      const s = 1 - Math.exp(-d * 1.5); this.way = [this.way[0] + ((to[0] - from[0]) / d - this.way[0]) * s, this.way[1] + ((to[1] - from[1]) / d - this.way[1]) * s]
      let a = Math.atan2(this.way[1], this.way[0]) + Math.PI / 2; const mid = -0.95; while (a > mid + Math.PI / 2) a -= Math.PI; while (a < mid - Math.PI / 2) a += Math.PI
      this.a += (Math.max(mid - 0.75, Math.min(mid + 0.75, a)) - this.a) * (1 - Math.exp(-dt * 7))
    }
    this.at = to; return went
  }
}
