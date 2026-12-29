// Real things to see a color on: each was taken in every light twice, its paint once black and once white (tools/studio/things.py). What lies between the two is straight, so any color can be put in, and what it sends on to the table comes along.
import { Program } from '../gl/gl.js'
import * as S from './shaders.js'
export const THINGS = { car: { name: 'Toy car', on: 'On a toy car.', at: [0.665, 0.45], near: 1.5 }, guitar: { name: 'Guitar', on: 'On a guitar.', at: [0.6, 0.45], near: 1.45 }, mug: { name: 'Mug', on: 'On a mug.', at: [0.635, 0.47], near: 1.8 }, wall: { name: 'Wall', on: 'On a wall.', at: [0.52, 0.5], near: 1.75 } }
const TO = {car: {day: [-0.752, 0.533], lamp: [0.719, 0.433], tube: [0.01, 0.016], candle: [0.902, 0.518]}, mug: {day: [-0.876, 0.528], lamp: [0.711, 0.444], tube: [0.006, 0.022], candle: [1.02, 0.008]}, guitar: {day: [-0.847, 0.641], lamp: [0.75, 0.587], tube: [0.011, 0.326], candle: [0.594, 0.99]}, wall: {day: [-1.56, -0.92], lamp: [1.596, -0.514], tube: [0.159, -0.794], candle: [-0.697, -4.065]}} // where the light of each picture comes from, for paints that hold flakes
const MORE = { mug: { candle: 2.1, lamp: 1.35 }, car: { candle: 1.35, lamp: 1.2 }, guitar: { day: 1.1 } } // some of them stand a little dark
const NONE = { matt: [0.5, 0.5, 0.5], face: [0, 0, 0], mid: [0, 0, 0], flop: [0, 0, 0], spark: [0, 0, 0, 0] }
const THING_F = `${S.COMMON}uniform sampler2D uB0,uW0,uB1,uW1,uTurn;uniform vec4 uRect;uniform vec3 uL0,uL1,uMatt[2],uFaceT[2],uMidT[2],uFlopT[2];uniform vec4 uSparkT[2];uniform vec3 uShow;uniform vec2 uWin;in vec2 vUv,x;out vec4 o;                      // rect: where the picture lies in the window; show: where the line stands, how bright it is, how dark it grows towards the words
vec3 un(vec3 t){return 1.25*t*t*t;}
/** How the surface lies. The picture knows that only in small steps, and paint that changes its color with the light would show every one of them: so neighbors that hardly differ are taken together. */
vec3 lies(vec2 u,vec3 t){vec2 e=1./vec2(textureSize(uTurn,0));float s=hash(gl_FragCoord.xy)*6.28;vec4 a=vec4(t,1.);for(int i=0;i<9;i++){float k=s+float(i)*2.4,r=3.+float(i)*2.6;vec3 v=un(textureLod(uTurn,u+e*r*vec2(cos(k),sin(k)),0.).rgb);a+=vec4(v,1.)*step(length(v-t),.045);}return a.xyz/a.w;}
void main(){vec2 w=vec2(vUv.x,1.-vUv.y)*uWin,u=(w-uRect.xy)/uRect.zw,e=min(u,1.-u)*uRect.zw;float in_=smoothstep(0.,uWin.x<uWin.y?26.:1.,min(e.x+(uRect.z>uWin.x-1.?99.:0.),e.y+(uRect.w>uWin.y-1.?99.:0.)));
  if(in_<=0.){o=vec4(screen(vec3(.0035,.0022,.0016)/uLamp),1.);return;}
  int k=w.x<uShow.x?0:1;vec3 t=un(textureLod(uTurn,u,0.).rgb),b0=un(textureLod(uB0,u,0.).rgb),w0=un(textureLod(uW0,u,0.).rgb),b1=un(textureLod(uB1,u,0.).rgb),w1=un(textureLod(uW1,u,0.).rgb),d0=max(w0-b0,0.)/.8,d1=max(w1-b1,0.)/.8;vec3 matt=k==0?uMatt[0]:uMatt[1],c=(b0+d0*matt)*uL0+(b1+d1*matt)*uL1;
  float m=smoothstep(.35,.8,t.z);Gleam g=Gleam(k==0?uFaceT[0]:uFaceT[1],k==0?uMidT[0]:uMidT[1],k==0?uFlopT[0]:uFlopT[1],k==0?uSparkT[0]:uSparkT[1]);
  if(m>.01&&gleams(g)){t=lies(u,t);vec2 n=t.xy/max(t.z,.2)*2.-1.;float l=dot(n,n);if(l>.98)n*=.99/sqrt(l);c+=m*flakes(g,vec3(n,sqrt(max(1.-dot(n,n),.02))),u*vec2(17.,-10.6),0.,vec3(0.,0.,-1.))*(1.+.2*smoothstep(.7,1.,g.spark.z))*(d0*uL0+d1*uL1);}
  c*=mix(1.,uShow.z,smoothstep(.46,.08,vUv.x)*step(uWin.y,uWin.x));
  float r=abs(w.x-uShow.x);c=mix(c,c*.55,smoothstep(9.,1.,r)*.6);c=mix(c,vec3(.95,.93,.88)*max(uLamp.g,.5),smoothstep(1.6,.6,r));
  o=vec4(screen(c*uShow.y*in_/uLamp)+(hash(gl_FragCoord.xy+fract(uT))-.5)/255.,1.);}`
export class Things {
  constructor(gl) { Object.assign(this, { gl, p: null, all: new Map() }) }
  /** Its program is only made when somebody is likely to want it. */
  ready() { this.p ||= { thing: new Program(this.gl, S.FULL, THING_F, 'thing') }; return this.p }
  /** Lets go of the pictures of all the others. */
  keep(name) { for (const [n, e] of this.all) if (e.t && !(name && n.startsWith(name + '_'))) { this.gl.deleteTexture(e.t.t); this.all.delete(n) } }
  /** One of the pictures: sent for when it is first asked for. */
  get(name, room) {
    let e = this.all.get(name); if (!e) this.all.set(name, (e = { t: null })); return e.t || room.send(e, `${import.meta.env?.BASE_URL || '/'}things/${name}${room.size === '-s' ? '-s' : ''}.avif?1`, () => this.all.get(name) === e)
  }
  has(thing, light, room) { return [`${thing}_${light}_black`, `${thing}_${light}_white`, `${thing}_turn`].map((n) => !!this.get(n, room)).every(Boolean) }
  /** How the picture lies in the window: it fills a wide one; on a phone it is a band, as wide as the thing. top: where that begins. */
  fit(thing, w, h, top) { const { at, near } = THINGS[thing]; if (w >= h) { const W = Math.max(w, h * 1.6), H = W / 1.6; return [(w - W) * at[0], (h - H) * at[1], W, H] } const room = h * 0.71 - top, H = Math.min((w * near) / 1.6, room), W = H * 1.6; return [Math.max(w - W, Math.min(0, w / 2 - at[0] * W)), top + (room - H) / 2, W, H] }
  /** split: where the line stands (points of the window); here, yours: the two colors in this light; lights: [name, how much, its white]. */
  draw(canvas, table, { thing, split, here, yours, lights, bright, top }) {
    const { gl } = this, { room } = table, w = innerWidth, h = innerHeight, rect = this.fit(thing, w, h, top), L = lights.filter(([n]) => this.has(thing, n, room)).map(([n, m, w]) => [n, m * (MORE[thing]?.[n] || 1), w]).sort((a, b) => b[1] - a[1]).slice(0, 2), of = (n, k) => this.get(`${thing}_${n}_${k}`, room), two = (k) => [here || NONE, yours || NONE].flatMap((c) => c[k]), main = L[0]?.[0] || lights[0][0]
    gl.bindVertexArray(table.none); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); const none = room.none, a = L[0], b = L[1]
    this.ready().thing.use({ uView: [0, 0, w, h], uLean: table.lean, ...table.light, uTo: TO[thing][main], uT: table.t % 7, uPx: (17 / rect[2]) * (w / canvas.width), uRect: rect, uWin: [w, h], uB0: a ? of(a[0], 'black') : none, uW0: a ? of(a[0], 'white') : none, uB1: b ? of(b[0], 'black') : none, uW1: b ? of(b[0], 'white') : none, uTurn: this.get(`${thing}_turn`, room) || none, uL0: a ? a[2].map((x) => x * a[1]) : [0, 0, 0], uL1: b ? b[2].map((x) => x * b[1]) : [0, 0, 0], uMatt: two('matt'), uFaceT: two('face'), uMidT: two('mid'), uFlopT: two('flop'), uSparkT: two('spark'), uShow: [split, bright, 0.42] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
}
