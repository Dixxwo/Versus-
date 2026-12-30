import numpy as np,base64,io,json,os
from PIL import Image
from rd import rd
V='/home/claude/versus/';o={}
def uri(b,m): return f'data:{m};base64,'+base64.b64encode(b).decode()
import sys; sub=sys.argv[1] if len(sys.argv)>1 else '.'
for k in('base','line'):
    im=Image.fromarray((np.clip(rd(k,sub)/4,0,1)**(1/2.4)*255+.5).astype('uint8')); b=io.BytesIO(); im.save(b,'WEBP',quality=94,method=6); o[k]=uri(b.getvalue(),'image/webp'); print(k,im.size,len(b.getvalue())//1024,'Ko')
b=io.BytesIO(); Image.new('RGB',(2,2)).save(b,'PNG')
for k in('fire','fus','opp'): o[k]=uri(b.getvalue(),'image/png')
f=lambda p:open(V+p,'rb').read()
o['old']=uri(f('img/arene3d-premium.webp'),'image/webp')
for k in('dragon','loup','flamme','aile','eclair','lune','epees','couronne','tour'): o[k]=uri(f(f'img/crest/embleme-{k}.webp'),'image/webp')
o['cinzel']=uri(f('fonts/cinzel-latin-900-normal.woff2'),'font/woff2'); o['inter']=uri(f('fonts/inter-latin-600-normal.woff2'),'font/woff2')
o['snd']={n:base64.b64encode(f(f'assets/audio/sceau/{n}.mp3')).decode() for n in 'act_spell act_trap sum_fusion sum_big sum_normal sum_special sum_synchro sum_xyz sum_link sum_ritual card_move card_activate card_place card_flip_up card_gy card_destroy card_banish card_draw card_to_hand atk_declare atk_launch atk_clash atk_destroy card_shuffle card_reveal chain_link chain_resolve negate lp_down lp_up ui_click ui_open ui_confirm ui_back ui_toggle_on ui_toggle_off'.split()}
C=json.load(open('cam.json')); o.update(cam=C['cam'],W=C['W'],H=C['H'],PX=C['PX'],OFF=C['OFF'],bowls=[],av1=uri(f('img/av_pharaon.webp'),'image/webp'),av2=uri(f('img/av_chevalier.webp'),'image/webp'),av3=uri(f('img/av_mystique.webp'),'image/webp'),av4=uri(f('img/av_maitre.webp'),'image/webp'))
for k,q in(('bague',560),('chaine',300)):
    a=Image.open(k+'.png'); a.thumbnail((q,q)); b=io.BytesIO(); a.save(b,'WEBP',quality=88); o[k]=uri(b.getvalue(),'image/webp')
open('page/assets.js','w').write('window.ASSETS='+json.dumps(o)); print(os.path.getsize('page/assets.js')//1024,'Ko')
