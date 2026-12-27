// Light in twelve bands, from violet to red: what a paint gives back of each, and what an eye makes of it.
export const BANDS = Array.from({ length: 12 }, (_, i) => 412.5 + 25 * i) // nanometres, the middle of each band
const { exp, sqrt, max, min, abs, cos, sin, atan2, hypot, PI, pow } = Math

// Daylight (D65) every ten nanometres from 400 on, and the eye of the standard observer of 1931 in the short form of Wyman, Sloan and Shirley (2013).
const D65 = [82.75, 91.49, 93.43, 86.68, 104.86, 117.01, 117.81, 114.86, 115.92, 108.81, 109.35, 107.8, 104.79, 107.69, 104.41, 104.05, 100, 96.33, 95.79, 88.69, 90.01, 89.6, 87.7, 83.29, 83.7, 80.03, 80.21, 82.28, 78.28, 69.72, 71.61]
const lobe = (l, m, a, b) => exp(-0.5 * ((l - m) / (l < m ? a : b)) ** 2)
const eye = (l) => [1.056 * lobe(l, 599.8, 37.9, 31) + 0.362 * lobe(l, 442, 16, 26.7) - 0.065 * lobe(l, 501.1, 20.4, 26.2), 0.821 * lobe(l, 568.8, 46.9, 40.5) + 0.286 * lobe(l, 530.9, 16.3, 31.1), 1.217 * lobe(l, 437, 11.8, 36) + 0.681 * lobe(l, 459, 26, 13.8)]
export const WHITE = [0.95047, 1, 1.08883]
/** How much each band adds to X, Y and Z; a paint that gives back everything is exactly white. */
export const XYZ = (() => {
  const w = BANDS.map(() => [0, 0, 0]), sum = [0, 0, 0]
  for (let l = 400; l < 700; l++) { const k = (l - 400) / 10, i = Math.floor(k), d = D65[i] + (D65[i + 1] - D65[i]) * (k - i), e = eye(l + 0.5), b = Math.floor((l - 400) / 25); for (let c = 0; c < 3; c++) (w[b][c] += d * e[c]), (sum[c] += d * e[c]) }
  return w.map((v) => v.map((x, c) => (x / sum[c]) * WHITE[c]))
})()
const M = [[3.2404542, -1.5371385, -0.4985314], [-0.969266, 1.8760108, 0.041556], [0.0556434, -0.2040259, 1.0572252]]
/** The same for the red, green and blue of a screen (linear). This is what the shader works with. */
export const RGB = XYZ.map((v) => M.map((m) => m[0] * v[0] + m[1] * v[1] + m[2] * v[2]))

const sum = (R, W) => R.reduce((a, r, b) => (W[b].forEach((w, c) => (a[c] += w * r)), a), [0, 0, 0])
export const toXYZ = (R) => sum(R, XYZ)
export const toRGB = (R) => sum(R, RGB)
const gamma = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * pow(x, 1 / 2.4) - 0.055), linear = (x) => (x <= 0.04045 ? x / 12.92 : pow((x + 0.055) / 1.055, 2.4))
export const hex = (rgb) => '#' + rgb.map((x) => Math.round(255 * gamma(max(0, min(1, x)))).toString(16).padStart(2, '0')).join('')
export const unhex = (h) => [1, 3, 5].map((i) => linear(parseInt(h.slice(i, i + 2), 16) / 255))
/** Can a screen show it at all? */
export const shown = (rgb, slack = 0.004) => rgb.every((x) => x > -slack && x < 1 + slack)

const f = (t) => (t > 0.008856451679 ? Math.cbrt(t) : t * 7.787037037 + 4 / 29)
/** Lightness, and how far towards red or green, yellow or blue. */
export const toLab = (R) => { const [x, y, z] = toXYZ(R).map((v, i) => f(v / WHITE[i])); return [116 * y - 16, 500 * (x - y), 200 * (y - z)] }
export const rgbLab = (rgb) => { const X = [[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.072175], [0.0193339, 0.119192, 0.9503041]].map((m) => m[0] * rgb[0] + m[1] * rgb[1] + m[2] * rgb[2]), [x, y, z] = X.map((v, i) => f(v / WHITE[i])); return [116 * y - 16, 500 * (x - y), 200 * (y - z)] }

const rad = PI / 180, deg = 180 / PI
/** How far apart two colours are for an eye (CIEDE2000): one is about the smallest step that can be seen side by side. Of which: lighter, more vivid, and turned (in steps, with their sign; seen from the first). */
export function steps([L1, a1, b1], [L2, a2, b2]) {
  const C = (hypot(a1, b1) + hypot(a2, b2)) / 2, G = 0.5 * (1 - sqrt(C ** 7 / (C ** 7 + 25 ** 7))), p1 = a1 * (1 + G), p2 = a2 * (1 + G), C1 = hypot(p1, b1), C2 = hypot(p2, b2)
  const h1 = C1 ? (atan2(b1, p1) * deg + 360) % 360 : 0, h2 = C2 ? (atan2(b2, p2) * deg + 360) % 360 : 0, dL = L2 - L1, dC = C2 - C1
  let dh = C1 * C2 ? h2 - h1 : 0; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360
  const dH = 2 * sqrt(C1 * C2) * sin((dh / 2) * rad), L = (L1 + L2) / 2, Cm = (C1 + C2) / 2
  let h = h1 + h2; if (C1 * C2) h = abs(h1 - h2) <= 180 ? h / 2 : h < 360 ? (h + 360) / 2 : (h - 360) / 2
  const T = 1 - 0.17 * cos((h - 30) * rad) + 0.24 * cos(2 * h * rad) + 0.32 * cos((3 * h + 6) * rad) - 0.2 * cos((4 * h - 63) * rad)
  const sL = 1 + (0.015 * (L - 50) ** 2) / sqrt(20 + (L - 50) ** 2), sC = 1 + 0.045 * Cm, sH = 1 + 0.015 * Cm * T, turn = -2 * sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)) * sin(60 * exp(-(((h - 275) / 25) ** 2)) * rad)
  const l = dL / sL, c = dC / sC, t = dH / sH
  return { all: sqrt(max(0, l * l + c * c + t * t + turn * c * t)), light: l, vivid: c, hue: t, h1, h2, C1, C2 }
}

// ---------------------------------------------------------------- other lights
// Two mixtures can look the same in one light and different in another: the eye only ever adds everything up. So a finished board can be looked at in four of them.
const planck = (t) => (l) => 1 / (l ** 5 * (exp(1.4388e7 / (l * t)) - 1)) // what a glowing body of that heat (in kelvin) sends out
// A cool white fluorescent tube, CIE F2, every five nanometres from 380 on: little in between, and the lines of mercury standing out of it.
const F2 = [1.18, 1.48, 1.84, 2.15, 3.44, 15.69, 3.85, 3.74, 4.19, 4.62, 5.06, 34.98, 11.81, 6.27, 6.63, 6.93, 7.19, 7.4, 7.54, 7.62, 7.65, 7.62, 7.62, 7.45, 7.28, 7.15, 7.05, 7.04, 7.16, 7.47, 8.04, 8.88, 10.01, 24.88, 16.64, 14.59, 16.16, 17.56, 18.62, 21.47, 22.79, 19.29, 18.66, 17.73, 16.54, 15.21, 13.8, 12.36, 10.95, 9.65, 8.4, 7.32, 6.31, 5.43, 4.68, 4.02, 3.45, 2.96, 2.55, 2.19, 1.89, 1.64, 1.53, 1.27, 1.1, 0.99, 0.88, 0.76, 0.68, 0.61, 0.56, 0.54, 0.51, 0.47, 0.47, 0.43, 0.46, 0.47, 0.4, 0.33, 0.27]
const table = (T, from, by) => (l) => { const k = max(0, min(T.length - 1.001, (l - from) / by)), i = Math.floor(k); return T[i] + (T[i + 1] - T[i]) * (k - i) }
const CAT = [[0.7328, 0.4296, -0.1624], [-0.7036, 1.6975, 0.0061], [0.003, 0.0136, 0.9834]], BACK = [[1.096124, -0.278869, 0.182745], [0.454369, 0.473533, 0.072098], [-0.009628, -0.005698, 1.015326]], by = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2])
/** A light: glow, what it sends out; used: how far the eye gets used to it (all the way, and white would look white); bright: how bright the room is. */
function light(name, said, glow, used, bright, dim = 0) {
  const w = BANDS.map(() => [0, 0, 0]); let all = 0; for (let l = 400; l < 700; l++) { const d = glow(l + 0.5), e = eye(l + 0.5), b = Math.floor((l - 400) / 25); for (let c = 0; c < 3; c++) w[b][c] += d * e[c]; all += d * e[1] }
  const xyz = w.map((v) => v.map((x) => x / all)), white = xyz.reduce((a, v) => a.map((x, c) => x + v[c]), [0, 0, 0]), from = by(CAT, white), to = by(CAT, WHITE), k = from.map((x, c) => used * (to[c] / x) + 1 - used)
  let rgb = xyz.map((v) => by(M, by(BACK, by(CAT, v).map((x, c) => x * k[c])))); const top = max(...rgb.reduce((a, v) => a.map((x, c) => x + v[c]), [0, 0, 0])); rgb = rgb.map((v) => v.map((x) => (x * bright) / top))
  return { name, said, xyz, white, rgb, dim }
}
export const LIGHTS = {
  day: { name: 'Daylight', said: 'in daylight', xyz: XYZ, white: WHITE, rgb: RGB, dim: 0 },
  lamp: light('Lamp', 'by lamplight', planck(2856), 0.62, 0.94, 0.25),
  tube: light('Office tube', 'under an office tube', table(F2, 380, 5), 0.72, 0.97),
  candle: light('Candle', 'by candlelight', planck(1900), 0.5, 0.8, 0.8)
}
/** Lightness, redness and yellowness in that light, for an eye that is used to it. */
export const labIn = (R, { xyz, white }) => { const v = sum(R, xyz).map((x, i) => f(x / white[i])); return [116 * v[1] - 16, 500 * (v[0] - v[1]), 200 * (v[1] - v[2])] }
/** Something between two lights, while one is switched to the other. */
export const between = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : { rgb: a.rgb.map((v, i) => v.map((x, c) => x + (b.rgb[i][c] - x) * t)), dim: a.dim + (b.dim - a.dim) * t })
/** How a white sheet looks in it, as a screen shows it; and what a mixture looks like next to that sheet. */
export const sheet = ({ rgb }) => rgb.reduce((a, v) => a.map((x, c) => x + v[c]), [0, 0, 0])
export const nextTo = (l) => { const w = sheet(l); return (R) => sum(R, l.rgb).map((x, c) => x / max(w[c], 1e-3)) }
