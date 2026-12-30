// A tablet can stop the graphics in the middle of a picture, and no machine here has ever done that. So the game writes down how far it came, on the tablet itself and nowhere else, and goes about it more gently the next time.
const KEY = 'mnemochrome.diary.2', DAY = 864e5, { max, min, round } = Math
const DRAWS = 3 // which way of drawing this is. The number goes up whenever something is mended that a card has stumbled over: what fell before that says nothing about how it goes now
const book = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } })(), list = (book.list ||= [])
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(book)) } catch {} }

/** How gently it goes about it. 0: as quick as it can. 1: after every single drawing it waits until that is really done. 2: also a quarter of the cells for the paint, and fewer points. 3: also the title does not mix by itself. */
export const GENTLEST = 3
const fell = (e) => e.end === 'event' || e.end === 'silent', last = (e) => (e.on || '').split(' > ').at(-1), lately = () => list.filter((e) => e.draws === DRAWS && Date.now() - e.at < 3 * DAY)
/** What it does without this time, because the card has stopped at it lately: film, the paint that sticks to the blade; roll, also the mixing under the blade. */
export const without = () => { const l = lately().filter(fell), film = l.some((e) => ['roll', 'stick', 'slant'].includes(last(e))); return { film, roll: l.some((e) => last(e) === 'roll' && e.no?.includes('film')) } }
export const named = (no) => Object.keys(no).filter((k) => no[k]).join(' ')
/** The way for this time. One gentler than the last one that fell, unless it now does without what that one fell over. After one that went well, one quicker again, only not as quick as any that has fallen in the last days: for the gentle ways are slow, and nobody should have to go them longer than necessary. */
export const way = () => {
  const l = lately(), e = l.at(-1); if (!e) return 0; if (fell(e)) return named(without()) !== (e.no || '') ? max(1, e.way) : min(GENTLEST, e.way + 1)
  return e.t < 45 ? e.way : max(0, ...l.filter(fell).map((x) => min(GENTLEST, x.way + 1)), e.way - 1)
}

/** Has it fallen so often in the last minutes that going on would only make the page load for ever? */
export const enough = () => list.filter((e) => fell(e) && Date.now() - e.at < 12e4).length >= 5

export class Entry {
  constructor(what) {
    this.t0 = performance.now()
    list.push((this.e = { at: Date.now(), draws: DRAWS, t: 0, n: 0, end: '', on: '', slow: [], ...what }))
    if (list.length > 6) list.shift()
    write()
  }
  /** One drawing is done: which one, and how long it took until it really was. */
  step(name, ms) { const { e } = this, s = e.slow.find((q) => q[0] === name); e.on = [...(e.on ? e.on.split(' > ') : []), name].slice(-4).join(' > '); if (s) s[1] = max(s[1], ms); else e.slow.push([name, ms]) }
  /** What is in the middle of the picture. Nothing in the title is pink there: if it is, something has gone wrong before anybody noticed. */
  color([r, g, b]) { const { e } = this; e.mid = `${r}/${g}/${b}`; if (r > g + 60 && b > g + 25 && !e.pink) e.pink = `${e.mid} in picture ${e.n + 1}` }
  /** One picture is done. */
  picture() { const { e } = this; e.n++; const t = performance.now(); if (t - (this.last || 0) < 500) return; this.last = t; this._now(); write() }
  _now() { this.e.t = round((performance.now() - this.t0) / 100) / 10 }
  /** It is over: event (the browser said so), silent (nobody did), or away (somebody put it away, which says nothing about the graphics). */
  done(end) { const { e } = this; if (fell(e)) return; this._now(); e.end = end; write() }
}
/** How quickly the pictures follow each other, and how much of that the game itself works on them: the last few hundred. */
export class Pace {
  constructor() { Object.assign(this, { gaps: [], work: [], i: 0 }) }
  add(gap, work) { const i = this.i++ % 400; this.gaps[i] = gap; this.work[i] = work }
  get told() { const q = (l, p) => { const a = [...l].sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) * p)].toFixed(0) : 'no' }; return `a picture every ${q(this.gaps, 0.5)} ms, the slowest ${q(this.gaps, 0.97)}, work ${q(this.work, 0.5)} and ${q(this.work, 0.97)}` }
}
/** What is written there, one line for every time, the newest first. */
export const told = () => [...list].reverse().map((e) => {
  const s = [...e.slow].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n, ms]) => `${n} ${ms.toFixed(ms < 10 ? 1 : 0)} ms`).join(', ')
  return `way ${e.way}${e.no ? `, no ${e.no}` : ''}, level ${e.level}, ${e.kind || 'no graphics'}: ${e.kind ? `${e.t} s, ${e.n} pictures, ${e.held} MB, ${{ event: 'taken away', silent: 'stopped', away: 'put away', '': 'open' }[e.end] || e.end}${e.on ? ' after ' + e.on : ''}${s ? '; slowest ' + s : ''}${e.odd ? '; paint ' + e.odd : ''}${e.mid ? '; middle ' + e.mid : ''}${e.pink ? '; pink ' + e.pink : ''}` : 'refused'}`
})
