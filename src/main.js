// So far: the glass, three heaps of paint, and a knife to go through them.
import { context, compiled } from './gl/gl.js'
import { Glass, KNIFE, SCRAPER } from './paint/glass.js'
import { Table } from './render/table.js'
import { Rope, Knife } from './paint/hand.js'

const $ = (id) => document.getElementById(id), canvas = $('gl'), { min, max, hypot, sin, cos, exp } = Math
class App {
  constructor(gl, P) {
    this.gl = gl; this.t = 0; this.scale = 1; const small = min(innerWidth, innerHeight) < 600
    this.glass = new Glass(gl, P.glass, 10.4, small ? 75 : 100); this.table = new Table(gl, canvas, P.table); this.knife = new Knife(this.glass); this.lean = [0, 0]; this.to = [0, 0]
    this.sets = [['yellow', 'phthalo', 'white'], ['red', 'yellow', 'white'], ['magenta', 'cerulean', 'white'], ['ultramarine', 'orange', 'white'], ['lemon', 'magenta', 'ultramarine']]; this.set = 0; this.fresh()
    this.hands(); addEventListener('resize', () => (this.w = 0))
  }
  /** Three heaps come out of nowhere, and the knife goes through them once. */
  fresh() { const keys = this.sets[this.set++ % this.sets.length]; this.glass.clear(); this.table.palette(keys); this.keys = keys; this.ropes = keys.map((_, k) => { const a = 2.3 - k * 2.05; return new Rope(this.glass, k, 1.75 * cos(a), 1.55 * sin(a)) }); this.t = 0; this.glass.next = 0; this.show = 1; this.used = false }
  hands() {
    const at = (e) => { const v = this.table.view; return [v[0] + (e.clientX / innerWidth - 0.5) * v[2], v[1] - (e.clientY / innerHeight - 0.5) * v[3]] }, { knife } = this
    canvas.addEventListener('pointermove', (e) => { this.to = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]; if (this.show) return; for (const c of e.getCoalescedEvents?.() || []) knife.want = at(c); knife.want = at(e) })
    canvas.addEventListener('pointerdown', (e) => { this.show = 0; this.used = true; knife.put(at(e), e.button === 2 || this.scrape ? SCRAPER : KNIFE); try { canvas.setPointerCapture(e.pointerId) } catch {} })
    for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => knife.up())
    addEventListener('contextmenu', (e) => e.preventDefault())
    $('again').onclick = () => this.fresh(); $('tool').onclick = () => { this.scrape = !this.scrape; $('tool').textContent = this.scrape ? 'Take the knife' : 'Take the scraper' }
  }
  layout() {
    const w = innerWidth, h = innerHeight, d = min(devicePixelRatio || 1, 2) * this.scale; if (this.w === w && this.h === h) return
    this.w = w; this.h = h; canvas.width = w * d; canvas.height = h * d; const z = w > h ? 9.4 : 9.4 * (h / w) * 0.94; this.table.view = [0, 0, (z * w) / h, z]
  }
  frame(dt) {
    this.layout(); this.t += dt; const { knife, table, glass } = this
    if (this.show) { // it plays by itself until somebody takes the knife
      if (this.t < 2.6) this.ropes.forEach((r, k) => { const s = this.t - k * 0.25; if (s > 0 && s < 1.9) r.flow(dt * (k === 1 && this.keys[1] === 'phthalo' ? 0.42 : 1.15)) })
      const s = (this.t - 3.1) / 3.4; if (s > 0 && s < 1) { const e = s * s * (3 - 2 * s), a = 2.75 - e * 7.4, r = 2.5 * (1 - 0.72 * e); const p = [r * cos(a) * 1.05, r * sin(a) * 0.92]; if (!knife.down) knife.put(p); else knife.want = p } else if (s >= 1) { knife.up(); this.show = 0 }
    }
    knife.step(dt); glass.settle(this.t)
    for (const i of [0, 1]) this.lean[i] += (this.to[i] * 0.5 + 0.10 * sin(this.t * (0.23 + 0.11 * i)) - this.lean[i]) * (1 - exp(-dt * 3))
    table.lean = [this.lean[0], -this.lean[1]]
    table.draw(glass, dt, (t) => { if (!knife.at || (!this.used && !knife.down)) return; const at = { x: knife.at[0], y: knife.at[1], a: knife.handle, lift: knife.lift }, o = { bend: [knife.down ? 0.7 : 0, 0] }; if (knife.tool === SCRAPER) t.scraper(at, o); else t.knife(at, glass, o) })
  }
}
async function start() {
  const gl = context(canvas); if (!gl) return ($('say').textContent = 'This needs a graphics card, and your browser can’t reach one right now (WebGL 2).')
  const P = { glass: Glass.programs(gl), table: Table.programs(gl) }
  await Promise.all([compiled(Object.values(P).flatMap((x) => Object.values(x))), ...['620 90px Archivo', '400 34px Archivo'].map((f) => document.fonts.load(f))])
  const app = (window.app = new App(gl, P)); let last = performance.now(); const loop = (t) => { requestAnimationFrame(loop); const dt = min(0.05, (t - last) / 1000); last = t; if (dt > 0) app.frame(dt) }; requestAnimationFrame(loop)
}
start()
// On the private preview only: how fast it runs, so that it can be made to run well where it is looked at.
if (location.port === '8496') { let l = 0, f = [], w = []; const r = (t) => { if (l) { const d = t - l; f.push(d); if (window.app?.knife.down) w.push(d) } l = t; requestAnimationFrame(r) }, m = (a) => { a.sort((x, y) => x - y); return a.length ? [a[a.length >> 1], a[Math.floor(a.length * 0.95)]].map((x) => +x.toFixed(1)) : null }; requestAnimationFrame(r); setInterval(() => { if (w.length > 40) fetch('tempo', { method: 'POST', body: JSON.stringify({ all: m(f), working: m(w), n: w.length, size: [innerWidth, innerHeight, devicePixelRatio], gpu: app.gl.getParameter(app.gl.RENDERER) }) }).catch(() => {}); f = []; w = [] }, 8000) }
