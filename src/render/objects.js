// What lies on the table besides the glass: tubes, the knife, the airbrush, the card. All of them are bodies of simple shape, so their surface can be reckoned; and they mirror the same window as the paint.
import { COMMON, PAINT } from './shaders.js'

export const PLACE = `uniform vec4 uView,uAt,uBox;uniform float uScale;out vec2 q;out vec2 x;                     // at: where, which way (as cosine and sine); box: how far the picture of it reaches, behind and before, to the sides
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);q=mix(uBox.xz,uBox.yw,k);x=uAt.xy+mat2(uAt.z,uAt.w,-uAt.w,uAt.z)*q*uScale;gl_Position=vec4((x-uView.xy)/uView.zw*2.,0.,1.);}`

const LIGHT = `${COMMON}
uniform vec4 uAt;in vec2 q,x;out vec4 o;uniform float uLift;                               // lift: how high it is held over the table
vec3 turn(vec3 n){return vec3(mat2(uAt.z,uAt.w,-uAt.w,uAt.z)*n.xy,n.z);}
/** What a shiny thing sees in the direction r: the window, the room behind it, and further down the table. */
float room(vec3 r,float soft){
  float up=smoothstep(-.10,.22,r.z),wall=(.20+.30*smoothstep(-1.,1.,dot(r.xy,uTo))-.14*smoothstep(.55,.95,r.z))*mix(.62,1.,step(.2,uWood));
  float w=window(r,.03+soft)*6.5/(1.+soft*6.),w2=smoothstep(.30+soft,.12-soft*.2,abs(dot(r.xy,vec2(.70,-.55))-.62))*.55*smoothstep(-.1,.4,r.z);
  return mix(uWood*.77*(1.-.5*smoothstep(.0,-.7,r.z)),wall+w+w2,up);}
/** Metal: n in the thing's own directions. */
vec3 metal(vec3 n,vec3 tint,float soft){n=turn(n);vec3 r=reflect(vec3(0.,0.,-1.),n);float f=pow(1.-max(n.z,0.),5.);return mix(tint,vec3(1.),f*.8)*room(r,soft);}
/** Paper, wood, lacquer: matt, with a shine. */
vec3 matt(vec3 n,vec3 c,float shine,float soft){n=turn(n);float l=max(0.,dot(n,normalize(vec3(uTo,1.05))))/.756;vec3 r=reflect(vec3(0.,0.,-1.),n);return c*mix(.42,1.,l)*mix(.72,1.,n.z)+shine*(.04+.5*pow(1.-max(n.z,0.),4.))*room(r,soft);}
/** A shadow for a shape at distance d(shifted): the higher it is held, the softer. */
float shade(float d,float soft){return .46*smoothstep(soft,-soft*.8,d);}
uniform vec4 uOver;                    // the glass that turns over it: cosine and sine, how high its middle is, half its size (0: it lies on the table)
vec4 lay(vec3 c,float a,float s){if(uOver.w>0.&&uLift<.5){float E=38.,k=(E-uOver.z)*uOver.x+x.x*uOver.y,u=x.x*(E-uOver.z)/(abs(k)<.8?(k<0.?-.8:.8):k),v=x.y*(E-uOver.z-u*uOver.y)/E;if(max(abs(u),abs(v))<uOver.w)return vec4(0.);}return vec4(screen(c)*a,a+(1.-a)*s);}
`
// ---------------------------------------------------------------- a tube of paint: nozzle at 0, the fold at the far end
export const TUBE_F = `${LIGHT}uniform sampler2D uLabel;uniform vec4 uTube,uCell,uSparkT;uniform vec3 uColour,uFaceT,uMidT,uFlopT;      // tube: how full, which label, how hard it is pressed, how much it is looked at
float half_(float s,float full){return s<.42?.285:s<.86?mix(.36,.80,sqrt(clamp((s-.42)/.44,0.,1.))):mix(.80,mix(1.24,1.17,full),smoothstep(.86,5.9,s));}
float high(float s,float full){float e=smoothstep(1.,6.2,s);return s<.42?.285:s<.86?mix(.36,.80,sqrt(clamp((s-.42)/.44,0.,1.))):mix(.80,.055,mix(pow(e,.62),pow(e,1.9),full))*mix(.80,1.,smoothstep(.0,.5,full));}
float side(vec2 p,float full){return max(abs(p.y)-half_(clamp(p.x,0.,6.75),full),max(-p.x,p.x-6.72));}
float surface(vec2 p,float full,float press){
  float w=half_(p.x,full),t=clamp(abs(p.y)/w,0.,1.),k=mix(2.,3.2,smoothstep(1.5,6.,p.x)),z=high(p.x,full)*pow(max(1.-pow(t,k),0.),1./k);
  float e=smoothstep(2.2,6.,p.x);                                                        // wrinkles where it has been pressed, more the emptier it is
  float a=noise(vec2(p.x*1.3+p.y*.5,p.y*1.9-p.x*.3)*1.25+7.)-.5,b=abs(noise(vec2(p.x*.9-p.y*1.1,p.x*.5+p.y)*1.7+3.)-.5);
  z+=(a*.13+(b-.25)*.11)*e*(1.25-.75*full)*step(.9,p.x)*(1.-t*t);z-=press*.22*exp(-dot((p-vec2(3.6,0.))*vec2(.8,1.1),(p-vec2(3.6,0.))*vec2(.8,1.1)))*step(.9,p.x);
  if(p.x<.42)z+=.022*sin(p.x*52.);
  if(p.x>6.26)z=.075+.030*step(6.50,p.x)+.012*sin(p.y*60.)*step(6.30,p.x)*step(p.x,6.46);
  return z;}
void main(){
  float full=uTube.x,press=uTube.z,d=side(q,full),e=.012;vec2 sh=mat2(uAt.z,-uAt.w,uAt.w,uAt.z)*(-uTo);float reach=.16+uLift*.75;
  float s=max(shade(length(max(vec2(abs(q.y-sh.y*reach)-half_(clamp(q.x-sh.x*reach,.5,6.6),full)+.12,abs(q.x-sh.x*reach-3.45)-3.15),0.))-.12,.22+uLift*.30),.30*smoothstep(.10,-.05,d)*(1.-smoothstep(.0,.5,uLift)));
  float a=smoothstep(uPx,-uPx,d);if(a<.002){o=vec4(0.,0.,0.,s);return;}
  float z=surface(q,full,press);vec2 g=vec2(surface(q+vec2(e,0.),full,press)-surface(q-vec2(e,0.),full,press),surface(q+vec2(0.,e),full,press)-surface(q-vec2(0.,e),full,press))/(2.*e);
  vec3 n=normalize(vec3(-g*.96,1.));float br=noise(vec2(q.x*2.,q.y*70.))-.5;n=normalize(n+vec3(br*.03,br*.02,0.));
  vec3 c=metal(n,vec3(.93,.935,.94),.10);
  if(q.x>1.02&&q.x<5.62){                                                               // the printed part: a band in its colour, then paper with its name
    vec2 u=vec2((q.x-1.02)/4.6,.5-q.y/2.5);vec4 t=texture(uLabel,uCell.xy+u*uCell.zw);vec3 p=vec3(.80,.80,.785);float band=step(q.x,1.92);
    p=mix(p,uColour,band);p=mix(p,vec3(.012),t.r*(1.-band));p*=1.-.10*smoothstep(.02,.0,abs(q.x-1.92))*(1.-band);
    vec3 m=matt(n,p,1.4,.14);if(dot(uFaceT+uFlopT,vec3(1.))>0.)m=mix(m,matt(n,p*.25,.6,.14)+flakes(Gleam(uFaceT,uMidT,uFlopT,uSparkT*vec4(.55,1.,1.,1.)),turn(normalize(vec3(n.xy*.9,n.z))),q,0.,vec3(0.,0.,-1.)),band);
    c=mix(c,m,smoothstep(.0,.03,min(q.x-1.02,5.62-q.x)));}
  if(q.x<.10){float r=length(vec2(q.y/.285,(q.x-.0)/.10));c=mix(c,matt(vec3(0.,0.,1.),uColour*.9,2.,.05),smoothstep(.75,.55,abs(q.y)/.285)*smoothstep(.10,.03,q.x));}
  c*=.62+.38*smoothstep(-.02,-.30,d)+.10*smoothstep(3.,.9,q.x);
  c*=1.+.16*uTube.w;o=lay(c,a,s);
}`
// ---------------------------------------------------------------- the palette knife: the middle of its blade at 0, the handle beyond
export const KNIFE_F = `${LIGHT}${PAINT}uniform sampler2D uFilmA,uFilmB;uniform vec3 uLies;uniform vec2 uBend;                                // film: what sticks to the blade; lies: how it is turned against it, how many cells to a centimetre; bend: how it is pressed and tilted
float blade(vec2 p){float s=(p.x+1.62)/3.1,w=.56*pow(clamp(s*1.9,0.,1.),.62)*mix(1.,.20,smoothstep(.42,1.,s));return max(abs(p.y)-max(w,.105),-p.x-1.62)*.9;}
float rod(float s){return s<2.62?.10:s<3.15?mix(.20,.25,smoothstep(2.62,2.8,s)):s<9.6?.27+.13*sin(clamp((s-3.15)/3.4,0.,1.)*3.14159)*.55+.10*smoothstep(5.6,8.6,s)-.03*smoothstep(3.6,3.15,s):.37*sqrt(max(0.,1.-pow((s-9.6)/.37,2.)));}
float all_(vec2 p){float b=p.x<1.6?blade(p):9.,r=p.x>1.1?abs(p.y)-rod(p.x):9.;return max(min(b,r),p.x-9.97);}
void main(){
  float d=all_(q);vec2 sh=mat2(uAt.z,-uAt.w,uAt.w,uAt.z)*(-uTo);float lift=uLift*.5+.10+.75*smoothstep(1.,3.,q.x),s;{vec2 k=q-sh*lift;s=shade(min(blade(vec2(min(k.x,1.5),k.y))+max(0.,k.x-1.5),length(vec2(k.x-clamp(k.x,1.2,9.6),k.y))-.10-.20*smoothstep(2.4,3.2,k.x)),.10+lift*.42);}
  float a=smoothstep(uPx,-uPx,d);if(a<.002){o=vec4(0.,0.,0.,s);return;}
  vec3 c;
  if(q.x<1.75){
    vec3 n=normalize(vec3(-.10*q.x-.16*uBend.x-.20,.20*q.y+.10*uBend.y+.05,1.));float br=noise(vec2(q.x*90.,q.y*3.))-.5;n=normalize(n+vec3(br*.012,0.,0.));c=metal(n,vec3(.80,.81,.82),.05);
    c*=1.-.30*smoothstep(-.05,.0,d);c+=.9*smoothstep(-.03,-.012,d)*smoothstep(.0,-.012,d)*.6;
    {vec2 N=vec2(textureSize(uFilmA,0)),u=mat2(uLies.x,uLies.y,-uLies.y,uLies.x)*q*uLies.z/N+.5,e=1.2/N;vec4 fa=vec4(0.),fb=vec4(0.);if(max(abs(u.x-.5),abs(u.y-.5))<.49){for(int i=0;i<4;i++){vec2 k=u+.5*e*vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);fa+=textureLod(uFilmA,k,0.)*.25;fb+=textureLod(uFilmB,k,0.)*.25;}
      float h=dot(fa,vec4(1.))+dot(fb,vec4(1.));if(h>.0004){vec2 g=vec2(0.);for(int i=0;i<4;i++){vec2 k=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);g+=k*(dot(textureLod(uFilmA,u+e*1.6*k,0.),vec4(1.))+dot(textureLod(uFilmB,u+e*1.6*k,0.),vec4(1.)));}g*=mat2(uLies.x,uLies.y,-uLies.y,uLies.x);
        Coat laid=coat(fa*2.,fb*2.,.45);float hides=laid.hides;Gleam gl=laid.m;vec3 pc=laid.c;vec3 pn=normalize(vec3(n.xy*.8-g*6.,1.));pc=matt(pn,pc,9.,.03);if(gleams(gl))pc+=flakes(gl,turn(pn),q*1.6,0.,vec3(h*2.,h*2.,.8));c=mix(c,pc,smoothstep(.0006,.006,h)*hides);}}}
  }else{
    float r=rod(q.x),t=clamp(q.y/r,-1.,1.),dr=(rod(q.x+.02)-rod(q.x-.02))/.04;vec3 n=normalize(vec3(-dr,t,sqrt(max(1.-t*t,.0))+.02));
    if(q.x<2.62)c=metal(n,vec3(.80,.81,.82),.06);
    else if(q.x<3.15){n=normalize(n+vec3(.25*sin(q.x*70.)*smoothstep(.12,.0,abs(q.x-2.95)),0.,0.));c=metal(n,vec3(.86,.66,.32),.09);}
    else{vec2 w=vec2(q.x*.55,asin(t)*.42);float g=fbm(w*vec2(1.,9.)+3.),ring=.5+.5*sin((g*3.2+w.y*7.)*6.);vec3 wood=mix(vec3(.235,.105,.050),vec3(.42,.215,.105),.55*g+.35*ring);wood*=1.-.25*smoothstep(.62,.80,noise(vec2(q.x*2.2,q.y*60.)));c=matt(n,wood,2.4,.05);}
  }
  c*=.70+.30*smoothstep(.0,-.10,d);o=lay(c,a,s);
}`
// ---------------------------------------------------------------- the scraper: the middle of its straight edge at 0, the handle beyond
export const SCRAPER_F = `${LIGHT}uniform vec2 uBend;
float blade(vec2 p){float w=mix(1.90,.40,smoothstep(.10,2.40,p.x));return max(abs(p.y)-w,max(-p.x-.10,p.x-2.5))*.9;}
float grip(float s){return .50+.10*sin(clamp((s-2.2)/5.6,0.,1.)*3.14159)+.07*smoothstep(5.6,7.6,s)-.05*smoothstep(3.2,2.3,s);}
float wood(vec2 p){float w=grip(p.x),e=max(0.,p.x-7.3);return max(abs(p.y)-w*sqrt(max(0.,1.-e*e/.36)),max(2.2-p.x,p.x-7.9));}
void main(){float b=blade(q),h=wood(q),d=min(b,h);vec2 sh=mat2(uAt.z,-uAt.w,uAt.w,uAt.z)*(-uTo);float lift=uLift*.5+.08+.60*smoothstep(1.,3.,q.x),s;{vec2 k=q-sh*lift;s=shade(min(blade(k),wood(k)),.10+lift*.42);}
  float a=smoothstep(uPx,-uPx,d);if(a<.002){o=vec4(0.,0.,0.,s);return;}vec3 c;
  if(h>0.){vec3 n=normalize(vec3(.10-.12*uBend.x-.13*q.x,.10*q.y+.16,1.));float br=noise(vec2(q.x*3.,q.y*80.))-.5;n=normalize(n+vec3(0.,br*.014,0.));c=metal(n,vec3(.80,.81,.82),.05);c*=1.-.28*smoothstep(-.05,.0,d);c+=.55*smoothstep(-.02,.03,-q.x-.02);c*=1.-.35*smoothstep(.22,.0,h);}
  else{float r=grip(q.x),t=clamp(q.y/r,-1.,1.);vec3 n=normalize(vec3(.05,t*.9,sqrt(max(1.-t*t*.8,.05))));vec2 w=vec2(q.x*.55,asin(t)*.42+3.);float g=fbm(w*vec2(1.,9.)+3.),ring=.5+.5*sin((g*3.2+w.y*7.)*6.);vec3 wd=mix(vec3(.235,.105,.050),vec3(.42,.215,.105),.55*g+.35*ring);wd*=1.-.25*smoothstep(.62,.80,noise(vec2(q.x*2.2,q.y*60.)));c=matt(n,wd,2.4,.05);
    for(int i=0;i<2;i++){float k=length(q-vec2(i==0?2.75:3.75,0.));if(k<.17){vec3 m=normalize(vec3((q-vec2(i==0?2.75:3.75,0.))*vec2(3.,3.),1.));c=mix(metal(m,vec3(.86,.66,.32),.06),c,smoothstep(.12,.16,k));c*=1.-.3*smoothstep(.10,.15,k)*smoothstep(.17,.15,k);}}}
  c*=.72+.28*smoothstep(.0,-.10,d);o=lay(c,a,s);}`
// ---------------------------------------------------------------- the circle that shows what will be taken: a thin ring of light
export const RING_F = `${COMMON}in vec2 q,x;out vec4 o;uniform float uRing,uStrong;void main(){float d=abs(length(q)-uRing),w=max(uPx*1.3,.028),l=smoothstep(w+uPx,w-uPx,d),s=smoothstep(w*3.6,w,d)*.42;o=vec4(vec3(1.)*l*uStrong,(l+(1.-l)*s)*uStrong);}`
// ---------------------------------------------------------------- the airbrush: its tip at 0, a cup with paint on its back
export const BRUSH_F = `${LIGHT}uniform vec4 uPaint,uSparkP;uniform vec2 uBend;uniform vec3 uFaceP,uMidP,uFlopP;                                // paint: colour and how full the cup; bend: how far the lever is pressed, how the paint sways
float rod(float s){return s<.55?mix(.07,.17,s/.55):s<.62?.215:s<1.35?mix(.25,.33,smoothstep(.62,1.35,s)):s<1.45?.30:s<5.2?.385:s<5.35?.34:s<8.6?mix(.40,.30,smoothstep(5.35,8.6,s)):s<9.0?.33:.33*sqrt(max(0.,1.-pow((s-9.)/.33,2.)));}
const vec2 CUP=vec2(2.45,0.);
float all_(vec2 p){float r=max(abs(p.y)-rod(p.x),max(-p.x,p.x-9.33));return min(r,length(p-CUP)-1.0);}
void main(){
  float d=all_(q);vec2 sh=mat2(uAt.z,-uAt.w,uAt.w,uAt.z)*(-uTo);float lift=.5+uLift*.8,s;{vec2 k=q-sh*lift;s=shade(min(length(vec2(k.x-clamp(k.x,.4,9.),k.y))-.30,length(k-CUP)-1.0),.22+lift*.35);}
  float a=smoothstep(uPx,-uPx,d);if(a<.002){o=vec4(0.,0.,0.,s);return;}
  float r=rod(q.x),t=clamp(q.y/r,-1.,1.),dr=clamp((rod(q.x+.012)-rod(q.x-.012))/.024,-2.,2.);vec3 n=normalize(vec3(-dr,t,sqrt(max(1.-t*t,.0))+.02)),c;
  if(q.x>5.5&&q.x<8.3)n=normalize(n+vec3(.16*sin(q.x*96.),0.,0.)*smoothstep(5.5,5.6,q.x)*smoothstep(8.3,8.2,q.x));
  c=metal(n,vec3(.90,.905,.915),.035);
  {vec2 l=q-vec2(3.72-.16*uBend.x,0.);float k=length(l*vec2(1.,1.1));if(k<.27){vec3 m=normalize(vec3(l*vec2(1.6,1.8)+vec2(.35*uBend.x,0.),.8));c=metal(m,vec3(.90,.905,.915),.05)*smoothstep(.27,.20,k)+c*.3*smoothstep(.20,.27,k);}else c*=1.-.35*smoothstep(.42,.27,k);}
  {vec2 l=q-CUP;float k=length(l);if(k<1.0){vec2 e=l/max(k,1e-3);
    if(k>.86){float z=(k-.93)/.07;c=metal(normalize(vec3(e*z,sqrt(max(1.-z*z,.05)))),vec3(.90,.905,.915),.03);}
    else{float lvl=.80*uPaint.w,in_=smoothstep(lvl+.012,lvl-.012,k);c=metal(normalize(vec3(-e*1.5,.62)),vec3(.90,.905,.915),.08)*(.35+.5*smoothstep(.3,.86,k));
      float w=.05*sin(k*9.-uT*3.)*uBend.y;vec3 m=normalize(vec3(-e*(smoothstep(lvl-.10,lvl,k)*.9+w)+.05*uBend.y,1.));vec3 pc=matt(m,uPaint.rgb,3.,.03);Gleam G=Gleam(uFaceP,uMidP,uFlopP,uSparkP);if(gleams(G))pc+=flakes(G,turn(m),l*2.6+uBend.y*vec2(1.1,.5),0.,vec3(0.,0.,1.));c=mix(c,pc,in_);}
  }else c*=1.-.40*smoothstep(1.35,1.,k);}
  c*=.72+.28*smoothstep(.0,-.08,d);o=lay(c,a,s);
}`
