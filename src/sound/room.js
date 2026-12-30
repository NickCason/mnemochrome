// The room everything sounds in, and the one body all the textures under the hand share: two short echoes made of noise. The noise is always the same (tools/sounds/room.mjs has chosen it among many), or a note would be twice as loud on some days as on others.
const { exp, floor, min, sqrt } = Math, RATE = 44100
const ROOM = 142, BODY = 309
const noise = (seed) => { let s = (seed * 7919 + 17) % 2147483647; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647) * 2 - 1; for (let i = 0; i < 9; i++) r(); return r }
/** A few early echoes from the table and the walls, and a short dull tail: left and right, 44100 numbers a second. */
export function room(seed = ROOM) {
  const r = noise(seed), n = floor(RATE * 0.75); return [0, 1].map((e) => { const d = new Float32Array(n); let l = 0; for (let i = 0; i < n; i++) { const t = i / RATE; l += (r() * exp(-t * 9.5) * 0.30 - l) * (1 - min(1, 0.10 + t * 1.6) * 0.86); d[i] = l } for (const [t, a] of [[0.0043, 0.5], [0.0091, -0.34], [0.0137, 0.30], [0.0212, -0.22], [0.0308, 0.17], [0.0423, -0.12]]) d[floor((t + e * 0.0011) * RATE)] += a; return d })
}
/** A few hundredths of a second, always equally loud. */
export function body(seed = BODY) {
  const r = noise(seed), n = floor(RATE * 0.11); return [0, 1].map(() => { const d = new Float32Array(n); let l = 0, w = 0; for (let i = 0; i < n; i++) { l += (r() - l) * 0.42; d[i] = l * exp((-i / RATE) * 34) * min(1, i / 90); w += d[i] * d[i] } return d.map((x) => x / sqrt(w)) })
}
/** The same for a device that counts another number of them in a second. */
export function buffer(c, sides) {
  const k = RATE / c.sampleRate, n = floor(sides[0].length / k), b = c.createBuffer(2, n, c.sampleRate); sides.forEach((s, e) => { const d = b.getChannelData(e); if (k === 1) return d.set(s); for (let i = 0; i < n; i++) { const x = i * k, j = floor(x); d[i] = (s[j] + ((s[j + 1] ?? 0) - s[j]) * (x - j)) * k } }); return b
}
