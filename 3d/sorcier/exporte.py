# Fichiers de l'appli : tissus compressés (moyenne + composantes), pièces dures par os, ombrage par sommet, atlas en webp
import bpy, numpy as np, gzip, json, sys, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import monte
from corps import *
from PIL import Image
S='/home/claude/versus/img/scenes/'
W=monte.tissus(2); d=monte.durs(); noms=list(W); nv=[W[k]['n']*W[k]['m'] for k in noms]; X=np.concatenate([W[k]['X'].reshape(NF,-1,3) for k in noms],1)
mu=X.mean(0); KS=dict(robe=20,cape=28,mancheG=10,mancheD=10,mante=4,capuche=8); A=[];Ci=[];off=np.concatenate([[0],np.cumsum(nv)])
for i,k in enumerate(noms): # composantes propres à chaque tissu
    Q=X[:,off[i]:off[i+1]]; Y=(Q-mu[off[i]:off[i+1]]).reshape(NF,-1); w,U=np.linalg.eigh(Y@Y.T); U=U[:,::-1][:,:KS[k]]; C=U.T@Y; q=np.abs(C).max(1); c=np.round(C/q[:,None]*127).astype('i1'); a=(U*q/127).astype('f4'); A.append(a); Ci.append(c.reshape(KS[k],-1,3).transpose(0,2,1).ravel())
    E=1000*np.linalg.norm((a@c.astype('f4')-Y).reshape(Q.shape),axis=-1); print(k,'erreur mm moy/99',E.mean().round(1),np.quantile(E,.99).round(1))
lo,hi=mu.min(0),mu.max(0); mq=np.round((mu-lo)/(hi-lo)*65535).astype('u2')
It=np.concatenate([W[k]['T']+off[i] for i,k in enumerate(noms)]).astype('u2'); uv0=np.concatenate([W[k]['u'] for k in noms]); uv1=np.concatenate([W[k]['v'] for k in noms])
# ombrage : ciel ouvert (AO) et visibilité de trois lumières, moyenne de quelques instants. Repère Blender, avant miroir
rng=np.random.default_rng(1); L=[V(.95,-1.5,1.9),V(1.5,-.35,.25),V(-1.5,-.35,.25)]; nr=40; fr=[0,24,48,72]
def normales(P,k):
    n,m=W[k]['n'],W[k]['m']; Q=P.reshape(n,m,3); du=np.gradient(Q,axis=1)
    if W[k]['w']: du[:,0]=du[:,-1]=Q[:,1]-Q[:,-2]
    N=np.cross(np.gradient(Q,axis=0),du)*W[k]['s']; return (N/(np.linalg.norm(N,axis=-1,keepdims=True)+1e-9)).reshape(-1,3)
g=np.arange(nr)+.5; ph=np.pi*(1+5**.5)*g; ct=np.sqrt(1-g/nr); st=np.sqrt(g/nr); H=np.stack([st*np.cos(ph),st*np.sin(ph),ct],1)
def ombre(P,N,bvh,deux):
    R=np.zeros((len(P),5),'f4')
    for i in range(len(P)):
        n=N[i]; p=P[i]; z=n; x=np.cross(z,(0,0,1) if abs(z[2])<.9 else (1,0,0)); x/=np.linalg.norm(x); B=np.stack([x,np.cross(z,x),z]); D_=H@B
        for sg in ((1,-1) if deux else (1,)):
            o=Vector(p+n*sg*.006); c=0
            for v in D_: c+=bvh.ray_cast(o,Vector(v*sg),.55)[0] is None
            R[i,0 if sg>0 else 1]=c/nr
        for j,l in enumerate(L): v=Vector(l/np.linalg.norm(l)); s=1 if n@l>0 else -1; R[i,2+j]=bvh.ray_cast(Vector(p+n*s*.008),v,3.)[0] is None
    return R
Ot=0;Od=0
for f in fr:
    P=X[f]; N=np.concatenate([normales(P[off[i]:off[i+1]],k) for i,k in enumerate(noms)]); Pd,Nd=monte.pose(d,f/NF*T); tr=np.concatenate([It.astype(int),d['i']+len(P)]).reshape(-1,3); bvh=BVHTree.FromPolygons([Vector(p) for p in np.concatenate([P,Pd])],tr.tolist()); Ot=Ot+ombre(P,N,bvh,True)/len(fr)
    # pièces dures : calcul sur les sommets distincts seulement
    if f in(0,48): _,ix,inv=np.unique(np.round(np.concatenate([Pd*1000,Nd*3],1)),axis=0,return_index=True,return_inverse=True); Od=Od+ombre(Pd[ix],Nd[ix],bvh,False)[inv.reshape(-1)]/2
    print('ombre',f,Ot.mean(0).round(2),flush=True)
# lissage léger des ombres des tissus sur la grille
from scipy.ndimage import gaussian_filter
for i,k in enumerate(noms): s=np.s_[off[i]:off[i+1]]; Ot[s]=gaussian_filter(Ot[s].reshape(W[k]['n'],W[k]['m'],5),(1.2,1.2,0),mode='nearest').reshape(-1,5)
u8=lambda a:np.round(np.clip(a,0,1)*255).astype('u1'); u16=lambda a:np.round(np.clip(a,0,1)*65535).astype('u2')
# os : 48 poses de la boucle, 12 nombres par os
NO=48; B=np.array([[np.concatenate([M.ravel(),o]) for M,o in monte.mat_os(i/NO*T,d['os'])] for i in range(NO)],'f4')
dl,dh=d['p'].min(0),d['p'].max(0)
# ordre des triangles optimisé : par os puis tel quel
parts=[('mu',mq),('ci',np.concatenate(Ci)),('ca',np.concatenate(A,1)),('ti',It),('t0',u16(uv0)),('t1',u16(uv1)),('to',u8(Ot)),('dp',u16((d['p']-dl)/(dh-dl))),('dn',np.round(d['n']*127).astype('i1')),('du',u16(d['uv'])),('dk',d['k'].astype('u1')),('dd',u8(Od[:,[0,2,3,4]])),('di',d['i'].astype('u2')),('os',B)]
buf=b'';tab={}
for n,a in parts:
    buf+=b'\0'*(-len(buf)%4); tab[n]=[len(buf),a.size,a.dtype.str[1:]]; buf+=a.tobytes()
info=dict(NF=NF,NO=NO,T=T,nv=int(off[-1]),nd=len(d['p']),nb=len(d['os']),lo=lo.tolist(),hi=hi.tolist(),dl=dl.tolist(),dh=dh.tolist(),mainD=d['os'].index('maD'),crist=d['os'].index('crist'),g=[[int(off[i]),W[k]['n'],W[k]['m'],W[k]['w'],int(W[k]['s']),KS[k]] for i,k in enumerate(noms)],t=tab)
h=json.dumps(info,separators=(',',':')).encode(); h+=b' '*(-(len(h)+4)%4); z=gzip.compress(np.uint32(len(h)).tobytes()+h+buf,9,mtime=0); open(S+'sorcier-1.bin.gz','wb').write(z)
C_,R_,Z_=monte.atlas()
for n,a,ql in(('c',C_,82),('r',R_,70),('z',Z_,82)): Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).save(S+f'sorcier-1-{n}.webp',quality=ql,method=6)
for f in sorted(os.listdir(S)):
    if 'sorcier' in f: print(f,os.path.getsize(S+f)//1024,'Ko')
