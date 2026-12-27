// PNG to AVIF, large and small. node tools/studio/pack.mjs <folder with .png> [quality]
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'
const [src, q = 80, out = 'public/room'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
for (const f of fs.readdirSync(src).filter((f) => f.endsWith('.png'))) {
  const n = f.slice(0, -4), p = path.join(src, f); if (n === 'leaves') { const i = await sharp(p).grayscale().avif({ quality: 50, effort: 6 }).toFile(`${out}/leaves.avif`); console.log(n, i.size); continue }
  const m = await sharp(p).metadata(), low = n[0] === 'q', a = await sharp(p).removeAlpha().avif({ quality: +q, effort: 4, chromaSubsampling: '4:4:4' }).toFile(`${out}/${n}.avif`), b = low ? { size: 0 } : await sharp(p).removeAlpha().resize(Math.round(m.width / 2)).avif({ quality: +q, effort: 4, chromaSubsampling: '4:4:4' }).toFile(`${out}/${n}-s.avif`); console.log(n, m.width + 'x' + m.height, (a.size / 1024).toFixed(0), 'KB', low ? '' : (b.size / 1024).toFixed(0) + ' KB')
}
