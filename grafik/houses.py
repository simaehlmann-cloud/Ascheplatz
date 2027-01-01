# A row of Kiez houses, lit and rendered once. 60 m wide, 13 m high, transparent sky.
import bpy,sys,math,random,time
out,W,spp,mood=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.preferences.addon_enable(module='cycles');S=bpy.context.scene;random.seed(11);R=random.random
ms={}
def mat(c,r=.8,e=0):
    k=(c,r,e)
    if k in ms:return ms[k]
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
    h=c.lstrip('#');v=[((int(h[i:i+2],16)/255)**2.2) for i in (0,2,4)]
    b.inputs['Base Color'].default_value=(*v,1);b.inputs['Roughness'].default_value=r
    if e:b.inputs['Emission Color'].default_value=(*v,1);b.inputs['Emission Strength'].default_value=e
    ms[k]=m;return m
def plaster(c):
    m=mat(c,.9);nt=m.node_tree
    if not nt.nodes.get('N'):
        n=nt.nodes.new('ShaderNodeTexNoise');n.name='N';n.inputs['Scale'].default_value=1.6;n.inputs['Detail'].default_value=8
        mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';b=nt.nodes['Principled BSDF'];mx.inputs[6].default_value=b.inputs['Base Color'].default_value
        rp=nt.nodes.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].color=(.55,.55,.58,1);rp.color_ramp.elements[0].position=.3;rp.color_ramp.elements[1].position=.62
        tc=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tc.outputs['Object'],n.inputs['Vector']);nt.links.new(n.outputs[0],rp.inputs[0]);nt.links.new(rp.outputs[0],mx.inputs[7]);mx.inputs[0].default_value=.55;nt.links.new(mx.outputs[2],b.inputs['Base Color'])
        bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.25;n2=nt.nodes.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=14;nt.links.new(tc.outputs['Object'],n2.inputs['Vector']);nt.links.new(n2.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
cube=None
def box(x,y,z,w,d,h,m,bev=.03,rx=0):
    global cube
    if cube is None:
        bpy.ops.mesh.primitive_cube_add(size=1);cube=bpy.context.object.data;bpy.data.objects.remove(bpy.context.object)
    me=cube.copy();me.materials.append(m);o=bpy.data.objects.new('b',me);S.collection.objects.link(o);o.location=(x,y,z);o.scale=(w,d,h);o.rotation_euler=(rx,0,0)
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=2
    return o
balls={}
def ball(x,y,z,r,m):
    if m.name not in balls:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1);o=bpy.context.object;d=o.data;d.materials.append(m);d.polygons.foreach_set('use_smooth',[True]*len(d.polygons));balls[m.name]=d;bpy.data.objects.remove(o)
    o=bpy.data.objects.new('l',balls[m.name]);S.collection.objects.link(o);o.location=(x,y,z);o.scale=(r*(.8+R()*.4),r,r*(.75+R()*.4));return o
ink=mat('#2b3140');cream=mat('#f4e2c2');glass=mat('#22344e',.12);roof=[mat('#9c4a35'),mat('#5b4a55'),mat('#7c3c34')];iron=mat('#272c38',.5);leaf=[mat('#4d8a45'),mat('#6fa84f'),mat('#3c7342')]
cols=['#d9734e','#e8b25f','#5f8f9c','#c9574d','#e9cfa0','#7a6fa3','#d98a5a','#6ea07f','#c8697a','#e0a04f']
glow=mat('#ffab3d',.5,1.15 if mood=='eve' else .45);x=-30;i=0
while x<30:
    w=min(5.2+R()*2.4,30-x) if 30-x>9 else 30-x
    fl=2+int(R()*2.4);gh=2.7;sh=2.25;h=gh+fl*sh+.3;c=x+w/2;wall=plaster(cols[i%len(cols)]);dy=R()*.35
    box(c,2+dy,h/2,w-.02,4,h,wall,.04);f=dy
    box(c,f-.05,gh,w,.24,.18,cream);box(c,f-.1,h,w+.1,.5,.26,cream);box(c,f-.04,.25,w,.16,.5,mat('#6d6468'))
    for j in range(3):box(c,f-.02,h-.45-j*.0,w-.3,.1,.1,cream,.01)
    if i%3!=1:
        o=box(c,1.4+dy,h+.72,w+.15,3.3,.16,roof[i%3],.02,math.radians(36))
        for k in range(int(w/1.9)):
            dx=x+w*(k+.5)/int(w/1.9);box(dx,.45+dy,h+.75,.95,1.1,1.0,wall);box(dx,-.12+dy,h+.78,.62,.06,.66,glow if R()<.5 else glass,.0);box(dx,.4+dy,h+1.3,1.15,1.3,.12,roof[i%3])
    else:
        box(c,f+.1,h+.35,w,.2,.55,wall)
    if i%3!=1:box(x+w*.8,1.7+dy,h+1.5,.5,.5,1.5,mat('#8a4638'));box(x+w*.8,1.7+dy,h+2.3,.62,.62,.12,ink)
    n=max(2,round(w/1.75))
    for a in range(fl):
        z=gh+a*sh+1.2;bal=R()<.35
        for k in range(n):
            wx=x+w*(k+.5)/n;lit=R()<(.55 if mood=='eve' else .2)
            box(wx,f-.02,z,1.06,.16,1.56,cream);box(wx,f-.09,z,.84,.06,1.34,glow if lit else glass,0)
            box(wx,f-.13,z,.05,.05,1.34,cream,0);box(wx,f-.13,z+.25,.84,.05,.05,cream,0);box(wx,f-.14,z-.82,1.24,.3,.1,cream)
            if lit and R()<.5:box(wx-.28,f-.125,z,.22,.02,1.3,mat('#e8864f'),0)
            if bal and 0<k<n-1 or (bal and n==2):
                box(wx,f-.5,z-.9,1.5,.95,.1,cream)
                for q in range(9):box(wx-.7+q*.175,f-.93,z-.5,.03,.03,.7,iron,0)
                box(wx,f-.93,z-.14,1.5,.06,.05,iron,0)
                for q in range(5):ball(wx-.55+q*.27,f-.95,z-.16+R()*.08,.13+R()*.05,random.choice(leaf))
            elif R()<.4:
                box(wx,f-.28,z-.7,.95,.22,.18,mat('#8a5138'))
                for q in range(6):ball(wx-.38+q*.155,f-.3,z-.57+R()*.05,.085+R()*.03,random.choice(leaf+[mat('#ff6b7d'),mat('#ffd24a'),mat('#ff9fce')]))
    # ground floor: shop with awning or house door
    if i%2==0:
        box(c-w*.12,f-.03,1.2,w*.58,.14,1.9,ink);box(c-w*.12,f-.09,1.2,w*.54,.06,1.72,glow,0)
        for q in range(4):box(c-w*.12-w*.2+q*w*.13,f-.13,.75+.1*(q%2),w*.08,.03,.5+.3*R(),mat(random.choice(cols)),0)
        cc=random.choice(['#e0533c','#2f86c4','#2aa98d','#e2a22f']);ns=10
        for q in range(ns):box(c-w*.12-w*.3+w*.6*(q+.5)/ns,f-.6,2.3,w*.6/ns,1.2,.06,mat(cc) if q%2 else cream,0,math.radians(24))
        box(x+w*.84,f-.04,1.05,.95,.14,2.1,cream);box(x+w*.84,f-.1,1.0,.75,.06,1.9,mat(cc))
    else:
        box(c,f-.04,1.15,1.35,.16,2.3,cream);box(c,f-.1,1.05,1.05,.06,2.0,mat('#35564f'));box(c,f-.14,1.5,.6,.04,.7,glow,0)
        for s in (-1,1):box(c+s*w*.32,f-.03,1.5,1.05,.14,1.3,cream);box(c+s*w*.32,f-.09,1.5,.85,.06,1.1,glow if R()<.6 else glass,0)
    box(x+.06,f-.1,h/2,.1,.1,h,ink,0);x+=w;i+=1
# ivy on two houses, pavement for bounce light
for bx in (-14,11):
    for q in range(120):
        z=2.9+R()**.8*4.4;ball(bx+(R()-.5)*(2.6-z*.28),-.08+R()*.1,z,.13+R()*.14,random.choice(leaf))
g=box(0,-8,-.05,90,18,.1,mat('#b0633f' if mood=='eve' else '#5b9467'),0);g.visible_camera=False
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=60;o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o;o.location=(0,-40,6.5+2.2);o.rotation_euler=(math.radians(87),0,0)
def sun(col,e,rx,rz,a=1.2):
    l=bpy.data.lights.new('s','SUN');l.color=col;l.energy=e;l.angle=math.radians(a);o=bpy.data.objects.new('s',l);o.rotation_euler=(math.radians(rx),0,math.radians(rz));S.collection.objects.link(o)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
if mood=='eve':sun((1,.62,.33),5.2,52,-48);b.inputs[0].default_value=(.45,.42,.85,1);b.inputs[1].default_value=.55
else:sun((1,.93,.8),4.6,48,-40);b.inputs[0].default_value=(.5,.72,1,1);b.inputs[1].default_value=.8
Q=S.render;Q.engine='CYCLES';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.max_bounces=4;Q.resolution_x=W;Q.resolution_y=int(W*13/60);Q.film_transparent=True;S.view_settings.view_transform='AgX'
S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.3;Q.image_settings.color_mode='RGBA';Q.filepath=out;t=time.time();bpy.ops.render.render(write_still=True);print('houses',time.time()-t)
