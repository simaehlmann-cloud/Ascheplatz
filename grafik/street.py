# The shop fronts of the walkable street, one picture per house and quarter, 8 m high.
import bpy,sys,math,random,time
outdir,PX,spp,zone,only=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),(sys.argv[5].split(',') if len(sys.argv)>5 else None)
R=random.random
S=None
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
PAL="ink=mat('#2b3140');cream=mat('#f4e2c2');glass=mat('#22344e',.12);roof=[mat('#9c4a35'),mat('#5b4a55'),mat('#7c3c34')];iron=mat('#272c38',.5);leaf=[mat('#4d8a45'),mat('#6fa84f'),mat('#3c7342')]\ncols=['#d9734e','#e8b25f','#5f8f9c','#c9574d','#e9cfa0','#7a6fa3','#d98a5a','#6ea07f','#c8697a','#e0a04f']\nglow=mat(COL['glow'],.5,COL['ge'])"

COL=[dict(walls=['#d4714b','#e8b25f','#b9503f','#dd9a68','#8f5f78'],glow='#ffae45',sun=((1,.62,.33),5,55,-45),sky=((.5,.45,.85),.6),ge=1.3),
 dict(walls=['#4f9199','#e6d6ab','#6288a8','#d5805a','#93b8a5'],glow='#ffc468',sun=((1,.94,.82),4.3,50,-40),sky=((.55,.78,1),.8),ge=.9),
 dict(walls=['#5a4a9c','#7a4aa8','#3f65a8','#9a4590','#54408a'],glow='#7fe9ff',sun=((.55,.5,1),1.5,48,-45),sky=((.38,.25,.8),.55),ge=2.3)][zone]
def start(seed):
    global S,cube,ms,balls
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.preferences.addon_enable(module='cycles');S=bpy.context.scene;cube=None;ms.clear();balls.clear();random.seed(seed)
def cyl(x,y,z,r,h,m,rx=0,ry=0,n=20):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=n,location=(x,y,z),rotation=(rx,ry,0));o=bpy.context.object;o.data.materials.append(m);o.data.polygons.foreach_set('use_smooth',[len(p.vertices)==4 for p in o.data.polygons]);return o
def lamp(x,y,z,e,c,s=.4):
    l=bpy.data.lights.new('p','POINT');l.energy=e;l.color=c;l.shadow_soft_size=s;o=bpy.data.objects.new('p',l);o.location=(x,y,z);S.collection.objects.link(o)
def hx(c):return tuple((int(c[i:i+2],16)/255)**2.2 for i in (1,3,5))
def room(x,z,w,h,back='#f0c98a',d=1.5):
    # A real interior behind the pane: floor, walls, ceiling and its own light.
    b=mat(back);box(x,d,z,w,.08,h,b,0);box(x,d/2,z-h/2-.04,w,d,.08,mat('#8a5a3c'),0);box(x,d/2,z+h/2+.04,w,d,.08,mat('#fff1d6'),0)
    for s in(-1,1):box(x+s*(w/2+.04),d/2,z,.08,d,h,b,0)
    lamp(x,.45,z+h/2-.25,30*COL['ge']**.5*w/3,(1,.78,.5) if zone<2 else (.6,.9,1),.25)
def frame(x,z,w,h,m,t=.14):
    for s in(-1,1):box(x+s*(w/2+t/2),-.06,z,t,.24,h+2*t,m);box(x,-.06,z+s*(h/2+t/2),w,.24,t,m)
def hull(w,c,holes,top=8.4):
    # Front wall built around its openings, in strips.
    m=plaster(c);xs=sorted({-w/2,w/2,*[e for h in holes for e in (h[0]-h[2]/2,h[0]+h[2]/2)]})
    for a,b in zip(xs,xs[1:]):
        if b-a<.01:continue
        mid=(a+b)/2;z=0
        for h in sorted([h for h in holes if abs(h[0]-mid)<h[2]/2],key=lambda h:h[1]):
            lo,hi=h[1]-h[3]/2,h[1]+h[3]/2
            if lo>z:box(mid,.15,(z+lo)/2,b-a+.002,.3,lo-z,m,0)
            z=hi
        box(mid,.15,(z+top)/2,b-a+.002,.3,top-z,m,0)
def upper(w,n):
    for f in range(2):
        z=5.95+f*3.0
        for k in range(n):
            x=w*((k+.5)/n-.5);lit=R()<.5;box(x,-.03,z,1.3,.2,1.9,cream);box(x,-.12,z,1.02,.06,1.62,glow if lit else glass,0)
            box(x,-.17,z,.06,.06,1.62,cream,0);box(x,-.17,z+.3,1.02,.06,.06,cream,0);box(x,-.16,z-1,1.5,.36,.12,cream)
            if lit:
                for s in(-1,1):box(x+s*.36,-.155,z,.26,.02,1.58,mat('#e98d5c' if R()<.5 else '#f7e3bd'),0)
            if R()<.75:
                box(x,-.38,z-.86,1.2,.28,.24,mat('#9a5738'))
                for q in range(13):ball(x-.52+q*.087,-.4+R()*.08,z-.68+R()*.1,.085+R()*.045,random.choice(leaf+[mat('#ff6b7d'),mat('#ffd24a'),mat('#ff9fce')]))
def trim(w):
    box(0,-.08,4.08,w,.3,.2,cream);box(0,-.05,3.9,w,.2,.12,cream);box(0,-.05,.2,w,.2,.4,mat('#5d5560'));box(-w/2+.07,-.12,4.2,.12,.12,8.4,ink,0)
def door(x,c,w=1.35,h=2.75):
    frame(x,h/2,w,h,cream,.13);m=mat(c,.45);box(x,.1,h/2,w,.1,h,m);box(x,.03,h*.66,w*.68,.06,h*.5,glow,0)
    box(x,-.01,h*.66,.05,.05,h*.5,m,0);box(x,.02,h*.2,w*.68,.06,h*.26,mat(c,.3));cyl(x+w*.38,-.06,h*.42,.05,.22,mat('#ffd35c',.3));box(x,-.3,.06,w+.5,.7,.13,mat('#a9a29b'))
def awning(x,w,a,z=3.42):
    n=int(w/.42)
    for q in range(n):
        m=mat(a,.75) if q%2 else mat('#fff3da',.75);xx=x+w*((q+.5)/n-.5);box(xx,-.68,z,w/n,1.45,.05,m,0,math.radians(24));c=cyl(xx,-1.33,z-.31,w/n/2,.045,m,math.radians(90));c.scale.y=.8
def shelf(x,z,w):box(x,1.05,z,w,.55,.06,mat('#b8794a'))
pop=['#e8432f','#2f8fe0','#38c39a','#ffd23f','#b978ff','#ff8b3d','#fff4d8']
def sneaker(x,y,z,c,s=1):
    wht=mat('#fff8ea',.5);m=mat(c,.45);o=ball(x-.06*s,y,z+.1*s,.1*s,m);o.scale=(.13*s,.075*s,.11*s);o=ball(x+.08*s,y,z+.065*s,.1,m);o.scale=(.13*s,.075*s,.07*s);b=box(x+.02*s,y,z+.015*s,.42*s,.16*s,.05*s,wht,.02);o=ball(x+.16*s,y,z+.05*s,.1,wht);o.scale=(.06*s,.07*s,.05*s);box(x+.03*s,y-.072*s,z+.1*s,.15*s,.012,.03*s,wht,0)
def kiosk(w):
    x=-w*.155;hull(w,COL['walls'][0],[(x,1.95,w*.55,2.1),(w*.3,1.38,1.35,2.75)]);room(x,1.95,w*.55,2.1);frame(x,1.95,w*.55,2.1,mat('#26324a'))
    for r in range(4):
        z=1.0+r*.5;shelf(x,z,w*.55)
        for q in range(int(w*.55/.2)):
            c=mat(random.choice(pop),.35);xx=x-w*.265+q*.2;k=random.random()
            if k<.45:cyl(xx,.9,z+.18,.065,.3,c);cyl(xx,.9,z+.36,.03,.1,c)
            elif k<.8:box(xx,.9,z+.17,.15,.12,.28,c,.015)
            else:cyl(xx,.9,z+.13,.08,.2,c)
    box(x,-.22,.84,w*.58,.5,.1,mat('#c98a52'));door(w*.3,'#d9482f');awning(x,w*.6,'#f0563a')
    for q,c in enumerate(['#ef4b35','#ffb52e','#7cc04d']):
        xx=x-w*.2+q*1.12;box(xx,-.75,.28,1.0,.6,.5,mat('#b57a45'))
        for i in range(26):ball(xx-.4+R()*.8,-.98+R()*.42,.56+R()*.07,.085,mat(c,.4))
    box(w*.455,-.2,.75,.5,.3,1.3,mat('#31466b'));[box(w*.455,-.37,.45+q*.3,.42,.03,.24,mat(random.choice(pop)),0) for q in range(4)]
def barber(w):
    x=-w*.155;hull(w,COL['walls'][1],[(x,1.8,w*.55,2.4),(w*.3,1.38,1.35,2.75)]);room(x,1.8,w*.55,2.4,'#bfe0dc');frame(x,1.8,w*.55,2.4,mat('#26324a'))
    for q in(-1,1):
        a=x+q*w*.14;c=cyl(a,1.4,2.15,.5,.06,mat('#9a6238'),math.radians(90));c=cyl(a,1.36,2.15,.43,.06,mat('#dff6ff',.05),math.radians(90));box(a,1.25,1.35,1.3,.35,.08,mat('#9a6238'))
        red=mat('#d23b36',.35);box(a,.72,1.05,.66,.6,.16,red,.06);box(a,1.0,1.45,.62,.14,.75,red,.06);box(a,.98,1.93,.34,.13,.2,red,.05);cyl(a,.72,.82,.06,.4,mat('#cfd6de',.2));cyl(a,.72,.64,.27,.06,mat('#cfd6de',.2));[box(a+s*.38,.66,1.25,.09,.5,.08,ink,.03) for s in(-1,1)]
        for i in range(4):cyl(a-.45+i*.1,1.22,1.5,.035,.2,mat(random.choice(pop),.3))
    door(w*.3,'#2f7fd0');awning(x,w*.6,'#2f86d8');px=w*.45
    for q in range(9):cyl(px,-.28,1.75+q*.13,.14,.131,mat(['#e8432f','#ffffff','#2f7fd0'][q%3],.3))
    for z in(1.62,2.95):ball(px,-.28,z,.17,mat('#e9edf2',.2))
def base(w):
    x=-w*.16;hull(w,COL['walls'][2],[(x,1.95,w*.42,1.9),(w*.3,1.45,1.35,2.75)]);room(x,1.95,w*.42,1.9,'#f6d9a4');frame(x,1.95,w*.42,1.9,cream,.18)
    for s in(-1,1):
        for q in range(5):cyl(x+s*(w*.2-q*.09),.14,1.95,.055,1.85,mat('#e7744c'))
    box(x,1.2,1.35,1.5,.5,.12,mat('#9a6238'));cyl(x-.3,1.15,1.62,.14,.42,mat('#3aa08c'));[ball(x-.3+(R()-.5)*.5,1.15+(R()-.5)*.3,2.0+R()*.35,.13,random.choice(leaf)) for _ in range(12)];ball(x+.45,1.15,1.55,.15,mat('#fff8ea'))
    box(x,.02,1.95,.07,.1,1.9,cream,0);box(x,.02,2.35,w*.42,.1,.07,cream,0);box(x,-.3,.93,w*.47,.45,.1,cream);box(x,-.32,1.04,w*.42,.34,.24,mat('#9a5738'))
    for q in range(34):ball(x-w*.2+q*w*.4/33,-.34+R()*.1,1.22+R()*.12,.09+R()*.04,random.choice(leaf+[mat('#ff6b7d'),mat('#ffd24a')]))
    door(w*.3,'#2c8f83',1.35,2.85);box(w*.3+1.05,-.1,1.5,.34,.16,.42,mat('#e0533c'));cyl(w*.3-1.0,-.25,2.55,.1,.24,glow);box(w*.3,-.55,.05,1.7,.6,.1,mat('#8a837e'))
    for q in range(70):
        z=R()*7;ball(-w*.45+(R()-.5)*(.9-z*.08),-.06,z,.13+R()*.1,random.choice(leaf))
def boots(w):
    x=-w*.155;hull(w,COL['walls'][3],[(x,1.8,w*.57,2.4),(w*.3,1.38,1.35,2.75)]);room(x,1.8,w*.57,2.4,'#dfeee8');frame(x,1.8,w*.57,2.4,mat('#26324a'))
    for r in range(3):
        z=1.02+r*.68;shelf(x,z,w*.57)
        for q in range(6):sneaker(x-w*.235+q*w*.094,.86,z+.05,pop[(q*2+r*3)%6],1.35)
    box(x+.2,.35,.78,w*.5,.4,.14,mat('#fff3da'));[sneaker(x-1.5+q*1.3,.35,.87,pop[q*2%6],1.7) for q in range(3)];door(w*.3,'#1fa98f');awning(x,w*.62,'#1fb79c')
    for q in range(3):box(w*.45,-.24,.2+q*.3,.55,.4,.27,mat(pop[q]),.02)
def yard(w):
    hull(w,COL['walls'][4],[(0,1.85,3.9,3.7)]);frame(0,1.85,3.9,3.7,cream,.26);st=mat('#9b7a66')
    for s in(-1,1):box(s*2.0,2.2,1.85,.1,4.2,3.8,plaster(COL['walls'][4]),0)
    box(0,2.2,3.75,4,4.2,.1,st,0);box(0,5,-.02,9,10,.04,mat('#a5765a'),0);box(0,9,3,10,.2,7,plaster('#e0a468'),0)
    for k in(-1,0,1):box(k*1.5,8.85,2.7,.8,.1,1.3,glow,0);box(k*1.5,8.8,2.0,1,.3,.1,cream)
    cyl(-1.1,6.6,.9,.13,1.9,mat('#6d4630'));[ball(-1.1+(R()-.5)*1.6,6.6+(R()-.5)*1.4,2.3+R()*1.1,.38+R()*.2,random.choice(leaf)) for _ in range(20)]
    for q in range(9):box(-1.7+q*.43,5.4,2.75-.12*math.sin(q/8*3.14),.32,.02,.42,mat(random.choice(pop)),0)
    box(.9,6,.4,1.1,.5,.8,mat('#31466b'));[box(.55+q*.35,5.0,.28,.3,.3,.55,mat('#c98a52')) for q in range(3)];lamp(0,4,3,260 if zone<2 else 200,hx(COL['glow']),.6)
    for s in(-1,1):cyl(s*2.55,-.28,3.0,.16,.34,glow)
def bike(w):
    hull(w,'#c9d2cf' if zone<2 else '#6a67a8',[(0,1.75,5.2,3.5)],5.2);blue=mat('#2c5cb0',.4);frame(0,1.75,5.2,3.5,blue,.3);tile=mat('#f2ead6',.25);ti2=mat('#2f8f9a',.25)
    for r in range(9):
        for q in range(14):box(-2.42+q*.37,3.4,.2+r*.37,.35,.06,.35,ti2 if r in(3,4) else tile,.012)
    for s in(-1,1):box(s*2.6,1.7,1.7,.08,3.4,3.5,tile,0)
    box(0,1.7,3.52,5.2,3.4,.08,mat('#4a5266'),0);[box(-1.5+q*1.5,1.5,3.45,.9,.2,.06,mat('#fff6df',.5,5),0) for q in range(3)];lamp(0,1.4,3.0,120,(1,.93,.8),.5)
    for q in range(9):box(0,.1+q*.3,-.0-q*.17+.08,5.0,.3,.16,mat('#d8cdb9' if q%2 else '#bfb4a2'),.02)
    for s in(-1,0,1):cyl(s*2.3,.1,.95,.035,1.1,mat('#ffd23f',.3));
    box(0,.1,1.5,4.66,.07,.07,mat('#ffd23f',.3));box(0,-.1,4.45,w,.5,1.5,blue);box(0,-.2,5.25,w+.1,.7,.14,cream)
def wall(w):
    br=[mat(c) for c in('#a85f46','#b76b4f','#9a523d','#c27a5a')];box(0,.25,2.35,w,.2,4.7,mat('#d5b494'),0)
    for r in range(26):
        for q in range(-1,int(w/.44)+1):box(-w/2+q*.44+.22+(r%2)*.22,.13,.1+r*.178,.415,.12,.155,random.choice(br),.015)
    box(0,.1,4.78,w+.1,.5,.2,cream);box(0,.05,.1,w,.3,.24,mat('#6d6468'))
import functools

def club(w,stage):
    # The club house: locked, open, repaired, decorated, alive.
    ok=stage>1;c='#f0d6a2' if ok else '#a2978a';hull(w,c,[(-3.05,1.9,2.1,1.7),(0,1.35,1.7,2.7),(3.05,1.9,2.1,1.7)],3.95);wood=mat('#a06c40' if ok else '#7d6a58');tr=mat('#c8442f' if ok else '#6e6a68')
    for x in(-3.05,3.05):
        if stage:room(x,1.9,2.1,1.7,'#e9b878',1.6)
        else:box(x,.2,1.9,2.1,.05,1.7,mat('#11161f',.2),0)
        frame(x,1.9,2.1,1.7,cream if ok else mat('#8d8478'),.15);box(x,.03,1.9,.07,.07,1.7,cream if ok else wood,0);box(x,.03,2.15,2.1,.07,.07,cream if ok else wood,0)
        if stage:
            box(x,1.1,1.25,1.5,.5,.1,wood);[cyl(x-.5+q*.25,1.05,1.43,.06,.24,mat(random.choice(pop),.3)) for q in range(5)];box(x,1.45,2.3,1.1,.04,.5,mat(random.choice(pop)))
        else:
            for a,z in((.16,2.25),(-.2,1.6)):o=box(x,-.12,z,2.7,.08,.3,wood,.01);o.rotation_euler=(0,a,0)
    if stage:
        room(0,1.35,1.7,2.7,'#d9a468',2.2);o=box(-.95,-.5,1.33,.1,1.25,2.6,tr);box(.2,1.9,1.0,1.1,.5,1.0,wood);[cyl(-.1+q*.25,1.75,1.65,.06,.28,mat('#ffcb45',.25)) for q in range(4)]
    else:
        box(0,.1,1.35,1.7,.1,2.7,mat('#54463f'))
        for a,z in((.5,1.9),(-.5,1.1)):o=box(0,-.1,z,2.3,.08,.3,wood,.01);o.rotation_euler=(0,a,0)
    frame(0,1.35,1.7,2.7,cream if ok else mat('#8d8478'),.15);box(0,-.45,.07,2.6,.9,.15,mat('#a9a29b'))
    box(0,-.05,.25,w,.18,.5,tr);rf='#a83c28' if ok else '#5f5450';k=box(0,.45,4.72,w,2.35,.1,mat('#2c2529'),0,math.radians(36))
    for r in range(9):
        for q in range(int(w/.36)+2):
            if not ok and R()<.07:continue
            k=box(-w/2-.1+q*.36+(r%2)*.18-.09,-.55+r*.24,4.02+r*.185,.35,.34,.07,mat(rf) if R()<.7 else mat('#93331f' if ok else '#6d6360'),.02);k.rotation_euler=(math.radians(36),0,0)
    box(0,-.68,3.9,w+.3,.14,.2,cream if ok else mat('#7d756c'));box(2.9,1.4,5.5,.7,.6,1.7,mat('#8a4638'));box(2.9,1.4,6.38,.9,.8,.14,ink)
    o=box(0,-.78,3.35,5.3,.14,1.0,mat('#122848' if ok else '#4b4a48'),.04);b2=box(0,-.74,3.35,5.5,.1,1.2,mat('#ffd24a') if ok else mat('#6d6a64'),.04);cu=bpy.data.curves.new('t','FONT');cu.body='FC ASCHEPLATZ';cu.size=.62;cu.extrude=.03;cu.bevel_depth=.006;cu.align_x='CENTER';cu.align_y='CENTER';cu.shear=.2;cu.materials.append(mat('#fff3d4') if ok else mat('#99917f'));t=bpy.data.objects.new('t',cu);S.collection.objects.link(t);t.location=(0,-.88,3.35);t.rotation_euler=(math.radians(90),0,0)
    if not ok:
        for e in(o,b2,t):
            if stage==0:e.rotation_euler=(e.rotation_euler.x,math.radians(5),0)
        for q in range(34):x=(R()-.5)*w;ball(x,-.3-R()*.2,.08+R()*.2,.09+R()*.1,random.choice(leaf))
    if stage>2:
        for x in(-3.05,3.05):
            box(x,-.3,.92,2.3,.34,.26,mat('#9a5738'));[ball(x-1.05+q*.1,-.34+R()*.1,1.1+R()*.14,.1+R()*.05,random.choice(leaf+[mat('#ff6b7d'),mat('#ffd24a'),mat('#ff9fce')])) for q in range(22)]
        for q in range(25):
            x=(q/24-.5)*w*.98;z=2.78-.3*abs(math.sin(q/24*3.14*3));bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=.17,depth=.34,location=(x,-.95,z),rotation=(math.pi,0,0));bpy.context.object.scale.y=.15;bpy.context.object.data.materials.append(mat(random.choice(pop)))
        for s2 in(-1,1):cyl(s2*1.25,-.3,2.55,.12,.3,glow);lamp(s2*1.25,-.7,2.5,25,hx(COL['glow']),.1)
    if stage>3:
        g=mat('#ffc53a',.22);cyl(0,.9,5.55,.42,.18,mat('#26324a'));cyl(0,.9,5.8,.09,.4,g);bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=.16,radius2=.46,depth=.6,location=(0,.9,6.25));bpy.context.object.data.materials.append(g)
        for q in range(29):
            x=(q/28-.5)*w;ball(x,-1.0,4.25-.3*abs(math.sin(q/28*3.14*4)),.075,mat('#ffe0a0',.4,6))
        for s2 in(-1,1):
            x=s2*4.3;cyl(x,-1.1,.72,.5,.07,wood);cyl(x,-1.1,.36,.05,.7,ink)
            for a in(-.75,.75):box(x+a*.9,-1.2,.42,.42,.42,.06,tr);box(x+a*.9+(.2 if a>0 else -.2),-1.2,.7,.05,.42,.55,tr)
            cyl(x,-1.1,.88,.07,.22,mat(random.choice(pop),.3))
for k in range(5):globals()['club%d'%k]=functools.partial(club,stage=k)
W=dict(club0=11.2,club1=11.2,club2=11.2,club3=11.2,club4=11.2,bike=7,kiosk=8,barber=7.4,base=7.6,boots=8.4,yard=6.4,wall=9);H=8
for n,(name,w) in enumerate(W.items()):
    if only and name not in only:continue
    start(21 if name[:4]=='club' else 16+n);exec(PAL)
    globals()[name](10.4 if name[:4]=='club' else w)
    if name not in('bike','wall') and name[:4]!='club':trim(w);upper(w,3 if w>7 else 2)
    g=box(0,-6,-.06,30,12,.1,mat(['#c99a78','#a9b4ae','#6d659a'][zone]),0);g.visible_camera=False
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(w,H);o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o;o.location=(0,-30,H/2+30*math.tan(math.radians(4)));o.rotation_euler=(math.radians(86),0,0)
    l=bpy.data.lights.new('s','SUN');l.color,l.energy,rx,rz=COL['sun'];l.angle=.03;o=bpy.data.objects.new('s',l);o.rotation_euler=(math.radians(rx),0,math.radians(rz));S.collection.objects.link(o)
    wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;b=wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground');b.inputs[0].default_value=(*COL['sky'][0],1);b.inputs[1].default_value=COL['sky'][1]
    Q=S.render;Q.engine='CYCLES';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.max_bounces=5;Q.resolution_x=round(w*PX);Q.resolution_y=H*PX;Q.film_transparent=True;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.45;Q.image_settings.color_mode='RGBA';Q.filepath='%s/s%d-%s.png'%(outdir,zone,name);t=time.time();bpy.ops.render.render(write_still=True);print('OK',zone,name,round(time.time()-t,1))
