import bpy,sys,math,random,json,base64,struct
from mathutils import Vector,noise
out=sys.argv[1];res={}
def build(seed,tall):
    random.seed(seed);bpy.ops.wm.read_factory_settings(use_empty=True);obs=[]
    def add(loc,r,sq=1):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=r,location=loc);o=bpy.context.object;o.scale.z=sq;obs.append(o)
    add((0,0,1.55+tall*.25),.62,.9+tall*.3)
    for k in range(11+4*tall):
        a=k*2.4+random.random();h=(k/(11+4*tall));r=(.56-.34*h*(.6+.4*tall));add((math.cos(a)*r,math.sin(a)*r,1.12+h*(1.05+.75*tall)),.30+random.random()*.16)
    bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.join();o=bpy.context.object;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=.045;bpy.ops.object.modifier_apply(modifier='r')
    m=o.modifiers.new('s','SMOOTH');m.iterations=3;m.factor=.5;bpy.ops.object.modifier_apply(modifier='s')
    for v in o.data.vertices:
        n=v.normal;p=v.co;v.co=p+n*(.055*noise.noise(p*5.2)+.03*noise.noise(p*12))
    m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,800/len(o.data.polygons));bpy.ops.object.modifier_apply(modifier='d');m=o.modifiers.new('t','TRIANGULATE');bpy.ops.object.modifier_apply(modifier='t')
    pos=[];col=[];nor=[];idx=[];me=o.data;zs=[v.co.z for v in me.vertices];lo,hi=min(zs),max(zs);c=Vector((0,0,(lo+hi)/2))
    from mathutils.bvhtree import BVHTree
    T=BVHTree.FromObject(o,bpy.context.evaluated_depsgraph_get());dirs=[Vector((math.cos(a)*math.cos(b),math.sin(a)*math.cos(b),math.sin(b))) for b in (.15,.6,1.15) for a in [i*1.047+b for i in range(6)]]+[Vector((math.cos(a),math.sin(a),-.4)).normalized() for a in (0,1.57,3.14,4.71)]
    for v in me.vertices:
        n=v.normal;hit=tot=0
        for d in dirs:
            w=d.dot(n)
            if w>.05:
                tot+=w;
                if T.ray_cast(v.co+n*.02,d,.9)[0]:hit+=w
        ao=(1-hit/max(tot,.01))**1.3;h=(v.co.z-lo)/(hi-lo);k=.25+.75*ao;sun=max(0,n.dot(Vector((-.45,.3,.85))))*ao
        pos+=[v.co.x,v.co.z,-v.co.y];nor+=[n.x,n.z,-n.y]
        col+=[(.045+.22*sun+.06*h)*k,(.17+.36*sun+.10*h)*k,(.055+.05*sun)*k]
    for p in me.polygons:idx+=list(p.vertices)
    # trunk with roots and two forks
    def tube(a,b,ra,rb,n=9):
        a=Vector(a);b=Vector(b);d=(b-a).normalized();u=d.orthogonal().normalized();w=d.cross(u);s=len(pos)//3
        for q,(c0,r,sh) in enumerate(((a,ra,.55),(a.lerp(b,.22),ra*.72,.8),(b,rb,.5))):
            for i in range(n):
                t=i/n*6.283;e=u*math.cos(t)+w*math.sin(t);p=c0+e*r;pos.extend([p.x,p.z,-p.y]);nor.extend([e.x,e.z,-e.y]);l=sh*(.8+.25*math.sin(i*2.1));col.extend([.30*l,.15*l,.075*l])
        for q in range(2):
            for i in range(n):
                j=(i+1)%n;A=s+q*n+i;B=s+q*n+j;idx.extend([A,B,B+n,A,B+n,A+n])
    tube((0,0,0),(.02,.01,1.3),.17,.085);tube((.01,0,.75),(.33,.1,1.35),.07,.04);tube((.01,0,.85),(-.3,-.12,1.4),.06,.035)
    f=lambda a,k:base64.b64encode(struct.pack('<%dh'%len(a),*[max(-32767,min(32767,round(x*k))) for x in a])).decode()
    return dict(p=f(pos,8192),n=f(nor,32000),c=f(col,32000),i=base64.b64encode(struct.pack('<%dH'%len(idx),*idx)).decode(),t=len(idx)//3)
res={'baum_a':build(3,0),'baum_b':build(8,1)};print({k:v['t'] for k,v in res.items()})
open(out,'w').write('/* Trees modelled in Blender, with ambient light stored per corner (tools: grafik/tree.py). */\nwindow.KiezModels='+json.dumps(res,separators=(',',':'))+';\n')
