// Draws the table: the glass with the paint on it, and whatever else lies there. It looks at things and never changes them.
import { Program, bind } from '../gl/gl.js'
import { RGB } from '../paint/light.js'
import { PIGMENTS } from '../paint/pigments.js'
import * as S from './shaders.js'
import * as O from './objects.js'
import { labels } from './labels.js'
import { mix } from '../paint/pigments.js'
import { toRGB } from '../paint/light.js'

export class Table {
  static programs(gl) { const P = (v, f, n) => new Program(gl, v, f, n); return { table: P(S.FULL, S.TABLE_F, 'table'), tube: P(O.PLACE, O.TUBE_F, 'tube'), knife: P(O.PLACE, O.KNIFE_F, 'knife'), brush: P(O.PLACE, O.BRUSH_F, 'brush') } }
  constructor(gl, canvas, programs) {
    Object.assign(this, { gl, canvas, p: programs, t: 0, lean: [0, 0], view: [0, 0, 16, 16], glass: { x: 0, y: 0 } }); this.none = gl.createVertexArray()
    const eye = [0, 1, 2].flatMap((c) => RGB.map((v) => v[c])); this.eye = new Float32Array(eye); this.palette([])
  }
  /** The paints on the table today, up to seven. */
  palette(keys) {
    const k = new Float32Array(84), cover = Array(8).fill(0); keys.forEach((key, i) => { k.set(PIGMENTS[key].k, i * 12); cover[i] = PIGMENTS[key].cover })
    Object.assign(this, { keys, k, coverA: cover.slice(0, 4), coverB: cover.slice(4), colours: keys.map((key) => toRGB(mix({ [key]: 1 })).map((x) => Math.max(0, x))) })
    this.label = labels(this.gl, keys, this.label)
  }
  /** One of the things: where, which way it points, how high it is held. */
  thing(name, { x, y, a = 0, lift = 0, scale = 1, box }, set = {}) {
    const { gl, p } = this
    p[name].use({ uLean: this.lean, uView: this.view, uT: this.t, uAt: [x, y, Math.cos(a), Math.sin(a)], uBox: box, uPx: (0.75 * this.view[2]) / this.canvas.width / scale, uScale: scale, uLift: lift, ...set }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  tube(i, at, { full = 1, press = 0, look = 0 } = {}) { this.thing('tube', { ...at, box: [-1.4, 8.6, -2.6, 2.6] }, { uLabel: this.label, uTube: [full, i, press, look], uColour: this.colours[i] }) }
  knife(at, { paint = [0.5, 0.5, 0.5], much = 0, bend = [0, 0] } = {}) { this.thing('knife', { ...at, box: [-2.8, 11.4, -2, 2] }, { uPaint: [...paint, much], uBend: bend }) }
  brush(at, { paint = [0.5, 0.5, 0.5], full = 1, press = 0, sway = 0 } = {}) { this.thing('brush', { ...at, box: [-1.4, 11, -2.6, 2.6] }, { uPaint: [...paint, full], uBend: [press, sway] }) }
  draw(glass, dt = 0, things = null) {
    const { gl, p } = this; this.t += dt; glass.surface()
    gl.bindVertexArray(this.none); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    p.table.use({ uLean: this.lean, uView: this.view, uT: this.t % 7, uK: this.k, uCoverA: this.coverA, uCoverB: this.coverB, uEye: this.eye, uA: glass.a, uB: glass.b, uHigh: glass.high, uLow: glass.low[1], uGlass: [this.glass.x, this.glass.y, glass.w / 2 + 0.25, glass.h / 2 + 0.25], uSize: [glass.w, glass.h], uPx: this.view[2] / this.canvas.width })
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    if (things) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); things(this); gl.disable(gl.BLEND) }
  }
}
