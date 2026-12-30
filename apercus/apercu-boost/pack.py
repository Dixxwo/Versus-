import numpy as np,base64,io,json,os
from PIL import Image
from rd import rd
V='/home/claude/versus/';o={}
def uri(b,m): return f'data:{m};base64,'+base64.b64encode(b).decode()
for k in('base','fire','glow'):
    src=k if os.path.exists(f'p_{k}.exr') else 'base'; a=rd(src); im=Image.fromarray((np.clip(a/4,0,1)**(1/2.4)*255+.5).astype('uint8')); b=io.BytesIO(); im.save(b,'WEBP',quality=94,method=6); o[k]=uri(b.getvalue(),'image/webp'); print(k,im.size,len(b.getvalue())//1024)
f=lambda p:open(V+p,'rb').read()
for k in('dragon','loup','flamme','aile','eclair','lune','epees','couronne','tour'): o['e_'+k]=uri(f(f'img/crest/embleme-{k}.webp'),'image/webp')
o['drake']=uri(open('dragon_c.webp','rb').read(),'image/webp'); o['nrm']=uri(open('nrm.webp','rb').read(),'image/webp'); o['mesh']=json.load(open('mesh.json'))
o['cinzel']=uri(f('fonts/cinzel-latin-900-normal.woff2'),'font/woff2'); o['inter']=uri(f('fonts/inter-latin-600-normal.woff2'),'font/woff2')
o['snd']={n:base64.b64encode(f(f'assets/audio/sceau/{n}.mp3')).decode() for n in 'sum_fusion sum_big sum_link sum_special sum_normal sum_xyz card_move card_place card_flip_up card_draw card_reveal card_to_hand ui_notify ui_click'.split()}
open('page/assets.js','w').write('window.ASSETS='+json.dumps(o,separators=(',',':'))); print(os.path.getsize('page/assets.js')//1024,'Ko')
