// node tools/sounds/room.mjs: looks through many throws of the noise for the room that carries every note of the game equally well, and for the body that is even from the lowest to the highest sound. What it finds stands in src/sound/room.js.
import { body, room } from '../../src/sound/room.js'
const RATE = 44100, NOTES = [146.83, 220, 293.66, 329.63, 349.23, 369.99, 440, 493.88, 587.33, 739.99, 880, 1174.66]
/** How strongly a tone comes back, in decibels: both sides together, and a little below and above it as well, for no kalimba is quite in tune. */
const back = (sides, f) => { let sum = 0; for (const q of [0.994, 1, 1.006]) for (const d of sides) { const w = (2 * Math.PI * f * q) / RATE, c = 2 * Math.cos(w); let a = 0, b = 0; for (const x of d) { const s = x + c * a - b; b = a; a = s } sum += a * a + b * b - c * a * b } return 10 * Math.log10(sum / 6) }
const bands = Array.from({ length: 22 }, (_, i) => 160 * 2 ** (i / 3.4)).filter((f) => f < 12000)
for (const [name, make, tones, many] of [['room', room, NOTES, 500], ['body', body, bands, 500]]) {
  const all = Array.from({ length: many }, (_, i) => ({ seed: i + 1, at: tones.map((f) => back(make(i + 1), f)) })), mean = tones.map((_, k) => 10 * Math.log10(all.reduce((s, x) => s + 10 ** (x.at[k] / 10), 0) / many)) // what an average room does
  for (const x of all) { x.off = x.at.map((v, k) => v - mean[k]); x.most = Math.max(...x.off.map(Math.abs)) } all.sort((a, b) => a.most - b.most)
  const show = (x) => `${x.seed}: ${x.most.toFixed(1)} dB at most (${x.off.map((v) => v.toFixed(1)).join(' ')})`; console.log(name, '\n  best   ', show(all[0]), '\n  second ', show(all[1]), '\n  usual  ', show(all[many >> 1]), '\n  worst  ', show(all.at(-1)))
}
