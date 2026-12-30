import bpy,bmesh,math,random,json,sys
from mathutils import Matrix,Vector
PASS,SCALE,SPP=sys.argv[1],float(sys.argv[2]),int(sys.argv[3])
random.seed(11)
f,H,D,pit,cx,sy,mid=json.load(open('cam.json'))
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
FIRE=PASS=='fire'; LINE=PASS=='line'; FUS=PASS=='fus'
# --- matières
gold=mat('or',(1,.56,.17),1,.24); bump(gold,38,.22,'N',.01)
goldd=mat('or_vieilli',(.62,.34,.11),1,.38); bump(goldd,60,.35,'N',.01)
ivory=mat('ivoire',(1,.78,.45),.35,.4)
inlay=mat('incruste',(.85,.47,.15),1,.33)
enam=mat('email',(.006,.006,.011),0,.13,coat=1)
enamb=mat('email_bleu',(.004,.011,.034),0,.12,coat=1)
enamv=mat('email_violet',(.03,.008,.06),0,.15,coat=1)
enamr=mat('email_rouge',(.07,.012,.006),0,.15,coat=1)
paper=mat('tranche',(.42,.32,.2),0,.6)
blue=mat('bleu',(.1,.3,1),0,.2,(.10,.36,1.),3.2 if LINE else 0)
glow=mat('lisere',(1,.6,.25),.6,.25,(1,.55,.17),1.5 if LINE else 0)
gemb=mat('gemme',(.05,.25,1),0,.05,(.12,.42,1),2.5 if LINE else 0,1)
ember=mat('braise',(.1,.02,.0),0,.8,(1,.27,.03),0)
if FIRE:
    n=node(ember,'ShaderNodeTexVoronoi',Scale=16.); r=ramp(ember,.1,.55,(2.2,2.2,2.2,1),(.04,.04,.04,1)); ember.node_tree.links.new(n.outputs[0],r.inputs[0]); ember.node_tree.links.new(r.outputs[0],B(ember).inputs['Emission Strength'])
# or en fusion : croûte sombre + veines brûlantes
lava=mat('or_fusion',(.03,.013,.005),0,.5,(1,.34,.035),0); L=lava.node_tree.links
tc=node(lava,'ShaderNodeTexCoord'); nz=node(lava,'ShaderNodeTexNoise',Scale=1.5,Detail=6.); ad=node(lava,'ShaderNodeMix',data_type='VECTOR'); ad.inputs[0].default_value=.42
L.new(tc.outputs['Object'],nz.inputs['Vector']); L.new(tc.outputs['Object'],ad.inputs[4]); L.new(nz.outputs['Color'],ad.inputs[5])
vo=node(lava,'ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE',Scale=5.2); L.new(ad.outputs[1],vo.inputs['Vector']); r=ramp(lava,0,.11,(1,1,1,1),(0,0,0,1)); r.color_ramp.interpolation='EASE'; L.new(vo.outputs[0],r.inputs[0])
if FIRE:
    mu=node(lava,'ShaderNodeMath',operation='MULTIPLY'); mu.inputs[1].default_value=1.5; L.new(r.outputs[0],mu.inputs[0]); L.new(mu.outputs[0],B(lava).inputs['Emission Strength'])
bp=node(lava,'ShaderNodeBump',Strength=.8,Distance=.08); L.new(vo.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],B(lava).inputs['Normal'])
def veined(name,col,rough,scale,width,coat):
    m=mat(name,col,0,rough,coat=coat); L=m.node_tree.links; tc=node(m,'ShaderNodeTexCoord')
    n=node(m,'ShaderNodeTexNoise',Scale=scale*1.7,Detail=9.,Roughness=.62); mx=node(m,'ShaderNodeMix',data_type='VECTOR'); mx.inputs[0].default_value=.33
    L.new(tc.outputs['Object'],n.inputs['Vector']); L.new(tc.outputs['Object'],mx.inputs[4]); L.new(n.outputs['Color'],mx.inputs[5])
    v=node(m,'ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE',Scale=scale); L.new(mx.outputs[1],v.inputs['Vector'])
    r=ramp(m,0,width,(1,1,1,1),(0,0,0,1)); L.new(v.outputs[0],r.inputs[0])
    n2=node(m,'ShaderNodeTexNoise',Scale=scale*.8); L.new(tc.outputs['Object'],n2.inputs['Vector']); r2=ramp(m,.44,.52); L.new(n2.outputs[0],r2.inputs[0])
    k=node(m,'ShaderNodeMath',operation='MULTIPLY'); L.new(r.outputs[0],k.inputs[0]); L.new(r2.outputs[0],k.inputs[1])
    g=node(m,'ShaderNodeBsdfPrincipled',Metallic=1.,Roughness=.28); g.inputs['Base Color'].default_value=(1,.55,.16,1)
    ms=node(m,'ShaderNodeMixShader'); b=[x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED' and x!=g][0]
    L.new(k.outputs[0],ms.inputs[0]); L.new(b.outputs[0],ms.inputs[1]); L.new(g.outputs[0],ms.inputs[2]); L.new(ms.outputs[0],next(x for x in m.node_tree.nodes if x.type=='OUTPUT_MATERIAL').inputs[0])
    # polissage irrégulier : reflets vivants
    n3=node(m,'ShaderNodeTexNoise',Scale=6.,Detail=5.); L.new(tc.outputs['Object'],n3.inputs['Vector']); r3=ramp(m,.35,.7,(rough*.8,)*3+(1,),(rough*1.25,)*3+(1,)); L.new(n3.outputs[0],r3.inputs[0]); L.new(r3.outputs[0],b.inputs['Roughness'])
    return m
marble=veined('obsidienne',(.021,.019,.022),.2,.62,.006,.6)
marbl2=veined('obsidienne2',(.028,.023,.021),.3,1.1,.008,.2)
rock=veined('roche',(.055,.045,.037),.75,.8,.012,0)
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
FT=bpy.data.fonts.load('/tmp/w/cinzel.ttf')
def text(s,x,y,size,m,z,ex=.01,rz=0):
    bpy.ops.object.text_add(location=(x,y,z),rotation=(0,0,rz)); d=bpy.context.object.data; d.body=s;d.font=FT;d.align_x='CENTER';d.align_y='CENTER';d.size=size;d.extrude=ex;d.bevel_depth=size*.018;d.bevel_resolution=1;d.materials.append(m)
Yc=-.054
# --- dalle : trapèze surélevé, bord mouluré en gradins
def trap(e,yn=-3.3,yf=2.78): k=lambda y:3.56+(y+2.4)*.092; return [(-k(yn)-e,yn-e),(k(yn)+e,yn-e),(k(yf)+e,yf+e),(-k(yf)-e,yf+e)]
prism(trap(0),-.55,0,marble,.02)
ring(trap(.13),trap(-.0),-.5,.075,gold,.03); ring(trap(.30),trap(.13),-.6,.02,marbl2,.02); ring(trap(.36),trap(.30),-.6,.045,goldd,.015); ring(trap(.62),trap(.36),-.8,-.12,marbl2,.03); ring(trap(.66),trap(.62),-.8,-.09,gold,.012)
ring(trap(-.09),trap(-.108),-.01,.006,inlay,0); ring(trap(-.13),trap(-.137),-.01,.005,inlay,0)
# clous dorés le long de la bordure
for sg in(-1,1):
    for i in range(26):
        y=-3.1+i*.235; x=sg*(3.56+(y+2.4)*.092+.215); bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=.035,location=(x,y,.02)); bpy.context.object.data.materials.append(gold)
for i in range(34):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=.035,location=(-3.95+i*.2394,2.78+.215,.02)); bpy.context.object.data.materials.append(gold)
# joints des dalles
for x in(-2.42,2.42): bar(x,-3.2,x,2.7,.012,-.01,.004,inlay,0)
# grand cercle gravé sous le terrain
for R,w,mm in((2.28,.022,inlay),(2.2,.008,inlay),(1.86,.008,inlay),(1.8,.016,inlay),(1.02,.01,inlay)): ring(ng(0,Yc,R,160),ng(0,Yc,R-w,160),-.01,.003,mm,0)
for i in range(72):
    a=i*math.tau/72; q=i%6==0; r0,r1=(1.88,2.19) if q else (2.08,2.19); bar(r0*math.cos(a),Yc+r0*math.sin(a),r1*math.cos(a),Yc+r1*math.sin(a),.014 if q else .007,-.01,.003,inlay,0)
for k in range(2):
    T=ng(0,Yc,1.8,3,math.pi/2+k*math.pi)
    for i in range(3): bar(*T[i],*T[(i+1)%3],.012,-.01,.003,inlay,0)
# --- cases
def corner(x,y,w,h):
    for a in(-1,1):
        for b in(-1,1):
            X,Y=x+a*(w/2-.035),y+b*(h/2-.035)
            prism(ng(X,Y,.052,4,0),0,.052,gold,.008); prism(ng(X,Y,.022,4,0),.05,.066,gemb if False else goldd,.004)
def star(x,y,R,m):
    P=[(x+(R if i%2==0 else R*.23)*math.cos(i*math.pi/4+math.pi/2),y+(R if i%2==0 else R*.23)*math.sin(i*math.pi/4+math.pi/2)) for i in range(8)]
    ring(P,[(x+(a-x)*.8,y+(b-y)*.8) for a,b in P],.002,.012,m,0)
def zone(x,y,mon):
    w,h=.86,.685
    prism(ch(x,y,w-.05,h-.05,.05),-.02,.007,enam if mon else enamb)
    ring(ch(x,y,w,h,.06),ch(x,y,w-.062,h-.062,.045),0,.042,gold,.012)
    ring(ch(x,y,w-.066,h-.066,.043),ch(x,y,w-.082,h-.082,.04),0,.024,glow if mon else blue if False else glow,0) if mon else None
    ring(ch(x,y,w-.12,h-.12,.04),ch(x,y,w-.13,h-.13,.038),0,.010,inlay,0)
    corner(x,y,w,h)
    for sg in(-1,1): prism([(x+sg*.10,y+h/2+.012),(x,y+h/2+.035),(x-sg*.10,y+h/2+.012),(x,y+h/2-.02)][::sg],0,.055,gold,.006) if sg>0 else prism([(x-.10,y-h/2-.012),(x,y-h/2-.035),(x+.10,y-h/2-.012),(x,y-h/2+.02)],0,.055,gold,.006)
    if mon: ring(ng(x,y,.185,48),ng(x,y,.175,48),.002,.012,inlay,0); star(x,y,.165,inlay)
    else:
        for a,b in((.27,.15),(.19,.105),(.05,.03)): ring([(x-a,y),(x,y-b),(x+a,y),(x,y+b)],[(x-a+.018,y),(x,y-b+.01),(x+a-.018,y),(x,y+b-.01)],.002,.012,inlay,0)
for s in(1,-1):
    for k in(0,1):
        for c in range(5): zone(c-2,s*(mid/2+k*sy),k==0)
# zones Monstre Extra : cristal bleu
crys=mat('cristal',(.02,.09,.35),0,.08,(.04,.2,.9),.10 if LINE else 0,1)
for x in(-.856,.856):
    prism(ch(x,Yc,.62,.6,.09),-.02,.012,crys,.004); ring(ch(x,Yc,.70,.68,.11),ch(x,Yc,.625,.605,.09),0,.055,gold,.014); ring(ch(x,Yc,.62,.6,.088),ch(x,Yc,.596,.576,.085),0,.03,blue,0); corner(x,Yc,.68,.66)
    ring(ng(x,Yc,.21,6),ng(x,Yc,.195,6),.01,.02,blue,0); T=ng(x,Yc,.19,3,-math.pi/2)
    ring(T,[(x+(a-x)*.8,Yc+(b-Yc)*.8) for a,b in T],.01,.02,blue,0)
# médaillon central
prism(ng(0,Yc,.36,64),0,.03,enam); ring(ng(0,Yc,.395,64),ng(0,Yc,.335,64),0,.075,gold,.018); ring(ng(0,Yc,.33,64),ng(0,Yc,.312,64),0,.045,blue,0)
for i in range(24): a=i*math.tau/24; bar(.235*math.cos(a),Yc+.235*math.sin(a),.3*math.cos(a),Yc+.3*math.sin(a),.02,.02,.042,gold,.004)
text('V',0,Yc,.36,ivory,.05,.02)
# ligne centrale
for a,b in((-2.45,-1.24),(-.49,-.42),(.42,.49),(1.24,2.62)):
    bar(a,Yc,b,Yc,.022,0,.016,blue,0)
    for o in(-.03,.03): bar(a,Yc+o,b,Yc+o,.012,0,.026,gold,.003)
# plaque de phase
P=lambda e:[(-2.849-.5-e,Yc),(-2.849-.36-e*.7,Yc-.24-e),(-2.849+.36+e*.7,Yc-.24-e),(-2.849+.5+e,Yc),(-2.849+.36+e*.7,Yc+.24+e),(-2.849-.36-e*.7,Yc+.24+e)]
prism(P(-.02),0,.03,enam); ring(P(.02),P(-.035),0,.06,gold,.014); ring(P(-.036),P(-.052),0,.036,blue,0)
# CIM / BANI / TERRAIN
for x,y,t,e in((-2.936,1.139,'CIM.',enamv),(-2.971,.569,'BANI.',enamr),(3.046,.023,'BANI.',enamr),(3.015,-.66,'CIM.',enamv)):
    prism(ng(x,y,.26,48),0,.03,e); ring(ng(x,y,.29,48),ng(x,y,.235,48),0,.065,gold,.015); ring(ng(x,y,.215,48),ng(x,y,.207,48),0,.036,inlay,0); text(t,x,y,.125,ivory,.04)
for x,y in((-2.926,-.865),(2.941,.859)):
    prism(ng(x,y,.4,8,math.pi/8),0,.02,enam); ring(ng(x,y,.42,8,math.pi/8),ng(x,y,.36,8,math.pi/8),0,.055,gold,.014); ring(ng(x,y,.345,8,math.pi/8),ng(x,y,.33,8,math.pi/8),0,.028,glow,0); ring(ng(x,y,.29,8,math.pi/8),ng(x,y,.283,8,math.pi/8),0,.024,inlay,0); text('TERRAIN',x,y,.108,ivory,.03)
# piles
def pile(x,y,rz,fl):
    M=Matrix.Translation((x,y,0))@Matrix.Rotation(rz,4,'Z')
    objs0=set(bpy.data.objects)
    for n in range(9):
        z=.02+n*.03; dx,dy=random.uniform(-.008,.008),random.uniform(-.008,.008); prism(ch(dx,dy,.52,.74,.02),z,z+.026,paper if n%2 else goldd,0)
    z=.292; prism(ch(0,0,.52,.74,.025),z,z+.012,enamr,.003); ring(ch(0,0,.505,.725,.025),ch(0,0,.475,.695,.02),z+.01,z+.017,gold,0); ring(ch(0,0,.45,.67,.05),ch(0,0,.442,.662,.05),z+.01,z+.016,inlay,0)
    ring(ng(0,0,.17,40,0,1.25),ng(0,0,.155,40,0,1.25),z+.01,z+.018,gold,0); text('V',0,0,.19,ivory,z+.016,.003,math.pi if fl else 0)
    for o in set(bpy.data.objects)-objs0: o.matrix_world=M@o.matrix_basis
    prism(ng(x,y,.52,6),0,.012,marbl2); ring(ng(x,y,.54,6),ng(x,y,.5,6),0,.05,gold,.012)
pile(-2.983,1.86,.08,1); pile(2.96,1.7,-.1,1); pile(-2.96,-1.6,.1,0); pile(2.96,-1.6,-.08,0)
# joyaux de bordure
for x,y in((-3.74,1.0),(3.74,1.0),(-3.42,-1.75),(3.42,-1.75)): gem(x,y,.055,gemb,.05)
# --- braseros (les flammes sont animées en direct)
def lathe(x,y,prof,m,z=0,seg=40):
    bm=bmesh.new(); R=[[bm.verts.new((x+r*math.cos(i*math.tau/seg),y+r*math.sin(i*math.tau/seg),z+h)) for i in range(seg)] for r,h in prof]
    for a,b in zip(R,R[1:]):
        for i in range(seg): bm.faces.new((a[i],a[(i+1)%seg],b[(i+1)%seg],b[i])).smooth=True
    me=bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); return link(me,m)
BR=[(-3.93,2.9),(3.93,2.9),(-3.78,-.27),(3.78,-.27)]
for x,y in BR:
    lathe(x,y,[(.2,-.6),(.2,-.1),(.13,-.02),(.1,.06),(.2,.1),(.31,.2),(.36,.31),(.39,.33),(.39,.37),(.35,.38),(.32,.33),(.01,.3)],gold)
    for i in range(12): a=i*math.tau/12; bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=.028,location=(x+.385*math.cos(a),y+.385*math.sin(a),.35)); bpy.context.object.data.materials.append(goldd)
    prism(ng(x,y,.32,24),.3,.345,ember)
    for i in range(16):
        r,a=random.uniform(0,.25),random.random()*7; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=random.uniform(.05,.09),location=(x+r*math.cos(a),y+r*math.sin(a),.36)); bpy.context.object.data.materials.append(ember)
    if FIRE:
        l=bpy.data.lights.new('f','POINT'); l.energy=48; l.color=(1,.5,.17); l.shadow_soft_size=.16; o=bpy.data.objects.new('f',l); o.location=(x*.985,y,.95); sc.collection.objects.link(o)
# --- grotte : or en fusion dans la douve, roche, colonnes, cristaux
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,-.62)); o=bpy.context.object; o.scale=(16,14,1); bpy.ops.object.transform_apply(scale=True); o.data.materials.append(lava)
t1=bpy.data.textures.new('a','VORONOI'); t1.noise_scale=.7; t2=bpy.data.textures.new('b','CLOUDS'); t2.noise_scale=.35
def rocky(o,s,sub):
    m=o.modifiers.new('s','SUBSURF'); m.subdivision_type='SIMPLE'; m.levels=m.render_levels=sub
    for t,k in((t1,s),(t2,s*.5)): d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=k; d.texture_coords='GLOBAL'
    o.data.materials.append(rock)
for k in range(46):
    sg=(-1,1)[k%2]; y=random.uniform(-2.6,3.6); x=sg*(4.75+(y+2.4)*.092+random.uniform(0,.8)); r=random.uniform(.35,.8)
    if k%4==3: x=random.uniform(-5,5); y=random.uniform(4.05,4.6)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=r,location=(x,y,-.55+r*.3)); o=bpy.context.object; o.scale=(1,random.uniform(.8,1.3),random.uniform(.8,1.5)); rocky(o,r*.5,1)
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,5.0,1.5),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(18,6,1); bpy.ops.object.transform_apply(scale=True); rocky(o,.8,7)
for x,y in((-4.75,1.15),(4.75,1.15),(-4.1,-1.75),(4.1,-1.75)):
    prism(ch(x,y,.95,.95,.12),-.7,.05,marbl2,.03); ring(ch(x,y,1.0,1.0,.12),ch(x,y,.9,.9,.12),.03,.12,gold,.02)
    lathe(x,y,[(.44,.1),(.44,.2),(.38,.24),(.38,.3)],gold); lathe(x,y,[((.33 if i%2 else .36),z) for z in(.28,7) for i in(0,)],marbl2)
    for i in range(14): a=i*math.tau/14; bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=.05,depth=7,location=(x+.34*math.cos(a),y+.34*math.sin(a),3.7)); bpy.context.object.data.materials.append(goldd if i%2 else marbl2)
amber=mat('ambre',(.9,.4,.1),.0,.12,(1,.35,.05),.05 if FIRE else 0,1); viol=mat('amethyste',(.3,.1,.75),0,.1,(.3,.08,1),0,1)
for (x,y,m) in((-4.45,2.2,viol),(4.5,2.25,amber),(-4.3,.3,amber),(4.35,.35,viol),(-2.4,3.75,amber),(2.6,3.75,viol),(.1,3.8,amber),(-3.95,-.95,viol),(3.95,-1.0,amber)):
    for i in range(8):
        h=random.uniform(.25,.7); r=h*.17; o=None
        bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=r,depth=h,location=(0,0,h/2)); a=bpy.context.object; bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=r,depth=r*1.8,location=(0,0,h+r*.9)); b=bpy.context.object
        M=Matrix.Translation((x+random.uniform(-.22,.22),y+random.uniform(-.2,.2),-.45))@Matrix.Rotation(random.uniform(-.6,.6),4,'X')@Matrix.Rotation(random.uniform(-.6,.6),4,'Y')
        for q in(a,b): q.matrix_world=M@q.matrix_basis; q.data.materials.append(m)
# --- lumières
def area(loc,e,col,sz,to=(0,0,0)):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=sz; l.color=col; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=next((n for n in w.node_tree.nodes if n.type=='BACKGROUND'),None)
if bg: bg.inputs[0].default_value=(0,0,0,1)
if PASS=='base':
    area((0,-1.2,6),230,(1,.86,.68),2.6); area((0,7.5,4.6),330,(1,.76,.5),3.5,(0,.5,0)); area((-6,-3,4),110,(.42,.58,1),2.5); area((6,-3,4),110,(.42,.58,1),2.5)
if FUS:
    l=bpy.data.lights.new('f','POINT'); l.energy=150; l.color=(.55,.25,1); l.shadow_soft_size=.55; o=bpy.data.objects.new('f',l); o.location=(0,-.15,.8); sc.collection.objects.link(o)
# --- caméra identique à l'actuelle
cam=bpy.data.cameras.new('c'); cam.sensor_width=36; cam.lens=f*36/1980; cam.shift_x=-(cx-990)/1980; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=(0,-D,H); co.rotation_euler=(math.pi/2-pit,0,0)
R=sc.render; R.engine='CYCLES'; C=sc.cycles; C.device='CPU'; C.samples=SPP; C.use_denoising=True; C.use_adaptive_sampling=True; C.adaptive_threshold=.03; C.max_bounces=6; C.caustics_reflective=False; C.caustics_refractive=False; C.sample_clamp_indirect=4
R.resolution_x=int(1980*SCALE); R.resolution_y=int(1113*SCALE); sc.view_settings.view_transform='Raw'; R.image_settings.file_format='OPEN_EXR'; R.image_settings.color_depth='16'; R.use_persistent_data=False
R.filepath=f'/tmp/w/p_{PASS}.exr'; bpy.ops.render.render(write_still=True)
