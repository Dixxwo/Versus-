import sys,io,base64,json,os
sys.path.insert(0,'/home/claude/apercu-boost'); import numpy as np
from PIL import Image
from rd import rd
V='/home/claude/versus/'; f=lambda p:open(V+p,'rb').read(); uri=lambda b,m:f'data:{m};base64,'+base64.b64encode(b).decode()
s=open('/home/claude/apercu-logo/page/assets.js').read(); A=json.loads(s[s.index('=')+1:]); o={k:A[k] for k in('base','fire','glow','cinzel','inter','map','v','i')}
sys.path.insert(0,'/home/claude/apercu-v4'); b=rd('base','/home/claude/apercu-v4')+rd('fire','/home/claude/apercu-v4')*.9+rd('line','/home/claude/apercu-v4')*.8; b=np.clip(b*(2.51*b+.03)/(b*(2.43*b+.59)+.14),0,1)**(1/2.2); m=Image.fromarray((b*255).astype('uint8')).resize((1694,780)); x=io.BytesIO(); m.save(x,'WEBP',quality=86); o['board']=uri(x.getvalue(),'image/webp'); o['coin']=uri(open('/home/claude/apercu-vs/coin.webp','rb').read(),'image/webp')
x=io.BytesIO(); Image.open('/home/claude/apercu-vs/duo.png').save(x,'WEBP',quality=86); o['board2']=uri(x.getvalue(),'image/webp')
for k in 'dragon loup flamme aile eclair lune epees couronne tour'.split(): o['e_'+k]=uri(f(f'img/crest/embleme-{k}.webp'),'image/webp')
for k in 'pharaon chevalier prodige mystique'.split(): o['a_'+k]=uri(f(f'img/av_{k}.webp'),'image/webp')
o['snd']={n:base64.b64encode(f(f'assets/audio/sceau/{n}.mp3')).decode() for n in 'atk_launch sum_big duel_start atk_clash ui_click_main card_place ui_select card_reveal ui_notify'.split()}
open('page/assets.js','w').write('window.ASSETS='+json.dumps(o,separators=(',',':'))); print(os.path.getsize('page/assets.js')//1024)
B=open('/home/claude/apercu-boost/page/boost.js').read(); E=open('/home/claude/apercu-logo/engine.js').read()
def R(s,a,b): assert s.count(a)==1,(s.count(a),a[:60]); return s.replace(a,b)
i=B.index("  card: prog("); card=B[i:B.index("  shadow: prog(")]
E=R(E,"  // tronçon de foudre",card+'''  // deux camps : or à gauche, argent violet à droite, séparés par une faille d'énergie
  camp: prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform float t,l,r,g;void main(){vec2 p=(v-.5)*vec2(${AR},1.);float e=p.x-p.y*.36+(ns(vec2(p.y*7.,t*2.4))-.5)*.05*g,s=e<0.?-1.:1.,k=s<0.?l:r;vec2 q=vec2(p.x*2.2-t*s*1.5,p.y*11.);
    float w=smoothstep(1.35*(1.-k)-.02,1.35*(1.-k)+.35,1.25-abs(p.x));float n=pow(ns(q)*.6+ns(q*vec2(1.7,2.3)+9.)*.5,3.);vec3 A=s<0.?vec3(.95,.43,.09):vec3(.27,.23,.74);vec3 c=A*(.05+n*.48)*(.45+.9*abs(p.x))*w;c+=A*exp(-abs(e)*5.)*.24*g*w;c+=vec3(3.2,2.4,1.6)*exp(-e*e*9000.)*g+A*2.*exp(-abs(e)*46.)*g;o=vec4(c*k,.45*w*k);}`),
  // tronçon de foudre''')
E=R(E,"uniform float s,k,t,sp,bz;","uniform float s,k,t,sl,sr,bz;"); E=R(E,"q+=vec3(D*sp*1.5,-sp*.2+D*sp*.1,sp*1.6);mat3 y=ro(vec3(0.,1.,0.),D*-sp*.7);","q+=vec3(D*sp*2.6,0.,0.);mat3 y=ro(vec3(0.,1.,0.),0.);"); E=R(E,"float D=d.y<.5?-1.:1.;","float D=d.y<.5?-1.:1.,sp=d.y<.5?sl:sr;")
E=R(E,"uniform sampler2D m,b1,b2;","uniform sampler2D m,b1,b2,bd;uniform float op,bz2;"); E=R(E,"q=clamp(u/vec2(","q;float ee=(v.x-.5)*"+"${AR}-(v.y-.5)*.36,sd=ee<0.?-1.:1.;u.x-=sd*op;q=clamp(u/vec2(")
i=E.index("void main(){vec2 u=(v-.5)*"); INV="vec3 iv(vec3 y){y=clamp(pow(y,vec3(2.2)),0.,.985);vec3 a=2.51-2.43*y,b=.03-.59*y;return (-b+sqrt(b*b+.56*a*y))/(2.*a)/1.08;}"
E=R(E,"vec3 ac(vec3 x){",INV+"vec3 ac(vec3 x){"); E=R(E,"vec2 e=v-.5;z*=1.-dot(e,e)*.7;","if(op>.001){vec3 bo=iv(texture(bd,vec2(.5)+(vec2(v.x,1.-v.y)-.5)/bz2).rgb);float d=abs(ee)-op;z=mix(z,bo,smoothstep(.003,-.003,d));vec3 gg=ee<0.?vec3(1.,.66,.26):vec3(.72,.66,1.);z+=(vec3(3.)*exp(-d*d*30000.)+gg*exp(-abs(d)*26.)*1.2)*smoothstep(1.35,.9,op);}vec2 e=v-.5;z*=1.-dot(e,e)*.7;")
NEW="""  // plateau en fond, pour la pièce et le dé
  pic: prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D m;uniform float bz2,dk;"""+INV+"""void main(){vec2 p=(v-.5)*vec2(2.172,1.);o=vec4(iv(texture(m,vec2(.5)+(vec2(v.x,1.-v.y)-.5)/bz2).rgb)*(1.-dk*smoothstep(.12,.75,length(p))),1.);}`),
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
"""
E=R(E,"  // tronçon de foudre",NEW+"  // tronçon de foudre")
a=B.index("function drawCardAt"); dc=B[a:B.index("function shadowOf")]
open('page/vs.js','w').write(E.replace("$('#stage')","$('#stage')")+"const HALF = .53, RT = .69;\n"+dc+open('tail.js').read())
