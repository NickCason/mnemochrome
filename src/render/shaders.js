// The table seen from above, in the light of a window at the upper left. Lengths in centimetres, x to the right, y up. Whatever lies flat shows its colour exactly as it was mixed; only what is furrowed glints.
export const COMMON = `
uniform vec4 uView;                 // the middle of the picture, and how much of the table it shows
uniform vec3 uLamp;uniform float uDim;   // lamp: how a white sheet looks in the light that is on; dim: how dark it grows away from the light
uniform float uT,uPx;uniform vec2 uLean;   // lean: how far one has leaned over; what shines moves with it
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){s+=a*noise(p);p=m*p*2.03;a*=.5;}return s;}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// the window as something shiny sees it: four panes with a cross between them, and the bright wall beside it
float window(vec3 r,float soft){vec2 q=r.xy/max(r.z+1.,.05)*2.-vec2(-.62,.66)+uLean*.55;q=mat2(.97,.24,-.24,.97)*q;vec2 h=vec2(.27,.36);float e=soft+.012,o=smoothstep(e,-e,max(abs(q.x)-h.x,abs(q.y)-h.y));
  o*=1.-.92*max(smoothstep(e+.014,-e+.014,abs(q.x)),smoothstep(e+.014,-e+.014,abs(q.y+.07)))*smoothstep(.30,.0,soft);return o;}
float around(vec3 r){vec2 k=r.xy+uLean*.3;return .10*smoothstep(-.4,1.2,dot(k,vec2(-.6,.7)))+.05*smoothstep(.2,1.,length(k))+.34*smoothstep(.20,.02,abs(dot(k,vec2(.74,-.52))-.58))*smoothstep(1.,.2,abs(dot(k,vec2(.52,.74))));}
/** What flakes in a coat mirror, lying in it like tiny panes. face, mid, flop: their colour towards the light, beside it and away from it; spark: how finely and how coarsely they glitter, how gently the light spreads over them. */
struct Gleam{vec3 face,mid,flop,spark;};
float lobe(float a,float soft){return mix(.15+1.75*exp(-a*a*2.3)+.22*exp(-a*a*.55),.42+.62*exp(-a*a*1.1),soft);}
vec3 path(Gleam g,float a){float t=min(1.,a*.7),s=1.-t;return g.face*s*s+g.mid*2.*s*t+g.flop*t*t;}
/** n: how the surface lies; p: the place, for every flake lies a little differently; stir: changes where the coat is moved, and then they lie differently. */
vec3 flakes(Gleam g,vec3 n,vec2 p,float stir){
  vec3 r=reflect(vec3(0.,0.,-1.),n);vec2 q=r.xy/max(r.z+1.,.05)*2.-vec2(-.62,.66)+uLean*.55;float soft=g.spark.z,cloud=soft>.6?(fbm(vec2(p.x*.16+p.y*.10,p.y*.42-p.x*.20)+3.)-.47)*.30*(soft-.6)*2.5:0.;
  // the fine ones, too small to be told apart: each lies a little differently, so the coat has a grain, and only where the light just gets lost
  vec3 c=vec3(0.);float k=1./max(.0125,uPx*1.9);for(int i=0;i<2;i++){vec2 e=floor(p*k*(i==0?1.:.61)+float(i)*5.3);float a=length(q+(vec2(hash(e+3.1),hash(e+9.7))-.5)*1.5*g.spark.x)+cloud;c+=.5*path(g,max(a,0.))*lobe(a,soft);}
  // the coarse ones, six-sided, each with a flash of its own
  if(g.spark.y>.01){for(int i=0;i<3;i++){float w=float(i),b=w*1.1+.4;vec2 u=mat2(cos(b),sin(b),-sin(b),cos(b))*p*(9.5+w*3.1)+w*17.3,e=floor(u),f=u-e-.5;f-=(vec2(hash(e+1.7),hash(e+5.3))-.5)*.44;float h=hash(e+w*3.7+.5),v=h*6.28;f=abs(mat2(cos(v),sin(v),-sin(v),cos(v))*f);
      float size=mix(.17,.36,hash(e+8.8)),d=max(f.x*.866+f.y*.5,f.y)-size,s=uPx*(9.5+w*3.1),in_=smoothstep(s,-s,d)*step(h,.35+.55*g.spark.y);if(in_>0.){vec2 t=(vec2(hash(e+2.9+stir),hash(e+7.1+stir))-.5)*2.3;float a=length(q+t);
        vec3 hue=.78+.34*cos(6.2832*(hash(e+4.4)+a*.35+vec3(0.,.33,.67))),m=mix(path(g,.3),vec3(dot(path(g,.3),vec3(.33))),.35)*2.2;c=mix(c,m*hue*(.16+.75*exp(-a*a*2.6)+9.*exp(-a*a*46.)),in_*min(1.,g.spark.y*1.3));}}}
  return c;}
float fall(vec2 p){return 1.-uDim*.86*smoothstep(2.,15.,length(p-uView.xy-vec2(-.5,1.5)));}
vec3 screen(vec3 c){c=max(c,0.)*uLamp;c=mix(c,1.-exp(-(c-.8)*1.2)*.2,step(.8,c)*smoothstep(1.,1.6,max(c.r,max(c.g,c.b))));return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(.4166667))-.055,step(.0031308,c));}
`
export const FULL = `uniform vec4 uView;out vec2 x;out vec2 vUv;void main(){vUv=vec2(gl_VertexID&1,gl_VertexID>>1);x=uView.xy+(vUv-.5)*uView.zw;gl_Position=vec4(vUv*2.-1.,0.,1.);}`

export const PAINT = `
uniform vec4 uK[21];                // what each paint swallows, twelve bands in three fours
uniform vec4 uCoverA,uCoverB;       // how strongly each scatters
uniform vec4 uEye[9];               // twelve bands to red, green, blue
uniform vec4 uFlakeA,uFlakeB;       // how many flakes there are in each paint
uniform vec3 uFace[7],uMid[7],uFlop[7],uSpark[7];uniform vec4 uVeilA,uVeilB,uPlainA,uPlainB;
/** A coat of so much of each paint over a ground that gives back g of every band. */
vec3 coat(vec4 a,vec4 b,float g,out float hides,out Gleam m){
  float S=dot(a,uCoverA)+dot(b.xyz,uCoverB.xyz)+1e-6;vec4 k[3];
  for(int i=0;i<3;i++)k[i]=(a.x*uK[i]+a.y*uK[3+i]+a.z*uK[6+i]+a.w*uK[9+i]+b.x*uK[12+i]+b.y*uK[15+i]+b.z*uK[18+i])/S;
  vec3 c=vec3(0.);float d=S*150.;
  for(int i=0;i<3;i++){vec4 A=1.+k[i],B=sqrt(max(A*A-1.,1e-7)),q=B/tanh(clamp(B*d,1e-4,9.)),R=(1.-g*(A-q))/(A-g+q);c+=vec3(dot(R,uEye[i]),dot(R,uEye[3+i]),dot(R,uEye[6+i]));}
  hides=1.-exp(-d*1.2);m.face=m.mid=m.flop=m.spark=vec3(0.);
  float fl=dot(a,uFlakeA)+dot(b.xyz,uFlakeB.xyz),h=dot(a,vec4(1.))+b.x+b.y+b.z;
  if(fl>1e-5){vec4 fa=a*uFlakeA/fl,fb=b*uFlakeB/fl;float w[7]=float[7](fa.x,fa.y,fa.z,fa.w,fb.x,fb.y,fb.z);for(int i=0;i<7;i++){m.face+=w[i]*uFace[i];m.mid+=w[i]*uMid[i];m.flop+=w[i]*uFlop[i];m.spark+=w[i]*uSpark[i];}
    float some=(1.-exp(-3.2*fl/h))*(1.-exp(-h*60.));vec4 pa=a*uPlainA,pb=b*uPlainB;vec3 T=vec3(0.);for(int i=0;i<3;i++){vec4 e=exp(-2.6*(pa.x*uK[i]+pa.y*uK[3+i]+pa.z*uK[6+i]+pa.w*uK[9+i]+pb.x*uK[12+i]+pb.y*uK[15+i]+pb.z*uK[18+i])/h);T+=vec3(dot(e,uEye[i]),dot(e,uEye[3+i]),dot(e,uEye[6+i]));}T=max(T,0.)*some;
    m.face*=T;m.mid*=T;m.flop*=T;m.spark.xy*=some;c*=1.-some*(dot(fa,uVeilA)+dot(fb.xyz,uVeilB.xyz));}
  return c;}`

const PLACE_ = `uniform vec4 uGlass,uFlip;in vec2 x,vUv;out vec4 o;                       // flip: cosine and sine of how far the palette is turned over, how high its middle is held, how high the eye is over the table
/** Which place of the palette one sees where the table has the place p, in the palette's own directions; w: how much smaller it looks there across the axis it turns round. */
vec3 onto(vec2 p){float k=uFlip.w*uFlip.x+p.x*uFlip.y;if(abs(k)<.02*uFlip.w)k=k<0.?-.02*uFlip.w:.02*uFlip.w;float u=p.x*(uFlip.w-uFlip.z)/k,z=uFlip.w-uFlip.z-u*uFlip.y;return vec3(u,p.y*z/uFlip.w,max(abs(uFlip.x),.02));}
float shadow(vec2 g,float d){float up=uFlip.z,s=1.5+up*.7;vec2 q=g-vec2(.42,-.46)*(1.+up*.5),b=vec2(uGlass.z*max(abs(uFlip.x),.04),uGlass.w);return 1.-.42*(1.-.45*smoothstep(0.,6.,up))*smoothstep(s,-.4-up*.4,box(q,b,min(.5,b.x)))*(up>.01?1.:smoothstep(-.02,.05,d)*exp(-max(d,0.)*1.5));}     // of the palette on the table
`
/** What lies still: the table, grey linoleum; and the palette, a sheet of glass on a board, dark green where one looks into its edge, bright where that catches the light. Drawn anew only when something of it moves. */
export const GROUND_F = `${COMMON}${PLACE_}void main(){vec2 p=x-uGlass.xy,l=vec2(-.62,.66);
  float n=fbm(x*3.1),f=noise(x*41.),sp=smoothstep(.80,.95,noise(x*17.+31.));vec3 c=vec3(.300,.300,.296)*(1.+.045*(n-.47)+.05*(f-.5)+.05*sp);
  float light=1.03+.018*dot(x-uView.xy,l);c*=light*shadow(p,box(p,uGlass.zw,.35));vec3 h=onto(p);vec2 g=h.xy;float d=box(g,uGlass.zw,.35),e=d*h.z-.13*abs(uFlip.y);
  if(uFlip.x<=0.){if(e<.06){float in_=smoothstep(uPx,-uPx,e);c=mix(c,vec3(.10,.17,.15)*(1.+1.6*smoothstep(-.10,.0,e)),in_);}}
  else if(e<.06){vec3 s=vec3(.520,.520,.514)*(1.+.02*(noise(g*60.)-.5)+.015*(fbm(g*2.)-.5))*light;
    float rim=smoothstep(.075,.03,abs(d+.075)),lit=dot(normalize(g/uGlass.zw),l);s=mix(s,vec3(.145,.215,.19)*light*(1.+.5*lit),rim*.72);s+=vec3(.80,.92,.88)*(smoothstep(.030,.0,abs(d+.012))*(.30+.55*smoothstep(-.2,1.,lit))+smoothstep(.022,.0,abs(d+.165))*.22*smoothstep(.3,-1.,lit));
    s=mix(s,vec3(.13,.22,.19)*(1.+1.5*smoothstep(-.10,.0,e)),smoothstep(.0,.02,d));c=mix(c,s*(1.-.38*abs(uFlip.y)),smoothstep(uPx,-uPx,e));}
  o=vec4(c,1.);}`

export const TABLE_F = `${COMMON}${PAINT}${PLACE_}uniform sampler2D uA,uB,uHigh,uLow,uGround,uTA,uTB;uniform float uFresh;uniform vec2 uSize;uniform vec3 uBack,uBackF,uBackM,uBackB,uBackG;      // size: of the field that can carry paint; back: the colour on the other side, and how it gleams
float beyond(vec2 g){return max(abs(g.x)-uGlass.z,abs(g.y)-uGlass.w);}                  // the edge of the glass: above 0 is the table
void main(){vec2 p0=x-uGlass.xy,l=vec2(-.62,.66);vec3 h0=onto(p0),c=texelFetch(uGround,ivec2(gl_FragCoord.xy),0).rgb;vec2 g=h0.xy;float d=box(g,uGlass.zw,.35),in_=smoothstep(uPx,-uPx,d*h0.z);
  // up: the palette is off the table. lies: what one sees here is not on it but on the table, where it stays while the palette turns over
  bool up=uFlip.y>.002,lies=false;
  // the other side: a board, painted all over but for its rim, with a roller. As long as one sees it one sees no paint, not on the table either
  if(uFlip.x<=0.){float e=box(g,uGlass.zw-.02,.33)*h0.z;if(e<uPx){vec3 s=vec3(.47,.46,.45)*(1.+.05*(noise(g*vec2(5.,60.))-.5)+.04*(fbm(g*3.)-.5));float on=smoothstep(uPx,-uPx,box(g,uGlass.zw-.42,.05)*h0.z+.012*(noise(g*30.)-.5)),dip=noise(g*26.)-noise(g*26.+.18);
      vec3 b=uBack*(1.+.10*dip);if(uBackF.g+uBackB.g>.001)b+=flakes(Gleam(uBackF,uBackM,uBackB,uBackG),normalize(vec3((g*vec2(-1.,1.)-vec2(-1.6,1.2))*.045+vec2(uFlip.y*.9,0.),1.)),g,0.);s=mix(s,b,on);s*=(1.02+.010*dot(p0,l))*(1.-.42*uFlip.y);c=mix(c,s,smoothstep(uPx,-uPx,e));}
    o=vec4(screen(c*fall(x))+(hash(gl_FragCoord.xy+fract(uT))-.5)/255.,1.);return;}
  if(d<0.)c+=in_*.013*window(normalize(vec3((g-vec2(-uGlass.z*.55,uGlass.w*.5))*vec2(.10,.10)+vec2(-.30,.32),1.)),.06);                                     // the window, faint in the glass
  // while the palette turns over, the paint stands off it: the look goes down through it until it meets the surface
  if(uFlip.y>.002){float K=max(uFlip.w*uFlip.x+p0.x*uFlip.y,.12*uFlip.w);vec2 per=clamp(vec2(uFlip.w*uFlip.y-p0.x*uFlip.x,-p0.y)/K,-7.,7.);float n=1.25,was=0.,hit=0.;for(int i=0;i<52;i++){float z=1.25*(1.-float(i+1)/52.),h=textureLod(uHigh,(h0.xy+per*z)/uSize+.5,0.).x*step(beyond(h0.xy+per*z),0.)-z;if(hit<.5){if(h>=0.&&h+z>.0006){hit=1.;n=z+(1.25/52.)*h/max(h-was,1e-4);}else was=h;}}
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
      float hides;Gleam gl;vec3 p=coat(a,b,mix(.30,.52,in_)*(1.-.4*smoothstep(0.,.8,under)),hides,gl);float wet=smoothstep(.0008,.0045,H.x);
      // light on the paint: what faces the window is brighter, hollows are darker
      vec3 L=normalize(vec3(l,1.05));float lam=max(0.,dot(nn,L))/L.z,hollow=clamp(1.+(H.x-hl)*2.2,.62,1.12);
      vec3 v=normalize(vec3((uView.xy-x)*.012,1.)),r=reflect(-v,nn);float fr=.04+.96*pow(1.-max(0.,dot(nn,v)),5.),kink=clamp(length(fwidth(nn.xy))*2.2-.10,0.,1.),rough=.045+.30*kink;                  // where the surface bends within one point of the picture, the glint spreads: else it would break into dots
      vec3 q=p*mix(1.,mix(.30,1.,lam)*hollow,.80)*mix(1.,shade,.8);q+=fr*(window(r,rough)*15.*(1.-.86*kink)+window(r,.22)*1.6+around(r)*4.)*mix(1.,shade,.6);
      if(gl.face.g+gl.flop.g>.001)q+=flakes(gl,nn,g,floor(H.x*22.))*mix(1.,shade,.7);
      c=mix(c,q*mix(shadow(p0,d),1.,in_)*(lies?1.:1.-.38*abs(uFlip.y)),wet);
    }
  }
  o=vec4(screen(c*fall(x))+(hash(gl_FragCoord.xy+fract(uT))-.5)/255.,1.);
}`
