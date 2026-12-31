const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform float t;uniform vec2 asp;uniform int mode;uniform int shape;uniform vec3 col;uniform float prog;uniform int kind;uniform int theme;uniform vec2 cc;uniform float cw;
vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 m289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 perm(vec4 x){return m289(((x*34.)+1.)*x);}
float sn(vec3 v){const vec2 C=vec2(1./6.,1./3.);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g,l.zxy);vec3 i2=max(g,l.zxy);
vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-.5;i=m289(i);vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
vec4 j=p-49.*floor(p*(1./49.));vec4 x_=floor(j*(1./7.));vec4 y_=floor(j-7.*x_);vec4 x=(x_*2.+.5)/7.-1.;vec4 y=(y_*2.+.5)/7.-1.;vec4 h=1.-abs(x)-abs(y);
vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;vec3 g0=vec3(a0.xy,h.x);vec3 g1=vec3(a0.zw,h.y);vec3 g2=vec3(a1.xy,h.z);vec3 g3=vec3(a1.zw,h.w);
vec4 n=1.79284291400159-.85373472095314*vec4(dot(g0,g0),dot(g1,g1),dot(g2,g2),dot(g3,g3));g0*=n.x;g1*=n.y;g2*=n.z;g3*=n.w;
vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;return 42.*dot(m*m,vec4(dot(g0,x0),dot(g1,x1),dot(g2,x2),dot(g3,x3)));}
float fbm(vec3 p){float f=0.,a=.5;for(int i=0;i<5;i++){f+=a*sn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return f;}
float sdSeg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
float sdBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 fireRamp(float x){x=clamp(x,0.,1.4);vec3 c=mix(vec3(.25,.02,.0),vec3(.95,.22,.02),smoothstep(.05,.45,x));c=mix(c,vec3(1.,.62,.12),smoothstep(.4,.8,x));c=mix(c,vec3(1.,.93,.7),smoothstep(.85,1.3,x));return c*(.4+x);}
void main(){vec2 p=v*asp;float d;vec3 q;float R=shape==0?.81:.74;
 if(shape==0){float r=length(p);float a=atan(p.y,p.x);d=r-R;q=vec3(cos(a),sin(a),0.);}
 else if(shape==1){d=sdBox(p,vec2(asp.x*.62,asp.y*.68),.05);q=vec3(p,0.);}
 else{ // flèche : arc de cercle + pointe
  vec2 cc=vec2(0.,-2.1);float R2=2.55;vec2 rp=p-cc;float an=atan(rp.x,rp.y);float a0=-.62,a1=.56;
  float ca=clamp(an,a0,a1);vec2 on=cc+R2*vec2(sin(ca),cos(ca));d=length(p-on);
  vec2 tip=cc+R2*vec2(sin(a1+.06),cos(a1+.06));vec2 tg=normalize(vec2(cos(a1),-sin(a1)));vec2 nm=vec2(-tg.y,tg.x);
  d=min(d,min(sdSeg(p,tip,tip-tg*.2+nm*.13),sdSeg(p,tip,tip-tg*.2-nm*.13)));
  d-=.015;q=vec3(p,0.);}
 vec3 c=vec3(0.);float al=0.;
 if(mode==0){ // FEU : langues de flamme lentes et douces + braises
  float ang=shape==0?atan(p.y,p.x):0.;
  vec3 fp=shape==0?vec3(q.xy*1.5,d*2.2-t*1.25):vec3(p.x*1.9,p.y*1.4-t*1.35,t*.22);
  vec3 w=vec3(sn(fp*1.1+vec3(0.,0.,t*.2)),sn(fp*1.1+vec3(7.3,2.1,t*.15)),0.)*.55;
  float big=sn(fp+w)*.5+.5;float det=fbm(fp*3.1+w*2.)*.5+.5;
  float n=big*.72+det*.38;
  float reach=shape==0?.15:.27; if(shape==2) reach=.3; if(shape==1) reach*=.7+.8*clamp(p.y/asp.y*.5+.6,0.,1.2);
  float h=max(d,0.);
  float f=clamp(n*1.6-.34-h/reach,0.,1.2)*smoothstep(-.045,-.008,d);
  float coal=exp(-pow((d+.012)/.02,2.))*(.25+.75*big*det);
  float e=pow(f,1.15)*1.25+coal*.6;
  c=fireRamp(e);al=smoothstep(.03,.4,e);
  float bloom=exp(-max(d,0.)*9.)*.38*smoothstep(-.05,0.,d);c+=vec3(1.,.32,.04)*bloom*(1.-al);al=max(al,bloom*.6);
  float emb=pow(max(0.,sn(vec3(q.xy*11.,t*.5)+vec3(0.,0.,d*9.-t*2.2))),16.)*(1.-smoothstep(.12,.4,d))*step(.05,d)*10.;
  c+=vec3(1.,.6,.2)*emb;al=max(al,clamp(emb,0.,1.));
 } else if(mode==1){ // EAU : tube de liquide en relief qui coule, reflets et gouttes
  float wob=sn(vec3(q.xy*2.5,t*.6))*.012;float band=shape==2?.07:.06;float u=(shape==2?d+.015:d-wob)/band;
  float in_=(1.-smoothstep(.94,1.06,abs(u)));
  float z=sqrt(max(0.,1.-u*u));
  vec2 rd=shape==0?normalize(p):normalize(p+.0001);if(shape==2) rd=vec2(0.,1.);
  vec3 N=normalize(vec3(rd*u,z));vec3 L=normalize(vec3(-.5,.65,.6));
  float dif=clamp(dot(N,L),0.,1.);float spec=pow(clamp(dot(reflect(-L,N),vec3(0.,0.,1.)),0.,1.),22.);
  float fres=pow(1.-z,3.);
  float flow=shape==0?atan(p.y,p.x)*4.-t*1.3:shape==2?p.x*5.-t*3.:(p.x-p.y)*5.-t*1.3;
  float rip=fbm(vec3(flow,u*1.5,t*.4))*.5+.5;
  float caus=pow(abs(sin(flow*2.+rip*6.)*sin(u*5.+rip*8.+t)),6.);
  vec3 deep=vec3(0.,.05,.2),light=vec3(.08,.5,1.);
  c=mix(deep,light,dif*.75+rip*.35)+vec3(.6,.9,1.)*caus*.8*z+vec3(.75,.97,1.)*fres*.9+vec3(1.)*spec*(.6+1.4*rip);
  c*=in_;al=in_*(.5+.5*max(fres,spec));c=c/max(al,.01)*in_*.9;
  float halo=exp(-max(abs(u)-1.,0.)*band*30.)*.3;c+=vec3(.05,.45,1.)*halo*(1.-in_);al=max(al,halo*.7);
  float drop=0.;for(int k=0;k<5;k++){float fk=float(k);float ph=fract(t*.35+fk*.23);float aa=fk*1.256+floor(t*.35+fk*.23)*2.1;
   vec2 dp=(shape==0?vec2(cos(aa),sin(aa))*(.74+band+ph*.16):vec2(sin(aa)*asp.x*.74,cos(aa*1.7)*asp.y*.8))+vec2(0.,ph*ph*-.05);
   float dd=length(p-dp);drop+=(1.-smoothstep(.006,.016,dd))*(1.-ph);}
  c+=vec3(.75,.95,1.)*drop;al=max(al,clamp(drop,0.,1.));
 } else if(mode==2){ // FOUDRE : arcs électriques nets qui sautent + plasma
  float g=0.;float seg=floor(t*11.);
  for(int k=0;k<3;k++){float fk=float(k);float s=seg+fk*31.;
   vec3 lp=shape==0?vec3(q.xy*3.,s*.61+fk*9.):vec3(p*3.,s*.61+fk*9.);
   float off=sn(lp)*.05+sn(lp*3.7)*.022+sn(lp*9.)*.008;
   float dd=abs(d-off-.01);
   float ang=shape==0?atan(p.y,p.x):(p.x*.8+p.y);float sweep=smoothstep(.15,.6,sin(ang*1.+s*1.7+fk*2.1)*.5+.5);
   g+=(.003/(dd+.0012)+.02/(dd*6.+.05))*sweep;}
  float plasma=exp(-pow(d/.03,2.))*(.35+.3*fbm(vec3(q.xy*5.,t*2.)));
  c=vec3(.5,.38,1.)*g*.9+vec3(1.)*pow(g*.35,2.)+vec3(.3,.2,.85)*plasma;al=clamp(max(max(c.r,c.g),c.b),0.,1.);
 } else if(mode==4){ // INVOCATION : pilier de lumière, anneau au sol, motif du type, étincelles ; thème d'archétype
  vec2 q2=p-cc; float pr=clamp(prog,0.,1.); float env=smoothstep(0.,.14,pr)*(1.-smoothstep(.6,1.,pr));
  vec3 base=col; float up=smoothstep(-cw*1.5,-cw*.9,q2.y);
  float wx=cw*(.45+.55*sin(min(pr*2.,1.)*1.5708)); float beam=exp(-pow(q2.x/wx,2.))*up;
  float streak=fbm(vec3(q2.x*6./cw,q2.y*1.2/cw-t*7.,t*.5))*.5+.5;
  float core=exp(-pow(q2.x/(wx*.22),2.))*up;
  vec3 c1=base*beam*(.45+.9*streak)+mix(base,vec3(1.),.75)*core*.85;
  vec2 e=vec2(q2.x,q2.y*2.6); float r=length(e); float rr=cw*(1.1+pr*2.4); c1+=base*exp(-pow((r-rr)/(cw*.1),2.))*(1.-pr)*1.8;
  if(kind==1){ float an=atan(e.y,e.x); float sw=sin(an*3.-r/cw*2.2-t*9.); c1+=base*smoothstep(.55,1.,sw)*exp(-r/(cw*2.4))*1.5; }
  if(kind==2){ for(int k=0;k<3;k++){ float yy=-cw*.8+fract(pr*1.6+float(k)*.33)*cw*8.; vec2 e2=vec2(q2.x,(q2.y-yy)*3.2); c1+=vec3(.85,1.,.92)*exp(-pow((length(e2)-cw*1.15)/(cw*.07),2.))*1.3; } }
  if(kind==3){ for(int k=0;k<3;k++){ float aa=t*5.5+float(k)*2.094; vec2 o=vec2(cos(aa)*cw*1.9,sin(aa)*cw*.72); c1+=base*exp(-length(q2-o)/(cw*.13))*1.6; } c1+=base*exp(-pow((length(vec2(q2.x,q2.y*2.64))-cw*1.9)/(cw*.04),2.))*.55; }
  if(kind==4){ float an=atan(q2.y,q2.x); float sec=floor(an/.785398+.5)*.785398; vec2 dr=vec2(cos(sec),sin(sec)); float al2=dot(q2,dr), sd=abs(dot(q2,vec2(-dr.y,dr.x)));
    float ch=fract(al2/(cw*.9)-t*2.4); c1+=base*smoothstep(.16,0.,abs(ch-.5-sd/(cw*.9)))*step(cw*1.,al2)*(1.-smoothstep(cw*2.6,cw*3.6,al2))*1.3; }
  if(kind==5){ float an=atan(e.y,e.x); c1+=base*exp(-pow((r-cw*2.)/(cw*.05),2.))*(.5+step(.75,fract(an*6./6.2832*6.+t*.6))); }
  vec2 gs=vec2(q2.x/(cw*.2),(q2.y-t*cw*5.)/(cw*.2)); vec2 g=floor(gs); float hh=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5); vec2 ff=fract(gs)-.5;
  c1+=mix(base,vec3(1.),.5)*step(.92,hh)*exp(-dot(ff,ff)*30.)*exp(-pow(q2.x/(cw*1.7),2.))*up*1.4;
  if(theme==1){ float zz=q2.x-(sn(vec3(q2.y*2.2/cw,floor(t*16.),1.))*wx*.9); c1+=vec3(.75,.9,1.)*(.006/(abs(zz)/cw+.006))*up*exp(-pow(q2.x/(cw*1.4),2.))*.5; }
  if(theme==2){ vec2 st=fract(gs*.5)-.5; float star=max(0.,1.-abs(st.x)*12.)*max(0.,1.-abs(st.y)*60.)+max(0.,1.-abs(st.y)*12.)*max(0.,1.-abs(st.x)*60.); c1+=vec3(.9,.8,1.)*star*step(.85,hh)*up*1.5; }
  if(theme==3||theme==4){ float fl=fbm(vec3(q2.x*3./cw,q2.y*1.4/cw-t*4.,t*.3))*.5+.5; float fm=clamp(fl*1.6-.5-max(0.,q2.y+cw*.8)/(cw*7.),0.,1.2)*exp(-pow(q2.x/(wx*1.6),2.))*up; vec3 fc=fireRamp(fm*1.2); c1+=(theme==3?fc.brg*vec3(1.,.35,.45)+fc*.4:fc)*1.1; }
  if(theme==5){ float fl=fbm(vec3(q2.x*3.5/cw,q2.y*1.3/cw-t*4.5,t*.4))*.5+.5; float fm=clamp(fl*1.7-.55-max(0.,q2.y+cw*.8)/(cw*6.),0.,1.2)*exp(-pow(q2.x/(wx*1.8),2.))*up; vec3 fc=fireRamp(fm*1.25)*vec3(1.,.42,.32); c1=c1*(1.-.45*core)+fc*1.25+vec3(.25,0.,.02)*beam; }
  if(theme==6){ vec2 lg=vec2(q2.x/(cw*.34),(q2.y-t*cw*1.6)/(cw*.34)); vec2 li=floor(lg); float lh=fract(sin(dot(li,vec2(27.1,61.7)))*43758.5); vec2 lf=fract(lg)-.5; float la=lh*6.28+t*2.; lf=mat2(cos(la),-sin(la),sin(la),cos(la))*lf;
    float leaf=smoothstep(.06,.0,length(lf*vec2(1.,2.6))-.18)*step(.78,lh)*exp(-pow(q2.x/(cw*1.8),2.))*up; c1+=mix(vec3(.35,1.,.4),vec3(1.,.7,.85),step(.93,lh))*leaf*1.3; c1+=vec3(.2,.6,.25)*beam*.4; }
  if(theme==7){ float an=atan(q2.y,q2.x); float ry=pow(abs(sin(an*9.+t*1.6)),18.)*exp(-length(q2)/(cw*1.6)); c1+=vec3(1.,.78,.32)*ry*1.6+vec3(1.,.9,.6)*exp(-length(q2)/(cw*.35))*.8; }
  float edge=(1.-smoothstep(.6,1.,abs(v.x)))*smoothstep(-1.,-.8,v.y)*(1.-smoothstep(.85,1.,v.y)); // fondu aux bords de la toile
  c=c1*env*edge; al=clamp(max(max(c.r,c.g),c.b),0.,1.);
 } else { // NÉON : tube de verre lumineux
  float fl=.92+.08*sin(t*7.)*sin(t*13.1)+(step(.985,fract(sin(floor(t*20.)*7.1)*91.3))*-.6);
  float tube=exp(-pow(abs(d)/.012,2.));float core=exp(-pow(abs(d)/.004,2.));
  float halo=exp(-abs(d)*16.)*.6+exp(-abs(d)*45.)*.6;
  c=(col*(tube*1.4+halo)+vec3(1.)*core*1.2)*fl;
  float hl=exp(-pow(abs(d+.006)/.002,2.))*.5;c+=vec3(1.)*hl;
  al=clamp(max(max(c.r,c.g),c.b),0.,1.);
 }
 al=min(al,max(max(c.r,c.g),c.b)*1.6);gl_FragColor=vec4(c,al);}`;

// Moteur unique : un seul contexte WebGL dessine tous les effets, puis chaque effet est copié dans sa propre toile.
// local : une toile posée dans la page (anneau d'avatar, flèche) ; suivi : un calque au-dessus du duel qui suit les cartes.
let gl, U, cv0; const SZ = 512;
function init() {
  if (gl !== undefined) return gl; cv0 = document.createElement('canvas'); cv0.width = cv0.height = SZ;
  gl = cv0.getContext('webgl', { premultipliedAlpha: false, alpha: true, preserveDrawingBuffer: true }) || null; if (!gl) return null;
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  try { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    U = n => gl.getUniformLocation(pr, n); U = Object.fromEntries(['t', 'asp', 'mode', 'shape', 'col', 'prog', 'kind', 'theme', 'cc', 'cw'].map(n => [n, U(n)]));
  } catch (e) { gl = null; }
  return gl;
}
const T0 = performance.now();
// dessine un effet de w×h pixels et le copie dans ctx à (x, y, dw, dh)
function paint(ctx, s, w, h, x, y, dw, dh) {
  const k = Math.min(1, SZ / Math.max(w, h)); w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k));
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const a = w / h; gl.uniform2f(U.asp, a > 1 ? a : 1, a > 1 ? 1 : 1 / a); gl.uniform1i(U.mode, s[0]); gl.uniform1i(U.shape, s[1]); gl.uniform3fv(U.col, s[2] || [1, .3, .8]);
  const ex = s[3]; if (ex) { gl.uniform1f(U.prog, ex.loop ? ((performance.now() - ex.t0) % ex.loop) / 1000 : (performance.now() - ex.t0) / ex.ms); gl.uniform1i(U.kind, ex.kind); gl.uniform1i(U.theme, ex.theme); gl.uniform2f(U.cc, ex.cc[0] * (a > 1 ? a : 1), ex.cc[1] * (a > 1 ? 1 : 1 / a)); gl.uniform1f(U.cw, ex.cw * 2 * (a > 1 ? a : 1)); }
  gl.uniform1f(U.t, (performance.now() - T0) / 1000 + 3); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  ctx.drawImage(cv0, 0, SZ - h, w, h, x, y, dw, dh);
}
const locals = new Set(); let raf = 0, last = 0;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = () => Math.min(2, devicePixelRatio || 1);
function frame(now) {
  raf = 0; if (document.hidden) return kick(400);
  if (now - last < 32) return kick(); last = now; // ~30 images/s
  for (const t of locals) {
    if (!t.cv.isConnected) { locals.delete(t); continue; }
    const r = t.cv.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
    const d = DPR(), w = Math.round(t.cv.offsetWidth * d), h = Math.round(t.cv.offsetHeight * d); if (!w || !h) continue;
    if (t.cv.width !== w || t.cv.height !== h) { t.cv.width = w; t.cv.height = h; }
    const c = t.cv.getContext('2d'); c.clearRect(0, 0, w, h); paint(c, t.s, w, h, 0, 0, w, h);
  }
  if (locals.size && !still()) kick();
}
function kick(ms) { if (raf) return; raf = ms ? setTimeout(() => { raf = 0; kick(); }, ms) : requestAnimationFrame(frame); }

// Effets : [mode, forme, couleur] ; mode 0 feu, 1 eau, 2 foudre, 3 néon ; forme 0 anneau, 1 carte, 2 flèche
export const SPECS = {
  'ring-feu': { gl: [0, 0] }, 'ring-maree': { gl: [1, 0] }, 'ring-orage': { gl: [2, 0] }, 'ring-or': { gl: [3, 0, [1, .72, .3]] },
  'ring-lianes': { img: 'img/cos/ring-lianes.webp' }, 'ring-runes': { runes: true },
  'cd-feu': { gl: [0, 1] }, 'cd-eau': { gl: [1, 1] }, 'cd-foudre': { gl: [2, 1] }, 'cd-neon': { gl: [3, 1, [1, .25, .75]] }, 'cd-lianes': { img: 'img/cos/cd-lianes.webp' },
  'inv-yeux-bleus': { inv: 1, col: [.55, .82, 1] }, 'inv-magicien': { inv: 2, col: [.72, .42, 1] }, 'inv-branded': { inv: 3, col: [1, .28, .22] }, 'inv-salamandre': { inv: 4, col: [1, .52, .12] },
  'inv-archdemon': { inv: 5, col: [1, .2, .12] }, 'inv-naturia': { inv: 6, col: [.45, 1, .5] }, 'inv-heros': { inv: 7, col: [1, .62, .2] },
  'ring-emeraude': { gl: [3, 0, [.25, 1, .55]] }, 'cd-saphir': { gl: [3, 1, [.3, .55, 1]] }, 'ar-rubis': { gl: [3, 2, [1, .18, .3]] },
  'ar-flamme': { gl: [0, 2] }, 'ar-torrent': { gl: [1, 2] }, 'ar-eclair': { gl: [2, 2] }, 'ar-or': { gl: [3, 2, [1, .72, .3]] }
};
const RUNES = '<svg class="cfx-runes" viewBox="0 0 98 98" aria-hidden="true"><defs><path id="cfxc" d="M49 49m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0"/></defs><text><textPath href="#cfxc">\ue010 ᚠ ᚢ ᚦ ᚨ ᚱ \ue010 ᚲ ᚷ ᚹ ᚺ ᚾ \ue010 ᛁ ᛃ ᛇ ᛈ ᛉ \ue010 ᛊ ᛏ ᛒ ᛖ</textPath></text></svg>';
// pose l'effet d'un élément marqué data-cfx="id" (anneau : autour, à 175 % de sa taille)
function mount(el) {
  if (el._cfx) return; el._cfx = 1; const s = SPECS[el.dataset.cfx]; if (!s) return;
  if (s.inv) return mountSummon(el, el.dataset.cfx);
  const box = document.createElement(s.img ? 'img' : s.runes ? 'span' : 'canvas'); box.className = 'cfx'; box.setAttribute('aria-hidden', 'true');
  if (s.img) { box.src = s.img; box.alt = ''; } else if (s.runes) box.innerHTML = RUNES;
  el.appendChild(box); if (s.gl && init()) { locals.add({ cv: box, s: s.gl }); kick(); }
}
const KIND = { special: 0, normal: 0, fusion: 1, synchro: 2, xyz: 3, link: 4, ritual: 5 };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// invocation : pilier au-dessus de la carte (b = boîte de la carte à l'écran), joué en même temps que l'animation, sans la rallonger
export function summonFx(sum, b, color, themeId, ms = 1100) {
  if (!b || !init()) return; const th = SPECS[themeId]?.inv ? SPECS[themeId] : null;
  const W = b.w * 3.6, top = Math.max(0, b.y - b.h * 4.2), H = b.y + b.h * .9 - top, L = b.x - W / 2;
  const cv = document.createElement('canvas'); cv.className = 'cfx-sum'; cv.setAttribute('aria-hidden', 'true'); Object.assign(cv.style, { left: L + 'px', top: top + 'px', width: W + 'px', height: H + 'px' });
  document.body.appendChild(cv);
  const cx = 0, cy = 1 - 2 * (b.y - top) / H; // centre de la carte, en coordonnées de la toile (-1..1)
  locals.add({ cv, s: [4, 0, th ? th.col : hex(color || '#f0cf7f'), { t0: performance.now(), ms, kind: KIND[sum] ?? 0, theme: th ? th.inv : 0, cc: [cx, cy], cw: b.w / W }] }); kick(); setTimeout(() => cv.remove(), ms + 40);
}
// aperçu en boucle (page des cosmétiques) : une toile posée dans l'élément
function mountSummon(el, id) { const s = SPECS[id]; const cv = document.createElement('canvas'); cv.className = 'cfx'; el.appendChild(cv); if (init()) { locals.add({ cv, s: [4, 0, s.col, { t0: performance.now(), loop: 1500, kind: 0, theme: s.inv, cc: [0, -.5], cw: .1 }] }); kick(); } }
// flèche d'attaque : toile tournée entre deux points, retirée après ms
export function arrowFx(id, x1, y1, x2, y2, ms) {
  const s = SPECS[id]; if (!s?.gl || !init()) return false;
  const L = Math.hypot(x2 - x1, y2 - y1) * 1.12, H = L / 2.3, cv = document.createElement('canvas'); cv.className = 'cfx-arrow'; cv.setAttribute('aria-hidden', 'true');
  Object.assign(cv.style, { width: L + 'px', height: H + 'px', left: (x1 + x2) / 2 - L / 2 + 'px', top: (y1 + y2) / 2 - H / 2 + 'px', transform: `rotate(${Math.atan2(y2 - y1, x2 - x1)}rad)` });
  document.body.appendChild(cv); locals.add({ cv, s: s.gl }); kick(); setTimeout(() => cv.remove(), ms); return true;
}
// effet de carte en duel : dans la carte, derrière son image (z-index -1) ; les pastilles et les panneaux restent au-dessus
function mountCard(el) {
  if (el._cfx) return; el._cfx = 1; const s = SPECS[el.dataset.cfxF]; if (!s) return;
  const box = document.createElement(s.img ? 'img' : 'canvas'); box.className = 'cfx-card' + (s.img ? ' im' : ''); box.setAttribute('aria-hidden', 'true');
  if (s.img) { box.src = s.img; box.alt = ''; } el.prepend(box);
  if (s.gl && init()) { locals.add({ cv: box, s: s.gl }); kick(); }
}
function scan(root) {
  if (root.nodeType !== 1) return;
  if (root.matches('[data-cfx]')) mount(root); root.querySelectorAll('[data-cfx]').forEach(mount);
  if (root.matches('[data-cfx-f]')) mountCard(root); root.querySelectorAll('[data-cfx-f]').forEach(mountCard);
}
export function start() { new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(scan); }).observe(document.body, { childList: true, subtree: true }); scan(document.body); }
