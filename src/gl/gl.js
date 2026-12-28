// A thin layer over WebGL2: programs that know their own uniforms, textures, framebuffers. Nothing else.

/**
 * The kinds of graphics one can ask for. In Safari each has a queue of its own, and once a single drawing in it has been stopped, everything that is asked for in that queue is dead from the start, for as long as the app stays open
 * (webkit.org/b/328185). So whoever is refused asks for the next kind.
 */
export const KINDS = ['high-performance', 'default', 'low-power']

export function context(canvas, { antialias = false, depth = false, kind = KINDS[0] } = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias,
    depth,
    stencil: false,
    powerPreference: kind,
    preserveDrawingBuffer: false
  })
  if (!gl || gl.isContextLost()) return null
  // Whole floats to draw into are wanted; where a browser only has halves they do, a little less exactly.
  if (!gl.getExtension('EXT_color_buffer_float')) {
    if (!gl.getExtension('EXT_color_buffer_half_float')) return null
    for (const k of ['r32f', 'rg32f', 'rgba32f']) FORMATS[k] = FORMATS[k.replace('32', '16')]
  }
  gl.getExtension('KHR_parallel_shader_compile')
  gl.getExtension('OES_texture_float_linear')
  gl.disable(gl.DITHER)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.bindVertexArray(gl.createVertexArray())
  return gl
}

const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp isampler2D;\n'

/** Compiles right away, looks at the result only when first used: a browser that can compile beside the page then does. */
export class Program {
  constructor(gl, vs, fs, name = '') {
    this.gl = gl
    this.name = name
    this.src = [vs, fs]
    const p = (this.p = gl.createProgram())
    this.sh = [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs]
    ].map(([t, s]) => {
      const h = gl.createShader(t)
      gl.shaderSource(h, HEAD + s)
      gl.compileShader(h)
      gl.attachShader(p, h)
      return h
    })
    gl.linkProgram(p)
    this.u = null
  }
  ready() {
    const e = this.gl.getExtension('KHR_parallel_shader_compile')
    return this.u || !e || this.gl.getProgramParameter(this.p, e.COMPLETION_STATUS_KHR)
  }
  link() {
    const { gl, p } = this,
      t0 = performance.now()
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const why = this.sh.map((h) => gl.getShaderInfoLog(h)).join('\n') + '\n' + gl.getProgramInfoLog(p)
      throw new Error(`program ${this.name}: ${why}`)
    }
    if (globalThis.__links) globalThis.__links.push([this.name, Math.round(performance.now() - t0)])
    this.sh.forEach((h) => gl.deleteShader(h))
    this.u = {}
    let unit = 0
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
    gl.useProgram(p)
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i),
        name = a.name.replace(/\[0\]$/, ''),
        l = gl.getUniformLocation(p, a.name),
        set = {
          [gl.FLOAT]: (v) => (a.size > 1 ? gl.uniform1fv(l, v) : gl.uniform1f(l, v)),
          [gl.FLOAT_VEC2]: (v) => gl.uniform2fv(l, v),
          [gl.FLOAT_VEC3]: (v) => gl.uniform3fv(l, v),
          [gl.FLOAT_VEC4]: (v) => gl.uniform4fv(l, v),
          [gl.INT]: (v) => gl.uniform1i(l, v),
          [gl.UNSIGNED_INT]: (v) => gl.uniform1ui(l, v),
          [gl.INT_VEC2]: (v) => gl.uniform2iv(l, v),
          [gl.INT_VEC3]: (v) => gl.uniform3iv(l, v),
          [gl.INT_VEC4]: (v) => gl.uniform4iv(l, v),
          [gl.FLOAT_MAT3]: (v) => gl.uniformMatrix3fv(l, false, v),
          [gl.FLOAT_MAT4]: (v) => gl.uniformMatrix4fv(l, false, v)
        }[a.type]
      if (set) this.u[name] = set
      else {
        const k = unit++
        gl.uniform1i(l, k)
        this.u[name] = (t) => {
          gl.activeTexture(gl.TEXTURE0 + k)
          gl.bindTexture(t.target, t.t)
        }
      }
    }
  }
  use(o) {
    if (!this.u) this.link()
    this.gl.at = this.name // (who is drawing now)
    this.gl.useProgram(this.p)
    if (o) this.set(o)
    return this
  }
  set(o) {
    for (const k in o) {
      const f = this.u[k]
      if (f) f(o[k])
    }
    return this
  }
}

/**
 * Does the card still draw? Safari does not say when it has stopped the graphics; from then on everything just stays dark. So now and then a single dot is drawn, another brightness each time, and looked at as soon as it is there.
 */
export class Pulse {
  constructor(gl) {
    const dot = gl.createRenderbuffer()
    Object.assign(this, { gl, eye: gl.createFramebuffer(), b: gl.createBuffer(), px: new Uint8Array(4), n: 0, due: 0, missed: 0, next: 0, sync: null })
    gl.bindRenderbuffer(gl.RENDERBUFFER, dot)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, 1, 1)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.eye)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, dot)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.b)
    gl.bufferData(gl.PIXEL_PACK_BUFFER, 4, gl.STREAM_READ)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
  }
  /** Draws the dot, and says how bright it is. */
  _dot() {
    const { gl } = this, much = 40 + ((this.n++ * 37) % 200)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.eye)
    gl.clearColor(much / 255, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    return much
  }
  /** Right now, whatever it takes: for the start, when nobody waits for a picture yet. */
  get alive() {
    const { gl, px } = this, much = this._dot()
    px.fill(0)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return Math.abs(px[0] - much) < 2
  }
  /** Once in every picture; nothing ever waits for it. now: in milliseconds. Says no after two dots in a row that never came. */
  beats(now) {
    const { gl, px } = this
    if (this.sync) {
      const s = gl.clientWaitSync(this.sync, 0, 0)
      if (s === gl.TIMEOUT_EXPIRED && now < this.next) return true
      gl.deleteSync(this.sync)
      this.sync = null
      px.fill(0)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.b)
      if (s !== gl.TIMEOUT_EXPIRED) gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
      this.missed = Math.abs(px[0] - this.due) < 2 ? 0 : this.missed + 1
      if (this.missed) this.next = now + 400
      return this.missed < 2
    }
    if (now < this.next) return true
    this.next = now + 2500
    this.due = this._dot()
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.b)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return true
  }
}

/**
 * Carefully: nothing new begins before the last thing the card was asked for is really done, and after each one it is asked whether the card is still there. tell: gets what it was, how long it took in milliseconds, and whether the card is still there.
 * look: gives a way to ask at any other moment; the middle of the picture, as it is drawn, comes with it. every: once it has gone well for a while, only every so many drawings are waited for.
 */
export function carefully(gl, pulse, tell) {
  const raw = {}, own = ['bindFramebuffer', 'enable', 'disable', 'drawArrays', 'clear', 'texImage2D', 'texSubImage2D', 'generateMipmap', 'readPixels']
  for (const k of own) raw[k] = gl[k]
  let into = null, cut = false, every = 1, n = 0, asks = false
  const look = (name, t = performance.now()) => {
    if (asks) return
    asks = true
    const was = into
    if (cut) raw.disable.call(gl, gl.SCISSOR_TEST)
    const ok = pulse.alive
    raw.bindFramebuffer.call(gl, gl.FRAMEBUFFER, (into = was))
    if (cut) raw.enable.call(gl, gl.SCISSOR_TEST)
    asks = false
    tell(name, performance.now() - t, ok)
  }
  gl.bindFramebuffer = (t, f) => { into = f; raw.bindFramebuffer.call(gl, t, f) }
  gl.enable = (c) => { if (c === gl.SCISSOR_TEST) cut = true; raw.enable.call(gl, c) }
  gl.disable = (c) => { if (c === gl.SCISSOR_TEST) cut = false; raw.disable.call(gl, c) }
  for (const [k, name] of [['drawArrays'], ['clear', 'clear'], ['texImage2D', 'upload'], ['texSubImage2D', 'upload'], ['generateMipmap', 'mips'], ['readPixels', 'read']]) gl[k] = (...a) => {
    const t = performance.now(), r = raw[k].apply(gl, a)
    if (k === 'readPixels' && !ArrayBuffer.isView(a[6])) return r // (into a buffer that is still bound: nobody can look at anything now)
    if (!asks && ++n % every === 0) look(name || gl.at, t)
    return r
  }
  return {
    look,
    relax: (k) => (every = k),
    /** The color in the middle of what is on the canvas right now. */
    middle() { const px = new Uint8Array(4), was = into; raw.bindFramebuffer.call(gl, gl.FRAMEBUFFER, null); raw.readPixels.call(gl, gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); raw.bindFramebuffer.call(gl, gl.FRAMEBUFFER, was); return [px[0], px[1], px[2]] }
  }
}

/** Waits until the browser has compiled them all, and leaves the page alone meanwhile. Whatever asks the card a question before that has to wait for every one of them. */
export async function compiled(programs, most = 15000) {
  const t = performance.now()
  while (performance.now() - t < most && programs.some((p) => !p.ready())) await new Promise((r) => setTimeout(r, 12))
}

const FORMATS = {
  r8: ['R8', 'RED', 'UNSIGNED_BYTE'],
  rg8: ['RG8', 'RG', 'UNSIGNED_BYTE'],
  rgba8: ['RGBA8', 'RGBA', 'UNSIGNED_BYTE'],
  srgba8: ['SRGB8_ALPHA8', 'RGBA', 'UNSIGNED_BYTE'],
  r16f: ['R16F', 'RED', 'HALF_FLOAT'],
  rg16f: ['RG16F', 'RG', 'HALF_FLOAT'],
  rgba16f: ['RGBA16F', 'RGBA', 'HALF_FLOAT'],
  r11f: ['R11F_G11F_B10F', 'RGB', 'HALF_FLOAT'],
  r32f: ['R32F', 'RED', 'FLOAT'],
  rg32f: ['RG32F', 'RG', 'FLOAT'],
  rgba32f: ['RGBA32F', 'RGBA', 'FLOAT']
}

const BYTES = { r8: 1, rg8: 2, rgba8: 4, srgba8: 4, r16f: 2, rg16f: 4, rgba16f: 8, r11f: 4, r32f: 4, rg32f: 8, rgba32f: 16 }
/** opts: linear, repeat, mips, data, d (depth: a 3D texture) */
export function texture(gl, w, h, format, opts = {}) {
  const [i, f, t] = FORMATS[format].map((n) => gl[n]),
    target = opts.d ? gl.TEXTURE_3D : gl.TEXTURE_2D,
    tex = { t: gl.createTexture(), target, w, h, d: opts.d || 0, format }
  gl.bindTexture(target, tex.t)
  const levels = opts.mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1
  gl.held = (gl.held || 0) + w * h * (opts.d || 1) * (opts.mips ? 1.33 : 1) * BYTES[format] // (how much it holds, in bytes)
  if (opts.d) gl.texStorage3D(target, levels, i, w, h, opts.d)
  else gl.texStorage2D(target, levels, i, w, h)
  if (opts.data) gl.texSubImage2D(target, 0, 0, 0, w, h, f, t, opts.data)
  const min = opts.linear ? (opts.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR) : gl.NEAREST,
    wrap = opts.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min)
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, opts.linear ? gl.LINEAR : gl.NEAREST)
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap)
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap)
  if (opts.d) gl.texParameteri(target, gl.TEXTURE_WRAP_R, wrap)
  if (opts.data && opts.mips) gl.generateMipmap(target)
  return tex
}

/** Fills a texture anew from an array. */
export function upload(gl, tex, data) {
  const [, f, t] = FORMATS[tex.format].map((n) => gl[n])
  gl.bindTexture(tex.target, tex.t)
  gl.texSubImage2D(tex.target, 0, 0, 0, tex.w, tex.h, f, data instanceof Float32Array ? gl.FLOAT : t, data) // (a half float picture takes whole ones too)
}

/** A framebuffer over textures (or [texture, layer] pairs of 3D ones), with an optional depth buffer. */
export function target(gl, colours, depth = null) {
  const f = gl.createFramebuffer(),
    list = [].concat(colours[0] && colours[0].t ? colours : colours)
  gl.bindFramebuffer(gl.FRAMEBUFFER, f)
  list.forEach((c, i) => {
    if (Array.isArray(c)) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, c[0].t, 0, c[1])
    else if (c.rb) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.RENDERBUFFER, c.rb)
    else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, c.t, 0)
  })
  if (depth) {
    if (depth.rb) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth.rb)
    else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth.t, 0)
  }
  gl.drawBuffers(list.map((_, i) => gl.COLOR_ATTACHMENT0 + i))
  const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
  if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer incomplete: 0x' + s.toString(16))
  const a = Array.isArray(list[0]) ? list[0][0] : list[0]
  return { f, w: a.w, h: a.h }
}

export function bind(gl, t, w, h) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null)
  gl.viewport(0, 0, w ?? t.w, h ?? t.h)
}

export const QUAD = `out vec2 vUv;void main(){vUv=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(vUv*2.-1.,0.,1.);}`

/** Reads a small float texture back without stalling: the numbers arrive a frame or two later. */
export class Readback {
  constructor(gl, w, h) {
    Object.assign(this, { gl, w, h, n: w * h * 4, ring: [], free: [] })
  }
  request(fbo, tag) {
    const { gl } = this
    if (this.ring.length > 3) return
    const b = this.free.pop() || gl.createBuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.f)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b)
    gl.bufferData(gl.PIXEL_PACK_BUFFER, this.n * 4, gl.STREAM_READ)
    gl.readPixels(0, 0, this.w, this.h, gl.RGBA, gl.FLOAT, 0)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    this.ring.push({ b, tag, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) })
    gl.flush()
  }
  /** Calls back for everything that has arrived, oldest first. */
  poll(fn) {
    const { gl } = this
    while (this.ring.length) {
      const r = this.ring[0]
      if (gl.getSyncParameter(r.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return
      gl.deleteSync(r.sync)
      const out = new Float32Array(this.n)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, r.b)
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, out)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
      this.free.push(r.b)
      this.ring.shift()
      fn(out, r.tag)
    }
  }
}
