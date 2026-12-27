// The table seen from above, in the light of a window at the upper left. Lengths in centimetres, x to the right, y up. Whatever lies flat shows its colour exactly as it was mixed; only what is furrowed glints.
export const COMMON = `
uniform vec4 uView;                 // the middle of the picture, and how much of the table it shows
uniform float uT;uniform vec2 uLean;   // lean: how far one has leaned over; what shines moves with it
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){s+=a*noise(p);p=m*p*2.03;a*=.5;}return s;}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// the window as something shiny sees it: four panes with a cross between them, and the bright wall beside it
float window(vec3 r,float soft){vec2 q=r.xy/max(r.z+1.,.05)*2.-vec2(-.62,.66)+uLean*.55;q=mat2(.97,.24,-.24,.97)*q;vec2 h=vec2(.27,.36);float e=soft+.012,o=smoothstep(e,-e,max(abs(q.x)-h.x,abs(q.y)-h.y));
  o*=1.-.92*max(smoothstep(e+.014,-e+.014,abs(q.x)),smoothstep(e+.014,-e+.014,abs(q.y+.07)))*smoothstep(.30,.0,soft);return o;}
float around(vec3 r){vec2 k=r.xy+uLean*.3;return .10*smoothstep(-.4,1.2,dot(k,vec2(-.6,.7)))+.05*smoothstep(.2,1.,length(k))+.34*smoothstep(.20,.02,abs(dot(k,vec2(.74,-.52))-.58))*smoothstep(1.,.2,abs(dot(k,vec2(.52,.74))));}
vec3 screen(vec3 c){c=max(c,0.);c=mix(c,1.-exp(-(c-.8)*1.2)*.2,step(.8,c)*smoothstep(1.,1.6,max(c.r,max(c.g,c.b))));return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(.4166667))-.055,step(.0031308,c));}
`
export const FULL = `uniform vec4 uView;out vec2 x;out vec2 vUv;void main(){vUv=vec2(gl_VertexID&1,gl_VertexID>>1);x=uView.xy+(vUv-.5)*uView.zw;gl_Position=vec4(vUv*2.-1.,0.,1.);}`

export const PAINT = `
uniform vec4 uK[21];                // what each paint swallows, twelve bands in three fours
uniform vec4 uCoverA,uCoverB;       // how strongly each scatters
uniform vec4 uEye[9];               // twelve bands to red, green, blue
/** A coat of so much of each paint over a ground that gives back g of every band. */
vec3 coat(vec4 a,vec4 b,float g,out float hides){
  float S=dot(a,uCoverA)+dot(b.xyz,uCoverB.xyz)+1e-6;vec4 k[3];
  for(int i=0;i<3;i++)k[i]=(a.x*uK[i]+a.y*uK[3+i]+a.z*uK[6+i]+a.w*uK[9+i]+b.x*uK[12+i]+b.y*uK[15+i]+b.z*uK[18+i])/S;
  vec3 c=vec3(0.);float d=S*150.;
  for(int i=0;i<3;i++){vec4 A=1.+k[i],B=sqrt(max(A*A-1.,1e-7)),q=B/tanh(clamp(B*d,1e-4,9.)),R=(1.-g*(A-q))/(A-g+q);c+=vec3(dot(R,uEye[i]),dot(R,uEye[3+i]),dot(R,uEye[6+i]));}
  hides=1.-exp(-d*1.2);return c;}`

export const TABLE_F = `${COMMON}${PAINT}
uniform sampler2D uA,uB,uHigh,uLow;uniform vec4 uGlass;uniform vec2 uSize;uniform float uPx;      // glass: where its middle lies, half its size; size: of the painted part
in vec2 x,vUv;out vec4 o;
float wood(vec2 p){return 0.;}
void main(){
  vec2 g=x-uGlass.xy,l=vec2(-.62,.66);float px=uPx;
  // the table: grey linoleum
  float n=fbm(x*3.1),f=noise(x*41.),sp=smoothstep(.80,.95,noise(x*17.+31.));vec3 c=vec3(.300,.300,.296)*(1.+.045*(n-.47)+.05*(f-.5)+.05*sp);
  float light=1.03+.018*dot(x-uView.xy,l);c*=light;
  float d=box(g,uGlass.zw,.35);
  // the sheet of glass on a sheet of paper: its shadow, its edges
  c*=1.-.42*smoothstep(1.5,-.4,box(g-vec2(.42,-.46),uGlass.zw,.5))*smoothstep(-.02,.05,d)*exp(-max(d,0.)*1.5);
  if(d<.06){
    vec3 paper=vec3(.520,.520,.514)*(1.+.02*(noise(g*60.)-.5)+.015*(fbm(g*2.)-.5));float in_=smoothstep(px,-px,d);
    vec2 u=g/uSize+.5;vec4 a=vec4(0.),b=vec4(0.);vec2 H=vec2(0.);float hl=0.,shade=1.;vec3 nn=vec3(0.,0.,1.);
    float in2=step(max(abs(u.x-.5),abs(u.y-.5)),.5);
    if(in2>.5){
      vec2 e=1./vec2(textureSize(uHigh,0)),cm=uSize*e*2.;a=texture(uA,u);b=texture(uB,u);H=texture(uHigh,u).xy;hl=texture(uLow,u).x;
      vec2 s=vec2(texture(uHigh,u+vec2(e.x,0.)).x-texture(uHigh,u-vec2(e.x,0.)).x,texture(uHigh,u+vec2(0.,e.y)).x-texture(uHigh,u-vec2(0.,e.y)).x)/cm;nn=normalize(vec3(-s*.85*smoothstep(.002,.030,H.y),1.));
      // the shadow a heap throws down to the right, softer the farther away
      float sh=0.;for(int i=1;i<5;i++){float k=float(i)*.13;sh=max(sh,texture(uLow,u+l*k/uSize).x*(1.-.10*float(i))-H.x-k*.42);}shade=1.-.55*smoothstep(0.,.16,sh);
      float under=0.;for(int i=1;i<4;i++){float k=.12+float(i)*.16;under+=texture(uLow,u+l*k/uSize).x;}paper*=1.-.50*smoothstep(0.,.8,under);
    }
    float hides,thin=H.x/max(H.y,1e-4);vec3 p=coat(a*thin,b*thin,dot(paper,vec3(.3333)),hides);float wet=smoothstep(.0008,.0045,H.x);
    // light on the paint: what faces the window is brighter, hollows are darker
    vec3 L=normalize(vec3(l,1.05));float lam=max(0.,dot(nn,L))/L.z,hollow=clamp(1.+(H.x-hl)*2.2,.62,1.12);
    vec3 v=normalize(vec3((uView.xy-x)*.012,1.)),r=reflect(-v,nn);float fr=.04+.96*pow(1.-max(0.,dot(nn,v)),5.),rough=.045;
    vec3 q=p*mix(1.,mix(.30,1.,lam)*hollow,.80)*mix(1.,shade,.8);q+=fr*(window(r,rough)*15.+window(r,.22)*1.6+around(r)*4.)*mix(1.,shade,.6);
    vec3 bare=paper*light;
    // the glass itself: a faint window in the corner, and dark green where one looks into its edge
    bare+=.013*window(normalize(vec3((g-vec2(-uGlass.z*.55,uGlass.w*.5))*vec2(.10,.10)+vec2(-.30,.32),1.)),.06);
    vec3 s=mix(bare,q,wet);
    float rim=smoothstep(.075,.03,abs(d+.075)),lit=dot(normalize(g/uGlass.zw),l);s=mix(s,vec3(.145,.215,.19)*light*(1.+.5*lit),rim*.72);s+=vec3(.80,.92,.88)*(smoothstep(.030,.0,abs(d+.012))*(.30+.55*smoothstep(-.2,1.,lit))+smoothstep(.022,.0,abs(d+.165))*.22*smoothstep(.3,-1.,lit));
    c=mix(c,s,in_);
  }
  o=vec4(screen(c)+(hash(gl_FragCoord.xy+fract(uT))-.5)/255.,1.);
}`
