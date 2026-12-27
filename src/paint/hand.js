// The hands: what squeezes paint out in ropes, and what leads the knife. They only know the glass.
import { KNIFE } from './glass.js'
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
/** How much has come out of a tube after so many seconds of pressing, if a whole second of full flow is one: it begins with drops, and flows faster the longer it is pressed. */
export const flowed = (s) => (s < 1.1 ? 0.12 * s + 0.4 * s * s : 0.616 + (s - 1.1))
/** A tube of paint: lies at home until somebody takes it. In the hand it goes where the hand goes, and lays its rope wherever it is pressed; pressed where it lies, it goes to a spot of its own and gives until it is let go. */
export class Tube {
  constructor(glass, k, key, home, spot, rate = 1.25, drop = 0.02) { Object.assign(this, { glass, k, key, home, spot, rate, drop, at: { ...home }, lift: 0, press: 0, used: 0, hand: null, pressed: false, auto: 0, since: 0, r: 0.27, a: Math.random() * TAU, rho: 0.05, out: 1, last: null, gave: 0, giving: false }) }
  get full() { return Math.max(0.3, 1 - this.used / 16) }
  get away() { return !!this.hand || this.pressed || this.auto > 0 }
  /** The hand has it, and wants its nozzle here. */
  hold(p) { this.hand = p }
  /** Puts it back. */
  back() { this.let(); this.hand = null }
  /** Presses it, right where it is held; or, without a hand, over its own spot. */
  squeeze() { if (this.pressed) return; Object.assign(this, { pressed: true, giving: true, since: 0, auto: 0, gave: 0, last: null, rho: 0.03, out: 1 }) }
  /** Lets go of it: after the shortest tap there is still a drop. */
  let() { if (!this.pressed) return; this.pressed = false; if (this.gave < this.drop) this.auto = this.drop - this.gave }
  /** One moment. Says true once it is done giving; how much it was stands in gave. */
  step(dt) {
    const goal = this.hand || (this.pressed || this.auto > 0 ? this.spot : null), { at, home } = this, e = 1 - Math.exp(-dt * (this.hand ? 26 : goal ? 15 : 9)), to = goal ? { x: goal[0], y: goal[1], a: home.a + (home.a < -1 ? 0.18 : -0.22) } : home
    at.x += (to.x - at.x) * e; at.y += (to.y - at.y) * e; at.a += (to.a - at.a) * e; this.lift += ((goal ? (this.pressed ? 0.55 : 0.9) : 0) - this.lift) * e
    const over = goal && Math.hypot(at.x - goal[0], at.y - goal[1]) < 0.3 && Math.max(Math.abs(at.x), Math.abs(at.y)) < this.glass.rim - 0.3, on = over && (this.pressed || this.auto > 0); this.press += ((on ? 1 : 0) - this.press) * (1 - Math.exp(-dt * 16))
    if (on) { let v = this.rate * (flowed(this.since + dt) - flowed(this.since)); this.since += dt; if (!this.pressed) (v = Math.min(Math.max(v, 0.012 * dt * 60 * this.drop * 8), this.auto)), (this.auto -= v), this.auto < 1e-4 && (this.auto = 0); this._lay(v) } else { this.last = null; if (!this.pressed && this.auto > 0 && this.hand && !over && Math.hypot(at.x - goal[0], at.y - goal[1]) < 0.3) this.auto = 0 }
    if (this.giving && !this.pressed && !(this.auto > 0)) { this.giving = false; return this.gave > 0 }
    return false
  }
  /** Lays so much of its rope: along the way when the hand goes on, round and round where it stays. It begins as a small drop. */
  _lay(volume) {
    const { at, glass } = this, r = Math.min(this.r, Math.max(0.1, 0.92 * Math.cbrt(this.gave + volume))), was = this.last || [at.x, at.y], way = Math.hypot(at.x - was[0], at.y - was[1]), whole = 0.86 * Math.PI * r * r, long = Math.max(volume / whole, way), thin = Math.sqrt(volume / long / (0.86 * Math.PI)), n = Math.max(1, Math.ceil(long / 0.034)), curl = Math.max(0, 1 - way / Math.max(volume / whole, 1e-6)) * Math.min(1, this.gave / 0.09)
    for (let i = 1; i <= n; i++) {
      const s = i / n, q = Math.max(this.rho, 0.17), ds = (long / n) * curl; this.a += ds / q; this.rho += (this.out * (r * 1.72) * ds) / (TAU * q); if (this.rho > 0.9) this.out = -1; else if (this.rho < 0.03) this.out = 1; if (curl < 0.2) this.rho *= 0.94
      glass.squeeze(this.k, volume / n, was[0] + (at.x - was[0]) * s + this.rho * Math.cos(this.a) * curl, was[1] + (at.y - was[1]) * s + this.rho * Math.sin(this.a) * curl, Math.max(0.09, thin))
    }
    this.last = [at.x, at.y]; this.gave += volume; this.used += volume
  }
}
const { hypot, exp, min, max, PI, atan2, abs, ceil, sign } = Math
/** What the hand leads: the knife, or the scraper. It goes exactly the way it is shown, a little behind, and in curves, not in corners; the wrist is calm and turns only slowly. What one sees of the blade is what touches the paint. */
export class Knife {
  constructor(glass) { Object.assign(this, { glass, tool: KNIFE, at: null, path: [], down: false, a: -0.95, lift: 1, speed: 0, way: [0, 0] }) }
  /** Where it should go next. */
  set want(p) {
    if (!this.at) this.at = [...p]
    if (this.lifting) return void (this.next = [...p])                  // let go of already: it only finishes its way, and follows the hand again once it is off the glass
    if (!this.down) return void (this.path = [[...p]])
    const l = this.last || this.at; if (hypot(p[0] - l[0], p[1] - l[1]) < 0.015) return
    const m = this.mid || l, n = [(l[0] + p[0]) / 2, (l[1] + p[1]) / 2], k = ceil((hypot(l[0] - m[0], l[1] - m[1]) + hypot(n[0] - l[0], n[1] - l[1])) / 0.07) // from the middle of one stretch to the middle of the next, round the corner between them
    for (let i = 1; i <= k; i++) { const t = i / k, u = 1 - t; this.path.push([u * u * m[0] + 2 * u * t * l[0] + t * t * n[0], u * u * m[1] + 2 * u * t * l[1] + t * t * n[1]]) }
    this.last = [...p]; this.mid = n
  }
  get want() { return this.last || this.path.at(-1) || this.at }
  /** Sets it down at once, right here. */
  put(p, tool = KNIFE) { if (tool.name !== this.tool.name) this.a += tool.name === 'scraper' ? PI / 2 : -PI / 2; Object.assign(this, { tool, at: [...p], path: [], last: null, mid: null, next: null, lifting: false, down: true, fresh: true, way: [0, 0] }) }
  /** Lifts it. It stays where it is, but for the last centimeter it may still be behind; only when it works by itself does it go its way to the end. */
  up(whole = false) { if (!this.down) return; if (this.last) this.path.push([...this.last]); this.last = this.mid = null; this.lifting = true; if (!whole) this._cut(1.1, true) }
  /** Behind by more than so much? Then what is too much is left out: from the front, so that it catches up with the hand; or, when the hand has let go, from the end. */
  _cut(most, end = false) {
    let l = this.at, s = 0; const d = this.path.map((p) => { const w = hypot(p[0] - l[0], p[1] - l[1]); l = p; return w }), all = d.reduce((a, b) => a + b, 0); if (all <= most) return
    if (end) { let i = 0; while (i < d.length && s + d[i] <= most) s += d[i++]; this.path.length = i } else { let i = d.length; while (i > 1 && s + d[i - 1] <= most) s += d[--i]; this.path.splice(0, i) }
  }
  /** Which way the handle points. */
  get handle() { return this.tool.name === 'scraper' ? this.a - PI / 2 : this.a }
  /** One moment. Says how far it went on the glass. */
  step(dt, fastest = 95) {
    const { glass } = this; if (!this.at) return 0; if (this.down && !this.lifting) this._cut(4.5)
    let rest = 0, l = this.at; for (const p of this.path) (rest += hypot(p[0] - l[0], p[1] - l[1])), (l = p)
    this.lift += ((this.down ? 0 : 0.8) - this.lift) * (1 - exp(-dt * 22)); let go = rest * (1 - exp(-dt * (this.lifting ? 40 : 24))); if (this.down) go = min(go, fastest * dt); this.speed += (go / max(dt, 1e-3) - this.speed) * (1 - exp(-dt * 10)); let went = 0; const turn = (dt * 1.9) / max(go, 1e-3)              // turn: so much the wrist can turn on every centimetre of this moment; evenly, for a blade that turns in jerks leaves ripples
    if (this.down && this.fresh) { this.fresh = false; glass.way = 0 }
    while (go > 1e-4 && this.path.length) {
      const p = this.path[0], d = hypot(p[0] - this.at[0], p[1] - this.at[1]); if (d < 1e-4) { this.path.shift(); continue }
      const s = min(d, go, 0.12), q = [(p[0] - this.at[0]) / d, (p[1] - this.at[1]) / d], to = [this.at[0] + q[0] * s, this.at[1] + q[1] * s], e = 1 - exp(-s * 0.8), was = this.a; this.way = [this.way[0] + (q[0] - this.way[0]) * e, this.way[1] + (q[1] - this.way[1]) * e]
      if (hypot(...this.way) > 0.3) { // the blade lies across the way, as far as a wrist can turn it: the handle stays towards the hand, down and to the right. Quick zigzags cancel out before they reach it
        const mid = this.tool.name === 'scraper' ? -0.95 + PI / 2 : -0.95; let a = atan2(this.way[1], this.way[0]) + PI / 2; while (a > mid + PI / 2) a -= PI; while (a < mid - PI / 2) a += PI; const reach = this.tool.name === 'scraper' ? 1.25 : 0.8, d = max(mid - reach, min(mid + reach, a)) - this.a, m = min(s * turn, s * 0.45, abs(d) * (1 - exp(-s * 1.6))); this.a += sign(d) * m }
      if (this.down) glass.stroke(this.at, to, { a: this.a, turned: was, ...this.tool })
      this.at = to; went += s; go -= s; if (s >= d - 1e-6) this.path.shift()
    }
    if (this.lifting && rest < 0.03) { this.lifting = false; this.down = false; this.path = this.next ? [this.next] : []; this.next = null; glass.lift(this.a, this.tool) }
    return this.down ? went : 0
  }
}
