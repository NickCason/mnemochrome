// A tablet can stop the graphics in the middle of a picture, and no machine here has ever done that. So the game writes down how far it came, on the tablet itself and nowhere else, and goes about it more gently the next time.
const KEY = 'mnemochrome.diary', DAY = 864e5, { max, min, round } = Math
const book = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } })(), list = (book.list ||= [])
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(book)) } catch {} }

/** How gently it goes about it. 0: as quick as it can. 1: after every single drawing it waits until that is really done. 2: also a quarter of the cells for the paint, and fewer points. 3: also the title does not mix by itself. */
export const GENTLEST = 3
/** The way for this time: one gentler than the last one that fell; the same as the last one that lived. fell: it is known to have fallen before anybody wrote it down. */
export const way = (fell) => { const l = list.at(-1); if (!l || Date.now() - l.at > 3 * DAY) return fell ? 1 : 0; return l.end === 'event' || l.end === 'silent' ? min(GENTLEST, l.way + 1) : l.way }

/** Has it fallen so often in the last minutes that going on would only make the page load for ever? */
export const enough = () => list.filter((e) => (e.end === 'event' || e.end === 'silent') && Date.now() - e.at < 12e4).length >= 5

export class Entry {
  constructor(what) {
    this.t0 = performance.now()
    list.push((this.e = { at: Date.now(), t: 0, n: 0, end: '', on: '', slow: [], ...what }))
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
  done(end) { const { e } = this; if (e.end === 'event' || e.end === 'silent') return; this._now(); e.end = end; write() }
}
/** What is written there, one line for every time, the newest first. */
export const told = () => [...list].reverse().map((e) => {
  const s = [...e.slow].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n, ms]) => `${n} ${ms.toFixed(ms < 10 ? 1 : 0)} ms`).join(', ')
  return `way ${e.way}, level ${e.level}, ${e.kind || 'no graphics'}: ${e.kind ? `${e.t} s, ${e.n} pictures, ${e.held} MB, ${{ event: 'taken away', silent: 'stopped', away: 'put away', '': 'open' }[e.end] || e.end}${e.on ? ' after ' + e.on : ''}${s ? '; slowest ' + s : ''}${e.odd ? '; paint ' + e.odd : ''}${e.mid ? '; middle ' + e.mid : ''}${e.pink ? '; pink ' + e.pink : ''}` : 'refused'}`
})
