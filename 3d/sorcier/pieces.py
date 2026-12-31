# Pièces dures du sorcier, construites dans Blender : masque, plastron, ceinture, épaulières, gantelets, bâton, couronne d'éclats
import bpy, bmesh, numpy as np, math
from corps import *
from mathutils import Vector
P=[] # (objet, os, matière)
def obj(nom,vv,ff,os,mat,lisse=True,bis=0,seg=2,angle=35):
    me=bpy.data.meshes.new(nom); me.from_pydata([tuple(map(float,v)) for v in vv],[],[tuple(int(i) for i in f) for f in ff]); me.validate(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bis: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.is_manifold and e.calc_face_angle(0)>math.radians(22)],offset=bis,segments=seg,affect='EDGES',profile=.6)
    bm.to_mesh(me); bm.free(); me.shade_smooth() if lisse else me.shade_flat()
    if lisse: me.set_sharp_from_angle(angle=math.radians(angle))
    o=bpy.data.objects.new(nom,me); bpy.context.collection.objects.link(o); P.append((o,os,mat)); return o
def base(d):
    d=np.array(d,float); d/=np.linalg.norm(d); u=np.cross(d,V(0,0,1) if abs(d[2])<.9 else V(1,0,0)); u/=np.linalg.norm(u); return d,u,np.cross(d,u)
def tube(nom,pts,r,os,mat,k=10,ferme=False,bouts=True,ell=1.,tw=0,**kw):
    pts=np.array(pts,float); n=len(pts); r=np.broadcast_to(np.asarray(r,float),(n,)); vv=[];ff=[]; tg=np.gradient(pts,axis=0) if not ferme else np.roll(pts,-1,0)-np.roll(pts,1,0); _,u,w=base(tg[0])
    for i in range(n):
        d=tg[i]/np.linalg.norm(tg[i]); u=u-d*(u@d); u/=np.linalg.norm(u); w=np.cross(d,u)
        for j in range(k): a=j/k*2*np.pi+tw*i; vv.append(pts[i]+u*np.cos(a)*r[i]*ell+w*np.sin(a)*r[i])
    for i in range(n if ferme else n-1):
        for j in range(k): a,b=i*k,((i+1)%n)*k; ff.append((a+j,a+(j+1)%k,b+(j+1)%k,b+j))
    if bouts and not ferme: ff+= [tuple(range(k))[::-1],tuple((n-1)*k+j for j in range(k))]
    return obj(nom,vv,ff,os,mat,**kw)
def tore(nom,c,ax,R,r,os,mat,n=40,k=8,rx=None,**kw): # anneau, éventuellement ovale
    d,u,w=base(ax); a=np.arange(n)/n*2*np.pi; return tube(nom,[c+u*np.cos(t)*R+w*np.sin(t)*(rx or R) for t in a],r,os,mat,k=k,ferme=True,**kw)
def ovale(nom,z,rx,ry,r,os,mat,cy=0,n=56,k=8,**kw): a=np.arange(n)/n*2*np.pi; return tube(nom,[V(rx*np.sin(t),cy-ry*np.cos(t),z) for t in a],r,os,mat,k=k,ferme=True,**kw)
def lame(nom,a,b,larg,ep,nor,os,mat,ou=.32,bis=.0016):
    # éclat taillé : pointe en b, talon en a, arête centrale
    a,b=np.array(a,float),np.array(b,float); d=b-a; L=np.linalg.norm(d); d/=L; n=np.array(nor,float); n-=d*(n@d); n/=np.linalg.norm(n); s=np.cross(d,n); m=a+d*L*ou; q=a+d*L*(ou+.34)
    vv=[a+s*larg*.28,a-s*larg*.28,a+n*ep*.5,a-n*ep*.5,m+s*larg,m-s*larg,m+n*ep,m-n*ep,q+s*larg*.72,q-s*larg*.60,q+n*ep*.75,q-n*ep*.75,b]
    R=[[0,2,1,3],[4,6,5,7],[8,10,9,11]]; ff=[(0,3,1,2)]
    for i in range(2):
        for j in range(4): ff.append((R[i][j],R[i][(j+1)%4],R[i+1][(j+1)%4],R[i+1][j]))
    for j in range(4): ff.append((R[2][j],R[2][(j+1)%4],12))
    return obj(nom,vv,ff,os,mat,bis=bis,seg=1,angle=25)
def coque(nom,f,nu,nv,ep,os,mat,bord=None,rb=.004,**kw):
    # plaque épaisse décrite par f(u,v) ; bord : jonc doré tout autour
    G=np.array([[f(i/(nu-1),j/(nv-1)) for j in range(nv)] for i in range(nu)]); N=np.cross(np.gradient(G,axis=0),np.gradient(G,axis=1)); N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-12
    vv=np.concatenate([G.reshape(-1,3),(G-N*ep).reshape(-1,3)]); q=nu*nv; ff=[]
    for i in range(nu-1):
        for j in range(nv-1): a=i*nv+j; ff+= [(a,a+1,a+nv+1,a+nv),(q+a,q+a+nv,q+a+nv+1,q+a+1)]
    c=[(0,j) for j in range(nv)]+[(i,nv-1) for i in range(1,nu)]+[(nu-1,j) for j in range(nv-2,-1,-1)]+[(i,0) for i in range(nu-2,0,-1)]; id_=[i*nv+j for i,j in c]
    for a,b in zip(id_,id_[1:]+id_[:1]): ff.append((a,b,q+b,q+a))
    o=obj(nom,vv,ff,os,mat,**kw)
    if bord: tube(nom+'_b',[G[i,j] for i,j in c[::1]],rb,os,bord,k=6,ferme=True)
    return o
def boule(nom,c,r,os,mat,k=16,ec=(1,1,1),**kw):
    vv=[];ff=[];m=k//2
    for i in range(m+1):
        for j in range(k): a,b=i/m*np.pi,j/k*2*np.pi; vv.append(V(*c)+V(np.sin(a)*np.cos(b)*ec[0],np.sin(a)*np.sin(b)*ec[1],np.cos(a)*ec[2])*r)
    for i in range(m):
        for j in range(k): ff.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
    return obj(nom,vv,ff,os,mat,**kw)
def gemme(nom,c,rx,rz,os,mat='lueur',ep=.6,nor=V(0,-1,0),k=8): # taille facettée, posée sur une surface
    n,u,w=base(nor); w=V(0,0,1)-n*n[2] if abs(n[2])<.9 else w; w/=np.linalg.norm(w); u=np.cross(w,n); vv=[]; ff=[]
    for r,h in ((1,0),(.72,.6),(.0,.75)):
        for j in range(k if r else 1): a=j/k*2*np.pi; vv.append(V(*c)+u*np.cos(a)*rx*r+w*np.sin(a)*rz*r+n*h*ep*rx)
    for j in range(k): ff.append((j,(j+1)%k,k+(j+1)%k,k+j)); ff.append((k+j,k+(j+1)%k,2*k))
    return obj(nom,vv,ff,os,mat,lisse=False)
def visage(a,b):
    # a : gauche-droite, b : menton (-1) au front (1)
    w=.070*(1-.30*max(0,b)**2.6)*(1 if b>-.05 else (1-.80*((-b-.05)/.95)**1.75)); x=w*a; y=-.098-.050*(1-abs(a)**2.2)-.012*(1-b*b); g=lambda u,s: math.exp(-(u/s)**2)
    y-=.020*g(a,.17)*(1/(1+math.exp((b-.34)*22)))*(1/(1+math.exp((-.27-b)*30)))*(1.0-.6*(b+.27)/.6)
    y-=.013*g(b-(.27+.20*abs(a)),.085)*(1-.5*g(a,.12))
    for q in(-1,1): y+=.021*g(a-q*.46,.27)*g(b-(.13+.10*abs(a)),.11); y-=.011*g(a-q*.62,.24)*g(b+.13,.16); y+=.007*g(a-q*.55,.16)*g(b+.46,.20)
    y+=.006*g(b+.42,.035)*g(a,.30); y-=.007*g(b+.80,.14)*g(a,.35)
    return V(x,y,1.742+.112*b)
def main_griffe(cote):
    if cote<0: # main qui serre le bâton
        ax=BATON[0][:2]; M=J['maG']; c0=V(ax[0],ax[1],1.36); R=.018; ang0=math.atan2(M[1]-ax[1],M[0]-ax[0])
        coque('paumeG',lambda u,v:M+ (V(ax[0],ax[1],1.36)+V(math.cos(ang0+(v-.5)*1.5),math.sin(ang0+(v-.5)*1.5),0)*(R+.014)-M)*u*1.0+V(0,0,(v-.5)*.0+(.5-u)*0),6,7,.010,'epG','obsi') if False else None
        tube('paumeG',[M+V(0,.01,-.012),M*.5+c0*.5+V(.006,.012,.0),c0+V(math.cos(ang0),math.sin(ang0),0)*(R+.014)],[.026,.033,.030],'epG','noir',k=10,ell=.62)
        for i in range(4):
            z=1.398-.0245*i; r=R+.012; a=ang0+.55-np.linspace(0,1,9)*4.4; pts=[V(ax[0]+math.cos(t)*r,ax[1]+math.sin(t)*r,z-.006*k/8) for k,t in enumerate(a)]; rr=np.array([.0125,.0128,.0118,.0125,.0112,.0118,.0102,.0082,.003]); tube(f'dG{i}',pts,rr,'epG','obsi',k=8)
            for k in(1,3,5): tore(f'dGa{i}{k}',pts[k],pts[k+1]-pts[k-1],rr[k]+.0008,.0022,'epG','or',n=12,k=5)
        a=ang0-.7+np.linspace(0,1,6)*2.6; tube('dGp',[V(ax[0]+math.cos(t)*(R+.013),ax[1]+math.sin(t)*(R+.013),1.412+.012*i/5) for i,t in enumerate(a)],[.014,.014,.0125,.0125,.009,.003],'epG','obsi',k=8)
        return
    M=J['maD']; d=J['maD']-J['coD']; d/=np.linalg.norm(d); up=V(0,0,1)-d*d[2]; up/=np.linalg.norm(up); sd=np.cross(d,up); d2=d*.95-up*.22; d2/=np.linalg.norm(d2); up2=np.cross(sd,d2)
    tube('paumeD',[M-d*.01,M+d2*.035,M+d2*.078],[.025,.040,.041],'maD','noir',k=12,ell=1.) ; o=P[-1][0]; me=o.data
    for v in me.vertices: q=np.array(v.co)-M; h=q@up2; v.co=Vector(M+q-up2*h*.55)
    for i in range(4):
        e=(i-1.5)/1.5; p=M+d2*(.074-.008*abs(e))+sd*e*.030; an=.18+.04*i; l=(.034,.038,.036,.029)[i] ; dirr=d2+sd*e*.30; dirr/=np.linalg.norm(dirr); pts=[p]; q=p
        for k in range(4): an+=(.10,.38,.42,.30)[k]; v=dirr*math.cos(an)+up2*math.sin(an); q=q+v*l*(1,.8,.62,.62)[k]; pts.append(q)
        fin=[]; rr=[]; 
        for k in range(4): fin+=[pts[k],pts[k]*.5+pts[k+1]*.5]; rr+=[.0125-.0013*k,.0112-.0013*k]
        fin.append(pts[4]); rr=rr[:-1]+[.0055,.0015]; tube(f'dD{i}',fin,rr,'maD','obsi',k=8)
        for k in(1,2,3): tore(f'dDa{i}{k}',pts[k],pts[k+1]-pts[k-1],.0128-.0013*k,.0023,'maD','or',n=12,k=5)
    p=M+d2*.028-sd*.034; pts=[p,p-sd*.022+d2*.014+up2*.012,p-sd*.034+d2*.034+up2*.034,p-sd*.034+d2*.048+up2*.060,p-sd*.026+d2*.054+up2*.080]; tube('dDp',pts,[.015,.0135,.0115,.008,.0015],'maD','obsi',k=8)
def construire():
    # masque
    vv=[];ff=[];n,m=41,53
    for j in range(m):
        for i in range(n): vv.append(visage((i/(n-1)*2-1),(j/(m-1)*2-1)))
    ff=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(m-1) for i in range(n-1)]; obj('masque',vv,ff,'tete','masque',angle=60)
    b=[visage(a,-1) for a in np.linspace(-1,1,5)]+[visage(1,q) for q in np.linspace(-.96,.97,34)]+[visage(a,1) for a in np.linspace(1,-1,14)]+[visage(-1,q) for q in np.linspace(.97,-.96,34)]; tube('masque_b',b,.0042,'tete','or',k=6,ferme=True)
    boule('crane',(0,-.012,1.755),.092,'tete','noir',ec=(.82,.98,1.12),k=20)
    for s_ in(-1,1): # yeux : fentes inclinées
        L=[];up=[]
        for t in np.linspace(0,1,9): a=s_*(.20+.50*t); c=.095+.13*t; e=.052*math.sin(math.pi*min(1,t*1.02+.0))**.8; L.append((a,c-e*.8)); up.append((a,c+e*.7))
        vv=[visage(*q)+V(0,-.0030,0) for q in L]+[visage(*q)+V(0,-.0030,0) for q in up]; obj('oeil',vv,[(i,i+1,9+i+1,9+i) for i in range(8)],'tete','lueur')
        tube('sourcil',[visage(s_*(.10+.72*t),.225+.20*t+.03*math.sin(t*3.1))+V(0,-.002,0) for t in np.linspace(0,1,10)],np.array([.002,.0036,.0042,.0044,.0042,.0038,.0034,.0028,.002,.001]),'tete','or',k=6)
        tube('larme',[visage(s_*(.46+.05*math.sin(t*5)),.0-.62*t)+V(0,-.0015,0) for t in np.linspace(0,1,10)],np.linspace(.0030,.0006,10),'tete','or',k=5)
    tube('front',[visage(0,t)+V(0,-.002,0) for t in np.linspace(.36,.98,10)],np.linspace(.0016,.0042,10),'tete','or',k=6); gemme('gemme_front',visage(0,.56)+V(0,-.002,0),.0095,.017,'tete',nor=V(0,-1,.25)); 
    # buste
    zz=np.linspace(1.0,1.60,16); rx=np.interp(zz,[1,1.06,1.16,1.32,1.45,1.52,1.56,1.6],[.150,.143,.138,.170,.182,.15,.075,.062]); ry=np.interp(zz,[1,1.06,1.16,1.32,1.45,1.52,1.56,1.6],[.118,.112,.108,.132,.125,.10,.066,.058]); k=40; a=np.arange(k)/k*2*np.pi
    vv=[V(rx[i]*np.sin(t),-ry[i]*np.cos(t),zz[i]) for i in range(16) for t in a]; obj('buste',vv,[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(15) for j in range(k)],'torse','noir')
    def pl(z0,z1,l0,l1,e): return lambda u,v:(lambda z,t:V((np.interp(z,zz,rx)+e)*math.sin(t),-(np.interp(z,zz,ry)+e+.010*math.cos(t*2.2)**2)*math.cos(t),z-.030*(1-abs(v*2-1))*(1-u*.4)))(z0+(z1-z0)*u,(v*2-1)*(l0+(l1-l0)*u))
    for i,(z0,z1,l0,l1) in enumerate(((1.285,1.42,1.00,1.15),(1.215,1.30,.86,1.0),(1.15,1.232,.74,.88),(1.092,1.168,.66,.76))): coque(f'plaque{i}',pl(z0,z1,l0,l1,.013-.0022*i),7,19,.006,'torse','obsi',bord='or',rb=.0036)
    # ceinture, médaillon, chaînes
    ovale('ceint',1.058,.160,.130,.021,'bas','noir',k=10,ell=.42) ; [ovale('cein_b',z,.166,.136,.0042,'bas','or',k=6) for z in(1.036,1.080)]
    for t in np.linspace(0,2*np.pi,15)[1:-1]: gemme('clou',V(.169*math.sin(t),-.139*math.cos(t),1.058),.008,.010,'bas','or',nor=V(math.sin(t),-math.cos(t),0),k=6)
    tore('med',V(0,-.150,1.050),V(0,-1,0),.046,.0075,'bas','or',n=36,k=8); boule('med2',(0,-.146,1.050),.041,'bas','obsi',ec=(1,.28,1),k=20); gemme('med3',V(0,-.158,1.050),.016,.026,'bas',k=8)
    for i in range(8): t=i/8*2*np.pi; lame('rayon',V(math.sin(t)*.050,-.150,1.050+math.cos(t)*.050),V(math.sin(t)*(.078 if i%2==0 else .066),-.151,1.050+math.cos(t)*(.078 if i%2==0 else .066)),.0065,.005,V(0,-1,0),'bas','or',bis=0)
    def chaine(nom,a,b,fl,os,n): 
        for i in range(n): t=(i+.5)/n; p=a*(1-t)+b*t-V(0,0,1)*fl*4*t*(1-t); p=p*V(1,1,1); q=a*(1-t-.01)+b*(t+.01)-V(0,0,1)*fl*4*(t+.01)*(1-t-.01); tore(nom,p,np.cross(q-p,V(0,-1,0)) if i%2 else V(0,-1,.2),.0062,.0018,os,'or',n=8,k=4)
    for s_ in(-1,1): chaine('chaine',V(s_*.045,-.152,1.040),V(s_*.150,-.085,1.045),.055,'bas',13); chaine('chaine',V(s_*.040,-.155,1.030),V(s_*.162,-.060,1.040),.10,'bas',17)
    # agrafe du col
    for s_ in(-1,1): lame('col',V(s_*.055,-.110,1.565),V(s_*.135,-.055,1.700),.026,.008,V(s_*.35,-.8,.1),'torse','obsi',ou=.3); tube('col_b',[V(s_*.055,-.113,1.565),V(s_*.088,-.098,1.625),V(s_*.135,-.057,1.700)],[.004,.0035,.0012],'torse','or',k=6)
    tore('broche',V(0,-.128,1.555),V(0,-1,.25),.030,.0060,'torse','or',n=30,k=8); gemme('broche2',V(0,-.128,1.555),.022,.022,'torse',nor=V(0,-1,.25),k=8); [lame('br',V(0,-.128,1.555)+V(math.sin(t),0,math.cos(t))*.033,V(0,-.130,1.555)+V(math.sin(t),0,math.cos(t))*l,.008,.006,V(0,-1,.2),'torse','or',bis=0) for t,l in((math.pi,.080),(math.pi*.5,.062),(math.pi*1.5,.062),(math.pi*.75,.05),(math.pi*1.25,.05))]
    # épaulières : trois lames superposées et leurs pointes
    for s_ in(-1,1):
        os='torse'; C=V(s_*.215,.0,1.478)
        for i in range(3):
            R=.128-.004*i+.012*(2-i); dec=.050*i
            def f(u,v,i=i,R=R,dec=dec):
                th=(v*2-1)*1.10*(1-.10*u); ph=.35+.72*u; x=math.sin(ph)*R*1.18; z=math.cos(ph)*R*.92; pt=.022*(1-abs(v*2-1))**1.3*u
                return C+V(s_*(x*math.cos(th*.82)-.015+dec*.62+pt),-math.sin(th)*R*(.75+.25*u)*1.05,z-dec+.020*(1-u)-pt*.7)
            coque(f'ep{i}',f,8,15,.008,os,'obsi',bord='or',rb=.0042)
        for j,(y,l,h) in enumerate(((-.070,.12,.10),(-.018,.18,.17),(.040,.155,.145),(.090,.10,.10))): a=C+V(s_*.040,y,.105-.35*abs(y)); lame('pic',a,a+V(s_*l*.62,y*.5,h),.020,.013,V(-s_*.5,-.85,0),os,'obsi',ou=.22); tore('pic_b',a+V(s_*l*.62,y*.5,h)*.13,V(s_*l*.62,y*.5,h),.0155,.0038,os,'or',n=14,k=6)
        gemme('ep_g',C+V(s_*.108,-.078,.045),.013,.018,os,nor=V(s_*.55,-.8,.35)); 
    # cou : tissu sombre plissé qui ferme le dessous du masque
    tube('cou',[V(0,.012-.012*k/7,1.46+.034*k) for k in range(8)],[.098,.092,.084,.082,.086,.090,.092,.080],'torse','noir',k=18)
    # avant-bras
    for a,b,os,sg in((J['coG'],J['maG'],'epG',-1),(J['coD'],J['maD'],'avD',1)):
        d,u,w=base(b-a); L=np.linalg.norm(b-a); tube('bras',[a+d*L*t for t in np.linspace(.15,1,7)],np.interp(np.linspace(0,1,7),[0,.4,1],[.040,.038,.026]),os,'noir',k=12)
        for i in range(4): t=.42+.15*i; tube('brassard',[a+d*L*(t+q*.13) for q in(0,.3,.75,1.05)],np.array([.044,.043,.040,.0375])-.0035*i,os,'obsi',k=14,bouts=False); tore('bra_b',a+d*L*(t+1.05*.13),d,.0385-.0035*i,.0034,os,'or',n=22,k=6)
        tore('poignet',b-d*.004,d,.030,.0055,os,'or',n=22,k=8)
    main_griffe(-1); main_griffe(1)
    # bâton
    a,b=BATON; n=44; z=np.linspace(0,1,n); pts=a+(b-a)*z[:,None]; pts[:,0]+=.004*np.sin(z*23); pts[:,1]+=.004*np.cos(z*19); r=.0125+.0022*np.sin(z*60)*(z<.85)+.004*np.exp(-((z-.96)/.05)**2); tube('baton',pts,r,'epG','obsi',k=7,tw=.16,angle=20)
    for zz_ in(.22,.50,.53,1.12,1.15,1.62,1.65,1.90,2.05): q=a+V(0,0,zz_-a[2]); tore('bague',q,V(0,0,1),.0165,.0048,'epG','or',n=18,k=6)
    lame('talon',a+V(0,0,.05),a-V(0,0,.115),.020,.014,V(0,-1,0),'epG','or',ou=.2)
    top=V(a[0],a[1],2.265); R=.135
    arc=np.radians(np.linspace(-128,128,40)); tube('lune',[top+V(math.sin(t)*R,0,-math.cos(t)*R) for t in arc],np.interp(np.abs(arc),[0,1.2,2.24],[.0165,.013,.0025]),'epG','or',k=10,ell=.7); tube('lune2',[top+V(math.sin(t)*R*.80,0,-math.cos(t)*R*.80) for t in arc*.86],np.interp(np.abs(arc),[0,1.2,2.24],[.006,.005,.001]),'epG','obsi',k=6)
    for t,l in((-2.05,.085),(-1.45,.115),(-.80,.080),(.80,.080),(1.45,.115),(2.05,.085)): p=top+V(math.sin(t)*R,0,-math.cos(t)*R); lame('epine',p,p+V(math.sin(t)*l,0,-math.cos(t)*l*.35+l*.55),.014,.010,V(0,-1,0),'epG','obsi',ou=.25); tore('epi_b',p+V(math.sin(t),0,.3)*.010,V(math.sin(t),0,.5),.0125,.003,'epG','or',n=12,k=5)
    lame('crist',top+V(0,0,-.070),top+V(0,0,.125),.036,.030,V(0,-1,0),'crist','lueur',ou=.36,bis=.002); [lame('crist2',top+V(x,0,z0),top+V(x*1.25,0,z0+l),.011,.009,V(0,-1,0),'crist','lueur',ou=.4,bis=0) for x,z0,l in((-.062,-.022,.07),(.062,-.030,.08))]
    # couronne d'éclats derrière la tête
    for i in range(9):
        t=(i-4)/4; an=t*1.62; R0,l=.225,(.30-.13*abs(t))*(1. if i%2==0 else .70); c=V(0,.120,1.775); dr=V(math.sin(an),.10,math.cos(an)); p=c+dr*R0; lame(f'eclat{i}',p,p+dr*l,.034-.009*abs(t)-(.008 if i%2 else 0),.014,V(0,-1,0),f'ecl{i}','veine',ou=.30,bis=.002)
    arc=np.linspace(-1.80,1.80,44); tube('nimbe',[V(0,.125,1.775)+V(math.sin(t),.1,math.cos(t))*.205 for t in arc],np.interp(np.abs(arc),[0,1.4,1.8],[.0060,.0048,.001]),'nim','or',k=8,ell=1.2); tube('nimbe2',[V(0,.125,1.775)+V(math.sin(t),.1,math.cos(t))*.187 for t in arc*.95],.0022,'nim','or',k=5)
    return P
def os_plus(t):
    # os des pièces flottantes
    B=os_(t); tq=B['tete']; top=V(BATON[0][0],BATON[0][1],2.28)
    B['crist']=dict(piv=top,R=rotz(.55*s(t,1,.1)),d=V(0,0,.012*s(t,2,.2)),par=B['epG']); B['nim']=dict(piv=V(0,.125,1.775),R=roty(.05*s(t,1,.4)),d=V(0,0,.006*s(t,1,.2)),par=dict(B['torse']))
    for i in range(9): an=(i-4)/4*1.62; B[f'ecl{i}']=dict(piv=V(math.sin(an)*.3,.14,1.775+math.cos(an)*.3),R=roty(.05*s(t,1,i*.13))@rotz(.35*s(t,1,i*.21)),d=V(math.sin(an),0,math.cos(an))*(.014+.016*s(t,2,i*.17)),par=B['nim'])
    return B
