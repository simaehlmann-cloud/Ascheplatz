# The title stage: clay, chalk circle, fence, houses. Usage: stage.py <team|duel|berlin> <png> <width> <height> <samples>
# The house row comes from houses.py (/tmp/bl/h-eve.png). The ellipse of the circle fits the actors of the title card.
import bpy,sys,math,random,time
mode,out,W,H,spp=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.preferences.addon_enable(module='cycles');S=bpy.context.scene;random.seed(5);R=random.random
L=dict(team=dict(top='#1f7fb0',mid='#ffb257',low='#ffe3a0',sun='#ffd9a0',e=5.2,fill=.55,clay='#c4592f',tint=1.0,disc='#fff1b0'),
 duel=dict(top='#43207a',mid='#d9487c',low='#ffb07a',sun='#ffd0b0',e=4.6,fill=.62,clay='#b5543c',tint=.72,disc='#ffd08a'),
 berlin=dict(top='#2a86bd',mid='#8ed3dc',low='#ffe9c0',sun='#ffe2b0',e=5,fill=.8,clay='#c4592f',tint=1.15,disc='#fff6cf'))[mode]
rgb=lambda c:[((int(c[i:i+2],16)/255)**2.2) for i in (1,3,5)]
def mat(c,r=.85,e=0):
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];v=(*rgb(c),1);b.inputs['Base Color'].default_value=v;b.inputs['Roughness'].default_value=r
    if e:b.inputs['Emission Color'].default_value=v;b.inputs['Emission Strength'].default_value=e
    return m
def box(x,y,z,w,d,h,m,bev=.03,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=rot);o=bpy.context.object;o.scale=(w,d,h);o.data.materials.append(m)
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=2
    return o
def noisy(m,scale,lo,hi,bump):
    nt=m.node_tree;n=nt.nodes;l=nt.links;b=n['Principled BSDF'];c=b.inputs['Base Color'].default_value[:];tc=n.new('ShaderNodeTexCoord')
    a=n.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=scale;a.inputs['Detail'].default_value=12;a.inputs['Roughness'].default_value=.7
    rp=n.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].position=.32;rp.color_ramp.elements[0].color=[v*lo for v in c[:3]]+[1];rp.color_ramp.elements[1].position=.7;rp.color_ramp.elements[1].color=[min(1,v*hi) for v in c[:3]]+[1]
    l.new(tc.outputs['Object'],a.inputs['Vector']);l.new(a.outputs[0],rp.inputs[0]);l.new(rp.outputs[0],b.inputs['Base Color'])
    g=n.new('ShaderNodeTexNoise');g.inputs['Scale'].default_value=42;g.inputs['Detail'].default_value=6;bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.05
    l.new(tc.outputs['Object'],g.inputs['Vector']);l.new(g.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],b.inputs['Normal'])
clay=mat(L['clay'],.95);noisy(clay,.55,.62,1.45,.55)
bpy.ops.mesh.primitive_plane_add(size=160);bpy.context.object.data.materials.append(clay)
chalk=mat('#fbeccb',.9);noisy(chalk,9,.45,1.1,.4)
def ring(x,y,r,w):
    bpy.ops.mesh.primitive_torus_add(location=(x,y,-.005),major_radius=r,minor_radius=w,major_segments=128,minor_segments=6);o=bpy.context.object;o.scale.z=.22;o.data.materials.append(chalk)
# pebbles
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1);peb=bpy.context.object;peb.hide_render=True;peb.data.materials.append(clay);pd=peb.data
for i in range(700):
    o=bpy.data.objects.new('p',pd);S.collection.objects.link(o);s=.008+R()**4*.04;o.scale=(s*1.3,s,s*.7);o.location=((R()-.5)*26,R()**1.5*16-4,s*.3);o.rotation_euler=(0,0,R()*6)
fy=9.2;steel=mat('#8d99a5',.4);ink=mat('#16233b')
side=34
if mode!='berlin':
    ring(0,0,1.88,.045);box(0,fy-2.2,0,80,.09,.012,chalk,0);box(-.6,-1,0,.09,40,.012,chalk,0,(0,0,-.12))
# low wall with colour stripes, then chain link
box(0,fy,.38,80,.3,.76,ink)
for i in range(-22,23):
    k=i*1.7;box(k,fy-.16,.38,.5,.03,.9,mat('#17bdb7' if i%2 else '#ff8545'),.01,(0,.75,0));box(k+.55,fy-.16,.38,.16,.03,.9,mat('#ffe7b0'),.01,(0,.75,0))
box(0,fy-.02,.82,80,.4,.1,mat('#f2e3c4'))
wire=bpy.data.curves.new('w','CURVE');wire.dimensions='3D';wire.bevel_depth=.007
for i in range(-260,261):
    for s in (-1,1):
        p=wire.splines.new('POLY');p.points.add(1);x=i*.15;p.points[0].co=(x,fy+.05,.85,1);p.points[1].co=(x+s*2.1,fy+.05,2.95,1)
wo=bpy.data.objects.new('w',wire);S.collection.objects.link(wo);wire.materials.append(steel)
for i in range(-12,13):box(i*2.9,fy+.05,1.75,.09,.09,2.5,steel,.02)
box(0,fy+.05,2.98,80,.08,.08,steel,.02)
# bushes and trees: clusters of soft leaves
leaf=[mat(c,.8) for c in ('#3f8a41','#64a746','#2f6f3e','#86b84d')]
bl=[]
for m in leaf:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1);o=bpy.context.object;o.data.materials.append(m);o.location=(0,-60,-5);bl.append(o.data)
trunk=mat('#5b3d2c')
def tree(x,y,h,r):
    if mode!='berlin':h*=.66;r*=.66;y+=3
    box(x,y,h*.3,.28,.28,h*.6,trunk,.05)
    for i in range(210):
        a=R()*6.28;b=math.acos(2*R()-1);q=r*(.72+.34*R());s=.2+R()*.26;o=bpy.data.objects.new('l',bl[int(R()*4)]);S.collection.objects.link(o)
        o.location=(x+q*math.sin(b)*math.cos(a),y+q*math.sin(b)*math.sin(a),h*.72+q*.86*math.cos(b));o.scale=(s*1.2,s,s*.7);o.rotation_euler=(R()*3,R()*3,R()*3)
for x,y,h,r in ((-14,13.5,5.0,1.9),(-8.3,15,4.4,1.6),(-3.6,13.6,3.7,1.3),(3.9,13.8,4.6,1.75),(9.6,14.5,4.0,1.45),(-20,14,5,1.9),(15,13.6,4.8,1.8),(21,14.5,4.6,1.7)):tree(x,y,h,r)
for i in range(70):
    x=(R()-.5)*60;o=bpy.data.objects.new('l',bl[int(R()*4)]);S.collection.objects.link(o);s=.3+R()*.45;o.location=(x,11+R(),s*.5);o.scale=(s*1.3,s,s)
# houses: the painted row, already lit
im=bpy.data.images.load('/tmp/bl/h-eve.png' if mode!='berlin' else '/tmp/bl/h-tag.png');m=bpy.data.materials.new('h');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;n.clear()
t=n.new('ShaderNodeTexImage');t.image=im;e=n.new('ShaderNodeEmission');e.inputs[1].default_value=L['tint'];tr=n.new('ShaderNodeBsdfTransparent');mx=n.new('ShaderNodeMixShader');o=n.new('ShaderNodeOutputMaterial')
l.new(t.outputs[0],e.inputs[0]);l.new(t.outputs[1],mx.inputs[0]);l.new(tr.outputs[0],mx.inputs[1]);l.new(e.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],o.inputs[0])
k=.62 if mode=='berlin' else .92
for i in (-1,0,1):
    bpy.ops.mesh.primitive_plane_add(size=1,location=(i*60*k-9,22 if mode=='berlin' else 60,6.5*k-(0 if mode=='berlin' else 2.4)),rotation=(math.pi/2,0,0));o=bpy.context.object;o.scale=(60*k,13*k,1);o.data.materials.append(m);o.visible_shadow=False
# floodlights
for x in ((-5.2,4.3) if mode!='berlin' else (-13,12)):
    z=7.2 if mode=='berlin' else 4.3;box(x,11.5,z/2,.13,.13,z,ink);box(x,11.4,z,2.1,.2,1.0,ink)
    for i in range(4):
        for j in range(2):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.19,location=(x-.75+i*.5,11.25,z-.23+j*.46));bpy.context.object.data.materials.append(mat('#fff3c4',.5,5))
# sun and sky
if mode!='berlin':
    bpy.ops.mesh.primitive_circle_add(vertices=96,radius=5.6,fill_type='NGON',location=(3.6,90,13.5),rotation=(math.pi/2,0,0));bpy.context.object.data.materials.append(mat(L['disc'],.5,1.7))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;n=w.node_tree.nodes;l=w.node_tree.links;bg=n['Background'];g=n.new('ShaderNodeTexCoord');sp=n.new('ShaderNodeSeparateXYZ');rp=n.new('ShaderNodeValToRGB')
l.new(g.outputs['Generated'],sp.inputs[0]);l.new(sp.outputs[2],rp.inputs[0]);l.new(rp.outputs[0],bg.inputs[0]);rp.color_ramp.elements[0].color=(*rgb(L['low']),1);rp.color_ramp.elements[0].position=.02
rp.color_ramp.elements[1].position=.34;rp.color_ramp.elements[1].color=(*rgb(L['top']),1);q=rp.color_ramp.elements.new(.13);q.color=(*rgb(L['mid']),1);bg.inputs[1].default_value=L['fill']+.35
# soft clouds
cm=mat('#fff0d8' if mode!='duel' else '#ff9aa0',.9,.35)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1,location=(0,-60,-5));cd=bpy.context.object.data;cd.materials.append(cm);cd.polygons.foreach_set('use_smooth',[True]*len(cd.polygons))
for cx,cz,s in ((-30,20,1.5),(-16,25,1.0),(20,23,1.3),(33,17,1),(-44,25,1.3)):
    for i in range(16):
        o=bpy.data.objects.new('c',cd);S.collection.objects.link(o);r=(.5+R()*1.1)*s;o.location=(cx+(R()-.5)*10*s,62+R()*3,cz+R()*1.5*s);o.scale=(r*1.5,r,r*.85);o.visible_shadow=False
sun=bpy.data.lights.new('s','SUN');sun.color=rgb(L['sun']);sun.energy=L['e'];sun.angle=math.radians(1.5);o=bpy.data.objects.new('s',sun);S.collection.objects.link(o);o.rotation_euler=(math.radians(52),0,math.radians(-48))
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;cam.sensor_fit='VERTICAL'
if mode=='berlin':
    co.location=(0,-20,4.2);co.rotation_euler=(math.radians(90),0,0);cam.angle=math.radians(20);cam.shift_y=.0
else:
    F=1600;co.location=(0,-8.75,1.75);co.rotation_euler=(math.radians(90-2.95),0,0);cam.angle=2*math.atan(320/F);cam.shift_x=-.255*W/H
    cam.dof.use_dof=True;cam.dof.focus_distance=9;cam.dof.aperture_fstop=1.1
E=S.render;E.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.cycles.max_bounces=4
E.resolution_x=W;E.resolution_y=H;S.view_settings.view_transform='Standard';S.view_settings.exposure={'team':-.35,'duel':-.45,'berlin':-.3}[mode];E.image_settings.file_format='PNG';E.filepath=out
t=time.time();bpy.ops.render.render(write_still=True);print('OK',mode,round(time.time()-t),'s')
