// What is to happen in a moment. A timer alone is not enough for that: on a tablet that has its hands full they come late or not at all, and then the game waited forever for its own words. So every picture and every touch looks as well whether something is due, and whichever comes first does it.
export class Soon {
  /** odd(name, error): is told when one of them goes wrong; the others are done all the same. */
  constructor(odd = () => {}) { Object.assign(this, { all: new Map(), odd, late: 0 }) }
  /** In so many milliseconds, once. A second one with the same name takes the place of the first. */
  in(name, ms, f) { this.not(name); this.all.set(name, { at: performance.now() + ms, f, timer: setTimeout(() => this.look(true), ms + 1) }) }
  not(name) { clearTimeout(this.all.get(name)?.timer); this.all.delete(name) }
  /** Is anything due? timer: it is a timer that asks. late: how long the slowest of them has kept the others waiting, in milliseconds. */
  look(timer = false) {
    const t = performance.now(); for (const [name, p] of [...this.all]) { if (t < p.at || this.all.get(name) !== p) continue; if (!timer || t - p.at > 100) this.late = Math.max(this.late, Math.round(t - p.at)); this.not(name); try { p.f() } catch (e) { this.odd(name, e) } }
  }
}
