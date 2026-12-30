import OpenEXR,numpy as np
FOG=dict(base=(.010,.017,.026),fire=(.20,.055,.012),line=(0,0,0),fus=(.004,.001,.012),opp=(.004,.001,.012))
def rd(k,d='.'):
    f=OpenEXR.File(f'{d}/p_{k}.exr'); C={}
    for p in f.parts:
        for n,c in p.channels.items(): C[n if '.' in n or len(p.channels)<3 else n]=c.pixels
    g=lambda s:next(v for n,v in C.items() if s in n)
    im=g('Combined')[...,:3] if any('Combined' in n and C[n].ndim==3 for n in C) else np.dstack([C[next(n for n in C if 'Combined' in n and n.endswith(x))] for x in('R','G','B')])
    ps=[n for n in C if 'Position' in n]; z=C[ps[0]][...,2] if C[ps[0]].ndim==3 else C[next(n for n in ps if n.endswith('Z') or n.endswith('B'))]
    if k=='fire':  # la façade avant rougit moins sous la lave
        y=C[ps[0]][...,1] if C[ps[0]].ndim==3 else C[next(n for n in ps if n.endswith('Y') or n.endswith('G'))]
        im=im*(1-.68*np.clip((-2.2-y)/.12,0,1)*(z>-2))[...,None]
    t=np.clip((-z-.55)/4.0,0,1); t=(t*t*(3-2*t)*.42)[...,None]
    return (im*(1-t)+np.array(FOG[k])*t).astype('float32')
