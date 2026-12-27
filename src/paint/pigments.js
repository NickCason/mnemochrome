import { toRGB } from './light.js'

// The paints. gives: how much of each band of light a thick coat gives back; cover: how strongly it scatters. A paint that covers well holds its own in a mixture; one that does not, but swallows a lot, goes a long way.
// The curves follow the real pigments in their character; they are simplified and not measured from any particular tube.
export const PIGMENTS = {
  white: { name: 'Titanium White', index: 'PW 6', cover: 1, gives: [0.62, 0.9, 0.93, 0.94, 0.95, 0.95, 0.95, 0.95, 0.95, 0.95, 0.95, 0.95] },
  black: { name: 'Ivory Black', index: 'PBk 9', cover: 0.3, gives: [0.034, 0.034, 0.034, 0.034, 0.034, 0.034, 0.034, 0.034, 0.035, 0.035, 0.036, 0.037] },
  yellow: { name: 'Cadmium Yellow', index: 'PY 35', cover: 0.75, gives: [0.045, 0.045, 0.05, 0.09, 0.52, 0.8, 0.86, 0.88, 0.89, 0.9, 0.9, 0.9] },
  lemon: { name: 'Lemon Yellow', index: 'PY 3', cover: 0.35, gives: [0.05, 0.045, 0.07, 0.36, 0.76, 0.86, 0.88, 0.89, 0.89, 0.9, 0.9, 0.9] },
  ochre: { name: 'Yellow Ochre', index: 'PY 43', cover: 0.5, gives: [0.07, 0.08, 0.1, 0.13, 0.19, 0.29, 0.4, 0.46, 0.47, 0.47, 0.49, 0.52] },
  orange: { name: 'Cadmium Orange', index: 'PO 20', cover: 0.7, gives: [0.045, 0.045, 0.045, 0.05, 0.07, 0.2, 0.58, 0.8, 0.85, 0.87, 0.87, 0.87] },
  red: { name: 'Cadmium Red', index: 'PR 108', cover: 0.7, gives: [0.045, 0.04, 0.04, 0.04, 0.04, 0.042, 0.06, 0.25, 0.62, 0.74, 0.77, 0.78] },
  magenta: { name: 'Quinacridone Magenta', index: 'PR 122', cover: 0.2, gives: [0.16, 0.22, 0.18, 0.08, 0.045, 0.035, 0.04, 0.1, 0.35, 0.6, 0.68, 0.72] },
  sienna: { name: 'Burnt Sienna', index: 'PBr 7', cover: 0.35, gives: [0.045, 0.05, 0.055, 0.06, 0.07, 0.09, 0.15, 0.22, 0.26, 0.28, 0.3, 0.32] },
  umber: { name: 'Raw Umber', index: 'PBr 7', cover: 0.4, gives: [0.05, 0.055, 0.065, 0.075, 0.09, 0.11, 0.135, 0.15, 0.16, 0.165, 0.175, 0.19] },
  ultramarine: { name: 'Ultramarine', index: 'PB 29', cover: 0.2, gives: [0.3, 0.42, 0.4, 0.2, 0.07, 0.035, 0.028, 0.028, 0.03, 0.04, 0.07, 0.16] },
  cerulean: { name: 'Cerulean Blue', index: 'PB 35', cover: 0.6, gives: [0.22, 0.3, 0.38, 0.42, 0.34, 0.2, 0.1, 0.07, 0.07, 0.07, 0.1, 0.2] },
  phthalo: { name: 'Phthalo Blue', index: 'PB 15', cover: 0.15, gives: [0.05, 0.1, 0.17, 0.17, 0.09, 0.03, 0.012, 0.01, 0.01, 0.01, 0.011, 0.016] },
  viridian: { name: 'Viridian', index: 'PG 18', cover: 0.3, gives: [0.06, 0.09, 0.14, 0.25, 0.28, 0.17, 0.07, 0.04, 0.035, 0.035, 0.05, 0.08] },
  violet: { name: 'Dioxazine Violet', index: 'PV 23', cover: 0.13, gives: [0.13, 0.17, 0.13, 0.055, 0.022, 0.015, 0.014, 0.017, 0.036, 0.075, 0.12, 0.18] },
  teal: { name: 'Cobalt Teal', index: 'PG 50', cover: 0.55, gives: [0.24, 0.36, 0.5, 0.6, 0.57, 0.42, 0.22, 0.1, 0.07, 0.075, 0.13, 0.27] },
  rose: { name: 'Quinacridone Rose', index: 'PV 19', cover: 0.22, gives: [0.13, 0.16, 0.11, 0.055, 0.04, 0.036, 0.05, 0.2, 0.58, 0.72, 0.76, 0.78] },
  // These hold flakes that lie flat in the coat like tiny mirrors. flake: how many; face and flop: what they mirror towards the light, and away from it.
  silver: { name: 'Silver', index: 'PM 1', cover: 0.45, gives: [0.3, 0.31, 0.32, 0.32, 0.32, 0.32, 0.32, 0.32, 0.32, 0.31, 0.31, 0.31], flake: 1, face: [0.86, 0.87, 0.88], flop: [0.60, 0.61, 0.63], spark: 1 },
  gold: { name: 'Pale Gold', index: 'PM 2', cover: 0.45, gives: [0.07, 0.08, 0.09, 0.12, 0.18, 0.25, 0.31, 0.35, 0.37, 0.38, 0.38, 0.38], flake: 1, face: [0.95, 0.66, 0.26], flop: [0.62, 0.37, 0.12], spark: 0.9 },
  pearl: { name: 'Pearl', index: 'PW 20', cover: 0.12, gives: [0.7, 0.76, 0.79, 0.8, 0.81, 0.81, 0.81, 0.81, 0.81, 0.81, 0.81, 0.81], flake: 0.8, face: [0.93, 0.90, 0.86], flop: [0.55, 0.62, 0.72], spark: 0.45 },
  shift: { name: 'Violet to Green', index: 'Color shift', cover: 0.1, gives: [0.34, 0.36, 0.34, 0.31, 0.29, 0.28, 0.28, 0.29, 0.31, 0.33, 0.34, 0.34], flake: 0.95, face: [0.62, 0.16, 0.86], flop: [0.06, 0.56, 0.24], spark: 0.6 }
}
for (const [key, p] of Object.entries(PIGMENTS)) { p.key = key; p.k = p.gives.map((r) => (p.cover * (1 - r) ** 2) / (2 * r)) } // what it swallows

/** What a thick coat of a mixture gives back (Kubelka and Munk, 1931). parts: { ultramarine: 2, white: 1, ... } by volume. */
export function mix(parts) {
  const K = Array(12).fill(0); let S = 0
  for (const key in parts) { const p = PIGMENTS[key], v = parts[key]; if (!(v > 0)) continue; S += v * p.cover; for (let b = 0; b < 12; b++) K[b] += v * p.k[b] }
  return S ? K.map((k) => { const a = k / S; return 1 + a - Math.sqrt(a * a + 2 * a) }) : null
}

/** How a coat of it looks: matt, what the mixture gives back whatever the light does (red, green, blue of a screen, linear); face and flop, what its flakes add towards the light and away from it; spark, how much it glitters. see: what an eye makes of the twelve bands, in daylight or in another light. */
export function look(parts, see = toRGB) {
  const R = mix(parts); if (!R) return null
  let v = 0, fl = 0, spark = 0; const face = [0, 0, 0], flop = [0, 0, 0], K = Array(12).fill(0)
  for (const key in parts) { const p = PIGMENTS[key], x = parts[key]; if (!(x > 0)) continue; v += x; for (let b = 0; b < 12; b++) K[b] += x * p.k[b]; if (p.flake) { const w = x * p.flake; fl += w; spark += w * p.spark; for (let c = 0; c < 3; c++) (face[c] += w * p.face[c]), (flop[c] += w * p.flop[c]) } }
  const some = 1 - Math.exp((-3.2 * fl) / v), through = fl ? see(K.map((k) => Math.exp((-2.6 * k) / v))).map((x) => Math.max(0, x)) : [0, 0, 0], of = (c) => c.map((x, i) => (fl ? (x / fl) * through[i] * some : 0))
  return { matt: see(R).map((x) => Math.max(0, x) * (1 - some * 0.72)), face: of(face), flop: of(flop), spark: fl ? (spark / fl) * some : 0, some }
}
/** Seen under three angles, as a car painter's instrument does it: towards the light, straight, away from it. How much of the window the flakes mirror there. */
export const ANGLES = [2.1, 0.75, 0.3]
export const seen = (l) => ANGLES.map((g, i) => l.matt.map((m, c) => m + g * (l.flop[c] + (l.face[c] - l.flop[c]) * [1, 0.45, 0][i])))
