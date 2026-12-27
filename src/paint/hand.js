// The hands: what squeezes paint out in ropes, and what leads the knife. They only know the glass.
import { KNIFE } from './glass.js'
const TAU = Math.PI * 2, { hypot, exp, min, max, PI, atan2, abs, ceil, sign, cbrt, sqrt, cos, sin } = Math
const CLICK = 0.15 // seconds: a press that is shorter does not follow the hand
/** How much has come out of a tube after so many seconds of pressing, if a whole second of full flow is one: it begins with drops, and flows faster the longer it is pressed. */
export const flowed = (s) => (s < 1.1 ? 0.12 * s + 0.4 * s * s : 0.616 + (s - 1.1))
/** A tube of paint: lies at home until somebody takes it, and then goes where the hand goes. Every press is a job of its own: the way the hand went while it pressed, and for how long. The tube does them one after the other, each to its end and exactly where it was asked for, even if the hand is long gone when it gets there. So a click is enough. Pressed without a hand, it goes to a spot of its own. */
export class Tube {
  constructor(glass, k, key, home, spot, rate = 1.25, drop = 0.02) { Object.assign(this, { glass, k, key, home, spot, rate, drop, at: { ...home }, lift: 0, press: 0, used: 0, hand: null, jobs: [], flows: false, r: 0.27, a: Math.random() * TAU, size: 1, big: 1, scale: 1, slot: null }) } // size: how large it is where it lies, big: in the hand; slot: says which place on the glass its paint has
  get full() { return max(0.3, 1 - this.used / 16) }
  get away() { return !!this.hand || this.jobs.length > 0 }
  get pressed() { return !!this.jobs.at(-1)?.open }
  /** The hand has it, and wants its nozzle here. */
  hold(p) { this.hand = p; const j = this.jobs.at(-1); if (j?.open && !j.own) j.way.push(this._on(p)) }
  /** Puts it back, once it has done what it was asked to. */
  back() { this.let(); this.hand = null }
  /** Presses it, right where it is held; or, without a hand, over its own spot. */
  squeeze() { if (!this.pressed) this.jobs.push({ way: [this.hand ? this._on(this.hand) : this.spot], own: !this.hand, open: true, held: 0, since: 0, gave: 0, there: false, rho: 0.03, out: 1 }) }
  /** Lets go of it: after the shortest click there is still a drop, and a click is a dot, however fast the hand went by. */
  let() { const j = this.jobs.at(-1); if (!j?.open) return; j.open = false; if (!j.own && j.held < CLICK) j.way.length = j.there ? 0 : 1 }
  over([x, y]) { return max(abs(x), abs(y)) < this.glass.rim - 0.3 }
  /** Close to the edge of the glass, but still on it? Then it is meant to land on it. */
  _on([x, y]) { const e = this.glass.rim - 0.31; return max(abs(x), abs(y)) < this.glass.rim ? [max(-e, min(e, x)), max(-e, min(e, y))] : [x, y] }
  /** One moment. Whenever a job is done it says how much came out, and otherwise nothing. */
  step(dt) {
    const { at, home, jobs } = this, j = jobs[0], l = jobs.at(-1), quick = 1 + 0.6 * max(0, jobs.length - 1); if (l?.open && (l.there || !l.own)) l.held += dt         // the more it has to do, the quicker it is
    const goal = j ? j.way[0] || [at.x, at.y] : this.hand, to = goal ? { x: goal[0], y: goal[1], a: home.a + (home.a < -1 ? 0.18 : -0.22) } : home, e = 1 - exp(-dt * (j ? (j.own ? 15 : 36 * quick) : goal ? 26 : 9))
    if (!j?.there) { at.x += (to.x - at.x) * e; at.y += (to.y - at.y) * e } at.a += (to.a - at.a) * e; this.lift += ((goal ? (j ? 0.55 : 0.9) : 0) - this.lift) * e; this.scale += ((goal ? this.big : this.size) - this.scale) * e; let v = 0
    if (j && !j.there && hypot(at.x - goal[0], at.y - goal[1]) < 0.12) { if (this.slot && (this.k = this.slot()) < 0) { this.jobs = []; this.flows = false; return 0 } j.there = true; [at.x, at.y] = j.way.shift() }
    if (j?.there) {
      const late = j.held - j.since, ds = min(late, dt * (late > 1.5 * dt ? 2.5 : 1)); let rest = 0, q = [at.x, at.y]; for (const p of j.way) (rest += hypot(p[0] - q[0], p[1] - q[1])), (q = p)
      v = this.rate * (flowed(j.since + ds) - flowed(j.since)); j.since += ds; if (!j.open && j.since > j.held - 1e-6 && j.gave + v < this.drop) v = max(v, min(this.drop - j.gave, this.drop * 6 * dt * quick)); if (!this.over([at.x, at.y])) v = 0
      if (j.open && j.held < CLICK) this._lay(j, v, [at.x, at.y], [at.x, at.y]); else if (rest < 0.01) { j.way = []; this._lay(j, v, [at.x, at.y], q); [at.x, at.y] = q } else for (let go = rest * (1 - exp(-dt * (j.open ? min(26, 5 + (j.held - CLICK) * 60) : 26))), all = go; go > 1e-6 && j.way.length; ) { const p = j.way[0], d = hypot(p[0] - at.x, p[1] - at.y), s = min(d, go), n = s > d - 1e-6 ? p : [at.x + ((p[0] - at.x) * s) / d, at.y + ((p[1] - at.y) * s) / d]; if (this.over(n)) this._lay(j, (v * s) / all, [at.x, at.y], n); [at.x, at.y] = n; go -= s; if (n === p) j.way.shift() }
    }
    this.flows = v > 0; this.press += ((v > 0 ? 1 : 0) - this.press) * (1 - exp(-dt * 16))
    if (j?.there && !j.open && !j.way.length && j.since > j.held - 1e-6 && (j.gave > this.drop - 1e-6 || !this.over([at.x, at.y]))) { jobs.shift(); return j.gave } return 0
  }
  /** No time left: what it still has to do is done at once. Says how much came out. */
  finish() { let all = 0; if (this.jobs.length && this.slot && (this.k = this.slot()) < 0) this.jobs = []; for (const j of this.jobs) { const p = j.way.at(-1) || [this.at.x, this.at.y], v = max(this.drop, this.rate * flowed(j.held)) - j.gave; if (v > 0 && this.over(p)) this._lay(j, v, p, p); all += j.gave } this.jobs = []; return all }
  /** Lays so much of its rope from here to there: along the way when the hand goes on, round and round where it stays. It begins as a small drop. */
  _lay(j, volume, [x, y], [X, Y]) {
    if (!(volume > 0)) return; const r = min(this.r, max(0.1, 0.92 * cbrt(j.gave + volume))), way = hypot(X - x, Y - y), whole = 0.86 * PI * r * r, long = max(volume / whole, way), thin = sqrt(volume / long / (0.86 * PI)), n = max(1, ceil(long / 0.034)), curl = max(0, 1 - way / max(volume / whole, 1e-6)) * min(1, j.gave / 0.09)
    for (let i = 1; i <= n; i++) {
      const s = i / n, q = max(j.rho, 0.17), ds = (long / n) * curl; this.a += ds / q; j.rho += (j.out * (r * 1.72) * ds) / (TAU * q); if (j.rho > 0.9) j.out = -1; else if (j.rho < 0.03) j.out = 1; if (curl < 0.2) j.rho *= 0.94
      this.glass.squeeze(this.k, volume / n, x + (X - x) * s + j.rho * cos(this.a) * curl, y + (Y - y) * s + j.rho * sin(this.a) * curl, max(0.09, thin))
    }
    j.gave += volume; this.used += volume
  }
}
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
