// The icons and the picture for links, taken from the game itself: real paint, stirred once. node tools/pictures.mjs [address]   (needs the dev server: npm run dev)
import sharp from 'sharp'
import { browser, watchdog, quiet } from './browser.mjs'
const url = process.argv[2] || 'http://127.0.0.1:5341/', dog = watchdog(90), b = await browser()
const shot = async (w, h, d, before) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d }); quiet(p); await p.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 48271) % 2147483647) / 2147483647 }); await p.goto(url); await p.waitForFunction('window.app'); await p.addStyleTag({ content: '#snd,#acts,#past,#tally{display:none!important}' }); await p.waitForTimeout(7900); await p.evaluate(before); await p.waitForTimeout(900); const s = await p.screenshot(); await p.close(); return s }
const icon = await shot(1024, 1024, 1, () => { document.getElementById('words').style.display = 'none'; const l = app.layout.bind(app); app.layout = () => { l(); app.cam = { x: 0.02, y: -0.02, z: 6.9 } }; app.last = null })
const card = await shot(1200, 630, 2, () => { app.last = null })
await b.close(); clearTimeout(dog)
for (const [n, s] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180], ['favicon-32', 32], ['favicon-16', 16]]) await sharp(icon).extract(s < 100 ? { left: 150, top: 150, width: 724, height: 724 } : { left: 60, top: 60, width: 904, height: 904 }).resize(s).png({ palette: s > 100, quality: 92, effort: 10 }).toFile(`public/icons/${n}.png`)
await sharp(icon).resize(512).png({ palette: true, quality: 92, effort: 10 }).toFile('public/icons/icon-512-maskable.png'); await sharp(card).resize(1200, 630).jpeg({ quality: 88 }).toFile('public/card.jpg'); console.log('done')
