// Aperçu Versus : ouverture d'un booster en 3D. Sachet = maillage gonflé (simulation de tissu Blender) + plis en carte de normales ; décor Blender en 3 lumières ; mouvements GSAP.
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
  bg: prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D b,f,g;uniform vec3 G;uniform vec2 k,of;uniform float t,lod;vec3 d(sampler2D s,vec2 q){return pow(texture(s,vec2(q.x,1.-q.y),lod).rgb,vec3(2.4))*4.;}
    void main(){vec2 q=(v-.5)*.965+.5+of;vec3 z=(d(b,q)*k.x+d(f,q)*k.y+d(g,q)*G);vec2 w=v*vec2(${AR.toFixed(3)},1.);float n=fb(w*1.7+vec2(t*.03,-t*.02)+fb(w*2.6-t*.025)*.9);z+=vec3(.075,.050,.022)*smoothstep(.42,.9,n)*(1.-smoothstep(.0,.75,v.y))*k.x;o=vec4(z,1.);}`),
  flame: prog(QUAD, NOISE + `in vec2 v;out vec4 o;uniform float t,s,a;void main(){float y=v.y*.5+.5,x=v.x;
    x+=(ns(vec2(y*2.2-t*1.5,s))-.5)*.75*y;float n=fb(vec2(x*2.4+s*9.,y*2.1-t*1.9)),n2=fb(vec2(x*5.+s*3.,y*4.-t*3.1));
    float w=mix(.80,.06,pow(y,.8))*smoothstep(-.02,.12,y+.1*(1.-x*x));float e=1.-abs(x)/w;float g=e*.9+(n-.5)*1.9+(n2-.5)*.7-y*.45;
    float i=smoothstep(.0,.9,g)*smoothstep(0.,.26,y+.10*(ns(vec2(x*5.+s*7.,t*2.))-.5))*(1.-smoothstep(.72,1.,y));
    vec3 c=mix(vec3(.9,.09,.005),vec3(2.6,.72,.07),smoothstep(.05,.5,i));c=mix(c,vec3(4.6,2.5,.75),smoothstep(.5,1.,i));
    float hl=exp(-dot(vec2(v.x*1.5,(y-.3)*2.4),vec2(v.x*1.5,(y-.3)*2.4))*2.6)*(1.-smoothstep(.6,1.,length(v)));o=vec4((c*i*.8+vec3(.22,.06,.01)*hl)*a,i*.75);}`),
  // sachet : p = avancée de la déchirure (0-1), op = ouverture de la bouche, part 0 = corps, 1 = bande arrachée
  foil: prog(PJ + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec2 c;uniform mat3 M;uniform vec3 O;uniform float s,p,op,side,part,vt,br;out vec2 u;out vec3 n,tx,w;
    void main(){u=c;vec3 q=a;n=b;float t=(q.x/.5)*.5+.5;q.z*=br;
      if(part<.5){float k=exp(-max(0.,vt-c.y)*6.5)*(1.-pow(abs(2.*c.x-1.),2.4))*op*smoothstep(0.,.22,p*1.25-c.x);q.z+=k*.13;n=normalize(n+vec3(0.,k*.9,0.));}
      q.z*=side;n.z*=side;tx=vec3(1.,0.,0.);
      if(part>.5){float xp=(p*1.06-.53),d=max(0.,xp-q.x),K=2.7,m=2.5/K,e=min(d,m),an=e*K,ex=d-e;float z0=q.z;if(d>0.){q.x=xp-sin(an)/K-cos(an)*ex+z0*sin(an);q.z=(1.-cos(an))/K+sin(an)*ex+z0*cos(an);q.y+=d*d*.22;n=vec3(n.x*cos(an)+n.z*sin(an),n.y,-n.x*sin(an)+n.z*cos(an));tx=vec3(cos(an),0.,-sin(an));}}
      n=M*n;tx=M*tx;w=M*(q*s)+O;gl_Position=pj(w);}`,
    NOISE + ENV + `in vec2 u;in vec3 n,tx,w;out vec4 o;uniform sampler2D art,nm;uniform float side,part,vt,p,al,lit,L,t,rim;uniform vec3 LC;
    void main(){float j=(ns(vec2(u.x*34.,3.))-.5)*.013+(ns(vec2(u.x*120.,9.))-.5)*.007+(ns(vec2(u.x*6.,1.))-.5)*.010,e=u.y-vt-j,cut=p*1.06-.03;if(part<.5?e>0.:e<0.)discard;
      // bords soudés crantés
      float zz=abs(fract(u.x*44.)-.5)*.010;if(u.y>1.-zz||u.y<zz)discard;
      vec3 V=normalize(-w),N=normalize(n);float F=dot(N,V)>0.?1.:-1.;vec2 uv=side>0.?u:vec2(1.-u.x,u.y);vec3 m=texture(nm,vec2(u.x,1.-u.y)).xyz*2.-1.;m.y*=1.;m.x*=1.;
      vec3 Tx=normalize(tx-N*dot(N,tx)),By=normalize(cross(N,Tx))*side;N=normalize(N*m.z+(Tx*m.x+By*m.y)*1.15);N*=F;
      vec3 r=reflect(-V,N),E=env(r,0.);float fr=pow(1.-max(dot(N,V),0.),4.);vec3 c;if(abs(u.y-.5)>.45)E=mix(E,vec3(.24,.18,.13)*(.7+.6*N.y),.6);
      if(F>0.){vec3 a=pow(texture(art,vec2(uv.x,1.-uv.y)).rgb,vec3(2.2));float g=smoothstep(.02,.20,a.r-a.b);float dif=.28+.72*max(dot(N,normalize(vec3(-.4,.6,.75))),0.);
        c=a*dif*mix(.75,.42,g)+E*mix(vec3(.17,.15,.17),a*1.9+vec3(.10,.07,.03),g)+E*fr*.8;c+=rb(dot(r.xy,vec2(1.3,.9))+u.y*1.2)*.035*(1.-g)*(.3+E.r);}
      else c=vec3(.62,.58,.54)*(E*.55+.10);
      float ed=1.-smoothstep(0.,.0065,abs(e));if(u.x<cut)c=mix(c,vec3(.9,.86,.8)*(.35+E*.6),ed*.85);
      c*=lit*mix(.30,1.,smoothstep(0.,.022,min(u.x,1.-u.x)));float ins=F<0.?1.:0.;c+=LC*L*(ins*1.2*exp(-abs(e)*5.)+exp(-abs(e)*42.)*.40*step(u.x,cut)+.010);c+=LC*rim*(fr*1.5+.05);o=vec4(c*al,al);}`),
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
  fin: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m,b1,b2;uniform vec4 cam;uniform vec2 c;uniform vec3 fc;uniform float rb_,fl,t;vec3 ac(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 u=(v-.5)*vec2(${AR},1.);float cs=cos(cam.w),sn=sin(cam.w);u=mat2(cs,-sn,sn,cs)*u;vec2 q=clamp(u/vec2(${AR},1.)/cam.z+.5+cam.xy,.001,.999);vec3 z=vec3(0.);if(rb_<.002)z=texture(m,q).rgb;else{for(int i=0;i<10;i++){float k=(float(i)+fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5))/10.;vec2 d=(c-q)*rb_*k;z+=vec3(texture(m,q+d*1.12).r,texture(m,q+d).g,texture(m,q+d*.88).b);}z/=10.;}
    z+=texture(b1,q).rgb*.22+texture(b2,q).rgb*.22+fl*fc;vec2 e=v-.5;z*=1.-dot(e,e)*.7;z=pow(ac(z*1.08),vec3(1./2.2));z+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5)-.5)/180.;o=vec4(z,1.);}`)
};
// ---- géométrie
const vao0 = gl.createVertexArray(), vaoP = gl.createVertexArray(), NP = 2400, buf = new Float32Array(NP * 8), vb = gl.createBuffer();
gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
const K = A.mesh, vaoM = gl.createVertexArray(), nIdx = (K.nx - 1) * (K.ny - 1) * 6;
{ const n = K.nx * K.ny, d = new Float32Array(n * 8), ix = new Uint16Array(nIdx); let q = 0;
  for (let i = 0; i < n; i++) d.set([K.p[i * 3] / 2e4, K.p[i * 3 + 1] / 2e4, K.p[i * 3 + 2] / 2e4, K.n[i * 3] / 100, K.n[i * 3 + 1] / 100, K.n[i * 3 + 2] / 100, i % K.nx / (K.nx - 1), (i / K.nx | 0) / (K.ny - 1)], i * 8);
  for (let j = 0; j < K.ny - 1; j++) for (let i = 0; i < K.nx - 1; i++) { const a = j * K.nx + i; ix.set([a, a + 1, a + K.nx, a + 1, a + K.nx + 1, a + K.nx], q); q += 6; }
  gl.bindVertexArray(vaoM); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); for (const [l, k, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 32, o); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); }
const PH = K.p[(K.nx * K.ny - 1) * 3 + 1] / 2e4 * 2, VT = .905; // hauteur du sachet (largeur 1), ligne de déchirure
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
// ---- état de la scène
const G = { dim: 0, lod: 0, zoom: 0, sh: 0, fl: 0, fc: [1.4, 1.1, .7], glow: 0, gc: [1, .7, .35], rayA: 0, rayC: null, ringS: 0, ringA: 0, ringP: [0, 0, ZP], beam: 0, dark: 0 };
const pk = { on: 0, x: 0, y: 0, z: ZP, rx: 0, ry: 0, rz: 0, s: 1.14, p: 0, op: 0, L: 0, al: 1, rim: 0, sx: 0, sy: 0, sz: 0, srx: 0, srz: 0, sal: 1, rise: 0, br: 1 };
const HALF = .53, RT = .69; // demi-hauteur d'une carte, largeur / hauteur
let cards = [], phase = 'load', focus = null, clock = 0;
const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
// couleurs par finition : 0 commune, 1 rare, 2 super, 3 ultra, 4 secret, 5 très rare
const TIER = [null,
  { l: 'Rare', gc: [1.5, 1.6, 1.8] }, { l: 'Super Rare', gc: [2.4, 1.5, .6], A: [1.5, .7, .16], B: [2, 1.2, .5], H: [1, .6, .2] }, { l: 'Ultra Rare', gc: [2.9, 1.7, .5], A: [1.8, .8, .14], B: [2.6, 1.6, .5], H: [1.3, .8, .25] },
  { l: 'Secret Rare', gc: [1.9, 2.1, 2.7], A: [.8, 1, 1.7], B: [2, 2.2, 2.6], H: [.8, .9, 1.3] }, { l: 'Starlight Rare', gc: [2.4, 1.9, 3], A: [1.2, .6, 1.8], B: [2.4, 2, 2.6], H: [1.2, 1, 1.4], rn: 1 }];
// ---- particules
let np = 0; const put = (x, y, z, s, r, g, b, a) => { if (np < NP && a > .003 && z < -.6) { buf.set([x, y, z, s, r, g, b, a], np * 8); np++; } };
const live = []; const spawn = o => { if (live.length < 1500) live.push({ t: 0, L: 1, g: -.9, dr: 1.6, s: 16, a: 1, ...o }); };
const hue = h => [0, .33, .67].map(k => 1.7 + 1.7 * Math.cos(6.283 * (h + k)));
function burst(x, y, z, n, col, v = 1.6, o = {}) { if (still) n = n / 5 | 0; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.pow(Math.random(), .6) * v, c = col === 'rb' ? hue(Math.random()) : col; spawn({ x: x + Math.cos(a) * (o.w || 0), y: y + Math.sin(a) * (o.h || 0), z, vx: Math.cos(a) * e, vy: Math.sin(a) * e + (o.up || 0), vz: (Math.random() - .3) * v * .8, L: .5 + Math.random() * (o.L || .9), s: 7 + 20 * Math.random() ** 3, c, ...o.p }); } }
// ---- dessin d'une carte (épaisse)
function drawCardAt(c, dt) {
  const M = c.M || rot(c.rx + (c.sway || 0) * .5, c.ry + (c.sway || 0), c.rz), h = HALF * c.s, X = mv(M, [h * RT, 0, 0]), Y = mv(M, [0, h, 0]), N = mv(M, [0, 0, 1]), o = [c.x, c.y, c.z], front = N[0] * -o[0] + N[1] * -o[1] + N[2] * -o[2] > 0; // le côté dos ou face est décidé par la vue
  const tk = .0095 * c.s, up = front ? 1 : -1;
  use(P.card); f1({ lit: (c.lit ?? 1) * .82, al: c.al ?? 1, t: clock, gl: 0, sh: 9, flip: 0, fin: 0, edge: 1 }); gl.uniform3fv(cur.gc, [1, 1, 1]); gl.uniform3fv(cur.N, [0, 0, 1]); bindT([['m', T.back]]);
  const e = N.map(v => v * tk); for (const [a, b, k] of [[X, Y, 1], [X, Y, -1], [Y, X, 1], [Y, X, -1]]) { quad(o.map((v, i) => v + a[i] * k * .985), b.map(v => v * .955), e); q4(); }
  const oo = o.map((v, i) => v + e[i] * up), face = front ? c.t : T.back; bindT([['m', face]]); f1({ edge: 0, flip: front ? 0 : 1, fin: front ? c.fin : 0, gl: c.gl || 0, sh: front || c.bsh ? c.sh ?? 9 : 9 }); gl.uniform3fv(cur.gc, c.gc || [1.6, 1.2, .8]); gl.uniform3fv(cur.N, N.map(v => v * up)); quad(oo, X, Y); q4();
}
function shadowOf(c) { const h = HALF * c.s * 1.42; use(P.shadow); f1({ a: .55 * (c.al ?? 1) }); quad([c.x + .05, c.y - .10, c.z - .12], [h * RT * Math.max(.25, Math.abs(Math.cos(c.ry))), 0, 0], [0, h, 0]); q4(); }
function haloOf(c, a, rn, A_) { use(P.halo); f1({ a, t: clock, rn }); gl.uniform3fv(cur.A, A_); const h = HALF * c.s * 1.75; quad([c.x, c.y, c.z - .05], [h * RT * 1.18 * Math.max(.35, Math.abs(Math.cos(c.ry))), 0, 0], [0, h, 0]); q4(); }
// ---- sachet
function foil(part, side, M, O) { use(P.foil); gl.bindVertexArray(vaoM); bindT([['art', side > 0 ? T.pack : T.packB], ['nm', T.nrm]]); gl.uniformMatrix3fv(cur.M, false, M); gl.uniform3fv(cur.O, O); f1({ s: pk.s, p: pk.p, op: pk.op, side, part, vt: VT, br: pk.br, al: part ? pk.sal * pk.al : pk.al, lit: 1.22, L: pk.L, t: clock, rim: pk.rim }); gl.uniform3fv(cur.LC, G.gc); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0); }
const depth = on => { if (on) { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); } else { gl.disable(gl.DEPTH_TEST); gl.depthMask(false); } };
let packM = rot(0, 0, 0), packO = [0, 0, ZP];
function packPose() { const fl = still ? 0 : 1, b = phase === 'ready' ? 1 : .4; packM = rot(pk.rx + tilt.y * .22 + Math.sin(clock * 1.1) * .03 * b * fl, pk.ry + tilt.x * .38 + Math.sin(clock * .8) * .07 * b * fl, pk.rz + Math.sin(clock * .6) * .012 * b * fl); packO = [pk.x, pk.y + Math.sin(clock * 1.4) * .022 * b * fl, pk.z]; }
function drawPack() {
  const so = add(packO, [pk.sx, pk.sy, pk.sz]), sM = pk.srx || pk.srz ? mulM(packM, rot(pk.srx, 0, pk.srz)) : packM, inside = pk.p > 0 ? cards.filter(c => c.in) : [];
  depth(true); foil(0, -1, packM, packO); if (!inside.length) { foil(0, 1, packM, packO); if (pk.sal > .01) { if (pk.sy) gl.clear(gl.DEPTH_BUFFER_BIT); foil(1, -1, sM, so); foil(1, 1, sM, so); } depth(false); return; }
  depth(false); if (pk.L > 0) slit(packM, packO, 1);
  depth(true); for (const c of inside) place(c); for (const c of inside) drawCardAt(c);
  depth(true); foil(0, 1, packM, packO); if (pk.sal > .01) { gl.clear(gl.DEPTH_BUFFER_BIT); foil(1, -1, sM, so); foil(1, 1, sM, so); } depth(false);
}
const mulM = (a, b) => [0, 3, 6].flatMap(k => mv(a, b.slice(k, k + 3)));
// carte encore dans le sachet : suit sa pose, monte avec pk.rise
function place(c) { const i = cards.indexOf(c), y = -.04 + pk.rise, l = [0, y, (i - 4) * .0085].map(v => v * pk.s); c.M = mulM(packM, BACKM); [c.x, c.y, c.z] = add(packO, mv(packM, l)); c.s = INS * pk.s; }
const BACKM = rot(0, Math.PI, 0), INS = 1.10 / (2 * HALF);
// lumière qui sort de la bouche du sachet
function slit(M, O, k) { const y = (VT - .5) * PH * pk.s, o = add(O, mv(M, [0, y - .02, 0])), X = mv(M, [.62 * pk.s, 0, 0]), Y = mv(M, [0, .62 * pk.s, 0]); use(P.beam); f1({ t: clock, a: pk.L * k * .8 }); gl.uniform3fv(cur.A, G.gc); gl.uniform3fv(cur.H, [2, 1.8, 1.5]); quad(add(o, Y), X, Y); q4(); }
// ---- décor vivant
const w2c = (() => { const C = [0, -8.4, 3], f = [0, 12.4, -1.25], n = Math.hypot(...f), fy = f[1] / n, fz = f[2] / n; return (x, y, z) => { const b = y - C[1], c = z - C[2]; return [x, -fz * b + fy * c, -(fy * b + fz * c)]; }; })();
const POTS = [w2c(-3.75, .6, 1.42), w2c(3.75, .6, 1.42)], FIRE = [[-.10, .12, .21, 1], [.11, .11, .24, 2], [0, .19, .36, 3], [-.13, .10, .16, 4], [.13, .11, .18, 5]];
const RAYC = [.5, .5];
function frame(dt) {
  size(); clock += dt; const c = clock, fk = .92 + .1 * Math.sin(c * 7.3) * Math.sin(c * 3.1) + .06 * Math.sin(c * 17.7), m1 = still ? 0 : 1;
  tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 6); tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 6); packPose();
  np = 0; for (let i = live.length; i--;) { const p = live[i]; p.t += dt; if (p.t > p.L) { live.splice(i, 1); continue; } const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  to(R.m); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const dim = 1 - G.dim; use(P.bg); bindT([['b', T.base], ['f', T.fire], ['g', T.glow]]); gl.uniform2f(cur.k, dim, fk * (1 - G.dim * .75)); gl.uniform3fv(cur.G, G.gc.map(v => v * G.glow * .55)); gl.uniform2f(cur.of, tilt.x * -.008 * m1, tilt.y * .008 * m1); f1({ t: m1 ? c : 1, lod: G.lod }); q4();
  POTS.forEach((o, i) => { for (const [dx, w, h, n] of FIRE) { use(P.flame); f1({ t: m1 ? c * (.95 + n * .05) + i * 5 + n * 3 : 1, s: i * 1.7 + n * .9, a: (.62 + .12 * fk) * (1 - G.dim * .6) }); quad([o[0] + dx, o[1] + h * .82, o[2]], [w, 0, 0], [0, h, 0]); q4(); } });
  if (m1) { for (let i = 0; i < 90; i++) { const L = 8 + h1(i) * 7, f = (c / L + h1(i + 50)) % 1; put((h1(i + 9) * 2 - 1) * 3.6 + Math.sin(c * .4 + i) * .15, -1.5 + f * 2.9, ZP - .8 + h1(i + 77) * 2.6, 3.5 + h1(i + 3) * 6, 1.3, .75, .28, Math.sin(f * Math.PI) * (.2 + .4 * h1(i + 5)) * (1 - G.dim * .5)); }
    POTS.forEach((o, b) => { for (let i = 0; i < 10; i++) { const s = b * 40 + i, L = 1.4 + h1(s) * 1.5, f = (c / L + h1(s + 7)) % 1; put(o[0] + (h1(s + 1) - .5) * .35 + Math.sin(c * 3 + s) * .1 * f, o[1] + f * 1.5, o[2], 10 * (1 - f * .6), 3, 1, .2, (1 - f) * ss(0, .1, f)); } }); }
  const back = cards.filter(k => !k.in && k !== focus && (k.al ?? 1) > .01);
  if (pk.on) { if (pk.rim > 0) { use(P.halo); f1({ a: pk.rim * .5, t: c, rn: 0 }); gl.uniform3fv(cur.A, G.gc); quad([packO[0], packO[1], packO[2] - .3], [1.15 * pk.s, 0, 0], [0, 1.45 * pk.s, 0]); q4(); } drawPack(); }
  for (const k of back) if (k.sd) shadowOf(k);
  for (const k of back) { const tz = k.tease && !k.up; if (tz || k.halo > .01) haloOf(k, tz ? (.42 + .22 * Math.sin(c * 3.4)) * (k.sd ? 1 : 0) : k.halo, tz || k.fin === 5 ? 1 : 0, (TIER[k.fin] || TIER[1]).gc); }
  back.sort((a, b) => a.z - b.z || a.i - b.i); for (const k of back) { k.M = null; k.sway = k.sd && !still ? Math.sin(c * 1.2 + k.i * 1.3) * .035 + tilt.x * .16 : tilt.x * .16 * (k.sd ? 1 : 0); depth(true); drawCardAt(k); depth(false); }
  for (const p of live) if (!p.top) emit(p);
  drawPts();
  if (focus) { use(P.dark); f1({ a: G.dark }); q4(); const t = TIER[focus.fin]; if (G.rayA > 0 && t && t.A) { use(P.rays); for (const k of ['A', 'B', 'H']) gl.uniform3fv(cur[k], t[k]); const q = proj([focus.x, focus.y, focus.z]); gl.uniform2f(cur.c, q[0], q[1]); f1({ t: c, a: G.rayA * .36, rn: t.rn || 0 }); q4(); } if (G.ringA > .01) ring(); if (focus.halo > .01) haloOf(focus, focus.halo, focus.fin === 5 ? 1 : 0, (t || TIER[1]).gc); focus.M = null; focus.sway = (still ? 0 : Math.sin(c * 1.3) * .05) + tilt.x * .35; np = 0; for (const p of live) if (p.top) emit(p); drawPts(); depth(true); drawCardAt(focus); depth(false); }
  else if (G.ringA > .01) ring();
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.m.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.s.f); gl.blitFramebuffer(0, 0, R.s.w, R.s.h, 0, 0, R.s.w, R.s.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.disable(gl.BLEND); const pass = (p, s, d, x, y, th) => { to(d); use(p); bindT([['m', s.t]]); gl.uniform2f(cur.px, x, y); if (cur.th) gl.uniform1f(cur.th, th || 0); q4(); };
  pass(P.down, R.s, R.a, 1 / W, AR / W, 1.1); for (let i = 0; i < 2; i++) { pass(P.blur, R.a, R.a2, (1 + i) / R.a.w, 0); pass(P.blur, R.a2, R.a, 0, (1 + i) / R.a.h); }
  pass(P.down, R.a, R.b, 1 / R.a.w, 1 / R.a.h); for (let i = 0; i < 2; i++) { pass(P.blur, R.b, R.b2, (1 + i) / R.b.w, 0); pass(P.blur, R.b2, R.b, 0, (1 + i) / R.b.h); }
  const sh = G.sh * .012 * m1; to(null); use(P.fin); bindT([['m', R.s.t], ['b1', R.a.t], ['b2', R.b.t]]); gl.uniform4f(cur.cam, Math.sin(c * 71) * sh, Math.cos(c * 93) * sh, 1 + G.zoom * m1, Math.sin(c * 57) * sh * .4); gl.uniform2f(cur.c, ...RAYC); gl.uniform3fv(cur.fc, G.fc); f1({ rb_: G.fl * .10 * m1, fl: G.fl * G.fl * (still ? .06 : .24), t: c % 7 }); q4();
}
const emit = p => { const f = p.t / p.L; put(p.x, p.y, p.z, p.s * (1 - f * .6), p.c[0], p.c[1], p.c[2], p.a * (1 - f) * ss(0, .06, f)); };
const drawPts = () => { use(P.pt); gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, np * 8)); gl.uniform1f(cur.R, W / 1600 * 5.4); gl.drawArrays(gl.POINTS, 0, np); };
function ring() { use(P.ring); f1({ s: G.ringS, a: G.ringA, rn: G.ringR || 0 }); gl.uniform3fv(cur.A, G.gc); quad(G.ringP, [2.2, 0, 0], [0, 2.2, 0]); q4(); }
// ---- sons : ceux de Versus + un froissement de feuille fabriqué en direct
let ac, snd = {}, on = true;
async function audio() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); await Promise.all(Object.keys(A.snd).map(async k => { const s = atob(A.snd[k]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); snd[k] = await ac.decodeAudioData(b.buffer); })); } else await ac.resume(); } catch {} }
const sfx = (k, v = .8, d = 0, r = 1) => { if (!ac || !snd[k]) return; const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = snd[k]; n.playbackRate.value = r; g.gain.value = v; n.connect(g).connect(ac.destination); n.start(ac.currentTime + d); };
let ripBuf; function rip(dur, v = .5) { if (!ac) return; if (!ripBuf) { ripBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ripBuf.getChannelData(0); let e = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < .004) e = .4 + Math.random() * .6; e *= .9965; d[i] = (Math.random() * 2 - 1) * (.10 + e); } }
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; n.buffer = ripBuf; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(2600, t); f.frequency.linearRampToValueAtTime(5200, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.setValueAtTime(v, t + dur * .8); g.gain.linearRampToValueAtTime(0, t + dur); n.connect(f).connect(g).connect(ac.destination); n.start(t, Math.random() * Math.max(0, 1 - dur), dur); }
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
// ---- déroulé
const say = m => { $('#msg').textContent = m; }, ui = h => { $('#ui').innerHTML = h; };
let seq = null, want = 'hasard', count = 0;
const T_ = (o = {}) => gsap.timeline({ defaults: { ease: 'power2.inOut' }, ...o }), kill = () => { gsap.killTweensOf([G, pk, ...cards]); if (seq) seq.kill(); };
const DEF = [];
function draw9() { const lv = want === 'hasard' ? (x => x < .5 ? 2 : x < .75 ? 3 : x < .85 ? 4 : 5)(Math.random()) : +want; const p = [...DEF].sort(() => Math.random() - .5), star = pick(DEF.filter(d => d.star)), rest = p.filter(d => d !== star).slice(0, 8); return [...rest.map((d, i) => ({ d, fin: i === 7 ? 1 : 0 })), { d: star, fin: lv }]; }
const GRID = i => i < 5 ? [(i - 2) * .86, .565] : [(i - 6.5) * .86, -.565];
function newPack() {
  kill(); live.length = 0; focus = null; $('#lab').innerHTML = $('#marks').innerHTML = ''; $('#marks').hidden = false; count++;
  cards = draw9().map((c, i) => ({ i, d: c.d, t: T[c.d.k], fin: c.fin, tease: c.fin === 5, in: 1, up: 0, x: 0, y: 0, z: ZP, rx: 0, ry: Math.PI, rz: 0, s: 1, gl: 0, halo: 0, sh: 9, sd: 0, al: 1, gc: (TIER[c.fin] || TIER[1]).gc }));
  Object.assign(G, { fl: 0, sh: 0, glow: 0, rayA: 0, ringA: 0, dark: 0, gc: [1.25, .78, .32], fc: [1.4, 1.1, .7] });
  Object.assign(pk, { on: 1, x: 0, y: 2.6, z: ZP + .4, rx: -.5, ry: -Math.PI * 2.2, rz: .2, p: 0, op: 0, L: 0, al: 1, rim: 0, sx: 0, sy: 0, sz: 0, srx: 0, srz: 0, sal: 1, rise: 0, br: 1 });
  phase = 'arrive'; ui(''); sfx('card_draw', .5, .1); sfx('sum_normal', .35, .75);
  seq = T_({ onComplete() { phase = 'ready'; say('Fais glisser ton doigt sur le haut du sachet pour le déchirer, ou touche-le.'); ui('<div class="hint"><i></i><span>Glisse pour déchirer</span></div>'); } })
    .to(G, { dim: 0, lod: 0, zoom: 0, duration: .6 }, 0).to(pk, { y: 0, z: ZP, duration: 1.15, ease: 'power3.out' }, 0).to(pk, { ry: 0, rx: 0, rz: 0, duration: 1.5, ease: 'power3.out' }, 0).fromTo(pk, { rim: 1.1 }, { rim: .22, duration: 1.4, ease: 'power2.out' }, .1).to(G, { glow: .35, duration: 1 }, .3);
  if (still) seq.progress(1);
}
const mouth = u => add(packO, mv(packM, [(u - .5) * .92 * pk.s, (VT - .5) * PH * pk.s, .06]));
let lastRip = 0; function sparks(n) { const o = mouth(pk.p); for (let i = 0; i < n; i++) spawn({ x: o[0], y: o[1], z: o[2] + .05, vx: (Math.random() - .7) * 1.3, vy: Math.random() * 1.3, vz: Math.random() * .8, g: -2.4, L: .35 + Math.random() * .6, s: 5 + 12 * Math.random() ** 2, c: Math.random() < .3 ? [3, 2.8, 2.5] : [3, 1.6, .5] }); }
function tearTo(p) { if (p <= pk.p) return; const d = p - pk.p; pk.p = p; pk.L = Math.max(pk.L, p * .55); pk.op = p * .35; if (!still) sparks(Math.min(14, 2 + d * 160 | 0)); if (clock - lastRip > .10) { lastRip = clock; rip(.16, .35); buzz(8); } if (p >= .97) opened(); }
function autoTear() { if (phase !== 'ready' && phase !== 'tear') return; phase = 'auto'; ui(''); const o = { p: pk.p }, d = still ? .05 : .85 * (1 - pk.p) + .1; rip(d, .55); seq = T_().to(pk, { ry: '-=.10', rx: .06, duration: .25 }, 0).to(o, { p: 1, duration: d, ease: 'power1.in', onUpdate() { lastRip = clock; tearTo(Math.min(.969, o.p)); }, onComplete: opened }, 0); }
function opened() {
  if (phase === 'open') return; phase = 'open'; ui('<button class="skip" data-a="skip">Passer</button>'); say('Tes 9 cartes sortent du sachet.'); pk.p = 1; const top = Math.max(...cards.map(c => c.fin)); if (top > 3) G.gc = TIER[top].gc.map(v => v * .55);
  buzz([20, 30, 40]); sfx('sum_special', .7, .15); kill(); const m = mouth(.5); burst(m[0], m[1], m[2], 160, [3.2, 1.9, .7], 1.9, { w: .35, up: .9 });
  const tl = seq = T_({ onComplete: ready }); if (still) tl.timeScale(6);
  // la bande arrachée s'envole
  tl.to(pk, { sx: 1.7, sy: 1.15, sz: 1.2, srz: -1.5, srx: 1.6, duration: .85, ease: 'power2.out' }, 0).to(pk, { sal: 0, duration: .3 }, .5)
    .to(pk, { op: 1, L: 1.25, duration: .4, ease: 'power2.out' }, 0).to(pk, { ry: 0, rx: .10, rz: 0, duration: .4 }, 0).fromTo(G, { fl: .75, sh: .8 }, { fl: 0, sh: 0, duration: .7, ease: 'power2.out' }, 0).to(G, { glow: 1.5, dim: .35, zoom: .03, duration: .5 }, 0)
    // le paquet de cartes monte, le sachet descend
    .to(pk, { rise: 1.36, duration: 1.25, ease: 'power2.inOut' }, .25).to(pk, { y: -1.15, duration: 1.25, ease: 'power2.inOut' }, .25).call(() => sfx('card_to_hand', .6), null, .35)
    .call(() => { for (const c of cards) { place(c); c.in = 0; c.M = null; c.rx = 0; c.ry = Math.PI; c.rz = 0; } }, null, 1.52)
    .to(pk, { y: -3.2, rx: -.7, rz: -.25, duration: .6, ease: 'power2.in' }, 1.52).to(pk, { L: 0, rim: 0, duration: .4 }, 1.52).set(pk, { on: 0 }, 2.15).to(G, { glow: .5, dim: .55, lod: 1.6, zoom: 0, duration: .8 }, 1.5);
  // le paquet pivote, puis les cartes se distribuent
  cards.forEach((c, i) => { const [x, y] = GRID(i), t = 1.55 + i * .012; tl.to(c, { x: 0, y: 0, z: ZP + .9 + (i - 4) * .010, s: 1, duration: .42, ease: 'power2.inOut' }, t).to(c, { rx: -.30, rz: .10, duration: .42 }, t);
    const d = 2.08 + (8 - i) * .085; tl.to(c, { x, duration: .52, ease: 'power3.out' }, d).to(c, { y, duration: .52, ease: 'power2.out' }, d).to(c, { z: ZP + .75, duration: .2, ease: 'power1.out' }, d).to(c, { z: ZP, duration: .32, ease: 'power2.in' }, d + .2).to(c, { rx: 0, rz: 0, duration: .5, ease: 'back.out(1.6)' }, d).fromTo(c, { ry: Math.PI + .9 }, { ry: Math.PI, duration: .52, ease: 'power2.out' }, d).set(c, { sd: 1 }, d + .30).call(() => { sfx('card_place', .32, 0, .95 + i * .02); }, null, d + .42); });
}
function ready() { phase = 'cards'; cards.forEach(c => { c.sd = 1; }); marks(); if (!still) gsap.fromTo('#marks i', { scale: 0 }, { scale: 1, duration: .45, ease: 'back.out(2.2)', stagger: .12 }); if (cards.some(c => c.tease)) sfx('sum_xyz', .25); buttons(); say('Touche une carte pour la retourner.'); }
const left = () => cards.filter(c => !c.up).length;
function buttons() { ui(phase === 'done' ? '<div class="col"><button class="p" data-a="again">Ouvrir un autre</button></div>' : left() ? '<div class="col"><button data-a="all">Tout retourner</button></div>' : ''); }
const lab = (c, big) => { const n = c.d.name; $('#lab').innerHTML = `<div class="nm ${big ? 'big' : ''}"><b>${n}</b><span class="f${c.fin}">${c.fin ? TIER[c.fin].l : 'Commune'}</span>${c.d.mark ? `<em>${c.d.mark}</em>` : ''}</div>`; gsap.fromTo('#lab .nm', { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: .45, ease: 'power3.out' }); };
// ---- retournements, selon la rareté
function flip(c) {
  if (c.up) return Promise.resolve(); c.up = 1; c.mv = 1; marks(); const [gx, gy] = GRID(c.i), s = Math.sign(gx) || 1; if (c.fin >= 3) return grand(c);
  return new Promise(ok => {
    const tl = T_({ onComplete: ok }), k = c.fin ? 1.25 : 1; if (still) tl.timeScale(5);
    tl.to(c, { ry: Math.PI + .28 * s, rx: .10, duration: .13 * k, ease: 'power2.out' }, 0) // élan
      .to(c, { z: ZP + .62, x: gx * .96, y: gy * .88, duration: .26 * k, ease: 'power2.out' }, .02).to(c, { ry: 0, duration: .50 * k, ease: 'power2.inOut' }, .11 * k).to(c, { rx: -.16, rz: -.05 * s, duration: .25 * k }, .11 * k).to(c, { rx: 0, rz: 0, duration: .30 * k, ease: 'back.out(2)' }, .38 * k)
      .to(c, { z: ZP, x: gx, y: gy, duration: .26 * k, ease: 'power2.in' }, .40 * k).call(() => sfx('card_flip_up', .5, 0, .96 + Math.random() * .08), null, .05).call(() => { sfx('card_place', .35); buzz(6); burst(gx, gy, ZP + .02, c.fin ? 34 : 16, c.fin ? [2, 2.1, 2.4] : [1.4, 1, .55], .9, { w: .36, h: .5, L: .4 }); c.mv = 0; marks(); }, null, .66 * k)
      .fromTo(c, { sh: -1.7 }, { sh: 1.9, duration: c.fin ? .8 : .55, ease: 'power1.inOut' }, .34 * k).set(c, { sh: 9 });
    if (c.fin) tl.fromTo(c, { gl: 0 }, { gl: c.fin === 2 ? 1.6 : .8, duration: .2 }, .30 * k).to(c, { gl: c.fin === 2 ? .35 : .12, duration: .7 }, .5 * k + .1);
    if (c.fin === 2) { tl.fromTo(c, { halo: 0 }, { halo: 1.3, duration: .25 }, .4).to(c, { halo: .28, duration: .9 }, .7).call(() => { sfx('ui_notify', .7); burst(gx, gy, ZP + .1, 120, [3, 1.7, .5], 1.9, { w: .36, h: .5 }); }, null, .82).fromTo(G, { sh: .35 }, { sh: 0, duration: .4 }, .82); }
  });
}
// Ultra, Secret, très rare : la carte vient au centre, tremble, se retourne au ralenti, puis reprend sa place
let chain = Promise.resolve();
function grand(c) { return chain = chain.then(() => new Promise(ok => {
  const [gx, gy] = GRID(c.i), t = TIER[c.fin], top = c.fin === 5, zf = -3.02, rn = top ? 1 : 0; phase = 'grand'; ui('<button class="skip" data-a="skip">Passer</button>'); G.gc = t.gc; G.ringR = rn; G.fc = top ? [1.6, 1.4, 1.9] : t.gc.map(v => v * .7);
  const tl = seq = T_({ onComplete() { focus = null; phase = 'cards'; c.mv = 0; $('#marks').hidden = false; marks(); buttons(); ok(); } }); if (still) tl.timeScale(5); const H = top ? 1.75 : 1.15; // instant du retournement
  tl.call(() => { focus = c; $('#marks').hidden = true; sfx('card_draw', .6); }, null, 0).to(G, { dark: .74, glow: .9, dim: .7, duration: .5 }, 0).to(c, { x: 0, y: .02, z: zf, duration: .62, ease: 'power3.inOut' }, 0).to(c, { rx: 0, rz: 0, ry: Math.PI - .12, duration: .62 }, 0)
    .to(c, { halo: top ? 1.1 : .75, duration: H - .5, ease: 'power2.in' }, .45).to(c, { gl: top ? 1.7 : 1.2, duration: H - .5, ease: 'power2.in' }, .45).to(G, { zoom: .05, duration: H, ease: 'power1.in' }, .1)
    .call(() => { sfx(top ? 'sum_fusion' : c.fin === 4 ? 'sum_link' : 'sum_xyz', .8); }, null, Math.max(0, H - .95));
  if (!still) for (let i = 0, n = top ? 16 : 8; i < n; i++) { const a = .5 + i * (H - .55) / n, k = (.2 + i / n) * (top ? .05 : .03); tl.to(c, { rz: (i % 2 ? k : -k), duration: .05, ease: 'none' }, a).call(() => { for (let j = 0; j < 10; j++) { const q = Math.random() * 6.283, r = .8 + Math.random() * .4; spawn({ top: 1, x: Math.cos(q) * r, y: Math.sin(q) * r, z: zf + .1, vx: -Math.cos(q) * r * 2.6, vy: -Math.sin(q) * r * 2.6, vz: 0, g: 0, dr: .4, L: .36, s: 5 + Math.random() * 7, c: top ? hue(Math.random()) : t.gc }); } }, null, a); }
  tl.to(c, { rz: 0, duration: .1 }, H - .06).to(c, { ry: Math.PI + .35, duration: .16, ease: 'power2.out' }, H - .1)
    .to(c, { ry: -Math.PI * (top ? 2 : 0), duration: top ? 1.25 : .8, ease: 'power3.out' }, H + .06).to(c, { z: zf + .16, duration: .22, ease: 'power2.out' }, H + .06).to(c, { z: zf, duration: .6 }, H + .28)
    .call(() => { burst(0, 0, zf - .05, top ? 420 : 240, top ? 'rb' : t.gc.map(v => v * 1.1), top ? 2.6 : 2, { w: .34, h: .48, p: { top: 1 } }); buzz(top ? [40, 50, 90] : [25, 40, 25]); if (top) sfx('sum_big', .8, .02); }, null, H + .20)
    .fromTo(G, { fl: top ? .72 : .5, sh: top ? 1 : .5 }, { fl: 0, sh: 0, duration: top ? 1 : .7, ease: 'power2.out', immediateRender: false }, H + .20).fromTo(G, { ringS: .1, ringA: 1.1 }, { ringS: 1, ringA: 0, duration: .85, ease: 'power2.out', immediateRender: false }, H + .20).call(() => { G.ringP = [0, 0, zf - .1]; }, null, H + .19)
    .to(G, { rayA: 1, duration: .25, ease: 'power2.out' }, H + .16).to(G, { zoom: 0, duration: .5, ease: 'power3.out' }, H + .16).to(c, { gl: .35, duration: .8 }, H + .5).to(c, { halo: .6, duration: .8 }, H + .5)
    .fromTo(c, { sh: -1.8 }, { sh: 1.9, duration: 1, ease: 'power1.inOut', immediateRender: false }, H + .65).set(c, { sh: 9 }, H + 1.66).call(() => lab(c, 1), null, H + .55);
  const E = H + (top ? 2.9 : 2.1);
  tl.call(() => gsap.to('#lab .nm', { opacity: 0, x: -16, duration: .25 }), null, E).set(c, { ry: 0 }, E).to(G, { rayA: 0, duration: .35 }, E).to(G, { dark: 0, dim: .55, glow: .5, duration: .5 }, E).to(c, { x: gx, y: gy, z: ZP, duration: .6, ease: 'power3.inOut' }, E).to(c, { halo: top ? .55 : .35, duration: .5 }, E).call(() => { sfx('card_place', .45); burst(gx, gy, ZP + .1, 40, top ? 'rb' : t.gc, 1, { w: .36, h: .5, L: .4 }); }, null, E + .56);
})); }
async function all() { const L = cards.filter(c => !c.up); if (phase !== 'cards') return; phase = 'all'; ui(''); const w = L.filter(c => c.fin < 3), b = L.filter(c => c.fin >= 3); await Promise.all(w.map((c, i) => new Promise(r => gsap.delayedCall(i * .15, () => flip(c).then(r))))); if (b.length) { phase = 'cards'; await new Promise(r => gsap.delayedCall(.25, r)); for (const c of b) await flip(c); } finish(); }
function finish() { if (left() || phase === 'done') return; phase = 'done'; const b = cards[8]; say(`Brillante : ${b.d.name} (${TIER[b.fin].l}). Touche une carte pour la voir en grand.`); buttons(); }
// carte en grand
function view(c) { if (focus) return; phase = 'view'; focus = c; $('#marks').hidden = true; ui(''); sfx('ui_click', .4); gsap.killTweensOf(c); const t = TIER[c.fin]; if (t) G.gc = t.gc; T_().to(c, { x: .35, y: 0, z: -2.86, ry: -.25, duration: .5, ease: 'power3.out' }, 0).to(c, { ry: 0, duration: .5 }, .3).to(G, { dark: .72, rayA: c.fin > 2 ? .45 : 0, duration: .4 }, 0).call(() => lab(c, 1), null, .2).fromTo(c, { sh: -1.7 }, { sh: 1.9, duration: .9, ease: 'power1.inOut' }, .35).set(c, { sh: 9 }); }
function unview() { const c = focus, [x, y] = GRID(c.i); if (!c || phase !== 'view') return; phase = 'back'; gsap.killTweensOf([c, G]); c.sh = 9; $('#lab').innerHTML = ''; T_({ onComplete() { focus = null; phase = left() ? 'cards' : 'done'; $('#marks').hidden = false; buttons(); } }).to(c, { x, y, z: ZP, ry: 0, rx: 0, rz: 0, duration: .42, ease: 'power3.inOut' }, 0).to(G, { dark: 0, rayA: 0, duration: .35 }, 0); }
function marks() { $('#marks').innerHTML = cards.filter(c => c.d.mk && !c.mv && c !== focus).map(c => { const [x, y] = GRID(c.i), p = proj([x, y + HALF, ZP]); return `<i style="left:${p[0] * 100}%;top:${(1 - p[1]) * 100}%">${c.d.mk}</i>`; }).join(''); }
// ---- commandes
const at = e => { const r = $('.in').getBoundingClientRect(), ro = stage.classList.contains('big') && innerHeight > innerWidth; return ro ? [(e.clientY - r.top) / r.height, (e.clientX - r.left) / r.width] : [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; }; // 0-1, y vers le haut
const cardAt = ([x, y]) => cards.find(c => { const [gx, gy] = GRID(c.i), p = proj([gx, gy, ZP]); return Math.abs(x - p[0]) < HALF * RT * F / -ZP * 1.06 && Math.abs(y - p[1]) < HALF * F * AR / -ZP * 1.04; });
let dn = null; stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; audio(); const p = at(e); dn = { p, m: 0 }; try { stage.setPointerCapture(e.pointerId); } catch {} if (phase === 'ready') phase = 'tear'; });
stage.addEventListener('pointermove', e => { const p = at(e); if (e.pointerType === 'mouse' || dn) { tilt.tx = cl((p[0] - .5) * 2, -1, 1); tilt.ty = cl((p[1] - .5) * -2, -1, 1); } if (!dn) return; dn.m = Math.max(dn.m, Math.abs(p[0] - dn.p[0])); if (phase === 'tear' && dn.m > .015) { ui(''); const a = proj(mouth(0))[0], b = proj(mouth(1))[0], q = (p[0] - Math.max(a, Math.min(dn.p[0], b) - 0)) / (b - a); tearTo(cl(Math.max(q, (p[0] - a) / (b - a) * +(dn.p[0] < a + .05)))); } });
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, e => { if (!dn) return; const d = dn; dn = null; if (e.pointerType !== 'mouse') tilt.tx = tilt.ty = 0; if (phase === 'tear') { autoTear(); return; } if (n === 'pointercancel' || d.m > .04) return;
  if (phase === 'view') return unview(); if (phase === 'open' || phase === 'grand') return skip(); const c = cardAt(d.p); if (!c) return; if (phase === 'cards' && !c.up) flip(c).then(() => { if (!left()) finish(); }); else if ((phase === 'cards' || phase === 'done') && c.up) view(c); });
const skip = () => { if (seq && seq.isActive()) seq.timeScale(5); };
const act = { again: newPack, all, skip, big() { stage.classList.toggle('big'); document.body.style.overflow = stage.classList.contains('big') ? 'hidden' : ''; } };
document.addEventListener('click', e => { const b = e.target.closest('[data-a],[data-w]'); if (!b || phase === 'load') return; audio(); if (b.dataset.w) { want = b.dataset.w; document.querySelectorAll('[data-w]').forEach(x => x.setAttribute('aria-pressed', x === b)); newPack(); stage.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else act[b.dataset.a](); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (phase === 'view') unview(); else if (stage.classList.contains('big')) act.big(); } if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === stage) { e.preventDefault(); audio(); if (phase === 'ready') autoTear(); else if (phase === 'cards') all(); else if (phase === 'done') newPack(); } });
let seen = true, raf = 0, last = 0; const loop = now => { raf = 0; if (!seen || document.hidden || phase === 'load') { last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; frame(dt); raf = requestAnimationFrame(loop); }, kick = () => { if (!raf && !TEST) raf = requestAnimationFrame(loop); };
new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (seen) kick(); }).observe(stage); document.addEventListener('visibilitychange', kick); addEventListener('resize', kick);
cv.addEventListener('webglcontextlost', () => { phase = 'load'; say('L’affichage 3D s’est arrêté : recharge la page.'); });
const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
(async () => {
  await Promise.all([document.fonts.load('32px VCinzel'), document.fonts.load('18px VInter')]); const n = ['base', 'fire', 'glow', 'nrm', 'drake', ...Object.keys(A).filter(k => k.startsWith('e_'))], I = Object.fromEntries(await Promise.all(n.map(async k => [k, await img(A[k])])));
  for (const k of ['base', 'fire', 'glow']) T[k] = tex(I[k], 1); T.nrm = tex(I.nrm, 1); T.pack = tex(ART.pack(I, 1), 1); T.packB = tex(ART.pack(I, 0), 1); T.back = tex(ART.back(), 1);
  for (const d of ART.list(I)) { T[d.k] = tex(d.c, 1); delete d.c; DEF.push(d); }
  gsap.registerPlugin(CustomEase); phase = 'idle'; Object.assign(window, { B: { G, pk, corners: () => cards.filter(c => !c.in && (c.al ?? 1) > .01).map(c => { const M = c.M || rot(c.rx + (c.sway || 0) * .5, c.ry + (c.sway || 0), c.rz), h = HALF * c.s, P = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => proj(add([c.x, c.y, c.z], mv(M, [a * h * RT, b * h, 0])))); return [c.i, Math.min(...P.flat()), Math.max(...P.flat())]; }), act, tearTo, autoTear, flip, view, frame, get cards() { return cards; }, get phase() { return phase; }, proj, set want(v) { want = v; }, HALF, RT } }); if (TEST) { gsap.ticker.remove(gsap.updateRoot); let t = 0; window.__step = (n, dt = 1 / 60, draw = 1) => { for (let i = 0; i < n; i++) { t += dt; gsap.updateRoot(t); if (draw || i % 5 === 4 || i === n - 1) frame(draw ? dt : i === n - 1 && n % 5 ? dt * (n % 5) : dt * 5); } }; } newPack(); kick(); window.__ok = 1;
})().catch(e => { say('Impossible de charger l’aperçu : ' + e.message); window.__err = e.stack; });
}
