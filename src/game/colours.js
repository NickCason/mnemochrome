// Which colours are to be found, and with which paints. Every one of them comes from a recipe out of the tubes on the table, so it can always be found again exactly.
import { mix, look, seen, PIGMENTS } from '../paint/pigments.js'
import { toLab, toRGB, rgbLab, shown, steps, LIGHTS, labIn, nextTo } from '../paint/light.js'

/** Dice that fall the same way for the same number. */
export const dice = (seed) => { let s = (Math.imul((seed | 0) ^ 0x2f6e2b1, 0x9e3779b1) >>> 1) % 2147483646 + 1; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r(); return r }

/** The first ones, one new thing after the other. */
export const FIRST = [
  { tubes: ['yellow', 'cerulean'], parts: { yellow: 2, cerulean: 1 }, },
  { tubes: ['magenta', 'white'], parts: { magenta: 1, white: 2.5 } },
  { tubes: ['gold', 'magenta'], parts: { gold: 3, magenta: 0.35 }, kind: 'metal' },
  { tubes: ['red', 'yellow', 'white'], parts: { red: 1, yellow: 1.5, white: 1.5 } },
  { tubes: ['ultramarine', 'magenta', 'white'], parts: { ultramarine: 2, magenta: 0.8, white: 3 } },
  { tubes: ['pearl', 'teal', 'violet'], parts: { pearl: 3, teal: 0.3, violet: 0.1 }, kind: 'pearl' },
  { tubes: ['yellow', 'phthalo', 'white', 'sienna'], parts: { yellow: 3, phthalo: 0.3, white: 2, sienna: 0.6 } },
  { tubes: ['ochre', 'ultramarine', 'white', 'sienna'], parts: { ochre: 1, ultramarine: 0.5, white: 4, sienna: 0.8 } }
]
const CLEAR = ['lemon magenta cerulean white', 'yellow rose phthalo white', 'red magenta violet white', 'yellow red ultramarine white', 'lemon teal violet white', 'orange rose ultramarine white', 'lemon viridian cerulean white', 'yellow red magenta white', 'cerulean violet rose white', 'lemon red teal white', 'ochre rose cerulean white', 'yellow viridian ultramarine white', 'lemon magenta phthalo white orange', 'yellow rose teal white violet', 'orange magenta cerulean white lemon'].map((s) => s.split(' '))
const QUIET = [['ochre', 'red', 'phthalo', 'white'], ['yellow', 'viridian', 'sienna', 'white'], ['ochre', 'magenta', 'viridian', 'white', 'ultramarine'], ['orange', 'ultramarine', 'white', 'umber'], ['ochre', 'violet', 'white', 'sienna', 'teal']]
/** The ones that change with the light, four kinds of them. The first paint of a set is always in it. */
const GLEAM = {
  pearl: [['pearl', 'teal', 'violet'], ['pearl', 'rose', 'orange'], ['pearl', 'ultramarine', 'rose'], ['pearl', 'yellow', 'magenta'], ['pearl', 'phthalo', 'lemon']],
  metal: [['gold', 'rose', 'copper'], ['silver', 'ultramarine', 'magenta'], ['copper', 'violet', 'gold'], ['gold', 'viridian', 'black'], ['silver', 'phthalo', 'lemon']],
  glitter: [['glitter', 'magenta', 'ultramarine'], ['glitter', 'phthalo', 'viridian'], ['glitter', 'red', 'orange'], ['glitter', 'black', 'violet']],
  shift: [['shift', 'black', 'phthalo'], ['shift', 'magenta', 'black'], ['shift', 'silver', 'violet'], ['shift', 'ultramarine', 'teal']]
}
const strong = (t) => PIGMENTS[t].cover < 0.25 && !PIGMENTS[t].flake

/** One recipe out of so many tubes, as the dice fall. */
function throw_(r, tubes, gleam) {
  const k = Math.min(tubes.length, 2 + Math.floor(r() * 2)), pick = gleam ? [tubes[0], ...tubes.slice(1).sort(() => r() - 0.5)].slice(0, k) : [...tubes].sort(() => r() - 0.5).slice(0, k), parts = {}
  for (const t of pick) parts[t] = +(PIGMENTS[t].flake ? 2 + r() * 2 : gleam ? (strong(t) ? 0.08 + r() * 0.5 : t === 'black' ? 0.15 + r() * 0.6 : 0.15 + r() * 0.8) : t === 'black' ? 0.15 + r() * 0.5 : strong(t) ? 0.12 + r() * (t === 'ultramarine' || t === 'magenta' || t === 'rose' ? 1.6 : 0.6) : 0.4 + r() * 3).toFixed(2)
  return parts
}
const shuffled = (l, salt) => { const r = dice(salt + 77), a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
/** How vivid paint can be in a hue at all (degrees in Lab, every thirty). */
const MOST = [62, 78, 96, 92, 72, 58, 46, 40, 50, 62, 66, 62], most = (h) => { const k = ((h % 360) + 360) % 360 / 30, i = Math.floor(k); return MOST[i % 12] + (MOST[(i + 1) % 12] - MOST[i % 12]) * (k - i) }
const round = (a, b) => { const d = (((a - b) % 360) + 360) % 360; return Math.min(d, 360 - d) }
/** Any other: from a number. few: how many tubes there are at most; kind: clear, quiet, or one of those that gleam (pearl, metal, glitter, shift); hue: which way it should lie; which: the number of the set of tubes, else the dice choose one. Of several throws the most luminous one is taken, for one wants to look at it. */
export function colour(seed, few = 5, kind = 'clear', hue = null, which = null, salt = 0) {
  const r = dice(seed), gleam = kind in GLEAM, sets = (GLEAM[kind] || { clear: CLEAR, quiet: QUIET }[kind]).filter((s) => s.length <= few), fixed = [...(which === null ? sets[Math.floor(r() * sets.length)] : shuffled(sets, salt)[which % sets.length])]; let best = null
  hue ??= r() * 360
  for (let n = 0, ok = 0; n < 900 && ok < (kind === 'quiet' ? 3 : 9); n++) {
    const tubes = kind === 'clear' && which === null ? [...sets[Math.floor(r() * sets.length)]] : fixed, parts = throw_(r, tubes, gleam), R = mix(parts), lab = toLab(R), vivid = Math.hypot(lab[1], lab[2]), h = (Math.atan2(lab[2], lab[1]) * 180) / Math.PI
    if (!shown(toRGB(R), 0) || lab[0] < (gleam ? 8 : 26) || lab[0] > 91) continue
    if (kind === 'clear' && (vivid < 0.5 * most(h) || round(h, hue) > 16 + n * 0.12)) continue
    if (tubes.some((t) => apart(parts, { [t]: 1 }).all < 10)) continue
    ok++; const glow = vivid / most(h) - 0.00016 * (lab[0] - 66) ** 2 + 0.35 * r(); if (!best || glow > best.glow) best = { glow, parts, tubes }
  }
  return best ? { tubes: best.tubes, parts: best.parts, seed, kind } : colour(seed + 1, few, kind, hue + 40, which, salt)
}
/** The one of today, the same for everybody. */
export const day = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5) - 20813 // the first was 26 December 2026
export const today = (d) => { const n = day(d); return { ...colour(n * 7919 + 31, 5, kindOf(n), n * 137.508 + 20, n, 5), day: n } }
/** Every third one gleams, and the four kinds of that take turns; the others are clear, with a quiet one now and then so that they shine. */
const TURN = ['pearl', 'clear', 'clear', 'metal', 'clear', 'quiet', 'glitter', 'clear', 'clear', 'shift', 'clear', 'quiet']
export const kindOf = (n) => TURN[((n % 12) + 12) % 12]
/** Every round brings other tubes: the sets take turns, each kind for itself. */
const turnOf = (n) => { const k = kindOf(n); let c = 0; for (let i = 0; i < n; i++) if (kindOf(i) === k) c++; return c }
/** The n-th of those one plays for oneself, from 0. */
export const next = (n, salt = 0) => { const m = n - FIRST.length; return m < 0 ? { kind: 'clear', ...FIRST[n], n } : { ...colour(salt + n * 104729, 5, kindOf(m), n * 137.508 + salt, turnOf(m), salt), n } }
/** From which round on is the next one of that kind? */
export const until = (n, kind) => { while (next(n).kind !== kind) n++; return n }

/** How far apart the two are, in steps an eye can just see, and in what. Where flakes are in it, seen under three angles. */
export function apart(parts, mine) {
  if (![...Object.keys(parts), ...Object.keys(mine)].some((k) => PIGMENTS[k].flake && ((parts[k] || 0) > 0 || (mine[k] || 0) > 0))) { const here = toLab(mix(parts)), yours = toLab(mix(mine)); return { ...steps(here, yours), here, yours } }
  const a = seen(look(parts)).map(rgbLab), b = seen(look(mine)).map(rgbLab), all = a.map((x, i) => steps(x, b[i])), mean = (k) => all.reduce((s, x) => s + x[k], 0) / 3
  return { all: Math.sqrt(mean2(all)), light: mean('light'), vivid: mean('vivid'), hue: mean('hue'), here: a[1], yours: b[1], angles: all.map((x) => x.all), C1: all[1].C1, C2: all[1].C2, h1: all[1].h1, h2: all[1].h2 }
}
/** The same in another light: how many steps the two are apart there, for an eye that is used to it. */
export function apartIn(light, parts, mine) {
  const l = LIGHTS[light]; if (light === 'day') return apart(parts, mine).all; const flakes = [...Object.keys(parts), ...Object.keys(mine)].some((k) => PIGMENTS[k].flake && ((parts[k] || 0) > 0 || (mine[k] || 0) > 0))
  if (!flakes) return steps(labIn(mix(parts), l), labIn(mix(mine), l)).all; const a = seen(look(parts, nextTo(l))).map(rgbLab), b = seen(look(mine, nextTo(l))).map(rgbLab); return Math.sqrt(mean2(a.map((x, i) => steps(x, b[i]))))
}
const mean2 = (all) => all.reduce((s, x) => s + x.all * x.all, 0) / all.length
export const judge = apart
