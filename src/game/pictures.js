// The buttons show what they do: small drawings in ink, and each of them does it once when one points at it.
const S = (inner) => `<svg viewBox="0 0 48 40" aria-hidden="true">${inner}</svg>`, BLOB = 'M24 12c6.5-1.4 12 2 12 8.2 0 6-5.2 8.8-11.6 8.8C17.6 29 12 26.4 12 20.4 12 15 17.4 13.4 24 12z'
const HEAD = (x, y, a, s = 1) => `<path d="M0 0l-5 -3.6v7.2z" transform="translate(${x} ${y}) rotate(${a}) scale(${s})"/>`
export const PICTURE = {
  // the glass turns over, and there is the color
  'Look at the color': S(`<g class="turn"><path class="glass" d="M13 9h22v22H13z"/><path class="far" d="M13 9h22v22H13z"/></g><path class="line" d="M37 7.5c5.5 3.4 7.4 9 5.6 14.6"/>${HEAD(42, 25, 112)}`),
  'Flip it over': S(`<g class="turn"><path class="glass" d="M13 9h22v22H13z"/><path class="far" d="M13 9h22v22H13z"/></g><path class="line" d="M37 7.5c5.5 3.4 7.4 9 5.6 14.6"/>${HEAD(42, 25, 112)}`),
  // from all sides into one heap
  Gather: S(`<circle cx="24" cy="20" r="6.6"/><g class="in"><g class="a"><circle cx="6.5" cy="9" r="2.6"/><path class="line" d="M10.5 11.6l5 3.2"/>${HEAD(17.4, 16, 33, 0.8)}</g><g class="b"><circle cx="41.5" cy="9" r="3"/><path class="line" d="M37.5 11.6l-5 3.2"/>${HEAD(30.6, 16, 147, 0.8)}</g><g class="c"><circle cx="6.5" cy="31" r="3"/><path class="line" d="M10.5 28.4l5 -3.2"/>${HEAD(17.4, 24, -33, 0.8)}</g><g class="d"><circle cx="41.5" cy="31" r="2.4"/><path class="line" d="M37.5 28.4l-5 -3.2"/>${HEAD(30.6, 24, 213, 0.8)}</g></g>`),
  // cut in two, and one half goes over the edge
  'Slice off half': S(`<clipPath id="r"><path d="M27 0h30v40H27z"/></clipPath><clipPath id="l"><path d="M-9 0h32v40H-9z"/></clipPath><g transform="translate(3 0)"><path d="${BLOB}" clip-path="url(#r)" transform="translate(-1 0)"/></g><g class="off"><path class="pale" d="${BLOB}" clip-path="url(#l)" transform="translate(-3 0)"/><path class="line" d="M7 34.5h9"/>${HEAD(5, 34.5, 180, 0.9)}</g><path class="line cut" d="M26 4v32"/>`),
  // the last drop goes back
  Undo: S(`<path class="drop" d="M26 15c3.6 4.6 5.6 7.4 5.6 10.2a5.6 5.6 0 0 1-11.2 0c0-2.8 2-5.6 5.6-10.2z"/><path class="line" d="M37.5 27.5C40 15.5 31.500 6.500 20.500 8.500c-3.600.7-6.600 2.700-8.700 5.500"/>${HEAD(9.6, 17.4, 128, 1.15)}`),
  // a cloth goes over it
  'Wipe clean': S(`<path class="smear" d="M6 25.500c3-2 7 1.500 10.500 0s7-1.500 10 0 8-1 14.500.5v6c-5 1.200-9.500-.6-13 .6s-8 .8-11.500-.4-7.500.8-10.500-.7z"/><g class="cloth"><path class="paper" d="M9 7.500l15-2.500 4.500 13-16 4z"/><path d="M9 7.500l15-2.500 1.700 4.900L10.600 13z"/></g>`),
  // paint in a mist on a board
  'Spray it': S(`<path d="M2 14.500c0-1.500 1-2.500 2.500-2.500h13l4.500 2.200v2.600L17.500 19h-13C3 19 2 18 2 16.500z"/><path d="M8 5.500h7V12H8z"/><g class="mist"><circle cx="26.500" cy="15.500" r="1.300"/><circle cx="30" cy="12.500" r="1.200"/><circle cx="30.300" cy="17.800" r="1.400"/><circle cx="34" cy="10" r="1.200"/><circle cx="34.300" cy="15.300" r="1.500"/><circle cx="34" cy="20.700" r="1.200"/></g><path d="M38.500 4h5v32h-5z"/><path class="line" d="M6 19.500c-1.500 6 0 10 3 13"/>`),
  // the knife goes round without a hand
  'Stir by itself': S(`<path class="line" d="M24 20.500c0-1.800 2.600-1.900 3 .2.500 2.800-2.800 4.400-5.600 3.300-3.700-1.500-4.100-6.300-1.200-8.900 4-3.500 10.300-1.900 12.200 2.900 2.500 6.200-1.800 12.900-8.400 13.500"/>${HEAD(21.5, 31.7, 182)}`),
  Stop: S(`<path d="M15.500 10.500h6.200v19h-6.200zM26.300 10.500h6.200v19h-6.200z"/>`),
  // three others
  'Other colors': S(`<g class="in"><circle cx="16" cy="25.500" r="6.400"/><circle class="pale" cx="31.500" cy="26" r="6.400"/><circle cx="24" cy="12.500" r="6.400" style="fill:none;stroke:#1c1712;stroke-width:2.200"/></g>`),
  Back: S(`<path class="line" d="M35 20H15"/>${HEAD(12.5, 20, 180, 1.35)}`),
  Scraper: S(`<path d="M8 6h32v3.500L30.500 18h-13L8 9.500z"/><path class="pale" d="M19 19.500h10l1 12.500a5.500 5.500 0 0 1-12 0z"/>`),
  Knife: S(`<path d="M24 2.500c4.500 4.500 5 10 1.800 17h-3.600C19 12.500 19.500 7 24 2.500z"/><path class="pale" d="M22.300 21h3.400l1.500 14a3.200 3.200 0 0 1-6.400 0z"/>`)
}
