# A tile of ground seen from above, 2 m wide, seamless. Lit low, so grains throw shadows.
import bpy,sys,math,random,time
kind,out,N,spp=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.preferences.addon_enable(module='cycles');S=bpy.context.scene;random.seed(7)
def mat(c,r=.9):
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(c,c,c,1);b.inputs['Roughness'].default_value=r;return m
W=2.0;G=220;waves=[(random.randint(-9,9),random.randint(-9,9),random.random()*6.28) for _ in range(46)]
amp={'ash':.011,'grass':.004,'cage':.0035}[kind]
def hgt(x,y):return amp*sum(math.sin(2*math.pi*(a*x+b*y)/W+p)/(1+.35*math.hypot(a,b)) for a,b,p in waves)*.5
v=[];f=[];R=G+40
for j in range(R+1):
    for i in range(R+1):
        x=(i-20)/G*W;y=(j-20)/G*W;v.append((x,y,hgt(x,y)))
for j in range(R):
    for i in range(R):k=j*(R+1)+i;f.append((k,k+1,k+R+2,k+R+1))
me=bpy.data.meshes.new('p');me.from_pydata(v,[],f);me.polygons.foreach_set('use_smooth',[True]*len(f));me.materials.append(mat(.5));S.collection.objects.link(bpy.data.objects.new('p',me))
shapes=[]
for q in range(5):
    if kind=='grass':
        h=bpy.data.meshes.new('b');l=.075;a=.35+.13*q;h.from_pydata([(-.004,0,0),(.004,0,0),(.003,l*.5*a,l*.5),(-.003,l*.5*a,l*.5),(0,l*a*1.3,l*.85)],[],[(0,1,2,3),(3,2,4)]);shapes.append(h)
    else:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1);o=bpy.context.object
        for w in o.data.vertices:w.co*=.75+random.random()*.5
        shapes.append(o.data);bpy.data.objects.remove(o)
tones=[mat(t) for t in ((.34,.42,.5,.56,.66) if kind!='grass' else (.3,.38,.46,.52,.62))]
n={'ash':5200,'grass':26000,'cage':9000}[kind]
me2=[]
for s in shapes:
    for t in tones:c=s.copy();c.materials.clear();c.materials.append(t);me2.append(c)
for i in range(n):
    x=random.random()*W;y=random.random()*W;m=random.choice(me2);z=hgt(x,y)
    s=1 if kind=='grass' else (.0035+random.random()**7*.026 if kind=='ash' else .006+random.random()*.007)
    r=(0,0,random.random()*6.28) if kind=='grass' else (random.random()*6,random.random()*6,random.random()*6)
    for dx in ((0,W) if x<.12 else (0,-W) if x>W-.12 else (0,)):
        for dy in ((0,W) if y<.12 else (0,-W) if y>W-.12 else (0,)):
            o=bpy.data.objects.new('g',m);S.collection.objects.link(o);o.location=(x+dx,y+dy,z+(0 if kind=='grass' else s*.15));o.rotation_euler=r;o.scale=(s*(.8+random.random()*.5),)*2+(s*.7,) if kind!='grass' else (1,1,.7+random.random()*.6)
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=W;o=bpy.data.objects.new('c',c);o.location=(W/2,W/2,3);S.collection.objects.link(o);S.camera=o
l=bpy.data.lights.new('s','SUN');l.energy=3.2;l.angle=.05;o=bpy.data.objects.new('s',l);o.rotation_euler=(math.radians(58),0,math.radians(-55));S.collection.objects.link(o)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground');b.inputs[0].default_value=(1,1,1,1);b.inputs[1].default_value=.55
R=S.render;R.engine='CYCLES';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.max_bounces=3;R.resolution_x=R.resolution_y=N;S.view_settings.view_transform='Standard';R.image_settings.color_mode='BW';R.filepath=out;t=time.time();bpy.ops.render.render(write_still=True);print(kind,time.time()-t)
