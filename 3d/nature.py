# Thème « Nature » : la salle abandonnée depuis des années. Lianes, lierre, herbes et fougères construits dans Blender (repère = image 1300 x 599, vue de dessus), mousse dans les joints. Usage : python3 3d/nature.py p1|p2
import bpy, sys, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as gf, map_coordinates, grey_closing
n=sys.argv[1]; D='/home/claude/versus/img/b3d/'; VER=3; rng=np.random.default_rng(5 if n=='p1' else 8); W0,H0=Image.open(D+n+'-base.webp').size; EC=1. if n=='p1' else .72
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def bruit(W,H,f,o=6,r=rng):
    yy,xx=np.mgrid[0:H,0:W]; s=np.zeros((H,W)); a=1
    for i in range(o):
        m=r.random((int(H/f)+4,int(W/f)+4)); s+=a*(map_coordinates(m,[yy/f+1,xx/f+1],order=3)-.5); f/=2; a*=.55
        if f<1.2: break
    return s
# cases à garder lisibles : (x, y, rayon)
if n=='p1':
    Z=[(x,82,37) for x in(451,550,652,753,855)]+[(x,170,42) for x in(447,550,652,755,858)]+[(946,170,32)]+[(x,386,46) for x in(431,540,650,760,870)]+[(334,386,33)]+[(x,493,44) for x in(428,539,650,763,875)]+[(544,274,44),(755,274,44),(977,274,44),(337,117,46),(306,190,35),(1012,345,36),(996,432,50)]
    PL=[[(300,60),(392,8),(905,8),(1040,100),(1072,335),(1080,470),(960,578),(330,578),(225,470),(238,300),(272,95)]]
    LI=[([(-20,120),(70,95),(150,170),(215,222),(262,232),(330,236),(420,224),(500,231),(600,226),(690,232),(742,226)],3.6,1.0),([(1320,250),(1220,262),(1130,300),(1062,318),(1000,304),(900,326),(806,334),(705,327),(600,334),(500,328),(420,336)],3.8,1.0),
        ([(1010,-15),(985,40),(1012,92),(1035,150),(1040,215),(1026,240)],3.0,1.1),([(-20,455),(60,440),(150,430),(232,452),(262,505),(330,556),(420,562),(520,556),(610,566),(700,560)],3.4,.9),([(1320,520),(1240,500),(1180,450),(1120,440),(1062,462),(1035,520),(960,556),(880,562)],3.2,.9),
        ([(395,-12),(402,30),(398,80),(400,135),(392,200),(388,240)],2.4,.9),([(255,268),(310,262),(380,282),(450,270),(492,280)],2.2,.8),([(598,272),(650,280),(702,270)],1.8,.7),([(812,276),(870,268),(925,280)],1.9,.8),([(595,330),(596,390),(592,440),(598,500),(594,560)],2.0,.55),([(150,-15),(110,60),(130,150),(60,180),(40,260),(120,320),(190,300)],2.8,.8),([(1320,60),(1240,40),(1190,120),(1120,170),(1085,240)],2.8,.9)]
    TO=[(262,330),(258,440),(372,560),(938,42),(1026,120),(925,560),(402,232),(700,330)]; FO=[(36,352),(232,18),(1148,205),(1262,415),(22,572),(1092,572),(228,392)]; POT=[(162,88),(1141,92)]
else:
    U=[(x,140,27) for x in(203,275,345,416,488)]+[(x,206,30) for x in(200,271,341,413,485)]+[(550,206,23)]+[(x,358,32) for x in(172,250,329,405,480)]+[(102,360,24)]+[(x,432,30) for x in(162,242,321,399,477)]+[(260,280,31),(406,280,31),(563,279,33),(119,170,34),(93,224,27),(574,332,26),(557,390,35)]; Z=U+[(x+636,y,r) for x,y,r in U]
    PB=[(172,86),(530,86),(622,155),(622,300),(618,470),(535,490),(122,490),(26,410),(36,280),(58,155)]; PL=[PB,[(a+636,b) for a,b in PB]]
    LI=[([(-15,190),(40,235),(95,246),(160,242),(235,247),(310,241),(380,246),(450,241)],2.8,1.),([(640,-10),(655,80),(640,160),(655,240),(700,300),(760,318),(840,314),(930,320),(1020,314),(1100,319)],3.2,1.),([(655,600),(640,520),(655,440),(620,340),(560,312),(480,320),(390,314),(300,319),(220,314)],3.,1.),([(1315,260),(1262,240),(1200,247),(1130,242),(1060,247),(975,242)],2.7,.9),([(-15,540),(80,520),(140,486),(230,482),(330,487),(420,482)],2.6,.9),([(1315,600),(1230,540),(1150,486),(1060,482),(960,487),(880,482)],2.7,.9),([(300,-12),(310,50),(306,100),(312,160)],2.,.8),([(960,-12),(945,60),(950,120),(942,170)],2.,.8),([(66,280),(130,274),(215,286)],1.6,.8),([(700,284),(770,274),(850,284)],1.6,.8),([(1090,274),(1150,284)],1.6,.8)]
    TO=[(48,330),(80,470),(150,108),(606,170),(690,330),(1236,170),(790,480),(1190,480),(520,480)]; FO=[(24,66),(425,42),(800,34),(1272,96),(36,566),(436,552),(860,570),(1225,580),(652,404)]; POT=[]
def libre(x,y,k=.9): return all((x-a)**2+(y-b)**2>(r*k)**2 for a,b,r in Z)
pm=Image.new('L',(1300,599)); [ImageDraw.Draw(pm).polygon(p,fill=255) for p in PL]; pm=np.asarray(pm)>0; dans=lambda x,y:pm[int(np.clip(y,0,598)),int(np.clip(x,0,1299))]
VV=[];FF=[];CC=[];nb=0
def ajoute(v,f,c):
    global nb
    VV.append(np.asarray(v,float)); FF.append(np.asarray(f,int)+nb); CC.append(np.broadcast_to(np.asarray(c,float),(len(v),3))); nb+=len(v)
def lisse(P,m):
    P=np.asarray(P,float); t=np.linspace(0,len(P)-1.001,m); i=t.astype(int); f=(t-i)[:,None]; g=lambda k:P[np.clip(i+k,0,len(P)-1)]; return .5*(2*g(0)+(g(1)-g(-1))*f+(2*g(-1)-5*g(0)+4*g(1)-g(2))*f**2+(3*g(0)-g(-1)-3*g(1)+g(2))*f**3)
def tige(P,r,c,k=7): # P : (m,3), y vers le bas de l'image
    P=np.asarray(P,float); m=len(P); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; u=np.cross(t,(0,0,1.)); u/=np.linalg.norm(u,axis=1,keepdims=True)+1e-9; w=np.cross(u,t); a=np.arange(k)/k*2*np.pi; r=np.broadcast_to(r,(m,)); v=P[:,None]+(u[:,None]*np.cos(a)[None,:,None]+w[:,None]*np.sin(a)[None,:,None])*r[:,None,None]
    i=np.arange(m-1)[:,None]*k+np.arange(k); j=np.arange(m-1)[:,None]*k+(np.arange(k)+1)%k; f=np.stack([i,j,j+k,i+k],-1).reshape(-1,4); q=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]]); cc=np.asarray(c)*(.75+.5*rng.random((m,k,1))); ajoute(v.reshape(-1,3),q,cc.reshape(-1,3))
LO=np.array([(0,0),(.30,-.10),(.62,.05),(.46,.34),(.66,.62),(.32,.66),(0,1.12)]); LO=np.concatenate([LO,LO[-2:0:-1]*[-1,1]])
VERT=[(.058,.100,.020),(.080,.130,.026),(.040,.075,.018),(.115,.145,.034),(.070,.098,.030)]; MORT=[(.16,.085,.030),(.20,.12,.035),(.11,.055,.025)]
def feuille(p,an,t,c,inc=None): # feuille de lierre pliée sur sa nervure
    m=len(LO); pl=.30+.25*rng.random(); v=np.c_[LO*t,np.abs(LO[:,0])*t*pl-.16*t*LO[:,1]**2]; mid=np.array([(0,.3*t,0),(0,.7*t,-.05*t)]); v=np.r_[v,mid]; a,b=(rng.normal()*.35,rng.normal()*.35) if inc is None else inc; ca,sa,cb,sb=np.cos(a),np.sin(a),np.cos(b),np.sin(b); v=v@np.array([[cb,0,-sb],[0,1,0],[sb,0,cb]])@np.array([[1,0,0],[0,ca,sa],[0,-sa,ca]]); c0,s0=np.cos(an),np.sin(an); v=v@np.array([[c0,s0,0],[-s0,c0,0],[0,0,1]])+p
    f=[(i,(i+1)%m,m if (min(i,(i+1)%m)<3 or i>m-4) else m+1) for i in range(m)]+[(3,m,m+1),(m-3,m+1,m)]; cc=np.tile(np.array(c)*(.7+.6*rng.random()),(m+2,1)); cc[m:]*=1.7; ajoute(v,f,cc)
def brin(p,h,c,pen): # herbe
    a=rng.random()*6.28; m=6; t=np.linspace(0,1,m); d=np.array([np.cos(a),np.sin(a)]); q=np.c_[p[0]+d[0]*pen*h*t**2,p[1]+d[1]*pen*h*t**2-h*.45*t,h*(t-.35*t**2*pen)+p[2]]; w=np.array([-d[1],d[0],0])*(.055*h*(1-t)**.7+.05)[:,None]; v=np.concatenate([q-w,q+w]); f=[(i,i+1,m+i+1) for i in range(m-1)]+[(i,m+i+1,m+i) for i in range(m-1)]; ajoute(v,f,np.asarray(c)*np.tile(.45+.8*t,2)[:,None])
def touffe(x,y,h,nbr,z=0):
    c=VERT[rng.integers(5)]; sec=rng.random()<.42
    for _ in range(nbr): brin((x+rng.normal()*h*.16,y+rng.normal()*h*.10,z),h*(.5+.7*rng.random()),MORT[1] if sec and rng.random()<.5 else c,.4+rng.random()*.9)
def fougere(x,y,L,nbf):
    a0=rng.random()*6.28
    for k in range(nbf):
        a=a0+(k/nbf-.5)*4.3+rng.normal()*.28; l=L*(.42+.85*rng.random()); cr=rng.normal()*.5; t=np.linspace(0,1,16); d=np.array([np.cos(a),np.sin(a)]); P=np.c_[x+(d[0]*t-d[1]*cr*t*t*.5)*l,y+(d[1]*t+d[0]*cr*t*t*.5)*l*.85,l*.75*np.sin(t*2.3)*.6+1]; tige(P,.8*EC*(1-.8*t)+.15,(.07,.10,.03),4); c=np.array(MORT[1] if rng.random()<.16 else VERT[rng.integers(5)])*(.7+.6*rng.random())
        for i in range(2,16):
            for s in(-1,1): q=l*.30*np.sin(np.pi*min(1,(i+1)/16))**.8*(1-.3*t[i])+.8; an=a+cr*t[i]+s*(1.05+rng.normal()*.10); e=np.array([np.cos(an),np.sin(an)*.9,-.25])*q; w=np.array([d[0],d[1]*.85,0])*l*.026; b=P[i]; ajoute([b-w,b+w,b+e*.55+w*1.1,b+e,b+e*.5-w*.8],[(0,1,2),(0,2,4),(4,2,3)],c*(.7+.5*t[i]))
def fleur(x,y,z,t): 
    c=[(.75,.72,.62),(.62,.42,.70)][rng.integers(2)]; a0=rng.random()*6
    for k in range(5): a=a0+k*1.2566; d=np.array([np.cos(a),np.sin(a),.25]); w=np.array([-d[1],d[0],0])*t*.34; p=np.array([x,y,z]); ajoute([p,p+d*t*.6-w,p+d*t*.6+w,p+d*t],[(0,1,2),(1,3,2)],c)
# lianes : deux brins torsadés, rejets et feuilles
for P,r,dens in LI:
    r*=EC**.6; L=np.hypot(*np.diff(np.array(P),axis=0).T).sum(); m=int(L/3); C=lisse(P,m); s=np.arange(m)*3.; w1=rng.random()*9; C=C+np.c_[np.sin(s/31+w1)*3.2,np.sin(s/23+w1*2)*3.4]*EC; z=r*1.1+np.abs(np.sin(s/47+w1))*5*EC; ta=r*(1-.62*s/L); bois=np.array((.085,.058,.032)) if r>2.4 else np.array((.080,.075,.032)); tige(np.c_[C,z],ta,bois)
    if r>2.4: tige(np.c_[C+np.c_[np.sin(s/11),np.cos(s/11)]*(ta*1.25)[:,None],z+np.sin(s/11+1.5)*ta*1.1],ta*.45,bois*1.25,5)
    pas=np.where(np.arange(m)%2==0)[0]; amas=ss(-.15,.30,np.interp(s,np.arange(0,L+60,30),rng.random(len(np.arange(0,L+60,30)))-.45))
    for i in pas:
        if rng.random()<dens*(.10+.55*amas[i]):
            a=rng.random()*6.28; o=(3+rng.random()*8)*EC; p=np.array([C[i,0]+np.cos(a)*o,C[i,1]+np.sin(a)*o,z[i]+1+rng.random()*4])
            if libre(p[0],p[1],.95): feuille(p,a-1.57,(6.5+rng.random()*7)*EC,VERT[rng.integers(5)] if rng.random()<.93 else MORT[rng.integers(3)])
    for _ in range(int(L/75*dens)): # rejets fins
        i=rng.integers(m//10,m); a=rng.random()*6.28; q=[C[i]]; 
        for k in range(rng.integers(8,20)): a+=rng.normal()*.33; q.append(q[-1]+np.array([np.cos(a),np.sin(a)])*3.6*EC)
        q=np.array(q); ok=[libre(*b) for b in q]; e=ok.index(False) if False in ok else len(q)
        if e<5: continue
        q=q[:e]; tige(np.c_[q,np.linspace(z[i],1,e)],np.linspace(.95,.3,e)*EC,(.07,.085,.03),5)
        for j in range(2,e):
            if rng.random()<.62: b=rng.random()*6.28; feuille(np.array([*q[j],2+rng.random()*2]),b,(4+rng.random()*5)*EC,VERT[rng.integers(5)])
for x,y in TO: touffe(x,y,17*EC,16)
for x,y in FO: fougere(x+rng.normal()*4,y+rng.normal()*4,(34+rng.random()*20)*EC,rng.integers(6,10))
for x,y in POT: [touffe(x+rng.normal()*9,y+rng.normal()*6,30,16,12) for _ in range(6)]; fougere(x,y,34,8); [fleur(x+rng.normal()*15,y+rng.normal()*11-6,34,5) for _ in range(6)]
im=np.asarray(Image.open(D+n+'-fixe2.webp').convert('RGB').resize((1300,599)),float)/255; g=im.mean(-1); gap=gf(grey_closing(g,size=(17,17))-g,1.); am=bruit(1300,599,140,3); k=0
for _ in range(9000): # herbes entre les pavés, par taches
    x,y=rng.integers(4,1296),rng.integers(4,595)
    if dans(x,y) or gap[y,x]<.07 or am[y,x]<.02: continue
    touffe(x,y,(9+rng.random()*13)*EC,rng.integers(5,11)); k+=1
    if rng.random()<.05: fleur(x,y-5,14*EC,3.6*EC)
    if k>(330 if n=='p1' else 420): break
for _ in range(46): # feuilles mortes
    x,y=rng.random()*1300,rng.random()*599
    if libre(x,y,1.): feuille(np.array([x,y,1.2]),rng.random()*6.28,(5+rng.random()*5)*EC,MORT[rng.integers(3)])
V=np.concatenate(VV); F=np.concatenate(FF); C=np.concatenate(CC); V=np.c_[V[:,0]-650,299.5-V[:,1],V[:,2]]/100; print(n,'sommets',len(V),'triangles',len(F))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; me=bpy.data.meshes.new('v'); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype('f4').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(len(F))*3); me.update(); me.validate(); me.shade_smooth()
a=me.color_attributes.new('C','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[C,np.ones(len(C))].astype('f4').ravel()); S.collection.objects.link(bpy.data.objects.new('v',me)); M=bpy.data.materials.new('m'); M.use_nodes=True; t=M.node_tree; b=t.nodes['Principled BSDF']; N=t.nodes.new; K=t.links.new; at=N('ShaderNodeAttribute'); at.attribute_name='C'; ns=N('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=9; ns.inputs['Detail'].default_value=6; tc=N('ShaderNodeTexCoord'); K(tc.outputs['Object'],ns.inputs[0]); mr=N('ShaderNodeMapRange'); K(ns.outputs[0],mr.inputs[0]); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=.6; mr.inputs[4].default_value=1.35; mu=N('ShaderNodeVectorMath'); mu.operation='SCALE'; K(at.outputs[0],mu.inputs[0]); K(mr.outputs[0],mu.inputs['Scale']); K(mu.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.55
tr=N('ShaderNodeBsdfTranslucent'); K(mu.outputs[0],tr.inputs[0]); mx=N('ShaderNodeMixShader'); mx.inputs[0].default_value=.28; K(b.outputs[0],mx.inputs[1]); K(tr.outputs[0],mx.inputs[2]); K(mx.outputs[0],t.nodes['Material Output'].inputs[0]); me.materials.append(M)
bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.is_shadow_catcher=True
su=bpy.data.lights.new('s','SUN'); su.energy=3.6; su.color=(1,.93,.78); su.angle=.07; so=bpy.data.objects.new('s',su); so.rotation_euler=(-.62,-.62,0); S.collection.objects.link(so); w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.47,.47,.38,1)
ca=bpy.data.cameras.new('c'); ca.type='ORTHO'; ca.ortho_scale=13; co=bpy.data.objects.new('c',ca); co.location=(0,0,20); S.collection.objects.link(co); S.camera=co; S.render.engine='CYCLES'; S.cycles.samples=40; S.cycles.use_denoising=True; S.render.film_transparent=True; S.render.resolution_x=W0; S.render.resolution_y=H0; S.view_settings.view_transform='Raw'; S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_mode='RGBA'; S.render.filepath='/tmp/w/nat.exr'; bpy.ops.render.render(write_still=True)
R=np.array(bpy.data.images.load('/tmp/w/nat.exr').pixels[:],float).reshape(H0,W0,4)[::-1]; rgb,al=np.clip(R[...,:3],0,None),np.clip(R[...,3:],0,1); plante=np.clip(rgb.max(-1)/(.02+.0*al[...,0]),0,1) # 1 = plante, 0 = simple ombre
np.savez_compressed(f'/tmp/w/nat-{n}.npz',rgb=rgb.astype('f4'),al=al.astype('f4'))
# mousse : dans les joints et par plaques, surtout hors des cases
rs=lambda m:np.asarray(Image.fromarray(np.float32(m)).resize((W0,H0),Image.BICUBIC),float); q=W0/1300; yy,xx=np.mgrid[0:H0,0:W0]; zo=np.zeros((H0,W0))
for a_,b_,r in Z: zo=np.maximum(zo,ss(r*1.08,r*.9,np.hypot(xx/q-a_,yy/q-b_)))
pmf=rs(gf(pm.astype(float),3)); gp=rs(ss(.035,.12,gap)); pt=bruit(W0,H0,110*q,6); fin=bruit(W0,H0,5*q,4); gr=bruit(W0,H0,1.6*q+1,2)
rl=np.asarray(Image.open(D+n+'-relief.webp').convert('RGB').resize((1300,599)),float)[...,2]/255; me=rs(gf(rl,1.2)); obj=ss(.03,.16,rs(gf(rl,9)))
carre=np.zeros((H0,W0))
for a_,b_,r in Z: carre=np.maximum(carre,ss(r*1.22,r*1.05,np.maximum(np.abs(xx/q-a_),np.abs(yy/q-b_))))
# mousse : fine dans les joints ; plaques rares, posées sur la pierre, jamais sur l'or ni sur les cases
mo=gp*ss(-.10,.25,pt)*(1-.45*pmf)+ss(.20,.50,pt+fin*.35)*(.80-.62*pmf); mo=np.clip(mo,0,1)*(1-np.maximum(zo,carre*.93))*(1-.9*np.clip(me*1.6,0,1))*(1-.75*obj*(1-pmf)); mo=ss(.16,.85,mo+(fin*.55+gr*.30)*(mo>.04))
te=ss(-.30,.35,bruit(W0,H0,60*q,4)); mc=(np.array([.060,.088,.022])*(1-te[...,None])+np.array([.115,.128,.034])*te[...,None])*(.70+1.0*np.clip(gr+.30+fin*.5,0,1.2))[...,None]
def compose(lin,k=1.): # lin : décor en lumière linéaire
    lum=lin.mean(-1,keepdims=True); m=mo[...,None]*.84; lin=lin*(1-.18*ss(-.2,.3,pt)[...,None]*(1-pmf[...,None]*.5)); lin=lin*(1-m)+mc*k*(.42+2.6*np.clip(lum/k,0,.4))*m; return lin*(1-al)+rgb*k*1.15
a0=np.asarray(Image.open(D+n+'-base.webp').convert('RGB'),float)/255; o=compose(a0**2.4*4*1.30*np.array([.97,1.03,.96])); sv=lambda a,f,ql=90:Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).save(D+f'{n}-{f}-{VER}.webp',quality=ql,method=6); sv(np.clip(o/4,0,1)**(1/2.4),'base-nature')
r1=lambda m,p:np.asarray(Image.fromarray(np.float32(m)).resize(p,Image.BICUBIC),float)[...,None]; couv=np.clip(np.maximum(plante*al[...,0],mo),0,1)
for f in('lignes','relief'): a1=np.asarray(Image.open(D+f'{n}-{f}.webp').convert('RGB'),float)/255; c=r1(couv,(a1.shape[1],a1.shape[0])); sv(a1*(1-c)+(np.array([.5,.5,0])*c if f=='relief' else 0),f+'-nature')
sv(np.stack([gf(plante*al[...,0],2.2*q),pmf,mo],-1)[::2,::2],'nature',86)
fx=np.asarray(Image.open(D+n+'-fixe2.webp').convert('RGB').resize((W0,H0)),float)/255; z=compose(fx**2.2*1.15,.9); z=np.clip(z*(2.51*z+.03)/(z*(2.43*z+.59)+.14),0,1)**(1/2.2); Image.fromarray((z*255).astype('u1')).resize((1694,780),Image.LANCZOS).save(D+f'{n}-nature-fixe-{VER}.webp',quality=84,method=6)
