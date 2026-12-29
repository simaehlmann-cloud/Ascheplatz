'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const T=require('../www/vendor/three.min.js');let rendered=0,scene,lastCamera;
class FakeRenderer {
 constructor(){this.domElement={addEventListener(){},remove(){}};this.capabilities={getMaxAnisotropy:()=>8};this.size=new T.Vector2()}
 setPixelRatio(){} getSize(v){return v.copy(this.size)} setSize(x,y){this.size.set(x,y)}
 render(s,c){scene=s;lastCamera=c;assert(s instanceof T.Scene);assert(c instanceof T.PerspectiveCamera);s.traverse(o=>assert(Number.isFinite(o.position.x)&&Number.isFinite(o.position.y)&&Number.isFinite(o.position.z)));rendered++}
 dispose(){}
}
T.WebGLRenderer=FakeRenderer;
const paint=new Proxy({}, {get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
const container={clientWidth:960,clientHeight:590,appendChild(){},classList:{add(){},remove(){}}};
const sandbox={window:{THREE:T,devicePixelRatio:1},document:{getElementById:()=>container,createElement:()=>({getContext:()=>paint})},console};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,'../www/js/arena3d.js'),'utf8'),sandbox);
const a=sandbox.window.Arena3D;
for(const field of ['grass','ash','hall','cage'])for(const format of ['team','duel']){
 const p={id:0,team:0,i:0,x:365,y:309,dx:1,dy:0,look:{skin:'#c78962',shirt:'#d4fc61'},stats:[50,50,54,50,50],slide:0,skill:0,gk:false};
 const q={...p,id:10,team:1,x:620,dx:-1};
 const g={cfg:{field,format},players:[p,q],ball:{x:390,y:309,vx:90,vy:0,power:1},active:0,trail:[{x:380,y:309,p:true}],particles:[],elapsed:1};
 assert(a.begin(g));assert(a.draw(g));assert(scene.children.length>15);assert(lastCamera.aspect>1);let toon=0,ink=0;scene.traverse(o=>{if(o.material?.isMeshToonMaterial)toon++;if(o.material?.side===T.BackSide)ink++});assert(toon>40&&ink>20,'articulated comic models');assert(lastCamera.fov>=42&&lastCamera.fov<=85);g.cinematic={type:'goal',team:0,t:.5,x:935};assert(a.draw(g));p.x+=8;g.cinematic=null;for(const act of ['shot','power','slide','hook','trick','save','bump','pass']){p.action=act;p.actionT=.23;assert(a.draw(g))}g.cinematic={type:'goal',team:0,t:.45,x:935,replay:Array.from({length:20},(_,i)=>({x:700+i*12,y:300,p:true}))};assert(a.draw(g));a.end();assert(!a.ready)
}
let g={cfg:{field:'ash',format:'duel',drill:'slalom'},players:[{id:0,team:0,i:0,x:145,y:309,dx:1,dy:0,look:{},stats:[50,50,50,50,50],slide:0,skill:0}],active:0,cones:[{x:250,y:205},{x:365,y:409}],drillCount:0,ball:{x:165,y:309,vx:0,vy:0,power:0},elapsed:1,trail:[],particles:[]};assert(a.begin(g));assert(a.draw(g));a.end();
const look={skin:'#a47d61',hair:'#392615',shirt:'#37d7c6',type:'Jugendlich',body:'Schlank',appearance:'Mädchen / Frau'};
assert(a.preview(look));let first=scene;let avatar;scene.traverse(o=>{if(o.isGroup&&!avatar)avatar=o});assert(avatar);const old=avatar.rotation.y;a.turnPreview(Math.PI/4);assert.notEqual(avatar.rotation.y,old);assert(a.preview({...look,shirt:'#e8a127'}));assert.equal(scene,first);a.closePreview();
console.log('Real Three.js scene graph: ' +rendered+' draws, 8 arena/format combinations, camera and training props; WebGL calls mocked.');

