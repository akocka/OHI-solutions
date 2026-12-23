import bpy,sys,math,time,json
from mathutils import Vector
G=float
def hexc(h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)];return tuple((x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4) for x in c)+(1,)
def mat(name,col,rough=.8,noise=0,scale=6,metal=0,bump=0,wood=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF'];b.inputs['Base Color'].default_value=hexc(col);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if noise or bump or wood:
        tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');l.new(tc.outputs['Object'],mp.inputs[0]);t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=scale;t.inputs['Detail'].default_value=9;t.inputs['Roughness'].default_value=.62;l.new(mp.outputs[0],t.inputs['Vector'])
        if wood: mp.inputs['Scale'].default_value=(.35,7,7)
        r=n.new('ShaderNodeValToRGB');c=hexc(col);k=noise;r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.7;r.color_ramp.elements[0].color=tuple(max(0,x*(1-k)) for x in c[:3])+(1,);r.color_ramp.elements[1].color=tuple(min(1,x*(1+k)) for x in c[:3])+(1,);l.new(t.outputs[0],r.inputs[0]);l.new(r.outputs[0],b.inputs['Base Color'])
        if bump:
            bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.02;l.new(t.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],b.inputs['Normal'])
    return m
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.use_denoising=True;s.cycles.denoiser='OPENIMAGEDENOISE';s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.07;s.view_settings.view_transform='AgX';s.cycles.max_bounces=8;s.cycles.caustics_refractive=True
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;return s
def world(col,st):
    b=bpy.context.scene.world.node_tree.nodes['Background'];b.inputs[0].default_value=hexc(col);b.inputs[1].default_value=st
def load(n,loc=(0,0,0),rot=0,sc=1,variant=None,hide=()):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'glb/{n}.glb');new=[o for o in bpy.data.objects if o not in before]
    e=bpy.data.objects.new('g_'+n,None);bpy.context.scene.collection.objects.link(e)
    for o in new:
        if o.parent is None:o.parent=e
        if o.type in('LIGHT','CAMERA'):o.hide_render=True
        if o.animation_data:o.animation_data_clear()
    if variant:
        for o in new:
            if o.type=='MESH':
                for sl in o.material_slots:
                    if sl.material and sl.material.name.startswith(variant[0]):sl.material=[m for m in bpy.data.materials if m.name.startswith(variant[1])][0]
    e.location=loc;e.rotation_euler=(0,0,math.radians(rot));e.scale=(sc,)*3;return e
def plane(size,loc,rot,m,name='p'):
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc,rotation=[math.radians(a) for a in rot]);o=bpy.context.object;o.scale=(size[0],size[1],1);o.data.materials.append(m);o.name=name;return o
def box(size,loc,m,bev=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=size;bpy.ops.object.transform_apply(scale=True,location=False,rotation=False);o.data.materials.append(m)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4;bpy.ops.object.shade_smooth()
    return o
def area(loc,to,size,power,col='#ffffff',sy=None):
    d=bpy.data.lights.new('a','AREA');d.shape='RECTANGLE';d.size=size;d.size_y=sy or size;d.energy=power;d.color=hexc(col)[:3];o=bpy.data.objects.new('a',d);bpy.context.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def sun(frm,to,power,col='#FFE3BF',ang=1.2):
    d=bpy.data.lights.new('s','SUN');d.energy=power;d.angle=math.radians(ang);d.color=hexc(col)[:3];o=bpy.data.objects.new('s',d);bpy.context.scene.collection.objects.link(o);o.rotation_euler=(Vector(to)-Vector(frm)).to_track_quat('-Z','Y').to_euler()
def shoot(path,frm,to,lens,res,samples=70,f=None,focus=None,exposure=0,look='AgX - Medium High Contrast'):
    s=bpy.context.scene;c=bpy.data.cameras.new('c');c.lens=lens;c.clip_start=.001;o=bpy.data.objects.new('c',c);s.collection.objects.link(o);o.location=frm;o.rotation_euler=(Vector(to)-Vector(frm)).to_track_quat('-Z','Y').to_euler()
    if f:c.dof.use_dof=True;c.dof.aperture_fstop=f;c.dof.focus_distance=(Vector(focus or to)-Vector(frm)).length
    s.camera=o;s.render.resolution_x,s.render.resolution_y=res;s.cycles.samples=samples;s.view_settings.exposure=exposure
    try:s.view_settings.look=look
    except:pass
    s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=94;s.render.filepath='/home/claude/studio3d/out/'+path+'.jpg';t=time.time();bpy.ops.render.render(write_still=True);print('DONE',path,round(time.time()-t),flush=True)
