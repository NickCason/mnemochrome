// Paint on a sheet of glass. Every spot knows how much of each paint lies on it (up to seven). The knife moves only what lies under it, and paint only ever goes from one spot to the next:
// what leaves here arrives there, and nothing else happens to it. So nothing gets lost, nothing turns up where nothing was, and a colour changes only where another has touched it.
// Lengths in centimetres. The glass lies in a field a little larger than itself; whatever is pushed over its edge falls down there and pools on the table.
import { Program, texture, target, bind, QUAD, Readback } from '../gl/gl.js'

export const DROP = 0.42 // how far it goes down at the edge of the glass, as thick paint feels it
const HEAD = `uniform sampler2D uA,uB;uniform vec2 uSize;in vec2 vUv;layout(location=0) out vec4 a;layout(location=1) out vec4 b;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float thick(vec4 a,vec4 b){return dot(a,vec4(1.))+dot(b,vec4(1.));}
/** Puts paint down. The card keeps these numbers with eleven digits (binary), and many cards simply cut off the rest; ten thousand times over, that would be half of the paint. So every number is rounded up or down by lot, and
what the whole of it has lost or won by that is kept in b.w and counts as paint next time: the height stays exact. */
uniform uint uLot;
void put(vec4 A,vec4 B){A=max(A,0.);B.xyz=max(B.xyz,0.);float s=dot(A,vec4(1.))+B.x+B.y+B.z,S=max(s+B.w,0.);if(s<=0.){a=vec4(0.);b=vec4(0.);return;}
  float k=S/s;uvec2 p=uvec2(gl_FragCoord.xy);uint h=p.x*1664525u+p.y*22695477u+uLot*1013904223u;h^=h>>16;h*=2246822519u;h^=h>>13;h*=3266489917u;h^=h>>16;uvec4 r=uvec4(h,h>>9,h*48271u>>7,h*69621u>>11)&8191u,q=uvec4(h*39373u>>5,h*16807u>>6,h*40692u>>8,0u)&8191u;
  a=uintBitsToFloat((floatBitsToUint(A*k)+r)&4294959104u);vec3 c=uintBitsToFloat((floatBitsToUint(B.xyz*k)+q.xyz)&4294959104u);b=vec4(c,S-dot(a,vec4(1.))-c.x-c.y-c.z);}
/** Thick paint stands as long as it is stiff enough for its own weight: the higher it lies, the flatter it must be. So heaps become pools, flat on top and steep at the edge. */
float stands(float h,float stiff){return min(1.6,stiff/max(h,.05));}
uniform ivec4 uIn;                    // the part of the field at work: paint may only change places when both places lie in it, or some would be lost at its border
bool within(ivec2 p){return p.x>=uIn.x&&p.y>=uIn.y&&p.x<uIn.z&&p.y<uIn.w;}
`
const RIM = `uniform float uRim;float ground(vec2 x){vec2 q=abs(x)-uRim+.35;return -${DROP}*smoothstep(-.03,.05,length(max(q,0.))+min(max(q.x,q.y),0.)-.35);}
`
// The blade: a flat piece of steel with round corners. at: its middle, in cells; edge: the way across it.
const BLADE = `uniform vec2 uAt,uEdge;uniform vec4 uBlade;                                    // blade: half its length, half its breadth (cells), how round, cells to a centimetre
float off(vec2 r){vec2 k=abs(vec2(dot(r,vec2(-uEdge.y,uEdge.x)),dot(r,uEdge)))-uBlade.xy+uBlade.z;return length(max(k,0.))+min(max(k.x,k.y),0.)-uBlade.z;}     // how far from it
uniform vec2 uRimAt;float inside(vec2 r){vec2 q=abs(uAt+r-uRimAt.x)-uRimAt.y+.35*uBlade.w;return smoothstep(1.5,-1.5,length(max(q,0.))+min(max(q.x,q.y),0.)-.35*uBlade.w);}                 // beyond the glass the table lies lower: there the blade touches nothing
float foot(vec2 r){return smoothstep(4.,-4.,off(r))*inside(r);}
`
// One small step of the knife, not longer than one cell: part of what lies under the blade goes along to the next cell, the rest stays. In front the blade is raised and lets much in, behind it lies close:
// so a pile gathers under it by itself; and the higher that is, the more of it slips through.
const PUSH = HEAD + BLADE + `uniform vec2 uGo;uniform float uFront,uSweep,uFilm;uniform vec3 uLeft;uniform sampler2D uNick;               // front: on which side of the blade the way ahead lies; left: what stays, behind, in front, and of a high pile
float share(float h,vec2 r){float q=dot(r,vec2(-uEdge.y,uEdge.x))/uBlade.w,s=clamp(.5+.5*uFront*dot(r,uEdge)/uBlade.y,0.,1.),n,k,film;{vec2 z=textureLod(uNick,vec2(q/2.8+.5,.5),0.).xy;n=z.x;k=z.y;}film=.0003+.0036*k*k+.0014*n;
  float stay=(uLeft.x*h+uLeft.z*smoothstep(.06,.55,h))*mix(.16+1.1*n*n+1.0*k*k,.25+.65*n+.55*k,smoothstep(.05,.30,h))/max(h,1e-5),left=mix(stay,uLeft.y,s*s*(3.-2.*s));film*=uFilm;return h<=film?0.:(h-film)*(1.-min(left,.95))/h*(1.+uSweep*(1.-s)*(1.-s));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),n=textureSize(uA,0),sx=ivec2(uGo.x<0.?-1:1,0),sy=ivec2(0,uGo.y<0.?-1:1);vec2 r=gl_FragCoord.xy-uAt,g=abs(uGo),ex=vec2(sx)*.5,ey=vec2(sy)*.5;
  vec4 a0=texelFetch(uA,p,0),b0=texelFetch(uB,p,0),A,B;float h=thick(a0,b0),go=0.;ivec2 e=p+sx,f=p+sy;if(off(r)>6.){a=a0;b=b0;return;}
  if(h>0.)go=(e.x>=0&&e.x<n.x?g.x*foot(r+ex)*share(h,r+ex):0.)+(f.y>=0&&f.y<n.y?g.y*foot(r+ey)*share(h,r+ey):0.);
  A=a0*(1.-go);B=b0*(1.-go);e=p-sx;f=p-sy;
  if(e.x>=0&&e.x<n.x){vec4 a1=texelFetch(uA,e,0),b1=texelFetch(uB,e,0);float h1=thick(a1,b1);if(h1>0.){float k=g.x*foot(r-ex)*share(h1,r-ex);A+=a1*k;B+=b1*k;}}
  if(f.y>=0&&f.y<n.y){vec4 a1=texelFetch(uA,f,0),b1=texelFetch(uB,f,0);float h1=thick(a1,b1);if(h1>0.){float k=g.y*foot(r-ey)*share(h1,r-ey);A+=a1*k;B+=b1*k;}}
  put(A,B);}`
// What sticks to the blade: a film of its own, in cells that lie exactly over those of the glass and go along with it. Where steel and glass part, the wet paint between them splits: of a thin layer each keeps half, and of a thick one
// the blade takes as much as it can hold. That one rule takes paint up, and leaves it on bare glass. Wet on wet, both also change some.
const FILM = `uniform sampler2D uFilmA,uFilmB;uniform ivec2 uOrg;uniform vec3 uStick;                       // org: where the film's first cell lies on the glass; stick: how fast it splits, how fast it changes, how much the blade can hold
struct Two{vec4 a,b;};
Two trade(vec4 a0,vec4 b0,vec4 c0,vec4 d0,float w){float h=thick(a0,b0),c=thick(c0,d0),t=h+c,f=uStick.x*(w*uStick.z*t/(t+2.*uStick.z)-c),m=w*uStick.y*min(h,c),up=min(max(f,0.),.2*h)+m,down=max(-f,0.)+m;
  vec4 A=vec4(0.),B=vec4(0.);if(h>0.){A+=a0*(up/h);B+=b0*(up/h);}if(c>0.){A-=c0*(down/c);B-=d0*(down/c);}return Two(A,B);}            // what goes from the glass to the blade
`
const STICK = HEAD + BLADE + FILM + `void main(){ivec2 p=ivec2(gl_FragCoord.xy),g=p+uOrg,n=textureSize(uA,0);vec4 c0=texelFetch(uFilmA,p,0),d0=texelFetch(uFilmB,p,0);a=c0;b=d0;if(!within(g))return;vec2 r=vec2(g)+.5-uAt;float w=foot(r);if(w<=0.)return;
  vec4 a1=texelFetch(uA,g,0),b1=texelFetch(uB,g,0);Two t=trade(a1,b1,c0,d0,w);put(c0+t.a,d0+t.b);}`
// The film turns with the blade: three times it is slanted, row by row, and a row that is only pushed along loses nothing.
const SLANT = HEAD + `uniform vec3 uS;void main(){ivec2 p=ivec2(gl_FragCoord.xy),n=textureSize(uA,0);float y=uS.x>.5?gl_FragCoord.x-.5*float(n.x):gl_FragCoord.y-.5*float(n.y),d=uS.y*y,f=floor(d);ivec2 e=uS.x>.5?ivec2(0,1):ivec2(1,0),u=p-e*int(f),v=u-e;f=d-f;vec4 A=vec4(0.),B=vec4(0.);
  if(all(greaterThanEqual(u,ivec2(0)))&&all(lessThan(u,n))){A+=texelFetch(uA,u,0)*(1.-f);B+=texelFetch(uB,u,0)*(1.-f);}if(all(greaterThanEqual(v,ivec2(0)))&&all(lessThan(v,n))){A+=texelFetch(uA,v,0)*f;B+=texelFetch(uB,v,0)*f;}put(A,B);}`
// Colours mix where paint is sheared, and that is where it lies thin between the blade and the glass: there spots change some of their paint, equal parts, so that no height changes. A thick heap is only pushed, and keeps its colours apart.
// At the ends of the blade paint is squeezed out, and what is too steep round about it gives way.
const ROLL = HEAD + BLADE + FILM + `uniform int uFar;uniform float uAhead,uStiff,uClose,uFlee;uniform ivec2 uO[4];uniform vec4 uRoll;                      // O: who changes with whom; roll: how much far off, how much next to each other, how strongly it is squeezed out at the ends, how thin it must lie to mix
float thin(float h){return .006+.994*exp(-h*h/(uRoll.w*uRoll.w));}
#define SWAP(a1,b1,h1,much) {float some=(much)*min(h,h1);if(some>0.){A+=some*(a1/h1-a0/h);B+=some*(b1/h1-b0/h);}}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 r=gl_FragCoord.xy-uAt;vec4 a0=texelFetch(uA,p,0),b0=texelFetch(uB,p,0),A,B;float h=thick(a0,b0);a=a0;b=b0;float near=off(r)/uBlade.w;if(!within(p)||near>(uFar>0?1.1:.34))return;A=a0;B=b0;
  if(h>0.&&near<.05)for(int i=0;i<8;i++){ivec2 o=uO[i&3]*(i<4?1:-1),u=p+o;if(!within(u))continue;float w=foot(r+vec2(o)*.5);if(w<=0.)continue;vec4 a1=texelFetch(uA,u,0),b1=texelFetch(uB,u,0);float h1=thick(a1,b1);SWAP(a1,b1,h1,w*uRoll.x*thin(max(h,h1)))}
  vec2 out_=vec2(-uEdge.y,uEdge.x);
  if(near<.32)for(int i=0;i<4;i++){ivec2 o=i==0?ivec2(1,0):i==1?ivec2(-1,0):i==2?ivec2(0,1):ivec2(0,-1),u=p+o;if(!within(u))continue;
    vec4 a1=texelFetch(uA,u,0),b1=texelFetch(uB,u,0);float h1=thick(a1,b1),d=h1-h;vec2 m=r+vec2(o)*.5;float q=dot(m,out_),w=foot(m);if(h>0.&&h1>0.)SWAP(a1,b1,h1,w*uRoll.y*thin(max(h,h1)))
    float c=dot(vec2(o),out_)*sign(q)*w*uRoll.z*smoothstep(uBlade.x-.34*uBlade.w,uBlade.x-.02*uBlade.w,abs(q)),hd=c>0.?h:h1,f=c*hd*smoothstep(.01,.16,hd)-d*uClose*smoothstep(.34,.18,off(m)/uBlade.w)*smoothstep(.2,-.4,uAhead*dot(m,uEdge)/uBlade.y)*smoothstep(.001,.012,min(h,h1));                    // f: what this spot gives
    if(f<0.&&h1>0.){A-=a1*(f/h1);B-=b1*(f/h1);}else if(f>0.&&h>0.){A-=a0*(f/h);B-=b0*(f/h);}
    f=min(.14*max(0.,abs(d)-stands(.5*(h+h1),uStiff)/uBlade.w),.09*max(h,h1))*smoothstep(.30,.08,off(m)/uBlade.w);if(f<=0.)continue;if(d>0.){A+=a1*(f/h1);B+=b1*(f/h1);}else{A-=a0*(f/h);B-=b0*(f/h);}}
  // before a scraper, what is piled too high gets out of the way along its edge, towards the nearer end, and round it
  if(uFlee>0.)for(int i=0;i<2;i++){ivec2 o=ivec2(round(out_*(i==0?12.:-12.))),u=p+o;if(!within(u))continue;vec2 m=r+vec2(o)*.5;float s=uAhead*dot(m,uEdge)/uBlade.w,q=dot(m,out_),w=smoothstep(-.35,-.15,s)*smoothstep(.85,.5,s)*smoothstep(uBlade.x+.35*uBlade.w,uBlade.x+.10*uBlade.w,abs(q))*smoothstep(0.,14.,abs(q));if(w<=0.)continue;
    vec4 a1=texelFetch(uA,u,0),b1=texelFetch(uB,u,0);float h1=thick(a1,b1);if(dot(vec2(o),out_)*sign(q)>0.){float f=w*.20*max(0.,h-uFlee);if(f>0.){A-=a0*(f/h);B-=b0*(f/h);}}else{float f=w*.20*max(0.,h1-uFlee);if(f>0.){A+=a1*(f/h1);B+=b1*(f/h1);}}}
  // ahead of the blade the heap gives way while it is pushed: in larger steps, or it would only grow into a tower there, and in a tower all colours become one
  if(uFar>0&&uAhead*dot(r,uEdge)/uBlade.w>-.25)for(int i=0;i<4;i++){ivec2 o=(i==0?ivec2(1,0):i==1?ivec2(-1,0):i==2?ivec2(0,1):ivec2(0,-1))*uFar,u=p+o;if(!within(u))continue;vec2 m=r+vec2(o)*.5;float s=uAhead*dot(m,uEdge)/uBlade.w,w=smoothstep(-.10,.16,s)*smoothstep(1.0,.55,off(m)/uBlade.w);if(w<=0.)continue;
    vec4 a1=texelFetch(uA,u,0),b1=texelFetch(uB,u,0);float h1=thick(a1,b1),d=h1-h,f=w*min(.06*max(0.,abs(d)-stands(.5*(h+h1),uStiff*.7)*float(uFar)/uBlade.w),.06*max(h,h1));if(f<=0.)continue;if(d>0.){A+=a1*(f/h1);B+=b1*(f/h1);}else{A-=a0*(f/h);B-=b0*(f/h);}}
  float w=foot(r);if(w>0.&&uStick.x>0.){ivec2 u=p-uOrg;vec4 c0=texelFetch(uFilmA,u,0),d0=texelFetch(uFilmB,u,0);Two t=trade(a0,b0,c0,d0,w);A-=t.a;B-=t.b;}
  put(A,B);}`
// A rope of paint, laid down bit by bit.
const SQUEEZE = HEAD + `uniform vec4 uP,uAddA,uAddB;void main(){                            // P: where, how thick the rope, how much of it (as height)
  vec2 x=(vUv-.5)*uSize-uP.xy;float r=length(x)/uP.z,k=r<1.?1.-r*r:0.;k*=mix(1.,sqrt(max(k,0.)),.35);put(texelFetch(uA,ivec2(gl_FragCoord.xy),0)+uAddA*k*uP.w,texelFetch(uB,ivec2(gl_FragCoord.xy),0)+uAddB*k*uP.w);}`
// What was squeezed out last covers what lies below it, until the knife goes through. The heights know nothing of that; a picture of its own says which fresh paint one sees where, as shares, and how completely it covers.
const COVER = `uniform sampler2D uTA,uTB;uniform vec2 uSize;in vec2 vUv;layout(location=0) out vec4 a;layout(location=1) out vec4 b;`
const FRESH = COVER + `uniform vec4 uP,uAddA,uAddB;void main(){vec2 x=(vUv-.5)*uSize-uP.xy;float r=length(x)/uP.z,c=smoothstep(1.,.86,r);a=mix(texelFetch(uTA,ivec2(gl_FragCoord.xy),0),uAddA,c);b=mix(texelFetch(uTB,ivec2(gl_FragCoord.xy),0),uAddB,c);}`
const STIR = COVER + BLADE + `uniform vec2 uFrom;uniform float uAhead;void main(){vec2 d=uAt-uFrom,p=gl_FragCoord.xy,r=p-uFrom-d*clamp(dot(p-uFrom,d)/max(dot(d,d),1e-4),0.,1.);float o=off(r)/uBlade.w,k=1.-smoothstep(.12,.04,o)*1.;if(uAhead*dot(r,uEdge)>0.)k*=1.-smoothstep(.34,.14,o);a=texelFetch(uTA,ivec2(p),0)*k;b=texelFetch(uTB,ivec2(p),0)*k;}`
const FADE = COVER + `uniform vec4 uMulA,uMulB;uniform vec3 uC;void main(){float k=uC.z>0.?smoothstep(.9,1.,length((vUv-.5)*uSize-uC.xy)/uC.z):0.;a=texelFetch(uTA,ivec2(gl_FragCoord.xy),0)*mix(uMulA,vec4(1.),k);b=texelFetch(uTB,ivec2(gl_FragCoord.xy),0)*mix(uMulB,vec4(1.),k);}`
// A cloth goes over it; a trace stays behind, and soon that is gone too.
const WIPE = HEAD + `uniform vec4 uP;void main(){vec2 x=(vUv-.5)*uSize;float d=dot(x-uP.xy,uP.zw),s=noise(vec2(dot(x,vec2(-uP.w,uP.z))*9.,d*.4)),k=smoothstep(.5,-.5,d);k=1.-k*mix(.985,.90,s*s);a=textureLod(uA,vUv,0.)*k;b=textureLod(uB,vUv,0.)*k;}`
// All of it is drawn to the middle, turning, and becomes one.
const GATHER = HEAD + `uniform vec4 uTrueA,uTrueB;uniform vec3 uG;void main(){vec2 x=(vUv-.5)*uSize;float r=length(x);vec2 q=x*(1.+uG.x);float c=cos(uG.y*exp(-r*.35)),s=sin(uG.y*exp(-r*.35));q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  vec2 u=q/uSize+.5;vec4 a0=vec4(0.),b0=vec4(0.);for(int i=0;i<4;i++){float k=float(i)*1.5708+r;vec2 o=vec2(cos(k),sin(k))*.05/uSize;a0+=textureLod(uA,u+o,0.)*.25;b0+=textureLod(uB,u+o,0.)*.25;}
  float in_=step(max(abs(u.x-.5),abs(u.y-.5)),.5),h=thick(a0,b0)*in_;a=mix(a0*in_,uTrueA*h,uG.z);b=vec4(mix(b0.xyz*in_,uTrueB.xyz*h,uG.z),0.);}`
const TIDY = HEAD + RIM + `uniform float uKeep,uEdge;void main(){vec2 x=(vUv-.5)*uSize;float d=max(abs(x.x),abs(x.y))-uRim,k=uEdge>0.?(d<0.&&d>-uEdge*(.7+.6*noise(x*5.))?uKeep:1.):d>0.?uKeep:1.;a=texelFetch(uA,ivec2(gl_FragCoord.xy),0)*k;b=texelFetch(uB,ivec2(gl_FragCoord.xy),0)*k;}`
// The glass is lifted: what hangs over its edge tears off there. That part stays on the table, and moves a little away from the edge, by whole cells, so nothing of it gets lost.
const TORN = `uniform float uRim;uniform int uGo;ivec3 from(){vec2 x=(vUv-.5)*uSize,q=abs(x)-uRim;ivec2 p=ivec2(gl_FragCoord.xy),d=ivec2(q.x>0.?(x.x>0.?1:-1):0,q.y>0.?(x.y>0.?1:-1):0),u=p-d*uGo;if(d==ivec2(0))return ivec3(u,1);vec2 c=uSize/vec2(textureSize(TEX,0)),y=abs((vec2(u)+.5)*c-uSize*.5)-uRim;return ivec3(u,(d.x==0||y.x>0.)&&(d.y==0||y.y>0.)?1:0);}
`
const TEAR = HEAD + TORN.replace('TEX', 'uA') + `void main(){ivec3 u=from();if(u.z>0){a=texelFetch(uA,u.xy,0);b=texelFetch(uB,u.xy,0);}else{a=vec4(0.);b=vec4(0.);}}`
const TEAR_TOP = COVER + TORN.replace('TEX', 'uTA') + `void main(){ivec3 u=from();if(u.z>0){a=texelFetch(uTA,u.xy,0);b=texelFetch(uTB,u.xy,0);}else{a=vec4(0.);b=vec4(0.);}}`
const SUCK = HEAD + `uniform vec3 uC,uG;void main(){vec2 x=(vUv-.5)*uSize-uC.xy;float r=length(x)/uC.z;a=texelFetch(uA,ivec2(gl_FragCoord.xy),0);b=texelFetch(uB,ivec2(gl_FragCoord.xy),0);if(r>=1.)return;float w=smoothstep(1.,.3,r),c=cos(uG.y*w),s=sin(uG.y*w);vec2 q=x*(1.+uG.x*w);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  vec2 u=(q+uC.xy)/uSize+.5;float k=mix(1.,uG.z,smoothstep(1.,.93,r));a=textureLod(uA,u,0.)*k;b=textureLod(uB,u,0.)*k;}`
// Left alone, a heap that is too steep slumps, over the edge of the glass too; and what is sharper than thick paint can be grows a little rounder. Where the glass is dry it only goes when pushed: so an edge stays an edge.
const SLUMP = HEAD + RIM + `uniform float uRound,uMuch,uTall;uniform int uFar;uniform vec4 uKnife;uniform sampler2D uLow;void main(){ivec2 p=ivec2(gl_FragCoord.xy),n=textureSize(uA,0);float c=uSize.x/float(n.x);vec4 a0=texelFetch(uA,p,0),b0=texelFetch(uB,p,0),A=a0,B=b0;a=a0;b=b0;if(!within(p))return;vec2 l0=textureLod(uLow,vUv,0.).xy;if(l0.x<=1e-4)return;                                     // low: how high it lies round about, and how soft it is
  float h=thick(a0,b0),g=ground((vUv-.5)*uSize),moved=0.;
  for(int i=0;i<8;i++){ivec2 o=i==0?ivec2(1,0):i==1?ivec2(-1,0):i==2?ivec2(0,1):i==3?ivec2(0,-1):i==4?ivec2(1,1):i==5?ivec2(-1,1):i==6?ivec2(1,-1):ivec2(-1,-1);o*=uFar;ivec2 u=p+o;if(!within(u))continue;vec4 a1=texelFetch(uA,u,0),b1=texelFetch(uB,u,0);float h1=thick(a1,b1);if(h+h1<=0.)continue;vec2 l1=textureLod(uLow,vUv+vec2(o)/vec2(n),0.).xy;if(l1.x<=1e-4)continue;l1=.5*(l0+l1);
    // near an edge paint rounds itself more than in the middle, where the furrows stay
    float soft=smoothstep(.0,.4,l1.y),lip=1.+2.6*smoothstep(.10,.45,1.-l1.x/max(.5*(h+h1),1e-4)),d=h1+ground((vUv-.5)*uSize+vec2(o)*c)-h-g,l=length(vec2(o))*c,low=min(h,h1),f=uMuch*max(0.,abs(d)-l*stands(.5*(h+h1),1.05))+uRound*soft*abs(h1-h)*smoothstep(.002,.02,low)*lip;
    f=min(f,.11*(d>0.?h1:h))*(uTall>0.?smoothstep(uTall,uTall*1.6,max(h,h1)):1.)*mix(1.,smoothstep(uKnife.z,uKnife.z+30.,length(gl_FragCoord.xy+vec2(o)*.5-uKnife.xy)),uKnife.w);if(f<=0.)continue;moved=1.;if(d>0.){A+=a1*(f/h1);B+=b1*(f/h1);}else{A-=a0*(f/h);B-=b0*(f/h);}}
  if(moved>0.)put(A,B);}`
// Weighing: field by field, two millimetres square, everything that lies there.
const WEIGH = HEAD + `uniform int uN;void main(){ivec2 p=ivec2(gl_FragCoord.xy)*uN;a=vec4(0.);b=vec4(0.);for(int y=0;y<uN;y++)for(int x=0;x<uN;x++){a+=texelFetch(uA,p+ivec2(x,y),0);b+=texelFetch(uB,p+ivec2(x,y),0);}}`
const GIVE = HEAD + `uniform vec4 uMulA,uMulB;void main(){vec4 b0=textureLod(uB,vUv,0.);a=textureLod(uA,vUv,0.)*uMulA;b=vec4(b0.xyz*uMulB.xyz,b0.w);}`
// How thick it lies and how high its surface is; and the surface softly, for light and shadow.
const HEIGHT = `uniform sampler2D uA,uB;uniform vec2 uSize;in vec2 vUv;out vec4 o;${RIM}void main(){vec2 e=.62/vec2(textureSize(uA,0));float h=0.;for(int i=0;i<4;i++){vec2 u=vUv+e*vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);h+=dot(textureLod(uA,u,0.),vec4(1.))+dot(textureLod(uB,u,0.),vec4(1.));}h*=.25;o=vec4(h,h+ground((vUv-.5)*uSize),0.,1.);}`
const SOFT = `uniform sampler2D uS,uWorked;uniform vec2 uD;in vec2 vUv;out vec4 o;void main(){float s=0.;for(int i=-4;i<=4;i++){float k=float(i);s+=textureLod(uS,vUv+uD*k,0.).x*exp(-k*k*.13);}o=vec4(s/4.79,textureLod(uWorked,vUv,0.).x,0.,1.);}`

const FIELD = 0.2, { max, min, round, abs, ceil, hypot, sin, cos } = Math
/** Where the knife has just been: right behind it the surface closes, within a few pictures, and then it stands. */
const WORK = `uniform vec2 uAt,uEdge,uSize;uniform vec4 uBlade;in vec2 vUv;out vec4 o;void main(){vec2 r=(vUv-.5)*uSize-uAt,k=abs(vec2(dot(r,vec2(-uEdge.y,uEdge.x)),dot(r,uEdge)))-uBlade.xy;o=vec4(smoothstep(.55,.10,length(max(k,0.))),0.,0.,1.);}`
const REST = `out vec4 o;void main(){o=vec4(.075,0.,0.,1.);}`
/** What the hand can hold. long, broad: half the length and breadth of its blade; left: how much of the paint stays behind, how much the raised front lets in, how much more stays of a high pile; roll: how much colours change places far off and next to each other
where paint lies thin, how strongly it is squeezed out at the ends, how thin that is; stick: how fast wet paint parts between steel and glass, how much both change, how much the blade can hold; stiff: how high paint stands round about it. */
export const KNIFE = { name: 'knife', long: 1.2, broad: 0.46, left: [0.15, 0.72, 0.2], roll: [0.002, 0.008, 0.44, 0.1], stick: [0.03, 0.006, 0.14], stiff: 0.6 }
// The scraper takes the glass bare. It can only shove so much height before it; what stands higher flees along its edge and round the ends. Otherwise it squeezes all paint into one wall, and in a wall all colours become one.
export const SCRAPER = { name: 'scraper', long: 1.9, broad: 0.2, left: [0.002, 0.25, 0], flee: 0.5, roll: [0, 0.004, 0.2, 0.1], stick: [0, 0, 0.07], stiff: 0.6, sweep: 1 }
/** The same when it gathers everything by itself: then nothing may get away round its ends. */
export const BROOM = { ...SCRAPER, flee: 0 }
export class Glass {
  static programs(gl) { const P = (f, n) => new Program(gl, QUAD, f, n); return { push: P(PUSH, 'push'), roll: P(ROLL, 'roll'), stick: P(STICK, 'stick'), slant: P(SLANT, 'slant'), work: P(WORK, 'work'), rest: P(REST, 'rest'), squeeze: P(SQUEEZE, 'squeeze'), fresh: P(FRESH, 'fresh'), stir: P(STIR, 'stir'), fade: P(FADE, 'fade'), wipe: P(WIPE, 'wipe'), slump: P(SLUMP, 'slump'), weigh: P(WEIGH, 'weigh'), give: P(GIVE, 'give'), gather: P(GATHER, 'gather'), suck: P(SUCK, 'suck'), tidy: P(TIDY, 'tidy'), tear: P(TEAR, 'tear'), tearTop: P(TEAR_TOP, 'tearTop'), height: P(HEIGHT, 'height'), soft: P(SOFT, 'soft') } }
  /** sheet: how large the glass is; round it lies as much of the table as paint can reach; fine: so many cells to a centimetre, a multiple of five. */
  constructor(gl, programs, sheet = 10.4, fine = 100, table = 1.3, no = {}) { this.no = no                                   // no: what it has to do without (see diary.js)
    const w = 2 * round((sheet / 2 + table) / FIELD) * FIELD, W = round(w * fine), F = round(w / FIELD)
    Object.assign(this, { gl, p: programs, sheet, rim: sheet / 2, w, h: w, W, H: W, fine, dirty: true, all: Array(7).fill(0), off: Array(7).fill(0), stuck: Array(7).fill(0), seed: 1, way: 0, moved: 0, last: null, live: null, held: null, front: 1, odd: 0, lot: 0 })
    const two = () => { const t = [0, 1].map(() => texture(gl, W, W, 'rgba16f', { linear: true })); return { t, f: target(gl, t) } }
    this.s = [two(), two()]; const q = W >> 2; this.top = [0, 1].map(() => { const t = [0, 1].map(() => texture(gl, W, W, 'rgba8', { linear: true })); return { t, f: target(gl, t) } }); this.fresh = null
    this.high = texture(gl, W, W, 'rg16f', { linear: true }); this.highF = target(gl, [this.high]); this.low = [0, 1].map(() => texture(gl, q, q, 'rg16f', { linear: true })); this.lowF = this.low.map((t) => target(gl, [t]))
    const f = (this.V = 2 * round(1.42 * fine)), film = () => { const t = [0, 1].map(() => texture(gl, f, f, 'rgba16f', { linear: true })); return { t, f: target(gl, t) } }; this.film = [film(), film()]; this.lies = 0; this.work = texture(gl, 130, 130, 'r8', { linear: true }); this.workF = target(gl, [this.work]); this.worked = 0                                 // the film on the blade, and which way the blade lay when it was last turned
    { const h = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }, v = (x) => { const i = Math.floor(x), t = x - i, s = t * t * (3 - 2 * t); return h(i) * (1 - s) + h(i + 1) * s }, d = new Uint8Array(1024); for (let i = 0; i < 512; i++) { const q = ((i + 0.5) / 512 - 0.5) * 2.8; d[2 * i] = 255 * v(q * 7 + 31); d[2 * i + 1] = 255 * v(q * 23 + 507) } this.nick = texture(gl, 512, 1, 'rg8', { linear: true, data: d }) }            // every blade has its nicks, and this one has these
    this.F = F; this.scale_ = [0, 1].map(() => texture(gl, F, F, 'rgba32f')); this.scaleF = this.scale_.map((t) => target(gl, [t])); this.bothF = target(gl, this.scale_); this.back = [0, 1].map(() => new Readback(gl, F, F)); this.gen = 0; this.next = 0; this.sums = []
    this.clear()
  }
  get a() { return this.s[0].t[0] }
  get b() { return this.s[0].t[1] }
  /** What lies on the glass and counts: all that was squeezed out, less what went over the edge and what sticks to the knife. */
  get on() { return this.all.map((x, i) => max(0, x - this.off[i] - this.stuck[i])) }
  /** What that is made of, as shares. */
  get truth() { const on = this.on, n = on.reduce((x, y) => x + y, 0) || 1, s = on.map((x) => x / n); return { uTrueA: s.slice(0, 4), uTrueB: [...s.slice(4), 0] } }
  /** One moment for the paint by itself: heaps slump, and now and then it is weighed. now: seconds. */
  settle(now) {
    if (this.moved > 0) { const S = { uRim: this.rim, uLow: this.low[1], uKnife: this.held || [0, 0, 0, 0] }; const w = this.worked > 0 ? this.worked-- : 0; if (w) this._soft('rest', {}, this.gl.FUNC_REVERSE_SUBTRACT); this._pass('slump', { ...S, uRound: 0, uMuch: 0.03, uTall: 0, uFar: this.moved & 1 ? 9 : 4 }, this.live); if (this.tall > 0.8) this._pass('slump', { ...S, uRound: 0, uMuch: 0.1, uTall: 0.8, uFar: this.moved % 3 ? 15 : 6 }, this.live);                 // a stack comes down fast, and becomes a pool
      this._pass('slump', { ...S, uRound: 0, uMuch: 0.1, uTall: 0, uFar: 1 }, this.live); if (!--this.moved) this.live = null }
    this.back.forEach((r, i) => r.poll((d, gen) => { if (gen === this.gen) (this.sums[i] = d), i && this._right() }))
    if (this.moved > 0 && now > this.next && this.all.some((x) => x > 0)) { this.next = now + 0.25; this.weigh() }
  }
  _soft(name, set, how) { const { gl } = this; bind(gl, this.workF); gl.enable(gl.BLEND); gl.blendEquation(how); gl.blendFunc(gl.ONE, gl.ONE); this.p[name].use(set); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND) }
  weigh() { const { gl, p } = this; bind(gl, this.bothF); p.weigh.use({ uA: this.a, uB: this.b, uSize: [this.w, this.w], uN: round(FIELD * this.fine) }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.asked = [...this.all]; this.back.forEach((r, i) => r.request(this.scaleF[i], this.gen)) }
  /** What the scale says: how much of each lies on the glass, and how much has gone over the edge. */
  _right() {
    const [a, b] = this.sums, { F } = this, one = 1 / this.fine ** 2, is = Array(7).fill(0), off = Array(7).fill(0), r = this.rim / FIELD; let most = 0
    for (let y = 0, i = 0; y < F; y++) for (let x = 0; x < F; x++, i += 4) { const out = max(abs(x + 0.5 - F / 2), abs(y + 0.5 - F / 2)) > r; let here = 0; for (let k = 0; k < 7; k++) { const v = (k < 4 ? a[i + k] : b[i + k - 4]) * one; here += v; is[k] += v; if (out) off[k] += v } if (here > most) most = here }
    this.weighed = (this.weighed || 0) + 1; this.tall = most / FIELD ** 2; this.weight = is; this.off = off;            // tall: how high it lies where it lies highest
    this.stuck = this.asked.map((v, i) => max(0, v - is[i]))                         // (what is missing sticks to the knife)
  }
  clear() { this.gen++; this.held = null; const { gl } = this; for (const s of [...this.s, ...this.film, ...this.top, { f: this.workF }]) { bind(gl, s.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) } this.all.fill(0); this.off.fill(0); this.stuck.fill(0); this.last = this.live = this.fresh = this.lastTop = null; this.moved = 0; this.touched = undefined; this.dirty = true }
  /** Runs one of the programs on the part of the field it can change: [x0, y0, x1, y1] in cells, or all of it. The two pictures take turns; whatever the last program changed is drawn once more, so that the other picture catches up. */
  _pass(name, set, box = null) {
    const { gl, W } = this, B = box || [0, 0, W, W], l = this.last, x0 = l ? min(l[0], B[0]) : B[0], y0 = l ? min(l[1], B[1]) : B[1], x1 = l ? max(l[2], B[2]) : B[2], y1 = l ? max(l[3], B[3]) : B[3], [s, d] = this.s
    bind(gl, d.f); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, x1 - x0, y1 - y0)
    this.p[name].use({ uA: s.t[0], uB: s.t[1], uSize: [this.w, this.w], uIn: B, uLot: (this.lot = (this.lot + 1) >>> 0), ...set }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST)
    this.s.reverse(); this.last = B; this.dirty = true; { const t = this.touched; this.touched = !t && t !== undefined ? B : t ? [min(t[0], B[0]), min(t[1], B[1]), max(t[2], B[2]), max(t[3], B[3])] : undefined }
  }
  /** The same for the picture of what lies fresh on top; fresh: where there is any. */
  _top(name, set, box = null) {
    const { gl, W } = this, B = box || [0, 0, W, W], l = this.lastTop || B, x0 = min(l[0], B[0]), y0 = min(l[1], B[1]), [s, d] = this.top; bind(gl, d.f); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, max(l[2], B[2]) - x0, max(l[3], B[3]) - y0)
    this.p[name].use({ uTA: s.t[0], uTB: s.t[1], uSize: [this.w, this.w], ...set }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST); this.top.reverse(); this.lastTop = B; this.dirty = true
  }
  /** So far round x, y, in cells. */
  _box(x, y, r) { const c = (v) => max(0, min(this.W, v)), X = (x + this.w / 2) * this.fine, Y = (y + this.w / 2) * this.fine, R = r * this.fine; return [c(Math.floor(X - R)), c(Math.floor(Y - R)), c(ceil(X + R)), c(ceil(Y + R))] }
  _live(b) { const l = this.live; this.live = l ? [min(l[0], b[0]), min(l[1], b[1]), max(l[2], b[2]), max(l[3], b[3])] : b }
  /** A program that works on the film of the blade. */
  _film(name, set) { const { gl, V } = this, [s, d] = this.film; bind(gl, d.f); this.p[name].use({ uSize: [1, 1], uIn: [0, 0, V, V], uLot: (this.lot = (this.lot + 1) >>> 0), ...set, ...(name !== 'stick' ? { uA: s.t[0], uB: s.t[1] } : { uFilmA: s.t[0], uFilmB: s.t[1] }) }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.film.reverse() }
  /** Turns the film so that it lies as the blade lies. */
  _lie(a) { let d = a - this.lies; while (d > Math.PI / 2) d -= Math.PI; while (d < -Math.PI / 2) d += Math.PI; if (abs(d) < 0.04) return; this.lies = a; const n = ceil(abs(d) / 0.6), q = d / n, t = -Math.tan(q / 2); for (let i = 0; i < n; i++) for (const S of [[0, t, 0], [1, sin(q), 0], [0, t, 0]]) this._film('slant', { uS: S }) }
  /** The knife goes from one place to another. a: which way its blade lies, turned: which way it lay before; without them it lies across the way. Every step is exactly one cell long; what is left over waits for the next time: steps of unequal length would show as rungs in the paint. */
  stroke([x0, y0], [x1, y1], { a = null, turned = a, ...tool } = {}) {
    const { long, broad, left, roll, stick: sticks, stiff, sweep = 0, close = 0.12, flee = 0 } = { ...KNIFE, ...tool, ...this.hold }, stick = this.no.film ? [0, 0, sticks[2]] : sticks
    if (this.way && this.pen) [x0, y0] = this.pen; else this.pen = [x0, y0]
    const { fine, w } = this, l = hypot(x1 - x0, y1 - y0), T = l > 1e-6 ? [(x1 - x0) / l, (y1 - y0) / l] : [0, 0], per = (abs(T[0]) + abs(T[1])) * (sweep ? 1.9 : 1), n = Math.floor(l * fine * per); if (!n) return
    const d = n / (fine * per), go = [T[0] / per, T[1] / per], R = 0.36
    this.moved = 90; this.worked = 9; if (max(abs(x1), abs(y1)) + long > this.rim) this.hangs = true; const blade = [long * fine, broad * fine, min(broad, 0.4) * fine, fine], X = (v) => (v + w / 2) * fine; this.held = [X(x1), X(y1), (long + 0.16) * fine, 1]; this._live(this._box((x0 + x1) / 2, (y0 + y1) / 2, long + d / 2 + 0.6))
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = x0 + T[0] * d * k, y = y0 + T[1] * d * k, at = [X(x), X(y)]; this.way += d / n
      const q = a === null ? 0 : turned + (a - turned) * k, e = a === null ? T : [-sin(q), cos(q)], f = e[0] * T[0] + e[1] * T[1]; this.front = i || this.way > d / n + 1e-9 ? this.front + (f - this.front) * 0.05 : f
      const B = { uAt: at, uEdge: e, uBlade: blade, uRimAt: [this.W / 2, this.rim * fine], uStiff: stiff }, rx = (abs(e[1]) * long + abs(e[0]) * broad + R) * fine, ry = (abs(e[0]) * long + abs(e[1]) * broad + R) * fine, cl = (v) => max(0, min(this.W, v)), box = [cl(Math.floor(at[0] - rx)), cl(Math.floor(at[1] - ry)), cl(ceil(at[0] + rx)), cl(ceil(at[1] + ry))]; this._pass('push', { ...B, uGo: go, uSweep: sweep ? 0.85 : 0, uFilm: sweep ? 0.1 : 1, uNick: this.nick, uLeft: left, uFront: this.front }, box)
      if (this.odd++ % 3 === 2) { if (stick[0]) this._lie(q); const O = [], F = { uOrg: [Math.floor(at[0]) - this.V / 2, Math.floor(at[1]) - this.V / 2], uStick: stick, uFilmA: this.film[0].t[0], uFilmB: this.film[0].t[1] }; for (let j = 0; j < 4; j++) { const r = Math.random(), g = Math.random() * 6.2832, l = (0.05 + 0.75 * r) * broad * 1.7 * fine * cos(g), c = (0.02 + 0.13 * r) * fine * sin(g); O.push(round(e[0] * l - e[1] * c), round(e[1] * l + e[0] * c)) } const far = 8, ah = this.front > 0 ? 1 : -1, X_ = e[0] * ah * 0.8 * fine, Y_ = e[1] * ah * 0.8 * fine, wide = [cl(box[0] + Math.floor(min(0, X_))), cl(box[1] + Math.floor(min(0, Y_))), cl(box[2] + ceil(max(0, X_))), cl(box[3] + ceil(max(0, Y_)))]; if (!this.no.roll) this._pass('roll', { ...B, uO: O, uAhead: ah, uFar: far,  uRoll: roll, uClose: close, uFlee: flee, ...F }, wide); const old = this.s[1].t; if (stick[0]) this._film('stick', { ...B, ...F, uA: old[0], uB: old[1], uIn: wide }) }
    }
    const F = this.fresh, L = this._box(x0 + (T[0] * d) / 2, y0 + (T[1] * d) / 2, long + d / 2 + 0.45); if (F && L[0] < F[2] && L[2] > F[0] && L[1] < F[3] && L[3] > F[1]) { const e = a === null ? T : [-sin(a), cos(a)]; this._top('stir', { uAt: [X(x0 + T[0] * d), X(y0 + T[1] * d)], uFrom: [X(x0), X(y0)], uEdge: e, uBlade: blade, uRimAt: [this.W / 2, 1e6], uAhead: this.front > 0 ? 1 : -1 }, L) }
    this.pen = [x0 + T[0] * d, y0 + T[1] * d]; { const q = a === null ? 0 : a; this._soft('work', { uAt: this.pen, uEdge: a === null ? T : [-sin(q), cos(q)], uSize: [w, w], uBlade: [long, broad, 0, 0] }, this.gl.MAX) }
  }
  /** The knife is lifted: what lies under it parts, and as much as the blade can hold stays on it. */
  lift(a, tool = KNIFE) { this.held = null; if (!this.way || !this.pen) return; const [x, y] = this.pen, d = 0.0301 * (abs(sin(a)) + abs(cos(a))), T = [-sin(a), cos(a)]; if (tool.stick[0] && !this.no.film) { this.odd = 2; this.stroke([x, y], [x + T[0] * d * this.front, y + T[1] * d * this.front], { ...tool, a, left: [0.9, 0.9, 0], roll: [0, 0, 0, 0.1], stick: [0.7, 0, 0.3] }) } this.way = 0; this.pen = null; this.held = null }
  /** One more bit of rope: paint number k, so much of it (cubic centimetres), at x, y. */
  squeeze(k, volume, x, y, r = 0.36) {
    this.all[k] += volume; this.moved = 60; if (this.asked) this.asked[k] += volume
    const high = volume / (0.465 * Math.PI * r * r), one = Array(8).fill(0); one[k] = 1; const b = this._box(x, y, r * 1.1); this._live(this._box(x, y, r + 0.6))
    const S = { uP: [x, y, r, high], uAddA: one.slice(0, 4), uAddB: one.slice(4) }; this._pass('squeeze', S, b); this._top('fresh', S, b); const f = this.fresh; this.fresh = f ? [min(f[0], b[0]), min(f[1], b[1]), max(f[2], b[2]), max(f[3], b[3])] : b
  }
  /** How much of each paint lies inside a circle, by what the scale said last. */
  inside(x, y, r) { const [a, b] = this.sums, { F } = this, s = Array(7).fill(0); if (!a || !b) return s; const one = 1 / this.fine ** 2; for (let j = 0, i = 0; j < F; j++) for (let k = 0; k < F; k++, i += 4) { const d = hypot((k + 0.5 - F / 2) * FIELD - x, (j + 0.5 - F / 2) * FIELD - y) - r, w = max(0, min(1, 0.5 - d / FIELD)); if (w && max(abs(k + 0.5 - F / 2), abs(j + 0.5 - F / 2)) < this.rim / FIELD) for (let n = 0; n < 7; n++) s[n] += w * one * (n < 4 ? a[i + n] : b[i + n - 4]) } return s }
  /** Where the most of it lies: the middle of the circle of that size that holds most. */
  heap(r) { let best = 0, at = [0, 0]; for (let y = -4; y <= 4; y += 0.5) for (let x = -4; x <= 4; x += 0.5) { const m = this.inside(x, y, r).reduce((p, q) => p + q, 0); if (m > best * 1.02) (best = m), (at = [x, y]) } return at }
  /** The line from top to bottom that has so much of all the paint on the glass to its left. */
  half(part = 0.5) { const [a, b] = this.sums, { F } = this; if (!a || !b) return 0; const c = Array(F).fill(0); for (let j = 0, i = 0; j < F; j++) for (let k = 0; k < F; k++, i += 4) if (max(abs(k + 0.5 - F / 2), abs(j + 0.5 - F / 2)) < this.rim / FIELD) for (let n = 0; n < 7; n++) c[k] += n < 4 ? a[i + n] : b[i + n - 4]; const all = c.reduce((p, q) => p + q, 0); let s = 0; for (let k = 0; k < F; k++) { if (s + c[k] >= all * part) return (k + (all * part - s) / (c[k] || 1) - F / 2) * FIELD; s += c[k] } return 0 }
  /** The glass is lifted off the table: what hangs over its edge stays behind, with a gap between the two. */
  tear() { if (!this.hangs && !this.off.some((x) => x > 1e-3)) return false; this.hangs = false; const S = { uRim: this.rim, uGo: round(0.3 * this.fine) }; this._pass('tear', S); if (this.fresh) { this._top('tearTop', S); this.fresh = [0, 0, this.W, this.W] } this.moved = max(this.moved, 30); this._live([0, 0, this.W, this.W]); return true }
  /** Takes away a little of what has fallen off the glass; keep: how much of it is left after this moment. Or, with an edge: of what lies on the glass that close to its edge. */
  tidy(keep, edge = 0) { this._pass('tidy', { uRim: this.rim, uKeep: keep, uEdge: edge }) }
  /** Draws what lies in the circle to its middle, turning, and up into the cup; keep: how much of it is left after this moment. */
  suck(x, y, r, inward, turn, keep) { if (this.fresh) this._top('fade', { uMulA: [0.8, 0.8, 0.8, 0.8], uMulB: [0.8, 0.8, 0.8, 0.8], uC: [x, y, r] }); this._pass('suck', { uC: [x, y, r], uG: [inward, turn, keep] }, this._box(x, y, r + 0.02)) }
  /** All of it grows less by the same share. */
  shrink(f) { const m = [f, f, f, f]; this._pass('give', { uMulA: m, uMulB: m }) }
  /** Takes so much of paint number k back again, wherever it has got to by now. */
  undo(k, volume) { const f = this.all[k] > 0 ? max(0, 1 - volume / this.all[k]) : 0, m = Array(8).fill(1), S = () => ({ uMulA: m.slice(0, 4), uMulB: m.slice(4) }); m[k] = f; this._pass('give', S()); this._film('give', S()); if (this.fresh) this._top('fade', { ...S(), uC: [0, 0, 0] }); for (const l of [this.all, this.off, this.stuck, ...(this.asked ? [this.asked] : [])]) l[k] *= f; this.gen++; this.moved = max(this.moved, 4); this.next = 0 }
  wipe(x, y, dx, dy) { this._pass('wipe', { uP: [x, y, dx, dy] }); if (this.fresh) this._top('fade', { uMulA: [0.8, 0.8, 0.8, 0.8], uMulB: [0.8, 0.8, 0.8, 0.8], uC: [0, 0, 0] }) }
  gather(inward, turn, one) { this._pass('gather', { uG: [inward, turn, one], ...this.truth }) }
  /** Surface and soft surface, where something has changed. */
  surface() {
    if (!this.dirty) return
    const { gl, p, W } = this, b = this.touched || [0, 0, W, W], q = this.low[0], cut = (m, k) => { const c = (v) => max(0, min(W / k, v)); const x = c(Math.floor(b[0] / k) - m), y = c(Math.floor(b[1] / k) - m); gl.scissor(x, y, c(ceil(b[2] / k) + m) - x, c(ceil(b[3] / k) + m) - y) }; this.dirty = false; this.touched = null; gl.enable(gl.SCISSOR_TEST)
    bind(gl, this.highF); cut(3, 1); p.height.use({ uA: this.a, uB: this.b, uSize: [this.w, this.w], uRim: this.rim }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    bind(gl, this.lowF[0]); cut(18, 4); p.soft.use({ uS: this.high, uWorked: this.work, uD: [1.6 / q.w, 0] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); bind(gl, this.lowF[1]); cut(18, 4); p.soft.use({ uS: this.low[0], uWorked: this.work, uD: [0, 1.6 / q.h] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST)
  }
}
