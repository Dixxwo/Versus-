// Écran de l'appli affiché dans une iframe (js/scene.js). D = données envoyées par la page, ON = retours vers la page.
const D = window.frameElement?.__data || {}, ON = new Proxy(window.frameElement?.__on || {}, { get: (o, k) => (...a) => o[k]?.(...a) }), VX = window.parent.__vx;
addEventListener('error', e => ON.fail(e.message)); addEventListener('unhandledrejection', e => ON.fail(e.reason?.message || String(e.reason)));
const sfx = (id, vol = .8) => VX?.sfx(id, { vol }); let nodes = [], ac = null; try { if (VX?.enabled('effects')) { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume().catch(() => {}); } } catch {}
window.ASSETS={"base":"../img/scenes/base-35c6.webp","fire":"../img/scenes/fire-2aaa.webp","glow":"../img/scenes/glow-dbfd.webp","map":"../img/scenes/map-a43e.webp","board":"../img/scenes/board-9a92.webp"};
{
const A = window.ASSETS, $ = s => document.querySelector(s), stage = $('#stage'), cv = $('#c'), TEST = location.hash === '#test';
for (const [n, u] of [['VCinzel', '../fonts/cinzel-latin-700-normal.woff2'], ['VInter', '../fonts/inter-latin-600-normal.woff2']]) document.fonts.add(new FontFace(n, `url(${u})`));
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, h1 = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, pick = a => a[Math.random() * a.length | 0];
const AR = 2172 / 1000, F = 34 / 36, ZP = -5.4; // caméra : à l'origine, x droite, y haut, -z devant
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { $('#msg').textContent = 'Ton navigateur ne peut pas afficher la 3D (WebGL 2).'; throw new Error('webgl2'); }
const HDR = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
const HEAD = '#version 300 es\nprecision highp float;\n';
const NOISE = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
vec3 rb(float p){return .5+.5*cos(6.28318*(p+vec3(0.,.33,.67)));}`;
const PJ = `vec4 pj(vec3 p){return vec4(${(2 * F).toFixed(5)}*p.x,${(2 * F * AR).toFixed(5)}*p.y,-p.z*1.02-1.,-p.z);}`;
// reflets de studio, dans l'axe de la caméra : grande boîte à lumière en haut à gauche, liseré chaud à droite, feux des braseros
const ENV = `float bx(vec2 p,vec2 c,vec2 s,float e){vec2 d=abs(p-c)-s;return smoothstep(e,-e,max(d.x,d.y));}
vec3 env(vec3 r,float sp){vec2 p=r.xy/(1.15+r.z);vec3 c=mix(vec3(.030,.022,.018),vec3(.16,.12,.09),smoothstep(-.6,.8,p.y));
  c+=vec3(3.1,2.7,2.15)*bx(p,vec2(-.34+sp*.25,.38),vec2(.17,.24),.09)+vec3(1.5,1.2,.9)*bx(p,vec2(.40+sp*.25,.55),vec2(.10,.12),.08);
  c+=vec3(2.6,1.35,.55)*bx(p,vec2(.62+sp*.2,-.02),vec2(.03,.5),.05)+vec3(1.1,.45,.16)*exp(-dot(p-vec2(-.62,-.35),p-vec2(-.62,-.35))*14.)+vec3(.5,.36,.75)*bx(p,vec2(-.72,.1),vec2(.02,.4),.05);
  c+=vec3(.55,.42,.30)*bx(p,vec2(.05,-.55),vec2(.5,.05),.10);return c;}`;
function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + s.slice(0, 200)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u };
}
const FULL = 'out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(v*2.-1.,0.,1.);}';
const QUAD = PJ + 'uniform vec3 O,X,Y;out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=pj(O+X*v.x+Y*v.y);}';
const P = {
  bg: prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D b,f,g;uniform vec3 G;uniform vec2 k,of;uniform float t,lod;vec3 d(sampler2D s,vec2 q){return pow(texture(s,vec2(q.x,1.-q.y),lod).rgb,vec3(2.4))*4.;}
    void main(){vec2 q=(v-.5)*.965+.5+of;vec3 z=(d(b,q)*k.x+d(f,q)*k.y+d(g,q)*G);vec2 w=v*vec2(${AR.toFixed(3)},1.);float n=fb(w*1.7+vec2(t*.03,-t*.02)+fb(w*2.6-t*.025)*.9);z+=vec3(.075,.050,.022)*smoothstep(.42,.9,n)*(1.-smoothstep(.0,.75,v.y))*k.x;o=vec4(z,1.);}`),
  flame: prog(QUAD, NOISE + `in vec2 v;out vec4 o;uniform float t,s,a;void main(){float y=v.y*.5+.5,x=v.x;
    x+=(ns(vec2(y*2.2-t*1.5,s))-.5)*.75*y;float n=fb(vec2(x*2.4+s*9.,y*2.1-t*1.9)),n2=fb(vec2(x*5.+s*3.,y*4.-t*3.1));
    float w=mix(.80,.06,pow(y,.8))*smoothstep(-.02,.12,y+.1*(1.-x*x));float e=1.-abs(x)/w;float g=e*.9+(n-.5)*1.9+(n2-.5)*.7-y*.45;
    float i=smoothstep(.0,.9,g)*smoothstep(0.,.26,y+.10*(ns(vec2(x*5.+s*7.,t*2.))-.5))*(1.-smoothstep(.72,1.,y));
    vec3 c=mix(vec3(.9,.09,.005),vec3(2.6,.72,.07),smoothstep(.05,.5,i));c=mix(c,vec3(4.6,2.5,.75),smoothstep(.5,1.,i));
    float hl=exp(-dot(vec2(v.x*1.5,(y-.3)*2.4),vec2(v.x*1.5,(y-.3)*2.4))*2.6)*(1.-smoothstep(.6,1.,length(v)));o=vec4((c*i*.8+vec3(.22,.06,.01)*hl)*a,i*.75);}`),
  // V : éclats d'obsidienne cerclés de métal. k = assemblage (0 dispersé, 1 complet), sp = écartement final, bz = hauteur de l'éclair, heat = chaleur des cassures
  rock: prog(PJ + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec2 c;layout(location=3)in vec2 e;layout(location=4)in vec2 d;uniform mat3 M;uniform vec3 O;uniform float s,k,t,sl,sr,bz,fa;out vec2 u;out vec3 n,w,tx;out float bd,far;
    float h(float x){return fract(sin(x*127.1+3.7)*43758.5453);}mat3 ro(vec3 x,float g){float c=cos(g),s=sin(g),q=1.-c;return mat3(q*x.x*x.x+c,q*x.x*x.y+s*x.z,q*x.x*x.z-s*x.y,q*x.x*x.y-s*x.z,q*x.y*x.y+c,q*x.y*x.z+s*x.x,q*x.x*x.z+s*x.y,q*x.y*x.z-s*x.x,q*x.z*x.z+c);}
    void main(){u=c;bd=d.y;float i=d.x;vec3 q=a,m=b,x=vec3(1.,0.,0.);far=0.;
      if(d.y<1.5){float g=clamp(k*1.55-h(i)*.55,0.,1.);g=g*g*g;float f=1.-g;far=f;vec3 ax=normalize(vec3(h(i+1.)-.5,h(i+2.)-.5,h(i+3.)-.5));float gg=max(0.,fa-h(i+11.)*.75);mat3 r=ro(ax,f*(5.+h(i+4.)*5.)+t*f*(.5+h(i+9.))+gg*(2.+h(i+4.)*4.));vec3 l=vec3(a.xy-e,a.z+.08);l=r*l;m=r*m;x=r*x;
        float an=h(i+5.)*6.283+t*.35+f*1.5,R=1.35+h(i+6.)*1.5;vec3 P=vec3(cos(an)*R*1.55,sin(an)*R*.62,(h(i+7.)-.5)*2.6);vec3 cc=mix(vec3(e,0.),P,f);q=l+cc-vec3(0.,0.,.08)+vec3((h(i+12.)-.5)*gg*1.1,-gg*gg*2.9,(h(i+13.)-.3)*gg*1.2);float D=d.y<.5?-1.:1.,sp=d.y<.5?sl:sr;q+=vec3(D*sp*2.6,0.,0.);mat3 y=ro(vec3(0.,1.,0.),0.);q=y*q;m=y*m;x=y*x;}
      else{float gg=max(0.,fa-.55);q.y+=bz-gg*gg*3.2;q.z+=gg*.4;q=ro(vec3(0.,0.,1.),gg*.8)*q;m=ro(vec3(0.,0.,1.),gg*.8)*m;x=ro(vec3(0.,0.,1.),gg*.8)*x;}
      n=M*m;tx=M*x;w=M*(q*s)+O;gl_Position=pj(w);}`,
    NOISE + ENV + `in vec2 u;in vec3 n,w,tx;in float bd,far;out vec4 o;uniform sampler2D m;uniform float heat,hb,t,al,fl;uniform vec3 LC;
    void main(){vec3 V=normalize(-w),N=normalize(n);float mt=0.,ck=0.;vec3 hot=mix(vec3(2.6,.62,.06),vec3(5.,3.2,1.5),clamp(heat,0.,1.));
      if(u.x>-.5){vec3 q=texture(m,u).xyz;vec3 z=vec3(q.xy*2.-1.,0.);z.z=sqrt(max(.02,1.-dot(z,z)));vec3 T=normalize(tx-N*dot(N,tx)),B=cross(N,T);N=normalize(T*z.x+B*z.y+N*z.z);mt=smoothstep(.75,.95,q.z);ck=smoothstep(.12,.45,q.z)*(1.-smoothstep(.7,.85,q.z));}
      else if(u.x>-2.5&&u.x<-1.5)mt=1.;else if(u.x<-2.5)ck=.35;
      if(dot(N,V)<0.)N=normalize(N+V*(.02-dot(N,V)));
      vec3 r=reflect(-V,N),E=env(r,0.)*(u.x<-.5?.4:1.);float fr=pow(1.-max(dot(N,V),0.),4.)*(u.x<-.5?.25:1.),df=max(dot(N,normalize(vec3(-.45,.75,.6))),0.);
      vec3 gold=vec3(1.,.60,.21),sil=vec3(.74,.75,.96);vec3 A=bd>.5&&bd<1.5?sil:gold;float gr=.88+.24*ns(w.xy*vec2(38.,9.));
      vec3 me=A*(E*(1.35+.35*step(1.5,bd))+df*.34+.035)*gr+E*fr*.5;vec3 ob=vec3(.006,.005,.008)+E*vec3(.085,.078,.10)+E*fr*.55+vec3(.05,.035,.08)*df*.22;
      vec3 vn=gold*(E*.9+.12)+hot*heat*1.3;vec3 c=mix(mix(ob,vn,ck),me,mt);
      c+=hot*heat*mt*.035*step(bd,1.5);c+=hot*.30*far*(1.-mt)*ck;if(bd>1.5)c=mix(c,vec3(6.,4.6,2.6),hb)+gold*hb*.6;
      c+=LC*fl*(max(dot(N,normalize(vec3(-w.x*.6,.9,.5))),0.)*A*(.10+1.*mt)+fr*.7);o=vec4(c*al,al);}`),
  card: prog(PJ + 'uniform vec3 O,X,Y;out vec2 v;out vec3 w;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;w=O+X*v.x+Y*v.y;gl_Position=pj(w);}',
    NOISE + ENV + `in vec2 v;in vec3 w;out vec4 o;uniform sampler2D m;uniform float lit,gl,sh,al,flip,fin,t,edge;uniform vec3 gc,N;void main(){vec2 u=v*.5+.5;if(flip>.5)u.x=1.-u.x;
    if(edge>.5){o=vec4(vec3(.80,.74,.64)*(.25+.75*step(.5,fract(v.y*1.)))*lit*.8*al,al);return;}
    vec2 q=abs(v)*vec2(.69,1.)-vec2(.69,1.)+.045;float ed=length(max(q,0.))+min(max(q.x,q.y),0.)-.045,aa=fwidth(ed),in_=1.-smoothstep(-aa,aa,ed);
    vec3 c=pow(texture(m,vec2(u.x,1.-u.y)).rgb,vec3(2.2)),V=normalize(-w);float lum=dot(c,vec3(.3,.6,.1));vec3 r=reflect(-V,N);vec2 px=u*vec2(552.,800.);
    if(flip<.5&&fin>.5){float art=step(46.,px.x)*step(px.x,506.)*step(250.,px.y)*step(px.y,650.),nam=step(34.,px.x)*step(px.x,518.)*step(704.,px.y)*step(px.y,766.),all=1.;float ph=dot(v,vec2(.42,.6))+r.x*1.5+r.y*1.1;vec3 R=rb(ph);
      float bd=pow(.5+.5*sin(ph*6.28318),2.);float msk=fin>4.5?1.:art;
      if(fin>1.5){float w=fin>4.5?mix(.42,.85,art):.8;c+=(c*mix(vec3(.7),R,.8)*1.0*w+R*.030*w)*msk*(.30+.70*bd);}
      if(fin>2.5||fin<1.5){vec3 gm=fin<1.5?vec3(.85,.9,1.):fin>3.5&&fin<4.5?vec3(.9,.95,1.1):vec3(1.3,.9,.35);c+=gm*nam*smoothstep(.10,.5,lum)*(.25+1.1*bd);}
      if(fin>3.5){vec2 g=mat2(.7071,-.7071,.7071,.7071)*px/7.5,id=floor(g),f=fract(g)-.5;float a=hs(id),tw=pow(max(0.,sin((a*7.+ph*3.2)*3.1416)),18.);c+=mix(vec3(1.),rb(a+ph),.65)*tw*step(.45,a)*smoothstep(.5,.12,max(abs(f.x),abs(f.y)))*msk*(fin>4.5?.45:.6);}
      if(fin>4.5){float fr=smoothstep(-.085,-.02,ed)*(1.-smoothstep(-.02,0.,ed));c+=R*fr*.45;}}
    c*=lit;c+=env(r,0.)*vec3(.050)*lit;
    float sw=(v.x*.55+v.y*.8-sh);c+=(c*1.3*exp(-sw*sw*16.)+gc*exp(-sw*sw*70.)*.20);
    c+=gc*gl*(.012+.6*smoothstep(-.10,0.,ed)*smoothstep(-.10,0.,ed));float a=in_*al;o=vec4(c*a,a);}`),
  // deux camps : or à gauche, argent violet à droite, séparés par une faille d'énergie
  camp: prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform float t,l,r,g;void main(){vec2 p=(v-.5)*vec2(${AR},1.);float e=p.x-p.y*.36+(ns(vec2(p.y*7.,t*2.4))-.5)*.05*g,s=e<0.?-1.:1.,k=s<0.?l:r;vec2 q=vec2(p.x*2.2-t*s*1.5,p.y*11.);
    float w=smoothstep(1.35*(1.-k)-.02,1.35*(1.-k)+.35,1.25-abs(p.x));float n=pow(ns(q)*.6+ns(q*vec2(1.7,2.3)+9.)*.5,3.);vec3 A=s<0.?vec3(.95,.43,.09):vec3(.27,.23,.74);vec3 c=A*(.05+n*.48)*(.45+.9*abs(p.x))*w;c+=A*exp(-abs(e)*5.)*.24*g*w;c+=vec3(3.2,2.4,1.6)*exp(-e*e*9000.)*g+A*2.*exp(-abs(e)*46.)*g;o=vec4(c*k,.45*w*k);}`),
  // plateau en fond, pour la pièce et le dé
  pic: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m;uniform float bz2,dk;vec3 iv(vec3 y){y=clamp(pow(y,vec3(2.2)),0.,.985);vec3 a=2.51-2.43*y,b=.03-.59*y;return (-b+sqrt(b*b+.56*a*y))/(2.*a)/1.08;}void main(){vec2 p=(v-.5)*vec2(2.172,1.);o=vec4(iv(texture(m,vec2(.5)+(vec2(v.x,1.-v.y)-.5)/bz2).rgb)*(1.-dk*smoothstep(.12,.75,length(p))),1.);}`),
  // pièce : une face d'or (V), une face d'argent (dragon)
  coin: prog(PJ + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec3 c;uniform mat3 M;uniform vec3 O;uniform float s;out vec3 u,n,w,tx,ty;void main(){u=c;n=M*b;tx=M*vec3(1.,0.,0.);ty=M*vec3(0.,c.z<0.?-1.:1.,0.);w=M*(a*s)+O;gl_Position=pj(w);}`,
    ENV + `in vec3 u,n,w,tx,ty;out vec4 o;uniform sampler2D m;uniform float hot;uniform vec3 LC;void main(){vec3 N=normalize(n),V=normalize(-w),A=u.z<0.?vec3(.78,.79,.98):vec3(1.,.62,.22);float ao=1.;if(abs(u.z)>.5){vec3 q=texture(m,u.xy).xyz;vec3 z=vec3(q.xy*2.-1.,0.);z.z=sqrt(max(.02,1.-dot(z,z)));N=normalize(tx*z.x+ty*z.y+N*z.z);ao=q.z;}else A=vec3(1.,.72,.42);
    vec3 r=reflect(-V,N),E=env(r,0.);float fr=pow(1.-max(dot(N,V),0.),4.);vec3 c=A*(E*1.55+.05+max(dot(N,normalize(vec3(-.45,.75,.6))),0.)*.45)*mix(.30,1.,ao)+E*fr*.4;c+=LC*hot*ao*(.05+pow(max(dot(N,V),0.),3.)*.14);o=vec4(c,1.);}`),
  // dé d'obsidienne, points et arêtes en or
  die: prog(PJ + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec3 c;uniform mat3 M;uniform vec3 O;uniform float s;out vec3 u,n,w,tx,ty;void main(){u=c;n=M*b;vec3 k=abs(b);vec3 X=c.z<2.5&&c.z>1.5||c.z>4.5&&c.z<5.5?vec3(1.,0.,0.):c.z>2.5&&c.z<4.5?vec3(0.,1.,0.):vec3(1.,0.,0.);tx=M*X;ty=vec3(0.);w=M*(a*s)+O;gl_Position=pj(w);}`,
    NOISE + ENV + `in vec3 u,n,w,tx,ty;out vec4 o;uniform float hot;uniform vec3 LC;float dot_(vec2 p,vec2 c){return length(p-c);}void main(){vec3 N=normalize(n),V=normalize(-w);vec2 p=u.xy;float k=floor(u.z+.5),d=9.;vec2 q=abs(p);float g=.46;if(mod(k,2.)>.5)d=length(p);if(k>1.5)d=min(d,min(length(p-g),length(p+g)));if(k>3.5)d=min(d,min(length(p-vec2(g,-g)),length(p-vec2(-g,g))));if(k>5.5)d=min(d,min(length(p-vec2(0.,g)*0.-vec2(-g,0.)),length(p-vec2(g,0.))));
    vec2 c=vec2(9.);float bd=9.;for(int i=0;i<9;i++){vec2 e=vec2(float(i%3)-1.,float(i/3)-1.)*g;bool on=(i==4&&mod(k,2.)>.5)||((i==0||i==8)&&k>1.5)||((i==2||i==6)&&k>3.5)||((i==3||i==5)&&k>5.5);if(on&&length(p-e)<bd){bd=length(p-e);c=p-e;}}
    vec3 T=normalize(tx-N*dot(N,tx)),B=cross(N,T);float pip=1.-smoothstep(.150,.162,bd),rim=smoothstep(.135,.150,bd)*pip;if(bd<.16)N=normalize(N-(T*c.x+B*c.y)*(bd<.14?3.2:-5.));float ln=smoothstep(.030,.012,abs(max(q.x,q.y)-.80))*step(min(q.x,q.y),.82);
    vec3 r=reflect(-V,N),E=env(r,0.);float fr=pow(1.-max(dot(N,V),0.),4.),df=max(dot(N,normalize(vec3(-.45,.75,.6))),0.);vec3 G=vec3(1.,.62,.22);vec3 ob=vec3(.010,.008,.012)+E*vec3(.11,.10,.125)+E*fr*.9+vec3(.09,.06,.13)*df*.26*(.6+.8*fb(p*2.+k*3.));vec3 au=G*(E*1.5+.06+df*.45);vec3 cc=mix(ob,au,max(pip,ln));cc+=LC*hot*(pip*.9+.03);o=vec4(cc,1.);}`),
  // écran qui se brise : triangles portant l'image du plateau
  glass: prog(`layout(location=0)in vec2 a;layout(location=1)in vec2 b;layout(location=2)in vec2 c;uniform float t,cr;out vec2 u;out float sh;void main(){u=a*.5+.5;float g=max(0.,t-c.x*.35-length(b)*.10);vec2 d=(a-b)*(1.-.012*cr);float p=g*(2.+c.y*5.),q=g*(c.x-.5)*7.;d.x*=2.172;vec3 v=vec3(d.x,d.y*cos(p),d.y*sin(p));v=vec3(v.x*cos(q)-v.y*sin(q),v.x*sin(q)+v.y*cos(q),v.z);v.x/=2.172;vec2 o=b+normalize(b+.001)*g*(.25+c.y*.5)-vec2(0.,g*g*5.2*(.7+c.x*.6));float z=1.+v.z*.35-g*.35*c.y;gl_Position=vec4(o+v.xy,0.,1.)*max(.3,z);gl_Position.z=0.;sh=1.+sin(p)*.8+cr*(c.x-.5)*.35;}`,
    `in vec2 u;in float sh;out vec4 o;uniform sampler2D m;uniform float dk;vec3 iv(vec3 y){y=clamp(pow(y,vec3(2.2)),0.,.985);vec3 a=2.51-2.43*y,b=.03-.59*y;return (-b+sqrt(b*b+.56*a*y))/(2.*a)/1.08;}void main(){if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)discard;vec3 c=iv(texture(m,vec2(u.x,1.-u.y)).rgb)*sh*dk;o=vec4(c+vec3(.012,.006,.005)*dk,1.);}`),
  // tronçon de foudre
  seg: prog(QUAD, 'in vec2 v;out vec4 o;uniform float a;uniform vec3 A;void main(){float d=abs(v.x);o=vec4((A*exp(-d*d*9.)*.55+vec3(4.,3.6,3.)*exp(-d*d*260.))*a,0.);}'),
  shadow: prog(QUAD, 'in vec2 v;out vec4 o;uniform float a;void main(){vec2 q=max(abs(v)-.45,0.)/.55;o=vec4(0.,0.,0.,a*pow(max(0.,1.-length(q)),1.7));}'),
  halo: prog(QUAD, NOISE + 'in vec2 v;out vec4 o;uniform vec3 A;uniform float a,t,rn;void main(){vec2 q=max(abs(v)-vec2(.30,.40),0.)/vec2(.70,.60);float d=length(q),g=pow(max(0.,1.-d),2.6);float an=atan(v.y,v.x);vec3 c=mix(A,mix(vec3(1.),rb(an/6.28318+t*.18),.5)*1.35,rn);o=vec4(c*g*a*(.75+.35*ns(normalize(v+1e-5)*2.6+9.+t*.8)),0.);}'),
  beam: prog(QUAD, NOISE + `in vec2 v;out vec4 o;uniform float t,a;uniform vec3 A,H;void main(){float y=v.y*.5+.5,x=v.x/mix(.42,1.,y);float n=fb(vec2(x*6.+t*.25,t*.35))*.6+ns(vec2(x*17.-t*.4,2.))*.55;float g=exp(-x*x*3.4)*(1.-smoothstep(.55,1.,abs(v.x)));o=vec4((A*(.25+pow(n,2.2)*2.6)*g+H*exp(-x*x*16.)*.45)*a*smoothstep(0.,.03,y)*pow(1.-y,1.5),0.);}`),
  rays: prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform vec2 c;uniform float t,a,rn;uniform vec3 A,B,H;void main(){vec2 p=(v-c)*vec2(${AR},1.);float r=length(p),an=atan(p.y,p.x);
    vec2 dd=p/max(r,1e-4),e1=mat2(cos(t*.1),-sin(t*.1),sin(t*.1),cos(t*.1))*dd,e2=mat2(cos(t*.06),sin(t*.06),-sin(t*.06),cos(t*.06))*dd;float s=pow(ns(e1*4.6+20.+t*.12)*.5+ns(e2*12.+40.)*.6,2.6);s+=.12*pow(abs(sin(an*8.+t*.35)),14.);vec3 q=mix(vec3(.9),rb(an/6.28318+t*.10+r*.35),.6)*1.9;
    vec3 z=mix(mix(B,A,smoothstep(.1,.75,r)),q,rn)*s*exp(-r*1.5)*2.2+H*exp(-r*r*7.)*.7;o=vec4(z*a,0.);}`),
  ring: prog(QUAD, NOISE + 'in vec2 v;out vec4 o;uniform float s,a,rn;uniform vec3 A;void main(){float r=length(v),w=.015+s*.05,d=(r-s*.9)/w,an=atan(v.y,v.x);vec3 c=mix(A,rb(an/6.28318+s)*2.4,rn);o=vec4(c*(exp(-d*d)+exp(-d*d*8.))*a*(.6+.7*ns(v/max(r,1e-4)*7.+9.+s*3.))*(1.-smoothstep(.95,1.,r)),0.);}'),
  dark: prog(FULL, 'in vec2 v;out vec4 o;uniform float a;void main(){o=vec4(0.,0.,0.,a);}'),
  pt: prog(PJ + 'layout(location=0)in vec4 p;layout(location=1)in vec4 c;uniform float R;out vec4 k;void main(){gl_Position=pj(p.xyz);gl_PointSize=max(1.,p.w*R/gl_Position.w);k=c;}',
    'in vec4 k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float g=exp(-d*3.5)*(1.-d);o=vec4(k.rgb*k.a*(g+1.8*exp(-d*26.)),0.);}'),
  down: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;s+=min(texture(m,v+d*px).rgb,vec3(12.));}s*=.25;float l=max(s.r,max(s.g,s.b));o=vec4(s*(th>0.?smoothstep(th,th*2.2,l):1.),1.);}`),
  blur: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m;uniform vec2 px;void main(){vec3 s=texture(m,v).rgb*.227;vec2 a=px*1.3846,b=px*3.2308;s+=(texture(m,v+a).rgb+texture(m,v-a).rgb)*.3162+(texture(m,v+b).rgb+texture(m,v-b).rgb)*.0703;o=vec4(s,1.);}`),
  fin: prog(FULL, VX.GRADE + `in vec2 v;out vec4 o;uniform sampler2D m,b1,b2,bd;uniform float op,bz2;uniform vec4 cam;uniform vec2 c;uniform vec3 fc;uniform float rb_,fl,t;vec3 iv(vec3 y){y=clamp(pow(y,vec3(2.2)),0.,.985);vec3 a=2.51-2.43*y,b=.03-.59*y;return (-b+sqrt(b*b+.56*a*y))/(2.*a)/1.08;}vec3 ac(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 u=(v-.5)*vec2(${AR},1.);float cs=cos(cam.w),sn=sin(cam.w);u=mat2(cs,-sn,sn,cs)*u;vec2 q;float ee=(v.x-.5)*${AR}-(v.y-.5)*.36,sd=ee<0.?-1.:1.;u.x-=sd*op;q=clamp(u/vec2(${AR},1.)/cam.z+.5+cam.xy,.001,.999);vec3 z=vec3(0.);if(rb_<.002)z=texture(m,q).rgb;else{for(int i=0;i<10;i++){float k=(float(i)+fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5))/10.;vec2 d=(c-q)*rb_*k;z+=vec3(texture(m,q+d*1.12).r,texture(m,q+d).g,texture(m,q+d*.88).b);}z/=10.;}
    z+=texture(b1,q).rgb*.22+texture(b2,q).rgb*.22+fl*fc;z=mix(z,gr(z),.6);if(op>.001){vec3 bo=iv(texture(bd,vec2(.5)+(vec2(v.x,1.-v.y)-.5)/bz2).rgb);float d=abs(ee)-op;z=mix(z,bo,smoothstep(.003,-.003,d));vec3 gg=ee<0.?vec3(1.,.66,.26):vec3(.72,.66,1.);z+=(vec3(3.)*exp(-d*d*30000.)+gg*exp(-abs(d)*26.)*1.2)*smoothstep(1.35,.9,op);}vec2 e=v-.5;z*=1.-dot(e,e)*.7;z=pow(ac(z*1.08),vec3(1./2.2));z+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5)-.5)/180.;o=vec4(z,1.);}`)
};
// ---- géométrie
const vao0 = gl.createVertexArray(), vaoP = gl.createVertexArray(), NP = 2400, buf = new Float32Array(NP * 8), vb = gl.createBuffer();
gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
const bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, vaoM = gl.createVertexArray(), IX = new Uint16Array(bin(MESH.i));
gl.bindVertexArray(vaoM); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bin(MESH.v)), gl.STATIC_DRAW); for (const [l, k, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 2, 32], [4, 2, 40]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 48, o); }
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IX, gl.STATIC_DRAW);
const tex = (src, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; };
function fbo(w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); HDR ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
// image principale lissée (MSAA 4x) + profondeur, puis recopiée dans une texture
function msaa(w, h) { const fm = HDR ? gl.RGBA16F : gl.RGBA8, S = gl.getInternalformatParameter(gl.RENDERBUFFER, fm, gl.SAMPLES), n = Math.min(4, S && S.length ? S[0] : 0), rb = [fm, gl.DEPTH_COMPONENT16].map(x => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, x, w, h); return r; });
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb[0]); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb[1]); return { f, w, h, rb }; }
let W = 0, R; const T = {};
function size() { const w = Math.min(VX?.quality() === 'high' ? 1600 : 1280, Math.max(720, Math.round(cv.offsetWidth * Math.min(2, devicePixelRatio || 1)))); if (w === W) return; if (R) { for (const r of Object.values(R)) { if (r.t) gl.deleteTexture(r.t); if (r.rb) r.rb.forEach(x => gl.deleteRenderbuffer(x)); gl.deleteFramebuffer(r.f); } }
  W = w; const h = Math.round(w / AR); cv.width = w; cv.height = h; const q = k => [Math.ceil(w / k), Math.ceil(h / k)]; R = { m: msaa(w, h), s: fbo(w, h), a: fbo(...q(4)), a2: fbo(...q(4)), b: fbo(...q(12)), b2: fbo(...q(12)) }; }
let cur; const use = p => { cur = p.u; gl.useProgram(p.p); gl.bindVertexArray(vao0); return cur; };
const bindT = list => list.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(cur[n], i); });
const q4 = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4), to = r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : cv.width, r ? r.h : cv.height); };
const quad = (o, x, y) => { gl.uniform3fv(cur.O, o); gl.uniform3fv(cur.X, x); gl.uniform3fv(cur.Y, y); }, f1 = o => { for (const k in o) gl.uniform1f(cur[k], o[k]); };
const proj = p => [.5 + F * p[0] / -p[2], .5 + F * AR * p[1] / -p[2]]; // 0-1, y vers le haut
// rotation (colonnes) : tangage rx, lacet ry, roulis rz
function rot(rx, ry, rz) { const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)]; return [c * e + d * b * f, a * f, -d * e + c * b * f, -c * f + d * b * e, a * e, d * f + c * b * e, d * a, -b, c * a]; }
const mv = (M, v) => [0, 1, 2].map(i => M[i] * v[0] + M[3 + i] * v[1] + M[6 + i] * v[2]), add = (a, b) => a.map((v, i) => v + b[i]);
// ---- particules
let np = 0; const put = (x, y, z, s, r, g, b, a) => { if (np < NP && a > .003 && z < -.6) { buf.set([x, y, z, s, r, g, b, a], np * 8); np++; } };
const live = []; const spawn = o => { if (live.length < 1500) live.push({ t: 0, L: 1, g: -.9, dr: 1.6, s: 16, a: 1, ...o }); };
function burst(x, y, z, n, col, v = 1.6, o = {}) { if (still) n = n / 5 | 0; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.pow(Math.random(), .6) * v, c = col === 'rb' ? hue(Math.random()) : col; spawn({ x: x + Math.cos(a) * (o.w || 0), y: y + Math.sin(a) * (o.h || 0), z, vx: Math.cos(a) * e, vy: Math.sin(a) * e + (o.up || 0), vz: (Math.random() - .3) * v * .8, L: .5 + Math.random() * (o.L || .9), s: 7 + 20 * Math.random() ** 3, c, ...o.p }); } }
// ---- décor vivant
const w2c = (() => { const C = [0, -8.4, 3], f = [0, 12.4, -1.25], n = Math.hypot(...f), fy = f[1] / n, fz = f[2] / n; return (x, y, z) => { const b = y - C[1], c = z - C[2]; return [x, -fz * b + fy * c, -(fy * b + fz * c)]; }; })();
const POTS = [w2c(-3.75, .6, 1.42), w2c(3.75, .6, 1.42)], FIRE = [[-.10, .12, .21, 1], [.11, .11, .24, 2], [0, .19, .36, 3], [-.13, .10, .16, 4], [.13, .11, .18, 5]];
const emit = p => { const f = p.t / p.L; put(p.x, p.y, p.z, p.s * (1 - f * .6), p.c[0], p.c[1], p.c[2], p.a * (1 - f) * ss(0, .06, f)); };
const drawPts = () => { use(P.pt); gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, np * 8)); gl.uniform1f(cur.R, W / 1600 * 5.4); gl.drawArrays(gl.POINTS, 0, np); };
const HALF = .53, RT = .69;
function drawCardAt(c, dt) {
  const M = c.M || rot(c.rx + (c.sway || 0) * .5, c.ry + (c.sway || 0), c.rz), h = HALF * c.s, X = mv(M, [h * RT, 0, 0]), Y = mv(M, [0, h, 0]), N = mv(M, [0, 0, 1]), o = [c.x, c.y, c.z], front = N[0] * -o[0] + N[1] * -o[1] + N[2] * -o[2] > 0; // le côté dos ou face est décidé par la vue
  const tk = .0095 * c.s, up = front ? 1 : -1;
  use(P.card); f1({ lit: (c.lit ?? 1) * .82, al: c.al ?? 1, t: clock, gl: 0, sh: 9, flip: 0, fin: 0, edge: 1 }); gl.uniform3fv(cur.gc, [1, 1, 1]); gl.uniform3fv(cur.N, [0, 0, 1]); bindT([['m', T.back]]);
  const e = N.map(v => v * tk); for (const [a, b, k] of [[X, Y, 1], [X, Y, -1], [Y, X, 1], [Y, X, -1]]) { quad(o.map((v, i) => v + a[i] * k * .985), b.map(v => v * .955), e); q4(); }
  const oo = o.map((v, i) => v + e[i] * up), face = front ? c.t : T.back; bindT([['m', face]]); f1({ edge: 0, flip: front ? 0 : 1, fin: front ? c.fin : 0, gl: c.gl || 0, sh: front || c.bsh ? c.sh ?? 9 : 9 }); gl.uniform3fv(cur.gc, c.gc || [1.6, 1.2, .8]); gl.uniform3fv(cur.N, N.map(v => v * up)); quad(oo, X, Y); q4();
}
// ---- état
const G = { board: 1, dk: 0, dim: .4, fire: 1, lod: .8, glow: 0, gc: [1.2, .78, .36], fl: 0, fc: [1.5, 1.1, .6], sh: 0, zoom: 0, ringS: 0, ringA: 0, ray: 0, beam: 0, rain: 0, ash: 0, br: -1, crack: 0 };
const L = { on: 0, x: 0, y: .2, z: ZP, s: .8, heat: .1, fa: 0, al: 1, hb: 0 }, K1 = { i: 0, t: null, fin: 5, x: 0, y: 0, z: ZP, rx: 0, ry: 0, rz: 0, s: 1, al: 0, halo: 0, gl: 0, sh: 9, gc: [2.6, 1.5, .5], lit: 1 }, tilt = { x: 0, y: 0, tx: 0, ty: 0 }; let clock = 0, phase = 'load', COL = null;
const COLS = { or: { A: [1.9, .9, .18], B: [2.7, 1.7, .6], H: [1.4, .85, .3], p: [3.1, 1.6, .45] }, arg: { A: [.75, .8, 1.5], B: [1.9, 1.9, 2.4], H: [.8, .8, 1.2], p: [1.6, 1.6, 2.9] } };
const depth = on => { if (on) { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); } else { gl.disable(gl.DEPTH_TEST); gl.depthMask(false); } };
const halo = (x, y, z, w, h, c, a) => { if (a < .004) return; use(P.halo); f1({ a, t: clock, rn: 0 }); gl.uniform3fv(cur.A, c); quad([x, y, z], [w, 0, 0], [0, h, 0]); q4(); };
let strikes = []; function strike(x0, y0, x1, y1, w, n, c, br = 0) { const p = [[x0, y0]]; for (let i = 1; i < n; i++) { const k = i / n; p.push([mix(x0, x1, k) + (Math.random() - .5) * .3, mix(y0, y1, k) + (Math.random() - .5) * .12]); } p.push([x1, y1]); strikes.push({ p, w, c, a: 1, d: 4 + Math.random() * 3 }); for (let i = 0; i < br; i++) { const q = p[2 + Math.random() * (n - 4) | 0], s = Math.random() < .5 ? -1 : 1; strike(q[0], q[1], q[0] + s * (.3 + Math.random() * .7), q[1] - .2 - Math.random() * .6, w * .5, 6, c); } }
function bolts(dt) { strikes = strikes.filter(s => (s.a *= Math.exp(-s.d * dt)) > .03); for (const s of strikes) for (let i = 0; i < s.p.length - 1; i++) { const a = s.p[i], b = s.p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); use(P.seg); f1({ a: s.a * (.65 + .35 * Math.sin(clock * 70 + s.w * 900)) }); gl.uniform3fv(cur.A, s.c); quad([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ZP + .4], [-dy / l * s.w, dx / l * s.w, 0], [dx / 2 * 1.04, dy / 2 * 1.04, 0]); q4(); } }
// écran brisé : anneaux de triangles autour du point d'impact (0, 0)
const GLASS = (() => { const rnd = i => h1(i * 3.7 + 1), RR = [0, .16, .36, .62, .95, 1.4, 2.2], N = 13, v = [], P_ = RR.map((r, j) => Array.from({ length: N }, (_, i) => { const a = (i + (j % 2) * .5 + (rnd(i + j * 40) - .5) * .55) / N * 6.283, q = r * (1 + (rnd(i * 2 + j * 17) - .5) * .28); return [Math.cos(a) * q / 1.25, Math.sin(a) * q * 1.15]; })), tri = (a, b, c) => { const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3], r = [Math.random(), Math.random()]; for (const p of [a, b, c]) v.push(...p, ...m, ...r); }; for (let j = 0; j < RR.length - 1; j++) for (let i = 0; i < N; i++) { const a = P_[j][i], b = P_[j][(i + 1) % N], o = j % 2, c = P_[j + 1][i], d = P_[j + 1][(i + 1) % N]; if (j === 0) { tri([0, 0], c, d); continue; } if (o) { tri(a, d, c); tri(a, b, d); } else { tri(a, b, c); tri(b, d, c); } } const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); for (let l = 0; l < 3; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 24, l * 8); } return { vao, n: v.length / 6 }; })();
const rain = (n, c, up) => { if (still) return; for (let i = 0; i < n; i++) spawn({ x: (Math.random() - .5) * 6, y: up ? -1.5 : 1.5, z: ZP - .5 + Math.random() * 2.4, vx: (Math.random() - .5) * .3, vy: up ? .5 + Math.random() * .8 : -.25 - Math.random() * .35, vz: 0, g: up ? .25 : -.12, dr: .3, L: 3 + Math.random() * 2, s: 3 + Math.random() * 9, c, a: .75 }); };
let acc = 0;
function frame(dt) {
  size(); clock += dt; const c = clock, fk = .92 + .1 * Math.sin(c * 7.3) * Math.sin(c * 3.1) + .06 * Math.sin(c * 17.7), m1 = still ? 0 : 1; tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 5); tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 5);
  if (G.rain || G.ash) { acc += dt * (G.rain * 46 + G.ash * 30); while (acc > 1) { acc--; G.rain ? rain(1, Math.random() < .3 ? [3, 2.8, 2.4] : COL.p) : rain(1, Math.random() < .12 ? [2.2, .5, .15] : [.30, .32, .40]); } }
  np = 0; for (let i = live.length; i--;) { const p = live[i]; p.t += dt; if (p.t > p.L) { live.splice(i, 1); continue; } const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.vz *= d; p.x += (p.vx + Math.sin(c * 1.3 + p.s) * .05) * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  to(R.m); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (G.board) { use(P.pic); bindT([['m', T.board]]); f1({ bz2: 1, dk: G.dk }); q4(); } else {
    use(P.bg); bindT([['b', T.base], ['f', T.fire], ['g', T.glow]]); gl.uniform2f(cur.k, 1 - G.dim, fk * G.fire * (1 - G.dim * .6)); gl.uniform3fv(cur.G, G.gc.map(v => v * (G.glow + G.fl * 2) * .5)); gl.uniform2f(cur.of, tilt.x * -.012 * m1, tilt.y * .010 * m1); f1({ t: m1 ? c : 1, lod: G.lod }); q4();
    if (G.ray > .01) { use(P.rays); for (const k of ['A', 'B', 'H']) gl.uniform3fv(cur[k], COL[k]); const q = proj([K1.x, K1.y, K1.z]); gl.uniform2f(cur.c, q[0], q[1]); f1({ t: c, a: G.ray * .24, rn: 0 }); q4(); }
    if (G.beam > .01) { use(P.beam); f1({ t: c, a: G.beam }); gl.uniform3fv(cur.A, COL.A); gl.uniform3fv(cur.H, COL.B); quad([K1.x, .35, ZP - .3], [1.25, 0, 0], [0, 1.75, 0]); q4(); }
    if (G.fire > .02) POTS.forEach((o, i) => { for (const [dx, w, h, n] of FIRE) { use(P.flame); f1({ t: m1 ? c * (.95 + n * .05) + i * 5 + n * 3 : 1, s: i * 1.7 + n * .9, a: (.62 + .12 * fk) * G.fire }); quad([o[0] + dx, o[1] + h * .82 * G.fire, o[2]], [w * (.4 + .6 * G.fire), 0, 0], [0, h * G.fire, 0]); q4(); } });
    if (m1) for (let i = 0; i < 60; i++) { const l = 7 + h1(i) * 7, f = (c / l + h1(i + 50)) % 1; put((h1(i + 9) * 2 - 1) * 3.4, -1.5 + f * 3, ZP - .8 + h1(i + 77) * 2.4, 3 + h1(i + 3) * 6, 1.5, .75, .25, Math.sin(f * Math.PI) * .35 * G.fire); }
    drawPts(); np = 0;
    if (L.on) { halo(L.x, L.y, L.z - .4, 1.5 * L.s, 1.5 * L.s, [2, 1.1, .5], L.heat * .3 * L.al); depth(true); use(P.rock); gl.bindVertexArray(vaoM); bindT([['m', T.map]]); gl.uniformMatrix3fv(cur.M, false, rot(tilt.y * .2, tilt.x * .35 + Math.sin(c * .8) * .10 * m1, 0)); gl.uniform3fv(cur.O, [L.x, L.y, L.z]); gl.uniform3fv(cur.LC, [1.6, 1.4, 1.2]); f1({ s: L.s, k: 1, t: c, sl: 0, sr: 0, bz: 0, heat: L.heat, hb: L.hb, al: L.al, fl: 0, fa: L.fa }); gl.drawElements(gl.TRIANGLES, IX.length, gl.UNSIGNED_SHORT, 0); depth(false); }
    if (K1.al > .01) { const k = K1, y = k.y, h = HALF * k.s * 1.4; k.sway = (Math.sin(c * 1.1) * .07 * m1 + tilt.x * .3) * (k.rest || 0); k.y += Math.sin(c * 1.4) * .02 * m1 * (k.rest || 0); k.M = null; use(P.shadow); f1({ a: .6 * k.al }); quad([k.x + .06, k.y - .12, k.z - .15], [h * RT, 0, 0], [0, h, 0]); q4(); halo(k.x, k.y, k.z - .1, HALF * k.s * RT * 1.95, HALF * k.s * 1.62, k.gc, k.halo); depth(true); drawCardAt(k); depth(false); k.y = y; }
  }
  if (G.br >= 0 && G.br < 1.5) { gl.bindVertexArray(vao0); use(P.glass); gl.bindVertexArray(GLASS.vao); bindT([['m', T.board]]); f1({ t: G.br, cr: G.crack, dk: 1 - G.dk * .5 }); gl.drawArrays(gl.TRIANGLES, 0, GLASS.n); }
  bolts(dt); for (const p of live) { const f = p.t / p.L; put(p.x, p.y, p.z, p.s * (1 - f * .5), p.c[0], p.c[1], p.c[2], p.a * (1 - f) * ss(0, .06, f)); } drawPts();
  if (G.ringA > .01) { use(P.ring); f1({ s: G.ringS, a: G.ringA, rn: 0 }); gl.uniform3fv(cur.A, COL.B); quad([K1.x, K1.y, ZP + .2], [2.8, 0, 0], [0, 2.8, 0]); q4(); }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.m.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.s.f); gl.blitFramebuffer(0, 0, R.s.w, R.s.h, 0, 0, R.s.w, R.s.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.disable(gl.BLEND); const pass = (p, s, d, x, y, th) => { to(d); use(p); bindT([['m', s.t]]); gl.uniform2f(cur.px, x, y); if (cur.th) gl.uniform1f(cur.th, th || 0); q4(); };
  pass(P.down, R.s, R.a, 1 / W, AR / W, 1.1); for (let i = 0; i < 2; i++) { pass(P.blur, R.a, R.a2, (1 + i) / R.a.w, 0); pass(P.blur, R.a2, R.a, 0, (1 + i) / R.a.h); }
  pass(P.down, R.a, R.b, 1 / R.a.w, 1 / R.a.h); for (let i = 0; i < 2; i++) { pass(P.blur, R.b, R.b2, (1 + i) / R.b.w, 0); pass(P.blur, R.b2, R.b, 0, (1 + i) / R.b.h); }
  const sh = G.sh * .014 * m1; to(null); use(P.fin); bindT([['m', R.s.t], ['b1', R.a.t], ['b2', R.b.t], ['bd', T.board]]); gl.uniform4f(cur.cam, Math.sin(c * 71) * sh, Math.cos(c * 93) * sh, 1 + G.zoom * m1, Math.sin(c * 57) * sh * .4); gl.uniform2f(cur.c, .5, .52); gl.uniform3fv(cur.fc, G.fc); f1({ rb_: G.fl * .09 * m1, fl: G.fl * G.fl * (still ? .05 : .26), t: c % 7, op: 0, bz2: 1 }); q4();
}
// ---- sons
const hush = () => {};
function noise(v, len, lo) { if (!ac) return; const n = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate, w = Math.random() * 2 - 1; b = b * .985 + w * .055; d[i] = lo ? w * Math.exp(-t * 26) * .8 + b * Math.exp(-t * 2.2) * 1.5 * Math.min(1, t * 40) : (Math.random() < .02 * Math.exp(-t * 3) ? w * 1.6 : 0) + w * Math.exp(-t * 14) * .5; } const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = n; g.gain.value = v; f.type = lo ? 'lowpass' : 'highpass'; f.frequency.value = lo ? 9000 : 2200; s.connect(f).connect(g).connect(ac.destination); s.start(); nodes.push(s); } // grave = tonnerre, aigu = verre brisé
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
// ---- bilan d'exemple (dans Versus : les vrais chiffres du duel)
const win_ = m => m === 'win' ? 'or' : 'arg', btns = L => { $('#bt').innerHTML = L.map((b, i) => `<button class="${i ? '' : 'p'}" data-b="${b.i}" ${b.off ? 'disabled' : ''}>${esc(b.t)}</button>`).join(''); }, chips = L => { const c = PA.querySelector('.cs'); if (c) c.innerHTML = L.map(x => `<em>${esc(x)}</em>`).join(''); D.ch = L; }; // la page tient ces deux lignes à jour (Ogors, revanche)
const TI = $('#ti'), SU = $('#su'), PA = $('#pa'), BT = $('#bt'), LP = $('#lp'), CA = $('#ca'), fr = v => Math.round(v).toLocaleString('fr-FR').replace(/\u202f/g, ' '); let tl = null, mode = 'win'; const esc = s => String(s ?? '').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), ava = h => `<i class="avx">${(h || '').replace(/src="(?!\/|data:|http|blob:)/g, 'src="../')}</i>`;
const cnt = (el, a, b, d, at, ease = 'power2.out') => { const o = { v: a }; tl.fromTo(o, { v: a }, { v: b, duration: d, ease, onUpdate: () => { el.textContent = fr(o.v); } }, at); };
function start(m) {
  mode = m; if (tl) tl.kill(); gsap.killTweensOf([G, L, K1, TI, SU, PA, BT, LP, CA]); hush(); live.length = 0; strikes = []; phase = 'fin'; say('Touche pour passer directement au bilan.'); COL = D.tint ? (t => ({ A: t.map(v => v * 1.6), B: t.map(v => v * 2.4), H: t.map(v => v * 1.2), p: t.map(v => v * 2.9) }))(D.tint) : COLS[win_(m)]; const win = m === 'win', lose = m === 'lose', im = [.9, .7][+lose];
  Object.assign(G, { board: 1, dk: .15, dim: .4, fire: 1, lod: .8, glow: 0, gc: win ? [1.2, .78, .36] : [.6, .62, 1], fc: lose ? [1.5, .35, .25] : win ? [1.5, 1.1, .6] : [1.1, 1.1, 1.5], fl: 0, sh: 0, zoom: 0, ringA: 0, ray: 0, beam: 0, rain: 0, ash: 0, br: -1, crack: 0 }); Object.assign(L, { on: 0, x: 0, y: .22, z: ZP, s: .86, heat: .1, fa: 0, al: 1, hb: 0 }); Object.assign(K1, { t: T.card || T.back, fin: win ? 5 : 0, x: 0, y: -2.2, z: ZP, rx: 0, ry: 0, rz: 0, s: 1.6, al: 0, halo: 0, gl: 0, sh: 9, rest: 0, lit: 1, ...(lose ? {} : { s: 1.32 }), gc: win ? [2.6, 1.5, .5] : [.9, .95, 1.6] });
  $('.in').dataset.m = m; TI.innerHTML = [...D.t].map(c => `<span>${c === ' ' ? '&nbsp;' : c}</span>`).join(''); SU.textContent = D.s; const W_ = D.st;
  PA.innerHTML = `<div class="hd"><span>${esc(D.me)}</span>${D.crest ? `<img src="${D.crest}" alt="">` : ''}<span>${esc(D.op)}</span></div>` + W_.map(([l, a, b]) => `<div class="rw"><b>0</b><span>${l}</span><b>0</b><i><u style="width:${a / Math.max(a, b, 1) * 100}%"></u></i><i class="r"><u style="width:${b / Math.max(a, b, 1) * 100}%"></u></i></div>`).join('') + (D.n || D.o ? `<div class="mc"><span>${esc(D.n || '—')}</span><em>Meilleure carte</em><span>${esc(D.o || '—')}</span></div>` : '') + `<div class="cs">${D.ch.map(c => `<em>${esc(c)}</em>`).join('')}</div>`;
  CA.innerHTML = D.n ? `<b>${esc(D.n)}</b><span>${D.mcl} : ${fr(D.d)} dégâts</span>` : ''; LP.innerHTML = `<div class="or">${ava(D.avm)}<span>${esc(D.me)}</span><b>${fr(D.lp0[0])}</b></div><div class="ar">${ava(D.avo)}<span>${esc(D.op)}</span><b>${fr(D.lp0[1])}</b></div>`; btns(D.bt);
  gsap.set([TI, SU, PA, BT, CA], { autoAlpha: 0 }); gsap.set(TI, { y: 0, scale: 1 }); gsap.set(LP, { autoAlpha: 1 }); gsap.set([...LP.children], { scale: 1, x: 0, opacity: 1 }); tl = gsap.timeline(); if (still) tl.timeScale(4);
  // 1. les derniers points de vie tombent
  tl.from([...LP.children], { y: -30, opacity: 0, duration: .35, stagger: .06, ease: 'power3.out' }, 0).to(G, { dk: .8, duration: .8 }, .1); const H = 1.35;
  [0, 1].forEach(i => { if (D.lp[i] === D.lp0[i]) return; const p = LP.children[i], b = p.querySelector('b'); tl.call(() => { p.classList.add('hit'); sfx('atk_direct', .55); sfx('lp_down', .7); buzz([20, 20, 30]); G.sh = .8; gsap.to(G, { sh: 0, duration: .5 }); }, null, .55); cnt(b, D.lp0[i], D.lp[i], .52, .58, 'power1.in'); tl.to(p, { scale: 1.16, duration: .52, ease: 'power2.in' }, .58); });
  const letters = [...TI.children], M = H + (lose ? 1.15 : .75);
  if (!lose) { // 2. la foudre, puis la carte héroïque surgit de l'autel
    tl.call(() => { strike(.3, 1.6, 0, -1.4, .2, 11, win ? [1.7, 1.05, .5] : [.9, .9, 1.9], 5); noise(.9, 2, 1); sfx('sum_big', .7); buzz([60, 40, 100]); G.board = 0; }, null, H).set(LP, { autoAlpha: 0 }, H + .04).fromTo(G, { fl: .9, sh: 1.2 }, { fl: 0, sh: 0, duration: 1.1, ease: 'power2.out', immediateRender: false }, H).to(G, { glow: .75, beam: .75, dim: .42, duration: .5 }, H).set(K1, { al: 1 }, H + .1)
      .fromTo(K1, { y: -2.1, ry: -Math.PI * 4, rx: -.4 }, { y: -.24, ry: 0, rx: 0, duration: 1.25, ease: 'power3.out', immediateRender: false }, H + .1).to(K1, { halo: 1, duration: .5 }, H + .5).fromTo(K1, { gl: 1.6 }, { gl: .3, duration: 1.2, immediateRender: false }, H + .5).to(G, { ray: 1, duration: .6 }, H + .35).call(() => { sfx(win ? 'victory' : 'draw_game', .85); burst(0, .1, ZP - .2, 380, COL.p, 3, { w: .5, h: .7, L: 1.2 }); G.rain = 1; }, null, M).fromTo(G, { ringS: .05, ringA: 1.4 }, { ringS: 1, ringA: 0, duration: .95, ease: 'power2.out', immediateRender: false }, M).to(G, { beam: .3, duration: 1 }, M + .3).fromTo(K1, { sh: -1.8 }, { sh: 1.9, duration: 1, immediateRender: false }, M + .35).set(K1, { sh: 9 }, M + 1.4); }
  else { // 2. l'écran se brise et tombe ; derrière, le V s'effondre et les feux s'éteignent
    tl.set(G, { br: 0 }, H - .28).fromTo(G, { crack: 0 }, { crack: 1, duration: .05, immediateRender: false }, H - .28).call(() => { noise(.55, 1, 0); buzz([40, 30, 20]); G.sh = 1.1; gsap.to(G, { sh: 0, duration: .5 }); }, null, H - .28).set(G, { board: 0, dim: .62, lod: .4 }, H - .27).set(L, { on: 1 }, H - .27).set(LP, { autoAlpha: 0 }, H + .02).call(() => { noise(.8, 1.4, 0); sfx('destroy_epic', .5); buzz([70, 40, 40]); }, null, H).to(G, { br: 1.4, duration: 1.45, ease: 'none' }, H).set(G, { br: -1 }, H + 1.46).fromTo(G, { fl: .45 }, { fl: 0, duration: .6, immediateRender: false }, H).to(L, { heat: 0, duration: .9 }, H).to(G, { fire: 0, duration: 1.1, ease: 'power2.in' }, H + .5).call(() => { sfx('defeat', .85); }, null, H + .45)
      .to(L, { fa: 1.75, duration: 1.75, ease: 'power1.in' }, H + .55).to(L, { al: 0, duration: .3 }, H + 1.95).to(G, { ash: 1, dim: .5, glow: .2, duration: 1 }, H + .8); }
  // 3. le titre
  tl.set(TI, { autoAlpha: 1 }, M).fromTo(letters, lose ? { opacity: 0, y: '-.5em', rotation: () => (Math.random() - .5) * 26 } : { opacity: 0, scale: 2.4, y: 0, rotation: 0 }, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: lose ? .8 : .42, stagger: lose ? .09 : .055, ease: lose ? 'bounce.out' : 'back.out(1.5)' }, M).fromTo(SU, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: .4 }, M + .6);
  if (!lose) tl.call(() => { G.sh = .4; gsap.to(G, { sh: 0, duration: .3 }); buzz(25); }, null, M + .45);
  // 4. le bilan : la carte se range à gauche, les chiffres montent
  const B = M + (lose ? 1.75 : 1.85); tl.call(() => { phase = 'bilan'; say('Bilan du duel.'); }, null, B); if (lose) tl.set(K1, { x: -1.72, y: -.42, s: 1.30, ry: -1.3, lit: .8 }, B).to(K1, { al: 1, duration: .35 }, B); tl.to(K1, { x: -1.72, y: -.17, s: 1.30, ry: .30, duration: .75, ease: 'power3.inOut' }, B).to(K1, { rest: 1, halo: win ? .5 : .22, duration: .6 }, B + .5).to(G, { ray: win ? .55 : 0, duration: .8 }, B).fromTo(CA, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .4 }, B + .65).fromTo(PA, { autoAlpha: 0, x: 46 }, { autoAlpha: 1, x: 0, duration: .55, ease: 'power3.out' }, B + .3);
  [...PA.querySelectorAll('.rw')].forEach((r, i) => { const [a, b] = r.querySelectorAll('b'), t = B + .5 + i * .16; cnt(a, 0, W_[i][1], .7, t); cnt(b, 0, W_[i][2], .7, t); tl.fromTo(r.querySelectorAll('u'), { scaleX: 0 }, { scaleX: 1, duration: .7, ease: 'power3.out' }, t); tl.call(() => sfx('card_place', .2, 1.4), null, t); });
  tl.fromTo(PA.querySelectorAll('.mc,.cs em'), { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .35, stagger: .12, ease: 'back.out(2)' }, B + 1.35).call(() => sfx('ui_notify', .5), null, B + 1.4).fromTo(BT, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .4, ease: 'power3.out' }, B + 1.5).call(() => { phase = 'ok'; }, null, B + 1.9); if (win) tl.to(G, { rain: .45, duration: 1 }, B + 1);
}
function skip() { if (phase === 'ok' || !tl) return; hush(); tl.progress(1); strikes = []; phase = 'ok'; sfx(mode === 'win' ? 'victory' : mode === 'lose' ? 'defeat' : 'draw_game', .6); }
// ---- commandes
const say = m => { $('#msg').textContent = m || '\u00a0'; }, big = () => { const b = stage.classList.toggle('big'); document.body.style.overflow = b ? 'hidden' : ''; return b; };
document.addEventListener('click', e => { if (phase === 'load') return; const b = e.target.closest('button'); if (b) return b.dataset.b != null ? ON.tap(+b.dataset.b) : 0; if (e.target.closest('#stage')) skip(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') {} if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === stage) { e.preventDefault(); skip(); } });
stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(), ro = stage.classList.contains('big') && innerHeight > innerWidth, x = ro ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width, y = ro ? 1 - (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height; tilt.tx = cl(x * 2 - 1, -1, 1); tilt.ty = cl(y * 2 - 1, -1, 1); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(n, () => { tilt.tx = tilt.ty = 0; });
let seen = true, raf = 0, last = 0; const loop = now => { raf = 0; if (!seen || document.hidden || phase === 'load') { last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; frame(dt); raf = requestAnimationFrame(loop); }, kick = () => { if (!raf && !TEST) raf = requestAnimationFrame(loop); };
new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (seen) kick(); }).observe(stage); document.addEventListener('visibilitychange', kick); addEventListener('resize', kick); cv.addEventListener('webglcontextlost', () => { phase = 'load'; say('L’affichage 3D s’est arrêté : recharge la page.'); });
const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
(async () => { await Promise.all([document.fonts.load('32px VCinzel'), document.fonts.load('18px VInter')]); for (const k of ['base', 'fire', 'glow', 'map', 'board']) T[k] = tex(await img(A[k]), 1); if (D.card) await Promise.race([VX.raw(D.card).then(img).then(im => { T.card = tex(VX.fit(im, 720, document), 1); }).catch(() => {}), new Promise(r => setTimeout(r, 2500))]); T.back = tex(ART.back(), 1);
  window.Q = { btns, chips, G, L, K1, start, skip, get phase() { return phase; }, corners() { const c = K1, M = rot(c.rx, c.ry + (c.sway || 0), c.rz), h = HALF * c.s, p = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => proj([c.x, c.y, c.z].map((v, i) => v + mv(M, [a * h * RT, b * h, 0])[i]))); return [Math.min(...p.flat()), Math.max(...p.flat())]; } };
  if (TEST) { gsap.ticker.remove(gsap.updateRoot); let t = 0; window.__step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) { t += dt; gsap.updateRoot(t); if (i % 5 === 4 || i === n - 1) frame(i === n - 1 && n % 5 ? dt * (n % 5) : dt * 5); } }; } start(D.m); kick(); window.__ok = 1; ON.ready();
})().catch(e => { say('Impossible de charger l’aperçu : ' + e.message); ON.fail(e.message); });
}
