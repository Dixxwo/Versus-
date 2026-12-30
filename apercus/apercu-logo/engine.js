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
  // V : éclats d'obsidienne cerclés de métal. k = assemblage (0 dispersé, 1 complet), sp = écartement final, bz = hauteur de l'éclair, heat = chaleur des cassures
  rock: prog(PJ + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec2 c;layout(location=3)in vec2 e;layout(location=4)in vec2 d;uniform mat3 M;uniform vec3 O;uniform float s,k,t,sp,bz;out vec2 u;out vec3 n,w,tx;out float bd,far;
    float h(float x){return fract(sin(x*127.1+3.7)*43758.5453);}mat3 ro(vec3 x,float g){float c=cos(g),s=sin(g),q=1.-c;return mat3(q*x.x*x.x+c,q*x.x*x.y+s*x.z,q*x.x*x.z-s*x.y,q*x.x*x.y-s*x.z,q*x.y*x.y+c,q*x.y*x.z+s*x.x,q*x.x*x.z+s*x.y,q*x.y*x.z-s*x.x,q*x.z*x.z+c);}
    void main(){u=c;bd=d.y;float i=d.x;vec3 q=a,m=b,x=vec3(1.,0.,0.);far=0.;
      if(d.y<1.5){float g=clamp(k*1.55-h(i)*.55,0.,1.);g=g*g*g;float f=1.-g;far=f;vec3 ax=normalize(vec3(h(i+1.)-.5,h(i+2.)-.5,h(i+3.)-.5));mat3 r=ro(ax,f*(5.+h(i+4.)*5.)+t*f*(.5+h(i+9.)));vec3 l=vec3(a.xy-e,a.z+.08);l=r*l;m=r*m;x=r*x;
        float an=h(i+5.)*6.283+t*.35+f*1.5,R=1.35+h(i+6.)*1.5;vec3 P=vec3(cos(an)*R*1.55,sin(an)*R*.62,(h(i+7.)-.5)*2.6);vec3 cc=mix(vec3(e,0.),P,f);q=l+cc-vec3(0.,0.,.08);float D=d.y<.5?-1.:1.;q+=vec3(D*sp*1.5,-sp*.2+D*sp*.1,sp*1.6);mat3 y=ro(vec3(0.,1.,0.),D*-sp*.7);q=y*q;m=y*m;x=y*x;}
      else q.y+=bz;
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
  fin: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m,b1,b2;uniform vec4 cam;uniform vec2 c;uniform vec3 fc;uniform float rb_,fl,t;vec3 ac(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 u=(v-.5)*vec2(${AR},1.);float cs=cos(cam.w),sn=sin(cam.w);u=mat2(cs,-sn,sn,cs)*u;vec2 q=clamp(u/vec2(${AR},1.)/cam.z+.5+cam.xy,.001,.999);vec3 z=vec3(0.);if(rb_<.002)z=texture(m,q).rgb;else{for(int i=0;i<10;i++){float k=(float(i)+fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5))/10.;vec2 d=(c-q)*rb_*k;z+=vec3(texture(m,q+d*1.12).r,texture(m,q+d).g,texture(m,q+d*.88).b);}z/=10.;}
    z+=texture(b1,q).rgb*.22+texture(b2,q).rgb*.22+fl*fc;vec2 e=v-.5;z*=1.-dot(e,e)*.7;z=pow(ac(z*1.08),vec3(1./2.2));z+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5)-.5)/180.;o=vec4(z,1.);}`)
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
