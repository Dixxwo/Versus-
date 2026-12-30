import bpy,bmesh,math,random,json,sys
from mathutils import Matrix,Vector
PASS,SCALE,SPP=sys.argv[1],float(sys.argv[2]),int(sys.argv[3])
random.seed(11)
CAM=json.load(open('/home/claude/apercu-boost/cam.json')); f,H,D,pit,cx,sy,mid=CAM['cam']; IW,IH=CAM['W'],CAM['H']; PX=CAM['PX']
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def B(m): return next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
def mat(n,col,metal=0,rough=.4,emit=None,es=0,coat=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=B(m); I=b.inputs
    I['Base Color'].default_value=(*col,1); I['Metallic'].default_value=metal; I['Roughness'].default_value=rough; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.08
    if emit: I['Emission Color'].default_value=(*emit,1); I['Emission Strength'].default_value=es
    return m
def node(m,t,**k):
    n=m.node_tree.nodes.new(t)
    for a,v in k.items():
        if a in n.inputs.keys(): n.inputs[a].default_value=v
        else: setattr(n,a,v)
    return n
def bump(m,scale,st,kind='N',dist=.03):
    L=m.node_tree.links; c=node(m,'ShaderNodeTexCoord')
    n=node(m,'ShaderNodeTexNoise' if kind=='N' else 'ShaderNodeTexVoronoi',Scale=scale)
    b=node(m,'ShaderNodeBump',Strength=st,Distance=dist); L.new(c.outputs['Object'],n.inputs['Vector']); L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],B(m).inputs['Normal'])
def ramp(m,a,b,ca=(0,0,0,1),cb=(1,1,1,1)):
    r=node(m,'ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=a;e[1].position=b;e[0].color=ca;e[1].color=cb; return r
FIRE=PASS=='fire'; LINE=PASS=='line'; FUS=PASS in('fus','opp')
# --- matières
IMG={}
def image(n,data=False):
    k=(n,data)
    if k not in IMG:
        i=bpy.data.images.load(f'/home/claude/apercu-boost/tex/{n}',check_existing=False); IMG[k]=i
        if data: i.colorspace_settings.name='Non-Color'
    return IMG[k]
def photo(m,n,scale,data=False,rnd=False,rot=0):
    """photo de matière projetée en volume, à l'échelle du monde (rnd : décalage propre à chaque objet)"""
    L=m.node_tree.links; g=node(m,'ShaderNodeNewGeometry'); mp=node(m,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; mp.inputs['Rotation'].default_value=(0,0,rot); src=g.outputs['Position']
    if rnd:
        oi=node(m,'ShaderNodeObjectInfo'); v=node(m,'ShaderNodeVectorMath',operation='SCALE'); v.inputs[0].default_value=(17.3,9.1,3.7); L.new(oi.outputs['Random'],v.inputs['Scale']); L.new(v.outputs[0],mp.inputs['Location'])
    L.new(src,mp.inputs['Vector']); t=node(m,'ShaderNodeTexImage'); t.image=image(n,data); t.projection='BOX'; t.projection_blend=.25; L.new(mp.outputs[0],t.inputs['Vector']); return t.outputs['Color']
def mrange(m,sock,a,b,c,d):
    n=node(m,'ShaderNodeMapRange'); [setattr(n.inputs[i],'default_value',v) for i,v in zip((1,2,3,4),(a,b,c,d))]; m.node_tree.links.new(sock,n.inputs[0]); return n.outputs[0]
def mulc(m,sock,col,f=1):
    n=node(m,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); n.inputs[0].default_value=f; m.node_tree.links.new(sock,n.inputs[6]); n.inputs[7].default_value=(*col,1); return n.outputs[2]
def pbump(m,sock,st,dist,after=None):
    b=node(m,'ShaderNodeBump',Strength=st,Distance=dist); m.node_tree.links.new(sock,b.inputs['Height'])
    if after: m.node_tree.links.new(after,b.inputs['Normal'])
    return b.outputs[0]
def metal(name,col,r0,r1,dirt=.75):
    """vieux métal doré : micro-rayures photo, usure irrégulière, patine sombre dans les creux"""
    m=mat(name,col,1,.3); L=m.node_tree.links; b=B(m)
    a=photo(m,'foil.jpg',1.6,True); c=photo(m,'darkrock.jpg',.9,True,rot=.7); n=node(m,'ShaderNodeTexNoise',Scale=26.,Detail=8.)
    wear=node(m,'ShaderNodeMath',operation='ADD'); L.new(mrange(m,c,.02,.22,0,.6),wear.inputs[0]); L.new(mrange(m,n.outputs[0],.4,.65,0,.4),wear.inputs[1])
    L.new(mrange(m,wear.outputs[0],0,1,r0,r1),b.inputs['Roughness'])
    ao=node(m,'ShaderNodeAmbientOcclusion',Distance=.09); ao.samples=8; d=mrange(m,ao.outputs['AO'],.35,.95,dirt,0)
    mx=node(m,'ShaderNodeMix',data_type='RGBA'); L.new(d,mx.inputs[0]); mx.inputs[6].default_value=(*col,1); mx.inputs[7].default_value=(col[0]*.12,col[1]*.08,col[2]*.05,1)
    tint=node(m,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); L.new(mrange(m,wear.outputs[0],.2,1,0,.55),tint.inputs[0]); L.new(mx.outputs[2],tint.inputs[6]); tint.inputs[7].default_value=(.62,.42,.27,1); L.new(tint.outputs[2],b.inputs['Base Color'])
    L.new(pbump(m,a,.10,.02,pbump(m,n.outputs[0],.14,.01)),b.inputs['Normal']); return m
gold=metal('or',(.60,.45,.255),.28,.56,.85); goldd=metal('bronze',(.27,.205,.135),.42,.72,.8); inlay=metal('incruste',(.78,.58,.31),.30,.52,.25)
ivory=mat('ivoire',(.72,.60,.42),.25,.42)
enam=mat('email',(.008,.008,.010),0,.2,coat=.6)
enamb=mat('email_bleu',(.006,.012,.028),0,.2,coat=.6)
enamv=mat('email_violet',(.03,.008,.06),0,.15,coat=1)
enamr=mat('email_rouge',(.07,.012,.006),0,.15,coat=1)
paper=mat('tranche',(.50,.45,.37),0,.7)
for _m in(enam,enamb,enamv,enamr):
    c=photo(_m,'darkrock.jpg',.55,True,rnd=True); _m.node_tree.links.new(mrange(_m,c,.02,.25,.16,.42),B(_m).inputs['Roughness']); _m.node_tree.links.new(pbump(_m,c,.05,.01),B(_m).inputs['Normal'])
blue=mat('bleu',(.10,.15,.22),0,.2,(.34,.52,.80),.55 if LINE else 0)
glow=mat('lisere',(1,.6,.25),.6,.25,(1,.72,.45),.10 if LINE else 0)
gemb=mat('gemme',(.05,.25,1),0,.05,(.12,.42,1),2.5 if LINE else 0,1)
ember=mat('braise',(.02,.018,.016),0,.9); c_=photo(ember,'lava.jpg',1.5,True); ember.node_tree.links.new(pbump(ember,c_,.8,.03),B(ember).inputs['Normal'])
if FIRE:
    n=node(ember,'ShaderNodeTexNoise',Scale=9.,Detail=7.); ao=node(ember,'ShaderNodeAmbientOcclusion',Distance=.12); ao.samples=8; k=node(ember,'ShaderNodeMath',operation='MULTIPLY'); L=ember.node_tree.links; L.new(mrange(ember,n.outputs[0],.42,.72,0,9),k.inputs[0]); L.new(mrange(ember,ao.outputs['AO'],.2,.95,1,.12),k.inputs[1]); L.new(k.outputs[0],B(ember).inputs['Emission Strength']); B(ember).inputs['Emission Color'].default_value=(1,.23,.03,1)
# or en fusion : croûte sombre + veines brûlantes
lava=mat('lave',(.03,.03,.03),0,.8); L=lava.node_tree.links; c=photo(lava,'lava.jpg',.16); L.new(mulc(lava,c,(.35,.3,.28)),B(lava).inputs['Base Color']); L.new(pbump(lava,photo(lava,'lava.jpg',.16,True),.7,.06),B(lava).inputs['Normal'])
if FIRE: L.new(mulc(lava,photo(lava,'lava_emi.jpg',.16),(1,.62,.35)),B(lava).inputs['Emission Color']); B(lava).inputs['Emission Strength'].default_value=55
def stone(name,tex,tint,scale,r0,r1,bst,rnd=False,coat=0,var=.55):
    m=mat(name,(.1,.1,.1),0,.4,coat=coat); L=m.node_tree.links; b=B(m); g=photo(m,tex,scale,True,rnd); big=node(m,'ShaderNodeTexNoise',Scale=1.7,Detail=7.,Roughness=.6); ge=node(m,'ShaderNodeNewGeometry'); L.new(ge.outputs['Position'],big.inputs['Vector'])
    k=node(m,'ShaderNodeMath',operation='MULTIPLY'); L.new(mrange(m,g,.10,.42,1-var,1.12),k.inputs[0]); L.new(mrange(m,big.outputs[0],.32,.68,.68,1.22),k.inputs[1])
    cb=node(m,'ShaderNodeVectorMath',operation='SCALE'); cb.inputs[0].default_value=tint; L.new(k.outputs[0],cb.inputs['Scale']); L.new(cb.outputs[0],b.inputs['Base Color'])
    L.new(mrange(m,g,.03,.3,r0,r1),b.inputs['Roughness']); n=node(m,'ShaderNodeTexNoise',Scale=70.,Detail=5.); L.new(pbump(m,g,bst,.03,pbump(m,n.outputs[0],bst*.14,.01)),b.inputs['Normal']); return m
marble=stone('dalle','darkrock.jpg',(.0085,.0080,.0088),.8,.34,.62,.16,True,.12)
marbl2=stone('pierre_taillee','darkrock.jpg',(.030,.0265,.0235),1.1,.55,.88,.6,True)
rock=stone('roche','darkrock.jpg',(.013,.0112,.0098),.7,.7,.97,.95)
# --- outils
def link(me,m,z=0):
    o=bpy.data.objects.new('o',me); sc.collection.objects.link(o); o.data.materials.append(m); o.location.z=z; return o
def bev(o,w,s=2): d=o.modifiers.new('b','BEVEL'); d.width=w; d.segments=s; d.limit_method='ANGLE'; return o
def prism(pts,z0,z1,m,bw=0):
    bm=bmesh.new(); a=[bm.verts.new((x,y,z0)) for x,y in pts]; b=[bm.verts.new((x,y,z1)) for x,y in pts]; n=len(pts)
    bm.faces.new(b); bm.faces.new(a[::-1])
    for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); o=link(me,m); return bev(o,bw) if bw else o
def ring(o1,i1,z0,z1,m,bw=.008):
    bm=bmesh.new(); n=len(o1); V=[[bm.verts.new((x,y,z)) for x,y in p] for p,z in((o1,z0),(o1,z1),(i1,z1),(i1,z0))]
    for i in range(n):
        j=(i+1)%n
        for k in range(4): a,b=V[k],V[(k+1)%4]; bm.faces.new((a[i],a[j],b[j],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); o=link(me,m); return bev(o,bw) if bw else o
def ch(x,y,w,h,c): w/=2;h/=2; return [(x-w+c,y-h),(x+w-c,y-h),(x+w,y-h+c),(x+w,y+h-c),(x+w-c,y+h),(x-w+c,y+h),(x-w,y+h-c),(x-w,y-h+c)]
def ng(x,y,r,n,rot=0,ky=1): return [(x+r*math.cos(rot+i*math.tau/n),y+ky*r*math.sin(rot+i*math.tau/n)) for i in range(n)]
def fr(P,x,y,a,b,z0,z1,m,bw=.008): return ring(P(a),P(b),z0,z1,m,bw)
def bar(x0,y0,x1,y1,w,z0,z1,m,bw=.004):
    d=Vector((x1-x0,y1-y0)); n=Vector((-d.y,d.x)).normalized()*w/2; return prism([(x0+n.x,y0+n.y),(x0-n.x,y0-n.y),(x1-n.x,y1-n.y),(x1+n.x,y1+n.y)],z0,z1,m,bw)
def gem(x,y,r,m,z=.03,n=6):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r*.55,depth=r*.7,location=(x,y,z+r*.35)); o=bpy.context.object; o.data.materials.append(m); ring(ng(x,y,r*1.35,24),ng(x,y,r*.95,24),z-.03,z+r*.3,gold,.004)
FT=bpy.data.fonts.load('/home/claude/apercu-boost/cinzel.ttf')
def text(s,x,y,size,m,z,ex=.01,rz=0):
    bpy.ops.object.text_add(location=(x,y,z),rotation=(0,0,rz)); d=bpy.context.object.data; d.body=s;d.font=FT;d.align_x='CENTER';d.align_y='CENTER';d.size=size;d.extrude=ex;d.bevel_depth=size*.018;d.bevel_resolution=1;d.materials.append(m)
Yc=0
# ===== le trésor du dragon =====
def star(x,y,R,m):
    P=[(x+(R if i%2==0 else R*.23)*math.cos(i*math.pi/4+math.pi/2),y+(R if i%2==0 else R*.23)*math.sin(i*math.pi/4+math.pi/2)) for i in range(8)]
    ring(P,[(x+(a-x)*.8,y+(b-y)*.8) for a,b in P],.002,.012,m,0)
import cv2,numpy as np
def emblem(name,size,m,depth,at):
    a=cv2.imread(f'/home/claude/versus/img/crest/embleme-{name}.webp',-1)[...,3]; a=cv2.copyMakeBorder(a,8,8,8,8,cv2.BORDER_CONSTANT); a=cv2.GaussianBlur(cv2.resize(a,None,fx=5,fy=5,interpolation=cv2.INTER_CUBIC),(0,0),5); C,_=cv2.findContours((a>127).astype('uint8'),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    cu=bpy.data.curves.new('e','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=depth; cu.bevel_depth=size*.012; cu.bevel_resolution=2
    for c in C:
        c=cv2.approxPolyDP(c,1.2,True)[:,0]
        if len(c)<4: continue
        sp=cu.splines.new('POLY'); sp.points.add(len(c)-1); sp.use_cyclic_u=True
        for p,(X,Y) in zip(sp.points,c): p.co=((X/a.shape[1]-.5)*size,-(Y/a.shape[0]-.5)*size,0,1)
    cu.materials.append(m); o=bpy.data.objects.new('e',cu); sc.collection.objects.link(o); o.matrix_world=at; return o

# --- outils de ruine : pierre ébréchée, poussière et pièces d'or
tq=bpy.data.textures.new('q','CLOUDS'); tq.noise_scale=.10; tq.noise_depth=3
tv=bpy.data.textures.new('v','VORONOI'); tv.noise_scale=.16
def worn(o,s_=.014,sub=3,k=.6):
    m=o.modifiers.new('s','SUBSURF'); m.subdivision_type='SIMPLE'; m.levels=m.render_levels=sub
    for t,a in((tq,s_),(tv,s_*k)): d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=a; d.texture_coords='GLOBAL'
    return o
def dusty(name,base,lvl=.55):
    """pierre dont les creux sont remplis de poussière d'or"""
    m=base.copy(); m.name=name; L=m.node_tree.links; b=B(m); src=b.inputs['Base Color'].links[0].from_socket; rs=b.inputs['Roughness'].links[0].from_socket
    ge=node(m,'ShaderNodeNewGeometry'); n=node(m,'ShaderNodeTexNoise',Scale=2.6,Detail=9.,Roughness=.68); L.new(ge.outputs['Position'],n.inputs['Vector']); f2=node(m,'ShaderNodeTexNoise',Scale=160.,Detail=2.); L.new(ge.outputs['Position'],f2.inputs['Vector'])
    ao=node(m,'ShaderNodeAmbientOcclusion',Distance=.07); ao.samples=8
    a=node(m,'ShaderNodeMath',operation='ADD'); L.new(mrange(m,n.outputs[0],lvl,lvl+.13,0,1),a.inputs[0]); L.new(mrange(m,ao.outputs['AO'],.45,.85,.75,0),a.inputs[1])
    g=node(m,'ShaderNodeMath',operation='MULTIPLY'); L.new(a.outputs[0],g.inputs[0]); L.new(mrange(m,f2.outputs[0],.40,.56,0,1),g.inputs[1]); g.use_clamp=True
    mx=node(m,'ShaderNodeMix',data_type='RGBA'); L.new(g.outputs[0],mx.inputs[0]); L.new(src,mx.inputs[6]); mx.inputs[7].default_value=(.040,.030,.020,1); L.new(mx.outputs[2],b.inputs['Base Color'])
    b.inputs['Metallic'].default_value=0; mr=node(m,'ShaderNodeMix'); L.new(g.outputs[0],mr.inputs[0]); L.new(rs,mr.inputs[2]); mr.inputs[3].default_value=.95; L.new(mr.outputs[0],b.inputs['Roughness']); return m
floor=dusty('sol',marble,.57); plinth=dusty('socle',stone('socle0','darkrock.jpg',(.0135,.0125,.0135),1.3,.24,.48,.12,True,.30,.45),.76); statue=metal('statue',(.36,.29,.205),.42,.70,.9); wall=dusty('mur',marbl2,.68); ground=dusty('dehors',rock,.50)
sand=mat('sable',(.10,.085,.068),0,.95); bump(sand,60,.6,'N',.01)
coinm=metal('piece',(.95,.66,.27),.18,.40,.85)
def inst(me,loc,rot=(0,0,0),s_=1):
    o=bpy.data.objects.new('i',me); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(s_,)*3 if not isinstance(s_,tuple) else s_; return o
def baked(objs):
    """fusionne des objets (modificateurs appliqués) en un seul maillage réutilisable"""
    dg=bpy.context.evaluated_depsgraph_get(); bm=bmesh.new(); mats=[]
    for o in objs:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); k=len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table(); i=len(mats); mats.append(o.data.materials[0])
        for fc in bm.faces[k:]: fc.material_index=i
    out=bpy.data.meshes.new('b'); bm.to_mesh(out); bm.free(); [out.materials.append(m) for m in mats]
    for o in objs: bpy.data.objects.remove(o)
    return out
def group(fn):
    a=set(bpy.data.objects); fn(); bpy.context.view_layer.update(); return baked([o for o in bpy.data.objects if o not in a])
def rrect(w,h,c): return ch(0,0,w,h,c)

GLOWP=PASS=='glow'
FLR=[]
for i in range(-9,10):
    for j in range(-6,9):
        w_,h_=.98,.98; o=prism(ch(i+(.5 if j%2 else 0),j,w_,h_,.02),-.1,random.uniform(-.006,.004),floor,.012); worn(o,.008,4); 
prism([(-12,-9),(12,-9),(12,12),(-12,12)],-.3,-.03,sand)
# autel : trois marches rondes, cercles et étoile gravés
for r_,z0,z1,m in((2.75,0,.16,wall),(2.25,.1,.34,plinth),(1.75,.3,.52,plinth)): worn(prism(ng(0,0,r_,96),z0,z1,m,.025),.006,3); ring(ng(0,0,r_+.02,96),ng(0,0,r_-.05,96),z1-.05,z1+.012,gold,.010)
for r_ in(1.55,1.5,1.05,.6): ring(ng(0,0,r_,96),ng(0,0,r_-.018,96),.50,.532,inlay,.001)
P_=[((1.03 if i%2==0 else .30)*math.cos(i*math.pi/8),(1.03 if i%2==0 else .30)*math.sin(i*math.pi/8)) for i in range(16)]; ring(P_,[(a*.94,b*.94) for a,b in P_],.50,.531,inlay,.001)
for i in range(24): a=i*math.tau/24; gemr=prism(ng(2.0*math.cos(a),2.0*math.sin(a),.05,4,a),.3,.37,gold,.008)
# mur du fond et grand anneau d'or
def blk():
    w,h,d=random.uniform(.17,.27),random.uniform(.17,.22),random.uniform(.17,.27); o=prism(ch(0,0,w,h,.012),0,d,wall,.022); worn(o,.030,5,.9)
BL=[group(blk) for _ in range(9)]

BL=[group(blk) for _ in range(9)]
for z in range(26):
    for x in range(-34,56): inst(random.choice(BL),(x*.235+(.11 if z%2 else 0),4.6+random.uniform(-.03,.03),z*.232),(random.uniform(-.04,.04)+math.pi/2*0,random.uniform(-.04,.04),random.uniform(-.06,.06)))
M_=Matrix.Translation((0,4.30,2.55))@Matrix.Rotation(math.pi/2,4,'X')
a_=set(bpy.data.objects)
worn(prism(ng(0,0,2.55,96),-.5,-.02,wall,.03),.012,3); prism(ng(0,0,2.2,96),-.1,.02,plinth,.01)
ring(ng(0,0,2.62,96),ng(0,0,2.30,96),-.1,.16,gold,.03); ring(ng(0,0,2.18,96),ng(0,0,2.12,96),0,.06,goldd,.01); ring(ng(0,0,1.86,96),ng(0,0,1.84,96),0,.035,inlay,.001)
for i in range(36): a=i*math.tau/36; bar(1.9*math.cos(a),1.9*math.sin(a),(2.06 if i%3 else 2.1)*math.cos(a),(2.06 if i%3 else 2.1)*math.sin(a),.03 if i%3==0 else .012,0,.036,inlay,.001)
for i in range(16): a=i*math.tau/16; prism(ng(2.46*math.cos(a),2.46*math.sin(a),.09,4,a),.1,.21,gold,.015)
bpy.context.view_layer.update()
for o in set(bpy.data.objects)-a_: o.matrix_world=M_@o.matrix_world
def drum(L_,r_):
    def fn():
        k=22; pts=[(r_*(1 if i%2 else .90)*math.cos(i*math.pi/k),r_*(1 if i%2 else .90)*math.sin(i*math.pi/k)) for i in range(2*k)]; o=prism(pts,-L_/2,L_/2,wall,.006); worn(o,.022,3)
        for z in(-L_/2+.05,): ring(ng(0,0,r_*1.12,32),ng(0,0,r_*.8,32),z,z+.07,gold,.012)
    return fn

D=group(drum(7.5,.42))
for x,y in((-3.55,3.0),(3.55,3.0),(-5.3,2.2),(5.3,2.2),(-6.9,.9),(6.9,.9)):
    inst(D,(x,y,3.9)); worn(prism(ch(x,y,1.25,1.25,.15),-.1,.30,wall,.03),.015,4); ring(ch(x,y,1.28,1.28,.15),ch(x,y,1.12,1.12,.13),.24,.34,gold,.015); ring(ng(x,y,.50,48),ng(x,y,.38,48),.36,.50,gold,.03)
def load(f,names):
    a=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'/home/claude/apercu-boost/mod/{f}.glb'); bpy.context.view_layer.update(); out={}
    for o in set(bpy.data.objects)-a:
        if o.type=='MESH' and o.name.split('.')[0] in names:
            me=o.data.copy(); me.transform(o.matrix_world); out[o.name.split('.')[0]]=me
    for o in set(bpy.data.objects)-a: bpy.data.objects.remove(o)
    return out
def place(me,loc,sc_,rz=0,m=None):
    if m: me=me.copy(); me.materials.clear(); me.materials.append(m)
    o=bpy.data.objects.new('i',me); sc.collection.objects.link(o); o.matrix_world=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(sc_,4); return o


pot=load('coals',('CopperPot','HotCoals'))
for m in pot['HotCoals'].materials: B(m).inputs['Emission Strength'].default_value=1.6 if FIRE else 0
pot['CopperPot'].materials.clear(); pot['CopperPot'].materials.append(goldd); pz=min(v_.co.z for v_ in pot['CopperPot'].vertices)
for x,y in((-2.36,3.25),(2.36,3.25)):
    worn(prism(ng(x,y,.42,8,math.pi/8),-.1,.95,wall,.03),.012,3); ring(ng(x,y,.46,8,math.pi/8),ng(x,y,.36,8,math.pi/8),.86,.99,gold,.015); ring(ng(x,y,.50,8,math.pi/8),ng(x,y,.38,8,math.pi/8),-.05,.12,goldd,.015)
    for me in pot.values(): place(me,(x,y,.96-pz*9.5),9.5,x)
    if FIRE: l=bpy.data.lights.new('f','POINT'); l.energy=95; l.color=(1,.56,.27); l.shadow_soft_size=.22; o=bpy.data.objects.new('f',l); o.location=(x,y-.05,1.85); sc.collection.objects.link(o)
def area(loc,e,col,sz,to=(0,0,0),gl=True):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=sz; l.color=col; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); o.visible_glossy=gl

w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(n for n in nt.nodes if n.type=='BACKGROUND'); bg.inputs[1].default_value=0; bg.inputs[0].default_value=(0,0,0,1)
if PASS=='base':
    e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=image('hall.exr'); nt.links.new(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.16
    area((-3.5,-3.5,7),900,(1,.90,.76),1.2,(0,0,.8),False); area((0,3.6,7.5),700,(1,.88,.70),1.6,(0,3.9,2)); area((5,-6,4),160,(.75,.84,1),3,(0,1,1),False)
if GLOWP:
    l=bpy.data.lights.new('g','POINT'); l.energy=260; l.color=(1,1,1); l.shadow_soft_size=.6; o=bpy.data.objects.new('g',l); o.location=(0,-.3,2.6); o.visible_camera=False; sc.collection.objects.link(o)
cam=bpy.data.cameras.new('c'); cam.lens=34; cam.sensor_width=36; cam.dof.use_dof=True; cam.dof.focus_distance=8.6; cam.dof.aperture_fstop=1.4; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=(0,-8.4,3.0); cam.shift_x=.16; cam.shift_y=-.03; co.rotation_euler=(Vector((0,4,1.75))-co.location).to_track_quat('-Z','Y').to_euler()
sc.view_layers[0].use_pass_position=True
R=sc.render; R.engine='CYCLES'; C=sc.cycles; C.device='CPU'; C.samples=SPP; C.use_denoising=True; C.use_adaptive_sampling=True; C.adaptive_threshold=.03; C.max_bounces=5; C.sample_clamp_indirect=4
R.resolution_x=int(2172*SCALE); R.resolution_y=int(1000*SCALE); sc.view_settings.view_transform='Raw'; R.image_settings.media_type='MULTI_LAYER_IMAGE'; R.image_settings.file_format='OPEN_EXR_MULTILAYER'; R.image_settings.color_depth='16'
R.filepath=f'/home/claude/apercu-accueil/p_{PASS}.exr'; bpy.ops.render.render(write_still=True)
