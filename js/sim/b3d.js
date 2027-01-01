// Plateau 3D du duel (WebGL 2) : décor rendu avec Blender en passes de lumière, flammes, poussière, piles et grandes scènes.
// - la page garde ses cases et ses boutons (ui.js) : ce module donne leur place (la même caméra) et dessine dessous ;
// - pendant une scène, le plateau de la page s'efface et tout est dessiné ici (cartes posées comprises), puis il revient ;
// - sans WebGL 2, en qualité « Légère » ou avec les animations réduites : image fixe du décor et animations de anim.js.
import { S } from '../core.js';
import { play as sfx } from '../audio.js';
import { frCard } from '../frcard.js';
import { artOf } from '../booster.js';
import { GRADE } from '../grade.js';

const CAMS = {
  1: { cam: [2594.2377696507497, 7.345843262113056, 3.134697886195156, 1.1851595557334813, 1287.6500000002673, 0.6390071885451566, 1.4375788627288153], W: 2576, H: 1186, PX: .642, OFF: 0, bowls: [[-2.98, 1.02], [2.98, 1.02]], tag: false },
  2: { cam: [2594.2377696507497, 10.43109743220054, 4.401270998397122, 1.1851595557334813, 1287.6500000002673, 0.6390071885451566, 1.4375788627288153], W: 2576, H: 1186, PX: .642, OFF: 2.74, bowls: [], tag: true }
};
const $ = s => document.querySelector(s);
const reduce = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const quality = () => S.data.settings?.gfx || 'normal';
const lib = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => no(new Error('chargement raté : ' + src)); document.head.appendChild(e); });
let gs; export const gsapReady = () => gs ||= (async () => { await lib('js/vendor/gsap.min.js'); await Promise.all([lib('js/vendor/SplitText.min.js'), lib('js/vendor/CustomEase.min.js')]); })().catch(e => { gs = null; throw e; });
const pic = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image ratée : ' + src)); i.src = src; });

// ---------- place des cases (repère du plateau : x droite, y vers l'adversaire) ----------
// lignes et colonnes dans l'ordre de la page (.srow puis ses enfants)
const PX = CAMS[1].PX, SY = CAMS[1].cam[5], MID = CAMS[1].cam[6], rowY = r => r > 0 ? MID / 2 + (r - 1) * SY : r < 0 ? -MID / 2 + (r + 1) * SY : 0;
const five = r => [-2, -1, 0, 1, 2].map(c => [c * PX, rowY(r)]);
const GRID = [[[-2.08, 1.78, 'p'], ...five(2), [2.08, 1.78, 'p']], [[-1.977, 1.043, 'r'], ...five(1), [1.863, .716]], [[-2.125, .505, 'r'], null, [-PX, 0], null, [PX, 0], null, [2.125, -.505, 'r']], [[-1.866, -.721], ...five(-1), [1.977, -1.043, 'r']], [[-2.19, -1.72, 'p'], ...five(-2), [2.19, -1.72, 'p']]];
const CH = .305, CW = CH * .69;
function projector(C) { const [F, H, D, PIT, CX] = C.cam, SN = Math.sin(PIT), CS = Math.cos(PIT); return (x, y, z = .02) => { const a = y + D, b = z - H, w = a * CS - b * SN; return [(CX + F * x / w) / C.W, .5 - F * (a * SN + b * CS) / w / C.H]; }; }
// feuille de style des cases, calculée par la caméra du décor : la page et la 3D tombent toujours au même endroit
export function layout(tag) {
  const id = 'b3css' + (tag ? 2 : 1); if (document.getElementById(id)) return; const C = CAMS[tag ? 2 : 1], P = projector(C), out = [], pc = v => (v * 100).toFixed(2) + '%';
  for (const ct of tag ? [0, 1] : [0]) GRID.forEach((row, r) => row.forEach((g, c) => { if (!g) return; const x = g[0] + (tag ? (ct ? 1 : -1) * C.OFF : 0), y = g[1], z = g[2] === 'p' ? .5 : .02, hw = g[2] === 'r' ? .21 : g[2] === 'p' ? CW * 1.1 : CW * 1.32, hh = g[2] === 'r' ? .24 : CH * 1.04, a = P(x - hw, y, z), b = P(x + hw, y, z), t = P(x, y + hh, z), m = P(x, y - hh, z);
    const sel = tag ? `#sim.tagm.tagm .tb.tb.tb[data-side="${ct}"]` : '#sim:not(.tagm):not(.x)'; out.push(`${sel} .srow:nth-of-type(${r + 1})>:nth-child(${c + 1}){left:${pc(a[0])};top:${pc(t[1])};width:${pc(b[0] - a[0])};height:${pc(m[1] - t[1])}}`); }));
  const st = document.createElement('style'); st.id = id; st.textContent = `@media (orientation:landscape){${out.join('')}}`; document.head.appendChild(st);
}
// case de la page -> position sur le plateau
function place(el) {
  const z = el?.closest('.sz'), row = z?.parentElement; if (!row?.classList.contains('srow')) return null;
  const rows = [...row.parentElement.children].filter(e => e.classList.contains('srow')), g = GRID[rows.indexOf(row)]?.[[...row.children].indexOf(z)]; if (!g) return null;
  const tb = z.closest('.tb'), ct = tb ? +tb.dataset.side : 0; return { x: g[0] + (tb ? (ct ? 1 : -1) * CAMS[2].OFF : 0), y: g[1], ct };
}

// ---------- moteur ----------
function engine(cv, A, I) {
const DEF = {}; let near = false; // near : le reflet de la lampe reste près de la carte (sinon une autre case semble allumée)
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const [F, H, D, PIT, CX, SY, MID] = A.cam, TAG = A.tag, VOLC = !!I.lave, NAT = !!I.nature, CTS = TAG ? [-A.OFF, A.OFF] : [0], IW = A.W, IH = A.H, PX = A.PX, AR = (IW / IH).toFixed(4), SN = Math.sin(PIT), CS = Math.cos(PIT);
const TG = [0, -MID / 2, 0]; // case où arrive le monstre Fusion
// temps de la scène (secondes)
const TAIL = .32; // fondu entre la fin d'une scène et le plateau
const FLASH = 2.1, SLAM = 3.6, HIT = 3.92, END = 5.6;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const h1 = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
let OX = 0, OS = [0, 0], RX = .5, LX = 0; /* RX : milieu du terrain à l'écran ; LX : colonne d'arrivée de la carte dans la scène */ const hk = z => 1 - ss(1.3, 2.3, z), VW = { x: .5, y: .5, z: 1 }, OFF = A.OFF;
const proj = (p, ox = OX) => { p = [p[0] + ox, p[1], p[2]]; const y = p[1] + D, z = p[2] - H, w = y * CS - z * SN; return [.5 + ((CX + F * p[0] / w) / IW - VW.x) * VW.z, .5 + (.5 + F * (y * SN + z * CS) / w / IH - VW.y) * VW.z, w]; };

const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) throw new Error('webgl2');
const HDR = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
const HEAD = '#version 300 es\nprecision highp float;\n';
const NOISE = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float na(float x,float y,float n){float i=floor(x),j=floor(y),f=x-i,g=y-j;f=f*f*(3.-2.*f);g=g*g*(3.-2.*g);float a=mod(i,n),b=mod(i+1.,n);return mix(mix(hs(vec2(a,j)),hs(vec2(b,j)),f),mix(hs(vec2(a,j+1.)),hs(vec2(b,j+1.)),f),g);} // bruit autour d'un cercle, sans raccord visible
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
  bg: prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D b,f,l,u,w,rl${VOLC ? ',lm,lt' : NAT ? ',lm' : ''};uniform vec3 k,T1,T2,vw,tz,Lp,Lc,sp;uniform float t,ta,nr;vec2 v2;vec3 d(sampler2D s){return pow(textureLod(s,vec2(v2.x,1.-v2.y),0.).rgb,vec3(2.4))*4.;}
    float f3(vec2 p){float s=0.,a=.54;for(int i=0;i<3;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;} // fumée : 3 couches suffisent à cette échelle
    // relief réel du décor (normales et métal rendus dans Blender) : p = point du plateau, L = lumière ; x = diffus, y = reflet du métal, plus serré que celui de la pierre
    vec2 li(vec3 N,vec3 p,vec3 V,vec3 L,float m){vec3 q=L-p;float d2=dot(q,q);q*=inversesqrt(d2);float h=max(dot(N,normalize(q+V)),0.),a=1./(1.+d2*.9);return vec2(max(dot(N,q),0.)*a,mix(pow(h,14.)*.10,pow(h,38.),m)*a);}
    ${VOLC ? `// thème Volcan : lm = masque (R lave, V lueur, B chaleur des bords), lt = veines sans raccord. Deux phases décalées : la lave coule sans jamais s'étirer
    float hL;vec3 lave(vec2 q,vec2 fd,float ch){vec2 g=(texture(lt,q*.35+vec2(t*.010,-t*.008)).bb-.5)*.16+.055*vec2(ns(q*2.6+vec2(t*.16,-t*.11))-.5,ns(q*2.6+vec2(-t*.13,t*.15)+9.)-.5)+.016*vec2(sin(q.y*13.+t*.9),cos(q.x*11.-t*.8));float a=fract(t*.045),b=fract(a+.5);vec2 q1=q+g-fd*a*.42,q2=q+g-fd*b*.42+.37;vec3 z=mix(texture(lt,q1).rgb,texture(lt,q2).rgb,abs(2.*a-1.));z.g=mix(texture(lt,q1*1.7+.2).g,texture(lt,q2*1.7+.6).g,abs(2.*a-1.));
      float T=z.r*.85+z.g*.32+smoothstep(.2,.8,texture(lt,q*.4+vec2(-t*.006,t*.004)).b+.06*sin(t*.5+q.x*4.))*.40-.27+(ch-.5)*.50;hL=mix(texture(lt,q1,3.).r,texture(lt,q2,3.).r,abs(2.*a-1.))*1.1+texture(lt,q*.4+vec2(-t*.006,t*.004),1.).b*.55;vec3 c=mix(vec3(.012,.004,.004),vec3(.16,.012,.003),smoothstep(0.,.22,T));c=mix(c,vec3(.85,.085,.006),smoothstep(.2,.46,T));c=mix(c,vec3(2.,.42,.025),smoothstep(.44,.7,T));c=mix(c,vec3(3.6,1.35,.14),smoothstep(.66,.95,T));return mix(c,vec3(5.,2.9,.7),smoothstep(.95,1.25,T));}` : ''}
    void main(){vec2 V=v;v2=vw.xy+(V-.5)/vw.z;${NAT ? '{float m=texture(lm,vec2(v2.x,1.-v2.y)).r;v2+=vec2(sin(t*1.15+v2.x*31.+v2.y*17.)+.5*sin(t*2.3+v2.y*60.),.6*cos(t*.95+v2.x*23.-v2.y*29.))*(.0011+.0016*smoothstep(.45,.75,ns(vec2(v2.x*1.6-t*.33,v2.y+t*.05))))*m*m;}' : ''}vec3 A=d(b);bool on=T1.r+T1.g+T1.b+T2.r+T2.g+T2.b>.001;o=vec4(A*k.x+d(l)*k.z,1.);${TAG ? '' : 'o.rgb+=d(f)*k.y;if(on)o.rgb+=d(u)/vec3(.55,.25,1.)*T1+d(w)/vec3(.55,.25,1.)*T2;'}${VOLC ? 'vec3 lk=texture(lm,vec2(v2.x,1.-v2.y)).rgb;{vec2 g=v2*vec2(' + AR + ',1.)*2.2;float mi=smoothstep(.09,.05,abs(v2.y-' + (TAG ? '.531' : '.543') + '))*smoothstep(.5,.4,abs(v2.x-.5));vec2 bo=vec2(0.);float bd=0.,an=0.,bz=1.;vec3 bn=vec3(0.,0.,1.);for(int i=0;i<2;i++){float gz=i==0?.20:.115;vec2 gg=g/gz+float(i)*3.7,id=floor(gg);float a=hs(id+7.),T0=t*(.16+.16*a)+a*9.,cy=floor(T0),f=T0-cy;vec2 c=vec2(hs(id+cy*1.3),hs(id+cy*2.1+4.))*.36+.32,p=gg-id-c;if(hs(id+cy*.7+2.)>.40)continue;float R=(.13+.21*hs(id+cy+5.))*smoothstep(0.,.62,f)*(1.+.05*sin(t*7.+a*9.)),l=length(p)*(1.+.30*(ns(p*11.+id*3.+t*.5)-.5));if(f<.70){float d=l/max(R,1e-3);if(d<1.){bz=sqrt(1.-d*d);bn=normalize(vec3(p/R,bz+.12));bo=-p*gz*bz*.55;bd=smoothstep(1.,.86,d);}else an+=exp(-(d-1.)*7.)*.35*smoothstep(0.,.2,f);}else{float u=(f-.70)/.30,k=(l-R*(1.+u*1.1))/(.020+.035*u),br=smoothstep(.25,.75,ns(p*16.+id));an+=exp(-k*k)*(1.-u)*(1.-u)*(.25+.75*br)*.85+exp(-l*l/(R*R+1e-4)*3.)*pow(1.-u,4.)*.9;}}vec3 L=lave(g+bo,mix(vec2(.12*sin(v2.y*9.),-1.),vec2(1.,.08),mi),lk.b-bd*.30);{vec2 dh=vec2(dFdx(hL),dFdy(hL))*vec2(textureSize(b,0).x)*.0065;vec3 nl=normalize(vec3(dh,1.));nl=normalize(mix(nl,normalize(bn+vec3(nl.xy*.5,0.)),bd));vec3 ld=normalize(vec3(-.45,.62,.62));float df=max(dot(nl,ld),0.),sp_=pow(max(dot(nl,normalize(ld+vec3(0.,-.35,.94))),0.),26.),cr=1.-smoothstep(.15,.75,hL);L=L*(.55+.75*df)+cr*(vec3(.085,.050,.040)*df+vec3(.55,.30,.17)*sp_*.55);L*=mix(1.,.50+.75*bz,bd);L+=bd*(vec3(1.7,.42,.05)*pow(1.-bz,2.5)+vec3(1.3,.85,.45)*pow(max(dot(bn,normalize(ld+vec3(0.,0.,.9))),0.),40.))+vec3(2.7,.55,.035)*an;}float pu=.9+.1*sin(t*1.3+v2.x*7.)*sin(t*.8+v2.y*5.);o.rgb=mix(o.rgb*(1.-.12*lk.g)+A*lk.g*lk.g*vec3(1.9,.52,.10)*pu*k.x,L*(.12+.24*k.x),lk.r)+vec3(.045,.011,.002)*lk.g*lk.g*k.x+(1.-lk.r)*pow(lk.b,1.6)*mix(vec3(.9,.09,.006),vec3(1.9,.48,.05),lk.b)*pu*(.4+.6*k.x);}' : ''}vec2 q=v2*vec2(${AR},1.);float n=f3(q*2.1+vec2(t*.035,-t*.02)+ns(q*3.-t*.03)*.9);float e=smoothstep(.24,.5,abs(v.x-.5))+smoothstep(.36,.5,abs(v.y-.5))*.5;${NAT ? `// soleil à travers les feuillages : taches qui bougent doucement, rayons en biais, brume légère sur les bords
      {vec2 g=v2*vec2(${AR},1.);float h=f3(g*3.1+vec2(sin(t*.16)*.10,cos(t*.13)*.07)),da=smoothstep(.40,.66,h+.10*ns(g*9.+t*.12));o.rgb*=mix(vec3(.80,.86,.84),vec3(1.42,1.33,1.02),da);float u=g.x*.80+g.y*.60,ra=smoothstep(.50,.86,ns(vec2(u*5.5+t*.030,1.7))*.75+ns(vec2(u*13.-t*.05,8.))*.35)*smoothstep(-.1,1.05,v2.y+(.5-v2.x)*.35);o.rgb+=vec3(.072,.066,.038)*ra*k.x*(.45+.55*e);o.rgb+=vec3(.030,.040,.030)*smoothstep(.42,.86,n)*e*k.x;}` : VOLC ? `// fumée : volutes qui montent de la lave, éclairées par en dessous ; presque rien sur les cases
      {vec2 g=v2*vec2(${AR},1.);float a=f3(g*2.6+vec2(sin(t*.07)*.3,-t*.085)+f3(g*1.7-vec2(0.,t*.05))*.9),b=f3(g*5.5+vec2(t*.03,-t*.16)+a*1.4);float sm=smoothstep(.34,.74,a*.72+b*.38)*clamp(e*1.4+lk.r*.30+.04,0.,1.);vec3 fu=vec3(.062,.052,.050)+vec3(.36,.11,.035)*lk.g*lk.g*(.35+.65*b);o.rgb=mix(o.rgb,fu*(.4+.6*k.x),sm*.82);}` : 'o.rgb+=vec3(.085,.056,.022)*smoothstep(.42,.86,n)*(.18+e)*k.x;'}
      vec3 R=texture(rl,vec2(v2.x,1.-v2.y)).rgb,N=vec3(R.xy*2.-1.,0.);N.z=sqrt(max(.02,1.-dot(N.xy,N.xy)));N=normalize(N);float s=(v2.y-.5)*${(IH / F).toFixed(6)},Y=${H.toFixed(5)}*(${CS.toFixed(6)}+s*${SN.toFixed(6)})/(${SN.toFixed(6)}-s*${CS.toFixed(6)}),w_=Y*${CS.toFixed(6)}+${(H * SN).toFixed(6)};vec3 p=vec3((v2.x*${IW.toFixed(1)}-${CX.toFixed(4)})/${F.toFixed(4)}*w_,Y-${D.toFixed(5)},0.),E=normalize(vec3(0.,-${D.toFixed(5)},${H.toFixed(5)})-p),G=mix(vec3(.5,.48,.46),vec3(1.,.72,.38),R.z);
      vec2 e2=li(N,p,E,sp,R.z);if(on){vec2 e1=li(N,p,E,Lp,R.z);vec2 nq=p.xy-Lp.xy;e1.y*=mix(1.,exp(-dot(nq,nq)*1.6),nr);o.rgb+=Lc*(A*e1.x*${TAG ? '3.4' : '.9'}+G*e1.y*.8);}o.rgb+=vec3(1.,.86,.66)*G*e2.y*R.z*.8*k.x;
      ${A.bowls.map(([x, y]) => `o.rgb+=vec3(1.6,.62,.2)*G*li(N,p,E,vec3(${x.toFixed(2)},${y.toFixed(2)},.95),R.z).y*k.y;`).join('')}
      if(ta>.001){vec2 g=vec2(p.x-tz.x,p.y*tz.y);
        float m=smoothstep(2.62,2.3,abs(g.x))*smoothstep(-.04,.1,g.y)*smoothstep(2.35,1.95,g.y),r=length(g*vec2(.8,1.)),wv=exp(-pow((r-tz.z)*2.6,2.));float L=dot(A,vec3(.3,.6,.1))*(.7+.5*dot(N,vec3(-.3,.45,.84)));
        o.rgb+=vec3(1.,.66,.13)*ta*m*(L*2.6+.035+dot(d(l),vec3(.5))*2.2+wv*(.10+L*4.));}}`),
  vie: prog(QUAD, `in vec2 v;out vec4 o;uniform float g,a,o_,t;uniform vec3 C;float el(vec2 p,vec2 c,vec2 r,float w){p-=c;float s=sin(w),k=cos(w);p=mat2(k,-s,s,k)*p/r;return 1.-smoothstep(.86,1.,length(p));}
    void main(){vec2 p=vec2(abs(v.x),v.y);float m=0.;vec3 c=C;if(g<.5){float an=atan(p.y,p.x),l=length(p),R=max(an>-.12?.98*pow(max(cos((an-.66)*1.30),0.),.42):0.,.70*pow(max(cos((an+.66)*1.45),0.),.5)),b=el(p,vec2(0.,.02),vec2(.06,.44),0.),e=1.-smoothstep(R*.80,R*.90,l);m=max(1.-smoothstep(R*.95,R,l),b);c=mix(vec3(.010,.008,.007),C*(.35+.65*l/max(R,.01))*(.55+.45*smoothstep(.10,.35,abs(sin(an*9.)))),e);c+=vec3(.25,.23,.18)*(1.-smoothstep(.025,.045,length(p-vec2(.62,.50))));c=mix(c,vec3(.03,.022,.018),b);}
    else if(g<1.5){float b=el(p,vec2(0.,-.10),vec2(.36,.52),0.),h=el(p,vec2(0.,.50),vec2(.20,.20),0.),l=0.;for(int i=0;i<3;i++){float y=.28-float(i)*.32,x=p.x;l=max(l,(1.-smoothstep(.030,.055,abs(p.y-y-(x-.3)*(.5-float(i)*.45)-.05*sin(t*11.+float(i)*2.1+(v.x>0.?1.6:0.)))))*step(x,.66)*step(.2,x));}m=max(max(b,h),l);c=mix(vec3(.02),C*(.4+.9*(1.-smoothstep(0.,.5,length(v-vec2(-.12,.1)))))+vec3(.6,.7,.55)*(1.-smoothstep(.02,.14,length(v-vec2(-.13,.12)))),b);c*=1.-.7*(1.-smoothstep(.012,.03,p.x))*b;}
    else{float w=.42*pow(max(0.,1.-p.y*p.y),.8)*(1.-.35*p.y);m=(1.-smoothstep(w-.05,w,p.x))*step(abs(p.y),.98);c=C*(.7+.5*p.x)+C*.9*(1.-smoothstep(.015,.05,p.x));c*=.8+.2*sin((p.y-p.x)*26.);}
    m*=a;o=o_>.5?vec4(0.,0.,0.,m):vec4(c*m,m);}`),
  flame: prog(QUAD, NOISE + `in vec2 v;out vec4 o;uniform float t,s,a;void main(){float y=clamp(v.y*.5+.5,0.,1.),x=v.x;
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
    float w=.02+shock*.05,d=(r-shock)/w;z+=(SH*exp(-d*d)+vec3(2.5,1.3,.4)*exp(-d*d*7.))*sa*(.6+.8*na(an*9.071832,t*4.,57.));
    o=vec4(z*(1.-smoothstep(.93,1.,r)),dk*a);}`),
  beam: prog(QUAD, NOISE + `in vec2 v;out vec4 o;uniform float t,a,w;uniform vec3 A,B,H;void main(){float y=clamp(v.y*.5+.5,0.,1.);float x=v.x/w;float st=fb(vec2(v.x*9.,y*1.6-t*5.));
    float c=exp(-x*x*26.),h=exp(-x*x*3.2);vec3 z=H*c+mix(A,B,st*.7)*h*(.2+st*1.);
    o=vec4(z*a*smoothstep(0.,.05,y)*(1.-smoothstep(.55,1.,y))*(1.-smoothstep(.75,1.,abs(v.x))),0.);}`),
  rays: prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform vec2 c;uniform float t,a;uniform vec3 A,B,H;void main(){vec2 p=(v-c)*vec2(${AR},1.);float r=length(p),an=atan(p.y,p.x);
    float s=pow(na(an*4.933803+t*.5,t*.25,31.)*.5+na(an*13.050705-t*.8,3.,82.)*.6,2.6);s+=.12*pow(abs(sin(an*8.+t*.35)),14.);
    vec3 z=mix(B,A,smoothstep(.1,.75,r))*s*exp(-r*1.7)*2.2+H*exp(-r*r*7.)*.7;o=vec4(z*a,0.);}`),
  dark: prog(FULL, 'in vec2 v;out vec4 o;uniform float a;void main(){o=vec4(0.,0.,0.,a);}'),
  card: prog(QUAD, NOISE + `in vec2 v;out vec4 o;uniform sampler2D m;uniform float lit,gl,dis,sh,al,flip,gr;uniform vec3 gc;uniform vec4 uv;void main(){vec2 u=mix(uv.xy,uv.zw,v*.5+.5);if(flip>.5)u.x=1.-u.x;
    vec2 q=abs(v)*vec2(.69,1.)-vec2(.69,1.)+.045;float ed=uv.z-uv.x>.99?length(max(q,0.))-.045:-1.;float aa=fwidth(ed);float in_=1.-smoothstep(-aa,aa,ed);
    vec3 c=pow(texture(m,vec2(u.x,1.-u.y)).rgb,vec3(2.2))*lit;c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.62,.66,.74),gr);
    float sw=(v.x*.55+v.y*.8-sh);c+=c*1.6*exp(-sw*sw*18.)+vec3(.5,.4,.7)*exp(-sw*sw*60.)*.35;
    c+=gc*gl*.42*(.014+.5*smoothstep(-.10,0.,ed)*smoothstep(-.10,0.,ed));
    float n=fb(v*4.+3.)*.75+length(v)*.18;float e=dis*1.25-n;float keep=1.-smoothstep(-.01,.01,e);c+=(vec3(5.,2.2,.6)*smoothstep(-.06,0.,e)+gc*1.3*smoothstep(-.18,-.02,e))*step(.001,dis);
    float a=in_*keep*al;o=vec4(c*a,a);}`),
  shadow: prog(QUAD, 'in vec2 v;out vec4 o;uniform float a;void main(){vec2 q=max(abs(v)-.55,0.)/.45;o=vec4(0.,0.,0.,a*pow(max(0.,1.-length(q)),1.6));}'),
  pt: prog(PROJ + 'layout(location=0)in vec4 p;layout(location=1)in vec4 c;uniform float R;out vec4 k;void main(){gl_Position=pj(p.xyz);gl_PointSize=max(1.,p.w*R/gl_Position.w);k=c;}',
    'in vec4 k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float g=exp(-d*3.5)*(1.-d);o=vec4(k.rgb*k.a*(g+1.8*exp(-d*26.)),0.);}'),
  down: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;s+=min(texture(m,v+d*px).rgb,vec3(12.));}s*=.25;float l=max(s.r,max(s.g,s.b));o=vec4(s*(th>0.?smoothstep(th,th*2.2,l):1.),1.);}`),
  blur: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m;uniform vec2 px;void main(){vec3 s=texture(m,v).rgb*.227;vec2 a=px*1.3846,b=px*3.2308;s+=(texture(m,v+a).rgb+texture(m,v-a).rgb)*.3162+(texture(m,v+b).rgb+texture(m,v-b).rgb)*.0703;o=vec4(s,1.);}`),
  fin: prog(FULL, GRADE + `in vec2 v;out vec4 o;uniform sampler2D m,b1,b2,old;uniform vec4 cam;uniform vec2 c;uniform float rb,fl,split,t;
    vec3 ac(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 u=(v-.5-cam.xy)/cam.z;float cs=cos(cam.w),sn=sin(cam.w);u.x*=${AR};u=mat2(cs,-sn,sn,cs)*u;u.x/=${AR};vec2 q=c+(v-c-cam.xy)/cam.z;q+=(u-(v-.5-cam.xy)/cam.z);
    vec3 z=vec3(0.);if(rb<.002)z=texture(m,q).rgb;else{for(int i=0;i<10;i++){float k=(float(i)+fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5))/10.;vec2 d=(c-q)*rb*k;z+=vec3(texture(m,q+d*1.12).r,texture(m,q+d).g,texture(m,q+d*.88).b);}z/=10.;}
    vec2 px=1./vec2(textureSize(m,0));vec4 M=texture(m,q);vec3 nb=min(texture(m,q+vec2(px.x,0.)).rgb,3.)+min(texture(m,q-vec2(px.x,0.)).rgb,3.)+min(texture(m,q+vec2(0.,px.y)).rgb,3.)+min(texture(m,q-vec2(0.,px.y)).rgb,3.);
    z=max(z+clamp(min(M.rgb,3.)-nb*.25,-.25,.25)*.42*step(rb,.002),0.);float C=M.a; // netteté : rend le détail perdu à l'agrandissement
    vec3 bm=texture(b1,q).rgb*.24+texture(b2,q).rgb*.22+fl*vec3(1.5,1.1,2.);vec2 e=v-.5;
    vec3 env=pow(ac(gr((z+bm)*(1.-dot(e,e)*.75))*1.08),vec3(1./2.2));
    vec3 cd=(z+bm*.6)*2.05;cd=mix(cd,.8+.2*(1.-exp(-(cd-.8)*3.)),step(.8,cd));z=mix(env,pow(cd,vec3(1./2.2)),C);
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
let W = 0, R, CAP = 9999, slow = 0; const T = {}; // CAP : largeur maximale, baissée une fois si le téléphone ne suit pas (slow = durée moyenne d'une image pendant les scènes)
function size() { const w = Math.min(CAP, quality() === 'high' ? 1600 : 1280, Math.max(800, Math.round(cv.offsetWidth * Math.min(2, devicePixelRatio || 1)))); if (w === W) return; if (R) for (const r of Object.values(R)) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); }
  W = w; const h = Math.round(w * IH / IW); cv.width = w; cv.height = h; const q = k => [Math.ceil(w / k), Math.ceil(h / k)]; R = { s: fbo(w, h), a: fbo(...q(4)), a2: fbo(...q(4)), b: fbo(...q(12)), b2: fbo(...q(12)) }; }
// ---- outils de dessin
let cur; const use = p => { cur = p.u; gl.useProgram(p.p); gl.bindVertexArray(vao0); if (cur.vw) gl.uniform3f(cur.vw, VW.x, VW.y, VW.z); return cur; };
const bindT = (list) => list.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(cur[n], i); });
const q4 = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4), to = r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : cv.width, r ? r.h : cv.height); };
// 2 contre 2 : une scène décalée vers un des deux terrains glisse tout entière dans l'image (aucune inclinaison), au lieu d'être penchée par la perspective
const W0 = () => (TG[1] + OS[1] + D) * CS + H * SN, decX = (y, z, h) => TAG ? OS[0] * ((y + OS[1] * h + D) * CS - (z - H) * SN) / W0() : OS[0] * h, pen = v => TAG && OS[0] ? [v[0] + OS[0] / W0() * (v[1] * CS - v[2] * SN), v[1], v[2]] : v;
const quad = (o, x, y, z = o[2]) => { const h = OS[0] || OS[1] ? hk(z) : 0; x = pen(x); y = pen(y); gl.uniform3f(cur.O, o[0] + OX + decX(o[1], o[2], h), o[1] + OS[1] * h, o[2]); gl.uniform3fv(cur.X, x); gl.uniform3fv(cur.Y, y); };
// couleurs prémultipliées ; alpha 0 = lumière ajoutée. L'alpha de l'image garde la place des cartes (1 = carte) : l'étalonnage final ne change pas leurs couleurs
const over = isCard => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, isCard ? gl.ONE : gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
const CH = .305, CW = CH * .69;
// carte : th = inclinaison (0 à plat, FACE = face caméra), yaw = rotation autour de son axe vertical, roll = dans son plan
const FK = F / IH / (2511.6447 / 1113), FACE = Math.atan2(CS, SN);
function card(t, back, o, th, yaw, roll, sc, k = {}) {
  const up = [0, Math.cos(th), Math.sin(th)], n = [0, -Math.sin(th), Math.cos(th)]; let X = [Math.cos(yaw), -Math.sin(yaw) * n[1], -Math.sin(yaw) * n[2]], Y = up;
  const c = Math.cos(roll), s = Math.sin(roll), x = X.map((a, i) => (a * c + Y[i] * s) * CW * sc * (k.kx || 1)), y = Y.map((a, i) => (a * c - X[i] * s) * CH * sc * (k.ky || 1)); X = x; Y = y;
  if (k.shadow) { use(P.shadow); gl.uniform1f(cur.a, k.shadow); const g = 1.28 + o[2] * .5; quad([o[0] + o[2] * .06, o[1] - .015, .004], X.map(a => a * g), Y.map(a => a * g)); q4(); }
  // face visible : signe de la normale projetée
  const a = proj(o), b = proj(o.map((v, i) => v + X[i] * .1)), d = proj(o.map((v, i) => v + Y[i] * .1)), fr = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0;
  use(P.card); bindT([['m', fr ? t : back]]); gl.uniform1f(cur.flip, fr ? 0 : 1); gl.uniform1f(cur.lit, k.lit ?? .5); gl.uniform1f(cur.gl, k.gl || 0); gl.uniform3fv(cur.gc, k.gc || [1.4, .5, 2.8]); gl.uniform1f(cur.dis, k.dis || 0); gl.uniform1f(cur.sh, k.sh ?? 9); gl.uniform1f(cur.al, k.al ?? 1); gl.uniform1f(cur.gr, k.gr || 0); gl.uniform4fv(cur.uv, k.uv || [0, 0, 1, 1]);
  over(!k.deck); quad(o, X, Y); q4(); over();
}
// ---- trajectoires
const C0 = [0, -MID / 2 + .15, 1.0]; let M0 = [-PX, PX].map(x => [x, -MID / 2, .012]);
function orbit(i, t) { // matériau i : décolle, puis spirale jusqu'au centre
  const k = ss(.1, .75, t), g = cl((t - .55) / 1.5), an = (i % 2 ? 0 : Math.PI) + (i >> 1) * .9 + g * g * 11, r = mix(1, .02, Math.pow(g, 1.7)), sp = [C0[0] + Math.cos(an) * r, C0[1] + Math.sin(an) * r * .55, C0[2] + Math.sin(an * .5) * .12 * (1 - g)];
  return M0[i].map((v, j) => mix(v, sp[j], k));
}
// tourbillon : déplacement sans source ni fuite (rotationnel d'un potentiel), les étincelles s'enroulent comme de la fumée au lieu de filer droit
const curl = (x, y, z, t, a) => { const u = x * 2.3 + z * 1.4 + t * .9, v = y * 2.6 - z * 1.1 - t * .7, p = x * 5.1 - y * 3.7 + t * 1.6; return [a * (-Math.sin(u) * Math.sin(v) * 1.1 - .45 * Math.cos(p)), a * (-Math.cos(u) * Math.cos(v) - .6 * Math.cos(p)), a * .5 * Math.sin(p + u)]; };
let np = 0, PM = 1, PA = 1; /* PA : fondu de sortie d'une scène, PM : appliqué aux seules particules de la scène */ const put = (x, y, z, s, r, g, b, a) => { a *= PM; if (np < NP && a > .003) { const h = OS[0] || OS[1] ? hk(z) : 0; buf.set([x + OX + decX(y, z, h), y + OS[1] * h, z, s, r, g, b, a], np * 8); np++; } };
const BR = A.bowls;
// points de lave larges (image 0 à 1, y vers le haut), convertis en points du plateau : d'où partent les projections
const JETS = !VOLC ? [] : (TAG ? [[0.509, 0.962], [0.813, 0.962], [0.226, 0.117], [0.293, 0.117], [0.877, 0.117], [0.162, 0.919], [0.999, 0.651], [0.672, 0.915], [0.956, 0.962], [0.785, 0.132], [0.361, 0.117], [0.054, 0.962], [0.145, 0.117], [0.577, 0.962], [0.5, 0.606], [0.378, 0.904]] : [[0.081, 0.372], [0.864, 0.222], [0.942, 0.326], [0.952, 0.628], [0.999, 0.168], [0.813, 0.947], [0.181, 0.945], [0.887, 0.679], [0.994, 0.962], [0.0, 0.412], [0.227, 0.523], [0.113, 0.949], [0.087, 0.128]]).map(([u, v]) => { const s = (v - .5) * IH / F, Y = H * (CS + s * SN) / (SN - s * CS); return [(u * IW - CX) / F * (Y * CS + H * SN), Y - D]; });
// thème Nature : papillons (g 0), scarabée (g 1), feuilles qui tombent (g 2), chacun avec son ombre
function vie(c) {
  const un = (g, x, y, z, cap, t, bat, col, a) => { const cx = Math.cos(cap), sx = Math.sin(cap), k = Math.max(.12, bat); for (const o of [1, 0]) { use(P.vie); gl.uniform1f(cur.g, g); gl.uniform1f(cur.a, a * (o ? .38 : 1)); gl.uniform1f(cur.o_, o); gl.uniform1f(cur.t, c); gl.uniform3fv(cur.C, col); quad(o ? [x + z * .35, y - z * .30, .03] : [x, y, z], [cx * t * k, sx * t * k, 0], [-sx * t, cx * t, 0]); q4(); } };
  const B = [[.06, .16, .62], [.70, .22, .03], [.62, .58, .26]];
  for (let i = 0; i < 4; i++) { const L = 17 + h1(i + 3) * 9, q = c / L + h1(i + 8), f = q % 1 / .62, n = i * 9.1 + (q | 0) * 3.7; if (f > 1) continue; const P_ = f => { const w = f * L * .62, d = h1(n) < .5 ? -1 : 1; return [d * (-6.4 + 12.8 * f) + Math.sin(w * .9 + n) * .55, (h1(n + 1) * 2 - 1) * 1.3 + Math.sin(w * .6 + n * 2) * .9 + Math.sin(w * 2.3 + n) * .16]; }; const [x, y] = P_(f), [x2, y2] = P_(f + .004); un(0, x, y, .55 + .22 * Math.sin(c * 1.7 + n), Math.atan2(y2 - y, x2 - x) - Math.PI / 2, .125 + h1(n + 5) * .04, Math.abs(Math.cos(c * (8 + h1(i) * 3) + Math.sin(c * 1.3 + i) * 2.5)), B[(n | 0) % 3], ss(0, .04, f) * (1 - ss(.96, 1, f))); }
  { const L = 46, q = c / L + .55, f = q % 1, d = (q | 0) % 2 ? -1 : 1, m = f + .012 * Math.sin(c * .8), g = f => [d * (-3.9 + 7.8 * f), -.02 + (d > 0 ? .42 : -.40) + .06 * Math.sin(f * 40)], [x, y] = g(m), [x2, y2] = g(m + .002); un(1, x, y, .05, Math.atan2(y2 - y, x2 - x) - Math.PI / 2, .10, 1, [.04, .20, .09], ss(0, .03, f) * (1 - ss(.97, 1, f))); }
  for (let i = 0; i < 5; i++) { const L = 9 + h1(i + 30) * 7, q = c / L + h1(i + 33), f = q % 1, n = i * 5.7 + (q | 0) * 2.9, w = c * 1.5 + n; un(2, (h1(n) * 2 - 1) * 5 + f * 1.3 + Math.sin(w) * .28, 1.9 - h1(n + 2) * 2.6 - f * 1.1, Math.max(.04, 1.7 * (1 - f * 1.25)), n + (f < .8 ? f : .8) * 7, .075, f < .8 ? .35 + .65 * Math.abs(Math.cos(w * 1.1)) : .85, h1(n + 7) < .5 ? [.30, .17, .045] : [.13, .19, .045], ss(0, .08, f) * (1 - ss(.9, 1, f))); }
}
function ambient(c) {
  np = 0;
  if (!still) for (let i = 0; i < 190; i++) { // poussière d'or
    const L = 7 + h1(i) * 6, f = (c / L + h1(i + 50)) % 1; put((h1(i + 9) * 2 - 1) * 5.8 + Math.sin(c * .4 + i) * .12, -1.9 + h1(i + 77) * 3.9, .1 + f * 1.3, 10 + h1(i + 3) * 14, ...(VOLC ? [.55, .30, .16] : NAT ? [.95, .92, .62] : [1.3, .75, .28]), Math.sin(f * Math.PI) * (.25 + .5 * h1(i + 5)) * (.6 + .4 * Math.sin(c * 3 + i)));
  }
  if (!still && VOLC) JETS.forEach(([jx, jy], j) => { const L = 3.6 + h1(j + 20) * 4.2, q = c / L + h1(j + 40), e_ = q | 0, u = (q % 1) * L, n = j * 13.7 + e_ * 5.3; if (u > 2.1) return;
    if (u < .5) put(jx, jy, .05, 150 * (1 - u * 1.2), 2.6, .8, .10, .5 * (1 - u * 2) * ss(0, .06, u));
    for (let i = 0; i < 9; i++) { const k = h1(n + i), a = h1(n + i + 50) * 6.283, v = .16 + h1(n + i + 90) * .42, vz = 1.5 + k * 1.7, G_ = 4.6; for (let w = 0; w < 3; w++) { // chaque goutte laisse une petite traînée
        let s = u - k * .10 - w * .028, V = vz, b = 0; if (s < 0) continue; while (b < 2 && s > 2 * V / G_) { s -= 2 * V / G_; V *= .42; b++; } if (s > 2 * V / G_) continue; // deux rebonds, puis elle se fond dans la lave
        const tt = u - w * .028, h = V * s - G_ * s * s / 2, f = Math.max(0, 1 - tt / 2.1); put(jx + Math.cos(a) * v * tt, jy + Math.sin(a) * v * tt * .8, .05 + h, (8 + k * 11) * (1 - w * .22) * (.5 + .5 * f), 5, .8 + .9 * f, .10, (w ? .45 : 1) * (.35 + .65 * f)); } } });
  if (!still && VOLC) for (let i = 0; i < 150; i++) { // braises : elles montent des rivières et du canal, vacillent et s'éteignent
    const mi = i % 4 === 0, L = 2.2 + h1(i + 300) * 3.2, q = c / L + h1(i + 410), f = q % 1, n = i + (q | 0) * 7.3, sd = h1(n + 1) < .5 ? -1 : 1, x0 = mi ? (h1(n + 2) * 2 - 1) * (TAG ? 6 : 3.6) : sd * (3.7 + h1(n + 2) * 2.2) * (TAG ? 1.15 : 1), y0 = mi ? .05 : -2 + h1(n + 3) * 3.6, fl = .55 + .45 * Math.sin(c * (9 + h1(i) * 9) + i);
    put(x0 + Math.sin(c * 1.7 + i) * .10 * f + (h1(n + 4) - .5) * .5 * f, y0 + f * (.5 + h1(n + 5) * .9), .08 + f * .9, (11 + h1(n + 6) ** 3 * 22) * (1 - f * .5), 6, 1.9 - f * 1.1, .25, Math.sin(Math.min(1, f * 4) * 1.57) * (1 - f) * fl);
  }
  if (!still && NAT) for (let i = 0; i < 34; i++) { // lucioles : elles errent et clignotent
    const s = h1(i + 500), a = c * (.10 + s * .12) + i * 2.4, bl = Math.max(0, Math.sin(c * (.7 + s) + i * 1.9)) ** 3; put((h1(i + 61) * 2 - 1) * 5.6 + Math.sin(a) * .55, -2 + h1(i + 71) * 4 + Math.cos(a * 1.3) * .35, .25 + .2 * Math.sin(a * 2), 26, 1.5, 2.1, .45, bl * .85);
  }
  if (!still && !NAT) BR.forEach(([x, y], b) => { for (let i = 0; i < 12; i++) { const s = b * 40 + i, L = 1.4 + h1(s) * 1.5, f = (c / L + h1(s + 7)) % 1; put(x + (h1(s + 1) - .5) * .30 + Math.sin(c * 3 + s) * .1 * f, y + .02, .46 + f * 1.1, 11 * (1 - f * .6), 3, 1, .2, (1 - f) * ss(0, .1, f)); } });
}
function fusionParts(t, c) {
  if (t > .3 && t < FLASH) for (let i = 0; i < Math.min(2, FM.length); i++) for (let j = 0; j < 150; j++) { // traînées des matériaux
    const u = t - j * .0032 * (1 + t * .5); if (u < .2) break; const p = orbit(i, u), f = 1 - j / 150, w = .05 + j * .0006; put(p[0] + (h1(j + i * 99) - .5) * w * 2, p[1] + (h1(j + 31) - .5) * w * 2, p[2] + (h1(j + 62) - .5) * w * 2, 42 * f + 6, i ? 2.6 : .8, i ? 1.1 : .25, i ? .3 : 2.8, f * f * .5 * ss(.3, .8, t)); }
  if (t > .5 && t < FLASH + .05) for (let i = 0; i < 520; i++) { // énergie aspirée
    const a0 = .5 + h1(i) * 1.15, f = (t - a0) / .55; if (f < 0 || f > 1) continue; const an = h1(i + 5) * 6.28 + f * f * 4, r = (1 - f * f) * (1 + h1(i + 8) * 1.3), g = h1(i + 2) > .55; put(C0[0] + Math.cos(an) * r, C0[1] + Math.sin(an) * r * .6, mix(h1(i + 4) * 1.8, C0[2], f), 16 + 16 * h1(i + 6), g ? 2.8 : 1, g ? 1.3 : .3, g ? .4 : 3, ss(0, .2, f) * .9); }
  const b = t - FLASH; if (b > 0 && b < 2.2) for (let i = 0; i < 900; i++) { // explosion
    const L = .7 + h1(i) * 1.5, f = b / L; if (f > 1) continue; const an = h1(i + 1) * 6.283, el = h1(i + 2) * 1.5 - .35, v = (1.2 + h1(i + 3) * 3.6) * (1 - Math.exp(-b * 2.6)) / 1.6, g = h1(i + 4) > .45; const X = C0[0] + Math.cos(an) * Math.cos(el) * v, Y = C0[1] + Math.sin(an) * Math.cos(el) * v * .8, Z_ = C0[2] + Math.sin(el) * v - b * b * .35, w = curl(X, Y, Z_, b, 1.05 * f * (.5 + h1(i + 8))); put(X + w[0], Y + w[1], Math.max(.02, Z_ + w[2]), (14 + 30 * h1(i + 6) ** 3) * (1 - f * .6), g ? 3.2 : 1.3, g ? 1.6 : .4, g ? .5 : 3.4, (1 - f) * (.7 + .5 * Math.sin(c * 20 + i))); }
  const d = t - HIT; if (d > 0 && d < 1.5) for (let i = 0; i < 520; i++) { // impact : couronne d'étincelles
    const L = .5 + h1(i) * .95, f = d / L; if (f > 1) continue; const an = i / 520 * 6.283 * 7, v = (.35 + h1(i + 3) * 1.5) * (1 - Math.exp(-d * 4)), z = Math.max(.02, (h1(i + 4) * 2.6) * d - 2.4 * d * d), X = LX + Math.cos(an) * (CW + v), Y = TG[1] + Math.sin(an) * (CH * .8 + v * .75), w = curl(X, Y, 0, d, .85 * f * (.5 + h1(i + 8))); put(X + w[0], Y + w[1], z + Math.abs(w[2]) * .8, (12 + 22 * h1(i + 9)) * (1 - f * .5), 3.4, 1.5, h1(i + 5) > .6 ? 2.6 : .4, (1 - f)); }
  if (t > HIT) for (let i = 0; i < 60; i++) { const L = 1.1 + h1(i), f = (c / L + h1(i + 3)) % 1; put(LX + (h1(i + 5) - .5) * .55, TG[1] + (h1(i + 6) - .5) * .7, f * .9, 12 * (1 - f) + 4, 1.3, .45, 2.8, (1 - f) * .55 * ss(HIT, HIT + .6, t)); }
}
// ---- une image commune à toutes les scènes. e = état (lumières, caméra), under/over = dessins avant/après les flammes
const FX = still ? .25 : 1;
const FIRE = [[-.07, .08, .10, .16, 1], [.08, .07, .10, .18, 2], [0, .02, .14, .26, 3], [-.09, -.04, .09, .14, 4], [.08, -.05, .10, .15, 5]];
const NEUTRAL = { scene: 0, gap: 0, fl: 0, hit: 0, cut: 0, core: 0, zoom: 0, me: [0, 0, 0], foe: [0, 0, 0], foc: TG };
const drawPts = () => { use(P.pt); gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, np * 8)); gl.uniform1f(cur.R, W / IW * 6.7 * VW.z); gl.drawArrays(gl.POINTS, 0, np); };
function ringFx(q) { use(P.ring); gl.uniform1i(cur.st, q.st || 0); for (const k of ['A', 'B', 'SH']) gl.uniform3fv(cur[k], q[k]); for (const k of ['t', 'k', 'a', 'shock', 'sa']) gl.uniform1f(cur[k], q[k] || 0); const s = q.r || 2.5; quad([q.x ?? TG[0], q.y ?? TG[1], q.z ?? .01], [s, 0, 0], [0, s, 0]); q4(); }
function beamFx(q) { use(P.beam); for (const k of ['A', 'B', 'H']) gl.uniform3fv(cur[k], q[k]); gl.uniform1f(cur.t, q.t); gl.uniform1f(cur.a, q.a); gl.uniform1f(cur.w, q.w); quad(q.o || [q.x || 0, q.y ?? C0[1], 3], q.X || [1.5, 0, 0], q.Y || [0, 0, 3], q.o ? undefined : 0); q4(); }
function raysFx(q) { use(P.dark); gl.uniform1f(cur.a, q.a * .72); q4(); use(P.rays); for (const k of ['A', 'B', 'H']) gl.uniform3fv(cur[k], q[k]); gl.uniform2f(cur.c, RX, .53); gl.uniform1f(cur.t, q.t); gl.uniform1f(cur.a, q.a * .26); q4(); }
const TGL = { t: -99, x: 0, foe: false }, TGL_D = 3; // moitié de terrain allumée au début d'un tour
function frame(e, c, under, over_, parts) {
  size(); gl.enable(gl.BLEND); over(); const cmp = false, fk = .92 + .1 * Math.sin(c * 7.3) * Math.sin(c * 3.1) + .06 * Math.sin(c * 17.7);
  const ko = OS; OS = [0, 0]; ambient(c); OS = ko; if (parts) { PM = PA; parts(); PM = 1; }
  to(R.s); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  const dim = (1 - e.scene * .62) * (1 - e.gap * .55);
  use(P.bg); bindT([['b', T.base], ['f', T.fire], ['l', T.line], ['u', T.fus], ['w', T.opp], ['rl', T.rel], ...(VOLC ? [['lm', T.lm], ['lt', T.lt]] : NAT ? [['lm', T.lm]] : [])]); gl.uniform1f(cur.nr, near ? 1 : 0); gl.uniform3f(cur.Lp, e.foc[0] + ko[0], e.foc[1] + ko[1], .9); gl.uniform3fv(cur.Lc, e.me.map((v, i) => v + e.foe[i])); gl.uniform3f(cur.sp, still ? -1.2 : Math.sin(c * .21) * (TAG ? 4.6 : 2.6), still ? .8 : Math.cos(c * .16) * 1.5, 1.35); gl.uniform3f(cur.k, dim, (NAT ? 0 : fk) * (1 - e.scene * .4) * (1 - e.gap * .5), (.85 + .18 * Math.sin(c * 1.6)) * (1 - e.scene * .3)); const nk = near ? .12 : 1; gl.uniform3fv(cur.T1, (FOE_ ? e.foe : e.me).map(v => v * nk)); gl.uniform3fv(cur.T2, (FOE_ ? e.me : e.foe).map(v => v * nk)); gl.uniform1f(cur.t, still ? 1 : c); { const u = c - TGL.t, on = u >= 0 && u < TGL_D; gl.uniform1f(cur.ta, on ? ss(0, .35, u) * (1 - ss(TGL_D - .8, TGL_D, u)) * (still ? .8 : .85 + .15 * Math.sin(u * 5)) : 0); gl.uniform3f(cur.tz, TGL.x, TGL.foe ? 1 : -1, still ? 9 : u * 2.4); } q4();
  if (!cmp) { const l = .42 * dim + .05; OS = [0, 0]; table(e, l, c); OS = ko; under(l); }
  // feu : cinq langues plantées dans les braises (ouverture du pot : rayon .20, hauteur .42), de l'arrière vers l'avant
  OS = [0, 0]; if (NAT) { if (!still) vie(c); } else BR.forEach(([x, y], i) => { put(x, y, .44, 95, .9, .30, .05, (.30 + .10 * fk) * (1 - e.scene * .35)); for (const [dx, dy, w, h, n] of FIRE) { use(P.flame); gl.uniform1f(cur.t, still ? 1 : c * (.95 + n * .05) + i * 5 + n * 3); gl.uniform1f(cur.s, i * 1.7 + n * .9); gl.uniform1f(cur.a, (.62 + .12 * fk) * (1 - e.scene * .35)); quad([x + dx, y + dy + h * .30, .40 + h * .92], [w, 0, 0], [0, h * .30, h * .92]); q4(); } }); OS = ko;
  if (!cmp) over_(.42 * dim + .05, dim);
  gl.disable(gl.BLEND); const pass = (p, s, d, x, y, th) => { to(d); use(p); bindT([['m', s.t]]); gl.uniform2f(cur.px, x, y); if (cur.th) gl.uniform1f(cur.th, th || 0); q4(); };
  pass(P.down, R.s, R.a, 1 / W, 1 / W * IW / IH, 1.1); for (let i = 0; i < 2; i++) { pass(P.blur, R.a, R.a2, (1 + i) / R.a.w, 0); pass(P.blur, R.a2, R.a, 0, (1 + i) / R.a.h); }
  pass(P.down, R.a, R.b, 1 / R.a.w, 1 / R.a.h); for (let i = 0; i < 2; i++) { pass(P.blur, R.b, R.b2, (1 + i) / R.b.w, 0); pass(P.blur, R.b2, R.b, 0, (1 + i) / R.b.h); }
  const { fl, hit, core } = e, sh = (fl * .006 + hit * .013 + core * core * .0025) * (still ? 0 : 1), foc = proj([e.foc[0] + OS[0], e.foc[1] + OS[1], e.foc[2]]);
  to(null); use(P.fin); bindT([['m', R.s.t], ['b1', R.a.t], ['b2', R.b.t], ['old', T.old]]); gl.uniform4f(cur.cam, Math.sin(c * 71) * sh, Math.cos(c * 93) * sh, 1 + (still ? 0 : e.zoom), Math.sin(c * 57) * sh * .5); gl.uniform2f(cur.c, foc[0], foc[1]);
  gl.uniform1f(cur.rb, still ? 0 : fl * .11 + hit * .035 + core * core * .02); gl.uniform1f(cur.fl, fl * fl * .28 * FX); gl.uniform1f(cur.split, -1); gl.uniform1f(cur.t, c % 7); q4();
}
// cartes posées qui ne participent pas à la scène
const FLAT = .02, Z = (col, row) => [col * PX, row > 0 ? MID / 2 + (row - 1) * SY : -MID / 2 + (row + 1) * SY, FLAT];
const laid = (t, z, lit, up = 0, k = {}) => card(t, T.back, z, 0, 0, up, 1, { shadow: .75, lit, ...k });
let FIELD = [], CNT = [[40, 15, 40, 15], [40, 15, 40, 15]], FOE_ = false; // cartes posées ; nombre de cartes des piles [mon Deck, mon Extra, son Deck, son Extra] par terrain
function rest(lit) { const k = OX, o = OS; OX = 0; OS = [0, 0]; for (const c of FIELD) card(c.t, c.b || T.back, [c.x, c.y, FLAT], 0, 0, c.roll, 1, { shadow: .75, lit }); OX = k; OS = o; }
// pile de cartes en volume (tranches + dos), déplaçable
let BK = [];
function stack(o, th, roll, sc, n, lit, gl_ = 0, bk) {
  const h = n * .0085 * sc, up = [0, Math.cos(th), Math.sin(th)], nn = [0, -Math.sin(th), Math.cos(th)], c = Math.cos(roll), s = Math.sin(roll), X = [c, up[1] * s, up[2] * s].map(v => v * CW * sc), Y = [-s, up[1] * c, up[2] * c].map(v => v * CH * sc), m = nn.map(v => v * h / 2), at = (a, k) => o.map((v, i) => v + m[i] + a[i] * k);
  use(P.shadow); gl.uniform1f(cur.a, .8); const g = 1.24 + (o[2] - .2) * .3; quad([o[0] + .03 + (o[2] - .2) * .1, o[1] - .03, Math.min(o[2], .24)], [c * CW * sc * g, s * CW * sc * g, 0], [-s * CH * sc * g, c * CH * sc * g, 0]); q4();
  use(P.card); bindT([['m', T.edge]]); for (const [k, v] of [['flip', 0], ['gl', 0], ['dis', 0], ['sh', 9], ['al', 1], ['gr', 0]]) gl.uniform1f(cur[k], v); gl.uniform4f(cur.uv, 0, 0, .98, n / 40); gl.uniform3f(cur.gc, 1, 1, 1);
  for (const [a, k, b, l] of [[Y, 1, X, .5], [X, -1, Y, .75], [X, 1, Y, .45], [Y, -1, X, 1]]) { gl.uniform1f(cur.lit, lit * l * 1.5); quad(at(a, k), b, m); q4(); }
  card(bk || T.back, T.back, o.map((v, i) => v + m[i] * 2), th, 0, roll, sc, { lit: lit * 1.25, gl: gl_, gc: [2.4, 1.3, .4], deck: 1 });
}
const DECKS = [[2.19, -1.72, .40, 40], [-2.19, -1.72, -.40, 15], [-2.08, 1.78, Math.PI + .40, 40], [2.08, 1.78, Math.PI - .40, 15]], WELLS = [[1.977, -1.043, .285, [.10, .05, .26], [.30, .22, .44]], [2.125, -.505, .21, [.24, .035, .03], [.42, .20, .12]]];
function table(e, lit, c) { const keep = OX; CTS.forEach((cx, ct) => { OX = cx;
  for (const [x, y, r, A, B] of WELLS) for (const s of [1, -1]) ringFx({ st: 3, x: x * s, y: y * s, z: .08, r, A, B, SH: A, k: 1, a: .55, t: c * .5 * s });
  DECKS.forEach(([x, y, a], i) => { const n = Math.min(60, CNT[ct]?.[i] || 0); if (n > 0 && !(e.noDeck && e.noDeck[0] === ct && e.noDeck[1] === i)) stack([x, y, .245], 0, a, 1, n, lit, 0, BK[ct]?.[i]); }); });
  OX = keep; }
const FCOL = { A: [.3, .09, 1.15], B: [1.3, .6, .16], SH: [1.6, .7, 2.6] }, FBEAM = { A: [.6, .13, 2], B: [2, .9, .35], H: [4.5, 3.4, 5] }, FRAY = { A: [.55, .14, 1.9], B: [2.4, 1.3, .55], H: [.5, .16, 1.4] };
// ---- Invocation Fusion : mise en scène validée, ne pas changer
let FM = [], FT = {}; // matériaux, carte obtenue { tex, name, atk, def, roll }
function fusion(t, c) {
  const scene = ss(.05, .6, t) * (1 - ss(HIT + .2, END - .2, t)), gap = ss(FLASH - .3, FLASH - .06, t) * (t < FLASH ? 1 : 0), fl = t > FLASH ? Math.exp(-(t - FLASH) * 6) : 0, hit = t > HIT ? Math.exp(-(t - HIT) * 5) : 0;
  const cut = ss(FLASH + .1, FLASH + .5, t) * (1 - ss(SLAM, HIT, t)), core = ss(1.2, FLASH - .1, t) * (t < FLASH ? 1 : 0);
  const vio = (ss(.4, FLASH, t) * .9 * (1 - gap * .7) * (t < FLASH ? 1 : 0) + fl * 3.2 + (t > FLASH ? 0.55 * (1 - ss(HIT + .6, END, t)) : 0) + hit * 3) * (.85 + .15 * Math.sin(c * 31)) * mix(.5, 1, FX) + ss(HIT, END, t) * .3;
  const zoom = ss(.2, FLASH - .1, t) * .2 * (1 - ss(FLASH, FLASH + .35, t)) + .05 * cut + hit * .05;
  frame({ scene, gap, fl, hit, cut, core, zoom, me: [.55 * vio * PA, .25 * vio * PA, vio * PA], foe: [0, 0, 0], foc: TG }, c, lit => {
    rest(lit); const k = ss(.35, 1.5, t), s1 = t - FLASH, s2 = t - HIT, s = s2 > 0 ? s2 : s1;
    ringFx({ ...FCOL, t: c, k, a: k * (1 + fl + hit * .8) * (1 - ss(HIT + .3, END - .3, t)) * (1 - cut * .5), shock: s > 0 ? .95 * (1 - Math.exp(-s * 3.2)) : 0, sa: s > 0 ? Math.exp(-s * 3.4) * .75 * FX : 0 });
    if (t < FLASH) for (let i = 0; i < FM.length; i++) { const p = orbit(i, t), k = ss(.1, .75, t), g = cl((t - .55) / 1.5), sp = i % 2 ? 1 : -1; card(FM[i].t, T.back, p, k * FACE * .85, sp * g * g * 9, sp * k * .12, 1 + k * .45 - g * g * .75, { shadow: .75 * (1 - k * .75), lit: mix(lit, .6, k), gl: k * .8 + g * 1.6, gc: i % 2 ? [2.6, 1.1, .3] : [1.1, .35, 2.8], dis: ss(1.35, 2.0, t) * .95 }); }
  }, (lit, dim) => {
    if (t > FLASH - .02 && t < FLASH + 1.6) beamFx({ ...FBEAM, t: c, a: Math.exp(-Math.max(0, t - FLASH) * 2.6) * .55 * mix(.4, 1, FX), w: .25 + .75 * ss(FLASH, FLASH + .18, t) - .5 * ss(FLASH + .3, FLASH + 1.5, t) });
    if (cut > 0) raysFx({ ...FRAY, t: c, a: cut });
    if (core) { put(C0[0], C0[1], C0[2], 330 * core * (1 - gap * .55), 1, .4, 2.4, core * .8); put(C0[0], C0[1], C0[2], 170 * core, 3, 2.1, 4, core); }
    drawPts();
    if (t >= FLASH) {
      const a = ss(FLASH, FLASH + .75, t), dist = FK * mix(5.6, 4.05, ss(FLASH, FLASH + .9, t)) - ss(FLASH + .9, SLAM, t) * .12, e = cl((t - SLAM) / (HIT - SLAM)), wind = Math.sin(cl((t - SLAM + .16) / .3) * Math.PI) * .18;
      const pc = [0, -D + CS * (dist - wind), H - SN * (dist - wind) + .06], z = e * e * e, o = pc.map((v, i) => mix(v, [LX, TG[1], FLAT][i], z)), done = t > HIT;
      const bob = Math.sin(c * 1.7) * .05 * cut; card(FT.tex, T.back, o, mix(FACE, 0, ss(0, 1, e)), (1 - Math.pow(a, .6)) * -Math.PI * 1.5 + bob, (FT.roll || 0) * ss(0, 1, e), mix(1.92, 1, z) * mix(.35, 1, ss(FLASH, FLASH + .35, t)), { shadow: ss(.5, 1, e) * .8, lit: done ? mix(.42 * dim + .3, .5, ss(HIT, END, t)) : mix(.95, .62, a), gl: done ? ((.25 + hit * 1.6) + .12 * Math.sin(c * 2.4)) * PA : Math.exp(-(t - FLASH) * 3.5) * 1.8 + .12, gc: [1.3, .55, 2.6], sh: done ? 9 : mix(-2.6, 2.6, ss(FLASH + .7, FLASH + 1.35, t)) });
    }
  }, () => fusionParts(t, c));
  txt('#b3kind', ss(FLASH + .02, FLASH + .16, t) * (1 - ss(FLASH + .62, FLASH + .85, t)), `scale(${mix(1.5, 1, ss(FLASH, FLASH + .3, t)) + (t - FLASH) * .06})`, 'Invocation Fusion');
  txt('#b3name', ss(FLASH + .75, FLASH + 1, t) * (1 - ss(SLAM - .05, SLAM + .12, t)), `translateY(${(1 - ss(FLASH + .75, FLASH + 1.05, t)) * 40}%)`, FT.name);
  stats(ss(HIT + .15, HIT + .35, t), roll_(t, HIT + .15), FT.atk, FT.def);
}
function txt(id, a, tr, s) { const e = $(id); if (s && e.textContent !== s) e.textContent = s; e.style.opacity = a; e.style.transform = `translate(-50%,0) ${tr || ''}`; }
let statAt = null;
function stats(a, k, atk, def) { const g = statAt || [LX, TG[1], 0], p = proj([g[0] + OS[0], g[1] + OS[1], g[2] || 0]), e = $('#b3atk'); e.style.left = p[0] * 100 + '%'; e.style.top = (1 - p[1]) * 100 + (TAG ? 6.8 : 9.6) + 'cqh'; const id = atk + '/' + def; if (e.dataset.id !== id) { e.dataset.id = id; e.innerHTML = atk == null ? '' : `ATK <i>${atk}</i>` + (def == null ? '' : `  /  DEF <i>${def}</i>`); e.querySelectorAll('i').forEach(i => { i.style.width = i.offsetWidth / parseFloat(getComputedStyle(e).fontSize) + 'em'; }); } // largeur finale réservée : le texte ne bouge pas pendant que ça défile
  const [i1, i2] = e.children; if (i1) i1.textContent = Math.round(atk * k); if (i2) i2.textContent = Math.round(def * k); txt('#b3atk', atk == null ? 0 : a * PA, ''); }
const CNT_ = .95, roll_ = (t, at) => 1 - (1 - cl((t - at) / CNT_)) ** 3; // défilement ATK / DEF : ralentit jusqu'au chiffre exact
  gsap.registerPlugin(SplitText, CustomEase); 
  if (!CustomEase.get('abat')) CustomEase.create('abat', 'M0,0 C0.5,-0.18 0.72,0.12 1,1'); // la carte recule un peu, puis s'abat d'un coup
  // familles de couleurs : A = énergie, B = accent, SH = onde de choc, H = cœur du rayon, me = lumière sur le plateau
  const K = {
    or: { A: [.9, .5, .12], B: [1.5, .95, .4], SH: [2.6, 1.6, .6], H: [5, 4, 2.6], ray: [1.5, .7, .16], light: [1, .62, .25], gc: [2.4, 1.3, .4] },
    blanc: { A: [.55, .6, .8], B: [1.5, 1.2, .75], SH: [2.4, 2.2, 1.9], H: [5, 4.8, 4.4], ray: [.7, .8, 1.3], light: [.8, .8, .95], gc: [1.9, 1.8, 1.7] },
    vert: { A: [.06, 1.1, .5], B: [.8, 1.5, 1.05], SH: [1.3, 2.8, 2], H: [3.6, 5, 4.4], ray: [.1, 1.3, .65], light: [.22, 1, .6], gc: [.5, 2.6, 1.5] },
    nuit: { A: [.5, .3, 1], B: [1.6, 1, .3], SH: [2.5, 1.7, .7], H: [5, 3.8, 2], ray: [.35, .2, .8], light: [.95, .6, .3], gc: [2.4, 1.5, .5] },
    bleu: { A: [.05, .42, 1.5], B: [.5, 1.2, 1.8], SH: [.9, 2, 3.2], H: [3, 4.4, 5.4], ray: [.08, .5, 1.8], light: [.15, .5, 1], gc: [.5, 1.5, 3] },
    sacre: { A: [.14, .28, 1.5], B: [1.3, .95, .45], SH: [1.1, 1.6, 3], H: [3.4, 4, 5.4], ray: [.16, .3, 1.7], light: [.28, .42, 1], gc: [.7, 1.1, 3] },
    magie: { A: [.03, .62, .92], B: [.6, 1.35, 1.55], SH: [.7, 2.3, 2.9], H: [3, 4.7, 5.2], ray: [.05, .72, 1], light: [.1, .7, .92], gc: [.35, 1.95, 2.3] },
    piege: { A: [.66, .06, .92], B: [1.3, .55, 1.6], SH: [2, .6, 2.9], H: [4.6, 3, 5.3], ray: [.74, .1, 1.05], light: [.68, .18, .95], gc: [1.9, .5, 2.7] },
    maudit: { A: [1.15, .06, .5], B: [1.6, .5, .9], SH: [2.9, .6, 1.5], H: [5.2, 3, 4], ray: [1.4, .1, .6], light: [1, .16, .5], gc: [2.8, .5, 1.4] },
    gris: { A: [.34, .42, .6], B: [.9, 1, 1.2], SH: [1.1, 1.3, 1.7], H: [3, 3.3, 4], ray: [.4, .5, .7], light: [.4, .47, .62], gc: [.9, 1.05, 1.4] },
    cimetiere: { A: [.34, .16, 1.2], B: [.8, .7, 1.9], SH: [.9, .6, 2.4], H: [3.4, 3, 5], ray: [.3, .2, 1.2], light: [.36, .24, .9], gc: [1, .6, 2.6] },
    feu: { A: [1.5, .3, .04], B: [1.8, 1, .25], SH: [3.2, 1.2, .3], H: [5.2, 3.6, 1.8], ray: [1.6, .4, .06], light: [1, .4, .12], gc: [3, 1, .25] }
  };
  const mul = (v, k) => v.map(x => x * k), front = (d_, dy = .06, d = d_ * FK) => ({ x: 0, y: -D + CS * d, z: H - SN * d + dy });
  const HAND = { x: .25, y: TAG ? -2.55 : -1.95, z: 1.1 }; let S = { x: 0, y: TG[1], z: FLAT }, PC = null; // PC : lueur de la carte qui touche sa case
  const kind = $('#b3kind'); let split = null, shown = '';
  // état animable d'une carte
  const mkCard = (tex, p) => ({ tex, back: null, x: 0, y: 0, z: FLAT, th: 0, yaw: 0, roll: 0, sc: 1, lit: .5, own: 0, gl: 0, dis: 0, al: 1, sh: 9, gr: 0, kx: 1, ky: 1, on: 1, ...p });
  // atelier : crée une scène à partir d'une fonction qui remplit la timeline
  function scene(id, name, end, col, build) {
    const c = K[col], g = { scene: 0, gap: 0, cut: 0, core: 0, zoom: 0, me: 0, foe: 0 }, tl = gsap.timeline({ paused: true, defaults: { duration: .5, ease: 'power2.inOut' } });
    const q = { id, name, end, c, g, tl, cards: [], rings: [], beams: [], hits: [], flashes: [], parts: [], under: [], over: [], skip: '', foc: TG, snd: [], title: null, label: null, stat: null, light: null };
    build(q); if (q.stat?.atk != null) q.end = Math.max(end, q.stat.at + CNT_ + .4); tl.to({}, { duration: .01 }, q.end); // le chiffre final reste lisible
    q.draw = (t, clk) => {
      tl.time(t, true); statAt = q.statPos || null; const dec = (L, k) => L.reduce((m, [a, p = 1]) => t > a ? Math.max(m, p * Math.exp(-(t - a) * k)) : m, 0), fl = dec(q.flashes, 6), hit = dec(q.hits, 5), fk = .9 + .1 * Math.sin(clk * 29), lc = q.light || c.light;
      const me = (g.me + (q.foeSide ? 0 : fl * 3 + hit * 2.6)) * fk * mix(.5, 1, FX), foe = (g.foe + (q.foeSide ? fl * 3 + hit * 2.6 : 0)) * fk * mix(.5, 1, FX);
      const drawCard_ = (k, lit) => { if (!k.on || k.al <= .001) return; card(k.tex, k.back || T.back, [k.x, k.y, k.z], k.th, k.yaw, k.roll, k.sc, { shadow: .75 * cl(1 - k.z * .8), lit: k.own ? k.lit : mix(lit, .62, cl(k.z * 2)), gl: k.gl * PA, gc: k.gcAt != null && t < k.gcAt ? c.gc : k.gc || c.gc, dis: k.dis, al: k.al, sh: k.sh, gr: k.gr, kx: k.kx, ky: k.ky }); };
      frame({ scene: g.scene, gap: g.gap, fl, hit, cut: g.cut, core: g.core, zoom: g.zoom + hit * .04, me: mul(lc, me * PA), foe: mul(lc, foe * PA), foc: q.foc, noDeck: q.noDeck }, clk, lit => {
        rest(lit); for (const r of q.rings) if (r.a > .003) ringFx({ A: c.A, B: c.B, SH: c.SH, t: clk, ...r, shock: r.s ? .95 * (1 - Math.exp(-r.s * 3.2)) : 0, sa: r.s ? Math.exp(-r.s * 3.4) * .75 * FX : 0, a: r.a * PA });
        q.under.forEach(f => f(t, clk, lit)); q.cards.filter(k => !k.top).forEach(k => drawCard_(k, lit));
      }, lit => {
        for (const b of q.beams) if (b.a > .003) beamFx({ A: c.A, B: c.B, H: c.H, t: clk, ...b, a: b.a * mix(.4, 1, FX) });
        if (g.cut > 0) raysFx({ A: c.ray, B: mul(c.B, 1.5), H: c.A, t: clk, a: g.cut });
        if (g.core > .01) { const o = q.corePos || C0; put(...o, 330 * g.core, ...mul(c.A, 1.5), g.core * .8); put(...o, 160 * g.core, ...c.H, g.core); }
        drawPts(); q.over.forEach(f => f(t, clk, lit)); q.cards.filter(k => k.top).forEach(k => drawCard_(k, lit));
      }, () => q.parts.forEach(f => f(t, clk)));
      titles(q, t);
    };
    for (const [k, a, b, P] of q.bake || []) for (let i = 0; i <= 40; i++) { q.tl.time(a + (b - a) * i / 40, true); P.push([k.x, k.y, k.z]); } q.tl.time(0, true); // traînées : positions lues une fois
    return q;
  }
  // titre lettre par lettre (SplitText)
  let titleTl = null;
  function titles(q, t) {
    const w = q.title;
    if (w && t > w.at && t < w.at + w.d) {
      if (shown !== q.id) { split?.revert(); kind.textContent = w.s; split = SplitText.create(kind, { type: 'chars', aria: 'none' }); shown = q.id; titleTl = gsap.timeline({ paused: true }).fromTo(split.chars, { opacity: 0, yPercent: 60, scale: 1.7 }, { opacity: 1, yPercent: 0, scale: 1, duration: still ? .01 : .3, ease: 'back.out(1.8)', stagger: { amount: still ? 0 : .22, from: 'center' } }, 0); }
      titleTl.time(t - w.at, true); kind.style.opacity = 1 - ss(w.at + w.d - .22, w.at + w.d, t); kind.style.transform = `translate(-50%,0) scale(${1 + (t - w.at) * .05})`; kind.style.textShadow = `0 0 .25em ${w.c},0 0 .9em ${w.c},0 .05em .1em #000`;
    } else { kind.style.opacity = 0; if (shown && (!w || t < w.at)) { split?.revert(); split = null; shown = ''; } }
    const n = q.label; txt('#b3name', n ? ss(n.at, n.at + .25, t) * (1 - ss(n.at + n.d - .2, n.at + n.d, t)) : 0, n ? `translateY(${(1 - ss(n.at, n.at + .3, t)) * 40}%)` : '', n?.s);
    const s = q.stat; s ? stats(ss(s.at, s.at + .2, t), roll_(t, s.at), s.atk, s.def) : txt('#b3atk', 0);
  }
  const TC = { or: '#c98412', blanc: '#8fa6d8', vert: '#12b46a', nuit: '#c48a1e', bleu: '#1a7dff', sacre: '#2f55ff', magie: '#0a9cc0', piege: '#a326dc', maudit: '#e0156e', feu: '#ff5a12', gris: '#7f93b8' };
  // ---- particules (toutes calculées à partir de t : on peut avancer, reculer, ralentir)
  const burst = (q, at, o, n = 700, pow = 1, seed = 0) => q.parts.push((t, c) => { const b = t - at; if (b <= 0 || b > 2.2) return; const { A, B } = q.c; for (let i = 0; i < n; i++) { const L = .6 + h1(i + seed) * 1.4, f = b / L; if (f > 1) continue; const an = h1(i + 1 + seed) * 6.283, el = h1(i + 2) * 1.5 - .35, v = pow * (1.1 + h1(i + 3) * 3.4) * (1 - Math.exp(-b * 2.6)) / 1.6, k = h1(i + 4) > .45 ? mul(B, 2.2) : mul(A, 2.4); const X = o[0] + Math.cos(an) * Math.cos(el) * v, Y = o[1] + Math.sin(an) * Math.cos(el) * v * .8, Z_ = o[2] + Math.sin(el) * v - b * b * .35, w = curl(X, Y, Z_, b, 1.05 * f * (.5 + h1(i + 8))); put(X + w[0], Y + w[1], Math.max(.02, Z_ + w[2]), (13 + 28 * h1(i + 6) ** 3) * (1 - f * .6), ...k, (1 - f) * (.7 + .5 * Math.sin(c * 20 + i))); } });
  const crown = (q, at, o, n = 420, pow = 1, col) => q.parts.push(t => { const d = t - at; if (d <= 0 || d > 1.5) return; const { A, B } = col ? { A: col, B: mul(col, 1.3) } : q.c; for (let i = 0; i < n; i++) { const L = .45 + h1(i) * .95, f = d / L; if (f > 1) continue; const an = i / n * 6.283 * 7, v = pow * (.3 + h1(i + 3) * 1.4) * (1 - Math.exp(-d * 4)); const X = o[0] + Math.cos(an) * (.2 + v), Y = o[1] + Math.sin(an) * (.25 + v * .75), w = curl(X, Y, 0, d, .85 * f * (.5 + h1(i + 8))); put(X + w[0], Y + w[1], Math.max(.02, h1(i + 4) * 2.4 * pow * d - 2.4 * d * d + Math.abs(w[2]) * .8), (11 + 20 * h1(i + 9)) * (1 - f * .5), ...(h1(i + 5) > .6 ? mul(A, 2.4) : mul(B, 2.2)), 1 - f); } });
  const inhale = (q, a, b, o, n = 420, R0 = 1.2) => q.parts.push(t => { if (t < a || t > b + .05) return; const { A, B } = q.c; for (let i = 0; i < n; i++) { const s = a + h1(i) * (b - a - .5), f = (t - s) / .5; if (f < 0 || f > 1) continue; const an = h1(i + 5) * 6.28 + f * f * 4, r = (1 - f * f) * (R0 * .8 + h1(i + 8) * R0); put(o[0] + Math.cos(an) * r, o[1] + Math.sin(an) * r * .6, mix(h1(i + 4) * 1.7, o[2], f), 14 + 14 * h1(i + 6), ...(h1(i + 2) > .55 ? mul(B, 2) : mul(A, 2.2)), ss(0, .2, f) * .9); } });
  const aura = (q, at, o, n = 60, w = .55) => q.parts.push((t, c) => { if (t < at) return; for (let i = 0; i < n; i++) { const L = 1.1 + h1(i), f = (c / L + h1(i + 3)) % 1; put(o[0] + (h1(i + 5) - .5) * w, o[1] + (h1(i + 6) - .5) * w * 1.3, f * .9, 12 * (1 - f) + 4, ...mul(q.c.A, 1.5), (1 - f) * .55 * ss(at, at + .5, t)); } });
  // traînée derrière une carte : on relit la timeline un peu plus tôt
  const trail = (q, k, a, b, n = 90, size = 34) => { const P = []; q.bake = q.bake || []; q.bake.push([k, a, b, P]); q.parts.push(t => { if (t < a || t > b + .35 || !P.length) return; for (let j = 0; j < n; j++) { const u = t - j * .0042; if (u < a || u > b) continue; const f = (u - a) / (b - a) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), m = f - i, p = P[i].map((v, z) => mix(v, P[i + 1][z], m)), g = 1 - j / n; put(p[0] + (h1(j) - .5) * .16, p[1] + (h1(j + 31) - .5) * .16, p[2] + (h1(j + 62) - .5) * .16, size * g + 5, ...(j % 3 ? mul(q.c.A, 1.7) : mul(q.c.B, 1.8)), g * g * .5); } }); };
  // ---- briques de mise en scène
  const ringOn = (q, r, at, d = .8) => { const o = { st: 0, k: 0, a: 0, s: 0, ...r }; q.rings.push(o); q.tl.to(o, { k: 1, duration: d, ease: 'power2.out' }, at).to(o, { a: r.pow || 1, duration: d * .6 }, at); return o; };
  const shock = (q, at, r = {}) => { const o = { st: 0, k: 0, a: .001, s: 0, z: .03, ...r }; q.rings.push(o); q.tl.set(o, { a: .02 }, at).fromTo(o, { s: 0 }, { s: 1.6, duration: 1.6, ease: 'none', immediateRender: false }, at).set(o, { a: 0 }, at + 1.6); };
  // la carte touche sa case : halo et éclat dorés, les mêmes pour toutes
  const pose = (q, h, to, k, tint, r = 1.25) => { if (!tint) return; const o = { st: 6, k: 1, a: 0, s: 0, r: r * .7, x: to.x, y: to.y, z: .015, A: mul(tint, 1.5), B: mul(tint, 2) }; q.rings.push(o); k.gc = mul(tint, 2.6); k.gcAt = h - .03;
    q.tl.to(o, { a: 1.5, r, duration: .16, ease: 'power3.out' }, h - .03).to(o, { a: 0, duration: .85, ease: 'power1.in' }, h + .2); };
  const HOLD = .11, heavy = a => a >= 2500; // une carte lourde marque un arrêt, une légère rebondit à peine
  const bounce = (q, k, h) => q.tl.to(k, { z: FLAT + .26, duration: .1, ease: 'power2.out' }, h + .01).to(k, { z: FLAT, duration: .16, ease: 'power2.in' }, h + .11);
  const slam = (q, k, at, to = S, d = .34) => { q.tl.to(k, { x: to.x, y: to.y, z: FLAT, th: 0, yaw: 0, roll: to.roll || 0, sc: 1, duration: d, ease: 'abat' }, at); const h = at + d; q.hits.push([h, q.hitPow || 1]); shock(q, h, { x: to.x, y: to.y, ...(PC && { SH: mul(PC, 2.8), A: PC }) }); crown(q, h, [to.x, to.y, 0], 420, 1, PC); pose(q, h, to, k, PC); q.tl.fromTo(k, { gl: 1.8 }, { gl: .22, duration: .9, ease: 'power2.out', immediateRender: false }, h); q.tl.set(k, { top: 0 }, h); return h; };
  // révélation face caméra, puis la carte s'abat sur sa case
  function reveal(q, at, k, titre, nom, atk, def, col) {
    const { tl, g } = q; q.flashes.push([at, 1]); Object.assign(k, { on: 0, top: 1, own: 1, ...front(5.4), th: FACE, yaw: -4.7, sc: .5, lit: .95 });
    const b = { a: 0, w: .2 }; q.beams.push(b); tl.to(g, { gap: 0, core: 0, zoom: .04, duration: .12 }, at).set(b, { a: .55 }, at).to(b, { w: 1, duration: .2, ease: 'power3.out' }, at).to(b, { a: 0, w: .4, duration: 1.3, ease: 'power2.out' }, at + .1);
    tl.set(k, { on: 1 }, at).to(k, { ...front(4.05), sc: 1.92, duration: .7, ease: 'power3.out' }, at).to(k, { yaw: 0, duration: .8, ease: 'power3.out' }, at).to(k, { lit: .62, duration: .7 }, at).fromTo(k, { gl: 1.8 }, { gl: .12, duration: .8, ease: 'power2.out', immediateRender: false }, at).fromTo(k, { sh: -2.6 }, { sh: 2.6, duration: .7, ease: 'none', immediateRender: false }, at + .65).set(k, { sh: 9 }, at + 1.4);
    tl.to(g, { cut: 1, duration: .35 }, at + .08).to(g, { cut: 0, zoom: 0, duration: .25 }, at + 1.5); burst(q, at, C0, 800); shock(q, at);
    q.title = { s: titre, at: at + .02, d: .85, c: TC[col] }; q.label = { s: nom, at: at + .75, d: .85 };
    const h = slam(q, k, at + 1.48); tl.to(g, { scene: 0, me: .28, duration: .9 }, h + .2); for (const r of q.rings) if (r.pow) tl.to(r, { a: 0, duration: .7 }, h + .3);
    q.hold = [h + .025, HOLD]; tl.to(k, { lit: .5, duration: .6 }, h); aura(q, h, [LX, TG[1], 0]); q.stat = { at: h + .15, atk, def }; return h;
  }
  // matériau i : part de sa vraie case (ou du bas de l'écran s'il vient de la main) ; les matériaux en plus suivent les deux premiers
  const material = (q, o, i) => { const m = o.mats[i], k = mkCard(m ? m.t : T.back, m ? { x: m.x - o.os[0], y: m.y - o.os[1], roll: m.roll || 0, al: 1 } : { al: 0 }); q.cards.push(k);
    for (let j = i + 2; j < o.mats.length; j += 2) { const e = o.mats[j], x0 = e.x - o.os[0], y0 = e.y - o.os[1]; q.under.push((t, c, lit) => { const u = ss(0, .7, t); if (k.on) card(e.t, T.back, [mix(x0, k.x + .12, u), mix(y0, k.y - .06, u), mix(FLAT, k.z - .05, u)], k.th * u, k.yaw * u, mix(e.roll || 0, k.roll, u), k.sc, { shadow: .5, lit: .55, gl: k.gl, gc: q.c.gc, dis: k.dis }); }); }
    return k; };

  // 1. Normale : la carte part de la main, tourne et s'abat (toute case, des deux côtés)
  DEF.normale = ({ tex, x, y, foe, roll, atk, def, hx }) => scene('normale', 'Invocation Normale', 2, 'or', q => {
    const up = roll, to = { x, y, roll: up }, k = mkCard(tex, foe ? { x: hx ?? .1, y: TAG ? 2.0 : 1.0, z: .8, th: .3, roll: up, sc: 1.2, lit: .62, own: 1, top: 1 } : { ...HAND, th: FACE, sc: 1.4, lit: .62, own: 1, top: 1 }); q.cards.push(k); q.skip = skip; q.hitPow = .75; q.foc = q.statPos = [x, y, 0]; q.foeSide = foe;
    q.tl.from(k, { y: foe ? 2.9 : -2.8, duration: .32, ease: 'power3.out' }, 0).to(k, { x: x * .6 + (hx ?? 0) * .4, y: y - (foe ? .8 : .1), z: foe ? 1.2 : 1.7, duration: .5, ease: 'power2.out' }, .22).to(k, { yaw: Math.PI * 2, duration: .62, ease: 'power2.inOut' }, .2).set(k, { yaw: 0 }, .83);
    q.tl.to(q.g, { scene: .45, duration: .4 }, .1); const r = ringOn(q, { st: 1, r: 1.5, pow: .8, x, y }, .3, .45), h = slam(q, k, .8, to, .3); heavy(atk) ? q.hold = [h + .025, HOLD] : bounce(q, k, h); trail(q, k, .22, h); q.tl.to(q.g, { scene: 0, duration: .5 }, h + .1).to(r, { a: 0, duration: .5 }, h + .25).to(k, { lit: .47, gl: 0, duration: .4 }, h + .3);
    q.stat = { at: h + .12, atk, def }; q.snd = [['card_move', 0, .7], ['sum_normal', h, 1, .11]];
  });
  // 2. Spéciale : elle surgit d'un sceau de lumière
  DEF.speciale = o => scene('speciale', 'Invocation Spéciale', 2.9, 'blanc', q => {
    const k = mkCard(o.tex, { ...S, z: .1, th: FACE, dis: 1, sc: 1.1, lit: .8, own: 1, on: 0, yaw: -3.1, top: 1 }); q.cards.push(k); q.skip = ''; 
    const r = ringOn(q, { st: 1, r: 2, pow: 1.1 }, .05, .6), b = { a: 0, w: .15 }; q.beams.push(b); q.tl.to(q.g, { scene: .75, me: .7, zoom: .08, duration: .5 }, 0).to(b, { a: .42, w: .55, duration: .35 }, .5).to(b, { a: 0, w: .2, duration: .8 }, 1);
    q.tl.set(k, { on: 1 }, .55).to(k, { dis: 0, duration: .7, ease: 'power1.out' }, .55).to(k, { z: 1.35, sc: 1.55, duration: .8, ease: 'power3.out' }, .55).to(k, { yaw: 0, duration: .85, ease: 'power3.out' }, .55).fromTo(k, { sh: -2.4 }, { sh: 2.4, duration: .45, ease: 'none', immediateRender: false }, 1.15);
    q.parts.push((t, c) => { if (t < .4 || t > 1.7) return; for (let i = 0; i < 240; i++) { const f = ((t - .4) * (.7 + h1(i)) + h1(i + 2)) % 1, a = h1(i + 7) * 6.283 + f * 3, R = .55 + h1(i + 9) * .35; put(Math.cos(a) * R, TG[1] + Math.sin(a) * R * .8, f * 2.2, 13 * (1 - f) + 4, ...mul(i % 2 ? q.c.B : q.c.A, 2), (1 - f) * ss(.4, .7, t) * (1 - ss(1.4, 1.7, t))); } });
    const h = slam(q, k, 1.6, S, .32); if (heavy(o.atk)) q.hold = [h + .025, HOLD]; q.tl.to(q.g, { scene: 0, me: .15, zoom: 0, duration: .6 }, h + .1).to(r, { a: 0, duration: .5 }, h + .3).to(k, { lit: .5, duration: .4 }, h); q.stat = { at: h + .12, atk: o.atk, def: o.def }; q.title = { s: 'Invocation Spéciale', at: .75, d: .95, c: TC.blanc };
    q.snd = [['card_activate', .05, .6], ['sum_special', h, 1, .33]];
  });
  // 3. Synchro : l'un devient des anneaux, l'autre les traverse
  DEF.synchro = o => scene('synchro', 'Invocation Synchro', 5.4, 'vert', q => {
    const a = material(q, o, 0), b = material(q, o, 1), k = mkCard(o.tex), { tl, g } = q; q.cards.push(k); q.skip = ''; const X = 0, Y = TG[1] + .1;
    tl.to(g, { scene: 1, me: .8, zoom: .14, duration: .6 }, .05).to([a, b], { z: 1, th: FACE * .8, sc: 1.35, gl: .7, duration: .55, ease: 'power2.out' }, .1);
    tl.to(b, { x: X, y: Y, z: 1.2, yaw: 9, sc: .5, duration: .6, ease: 'power2.in' }, .6).to(b, { dis: .95, duration: .45 }, .8).set(b, { on: 0 }, 1.25);
    const R = [0, 1, 2, 3].map(i => { const r = { st: 2, k: 1, a: 0, s: 0, x: X, y: Y, z: 1.2, r: .2 }; q.rings.push(r); tl.to(r, { a: .8, duration: .15 }, 1.15).to(r, { r: 1.25, z: .25 + i * .62, duration: .55, ease: 'back.out(1.5)' }, 1.15 + i * .06).to(r, { z: 1.1, r: 2.6, a: 0, duration: .25, ease: 'power2.in' }, 2.35); return r; });
    tl.to(a, { x: X, y: Y, z: -.1, th: FACE, sc: 1, duration: .5, ease: 'power2.inOut' }, 1.1).to(a, { z: 2.3, yaw: 12, sc: .8, duration: .85, ease: 'power2.in' }, 1.6).to(a, { dis: .98, gl: 2.4, duration: .75 }, 1.7).set(a, { on: 0 }, 2.45);
    q.parts.push((t, c) => { if (t < 1.8 || t > 2.6) return; for (let s = 0; s < 4; s++) { const an = s * 1.571 + t * 7, rr = .34 * (1 - ss(2.3, 2.55, t)), z = mix(.4, 1.6, ss(1.8, 2.4, t)); for (let j = 0; j < 26; j++) put(X + Math.cos(an - j * .06) * rr, Y + Math.sin(an - j * .06) * rr, z - j * .02, 60 * (1 - j / 26) ** 2 + 5, ...(j ? mul(q.c.B, 1.6) : [5, 5, 3.4]), .8 * (1 - j / 26) * ss(1.8, 2, t)); } });
    const bm = { a: 0, w: .08 }; q.beams.push(bm); tl.to(bm, { a: .5, w: .22, duration: .5 }, 1.9); inhale(q, .5, 2.5, C0, 360); tl.to(g, { core: 1, duration: .5 }, 2).to(g, { gap: 1, duration: .2 }, 2.32);
    const F = 2.55; tl.set(bm, { a: 0 }, F); const h = reveal(q, F, k, 'Invocation Synchro', o.name, o.atk, o.def, 'vert'); trail(q, a, 1.6, 2.45); q.snd = [['card_activate', .05, .6], ['sum_synchro', F, 1, .8], ['sum_big', h, .9, .88]];
  });
  // 4. Xyz : deux orbes plongent dans une galaxie, puis restent en orbite
  DEF.xyz = o => scene('xyz', 'Invocation Xyz', 5.6, 'nuit', q => {
    const a = material(q, o, 0), b = material(q, o, 1), k = mkCard(o.tex), { tl, g } = q; q.cards.push(k); q.skip = ''; 
    tl.to(g, { scene: 1, me: .55, zoom: .16, duration: .7 }, .05).to([a, b], { z: .95, sc: 1.2, th: FACE * .8, gl: .9, duration: .45, ease: 'power2.out' }, .1).to([a, b], { sc: .12, dis: .9, gl: 3, yaw: 6, duration: .45, ease: 'power2.in' }, .5).set([a, b], { on: 0 }, .95);
    const r = ringOn(q, { st: 3, r: 2.7, pow: 1.5 }, .35, 1.1); inhale(q, .8, 2.4, [0, TG[1], .1], 420, 1.6);
    const pos = (i, t) => { const f = cl((t - .9) / 1.35), an = (i ? 0 : Math.PI) + f * f * 13, R = mix(1, .03, f ** 1.5); return [Math.cos(an) * R, TG[1] + .05 + Math.sin(an) * R * .7, mix(.95, .05, f * f)]; };
    q.parts.push(t => { if (t < .75 || t > 2.3) return; for (let i = 0; i < 2; i++) for (let j = 0; j < 90; j++) { const u = t - j * .006; if (u < .75) break; const p = pos(i, u), f = 1 - j / 90; put(...p, j ? 34 * f + 4 : 110, ...(i ? [3, 1.7, .4] : [.9, .7, 3.2]), (j ? f * f * .6 : 1) * ss(.75, .95, t)); } });
    tl.to(g, { core: 1, duration: .35, ease: 'power2.in' }, 2.02).to(g, { gap: 1, duration: .2 }, 2.15); q.corePos = [0, TG[1], .15];
    const F = 2.4, h = reveal(q, F, k, 'Invocation Xyz', o.name, o.atk, o.def, 'nuit');
    q.parts.push((t, c) => { if (t < h) return; for (let i = 0; i < 2; i++) for (let j = 0; j < 34; j++) { const an = c * 2.6 + i * Math.PI - j * .045, f = 1 - j / 34; put(LX + Math.cos(an) * .52, TG[1] + Math.sin(an) * .5, .32 + Math.sin(an * 2 + i) * .1, j ? 20 * f + 3 : 62, ...(i ? [3, 1.8, .5] : [1.4, 1.1, 3.4]), (j ? f * f * .7 : 1) * ss(h, h + .4, t)); } });
    q.snd = [['card_activate', .05, .6], ['sum_xyz', F, 1, 1.08], ['sum_big', h, .9, .88]];
  });
  // 5. Lien : le portail s'ouvre, ses flèches s'allument
  DEF.link = o => scene('link', 'Invocation Lien', 5.3, 'bleu', q => {
    const a = material(q, o, 0), b = material(q, o, 1), k = mkCard(o.tex), { tl, g } = q; q.cards.push(k); q.skip = ''; 
    tl.to(g, { scene: 1, me: .7, zoom: .12, duration: .6 }, .05).to([a, b], { z: 1.1, sc: 1.25, th: FACE * .8, gl: .8, duration: .5, ease: 'power2.out' }, .1);
    const r = { st: 4, k: 0, a: 0, s: 0, r: 2.5, z: .03, pow: 1 }; q.rings.push(r); tl.to(r, { a: 1.2, duration: .4 }, .35).to(r, { k: .12, duration: .4 }, .35).to(r, { k: 1, duration: 1.05, ease: 'steps(8)' }, 1.1);
    [a, b].forEach((m, i) => tl.to(m, { x: 0, z: 2.1, sc: .2, yaw: i ? 8 : -8, dis: .9, gl: 3, duration: .5, ease: 'power2.in' }, .7).set(m, { on: 0 }, 1.2));
    q.parts.push(t => { if (t < 1.05 || t > 2.4) return; for (let s = 0; s < 8; s++) { const at = 1.05 + s * .13, f = cl((t - at) / .24); if (t < at || t > at + .55) continue; const an = s * Math.PI / 4, R = (s % 2 ? .66 : .5) * 2.5; for (let j = 0; j < 40; j++) { const u = cl(f - j * .014), e = 1 - j / 40; put(Math.cos(an) * R * u, TG[1] + Math.sin(an) * R * u, mix(2.1, .05, u * u), (j ? 30 * e + 4 : 90), ...(j % 2 ? mul(q.c.B, 1.8) : mul(q.c.A, 2)), e * (1 - ss(at + .24, at + .55, t))); } } });
    inhale(q, 1.6, 2.45, C0, 260); tl.to(g, { core: 1, duration: .35 }, 2.08).to(g, { gap: 1, duration: .2 }, 2.22);
    const F = 2.42, h = reveal(q, F, k, 'Invocation Lien', o.name, o.atk, o.def, 'bleu'); q.snd = [['card_activate', .05, .6], ['sum_link', F, 1, .62], ['sum_big', h, .9, .88]];
  });
  // 6. Rituel : le sacrifice brûle dans un cercle de flammes bleues
  DEF.rituel = o => scene('rituel', 'Invocation Rituelle', 5.4, 'sacre', q => {
    const a = material(q, o, 0), k = mkCard(o.tex), { tl, g } = q; q.cards.push(k); q.skip = ''; const fl = { a: 0 };
    tl.to(g, { scene: 1, me: .8, zoom: .14, duration: .7 }, .05); ringOn(q, { st: 5, r: 2.4, pow: 1.1 }, .15, 1); tl.to(fl, { a: 1, duration: .5 }, .7).to(fl, { a: 0, duration: .5 }, 4.2);
    q.over.unshift(); q.parts.push((t, c) => { if (fl.a < .01) return; for (let s = 0; s < 6; s++) { const an = s * Math.PI / 3 + .35, x = Math.cos(an) * 1.37, y = TG[1] + Math.sin(an) * 1.37; for (let i = 0; i < 46; i++) { const n = s * 60 + i, L = .5 + h1(n) * .6, f = (c / L + h1(n + 3)) % 1; put(x + (h1(n + 5) - .5) * .22 * (1 - f) + Math.sin(c * 6 + n) * .03 * f, y + (h1(n + 8) - .5) * .12, .05 + f * .85 * ss(.7 + s * .08, 1.1 + s * .08, t), 60 * (1 - f) ** 1.4 + 5, ...(f < .3 ? [1.3, 2, 3.6] : [.25, .55, 2.4]), .34 * (1 - f) * fl.a * ss(.7 + s * .08, .9 + s * .08, t)); } } });
    tl.to(a, { x: 0, y: TG[1] + .1, z: 1.15, th: FACE, sc: 1.4, duration: .8, ease: 'power2.inOut' }, .3).to(a, { yaw: Math.PI * 2, duration: 1.4, ease: 'power1.inOut' }, .5).to(a, { dis: 1, gl: 1.4, duration: 1, ease: 'power1.in' }, 1.35).set(a, { on: 0 }, 2.36);
    inhale(q, 1.3, 2.5, C0, 420, 1.4); tl.to(g, { core: 1, duration: .4 }, 2.05).to(g, { gap: 1, duration: .2 }, 2.28);
    const F = 2.5, h = reveal(q, F, k, 'Invocation Rituelle', o.name, o.atk, o.def, 'sacre'); q.snd = [['card_activate', .05, .6], ['sum_ritual', F, 1, .65], ['sum_big', h, .9, .88]];
  });
  // 7. Poser : la carte glisse face cachée et un sceau la verrouille
  DEF.poser = ({ x, y, roll, foe, hx, tint }) => scene('poser', 'Poser une carte', 1.7, 'or', q => { const pc = tint ? mul(tint, 1.6) : [.9, .7, .45];
    const k = mkCard(T.back, foe ? { x: hx ?? .1, y: TAG ? 2.2 : 1.6, z: .8, th: .3, roll, sc: 1.2 } : { ...HAND, x: hx ?? .4, th: FACE, sc: 1.35 }); q.cards.push(k); q.hitPow = .28; q.foc = [x, y, 0]; const { tl, g } = q, h = .89;
    tl.from(k, { y: foe ? 3 : -2.8, duration: .28, ease: 'power3.out' }, 0).to(k, { x, y: y - .1, z: .75, th: .35, roll, sc: 1.12, duration: .45, ease: 'power2.inOut' }, .2).to(k, { y, z: FLAT, th: 0, sc: 1, duration: .24, ease: 'power3.in' }, .65);
    bounce(q, k, h); q.hits.push([h, .28]); const r = { st: 6, k: 0, a: 0, s: 0, r: .95, x, y }; q.rings.push(r); tl.to(g, { scene: .35, duration: .3 }, .2).to(r, { a: .9, k: 1, duration: .28, ease: 'power3.out' }, h - .02).to(r, { r: .5, a: 0, duration: .45, ease: 'power2.in' }, h + .3).to(g, { scene: 0, duration: .5 }, h + .25);
    q.parts.push(t => { const d = t - h; if (d < 0 || d > .8) return; for (let i = 0; i < 150; i++) { const f = d / (.35 + h1(i) * .45); if (f > 1) continue; const an = h1(i + 2) * 6.283, v = .2 + (.15 + h1(i + 4) * .5) * (1 - (1 - f) ** 2); put(x + Math.cos(an) * v, y + Math.sin(an) * v * 1.1, .03 + f * .1 * h1(i + 5), 13, ...pc, (1 - f) * (tint ? .8 : .5)); } }); pose(q, h, { x, y }, k, tint);
    tl.fromTo(k, { gl: 0 }, { gl: 1, duration: .16, yoyo: true, repeat: 1, immediateRender: false }, h); trail(q, k, .2, h, 40, 16); q.snd = [['card_move', 0, .7], ['card_place', h, 1, .09]];
  });
  // 8 et 9. Magie et Piège : la carte se révèle, son cercle s'ouvre, l'effet balaie le terrain
  DEF.activer = ({ tex, x: x0, y: y0, roll, trap: isTrap, flip, name: nom, foe, tint }) => scene('activer', 'Activer', 3.2, 'or', q => {
    const k = mkCard(tex, { x: x0, y: y0, roll, yaw: flip ? Math.PI : 0 }), { tl, g } = q, st = isTrap ? 7 : 6; k.top = 1; k.own = 1; k.lit = .5; q.cards.push(k); const P = { x: 0, y: -.62, z: 1.75 };
    if (flip) { tl.to(k, { z: .5, duration: .22, ease: 'power2.out' }, .1).to(k, { yaw: 0, duration: .42, ease: 'back.out(1.6)' }, .16).to(k, { ...P, th: FACE, roll: 0, sc: 1.75, lit: .66, duration: .5, ease: 'power3.out' }, .5); q.flashes.push([.42, .22]); }
    else tl.to(k, { z: .5, duration: .2, ease: 'power2.out' }, .08).to(k, { ...P, th: FACE, roll: 0, sc: 1.75, lit: .66, duration: .5, ease: 'power3.out' }, .26);
    tl.to(g, { scene: .85, me: .7, zoom: .06, duration: .5 }, .25); const r = ringOn(q, { st, r: 2.3, pow: 1.15, y: TG[1] - .1 }, .55, .55), at = 1.35;
    const fl = { a: 0 }; tl.to(fl, { a: 1, duration: .3 }, .75).to(fl, { a: 0, duration: .5 }, 2.2); q.over.push((t, c) => { if (fl.a > .01) raysFx({ A: q.c.ray, B: mul(q.c.B, 1.2), H: mul(q.c.A, .6), t: c, a: fl.a * .55 }); });
    tl.fromTo(k, { sh: -2.4 }, { sh: 2.4, duration: .5, ease: 'none', immediateRender: false }, .85); q.flashes.push([at, .4]); q.hits.push([at, .45]); shock(q, at, { r: 5.2 }); burst(q, at, [0, TG[1], .6], 620, 1.25, 40); tl.fromTo(k, { gl: .9 }, { gl: .2, duration: .8, immediateRender: false }, at).to(k, { sc: 1.95, duration: .12, ease: 'power2.out' }, at).to(k, { sc: 1.75, duration: .3 }, at + .12);
    tl.to(k, { x: x0, y: y0, z: FLAT, th: 0, roll, sc: 1, lit: .5, gl: 0, duration: .42, ease: 'power3.inOut' }, 2.3); if (tint) { pose(q, 2.68, { x: x0, y: y0 }, k, tint); crown(q, 2.68, [x0, y0, 0], 260, .7, tint); tl.set(k, { gl: 1.6 }, 2.68).to(k, { gl: 0, duration: .5 }, 2.7); }
    tl.to(r, { a: 0, duration: .5 }, 2.3).to(g, { scene: 0, me: 0, zoom: 0, duration: .6 }, 2.45); q.title = { s: isTrap ? 'Carte Piège' : 'Carte Magie', at: 1.36, d: .85, c: TC.or }; q.label = { s: nom, at: .8, d: 1.4 };
    q.snd = [flip ? ['card_flip_up', .12, .9] : ['card_move', 0, .7], [isTrap ? 'act_trap' : 'act_spell', .35, 1]];
  });
  // ---- carte brisée en éclats
  function shatter(q, tex, o, at, up, nx = 5, ny = 7) {
    const P = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) P.push([i, j]);
    q.over.unshift((t, c, lit) => { const d = t - at; if (d < 0 || d > 1.25) return; const cs = Math.cos(up), sn = Math.sin(up); for (const [i, j] of P) { const n = i * 11 + j * 3, L = .75 + h1(n) * .5, f = d / L; if (f > 1) continue; const u = (i + .5) / nx * 2 - 1, v = (j + .5) / ny * 2 - 1, px = u * .305 * .69, py = v * .305, X = px * cs - py * sn, Y = px * sn + py * cs, k = 1 - Math.exp(-d * 3.2), vx = X * 2.3 + (h1(n + 1) - .5) * .9, vy = Y * 2.6 + (h1(n + 2) - .3) * .9;
      card(tex, tex, [o[0] + X + vx * k, o[1] + Y + vy * k, Math.max(.02, o[2] + (1 + h1(n + 4) * 2.6) * d - 2.9 * d * d)], (h1(n + 5) - .5) * 9 * k, (h1(n + 6) - .5) * 9 * k, up + (h1(n + 7) - .5) * 5 * k, 1, { lit: lit * 1.7 + .15, gl: (1 - f) * .5, gc: q.c.gc, al: 1 - ss(.6, 1, f), kx: 1 / nx, ky: 1 / ny, uv: [i / nx, j / ny, (i + 1) / nx, (j + 1) / ny] }); } });
  }
  DEF.attaque = ({ tex, x, y, roll, tx, ty, ttex, troll, direct, foe }) => scene('attaque', 'Attaque', 2.35, 'feu', q => {
    const s = ty > y ? 1 : -1, k = mkCard(tex, { x, y, roll }), { tl, g } = q; if (!direct) q.cards.push(mkCard(ttex, { x: tx, y: ty, roll: troll })); q.cards.push(k); q.foeSide = !foe; q.foc = [tx, ty, 0]; const h = 1.28, B = direct ? .1 : .42;
    tl.to(g, { scene: .8, me: .6, duration: .45 }, .05).to(k, { z: .95, th: .55 * s, sc: 1.35, gl: .35, y: y - .15 * s, duration: .5, ease: 'power2.out' }, .08).to(k, { y: y - .4 * s, z: 1.15, th: .8 * s, duration: .35, ease: 'power2.inOut' }, .6).to(k, { x: tx, y: ty - B * s, z: .45, th: .15 * s, duration: h - .98, ease: 'power4.in' }, .98);
    inhale(q, .3, 1, [x, y - .3 * s, 1.1], 260, .8); trail(q, k, .98, h, 110, 60); tl.to(g, { zoom: .1, foe: .3, duration: .3 }, .95); q.flashes.push([h, .8]); q.hits.push([h, 1.25]); shock(q, h, { x: tx, y: ty, r: 3.4 }); burst(q, h, [tx, ty, .25], 620, 1, 90); crown(q, h, [tx, ty, 0], 360, 1.2);
    const s1 = { a: 0, w: .10, o: [tx, ty, .35], X: [.55, -.35, 0], Y: [1.5, .95, .1] }, s2 = { ...s1, X: [-.55, -.35, 0], Y: [-1.5, .95, .1] }; q.beams.push(s1, s2); tl.set([s1, s2], { a: 1.1 }, h).to([s1, s2], { a: 0, w: .02, duration: .38, ease: 'power2.in' }, h + .02);
    tl.to(k, { x, y, z: .8, th: .2 * s, duration: .4, ease: 'power2.inOut' }, h + .2).to(k, { z: FLAT, th: 0, sc: 1, gl: 0, duration: .26, ease: 'power2.in' }, h + .6).to(g, { scene: 0, me: 0, foe: 0, zoom: 0, duration: .6 }, h + .4);
    q.snd = [['atk_declare', .05, .8], ['atk_launch', .85, .9], [direct ? 'atk_direct' : 'atk_clash', h, 1, .05]];
  });
  // 11. Destruction : 1 = une carte, 2 = plusieurs, 3 = massive (un terrain, ou 5 cartes et plus), 4 = totale (les deux camps).
  // o.list : { tex, x, y, roll, gx, gy } ; chaque carte se désintègre sur sa case et ses cendres rejoignent la pile de son propriétaire
  DEF.destruction = ({ list, level: lv }) => scene('destruction', 'Destruction', [0, 2.15, 2.5, 3.5, 4.7][lv], 'feu', q => {
    const { tl, g } = q, n = list.length, T0 = [0, .5, .65, 1.1, 1.9][lv], cx = lv === 4 ? 0 : list.reduce((a, c) => a + c.x, 0) / n, cy = lv === 4 ? 0 : list.reduce((a, c) => a + c.y, 0) / n, V = [0, 9, 7, 6, 6.5][lv], cut = n > 12 ? [2, 3] : n > 5 ? [3, 4] : n > 1 ? [4, 5] : [5, 7], M = Math.min(260, Math.floor((lv === 4 ? 1500 : 1900) / n));
    q.foc = [cx, cy, 0]; tl.to(g, { scene: [0, .45, .55, .8, .95][lv], me: .4, foe: .4, duration: Math.min(.5, T0) }, 0);
    list.forEach((c, i) => {
      const at = c.at = T0 + Math.hypot(c.x - cx, c.y - cy) / V, k = mkCard(c.tex, { x: c.x, y: c.y, roll: c.roll }); q.cards.push(k);
      const r = { st: 6, k: 1, a: 0, s: 0, r: .8, x: c.x, y: c.y, z: .015 }; q.rings.push(r); // la case touchée reste marquée un instant
      tl.to(k, { gl: 1.5, z: .16, sc: 1.05, duration: at * .8, ease: 'power2.in' }, 0).to(r, { a: .7, duration: .3 }, Math.max(0, T0 - .45)).to(k, { x: c.x + .018, duration: .04, repeat: 7, yoyo: true, ease: 'none' }, Math.max(.05, at - .36))
        .to(k, { dis: 1, gl: 2.4, duration: .5, ease: 'power1.in' }, at).to(k, { z: .42, y: fitY(c.x, c.y, .42, 0, 1.05), duration: .5, ease: 'power2.out' }, at).set(k, { on: 0 }, at + .5).to(r, { a: 1.2, r: 1.15, duration: .12 }, at).to(r, { a: 0, duration: .7 }, at + .15);
      shatter(q, c.tex, [c.x, c.y, .2], at + .06, c.roll, ...cut);
    });
    q.parts.push(t => { for (const [m, c] of list.entries()) { if (t < c.at || t > c.at + 1.5) continue; const cs = Math.cos(c.roll), sn = Math.sin(c.roll); for (let i = 0; i < M; i++) { // cendres : elles se détachent de la carte, tourbillonnent, puis filent vers la pile
      const e = i + m * 37, s = c.at + h1(e) * .5, f = (t - s) / (.75 + h1(e + 9) * .25); if (f < 0 || f > 1) continue; const u = (h1(e + 1) - .5) * CW * 2, v = (h1(e + 2) - .5) * CH * 2, w = ss(.3, 1, f) ** 1.6, a = curl(u * 2, v * 2, m, t, .28 * Math.sin(f * Math.PI)), z = .1 + Math.sin(f * Math.PI) * (.35 + h1(e + 4) * .6);
      put(mix(c.x + u * cs - v * sn, c.gx, w) + a[0], mix(c.y + u * sn + v * cs, c.gy, w) + a[1], z, (9 + 11 * h1(e + 5)) * (1 - f * .45), ...(i % 4 ? mul([2.7, .85, .16], 1 - f * .35) : [1, .5, 2.4]), ss(0, .08, f) * (1 - ss(.9, 1, f)) * .95); } } });
    const big = Math.max(...list.map(c => c.at)); q.hits.push([T0, [0, .35, .7, 1.2, 1.7][lv]]); q.flashes.push([T0, [0, .25, .4, .65, .7][lv]]);
    shock(q, T0, { x: cx, y: cy, r: [0, 1.7, 3.2, 6.5, 9][lv] });
    if (lv >= 3) { // onde d'énergie : elle se charge au centre, puis balaie les cases une à une
      const b = { a: 0, w: .12, x: cx, y: cy }; q.beams.push(b); tl.to(b, { a: .8, w: .3, duration: .35 }, T0 - .35).to(b, { a: 1.1, w: lv === 4 ? 1.1 : .7, duration: .1 }, T0).to(b, { a: 0, w: .2, duration: .8 }, T0 + .12);
      const s0 = ringOn(q, { st: lv === 4 ? 2 : 0, r: lv === 4 ? 4.4 : 2.6, pow: 1.2, x: cx, y: cy }, .15, T0 - .35); tl.to(s0, { a: 0, r: lv === 4 ? 9 : 5.5, duration: .55, ease: 'power2.out' }, T0); inhale(q, .1, T0, [cx, cy, .5], lv === 4 ? 620 : 380, lv === 4 ? 2.6 : 1.7); burst(q, T0, [cx, cy, .35], lv === 4 ? 520 : 360, lv === 4 ? 2 : 1.4, 33);
      q.title = { s: lv === 4 ? 'Destruction totale' : 'Destruction massive', at: T0 + .12, d: lv === 4 ? 1.5 : 1.15, c: TC.feu };
    }
    if (lv === 4) { q.corePos = [0, 0, .6]; tl.to(g, { core: 1, zoom: .1, duration: 1.1, ease: 'power2.in' }, .6).to(g, { gap: 1, duration: .22 }, T0 - .24).to(g, { gap: 0, core: 0, zoom: 0, duration: .12 }, T0); shock(q, T0 + .28, { r: 12 }); q.hits.push([T0 + .28, .9]); q.hold = [T0 + .03, HOLD]; }
    tl.to(g, { scene: 0, me: 0, foe: 0, duration: .7 }, big + .75);
    q.snd = [[lv >= 3 ? 'mass_destroy' : 'card_destroy', Math.max(0, T0 - .05), 1], ...(lv === 4 ? [['destroy_epic', T0 + .1, .9]] : []), ['card_gy', big + 1, .6, .25]];
  });
  // 12. Envoi au Cimetière ou bannissement SANS destruction : la carte reste intacte, plane jusqu'à l'entrée de la zone, puis est aspirée
  // o.list : { tex, x, y, z, th, roll, back (part face verso), gx, gy }
  DEF.aspire = ({ list, ban }) => { const G_ = list.length > 6 ? .08 : .16, L = 1.2; return scene('aspire', ban ? 'Bannir' : 'Envoyer au Cimetière', L + .35 + (list.length - 1) * G_, ban ? 'maudit' : 'cimetiere', q => {
    const { tl, g } = q; q.foc = [list[0].gx, list[0].gy, 0]; tl.to(g, { scene: .32, duration: .3 }, 0).to(g, { scene: 0, duration: .4 }, q.end - .45); const wells = new Map();
    list.forEach((c, i) => {
      const a = i * G_, k = mkCard(c.tex, { x: c.x, y: c.y, z: c.z ?? FLAT, th: c.th || 0, roll: c.roll, yaw: c.back ? Math.PI : 0 }), side = Math.sign(c.x - c.gx) || -1, E1 = { x: c.gx + side * .5, y: c.gy + .12, z: .62, th: .3 }; k.top = 1; k.lit = .5; q.cards.push(k);
      tl.to(k, { z: Math.max(.5, (c.z || 0) * .8), sc: 1.1, gl: .35, duration: .26, ease: 'power2.out' }, a).to(k, { yaw: 0, duration: .34, ease: 'power2.inOut' }, a + .08).to(k, { ...E1, sc: .92, duration: .52, ease: 'power2.inOut' }, a + .22)
        .to(k, { x: c.gx, y: c.gy, z: .05, th: 0, sc: .05, roll: c.roll + side * (ban ? -3.4 : 2.6), duration: .46, ease: 'power3.in' }, a + .74).to(k, { gl: 1.6, duration: .4 }, a + .76).set(k, { on: 0 }, a + L); trail(q, k, a + .3, a + L, 60, 18);
      const id = c.gx + '/' + c.gy; if (!wells.has(id)) wells.set(id, [a, a]); wells.get(id)[1] = a;
    });
    for (const [id, [a, b]] of wells) { const [x, y] = id.split('/').map(Number), r = { st: 3, k: 1, a: 0, s: 0, r: .34, x, y, z: .1, ...(ban && { A: [1, .05, .42], B: [1.5, .4, .9] }) }; q.rings.push(r); // la zone s'ouvre, puis se referme
      tl.to(r, { a: 1.7, r: .72, duration: .35, ease: 'power2.out' }, a + .45).to(r, { a: 0, r: .2, duration: .3, ease: 'power2.in' }, b + L - .02); inhale(q, a + .5, b + L + .1, [x, y, .06], 150, .5); q.flashes.push([b + L, .1]); burst(q, b + L - .04, [x, y, .1], 110, .32, 9); }
    q.snd = [['card_move', 0, .6], [ban ? 'card_banish' : 'card_gy', .55, 1, ban ? 0 : .1]];
  }); };
  // Signaux : la carte se soulève, une lueur l'entoure et une lumière éclaire sa case. tone = famille de couleurs (magie : activation, piege : réponse dans une chaîne, or : cible)
  // la carte soulevée reste entière à l'écran : près du bord du haut, elle avance un peu vers le joueur
  const fitY = (x, y, z, th, sc) => { for (let i = 0; i < 30 && proj([x, y + CH * sc * Math.cos(th), z + CH * sc * Math.sin(th)])[1] > .965; i++) y -= .04; return y; };
  const underLight = (q, c, a, b, pow = 1) => { const r = { st: 6, k: 0, a: 0, s: 0, r: 1.15, x: c.x, y: c.y, z: .012 }; q.rings.push(r); q.tl.to(r, { k: 1, a: 1.5 * pow, duration: .35, ease: 'power2.out' }, a).to(r, { a: 0, duration: .4 }, b);
    q.parts.push((t, clk) => { const e = ss(a, a + .3, t) * (1 - ss(b, b + .4, t)); if (e <= 0) return; put(c.x, c.y, .04, 215, ...mul(q.c.A, 1.5), e * .2 * pow); for (let i = 0; i < 46; i++) { const f = (clk / (1 + h1(i)) + h1(i + 3)) % 1, an = h1(i + 5) * 6.283; put(c.x + Math.cos(an) * CW * 1.25, c.y + Math.sin(an) * CH * 1.1, f * 1.05, 11 * (1 - f) + 3, ...mul(q.c.B, 1.9), (1 - f) * e * .8); } }); };
  // Retour en main depuis le Cimetière ou les bannis : la zone s'ouvre, la carte remonte en spirale, se montre de face, puis glisse à sa place dans la main
  DEF.rappel = ({ list, ban }) => { const G_ = list.length > 3 ? .16 : .42, L = 2.35; return scene('rappel', 'Retour en main', L + (list.length - 1) * G_, ban ? 'maudit' : 'cimetiere', q => {
    const { tl, g } = q, wells = new Map(), n = list.length; q.foc = [list[0].x, list[0].y, 0]; tl.to(g, { scene: .5, duration: .35 }, 0).to(g, { scene: 0, duration: .45 }, q.end - .5);
    list.forEach((c, i) => {
      const a = i * G_, s = c.foe ? -1 : 1, mid = TAG ? (c.ct ? OFF : -OFF) : 0, sp = Math.sign(mid - c.x) || 1, ux = mix(c.x, mid, .62) + (i - (n - 1) / 2) * Math.min(.74, 2.6 / n), sc = n > 3 ? 1.15 : 1.55, uy = fitY(ux, c.foe ? -.15 : -.95, 1.35, FACE * .9, sc), k = mkCard(c.tex, { x: c.x, y: c.y, z: .05, sc: .05, roll: -sp * 2.8, on: 0, lit: .75 }); k.top = 1; q.cards.push(k);
      tl.set(k, { on: 1 }, a + .24).to(k, { x: mix(c.x, ux, .3), y: mix(c.y, uy, .2), z: .7, sc: sc * .62, roll: sp * .16, gl: 1.5, duration: .46, ease: 'power2.out' }, a + .24).to(k, { x: ux, y: uy, z: 1.35, th: FACE * .9, sc, roll: 0, duration: .5, ease: 'back.out(1.25)' }, a + .56).to(k, { gl: .5, duration: .4 }, a + .8)
        .fromTo(k, { sh: -2.4 }, { sh: 2.4, duration: .5, ease: 'none', immediateRender: false }, a + 1.02).set(k, { sh: 9 }, a + 1.55).to(k, { x: c.hx ?? mid, y: c.foe ? (TAG ? 2 : 1.6) : TAG ? -2.55 : -1.95, z: c.foe ? .8 : 1.1, th: c.foe ? .3 : FACE, sc: c.foe ? .8 : 1.2, ...(c.foe && { yaw: Math.PI }), gl: .2, duration: .52, ease: 'power2.inOut' }, a + 1.8);
      trail(q, k, a + .3, a + 1.0, 70, 20); trail(q, k, a + 1.8, a + 2.32, 60, 18); tl.to(k, { al: 0, duration: TAIL, ease: 'none' }, q.end);
      const id = c.x + '/' + c.y; if (!wells.has(id)) wells.set(id, [a, a]); wells.get(id)[1] = a;
    });
    for (const [id, [a, b]] of wells) { const [x, y] = id.split('/').map(Number), r = { st: 3, k: 1, a: 0, s: 0, r: .3, x, y, z: .1, ...(ban && { A: [1, .05, .42], B: [1.5, .4, .9] }) }; q.rings.push(r);
      tl.to(r, { a: 1.7, r: .74, duration: .34, ease: 'power2.out' }, a).to(r, { a: 0, r: .24, duration: .4, ease: 'power2.in' }, b + .72); q.flashes.push([a + .24, .12]); burst(q, a + .26, [x, y, .1], 170, .42, 9); shock(q, a + .24, { x, y, r: 1.4 }); }
    q.snd = [['monster_appear', .1, .6], ['card_reveal', .7, .7], ...list.map((_, i) => ['card_to_hand', i * G_ + 2.05, .85])];
  }); };
  DEF.eveil = ({ list: [c], tone, from }) => scene('eveil', 'Effet activé', 2.35, tone, q => {
    const { tl, g } = q, k = mkCard(c.tex, { x: c.x, y: c.y, z: c.z ?? FLAT, th: c.th || 0, roll: c.roll, yaw: c.back ? Math.PI : 0, sc: from === 'gy' ? .1 : 1 }), up = from ? { x: mix(c.x, TAG ? (c.ct ? OFF : -OFF) : 0, .28), y: from === 'hand' ? c.y * .42 : c.y * .7, z: 1.15, th: FACE * .85, sc: 1.35, roll: from === 'gy' ? 0 : c.foe ? 0 : c.roll } : { z: .62, th: .34, sc: 1.26, y: fitY(c.x, c.y, .62, .34, 1.26) }; q.cards.push(k); k.top = 1; q.foc = [c.x, c.y, 0];
    tl.to(g, { scene: .42, [c.foe ? 'foe' : 'me']: .45, duration: .3 }, 0).to(k, { ...up, yaw: 0, duration: .45, ease: 'back.out(1.5)' }, .05).to(k, { gl: 1.25, lit: .62, duration: .3 }, .08).fromTo(k, { sh: -2.4 }, { sh: 2.4, duration: .6, ease: 'none', immediateRender: false }, .5).set(k, { sh: 9 }, 1.1)
      .to(k, { gl: .75, duration: .35, yoyo: true, repeat: 3, ease: 'sine.inOut' }, .5).to(k, { x: c.x, y: c.y, z: c.z ?? FLAT, th: c.th || 0, roll: c.roll, sc: from === 'gy' ? .1 : 1, gl: 0, duration: .38, ease: 'power2.inOut' }, 1.92).to(g, { scene: 0, me: 0, foe: 0, duration: .4 }, 1.95);
    underLight(q, from === 'hand' ? { x: up.x, y: up.y + .5 } : c, .05, 1.9); if (from === 'gy') { const r = { st: 3, k: 1, a: 0, s: 0, r: .6, x: c.x, y: c.y, z: .1 }; q.rings.push(r); tl.to(r, { a: 1.5, duration: .3 }, 0).to(r, { a: 0, duration: .3 }, 2.05); } shock(q, .35, { x: c.x, y: c.y, r: 1.7 });
    q.snd = [['act_effect', .05, .9]];
  });
  // Cible : un trait de lumière part de la carte qui agit et se verrouille sur chaque carte visée
  DEF.cible = ({ list, src }) => scene('cible', 'Cible', 1.75, 'or', q => {
    const { tl, g } = q; q.foc = [list[0].x, list[0].y, 0]; tl.to(g, { scene: .42, me: .3, foe: .3, duration: .25 }, 0).to(g, { scene: 0, me: 0, foe: 0, duration: .35 }, 1.4);
    list.forEach((c, i) => { const h = .48, k = mkCard(c.tex, { x: c.x, y: c.y, roll: c.roll }); k.top = 1; q.cards.push(k); const r = { st: 1, k: 1, a: 0, s: 0, r: 2.1, x: c.x, y: c.y, z: .02 }; q.rings.push(r);
      tl.to(r, { a: 1.2, r: .92, duration: .26, ease: 'power3.in' }, h - .24).to(r, { a: 0, duration: .35 }, 1.35).to(k, { y: fitY(c.x, c.y, .34, .2, 1.12), z: .34, sc: 1.12, th: .2, gl: 1.5, duration: .2, ease: 'back.out(2)' }, h).to(k, { gl: .7, duration: .22, yoyo: true, repeat: 2 }, h + .22).to(k, { y: c.y, z: FLAT, sc: 1, th: 0, gl: 0, duration: .28, ease: 'power2.in' }, 1.38); q.flashes.push([h, .12]); crown(q, h, [c.x, c.y, 0], Math.floor(200 / list.length), .5); underLight(q, c, h, 1.35, .8);
      if (src) q.parts.push(t => { const u = cl((t - .06) / (h - .1)); if (t > h + .3) return; for (let j = 0; j < 90; j++) { const f = u - j * .006; if (f < 0) break; const e = 1 - j / 90; put(mix(src.x, c.x, f) + (h1(j) - .5) * .05, mix(src.y, c.y, f) + (h1(j + 40) - .5) * .05, .12 + Math.sin(f * Math.PI) * .75, 40 * e + 6, ...(j < 4 ? [5, 4.2, 2.6] : [2.6, 1.5, .4]), e * e * (1 - ss(h, h + .3, t))); } }); });
    q.snd = [['card_reveal', .05, .5], ['card_place', .48, .9, .09]];
  });
  // Annulation, trois cas différents. effet : l'effet s'éteint, la carte reste ; activation : son sceau est brisé ; invocation : le monstre n'arrive jamais vraiment
  DEF.annule = ({ list: [c], mode }) => scene('annule', 'Annulation', 2.15, 'gris', q => {
    const { tl, g } = q, k = mkCard(c.tex, { x: c.x, y: c.y, roll: c.roll }), h = .62; k.top = 1; q.cards.push(k); q.foc = [c.x, c.y, 0]; tl.to(g, { scene: .6, me: .25, foe: .25, duration: .3 }, 0).to(g, { scene: 0, me: 0, foe: 0, duration: .4 }, 1.75);
    const ath = mode === 'invocation' ? FACE * .7 : .3; tl.to(k, { y: fitY(c.x, c.y, .6, ath, 1.24), z: .6, th: ath, sc: 1.24, gl: .6, duration: .35, ease: 'back.out(1.4)' }, .03).to(k, { gr: 1, gl: .15, duration: .16 }, h).to(k, { roll: c.roll + .07, duration: .05, yoyo: true, repeat: 5, ease: 'none' }, h); q.hits.push([h, .45]); q.flashes.push([h, .3]);
    if (mode === 'effet') { for (const [i, st] of [5, 1].entries()) { const r = { st, k: 1, a: 0, s: 0, r: 2.3, x: c.x, y: c.y, z: .62 + i * .05 }; q.rings.push(r); tl.to(r, { a: 1.3, duration: .15 }, .25 + i * .08).to(r, { r: .8 - i * .15, duration: h - .28, ease: 'power3.in' }, .25).to(r, { a: 0, duration: .5 }, 1.45); } crown(q, h, [c.x, c.y, .5], 160, .4); }
    else { const s1 = { a: 0, w: .09, o: [c.x, c.y, .7], X: [.42, -.27, 0], Y: [.95, .6, .1] }, s2 = { ...s1, X: [-.42, -.27, 0], Y: [-.95, .6, .1] }; for (const x of [s1, s2]) Object.assign(x, { A: [1.2, .08, .12], B: [1.8, .5, .45], H: [5, 2.6, 2.4] }); q.beams.push(s1, s2); tl.set([s1, s2], { a: 1.15 }, h).to([s1, s2], { a: 0, w: .02, duration: .45, ease: 'power2.in' }, h + .06);
      const r = { st: 6, k: 1, a: 0, s: 0, r: 1.35, x: c.x, y: c.y, z: .02, A: [.05, .7, 1], B: [.6, 1.4, 1.6] }; q.rings.push(r); tl.to(r, { a: 1.2, duration: .3 }, .05).to(r, { a: 0, r: 2.4, duration: .22 }, h); burst(q, h, [c.x, c.y, .5], 300, .6, 21); }
    if (mode === 'invocation') { const b = { a: 0, w: .3, x: c.x, y: c.y }; q.beams.push(b); tl.to(b, { a: .8, w: .5, duration: .3 }, .05).to(b, { a: 0, w: .02, duration: .22, ease: 'power3.in' }, h); tl.to(k, { al: .5, duration: .5 }, h + .1).to(k, { al: 1, duration: .3 }, 1.7); }
    tl.to(k, { y: c.y, z: FLAT, th: 0, sc: 1, duration: .3, ease: mode === 'effet' ? 'power2.inOut' : 'power3.in' }, 1.5); if (mode !== 'invocation') tl.to(k, { gr: 0, duration: .35 }, 1.75);
    q.title = { s: { effet: 'Effet annulé', activation: 'Activation annulée', invocation: 'Invocation annulée' }[mode], at: h, d: 1.15, c: TC[mode === 'effet' ? 'gris' : 'maudit'] }; q.snd = [['negate', h - .05, 1]];
  });
  // 13. Pioche : le Deck glisse au centre du terrain, la carte se lève et se dévoile, puis le Deck retourne à sa place
  DEF.pioche = ({ tex, dx, n: n0, ct, hx }) => scene('pioche', 'Pioche', 2.4, 'or', q => {
    const home = { x: 2.19 + dx, y: -1.72, z: .245, th: 0, roll: .40, sc: 1 }, d = { ...home, gl: 0 }, mid = { x: dx, y: -.72, z: 1.0, th: FACE * .75, roll: 0, sc: 1.55 }, k = mkCard(tex, { on: 0, own: 1, lit: .8, top: 1, yaw: Math.PI, ...mid }), { tl, g } = q; q.cards.push(k); q.noDeck = [ct, 0]; const n = Math.max(1, Math.min(60, n0));
    q.under.push((t, c, lit) => stack([d.x, d.y, d.z], d.th, d.roll, d.sc, n, mix(lit, .6, cl(d.z)), d.gl));
    tl.to(g, { scene: .6, me: .35, duration: .4 }, 0).to(d, { ...mid, duration: .55, ease: 'power3.inOut' }, .05); ringOn(q, { st: 1, r: 1.9, pow: .8, x: dx, y: -.72 }, .35, .4); tl.to(d, { gl: .7, duration: .2, yoyo: true, repeat: 1 }, .55);
    const h = n * .0085 * 1.55, top = { y: mid.y - Math.sin(mid.th) * h, z: mid.z + Math.cos(mid.th) * h };
    tl.set(k, { on: 1, ...top }, .72).to(k, { y: -.30, z: 1.75, th: FACE, sc: 1.7, duration: .42, ease: 'power3.out' }, .72).to(k, { yaw: 0, duration: .5, ease: 'power2.inOut' }, .82).to(k, { y: -1.0, z: 2.2, sc: 1.9, duration: .4, ease: 'power2.out' }, 1.0).fromTo(k, { sh: -2.4 }, { sh: 2.4, duration: .45, ease: 'none', immediateRender: false }, 1.2).to(k, { x: hx ?? .5, y: -2.55, z: 1.15, sc: 1.2, duration: .42, ease: 'power2.in' }, 1.75);
    tl.to(d, { ...home, duration: .55, ease: 'power3.inOut' }, 1.5).to(q.rings[0], { a: 0, duration: .4 }, 1.6).to(g, { scene: 0, me: 0, duration: .5 }, 1.9);
    q.flashes.push([.95, .22]); burst(q, .95, [dx, .1, 1.6], 260, .5, 7); trail(q, k, 1.75, 2.17, 60, 20); trail(q, d, .08, .6, 60, 18); tl.to(k, { al: 0, duration: TAIL, ease: 'none' }, 2.4); q.snd = [['card_shuffle', .02, .35], ['card_draw', .72, 1], ['card_reveal', .95, .6], ['card_to_hand', 1.95, .8]];
  });
  // 14. Mélange du Deck : il se lève, se coupe en deux et les cartes s'entrelacent une à une, deux fois
  DEF.melange = ({ foe, dx, ct }) => scene('melange', 'Mélange du Deck', 2.5, 'or', q => {
    const N = 26, sg = foe ? -1 : 1, UX = 1.05 * sg + dx, UY = -1.15 * sg, d = { x: foe ? -2.08 + dx : 2.19 + dx, y: -1.72 * sg, z: .245, th: 0, roll: foe ? Math.PI + .4 : .40, sc: 1 }, home = { ...d }, up = { x: UX, y: UY, z: 1.05, th: .55 * sg, roll: d.roll - .3, sc: 1.3 }, { tl, g } = q; q.noDeck = [ct, foe ? 2 : 0]; q.foc = [UX, UY, 0];
    tl.to(g, { scene: .45, duration: .35 }, 0).to(d, { ...up, duration: .4, ease: 'power3.inOut' }, .02).to(d, { ...home, duration: .45, ease: 'power3.inOut' }, 1.92).to(g, { scene: 0, duration: .4 }, 2.0);
    const r = ringOn(q, { st: 6, r: 1.15, pow: .55, x: UX, y: UY }, .25, .4); tl.to(r, { a: 0, duration: .35 }, 1.85);
    const T0 = [.42, 1.17], L = .72, dz = .0135;
    q.under.push((t, c, lit) => {
      const k = T0.findIndex(a => t >= a && t < a + L), u = k < 0 ? 0 : (t - T0[k]) / L, sp = ss(0, .22, u), out = [];
      for (let j = 0; j < N; j++) { const s = j < N / 2 ? -1 : 1, m = j % (N / 2), to = 2 * m + (s > 0 ? 1 : 0), p = k < 0 ? 1 : ss(0, 1, (u - .24 - to / N * .50) / .24), from = m * dz, z = mix(mix(j * dz, from, sp), to * dz, p) + Math.sin(p * Math.PI) * .10, x = s * .36 * sp * (1 - p); out.push([k < 0 ? j * dz : z, x, s * .55 * sp * (1 - p), s * -.12 * sp * (1 - p)]); }
      out.sort((a, b) => a[0] - b[0]); const cr = Math.cos(d.roll), sr = Math.sin(d.roll), ct = Math.cos(d.th), st = Math.sin(d.th);
      out.forEach(([z, x, yaw, ro], i) => card(T.back, T.back, [d.x + x * cr * d.sc, d.y + x * sr * ct * d.sc - z * st * d.sc, d.z + x * sr * st * d.sc + z * ct * d.sc], d.th, yaw, d.roll + ro, d.sc, { lit: mix(lit, .55, cl(d.z)) * (i % 2 ? 1 : .82), shadow: i ? 0 : .7 }));
    });
    q.parts.push(t => { for (const a of T0) for (let i = 0; i < 70; i++) { const f = (t - a - .2 - h1(i) * .4) / .45; if (f < 0 || f > 1) continue; const an = h1(i + 2) * 6.283; put(UX + Math.cos(an) * (.3 + f * .5), UY + Math.sin(an) * (.35 + f * .4), 1.05 + (h1(i + 5) - .3) * .5, 12 * (1 - f) + 2, 1.8, 1.1, .4, (1 - f) * .6); } });
    q.snd = [['card_shuffle', .45, 1], ['card_shuffle', 1.2, .9], ['card_place', 2.35, .7, .09]];
  });
// ---------- textures des cartes ----------
T.back = tex(I.dos, 1); for (const [k, n] of [['base', 'base'], ['fire', 'feu'], ['line', 'lignes'], ['fus', 'moi'], ['opp', 'adv'], ['rel', 'relief']]) T[k] = I[n] ? tex(I[n]) : (() => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1, 1); return tex(c); })(); T.old = T.base;
if (NAT) T.lm = tex(I.nature[0]);
if (VOLC) { T.lm = tex(I.lave[0]); T.lt = tex(I.lave[1], 1); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT); }
{ const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 64; i++) { x.fillStyle = ['#d8cdb8', '#a89c86', '#e6dcc8', '#8f8470'][(i * 7 + (i >> 2)) % 4]; x.fillRect(0, i * 4, 8, 3); x.fillStyle = '#4a4236'; x.fillRect(0, i * 4 + 3, 8, 1); } T.edge = tex(c, 1); }
const TX = new Map(), LIM = 40; // cartes : les plus anciennes sont rendues à la mémoire
const fitTex = (im, w) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w / .69); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); const t = tex(c, 1); c.width = c.height = 0; return t; };
function want(key, load) { let e = TX.get(key); if (e) { TX.delete(key); TX.set(key, e); return e; } e = { t: null }; e.p = load().then(t => { e.t = t; if (dead) gl.deleteTexture(t); }).catch(() => {}); TX.set(key, e); if (TX.size > LIM) for (const [k, o] of TX) { if (TX.size <= LIM) break; if (o.t && !inUse.has(o.t)) { gl.deleteTexture(o.t); TX.delete(k); } } return e; }
let dead = false; const inUse = new Set();
const cardT = (code, big) => want(code + (big ? 'b' : 's'), async () => fitTex(await pic(await frCard(artOf(code), big ? 'b' : 's')), big ? 480 : 260)), sleeveT = u => want(u, async () => fitTex(await pic(u), 260));
const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
// ---------- boucle ----------
let cur_ = null, tail = null, raf = 0, lost = false, last = 0;
function show(t, c) { const q = cur_ || tail; PA = q ? 1 - ss(q.end, q.end + TAIL, t) : 1; if (!q) { OS = [0, 0]; statAt = null; frame(NEUTRAL, c, lit => rest(lit), () => drawPts()); return; } OS = q.os; FOE_ = q.foe; q.draw(t, c); OS = [0, 0]; }
const clearTxt = () => { for (const i of ['#b3kind', '#b3name', '#b3atk']) { const e = $(i); if (e) e.style.opacity = 0; } };
function tick(now) {
  raf = 0; if (dead || lost) return; if (document.hidden) return;
  if (!cur_ && !tail && now - last < 30) { raf = requestAnimationFrame(tick); return; } const dt = Math.min(50, now - last) / 1000; if (cur_) slow = mix(slow, now - last, .04); last = now; // plateau au repos : 30 images par seconde suffisent
  // le temps avance image par image (50 ms au plus) : un ralentissement du téléphone ne fait jamais sauter la fin
  // hold = [instant, durée] : au contact d'une grosse carte, l'image se fige un très court instant
  const q = cur_ || tail; if (q) { if (q.hold && q.t >= q.hold[0] && q.hold[1] > 0) q.hold[1] -= dt; else q.t = q.t == null ? 0 : q.t + dt * q.speed; } show(q ? q.t : -1, now / 1000);
  if (cur_ && cur_.t >= cur_.end) { const f = cur_.ok; tail = cur_; cur_ = null; f(); } // la scène s'efface en douceur pendant que les vraies cartes reviennent
  else if (tail && !cur_ && tail.t >= tail.end + TAIL) endTail();
  raf = requestAnimationFrame(tick);
}
const endTail = () => { if (tail) { if (slow > 26 && CAP > W && quality() !== 'high') CAP = Math.round(Math.max(900, W * .8)); tail.free(); tail = null; clearTxt(); } };
const kick = () => { if (!raf && !dead && !lost) raf = requestAnimationFrame(tick); };
document.addEventListener('visibilitychange', kick); addEventListener('resize', kick);
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; if (cur_) { const f = cur_.ok; cur_ = null; clearTxt(); f(); } cv.style.display = 'none'; });
const setField = f => { FIELD = f; inUse.clear(); f.forEach(c => { inUse.add(c.t); if (c.b) inUse.add(c.b); }); };
// joue une scène : o.x / o.y = vraie case ; les cartes de o.tex, o.mats… sont déjà des textures
function run(kind, o) {
  if (dead || lost) return Promise.resolve(); endTail();
  const big = /fusion|synchro|xyz|link|rituel/.test(kind), k = big ? 1.1 : 1; // vitesse d'origine des scènes, la même à chaque fois
  const centred = big || /speciale/.test(kind); o.mats ||= []; LX = 0; RX = .5;
  o.os = centred ? [o.x, o.y + MID / 2] : [0, 0];
  if (TAG) { // la scène se joue au milieu du terrain concerné, la carte finit sur sa vraie case
    if (big) { LX = o.x - o.dx; o.os[0] = o.dx; } else if (kind === 'activer') o.os = [o.dx, 0];
    if (o.os[0]) { const w = y => (y + D) * CS + H * SN, w0 = w(TG[1] + o.os[1]), rel = (x, y) => x + o.os[0] * (1 - w(y) / w0); o.mats = o.mats.map(m => ({ ...m, x: rel(m.x, m.y) })); if (o.gx != null) o.gx = rel(o.gx, o.gy); if (kind === 'activer') o = { ...o, x: rel(o.x, o.y) - o.dx }; }
    RX = proj([o.dx, 0, 0], 0)[0]; for (const i of ['#b3kind', '#b3name']) $(i).style.left = RX * 100 + '%';
  } const all = [o.tex, o.ttex, ...o.mats.map(m => m.t)].filter(Boolean); all.forEach(t => inUse.add(t));
  let q; if (kind === 'fusion') { FM = o.mats.length ? o.mats : [{ t: T.back, x: o.x - PX, y: -3 }, { t: T.back, x: o.x + PX, y: -3 }]; M0 = FM.map(m => [m.x - o.os[0], m.y - o.os[1], .012]); FT = o; q = { end: END, hold: [HIT + .025, .11], draw: (t, c) => { statAt = null; fusion(t, c); } }; sfx('card_activate', { delay: .05 / k, vol: .6 }); sfx('sum_fusion', { delay: Math.max(0, FLASH / k - .98) }); sfx('sum_big', { delay: Math.max(0, HIT / k - .88), vol: .9 }); }
  else { (o.list || []).forEach(c => inUse.add(c.tex)); S = { x: LX, y: TG[1], z: FLAT, roll: o.roll || 0 }; HAND.x = o.hx ?? .25; PC = o.tint || null; near = /destruction|aspire|rappel|eveil|cible|annule/.test(kind); q = DEF[kind](o); for (const [id, at, v = .9, lead = 0] of q.snd) sfx(id, { delay: Math.max(0, at / k - lead), vol: v }); }
  return new Promise(ok => { cur_ = { ...q, draw: q.draw, os: o.os, foe: !!o.foe, speed: k, ok, free: () => { all.forEach(t => inUse.delete(t)); (o.list || []).forEach(c => inUse.delete(c.tex)); q.tl?.kill(); } }; kick(); });
}
return { run, kick, turnGlow: (foe, x) => { TGL.t = performance.now() / 1000; TGL.x = x; TGL.foe = foe; kick(); }, cardT, sleeveT, within, setField, setCount: c => { CNT = c; }, setBacks: b => { BK = b; }, T, proj, colX: (px, y, z) => { const r = cv.getBoundingClientRect(); return ((px - r.left) / r.width * IW - CX) / F * ((y + D) * CS - (z - H) * SN); }, playing: () => !!cur_, skip: () => { if (cur_) { cur_.t = cur_.end; } }, ok: () => !dead && !lost, step: (t, c) => show(t, c),
  close() { dead = true; cancelAnimationFrame(raf); if (cur_) { const f = cur_.ok; cur_ = null; f(); } document.removeEventListener('visibilitychange', kick); removeEventListener('resize', kick); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}

// ---------- côté page ----------
let E = null, tagE = null, opening = null, root = null;
const wanted = () => quality() !== 'low' && !reduce() && matchMedia('(orientation:landscape)').matches;
export const ready = () => !!E && E.ok() && !reduce();
export const playing = () => !!E && E.playing();
export const skip = () => E?.skip();
function box(tag) { let b = document.getElementById('b3d'); if (!b) { b = document.createElement('div'); b.id = 'b3d'; b.setAttribute('aria-hidden', 'true'); document.getElementById('app').before(b); const t = document.createElement('div'); t.id = 'b3t'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = '<div><div id="b3kind"></div><div id="b3name"></div><div id="b3atk"></div></div>'; document.body.appendChild(t); } document.getElementById('b3t').className = tag ? 'p2' : 'p1'; b.className = (tag ? 'p2' : 'p1') + ' ' + plateau(); return b; }
// thèmes du plateau : mêmes cases, même caméra ; suf = décor refait, im = images en plus (fabriquées par 3d/<thème>.py)
const THEMES = { volcan: { k: 'lave', suf: '-volcan-4', im: ['pN-lave-4', 'lave-1'] }, nature: { k: 'nature', suf: '-nature-3', im: ['pN-nature-3'] } };
const plateau = () => S.data.settings?.plateau || 'classique';
async function open(tag) {
  if (opening) return opening; close(); const b = box(tag); if (!wanted()) return;
  opening = (async () => { const n = tag ? 'p2' : 'p1', names = tag ? ['base', 'lignes', 'relief'] : ['base', 'feu', 'lignes', 'moi', 'adv', 'relief'], F = THEMES[plateau()]; const lv = F && Promise.all(F.im.map(k => pic(`img/b3d/${k.replace('pN', n)}.webp`))); const [, dos, ...im] = await Promise.all([gsapReady(), pic('img/b3d/dos.webp'), ...names.map(k => pic(`img/b3d/${n}-${k}${F && /base|lignes|relief/.test(k) ? F.suf : ''}.webp`)), document.fonts.load('700 32px Cinzel')]);
    const cv = document.createElement('canvas'); b.replaceChildren(cv); const I = { dos }; names.forEach((k, i) => { I[k] = im[i]; }); if (lv) I[F.k] = await lv; E = engine(cv, CAMS[tag ? 2 : 1], I); tagE = tag; b.classList.add('on'); document.body.classList.add('b3on'); E.kick(); if (root) sync(root, tag); })()
    .catch(e => { console.warn('plateau 3D indisponible', e); E = null; b.classList.remove('on'); }).finally(() => { opening = null; });
  return opening;
}
export function close() { E?.close(); E = null; document.body.classList.remove('b3on', 'b3play'); document.getElementById('b3d')?.remove(); document.getElementById('b3t')?.remove(); }
const urlOf = el => (getComputedStyle(el).getPropertyValue('--sv-' + el.dataset.sv).match(/url\(["']?([^"')]+)/) || [])[1];
const num = (el, s) => { const e = el.querySelector(s); return e ? +(e.dataset.n ?? e.textContent) || 0 : 0; };
// appelé après chaque dessin de la page : ouvre le décor, suit les piles, prépare les cartes visibles
export function sync(el, tag) {
  root = el; layout(tag); if (!document.getElementById('b3d') || (E && tagE !== tag) || (!E && !opening && wanted() && !document.getElementById('b3d').dataset.ko)) { if (!opening) open(tag).then(() => { const b = document.getElementById('b3d'); if (b && !E) b.dataset.ko = 1; }); return; }
  if (!E) return; const bs = tag ? [...el.querySelectorAll('.tb')].sort((a, b) => a.dataset.side - b.dataset.side) : [el];
  E.setCount(bs.map(b => { const r = [...b.querySelectorAll('.srow')], n = (i, c) => num(r[i]?.children[c] || b, ':scope > .num'); return r.length < 5 ? [0, 0, 0, 0] : [n(4, 6), n(4, 0), n(0, 0), n(0, 6)]; }));
  E.setBacks(bs.map(b => { const r = [...b.querySelectorAll('.srow')], s = (i, c) => { const e = r[i]?.children[c]?.querySelector('[data-sv]'), u = e && e.dataset.sv && urlOf(e); return u ? E.sleeveT(u).t : null; }; return [s(4, 6), s(4, 0), s(0, 0), s(0, 6)]; }));
  el.querySelectorAll('[data-zone] .scd[data-code], .hcd[data-code]').forEach(c => { if (+c.dataset.code) E.cardT(+c.dataset.code); }); E.kick();
}
// images des cartes visibles : une scène les attend, sinon une carte face recto s'y verrait de dos
const seen = () => [...root.querySelectorAll('[data-zone] > .scd:not(.down)')].map(c => +c.dataset.code && E.cardT(+c.dataset.code));
// cartes posées, telles que la page les montre (celles qui arrivent encore sont cachées)
function field(extra = []) {
  const out = []; root.querySelectorAll('[data-zone] > .scd').forEach(c => { if (c.style.visibility === 'hidden') return; const p = place(c); if (!p) return; const opp = c.parentElement.classList.contains('o'), down = c.classList.contains('down'), sv = c.dataset.sv && urlOf(c), b = sv ? E.sleeveT(sv).t : null, code = +c.dataset.code; const face = !down && code ? E.cardT(code).t : null; out.push({ x: p.x, y: p.y, roll: (opp ? Math.PI : 0) + (c.classList.contains('def') ? Math.PI / 2 : 0), t: face || b || E.T.back }); });
  for (const e of extra) { const p = place(e.zone); if (p) out.push({ x: p.x, y: p.y, roll: e.roll, t: (e.code && E.cardT(e.code).t) || E.T.back }); } return out;
}
// couleur du cadre de la carte (lumière), montrée au moment où elle touche sa case ; null si la carte m'est cachée (carte posée par l'adversaire)
const OR = [1, .45, .11]; // la même lueur dorée pour toute carte posée, invoquée ou activée, quel que soit son type
// début de tour : la partie de terrain du joueur s'allume en jaune (faux si le plateau 3D n'est pas là)
export const turnGlow = (foe, side) => { if (!ready()) return false; E.turnGlow(foe, tagE ? (side ? 1 : -1) * CAMS[2].OFF : 0); return true; };
const st = code => { const c = S.cards.get(+code) || {}; return { name: c.name || '', atk: c.atk ?? null, def: /link/.test(c.frameType || '') ? null : c.def ?? null }; };
// joue une scène sur le plateau. it : { zone, code, foe, def, mats: [{ zone, code, roll }], wait: [{ zone, code, roll }], to, direct, trap, flip, gy, deckN, big }
export async function play(kind, it) {
  if (!ready()) return false; const p = it.zone ? place(it.zone) : { x: 0, y: 0, ct: it.ct || 0 }; if (!p) return false;
  const main = it.code ? E.cardT(it.code, it.big) : null, mats = (it.mats || []).map(m => ({ ...m, e: m.code ? E.cardT(m.code) : null })), tg = it.to ? place(it.to) : null, tz = it.to?.querySelector('.scd'), tc = tz && !tz.classList.contains('down') && +tz.dataset.code ? E.cardT(+tz.dataset.code) : null;
  await E.within(Promise.all([main, it.code && E.cardT(it.code), tc, ...mats.map(m => m.e), ...seen()].filter(Boolean).map(e => e.p)), 2500); if (!ready() || !root?.isConnected) return false;
  const roll = (it.foe ? Math.PI : 0) + (it.def ? Math.PI / 2 : 0), T0 = E.T.back, o = { ...st(it.code), x: p.x, y: p.y, ct: p.ct, foe: it.foe, roll, tex: main?.t || (it.code && E.cardT(it.code).t) || T0, trap: it.trap, flip: it.flip, tint: OR, direct: it.direct, n: it.deckN, dx: tagE ? (p.ct ? 1 : -1) * CAMS[2].OFF : 0 };
  o.mats = mats.map((m, i) => { const q = m.zone && place(m.zone); return q ? { t: m.e?.t || T0, x: q.x, y: q.y, roll: m.roll } : { t: m.e?.t || T0, x: p.x + (i % 2 ? .5 : -.5) * (1 + (i >> 1) * .6), y: it.foe ? 2.6 : -2.8, roll: it.foe ? Math.PI : 0 }; });
  if (tagE && it.main) o.hx = it.foe ? E.colX(it.main.x, 2, .8) : E.colX(it.main.x, -2.55, 1.1); // de quelle main elle part, ou dans laquelle elle arrive
  if (it.gy) { const g = place(it.gy); o.gx = g?.x ?? p.x; o.gy = g?.y ?? p.y; } if (kind === 'attaque') { const s = it.foe ? -1 : 1; o.tx = tg ? tg.x : p.x * .3; o.ty = tg ? tg.y : 2.0 * s; o.ttex = tc?.t || T0; o.troll = (it.foe ? 0 : Math.PI) + (tz?.classList.contains('def') ? Math.PI / 2 : 0); }
  const hide = [it.zone, it.to].filter(Boolean).map(z => z.querySelector(':scope > .scd')).filter(Boolean), was = hide.map(e => e.style.visibility); if (/attaque|activer|destruction|bannir/.test(kind)) hide.forEach(e => { e.style.visibility = 'hidden'; });
  E.setField(field(it.wait)); hide.forEach((e, i) => { e.style.visibility = was[i]; });
  document.body.classList.add('b3play'); try { await E.run(kind, o); } finally { document.body.classList.remove('b3play'); } return true;
}
// scènes à plusieurs cartes (destructions, envois, signaux). list : { el (case, pile ou carte en main), code, foe, def, down, to (pile d'arrivée) } ; o : réglages de la scène
export const warm = codes => ready() ? E.within(Promise.all(codes.filter(Boolean).map(c => E.cardT(c).p)), 1500) : null;
export async function playList(kind, list, o = {}) {
  if (!ready()) return false; const es = list.map(c => c.code ? E.cardT(c.code) : null); await E.within(Promise.all([...es, ...seen()].filter(Boolean).map(e => e.p)), 2500); if (!ready() || !root?.isConnected) return false;
  const L = list.map((c, i) => { let p = place(c.el); const hand = !p && c.x != null; if (hand) p = { x: c.foe ? E.colX(c.x, 2, .8) : E.colX(c.x, tagE ? -2.55 : -1.95, 1.1), y: c.foe ? (tagE ? 2 : 1.6) : tagE ? -2.55 : -1.95, z: c.foe ? .8 : 1.1, th: c.foe ? .3 : 1.2 }; if (!p) return null;
    const t = c.to && place(c.to), roll = (c.foe && !hand ? Math.PI : 0) + (c.def ? Math.PI / 2 : 0); return { ...p, foe: c.foe, roll, tex: es[i]?.t || E.T.back, back: !!c.down && !!es[i]?.t, gx: t?.x ?? p.x, gy: t?.y ?? p.y, hx: c.hx != null ? c.foe ? E.colX(c.hx, tagE ? 2 : 1.6, .8) : E.colX(c.hx, tagE ? -2.55 : -1.95, 1.1) : null }; }).filter(Boolean);
  if (!L.length) return false; const src = o.src && place(o.src), hide = list.map(c => c.el?.matches?.('[data-zone]') && c.el.querySelector(':scope > .scd')).filter(Boolean), was = hide.map(e => e.style.visibility); hide.forEach(e => { e.style.visibility = 'hidden'; }); E.setField(field(o.wait)); hide.forEach((e, i) => { e.style.visibility = was[i]; });
  document.body.classList.add('b3play'); try { await E.run(kind, { ...o, src, list: L, x: L[0].x, y: L[0].y, dx: 0, foe: false }); } finally { document.body.classList.remove('b3play'); } return true;
}
