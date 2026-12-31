# Thème « Volcan » : la salle du plateau inondée de lave. Écrit, pour p1 et p2 : le masque lu par le shader (R lave, V lueur, B chaleur des bords) et l'image fixe de secours ; plus la matière de lave sans raccord
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as gf, map_coordinates, grey_closing, distance_transform_edt as edt
D='/home/claude/versus/img/b3d/'; W,H=1694,780; k=W/1300; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); yy,xx=np.mgrid[0:H,0:W]; y,x=yy/k,xx/k
def bruit(rng,f,o=6):
    s=np.zeros((H,W)); a=1
    for i in range(o): n=rng.random((int(H/f)+4,int(W/f)+4)); s+=a*(map_coordinates(n,[yy/f+1,xx/f+1],order=3)-.5); f/=2; a*=.55
    return s
def poly(L,flou=1.2):
    m=Image.new('L',(W,H)); d=ImageDraw.Draw(m)
    for p in L: d.ellipse([v*k for v in p[1:]],fill=255) if p[0]=='e' else d.polygon([(a*k,b*k) for a,b in p],fill=255)
    return gf(np.asarray(m,float)/255,flou)
dec=lambda L,dx:[('e',p[1]+dx,p[2],p[3]+dx,p[4]) if p[0]=='e' else [(a+dx,b) for a,b in p] for p in L]
G2=[(172,86),(530,86),(622,155),(622,300),(618,470),(535,490),(122,490),(26,410),(36,280),(58,155)]; O2=[[(70,75),(140,44),(170,112),(92,140)],[(535,70),(562,44),(632,70),(608,140),(526,115)],[(0,430),(28,412),(105,440),(60,545),(0,530)],[(526,450),(600,412),(640,500),(568,532)]]; E2=[[(228,254),(290,254),(290,308),(228,308)],[(378,254),(438,254),(438,308),(378,308)],('e',530,250,597,309)]
CF=dict(p1=dict(pl=[[(300,60),(392,8),(905,8),(1040,100),(1072,335),(1080,470),(960,578),(330,578),(225,470),(238,300),(272,95)]],
  ob=[[(0,172),(200,172),(212,205),(208,250),(188,318),(0,325)],[(40,190),(60,150),(160,150),(165,190)],[(120,60),(215,60),(232,95),(228,140),(195,165),(135,160),(115,120)],[(1070,75),(1100,58),(1180,58),(1184,140),(1165,162),(1090,160),(1070,125)],[(270,0),(392,0),(385,45),(300,85),(272,60)],[(905,0),(1030,0),(1000,72),(915,45)],[(160,600),(170,575),(235,470),(330,500),(325,560),(290,600)],[(970,500),(1065,462),(1145,580),(1150,600),(1000,600)],[(35,0),(115,0),(135,110),(85,130),(38,40)],[(1165,100),(1195,0),(1270,0),(1255,45),(1215,115)],[(0,430),(95,430),(108,470),(90,508),(0,508)],[(1165,450),(1190,436),(1270,460),(1250,535),(1170,515)]],
  zn=[[(503,236),(512,228),(578,228),(590,240),(590,308),(578,319),(510,319),(500,308)],[(714,236),(724,228),(790,228),(802,240),(802,308),(790,319),(722,319),(712,308)],('e',926,228,1028,322)],can=[(196,1104)],cy=274,ch=27),
 p2=dict(pl=[G2,[(a+636,b) for a,b in G2]],ob=O2+dec([O2[0],O2[1],[(28,430),(42,412),(140,440),(95,545),(18,520)],[(558,445),(640,412),(700,500),(600,545)]],636)+[[(500,0),(590,0),(588,40),(505,34)]],
  zn=E2+dec(E2,634),can=[(12,655),(655,1296)],cy=281,ch=17))
def faire(n,c):
    rng=np.random.default_rng(7); im=np.asarray(Image.open(D+n+'-fixe2.webp').convert('RGB').resize((W,H)),float)/255; g=im.mean(-1); pl=poly(c['pl']); ob=poly(c['ob'],2); hors=(1-pl)*(1-ob)
    joint=ss(.07,.16,gf(grey_closing(g,size=(23,23))-g,1.2)); ile=bruit(rng,95,4)+(gf(g,7)-gf(g,45))*2.4; bord=edt(pl<.5)/k
    A=np.maximum(joint,ss(.20,.10,ile-.12*np.exp(-(bord/30)**2)))*hors; zn=poly(c['zn'],1.); q=c['ch']/27
    # canal creusé et fondu, d'un bout à l'autre du plateau. La caméra regarde depuis le bas : on voit la paroi du fond, le bord proche cache la sienne
    l1=lambda f,o,sd:np.repeat(bruit(np.random.default_rng(sd),f,o)[H//2][None],H,0)*q
    yT=c['cy']-39*q+l1(120,2,1)*13+l1(26,4,2)*13; yB=c['cy']+33*q+l1(130,2,3)*13+l1(24,4,4)*13; ep=(27+l1(40,3,5)*9/q)*q
    dans=np.zeros((H,W))
    for u0,u1 in c['can']: dans=np.maximum(dans,ss(u0,u0+14*q,x)*ss(u1,u1-14*q,x))
    plz=np.clip(pl*1.0,0,1); ouv=ss(-.7,.7,(y-yT)*k)*ss(-.7,.7,(yB-y)*k)*dans*(1-ob); C=ouv*ss(-.8,.8,(y-yT-ep)*k); par=np.clip(ouv-C,0,1)*(1-zn)*plz; C=np.maximum(C,ouv*(1-plz))*(1-zn); ouv=ouv*(1-zn)
    M=np.clip(np.maximum(A*(1-par),C),0,1); d=edt(M>.5); ch=ss(12,2,d)*(M>.02); big=ss(8,40,d); dz=edt(zn<.5)/k # sous les cases du milieu, la lave passe dans l'ombre
    omb=np.exp(-dz/(8*q))*(C>.3); lu=np.clip(gf(M,10)*.35+gf(M,32)*.45+gf(M,90)*.45,0,1); haut_=np.clip((y-yT)/ep,0,1) # 0 en haut de la paroi, 1 au ras de la lave
    dd=edt(ouv<.5)/k; loin=(1-zn)*plz*(ouv<.5); co=bruit(np.random.default_rng(9),13,4)[H//2]; stri=np.interp((x*k+bruit(rng,30,3)*16+(y-yT)*k*.12).ravel(),np.arange(W),co).reshape(H,W)*.8+bruit(rng,16,4)*.28; fz=bruit(rng,34,5); fente=np.clip(1-np.abs(fz)/.035,0,1)*np.exp(-dd/(15*q))*ss(-.1,.25,bruit(rng,60,3))
    chaud=par*(ss(.30,1.08,haut_+stri*.16)**1.7*.72)+loin*(np.exp(-dd/(1.3*q))*.18*(y>c['cy'])+fente*.62)
    R=np.stack([M,lu,np.where(M>.5,np.clip(.5+.5*ch-.4*big-.75*omb,0,1),np.clip(chaud,0,1))],-1); Image.fromarray((R*255).astype('u1')).save(D+n+'-lave-4.webp',quality=90,method=6)
    # décor retaillé : pierre brûlée autour, paroi rocheuse, trait d'or fondu ; relief assorti pour que les lampes éclairent la paroi
    brul=1-.80*np.exp(-dd/(11*q))*loin; roche=np.clip(.205+stri*.17+bruit(rng,6,2)*.05,.05,.36)*(1.1-.35*haut_)*(1-.6*np.exp(-dz/(7*q))); lvr=loin*np.exp(-((dd-2.6*q)/(2.*q))**2)*np.where(y>c['cy'],1,.7)*(1+stri*.8)
    for f in('base','lignes'):
        a0=np.asarray(Image.open(D+f'{n}-{f}.webp').convert('RGB'),float)/255; h_,w_=a0.shape[:2]; z=lambda m:np.asarray(Image.fromarray(np.float32(m)).resize((w_,h_),Image.BICUBIC),float)[...,None]
        o=a0*z(np.maximum(brul,1-loin))**(1/2.4 if f=='base' else 1); t=z(np.clip(ouv,0,1)); o=o*(1-t)+((z(roche)*np.array([1.,.86,.80])) if f=='base' else 0)*t
        if f=='base': o=o+z(lvr)*np.array([.13,.105,.09])
        else: o=o*(1-z(np.exp(-dd/(9*q))*loin))
        if f=='base': o=o*z(.80+.27*gf(pl,8)) # salle plus sombre, plateau plus clair
        Image.fromarray((np.clip(o,0,1)*255+.5).astype('u1')).save(D+f'{n}-{f}-volcan-4.webp',quality=90,method=6)
    a0=np.asarray(Image.open(D+n+'-relief.webp').convert('RGB'),float)/255; h_,w_=a0.shape[:2]; z=lambda m:np.asarray(Image.fromarray(np.float32(m)).resize((w_,h_),Image.BICUBIC),float)[...,None]
    gy,gx=np.gradient(gf(stri,1.2)); paroi=np.stack([.5-gx*3,.5-.36+gy*2,np.zeros((H,W))],-1); t=z(np.clip(ouv,0,1)); pa=np.concatenate([z(paroi[...,i]) for i in range(3)],-1); lv=z(lvr); o=a0*(1-t)+pa*t; o=o*(1-lv)+np.array([.5,.78,0])*lv; Image.fromarray((np.clip(o,0,1)*255+.5).astype('u1')).save(D+n+'-relief-volcan-4.webp',quality=90,method=6)
    # image fixe (chargement et qualité Légère) : même formule que le shader, à l'instant 0
    L=lave(np.stack([x*W/H/1300*2.2*1,y/599*2.2],-1),R[...,2]); lin=im**2.2*(brul*(1-ouv)*(.55+.6*gf(pl,8)))[...,None]+(roche*ouv)[...,None]**2.4*4*np.array([.8,.6,.55])*par[...,None]; hot=np.clip(np.where(M>.5,0,chaud),0,1)[...,None]**1.6*np.array([2.6,.50,.04]); o=(lin*.75+lin*lu[...,None]*np.array([1.9,.55,.12]))*(1-M[...,None])+hot+L*M[...,None]*.34; o+=sum(np.stack([gf(np.maximum(o-.9,0)[...,i],s) for i in range(3)],-1)*a for s,a in((5,.25),(18,.2)))
    z=np.clip(o*(2.51*o+.03)/(o*(2.43*o+.59)+.14),0,1)**(1/2.2); Image.fromarray((z*255).astype('u1')).save(D+n+'-lave-fixe-4.webp',quality=82,method=6)
N=512; r0=np.random.default_rng(3)
def per(f,o,seed): # bruit sans raccord
    r=np.random.default_rng(seed); s=np.zeros((N,N)); a=1; v,u=np.mgrid[0:N,0:N]/N
    for i in range(o): m=r.random((f,f)); s+=a*(map_coordinates(m,[v*f,u*f],order=3,mode='grid-wrap')-.5); f*=2; a*=.55
    return s
v,u=np.mgrid[0:N,0:N].astype(float); a,b=per(4,5,1)*70,per(4,5,2)*70; w=lambda z:map_coordinates(z,[v+a,u+b],order=1,mode='grid-wrap'); ve=lambda z,l:1-np.clip(np.abs(w(z))/l,0,1)
TX=np.stack([ve(per(5,5,4),.19)**1.4,ve(per(11,4,5),.17)**1.8,np.clip(per(3,5,6)*.7+.5,0,1)],-1)
def lave(q,ch):
    s=lambda c,m:map_coordinates(TX[...,c],[(q[...,1]*m*N)%N,(q[...,0]*m*N)%N],order=1,mode='grid-wrap'); T=s(0,1)*.85+s(1,1.)*.3+ss(.2,.8,s(2,.4))*.40-.10+(ch-.5)*.55
    st=[0,.22,.45,.68,.9,1.2]; co=np.array([[.012,.004,.004],[.16,.012,.003],[.85,.085,.006],[2.0,.42,.025],[3.6,1.35,.14],[5,2.9,.7]]); return np.stack([np.interp(T,st,co[:,i]) for i in range(3)],-1)
if __name__=='__main__':
    Image.fromarray((TX*255).astype('u1')).save(D+'lave-1.webp',quality=90,method=6)
    for n,c in CF.items(): faire(n,c)
