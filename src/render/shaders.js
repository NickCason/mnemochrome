// The table seen from above, in the light of a window at the upper left. Lengths in centimetres, x to the right, y up. Whatever lies flat shows its colour exactly as it was mixed; only what is furrowed glints.
export const COMMON = `
uniform vec4 uView;                 // the middle of the picture, and how much of the table it shows
uniform vec3 uLamp;uniform vec4 uFrom;uniform vec2 uTo;uniform float uFar,uWood;   // lamp: how a white sheet looks in the light that is on; to: the way to the light; from: where a near one stands, and how much one notices it; far: how far that is from the middle; wood: how bright the table is
uniform float uT,uPx;uniform vec2 uLean;   // lean: how far one has leaned over; what shines moves with it
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){s+=a*noise(p);p=m*p*2.03;a*=.5;}return s;}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// the window as something shiny sees it: four panes with a cross between them, and the bright wall beside it
float window(vec3 r,float soft){vec2 q=r.xy/max(r.z+1.,.05)*2.-uTo+uLean*.55;q=mat2(.97,.24,-.24,.97)*q;vec2 h=vec2(.27,.36);float e=soft+.012,o=smoothstep(e,-e,max(abs(q.x)-h.x,abs(q.y)-h.y));
  o*=1.-.92*max(smoothstep(e+.014,-e+.014,abs(q.x)),smoothstep(e+.014,-e+.014,abs(q.y+.07)))*smoothstep(.30,.0,soft);return o;}
float around(vec3 r){vec2 k=r.xy+uLean*.3;return .10*smoothstep(-.4,1.2,dot(k,vec2(-.6,.7)))+.05*smoothstep(.2,1.,length(k))+.34*smoothstep(.20,.02,abs(dot(k,vec2(.74,-.52))-.58))*smoothstep(1.,.2,abs(dot(k,vec2(.52,.74))));}
/** What flakes in a coat mirror, lying in it like tiny panes. face, mid, flop: their colour towards the light, beside it and away from it; spark: how finely and how coarsely they glitter, how gently the light spreads over them, how much of the rainbow is in them. */
struct Gleam{vec3 face,mid,flop;vec4 spark;};
float lobe(float a,float soft){return mix(.15+1.75*exp(-a*a*2.3)+.22*exp(-a*a*.55),.42+.62*exp(-a*a*1.1),soft);}
vec3 path(Gleam g,float a){float t=min(1.,a*.7),s=1.-t;return g.face*s*s+g.mid*2.*s*t+g.flop*t*t;}
/** Pearl, and foil that splits the light. h: how thick it is there, and round about; z: how much it has been pushed about: then its flakes have turned with it, and lie differently from place to place.
 * z = 0: sprayed on a flat board. There the colors run along the seam, so both halves show the same ones. z < 0: sprayed on a thing.
 * Pearl is white like the inside of a shell: warm towards the light, then a hint of sea green, a cool gray in the shade. The least furrow turns its flakes, so it shines along every ridge.
 * Foil throws back one color after the other and then begins again: rose, green, blue, in bands along every ridge. They are the paint's own three, so whatever has been mixed in colors them, too. */
vec3 skins(Gleam g,vec3 n,vec2 p,vec3 h,float foil){
  vec2 m=n.xy/max(n.z,.158),to=uLean*.55-uTo,w=vec2(0.),v=w;float z=max(h.z,0.),e=h.x-h.y,far=length(to);vec3 c=vec3(0.),all=g.face+g.mid+g.flop;
  if(z>0.){vec2 d=vec2(p.x*.34+p.y*.12,p.y*.86-p.x*.10);d+=(noise(d*1.7+9.)-.5)*1.4+h.y*1.2;vec2 f=d*2.4+5.;w=(vec2(noise(d*1.2+3.1),noise(d*1.4+17.7))-.5)*z;v=w*.64+(vec2(noise(f),noise(f*1.17+9.))-.5)*.33*z;}
  if(foil<1.){float a=length(2.*m*(1.+z*1.6/(1.+8.*dot(m,m)))+to+w*1.8);vec3 k=(z>0.?a+w.x*1.8-e*4.5:h.z<0.?a+dot(p,vec2(.03,.075)):far-p.y*.13)-vec3(.50,1.15,1.95);k=exp(-3.6*k*k)+1e-4;c=(g.face*k.x+g.mid*k.y+g.flop*k.z)/(k.x+k.y+k.z);if(z<=0.)c=max(mix(all/3.,c,1.9),0.);
    c=(c*(.40+.51*exp(-a*a*.5))+mix(c,vec3(1.05,.99,.93)*max(c.r,max(c.g,c.b)),.65)*.60*exp(-a*a*8.))*(1.+clamp(e*3.4,-.25,.25));}                    // (where the light is brightest it is white, whatever has been mixed in)
  if(foil>0.){float a=length((2.*m+to)*.62+v*1.7),f=.10+dot(uLean,vec2(.22,.16))+(z>0.?a*.42+v.x*1.5+h.x*1.5+e*3.5:(h.z<0.?a*.72:far*.45)+dot(p,vec2(.035,.135))+dot(uLean,vec2(.45,.35)));vec3 k=pow(.5+.5*cos(6.2832*(f-vec3(0.,.3333,.6667))),vec3(1.7));k/=k.x+k.y+k.z;vec3 b=g.face*k.x+g.mid*k.y+g.flop*k.z;
    float pure=smoothstep(.12,.70,min(all.r,min(all.g,all.b))/max(max(all.r,max(all.g,all.b)),1e-4));b=max(mix(vec3(dot(b,vec3(.3333))),b,1.+.85*pure),0.);                    // (what has been mixed in keeps its own color: only pure foil plays with all of them)
    b=b*(.40+.70*exp(-a*a*1.5)+.22*smoothstep(-.03,.05,e))*mix(.80,1.10,smoothstep(-.5,.5,2.*n.z*dot(n.xy,uTo)))+vec3(1.,.97,.94)*.28*pure*exp(-a*a*7.)*g.mid.g;c=mix(c,b,foil);}
  return c;}
/** n: how the surface lies; p: the place, for every flake lies a little differently; stir: changes where the coat is moved, and then they lie differently. */
vec3 flakes(Gleam g,vec3 n,vec2 p,float stir,vec3 h){
  vec3 c=vec3(0.),r=reflect(vec3(0.,0.,-1.),n);vec2 q=r.xy/max(r.z+1.,.05)*2.-uTo+uLean*.55;float soft=g.spark.z,foil=smoothstep(.08,.80,g.spark.w),skin=max(foil,smoothstep(.70,1.,soft));
  // the fine ones, too small to be told apart: each lies a little differently, so the coat has a grain, and only where the light just gets lost
  if(skin<.999){float k=1./max(.0125,uPx*1.9);for(int i=0;i<2;i++){vec2 e=floor(p*k*(i==0?1.:.61)+float(i)*5.3);float a=length(q+(vec2(hash(e+3.1),hash(e+9.7))-.5)*1.5*g.spark.x);c+=.5*path(g,a)*lobe(a,soft);}}
  if(skin>0.)c=mix(c,skins(g,n,p,h,foil/skin),skin);
  // the coarse ones, six-sided, each with a flash of its own
  if(g.spark.y>.01){for(int i=0;i<3;i++){float w=float(i),b=w*1.1+.4;vec2 u=mat2(cos(b),sin(b),-sin(b),cos(b))*p*(9.5+w*3.1)+w*17.3,e=floor(u),f=u-e-.5;f-=(vec2(hash(e+1.7),hash(e+5.3))-.5)*.44;float h=hash(e+w*3.7+.5),v=h*6.28;f=abs(mat2(cos(v),sin(v),-sin(v),cos(v))*f);
      float size=mix(.17,.36,hash(e+8.8)),d=max(f.x*.866+f.y*.5,f.y)-size,s=uPx*(9.5+w*3.1),in_=smoothstep(s,-s,d)*step(h,.35+.55*g.spark.y);if(in_>0.){vec2 t=(vec2(hash(e+2.9+stir),hash(e+7.1+stir))-.5)*2.3;float a=length(q+t);
        vec3 hue=.78+mix(.34,.70,foil)*cos(6.2832*(hash(e+4.4)+a*.35+vec3(0.,.33,.67))),m=mix(path(g,.3),vec3(dot(path(g,.3),vec3(.33))),.35)*2.2;c=mix(c,m*hue*(.16+.75*exp(-a*a*2.6)+9.*exp(-a*a*46.)),in_*min(1.,g.spark.y*1.3));}}}
  return c;}
vec3 flakes(Gleam g,vec3 n,vec2 p,float stir){return flakes(g,n,p,stir,vec3(0.));}
/** Is there anything in it that gleams? (In red paint only the red of it comes through, so all three count.) */
bool gleams(Gleam g){return dot(g.face+g.flop,vec3(1.))>.002;}
float fall(vec2 p){float r=uFar/length(vec3(p-uFrom.xy,uFrom.z));return mix(1.,min(r*r*r,1.8),uFrom.w);}
vec3 screen(vec3 c){c=max(c,0.)*uLamp;c=mix(c,1.-exp(-(c-.8)*1.2)*.2,step(.8,c)*smoothstep(1.,1.6,max(c.r,max(c.g,c.b))));return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(.4166667))-.055,step(.0031308,c));}
`
export const FULL = `uniform vec4 uView;out vec2 x;out vec2 vUv;void main(){vUv=vec2(gl_VertexID&1,gl_VertexID>>1);x=uView.xy+(vUv-.5)*uView.zw;gl_Position=vec4(vUv*2.-1.,0.,1.);}`

export const PAINT = `
uniform vec4 uK[21];                // what each paint swallows, twelve bands in three fours
uniform vec4 uCoverA,uCoverB;       // how strongly each scatters
uniform vec4 uEye[9];               // twelve bands to red, green, blue
uniform vec4 uFlakeA,uFlakeB;       // how many flakes there are in each paint
uniform vec3 uFace[7],uMid[7],uFlop[7];uniform vec4 uSpark[7],uVeilA,uVeilB,uPlainA,uPlainB;
/** A coat of so much of each paint over a ground that gives back g of every band: its color, how much of the ground it hides, how it gleams. */
struct Coat{vec3 c;float hides;Gleam m;};
Coat coat(vec4 a,vec4 b,float g){
  float S=dot(a,uCoverA)+dot(b.xyz,uCoverB.xyz)+1e-6;vec4 k[3];
  for(int i=0;i<3;i++)k[i]=(a.x*uK[i]+a.y*uK[3+i]+a.z*uK[6+i]+a.w*uK[9+i]+b.x*uK[12+i]+b.y*uK[15+i]+b.z*uK[18+i])/S;
  vec3 c=vec3(0.);float d=S*150.;
  for(int i=0;i<3;i++){vec4 A=1.+k[i],B=sqrt(max(A*A-1.,1e-7)),q=B/tanh(clamp(B*d,1e-4,9.)),R=(1.-g*(A-q))/(A-g+q);c+=vec3(dot(R,uEye[i]),dot(R,uEye[3+i]),dot(R,uEye[6+i]));}
  float hides=1.-exp(-d*1.2);Gleam m=Gleam(vec3(0.),vec3(0.),vec3(0.),vec4(0.));
  float fl=dot(a,uFlakeA)+dot(b.xyz,uFlakeB.xyz),h=dot(a,vec4(1.))+b.x+b.y+b.z;
  if(fl>1e-5){vec4 fa=a*uFlakeA/fl,fb=b*uFlakeB/fl;float w[7]=float[7](fa.x,fa.y,fa.z,fa.w,fb.x,fb.y,fb.z);for(int i=0;i<7;i++){m.face+=w[i]*uFace[i];m.mid+=w[i]*uMid[i];m.flop+=w[i]*uFlop[i];m.spark+=w[i]*uSpark[i];}
    float some=(1.-exp(-3.2*fl/h))*(1.-exp(-h*60.));vec4 pa=a*uPlainA,pb=b*uPlainB;vec3 T=vec3(0.);for(int i=0;i<3;i++){vec4 e=exp(-2.6*(pa.x*uK[i]+pa.y*uK[3+i]+pa.z*uK[6+i]+pa.w*uK[9+i]+pb.x*uK[12+i]+pb.y*uK[15+i]+pb.z*uK[18+i])/h);T+=vec3(dot(e,uEye[i]),dot(e,uEye[3+i]),dot(e,uEye[6+i]));}T=max(T,0.)*some;
    m.face*=T;m.mid*=T;m.flop*=T;m.spark.xy*=some;c*=1.-some*(dot(fa,uVeilA)+dot(fb.xyz,uVeilB.xyz));}
  return Coat(c,hides,m);}`

const PLACE_ = `uniform vec4 uGlass,uFlip;in vec2 x,vUv;out vec4 o;                       // flip: cosine and sine of how far the palette is turned over, how high its middle is held, how high the eye is over the table
/** Which place of the palette one sees where the table has the place p, in the palette's own directions; w: how much smaller it looks there across the axis it turns round. */
vec3 onto(vec2 p){float k=uFlip.w*uFlip.x+p.x*uFlip.y;if(abs(k)<.02*uFlip.w)k=k<0.?-.02*uFlip.w:.02*uFlip.w;float u=p.x*(uFlip.w-uFlip.z)/k,z=uFlip.w-uFlip.z-u*uFlip.y;return vec3(u,p.y*z/uFlip.w,max(abs(uFlip.x),.02));}
/** The side of the slab that rises while it turns: where one looks into it, x is how deep (0 at the face one sees, 1 at the other), y how far along, z whether one sees it at all. */
vec3 side(vec2 p){float c=uFlip.x,s=uFlip.y,R=uGlass.z;if(s<.002)return vec3(0.);float w=(uFlip.w*R*c-p.x*(uFlip.w-uFlip.z-R*s))/(uFlip.w*s-p.x*c),z=uFlip.z+R*s+w*c,y=p.y*(uFlip.w-z)/uFlip.w;w*=c>0.?-1.:1.;return vec3(w/.92,y,step(0.,w)*step(w,.92)*smoothstep(R-.02,R-.10,abs(y)));}
float shadow(vec2 g,float d){float up=uFlip.z,s=1.5+up*.7;vec2 q=g+uTo*.69*(1.+up*.5),b=vec2(uGlass.z*max(abs(uFlip.x),.04),uGlass.w);return 1.-.42*(1.-.45*smoothstep(0.,6.,up))*smoothstep(s,-.4-up*.4,box(q,b,min(.5,b.x)))*(up>.01?1.:smoothstep(-.02,.05,d)*exp(-max(d,0.)*1.5));}     // of the palette on the table
`
/** What lies still: the table, grey linoleum; and the palette, a sheet of glass on a board, dark green where one looks into its edge, bright where that catches the light. Drawn anew only when something of it moves. */
export const GROUND_F = `${COMMON}${PLACE_}void main(){vec2 p=x-uGlass.xy,l=uTo;
  float n=fbm(x*3.1),f=noise(x*41.),sp=smoothstep(.80,.95,noise(x*17.+31.));vec3 c=vec3(.300,.300,.296)*(1.+.045*(n-.47)+.05*(f-.5)+.05*sp);
  float light=1.03+.018*dot(x-uView.xy,l);c*=light*shadow(p,box(p,uGlass.zw,.35));vec3 h=onto(p);vec2 g=h.xy;float d=box(g,uGlass.zw,.35),e=d*h.z-.13*abs(uFlip.y);
  if(uFlip.x<=0.){if(e<.06){float in_=smoothstep(uPx,-uPx,e);c=mix(c,vec3(.10,.17,.15)*(1.+1.6*smoothstep(-.10,.0,e)),in_);}}
  else if(e<.06){vec3 s=vec3(.520,.520,.514)*(1.+.02*(noise(g*60.)-.5)+.015*(fbm(g*2.)-.5))*light;
    float rim=smoothstep(.075,.03,abs(d+.075)),lit=dot(normalize(g/uGlass.zw),l);s=mix(s,vec3(.145,.215,.19)*light*(1.+.5*lit),rim*.72);s+=vec3(.80,.92,.88)*(smoothstep(.030,.0,abs(d+.012))*(.30+.55*smoothstep(-.2,1.,lit))+smoothstep(.022,.0,abs(d+.165))*.22*smoothstep(.3,-1.,lit));
    s=mix(s,vec3(.13,.22,.19)*(1.+1.5*smoothstep(-.10,.0,e)),smoothstep(.0,.02,d));c=mix(c,s*(1.-.38*abs(uFlip.y)),smoothstep(uPx,-uPx,e));}
  o=vec4(c,1.);}`

/** The same out of the pictures of the room: each light by itself, the leaves in front of the sun; and the glass with its bevel, which is one of the things in it, but turns over when it is asked to. The middle of the glass is opal and always evenly lit: there colours are judged. */
export const ROOM_F = `${COMMON}${PLACE_}uniform sampler2D uP0,uP1,uP2,uP3,uQ0,uQ1,uLeaf;uniform vec4 uR[4],uG[4],uS[2],uSr,uGlow;uniform float uNow;
vec3 one(sampler2D s,vec4 r,vec2 x){vec2 u=(x-r.xy)/r.zw;vec3 t=textureLod(s,vec2(clamp(u.x,0.,1.),1.-u.y),0.).rgb;return 1.25*t*t*t*clamp((x.x-r.x)/4.,0.,1.)*clamp((r.x+r.z-x.x)/4.,0.,1.);}
float away(vec2 q,vec2 b){return length(max(abs(q)-b,0.));}
float leaves(vec2 x){vec2 w=vec2(sin(uNow*.41)+.45*sin(uNow*1.07+1.),cos(uNow*.33)+.45*sin(uNow*.83+2.))*.32;float a=textureLod(uLeaf,(mat2(.94,.34,-.34,.94)*x+w)/27.+.13,0.).x,b=textureLod(uLeaf,(mat2(.31,-.95,.95,.31)*x+w*1.7)/19.+.57,0.).x,n=2.4*noise(x*.5+w*.6);
  return smoothstep(.10,.90,a)*mix(.30,1.,smoothstep(.05,.95,b))*smoothstep(1.1,3.6,away(x-uGlass.xy,vec2(5.2))+n)*smoothstep(1.1,3.6,away(x-vec2(46.,0.),vec2(7.6,8.))+n);}
void main(){vec2 p=x-uGlass.xy,l=uTo;float s=leaves(x),up=step(.002,uFlip.y);vec3 c=one(uP0,uR[0],x)*uG[0].rgb*mix(1.,s,uG[0].w)+one(uP1,uR[1],x)*uG[1].rgb*mix(1.,s,uG[1].w)+one(uP2,uR[2],x)*uG[2].rgb*mix(1.,s,uG[2].w)+one(uP3,uR[3],x)*uG[3].rgb*mix(1.,s,uG[3].w);
  vec3 h=onto(p);vec2 g=h.xy;float d=box(g,uGlass.zw,.35),e=d*h.z-.13*abs(uFlip.y);
  float cover=smoothstep(uPx,-uPx,d*h.z);
  if(up>.5){c*=mix(1.,shadow(p,box(p,uGlass.zw,.35)),smoothstep(.0,.22,uFlip.y));vec2 y=g*vec2(uFlip.x<0.?-1.:1.,1.)+uGlass.xy;vec3 k=(one(uQ0,uSr,y)*uS[0].rgb+one(uQ1,uSr,y)*uS[1].rgb)*(1.-.30*uFlip.y);k+=uLamp*.50*smoothstep(.06,.12,-d)*smoothstep(.46,.40,-d)*uFlip.y*window(normalize(vec3(g*.10+vec2(uFlip.y*1.4-.5,.2),1.)),.3);c=mix(c,k,cover);
    vec3 q=side(p);if(q.z>0.){float t=q.x,a=fbm(vec2(q.y*.55+uFlip.x*1.3,t*.8)),far=smoothstep(5.2,4.2,abs(q.y));vec3 e=mix(vec3(.040,.125,.108),vec3(.21,.44,.385),smoothstep(.28,.62,a)*(.5+.5*far))*(1.-.35*smoothstep(.15,.75,t));e+=vec3(.42,.70,.63)*(smoothstep(.09,.0,t)*.9+smoothstep(.93,1.,t)*.30+.30*exp(-pow((t-.30-.06*uFlip.x)*9.,2.))*far)+vec3(.8,.95,.9)*window(normalize(vec3((t-.5)*.5-.35+uFlip.x*.3,q.y*.05+.30,1.)),.10)*.5;c=mix(c,uLamp*e*(.55+.45*uFlip.y),q.z*(1.-cover));cover=max(cover,q.z);}}
  if(uGlow.z>0.){float q=dot(x-uGlow.xy,x-uGlow.xy);c+=uLamp*vec3(1.,.72,.40)*uGlow.z*(exp(-min(q*.42,40.))*1.4+exp(-min(q*.030,40.))*.10);}
  c/=max(uLamp*fall(x),vec3(.02));
  if(uFlip.x>0.){float in_=smoothstep(uPx,-uPx,box(g,uGlass.zw-.48,.14)*h.z);c=mix(c,vec3(.520,.520,.514)*(1.+.016*(noise(g*60.)-.5)+.012*(fbm(g*2.)-.5))*(1.03+.018*dot(p,l))*(1.-.30*abs(uFlip.y)),in_);}
  o=vec4(c,cover);}`

export const TABLE_F = `${COMMON}${PAINT}${PLACE_}uniform sampler2D uA,uB,uHigh,uLow,uGround,uTA,uTB;uniform float uFresh;uniform vec2 uSize;uniform vec3 uBack,uBackF,uBackM,uBackB;uniform vec4 uBackG;uniform float uSpot;      // size: of the field that can carry paint; back: the colour on the other side, and how it gleams
float beyond(vec2 g){return max(abs(g.x)-uGlass.z,abs(g.y)-uGlass.w);}                  // the edge of the glass: above 0 is the table
void main(){vec2 p0=x-uGlass.xy,l=uTo;vec3 h0=onto(p0);vec4 c0=texelFetch(uGround,ivec2(gl_FragCoord.xy),0);vec3 c=c0.rgb;float dark=mix(1.,.045,uSpot);                  // dark: while one looks at the color, light falls on the glass alone, as on a painting in a museum
  vec2 g=h0.xy;float d=box(g,uGlass.zw,.35),in_=smoothstep(uPx,-uPx,d*h0.z);
  // up: the palette is off the table. lies: what one sees here is not on it but on the table, where it stays while the palette turns over
  bool up=uFlip.y>.002,lies=false;float hit=0.;
  // what lies there as seen without its flakes, how much of it covers the ground, how bright it is; and the flakes in it. They are worked out in one place for both sides, or the program would hold all of that twice and be slower to start
  vec3 bare=vec3(0.),N=vec3(0.,0.,1.),how=vec3(0.);float much=0.,lit=1.,gain=1.,stir=0.;Gleam G=Gleam(vec3(0.),vec3(0.),vec3(0.),vec4(0.));
  // the other side: the colour, laid on behind the glass up to its bevel. As long as one sees it one sees no paint, not on the table either
  if(uFlip.x<=0.){float on=smoothstep(uPx,-uPx,box(g,uGlass.zw-.48,.14)*h0.z);if(on>0.){float dip=noise(g*26.)-noise(g*26.+.18);G=Gleam(uBackF,uBackM,uBackB,uBackG);N=normalize(vec3((g*vec2(-1.,1.)-vec2(-1.6,1.2))*.045+vec2(uFlip.y*.9,0.),1.));
      bare=uBack*(1.+.05*dip)+.010*window(normalize(vec3((g-vec2(-uGlass.z*.55,uGlass.w*.5))*vec2(.10,.10)+vec2(-.30+uFlip.y*.8,.32),1.)),.06)+uFlip.y*.10*window(normalize(vec3(g*.05+vec2(uFlip.y-.55,.1),1.)),.12);much=on;lit=(1.02+.010*dot(p0,l))*(1.-.42*uFlip.y);}}
  else{
  if(d<0.)c+=in_*.013*window(normalize(vec3((g-vec2(-uGlass.z*.55,uGlass.w*.5))*vec2(.10,.10)+vec2(-.30,.32),1.)),.06);                                     // the window, faint in the glass
  // while the palette turns over, the paint stands off it: the look goes down through it until it meets the surface
  if(uFlip.y>.002){float K=max(uFlip.w*uFlip.x+p0.x*uFlip.y,.12*uFlip.w);vec2 per=clamp(vec2(uFlip.w*uFlip.y-p0.x*uFlip.x,-p0.y)/K,-7.,7.);float n=1.25,was=0.;for(int i=0;i<52;i++){float z=1.25*(1.-float(i+1)/52.),h=textureLod(uHigh,(h0.xy+per*z)/uSize+.5,0.).x*step(beyond(h0.xy+per*z),0.)-z;if(hit<.5){if(h>=0.&&h+z>.0006){hit=1.;n=z+(1.25/52.)*h/max(h-was,1e-4);}else was=h;}}
    if(hit>.5)g=h0.xy+per*n;else lies=d>0.;}
  if(lies){g=p0;in_=0.;d=box(p0,uGlass.zw,.35);}
  // the paint: on the glass, and wherever it has been pushed over the edge
  vec2 u=g/uSize+.5;
  if(max(abs(u.x-.5),abs(u.y-.5))<.497&&!(up&&(lies?beyond(g)<0.:beyond(g)>0.))){
    vec2 e=1./vec2(textureSize(uHigh,0)),cm=uSize*e*2.,H=textureLod(uHigh,u,0.).xy;float hl=textureLod(uLow,u,0.).x,under=0.;for(int i=1;i<4;i++){float k=.12+float(i)*.16;under+=textureLod(uLow,u+l*k/uSize,0.).x*(up?step(0.,lies?beyond(g+l*k):-beyond(g+l*k)):1.);}
    c*=1.-.50*smoothstep(0.,.8,under)*smoothstep(.03,.0,H.x);                                 // its shadow
    if(H.x>.0002){
      vec4 a=vec4(0.),b=vec4(0.);for(int i=0;i<4;i++){vec2 k=u+e*.55*vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);a+=textureLod(uA,k,0.)*.25;b+=textureLod(uB,k,0.)*.25;}
      if(uFresh>0.){vec4 ta=textureLod(uTA,u,0.),tb=textureLod(uTB,u,0.);float c=min(1.,dot(ta,vec4(1.))+dot(tb.xyz,vec3(1.)));a=a*(1.-c)+ta*H.x;b=vec4(b.xyz*(1.-c)+tb.xyz*H.x,0.);}                    // fresh paint covers what lies below it
      vec2 s=vec2(0.);for(int i=0;i<4;i++){vec2 k=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);s+=k*textureLod(uHigh,u+e*k,0.).y;}s/=2.*cm;                                                  // how the surface slopes
      // near its edge thick paint is round: there the slope is taken over a wider stretch
      vec2 q0=1./vec2(textureSize(uLow,0)),w=vec2(textureLod(uLow,u+vec2(q0.x,0.),0.).x-textureLod(uLow,u-vec2(q0.x,0.),0.).x,textureLod(uLow,u+vec2(0.,q0.y),0.).x-textureLod(uLow,u-vec2(0.,q0.y),0.).x)/(uSize*q0*2.);
      float lip=smoothstep(.12,.42,1.-hl/max(H.x,1e-4))*smoothstep(.004,.03,H.x);s=mix(s,w*1.7,lip*.75*in_);vec3 nn=normalize(vec3(-s*.85*smoothstep(.002,.030,H.x),1.));
      if(uFlip.y>.001&&!lies)nn=normalize(vec3(nn.x*uFlip.x-nn.z*uFlip.y,nn.y,max(nn.x*uFlip.y+nn.z*uFlip.x,.08)));                 // (it is turned with the palette, and mirrors the window from another side)
      // the shadow a heap throws down to the right, softer the farther away
      float sh=0.;for(int i=1;i<5;i++){float k=float(i)*.13;sh=max(sh,textureLod(uLow,u+l*k/uSize,0.).x*(1.-.10*float(i))-H.x-k*.42);}float shade=1.-.55*smoothstep(0.,.16,sh);
      Coat laid=coat(a,b,mix(uWood,.52,in_)*(1.-.4*smoothstep(0.,.8,under)));vec3 p=laid.c;float wet=smoothstep(.0008,.0045,H.x);
      // light on the paint: what faces the window is brighter, hollows are darker
      vec3 L=normalize(vec3(l,1.05));float lam=max(0.,dot(nn,L))/L.z,hollow=clamp(1.+(H.x-hl)*2.2,.62,1.12);
      vec3 v=normalize(vec3((uView.xy-x)*.012,1.)),r=reflect(-v,nn);float fr=.04+.96*pow(1.-max(0.,dot(nn,v)),5.),kink=clamp(length(fwidth(nn.xy))*2.2-.10,0.,1.),rough=.045+.30*kink;                  // where the surface bends within one point of the picture, the glint spreads: else it would break into dots
      vec3 q=p*mix(1.,mix(.30,1.,lam)*hollow,.80)*mix(1.,shade,.8);q+=fr*(window(r,rough)*15.*(1.-.86*kink)+window(r,.22)*1.6+around(r)*4.)*mix(1.,shade,.6);
      G=laid.m;N=nn;how=vec3(H.x,hl,1.);stir=floor(H.x*22.);gain=mix(1.,shade,.7);bare=q;much=wet;lit=mix(shadow(p0,d),1.,in_)*(lies?1.:1.-.38*abs(uFlip.y));
    }
  }}
  if(much>0.){if(gleams(G))bare+=flakes(G,N,g,stir,how)*gain;c=mix(c,bare*lit,much);}
  o=vec4(screen(c*fall(x)*mix(dark,1.,max(c0.a,hit>.5?1.:0.)))+(hash(gl_FragCoord.xy+fract(uT))-.5)/255.,1.);
}`
