"""lauf.py <AnimationLibrary_Godot_Standard.glb> <run.json>: jog and sprint for the joints of the player.

Source: Universal Animation Library by Quaternius, CC0 1.0,
https://opengameart.org/content/universal-animation-library
"""
import json,struct,sys,numpy as np
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bi=b[28+n:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);assert a['componentType']==5126
    return np.frombuffer(bi,'<f4',a['count']*c,o).reshape(-1,c).astype(float)
N=j['nodes'];par={c:i for i,x in enumerate(N) for c in x.get('children',[])};ix={x['name']:i for i,x in enumerate(N)}
def qm(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def pose(anim,k):
    T,R={},{}
    for c in anim['channels']:
        s=anim['samplers'][c['sampler']];i=c['target']['node'];v=acc(s['output']);p=c['target']['path'];kk=min(k,len(v)-1)
        if p=='translation':T[i]=v[kk]
        if p=='rotation':R[i]=v[kk]
    W={}
    def w(i):
        if i in W:return W[i]
        t=T.get(i,np.array(N[i].get('translation',[0,0,0]),float));r=qm(R.get(i,N[i].get('rotation',[0,0,0,1])));
        if i in par:
            pr,pt=w(par[i]);W[i]=(pr@r,pt+pr@t)
        else:W[i]=(r,t)
        return W[i]
    return {x:w(ix[x]) for x in ix}
A={a['name']:a for a in j['animations']}
from math import pi
rest=pose(A['A_TPose'],0)
def qz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def ry(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rx(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
LEAN={'jog':(.05,.09),'sprint':(.10,.21)} # radians: pelvis, chest
def quat(m):
    w=np.sqrt(max(0,1+m[0,0]+m[1,1]+m[2,2]))/2
    if w>.05:return np.array([(m[2,1]-m[1,2])/(4*w),(m[0,2]-m[2,0])/(4*w),(m[1,0]-m[0,1])/(4*w),w])
    k=np.argmax(np.diag(m));i,j_,l=k,(k+1)%3,(k+2)%3;s=np.sqrt(1+m[i,i]-m[j_,j_]-m[l,l])*2;q=np.zeros(4);q[i]=s/4;q[j_]=(m[j_,i]+m[i,j_])/s;q[l]=(m[l,i]+m[i,l])/s;q[3]=(m[l,j_]-m[j_,l])/s;return q
# target joint: source bone, parent target, rest correction
J=[('hips','DEF-hips',None,0),('spine','DEF-spine.003','hips',0),('head','DEF-head','spine',0),
('Lhip','DEF-thigh.L','hips',0),('Lknee','DEF-shin.L','Lhip',0),('Lank','DEF-foot.L','Lknee',0),('Rhip','DEF-thigh.R','hips',0),('Rknee','DEF-shin.R','Rhip',0),('Rank','DEF-foot.R','Rknee',0),
('Lsh','DEF-upper_arm.L','spine',pi/2),('Lel','DEF-forearm.L','Lsh',pi/2),('Rsh','DEF-upper_arm.R','spine',-pi/2),('Rel','DEF-forearm.R','Rsh',-pi/2)]
out={}
for clip,name in(('jog','Jog_Fwd_Loop'),('sprint','Sprint_Loop')):
    n=len(acc(A[name]['samplers'][0]['input']))-1;fr=[];hip=[]
    # The source leans like a sneaking comic figure: set the trunk upright, leave the legs where they are.
    pit=lambda b:np.mean([np.arctan2(u[2],u[1]) for u in ((pose(A[name],k)[b][0]@rest[b][0].T)[:,1] for k in range(n))])
    ph,ps=pit('DEF-hips'),pit('DEF-spine.003');print(name,'lean',np.degrees([ph,ps]).round())
    up={'hips':rx(LEAN[clip][0]-ph)};up['spine']=rx(LEAN[clip][1]-ps);up['head']=up['spine'];up.update({b:rx((LEAN[clip][1]-ps)*.42) for b in('Lsh','Lel','Rsh','Rel')})
    for k in range(n):
        p=pose(A[name],k);W={};row=[]
        for t,s,par_,corr in J:
            W[t]=up.get(t,np.eye(3))@p[s][0]@rest[s][0].T@qz(corr)
            if t=='spine':calm=ry(-.45*np.arctan2(W[t][0,2],W[t][2,2]))      # less twist, the eyes stay on the pitch
            if t in('spine','head','Lsh','Lel','Rsh','Rel'):W[t]=calm@W[t]
            if t in('Lel','Rel'):W[t]=W[t]@rx(-.55)                           # bent arms, as sprinters carry them
            l=W[t] if par_ is None else W[par_].T@W[t];q=quat(l/1)
            if fr:
                old=np.array(fr[-1][len(row):len(row)+4]);q=q if q@old>=0 else -q
            row+=list(np.round(q,4))
        fr.append([float(x) for x in row]);hip.append(p['DEF-hips'][1])
    th=[p_ for p_ in range(n)];lead=max(range(n),key=lambda k:pose(A[name],k)['DEF-shin.L'][1][2])
    hip=np.array(hip);out[clip]={'n':n,'lead':lead,'q':fr,'y':[round(float(v),4) for v in hip[:,1]-hip[:,1].mean()]};print(clip,n,lead)
json.dump(out,open(sys.argv[2],'w'),separators=(',',':'))
