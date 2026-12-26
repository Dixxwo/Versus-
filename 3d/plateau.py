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
obs=mat('obsidienne',(0.005,0.004,0.004),0,.32,coat=.15); bump(obs,9,.06)
stone=mat('pierre',(0.035,0.03,0.026),0,.75); bump(stone,4,.35,'vor')
gold=mat('or',(1.0,0.5,0.12),1,.3)
goldd=mat('or_sombre',(0.6,0.36,0.12),1,.45)
goldlit=mat('or_lumineux',(1.0,0.62,0.2),1,.25,emit=(1,.45,.1),es=0.35)
blue=mat('bleu',(0.2,0.35,1.0),.5,.2,emit=(0.15,0.35,1.0),es=2.5)
glass=mat('verre_sombre',(0.01,0.012,0.03),0,.08,coat=1)
paper=mat('tranche',(0.55,0.45,0.32),0,.6)
pit=mat('creux',(0.006,0.005,0.004),0,.6,emit=(1,.6,.2),es=0.012)
lamp=mat('lanterne',(1,.8,.5),0,.4,emit=(1,.62,.25),es=18)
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
    rect(name+'o',x,y,w,h,0.05,goldlit if lit else gold,0.014)
    rect(name+'i',x,y,w*.9,h*.86,0.012,goldd,0.012,0.012)
    for cx in (-1,1):
        for cy in (-1,1): diamond(x+cx*w*.45,y+cy*h*.43,0.03,gold)
def text(s,x,y,size,m,z=0.03):
    bpy.ops.object.text_add(location=(x,y,z)); o=bpy.context.object; o.data.body=s; o.data.font=bpy.data.fonts.load('/home/claude/b3d/cinzel.ttf')
    o.data.align_x='CENTER'; o.data.align_y='CENTER'; o.data.size=size; o.data.extrude=0.006; o.data.materials.append(m); return o
def ngon(x,y,r,n,m,z=0.0,rot=0,depth=0.03):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=depth,location=(x,y,z),rotation=(0,0,rot)); o=bpy.context.object; o.data.materials.append(m); return o
# ---- plateau
LX,LY=6.3,4.9
box('plateau',0,0,-0.09,16,12,0.16,obs,0.05)
def seg(name,x0,y0,x1,y1,wd,t,m,z):
    L=math.hypot(x1-x0,y1-y0); a=math.atan2(y1-y0,x1-x0); return box(name,(x0+x1)/2,(y0+y1)/2,z,L,wd,t,m,0.006,rz=a)
NX,FX,NY,FY=4.55,5.35,-4.3,3.9   # bord du plateau : un trapèze (plus large au fond), comme sur l'image
for sg in (-1,1):
    seg('bordL'+str(sg),sg*NX,NY,sg*FX,FY,0.09,0.04,gold,0.01); seg('bordI'+str(sg),sg*(NX-0.22),NY+0.2,sg*(FX-0.22),FY-0.2,0.02,0.02,goldd,0.008)
seg('bordF',-FX,FY,FX,FY,0.09,0.04,gold,0.01); seg('bordN',-NX,NY,NX,NY,0.09,0.04,gold,0.01)
seg('bordFi',-FX+0.22,FY-0.2,FX-0.22,FY-0.2,0.02,0.02,goldd,0.008)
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
def wall(x0,y0,x1,y1,hmin,hmax,n,dep=0.9):
    a=math.atan2(y1-y0,x1-x0); L=math.hypot(x1-x0,y1-y0)/n
    for i in range(n):
        t=(i+.5)/n; x=x0+(x1-x0)*t; y=y0+(y1-y0)*t; hz=random.uniform(hmin,hmax)
        box(f'mur{x0}{i}',x,y,hz/2-0.1,L*.95,random.uniform(dep*.8,dep*1.2),hz,stone,0.05,rz=a)
        box(f'liseret{x0}{i}',x,y,hz-0.12,L*.88,dep*.75,0.03,goldd,0.005,rz=a)
        if random.random()<.5: box(f'fente{x0}{i}',x,y,hz*.55,L*.18,dep*1.25,hz*.35,lamp,0.01,rz=a)
        # panneau gravé doré sur la face du bloc
        nx,ny=-math.sin(a),math.cos(a); sgn=-1 if (x*nx+y*ny)>0 else 1
        px_,py_=x+sgn*nx*(dep*.5+0.012),y+sgn*ny*(dep*.5+0.012)
        for (ox,oz,ww,hh) in ((0,hz*.5,L*.7,0.025),(0,hz*.2,L*.7,0.025)): box('grav',px_+math.cos(a)*ox,py_+math.sin(a)*ox,oz,ww,0.02,hh,gold,0.003,rz=a)
        for e in (-1,1): box('gravv',px_+math.cos(a)*e*L*.35,py_+math.sin(a)*e*L*.35,hz*.35,0.025,0.02,hz*.3,gold,0.003,rz=a)
        for k in range(random.randint(1,3)):
            box('eclat',x+random.uniform(-L*.4,L*.4)*math.cos(a),y+random.uniform(-L*.4,L*.4)*math.sin(a),hz-0.1+random.uniform(0,.12),random.uniform(.08,.2),random.uniform(.08,.2),random.uniform(.06,.15),stone,0.01,rz=random.uniform(0,3))
OX=0.55
for sg in (-1,1): wall(sg*(NX+OX),NY-0.6,sg*(FX+OX),FY+0.4,0.45,1.1,9,0.7)
wall(-FX-OX,FY+0.9,FX+OX,FY+0.9,1.4,2.6,11,1.0)
for (px,py,hz) in [(-FX-OX,FY+0.9,3.0),(FX+OX,FY+0.9,3.0),(-(NX+FX)/2-OX,0.0,2.0),((NX+FX)/2+OX,0.0,2.0),(-NX-OX,NY-0.4,1.7),(NX+OX,NY-0.4,1.7)]:
    box('pilier',px,py,hz/2-0.1,0.95,0.95,hz,stone,0.06); box('chap',px,py,hz-0.05,1.1,1.1,0.12,goldd,0.02)
    box('lanterne',px,py,hz+0.2,0.28,0.28,0.34,lamp,0.03)
    L=bpy.data.lights.new('pt','POINT'); L.energy=25; L.color=(1,.62,.28); L.shadow_soft_size=.4; o=bpy.data.objects.new('pt',L); o.location=(px,py,hz+0.7); sc.collection.objects.link(o)
# marche devant soi

# ---- export, caméra, lumières, rendu
bpy.ops.export_scene.gltf(filepath='/home/claude/b3d/plateau2.glb',export_format='GLB',export_apply=True,export_lights=False,export_cameras=False)
R,_=cv2.Rodrigues(d['rv']); C=(-R.T@d['tv']).ravel(); Rb=R.T@np.diag([1,-1,-1])
cam=bpy.data.cameras.new('cam'); cam.sensor_fit='HORIZONTAL'; cam.sensor_width=36; cam.lens=f*36/W; cam.clip_end=200
co=bpy.data.objects.new('cam',cam); sc.collection.objects.link(co); sc.camera=co
co.matrix_world=Matrix([[*Rb[0],C[0]],[*Rb[1],C[1]],[*Rb[2],C[2]],[0,0,0,1]])
for loc,e,col,sz in [((0,-3,9),220,(1,.85,.65),5),((-7,2,4),90,(1,.65,.3),3),((7,2,4),90,(1,.65,.3),3),((0,2,12),80,(.55,.5,1),6)]:
    L=bpy.data.lights.new('l','AREA'); L.energy=e; L.size=sz; L.color=col; o=bpy.data.objects.new('l',L); o.location=loc; sc.collection.objects.link(o)
    o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); sc.world=w; w.color=(0.003,0.0025,0.002)
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; A=sys.argv; sc.cycles.samples=int(A[-3]) if len(A)>=4 else 32; sc.cycles.use_denoising=True
SC=float(A[-2]) if len(A)>=4 else 1; MODE=A[-1] if len(A)>=4 else 'base'
sc.render.resolution_x=int(W*SC); sc.render.resolution_y=int(H*SC); sc.render.filepath=f'/home/claude/b3d/plateau_{MODE}.png'
if MODE=='glow':
    for m in (lamp,goldlit,blue,pit):
        b=P(m); b.inputs['Emission Strength'].default_value*=2.2
    for o in bpy.data.objects:
        if o.type=='LIGHT' and o.data.type=='POINT': o.data.energy*=2; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - High Contrast'
bpy.ops.render.render(write_still=True)
