import bpy, math, random, json, sys, numpy as np, cv2
from mathutils import Matrix, Vector
random.seed(7)
d=np.load('/home/claude/b3d/cam.npy',allow_pickle=True).item(); sx,sy,mid,f=d['p']; W,H=1320,742
S=json.load(open('/home/claude/b3d/side.json'))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def P(m): return m.node_tree.nodes['Principled BSDF']
def mat(name,base,metal=0,rough=.4,emit=None,es=0,coat=0,alpha=1):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=P(m)
    b.inputs['Base Color'].default_value=(*base,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    if coat: b.inputs['Coat Weight'].default_value=coat
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=es
    return m
def bump(m,scale,strength,kind='noise'):
    nt=m.node_tree; n=nt.nodes.new('ShaderNodeTexNoise' if kind=='noise' else 'ShaderNodeTexVoronoi'); n.inputs['Scale'].default_value=scale
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=strength
    nt.links.new(n.outputs[0] if kind=='noise' else n.outputs['Distance'],bp.inputs['Height']); nt.links.new(bp.outputs['Normal'],P(m).inputs['Normal'])
obs=mat('pierre_taillee',(0.0035,0.0035,0.004),0,.42); bump(obs,14,.18,'vor')
stone=mat('pierre',(0.035,0.03,0.026),0,.75); bump(stone,4,.35,'vor')
gold=mat('or',(0.75,0.52,0.22),1,.35)
goldd=mat('or_sombre',(0.35,0.24,0.1),1,.5)
goldlit=mat('or_lumineux',(0.8,0.58,0.26),1,.3,emit=(1,.7,.35),es=0.15)
bar=mat('barre_lumineuse',(1,.7,.35),0,.3,emit=(1,.62,.26),es=2.6)
blue=mat('bleu',(0.5,0.65,1.0),.5,.2,emit=(0.5,0.68,1.0),es=1.1)
glass=mat('verre_sombre',(0.01,0.012,0.03),0,.08,coat=1)
paper=mat('tranche',(0.55,0.45,0.32),0,.6)
pit=mat('creux',(0.004,0.004,0.0045),0,.3,emit=(1,.75,.45),es=0.03)
lamp=mat('lanterne',(1,.7,.4),0,.4,emit=(1,.6,.3),es=4)
flame=mat('flamme',(1,.35,.05),0,.5,emit=(1,.34,.04),es=1.6)
# dos de carte pour les piles
back=bpy.data.materials.new('dos'); back.use_nodes=True; nt=back.node_tree; tx=nt.nodes.new('ShaderNodeTexImage')
tx.image=bpy.data.images.load('/home/claude/b3d/back.png')
nt.links.new(tx.outputs['Color'],P(back).inputs['Base Color']); P(back).inputs['Roughness'].default_value=.35
def box(name,x,y,z,w,h,t,m,bev=0.02,rz=0):
    bpy.ops.mesh.primitive_cube_add(location=(x,y,z),rotation=(0,0,rz)); o=bpy.context.object; o.name=name; o.scale=(w/2,h/2,t/2)
    bpy.ops.object.transform_apply(scale=True)
    if bev: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=2
    o.data.materials.append(m); return o
def rect(name,x,y,w,h,lw,m,z,t=0.03):
    for i,(fx,fy,fw,fh) in enumerate([(x,y+h/2,w+lw,lw),(x,y-h/2,w+lw,lw),(x-w/2,y,lw,h),(x+w/2,y,lw,h)]): box(f'{name}{i}',fx,fy,z,fw,fh,t,m,0.006)
def diamond(x,y,s,m,z=0.02):
    bpy.ops.mesh.primitive_cylinder_add(vertices=4,radius=s,depth=0.02,location=(x,y,z)); o=bpy.context.object; o.data.materials.append(m); return o
def zone(name,x,y,w,h,lit=True):
    box(name+'f',x,y,-0.003,w,h,0.012,pit,0)
    rect(name+'o',x,y,w,h,0.032,gold,0.014)
    rect(name+'l',x,y,w*.955,h*.94,0.009,bar,0.016,0.008)
    rect(name+'i',x,y,w*.88,h*.83,0.008,goldd,0.012,0.01)
    for cx in (-1,1):
        for cy in (-1,1): diamond(x+cx*w*.45,y+cy*h*.43,0.03,gold)
def text(s,x,y,size,m,z=0.03):
    bpy.ops.object.text_add(location=(x,y,z)); o=bpy.context.object; o.data.body=s; o.data.font=bpy.data.fonts.load('/home/claude/b3d/cinzel.ttf')
    o.data.align_x='CENTER'; o.data.align_y='CENTER'; o.data.size=size; o.data.extrude=0.006; o.data.materials.append(m); return o
def ngon(x,y,r,n,m,z=0.0,rot=0,depth=0.03):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=depth,location=(x,y,z),rotation=(0,0,rot)); o=bpy.context.object; o.data.materials.append(m); return o
# ---- plateau
LX,LY=6.3,4.9
def seg(name,x0,y0,x1,y1,wd,t,m,z):
    L=math.hypot(x1-x0,y1-y0); a=math.atan2(y1-y0,x1-x0); return box(name,(x0+x1)/2,(y0+y1)/2,z,L,wd,t,m,0.006,rz=a)
NX,FX,NY,FY=4.55,5.35,-4.3,3.9   # bord du plateau : un trapèze (plus large au fond), comme sur l'image
for sg in (-1,1):
    seg('bordL'+str(sg),sg*NX,NY,sg*FX,FY,0.09,0.04,gold,0.01); seg('bordI'+str(sg),sg*(NX-0.22),NY+0.2,sg*(FX-0.22),FY-0.2,0.02,0.02,goldd,0.008)
seg('bordF',-FX,FY,FX,FY,0.09,0.04,gold,0.01); seg('bordN',-NX,NY,NX,NY,0.09,0.04,gold,0.01)
seg('bordFi',-FX+0.22,FY-0.2,FX-0.22,FY-0.2,0.02,0.02,goldd,0.008)
import bmesh
me=bpy.data.meshes.new('dalle'); bm=bmesh.new(); E=0.35
vs=[bm.verts.new(v) for v in [(-NX-E,NY-E,0),(NX+E,NY-E,0),(FX+E,FY+E,0),(-FX-E,FY+E,0)]]; fc=bm.faces.new(vs)
r=bmesh.ops.extrude_face_region(bm,geom=[fc]); bmesh.ops.translate(bm,vec=(0,0,-0.7),verts=[e for e in r['geom'] if isinstance(e,bmesh.types.BMVert)])
bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
dl=bpy.data.objects.new('dalle',me); sc.collection.objects.link(dl); dl.location=(0,0,-0.005); dl.data.materials.append(obs)
bv=dl.modifiers.new('b','BEVEL'); bv.width=0.06; bv.segments=3
zw,zh=sx*.84,sy*.84
for side in (1,-1):
    for k in (1,2):
        y=side*(mid/2+(k-1)*sy)
        for c in range(5): zone(f'z{side}{k}{c}',(c-2)*sx,y,zw,zh,lit=(k==1))
# zones Monstre Extra : cadre bleu, fond de verre
for key in ('33','35'):
    x,y,w,h=S[key]; box('emz'+key,x,y,-0.002,w*.95,h*.95,0.014,glass,0); rect('emzb'+key,x,y,w*.95,h*.95,0.035,blue,0.016)
    for cx in (-1,1):
        for cy in (-1,1): diamond(x+cx*w*.4,y+cy*h*.4,0.03,blue,0.02)
# ligne du centre et losange
for sgn in (-1,1): box(f'ligne{sgn}',sgn*(sx*2.3),-0.056,0.006,sx*2.2,0.02,0.01,blue,0); box(f'ligne2{sgn}',sgn*(sx*4.0),-0.056,0.006,sx*1.0,0.02,0.01,goldlit,0)
d1=diamond(0,-0.056,0.12,goldlit,0.02); d1.scale=(1,0.7,1)
# piles : Deck et Extra Deck
for key in ('11','17','51','57'):
    x,y,w,h=S[key]; cw,ch=0.66,0.92; th=0.3
    rz=random.uniform(-.12,.12); yy=y+(-0.12 if y>0 else 0.1)
    for n in range(8): o=box(f'pile{key}{n}',x+random.uniform(-.012,.012),yy+random.uniform(-.012,.012),th*(n+.5)/8,cw,ch,th/8*.92,paper if n%2 else goldd,0.004,rz=rz)
    bpy.ops.mesh.primitive_plane_add(size=1,location=(x,yy,th+0.002),rotation=(0,0,rz+(math.pi if y>0 else 0))); p=bpy.context.object; p.scale=(cw*.97,ch*.97,1); p.data.materials.append(back)
    ngon(x,yy,0.62,6,stone,-0.0,0,0.04)
# cercles CIM. / BANI.
for key,lab in (('21','CIM.'),('31','BANI.'),('37','BANI.'),('47','CIM.')):
    x,y,w,h=S[key]; r=0.36
    ngon(x,y,r,48,obs,0.005,0,0.03); bpy.ops.mesh.primitive_torus_add(location=(x,y,0.022),major_radius=r,minor_radius=0.028); bpy.context.object.data.materials.append(goldlit)
    bpy.ops.mesh.primitive_torus_add(location=(x,y,0.02),major_radius=r*.82,minor_radius=0.008); bpy.context.object.data.materials.append(goldd)
    text(lab,x,y,0.15,gold)
# plaques TERRAIN (octogones)
for key in ('27','41'):
    x,y,w,h=S[key]; ngon(x,y,0.52,8,obs,0.005,math.pi/8,0.03)
    for rr,mm,dd in ((0.52,goldlit,0.035),(0.44,goldd,0.015)):
        bpy.ops.mesh.primitive_circle_add(vertices=8,radius=rr,location=(x,y,0.024),rotation=(0,0,math.pi/8)); c=bpy.context.object
        bpy.ops.object.convert(target='CURVE'); c.data.bevel_depth=dd/2; c.data.materials.append(mm)
    text('TERRAIN',x,y,0.12,gold)
# hexagone BP (le bouton de phase de l'appli se pose dessus)
x,y,w,_=S['bp']; hx=ngon(x,y,w*.5,6,obs,0.005,0,0.03); hx.scale=(1,0.62,1)
bpy.ops.mesh.primitive_circle_add(vertices=6,radius=w*.5,location=(x,y,0.024)); c=bpy.context.object; c.scale=(1,.62,1); bpy.ops.object.convert(target='CURVE'); c.data.bevel_depth=0.02; c.data.materials.append(goldlit)
# ---- parois de pierre sur les côtés et au fond, piliers et lanternes

rock=mat('roche',(0.012,0.012,0.013),0,.8); bump(rock,2.5,.6,'vor')
# veines d'or dans la roche : un masque Voronoï qui devient de l'or lumineux
nt=rock.node_tree; v=nt.nodes.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=1.6
cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=0.0; cr.color_ramp.elements[0].color=(1,1,1,1); cr.color_ramp.elements[1].position=0.012; cr.color_ramp.elements[1].color=(0,0,0,1)
mx=nt.nodes.new('ShaderNodeMixShader'); g2=nt.nodes.new('ShaderNodeBsdfPrincipled'); g2.inputs['Base Color'].default_value=(1,.55,.15,1); g2.inputs['Metallic'].default_value=1; g2.inputs['Roughness'].default_value=.3
g2.inputs['Emission Color'].default_value=(1,.58,.2,1); g2.inputs['Emission Strength'].default_value=0.3
out=nt.nodes['Material Output']; nt.links.new(v.outputs['Distance'],cr.inputs['Fac']); nt.links.new(cr.outputs['Color'],mx.inputs['Fac'])
nt.links.new(P(rock).outputs[0],mx.inputs[1]); nt.links.new(g2.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],out.inputs['Surface'])
tex=bpy.data.textures.new('rocher','VORONOI'); tex.noise_scale=1.2
tex2=bpy.data.textures.new('rocher2','CLOUDS'); tex2.noise_scale=0.6
def rocky(o,strength,sub=4,t=tex):
    m=o.modifiers.new('s','SUBSURF'); m.levels=sub; m.render_levels=sub; m.subdivision_type='SIMPLE'
    d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=strength
    d2=o.modifiers.new('d2','DISPLACE'); d2.texture=tex2; d2.strength=strength*.6
    o.data.materials.append(rock)
# voûte de la grotte : une grande sphère retournée, déformée
bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=1,location=(0,-1,0)); c=bpy.context.object; c.scale=(13,17,15)
bpy.ops.object.transform_apply(scale=True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.flip_normals(); bpy.ops.object.mode_set(mode='OBJECT')
rocky(c,2.2,2)
# parois de roche proches : au fond derrière l'adversaire et sur les côtés
for (loc,rot,sz) in [((0,4.75,2),(math.pi/2,0,0),(20,8)),((-5.75,0,2),(math.pi/2,0,math.pi/2+0.0973),(16,8)),((5.75,0,2),(math.pi/2,0,-math.pi/2-0.0973),(16,8))]:
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=(*sz,1); bpy.ops.object.transform_apply(scale=True); rocky(o,1.1,5)
# lumière rasante sur la roche, pour voir son relief
for (px,py,pz) in [(-5.2,2.5,2.5),(5.2,2.5,2.5),(0,4.2,2.8),(-5.0,-2.5,1.6),(5.0,-2.5,1.6)]:
    L=bpy.data.lights.new('roc','POINT'); L.energy=35; L.color=(1,.78,.5); L.shadow_soft_size=.6; o=bpy.data.objects.new('roc',L); o.location=(px,py,pz); sc.collection.objects.link(o)
# sol de roche autour du plateau
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,-0.5)); fl=bpy.context.object; fl.scale=(26,24,1); bpy.ops.object.transform_apply(scale=True); rocky(fl,0.35,5)
# rochers : en bordure, plus gros sur les côtés et au fond
for k in range(26):
    sg=random.choice((-1,1)); y=random.uniform(-4.5,4.3); x=sg*(random.uniform(5.0,5.6)+(y+4.3)*.1)
    if k<8: x=random.uniform(-6,6); y=random.uniform(4.2,4.7)
    r=random.uniform(.35,.9)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=r,location=(x,y,-0.5+r*.35)); o=bpy.context.object; o.scale=(1,random.uniform(.7,1.3),random.uniform(.6,1.2)); rocky(o,r*.45,1)
# colonnes de roche qui montent dans le noir, avec un brasero au pied
for (px,py) in [(-5.9,4.3),(5.9,4.3),(-5.6,-1.5),(5.6,-1.5)]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.9,depth=9,location=(px,py,4)); o=bpy.context.object; rocky(o,.5,2)
for (px,py) in [(-4.95,3.5),(4.95,3.5),(-4.7,-0.6),(4.7,-0.6)]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=.32,depth=.9,location=(px,py,-0.05)); o=bpy.context.object; o.data.materials.append(goldd)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.34,location=(px,py,0.42)); o=bpy.context.object; o.scale=(1,1,.35); o.data.materials.append(gold)
    for k in range(3):
        bpy.ops.mesh.primitive_cone_add(radius1=.17-.04*k,depth=.5-.1*k,location=(px+random.uniform(-.05,.05),py+random.uniform(-.05,.05),0.68+.04*k)); o=bpy.context.object; o.data.materials.append(flame)
    L=bpy.data.lights.new('feu','POINT'); L.energy=110; L.color=(1,.68,.38); L.shadow_soft_size=.35; o=bpy.data.objects.new('feu',L); o.location=(px,py,1.0); sc.collection.objects.link(o)
# ---- export, caméra, lumières, rendu

R,_=cv2.Rodrigues(d['rv']); C=(-R.T@d['tv']).ravel(); Rb=R.T@np.diag([1,-1,-1])
cam=bpy.data.cameras.new('cam'); cam.sensor_fit='HORIZONTAL'; cam.sensor_width=36; cam.lens=f*36/W; cam.clip_end=200
co=bpy.data.objects.new('cam',cam); sc.collection.objects.link(co); sc.camera=co
co.matrix_world=Matrix([[*Rb[0],C[0]],[*Rb[1],C[1]],[*Rb[2],C[2]],[0,0,0,1]])
for loc,e,col,sz in [((0,-2,7),16,(1,.93,.85),4),((0,3,5.5),8,(.85,.85,1),3)]:
    L=bpy.data.lights.new('l','AREA'); L.energy=e; L.size=sz; L.color=col; o=bpy.data.objects.new('l',L); o.location=loc; sc.collection.objects.link(o)
    o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); sc.world=w; w.color=(0.0,0.0,0.0)
bpy.ops.mesh.primitive_cube_add(location=(0,1,2.5)); fog=bpy.context.object; fog.location=(0,1,2); fog.scale=(9,4.5,3); fm=bpy.data.materials.new('brume'); fm.use_nodes=True; fn=fm.node_tree.nodes; fn.remove(fn['Principled BSDF']); pv=fn.new('ShaderNodeVolumePrincipled'); pv.inputs['Density'].default_value=0.002; pv.inputs['Color'].default_value=(.8,.8,.85,1); fm.node_tree.links.new(pv.outputs[0],fn['Material Output'].inputs['Volume']); fog.data.materials.append(fm)
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; A=sys.argv; sc.cycles.samples=int(A[-3]) if len(A)>=4 else 32; sc.cycles.use_denoising=True
SC=float(A[-2]) if len(A)>=4 else 1; MODE=A[-1] if len(A)>=4 else 'base'
sc.render.resolution_x=int(W*SC); sc.render.resolution_y=int(H*SC); sc.render.filepath=f'/home/claude/b3d/g4_{MODE}.png'
if MODE=='glow':
    for m in (lamp,goldlit,blue,flame,bar):
        b=P(m); b.inputs['Emission Strength'].default_value*=2.2
    for o in bpy.data.objects:
        if o.type=='LIGHT' and o.data.type=='POINT': o.data.energy*=2; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - High Contrast'; sc.view_settings.exposure=-0.3
bpy.ops.render.render(write_still=True)
