import OpenEXR,numpy as np,base64,io,json,os,sys
from PIL import Image
V='/home/claude/versus/';o={};d=sys.argv[1] if len(sys.argv)>1 else '.'
def uri(b,m): return f'data:{m};base64,'+base64.b64encode(b).decode()
for k in('base','fire','line','fus'):
    c=OpenEXR.File(f'/tmp/w/{d}/p_{k}.exr').channels(); a=list(c.values())[0].pixels[...,:3]
    im=Image.fromarray((np.clip(a/4,0,1)**(1/2.4)*255+.5).astype('uint8')); b=io.BytesIO(); im.save(b,'WEBP',quality=90,method=6); o[k]=uri(b.getvalue(),'image/webp'); print(k,im.size,len(b.getvalue())//1024,'Ko')
f=lambda p:open(V+p,'rb').read()
o['old']=uri(f('img/arene3d-premium.webp'),'image/webp')
for k in('dragon','loup','flamme','aile'): o[k]=uri(f(f'img/crest/embleme-{k}.webp'),'image/webp')
o['cinzel']=uri(f('fonts/cinzel-latin-900-normal.woff2'),'font/woff2'); o['inter']=uri(f('fonts/inter-latin-600-normal.woff2'),'font/woff2')
o['snd']={k:base64.b64encode(f(f'assets/audio/sceau/{n}.mp3')).decode() for k,n in dict(spell='act_spell',fusion='sum_fusion',big='sum_big').items()}
o['cam']=json.load(open('/tmp/w/cam.json')); o['bowls']=[[-3.93,2.9],[3.93,2.9],[-3.78,-.27],[3.78,-.27]]
open('/tmp/w/page/assets.js','w').write('window.ASSETS='+json.dumps(o)); print(os.path.getsize('/tmp/w/page/assets.js')//1024,'Ko')
