import numpy as np,cv2,json,os
from PIL import Image
G=np.load('pack.npy'); f=G[0]*np.array([1,.62,1]); z=-f[...,1]
P=np.dstack([f[...,0],f[...,2],z]).astype('float32'); W,H=640,1070
PX=np.dstack([cv2.resize(P[...,i],(W,H),interpolation=cv2.INTER_CUBIC) for i in range(3)])
S=lambda a,x,y,k=3:cv2.Sobel(a.astype('float32'),cv2.CV_32F,x,y,ksize=k)
n=np.cross(S(PX,1,0,5),S(PX,0,1,5)); n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-9; n*=np.sign(n[H//2,W//2,2])
base=cv2.GaussianBlur(n.astype('float32'),(0,0),20); base/=np.linalg.norm(base,axis=2,keepdims=True); det=cv2.GaussianBlur((n-base).astype('float32'),(0,0),2.2)*.6
rng=np.random.default_rng(4); yy,xx=np.mgrid[0:H,0:W].astype('float32')
def facets(k,amp,st,bl):
    pts=rng.random((k,2))*[W,H]; g=rng.normal(size=(k,2))*amp; d1=np.full((H,W),1e9,'float32'); h=np.zeros((H,W),'float32')
    for (px,py),(gx,gy) in zip(pts,g):
        d=((xx-px)*st)**2+(yy-py)**2; q=d<d1; h=np.where(q,(xx-px)*gx+(yy-py)*gy,h); d1=np.where(q,d,d1)
    return cv2.GaussianBlur(h.astype('float32'),(0,0),bl)
h=facets(60,.05,1.2,9)+facets(220,.035,1.,5)
v=yy/H; end=np.minimum(v,1-v); rad=np.exp(-((end-.05)/.10)**2)*(end>.05); ph=np.zeros(W,'float32')
ph=cv2.GaussianBlur(rng.normal(size=(1,W)).astype('float32'),(0,0),5)[0]*3.2+cv2.GaussianBlur(rng.normal(size=(1,W)).astype('float32'),(0,0),13)[0]*7
rad=rad*(.35+.65*cv2.resize(rng.random((3,14)).astype('float32'),(W,H),interpolation=cv2.INTER_CUBIC))
h=h+cv2.GaussianBlur((rad*ph[None,:]*3.4).astype('float32'),(0,0),2); crimp=end<.05; wv=cv2.GaussianBlur(rng.normal(size=(1,W)).astype('float32'),(0,0),16)[0]*60; h=np.where(crimp,np.sin(yy*6.283/11)*1.1+wv[None,:],h).astype('float32')
gx=S(h,1,0)/8; gy=S(h,0,1)/8
D=np.dstack([det[...,0]-gx*.55,det[...,1]-gy*.55,np.ones((H,W))]); D/=np.linalg.norm(D,axis=2,keepdims=True)
Image.fromarray(((D[::-1]*.5+.5)*255+.5).astype('uint8')).save('nrm.webp',quality=93)   # ligne 0 = haut
A=base*1.; A=A+np.dstack([D[...,0],D[...,1],np.zeros((H,W))]); A/=np.linalg.norm(A,axis=2,keepdims=True)
cv2.imwrite('t3.png',np.hstack([(np.clip(A[::-1]@np.array([-.55,.5,.67]),0,1)**2*255),(np.clip(D[::-1]@np.array([-.55,.5,.67]),0,1)**2*255)]).astype('uint8'))
g=P[::2,::2]; nb=np.dstack([cv2.resize(base[...,i],(g.shape[1],g.shape[0]),interpolation=cv2.INTER_AREA) for i in range(3)])
json.dump(dict(nx=g.shape[1],ny=g.shape[0],p=(g*20000).round().astype(int).ravel().tolist(),n=(nb*100).round().astype(int).ravel().tolist()),open('mesh.json','w'),separators=(',',':'))
print(g.shape,g[42,24],nb[42,24],nb[42,2],{k:os.path.getsize(k)//1024 for k in('mesh.json','nrm.webp','dragon_c.webp')})
