// The dabs of paint on the sound panel: squeezed out of the game's own tubes, one after the other, and taken off the glass with their transparency. node tools/dabs/make.mjs (with tools/serve.mjs running on 5341); writes public/dabs.webp
import { browser, quiet, watchdog } from '../browser.mjs'
import { writeFileSync } from 'node:fs'
import { DABS } from '../../src/game/mixer.js'
const dog = watchdog(290), b = await browser('chromium'), c = await b.newContext({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 1 }), p = await c.newPage(); quiet(p); await p.goto('http://127.0.0.1:5341/'); await p.waitForFunction('window.app && app.t > .3'); await p.waitForTimeout(1500)
const url = await p.evaluate(async (DABS) => {
  const S = await import('/src/render/shaders.js'), { Program, texture, target } = await import('/src/gl/gl.js'), { gl, table, glass } = app, step = app.frame.bind(app); app.frame = () => {}; window.requestAnimationFrame = () => 0; const go = async (n) => { for (let i = 0; i < n; i++) { step(1 / 60); if (i % 6 === 5) await new Promise((r) => setTimeout(r, 0)) } }
  // the same program that draws the paint in the game, only that it hands over the paint by itself: its color, and how much it covers
  const end = S.TABLE_F.lastIndexOf('o=vec4(screen('), only = new Program(gl, S.FULL, S.TABLE_F.slice(0, end) + 'float A=much*smoothstep(.0,.022,texture(uHigh,g/uSize+.5).x);o=vec4(screen(bare*lit)*A,A);}', 'dab'), was = table.p.table
  const N = 208, cols = 8, rows = Math.ceil(DABS.length / cols), sheet = Object.assign(document.createElement('canvas'), { width: N * cols, height: N * rows }), k = sheet.getContext('2d'), W = gl.canvas.width, H = gl.canvas.height, F = target(gl, [texture(gl, W, H, 'rgba8')]); let seed = 7; const dice = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (let i = 0; i < DABS.length; i++) {
    const parts = Object.entries(DABS[i][1]); app.demo = 0; app.knife.up(); app.lay(parts.map(([key]) => key), false); glass.clear(); app.go('mix'); app.flip = 0; app.last = null; app.lean = [0.05, 0.02]; const most = Math.max(...parts.map(([, v]) => v))
    // every tube gives its share at the same time and in the same place, so that a ready mixed color comes out
    const a0 = dice() * 6.28; parts.forEach(([, v], q) => { const t = app.tubes[q]; t.rate = (1.25 * v) / parts.reduce((s, [, u]) => s + u, 0); t.a = a0; t.hold([0, 0]); t.squeeze() }); await go(92 + Math.round(dice() * 16)); app.lay_(); await go(70); glass.fresh = null
    table.p.table = only; table.view = [0, 0, 4.2, 4.2]; table.lean = table.light.uTo.map((v, i) => (v / 0.55) * (i ? 0.86 : 0.8)); const bind = gl.bindFramebuffer; gl.bindFramebuffer = (t, f) => bind.call(gl, t, f || F.f); table.draw(glass, 0); const px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer = bind; gl.bindFramebuffer(gl.FRAMEBUFFER, null); table.p.table = was
    // where it lies, and how large it is: every one of them fills its square
    let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (px[(y * W + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(x1 - x0, y1 - y0) / 2 + 8
    const im = new ImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4, a = px[s + 3]; if (a) { im.data[d] = Math.min(255, (px[s] * 255) / a); im.data[d + 1] = Math.min(255, (px[s + 1] * 255) / a); im.data[d + 2] = Math.min(255, (px[s + 2] * 255) / a) } im.data[d + 3] = a }
    const one = Object.assign(document.createElement('canvas'), { width: W, height: H }); one.getContext('2d').putImageData(im, 0, 0); k.imageSmoothingQuality = 'high'; k.drawImage(one, cx - r, H - 1 - cy - r, 2 * r, 2 * r, (i % cols) * N, Math.floor(i / cols) * N, N, N)
  }
  return sheet.toDataURL('image/webp', 0.86) + '|' + gl.getError()
}, DABS)
const [data, err] = url.split('|'); writeFileSync('public/dabs.webp', Buffer.from(data.split(',')[1], 'base64')); console.log(DABS.length, 'dabs', Math.round(Buffer.from(data.split(',')[1], 'base64').length / 1024), 'KB, gl', err); await b.close(); clearTimeout(dog)
