import re
s=open('/home/claude/apercu-v4/board.py').read(); head=s[:s.index("# ===== le trésor")]
import sys; sys.argv=['x','base','1','48']; exec(head)
def torus(M,R,r,sx=1.45,m=gold):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=48,minor_segments=16); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.scale=(sx,1,1); bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m); o.matrix_world=M; return o
MODE=__import__('os').environ['M']
if MODE=='bague':
    n=22
    for i in range(n):
        a=i*math.tau/n; torus(Matrix.Rotation(a,4,'Z')@Matrix.Translation((0,1.62,0))@Matrix.Rotation(math.pi/2*(i%2)+.25,4,'X'),.185,.055)
    ring(ng(0,0,1.40,96),ng(0,0,1.32,96),-.05,.05,gold,.02); ring(ng(0,0,1.29,96),ng(0,0,1.27,96),-.03,.03,goldd,.008)
    for i in range(12): a=i*math.tau/12; prism(ng(1.36*math.cos(a),1.36*math.sin(a),.075,4,a),0,.10,gold,.02)
    W_,H_,orth=640,640,3.75
else:
    for i in range(5): torus(Matrix.Translation(((i-2)*.36,0,0))@Matrix.Rotation(math.pi/2*(i%2)+.25,4,'X'),.185,.055)
    W_,H_,orth=420,150,2.1
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=orth; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); co.location=(0,0,8); sc.camera=co
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(n for n in nt.nodes if n.type=='BACKGROUND'); e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=image('hall.exr'); nt.links.new(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.8
l=bpy.data.lights.new('l','AREA'); l.energy=260; l.size=2; l.color=(1,.88,.7); o=bpy.data.objects.new('l',l); o.location=(-3,3,5); o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
R=sc.render; R.engine='CYCLES'; sc.cycles.samples=48; sc.cycles.use_denoising=True; R.film_transparent=True; R.resolution_x,R.resolution_y=W_,H_; R.image_settings.file_format='PNG'; R.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'; R.filepath=f'/home/claude/apercu-v4/{MODE}.png'; bpy.ops.render.render(write_still=True)
