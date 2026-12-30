import json,base64,os
V='/home/claude/versus/'; s=open('/home/claude/apercu-vs/page/assets.js').read(); A=json.loads(s[s.index('=')+1:]); 
for k in('board2','coin','a_prodige','a_mystique'): A.pop(k,0)
A['snd']={n:base64.b64encode(open(V+f'assets/audio/sceau/{n}.mp3','rb').read()).decode() for n in 'victory defeat draw_game lp_down destroy_epic sum_big atk_direct card_reveal ui_notify ui_click_main card_place'.split()}
open('page/assets.js','w').write('window.ASSETS='+json.dumps(A,separators=(',',':'))); print(os.path.getsize('page/assets.js')//1024)
E=open('/home/claude/apercu-vs/page/vs.js').read(); E=E[:E.index('// ---- état')]
def R(a,b):
    global E
    assert E.count(a)==1,(E.count(a),a[:70]); E=E.replace(a,b)
# effondrement du V : chaque éclat se décroche à son tour et tombe en tournant
R("uniform float s,k,t,sl,sr,bz;","uniform float s,k,t,sl,sr,bz,fa;"); R("mat3 r=ro(ax,f*(5.+h(i+4.)*5.)+t*f*(.5+h(i+9.)));","float gg=max(0.,fa-h(i+11.)*.75);mat3 r=ro(ax,f*(5.+h(i+4.)*5.)+t*f*(.5+h(i+9.))+gg*(2.+h(i+4.)*4.));")
R("q=l+cc-vec3(0.,0.,.08);","q=l+cc-vec3(0.,0.,.08)+vec3((h(i+12.)-.5)*gg*1.1,-gg*gg*2.9,(h(i+13.)-.3)*gg*1.2);"); R("else q.y+=bz;","else{float gg=max(0.,fa-.55);q.y+=bz-gg*gg*3.2;q.z+=gg*.4;q=ro(vec3(0.,0.,1.),gg*.8)*q;m=ro(vec3(0.,0.,1.),gg*.8)*m;x=ro(vec3(0.,0.,1.),gg*.8)*x;}")
R("  // tronçon de foudre",'''  // écran qui se brise : triangles portant l'image du plateau
  glass: prog(`layout(location=0)in vec2 a;layout(location=1)in vec2 b;layout(location=2)in vec2 c;uniform float t,cr;out vec2 u;out float sh;void main(){u=a*.5+.5;float g=max(0.,t-c.x*.35-length(b)*.10);vec2 d=(a-b)*(1.-.012*cr);float p=g*(2.+c.y*5.),q=g*(c.x-.5)*7.;d.x*=2.172;vec3 v=vec3(d.x,d.y*cos(p),d.y*sin(p));v=vec3(v.x*cos(q)-v.y*sin(q),v.x*sin(q)+v.y*cos(q),v.z);v.x/=2.172;vec2 o=b+normalize(b+.001)*g*(.25+c.y*.5)-vec2(0.,g*g*5.2*(.7+c.x*.6));float z=1.+v.z*.35-g*.35*c.y;gl_Position=vec4(o+v.xy,0.,1.)*max(.3,z);gl_Position.z=0.;sh=1.+sin(p)*.8+cr*(c.x-.5)*.35;}`,
    `in vec2 u;in float sh;out vec4 o;uniform sampler2D m;uniform float dk;'''+E[E.index("vec3 iv(vec3 y)"):E.index("}",E.index("vec3 iv(vec3 y)"))+1]+'''void main(){if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)discard;vec3 c=iv(texture(m,vec2(u.x,1.-u.y)).rgb)*sh*dk;o=vec4(c+vec3(.012,.006,.005)*dk,1.);}`),
  // tronçon de foudre''')
open('page/fin.js','w').write(E+open('tail.js').read())
