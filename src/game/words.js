// What is said about a seam. Numbers become plain words; there are no points and no per cent.
import { PIGMENTS } from '../paint/pigments.js'
const much = (x) => (x < 1.5 ? 'a touch ' : x < 4 ? '' : 'much ')
const number = (n) => (n < 9.95 ? n.toFixed(1) : Math.round(n)), headline = (n) => (n < 1 ? 'No seam.' : n < 2 ? 'Almost no seam.' : n < 5 ? 'A faint seam.' : n < 12 ? 'A seam.' : 'Two colors.')
/** The same board in another light. said: 'by lamplight'; day: how far apart they are in daylight; n: here. */
export function lit(said, day, n) {
  const Said = said[0].toUpperCase() + said.slice(1), N = number(n)
  if (n < 1) return { head: headline(n), small: day < 1 ? `It holds ${said} too: ${N} steps apart.` : `${Said} the seam is gone: ${N} steps apart, ${number(day)} in daylight.` }
  if (day < 1) return { head: headline(n), small: `${Said} a seam comes out: ${N} steps apart. Two mixtures can match in one light and part in another.` }
  return { head: headline(n), small: `${Said} they are ${N} steps apart, ${n > day * 1.2 ? 'more than' : n < day * 0.83 ? 'less than' : 'about as much as'} in daylight.` }
}
/** Big words, and what stands below them. d: from apart(). */
export function verdict(d) {
  const n = d.all, head = headline(n)
  const steps = `${number(n)} steps apart.`, say = []
  if (n >= 1) {
    const l = [[Math.abs(d.light), `${much(Math.abs(d.light))}${d.light > 0 ? 'lighter' : 'darker'}`], [Math.abs(d.vivid), `${much(Math.abs(d.vivid))}${d.vivid > 0 ? 'more vivid' : 'grayer'}`], [Math.abs(d.hue), towards(d)], [Math.abs(d.glitter || 0), `with ${d.glitter > 0 ? 'more' : 'less'} glitter`]].filter((x) => x[0] > 0.7 && x[0] > n * 0.3 && x[1]).sort((a, b) => b[0] - a[0]).slice(0, 2).map((x) => x[1])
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
