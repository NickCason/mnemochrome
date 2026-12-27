// The printed part of the tubes: name and number, set once for all tubes on the table. White is where ink goes.
import { PIGMENTS } from '../paint/pigments.js'
export const FACE = 'Archivo'
export function labels(gl, keys, old = null) {
  const W = 768, H = 418, c = document.createElement('canvas'), k = c.getContext('2d'); c.width = W; c.height = H * 7
  k.fillStyle = '#000'; k.fillRect(0, 0, W, H * 7); k.fillStyle = '#fff'; k.textBaseline = 'alphabetic'
  keys.forEach((key, i) => {
    const p = PIGMENTS[key], y = i * H, [first, ...rest] = p.name.split(' ')
    const lines = p.name.length > 14 ? [first, rest.join(' ')] : [p.name], font = (w, s) => { k.font = `${w} ${s}px ${FACE}`; k.fontStretch = 'condensed'; return k }
    let s = lines.length > 1 ? 74 : 92; while (Math.max(...lines.map((l) => font(620, s).measureText(l).width)) > 520) s--
    const top = y + H / 2 - (lines.length * s * 0.98 + 40) / 2 + s * 0.80
    lines.forEach((l, n) => font(620, s).fillText(l, 182, top + n * s * 0.98)); font(400, 34).fillText('Acrylic  ' + p.index, 183, top + (lines.length - 1) * s * 0.98 + 46)
  })
  if (old) gl.deleteTexture(old.t)
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE)
  return { t, target: gl.TEXTURE_2D, w: W, h: H * 7 }
}
