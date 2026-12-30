// The game. One looks at a color on the back of the palette, turns it over, and mixes it back from memory; loads the airbrush, sprays the bare half of a board, and pulls the paper off the other half. Is there a seam?
import { KINDS, Pulse, carefully, context, compiled } from './gl/gl.js'
import { Entry, Pace, enough, named, told, way, without } from './gl/diary.js'
import { Glass, KNIFE, SCRAPER, BROOM } from './paint/glass.js'
import { Table } from './render/table.js'
import { Card, CARD } from './render/card.js'
import { Knife, Tube } from './paint/hand.js'
import { look, seen, PIGMENTS } from './paint/pigments.js'
import { hex, LIGHTS } from './paint/light.js'
import { Room } from './render/room.js'
import { PICTURE } from './game/pictures.js'
import { Things, THINGS } from './render/things.js'
import { BOX, next, ultra, apart, apartIn, today, day } from './game/colours.js'
import { verdict, recipe, lit, tally, form } from './game/words.js'
import { Sound } from './sound.js'
import { CUT, EVEN } from './game/kit.js'
import { Blend, GROUPS } from './game/mixer.js'
import { Loose, SETS } from './game/loose.js'
import { Soon } from './game/soon.js'

let canvas = document.getElementById('gl')
const $ = (id) => document.getElementById(id), { min, max, hypot, sin, cos, exp, abs, sqrt, PI } = Math, ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
/** A tablet or phone can run out of memory, and then the browser takes the graphics away or ends the page without a word. That is written down, and the next time the game asks for less: 0 all of it, 1 smaller pictures and fewer points, 2 the plain gray table. */
const LEAN = 'mnemochrome.lean.2', lean = (() => { try { const n = JSON.parse(localStorage.getItem(LEAN)) || {}, crashed = n.boot && Date.now() - n.boot < 6e5; return { level: min(2, (Date.now() - (n.at || 0) < 864e5 ? n.level || 0 : 0) + (crashed ? 1 : 0)), at: crashed ? Date.now() : n.at || 0 } } catch { return { level: 0, at: 0 } } })(), note = (o) => { try { localStorage.setItem(LEAN, JSON.stringify(Object.assign(lean, o))) } catch {} }
const BOARD = 46, SIZE = 0.82, still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, gentle = way(), no = without() // where the board lies on the table, seen from the palette; how large the tubes are
if (gentle > 1) lean.level = 2 // (see diary.js: how gently it goes about it this time)
const HELD = touch ? 'Tap where you want a drop, hold for more. Tap beside the glass to put it back.' : 'Click where you want a drop, hold for more. Click beside the glass to put it back.'
const GLEAMS = { pearl: 'Pearl changes with the light.', metal: 'Metal changes with the light.', glitter: 'It glitters when the light moves.', shift: 'It turns from violet to green with the light.', ember: 'It turns from gold to magenta with the light.', holo: 'It runs through the whole rainbow with the light.', crazy: 'Two effects in one: it changes with the light.' }
const ENOUGH = 0.05 // so much paint (cubic centimeters) covers the board; less paint is better, so little has to do
const LITTLE = 'Too little paint in the circle. ' + (touch ? 'Move it to a bigger pile' : 'Turn the mouse wheel to make it larger, move it to a bigger pile') + ', or go back and gather.'
const FULL = 'Seven paints are on the glass, and it cannot carry more. Wipe it clean to use another one.', COUNT = ['no', 'one', 'two', 'three', 'four', 'five'], names = (l) => l.map((k) => PIGMENTS[k].name).join(', ').replace(/, ([^,]*)$/, ' and $1')
const LASTS = { day: 1, lamp: 0.75, tube: 1.35, candle: 1.2 }, GOES = (t) => max(0, 1 - t * 3.2) ** 2 // how long it takes until a light is on; how the old one goes
const COMES = { day: (t) => ease((t - 0.3) / 0.7), lamp: (t) => (t < 0.36 ? 0 : 1 - exp((0.36 - t) * 11)), tube: (t) => (t > 0.26 && t < 0.30 ? 0.7 : t > 0.41 && t < 0.44 ? 0.9 : t > 0.50 && t < 0.52 ? 0.5 : t > 0.62 ? 1 - 0.25 * exp((0.62 - t) * 14) : 0), candle: (t) => ease((t - 0.28) / 0.72) * (1 + 0.12 * sin(t * 26) * (1 - t)) } // and how the new one comes: a lamp is there at a click, a tube stutters, a candle grows
const STRONG = (key) => PIGMENTS[key].cover < 0.25 && !PIGMENTS[key].flake // of these a little goes a long way, so they come more slowly and in smaller drops
const KEEP = 'mnemochrome.2', kept = (() => { try { return JSON.parse(localStorage.getItem(KEEP)) || {} } catch { return {} } })(), keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(kept)) } catch {} }
kept.n ??= 0; kept.salt ??= Math.floor(Math.random() * 1e6); kept.seams ??= []
if (!kept.way) { kept.n = 0; kept.way = 1; keep() } // the way into the box is new: everybody begins at its beginning
if (kept.way < 2) { if (kept.n > 17) (kept.n++, (kept.box = 24)); kept.way = 2; keep() } // one more tube at its end: whoever has the whole box already finds it in there
{ const j = +new URLSearchParams(location.search).get('job'); if (j > 0) { kept.n = Math.floor(j) - 1; keep(); history.replaceState(null, '', location.pathname) } } // ?job=18 begins there
const ALL = Object.fromEntries(GROUPS.map((g) => [g.key, Object.keys(g.all)])) // every sound one can mix, by group
const shade = (parts) => { const l = look(parts); return hex(seen(l)[1]) } // a color as a screen can show it on its own, without the light moving over it

class App {
  constructor(gl, P) {
    Object.assign(this, { gl, t: 0, s: 0, scale: 1, state: '', lean: [0, 0], to: [0, 0], cam: null, flip: 0, tubes: [], done: [], brush: { x: 14, y: 9, a: 0.5, lift: 1, press: 0, full: 0, sway: 0, on: 0 }, target: null, mine: null, looks: 0, ring: { x: 0, y: 0, r: 1.5, on: 0 }, light: 'day', lit: null, hover: null, noted: null, dawn: 1, shone: '', place: 'palette', sel: -1, small: '', finger: false, dragged: false, rush: 0, spent: 0, clock: 0, pair: ['day', 'day'], blend: new Blend(kept.sound), sound: new Sound(`${import.meta.env?.BASE_URL || '/'}kit.mp3?${CUT}`, (part) => this.blend.of(part), { aloud: !!kept.aloud, tell: () => this.labels() }), soon: new Soon((name, e) => this.trouble(name, e)), odd: '' }); this.sound.v = (this.blend.v / 50) ** 2; if (kept.mute) this.sound.mute(true)
    const small = min(innerWidth, innerHeight) < 600; this.glass = new Glass(gl, P.glass, 10.4, gentle > 1 ? 50 : small ? 75 : 100, 1.3, no); this.table = new Table(gl, canvas, P.table); this.card = new Card(gl, P.card); this.things = new Things(gl); this.knife = new Knife(this.glass)
    this.hands(); addEventListener('resize', () => (this.w = 0)); this.layout(); this.title()
  }
  // ---------------------------------------------------------------- where everything lies
  layout() {
    const w = innerWidth, h = innerHeight, d = min(devicePixelRatio || 1, 2, sqrt((gentle > 1 ? 1.2e6 : lean.level ? 1.9e6 : touch ? 3.4e6 : 9e6) / max(w * h, 1))) * this.scale; if (this.w === w && this.h === h && this.d === d) return; if (this.state === 'things' && this.w) this.split *= w / this.w
    const wide = w / h >= 1.12, turned = this.wide !== wide; Object.assign(this, { w, h, d, wide }); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
    if (wide) { const Z = max(12.7, (24.8 * h) / w), W = (Z * w) / h, L = min(7, W - 19.2), s = (W - L - 17.6) / 2, b = (W - L - 14) / 2; this.at = { palette: { x: W / 2 - s - L - 5.9, y: 0, z: Z }, board: { x: BOARD + W / 2 - b - L - 7.4, y: 0, z: Z } }; this.words = { palette: [s, 1.35, L, Z - 1.3], board: [b, 1.35, L, Z - 1.3] }; this.cardAt = { x: BOARD, y: 0, a: 0 } }
    else { const W = max(11.3, (22.5 * w) / h), Z = (W * h) / w, m = (W - 10.4) / 2; this.at = { palette: { x: 0, y: min(8.05, this.sheet ? 5.2 + max(0.25, (Z * (1 - this.sheet / h) - 10.4) / 2) : 99) - Z / 2, z: Z }, board: { x: BOARD, y: 9.95 - Z / 2, z: Z } }; this.words = { palette: [m, 0.4, 10.4, 19.3], board: [m, 0.4, 10.4, 19.3] }; this.cardAt = { x: BOARD, y: 0, a: -PI / 2 } }
    this.unit = w / ((this.at.palette.z * w) / h); this.cam = { ...this.at[this.place || 'palette'] }; if (turned) this.home(); this.put()
  }
  /** Lays the words and buttons where they belong. */
  put() {
    const [x, y, w, b] = this.words[this.place || 'palette'].map((v) => v * this.unit), s = document.documentElement.style; s.setProperty('--x', x + 'px'); s.setProperty('--y', y + 'px'); s.setProperty('--w', w + 'px'); s.setProperty('--u', this.unit + 'px'); document.body.classList.toggle('tall', !this.wide); s.setProperty('--m', 16.5 * this.unit + 'px')
    if (this.wide) { $('acts').style.top = 'auto'; $('acts').style.bottom = innerHeight - b + 'px' } else { $('acts').style.bottom = 'auto'; $('acts').style.top = b + 'px' }
  }
  /** Where the tubes lie, how large, and where each puts its paint if nobody says where. A few lie side by side; the whole box in two rows, twelve and what is left, always in the same order. */
  home() {
    const n = this.tubes.length, box = (this.box = n > 7), { wide } = this, gap = min(wide ? 2.2 : 2.24, (wide ? 10.4 : 11) / max(n, 1))
    this.tubes.forEach((t, i) => {
      const row = box && i > 11 ? 1 : 0, k = i - 12 * row, m = !box ? n : row ? n - 12 : 12, close = min(1, 12 / m), o = (n - 1) / 2 - i, a = PI / 2 + (k * 2 * PI) / m + (n === 2 ? PI / 2 : 0), at = ((m - 1) / 2 - k) * close, R = row ? 0.55 : 1; t.size = box ? (wide ? 0.4 : 0.36) * close : SIZE; t.big = box ? 0.62 : SIZE; t.spot = [2.05 * R * cos(a), 1.95 * R * sin(a)]
      t.home = box ? (wide ? { x: 6.1 + row * 2.98, y: at * 0.995, a: 0 } : { x: -at * 0.91, y: -5.5 - row * 2.66, a: -PI / 2 }) : wide ? { x: 6.15, y: o * gap, a: 0 } : { x: -o * gap, y: -5.8, a: -PI / 2 }
    })
  }
  /** Lays out the tubes. The new ones come last. */
  lay(keys, far = true, fresh = []) {
    this.keys = Array(7).fill(null); this.table.palette(this.keys); this.table.tubes(keys); this.tubes = keys.map((key) => Object.assign(new Tube(this.glass, -1, key, { x: 0, y: 0, a: 0 }, [0, 0], ...(STRONG(key) ? [0.6, 0.007] : [1.25, 0.018])), { slot: () => this.slot(key) })); this.home(); this.sel = -1
    for (const t of this.tubes) { const d = fresh.includes(t.key) ? 2.6 : 1; t.scale = t.size; t.at = { ...t.home, ...(far ? (this.wide ? { x: t.home.x + 13 * d } : { y: t.home.y - 9 * d }) : {}) } } this.done = []
  }
  /** The glass carries seven paints at a time: a tube gets one of the places when it is first used. Which one? Below 0: all are taken. */
  slot(key) {
    const { keys, glass, tubes } = this; let k = keys.indexOf(key); if (k >= 0) return k; k = keys.findIndex((q, i) => !q || (glass.all[i] < 1e-4 && !tubes.some((t) => t.key === q && t.jobs.length))); if (k < 0) { this.note(FULL); return -1 }
    keys[k] = key; this.table.palette(keys); return k
  }
  /** Whatever tube is in the hand goes back to its place, as soon as it has done what it was asked to; or at once, if there is no time for that. */
  lay_(now = false) { for (const t of this.tubes) t.back(); if (now) this.hurry(); this.tube = this.inHand = null; this.dragged = false; this.hint() }
  /** What the tubes still have to do is done this moment. */
  hurry() { for (const t of this.tubes) { const v = t.finish(); if (v) (this.done.push({ t, v }), (this.spent += v)) } }
  /** A tube is in the hand from now on, and goes where the hand goes. */
  take(t) { this.inHand = t; this.tube = null; this.dragged = false; this.sound.hit('foil', 0.22, { pan: 0.3 }); t.hold(this.finger ? [t.home.x * 0.8, this.wide ? t.home.y * 0.8 : t.home.y + 1.2] : this.last || t.spot); this.hint() }
  /** The small words: as long as a tube is in the hand, they say what it does; and in the big box, what the one is called that one points at. */
  hint() {
    const h = this.inHand, o = this.box && (h || this.hover || this.tubes[this.sel]), n = o ? PIGMENTS[o.key].name + '. ' : '', w = this.state === 'pick' && this.little ? LITTLE : this.state !== 'mix' ? this.small : this.noted ? this.noted.text : h ? n + HELD : n || this.small; if ($('small').textContent !== w) $('small').textContent = w
  }
  /** Something that has to be said for a moment. */
  note(text) { this.noted = { text, until: this.t + 4.5 }; this.sound.thud(0.25, 110, 0.1); this.hint() }
  /** What one is told about the tubes on the table: how many of them are not in it; or, where the whole box lies there, how many are. */
  clue(c) {
    if (c.wrong === null) { const l = Object.keys(c.parts), f = l.filter((k) => PIGMENTS[k].flake).length; return `Mixed from ${COUNT[l.length]} tubes${f > 1 ? `, ${COUNT[f]} of them special` : ''}.` }
    return c.wrong ? `${c.wrong > 1 ? 'Two' : 'One'} of these tubes ${c.wrong > 1 ? 'are' : 'is'} not in it.` : ''
  }
  view(e) { const c = this.cam, W = (c.z * this.w) / this.h; return [c.x + (e.clientX / this.w - 0.5) * W, c.y - (e.clientY / this.h - 0.5) * c.z] }
  /** The same place, in the board's own directions: across the seam, along it. */
  onBoard([x, y]) { const { a } = this.cardAt, u = x - this.cardAt.x, v = y - this.cardAt.y; return [u * cos(a) + v * sin(a), -u * sin(a) + v * cos(a)] }
  // ---------------------------------------------------------------- what is said, and what can be done
  say(big, small = '', acts = []) {
    const W = $('words'); $('lights').hidden = true; const same = $('big').textContent === big && this.small === small && !W.className; this.soon.not('words'); $('mix').hidden = $('picks').hidden = true; if (this.state !== 'title') $('tally').hidden = true; if (!same) W.className = 'gone'
    if (!same) this.soon.in('words', still || !$('big').textContent ? 0 : 200, () => { $('big').textContent = big; this.small = small; this.hint(); W.className = ''; this.put() })
    const A = $('acts'); A.replaceChildren(...acts.map(([label, f, kind = '']) => { const b = document.createElement('button'); { const p = PICTURE[label], t = SHORT[label] || label; if (p) b.innerHTML = p + `<span>${t}</span>`; else b.textContent = t; b.setAttribute('aria-label', label); b.className = kind + (p ? ' pic' : '') } b.onclick = () => { b.blur(); this.sound.hit('switch', 0.13, { rate: 1.9, lp: 3800, long: 0.05 }); f.call(this) }; return b })); this.acts = Object.fromEntries(acts.map(([l], i) => [l, A.children[i]]))
  }
  go(state) { this.state = state; this.s = 0; document.body.dataset.state = state }
  travel(place) { this.place = place; this.trip = { from: { ...this.cam }, t: 0 }; this.put() }
  // ---------------------------------------------------------------- the title: it plays by itself until somebody takes over
  title() { this.free = false; this.itself(false); this.go('title'); this.form(); this.lay(['magenta', 'yellow', 'cerulean', 'white'], false); this.demo = gentle > 2 ? 0 : 1; this.past(); this.say('Mnemochrome', torn() || WHAT, [[kept.n ? 'Go on' : 'Begin', this.round, 'main'], ...(kept.today?.[0] === day() || !kept.n ? [] : [['Today’s color', () => this.round(true)]]), ...(kept.n ? [['Ultra hard', () => this.round('ultra')]] : []), ['Just stir', () => this.round('free')], ...(kept.n > 1 ? [['Start over', this.over]] : [])]) }
  /** One's own numbers: lately, and before. */
  form() { const T = $('tally'), l = form(kept.seams), n = kept.seams.length, k = kept.seams.filter((b) => b[1] < 1).length; T.hidden = !l; if (l) T.innerHTML = `<p>${n} colors so far, ${k || 'none'} without a seam. Lately:</p>` + this.numbers(l, 'before ') }
  numbers(l, word) { return `<ul>${l.map((x) => `<li${x.best ? ' class="best"' : x.better || (word === 'before ' && x.usual !== null && x.now < x.usual * 0.97) ? ' class="better"' : ''}><b>${x.write(x.now)}</b> ${x.unit}${x.usual === null ? '' : `<small>${word}${x.write(x.usual)}</small>`}</li>`).join('')}</ul>` }
  /** Back to the first two tubes; asked twice, for it cannot be taken back. */
  over() { const b = this.acts['Start over']; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Really from the first tube?'; return } kept.n = 0; keep(); this.round() }
  /** The last colors one has mixed, each a small board of its own: left what it was, right what it became. */
  past() { const l = kept.seams.filter((s) => s[3]).slice(-14), P = $('past'); P.innerHTML = l.map(([, d, , a, b]) => `<i style="background:linear-gradient(90deg,${a} 50%,${b} 50%)" title="${d < 1 ? 'No seam' : d.toFixed(1) + ' steps apart'}"></i>`).join(''); P.hidden = !l.length }
  play() {
    const { s, tubes, knife } = this; tubes.forEach((t, i) => { const a = 0.5 + i * 0.32; if (s > a && s < a + 1.55 && !t.pressed) t.squeeze(); if (s > a + 1.55) t.let() })
    const q = (s - 3.7) / 4.2; if (q > 0 && q < 1) { const e = ease(q), a = 2.6 - e * 8.2, r = 2.75 * (1 - 0.7 * e), p = [r * cos(a), r * 0.95 * sin(a)]; if (!knife.down) knife.put(p); else knife.want = p } else if (q >= 1) { knife.up(); this.demo = 0 }
  }
  // ---------------------------------------------------------------- a round
  round(which = false) { if (this.late?.has('palette', 'day')) { this.furnish(this.late); this.late = null } this.table.room?.keep([...'pq'].map((p) => p + '_').concat(['b_soft', 'b_sun', 'leaves']), ['soft', 'sun', 'leaves']); this.things.keep(null); this.daily = which === true; this.ultra = which === 'ultra'; this.free = which === 'free'; this.itself(false); $('past').hidden = $('tally').hidden = true; this.demo = 0; this.knife.up(); this.go('clear'); this.wiped = this.glass.all.some((x) => x > 0) ? 0 : 1; if (!this.wiped) this.rub(); this.say('', ''); this.travel('palette'); this.brush.on = 0; this.looks = 0 }
  // ---------------------------------------------------------------- just stirring
  /** Other colors lie there, and the glass is bare. */
  others() { this.set = ((this.set ?? Math.floor(Math.random() * SETS.length)) + 1) % SETS.length; const lay = () => this.lay(SETS[this.set]); if (this.glass.all.some((x) => x > 0)) { this.wipe(); this.after = lay } else lay() }
  loose() { this.pair = ['day', 'day']; if (this.light !== 'day') this.shine('day', true); this.target = this.mine = null; this.glass.clear(); if (this.flip > 0.01) this.turn(0); this.others(); this.go('mix'); this.first = false; this.acts_() }
  acts_() { this.say('Just stir.', 'Nothing to match here. Squeeze, stir and listen.', [[this.alone ? 'Stop' : 'Stir by itself', () => this.itself(!this.alone), 'main'], ['Other colors', () => { this.alone?.pause(); this.knife.up(); this.lay_(true); this.others(); this.idle = 0.6 }], ['Wipe clean', this.wipe], ...(this.wide ? [] : [[this.scrape ? 'Knife' : 'Scraper', this.other]]), ['Back', this.title]]); this.can() }
  /** The knife works by itself, or stops. */
  itself(on) { if (!!this.alone === on) return; if (this.alone) this.alone.stop(); this.alone = on ? new Loose(this) : null; this.calm = 0; this.idle = 9; if (this.free && this.state === 'mix') this.acts_() }
  start() {
    if (this.free) return this.loose()
    const c = (this.now = this.daily ? today() : this.ultra ? ultra(kept.u || 0, kept.salt) : next(kept.n, kept.salt)), l = []; this.pair = c.lights || ['day', 'day']; this.spent = this.clock = 0; this.shine(this.pair[0], true); if (this.table.room) for (const x of new Set(this.pair)) { this.table.room.has('palette', x, true); this.table.room.has('board', x) } if (kept.box && c.tubes === BOX && !c.lights) { c.fresh = BOX.slice(kept.box); delete kept.box; keep() } c.fresh.forEach((_, i) => kept.n && this.sound.welcome(0.9 + i * 0.28)); this.target = c.parts; this.mine = null; this.tint(); this.glass.clear(); this.lay(c.tubes, true, c.fresh); this.turn(1); this.first = !this.daily && !this.ultra && kept.n === 0; this.go('look')
    if (this.daily) l.push('The same one for everybody today.'); else if (this.first) l.push('Take your time. You can flip back to it whenever you like, but you will never see it next to your own.'); else if (c.lights) l.push(`You see it ${LIGHTS[c.lights[0]].said}, and you will mix it ${LIGHTS[c.lights[1]].said}.`); else if (c.first) l.push('From now on your whole box is on the table, for every color.'); else if (c.fresh.length) l.push(`New in your box: ${names(c.fresh)}.`)
    if (GLEAMS[c.kind] && (this.daily || c.fresh.some((k) => PIGMENTS[k].flake) || (c.kind === 'crazy' && !c.lights && kept.n < 28))) l.push(GLEAMS[c.kind] + (touch ? ' Move a finger over it.' : ' Move the mouse over it.')); this.say(this.daily ? 'Today’s color.' : 'Remember this color.', l.join(' '), [['Flip it over', this.mix, 'main']])
  }
  /** The palette is turned over. What has gone over its edge stays behind on the table; meanwhile the room grows dark and only the glass is lit, so nobody sees the two side by side; and in the dark a gap opens between them. */
  turn(to) { this.turning = { from: this.flip, to, t: 0 }; this.sound.whoosh(0.85); this.sound.hit('land', 0.10, { rate: 0.8, lp: 2600 }) }
  mix(there = false) {
    if (there !== true) { this.turn(0); if (this.pair[1] !== this.light) this.shine(this.pair[1], true) } this.go('mix'); this.ring.on = 0; const how = touch ? 'Tap a tube to take it. Stir with your finger.' : 'Click a tube to take it. Stir with the left button, scrape with the right.'
    this.say('Mix it.', this.first || (kept.n === 1 && !this.looks) ? how : this.clue(this.now) + (this.now.lights ? ` You saw it ${LIGHTS[this.pair[0]].said}.` : ''), [['Look at the color', this.peek], ['Spray it', this.pick, 'main'], ['Gather', this.collect], ['Slice off half', this.halve], ['Undo', this.undo], ['Wipe clean', this.wipe], ...(this.wide ? [] : [[this.scrape ? 'Knife' : 'Scraper', this.other]])]); this.can()
  }
  peek() { if (this.free) return this.itself(!this.alone); if (this.state !== 'mix') return; this.knife.up(); this.lay_(true); this.looks++; this.turn(1); if (this.pair[0] !== this.light) this.shine(this.pair[0], true); this.go('look'); this.say('Remember this color.', '', [['Flip it over', this.mix, 'main']]) }
/** Knife or scraper: one is in the hand, the other lies there. */
  other() { this.scrape = !this.scrape; this.sound.hit('tool', 0.34, { rate: this.scrape ? 0.85 : 1.05, pan: -0.4 }); this.sound.hit('edge', 0.10, { at: 0.06, pan: -0.3 }); const b = this.acts.Scraper || this.acts.Knife, l = this.scrape ? 'Knife' : 'Scraper'; if (b) { b.innerHTML = PICTURE[l] + `<span>${l}</span>`; b.setAttribute('aria-label', l) } }
  /** Where the other tool lies, beside the glass. */
  get rest() { const idle = (this.knife.down && !this.sweeps ? this.knife.tool.name === 'scraper' : this.scrape || !!this.sweeps) ? 'knife' : 'scraper', far = this.aim ? 0.35 : 0; return { idle, x: -6.72, y: idle === 'knife' ? -0.5 : -0.95, a: -PI / 2, scale: 0.52 * (1 + far * 0.12), lift: far } }
  aims([x, y]) { return this.wide && abs(x + 6.72) < 1.15 && y < 0.35 && y > -5.6 }
  undo() { this.hurry(); const l = this.done.pop(); if (!l) return; this.spent -= l.v; this.sound.hit('drop', 0.10, { rate: 1.5, lp: 3000 }); this.glass.undo(l.t.k, l.v); l.t.used -= l.v; this.can() }
  wipe() { this.wiping = 0; this.rub(); this.done = []; for (const t of this.tubes) t.jobs = [] }
  /** A cloth goes over the glass. */
  rub() { const S = this.sound; S.hit('cloth', 0.55, { pan: -0.4 }); S.hit('cloth', 0.45, { at: 0.20, pan: 0.2, rate: 1.1 }); S.hit('squeak', 0.16, { at: 0.12, pan: 0.1 }) }
  /** Which buttons make sense right now. */
  can() { if (this.state !== 'mix') return; const much = this.glass.on.reduce((a, b) => a + b, 0), set = (l, on) => { const b = this.acts[l]; if (b && b.disabled === on) b.disabled = !on }; set('Spray it', much > ENOUGH); set('Undo', this.done.length > 0); set('Wipe clean', much > 0.02); set('Gather', much > 0.05); set('Slice off half', much > 0.1) }
  /** The scraper goes round by itself and brings everything on the glass together in the middle. */
  collect() { if (this.state !== 'mix' || this.sweeps) return; this.lay_(true); const e = this.glass.rim - 0.15, y = [3.45, -3.45, 0]; this.sweeps = [...y.map((v) => [[-e, v], [-0.5, v]]), ...y.map((v) => [[e, v], [0.5, v]]), [[0, e], [0, 0.55]], [[0, -e], [0, -0.55]], [[-2.4, 0], [-0.6, 0]], [[2.4, 0], [0.6, 0]]]; this.knife.up() }
  /** Too much paint? The scraper cuts it in two, exactly down the middle, and shoves one half over the edge of the glass. */
  halve() {
    if (this.state !== 'mix' || this.sweeps) return; this.knife.up(); this.lay_(true); const g = this.glass; g.moved = max(g.moved, 30); g.next = 0; this.asked = g.weighed || 0; this.cut = { t: 0 }
  }
  halving(dt) {
    const c = this.cut, g = this.glass; c.t += dt; if (c.t < 0.5) g.tidy(exp(-dt * 14)); if (c.on || (g.weighed || 0) <= this.asked || c.t < 0.35) return
    const x = g.half(0.545), e = g.rim + 0.3; c.on = true; this.cut = null; this.done = []; this.sweeps = [...[0, 3.3, -3.3].map((y) => [[x - 0.16, y], [-e, y]]), ...[1.65, -1.65].map((y) => [[x - 0.7, y], [-e, y]]), ...[3.3, -3.3, 0].map((y) => [[-e + 1.6, y], [-e, y]])]                 // twice, for a little stays where two sweeps meet; and once more along the edge
   
  }
  collecting() {
    const { knife: k } = this; if (k.down) return; const s = this.sweeps.shift(); if (!s) { this.sweeps = null; k.tool = this.scrape ? SCRAPER : KNIFE; k.a = this.scrape ? 0.6 : -0.95; return }
    k.put(s[0], BROOM); k.a = abs(s[0][1] - s[1][1]) > abs(s[0][0] - s[1][0]) ? 0 : PI / 2; k.want = s[1]; k.up(true)
  }
  /** Which paint? A circle shows what will be taken, and only that. */
  pick() { if (this.state !== 'mix' || this.sweeps) return; this.knife.up(); this.lay_(true); this.go('pick'); const { glass: g, ring: r } = this; this.asked = g.weighed || 0; g.moved = max(g.moved, 30); g.next = 0; r.found = false; this.little = false; this.say('Which paint?', 'Put the circle on the pile you want to spray.' + (touch ? '' : ' Click to take it. The wheel makes the circle larger or smaller.'), [['Take this', this.load, 'main'], ['Back to mixing', () => this.mix(true)]]) }
  picking() {
    const { ring: r, glass: g } = this, in_ = () => g.inside(r.x, r.y, r.r).reduce((p, q) => p + q, 0); if (!r.found && (g.weighed || 0) > this.asked) { for (const q of [1.5, 2.2, 3.2]) { r.r = q; [r.x, r.y] = g.heap(q); if (in_() > ENOUGH) break } r.found = true }                 // it looks for the best pile by itself, and grows until there is enough in it
    r.on += ((r.found ? 1 : 0) - r.on) * 0.2; const b = this.acts['Take this'], much = in_() > ENOUGH; if (b && b.disabled === much) b.disabled = !much; r.much = much; const little = r.found && !much; if (little !== this.little) { this.little = little; this.hint() }
  }
  load() { const { ring: r, glass: g } = this; if (this.state !== 'pick' || !r.much) return; const s = g.inside(r.x, r.y, r.r); this.mine = Object.fromEntries(this.keys.map((k, i) => [k, s[i]]).filter(([k, v]) => k && v > 0)); this.go('load'); this.say('', ''); if (this.light !== this.pair[0]) this.shine(this.pair[0], true); const b = this.brush; Object.assign(this.card, { wet: 1, cover: 1, off: 0 }); this.tint(); this.card.clean(); Object.assign(b, { on: 1, full: 0, x: 8, y: 8, a: 0.5 }) }
  loading(dt) {
    const { glass, brush: b, s } = this
    const r = this.ring; r.on *= 1 - dt * 3; b.want = [r.x + 0.75, r.y + 0.7]; if (s > 0.35 && s < 1.6) { glass.suck(r.x, r.y, r.r, dt * 2.6, dt * 7, s > 0.65 ? exp(-dt * 6.5) : 1); b.full = ease((s - 0.5) / 1.0); b.sway = 1 - ease(s / 1.6) }
    if (s >= 1.6) { r.on = 0; this.travel('board'); this.go('spray'); this.say('Spray it on.', this.first ? 'The color is under the paper. Cover the bare half with yours.' : '', []) }
  }
  spraying(dt) {
    const { card, brush: b } = this; if (this.auto !== undefined) { this.auto += dt / 1.5; const n = 7, i = min(0.9999, this.auto) * n, r = Math.floor(i), f = i - r; this.mist = [(r % 2 ? 1 - f : f) * (CARD.a / 2 + 0.2), (CARD.b / 2 - 0.1) * (1 - (2 * r) / (n - 1))]; if (this.auto >= 1) { this.auto = card.filled > 0.975 ? undefined : 0; if (this.auto === undefined) this.mist = null } }                 // it goes over it again until all of it is covered
    const m = this.mist; b.press += ((m ? 1 : 0) - b.press) * (1 - exp(-dt * 18)); if (m) { const l = this.lastMist || m; card.spray(l, m, dt * 13, 1.3); this.lastMist = m; b.full = max(0.12, b.full - dt * 0.05); const { a } = this.cardAt; b.want = [this.cardAt.x + m[0] * cos(a) - m[1] * sin(a), this.cardAt.y + m[0] * sin(a) + m[1] * cos(a)] } else this.lastMist = null
    if (card.filled > 0.975 && !m) { this.go('peel'); this.say('Pull off the paper.', this.first ? 'Take the tape and pull it along the seam.' : '', [['Pull it off', () => (this.pulling = true), 'main']]); b.want = this.wide ? [BOARD + 11, 9] : [BOARD + 9, 8] }
  }
  peeling(dt) {
    const { card } = this; card.wet = max(0, card.wet - dt * 0.4); if (this.pulling === true) card.off = min(1, card.off + dt / 1.25); else if (!this.pull && card.off < 0.45) card.off = max(0, card.off - dt * 1.5); else if (!this.pull) this.pulling = true
    if (card.off >= 1) { card.cover = 0; this.pulling = false; this.pull = null; this.seam() }
  }
  seam() {
    const d = (this.result = apart(this.target, this.mine, this.pair[0])), v = verdict(d), board = [this.daily ? -1 : this.ultra ? -2 : kept.n, +d.all.toFixed(2), this.looks + 1, shade(this.target), shade(this.mine), Math.round(this.clock), +this.spent.toFixed(2)]; this.go('seam'); this.say('', '')
    this.count = tally(board, kept.seams); kept.seams.push(board); kept.seams = kept.seams.slice(-300); if (this.daily) kept.today = [day(), board[1]]; else if (this.ultra) kept.u = (kept.u || 0) + 1; else kept.n++; keep(); this.told = [v.head, [v.steps.replace(/\.$/, this.now.lights ? ` ${LIGHTS[this.pair[0]].said}.` : '.'), v.say, this.first ? 'One step is the smallest difference an eye can see.' : '', this.count.said, this.looks ? `You looked ${this.looks + 1} times.` : 'From a single look.'].filter(Boolean).join(' ')]
    this.soon.in('chord', still ? 50 : 900, () => { if (this.state !== 'seam') return; this.sound.seam(d.all); if (this.count.best) this.sound.better(1.5) }); this.soon.in('verdict', still ? 200 : 1500, () => this.tell())
  }
  /** What has come of it, and how to go on. same: it has been said before. */
  tell(same = false) { if (this.state !== 'seam') return; this.say(...this.told, this.after()); this.soon.in('recipes', 230, () => this.state === 'seam' && this.recipes(same)) }
  after() { return [['Next color', () => this.round(this.ultra ? 'ultra' : false), 'main'], ...(this.table.room ? [['On real things', this.real]] : []), ['Same one again', this.again]] }
  // ---------------------------------------------------------------- the two colors on real things
  real() { if (!this.told || this.state !== 'seam') return; this.go('things'); this.split = null; this.thing = THINGS[kept.thing] ? kept.thing : 'car'; this.dawn = 0; this.see_(this.thing); this.sound.whoosh(0.5, 0.06) }
  /** Shows one of them. */
  see_(name) {
    if (this.thing !== name || this.split === null) this.dawn = min(this.dawn, 0.12); this.thing = kept.thing = name; keep(); const { room } = this.table, rect = this.things.fit(name, innerWidth, innerHeight, this.top); this.split = rect[0] + rect[2] * THINGS[name].at[0]; this.things.keep(name); this.things.has(name, this.light, room); if (!touch) for (const l of Object.keys(LIGHTS)) this.things.has(name, l, room)
    this.say(THINGS[name].on, 'Drag the line: left of it is the color you were after, right of it is yours.', [['Next color', () => this.round(this.ultra ? 'ultra' : false), 'main'], ['Back to the board', this.board]]); this.soon.in('recipes', 230, () => { if (this.state !== 'things') return; $('lights').hidden = $('picks').hidden = false; for (const b of $('picks').children) b.setAttribute('aria-pressed', b.dataset.thing === name) })
  }
  board() { this.go('seam'); this.s = 99; this.dawn = 0.1; this.tell(true) }
  /** Where a picture begins on a phone: under the words. */
  get top() { return this.wide ? 0 : 2.75 * this.unit }
  again() { if (this.ultra) kept.u = max(0, kept.u - 1); else if (!this.daily) kept.n = max(0, kept.n - 1); keep(); this.round(this.ultra ? 'ultra' : this.daily) }
  recipes(same = false) {
    const M = $('mix'), of = (k) => (PIGMENTS[k].flake ? `linear-gradient(115deg, ${seen(look({ [k]: 1 })).map((c) => hex(c)).join(', ')})` : shade({ [k]: 1 })), bar = (name, parts, names = true) => `<div><span class="of">${name}</span><div class="bar">${recipe(parts).map((r) => `<i style="flex:${r.share.toFixed(4)};background:${of(r.key)}" title="${r.name}"></i>`).join('')}</div>${names ? `<span class="names">${recipe(parts).filter((r) => r.share > 0.02).map((r) => r.name).join(', ')}</span>` : ''}</div>`
    $('lights').hidden = false; if (this.table.room) { if (!touch) for (const l of Object.keys(LIGHTS)) this.table.room.has('board', l); this.things.ready(); if (!touch) this.things.has(THINGS[kept.thing] ? kept.thing : 'car', this.pair[0], this.table.room) } if (!same) this.shine(this.pair[0], true); $('tally').innerHTML = this.numbers(this.count.l, 'usually '); $('tally').hidden = false; M.innerHTML = bar('What it was mixed from', this.target) + bar('Yours', this.mine, recipe(this.mine).filter((r) => r.share > 0.02).map((r) => r.key).sort().join() !== Object.keys(this.target).sort().join()); M.hidden = false
  }
  /** Switches the light over the finished board. What the two colors look like in it is worked out anew from all their bands, so a match can hold there or come apart. */
  shine(to, still_ = false) {
    if (this.light !== to) { this.lit = { from: this.light, to, t: 0 }; if (still_) this.sound.light(to) } this.light = to; document.body.dataset.light = to; for (const b of $('lights').children) b.setAttribute('aria-pressed', b.dataset.light === to); if (still_) return
    this.sound.light(to); if (this.state !== 'seam') return; const n = apartIn(to, this.target, this.mine), day = this.result.all, w = to === this.pair[0] ? null : lit(LIGHTS[to].said, day, n, LIGHTS[this.pair[0]].said); $('big').textContent = w ? w.head : this.told[0]; $('small').textContent = w ? w.small : this.told[1]; this.soon.in('chord', to === 'tube' ? 1250 : 750, () => this.state === 'seam' && this.sound.seam(n))
  }
  shining(dt) {
    const k = this.lit, { table: T } = this, room = T.room; let lights = null; this.dawn = min(1, this.dawn + dt / (still ? 0.01 : 1.4)); if (k && !(k.t === 0 && room && !(this.state === 'things' ? this.things.has(this.thing, k.to, room) : room.has(this.place || 'palette', k.to)) && (k.wait = (k.wait || 0) + dt) < 4)) k.t = min(1, k.t + dt / (still ? 0.01 : LASTS[k.to]))
    const flame = this.light === 'candle' && !still, n = flame ? 0.5 + 0.5 * sin(this.t * 7.3 + 2 * sin(this.t * 2.1)) * sin(this.t * 3.1 + 1) : 0.5, bright = ease(this.dawn) * (flame ? 1 - 0.09 * n - 0.05 * sin(this.t * 11.3) * sin(this.t * 1.7) : 1); T.flame += (n - T.flame) * 0.25; if (k) { lights = [[k.from, GOES(k.t), LIGHTS[k.from].rgb], [k.to, COMES[k.to](k.t), LIGHTS[k.to].rgb]].filter((l) => l[1] > 0.001); if (k.t >= 1) this.lit = null }
    const key = [this.light, bright.toFixed(3), this.place, !!k].join(); if (key === this.shone && !k) return; this.shone = key; T.lit(lights?.length ? lights : [[this.light, 1, LIGHTS[this.light].rgb]], this.place || 'palette', bright); if (k || this.seen_ !== this.light) { this.seen_ = this.light; this.tint() }
  }
  // ---------------------------------------------------------------- the sound panel
  /** It is only sent for when somebody opens it. */
  async mixer(on) { if (on && !this.panel) { const { Panel } = await import('./ui/mixer.js'), g = this, s = { get muted() { return !!kept.mute }, mute: (m) => g.silence(m), get aloud() { return !!kept.aloud }, loudly: (on) => g.aloud(on) }; this.kept = kept; this.panel ||= new Panel(this, s, keep) } this.panel?.show(on) }
  silence(m) { kept.mute = m; this.sound.mute(m); this.labels(); keep(); this.panel?.told() }
  /** Should the sound have stopped, the button says so, and the touch on it is what brings it back. */
  labels() { const S = $('snd'), stopped = !kept.mute && ['stopped', 'refused'].includes(this.sound.keeper.state), t = kept.mute ? 'Sound is off' : stopped ? 'Sound stopped' : 'Sound'; if (S.textContent !== t) S.textContent = t }
  /** Also when the device is set to silent, or not. */
  aloud(on) { kept.aloud = on ? 1 : undefined; keep(); this.sound.keeper.loudly(on) }
  /** So many points at the bottom are covered by it. Held upright, the glass moves up until one sees all of it, so that one can stir while one mixes. */
  covered(points) { this.sheet = points; if (this.wide) return; const from = { ...this.cam }; this.w = 0; this.layout(); this.cam = from; this.trip = { from, t: 0 } }
  /** How one of the things sounds that are not at hand just now. */
  sample(k) { const S = this.sound; if (k === 'tubes') { S.hit('drop', 0.24); S.hit('squirt', 0.36, { at: 0.16, lp: 4200 }) } else if (k === 'cloth') this.rub(); else if (k === 'flip') { S.whoosh(0.85); S.hit('land', 0.46, { rate: 0.64, at: 0.8 }) } else if (k === 'notes') S.seam(2.4); else if (k === 'buttons') S.hit('switch', 0.4); else this.ghost = { of: k, until: this.t + 1.1 } }
  /** What the colors look like in the light that is on: the one on the back of the palette, those on the board, the one in the cup. */
  tint() { const { see } = this.table; if (this.target) this.table.back = look(this.target, see); if (this.mine) { this.card.here = look(this.target, see); this.card.yours = look(this.mine, see) } }
  /** The room is there: the table is walnut now, and it grows light. */
  furnish(room) { this.table.room = room; this.table.wood = 0.045; document.body.classList.remove('plain'); document.body.classList.add('room'); this.dawn = 0; this.shone = ''; room.has('palette', 'day', true); setTimeout(() => room.has('board', 'day'), 1500) }
  // ---------------------------------------------------------------- hands
  hands() {
    const { knife } = this
    canvas.addEventListener('pointermove', (e) => {
      this.to = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]; const p = this.view(e); this.last = p; this.finger = e.pointerType === 'touch'; if (this.state === 'things') { if (this.sliding) this.split = max(8, min(innerWidth - 8, e.clientX)); canvas.style.cursor = 'ew-resize'; return }
      if (this.tube && !this.inHand && hypot(p[0] - this.from[0], p[1] - this.from[1]) > 0.7) { this.tube.let(); this.inHand = this.tube; this.dragged = true } if (this.inHand) { if (this.inHand.pressed) for (const c of e.getCoalescedEvents?.() || []) this.inHand.hold(this.nozzle(this.view(c))); this.inHand.hold(this.nozzle(p)) } else if (this.tube) { /* it is only being pressed where it lies */ } else if (this.state === 'spray' && this.auto === undefined) { const q = this.tip(e); if (this.mist) this.mist = q; else this.brush.want = this.lift_(e) } else if (this.state === 'pick') { if (e.pointerType !== 'touch' || e.buttons) { this.ring.x = max(-5.2, min(5.2, p[0])); this.ring.y = max(-5.2, min(5.2, p[1])); this.ring.found = true } } else if (this.pull) this.card.off = max(0, min(1, this.pull.off + (this.pull.b - this.onBoard(p)[1]) / (CARD.b * 1.05)))
      else if (this.hot()) { if (knife.down) for (const c of e.getCoalescedEvents?.() || []) knife.want = this.view(c); knife.want = p }
      if (!touch) canvas.style.cursor = this.cursor(p)
    })
    const S = $('snd'); this.labels(); S.setAttribute('aria-expanded', false); S.onclick = () => { S.blur(); this.mixer(true) }
    for (const k of ['pointerdown', 'pointermove', 'keydown']) addEventListener(k, () => (this.calm = 0), true); for (const k of ['pointerdown', 'pointerup', 'keydown']) addEventListener(k, () => this.soon.look(), true)
    canvas.addEventListener('pointerdown', (e) => {
      this.hands_ = true; this.alone?.pause(); this.idle = 0
      const p = this.view(e); this.last = p; this.finger = e.pointerType === 'touch'; try { canvas.setPointerCapture(e.pointerId) } catch {}
      if (this.demo) { this.demo = 0; knife.up(); this.lay_() }
      if (this.state === 'spray' && this.auto === undefined) return void (this.mist = this.tip(e))
      if (this.state === 'pick') { if (max(abs(p[0]), abs(p[1])) < 5.6) { this.ring.x = p[0]; this.ring.y = p[1]; this.ring.found = true; this.picking(); if (e.pointerType !== 'touch') this.load() } return }
      if (this.state === 'things') { this.sliding = true; this.split = max(8, min(innerWidth - 8, e.clientX)); return }
      if (this.state === 'peel') return void (this.pull = { b: this.onBoard(p)[1], off: this.card.off, t: this.t })
      if (!this.hot()) return
      const t = e.button !== 2 && this.under(p), h = this.inHand
      if (h && e.button !== 2) { if (this.onGlass(p)) { h.hold(p); h.squeeze(); return } this.lay_(); if (!t || t === h) return } else if (h) this.lay_()
      if (this.aims(p) && e.button !== 2) return this.other()
      if (t) { this.tube = t; this.from = p; this.dragged = false; this.pressing = this.t; this.since = e.timeStamp; return }
      if (max(abs(p[0]), abs(p[1])) < 6.4) knife.put(p, e.button === 2 || this.scrape ? SCRAPER : KNIFE)
    })
    for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => {
      this.hands_ = false
      this.sliding = false; const t = this.tube, h = this.inHand
      if (h && this.dragged) { if (!h.pressed && e.timeStamp - this.since < 300) this.take(h); else { if (!h.pressed && this.onGlass(h.hand)) h.squeeze(); this.lay_() } }                 // a quick one is a click, only that the hand was on its way already; otherwise it was carried here, and gives here
      else if (h) h.let(); else if (t) { if (t.jobs.some((j) => j.gave)) { t.let(); this.tube = null } else { t.jobs = []; this.take(t) } } else if (this.pull) { if (this.t - this.pull.t < 0.25 && abs(this.card.off - this.pull.off) < 0.03) this.pulling = true; this.pull = null } else if (this.mist) this.mist = null; else knife.up()
    })
    canvas.addEventListener('wheel', (e) => { if (this.state === 'pick') this.ring.r = max(0.6, min(3.2, this.ring.r * exp(-e.deltaY * 0.0011))) }, { passive: true })
    for (const [k, l] of Object.entries(LIGHTS)) { const b = document.createElement('button'); b.textContent = l.name; b.dataset.light = k; b.onclick = () => { b.blur(); this.shine(k) }; $('lights').append(b) }
    for (const [k, t] of Object.entries(THINGS)) { const b = document.createElement('button'); b.textContent = t.name; b.dataset.thing = k; b.onclick = () => { b.blur(); this.sound.hit('switch', 0.13, { rate: 1.9, lp: 3800, long: 0.05 }); this.see_(k) }; $('picks').append(b) }
    addEventListener('contextmenu', (e) => e.preventDefault())
    addEventListener('keydown', (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; const main = document.querySelector('button.main:not(:disabled)'), n = '123456789'.indexOf(e.key)
      if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); if (this.state === 'mix') this.peek(); else if (this.state === 'look') this.mix(); else if (this.state === 'spray') this.auto ??= 0; else main?.click() } else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') { if (this.state === 'spray') this.auto ??= 0; else main?.click() } else if (n >= 0 && this.hot() && this.tubes[n]) { if (this.inHand) this.lay_(); this.tubes[n].squeeze() } else if (e.key.startsWith('Arrow') && this.state === 'things') { e.preventDefault(); const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0; this.split = max(8, min(innerWidth - 8, this.split + d * innerWidth * 0.03)) } else if (e.key.startsWith('Arrow') && this.hot()) { e.preventDefault(); this.choose(e.key) } else if (e.key === 'c' && this.hot() && this.tubes[this.sel]) { if (this.inHand) this.lay_(); this.tubes[this.sel].squeeze() } else if (e.key === 'x' && this.hot() && !knife.down) this.stirs = 0; else if (e.key === 'z') this.undo(); else if (e.key === 's' && this.hot()) this.other(); else if (e.key === 'm') this.silence(!kept.mute); else if (e.key === 'Escape') this.lay_(); else if (e.key === 'l' && !$('lights').hidden) { const k = Object.keys(LIGHTS); this.shine(k[(k.indexOf(this.light) + 1) % k.length]) }
    })
    addEventListener('keyup', (e) => { if (e.key === 'x' && this.stirs !== undefined) { this.stirs = undefined; knife.up() } const t = this.tubes[e.key === 'c' ? this.sel : '123456789'.indexOf(e.key)]; if (t?.pressed && t !== this.inHand) t.let() })
  }
  /** For hands without a mouse: the arrow keys go from tube to tube. */
  choose(key) { const n = this.tubes.length, i = this.sel, on = this.wide ? 'ArrowDown' : 'ArrowRight', back = this.wide ? 'ArrowUp' : 'ArrowLeft', step = key === on ? 1 : key === back ? -1 : 0; this.sel = i < 0 ? 0 : step || !this.box ? (i + (step || (key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1)) + n) % n : i < 12 ? min(n - 1, i + 12) : min(11, i - 12); this.sound.hit('switch', 0.10, { rate: 2.1, long: 0.04 }); this.hint() }
  hot() { return (this.state === 'mix' || this.state === 'title') && this.flip < 0.02 && !this.demo && !this.sweeps && !this.cut }
  onGlass([x, y]) { return max(abs(x), abs(y)) < this.glass.rim }
  /** Where the nozzle belongs: where the hand points; only under a finger that carries it, a little further up, where one can see it. */
  nozzle(p) { return this.finger && this.dragged ? [p[0] - 0.2, p[1] + 1.3] : p }
  tip(e) { const p = this.view(e); return this.onBoard(e.pointerType === 'touch' ? [p[0] - 0.6, p[1] + 1.1] : p) }
  lift_(e) { const p = this.view(e); return e.pointerType === 'touch' ? [p[0] - 0.6, p[1] + 1.1] : p }
  under([x, y]) { return this.tubes.find((t) => { const u = x - t.home.x, v = y - t.home.y, c = cos(t.home.a), s = sin(t.home.a), a = (u * c + v * s) / t.size, b = (-u * s + v * c) / t.size; return a > -0.6 && a < 7.1 && abs(b) < 1.28 }) }
  cursor(p) { return this.state === 'spray' || this.state === 'pick' ? 'none' : this.state === 'peel' ? (this.pull ? 'grabbing' : 'grab') : !this.hot() ? 'default' : this.inHand ? 'none' : this.tube ? 'grabbing' : this.under(p) || this.aims(p) ? 'grab' : max(abs(p[0]), abs(p[1])) < 5.9 ? 'none' : 'default' }
  // ---------------------------------------------------------------- what one hears
  hear(dt) {
    const { sound: S, blend: X, knife: k, card, glass: g } = this; X.step(dt); if (X.more) S.wants = true; if (!S.whole) S.load(); if (!S.ready) return; if (X.around !== S.around) S.head(X.around); const W = (this.cam.z * this.w) / this.h, pan = (x) => max(-0.7, min(0.7, ((x - this.cam.x) / W) * 1.3)), go_ = this.t * 2.1
    // nobody stirs, but somebody is mixing sounds: then a hand goes round that is not there, or one would hear nothing of it
    const G = !k.down && this.ghost?.until > this.t ? this.ghost.of : '', at = G ? [3.4 * cos(go_), 3.2 * sin(go_ * 0.93)] : k.at, v = k.down ? k.speed : ['blade', 'paint', 'all'].includes(G) ? 14 + 9 * sin(go_ * 1.7) : 0, sc = k.tool.name === 'scraper', on = !!G || (at && max(abs(at[0]), abs(at[1])) < g.rim + 0.2), p = G ? at[0] * 0.12 : at ? pan(at[0]) : 0, go = min(1, v / 45)
    if (k.down && (this.felt = (this.felt || 0) + 1) % 3 === 0) this.depth = g.inside(k.at[0], k.at[1], 0.9).reduce((a, b) => a + b, 0) / 2.5; const wet = G ? { blade: 0.45, all: 0.75 }[G] ?? 0.95 : min(1, (this.depth || 0) / 0.05)                 // how thick the paint lies under the blade
    if (at && (k.down || G)) S.place(at[0] / 5.2, at[1] / 5.2)
    // steel meets glass: a small ting, clear where the glass is bare, dull where the paint lies thick. Where the blade comes down and goes up, at the edge of the glass, and now and then where a stroke turns sharply and there is hardly any paint between them. Of several kinds one takes its turn, the louder ones more often
    const kinds = X.on('glass'), ting = (much, o = {}) => {
      if (!kinds.length) return; let r = Math.random() * kinds.reduce((s, [, f]) => s + f, 0), i = 0; while (i < kinds.length - 1 && (r -= kinds[i][1]) > 0) i++; const [n, f] = kinds[i], how = { pan: p, wet: 0.85, rate: (sc ? 0.9 : 1) * (0.98 + 0.04 * Math.random()), lp: 3000 + 9000 * (1 - wet) ** 2, hand: true, ...o }
      if (n === 'key') S.note([293.66, 329.63, 369.99, 440, 493.88, 587.33][Math.floor(Math.random() * 6)], much * f * 0.9, 0, p, 'key', { hand: true }); else S.hit(n, much * f * (EVEN[n] ?? 1), how)
    }
    if ((G === 'glass' && this.t - (this.turned || 0) > 0.6) || (G === 'all' && this.t - (this.turned || 0) > (this.pause_ ?? 1.5))) { this.turned = this.t; this.pause_ = 2.5 + 3.5 * Math.random(); ting(G === 'all' ? 0.11 : 0.17, { lp: 9000 }) }
    const over = k.down && k.at && max(abs(k.at[0]), abs(k.at[1])) > g.rim - 0.12
    if (k.down !== this.held_ && !this.demo) k.down ? ting(0.074 + 0.147 * (1 - wet)) : ting(0.03 + 0.051 * (1 - wet), { rate: 1.12 }); else if (k.down && over !== this.over_ && v > 4) ting(0.103 + 0.103 * min(1, v / 40), { rate: 0.9 }); this.held_ = k.down; this.over_ = over
    if (k.down && k.at) { const a = (this.at_ ||= [...k.at]), dx = k.at[0] - a[0], dy = k.at[1] - a[1], l = hypot(dx, dy); if (l > 0.12) { const w = this.way_; if (w && w[0] * dx + w[1] * dy < -0.3 * l && v > 9 && wet < 0.6 && this.t - (this.turned || 0) > (this.pause_ ?? 0.5)) { this.turned = this.t; this.pause_ = 0.5 + 1.4 * Math.random(); ting(0.035 + 0.05 * go, { long: 0.14 }) } this.way_ = [dx / l, dy / l]; this.at_ = [...k.at] } } else this.at_ = this.way_ = null
    // tubes: a press begins with a small sound, and as long as it goes on there is more of it now and then
    let give = 0; for (const t of this.tubes) { if (t.flows) { give = 1; if (!t.sings) { t.sings = 0.001; S.hit('drop', 0.24, { pan: pan(t.at.x), rate: 1 + 0.2 * Math.random() }) } else if ((t.sings += dt) > (t.again || 0.16)) { S.hit('squirt', 0.30 + 0.1 * Math.random(), { pan: pan(t.at.x), rate: 0.85 + 0.25 * Math.random(), lp: 4200 }); t.again = t.sings + 0.34 + 0.3 * Math.random() } } else { t.sings = 0; t.again = 0 } if (t.high && t.lift < 0.06) { t.high = false; S.hit('foil', 0.09, { rate: 0.8, lp: 3000, pan: 0.4 }); S.thud(0.12, 128, 0.07) } else if (t.lift > 0.4) t.high = true }
    // the paint, thick and soft, and under it the blade that slides on the glass: muffled where the paint is thick, clear where the glass is bare
    const load = this.state === 'load' && this.s > 0.35 && this.s < 1.5, slides = on ? go ** 0.8 * (sc ? 0.8 : 0.56) * (1 - 0.30 * wet) * (this.sweeps ? 0.6 : 1) : 0, spreads = wet * (0.04 * min(1, v / 2) + 0.46 * go ** 0.75)
    S.weave([...ALL.blade.map((n) => [n === 'glide' ? 'blade' : n, slides * X.of(n) * (EVEN[n] ?? 1), 3400 + 7000 * go - wet * (500 + 1800 * go), (sc ? 0.76 : 0.96) + 0.24 * go]), ...ALL.paint.map((n) => [n === 'lotion' ? 'paint' : n, spreads * X.of(n) * (EVEN[n] ?? 1), 1400 + 3600 * go, 0.8 + 0.34 * go])], { pan: p })
    S.bed('paint', load ? 0.035 * X.of('spray') : give * 0.014 * X.of('tubes'), { as: 'flows', rate: load ? 1.5 : 0.62, pan: load ? pan(this.ring.x) : p, lp: load ? 5000 : 1300 })
    S.bed('spray', this.mist || G === 'spray' ? 0.40 : 0, { pan: this.brush.on ? pan(this.brush.x) : 0, lp: 9500 })
    const pull = max(0, card.off - (this.was || 0)) / max(dt, 1e-3); this.was = card.off; S.bed('tape', this.state === 'peel' ? min(0.85, pull * 1.15) : G === 'tape' ? 0.6 : 0, { at: G === 'tape' ? (this.t * 0.8) % 1 : card.off, rate: 0.9 + min(1, pull) * 0.25, grain: 0.09 })
    // the room itself, very softly: birds outside by day, the tube hums, the candle crackles
    const L = this.light, calm = (this.lit ? 0 : 1) * X.of('light'), quiet = 1 - 0.6 * (this.table.spot || 0); S.bed('birds', L === 'day' && this.table.room ? 0.055 * calm * quiet : 0, { grain: 2.4, wet: 1.4, pan: -0.5, at: (this.t % 40) / 40 }); S.bed('hum', L === 'tube' ? 0.050 * calm : 0, { grain: 0.8, wet: 0.2 }); S.bed('crackle', L === 'candle' ? 0.10 * calm : 0, { grain: 0.7, pan: 0.5 })
    // and what else somebody has asked for
    for (const n of ALL.room) if (EVEN[n]) S.bed(n, X.of(n) * 0.10 * EVEN[n], { grain: 2.4, wet: 0.25, lp: 16000, pan: n === 'fire' ? 0.35 : n === 'purr' ? -0.3 : 0 })
    if (X.of('clock') && (this.ticks = (this.ticks || 0) + dt) > 1) { this.ticks %= 1; this.tock = ((this.tock || 0) + 1) % 4; S.hit('tick' + this.tock, X.of('clock') * 0.045 * EVEN.tick, { pan: 0.45, wet: 0.9 }) }
  }
  // ---------------------------------------------------------------- one moment
  /** Something has gone wrong that must not stop the game: it is written down once, and told to whoever is looking for faults. */
  trouble(where, e) { if (this.odd) return; this.odd = `${where}: ${e?.message || e}`.slice(0, 120); globalThis.reportError?.(e) }
  /** How it fares on this very device, for whoever has to find a fault there with nothing but a photo of the screen. */
  fared() { const { log, pace, soon, odd, sound: S } = this; return [`${innerWidth} by ${innerHeight} at ${devicePixelRatio}, ${system()}${navigator.standalone || matchMedia('(display-mode: standalone)').matches ? ', on the Home Screen' : ''}`, `sound ${S.keeper.told}${S.kit ? '' : ', no recordings'}${S.odd ? ', ' + S.odd : ''}`, pace?.told, `words ${soon.late} ms late, pictures stopped ${log?.e.halts || 0} times`, odd, told()[0]].filter(Boolean) }
  /** Nobody is ever left without a way to go on: where the game waits for somebody, there has to be a button. */
  stranded(dt) {
    const waits = ['title', 'look', 'mix', 'pick', 'seam', 'things'].includes(this.state) && !$('acts').firstChild; this.lone = waits ? (this.lone || 0) + (this.passed || dt) : 0; if (this.lone < 4) return
    this.lone = 0; this.odd ||= `no button in ${this.state}`; if (this.state === 'seam' && Array.isArray(this.told)) this.tell(); else this.title()
  }
  frame(dt) {
    this.layout(); this.t += dt; this.s += dt; this.soon.look(); this.stranded(dt); const { knife, table, glass, card, brush: b, cam } = this
    if (this.demo) this.play()
    if (this.alone) { if (this.hands_ || this.inHand) this.idle = 0; else if ((this.idle += dt) > 2.2 || this.alone.now) this.alone.step(dt); this.calm = (this.calm || 0) + dt } { const c = !!this.alone && this.calm > 6 && !this.panel?.open; if (c !== this.calm_) { this.calm_ = c; document.body.classList.toggle('calm', c) } }
    if (this.stirs !== undefined) { const a = (this.stirs += dt * 6.5), r = 0.55 + 1.85 * abs(sin(a * 0.137)), p = [r * cos(a), r * sin(a)]; if (!knife.down) knife.put(p, this.scrape ? SCRAPER : KNIFE); else knife.want = p }                 // for hands without a mouse: as long as the key is held, it stirs
    if (this.trip) { const k = this.trip, to = this.at[this.place]; k.t += dt / (still ? 0.01 : 1.0); const e = ease(k.t); for (const i of ['x', 'y', 'z']) cam[i] = k.from[i] + (to[i] - k.from[i]) * e; if (k.t >= 1) this.trip = null }
    if (this.turning) { const k = this.turning; k.t += dt / (still ? 0.01 : 0.85); { const was = this.flip; this.flip = k.from + (k.to - k.from) * ease(k.t); if (was < 0.5 && this.flip >= 0.5 && this.glass.tear()) this.glass.tidy(0, 0.2) } if (k.t >= 1) { this.turning = null; this.sound.hit('land', 0.46, { rate: 0.64 }); this.sound.thud(0.42, 64, 0.2) } }
    if (this.state === 'look' || this.state === 'mix' || this.state === 'pick') this.clock += this.passed || dt; if (this.state === 'clear') { if (this.wiped < 1) { this.wiped = min(1, this.wiped + dt * 2.2); glass.wipe(-8 + this.wiped * 16, 0, 0.96, -0.28) } else if (!this.trip) this.start() }
    if (this.wiping !== undefined) { this.wiping += dt * 2.2; glass.wipe(-8 + this.wiping * 16, 0, 0.96, -0.28); if (this.wiping >= 1) { this.wiping = undefined; glass.clear(); this.after?.(); this.after = null; for (const t of this.tubes) t.used = 0 } }
    this.shining(dt); if (this.cut) this.halving(dt); if (this.sweeps) this.collecting(); if (this.state === 'load') this.loading(dt); else if (this.state === 'pick') this.picking(); else if (this.state === 'spray' && !this.trip) this.spraying(dt); else if (this.state === 'peel') this.peeling(dt); else if (this.state === 'mix' && (this.tick = (this.tick || 0) + 1) % 10 === 0) this.can()
    if (this.tube && !this.inHand && !this.tube.pressed && this.t - this.pressing > 0.3) this.tube.squeeze()                    // held where it lies, it goes to its own spot and gives
    { const l = this.last || [0, 0], w = this.seen || l; this.rush += (hypot(l[0] - w[0], l[1] - w[1]) / max(dt, 1e-3) - this.rush) * (1 - exp(-dt * 20)); this.seen = l }
    if (this.dragged && this.inHand && !this.inHand.pressed && this.t - this.pressing > 0.3 && this.rush < 5 && this.onGlass(this.inHand.hand)) this.inHand.squeeze()                 // carried with the button down, it gives as soon as the hand slows down
    for (const t of this.tubes) { const v = t.step(dt); if (v && this.state === 'mix') (this.done.push({ t, v }), (this.spent += v)) }
    { const o = this.last && !this.tube && !this.inHand && this.hot() ? this.under(this.last) || null : null; this.aim = !!(this.last && this.hot() && !this.tube && !this.inHand && this.aims(this.last)); if (o !== this.hover) { this.hover = o; if (this.box) this.hint() } if (this.noted && this.t > this.noted.until) { this.noted = null; this.hint() } }
    if (!touch && this.inHand) { const t = this.inHand, c = t.jobs.length && !t.pressed ? 'crosshair' : 'none'; if (canvas.style.cursor !== c) canvas.style.cursor = c }                 // busy somewhere else, it cannot show where the hand is
    knife.step(dt); glass.settle(this.t); try { this.hear(dt) } catch (e) { this.trouble('hear', e) }
    if (b.on) { const w = b.want || [b.x, b.y], e = 1 - exp(-dt * (this.mist ? 26 : 9)), dx = (w[0] - b.x) * e; b.x += dx; b.y += (w[1] - b.y) * e; b.sway += (max(-1, min(1, dx * 6)) - b.sway) * 0.1; b.lift += ((this.mist ? 0.55 : 0.8) - b.lift) * e }
    const sweep = this.state === 'seam' && !still ? 0.75 * sin(min(this.s, 7) * 1.5) * (1 - ease((this.s - 4) / 3)) : 0; for (const i of [0, 1]) this.lean[i] += (this.to[i] * 0.5 + 0.1 * sin(this.t * (0.23 + 0.11 * i)) + (i ? 0.3 : 1) * sweep - this.lean[i]) * (1 - exp(-dt * 3.5)); table.lean = [this.lean[0], -this.lean[1]]
    const W = (cam.z * this.w) / this.h; table.view = [cam.x, cam.y, W, cam.z]; table.flip = this.flip; table.places = [...(cam.x - W / 2 < 26 ? ['palette'] : []), ...(cam.x + W / 2 > 22 ? ['board'] : [])]
    { const on = this.state === 'things', D = $('line'); if (on && !this.lit && !this.things.has(this.thing, this.light, table.room)) this.dawn = min(this.dawn, 0.05); if (D.hidden === on) D.hidden = !on; if (on) { D.style.transform = `translateX(${this.split}px)`; const r = this.things.fit(this.thing, innerWidth, innerHeight, this.top); D.style.top = max(0, r[1]) + 'px'; D.style.height = min(innerHeight, r[1] + r[3]) - max(0, r[1]) + 'px'; table.t += dt; this.things.draw(canvas, table, { thing: this.thing, split: this.split, here: this.card.here, yours: this.card.yours, lights: table.lights, bright: ease(this.dawn), top: this.top }); return } }
    table.draw(glass, dt, (T) => {
      if (cam.x + W / 2 > BOARD - 11 && this.mine) card.draw(T, this.cardAt)
      if (cam.x - W / 2 < 16) {
        if (this.wide) { const q = this.rest; if (q.idle === 'knife') T.knife(q, glass, {}); else T.scraper(q, {}) }
        this.tubes.forEach((t, i) => { if (!t.away && t.lift < 0.3) T.tube(i, { ...t.at, scale: t.scale, lift: t.lift }, { full: t.full, press: t.press, look: this.hover === t || this.sel === i ? 1 : 0 }) })
        if (knife.at && this.flip < 0.5 && (this.demo ? knife.down : knife.down || ((this.state === 'mix' || this.state === 'title') && this.last && max(abs(this.last[0]), abs(this.last[1])) < 5.9)) && !this.tube && !this.inHand) { const out = this.flip * 2, at = { x: knife.at[0] + out * 9, y: knife.at[1] - out * 9, a: knife.handle, lift: knife.lift + out }, o = { bend: [knife.down ? 0.7 : 0, 0] }; if (knife.tool.name === 'scraper') T.scraper(at, o); else T.knife(at, glass, o) }
        this.tubes.forEach((t, i) => { if (t.away || t.lift >= 0.3) T.tube(i, { ...t.at, scale: t.scale, lift: t.lift }, { full: t.full, press: t.press }) })
      }
      if (this.ring.on > 0.02) T.ring({ x: this.ring.x, y: this.ring.y }, this.ring.r, min(1, this.ring.on) * (this.ring.much === false ? 0.45 : 1))
      if (b.on) T.brush({ x: b.x, y: b.y, a: b.a, lift: b.lift }, { paint: card.yours, full: b.full, press: b.press, sway: b.sway })
    })
  }
}
const SHORT = { 'Stir by itself': 'By itself', 'Other colors': 'Colors', 'Look at the color': 'Look', 'Slice off half': 'Halve', 'Wipe clean': 'Wipe' } // under the pictures
const WHAT = 'See a color. Flip it over. Mix it back from memory.'
const rest = (ms) => new Promise((r) => setTimeout(r, ms))
/** It is installed already? Then ask first whether there is a newer version, and go over to that one before anything is set up; without a network, or if it takes too long, the next time. */
async function newest() {
  const w = navigator.serviceWorker; if (!w?.controller) return; let came = false; const change = new Promise((y) => w.addEventListener('controllerchange', () => y((came = true)), { once: true }))
  try { await Promise.race([rest(1600), w.getRegistration().then((r) => r?.update().then(() => (r.installing || r.waiting ? Promise.race([change, rest(7000)]) : null)))]) } catch {} if (!came || sessionStorage.getItem('mnemochrome.new')) return; try { sessionStorage.setItem('mnemochrome.new', 1) } catch {} location.reload(); await new Promise(() => {})
}
let back = -1e9 // when somebody last came back to the page
const T0 = Date.now(), left = () => document.hidden || (Date.now() - back < 8000 && back - T0 > 5000) // it lies in the background, or has only just come back from there
document.addEventListener('visibilitychange', () => document.hidden || (back = Date.now())); const looked = () => document.hidden && new Promise((y) => { const f = () => document.hidden || (document.removeEventListener('visibilitychange', f), y()); document.addEventListener('visibilitychange', f) })
/** The graphics card. A tablet does not always hand it out at once, for instance right after a page that used it has ended, and hardly to a page nobody is looking at. So it is asked again a few times, each time with a canvas of its own and for another kind. */
let why = '', kind = '' // what the browser itself says about it, and which kind it has given
async function graphics() {
  for (let k = 0; k < 15; k++) {
    await looked()
    let gl = null
    canvas.addEventListener('webglcontextcreationerror', (e) => (why = e.statusMessage || why))
    try { gl = context(canvas, { kind: KINDS[k % 3] }) } catch (e) { why = String(e) }
    if (gl && !gl.isContextLost()) { kind = KINDS[k % 3]; return gl }
    why ||= 'lost at once'
    if (k === 3) $('small').textContent = 'Waiting for the graphics.'
    await rest(k % 3 < 2 ? 60 : 300 + k * 260)
    const c = canvas.cloneNode(false)
    canvas.replaceWith(c)
    canvas = c
  }
  return null
}
/** The browser has taken the graphics away. Once more from the beginning. With less, if it happened in the middle of the game; just as before, if the page lay in the background or has only just come back from there, because that is where tablets take it from everybody. The plain table only when it keeps happening soon after the start. */
function again() {
  const away = left(); note(away ? { boot: 0 } : { level: max(lean.level, min(performance.now() < 180e3 ? 2 : 1, lean.level + 1)), at: Date.now(), boot: 0 })
  leave(1)
}
/** From the beginning. why: 1, the graphics were taken away; 2, the game itself has stumbled. It is a timer that does it, or the next touch. */
function leave(why) { try { if (window.app && !['title', 'clear', 'seam', 'things'].includes(app.state)) sessionStorage.setItem('mnemochrome.torn', why) } catch {} const go = () => location.reload(); setTimeout(go, 900); addEventListener('pointerup', go, { once: true }) }
/** A color was being mixed when that happened: whoever comes back to the title reads why. */
const torn = () => { try { const t = sessionStorage.getItem('mnemochrome.torn'); sessionStorage.removeItem('mnemochrome.torn'); return t && (t === '2' ? 'Something went wrong for a moment. This color starts over.' : 'The browser took the graphics away for a moment. This color starts over.') } catch { return '' } }
/** No graphics to be had. An installed game has no button for loading a page again, so here is one; and whoever goes away to close something and comes back finds it trying again by itself. */
const system = () => /(?:Version|Firefox|Chrome)\/([\d.]+)/.exec(navigator.userAgent)?.[1] || /OS (\d+[_.]\d+)/.exec(navigator.userAgent)?.[1].replace('_', '.') || 'unknown'
function refused() {
  const nr = system(), b = Object.assign(document.createElement('button'), { className: 'main', textContent: 'Try again', onclick: () => location.reload() })
  note({ boot: 0 })
  // some have none at all, and no amount of trying again changes that; and on an iPad or iPhone dead graphics only come back when the app is really closed
  const small = /iP(ad|hone|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), at = `(WebGL 2, ${innerWidth} by ${innerHeight}, ${nr}${why ? ', ' + why.slice(0, 90) : ''})`
  $('small').textContent = !window.WebGL2RenderingContext ? `This browser has no WebGL 2, and the paint is worked out with it. An iPad or iPhone needs version 15 or newer, and Lockdown Mode switched off for this page. (${nr})` : small ? `The graphics have stopped, and they only come back when the app is closed completely: swipe it away among the open apps, then open it again. If that is not enough, restart the device. ${at}` : `Your browser can’t reach the graphics right now. Closing other tabs and apps usually helps. ${at}`; $('acts').replaceChildren(b); if (small) $('small').after(Object.assign(document.createElement('div'), { id: 'told', innerHTML: told().map((l) => `<p>${l}</p>`).join('') })); document.addEventListener('visibilitychange', () => document.hidden || location.reload())
}
async function start() {
  // the words come first: on a slow machine the table takes a few seconds
  document.body.classList.add('room'); const first = Object.assign(Object.create(App.prototype), { scale: 1, tubes: [], place: 'palette' }); first.layout(); $('big').textContent = 'Mnemochrome'; $('small').textContent = WHAT; $('words').className = ''; const wait = setTimeout(() => ($('acts').textContent = 'Unpacking the tubes.'), 900)
  await Promise.race([document.fonts.load('640 40px Archivo'), new Promise((r) => setTimeout(r, 1500))]); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)))
  await newest(); if (lean.level) first.layout(); note({ boot: Date.now() }); for (const [on, k] of [[window, 'pagehide'], [document, 'visibilitychange']]) on.addEventListener(k, () => (k === 'pagehide' || document.hidden) && note({ boot: 0 })); const gl = await graphics()                 // whoever puts it away has not seen it fall
  const log = new Entry({ way: gentle, no: named(no), level: lean.level, kind, held: 0 }); if (!gl) { clearTimeout(wait); log.done('refused'); return refused() }
  let over = false; const stop = (how) => { if (over) return; over = true; log.done(left() ? 'away' : how); if (window.app) window.app.frame = () => {}; if (enough()) { clearTimeout(wait); document.body.classList.remove('room', 'plain'); return refused() } again() }
  $('small').textContent = WHAT; canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop('event') })
  const P = { glass: Glass.programs(gl), table: Table.programs(gl), card: Card.programs(gl) }
  try { await Promise.all([compiled(Object.values(P).flatMap((x) => Object.values(x))), ...['620 90px Archivo', '400 34px Archivo'].map((f) => document.fonts.load(f))]) } catch (e) { if (gl.isContextLost()) return; throw e }
  const points = (innerWidth * min(devicePixelRatio || 1, 2)) / 24, room = new Room(gl, lean.level || points < 44 ? '-s' : touch ? '-m' : ''), there = lean.level < 2 && (await room.wait('palette', 'day', 9000)); if (gl.isContextLost()) return
  const pulse = new Pulse(gl); if (!pulse.alive) return stop('silent') // stopped without a word, while everything was being set up
  const care = gentle && carefully(gl, pulse, (name, ms, ok) => { if (over) return; log.step(name, ms); if (!ok) stop('silent') })
  for (const [on, k] of [[window, 'pagehide'], [document, 'visibilitychange']]) on.addEventListener(k, () => { if (k === 'pagehide' || document.hidden) log.done('away'); else if (!over) log.e.end = '' })
  clearTimeout(wait); $('acts').textContent = ''; const app = (window.app = new App(gl, P)); setTimeout(() => note({ boot: 0 }), 20000); if (there) app.furnish(room); else { document.body.classList.remove('room'); document.body.classList.add('plain'); if (lean.level < 2) app.late = room } /* on a slow line it grows light with one of the next colors */ 
  const pace = new Pace(); Object.assign(app, { log, pace }); let last = performance.now(), end = last, asked = 0, bad = 0, hand = 0
  const loop = (t) => {
    cancelAnimationFrame(asked); asked = requestAnimationFrame(next); const gap = t - last; if (over || gap <= 0) return void (end = performance.now()); const t0 = performance.now(), dt = min(0.05, gap / 1000); last = t; app.passed = min(1, gap / 1000)
    if (!care && !pulse.beats(t)) return stop('silent'); if (care && log.e.t < 60) care.look('showing'); if (over) return
    try { app.frame(dt); bad = 0 } catch (e) { app.trouble('picture', e); if (++bad > 100) { over = true; log.done('stumbled'); return leave(2) } }
    if (care && log.e.t < 60) log.color(care.middle()); log.e.held = Math.round((gl.held || 0) / 1e6); log.picture(); if (care && log.e.t > 60) care.relax(log.e.t > 180 ? 400 : 10)
    const { weighed, weight, all } = app.glass; if (weighed !== log.seen) { log.seen = weighed; const [is, was] = [weight, all].map((l) => l.reduce((a, b) => a + b, 0)); if (!(is < was * 1.5 + 0.3)) log.e.odd = `${is.toFixed(1)} for ${was.toFixed(1)}` } pace.add(gap, performance.now() - t0); end = performance.now()
  }
  // Should the pictures ever stop coming while somebody is looking, then a timer and every touch start them again; and if that does not help for good, the timer goes on drawing them.
  const next = (t) => { hand = 0; loop(t) }, again_ = () => { if (over || document.hidden || performance.now() - end < (hand > 2 ? 25 : 900)) return; if (!hand++) log.e.halts = (log.e.halts || 0) + 1; loop(performance.now()); if (hand > 2) setTimeout(again_, 30) }
  setInterval(again_, 450); addEventListener('pointerdown', again_, true); for (const [on, k] of [[document, 'visibilitychange'], [window, 'pageshow']]) on.addEventListener(k, () => (end = performance.now()))
  asked = requestAnimationFrame(next)
}
start()
