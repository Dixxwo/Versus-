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
FIRE=PASS=='fire'; LINE=PASS=='line'; FUS=PASS in('fus','opp')
# --- matières
IMG={}
def image(n,data=False):
    k=(n,data)
    if k not in IMG:
        i=bpy.data.images.load(f'/home/claude/apercu-v3/tex/{n}',check_existing=False); IMG[k]=i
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
gold=metal('or',(.86,.60,.29),.20,.46); goldd=metal('bronze',(.42,.27,.13),.34,.62); inlay=metal('incruste',(.66,.44,.20),.28,.55,.3)
ivory=mat('ivoire',(.72,.60,.42),.25,.42)
enam=mat('email',(.008,.008,.010),0,.2,coat=.6)
enamb=mat('email_bleu',(.006,.012,.028),0,.2,coat=.6)
enamv=mat('email_violet',(.03,.008,.06),0,.15,coat=1)
enamr=mat('email_rouge',(.07,.012,.006),0,.15,coat=1)
paper=mat('tranche',(.50,.45,.37),0,.7)
for _m in(enam,enamb,enamv,enamr):
    c=photo(_m,'darkrock.jpg',.55,True,rnd=True); _m.node_tree.links.new(mrange(_m,c,.02,.25,.16,.42),B(_m).inputs['Roughness']); _m.node_tree.links.new(pbump(_m,c,.05,.01),B(_m).inputs['Normal'])
blue=mat('bleu',(.1,.3,1),0,.2,(.22,.46,1.),2.0 if LINE else 0)
glow=mat('lisere',(1,.6,.25),.6,.25,(1,.62,.30),.55 if LINE else 0)
gemb=mat('gemme',(.05,.25,1),0,.05,(.12,.42,1),2.5 if LINE else 0,1)
ember=mat('braise',(.02,.018,.016),0,.9); c_=photo(ember,'lava.jpg',1.5,True); ember.node_tree.links.new(pbump(ember,c_,.8,.03),B(ember).inputs['Normal'])
if FIRE:
    n=node(ember,'ShaderNodeTexNoise',Scale=9.,Detail=7.); ao=node(ember,'ShaderNodeAmbientOcclusion',Distance=.12); ao.samples=8; k=node(ember,'ShaderNodeMath',operation='MULTIPLY'); L=ember.node_tree.links; L.new(mrange(ember,n.outputs[0],.42,.72,0,9),k.inputs[0]); L.new(mrange(ember,ao.outputs['AO'],.2,.95,1,.12),k.inputs[1]); L.new(k.outputs[0],B(ember).inputs['Emission Strength']); B(ember).inputs['Emission Color'].default_value=(1,.23,.03,1)
# or en fusion : croûte sombre + veines brûlantes
lava=mat('lave',(.03,.03,.03),0,.8); L=lava.node_tree.links; c=photo(lava,'lava.jpg',.16); L.new(mulc(lava,c,(.35,.3,.28)),B(lava).inputs['Base Color']); L.new(pbump(lava,photo(lava,'lava.jpg',.16,True),.7,.06),B(lava).inputs['Normal'])
if FIRE: L.new(mulc(lava,photo(lava,'lava_emi.jpg',.16),(1,.62,.35)),B(lava).inputs['Emission Color']); B(lava).inputs['Emission Strength'].default_value=55
def stone(name,tex,tint,scale,r0,r1,bst,rnd=False,coat=0):
    m=mat(name,(.1,.1,.1),0,.4,coat=coat); L=m.node_tree.links; b=B(m); c=photo(m,tex,scale,rnd=rnd); g=photo(m,tex,scale,True,rnd)
    L.new(mulc(m,c,tint),b.inputs['Base Color']); L.new(mrange(m,g,.03,.3,r0,r1),b.inputs['Roughness']); n=node(m,'ShaderNodeTexNoise',Scale=70.,Detail=5.); L.new(pbump(m,g,bst,.03,pbump(m,n.outputs[0],bst*.12,.01)),b.inputs['Normal']); return m
marble=stone('dalle','darkrock.jpg',(1.5,1.32,1.2),.62,.13,.48,.10,True)
marbl2=stone('pierre_taillee','darkrock.jpg',(1.9,1.65,1.45),.9,.36,.75,.35)
rock=stone('roche','darkrock.jpg',(2.1,1.8,1.55),.38,.62,.95,.9)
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
FT=bpy.data.fonts.load('/home/claude/apercu-v3/cinzel.ttf')
def text(s,x,y,size,m,z,ex=.01,rz=0):
    bpy.ops.object.text_add(location=(x,y,z),rotation=(0,0,rz)); d=bpy.context.object.data; d.body=s;d.font=FT;d.align_x='CENTER';d.align_y='CENTER';d.size=size;d.extrude=ex;d.bevel_depth=size*.018;d.bevel_resolution=1;d.materials.append(m)
Yc=-.054
# --- socle sculpté : panneau central, deux ailes, corps à étages au-dessus du vide
def cc(x0,y0,x1,y1,c,e=0): x0-=e;y0-=e;x1+=e;y1+=e; return [(x0+c,y0),(x1-c,y0),(x1,y0+c),(x1,y1-c),(x1-c,y1),(x0+c,y1),(x0,y1-c),(x0,y0+c)]
def orn(e):  # contour central à redents
    a=[(-2.42,-2.2),(-1.2,-2.2),(-1.05,-2.28),(1.05,-2.28),(1.2,-2.2),(2.42,-2.2),(2.575,-2.06),(2.575,-.50),(2.30,-.38),(2.30,.27),(2.575,.39),(2.575,1.98),(2.42,2.12),(1.2,2.12),(1.05,2.2),(-1.05,2.2),(-1.2,2.12),(-2.42,2.12),(-2.575,1.98),(-2.575,.39),(-2.30,.27),(-2.30,-.38),(-2.575,-.50),(-2.575,-2.06)]
    n=len(a); o=[]
    for i in range(n):
        p,q,t=Vector(a[i-1]),Vector(a[i]),Vector(a[(i+1)%n]); d1,d2=(q-p).normalized(),(t-q).normalized(); n1,n2=Vector((d1.y,-d1.x)),Vector((d2.y,-d2.x)); m=(n1+n2).normalized(); k=e/max(.4,m.dot(n1)); o.append((q.x+m.x*k,q.y+m.y*k))
    return o
W=lambda sg,e:(cc(2.68,-2.12,3.62,2.44,.14,e) if sg>0 else cc(-3.62,-2.12,-2.68,2.44,.14,e))
def slabs(x0,x1,ys,nx):
    for i,(a,b) in enumerate(zip(ys,ys[1:])):
        for j in range(nx):
            X0,X1=x0+(x1-x0)*j/nx+.005,x0+(x1-x0)*(j+1)/nx-.005; o=prism([(X0,a+.005),(X1,a+.005),(X1,b-.005),(X0,b-.005)],-.08,0,marble,.009)
            c=Matrix.Translation(((X0+X1)/2,(a+b)/2,random.uniform(-.0015,0))); o.matrix_world=c@Matrix.Rotation(random.uniform(-.0022,.0022),4,'X')@Matrix.Rotation(random.uniform(-.0022,.0022),4,'Y')@Matrix.Translation((-(X0+X1)/2,-(a+b)/2,0))
prism(orn(0),-.4,-.03,marbl2)
slabs(-2.42,2.42,[-2.13,-1.22,-.41,.30,1.11,2.05],5)
ring(orn(.035),orn(-.035),-.4,.07,gold,.018); ring(orn(-.035),orn(-.058),-.05,.03,goldd,.008)
ring(orn(.085),orn(.05),-.4,.02,goldd,.012)
for sg in(-1,1):
    prism(W(sg,0),-.4,-.05,marbl2); a,b=(2.72,3.58) if sg>0 else (-3.58,-2.72); slabs(a,b,[-2.06,-1.2,-.41,.30,1.35,2.38],1)
    ring(W(sg,.04),W(sg,-.045),-.4,.075,gold,.018); ring(W(sg,-.045),W(sg,-.08),-.05,.03,goldd,.008)
B0=lambda e:cc(-3.70,-2.36,3.70,2.56,.34,e); prism(B0(0),-.62,-.16,marbl2,.03); ring(B0(.05),B0(-.05),-.24,-.10,gold,.02); ring(B0(.07),B0(0),-.66,-.55,goldd,.02)
B1=lambda e:cc(-3.86,-2.50,3.86,2.74,.42,e); prism(B1(0),-1.75,-.62,marbl2,.03); ring(B1(.07),B1(-.06),-.70,-.58,gold,.025); ring(B1(.05),B1(0),-1.72,-1.58,goldd,.03)
B2=lambda e:cc(-4.1,-2.95,4.1,3.0,.5,e); prism(B2(0),-3.2,-1.75,marbl2,.05); ring(B2(.08),B2(-.08),-1.84,-1.7,gold,.03)
prism(cc(-3.3,-2.4,3.3,2.4,.6),-6,-3.2,marbl2,.05)
def rivets(P,z,st,rr):
    n=len(P)
    for i in range(n):
        a,b=Vector(P[i]),Vector(P[(i+1)%n]); k=max(1,int((b-a).length/st))
        for j in range(k): p=a+(b-a)*((j+.5)/k); bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=rr,location=(p.x,p.y,z)); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(gold)
rivets(B0(-.11),-.155,.2,.03)
# façade avant : pilastres, niches émaillées, blason au dragon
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
F=Matrix.Translation((0,-2.36,0))@Matrix.Rotation(math.pi/2,4,'X'); F1=Matrix.Translation((0,-2.50,0))@Matrix.Rotation(math.pi/2,4,'X')
def on(M,fn):
    a=set(bpy.data.objects); fn(); 
    for o in set(bpy.data.objects)-a: o.matrix_world=M@o.matrix_basis
def star(x,y,R,m):
    P=[(x+(R if i%2==0 else R*.23)*math.cos(i*math.pi/4+math.pi/2),y+(R if i%2==0 else R*.23)*math.sin(i*math.pi/4+math.pi/2)) for i in range(8)]
    ring(P,[(x+(a-x)*.8,y+(b-y)*.8) for a,b in P],.002,.012,m,0)
def facade():
    for sg in(-1,1):
        for i in range(6):
            x=sg*(.78+i*.50)
            prism(ch(x,-1.12,.13,.84,.02),0,.07,marbl2,.012); prism(ch(x,-.76,.18,.09,.02),0,.10,gold,.012); prism(ch(x,-1.50,.18,.09,.02),0,.10,gold,.012); bar(x,-.84,x,-1.42,.018,.06,.082,inlay,.003)
            if i<5:
                X=x+sg*.25; prism(ch(X,-1.13,.30,.70,.07),-.02,.012,enamb); ring(ch(X,-1.13,.35,.75,.09),ch(X,-1.13,.29,.69,.07),0,.05,gold,.012); star(X,-1.13,.12,gold); ring(ng(X,-1.13,.135,32),ng(X,-1.13,.123,32),0,.03,gold,.003)
    prism(ng(0,-1.10,.47,48),0,.05,enam); ring(ng(0,-1.10,.52,64),ng(0,-1.10,.44,64),0,.12,gold,.03); ring(ng(0,-1.10,.43,64),ng(0,-1.10,.412,64),0,.07,blue,0); ring(ng(0,-1.10,.60,64),ng(0,-1.10,.53,64),0,.05,goldd,.02)

def cap():
    for i in range(-9,10):
        if abs(i)>1: x=i*.36; prism([(x-.13,-.38),(x,-.30),(x+.13,-.38),(x,-.46)],0,.03,gold,.006)
    prism(ng(0,-.34,.31,48),-.2,.05,enamr); ring(ng(0,-.34,.36,64),ng(0,-.34,.29,64),-.2,.11,gold,.025); ring(ng(0,-.34,.285,64),ng(0,-.34,.272,64),0,.07,blue,0)
    for q in(-1,1): prism([(q*.36,-.24),(q*.95,-.33),(q*.36,-.46)][::q],-.1,.08,gold,.012); gem(q*.60,-.31,.045,gemb,.09)
on(F,cap); emblem('dragon',.44,mat('or_blason',(1,.68,.30),.55,.35),.03,F@Matrix.Translation((0,-.34,.09)))
# ---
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
crys=mat('cristal',(.008,.022,.07),0,.12,(.03,.13,.6),.035 if LINE else 0,.8)
for x in(-.856,.856):
    prism(ch(x,Yc,.62,.6,.09),-.02,.012,crys,.004); ring(ch(x,Yc,.70,.68,.11),ch(x,Yc,.625,.605,.09),0,.055,gold,.014); ring(ch(x,Yc,.62,.6,.088),ch(x,Yc,.596,.576,.085),0,.03,blue,0); corner(x,Yc,.68,.66)
    ring(ng(x,Yc,.21,6),ng(x,Yc,.195,6),.01,.02,blue,0); T=ng(x,Yc,.19,3,-math.pi/2)
    ring(T,[(x+(a-x)*.8,Yc+(b-Yc)*.8) for a,b in T],.01,.02,blue,0)
# médaillon central
prism(ng(0,Yc,.36,64),0,.03,enam); ring(ng(0,Yc,.395,64),ng(0,Yc,.335,64),0,.075,gold,.018); ring(ng(0,Yc,.33,64),ng(0,Yc,.312,64),0,.045,blue,0)
for i in range(24): a=i*math.tau/24; bar(.235*math.cos(a),Yc+.235*math.sin(a),.3*math.cos(a),Yc+.3*math.sin(a),.02,.02,.042,gold,.004)
text('V',0,Yc,.36,ivory,.05,.02)
# ligne centrale
for a,b in((-2.22,-1.24),(-.49,-.42),(.42,.49),(1.24,2.22)):
    bar(a,Yc,b,Yc,.022,0,.016,blue,0)
    for o in(-.03,.03): bar(a,Yc+o,b,Yc+o,.012,0,.026,gold,.003)
_a=set(bpy.data.objects)
# plaque de phase
P=lambda e:[(-2.849-.5-e,Yc),(-2.849-.36-e*.7,Yc-.24-e),(-2.849+.36+e*.7,Yc-.24-e),(-2.849+.5+e,Yc),(-2.849+.36+e*.7,Yc+.24+e),(-2.849-.36-e*.7,Yc+.24+e)]
prism(P(-.02),0,.03,enam); ring(P(.02),P(-.035),0,.06,gold,.014); ring(P(-.036),P(-.052),0,.036,blue,0)
# CIM / BANI / TERRAIN
for x,y,t,e in((-2.936,1.139,'CIM.',enamv),(-2.971,.569,'BANI.',enamr),(3.046,.023,'BANI.',enamr),(3.015,-.66,'CIM.',enamv)):
    prism(ng(x,y,.26,48),0,.03,e); ring(ng(x,y,.29,48),ng(x,y,.235,48),0,.065,gold,.015); ring(ng(x,y,.215,48),ng(x,y,.207,48),0,.036,inlay,0); text(t,x,y,.125,ivory,.04)
for x,y in((-2.926,-.865),(2.941,.859)):
    prism(ng(x,y,.4,8,math.pi/8),0,.02,enam); ring(ng(x,y,.42,8,math.pi/8),ng(x,y,.36,8,math.pi/8),0,.055,gold,.014); ring(ng(x,y,.345,8,math.pi/8),ng(x,y,.33,8,math.pi/8),0,.028,glow,0); ring(ng(x,y,.29,8,math.pi/8),ng(x,y,.283,8,math.pi/8),0,.024,inlay,0); text('TERRAIN',x,y,.108,ivory,.03)
prism(P(.05),-.3,-.005,marbl2,.01)
for _x,_y,_r in((-2.936,1.139,.33),(-2.971,.569,.33),(3.046,.023,.33),(3.015,-.66,.33)): prism(ng(_x,_y,_r,48),-.3,-.005,marbl2,.012)
for _x,_y in((-2.926,-.865),(2.941,.859)): prism(ng(_x,_y,.46,8,math.pi/8),-.3,-.005,marbl2,.012)
bpy.context.view_layer.update()
for o in set(bpy.data.objects)-_a: o.matrix_world=Matrix.Translation((0,0,.05))@o.matrix_world
# piles
def pile(x,y,rz,fl):
    M=Matrix.Translation((x,y,0))@Matrix.Rotation(rz,4,'Z')
    objs0=set(bpy.data.objects)
    for n in range(34):
        z=.012+n*.0082; dx,dy=random.gauss(0,.005),random.gauss(0,.006); prism(ch(dx,dy,.52,.74,.02),z,z+.0068,paper,0)
    z=.292; prism(ch(0,0,.52,.74,.025),z,z+.012,enamr,.003); ring(ch(0,0,.505,.725,.025),ch(0,0,.475,.695,.02),z+.01,z+.017,gold,0); ring(ch(0,0,.45,.67,.05),ch(0,0,.442,.662,.05),z+.01,z+.016,inlay,0)
    ring(ng(0,0,.17,40,0,1.25),ng(0,0,.155,40,0,1.25),z+.01,z+.018,gold,0); text('V',0,0,.19,ivory,z+.016,.003,math.pi if fl else 0)
    for o in set(bpy.data.objects)-objs0: o.matrix_world=M@o.matrix_basis
    prism(ng(x,y,.52,6),0,.012,marbl2); ring(ng(x,y,.54,6),ng(x,y,.5,6),0,.05,gold,.012)
pile(-2.983,1.86,.08,1); pile(2.96,1.7,-.1,1); pile(-2.96,-1.6,.1,0); pile(2.96,-1.6,-.08,0)
# joyaux de bordure
for x,y in((-3.2,1.33),(3.2,1.33),(-3.2,-1.12),(3.2,-1.12)): pass
for x,y in((-2.55,2.05),(2.55,2.05),(-2.55,-2.13),(2.55,-2.13)): prism(ng(x,y,.13,6),0,.10,gold,.015); gem(x,y,.06,gemb,.12)
# --- braseros (les flammes sont animées en direct)
def lathe(x,y,prof,m,z=0,seg=40):
    bm=bmesh.new(); R=[[bm.verts.new((x+r*math.cos(i*math.tau/seg),y+r*math.sin(i*math.tau/seg),z+h)) for i in range(seg)] for r,h in prof]
    for a,b in zip(R,R[1:]):
        for i in range(seg): bm.faces.new((a[i],a[(i+1)%seg],b[(i+1)%seg],b[i])).smooth=True
    me=bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); return link(me,m)
tcoal=bpy.data.textures.new('c','VORONOI'); tcoal.noise_scale=.09
def load(f,names):
    a=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'/home/claude/apercu-v3/mod/{f}.glb'); bpy.context.view_layer.update(); out={}
    for o in set(bpy.data.objects)-a:
        if o.type=='MESH' and o.name.split('.')[0] in names:
            me=o.data.copy(); me.transform(o.matrix_world); out[o.name.split('.')[0]]=me
    for o in set(bpy.data.objects)-a: bpy.data.objects.remove(o)
    return out
def place(me,loc,sc_,rz=0,m=None):
    if m: me=me.copy(); me.materials.clear(); me.materials.append(m)
    o=bpy.data.objects.new('i',me); sc.collection.objects.link(o); o.matrix_world=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(sc_,4); return o
pot=load('coals',('CopperPot','HotCoals')); dr=load('dragon',('Dragon',))['Dragon']
zs=[v.co for v in dr.vertices]; c0=[(min(v[k] for v in zs)+max(v[k] for v in zs))/2 for k in range(3)]; zmin=min(v[2] for v in zs); dr.transform(Matrix.Translation((-c0[0],-c0[1],-zmin))); [setattr(p,'use_smooth',True) for p in dr.polygons]
for me in pot.values():
    for m in me.materials:
        b=B(m); em=b.inputs['Emission Strength']; em.default_value=5 if FIRE and me is pot['HotCoals'] else 0
        if me is pot['CopperPot']:
            me.materials.clear(); me.materials.append(gold); break
pz=min(v.co.z for v in pot['CopperPot'].vertices)
def tower(x,y,top,rad,bot=-6,m=marbl2):
    prism(ng(x,y,rad,8,math.pi/8),top-.16,top,m,.02); ring(ng(x,y,rad+.05,8,math.pi/8),ng(x,y,rad-.05,8,math.pi/8),top-.07,top+.05,gold,.018)
    prism(ng(x,y,rad*.80,8,math.pi/8),bot,top-.16,m,.02); ring(ng(x,y,rad*.9,8,math.pi/8),ng(x,y,rad*.75,8,math.pi/8),top-.34,top-.24,goldd,.02)
    for i in range(8): a=i*math.tau/8; bar(x+rad*.80*math.cos(a)*.93,y+rad*.80*math.sin(a)*.93,x+rad*.80*math.cos(a+math.tau/8)*.93,y+rad*.80*math.sin(a+math.tau/8)*.93,.04,top-1.0,top-.92,gold,.006)
BR=[(-3.93,2.9),(3.93,2.9),(-3.78,-.27),(3.78,-.27)]
for i,(x,y) in enumerate(BR):
    tower(x*(1.03 if i>1 else 1),y,.0,.50); place(pot['CopperPot'],(x,y,.02-pz*9.6),9.6,i); place(pot['HotCoals'],(x,y,.02-pz*9.6),9.6,i)
    if FIRE:
        l=bpy.data.lights.new('f','POINT'); l.energy=46; l.color=(1,.47,.16); l.shadow_soft_size=.28; o=bpy.data.objects.new('f',l); o.location=(x*.985,y,1.0); sc.collection.objects.link(o)
# --- le gouffre : lac de lave, piliers brisés, dragons gardiens, pont
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,3,-3.9)); o=bpy.context.object; o.scale=(40,34,1); bpy.ops.object.transform_apply(scale=True); o.data.materials.append(lava)
t1=bpy.data.textures.new('a','VORONOI'); t1.noise_scale=1.1; t2=bpy.data.textures.new('b','CLOUDS'); t2.noise_scale=.45
def rocky(o,s_,sub):
    m=o.modifiers.new('s','SUBSURF'); m.subdivision_type='SIMPLE'; m.levels=m.render_levels=sub
    for t,k in((t1,s_),(t2,s_*.5)): d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=k; d.texture_coords='GLOBAL'
    o.data.materials.append(rock)
for k in range(70):
    sg=(-1,1)[k%2]; y=random.uniform(-3,9); x=sg*random.uniform(5.2,9); r=random.uniform(.5,1.5)
    if k%3==0: x=random.uniform(-7,7); y=random.uniform(5.5,10)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=r,location=(x,y,-4+r*.3)); o=bpy.context.object; o.scale=(1,random.uniform(.8,1.3),random.uniform(1,2.4)); rocky(o,r*.45,1)
for loc,rot,sz in(((0,11,-1),(math.pi/2,0,0),(34,12)),((-9.5,2,-1),(math.pi/2,0,math.pi/2),(30,12)),((9.5,2,-1),(math.pi/2,0,-math.pi/2),(30,12))):
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=(*sz,1); bpy.ops.object.transform_apply(scale=True); rocky(o,1.6,7)
def column(x,y,top,rad,broken=False):
    n=20; pts=[(x+rad*(1 if i%2 else .88)*math.cos(i*math.pi/n),y+rad*(1 if i%2 else .88)*math.sin(i*math.pi/n)) for i in range(2*n)]; o=prism(pts,-6,top,marbl2)
    ring(ng(x,y,rad*1.2,32),ng(x,y,rad*.8,32),top-.55,top-.42,gold,.03)
    if broken:
        for i in range(5): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=rad*random.uniform(.5,.8),location=(x+random.uniform(-.5,.5)*rad,y+random.uniform(-.5,.5)*rad,top+random.uniform(-.1,.1))); rocky(bpy.context.object,rad*.5,1)
    else: prism(ch(x,y,rad*2.7,rad*2.7,rad*.3),top,top+.16,marbl2,.03); ring(ch(x,y,rad*2.8,rad*2.8,rad*.3),ch(x,y,rad*2.5,rad*2.5,rad*.3),top+.1,top+.22,gold,.025)
for x,y,t,rd,b in((5.3,2.7,-.9,.34,0),(5.6,.9,-1.5,.36,1),(5.2,-.9,-2.3,.34,0),(6.6,3.6,-1.2,.42,1),(6.9,1.6,-2.4,.4,0),(3.0,5.6,-1.6,.36,0),(1.2,6.4,-2.2,.36,1),(5.0,5.4,-1.2,.4,0)):
    column(x,y,t,rd,b); column(-x,y,t+random.uniform(-.3,.2),rd,not b)
for sg in(-1,1):
    tower(sg*2.15,4.15,-1.55,.80); place(dr,(sg*2.15,4.1,-1.5),.46,0 if sg>0 else math.pi*.0,gold).scale=(sg*.46,.46,.46)
    tower(sg*4.72,-1.25,-1.45,.66); place(dr,(sg*4.70,-1.25,-1.40),.38,-sg*1.15,gold).scale=(sg*.38,.38,.38)
    tower(sg*4.85,1.35,-.75,.50); place(dr,(sg*4.83,1.35,-.70),.30,-sg*.9,goldd).scale=(sg*.30,.30,.30)
# pont vers le temple
prism([(-.95,2.6),(.95,2.6),(.95,7),(-.95,7)],-.75,-.45,marbl2,.02)
for i in range(9): prism([(-.72,2.8+i*.45),(.72,2.8+i*.45),(.72,3.23+i*.45),(-.72,3.23+i*.45)],-.45,-.40,marble,.012)
for sg in(-1,1):
    bar(sg*.86,2.7,sg*.86,7,.16,-.45,-.22,marbl2,.015); bar(sg*.86,2.7,sg*.86,7,.09,-.22,-.17,gold,.012)
    for i in range(8): prism(ch(sg*.86,2.95+i*.55,.22,.22,.04),-.45,-.05,marbl2,.015); prism(ng(sg*.86,2.95+i*.55,.10,4),-.05,.05,gold,.02)
# --- lumières
def area(loc,e,col,sz,to=(0,0,0),gl=True):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=sz; l.color=col; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); o.visible_glossy=gl
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(n for n in nt.nodes if n.type=='BACKGROUND'); bg.inputs[1].default_value=0; bg.inputs[0].default_value=(0,0,0,1)
if PASS=='base':
    e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=image('hall.exr'); tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,1.2); nt.links.new(tc.outputs['Generated'],mp.inputs[0]); nt.links.new(mp.outputs[0],e.inputs[0])
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; nt.links.new(e.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(1,.86,.70,1); nt.links.new(mx.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=.15
    area((-2.6,3.2,5.2),230,(1,.80,.58),1.1,(0,-.2,0),False); area((0,-6.5,2.2),95,(1,.78,.52),2.2,(0,-2.4,-.9)); area((0,8,2),110,(.45,.62,1),4,(0,4,-2)); area((-8,2,2),190,(.45,.62,1),3,(-4.5,0,-2)); area((8,2,2),190,(.45,.62,1),3,(4.5,0,-2)); area((0,7.5,4.6),90,(1,.74,.48),3.5,(0,.5,0)); area((5,-4,4),40,(.55,.68,1),2.5)
if FIRE:
    for x,y in((-6,0),(6,0),(0,6.5)):
        l=bpy.data.lights.new('lv','AREA'); l.energy=380; l.size=5; l.color=(1,.30,.07); o=bpy.data.objects.new('lv',l); o.location=(x,y,-3.6); o.rotation_euler=(math.pi,0,0); sc.collection.objects.link(o); o.visible_camera=False; o.visible_glossy=False
if FUS:
    l=bpy.data.lights.new('f','POINT'); l.energy=150; l.color=(.55,.25,1); l.shadow_soft_size=.55; o=bpy.data.objects.new('f',l); o.location=(0,1.64 if PASS=='opp' else -.15,.8); sc.collection.objects.link(o)
# --- caméra identique à l'actuelle
cam=bpy.data.cameras.new('c'); cam.sensor_width=36; cam.lens=f*36/1980; cam.shift_x=-(cx-990)/1980; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=(0,-D,H); co.rotation_euler=(math.pi/2-pit,0,0)
sc.view_layers[0].use_pass_position=True
R=sc.render; R.engine='CYCLES'; C=sc.cycles; C.device='CPU'; C.samples=SPP; C.use_denoising=True; C.use_adaptive_sampling=True; C.adaptive_threshold=.03; C.max_bounces=6; C.caustics_reflective=False; C.caustics_refractive=False; C.sample_clamp_indirect=4
R.resolution_x=int(1980*SCALE); R.resolution_y=int(1113*SCALE); sc.view_settings.view_transform='Raw'; R.image_settings.media_type='MULTI_LAYER_IMAGE'; R.image_settings.file_format='OPEN_EXR_MULTILAYER'; R.image_settings.color_depth='16'; R.use_persistent_data=False
R.filepath=f'/home/claude/apercu-v3/p_{PASS}.exr'; bpy.ops.render.render(write_still=True)
