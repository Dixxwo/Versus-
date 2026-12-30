import numpy as np, json
from scipy.optimize import least_squares
W,H=2576,1186
R={2:(165,[896,1092,1288,1484,1678]),1:(340,[885,1087,1288,1489,1692]),-1:(770,[855,1072,1288,1503,1720]),-2:(980,[840,1065,1288,1510,1733])}
PX=.642
P=[];M=[]
for k,(y,xs) in R.items():
    for c,x in enumerate(xs): P.append((x,y));M.append((c-2,k))
P=np.array(P,float)
def proj(p,X):
    f,h,d,pit,cx=p[:5]; r=X-np.array([0,-d,h]); s,c=np.sin(pit),np.cos(pit); z=r@np.array([0,c,-s]); return np.c_[cx+f*r[:,0]/z,H/2-f*(r@np.array([0,s,c]))/z]
world=lambda p:np.array([(c*PX,np.sign(k)*(p[6]/2+(abs(k)-1)*p[5]),0) for c,k in M],float)
g=lambda p:(proj(p,world(p))-P).ravel()
best=min((least_squares(g,[f,h,h/np.tan(pi),pi,1288,.64,1.3]) for f in(2000,2600,3400) for h in(5,7,10) for pi in(1.1,1.25,1.4)),key=lambda s:s.cost)
p=best.x; print(p.round(4),np.degrees(p[3]),np.abs(best.fun).max())
def back(x,y):
    f,h,d,pit,cx=p[:5];s,c=np.sin(pit),np.cos(pit);v=np.array([(x-cx)/f,0,0])+np.array([0,c,-s])-(y-H/2)/f*np.array([0,s,c]);t=-h/v[2];return (np.array([0,-d,h])+t*v)[:2].round(3).tolist()
pts=dict(graveM=(1963,875),banM=(1992,715),deckM=(2050,1110),exM=(590,1100),fieldM=(660,770),deckO=(690,60),graveO=(683,215),banO=(625,348),exO=(1885,70),fieldO=(1873,340),phase=(1930,545),emL=(1080,548),emR=(1497,548),tl=(0,0),tr=(W,0),bl=(0,H),br=(W,H),murG=(500,900),murG2=(560,300),murH=(1288,60),murB=(1288,1120),carteH=(1288,255),carteB=(1288,425))
o={k:back(*v) for k,v in pts.items()}; print(json.dumps(o))
json.dump(dict(cam=p.tolist(),W=W,H=H,PX=PX,pts=o),open('cam.json','w'))
