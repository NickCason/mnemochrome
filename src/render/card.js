// The card: on one half the colour to be found, on the other room for yours. While you spray, paper covers the first half, held by a strip of tape along the seam; then it is pulled off.
import { Program, texture, target, bind, QUAD } from '../gl/gl.js'
import { COMMON } from './shaders.js'
import { PLACE } from './objects.js'

export const CARD = { a: 13, b: 8.2, edge: 0.04 } // across the seam, along it, and what one sees of the cardboard at its edge
const ROOM = [17, 11] // what the mist can reach, in the card's own directions

const SPRAY_F = `uniform sampler2D uS;uniform vec4 uFrom;uniform vec2 uRoom,uTo;uniform float uSeed;in vec2 vUv;out vec4 o;                      // from, to: where the mist goes this time; from.z how broad, from.w how much
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 p=(vUv-.5)*uRoom,d=uTo-uFrom.xy;float k=clamp(dot(p-uFrom.xy,d)/max(dot(d,d),1e-6),0.,1.),r=length(p-uFrom.xy-d*k)/uFrom.z,g=exp(-r*r*1.7);
  float n=hash(floor(vUv*vec2(textureSize(uS,0)))+uSeed),big=step(.9992,hash(floor(vUv*vec2(textureSize(uS,0))/2.)+uSeed*1.7))*exp(-r*r*.55);o=vec4(texture(uS,vUv).x+uFrom.w*g*(.55+.9*n)+big*uFrom.w*2.5,0.,0.,1.);}`

export const CARD_F = `${COMMON}
uniform vec4 uAt;in vec2 q,x;out vec4 o;
uniform sampler2D uMist;uniform vec3 uHere,uYours,uHereF,uHereM,uHereB,uHereG,uYoursF,uYoursM,uYoursB,uYoursG;uniform vec4 uCard;uniform vec2 uRoom;       // card: across, along, border, how wet the paint is
uniform vec4 uCover;                                                                          // cover: is it there, how far it is pulled off, where along the seam the hand is, how it flies away
uniform float uFlat;
vec2 turn(vec2 n){return mat2(uAt.z,uAt.w,-uAt.w,uAt.z)*n;}
float grain(vec2 p){return (noise(p*46.)-.5)+.6*(noise(p*103.)-.5);}
vec4 mist(vec2 p){float m=texture(uMist,p/uRoom+.5).x,n=noise(p*70.)*.55+noise(p*31.)*.45;return vec4(smoothstep(n*.9,n*.9+.35,m*1.35),m,0.,0.);}
/** The card itself, as it lies there: colour, and in w where paint stands wet on it. */
vec4 card(vec2 p){
  vec2 h=uCard.xy*.5;vec3 paper=vec3(.80,.80,.79)*(1.+.02*grain(p*1.3));float inside=smoothstep(uPx,-uPx,box(p,h-uCard.z,.02)),left=step(p.x,0.);
  vec3 prime=vec3(.66,.66,.655)*(1.+.03*grain(p)),c=mix(mix(paper,prime,inside),uHere*(1.+.010*grain(p)),left);
  float m=mist(p).x*(1.-left);c=mix(c,uYours*(1.+.010*grain(p)),m);
  float fl=left>.5?uHereF.g+uHereB.g:m*(uYoursF.g+uYoursB.g);if(fl>.001){vec3 n=normalize(vec3((turn(p)-vec2(-1.6,1.2))*.045,1.));if(left>.5)c+=flakes(Gleam(uHereF,uHereM,uHereB,uHereG),n,p,0.);else c+=m*flakes(Gleam(uYoursF,uYoursM,uYoursB,uYoursG),n,p,0.);}
  // the edge of the tape: where mist has crept against it stands the finest line, and that is gone once it is dry
  return vec4(c,m*uCard.w);}
/** Paper and tape over the first half: q in the card's directions; r: which colour, a: is it there. */
float sheet(vec2 p,out float tape){float w=.028*(noise(vec2(p.y*3.,2.))-.5)+.02*(noise(vec2(p.y*19.,7.))-.5);tape=step(-1.55+.05*w,p.x)*step(abs(p.y),uCard.y*.5+.72+.05*(noise(vec2(p.x*22.,3.))-.5));
  float pap=step(-uCard.x*.5-1.15,p.x)*step(p.x,-.35)*step(abs(p.y),uCard.y*.5+.42);return max(tape*step(p.x,0.),pap)*step(p.x,0.);}
vec3 front(vec2 p,float tape){vec3 c=mix(vec3(.60,.60,.592)*(1.+.05*(fbm(p*2.2)-.5)+.03*grain(p*.7)),vec3(.70,.695,.665)*(1.+.10*(noise(vec2(p.x*3.,p.y*42.))-.5)+.05*(noise(vec2(p.x*9.,p.y*90.))-.5)),tape);float m=mist(p).x;return mix(c,uYours*.97,m*.94);}
void main(){
  vec2 h=uCard.xy*.5,l=vec2(dot(turn(vec2(1.,0.)),vec2(.62,-.66)),dot(turn(vec2(0.,1.)),vec2(.62,-.66)));float d=box(q,h,.10),s=.50*smoothstep(.42,-.30,box(q-l*.22,h,.1));
  float a=smoothstep(uPx,-uPx,d);vec3 c=vec3(0.);vec4 k=card(q);c=k.rgb*(1.-.10*smoothstep(-.06,.0,d));
  // wet paint mirrors the window until it is dry
  if(k.w>.001){vec2 g=vec2(noise(q*9.)-.5,noise(q*9.+17.)-.5)*.10;vec3 r=normalize(vec3((turn(q)-vec2(-1.2,1.))*.075+g*.25,1.));c+=k.w*(.045*window(r,.10)+.012);}
  float cov=0.;
  if(uCover.x>.5){
    // it rolls up along a line that runs down the seam, a little slanting
    vec2 dir=normalize(vec2(-.42,-1.));float R=.62,at=mix(h.y+1.2,-h.y-6.5,uCover.y)-0.,D=dot(q-vec2(0.,at),dir);float tape;
    if(D<0.){                                                                              // here it has been lifted; perhaps the roll hangs over it
      float over=-D,sh=smoothstep(1.7,.35,over)*smoothstep(.9,-.5,(q-dir*D).x)*smoothstep(0.,.04,uCover.y);c*=1.-.38*sh;
    }
    if(D>=0.){float in_=sheet(q,tape);if(in_>.5){float g=0.;vec3 f=front(q,tape);f*=1.-.16*smoothstep(.10,.0,abs(q.x+1.55))*step(q.x,-1.55);f*=1.-.10*smoothstep(-.10,.0,q.x)*step(-.10,q.x);c=f;a=1.;cov=1.;}
      else if(a<.5){float t2;float sh=sheet(q-l*.10,t2);s=max(s,.35*sh);}
      else c*=1.-.28*smoothstep(.16,.0,q.x)*step(0.,q.x)*sheet(vec2(-.01,q.y),tape);}
    // the roll: seen from above, its near side is the back of the sheet
    float E=D+R*1.15;if(uCover.y>.002&&abs(E)<R){float ph=asin(clamp(E/R,-1.,1.));vec2 base=q-dir*D;
      vec2 up=base+dir*(R*(3.14159-ph)-R*1.15);up=base+dir*(-(-1.15*R)+0.)*0.+dir*(R*(1.5708-ph));float t3,in3=sheet(up,t3);
      if(in3>.5){float z=cos(ph);vec2 n2=turn(dir)*sin(ph);float lit=clamp(.62+.55*dot(normalize(vec3(n2,z)),normalize(vec3(-.62,.66,1.05))),0.,1.3);c=mix(vec3(.66,.66,.652)*(1.+.04*grain(up)),vec3(.74,.735,.70),t3)*lit;a=1.;cov=1.;}
    }
  }
  if(cov<.5&&a<.002){o=vec4(0.,0.,0.,s);return;}
  c*=mix(1.03+.012*dot(x-uView.xy,vec2(-.62,.66))*cov,1.,uFlat);
  o=vec4((screen(c*fall(x))+(hash(gl_FragCoord.xy+fract(uT))-.5)/255.)*a,a+(1.-a)*s);
}`

export class Card {
  static programs(gl) { return { card: new Program(gl, PLACE, CARD_F, 'card'), spray: new Program(gl, QUAD, SPRAY_F, 'spray') } }
  constructor(gl, programs) {
    Object.assign(this, { gl, p: programs, here: null, yours: null, wet: 0, cover: 0, off: 0, seed: 0 })
    this.m = [0, 1].map(() => texture(gl, 1088, 704, 'r16f', { linear: true })); this.f = this.m.map((t) => target(gl, [t])); this.clean()
    this.done = new Uint8Array(24 * 24); this.filled = 0
  }
  clean() { const { gl } = this; for (const f of this.f) { bind(gl, f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) } this.done?.fill(0); this.filled = 0 }
  /** Mist from one place to the next, in the card's own directions. Says how much of the free half is covered, reckoned along on a coarse grid. */
  spray([x0, y0], [x1, y1], much, broad = 1.25) {
    const { gl, p } = this; bind(gl, this.f[1]); p.spray.use({ uS: this.m[0], uFrom: [x0, y0, broad, much], uTo: [x1, y1], uRoom: ROOM, uSeed: (this.seed = (this.seed * 1.618 + 0.37) % 53) }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.m.reverse(); this.f.reverse()
    let n = 0; const w = CARD.a / 2 - CARD.edge, h = CARD.b - 2 * CARD.edge, dx = x1 - x0, dy = y1 - y0, dd = dx * dx + dy * dy || 1e-6; this.dose ||= new Float32Array(24 * 24); if (this.filled === 0) this.dose.fill(0)
    for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) { const x = ((i + 0.5) / 24) * w, y = ((j + 0.5) / 24 - 0.5) * h, k = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / dd)), r2 = ((x - x0 - dx * k) ** 2 + (y - y0 - dy * k) ** 2) / (broad * broad); if ((this.dose[j * 24 + i] += much * Math.exp(-r2 * 1.7)) > 0.92) n++ }
    return (this.filled = Math.max(1e-6, n / 576))
  }
  draw(table, { x, y, a = 0 }, flat = 0) {
    table.p.card = this.p.card; const G = { matt: [0.5, 0.5, 0.5], face: [0, 0, 0], mid: [0, 0, 0], flop: [0, 0, 0], spark: [0, 0, 0] }, h = this.here || G, o = this.yours || G
    table.thing('card', { x, y, a, box: [-CARD.a / 2 - 2.4, CARD.a / 2 + 1.6, -CARD.b / 2 - 2.2, CARD.b / 2 + 2.2] }, { uMist: this.m[0], uHere: h.matt, uYours: o.matt, uHereF: h.face, uHereM: h.mid, uHereB: h.flop, uHereG: h.spark, uYoursF: o.face, uYoursM: o.mid, uYoursB: o.flop, uYoursG: o.spark, uCard: [CARD.a, CARD.b, CARD.edge, this.wet], uRoom: ROOM, uCover: [this.cover, this.off, 0, 0], uFlat: flat })
  }
}
