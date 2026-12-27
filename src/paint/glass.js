// Paint on a sheet of glass. Every spot knows how much of each paint lies on it (up to seven) and how its surface is furrowed. A knife drags it along, shears it and leaves ridges;
// what it does not touch stays where it is, as paint does. Lengths in centimetres. The colour of a mixture never comes from here: that is reckoned from what was squeezed out.
import { Program, texture, target, bind, QUAD, Readback } from '../gl/gl.js'

const HEAD = `uniform sampler2D uA,uB;uniform vec2 uSize;in vec2 vUv;layout(location=0) out vec4 a;layout(location=1) out vec4 b;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float thick(vec4 a,vec4 b){return dot(a,vec4(1.))+b.x+b.y+b.z;}
`
// The blade goes from uFrom to uTo. Paint sticks to it and to the glass, so it comes along only in part, flows round the ends of the blade and closes behind it.
const STROKE = HEAD + `uniform vec2 uFrom,uTo,uDir;uniform vec4 uBlade;uniform float uSeed,uWay;uniform vec4 uTrueA,uTrueB;     // blade: half its length, how broad, how much it takes along, how well it blends; way: how far this stroke has come
// The way the paint goes round the blade, as a stream function: whatever is drawn from it neither gathers nor thins out by itself. Five round pieces side by side make the blade.
float stream(vec2 r,vec2 m,vec2 n,float R,float L){float p=0.;for(int i=-2;i<=2;i++){vec2 k=r-n*(L*.5*float(i));p+=(m.x*k.y-m.y*k.x)*R*R/max(dot(k,k),R*R);}
  float far=length(vec2(dot(r,vec2(-n.y,n.x)),max(0.,abs(dot(r,n))-L)))/R,w=1.-clamp((far-1.4)/2.2,0.,1.);return p*w*w*(3.-2.*w);}
void main(){
  vec2 x=(vUv-.5)*uSize,m=uTo-uFrom,mid=(uFrom+uTo)*.5;float l=max(length(m),1e-5);vec2 t=uDir,n=vec2(-t.y,t.x),r=x-mid;                 // the blade turns into a new direction little by little
  float R=uBlade.y,L=uBlade.x,E=.012,wide=1.;{float s=0.;for(int i=-2;i<=2;i++){float k=L*.5*float(i);s+=k*k<R*R?1.:-R*R/(k*k);}wide=s;}       // how much of the way the middle would go
  vec2 d=vec2(stream(r+vec2(0.,E),m,n,R,L)-stream(r-vec2(0.,E),m,n,R,L),stream(r-vec2(E,0.),m,n,R,L)-stream(r+vec2(E,0.),m,n,R,L))/(2.*E)*uBlade.z/wide;
  vec2 e=1./uSize,from=vUv-d*e;vec4 a0=texture(uA,from),b0=texture(uB,from);
  // right under the blade it is sheared: blended along the stroke, hardly across it
  float along=dot(r,t),across=dot(r,n),under=smoothstep(1.15,.75,abs(along)/R)*smoothstep(1.08,.92,abs(across)/L);
  if(under>.001){
    vec4 a1=vec4(0.),b1=vec4(0.);float s=0.;for(int i=-4;i<=4;i++){float k=float(i)/4.,g=exp(-2.*k*k);vec2 o=(t*k*R*.85+n*(noise(vec2(across*26.,uSeed+float(i)))-.5)*.05*R)*e;a1+=g*texture(uA,from+o);b1+=g*texture(uB,from+o);s+=g;}
    a1/=s;b1/=s;float bl=under*uBlade.w,h=thick(a1,b1);
    a1=mix(a1,uTrueA*h,.035);b1.xyz=mix(b1.xyz,uTrueB.xyz*h,.035);                    // what is blended long enough is what was squeezed out
    a0=mix(a0,a1,bl);b0.xyz=mix(b0.xyz,b1.xyz,bl);b0.w=mix(b0.w,b1.w*.86,under*.75);
  }
  float h=thick(a0,b0);
  // furrows in the direction of the stroke, and a ridge at either end of the blade
  float bend=.10*sin(uWay*.9+uSeed),q=across+bend*.05,fur=(noise(vec2(q*11.+uSeed*3.,uWay*.12))-.5)*.040+(noise(vec2(q*31.+uSeed,uWay*.2))-.5)*.020;
  float rid=exp(-pow((abs(across)-L*1.0)/(.20*R),2.))*smoothstep(1.2,.3,abs(along)/R)*l/R*.060;
  b0.w=mix(b0.w,fur-.006,under*(1.-exp(-l/R*3.2)))+rid;b0.w=clamp(b0.w,-1.1*h,min(.10,.65*h));                 // no furrow is deeper than the paint, and none stands higher than there is paint for
  float dry=smoothstep(.0014,.0036,h);a0*=dry;b0*=dry;                                   // a film as thin as that tears
  a=max(a0,0.);b=vec4(max(b0.xyz,0.),b0.w);
}`
// A rope of paint, laid down bit by bit.
const SQUEEZE = HEAD + `uniform vec4 uP,uAddA,uAddB;void main(){                            // P: where, how thick the rope, how much of it (as height)
  vec2 x=(vUv-.5)*uSize-uP.xy;float r=length(x)/uP.z,k=r<1.?1.-r*r:0.;k*=mix(1.,sqrt(max(k,0.)),.35);vec4 a0=texture(uA,vUv),b0=texture(uB,vUv);float on=smoothstep(1.,.8,r);
  a=a0+uAddA*k*uP.w;b=vec4(b0.xyz+uAddB.xyz*k*uP.w,b0.w*(1.-.5*on));}`
// A cloth goes over it; a trace stays behind, and soon that is gone too.
const WIPE = HEAD + `uniform vec4 uP;void main(){vec2 x=(vUv-.5)*uSize;float d=dot(x-uP.xy,uP.zw),s=noise(vec2(dot(x,vec2(-uP.w,uP.z))*9.,d*.4)),k=smoothstep(.5,-.5,d);k=1.-k*mix(.985,.90,s*s);a=texture(uA,vUv)*k;b=texture(uB,vUv)*k;}`
// All of it is drawn to the middle, turning, and becomes one.
const GATHER = HEAD + `uniform vec4 uTrueA,uTrueB;uniform vec3 uG;void main(){vec2 x=(vUv-.5)*uSize;float r=length(x);vec2 q=x*(1.+uG.x);float c=cos(uG.y*exp(-r*.35)),s=sin(uG.y*exp(-r*.35));q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  vec2 u=q/uSize+.5;vec4 a0=vec4(0.),b0=vec4(0.);for(int i=0;i<4;i++){float k=float(i)*1.5708+r;vec2 o=vec2(cos(k),sin(k))*.05/uSize;a0+=texture(uA,u+o)*.25;b0+=texture(uB,u+o)*.25;}
  float in_=step(max(abs(u.x-.5),abs(u.y-.5)),.5),h=thick(a0,b0)*in_;a=mix(a0*in_,uTrueA*h,uG.z);b=vec4(mix(b0.xyz*in_,uTrueB.xyz*h,uG.z),b0.w*.9*in_);}`
// Where a heap is too steep it slumps: a little of the difference goes to the next spot, and just as much arrives there. Nothing comes from nowhere.
const SLUMP = HEAD + `void main(){vec2 n=vec2(textureSize(uA,0)),e=1./n;float steep=1.05*uSize.x/n.x;vec4 a0=texture(uA,vUv),b0=texture(uB,vUv);float h=thick(a0,b0);a=a0;b=b0;
  for(int i=0;i<8;i++){vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):i==3?vec2(0.,-1.):i==4?vec2(1.,1.):i==5?vec2(-1.,1.):i==6?vec2(1.,-1.):vec2(-1.,-1.),u=vUv+o*e;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;
    vec4 a1=texture(uA,u),b1=texture(uB,u);float h1=thick(a1,b1),d=h1-h,q=.10*max(0.,abs(d)-steep*length(o));if(q<=0.)continue;
    if(d>0.){float k=q/h1;a+=a1*k;b.xyz+=b1.xyz*k;}else{float k=q/h;a-=a0*k;b.xyz-=b0.xyz*k;}}a=max(a,0.);b.xyz=max(b.xyz,0.);}`
// Weighing: the glass in sixty by sixty fields; and what is found wanting is given back where the paint lies.
const WEIGH = HEAD + `void main(){ivec2 n=textureSize(uA,0)/60,p=ivec2(gl_FragCoord.xy)*n;a=vec4(0.);b=vec4(0.);for(int y=0;y<n.y;y+=2)for(int x=0;x<n.x;x+=2){a+=texelFetch(uA,p+ivec2(x,y),0);b+=texelFetch(uB,p+ivec2(x,y),0);}}`
const GIVE = HEAD + `uniform vec4 uMulA,uMulB;void main(){vec4 b0=texture(uB,vUv);a=texture(uA,vUv)*uMulA;b=vec4(b0.xyz*uMulB.xyz,b0.w);}`
// How high the surface is, and the same softly: for light and shadow.
const HEIGHT = `uniform sampler2D uA,uB;in vec2 vUv;out vec4 o;void main(){vec4 a=texture(uA,vUv),b=texture(uB,vUv);float h=dot(a,vec4(1.))+b.x+b.y+b.z;o=vec4(max(0.,h+b.w),h,0.,1.);}`
const SOFT = `uniform sampler2D uS;uniform vec2 uD;in vec2 vUv;out vec4 o;void main(){float s=0.;for(int i=-4;i<=4;i++){float k=float(i);s+=texture(uS,vUv+uD*k).x*exp(-k*k*.13);}o=vec4(s/4.79,0.,0.,1.);}`

export class Glass {
  static programs(gl) { const P = (f, n) => new Program(gl, QUAD, f, n); return { stroke: P(STROKE, 'stroke'), squeeze: P(SQUEEZE, 'squeeze'), wipe: P(WIPE, 'wipe'), slump: P(SLUMP, 'slump'), weigh: P(WEIGH, 'weigh'), give: P(GIVE, 'give'), gather: P(GATHER, 'gather'), height: P(HEIGHT, 'height'), soft: P(SOFT, 'soft') } }
  /** w, h: how large the sheet is; fine: so many points to a centimetre. */
  constructor(gl, programs, w = 12, h = 12, fine = 80) {
    Object.assign(this, { gl, p: programs, w, h, W: Math.round(w * fine), H: Math.round(h * fine), fine, dirty: true, all: Array(7).fill(0), seed: 1, way: 0 })
    const two = () => { const t = [0, 1].map(() => texture(gl, this.W, this.H, 'rgba16f', { linear: true })); return { t, f: target(gl, t) } }
    this.s = [two(), two()]; const q = [this.W >> 2, this.H >> 2]
    this.high = texture(gl, this.W, this.H, 'rg16f', { linear: true }); this.highF = target(gl, [this.high]); this.low = [0, 1].map(() => texture(gl, ...q, 'r16f', { linear: true })); this.lowF = this.low.map((t) => target(gl, [t]))
    this.scale_ = [0, 1].map(() => texture(gl, 60, 60, 'rgba32f')); this.scaleF = this.scale_.map((t) => target(gl, [t])); this.bothF = target(gl, this.scale_); this.back = [0, 1].map(() => new Readback(gl, 60, 60)); this.gen = 0; this.next = 0; this.sums = []
    this.clear()
  }
  /** One moment for the paint by itself: heaps slump, and now and then it is weighed. now: seconds. */
  settle(now) {
    if (this.moved > 0) { this.moved--; this._pass('slump', {}) }
    this.back.forEach((r, i) => r.poll((d, gen) => { if (gen !== this.gen) return; const s = [0, 0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let c = 0; c < 4; c++) s[c] += d[k + c]; (this.sums[i] = s), i && this._right() }))
    if (this.moved > 0 && now > this.next && this.all.some((x) => x > 0)) { this.next = now + 0.25; const { gl, p } = this; bind(gl, this.bothF); p.weigh.use({ uA: this.a, uB: this.b, uSize: [this.w, this.h] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.asked = [...this.all]; this.back.forEach((r, i) => r.request(this.scaleF[i], this.gen)) }
  }
  /** What the scale says, against what was squeezed out. */
  _right() {
    const [a, b] = this.sums; if (!a || !b) return; const one = (4 * this.w * this.h) / (this.W * this.H), is = [...a, ...b].map((x) => x * one), m = this.asked.map((v, i) => (v > 0.02 && is[i] > 1e-3 ? Math.max(0.9, Math.min(1.12, v / is[i])) : 1)); this.weight = is
    if (m.some((x) => Math.abs(x - 1) > 0.004)) this._pass('give', { uMulA: m.slice(0, 4), uMulB: [...m.slice(4, 7), 1] })
  }
  clear() { this.gen++; const { gl } = this; for (const s of this.s) { bind(gl, s.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) } this.all.fill(0); this.dirty = true }
  get a() { return this.s[0].t[0] }
  get b() { return this.s[0].t[1] }
  /** What the whole of it is made of, as shares. */
  get truth() { const n = this.all.reduce((x, y) => x + y, 0) || 1, s = this.all.map((x) => x / n); return { uTrueA: s.slice(0, 4), uTrueB: [...s.slice(4), 0] } }
  /** Runs one of the programs, only where something can change: around x, y so far as r. */
  _pass(name, set, x = 0, y = 0, r = 1e3) {
    const { gl } = this, [s, d] = this.s, px = (v, c, n) => Math.max(0, Math.min(n, Math.round((v / c + 0.5) * n))), x0 = px(x - r, this.w, this.W), x1 = px(x + r, this.w, this.W), y0 = px(y - r, this.h, this.H), y1 = px(y + r, this.h, this.H)
    if (x1 <= x0 || y1 <= y0) return
    bind(gl, d.f); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, x1 - x0, y1 - y0)
    this.p[name].use({ uA: s.t[0], uB: s.t[1], uSize: [this.w, this.h], ...set }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    // the rest stays: what has changed is copied back, so that both hold the same
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, d.f.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.f.f)
    for (const i of [0, 1]) { gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.drawBuffers(i ? [gl.NONE, gl.COLOR_ATTACHMENT1] : [gl.COLOR_ATTACHMENT0, gl.NONE]); gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.COLOR_BUFFER_BIT, gl.NEAREST) }
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.disable(gl.SCISSOR_TEST); this.dirty = true
  }
  /** The knife goes from one place to another. */
  stroke([x0, y0], [x1, y1], { long = 1.0, broad = 0.6, take = 0.68, blend = 0.42 } = {}) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.min(48, Math.ceil(d / (broad * 0.11))); this.moved = 90; if (!d) return
    const T = [(x1 - x0) / d, (y1 - y0) / d]; if (!this.way || !this.dir) this.dir = T
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, f = [x0 + (x1 - x0) * a, y0 + (y1 - y0) * a], t = [x0 + (x1 - x0) * b, y0 + (y1 - y0) * b]; { const s = 1 - Math.exp(-(d / n) / 0.30), v = [this.dir[0] + (T[0] - this.dir[0]) * s, this.dir[1] + (T[1] - this.dir[1]) * s], q = Math.hypot(...v); this.dir = q > 0.2 ? [v[0] / q, v[1] / q] : T } this._pass('stroke', { uFrom: f, uTo: t, uDir: this.dir, uBlade: [long, broad, take, blend], uSeed: this.seed, uWay: (this.way += d / n), ...this.truth }, (f[0] + t[0]) / 2, (f[1] + t[1]) / 2, long + broad * 3.7) }
  }
  /** One more bit of rope: paint number k, so much of it (cubic centimetres), at x, y. */
  squeeze(k, volume, x, y, r = 0.36) {
    this.all[k] += volume; this.moved = 40; if (this.asked) this.asked[k] += volume
    const high = volume / (0.475 * Math.PI * r * r), one = Array(8).fill(0); one[k] = 1
    this._pass('squeeze', { uP: [x, y, r, high], uAddA: one.slice(0, 4), uAddB: one.slice(4) }, x, y, r * 1.1)
  }
  wipe(x, y, dx, dy) { this._pass('wipe', { uP: [x, y, dx, dy] }) }
  gather(inward, turn, one) { this._pass('gather', { uG: [inward, turn, one], ...this.truth }) }
  /** Surface and soft surface, when something has changed. */
  surface() {
    if (!this.dirty) return
    const { gl, p } = this; this.dirty = false
    bind(gl, this.highF); p.height.use({ uA: this.a, uB: this.b }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    const q = this.low[0]; bind(gl, this.lowF[0]); p.soft.use({ uS: this.high, uD: [1.6 / q.w, 0] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); bind(gl, this.lowF[1]); p.soft.use({ uS: this.low[0], uD: [0, 1.6 / q.h] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
}
