/* Ascheplatz: original, procedural 3D arcade arenas. No external images or network. */
(function(){
'use strict';
const T=window.THREE;if(T?.ColorManagement)T.ColorManagement.legacyMode=false;let renderer=null,scene=null,camera=null,field=null,players=new Map(),ball=null,halo=null,cones=[],tackleRing=null,container=null,ready=false,worldKey='',shadow=null,fx=null,lastDraw=null;
const scale=.045, X=x=>(x-500)*scale,Z=y=>(y-309)*scale, PI=Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const palette={grass:{surface:0x286d42,margin:0x27463b,wall:0x30423c,light:0xfff3cf},ash:{surface:0xae6040,margin:0x604130,wall:0x685044,light:0xffdb9e},hall:{surface:0x2456b4,margin:0x0d1526,wall:0xa9c3c4,light:0xe4eeff},cage:{surface:0x526d69,margin:0x263e42,wall:0x365a5c,light:0xbce8ef}};
function mat(c,rough=.8){return new T.MeshStandardMaterial({color:c,roughness:rough})}
function mesh(g,m,x=0,y=0,z=0,parent=scene){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
function box(w,h,d,m,x,y,z,parent=scene){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent)}
function cyl(a,b,h,m,x,y,z,parent=scene){return mesh(new T.CylinderGeometry(a,b,h,10),m,x,y,z,parent)}
function line(a,b,m,parent=scene){const v=new T.Vector3(...a),w=new T.Vector3(...b),o=new T.Mesh(new T.CylinderGeometry(.035,.035,v.distanceTo(w),5),m);o.position.copy(v).add(w).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize());parent.add(o);return o}
// Bake wear and long shadows once per pitch, using the seeded field generator.
// No shadow-map passes or additional per-frame geometry on mobile.
function streetSurface(g,id,rnd){
 const ash=id==='ash';
 function patch(x,y,w,h,tint,alpha){
  g.fillStyle=tint;g.globalAlpha=alpha;g.beginPath();
  g.ellipse(x,y,w,h,(rnd()-.5)*.24,0,PI*2);g.fill();
 }
 if(ash){
  for(let i=0;i<580;i++)patch(rnd()*1024,rnd()*576,12+rnd()*72,5+rnd()*24,i%2?'#672f2b':'#ffb166',.052);
  for(const [x,y] of [[48,288],[976,288],[512,288],[120,288],[904,288]]){
   for(let i=0;i<150;i++){
    const dx=(rnd()+rnd()-1)*96,dy=(rnd()+rnd()-1)*92;
    patch(x+dx,y+dy,5+rnd()*22,2+rnd()*10,'#ffc079',.08);
   }
  }
  for(let i=0;i<7000;i++)patch(rnd()*1024,rnd()*576,.5+rnd()*1.7,.45+rnd(),i%3?'#763427':'#ffd699',.28);
  for(let i=0;i<450;i++){
   const x=rnd()*1024,y=rnd()*576,angle=rnd()*PI;
   g.strokeStyle=i%2?'#793a2d':'#ffe6b0';g.globalAlpha=.25;g.lineWidth=.85;
   g.beginPath();g.arc(x,y,rnd()*10+6,angle,angle+.6+rnd());g.stroke();
  }
 }else{
  for(const x of [22,1002,512])for(let i=0;i<180;i++)patch(x+90*(rnd()+rnd()-1),288+106*(rnd()+rnd()-1),rnd()*12,rnd()*6,'#dac079',.095);
  for(let i=0;i<2500;i++)patch(rnd()*1024,rnd()*576,rnd()*2,.8,'#b1da74',.18);
 }
 // Faceted foliage at the far touchline, matching the direction of sunlight.
 for(const x of [30,156,765,921,1000]){
  for(let i=0;i<17;i++)patch(x+rnd()*98-48,rnd()*36-12,16+rnd()*22,9+rnd()*22,'#1b2434',.065);
 }
 g.globalAlpha=1;
}
// Screen printed court graphics. All markings share the same UVs as the wear.
function paintCourt(g,id,format){
 const street=id==='cage'||id==='hall',duel=format==='duel';
 const ink=id==='cage'?'#10253b':id==='hall'?'#14327f':id==='ash'?'#802d27':'#174736';
 const pop=id==='cage'?'#65ffe3':id==='hall'?'#ffe34d':'#fff4ce';
 g.save();
 for(const x of [0,1024]){
  g.save();g.translate(x,288);if(x)g.scale(-1,1);
  const a=duel?74:150,b=duel?58:157;
  g.fillStyle=ink;g.globalAlpha=street?.52:.16;g.fillRect(0,-b,a,b*2);
  // A real penalty arc centred on the spot, clipped at the area.
  const behind=duel?18:38,radius=duel?40:76,arc=Math.acos(behind/radius);
  g.beginPath();g.arc(a-behind,0,radius,-arc,arc);g.fill();
  g.lineWidth=2.8;g.strokeStyle=id==='hall'?'#ffe34d':'#f7ecd4';g.globalAlpha=.96;g.stroke();
  g.fillStyle='#f7ecd4';g.beginPath();g.arc(a-behind,0,3.8,0,PI*2);g.fill();
  if(!street){g.restore();continue}
  for(const s of [-1,1]){
   g.save();g.scale(1,s);
   g.globalAlpha=street?.82:.35;g.fillStyle=pop;
   g.fillRect(0,b+9,26,4);g.fillRect(a-24,b+9,30,4);g.fillRect(a+6,b-18,3,31);
   if(street){
    // Colour-coded wall lanes and a halftone fade at each corner.
    g.fillStyle=x?'#ff814d':pop;g.globalAlpha=.64;
    for(let i=0;i<24;i++)for(let j=0;j<8;j++){
     g.beginPath();g.arc(10+8*i,279-j*8,(1-i/24)*(1-j/8)*3.6,0,PI*2);g.fill();
    }
    g.transform(1,0,-.55,1,145,0);
    for(let i=0;i<7;i++)g.fillRect(204+i*23,265,14,17);
    g.fillRect(364,278,112,4);
   }
   g.restore();
  }
  g.restore();
 }
 g.translate(512,288);g.rotate(PI*.5);
 g.fillStyle=ink;g.globalAlpha=street?.65:.28;
 g.beginPath();g.arc(0,0,90,0,PI*2);g.fill();
 if(street)for(let i=0;i<2;i++){
  g.rotate(PI);g.fillStyle=pop;g.globalAlpha=street?.68:.27;
  for(let k=0;k<4;k++){
   g.beginPath();g.moveTo(-26+15*k,-79);g.lineTo(-18+15*k,-79);
   g.lineTo(3+15*k,-100-(3-k)*14);g.closePath();g.fill();
  }
 }
 // Offset ink registration on the lightning insignia.
 for(const offset of [5,0]){
  g.save();g.translate(offset,offset);
  g.fillStyle=offset?ink:pop;g.globalAlpha=street?.84:.24;
  g.beginPath();for(const [x,y] of [[-8,-57],[43,-57],[4,-9],[40,-9],[-32,62],[-9,12],[-42,12]])g.lineTo(x,y);
  g.closePath();g.fill();g.restore();
 }
 g.restore();
}
function pitchMaterial(id,format){
 const size=128,grain=new Float32Array(size*size),n=new Uint8Array(size*size*4),r=new Uint8Array(n.length);
 const hall=id==='hall',grass=id==='grass';
 let seed=873;
 for(let i=0;i<grain.length;i++)grain[i]=((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const sample=(x,y)=>grain[(y&127)*128+(x&127)];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,v=sample(x,y),dx=sample(x-1,y)-sample(x+1,y),dy=sample(x,y-1)-sample(x,y+1);
  n[i]=128+dx*(hall?4:52);n[i+1]=128+dy*(grass?28:hall?15:52);n[i+2]=n[i+3]=255;
  r[i+1]=hall?63+22*v:id==='cage'?171+43*v:175+76*v;r[i+3]=255;
 }
 function tile(data){
  const t=new T.DataTexture(data,size,size,T.RGBAFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(10,6);t.generateMipmaps=true;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
 }
 const m=new T.MeshStandardMaterial({map:texture(id,format),normalMap:tile(n),roughnessMap:tile(r),roughness:1});
 m.normalScale.setScalar(id==='cage'?.32:.65);
 m.color.setScalar(id==='hall'?.36:.45);
 // This three.js applies the colour map's repeat to every map, so a tiled grain has to be tiled here;
 // otherwise its 128 texels stretch over the whole pitch and read as blurred stains.
 const tiled=(sh,chunk)=>{sh.fragmentShader=sh.fragmentShader.replace(`#include <${chunk}>`,T.ShaderChunk[chunk].replace(/(texture2D\( *(?:roughnessMap|normalMap), *)vUv/g,'$1vUv*vec2(16.,9.)'))};
 // Grain, blades and grit are rendered in Blender, once per ground, as a seamless tile.
 // Until the picture is decoded the ground keeps its plain colour instead of turning dark.
 const ready={value:0};
 const grit=painted(id)?picture('boden-'+id,()=>{ready.value=1}):null;
 if(grit){grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());m.userData.grit=grit}
 m.onBeforeCompile=sh=>{
  tiled(sh,'roughnessmap_fragment');tiled(sh,'normal_fragment_maps');
  if(!grit)return;
  sh.uniforms.uGrit={value:grit};sh.uniforms.uReady=ready;
  sh.fragmentShader='uniform sampler2D uGrit;uniform float uReady;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 ground=vUv*vec2(16.,9.);
    float fine=texture2D(uGrit,ground).r+.5*texture2D(uGrit,ground.yx*2.37+.19).r+.2*texture2D(uGrit,ground.yx*.283+.37).r-.85;
    diffuseColor.rgb*=1.+uReady*fine*${id==='ash'?'1.15':'.95'};`);
 };
 m.customProgramCacheKey=()=>'boden-'+id;
 return m;
}
function softDisc(){
 const data=new Uint8Array(64*64*4).fill(255);
 for(let i=0;i<4096;i++)data[i*4+3]=255*Math.max(0,1-((i%64-31.5)**2+(Math.floor(i/64)-31.5)**2)/1024)**3;
 const tex=new T.DataTexture(data,64,64);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
}
function lamp(x,y,z){
 const glow=new T.Sprite(new T.SpriteMaterial({map:softDisc(),color:0xffe6bc,opacity:.38,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 glow.position.set(x,y,z);glow.scale.set(8,4.4,1);scene.add(glow);
}
function texture(id,format){const c=document.createElement('canvas'),fine=lean()?1:2;c.width=1024*fine;c.height=576*fine;const g=c.getContext('2d');g.scale(fine,fine);const colors={grass:['#337d50','#398657','#214e42'],ash:['#bb6041','#e4945a','#823732'],hall:['#2a63c8','#2c67cd','#2358b6'],cage:['#435664','#62808b','#2d3949']}[id];g.fillStyle=colors[0];g.fillRect(0,0,1024,576);if(id==='grass'){for(let i=0;i<10;i++){g.fillStyle=i%2?colors[1]:colors[0];g.fillRect(i*102.4,0,102.4,576)}}else if(id==='hall'){for(let i=0;i<4;i++){g.fillStyle=i%2?colors[1]:colors[0];g.fillRect(0,i*144,1024,144)}}let seed=741;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;for(let i=0;i<(id==='hall'?9000:25000);i++){g.globalAlpha=.07+rnd()*.15;g.fillStyle=rnd()>.5?colors[1]:colors[2];g.fillRect(rnd()*1024,rnd()*576,1+rnd()*3,1+rnd()*2)}g.globalAlpha=1;
if(id==='ash'||id==='grass')streetSurface(g,id,rnd);
else{
 // Years of boots: long pale scratches, short scuffs and a few dark rubber marks.
 g.lineCap='round';
 for(let i=0;i<(id==='hall'?900:0);i++){
  const x=rnd()*1024,y=rnd()*576,a=rnd()*6.3,l=5+rnd()**3*64,b=(rnd()-.5)*l*.5;
  g.strokeStyle=i%9?'#a9ccff':'#101f4a';g.globalAlpha=.07+rnd()*.20;g.lineWidth=.35+rnd()*.8;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5-Math.sin(a)*b,y+Math.sin(a)*l*.5+Math.cos(a)*b,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();
 }
}
if(id==='cage'){
 for(let i=0;i<9300;i++){
  g.fillStyle=i%2?'#b9cccd':'#191e2f';g.globalAlpha=.04+rnd()*.12;
  g.fillRect(rnd()*1024,rnd()*576,1+rnd()*4,.8+rnd());
 }
}
g.globalAlpha=1;
paintCourt(g,id,format);
g.strokeStyle=id==='hall'?'#ffe34d':'#f7ecd4';g.lineWidth=3.5;g.strokeRect(2,2,1020,572);g.beginPath();g.moveTo(512,0);g.lineTo(512,576);g.stroke();g.beginPath();g.ellipse(512,288,78,78,0,0,PI*2);g.stroke();g.fillStyle='#eee6cf';g.beginPath();g.arc(512,288,4,0,PI*2);g.fill();for(const x of [0,1024]){if(format==='duel'){g.strokeRect(x===0?0:950,230,74,116)}else{g.strokeRect(x===0?0:874,131,150,314);g.strokeRect(x===0?0:970,210,54,156)}}// Oblique shadows at the edge make the playing surface sit below the fencing.
for(let i=0;i<62;i++){
 g.fillStyle='#0c152d';g.globalAlpha=.29*(1-i/62)**2;
 g.fillRect(0,i,1024,1);g.fillRect(0,575-i,1024,1);
 g.fillRect(i,i,1,576-i*2);g.fillRect(1023-i,i,1,576-i*2);
}
if(id==='cage'){
 g.fillStyle='#0a1634';g.globalAlpha=.22;
 g.beginPath();g.moveTo(0,0);g.lineTo(1024,0);g.lineTo(1024,75);g.lineTo(0,36);g.fill();
 for(let i=0;i<20;i++){g.beginPath();g.moveTo(i*56,48);g.lineTo(i*56+4,48);g.lineTo(i*56-66,126);g.lineTo(i*56-70,126);g.fill()}
}
g.globalAlpha=1;
const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex}
let crowdStep=null;
const nets=[];
let fence=null;
// A hard ball shakes the chain-link beside the impact; the posts stay put.
function rattle(g){
 if(!fence)return;
 const f=g.boardFlash,t=f?g.elapsed-f.at:9,{pos,base}=fence;
 const on=t>=0&&t<1.1&&!g.cinematic;
 if(!on&&!fence.moving)return;
 pos.array.set(base);fence.moving=on;
 if(on){
  const sx=X(g.bounds.r)/19.575,x=X(f.x)/sx,side=Math.sign(Z(f.y))||1,force=clamp((f.force??500)/900,.25,1);
  for(let i=0;i<base.length;i+=3){
   if(base[i+2]*side<0)continue;
   const d=Math.abs(base[i]-x),k=((base[i]+19.575)%2.9)/2.9,hold=Math.sin(PI*clamp(k,0,1))*Math.sin(PI*clamp((base[i+1]-.5)/3.4,0,1));
   if(d>7)continue;
   pos.array[i+2]+=side*.62*force*hold*Math.exp(-d*d*.075)*Math.sin(Math.max(0,t-d*.035)*21)*Math.exp(-t*3.6);
  }
 }
 pos.needsUpdate=true;
}
function makeGoal(x,z,half){
 const h=half<2.8?1.125:2.205;
 const goal=window.Street3D.prop('tor',scene,x,0,z,1,-Math.sign(x)*PI/2);
 goal.name='goal-frame';
 const trim=mat(x>0?0xff532c:0x00d2c8,.35);
 for(const side of [-1,1]){
  for(const yy of [.10,.29,.98])cyl(.105/half,.105/half,.095,trim,side,yy,0,goal);
  const contact=mesh(new T.PlaneGeometry(1.7/half,1.15),new T.MeshBasicMaterial({map:softDisc(),transparent:true,opacity:.65,color:0x07121b,depthWrite:false}),side,.017,0,goal);
  contact.rotation.x=-PI/2;
 }
 goal.scale.set(half,h/1.2,1.58);
 // Subdivide both sets of cords at the same knots so a strike can flex
 // only its local patch of net. The crossbar, uprights and base stay fixed.
 const points=[];
 goal.traverse(m=>{if(m.material?.name==='netz')m.visible=false});
 const knot=(i,j)=>[i/10-1,1.104*j/10,-.85+.04*j];
 for(let i=0;i<=20;i++){
  for(let j=0;j<=10;j++){
   if(j<10)points.push(...knot(i,j),...knot(i,j+1));
   if(i<20)points.push(...knot(i,j),...knot(i+1,j));
  }
  points.push(...knot(i,10),i/10-1,1.2,0);
 }
 for(let n=0;n<=10;n++){
  const v=n/10,y=1.104*v,b=-.85+.4*v;
  for(const s of [-1,1])points.push(s,y,b,s,v*1.2,0);
 }
 for(const s of [-1,1])for(let n=1;n<5;n++){
  const t=n/5;points.push(s,0,-.85*t,s,1.2-.096*t,-.45*t);
 }
 const meshNet=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(points,3);
 meshNet.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
 const cord=new T.LineSegments(meshNet,new T.LineBasicMaterial({color:0xe9f9ff,transparent:true,opacity:.48,depthWrite:false}));
 cord.name='goal-net';goal.add(cord);
 nets.push({line:cord,pos,base:pos.array.slice(),sign:Math.sign(x),half,h,flex:false});
}
function billow(cine,replay,b){
 for(const net of nets){
  const hit=(cine?.live||replay&&cine.impact&&cine.t>=cine.impact.start)&&net.sign===(cine.team? -1:1);
  if(!hit&&!net.flex)continue;
  const {pos,base,sign,half,h}=net;
  pos.array.set(base);net.flex=!!hit;
  if(hit){
   const t=cine.live?cine.live.t/cine.live.duration:clamp((cine.t-cine.impact.start)/((cine.replayTime||.95)-cine.impact.start),0,1);
   const cx=sign*Z(cine.impact.y??b.y)/half,cy=(.36+(cine.impact.z??b.z)*scale)*1.2/h;
   const force=cine.impact.force??.7,amp=.16+.55*force;
   for(let i=0;i<base.length;i+=3){
    const u=base[i],v=base[i+1];
    if(base[i+2]>=0||v<=0||v>=1.103||Math.abs(u)>=.999)continue;
    const d=Math.hypot((u-cx)*half,(v-cy)*h/1.2);
    // Tension reaches neighbouring knots later. The second, smaller lobe
    // returns through the fabric. The attachments never move.
    const age=clamp((t-.18-d*(.15-.065*force))/.82,0,1);
    const pulse=Math.sin(PI*Math.pow(age,.74))+(.10+.16*force)*Math.sin(3*PI*age);
    const weight=Math.min(1,v*4,(1.104-v)*5,6*(1-Math.abs(u)));
    const wake=Math.sin(PI*t)*Math.exp(-((d-4*age)**2)*3);
    pos.array[i+2]-=amp*weight*(pulse*Math.exp(-d*d*.68)-.21*wake);
   }
  }
  pos.needsUpdate=true;
 }
}
function matchBall(parent=scene){
 const g=new T.IcosahedronGeometry(.36,4),p=g.attributes.position,colors=[];
 const ico=new T.IcosahedronGeometry(1,0),centers=[];
 for(let i=0;i<ico.attributes.position.count;i++){
  const v=new T.Vector3().fromBufferAttribute(ico.attributes.position,i).normalize();
  if(!centers.some(q=>q.distanceTo(v)<.01))centers.push(v);
 }
 ico.dispose();
 const ink=new T.Color('#142133'),white=new T.Color('#fffbed');
 for(let i=0;i<p.count;i+=3){
  const n=new T.Vector3();
  for(let k=0;k<3;k++)n.add(new T.Vector3().fromBufferAttribute(p,i+k));
  n.normalize();const col=centers.some(v=>v.dot(n)>.95)?ink:white;
  for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const o=mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.5}),0,.36,0,parent);
 // A second pass appears only where nearer geometry obscures the ball.
 // The ball remains readable even behind the dribbler in the forward view.
 const ghost=mesh(g,new T.MeshBasicMaterial({
  transparent:true,opacity:.72,depthWrite:false,depthFunc:T.GreaterDepth,
  color:0xfffcde,toneMapped:false
 }),0,0,0,o);
 ghost.name='occluded-ball';ghost.renderOrder=5;

 return o;
}
// End stand is visible in the forward camera. Leave the near end clear.
function terrace(id,bounds,shirt){
 const far=X(bounds.r),width=Z(bounds.b)*2;
 const hall=id==='hall',grass=id==='grass';
 const band=mat(hall?0x152642:0x274555),cap=mat(0xf6ab52),rail=mat(0x53636b);
 box(width+12,.35,9,band,far+6.1,-.22,0).rotation.y=PI/2;
 const fans=new T.Group();scene.add(fans);
 fans.position.set(far+4,0,0);fans.rotation.y=-PI/2;
 const seats=[],count=Math.floor((width+3)/.93);
 for(let row=0;row<(hall?4:2);row++){
  box(1.02,.52*(row+1),width+4,band,far+4+row,.26*(row+1),0);
  for(let i=0;i<count;i++){
   if(i%11===5||Math.sin(i*37+row)>.87)continue;
   seats.push([new T.Vector3((i-(count-1)/2)*.93,.52*(row+1),-row),0,i%5<2,false]);
  }
 }
 const endStep=window.Street3D.crowd(fans,id,shirt,seats),sideStep=crowdStep;
 crowdStep=(g,dt)=>{sideStep(g,dt);endStep(g,dt)};
 box(.15,.55,width+4,band,far+3,.27,0);
 box(.2,.07,width+4,cap,far+3,.58,0);
 for(const side of [-1,1]){
  const z=side*(width*.47);
  cyl(.085,.15,9,rail,far+5,4.5,z);
  box(.24,1.26,3.1,band,far+5,9,z);
  lamp(far+4.7,9,z);
  for(const yy of [8.72,9.28])box(.06,.36,2.88,new T.MeshBasicMaterial({color:new T.Color(4,3.8,2.7),toneMapped:false}),far+4.85,yy,z);
 }
 if(hall){
  box(.4,14,width+10,band,far+8,7,0);
  for(let i=-2;i<=2;i++)box(.1,2.2,3.6,new T.MeshBasicMaterial({color:0x9fd6ea}),far+7.7,8,i*5);
 }else{
  skyline(id,far,width);
 }
 boards(id,far,width);
}
// The far skyline wraps the world. The nearer houses, trusses, lamps,
// railings and people below it remain 3D so they move at different speeds.
function skyline(id,far,width){
 const day=id==='grass',ash=id==='ash';
 const paper=document.createElement('canvas');paper.width=4096;paper.height=512;
 const g=paper.getContext('2d');
 let seed=339;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const ramp=day?['#2087b5','#59bdda','#b2e2e4','#fff4d6']:ash?['#694471','#e26556','#ff9d47','#ffeda3']:['#302b64','#7856a2','#f07375','#ffd293'];
 for(let y=0;y<512;y++){
  const t=clamp(y/343,0,.999)*3,i=Math.floor(t);
  const c=new T.Color(ramp[i]).lerp(new T.Color(ramp[i+1]),t-i);
  g.fillStyle='#'+c.getHexString();g.fillRect(0,y,4096,1);
 }
 const sun=918;
 function disc(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()}
 if(!day){
  for(let i=12;i>0;i--)disc(sun,257,38+i*10,'rgba(255,215,119,.052)');
  disc(sun,257,43,'#fff6b8');
 }
 for(let i=0;i<320;i++){
  const x=rnd()*4096,y=40+rnd()*245,w=18+rnd()*126;
  g.fillStyle=i%3?'#fff5ce4c':'#58376020';g.beginPath();
  g.moveTo(x,y);g.lineTo(x+w*.6,y-rnd()*8);g.lineTo(x+w,y-2);g.lineTo(x+w*.25,y+3);g.fill();
 }
 for(let row=0;row<2;row++){
  g.fillStyle=day?['#a3c4c6','#7495a2'][row]:['#aa5965','#64435b'][row];
  for(let x=0;x<4096;){
   const w=12+rnd()*57,h=310+row*24-rnd()*37;
   g.fillRect(x,h,w,512-h);
   if(rnd()<.42)g.fillRect(x+w*.17,h-12,w*.18,14);
   if(rnd()<.15)g.fillRect(x+4,h-35,3,36);
   x+=w-1;
  }
 }
 const tex=new T.CanvasTexture(paper);tex.encoding=T.sRGBEncoding;
 const sky=mesh(new T.CylinderGeometry(82,82,61,72,1,true),new T.MeshBasicMaterial({map:tex,side:T.BackSide,fog:false,toneMapped:false}),0,11,0);
 sky.name='district-sky';
 // Batch all brickwork, roofs, window frames, sills and parapets.
 const pieces=[],d=new T.Object3D();
 const add=(x,y,z,sx,sy,sz,col,roll=0)=>{
  d.position.set(x,y,z);d.scale.set(sx,sy,sz);d.rotation.set(roll,0,0);d.updateMatrix();
  pieces.push([d.matrix.clone(),new T.Color(col)]);
 };
 const ink=day?'#344d60':'#282239',glow=day?'#fff9e3':'#ffb453';
 const paint=day?['#a37f66','#798d94','#9b6b51','#d0b894']:['#593444','#7e4145','#34516b','#784e50','#56405f'];
 let x=far+16;
 for(let i=-8;i<=8;i++){
  const z=i*6.6,side=Math.abs(i);
  const h=side<3?2.45+rnd()*1.25:4+rnd()*6;
  const depth=x+rnd()*3;
  if(!painted(id)){
  add(depth,h*.5,z,6,h,6.52,paint[(i+12)%paint.length]);
  add(depth,h,z,6.24,.24,6.65,ink);
  add(depth-.12,h+.18,z,6.29,.12,6.6,day?'#fee0af':'#ff8b4d');
  if(i%2)add(depth-1,h+.58,z-.5,1.5,1.12,2.1,ink);
  for(let y=1.35;y<h-.55;y+=1.84)for(let k=-2;k<=2;k+=2){
   add(depth-3.04,y,z+k,.13,1.22,1.25,ink);
   add(depth-3.12,y-.61,z+k,.2,.08,1.35,'#c38468');
   if(rnd()<.54)add(depth-3.115,y+.14,z+k,.04,.68,.94,rnd()<.52?glow:'#7295a0');
  }
  }
  if(day||side>1&&i%2===0)window.Street3D.prop(i%2?'baum_a':'baum_b',scene,far+9,0,i*5,2.6+.6*Math.sin(i*9),i);
 }
 if(painted(id)){
  houseRow(scene,day?'tag':'eve',far+13.4,-1.2,0,-PI/2,112);
  houseRow(scene,day?'tag':'eve',0,-.2,width*.5+14.2,PI,far*2+24);
 }
 if(!day){
  // Ruhr district winding tower with twin wheels and diagonal steel bracing.
  const x=far+11,z=-9.5,c='#211e32';
  for(let i of [-1,1]){
   add(x,4.35,z+2*i,.45,9.3,.32,c,i*.21);
   add(x,4.6,z+3.45*i,.26,10.75,.22,c,i*.52);
   const wheel=mesh(new T.TorusGeometry(.92,.13,6,24),mat(0x282133),x-.55,9.5,z+i*1.14);
   wheel.rotation.y=PI/2;
   for(let j=0;j<4;j++)add(x-.58,9.5,z+i*1.14,.12,1.83,.07,c,j*PI/4);
  }
  for(let j=0;j<5;j++){
   add(x,1.6*j+.53,z,.34,.19,5.75-j*.7,c);
   if(j<4)for(let k of [-1,1])add(x,1.6*j+1.32,z,.17,Math.hypot(1.6,5-j*.7),.12,c,k*Math.atan((5-j*.7)/1.6));
  }
  add(x,8.35,z,1.44,.58,5.28,c);add(x,10.7,z,1.39,.24,5.15,c);
  for(let i=0;i<3;i++){
   const h=7+i*1.45;
   add(far+19,h/2,16+i*1.45,.75,h,.75,'#533447');
   add(far+19,h-.46,16+i*1.45,.78,.28,.78,glow);
  }
 }
 // Continue the residential street down the exposed touchline.
 // All facades share the existing brickwork draw call.
 if(!painted(id))for(let i=0;i<10;i++){
  const bx=(i-4.5)*(far*2+10)/10,z=width*.50+16+rnd()*3;
  const w=(far*2+10)/10-.18,h=3.25+Math.floor(rnd()*4)*1.8;
  add(bx,h*.5,z,w,h,4,paint[i%paint.length]);
  add(bx,h,z,w+.14,.26,4.24,ink);
  add(bx,h+.47,z,1.35,.72,1.4,ink);
  add(bx,.94,z-2.03,1.21,1.94,.11,ink);
  for(let yy=1.42;yy<h-.45;yy+=1.8)for(const k of [-1,1]){
   const xx=bx+k*w*.289;
   add(xx,yy,z-2.04,1.16,1.17,.12,ink);
   add(xx,yy-.59,z-2.15,1.28,.085,.29,day?'#eedabd':'#a66a60');
   if(rnd()>.32)add(xx,yy+.13,z-2.12,.91,.72,.07,rnd()<.56?glow:'#79a1aa');
  }
 }
 const buildings=new T.InstancedMesh(new T.BoxGeometry(),mat(0xffffff),pieces.length);
 pieces.forEach(([mx,col],i)=>{buildings.setMatrixAt(i,mx);buildings.setColorAt(i,col)});
 buildings.name='brickwork';buildings.frustumCulled=false;scene.add(buildings);
 // Pennants on a sagging cable. Each triangle has two visible sides.
 const xyz=[],colors=[];
 for(let i=0;i<38;i++){
  const t=i/38,u=(i+.94)/38;
  const point=s=>[far+5,6.85-1.42*Math.sin(s*PI),width*.97*(s-.5)];
  const a=point(t),b=point(u),tip=point((t+u)*.5);
  tip[0]-=.19;tip[1]-=.43-(i%3)*.035;
  const tint=new T.Color(['#ff7357','#33cabf','#ffe899','#ffe7db'][i%4]);
  xyz.push(...a,...b,...tip);
  for(let j=0;j<3;j++)colors.push(tint.r,tint.g,tint.b);
 }
 const flags=new T.BufferGeometry();
 flags.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 flags.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 mesh(flags,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
}
function boards(id,far,width){
 const c=document.createElement('canvas');c.width=2048;c.height=100;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#141e32';ctx.fillRect(0,0,2048,100);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='italic 1000 75px sans-serif';
 for(let i=0;i<4;i++){
  const ink=['#ff9750','#aef458','#46e7d4','#fff1d2'][i],left=i*512;
  ctx.fillStyle=ink;
  for(let k=0;k<3;k++){
   const p=left+k*21;
   ctx.beginPath();ctx.moveTo(p,96);ctx.lineTo(p+36,4);ctx.lineTo(p+50,4);ctx.lineTo(p+14,96);ctx.fill();
  }
  ctx.fillText(i%2?'BOLZPLATZ':'ASCHEPLATZ',left+285,56,399);
 }
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
 // Leave a quiet, high-contrast backing directly behind the net.
 const lane=4.65;
 const panel=(width+4)/2-lane;
 const sign=new T.MeshBasicMaterial({map:tex,toneMapped:false});
 for(const side of [-1,1]){
  const patch=new T.PlaneGeometry(panel,.9);
  const uv=patch.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.5+(side>0?.5:0));
  const stripe=mesh(patch,sign,far+2.7,.46,side*(lane+panel/2));
  stripe.rotation.y=-PI/2;
 }
 box(.14,.92,lane*2,mat(0x162638),far+2.8,.46,0);
}
// Pavers, drains and the painted apron are part of the ground outside the
// lines. They remain continuous behind both goals in the high defending view.
function apron(id){
 const c=document.createElement('canvas');c.width=1536;c.height=1024;
 const g=c.getContext('2d'),green=id==='grass',ash=id==='ash';
 let seed=123;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 g.fillStyle=green?'#375841':ash?'#6a4940':'#303542';g.fillRect(0,0,1536,1024);
 const tiles=green?['#43664c','#496e50','#416449']:ash?['#91614d','#966650','#865c4a']:['#4e5562','#575c68','#515361'];
 for(let y=0;y<1024;y+=36){
  for(let x=y%72?-24:0;x<1536;x+=48){
   g.fillStyle=tiles[Math.floor(rand()*tiles.length)];g.fillRect(x,y,47,35);
   g.fillStyle='#ffdeae20';g.fillRect(x,y,47,1);
  }
 }
 for(let i=0;i<8000;i++){
  g.fillStyle=i%2?'#17284230':'#f8d3b322';
  g.fillRect(rand()*1536,rand()*1024,rand()*6+.8,rand()*2+.45);
 }
 g.strokeStyle='#202332';g.lineWidth=7;g.strokeRect(250,220,1036,584);
 g.strokeStyle='#efcf8e';g.lineWidth=2;g.strokeRect(244,214,1048,596);
 for(let i=0;i<25;i++){
  g.fillStyle='#e7d4be80';
  g.fillRect(245+i*42,129,24,3);g.fillRect(245+i*42,890,24,3);
  if(i<14){g.fillRect(135,226+i*42,3,24);g.fillRect(1398,226+i*42,3,24)}
 }
 for(const x of [180,1356]){
  g.fillStyle='#17203228';g.fillRect(x-31,204,62,616);
  for(const y of [228,736]){
   g.fillStyle='#232331';g.fillRect(x-10,y,20,45);
   g.fillStyle='#80808c';for(let i=1;i<9;i++)g.fillRect(x-8,y+i*5,16,2);
  }
 }
 for(const y of [83,941]){
  g.fillStyle='#11183155';g.fillRect(0,y-18,1536,36);
  for(let i=0;i<50;i++){
   const x=i*33;
   g.fillStyle='#e5c07188';g.beginPath();g.moveTo(x,y-15);g.lineTo(x+14,y-15);g.lineTo(x+1,y+15);g.lineTo(x-13,y+15);g.fill();
  }
 }
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 return new T.MeshBasicMaterial({map:tex,toneMapped:false});
}
function perimeter(id,bounds){
 const half=X(bounds.r),side=Z(bounds.b),grass=id==='grass';
 const near=-half;
 const curb=mat(0x2d3747),cap=mat(0x8e8782);
 // A low boundary along the near touchline cannot obscure a player.
 for(const z of [-1,1]){
  const offset=z*(side+5.6);
  box(half*2+10,.48,.42,curb,0,.2,offset);
  box(half*2+10,.065,.51,cap,0,.46,offset);
 }
 box(.45,.46,side*2+11.5,curb,near-5,.2,0);
 box(.53,.07,side*2+11.5,cap,near-5,.46,0);
 // Spectators on the right wing and behind the home goal. The central
 // opening stays empty for shots, replays and the approach to kick-off.
 const sideFans=new T.Group();scene.add(sideFans);
 sideFans.position.set(0,0,side+3.1);sideFans.rotation.y=PI;
 const seats=[];
 for(let i=-Math.floor(half);i<=half;i++){
  if(Math.abs(i)<3||i%8===0||Math.abs(Math.abs(i)-half*.54)<3.3)continue;
  seats.push([new T.Vector3(i*.99,0,.2*Math.sin(i*12)),i*.019,i%4!==0,false]);
 }
 for(let i=-Math.floor(side);i<=side;i++){
  if(Math.abs(i)<5||i%7===0)continue;
  seats.push([new T.Vector3(half+3.42,0,side+3.1-i),-PI/2,i%5!==1,false]);
 }
 if(seats.length){
  const step=window.Street3D.crowd(sideFans,id,'#dfef77',seats),prev=crowdStep;
  crowdStep=(g,dt)=>{prev(g,dt);step(g,dt)};
 }
 if(id!=='hall'){
  for(const i of [-1,1])for(let n=0;n<3;n++){
   const x=near+4+n*(half-4);
   window.Street3D.prop(n%2?'baum_b':'baum_a',scene,x,0,i*(side+8.6),grass?2.45:1.75,n+i);
  }
 }
}

function fieldDetails(id,format,shirt,depthRatio=1,goalSize=format==='duel'?34:86){const p=palette[id],wall=mat(p.wall),rail=mat(0x758682,.6),dark=mat(0x14221f),accent=mat(0xc9f76a),white=mat(0xe4e5cf),orange=mat(0xfc9860);const half=19.575,deep=10.98;
box(188,.12,148,mat(p.margin),0,-.27,0);
box(58.725,.09,39.04,apron(id),0,-.117,0);const curb=mat(id==='hall'?0x39464d:0x63594a);for(const z of [-11.7,11.7])box(41,.055,.16,curb,0,-.018,z);for(const x of [-20.4,20.4])box(.16,.055,23.5,curb,x,-.018,0);const surface=pitchMaterial(id,format);
box(39.15,.1,21.96,surface,0,-.055,0).name='pitch';scene.getObjectByName('pitch').receiveShadow=true;for(const xx of [-half,half])makeGoal(xx,0,goalSize*scale);
const boarded=id==='cage'||id==='hall',opening=goalSize*scale/depthRatio;if(boarded){for(const zz of [-deep-.2,deep+.2]){box(39.8,.75,.19,wall,0,.37,zz);box(39.8,.09,.26,accent,0,.8,zz)}for(const xx of [-half-.18,half+.18]){for(const zz of [-1,1])box(.18,.75,deep-opening,wall,xx,.37,zz*(deep+opening)/2)}}
if(id==='cage'){const points=[];for(const zz of [-deep-.28,deep+.28]){for(let x=-half;x<=half;x+=2.9)box(.1,3.8,.1,rail,x,1.9,zz);for(let x=-half;x<half;x+=.6)for(let y=.8;y<3.6;y+=.6){points.push(x,y,zz,x+.6,y+.6,zz,x,y+.6,zz,x+.6,y,zz)}line([-half,3.6,zz],[half,3.6,zz],rail)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.attributes.position.setUsage(T.DynamicDrawUsage);fence={pos:g.attributes.position,base:g.attributes.position.array.slice(),moving:false};const wire=new T.LineSegments(g,new T.LineBasicMaterial({color:0x9db8b2,transparent:true,opacity:.42}));wire.name='fence';scene.add(wire);if(!painted(id))for(let i=0;i<7;i++){const x=-21+i*7;box(4,4+Math.sin(i)*1.5,2.5,mat(0x384a4c),x,2,-15);for(let j=0;j<4;j++)box(.3,.5,.04,accent,x-1.4+j*.8,2,-13.7)}}
else if(id==='hall'){const back=mat(0x131d31);for(const zz of [-14,14]){box(48,4.2,.35,back,0,2.1,zz);for(let x=-23;x<23;x+=4)box(.35,4.7,.45,rail,x,2.35,zz)}for(let i=0;i<9;i++)box(3.2,.15,.65,new T.MeshBasicMaterial({color:0xd9f2f7}),-20+i*5,6,-12);for(let i=0;i<3;i++)box(42,.65,.95,mat(0x1c2a44),0,.3+i*.6,-12.1-i*.95)}
else {
 const prop=window.Street3D.prop;
 for(let i=0;i<14;i++){
  const x=-27+i*4.1,z=-16.6-Math.sin(i)*1.25;
  if(id==='ash'&&Math.abs(x)<8)continue;
  prop(i%2?'baum_a':'baum_b',scene,x,0,z,1.95+.43*Math.sin(i*7),i*1.7);
 }
 for(const xx of [-half,half])for(const zz of [-deep,deep])prop('requisiten/Eckfahne',scene,xx,0,zz,.95,xx>0?PI:0);
 for(const x of [-10.7,10.7])prop('requisiten/Bank',scene,x,0,12.85,1.46,PI);
 // Low perimeter rail with openings for the two benches.
 for(const z of [-11.7,11.7]){
  const h=z<0?.85:.45;
  for(let x=-20;x<=20;x+=4)cyl(.044,.045,h,rail,x,h*.5,z);
  line([-20,h,z],[20,h,z],rail);
 }
}
if(id==='ash'||id==='cage'){
 const brick=[0x8e5142,0x546977,0xb36a44,0x656281].map(c=>mat(c)),trim=mat(0xb4987a),glass=mat(0x162c42),windows=[],frames=[];
 if(painted(id))houseRow(scene,'eve',0,-.1,-18.4,0,66);else for(let i=0;i<8;i++){const x=-25+i*7,h=6+(i%3)*1.6;box(6.7,h,3,brick[i%4],x,h/2,-20);box(6.9,.25,3.2,trim,x,h,-20);for(let y=1.4;y<h-.5;y+=1.65)for(let j=-2;j<=2;j+=2){frames.push([x+j,y,-18.45]);windows.push([x+j,y,-18.36])}}
 // Repeated window geometry is instanced, keeping the expanded arena inexpensive.
 if(windows.length)for(const [positions,size,material] of [[frames,[.95,1.15,.12],trim],[windows,[.72,.91,.14],glass]]){const inst=new T.InstancedMesh(new T.BoxGeometry(...size),material,positions.length),dummy=new T.Object3D();positions.forEach((v,i)=>{dummy.position.set(...v);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix)});scene.add(inst)}
 const board=box(18,1.5,.20,mat(0x263f4c),0,.8,-14.5);
 const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#192e43';ctx.fillRect(0,0,1024,128);
 for(let i=0;i<12;i++){ctx.fillStyle=i%2?'#ea8345':'#28c5bd';ctx.beginPath();ctx.moveTo(i*92-25,128);ctx.lineTo(i*92+35,0);ctx.lineTo(i*92+65,0);ctx.lineTo(i*92+5,128);ctx.closePath();ctx.fill()}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='italic 1000 94px sans-serif';ctx.lineWidth=12;ctx.strokeStyle='#101925';ctx.strokeText('ASCHEPLATZ',512,70);ctx.fillStyle='#ffedbc';ctx.fillText('ASCHEPLATZ',512,70);
 const mural=new T.CanvasTexture(c);mural.encoding=T.sRGBEncoding;mesh(new T.PlaneGeometry(17.8,1.4),new T.MeshBasicMaterial({map:mural}),0,.8,-14.38);
}
crowdStep=window.Street3D.crowd(scene,id,shirt,null,depthRatio);for(const xx of [-24,24]){cyl(.1,.2,7,rail,xx,3.5,-13);box(2,.35,.45,new T.MeshBasicMaterial({color:0xffefb5}),xx,7,-13)}}
// One original articulated model for the match and the player editor.
function character(p,parent=scene){
 const look=p.look||{},team=p.team,group=new T.Group(),body=new T.Group();
 const child=look.type==='Kind'?.79:look.type==='Jugendlich'?.90:1;
 // Build at identity so the inverse bind matrices stay in model coordinates.
 const rig=new (window.Street3D.SeamlessRig||window.Street3D.StreetRig)(body,p,parent!==scene);
 const {J,Lg,Rg,La,Ra}=rig.ch;J.spine.name='spine';
 const limbs=[Rg,Lg].map((l,i)=>({side:i?1:-1,leg:l.hip,knee:l.knee,ankle:l.ank,arm:i?La.sh:Ra.sh,elbow:i?La.el:Ra.el}));
 group.add(body);parent.add(group);group.scale.setScalar(child*1.67);
 const cast=rig.root.getObjectByName('cast-shadow');cast.visible=parent===scene&&!softShade();
 const kit=rig.root.getObjectByName('street-kit'),ink=rig.root.getObjectByName('ink-outline');if(kit)kit.castShadow=kit.receiveShadow=true;if(ink)ink.visible=lean();
 const ring=mesh(new T.RingGeometry(.53,.61,36),new T.MeshBasicMaterial({color:team===0?0xc7f65c:0xff6859,side:T.DoubleSide,transparent:true,opacity:.85}),0,.051,0,group);ring.rotation.x=-PI/2;
 const marker=mesh(new T.ConeGeometry(.15,.26,3),new T.MeshBasicMaterial({color:0xeaff70}),0,2.49,0,group);marker.rotation.z=PI;
 const contact=mesh(new T.PlaneGeometry(1.43,1.43),new T.MeshBasicMaterial({map:softDisc(),color:0x090d20,transparent:true,opacity:.58,depthWrite:false}),.08,.025,.11,group);contact.rotation.x=-PI/2;contact.scale.y=.76;
 group.name='player-'+p.id;body.name='athlete-body';limbs.forEach((l,i)=>{l.leg.name='leg-'+i;l.knee.name='knee-'+i;l.arm.name='arm-'+i;l.elbow.name='elbow-'+i});return {group,body,limbs,rig,ring,marker,cast,contact,x:p.x,y:p.y,walk:0,last:null,pace:0,child,heading:Math.atan2(p.dx??0,p.dy??1)};
}
function disposeObject(root){
 const skeletons=new Set(),geometries=new Set(),materials=new Set(),textures=new Set();
 root.traverse(o=>{if(o.skeleton)skeletons.add(o.skeleton);if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material]))materials.add(m)});
 for(const sk of skeletons)sk.dispose();
 for(const m of materials){for(const t of [m.map,m.normalMap,m.roughnessMap,m.userData?.number])if(t)textures.add(t);if(m.gradientMap)textures.add(m.gradientMap);m.dispose()}
 for(const t of textures)t.dispose();for(const g of geometries)g.dispose();
}
function disposeWorld(){updateAir=null;warm=false;cinema?.dispose();cinema=null;scene?.environment?.dispose();nets.length=0;fence=null;if(!scene)return;
 // Shadow maps and the tiled grain hang on lights and userData, where disposeObject does not look.
 scene.traverse(o=>{if(o.isLight)o.dispose?.();for(const m of [].concat(o.material||[]))m.userData?.grit?.dispose()});
 disposeObject(scene);scene=null;players.clear();cones=[];tackleRing=null;fx=null;lastDraw=null;crowdStep=null}
// The editor uses the same mesh, materials and customisation as the pitch.
let previewRenderer=null,previewScene=null,previewCamera=null,previewModel=null,previewAngle=.42;
function preview(look){
 const target=document.getElementById('avatar3d');
 if(!T||!target||!target.clientWidth||!target.clientHeight)return false;
 try{
  if(!previewRenderer){
   previewRenderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));previewRenderer.outputEncoding=T.sRGBEncoding;
   target.appendChild(previewRenderer.domElement);
   const canvas=previewRenderer.domElement;
   let drag=null;
   canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX};
   });
   canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    turnPreview((e.clientX-drag.x)*PI/Math.max(90,canvas.clientWidth));drag.x=e.clientX;
   });
   canvas.addEventListener('lostpointercapture',()=>{drag=null});
   previewRenderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();closePreview();const b=document.getElementById('rotateAvatar');if(b)b.hidden=true});previewScene=new T.Scene();previewCamera=new T.PerspectiveCamera(33,1,.1,30);
   if(previewRenderer.capabilities.isWebGL2)previewScene.environment=radiance('grass');previewScene.add(new T.HemisphereLight(0xfff7f2,0x96a7c7,.62));const key=new T.DirectionalLight(0xffeed9,1.98);key.position.set(3,6,5);previewScene.add(key);
  }
  if(previewModel){previewScene.remove(previewModel.group);disposeObject(previewModel.group)}
  previewModel=character({team:0,i:0,look},previewScene);previewModel.ring.visible=false;previewModel.marker.visible=false;
  const stance=basePose(0,0,0,{},previewModel,0);
  applyPose(previewModel,{...stance,tw:-.12,roll:.035,spread:.13,ry:-.18,rk:.28,ly:.09,lk:.08,lax:.07,rax:-.18,laz:.25,raz:-.35,ley:-.28,rey:-.62});
  previewModel.rig.ch.J.head.rotation.y=-.12;
  previewRenderer.setSize(target.clientWidth,target.clientHeight,false);previewCamera.aspect=target.clientWidth/target.clientHeight;previewCamera.updateProjectionMatrix();previewCamera.position.set(0,1.96,Math.max(6.84,4.5/previewCamera.aspect));previewCamera.lookAt(0,1.75,0);target.classList.add('ready');turnPreview(0);return true;
 }catch(e){console.warn('3D preview fallback:',e.message);closePreview();return false}
}
function turnPreview(delta){if(!previewModel||!previewRenderer)return;previewAngle+=delta;previewModel.group.rotation.y=previewAngle;previewRenderer.render(previewScene,previewCamera)}
function closePreview(){if(previewScene){previewScene.environment?.dispose();disposeObject(previewScene)}if(previewRenderer){previewRenderer.dispose();previewRenderer.domElement.remove()}document.getElementById('avatar3d')?.classList.remove('ready');previewRenderer=previewScene=previewCamera=previewModel=null}
// A small, linear half-float panorama per venue. Three prefilters the
// equirectangular radiance for diffuse and rough specular image lighting.
// One decoded picture per name for the whole session. Every surface gets a copy
// that shares it, so it travels to the graphics chip once and not per wall.
const pictures={};
function picture(name,then){
 const q=pictures[name]||(pictures[name]={list:[],base:new T.TextureLoader().load(window.KiezPictures[name],()=>{q.done=true;for(const f of q.list.splice(0))f()})});
 const map=q.base.clone(),show=()=>{map.needsUpdate=true;then?.()};
 if(q.done)show();else q.list.push(show);
 return map;
}
// Decode them one by one while the menu is idle.
function readAhead(){
 if(!T||lean()||!window.KiezPictures)return;
 const names=Object.keys(window.KiezPictures).filter(n=>/^(haeuser|boden)-/.test(n));
 const next=()=>{const n=names.shift();if(!n)return;if(!ready&&!pictures[n])picture(n).dispose();setTimeout(next,450)};
 setTimeout(next,3500);
}
// The row of houses is modelled, lit and rendered in Blender. 60 × 13 m a picture.
function houseRow(parent,mood,x,y,z,yaw,width,tint=1){
 const map=picture('haeuser-'+mood);map.encoding=T.sRGBEncoding;map.wrapS=T.RepeatWrapping;map.anisotropy=Math.min(8,renderer?.capabilities.getMaxAnisotropy()||1);map.repeat.x=width/60;
 const row=mesh(new T.PlaneGeometry(width,13),new T.MeshBasicMaterial({map,alphaTest:.5,toneMapped:false,color:new T.Color().setScalar(tint)}),x,y+6.5,z,parent);
 row.rotation.y=yaw;row.name='house-row';return row;
}
const painted=id=>id!=='hall'&&!lean()&&!!window.KiezPictures;
function radiance(id){
 const w=256,h=128,data=new Uint16Array(w*h*4);
 const hall=id==='hall',eve=id==='ash'||id==='cage';
 const top=hall?[.10,.14,.24]:eve?[.14,.11,.32]:[.12,.28,.52];
 const rim=hall?[.35,.46,.59]:eve?[.83,.27,.12]:[.56,.69,.76];
 const ground=new T.Color(palette[id].surface).multiplyScalar(.34).toArray();
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const lat=PI*((j+.5)/h-.5),lon=PI*((i+.5)/w*2-1),y=Math.sin(lat);
  const x=Math.cos(lat)*Math.cos(lon),z=Math.cos(lat)*Math.sin(lon);
  const key=hall?(y>.69&&Math.abs(z)>.39&&Math.abs(z)<.49?4:0):18*Math.pow(Math.max(0,x*.83+y*.48-z*.28),180);
  const fill=13*Math.pow(Math.max(0,-x*.52+y*.79+z*.32),95);
  for(let k=0;k<3;k++){
   const sky=rim[k]+(top[k]-rim[k])*Math.sqrt(Math.max(0,y));
   const base=y<0?ground[k]:sky;
   const light=base+key*(eve?[1,.49,.20]:[.9,.94,1])[k]+fill*(.65+k*.16);
   data[(j*w+i)*4+k]=T.DataUtils.toHalfFloat(light);
  }
  data[(j*w+i)*4+3]=T.DataUtils.toHalfFloat(1);
 }
 const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
 t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
 return t;
}
let cinema=null,quality='auto',level=0,meter=null;
const lean=()=>quality==='fast'||quality==='eco';
// Each step down costs a visible hitch, so a phone that needed one starts
// there for the next three days instead of stumbling in every match.
const STEP='ascheplatz-stufe-2';
function keepLevel(){try{if(quality==='auto'&&level)localStorage.setItem(STEP,JSON.stringify({level,at:Date.now()}));else localStorage.removeItem(STEP)}catch{}}
try{
 quality=localStorage.getItem('ascheplatz-quality')||'auto';
 const s=JSON.parse(localStorage.getItem(STEP));if(quality==='auto'&&[1,2].includes(s?.level)&&Date.now()-s.at<2592e5)level=s.level;
}catch{}
function setQuality(q){
 quality=q;level=0;meter=null;try{localStorage.setItem('ascheplatz-quality',q)}catch{}keepLevel();
}
function canHDR(){return renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float')}
function useCinema(){
 if(!canHDR()||lean()||level>1)return false;
 return quality==='film'||(!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches&&
  // Safari hides the real core count, so iPhones start high and get measured.
  ((window.navigator?.hardwareConcurrency||2)>=6||window.cordova?.platformId==='ios'));
}
// Measure every renderer, not only the cinema path. The first step only draws
// fewer pixels, so it comes at once. Below that two slow windows of 1.5 s count. If even the lowest level gains nothing, the display itself
// is capped (iOS low power mode) and the better picture comes back.
// Changing the level rebuilds shaders, so it waits for a break in play.
function watchRate(now){
 if(quality!=='auto')return;
 const m=meter||(meter={last:now,sum:0,n:0,bad:0,skip:60,first:0,done:false,due:null});
 const delta=now-m.last;m.last=now;
 if(m.due){
  const g=current;
  if(now-m.due.at<8000&&g&&!(g.cinematic||g.out||g.deadBall||g.throwIn||g.awaitKick||g.restart>0||g.paused))return;
  level=m.due.level;m.due=null;m.skip=20;keepLevel();return;
 }
 if(m.done||delta<=0||delta>500)return;
 if(m.skip>0){m.skip--;return}
 m.sum+=Math.min(delta,60);m.n++;
 if(m.sum<1500)return;
 const mean=m.sum/m.n;m.sum=m.n=0;
 if(mean<=20.5){m.bad=0;return}
 if(!level){m.first=mean;m.skip=20;level=1;keepLevel();return}
 if(++m.bad<2)return;
 m.bad=0;m.first=m.first||mean;
 if(level<2)m.due={level:level+1,at:now};
 else{m.done=true;if(mean>m.first*.9)m.due={level:0,at:now}}
}
function makeCinema(){
 const size=renderer.getDrawingBufferSize(new T.Vector2()),w=size.x,h=size.y;
 const hdr=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h)});
 const history=()=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false});
 let past=history(),next=history();
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const inv=new T.Matrix4(),prev=new T.Matrix4(),vp=new T.Matrix4();
 const uniforms={current:{value:hdr.texture},depthMap:{value:hdr.depthTexture},oldFrame:{value:null},
  px:{value:new T.Vector2(1/w,1/h)},inv:{value:inv},prev:{value:prev},usePast:{value:0},blur:{value:0}};
 const pass=(fragmentShader,toneMapped)=>new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,toneMapped,
  vertexShader:'varying vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}',fragmentShader});
 const resolve=pass(`
 varying vec2 uv0;
 uniform mat4 inv,prev;
 uniform vec2 px;
 uniform float usePast,blur;
 uniform sampler2D current,depthMap,oldFrame;
 void main(){
  vec3 c=texture2D(current,uv0).rgb;
  float d=texture2D(depthMap,uv0).x;
  vec4 world=inv*vec4(vec3(uv0,d)*2.-1.,1.);
  vec4 p=prev*world;
  vec2 old=.5+.5*p.xy/max(p.w,.0001);
  vec2 motion=old-uv0;
  vec3 lo=c,hi=c;
  for(int i=0;i<4;i++){
   vec2 axis=i<2?vec2(px.x,0.):vec2(0.,px.y);
   vec3 sampleColor=texture2D(current,uv0+(i==0||i==2?axis:-axis)).rgb;
   lo=min(lo,sampleColor);hi=max(hi,sampleColor);
  }
  vec4 last=texture2D(oldFrame,old);
  float trust=usePast*(1.-smoothstep(.00010,.00065,abs(last.a-(.5+.5*p.z/max(p.w,.0001)))));
  if(any(greaterThan(abs(old-.5),vec2(.5))))trust=0.;
  vec3 filtered=mix(c,clamp(last.rgb,lo,hi),trust*.72);
  // Only soften fast camera motion, tapering to zero around the player.
  vec2 v=motion/px;
  vec2 delta=v*px*min(.14,2.4/max(length(v),.01));
  vec3 trail=.5*(texture2D(current,uv0+delta).rgb+texture2D(current,uv0-delta).rgb);
  float edge=smoothstep(.15,.55,length(uv0-.5));
  gl_FragColor=vec4(mix(filtered,trail,edge*.35*blur*usePast),d);
 }`,false);
 const finish=pass(`
 varying vec2 uv0;
 uniform sampler2D oldFrame;
 uniform vec2 px;
 void main(){
  vec3 c=texture2D(oldFrame,uv0).rgb;
  vec3 light=vec3(0.);
  for(int i=0;i<12;i++){
   float n=float(i)+1.,angle=n*2.39996;
   vec2 offset=vec2(cos(angle),sin(angle))*(.85*n);
   vec3 s=texture2D(oldFrame,uv0+offset*px).rgb;
   light+=min(max(s-1.08,0.),vec3(4.));
  }
  gl_FragColor=vec4((c+.013*light)*(1.02-.20*dot(uv0-.5,uv0-.5)),1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
 }`,true);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),resolve);quad.frustumCulled=false;
 let index=0,stamp=0;
 const offsets=[[.125,-.375],[-.125,.375],[.375,.125],[-.375,-.125]];
 return {
  dispose(){for(const item of [hdr,past,next,quad.geometry,resolve,finish])item.dispose()},
  draw(cut){
   const now=performance.now(),delta=now-stamp;stamp=now;
   cut=cut||!index||delta>200;
   const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
   const jitter=offsets[index++%4],proj=camera.projectionMatrix;
   const tone=renderer.toneMapping;
   try{
    if(!reduced){proj.elements[8]+=jitter[0]*2/w;proj.elements[9]+=jitter[1]*2/h}
    camera.projectionMatrixInverse.copy(proj).invert();
    vp.multiplyMatrices(proj,camera.matrixWorldInverse);inv.copy(vp).invert();
    if(cut)prev.copy(vp);
    uniforms.usePast.value=cut||reduced?0:1;uniforms.blur.value=reduced?0:1;
    renderer.toneMapping=T.NoToneMapping;renderer.setRenderTarget(hdr);if(!warm)prepare();renderer.render(scene,camera);
    quad.material=resolve;uniforms.oldFrame.value=past.texture;renderer.setRenderTarget(next);renderer.render(quad,cam);
    quad.material=finish;uniforms.oldFrame.value=next.texture;renderer.setRenderTarget(null);
    renderer.toneMapping=tone;renderer.render(quad,cam);
    [past,next]=[next,past];prev.copy(vp);
   }finally{
    renderer.toneMapping=tone;renderer.setRenderTarget(null);camera.updateProjectionMatrix();
   }
  }
 };
}
// Shaders for everything that only shows up later, such as markers and rings,
// are built with the first picture and not in the middle of an attack.
let warm=false;
function prepare(){warm=true;renderer.compile?.(scene,camera)}
// Leaving a match frees its materials. The finished shaders stay, so the next
// kick-off does not build the same ones again.
const kept=new WeakSet();
function keepPrograms(){for(const p of renderer.info?.programs||[])if(!kept.has(p)){kept.add(p);p.usedTimes++}}
function present(cut,resized){
 watchRate(performance.now());
 if(cinema&&(resized||!useCinema())){cinema.dispose();cinema=null}
 if(useCinema()){
  try{cinema=cinema||makeCinema();cinema.draw(cut);keepPrograms();return}
  catch(e){cinema?.dispose();cinema=null;level=Math.max(level,1);console.warn('Direct rendering',e.message)}
 }
 if(!warm)prepare();
 renderer.render(scene,camera);keepPrograms();
}
// The slalom: cones, a chalk line through every gate and a ring at the next one.
let track=null;
function slalomTrack(g){
 track=new T.Group();track.name='slalom';scene.add(track);
 const first=g.cones[0],last=g.cones[g.cones.length-1],flip=first.side;
 const pts=[new T.Vector3(X(first.x-96),0,0),...g.cones.map(c=>new T.Vector3(X(c.x),0,c.side*flip*37*scale)),new T.Vector3(X(last.x+44),0,0),new T.Vector3(X(last.x+84),0,0)];
 const curve=new T.CatmullRomCurve3(pts),n=92,chalk=new T.InstancedMesh(new T.PlaneGeometry(.36,.085),new T.MeshBasicMaterial({color:0xfdf3dc,transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide}),n);
 const o=new T.Object3D(),t=new T.Vector3();
 for(let i=0;i<n;i++){
  curve.getPointAt(i/(n-1),o.position);curve.getTangentAt(i/(n-1),t);o.position.y=.022;
  o.rotation.set(-PI/2,0,Math.atan2(-t.z,t.x));o.updateMatrix();chalk.setMatrixAt(i,o.matrix);
 }
 chalk.frustumCulled=false;track.add(chalk);track.userData={chalk};
 // A chequered strip marks the finish.
 const tone=[new T.MeshBasicMaterial({color:0xfff6df}),new T.MeshBasicMaterial({color:0x14202e})];
 for(let i=0;i<12;i++)for(let j=0;j<2;j++){const q=mesh(new T.PlaneGeometry(.4,.4),tone[(i+j)%2],X(846)+j*.4,.021,(i-5.5)*.4,track);q.rotation.x=-PI/2}
 for(const c of g.cones){
  const item=new T.Group();item.position.set(X(c.x),0,Z(c.y));scene.add(item);window.Street3D.prop('requisiten/Huetchen',item,0,0,0,2.4);
  const disc=mesh(new T.RingGeometry(.42,.56,24),new T.MeshBasicMaterial({color:0xffb648,side:T.DoubleSide,transparent:true,opacity:.9,depthWrite:false}),X(c.x),.024,Z(c.y));disc.rotation.x=-PI/2;
  cones.push({item,disc});
 }
 const ring=new T.Group();scene.add(ring);track.userData.ring=ring;
 const glow=new T.MeshBasicMaterial({color:0xd4fc61,side:T.DoubleSide,transparent:true,opacity:.95,depthWrite:false});
 const hoop=mesh(new T.RingGeometry(.5,.66,32),glow,0,.03,0,ring);hoop.rotation.x=-PI/2;
 const tip=new T.Shape([new T.Vector2(-.34,.34),new T.Vector2(.34,.34),new T.Vector2(0,-.16)]);track.userData.arrow=mesh(new T.ShapeGeometry(tip),glow,0,1.5,0,ring);
}
function drawTrack(g){
 const {ring,arrow,chalk}=track.userData,next=g.cones.find(c=>c.ok===null);
 chalk.scale.z=g.cones[0].side===-1?-1:1;
 ring.visible=!!next&&!g.done;
 if(next){ring.position.set(X(next.x),0,Z(next.y)+next.side*37*scale);ring.scale.setScalar(1+.10*Math.sin(g.elapsed*7));arrow.position.y=1.35+.14*Math.sin(g.elapsed*6);arrow.rotation.y=Math.atan2(camera.position.x-ring.position.x,camera.position.z-ring.position.z)}
 g.cones.forEach((c,i)=>{
  const {item,disc}=cones[i],u=c.down?smooth(clamp((g.elapsed-c.down.at)/.34,0,1)):0;
  disc.material.color.setHex(c.ok?0x6fe08a:c.ok===false?0xff5a3c:0xffb648);
  item.position.set(X(c.x)+(c.down?c.down.x*u*.55:0),.10*u,Z(c.y)+(c.down?c.down.y*u*.55:0));
  item.rotation.set(c.down?c.down.y*u*1.45:0,0,c.down?-c.down.x*u*1.45:0);
 });
}
// Floodlights, trees and goal frames around the pitch. Any of them between the
// lens and the play is left out of the picture until the view is free again.
let blockers=[];
function findBlockers(g){
 blockers=[];scene.updateMatrixWorld(true);
 const edgeX=(g.bounds?X(g.bounds.r):19.6)-.6,edgeZ=(g.bounds?Z(g.bounds.b):11)-.6,all=[],size=new T.Vector3(),mid=new T.Vector3();
 scene.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.geometry)return;
  const b=new T.Box3().setFromObject(o);if(b.isEmpty())return;
  b.getSize(size);b.getCenter(mid);
  if(b.max.y<2||size.x>11||size.z>11||Math.abs(mid.x)<edgeX&&Math.abs(mid.z)<edgeZ)return;
  let goal=0;for(let u=o;u&&!goal;u=u.parent)if(u.name==='goal-frame')goal=Math.sign(mid.x);
  all.push({box:b,items:[o],goal});
 });
 // A lamp head, its bulbs and its pole belong together.
 for(const a of all){
  const near=blockers.find(q=>q.goal===a.goal&&Math.abs((q.box.min.x+q.box.max.x-a.box.min.x-a.box.max.x)/2)<1.6&&Math.abs((q.box.min.z+q.box.max.z-a.box.min.z-a.box.max.z)/2)<1.6);
  if(near){near.box.union(a.box);near.items.push(...a.items)}else blockers.push(a);
 }
}
const sight=new T.Ray(),hitPoint=new T.Vector3(),eye=new T.Vector3(),grown=new T.Box3();
function clearView(points){
 eye.copy(camera.position);
 for(const q of blockers){
  // Posts and crossbar are thin enough to look past, and a goal without them
  // looks broken. Only a lens inside the frame leaves it out.
  const pad=q.off?.9:.35;grown.copy(q.box).expandByScalar(pad);
  let off=grown.containsPoint(eye);
  if(!off&&!q.goal)for(const p of points){
   sight.origin.copy(eye);sight.direction.copy(p).sub(eye);const far=sight.direction.length();sight.direction.normalize();
   if(sight.intersectBox(grown,hitPoint)&&hitPoint.distanceTo(eye)<far-.5){off=true;break}
  }
  if(off!==!!q.off){q.off=off;for(const o of q.items)o.visible=!off}
 }
}
// One update per arena. The drops, blades and splash rings share fixed
// buffers and a deterministic seed. No new materials while playing.
let updateAir=null;
// Water and worn holes lie exactly where the ball reacts to them.
// Everything boots and ball throw up: water, turf and clay. Two draw calls,
// purely decorative, and the oldest piece makes room when the pool is full.
function spray(){
 const cap=lean()?60:200,drops=[],rings=[],o=new T.Object3D(),col=new T.Color();
 const inst=(geo,opacity,n,name)=>{
  const m=new T.InstancedMesh(geo,new T.MeshBasicMaterial({transparent:true,opacity,depthWrite:false,side:T.DoubleSide}),n);
  m.name=name;m.count=0;m.frustumCulled=false;m.setColorAt(0,col);m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;
 };
 const bits=inst(new T.IcosahedronGeometry(1,0),.86,cap,'spray'),waves=inst(new T.RingGeometry(.91,1,30),.42,20,'puddle-rings');
 // Dust is soft: a few faint discs that face the camera, never pebbles.
 const haze=inst(new T.PlaneGeometry(2,2),.34,64,'dust');haze.material.map=softDisc();
 let last=null,seed=77;
 const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 return {
  // (dx,dz) is the way the cause travels; pieces fly up and partly along.
  burst(x,z,n,{dx=0,dz=0,up=2.6,wide=1.5,size=.05,colors,drag=0}){
   if(lean())n=Math.ceil(n*.4);
   for(let i=0;i<n;i++){
    const a=roll()*PI*2,r=wide*(.35+.65*roll());
    drops.push({x:x+Math.cos(a)*.12,y:.05,z:z+Math.sin(a)*.12,vx:Math.cos(a)*r+dx,vz:Math.sin(a)*r+dz,vy:up*(.45+.55*roll()),size:size*(.55+.8*roll()),col:colors[i%colors.length],drag,t:0,spin:roll()*6});
   }
   if(drops.length>cap)drops.splice(0,drops.length-cap);
  },
  ring(x,z,size,color=0xd3f1ff,life=.75){rings.push({x,z,size,color,life,t:0});if(rings.length>20)rings.shift()},
  clear(){drops.length=rings.length=0;bits.count=waves.count=haze.count=0},
  tick(t){
   const dt=clamp(t-(last??t),0,.05);last=t;
   for(let i=drops.length;i--;){
    const d=drops[i];d.t+=dt;d.vy-=(d.drag?2.6:10.5)*dt;
    const k=Math.exp(-d.drag*dt);d.vx*=k;d.vz*=k;if(d.drag)d.vy*=k;
    d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
    if(d.y<.015||d.t>1.3)drops.splice(i,1);
   }
   for(let i=rings.length;i--;)if((rings[i].t+=dt)>=rings[i].life)rings.splice(i,1);
   let nb=0,nh=0;
   for(const d of drops){
    if(d.drag){
     if(nh>=64)continue;
     const k=d.t/1.3,s=d.size*(2.2+4.2*Math.sqrt(k))*clamp((1-k)*2.2,0,1);
     o.position.set(d.x,d.y+s*.3,d.z);o.quaternion.copy(camera.quaternion);o.scale.set(s,s*.8,1);
     o.updateMatrix();haze.setMatrixAt(nh,o.matrix);haze.setColorAt(nh++,col.setHex(d.col));continue;
    }
    const i=nb++,s=d.size*clamp((1.3-d.t)*3,0,1);
    o.position.set(d.x,d.y,d.z);o.rotation.set(d.spin+d.t*7,d.spin,0);o.scale.set(s,s*(1+Math.min(.9,Math.abs(d.vy)*.22)),s);
    o.updateMatrix();bits.setMatrixAt(i,o.matrix);bits.setColorAt(i,col.setHex(d.col));
   }
   rings.forEach((r,i)=>{
    const k=r.t/r.life;o.position.set(r.x,.03,r.z);o.rotation.set(-PI/2,0,0);o.scale.setScalar(r.size*(.18+.82*Math.sqrt(k)));
    o.updateMatrix();waves.setMatrixAt(i,o.matrix);waves.setColorAt(i,col.setHex(r.color).multiplyScalar(1-.55*k));
   });
   for(const [m,n] of [[bits,nb],[haze,nh],[waves,rings.length]]){m.count=n;if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
  }
 };
}
// A handful of leaves drift over an open pitch on a dry day.
function leaves(far,wide){
 const n=16,m=new T.InstancedMesh(new T.CircleGeometry(.10,5),new T.MeshLambertMaterial({side:T.DoubleSide}),n),o=new T.Object3D(),c=new T.Color();
 m.name='leaves';m.frustumCulled=false;scene.add(m);
 for(let i=0;i<n;i++)m.setColorAt(i,c.setHex([0xd9a441,0xc46a2d,0x8fae3f][i%3]));
 return t=>{
  for(let i=0;i<n;i++){
   const k=(t*(.022+.011*(i%4))+i*.618)%1,hop=Math.max(0,Math.sin(t*(.7+.13*(i%5))+i*2.1));
   o.position.set((k*2-1)*(far+3),.05+hop*.75,wide*Math.sin(i*2.7)+.9*Math.sin(t*.5+i));
   o.rotation.set(-PI/2+hop*2.2*Math.sin(t*3+i),t*.9+i,hop*1.6);o.scale.set(1,.58,1);o.updateMatrix();m.setMatrixAt(i,o.matrix);
  }
  m.instanceMatrix.needsUpdate=true;
 };
}
function courtSpots(g){
 for(const o of g.spots||[]){
  const water=o.kind==='puddle',shape=new T.Shape(),n=22,seed=o.x*.13+o.y*.07;
  for(let i=0;i<=n;i++){
   const a=i%n/n*PI*2,r=1+.10*Math.sin(3*a+seed)+.07*Math.sin(5*a-seed*2);
   shape[i?'lineTo':'moveTo'](Math.cos(a)*o.rx*scale*r,Math.sin(a)*o.ry*scale*r);
  }
  const group=new T.Group();group.name='court-spot';group.position.set(X(o.x),0,Z(o.y));scene.add(group);
  const flat=(col,opacity,k,y,glow)=>{
   const m=mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:col,transparent:true,opacity,depthWrite:false,blending:glow?T.AdditiveBlending:T.NormalBlending}),0,y,0,group);
   m.rotation.x=-PI/2;m.scale.setScalar(k);return m;
  };
  if(water&&!lean()){
   // Dark bed, sky mirrored on top, rings of rain drops that keep wandering.
   flat(0x14202c,.38,1.13,.013);
   const skin=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},ext:{value:new T.Vector2(o.rx*scale,o.ry*scale)}},
    vertexShader:'uniform vec2 ext;varying vec2 v,q;void main(){v=position.xy;q=position.xy/ext;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float t;varying vec2 v,q;
     float h(float n){return fract(sin(n*91.7)*4375.5);}
     void main(){
      float w=0.,edge=smoothstep(1.06,.72,length(q));
      for(int i=0;i<6;i++){
       float k=t*.9+float(i)*.37,f=floor(k),a=k-f,n=f*7.+float(i)*13.;
       vec2 c=(vec2(h(n),h(n+3.))-.5)*1.5;
       float d=length(v-c*vec2(${(o.rx*scale).toFixed(2)},${(o.ry*scale).toFixed(2)}))-a*.95;
       w+=(1.-a)*(1.-a)*.55*exp(-d*d*700.);
      }
      float sky=.5+.5*sin(q.y*2.1+q.x*.7+.25*sin(t*.8+q.x*4.));
      vec3 col=mix(vec3(.05,.11,.17),vec3(.42,.62,.78),sky*sky*.8)+vec3(.55,.66,.70)*w;
      gl_FragColor=vec4(col,(.74+.22*min(w,1.))*edge);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
     }`});
   const top=mesh(new T.ShapeGeometry(shape),skin,0,.016,0,group);top.rotation.x=-PI/2;top.name='puddle-water';
  }else if(water){
   flat(0x14202c,.34,1.12,.013);flat(0x5f8fae,.62,1,.015);flat(0xc9ecff,.34,.62,.017).position.set(.12*o.rx*scale,.017,-.2*o.ry*scale);
  }else{
   flat(0xffc68a,.30,1.38,.012);flat(0x5a241c,.55,1,.014);flat(0x33120f,.42,.62,.016).position.z=-.12;
  }
 }
}
// Long soft lights mirrored in the varnish of the sports hall.
function polish(far,wide){
 // Two broad cones of floodlight, darker towards the walls.
 const pool=mesh(new T.PlaneGeometry(far*2,wide*2),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){float d=min(length((v-vec2(-.48,0.))*vec2(1.1,.85)),length((v-vec2(.48,0.))*vec2(1.1,.85)));gl_FragColor=vec4(.01,.02,.07,.52*smoothstep(.35,1.15,d));}'}),0,.009,0);
 pool.rotation.x=-PI/2;pool.name='floor-shade';
 const m=new T.MeshBasicMaterial({map:softDisc(),color:0xdff1ff,transparent:true,opacity:.11,depthWrite:false,blending:T.AdditiveBlending});
 for(let i=0;i<6;i++)for(const s of [-1,1]){
  const o=mesh(new T.PlaneGeometry(9.5,3.4),m,(i-2.5)*far*.37,.011,s*wide*.47);o.rotation.x=-PI/2;o.name='floor-light';
 }
}
// Somebody rides past in the street beyond the boards now and then.
function cyclist(far,wide){
 const o=new T.Group();o.name='cyclist';scene.add(o);
 const frame=mat(0xe8492f,.5),dark=mat(0x1c2230),skin=mat(0xc58a63),shirt=mat(0x2f9e8f),wheels=[];
 for(const z of [-.62,.62]){
  const w=mesh(new T.TorusGeometry(.40,.045,6,18),dark,0,.44,z,o);w.rotation.y=PI/2;wheels.push(w);
  for(let i=0;i<3;i++){const s=box(.74,.02,.02,dark,0,0,0,w);s.rotation.z=i*PI/3}
 }
 line([0,.44,-.62],[0,.98,-.28],frame,o);line([0,.44,.62],[0,1.10,.42],frame,o);line([0,.98,-.28],[0,.46,.02],frame,o);
 line([0,.92,-.24],[0,1.0,.44],frame,o);line([0,.46,.02],[0,1.0,.44],frame,o);line([-.26,1.18,.42],[.26,1.18,.42],dark,o);
 const body=cyl(.15,.19,.66,shirt,0,1.42,-.06,o);body.rotation.x=.52;
 mesh(new T.IcosahedronGeometry(.21,1),skin,0,1.93,.17,o);mesh(new T.SphereGeometry(.235,10,6,0,PI*2,0,PI*.5),frame,0,1.96,.16,o);
 for(const s of [-1,1])line([s*.17,1.62,.05],[s*.23,1.2,.40],skin,o);
 const legs=[-1,1].map(s=>cyl(.07,.06,.72,dark,s*.11,.80,-.02,o));
 const span=far+16;o.scale.setScalar(1.5);
 return t=>{
  const k=(t+9)%23,dir=Math.floor((t+9)/23)%2?1:-1,u=k/9.5;
  o.visible=u<1;if(!o.visible)return;
  o.position.set(dir*(u*2-1)*span,-.05,-wide*1.42);o.rotation.y=dir*PI/2;
  wheels.forEach(w=>w.rotation.x=t*9);
  legs.forEach((l,i)=>{l.position.y=.80+.09*Math.sin(t*7+i*PI);l.rotation.x=-.35+.3*Math.cos(t*7+i*PI)});
 };
}
function atmosphere(g){
 const {field:id,weather}=g.cfg;
 const wet=weather==='rain',night=weather==='night';
 const far=X(g.bounds?.r??935),wide=Z(g.bounds?.b??553);
 const trees=[];scene.traverse(o=>{if(o.userData.windTree)trees.push(o)});
 let seed=3491;
 const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const points=(n,fill,col,opacity,name)=>{
  const geo=new T.BufferGeometry(),pts=[];
  for(let i=0;i<n;i++)fill(pts,i);
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  const o=new T.LineSegments(geo,new T.LineBasicMaterial({color:col,opacity,transparent:true,depthWrite:false}));
  o.name=name;scene.add(o);return o;
 };
 if(id==='grass'&&!lean()){
  points(3800,arr=>{
   const x=(roll()*2-1)*far,z=(roll()*2-1)*wide;
   arr.push(x,.004,z,x+.018,.035+.047*roll(),z+.026);
  },0xbbf081,.24,'grass-tips');
 }
 let rain,splash;
 if(wet||night){
  const sky=night?0x16254b:0x667f94;
  scene.background.setHex(sky);scene.fog=new T.Fog(sky,night?31:24,night?85:71);
  for(const light of scene.children){
   if(light.isHemisphereLight){light.color.setHex(night?0x929ff9:0xb4c9e8);light.intensity=.93}
   if(light.isDirectionalLight)light.intensity*=night?.32:.54;
  }
  const dome=scene.getObjectByName('district-sky');
  if(dome)dome.material.color.setHex(night?0x57588d:0x9ca7bb);
  scene.traverse(o=>{if(o.name==='house-row')o.material.color.setHex(night?0x6a6ca8:0xa4b0c2)});
  const pitch=scene.getObjectByName('pitch');
  pitch.material.color.setHex(wet?0x99b3ce:0xa8aadc);if(!lean())pitch.material.color.multiplyScalar(night?.52:.72);
  pitch.material.roughness=wet?.62:.87;
  pitch.material.envMapIntensity=wet?.50:.65;
  pitch.material.normalScale.multiplyScalar(wet?.49:.80);
  const lamp=new T.DirectionalLight(0xfff4db,night?2.45:1.04);
  lamp.position.set(13,17,-8);scene.add(lamp);if(night)sunShade(lamp,g);
  const postMat=mat(0x243146),emitter=new T.MeshBasicMaterial({color:0xfff4ce,toneMapped:false});
  for(const side of [-1,1])for(const end of [-1,1]){
   const x=end*(far+4.4),z=side*(wide*.68+1.3);
   cyl(.09,.18,9.3,postMat,x,4.65,z);
   const mount=box(.34,1.3,3.8,postMat,x,9.4,z);
   mount.rotation.z=end*.31;
   for(const j of [-1,1]){
    const bulb=box(.13,.41,3.4,emitter,-end*.21,j*.28,0,mount);
    bulb.name='lamp-strip';
   }
   const glow=new T.Sprite(new T.SpriteMaterial({map:softDisc(),color:0xffefb5,opacity:.36,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
   glow.position.set(x-end*.55,9.34,z);glow.scale.set(7.7,5,1);scene.add(glow);
  }
  if(wet){
   const shine=new T.MeshBasicMaterial({map:softDisc(),transparent:true,opacity:.09,color:0xbfe6ff,depthWrite:false});
   for(let i=0;i<24;i++){
    const puddle=mesh(new T.PlaneGeometry(1.7+roll()*3,.63+roll()),shine,(roll()*2-1)*far,.012,(roll()*2-1)*wide);
    puddle.rotation.x=-PI/2;puddle.rotation.z=roll()*.65;
   }
   rain=points(lean()?180:810,arr=>{
    const x=(roll()-.5)*43,y=roll()*16,z=(roll()-.5)*38;
    arr.push(x,y,z,x+.033,y+.30,z-.02);
   },0xd5f4ff,.36,'rain');
   rain.frustumCulled=false;
   splash=new T.InstancedMesh(new T.RingGeometry(.8,1,10),new T.MeshBasicMaterial({color:0xd9f4ff,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide}),36);
   splash.frustumCulled=false;scene.add(splash);
  }
 }
 courtSpots(g);
 if(id==='hall'&&!lean())polish(far,wide);
 const rider=(id==='ash'||id==='grass')&&!g.cfg.drill?cyclist(far,wide):null;
 // The wear layer is bounded to one draw call. A new mark is placed
 // at a stance change or a long skid, never on a stationary player.
 const marks=[],feet=new Map(),limit=lean()?32:112;
 const print=new T.InstancedMesh(new T.CircleGeometry(1,8),
  new T.MeshBasicMaterial({color:wet?0xb7e6fb:id==='grass'?0x0d402b:id==='ash'?0x68271d:0x122238,
   transparent:true,opacity:wet?.34:.27,depthWrite:false}),limit);
 print.name='surface-traces';print.count=0;print.frustumCulled=false;
 print.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(print);
 const temp=new T.Object3D(),fly=spray(),drift=!wet&&!lean()&&(id==='grass'||id==='ash')?leaves(far,wide):null,water=[];
 scene.traverse(o=>{if(o.name==='puddle-water')water.push(o.material.uniforms.t)});
 const WATER=[0xe6f8ff,0xbfe6fb,0x93c9e6],SOIL=id==='grass'?[0x8fd04f,0xb5e36a,0x6b4b2c]:id==='ash'?[0xf3cfae,0xe3ab80,0xffe2c6]:[0xb9c0c8,0x8f98a4];
 const inSpot=(g,x,y)=>g.spots?.find(o=>((x-o.x)/o.rx)**2+((y-o.y)/o.ry)**2<1.05);
 let splashAt=-1,ballZ=0,trail=0;
 // One boot meets the ground.
 function step(p,x,z,o,speed){
  const dx=p.vx*scale*.38,dz=p.vy*scale*.38,k=clamp(speed/190,.45,1.25);
  if(o?.kind==='puddle'){
   fly.burst(x,z,Math.round(32*k),{dx,dz,up:6.2*k,wide:2.4*k,size:.095,colors:WATER});
   fly.ring(x,z,1.15*k);fly.ring(x,z,.62*k,0xffffff,.5);
  }else if(o)fly.burst(x,z,Math.round(8*k),{dx:-dx*.2,dz:-dz*.2,up:1.5*k,wide:.9,size:.13,colors:SOIL,drag:2.6});
  else if(wet)fly.burst(x,z,6,{dx:dx*.5,dz:dz*.5,up:2.7*k,wide:1.1,size:.05,colors:WATER});
  else if(p.sprinting&&id==='ash')fly.burst(x,z,4,{dx:-dx*.25,dz:-dz*.25,up:1.5,wide:.7,size:.12,colors:SOIL,drag:2.6});
  else if(p.sprinting&&id==='cage')fly.burst(x,z,2,{dx:-dx*.25,dz:-dz*.25,up:.8,wide:.4,size:.07,colors:SOIL,drag:2.6});
  else if(p.sprinting&&id==='grass')fly.burst(x,z,4,{dx:-dx*.3,dz:-dz*.3,up:3,wide:.8,size:.046,colors:SOIL});
 }
 return (g,b,t)=>{
  rider?.(t);
  const calm=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if(!calm){drift?.(t);for(const u of water)u.value=t}
  if(!g.cinematic&&!g.out&&!g.restart&&t!==print.userData.t){
   print.userData.t=t;
   for(const p of g.players){
    if(!Number.isFinite(p.run))continue;
    const speed=Math.hypot(p.vx||0,p.vy||0),spot=inSpot(g,p.x,p.y);
    const stride=Math.floor(p.run/PI),skid=p.slide>0||p.action==='dive'&&p.actionT>.12&&p.actionT<.46;
    const prev=feet.get(p.id);
    if(prev&&spot?.kind==='puddle')prev.soak=t+2.4;
    const soaked=prev?.soak>t;
    if(prev&&!calm&&!(p.z>3)&&(stride!==prev.stride&&speed>45||skid&&t-prev.t>.051)){
     const a=Math.atan2(p.dx,p.dy),side=skid?0:stride%2?.21:-.21;
     if(skid){
      if(spot?.kind==='puddle'||wet)fly.burst(X(p.x),Z(p.y),spot?12:5,{dx:p.vx*scale*.5,dz:p.vy*scale*.5,up:spot?3.4:2.1,wide:1.5,size:.055,colors:WATER});
      else if(id==='grass'||id==='ash')fly.burst(X(p.x),Z(p.y),4,{dx:p.vx*scale*.45,dz:p.vy*scale*.45,up:2.4,wide:.9,size:id==='ash'?.10:.045,colors:SOIL,drag:id==='ash'?2:0});
     }else step(p,X(p.x)+side*Math.cos(a),Z(p.y)-side*Math.sin(a),spot,speed);
    }
    if(prev&&((skid&&t-prev.t>.051)||(!skid&&(wet||id==='ash')&&stride!==prev.stride&&(p.sprinting||soaked)))){
     const angle=Math.atan2(p.dx,p.dy),side=skid?0:stride%2?.21:-.21;
     marks.push({soaked,t,x:X(p.x)+side*Math.cos(angle),z:Z(p.y)-side*Math.sin(angle),angle,skid});
     if(marks.length>limit)marks.shift();
     prev.t=t;
    }
    if(prev)prev.stride=stride;else feet.set(p.id,{stride,t});
   }
   const lifetime=wet?1.12:id==='ash'?6:2.5;
   while(marks.length&&t-marks[0].t>=lifetime*(marks[0].soaked?2.4:1))marks.shift();
   print.count=marks.length;
   marks.forEach((f,i)=>{
    const fade=Math.max(0,1-((t-f.t)/(lifetime*(f.soaked?2.4:1)))**3)*(f.soaked?1.3:1);
    temp.rotation.set(-PI/2,0,f.angle);temp.position.set(f.x,.021,f.z);
    temp.scale.set((f.skid?.31:.105)*fade,(f.skid?.69:.20)*fade,1);
    temp.updateMatrix();print.setMatrixAt(i,temp.matrix);
   });
   if(print.count)print.instanceMatrix.needsUpdate=true;
  }
  // Ball: a fountain in the puddle, a tail of water on a wet pitch, a puff where it lands.
  const live=!g.cinematic||!!g.cinematic.live;
  if(live&&!calm){
   const n=Math.hypot(b.vx||0,b.vy||0),x=X(b.x),z=Z(b.y),f=g.splash;
   if(f&&f.at!==splashAt){
    splashAt=f.at;
    if(f.kind==='puddle'){fly.burst(X(f.x),Z(f.y),34,{dx:(b.vx||0)*scale*.3,dz:(b.vy||0)*scale*.3,up:5.6,wide:2.4,size:.085,colors:WATER});fly.ring(X(f.x),Z(f.y),1.7);fly.ring(X(f.x),Z(f.y),.9,0xffffff,.55)}
    else fly.burst(X(f.x),Z(f.y),12,{up:1.8,wide:1.2,size:.15,colors:SOIL,drag:2.4});
   }
   if(ballZ>12&&(b.z||0)<=2&&b.owner==null){
    if(wet){fly.burst(x,z,9,{up:2.6,wide:1.5,size:.045,colors:WATER});fly.ring(x,z,.8)}
    else if(id!=='hall')fly.burst(x,z,6,{up:1.5,wide:.9,size:id==='grass'?.04:.11,colors:SOIL,drag:id==='grass'?0:2.4});
   }
   if(wet&&b.owner==null&&(b.z||0)<4&&n>190&&t-trail>.035){trail=t;fly.burst(x,z,2,{dx:-b.vx*scale*.10,dz:-b.vy*scale*.10,up:2.2,wide:.35,size:.036,colors:WATER})}
   ballZ=b.z||0;fly.tick(t);
  }else fly.clear();
  print.visible=live;
  if(calm){if(rain)rain.visible=splash.visible=false;return}
  for(let j=0;j<trees.length;j++)trees[j].rotation.z=(wet?.051:.021)*Math.sin(t*1.83+j);
  if(!rain)return;
  rain.visible=splash.visible=true;
  const x=X(b.x),z=Z(b.y);
  rain.position.set(Math.round(x/8)*8,0,Math.round(z/6)*6);
  const pos=rain.geometry.attributes.position;
  if(rain.userData.phase!==t){
   const dt=t-(rain.userData.phase??t);
   rain.userData.phase=t;
   for(let i=0;i<pos.count;i+=2){
    const y=(pos.getY(i)-dt*15+160)%16;
    const px=(pos.getX(i)-dt*1.64+64.5)%43-21.5;
    pos.setY(i,y);pos.setY(i+1,y+.30);pos.setX(i,px);pos.setX(i+1,px+.033);
   }
   pos.needsUpdate=true;
  }
  for(let i=0;i<36;i++){
   const k=i*.61+t*2.7,f=Math.floor(k);
   temp.rotation.set(-PI/2,0,0);temp.scale.setScalar(.23*(k-f));
   temp.position.set(clamp(x+12*Math.sin(f*11+i),-far,far),.029,clamp(z+10*Math.sin(f*19-i),-wide,wide));
   temp.updateMatrix();splash.setMatrixAt(i,temp.matrix);
  }
  splash.instanceMatrix.needsUpdate=true;
 };
}
// Fixed 3D upgrades use one group each. A full-size version appears on clay.
// The club house of the story. 0 locked and boarded up, 1 open, 2 repaired,
// 3 decorated, 4 full of life. Built 4.8 wide, the front faces +z.
function clubHouse(parent,level,color,x,z,scale=1){
 const o=new T.Group();o.name='club-house';o.position.set(x,0,z);o.scale.setScalar(scale);parent.add(o);
 const front=scale>1.5&&!lean()&&window.KiezPictures?.['club'+level];
 if(front){
  // Five states of the same house, rendered in Blender. A plain body behind gives depth.
  const map=new T.TextureLoader().load(front);map.encoding=T.sRGBEncoding;map.anisotropy=8;const k=4.8/10.4;
  const face=mesh(new T.PlaneGeometry(11.2*k,8*k),new T.MeshBasicMaterial({map,alphaTest:.5,toneMapped:false}),0,4*k,.78,o);face.name='club-front';
  box(4.75,1.75,1.5,mat(level>1?0xd9bd8c:0x8d8274),0,.87,0,o);const roof=box(4.9,.08,1.6,mat(level>1?0x9c3a28:0x5e5450),0,2.1,-.1,o);roof.rotation.x=-.5;
  return o;
 }
 const fixed=level>1,ink=mat(0x14223a),wood=mat(0x8b6642),plaster=mat(fixed?0xf3dcae:0x9a8f80),roof=mat(fixed?0xc4482f:0x5e4a47),trim=mat(fixed?color:0x6b6a6c);
 const block=(w,h,d,m,px,py,pz)=>box(w,h,d,m,px,py,pz,o);
 const glow=new T.MeshBasicMaterial({color:0xffd98a}),black=mat(0x0c1424);
 block(4.8,1.7,1.5,plaster,0,.85,0);block(4.9,.3,1.6,trim,0,.15,0);
 for(const side of [-1,1]){const slab=block(5.2,.1,1.16,roof,0,2.02,side*.46);slab.rotation.x=side*.62}
 for(const side of [-1,1]){
  const gable=new T.Shape();gable.moveTo(-.75,0);gable.lineTo(.75,0);gable.lineTo(0,.56);
  const g=mesh(new T.ShapeGeometry(gable),new T.MeshStandardMaterial({color:plaster.color,side:T.DoubleSide}),side*2.4,1.7,0,o);g.rotation.y=PI/2;
 }
 block(.32,.7,.32,mat(0x7d3b2c),1.6,2.42,-.3);
 for(const wx of [-1.72,1.72]){
  block(1.08,.78,.06,ink,wx,.95,.76);block(.92,.62,.07,level?glow:black,wx,.95,.78);
  if(level){block(.05,.62,.09,ink,wx,.95,.79);block(.92,.05,.09,ink,wx,.95,.79)}
  if(!level)for(const a of [-.22,.2]){const plank=block(1.25,.15,.05,wood,wx,.95+a*.7,.84);plank.rotation.z=a}
  if(level>2){block(1.05,.14,.2,wood,wx,.5,.87);for(let i=-2;i<3;i++)mesh(new T.SphereGeometry(.09,7,5),mat([0xff5a6e,0xffd04a,0xff8fd0][(i+2)%3]),wx+i*.2,.63,.89,o)}
 }
 block(.86,1.3,.06,ink,0,.65,.76);
 if(level){block(.7,1.18,.07,glow,0,.61,.78);const door=block(.68,1.18,.06,trim,-.62,.61,1.05);door.rotation.y=1.1}
 else{block(.7,1.18,.07,mat(0x4a3a35),0,.61,.78);for(const a of [-.5,.5]){const plank=block(1.05,.15,.05,wood,0,.7,.85);plank.rotation.z=a}}
 block(1.1,.1,.5,mat(0xa8a29a),0,.05,1.02);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
 const c=canvas.getContext('2d');c.fillStyle=fixed?'#13294a':'#4b4a48';c.fillRect(0,0,512,96);
 c.strokeStyle=fixed?color:'#6d6a64';c.lineWidth=8;c.strokeRect(6,6,500,84);
 c.textAlign='center';c.textBaseline='middle';c.font='italic 1000 54px system-ui';c.fillStyle=fixed?'#fff0c8':'#8d877b';c.fillText('FC ASCHEPLATZ',256,51);
 if(!fixed){c.fillStyle='#4b4a48';for(let i=0;i<26;i++)c.fillRect(i*97%500,i*41%90,5+i%4*5,4)}
 const tx=new T.CanvasTexture(canvas);tx.encoding=T.sRGBEncoding;
 const sign=mesh(new T.PlaneGeometry(2.5,.47),new T.MeshBasicMaterial({map:tx}),0,1.66,.98,o);sign.rotation.x=-.12;if(!level)sign.rotation.z=-.07;
 if(level>2)for(let i=0;i<=12;i++){
  const f=mesh(new T.ConeGeometry(.11,.24,3),new T.MeshBasicMaterial({color:[0xffd23f,0xff5a3c,0x38e0b8][i%3]}),(i-6)*.4,1.44-.16*Math.sin(i/12*PI),1.06,o);f.rotation.z=PI;
 }
 if(level>3){
  for(let i=0;i<=14;i++)mesh(new T.SphereGeometry(.065,7,5),glow,(i-7)*.36,2.1-.22*Math.sin(i%7/7*PI),1.12,o);
  const gold=mat(0xffc83d,.3);cyl(.2,.08,.26,gold,0,2.86,0,o);cyl(.05,.13,.2,gold,0,2.65,0,o);
  for(const side of [-1,1]){block(.62,.07,.62,wood,side*1.75,.42,1.5);for(const a of [-.24,.24])block(.06,.42,.06,wood,side*1.75+a,.21,1.5);block(.62,.5,.06,wood,side*1.75,.7,1.22)}
 }
 return o;
}
// Stairs down to the trains, with a lamp of our own instead of a city's logo.
function metroStop(parent,color,x,z){
 const o=new T.Group();o.name='metro';o.position.set(x,0,z);parent.add(o);
 const ink=mat(0x10213d),rail=mat(color);
 box(2.5,.12,1.5,mat(0xb9b2a6),0,-.02,0,o);box(2.1,.02,1.1,mat(0x060b16),0,.05,0,o);
 for(let i=0;i<5;i++)box(.24,.03,1.04,mat([0xd8cfbd,0xa9a192,0x7c766c,0x514d49,0x2d2b2c][i]),-.86+i*.27,.07,0,o);
 for(const side of [-1,1]){box(2.2,.07,.07,rail,0,.62,side*.62,o);for(const a of [-1.05,0,1.05])box(.07,.6,.07,ink,a,.32,side*.62,o)}
 box(.07,.07,1.3,rail,1.05,.62,0,o);cyl(.04,.05,1.5,ink,1.3,.75,.62,o);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d');
 c.fillStyle='#ffd23f';c.beginPath();c.arc(64,64,62,0,7);c.fill();c.fillStyle='#14223a';c.font='1000 88px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('U',64,70);
 const tx=new T.CanvasTexture(canvas);tx.encoding=T.sRGBEncoding;
 const disc=mesh(new T.CircleGeometry(.42,24),new T.MeshBasicMaterial({map:tx,transparent:true}),1.3,1.72,.62,o);disc.rotation.x=-.5;
}
function homeCourt(world,h,width,depth,mini=false){
 if(!h)return;
 if(!mini&&h.house!=null)clubHouse(world,h.house,h.color,width*.5,-(depth+9.6),2.2);
 const owns=i=>h.works.includes(i),side=width-.14,far=depth+.45;
 const parent=new T.Group();world.add(parent);parent.name='home-court';
 const trim=mat(h.color),dark=mat(0x0d1d35),gold=mat(0xffbb39,.32);
 const block=(w,t,d,m,x,y,z)=>box(w,t,d,m,x,y,z,parent);
 if(owns(0)&&!mini)for(const obj of nets){
  const cords=obj.line||obj.net;
  if(cords?.material?.color)cords.material.color.set(h.color);
 }
 if(owns(1)){
  const canvas=h.paint?.()||document.createElement('canvas');
  const tx=new T.CanvasTexture(canvas);tx.encoding=T.sRGBEncoding;
  const banner=new T.MeshBasicMaterial({map:tx,side:T.DoubleSide});
  const w=mini?3.3:7.6,tall=w/2.5;
  for(const sign of [-1,1]){
   const tag=mesh(new T.PlaneGeometry(w,tall),banner,sign*width*.64,tall/2+.15,-far,parent);
   tag.rotation.x=mini?-.65:0;
   // In town the label boards cover the kiosks, so it also hangs by the trains.
   if(mini){const board=mesh(new T.PlaneGeometry(3.7,1.48),banner,sign*3.9,2.75,9.1,parent);board.rotation.x=-.93}
  }
 }
 if(owns(2)){
  for(const sign of [-1,1]){
   for(const z of [-1,1]){
    const long=width*.69;
    block(long,mini?.32:.66,.16,dark,sign*side*.62,.3,z*far);
    block(long,.07,.17,trim,sign*side*.62,mini?.47:.65,z*far);
   }
  }
 }
 if(owns(3)){
  const light=new T.MeshBasicMaterial({color:0xfff8d5});
  for(const sign of [-1,1]){
   const x=sign*(width+.41),y=mini?2.36:7.8;
   block(.12,y,.12,dark,x,y/2,-depth*.62);
   block(mini?1.12:2.1,mini?.49:.86,.24,dark,x,y,-depth*.62);
   for(let j=-1;j<=1;j++)block(mini?.25:.55,mini?.33:.62,.10,light,x+j*(mini?.32:.63),y,-depth*.62+.14);
  }
  if(!mini&&!lean()){const key=new T.DirectionalLight(0xaddfff,.54);key.position.set(1,11,-8);world.add(key)}
 }
 if(owns(4)){
  for(let i=0;i<3;i++)block(width*.61,.27,.68,i%2?dark:trim,0,.135+i*.27,-depth-1-i*.62);
 }
 for(let i=0;i<h.cups;i++){
  const x=(i-(h.cups-1)*.5)*.62+width*.46,z=depth+.45;
  block(.51,.42,.48,dark,x,.21,z);cyl(.18,.09,.18,gold,x,.51,z,parent);
  cyl(.24,.09,.31,gold,x,.74,z,parent);
 }
 if(h.fans||owns(4)){
  const n=Math.min(mini?12:30,h.fans+(owns(4)?6:0));
  if(n<1)return;
  const seats=[];
  for(let i=0;i<n;i++){
   const x=(i%2?-1:1)*(.46+(i>>1)*(mini?.66:.65)),z=-(depth+1.12);
   seats.push([new T.Vector3(x,owns(4)?.21:0,z),-x*.04,true,false]);
  }
  if(!mini){
   const prev=crowdStep,extra=window.Street3D.crowd(parent,'ash',h.color,seats);
   crowdStep=(g,dt)=>{prev(g,dt);extra(g,dt)};
  }else{
   const fans=new T.InstancedMesh(new T.CapsuleGeometry(.145,.31,3,6),new T.MeshBasicMaterial({color:h.color}),n);
   const dummy=new T.Object3D();
   seats.forEach(([p],i)=>{dummy.position.set(p.x,p.y+.36,p.z);dummy.rotation.z=(i%3-1)*.22;dummy.updateMatrix();fans.setMatrixAt(i,dummy.matrix);fans.setColorAt(i,new T.Color(i%3?0xffffff:0xff8a55))});
   parent.add(fans);
   for(const [p] of seats)mesh(new T.SphereGeometry(.138,7,5),gold,p.x,p.y+.71,p.z,parent);
  }
 }
}

// Real soft shadows of players and ball. Weak phones keep the flat silhouettes.
let shade=null;
function sunShade(light,g){
 const q=light.shadow,w=(g.bounds?X(g.bounds.r):19.6)+3,d=(g.bounds?Z(g.bounds.b):11)+4;
 q.mapSize.set(2048,2048);q.radius=3.5;q.bias=-.0004;q.normalBias=.035;
 Object.assign(q.camera,{left:-w,right:w,top:d+2,bottom:-d-2,near:4,far:62});q.camera.updateProjectionMatrix();shade=light;
}
const softShade=()=>!!shade&&!lean()&&level<2;
function shadeLevel(){
 if(!shade)return;
 const fine=level?1024:2048,q=shade.shadow;
 if(q.mapSize.x!==fine){q.mapSize.set(fine,fine);q.radius=level?2:3.5;q.map?.dispose();q.map=null}
 // The first step only draws fewer pixels. Light, shadow and colours stay as
 // they are, so nobody sees the picture change in the middle of a match.
 const on=!lean()&&level<2;
 if(shade.castShadow!==on){shade.castShadow=on;renderer.shadowMap.enabled=on;renderer.shadowMap.type=T.PCFSoftShadowMap;scene.traverse(o=>{if(o.material)for(const m of [].concat(o.material))m.needsUpdate=true})}
 for(const a of players.values()){a.cast.visible=!on;a.contact.material.opacity=on?.36:.58}
}
function setup(g){disposeWorld();shade=null;const col=palette[g.cfg.field]||palette.grass;scene=new T.Scene();scene.background=new T.Color(g.cfg.field==='hall'?0x25303a:g.cfg.field==='grass'?0xa8d7e5:g.cfg.field==='ash'?0xffb875:0xac6c95);scene.fog=new T.Fog(scene.background,43,99);
 if(canHDR()&&!lean())scene.environment=radiance(g.cfg.field);
 camera=new T.PerspectiveCamera(42,1.62,.38,180);camera.position.set(0,30,29);camera.lookAt(0,0,0);scene.add(new T.HemisphereLight(0xfff5ea,0x8094ac,scene.environment?.7:1.51));const light=new T.DirectionalLight(col.light,lean()?1.68:2.75);light.position.set(-16,25,11);scene.add(light);sunShade(light,g);if(['ash','cage'].includes(g.cfg.field)){
 const sunset=new T.DirectionalLight(g.cfg.field==='ash'?0xffa65b:0xff7f89,lean()?1.59:.85);
 sunset.position.set(26,12,-8);scene.add(sunset);light.intensity=lean()?1.18:2.7;
}const before=new Set(scene.children);fieldDetails(g.cfg.field,g.goalSize===86||g.cfg.drill&&['penalty','shot','free'].includes(g.cfg.drill)?'team':g.cfg.format,g.players[0]?.look?.shirt,g.bounds?(g.bounds.b-g.bounds.t)/488:1,g.goalSize);if(g.bounds){const arena=new T.Group();for(const item of scene.children.slice())if(!before.has(item)){scene.remove(item);arena.add(item)}arena.scale.set((g.bounds.r-g.bounds.l)/870,1,(g.bounds.b-g.bounds.t)/488);for(const el of arena.children){
 if(el.name==='goal-frame'){
  el.scale.x/=arena.scale.z;el.scale.z/=arena.scale.x;
 }else if(el.name==='supporters'){
  el.scale.x/=arena.scale.x;el.scale.z/=arena.scale.z;
  el.position.z=-12.1*(arena.scale.z-1)/arena.scale.z;
 }
}
scene.add(arena);
terrace(g.cfg.field,g.bounds,g.players[0]?.look?.shirt);
perimeter(g.cfg.field,g.bounds);
if(g.cfg.field==='ash'&&!g.cfg.drill&&g.home)homeCourt(scene,g.home,X(g.bounds.r),Z(g.bounds.b));
}if(g.cones)slalomTrack(g);if(g.cfg.drill==='tackle'){tackleRing=mesh(new T.RingGeometry(.95,1.0,40),new T.MeshBasicMaterial({color:0xd9fc72,side:T.DoubleSide,transparent:true,opacity:.55}),0,.05,0);tackleRing.rotation.x=-PI/2;}ball=matchBall();ball.name='match-ball';shadow=mesh(new T.PlaneGeometry(1.22,1.22),new T.MeshBasicMaterial({map:softDisc(),color:0x101715,transparent:true,opacity:.38,depthWrite:false}),0,.04,0);shadow.rotation.x=-PI/2;halo=mesh(new T.SphereGeometry(.48,16,12),new T.MeshBasicMaterial({color:0xf8ff75,transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending}),0,.35,0);makeEffects();findBlockers(g);updateAir=atmosphere(g);worldKey=g.cfg.field+'|'+g.cfg.format+'|'+(g.cfg.drill||'')}
// The system may take the GPU away, typically while the app is in the
// background. Build a new renderer and return to the running match.
let current=null,revival=0,revivals=0;
function dropRenderer(){
 disposeWorld();ready=false;
 renderer.dispose();renderer.domElement.remove();renderer=null;
}
function guardContext(gpu){
 gpu.domElement.addEventListener('webglcontextlost',e=>{
  e.preventDefault();if(renderer!==gpu)return;
  ready=false;container.classList.remove('ready');
  // Usually the graphics memory ran out: come back with a lighter picture.
  if(!document.hidden&&quality==='auto'&&level<2){level++;meter=null;keepLevel()}
  window.Diag?.note?.('Grafik neu gestartet','Stufe '+level);
  clearTimeout(revival);revival=setTimeout(revive,500);
 });
 gpu.domElement.addEventListener('webglcontextrestored',()=>{if(renderer===gpu)revive()});
}
function revive(){
 clearTimeout(revival);
 if(ready||!current||revivals>5)return;
 if(document.hidden){revival=setTimeout(revive,1000);return}
 revivals++;const g=current;
 if(renderer)dropRenderer();
 if(begin(g))draw(g);
}
function begin(g){if(!T)return false;current=g;container=document.getElementById('webgl');if(!container)return false;try{if(renderer?.getContext().isContextLost())dropRenderer();if(!renderer){renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;container.appendChild(renderer.domElement);renderer.debug&&(renderer.debug.checkShaderErrors=false);guardContext(renderer)}setup(g);ready=true;container.classList.add('ready');return true}catch(e){console.warn('3D fallback:',e.message);ready=false;container.classList.remove('ready');return false}}
// Choreography is time-based. Keyframes are expressed in local joint angles, so
// every body type follows the same action without changing its gameplay hitbox.
const lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const swingAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const durations={shot:.32,pass:.32,power:.58,slide:.38,trick:.42,hook:.42,save:.45,bump:.28,recoil:.35};
const tracks={
 passSet:[[0,{}],[.67,{bx:.22,tw:-.45,ry:.58,rk:1.04,ly:-.21,lk:.39,laz:1.15,raz:-.54}],[1,{tw:-.21,ry:.15,rk:.74,bx:.2,laz:.92}]],
 heelPass:[[0,{bx:.21,ry:-.34,rk:.61,laz:.72}],[.22,{bx:.48,tw:-.38,ry:.78,rk:.46,lk:.46,laz:1.34,raz:-1.1}],[.62,{bx:.38,tw:-.69,ry:.47,rk:1.24,raz:-.77}],[1,{}]],
 hurdle:[[0,{bx:.28,lk:.75,rk:.76}],[.42,{by:.49,ly:-1.44,lk:1.31,ry:.43,rk:1.58,laz:1.3,raz:-1.78,tw:.29}],[.76,{by:.14,ly:-.49,lk:.61,ry:-.88,rk:1.39,laz:1.2}],[1,{lk:.75,rk:.66}]],
 smother:[[0,{bx:.85,lk:1.78,rk:1.65}],[.32,{bx:1.12,ly:-1.22,ry:-1.16,lk:2.22,rk:2.19,lax:-1.1,rax:-1.1,ley:-1.43,rey:-1.43}],[.71,{bx:.46,lk:1,rk:.75,lax:-.62,rax:-.62}],[1,{}]],
 flickfire:[[0,{}],[.17,{bx:.28,tw:-.45,ry:.18,rk:1.04,ly:-.45,lk:.57}],[.34,{by:.15,bx:-.28,ry:-1.28,rk:.74,laz:1.34,raz:-1.42}],[.64,{bx:-.21,ry:-.86,rk:.45,tw:.42,laz:1.13,raz:-.9}],[1,{}]],
 switchback:[[0,{}],[.22,{tw:.77,bx:.22,roll:-.2,laz:1.25,raz:-.84}],[.45,{tw:-.94,bx:.43,roll:.34,ly:-.88,lk:1.36}],[.72,{tw:.58,ry:-1.1,rk:.69,laz:1.43,raz:-1.2}],[1,{}]],
 orbit:[[0,{}],[.21,{tw:.34,bx:.18,roll:.1,laz:1.2,raz:-1.25}],[.54,{tw:-.65,bx:.31,roll:-.22,ly:-1.12,lk:1.21,laz:1.52,raz:-1.5}],[.78,{tw:.32,ry:-.87,rk:1.17,laz:.94,raz:-1.22}],[1,{}]],
 wall:[[0,{bx:.22,ry:-.86,rk:.52}],[.22,{by:.26,roll:.34,ly:-1.22,lk:1.55,ry:.13,rk:1.2,laz:1.45,raz:-1.1}],[.5,{by:.81,roll:.69,ly:-.42,lk:.39,ry:-1.46,rk:1.24,tw:.63,raz:-2.3,laz:1.27}],[.76,{by:.48,roll:.32,ly:-.95,lk:1.1,ry:.2,rk:.84,laz:1.71,raz:-1.62}],[.92,{bx:.46,lk:1.1,rk:.66}],[1,{}]],
 sombrero:[[0,{bx:.17}],[.19,{bx:-.36,tw:.47,ry:-1.2,rk:.19,laz:1.2,raz:-.87}],[.49,{bx:-.21,tw:-.74,ly:-1.26,lk:1.27,ry:.37,rk:1.13,laz:1.76,raz:-1.44}],[.76,{bx:.4,ry:-1.31,rk:1.42,lax:-.87,rax:1.1}],[1,{}]],
 reverse:[[0,{bx:.23}],[.29,{roll:-.57,tw:-.45,laz:1.12,raz:-1.45}],[.65,{roll:.56,tw:.64,laz:1.72,raz:-.61}],[1,{}]],
 heel:[[0,{bx:.32}],[.29,{bx:.62,tw:.52,laz:1.35,raz:-1.64}],[.48,{tw:1.13,by:.14,ry:.62,rk:1.45,lax:.87,rax:-.77}],[.77,{tw:.42,bx:.29,laz:1.5,ly:-1.1,lk:.83}],[1,{}]],
 around:[[0,{bx:.27}],[.21,{bx:-.19,laz:1.09,raz:-1.25}],[.5,{bx:-.31,tw:.54,roll:-.24,laz:1.63,raz:-1.11}],[.76,{bx:.27,tw:-.36,laz:.65,raz:-1.47}],[1,{}]],
 setTrick:[[0,{}],[.63,{bx:.26,tw:-.24,ly:-.49,lk:.57,ry:-.24,rk:.52,laz:.69,raz:-.68}],[1,{bx:.22,tw:-.19,ry:-.23,rk:.28}]],
 scissors:[[0,{bx:.16,ly:-.18,lk:.3,ry:-.31,rk:.5}],
  [.18,{bx:.35,tw:.63,roll:.34,ly:-1.17,lk:.66,laz:.94,raz:-1.12}],
  [.34,{bx:.31,tw:.16,roll:.29,ly:-.45,lk:.53,ry:-.42,rk:.51}],
  [.51,{bx:.36,tw:-.67,roll:-.4,ry:-1.18,rk:.62,laz:1.04,raz:-.88}],
  [.66,{bx:.38,tw:-.09,roll:-.23,ry:-.51,rk:.63,lk:.46}],
  [.83,{bx:.46,tw:.61,roll:.31,ly:-1.08,lk:.43,ry:.17,rk:.71,laz:1.04,raz:-.72}],[1,{}]],
 pop:[[0,{bx:.15,tw:-.24,ry:-.34,rk:.54}],[.16,{bx:-.21,ry:-1.45,rk:.24,ly:-.19,lk:.33,laz:1.39,raz:-1.11}],
  [.39,{bx:.05,tw:-.4,by:.14,ry:-.41,rk:1.03,ly:-1.12,lk:.49,lax:.92,rax:-.85}],
  [.69,{bx:.42,tw:.46,by:.08,ry:-1.36,rk:.65,ly:.36,lk:1.14,lax:-.87,rax:.93}],[1,{}]],
 push:[[0,{bx:.18,ly:-.5,lk:.84,ry:-.86,rk:.28,lax:-.56,rax:.42}],[.34,{bx:.39,tw:-.42,ry:-1.22,rk:.19,ly:.36,lk:1.04,lax:-1.06,rax:.98}],[.73,{bx:.54,ry:.17,rk:.52,ly:-1.28,lk:1.51,rax:-.85,lax:1.02}],[1,{}]],
 chop:[[0,{}],[.22,{bx:.21,tw:-.62,ly:-.98,lk:.96,ry:-.56,rk:.88,laz:1.24,raz:-1.1}],[.43,{by:.16,tw:.75,ly:-.87,lk:1.43,ry:-.62,rk:1.23,laz:1.52,raz:-1.34}],[.61,{bx:.44,roll:-.44,tw:-.87,ly:-1.15,lk:.68,ry:.42,rk:.85,rax:-1.12,lax:.87}],[1,{}]],
 hocus:[[0,{}],[.23,{bx:.21,tw:-.62,ry:-.87,rk:1.14,laz:1.34,raz:-.7}],[.48,{bx:.35,tw:.91,ry:.24,rk:1.43,ly:-.41,lk:.72,laz:.81,raz:-1.73}],[.68,{tw:-.84,roll:.14,ry:-.47,rk:.85,ly:-.64,lk:1.1,laz:1.46,raz:-1.22}],[1,{}]],
 juggle:[[0,{bx:-.12,tw:-.22,ry:-.88,rk:.29,ly:-.19,lk:.25,laz:1.06,raz:-.92}],
  [.22,{bx:-.19,tw:.28,ry:-1.14,rk:.78,laz:1.02,raz:-.87}],
  [.55,{bx:.06,tw:.04,ry:-.23,rk:.42,ly:-.18,lk:.26,laz:.68,raz:-.68}],
  [.81,{bx:-.07,tw:.25,ly:-.67,lk:.72,laz:.91,raz:-.98}],
  [1,{bx:-.12,tw:.22,ly:-.88,lk:.29,ry:-.19,rk:.25,laz:.92,raz:-1.06}]],
 stumble:[[0,{bx:.47,ly:-.62,lk:.53,ry:.23,rk:.65}],[.24,{bx:.71,tw:-.34,roll:.55,ry:-1.27,rk:.51,ly:.34,lk:1.14,laz:1.96,raz:-1.28}],
  [.52,{bx:.48,tw:.71,roll:.38,ly:-1.27,lk:.86,ry:.15,rk:.65,laz:1.11,raz:-2.28}],
  [.76,{bx:.21,tw:-.53,roll:-.23,ry:-.69,rk:.87,laz:1.32,raz:-1.08}],[1,{}]],
 fake:[[0,{bx:.28,tw:-.45,ry:.72,rk:1.04,laz:.65,raz:-.66}],
  [.29,{bx:.32,tw:.78,ly:-.25,lk:.39,ry:-.86,rk:.28,laz:1.4,raz:-1.12}],
  [.48,{bx:.39,tw:.47,ry:-.42,rk:.71,laz:.58,raz:-.65}],[1,{}]],
 throwIn:[[0,{bx:-.12,ly:-.21,ry:.22,lk:.24,rk:.10,lax:-2.95,rax:-2.95,ley:-.54,rey:-.54,laz:-.12,raz:.12}],
 [.3,{bx:-.23,ly:-.32,ry:.21,lk:.31,lax:-3.05,rax:-3.05,ley:-.50,rey:-.50,laz:-.11,raz:.11}],
 [.56,{bx:.14,ly:-.42,ry:.17,lk:.37,lax:-2.78,rax:-2.78,ley:-.08,rey:-.08,laz:-.13,raz:.13}],
 [.78,{bx:.47,lk:.44,rk:.51,lax:-1.6,rax:-1.6,ley:-.08,rey:-.08,laz:.25,raz:-.25}],[1,{}]],
 scoop:[[0,{bx:.35,ly:-.42,lk:.55,ry:.14,rk:.86}],[.34,{bx:.48,ry:-.86,rk:.66,ly:.18,lk:.52,laz:.94,raz:-1.25}],[.72,{bx:-.12,ry:-1.18,rk:.2,ly:.11,lk:.28,laz:1.27,raz:-1.32}],[1,{ry:-.61,rk:.69}]],
 vcut:[[0,{bx:.28,tw:.21,ry:-.92,rk:.32,ly:.08,lk:.36}],[.24,{roll:-.25,bx:.44,tw:-.45,ry:.35,rk:1.17,lk:.73,laz:.93,raz:-1.18}],[.58,{tw:.94,roll:.37,spread:.48,ry:-.93,rk:.45,ly:.24,lk:.56,laz:1.36,raz:-1.08}],[1,{}]],
 double:[[0,{bx:.24,ly:-.27,lk:.61,ry:-.72,rk:.43}],[.17,{tw:.63,roll:.29,spread:.47,ry:-.93,rk:.41,laz:1.23}],[.48,{tw:-.85,roll:-.34,ly:-.69,lk:.46,ry:.38,rk:.88,laz:.7,raz:-1.47}],[.8,{tw:.67,roll:.28,ly:.29,lk:.45,ry:-1,rk:.64,laz:1.27,raz:-1.2}],[1,{}]],
 poke:[[0,{bx:.35,ly:-.4,lk:.9,ry:-.5,rk:.64,laz:.74,raz:-.66}],
  [.36,{bx:.24,tw:.52,roll:-.24,ry:-1.42,rk:.05,ly:.52,lk:1.02,laz:1.62,raz:-1.10}],
  [.73,{bx:.56,tw:.35,ly:-.36,lk:1.02,ry:-.47,rk:.54,lax:-.62,rax:.25}],[1,{}]],
 rainbow:[[0,{bx:.26,ry:.3,rk:1.04}],[.22,{bx:.58,ry:.45,rk:1.77,ly:-.32,lk:.55,laz:1.1,raz:-1.38}],[.43,{bx:-.19,by:.18,ly:-1.23,lk:.85,ry:.51,rk:1.4,laz:1.49,raz:-1.08}],[.68,{bx:.25,ly:-.66,ry:.52,rk:.52}],[1,{}]],
 elastic:[[0,{bx:.24,ry:-.62,rk:.54}],[.24,{roll:-.28,spread:.59,ry:-.59,tw:-.45,laz:1.14,raz:-1.45}],[.49,{tw:.77,roll:.34,ry:-1.08,rk:.6,ly:.18,lk:.66,laz:1.19}],[1,{}]],
 roulette:[[0,{bx:.23,ry:-.91,rk:.75}],[.35,{bx:.28,tw:.75,ly:-.86,lk:.6,ry:-.49,rk:.61,laz:1.45,raz:-1.29}],[.72,{tw:-.32,ly:.29,lk:.73,ry:-.87,rk:.54,laz:1.2,raz:-.66}],[1,{}]],
 tumble:[[0,{bx:.23,ly:-.77}],[.31,{by:.17,bx:-.5,ly:-.86,ry:-1.3,lk:.76,rk:1.11,laz:1.83,raz:-1.8}],[.73,{bx:.4,ry:-.67,rk:1.36,ly:-.84,lk:1.26}],[1,{}]],
 cross:[[0,{bx:.22,tw:-.45,ry:-.91,rk:.28,rax:.76,lax:-.62,raz:-.68,laz:.65}],[.34,{bx:-.19,tw:.41,ry:-1.6,rk:.15,ly:.26,roll:.18,laz:1.04,raz:-.85}],[1,{}]],
 pull:[[0,{bx:.22,tw:.28,ry:-.7,rk:.21}],[.32,{bx:.5,tw:.27,ry:-.86,rk:.68,raz:-.78,laz:.82}],[.67,{bx:-.12,tw:-.49,ry:.5,rk:1.06,ly:-.49,roll:-.15}],[1,{}]],
 nutmeg:[[0,{bx:.33,tw:-.31,ly:-.4,lk:.29}],[.24,{bx:.16,ry:-1.14,rk:.22,roll:-.25,laz:1,raz:-.86}],[.52,{bx:.48,tw:.46,ry:.49,rk:.8,ly:-.63,lk:.41}],[1,{}]],
 gate:[[0,{}],[.17,{bx:.1,spread:.49,laz:.69,raz:-.66,lk:.3,rk:.3}],[.68,{bx:.28,spread:.57,ly:-.24,ry:-.31,laz:1,raz:-1.12}],[1,{}]],
 block:[[0,{spread:.32}],[.16,{bx:.38,spread:.65,ly:-.4,ry:-.33,lk:.5,rk:.41,laz:.84,raz:-.82}],[.70,{bx:.34,spread:.58,lk:.46,rk:.48,laz:.83,raz:-.72}],[1,{}]],
 thigh:[[0,{bx:-.12,tw:-.24,ry:-.86,rk:.74}],[.22,{ry:-1.64,rk:1.55,ly:-.19,lk:.3,tw:.31,laz:1.21,raz:-1.14}],[.66,{ry:-.74,rk:.83,bx:.31}],[1,{}]],
 chest:[[0,{bx:-.29,by:.18,tw:.23,laz:1,raz:-1,ry:-.8,rk:1.25}],[.46,{bx:.27,ry:-.87,rk:1.18}],[1,{}]],
 pickUp:[[0,{bx:.41,lax:-.56,rax:-.56,lk:.57,rk:.57,ly:-.35,ry:-.35}],
  [.27,{bx:1.14,lk:1.91,rk:1.91,ly:-2,ry:-2,lax:-.08,rax:-.08,laz:.16,raz:-.16,ley:-.29,rey:-.29}],
  [.61,{bx:.42,lk:.79,rk:.79,ly:-.52,ry:-.52,lax:-.84,rax:-.84,ley:-1.15,rey:-1.15}],
  [1,{bx:-.12,ly:-.21,ry:.22,lk:.24,rk:.10,lax:-2.95,rax:-2.95,ley:-.54,rey:-.54,laz:-.12,raz:.12}]],
 windUp:[[0,{bx:.14,tw:-.11,laz:.54,raz:-.32}],
  [.43,{bx:.18,tw:-.74,roll:.13,ry:.52,rk:1.32,lax:-1.07,rax:.7,laz:1.18,raz:-.62}],
  [.78,{bx:.33,tw:-.11,ry:-.56,rk:1.19,lax:-.88,rax:.56,laz:.95,raz:-.74}],
  [1,{bx:.27,tw:.31,ry:-1.08,rk:.56,lax:-.62,rax:.68,laz:.65,raz:-.68}]],
 loadPower:[[0,{bx:.23,tw:-.24,ry:.57,rk:1.02,laz:.43,raz:-.38}],
  [.46,{bx:.05,tw:-.91,roll:.17,ry:.76,rk:1.5,lax:-1.06,rax:.91,laz:1.52,raz:-.92}],
  [.82,{bx:.38,tw:-.16,ry:-.65,rk:.79,lax:-.84,rax:.77,laz:1.25,raz:-.84}],
  [1,{bx:.25,tw:.38,ry:-1.13,rk:.58,lax:-.9,rax:.52,laz:.90,raz:-.87}]],
 shot:[[0,{bx:.27,tw:.31,by:0,ry:-1.12,rk:.28,ly:.18,lk:.32,rax:.68,lax:-.62,raz:-.68,laz:.65,rey:-.55,ley:-.7}],[.22,{bx:.13,ry:-1.62,rk:.19,ly:.23,lk:.35,rax:.48,lax:-.35,raz:-.80,laz:.74}],[.62,{bx:.06,ry:-.40,rk:.7,ly:.03,lk:.25,raz:-.25,laz:.25}],[1,{}]],
 pass:[[0,{bx:.12,ry:-.73,rk:.22,ly:.13,lk:.18,rax:.35,lax:-.35,raz:-.32,laz:.38}],[.38,{ry:-.93,rk:.24,ly:.08,lk:.24,raz:-.45,laz:.45}],[1,{}]],
 power:[[0,{bx:.25,tw:.38,by:0,ry:-1.55,rk:.25,ly:.48,lk:.75,rax:.52,lax:-.9,raz:-.87,laz:.90}],[.24,{bx:.28,by:.64,ry:-1.87,rk:.20,ly:.54,lk:1.04,rax:.9,lax:-.74,raz:-1.03,laz:1.03}],[.58,{bx:.25,by:.36,ry:-.65,rk:.72,ly:.13,lk:.64,raz:-.58,laz:.5}],[.80,{bx:.24,by:.04,ry:-.28,rk:.55,ly:-.18,lk:.56,raz:-.24,laz:.3}],[1,{}]],
 slide:[[0,{bx:-.28,by:.01,ry:-.65,rk:.14,ly:-.22,lk:.75,raz:-.65,laz:.65}],[.19,{bx:-1.02,by:.12,bz:.2,ry:-.34,rk:.14,ly:-.14,lk:.84,rax:-.30,lax:-.12,raz:-.86,laz:.76}],[.62,{bx:-.92,by:.14,bz:.21,ry:-.35,rk:.14,ly:-.13,lk:.75,raz:-.65,laz:.63}],[.88,{bx:.34,by:.03,ry:-.56,rk:1.18,ly:-.50,lk:1.18,rax:-.42,lax:-.44}],[1,{}]],
 trick:[[0,{bx:.15,tw:-.5,ly:-.72,lk:.6,ry:.2,rk:.45,raz:-.65,laz:.65}],[.32,{tw:.95,roll:.25,ly:-1.03,lk:.7,ry:.18,rk:.48,raz:-1.1,laz:.74}],[.70,{tw:-.55,roll:-.2,ry:-.77,rk:.66,ly:.16,lk:.48,raz:-.5,laz:.75}],[1,{}]],
 hook:[[0,{bx:.18,tw:.75,ry:-.55,rk:.45,ly:.12,lk:.45,raz:-.5,laz:.68}],[.38,{tw:1.42,roll:-.24,ry:-.85,rk:1.0,ly:-.15,lk:.65,raz:-.85,laz:.48}],[.77,{tw:.4,ry:.22,rk:.52,ly:-.35,lk:.66}],[1,{}]],
 // The gloves themselves are led to the ball in keeperHands.
 save:[[0,{bx:.06,by:.06,ly:-.34,ry:-.20,lk:.55,rk:.42,spread:.16,lax:-1.25,rax:-1.25,laz:.08,raz:-.08,ley:-.5,rey:-.5}],[.30,{bx:.46,by:0,ly:-.62,ry:-.40,lk:.98,rk:.86,spread:.19,lax:-1.15,rax:-1.15,ley:-.8,rey:-.8}],[.68,{bx:.30,ly:-.36,ry:-.24,lk:.58,rk:.50,lax:-.95,rax:-.95,ley:-1.0,rey:-1.0}],[1,{}]],
 // Shoulder charge: load the far leg, drive the shoulder in, catch the step.
 bump:[[0,{bx:.16,tw:-.20,roll:.12,ly:.28,lk:.85,ry:-.42,rk:.55,raz:-.35,laz:.55,rax:-.3,ley:-.8,rey:-1.1}],
  [.26,{bx:.42,tw:.72,roll:-.46,ly:.62,lk:.30,ry:-.78,rk:.98,rax:-.25,raz:-.16,rey:-1.7,lax:.75,laz:.75,ley:-.9}],
  [.52,{bx:.50,tw:.86,roll:-.52,ly:.20,lk:1.15,ry:-.34,rk:.52,rax:-.10,raz:-.20,rey:-1.5,lax:.45,laz:.95,ley:-.7}],
  [.78,{bx:.28,tw:.30,roll:-.18,ly:-.72,lk:.86,ry:.20,rk:.46,lax:-.3,laz:.5,raz:-.4,ley:-.6,rey:-.7}],[1,{}]],
 recoil:[[0,{bx:-.24,tw:-.32,roll:.28,ry:.25,rk:.26,ly:-.30,lk:.35,raz:-1.45,laz:1.25}],[.45,{bx:-.4,roll:.46,tw:-.5,ry:-.28,rk:.60,ly:-.23,lk:.65,raz:-1.2,laz:1.2}],[1,{}]]
};
function keyPose(base,act,u){const frames=tracks[act];if(!frames)return base;let i=0;while(i<frames.length-2&&u>frames[i+1][0])i++;const [a,x]=frames[i],[b,y]=frames[i+1],t=smooth(clamp((u-a)/(b-a),0,1)),v={};for(const k of Object.keys(base))v[k]=lerp(x[k]??base[k],y[k]??base[k],t);return v}
// Hip, knee and ankle pivots match the local coordinates of the Blender export.
// Find the bottom of both boots after articulation, then plant the lower foot.
const solePoint=new T.Vector3();
function applyPose(a,v){
 const ch=a.rig.ch,{hips,spine,head}=ch.J;
 const full=Math.abs(v.bx)>.58?.86:.22;
 hips.rotation.set(v.bx*full,v.tw*.32,v.roll*.55);
 spine.rotation.set(v.bx*(1-full),v.tw*.68,v.roll*.45);
 head.rotation.set(-v.bx*.46,-v.tw*.34,-v.roll*.25);
 // Exaggerate the overhead reach so the ball clears the oversized hair.
 const reach=v.reach||0;
 head.position.y=.54-.052*reach;
 head.rotation.x+=.22*reach;
 hips.position.y=.80;
 let floor=Infinity;
 for(const [i,l] of a.limbs.entries()){
  const hip=i?v.ry:v.ly,knee=i?v.rk:v.lk;
  l.leg.rotation.set(hip,0,l.side*(v.spread||.05));
  l.knee.rotation.x=knee;
  l.ankle.rotation.set(clamp(-hip-knee-v.bx*full,-.42,.34),0,0);
  l.arm.position.y=.39+.052*reach;
  l.arm.scale.y=1+.39*reach;
  l.arm.rotation.set(i?v.rax:v.lax,0,-(i?v.raz:v.laz));
  l.elbow.rotation.set(i?v.rey:v.ley,0,l.side*.1);
  for(const z of [-.045,.136]){
   solePoint.set(0,-.072,z);
   for(const joint of [l.ankle,l.knee,l.leg,hips])solePoint.applyQuaternion(joint.quaternion).add(joint.position);
   floor=Math.min(floor,solePoint.y);
  }
 }
 hips.position.y-=floor;
 a.body.position.set(v.sway||0,Math.max(0,v.by),v.bz);
 for(const lock of ch.hair.sway)lock.rotation.set(.19+v.bx*.4+Math.sin(a.walk*2)*a.pace*.16,0,v.roll*.65);
}
// For a scissor kick pivot around the pelvis, not the planted boot.
// The free leg rises first and the kicking foot meets the descending ball at 21/60s.
const glove=new T.Vector3(),armDown=new T.Vector3(0,-1,0),axisX=new T.Vector3(1,0,0);
const aimQuat=new T.Quaternion(),bendQuat=new T.Quaternion();
function airborne(a,act,u,p){
 const {hips,spine,head}=a.rig.ch.J;
 const rise=(from,to)=>smooth(clamp((u-from)/(to-from),0,1));
 const side=p.moveSide||1;
 if(act==='wall'){
  const jump=Math.sin(PI*u);
  hips.rotation.z*=side;spine.rotation.z*=side;spine.rotation.y*=side;
  const foot=a.limbs[side===1?0:1];
  foot.leg.rotation.z+=foot.side*jump*1.12;
  foot.ankle.rotation.z=-foot.side*.65*jump;
  head.rotation.z-=side*.42*jump;
 }
 if(act==='scissors'){
  for(let i=0;i<2;i++){
   const k=clamp((u-.33*i)/.34,0,1);
   const leg=a.limbs[i];
   leg.leg.rotation.z+=leg.side*.88*Math.sin(PI*k)*Math.sin(PI*(k-.32));
   leg.leg.rotation.y-=leg.side*.44*Math.sin(2*PI*k);
   leg.ankle.rotation.y=leg.side*.48*Math.sin(PI*k);
  }
  hips.rotation.z*=side;spine.rotation.y*=side;
 }
 if(act==='pop'||act==='juggle'){
  head.rotation.x-=(act==='pop'?.89:.60)*Math.sin(PI*u);
  if(act==='juggle')hips.rotation.z+=.13*side*Math.cos(PI*u);
 }
 if(act==='stumble'){hips.rotation.z*=side;spine.rotation.y*=side}
 if(act==='roulette')hips.rotation.y-=side*2*PI*rise(.04,.94);
 if(act==='elastic'){
  hips.rotation.z*=side;spine.rotation.y*=side;
  a.limbs[1].leg.rotation.z+=side*.58*Math.sin(u*2*PI);
 }
 if(act==='double'||act==='vcut'){
  const sweep=act==='double'?Math.sin(3*PI*u):Math.sin(PI*u);
  hips.rotation.z*=side;spine.rotation.y*=side;
  a.limbs[1].leg.rotation.z+=side*.55*sweep;
  a.limbs[0].leg.rotation.z-=side*.32*Math.min(0,sweep);
 }
 if(act==='scoop')head.rotation.x-=.68*u;
 if(act==='rainbow')head.rotation.x-=.8*Math.sin(PI*u);
 if(act==='dive'&&p.dive){
  const d=p.dive,t=p.actionDuration*u,vertical=d.type==='rise';
  const launch=clamp((t-d.plant)/(d.flight-d.plant),0,1);
  const load=Math.sin(PI*clamp(t/(d.plant*1.65),0,1));
  const land=clamp((t-d.flight)/(vertical?.20:.30),0,1);
  const stand=smooth(clamp((t-d.flight-(vertical?.15:.25))/(vertical?.24:.32),0,1));
  const push=smooth(launch)*(1-stand),sign=d.side*(p.team?-1:1);
  const tilt=vertical?.06:lerp(d.tilt,1.43,land);
  const roll=sign*(tilt*push-.10*load);
  // On a wide dive the hips trail the gloves, then slide through on landing.
  if(!vertical){
   const stretch=clamp((Math.abs(d.targetY-d.start)-17)/24,0,1);
   a.body.position.x+=sign*stretch*push*(1-smooth(land))*(d.high?.26:.18);
  }
  const peak=vertical?.84+clamp((d.targetZ-32)*.016,0,.33):d.high?.84+clamp((d.targetZ-22)*.016,0,.4):.45;
  const crouch=.15*load+(vertical?.16:0)*Math.sin(land*PI);
  hips.position.y=lerp(.8,lerp(peak,vertical?.8:.25,land*land),push)-crouch+
    (vertical?.09:.18)*Math.sin(PI*launch);
  hips.rotation.set(.16*(1-push)+.28*load,0,roll);
  spine.rotation.set(.15*load,-.18*sign*push,0);
  head.rotation.z=-roll*.42;head.rotation.x=-.26*push;
  if(!vertical){
   const skid=Math.sin(PI*land);
   hips.position.y+=skid*.08;
   spine.rotation.x+=land*(1-stand)*.44;
   spine.rotation.y+=sign*skid*.4;
   head.rotation.x+=.18*land*(1-stand);
  }
  for(const l of a.limbs){
   const lead=l.side===-sign,rest=vertical||lead?0:land;
   l.arm.rotation.set((-.31-.85*rest)*push,0,l.side*(.55+(lead||vertical?2.36:1.55-1.35*rest)*push));
   l.elbow.rotation.x=-.18-.47*load;
   l.leg.rotation.x=-.24-.46*load+(lead?-.56:.32)*push;
   l.leg.rotation.z=l.side*(.17+.27*push);
   l.knee.rotation.x=.36+.89*load+(lead?.94:.18)*push+.46*Math.sin(land*PI);
  }
  if(d.punch&&t>=d.contact){
   const push=Math.sin(PI*clamp((t-d.contact)/.22,0,1));
   spine.rotation.x+=.30*push;
   spine.rotation.y-=sign*.37*push;
   a.body.position.z+=.14*push;
  }
  // Aim the leading glove at the predicted crossing. Short shots may pass
  // outside its reach. The collision in the match model remains authoritative.
  const follow=smooth(clamp((launch-.13)/.8,0,1))*(1-smooth(land));
  if(follow>0){
   const aimZ=d.gloveZ??d.targetZ,aimY=d.gloveY??d.targetY;
   for(const l of a.limbs){
    // The second glove follows on top of the ball.
    const top=!vertical&&l.side!==-sign,blend=top?.86*follow:follow;
    glove.set(X(p.x)+(p.team?-1:1)*.16,.36+aimZ*scale+(top?.24:0),Z(aimY)+(vertical?l.side*.15:0));
    if(top){
     // It can't pass through the oversized head, so it reaches in front of the chin.
     const aim=spine.worldToLocal(glove).set(-l.side*.02,.68,.40);
     layHand(l,aim,handPole.set(-l.side*.2,-.5,1),handFace.set(aim.x-l.side*.2,aim.y-.1,aim.z),blend);continue;
    }
    spine.worldToLocal(glove);glove.sub(l.arm.position);
    const reach=glove.length(),bend=Math.acos(clamp(reach/.524,.20,1));
    aimQuat.setFromUnitVectors(armDown,glove.normalize()).multiply(bendQuat.setFromAxisAngle(axisX,bend));
    l.arm.quaternion.slerp(aimQuat,blend);
    l.elbow.rotation.set(lerp(l.elbow.rotation.x,-2*bend,blend),0,0);
   }
  }
  return;
 }
 if(act==='tumble'&&p.flip){
  const turn=rise(.04,.77),tuck=Math.sin(PI*turn),rest=rise(.67,.78)*(1-rise(.84,1));
  hips.rotation.x=2*PI*turn;hips.rotation.z=.38*side*tuck;
  hips.position.y=.79+.48*tuck-.36*rest;
  spine.rotation.x+=.66*tuck+.42*rest;head.rotation.x=.64*tuck;
  for(const limb of a.limbs){
   limb.leg.rotation.x-=1.39*tuck;limb.knee.rotation.x+=1.1*tuck;
   limb.arm.rotation.z=limb.side*(.53+1.3*tuck);
  }
  return;
 }
 if(act==='tumble'){
  // Drop over the struck hip, catch the fall with one hand, tuck to rise.
  const roll=rise(.04,.44)*(1-rise(.58,.88)),drop=rise(.16,.42)*(1-rise(.65,.99));
  const arm=a.limbs[side===1?1:0].arm;
  hips.rotation.z-=side*1.38*roll;hips.rotation.x-=.35*drop;
  hips.rotation.y+=side*.49*roll;head.rotation.z=side*.36*roll;
  hips.position.y=lerp(hips.position.y,.225+.055*roll,drop);
  a.body.position.y=.24*Math.sin(PI*rise(.01,.37));
  arm.rotation.z=lerp(arm.rotation.z,side*1.18,roll);
  spine.rotation.x+=.60*rise(.52,.75)*(1-rise(.76,1));
  return;
 }
 if(act==='slide'){
  const k=rise(0,.16)*(1-rise(.68,.97));
  hips.position.y=lerp(hips.position.y,.22,k);
  const foot=p.slideSide||1;
  hips.rotation.x=lerp(hips.rotation.x,-1.14,k);
  hips.rotation.z+=foot*.38*k;
  spine.rotation.y-=foot*.57*k;
  head.rotation.x+=.23*k;
  a.limbs[0].arm.rotation.z+=1.07*k;
  a.limbs[1].arm.rotation.z-=.64*k;
  a.limbs[1].leg.rotation.x=lerp(a.limbs[1].leg.rotation.x,-.52,k);
  a.limbs[0].leg.rotation.x=lerp(a.limbs[0].leg.rotation.x,-1.17,k);
  a.limbs[0].knee.rotation.x=lerp(a.limbs[0].knee.rotation.x,1.58,k);
  a.limbs[0].leg.rotation.z-=.57*k;
  a.limbs[1].knee.rotation.x=lerp(a.limbs[1].knee.rotation.x,.06,k);
  a.body.position.y*=1-k;return;
 }
}
// Both crosses and self-sets carry a contact point. Align the airborne pelvis
// in the athlete's own space, leaving both physics and ring on the pitch.
const instep=new T.Vector3(),strikePoint=new T.Vector3();
// Plant over the support boot and solve the kicking leg in the player's
// sagittal plane. All three builds meet the same world-sized ball.
const kickAxis=new T.Vector3(0,0,1);
// Two links per leg. Solve the knee in the plane through the hip and
// ankle. Cancel the accumulated rotation so the sole lands flat.
const footTarget=new T.Quaternion(),footBend=new T.Quaternion(),footFlat=new T.Quaternion();
function bendLeg(l,hips,tx,ty,tz,weight,pitch=0){
 const x=tx-l.leg.position.x,y=hips.position.y+l.leg.position.y-ty;
 const drop=Math.hypot(x,y),length=Math.hypot(drop,tz);
 const knee=Math.acos(clamp((length*length-.37*.37-.36*.36)/(.74*.36),-1,1));
 const angle=-Math.atan2(tz,drop)-Math.atan2(.36*Math.sin(knee),.37+.36*Math.cos(knee));
 footTarget.setFromAxisAngle(kickAxis,Math.atan2(x,y)).multiply(footBend.setFromAxisAngle(axisX,angle));
 l.leg.quaternion.slerp(footTarget,weight);
 l.knee.rotation.x=lerp(l.knee.rotation.x,knee,weight);
 footFlat.copy(footTarget).multiply(footBend.setFromAxisAngle(axisX,knee)).invert();
 l.ankle.quaternion.slerp(footFlat.multiply(footBend.setFromAxisAngle(axisX,pitch)),weight);
}
const footSkills=new Set(['orbit','switchback','flickfire','chop','hocus','reverse','heel','around','sombrero','scissors','elastic','double','pull','roulette','vcut','nutmeg','hook','trick','rainbow','pop']);
function skillLegs(a,p,b,u){
 const act=p.action,s=p.moveSide||1,size=a.group.scale.x;
 const {hips,head,spine}=a.rig.ch.J;
 const ease=v=>smooth(clamp(v,0,1));
 const mix=ease(u/.11)*(1-ease((u-.83)/.17));
 if(!mix)return;
 const step=act==='trick'||act==='scissors'||act==='switchback',roll=act==='roulette'||act==='orbit';
 const under=act==='pull'||act==='vcut'||roll;
 const flick=act==='rainbow'||act==='pop'||act==='flickfire';
 const yaw=roll?-s*2*PI*ease((u-.04)/.90):0;
 const sway=step?Math.sin(PI*u*(act==='scissors'?3:2)):Math.sin(2*PI*u);
 const lean=s*(.10*sway+(roll?.05:.01));
 const heading=a.group.rotation.y+yaw;
 const bx=(b.x-p.x)*scale/size,bz=(b.y-p.y)*scale/size;
 const across=bx*Math.cos(heading)-bz*Math.sin(heading);
 const along=bx*Math.sin(heading)+bz*Math.cos(heading);
 const crouch=.08*Math.sin(PI*u)+(flick?.07*Math.sin(2*PI*u):.008);
 const bodyX=roll?0:lean*.6;
 a.body.position.x=lerp(a.body.position.x,bodyX,mix);
 a.body.position.y*=1-mix;a.body.position.z*=1-mix;
 hips.position.y=lerp(hips.position.y,.745-crouch,mix);
 hips.rotation.set(hips.rotation.x*(1-mix),yaw,hips.rotation.z*(1-mix));
 spine.rotation.z+=lean*2.7*mix;
 spine.rotation.y+=s*(roll?.56:.35)*sway*mix;
 spine.rotation.x+=.12*mix;head.rotation.z-=lean*1.6*mix;
 if(roll)head.rotation.y-=s*.58*Math.sin(PI*u);
 const second=(act==='scissors'||act==='switchback')&&u>.405;
 const side=(second||roll&&u>.5?-s:s);
 const boot=a.limbs[side===1?1:0],plant=a.limbs[side===1?0:1];
 const counter=roll?Math.sin(PI*u*2):Math.sin(PI*u);
 bendLeg(plant,hips,-side*(.14+.056*counter),.073,.115*Math.cos(PI*u*2)-.024,mix);
 let x=across-bodyX,z=along-.11,h=.2/size;
 let pitch=0;
 if(act==='chop'||act==='hocus'){
  const cut=act==='chop',over=Math.sin(PI*ease((u-.17)/.49));
  const cross=Math.sin(PI*ease((u-.34)/.44));
  x=clamp(across-bodyX,-.39,.39)-side*(cut?.22:.30)*cross;
  z=clamp(along-.08,-.42,.42)-(cut?.08:.18)*over;
  h=.096+(cut?.23:.14)*over;pitch=.47*over;
  spine.rotation.y+=side*(cut?.73:.97)*Math.sin(2*PI*u)*mix;
  hips.rotation.y+=side*.45*cross;
  if(cut){
   a.body.position.y+=.14*over;
   bendLeg(plant,hips,-side*.22,.08+.29*over,.09+.16*over,mix);
  }else bendLeg(plant,hips,-side*.23,.073,.27*cross,mix);
 }else if(act==='around'){
  // Lift under the ball and circle the outside of its free arc.
  const phi=2*PI*ease((u-.09)/.77);
  x=across+side*.37*Math.sin(phi);
  z=.31+.085*Math.cos(phi);
  h=.083+.31*(1-Math.cos(phi))+.23*Math.sin(PI*u);
  pitch=-.48*Math.sin(phi);head.rotation.x+=.43*mix;
 }else if(act==='sombrero'||act==='heel'){
  const heel=act==='heel',k=Math.sin(PI*clamp((u-.08)/.53,0,1));
  head.rotation.x-=.95*Math.sin(PI*u);
  z=heel?.18-.7*k:.26+.39*k;
  h=.09+k*(heel?.59:.40);pitch=k*(heel?.95:-.77);
  x=side*(.14+.09*k);
  spine.rotation.y+=side*(heel?.55:-.39)*k;
 }else if(step){
  const k=clamp(act==='scissors'?(u-(second?.405:0))/.405:u/.72,0,1);
  // A leg circles across the nose of the ball without knocking it sideways.
  x+=side*.295*Math.cos(k*PI);z-=.12+.05*Math.cos(2*k*PI);
  h=.08+(.86/size)*Math.sin(PI*k);pitch=.16*Math.sin(PI*k);
 }else if(under){
  h=.80/size;z-=.04;
  const weight=1-ease((u-.52)/.29);
  h=lerp(.08,h,weight);pitch=.16*weight;
  if(u>.52)z-=.17*(1-weight);
 }else if(flick){
  const arc=Math.sin(PI*clamp((u-.12)/.5,0,1));
  const heel=act==='rainbow';
  x=side*(.11+.12*arc);z=heel?.18*Math.cos(PI*u*1.9)-.19*arc:.16+.32*arc;
  h=.081+(heel?.56:.46)*arc;pitch=heel?.82*arc:-.62*arc;
  if(heel)bendLeg(plant,hips,-side*.12,.073+.11*arc,.05-.11*arc,mix);
 }else{
  const k=act==='double'?Math.sin(PI*3*u):Math.sin(PI*2*u);
  const reach=act==='nutmeg'?1-ease((u-.13)/.31):1-ease((u-.55)/.3);
  z=lerp(.32,z-.30/size,reach);
  x=lerp(side*.22,x+(act==='nutmeg'?0:side*.11*k),reach);
  h+=.052*Math.abs(k);pitch=-.13;
 }
 bendLeg(boot,hips,x,h,z,mix,pitch);
 boot.arm.rotation.z-=side*.37*mix;plant.arm.rotation.z+=side*.29*mix;
}
// Keep a stance foot at its planted world point while the hips advance.
// Reset on discontinuities, skips and cuts rather than stretching a leg.
function runningFeet(a,p,pace,ballAtFoot){
 const yaw=a.heading,c=Math.cos(yaw),s=Math.sin(yaw),size=a.group.scale.x;
 const lat=(x,z)=>c*x-s*z,depth=(x,z)=>s*x+c*z;
 const {hips}=a.rig.ch.J;
 const w=.85*clamp((pace-.16)/.44,0,1);
 const stride=clamp((p.look?.type==='Kind'?64:p.look?.type==='Jugendlich'?72:78)+Math.min(29,Math.hypot(p.vx||0,p.vy||0)*.13),64,107);
 const length=stride*scale/a.group.scale.x;
 const stance=clamp(.84/length,.24,.43);
 for(const l of a.limbs){
  const cycle=((p.run/(2*PI)+(l.side===1?.5:0))%1+1)%1;
  const load=cycle<stance,phase=load?cycle/stance:(cycle-stance)/(1-stance);
  const lift=load?0:Math.sin(PI*phase);
  let forward=(load?.5-phase:smooth(phase)-.5)*stance*length;
  let across=l.side*.13,height=.073+lift*(.19+.23*(1-phase)*pace);
  const x=X(p.x),z=Z(p.y);
  if(load){
   if(!l.lock||cycle<l.lock.phase||cycle-l.lock.phase>.18){
    l.lock={x:x+size*(across*c+forward*s),z:z+size*(forward*c-across*s)};a.footfall=pace;
   }
   l.lock.phase=cycle;
   const lx=l.lock.x-x,lz=l.lock.z-z;
   across=clamp(lat(lx,lz)/size,-.30,.30);
   forward=clamp(depth(lx,lz)/size,-.44,.44);
  }else l.lock=null;
  // Brace on the outside boot through a hard turn. The inside leg
  // crosses only after the outside foot takes the load.
  if(p.brake>0&&p.plant){
   const k=Math.sin(PI*clamp(p.brake/.16,0,1));
   const plant=l.side===p.plant;
   across=lerp(across,l.side*(plant?.29:.11),k);
   forward=lerp(forward,plant?.27:-.17,k);
   height=lerp(height,plant?.074:.23,k);
  }
  if(ballAtFoot&&p.toe>0&&p.boot===-l.side){
   const dx=X(ballAtFoot.x)-x,dz=Z(ballAtFoot.y)-z,k=p.toe;
   across=lerp(across,clamp(lat(dx,dz)/size,-.36,.36),k);
   forward=lerp(forward,clamp((depth(dx,dz)-.31)/size-.11,-.05,.51),k);
   height=lerp(height,.14,k);
  }
  // A full running stride already plants its feet: correct it only where the
  // boot meets the ball or braces, and lightly while it carries the weight.
  const held=Math.max(ballAtFoot&&p.toe>0&&p.boot===-l.side?p.toe:0,p.brake>0&&p.plant?Math.sin(PI*clamp(p.brake/.16,0,1)):0);
  bendLeg(l,hips,across,height,forward,w*(1-(a.stride||0)*(1-held)),Math.max(0,1-2*phase)*lift);
 }
}
function groundKick(a,act,u){
 const loading=act==='windUp'||act==='loadPower';
 const strength=act==='loadPower'||act==='power';
 const support=loading?smooth(clamp(u/.32,0,1)):1-smooth(clamp((u-.17)/.54,0,1));
 if(!support)return;
 const {hips}=a.rig.ch.J,[plant,boot]=a.limbs;
 const move=(bone,x,z=0)=>{
  bone.rotation.x=lerp(bone.rotation.x,x,support);
  bone.rotation.z=lerp(bone.rotation.z,z,support);
 };
 const root=.75,drop=root-.02-.072;
 const knee=Math.acos(clamp((drop*drop-.37*.37-.36*.36)/(2*.37*.36),-1,1));
 const angle=Math.atan2(.36*Math.sin(knee),.37+.36*Math.cos(knee));
 hips.position.y=lerp(hips.position.y,root,support);
 hips.rotation.y*=1-support;move(hips,0);
 // Shift the weight over the planted side, so the instep swings beside
 // the hips. Solve the extra sideways reach in the plane of the leg.
 const lateral=.28/a.group.scale.x;
 a.body.position.x=lerp(a.body.position.x,-.095-lateral,support);
 a.body.position.z*=1-support;a.body.position.y*=1-support;
 move(plant.leg,-angle);move(plant.knee,knee);move(plant.ankle,angle-knee);
 const size=a.group.scale.x;
 const forward=(23*scale-.32)/size-.104;
 const vertical=root-.02-(.195/size+.015);
 const down=Math.hypot(vertical,lateral);
 const bend=Math.acos(clamp((forward*forward+down*down-.37*.37-.36*.36)/(2*.37*.36),-1,1));
 const hit=-Math.atan2(forward,down)-Math.atan2(.36*Math.sin(bend),.37+.36*Math.cos(bend));
 // The thigh leads the knee. The lower leg snaps straight just before contact.
 const sweep=loading?smooth(clamp((u-.39)/.61,0,1)):smooth(clamp(u/.26,0,1));
 const extend=loading?smooth(clamp((u-.57)/.43,0,1)):sweep;
 const hip=loading?lerp(strength?.78:.51,hit,sweep):lerp(hit,strength?-1.91:-1.55,sweep);
 const flex=loading?lerp(strength?1.57:1.32,bend,extend):lerp(bend,.14,extend);
 move(boot.leg,hip);move(boot.knee,flex);
 boot.leg.rotateOnWorldAxis(kickAxis,Math.atan2(lateral,vertical)*support);
 move(boot.ankle,loading?lerp(.22,-hit-bend,extend):lerp(-hit-bend,.39,sweep));
}

// The three techniques share one contact point and differ around it: how the
// foot opens, where the torso goes and where the leg swings afterwards.
// u is the wind-up or the follow-through, both running from 0 to 1.
function techniquePose(a,kind,loading,u,strong){
 const J=a.rig.ch.J,[plant,boot]=a.limbs;
 const arc=loading?Math.sin(PI*Math.pow(u,.8)):0;
 const out=loading?0:smooth(clamp(u/.3,0,1))*(1-smooth(clamp((u-.52)/.48,0,1)));
 const foot=loading?smooth(clamp((u-.35)/.65,0,1)):1-smooth(clamp((u-.45)/.45,0,1));
 if(kind==='inside'){
  boot.ankle.rotation.y+=boot.side*.74*foot;boot.leg.rotation.y+=boot.side*.28*foot;
  boot.leg.rotation.x*=1-.16*out;boot.leg.rotation.z-=boot.side*.40*out;
  J.spine.rotation.y+=-boot.side*.34*arc+boot.side*.52*out;
  J.spine.rotation.x-=.16*arc+.10*out;J.spine.rotation.z+=boot.side*.14*out;
  plant.arm.rotation.z+=plant.side*.75*(arc+out);boot.arm.rotation.z+=boot.side*.62*(arc+out*.6);
 }else if(kind==='outside'){
  // A short, low stab: toes turned in, knee bent, hardly any swing outward,
  // because a hip can't open far with the foot turned in.
  boot.ankle.rotation.y-=boot.side*.52*foot;
  boot.leg.rotation.x*=1-.42*out;boot.knee.rotation.x+=.42*out;
  boot.leg.rotation.z+=boot.side*.14*out;
  J.spine.rotation.y+=boot.side*.30*arc-boot.side*.34*out;
  J.spine.rotation.x+=.20*arc+.16*out;J.spine.rotation.z-=boot.side*.10*out;
  plant.arm.rotation.z+=plant.side*.70*out;boot.arm.rotation.x-=.45*out;
 }else{
  const k=strong?1.3:1;
  boot.ankle.rotation.x+=.34*out;
  J.spine.rotation.x+=-.34*k*arc+.40*k*out;
  J.spine.rotation.y+=-boot.side*.30*arc+boot.side*.36*out;
  plant.arm.rotation.x-=.55*k*arc;plant.arm.rotation.z+=plant.side*.85*k*(arc+out);
  boot.arm.rotation.x+=.9*k*out;
  // A full strike carries the whole body off the planted foot.
  a.body.position.y+=.17*k*out;plant.knee.rotation.x+=.5*k*out;
 }
}
// Ready stance without the ball: low, on the toes, weight moving side to side.
function readyPose(v,p,t,w,duel){
 const beat=t*(p.team?6.1:5.6)+p.id*1.7,hop=Math.abs(Math.sin(beat));
 v.bx+=.17*w;v.spread+=(duel?.20:.12)*w;
 v.lk+=(.42+.14*hop)*w;v.rk+=(.42+.14*hop)*w;v.ly-=.27*w;v.ry-=.27*w;
 v.sway+=.045*Math.sin(beat)*w;v.roll+=.05*Math.sin(beat)*w;v.by+=.026*hop*w;
 v.laz+=(duel?.62:.34)*w;v.raz-=(duel?.62:.34)*w;v.ley-=.42*w;v.rey-=.42*w;
}
// Size of the figures in close-ups, relative to the match.
const CLOSE=.62;
// Three ways to show a missed chance, so that not everybody reacts alike.
function moodPose(v,p,age,w){
 const to=(o)=>{for(const k in o)v[k]=lerp(v[k],o[k],w)};
 if(p.mood.kind==='cheer'){
  // Three hops with both arms up, knees loading before each one.
  const beat=age*1.9%1,air=Math.sin(PI*clamp((beat-.3)/.6,0,1)),load=Math.sin(PI*clamp(beat/.32,0,1));
  to({bx:-.08+.16*load,by:.30*air,lax:-2.75+.5*load,rax:-2.75+.5*load,laz:.38,raz:-.38,ley:-.25-.5*load,rey:-.25-.5*load,lk:.2+.7*load+.5*air,rk:.2+.7*load+.35*air,ly:-.1-.4*load+.15*air,ry:-.1-.4*load});
 }else if(p.mood.kind==='relief'&&!p.mood.way){
  const pump=Math.abs(Math.sin(age*7));
  to({bx:.10,rax:-1.05-.35*pump,rey:-1.95,raz:-.35,laz:.35,ley:-.6,lk:.22+.18*pump,rk:.22+.18*pump,ly:-.12,ry:-.12});
 }else if(p.mood.kind==='proud'){
  const thump=Math.abs(Math.sin(age*9));
  to({bx:-.10,by:.05*thump,lk:.26,rk:.26,ly:-.16,ry:-.12,spread:.20,lax:-1.1,rax:-1.1,ley:-1.7,rey:-1.7,laz:.4,raz:-.4});
 }else if(p.mood.kind!=='regret'){
  // Applause, a hand over the forehead or both hands on the hips.
  const way=p.mood.way;
  to({bx:way===1?.10:-.05,tw:.08*Math.sin(age*3),lk:.18,rk:.12,ly:-.08,ry:.02,spread:.12,laz:.5,raz:-.5,lax:-.6,rax:-.6,ley:-1.2,rey:-1.2});
 }
 else switch(p.mood.way){
  case 0:to({bx:-.20,lax:-2.7,rax:-2.7,laz:.40,raz:-.40,ley:-1.5,rey:-1.5,ly:.05,ry:-.10,lk:.12,rk:.16,tw:.10*Math.sin(age*3)});break;
  case 1:to({bx:.95,lax:-.95,rax:-.95,laz:.10,raz:-.10,ley:-.12,rey:-.12,tw:.07*Math.sin(age*4),lk:.70,rk:.70,ly:-1.12,ry:-1.12,spread:.17});break;
  default:{
   const swing=Math.sin(PI*clamp(age/.7,0,1));
   // Kick at the ash, then stand there with the hands on the hips.
   to({bx:.12+.2*swing,tw:.45*swing,lax:.42,rax:.42-.9*swing,laz:.95,raz:-.95,ley:-1.75,rey:-1.75,ry:-1.05*swing,rk:.18+.5*(1-swing)*(age<.7),lk:.18,ly:.05,spread:.14});
  }
 }
}

// Put a palm on a point of the own body. Target, pole and the point the palm
// turns to are given in the space of the torso.
const palmDown=new T.Vector3(0,-1,0),armA=new T.Vector3(),armB=new T.Vector3(),armC=new T.Vector3(),armQ=new T.Quaternion(),armR=new T.Quaternion(),armTurn=new T.Quaternion();
function layHand(l,target,pole,face,w){
 const upper=.27,lower=.265,d=armA.copy(target).sub(l.arm.position),far=clamp(d.length(),.08,upper+lower-.004);d.normalize();
 const side=armB.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();
 const cos=clamp((upper*upper+far*far-lower*lower)/(2*upper*far),-1,1);
 const up=armC.copy(d).multiplyScalar(cos).addScaledVector(side,Math.sqrt(1-cos*cos));
 const fore=d.multiplyScalar(far).addScaledVector(up,-upper).normalize();
 armQ.setFromUnitVectors(palmDown,up);l.arm.quaternion.slerp(armQ,w);
 // Forearm and palm in the space of the upper arm.
 armQ.invert();fore.applyQuaternion(armQ);armR.setFromUnitVectors(palmDown,fore);
 const palm=armB.copy(face).sub(target).applyQuaternion(armQ).applyQuaternion(armTurn.copy(armR).invert());
 // At rest the palm of side s looks along -s on the x axis.
 armTurn.setFromAxisAngle(armC.set(0,1,0),Math.atan2(palm.z*l.side,-palm.x*l.side));
 l.elbow.quaternion.slerp(armR.multiply(armTurn),w);
}
const handAt=new T.Vector3(),handPole=new T.Vector3(),handFace=new T.Vector3();
function moodHands(a,mood,w,age){
 const {spine}=a.rig.ch.J,{kind,way}=mood;
 if(kind==='cheer'||kind==='relief'&&!way)return;
 if(kind==='regret'&&way===1)a.group.updateMatrixWorld(true);
 for(const l of a.limbs){
  const s=l.side;
  if(kind==='proud'){
   // Fists drum on the chest in turn.
   const out=Math.max(0,s*Math.sin(age*13));
   layHand(l,handAt.set(s*.125,.26,.17+.20*out),handPole.set(s,-.35,0),handFace.set(s*.10,.26,-.3),w);
  }else if(kind==='pity'&&!way){
   const open=Math.abs(Math.sin(age*8.5));
   layHand(l,handAt.set(s*(.045+.15*open),.30,.36),handPole.set(s,-.8,0),handFace.set(0,.30,.36),w);
  }else if(kind!=='regret'&&way===1&&s<0){
   layHand(l,handAt.set(s*(.12-.10*Math.sin(age*3)),.86,.285),handPole.set(s,-.2,.3),handFace.set(0,.84,0),w);
  }else if(kind==='regret'&&way===0){
   // Both palms on the head, elbows wide.
   layHand(l,handAt.set(s*.262,.80,.075),handPole.set(s,.05,.25),handFace.set(0,.80,0),w);
  }else if(kind==='regret'&&way===1){
   spine.worldToLocal(l.knee.localToWorld(handAt.set(0,.115,.08)));
   spine.worldToLocal(l.knee.localToWorld(handFace.set(0,.09,-.1)));
   layHand(l,handAt,handPole.set(s,0,-.4),handFace,w);
  }else layHand(l,handAt.set(s*.172,.035,.035),handPole.set(s,.1,-.35),handFace.set(0,.035,0),w);
 }
}
// Both gloves on the ball: at the catch, while it is carried and shortly
// before a straight shot arrives. `ball` is a point in the world.
const holdAt=new T.Vector3(),ballPoint=new T.Vector3(),holdSize=new T.Vector3();
function keeperHands(a,ball,w){
 const {spine}=a.rig.ch.J;
 a.group.updateMatrixWorld(true);
 holdAt.copy(ball);spine.worldToLocal(holdAt);
 if(holdAt.length()>1.35)return;
 const r=.36/spine.getWorldScale(holdSize).y;
 for(const l of a.limbs)layHand(l,handAt.set(holdAt.x+l.side*r*1.02,holdAt.y-r*.10,holdAt.z+r*.10),
  handPole.set(l.side,-.9,-.2),handFace.copy(holdAt),w);
}
// Finishes in the air. Times are seconds from the ball, so the same table holds
// the gather step, the take-off, the contact and the landing. Angles: hx, hy, hz
// pelvis, sx, sy chest, nx neck, l/r + y leg, k knee, o sideways, ax, az arm, e elbow.
const aerials={
 header:{lead:23/60,end:.517,up:-.27,land:.28,keys:[
  [-.383,{hx:.1,sx:.2,ly:-.7,lk:.9,ry:.1,rk:.5,lax:.6,rax:.6,laz:.3,raz:.3,le:-.7,re:-.7}],
  [-.27,{hx:.1,sx:.05,ly:-1.15,lk:1.35,ry:.35,rk:.05,lax:-1.3,rax:-1.1,laz:.5,raz:.5,le:-.9,re:-.9}],
  [-.10,{hx:-.05,sx:-.38,nx:-.15,ly:.25,lk:1.15,ry:.35,rk:1.05,lax:-.3,rax:-.3,laz:1.25,raz:1.25,le:-.7,re:-.7}],
  [0,{hx:.12,sx:.30,nx:.12,ly:-.25,lk:.55,ry:-.15,rk:.6,lax:.5,rax:.5,laz:.9,raz:.9,le:-.8,re:-.8}],
  [.14,{hx:.12,sx:.35,nx:.1,ly:-.3,lk:.4,ry:-.05,rk:.35,lax:.2,rax:.2,laz:.85,raz:.85,le:-.5,re:-.5}],
  [.28,{hx:.15,sx:.3,ly:-.5,lk:.75,ry:-.3,rk:.7,laz:.6,raz:.6,le:-.5,re:-.5}],
  [.37,{hx:.25,sx:.35,nx:-.2,ly:-.85,lk:1.3,ry:-.65,rk:1.25,laz:.7,raz:.7,le:-.6,re:-.6}],
  [.517,{hx:.05,sx:.1,ly:-.2,lk:.35,ry:-.1,rk:.3,laz:.3,raz:.3,le:-.4,re:-.4}]]},
 plunge:{lead:24/60,end:.88,up:-.27,land:.24,keys:[
  [-.40,{hx:.3,sx:.25,nx:-.3,ly:-.8,lk:1.1,ry:.1,rk:.5,lax:.6,rax:.6,laz:.3,raz:.3,le:-.6,re:-.6}],
  [-.27,{hx:.62,sx:.1,nx:-.5,ly:-1,lk:1.4,ry:.45,rk:.05,lax:-1.2,rax:-1,laz:.4,raz:.4,le:-.6,re:-.6}],
  [-.12,{hx:1.05,sx:-.25,nx:-.7,ly:.1,lk:.7,ry:.3,rk:.35,lax:-.9,rax:-.9,laz:1,raz:1,le:-.4,re:-.4}],
  [0,{hx:1.33,sx:.02,nx:-.75,ly:.22,lk:.35,ry:.12,rk:.55,lax:.3,rax:.3,laz:1.15,raz:1.15,le:-.5,re:-.5}],
  [.12,{hx:1.5,sx:-.05,nx:-.6,ly:.15,lk:.5,ry:.2,rk:.3,lax:-1.2,rax:-1.2,laz:.5,raz:.5,le:-.5,re:-.5}],
  [.24,{hx:1.55,sx:-.2,nx:-.6,ly:.1,lk:.8,ry:.12,rk:.6,lax:-2,rax:-2,laz:.35,raz:.35,le:-.9,re:-.9}],
  [.42,{hx:1.52,sx:-.25,nx:-.6,ly:.05,lk:.5,ry:.05,rk:.35,lax:-2.2,rax:-2.2,laz:.45,raz:.45,le:-1.1,re:-1.1}],
  [.60,{hx:1,sx:.15,nx:-.4,ly:-1.5,lk:1.9,ry:-.7,rk:1.5,lax:-1.3,rax:-1.3,laz:.3,raz:.3,le:-.4,re:-.4}],
  [.74,{hx:.45,sx:.3,nx:-.2,ly:-1.3,lk:1.6,ry:-.1,rk:1,lax:-.5,rax:-.5,laz:.3,raz:.3,le:-.5,re:-.5}],
  [.88,{hx:.05,sx:.1,ly:-.2,lk:.35,ry:-.1,rk:.3,laz:.3,raz:.3,le:-.4,re:-.4}]]},
 // Side volley: fall to the left, the right leg sweeps through level.
 volley:{lead:26/60,end:.727,up:-.27,land:.28,keys:[
  [-.433,{hx:.15,sx:.2,ly:-.7,lk:.9,ry:.1,rk:.4,lax:.5,rax:.5,laz:.4,raz:.4,le:-.6,re:-.6}],
  [-.27,{hz:.2,sy:-.5,ly:-1,lk:1.1,ry:.4,rk:.2,laz:1.2,raz:1.2,le:-.5,re:-.5}],
  [-.12,{hz:.85,sy:-.6,ly:-.6,lk:.9,ry:.45,rk:1.4,ro:.5,laz:.8,raz:1.6,le:-.4,re:-.4}],
  [0,{hz:1.2,sy:.25,nz:-.4,ly:.35,lk:1,ry:-1.25,rk:.08,ro:.25,laz:1,raz:1.3,rax:.5,le:-.4,re:-.5}],
  [.12,{hz:1.3,sy:.6,nz:-.4,ly:.1,lk:.8,ry:-1.7,rk:.3,lax:-.4,laz:1.7,raz:1.2,rax:.6,le:-.3,re:-.6}],
  [.28,{hz:1.35,sy:.3,nz:-.5,ly:-.5,lk:1,ry:-.9,rk:.8,laz:1.9,raz:.7,le:-.5,re:-.6}],
  [.42,{hz:1.1,hx:.2,sx:.3,nz:-.5,ly:-.9,lk:1.5,ry:-1.1,rk:1.5,laz:1.2,raz:.5,le:-.6,re:-.6}],
  [.58,{hz:.35,hx:.35,sx:.35,nx:-.2,ly:-.9,lk:1.7,ry:-1.2,rk:1.6,laz:.6,raz:.4,le:-.5,re:-.5}],
  [.727,{hx:.05,sx:.1,ly:-.2,lk:.35,ry:-.1,rk:.3,laz:.3,raz:.3,le:-.4,re:-.4}]]},
 // Back to the goal: one leg swings up, the other follows through over the head.
 bicycle:{lead:30/60,end:.80,up:-.33,land:.34,keys:[
  [-.5,{hx:-.05,sx:.25,ly:-.5,lk:.9,ry:-.2,rk:.8,lax:.5,rax:.5,laz:.3,raz:.3,le:-.5,re:-.5}],
  [-.33,{hx:-.35,nx:.1,ly:-1.5,lk:.9,ry:.25,rk:.05,lax:-1.2,rax:-1.2,laz:.8,raz:.8,le:-.4,re:-.4}],
  [-.15,{hx:-1,sx:.15,nx:.3,ly:-1.7,lk:.3,ry:.1,rk:1.1,laz:1.4,raz:1.4,le:-.3,re:-.3}],
  [0,{hx:-1.55,sx:.2,nx:.35,ly:-.5,lk:.9,ry:-1.75,rk:.02,lax:.3,rax:.3,laz:1.5,raz:1.5,le:-.3,re:-.3}],
  [.14,{hx:-1.7,sx:.3,nx:.5,ly:-.3,lk:.9,ry:-1.9,rk:.4,lax:.6,rax:.6,laz:1.2,raz:1.2,le:-.3,re:-.3}],
  [.34,{hx:-1.45,sx:.35,nx:.55,ly:-.9,lk:1.1,ry:-1.2,rk:.9,lax:.5,rax:.5,laz:.9,raz:.9,le:-.3,re:-.3}],
  [.47,{hx:-1.2,sx:.5,nx:.4,ly:-1.2,lk:1.5,ry:-1.3,rk:1.5,lax:.6,rax:.6,laz:.5,raz:.5,le:-.3,re:-.3}],
  [.62,{hx:-.35,sx:.7,nx:-.1,ly:-1.7,lk:2,ry:-1.6,rk:2,lax:-.3,rax:-.3,laz:.4,raz:.4,le:-.3,re:-.3}],
  [.80,{hx:.05,sx:.1,ly:-.2,lk:.35,ry:-.1,rk:.3,laz:.3,raz:.3,le:-.4,re:-.4}]]}
};
const airJoints=['hx','hy','hz','sx','sy','nx','nz','ly','lk','lo','ry','rk','ro','lax','laz','rax','raz','le','re'],airNow={};
// A curve through the keys without a stop at each of them.
function airAt(keys,t){
 let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
 const k=j=>keys[clamp(j,0,keys.length-1)],[ta,va]=keys[i],[tb,vb]=keys[i+1],[tp,vp]=k(i-1),[tn,vn]=k(i+2);
 const h=tb-ta,s=clamp((t-ta)/h,0,1),s2=s*s,s3=s2*s;
 for(const j of airJoints){
  const p=vp[j]||0,a=va[j]||0,b=vb[j]||0,n=vn[j]||0;
  const ma=(b-p)/(tb-tp)*h,mb=(n-a)/(tn-ta)*h;
  airNow[j]=(2*s3-3*s2+1)*a+(s3-2*s2+s)*ma+(3*s2-2*s3)*b+(s3-s2)*mb;
 }
 return airNow;
}
function airSet(a,v,w){
 const {hips,spine,head}=a.rig.ch.J,to=(o,x,y,z)=>o.rotation.set(lerp(o.rotation.x,x,w),lerp(o.rotation.y,y,w),lerp(o.rotation.z,z,w));
 to(hips,v.hx,v.hy,v.hz);to(spine,v.sx,v.sy,0);to(head,v.nx,0,v.nz);
 a.limbs.forEach((l,i)=>{
  const c=i?'r':'l',lift=Math.abs(v.hx)+Math.abs(v.hz);
  to(l.leg,v[c+'y'],0,l.side*.06+v[c+'o']);to(l.knee,Math.max(0,v[c+'k']),0,0);
  to(l.ankle,lerp(clamp(-v[c+'y']-v[c+'k']-v.hx,-.42,.34),.45,clamp(lift-.35,0,1)),0,0);
  to(l.arm,v[c+'ax'],0,l.side*v[c+'az']);to(l.elbow,v[c+'e'],0,0);
 });
}
// Height of the pelvis when the lowest part of the body rests on the ground.
const bodyPoint=new T.Vector3();
function restHeight(a){
 const {hips,spine,head}=a.rig.ch.J;let low=-.17;
 const test=(r,x,y,z,...joints)=>{bodyPoint.set(x,y,z);for(const j of joints)bodyPoint.applyQuaternion(j.quaternion).add(j===hips?zeroPoint:j.position);low=Math.min(low,bodyPoint.y-r)};
 test(.17,0,.26,0,spine,hips);test(.27,0,.27,0,head,spine,hips);
 for(const l of a.limbs){
  test(.07,0,0,0,l.knee,l.leg,hips);
  for(const z of [-.045,.136])test(0,0,-.072,z,l.ankle,l.knee,l.leg,hips);
 }
 return -low;
}
const zeroPoint=new T.Vector3();
// Once per jump: how high the pelvis has to be at the ball, and where it starts
// and ends. Between those three points the body follows a single throw parabola.
function airPlan(a,p,act,aim){
 const A=aerials[act],{hips,head}=a.rig.ch.J,plan={key:act+p.actionSerial,x:0,z:0};
 airSet(a,airAt(A.keys,A.up),1);plan.from=restHeight(a);
 airSet(a,airAt(A.keys,A.land),1);plan.to=restHeight(a);
 airSet(a,airAt(A.keys,0),1);
 if(aim){
  const held=a.group.rotation.y,size=a.group.scale.x,heading=Math.atan2(p.actionDx??p.dx,p.actionDy??p.dy);
  hips.position.y=1;a.body.position.set(0,0,0);a.group.rotation.y=heading;a.group.updateMatrixWorld(true);
  const nod=act==='header'||act==='plunge';
  if(nod)head.localToWorld(instep.set(0,.32,.218));else a.limbs[1].ankle.localToWorld(instep.set(0,-.015,.104));
  strikePoint.set(X(aim.x)-(nod?.35:.29)-X(aim.px??p.x),.36+aim.z*scale-(nod?.045:.16),Z(aim.y)-Z(aim.py??p.y));
  instep.sub(a.group.position);
  const dx=strikePoint.x-instep.x,dz=strikePoint.z-instep.z,c=Math.cos(heading),s=Math.sin(heading);
  plan.x=clamp((dx*c-dz*s)/size,-1.1,1.1);plan.z=clamp((dx*s+dz*c)/size,-1.1,1.1);
  plan.top=clamp(1+(strikePoint.y+a.group.position.y-instep.y-a.group.position.y)/size,plan.to+.15,2.9);
  a.group.rotation.y=held;
 }else plan.top={header:1.55,plunge:1.15,volley:1.5,bicycle:1.7}[act];
 return plan;
}
function fly(a,p,act){
 const A=aerials[act],{hips,spine,head}=a.rig.ch.J,t=(p.actionDuration||A.lead+A.end)-p.actionT-A.lead;
 if(a.air?.key!==act+p.actionSerial){
  const joints=[hips,spine,head,...a.limbs.flatMap(l=>[l.leg,l.knee,l.ankle,l.arm,l.elbow])],was=joints.map(j=>j.rotation.clone()),y=hips.position.y,at=a.body.position.clone();
  a.air=airPlan(a,p,act,p.contactAim);
  joints.forEach((j,i)=>j.rotation.copy(was[i]));hips.position.y=y;a.body.position.copy(at);
 }
 const q=a.air,w=smooth(clamp((t+A.lead)/.09,0,1))*(1-smooth(clamp((t-A.end+.17)/.17,0,1)));
 airSet(a,airAt(A.keys,t),w);
 if(t>A.up&&t<A.land){
  // One parabola through take-off, ball and landing.
  const u=A.up,l=A.land;
  hips.position.y=q.from*t*(t-l)/(u*(u-l))+q.top*(t-u)*(t-l)/(u*l)+q.to*(t-u)*t/((l-u)*l);
 }else hips.position.y=restHeight(a);
 const k=t<0?smooth(clamp((t+A.lead)/A.lead,0,1)):1-smooth(clamp((t-A.land)/(A.end-A.land),0,1));
 a.body.position.set(q.x*k,0,q.z*k);
}
// The boot accent and shoulder follow the same 60 Hz state as the ball.
// Keep all pose offsets additive. Recorded steps also drive the goal replay.
const shotColors={banana:0xfff046,thunder:0x50caff,fire:0xff4a17,flash:0x50cfff,tornado:0x00ffd3,meteor:0xf46dff,quake:0xffb032,phantom:0xb290ff,Allrounder:0xff9a28,Techniker:0x00dacd,Sprinter:0x40a3ff,Abwehrchef:0xff4436,Torjäger:0xd854ff};
function finishPose(v,role,u){
 const k=Math.sin(PI*Math.pow(u,.74));
 switch(role){
  case 'quake':v.bx+=.51*k;v.by+=.24*k;v.tw-=.79*k;v.raz-=1.4*k;break;
  case 'fire':
  case 'Allrounder':v.bx+=.36*k;v.ry+=.43*k;v.tw+=.55*k;v.laz+=.58*k;break;
  case 'tornado':
  case 'Techniker':v.tw+=1.24*k;v.spread+=.40*k;v.roll+=.46*k;v.laz+=.82*k;break;
  case 'flash':
  case 'Sprinter':v.bx+=.51*k;v.bz+=.28*k;v.ly+=.65*k;v.rax+=.80*k;break;
  case 'meteor':
  case 'Abwehrchef':v.by+=.36*k;v.bx-=.45*k;v.ry-=.72*k;v.lk+=.53*k;v.raz-=.96*k;break;
  case 'phantom':
  case 'Torjäger':v.tw-=.72*k;v.roll-=.51*k;v.by+=.24*k;v.ly-=.61*k;v.lk+=1.04*k;break;
 }
}
// Leaning into each other: low knees, weight on the opponent, the near arm
// keeps them off. Whoever loses ground straightens up and gives way.
function clinchPose(v,p,load){
 const k=smooth(clamp(p.press,0,1)),n=Math.hypot(p.dx,p.dy)||1;
 const f=(p.dx*p.pressX+p.dy*p.pressY)/n,c=(p.dx*p.pressY-p.dy*p.pressX)/n,lose=clamp(p.pushed||0,-1,1),thrust=Math.sin(PI*clamp((p.thrust||0)/.26,0,1));
 const front=Math.max(0,f),back=Math.max(0,-f),flank=Math.abs(c)*Math.sign(c);
 v.lk+=.55*k;v.rk+=.50*k;v.ly-=.34*k;v.ry-=.22*k;v.spread+=.17*k;
 v.bx+=k*(.32*front-.20*back)-k*lose*.24*front+k*lose*.30*back+thrust*(.24*front-.26*back);
 v.roll+=k*flank*(.20-.24*lose+.16*thrust);
 // Challenger: both hands low on the back or hip, never a full shove by default.
 v.lax-=k*front*(1.05+.35*load);v.rax-=k*front*(1.22+.35*load);v.ley-=k*front*(.62-.45*load);v.rey-=k*front*(.50-.45*load);
 // Carrier: the near arm reaches back and feels for the opponent.
 if(c<0){v.raz-=k*(.95*Math.abs(c)+.45*back);v.rax+=k*back*.80}else{v.laz+=k*(.95*Math.abs(c)+.45*back);v.lax+=k*back*.80}
 v.lax-=thrust*.45*front;v.rax-=thrust*.45*front;v.ley+=thrust*.55*front;v.rey+=thrust*.55*front;
 v.tw+=k*load*.42*(c<0?-1:1);v.bx-=k*load*.30*front;
}
// Mass: the trunk lags behind what the legs do. Two damped springs follow the
// real acceleration, so a start is pushed from a deep lean, a stop sinks into
// the knees and swings back once. Visual only, the match never waits for it.
function carryWeight(a,p,v,dx,dy,dt,free){
 const s=a.mass||(a.mass={vx:0,vy:0,pitch:0,pv:0,roll:0,rv:0,sink:0,w:0});
 if(!free||Math.hypot(dx,dy)>70){s.w=0;s.pitch=s.pv=s.roll=s.rv=s.sink=0;s.vx=p.vx||0;s.vy=p.vy||0;return}
 if(dt>0){
  const step=Math.min(dt,.034),k=1-Math.exp(-17*step);
  const x=s.vx+(dx/dt-s.vx)*k,y=s.vy+(dy/dt-s.vy)*k,ax=(x-s.vx)/step,ay=(y-s.vy)/step;
  s.vx=x;s.vy=y;s.w=Math.min(1,s.w+step*6);
  const sin=Math.sin(a.heading),cos=Math.cos(a.heading);
  const along=clamp((ax*sin+ay*cos)/1150,-1,1),across=clamp((ay*sin-ax*cos)/1350,-1,1);
  const spring=(key,vel,to,hz,damp)=>{s[vel]+=((to-s[key])*hz*hz-2*damp*hz*s[vel])*step;s[key]+=s[vel]*step};
  spring('pitch','pv',along,12.5,.52);spring('roll','rv',across,11.5,.56);
  s.sink+=(Math.max(Math.max(0,-along),Math.abs(across)*.7,along*.45)-s.sink)*(1-Math.exp(-step*(s.sink>.3?9:16)));
 }
 const w=s.w,pitch=clamp(s.pitch,-1.1,1.1)*w,roll=clamp(s.roll,-1,1)*w,sink=s.sink*w;
 v.bx+=pitch*(pitch>0?.36:.46);v.roll+=roll*.25;v.sway+=roll*.05;
 v.lk+=sink*.44;v.rk+=sink*.44;v.ly-=sink*.26;v.ry-=sink*.26;v.spread+=sink*.07;
 // Arms work against the trunk: thrown forward in a stop, wide in a turn.
 const stop=Math.max(0,-pitch);
 v.lax-=stop*.85;v.rax-=stop*.85;
 // One boot is set down in front and takes the load, the other knee bends.
 const lead=a.limbs[0].lock?'l':'r';
 if(stop<.05||!s.lead)s.lead=lead;const f=s.lead,h=f==='l'?'r':'l';
 v[f+'y']-=stop*.62;v[f+'k']+=stop*.12;v[h+'y']+=stop*.10;v[h+'k']+=stop*.62;v.by*=1-stop;
v.laz+=stop*.34+Math.abs(roll)*.42;v.raz-=stop*.34+Math.abs(roll)*.42;
 v.ley-=sink*.26;v.rey-=sink*.26;
}
// Leave every action from exactly the pose on screen. Turning the joints
// themselves keeps the limbs at full length on the way back to a run.
function settle(a,id,allow,dt){
 const J=a.rig.ch.J,list=a.joints||(a.joints=[J.hips,J.spine,J.head,...a.limbs.flatMap(l=>[l.leg,l.knee,l.ankle,l.arm,l.elbow])]);
 const shown=a.shown||(a.shown={id:null,q:list.map(()=>new T.Quaternion()),y:0,body:new T.Vector3()});
 if(!allow){a.ease=null}
 else if(shown.id!=null&&shown.id!==id){
  const long={slide:.26,tumble:.24,shot:.21,power:.25,bicycle:.24,volley:.24,plunge:.26,header:.20}[a.lastAct]||.17;
  a.ease=id==='run'?{t:0,d:long,q:shown.q.map(q=>q.clone()),y:shown.y,body:shown.body.clone()}:null;
 }
 if(a.ease){
  const e=a.ease;e.t+=dt;const k=smooth(clamp(e.t/e.d,0,1));
  if(k>=1)a.ease=null;
  else{
   list.forEach((j,i)=>j.quaternion.copy(settleFrom.copy(e.q[i]).slerp(j.quaternion,k)));
   J.hips.position.y=lerp(e.y,J.hips.position.y,k);a.body.position.lerpVectors(e.body,settleAt.copy(a.body.position),k);
  }
 }
 shown.id=id;list.forEach((j,i)=>shown.q[i].copy(j.quaternion));shown.y=J.hips.position.y;shown.body.copy(a.body.position);
}
const settleFrom=new T.Quaternion(),settleAt=new T.Vector3();
// Where a passing leg goes depends on the direction of the ball relative to
// the body. Straight passes alternate between the inside and a driven ball.
function passKind(a,p,b){
 const way=Math.atan2(p.actionDx??p.dx,p.actionDy??p.dy)-a.heading,turn=Math.atan2(Math.sin(way),Math.cos(way));
 if(turn<-.42)return 'outside';
 return Math.abs(turn)<.42&&Math.hypot(b.vx||0,b.vy||0)>560?'laces':'inside';
}
// No two strikes end alike: stay over the ball, run on, or fall away from it.
function afterKick(a,u,way){
 const k=Math.sin(PI*clamp((u-.20)/.80,0,1)),J=a.rig.ch.J,[plant,boot]=a.limbs;
 if(way===1){a.body.position.z+=.13*k;J.spine.rotation.x+=.17*k;boot.arm.rotation.x+=.45*k;plant.arm.rotation.x-=.5*k}
 else if(way===2){J.spine.rotation.z+=plant.side*.20*k;J.spine.rotation.x-=.10*k;plant.arm.rotation.z+=plant.side*.55*k;boot.arm.rotation.z+=boot.side*.34*k}
}
// Rivals each have their own way to rub a goal in.
const taunts=['ear','sleep','calm','brush','hush','flex','bow','heart'];
function tauntOf(p,cfg){
 if(cfg?.rival!=null)return taunts[cfg.rival%taunts.length];
 let n=p.id||0;for(const c of String(p.look?.name||p.name||''))n+=c.charCodeAt(0);return taunts[n%taunts.length];
}
function tauntPose(v,kind,t){
 const k=smooth(clamp((t-.18)/.34,0,1)),beat=Math.sin(t*6.2),soft=Math.sin(t*3);
 const to=o=>{for(const key in o)v[key]=lerp(v[key],o[key],k)};
 to({bx:0,by:0,tw:0,roll:0,sway:0,ly:-.06,ry:-.02,lk:.14,rk:.10,spread:.15,lax:-.1,rax:-.1,laz:.3,raz:-.3,ley:-.3,rey:-.3});
 switch(kind){
  case 'ear':to({bx:.16,tw:.34,roll:.16+.05*soft,laz:.92,ley:-.25});break;
  case 'sleep':to({bx:.06,roll:.22+.05*soft,lk:.24,rk:.24});break;
  case 'calm':to({bx:.14,lax:-1.18-.24*beat,rax:-1.18-.24*beat,laz:.30,raz:-.30,ley:-.34+.22*beat,rey:-.34+.22*beat,lk:.24+.1*beat,rk:.24+.1*beat,ly:-.14,ry:-.14});break;
  case 'brush':to({tw:-.16,roll:-.06,laz:.48,ley:-.9});break;
  case 'hush':to({bx:.12,tw:-.2*soft,laz:.95,ley:-1.72,lax:.25});break;
  case 'flex':to({bx:-.12,by:.03*Math.max(0,beat),lk:.34,rk:.34,ly:-.2,ry:-.2,spread:.34,laz:1.55+.06*beat,raz:-1.55-.06*beat,lax:0,rax:0,ley:-2.25,rey:-2.25});break;
  case 'bow':{const d=Math.sin(PI*clamp((t-.5)/1.5,0,1));to({bx:.98*d,ly:-.10-.34*d,lk:.20,ry:.26*d,rk:.18,laz:.55+1.05*d,lax:.3*d,ley:-.15});break}
  case 'heart':to({bx:-.07,roll:.05*soft,tw:.10*soft,laz:.62+.06*beat,ley:-.35,by:.02*Math.max(0,beat)});break;
 }
 return v;
}
function tauntHands(a,kind,t){
 const w=smooth(clamp((t-.24)/.34,0,1));if(!w)return;
 for(const l of a.limbs){
  const s=l.side;
  if(kind==='ear'&&s>0)layHand(l,handAt.set(.335,.80,.11),handPole.set(1,-.25,.25),handFace.set(.1,.80,.06),w);
  else if(kind==='sleep')layHand(l,handAt.set(.20+(s>0?.05:-.03),.60,.19),handPole.set(s,-1,.3),handFace.set(.1,.72,.1),w);
  else if(kind==='hush'&&s<0)layHand(l,handAt.set(-.015,.665,.325),handPole.set(-1,-.5,.3),handFace.set(-.02,.70,.2),w);
  else if(kind==='brush'&&s<0){const q=(t*1.9)%1;layHand(l,handAt.set(.20+.10*q,.47-.05*q,.15),handPole.set(-.6,-1,.6),handFace.set(.24,.34,.02),w)}
  else if(kind==='flex')layHand(l,handAt.set(s*(.37+.015*Math.sin(t*6.2)),.70,.04),handPole.set(s,-.35,0),handFace.set(s*.2,.62,.02),w);
  else if(kind==='heart'&&s<0){const q=Math.abs(Math.sin(t*5));layHand(l,handAt.set(.075,.315,.215+.05*q),handPole.set(-1,-.45,.3),handFace.set(.075,.315,0),w)}
  else if(kind==='bow'&&s<0)layHand(l,handAt.set(.03,.12,.20),handPole.set(-1,-.3,.4),handFace.set(.03,.12,0),w);
 }
}
// A point on the pitch as the ear behind the camera hears it: left to right.
const earPoint=new T.Vector3();
function panOf(x,y){return clamp(earPoint.set(X(x),.5,Z(y)).project(camera).x*.6,-.7,.7)}
function ballWork(v,p,a){
 const drive=p.drive||0;
 v.bx+=.33*drive;v.lk+=Math.abs(drive)*.28;v.rk+=Math.abs(drive)*.28;
 v.lax+=.32*drive;v.rax-=.32*drive;
 const bend=p.lean||0,plant=clamp((p.brake||0)/.16,0,1);
 const bump=clamp((p.shoulder||0)/.21,0,1);
 if(bump){
  const force=(p.jolt||.5)*Math.sin(PI*Math.sqrt(1-bump)),hit=(p.brace||1)*force;
  v.tw+=hit*.56;v.sway+=hit*.13;v.roll+=hit*.22;
  v.lax+=.68*hit;v.rax-=.68*hit;v.spread+=.16*force;
  v.ley-=force*.64;v.rey-=force*.64;
 }
 v.roll+=bend*.34+(p.plant||0)*plant*.16+bump*(p.brace||0)*.26;
 v.tw+=bend*.42;
 v.bx+=.16*plant+.15*bump;
 v.ly-=.31*plant;v.ry-=.31*plant;
 v.lk+=.56*plant;v.rk+=.56*plant;
 v.laz+=.65*Math.abs(bend)+bump*.49;v.raz-=.65*Math.abs(bend)+bump*.49;
 if(p.press>.02)clinchPose(v,p,p.team===1&&current?.duel?.load?clamp(current.duel.load.t/current.duel.load.wait,0,1):0);
 if(p.guard){
  v.tw+=.47*p.guard;v.roll+=p.guard*.14;v.spread+=.16;
  if(p.guard>0)v.raz-=1.09;else v.laz+=1.09;
 }
 if(a&&!(p.trap>0))a.trapping=false;
 if(p.trap>0){
  const k=Math.sin(PI*p.trap/.21),s=p.trapSide||1;
  if(a&&!a.trapping){a.trapping=true;a.trapWay=((a.trapWay??p.id)+1)%3}
  // Inside of the boot, sole on top, or a small step back that kills the pace.
  if(a?.trapWay===1){v.bx-=.24*k;v[s>0?'lk':'rk']+=.42*k;v[s>0?'ly':'ry']-=.30*k}
  else if(a?.trapWay===2){v.by+=.05*k;v.bz-=.10*k;v.bx+=.14*k;v[s>0?'rk':'lk']+=.38*k}
  v.tw+=s*.51*k;v.bx+=.19*k;v.roll+=s*.15*k;
  v[s>0?'lk':'rk']+=.63*k;v[s>0?'ly':'ry']-=.86*k;
  v.laz+=.65*k;v.raz-=.65*k;
 }else if(p.toe>0){
  const first=p.boot>0,w=p.toe;
  const hip=first?'ly':'ry',knee=first?'lk':'rk';
  v[hip]=lerp(v[hip],-.75,w);v[knee]=lerp(v[knee],.29,w);
  v.tw-=p.boot*w*.26;v.spread+=.067*w;
 }
}
function basePose(run,phase,time,p,a,charging){
 const f=Math.sin(phase),c=Math.cos(phase);const breath=Math.sin(time*3+a.walk)*.013;
 let v={bx:.22*run,tw:f*.10*run,roll:f*.08*run,by:Math.abs(f)*run*.056+breath,bz:0,sway:f*.035*run,spread:.035,ly:-f*.90*run-.12*run,ry:f*.90*run-.12*run,lk:.11+Math.max(0,c)*1.03*run,rk:.11+Math.max(0,-c)*1.03*run,lax:f*.76*run+.09,rax:-f*.76*run+.09,laz:.19,raz:-.19,ley:-.22-.82*run,rey:-.22-.82*run};
 // Shift onto the support leg and compress the knee under load.
 const gait=p.gait||0;
 if(gait>0){
  v.tw+=f*.12*run;v.by+=.042*run*f*f;v.bx+=.08*run;
  v.lax+=.22*f*run;v.rax-=.22*f*run;
 }else if(gait<0){
  v.spread+=.095*run;v.lk+=.16*run;v.rk+=.16*run;
  v.laz+=.24*run;v.raz-=.24*run;v.sway+=.034*f*run;
 }
 const weight=run*Math.abs(c);
 v.sway+=.039*c*run;v.roll-=.103*c*run;v.tw+=.09*c*run;
 v.lk+=.23*weight*(c<0);v.rk+=.23*weight*(c>0);
 v.by+=.021*run*(1-weight);
 // Longer airborne stride and heel recovery only above jogging speed.
 const dash=smooth(clamp((run-.55)/.44,0,1));
 if(!p.gk&&p.look?.role==='Techniker'){
  v.tw+=f*.22*run;v.sway+=.066*f*run;v.rax*=.76;v.lax*=.76;
 }else if(!p.gk&&p.look?.role==='Torjäger'){
  v.bx+=.12*run;v.ley-=.41*run;v.rey-=.41*run;
 }
 if(dash&&!p.gk){
  const drive=Math.sin(phase+.29),plant=Math.cos(phase);
  v.bx+=.14*dash;v.tw+=.20*drive*dash;
  v.by+=.095*drive*drive*dash;
  v.ly-=.24*drive*dash;v.ry+=.24*drive*dash;
  v.lk+=.49*Math.max(0,plant)*dash;v.rk+=.49*Math.max(0,-plant)*dash;
  v.lax+=.32*drive*dash;v.rax-=.32*drive*dash;
  v.ley-=.24*dash;v.rey-=.24*dash;
 }
 if(run>.1&&!p.gk){
  const fast=p.job==='wing'||p.look?.role==='Sprinter',heavy=p.look?.body==='Kräftig'||p.job==='stopper';
  const drive=Math.sin(phase),stride=run*(fast?.24:heavy?.12:.17);
  v.bx+=run*(fast?.15:heavy?.075:.04);v.tw+=stride*drive;
  v.roll+=(heavy?.114:.048)*run*Math.cos(phase);
  v.lax+=stride*drive;v.rax-=stride*drive;
  v.by+=Math.sin(phase*2)**2*stride*.14;
 }
 if(p.gk&&!p.actionT){
  // Upright while the ball is far away, low with open gloves when it is near.
  const alert=a.alert||0,beat=time*(4.2+2.6*alert)+p.id,hop=Math.abs(Math.sin(beat)),free=1-smooth(clamp(run*2.4,0,1));
  v.bx=.16+.24*alert;v.spread=.15+.12*alert;
  v.lk+=.30+.46*alert+.10*hop*free;v.rk+=.30+.46*alert+.10*hop*free;v.ly-=.20+.27*alert;v.ry-=.20+.27*alert;
  v.sway=(.07-.02*alert)*Math.sin(beat)*free;v.roll=.05*Math.sin(beat)*free;v.by+=.02*hop*free*alert;
  v.lax=v.rax=-.30-.52*alert;v.laz=.40+.26*alert;v.raz=-v.laz;v.ley=v.rey=-.62-.22*alert;
 }
 if(p.stun>0&&!p.actionT){v.bx=.30;v.roll=.11;v.ly=v.ry=-.25;v.lk=v.rk=.52;v.laz=.32;v.raz=-.32}
 if(charging>0){const t=smooth(charging);v={...v,bx:lerp(v.bx,.29,t),tw:-.23*t,ly:-.25*t,lk:.48*t,ry:.61*t,rk:.92*t,lax:-.38*t,rax:.52*t,laz:.35,raz:-.48}}
 return v;
}
// Scorer and mate meet for a high five: run in, clap, then both jump off.
const FIVE=.62;
function fivePose(v,t,left){
 const up=smooth(clamp((t-FIVE+.34)/.26,0,1))*(1-smooth(clamp((t-FIVE-.16)/.3,0,1))),hit=Math.max(0,1-Math.abs(t-FIVE)/.13);
 const after=smooth(clamp((t-FIVE-.2)/.25,0,1)),hop=Math.max(0,Math.sin((t-FIVE-.2)*7.5))*after;
 const o={...v,bx:.10*up,by:.10*hit+.30*hop,lk:.22+.4*hop,rk:.22+.5*hop,lax:lerp(-.5,-.3,after),rax:lerp(-.5,-.3,after),laz:lerp(.35,2.5,after),raz:lerp(-.35,-2.5,after),ley:-.8,rey:-.8};
 const side=left?'l':'r';
 o[side+'ax']=lerp(o[side+'ax'],-.25,up);o[side+'az']=lerp(o[side+'az'],(left?1:-1)*(2.18+.14*hit),up);o[side+'ey']=lerp(o[side+'ey'],-.12,up);o.roll=(left?-.07:.07)*up;
 return o;
}
function celebrationPose(v,p,cine,scorer,t){
 if(cine.five!=null&&scorer&&(p.id===cine.five||p.id===scorer.id)){
  if(p.id===scorer.id)return fivePose(v,t,false);
  if(t>FIVE-.34)return fivePose(v,t,true);
  const w=Math.sin(t*17);return {...v,bx:.16,ly:-.7*w,ry:.7*w,lk:.5+.4*w,rk:.5-.4*w,lax:.5*w,rax:-.5*w,ley:-1.3,rey:-1.3};
 }
 if(cine.type==='final'&&cine.cup&&p.id===scorer?.id){
  const up=smooth(clamp((t-.45)/.5,0,1)),hop=up*Math.max(0,Math.sin(t*6.5));
  return {...v,bx:-.10*up,by:.12*hop,lk:.12+.2*hop,rk:.12+.2*hop,lax:lerp(-1.1,-2.75,up),rax:lerp(-1.1,-2.75,up),laz:.16,raz:-.16,ley:lerp(-.9,-.22,up),rey:lerp(-.9,-.22,up)};
 }
 const wave=Math.sin(t*10),jump=Math.max(0,Math.sin(t*7.5)),winner=p.team===cine.team;
 if(winner&&p.id!==scorer?.id&&!p.gk){
  const jump=Math.max(0,Math.sin(t*7+p.i));
  return {...v,by:jump*.39,laz:2.5-jump*.35,raz:-2.5+jump*.35,lk:.3+jump*.64,rk:.55+jump*.52,tw:.26*wave};
 }
 if(winner&&p.id===scorer?.id&&p.i===0&&p.look?.role==='Techniker'){
  const beat=Math.sin(t*12);
  return {...v,tw:.57*beat,roll:.25*beat,sway:.13*beat,by:.14*jump,
   ly:-.43-.45*beat,ry:-.43+.45*beat,lk:.78,rk:.78,lax:-.62,rax:-.62,laz:1.8,raz:-1.8,ley:-1.85,rey:-1.85};
 }
 if(winner&&p.id===scorer?.id&&p.i===0&&p.look?.role==='Sprinter')
  return {...v,bx:.24,roll:.4*wave,by:.21*jump,ly:-.6*wave,ry:.6*wave,lk:.6,rk:.6,laz:1.56,raz:-1.56,ley:-.08,rey:-.08};
 if(winner&&p.id===scorer?.id&&p.i===0&&p.look?.role==='Torjäger')
  return {...v,bx:-.27,tw:.35*wave,by:.47*jump,ly:-.74*jump,rk:.87*jump,laz:.65,raz:-2.42,lax:-.6,rax:-.6,rey:-1+.8*wave};
 if(winner&&p.id===scorer?.id&&p.i===0&&p.look?.role==='Abwehrchef')
  return {...v,tw:.21*wave,by:.09*jump,lk:.43,rk:.43,laz:1.57,raz:-1.57,ley:-2.24,rey:-2.24,spread:.37};
 if(winner&&p.id===scorer?.id&&p.i===1)return {...v,bx:-.19,roll:wave*.16,by:.32*jump,ly:.18,ry:-.28*jump,rk:.74*jump,laz:.45,raz:-2.75,lax:-.56,rax:-.12,rey:-.78-.6*wave};
 if(winner&&p.id===scorer?.id&&p.i===2)return {...v,bx:.16,tw:wave*.48,by:.18*jump,ly:-.18,ry:.15,lk:.39,rk:.34,laz:1.55,raz:-1.55,lax:-.22,rax:-.22,ley:-.08,rey:-.08};
 if(winner&&p.id===scorer?.id&&t>.42){
  const k=smooth(clamp((t-.42)/.26,0,1)),pump=Math.sin(t*13);
  return {...v,bx:-.28*k,tw:.20*pump,roll:-.08,lk:1.54*k,rk:1.53*k,
   ly:-.12*k,ry:-.10*k,spread:.24,laz:1.72+k*.57,raz:-1.83-k*.65,
   lax:-.8*(1-k),rax:-.95*(1-k),ley:-.64-.48*pump,rey:-.74-.42*pump};
 }
 if(winner&&p.id===scorer?.id)return {...v,bx:-.10,tw:wave*.16,roll:wave*.08,by:.46*jump,ly:-.35*jump,ry:.18*jump,lk:.42*jump,rk:.61*jump,lax:-1.35,rax:-1.6-wave*.26,laz:1.8,raz:-1.85,ley:-.8,rey:-.8};
 if(winner)return {...v,by:.22*jump,ly:-.25*jump,ry:.18*jump,lk:.3*jump,rk:.35*jump,laz:1.8,raz:-1.8,lax:-.85,rax:-.85,ley:-.38,rey:-.38};
 return {...v,bx:.48,ly:-.18,ry:-.18,lk:.38,rk:.38,laz:.26,raz:-.26,lax:-.25,rax:-.25,ley:-.45,rey:-.45};
}
// Bounded GPU pools. One ribbon and two instanced batches replace many per-frame
// meshes; nothing is allocated on the GPU while a trick or sprint is in progress.
let cup=null;
function liftCup(p,a,t){
 if(!cup||cup.parent!==scene){
  const gold=new T.MeshStandardMaterial({color:0xffc83d,metalness:.55,roughness:.24,emissive:0x6b4300,emissiveIntensity:.5});
  const pts=[[0,0],[.24,0],[.25,.07],[.10,.12],[.055,.22],[.07,.30],[.22,.42],[.29,.62],[.30,.74],[.27,.74],[.25,.60],[0,.42]].map(v=>new T.Vector2(...v));
  cup=new T.Group();cup.name='cup';scene.add(cup);
  mesh(new T.LatheGeometry(pts,20),gold,0,0,0,cup);box(.42,.12,.42,mat(0x20283a),0,-.05,0,cup);
  for(const s of [-1,1])mesh(new T.TorusGeometry(.13,.03,6,14,PI*1.25),gold,s*.31,.56,0,cup).rotation.z=s>0?-PI*.62:PI*.38;
 }
 cup.visible=true;
 // Halfway between both hands, whatever the size of the player.
 a.group.updateMatrixWorld(true);
 const l=new T.Vector3(),r=new T.Vector3();a.rig.ch.La.el.localToWorld(l.set(0,-.33,0));a.rig.ch.Ra.el.localToWorld(r.set(0,-.33,0));
 cup.position.copy(l.add(r).multiplyScalar(.5));cup.position.y+=.10;cup.rotation.y=.35*Math.sin(t*1.8);cup.scale.setScalar(1.05);
}
function makeEffects(){
 const makeRibbon=()=>{
  const geometry=new T.BufferGeometry(),verts=new Float32Array(16*6),idx=[];
  for(let i=0;i<15;i++)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
  geometry.setAttribute('position',new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage));geometry.setIndex(idx);geometry.setDrawRange(0,0);
  const o=mesh(geometry,new T.MeshBasicMaterial({color:0xfff1a4,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide}));o.frustumCulled=false;o.visible=false;return o;
 };
 const outer=makeRibbon(),inner=makeRibbon();outer.name='ball-trail-outer';inner.name='ball-trail-core';
 const ringG=new T.RingGeometry(.83,1,32),burstG=new T.BufferGeometry(),pts=[];
 for(let i=0;i<10;i++){let a=i*PI/5,b=a+.07,c=a-.07;pts.push(.65*Math.cos(c),.65*Math.sin(c),0,1.42*Math.cos(a),1.42*Math.sin(a),0,.65*Math.cos(b),.65*Math.sin(b),0)}
 burstG.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const inst=(geo,name,cap,opacity)=>{const o=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,opacity,depthWrite:false}),cap);o.name=name;o.count=0;o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o);return o};
 fx={inner,outer,guide:inst(new T.IcosahedronGeometry(1,1),'aim-dots',18,.94),rings:inst(ringG,'action-rings',12,.76),rays:inst(burstG,'comic-impact-rays',12,.92),dust:inst(new T.IcosahedronGeometry(1,0),'dust-and-confetti',64,.62),dummy:new T.Object3D(),color:new T.Color(),ringN:0,rayN:0,dustN:0};
}
function instance(o,index,x,y,z,sx,sy,sz,rx,ry,rz,color){
 const d=fx.dummy;d.position.set(x,y,z);d.scale.set(sx,sy,sz);d.rotation.set(rx,ry,rz);d.updateMatrix();o.setMatrixAt(index,d.matrix);o.setColorAt(index,fx.color.setHex(color));
}
// Dashed shooting lines: yours ahead, the rival's on your own side.
function shotLines(g){
 if(!g.lines){if(fx.lines)fx.lines.visible=false;return}
 if(!fx.lines){
  const dash=new T.PlaneGeometry(.2,.78).rotateX(-PI/2),n=26;
  fx.lines=new T.Group();fx.lines.name='shot-lines';scene.add(fx.lines);
  for(const team of [0,1]){
   const o=new T.InstancedMesh(dash,new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),n),m=new T.Matrix4();
   for(let i=0;i<n;i++)o.setMatrixAt(i,m.makeTranslation(0,0,lerp(Z(g.bounds.t),Z(g.bounds.b),(i+.5)/n)));
   o.frustumCulled=false;o.renderOrder=1;fx.lines.add(o);
  }
 }
 fx.lines.visible=!g.cinematic;
 const free=g.lineFree,since=g.elapsed-(g.lineAt??-9),flash=Math.max(0,1-since/.6);
 fx.lines.children.forEach((o,team)=>{
  o.position.set(X(g.lines[team]),.045,0);o.scale.x=1+(team?0:1.6*flash);
  o.material.color.setHex(team?0xff9a5c:free?0xd4fc61:0x55f0e0);o.material.opacity=team?.38:free?.55+.45*flash:.78+.18*Math.sin(g.elapsed*4);
 });
}
function groundFx(x,z,size,color,phase,burst=true){
 if(fx.ringN<12)instance(fx.rings,fx.ringN++,x,.06,z,size,size,1,-PI/2,0,0,color);
 if(burst&&fx.rayN<12)instance(fx.rays,fx.rayN++,x,.085,z,size*1.04,size*1.04,1,-PI/2,0,phase*.85,color);
}
function mote(x,y,z,size,color,rx=0,ry=0,stretch=1){if(fx.dustN<64)instance(fx.dust,fx.dustN++,x,y,z,size,size*.68,size*stretch,rx,ry,0,color)}
function endEffects(){for(const [o,n] of [[fx.rings,fx.ringN],[fx.rays,fx.rayN],[fx.dust,fx.dustN]]){o.count=n;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}}
function ribbon(o,pts,width,color,opacity){
 o.visible=pts.length>1;if(!o.visible)return;
 const attr=o.geometry.getAttribute('position');for(let i=0;i<pts.length;i++){const a=pts[i],l=pts[Math.max(0,i-1)],r=pts[Math.min(pts.length-1,i+1)],dx=r.x-l.x,dz=r.y-l.y,mag=Math.hypot(dx,dz)||1,w=width*(.12+.88*i/(pts.length-1)),px=X(a.x),pz=Z(a.y),py=.36+(a.z||0)*scale;attr.setXYZ(i*2,px-dz/mag*w,py,pz+dx/mag*w);attr.setXYZ(i*2+1,px+dz/mag*w,py,pz-dx/mag*w)}
 attr.needsUpdate=true;o.geometry.setDrawRange(0,(pts.length-1)*6);o.material.color.setHex(color);o.material.opacity=opacity;
}
function replayState(g){
 const c=g.cinematic,replay=c?.type==='goal'&&!c.live&&c.t<(c.replayTime||.95)&&c.replay?.length>5;
 if(!replay)return {replay:false,b:g.ball,players:g.players,trail:(g.trail||[]).filter(u=>u.at==null||g.elapsed-u.at<.27),scorer:c?.type==='goal'||c?.type==='final'?(g.players.find(p=>p.id===c.scorer&&p.team===c.team)||g.players.find(p=>p.team===c.team&&!p.gk)):null};
 const cursor=clamp(c.t/(c.replayTime||.95),0,1)*(c.replay.length-1),index=Math.floor(cursor),t=cursor-index,l=c.replay[index],r=c.replay[Math.min(index+1,c.replay.length-1)];
 const b={...g.ball,x:lerp(l.x,r.x,t),y:lerp(l.y,r.y,t),z:lerp(l.z||0,r.z||0,t),timed:l.timed,signature:l.signature,power:l.p?1:0};
 const ps=g.players.map(p=>{
  const a=l.players?.find(q=>q.id===p.id),z=r.players?.find(q=>q.id===p.id);if(!a||!z)return p;
  const near=t<.5?a:z;return {...p,...near,x:lerp(a.x,z.x,t),y:lerp(a.y,z.y,t),dx:lerp(a.dx,z.dx,t),dy:lerp(a.dy,z.dy,t),run:lerp(a.run,z.run,t),actionT:a.actionSerial===z.actionSerial?lerp(a.actionT||0,z.actionT||0,t):near.actionT,visualSpeed:Math.hypot(z.x-a.x,z.y-a.y)*60};
 });
 return {replay:true,b,players:ps,trail:c.replay.slice(Math.max(0,index-12),index+1),scorer:null};
}
// The map uses the same interpolated snapshots as the 3D view during replays.
function drawRadar(map,g,ps,b,bounds){
 if(!map?.getContext)return;
 const c=map.getContext('2d'),{l,r,t,b:end}=bounds;
 const x=n=>10+244*clamp((n-l)/(r-l),0,1),y=n=>8+128*clamp((n-t)/(end-t),0,1);
 const height=g.chase?264:144;
 if(map.height!==height){map.height=height;map.width=g.chase?144:264}
 c.save();if(g.chase){c.translate(0,264);c.rotate(-PI/2)}
 c.fillStyle='#102536';c.fillRect(0,0,264,144);
 c.fillStyle='#235263';c.fillRect(10,8,244,128);
 c.lineWidth=2;c.strokeStyle='#75a2a8';c.strokeRect(10,8,244,128);
 c.strokeRect(10,40,36,64);c.strokeRect(218,40,36,64);
 c.beginPath();c.moveTo(132,8);c.lineTo(132,136);c.stroke();
 c.beginPath();c.arc(132,72,19,0,2*PI);c.stroke();
 c.fillStyle='#d5fa63';c.fillRect(4,51,7,42);c.fillStyle='#ff8157';c.fillRect(253,51,7,42);
 function dot(p,radius,color,edge){
  c.beginPath();c.arc(x(p.x),y(p.y),radius,0,2*PI);c.fillStyle=color;c.fill();c.strokeStyle=edge;c.stroke();
 }
 if(g.guide?.length){
  c.strokeStyle=g.guide.end?(g.guide.end.onTarget?'#76ffbb':'#ff784d'):'#fffbc0';
  c.lineWidth=3;c.beginPath();c.moveTo(x(b.x),y(b.y));
  for(const u of g.guide)c.lineTo(x(u.x),y(u.y));
  c.stroke();
  if(g.guide.end)dot(g.guide.end,4,c.strokeStyle,'#0e2031');
 }
 if(g.lines)for(const [i,l] of g.lines.entries()){c.globalAlpha=i?.5:1;c.strokeStyle=i?'#ff9a5c':g.lineFree?'#d4fc61':'#55f0e0';c.beginPath();c.moveTo(x(l),8);c.lineTo(x(l),136);c.stroke();c.globalAlpha=1}
 for(const p of g.cones||[])dot(p,4,p.ok?'#8fe36b':p.ok===false?'#ff6a4a':'#f9d363','#101d28');
 for(const p of ps)dot(p,p.id===g.active?9:6,p.team?'#ff8157':'#d5fa63',p.id===g.active?'white':'#101d28');
 dot(b,5.5,'white','#101d28');c.restore();
}
function pick(g,x,y){
 if(!camera||!ready||!container)return null;
 const r=container.getBoundingClientRect();
 const sx=x-r.left,sy=y-r.top;
 const pixel=v=>{v.project(camera);return {x:(1+v.x)*r.width/2,y:(1-v.y)*r.height/2,z:v.z}};
 let mate=null,best=Infinity;
 for(const p of g.players){
  if(p.team||p.id===g.active||p.gk&&g.ball.owner!==g.active)continue;
  const foot=pixel(new T.Vector3(X(p.x),0,Z(p.y))),head=pixel(new T.Vector3(X(p.x),3,Z(p.y)));
  const d=Math.hypot(sx-foot.x,sy-clamp(sy,head.y,foot.y));
  if(foot.z<1&&foot.z>0&&d<Math.max(20,(foot.y-head.y)*.32)&&d<best){mate=p;best=d}
 }
 if(mate)return {mate};
 const ray=new T.Raycaster(),v=new T.Vector3();
 ray.setFromCamera(new T.Vector2(2*sx/r.width-1,1-2*sy/r.height),camera);
 const {l,r:right,t,b}=g.bounds;
 const gx=X(right),half=g.goalSize||(g.cfg.format==='duel'&&!g.cfg.drill?34:86);
 if(g.chase&&ray.ray.intersectPlane(new T.Plane(new T.Vector3(-1,0,0),gx),v)&&v.y>=-.2&&v.y<(half===45?1.6:2.8)&&Math.abs(v.z)<half*scale+.32)
  return {goal:true,y:v.z/scale+309,height:(v.y-.36)/scale};
 if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),v))return null;
 const ax=v.x/scale+500,ay=v.z/scale+309;
 if(!g.chase&&Math.abs(ax-right)<32&&Math.abs(ay-309)<half+5)return {goal:true,y:ay};
 return ax>=l-20&&ax<=right+20&&ay>=t-20&&ay<=b+20?{x:ax,y:ay}:null;
}
const viewport45=new T.Vector2();
function draw(g){
 if(!ready||!renderer||!scene)return false;
 try{
  const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return false;const size=renderer.getSize(viewport45);const resized=size.x!==w||size.y!==h;
  // Each match gets a new camera, even if the canvas keeps its old size.
  if(resized||lastDraw===null||camera.userData.level!==level){camera.userData.level=level;shadeLevel();renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,level>1||quality==='eco'?.9:lean()||level?1.12:1.75,Math.sqrt((level>1?560000:lean()||level?920000:g.cfg.versus?1350000:useCinema()?1850000:2500000)/(w*h))));
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  // The picture is drawn into buffers of its own. They have to shrink as well.
  cinema?.dispose();cinema=null}
  const firstDraw=lastDraw===null;const dt=firstDraw?1/60:clamp(g.elapsed-lastDraw,0,.1);lastDraw=g.elapsed;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const cine=g.cinematic,{replay,b,players:visualPlayers,trail:trailData,scorer}=replayState(g),final=cine?.type==='final',celebrating=final||cine?.type==='goal'&&!cine.live&&!replay;
  updateAir?.(g,b,g.elapsed);crowdStep?.(g,dt);billow(cine||(g.netHit&&g.elapsed-g.netHit.at<.9?{net:g.netHit,live:{t:g.elapsed-g.netHit.at,duration:.9},impact:g.netHit,team:0}:null),replay,b);rattle(g);
  const live=new Set(g.players.map(p=>p.id));for(const [id,p] of players)if(!live.has(id)){scene.remove(p.group);disposeObject(p.group);players.delete(id)}
  fx.ringN=fx.rayN=fx.dustN=0;
  const guide=cine?[]:g.guide||[];
  const mark=g.strike?.plan?.mark||g.mark;
  if(mark){
   const x=X(mark.x)-.3,y=.36+mark.z*scale,z=Z(mark.y);
   instance(fx.rings,fx.ringN++,x,y,z,.64,.64,1,0,PI/2,0,0x102336);
   instance(fx.rings,fx.ringN++,x-.012,y,z,.52,.52,1,0,PI/2,0,0xeaff66);
   instance(fx.rings,fx.ringN++,x-.02,y,z,.45,.45,1,0,PI/2,0,0xeaff66);instance(fx.rings,fx.ringN++,x-.02,y,z,.14,.14,1,0,PI/2,0,0xeaff66);
  }
  const target=mark?null:guide.end;
  const aimTint=guide.end?(guide.end.onTarget?0x76ffbb:0xff784d):0xfffcd3;
  if(target){
   const z=Z(target.y),y=.36+target.z*scale;
   instance(fx.rings,fx.ringN++,X(target.x)-.12,y,z,.54,.54,1,0,PI/2,0,aimTint);
  }
  fx.guide.count=guide.length;fx.guide.material.depthTest=false;fx.guide.renderOrder=6;
  guide.forEach((v,i)=>{
   const r=.19-.045*i/18;
   instance(fx.guide,i,X(v.x),.36+v.z*scale,Z(v.y),r,r,r,0,0,0,aimTint);
  });
  fx.guide.instanceMatrix.needsUpdate=true;
  if(fx.guide.instanceColor)fx.guide.instanceColor.needsUpdate=true;
  const closeUp=celebrating||g.out?.look?.left>0&&g.out.t>=.55;
  for(const p of visualPlayers){
   let a=players.get(p.id);if(!a){a=character(p);players.set(p.id,a)}
   // Cut away any player in the close-up's sight line, and restore
   // everybody immediately when the broadcast returns to play.
   a.group.visible=true;
   // On the pitch the figures are drawn oversized to stay readable. Next to
   // the crowd, the goal and the trees a close-up needs their true size.
   a.size=a.size||a.group.scale.x;a.group.scale.setScalar(a.size*(closeUp?CLOSE:1));
   if(celebrating&&scorer&&scorer.id!==p.id&&p.id!==cine.five){
    const dx=X(p.x)-X(scorer.x),dz=Z(p.y)-Z(scorer.y);
    const depth=dx*.207+dz*.978,side=dx*.978-dz*.207;
    if(depth>-.3&&depth<9.5&&Math.abs(side)<1.9+.38*depth)a.group.visible=false;
   }
   const dx=p.x-a.x,dy=p.y-a.y,m=Math.hypot(dx,dy),teleported=m>70;
   if(Number.isFinite(p.run))a.walk=p.run;else if(!teleported&&m>0)a.walk+=m*.069;
   if(dt>0)a.pace+=(clamp((teleported?0:m)/(Math.max(dt,.001)*235),0,1.15)-a.pace)*(1-Math.exp(-14*dt));
   a.x=p.x;a.y=p.y;a.group.position.set(X(p.x),0,Z(p.y));
   if(cine?.type==='goal'&&p.gk&&p.blown!=null&&g.elapsed-p.blown<1.6&&!replay&&!celebrating){
    const t=clamp((g.elapsed-p.blown)/.28,0,1),edge=p.team?g.bounds.r:g.bounds.l;
    a.group.position.x=lerp(X(p.x),X(edge)+(p.team?.51:-.51),smooth(t));
   }
   if(celebrating&&cine.five===p.id&&scorer){
    const t=cine.t-(cine.replay?.length>5?(cine.replayTime||.95):0),gap=CLOSE*lerp(4.4,1.5,smooth(clamp(t/(FIVE-.1),0,1)));
    a.group.position.set(X(scorer.x)+gap,0,Z(scorer.y)+.12*CLOSE);a.group.visible=true;
   }
   const actionT=p.actionT||0,act=p.action,phase=actionT>0?clamp(1-actionT/(p.actionDuration||durations[act]||.4),0,1):1;
   let heading=Math.atan2(actionT>0?(p.actionDx??p.dx):p.dx,actionT>0?(p.actionDy??p.dy):p.dy);
   if(!Number.isFinite(heading))heading=a.heading;
   if(actionT>0&&act==='pass'&&a.passId!==p.actionSerial){a.passId=p.actionSerial;a.passWay=passKind(a,p,b)}
   if(celebrating&&p.team===cine.team)heading=p.id===scorer?.id?0:Math.atan2(X(scorer?.x??p.x)-X(p.x),Z(scorer?.y??p.y)-Z(p.y));
   a.heading=(celebrating&&cine.five!=null&&(p.id===scorer?.id||p.id===cine.five))?(p.id===cine.five?-1:1)*lerp(1.35,.36,smooth(clamp((cine.t-(cine.replay?.length>5?(cine.replayTime||.95):0)-FIVE+.42)/.32,0,1))):(celebrating&&p.id===scorer?.id) ? .21 : teleported||replay||['throwIn','shot','power'].includes(act)&&actionT>0?heading:swingAngle(a.heading,heading,1-Math.exp(-23*dt));a.group.rotation.y=a.heading;
   let arrival=0;
   if(cine?.type==='intro'&&!cine.walk&&!reduced&&g.cfg.rival==null){
    const t=clamp(cine.t/cine.duration,0,1);
    arrival=1-smooth(clamp(t/.91,0,1));
    const gap=p.gk?1.2:p.i===0?2.7:4.7;
    a.group.position.x+=(p.team?1:-1)*arrival*gap;
    a.group.position.z+=arrival*(p.i%2?-.69:.69);
    a.walk=t*12+p.id;
   }
   const moveRate=arrival?.71:celebrating||cine?.type==='intro'&&!cine.walk?0:replay?clamp((p.visualSpeed||0)/235,0,1.15):p.sprinting?Math.min(1.13,a.pace*1.14):a.pace;
   if(p.gk){
    const near=b.owner===p.id||visualPlayers.some(q=>q.id===b.owner&&q.team===p.team)?0:clamp((620-Math.abs(b.x-p.x))/330,0,1);
    a.alert=lerp(a.alert??near,near,1-Math.exp(-6*dt));
   }
   let v=basePose(moveRate,replay?(p.run||0):a.walk,g.elapsed,p,a,!cine&&g.active===p.id?g.renderCharge||0:0);
   if(p.clap>0&&cine?.walk){const k=smooth(p.clap);v.rax=lerp(v.rax,-1.85,k);v.raz=lerp(v.raz,.12,k);v.rey=lerp(v.rey,-.05,k);v.tw+=.42*k;v.bx+=.10*k}
   if(arrival>0){v.laz+=.21*arrival;v.raz-=.23*arrival}
   if(cine?.type==='intro'&&g.cfg.rival!=null&&p.id===10){
    const k=Math.sin(PI*clamp(cine.t/1.76,0,1));
    v.raz=-.4-k*1.17;v.rax=-k*.78;v.rey=-k*1.35;v.laz=.57;v.tw=k*.54;v.roll=.09*k;
   }
   if(p.gk&&!actionT&&g.cfg.drill==='penalty'){
    const beat=Math.sin(g.elapsed*6),brace=g.strike?1-(g.strike.run?.left||0)/14:0;
    const load=.53+.13*Math.abs(beat)+.34*brace;
    v.spread=.42;v.bx=.44+.10*load;v.sway=.078*beat;v.roll=.088*beat;
    v.lk=v.rk=.68+load;v.ly=v.ry=-v.lk*.54;
    v.lax=v.rax=-.4;v.laz=.86+.19*load;v.raz=-v.laz;
   }
   let sorrow=null,sorrowW=0;
   if(celebrating){const t=Math.max(0,cine.t-(cine.replay?.length>5?(cine.replayTime||.95):0));v=celebrationPose(v,p,cine,scorer,t);if(p.team!==cine.team&&!reduced){sorrow={kind:'regret',way:p.gk?2:(p.i+1)%3};sorrowW=smooth(clamp((t-.12*p.i)/.3,0,1));moodPose(v,{mood:sorrow},9,sorrowW)}if(p.id===scorer?.id&&t<.53){const k=t/.53;groundFx(X(p.x),Z(p.y),(.8+k*2.35)*CLOSE,cine.team===0?0xcdf96a:0xff9a5c,k);for(let j=0;j<20;j++){const a=j*2.399,k=t/.65;const radius=1.3+2.6*k;const height=.8+Math.sin(k*PI)*1.85+(j%4)*.17;mote(X(p.x)+Math.cos(a)*radius,height,Z(p.y)+Math.sin(a)*radius,.052+(j%3)*.019,j%3===0?0xff9a5b:j%3===1?0xeaff70:0xffe6bd,a+t*5,t*4,2)}}}
   else if(actionT>0&&act&&cine?.type!=='intro'){
    v=keyPose(v,act,phase);
    if(act==='juggle'&&p.moveSide>0){
     [v.ry,v.ly]=[v.ly,v.ry];[v.lk,v.rk]=[v.rk,v.lk];v.tw*=-1;
    }
    if(act==='power'&&p.signature)finishPose(v,p.signature,phase);
    if(phase<.65&&!['recoil'].includes(act)){
     const strong=act==='power',skill=['orbit','switchback','flickfire','chop','hocus','reverse','heel','around','sombrero','wall','pop','scissors','vcut','double','scoop','rainbow','roulette','elastic','trick','hook','nutmeg','pull','block'].includes(act),hit=p.impactSerial===p.actionSerial&&p.actionSerial!=null;
     const chain=!cine&&skill&&g.chain?.id===p.id?g.chain.moves.length:0;
     const color=chain===3?0xff6291:chain===2?0xffdf46:strong?(shotColors[p.signature]||0xfff25d):skill?0x58e9dd:act==='slide'?0xeac498:act==='save'?0xf5ebd2:0xffa968;
     const amount=phase/.65,sz=(strong?1.22:skill?.72:.46)+amount*(strong?1.8:.72);
     if(chain>1){
      for(let j=0;j<chain*4;j++){
       const angle=j*2.4+phase*2,spread=.55+amount*(1.15+j%3*.25);
       mote(X(p.x)+spread*Math.sin(angle),.19+(j%4+.8)*.39*Math.sin(PI*amount),Z(p.y)+spread*Math.cos(angle),.064*(1-amount),j%2?color:0xffffff,angle,angle*2,2);
      }
     }
     const offset=act==='slide'?-.45:act==='save'?.2:.8;
     if(strong||skill||act==='slide'||act==='shot'||act==='save'||hit)groundFx(X(p.x)+Math.sin(heading)*offset,Z(p.y)+Math.cos(heading)*offset,sz,color,amount,strong||hit||skill||act==='shot');
    }
   }
   if(!celebrating&&!p.gk&&actionT<=0){
    ballWork(v,p,a);
    const rush=g.duel?.rush;
    if(rush&&rush.t<rush.wait&&p.team===1&&!cine){
     const u=rush.t/rush.wait;
     v.lk+=u*.66;v.rk+=u*.94;v.ly-=u*.54;v.ry-=u*.42;
     v.bx+=u*.34;v.tw-=u*.47;v.spread+=u*.28;
     v.raz-=u;v.laz+=u*.55;
    }
   }
   if(g.duel?.wind&&p.team===1&&!cine&&!g.out){
    const t=1-g.duel.wind.remaining/g.duel.wind.duration;
    v.ry=t*.98;v.rk=t*1.05;v.bx=.09+.25*t;v.laz=.86;v.raz=-.8;v.tw=-.4*t;
   }
   carryWeight(a,p,v,dx,dy,dt,!cine&&!reduced&&!p.gk&&actionT<=0&&!g.out&&!g.deadBall&&!g.throwIn&&!(p.slide>0));
   if(act==='pickUp'&&actionT>0)v.reach=smooth(clamp((phase-.56)/.44,0,1));
   if(act==='throwIn'&&actionT>0)v.reach=1-smooth(clamp((phase-.57)/.29,0,1));
   // Body language needs a free body: nobody poses while running or acting.
   const idle=!cine&&!p.gk&&actionT<=0&&!(p.stun>0)&&!p.slide&&!p.guard&&!(p.trap>0);
   const rest=!cine&&p.gk&&g.out&&actionT<=0&&!(p.stun>0);
   const still=idle||rest?1-smooth(clamp((moveRate-.10)/.32,0,1)):0;
   const moodAge=p.mood?g.elapsed-p.mood.at:9;
   const moodW=reduced||moodAge<0?0:still*smooth(clamp((moodAge-.10)/.20,0,1))*(1-smooth(clamp((moodAge-1.5)/.4,0,1)));
   const readyW=reduced||b.owner===p.id||g.out||g.deadBall||g.throwIn||g.active===p.id&&g.renderCharge?0:still*(1-moodW);
   a.ready=lerp(a.ready||0,readyW,1-Math.exp(-9*dt));
   if(idle&&a.ready>.01)readyPose(v,p,g.elapsed,a.ready,g.cfg.format==='duel');
   if(moodW>0)moodPose(v,p,moodAge,moodW);
   // Free team-mates put an arm up and ask for the pass.
   const holder=g.cfg.format==='team'&&!g.cfg.drill&&!cine&&!reduced&&b.owner!=null&&b.owner!==p.id&&!p.gk?visualPlayers.find(q=>q.id===b.owner):null;
   const asks=holder&&holder.team===p.team&&actionT<=0&&!(p.stun>0)&&Math.hypot(holder.x-p.x,holder.y-p.y)<360&&(p.x-holder.x)*(p.team?-1:1)>-70&&(g.elapsed*.42+p.i*.37)%1<.42;
   a.call=lerp(a.call||0,asks?1:0,1-Math.exp(-10*dt));
   if(a.call>.01&&actionT<=0){
    const up=2.62+.16*Math.sin(g.elapsed*11),arm=p.y<309?'raz':'laz';
    v[arm]=lerp(v[arm],arm==='raz'?-up:up,a.call);v[arm==='raz'?'rax':'lax']*=1-a.call;v[arm==='raz'?'rey':'ley']*=1-.8*a.call;
   }
   // Short phase-aware blends hide hard pose switches. Never delay a
   // contact frame or import an old pose into a replay or a set piece.
   const poseId=actionT>0?p.actionSerial||act:'run';
   if(cine||teleported||p.gk||g.out||g.throwIn||g.deadBall)a.fade=null;
   else if(a.prevPose&&poseId!==a.poseId){
    const instant=act==='power'||act==='shot'||act==='windUp'||act==='loadPower';
    a.fade=instant&&actionT?null:{at:g.elapsed,src:a.prevPose};
   }
   if(a.fade){
    const k=clamp(Math.max(g.elapsed-a.fade.at,actionT?phase*(p.actionDuration||.4):0)/.095,0,1);
    for(const key of Object.keys(v))if(Number.isFinite(a.fade.src[key]))v[key]=lerp(a.fade.src[key],v[key],smooth(k));
    if(k===1)a.fade=null;
   }
   a.poseId=poseId;a.prevPose=v;
   const jeer=celebrating&&cine.type==='goal'&&p.team===1&&cine.team===1&&p.id===scorer?.id&&!reduced?tauntOf(p,g.cfg):null,jeerT=jeer?Math.max(0,cine.t-(cine.replay?.length>5?(cine.replayTime||.95):0)):0;
   if(jeer)tauntPose(v,jeer,jeerT);
   applyPose(a,v);if(jeer)tauntHands(a,jeer,jeerT);if(moodW>0)moodHands(a,p.mood,moodW,moodAge);
   if(sorrow)moodHands(a,sorrow,sorrowW,cine.t);
   if(a.rig.run){const free=idle&&!g.duel?.wind&&!(a.call>.01)&&!a.fade?smooth(clamp((moveRate-.22)/.3,0,1)):0;a.stride=lerp(a.stride||0,free,1-Math.exp(-14*dt));a.rig.run(a.walk,a.stride,smooth(clamp((moveRate-.7)/.3,0,1)),a.body)}
   a.rig.cloth.value.set(a.walk,moveRate);
   const wet=g.cfg.weather==='rain',clay=g.cfg.field==='ash';
   const marks=clamp((p.dirt||0)+(clay?.06:0),0,1);
   a.rig.wear.value.set(marks,wet?1:0,clay?1:0);
   if(!cine&&!reduced&&wet&&(p.slide>0||p.sprinting)){
    for(let i=0;i<4;i++){
     const v=(g.elapsed*4+i*.25)%1,side=(i%2?1:-1)*(.17+.37*v);
     mote(X(p.x)-p.dx*v*1.6+p.dy*side,.06+(p.slide?.71:.34)*Math.sin(PI*v),Z(p.y)-p.dy*v*1.6-p.dx*side,.054*(1-v),0xc9f9ff,v*3,v*2,2);
    }
   }
   if(!cine&&!reduced&&clay&&(p.slide>0||p.action==='tumble'&&actionT>.35||p.brake>.09)){
    const amount=lean()||level?4:11;
    for(let i=0;i<amount;i++){
     const k=(i/amount+g.elapsed*1.93)%1,side=Math.sin(i*16.1)*(.18+k);
     const z=Z(p.y)-p.dy*k*2-p.dx*side;
     mote(X(p.x)-p.dx*k*2+p.dy*side,.06+1.85*k*(1-k),z,.17*(1-k),
      i%3?0xffbb75:0xcb6343,k*8,i,1.7);
    }
   }
   if(!cine&&!actionT&&p.toe>0&&p.instep){
    const l=a.limbs[p.boot>0?0:1];
    l.ankle.rotation.y=p.instep*l.side*p.toe*.81;
    l.leg.rotation.z+=l.side*p.toe*p.instep*.24;
   }
   if(!cine&&act==='juggle'&&actionT>0&&phase<.22){
    const k=phase/.22;
    for(let i=0;i<6;i++){
     const rad=i*PI/3;
     mote(X(b.x)+(.42+.33*k)*Math.sin(rad),.22+.56*k,Z(b.y)+(.42+.33*k)*Math.cos(rad),.066*(1-k),0xfff472,0,rad,3);
    }
   }
   if(!cine&&actionT<=0&&p.trap>0&&b.owner===p.id&&(!p.gk||p.feet)){
    const side=p.trapSide||1,k=clamp(p.trap/.21,0,1),foot=a.limbs[side>0?1:0];
    foot.ankle.rotation.y=side*.98*k*(a.trapWay===1?.15:1);if(a.trapWay===1)foot.ankle.rotation.x-=.46*k;
    foot.leg.rotation.x-=.58*Math.sin(k*PI);foot.knee.rotation.x+=.31*k;
    a.rig.ch.J.spine.rotation.y+=.23*side*k;
   }
   if(!celebrating&&actionT>0&&act==='pass'){
    groundKick(a,'shot',phase);techniquePose(a,a.passWay||'inside',false,phase,false);afterKick(a,phase,(p.actionSerial||0)%3);
   }
   if(!celebrating&&actionT>0&&(act==='windUp'||act==='loadPower'||act==='shot'||act==='power')){
    const loading=act==='windUp'||act==='loadPower',strong=act==='power';
    if(act==='shot'||strong)a.kick={way:(p.actionSerial||0)%3,at:g.elapsed-phase*(p.actionDuration||durations[act]),strong,kind:p.technique};
    // The match only needs a short action. The leg may swing on for longer.
    const u=loading||cine||reduced?phase:clamp((g.elapsed-a.kick.at)/(strong?.74:.56),0,1);
    groundKick(a,act,u);techniquePose(a,p.technique||'laces',loading,u,strong||act==='loadPower');if(!loading)afterKick(a,u,(p.actionSerial||0)%3);
   }else if(a.kick){
    const u=(g.elapsed-a.kick.at)/(a.kick.strong?.74:.56);
    if(cine||reduced||actionT>0||u>=1||u<0||p.stun>0||p.slide>0||teleported||b.owner===p.id||moodW>0)a.kick=null;
    else{
     const free=1-smooth(clamp((moveRate-.35)/.4,0,1));
     if(free>.5){groundKick(a,a.kick.strong?'power':'shot',u);techniquePose(a,a.kick.kind||'laces',false,u,a.kick.strong);afterKick(a,u,a.kick.way)}
     else a.kick=null;
    }
   }
   if(celebrating&&!jeer&&cine.five==null&&p.id===scorer?.id&&p.i===0&&(!p.look?.role||p.look.role==='Allrounder')){
    const t=cine.t-(cine.replay?.length>5?(cine.replayTime||.95):0);
    const k=smooth(clamp((t-.42)/.26,0,1));
    a.rig.ch.J.hips.position.y=lerp(a.rig.ch.J.hips.position.y,.445,k);
    a.body.position.z+=.81*smooth(clamp((t-.46)/.72,0,1));
   }
   if(actionT>0&&!celebrating){if(aerials[act])fly(a,p,act);else airborne(a,act,phase,p)}
   if(p.gk&&!cine&&!g.out&&!['pass','shot','power','windUp','loadPower','throwIn','pickUp','tumble'].includes(act&&actionT>0?act:'')){
    let w=0;const front=p.team?-1:1;
    if(b.owner===p.id&&p.feet);
    else if(b.owner===p.id){
     const d=act==='dive'&&actionT>0?p.dive:null;
     w=d?smooth(clamp((p.actionDuration-actionT-(d.contact??d.flight))/.16,0,1)):1;
     holdAt.set(X(b.x),.36+(b.z||0)*scale,Z(b.y));
    }else if(!(actionT>0)&&b.owner==null&&b.delivery?.kind==='shot'&&b.delivery.team!==p.team&&b.vx*front<-150){
     const eta=(p.x+front*10-b.x)/b.vx,y=b.y+(b.vy||0)*eta,z=b.z||0;
     if(eta>0&&eta<.28&&Math.abs(y-p.y)<20&&z<46)w=smooth(1-eta/.28);
     holdAt.set(X(p.x)+front*.46,.36+z*scale,Z(y));
    }
    // Ease in when the keeper picks the ball up without a shot.
    a.hold=Math.min(w,(a.hold||0)+dt*12);
    if(a.hold>0)keeperHands(a,ballPoint.copy(holdAt),smooth(a.hold));
   }else a.hold=0;
   if(actionT>0&&!celebrating&&footSkills.has(act)&&(replay||b.owner===p.id))skillLegs(a,p,b,phase);
   if(!cine&&!actionT&&!p.gk&&!p.guard&&moveRate>.18&&!p.trap&&Number.isFinite(p.run))runningFeet(a,p,moveRate,b.owner===p.id?b:null);
   else for(const l of a.limbs)l.lock=null;
   if(!cine&&!g.out&&window.SFX?.step){
    const own=p.id===g.active,near=own||Math.hypot(p.x-b.x,p.y-b.y)<190;
    if(a.footfall&&near)SFX.step(g.cfg.field,a.footfall,panOf(p.x,p.y),own);
    if(p.brake>.09&&!a.braked&&near)SFX.skid(g.cfg.field,panOf(p.x,p.y),own);
    if(b.owner===p.id&&p.touch&&a.touchAt!==p.touch.at&&moveRate>.15){if(a.touchAt!=null)SFX.touch(moveRate,panOf(b.x,b.y));a.touchAt=p.touch.at}
    if(asks&&!a.asked&&p.team===0)SFX.shout('hey',panOf(p.x,p.y),.5);
    a.braked=p.brake>.09;a.asked=!!asks;
   }
   a.footfall=0;
   if(!cine&&act==='dive'&&p.dive&&actionT>0){
    const d=p.dive,hit=p.actionDuration-actionT-d.contact;
    if(hit>=0&&hit<.23){
     const u=hit/.23;
     for(let j=0;j<12;j++){
      const theta=j*PI/6,r=.39+1.15*u;
      mote(X(p.x),Math.max(.06,.36+d.gloveZ*scale+r*Math.sin(theta)),Z(d.gloveY)+r*Math.cos(theta),
       .077*(1-u),j%2?0xf9ff6b:0xffffff,theta,0,2.7);
     }
    }
   }
   if(act==='slide'&&actionT>0&&phase<.72){
    const tone=g.cfg.field==='grass'?0xa2ed5c:g.cfg.field==='ash'?0xff8e43:0x83edff;
    for(const side of [-1,1]){
     const gap=.50*side;
     for(let j=0;j<3;j++){
      const back=.56+j*.64;
      mote(X(p.x)-back*Math.sin(heading)+gap*Math.cos(heading),.065,Z(p.y)-back*Math.cos(heading)-gap*Math.sin(heading),.046*(1-phase),tone,0,heading,8);
     }
    }
    for(let i=0;i<11;i++){
     const v=(phase*3+i*.211)%1,spread=(i%2?1:-1)*(.13+.89*v);
     mote(X(p.x)-Math.sin(heading)*v*2.7+Math.cos(heading)*spread,.12+.53*Math.sin(PI*v),
       Z(p.y)-Math.cos(heading)*v*2.7-Math.sin(heading)*spread,.045+.09*(1-v),i%3?0xffbe6e:0xfff1d0,v*3,v*5);
    }
   }
   const reacting=act==='stumble'||act==='recoil'||act==='gate'||act==='tumble';
   const mood=celebrating?(p.team===cine.team?'cheer':'shock'):p.stun>0||reacting&&actionT>0||moodW>.3&&!['relief','proud','cheer'].includes(p.mood.kind)?'shock':moodW>.3?'cheer':g.chain?.id===p.id&&g.chain.moves.length>=2&&actionT>0?'cheer':'focus';
   // The other side shows what it thinks: teeth in a fight, a smirk after a
   // won ball, a hard stare the rest of the time.
   const holding=b.owner===p.id;if(holding&&!a.held&&!cine)a.smirk=g.elapsed+1.5;a.held=holding;
   const strain=!cine&&(p.press>.25||p.shoulder>.04||act==='slide'&&actionT>0||act==='power'&&actionT>0);
   const grin=p.team===1&&!strain&&(jeer||mood==='focus'&&(a.smirk>g.elapsed||p.mood?.kind==='relief'&&moodW>.3));
   const look=strain&&mood!=='shock'?'strain':jeer==='hush'||jeer==='calm'||jeer==='sleep'?'focus':mood;
   if(a.rig.mood!==look)a.rig.setFace(look);
   const face=a.rig.ch.face,blink=(g.elapsed+p.id*.68)%3.83;
   // In the close-up the eyes stay with the camera instead of the ball.
   const watch=g.out?.look?.id===p.id&&g.out.t>=.5;
   const intense=!cine&&(p.sprinting||act==='power'&&actionT>0||p.id===g.active&&g.renderCharge>.12);
   face.eyes.forEach((e,i)=>{
    const sign=i?1:-1;
    e.scale.y=jeer==='sleep'?lerp(1,.10,smooth(clamp((jeerT-.3)/.3,0,1))):look==='strain'?.62:grin?.70:mood==='cheer'?(watch?.72:.32):mood==='shock'?1.25:blink<.11?1-.94*Math.sin(PI*blink/.11):intense?.81:1;
    face.brows[i].rotation.z=sign*(look==='strain'?.44:grin?(i?-.34:.20):intense?.30:mood==='shock'?-.35:mood==='cheer'?-.22:p.team===1?.17:0);
    face.brows[i].position.y=look==='strain'?.100:grin&&i?.139:mood==='shock'?.14:.115;
   });
   const breath=1+Math.sin(g.elapsed*13+p.id)*.17;
   face.open.scale.y=mood==='cheer'?breath:1;
   // Flat and hard, or a wide one-sided grin.
   face.smile.scale.set(grin?1.5:1,grin?1.18:intense?.32:p.team===1?.24:1,1);face.smile.rotation.z=PI+(grin?.24:0);
   if(!actionT&&!celebrating&&!watch){
    const look=Math.atan2(b.x-p.x,b.y-p.y)-a.heading;
    a.rig.ch.J.head.rotation.y+=clamp(Math.atan2(Math.sin(look),Math.cos(look)),-.62,.62)*.67;
    a.rig.ch.J.head.rotation.x-=Math.min(.33,(b.z||0)/Math.max(60,Math.hypot(b.x-p.x,b.y-p.y)));
   }
   face.o.scale.y=.94+.30*Math.sin(g.elapsed*11);
   const accentuated=mood==='shock'?.08*Math.sin(phase*PI):0;
   a.rig.ch.J.head.rotation.z+=accentuated;
   face.open.scale.x=1.08+.22*Math.sin(g.elapsed*11);
   if(!celebrating&&!watch&&!(actionT>0&&aerials[act])){
    const toward=Math.atan2(b.x-p.x,b.y-p.y)-a.heading;
    a.rig.ch.J.head.rotation.y+=clamp(Math.atan2(Math.sin(toward),Math.cos(toward)),-.62,.62);
    if(act!=='throwIn'||actionT<=0)a.rig.ch.J.head.rotation.x+=b.owner===p.id?.26:.07;
   }
   if(!cine&&g.active===p.id&&(g.renderCharge||0)>.16&&actionT<=0)groundFx(X(p.x),Z(p.y),.85+(g.renderCharge||0)*.64,g.power>=90?0xf9fc65:0x5de9dc,g.renderCharge,false);
   const aerial=actionT>0&&!celebrating&&['bicycle','volley','plunge','header'].includes(act);
   if(aerial){
    const air=aerials[act],k=clamp(((p.actionDuration||1)-actionT-air.lead-air.land)/.34,0,1);
    if(k>0&&k<1&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
     const shade={grass:0xa9d655,ash:0xff9a55,hall:0x9feef3,cage:0xffdb73}[g.cfg.field];
     for(let j=0;j<10;j++){
      const angle=j*2.4,r=.51+k*(.8+.28*(j%4));
      mote(X(p.x)+r*Math.sin(angle),.07+(.13+.09*(j%4))*Math.sin(PI*k),Z(p.y)+r*Math.cos(angle),
       (act==='header'?.05:.102)*(1-k),shade,angle,angle+k*4,2.4);
     }
    }
   }
   settle(a,poseId,!cine&&!teleported&&!reduced&&!g.out&&!g.throwIn&&!g.deadBall&&!(a.hold>0)&&!aerial,dt);if(actionT>0)a.lastAct=act;
   const elevation=Math.max(0,a.body.position.y+(aerial?a.rig.ch.J.hips.position.y-.8:0));
   a.contact.material.opacity=.62/(1+elevation*3);
   a.contact.scale.set(1+.36*elevation,.76+.21*elevation,1);
   const selected=g.passTarget===p.id&&!cine&&p.team===0;
   a.ring.material.color.setHex(selected?0x46ffe3:p.team===0?g.flow?.n>=3&&g.elapsed<g.flow.until?0xffc531:0xc7f65c:p.star&&g.rage>=100?0xffd23f:0xff6859);
   if(selected){
    const pulse=reduced?0:Math.sin(g.elapsed*6)*.055;
    groundFx(X(p.x),Z(p.y),1.44+pulse,0x45ffeb,0,false);
   }
   a.ring.visible=!cine&&!(g.out?.look?.left>0&&g.out.t>=.55);const mine=p.id===g.active||!!g.cfg.versus&&!p.gk;a.ring.material.opacity=mine||selected?.97:.35;a.ring.scale.setScalar(selected?1.12:mine?1.18:.81);a.marker.visible=a.ring.visible&&g.cfg.drill!=='penalty'&&(g.cfg.online?p.team===g.cfg.online.me&&!p.gk:p.id===g.active)&&!aerial&&!(act==='throwIn'&&actionT>0);a.marker.position.y=2.25+Math.sin(g.elapsed*6)*.08;
  }
  if(cones.length)drawTrack(g);if(tackleRing){const opponent=g.players.find(p=>p.team===1),me=g.players.find(p=>p.team===0);tackleRing.visible=!!opponent&&!g.done&&!g.tackleReset;if(opponent&&me){tackleRing.position.set(X(opponent.x),.06,Z(opponent.y));const d=(g.drillCount%2===0?54+(me.stats[2]-40)*.47:33+(me.stats[2]-40)*.24)*scale;tackleRing.scale.setScalar(d)}}
  ball.visible=!celebrating;shadow.visible=!celebrating;
  {
   // The ball is heard where it comes down.
   const fall=ball.userData.fall||(ball.userData.fall={z:0,v:0}),vz=dt>0?((b.z||0)-fall.z)/dt:0;
   if(!cine&&fall.v<-45&&vz>fall.v*.5&&(b.z||0)<7&&b.owner==null)window.SFX?.bounce?.(.12+Math.min(.42,-fall.v/620),panOf(b.x,b.y));
   if(dt>0){fall.v=vz;fall.z=b.z||0}
  }
  const height=.36+(b.z||0)*scale;ball.position.set(X(b.x),height,Z(b.y));if(ball.userData.prev){const dx=b.x-ball.userData.prev.x,dy=b.y-ball.userData.prev.y;if(Math.hypot(dx,dy)<90){ball.rotation.x+=dy*scale/.36;ball.rotation.z-=dx*scale/.36}}
  ball.userData.prev={x:b.x,y:b.y};shadow.position.set(X(b.x),.04,Z(b.y));shadow.material.opacity=.76/(1+height*.66);shadow.scale.setScalar(1+height*.13);halo.position.copy(ball.position);const charged=!cine&&b.owner===g.active&&(g.renderCharge||0)>.25;halo.visible=(b.power>0||charged)&&!celebrating;halo.material.color.setHex(b.power>0||g.power>=90?0xf8ff75:0x64e9d8);halo.material.opacity=b.power>0?.23:charged?.13:0;halo.scale.setScalar(1+Math.sin(g.elapsed*23)*.16+(charged?g.renderCharge*.28:0));
  // Comic bursts live in world space, shrinking away at the contact point.
  const beat=g.accent;
  const turbo=replay?b.timed:b.delivery?.timed;
  // A contracting ring and the button share the exact same contact window.
  const lift=!cine&&b.delivery?.self?b.delivery:null;
  if(lift&&lift.timing!=='early'&&fx.ringN<12){
   const radius=.56+.72*(lift.remaining/lift.ticks);
   const color=lift.timing==='perfect'?0xff4789:lift.remaining<=lift.window?0x50ff85:0xffc658;
   const rot=camera.rotation;
   instance(fx.rings,fx.ringN++,X(b.x),height,Z(b.y),radius,radius,1,rot.x,rot.y,rot.z,color);
  }
  if(!cine&&!g.out&&beat&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
   const u=(g.elapsed-beat.at)/beat.life;
   if(u>=0&&u<1){
    const skill=beat.kind==='skill',save=beat.kind==='save';
    const color=skill?0x64ffec:save?0x88cfff:beat.kind==='power'?(shotColors[b.delivery?.signature]||0xff8e3b):0xffe256;
    const x=X(skill?b.x:beat.x),z=Z(skill?b.y:beat.y);
    const y=skill?height:.36+beat.z*scale;
    if(beat.kind==='turbo'&&u<.72&&fx.rayN<11){
     const rot=camera.rotation,size=.64+1.6*Math.sin(PI*Math.sqrt(u/.72));
     for(const layer of [0,1]){
      const r=size*(layer?.71:1);
      instance(fx.rays,fx.rayN++,x,y,z,r,r,1,rot.x,rot.y,rot.z+layer*.314+u*.44,layer?0xfffb81:0xff3279);
     }
    }
    const n=skill?7:13;
    for(let i=0;i<n;i++){
     const a=PI*2*i/n+u*(skill?beat.side*2.7:.34),r=(skill?.55:.42)+u*(skill?.34:1.89);
     mote(x+Math.sin(a)*r,Math.max(.085,y+.32*Math.sin(a*3+u*5)),z+Math.cos(a)*r,
      (skill?.044:.09)*(1-u),i%3?color:0xffffff,.25,a+(skill?PI/2:0),skill?3:5);
    }
   }
  }
  const effect=replay?b.signature:!cine&&b.delivery?.signature;
  if(effect&&b.power>0&&!reduced){
   const role=effect,t=(replay?cine.t:g.elapsed)*20,colour=shotColors[role]||0xffb536;
   if(role==='thunder'){
    for(let i=0;i<12;i++){
     const phi=i*PI/6+t*.18,r=.31+(i%3)*.22;
     mote(X(b.x)-i*.09,height+Math.cos(phi)*r,Z(b.y)+Math.sin(phi)*r,.056,i%2?0xffffff:colour,phi,t,6);
    }
   }
   if(role==='quake'&&height<.57)groundFx(X(b.x),Z(b.y),1.54,colour,t*.3,true);
   if(role==='phantom'){
    for(let i=0;i<3;i++)mote(X(b.x)-.4*i,height,Z(b.y)+Math.sin(t*.84+i)*.76,.18,colour,t*.13,0,1.8);
   }
   for(let j=0;j<9;j++){
    const a=t+j*.7,r=role==='tornado'?.41+j*.081:role==='Techniker'?.7:role==='Torjäger'?.57+.21*Math.sin(t+j):.5;
     const flame=role==='fire'||role==='meteor',bolt=role==='flash'||role==='Sprinter';
     const behind=j*(bolt?.34:.145),rise=role==='meteor'?j*.15:0;
     const h=role==='quake'?.09+.6*Math.abs(Math.sin(a)):height+Math.cos(a)*r+rise;
     mote(X(b.x)-behind,h,Z(b.y)+Math.sin(a)*r,flame?.105:.065,j%3?colour:0xfffad6,bolt?0:a,PI/2,bolt?9:flame?4:2);
   }
  }
  const pts=celebrating||(!replay&&b.owner!=null)?[]:[...trailData.slice(-14),b];const hot=b.power>0||trailData.some(a=>a.p);
  ribbon(fx.outer,pts,hot?.53:.105,hot?(turbo?0xff2974:shotColors[b.signature||b.delivery?.signature]||0xff8b46):0xf0f6d5,hot?.82:.35);ribbon(fx.inner,pts,hot?.24:.048,hot?(b.signature||b.delivery?.signature?0xffffef:0xfff66e):0xffffff,hot?.95:.75);
  for(const e of (g.particles||[]).slice(0,32))mote(X(e.x),.15+Math.min(.5,e.t),Z(e.y),.075+.13*(1-clamp(e.t,0,1)),0xd7ac7c);
  const delivery=b.delivery;
  if(!cine&&delivery?.kind==='cross'){
   const q=delivery.target;
   groundFx(X(q.x),Z(q.y),.52+1.6*delivery.remaining/delivery.ticks,0xffed62,.5,false);
   groundFx(X(q.x),Z(q.y),.38,0xffffff,.5,false);
  }
  if(!cine&&g.duel?.wind){
   const wind=g.duel.wind,k=1-wind.remaining/wind.duration;
   groundFx(X(b.x),Z(b.y),.62+k*.95,0xff5541,k);
   const striker=visualPlayers.find(q=>q.team===1);
   if(striker)for(let i=1;i<13;i++){
    const u=i/13;
    mote(X(lerp(striker.x,g.bounds.l,u)),.09,Z(lerp(striker.y,wind.y,u)),.081+k*.04,i%2?0xff8049:0xffe26e);
   }
   groundFx(X(g.bounds.l+10),Z(wind.y),.66+.22*Math.sin(22*g.elapsed),0xff8049,k,false);
  }
  const rush=g.duel?.rush;
  if(!cine&&!g.out&&rush&&rush.t<rush.wait){
   const rival=visualPlayers.find(p=>p.team===1);
   const ratio=rush.t/rush.wait;
   if(rival){
    groundFx(X(rival.x),Z(rival.y),1.85-.73*ratio,0xff9639,ratio*.65,false);
    for(let i=1;i<=5;i++){
     const u=i/5;
     mote(X(lerp(rival.x,rush.x,u)),.09,Z(lerp(rival.y,rush.y,u)),.076+.025*u,0xffc143);
    }
   }
  }
  if(!cine&&g.duel?.pressure>.02){
   const o=visualPlayers.find(p=>p.id===b.owner);
   if(o)groundFx(X(o.x),Z(o.y),1.5-.46*g.duel.pressure,o.guard?0x65efda:o.team===0?0xff7c45:0x50e6f4,0,false);
  }
  if(!cine&&g.oneTwo){
   const runner=visualPlayers.find(p=>p.id===g.oneTwo.from);
   if(runner)groundFx(X(runner.x),Z(runner.y),1.25+.1*Math.sin(13*g.elapsed),0x38f9ff,.16,false);
  }
  if(!cine&&g.destination)groundFx(X(g.destination.x),Z(g.destination.y),.52+.08*Math.sin(6*g.elapsed),0xddff75,.16,false);
  if(g.splash&&!cine){
   const f=g.splash,t=(g.elapsed-f.at)/.42;
   if(t>=0&&t<1){
    // Drops and dust come from spray(); this ring also shows with reduced motion.
    if(f.kind==='puddle')groundFx(X(f.x),Z(f.y),.35+t*1.15,0xc4ecff,t,false);
   }
  }
  // The cup is lifted over the head of the player of the match.
  if(cup)cup.visible=final&&!!cine.cup;
  if(final&&cine.cup&&scorer)liftCup(scorer,players.get(scorer.id),cine.t);
  // Confetti for whoever holds this device, online also as the second team.
  if(final&&!reduced&&(cine.cup||g.cfg.versus&&!g.cfg.online||cine.team===(g.cfg.online?.me??0))){
   const tone=[0xffd23f,0xff5b4a,0x4fe3cf,0xd4fc61,0xffffff];
   for(let i=0;i<46;i++){
    const f=(i*.618)%1,q=(g.elapsed*(.24+.10*f)+i*.137)%1,a=i*2.399;
    mote(X(scorer.x)+Math.cos(a)*(.5+3.4*f),4.6*(1-q)*CLOSE+.05,Z(scorer.y)-1.2+Math.sin(a)*(.5+2.2*f)+.18*Math.sin(g.elapsed*3+i),.05,tone[i%5],g.elapsed*4+i,g.elapsed*3+i*2,2.1);
   }
  }
  if(!cine&&g.boardFlash){
   const f=g.boardFlash,t=(g.elapsed-f.at)/.38;
   if(t>=0&&t<1){
    const x=X(f.x),z=Z(f.y),s=-Math.sign(z);
    groundFx(x,z,.44+t*1.6,0x68ffec,t);
    for(let i=0;i<13;i++)mote(x+Math.cos(i*2.4)*t*2,.4+t*(i%5)*.51,z+s*t*(.65+i%3*.39),.105*(1-t),i%2?0x65ffe3:0xffee62,i,t*5,3);
   }
  }
  const restart=g.throwIn||g.deadBall;
  if(!cine&&!g.out&&restart&&!restart.team&&restart.near!=null){
   for(const id of [restart.near,restart.far]){
    const q=visualPlayers.find(p=>p.id===id);
    const color=id===restart.far?0xefff72:0x65ffe3;
    const t=(restart.age*1.25)%1;
    groundFx(X(q.x),Z(q.y),1.2+.65*t,color,t,false);
    for(let i=1;i<9;i++){
     const u=(i+t)/10;
     mote(X(lerp(b.x,q.x,u)),.09,Z(lerp(b.y,q.y,u)),.095,color);
    }
   }
  }

  const impact=g.collision,u=impact?(g.elapsed-impact.at)/.38:2;
  if(!cine&&u>=0&&u<1){
   const x=X(impact.x),z=Z(impact.y),color=impact.heavy?0xff8244:0xf9df73;
   groundFx(x,z,.58+1.66*u,color,u,true);
   for(let j=0;j<14;j++){
    const angle=Math.atan2(impact.dy,impact.dx)+(j-7)*.33;
    const r=(.52+u*1.98)*(1+j%4*.13);
    mote(x+r*Math.cos(angle),.19+(impact.heavy?1.47:.78)*Math.sin(PI*u),z+r*Math.sin(angle),.085*(1-u),j%2?color:0xffffff,u*4,-angle+PI/2,4);
   }
  }
  if(!reduced&&(celebrating||replay||g.powerFlash>0)){
   const far=X(g.bounds?.r??935)+3.42;
   for(let j=0;j<16;j++){
    const life=(g.elapsed*1.72+j*.618)%1;
    if(life>.18)continue;
    const z=(j-7.5)*Z(g.bounds?.b??553)*.12,h=2.04+(j%3)*.51;
    for(const angle of [0,PI/2])mote(far,h,z,.064*Math.sin(PI*life/.18),0xfff6d2,angle,0,6);
   }
  }
  shotLines(g);endEffects();
  // The radar always shows both goals; its orientation follows the selected camera.
  const bounds=g.bounds||{l:65,r:935,t:65,b:553};
  const map=document.getElementById('radar');
  const portrait=camera.aspect<1.38;
  const frame=Math.max(.82,(bounds.r-bounds.l)/870);
  const fit=portrait?1:Math.max(1,1.62/camera.aspect);
  const mode=replay?'replay':celebrating?'goal':cine?.type==='intro'?'intro':g.out?.look?.left>0&&g.out.t>=.55?'chance':'play';
  const cut=firstDraw||resized||!!(g.out?.placed&&g.out.t<.98)||camera.userData.mode!==mode||camera.userData.chase!==g.chase;camera.userData.chase=g.chase;
  camera.userData.mode=mode;
  let at=new T.Vector3(clamp(X(b.x)*.09,-2.5,2.5),0,clamp(Z(b.y)*.07,-.75,.75));
  let pos=new T.Vector3(clamp(X(b.x)*.14,-3.6,3.6),25*frame*fit,28*frame*fit);
  let wantFov=42;
  if(map?.clientWidth)drawRadar(map,g,visualPlayers,b,bounds);
  if(portrait){
   const active=visualPlayers.find(p=>p.id===g.active)||b;
   const bx=X(b.x),lead=clamp((b.vx||0)*.003,-1.3,1.3);
   const target=clamp(bx+clamp((X(active.x)-bx)*.32,-2.6,2.6)+lead,X(bounds.l)+4,X(bounds.r)-4);
   const pan=cut?target:lerp(camera.position.x,target,1-Math.exp(-10*dt));
   const center=clamp(pan,bx-4.9,bx+4.9);
   const depth=1.65*frame+Z(b.y)*.16;
   at.set(center,0,depth);pos.set(center,21.5*frame,depth+18*frame);
  }
  if(replay){
   const k=reduced?.55:smooth(clamp(cine.t/(cine.replayTime||.95),0,1)),dir=cine.team?-1:1;
   at.set(X(b.x),.94+(b.z||0)*scale*.72,Z(b.y));
   pos.set(at.x-dir*(13-7*k)*fit,at.y+(6.4+3.1*k)*fit,at.z+(5+7*k)*fit);
   wantFov=48-6*k;
   // Match cut to the far post, looking back at the finish. Ball remains
   // the optical centre through the cut. No extra cut for reduced motion.
   if(!reduced&&cine.impact&&k>.72){
    const post=Z(cine.impact.y??b.y)>0?-1:1,edge=X(dir>0?bounds.r:bounds.l);
    pos.set(edge-dir*1.9,3.54,post*(g.cfg.format==='duel'?5.8:8.2));
    wantFov=portrait?57:47;
   }
   const aerial=visualPlayers.find(q=>q.id===cine.scorer&&q.contactAim&&q.actionT>0&&['bicycle','plunge','volley'].includes(q.action));
   if(aerial&&!reduced&&k<.71){
    const d=Math.hypot(aerial.x-b.x,aerial.y-b.y);
    const focus=(1-smooth(clamp((d-25)/130,0,1)))*(1-smooth(clamp((k-.55)/.16,0,1)));
    pos.lerp(new T.Vector3(at.x-3.1*dir,at.y+1.5,at.z+8.45*fit),focus);
    wantFov=lerp(wantFov,42,focus);
   }
   if(cine.view==='sideline'){
    pos.set(at.x-dir*2,at.y+6.6,at.z+14.6*fit);wantFov=46;
   }else if(cine.view==='net'){
    const edge=X(dir>0?bounds.r:bounds.l);
    pos.set(edge-dir*.96,3.8,(Z(cine.impact?.y??b.y)>0?-1:1)*6.8);
    wantFov=portrait?65:55;
   }
  }
  else if(celebrating&&scorer){
   const age=cine.t-(cine.replay?.length>5?(cine.replayTime||.95):0);
   const k=reduced?0:smooth(clamp(age/1.26,0,1)),slide=cine.five==null&&scorer.i===0&&(!scorer.look?.role||scorer.look.role==='Allrounder')?k:0;
   // A longer lens from eye level keeps the crowd behind in proportion.
   const away=CLOSE*1.38*fit;
   at.set(X(scorer.x)+(cine.five!=null?.5*CLOSE:0),(1.62-.52*slide)*CLOSE,Z(scorer.y)+slide*.93*CLOSE);
   pos.set(at.x+(1.6-2.46*k)*away,at.y+(1.10-.45*k)*away,at.z+(7.55-1.42*k)*away);
   wantFov=portrait?34:29;
   if(final){
    // The whole group, with room above for raised arms and the cup.
    const k=reduced?1:smooth(clamp(cine.t/2.2,0,1)),far=lerp(9.6,8.2,k)*fit*(cine.cup?1.08:1);
    at.set(X(scorer.x)+(portrait?0:-.55),portrait?1.35:1.22,Z(scorer.y)-.5);
    pos.set(at.x+lerp(2.2,-.6,k),lerp(1.1,1.5,k),at.z+far);wantFov=portrait?34:30;
   }
  }
  else if(cine?.type==='intro'){const t=smooth(clamp(cine.t/(cine.duration||1.05),0,1));at.y=lerp(1,0,t);pos.lerp(new T.Vector3(-8,15*fit,21*fit),1-t)}
  else if(g.powerFlash>0&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){pos.x+=Math.sin(g.elapsed*38)*.17;pos.y+=Math.sin(g.elapsed*30)*.10}
  // Follow from behind our goal. Screen up is the attack axis; right is +Z.
  // Keep the side view available for planning passes across the full pitch.
  if(g.chase&&(mode==='play'||mode==='intro')){
   const active=visualPlayers.find(p=>p.id===g.active)||b;
   const bx=X(b.x),bz=Z(b.y),defending=g.players.some(p=>p.team===1&&p.id===b.owner);
   const one=g.cfg.format==='duel';
   const danger=one&&(defending||b.owner===null&&b.vx<0);
   const adjust=(key,to,rate=6)=>camera.userData[key]=cut?to:lerp(camera.userData[key]??to,to,1-Math.exp(-dt*rate));
   const defense=adjust('defense',danger?1:0);
   const lead=one?lerp(2.15,-1.85,defense):defending?-1.35:3.5;
   const dx=clamp((X(active.x)-bx)*.19,-3.3,3.3),dz=clamp((Z(active.y)-bz)*.28,-2.7,2.7);
   const targetX=clamp(bx+dx+lead+clamp((b.vx||0)*.003,-2.4,2.4),X(bounds.l)+(one?1:3),X(bounds.r)-2);
   const targetZ=bz*(g.throwIn ? .53:portrait?.87:.65)+dz;
   const anchor=camera.userData.anchor||(camera.userData.anchor=new T.Vector2());
   const damp=cut?1:1-Math.exp(-dt*7.5);
   anchor.x=clamp(lerp(anchor.x,targetX,damp),bx-6.2,bx+6.2);
   anchor.y=clamp(lerp(anchor.y,targetZ,damp),bz-(portrait?4.7:8),bz+(portrait?4.7:8));
   const t=mode==='intro'?1-smooth(clamp(cine.t/cine.duration,0,1)):0;
   // Long passes can carry the focus far beyond the selected player.
   // Widen smoothly, and return to the tight dribbling view after the catch.
   const behind=bx-X(active.x),across=Math.abs(bz-Z(active.y));
   // The close duel view has less room behind the player, so it opens earlier.
   let extra=clamp(Math.max(one&&!portrait?(behind-2.5)/9:(behind-7)/19,(across-(portrait?7:12))/18),0,.68);
   // In 3+1 the attack stays in the picture although the camera is closer.
   if(!one&&!defending)for(const q of visualPlayers)if(q.team===0&&!q.gk&&q.x>b.x-60&&q.x<b.x+330)extra=clamp(Math.max(extra,(Math.abs(Z(q.y)-anchor.y)-(portrait?5.6:10.5))/16),0,.68);
   const pull=camera.userData.pull=cut?extra:lerp(camera.userData.pull??0,extra,1-Math.exp(-dt*5));
   // Low three-quarter duels. On a turnover raise the view and bring
   // our own goal into frame; the attack axis never flips under the stick.
   const focus=adjust('focus',!!g.juggle&&g.juggle.id===active.id||one&&active.actionT>0&&['orbit','switchback','flickfire','chop','hocus','reverse','heel','around','sombrero','wall','pop','scissors','vcut','double','scoop','rainbow','roulette','elastic','hook','nutmeg','trick','pull'].includes(active.action)?1:0,9);
   const air=adjust('air',b.delivery?.kind==='cross'&&b.delivery.remaining<34?1:0,7);
   const save=adjust('save',visualPlayers.some(p=>p.action==='dive'&&p.actionT>.28)?1:0,10);
   const restart=adjust('restart',g.throwIn?1:0,7);
   const dash=adjust('dash',active.sprinting&&mode==='play'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?1:0,6);
   const framing=adjust('passing',!one&&b.delivery?.kind==='pass'&&!reduced?1:0,6);
   // Shoulder to shoulder the lens comes closer and lower, as from the boards.
   const body=adjust('body',one&&!portrait&&!reduced&&(g.duel?.clinch||0)>.5?1:0,g.duel?.clinch>.5?2.6:4.5);
   const mult=(1+framing*.14+pull*.87+restart*(portrait?.48:.14)+.055*dash)*(1-focus*.15-air*.18-save*.21-body*.24);
   const back=one?lerp(portrait?14.8:14.4,portrait?17:17.2,defense):portrait?16.9:18.8;
   const elevation=one?lerp(portrait?10.3:7.1,portrait?15.5:12.4,defense):portrait?12.7:10.7;
   const shoulder=one?(portrait?1.3:3.35)*(1-defense)+focus*.75:(portrait?0:1.9)*(1-adjust('flank',defending?1:0,4))+air*(portrait?3:6)+save*(portrait?2.1:5);
   at.set(anchor.x,1.2+.65*t+air*.45,anchor.y);
   pos.set(anchor.x-lerp(back*mult,9,t),lerp(elevation*mult,3.8,t),anchor.y+t*5+shoulder);
   if(!reduced){
    pos.y+=framing*2.7-dash*1.05-body*1.15;
    const turn=adjust('turn',clamp(active.lean||0,-1,1),6);
    pos.z-=turn*(one?1.22:.84);
   }
   // A small lateral move when aiming separates the flight path from
   // the player's head. Keep stick axes stable and return after the kick.
   if(!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
    // A three-quarter view separates the rising ball from the head.
    // Follow the player's centre, not each alternating foot.
    const juggling=!!g.juggle&&g.juggle.id===active.id;
    if(juggling&&(!camera.userData.keepUp||camera.userData.keepUp<.005||cut)){
     camera.userData.keepSide=Z(active.y)>Z(bounds.b)-10?-1:1;
    }
    const angle=adjust('keepUp',juggling?1:0,juggling?8:11);
    if(angle>.005){
     const x=X(active.x),z=Z(active.y);
     at.lerp(new T.Vector3(x+1.32,1.52,z),angle);
     pos.lerp(new T.Vector3(x-4.1,portrait?7.3:6.7,z+(camera.userData.keepSide||1)*(portrait?9.8:12.4)),angle);
    }
    // Turn toward the receiver's flank only for the final part of the jump.
    // Once the ball leaves, keep the focus on the shot, then ease back.
    const overhead=['bicycle','plunge','volley'].includes(active.action)&&active.actionT>.28;
    const orbit=adjust('orbit',overhead&&Math.abs(bx-X(active.x))<5?1:0,overhead?9:5);
    if(orbit>.01){
     const x=lerp(X(active.x),bx,.55),z=lerp(Z(active.y),bz,.55);
     at.lerp(new T.Vector3(x,1.85,z),orbit);
     pos.lerp(new T.Vector3(x-(portrait?10.3:8.1),portrait?6.6:5.7,z+(portrait?8.7:11.5)),orbit);
    }
    // Look past the striking leg. Stay on that shoulder through
    // contact, including the first frame after the ball is released.
    const impact=active.actionT>0&&['shot','power'].includes(active.action)&&active.actionDuration-active.actionT<.07;
    const aimOffset=(portrait?5.4:6.5)*(g.strike?.id===active.id||impact?1:clamp((g.renderCharge||0)*3,0,1));
    const d=camera.userData.aim=cut?aimOffset:lerp(camera.userData.aim??0,aimOffset,1-Math.exp(-dt*9));
    pos.z-=d;pos.y+=d*.25;
   }
   wantFov=(portrait?55:one?44:42)+dash*2.7;
   // Ease out ahead of longer shots. The camera stays on the same side
   // of the pitch through contact and the subsequent net movement.
   if(!g.cfg.drill&&!reduced&&mode==='play'){
    const follow=adjust('shotFlight',b.delivery?.kind==='shot'||cine?.live?1:0,8);
    if(follow>.01){
     const dir=cine?.live?.dir||Math.sign(b.vx||1);
     const y=clamp((b.z||0)*scale*.54,0,2.4);
     const aim=clamp(bx+dir*1.4,X(bounds.l),X(bounds.r));
     at.x=lerp(at.x,aim,.68*follow);at.y+=y*follow;
     at.z=lerp(at.z,bz,.53*follow);
     pos.y+=follow*(1.71+.31*y);wantFov+=follow*2;
    }
   }
  }
  if(g.deadBall&&mode==='play'){
   const r=g.deadBall,dir=r.team?-1:1,side=b.y>309?1:-1;
   const xx=X(b.x),zz=Z(b.y);
   if(r.corner){
    at.set(xx-dir*3.1,1,zz-side*7);
    pos.set(xx-dir*6,portrait?17:14,zz+side*11);
   }else{
    at.set(xx+dir*6,1,zz-side*1.6);
    pos.set(xx-dir*13,portrait?14:12,zz+side*5.2);
   }
   wantFov=55;
  }
  if(!cine&&!reduced&&u>=0&&u<.55&&impact.heavy){
   const push=Math.sin(PI*u/.55);
   pos.lerp(at,.062*push);pos.z+=.14*push*impact.dy;
  }
  // Keep the thrower and both targets visible, even at the corners of
  // a narrow screen. Ease back to the normal camera during the flight.
  if(mode==='play'&&g.throwIn){
   const r=g.throwIn,thrower=visualPlayers.find(p=>p.id===r.id);
   const near=visualPlayers.find(p=>p.id===r.near),far=visualPlayers.find(p=>p.id===r.far);
   if(thrower&&near&&far){
    const x=.5*(X(Math.min(thrower.x,near.x,far.x))+X(Math.max(thrower.x,near.x,far.x)));
    const z=(Z(thrower.y)+Z(far.y))*.5;
    camera.userData.touchline={at:new T.Vector3(x,1.5,z),pos:new T.Vector3(x-14,21,z+r.side*16)};
    if(!g.chase)camera.userData.touchline.pos.set(x,23,z+16);
   }
  }
  const framing=camera.userData.touchline;
  let throwBlend=0;
  if(framing){
   throwBlend=mode!=='play'?0:g.throwIn?1:b.delivery?.thrown?1-smooth(clamp((g.elapsed-b.delivery.sent)/.52,0,1)):0;
   if(throwBlend>0){
    pos.lerp(framing.pos,throwBlend);at.lerp(framing.at,throwBlend);
    wantFov=lerp(wantFov,portrait?clamp(47/camera.aspect,53,78):54,throwBlend);
   }else camera.userData.touchline=null;
  }
  if(mode==='play'&&g.cfg.drill==='penalty'&&g.chase){
   // A fixed spot view keeps the picked goal point stable during run-up.
   const x=X(685);
   const fit=Math.max(1,.73/camera.aspect);
   at.set(x+4.5,1.05,-.56);
   pos.set(x-6.65*fit,portrait?6.6:6.12,.4);
   wantFov=portrait?clamp(28/camera.aspect,43,54):43;
  }else if(mode==='play'&&g.cfg.drill==='tricks'){
   const hero=visualPlayers[0],x=X(hero.x),z=Z(hero.y);
   const fit=Math.max(1,.70/camera.aspect);
   at.set(x+.66,portrait?1.95:1.75,z);
   pos.set(x-4.9*fit,4.35,z+7.9*fit);
   wantFov=portrait?47:42;
  }else if(mode==='play'&&!g.cfg.drill&&g.chase&&!reduced&&!g.deadBall&&!g.throwIn){
   const hero=visualPlayers.find(p=>p.id===g.active);
   const focus=hero&&b.owner===hero.id&&hero.actionT>0&&footSkills.has(hero.action);
   if(focus&&!camera.userData.showSkill){
    camera.userData.skillSide=hero.y>bounds.b-210?-1:1;
   }
   const zoom=camera.userData.showSkill=cut?(focus?.65:0):lerp(camera.userData.showSkill||0,focus?1:0,1-Math.exp(-dt*(focus?9:6)));
   if(zoom>.003&&hero){
    const x=X(hero.x),z=Z(hero.y);
    const k=zoom*(portrait?.72:.57);
    at.lerp(new T.Vector3(x+1.6,1.53,z),k);
    pos.lerp(new T.Vector3(x-7,6.6,z+(camera.userData.skillSide||1)*8.6),k);
   }else camera.userData.showSkill=0;
  }
  if(mode==='intro'&&cine.walk){
   // Low from the centre circle, then up and back behind our own team.
   const u=cine.t,k=1-smooth(clamp((u-2.15)/1.25,0,1)),in_=smooth(clamp(u/1.9,0,1)),wide=portrait?1.5:1;
   pos.lerp(new T.Vector3(lerp(-7,-2.2,in_)*wide,lerp(3.4,4.3,in_)*wide,lerp(7,11.5,in_)*wide),k);
   at.lerp(new T.Vector3(portrait?0:-1.7,portrait?1.5:.75,lerp(-5.5,-.6,in_)),k);wantFov=lerp(wantFov,portrait?50:40,k);
  }else if(mode==='intro'&&g.cfg.rival==null&&!reduced){
   const k=1-smooth(clamp(cine.t/cine.duration,0,1));
   pos.lerp(new T.Vector3(-12,6.9,10),k);at.lerp(new T.Vector3(0,1,0),k);
  }
  if(mode==='intro'&&g.cfg.rival!=null&&!reduced){
   const r=visualPlayers.find(q=>q.id===10);
   if(r){
    const u=clamp(cine.t/cine.duration,0,1),k=1-smooth(clamp((u-.49)/.51,0,1));
    const x=X(r.x),z=Z(r.y);
    pos.lerp(new T.Vector3(x-7.9+u*1.65,2.16+u*.44,z-2.8+u*6.9),k);
    at.lerp(new T.Vector3(x,1.24,z),k);wantFov=lerp(wantFov,39,k);
   }
  }
  if(mode==='chance'){
   // Straight into the face of the shooter, slowly closing in.
   const p=visualPlayers.find(q=>q.id===g.out.look.id);
   if(p){
    const k=smooth(clamp(1-g.out.look.left/1.05,0,1)),size=p.look?.type==='Kind'?.82:1;
    const x=X(p.x),z=Z(p.y),lens=CLOSE*1.38,away=lerp(portrait?7.2:6.3,portrait?6.2:5.4,k)*lens;
    at.set(x,1.74*size*CLOSE,z);
    pos.set(x+p.dx*away-p.dy*1.5*lens,(1.6+.5*k)*CLOSE,z+p.dy*away+p.dx*1.5*lens);
    wantFov=portrait?34:27;
   }
  }
  // Two players share the picture: keep both and the ball in it, as close as that allows.
  // That includes tablets, whose screens are less wide than a phone on its side.
  const pair=mode==='play'&&!!g.cfg.versus&&camera.aspect>.7;
  if(pair){
   const near=[...visualPlayers.filter(p=>!p.gk),b],xs=near.map(p=>X(p.x)),zs=near.map(p=>Z(p.y));
   const wide=Math.max(...xs)-Math.min(...xs),deep=Math.max(...zs)-Math.min(...zs),want=clamp(Math.max((wide/2+4.5)/(.70*camera.aspect/2),(deep*.34+3)/.2),17,58);
   const d=camera.userData.pair=cut||!camera.userData.pair?want:lerp(camera.userData.pair,want,1-Math.exp(-3*dt));
   // Target and camera glide together. The view never swings sideways, and the
   // ball jumping from one foot to the other does not tug at the picture.
   const mx=(Math.max(...xs)+Math.min(...xs))/2,mz=(Math.max(...zs)+Math.min(...zs))/2,m=camera.userData.middle;
   const q=cut||!m?camera.userData.middle={x:mx,z:mz,vx:0,vz:0}:m;
   for(const [k,to] of [['x',mx],['z',mz]]){const w=5,v='v'+k,e=Math.exp(-w*dt),o=q[k]-to,c=q[v]+w*o;q[k]=to+(o+c*dt)*e;q[v]=(q[v]-w*c*dt)*e}
   at.set(q.x,0,q.z+d*.05);
   pos.set(at.x,d*.60,at.z+d*.80);wantFov=42;
  }
  const blend=cut||pair||g.gallery||throwBlend||portrait||g.chase?1:1-Math.exp(-(celebrating?13:replay?12:7)*dt);
  camera.position.lerp(pos,blend);camera.lookAt(at);camera.updateMatrixWorld();
  if(mode==='play'&&!pair&&!portrait&&!g.chase&&!g.deadBall&&!throwBlend){
   let extent=1;camera.fov=42;camera.updateProjectionMatrix();
   for(const x of [bounds.l-30,bounds.r+30])for(const y of [bounds.t,bounds.b]){const v=new T.Vector3(X(x),0,Z(y)).project(camera);extent=Math.max(extent,Math.abs(v.x)*1.035,Math.abs(v.y)*1.035)}
   wantFov=clamp(2*Math.atan(Math.tan(42*PI/360)*extent)*180/PI,42,85);
  }
  if(mode==='play'&&g.chase&&beat?.kind==='turbo'&&!g.out&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
   const k=clamp((g.elapsed-beat.at)/.30,0,1);
   wantFov+=3.8*Math.sin(PI*Math.sqrt(k));
  }
  if(mode==='play'&&!reduced&&g.recoil&&!g.out&&!cine){
   const t=clamp((g.elapsed-g.recoil.at)/.15,0,1);
   const kick=g.recoil.force*Math.sin(PI*t)*(1-t);
   wantFov+=2.6*kick;
   camera.rotateX(.009*kick*Math.cos(2*PI*t));
  }
  // A full portrait screen is much taller than the picture was framed for.
  // Widen for the height, and lift the centre above the thumbs.
  const tall=clamp(.81/camera.aspect,1,1.9);
  camera.fov=tall>1.08?2*Math.atan(Math.tan(wantFov*PI/360)*(1+(tall-1)*(mode==='play'||mode==='intro'?.72:.95)))*180/PI:wantFov;
  if(tall>1.08)camera.setViewOffset(w,h,0,Math.round(h*.075),w,h);else if(camera.view?.enabled)camera.clearViewOffset();
  camera.updateProjectionMatrix();
  // Every player in view counts, plus the ball and the middle of the picture.
  clearView([at,ball.position,...visualPlayers.map(p=>new T.Vector3(X(p.x),1,Z(p.y)))]);
  present(cut,resized);return true;
 }catch(e){console.warn('Render fallback:',e.message);window.Diag?.note?.('Grafik ausgefallen: '+e.message,String(e.stack).match(/[\w-]+\.js:\d+/)?.[0]||'Stufe '+level);ready=false;container.classList.remove('ready');return false}
}
function end(){current=null;revivals=0;clearTimeout(revival);if(container)container.classList.remove('ready');ready=false;disposeWorld()}
// Project onto the same pitch rectangle as the live camera.
// The title card has its own small renderer. Match actors are re-used here
// without ticking match physics, audio, the career or the tutorial clock.
let stage=null,stageFrame=0;
// Title backdrop from Blender (grafik/stage.py). The chalk circle sits at 75.5 % of
// its width, exactly below the juggler. Until it is decoded the painted poster stays.
const posters={};
function startPicture(duel,aspect){
 const key=duel?'duel':'team',src=window.KiezPictures?.['start-'+key];if(!src||lean())return null;
 if(!posters[key]){const im=posters[key]=new Image();im.onload=()=>{if(stage)stage.w=0};im.src=src}
 const im=posters[key];if(!im.complete||!im.naturalWidth)return null;
 const c=document.createElement('canvas'),h=c.height=640,w=c.width=Math.round(h*aspect),ctx=c.getContext('2d'),k=Math.max(1,w/im.naturalWidth);
 const ww=Math.min(im.naturalWidth,w),left=clamp(im.naturalWidth*.755-ww*.755,0,im.naturalWidth-ww);
 ctx.drawImage(im,left,im.naturalHeight*(1-1/k),ww,im.naturalHeight/k,0,0,w,h);
 const shade=ctx.createLinearGradient(0,0,w,0);
 shade.addColorStop(0,'#06172ef5');shade.addColorStop(.3,'#081833c8');shade.addColorStop(.58,'#07193800');
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;return tex;
}
function streetPoster(duel,aspect){
 const ready=startPicture(duel,aspect);if(ready)return ready;
 const c=document.createElement('canvas'),h=c.height=640,w=c.width=Math.round(h*aspect);
 const ctx=c.getContext('2d');
 let n=329;const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 const sky=ctx.createLinearGradient(0,0,0,418);
 sky.addColorStop(0,duel?'#471d70':'#0a5987');sky.addColorStop(.46,duel?'#e3426a':'#0dbec6');
 sky.addColorStop(.76,duel?'#fc8452':'#ffb355');sky.addColorStop(1,'#ffdea2');
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 function disc(x,y,r,col){ctx.beginPath();ctx.fillStyle=col;ctx.arc(x,y,r,0,PI*2);ctx.fill()}
 function stroke(x,y,xx,yy,col,size){ctx.strokeStyle=col;ctx.lineWidth=size;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke()}
 const sx=w*.78,sy=249;
 for(let i=0;i<34;i++){
  const a=PI*i/17,b=a+.016+rand()*.07;
  ctx.fillStyle=i%2?'#fff5b11c':'#10184422';ctx.beginPath();ctx.moveTo(sx,sy);
  ctx.lineTo(sx+w*Math.cos(a),sy+w*Math.sin(a));ctx.lineTo(sx+w*Math.cos(b),sy+w*Math.sin(b));ctx.fill();
 }
 disc(sx,sy,183,'#ffaf4480');disc(sx,sy,169,'#ffce4d');disc(sx,sy,150,'#fff0a3');
 for(let i=0;i<55;i++){
  const x=rand()*w,y=rand()*328;
  stroke(x,y,x+15+rand()*140,y-rand()*12,'#fff2cd8a',1+rand()*6);
 }
 for(let row=0;row<2;row++){
  const color=row?'#16203a':'#5b425d';
  for(let x=-15;x<w;){
   const width=26+rand()*94,top=270+row*58-rand()*92;
   ctx.fillStyle=color;ctx.fillRect(x,top,width,418-top);
   ctx.fillRect(x+5,top-12,width*.41,17);
   if(rand()<.4)stroke(x+25,top,x+25,top-51,color,5);
   for(let j=x+9;j<x+width-9;j+=19)for(let y=top+17;y<382;y+=31){
    ctx.fillStyle=rand()<.33?'#ffbf6c':'#334667';ctx.fillRect(j,y,8,14);
   }
   x+=width+1;
  }
 }
 for(const x of [w*.5,w*.96]){
  stroke(x,382,x-14,125,'#0e1831',10);
  ctx.fillStyle='#101930';ctx.fillRect(x-53,89,80,40);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)disc(x-42+i*19,100+j*17,6,'#fff6b8');
 }
 ctx.fillStyle=duel?'#61304b':'#245069';ctx.fillRect(0,395,w,h-395);
 ctx.fillStyle='#0a1e35';ctx.fillRect(0,354,w,41);
 for(let i=0;i<w+250;i+=135){
  stroke(i,393,i+51,356,i%2?'#00cccc':'#ff8545',21);
  stroke(i+42,393,i+91,356,'#ffe7b0',9);
 }
 for(let i=-150;i<w+180;i+=27){
  stroke(i,354,i+111,254,'#19294594',2);stroke(i,354,i-111,254,'#19294594',2);
 }
 stroke(0,254,w,254,'#111930',6);
 for(let i=0;i<=w;i+=140)stroke(i,254,i,354,'#111930',6);
 // Baked once at poster resolution. The chalk follows the projection of
 // the centre circle, with worn edges and footprints through the dust.
 const clay=ctx.createLinearGradient(0,395,0,h);
 clay.addColorStop(0,'#9b3c2c');clay.addColorStop(.24,'#e27740');
 clay.addColorStop(.65,'#d45931');clay.addColorStop(1,'#8e2d27');
 ctx.fillStyle=clay;ctx.fillRect(0,395,w,h-395);
 for(let i=0;i<235;i++){
  const x=rand()*w,y=397+rand()*243;
  stroke(x,y,x+14+rand()*138,y-rand()*11,i%2?'#75212731':'#ffb35433',1+rand()*9);
 }
 const cx=w*.755;
 function chalk(x,y,rx,ry,lineWidth){
  ctx.strokeStyle='#ffedbd';ctx.lineWidth=lineWidth;ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,2*PI);ctx.stroke();
 }
 stroke(0,436,w,436,'#ffe9b5',4);
 chalk(cx,555,337,66,8);chalk(cx,555,17,3,4);
 stroke(cx+218,437,cx-255,640,'#ffecbd',6);
 for(let i=0;i<Math.floor(w*5);i++){
  const x=rand()*w,y=396+rand()*244,k=(y-390)/250;
  ctx.fillStyle=['#641a267f','#ffca838c','#ee6636ae','#7b23345e'][i%4];
  ctx.fillRect(x,y,1+rand()*5*k,.7+rand()*2.9*k);
 }
 for(let i=0;i<170;i++){
  const x=cx+(rand()-.5)*274,y=535+rand()*46;
  stroke(x,y,x+rand()*38,y+rand()*4,i%2?'#7923324a':'#ffc6794a',1+rand()*3);
 }
 const shade=ctx.createLinearGradient(0,0,w,0);
 shade.addColorStop(0,'#06172eff');shade.addColorStop(.33,'#081833ef');shade.addColorStop(.63,'#07193800');
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=10)for(let x=y%20?5:0;x<w;x+=10)disc(x,y,x<w*.5?2.45:1.55,x<w*.5?'#5ef2f232':'#1520353d');
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;return tex;
}
// Orthographic neighbourhood, sharing the title renderer and controls.
// The walkable court lies on y=0, so pointer and keyboard share a target.
let district=null;
function leaveDistrict(){
 window.StreetWalk?.close();
 const h=district;if(!h)return;
 district=null;cancelAnimationFrame(h.frame);
 disposeObject(h.world);
 stage.el.appendChild(stage.gpu.domElement);
 stage.w=0;
}
function districtWalk(x,z,arrive){
 if(!district){arrive?.();return}
 if(district.course&&district.course.start==null)district.course.start=performance.now();
 district.goal={x:clamp(x,-5.7,5.7),z:clamp(z,-7.3,7.3),arrive};
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)districtTick(performance.now());
}
const route27=[[-3.65,3.8],[3.3,1.8],[-1.85,-1.45],[3.2,-4.27],[-3.75,-4.3],[0,0]];
function districtCourse(progress){
 const h=district;
 if(!h)return;
 h.goal=null;h.actor.group.position.set(0,0,0);
 h.course={start:null,index:0,progress};
 progress(0,0,false);
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)districtTick(performance.now());
}
// Shots use ground coordinates from the same orthographic projection as walking.
// Lead the ring by the travel time of the ball. A miss still plays out.
function districtTargets(progress){
 const h=district;
 if(!h||h.course||h.range)return;
 h.goal=null;h.yaw=PI;h.actor.group.position.set(0,0,3.8);
 h.range={clock:0,round:0,hits:0,shot:null,progress};
 h.beacon.visible=true;progress(0,0,false);
 if(reducedDistrict())districtTick(performance.now());
}
function reducedDistrict(){return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches}
function aimDistrict(h,x,z){
 const r=h.range;
 if(!r||r.shot)return;
 r.shot={t:0,x:clamp(x,-5.7,5.7),z:clamp(z,-6,5)};
 if(reducedDistrict())districtTick(performance.now());
}
function playRange(h,dt){
 const r=h.range,s=r.shot,quiet=reducedDistrict();
 r.clock+=quiet?0:dt;
 const x=Math.sin(r.clock*(.84+.08*r.round)+r.round*1.73)*3.65,z=-3.9+(r.round%3)*1.53;
 h.beacon.position.set(x,.07,z);h.beacon.scale.setScalar(1.02);
 h.actor.group.rotation.y=s?Math.atan2(s.x,s.z-3.8):PI;
 const pose=basePose(0,0,r.clock,{},h.actor,0);
 if(!s){h.ball.position.set(0,.19,3.16);applyPose(h.actor,pose);return}
 s.t+=quiet?1.35:dt;
 const k=clamp((s.t-.13)/.37,0,1),back=smooth(clamp((s.t-.67)/.47,0,1)),a=k*(1-back);
 const hit=s.t>=.5;
 applyPose(h.actor,keyPose(pose,s.t<.13?'passSet':'shot',s.t<.13?s.t/.13:k));
 h.ball.position.set(s.x*a,.19+2.6*k*(1-k)+back*(1-back),3.16+(s.z-3.16)*a);
 h.ball.rotation.x-=dt*12;
 if(hit&&!s.checked){
  s.checked=true;s.good=Math.hypot(s.x-x,s.z-z)<1.02;
  if(s.good)r.hits++;
  window.SFX?.play(s.good?'link':'wall');
  r.progress(r.hits,r.round+1,false);
 }
 if(hit)h.beacon.scale.setScalar(s.good?1.27:.66);
 if(s.t>=1.15){
  r.shot=null;r.round++;
  if(r.round===5){h.range=null;h.beacon.visible=false;r.progress(r.hits,5,true)}
  else if(quiet)playRange(h,0);
 }
}

function districtTick(now){
 const h=district;if(!h)return;
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 if(!reduce)h.frame=requestAnimationFrame(districtTick);
 if(document.hidden||now-h.last<33&&!reduce)return;
 const dt=reduce?2:clamp((now-h.last)/1000,0,.065),t=reduce?0:now/1000;h.last=now;
 const {actor,world,eye,pitch,ball,marker}=h;
 const w=pitch.clientWidth,b=pitch.clientHeight;
 if(h.w!==w||h.h!==b){stage.gpu.setSize(w,b,false);h.w=w;h.h=b}
 const p=actor.group.position;
 let moving=0;
 if(h.goal){
  const goal=h.goal,dx=goal.x-p.x,dz=goal.z-p.z,dist=Math.hypot(dx,dz),step=dt*10;
  if(dist<step+.02){
   p.set(goal.x,0,goal.z);h.goal=null;
   if(goal.arrive){goal.arrive();return}
  }else{
   p.x+=dx*step/dist;p.z+=dz*step/dist;
   h.yaw=Math.atan2(dx,dz);h.stride+=step*2.7;moving=1;
  }
 }
 marker.visible=!!h.goal;
 if(h.goal)marker.position.set(h.goal.x,.062,h.goal.z);
 actor.group.rotation.y=swingAngle(actor.group.rotation.y,h.yaw,Math.min(1,dt*19));
 applyPose(actor,basePose(moving*.9,h.stride,t,{},actor,0));
 ball.position.set(p.x+.67*Math.sin(h.yaw+.42),.19+.13*moving*Math.abs(Math.sin(h.stride)),p.z+.67*Math.cos(h.yaw+.42));
 ball.rotation.x=h.stride;
 h.friend.group.position.x=4.5*Math.sin(t*.51);
 h.friend.group.rotation.y=Math.sign(Math.cos(t*.51))*PI*.5;
 applyPose(h.friend,basePose(.62,t*5,t,{},h.friend,0));
 for(const tree of h.trees)tree.rotation.z=.034*Math.sin(t*1.55+tree.position.z);
 const test=h.course||h.range;
 const v=(t*.84)%2,u=v>1?2-v:v;
 const hide=test||h.talk;
 h.play.visible=h.keep.visible=h.token.visible=actor.group.visible=ball.visible=h.friend.group.visible=!h.talk;
 if(test)h.play.visible=h.keep.visible=h.token.visible=false;
 h.quest.visible=h.wants&&!hide;h.quest.position.y=1.98+.09*Math.sin(t*3.4);h.quest.rotation.y=.5*Math.sin(t*2);
 h.group.forEach((a,i)=>{
  a.group.visible=!hide;if(hide)return;
  const age=i===2?t*1.52%1:(v+i)%2;
  let pose=basePose(.08,t*3,t,{},a,0);
  if(i===2){
   pose=keyPose(pose,'juggle',age);
   h.keep.position.set(.13,.25+4*age*(1-age)*1.01,-2.61);h.keep.rotation.x=t*3;
  }else if(age<.48)pose=keyPose(pose,'pass',age/.48);
  else if(age>1.49){
   pose.rax=-.88;pose.raz=-.8;pose.rey=-.76+.2*Math.sin(t*7);
   pose.tw+=.3;
  }
  applyPose(a,pose);
 });
 h.token.rotation.y=t*2;h.token.position.y=.66+.09*Math.sin(t*3);
 h.play.position.set((u-.5)*4.54,.15+.17*4*u*(1-u),2.56);
 h.play.rotation.z=t*6;
 if(h.range){playRange(h,dt);stage.gpu.render(world,eye);return}
 if(test){
  const [x,z]=route27[test.index];
  if(Math.hypot(p.x-x,p.z-z)<.96){
   test.index++;
   const done=test.index===route27.length;
   if(done){h.course=null;h.goal=null}
   test.progress(test.index,Math.max(.01,(now-test.start)/1000),done);
  }
 }
 h.beacon.visible=!!h.course;
 if(h.talk){playTalk(h,dt,t,w,b);stage.gpu.render(world,h.talk.lens);return}
 if(h.course){
  const [x,z]=route27[h.course.index];
  h.beacon.position.set(x,.065,z);
  h.beacon.scale.setScalar(1+.07*Math.sin(t*5));
 }
 stage.gpu.render(world,eye);
}
// Dialogue: a close camera on the court. The first look is the player, the
// others stand opposite. Whoever speaks is in the picture and moves the hands.
function districtScene(looks){
 const h=district;if(!h)return;
 if(h.talk){for(const a of h.talk.cast){a.group.removeFromParent();disposeObject(a.group)}h.talk=null}
 if(!looks)return;
 h.goal=null;
 const n=looks.length-1,cast=looks.map((look,i)=>{
  const a=character({id:60+i,team:i?1:0,i,look:{...look}},h.world);
  a.group.scale.multiplyScalar(.66);a.ring.visible=a.marker.visible=false;a.cast.visible=true;
  // The captain of the other side keeps a distance.
  const spot=!i?[-1.05,-2.2]:n===1?[1.05,-2.5]:[[.1,-3.15],[1.15,-3.05],[2.1,-2.5],[3.5,-1.3]][i-1];
  a.group.position.set(spot[0],0,spot[1]);return a;
 });
 h.talk={cast,who:0,speaking:false,lens:new T.PerspectiveCamera(34,.83,.1,60),from:null};
}
function districtSpeak(i){
 const k=district?.talk;if(!k)return;
 if(i==null)k.speaking=false;else{k.who=i;k.speaking=true}
 if(reducedDistrict())districtTick(performance.now());
}
function playTalk(h,dt,t,w,b){
 const k=h.talk,speaker=k.cast[k.who]||k.cast[0],s=speaker.group.position;
 // The player looks at the last other speaker and the others at whoever talks.
 if(k.who)k.other=k.who;
 k.cast.forEach((a,i)=>{
  const p=a.group.position,at=i===k.who?k.cast[i?0:k.other||1].group.position:s;
  // Three quarters towards the lens, so that nobody shows only a profile.
  const yaw=Math.atan2(at.x-p.x,at.z-p.z+(i===k.who?1.5:1.1));
  a.group.rotation.y=k.from?swingAngle(a.group.rotation.y,yaw,Math.min(1,dt*7)):yaw;
  const v=basePose(0,0,t+i*1.7,{},a,0);
  if(i===k.who&&k.speaking){
   const beat=Math.sin(t*5.1),slow=Math.sin(t*2.3);
   v.rax=-.55-.28*beat;v.rey=-1.05+.22*slow;v.raz=-.34-.12*slow;v.lax=-.28+.16*slow;v.ley=-.8;v.laz=.26;
   v.tw=(v.tw||0)+.09*slow;v.bx=(v.bx||0)+.035*beat;
  }
  applyPose(a,v);
 });
 const side=s.x<0?-1:1,to=new T.Vector3(s.x-side*.72,1.66,s.z+4.75),look=new T.Vector3(s.x-side*.12,1.02,s.z);
 const ease=k.from?Math.min(1,dt*5.5):1;
 k.from=k.from||to.clone();k.look=k.look||look.clone();
 k.from.lerp(to,ease);k.look.lerp(look,ease);
 k.lens.aspect=w/Math.max(1,b);k.lens.position.copy(k.from);k.lens.position.x+=.05*Math.sin(t*.7);k.lens.updateProjectionMatrix();k.lens.lookAt(k.look);
}
function visitDistrict(el,look,zone=0,meet=null,locals=[],home=null,quest=false,club=null,tap=null){
 if(!stage||!T)return false;
 stopStage();leaveDistrict();
 const world=new T.Scene(),eye=new T.OrthographicCamera(-7,7,8.4,-8.4,.1,65);
 eye.position.set(0,24,18);eye.lookAt(0,0,0);
 const actor=character({id:0,team:0,i:0,look},world);
 const friend=character({id:10,team:1,i:1,look:{}},world);
 friend.group.position.z=-7.45;
 for(const a of [actor,friend]){
  a.group.scale.multiplyScalar(a===actor?.66:.43);a.ring.visible=a.marker.visible=false;
  a.cast.visible=true;
 }
 const ink=mat(0x10213d),ivory=mat(0xffedbe),lime=mat(0xe4f84b),orange=mat(0xff6941),mint=mat(0x45ebc6);
 const ball=matchBall(world);ball.scale.setScalar(.52);
 const marker=mesh(new T.RingGeometry(.39,.45,24),new T.MeshBasicMaterial({color:0xeefe64}),0,0,0,world);
 marker.rotation.x=-PI/2;
 const trees=[];
 world.background=new T.Color([0x38435c,0x163146,0x28173d][zone]);
 world.add(new T.HemisphereLight(0xfff0cc,0xa593ee,1.56));
 const sun=new T.DirectionalLight(0xffdaae,2.1);sun.position.set(-7,12,8);world.add(sun);
 const block=(w,h,d,m,x,y,z)=>box(w,h,d,m,x,y,z,world);
 block(20,.09,25,mat([0x544354,0x263e50,0x1d2541][zone]),0,-.17,0);
 block(13,.13,15.2,mat(0xeda66d),0,-.08,0);
 block(11.9,.04,13.7,mat([0xb85430,0x247669,0x4c4271][zone]),0,-.02,0);
 // A painted five-a-side court, goals, nets and a crossing to the kiosks.
 for(let i=0;i<6;i++)block(.46,.018,1.45,ivory,i*.76-1.9,-.092,8.48);
 const shade=mat([0xa34429,0x296961,0x433567][zone]);
 for(let i=0;i<4;i++)block(10.34,.009,1.47,shade,0,.001,i*2.96-5.19);
 for(const side of [-1,1]){
  const z=5.9*side;
  for(const u of [-1,1]){
   block(.09,1.35,.09,ivory,u*1.35,.675,z);
   line([u*1.35,1.35,z],[u*1.35,.04,z+side*.65],ink,world);
   block(.05,.024,1.58,ivory,2.4*u,.006,z-side*.79);
  }
  block(2.79,.09,.09,ivory,0,1.35,z);
  block(4.85,.024,.051,ivory,0,.006,z-side*1.58);
  const net=mesh(new T.PlaneGeometry(2.7,1.46,10,5),new T.MeshBasicMaterial({wireframe:true,color:0xf9edd4,transparent:true,opacity:.38,side:T.DoubleSide}),0,.68,z+side*.31,world);
  net.rotation.x=-side*.43;
 }

 for(const sign of [-1,1]){
  block(.065,.02,11.9,ivory,sign*5.2,.005,0);
  block(10.4,.02,.065,ivory,0,.005,sign*5.95);
  for(let i=0;i<5;i++){
   // Room for the trains in front and for the club house behind the goal.
   if(i===2&&(sign===1||zone===0))continue;
   const height=1.6+i%3*.45;
   const x=(i-2)*3.1;
   block(3,height,2.9,[orange,mint,ivory][i%3],x,height/2,sign*11.05);
   block(3.1,.16,3,ink,x,height,sign*11.05);
   for(const j of [-1,0,1])block(.52,.7,.08,ink,x+j*.81,height-.57,sign*9.58);
  }
  for(const z of [-8,-2.4,2.4,8])trees.push(window.Street3D.prop('baum_b',world,6.53*sign,0,z,1.12,z));
  for(let i=-5;i<6;i++)block(.6,.015,.08,ivory,i*1.42,-.104,sign*8.46);
  const x=sign*4.05;
  block(2.85,1.42,1.24,ink,x,.71,-6.8);
  block(2.98,.14,1.42,zone===2?mat(0xff5dca):sign===1?orange:mint,x,1.5,-6.8);
  for(let j=-2;j<=2;j++)block(.49,.80,.08,j%2?ivory:sign===1?orange:mint,x+j*.53,.75,-6.14);
  for(const z of [-.68,0,.68])cyl(.019,.22,.59,sign===1?mint:orange,sign*5,.3,z,world);
  window.Street3D.prop('requisiten/Bank',world,x,0,6.46,1.23,Math.PI);
 }
 block(10.4,.02,.065,ivory,0,.007,0);
 mesh(new T.RingGeometry(1.95,2.02,48),ivory,0,.024,0,world).rotation.x=-PI/2;
 // Courtside awnings and brick piers keep each district recognisable
 // even on the close, portrait map. Keep the centre clear for challenges.
 const local=mat([0xff773f,0x23dad7,0xf26acd][zone]);
 for(const sign of [-1,1]){
  const x=sign*5.96;
  block(.21,.32,11,ink,x,.18,0);block(.22,.049,11,local,x,.36,0);
  for(const z of [-4.7,-1.7,1.7,4.7]){
   block(.27,.96,.28,local,x,.48,z);
   block(.30,.11,.31,ivory,x,1,z);
  }
  for(const z of [-6.25,5.75]){
   const w=2.35,h=z>0?1.06:1.55;
   block(w,h,.81,ink,sign*4.65,h/2,z);
   for(let i=0;i<6;i++)block(.39,.11,.74,i%2?ivory:local,sign*4.65+(i-2.5)*.39,h,z+.39).rotation.x=.26;
   block(1.86,.46,.05,mint,sign*4.65,h*.5,z+.43);
  }
  if(zone===1)for(let k=0;k<4;k++){
   block(.9,.6,1.5,k%2?mint:orange,sign*6.67,.31,1.9*k-3);
   block(.91,.03,1.53,ink,sign*6.67,.67,1.9*k-3);
  }
  if(zone===2)for(let k=0;k<4;k++)
   block(.11,.065,2.1,new T.MeshBasicMaterial({color:k%2?0x32fcff:0xff56de}),sign*5.43,.04,k*2.7-4);
 }
 if(home?.works.includes(0))world.traverse(o=>{
  if(o.material?.wireframe){o.material.color.set(home.color);o.material.opacity=.88}
 });
 homeCourt(world,home,5.35,6.52,true);
 if(zone===0)clubHouse(world,home?.house||0,home?.color||'#d4fc61',0,-9.35,1.2);
 metroStop(world,[0xff944a,0x5dece1,0xec8aff][zone],0,8.9);
 // A bicycle leans against the courtside rail.
 for(const x of [-.56,.56])mesh(new T.TorusGeometry(.41,.049,5,20),ink,x,.44,6.77,world);
 for(const [a,b] of [[[-.56,.44],[.08,.44]],[[.08,.44],[-.11,1.03]],[[-.56,.44],[-.11,1.03]],[[.08,.44],[.46,1.01]],[[.46,1.01],[.56,.44]],[[-.11,1.03],[.46,1.01]]])line([...a,6.77],[...b,6.77],lime,world);
 el.appendChild(stage.gpu.domElement);
 const beacon=new T.Group();world.add(beacon);beacon.visible=false;beacon.name='district-target';
 for(const [a,b,color] of [[.62,.79,0xfffc78],[.79,.92,0x151f36],[.92,1,0x56ffcf]]){
  mesh(new T.RingGeometry(a,b,32),new T.MeshBasicMaterial({color}),0,0,0,beacon).rotation.x=-PI/2;
 }
 // Two friends pass across the court. The champion keeps a second ball in the air.
 const group=[[-2.8,2.52],[2.8,2.52],[0,-3.18]].map(([x,z],i)=>{
  const a=character({id:40+i,team:1,i:i+1,look:locals[i]||{}},world);
  a.group.name='neighbour-'+i;a.group.position.set(x,0,z);a.group.scale.multiplyScalar(.47);
  a.group.rotation.y=i===2?.18:i?-PI/2:PI/2;
  a.ring.material.color.setHex(i===2?0xffbe38:0x50ffe0);a.ring.scale.setScalar(1.34);
  a.cast.visible=true;a.marker.visible=i===2;return a;
 });
 const play=matchBall(world),keep=matchBall(world);
 play.scale.setScalar(.42);keep.scale.setScalar(.43);
 const token=mesh(new T.OctahedronGeometry(.22),new T.MeshStandardMaterial({color:0xffe041,emissive:0x994100}),.35,.67,6.76,world);
 // The golden exclamation mark: this legend has something to tell.
 const sign=new T.Group(),bright=new T.MeshBasicMaterial({color:0xffd52e}),edge=new T.MeshBasicMaterial({color:0x14223a});
 sign.position.set(0,0,-3.18);world.add(sign);sign.name='quest-mark';
 for(const [m,f,z] of [[edge,1.5,-.05],[bright,1,.03]]){box(.17*f,.46+.09*(f-1)*2,.1,m,0,.36,z,sign);box(.17*f,.16*f,.1,m,0,0,z,sign)}
 sign.scale.setScalar(1.25);sign.rotation.order='YXZ';
 district={quest:sign,wants:quest,talk:null,group,play,keep,token,world,actor,friend,ball,marker,trees,eye,beacon,pitch:el,last:0,yaw:.26,stride:0};
 el.onpointerdown=e=>{
  const r=el.getBoundingClientRect();
  const x=14*((e.clientX-r.left)/r.width-.5),z=21*((e.clientY-r.top)/r.height-.5);
  if(district?.talk){tap?.();return}
  if(district?.range){aimDistrict(district,x,z);return}
  if(club&&zone===0&&!district?.course&&Math.abs(x)<2.4&&z<-7.7){districtWalk(0,-5.4,club);return}
  if(meet&&!district?.course){
   const i=group.findIndex(a=>Math.hypot(x-a.group.position.x,z-a.group.position.z+.62)<1.17);
   if(i>=0){
    const p=group[i].group.position;
    districtWalk(p.x,p.z+1.02,()=>meet([0,1,6][i]));return;
   }
   if(Math.hypot(x-.35,z-6.28)<.95){districtWalk(.35,6.14,()=>meet(-1));return}
  }
  districtWalk(x,z);
 };
 el.onkeydown=e=>{
  if(!district||district.range)return;
  if(district.talk){if(e.key==='Enter'||e.key===' '){e.preventDefault();tap?.()}return}
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!dir)return;
  e.preventDefault();
  const p=district.goal||actor.group.position;
  districtWalk(p.x+dir[0]*1.3,p.z+dir[1]*1.3);
 };
 districtTick(performance.now());return true;
}
function stopStage(){
 leaveDistrict();
 if(stageFrame)cancelAnimationFrame(stageFrame);stageFrame=0;
 if(stage){stage.active=false;stage.stamp=null;stage.queued=false}
}
// One complete swing goes from the left instep to the right. Mirror every
// other beat, including balance, shoulders and the supporting knee.
function titlePose(actor,side,u){
 const a=side?1:-1,k=PI*u;
 const lead=Math.cos(k),lift=Math.sin(k);
 const v=basePose(0,0,0,{},actor,0);
 v.by=0;v.sway=-.055*a*lead;v.tw=-.21*a*lead;v.roll=.085*a*lead;
 v.bx=-.105+.14*lift;v.spread=.104;
 v.ley=-.65+.27*a*lead;v.rey=-.65-.27*a*lead;
 v.laz=.79+.17*a*lead-.25*lift;v.raz=-.79+.17*a*lead+.25*lift;
 v.lax=-.16-.37*a*lead;v.rax=-.16+.37*a*lead;
 const up=Math.exp(-((u-.105)**2)*28),wind=Math.exp(-((u-.875)**2)*55);
 const kick=clamp(1-u/.53,0,1),next=clamp((u-.53)/.47,0,1);
 const first=-.145-.72*kick-.48*up*lift;
 const second=-.145-.72*next+.10*wind*lift;
 v.ly=side?second:first;v.ry=side?first:second;
 const kneeA=.24+.055*kick+.64*up*lift,kneeB=.24+.055*next+1.14*wind*lift;
 v.lk=side?kneeB:kneeA;v.rk=side?kneeA:kneeB;
 applyPose(actor,v);
}
// Sample the rig once per player. Anchors are relative to the centre of
// the poster, so resizing and changing the kit never desync the touch.
function titleContacts(actor){
 actor.group.rotation.y=-.63;
 actor.group.position.set(0,0,0);
 const points=[];
 for(let i=0;i<2;i++){
  titlePose(actor,i,0);
  const point=actor.limbs[i].ankle.localToWorld(new T.Vector3(0,.034,.116));
  point.y+=.36;
  points.push(point);
 }
 return points;
}
function titleDust(world){
 const material=new T.MeshBasicMaterial({transparent:true,opacity:.9,depthWrite:false});
 const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),material,29);
 dust.name='clay-dust';dust.frustumCulled=false;
 const tint=new T.Color();
 for(let i=0;i<dust.count;i++)dust.setColorAt(i,tint.setHex([0xffc580,0xc65832,0xffebae,0x943124][i%4]));
 world.add(dust);return dust;
}
function titleJuggle(s,now,reduce,focus){
 const actor=s.actor,scale=actor.child;
 // Queue taps until the next real contact rather than teleporting a ball in flight.
 if(!reduce){
  s.phase+=clamp((now-(s.stamp??now))/1000,0,.085)/(s.high?.91:.71);
  if(s.phase>=1){s.phase-=1;s.side^=1;s.high=s.queued;s.queued=false}
 }
 s.stamp=now;
 const u=reduce?.09:s.phase,i=reduce?0:s.side,arc=4*u*(1-u),high=!reduce&&s.high;
 actor.group.position.set(focus,0,0);
 titlePose(actor,i,u);
 const from=s.touches[i],to=s.touches[1-i];
 const ball=s.ball;
 ball.position.lerpVectors(from,to,u);
 ball.position.x+=focus;
 ball.position.y+=scale*arc*(high?2.70:1.43);
 ball.rotation.set((i+u)*2*PI,(i+u)*PI,0);
 actor.rig.ch.J.head.rotation.y=-.06+(i?1:-1)*.19*(1-2*u);
 actor.rig.ch.J.head.rotation.x=clamp(.65-(ball.position.y/scale)*.22,-.34,.58);
 actor.rig.ch.face.eyes.forEach(e=>e.scale.y=!reduce&&now%3440<102?.13:1);
 s.shadow.position.set(ball.position.x,.03,ball.position.z);
 s.shadow.material.opacity=.55-.39*arc;s.shadow.scale.setScalar(1-.48*arc);
 const dust=s.dust,progress=u/(high?.61:.75);
 dust.visible=!reduce&&progress<1;
 if(!dust.visible)return;
 const m=s.puff;
 dust.material.opacity=.93*(1-progress);
 for(let j=0;j<dust.count;j++){
  const t=progress,angle=j*2.4,r=(.17+.12*(j%6))*t;
  const airborne=j%3===0;
  const at=airborne?from:to;
  const size=(j%4+1)*.015*(1-t);
  m.position.set(focus+at.x+Math.sin(angle)*r,(airborne?at.y-.29:.04)+4*t*(1-t)*(.09+.082*(j%5)),at.z+(airborne?0:-.73*scale)+Math.cos(angle)*r);
  m.rotation.set(j+t*4,j*.7,t*5);m.scale.set(size*1.35,size*.67,size);
  m.updateMatrix();dust.setMatrixAt(j,m.matrix);
 }
 dust.instanceMatrix.needsUpdate=true;
}
function stageLoop(now){
 const s=stage;if(!s?.active)return;
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 if(!reduce)stageFrame=requestAnimationFrame(stageLoop);
 if(document.hidden||s.last&&now-s.last<(quality==='eco'?80:40))return;
 const w=s.el.clientWidth,h=s.el.clientHeight;if(!w||!h)return;
 const rect=s.el.getBoundingClientRect();if(rect.bottom<0||rect.top>window.innerHeight)return;
 if(s.w!==w||s.h!==h||s.duel!==s.mode){
  s.w=w;s.h=h;s.duel=s.mode;
  s.gpu.setSize(w,h,false);const aspect=w/h,cam=s.eye;
  cam.left=-2.31*aspect;cam.right=2.31*aspect;cam.updateProjectionMatrix();
  s.world.background?.dispose();s.world.background=streetPoster(s.mode,aspect);
 }
 const t=reduce?.25:now/1000;
 titleJuggle(s,now,reduce,s.eye.right*.51);
 for(let i=0;i<s.mates.length;i++){
  const kid=s.mates[i],v=(t*.57+i)%2;
  kid.group.position.set(s.eye.right*(i?.86:.22),0,-5.7);
  kid.group.rotation.y=i?-1.28:1.29;
  applyPose(kid,keyPose(basePose(.07,3*t,t,{},kid,0),'pass',clamp(v/.44,0,1)));
 }
 const pass=(t*.57)%2,u=pass>1?2-pass:pass;
 s.passBall.position.set(s.eye.right*(.26+u*.56),.14+.24*4*u*(1-u),-5.56);s.passBall.rotation.x=t*4;
 s.gpu.render(s.world,s.eye);s.last=now;
 s.el.classList.add('ready');
}
function menuStage(look,duel){
 const el=document.getElementById('streetStage');
 if(!T||!el||!el.clientWidth||!el.clientHeight)return;
 try{
  const key=JSON.stringify(look);
  if(!stage){
   const gpu=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
   gpu.outputEncoding=T.sRGBEncoding;gpu.setPixelRatio(Math.min(window.devicePixelRatio||1,1.45));gpu.debug&&(gpu.debug.checkShaderErrors=false);
   el.appendChild(gpu.domElement);
   const world=new T.Scene(),eye=new T.OrthographicCamera(-4,4,2.31,-2.31,.1,45);
   eye.position.set(0,4.14,12);eye.lookAt(0,1.74,0);
   world.add(new T.HemisphereLight(0xfff1de,0x93acd5,1.51));
   const keyLight=new T.DirectionalLight(0xffedd4,2.02),edge=new T.DirectionalLight(0xff9444,2.35);
   keyLight.position.set(-2,4,4);edge.position.set(4,2,-5);world.add(keyLight,edge);
   const ball=matchBall(world);ball.children[0].visible=false;
   const passBall=ball.clone();passBall.scale.setScalar(.38);world.add(passBall);
   const shadow=mesh(new T.PlaneGeometry(1.25,1.38),new T.MeshBasicMaterial({map:softDisc(),color:0x10142b,transparent:true,depthWrite:false}),0,0,0,world);
   shadow.rotation.x=-PI/2;
   stage={gpu,world,eye,el,ball,passBall,shadow,phase:.035,side:0,high:false,queued:false,dust:titleDust(world),puff:new T.Object3D(),mates:[]};
   el.onclick=()=>{if(stage?.active)stage.queued=true};
   window.addEventListener('resize',()=>{if(stage?.active){stage.last=0;stageLoopOnce()}});
  }
  const s=stage;
  if(s.key!==key){
   for(const a of [s.actor,...s.mates])if(a){a.group.removeFromParent();disposeObject(a.group)}
   s.actor=character({id:0,team:0,i:0,look,street:true},s.world);
   s.actor.cast.visible=true;
   s.touches=titleContacts(s.actor);
   s.ball.name='title-ball';
   s.actor.ring.visible=s.actor.marker.visible=false;
   s.mates=[1,2].map(i=>{
    const a=character({id:i,team:0,i,look:{shirt:look.shirt}},s.world);
    a.ring.visible=a.marker.visible=false;a.group.scale.multiplyScalar(.355);return a;
   });
   s.key=key;
  }
  s.mode=duel;s.active=true;s.last=0;stageLoopOnce();
 }catch(e){stopStage();el.classList.remove('ready');console.warn('Poster fallback',e.message)}
}
function stageLoopOnce(){
 if(stageFrame)cancelAnimationFrame(stageFrame);
 stageLoop(performance.now());
}

function targetPoint(p){
 if(!ready||!p)return null;
 const v=new T.Vector3(X(p.x),3.7,Z(p.y)).project(camera);
 return v.z>=-1&&v.z<=1?{x:(1+v.x)*50,y:(1-v.y)*50}:null;
}
if(typeof setTimeout==='function')window.addEventListener?.('load',readAhead);
window.Arena3D={refreshPreview:()=>turnPreview(0),kit:{T,PI,mat,mesh,box,cyl,line,character,applyPose,basePose,keyPose,swingAngle,smooth,clamp,clubHouse,matchBall,disposeObject,softDisc,stopStage,get stage(){return stage}},districtScene,districtSpeak,visitDistrict,districtTargets,districtCourse,districtWalk,menuStage,stopStage,begin,draw,pick,targetPoint,end,preview,turnPreview,closePreview,setQuality,get quality(){return quality},get cinema(){return !!cinema},get level(){return level},get ready(){return ready}};
})();

