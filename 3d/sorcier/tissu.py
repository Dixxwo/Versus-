# Tissus du sorcier : simulation (XPBD) sur des grilles, bouclée sur T secondes. Sortie : /home/claude/sorcier/tissu.npz
import numpy as np, sys, time
from numba import njit
from corps import *
@njit(cache=True,fastmath=True)
def pas(X,Vv,Pr,w,rh,rv,wrap,dt,nsub,cap,wind,g,kb,tstep,drag,shell,use_shell,rel):
    n,m=w.shape
    for q in range(nsub):
        # vent et gravité
        for i in range(n):
            for j in range(m):
                Pr[i,j]=X[i,j]
                if w[i,j]==0: continue
                i0=max(i-1,0);i1=min(i+1,n-1)
                if wrap: j0=(j-1)%m;j1=(j+1)%m
                else: j0=max(j-1,0);j1=min(j+1,m-1)
                a=X[i1,j]-X[i0,j];b=X[i,j1]-X[i,j0]
                c=np.array([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);l=np.sqrt((c*c).sum())+1e-9;c/=l
                r=wind[i,j]-Vv[i,j];f=(r*c).sum()*drag
                for k in range(3): Vv[i,j,k]+=dt*(f*c[k]+.35*r[k]*drag*.25)
                Vv[i,j,2]-=dt*g
                X[i,j]+=Vv[i,j]*dt
        # contraintes : structure, cisaillement, flexion
        for (di,dj,typ) in ((0,1,0),(1,0,1),(1,1,2),(1,-1,3),(0,2,4),(2,0,5),(0,5,6)):
            for i in range(n-di):
                for j0 in range(m):
                    j=j0; k=j+dj
                    if wrap: k%=m
                    elif k<0 or k>=m: continue
                    wa=w[i,j];wb=w[i+di,k]
                    if wa+wb==0: continue
                    if typ==0: L=rh[i];al=0.
                    elif typ==1: L=rv[i,j];al=0.
                    elif typ<4: L=np.sqrt(((rh[i]+rh[i+1])*.5)**2+rv[i,j]**2);al=2e-7
                    elif typ==4: L=2*rh[i];al=kb
                    elif typ==5: L=rv[i,j]+rv[i+1,j];al=kb
                    else: L=5*rh[i];al=kb*6
                    d=X[i+di,k]-X[i,j];l=np.sqrt((d*d).sum())+1e-9
                    if typ>=4 and l>=L: continue
                    lam=(l-L)/(wa+wb+al/dt/dt)/l
                    if typ>=2: lam*=.8
                    for z in range(3): X[i,j,z]+=wa*lam*d[z]; X[i+di,k,z]-=wb*lam*d[z]
        # corps
        for i in range(n):
            for j in range(m):
                if w[i,j]==0: continue
                for c in range(cap.shape[0]):
                    A=cap[c]; ab0=A[3]-A[0];ab1=A[4]-A[1];ab2=A[5]-A[2]
                    p0=X[i,j,0]-A[0];p1=X[i,j,1]-A[1];p2=X[i,j,2]-A[2]
                    s=(p0*ab0+p1*ab1+p2*ab2)/(ab0*ab0+ab1*ab1+ab2*ab2+1e-9);s=min(1.,max(0.,s))
                    e0=p0-s*ab0;e1=p1-s*ab1;e2=p2-s*ab2;l=np.sqrt(e0*e0+e1*e1+e2*e2)+1e-9;r=A[6]+(A[7]-A[6])*s+rel
                    if l<r:
                        k=(r-l)/l;X[i,j,0]+=e0*k;X[i,j,1]+=e1*k;X[i,j,2]+=e2*k
                        for z in range(3): X[i,j,z]-=(X[i,j,z]-Pr[i,j,z])*.35
                if use_shell:   # rester à l'extérieur de la robe
                    x=X[i,j,0];y=X[i,j,1];r=np.sqrt(x*x+y*y)+1e-9;a=(np.arctan2(y,x)/6.2831853+1.)%1.*128;h=(X[i,j,2]+.2)/1.4*64
                    if 0<=h<63:
                        ia=int(a)%128;ih=int(h);R=max(shell[ih,ia],shell[ih+1,ia],shell[ih,(ia+1)%128])+.014
                        if r<R: X[i,j,0]=x/r*R;X[i,j,1]=y/r*R
        for i in range(n):
            for j in range(m):
                if w[i,j]==0: continue
                for z in range(3): Vv[i,j,z]=(X[i,j,z]-Pr[i,j,z])/dt*(1-.6*dt)
                l=np.sqrt((Vv[i,j]**2).sum())
                if l>4: Vv[i,j]*=4/l
def vent(X,t,base,amp,mont,ouv=0.):
    # vent en boucle : harmoniques entières, tourbillons lents
    x,y,z=X[...,0],X[...,1],X[...,2]; W=np.empty_like(X)
    a=s(t,1,.0)*.5+s(t,2,.3)*.3+s(t,3,.7)*.2
    W[...,0]=base[0]*(1+.35*a)+amp*(np.sin(3.1*z+2*np.pi*(2*t/T)+1.3*y)+.6*np.sin(5.3*x-2*np.pi*(3*t/T)+2.))
    W[...,1]=base[1]*(1+.35*a)+amp*(np.sin(2.7*z+3.3*x-2*np.pi*(2*t/T))+.6*np.sin(4.1*y+2*np.pi*(1*t/T)))
    W[...,2]=base[2]+mont*(.5+.5*np.sin(4*x+2*np.pi*(2*t/T))*np.cos(3*y-2*np.pi*t/T))
    W[...,0]+=ouv*x*np.clip(1.5-z,0,1.4)*1.6
    return W
class Tissu:
    def __init__(s_,X,w,rh,rv,wrap,pin,vent_=((0,0,0),.3,.3),kb=2e-6,g=6.,drag=3.,shell=False,rel=.006):
        s_.X=X.astype(float);s_.V=np.zeros_like(s_.X);s_.P=s_.X.copy();s_.w=w.astype(float);s_.rh=rh;s_.rv=rv;s_.wrap=wrap;s_.pin=pin;s_.v=vent_;s_.kb=kb;s_.g=g;s_.d=drag;s_.sh=shell;s_.rel=rel;s_.film=[]
    def pas(s_,t,dt,shell,n=10):
        s_.pin(s_,t); pas(s_.X,s_.V,s_.P,s_.w,s_.rh,s_.rv,s_.wrap,dt/n,n,caps(t),vent(s_.X,t,*s_.v),s_.g,s_.kb,t,s_.d,shell,s_.sh,s_.rel)
def anneau(a,rx,ry,z,cy=0): return np.stack([rx*np.sin(a),cy-ry*np.cos(a),np.full_like(a,z)],-1)   # a=0 devant
def robe(n=110,m=220):
    a=np.arange(m)/m*2*np.pi; u=np.linspace(0,1,n); L=1.0
    X=np.stack([anneau(a,(.15+.32*v)*(1+.07*np.sin(18*a)*v),(.12+.32*v)*(1+.07*np.sin(18*a)*v),1.07-L*.93*v) for v in u])
    circ=.88+3.72*u**.9; rh=circ/m; rv=np.full((n-1,m),L/(n-1)); w=np.ones((n,m)); w[:3]=0; R=X[:3].copy()
    def pin(s_,t): s_.X[:3]=app(os_(t)['bas'],R.reshape(-1,3)).reshape(R.shape)
    return Tissu(X,w,rh,rv,True,pin,((.12,.45,.3),.6,.7,.5),kb=3e-6,g=4.6)
def cape(n=130,m=190):
    a=np.linspace(np.radians(86),np.radians(274),m); u=np.linspace(0,1,n); L=1.52
    X=np.stack([anneau(a,(.255+.20*v)*(1+.05*np.sin(16*a)*v),(.105+.36*v)*(1+.05*np.sin(16*a)*v),1.53-L*.9*v,.03) for v in u])
    circ=.78+(4.1-.78)*u**.85; rh=circ/m; rv=np.full((n-1,m),L/(n-1)); w=np.ones((n,m)); w[:3]=0; R=X[:3].copy()
    def pin(s_,t): s_.X[:3]=app(os_(t)['torse'],R.reshape(-1,3)).reshape(R.shape)
    return Tissu(X,w,rh,rv,False,pin,((-.05,1.15,.3),.8,.8,1.7),kb=4e-6,g=4.4,shell=True,rel=.012)
def manche(ep,co,ma,o1,o2,cote,n=80,m=96):
    # tube le long du bras, très évasé au poignet ; accroché à l'épaule et sur le dessus du poignet
    u=np.linspace(0,1,n); l1=np.linalg.norm(co-ep); l2=np.linalg.norm(ma-co); X=np.zeros((n,m,3)); fin=.93
    for i,v in enumerate(u):
        d=v*fin*(l1+l2); p,ax=(ep+(co-ep)*d/l1,(co-ep)/l1) if d<l1 else (co+(ma-co)*(d-l1)/l2,(ma-co)/l2)
        k=np.clip((d-l1+.05)/.1,0,1); ax=(co-ep)/l1*(1-k)+(ma-co)/l2*k; ax/=np.linalg.norm(ax)
        up=V(0,0,1)-ax*ax[2]; up/=np.linalg.norm(up); sd=np.cross(ax,up); a=np.arange(m)/m*2*np.pi; r=.072+.075*v**1.6
        X[i]=p+np.outer(np.cos(a),up)*r+np.outer(np.sin(a),sd)*r - np.outer((1-np.cos(a))*.5,V(0,0,1))*.10*v**2
    circ=.47+(1.22-.47)*u**1.7; rh=circ/m; a=np.arange(m)/m*2*np.pi; ba=(1-np.cos(a))*.5
    rv=(l1+l2)*fin/(n-1)*np.ones((n-1,m))*(1+.6*ba[None]*(np.linspace(0,1,n-1)[:,None]**2)); w=np.ones((n,m)); w[:3]=0; haut=np.r_[0:5,m-4:m]; w[-10:-6][:,haut]=0
    R0=X[:3].copy(); R1=X[-10:-6][:,haut].copy()
    def pin(s_,t):
        B=os_(t); s_.X[:3]=app(B[o1],R0.reshape(-1,3)).reshape(R0.shape); s_.X[-10:-6][:,haut]=app(B[o2],R1.reshape(-1,3)).reshape(R1.shape)
        Z=s_.X[-10:-6]; Z[:,haut]=app(B[o2],R1.reshape(-1,3)).reshape(R1.shape)
    return Tissu(X,w,rh,rv,True,pin,((.12*cote,.35,.05),.4,.35),kb=3e-6,g=6.,rel=.007)
def mante(n=46,m=200):
    # courte cape d'épaules
    a=np.arange(m)/m*2*np.pi; u=np.linspace(0,1,n); L=.37
    X=np.stack([anneau(a,.085+.29*v**.8,.075+.17*v**.8,1.615-.17*v**1.6,-.0) for v in u])
    circ=.52+(2.05-.52)*u**.8; rh=circ/m; rv=np.full((n-1,m),L/(n-1)); w=np.ones((n,m)); w[:3]=0; R=X[:3].copy()
    def pin(s_,t): s_.X[:3]=app(os_(t)['torse'],R.reshape(-1,3)).reshape(R.shape)
    return Tissu(X,w,rh,rv,True,pin,((.05,.2,.05),.2,.25),kb=1.2e-5,g=8.,rel=.02)
def capuche(n=70,m=150):
    # arcs d'une épaule à l'autre par-dessus la tête : du visage (0) vers la nuque et la pointe (1)
    a=np.linspace(-1,1,m); u=np.linspace(0,1,n); X=np.zeros((n,m,3)); lar=[]
    for i,v in enumerate(u):
        y=-.165+.36*v; W=.135*(1-.35*v**2.2); top=1.925-.02*v-.17*v**2.6; bas=1.60; th=a*np.pi*.5
        x=W*np.sin(th*1.0)*(1+.10*np.cos(th)); q=np.abs(a); z=np.where(q<.62,top-(1-np.cos(q/.62*np.pi/2))*(top-1.74),1.74-(q-.62)/.38*(1.74-bas)); x=np.where(q<.62,W*np.sin(q/.62*np.pi/2)*np.sign(a),W*np.sign(a)*(1-.10*np.sin((q-.62)/.38*np.pi/2)))
        X[i]=np.stack([x,y+ .05*(q**2)*(1-v)+.03*(1-q)*(v<.5)*(0),z],-1); X[i,:,1]-=.035*np.exp(-(v/.12)**2)*(1-q**2)
    d=np.linalg.norm(np.diff(X,axis=1),axis=-1).mean(1)*1.13; rv=np.linalg.norm(np.diff(X,axis=0),axis=-1)*1.10; rh=d; w=np.ones((n,m)); w[:,:4]=0; w[:,-4:]=0; w[:2]=0; w[-2:]=0
    R=X.copy()
    def pin(s_,t):
        B=os_(t); te=app(B['tete'],R.reshape(-1,3)).reshape(R.shape); to=app(B['torse'],R.reshape(-1,3)).reshape(R.shape); k=np.clip((R[...,2:]-1.60)/.10,0,1); G=te*k+to*(1-k); M=s_.w==0; s_.X[M]=G[M]
    return Tissu(X,w,rh,rv,False,pin,((0,.1,0),.12,.12),kb=2.2e-5,g=5.,rel=.022)
def coque(r):
    # rayon de la robe par angle et par hauteur
    S=np.zeros((64,128)); x=r.X.reshape(-1,3); a=((np.arctan2(x[:,1],x[:,0])/6.2831853+1)%1*128).astype(int)%128; h=((x[:,2]+.2)/1.4*64).astype(int); ok=(h>=0)&(h<64); np.maximum.at(S,(h[ok],a[ok]),np.hypot(x[ok,0],x[ok,1])); return S
if __name__=='__main__':
    P=dict(robe=robe(),cape=cape(),mancheG=manche(J['epG'],J['coG'],J['maG'],'epG','epG',-1),mancheD=manche(J['epD'],J['coD'],J['maD'],'epD','avD',1),mante=mante(),capuche=capuche())
    tours=float(sys.argv[1]) if len(sys.argv)>1 else 3; dt=T/NF/4; N=int(NF*4*tours); t0=time.time(); vide=np.zeros((64,128)); S=vide
    for k in range(N):
        t=k*dt
        for nom,p in P.items():
            p.pas(t,dt,S if p.sh else vide,8)
            if k%4==0: p.film.append(p.X.astype(np.float32).copy())
        S=coque(P['robe'])
        if k%96==0: print(k,N,round(time.time()-t0,1),{n:round(float(np.abs(p.V).max()),2) for n,p in P.items()},flush=True)
    out={}
    for n,p in P.items():
        F=np.stack(p.film)
        if tours>=3: # boucle : le dernier tour rejoint en fondu le tour d'avant
            A=F[-2*NF:-NF]; B=F[-NF:]; k=np.linspace(0,1,NF)[:,None,None,None]; k=k*k*(3-2*k); F=B*(1-k)+A*k
        else: F=F[-1:]
        out[n]=F.astype(np.float32)
    np.savez('/home/claude/sorcier/tissu.npz',**out); print('ok',{n:v.shape for n,v in out.items()})
