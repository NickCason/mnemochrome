// Just stirring: nothing to match, and if one likes nobody has to do anything. Then the knife works by itself, slowly, for as long as one wants to watch and listen: it squeezes out a few colors, stirs, folds, spreads, scrapes the glass clean and begins again with others.
import { KNIFE, SCRAPER } from '../paint/glass.js'
const { sin, cos, PI, random, floor, min, max } = Math, any = (a, b) => a + random() * (b - a), one = (l) => l[floor(random() * l.length)], ease = (u) => u * u * (3 - 2 * u)
/** Colors that look good next to each other and in each other. */
export const SETS = [['pearl', 'rose', 'gold'], ['holo', 'ultramarine', 'white'], ['teal', 'pearl', 'copper', 'white'], ['lemon', 'white', 'cerulean', 'rose'], ['magenta', 'orange', 'white', 'gold'], ['shift', 'violet', 'pearl'], ['ember', 'gold', 'white'], ['viridian', 'lemon', 'white', 'glitter'], ['violet', 'pearl', 'cerulean', 'rose'], ['holo', 'black', 'silver'], ['ultramarine', 'white', 'ochre', 'copper'], ['phthalo', 'white', 'teal', 'pearl'], ['red', 'rose', 'white', 'glitter']]
/** Ways of stirring: where the knife is after so much of its way (0 to 1), and how many seconds it takes. */
const STROKES = [
  () => { const s = one([1, -1]), a0 = any(0, 6.3), turns = any(3, 4.4), R = any(2.3, 3.1), out = random() < 0.4, x = any(-0.5, 0.5), y = any(-0.5, 0.5); return [any(10, 14), (u) => { const k = out ? u : 1 - u, r = 0.35 + (R - 0.35) * k, a = a0 + s * turns * 2 * PI * u; return [x + r * cos(a), y + r * sin(a)] }] }, // a spiral, inwards or outwards
  () => { const a0 = any(0, 6.3), n = floor(any(2, 4)), t = any(0, PI), w = any(2.4, 3.2), h = any(1.2, 1.9); return [n * any(4, 5), (u) => { const a = a0 + n * 2 * PI * u, x = w * sin(a), y = h * sin(2 * a); return [x * cos(t) - y * sin(t), x * sin(t) + y * cos(t)] }] }, // an eight
  () => { const s = one([1, -1]), y0 = any(-1.6, 1.6), k = any(0.5, 1.3); return [any(4, 6), (u) => [s * (-3.7 + 7.4 * u), y0 + k * sin(u * 2 * PI)]] }, // one long, calm stroke across
  () => { const s = one([1, -1]), n = floor(any(4, 6)), w = any(1.9, 2.8), t = any(-0.5, 0.5); return [n * any(1.3, 1.7), (u) => { const y = s * (2.5 - 5 * u), x = w * sin(n * PI * u); return [x * cos(t) - y * sin(t), x * sin(t) + y * cos(t)] }] }, // to and fro, a little further every time
  () => { const p = floor(any(3, 6)), a0 = any(0, 6.3); return [any(11, 14), (u) => { const a = a0 + 2 * PI * u * 1.05, r = 2 + 0.95 * cos(p * a); return [r * cos(a), r * sin(a)] }] } // a flower
]
export class Loose {
  /** app: the game; it asks for step(dt) as long as the knife is to work by itself. */
  constructor(app) { Object.assign(this, { app, todo: [], now: null, t: 0, first: true }); this.wake(true) }
  /** While it works by itself the screen stays on. */
  async wake(on) { this.on = on; try { if (on) this.lock = await navigator.wakeLock?.request('screen'); if (!this.on) { const l = this.lock; this.lock = null; await l?.release() } } catch {} }
  /** Somebody takes the knife: it lets go, and later goes on with what lies there then. */
  pause() { const { app: g, now } = this; if (now?.way || now?.tap) g.knife.up(); if (now?.tube !== undefined) for (const t of g.tubes) t.back(); this.now = null; this.todo = []; this.first = true }
  stop() { this.pause(); this.wake(false) }
  /** What comes next: one round from bare glass to bare glass. */
  plan() {
    const { app: g } = this, l = [], n = g.tubes.length, a0 = any(0, 6.3), R = any(1.3, 1.9), some = g.glass.on.reduce((a, b) => a + b, 0) > 0.05
    if (!this.first) l.push({ colors: true }, { rest: 1.6 }); else if (some) l.push(...this.stirs(3))
    this.first = false; if (l.length === 0 || l[0].colors) { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 2 * PI; l.push({ tube: i, at: [R * cos(a), R * sin(a)], long: any(0.95, 1.5) }, { rest: any(0.15, 0.4) }) } if (random() < 0.6) l.push({ tube: floor(random() * n), at: [any(-0.3, 0.3), any(-0.3, 0.3)], long: any(0.6, 1) }) }
    l.push({ rest: 0.7 }, ...this.stirs(floor(any(8, 12))))
    // at the end the scraper pulls clean lanes through it, one beside the other
    const s = one([1, -1]), across = random() < 0.5; for (let i = 0; i < 4; i++) { const at = s * (-2.8 + i * 1.9), f = (u) => (across ? [-4.4 + 8.8 * u, at] : [at, 4.4 - 8.8 * u]); l.push({ way: f, long: any(1.7, 2.2), tool: SCRAPER }, { rest: 0.45 }) }
    l.push({ rest: 1.4 }); return l
  }
  stirs(n) { const l = []; for (let i = 0; i < n; i++) { const [long, way] = one(STROKES)(); l.push({ way, long }, { rest: any(0.35, 1.1) }); if (random() < 0.22) for (let k = floor(any(2, 4)), x = any(-4.2, 4.2), y = one([-4.3, 4.3]); k > 0; k--) l.push({ tap: [x + any(-0.4, 0.4), y] }, { rest: any(0.12, 0.3) }) } return l }
  step(dt) {
    const { app: g } = this, K = g.knife; if (this.lock?.released && !document.hidden) { this.lock = null; this.wake(true) } if (!this.now) { if (!this.todo.length) this.todo = this.plan(); this.now = this.todo.shift(); this.t = 0; const m = this.now; if (m.way) K.put(m.way(0), m.tool || KNIFE); else if (m.tap) K.put(m.tap); else if (m.colors) g.others(); else if (m.tube !== undefined) { const t = g.tubes[m.tube]; if (!t) return void (this.now = null); t.hold(m.at); t.squeeze() } }
    const m = this.now; this.t += dt; if (m.rest) { if (this.t > m.rest) this.now = null } else if (m.way) { const u = min(1, this.t / m.long); K.want = m.way(ease(u) * 0.55 + u * 0.45); if (u >= 1) { K.up(true); this.now = null } } else if (m.tap) { if (this.t > 0.07) { K.up(); this.now = null } } else if (m.colors) { if (g.wiping === undefined && this.t > 0.6) this.now = null } else { const t = g.tubes[m.tube]; if (!t) this.now = null; else if (this.t > m.long && t.pressed) t.back(); else if (this.t > m.long && !t.jobs.length) this.now = null; else if (this.t > m.long + 3) { t.jobs = []; t.back(); this.now = null } }
  }
}
