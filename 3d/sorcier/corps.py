# Sorcier d'obsidienne : squelette animé (boucle de T secondes). z vers le haut, il regarde vers -y ; x+ = droite de l'écran
import numpy as np
T=8.0; NF=96
V=lambda *a: np.array(a,float)
def s(t,k=1,p=0.): return np.sin(2*np.pi*(k*t/T+p))
def rotz(a): c,n=np.cos(a),np.sin(a); return np.array([[c,-n,0],[n,c,0],[0,0,1.]])
def rotx(a): c,n=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-n],[0,n,c.item() if hasattr(c,'item') else c]])
def roty(a): c,n=np.cos(a),np.sin(a); return np.array([[c,0,n],[0,1,0],[-n,0,c]])
# chaque os : (R, o) appliqué à la pose de repos : p' = R (p - pivot) + pivot + d
def os_(t):
    br=s(t,2)                       # respiration : 2 par boucle
    bas=dict(piv=V(0,0,1.0), R=rotz(.05*s(t))@roty(.018*s(t,1,.2)), d=V(.012*s(t),0,.022*s(t,1,.1)))
    def sur(p,piv,R,d=V(0,0,0)): # composition : l'enfant bouge avec son parent
        return dict(piv=piv,R=R,d=d,par=p)
    torse=sur(bas,V(0,0,1.08),rotx(-.012*br)@rotz(.05*s(t,1,.12)),V(0,0,.004*br))
    tete=sur(torse,V(0,0,1.60),rotz(.24*s(t,1,.30)+.05*s(t,2,.1))@rotx(.055*s(t,1,.55)-.03)@roty(.03*s(t,1,.0)))
    epG=sur(torse,V(-.21,0,1.49),rotx(.03*s(t,1,.4))@roty(.025*s(t,1,.15)))
    epD=sur(torse,V(.21,0,1.49),rotx(.055*s(t,1,.65))@roty(-.05*s(t,1,.35)))
    avD=sur(epD,V(.45,-.03,1.27),rotx(.07*s(t,1,.55))@rotz(.06*s(t,1,.2)))
    maD=sur(avD,V(.60,-.31,1.375),rotx(.13*s(t,1,.45))@roty(.12*s(t,2,.3)))
    return dict(bas=bas,torse=torse,tete=tete,epG=epG,epD=epD,avD=avD,maD=maD)
def app(b,p):
    while b is not None: p=(p-b['piv'])@b['R'].T+b['piv']+b['d']; b=b.get('par')
    return p
J=dict(epG=V(-.21,0,1.49),coG=V(-.45,.0,1.26),maG=V(-.575,-.28,1.33),epD=V(.21,0,1.49),coD=V(.45,-.03,1.27),maD=V(.60,-.31,1.375))
BATON=(V(-.60,-.335,.16),V(-.60,-.335,2.12))
# volumes que les tissus ne traversent pas : (a, b, ra, rb, os)
CAPS=[(V(0,.0,1.06),V(0,-.005,1.38),.125,.155,'torse'),(V(-.07,0,1.02),V(.07,0,1.02),.125,.125,'bas'),(V(-.09,.0,1.41),V(.09,0,1.41),.115,.115,'torse'),(V(-.21,.0,1.485),V(.21,0,1.485),.075,.075,'torse'),(V(0,0,1.5),V(0,-.01,1.62),.065,.06,'torse'),
 (V(0,-.035,1.74),V(0,.0,1.77),.108,.115,'tete'),
 (V(-.085,-.01,.98),V(-.115,-.17,.58),.105,.075,'bas'),(V(-.115,-.17,.58),V(-.12,.03,.12),.075,.05,'bas'),(V(.085,.0,.98),V(.10,-.03,.56),.105,.075,'bas'),(V(.10,-.03,.56),V(.115,.14,.10),.075,.05,'bas'),
 (J['epG'],J['coG'],.062,.05,'epG'),(J['coG'],J['maG'],.047,.034,'epG'),(J['epD'],J['coD'],.062,.05,'epD'),(J['coD'],J['maD'],.047,.034,'avD')]
def caps(t):
    B=os_(t); return np.array([[*app(B[o],a),*app(B[o],b),ra,rb] for a,b,ra,rb,o in CAPS])
