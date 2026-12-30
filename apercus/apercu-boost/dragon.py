import sys; sys.argv=['x','base',sys.argv[1],sys.argv[2]]
s=open('board.py').read(); 
import re
exec(compile(s[:s.index("def ch(")] if "def ch(" in s and s.index("def ch(")>s.index("enam=") else s[:s.index("ivory=")],'m','exec'))
bpy.ops.import_scene.gltf(filepath='mod/dragon.glb')
ob=[o for o in bpy.data.objects if o.type=='MESH']; print([ (o.name,len(o.data.vertices),[round(x,2) for x in o.dimensions]) for o in ob])
for o in ob:
    if 'ragon' not in o.name: bpy.data.objects.remove(o)
d=next(o for o in bpy.data.objects if o.type=='MESH'); d.data.materials.clear()
g=metal('d',(.80,.56,.26),.20,.42,.88); d.data.materials.append(g)
for p in d.data.polygons: p.use_smooth=True
d.parent=None; bpy.context.view_layer.update()
c=[Vector(v) for v in d.bound_box]; 
M=d.matrix_world; P=[M@v for v in c]; lo=Vector([min(p[i] for p in P) for i in range(3)]); hi=Vector([max(p[i] for p in P) for i in range(3)]); k=2/max(hi-lo); ce=(lo+hi)/2
d.matrix_world=Matrix.Rotation(float(__import__('os').environ.get('RZ','0')),4,'Z')@Matrix.Scale(k,4)@Matrix.Translation(-ce)@M
def ar(p,e,col,s,t):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.color=col; l.size=s; o=bpy.data.objects.new('a',l); o.location=p; o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
ar((-2.5,-2.6,2.2),150,(1,.86,.62),1.0,(0,0,.2)); ar((2.8,1.4,1.2),260,(1,.42,.12),.8,(0,0,0)); ar((-2.6,2.2,.4),200,(.62,.32,1),.9,(0,0,0)); ar((0,-2,-2.4),30,(1,.5,.2),1.5,(0,0,0))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(n for n in nt.nodes if n.type=='BACKGROUND'); e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=image('hall.exr'); nt.links.new(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.35
cam=bpy.data.cameras.new('c'); cam.lens=70; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=(0,-5.0,.35); co.rotation_euler=(Vector((0,0,0))-co.location).to_track_quat('-Z','Y').to_euler()
R=sc.render; R.engine='CYCLES'; C=sc.cycles; C.device='CPU'; C.samples=SPP; C.use_denoising=True; R.film_transparent=True; R.resolution_x=R.resolution_y=int(1000*SCALE); sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - High Contrast' if 1 else ''; R.image_settings.file_format='PNG'; R.image_settings.color_mode='RGBA'
R.filepath='/home/claude/apercu-boost/dragon.png'; bpy.ops.render.render(write_still=True)
