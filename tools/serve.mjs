// node tools/serve.mjs [folder] [port]: serves a folder as it is. The source needs no build step to run.
// DIAG=1: a page asked for with ?diag tells how it fared and sends a picture of itself, for browsers on other machines; &js= (base64) is run in it after four seconds.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(process.argv[2] || '.'), port = +(process.argv[3] || 5340)
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2' }
// TEMPO=1: every page also tells now and then how fast it runs while somebody works on it; it goes to shots/tempo.log.
const TEMPO = `<script>{ let l = 0, f = [], w = []; const r = (t) => { if (l) { const d = t - l; f.push(d); if (window.app?.knife.down) w.push(d) } l = t; requestAnimationFrame(r) }, m = (a) => { a.sort((x, y) => x - y); return a.length ? [a[a.length >> 1], a[Math.floor(a.length * 0.95)]].map((x) => +x.toFixed(1)) : null }; requestAnimationFrame(r); setInterval(() => { if (w.length > 40) fetch('tempo', { method: 'POST', body: JSON.stringify({ all: m(f), working: m(w), n: w.length, size: [innerWidth, innerHeight, devicePixelRatio], gpu: app.gl.getParameter(app.gl.RENDERER) }) }).catch(() => {}); f = []; w = [] }, 8000) }</script>`
const DIAG = `<script>window.__bad=[];window.__links=[];addEventListener('error',e=>{if(e.target&&e.target!==window)__bad.push('did not load: '+(e.target.src||e.target.href))},true);addEventListener('error',e=>__bad.push(String(e.message).slice(0,2500)));addEventListener('unhandledrejection',e=>__bad.push(String(e.reason&&e.reason.message||e.reason).slice(0,2500)));window.__when={};{const now=(k)=>{__when[k]??=Math.round(performance.now())},g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){if(/webgl/.test(a[0])){now('context');const c=g.apply(this,a);now('has context');return c}return g.apply(this,a)};let A;Object.defineProperty(window,'app',{configurable:true,get:()=>A,set:(v)=>{A=v;now('app');const f=v.frame.bind(v);v.frame=(d)=>{f(d);if(!__when['first picture']){now('first picture');v.gl.readPixels(0,0,1,1,6408,5121,new Uint8Array(4));now('and it is there')}else now('second picture')}}})}
addEventListener('load',()=>{const f=[];let l=0,first=0;const r=(t)=>{if(window.app){if(!first)first=performance.now();if(l)f.push(t-l);l=t}requestAnimationFrame(r)};requestAnimationFrame(r);const Q=new URLSearchParams(location.search);if(Q.has('run'))fetch('/run.js').then(r=>r.text()).then(t=>setTimeout(()=>{try{(0,eval)(t)}catch(e){__bad.push('run: '+e.message)}},2500));if(Q.get('js'))setTimeout(()=>{try{(0,eval)(atob(Q.get('js')))}catch(e){__bad.push('js: '+e.message)}},4000);const after=+(Q.get('after')||14)*1000,post=(b)=>fetch('/diag',{method:'POST',body:b}),med=(a)=>{a=[...a].sort((x,y)=>x-y);return a.length?[a[a.length>>1],a[Math.floor(a.length*.95)]].map(x=>+x.toFixed(1)):null};
setTimeout(()=>{const A=window.app,g=A&&A.gl;if(A){A.frame(1e-3);post(A.gl.canvas.toDataURL('image/jpeg',.88))}post(JSON.stringify({ua:navigator.userAgent.slice(-24),first:Math.round(first),last:med(f.slice(-150)),fps:f.length?+(1000/(f.slice(-150).reduce((a,b)=>a+b,0)/Math.min(150,f.length))).toFixed(1):0,size:A&&[A.gl.canvas.width,A.gl.canvas.height],on:A&&A.glass.on.map(x=>+x.toFixed(2)),win:[innerWidth,innerHeight,devicePixelRatio],gpu:g&&g.getParameter(g.RENDERER),err:g&&g.getError(),links:__links.filter(x=>x[1]>40),when:(()=>{const n=performance.getEntriesByType('navigation')[0];return{'html here':Math.round(n.responseEnd),'last file':Math.round(Math.max(...performance.getEntriesByType('resource').map(x=>x.responseEnd))),ready:Math.round(n.domContentLoadedEventEnd),...__when}})(),bad:__bad}))},after)});</script>`
http.createServer((q, r) => {
  if (process.env.DIAG) { const t = Date.now(); r.on('close', () => console.log(q.method, q.url.slice(0, 60), r.statusCode, r.writableFinished ? 'sent' : 'CUT OFF', Date.now() - t + ' ms')) }
  const u = new URL(q.url, 'http://x')
  if (q.method === 'POST' && u.pathname.endsWith('/tempo')) { let b = ''; q.on('data', (d) => (b.length < 2000 ? (b += d) : 0)); q.on('end', () => { fs.appendFileSync('shots/tempo.log', new Date().toISOString() + ' ' + b.replace(/\s+/g, ' ') + '\n'); r.writeHead(204).end() }); return }
  if (process.env.DIAG && u.pathname === '/run.js') return void r.writeHead(200, { 'content-type': 'text/javascript' }).end(fs.readFileSync(process.env.RUN || 'shots/run.js'))
  if (process.env.DIAG && q.method === 'POST' && u.pathname === '/diag') { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { if (b.startsWith('data:image')) { fs.writeFileSync('scratch-win.jpg', Buffer.from(b.split(',')[1], 'base64')); console.log('picture', b.length) } else console.log('DIAG', b); r.writeHead(204).end() }); return }
  const send = (p, second) => {
    if (p.endsWith(path.sep) || p === root) p = path.join(p, 'index.html')
    fs.readFile(p, (e, d) => {
      if (e) return second ? r.writeHead(404).end('not here') : send(path.normalize(path.join(root, 'public', decodeURIComponent(u.pathname))), true)
      if (process.env.TEMPO && p.endsWith('index.html')) d = String(d).replace('</head>', TEMPO + '</head>')
      if (process.env.DIAG && u.searchParams.has('diag') && p.endsWith('index.html')) d = String(d).replace('</head>', DIAG + '</head>')
      r.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'application/octet-stream', 'cache-control': /\/assets\//.test(p) ? 'max-age=31536000, immutable' : 'no-cache' }).end(d)
    })
  }
  const p = path.normalize(path.join(root, decodeURIComponent(u.pathname)))
  if (!p.startsWith(root)) return r.writeHead(403).end()
  send(p)
}).listen(port, process.env.HOST || '127.0.0.1', () => console.log('serving', root, 'on', port))
