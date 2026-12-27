// Draws the table: the glass with the paint on it, and whatever else lies there. It looks at things and never changes them.
import { Program, texture, target, bind } from '../gl/gl.js'
import { RGB } from '../paint/light.js'
import { PIGMENTS, mix } from '../paint/pigments.js'
import * as S from './shaders.js'
import * as O from './objects.js'
import { labels } from './labels.js'
import { toRGB } from '../paint/light.js'

const PLAIN = { matt: [0.5, 0.5, 0.5], face: [0, 0, 0], mid: [0, 0, 0], flop: [0, 0, 0], spark: [0, 0, 0] }
export class Table {
  static programs(gl) { const P = (v, f, n) => new Program(gl, v, f, n); return { ground: P(S.FULL, S.GROUND_F, 'ground'), table: P(S.FULL, S.TABLE_F, 'table'), tube: P(O.PLACE, O.TUBE_F, 'tube'), knife: P(O.PLACE, O.KNIFE_F, 'knife'), brush: P(O.PLACE, O.BRUSH_F, 'brush'), scraper: P(O.PLACE, O.SCRAPER_F, 'scraper'), ring: P(O.PLACE, O.RING_F, 'ring') } }
  constructor(gl, canvas, programs) {
    Object.assign(this, { gl, canvas, p: programs, t: 0, lean: [0, 0], view: [0, 0, 16, 16], glass: { x: 0, y: 0 }, flip: 0, back: null, lamp: [1, 1, 1], dim: 0 }); this.none = gl.createVertexArray()
    const eye = [0, 1, 2].flatMap((c) => RGB.map((v) => v[c])); this.eye = new Float32Array(eye); this.palette([])
  }
  /** The paints on the glass, up to seven; null: that place is free. */
  palette(keys) {
    const k = new Float32Array(84), cover = Array(8).fill(0), P = keys.map((key) => PIGMENTS[key]), of = (w) => Array.from({ length: 8 }, (_, i) => P[i]?.[w] || 0), three = (w) => { const f = new Float32Array(21); P.forEach((p, i) => p?.flake && f.set(p[w], i * 3)); return f }; P.forEach((p, i) => { if (!p) return; k.set(p.k, i * 12); cover[i] = p.cover })
    const spark = new Float32Array(21); P.forEach((p, i) => p?.flake && spark.set([p.fine, p.big, p.soft], i * 3)); const four = (v) => [v.slice(0, 4), v.slice(4)], [coverA, coverB] = four(cover), [flakeA, flakeB] = four(of('flake')), [veilA, veilB] = four(of('veil')), [plainA, plainB] = four(of('flake').map((x, i) => (P[i] && !x ? 1 : 0)))
    this.paint = { uK: k, uCoverA: coverA, uCoverB: coverB, uEye: this.eye, uFlakeA: flakeA, uFlakeB: flakeB, uFace: three('face'), uMid: three('mid'), uFlop: three('flop'), uSpark: spark, uVeilA: veilA, uVeilB: veilB, uPlainA: plainA, uPlainB: plainB }
  }
  /** The tubes on the table: what is printed on them. */
  tubes(keys) {
    const now = keys.join(); if (now === this.printed) return; this.printed = now; this.label = labels(this.gl, keys, this.label); const O = [0, 0, 0]
    this.look = keys.map((key) => { const p = PIGMENTS[key]; return { uColour: toRGB(mix({ [key]: 1 })).map((x) => Math.max(0, x)), uFaceT: p.flake ? p.face : O, uMidT: p.flake ? p.mid : O, uFlopT: p.flake ? p.flop : O, uSparkT: p.flake ? [p.fine, p.big, p.soft] : O } })
  }
  /** One of the things: where, which way it points, how high it is held. */
  thing(name, { x, y, a = 0, lift = 0, scale = 1, box }, set = {}) {
    const { gl, p } = this
    p[name].use({ uLean: this.lean, uLamp: this.lamp, uDim: this.dim, uView: this.view, uT: this.t, uAt: [x, y, Math.cos(a), Math.sin(a)], uBox: box, uPx: (0.75 * this.view[2]) / this.canvas.width / scale, uScale: scale, uLift: lift, ...set }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  tube(i, at, { full = 1, press = 0, look = 0 } = {}) { this.thing('tube', { ...at, box: [-1.4, 8.6, -2.6, 2.6] }, { uLabel: this.label, uCell: this.label.cell(i), uTube: [full, i, press, look], ...this.look[i] }) }
  /** The knife, with what sticks to it. */
  knife(at, glass, { bend = [0, 0] } = {}) { const d = glass.lies - (at.a || 0); this.thing('knife', { ...at, box: [-2.8, 11.4, -2, 2] }, { ...this.paint, uFilmA: glass.film[0].t[0], uFilmB: glass.film[0].t[1], uLies: [Math.cos(d + (at.a || 0)), Math.sin(d + (at.a || 0)), glass.fine], uBend: bend }) }
  ring(at, r, strong = 1) { this.thing('ring', { ...at, box: [-r - 0.3, r + 0.3, -r - 0.3, r + 0.3] }, { uRing: r, uStrong: strong }) }
  scraper(at, { bend = [0, 0] } = {}) { this.thing('scraper', { ...at, box: [-1.6, 9.2, -3.2, 3.2] }, { uBend: bend }) }
  brush(at, { paint = null, full = 1, press = 0, sway = 0 } = {}) { const c = paint || PLAIN; this.thing('brush', { ...at, box: [-1.4, 11, -2.6, 2.6] }, { uPaint: [...c.matt, paint ? full : 0], uBend: [press, sway], uFaceP: c.face, uMidP: c.mid, uFlopP: c.flop, uSparkP: c.spark }) }
  draw(glass, dt = 0, things = null) {
    const { gl, p } = this; this.t += dt; glass.surface()
    const { width: W, height: H } = this.canvas, f = this.flip * Math.PI, back = this.back || PLAIN, where = { uView: this.view, uGlass: [this.glass.x, this.glass.y, glass.rim, glass.rim], uFlip: [Math.cos(f), Math.sin(f), Math.sin(f) * (glass.rim + 0.5), 38], uPx: this.view[2] / W }, now = [W, H, ...this.view, this.glass.x, this.glass.y, this.flip].join()
    gl.bindVertexArray(this.none)
    if (now !== this.drawn) { if (this.ground?.w !== W || this.ground?.h !== H) { if (this.ground) { gl.deleteTexture(this.ground.t); gl.deleteFramebuffer(this.groundF.f) } this.ground = texture(gl, W, H, 'rgba16f'); this.groundF = target(gl, [this.ground]) } bind(gl, this.groundF); p.ground.use({ ...where, uLean: this.lean }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.drawn = now }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    p.table.use({ ...where, uLamp: this.lamp, uDim: this.dim, uGround: this.ground, uLean: this.lean, uT: this.t % 7, ...this.paint, uA: glass.a, uB: glass.b, uHigh: glass.high, uLow: glass.low[1], uSize: [glass.w, glass.h], uTA: glass.top[0].t[0], uTB: glass.top[0].t[1], uFresh: glass.fresh ? 1 : 0, uBack: back.matt, uBackF: back.face, uBackM: back.mid, uBackB: back.flop, uBackG: back.spark })
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    if (things) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); things(this); gl.disable(gl.BLEND) }
  }
}
