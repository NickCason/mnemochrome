// What is said about a seam. Numbers become plain words; there are no points and no per cent.
import { PIGMENTS } from '../paint/pigments.js'
const much = (x) => (x < 1.5 ? 'a touch ' : x < 4 ? '' : 'much ')
/** Big words, and what stands below them. d: from apart(). */
export function verdict(d) {
  const n = d.all, head = n < 1 ? 'No seam.' : n < 2 ? 'Almost no seam.' : n < 5 ? 'A faint seam.' : n < 12 ? 'A seam.' : 'Two colors.'
  const steps = `${n < 9.95 ? n.toFixed(1) : Math.round(n)} steps apart.`, say = []
  if (n >= 1) {
    const l = [[Math.abs(d.light), `${much(Math.abs(d.light))}${d.light > 0 ? 'lighter' : 'darker'}`], [Math.abs(d.vivid), `${much(Math.abs(d.vivid))}${d.vivid > 0 ? 'more vivid' : 'grayer'}`], [Math.abs(d.hue), towards(d)]].filter((x) => x[0] > 0.7 && x[0] > n * 0.3 && x[1]).sort((a, b) => b[0] - a[0]).slice(0, 2).map((x) => x[1])
    if (l.length) say.push(`Yours is ${l.join(' and ')}.`)
  }
  return { head, steps, say: say.join(' ') }
}
const HUES = [[20, 'pink'], [50, 'red'], [75, 'orange'], [105, 'yellow'], [135, 'lime'], [170, 'green'], [215, 'teal'], [265, 'blue'], [300, 'violet'], [345, 'magenta'], [380, 'pink']]
/** Which way the hue has turned, by the name of the hue it turned to. */
function towards(d) {
  if (Math.min(d.C1, d.C2) < 6) return null
  const up = d.hue > 0, i = HUES.findIndex((h) => d.h1 < h[0] - 14 + (up ? 0 : 0)), at = i < 0 ? HUES.length - 1 : i, near = HUES[(at + (up ? 0 : HUES.length - 2)) % HUES.length]
  return `${much(Math.abs(d.hue))}closer to ${near[1]}`
}
/** A recipe as shares, the largest first. */
export const recipe = (parts) => { const n = Object.values(parts).reduce((a, b) => a + b, 0) || 1; return Object.entries(parts).filter(([, v]) => v / n > 0.003).map(([key, v]) => ({ key, name: PIGMENTS[key].name, share: v / n })).sort((a, b) => b.share - a.share) }
