// The printed part of the tubes: name and number, set once for all tubes on the table. White is where ink goes.
import { PIGMENTS } from '../paint/pigments.js'
export const FACE = 'Archivo'
export function labels(gl, keys, old = null) {
  const many = keys.length > 7, z = many ? 0.6 : 1, W = 768, H = 418, cols = many ? 4 : 1, rows = Math.max(1, Math.ceil(keys.length / cols)), c = document.createElement('canvas'), k = c.getContext('2d', { willReadFrequently: true }); c.width = Math.round(W * z) * cols; c.height = Math.round(H * z) * rows
  k.fillStyle = '#000'; k.fillRect(0, 0, c.width, c.height); k.fillStyle = '#fff'; k.textBaseline = 'alphabetic'
  keys.forEach((key, i) => {
    k.setTransform(c.width / cols / W, 0, 0, c.height / rows / H, ((i % cols) * c.width) / cols, (Math.floor(i / cols) * c.height) / rows)
    const p = PIGMENTS[key], [first, ...rest] = p.name.split(' '), long = p.name.length > (many ? 11 : 14), lines = long ? [first, rest.join(' ')] : [p.name], font = (w, s) => { k.font = `${w} ${s}px ${FACE}`; k.fontStretch = 'condensed'; return k }
    let s = (lines.length > 1 ? 74 : 92) * (many ? 1.42 : 1); while (Math.max(...lines.map((l) => font(620, s).measureText(l).width)) > (many ? 545 : 520)) s--
    const small = many ? 0 : 40, top = H / 2 - (lines.length * s * 0.98 + small) / 2 + s * 0.8
    lines.forEach((l, n) => font(620, s).fillText(l, many ? 172 : 182, top + n * s * 0.98)); if (!many) font(400, 34).fillText('Acrylic  ' + p.index, 183, top + (lines.length - 1) * s * 0.98 + 46)
  })
  if (old) gl.deleteTexture(old.t)
  // as plain numbers: Safari does not always hand a canvas over to the card, and then the tubes have no names
  const q = k.getImageData(0, 0, c.width, c.height).data, ink = new Uint8Array(c.width * c.height); for (let i = 0; i < ink.length; i++) ink[i] = q[i * 4]
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, c.width, c.height, 0, gl.RED, gl.UNSIGNED_BYTE, ink); gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE)
  return { t, target: gl.TEXTURE_2D, w: c.width, h: c.height, cell: (i) => [(i % cols) / cols, Math.floor(i / cols) / rows, 1 / cols, 1 / rows] }
}
