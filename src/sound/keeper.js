// Keeps the sound of a web app alive, and repairs it. This file needs no other one and knows nothing about the game around it: copy it into any app that makes its sound with the Web Audio API.
//
// On iPhones and iPads, most of all in apps on the Home Screen, that sound stops now and then, and only the first of these is ever announced:
//   1. It is "interrupted": a call, Siri, an alarm, another app. Asked to go on too early it does nothing, and then nobody asks again.
//   2. It says "running", but its time stands still: the system has switched the loudspeaker off while the app lay in the background (webkit.org/b/263627, webkit.org/b/276687).
//      resume() does nothing then, for it is running. Off and on again helps. Another context does not, as long as the first is still open: all of them share one loudspeaker.
//   3. Its time goes on, and still there is nothing to hear (webkit.org/b/291892). No program can notice that, only somebody who listens.
//   4. The device is set to silent. Then this kind of sound is silent too, unlike a video, unless the page says that playing sound is what it is there for.
// The first two are noticed here and put right: by itself if that is possible, otherwise with the next touch. For the other two there is mend(), which belongs behind a button that says "No sound?".
//
//   const keeper = new Keeper((context) => { /* build everything that sounds and connect it to context.destination */ }, { tell: (state) => { /* 'well', 'stopped', ... */ } })
//   button.onclick = async () => { const runs = await keeper.mend(); /* then ring a bell and ask whether it was heard */ }
//
// The function is called again for every new context, so it must be able to build everything anew. (AudioBuffers can be kept, they belong to no context.) Ask keeper.ready before you start a sound: what is started while time stands still would all come at once later.

const now = () => performance.now(), rest = (ms) => new Promise((done) => setTimeout(done, ms))
/** Asks for something that may be refused, at once or later. */
const please = (f) => { try { const p = f(); p?.catch?.(() => {}); return p } catch {} }
/** An iPhone or iPad. (An iPad says that it is a Mac, but no Mac can be touched.) */
export const apple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
/** Half a second of nothing, as a sound file. */
const silence = () => { const n = 4000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), word = (at, s) => [...s].forEach((c, i) => (b[at + i] = c.charCodeAt(0))); word(0, 'RIFF'); v.setUint32(4, 36 + n, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); word(36, 'data'); v.setUint32(40, n, true); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })) }

const STILL = 700 // so many milliseconds without the clock moving, and something is wrong

export class Keeper {
  /**
   * build(context): makes everything that sounds.
   * tell(state): is told whenever it changes. 'asleep': nobody has touched anything yet, and before that no browser allows a sound. 'starting', 'well', 'stopped', and 'refused': several new ones in a row have not started either.
   * aloud: also when the device is set to silent; other music pauses for it then.
   */
  constructor(build, { tell = () => {}, aloud = false } = {}) {
    Object.assign(this, { build, tell, aloud, c: null, state: 'asleep', log: [], seen: null, moved: 0, born: 0, asked: 0, next: 0, tries: 0, fails: 0, allowed: false, busy: false, hush: null, t0: now() })
    for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, (e) => this.touch(e), true)
    document.addEventListener('visibilitychange', () => (document.hidden ? this.away() : this.back()))
    for (const k of ['pageshow', 'focus']) addEventListener(k, () => this.look())
    please(() => navigator.audioSession?.addEventListener('statechange', () => { this._note(`session ${navigator.audioSession.state}`); this.look() }))
    setInterval(() => this.look(), 400)
  }
  /** Can a sound be started now? Its time goes on; or it has only just been made, and what is started now comes in a moment. */
  get ready() { const { c } = this, t = now(); return !!c && !document.hidden && (c.state === 'running' ? t - this.moved < STILL + 500 : t - this.born < 900) }
  /** Does its time go on? This is asked twice a second, with every touch, and by the app as often as it likes. */
  look() {
    const { c } = this, t = now(); if (!c || document.hidden || this.busy) return
    if (c.state === 'running') { const at = c.currentTime; if (at !== this.seen) { if (this.seen !== null) this.moved = t; this.seen = at } }
    if (t - this.moved < STILL) { if (c.state === 'running' && this.moved > this.born && this.state !== 'well') { this.tries = this.fails = this.asked = 0; this._say('well') } return }
    if (!this.allowed) return // nobody has touched the page yet, or the first finger is still down
    if (t - this.moved > 1600) this._say(this.fails > 2 ? 'refused' : 'stopped')
    if (t < this.next) return // (one that has been started with a touch may be started again without)
    this.next = t + Math.min(8000, 900 * 2 ** this.tries++); if (c.state === 'running') { this._note('stands still'); this.restart() } else { this._note(c.state); this.start() }
  }
  /** With every touch and key. A finger that comes down does not count for a browser yet, for it may only want to scroll; one that goes up does. */
  touch(e) {
    const strong = e.type !== 'pointerdown' || e.pointerType === 'mouse', t = now(); if (strong) this.allowed = true
    if (!this.c || this.c.state === 'closed') return this._anew('first')
    this.look(); if (!strong || this.busy || (this.c.state === 'running' && t - this.moved < STILL)) return
    // Asked for with a touch before, and it has not come: then a new one, for that is only allowed now. If new ones do not start either, not with every touch.
    if ((this.asked && t - this.asked > 500) || this.tries > 1) { if (t - this.born > (this.fails > 2 ? 12000 : 1200)) this._anew('it did not come back') } else { this.asked ||= t; if (this.c.state === 'running') this.restart(); else this.start() }
  }
  start() { please(() => this.c.resume()) }
  /** Off and on again. */
  async restart() {
    const { c } = this; if (this.busy) return; this.busy = true
    try { await Promise.race([c.suspend(), rest(300)]) } catch {} await rest(150) // (it does not always say when it is done)
    this.busy = false; if (this.c !== c || document.hidden) return; this.seen = null; this.next = Math.max(this.next, now() + 900); this.start()
  }
  /** Nobody is looking: then it is switched off before the system does it. */
  away() { if (!this.c) return; this._note('away'); please(() => this.c.suspend()); this.hush?.pause() }
  back() { if (!this.c) return; this._note(`back, ${this.c.state}`); const t = now(); Object.assign(this, { moved: t, tries: 0, asked: 0, next: t + 1200, busy: false }); if (this.hush && this.aloud) please(() => this.hush.play()); this.restart() }
  /** A new one. Only allowed while somebody touches the page. The old one is closed first, or the new one would get no loudspeaker either. */
  _anew(why) {
    const C = window.AudioContext || window.webkitAudioContext, old = this.c, t = now(); if (old) { old.onstatechange = null; please(() => old.close()) }
    this._note(`new, ${why}`); this._session(); let c; try { c = new C() } catch (e) { this.c = null; this._note(String(e.message || e).slice(0, 60)); return this._say('refused') }
    Object.assign(this, { c, seen: null, moved: t, born: t, next: t + 900, tries: 0, busy: false, asked: this.allowed ? t : 0, fails: this.fails + 1 }); c.onstatechange = () => { if (this.c !== c) return; if (c.state !== 'running') this._note(c.state); this.look() }
    this._say('starting'); this.build(c); if (this.allowed) this.start()
  }
  /** What kind of sound this is. If nobody says anything, an iPhone takes it for something that is only there by the way: silent when the phone is, and beside other music. */
  _session() {
    const s = navigator.audioSession; if (s) { if (this.aloud || s.type === 'playback') please(() => { s.type = this.aloud ? 'playback' : 'auto' }); return }
    if (!this.aloud) return void this.hush?.pause(); if (!apple()) return
    if (!this.hush) { this.hush = Object.assign(new Audio(silence()), { loop: true }); this.hush.setAttribute('playsinline', '') } please(() => this.hush.play()) // before version 16.4 it goes by whether a sound file is playing, even if there is nothing on it
  }
  /** Also when the device is set to silent, or not. */
  loudly(on) { this.aloud = on; this._session() }
  /** Somebody hears nothing. To be called from a click: everything is made anew, and from now on it also sounds when the device is set to silent. Says whether its time goes on afterwards. If it does and there is still nothing to hear, the cause lies outside: the volume, headphones that are still connected, the system itself. */
  async mend() {
    this.allowed = true; this.aloud = true; this.fails = 0; this._anew('by hand'); const { c } = this
    for (let k = 0; k < 32 && c && this.c === c; k++) { await rest(100); this.look(); if (this.state === 'well') return true } return false
  }
  _say(state) { if (state === this.state) return; this.state = state; this._note(state); this.tell(state) }
  _note(what) { const l = this.log, s = Math.round((now() - this.t0) / 100) / 10; if (l.at(-1)?.[1] === what) return; l.push([s, what]); if (l.length > 60) l.shift() }
  /** How it has fared, in one line, for whoever has to find out more. */
  get told() { const n = (w) => this.log.filter(([, x]) => x.startsWith(w)).length, { c } = this, s = navigator.audioSession; return [c ? c.state : 'none yet', this.state, c && `${c.currentTime.toFixed(0)} s at ${c.sampleRate}`, s ? `${s.type}${s.state ? ' ' + s.state : ''}` : this.hush ? 'with silence' : 'no session', ...['interrupted', 'stands still', 'new, it', 'new, by hand', 'refused'].map((w) => n(w) && `${w.replace('new, it', 'made anew')} ${n(w)}`)].filter(Boolean).join(', ') }
}
