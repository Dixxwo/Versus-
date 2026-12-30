# relief des deux faces de la pièce : normales + motif
import numpy as np,cv2,re
from PIL import Image
S=1024; yy,xx=np.mgrid[0:S,0:S].astype('float32'); x=(xx/S*2-1); y=1-yy/S*2; r=np.hypot(x,y); an=np.arctan2(y,x)
src=open('/home/claude/apercu-logo/geo.py').read(); src=src[:src.index('bodies=')]; ns={}; exec(src.replace("import numpy as np,cv2,json,triangle,os,base64,io","import numpy as np,cv2"),ns)
def poly(gs,k,dx,dy):
    m=np.zeros((S,S),'uint8')
    for g in gs: cv2.fillPoly(m,[np.array([((a*k+dx+1)/2*S,(1-(b*k+dy))/2*S) for a,b in g.exterior.coords]).round().astype('int32')],255)
    return m
def emb(f,k):
    a=np.asarray(Image.open(f).convert('RGBA').resize((int(S*k),)*2))[...,3]; m=np.zeros((S,S),'uint8'); o=(S-a.shape[0])//2; m[o:o+a.shape[0],o:o+a.shape[1]]=a; return (m>128).astype('uint8')*255
out=[]
for m in(poly(ns['parts']+[ns['B']],.56,0,.0),emb('/home/claude/versus/img/crest/embleme-dragon.webp',.60)):
    d=cv2.distanceTransform(m,cv2.DIST_L2,5)/S; h=np.minimum(d*1.5,.030)+(m>0)*.006
    h+=np.clip((r-.925)/.02,0,1)*.035                      # bord
    seg=(an/(2*np.pi)*56)%1-.5; h+=np.sqrt(np.clip(1-((seg*2*np.pi/56*.865)**2+(r-.865)**2)/.020**2,0,1))*.018   # perles
    h+=(np.abs(r-.80)<.006)*.008; ti=(an/(2*np.pi)*24)%1-.5; h+=((np.abs(ti)<.045)&(r>.72)&(r<.775))*.008
    h=cv2.GaussianBlur(h.astype('float32'),(0,0),1.6); g=np.random.default_rng(3).random((S//4,S//4)).astype('float32'); h+=cv2.GaussianBlur(cv2.resize(g,(S,S)),(0,0),3)*.004
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8*S/2; gy=-cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8*S/2; n=np.dstack([-gx,-gy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    cv=cv2.GaussianBlur(h,(0,0),9)-h; ao=np.clip(1-cv*30,.2,1)*np.where((m>0)|(r>.80),1,.58).astype('float32'); out.append(np.dstack([n[...,:2]*.5+.5,ao]))
im=cv2.resize(np.hstack(out).astype('float32'),(1024,512),interpolation=cv2.INTER_AREA); Image.fromarray((im*255+.5).astype('uint8')).save('coin.webp',quality=92); import os; print(os.path.getsize('coin.webp')//1024)
