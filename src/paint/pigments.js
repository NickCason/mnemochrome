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
  // These hold flakes that lie in the coat like tiny mirrors. flake: how many; face, mid, flop: what they mirror towards the light, beside it and away from it; fine, big: how much one sees them glitter, too small to be told apart or one by one; soft: how gently the light spreads over them (metal 0, silk 1); foil: how much of the rainbow they split it into; veil: how much they hide of the coat they lie in.
  silver: { name: 'Silver', index: 'PM 1', cover: 0.45, gives: [0.3, 0.31, 0.32, 0.32, 0.32, 0.32, 0.32, 0.32, 0.32, 0.31, 0.31, 0.31], flake: 1, face: [0.97, 0.98, 1], mid: [0.86, 0.875, 0.9], flop: [0.62, 0.64, 0.68], fine: 0.26, big: 0, soft: 0, veil: 0.86 },
  gold: { name: 'Pale Gold', index: 'PM 2', cover: 0.45, gives: [0.07, 0.08, 0.09, 0.12, 0.18, 0.25, 0.31, 0.35, 0.37, 0.38, 0.38, 0.38], flake: 1, face: [1, 0.84, 0.5], mid: [1, 0.66, 0.24], flop: [0.74, 0.42, 0.11], fine: 0.26, big: 0, soft: 0, veil: 0.84 },
  copper: { name: 'Copper', index: 'PM 2', cover: 0.45, gives: [0.05, 0.05, 0.055, 0.06, 0.07, 0.09, 0.15, 0.24, 0.3, 0.33, 0.34, 0.35], flake: 1, face: [1, 0.72, 0.56], mid: [1, 0.45, 0.27], flop: [0.7, 0.24, 0.12], fine: 0.26, big: 0, soft: 0, veil: 0.84 },
  pearl: { name: 'Pearl', index: 'PW 20', cover: 0.12, gives: [0.7, 0.76, 0.79, 0.8, 0.81, 0.81, 0.81, 0.81, 0.81, 0.81, 0.81, 0.81], flake: 0.8, face: [1.13, 0.88, 0.77], mid: [0.9, 1.03, 0.9], flop: [0.89, 0.86, 1.01], fine: 0.06, big: 0, soft: 1, veil: 0.8 },
  holo: { name: 'Holographic', index: 'Rainbow', cover: 0.12, gives: [0.7, 0.76, 0.79, 0.8, 0.81, 0.81, 0.81, 0.81, 0.81, 0.81, 0.81, 0.81], flake: 0.8, face: [0.8, 0.46, 0.56], mid: [0.42, 0.8, 0.62], flop: [0.44, 0.46, 1.05], fine: 0.06, big: 0, soft: 1, foil: 1, veil: 0.7 },
  shift: { name: 'Violet to Green', index: 'Color shift', cover: 0.1, gives: [0.34, 0.36, 0.34, 0.31, 0.29, 0.28, 0.28, 0.29, 0.31, 0.33, 0.34, 0.34], flake: 0.95, face: [0.62, 0.09, 0.95], mid: [0.03, 0.34, 1], flop: [0.03, 0.86, 0.3], fine: 0.32, big: 0, soft: 0.45, veil: 0.9 },
  ember: { name: 'Gold to Magenta', index: 'Color shift', cover: 0.1, gives: [0.3, 0.3, 0.29, 0.28, 0.28, 0.29, 0.32, 0.35, 0.36, 0.36, 0.36, 0.36], flake: 0.95, face: [1, 0.66, 0.12], mid: [1, 0.13, 0.16], flop: [0.86, 0.03, 0.62], fine: 0.32, big: 0, soft: 0.45, veil: 0.9 },
  glitter: { name: 'Glitter', index: 'Flakes', cover: 0.06, gives: [0.42, 0.44, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45], flake: 0.6, face: [0.42, 0.43, 0.45], mid: [0.34, 0.35, 0.37], flop: [0.26, 0.27, 0.3], fine: 0.3, big: 1, soft: 0.7, veil: 0.4 }
}
for (const [key, p] of Object.entries(PIGMENTS)) { p.key = key; p.k = p.gives.map((r) => (p.cover * (1 - r) ** 2) / (2 * r)) } // what it swallows

/** What a thick coat of a mixture gives back (Kubelka and Munk, 1931). parts: { ultramarine: 2, white: 1, ... } by volume. */
export function mix(parts) {
  const K = Array(12).fill(0); let S = 0
  for (const key in parts) { const p = PIGMENTS[key], v = parts[key]; if (!(v > 0)) continue; S += v * p.cover; for (let b = 0; b < 12; b++) K[b] += v * p.k[b] }
  return S ? K.map((k) => { const a = k / S; return 1 + a - Math.sqrt(a * a + 2 * a) }) : null
}

/** How a coat of it looks: matt, what the mixture gives back whatever the light does (red, green, blue of a screen, linear); face, mid and flop, what its flakes add towards the light, beside it and away from it; spark: how finely and how coarsely they glitter, how gently the light spreads over them, and how much of the rainbow is in them. see: what an eye makes of the twelve bands, in daylight or in another light. */
export function look(parts, see = toRGB) {
  const R = mix(parts); if (!R) return null
  let v = 0, fl = 0, veil = 0; const face = [0, 0, 0], mid = [0, 0, 0], flop = [0, 0, 0], spark = [0, 0, 0, 0], K = Array(12).fill(0)
  for (const key in parts) { const p = PIGMENTS[key], x = parts[key]; if (!(x > 0)) continue; v += x; if (!p.flake) for (let b = 0; b < 12; b++) K[b] += x * p.k[b]; else { const w = x * p.flake; fl += w; veil += w * p.veil; spark[0] += w * p.fine; spark[1] += w * p.big; spark[2] += w * p.soft; spark[3] += w * (p.foil || 0); for (let c = 0; c < 3; c++) (face[c] += w * p.face[c]), (mid[c] += w * p.mid[c]), (flop[c] += w * p.flop[c]) } }
  const some = 1 - Math.exp((-3.2 * fl) / v), through = fl ? see(K.map((k) => Math.exp((-2.6 * k) / v))).map((x) => Math.max(0, x)) : [0, 0, 0], of = (c) => c.map((x, i) => (fl ? (x / fl) * through[i] * some : 0))
  return { matt: see(R).map((x) => Math.max(0, x) * (1 - (fl ? (some * veil) / fl : 0))), face: of(face), mid: of(mid), flop: of(flop), spark: spark.map((x, i) => (fl ? (x / fl) * (i < 2 ? some : 1) : 0)), some }
}
/** How bright flakes are, a away from the light; and in which color. The shader reckons the same (flakes in shaders.js). */
const lobe = (a, soft) => (1 - soft) * (0.15 + 1.75 * Math.exp(-a * a * 2.3) + 0.22 * Math.exp(-a * a * 0.55)) + soft * (0.42 + 0.62 * Math.exp(-a * a * 1.1))
const path = (l, a, c) => { const t = Math.min(1, a * 0.7), s = 1 - t; return l.face[c] * s * s + l.mid[c] * 2 * s * t + l.flop[c] * t * t }
/** Seen under three angles, as a car painter's instrument does it: towards the light, straight, away from it. */
export const ANGLES = [0.25, 0.9, 1.5]
export const seen = (l) => ANGLES.map((a) => l.matt.map((m, c) => m + path(l, a, c) * lobe(a, l.spark[2])))
