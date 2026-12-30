import json,base64,os
V='/home/claude/versus/'; s=open('/home/claude/apercu-boites/page/assets.js').read(); A=json.loads(s[s.index('=')+1:])
A['snd']={n:base64.b64encode(open(V+f'assets/audio/sceau/{n}.mp3','rb').read()).decode() for n in 'card_move card_place card_draw card_shuffle card_reveal ui_open ui_back ui_tab ui_notify sum_special'.split()}
open('page/assets.js','w').write('window.ASSETS='+json.dumps(A,separators=(',',':'))); print(os.path.getsize('page/assets.js')//1024)
E=open('/home/claude/apercu-boites/page/boites.js').read(); T_=E; E=E[:E.index('// ---- géométrie de la boîte')]
def R(a,b):
    global E
    assert E.count(a)==1,(E.count(a),a[:70]); E=E.replace(a,b)
# cartes du jeu d'exemple : reprises de l'aperçu « création de deck »
D=open('/home/claude/apercu-deck/page/deck.js').read(); cards=D[D.index('const PAL = {'):D.index('const blob = ')]
a="  // boîte de deck :"
R(a,'''  // couverture de cuir : coins de métal, couture, cadre doré et V au centre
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
'''+a)
open('page/classeur.js','w').write(E+cards.replace('EM = {}, BACK; const art','EM = {}; const art').replace(', RT = ',', RT_ = ')+open('tail.js').read())
