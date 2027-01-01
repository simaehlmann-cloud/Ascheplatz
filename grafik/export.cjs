const {chromium}=require('playwright'),fs=require('fs');
// The seamless figure keeps its colours in a shader: paint them into its texture space once per player.
const source=fs.readFileSync(__dirname+'/../www/js/street-body.js','utf8'),tone=source.slice(source.indexOf(' vec3 mk=texture2D(uMask,vAt)'),source.indexOf(' diffuseColor.rgb=tone;'));
const scenes={
 team:{cfg:{format:'team',field:'ash',club:'0'},cam:[-14.6,1.0,2.5],at:[-8,1.95,-1.05],fov:45,
  cast:[[0,-10.1,.9,-1.25,'run',.16],[1,-8.6,-1.35,-1.2,'run',.62],[2,-7.1,2.2,-1.45,'run',.36],[3,2.6,.2,-1.5,'cheer',0]],ball:[-11.2,.34,1.15]},
 keepers:{cfg:{format:'duel',duelMode:'keepers',field:'grass'},cam:[-4.6,.8,5.4],at:[-1.35,1.75,0],fov:38,
  cast:[[0,-2.3,.7,.7,'shot',.2],[10,-40,0,0,'run',0],[13,.95,-.1,-.75,'save',.45,{roll:.75,lift:.55}],[3,-40,0,0,'run',0]],ball:[-.45,1.55,.7]},
 duel:{cfg:{format:'duel',duelMode:'classic',field:'cage',rival:6},cam:[-7.1,.8,5.6],at:[-6.5,1.6,0],fov:36,
  cast:[[0,-7.3,.2,.25,'elastic',.5],[10,-4.7,0,-.85,'block',.5]],ball:[-6,.34,1.2]}
};
(async()=>{const only=process.argv[2]?process.argv[2].split(','):Object.keys(scenes);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await Promise.all(only.map(async name=>{const s=scenes[name],p=await b.newPage({viewport:{width:900,height:470}});p.on('pageerror',e=>console.log(String(e)));
await p.route('**/js/arena3d.js',async r=>{let t=fs.readFileSync('/home/user/ascheplatz/www/js/arena3d.js','utf8');t=t.replace('window.Arena3D={','window.__i={X,Z,players,keyPose,basePose,applyPose,T,get scene(){return scene},get camera(){return camera},get renderer(){return renderer}};window.Arena3D={');await r.fulfill({body:t,contentType:'text/javascript'})});
await p.goto('http://127.0.0.1:8765/');
await p.waitForFunction(()=>window.Street3D?.SeamlessRig);
const url=await p.evaluate(async({s,W,H,tone})=>{const q=AscheplatzQA;Arena3D.setQuality('fast');q.state.street.build=[0,2,4];
 q.startGame({difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle',...s.cfg});q.placeTeams();const g=q.game;g.paused=true;q.render();
 const i=__i,T=i.T,half=i.X(g.bounds.r);i.scene.updateMatrixWorld();
 const ids=[...i.players.keys()];const ox=half-4;
 for(const a of i.players.values())a.group.visible=false;
 for(const [id,x,z,yaw,act,u,ex={}] of s.cast){const a=i.players.get(id);if(!a){console.log('missing',id);continue}a.group.visible=true;a.group.position.set(ox+x,0,z);a.group.rotation.set(0,yaw,0);a.ring.visible=a.marker.visible=false;
  const v=act==='run'?i.basePose(1,u*6.28,1,{sprinting:true},a,0):act==='cheer'?Object.assign(i.basePose(.6,1,1,{},a,0),{lax:-2.7,rax:-2.7,laz:.3,raz:-.3}):i.keyPose(i.basePose(0,0,1,{},a,0),act,u);if(ex.roll)v.roll=(v.roll||0)+ex.roll;i.applyPose(a,v);if(act==='run')a.rig.run?.(u*6.28,1,1,a.body);if(ex.lift)a.group.position.y=ex.lift}
 i.scene.traverse(o=>{if(/ring|trail|marker|guide|pointer|power/i.test(o.name))o.visible=false});
 let ball=null;i.scene.traverse(o=>{if(!ball&&/ball/i.test(o.name)&&!/trail/i.test(o.name))ball=o});
 if(ball){ball.position.set(ox+s.ball[0],s.ball[1],s.ball[2]);ball.visible=true}
 i.renderer.render(i.scene,i.camera);await new Promise(r=>setTimeout(r,900));i.renderer.render(i.scene,i.camera);
 const pr=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true});pr.setSize(2048,2048);pr.setClearColor(0,0);
 const paint=o=>{
  const u=o.material.userData.paint,g=o.geometry,K=g.attributes.kind,uv=g.attributes.uv,worn=k=>k===6||k>9;
  const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,vertexShader:`attribute float kind;uniform vec3 uBase[16],uOne[16],uTwo[16];varying vec2 vAt;varying vec3 vBase,vOne,vTwo,vBind,vSelf;varying vec2 vKind;
void main(){int id=int(kind+.5);vAt=uv;vBind=position;vSelf=normal;vBase=uBase[id];vOne=uOne[id];vTwo=uTwo[id];vKind=vec2(kind,1.);gl_Position=id==6||id>9?vec4(9.,9.,9.,1.):vec4(uv*2.-1.,0.,1.);}`,
   fragmentShader:`uniform sampler2D uNormal,uMask,uNum;uniform vec3 uHair;uniform vec4 uFace;varying vec2 vAt;varying vec3 vBase,vOne,vTwo,vBind,vSelf;varying vec2 vKind;
void main(){int id=int(vKind.x+.5);bool isHair=false;
${tone}
gl_FragColor=vec4(tone*mix(.55,1.,shade),1.);}`});
  const q=new T.Mesh(g,m);q.frustumCulled=false;const sc=new T.Scene();sc.add(q);pr.render(sc,new T.Camera());
  const c=document.createElement('canvas');c.width=c.height=2048;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(pr.domElement,0,0);
  const d=x.getImageData(0,0,2048,2048).data;let at=null;for(let y=24;y<2040&&!at;y+=8)for(let z=24;z<2040&&!at;z+=8){let ok=true;for(let a=-16;a<=16&&ok;a+=4)for(let b=-16;b<=16&&ok;b+=4)if(d[((y+a)*2048+z+b)*4+3])ok=false;if(ok)at=[z,y]}
  x.globalCompositeOperation='destination-over';for(const r of [1,2,4,6])for(let k=0;k<8;k++)x.drawImage(pr.domElement,Math.round(r*Math.cos(k*.785)),Math.round(r*Math.sin(k*.785)));
  x.globalCompositeOperation='source-over';x.fillStyle='#fff';x.fillRect(at[0]-6,at[1]-6,12,12);
  const U=[],C=[];for(let k=0;k<K.count;k++){const id=K.getX(k),B=u.uBase.value[id];if(worn(id)){const a=.4+.6*uv.getX(k);U.push(at[0]/2048,1-at[1]/2048);C.push(B.r*a,B.g*a,B.b*a)}else{U.push(uv.getX(k),uv.getY(k));C.push(1,1,1)}}
  const id='fig-'+o.uuid;tex[id]={png:c.toDataURL('image/png').split(',')[1],raw:true};return{id,U,C};
 };
 const out=[],tex={};i.scene.updateMatrixWorld(true);const P=new T.Vector3();
 i.scene.traverse(o=>{if(o.userData.fine)o.geometry=o.userData.fine});
 i.scene.traverseVisible(o=>{if(!o.isMesh||o.isInstancedMesh&&0)return;const ms=[].concat(o.material);if(ms[0].side===T.BackSide&&!/sky/i.test(o.name))return;
  const g=o.geometry,A=g.attributes;if(!A.position)return;const n=A.position.count;if(o.skeleton)o.skeleton.update();
  const base=[];for(let k=0;k<n;k++){P.fromBufferAttribute(A.position,k);if(o.isSkinnedMesh)o.boneTransform(k,P);base.push(P.x,P.y,P.z)}
  const mats=ms.map(m=>{let t=null;if(m.map){t=m.map.uuid;if(!tex[t])try{const im=m.map.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);tex[t]={png:c.toDataURL('image/png').split(',')[1],flip:m.map.flipY}}catch(e){t=null}}
   return {type:m.type,color:m.color?m.color.toArray():[1,1,1],emis:m.emissive?m.emissive.toArray():[0,0,0],rough:m.roughness??1,metal:m.metalness||0,op:m.opacity,trans:m.transparent,alpha:m.alphaTest,tex:t,rep:m.map?[...m.map.repeat.toArray(),...m.map.offset.toArray()]:null,vc:!!m.vertexColors,dbl:m.side}});
  const f=v=>Array.from(v,x=>+x.toFixed(5));
  const inst=[];if(o.isInstancedMesh){const M=new T.Matrix4();for(let q=0;q<Math.min(o.count,400);q++){o.getMatrixAt(q,M);inst.push(f(M.premultiply(o.matrixWorld).elements))}}else inst.push(f(o.matrixWorld.elements));
  const figure=o.material.userData?.paint&&o.name==='street-kit'?paint(o):null;if(figure)Object.assign(mats[0],{tex:figure.id,vc:true,metal:0,rough:.6});
  let chain='';for(let q=o;q;q=q.parent)if(q.name)chain=q.name+'/'+chain;
  let who=null;for(const [id,a] of i.players)for(let q=o;q;q=q.parent)if(q===a.group)who=id;
  out.push({name:o.name,chain,who,pos:f(base),uv:figure?f(figure.U):A.uv?f(A.uv.array):null,col:figure?{s:3,v:f(figure.C)}:A.color?{s:A.color.itemSize,v:f(Array.from({length:n*A.color.itemSize},(_,k)=>A.color.array[k]/(A.color.normalized?255:1)))}:null,idx:g.index?Array.from(g.index.array):null,groups:g.groups,mats,inst,ic:o.instanceColor?f(o.instanceColor.array.slice(0,1200)):null})});
 const res={meshes:out,tex,ox,cam:s.cam,at:s.at,fov:s.fov,ball:ball&&ball.position.toArray(),hero:[s.cast[0][1],1.3,s.cast[0][2]],names:ids};window.info=[ids.join(),out.length];return JSON.stringify(res)},{s,W:1400,H:720,tone});
fs.writeFileSync('/tmp/bl/'+name+'.json',url);console.log(name,await p.evaluate(()=>info.join(' | ')))}));await b.close()})()
