import bpy,bmesh,math,random,json,sys
from mathutils import Matrix,Vector
PASS,SCALE,SPP=sys.argv[1],float(sys.argv[2]),int(sys.argv[3])
random.seed(11)
CAM=json.load(open('/home/claude/apercu-v4/cam.json')); f,H,D,pit,cx,sy,mid=CAM['cam']; IW,IH=CAM['W'],CAM['H']; PX=CAM['PX']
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
        i=bpy.data.images.load(f'/home/claude/apercu-v4/tex/{n}',check_existing=False); IMG[k]=i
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
blue=mat('bleu',(.05,.16,.5),0,.2,(.22,.46,1.),2.0 if LINE else 0)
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
marble=stone('dalle','darkrock.jpg',(2.35,1.36,1.10),.8,.26,.60,.26,True)
marbl2=stone('pierre_taillee','darkrock.jpg',(3.3,1.95,1.60),1.1,.42,.78,.5,True)
rock=stone('roche','darkrock.jpg',(2.9,1.72,1.40),.7,.6,.95,.95)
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
FT=bpy.data.fonts.load('/home/claude/apercu-v4/cinzel.ttf')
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
    mx=node(m,'ShaderNodeMix',data_type='RGBA'); L.new(g.outputs[0],mx.inputs[0]); L.new(src,mx.inputs[6]); mx.inputs[7].default_value=(.80,.50,.17,1); L.new(mx.outputs[2],b.inputs['Base Color'])
    L.new(mrange(m,g.outputs[0],0,1,0,.9),b.inputs['Metallic']); mr=node(m,'ShaderNodeMix'); L.new(g.outputs[0],mr.inputs[0]); L.new(rs,mr.inputs[2]); mr.inputs[3].default_value=.42; L.new(mr.outputs[0],b.inputs['Roughness']); return m
floor=dusty('sol',marble,.60); plinth=dusty('socle',marbl2,.70); wall=dusty('mur',marbl2,.66); ground=dusty('dehors',rock,.53)
sand=metal('sable_or',(.78,.50,.19),.35,.6,.8)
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
# --- relief extérieur
HILL=[(-3.75,1.55,.95,.55),(-3.4,-1.35,.85,.42),(3.55,1.75,.9,.5),(3.75,-.35,.85,.5),(3.3,-1.65,.75,.38),(-4.1,.2,.7,.45),(0,2.75,1.2,.35),(-1.4,-2.35,.9,.10),(1.4,-2.35,.9,.10)]
def hill(x,y): return -.06+sum(h_*math.exp(-((x-a)**2+(y-b)**2)/(r_*r_)) for a,b,r_,h_ in HILL)+.035*math.sin(x*5.1+y*2.3)*math.sin(y*4.7-x)
def terrain():
    bm=bmesh.new(); nx,ny=300,170; V=[[bm.verts.new((-5.4+10.8*i/nx,-2.9+6.2*j/ny,0)) for i in range(nx+1)] for j in range(ny+1)]
    for j in range(ny):
        for i in range(nx): bm.faces.new((V[j][i],V[j][i+1],V[j+1][i+1],V[j+1][i])).smooth=True
    for v_ in bm.verts:
        x,y=v_.co.x,v_.co.y; ins=abs(x)<2.52 and abs(y)<1.98; v_.co.z=-.35 if ins else hill(x,y)
    me=bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); o=link(me,ground); d=o.modifiers.new('d','DISPLACE'); d.texture=tv; d.strength=.10; d.texture_coords='GLOBAL'
terrain()
# --- cour : grandes dalles usées, joints profonds, poussière d'or
prism([(-2.6,-2.1),(2.6,-2.1),(2.6,2.1),(-2.6,2.1)],-.4,-.055,sand)
rows=[-1.99,-1.70,-1.03,-.34,.34,1.03,1.70,1.99]
for i,(a,b) in enumerate(zip(rows,rows[1:])):
    xs=[-2.5]+[(k-2.5)*PX for k in range(6)]+[2.5]
    if i in(0,3,6): xs=[-2.5,-1.93,-1.28,-.32,.32,1.28,1.93,2.5] if i==3 else [-2.5,-1.7,-.9,-.1,.8,1.6,2.5]
    for x0,x1 in zip(xs,xs[1:]):
        e=.010; o=prism(ch((x0+x1)/2,(a+b)/2,x1-x0-2*e,b-a-2*e,random.uniform(.008,.03)),-.12,-.012+random.uniform(-.008,.004),floor,.012); o.modifiers['b'].segments=2; worn(o,.012,4); o.rotation_euler=(random.uniform(-.004,.004),random.uniform(-.004,.004),0)
# --- cases : socles ronds (monstres) et hexagonaux (magies), gravés et incrustés d'or
def pm():
    worn(prism(rrect(PX*.93,sy*.93,.07),-.04,.008,plinth,.010),.006,4); ring(rrect(PX*.86,sy*.86,.06),rrect(PX*.835,sy*.835,.055),-.01,.0125,inlay,.001)
    worn(prism(ng(0,0,.262,48),-.02,.034,plinth,.010),.004,2); ring(ng(0,0,.262,48),ng(0,0,.244,48),0,.040,gold,.005); ring(ng(0,0,.205,48),ng(0,0,.198,48),0,.0385,inlay,.001)
    P_=[((.185 if i%2==0 else .046)*math.cos(i*math.pi/4+math.pi/2),(.185 if i%2==0 else .046)*math.sin(i*math.pi/4+math.pi/2)) for i in range(8)]; ring(P_,[(a*.86,b*.86) for a,b in P_],.02,.0395,inlay,.001); ring(ng(0,0,.055,24),ng(0,0,.046,24),.02,.040,inlay,.001)
    for a in(-1,1):
        for b in(-1,1): prism(ng(a*PX*.37,b*sy*.37,.034,4),0,.024,gold,.005)
def ps():
    worn(prism(rrect(PX*.93,sy*.93,.07),-.04,.006,plinth,.010),.006,4)
    worn(prism(ng(0,0,.262,6),-.02,.030,plinth,.010),.004,3); ring(ng(0,0,.262,6),ng(0,0,.242,6),0,.036,goldd,.005)
    for q in(.17,.09): ring(ng(0,0,q,6),ng(0,0,q-.008,6),.01,.0345,inlay,.001)
    for i in range(6): a=i*math.tau/6; bar(.10*math.cos(a),.10*math.sin(a),.16*math.cos(a),.16*math.sin(a),.007,.01,.0345,inlay,0)
PM,PS=group(pm),group(ps); ZL=[]
star_z=0
for s in(1,-1):
    for k in(0,1):
        for c in range(5): inst(PS if k else PM,((c-2)*PX,s*(mid/2+k*sy),0),(random.uniform(-.006,.006),random.uniform(-.006,.006),random.choice((0,math.pi)) if k else random.choice((0,math.pi/2,math.pi))))
    x,y=s*1.865,s*.719; inst(PM,(x,y,-.004),(0,0,0),.80)
# zones Monstre Extra
crys=mat('cristal',(.004,.012,.045),0,.14,(.04,.16,.8),.02 if LINE else 0,.8)
for x in(-PX,PX):
    worn(prism(ch(x,0,.60,.60,.09),-.04,.012,plinth,.012),.006,4); prism(ch(x,0,.44,.44,.07),0,.022,crys,.004); ring(ch(x,0,.50,.50,.09),ch(x,0,.44,.44,.07),0,.045,gold,.010)
    ring(ch(x,0,.435,.435,.068),ch(x,0,.418,.418,.066),0,.030,blue,0); ring(ng(x,0,.15,6),ng(x,0,.138,6),.01,.028,blue,0); T=ng(x,0,.135,3,-math.pi/2); ring(T,[(x+(a-x)*.8,b*.8) for a,b in T],.01,.028,blue,0)
# frontière entre les deux camps
for a,b in((-2.46,-.98),(-.31,-.0),(.0,.31),(.98,1.74),(2.2,2.46)): bar(a,0,b,0,.035,-.02,.026,gold,.006); bar(a,0,b,0,.010,.02,.030,glow,0)
# médaillon de phase
PH=(1.978,.0); worn(prism(ng(*PH,.27,40),-.04,.03,plinth,.012),.005,2); prism(ng(*PH,.18,48),0,.085,enamb,.004); ring(ng(*PH,.235,64),ng(*PH,.175,64),0,.105,gold,.016); ring(ng(*PH,.175,64),ng(*PH,.165,64),0,.092,blue,0)
for i in range(24): a=i*math.tau/24; gemr=prism(ng(PH[0]+.205*math.cos(a),PH[1]+.205*math.sin(a),.010,8),.09,.114,goldd,.003)
# Cimetière (puits violet) et Bannis (puits rouge)
def swirl(name,col):
    m=mat(name,(.005,.004,.006),0,.35); L=m.node_tree.links; tc=node(m,'ShaderNodeTexCoord'); w_=node(m,'ShaderNodeTexWave',Scale=5.,Distortion=9.,Detail=4.); w_.wave_type='RINGS'; w_.rings_direction='Z'; L.new(tc.outputs['Object'],w_.inputs['Vector'])
    B(m).inputs['Emission Color'].default_value=(*col,1); L.new(mrange(m,w_.outputs[1],.55,1,0,.10 if LINE else 0),B(m).inputs['Emission Strength']); return m
sv,sr=swirl('puits_v',(.42,.14,1)),swirl('puits_r',(1,.16,.10))
def well(x,y,r_,m,g_):
    worn(prism(ng(x,y,r_*1.52,8,math.pi/8),-.04,.05,plinth,.02),.008,4)
    ring(ng(x,y,r_*1.36,40),ng(x,y,r_*.98,40),0,.13,wall,.02); ring(ng(x,y,r_*1.10,48),ng(x,y,r_*.93,48),.05,.155,g_,.012); ring(ng(x,y,r_*1.42,40),ng(x,y,r_*1.33,40),0,.09,goldd,.008)
    prism(ng(x,y,r_,40),0,.075,m)
    for i in range(8): a=i*math.tau/8; prism(ng(x+r_*1.22*math.cos(a),y+r_*1.22*math.sin(a),.030,4,a),.1,.152,g_,.006)
for s in(1,-1): well(s*1.977,-s*1.043,.205,sv,gold); well(s*2.125,-s*.505,.150,sr,gold)
# --- muret de blocs ébréchés autour de la cour
def blk():
    w,h,d=random.uniform(.17,.27),random.uniform(.17,.22),random.uniform(.17,.27); o=prism(ch(0,0,w,h,.012),0,d,wall,.022); worn(o,.030,5,.9)
BL=[group(blk) for _ in range(9)]
def blocks(x0,y0,x1,y1,gap=.228,skip=()):
    L_=math.hypot(x1-x0,y1-y0); n=max(1,round(L_/gap)); a=math.atan2(y1-y0,x1-x0)
    for i in range(n):
        t=(i+.5)/n; x,y=x0+(x1-x0)*t,y0+(y1-y0)*t
        for row in range(2):
            if row and random.random()<.38: continue
            off=.20*row; inst(random.choice(BL),(x+math.sin(a)*off*(1)+random.uniform(-.015,.015),y-math.cos(a)*off+random.uniform(-.015,.015),-.05-.05*row+random.uniform(-.02,.02)+(.05 if row==0 else 0)),(random.uniform(-.05,.05),random.uniform(-.05,.05),a+random.uniform(-.09,.09)))
C=[(-1.58,-1.90),(1.58,-1.90),(2.50,-1.28),(2.50,.62),(2.42,1.20),(1.58,1.90),(-1.58,1.90),(-2.50,1.28),(-2.50,-.62),(-2.42,-1.20)]
for p,q in zip(C,C[1:]+C[:1]): blocks(*p,*q)
# couronnement d'or par endroits
for p,q in zip(C,C[1:]+C[:1]):
    L_=math.hypot(q[0]-p[0],q[1]-p[1]); ux,uy=(q[0]-p[0])/L_,(q[1]-p[1])/L_
    o=bar(p[0]-uy*-.115*-1,p[1]+ux*.115,q[0]+uy*-.115,q[1]+ux*.115,.030,-.02,.055,gold,.008)
# --- supports sculptés des Decks (inclinés vers les joueurs)
def pile_(n_,fl):
    def fn():
        for n in range(n_): z=.10+n*.0085; prism(ch(random.gauss(0,.004),random.gauss(0,.005),.44,.635,.018),z,z+.0070,paper,0)
        z=.10+n_*.0085; prism(ch(0,0,.44,.635,.02),z,z+.009,enamr,.002); ring(ch(0,0,.428,.622,.02),ch(0,0,.404,.598,.018),z+.006,z+.0125,gold,0); ring(ch(0,0,.38,.574,.04),ch(0,0,.373,.567,.04),z+.006,z+.012,inlay,0)
        ring(ng(0,0,.145,40,0,1.25),ng(0,0,.132,40,0,1.25),z+.006,z+.0135,gold,0); ring(ng(0,0,.115,40,0,1.25),ng(0,0,.111,40,0,1.25),z+.006,z+.012,inlay,0); text('V',0,0,.165,ivory,z+.012,.003)
        for i in range(16): a=i*math.tau/16; bar(.15*math.cos(a),.1875*math.sin(a),(.175 if i%2 else .20)*math.cos(a),(.219 if i%2 else .25)*math.sin(a),.007,z+.006,z+.012,inlay,0)
    return fn
def stand():
    worn(prism(ch(0,0,.70,.92,.10),-.1,.055,wall,.02),.012,4); ring(ch(0,0,.66,.88,.10),ch(0,0,.55,.77,.07),0,.098,gold,.014); prism(ch(0,0,.56,.78,.07),0,.075,enam,.004); ring(ch(0,0,.535,.755,.06),ch(0,0,.52,.74,.058),.03,.084,inlay,0)
    for a in(-1,1):
        for b in(-1,1): prism(ng(a*.29,b*.40,.055,6),0,.125,gold,.012)
ST=group(stand); DK,EX=group(pile_(40,0)),group(pile_(15,0))
for x,y,rz,me in((2.165,-1.72,.40,DK),(-2.165,-1.70,-.40,EX),(-2.03,1.80,math.pi+.40,DK),(2.05,1.78,math.pi-.40,EX)):
    inst(ST,(x,y,0),(0,0,rz))
# --- le trésor : pièces frappées, joyaux, coupes, couronnes, épées
def coin():
    prism(ng(0,0,.046,28),-.005,.005,coinm,.0015); ring(ng(0,0,.046,28),ng(0,0,.038,28),-.0075,.0075,coinm,.001)
    prism([(-.020,.018),(-.011,.018),(0,-.008),(.011,.018),(.020,.018),(.004,-.022),(-.004,-.022)][::-1],-.0068,.0068,coinm,.001)
CO=group(coin)
def slope(x,y): e=.03; return (hill(x+e,y)-hill(x-e,y))/(2*e),(hill(x,y+e)-hill(x,y-e))/(2*e)
def inside(x,y,m=0): return abs(x)<2.62+m and abs(y)<2.02+m and not (abs(x)+abs(y)*1.0>3.62+m)
GOLDH=[(-3.75,1.55,1.0),(-3.4,-1.35,.95),(3.55,1.75,1.0),(3.75,-.35,.95),(3.3,-1.65,.9),(0,2.55,1.0)]
n=0
while n<9500:
    a,b,r_=random.choice(GOLDH); x,y=random.gauss(a,r_*.55),random.gauss(b,r_*.55)
    if inside(x,y,.10) or abs(x)>4.9 or y<-2.4 or y>2.9: continue
    gx,gy=slope(x,y); inst(CO,(x,y,hill(x,y)+.055+random.uniform(0,.05)),(gy+random.gauss(0,.28),-gx+random.gauss(0,.28),random.random()*6.28),random.uniform(.85,1.1)); n+=1
for _ in range(260):  # pièces roulées jusque dans la cour
    t=random.random(); s_=random.choice((-1,1)); x=s_*random.triangular(1.9,2.44,2.4); y=random.uniform(-1.6,1.6)
    if random.random()<.45: x=random.uniform(-2.3,2.3); y=random.choice((-1,1))*random.triangular(1.62,1.86,1.82)
    if any(math.hypot(x-s*a,y+s*b)<r_ for s in(1,-1) for a,b,r_ in((1.977,1.043,.34),(2.125,.505,.26),(2.165,1.72,.56),(-2.1,1.72,.56),(-1.865,.719,.30))) or math.hypot(x-1.978,y)<.30: continue
    inst(CO,(x,y,.004+random.uniform(0,.008)),(random.gauss(0,.05),random.gauss(0,.05),random.random()*6.28))
jew=[mat('rubis',(.32,.004,.012),0,.05,coat=1),mat('saphir',(.006,.03,.30),0,.05,coat=1),mat('emeraude',(.003,.17,.06),0,.05,coat=1),mat('amethyste',(.14,.02,.32),0,.05,coat=1)]
for m in jew: B(m).inputs['Transmission Weight'].default_value=.0; B(m).inputs['IOR'].default_value=1.7
def gemf(m):
    def fn():
        bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=.05,radius2=.028,depth=.022,location=(0,0,.011)); bpy.context.object.data.materials.append(m); bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=.0,radius2=.05,depth=.045,location=(0,0,-.0225)); bpy.context.object.data.materials.append(m)
    return fn
GE=[group(gemf(m)) for m in jew]
def scatter(meshes,k,sm,sM,dz,tilt=.5):
    c=0
    while c<k:
        a,b,r_=random.choice(GOLDH); x,y=random.gauss(a,r_*.5),random.gauss(b,r_*.5)
        if inside(x,y,.18) or abs(x)>4.7 or y<-2.2 or y>2.6: continue
        gx,gy=slope(x,y); inst(random.choice(meshes),(x,y,hill(x,y)+dz),(gy+random.gauss(0,tilt),-gx+random.gauss(0,tilt),random.random()*6.28),random.uniform(sm,sM)); c+=1
scatter(GE,75,.55,1.15,.09)
def lathe(prof,m,seg=36):
    bm=bmesh.new(); R_=[[bm.verts.new((r_*math.cos(i*math.tau/seg),r_*math.sin(i*math.tau/seg),h)) for i in range(seg)] for r_,h in prof]
    for a,b in zip(R_,R_[1:]):
        for i in range(seg): bm.faces.new((a[i],a[(i+1)%seg],b[(i+1)%seg],b[i])).smooth=True
    me=bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); return link(me,m)
def cup():
    lathe([(.001,0),(.085,0),(.088,.012),(.05,.026),(.018,.05),(.016,.10),(.028,.115),(.016,.13),(.03,.15),(.085,.19),(.105,.25),(.112,.31),(.105,.31),(.095,.25),(.07,.20),(.001,.17)],gold)
    for i in range(8): a=i*math.tau/8; o=prism(ng(0,0,.013,6),0,.012,jew[i%2*2],.003); o.matrix_world=Matrix.Rotation(a,4,'Z')@Matrix.Translation((.103,0,.24))@Matrix.Rotation(math.pi/2,4,'Y')
def crown():
    o=lathe([(.13,0),(.142,0),(.142,.045),(.13,.045),(.13,0)],gold); lathe([(.146,.0),(.150,.006),(.146,.012),(.138,.012)],goldd); lathe([(.146,.034),(.150,.040),(.146,.046),(.138,.046)],goldd)
    for i in range(10):
        a=i*math.tau/10; big=i%2==0; h=.13 if big else .085; o=prism([(-.030,0),(.030,0),(.008,h*.62),(0,h),(-.008,h*.62)],-.006,.006,gold,.003); o.matrix_world=Matrix.Rotation(a,4,'Z')@Matrix.Translation((.136,0,.04))@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Rotation(math.pi/2,4,'X')
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.013,location=(.136*math.cos(a),.136*math.sin(a),.045+h)); bpy.context.object.data.materials.append(jew[0] if big else gold)
steel=metal('acier',(.62,.62,.64),.16,.4,.6)
def sword():
    prism([(-.028,.12),(.028,.12),(.024,.74),(0,.84),(-.024,.74)],-.006,.006,steel,.005); bar(0,.13,0,.70,.010,-.009,.009,goldd,.002); prism([(-.13,.085),(-.10,.125),(.10,.125),(.13,.085),(.09,.10),(-.09,.10)][::-1],-.016,.016,gold,.006); prism(ch(0,.03,.028,.13,.006),-.013,.013,mat('cuir',(.09,.02,.015),0,.6),.005); prism(ng(0,-.05,.032,12),-.016,.016,gold,.006); prism(ng(0,-.05,.016,8),-.021,.021,jew[0],.003)
CU,CR,SW=group(cup),group(crown),group(sword)
for me,x,y,rot,s_ in((CU,-3.15,1.35,(.5,.2,0),1.05),(CU,3.15,1.15,(1.4,.1,.8),1.05),(CU,-3.05,-1.55,(-1.35,0,.6),1.1),(CU,3.75,.35,(.2,.3,0),1.0),(CR,-3.55,-1.0,(.35,.2,0),1.15),(CR,3.35,1.35,(-.3,.35,.4),1.2),(CR,-3.9,1.05,(.9,.3,0),1.05),(CR,3.05,-1.45,(.3,-.3,0),1.05),
    (SW,-3.35,.85,(.12,.1,2.1),1.05),(SW,3.45,-1.0,(-.1,-.15,-2.4),1.1),(SW,-3.75,-1.75,(.1,.1,-.8),1.0),(SW,3.05,1.75,(.1,-.1,1.0),1.0)): inst(me,(x,y,hill(x,y)+.12),rot,s_)
# --- colonnes effondrées, éboulis, piliers des coins
def drum(L_,r_):
    def fn():
        k=22; pts=[(r_*(1 if i%2 else .90)*math.cos(i*math.pi/k),r_*(1 if i%2 else .90)*math.sin(i*math.pi/k)) for i in range(2*k)]; o=prism(pts,-L_/2,L_/2,wall,.006); worn(o,.022,3)
        for z in(-L_/2+.05,): ring(ng(0,0,r_*1.12,32),ng(0,0,r_*.8,32),z,z+.07,gold,.012)
    return fn
D1,D2=group(drum(.75,.19)),group(drum(.42,.19))
for me,x,y,z,rot in((D1,-3.95,.95,.35,(math.pi/2,0,.5)),(D2,-2.92,1.72,.20,(math.pi/2,.2,-.5)),(D2,2.98,-.95,.16,(math.pi/2,0,1.2)),(D1,3.2,.85,.20,(math.pi/2,0,-.35)),(D2,-2.95,-1.12,.12,(.25,.1,0))): inst(me,(x,y,z),rot)
def rk():
    r_=.16; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5,radius=r_); o=bpy.context.object; o.scale=(1,random.uniform(.65,1),random.uniform(.5,.85)); o.location=(random.random()*9,random.random()*9,0); d=o.modifiers.new('d','DISPLACE'); d.texture=tv; d.strength=.16; d.texture_coords='GLOBAL'; d=o.modifiers.new('e','DISPLACE'); d.texture=tq; d.strength=.03; d.texture_coords='GLOBAL'; o.data.materials.append(ground); rk.o=o
RK=[]
for _ in range(7):
    me=group(rk); c=[sum(v_.co[k] for v_ in me.vertices)/len(me.vertices) for k in range(3)]; me.transform(Matrix.Translation((-c[0],-c[1],-c[2]))); RK.append(me)
k=0
while k<330:
    x,y=random.uniform(-4.8,4.8),random.uniform(-2.5,2.8)
    if inside(x,y,.02): continue
    near=inside(x,y,.35); inst(random.choice(RK),(x,y,hill(x,y)+.01),(random.random()*6,random.random()*6,0),random.uniform(.18,.6) if near else random.uniform(.3,1.5)); k+=1
def pillar(x,y,top,r_):
    for i in range(9): inst(random.choice(RK),(x+random.uniform(-.35,.35)*r_*2,y+random.uniform(-.35,.35)*r_*2,top*random.uniform(.1,.95)),(random.random()*6,random.random()*6,0),r_*random.uniform(3.6,6))
for a in((-4.45,2.15,1.0,.55),(4.45,2.2,1.0,.55),(-4.2,-1.95,.9,.5),(4.25,-1.95,.9,.5),(-4.75,.7,.8,.45),(4.8,.9,.8,.45)): pillar(*a)
def load(f,names):
    a=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'/home/claude/apercu-v4/mod/{f}.glb'); bpy.context.view_layer.update(); out={}
    for o in set(bpy.data.objects)-a:
        if o.type=='MESH' and o.name.split('.')[0] in names:
            me=o.data.copy(); me.transform(o.matrix_world); out[o.name.split('.')[0]]=me
    for o in set(bpy.data.objects)-a: bpy.data.objects.remove(o)
    return out
def place(me,loc,sc_,rz=0,m=None):
    if m: me=me.copy(); me.materials.clear(); me.materials.append(m)
    o=bpy.data.objects.new('i',me); sc.collection.objects.link(o); o.matrix_world=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(sc_,4); return o

pot=load('coals',('CopperPot','HotCoals')); dr=load('dragon',('Dragon',))['Dragon']
zs=[v_.co for v_ in dr.vertices]; c0=[(min(v_[k] for v_ in zs)+max(v_[k] for v_ in zs))/2 for k in range(3)]; zmin=min(v_[2] for v_ in zs); dr.transform(Matrix.Translation((-c0[0],-c0[1],-zmin))); [setattr(p,'use_smooth',True) for p in dr.polygons]
for m in pot['HotCoals'].materials: B(m).inputs['Emission Strength'].default_value=2.6 if FIRE else 0
pot['CopperPot'].materials.clear(); pot['CopperPot'].materials.append(gold); pz=min(v_.co.z for v_ in pot['CopperPot'].vertices); dr.materials.clear(); dr.materials.append(gold)
BR=[(-2.98,1.02),(2.98,.42),(-2.95,-.78)]
for i,(x,y) in enumerate(BR):
    worn(prism(ng(x,y,.32,8,math.pi/8),-.2,.16,wall,.02),.012,3); ring(ng(x,y,.33,8,math.pi/8),ng(x,y,.27,8,math.pi/8),.1,.19,gold,.012)
    for me in pot.values(): o=place(me,(x,y,.16-pz*6.2),6.2,i)
    if FIRE: l=bpy.data.lights.new('f','POINT'); l.energy=20; l.color=(1,.47,.16); l.shadow_soft_size=.16; o=bpy.data.objects.new('f',l); o.location=(x,y,.95); sc.collection.objects.link(o)
# le dragon gardien, sur son socle, tourné vers le duel
gx_,gy_=-3.42,.12; worn(prism(ch(gx_,gy_,1.36,.86,.2),-.2,.14,wall,.03),.014,5); ring(ch(gx_,gy_,1.40,.90,.2),ch(gx_,gy_,1.26,.76,.17),.05,.18,gold,.016)
place(dr,(gx_+.02,gy_,.14),.36,math.pi+.22)
# --- lumières
def area(loc,e,col,sz,to=(0,0,0),gl=True):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=sz; l.color=col; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); o.visible_glossy=gl
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(n for n in nt.nodes if n.type=='BACKGROUND'); bg.inputs[1].default_value=0; bg.inputs[0].default_value=(0,0,0,1)
if PASS=='base':
    e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=image('hall.exr'); tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,1.2); nt.links.new(tc.outputs['Generated'],mp.inputs[0]); nt.links.new(mp.outputs[0],e.inputs[0])
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; nt.links.new(e.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(1,.86,.70,1); nt.links.new(mx.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=.30
    area((-3.4,3.6,5.0),780,(1,.86,.66),.5,(0,-.2,0),False); area((0,-6.5,2.2),95,(1,.78,.52),2.2,(0,-2.4,-.9)); area((0,8,2),110,(.45,.62,1),4,(0,4,-2)); area((-8,2,2),190,(.45,.62,1),3,(-4.5,0,-2)); area((8,2,2),190,(.45,.62,1),3,(4.5,0,-2)); area((3.5,-4,5),120,(.62,.76,1),4,(0,0,0),False); area((0,6.5,3.4),150,(1,.78,.5),3.0,(0,.3,0))
if FUS:
    l=bpy.data.lights.new('f','POINT'); l.energy=95; l.color=(.55,.25,1); l.shadow_soft_size=.55; o=bpy.data.objects.new('f',l); o.location=(0,1.139 if PASS=='opp' else -.456,.8); sc.collection.objects.link(o)
# --- caméra identique à l'actuelle
cam=bpy.data.cameras.new('c'); cam.sensor_width=36; cam.lens=f*36/IW; cam.shift_x=-(cx-IW/2)/IW; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=(0,-D,H); co.rotation_euler=(math.pi/2-pit,0,0)
sc.view_layers[0].use_pass_position=True
R=sc.render; R.engine='CYCLES'; C=sc.cycles; C.device='CPU'; C.samples=SPP; C.use_denoising=True; C.use_adaptive_sampling=True; C.adaptive_threshold=.03; C.max_bounces=6; C.caustics_reflective=False; C.caustics_refractive=False; C.sample_clamp_indirect=4
R.resolution_x=int(2172*SCALE); R.resolution_y=int(1000*SCALE); sc.view_settings.view_transform='Raw'; R.image_settings.media_type='MULTI_LAYER_IMAGE'; R.image_settings.file_format='OPEN_EXR_MULTILAYER'; R.image_settings.color_depth='16'; R.use_persistent_data=False
R.filepath=f'/home/claude/apercu-v4/p_{PASS}.exr'; bpy.ops.render.render(write_still=True)
