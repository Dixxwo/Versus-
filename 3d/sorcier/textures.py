# Textures des tissus : couleur, matière (occlusion, rugosité, métal), relief. Atlas 2048 ; les pièces dures sont cuites dans Blender ensuite
import numpy as np, base64, io, sys
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, map_coordinates, distance_transform_edt as edt
D='/home/claude/sorcier/'; N=2048
PL=dict(robe=(0,0,1024,640),capeIn=(1024,0,640,640),manche=(1664,0,384,320),mancheIn=(1664,320,384,320),mante=(0,640,1024,256),capuche=(0,896,1024,448),capeOut=(0,1344,1024,704),dur=(1024,640,1024,1408))
def masques():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(); g=b.new_page(); g.goto('file:///home/claude/versus/3d/sorcier/broderies.html'); r=g.evaluate('tout()'); b.close()
    return {k:np.asarray(Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))).convert('L'),float)/255 for k,v in r.items()}
def red(a,w,h): return np.asarray(Image.fromarray((a*255).astype('uint8')).resize((w,h),Image.LANCZOS),float)/255
rng=np.random.default_rng(4)
def bruit(w,h,ech,wrap=True):
    s=0;a=1.;t=0
    for k in range(5):
        n=rng.standard_normal((h,w)); g=gf(n,max(.6,ech/2**k),mode=['nearest','wrap' if wrap else 'nearest']); g/=g.std()+1e-9; s=s+a*g; t+=a; a*=.55
    return s/t
def lin(h): c=np.array([int(h[i:i+2],16) for i in (1,3,5)])/255; return c**2.2
def tissu(w,h,base,var,tis=1.,wrap=True):
    y,x=np.mgrid[0:h,0:w]; tr=.5+.25*np.sin(x*np.pi)*np.cos(y*np.pi)  # trame
    n=bruit(w,h,22,wrap); f=bruit(w,h,3,wrap); c=np.array(base)[None,None]*(1+.22*n+.10*f)[...,None]; c=c*(1+var*np.clip(n,-1,1)[...,None])
    return np.clip(c,0,1), .5*tr*tis+.18*f*tis, np.full((h,w),.80)+.05*n
def or_(c,H,r,m,mask,usure=.25,teinte='#d9a441'):
    h,w=mask.shape; f=bruit(w,h,2.2); us=np.clip(mask*(1-usure*np.clip(bruit(w,h,14)-.4,0,1)),0,1)[...,None]
    g=lin(teinte)*(1+.16*f)[...,None]; y,x=np.mgrid[0:h,0:w]; fil=.5+.5*np.sin((x+y)*1.9)
    c=c*(1-us)+g*us; H=H*(1-mask)+(1.5+.35*fil)*mask; r=r*(1-mask)+(.36+.08*fil)*mask; m=np.maximum(m,mask*.95); return c,H,r,m
def dechire(w,h,n,haut,prof,wrap=True):
    # bas déchiré : lambeaux et fils ; 1 = tissu
    x=np.arange(w)/w; b=np.zeros(w)
    for k,(f,a) in enumerate([(n,.5),(n*2.3,.28),(n*5.1,.16),(n*13,.09),(n*31,.05)]):
        F=max(1,round(f)); b+=a*np.abs(((x*F+rng.random())%1)*2-1)**1.4 if k<3 else a*rng.random(F+1)[(x*F).astype(int)%F]
    b=(b-b.min())/(b.max()-b.min()); y=np.arange(h)[:,None]/h; return np.clip((haut+prof*b[None]-y)*h/1.5,0,1)
def trous(A,w,h,n,y0,y1,r):
    y,x=np.mgrid[0:h,0:w]
    for _ in range(n):
        a,b=rng.random()*w,(y0+(y1-y0)*rng.random()**.6)*h; q=r*(.4+rng.random()); d=np.hypot((x-a)*(1.6+rng.random()),(y-b)/(1+1.5*rng.random())); A=np.minimum(A,np.clip((d-q*(1+.35*np.sin(np.arctan2(y-b,x-a)*5+a)))/1.2,0,1))
    return A
def faire():
    M=masques(); O={}
    # ROBE : bleu nuit, panneau central rouge sang ; u = 0,5 devant
    w,h=1024,640; c,H,r=tissu(w,h,lin('#151a3c'),.10); m=np.zeros((h,w)); v=(np.arange(h)+.5)/h; circ=.88+3.72*v**.9
    u=(np.arange(w)+.5)/w-.5; S=u[None]*circ[:,None]; larg=.115+.055*v[:,None]; T=np.abs(S)<larg; px=(S/larg*.5+.5)*679; py=np.repeat(v[:,None]*1999,w,1)
    tb=map_coordinates(gf(M['tabard'],1.6),[py,px],order=1)*T; bord=np.clip(1-(np.abs(S)-larg)/.03,0,1)*(~T)
    c2,H2,r2=tissu(w,h,lin('#4d0d15'),.12); c=np.where(T[...,None],c2,c*(1-.55*bord)[...,None]); H=np.where(T,H2+.8,H)
    pli=.5+.5*np.sin(u[None]*w/1024*2*np.pi*64); sombre=np.clip(1.02-.28*v[:,None],0,1); c*=sombre[...,None]
    g=red(M['robe'],w,h)*(~T); c,H,r,m=or_(c,H,r,m,np.maximum(g,tb)); A=trous(dechire(w,h,13,.93,.075),w,h,26,.80,.96,5)
    c*=(1-.55*np.clip((v-.80)/.2,0,1)[:,None,None]*(1-m[...,None]*.7)); O['robe']=(c,H,r,m,A)
    # CAPE : doublure rouge damassée / dehors noir bleuté
    w,h=640,640; c,H,r=tissu(w,h,lin('#6b111b'),.12,wrap=False); m=np.zeros((h,w)); d=gf(red(M['damas'],w,h),.5); c*=(1-.42*d)[...,None]; r=.62+.24*d; H=H+.6*d
    c,H,r,m=or_(c,H,r,m,red(M['capeIn'],w,h)); v=(np.arange(h)+.5)/h; c*=(1.05-.35*v)[:,None,None]; d1=dechire(w,h,11,.915,.085); A=trous(d1,w,h,18,.78,.94,4); O['capeIn']=(c,H,r,m,A)
    w2,h2=1024,704; c,H,r=tissu(w2,h2,lin('#12141f'),.16); m=np.zeros((h2,w2)); c,H,r,m=or_(c,H,r,m,red(M['capeOut'],w2,h2)); A2=np.asarray(Image.fromarray((A[:,::1]*255).astype('uint8')).resize((w2,h2),Image.BICUBIC),float)/255; O['capeOut']=(c,H,r,m,A2)
    # MANCHES
    w,h=384,320; c,H,r=tissu(w,h,lin('#151a3c'),.10); m=np.zeros((h,w)); c,H,r,m=or_(c,H,r,m,red(M['manche'],w,h)); O['manche']=(c,H,r,m,np.ones((h,w)))
    c,H,r=tissu(w,h,lin('#6d121c'),.12); d=red(M['damas'][:640,:768],w,h); c*=(1-.4*d)[...,None]; O['mancheIn']=(c,H+.5*d,.62+.22*d,np.zeros((h,w)),np.ones((h,w)))
    # CAPE D'ÉPAULES : écailles d'obsidienne
    w,h=1024,256; y,x=np.mgrid[0:h,0:w].astype(float); hh=np.zeros((h,w)); idm=np.zeros((h,w)); bo=np.zeros((h,w)); nx,ny=28,6; px=w/nx; py=h/ny
    for j in range(ny,-3,-1):   # du bas vers le haut : chaque rang recouvre le suivant
        ox=(j%2)*.5; k=np.floor(x/px-ox); lx=np.abs((x/px-ox-k)*2-1); ly=(y-j*py)/(py*1.9); pt=1-.55*lx**1.6; f=(ly>0)&(ly<pt); d=(pt-ly)*py*1.9
        hh=np.where(f,.9+.5*ly-.55*lx**2+.12*np.sin(ly*40+lx*9),hh); idm=np.where(f,((k*37+j*91)%17)/17,idm); bo=np.where(f,np.clip(1.6-d/1.5,0,1),bo)
    c=np.stack([.020+.018*idm,.021+.018*idm,.034+.034*idm],-1); H=hh*5; r=.40+.14*idm+.05*bruit(w,h,3); m=np.zeros((h,w)); c,H,r,m=or_(c,H,r,m,bo,.7,'#c08a35'); g=gf(red(M['mante'],w,h),.3); c,H,r,m=or_(c,H,r,m,g); A=red(M['manteA'],w,h); O['mante']=(c,H,np.clip(r,.15,1),m,A)
    # CAPUCHE
    w,h=1024,448; c,H,r=tissu(w,h,lin('#12162f'),.12,wrap=False); m=np.zeros((h,w)); c,H,r,m=or_(c,H,r,m,red(M['capuche'],w,h)); O['capuche']=(c,H,r,m,np.ones((h,w)))
    return O
def relief(H,k=1.0): gy,gx=np.gradient(H); n=np.stack([-gx*k,-gy*k,np.ones_like(H)],-1); return n/np.linalg.norm(n,axis=-1,keepdims=True)
def atlas(O):
    C=np.zeros((N,N,3)); R=np.zeros((N,N,3)); R[...,0]=1; R[...,1]=.8; Z=np.zeros((N,N,3)); Z[...,:2]=.5; Z[...,2]=.5
    for k,(c,H,r,m,A) in O.items():
        x,y,w,h=PL[k]; s=np.s_[y:y+h,x:x+w]; C[s]=np.clip(c,0,1)**(1/2.2); cav=np.clip(1-(gf(H,2.5)-H)*.35,.45,1); R[s]=np.stack([cav,np.clip(r,.05,1),np.clip(m,0,1)],-1); n=relief(H,.55); Z[s]=np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,np.where(A<.5,0,.5)],-1)
    return C,R,Z
if __name__=='__main__':
    C,R,Z=atlas(faire()); np.savez(D+'atlas.npz',C=C.astype('f4'),R=R.astype('f4'),Z=Z.astype('f4'))
    for n,a in (('C',C),('R',R),('Z',Z)): Image.fromarray((a*255).astype('uint8')).save(D+f'atlas_{n}.png')
