// Which colours are to be found, and with which paints on the table. Every one of them comes from a recipe out of the box, so it can always be found again exactly.
// It begins with nothing but the right tubes; then there are one or two too many; then come the paints that gleam; and in the end the whole box lies there, the same for every colour.
import { mix, look, seen, PIGMENTS } from '../paint/pigments.js'
import { toLab, toRGB, rgbLab, shown, steps, LIGHTS, labIn, nextTo } from '../paint/light.js'

/** Dice that fall the same way for the same number. */
export const dice = (seed) => { let s = (Math.imul((seed | 0) ^ 0x2f6e2b1, 0x9e3779b1) >>> 1) % 2147483646 + 1; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r(); return r }

/** The whole box: twelve round the colour wheel, then white, the earths and black, then those with flakes. Each always lies in the same place. */
export const BOX = ['lemon', 'yellow', 'orange', 'red', 'rose', 'magenta', 'violet', 'ultramarine', 'phthalo', 'cerulean', 'teal', 'viridian', 'white', 'ochre', 'sienna', 'umber', 'black', 'silver', 'gold', 'copper', 'pearl', 'glitter', 'shift', 'ember', 'holo']
const PLAIN = BOX.filter((k) => !PIGMENTS[k].flake), FLAKES = BOX.filter((k) => PIGMENTS[k].flake), WHEEL = BOX.slice(0, 12), EARTH = ['ochre', 'sienna', 'umber', 'black']

/** The way into the box: each brings something new. wrong: what lies there but is not in it. */
export const WAY = [
  { parts: { yellow: 2, cerulean: 1 } },
  { parts: { magenta: 1, white: 2.5 } },
  { parts: { red: 1, yellow: 1.5, white: 1.5 } },
  { parts: { ultramarine: 2, magenta: 0.8, white: 3 } },
  { parts: { lemon: 2.5, phthalo: 0.35, white: 1 } },
  { parts: { orange: 1.2, rose: 0.8, white: 2 }, wrong: ['red'] },
  { parts: { teal: 2, lemon: 1, white: 2 }, wrong: ['cerulean'] },
  { parts: { violet: 0.5, rose: 0.8, white: 3 }, wrong: ['ultramarine', 'magenta'] },
  { parts: { ochre: 0.8, sienna: 2, white: 2.4 }, wrong: ['orange', 'red'] },
  { parts: { viridian: 1, yellow: 2, umber: 0.6 }, wrong: ['lemon', 'phthalo'] },
  { parts: { gold: 3, magenta: 0.35 } },
  { parts: { pearl: 3, teal: 0.3, violet: 0.1 } },
  { parts: { silver: 3, ultramarine: 0.5, black: 0.12 }, wrong: ['phthalo'] },
  { parts: { glitter: 3, magenta: 0.5, ultramarine: 0.25 }, wrong: ['violet'] },
  { parts: { copper: 3, violet: 0.35 }, wrong: ['gold', 'rose'] },
  { parts: { shift: 3, black: 0.3 }, wrong: ['phthalo'] },
  { parts: { ember: 3, rose: 0.3 }, wrong: ['gold', 'orange'] },
  { parts: { holo: 3, violet: 0.12 }, wrong: ['pearl', 'ultramarine'] }
]
/** With the whole box on the table: how many of the paints in it gleam, how many there are in all; quiet: earths and greys, so that the others shine. First gently, then two effects in one, then three. */
const LATER = [[0, 2], [0, 3], [1, 2], [0, 3], [0, 3, 'quiet'], [1, 2], [0, 3], [1, 3], [2, 2], [0, 3], [1, 3], [0, 3, 'quiet'], [2, 3], [0, 3], [2, 3], [1, 3], [0, 4], [2, 4]], ON = [[2, 3], [0, 4], [3, 4], [1, 3], [2, 4], [0, 3, 'quiet'], [3, 3], [0, 3]]
export const plan = (m) => { const [effects, paints, quiet] = m < LATER.length ? LATER[m] : ON[(m - LATER.length) % ON.length]; return { effects, paints, quiet: !!quiet } }

const strong = (t) => PIGMENTS[t].cover < 0.25 && !PIGMENTS[t].flake, gleams = (parts) => Object.keys(parts).some((k) => PIGMENTS[k].flake && parts[k] > 0)
/** How vivid paint can be in a hue at all (degrees in Lab, every thirty). */
const MOST = [62, 78, 96, 92, 72, 58, 46, 40, 50, 62, 66, 62], most = (h) => { const k = ((h % 360) + 360) % 360 / 30, i = Math.floor(k); return MOST[i % 12] + (MOST[(i + 1) % 12] - MOST[i % 12]) * (k - i) }
const round = (a, b) => { const d = (((a - b) % 360) + 360) % 360; return Math.min(d, 360 - d) }, hueOf = (l) => (Math.atan2(l[2], l[1]) * 180) / Math.PI, some = (r, l, n) => { const a = [...l], o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o }

/** One recipe, as the dice fall. */
function throw_(r, { effects, paints, quiet }) {
  const parts = {}, flakes = some(r, FLAKES, effects), n = paints - effects; for (const t of flakes) parts[t] = 1.4 + r() * 2
  if (n > 0) {
    let l; if (quiet) l = [...some(r, EARTH, 1), ...some(r, [...WHEEL, 'white', 'white', 'white'], n - 1)]
    else { const i = Math.floor(r() * 12), near = [0, 1, 2, 3].map((k) => WHEEL[(i + k) % 12]); l = some(r, near, effects ? n : r() < 0.7 ? n - 1 : n); if (l.length < n) l.push('white'); if (effects && r() < 0.18) l[l.length - 1] = 'black' } // neighbours on the wheel stay clear, opposites make mud
    for (const t of l) parts[t] = effects ? (strong(t) ? 0.08 + r() * 0.5 : t === 'black' ? 0.12 + r() * 0.5 : 0.15 + r() * 0.8) : t === 'black' ? 0.12 + r() * 0.4 : strong(t) ? 0.12 + r() * (['ultramarine', 'magenta', 'rose'].includes(t) ? 1.6 : 0.6) : 0.4 + r() * 3
  }
  for (const t in parts) parts[t] = +parts[t].toFixed(2); return parts
}
/** A colour out of the whole box, from a number. what: see plan; hue: which way it should lie. Of several throws the one is taken that one wants to look at most. */
export function colour(seed, what, hue = null) {
  const r = dice(seed), { effects, paints, quiet } = what; hue ??= r() * 360; let best = null
  for (let n = 0, ok = 0; n < 1500 && ok < (quiet ? 3 : 9); n++) {
    const parts = throw_(r, what); if (Object.keys(parts).length !== paints) continue; const R = mix(parts), flat = toLab(R); if (!shown(toRGB(R), 0) || flat[0] > 92 || flat[0] < (effects ? 6 : 24)) continue
    let glow, lab = flat
    if (effects) { const s = seen(look(parts)).map(rgbLab), C = s.map((l) => Math.hypot(l[1], l[2])); lab = s[1]; glow = (C[0] + 2 * C[1] + C[2]) / 230 + Math.min(1, steps(s[0], s[2]).all / 60) * 0.5 + 0.3 * r() } // it should be bright, and change much with the light
    const h = hueOf(lab), vivid = Math.hypot(lab[1], lab[2]); if (!quiet && round(h, hue) > 18 + n * 0.12) continue
    if (!effects) { if (!quiet && vivid < 0.5 * most(h)) continue; glow = vivid / most(h) - 0.00016 * (lab[0] - 66) ** 2 + 0.35 * r() }
    if (best && glow <= best.glow) { ok++; continue }
    if (BOX.some((t) => apart(parts, { [t]: 1 }).all < 10)) continue
    ok++; best = { glow, parts }
  }
  return best ? { parts: best.parts, seed } : colour(seed + 1, what, hue + 40)
}
/** So many that are not in it, but might be: those that look most like what is. */
export function decoys(parts, n, from = BOX) {
  const pure = (k) => (PIGMENTS[k].flake ? rgbLab(seen(look({ [k]: 1 }))[1]) : toLab(mix({ [k]: 1 }))), l = from.filter((k) => !(k in parts)).map((k) => [k, Math.min(...Object.keys(parts).filter((q) => q !== 'white').map((q) => steps(pure(k), pure(q)).all + (!PIGMENTS[k].flake !== !PIGMENTS[q].flake ? 25 : 0)))]).sort((a, b) => a[1] - b[1]); return l.slice(0, n).map(([k]) => k)
}
const inOrder = (keys) => BOX.filter((k) => keys.includes(k)), kindOf = (parts) => { const f = Object.keys(parts).filter((k) => PIGMENTS[k].flake); return !f.length ? 'clear' : f.length > 1 ? 'crazy' : { silver: 'metal', gold: 'metal', copper: 'metal' }[f[0]] || f[0] }

/** The n-th of those one plays for oneself, from 0. tubes: what lies on the table; fresh: which of them for the first time; wrong: how many are not in it, or null where the whole box lies there. */
export function next(n, salt = 0) {
  if (n < WAY.length) { const { parts, wrong = [] } = WAY[n], had = new Set(WAY.slice(0, n).flatMap((w) => [...Object.keys(w.parts), ...(w.wrong || [])])), tubes = inOrder([...Object.keys(parts), ...wrong]); return { n, parts, tubes, wrong: wrong.length, fresh: tubes.filter((k) => !had.has(k)), kind: kindOf(parts) } }
  const m = n - WAY.length, { parts } = colour(salt + n * 104729, plan(m), n * 137.508 + salt); return { n, parts, tubes: BOX, wrong: null, fresh: [], kind: kindOf(parts), first: m === 0, ...(m > 23 && m % 3 === 2 ? { lights: PAIRS[Math.floor(m / 3) % PAIRS.length] } : {}) }
}
/** Ultra hard: one sees the color in one light and has to mix it in another. The pairs take turns. */
const PAIRS = [['day', 'lamp'], ['lamp', 'day'], ['day', 'candle'], ['tube', 'lamp'], ['candle', 'day'], ['day', 'tube'], ['lamp', 'tube'], ['candle', 'tube'], ['tube', 'day'], ['lamp', 'candle'], ['tube', 'candle'], ['candle', 'lamp']]
export const ultra = (u, salt = 0) => ({ ...next(WAY.length + 3 + u, salt + 5), first: false, n: u, lights: PAIRS[u % PAIRS.length] })
/** The one of today, the same for everybody: a few tubes, two of them too many. */
export const day = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5) - 20813 // the first was 26 December 2026
const WEEK = [[1, 2], [0, 3], [1, 3], [0, 3], [2, 3], [0, 3], [1, 3]]
export const today = (d) => { const n = day(d), [effects, paints] = WEEK[((n % 7) + 7) % 7], { parts } = colour(n * 7919 + 31, { effects, paints }, n * 137.508 + 20); return { parts, tubes: inOrder([...Object.keys(parts), ...decoys(parts, 2)]), wrong: 2, fresh: [], kind: kindOf(parts), day: n } }

/** How far apart the two are, in steps an eye can just see, and in what; in daylight, or for an eye that is used to another light. Where flakes are in it, seen under three angles; and coarse ones are counted, and those that split the light. */
export function apart(parts, mine, light = 'day') {
  const l = LIGHTS[light], day = light === 'day'
  if (!gleams(parts) && !gleams(mine)) { const here = day ? toLab(mix(parts)) : labIn(mix(parts), l), yours = day ? toLab(mix(mine)) : labIn(mix(mine), l); return { ...steps(here, yours), here, yours } }
  return day ? angles(look(parts), look(mine)) : angles(look(parts, nextTo(l)), look(mine, nextTo(l)))
}
function angles(p, q) {
  const a = seen(p).map(rgbLab), b = seen(q).map(rgbLab), all = a.map((x, i) => steps(x, b[i])), mean = (k) => all.reduce((s, x) => s + x[k], 0) / 3, glitter = (q.spark[1] - p.spark[1]) * 22, rainbow = (q.spark[3] * q.some - p.spark[3] * p.some) * 18
  return { all: Math.sqrt(all.reduce((s, x) => s + x.all * x.all, 0) / 3 + glitter * glitter + rainbow * rainbow), light: mean('light'), vivid: mean('vivid'), hue: mean('hue'), glitter, rainbow, here: a[1], yours: b[1], angles: all.map((x) => x.all), C1: all[1].C1, C2: all[1].C2, h1: all[1].h1, h2: all[1].h2 }
}
/** Only the number. */
export const apartIn = (light, parts, mine) => apart(parts, mine, light).all
export const judge = apart
