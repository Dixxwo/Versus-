# sachet : deux feuilles soudées, gonflées autour d'un paquet de 9 cartes -> carte de relief
import bpy,numpy as np,math
bpy.ops.wm.read_factory_settings(use_empty=True)
NX,NY=96,168; W,H=1.0,1.75; CR=.075   # demi-largeur .5 ; soudures hautes/basses CR
V=[];F=[];idx={}
def vid(s,i,j):
    edge=i in(0,NX) or j<=round(CR/H*NY) or j>=NY-round(CR/H*NY)
    k=(0 if edge else s,i,j)
    if k not in idx:
        rng=0 if edge else (.012 if s==0 else -.012)
        idx[k]=len(V); V.append(((i/NX-.5)*W,rng,(j/NY-.5)*H))
    return idx[k]
for s in(0,1):
    for j in range(NY):
        for i in range(NX):
            q=[vid(s,i,j),vid(s,i+1,j),vid(s,i+1,j+1),vid(s,i,j+1)]
            if s==1 and all(k in [idx.get((0,a,b)) for a,b in((i,j),(i+1,j),(i+1,j+1),(i,j+1))] for k in q): continue
            F.append(q if s==0 else q[::-1])
me=bpy.data.meshes.new('p'); me.from_pydata(V,[],F); me.update(); o=bpy.data.objects.new('p',me); bpy.context.scene.collection.objects.link(o)
o.shape_key_add(name='B'); k=o.shape_key_add(name='K'); n0=len(V)
R=round(CR/H*NY); pin=o.vertex_groups.new(name='pin')
for (sd,i,j),q in idx.items():
    if j<=R or j>=NY-R: pin.add([q],1,'REPLACE'); k.data[q].co=(V[q][0],V[q][1]+0.012*math.sin(i*.09+j*.02),V[q][2]*.955)
k.value=0; k.keyframe_insert('value',frame=1); k.value=1; k.keyframe_insert('value',frame=35)
m=o.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=8; s.mass=.12; s.tension_stiffness=s.compression_stiffness=60; s.shear_stiffness=30; s.bending_stiffness=.25; s.use_pressure=True; s.uniform_pressure_force=1.5; s.shrink_min=0; s.effector_weights.gravity=0; s.air_damping=3
s.vertex_group_mass='pin'; m.collision_settings.use_collision=False
sc=bpy.context.scene; sc.frame_end=70; m.point_cache.frame_end=70
for f in range(1,71): sc.frame_set(f)
e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); co=np.array([v.co[:] for v in e.data.vertices])
G=np.zeros((2,NY+1,NX+1,3))
for sd in(0,1):
    for j in range(NY+1):
        for i in range(NX+1): G[sd,j,i]=co[idx.get((sd,i,j),idx.get((0,i,j)))]
np.save('pack.npy',G); print('ok',G.min((0,1,2)),G.max((0,1,2)))
