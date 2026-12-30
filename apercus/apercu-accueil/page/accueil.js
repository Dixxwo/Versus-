{
const A = window.ASSETS, $ = s => document.querySelector(s), stage = $('#stage'), cv = $('#c'), TEST = location.hash === '#test';
for (const [n, u] of [['VCinzel', A.cinzel], ['VInter', A.inter]]) document.fonts.add(new FontFace(n, `url(${u})`));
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
  bg: prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D b,f,g;uniform vec3 G,tn;uniform vec2 k,of;uniform float t,lod;vec3 d(sampler2D s,vec2 q){return pow(texture(s,vec2(q.x,1.-q.y),lod).rgb,vec3(2.4))*4.;}
    void main(){vec2 q=(v-.5)*.965+.5+of;vec3 z=(d(b,q)*k.x*tn+d(f,q)*k.y+d(g,q)*G);vec2 w=v*vec2(${AR.toFixed(3)},1.);float n=fb(w*1.7+vec2(t*.03,-t*.02)+fb(w*2.6-t*.025)*.9);z+=vec3(.075,.050,.022)*tn*smoothstep(.42,.9,n)*(1.-smoothstep(.0,.75,v.y))*k.x;o=vec4(z,1.);}`),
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
  // couverture de cuir : coins de métal, couture, cadre doré et V au centre
  cuir: prog(PJ + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in float c;uniform mat3 M;uniform vec3 O;out vec3 l,nl,n,w,tx,ty;flat out float k;void main(){l=a;nl=b;k=c;n=M*b;tx=M*vec3(1.,0.,0.);ty=M*vec3(0.,1.,0.);w=M*a+O;gl_Position=pj(w);}`,
    NOISE + ENV + `in vec3 l,nl,n,w,tx,ty;flat in float k;out vec4 o;uniform sampler2D mp,cu;uniform vec3 tint;uniform vec2 h;uniform float lg;void main(){vec3 V=normalize(-w),N=normalize(n),T=normalize(tx),B=normalize(ty),bn=vec3(0.);float me=k,dk=1.;vec2 q=h-abs(l.xy);float fz=step(.9,abs(nl.z));vec3 c3=texture(cu,(fz>.5?l.xy:l.xy+l.z)*1.5).xyz;
      if(k<.5){float cr=q.x+q.y+(lg<-.5?9.:0.);me=smoothstep(.232,.226,cr)*fz;dk*=1.-.5*smoothstep(.262,.232,cr)*(1.-me);if(cr>.21&&cr<.232)bn.xy+=sign(l.xy)*-.7;float d=min(q.x,q.y),al=q.x<q.y?l.y:l.x;float st=smoothstep(.007,.004,abs(d-.055))*step(fract(al*22.),.66)*(1.-me)*fz;me=max(me,st);dk*=1.-.3*smoothstep(.016,.006,abs(d-.055))*(1.-st);
        if(lg>.5&&nl.z>.9){float e=abs(d-.135);me=max(me,smoothstep(.008,.005,e));vec2 p=l.xy/.62;if(abs(p.x)<1.&&abs(p.y)<1.1){vec3 z=texture(mp,vec2(p.x/2.24*2.+.5,.5-p.y/2.52*2.)).xyz;if(abs(p.x)<.56&&abs(p.y)<.63){float m=smoothstep(.02,.35,z.z);bn=vec3(z.xy*2.-1.,0.)*step(.01,m)*1.2;me=max(me,m);}}}bn+=vec3(c3.xy*2.-1.,0.)*(1.-me)*1.15;}
      N=normalize(N+T*bn.x+B*bn.y);vec3 r=reflect(-V,N),E=env(r,0.),H=normalize(normalize(vec3(-.45,.75,.6))+V);float fr=pow(1.-max(dot(N,V),0.),4.),df=max(dot(N,normalize(vec3(-.4,.7,.7))),0.);vec3 G=vec3(1.,.63,.25),au=G*(E*1.35+.04+df*.40),ob=tint*(.07+df*.60)*(.72+.5*fb(l.xy*2.2+3.))*mix(.38,1.,c3.z)+(vec3(.055)+tint*.35)*pow(max(dot(N,H),0.),14.)*.9+env(r,0.)*.03*c3.z+fr*(vec3(.03)+tint*.25);o=vec4(mix(ob,au,me)*dk,1.);}`),
  // feuille de tissu sombre avec ses pochettes soudées (une colonne de deux pochettes)
  feuille: prog(PJ + 'uniform vec3 O,X,Y;out vec2 v;out vec3 w;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;w=O+X*v.x+Y*v.y;gl_Position=pj(w);}',
    NOISE + ENV + `in vec2 v;in vec3 w;out vec4 o;uniform vec3 N0;uniform vec2 h;uniform float lit,first;void main(){vec3 V=normalize(-w),N=N0*(dot(N0,V)<0.?-1.:1.);vec2 p=v*h;float we=.75+.25*sin(p.x*260.)*sin(p.y*260.);float df=max(dot(N,normalize(vec3(-.4,.7,.7))),0.);vec3 c=vec3(.020,.015,.017)*(.4+df)*we;vec2 q=vec2(abs(p.x),abs(abs(p.y)-h.y*.5));float d=max(q.x/(h.x*.965),q.y/(h.y*.5*.965));float wl=smoothstep(.022,.010,abs(d-1.));c=mix(c,vec3(.36,.24,.10)*(.25+df)+env(reflect(-V,N),0.)*.10,wl*.75);if(first>.5&&v.x<-.93)c*=.5;o=vec4(c*lit,1.);}`),
  // plastique transparent posé sur les cartes
  film: prog(PJ + 'uniform vec3 O,X,Y;out vec2 v;out vec3 w;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;w=O+X*v.x+Y*v.y;gl_Position=pj(w);}', ENV + `in vec2 v;in vec3 w;out vec4 o;uniform vec3 N0;uniform float a;void main(){vec3 V=normalize(-w),N=N0*(dot(N0,V)<0.?-1.:1.);N=normalize(N+vec3(sin(v.y*5.+v.x*3.)*.018,sin(v.x*4.)*.014,0.));vec3 r=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),3.);float s=(v.x*.5+v.y+w.x*.22);o=vec4((env(r,0.)*(.013+fr*.35)+vec3(.9,.85,.75)*.022*smoothstep(.16,.0,abs(fract(s*.45+.3)-.5)))*a,0.);}`),
  // boîte de deck : coque d'obsidienne veinée d'or, coins et cerclages en métal, illustration sous verre, V en relief sur le couvercle
  box: prog(PJ + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in float c;uniform mat3 M;uniform vec3 O;uniform float s,op;uniform vec2 hg;out vec3 l,nl,n,w,tx,ty;flat out float k;void main(){l=a;nl=b;k=c;vec3 q=a,m=b,X=vec3(1.,0.,0.),Y=vec3(0.,1.,0.);float A=cos(op),B=sin(op);mat3 r=mat3(1.,0.,0.,0.,A,B,0.,-B,A);if(op!=0.){q=r*(a-vec3(0.,hg))+vec3(0.,hg);m=r*b;Y=r*Y;}n=M*m;tx=M*X;ty=M*Y;w=M*(q*s)+O;gl_Position=pj(w);}`,
    NOISE + ENV + `in vec3 l,nl,n,w,tx,ty;flat in float k;out vec4 o;uniform sampler2D art,mp,cu;uniform vec3 tint,LC;uniform float inl,t,bl,lit,sp,vd;
    void main(){vec3 V=normalize(-w),N=normalize(n),T=normalize(tx),B=normalize(ty);if(dot(N,V)<0.&&k>1.5)N=-N;float fz=step(.92,nl.z),fb_=step(.92,-nl.z),fx=step(.92,abs(nl.x)),me=0.,gls=0.,dk=1.;vec3 pic=vec3(0.),bn=vec3(0.);float hv=0.;
      if(k<.5){float cor=smoothstep(.20,.30,abs(nl.x))*smoothstep(.20,.30,abs(nl.z));me=cor;float sd=abs(l.y-sp);me=max(me,smoothstep(.030,.026,sd));me=max(me,smoothstep(.25,.35,abs(nl.y)));me=max(me,smoothstep(-.612,-.618,l.y));
        if(fz>.5&&l.y<sp){vec2 p=(l.xy-vec2(0.,-.205))/vec2(.268,.262),q=abs(p);float d=max(q.x,q.y);if(d<.90){if(bl>.5){float pl=step(min(q.x,q.y),.075)*step(max(q.x,q.y),.42);pic=vec3(.012,.010,.014);me=max(me,pl);if(pl<.5)gls=1.;}else{vec2 u=vec2(mix(48.,504.,p.x/1.8+.5)/552.,1.-mix(548.,152.,p.y/1.8+.5)/800.);pic=pow(texture(art,vec2(u.x,1.-u.y)).rgb,vec3(2.2));gls=1.;}dk=smoothstep(.90,.80,d)*.45+.55;}else if(d<1.){me=1.;float e=(d-.95)/.05;vec2 g=q.x>q.y?vec2(sign(p.x),0.):vec2(0.,sign(p.y));bn=vec3(g*e*1.3,0.);}else if(d<1.05)dk=.45;}
        if(fz>.5&&l.y>sp){vec2 p=(l.xy-vec2(0.,.405))/.245,u=vec2(p.x/2.24*2.+.5,.5-p.y/2.52*2.);if(abs(p.x)<.56&&abs(p.y)<.63){vec3 z=texture(mp,u).xyz;float m=step(.02,z.z);float ins=smoothstep(.02,.35,z.z);bn=vec3(z.xy*2.-1.,0.)*step(.01,ins)*1.2;me=max(me,ins);}}
        if(false){vec2 p=fx>.5?vec2(l.z/.205,0.):vec2(l.x/.345,0.);float y0=l.y<sp?(l.y+.215)/.365:(l.y-.40)/.125,d=max(abs(p.x),abs(y0));me=max(me,smoothstep(.030,.018,abs(d-.80)*(fx>.5?.205:.345)));}
        // cuir : grain fin, fil d'or cousu le long des bords
        vec2 g=fz+fb_>.5?l.xy:fx>.5?l.zy:l.xz;vec3 cu3=texture(cu,g*1.9).xyz;float le=(1.-me)*(1.-gls);bn+=vec3(cu3.xy*2.-1.,0.)*le*1.15;hv=cu3.z;
        vec2 hb=fx>.5?vec2(l.z/.235,0.):vec2(l.x/.385,0.);float ex=(1.-abs(hb.x))*(fx>.5?.235:.385),y1=l.y<sp?min(l.y+.63,sp-.02-l.y):min(l.y-sp-.02,.575-l.y),dd=min(ex-.028,y1);float along=ex-.028<y1?l.y:(fx>.5?l.z:l.x);float st=smoothstep(.0075,.0045,abs(dd-.022))*step(fract(along*26.),.66)*step(.5,fx+fz+fb_)*le;me=max(me,st);bn+=vec3(0.,0.,0.);dk*=1.-.35*smoothstep(.016,.006,abs(dd-.022))*le*(1.-st);}
      else if(k<1.5)me=1.;
      N=normalize(N+T*bn.x+B*bn.y);vec3 r=reflect(-V,N),E=env(r,0.);float fr=pow(1.-max(dot(N,V),0.),4.),df=max(dot(N,normalize(vec3(-.4,.7,.7))),0.);vec3 G=vec3(1.,.63,.25);
      vec3 au=G*(E*1.35+.04+df*.40),H=normalize(normalize(vec3(-.45,.75,.6))+V),ob=tint*(.07+df*.60)*(.72+.5*fb(l.xy*2.2+l.z*2.+3.))*mix(.38,1.,hv)+(vec3(.055)+tint*.35)*pow(max(dot(N,H),0.),14.)*.9+env(r,0.)*.030*hv+fr*(vec3(.03)+tint*.25);vec3 c=ob;if(gls>.5)c=pic*(.42+df*.75)*dk+E*.10+E*fr*.8;else c*=dk;c=mix(c,au,me);
      if(k>1.5){vec2 z=l.xy*90.+l.z*90.;float we=.72+.28*sin(z.x)*sin(z.y);c=(tint*.55+.012)*(.25+df*.6)*we;}if(k>1.5)c+=LC*inl*(.35+.65*smoothstep(-.4,.3,l.y));c+=LC*inl*.10*smoothstep(.14,0.,abs(l.y-sp));o=vec4(c*lit,1.);}`),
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
  fin: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m,b1,b2,bd;uniform float op,bz2;uniform vec4 cam;uniform vec2 c;uniform vec3 fc;uniform float rb_,fl,t;vec3 iv(vec3 y){y=clamp(pow(y,vec3(2.2)),0.,.985);vec3 a=2.51-2.43*y,b=.03-.59*y;return (-b+sqrt(b*b+.56*a*y))/(2.*a)/1.08;}vec3 ac(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 u=(v-.5)*vec2(${AR},1.);float cs=cos(cam.w),sn=sin(cam.w);u=mat2(cs,-sn,sn,cs)*u;vec2 q;float ee=(v.x-.5)*${AR}-(v.y-.5)*.36,sd=ee<0.?-1.:1.;u.x-=sd*op;q=clamp(u/vec2(${AR},1.)/cam.z+.5+cam.xy,.001,.999);vec3 z=vec3(0.);if(rb_<.002)z=texture(m,q).rgb;else{for(int i=0;i<10;i++){float k=(float(i)+fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5))/10.;vec2 d=(c-q)*rb_*k;z+=vec3(texture(m,q+d*1.12).r,texture(m,q+d).g,texture(m,q+d*.88).b);}z/=10.;}
    z+=texture(b1,q).rgb*.22+texture(b2,q).rgb*.22+fl*fc;if(op>.001){vec3 bo=iv(texture(bd,vec2(.5)+(vec2(v.x,1.-v.y)-.5)/bz2).rgb);float d=abs(ee)-op;z=mix(z,bo,smoothstep(.003,-.003,d));vec3 gg=ee<0.?vec3(1.,.66,.26):vec3(.72,.66,1.);z+=(vec3(3.)*exp(-d*d*30000.)+gg*exp(-abs(d)*26.)*1.2)*smoothstep(1.35,.9,op);}vec2 e=v-.5;z*=1.-dot(e,e)*.7;z=pow(ac(z*1.08),vec3(1./2.2));z+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5)-.5)/180.;o=vec4(z,1.);}`)
};
// ---- géométrie
const vao0 = gl.createVertexArray(), vaoP = gl.createVertexArray(), NP = 2400, buf = new Float32Array(NP * 8), vb = gl.createBuffer();
gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
const bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, vaoM = gl.createVertexArray(), IX = new Uint16Array(bin(A.i));
gl.bindVertexArray(vaoM); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bin(A.v)), gl.STATIC_DRAW); for (const [l, k, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 2, 32], [4, 2, 40]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 48, o); }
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
function size() { const w = Math.min(1600, Math.max(800, Math.round(cv.offsetWidth * Math.min(2, devicePixelRatio || 1)))); if (w === W) return; if (R) { for (const r of Object.values(R)) { if (r.t) gl.deleteTexture(r.t); if (r.rb) r.rb.forEach(x => gl.deleteRenderbuffer(x)); gl.deleteFramebuffer(r.f); } }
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
const PAL = { feu: ['#ffce7a', '#d1491a', '#4a0f0a', '#140404', '#ff8a3c'], or: ['#fff1b0', '#e8921c', '#5a2408', '#160702', '#ffc14a'], bleu: ['#e2f6ff', '#36a8ff', '#0a3a8a', '#020c22', '#6cc6ff'], jade: ['#fffbd0', '#35e0b8', '#0a5a58', '#021a1a', '#66ffd8'], nuit: ['#e6dcff', '#7a3cff', '#1d0a4a', '#05020f', '#b48cff'], rose: ['#ffd6ec', '#e0368c', '#5a0a3e', '#18020f', '#ff6db8'], vert: ['#fff6d8', '#8fe05a', '#1d5a2a', '#04160a', '#c8ff9a'], cendre: ['#fff0dc', '#b99a7c', '#4a3a30', '#120c09', '#ffe2be'] };
const FR = { norm: ['#6b4a1a', '#cfa04a', '#8a6424', '#dcb464', '#5a3d14'], effet: ['#4a2510', '#a8662c', '#5c3012', '#b87634', '#3c1d0b'], fusion: ['#2b1245', '#7a3fb0', '#3b1a63', '#8d54c2', '#241038'], synchro: ['#8f959c', '#f4f6f8', '#b9c0c7', '#ffffff', '#8b9199'], xyz: ['#050507', '#2c2c34', '#0b0b0e', '#3a3a44', '#040405'], lien: ['#0a2c66', '#2f74c8', '#12407f', '#4a92e0', '#082350'], magie: ['#04463f', '#1c9a8a', '#0a5f55', '#2bb3a0', '#033a34'], piege: ['#4a0f33', '#b03a80', '#661a48', '#c94d95', '#3c0a28'] };
const TY = { norm: 'Monstre Normal', effet: 'Monstre à Effet', fusion: 'Monstre Fusion', synchro: 'Monstre Synchro', xyz: 'Monstre Xyz', lien: 'Monstre Lien', magie: 'Carte Magie', piege: 'Carte Piège' }, RAR = ['Commune', 'Rare', 'Super Rare', 'Ultra Rare', 'Secret Rare', 'Starlight Rare'], RT_ = ['C', 'R', 'SR', 'UR', 'SCR', '★'];
const RAW = `Dragon des Cendres|norm|dragon|or|8|2900|2400|3|3
Louveteau de Braise|norm|loup|feu|2|800|600|0|3
Veilleur de Pierre|norm|tour|cendre|4|1300|2000|0|2
Lame du Désert|norm|epees|or|4|1800|1100|0|1
Ailes du Matin|norm|aile|bleu|3|1200|900|0|3
Loup de Braise|effet|loup|feu|4|1800|1000|2|3
Âme des Flammes|effet|flamme|or|4|1500|1700|1|3
Meute Ardente|effet|loup|rose|3|1400|800|0|2
Aile du Néant|effet|aile|nuit|4|1200|400|1|3
Garde aux Deux Lames|effet|epees|bleu|3|1400|1200|0|1
Oracle de la Lune|effet|lune|nuit|5|1900|2100|2|2
Prince du Sceau|effet|couronne|jade|6|2300|1800|3|2
Colosse de la Tour|effet|tour|or|7|2500|2600|2|1
Éclair Vivant|effet|eclair|bleu|4|1700|300|1|3
Dragon d’Ébène|effet|dragon|nuit|7|2600|2000|4|1
Flamme Errante|effet|flamme|rose|1|0|0|3|3|1
Bretteuse du Crépuscule|effet|epees|rose|4|1900|1000|1|2
Reine des Ronces|effet|couronne|vert|6|2200|2300|2|0
Serre d’Orage|effet|aile|jade|5|2100|1500|0|2
Dragon d’Obsidienne|fusion|dragon|nuit|8|3000|2500|5|1
Hydre des Braises|fusion|dragon|feu|9|3400|2800|4|1
Meneur de Meute|fusion|loup|or|7|2700|1900|3|1
Foudre d’Aurore|synchro|eclair|jade|8|2800|2000|3|2
Phénix d’Argent|synchro|aile|bleu|7|2500|2200|2|1
Lune Abyssale|xyz|lune|or|4|2500|2100|3|1
Souverain du Vide|xyz|couronne|nuit|8|3000|3000|4|0
Gardien des Lames|lien|epees|bleu|0|2300||2|2
Porte des Tours|lien|tour|rose|0|1600||1|1
Appel du Brasier|magie|flamme|jade|||| 1|3
Couronnement|magie|couronne|vert|||| 2|3
Rite des Deux Flammes|magie|dragon|nuit|||| 3|3
Pleine Lune|magie|lune|bleu|||| 0|3
Envol Soudain|magie|aile|or|||| 0|2
Lames Croisées|magie|epees|cendre|||| 0|3
Coffre du Pharaon|magie|tour|or|||| 4|1|1
Cri de la Meute|magie|loup|vert|||| 0|1
Tour des Maudits|piege|tour|rose|||| 1|3
Voile du Néant|piege|lune|nuit|||| 3|3|2
Foudre Vengeresse|piege|eclair|or|||| 2|2
Trêve des Rois|piege|couronne|bleu|||| 0|2
Retour de Flamme|piege|flamme|feu|||| 0|3
Embuscade|piege|loup|cendre|||| 0|0`;
const EFF = { norm: 'Un combattant sans effet, mais dont la force est connue de tous.', magie: 'Ajoutez 1 monstre de votre Deck à votre main. Vous ne pouvez activer qu’1 carte de ce nom par tour.', piege: 'Lorsque votre adversaire active une carte : annulez l’activation, et si vous le faites, détruisez cette carte.', effet: 'Si cette carte est Invoquée : vous pouvez ajouter 1 Carte Magie de votre Deck à votre main.', extra: 'Une fois par tour : vous pouvez cibler 1 carte sur le Terrain ; détruisez-la, puis infligez 500 points de dommages.' };
const C = RAW.split('\n').map((l, i) => { const [n, t, im, pal, lv, atk, def, r, own, lim] = l.split('|').map(x => x.trim()); return { i, n, t, im, pal, lv: +lv || 0, atk: atk === '' ? null : +atk, def, r: +r, own: +own, lim: lim ? +lim : 3, ex: /fusion|synchro|xyz|lien/.test(t), wish: +own === 0 || i % 11 === 6 }; });
const kind = c => c.ex ? 'extra' : /norm|effet/.test(c.t) ? 'monstre' : c.t, TI = Object.keys(TY), byDef = (a, b) => TI.indexOf(a.t) - TI.indexOf(b.t) || b.lv - a.lv || a.n.localeCompare(b.n, 'fr');
let EM = {}; const art = c => { const [a, b, d, e, ray] = PAL[c.pal]; return ART.card({ name: c.n, lv: c.lv, frame: FR[c.t], sky: [a, b, d, e], ray, img: EM[c.im], sz: 300, txt: [`[${TY[c.t]}]`, 'Carte d’exemple inventée.'], st: c.atk == null ? '' : `ATK ${c.atk}` + (c.def ? `   DEF ${c.def}` : ''), bolts: c.r > 3 }); };
// ---- décor vivant. Le décor est décalé : la salle est centrée sur la carte, à gauche du menu
const OX = 0, OY = 0, ZM = 1 / .965, SX = .16 / .965 / F, SY = .0652 / .965 / F / AR, fix = (x, y, z) => [x * ZM + SX * z, y * ZM - SY * z, z];
const PT_ = [fix(...w2c(-2.36, 3.25, 1.40)), fix(...w2c(2.36, 3.25, 1.40))], CZ = ZP + 1.1, CX = fix(0, 0, CZ)[0], SEAL = fix(...w2c(0, 0, .53)), PF = 1.12, AX = fix(...w2c(1, 0, .53)).map((v, i) => v - SEAL[i]), AY = fix(...w2c(0, 1, .53)).map((v, i) => v - SEAL[i]); // autel : centre et axes du sol
const MOOD = { matin: { b: 2.1, f: .34, tn: [1.12, 1.02, .84], bm: [2.3, 1.7, .95], ba: .62, h: .75 }, soir: { b: .72, f: .92, tn: [1.18, .90, .68], bm: [2.0, .8, .25], ba: .12, h: 1.05 }, nuit: { b: 1.05, f: .42, tn: [.48, .72, 1.42], bm: [.5, .75, 1.6], ba: .50, h: .85 } };
const M_ = { b: 0, f: 0, r: 1, g: 1, l: 1, br: 1, bg: 1, bb: 1, ba: 0, h: 1 }, G = { lod: 1.2, gl: 0, st: 0, sh: 0, zoom: 0, fl: 0, up: 0 }, H = { y: 0, al: 0, r: 0, sh: 9, gl: 0, s: 1.24, pil: 0 }, FL = [{ k: 0, x: 0 }, { k: 0, x: 0 }], tilt = { x: 0, y: 0, tx: 0, ty: 0 };
const DK = [['Flammes d’Obsidienne', 'Dragon d’Obsidienne', 71, [1.9, 1.0, 2.4]], ['Plumes d’Argent', 'Phénix d’Argent', 64, [.8, 1.5, 2.4]], ['Lune Abyssale', 'Lune Abyssale', 69, [2.4, 1.5, .5]]]; let di = 0, clock = 0, phase = 'load', mood = 'soir', serie = 3;
const depth = on => { if (on) { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); } else { gl.disable(gl.DEPTH_TEST); gl.depthMask(false); } }, halo = (x, y, z, w, h, c, a) => { if (a < .004) return; use(P.halo); f1({ a, t: clock, rn: 0 }); gl.uniform3fv(cur.A, c); quad([x, y, z], [w, 0, 0], [0, h, 0]); q4(); }, beam = (o, X, Y, A_, H_, a) => { if (a < .004) return; use(P.beam); f1({ t: clock, a }); gl.uniform3fv(cur.A, A_); gl.uniform3fv(cur.H, H_); quad(o, X, Y); q4(); };
function frame(dt) {
  size(); clock += dt; const c = clock, m1 = still ? 0 : 1, fk = .92 + .1 * Math.sin(c * 7.3) * Math.sin(c * 3.1) + .06 * Math.sin(c * 17.7), lit = (FL[0].k + FL[1].k) / 2, hot = (FL[0].x + FL[1].x) / 2; tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 4); tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 4); const dx = (tilt.x + Math.sin(c * .23) * .35) * m1, dy = (tilt.y + Math.sin(c * .17) * .3) * m1;
  np = 0; for (let i = live.length; i--;) { const p = live[i]; p.t += dt; if (p.t > p.L) { live.splice(i, 1); continue; } const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.vz *= d; p.x += (p.vx + Math.sin(c * 3 + p.L * 90) * .06) * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  to(R.m); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  use(P.bg); bindT([['b', T.base], ['f', T.fire], ['g', T.glow]]); gl.uniform2f(cur.k, M_.b, fk * M_.f * (lit * (.8 + G.st * .35) + hot * .5)); gl.uniform3fv(cur.tn, [M_.r, M_.g, M_.l]); gl.uniform3fv(cur.G, [1.5, .95, .40].map(v => v * (G.gl * (.85 + .15 * Math.sin(c * 1.3)) + G.up * 1.6) * .5)); gl.uniform2f(cur.of, OX - dx * .008, OY + dy * .006); f1({ t: m1 ? c : 1, lod: G.lod }); q4();
  // rayon venu d'en haut : soleil le matin, lune la nuit
  for (const [x, w, a] of [[-1.9, .55, 1], [-1.15, .34, .7], [-2.7, .3, .55]]) beam([CX + x * .62 - .1, .25, ZP + .1], [w, .10, 0], [.95, -1.75, 0], [M_.br, M_.bg, M_.bb].map(v => v * .55), [M_.br, M_.bg, M_.bb].map(v => v * .18), M_.ba * a * (.85 + .15 * Math.sin(c * .4 + x)));
  PT_.forEach((o, i) => { const f = FL[i], px = o[0] - dx * -.02, z = M_.h * (.72 + G.st * .34 + f.x * .55) * ss(0, 1, f.k); if (f.k < .01) return; halo(px, o[1] + .3, o[2] + .02, 1.1 * z + .5, 1.0 * z + .5, [1.5, .55, .10], .10 * f.k * fk); for (const [dx_, w, h, n] of FIRE) { use(P.flame); const hh = h * z * 1.45; f1({ t: m1 ? c * (.95 + n * .05) + i * 5 + n * 3 : 1, s: i * 1.7 + n * .9, a: (.62 + .12 * fk) * f.k }); quad([px + dx_ * 1.35, o[1] + hh * .80, o[2]], [w * 1.95 * (.85 + z * .15), 0, 0], [0, hh, 0]); q4(); }
    if (m1 && Math.random() < dt * (3 + G.st * 9 + f.x * 60) * f.k) spawn({ x: px + (Math.random() - .5) * .25, y: o[1] + .2, z: o[2] + .05, vx: (Math.random() - .5) * .25, vy: .5 + Math.random() * .7, vz: 0, L: 1 + Math.random() * 1.6, t: 0, s: 4 + Math.random() * 5, c: [3, 1.25, .25], a: .9, g: .12, dr: .5 }); });
  // poussière d'or : lente, elle s'écarte quand on incline
  if (m1) for (let i = 0; i < 90; i++) { const l = 9 + h1(i) * 9, f = (c / l + h1(i + 50)) % 1, zz = ZP - .6 + h1(i + 77) * 3.1, d = (zz - ZP + .6) / 3.1; put(CX + (h1(i + 9) * 2 - 1) * 3.6 + Math.sin(c * .3 + i) * .18 + dx * d * .22, -1.5 + f * 3, zz, (3 + h1(i + 3) * 6) * (1 + d * .6), 1.5 * (.5 + M_.br * .3), .78 * (.55 + M_.bg * .35), .25 * (.6 + M_.bb), Math.sin(f * Math.PI) * (.26 + G.st * .12)); }
  // sceau au sol, colonne de lumière, carte
  const D = DK[di][3], hy = -.02 + H.y + Math.sin(c * 1.1) * .035 * m1, br = .9 + .1 * Math.sin(c * 1.7); if (H.pil > .003) { for (let i = 0; i < 2; i++) { use(P.ring); f1({ s: .82 - i * .27, a: H.pil * (.17 - i * .05) * br, rn: 0 }); gl.uniform3fv(cur.A, i ? D : [2.4, 1.4, .45]); const a = c * (i ? -.35 : .25) * m1, r_ = 1.72, ca = Math.cos(a) * r_, sa = Math.sin(a) * r_; quad(SEAL, AX.map((v, k) => v * ca + AY[k] * sa), AX.map((v, k) => AY[k] * ca - v * sa)); q4(); } beam([SEAL[0], SEAL[1] + 1.95, SEAL[2]], [1.35, 0, 0], [0, 1.95, 0], D.map(v => v * .55), [1.6, 1.1, .6], H.pil * .20 * br); }
  if (H.al > .01) { const h = HALF * H.s; use(P.shadow); f1({ a: .55 * H.al * (1 - H.y * .5) }); quad(SEAL, AX.map(v => v * .9), AY.map(v => v * .35)); q4(); halo(CX, hy, ZP + 1, h * RT * 2.1, h * 1.75, D, (.085 + H.gl * .4 + G.st * .05) * H.al * br); const ry = H.r - .10 + dx * .28 + Math.sin(c * .7) * .13 * m1; depth(true); drawCardAt({ x: CX, y: hy, z: ZP + 1.1, s: H.s, M: rot(dy * .12, ry, 0), t: T.cards[di], fin: DK[di][4], al: H.al, sh: H.sh, gl: H.gl, gc: D, lit: 1 }); depth(false); H.w = [CX, hy, ZP + 1.1]; if (TEST) { const M = rot(dy * .12, ry, 0), B = window.__b || (window.__b = [9, -9, 9, -9]); for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = proj(add(H.w, mv(M, [a * h * RT, b * h, 0]))); B[0] = Math.min(B[0], q[0]); B[1] = Math.max(B[1], q[0]); B[2] = Math.min(B[2], q[1]); B[3] = Math.max(B[3], q[1]); } }
    if (m1) for (let i = 0; i < 22; i++) { const f = (c / (2.6 + h1(i) * 2) + h1(i + 30)) % 1, a = i * 2.4 + c * .6; put(CX + Math.cos(a) * .72, -.95 + f * 1.9, ZP + 1 + Math.sin(a) * .4, 3 + h1(i + 5) * 5, D[0], D[1], D[2], Math.sin(f * Math.PI) * .5 * H.pil); } }
  for (const p of live) { const f = p.t / p.L; put(p.x, p.y, p.z, p.s * (1 - f * .6), p.c[0], p.c[1], p.c[2], p.a * (1 - f) * ss(0, .06, f)); } drawPts();
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.m.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.s.f); gl.blitFramebuffer(0, 0, R.s.w, R.s.h, 0, 0, R.s.w, R.s.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.disable(gl.BLEND); const pass = (p, s, d, x, y, th) => { to(d); use(p); bindT([['m', s.t]]); gl.uniform2f(cur.px, x, y); if (cur.th) gl.uniform1f(cur.th, th || 0); q4(); };
  pass(P.down, R.s, R.a, 1 / W, AR / W, 1.1); for (let i = 0; i < 2; i++) { pass(P.blur, R.a, R.a2, (1 + i) / R.a.w, 0); pass(P.blur, R.a2, R.a, 0, (1 + i) / R.a.h); }
  pass(P.down, R.a, R.b, 1 / R.a.w, 1 / R.a.h); for (let i = 0; i < 2; i++) { pass(P.blur, R.b, R.b2, (1 + i) / R.b.w, 0); pass(P.blur, R.b2, R.b, 0, (1 + i) / R.b.h); }
  const sh = G.sh * .010 * m1; to(null); use(P.fin); bindT([['m', R.s.t], ['b1', R.a.t], ['b2', R.b.t], ['bd', R.a.t]]); gl.uniform4f(cur.cam, Math.sin(c * 71) * sh, Math.cos(c * 93) * sh, 1 + G.zoom * m1, 0); gl.uniform2f(cur.c, .5 + F * CX / -(ZP + 1.1) / 2, .5); gl.uniform3fv(cur.fc, [1.4, 1.1, .7]); f1({ rb_: 0, fl: G.fl * G.fl * (still ? .05 : .3), t: c % 7, op: 0, bz2: 1 }); q4();
}
// ---- sons
let ac, snd = {}; async function audio() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); await Promise.all(Object.keys(A.snd).map(async k => { snd[k] = await ac.decodeAudioData(bin(A.snd[k])); })); } else await ac.resume(); } catch {} }
const sfx = (k, v = .5, r = 1) => { if (!ac || !snd[k]) return; const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = snd[k]; n.playbackRate.value = r; g.gain.value = v; n.connect(g).connect(ac.destination); n.start(); }, buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };

function whoosh(v = .3) { if (!ac) return; const L = .8, n = ac.createBuffer(1, ac.sampleRate * L, ac.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; b = b * .97 + (Math.random() * 2 - 1) * .2; d[i] = b * Math.sin(Math.PI * Math.sqrt(t)) * 1.6; } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = n; g.gain.value = v; s.connect(g).connect(ac.destination); s.start(); } // flamme qui monte
// ---- interface
const UI = $('#ui'), TO = $('#to'), toast = m => { TO.textContent = m; gsap.killTweensOf(TO); gsap.fromTo(TO, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .25 }); gsap.to(TO, { opacity: 0, delay: 2, duration: .3 }); }, say = m => { $('#msg').textContent = m; };
const fit = () => { UI.style.transform = `scale(${$('.in').offsetWidth / 844})`; };
function setMood(k, d = 1.6) { mood = k; const m = MOOD[k]; gsap.to(M_, { b: m.b, f: m.f, r: m.tn[0], g: m.tn[1], l: m.tn[2], br: m.bm[0], bg: m.bm[1], bb: m.bm[2], ba: m.ba, h: m.h, duration: d, ease: 'power2.inOut', overwrite: true }); $('#hel').textContent = k === 'matin' ? 'Bonjour,' : k === 'soir' ? 'Bonsoir,' : 'Bonne nuit,'; press(); }
function setSerie(n, d = 1.2) { const up = n > serie; serie = n; gsap.to(G, { st: n === 0 ? 0 : n === 3 ? .6 : 1.25, gl: n > 6 ? .85 : 0, duration: d, ease: 'power2.inOut' }); $('#sub').textContent = `68 % de victoires · ${n ? 'série de ' + n : 'pas de série en cours'}`; if (up && phase === 'home') { flare(0, .7); flare(1, .7); } press(); }
const press = () => document.querySelectorAll('[data-m],[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m ? b.dataset.m === mood : +b.dataset.s === serie));
function flare(i, k = 1) { const f = FL[i], o = PT_[i]; whoosh(.28 * k); buzz(12); gsap.killTweensOf(f, 'x'); gsap.timeline().to(f, { x: k, duration: .16, ease: 'power2.out' }).to(f, { x: 0, duration: 1.1, ease: 'power2.inOut' }); burst(o[0], o[1] + .25, o[2] + .05, 46 * k | 0, [3.2, 1.3, .25], .9, { w: .1, h: .05, up: 1 }); }
function label() { $('#dk b').textContent = DK[di][0]; $('#dk span').textContent = `Deck favori, ${DK[di][2]} % de victoires`; }
let tl; function intro() { if (tl) tl.kill(); gsap.killTweensOf([H, FL[0], FL[1], G]); phase = 'busy'; Object.assign(H, { y: -.62, al: 0, r: -Math.PI * 2, sh: 9, gl: 0, pil: 0, s: .25 }); FL.forEach(f => { f.k = 0; f.x = 0; }); Object.assign(G, { zoom: 0, fl: 0, up: 0 }); Object.assign(M_, { b: .12, f: 0, ba: 0 }); setSerie(serie, .01); const m = MOOD[mood], e = '#ui .m'; gsap.set(e, { autoAlpha: 0 });
  tl = gsap.timeline({ onComplete() { phase = 'home'; } }); if (still) tl.timeScale(8); const ig = i => { whoosh(.3); const o = PT_[i]; burst(o[0], o[1] + .15, o[2] + .05, 40, [3.2, 1.3, .25], .9, { w: .1, h: .05, up: 1 }); };
  tl.call(ig, [0], .1).to(FL[0], { k: 1, x: .5, duration: .35 }, .1).to(FL[0], { x: 0, duration: .8 }, .45).call(ig, [1], .4).to(FL[1], { k: 1, x: .5, duration: .35 }, .4).to(FL[1], { x: 0, duration: .8 }, .75).call(() => setMood(mood, 1.3), null, .3).to(H, { pil: 1, duration: .6 }, .7).call(() => sfx('card_reveal', .45), null, .85).to(H, { al: 1, duration: .25 }, .85).to(H, { y: 0, s: 1.24, duration: 1.15, ease: 'power3.out' }, .85).to(H, { r: 0, duration: 1.35, ease: 'power3.out' }, .85).fromTo(H, { gl: 1.2 }, { gl: 0, duration: 1, immediateRender: false }, 1.1).fromTo(H, { sh: -1.7 }, { sh: 1.9, duration: .9, immediateRender: false }, 1.7).set(H, { sh: 9 }, 2.62).fromTo('#nav.m', { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: .45, ease: 'power3.out' }, .5).fromTo('#ui .m:not(#nav)', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .45, stagger: .055, ease: 'power3.out' }, .75); }
// lancer un duel : les flammes montent, la carte tourne, la caméra plonge vers le cercle
function duel() { if (phase !== 'home') return; phase = 'busy'; sfx('duel_start', .5); flare(0, 1.3); flare(1, 1.3); const t = gsap.timeline({ onComplete() { phase = 'home'; } }); if (still) t.timeScale(5); t.to('#ui .m', { autoAlpha: 0, duration: .22 }, 0).to(H, { r: Math.PI * 2, duration: .9, ease: 'power2.inOut' }, 0).to(H, { gl: 1.1, duration: .5 }, .25).to(G, { up: 1, duration: .6, ease: 'power2.in' }, .15).to(G, { zoom: .55, duration: .85, ease: 'power3.in' }, .15).to(H, { al: 0, duration: .22 }, .72).to(G, { fl: 1, duration: .16 }, .84).set(H, { r: 0, gl: 0 }, 1.02).set(G, { zoom: 0, up: 0 }, 1.02).call(() => toast('Dans Versus : ici s’ouvre le choix du duel'), null, 1.05).to(G, { fl: 0, duration: .5 }, 1.05).to(H, { al: 1, duration: .4 }, 1.2).to('#ui .m', { autoAlpha: 1, duration: .35 }, 1.25); }
function nextDeck() { if (phase !== 'home') return; phase = 'busy'; sfx('card_draw', .5); buzz(8); const t = gsap.timeline({ onComplete() { phase = 'home'; } }); if (still) t.timeScale(5); t.to(H, { r: Math.PI, duration: .42, ease: 'power2.in' }, 0).to('#dk', { autoAlpha: 0, duration: .2 }, 0).call(() => { di = (di + 1) % DK.length; label(); }, null, .43).to(H, { r: Math.PI * 2, duration: .6, ease: 'power2.out' }, .45).fromTo(H, { gl: .9 }, { gl: 0, duration: .8, immediateRender: false }, .45).set(H, { r: 0 }, 1.06).to('#dk', { autoAlpha: 1, duration: .25 }, .7).fromTo(H, { sh: -1.7 }, { sh: 1.9, duration: .7, immediateRender: false }, .9).set(H, { sh: 9 }, 1.62); }
const act = { duel, next: nextDeck, replay: intro, big() { const b = stage.classList.toggle('big'); document.body.style.overflow = b ? 'hidden' : ''; fit(); setTimeout(fit, 80); }, resx() { gsap.to('#res', { autoAlpha: 0, duration: .25 }); toast('Duel annulé'); }, go: b => { sfx('ui_select', .4); toast('Dans Versus : ' + b.dataset.t); } };
// ---- gestes : tourner la carte, toucher une flamme, incliner la salle
const at = e => { const r = $('.in').getBoundingClientRect(), ro = stage.classList.contains('big') && innerHeight > innerWidth; return ro ? [(e.clientY - r.top) / r.height, (e.clientX - r.left) / r.width] : [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; }, onCard = p => { if (!H.w) return false; const q = proj(H.w), k = F * H.s * HALF / -H.w[2]; return Math.abs(p[0] - q[0]) < k * RT * 1.15 && Math.abs(p[1] - q[1]) < k * AR * 1.05; };
let dn = null; stage.addEventListener('pointerdown', e => { audio(); if (e.target.closest('button')) return; const p = at(e); dn = { p, l: p[0], v: 0, m: 0, t: performance.now(), card: phase === 'home' && onCard(p), r: H.r }; if (dn.card) gsap.killTweensOf(H, 'r'); try { stage.setPointerCapture(e.pointerId); } catch {} });
stage.addEventListener('pointermove', e => { const p = at(e); if (dn ? !dn.card : e.pointerType === 'mouse') { tilt.tx = cl(p[0] * 2 - 1, -1, 1); tilt.ty = cl(1 - p[1] * 2, -1, 1); } if (!dn) return; dn.m = Math.max(dn.m, Math.hypot(p[0] - dn.p[0], p[1] - dn.p[1])); if (dn.card) { const n = performance.now(); dn.v = dn.v * .5 + (p[0] - dn.l) / Math.max(8, n - dn.t) * .5; dn.l = p[0]; dn.t = n; H.r = dn.r + (p[0] - dn.p[0]) * 11; } });
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, e => { if (!dn) return; const d = dn; dn = null; if (e.pointerType !== 'mouse') tilt.tx = tilt.ty = 0; if (d.card) { if (d.m < .02 && n === 'pointerup') return act.go({ dataset: { t: 'ton deck favori s’ouvre' } }); const T2 = Math.PI * 2, to = Math.round((H.r + cl(d.v * 2600, -8, 8)) / T2) * T2; gsap.to(H, { r: to, duration: .9 + Math.min(1, Math.abs(to - H.r) / 8), ease: 'power3.out', onComplete() { H.r = 0; } }); return; } if (d.m > .03 || phase !== 'home' || n === 'pointercancel') return; const i = PT_.findIndex(o => { const q = proj([o[0], o[1] + .15, o[2]]); return Math.abs(d.p[0] - q[0]) < .06 && Math.abs(d.p[1] - q[1]) < .2; }); if (i >= 0) flare(i); });
document.addEventListener('click', e => { if (phase === 'load') return; const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { sfx('ui_tab', .35); return setMood(b.dataset.m); } if (b.dataset.s) { sfx('ui_tab', .35); return setSerie(+b.dataset.s); } act[b.dataset.a]?.(b); }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && stage.classList.contains('big')) act.big(); });
let seen = true, raf = 0, last = 0; const loop = now => { raf = 0; if (!seen || document.hidden || phase === 'load') { last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; frame(dt); raf = requestAnimationFrame(loop); }, kick = () => { if (!raf && !TEST) raf = requestAnimationFrame(loop); };
new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (seen) kick(); }).observe(stage); document.addEventListener('visibilitychange', kick); addEventListener('resize', () => { fit(); kick(); }); cv.addEventListener('webglcontextlost', () => { phase = 'load'; say('L’affichage 3D s’est arrêté : recharge la page.'); });
const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
(async () => { await Promise.all([document.fonts.load('32px VCinzel'), document.fonts.load('18px VInter')]); for (const k of ['base', 'fire', 'glow']) T[k] = tex(await img(A[k]), 1); for (const k in A) if (k.startsWith('e_')) EM[k.slice(2)] = await img(A[k]); T.back = tex(ART.back(), 1); T.cards = DK.map(d => { const c = C.find(x => x.n === d[1]); d[4] = c.r; return tex(art(c), 1); });
  const SW = '<svg width="30" height="30" viewBox="0 0 24 24" style="stroke:#2a1a06;stroke-width:1.9"><path d="M3.5 3.5 L15 15 M13 17 L17 13 M15.5 15.5 L19.5 19.5"/><circle cx="20.4" cy="20.4" r="1.3"/><path d="M20.5 3.5 L9 15 M7 13 L11 17 M8.5 15.5 L4.5 19.5"/><circle cx="3.6" cy="20.4" r="1.3"/></svg>'; $('#nav').innerHTML = [['home', 'Accueil'], ['decks', 'Decks'], ['palm', 'Palmarès'], ['social', 'Social'], ['coll', 'Collection'], ['stats', 'Stats']].map(([k, l], i) => (i === 3 ? `<button class="med" data-a="duel" aria-label="Nouveau duel">${SW}</button>` : '') + `<button ${i ? `data-a="go" data-t="l’onglet ${l}"` : 'class="on" aria-current="page"'}><img src="${A['nav_' + k]}" alt="">${l}</button>`).join(''); $('#av').src = A.av1; document.querySelectorAll('.sw').forEach(x => { x.innerHTML = SW.replace(/30/g, '22'); });
  fit(); const h = new Date().getHours(); mood = h < 6 || h >= 22 ? 'nuit' : h < 17 ? 'matin' : 'soir'; label(); press(); window.Q = { act, H, G, FL, M_, setMood, setSerie, flare, PT_, proj, get phase() { return phase; }, get di() { return di; }, get mood() { return mood; }, get serie() { return serie; } };
  phase = 'busy'; if (TEST) { gsap.ticker.remove(gsap.updateRoot); let t = 0; window.__step = (n, dt = 1 / 60) => { const m = window.__m || 5; for (let i = 0; i < n; i++) { t += dt; gsap.updateRoot(t); if (i % m === m - 1 || i === n - 1) frame(i === n - 1 && n % m ? dt * (n % m) : dt * m); } }; }
  say('Fais tourner la carte, touche les flammes.'); intro(); kick(); window.__ok = 1;
})().catch(e => { say('Impossible de charger l’aperçu : ' + e.message); window.__err = e.stack; });
}
