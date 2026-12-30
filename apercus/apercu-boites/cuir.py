# cuir fin raccordable : cellules arrondies séparées par de petits plis, pores ; RG = normales, B = creux
import numpy as np,cv2
from PIL import Image
from scipy.spatial import cKDTree
S=512; rng=np.random.default_rng(5); N=1500; p=rng.random((N,2))
for _ in range(3): # cellules plus régulières
    q=np.vstack([p+[a,b] for a in(-1,0,1) for b in(-1,0,1)]); g=rng.random((60000,2)); _,i=cKDTree(q).query(g); i%=N; d=g-p[i]; d-=np.round(d); m=np.zeros_like(p); np.add.at(m,i,d); c=np.bincount(i,minlength=N)[:,None]; p=(p+m/np.maximum(c,1))%1
q=np.vstack([p+[a,b] for a in(-1,0,1) for b in(-1,0,1)]); y,x=np.mgrid[0:S,0:S]/S; d,_=cKDTree(q).query(np.c_[x.ravel(),y.ravel()],k=2); e=(d[:,1]-d[:,0]).reshape(S,S)*np.sqrt(N)
def bl(a,s): return cv2.GaussianBlur(np.tile(a,(3,3)).astype('float32'),(0,0),s)[S:2*S,S:2*S]
h=1-np.exp(-(e*2.6)**1.4); h=bl(h,1.1); big=bl(rng.random((S,S)),22); big=(big-big.min())/(big.max()-big.min()); fin=bl(rng.random((S,S)),.8)
H=h*(.7+.6*big)+fin*.16; T=np.tile(H,(3,3)); gx=(np.roll(T,-1,1)-np.roll(T,1,1))[S:2*S,S:2*S]; gy=-(np.roll(T,-1,0)-np.roll(T,1,0))[S:2*S,S:2*S]; n=np.dstack([-gx*1.9,-gy*1.9,np.ones((S,S))]); n/=np.linalg.norm(n,axis=2,keepdims=True)
o=np.dstack([n[...,:2]*.5+.5,np.clip(h,0,1)]); Image.fromarray((o*255+.5).astype('uint8')).save('cuir.webp',quality=90); import os; print(os.path.getsize('cuir.webp')//1024)
