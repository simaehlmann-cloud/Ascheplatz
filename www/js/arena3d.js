/* Ascheplatz: original, procedural 3D arcade arenas. No external images or network. */
(function(){
'use strict';
const T=window.THREE;if(T?.ColorManagement)T.ColorManagement.legacyMode=false;let renderer=null,scene=null,camera=null,field=null,players=new Map(),ball=null,halo=null,cones=[],tackleRing=null,container=null,ready=false,worldKey='',shadow=null,fx=null,lastDraw=null;
const scale=.045, X=x=>(x-500)*scale,Z=y=>(y-309)*scale, PI=Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const palette={grass:{surface:0x286d42,margin:0x27463b,wall:0x30423c,light:0xfff3cf},ash:{surface:0xae6040,margin:0x604130,wall:0x685044,light:0xffdb9e},hall:{surface:0xc2985e,margin:0x323740,wall:0x344c61,light:0xd9e8ff},cage:{surface:0x526d69,margin:0x263e42,wall:0x365a5c,light:0xbce8ef}};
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
function texture(id,format){const c=document.createElement('canvas');c.width=1024;c.height=576;const g=c.getContext('2d');const colors={grass:['#337d50','#398657','#214e42'],ash:['#bb6041','#e4945a','#823732'],hall:['#c6975b','#d9ac69','#957345'],cage:['#59736e','#627b75','#425b58']}[id];g.fillStyle=colors[0];g.fillRect(0,0,1024,576);if(id==='grass'){for(let i=0;i<10;i++){g.fillStyle=i%2?colors[1]:colors[0];g.fillRect(i*102.4,0,102.4,576)}}else if(id==='hall'){for(let i=0;i<20;i++){g.fillStyle=i%2?colors[1]:colors[0];g.fillRect(0,i*29,1024,29);g.strokeStyle=colors[2];g.lineWidth=.8;g.beginPath();g.moveTo(0,i*29);g.lineTo(1024,i*29);g.stroke()}}let seed=741;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;for(let i=0;i<(id==='hall'?9000:25000);i++){g.globalAlpha=.07+rnd()*.15;g.fillStyle=rnd()>.5?colors[1]:colors[2];g.fillRect(rnd()*1024,rnd()*576,1+rnd()*3,1+rnd()*2)}g.globalAlpha=1;
if(id==='ash'||id==='grass')streetSurface(g,id,rnd);
g.strokeStyle='#f7ecd4';g.lineWidth=3.5;g.strokeRect(2,2,1020,572);g.beginPath();g.moveTo(512,0);g.lineTo(512,576);g.stroke();g.beginPath();g.ellipse(512,288,78,78,0,0,PI*2);g.stroke();g.fillStyle='#eee6cf';g.beginPath();g.arc(512,288,4,0,PI*2);g.fill();for(const x of [0,1024]){if(format==='duel'){g.strokeRect(x===0?0:950,230,74,116)}else{g.strokeRect(x===0?0:874,131,150,314);g.strokeRect(x===0?0:970,210,54,156)}}const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex}
function makeGoal(x,z,half){const group=new T.Group();scene.add(group);const white=mat(0xffffeb,.38),net=mat(0xd0e7e2,.9),back=x+Math.sign(x)*1.25,h=half<2.8?1.5:2.55;for(const z1 of [-half,half]){line([x,0,z+z1],[x,h,z+z1],white,group);line([x,h,z+z1],[back,h*.75,z+z1],white,group);line([back,0,z+z1],[back,h*.75,z+z1],white,group);line([x,0,z+z1],[back,0,z+z1],white,group)}line([x,h,z-half],[x,h,z+half],white,group);line([back,h*.75,z-half],[back,h*.75,z+half],white,group);
const geo=new T.BufferGeometry(),pts=[];const seg=(a,b)=>pts.push(...a,...b);for(let zz=z-half;zz<=z+half+.001;zz+=.4){seg([back,0,zz],[back,h*.75,zz]);seg([x,h,zz],[back,h*.75,zz])}for(let yy=0;yy<h*.75;yy+=.3)seg([back,yy,z-half],[back,yy,z+half]);for(const zz of [z-half,z+half])for(let xx=x;Math.abs(xx-x)<1.25;xx+=Math.sign(x)*.28)seg([xx,0,zz],[xx,h*(1-Math.abs(xx-x)*.2),zz]);geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));group.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0xbfd6d5,transparent:true,opacity:.35})));return group}
function spectators(id){const count=id==='hall'?72:36,group=new T.Group();scene.add(group);const bodies=new T.InstancedMesh(new T.CapsuleGeometry(.18,.28,3,6),mat(0xffffff),count),heads=new T.InstancedMesh(new T.SphereGeometry(.14,7,5),mat(0xffffff),count);const dummy=new T.Object3D(),colors=[0x557c88,0xe7aa67,0x83945d,0xc45c4f,0x435256,0xdedbc3],skins=[0xdba886,0x8c563d,0xbf865f];for(let i=0;i<count;i++){const row=Math.floor(i/36),x=-16.6+(i%36)*.95,z=id==='hall'?-12.5-row*.95:-13.2;const y=id==='hall'?1.1+row*.65:.57+.06*Math.sin(i*41);dummy.scale.set(1.2,1.35,1.2);dummy.position.set(x,y,z);dummy.rotation.y=Math.sin(i*3)*.35;dummy.updateMatrix();bodies.setMatrixAt(i,dummy.matrix);bodies.setColorAt(i,new T.Color(colors[i%colors.length]));dummy.position.y=y+.61;dummy.updateMatrix();heads.setMatrixAt(i,dummy.matrix);heads.setColorAt(i,new T.Color(skins[i%skins.length]))}group.add(bodies,heads)}
function fieldDetails(id,format){const p=palette[id],wall=mat(p.wall),rail=mat(0x758682,.6),dark=mat(0x14221f),accent=mat(0xc9f76a),white=mat(0xe4e5cf),orange=mat(0xfc9860);const half=19.575,deep=10.98;
box(65,.2,45,mat(p.margin),0,-.18,0);const curb=mat(id==='hall'?0x39464d:0x63594a);for(const z of [-11.7,11.7])box(41,.055,.16,curb,0,-.018,z);for(const x of [-20.4,20.4])box(.16,.055,23.5,curb,x,-.018,0);const surface=new T.MeshBasicMaterial({map:texture(id,format),toneMapped:false});box(39.15,.1,21.96,surface,0,-.055,0);for(const xx of [-half,half])makeGoal(xx,0,(format==='duel'?45:86)*scale);
const boarded=id==='cage'||id==='hall',opening=(format==='duel'?45:86)*scale;if(boarded){for(const zz of [-deep-.2,deep+.2]){box(39.8,.75,.19,wall,0,.37,zz);box(39.8,.09,.26,accent,0,.8,zz)}for(const xx of [-half-.18,half+.18]){for(const zz of [-1,1])box(.18,.75,deep-opening,wall,xx,.37,zz*(deep+opening)/2)}}
if(id==='cage'){const points=[];for(const zz of [-deep-.28,deep+.28]){for(let x=-half;x<=half;x+=2.9)box(.1,3.8,.1,rail,x,1.9,zz);for(let x=-half;x<half;x+=.6)for(let y=.8;y<3.6;y+=.6){points.push(x,y,zz,x+.6,y+.6,zz,x,y+.6,zz,x+.6,y,zz)}line([-half,3.6,zz],[half,3.6,zz],rail)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));scene.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0x75908b,transparent:true,opacity:.32})));for(let i=0;i<7;i++){const x=-21+i*7;box(4,4+Math.sin(i)*1.5,2.5,mat(0x384a4c),x,2,-15);for(let j=0;j<4;j++)box(.3,.5,.04,accent,x-1.4+j*.8,2,-13.7)}}
else if(id==='hall'){for(const zz of [-14,14]){box(48,4.2,.35,wall,0,2.1,zz);for(let x=-23;x<23;x+=4)box(.35,4.7,.45,rail,x,2.35,zz)}for(let i=0;i<9;i++)box(3.2,.15,.65,new T.MeshBasicMaterial({color:0xd9f2f7}),-20+i*5,6,-12);for(let i=0;i<3;i++)box(42,.65,.95,mat(0x637b86),0,.3+i*.6,-12.1-i*.95)}
else {for(let i=0;i<12;i++){const x=-25+i*4.5,z=-16-Math.sin(i)*1.2;if(id==='ash'&&Math.abs(x)<8)continue;const tree=new T.Group();tree.position.set(x,0,z);tree.scale.setScalar(.81+.25*Math.sin(i*19)+.2);scene.add(tree);cyl(.14,.25,2.2,mat(0x5d4935),0,1.1,0,tree);mesh(new T.IcosahedronGeometry(1.7,1),mat(id==='ash'?0x65744a:0x3f714c),0,2.9,0,tree);mesh(new T.IcosahedronGeometry(1.1,0),mat(0x68884f),.5,3.7,0,tree)}for(const zz of [-deep-1.4,deep+1.4]){box(12,.32,1,wall,0,.16,zz);for(let j=0;j<6;j++)box(1.3,.28,.84,mat(j%2?0x9a8d64:0x738a55),-4.5+j*1.8,.43,zz)}for(const xx of [-half,half])for(const zz of [-deep,deep]){cyl(.03,.04,1.2,white,xx,.6,zz);const f=box(.48,.35,.035,orange,xx+.22,1.05,zz);f.rotation.y=.35}}
if(id==='ash'||id==='cage'){
 const brick=[0x8e5142,0x546977,0xb36a44,0x656281].map(c=>mat(c)),trim=mat(0xb4987a),glass=mat(0x162c42),windows=[],frames=[];
 for(let i=0;i<8;i++){const x=-25+i*7,h=6+(i%3)*1.6;box(6.7,h,3,brick[i%4],x,h/2,-20);box(6.9,.25,3.2,trim,x,h,-20);for(let y=1.4;y<h-.5;y+=1.65)for(let j=-2;j<=2;j+=2){frames.push([x+j,y,-18.45]);windows.push([x+j,y,-18.36])}}
 // Repeated window geometry is instanced, keeping the expanded arena inexpensive.
 for(const [positions,size,material] of [[frames,[.95,1.15,.12],trim],[windows,[.72,.91,.14],glass]]){const inst=new T.InstancedMesh(new T.BoxGeometry(...size),material,positions.length),dummy=new T.Object3D();positions.forEach((v,i)=>{dummy.position.set(...v);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix)});scene.add(inst)}
 const board=box(18,1.5,.20,mat(0x263f4c),0,.8,-14.5);
 const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#192e43';ctx.fillRect(0,0,1024,128);
 for(let i=0;i<12;i++){ctx.fillStyle=i%2?'#ea8345':'#28c5bd';ctx.beginPath();ctx.moveTo(i*92-25,128);ctx.lineTo(i*92+35,0);ctx.lineTo(i*92+65,0);ctx.lineTo(i*92+5,128);ctx.closePath();ctx.fill()}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='italic 1000 94px sans-serif';ctx.lineWidth=12;ctx.strokeStyle='#101925';ctx.strokeText('ASCHEPLATZ',512,70);ctx.fillStyle='#ffedbc';ctx.fillText('ASCHEPLATZ',512,70);
 const mural=new T.CanvasTexture(c);mural.encoding=T.sRGBEncoding;mesh(new T.PlaneGeometry(17.8,1.4),new T.MeshBasicMaterial({map:mural}),0,.8,-14.38);
}
spectators(id);for(const xx of [-24,24]){cyl(.1,.2,7,rail,xx,3.5,-13);box(2,.35,.45,new T.MeshBasicMaterial({color:0xffefb5}),xx,7,-13)}}
// One original articulated model for the match and the player editor.
function character(p,parent=scene){
 const look=p.look||{},team=p.team,col=p.gk?(team===0?0x42c7e9:0xffcb61):team===0?(look.shirt||'#d4fc61'):0xe34142;
 const ramp=new T.DataTexture(new Uint8Array([75,75,75,255,170,170,170,255,238,238,238,255,255,255,255,255]),4,1,T.RGBAFormat);
 ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true;
 const toon=c=>new T.MeshToonMaterial({color:c,gradientMap:ramp,toneMapped:false});
 const skin=toon(look.skin||(team===0?0xc68a60:0xc39072)),hair=toon(look.hair||0x31251d),shirt=toon(col),short=toon(team===0?0x183a40:0x492c3c),shoe=toon(0x17202b),white=toon(0xf4eedc),trim=toon(team===0?0x1e5260:0xffce65),ink=new T.MeshBasicMaterial({color:0x15222e,side:T.BackSide});
 const group=new T.Group(),body=new T.Group();parent.add(group);group.add(body);
 const stature=look.body==='Kräftig'?1.13:look.body==='Schlank'?.88:1,child=look.type==='Kind'?.77:look.type==='Jugendlich'?.89:1;
 const ell=(rx,ry,rz,m,x,y,z,par=body,outline=false)=>{const o=mesh(new T.SphereGeometry(1,12,8),m,x,y,z,par);o.scale.set(rx,ry,rz);if(outline)edge(o);return o};
 function edge(o){const out=new T.Mesh(o.geometry,ink);out.scale.setScalar(1.055);o.add(out);return o}
 function tube(a,b,h,m,x,y,z,par){return edge(cyl(a,b,h,m,x,y,z,par))}
 // A tapered athletic shirt with broader shoulders, narrow waist and jersey seam.
 const profile=[[0,0],[.22,0],[.25,.12],[.28,.27],[.35,.53],[.31,.65],[.16,.71],[0,.71]].map(v=>new T.Vector2(...v));
 const torso=edge(mesh(new T.LatheGeometry(profile,16),shirt,0,.78,0,body));torso.scale.set(stature,1,.73);
 ell(.235*stature,.15,.18,short,0,.76,0,body,true);
 ell(.13,.08,.105,trim,0,1.49,.045,body);tube(.10,.12,.17,skin,0,1.57,0,body);
 const head=ell(.25,.30,.238,skin,0,1.85,0,body,true);
 ell(.205,.12,.19,skin,0,1.73,.045,body);
 for(const side of [-1,1]){
  ell(.066,.09,.045,skin,side*.247,1.84,.01,body,true);
  ell(.074,.041,.028,white,side*.095,1.88,.218,body);
  ell(.029,.033,.016,shoe,side*.095,1.88,.245,body);
  const brow=box(.12,.025,.025,hair,side*.095,1.938,.225,body);brow.rotation.z=-side*.16;
 }
 ell(.048,.066,.059,skin,0,1.817,.237,body);
 const mouth=box(.12,.018,.021,short,0,1.745,.219,body);mouth.rotation.z=.06;
 const cap=edge(mesh(new T.SphereGeometry(.263,14,9,0,PI*2,0,PI*.56),hair,0,1.92,-.025,body));cap.scale.set(1,1,.97);
 if(look.appearance==='Mädchen / Frau'){ell(.12,.19,.12,hair,0,1.81,-.245,body,true)}
 else if(p.i===1){for(let j=0;j<5;j++)ell(.083,.12,.10,hair,(j-2)*.083,2.14,-.015,body,true)}
 else if(p.i===2){ell(.23,.05,.235,trim,0,1.98,0,body);cap.scale.y=.74}
 else{for(let j=0;j<4;j++){const lock=ell(.085,.12,.105,hair,(j-1.5)*.095,2.05,.14,body,true);lock.rotation.z=.35}}
 // Jersey graphics are baked into a single small texture, not a network asset.
 const jersey=document.createElement('canvas');jersey.width=128;jersey.height=128;const ctx=jersey.getContext('2d');
 ctx.clearRect(0,0,128,128);ctx.fillStyle='#f8eed8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 78px sans-serif';ctx.fillText(String(p.gk?1:(p.i===0?10:7+p.i)),64,64);
 const numberTex=new T.CanvasTexture(jersey);numberTex.encoding=T.sRGBEncoding;
 const numberMat=new T.MeshBasicMaterial({map:numberTex,transparent:true,depthWrite:false,side:T.DoubleSide});
 const number=mesh(new T.PlaneGeometry(.31,.31),numberMat,0,1.20,-.257,body);number.rotation.y=PI;
 const badge=box(.075,.075,.025,white,-.16,1.32,.270,body);badge.rotation.z=PI/4;
 const limbs=[];
 for(const side of [-1,1]){
  const leg=new T.Group();leg.position.set(side*.14,.76,0);body.add(leg);
  tube(.145,.116,.22,short,0,-.10,0,leg);tube(.095,.083,.19,skin,0,-.26,0,leg);
  ell(.093,.08,.09,skin,0,-.34,0,leg);
  const knee=new T.Group();knee.position.y=-.35;leg.add(knee);
  tube(.104,.076,.29,white,0,-.14,0,knee);cyl(.105,.103,.045,trim,0,-.055,0,knee);
  ell(.111,.087,.19,shoe,0,-.32,.08,knee,true);ell(.115,.033,.19,trim,0,-.373,.08,knee);
  for(let n=0;n<3;n++)box(.115,.012,.018,white,0,-.265,.08+n*.04,knee);
  const arm=new T.Group();arm.position.set(side*.31*stature,1.39,0);body.add(arm);
  ell(.138,.13,.129,shirt,0,-.045,0,arm,true);tube(.112,.097,.18,shirt,0,-.13,0,arm);
  cyl(.099,.098,.035,trim,0,-.22,0,arm);
  const elbow=new T.Group();arm.add(elbow);elbow.position.y=-.235;
  tube(.085,.061,.25,skin,0,-.125,0,elbow);ell(p.gk?.115:.078,.105,.075,p.gk?white:skin,0,-.25,0,elbow,true);
  limbs.push({leg,knee,arm,elbow,side});
 }
 group.scale.setScalar(child*1.50);
 const ring=mesh(new T.RingGeometry(.53,.61,36),new T.MeshBasicMaterial({color:team===0?0xc7f65c:0xff6859,side:T.DoubleSide,transparent:true,opacity:.85}),0,.051,0,group);ring.rotation.x=-PI/2;
 const marker=mesh(new T.ConeGeometry(.15,.26,3),new T.MeshBasicMaterial({color:0xeaff70}),0,2.49,0,group);marker.rotation.z=PI;
 // Directional cast shadow is independent of the player's heading.
 const cast=mesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0x101627,transparent:true,opacity:.23,depthWrite:false}),0,.014,0,group);
 cast.rotation.x=-PI/2;cast.scale.set(.39,.97,1);
 const contact=mesh(new T.CircleGeometry(.49,24),new T.MeshBasicMaterial({color:0x101915,transparent:true,opacity:.27,depthWrite:false}),.08,.025,.11,group);contact.rotation.x=-PI/2;contact.scale.y=.76;
 group.name='player-'+p.id;body.name='athlete-body';limbs.forEach((l,i)=>{l.leg.name='leg-'+i;l.knee.name='knee-'+i;l.arm.name='arm-'+i;l.elbow.name='elbow-'+i});return {group,body,limbs,ring,marker,cast,x:p.x,y:p.y,walk:0,last:null,pace:0,child,heading:Math.atan2(p.dx??0,p.dy??1)};
}
function disposeObject(root){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material]))materials.add(m)});
 for(const m of materials){if(m.map)textures.add(m.map);if(m.gradientMap)textures.add(m.gradientMap);m.dispose()}
 for(const t of textures)t.dispose();for(const g of geometries)g.dispose();
}
function disposeWorld(){if(!scene)return;disposeObject(scene);scene=null;players.clear();cones=[];tackleRing=null;fx=null;lastDraw=null}
// The editor uses the same mesh, materials and customisation as the pitch.
let previewRenderer=null,previewScene=null,previewCamera=null,previewModel=null,previewAngle=.42;
function preview(look){
 const target=document.getElementById('avatar3d');
 if(!T||!target||!target.clientWidth||!target.clientHeight)return false;
 try{
  if(!previewRenderer){
   previewRenderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));previewRenderer.outputEncoding=T.sRGBEncoding;
   target.appendChild(previewRenderer.domElement);previewRenderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();closePreview();const b=document.getElementById('rotateAvatar');if(b)b.hidden=true});previewScene=new T.Scene();previewCamera=new T.PerspectiveCamera(33,1,.1,30);
   previewScene.add(new T.HemisphereLight(0xfff0cc,0x354968,1.4));const key=new T.DirectionalLight(0xffdb9c,1.8);key.position.set(3,6,5);previewScene.add(key);
  }
  if(previewModel){previewScene.remove(previewModel.group);disposeObject(previewModel.group)}
  previewModel=character({team:0,i:0,look},previewScene);previewModel.ring.visible=false;previewModel.marker.visible=false;
  for(const l of previewModel.limbs){l.arm.rotation.z=l.side*.22;l.arm.rotation.x=-.14;l.elbow.rotation.x=-.22}
  previewRenderer.setSize(target.clientWidth,target.clientHeight,false);previewCamera.aspect=target.clientWidth/target.clientHeight;previewCamera.updateProjectionMatrix();previewCamera.position.set(0,1.92,7.5);previewCamera.lookAt(0,1.63,0);target.classList.add('ready');turnPreview(0);return true;
 }catch(e){console.warn('3D preview fallback:',e.message);closePreview();return false}
}
function turnPreview(delta){if(!previewModel||!previewRenderer)return;previewAngle+=delta;previewModel.group.rotation.y=previewAngle;previewRenderer.render(previewScene,previewCamera)}
function closePreview(){if(previewScene)disposeObject(previewScene);if(previewRenderer){previewRenderer.dispose();previewRenderer.domElement.remove()}document.getElementById('avatar3d')?.classList.remove('ready');previewRenderer=previewScene=previewCamera=previewModel=null}
function setup(g){disposeWorld();const col=palette[g.cfg.field]||palette.grass;scene=new T.Scene();scene.background=new T.Color(g.cfg.field==='hall'?0x25303a:0x87b9c9);scene.fog=new T.Fog(scene.background,65,112);camera=new T.PerspectiveCamera(42,1.62,.1,180);camera.position.set(0,30,29);camera.lookAt(0,0,0);scene.add(new T.HemisphereLight(0xfff5df,0x354c40,.92));const light=new T.DirectionalLight(col.light,1.22);light.position.set(-16,25,11);scene.add(light);const before=new Set(scene.children);fieldDetails(g.cfg.field,g.cfg.drill&&['penalty','shot','free'].includes(g.cfg.drill)?'team':g.cfg.format);if(g.bounds){const arena=new T.Group();for(const item of scene.children.slice())if(!before.has(item)){scene.remove(item);arena.add(item)}arena.scale.set((g.bounds.r-g.bounds.l)/870,1,(g.bounds.b-g.bounds.t)/488);scene.add(arena)}if(g.cones){for(const c of g.cones){const item=new T.Group();item.position.set(X(c.x),0,Z(c.y));scene.add(item);mesh(new T.ConeGeometry(.22,.6,12),mat(0xff9f4c),0,.3,0,item);box(.57,.06,.57,mat(0x282e27),0,.03,0,item);const halo=mesh(new T.RingGeometry(1.05,1.12,28),new T.MeshBasicMaterial({color:0xe9ff75,side:T.DoubleSide,transparent:true,opacity:.8}),0,.05,0,item);halo.rotation.x=-PI/2;cones.push({item,halo})}}if(g.cfg.drill==='tackle'){tackleRing=mesh(new T.RingGeometry(.95,1.0,40),new T.MeshBasicMaterial({color:0xd9fc72,side:T.DoubleSide,transparent:true,opacity:.55}),0,.05,0);tackleRing.rotation.x=-PI/2;}ball=mesh(new T.SphereGeometry(.36,16,12),mat(0xfffff2,.45),0,.31,0);ball.name='match-ball';shadow=mesh(new T.CircleGeometry(.36,20),new T.MeshBasicMaterial({color:0x101715,transparent:true,opacity:.38,depthWrite:false}),0,.04,0);shadow.rotation.x=-PI/2;const spot=mat(0x252a28);for(const v of [[0,.29,0],[.26,.08,.08],[-.26,.06,-.1],[.05,-.10,.28],[-.06,-.08,-.28]]){const p=mesh(new T.SphereGeometry(.098,8,6),spot,...v,ball);p.position.normalize().multiplyScalar(.315)}halo=mesh(new T.SphereGeometry(.48,16,12),new T.MeshBasicMaterial({color:0xf8ff75,transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending}),0,.35,0);makeEffects();worldKey=g.cfg.field+'|'+g.cfg.format+'|'+(g.cfg.drill||'')}
function begin(g){if(!T)return false;container=document.getElementById('webgl');if(!container)return false;try{if(!renderer){renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;container.appendChild(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;container.classList.remove('ready')});renderer.domElement.addEventListener('webglcontextrestored',()=>{renderer.dispose();renderer.domElement.remove();renderer=null;ready=false})}setup(g);ready=true;container.classList.add('ready');return true}catch(e){console.warn('3D fallback:',e.message);ready=false;container.classList.remove('ready');return false}}
// Choreography is time-based. Keyframes are expressed in local joint angles, so
// every body type follows the same action without changing its gameplay hitbox.
const lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const swingAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const durations={shot:.32,pass:.32,power:.58,slide:.38,trick:.42,hook:.42,save:.45,bump:.28,recoil:.35};
const tracks={
 shot:[[0,{bx:.22,by:.03,ry:-1.12,rk:.28,ly:.18,lk:.32,rax:.68,lax:-.62,raz:-.68,laz:.65,rey:-.55,ley:-.7}],[.22,{bx:.13,ry:-1.62,rk:.19,ly:.23,lk:.35,rax:.48,lax:-.35,raz:-.80,laz:.74}],[.62,{bx:.06,ry:-.40,rk:.7,ly:.03,lk:.25,raz:-.25,laz:.25}],[1,{}]],
 pass:[[0,{bx:.12,ry:-.73,rk:.22,ly:.13,lk:.18,rax:.35,lax:-.35,raz:-.32,laz:.38}],[.38,{ry:-.93,rk:.24,ly:.08,lk:.24,raz:-.45,laz:.45}],[1,{}]],
 power:[[0,{bx:-.12,by:.38,ry:-1.55,rk:.25,ly:.48,lk:.75,rax:.52,lax:-.9,raz:-.87,laz:.90}],[.24,{bx:.28,by:.64,ry:-1.87,rk:.20,ly:.54,lk:1.04,rax:.9,lax:-.74,raz:-1.03,laz:1.03}],[.58,{bx:.25,by:.36,ry:-.65,rk:.72,ly:.13,lk:.64,raz:-.58,laz:.5}],[.80,{bx:.24,by:.04,ry:-.28,rk:.55,ly:-.18,lk:.56,raz:-.24,laz:.3}],[1,{}]],
 slide:[[0,{bx:-.28,by:.01,ry:-.65,rk:.14,ly:-.22,lk:.75,raz:-.65,laz:.65}],[.19,{bx:-1.02,by:.12,bz:.2,ry:-.34,rk:.14,ly:-.14,lk:.84,rax:-.30,lax:-.12,raz:-.86,laz:.76}],[.62,{bx:-.92,by:.14,bz:.21,ry:-.35,rk:.14,ly:-.13,lk:.75,raz:-.65,laz:.63}],[.88,{bx:.34,by:.03,ry:-.56,rk:1.18,ly:-.50,lk:1.18,rax:-.42,lax:-.44}],[1,{}]],
 trick:[[0,{bx:.15,tw:-.5,ly:-.72,lk:.6,ry:.2,rk:.45,raz:-.65,laz:.65}],[.32,{tw:.95,roll:.25,ly:-1.03,lk:.7,ry:.18,rk:.48,raz:-1.1,laz:.74}],[.70,{tw:-.55,roll:-.2,ry:-.77,rk:.66,ly:.16,lk:.48,raz:-.5,laz:.75}],[1,{}]],
 hook:[[0,{bx:.18,tw:.75,ry:-.55,rk:.45,ly:.12,lk:.45,raz:-.5,laz:.68}],[.38,{tw:1.42,roll:-.24,ry:-.85,rk:1.0,ly:-.15,lk:.65,raz:-.85,laz:.48}],[.77,{tw:.4,ry:.22,rk:.52,ly:-.35,lk:.66}],[1,{}]],
 save:[[0,{bx:.12,by:.10,roll:.35,ly:-.28,ry:-.35,lk:.65,rk:.62,rax:-.90,lax:-.9,raz:-1.8,laz:1.8}],[.33,{by:.35,roll:.88,ly:.30,ry:-.45,lk:.20,rk:.55,rax:-1.2,lax:-1.2,raz:-1.9,laz:1.9}],[.70,{by:.08,roll:.60,ly:-.40,ry:-.42,lk:.85,rk:.85,raz:-1.05,laz:1.05}],[1,{}]],
 bump:[[0,{bx:.18,tw:.36,roll:-.25,ry:-.25,rk:.45,ly:.07,lk:.32,raz:-.6,laz:.22,rax:-.4}],[.38,{bx:.30,tw:.70,roll:-.39,raz:-.6,laz:.28,ry:-.45,rk:.42}],[1,{}]],
 recoil:[[0,{bx:-.24,tw:-.32,roll:.28,ry:.25,rk:.26,ly:-.30,lk:.35,raz:-1.45,laz:1.25}],[.45,{bx:-.4,roll:.46,tw:-.5,ry:-.28,rk:.60,ly:-.23,lk:.65,raz:-1.2,laz:1.2}],[1,{}]]
};
function keyPose(base,act,u){const frames=tracks[act];if(!frames)return base;let i=0;while(i<frames.length-2&&u>frames[i+1][0])i++;const [a,x]=frames[i],[b,y]=frames[i+1],t=smooth(clamp((u-a)/(b-a),0,1)),v={};for(const k of Object.keys(base))v[k]=lerp(x[k]??base[k],y[k]??base[k],t);return v}
function footFloor(v,side){const leg=side<0?v.ly:v.ry,knee=side<0?v.lk:v.rk;
 // Approximate sole contact analytically; the pose cannot sink through the pitch.
 const sy=-.405*Math.cos(knee)-.09*Math.sin(knee)-.35,sz=-.405*Math.sin(knee)+.09*Math.cos(knee);
 const foot=new T.Vector3(side*.14,.76+sy*Math.cos(leg)-sz*Math.sin(leg),sy*Math.sin(leg)+sz*Math.cos(leg));
 foot.applyEuler(new T.Euler(v.bx,v.tw,v.roll));return foot.y}
function applyPose(a,v){
 a.body.rotation.set(v.bx,v.tw,v.roll);const correction=Math.max(0,-Math.min(footFloor(v,-1),footFloor(v,1))+.006);
 a.body.position.set(v.sway||0,Math.max(v.by,correction),v.bz);
 a.limbs.forEach((l,i)=>{l.leg.rotation.x=i?v.ry:v.ly;l.leg.rotation.z=l.side*(v.spread||0);l.knee.rotation.x=i?v.rk:v.lk;l.arm.rotation.set(i?v.rax:v.lax,0,-(i?v.raz:v.laz));l.elbow.rotation.x=i?v.rey:v.ley});
}
function basePose(run,phase,time,p,a,charging){
 const f=Math.sin(phase),c=Math.cos(phase);const breath=Math.sin(time*3+a.walk)*.013;
 let v={bx:.22*run,tw:f*.10*run,roll:f*.08*run,by:Math.abs(f)*run*.056+breath,bz:0,sway:f*.035*run,spread:.035,ly:-f*.90*run-.12*run,ry:f*.90*run-.12*run,lk:.11+Math.max(0,c)*1.03*run,rk:.11+Math.max(0,-c)*1.03*run,lax:f*.76*run+.09,rax:-f*.76*run+.09,laz:.19,raz:-.19,ley:-.22-.82*run,rey:-.22-.82*run};
 if(p.stun>0&&!p.actionT){v.bx=.30;v.roll=.11;v.ly=v.ry=-.25;v.lk=v.rk=.52;v.laz=.32;v.raz=-.32}
 if(charging>0){const t=smooth(charging);v={...v,bx:lerp(v.bx,.29,t),tw:-.23*t,ly:-.25*t,lk:.48*t,ry:.61*t,rk:.92*t,lax:-.38*t,rax:.52*t,laz:.35,raz:-.48}}
 return v;
}
function celebrationPose(v,p,cine,scorer,t){
 const wave=Math.sin(t*10),jump=Math.max(0,Math.sin(t*7.5)),winner=p.team===cine.team;
 if(winner&&p.id===scorer?.id&&p.i===1)return {...v,bx:-.19,roll:wave*.16,by:.32*jump,ly:.18,ry:-.28*jump,rk:.74*jump,laz:.45,raz:-2.75,lax:-.56,rax:-.12,rey:-.78-.6*wave};
 if(winner&&p.id===scorer?.id&&p.i===2)return {...v,bx:.16,tw:wave*.48,by:.18*jump,ly:-.18,ry:.15,lk:.39,rk:.34,laz:1.55,raz:-1.55,lax:-.22,rax:-.22,ley:-.08,rey:-.08};
 if(winner&&p.id===scorer?.id)return {...v,bx:-.10,tw:wave*.16,roll:wave*.08,by:.46*jump,ly:-.35*jump,ry:.18*jump,lk:.42*jump,rk:.61*jump,lax:-1.35,rax:-1.6-wave*.26,laz:1.8,raz:-1.85,ley:-.8,rey:-.8};
 if(winner)return {...v,by:.22*jump,ly:-.25*jump,ry:.18*jump,lk:.3*jump,rk:.35*jump,laz:1.8,raz:-1.8,lax:-.85,rax:-.85,ley:-.38,rey:-.38};
 return {...v,bx:.48,ly:-.18,ry:-.18,lk:.38,rk:.38,laz:.26,raz:-.26,lax:-.25,rax:-.25,ley:-.45,rey:-.45};
}
// Bounded GPU pools. One ribbon and two instanced batches replace many per-frame
// meshes; nothing is allocated on the GPU while a trick or sprint is in progress.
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
 fx={inner,outer,rings:inst(ringG,'action-rings',12,.76),rays:inst(burstG,'comic-impact-rays',12,.92),dust:inst(new T.IcosahedronGeometry(1,0),'dust-and-confetti',64,.62),dummy:new T.Object3D(),color:new T.Color(),ringN:0,rayN:0,dustN:0};
}
function instance(o,index,x,y,z,sx,sy,sz,rx,ry,rz,color){
 const d=fx.dummy;d.position.set(x,y,z);d.scale.set(sx,sy,sz);d.rotation.set(rx,ry,rz);d.updateMatrix();o.setMatrixAt(index,d.matrix);o.setColorAt(index,fx.color.setHex(color));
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
 const c=g.cinematic,replay=c?.type==='goal'&&c.t<.95&&c.replay?.length>5;
 if(!replay)return {replay:false,b:g.ball,players:g.players,trail:g.trail||[],scorer:c?.type==='goal'?(g.players.find(p=>p.id===c.scorer&&p.team===c.team)||g.players.find(p=>p.team===c.team&&!p.gk)):null};
 const cursor=clamp(c.t/.95,0,1)*(c.replay.length-1),index=Math.floor(cursor),t=cursor-index,l=c.replay[index],r=c.replay[Math.min(index+1,c.replay.length-1)];
 const b={...g.ball,x:lerp(l.x,r.x,t),y:lerp(l.y,r.y,t),z:lerp(l.z||0,r.z||0,t),power:l.p?1:0};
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
 for(const [i,p] of (g.cones||[]).entries())dot(p,4,i===g.drillCount?'#f9d363':'#bd9283','#101d28');
 for(const p of ps)dot(p,p.id===g.active?9:6,p.team?'#ff8157':'#d5fa63',p.id===g.active?'white':'#101d28');
 dot(b,5.5,'white','#101d28');
}
function draw(g){
 if(!ready||!renderer||!scene)return false;
 try{
  const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return false;const size=renderer.getSize(new T.Vector2());const resized=size.x!==w||size.y!==h;if(resized){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  const firstDraw=lastDraw===null;const dt=firstDraw?1/60:clamp(g.elapsed-lastDraw,0,.1);lastDraw=g.elapsed;
  const cine=g.cinematic,{replay,b,players:visualPlayers,trail:trailData,scorer}=replayState(g),celebrating=cine?.type==='goal'&&!replay;
  const live=new Set(g.players.map(p=>p.id));for(const [id,p] of players)if(!live.has(id)){scene.remove(p.group);disposeObject(p.group);players.delete(id)}
  fx.ringN=fx.rayN=fx.dustN=0;
  for(const p of visualPlayers){
   let a=players.get(p.id);if(!a){a=character(p);players.set(p.id,a)}
   const dx=p.x-a.x,dy=p.y-a.y,m=Math.hypot(dx,dy),teleported=m>70;
   if(!teleported&&m>0)a.walk+=m*.085;
   if(dt>0)a.pace+=(clamp((teleported?0:m)/(Math.max(dt,.001)*235),0,1.15)-a.pace)*(1-Math.exp(-14*dt));
   a.x=p.x;a.y=p.y;a.group.position.set(X(p.x),0,Z(p.y));
   const actionT=p.actionT||0,act=p.action,phase=actionT>0?clamp(1-actionT/(p.actionDuration||durations[act]||.4),0,1):1;
   let heading=Math.atan2(actionT>0?(p.actionDx??p.dx):p.dx,actionT>0?(p.actionDy??p.dy):p.dy);
   if(!Number.isFinite(heading))heading=a.heading;
   if(celebrating&&p.team===cine.team)heading=p.id===scorer?.id?0:Math.atan2(X(scorer?.x??p.x)-X(p.x),Z(scorer?.y??p.y)-Z(p.y));
   a.heading=teleported||replay?heading:swingAngle(a.heading,heading,1-Math.exp(-23*dt));a.group.rotation.y=a.heading;
   const moveRate=celebrating||cine?.type==='intro'?0:replay?clamp((p.visualSpeed||0)/235,0,1.15):a.pace;
   let v=basePose(moveRate,replay?(p.run||0):a.walk,g.elapsed,p,a,!cine&&g.active===p.id?g.renderCharge||0:0);
   if(celebrating){const t=Math.max(0,cine.t-(cine.replay?.length>5?.95:0));v=celebrationPose(v,p,cine,scorer,t);if(p.id===scorer?.id&&t<.53){const k=t/.53;groundFx(X(p.x),Z(p.y),.8+k*2.35,cine.team===0?0xcdf96a:0xff9a5c,k);for(let j=0;j<20;j++){const a=j*2.399,k=t/.65;const radius=.4+2.6*k;const height=1.1+Math.sin(k*PI)*2.1+(j%4)*.17;mote(X(p.x)+Math.cos(a)*radius,height,Z(p.y)+Math.sin(a)*radius,.09+(j%3)*.035,j%3===0?0xff9a5b:j%3===1?0xeaff70:0xffe6bd,a+t*5,t*4,2)}}}
   else if(actionT>0&&act&&cine?.type!=='intro'){
    v=keyPose(v,act,phase);
    if(phase<.65&&!['recoil'].includes(act)){
     const strong=act==='power',skill=act==='trick'||act==='hook',hit=p.impactSerial===p.actionSerial&&p.actionSerial!=null;
     const color=strong?0xfff25d:skill?0x58e9dd:act==='slide'?0xeac498:act==='save'?0xf5ebd2:0xffa968;
     const amount=phase/.65,sz=(strong?1.22:skill?.72:.46)+amount*(strong?1.8:.72);
     const offset=act==='slide'?-.45:act==='save'?.2:.8;
     if(strong||skill||act==='slide'||act==='shot'||act==='save'||hit)groundFx(X(p.x)+Math.sin(heading)*offset,Z(p.y)+Math.cos(heading)*offset,sz,color,amount,strong||hit||skill||act==='shot');
    }
   }
   applyPose(a,v);
   const angle=2.19-a.heading;
   a.cast.position.set(.66*Math.sin(angle),.014,.66*Math.cos(angle));
   a.cast.rotation.set(-PI/2,angle,0,'YXZ');
   a.cast.material.opacity=.23-.09*clamp(v.by,0,1);
   if(!cine&&g.active===p.id&&(g.renderCharge||0)>.16&&actionT<=0)groundFx(X(p.x),Z(p.y),.85+(g.renderCharge||0)*.64,g.power>=90?0xf9fc65:0x5de9dc,g.renderCharge,false);
   if(!cine&&moveRate>.60&&g.cfg.field!=='hall'&&(g.cfg.field==='ash'||moveRate>.91)){
    for(let i=0;i<3;i++){const q=(g.elapsed*3.5+i/3+p.id*.19)%1,d=.45+1.24*q,spread=(i-1)*.27;mote(X(p.x)-Math.sin(heading)*d+Math.cos(heading)*spread,.09+.35*q,Z(p.y)-Math.cos(heading)*d-Math.sin(heading)*spread,.12+.17*q,g.cfg.field==='ash'?0xd69d76:0x9ca78b,0,heading,1.35)}
   }
   a.ring.visible=!cine;a.ring.material.opacity=p.id===g.active?.95:.40;a.ring.scale.setScalar(p.id===g.active?1.18:.81);a.marker.visible=!cine&&p.id===g.active;a.marker.position.y=2.4+Math.sin(g.elapsed*6)*.08;
  }
  for(let i=0;i<cones.length;i++)cones[i].halo.visible=i===g.drillCount;if(tackleRing){const opponent=g.players.find(p=>p.team===1),me=g.players.find(p=>p.team===0);tackleRing.visible=!!opponent&&!g.done&&!g.tackleReset;if(opponent&&me){tackleRing.position.set(X(opponent.x),.06,Z(opponent.y));const d=(g.drillCount%2===0?54+(me.stats[2]-40)*.47:33+(me.stats[2]-40)*.24)*scale;tackleRing.scale.setScalar(d)}}
  const height=.36+(b.z||0)*scale;ball.position.set(X(b.x),height,Z(b.y));if(ball.userData.prev){const dx=b.x-ball.userData.prev.x,dy=b.y-ball.userData.prev.y;if(Math.hypot(dx,dy)<90){ball.rotation.x+=dy*scale/.36;ball.rotation.z-=dx*scale/.36}}
  ball.userData.prev={x:b.x,y:b.y};shadow.position.set(X(b.x),.04,Z(b.y));shadow.material.opacity=.45/(1+height*.48);shadow.scale.setScalar(1+height*.13);halo.position.copy(ball.position);const charged=!cine&&b.owner===g.active&&(g.renderCharge||0)>.25;halo.visible=(b.power>0||charged)&&!celebrating;halo.material.color.setHex(b.power>0||g.power>=90?0xf8ff75:0x64e9d8);halo.material.opacity=b.power>0?.23:charged?.13:0;halo.scale.setScalar(1+Math.sin(g.elapsed*23)*.16+(charged?g.renderCharge*.28:0));
  const pts=celebrating?[]:[...trailData.slice(-14),b];const hot=b.power>0||trailData.some(a=>a.p);
  ribbon(fx.outer,pts,hot?.34:.105,hot?0xff8b46:0xf0f6d5,hot?.82:.35);ribbon(fx.inner,pts,hot?.17:.048,hot?0xfff66e:0xffffff,hot?.95:.75);
  for(const e of (g.particles||[]).slice(0,32))mote(X(e.x),.15+Math.min(.5,e.t),Z(e.y),.075+.13*(1-clamp(e.t,0,1)),0xd7ac7c);
  endEffects();
  // Follow play horizontally on phones. Keep the original axis for the stick,
  // pass direction and shot aiming, even when rotating mid-match.
  const bounds=g.bounds||{l:65,r:935,t:65,b:553};
  const map=document.getElementById('radar');
  const portrait=camera.aspect<1.38||!!(map?.getContext&&map.clientWidth);
  const frame=Math.max(.82,(bounds.r-bounds.l)/870);
  const fit=portrait?1:Math.max(1,1.62/camera.aspect);
  const mode=replay?'replay':celebrating?'goal':cine?.type==='intro'?'intro':'play';
  const cut=firstDraw||resized||camera.userData.mode!==mode;
  camera.userData.mode=mode;
  let at=new T.Vector3(clamp(X(b.x)*.09,-2.5,2.5),0,clamp(Z(b.y)*.07,-.75,.75));
  let pos=new T.Vector3(clamp(X(b.x)*.14,-3.6,3.6),25*frame*fit,28*frame*fit);
  let wantFov=42;
  if(portrait){
   drawRadar(map,g,visualPlayers,b,bounds);
   const active=visualPlayers.find(p=>p.id===g.active)||b;
   const bx=X(b.x),lead=clamp((b.vx||0)*.003,-1.3,1.3);
   const target=clamp(bx+clamp((X(active.x)-bx)*.32,-2.6,2.6)+lead,X(bounds.l)+4,X(bounds.r)-4);
   const pan=cut?target:lerp(camera.position.x,target,1-Math.exp(-10*dt));
   const center=clamp(pan,bx-4.9,bx+4.9);
   const depth=1.65*frame+Z(b.y)*.16;
   at.set(center,0,depth);pos.set(center,21.5*frame,depth+18*frame);
  }
  if(replay){at.set(X(b.x),1.05+(b.z||0)*scale*.2,Z(b.y));pos.set(at.x-4*(cine.team===0?1:-1),at.y+11.5*fit,at.z+15.2*fit);wantFov=44}
  else if(celebrating&&scorer){at.set(X(scorer.x),1.58,Z(scorer.y));pos.set(at.x+2.2,at.y+3.1*fit,at.z+7.4*fit);wantFov=39}
  else if(cine?.type==='intro'){const t=smooth(clamp(cine.t/(cine.duration||1.05),0,1));at.y=lerp(1,0,t);pos.lerp(new T.Vector3(-8,15*fit,21*fit),1-t)}
  else if(g.powerFlash>0&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){pos.x+=Math.sin(g.elapsed*38)*.17;pos.y+=Math.sin(g.elapsed*30)*.10}
  const blend=cut||portrait?1:1-Math.exp(-(celebrating?13:replay?12:7)*dt);
  camera.position.lerp(pos,blend);camera.lookAt(at);camera.updateMatrixWorld();
  if(mode==='play'&&!portrait){
   let extent=1;camera.fov=42;camera.updateProjectionMatrix();
   for(const x of [bounds.l-30,bounds.r+30])for(const y of [bounds.t,bounds.b]){const v=new T.Vector3(X(x),0,Z(y)).project(camera);extent=Math.max(extent,Math.abs(v.x)*1.035,Math.abs(v.y)*1.035)}
   wantFov=clamp(2*Math.atan(Math.tan(42*PI/360)*extent)*180/PI,42,85);
  }
  camera.fov=wantFov;camera.updateProjectionMatrix();renderer.render(scene,camera);return true;
 }catch(e){console.warn('Render fallback:',e.message);ready=false;container.classList.remove('ready');return false}
}
function end(){if(container)container.classList.remove('ready');ready=false;disposeWorld()}
window.Arena3D={begin,draw,end,preview,turnPreview,closePreview,get ready(){return ready}};
})();

