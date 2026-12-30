// The sound panel. Every sound is a dab of paint: tapped it comes or goes, pushed up it grows and gets louder, down it shrinks. As many at once as one likes.
import { DABS, GROUPS, LOUD, MIXES, SOUNDS } from '../game/mixer.js'
import { apple } from '../sound/keeper.js'
const TABS = [['mixes', 'Mixes'], ...GROUPS.map((g) => [g.key, g.name])], AT = Object.fromEntries(DABS.map(([k], i) => [k, [i % 8, Math.floor(i / 8)]])), ROWS = Math.ceil(DABS.length / 8), PICTURE = `${import.meta.env?.BASE_URL || '/'}dabs.webp?1`
const SAYS = { mixes: 'Begin with one of these and make it your own.', blade: 'The knife, sliding on the glass.', paint: 'What it pushes around.', glass: 'The ting where steel meets glass. They take turns.', room: 'What goes on around you.', rest: 'Everything else there is to hear.' }
const HOW = 'Tap a dab to let it in or out. Push it up to make it louder.', AROUND = 'Put your headphones on: the knife moves around your head.', COME = 'Every sound swells and fades by itself now.'
// Which device it is, and what one can do outside the game when there is nothing to hear.
const HERE = !apple() ? '' : /iPhone|iPod/.test(navigator.userAgent) ? 'iPhone' : 'iPad', OFF = HERE ? ['Close the game completely: swipe it away among the open apps. Then open it again.', `Install the newest version of ${HERE === 'iPad' ? 'iPadOS' : 'iOS'}. Some versions took the sound away from web apps like this one.`] : ['Close this page and open it again.'], AWAY = [HERE ? 'Turn it up with the buttons on the side. The bell keeps ringing.' : 'Turn the computer up, and see whether this page is muted. The bell keeps ringing.', 'See whether headphones or a speaker are connected. It may be ringing there.']
const size = (v) => (v ? 0.38 + 0.62 * (v / 100) ** 0.7 : 0.34), el = (tag, set = {}, ...inside) => { const e = Object.assign(document.createElement(tag), set); e.append(...inside); return e }
export class Panel {
  /** app: the game; sound: { muted, mute(on), aloud, loudly(on) }; keep(): writes down what has been mixed. */
  constructor(app, sound, keep) {
    Object.assign(this, { app, sound, keep, open: false, tab: 'mixes', dabs: {}, last: {}, new: !app.blend.save() })
    const x = app.blend, P = (this.el = el('section', { id: 'mixer', hidden: true })); P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Sound')
    this.mute = el('button', { className: 'mute', onclick: () => { sound.mute(!sound.muted); this.told() } }); this.all = el('input', { type: 'range', min: 0, max: 100, value: x.v, oninput: () => { x.v = +this.all.value; app.sound.loud((x.v / 50) ** 2); this.all.style.setProperty('--v', x.v + '%'); if (sound.muted && x.v) { sound.mute(false); this.told() } this.hear('all') }, onchange: () => this.done() }); this.all.setAttribute('aria-label', 'How loud everything is'); this.all.style.setProperty('--v', x.v + '%')
    this.tabs = el('div', { className: 'tabs' }, ...TABS.map(([k, name]) => { const b = el('button', { textContent: name, onclick: () => this.go(k) }); b.setAttribute('role', 'tab'); b.dataset.tab = k; return b })); this.tabs.setAttribute('role', 'tablist')
    this.box = el('div', { className: 'dabs' }); this.box.setAttribute('role', 'tabpanel'); this.line = el('p', { className: 'line' }); this.line.setAttribute('aria-live', 'polite')
    const way = (k, name, says) => { const b = el('button', { textContent: name, onclick: () => { x[k] = !x[k]; x.mix = ''; b.setAttribute('aria-pressed', x[k]); this.line.textContent = x[k] ? says : SAYS[this.tab]; this.hear('all', 9); this.done() } }); b.setAttribute('aria-pressed', x[k]); b.dataset.way = k; return b }
    this.ways = el('div', { className: 'ways' }, way('around', 'Headphones', AROUND), way('come', 'Come and go', COME), el('button', { className: 'ask', textContent: 'No sound?', onclick: () => this.mend() })); this.help = el('div', { className: 'help', hidden: true }); this.help.setAttribute('aria-live', 'polite'); const close = el('button', { className: 'x', textContent: 'Done', onclick: () => this.show(false) })
    P.append(el('div', { className: 'top' }, this.mute, this.all, close), this.tabs, this.box, this.line, this.ways, this.help); document.body.append(P); P.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.show(false) }); this.told(); this.go('mixes')
  }
  told() { const { muted } = this.sound; this.mute.textContent = muted ? 'Sound is off' : 'Sound is on'; this.mute.setAttribute('aria-pressed', !muted); this.el.classList.toggle('silent', muted) }
  /** A hand that is not there stirs for a moment, so that one hears what one does. */
  hear(of, long = 5) { if (this.sound.muted) { this.sound.mute(false); this.told() } this.app.ghost = { of, until: this.app.t + long } }
  done() { this.app.kept.sound = this.app.blend.save(); this.keep() }
  show(on) {
    if (on === this.open) return; this.open = on; const { el: P, app } = this; clearTimeout(this.going); if (on) P.hidden = false; void P.offsetHeight; P.classList.toggle('open', on); document.body.classList.toggle('mixing', on); document.getElementById('snd').setAttribute('aria-expanded', on); app.covered(on ? P.offsetHeight : 0)
    if (!on) this.well(false); if (on) { app.sound.more(); this.line.textContent = this.new ? HOW : SAYS[this.tab]; this.frame() } else { app.ghost = null; this.done(); this.going = setTimeout(() => (P.hidden = true), 300); document.getElementById('snd').focus({ preventScroll: true }) }
  }
  go(tab) {
    this.tab = tab; for (const b of this.tabs.children) b.setAttribute('aria-selected', b.dataset.tab === tab); if (!this.new) this.line.textContent = SAYS[tab]; this.dabs = {}
    this.box.replaceChildren(...(tab === 'mixes' ? Object.entries(MIXES).map(([k, [name]]) => this.whole(k, name)) : Object.entries(GROUPS.find((g) => g.key === tab).all).map(([k, [name]]) => this.dab(k, name)))); this.box.setAttribute('aria-label', TABS.find(([k]) => k === tab)[1])
  }
  paint(k) { const i = el('i'), [x, y] = AT[k]; i.style.backgroundImage = `url(${PICTURE})`; i.style.backgroundPosition = `${(x / 7) * 100}% ${(y / (ROWS - 1)) * 100}%`; i.style.backgroundSize = `800% ${ROWS * 100}%`; return i }
  /** One of the whole mixtures. */
  whole(k, name) {
    const { blend } = this.app, d = el('button', { className: 'dab', onclick: () => { blend.take(k); this.new = false; for (const [n, e] of Object.entries(this.dabs)) e.classList.toggle('on', n === k); this.line.textContent = k === 'dice' ? this.recipe() : SAYS.mixes; if (blend.more) this.app.sound.more(); this.hear('all', 9); this.done() } }, this.paint(k), el('span', { textContent: name }))
    d.style.setProperty('--size', 0.86); d.classList.toggle('on', blend.mix === k); return (this.dabs[k] = d)
  }
  /** What is in it, in words. */
  recipe() { const l = Object.keys(this.app.blend.is).filter((k) => SOUNDS[k].group !== 'rest').map((k) => SOUNDS[k].name); return l.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.' }
  dab(k, name) {
    const { blend } = this.app, d = el('div', { className: 'dab', tabIndex: 0 }, this.paint(k), el('span', { textContent: name }), el('b')); d.setAttribute('role', 'slider'); d.setAttribute('aria-label', name); d.setAttribute('aria-valuemin', 0); d.setAttribute('aria-valuemax', 100); d.setAttribute('aria-orientation', 'vertical')
    const set = (v) => { blend.set(k, v); if (blend.get(k)) this.last[k] = blend.get(k); this.see(k) }, heard = () => { const { group } = SOUNDS[k]; if (group === 'rest') { this.hear('', 0); this.app.sample(k) } else this.hear(group === 'room' ? '' : group) }, turn = () => { set(blend.get(k) ? 0 : this.last[k] || (SOUNDS[k].group === 'rest' ? 50 : 40)); if (blend.get(k)) heard() }
    let from = null; d.addEventListener('pointerdown', (e) => { if (e.button) return; try { d.setPointerCapture(e.pointerId) } catch {} from = { x: e.clientX, y: e.clientY, v: blend.get(k), moved: false }; d.classList.add('held') })
    d.addEventListener('pointermove', (e) => { if (!from) return; const up = from.y - e.clientY; if (!from.moved && Math.abs(up) < 7) return; if (!from.moved) { from.moved = true; from.y = e.clientY; blend.held = k; if (SOUNDS[k].group !== 'rest') heard(); this.know(); return } set(from.v + up * 0.72); if (this.app.ghost) this.app.ghost.until = this.app.t + 3 })
    const end = (e) => { if (!from) return; const { moved } = from; from = null; blend.held = null; d.classList.remove('held'); if (e.type === 'pointercancel') return; if (!moved) turn(); else if (SOUNDS[k].group === 'rest' && blend.get(k)) heard(); this.know(); this.done() }; d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end)
    d.addEventListener('keydown', (e) => { const by = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 20, PageDown: -20 }[e.key]; if (by) set(blend.get(k) + by); else if (e.key === 'Home') set(0); else if (e.key === 'End') set(100); else if (e.key === 'Enter' || e.key === ' ') return void (e.preventDefault(), turn(), this.done()); else return; e.preventDefault(); heard(); this.done() })
    this.dabs[k] = d; this.see(k); return d
  }
  /** Nobody but the one who listens can say whether there is anything to hear. So everything is made anew, a bell rings, and it asks. (Called by a click, for only then may a browser start its sound.) */
  async mend() {
    const { app, sound, el: P } = this, { sound: S, blend: x } = app, high = this.ways.offsetTop + this.ways.offsetHeight - this.tabs.offsetTop; app.ghost = null
    if (sound.muted) sound.mute(false); if (x.v < 12) { this.all.value = x.v = LOUD; this.all.style.setProperty('--v', x.v + '%'); S.loud((x.v / 50) ** 2) } if (!Object.keys(x.is).length) x.take('house'); this.told(); this.done(); sound.loudly(true)
    P.classList.add('mending'); this.help.hidden = false; this.help.style.minHeight = high + 'px'; const turn = (this.turn = (this.turn || 0) + 1); this.tell('Starting the sound again.'); const runs = await S.keeper.mend(); if (turn !== this.turn || !this.open) return
    if (!runs) return this.tell(`${HERE ? 'This ' + HERE : 'The browser'} does not let the game make any sound.`, OFF, [['Try again', () => this.mend(), 'main'], ['Leave it', () => this.well(false)]])
    let n = 0; const ring = () => { S.bell([0.1, 0.18, 0.28, 0.4][Math.min(3, n++)]); this.bell = setTimeout(ring, 2700) }; ring(); this.tell('A bell is ringing. Do you hear it?', 'It rings every few seconds, each time a little louder.', [['Yes', () => this.well(true), 'main'], ['No', () => this.tell('Then the cause is outside the game.', [...AWAY, ...OFF], [['I hear it now', () => this.well(true), 'main'], ['Leave it', () => this.well(false)]])]])
  }
  /** What is asked, what one can try (or a sentence about it), and the answers. */
  tell(what, more = '', answers = []) {
    const list = Array.isArray(more), { sound } = this, b = HERE && answers.length ? el('button', { className: 'aloud', textContent: `Play even when the ${HERE} is set to silent`, onclick: () => { sound.loudly(!sound.aloud); b.setAttribute('aria-pressed', sound.aloud) } }) : ''; if (b) b.setAttribute('aria-pressed', sound.aloud)
    this.help.replaceChildren(el('h2', { textContent: what }), list ? el('ol', {}, ...more.map((t) => el('li', { textContent: t }))) : el('p', { textContent: more }), el('div', { className: 'answers' }, ...answers.map(([t, f, k = '']) => el('button', { textContent: t, className: k, onclick: f }))), b, list ? el('p', { className: 'fared', textContent: this.app.fared().join('. ') + '.' }) : ''); this.app.covered(this.el.offsetHeight)
  }
  /** Back to the dabs. heard: then the knife goes round for a while. */
  well(heard) { this.turn = (this.turn || 0) + 1; clearTimeout(this.bell); if (this.help.hidden) return; this.help.hidden = true; this.el.classList.remove('mending'); if (this.open) this.app.covered(this.el.offsetHeight); if (heard) { this.line.textContent = HERE && this.sound.aloud ? `It also plays when the ${HERE} is set to silent. Other music stops for it.` : 'There it is.'; this.hear('all', 9) } }
  /** Whoever has done it once knows how it goes. */
  know() { if (this.new) { this.new = false; this.line.textContent = SAYS[this.tab] } }
  see(k) { const d = this.dabs[k], v = this.app.blend.get(k); if (!d) return; d.style.setProperty('--size', size(v)); d.classList.toggle('on', v > 0); d.lastChild.textContent = v; d.setAttribute('aria-valuenow', v); d.setAttribute('aria-valuetext', v ? String(v) : 'off') }
  /** As long as it is open the dabs move a little with what one hears. */
  frame() {
    if (!this.open) return; requestAnimationFrame(() => this.frame()); { const off = ['stopped', 'refused'].includes(this.app.sound.keeper.state); if (off !== !!this.off) { this.off = off; this.line.textContent = off ? 'The sound has stopped. “No sound?” starts it again.' : SAYS[this.tab] } } { const here = !!this.app.sound.kit?.[1]; if (here !== this.here) { this.here = here; this.line.textContent = here ? (this.new ? HOW : SAYS[this.tab]) : 'The sounds are on their way.' } } if (this.tab === 'mixes' || (this.beat = ((this.beat || 0) + 1) % 3)) return; const { sound: S, blend: X, t } = this.app
    for (const [k, d] of Object.entries(this.dabs)) { const on = X.of(k); if (!on) { if (d.moves) { d.style.removeProperty('--beat'); d.moves = false } continue } const b = S.beds[{ glide: 'blade', lotion: 'paint' }[k] || k], much = b ? Math.min(1, (b.much / Math.max(on, 0.02)) * 2.6) : 0; const m = (1 + 0.07 * much * Math.sin(t * 9 + AT[k][0])).toFixed(2); if (d.moves !== m) { d.moves = m; d.style.setProperty('--beat', m) } }
  }
}
