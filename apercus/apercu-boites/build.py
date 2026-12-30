import json,base64,os
V='/home/claude/versus/'; s=open('/home/claude/apercu-fin/page/assets.js').read(); A=json.loads(s[s.index('=')+1:])
for k in('board','a_pharaon','a_chevalier'): A.pop(k,0)
A['cuir']='data:image/webp;base64,'+base64.b64encode(open('/home/claude/apercu-boites/cuir.webp','rb').read()).decode()
A['snd']={n:base64.b64encode(open(V+f'assets/audio/sceau/{n}.mp3','rb').read()).decode() for n in 'card_to_hand card_place card_draw card_shuffle ui_tab ui_open ui_close ui_click ui_select ui_notify sum_normal'.split()}
open('page/assets.js','w').write('window.ASSETS='+json.dumps(A,separators=(',',':'))); print(os.path.getsize('page/assets.js')//1024)
E=open('/home/claude/apercu-fin/page/fin.js').read(); E=E[:E.index('// ---- état')]
a="  // tronçon de foudre"; assert E.count(a)==1
E=E.replace(a,'''  // boîte de deck : coque d'obsidienne veinée d'or, coins et cerclages en métal, illustration sous verre, V en relief sur le couvercle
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
'''+a)
open('page/boites.js','w').write(E+open('tail.js').read())
