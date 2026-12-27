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
