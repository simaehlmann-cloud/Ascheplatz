/* The neighbourhood as a street at eye level. The player walks between real
   shop fronts, the camera follows, neighbours stand in front of the houses. */
(function(){'use strict';
const K=window.Arena3D?.kit;if(!K?.T)return;
const {T,PI,mat,mesh,box,cyl,character,applyPose,basePose,keyPose,swingAngle,clamp}=K;
const themes=[
 {sky:['#5b3f78','#d8576a','#ff9a56','#ffe1a0'],sun:0xffc58a,hemi:[0xffe6c4,0xa0708a],walls:['#c9694a','#e0a95c','#a8504c','#d98b62','#8f5a6e'],road:'#5b4d57',walk:'#b99a86',glow:'#ffd98a'},
 {sky:['#1e4668','#3d8fa3','#9ad0c0','#fdeec4'],sun:0xe6f4ff,hemi:[0xe2f6ff,0x6f8f9c],walls:['#3f7f86','#d9c9a4','#567a94','#c66d4c','#86a79b'],road:'#46545e',walk:'#a5aea8',glow:'#fff0b8'},
 {sky:['#150f35','#3a1f6b','#8a2f8f','#ff6fb0'],sun:0xb79bff,hemi:[0xcfc0ff,0x4c3a7c],walls:['#3d3170','#5a3a86','#2d4a7e','#6d2f6d','#3a2a58'],road:'#2a2745',walk:'#6d659a',glow:'#8ff4ff'}
];
// Every stop: where it stands, how wide it is, what the sign says.
const stops=[
 {id:'bike',x:-31,w:7,label:'U-Bahn'},{id:'kiosk',x:-22.5,w:8,label:'Kiosk',awn:['#ff5a3c','#fff3d8']},
 {id:'barber',x:-14,w:7.4,label:'Friseur',awn:['#2f7fd0','#fff3d8']},{id:'base',x:-5.8,w:7.6,label:'Zuhause'},
 {id:'court',x:4.5,w:11.5,label:'Bolzplatz'},{id:'club',x:15.8,w:10,label:'Vereinsheim'},
 {id:'boots',x:26,w:8.4,label:'Sneakerladen',awn:['#1fb79c','#fff3d8']},{id:'yard',x:34,w:6.4,label:'Hinterhof'},
 {id:'wall',x:42,w:9,label:'Graffitiwand'}
];
const FRONT=-5.2,MIN=-33,MAX=45;
let s=null;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]};
const texture=c=>{const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t};
const flat=c=>new T.MeshBasicMaterial({map:texture(c)});
const shade=(hex,k)=>'#'+new T.Color(hex).multiplyScalar(k).getHexString();
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}
// Goods in the windows are drawn, one picture per shop.
function goods(c,id,x,y,w,h,glow){
 c.fillStyle='#14233f';c.fillRect(x-7,y-7,w+14,h+14);
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,glow);g.addColorStop(1,'#e58b4a');c.fillStyle=g;c.fillRect(x,y,w,h);
 const col=['#e8432f','#2f7fd0','#38b98f','#ffd23f','#c77bff','#fff4d8'];
 if(id==='kiosk')for(let r=0;r<4;r++){c.fillStyle='#7a4a2a';c.fillRect(x,y+h*(r+1)/4-6,w,6);for(let i=0;i<w/21;i++){c.fillStyle=col[(i*3+r*2)%6];const k=26+(i*7+r*5)%13;c.fillRect(x+5+i*21,y+h*(r+1)/4-6-k,14,k)}}
 else if(id==='boots')for(let r=0;r<3;r++){c.fillStyle='#f4efe0';c.fillRect(x+8,y+h*(r+1)/3-10,w-16,7);for(let i=0;i<Math.floor(w/66);i++){const a=x+18+i*66,b=y+h*(r+1)/3-10;c.fillStyle=col[(i+r*2)%5];c.beginPath();c.moveTo(a,b);c.lineTo(a,b-29);c.lineTo(a+17,b-29);c.quadraticCurveTo(a+24,b-14,a+46,b-11);c.lineTo(a+46,b);c.fill();c.fillStyle='#fff';c.fillRect(a,b-5,46,5)}}
 else if(id==='barber'){for(let i=0;i<2;i++){const a=x+w*(.28+i*.45);c.fillStyle='#d8f3ff';c.beginPath();c.ellipse(a,y+h*.33,w*.15,h*.24,0,0,7);c.fill();c.strokeStyle='#8a5a35';c.lineWidth=7;c.stroke();c.fillStyle='#c63a3a';c.fillRect(a-w*.12,y+h*.62,w*.24,h*.17);c.fillRect(a-w*.12,y+h*.45,w*.05,h*.25);c.fillStyle='#39455e';c.fillRect(a-4,y+h*.79,8,h*.21)}}
 else{c.fillStyle='#fff6dc';c.fillRect(x,y,w*.2,h);c.fillRect(x+w*.8,y,w*.2,h);c.fillStyle='#4a7d4b';for(let i=0;i<6;i++){c.beginPath();c.arc(x+w*(.3+i*.08),y+h*.82-(i%2)*9,12,0,7);c.fill()}c.fillStyle='#a5532f';c.fillRect(x+w*.24,y+h*.86,w*.52,h*.14)}
 c.fillStyle='#ffffff2e';c.beginPath();c.moveTo(x+w*.1,y);c.lineTo(x+w*.3,y);c.lineTo(x+w*.1,y+h);c.lineTo(x-0,y+h);c.lineTo(x,y+h*.4);c.fill();
}
// 64 pixels per metre: brick, storeys with windows, door and shop window.
function facade(stop,color,floors,glow,n){
 const px=64,w=Math.round(stop.w*px),ground=4.3*px,storey=3.1*px,h=Math.round(ground+floors*storey+30),[k,c]=canvas(w,h),r=random(n*977+13);
 c.fillStyle=color;c.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=13)for(let x=(y/13%2)*-17;x<w;x+=34){const v=r();if(v<.34){c.fillStyle=v<.17?'#0000001c':'#ffffff17';c.fillRect(x+1,y+1,32,11)}}
 c.fillStyle='#00000026';c.fillRect(0,0,w,20);c.fillStyle=shade(color,1.22);c.fillRect(0,20,w,8);
 const cols=Math.max(2,Math.round(stop.w/2.6));
 for(let f=0;f<floors;f++)for(let i=0;i<cols;i++){
  const cx=w*(i+.5)/cols,y=30+f*storey+34,ww=70,hh=112,lit=r()<.5;
  c.fillStyle='#fff0d0';c.fillRect(cx-ww/2-9,y-9,ww+18,hh+18);c.fillStyle=lit?glow:'#27405f';c.fillRect(cx-ww/2,y,ww,hh);
  if(lit){c.fillStyle='#ffffff55';c.fillRect(cx-ww/2,y,ww*.24,hh);c.fillRect(cx+ww*.26,y,ww*.24,hh);if(r()<.4){c.fillStyle='#3a2a3c';c.beginPath();c.arc(cx,y+hh*.55,14,0,7);c.fill();c.fillRect(cx-19,y+hh*.67,38,hh*.33)}}
  else{c.fillStyle='#ffffff22';c.beginPath();c.moveTo(cx-ww/2,y+hh*.6);c.lineTo(cx+ww*.2,y);c.lineTo(cx+ww/2,y);c.lineTo(cx-ww/2,y+hh);c.fill()}
  c.fillStyle='#fff0d0';c.fillRect(cx-3,y,6,hh);c.fillRect(cx-ww/2,y+hh*.36,ww,5);
  c.fillStyle='#00000030';c.fillRect(cx-ww/2-12,y+hh+9,ww+24,8);
  if(r()<.5){c.fillStyle='#8a4a2e';c.fillRect(cx-ww/2-4,y+hh-4,ww+8,17);for(let q=0;q<7;q++){c.fillStyle=['#ff5a6e','#ffd04a','#ff8fd0','#57a65a'][q%4];c.beginPath();c.arc(cx-ww/2+4+q*11,y+hh-8,7,0,7);c.fill()}}
 }
 const top=h-ground;c.fillStyle=shade(color,.62);c.fillRect(0,top,w,ground);c.fillStyle='#fff0d0';c.fillRect(0,top-6,w,9);
 const door=w*.8,dw=92,dh=196;
 if(stop.id==='base'){goods(c,'home',w*.1,h-210,w*.42,130,glow)}else goods(c,stop.id,w*.07,h-222,w*.55,178,glow);
 c.fillStyle='#14233f';c.fillRect(door-dw/2-8,h-dh-8,dw+16,dh+8);c.fillStyle=stop.awn?.[0]||'#2c8f83';c.fillRect(door-dw/2,h-dh,dw,dh);
 c.fillStyle=glow;c.fillRect(door-dw/2+13,h-dh+14,dw-26,88);c.fillStyle='#ffd23f';c.beginPath();c.arc(door+dw/2-15,h-74,6,0,7);c.fill();
 c.fillStyle='#00000040';c.fillRect(0,h-9,w,9);
 return [k,w/px,h/px,door/px-w/px/2];
}
function signboard(text,color,w=4.2){
 const [k,c]=canvas(Math.round(w*110),112);c.fillStyle='#0f1d38';c.fillRect(0,0,k.width,112);c.strokeStyle=color;c.lineWidth=8;c.strokeRect(7,7,k.width-14,98);
 c.textAlign='center';c.textBaseline='middle';let size=68;do{c.font='italic 1000 '+size+'px system-ui';size-=4}while(c.measureText(text).width>k.width-44);c.fillStyle='#fff3d0';c.fillText(text,k.width/2,60);
 return flat(k);
}
function ground(world,t){
 const [k,c]=canvas(1024,512),r=random(77);
 // From the houses to the camera: pavement, kerb, road.
 c.fillStyle=t.walk;c.fillRect(0,0,1024,250);
 for(let y=0;y<250;y+=42)for(let x=(y/42%2)*-32;x<1024;x+=64){c.fillStyle=r()<.5?'#ffffff12':'#0000000f';c.fillRect(x+1,y+1,62,40)}
 c.fillStyle=shade(t.walk,1.18);c.fillRect(0,250,1024,16);c.fillStyle='#00000045';c.fillRect(0,266,1024,9);
 c.fillStyle=t.road;c.fillRect(0,275,1024,237);
 for(let i=0;i<2600;i++){c.fillStyle=r()<.5?'#ffffff0d':'#00000014';c.fillRect(r()*1024,275+r()*237,2+r()*5,2)}
 c.fillStyle='#ffe9b8';for(let i=0;i<8;i++)c.fillRect(i*128+20,400,72,8);
 c.fillStyle='#00000030';c.beginPath();c.ellipse(700,336,30,18,0,0,7);c.fill();
 const map=texture(k);map.wrapS=T.RepeatWrapping;map.repeat.x=9;
 const g=mesh(new T.PlaneGeometry(126,14),new T.MeshStandardMaterial({map,roughness:.95}),6,0,FRONT+6.4,world);g.rotation.x=-PI/2;g.receiveShadow=true;
}
function sky(world,t,zone){
 const [k,c]=canvas(1024,512),g=c.createLinearGradient(0,0,0,400),r=random(zone*51+9);
 t.sky.forEach((v,i)=>g.addColorStop(i/3,v));c.fillStyle=g;c.fillRect(0,0,1024,512);
 c.fillStyle=zone===2?'#fff':'#ffffff44';for(let i=0;i<(zone===2?130:26);i++){const x=r()*1024,y=r()*230;zone===2?c.fillRect(x,y,2,2):c.fillRect(x,y,40+r()*110,3+r()*4)}
 for(let row=0;row<2;row++){c.fillStyle=['#00000022','#00000038'][row];for(let x=0;x<1024;){const w=18+r()*50,h=300+row*36-r()*70;c.fillRect(x,h,w,512-h);x+=w}}
 const map=texture(k);map.wrapS=T.RepeatWrapping;map.repeat.x=2.6;const m=mesh(new T.PlaneGeometry(190,42),new T.MeshBasicMaterial({map,fog:false}),6,14,-34,world);m.name='sky';
}
function bolzplatz(world,x,w,color,works){
 const o=new T.Group();o.position.set(x,0,FRONT);world.add(o);
 const post=mat(0x8fa3b0,.5),[k,c]=canvas(512,512);c.fillStyle='#c2603c';c.fillRect(0,0,512,512);const r=random(5);for(let i=0;i<1500;i++){c.fillStyle=r()<.5?'#e78a5a55':'#8d3d2955';c.fillRect(r()*512,r()*512,3+r()*8,3)}
 c.strokeStyle='#ffeccb';c.lineWidth=7;c.strokeRect(24,24,464,464);c.beginPath();c.arc(256,490,120,PI,0);c.stroke();c.strokeRect(150,24,212,110);
 mesh(new T.PlaneGeometry(w,15),new T.MeshStandardMaterial({map:texture(k)}),0,.02,-7.5,o).rotation.x=-PI/2;
 // Chain link as one see-through picture, the gate stays open.
 const [f,d]=canvas(128,128);d.strokeStyle='#d7e4ea';d.lineWidth=3;for(let i=-128;i<128;i+=21){d.beginPath();d.moveTo(i,0);d.lineTo(i+128,128);d.moveTo(i+128,0);d.lineTo(i,128);d.stroke()}
 for(const [px,pw,pz,ry] of [[-w*.33,w*.34,0,0],[w*.33,w*.34,0,0],[0,w,-15,0]]){
  const map=texture(f);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(pw/1.2,3);
  const p=mesh(new T.PlaneGeometry(pw,3.6),new T.MeshBasicMaterial({map,transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false}),px,1.9,pz,o);p.rotation.y=ry;
  box(pw,.09,.09,post,px,3.7,pz,o);for(const e of [-.5,.5])box(.11,3.75,.11,post,px+pw*e,1.87,pz,o);
 }
 window.Street3D.prop('tor',o,0,0,-13.4,.8,0);
 const has=i=>works.includes(i);
 if(has(2))for(const [bx,bz,bw,by] of [[0,-14.7,w-.4,0],[-w/2+.2,-7.6,14,PI/2],[w/2-.2,-7.6,14,PI/2]]){const b=box(bw,.95,.14,mat(new T.Color(color).getHex()),bx,.48,bz,o);b.rotation.y=by}
 if(has(0)){const map=texture(f);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(9,3);mesh(new T.PlaneGeometry(w,4),new T.MeshBasicMaterial({map,color:0x57f0d0,transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:false}),0,5.6,-15,o);for(const e of [-.5,.5])box(.12,7.6,.12,post,w*e,3.8,-15,o)}
 if(has(3))for(const e of [-1,1]){cyl(.09,.13,8,post,e*(w/2-.4),4,-5,o);box(1.5,.8,.2,new T.MeshBasicMaterial({color:0xfffbe0}),e*(w/2-.7),8,-4.9,o)}
 if(has(4))for(let row=0;row<3;row++){box(w*.8,.5,.9,mat([0xe2674a,0xd2553d,0xb8452f][row]),0,.25+row*.5,-17-row*.9,o)}
 const flag=signboard('ASCHEPLATZ',color,5.4);mesh(new T.PlaneGeometry(4.4,.92),flag,0,4.35,.06,o);for(const e of [-1.95,1.95])box(.12,4.7,.12,post,e,2.35,0,o);
}
// Where the player stood last, kept after the street closes for a match.
let spot=null;
function clear(){if(!s)return;const h=s;spot=h.hero.group.position.x;s=null;cancelAnimationFrame(h.raf);K.disposeObject(h.world);h.sun.shadow.map?.dispose();K.stage.gpu.shadowMap.enabled=false;h.el.onpointerdown=h.el.onpointermove=h.el.onpointerup=h.el.onpointercancel=h.el.onkeydown=h.el.onkeyup=null;
 K.stage.el.appendChild(K.stage.gpu.domElement);K.stage.w=0}
const quiet=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
// Jump close to a far stop, then walk the last steps.
function go(id,arrive){
 if(!s)return arrive?.();
 const f=s.folk.find(a=>a.info.key===id),x=f?f.group.position.x-1.6:s.doors[id];if(x==null)return arrive?.();
 focus(null);const p=s.hero.group.position,far=x-p.x;
 if(Math.abs(far)>7){p.x=x-Math.sign(far)*5;s.camX=p.x}
 if(quiet()){p.x=x;s.camX=x;arrive?.();return}
 walk(x,f?f.group.position.z+.7:FRONT+1.5,arrive);
}
// The camera goes to the shop window while its list is open below.
function focus(id){if(s){s.focus=id?stops.find(v=>v.id===id)||null:null;if(id){s.goal=null;s.stick=null}}}
// Dialogue on the pavement. The first look is the player.
function scene(looks){
 const h=s;if(!h)return;
 if(h.talk){for(const a of h.talk.cast){a.group.removeFromParent();K.disposeObject(a.group)}h.talk=null}
 for(const a of [h.hero,h.passer,...h.folk])a.group.visible=!looks;
 for(const o of h.front)o.visible=!looks;if(h.quest)h.quest.visible=!looks;
 if(!looks)return;
 h.goal=h.stick=null;h.focus=null;
 const n=looks.length-1,x=clamp(h.hero.group.position.x,-14,30);
 const cast=looks.map((look,i)=>{
  const a=character({id:60+i,team:i?1:0,i,look:{...look}},h.world),spot=!i?[-1.5,.4]:n===1?[1.5,0]:[[.2,-1],[1.8,-.85],[3.2,0],[5.2,1.6]][i-1];
  a.ring.visible=a.marker.visible=false;a.cast.visible=!h.sun.castShadow;a.group.position.set(x+spot[0],0,FRONT+3.4+spot[1]);return a;
 });
 h.talk={cast,who:0,other:1,speaking:false,at:null};
}
function speak(i){const k=s?.talk;if(!k)return;if(i==null)k.speaking=false;else{k.who=Math.max(0,i);k.speaking=true;if(i>0)k.other=i}}
function playTalk(h,dt,t){
 const k=h.talk,who=k.cast[k.who]||k.cast[0],q=who.group.position;
 k.cast.forEach((a,i)=>{
  const p=a.group.position,at=i===k.who?k.cast[i?0:k.other||1]?.group.position||q:q,yaw=Math.atan2(at.x-p.x,at.z-p.z+(i===k.who?2.2:1.6));
  a.group.rotation.y=k.at?swingAngle(a.group.rotation.y,yaw,Math.min(1,dt*7)):yaw;
  const v=basePose(0,0,t+i*1.7,{},a,0);
  if(i===k.who&&k.speaking){const beat=Math.sin(t*5.1),slow=Math.sin(t*2.3);v.rax=-.55-.28*beat;v.rey=-1.05+.22*slow;v.raz=-.34-.12*slow;v.lax=-.28+.16*slow;v.ley=-.8;v.laz=.26;v.tw=(v.tw||0)+.09*slow;v.bx=(v.bx||0)+.035*beat}
  applyPose(a,v);
 });
 const side=q.x<k.cast[0].group.position.x+.5?-1:1,to=new T.Vector3(q.x-side*1.05,2.5,q.z+6.4),look=new T.Vector3(q.x-side*.45,1.75,q.z),e=k.at&&!quiet()?Math.min(1,dt*5.5):1;
 k.at=k.at||to.clone();k.look=k.look||look.clone();k.at.lerp(to,e);k.look.lerp(look,e);h.cam.position.copy(k.at);h.cam.lookAt(k.look);
}
// opts: look, zone, home, locals [{id,name,look,x}], quest, words(id), onNear, onEnter, start
function open(el,opts){
 const st=K.stage;if(!st)return false;K.stopStage();clear();
 const zone=opts.zone||0,t=themes[zone],world=new T.Scene();world.background=new T.Color(t.sky[1]);world.fog=new T.Fog(new T.Color(t.sky[2]),24,60);
 world.add(new T.HemisphereLight(t.hemi[0],t.hemi[1],.85));const sun=new T.DirectionalLight(t.sun,1.9);sun.position.set(-8,12,10);world.add(sun,sun.target);
 const soft=!['fast','eco'].includes(window.Arena3D.quality);
 if(soft){const q=sun.shadow;sun.castShadow=true;q.mapSize.set(1024,1024);q.radius=3;q.bias=-.0005;q.normalBias=.03;Object.assign(q.camera,{left:-9,right:9,top:8,bottom:-8,near:2,far:40});q.camera.updateProjectionMatrix()}
 st.gpu.shadowMap.enabled=soft;st.gpu.shadowMap.type=T.PCFSoftShadowMap;
 sky(world,t,zone);ground(world,t);
 const words=opts.words||(x=>x),color=opts.home?.color||'#d4fc61',doors={};
 const [rk,rc]=canvas(1024,192),rr=random(zone*13+3);
 for(let x=0;x<1024;){const w=70+rr()*70,h=95+rr()*85;rc.fillStyle=shade(t.walls[Math.floor(rr()*5)],.62);rc.fillRect(x,192-h,w,h);rc.fillStyle=shade(t.walls[4],.4);rc.fillRect(x-2,192-h,w+4,7);
  for(let y=192-h+20;y<175;y+=30)for(let q=x+12;q<x+w-18;q+=26){rc.fillStyle=rr()<.35?t.glow:'#00000040';rc.fillRect(q,y,12,17)}x+=w}
 const rowMap=texture(rk);rowMap.wrapS=T.RepeatWrapping;rowMap.repeat.x=2;
 mesh(new T.PlaneGeometry(112,10.5),new T.MeshBasicMaterial({map:rowMap,transparent:true,fog:false}),6,5.2,-25,world).name='row';
 stops.forEach((v,n)=>{
  doors[v.id]=v.x;
  if(v.id==='court'){bolzplatz(world,v.x,v.w,color,opts.home?.works||[]);return}
  if(v.id==='club'){
   K.clubHouse(world,opts.home?.house||0,color,v.x,FRONT-1.9,2.05);
   return;
  }
  const front=window.KiezPictures?.['s'+zone+'-'+v.id];
  if(front){
   const map=new T.TextureLoader().load(front);map.encoding=T.sRGBEncoding;map.anisotropy=8;
   const tall=!['wall','bike'].includes(v.id);
   if(tall){box(v.w+.5,.34,.8,mat(0xffeccb),v.x,8.05,FRONT-.2,world);box(v.w+.3,1.7,3,mat([0x9c4a35,0x6b5563,0x7c3c34][(n+zone)%3]),v.x,8.9,FRONT-1.9,world).rotation.x=-.5}
   mesh(new T.PlaneGeometry(v.w,8),new T.MeshBasicMaterial({map,alphaTest:.5,toneMapped:false}),v.x,4,FRONT,world).name='front-'+v.id;
   box(v.w-.1,v.id==='wall'?4.6:v.id==='bike'?5.1:7.95,4.4,mat(shade(t.walls[n%5],.6)),v.x,v.id==='wall'?2.3:v.id==='bike'?2.55:3.97,FRONT-2.3,world);
   const own=v.id==='wall'&&opts.home?.paint?.();
   if(own)mesh(new T.PlaneGeometry(8.2,3.28),flat(own),v.x,2.5,FRONT+.03,world);
   else mesh(new T.PlaneGeometry(4.3,.98),signboard(words(v.label),v.awn?.[0]||color),v.x+(v.awn?-v.w*.155:v.id==='base'?-v.w*.16:0),v.id==='wall'?2.6:v.id==='bike'?4.5:v.id==='yard'?4.45:4.5,FRONT+.1,world).name='sign-'+v.id;
   if(v.id==='wall')for(let i=0;i<5;i++)cyl(.13,.13,.42,mat([0xff5a3c,0x38e0b8,0xffc42e,0x3fa9ff,0xc77bff][i]),v.x-2+i*.42,.21,FRONT+.5+(i%2)*.24,world);
   doors[v.id]=v.id==='wall'||v.id==='bike'||v.id==='yard'?v.x:v.x+v.w*.3;
   return;
  }
  if(v.id==='wall'){
   const own=opts.home?.paint?.();box(v.w,4.6,.5,mat(0x8b5a4a),v.x,2.3,FRONT-.3,world);box(v.w+.2,.2,.7,mat(0xffe9c4),v.x,4.7,FRONT-.3,world);
   if(own)mesh(new T.PlaneGeometry(8.2,3.28),flat(own),v.x,2.35,FRONT-.03,world);
   else mesh(new T.PlaneGeometry(5.6,1.1),signboard(words('Graffitiwand'),color,5.4),v.x,2.5,FRONT-.03,world);
   for(let i=0;i<5;i++)cyl(.13,.13,.42,mat([0xff5a3c,0x38e0b8,0xffc42e,0x3fa9ff,0xc77bff][i]),v.x-2+i*.42,.21,FRONT+.5+(i%2)*.24,world);
   return;
  }
  if(v.id==='bike'){
   const blue=mat(0x20386b),o=new T.Group();o.position.set(v.x,0,FRONT-.4);world.add(o);
   box(6.4,.3,3.4,blue,0,3.9,-.6,o);for(const e of [-3,3])box(.35,3.9,3.2,blue,e,1.95,-.6,o);box(5.7,3.8,.1,new T.MeshBasicMaterial({color:0x101a30}),0,1.9,-2,o);
   for(let i=0;i<7;i++)box(5.4,.16,.42,mat([0xe6dcc8,0xcfc4b0,0xb0a594,0x8f867a,0x6d675f,0x4d4a48,0x302f33][i]),0,.42-.2*i+.1,.55-i*.36,o);
   box(5.4,.08,.08,mat(0xffd23f),0,2.2,-1.9,o);mesh(new T.PlaneGeometry(4.6,1),signboard(words('U-Bahn'),'#ffd23f',4.4),0,4.6,1.05,o);
   return;
  }
  const arch=v.id==='yard',[k,w,h,door]=facade(v,t.walls[n%5],2+(n*7+zone)%2,t.glow,n+zone*20);
  mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:texture(k),roughness:.9}),v.x,h/2,FRONT,world);
  box(w,h,5,mat(shade(t.walls[n%5],.7)),v.x,h/2,FRONT-2.52,world);box(w+.35,.32,.6,mat(0xffeccb),v.x,h+.1,FRONT+.05,world);
  doors[v.id]=v.x+door;
  if(arch){box(4.3,3.9,.12,new T.MeshBasicMaterial({color:0x141a30}),v.x,1.95,FRONT+.04,world);box(4.7,.34,.3,mat(0xffeccb),v.x,4,FRONT+.1,world);for(const e of [-2.25,2.25])box(.34,4,.3,mat(0xffeccb),v.x+e,2,FRONT+.1,world);
   mesh(new T.PlaneGeometry(3.6,2.9),new T.MeshBasicMaterial({color:0xe88a4e}),v.x,1.6,FRONT+.11,world);window.Street3D.prop('tor',world,v.x,0,FRONT+.5,.42,0);doors[v.id]=v.x}
  if(v.awn)for(let i=0;i<9;i++){const a=box(w*.62/9,.07,1.35,mat(new T.Color(v.awn[i%2]).getHex()),v.x-w/2+w*.05+(i+.5)*w*.62/9,3.55,FRONT+.62,world);a.rotation.x=.34}
  const sign=mesh(new T.PlaneGeometry(4.3,.98),signboard(words(v.label),v.awn?.[0]||color),v.x+(v.awn?-.6:0),v.awn?4.45:arch?4.75:4.4,FRONT+.13,world);sign.name='sign-'+v.id;
  if(v.id==='kiosk'){for(let i=0;i<3;i++){box(.95,.5,.7,mat(0x9a6a3c),v.x-2.6+i*1.05,.25,FRONT+.75,world);for(let j=0;j<6;j++)mesh(new T.SphereGeometry(.13,7,5),mat([0xe8432f,0xffb52e,0x57a65a][i]),v.x-2.95+i*1.05+(j%3)*.3,.56,FRONT+.6+(j>2?.28:0),world)}}
  if(v.id==='barber')for(let i=0;i<7;i++)cyl(.17,.17,.2,mat([0xe8432f,0xffffff,0x2f7fd0][i%3]),v.x+w/2-.45,2+i*.2,FRONT+.35,world);
 });
 for(const [x,z] of [[-27,2.1],[-10,2.1],[10.6,2.1],[30.5,2.1]]){
  const iron=mat(0x1c2a44);cyl(.07,.1,4.6,iron,x,2.3,FRONT+1.5,world);box(.9,.12,.3,iron,x+.35,4.6,FRONT+1.5,world);box(.6,.08,.24,new T.MeshBasicMaterial({color:new T.Color(t.glow)}),x+.45,4.51,FRONT+1.5,world);
 }
 const trees=[];for(const x of [-18.1,-1.7,21.3,37.3])trees.push(window.Street3D.prop('baum_b',world,x,0,FRONT+1.4,1.5,x));
 for(const [x,n] of [[-8.6,0],[23.4,1]])window.Street3D.prop('requisiten/Bank',world,x,0,FRONT+.9,1.3,0);
 // Bunting across the street.
 for(let n=0;n<44;n++){const x=-34+n*1.9,f=mesh(new T.ConeGeometry(.2,.42,3),new T.MeshBasicMaterial({color:[0xffd23f,0xff5a3c,0x38e0b8,0xfff3d0][n%4]}),x,6.4-.75*Math.sin((n%11)/10*PI),FRONT+2.6,world);f.rotation.z=PI}
 const hero=character({id:0,team:0,i:0,look:opts.look},world);hero.ring.visible=hero.marker.visible=false;hero.cast.visible=true;
 hero.group.position.set(opts.start!=null?doors[opts.start]??opts.start:-1.5,0,FRONT+4.7);
 hero.group.rotation.y=.35;
 const folk=(opts.locals||[]).map((p,i)=>{const a=character({id:40+i,team:1,i:i+1,look:p.look},world);a.group.position.set(p.x,0,FRONT+3+(i%2)*.6);a.ring.visible=a.marker.visible=false;a.cast.visible=true;a.info=p;return a});
 const passer=character({id:70,team:1,i:3,look:{shirt:'#4aa3df',hat:'reverse'}},world);passer.ring.visible=passer.marker.visible=false;passer.group.position.z=FRONT+5.4;
 for(const a of [hero,passer,...folk])a.cast.visible=!soft;
 const cam=new T.PerspectiveCamera(46,.8,.1,120);
 el.appendChild(st.gpu.domElement);
 let quest=null;const asked=folk.find(a=>a.info.quest);
 if(asked){quest=new T.Group();quest.position.set(asked.group.position.x,3.35,asked.group.position.z);const m=new T.MeshBasicMaterial({color:0xffd23f});cyl(.17,.08,.5,m,0,.2,0,quest);mesh(new T.SphereGeometry(.1,10,8),m,0,-.2,0,quest);world.add(quest)}
 s={el,world,quest,sun,front:trees,hero,folk,passer,cam,doors,trees,opts,yaw:.35,stride:0,zoom:0,goal:null,stick:null,near:null,last:0,camX:hero.group.position.x,raf:0};
 controls(el);tick(performance.now());return true;
}
function controls(el){
 const ray=new T.Raycaster();
 el.onpointerdown=e=>{if(!s)return;el.setPointerCapture?.(e.pointerId);s.stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,moved:false}};
 el.onpointermove=e=>{const k=s?.stick;if(!k||k.id!==e.pointerId)return;k.dx=clamp((e.clientX-k.x)/52,-1,1);k.dy=clamp((e.clientY-k.y)/52,-1,1);if(Math.hypot(k.dx,k.dy)>.22){k.moved=true;s.goal=null;if(s.focus){focus(null);s.opts.onLeave?.()}}};
 el.onkeydown=e=>keys(e,true);el.onkeyup=e=>keys(e,false);
 el.onpointercancel=()=>{if(s)s.stick=null};
 el.onpointerup=e=>{
  const k=s?.stick;if(!k)return;s.stick=null;if(s.talk){s.opts.onTap?.();return}if(k.moved)return;
  // A tap: walk to the person or the house under the finger.
  const r=el.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),s.cam);
  const p=new T.Vector3(),o=ray.ray;
  for(const a of s.folk){const q=a.group.position,hit=o.closestPointToPoint(p.set(q.x,1.4,q.z),new T.Vector3());if(hit.distanceTo(p)<1.15){walk(q.x-1.5,q.z+.5,()=>s?.opts.onEnter('talk',a.info));return}}
  if(o.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),p)&&p.z>FRONT+.4&&p.z<9){walk(p.x,p.z);return}
  if(o.intersectPlane(new T.Plane(new T.Vector3(0,0,1),-FRONT),p)){const v=stops.find(v=>Math.abs(v.x-p.x)<v.w/2);if(v&&p.y<8)walk(s.doors[v.id],FRONT+1,()=>s?.opts.onEnter(v.id))}
 };
}
// Arrow keys walk, Enter opens what is near.
function keys(e,on){
 if(!s)return;const m={ArrowLeft:['x',-1],ArrowRight:['x',1],ArrowUp:['z',-1],ArrowDown:['z',1]}[e.key];
 if(m){e.preventDefault();s.keys=s.keys||{x:0,z:0};s.keys[m[0]]=on?m[1]:0}
 else if(on&&e.key==='Enter'){e.preventDefault();enter()}
}
function enter(){const n=s?.near;if(n)s.opts.onEnter(n.kind,n.info)}
function walk(x,z,arrive){if(s)s.goal={x:clamp(x,MIN,MAX),z:clamp(z,FRONT+.9,FRONT+6),arrive}}
function tick(now){
 const h=s;if(!h)return;h.raf=requestAnimationFrame(tick);
 if(document.hidden||now-h.last<(window.Arena3D.quality==='eco'?32:15))return;
 const dt=clamp((now-h.last)/1000,0,.05),t=now/1000;h.last=now;
 const sx=h.talk?h.talk.cast[0].group.position.x:h.camX;h.sun.position.set(sx-8,12,FRONT+13);h.sun.target.position.set(sx,0,FRONT+3);
 const gpu=K.stage.gpu,w=h.el.clientWidth,b=h.el.clientHeight;if(!w||!b)return;
 if(h.w!==w||h.b!==b){gpu.setSize(w,b,false);h.w=w;h.b=b;h.cam.aspect=w/b;h.cam.fov=w<b?48:36;h.cam.updateProjectionMatrix()}
 if(h.talk){h.cam.clearViewOffset();playTalk(h,dt,t);gpu.render(h.world,h.cam);return}
 const p=h.hero.group.position;let dx=0,dz=0;
 if(h.stick?.moved){dx=h.stick.dx;dz=h.stick.dy}
 else if(h.keys?.x||h.keys?.z){dx=h.keys.x;dz=h.keys.z;h.goal=null}
 else if(h.goal){dx=h.goal.x-p.x;dz=h.goal.z-p.z;const d=Math.hypot(dx,dz);if(d<.14){const go=h.goal.arrive;h.goal=null;dx=dz=0;go?.();if(s!==h)return}else{const k=Math.min(1,d/1.1+.25);dx*=k/d;dz*=k/d}}
 const v=Math.min(1,Math.hypot(dx,dz)),step=dt*8.2;
 if(v>.05){p.x=clamp(p.x+dx*step,MIN,MAX);p.z=clamp(p.z+dz*step,FRONT+.9,FRONT+6);h.yaw=Math.atan2(dx,dz);h.stride+=v*step*1.55}
 h.hero.group.rotation.y=swingAngle(h.hero.group.rotation.y,h.yaw,Math.min(1,dt*13));
 applyPose(h.hero,basePose(v*.85,h.stride,t,{},h.hero,0));
 for(const [i,a] of h.folk.entries()){
  const q=a.group.position,near=Math.hypot(p.x-q.x,p.z-q.z)<4.2;a.group.rotation.y=swingAngle(a.group.rotation.y,near?Math.atan2(p.x-q.x,p.z-q.z+1):.25-.5*(i%2),Math.min(1,dt*6));
  const u=basePose(0,0,t+i*2,{},a,0);if(near){u.rax=-2.5;u.raz=-.35;u.rey=-.4+.45*Math.sin(t*8)}applyPose(a,u);
 }
 h.passer.group.visible=!quiet();const run=(t*2.2)%84;h.passer.group.position.x=-34+run;h.passer.group.rotation.y=PI/2;applyPose(h.passer,basePose(.45,t*3.4,t,{},h.passer,0));
 for(const tree of h.trees)tree.rotation.z=.02*Math.sin(t*1.4+tree.position.x);
 // Nearest door or person, for the button below.
 let near=null,best=2.6;
 for(const a of h.folk){const d=Math.hypot(p.x-a.group.position.x,p.z-a.group.position.z);if(d<best){best=d;near={kind:'talk',info:a.info}}}
 if(!near)best=1.9;
 if(!near)for(const v of stops){const d=Math.abs(p.x-h.doors[v.id]);if(d<best&&p.z<FRONT+5.4){best=d;near={kind:v.id,label:v.label}}}
 const key=near?near.kind+(near.info?.id??''):'';h.near=near;if(key!==h.key){h.key=key;h.opts.onNear?.(near)}
 // With a list open the shop front moves into the upper part of the picture.
 const f=h.focus,e=quiet()?1:Math.min(1,dt*4.2);h.zoom+=((f?1:0)-h.zoom)*e;
 h.camX+=((f?f.x:p.x+Math.sin(h.yaw)*1.1*v)-h.camX)*e;
 const u=h.zoom;h.cam.position.set(h.camX,3.1,FRONT+3.6+(w<b?10.6:9.6)-u*2);h.cam.lookAt(h.camX,2.75+u*.1,FRONT);
 if(u>.01)h.cam.setViewOffset(w,b,0,b*.27*u,w,b);else h.cam.clearViewOffset();
 if(h.quest){h.quest.position.y=3.35+.12*Math.sin(t*3.4);h.quest.rotation.y=.6*Math.sin(t*2)}
 gpu.render(h.world,h.cam);
}
// Shows the focused shop at once, used after something in it changed.
function settle(){if(s?.focus){s.zoom=1;s.camX=s.focus.x}}
window.StreetWalk={settle,open,close:clear,walk,go,focus,scene,speak,enter,get x(){return s?s.hero.group.position.x:spot},get active(){return !!s},get state(){return s}};
})();
