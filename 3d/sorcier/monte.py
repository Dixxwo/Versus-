# Assemble tissus + pièces dures (sommets à l'instant t, triangles, uv recto / verso) et complète l'atlas
import numpy as np
from corps import *
import pieces, textures
from PIL import Image
D='/home/claude/sorcier/'; N=2048; PL=textures.PL
# nom : (recto, verso, bouclé)
TIS=dict(robe=('robe','robe',1),cape=('capeOut','capeIn',0),mancheG=('manche','mancheIn',1),mancheD=('manche','mancheIn',1),mante=('mante','mante',1),capuche=('capuche','capuche',0))
def boucle(X,w): # colonne 0 = devant ; la couture va derrière et se referme
    if not w: return X
    m=X.shape[-2]; X=np.roll(X,m//2,-2); return np.concatenate([X,X[...,:1,:]],-2)
def uvs(k,n,m,w):
    x,y,W,H=PL[k]; e=1.; u=np.linspace(0,1,m); v=np.linspace(0,1,n); U=np.stack(np.broadcast_arrays((x+e+(W-2*e)*u[None])/N,(y+e+(H-2*e)*v[:,None])/N),-1); return U.reshape(-1,2)
def reduire(X,pas): # 1 point sur `pas`, bords gardés
    def ix(n): a=np.arange(0,n-1,pas); return np.append(a,n-1)
    return X[:,ix(X.shape[1])][:,:,ix(X.shape[2])]
def grille(n,m,b=0): i=(np.arange(n-1)[:,None]*m+np.arange(m-1)).ravel(); return np.stack([i,i+m,i+1,i+1,i+m,i+m+1],1).ravel()+b
def tissus(pas=2):
    Z=np.load(D+'tissu.npz'); R={}
    for k,(re,ve,w) in TIS.items():
        X=reduire(boucle(Z[k].astype('f4'),w),pas) if not w else reduire(boucle(Z[k].astype('f4'),1),pas)
        n,m=X.shape[1:3]; T=grille(n,m); A=X[0].reshape(-1,3); t=T.reshape(-1,3); c=A[t].mean(1); nn=np.cross(A[t[:,1]]-A[t[:,0]],A[t[:,2]]-A[t[:,0]]); ax=A.mean(0)
        if k=='cape': s=nn[:,1].sum()
        elif k.startswith('manche'):
            G=X[0]; ce=G[:,:-1].mean(1); s=(nn*(c-np.repeat(np.repeat(ce[:-1],m-1,0),2,0))).sum()
        else: s=(nn[:,:2]*(c-ax)[:,:2]).sum()
        if s<0: T=T.reshape(-1,3)[:,[0,2,1]].ravel()
        R[k]=dict(X=X,T=T,n=n,m=m,w=w,s=np.sign(s),u=uvs(re,n,m,w),v=uvs(ve,n,m,w))
    return R
def durs():
    g=np.load(D+'geo.npz'); v=g['v']; x,y,W,H=PL['dur']; uv=np.stack([(x+v[:,6]*W)/N,(y+(1-v[:,7])*H)/N],1); return dict(p=v[:,:3],n=v[:,3:6],uv=uv,i=g['i'],k=g['k'],os=[str(a) for a in g['os']])
def mat_os(t,noms): # chaque os : M (3x3), o  -> p' = p @ M.T + o
    B=pieces.os_plus(t); O=[]
    for n in noms: o=app(B[n],np.zeros((1,3)))[0]; M=(app(B[n],np.eye(3))-o).T; O.append((M,o))
    return O
def pose(d,t):
    P=np.empty_like(d['p']); Q=np.empty_like(P)
    for a,(M,o) in enumerate(mat_os(t,d['os'])): s=d['k']==a; P[s]=d['p'][s]@M.T+o; Q[s]=d['n'][s]@M.T
    return P,Q
def atlas():
    A=np.load(D+'atlas.npz'); C,R,Z=(A[k].copy() for k in 'CRZ'); b=np.load(D+'dur.npz'); x,y,W,H=PL['dur']; s=np.s_[y:y+H,x:x+W]
    C[s]=np.clip(b['c'],0,1)**(1/2.2); R[s]=np.stack([np.ones((H,W)),np.clip(b['r'][...,0],.05,1),np.clip(b['me'][...,0],0,1)],-1); Z[s]=np.stack([b['N'][...,0],1-b['N'][...,1],.5+.5*np.clip(b['em'][...,0],0,1)],-1); return C,R,Z
if __name__=='__main__':
    C,R,Z=atlas(); [Image.fromarray((np.clip(a,0,1)*255).astype('u1')).save(D+f'A_{n}.png') for n,a in(('C',C),('R',R),('Z',Z))]
