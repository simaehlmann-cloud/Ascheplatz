'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const T=require('../www/vendor/three.min.js');let rendered=0,scene,lastCamera;
class FakeRenderer {
 constructor(){this.shadowMap={};this.domElement={addEventListener(){},remove(){}};this.capabilities={getMaxAnisotropy:()=>8};this.size=new T.Vector2()}
 setPixelRatio(){} getSize(v){return v.copy(this.size)} setSize(x,y){this.size.set(x,y)}
 render(s,c){scene=s;lastCamera=c;assert(s instanceof T.Scene);assert(c instanceof T.PerspectiveCamera||c instanceof T.OrthographicCamera);s.traverse(o=>assert(Number.isFinite(o.position.x)&&Number.isFinite(o.position.y)&&Number.isFinite(o.position.z)));rendered++}
 dispose(){} getContext(){return {isContextLost:()=>false}}
}
T.WebGLRenderer=FakeRenderer;
// Pictures rendered in Blender are requested but never arrive here.
const pictures=new Set();global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){pictures.add(v)}})};
const paint=new Proxy({}, {get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
const container={clientWidth:960,clientHeight:590,appendChild(){},classList:{add(){},remove(){}}};
const sandbox={atob,TextDecoder,window:{THREE:T,devicePixelRatio:1},document:{getElementById:()=>container,createElement:()=>({getContext:()=>paint})},console,performance:{now:()=>0},setTimeout:()=>0,clearTimeout(){}};
vm.createContext(sandbox);for(const file of ['street-models','kiez-models','kiez-pictures','street-rig','street-figur','street-body','arena3d'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../www/js/'+file+'.js'),'utf8'),sandbox,{filename:file+'.js'});
const a=sandbox.window.Arena3D;
for(const field of ['grass','ash','hall','cage'])for(const format of ['team','duel']){
 const p={id:0,team:0,i:0,x:365,y:309,dx:1,dy:0,look:{skin:'#c78962',shirt:'#d4fc61'},stats:[50,50,54,50,50],slide:0,skill:0,gk:false};
 const q={...p,id:10,team:1,x:620,dx:-1};
 const g={cfg:{field,format},players:[p,q],ball:{x:390,y:309,vx:90,vy:0,power:1},active:0,trail:[{x:380,y:309,p:true}],particles:[],elapsed:1};
 if(field==='ash'&&format==='team'){
  g.home={works:[0,1,2,3,4],fans:21,tag:'★',color:'#fa5684',cups:2};
  g.bounds={l:-270,r:1270,t:-131,b:749};
 }
 assert(a.begin(g));assert(a.draw(g));if(g.home)assert(scene.getObjectByName('home-court'),'custom match projects');
 assert(scene.children.length>15);assert(lastCamera.aspect>1);const hero=scene.getObjectByName('player-0'),kit=hero.getObjectByName('street-kit');
 const pitch=scene.getObjectByName('pitch').material;assert(pitch.isMeshStandardMaterial&&pitch.normalMap.isDataTexture&&pitch.roughnessMap.isDataTexture);
 assert(kit?.isSkinnedMesh&&kit.skeleton.bones.length>=14,'articulated Blender player');
 assert(kit.geometry.index.count>55000&&kit.geometry.attributes.kind&&kit.geometry.attributes.uv,'full model with hair');
 const light=hero.getObjectByName('cast-shadow').geometry;assert(light.index.count<kit.geometry.index.count*.6,'plain level for small players');
 assert(hero.getObjectByName('ink-outline').skeleton===kit.skeleton,'outline for weak phones');
 let sun=null;scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)sun=o});assert(sun&&kit.castShadow&&scene.getObjectByName('pitch').receiveShadow&&!hero.getObjectByName('cast-shadow').visible,'soft shadows');
 if(field!=='hall')assert(pictures.has(sandbox.window.KiezPictures['boden-'+field])&&(field==='grass'||scene.getObjectByName('house-row')),'ground and houses from Blender '+field);
 assert(hero.getObjectByName('cast-shadow').skeleton===kit.skeleton,'projected athlete shadow');
 assert(scene.getObjectByName('goal-frame').getObjectByName('Latte'),'exported goal');
 assert(scene.getObjectByName('supporters').children.some(m=>m.isInstancedMesh&&m.geometry.attributes.iM),'animated stands');
 assert(lastCamera.fov>=42&&lastCamera.fov<=85);g.cinematic={type:'goal',team:0,t:.5,x:935};assert(a.draw(g));p.x+=8;g.cinematic=null;for(const act of ['passSet','heelPass','hurdle','smother','flickfire','switchback','orbit','juggle','scissors','pop','stumble','fake','tumble','throwIn','shot','power','slide','hook','trick','save','bump','pass','bicycle','plunge','elastic','roulette','rainbow','tumble']){p.action=act;p.actionT=.23;assert(a.draw(g))}g.cinematic={type:'goal',team:0,t:.45,x:935,replay:Array.from({length:20},(_,i)=>({x:700+i*12,y:300,p:true}))};assert(a.draw(g));a.end();assert(!a.ready)
}
let g={cfg:{field:'ash',format:'duel',drill:'slalom'},players:[{id:0,team:0,i:0,x:145,y:309,dx:1,dy:0,look:{},stats:[50,50,50,50,50],slide:0,skill:0}],active:0,run:0,cones:Array.from({length:8},(_,i)=>({x:236+i*78,y:309,side:i%2?1:-1,ok:null,down:i===3?{x:1,y:0,at:.5}:null})),drillCount:0,ball:{x:165,y:309,vx:0,vy:0,power:0},elapsed:1,trail:[],particles:[]};assert(a.begin(g));assert(a.draw(g));a.end();
for(const f of pictures)assert(f?.startsWith('data:image/webp;base64,'),'pictures travel inside the app');
// The saving mode keeps silhouettes, outlines and the light ground.
{
 const p={id:0,team:0,i:0,x:365,y:309,dx:1,dy:0,look:{},stats:[50,50,54,50,50],slide:0,skill:0};
 a.setQuality('eco');const m={cfg:{field:'ash',format:'duel'},players:[p],ball:{x:390,y:309,power:0},active:0,trail:[],particles:[],elapsed:1};
 assert(a.begin(m)&&a.draw(m));const h=scene.getObjectByName('player-0');
 assert(h.getObjectByName('cast-shadow').visible&&h.getObjectByName('ink-outline').visible&&!scene.getObjectByName('house-row'),'saving mode');a.setQuality('auto');
}
// Choreography, true player replay and fixed-size GPU effects.
{
 const p={id:0,team:0,i:0,x:365,y:309,dx:1,dy:0,look:{},stats:[50,50,54,50,50],slide:0,skill:0,run:0},q={...p,id:10,team:1,x:620,dx:-1};
 const match={cfg:{field:'ash',format:'team'},players:[p,q],ball:{x:390,y:309,z:0,power:1,owner:null},active:0,trail:[{x:340,y:309,z:0,p:true},{x:370,y:309,z:4,p:true}],particles:[],elapsed:0};
 assert(a.begin(match));assert(a.draw(match));const body=()=>scene.getObjectByName('player-0').getObjectByName('athlete-body');const right=()=>body().getObjectByName('leg-1');const fxR=()=>scene.getObjectByName('action-rings');const core=()=>scene.getObjectByName('ball-trail-core');let meshCount=0;scene.traverse(o=>{if(o.isMesh)meshCount++});
 assert(core().visible&&core().geometry.drawRange.count===12,'continuous power ribbon');match.ball.owner=0;assert(a.draw(match)&&!core().visible,'stale trail hidden on receipt');const pos0=right().rotation.x;match.renderCharge=.8;match.elapsed+=1/60;assert(a.draw(match));assert.notEqual(right().rotation.x,pos0,'charge pose');assert(fxR().count>0,'charge ring');
 match.renderCharge=0;let previousPose=null;for(const act of ['passSet','heelPass','hurdle','smother','flickfire','switchback','orbit','juggle','scissors','pop','stumble','fake','tumble','throwIn','shot','power','slide','hook','trick','save','bump','recoil','pass','double','vcut','scoop']){
   p.action=act;p.actionDuration=.5;p.actionSerial=(p.actionSerial||0)+1;p.actionT=.5;p.actionDx=0;p.actionDy=1;match.elapsed+=1/60;assert(a.draw(match));const first=[body().getObjectByName('spine').rotation.x,body().getObjectByName('spine').rotation.y,right().rotation.x];
   p.actionT=.30;match.elapsed+=1/60;assert(a.draw(match));const mid=[body().getObjectByName('spine').rotation.x,body().getObjectByName('spine').rotation.y,right().rotation.x];assert(first.some((n,i)=>Math.abs(n-mid[i])>.015),act+' distinct keyframes');
   if(previousPose)assert(mid.some((n,i)=>Math.abs(n-previousPose[i])>.015),act+' distinct from prior action');previousPose=mid;
 }
 for(const [act,duration,lead] of [['volley',1.16,26],['bicycle',1.30,30]]){
  Object.assign(p,{action:act,actionSerial:(p.actionSerial||0)+1,actionDuration:duration,actionT:duration-lead/60,actionDx:act==='bicycle'?-1:1,actionDy:0,contactAim:{x:p.x+9,y:p.y,z:65,time:lead/60}});
  match.elapsed+=.1;assert(a.draw(match));
  const ankle=body().getObjectByName('knee-1').children.find(o=>Math.abs(o.position.y+.36)<.005);
  const point=ankle.localToWorld(new T.Vector3(0,-.015,.104));
  const gap=point.distanceTo(new T.Vector3((p.x+9-500)*.045,.36+65*.045,0));
  assert(gap>.24&&gap<.44,act+' instep at ball surface '+gap);
  p.contactAim=null;
 }
 for(const [act,duration,lead,z] of [['header',.90,23,61],['plunge',1.28,24,26]]){
  Object.assign(p,{action:act,actionSerial:(p.actionSerial||0)+1,actionDuration:duration,actionT:duration-lead/60,actionDx:1,actionDy:0,contactAim:{x:p.x+11,y:p.y,z,time:lead/60}});
  match.elapsed+=.1;assert(a.draw(match));
  const head=body().getObjectByName('spine').children.find(o=>Math.abs(o.position.y-.54)<.002);
  const gap=head.localToWorld(new T.Vector3(0,.32,.218)).distanceTo(new T.Vector3((p.x+11-500)*.045,.36+z*.045,0));
  assert(Math.abs(gap-.353)<.02,act+' forehead meets the ball '+gap);
  p.contactAim=null;
 }
 p.actionT=0;match.elapsed+=1/60;assert(a.draw(match));assert.equal(fxR().count,0,'impact cleared after action');let meshAfter=0;scene.traverse(o=>{if(o.isMesh)meshAfter++});assert.equal(meshAfter,meshCount,'GPU mesh pool reused');
 const snapshot=JSON.stringify(match.players);match.cinematic={type:'goal',team:0,t:.475,duration:1.85,x:935,scorer:0,replay:Array.from({length:7},(_,i)=>({x:700+i*20,y:280,z:i,p:true,players:[{...p,x:500+i*10,y:290},{...q,x:850-i*6,y:330}]}))};
 match.elapsed+=1/60;assert(a.draw(match));assert(Math.abs(scene.getObjectByName('player-0').position.x-(530-500)*.045)<.01,'replay interpolates player history');assert(Math.abs(scene.getObjectByName('match-ball').position.x-(760-500)*.045)<.01,'replay interpolates ball');assert.equal(JSON.stringify(match.players),snapshot,'renderer never mutates simulation players');
 match.cinematic.t=1.16;match.elapsed+=1/60;assert(a.draw(match));assert(body().position.y>.1,'scorer jumps');assert(scene.getObjectByName('dust-and-confetti').count>0,'goal confetti');assert(!core().visible,'trail cleared on celebration');assert.equal(scene.getObjectByName('player-0').position.x,(p.x-500)*.045);a.end();
}
// Test the actual projection at the edges, under rapid changes in possession
// and immediately after an orientation switch.
{
 const p={id:0,team:0,i:0,x:500,y:309,dx:1,dy:0,look:{},stats:[50,50,54,50,50],slide:0,skill:0,run:0};
 const m={cfg:{field:'ash',format:'team'},bounds:{l:65,r:935,t:65,b:553},players:[p],active:0,ball:{x:500,y:309,z:0,power:0,owner:null},elapsed:1,trail:[],particles:[]};
 const project=(x,y,z)=>new T.Vector3((x-500)*.045,z,(y-309)*.045).project(lastCamera);
 const visible=v=>Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1;
 assert(a.begin(m));
 for(const [w,h] of [[370,442],[302,350],[365,510],[416,363]]){
  Object.assign(container,{clientWidth:w,clientHeight:h});
  for(const x of [65,935,500])for(const y of [65,553,309]){
   Object.assign(m.ball,{x,y,vx:x>500?720:-720});m.elapsed+=1/60;
   assert(a.draw(m));
   const v=project(x,y,.36);assert(visible(v),'tracked ball '+[w,h,x,y,v.x,v.y]);
  }
  assert(Math.abs(project(500,309,3.2).y-project(500,309,0).y)*h/2>32,'larger mobile players');
 }
 m.cinematic={type:'goal',team:0,scorer:0,t:1.2};assert(a.draw(m));
 assert(visible(project(500,309,3.6*.62))&&visible(project(500,309,0)),'scorer fits in frame at close-up size');
 const poses=new Set();
 for(const i of [0,1,2]){
  p.i=i;assert(a.draw(m));const arm=scene.getObjectByName('player-0').getObjectByName('arm-1');
  poses.add(arm.rotation.z.toFixed(2));
 }
 assert.equal(poses.size,3,'distinct celebrations');
 m.cinematic=null;Object.assign(container,{clientWidth:960,clientHeight:590});assert(a.draw(m));
 for(const x of [35,965])for(const y of [65,553])assert(visible(project(x,y,0)),'both goals in landscape');
 a.end();
}
// A penalty into the top corner: the ball in the net must not hide the frame.
{
 const k={id:0,team:0,i:0,x:712,y:309,dx:1,dy:0,look:{},stats:[50,50,50,50,50],slide:0,skill:0,run:0};
 const m={chase:true,cfg:{field:'grass',format:'duel',drill:'penalty'},goalSize:86,players:[k,{...k,id:1,i:1,team:1,gk:true,x:906,dx:-1}],active:0,ball:{x:947,y:373,z:34,vx:0,vy:0,power:0,owner:null},elapsed:1,trail:[],particles:[]};
 Object.assign(container,{clientWidth:360,clientHeight:780});assert(a.begin(m));
 for(let n=0;n<60;n++){m.elapsed+=1/60;assert(a.draw(m))}
 const bars=[];scene.traverse(o=>{if(o.name==='Latte')o.traverse(u=>u.isMesh&&bars.push(u.visible))});
 assert(bars.length===2&&bars.every(Boolean),'a ball in the net leaves the crossbar in the picture');a.end();
 // A goal against: the lens stands behind the own goal and looks past its frame.
 Object.assign(m,{goalSize:82,bounds:{l:65,r:935,t:65,b:553},cfg:{field:'grass',format:'team'},players:[{...k,x:120,y:330},{...k,id:10,team:1,x:200}]});
 Object.assign(m.ball,{x:52,y:300,z:20});assert(a.begin(m));for(let n=0;n<30;n++){m.elapsed+=1/60;assert(a.draw(m))}
 bars.length=0;scene.traverse(o=>{if(o.name==='Latte')o.traverse(u=>u.isMesh&&bars.push(u.visible))});
 assert(lastCamera.position.x<-20&&bars.length===2&&bars.every(Boolean),'nor does the own goal lose its frame');a.end();
}
// Two people at one tablet: its screen is less wide than a phone on its side,
// and the picture must still keep both and not jerk when they clash.
{
 const u={id:0,team:0,i:0,x:300,y:200,dx:1,dy:0,look:{},stats:[50,50,50,50,50],slide:0,skill:0,run:0};
 const m={cfg:{field:'grass',format:'duel',versus:true},bounds:{l:65,r:935,t:65,b:553},players:[u,{...u,id:10,team:1,x:700,y:420}],active:0,ball:{x:320,y:205,z:0,vx:0,vy:0,power:0,owner:0},elapsed:1,trail:[],particles:[]};
 Object.assign(container,{clientWidth:1080,clientHeight:810});assert(a.begin(m));for(let n=0;n<240;n++){m.elapsed+=1/60;assert(a.draw(m))}
 for(const p of m.players){const v=new T.Vector3((p.x-500)*.045,1,(p.y-309)*.045).project(lastCamera);assert(Math.abs(v.x)<.9&&Math.abs(v.y)<.9,'both players in the picture')}
 const was=lastCamera.position.clone();m.collision={x:320,y:205,dx:1,dy:0,heavy:true,at:m.elapsed};let most=0;
 for(let n=0;n<20;n++){m.elapsed+=1/60;assert(a.draw(m));most=Math.max(most,lastCamera.position.distanceTo(was))}
 assert(most<.1,'a clash does not tug at the picture '+most);a.end();
}
// Confirm attack-axis orientation, pointer projection, and a visible ball during
// fast changes of direction. These are geometric checks, independent of WebGL.
{
 const p={id:0,team:0,i:0,x:500,y:309,dx:1,dy:0,look:{},stats:[50,50,54,50,50],slide:0,skill:0,run:0};
 const q={...p,i:1,id:1,x:424,y:410};
 const m={chase:true,cfg:{field:'grass',format:'team'},bounds:{l:-250,r:1250,t:-111,b:729},players:[p,q],active:0,ball:{x:520,y:309,z:0,power:0,owner:0},elapsed:1,trail:[],particles:[]};
 const project=(x,y,z)=>new T.Vector3((x-500)*.045,z,(y-309)*.045).project(lastCamera);
 container.getBoundingClientRect=()=>({left:0,top:0,width:container.clientWidth,height:container.clientHeight});
 assert(a.begin(m));
 for(const [width,height] of [[370,456],[960,590],[570,300],[340,473],[940,410]]){
  Object.assign(container,{clientWidth:width,clientHeight:height});
  Object.assign(m.ball,{x:520,y:309,z:0,vx:0,vy:0});m.elapsed+=1/60;assert(a.draw(m));
  if(width===370){
   a.end();assert(a.begin(m));assert(a.draw(m));
   assert.equal(lastCamera.aspect,width/height,'new match keeps portrait proportions without a resize');
  }
  const cast=(x,y,z)=>{const pt=project(x,y,z);return a.pick(m,(1+pt.x)*width/2,(1-pt.y)*height/2)};
  assert(project(600,309,0).y>project(500,309,0).y);
  assert(project(500,359,0).x>project(500,309,0).x);
  assert.equal(cast(q.x,q.y,1.5).mate?.id,q.id);
  assert(cast(m.bounds.r,341,1).goal);
  const target=cast(650,330,0);
  assert(Math.hypot(target.x-650,target.y-330)<.01,'ground tap round trip');
  for(let n=0;n<80;n++){
    const x=500+750*Math.sin(n*.09),y=309+420*Math.cos(n*.10);
    Object.assign(m.ball,{x,y,vx:730*Math.cos(n*.09),vy:-750*Math.sin(n*.1),z:46*Math.abs(Math.sin(n*.2))});m.elapsed+=1/60;
    assert(a.draw(m));const v=project(x,y,.36+m.ball.z*.045);
    assert(Math.max(Math.abs(v.x),Math.abs(v.y))<.96,'ball in forward camera');
  }
 }
 m.guide=[{x:655,y:317,z:20},{x:735,y:325,z:22}];
 assert(a.draw(m));assert.equal(scene.getObjectByName('aim-dots').count,2);
 const net=scene.children.flatMap(n=>n.children).find(n=>n.name==='goal-frame'&&n.position.x>0).getObjectByName('goal-net');
 const xyz=net.geometry.attributes.position.array,rest=xyz.slice();
 m.cinematic={type:'goal',team:0,scorer:0,t:.85,impact:{start:.75},replay:Array.from({length:15},()=>({x:1267,y:309,z:3}))};
 m.cinematic.impact.force=.26;
 assert(a.draw(m));assert.notDeepEqual(xyz,rest,'cords respond to a strike');
 const bulge=()=>Math.max(...xyz.map((v,i)=>Math.abs(v-rest[i])));
 const tap=bulge();m.cinematic.impact.force=1;assert(a.draw(m));
 assert(bulge()>1.4*tap,'a hard shot pushes the net further');
 for(let i=0;i<xyz.length;i+=3)if(rest[i+1]===0||Math.abs(rest[i])>=.999)
  assert.equal(xyz[i+2],rest[i+2],'frame attachments remain fixed');
 assert.equal(scene.getObjectByName('aim-dots').count,0);
 q.x=p.x+22;q.y=p.y+100;m.cinematic.t=1.15;
 assert(a.draw(m));assert.deepEqual(xyz,rest);
 assert(!scene.getObjectByName('player-1').visible,'clear close-up');
 m.cinematic=null;m.guide=null;
 assert(a.draw(m));assert(scene.getObjectByName('player-1').visible);
 a.end();Object.assign(container,{clientWidth:960,clientHeight:590});
}
// Reach, compression and recovery use the live glove joints on both sides.
for(const team of [0,1]){
 const p={id:team?13:3,team,i:3,x:500,y:309,dx:team?-1:1,dy:0,gk:true,look:{},stats:[50,50,54,50,50],slide:0,skill:0,run:0};
 const match={cfg:{field:'cage',format:'team'},players:[p],ball:{x:500,y:309,z:0,power:0,owner:null},active:p.id,trail:[],particles:[],elapsed:0};
 assert(a.begin(match));assert(a.draw(match));
 const body=scene.getObjectByName('player-'+p.id).getObjectByName('athlete-body');
 const spine=body.getObjectByName('spine');
 for(const side of [-1,1])for(const type of ['low','rise','fly']){
  const y=309+(type==='rise'?0:24)*side,z=type==='low'?0:44;
  Object.assign(p,{action:'dive',actionDuration:.93,actionDx:p.dx,actionDy:0,
   dive:{side,start:309-side*(type==='rise'?0:24),type,high:type!=='low',targetY:y,targetZ:z,flight:.36,plant:.08,tilt:type==='low'?1.43:1.13}});
  const levels=[];
  for(const time of [.05,.36,.63,.925]){
   p.actionT=p.actionDuration-time;match.elapsed+=.1;assert(a.draw(match));
   levels.push(spine.parent.position.y);
   if(time===.36){
    const glove=body.getObjectByName('elbow-'+(side*(team?-1:1)>0?0:1));
    const actual=glove.localToWorld(new T.Vector3(0,-.254,.01));
    const gap=actual.distanceTo(new T.Vector3(0,.36+z*.045,(y-309)*.045));
    assert(gap<.46,'leading glove reaches the surface of the ball '+type);
   }
  }
  assert(levels[0]<.76&&levels[3]>.76,'push and recovery');
  assert(type==='rise'?levels[1]>1:levels[1]>levels[2],'distinct jump and landing');
 }
 a.end();
}
const look={skin:'#a47d61',hair:'#392615',shirt:'#37d7c6',type:'Jugendlich',body:'Schlank',appearance:'Mädchen / Frau'};
assert(a.preview(look));let first=scene;let avatar;scene.traverse(o=>{if(o.isGroup&&!avatar)avatar=o});assert(avatar);const old=avatar.rotation.y;a.turnPreview(Math.PI/4);assert.notEqual(avatar.rotation.y,old);assert(a.preview({...look,shirt:'#e8a127'}));assert.equal(scene,first);a.closePreview();
// The hand path in the simulation must match both animated palms at release.
{
 const gameCode=fs.readFileSync(path.join(__dirname,'../www/js/app.js'),'utf8');
 const pathAt=vm.runInNewContext('('+gameCode.slice(gameCode.indexOf('function throwPath('),gameCode.indexOf('function placeInHands('))+')',{sin:Math.sin,cos:Math.cos,exp:Math.exp,atan2:Math.atan2,pow:Math.pow});
 for(const type of ['Kind','Jugendlich','Erwachsen']){
  const p={id:0,team:0,i:0,x:500,y:309,dx:0,dy:1,look:{type},stats:[50,50,54,50,50],slide:0,skill:0,run:0,action:'throwIn',actionDuration:.78};
  const m={chase:true,cfg:{field:'grass',format:'team'},players:[p],active:0,ball:{x:500,y:309,z:0,power:0,owner:0},elapsed:1,trail:[],particles:[]};
  assert(a.begin(m));
  for(let i=0;i<=10;i++){
   const u=i/10,point=pathAt(u,type);p.actionT=.78-.44*u;
   m.ball.y=309+point.reach;m.ball.z=point.height;
   m.elapsed+=.044;assert(a.draw(m));
   const ball=scene.getObjectByName('match-ball').position;
   for(const side of [0,1]){
    const hand=scene.getObjectByName('player-0').getObjectByName('elbow-'+side).localToWorld(new T.Vector3(0,-.254,.01));
    assert(Math.abs(hand.distanceTo(ball)-.36)<.065,'palm on ball '+type+' '+i);
   }
  }
  a.end();
 }
}
{
 // The apex of a keep-up used to disappear into the forward-facing
 // player's head. Check the actual projected mesh across the two formats.
 const p={id:0,team:0,i:0,x:500,y:309,dx:1,dy:0,look:{},stats:[50,50,54,50,50],slide:0,skill:0,run:0};
 for(const format of ['duel','team'])for(const [width,height] of [[342,422],[960,590]]){
  Object.assign(container,{clientWidth:width,clientHeight:height});
  const m={chase:true,cfg:{field:'ash',format},bounds:{l:-200,r:1200,t:-100,b:718},players:[p],active:0,ball:{x:516,y:319,z:0,power:0,owner:0},elapsed:1,trail:[],particles:[]};
  assert(a.begin(m));assert(a.draw(m));
  Object.assign(p,{action:'juggle',actionDuration:.68,actionDx:1,actionDy:0,moveSide:1});
  m.juggle={id:0};
  const joint=scene.getObjectByName('street-kit').skeleton.bones[13];
  let worst=Infinity;
  for(let n=1;n<=64;n++){
   m.elapsed+=1/60;
   const beat=n/(60*.68),u=beat%1;p.moveSide=beat>=1?-1:1;
   p.actionT=(1-u)*.68;
   Object.assign(m.ball,{x:516+5*Math.sin(Math.PI*u),y:309+10*Math.cos(Math.PI*beat),z:196*u*(1-u)});
   assert(a.draw(m));
   const pt=new T.Vector3((m.ball.x-500)*.045,.36+m.ball.z*.045,(m.ball.y-309)*.045).project(lastCamera);
   assert(Math.abs(pt.x)<.96&&Math.abs(pt.y)<.96,'keep-up in frame');
   if(Math.abs(u-.5)<.055){
    const head=joint.localToWorld(new T.Vector3(0,.23,0)).project(lastCamera);
    const gap=Math.hypot((pt.x-head.x)*width,(pt.y-head.y)*height)*.5;
    worst=Math.min(gap,worst);
   }
  }
  assert(worst>=height*.06,'head and ball separate at the top of each arc');
  a.end();
 }
}
for(const type of ['Kind','Jugendlich','Erwachsen'])for(const power of [false,true]){
 const p={id:0,team:0,i:0,x:500,y:309,dx:0,dy:1,look:{type},stats:[50,50,54,50,50],slide:0,skill:0,run:0};
 const m={chase:true,cfg:{field:'grass',format:'team'},players:[p],active:0,ball:{x:500,y:332,z:0,power:0,owner:0},elapsed:1,trail:[],particles:[]};
 assert(a.begin(m));
 function feet(action,duration,time){
  Object.assign(p,{action,actionDuration:duration,actionT:time});m.elapsed+=.05;assert(a.draw(m));
  const bones=scene.getObjectByName('street-kit').skeleton.bones;
  return [4,7].map(i=>bones[i].localToWorld(new T.Vector3(0,-.015,.104)));
 }
 const [back,plant]=feet(power?'loadPower':'windUp',.2,.12);
 const [hit,still]=feet(power?'power':'shot',.32,.32);
 const ball=scene.getObjectByName('match-ball').position.clone();
 const [through]=feet(power?'power':'shot',.32,.26);
 assert(back.z<-.35&&through.z>hit.z&&through.y>hit.y,'swing through the ball');
 assert(still.distanceTo(plant)<.02,'plant foot stationary');
 assert(Math.abs(hit.distanceTo(ball)-.36)<.02,'boot reaches the ball surface');
 a.end();
}
// The torso must not cover the ball in the portrait camera on a straight kick.
{
 const p={id:0,team:0,i:0,x:500,y:309,dx:1,dy:0,look:{},stats:[50,50,54,50,50],slide:0,skill:0,run:0};
 const m={chase:true,cfg:{field:'grass',format:'team'},players:[p],active:0,ball:{x:523,y:309,z:0,power:0,owner:0},elapsed:1,trail:[],particles:[]};
 Object.assign(container,{clientWidth:344,clientHeight:423});
 assert(a.begin(m)&&a.draw(m));
 m.strike={id:0};p.action='windUp';p.actionDuration=10/60;
 for(let i=1;i<=10;i++){
  p.actionT=(10-i)/60;
  if(i===10){m.strike=null;m.ball.owner=null;p.action='shot';p.actionDuration=p.actionT=.32}
  m.elapsed+=1/60;assert(a.draw(m));
  if(i===4||i===10){
   const hip=scene.getObjectByName('street-kit').skeleton.bones[1].getWorldPosition(new T.Vector3()).project(lastCamera);
   const center=scene.getObjectByName('match-ball').position.clone().project(lastCamera);
   const separation=Math.abs(center.x-hip.x)*container.clientWidth/2;
   assert(separation>=9,'lateral separation from hips, px '+separation);
  }
 }
 a.end();
}
// Check throw-in framing at both ends, including narrow phones with either camera.
{
const p={id:0,team:0,i:0,x:500,y:309,dx:0,dy:1,look:{},stats:[50,50,54,50,50],slide:0,skill:0,run:0,action:'throwIn',actionT:.78,actionDuration:.78};
const q={...p,i:1,id:1},r={...p,i:2,id:2};
const m={chase:true,cfg:{field:'grass',format:'team'},bounds:{l:-340,r:1340,t:-171,b:789},players:[p,q,r],active:0,ball:{x:520,y:309,z:70,power:0,owner:0},elapsed:1,trail:[],particles:[],throwIn:{id:0,near:1,far:2,age:0,wind:0,team:0}};
assert(a.begin(m));
for(const [w,h] of [[342,422],[970,580],[700,320],[320,525]])for(const chase of [true,false]){
 m.chase=chase; Object.assign(container,{clientWidth:w,clientHeight:h});
 let worst=[100,0,100,0],over=0;
 for(const side of [-1,1])for(const x of [-292,100,970,1292]){
 m.throwIn.side=side;let y=side===1?789:-171;
 Object.assign(p,{x,y:y+side*7});Object.assign(q,{x:Math.min(1254,Math.max(-254,x+(x>500?-94:96))),y:y-side*131});Object.assign(r,{x:Math.min(1254,x+221),y:309+side*52});
 Object.assign(m.ball,{x,y:y+side*13});m.elapsed+=2;m.out={placed:true,t:.93};a.draw(m);m.out=null;m.elapsed+=.1;a.draw(m);
 let n=a.targetPoint(q),f=a.targetPoint(r);
 for(const pt of [n,f,a.targetPoint(p)]){worst=[Math.min(worst[0],pt.x),Math.max(worst[1],pt.x),Math.min(worst[2],pt.y),Math.max(worst[3],pt.y)]}
 if(Math.abs(n.x-f.x)*w<8000&&Math.abs(n.y-f.y)*h<4700)over++;
 }
 assert(worst[0]>7&&worst[1]<93&&worst[2]>13&&worst[3]<91,'thrower and receivers in frame');
 assert.equal(over,0,'separate short and high touch targets');
}
a.end();
}
{
 const result=[];
 for(const [i,type] of ['Kind','Jugendlich','Erwachsen'].entries()){
  const body=['Schlank','Durchschnittlich','Kräftig'][i];
  const kit={...look,type,body,hat:['beanie','bucket','reverse'][i],neck:'gold',ears:'hoops',hair:'#f6cd65'};
  assert(a.preview(kit));
  const obj=scene.getObjectByName('street-kit');
  const uv=obj.geometry.attributes.uv;
  assert.equal(uv.count,obj.geometry.attributes.position.count);
  const kind=obj.geometry.attributes.kind,kinds=new Set(Array.from({length:kind.count},(_,i)=>kind.getX(i)));
  for(const k of [0,1,6,10,12])assert(kinds.has(k),'skin, shirt, hair, hat and metal in one draw');
  const sh={...T.ShaderLib.standard,uniforms:{}};
  obj.material.onBeforeCompile(sh);
  assert(sh.vertexShader.includes('attribute float kind')&&sh.fragmentShader.includes('metalnessFactor=id==12')&&sh.fragmentShader.includes('uNormal,vAt')&&!/#include <(map|metalnessmap|roughnessmap|normal)_fragment/.test(sh.fragmentShader.replace('#include <normal_fragment_begin>','')),'material channels linked');
  const root=obj.skeleton.bones[0];root.updateWorldMatrix(true,true);
  const height=obj.skeleton.bones[13].getWorldPosition(new T.Vector3()).y;
  result.push([height,obj.skeleton.bones[9].position.x*5,lastCamera.position.z]);
  a.closePreview();
 }
 for(const i of [1,2]){
  assert(result[i][0]>result[i-1][0]+.15&&result[i][1]>result[i-1][1]+.1,'different age and build');
  assert.equal(result[i][2],result[0][2],'fixed portrait lens');
 }
 // Ten faces that differ in shape and at rest, also for a wrong value in an old save.
 const seen=new Set();for(const face of ['0','1','2','3','4','5','6','7','8','9','x']){assert(a.preview({...look,face}));const o=scene.getObjectByName('street-kit'),v=o.geometry.attributes.position.array;let sum=0;for(let i=0;i<v.length;i+=7)sum+=Math.abs(v[i]);assert(Number.isFinite(sum));seen.add(sum.toFixed(3));a.closePreview()}
 assert.equal(seen.size,10,'ten different faces');
 assert(a.preview({...look,hat:'cap',neck:'silver',ears:'studs'}));a.closePreview();
}
{
 const p={id:0,team:0,i:0,x:685,y:273,dx:1,dy:0,look:{},stats:[50,50,54,50,50],slide:0,skill:0,run:0};
 const m={chase:true,cfg:{drill:'penalty',field:'grass',format:'duel'},bounds:{l:65,r:935,t:65,b:553},players:[p],active:0,ball:{x:733,y:309,z:0,power:0,owner:0},elapsed:1,trail:[],particles:[]};
 assert(a.begin(m));
 for(const [width,height] of [[342,422],[914,556],[320,490]]){
  Object.assign(container,{clientWidth:width,clientHeight:height});
  m.elapsed+=.1;assert(a.draw(m));
  const spot=new T.Vector3((733-500)*.045,.36,0).project(lastCamera);
  const arm=new T.Vector3((685-500)*.045,1.65,-.62).project(lastCamera);
  assert((spot.x-arm.x)*width/2>18,'ball visibly separated from the hand');
  for(const sign of [-1,1]){
   const pt=new T.Vector3((935-500)*.045,1.9,sign*76*.045).project(lastCamera);
   assert(Math.abs(pt.x)<.97&&Math.abs(pt.y)<.96,'penalty posts fit');
   const pick=a.pick(m,(1+pt.x)*width/2,(1-pt.y)*height/2);
   assert(pick.goal&&Math.abs(pick.y-309-sign*76)<.01,'touch targets high corners beyond mini-goal');
  }
 }
 a.end();
}
for(const [weather,prop] of [['night','lamp-strip'],['rain','rain']]){
 const p={id:0,team:0,i:0,x:470,y:309,dx:1,dy:0,look:{style:'wave'},stats:[50,50,54,50,50],slide:0,skill:0,run:0,actionDuration:.65};
 const m={chase:true,cfg:{weather,field:'cage',format:'duel'},bounds:{l:65,r:935,t:65,b:553},players:[p],active:0,ball:{x:490,y:309,z:0,power:0,owner:0},elapsed:1,trail:[],particles:[]};
 assert(a.begin(m));
 for(const act of ['chop','hocus','push','sombrero','around','reverse','heel','wall']){
  p.action=act;
  for(const time of [.58,.38,.12,0]){p.actionT=time;m.elapsed+=.1;assert(a.draw(m))}
 }
 assert(scene.getObjectByName(prop),weather+' is visible');
 p.slide=.35;p.run=1;p.action='slide';m.elapsed+=.11;assert(a.draw(m));
 p.run=3.3;p.x+=10;m.elapsed+=.11;assert(a.draw(m));
 assert(scene.getObjectByName('surface-traces').count>0,'visible slide marks');
 a.end();
}
{
 // Orthographic home scene. Check the actual foot bones of all three
 // body ages, both contacts and a queued high touch without a jump cut.
 let tick,now=1000;
 Object.assign(sandbox,{performance:{now:()=>now},cancelAnimationFrame(){},requestAnimationFrame(fn){tick=fn;return 1}});
 Object.assign(sandbox.window,{innerHeight:850,addEventListener(){},matchMedia:()=>({matches:false})});
 Object.assign(container,{clientWidth:355,clientHeight:223,getBoundingClientRect:()=>({top:85,bottom:308})});
 paint.createLinearGradient=()=>({addColorStop(){}});
 for(const type of ['Kind','Jugendlich','Erwachsen']){
  a.menuStage({type},false);
  assert(lastCamera.isOrthographicCamera);lastCamera.updateMatrixWorld(true);
  const ball=scene.getObjectByName('title-ball');
  const getToe=i=>{
   const knee=scene.getObjectByName('player-0').getObjectByName('knee-'+i);
   const ankle=knee.children.find(o=>Math.abs(o.position.y+.36)<.005);
   return ankle.localToWorld(new T.Vector3(0,.034,.116));
  };
  assert(ball&&scene.getObjectByName('clay-dust'));
  const advance=()=>{now+=40;tick(now)};
  let contacts=0,peak=0,prev=ball.position.clone(),old=1;
  for(let f=0;f<88;f++){
   if(f===7)container.onclick();
   advance();
   const y=ball.position.y;
   if(old>prev.y&&y>prev.y){
    const dist=Math.min(...[0,1].map(i=>getToe(i).distanceTo(prev)));
    assert(dist>.31&&dist<.72,'title ball above boot '+type+' '+dist);
    contacts++;
   }
   assert(ball.position.distanceTo(prev)<.67,'continuous ball motion');
   assert(Math.abs(ball.position.clone().project(lastCamera).y)<.83,'title ball inside frame');
   old=prev.y;peak=Math.max(y,peak);prev.copy(ball.position);
  }
  assert(contacts>=3&&peak>2.9,'alternating juggle and high touch '+type);
  a.stopStage();
 }
 assert(a.visitDistrict(container,{},0,null,[],{works:[0,1,2,3,4],fans:15,tag:'★',color:'#b41e80',cups:2}));
 assert(scene.getObjectByName('home-court'),'district projects');
 assert(scene.getObjectByName('neighbour-2'),'three challengers on the court');
 let arrived=false;
 a.districtWalk(3.5,5.29,()=>arrived=true);
 for(let i=0;i<30&&!arrived;i++){now+=50;tick(now)}
 assert(arrived);
 let clears=0;
 a.districtCourse((hits,seconds,done)=>{if(done)clears++;assert(hits<=6&&seconds>=0)});
 for(const [x,z] of [[-3.65,3.8],[3.3,1.8],[-1.85,-1.45],[3.2,-4.27],[-3.75,-4.3],[0,0]]){
  a.districtWalk(x,z);
  for(let i=0;i<21;i++){now+=50;tick(now)}
 }
 assert.equal(clears,1);let results=0;a.districtTargets((hits,n,done)=>{if(done)results=n});container.getBoundingClientRect=()=>({left:0,top:0,width:350,height:420});for(let i=0;i<5;i++){container.onpointerdown({clientX:157,clientY:141});for(let k=0;k<32;k++){now+=50;tick(now)}}assert.equal(results,5);a.stopStage();
}
// 0.48. The automatic quality follows measured frames on every renderer.
{
 let clock=0;sandbox.performance={now:()=>clock};
 const g={cfg:{field:'grass',format:'duel'},players:[{id:0,team:0,i:0,x:365,y:309,dx:1,dy:0,look:{},stats:[50,50,54,50,50],slide:0,skill:0,gk:false}],ball:{x:390,y:309,vx:0,vy:0,power:0},active:0,trail:[],particles:[],elapsed:1};
 const play=(ms,seconds)=>{for(let t=0;t<seconds*1000;t+=ms){clock+=ms;assert(a.draw(g))}};
 const fresh=()=>{a.setQuality('auto');assert(a.begin(g));clock+=9999};
 // Fewer pixels come at once. Giving up shadows waits for a break in play, but not forever.
 fresh();play(33.3,4);assert.equal(a.level,1,'fewer pixels at once');play(33.3,5);assert.equal(a.level,1,'no new shaders while the ball is in play');g.restart=1;play(33.3,.1);assert.equal(a.level,2,'the next break takes it');
 g.restart=0;fresh();play(33.3,16);assert.equal(a.level,2,'eight seconds at most');g.restart=1;
 fresh();play(16.7,12);assert.equal(a.level,0,'60 fps keeps the best picture');
 fresh();play(33.3,4);assert.equal(a.level,1,'30 fps lowers one level');
 play(16.7,9);assert.equal(a.level,1,'recovered rate stays');
 fresh();for(let i=0;i<6;i++){play(16.7,1.9);play(120,.12)}assert.equal(a.level,0,'single hitches are ignored');
 fresh();play(45,9.3);play(30,8);assert.equal(a.level,2,'slow devices reach the lowest level');
 fresh();play(33.3,30);assert.equal(a.level,0,'a capped display gets the good picture back');
 a.setQuality('film');clock+=9999;play(60,12);assert.equal(a.level,0,'a manual choice is respected');a.setQuality('auto');a.end();
}
// 0.50.1. After a missed chance both palms rest on the head, knees or hips,
// and the outside of the foot never swings the leg out of the hip.
{
 let clock=0;sandbox.performance={now:()=>clock};
 const p={id:0,team:0,i:0,x:365,y:309,vx:0,vy:0,dx:1,dy:0,look:{},stats:[50,50,54,50,50],slide:0,stun:0,skill:0,gk:false};
 const g={cfg:{field:'ash',format:'duel'},players:[p],ball:{x:700,y:309,vx:0,vy:0,power:0},active:0,trail:[],particles:[],elapsed:1};
 a.setQuality('high');assert(a.begin(g));
 const run=n=>{for(let i=0;i<n;i++){clock+=1000/60;g.elapsed+=1/60;if(p.actionT>0)p.actionT=Math.max(0,p.actionT-1/60);assert(a.draw(g))}};
 const rig=()=>{let kit;scene.traverse(o=>{if(!kit&&o.name==='street-kit'&&o.skeleton.bones.length>13)kit=o});scene.updateMatrixWorld(true);return kit.skeleton.bones};
 run(3);
 for(let way=0;way<3;way++){
  p.mood={kind:'regret',at:g.elapsed,way};run(54);
  const b=rig(),spot=(bone,x,y,z)=>b[bone].localToWorld(new T.Vector3(x,y,z)),size=b[0].getWorldScale(new T.Vector3()).y;
  for(const [elbow,knee,side] of [[10,3,1],[12,6,-1]]){
   const palm=spot(elbow,0,-.25,0),goal=way===0?spot(8,side*.25,.80,.07):way===1?spot(knee,0,.115,.08):spot(8,side*.17,.035,.035);
   assert(palm.distanceTo(goal)<.08*size,'palm rests on the body, way '+way+' side '+side+': '+palm.distanceTo(goal)/size);
  }
  p.mood=null;run(6);
 }
 let open=0,swung=0;
 Object.assign(p,{technique:'outside',action:'shot',actionSerial:1,actionDuration:.4,actionT:.4,actionDx:1,actionDy:0,contactAim:{x:p.x+9,y:p.y,z:10,time:.1}});
 for(let i=0;i<50;i++){run(1);if(i===6)p.contactAim=null;const hip=rig()[2].rotation;open=Math.max(open,Math.abs(hip.z));swung=Math.min(swung,hip.x)}
 assert(swung<-.3,'outside kick swings forward '+swung);
 assert(open<.4,'outside kick keeps the leg in the hip '+open);
 a.end();
}
// 0.51. A keeper holds the ball in both gloves, in the catch and while carrying.
{
 let clock=0;sandbox.performance={now:()=>clock};
 for(const team of [0,1]){
  const x=team?1200:-200,dir=team?-1:1;
  const p={id:13,team,i:3,x,y:309,vx:0,vy:0,dx:dir,dy:0,look:{},stats:[50,50,54,50,50],slide:0,stun:0,skill:0,gk:true};
  const g={cfg:{field:'ash',format:'team'},players:[p],ball:{x:x+dir*10,y:309,z:24,vx:0,vy:0,power:0,owner:13},active:13,trail:[],particles:[],elapsed:1};
  a.setQuality('high');assert(a.begin(g));
  const gloves=label=>{
   let kit;scene.traverse(o=>{if(!kit&&o.name==='street-kit'&&o.skeleton.bones.length>13)kit=o});scene.updateMatrixWorld(true);
   const ball=new T.Vector3((g.ball.x-500)*.045,.36+24*.045,0),hands=[10,12].map(i=>kit.skeleton.bones[i].localToWorld(new T.Vector3(0,-.25,0)));
   for(const h of hands)assert(h.distanceTo(ball)<.56,label+' glove on the ball '+h.distanceTo(ball));
   assert((hands[0].z-ball.z)*(hands[1].z-ball.z)<0,label+' one glove on each side');
  };
  const run=n=>{for(let i=0;i<n;i++){clock+=1000/60;g.elapsed+=1/60;if(p.actionT>0)p.actionT=Math.max(0,p.actionT-1/60);assert(a.draw(g))}};
  run(20);gloves('carried');
  Object.assign(p,{action:'save',actionSerial:1,actionDuration:.46,actionT:.46,actionDx:dir,actionDy:0});
  run(12);gloves('caught');a.end();
 }
}
console.log('Real Three.js scene graph: ' +rendered+' draws, 8 arena/format combinations, camera and training props; WebGL calls mocked.');
