# Matières des pièces dures : dépliage, matières procédurales, cuisson dans l'atlas. Puis occultation par sommet et export de la géométrie
import bpy, sys, numpy as np, math
bpy.ops.wm.read_factory_settings(use_empty=True)
from corps import *
import pieces, textures
from PIL import Image
D='/home/claude/sorcier/'; W,H=textures.PL['dur'][2:]
L=pieces.construire(); S=bpy.context.scene
def noeuds(nom):
    m=bpy.data.materials.new(nom); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial'); return m,t,o
class G:
    def __init__(s,t): s.t=t; s.tc=t.nodes.new('ShaderNodeTexCoord').outputs['Object']
    def n(s,typ,**k):
        q=s.t.nodes.new('ShaderNode'+typ)
        for a,b in k.items(): setattr(q,a,b)
        return q
    def l(s,a,b): s.t.links.new(a,b)
    def bruit(s,e,d=6,r=.6,dist=0.):
        q=s.n('TexNoise'); s.l(s.tc,q.inputs['Vector']); q.inputs['Scale'].default_value=e; q.inputs['Detail'].default_value=d; q.inputs['Roughness'].default_value=r; q.inputs['Distortion'].default_value=dist; return q.outputs[0]
    def rampe(s,x,a,b,c=0.,d=1.):
        q=s.n('MapRange',clamp=True); q.interpolation_type='SMOOTHSTEP'; s.l(x,q.inputs[0]); q.inputs[1].default_value=a; q.inputs[2].default_value=b; q.inputs[3].default_value=c; q.inputs[4].default_value=d; return q.outputs[0]
    def m(s,op,a,b):
        q=s.n('Math',operation=op)
        for i,v in enumerate((a,b)): (s.l(v,q.inputs[i]) if hasattr(v,'links') else setattr(q.inputs[i],'default_value',v))
        return q.outputs[0]
    def mix(s,f,a,b):
        q=s.n('Mix',data_type='RGBA'); s.l(f,q.inputs[0]) if hasattr(f,'links') else setattr(q.inputs[0],'default_value',f)
        for i,v in ((6,a),(7,b)): (s.l(v,q.inputs[i]) if hasattr(v,'links') else setattr(q.inputs[i],'default_value',(*v,1)))
        return q.outputs[2]
    def arete(s,d): # arêtes vives
        q=s.n('AmbientOcclusion',inside=True,samples=4); q.inputs['Distance'].default_value=d; return s.rampe(q.outputs['AO'],.99,.55)
    def creux(s,d): q=s.n('AmbientOcclusion',samples=4); q.inputs['Distance'].default_value=d; return q.outputs['AO']
    def veines(s,e,l):
        p=s.n('TexNoise'); s.l(s.tc,p.inputs['Vector']); p.inputs['Scale'].default_value=e*1.6; p.inputs['Detail'].default_value=4; v=s.n('VectorMath',operation='SCALE'); s.l(p.outputs['Color'] if 'Color' in p.outputs else p.outputs[1],v.inputs[0]); v.inputs['Scale'].default_value=.55/e; a=s.n('VectorMath',operation='ADD'); s.l(s.tc,a.inputs[0]); s.l(v.outputs[0],a.inputs[1])
        q=s.n('TexVoronoi',feature='DISTANCE_TO_EDGE'); s.l(a.outputs[0],q.inputs['Vector']); q.inputs['Scale'].default_value=e; g=s.rampe(q.outputs['Distance'],l,l*.35); return s.m('MULTIPLY',g,s.rampe(s.bruit(e*.9,3),.44,.56))
OR=(1.0,.55,.17)
def mat(k):
    m,t,o=noeuds(k); g=G(t); em=0.
    if k in('obsi','veine','masque'):
        e=dict(obsi=16,veine=13,masque=17)[k]; ve=g.veines(e,dict(obsi=.030,veine=.075,masque=.034)[k]); ar=g.arete(.006); n=g.bruit(38,8); c=g.mix(n,(.007,.007,.013),(.032,.027,.050)); c=g.mix(g.m('MULTIPLY',ar,.35),c,(.16,.13,.17)); c=g.mix(ve,c,(1.0,.52,.15)); r=g.m('ADD',g.rampe(g.bruit(60,6),.35,.7,.10,.30),g.m('MULTIPLY',ve,.12)); me=ve; h=g.m('ADD',g.m('MULTIPLY',g.bruit(22,3,.45,1.2),.55),g.m('MULTIPLY',ve,.35)); h=g.m('ADD',h,g.m('MULTIPLY',g.bruit(130,5),.12)); f=.0022 if k!='masque' else .0008; em=g.m('MULTIPLY',ve,.45 if k=='veine' else .0)
    elif k=='or':
        cr=g.creux(.012); n=g.bruit(90,7); c=g.mix(g.rampe(cr,.35,.95),(.16,.065,.018),OR); c=g.mix(g.rampe(n,.5,.72,0,.45),c,(.50,.22,.055)); r=g.rampe(g.bruit(140,6),.3,.75,.20,.48); me=g.rampe(cr,.0,.4,.75,1); h=g.m('ADD',g.m('MULTIPLY',g.bruit(75,3),.5),g.m('MULTIPLY',g.bruit(300,4),.2)); f=.0009
    elif k=='noir':
        n=g.bruit(45,8); ar=g.arete(.008); c=g.mix(n,(.012,.009,.009),(.042,.028,.024)); c=g.mix(g.m('MULTIPLY',ar,.5),c,(.10,.06,.04)); r=g.rampe(n,.3,.7,.45,.72); me=0.; q=g.n('TexVoronoi'); g.l(g.tc,q.inputs['Vector']); q.inputs['Scale'].default_value=170; h=g.m('ADD',q.outputs['Distance'],n); f=.0012
    else: # lueur : cristal d'ambre
        n=g.bruit(30,6,.6,1.); c=g.mix(n,(1.,.20,.02),(1.,.62,.16)); r=.12; me=0.; h=n; f=.0006; em=g.rampe(n,.25,.75,.62,1.)
    b=g.n('Bump'); b.inputs['Distance'].default_value=f*6; b.inputs['Strength'].default_value=1.; g.l(h,b.inputs['Height']); return dict(m=m,t=t,o=o,g=g,c=c,r=r,me=me,em=em,b=b.outputs[0])
MT={k:mat(k) for k in('obsi','veine','masque','or','noir','lueur')}
for o,_,k in L: o.data.materials.clear(); o.data.materials.append(MT[k]['m'])
# dépliage : plus de pixels pour le visage et les pièces en vue
bpy.ops.object.select_all(action='DESELECT')
for o,_,_ in L: o.select_set(True); o.data.uv_layers.new(name='u')
bpy.context.view_layer.objects.active=L[0][0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.0,correct_aspect=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
PO=dict(masque=3.2,masque_b=2.2,oeil=2.2,sourcil=2.4,larme=2.,front=2.4,gemme_front=2.4,med=1.8,med2=1.8,med3=1.8,broche=1.8,broche2=1.8,chaine=.35,crane=.35,buste=.5,bras=.4,lune=1.4,baton=.8,crist=1.2)
asp=W/H
for o,_,_ in L:
    k=PO.get(o.name.split('.')[0],1.); u=o.data.uv_layers['u'].data; a=np.empty(len(u)*2,'f4'); u.foreach_get('uv',a); a=a.reshape(-1,2)*k; a[:,0]/=1; a[:,1]*=asp; u.foreach_set('uv',a.ravel())
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=False,margin=.0022,margin_method='ADD',shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
A=np.concatenate([(lambda u:(lambda a:(u.foreach_get('uv',a),a)[1])(np.empty(len(u)*2,'f4')).reshape(-1,2))(o.data.uv_layers['u'].data) for o,_,_ in L]); print('uv',A.min(0),A.max(0))
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.render.bake.margin=6; S.render.bake.use_selected_to_active=False
# une copie fusionnée : un seul objet à cuire
cp=[]
for o,_,_ in L: c=o.copy(); c.data=o.data.copy(); S.collection.objects.link(c); cp.append(c); o.hide_render=True; o.select_set(False)
for c in cp: c.select_set(True)
bpy.context.view_layer.objects.active=cp[0]; bpy.ops.object.join(); print('fusion',len(cp),flush=True)
def cuire(quoi,smp):
    im=bpy.data.images.new(quoi,W,H,float_buffer=True); im.colorspace_settings.name='Non-Color'
    for d in MT.values():
        t=d['t']; n=t.nodes.new('ShaderNodeTexImage'); n.image=im; t.nodes.active=n
        if quoi=='N': q=t.nodes.new('ShaderNodeBsdfDiffuse'); t.links.new(d['b'],q.inputs['Normal'])
        else:
            q=t.nodes.new('ShaderNodeEmission'); v=d[quoi]
            if hasattr(v,'links'): t.links.new(v,q.inputs['Color'])
            else: q.inputs['Color'].default_value=(v,v,v,1)
        t.links.new(q.outputs[0],d['o'].inputs['Surface'])
    S.cycles.samples=smp; bpy.ops.object.bake(type='NORMAL' if quoi=='N' else 'EMIT'); a=np.array(im.pixels[:],'f4').reshape(H,W,4)[::-1,:,:3]; print('cuit',quoi,a.mean((0,1)),flush=True); return a
B={k:cuire(k,n) for k,n in(('c',12),('r',4),('me',6),('em',4),('N',8))}
np.savez(D+'dur.npz',**B)
# géométrie : sommets uniques (position, normale, uv, os)
os_l=sorted({o for _,o,_ in L}); V_=[];I=[];K=[];base_=0
for o,osn,_ in L:
    me=o.data; me.calc_loop_triangles(); n=len(me.loops); co=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); vi=np.empty(n,int); me.loops.foreach_get('vertex_index',vi); nn=np.empty(n*3,'f4'); me.corner_normals.foreach_get('vector',nn); nn=nn.reshape(-1,3); uv=np.empty(n*2,'f4'); me.uv_layers['u'].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); tr=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('loops',tr)
    q=np.concatenate([co[vi],nn,uv],1); _,ix,inv=np.unique(np.round(np.concatenate([co[vi]*1e5,nn*200,uv*8192],1)),axis=0,return_index=True,return_inverse=True); V_.append(q[ix]); I.append(inv.reshape(-1)[tr]+base_); K.append(np.full(len(ix),os_l.index(osn))); base_+=len(ix)
np.savez(D+'geo.npz',v=np.concatenate(V_).astype('f4'),i=np.concatenate(I),k=np.concatenate(K),os=np.array(os_l)); print('sommets',base_,'triangles',sum(len(i) for i in I)//3)
