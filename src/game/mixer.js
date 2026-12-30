// What one can mix one's own sound from. Every sound is a dab of paint: the larger, the louder. dab: the paints it is squeezed from.
export const GROUPS = [
  { key: 'blade', name: 'Blade', all: { glide: ['Glide', { pearl: 2, cerulean: 0.5, ultramarine: 0.12 }], plate: ['Plate', { white: 2, cerulean: 0.9 }], putty: ['Putty', { white: 1.4, ochre: 0.9 }], razor: ['Razor', { pearl: 1.6, teal: 0.5, silver: 0.5 }], trowel: ['Trowel', { copper: 1, pearl: 1, orange: 0.12 }], steel: ['Steel', { silver: 1, pearl: 1.2 }], sand: ['Sand', { gold: 0.9, pearl: 1.1, ochre: 0.3 }] } },
  { key: 'paint', name: 'Paint', all: { lotion: ['Lotion', { pearl: 3, rose: 0.05 }], cream: ['Cream', { white: 3, yellow: 0.18, ochre: 0.1 }], butter: ['Butter', { yellow: 1.4, white: 2.2 }], foam: ['Foam', { white: 3, teal: 0.18 }], paste: ['Paste', { rose: 0.5, white: 2.2 }], slime: ['Slime', { lemon: 2, viridian: 0.4, glitter: 0.8 }], squelch: ['Squelch', { magenta: 0.8, violet: 0.25, white: 1 }] } },
  { key: 'glass', name: 'Glass', all: { slab: ['Slab', { teal: 1, white: 1.4 }], cup: ['Cup', { cerulean: 1.2, white: 1.2 }], clink: ['Clink', { holo: 3, teal: 0.06 }], tap: ['Tap', { viridian: 0.7, white: 1.6 }], spoon: ['Spoon', { gold: 1.1, pearl: 1.2, yellow: 0.2 }], wine: ['Wine', { rose: 1, magenta: 0.5 }], bell: ['Bell', { ember: 1.6, pearl: 1 }], key: ['Kalimba', { copper: 1.2, pearl: 0.9, red: 0.1 }] } },
  { key: 'room', name: 'Room', all: { light: ['This room', { yellow: 0.7, orange: 0.5, white: 1.4 }], rain: ['Rain', { phthalo: 0.18, white: 2, silver: 1 }], fire: ['Fire', { orange: 2, red: 0.7 }], purr: ['Purr', { sienna: 1, orange: 0.6, white: 1 }], clock: ['Clock', { gold: 1.2, pearl: 0.9, sienna: 0.2 }], wind: ['Wind', { viridian: 0.5, lemon: 0.8, white: 1.4 }], sea: ['Sea', { phthalo: 0.4, teal: 1.4, white: 0.5 }], cafe: ['Café', { sienna: 1.3, white: 1, umber: 0.4 }] } },
  { key: 'rest', name: 'Tools', all: { tubes: ['Tubes', { red: 1 }], spray: ['Airbrush', { magenta: 0.5, white: 2, holo: 1 }], tape: ['Tape', { ochre: 1, white: 1.8 }], cloth: ['Cloth', { white: 3, black: 0.05 }], flip: ['Palette', { viridian: 1, black: 0.25 }], notes: ['Notes', { shift: 1 }], buttons: ['Buttons', { phthalo: 0.5, white: 0.5 }] } }
]
export const SOUNDS = Object.fromEntries(GROUPS.flatMap((g) => Object.entries(g.all).map(([k, [name, dab]]) => [k, { name, dab, group: g.key }])))
/** Whole mixtures to begin with. The first is how the game sounds when nobody has touched anything. */
/** How loud all of it is by itself, and how much finer the scale is for what one stirs and for the room than for the tools: these should be soft, and small steps count. */
export const LOUD = 40
const FINE = 3.2, REST = { tubes: 50, spray: 50, tape: 50, cloth: 50, flip: 50, notes: 50, buttons: 50 }
export const MIXES = {
  house: ['House blend', { pearl: 2, shift: 1 }, { ...REST, light: 67, glide: 48, plate: 42, razor: 16, steel: 19, lotion: 22, cream: 45, butter: 22, foam: 29, paste: 35, slime: 45, slab: 6, clink: 6, tap: 42, spoon: 42, wine: 13, key: 16, fire: 29, clock: 19, sea: 42, cafe: 35 }],
  buttery: ['Buttery', { yellow: 2, white: 1.6 }, { ...REST, butter: 66, cream: 56, glide: 34, spoon: 36, light: 50 }],
  scrape: ['Scraping', { ochre: 1, gold: 1.4, orange: 0.25, white: 0.5 }, { ...REST, putty: 72, sand: 46, steel: 40, lotion: 40, tap: 44, light: 50 }],
  gooey: ['Gooey', { lemon: 1, viridian: 0.6, glitter: 0.6 }, { ...REST, slime: 68, squelch: 52, foam: 46, glide: 30, clink: 36, light: 50 }],
  glassy: ['Glassy', { holo: 3, cerulean: 0.12 }, { ...REST, plate: 62, razor: 40, lotion: 54, wine: 44, spoon: 44, bell: 28, light: 50 }],
  rainy: ['Rainy day', { phthalo: 0.3, white: 1.6, silver: 1 }, { ...REST, glide: 40, cream: 66, tap: 34, rain: 62, clock: 26 }],
  fireside: ['Fireside', { orange: 1.6, red: 0.6, gold: 1 }, { ...REST, glide: 32, butter: 64, cup: 38, fire: 62, purr: 54 }],
  dice: ['Surprise', { ember: 2, violet: 0.1 }, null]
}
/** All dabs, in the order in which they stand on public/dabs.webp (tools/dabs/make.mjs). */
export const DABS = [...Object.entries(MIXES).map(([k, [, dab]]) => [k, dab]), ...Object.entries(SOUNDS).map(([k, { dab }]) => [k, dab])]

/** What is mixed just now: how large every dab is, 0 to 100, and how far its sound has come in or gone. */
export class Blend {
  /** kept: { is, v, come, around, mix } as it was saved, or nothing. */
  constructor(kept) { this.now = {}; this.t = 0; this.held = null; this.load(kept); for (const k in SOUNDS) this.now[k] = this._to(k) }
  load(kept) { const k = kept || {}, is = {}; for (const [n, v] of Object.entries(k.is || MIXES.house[2])) if (SOUNDS[n] && v > 0) is[n] = Math.min(100, Math.round((+v || 0) * (k.is && !k.s && SOUNDS[n].group !== 'rest' ? FINE : 1))); Object.assign(this, { is, v: k.v ?? LOUD, come: !!k.come, around: !!k.around, mix: k.is ? k.mix || '' : 'house' }) }
  /** As it is written down; nothing at all while it is the way the game comes. */
  save() { const { is, v, come, around, mix } = this; return mix === 'house' && v === LOUD && !come && !around ? undefined : { is: { ...is }, v, come, around, mix, s: 1 } } // (s: written down on the finer scale)
  get(k) { return this.is[k] || 0 }
  set(k, v) { v = Math.round(Math.max(0, Math.min(100, v))); if (v) this.is[k] = v; else delete this.is[k]; this.mix = '' }
  /** One of the whole mixtures. What has nothing to do with stirring stays as somebody has set it. */
  take(name) {
    let is = MIXES[name][2]; if (!is) { const some = (g, n) => { const l = Object.keys(GROUPS.find((x) => x.key === g).all).filter((k) => k !== 'light'), o = []; while (o.length < n) o.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return o }, r = (a, b) => Math.round(a + Math.random() * (b - a)); is = { ...REST }; for (const k of some('blade', r(1, 3))) is[k] = r(26, 52); for (const k of some('paint', r(2, 4))) is[k] = r(34, 62); for (const k of some('glass', r(1, 3))) is[k] = r(24, 46); for (const k of some('room', r(0, 2))) is[k] = r(34, 58) }
    const rest = {}; for (const k in SOUNDS) if (SOUNDS[k].group === 'rest') rest[k] = this.get(k); this.is = { ...is, ...rest }; for (const k in this.is) if (!this.is[k]) delete this.is[k]; this.mix = name
  }
  /** Twice as far up is four times as loud. */
  _to(k) { return (this.get(k) / (SOUNDS[k].group === 'rest' ? 50 : 50 * FINE)) ** 2 }
  /** come: every sound swells and fades by itself, each in its own time. */
  step(dt) {
    this.t += dt; let i = 0
    for (const k in SOUNDS) { i++; const g = SOUNDS[k].group, own = this.come && g !== 'rest' && k !== this.held ? 0.08 + 0.92 * (0.5 - 0.5 * Math.cos(this.t / (2.6 + ((i * 7) % 5) * 0.9) + i * 2.4)) ** 1.4 : 1, to = this._to(k) * own; this.now[k] += (to - this.now[k]) * (1 - Math.exp(-dt * (k === this.held ? 10 : 2.2))); if (this.now[k] < 1e-4 && !to) this.now[k] = 0 }
  }
  of(k) { return this.now[k] || 0 }
  /** Those of a group one can hear: [name, how much]. */
  on(group) { return Object.keys(GROUPS.find((g) => g.key === group).all).filter((k) => this.now[k] > 0).map((k) => [k, this.now[k]]) }
  /** Is there anything in it that the game does not have at hand from the beginning? */
  get more() { return Object.keys(this.is).some((k) => !['glide', 'lotion', 'spoon', 'clink', 'key', 'light'].includes(k) && SOUNDS[k].group !== 'rest') }
}
