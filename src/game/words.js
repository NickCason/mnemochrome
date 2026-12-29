// What is said about a seam. Numbers become plain words; there are no points and no per cent.
import { PIGMENTS } from '../paint/pigments.js'
const much = (x) => (x < 1.5 ? 'a touch ' : x < 4 ? '' : 'much ')
const number = (n) => (n < 9.95 ? n.toFixed(1) : Math.round(n)), headline = (n) => (n < 1 ? 'No seam.' : n < 2 ? 'Almost no seam.' : n < 4 ? 'Close.' : n < 10 ? 'A seam.' : 'Two colors.') // up to four steps is good work
const median = (l) => { const a = [...l].sort((x, y) => x - y); return a.length ? (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2 : null }
export const minutes = (t) => `${Math.floor(Math.round(t) / 60)}:${String(Math.round(t) % 60).padStart(2, '0')}`
/** What one can get better at: closer, faster, with less paint. How each is written, and what one says when it was better than usual, and better than ever. */
export const SKILLS = [{ key: 'apart', of: (b) => b[1], unit: 'steps', write: number, more: 'closer', most: 'Your closest so far.' }, { key: 'time', of: (b) => b[5], unit: 'min', write: minutes, more: 'faster', most: 'Your fastest so far.' }, { key: 'paint', of: (b) => b[6], unit: 'ml', write: (v) => v.toFixed(1), more: 'with less paint', most: 'Never with so little paint.' }]
/** A finished board next to those before it: [{ now, usual, better, best }, ...] and one sentence. A time or an amount only counts as better on a board that is good at all. */
export function tally(board, before) {
  const good = board[1] < 4, l = SKILLS.map((k) => { const v = k.of(board), old = before.map(k.of).filter((x) => x != null), usual = old.length > 1 ? median(old.slice(-10)) : null, goods = before.filter((b) => b[1] < 4).map(k.of).filter((x) => x != null), counts = k.key === 'apart' || good; return { ...k, now: v, usual, better: usual !== null && counts && v < usual * 0.97, best: counts && good && goods.length > 3 && v < Math.min(...goods) } })
  const best = l.filter((x) => x.best), more = l.filter((x) => x.better).map((x) => x.more), said = best.length ? best[0].most : more.length ? `${more.join(', ').replace(/, ([^,]*)$/, ' and $1')} than usual.`.replace(/^./, (c) => c.toUpperCase()) : ''
  return { l, said, best: best.length > 0 }
}
/** For the title: how it has been lately, next to how it was before. */
export function form(boards) { if (boards.length < 3) return null; const n = Math.max(2, Math.min(10, Math.floor(boards.length / 2))), late = boards.slice(-n), early = boards.slice(-n * 3, -n); return SKILLS.map((k) => { const v = (l) => median(l.map(k.of).filter((x) => x != null)); return { ...k, now: v(late), usual: v(early) } }).filter((x) => x.now !== null) }
/** The same board in another light. said: 'by lamplight'; day: how far apart they are in daylight; n: here. */
export function lit(said, day, n, was = 'in daylight') {
  const Said = said[0].toUpperCase() + said.slice(1), N = number(n)
  if (n < 1) return { head: headline(n), small: day < 1 ? `It holds ${said} too: ${N} steps apart.` : `${Said} the seam is gone: ${N} steps apart, ${number(day)} ${was}.` }
  if (day < 1) return { head: headline(n), small: `${Said} a seam comes out: ${N} steps apart. Two mixtures can match in one light and part in another.` }
  return { head: headline(n), small: `${Said} they are ${N} steps apart, ${n > day * 1.2 ? 'more than' : n < day * 0.83 ? 'less than' : 'about as much as'} ${was}.` }
}
/** Big words, and what stands below them. d: from apart(). */
export function verdict(d) {
  const n = d.all, head = headline(n)
  const steps = `${number(n)} steps apart.`, say = []
  if (n >= 1) {
    const l = [[Math.abs(d.light), `${much(Math.abs(d.light))}${d.light > 0 ? 'lighter' : 'darker'}`], [Math.abs(d.vivid), `${much(Math.abs(d.vivid))}${d.vivid > 0 ? 'more vivid' : 'grayer'}`], [Math.abs(d.hue), towards(d)], [Math.abs(d.glitter || 0), `with ${d.glitter > 0 ? 'more' : 'less'} glitter`], [Math.abs(d.rainbow || 0), `with ${d.rainbow > 0 ? 'more' : 'less'} rainbow`]].filter((x) => x[0] > 0.7 && x[0] > n * 0.3 && x[1]).sort((a, b) => b[0] - a[0]).slice(0, 2).map((x) => x[1])
    if (l.length) say.push(`Yours is ${l.join(' and ')}.`)
  }
  return { head, steps, say: say.join(' ') }
}
const HUES = [[5, 'pink'], [38, 'red'], [62, 'orange'], [95, 'yellow'], [120, 'lime'], [148, 'green'], [195, 'teal'], [265, 'blue'], [305, 'violet'], [338, 'magenta']]
/** Which way the hue has turned: the next hue on that side that has a name of its own. */
function towards(d) {
  if (Math.min(d.C1, d.C2) < 6) return null
  const up = d.hue > 0, way = (h) => (((up ? h - d.h1 : d.h1 - h) % 360) + 360) % 360, [, name] = HUES.map(([h, n]) => [way(h), n]).filter(([w]) => w >= 18).sort((a, b) => a[0] - b[0])[0]
  return `${much(Math.abs(d.hue))}closer to ${name}`
}
/** A recipe as shares, the largest first. */
export const recipe = (parts) => { const n = Object.values(parts).reduce((a, b) => a + b, 0) || 1; return Object.entries(parts).filter(([, v]) => v / n > 0.003).map(([key, v]) => ({ key, name: PIGMENTS[key].name, share: v / n })).sort((a, b) => b.share - a.share) }
