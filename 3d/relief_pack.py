# p_rel.exr -> img/b3d/pN-relief.webp : R,V = normale (x,y du monde), B = métal
import OpenEXR,numpy as np,sys
from PIL import Image
for d,o in (('/home/claude/apercu-v4','p1'),('/home/claude/apercu-duo','p2')):
    try: f=OpenEXR.File(f'{d}/p_rel.exr')
    except Exception as e: print(o,'pas prêt'); continue
    C={n:c.pixels for p in f.parts for n,c in p.channels.items()}; print({k:v.shape for k,v in C.items()})
    def g(s):
        k=[n for n in C if s in n]
        if len(k)==1: return C[k[0]][...,:3]
        return np.dstack([C[next(n for n in k if n.endswith(x))] for x in (('X','Y','Z') if any(n.endswith('Z') for n in k) else ('R','G','B'))])
    N=g('Normal').astype('f4'); G=g('Glossy').astype('f4'); N/=np.maximum(np.linalg.norm(N,axis=2,keepdims=True),1e-4); m=np.clip((G.max(2)-.06)/.5,0,1); print(o,N.mean((0,1)),m.mean(),N.shape)
    im=np.dstack([N[...,0]*.5+.5,N[...,1]*.5+.5,m]); Image.fromarray((np.clip(im,0,1)*255+.5).astype('u1')).save(f'/home/claude/versus/img/b3d/{o}-relief.webp',quality=82,method=6,exact=True)
