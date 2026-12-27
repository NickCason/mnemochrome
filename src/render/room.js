// The room the glass lies in: a real table with what belongs on it, taken beforehand by a path tracer, in every light by itself (tools/studio). Here its pictures are fetched when they are needed, and it is said how they add up.
const AT = { palette: [-24, -17, 50, 28], board: [22, -17, 50, 28] } // which part of the table each of them shows: from where, how much, in centimeters
const CANDLE = { palette: [15.8, -2.2], board: [57.6, 4.4] }, MID = { palette: [0, 0], board: [46, 0] }
/** What each light is made of: the pictures, how strong each is, and 1 where leaves move in front of it; to: the way to where it comes from; far: how high it stands and how much one notices that it is near. */
export const SHINE = {
  day: { of: [['soft', [0.92, 0.95, 1.02], 0], ['sun', [1.05, 0.80, 0.50], 1]], to: () => [-0.62, 0.66] },
  lamp: { of: [['lamp', [1.55, 1.5, 1.4], 0]], to: () => [0.68, 0.6], near: (p) => [MID[p][0] + 17, 15, 27, 0.45] },
  tube: { of: [['tube', [1.05, 1.05, 1.05], 0]], to: () => [-0.25, 0.87] },
  candle: { of: [['flameA', [1.5, 1.35, 1.15], 0], ['flameB', [1.5, 1.35, 1.15], 0]], to: (p) => (p === 'board' ? [0.86, 0.29] : [0.9, -0.12]), near: (p) => [...CANDLE[p], 8.6, 0.62] }
}
const LEAVES = 'leaves', TAKEN = 2 // which taking of the pictures this is: browsers keep them, and only a new number makes them look again
export class Room {
  constructor(gl, size = '') { Object.assign(this, { gl, size, all: new Map(), line: Promise.resolve() }); this.none = this._tex(1, 1, new Uint8Array([0, 0, 0])) }
  _tex(w, h, data) {
    const { gl } = this, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB8, w, h); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (ArrayBuffer.isView(data)) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGB, gl.UNSIGNED_BYTE, data); else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGB, gl.UNSIGNED_BYTE, data)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, w === h && w > 1 ? gl.REPEAT : gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, target: gl.TEXTURE_2D, w, h }
  }
  async _fetch(name) { const r = await fetch(`${import.meta.env?.BASE_URL || '/'}room/${name}${name[0] === 'q' || name === LEAVES ? '' : this.size}.avif?${TAKEN}`); if (!r.ok) throw new Error(name); return this.open(await r.blob()) }
  /** Unpacks a picture and gives it to the card: one after the other, for each of them is large while that happens. */
  open(blob) { const next = this.line.then(async () => { const b = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), t = this._tex(b.width, b.height, b); b.close?.(); return t }); this.line = next.catch(() => {}); return next }
  /** Lets go of every picture but those that begin like this and end like that. */
  keep(begin, end) { for (const [n, e] of this.all) if (e.t && n !== LEAVES && !(begin.some((b) => n.startsWith(b)) && end.some((x) => n.endsWith(x)))) { this.gl.deleteTexture(e.t.t); this.all.delete(n) } }
  /** One of the pictures, if it is there already; else it is sent for. */
  get(name) { let e = this.all.get(name); if (!e) { e = { t: null }; e.wait = this._fetch(name).then((t) => (e.t = t), () => { e.bad = true }); this.all.set(name, e) } return e.t }
  /** Everything a light needs in a place. Says true once it is there. bare: also the table without the glass, for when that is lifted. */
  has(place, light, bare = false) { return [LEAVES, ...SHINE[light].of.flatMap(([n]) => [`${place[0]}_${n}`, ...(bare && place === 'palette' ? [`q_${n}`] : [])])].map((n) => !!this.get(n)).every(Boolean) }
  async wait(place, light) { this.has(place, light); const l = [LEAVES, ...SHINE[light].of.map(([n]) => `${place[0]}_${n}`)]; await Promise.all(l.map((n) => this.all.get(n).wait)); return l.every((n) => this.all.get(n).t) }
  /** What the shader wants to know: which pictures, where each belongs, how strong. lights: [name, how much, its white]; places: what one can see of; lifted: how far the glass is off the table, at first the picture without it fades in; flame: which way the flame leans, 0 to 1. */
  slots(lights, places, lifted, flame) {
    const P = [], R = new Float32Array(16), G = new Float32Array(16), Q = [], S = new Float32Array(8); let n = 0
    const put = (t, p, g, leaf) => { if (!t || n > 3) return; P[n] = t; R.set(AT[p], n * 4); G.set([...g, leaf], n * 4); n++ }
    for (const [name, much, white] of lights) SHINE[name].of.forEach(([layer, gain, leaf], i) => {
      const k = name === 'candle' ? (i ? flame : 1 - flame) : 1, g = gain.map((x, c) => x * white[c] * much * k), bare = lifted > 0 && places.includes('palette') && this.get(`q_${layer}`), a = bare ? (lights.length > 1 ? 1 : lifted) : 0
      for (const p of places) if (p !== 'palette' || a < 1) put(this.get(`${p[0]}_${layer}`), p, g.map((x) => x * (p === 'palette' ? 1 - a : 1)), leaf)
      if (a > 0) put(bare, 'palette', g.map((x) => x * a), leaf)
      if (lifted > 0 && i === 0 && Q.length < 2) { const t = this.get(`p_${layer}`); if (t) { S.set([...g.map((x) => (name === 'candle' ? x / Math.max(k, 0.01) : x)), 0], Q.length * 4); Q.push(t) } }
    })
    return { uP0: P[0] || this.none, uP1: P[1] || this.none, uP2: P[2] || this.none, uP3: P[3] || this.none, uQ0: Q[0] || this.none, uQ1: Q[1] || this.none, uR: R, uG: G, uS: S, uSr: AT.palette, uLeaf: this.get(LEAVES) || this.none }
  }
}
