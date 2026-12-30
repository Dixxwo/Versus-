import json,base64,os
V='/home/claude/versus/'; g=lambda p:(lambda s:json.loads(s[s.index('=')+1:]))(open(p).read()); A=g('/home/claude/apercu-classeur/page/assets.js'); O=g('/home/claude/apercu-onglets/page/assets.js')
for k in('map','v','i','cuir'): 
    if k in A and k not in('i','v'): A.pop(k)
for k in O:
    if k.startswith('nav_') or k=='av1': A[k]=O[k]
import sys,io; sys.path.insert(0,'/home/claude/apercu-boost'); from rd import rd; import numpy as np; from PIL import Image
for k in('base','fire','glow'):
    if not os.path.exists(f'd_{k}'): print('ancien',k); continue
    x=io.BytesIO(); Image.fromarray((np.clip(rd(k,'.')/4,0,1)**(1/2.4)*255+.5).astype('uint8')).save(x,'WEBP',quality=90); A[k]='data:image/webp;base64,'+base64.b64encode(x.getvalue()).decode()
A['snd']={n:base64.b64encode(open(V+f'assets/audio/sceau/{n}.mp3','rb').read()).decode() for n in 'ui_click_main ui_select ui_tab duel_start card_draw card_reveal ui_notify'.split()}
open('page/assets.js','w').write('window.ASSETS='+json.dumps(A,separators=(',',':'))); print(os.path.getsize('page/assets.js')//1024)
S=open('/home/claude/apercu-classeur/page/classeur.js').read(); E=S[:S.index('// ---- géométrie : planche')]
def R(a,b):
    global E
    assert E.count(a)==1,(E.count(a),a[:70]); E=E.replace(a,b)
R("uniform vec3 G;uniform vec2 k,of;","uniform vec3 G,tn;uniform vec2 k,of;"); R("vec2 q=(v-.5)*.965+.5+of;vec3 z=(d(b,q)*k.x+","vec2 q=(v-.5)*.965+.5+of;vec3 z=(d(b,q)*k.x*tn+"); R("vec3(.075,.050,.022)*smoothstep(.42,.9,n)","vec3(.075,.050,.022)*tn*smoothstep(.42,.9,n)")
i=S.index("  gl.bindFramebuffer(gl.READ_FRAMEBUFFER"); post=S[i:S.index("\n}",i)]
def P(a,b):
    global post
    assert post.count(a)==1,(post.count(a),a); post=post.replace(a,b)
P("Math.cos(c * 93) * sh, 1, 0)","Math.cos(c * 93) * sh, 1 + G.zoom * m1, 0)"); P("gl.uniform2f(cur.c, .5, .5)","gl.uniform2f(cur.c, .5 + F * CX / -(ZP + 1.1) / 2, .5)"); P("gl.uniform3fv(cur.fc, [1, 1, 1])","gl.uniform3fv(cur.fc, [1.4, 1.1, .7])"); P("fl: 0,","fl: G.fl * G.fl * (still ? .05 : .3),")
i=S.index("// ---- sons"); snd=S[i:S.index("function flap",i)]
t=open('tail.js').read().replace('/*POST*/',post).replace('/*SON*/',snd)
open('page/accueil.js','w').write(E+t)
