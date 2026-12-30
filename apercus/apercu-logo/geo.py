# logo V : contours -> éclats extrudés (maillage) + carte de normales/matière très fine
import numpy as np,cv2,json,triangle,os,base64,io
from PIL import Image
from shapely.geometry import Polygon,Point,box,MultiPolygon
from shapely.ops import unary_union
from shapely import segmentize
from scipy.spatial import cKDTree
V=Polygon([(-1.06,.70),(-.34,.70),(-.47,.50),(0,-.44),(.47,.50),(.34,.70),(1.06,.70),(.87,.50),(0,-1.14),(-.87,.50)])
B=Polygon([(.46,1.22),(-.36,.00),(-.015,.05),(-.44,-1.16),(.265,.205),(.03,.165)])
arms=V.difference(B.buffer(.05,join_style=2,mitre_limit=8)); parts=[g for g in arms.geoms if g.area>.004]; parts.sort(key=lambda g:-g.area); print([ (round(g.area,3),[round(c,2) for c in g.centroid.coords[0]]) for g in parts])
bodies=[(g,0 if g.centroid.x<0 else 1) for g in parts]+[(B,2)]
R=700; X0,X1,Y0,Y1=-1.12,1.12,-1.24,1.28; SS=2; W=int((X1-X0)*R*SS); H=int((Y1-Y0)*R*SS)
def mask(g):
    m=np.zeros((H,W),'uint8'); 
    for p in(g.geoms if isinstance(g,MultiPolygon) else [g]): cv2.fillPoly(m,[np.array([((x-X0)*R*SS,(Y1-y)*R*SS) for x,y in p.exterior.coords]).round().astype('int32')],255)
    return m>0
yy,xx=np.mgrid[0:H,0:W].astype('float32'); wx=xx/(R*SS)+X0; wy=Y1-yy/(R*SS)
N=np.zeros((H,W,3),'float32'); N[...,2]=1; mat=np.zeros((H,W),'float32'); Hh=np.zeros((H,W),'float32'); rng=np.random.default_rng(8)
def edges(g):
    c=np.array(g.exterior.coords); 
    if not g.exterior.is_ccw: c=c[::-1]
    return [(c[i],c[i+1]) for i in range(len(c)-1) if np.hypot(*(c[i+1]-c[i]))>1e-4]
def near(g,m):
    """arête la plus proche : distance et normale sortante (facettes nettes)"""
    ys,xs=np.where(m); px=wx[ys,xs]; py=wy[ys,xs]; best=np.full(len(px),9.,'float32'); nx=np.zeros_like(best); ny=np.zeros_like(best); ph=np.full(len(px),9.,'float32')
    for a,b in edges(g):
        d=b-a; L=np.hypot(*d); d=d/L; t=np.clip((px-a[0])*d[0]+(py-a[1])*d[1],0,L); D=np.hypot(px-a[0]-d[0]*t,py-a[1]-d[1]*t); perp=np.abs((px-a[0])*d[1]-(py-a[1])*d[0]); q=(D<best-1e-5)|((np.abs(D-best)<=1e-5)&(perp>ph)); best=np.where(q,D,best); ph=np.where(q,perp,ph); nx=np.where(q,d[1],nx); ny=np.where(q,-d[0],ny)
    return ys,xs,best,nx,ny
def fb(s,o=4):
    a=np.zeros((H,W),'float32'); k=1.
    for i in range(o): 
        n=max(2,int(s*2**i)); a+=k*cv2.resize(rng.random((int(n*H/W)+2,n+2)).astype('float32'),(W,H),interpolation=cv2.INTER_CUBIC); k*=.5
    return a
rip=fb(9,4); wav=np.sin((wx*7+wy*11+rip*5)*2.2)*.0022+rip*.010; gx=cv2.Sobel(wav,cv2.CV_32F,1,0,ksize=3)/8*R*SS; gy=-cv2.Sobel(wav,cv2.CV_32F,0,1,ksize=3)/8*R*SS
out=[]; WB=.075
for g,bd in bodies:
    m=mask(g); ys,xs,d,nx,ny=near(g,m)
    if bd==2: # éclair : taillé en arête
        z=d*.85; n=np.stack([nx*.65,ny*.65,np.ones_like(d)],1); N[ys,xs]=n; mat[ys,xs]=1; Hh[ys,xs]=z; cells=[g]
    else:
        # éclats
        P=[]; x0,y0,x1,y1=g.bounds; tgt=max(1,int(round(g.area/.045)))
        while len(P)<tgt:
            q=(rng.uniform(x0,x1),rng.uniform(y0,y1))
            if g.contains(Point(q)) and all(np.hypot(q[0]-a,q[1]-b)>.15 for a,b in P): P.append(q)
        P=np.array(P); cells=[]
        for i,p in enumerate(P):
            c=box(-3,-3,3,3)
            for j,q in enumerate(P):
                if i==j: continue
                mx=(p+q)/2; dr=(q-p)/np.hypot(*(q-p)); t=np.array([-dr[1],dr[0]]); c=c.intersection(Polygon([mx+t*9,mx-t*9,mx-t*9-dr*9,mx+t*9-dr*9]))
            c=c.intersection(g); c=max(c.geoms,key=lambda k:k.area) if hasattr(c,'geoms') else c; cells.append(c)
        D=np.stack([np.hypot(wx[ys,xs]-p[0],wy[ys,xs]-p[1]) for p in P]); 
        if len(P)>1:
            o=np.argsort(D,0)[:2]; a=np.take_along_axis(D,o,0); pq=np.hypot(*(P[o[0]]-P[o[1]]).T); cr=(a[1]**2-a[0]**2)/(2*pq); cn=(P[o[1]]-P[o[0]])/pq[:,None]
        else: cr=np.full(len(d),9.); cn=np.zeros((len(d),2))
        # cadre de métal : double biseau, puis gorge, puis obsidienne éclatée
        f=d/WB; n=np.stack([nx*0,ny*0,np.ones_like(d)],1); o1=f<.5; o2=(f>=.5)&(f<.82); o3=(f>=.82)&(f<1); fr=f<1
        for q,s in((o1,.95),(o2,-.55),(o3,-1.6)): n[q,0]=nx[q]*s; n[q,1]=ny[q]*s
        ob=~fr; tilt=rng.normal(size=(len(P),2))*.13; ci=D.argmin(0); n[ob,0]=tilt[ci[ob],0]-gx[ys,xs][ob]*.55; n[ob,1]=tilt[ci[ob],1]-gy[ys,xs][ob]*.55
        w=.0085*(.55+1.1*(rip[ys,xs]-rip.min())/(rip.max()-rip.min())); vein=(cr<w)&ob; vb=(cr<w*2.3)&ob&~vein; n[vb]+=np.c_[cn[vb]*.8,np.zeros(vb.sum())]; n[vein,:2]=(cn[vein]*(-.9))*((cr/w)[vein,None])
        mt=np.where(fr,1.,0.); mt[vein]=.6; N[ys,xs]=n; mat[ys,xs]=mt; Hh[ys,xs]=np.where(f<.5,d*.95,np.where(f<.82,.0356-(d-.0375)*.55,.012))
    for c in cells: out.append((c,bd))
from scipy.ndimage import distance_transform_edt as edt
al=np.zeros((H,W),bool)
for g,_ in bodies: al|=mask(g)
dd,ix=edt(~al,return_indices=True); ot=(~al)&(dd<16); N[ot]=N[ix[0][ot],ix[1][ot]]; mat[ot]=mat[ix[0][ot],ix[1][ot]]  # déborde un peu : pas de liseré sur les arêtes
N/=np.linalg.norm(N,axis=2,keepdims=True)
im=np.dstack([N[...,0]*.5+.5,N[...,1]*.5+.5,mat]); h,w=H//SS,W//SS; im=cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA); any_=cv2.dilate(sum(mask(g).astype('uint8') for g,_ in bodies).clip(0,1).astype('uint8'),np.ones((3,3)))
Image.fromarray((im*255+.5).astype('uint8')).save('map.webp',quality=94); print(im.shape,os.path.getsize('map.webp')//1024)
# maillage
T=.17; pos=[];nor=[];uv=[];cen=[];ids=[];idx=[]
def put(p,n,u,c,i,b): pos.append(p);nor.append(n);uv.append(u);cen.append(c);ids.append((i,b)); return len(pos)-1
U=lambda x,y:((x-X0)/(X1-X0),(Y1-y)/(Y1-Y0)); hz=lambda x,y:float(Hh[min(H-1,max(0,int((Y1-y)*R*SS))),min(W-1,max(0,int((x-X0)*R*SS)))])
for i,(c,b) in enumerate(out):
    c0=c.centroid.coords[0]; c=segmentize(c,.05); q=np.array(c.exterior.coords)[:-1]
    if not c.exterior.is_ccw: q=q[::-1]
    n=len(q); t=triangle.triangulate(dict(vertices=q,segments=[(k,(k+1)%n) for k in range(n)]),'pqa.0016'); vs=t['vertices']; inn=c.buffer(-.0012)
    f=[put((x,y,hz(x,y) if inn.contains(Point(x,y)) else 0.),(0,0,1),U(x,y),c0,i,b) for x,y in vs]; idx+=[f[k] for tr in t['triangles'] for k in tr]
    bk=[put((x,y,-T),(0,0,-1),(-1,0),c0,i,b) for x,y in q]; tb=triangle.triangulate(dict(vertices=q,segments=[(k,(k+1)%n) for k in range(n)]),'p')['triangles']; idx+=[bk[k] for tr in tb for k in tr[::-1]]
    g=next(g for g,bb in bodies if bb==b and g.buffer(.001).contains(c.representative_point()))
    for k in range(n):
        a,d=q[k],q[(k+1)%n]; e=d-a; L=np.hypot(*e); 
        if L<1e-6: continue
        nn=(e[1]/L,-e[0]/L,0); ext=g.exterior.distance(Point((a+d)/2))<.004; u=(-2 if ext else -3,0) # -2 flanc de métal, -3 cassure
        s=[put((*a,0),nn,u,c0,i,b),put((*d,0),nn,u,c0,i,b),put((*d,-T),nn,u,c0,i,b),put((*a,-T),nn,u,c0,i,b)]; idx+=[s[0],s[3],s[1],s[1],s[3],s[2]]
A=np.hstack([np.array(pos),np.array(nor),np.array(uv),np.array(cen),np.array(ids)]).astype('float32'); print('éclats',len(out),'sommets',len(A),'triangles',len(idx)//3); assert len(A)<65536
np.savez('mesh.npz',v=A,i=np.array(idx,'uint16'))
L=np.array([-.5,.6,.62]); sh=np.clip(im[...,0]*2-1,-1,1)*L[0]+(im[...,1]*2-1)*L[1]+.62; cv2.imwrite('/tmp/w/n.png',np.hstack([np.clip(sh,0,1)**1.5*255,im[...,2]*255])[::2,::2].astype('uint8'))
