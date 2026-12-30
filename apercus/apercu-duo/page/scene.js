// Aperçu Versus : plateau rendu avec Blender en 5 passes de lumière, mélangées en direct ; cartes, flammes et particules en WebGL ; mises en scène en timelines GSAP (scenes.js).
{
const A = window.ASSETS, $ = s => document.querySelector(s), stage = $('#stage'), cv = $('#c');
for (const [n, u] of [['VCinzel', A.cinzel], ['VInter', A.inter]]) document.fonts.add(new FontFace(n, `url(${u})`));
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const [F, H, D, PIT, CX, SY, MID] = A.cam, IW = A.W, IH = A.H, PX = A.PX, AR = (IW / IH).toFixed(4), SN = Math.sin(PIT), CS = Math.cos(PIT);
const TG = [0, -MID / 2, 0]; // case où arrive le monstre Fusion
// temps de la scène (secondes)
const FLASH = 2.1, SLAM = 3.6, HIT = 3.92, END = 5.6;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const h1 = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
let OX = 0; const VW = { x: .5, y: .5, z: 1 }, OFF = A.OFF;
const proj = (p, ox = OX) => { p = [p[0] + ox, p[1], p[2]]; const y = p[1] + D, z = p[2] - H, w = y * CS - z * SN; return [.5 + ((CX + F * p[0] / w) / IW - VW.x) * VW.z, .5 + (.5 + F * (y * SN + z * CS) / w / IH - VW.y) * VW.z, w]; };

const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { $('#msg').textContent = 'Ton navigateur ne peut pas afficher la 3D (WebGL 2).'; throw new Error('webgl2'); }
const HDR = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
const HEAD = '#version 300 es\nprecision highp float;\n';
const NOISE = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}`;
const PROJ = `uniform vec3 vw;vec4 pj(vec3 p){float y=p.y+${D.toFixed(5)},z=p.z-${H.toFixed(5)};float w=y*${CS.toFixed(6)}-z*${SN.toFixed(6)};float u=y*${SN.toFixed(6)}+z*${CS.toFixed(6)};vec4 q=vec4(${(2 * CX / IW - 1).toFixed(6)}*w+${(2 * F / IW).toFixed(6)}*p.x,${(2 * F / IH).toFixed(6)}*u,0.,w);q.xy=(q.xy-(2.*vw.xy-1.)*w)*vw.z;return q;}`;
function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + s.slice(0, 200)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u };
}
const FULL = 'out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(v*2.-1.,0.,1.);}';
// quad 3D : centre + deux demi-axes
const QUAD = PROJ + 'uniform vec3 O,X,Y;out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=pj(O+X*v.x+Y*v.y);}';
const P = {
  bg: prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D b,f,l,u,w;uniform vec3 k,T1,T2,vw;uniform float t;vec2 v2;vec3 d(sampler2D s){return pow(texture(s,vec2(v2.x,1.-v2.y)).rgb,vec3(2.4))*4.;}
    void main(){vec2 V=v;v2=vw.xy+(V-.5)/vw.z;o=vec4(d(b)*k.x+d(f)*k.y+d(l)*k.z+d(u)/vec3(.55,.25,1.)*T1+d(w)/vec3(.55,.25,1.)*T2,1.);vec2 q=v2*vec2(${AR},1.);float n=fb(q*2.1+vec2(t*.035,-t*.02)+fb(q*3.-t*.03)*.9);float e=smoothstep(.24,.5,abs(v.x-.5))+smoothstep(.36,.5,abs(v.y-.5))*.5;o.rgb+=vec3(.085,.056,.022)*smoothstep(.42,.86,n)*(.18+e)*k.x;}`),
  flame: prog(QUAD, NOISE + `in vec2 v;out vec4 o;uniform float t,s,a;void main(){float y=v.y*.5+.5,x=v.x;
    x+=(ns(vec2(y*2.2-t*1.5,s))-.5)*.75*y;float n=fb(vec2(x*2.4+s*9.,y*2.1-t*1.9)),n2=fb(vec2(x*5.+s*3.,y*4.-t*3.1));
    float w=mix(.80,.06,pow(y,.8))*smoothstep(-.02,.12,y+.1*(1.-x*x));float e=1.-abs(x)/w;float g=e*.9+(n-.5)*1.9+(n2-.5)*.7-y*.45;
    float i=smoothstep(.0,.9,g)*smoothstep(0.,.26,y+.10*(ns(vec2(x*5.+s*7.,t*2.))-.5))*(1.-smoothstep(.72,1.,y));
    vec3 c=mix(vec3(.9,.09,.005),vec3(2.6,.72,.07),smoothstep(.05,.5,i));c=mix(c,vec3(4.6,2.5,.75),smoothstep(.5,1.,i));
    float hl=exp(-dot(vec2(v.x*1.5,(y-.3)*2.4),vec2(v.x*1.5,(y-.3)*2.4))*2.6)*(1.-smoothstep(.6,1.,length(v)));o=vec4((c*i*.8+vec3(.22,.06,.01)*hl)*a,i*.75);}`),
  ring: prog(QUAD, NOISE + `in vec2 v;out vec4 o;uniform float t,a,k,shock,sa;uniform int st;uniform vec3 A,B,SH;
    float ln(float d,float w){return smoothstep(w,0.,abs(d))+.22*exp(-abs(d)/(w*5.));}
    float poly(vec2 p,float n,float r){float an=atan(p.y,p.x),s=6.28318/n;return cos(floor(.5+an/s)*s-an)*length(p)-r;}
    void main(){float r=length(v),an=atan(v.y,v.x);float fa=fract(an/6.28318+.25);float rev=smoothstep(0.,.08,k*1.08-fa)*mix(smoothstep(0.,.05,fa),1.,smoothstep(.9,1.,k));float g=0.;
    float q=t*.7,dk=0.;mat2 m=mat2(cos(q),-sin(q),sin(q),cos(q)),m2=mat2(cos(q),sin(q),-sin(q),cos(q));
    if(st==0){g+=ln(r-.62,.006)+ln(r-.56,.003)+ln(r-.30,.004);
    
    g+=ln(poly(m*v,3.,.28),.005)+ln(poly(-(m*v),3.,.28),.005);g+=ln(poly(m2*v,4.,.2),.003)*step(r,.31);
    float s=(an+t*.35)/6.28318*36.;vec2 c=vec2(fract(s)-.5,(r-.59)/.02);float id=floor(s);float e1=hs(vec2(id,1.)),e2=hs(vec2(id,2.)),e3=hs(vec2(id,3.));vec2 h=vec2(c.x*2.6,c.y);float gl=(smoothstep(.16,.05,abs(h.x-(e1-.5)*.8))+smoothstep(.2,.07,abs(h.y-h.x*(e2>.5?1.1:-1.1)-(e3-.5)*.6))*.9+step(.5,e3)*smoothstep(.16,.05,abs(h.x+.55)))*step(abs(h.x),.75)*step(abs(h.y),.8);gl=min(gl,1.);g+=gl*.8;}
    else if(st==1){g+=ln(r-.6,.007)+ln(r-.53,.003)+ln(r-.2,.004)+ln(poly(m*v,4.,.33),.004)+ln(poly(mat2(.7071,-.7071,.7071,.7071)*m*v,4.,.33),.004);g+=step(.5,fract(an*36./6.28318+t*.4))*smoothstep(.012,.004,abs(r-.565))*.8;}
    else if(st==2){g+=ln(r-.6,.02)*1.3+ln(r-.5,.005)+step(.35,fract(an*24./6.28318-t*.8))*smoothstep(.02,.008,abs(r-.55))*.7;}
    else if(st==3){float s1=an*2.+log(r+.02)*5.-t*3.2,n=fb(v*5.+vec2(t*.3));g+=pow(.5+.5*sin(s1),3.)*exp(-r*2.6)*2.6*(.4+n);vec2 pp=mat2(cos(t*.8/(r+.3)),-sin(t*.8/(r+.3)),sin(t*.8/(r+.3)),cos(t*.8/(r+.3)))*v*34.;vec2 fp=fract(pp)-.5;g+=step(.93,hs(floor(pp)))*exp(-dot(fp,fp)*40.)*1.6*exp(-r*1.2);dk=smoothstep(.85,.1,r)*.85;g+=ln(r-.13,.012)*1.2;}
    else if(st==4){vec2 p=abs(v);float b=max(p.x,p.y);g+=ln(b-.40,.006)+ln(b-.36,.003)+ln(b-.17,.004);vec2 gv=abs(fract(v*14.)-.5);g+=step(b,.36)*step(.17,b)*smoothstep(.06,.0,min(gv.x,gv.y))*step(.45,hs(floor(v*14.)))*(.35+.65*step(.7,fract(hs(floor(v*14.)+3.)+t*.9)));
      for(int i=0;i<8;i++){float f=float(i),aa=f*.785398;vec2 d=vec2(cos(aa),sin(aa));float R=mod(f,2.)<.5?.5:.66;vec2 c=v-d*R;float al=dot(c,d),sd=abs(dot(c,vec2(-d.y,d.x)));float tr=max(sd-(.075-al)*.75,-al-.035);float on=smoothstep(f/8.,f/8.+.1,k);g+=smoothstep(.006,0.,abs(tr))*.7+smoothstep(.004,-.004,tr)*on*1.6;}rev=smoothstep(0.,.25,k);}
    else if(st==5){g+=ln(r-.62,.008)+ln(r-.57,.003)+ln(r-.24,.004)+ln(poly(m*v,3.,.285),.005)+ln(poly(-(m*v),3.,.285),.005);float w6=an+t*.7;for(int i=0;i<6;i++){float aa=float(i)*1.0472-t*.7;g+=ln(length(v-.57*vec2(cos(aa),sin(aa)))-.075,.004);}g+=.5*pow(abs(sin(an*12.+t)),20.)*smoothstep(.24,.3,r)*smoothstep(.57,.5,r);}
    else if(st==6){g+=ln(r-.6,.005)+ln(poly(m*v,6.,.5),.006)+ln(poly(m*v,6.,.45),.003)+ln(poly(m2*v,3.,.2),.004)+ln(poly(-(m2*v),3.,.2),.004)+ln(r-.12,.005);g+=step(.6,fract(an*18./6.28318-t*.5))*smoothstep(.012,.004,abs(r-.56));}
    else{float sp=.40+.13*pow(abs(sin(an*6.+t*.5)),3.);g+=ln(r-sp,.007)+ln(r-.6,.004)+ln(r-.3,.004)+ln(poly(m2*v,5.,.2),.004)+ln(r-sp*.8,.003);}
    g*=st==3?1.-smoothstep(.38,.72,r):st==2?1.-smoothstep(.6,.73,r):step(r,.75);vec3 col=mix(A,B,smoothstep(.5,.62,r)*.75);
    vec3 z=col*g*rev*a;z+=A*.36*exp(-r*r*9.)*a*k*(st==2?.12:1.);
    float w=.02+shock*.05,d=(r-shock)/w;z+=(SH*exp(-d*d)+vec3(2.5,1.3,.4)*exp(-d*d*7.))*sa*(.6+.8*ns(vec2(an*9.,t*4.)));
    o=vec4(z*(1.-smoothstep(.93,1.,r)),dk*a);}`),
  beam: prog(QUAD, NOISE + `in vec2 v;out vec4 o;uniform float t,a,w;uniform vec3 A,B,H;void main(){float y=v.y*.5+.5;float x=v.x/w;float st=fb(vec2(v.x*9.,y*1.6-t*5.));
    float c=exp(-x*x*26.),h=exp(-x*x*3.2);vec3 z=H*c+mix(A,B,st*.7)*h*(.2+st*1.);
    o=vec4(z*a*smoothstep(0.,.05,y)*(1.-smoothstep(.55,1.,y))*(1.-smoothstep(.75,1.,abs(v.x))),0.);}`),
  rays: prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform vec2 c;uniform float t,a;uniform vec3 A,B,H;void main(){vec2 p=(v-c)*vec2(${AR},1.);float r=length(p),an=atan(p.y,p.x);
    float s=pow(ns(vec2(an*5.+t*.5,t*.25))*.5+ns(vec2(an*13.-t*.8,3.))*.6,2.6);s+=.12*pow(abs(sin(an*8.+t*.35)),14.);
    vec3 z=mix(B,A,smoothstep(.1,.75,r))*s*exp(-r*1.7)*2.2+H*exp(-r*r*7.)*.7;o=vec4(z*a,0.);}`),
  dark: prog(FULL, 'in vec2 v;out vec4 o;uniform float a;void main(){o=vec4(0.,0.,0.,a);}'),
  card: prog(QUAD, NOISE + `in vec2 v;out vec4 o;uniform sampler2D m;uniform float lit,gl,dis,sh,al,flip;uniform vec3 gc;uniform vec4 uv;void main(){vec2 u=mix(uv.xy,uv.zw,v*.5+.5);if(flip>.5)u.x=1.-u.x;
    vec2 q=abs(v)*vec2(.69,1.)-vec2(.69,1.)+.045;float ed=uv.z-uv.x>.99?length(max(q,0.))-.045:-1.;float aa=fwidth(ed);float in_=1.-smoothstep(-aa,aa,ed);
    vec3 c=pow(texture(m,vec2(u.x,1.-u.y)).rgb,vec3(2.2))*lit;
    float sw=(v.x*.55+v.y*.8-sh);c+=c*1.6*exp(-sw*sw*18.)+vec3(.5,.4,.7)*exp(-sw*sw*60.)*.35;
    c+=gc*gl*(.014+.5*smoothstep(-.10,0.,ed)*smoothstep(-.10,0.,ed));
    float n=fb(v*4.+3.)*.75+length(v)*.18;float e=dis*1.25-n;float keep=1.-smoothstep(-.01,.01,e);c+=(vec3(5.,2.2,.6)*smoothstep(-.06,0.,e)+gc*1.3*smoothstep(-.18,-.02,e))*step(.001,dis);
    float a=in_*keep*al;o=vec4(c*a,a);}`),
  shadow: prog(QUAD, 'in vec2 v;out vec4 o;uniform float a;void main(){vec2 q=max(abs(v)-.55,0.)/.45;o=vec4(0.,0.,0.,a*pow(max(0.,1.-length(q)),1.6));}'),
  pt: prog(PROJ + 'layout(location=0)in vec4 p;layout(location=1)in vec4 c;uniform float R;out vec4 k;void main(){gl_Position=pj(p.xyz);gl_PointSize=max(1.,p.w*R/gl_Position.w);k=c;}',
    'in vec4 k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float g=exp(-d*3.5)*(1.-d);o=vec4(k.rgb*k.a*(g+1.8*exp(-d*26.)),0.);}'),
  down: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;s+=min(texture(m,v+d*px).rgb,vec3(12.));}s*=.25;float l=max(s.r,max(s.g,s.b));o=vec4(s*(th>0.?smoothstep(th,th*2.2,l):1.),1.);}`),
  blur: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m;uniform vec2 px;void main(){vec3 s=texture(m,v).rgb*.227;vec2 a=px*1.3846,b=px*3.2308;s+=(texture(m,v+a).rgb+texture(m,v-a).rgb)*.3162+(texture(m,v+b).rgb+texture(m,v-b).rgb)*.0703;o=vec4(s,1.);}`),
  fin: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m,b1,b2,old;uniform vec4 cam;uniform vec2 c;uniform float rb,bl,fl,split,t;
    vec3 ac(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 u=(v-.5-cam.xy)/cam.z;float cs=cos(cam.w),sn=sin(cam.w);u.x*=${AR};u=mat2(cs,-sn,sn,cs)*u;u.x/=${AR};vec2 q=c+(v-c-cam.xy)/cam.z;q+=(u-(v-.5-cam.xy)/cam.z);
    vec3 z=vec3(0.);if(rb<.002)z=texture(m,q).rgb;else{for(int i=0;i<10;i++){float k=(float(i)+fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5))/10.;vec2 d=(c-q)*rb*k;z+=vec3(texture(m,q+d*1.12).r,texture(m,q+d).g,texture(m,q+d*.88).b);}z/=10.;}
    z+=texture(b1,q).rgb*bl*.24+texture(b2,q).rgb*bl*.22;z+=fl*vec3(1.5,1.1,2.);
    vec2 e=v-.5;z*=1.-dot(e,e)*.75;z=pow(ac(z*1.08),vec3(1./2.2));
    if(split>=0.){vec3 w=texture(old,vec2(v.x,.5+(.5-v.y)*.819)).rgb;z=mix(z,w,step(v.x,split));z=mix(z,vec3(.94,.81,.5),1.-smoothstep(.0012,.0022,abs(v.x-split)));}
    z+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5)-.5)/180.;o=vec4(z,1.);}`)
};
const vao0 = gl.createVertexArray(), vaoP = gl.createVertexArray(), NP = 2600, buf = new Float32Array(NP * 8), vb = gl.createBuffer();
gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
const tex = (src, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; };
function fbo(w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); HDR ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
let W = 0, R; const T = {};
function size() { const w = Math.min(1600, Math.max(800, Math.round(cv.offsetWidth * Math.min(2, devicePixelRatio || 1)))); if (w === W) return; if (R) for (const r of Object.values(R)) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); }
  W = w; const h = Math.round(w * IH / IW); cv.width = w; cv.height = h; const q = k => [Math.ceil(w / k), Math.ceil(h / k)]; R = { s: fbo(w, h), a: fbo(...q(4)), a2: fbo(...q(4)), b: fbo(...q(12)), b2: fbo(...q(12)) }; }
// ---- outils de dessin
let cur; const use = p => { cur = p.u; gl.useProgram(p.p); gl.bindVertexArray(vao0); if (cur.vw) gl.uniform3f(cur.vw, VW.x, VW.y, VW.z); return cur; };
const bindT = (list) => list.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(cur[n], i); });
const q4 = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4), to = r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : cv.width, r ? r.h : cv.height); };
const quad = (o, x, y) => { gl.uniform3f(cur.O, o[0] + OX, o[1], o[2]); gl.uniform3fv(cur.X, x); gl.uniform3fv(cur.Y, y); };
const over = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // couleurs prémultipliées ; alpha 0 = lumière ajoutée
const CH = .305, CW = CH * .69;
// carte : th = inclinaison (0 à plat, FACE = face caméra), yaw = rotation autour de son axe vertical, roll = dans son plan
const FK = F / IH / (2511.6447 / 1113), FACE = Math.atan2(CS, SN);
function card(t, back, o, th, yaw, roll, sc, k = {}) {
  const up = [0, Math.cos(th), Math.sin(th)], n = [0, -Math.sin(th), Math.cos(th)]; let X = [Math.cos(yaw), -Math.sin(yaw) * n[1], -Math.sin(yaw) * n[2]], Y = up;
  const c = Math.cos(roll), s = Math.sin(roll), x = X.map((a, i) => (a * c + Y[i] * s) * CW * sc * (k.kx || 1)), y = Y.map((a, i) => (a * c - X[i] * s) * CH * sc * (k.ky || 1)); X = x; Y = y;
  if (k.shadow) { use(P.shadow); gl.uniform1f(cur.a, k.shadow); const g = 1.28 + o[2] * .5; quad([o[0] + o[2] * .06, o[1] - .015, .004], X.map(a => a * g), Y.map(a => a * g)); q4(); }
  // face visible : signe de la normale projetée
  const a = proj(o), b = proj(o.map((v, i) => v + X[i] * .1)), d = proj(o.map((v, i) => v + Y[i] * .1)), fr = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0;
  use(P.card); bindT([['m', fr ? t : back]]); gl.uniform1f(cur.flip, fr ? 0 : 1); gl.uniform1f(cur.lit, k.lit ?? .5); gl.uniform1f(cur.gl, k.gl || 0); gl.uniform3fv(cur.gc, k.gc || [1.4, .5, 2.8]); gl.uniform1f(cur.dis, k.dis || 0); gl.uniform1f(cur.sh, k.sh ?? 9); gl.uniform1f(cur.al, k.al ?? 1); gl.uniform4fv(cur.uv, k.uv || [0, 0, 1, 1]);
  quad(o, X, Y); q4();
}
// ---- trajectoires
const C0 = [0, -MID / 2 + .15, 1.0], M0 = [-PX, PX].map(x => [x, -MID / 2, .012]);
function orbit(i, t) { // matériau i : décolle, puis spirale jusqu'au centre
  const k = ss(.1, .75, t), g = cl((t - .55) / 1.5), an = (i ? 0 : Math.PI) + g * g * 11, r = mix(1, .02, Math.pow(g, 1.7)), sp = [C0[0] + Math.cos(an) * r, C0[1] + Math.sin(an) * r * .55, C0[2] + Math.sin(an * .5) * .12 * (1 - g)];
  return M0[i].map((v, j) => mix(v, sp[j], k));
}
let np = 0; const put = (x, y, z, s, r, g, b, a) => { if (np < NP && a > .003) { buf.set([x + OX, y, z, s, r, g, b, a], np * 8); np++; } };
const BR = A.bowls;
function ambient(c) {
  np = 0;
  if (!still) for (let i = 0; i < 190; i++) { // poussière d'or
    const L = 7 + h1(i) * 6, f = (c / L + h1(i + 50)) % 1; put((h1(i + 9) * 2 - 1) * 5.8 + Math.sin(c * .4 + i) * .12, -1.9 + h1(i + 77) * 3.9, .1 + f * 1.3, 10 + h1(i + 3) * 14, 1.3, .75, .28, Math.sin(f * Math.PI) * (.25 + .5 * h1(i + 5)) * (.6 + .4 * Math.sin(c * 3 + i)));
  }
  if (!still) BR.forEach(([x, y], b) => { for (let i = 0; i < 12; i++) { const s = b * 40 + i, L = 1.4 + h1(s) * 1.5, f = (c / L + h1(s + 7)) % 1; put(x + (h1(s + 1) - .5) * .30 + Math.sin(c * 3 + s) * .1 * f, y + .02, .46 + f * 1.1, 11 * (1 - f * .6), 3, 1, .2, (1 - f) * ss(0, .1, f)); } });
}
function fusionParts(t, c) {
  if (t > .3 && t < FLASH) for (let i = 0; i < 2; i++) for (let j = 0; j < 150; j++) { // traînées des matériaux
    const u = t - j * .0032 * (1 + t * .5); if (u < .2) break; const p = orbit(i, u), f = 1 - j / 150, w = .05 + j * .0006; put(p[0] + (h1(j + i * 99) - .5) * w * 2, p[1] + (h1(j + 31) - .5) * w * 2, p[2] + (h1(j + 62) - .5) * w * 2, 42 * f + 6, i ? 2.6 : .8, i ? 1.1 : .25, i ? .3 : 2.8, f * f * .5 * ss(.3, .8, t)); }
  if (t > .5 && t < FLASH + .05) for (let i = 0; i < 520; i++) { // énergie aspirée
    const a0 = .5 + h1(i) * 1.15, f = (t - a0) / .55; if (f < 0 || f > 1) continue; const an = h1(i + 5) * 6.28 + f * f * 4, r = (1 - f * f) * (1 + h1(i + 8) * 1.3), g = h1(i + 2) > .55; put(C0[0] + Math.cos(an) * r, C0[1] + Math.sin(an) * r * .6, mix(h1(i + 4) * 1.8, C0[2], f), 16 + 16 * h1(i + 6), g ? 2.8 : 1, g ? 1.3 : .3, g ? .4 : 3, ss(0, .2, f) * .9); }
  const b = t - FLASH; if (b > 0 && b < 2.2) for (let i = 0; i < 900; i++) { // explosion
    const L = .7 + h1(i) * 1.5, f = b / L; if (f > 1) continue; const an = h1(i + 1) * 6.283, el = h1(i + 2) * 1.5 - .35, v = (1.2 + h1(i + 3) * 3.6) * (1 - Math.exp(-b * 2.6)) / 1.6, g = h1(i + 4) > .45; put(C0[0] + Math.cos(an) * Math.cos(el) * v, C0[1] + Math.sin(an) * Math.cos(el) * v * .8, Math.max(.02, C0[2] + Math.sin(el) * v - b * b * .35), (14 + 30 * h1(i + 6) ** 3) * (1 - f * .6), g ? 3.2 : 1.3, g ? 1.6 : .4, g ? .5 : 3.4, (1 - f) * (.7 + .5 * Math.sin(c * 20 + i))); }
  const d = t - HIT; if (d > 0 && d < 1.5) for (let i = 0; i < 520; i++) { // impact : couronne d'étincelles
    const L = .5 + h1(i) * .95, f = d / L; if (f > 1) continue; const an = i / 520 * 6.283 * 7, v = (.35 + h1(i + 3) * 1.5) * (1 - Math.exp(-d * 4)), z = Math.max(.02, (h1(i + 4) * 2.6) * d - 2.4 * d * d); put(TG[0] + Math.cos(an) * (CW + v), TG[1] + Math.sin(an) * (CH * .8 + v * .75), z, (12 + 22 * h1(i + 9)) * (1 - f * .5), 3.4, 1.5, h1(i + 5) > .6 ? 2.6 : .4, (1 - f)); }
  if (t > HIT) for (let i = 0; i < 60; i++) { const L = 1.1 + h1(i), f = (c / L + h1(i + 3)) % 1; put(TG[0] + (h1(i + 5) - .5) * .55, TG[1] + (h1(i + 6) - .5) * .7, f * .9, 12 * (1 - f) + 4, 1.3, .45, 2.8, (1 - f) * .55 * ss(HIT, HIT + .6, t)); }
}
// ---- une image commune à toutes les scènes. e = état (lumières, caméra), under/over = dessins avant/après les flammes
let mode = 'idle', split = .5; const FX = still ? .25 : 1;
const FIRE = [[-.07, .08, .10, .16, 1], [.08, .07, .10, .18, 2], [0, .02, .14, .26, 3], [-.09, -.04, .09, .14, 4], [.08, -.05, .10, .15, 5]];
const NEUTRAL = { scene: 0, gap: 0, fl: 0, hit: 0, cut: 0, core: 0, zoom: 0, me: [0, 0, 0], foe: [0, 0, 0], foc: TG };
const drawPts = () => { use(P.pt); gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, np * 8)); gl.uniform1f(cur.R, W / IW * 6.7 * VW.z); gl.drawArrays(gl.POINTS, 0, np); };
function ringFx(q) { use(P.ring); gl.uniform1i(cur.st, q.st || 0); for (const k of ['A', 'B', 'SH']) gl.uniform3fv(cur[k], q[k]); for (const k of ['t', 'k', 'a', 'shock', 'sa']) gl.uniform1f(cur[k], q[k] || 0); const s = q.r || 2.5; quad([q.x ?? TG[0], q.y ?? TG[1], q.z ?? .01], [s, 0, 0], [0, s, 0]); q4(); }
function beamFx(q) { use(P.beam); for (const k of ['A', 'B', 'H']) gl.uniform3fv(cur[k], q[k]); gl.uniform1f(cur.t, q.t); gl.uniform1f(cur.a, q.a); gl.uniform1f(cur.w, q.w); quad(q.o || [q.x || 0, q.y ?? C0[1], 3], q.X || [1.5, 0, 0], q.Y || [0, 0, 3]); q4(); }
function raysFx(q) { use(P.dark); gl.uniform1f(cur.a, q.a * .72); q4(); use(P.rays); for (const k of ['A', 'B', 'H']) gl.uniform3fv(cur[k], q[k]); gl.uniform2f(cur.c, .5, .53); gl.uniform1f(cur.t, q.t); gl.uniform1f(cur.a, q.a * .26); q4(); }
function frame(e, c, under, over_, parts) {
  size(); gl.enable(gl.BLEND); over(); const cmp = mode === 'cmp', fk = .92 + .1 * Math.sin(c * 7.3) * Math.sin(c * 3.1) + .06 * Math.sin(c * 17.7);
  { const k = OX; OX = 0; ambient(c); OX = k; } if (parts) parts();
  to(R.s); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  const dim = (1 - e.scene * .62) * (1 - e.gap * .55);
  use(P.bg); bindT([['b', T.base], ['f', T.fire], ['l', T.line], ['u', T.fus], ['w', T.opp]]); gl.uniform3f(cur.k, dim, fk * (1 - e.scene * .4) * (1 - e.gap * .5), (.85 + .18 * Math.sin(c * 1.6)) * (1 - e.scene * .3)); gl.uniform3fv(cur.T1, e.me); gl.uniform3fv(cur.T2, e.foe); gl.uniform1f(cur.t, still ? 1 : c); q4();
  if (!cmp) { const l = .42 * dim + .05; table(e, l, c); under(l); }
  // feu : cinq langues plantées dans les braises (ouverture du pot : rayon .20, hauteur .42), de l'arrière vers l'avant
  BR.forEach(([x, y], i) => { put(x, y, .44, 95, .9, .30, .05, (.30 + .10 * fk) * (1 - e.scene * .35)); for (const [dx, dy, w, h, n] of FIRE) { use(P.flame); gl.uniform1f(cur.t, still ? 1 : c * (.95 + n * .05) + i * 5 + n * 3); gl.uniform1f(cur.s, i * 1.7 + n * .9); gl.uniform1f(cur.a, (.62 + .12 * fk) * (1 - e.scene * .35)); quad([x + dx, y + dy + h * .30, .40 + h * .92], [w, 0, 0], [0, h * .30, h * .92]); q4(); } });
  if (!cmp) over_(.42 * dim + .05, dim);
  gl.disable(gl.BLEND); const pass = (p, s, d, x, y, th) => { to(d); use(p); bindT([['m', s.t]]); gl.uniform2f(cur.px, x, y); if (cur.th) gl.uniform1f(cur.th, th || 0); q4(); };
  pass(P.down, R.s, R.a, 1 / W, 1 / W * IW / IH, 1.1); for (let i = 0; i < 2; i++) { pass(P.blur, R.a, R.a2, (1 + i) / R.a.w, 0); pass(P.blur, R.a2, R.a, 0, (1 + i) / R.a.h); }
  pass(P.down, R.a, R.b, 1 / R.a.w, 1 / R.a.h); for (let i = 0; i < 2; i++) { pass(P.blur, R.b, R.b2, (1 + i) / R.b.w, 0); pass(P.blur, R.b2, R.b, 0, (1 + i) / R.b.h); }
  const { fl, hit, core } = e, sh = (fl * .006 + hit * .013 + core * core * .0025) * (still ? 0 : 1), foc = proj(e.foc);
  to(null); use(P.fin); bindT([['m', R.s.t], ['b1', R.a.t], ['b2', R.b.t], ['old', T.old]]); gl.uniform4f(cur.cam, Math.sin(c * 71) * sh, Math.cos(c * 93) * sh, 1 + (still ? 0 : e.zoom), Math.sin(c * 57) * sh * .5); gl.uniform2f(cur.c, foc[0], foc[1]);
  gl.uniform1f(cur.rb, still ? 0 : fl * .11 + hit * .035 + core * core * .02); gl.uniform1f(cur.bl, 1); gl.uniform1f(cur.fl, fl * fl * .28 * FX); gl.uniform1f(cur.split, cmp ? split : -1); gl.uniform1f(cur.t, c % 7); q4();
}
// cartes posées qui ne participent pas à la scène
const FLAT = .02, Z = (col, row) => [col * PX, row > 0 ? MID / 2 + (row - 1) * SY : -MID / 2 + (row + 1) * SY, FLAT];
const laid = (t, z, lit, up = 0, k = {}) => card(t, T.back, z, 0, 0, up, 1, { shadow: .75, lit, ...k });
const CARDS = {};
const GALLERY = [
  { ct: 0, k: 'a', t: 'matA', col: -1, row: -1 }, { ct: 0, k: 'b', t: 'matB', col: 1, row: -1 }, { ct: 0, k: 's', t: 'back', col: 0, row: -2 }, { ct: 0, k: 'e', t: 'foe', col: 0, row: 1, up: Math.PI }, { ct: 0, k: 'F', t: 'back', col: -1, row: 2, up: Math.PI }, { ct: 0, k: 'G', t: 'back', col: 1, row: 2, up: Math.PI },
  { ct: 1, k: 'm', t: 'synchro', col: 0, row: -1 }, { ct: 1, k: 'n', t: 'back', col: -1, row: -2 }, { ct: 1, k: 'o', t: 'magie', col: 1, row: -2 }, { ct: 1, k: 'x', t: 'xyz', col: 0, row: 1, up: Math.PI }, { ct: 1, k: 'y', t: 'foe', col: 1, row: 1, up: Math.PI }, { ct: 1, k: 'z', t: 'back', col: 0, row: 2, up: Math.PI }];
let FIELD = GALLERY;
function rest(lit, skip = '') { const keep = OX; for (const c of FIELD) if (!skip.includes(c.k)) { OX = c.ct ? OFF : -OFF; laid(T[c.t], Z(c.col, c.row), lit, c.up || 0, c.glow ? { gl: .5 + .25 * Math.sin(performance.now() / 260), gc: c.glow } : {}); } OX = keep; }
// pile de cartes en volume (tranches + dos), déplaçable
function stack(o, th, roll, sc, n, lit, gl_ = 0) {
  const h = n * .0085 * sc, up = [0, Math.cos(th), Math.sin(th)], nn = [0, -Math.sin(th), Math.cos(th)], c = Math.cos(roll), s = Math.sin(roll), X = [c, up[1] * s, up[2] * s].map(v => v * CW * sc), Y = [-s, up[1] * c, up[2] * c].map(v => v * CH * sc), m = nn.map(v => v * h / 2), at = (a, k) => o.map((v, i) => v + m[i] + a[i] * k);
  use(P.shadow); gl.uniform1f(cur.a, .8); const g = 1.24 + (o[2] - .2) * .3; quad([o[0] + .03 + (o[2] - .2) * .1, o[1] - .03, Math.min(o[2], .24)], [c * CW * sc * g, s * CW * sc * g, 0], [-s * CH * sc * g, c * CH * sc * g, 0]); q4();
  use(P.card); bindT([['m', T.edge]]); for (const [k, v] of [['flip', 0], ['gl', 0], ['dis', 0], ['sh', 9], ['al', 1]]) gl.uniform1f(cur[k], v); gl.uniform4f(cur.uv, 0, 0, .98, n / 40); gl.uniform3f(cur.gc, 1, 1, 1);
  for (const [a, k, b, l] of [[Y, 1, X, .5], [X, -1, Y, .75], [X, 1, Y, .45], [Y, -1, X, 1]]) { gl.uniform1f(cur.lit, lit * l * 1.5); quad(at(a, k), b, m); q4(); }
  card(T.back, T.back, o.map((v, i) => v + m[i] * 2), th, 0, roll, sc, { lit: lit * 1.25, gl: gl_, gc: [2.4, 1.3, .4] });
}
const DECKS = [[2.19, -1.72, .40, 40], [-2.19, -1.72, -.40, 15], [-2.08, 1.78, Math.PI + .40, 40], [2.08, 1.78, Math.PI - .40, 15]], WELLS = [[1.977, -1.043, .285, [.10, .05, .26], [.30, .22, .44]], [2.125, -.505, .21, [.24, .035, .03], [.42, .20, .12]]];
function table(e, lit, c) { const keep = OX; for (const cx of [-OFF, OFF]) { OX = cx;
  for (const [x, y, r, A, B] of WELLS) for (const s of [1, -1]) ringFx({ st: 3, x: x * s, y: y * s, z: .08, r, A, B, SH: A, k: 1, a: .55, t: c * .5 * s });
  DECKS.forEach(([x, y, a, n], i) => { if (!(i === 0 && e.noDeck)) stack([x, y, .245], 0, a, 1, n, lit); }); }
  OX = keep; }
const FCOL = { A: [.3, .09, 1.15], B: [1.3, .6, .16], SH: [1.6, .7, 2.6] }, FBEAM = { A: [.6, .13, 2], B: [2, .9, .35], H: [4.5, 3.4, 5] }, FRAY = { A: [.55, .14, 1.9], B: [2.4, 1.3, .55], H: [.5, .16, 1.4] };
// ---- Invocation Fusion : mise en scène validée, ne pas changer
function fusion(t, c) {
  const scene = ss(.05, .6, t) * (1 - ss(HIT + .2, END - .2, t)), gap = ss(FLASH - .3, FLASH - .06, t) * (t < FLASH ? 1 : 0), fl = t > FLASH ? Math.exp(-(t - FLASH) * 6) : 0, hit = t > HIT ? Math.exp(-(t - HIT) * 5) : 0;
  const cut = ss(FLASH + .1, FLASH + .5, t) * (1 - ss(SLAM, HIT, t)), core = ss(1.2, FLASH - .1, t) * (t < FLASH ? 1 : 0);
  const vio = (ss(.4, FLASH, t) * .9 * (1 - gap * .7) * (t < FLASH ? 1 : 0) + fl * 3.2 + (t > FLASH ? 0.55 * (1 - ss(HIT + .6, END, t)) : 0) + hit * 3) * (.85 + .15 * Math.sin(c * 31)) * mix(.5, 1, FX) + ss(HIT, END, t) * .3;
  const zoom = ss(.2, FLASH - .1, t) * .2 * (1 - ss(FLASH, FLASH + .35, t)) + .05 * cut + hit * .05;
  frame({ scene, gap, fl, hit, cut, core, zoom, me: [.55 * vio, .25 * vio, vio], foe: [0, 0, 0], foc: TG }, c, lit => {
    rest(lit, 'ab'); const k = ss(.35, 1.5, t), s1 = t - FLASH, s2 = t - HIT, s = s2 > 0 ? s2 : s1;
    ringFx({ ...FCOL, t: c, k, a: k * (1 + fl + hit * .8) * (1 - ss(HIT + .3, END - .3, t)) * (1 - cut * .5), shock: s > 0 ? .95 * (1 - Math.exp(-s * 3.2)) : 0, sa: s > 0 ? Math.exp(-s * 3.4) * .75 * FX : 0 });
    if (t < FLASH) for (let i = 0; i < 2; i++) { const p = orbit(i, t), k = ss(.1, .75, t), g = cl((t - .55) / 1.5), sp = i ? 1 : -1; card(i ? T.matB : T.matA, T.back, p, k * FACE * .85, sp * g * g * 9, sp * k * .12, 1 + k * .45 - g * g * .75, { shadow: .75 * (1 - k * .75), lit: mix(lit, .6, k), gl: k * .8 + g * 1.6, gc: i ? [2.6, 1.1, .3] : [1.1, .35, 2.8], dis: ss(1.35, 2.0, t) * .95 }); }
  }, (lit, dim) => {
    if (t > FLASH - .02 && t < FLASH + 1.6) beamFx({ ...FBEAM, t: c, a: Math.exp(-Math.max(0, t - FLASH) * 2.6) * .55 * mix(.4, 1, FX), w: .25 + .75 * ss(FLASH, FLASH + .18, t) - .5 * ss(FLASH + .3, FLASH + 1.5, t) });
    if (cut > 0) raysFx({ ...FRAY, t: c, a: cut });
    if (core) { put(C0[0], C0[1], C0[2], 330 * core * (1 - gap * .55), 1, .4, 2.4, core * .8); put(C0[0], C0[1], C0[2], 170 * core, 3, 2.1, 4, core); }
    drawPts();
    if (t >= FLASH) {
      const a = ss(FLASH, FLASH + .75, t), dist = FK * mix(5.6, 4.05, ss(FLASH, FLASH + .9, t)) - ss(FLASH + .9, SLAM, t) * .12, e = cl((t - SLAM) / (HIT - SLAM)), wind = Math.sin(cl((t - SLAM + .16) / .3) * Math.PI) * .18;
      const pc = [-OX, -D + CS * (dist - wind), H - SN * (dist - wind) + .06], z = e * e * e, o = pc.map((v, i) => mix(v, [TG[0], TG[1], FLAT][i], z)), done = t > HIT;
      const bob = Math.sin(c * 1.7) * .05 * cut; card(T.fusion, T.back, o, mix(FACE, 0, ss(0, 1, e)), (1 - Math.pow(a, .6)) * -Math.PI * 1.5 + bob, 0, mix(1.92, 1, z) * mix(.35, 1, ss(FLASH, FLASH + .35, t)), { shadow: ss(.5, 1, e) * .8, lit: done ? mix(.42 * dim + .3, .5, ss(HIT, END, t)) : mix(.95, .62, a), gl: done ? (.25 + hit * 1.6) + .12 * Math.sin(c * 2.4) : Math.exp(-(t - FLASH) * 3.5) * 1.8 + .12, gc: [1.3, .55, 2.6], sh: done ? 9 : mix(-2.6, 2.6, ss(FLASH + .7, FLASH + 1.35, t)) });
    }
  }, () => fusionParts(t, c));
  txt('#kind', ss(FLASH + .02, FLASH + .16, t) * (1 - ss(FLASH + .62, FLASH + .85, t)), `scale(${mix(1.5, 1, ss(FLASH, FLASH + .3, t)) + (t - FLASH) * .06})`, 'Invocation Fusion');
  txt('#name', ss(FLASH + .75, FLASH + 1, t) * (1 - ss(SLAM - .05, SLAM + .12, t)), `translateY(${(1 - ss(FLASH + .75, FLASH + 1.05, t)) * 40}%)`, 'Dragon d’Obsidienne');
  stats(ss(HIT + .15, HIT + .35, t), ss(HIT + .15, HIT + .8, t), 3000, 2500);
}
function txt(id, a, tr, s) { const e = $(id); if (s && e.textContent !== s) e.textContent = s; e.style.opacity = a; e.style.transform = `translate(-50%,0) ${tr || ''}`; }
let statAt = null;
function stats(a, k, atk, def) { const p = statAt ? proj(statAt) : null, e = $('#atk'); e.style.left = p ? p[0] * 100 + '%' : ''; e.style.top = p ? (1 - p[1]) * 100 + 6.8 * VW.z + 'cqh' : ''; txt('#atk', a, '', 'ATK ' + Math.round(atk * k) + (def == null ? '' : '  /  DEF ' + Math.round(def * k))); }
// ---- cartes d'exemple dessinées
function drawCard(o) {
  const c = document.createElement('canvas'); c.width = 552; c.height = 800; const x = c.getContext('2d'); let g;
  g = x.createLinearGradient(0, 0, 552, 800); o.frame.forEach((k, i) => g.addColorStop(i / (o.frame.length - 1), k)); x.fillStyle = g; x.fillRect(0, 0, 552, 800);
  for (let i = 0; i < 240; i++) { x.strokeStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.035)`; x.beginPath(); const y = h1(i) * 900 - 50; x.moveTo(0, y); x.bezierCurveTo(180, y + 60 * (h1(i + 1) - .5), 360, y - 60 * (h1(i + 2) - .5), 552, y + 20); x.stroke(); }
  const gold = (a, b) => { const q = x.createLinearGradient(0, a, 0, b); q.addColorStop(0, '#fff0b8'); q.addColorStop(.45, '#d9a441'); q.addColorStop(.55, '#8a5a18'); q.addColorStop(1, '#f3cf7c'); return q; };
  x.lineWidth = 12; x.strokeStyle = gold(0, 800); x.strokeRect(8, 8, 536, 784); x.lineWidth = 2; x.strokeStyle = '#0008'; x.strokeRect(18, 18, 516, 764);
  x.fillStyle = '#0a0709e0'; x.fillRect(34, 34, 484, 62); x.strokeStyle = gold(34, 96); x.lineWidth = 3; x.strokeRect(34, 34, 484, 62);
  x.font = '32px VCinzel'; x.textBaseline = 'middle'; x.fillStyle = gold(45, 88); x.fillText(o.name, 50, 67, 452);
  for (let i = 0; i < o.lv; i++) { const cx = 498 - i * 37, cy = 122; g = x.createRadialGradient(cx - 4, cy - 4, 1, cx, cy, 15); g.addColorStop(0, '#ff9a5a'); g.addColorStop(1, '#8e1010'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 15, 0, 7); x.fill(); x.fillStyle = '#ffe27a'; x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 4.4 : 11, a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.fill(); }
  // illustration
  x.save(); x.beginPath(); x.rect(46, 150, 460, 400); x.clip(); g = x.createRadialGradient(276, 350, 20, 276, 350, 330); o.sky.forEach((k, i) => g.addColorStop(i / (o.sky.length - 1), k)); x.fillStyle = g; x.fillRect(46, 150, 460, 400);
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 60; i++) { const a = h1(i + 5) * 6.283, w = .006 + h1(i + 6) * .035; g = x.createRadialGradient(276, 350, 40, 276, 350, 340); g.addColorStop(0, o.ray + '50'); g.addColorStop(1, o.ray + '00'); x.fillStyle = g; x.beginPath(); x.moveTo(276, 350); x.arc(276, 350, 360, a, a + w); x.fill(); }
  for (let i = 0; i < 70; i++) { const px = 46 + h1(i + 11) * 460, py = 150 + h1(i + 22) * 400, r = 30 + h1(i + 33) * 70; g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, o.ray + '16'); g.addColorStop(1, o.ray + '00'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
  if (o.bolts) for (let i = 0; i < 7; i++) { let a = i * .9 + .3, px = 276 + Math.cos(a) * 90, py = 350 + Math.sin(a) * 90; x.strokeStyle = '#ffe9b0'; x.shadowColor = '#ffb13d'; x.shadowBlur = 14; x.lineWidth = 2.6; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 9; k++) { px += Math.cos(a) * 26 + (h1(i * 9 + k) - .5) * 34; py += Math.sin(a) * 26 + (h1(i * 7 + k + 40) - .5) * 34; x.lineTo(px, py); } x.stroke(); }
  x.globalCompositeOperation = 'source-over'; x.shadowColor = o.ray; x.shadowBlur = 46; const s = o.sz; for (let k = 0; k < 2; k++) x.drawImage(o.img, 276 - s / 2, 350 - s / 2, s, s); x.shadowBlur = 0;
  for (let i = 0; i < 90; i++) { x.fillStyle = i % 3 ? '#ffd27acc' : '#ffffffcc'; const r = h1(i + 1) * 2.4; x.beginPath(); x.arc(46 + h1(i + 71) * 460, 150 + h1(i + 91) * 400, r, 0, 7); x.fill(); }
  g = x.createLinearGradient(0, 150, 0, 550); g.addColorStop(.6, '#0000'); g.addColorStop(1, '#000a'); x.fillStyle = g; x.fillRect(46, 150, 460, 400); x.restore();
  x.lineWidth = 8; x.strokeStyle = gold(146, 554); x.strokeRect(44, 148, 464, 404); x.lineWidth = 2; x.strokeStyle = '#0009'; x.strokeRect(50, 154, 452, 392);
  x.fillStyle = '#f0e2c2'; x.fillRect(38, 574, 476, 176); x.strokeStyle = gold(574, 750); x.lineWidth = 4; x.strokeRect(38, 574, 476, 176);
  x.fillStyle = '#23160a'; x.font = '19px VInter'; o.txt.forEach((l, i) => { x.font = i ? '18px VInter' : 'bold 19px VInter'; x.fillText(l, 52, 597 + i * 25, 448); }); x.fillRect(52, 716, 448, 1.5); x.font = 'bold 21px VInter'; x.textAlign = 'right'; x.fillText(o.st, 500, 734); return c;
}
function drawBack() { const c = document.createElement('canvas'); c.width = 552; c.height = 800; const x = c.getContext('2d'); let g = x.createRadialGradient(276, 400, 30, 276, 400, 500); g.addColorStop(0, '#5a2a10'); g.addColorStop(.5, '#2a1108'); g.addColorStop(1, '#0c0504'); x.fillStyle = g; x.fillRect(0, 0, 552, 800);
  x.strokeStyle = '#d9a441'; x.lineWidth = 14; x.strokeRect(10, 10, 532, 780); x.lineWidth = 3; x.strokeRect(34, 34, 484, 732); for (const [a, b, w] of [[190, 250, 8], [168, 228, 2.5], [120, 160, 3]]) { x.lineWidth = w; x.beginPath(); x.ellipse(276, 400, a, b, 0, 0, 7); x.stroke(); }
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; x.lineWidth = i % 4 ? 1.5 : 4; x.beginPath(); x.moveTo(276 + 126 * Math.cos(a), 400 + 166 * Math.sin(a)); x.lineTo(276 + 162 * Math.cos(a), 400 + 220 * Math.sin(a)); x.stroke(); }
  x.font = '150px VCinzel'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f0cf7f'; x.fillText('V', 276, 412); return c; }
// ---- sons
let ac, snd = {};
async function audio() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); await Promise.all(Object.keys(A.snd).map(async k => { const s = atob(A.snd[k]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); snd[k] = await ac.decodeAudioData(b.buffer); })); } else await ac.resume(); }
let live = []; const stopSnd = () => { live.forEach(n => { try { n.stop(); } catch {} }); live = []; };
function play(k, at, v, rate) { if (!snd[k]) return; const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = snd[k]; n.playbackRate.value = rate; g.gain.value = v; n.connect(g).connect(ac.destination); n.start(ac.currentTime + Math.max(0, at)); live.push(n); }
// ---- boucle et boutons
let onEnd = null, t0 = null, speed = 1, raf = 0, seen = true, ready = false, now_ = null, queue = []; const say = m => { $('#msg').textContent = m; };
const clearTxt = () => { for (const i of ['#kind', '#name', '#atk', '#dmg']) txt(i, 0); };
// affiche la scène id à l'instant t (t < 0 : plateau au repos)
function show(id, t, c) { OX = 0; if (t < 0 || !id) { frame(NEUTRAL, c, lit => rest(lit), () => drawPts()); return; } OX = id === 'fusion' ? -OFF : (SCENES[id].ox || 0); if (id === 'fusion') statAt = TG; id === 'fusion' ? fusion(t, c) : SCENES[id].draw(t, c); }
const endOf = id => id === 'fusion' ? END : SCENES[id].end;
function tick(now) {
  raf = 0; if (!seen || document.hidden || !ready) return; const c = now / 1000; let t = t0 == null ? -1 : (now - t0) / 1000 * speed;
  if (now_ && t > endOf(now_)) { t = endOf(now_); if (mode === 'play' && (now - t0) / 1000 * speed > t + (onEnd ? 0 : .25)) { if (onEnd) { const f = onEnd; onEnd = null; show(now_, t, c); now_ = null; t0 = null; mode = 'idle'; clearTxt(); f(); raf = requestAnimationFrame(tick); return; } else if (queue.length) { start(queue.shift()); t = 0; } else { mode = 'done'; mark(); say('Touche une autre animation, ou la même pour la revoir.'); } } }
  show(now_, t, still ? 1 : c); if (!still || mode === 'play') raf = requestAnimationFrame(tick);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
const mark = () => document.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', mode === 'play' && b.dataset.s === now_));
function setMode(m) { mode = m; clearTxt(); mark(); kick(); }
const knob = () => { $('#knob').style.left = split * 100 + '%'; };
async function start(id) {
  stopSnd(); now_ = id; setMode('play'); const st = t0 = performance.now(); say((id === 'fusion' ? 'Invocation Fusion' : SCENES[id].name) + (queue.length ? ' (' + (LIST.length - queue.length) + ' sur ' + LIST.length + ')' : ''));
  { const b = document.querySelector(`.chips [data-s="${id}"]`), c = $('.chips'); if (b) c.scrollTo({ left: b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); }
  try { await audio(); if (t0 !== st) return; const lag = (performance.now() - st) / 1000; for (const [k, at, v = .9, lead = 0] of id === 'fusion' ? [['act_spell', .05, .6], ['sum_fusion', FLASH, 1, .98], ['sum_big', HIT, .9, .88]] : SCENES[id].snd) { const d = at / speed - lead - lag; if (d > -.35) play(k, d, v, 1); } } catch { say('Le son n’a pas pu se lancer sur cet appareil.'); }
}
// joue une scène en 3D et attend sa fin ; toucher l'écran la passe
const play3D = id => new Promise(ok => { onEnd = ok; start(id); });
const skip3D = () => { if (onEnd && t0 != null) { t0 = performance.now() - endOf(now_) * 1000 / speed; stopSnd(); } };
const sfx = (k, v = .9, d = 0) => { if (ac && snd[k]) play(k, d, v, 1); };
const act = {
  all() { queue = LIST.map(l => l[0]); start(queue.shift()); },
  big() { stage.classList.toggle('big'); document.body.style.overflow = stage.classList.contains('big') ? 'hidden' : ''; kick(); },
  slow() { if (mode === 'play' && t0 != null) { const n = performance.now(), t = (n - t0) * speed; speed = speed === 1 ? .4 : 1; t0 = n - t / speed; stopSnd(); } else speed = speed === 1 ? .4 : 1; document.querySelectorAll('[data-a=slow]').forEach(b => { b.setAttribute('aria-pressed', speed !== 1); b.textContent = speed === 1 ? 'Ralenti' : 'Vitesse normale'; }); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a],[data-s]'); if (!b || !ready) return; if (b.dataset.s) { queue = []; start(b.dataset.s); } else act[b.dataset.a](); });
const zoneAt = (x, y) => { let b = null, m = .1; for (const f of FIELD) { const p = proj(Z(f.col, f.row)), d = Math.hypot(p[0] - x, (1 - p[1] - y) * IH / IW * 1); if (d < m * .45) { m = d / .45; b = f; } } return b; };
const drag = e => { if (mode !== 'cmp') return; const r = $('.in').getBoundingClientRect(), rot = stage.classList.contains('big') && innerHeight > innerWidth; split = cl(rot ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width, .02, .98); knob(); kick(); };
let down = false; stage.addEventListener('pointerdown', e => { if (e.target.closest('button,.ui *')) return; down = true; try { stage.setPointerCapture(e.pointerId); } catch {} drag(e); }); stage.addEventListener('pointermove', e => { if (down) drag(e); }); for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { down = false; });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && stage.classList.contains('big')) act.big(); if (mode === 'cmp' && /^Arrow(Left|Right)$/.test(e.key)) { split = cl(split + (e.key === 'ArrowRight' ? .03 : -.03), .02, .98); knob(); kick(); } });
const vis = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (seen) kick(); }); vis.observe(stage); document.addEventListener('visibilitychange', kick); addEventListener('resize', kick);
cv.addEventListener('webglcontextlost', () => { ready = false; say('L’affichage 3D s’est arrêté : recharge la page.'); });
const img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
(async () => {
  await Promise.all([document.fonts.load('32px VCinzel'), document.fonts.load('18px VInter')]);
  const n = ['base', 'fire', 'line', 'fus', 'opp', 'old', 'dragon', 'loup', 'flamme', 'aile', 'eclair', 'lune', 'epees', 'couronne', 'tour'], I = Object.fromEntries(await Promise.all(n.map(async k => [k, await img(A[k])])));
  for (const k of n.slice(0, 6)) T[k] = tex(I[k]);
  const M = ['#4a2510', '#a8662c', '#5c3012', '#b87634', '#3c1d0b'], ex = 'Carte d’exemple inventée pour cet aperçu.';
  const mk = (k, name, lv, frame, sky, ray, im, sz, txt, st, bolts, fx) => { const c = drawCard({ name, lv, frame, sky, ray, img: I[im], sz, txt: [txt, ...(fx || [ex])], st, bolts }), n = (st || '').match(/\d+/g) || []; T[k] = tex(c, 1); CARDS[k] = { k, name, lv, type: txt, fx: (fx || [ex]).join(' '), atk: +n[0] || 0, def: +n[1] || 0, url: c.toDataURL('image/webp', .9), col: frame[1] }; };
  mk('fusion', 'Dragon d’Obsidienne', 8, ['#2b1245', '#7a3fb0', '#3b1a63', '#8d54c2', '#241038'], ['#ffd98a', '#b14dff', '#3d1180', '#0c0420'], '#c07bff', 'dragon', 330, '[Dragon / Fusion / Effet]', 'ATK 3000   DEF 2500', 1, ['1 « Loup de Braise » + 1 « Âme des Flammes »', ex]);
  mk('matA', 'Loup de Braise', 4, M, ['#ffce7a', '#d1491a', '#4a0f0a', '#140404'], '#ff8a3c', 'loup', 300, '[Bête / Effet]', 'ATK 1800   DEF 1000');
  mk('matB', 'Âme des Flammes', 4, M, ['#fff1b0', '#e8921c', '#5a2408', '#160702'], '#ffc14a', 'flamme', 290, '[Pyro / Effet]', 'ATK 1500   DEF 1700');
  mk('foe', 'Aile du Néant', 4, M, ['#bfe6ff', '#2f7bd6', '#0d2456', '#040814'], '#6fb8ff', 'aile', 300, '[Bête Ailée / Effet]', 'ATK 1200   DEF 400');
  mk('synchro', 'Foudre d’Aurore', 8, ['#8f959c', '#f4f6f8', '#b9c0c7', '#ffffff', '#8b9199'], ['#ffffff', '#7dffc0', '#0d6a4a', '#03150f'], '#9dffd6', 'eclair', 300, '[Tonnerre / Synchro / Effet]', 'ATK 2800   DEF 2000', 1);
  mk('xyz', 'Lune Abyssale', 4, ['#050507', '#2c2c34', '#0b0b0e', '#3a3a44', '#040405'], ['#ffe9a8', '#c98a1c', '#2a1a4a', '#040208'], '#ffcf6a', 'lune', 290, '[Magicien / Xyz / Effet]', 'ATK 2500   DEF 2100');
  mk('link', 'Gardien des Lames', 0, ['#0a2c66', '#2f74c8', '#12407f', '#4a92e0', '#082350'], ['#e2f6ff', '#36a8ff', '#0a3a8a', '#020c22'], '#6cc6ff', 'epees', 310, '[Guerrier / Lien / Effet]', 'ATK 2300   LIEN-2');
  mk('rituel', 'Roi du Sceau', 7, ['#1c3f7a', '#6d9be0', '#2a559a', '#8bb4ee', '#17346a'], ['#fff3c4', '#5f8dff', '#1a2a86', '#060a26'], '#8db4ff', 'couronne', 300, '[Démon / Rituel / Effet]', 'ATK 2700   DEF 2400');
  mk('magie', 'Appel du Brasier', 0, ['#04463f', '#1c9a8a', '#0a5f55', '#2bb3a0', '#033a34'], ['#fffbd0', '#35e0b8', '#0a5a58', '#021a1a'], '#66ffd8', 'flamme', 290, '[Carte Magie]', '', 0, ['Tous les monstres que vous contrôlez', 'gagnent 500 ATK.']);
  mk('piege', 'Tour des Maudits', 0, ['#4a0f33', '#b03a80', '#661a48', '#c94d95', '#3c0a28'], ['#ffd6ec', '#e0368c', '#5a0a3e', '#18020f'], '#ff6db8', 'tour', 290, '[Carte Piège]', '', 0, ['Lorsque votre adversaire active une carte :', 'annulez l’activation, et détruisez cette carte.']);
  mk('voile', 'Voile du Néant', 0, ['#4a0f33', '#b03a80', '#661a48', '#c94d95', '#3c0a28'], ['#e6dcff', '#7a3cff', '#1d0a4a', '#05020f'], '#b48cff', 'lune', 280, '[Carte Piège]', '', 0, ['Lorsqu’une Carte Magie est activée :', 'annulez l’activation.']);
  mk('rite', 'Rite des Deux Flammes', 0, ['#04463f', '#1c9a8a', '#0a5f55', '#2bb3a0', '#033a34'], ['#fff0c0', '#b14dff', '#2a1070', '#07021a'], '#d0a0ff', 'dragon', 280, '[Carte Magie]', '', 0, ['Invoquez par Fusion 1 Monstre Fusion en', 'utilisant des monstres de votre Terrain.']);
  T.back = tex(drawBack(), 1); CARDS.back = { url: drawBack().toDataURL('image/webp', .9) }; { const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 64; i++) { x.fillStyle = ['#d8cdb8', '#a89c86', '#e6dcc8', '#8f8470'][(i * 7 + (i >> 2)) % 4]; x.fillRect(0, i * 4, 8, 3); x.fillStyle = '#4a4236'; x.fillRect(0, i * 4 + 3, 8, 1); } T.edge = tex(c, 1); }
  Object.assign(window, { V: { DUO: 1, OFF, PX, FK, stack, T, P, MID, SY, TG, C0, FACE, FLAT, FX, D, H, CS, SN, Z, ss, cl, mix, h1, put, card, laid, rest, frame, drawPts, ringFx, beamFx, raysFx, txt, stats, cur: () => cur, still, setStat: p => { statAt = p; }, dmgAt: p => { const q = proj(p), e = $('#dmg'); e.style.left = q[0] * 100 + '%'; e.style.top = (1 - q[1]) * 100 - 14 + 'cqh'; } } }); buildScenes(window.V);
  Duo.init({ VW, OFF, playing: () => mode === 'play', CARDS, A, proj, Z, play3D, skip3D, sfx, audio, setField: f => { FIELD = f; }, GALLERY, kick, setMode, stage, zoneAt, setStat: p => { statAt = p; }, stopSnd, IW, IH, idle: () => { stopSnd(); onEnd = null; now_ = null; t0 = null; queue = []; mode = 'idle'; clearTxt(); mark(); kick(); } });
  ready = true; window.__r = (id, t, c) => { ready = false; mode = id === 'cmp' ? 'cmp' : 'play'; stage.classList.toggle('cmp', id === 'cmp'); clearTxt(); show(id === 'cmp' || id === 'idle' ? null : id, id === 'cmp' || id === 'idle' ? -1 : t, c); }; if (location.hash !== '#test') kick();
})().catch(e => { say('Impossible de charger l’aperçu : ' + e.message); });
}
