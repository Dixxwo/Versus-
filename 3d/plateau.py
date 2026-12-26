import bpy, bmesh, math, numpy as np, cv2, sys
from mathutils import Matrix, Vector
d=np.load('cam.npy',allow_pickle=True).item(); sx,sy,mid,f=d['p']; W,H=1320,742
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def mat(name,base,metal=0,rough=.4,emit=None,es=0,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*base,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    if coat: b.inputs['Coat Weight'].default_value=coat
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=es
    return m
obs=mat('obsidienne',(0.004,0.003,0.003),0,.35,coat=.25)
# veinage léger de l'obsidienne
nt=obs.node_tree; n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=6; bm_=nt.nodes.new('ShaderNodeBump'); bm_.inputs['Strength'].default_value=.08
nt.links.new(n.outputs['Fac'],bm_.inputs['Height']); nt.links.new(bm_.outputs['Normal'],nt.nodes['Principled BSDF'].inputs['Normal'])
gold=mat('or',(1.0,0.56,0.16),1,.32)
goldlit=mat('or_lumineux',(1.0,0.62,0.2),1,.25,emit=(1,.55,.15),es=0.6)
pit=mat('creux',(0.006,0.005,0.004),0,.6,emit=(1,.6,.2),es=0.015)
def box(name,x,y,z,w,h,t,m,bev=0.02):
    bpy.ops.mesh.primitive_cube_add(location=(x,y,z)); o=bpy.context.object; o.name=name; o.scale=(w/2,h/2,t/2)
    bpy.ops.object.transform_apply(scale=True)
    if bev: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=3
    o.data.materials.append(m); return o
def frame(name,x,y,w,h,lw=0.045,m=gold,z=0.012):
    for i,(fx,fy,fw,fh) in enumerate([(x,y+h/2,w+lw,lw),(x,y-h/2,w+lw,lw),(x-w/2,y,lw,h),(x+w/2,y,lw,h)]):
        box(f'{name}_{i}',fx,fy,z,fw,fh,0.03,m,0.008)
    box(name+'_fond',x,y,-0.004,w,h,0.012,pit,0)
# plateau
box('plateau',0,0,-0.08,sx*9.6,(mid+2*sy)*2.3+1.2,0.14,obs,0.06)
frame('bord',0,0,sx*9.2,(mid+2*sy)*2.25+1.0,0.08,goldlit)
zw,zh=sx*.84,sy*.84
for side in (1,-1):
    for k in (1,2):
        y=side*(mid/2+(k-1)*sy)
        for c in range(5): frame(f'z{side}{k}{c}',(c-2)*sx,y,zw,zh, m=goldlit if k==1 else gold)
    # zones de côté : Terrain / Cimetière / Bannis / Deck / Extra Deck
    y1,y2=side*(mid/2),side*(mid/2+sy)
    frame(f'terrain{side}',-side*3.2*sx,y1,zw*.9,zh,m=gold); frame(f'cim{side}',side*3.2*sx,y1,zw*.9,zh,m=gold)
    frame(f'extra{side}',-side*3.2*sx,y2,zw*.9,zh*1.05,m=gold); frame(f'deck{side}',side*3.2*sx,y2,zw*.9,zh*1.05,m=gold)
for c in (-1,1): frame(f'emz{c}',c*sx,0,zw,zh,m=goldlit)
# emblème central : anneau d'or
bpy.ops.mesh.primitive_torus_add(location=(0,0,0.02),major_radius=0.34,minor_radius=0.035); t=bpy.context.object; t.data.materials.append(goldlit)
bpy.ops.mesh.primitive_cylinder_add(location=(0,0,0.0),radius=0.3,depth=0.02); c=bpy.context.object; c.data.materials.append(obs)
# séparation centrale
box('ligne',0,0,0.006,sx*5.6,0.025,0.01,goldlit,0)
# export pour Three.js (sans lumières ni caméra)
bpy.ops.export_scene.gltf(filepath='plateau.glb',export_format='GLB',export_apply=True)
# caméra calée sur les zones du jeu
R,_=cv2.Rodrigues(d['rv']); C=(-R.T@d['tv']).ravel(); Rb=R.T@np.diag([1,-1,-1])
cam=bpy.data.cameras.new('cam'); cam.sensor_fit='HORIZONTAL'; cam.sensor_width=36; cam.lens=f*36/W
co=bpy.data.objects.new('cam',cam); sc.collection.objects.link(co); sc.camera=co
M=Matrix([[*Rb[0],C[0]],[*Rb[1],C[1]],[*Rb[2],C[2]],[0,0,0,1]]); co.matrix_world=M
# lumières chaudes
for loc,e,col in [((0,-4,9),260,(1,.85,.65)),((-8,3,4),160,(1,.65,.3)),((8,3,4),160,(1,.65,.3)),((0,9,3),90,(.6,.5,1))]:
    L=bpy.data.lights.new('l','AREA'); L.energy=e; L.size=4; L.color=col; o=bpy.data.objects.new('l',L); o.location=loc; sc.collection.objects.link(o)
    o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs['Color'].default_value=(0.004,0.003,0.002,1); sc.world=w
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=int(sys.argv[-1]) if sys.argv[-1].isdigit() else 32; sc.cycles.use_denoising=True
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.filepath='/home/claude/b3d/plateau.png'; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - High Contrast'
bpy.ops.render.render(write_still=True)
