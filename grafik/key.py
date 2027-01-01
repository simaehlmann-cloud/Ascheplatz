import bpy,json,sys,base64,math,random,time
from mathutils import Vector,Matrix
name,out,W,H,spp=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
LOOK={'team':dict(sun=(1,.55,.25),sun_e=10,az=-60,el=17,fill=(.35,.5,1),top=(.10,.07,.30),hor=(1.0,.34,.12),focus=0,fstop=.9,dust=(.75,.25,.12),bg=.95),
 'keepers':dict(sun=(1,.86,.55),sun_e=10,az=150,el=28,fill=(.3,.75,1),top=(.03,.20,.42),hor=(.35,.9,.85),focus=0,fstop=.9,dust=(.25,.6,.12),bg=.95),
 'duel':dict(sun=(1,.25,.65),sun_e=11,az=160,el=24,fill=(.15,.6,1),top=(.05,.02,.20),hor=(.85,.12,.55),focus=0,fstop=.8,dust=(.35,.25,.6),bg=.6)}[name]
d=json.load(open('/tmp/bl/%s.json'%name));bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='cycles');S=bpy.context.scene
Q=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));conv=lambda p:Vector((p[0],-p[2],p[1]))
imgs={}
for k,t in d['tex'].items():
    f='/tmp/bl/tx-%s-%s.png'%(name,k);open(f,'wb').write(base64.b64decode(t['png']));imgs[k]=bpy.data.images.load(f)
    if t.get('raw'):imgs[k].colorspace_settings.name='Non-Color'
mats={}
def material(m,who,sky):
    key=(round(m['rough'],2),round(m['metal'],2),m['tex'],m['vc'],m['type'],m['trans'],round(m['op'],2),who is not None,sky,str(m['rep']))
    if key in mats:return mats[key]
    M=bpy.data.materials.new('m');M.use_nodes=True;n=M.node_tree.nodes;L=M.node_tree.links;n.clear()
    o=n.new('ShaderNodeOutputMaterial');info=n.new('ShaderNodeObjectInfo');col=info.outputs['Color'];alpha=None
    def mul(a,b):
        x=n.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;L.new(a,x.inputs[6]);L.new(b,x.inputs[7]);return x.outputs[2]
    if m['vc']:
        a=n.new('ShaderNodeVertexColor');a.layer_name='Col';col=mul(col,a.outputs[0])
    if m['tex'] and m['tex'] in imgs:
        t=n.new('ShaderNodeTexImage');t.image=imgs[m['tex']];col=mul(col,t.outputs[0]);alpha=t.outputs[1] if m['trans'] or m['alpha'] else None
    if m['type']=='MeshBasicMaterial':
        b=n.new('ShaderNodeEmission');b.inputs[1].default_value=LOOK['bg'] if sky else 1.0;L.new(col,b.inputs[0])
    else:
        b=n.new('ShaderNodeBsdfPrincipled');L.new(col,b.inputs['Base Color']);b.inputs['Roughness'].default_value=max(.28,m['rough']*.8);b.inputs['Metallic'].default_value=m['metal']
        if who is not None and m['vc']:
            b.inputs['Roughness'].default_value=.46;b.inputs['Subsurface Weight'].default_value=.12;b.inputs['Subsurface Scale'].default_value=.06
            b.inputs['Coat Weight'].default_value=.18;b.inputs['Coat Roughness'].default_value=.3;b.inputs['Sheen Weight'].default_value=.25
    sh=b.outputs[0]
    if alpha or m['trans']:
        tr=n.new('ShaderNodeBsdfTransparent');mx=n.new('ShaderNodeMixShader');L.new(tr.outputs[0],mx.inputs[1]);L.new(sh,mx.inputs[2])
        if alpha:
            k=n.new('ShaderNodeMath');k.operation='MULTIPLY';k.inputs[1].default_value=m['op'];L.new(alpha,k.inputs[0]);L.new(k.outputs[0],mx.inputs[0])
        else:mx.inputs[0].default_value=m['op']
        sh=mx.outputs[0]
    L.new(sh,o.inputs[0]);mats[key]=M;return M
for e in d['meshes']:
    m=e['mats'][0];sky='sky' in e['chain'];nm=e['name'] or ''
    if nm=='cast-shadow' or (m['type']=='MeshBasicMaterial' and m['trans'] and not m['tex']) or 'ring' in nm or 'marker' in nm:continue
    P=e['pos'];nv=len(P)//3;idx=e['idx'] or list(range(nv));nf=len(idx)//3
    if not nf:continue
    me=bpy.data.meshes.new(nm or 'x');fs=[idx[i*3:i*3+3] for i in range(nf)];fs=[f for f in fs if len(set(f))==3]
    me.from_pydata([P[i*3:i*3+3] for i in range(nv)],[],fs)
    if e['uv']:
        u=me.uv_layers.new(name='UV');r=m['rep'] or [1,1,0,0];vi=[0]*len(me.loops);me.loops.foreach_get('vertex_index',vi)
        u.data.foreach_set('uv',[c for v in vi for c in (e['uv'][v*2]*r[0]+r[2],e['uv'][v*2+1]*r[1]+r[3])])
    if e['col']:
        a=me.color_attributes.new('Col','FLOAT_COLOR','POINT');s=e['col']['s'];C=e['col']['v'];a.data.foreach_set('color',[c for i in range(nv) for c in (C[i*s],C[i*s+1],C[i*s+2],1)])
    who=e['who'];body=who is not None and nm=='street-kit'
    me.materials.append(material(m,who,sky))
    for q,M4 in enumerate(e['inst']):
        ob=bpy.data.objects.new(nm or 'x',me);S.collection.objects.link(ob)
        ob.matrix_world=Q@Matrix([[M4[c*4+r] for c in range(4)] for r in range(4)])
        ic=e['ic'];c=m['color'];k=ic[q*3:q*3+3] if ic and len(ic)>=q*3+3 else (1,1,1);ob.color=(c[0]*k[0],c[1]*k[1],c[2]*k[2],1)
        if sky:ob.visible_shadow=False;ob.visible_diffuse=False
        if who is not None or nv>90 and 'brick' not in nm:
            for p in me.polygons:p.use_smooth=True
            if body or 'hair' in nm:
                w=ob.modifiers.new('w','WELD');w.merge_threshold=.0004;v=ob.modifiers.new('s','SUBSURF');v.levels=v.render_levels=1
ox=d['ox'];P3=lambda p:conv((ox+p[0],p[1],p[2]))
hero=d.get('hero');cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co
co.location=P3(d['cam']);tgt=P3(d['at']);co.rotation_euler=(tgt-co.location).to_track_quat('-Z','Y').to_euler()
cam.sensor_fit='VERTICAL';cam.angle=math.radians(d['fov']);cam.dof.use_dof=True;cam.dof.focus_distance=(P3(d['hero'])-co.location).length if hero else 7
cam.dof.aperture_fstop=LOOK['fstop']*.35 if 0 else .09*10/ (LOOK['fstop']*6)
def light(kind,loc,to,col,en,size):
    l=bpy.data.lights.new('l',kind);l.color=col;l.energy=en
    if kind=='SUN':l.angle=math.radians(size)
    else:l.size=size
    o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
H0=P3(d['hero']) if hero else tgt;view=(H0-co.location);view.z=0;view.normalize();right=Vector((view.y,-view.x,0))
# backlight across the scene, soft cool fill from the lens, warm bounce
light('SUN',H0+view*9+right*(6 if name!='team' else -6)+Vector((0,0,6)),H0,LOOK['sun'],LOOK['sun_e'],1.5)
light('AREA',co.location+Vector((0,0,3.2))-right*3,H0,(1,.9,.8),640,3.5)
light('AREA',H0+right*6-view*1+Vector((0,0,2.5)),H0+Vector((0,0,1)),LOOK['fill'],900,2.2)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;n=w.node_tree.nodes;L=w.node_tree.links;bg=n['Background'] if 'Background' in n else n.new('ShaderNodeBackground')
geo=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');rp=n.new('ShaderNodeValToRGB');L.new(geo.outputs['Generated'],sep.inputs[0]);L.new(sep.outputs[2],rp.inputs[0])
rp.color_ramp.elements[0].color=(*LOOK['hor'],1);rp.color_ramp.elements[1].color=(*LOOK['top'],1);rp.color_ramp.elements[1].position=.6;L.new(rp.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.75
# flying grains around feet and ball
random.seed(4);bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1);ico=bpy.context.object;ico.hide_render=True
dm=material(dict(rough=.9,metal=0,tex=None,vc=False,type='MeshStandardMaterial',trans=False,op=1,rep=None,alpha=0),None,False)
ico.data.materials.append(dm);B=conv(d['ball']) if d['ball'] else H0
for i in range(150):
    near=random.random()<.65;c=Vector((H0.x,H0.y,.05)) if not near else Vector((B.x,B.y,.1))
    r=random.random()**1.6*1.7;a=random.random()*6.28;s=.008+random.random()**3*.045
    o=bpy.data.objects.new('g',ico.data);S.collection.objects.link(o);o.location=c+Vector((math.cos(a)*r,math.sin(a)*r,random.random()**1.9*.85*(1.3-r*.5)+.02))
    o.scale=(s*(1+random.random()),s,s*.8);o.rotation_euler=(a,r,i);v=.6+random.random()*.8;o.color=(*[c*v for c in LOOK['dust']],1)
R=S.render;R.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.max_bounces=5;S.cycles.transparent_max_bounces=12
try:S.cycles.denoiser='OPENIMAGEDENOISE'
except Exception as x:print('denoise',x)
R.resolution_x=W;R.resolution_y=H;R.film_transparent=False;S.view_settings.view_transform='AgX';
try:S.view_settings.look='AgX - Punchy'
except Exception as x:print(x)
S.view_settings.exposure=.42;R.image_settings.file_format='PNG';R.filepath=out;t=time.time();bpy.ops.render.render(write_still=True);print(name,round(time.time()-t),'s')
