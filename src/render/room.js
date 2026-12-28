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
/** Ways to unpack a picture for the card. The first is the quickest, but what Safari on a Mac unpacks like that arrives on the card as nothing but black; so there the second comes first. After each one it is looked at whether anything has arrived, and if not the next way is tried. The last one hands over nothing but numbers. */
const image = async (blob) => { const i = new Image(), u = URL.createObjectURL(blob); try { i.src = u; await i.decode() } finally { URL.revokeObjectURL(u) } return i }
const SAFARI = /AppleWebKit\//.test(navigator.userAgent) && !/Chrom(e|ium)\//.test(navigator.userAgent) // and every browser on an iPhone or iPad
const WAYS = [
  async (blob) => { const b = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); return { w: b.width, h: b.height, data: b, done: () => b.close?.() } },
  async (blob) => { const i = await image(blob); return { w: i.naturalWidth, h: i.naturalHeight, data: i, done: () => i.removeAttribute('src') } }, // (its colors as they are written: see _tex)
  async (blob) => { const i = await image(blob), w = i.naturalWidth, h = i.naturalHeight, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(i, 0, 0); i.removeAttribute('src'); const q = k.getImageData(0, 0, w, h).data, data = new Uint8Array(w * h * 3); for (let i = 0, j = 0; i < q.length; i += 4) { data[j++] = q[i]; data[j++] = q[i + 1]; data[j++] = q[i + 2] } c.width = 0; return { w, h, data } }
]
const LEAVES = 'leaves', TAKEN = 2 // which taking of the pictures this is: browsers keep them, and only a new number makes them look again
export class Room {
  constructor(gl, size = '') { Object.assign(this, { gl, size, all: new Map(), line: Promise.resolve(), way: SAFARI ? 1 : 0, eye: gl.createFramebuffer() }); this.none = this._tex(1, 1, new Uint8Array([0, 0, 0])) }
  _tex(w, h, data) {
    const { gl } = this, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB8, w, h); gl.held = (gl.held || 0) + w * h * 4; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); if (ArrayBuffer.isView(data)) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGB, gl.UNSIGNED_BYTE, data); else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGB, gl.UNSIGNED_BYTE, data)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, w === h && w > 1 ? gl.REPEAT : gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, target: gl.TEXTURE_2D, w, h }
  }
  /** Sends for a picture and puts it into e.t. What gets lost on the way is sent for again: after a second and a half, after three, after six, and so on. wanted: whether anybody still needs it when it comes. */
  send(e, url, wanted = () => true) {
    if (e.t || e.wait || this.blind || performance.now() < (e.again || 0)) return e.t
    e.wait = fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => this.open(b)).then((t) => { e.wait = null; if (wanted()) e.t = t; else this.gl.deleteTexture(t.t) }, () => { e.wait = null; e.again = performance.now() + 1500 * 2 ** Math.min(e.lost || 0, 5); e.lost = (e.lost || 0) + 1 }); return null
  }
  /** Unpacks a picture and gives it to the card: one after the other, for each of them is large while that happens. */
  open(blob) {
    const { gl } = this, next = this.line.then(async () => {
      for (let k = this.way; k < WAYS.length && !gl.isContextLost(); k++) { let t = null; try { const p = await WAYS[k](blob); t = this._tex(p.w, p.h, p.data); const ok = this.there(t); p.done?.(); if (ok) { this.way = k; this.sees = true; return t } } catch {} if (t) gl.deleteTexture(t.t) }
      this.way = 0; this.missed = (this.missed || 0) + 1; throw new Error('nothing arrived')
    }); this.line = next.catch(() => {}); return next
  }
  /** It has got several pictures and could not make anything of one of them: an older browser that does not know this kind. */
  get blind() { return !this.sees && this.missed > 1 }
  /** Has anything arrived? The line through the middle is black in none of them. This has to be asked at once: on an iPad a picture is lost again if nobody uses it right after it was handed over, and looking at it counts. */
  there(t) {
    const { gl } = this, line = new Uint8Array(t.w * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, this.eye); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0); gl.readPixels(0, t.h >> 1, t.w, 1, gl.RGBA, gl.UNSIGNED_BYTE, line); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return line.some((v, i) => v > 3 && i % 4 < 3)
  }
  /** Lets go of every picture but those that begin like this and end like that. */
  keep(begin, end) { for (const [n, e] of this.all) if (e.t && n !== LEAVES && !(begin.some((b) => n.startsWith(b)) && end.some((x) => n.endsWith(x)))) { this.gl.deleteTexture(e.t.t); this.all.delete(n) } }
  /** One of the pictures, if it is there already; else it is sent for. */
  get(name) { let e = this.all.get(name); if (!e) this.all.set(name, (e = { t: null })); return e.t || this.send(e, `${import.meta.env?.BASE_URL || '/'}room/${name}${name[0] === 'q' || name === LEAVES ? '' : this.size}.avif?${TAKEN}`, () => this.all.get(name) === e) }
  /** Everything a light needs in a place. Says true once it is there. bare: also the table without the glass, for when that is lifted. */
  has(place, light, bare = false) { return [LEAVES, ...SHINE[light].of.flatMap(([n]) => [`${place[0]}_${n}`, ...(bare && place === 'palette' ? [`q_${n}`] : [])])].map((n) => !!this.get(n)).every(Boolean) }
  /** Until everything is there, but no longer than so many milliseconds. */
  async wait(place, light, most) { const t = performance.now(); while (!this.has(place, light)) { if (this.blind || performance.now() - t > most) return false; await new Promise((r) => setTimeout(r, 60)) } return true }
  /** What the shader wants to know: which pictures, where each belongs, how strong. lights: [name, how much, its white]; places: what one can see of; lifted: how far the glass is off the table, at first the picture without it fades in; flame: which way the flame leans, 0 to 1. */
  slots(lights, places, lifted, flame) {
    const P = [], R = new Float32Array(16), G = new Float32Array(16), Q = [], S = new Float32Array(8); let n = 0
    const put = (t, p, g, leaf) => { if (!t || n > 3) return; P[n] = t; R.set(AT[p], n * 4); G.set([...g, leaf], n * 4); n++ }
    for (const [name, much, white] of lights) SHINE[name].of.forEach(([layer, gain, leaf], i) => {
      const k = name === 'candle' ? (i ? flame : 1 - flame) : 1, g = gain.map((x, c) => x * white[c] * much * k), bare = lifted > 0 && places.includes('palette') && this.get(`q_${layer}`), a = bare ? (lights.length > 1 ? 1 : lifted) : 0
      for (const p of places) if (p !== 'palette' || a < 1) put(this.get(`${p[0]}_${layer}`) || (p === 'board' && this.all.get(`q_${layer}`)?.t), p, g.map((x) => x * (p === 'palette' ? 1 - a : 1)), leaf)
      if (a > 0) put(bare, 'palette', g.map((x) => x * a), leaf)
      if (lifted > 0 && i === 0 && Q.length < 2) { const t = this.get(`p_${layer}`); if (t) { S.set([...g.map((x) => (name === 'candle' ? x / Math.max(k, 0.01) : x)), 0], Q.length * 4); Q.push(t) } }
    })
    return { uP0: P[0] || this.none, uP1: P[1] || this.none, uP2: P[2] || this.none, uP3: P[3] || this.none, uQ0: Q[0] || this.none, uQ1: Q[1] || this.none, uR: R, uG: G, uS: S, uSr: AT.palette, uLeaf: this.get(LEAVES) || this.none }
  }
}
