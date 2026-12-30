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
// ---- état : tout est animé par GSAP
const G = { dim: 1, lod: 1.2, glow: 0, gc: [1.2, .78, .36], fl: 0, fc: [1.5, 1.1, .62], sh: 0, zoom: 0, ringS: 0, ringA: 0, ringP: [0, 0, ZP], beam: 0, door: 0, bolt: 0 };
const L = { x: 0, y: .20, z: ZP, rx: 0, ry: 0, rz: 0, s: .86, k: 0, sp: 0, bz: 4, heat: .6, hb: 0, al: 1, fl: 0 }, tilt = { x: 0, y: 0, tx: 0, ty: 0 }; let clock = 0, phase = 'load';
const depth = on => { if (on) { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); } else { gl.disable(gl.DEPTH_TEST); gl.depthMask(false); } };
let LM = rot(0, 0, 0), LO = [0, 0, ZP]; const DOOR = [.5, .64]; // centre du grand anneau, là où plonge la caméra
function logo() { use(P.rock); gl.bindVertexArray(vaoM); bindT([['m', T.map]]); gl.uniformMatrix3fv(cur.M, false, LM); gl.uniform3fv(cur.O, LO); gl.uniform3fv(cur.LC, [2.2, 1.9, 1.5]); f1({ s: L.s, k: L.k, t: clock, sp: L.sp, bz: L.bz, heat: L.heat * (.9 + .1 * Math.sin(clock * 9)), hb: L.hb, al: L.al, fl: L.fl }); gl.drawElements(gl.TRIANGLES, IX.length, gl.UNSIGNED_SHORT, 0); }
// foudre : lignes brisées tirées au hasard à chaque frappe
let strikes = []; function strike(x0, y0, x1, y1, w, n, br = 0) { const p = [[x0, y0]]; for (let i = 1; i < n; i++) { const k = i / n; p.push([mix(x0, x1, k) + (Math.random() - .5) * .34 * (1 - k * .5), mix(y0, y1, k) + (Math.random() - .5) * .08]); } p.push([x1, y1]); strikes.push({ p, w, a: 1, d: 3.2 + Math.random() * 3 }); for (let i = 0; i < br; i++) { const q = p[2 + Math.random() * (n - 4) | 0], s = Math.random() < .5 ? -1 : 1; strike(q[0], q[1], q[0] + s * (.35 + Math.random() * .7), q[1] - .3 - Math.random() * .6, w * .5, 6); } }
function bolts(dt) { strikes = strikes.filter(s => (s.a *= Math.exp(-s.d * dt)) > .03); for (const s of strikes) { const f = s.a * (.65 + .35 * Math.sin(clock * 70 + s.w * 900)); for (let i = 0; i < s.p.length - 1; i++) { const a = s.p[i], b = s.p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); use(P.seg); f1({ a: f }); gl.uniform3fv(cur.A, [1.5, .95, .5]); quad([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ZP + .25], [-dy / l * s.w, dx / l * s.w, 0], [dx / 2 * 1.04, dy / 2 * 1.04, 0]); q4(); } } }
function halo(x, y, z, r, c, a) { if (a < .004) return; use(P.halo); f1({ a, t: clock, rn: 0 }); gl.uniform3fv(cur.A, c); quad([x, y, z], [r, 0, 0], [0, r, 0]); q4(); }
function frame(dt) {
  size(); clock += dt; const c = clock, fk = .92 + .1 * Math.sin(c * 7.3) * Math.sin(c * 3.1) + .06 * Math.sin(c * 17.7), m1 = still ? 0 : 1, done = L.k > .99 ? 1 : 0;
  tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 5); tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 5);
  LM = rot(L.rx + tilt.y * .30 + Math.sin(c * .9) * .035 * done * m1, L.ry + tilt.x * .55 + Math.sin(c * .62) * .16 * done * m1, L.rz); LO = [L.x, L.y + Math.sin(c * 1.25) * .022 * done * m1, L.z];
  np = 0; for (let i = live.length; i--;) { const p = live[i]; p.t += dt; if (p.t > p.L) { live.splice(i, 1); continue; } const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  to(R.m); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  use(P.bg); bindT([['b', T.base], ['f', T.fire], ['g', T.glow]]); gl.uniform2f(cur.k, 1 - G.dim, fk * (1 - G.dim)); gl.uniform3fv(cur.G, G.gc.map(v => v * (G.glow + G.fl * 2.4) * .55)); gl.uniform2f(cur.of, tilt.x * -.012 * m1, tilt.y * .010 * m1); f1({ t: m1 ? c : 1, lod: G.lod }); q4();
  halo(0, .74, ZP - .3, 1.5 + G.door * 1.4, [2.4, 1.6, .8], G.door * 1.5);
  POTS.forEach((o, i) => { for (const [dx, w, h, n] of FIRE) { use(P.flame); f1({ t: m1 ? c * (.95 + n * .05) + i * 5 + n * 3 : 1, s: i * 1.7 + n * .9, a: (.62 + .12 * fk) * (1 - G.dim) }); quad([o[0] + dx - tilt.x * -.03, o[1] + h * .82, o[2]], [w, 0, 0], [0, h, 0]); q4(); } });
  if (m1) { for (let i = 0; i < 110; i++) { const l = 7 + h1(i) * 7, f = (c / l + h1(i + 50)) % 1; put((h1(i + 9) * 2 - 1) * 3.4 + Math.sin(c * .4 + i) * .15, -1.5 + f * 3, ZP - .8 + h1(i + 77) * 2.8, 3.5 + h1(i + 3) * 7, 1.6, .7, .2, Math.sin(f * Math.PI) * (.2 + .45 * h1(i + 5))); } POTS.forEach((o, b) => { for (let i = 0; i < 10; i++) { const s = b * 40 + i, l = 1.4 + h1(s) * 1.5, f = (c / l + h1(s + 7)) % 1; put(o[0] + (h1(s + 1) - .5) * .35 + Math.sin(c * 3 + s) * .1 * f, o[1] + f * 1.5, o[2], 10 * (1 - f * .6), 3, 1, .2, (1 - f) * ss(0, .1, f) * (1 - G.dim)); } }); }
  halo(L.x, L.y, L.z - .5, 1.75 * L.s, G.gc, (.03 + L.heat * .16 + L.fl * .5) * L.al * done);
  if (G.beam > .01) { use(P.beam); f1({ t: c, a: G.beam }); gl.uniform3fv(cur.A, [1.6, 1, .45]); gl.uniform3fv(cur.H, [3, 2.5, 1.8]); quad([L.x, L.y + 1.2, L.z - .2], [.9, 0, 0], [0, -1.6, 0]); q4(); }
  depth(true); if (L.al > .01) logo(); depth(false); bolts(dt);
  for (const p of live) { const f = p.t / p.L; put(p.x, p.y, p.z, p.s * (1 - f * .6), p.c[0], p.c[1], p.c[2], p.a * (1 - f) * ss(0, .06, f)); } drawPts();
  if (G.ringA > .01) { use(P.ring); f1({ s: G.ringS, a: G.ringA, rn: 0 }); gl.uniform3fv(cur.A, G.gc); quad(G.ringP, [2.6, 0, 0], [0, 2.6, 0]); q4(); }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.m.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.s.f); gl.blitFramebuffer(0, 0, R.s.w, R.s.h, 0, 0, R.s.w, R.s.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.disable(gl.BLEND); const pass = (p, s, d, x, y, th) => { to(d); use(p); bindT([['m', s.t]]); gl.uniform2f(cur.px, x, y); if (cur.th) gl.uniform1f(cur.th, th || 0); q4(); };
  pass(P.down, R.s, R.a, 1 / W, AR / W, 1.1); for (let i = 0; i < 2; i++) { pass(P.blur, R.a, R.a2, (1 + i) / R.a.w, 0); pass(P.blur, R.a2, R.a, 0, (1 + i) / R.a.h); }
  pass(P.down, R.a, R.b, 1 / R.a.w, 1 / R.a.h); for (let i = 0; i < 2; i++) { pass(P.blur, R.b, R.b2, (1 + i) / R.b.w, 0); pass(P.blur, R.b2, R.b, 0, (1 + i) / R.b.h); }
  const sh = G.sh * .014 * m1, z = 1 + G.zoom, k = 1 - 1 / z; to(null); use(P.fin); bindT([['m', R.s.t], ['b1', R.a.t], ['b2', R.b.t]]); gl.uniform4f(cur.cam, Math.sin(c * 71) * sh + (DOOR[0] - .5) * k, Math.cos(c * 93) * sh + (DOOR[1] - .5) * k, z, Math.sin(c * 57) * sh * .4); gl.uniform2f(cur.c, ...DOOR); gl.uniform3fv(cur.fc, G.fc); f1({ rb_: (G.fl * .10 + G.zoom * .05) * m1, fl: G.fl * G.fl * (still ? .05 : .30) + G.door * G.door * .55, t: c % 7 }); q4();
}
// ---- sons
let ac, snd = {}; async function audio() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); await Promise.all(Object.keys(A.snd).map(async k => { snd[k] = await ac.decodeAudioData(bin(A.snd[k])); })); } else await ac.resume(); } catch {} }
let act_ = []; const hush = () => { act_.forEach(n => { try { n.stop(); } catch {} }); act_ = []; }, sfx = (k, v = .8, r = 1) => { if (!ac || !snd[k]) return; const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = snd[k]; n.playbackRate.value = r; g.gain.value = v; n.connect(g).connect(ac.destination); n.start(); act_.push(n); };
// coup de tonnerre fabriqué en direct : claquement puis grondement
function thunder(v = .9, len = 2.2) { if (!ac) return; const n = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate, w = Math.random() * 2 - 1; b = b * .985 + w * .055; d[i] = w * Math.exp(-t * 26) * .8 + b * (Math.exp(-t * 1.9) * (1 + .5 * Math.sin(t * 23) * Math.sin(t * 7))) * 1.5 * Math.min(1, t * 40); } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = n; g.gain.value = v; s.connect(g).connect(ac.destination); s.start(); act_.push(s); }
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
// ---- déroulé
const T1 = $('#t1'), T2 = $('#t2'), GO = $('#go'), HOME = $('#home'); let tl = null, letters;
const spk = (n, v, y = L.y) => { for (let i = 0; i < (still ? n / 5 : n); i++) { const a = Math.random() * 6.283, e = Math.random() ** .5 * v; spawn({ x: Math.cos(a) * .12, y: y + (Math.random() - .5) * 1.1, z: ZP + .2, vx: Math.cos(a) * e, vy: Math.sin(a) * e + .5, vz: (Math.random() - .3) * 1.6, g: -2.2, L: .5 + Math.random() * 1.3, s: 5 + 16 * Math.random() ** 3, c: Math.random() < .25 ? [3.4, 3.1, 2.7] : [3.2, 1.5, .4] }); } };
const hitBolt = () => { strikes = []; strike(.55, 1.7, L.x + .30 * L.s, L.y + .9 * L.s, .16, 9, 3); strike(-.2, 1.7, L.x + .3 * L.s, L.y + .8 * L.s, .09, 9, 2); thunder(); sfx('sum_big', .8); buzz([50, 40, 90]); spk(420, 3.1); G.ringP = [L.x, L.y, ZP + .1]; };
const crackle = () => { const a = Math.random() * 6.283, s = L.s; strike(L.x + (Math.random() - .5) * 1.2 * s, L.y + (Math.random() - .2) * .9 * s, L.x + Math.cos(a) * 1.7 * s, L.y + Math.sin(a) * 1.15 * s, .035, 7, 1); };
function reset() { if (tl) tl.kill(); gsap.killTweensOf([G, L, T1, T2, GO, HOME, ...(letters || [])]); live.length = 0; strikes = []; hush(); Object.assign(G, { dim: 1, lod: 1.2, glow: 0, fl: 0, sh: 0, zoom: 0, ringA: 0, beam: 0, door: 0 }); Object.assign(L, { x: 0, y: .20, z: ZP, rx: 0, ry: 0, rz: 0, s: .86, k: 0, sp: 0, bz: 4, heat: .6, hb: 0, al: 1, fl: 0 }); gsap.set([T1, T2, GO], { opacity: 0 }); gsap.set(HOME, { autoAlpha: 0 }); phase = 'intro'; }
function ending(t0) { // de la frappe à l'écran titre, commun aux deux versions
  tl.set(L, { hb: 1 }, t0 - .1).fromTo(L, { bz: 3.4 }, { bz: 0, duration: .10, ease: 'none', immediateRender: false }, t0 - .1).call(hitBolt, null, t0)
    .fromTo(G, { fl: 1, sh: 1.15 }, { fl: 0, sh: 0, duration: 1.1, ease: 'power2.out', immediateRender: false }, t0).fromTo(L, { fl: 1.6 }, { fl: 0, duration: 1, ease: 'power2.out', immediateRender: false }, t0).fromTo(G, { ringS: .05, ringA: 1.5 }, { ringS: 1, ringA: 0, duration: .95, ease: 'power2.out', immediateRender: false }, t0)
    .fromTo(G, { beam: 1.1 }, { beam: 0, duration: .8, ease: 'power2.out', immediateRender: false }, t0).to(L, { hb: 0, duration: 1.1, ease: 'power2.out' }, t0 + .12).fromTo(L, { heat: 1.25 }, { heat: .07, duration: 2, ease: 'power2.out', immediateRender: false }, t0)
    .fromTo(L, { s: .97 }, { s: .86, duration: .6, ease: 'back.out(2.2)', immediateRender: false }, t0).to(G, { dim: 0, glow: .20, duration: 1.0, ease: 'power2.out' }, t0 + .02).to(G, { lod: 0, duration: .8 }, t0 + .1)
    .to(L, { y: .375, s: .72, duration: .8, ease: 'power3.inOut' }, t0 + .75).set(T1, { opacity: 1 }, t0 + .8).fromTo(letters, { opacity: 0, y: '.5em', scale: 1.5, rotationX: -70 }, { opacity: 1, y: 0, scale: 1, rotationX: 0, duration: .55, stagger: .055, ease: 'back.out(1.7)' }, t0 + .8).call(() => { sfx('atk_clash', .28, .8); buzz(14); }, null, t0 + 1.0)
    .fromTo(T1, { '--sw': '-30%' }, { '--sw': '130%', duration: 1.1, ease: 'power1.inOut' }, t0 + 1.35).fromTo(T2, { opacity: 0, letterSpacing: '.9em' }, { opacity: 1, letterSpacing: '.42em', duration: .8, ease: 'power3.out' }, t0 + 1.25).fromTo(GO, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .5, ease: 'power3.out' }, t0 + 1.7).call(() => { phase = 'title'; say('Touche l’écran pour entrer.'); }, null, t0 + 1.75);
}
function long_() { reset(); say('Première ouverture : environ 4 secondes. Touche pour passer.'); tl = gsap.timeline(); if (still) tl.timeScale(6); const t0 = 2.35;
  tl.call(() => { sfx('atk_energy', .7, .75); thunder(.22, 2.6); }, null, .05).fromTo(L, { k: 0, al: 0 }, { al: 1, duration: .5 }, 0).to(G, { dim: .80, duration: 1 }, 0).to(L, { heat: 1, duration: 1.6, ease: 'power2.in' }, .3).to(L, { k: 1, duration: 1.55, ease: 'power2.in' }, .55).fromTo(L, { ry: -1.1, rx: .25 }, { ry: 0, rx: 0, duration: 1.95, ease: 'power2.inOut' }, .2);
  for (const [t, v] of [[1.72, .35], [1.90, .45], [2.08, .7]]) tl.call(() => { sfx('card_place', v, .6); buzz(10); G.sh = v * .5; gsap.to(G, { sh: 0, duration: .18 }); spk(26, 1.1); }, null, t); // les éclats claquent en place
  tl.to(L, { rx: -.10, s: .80, duration: .2, ease: 'power2.out' }, t0 - .3).to(L, { rx: 0, duration: .25, ease: 'back.out(3)' }, t0); ending(t0); }
function short_() { reset(); say('Ouvertures suivantes : version courte.'); tl = gsap.timeline(); if (still) tl.timeScale(6); L.k = 1; L.heat = .15; G.dim = .75; tl.fromTo(L, { al: 0 }, { al: 1, duration: .25 }, 0); ending(.42); }
function enter() { if (phase === 'intro') { tl.progress(1); strikes = []; return; } if (phase !== 'title') return; phase = 'dive'; say(''); audio().then(() => { sfx('ui_click_main', .5); sfx('sum_special', .7); }); buzz([20, 30, 60]); tl = gsap.timeline(); if (still) tl.timeScale(4);
  tl.to([GO, T2], { opacity: 0, duration: .2 }, 0).to(letters, { opacity: 0, y: '.3em', scale: 1.25, duration: .35, stagger: { each: .02, from: 'center' }, ease: 'power2.in' }, 0).to(L, { heat: 1.2, hb: .8, fl: .8, duration: .45, ease: 'power2.in' }, 0).to(L, { rx: 0, ry: 0, s: .70, duration: .35, ease: 'power2.out' }, 0).call(() => { strike(L.x - .2, L.y + .4, L.x + .1, L.y - .6, .06, 7, 2); spk(200, 2.4); }, null, .4)
    .to(L, { bz: 4, duration: .4, ease: 'power3.in' }, .38).to(L, { sp: 1.15, duration: 1.0, ease: 'power2.in' }, .42).to(L, { z: ZP + 1.6, duration: 1.0, ease: 'power2.in' }, .42).to(L, { al: 0, duration: .22 }, 1.18).to(G, { door: 1, duration: 1.05, ease: 'power2.in' }, .4).to(G, { zoom: 2.6, duration: 1.15, ease: 'power3.in' }, .42).to(G, { glow: 2, duration: .9 }, .4)
    .call(() => sfx('duel_start', .5), null, 1.2).set(HOME, { autoAlpha: 1 }, 1.5).fromTo('#home .fl', { opacity: 1 }, { opacity: 0, duration: .7, ease: 'power2.out' }, 1.5).fromTo('#home .in2', { scale: 1.14, opacity: .4 }, { scale: 1, opacity: 1, duration: .9, ease: 'power3.out' }, 1.5).call(() => { phase = 'home'; G.zoom = G.door = 0; }, null, 1.6); }
// ---- commandes
const say = m => { $('#msg').textContent = m || '\u00a0'; }, big = () => { stage.classList.toggle('big'); document.body.style.overflow = stage.classList.contains('big') ? 'hidden' : ''; };
const act = { long: () => audio().then(long_), short: () => audio().then(short_), big() { big(); if (stage.classList.contains('big')) audio().then(long_); }, enter };
document.addEventListener('click', e => { if (phase === 'load') return; const b = e.target.closest('[data-a]'); if (b) { act[b.dataset.a](); return; } if (e.target.closest('#stage')) enter(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && stage.classList.contains('big')) big(); if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === stage) { e.preventDefault(); enter(); } });
stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(), ro = stage.classList.contains('big') && innerHeight > innerWidth, x = ro ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width, y = ro ? 1 - (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height; tilt.tx = cl(x * 2 - 1, -1, 1); tilt.ty = cl(y * 2 - 1, -1, 1); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(n, () => { tilt.tx = tilt.ty = 0; });
let seen = true, raf = 0, last = 0, nx = 3; const loop = now => { raf = 0; if (!seen || document.hidden || phase === 'load') { last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; if (phase === 'title' && !still && clock > nx) { nx = clock + 1.6 + Math.random() * 2.6; crackle(); } if (phase !== 'home') frame(dt); raf = requestAnimationFrame(loop); }, kick = () => { if (!raf && !TEST) raf = requestAnimationFrame(loop); };
new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (seen) kick(); }).observe(stage); document.addEventListener('visibilitychange', kick); addEventListener('resize', kick); cv.addEventListener('webglcontextlost', () => { phase = 'load'; say('L’affichage 3D s’est arrêté : recharge la page.'); });
const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
(async () => { await Promise.all([document.fonts.load('32px VCinzel'), document.fonts.load('18px VInter')]); for (const k of ['base', 'fire', 'glow', 'map']) T[k] = tex(await img(A[k]), 1); T1.innerHTML = [...'VERSUS'].map(c => `<span>${c}</span>`).join(''); letters = [...T1.children]; $('#oldl').src = A.old; $('#home .bg2').style.backgroundImage = `url(${A.base})`; phase = 'intro';
  Object.assign(window, { Q: { G, L, act, long_, short_, enter, frame, crackle, get phase() { return phase; } } }); if (TEST) { gsap.ticker.remove(gsap.updateRoot); let t = 0; window.__step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) { t += dt; gsap.updateRoot(t); if (i % 5 === 4 || i === n - 1) frame(i === n - 1 && n % 5 ? dt * (n % 5) : dt * 5); } }; } long_(); kick(); window.__ok = 1;
})().catch(e => { say('Impossible de charger l’aperçu : ' + e.message); window.__err = e.stack; });
}
