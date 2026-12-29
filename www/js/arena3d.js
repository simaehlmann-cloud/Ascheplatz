/* Ascheplatz: original, procedural 3D arcade arenas. No external images or network. */
(function(){
'use strict';
const T=window.THREE;if(T?.ColorManagement)T.ColorManagement.legacyMode=false;let renderer=null,scene=null,camera=null,field=null,players=new Map(),ball=null,halo=null,trail=[],particles=[],cones=[],tackleRing=null,container=null,ready=false,worldKey='',shadow=null;
const scale=.045, X=x=>(x-500)*scale,Z=y=>(y-309)*scale, PI=Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const palette={grass:{surface:0x286d42,margin:0x27463b,wall:0x30423c,light:0xfff3cf},ash:{surface:0xae6040,margin:0x604130,wall:0x685044,light:0xffdb9e},hall:{surface:0xc2985e,margin:0x323740,wall:0x344c61,light:0xd9e8ff},cage:{surface:0x526d69,margin:0x263e42,wall:0x365a5c,light:0xbce8ef}};
function mat(c,rough=.8){return new T.MeshStandardMaterial({color:c,roughness:rough})}
function mesh(g,m,x=0,y=0,z=0,parent=scene){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
function box(w,h,d,m,x,y,z,parent=scene){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent)}
function cyl(a,b,h,m,x,y,z,parent=scene){return mesh(new T.CylinderGeometry(a,b,h,10),m,x,y,z,parent)}
function line(a,b,m,parent=scene){const v=new T.Vector3(...a),w=new T.Vector3(...b),o=new T.Mesh(new T.CylinderGeometry(.035,.035,v.distanceTo(w),5),m);o.position.copy(v).add(w).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize());parent.add(o);return o}
function texture(id,format){const c=document.createElement('canvas');c.width=1024;c.height=576;const g=c.getContext('2d');const colors={grass:['#317d46','#367f4d','#235f39'],ash:['#c5784d','#b96740','#9d5436'],hall:['#c6975b','#d9ac69','#957345'],cage:['#59736e','#627b75','#425b58']}[id];g.fillStyle=colors[0];g.fillRect(0,0,1024,576);if(id==='grass'){for(let i=0;i<10;i++){g.fillStyle=i%2?colors[1]:colors[0];g.fillRect(i*102.4,0,102.4,576)}}else if(id==='hall'){for(let i=0;i<20;i++){g.fillStyle=i%2?colors[1]:colors[0];g.fillRect(0,i*29,1024,29);g.strokeStyle=colors[2];g.lineWidth=.8;g.beginPath();g.moveTo(0,i*29);g.lineTo(1024,i*29);g.stroke()}}let seed=741;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;for(let i=0;i<(id==='hall'?9000:25000);i++){g.globalAlpha=.07+rnd()*.15;g.fillStyle=rnd()>.5?colors[1]:colors[2];g.fillRect(rnd()*1024,rnd()*576,1+rnd()*3,1+rnd()*2)}g.globalAlpha=1;
g.strokeStyle='#f7ecd4';g.lineWidth=3.5;g.strokeRect(2,2,1020,572);g.beginPath();g.moveTo(512,0);g.lineTo(512,576);g.stroke();g.beginPath();g.ellipse(512,288,78,78,0,0,PI*2);g.stroke();g.fillStyle='#eee6cf';g.beginPath();g.arc(512,288,4,0,PI*2);g.fill();for(const x of [0,1024]){if(format==='duel'){g.strokeRect(x===0?0:950,230,74,116)}else{g.strokeRect(x===0?0:874,131,150,314);g.strokeRect(x===0?0:970,210,54,156)}}const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex}
function makeGoal(x,z,half){const group=new T.Group();scene.add(group);const white=mat(0xffffeb,.38),net=mat(0xd0e7e2,.9),back=x+Math.sign(x)*1.25,h=half<2.8?1.5:2.55;for(const z1 of [-half,half]){line([x,0,z+z1],[x,h,z+z1],white,group);line([x,h,z+z1],[back,h*.75,z+z1],white,group);line([back,0,z+z1],[back,h*.75,z+z1],white,group);line([x,0,z+z1],[back,0,z+z1],white,group)}line([x,h,z-half],[x,h,z+half],white,group);line([back,h*.75,z-half],[back,h*.75,z+half],white,group);
const geo=new T.BufferGeometry(),pts=[];const seg=(a,b)=>pts.push(...a,...b);for(let zz=z-half;zz<=z+half+.001;zz+=.4){seg([back,0,zz],[back,h*.75,zz]);seg([x,h,zz],[back,h*.75,zz])}for(let yy=0;yy<h*.75;yy+=.3)seg([back,yy,z-half],[back,yy,z+half]);for(const zz of [z-half,z+half])for(let xx=x;Math.abs(xx-x)<1.25;xx+=Math.sign(x)*.28)seg([xx,0,zz],[xx,h*(1-Math.abs(xx-x)*.2),zz]);geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));group.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0xbfd6d5,transparent:true,opacity:.35})));return group}
function spectators(id){const count=id==='hall'?72:36,group=new T.Group();scene.add(group);const bodies=new T.InstancedMesh(new T.CapsuleGeometry(.18,.28,3,6),mat(0xffffff),count),heads=new T.InstancedMesh(new T.SphereGeometry(.14,7,5),mat(0xffffff),count);const dummy=new T.Object3D(),colors=[0x557c88,0xe7aa67,0x83945d,0xc45c4f,0x435256,0xdedbc3],skins=[0xdba886,0x8c563d,0xbf865f];for(let i=0;i<count;i++){const row=Math.floor(i/36),x=-16.6+(i%36)*.95,z=id==='hall'?-12.5-row*.95:-13.2;const y=id==='hall'?1.1+row*.65:.67;dummy.position.set(x,y,z);dummy.rotation.y=Math.sin(i*3)*.35;dummy.updateMatrix();bodies.setMatrixAt(i,dummy.matrix);bodies.setColorAt(i,new T.Color(colors[i%colors.length]));dummy.position.y=y+.47;dummy.updateMatrix();heads.setMatrixAt(i,dummy.matrix);heads.setColorAt(i,new T.Color(skins[i%skins.length]))}group.add(bodies,heads)}
function fieldDetails(id,format){const p=palette[id],wall=mat(p.wall),rail=mat(0x758682,.6),dark=mat(0x14221f),accent=mat(0xc9f76a),white=mat(0xe4e5cf),orange=mat(0xfc9860);const half=19.575,deep=10.98;
box(53,.2,36,mat(p.margin),0,-.18,0);const curb=mat(id==='hall'?0x39464d:0x63594a);for(const z of [-11.7,11.7])box(41,.055,.16,curb,0,-.018,z);for(const x of [-20.4,20.4])box(.16,.055,23.5,curb,x,-.018,0);const surface=new T.MeshStandardMaterial({map:texture(id,format),roughness:.92});box(39.15,.1,21.96,surface,0,-.055,0);for(const xx of [-half,half])makeGoal(xx,0,(format==='duel'?45:86)*scale);
const boarded=id==='cage'||id==='hall',opening=(format==='duel'?45:86)*scale;if(boarded){for(const zz of [-deep-.2,deep+.2]){box(39.8,.75,.19,wall,0,.37,zz);box(39.8,.09,.26,accent,0,.8,zz)}for(const xx of [-half-.18,half+.18]){for(const zz of [-1,1])box(.18,.75,deep-opening,wall,xx,.37,zz*(deep+opening)/2)}}
if(id==='cage'){const points=[];for(const zz of [-deep-.28,deep+.28]){for(let x=-half;x<=half;x+=2.9)box(.1,3.8,.1,rail,x,1.9,zz);for(let x=-half;x<half;x+=.6)for(let y=.8;y<3.6;y+=.6){points.push(x,y,zz,x+.6,y+.6,zz,x,y+.6,zz,x+.6,y,zz)}line([-half,3.6,zz],[half,3.6,zz],rail)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));scene.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0x75908b,transparent:true,opacity:.32})));for(let i=0;i<7;i++){const x=-21+i*7;box(4,4+Math.sin(i)*1.5,2.5,mat(0x384a4c),x,2,-15);for(let j=0;j<4;j++)box(.3,.5,.04,accent,x-1.4+j*.8,2,-13.7)}}
else if(id==='hall'){for(const zz of [-14,14]){box(48,4.2,.35,wall,0,2.1,zz);for(let x=-23;x<23;x+=4)box(.35,4.7,.45,rail,x,2.35,zz)}for(let i=0;i<9;i++)box(3.2,.15,.65,new T.MeshBasicMaterial({color:0xd9f2f7}),-20+i*5,6,-12);for(let i=0;i<3;i++)box(42,.65,.95,mat(0x637b86),0,.3+i*.6,-12.1-i*.95)}
else {for(let i=0;i<12;i++){const x=-25+i*4.5,z=-15-Math.sin(i)*1.9;const tree=new T.Group();tree.position.set(x,0,z);scene.add(tree);cyl(.14,.25,2.2,mat(0x5d4935),0,1.1,0,tree);mesh(new T.IcosahedronGeometry(1.7,1),mat(id==='ash'?0x65744a:0x3f714c),0,2.9,0,tree);mesh(new T.IcosahedronGeometry(1.1,0),mat(0x68884f),.5,3.7,0,tree)}for(const zz of [-deep-1.4,deep+1.4]){box(12,.32,1,wall,0,.16,zz);for(let j=0;j<6;j++)box(1.3,.28,.84,mat(j%2?0x9a8d64:0x738a55),-4.5+j*1.8,.43,zz)}for(const xx of [-half,half])for(const zz of [-deep,deep]){cyl(.03,.04,1.2,white,xx,.6,zz);const f=box(.48,.35,.035,orange,xx+.22,1.05,zz);f.rotation.y=.35}}
if(id==='ash'||id==='cage'){
 const brick=mat(0x9b624c),trim=mat(0xe4b48a),glass=mat(0x263d52),windows=[],frames=[];
 for(let i=0;i<8;i++){const x=-25+i*7,h=6+(i%3)*1.6;box(6.7,h,3,brick,x,h/2,-20);box(6.9,.25,3.2,trim,x,h,-20);for(let y=1.4;y<h-.5;y+=1.65)for(let j=-2;j<=2;j+=2){frames.push([x+j,y,-18.45]);windows.push([x+j,y,-18.36])}}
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
 const look=p.look||{},team=p.team,col=p.gk?(team===0?0x42c7e9:0xffcb61):team===0?(look.shirt||'#d4fc61'):0xfc7659;
 const ramp=new T.DataTexture(new Uint8Array([75,75,75,255,170,170,170,255,238,238,238,255,255,255,255,255]),4,1,T.RGBAFormat);
 ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true;
 const toon=c=>new T.MeshToonMaterial({color:c,gradientMap:ramp});
 const skin=toon(look.skin||(team===0?0xc68a60:0xc39072)),hair=toon(look.hair||0x31251d),shirt=toon(col),short=toon(team===0?0x183a40:0x492c3c),shoe=toon(0x17202b),white=toon(0xf4eedc),trim=toon(team===0?0x1e5260:0xffdc83),ink=new T.MeshBasicMaterial({color:0x15222e,side:T.BackSide});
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
 const contact=mesh(new T.CircleGeometry(.49,24),new T.MeshBasicMaterial({color:0x101915,transparent:true,opacity:.27,depthWrite:false}),.08,.025,.11,group);contact.rotation.x=-PI/2;contact.scale.y=.76;
 return {group,body,limbs,ring,marker,x:p.x,y:p.y,walk:0,last:null,pace:0,child};
}
function disposeObject(root){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material]))materials.add(m)});
 for(const m of materials){if(m.map)textures.add(m.map);if(m.gradientMap)textures.add(m.gradientMap);m.dispose()}
 for(const t of textures)t.dispose();for(const g of geometries)g.dispose();
}
function disposeWorld(){if(!scene)return;disposeObject(scene);scene=null;players.clear();trail=[];particles=[];cones=[];tackleRing=null}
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
function setup(g){disposeWorld();const col=palette[g.cfg.field]||palette.grass;scene=new T.Scene();scene.background=new T.Color(g.cfg.field==='hall'?0x25303a:0x87b9c9);scene.fog=new T.Fog(scene.background,65,112);camera=new T.PerspectiveCamera(42,1.62,.1,180);camera.position.set(0,30,29);camera.lookAt(0,0,0);scene.add(new T.HemisphereLight(0xfff5df,0x354c40,.92));const light=new T.DirectionalLight(col.light,1.22);light.position.set(-16,25,11);scene.add(light);const before=new Set(scene.children);fieldDetails(g.cfg.field,g.cfg.drill&&['penalty','shot','free'].includes(g.cfg.drill)?'team':g.cfg.format);if(g.bounds){const arena=new T.Group();for(const item of scene.children.slice())if(!before.has(item)){scene.remove(item);arena.add(item)}arena.scale.set((g.bounds.r-g.bounds.l)/870,1,(g.bounds.b-g.bounds.t)/488);scene.add(arena)}if(g.cones){for(const c of g.cones){const item=new T.Group();item.position.set(X(c.x),0,Z(c.y));scene.add(item);mesh(new T.ConeGeometry(.22,.6,12),mat(0xff9f4c),0,.3,0,item);box(.57,.06,.57,mat(0x282e27),0,.03,0,item);const halo=mesh(new T.RingGeometry(1.05,1.12,28),new T.MeshBasicMaterial({color:0xe9ff75,side:T.DoubleSide,transparent:true,opacity:.8}),0,.05,0,item);halo.rotation.x=-PI/2;cones.push({item,halo})}}if(g.cfg.drill==='tackle'){tackleRing=mesh(new T.RingGeometry(.95,1.0,40),new T.MeshBasicMaterial({color:0xd9fc72,side:T.DoubleSide,transparent:true,opacity:.55}),0,.05,0);tackleRing.rotation.x=-PI/2;}ball=mesh(new T.SphereGeometry(.36,16,12),mat(0xfffff2,.45),0,.31,0);shadow=mesh(new T.CircleGeometry(.36,20),new T.MeshBasicMaterial({color:0x101715,transparent:true,opacity:.38,depthWrite:false}),0,.04,0);shadow.rotation.x=-PI/2;const spot=mat(0x252a28);for(const v of [[0,.29,0],[.26,.08,.08],[-.26,.06,-.1],[.05,-.10,.28],[-.06,-.08,-.28]]){const p=mesh(new T.SphereGeometry(.098,8,6),spot,...v,ball);p.position.normalize().multiplyScalar(.315)}halo=mesh(new T.SphereGeometry(.48,16,12),new T.MeshBasicMaterial({color:0xf8ff75,transparent:true,opacity:.18}),0,.35,0);for(let i=0;i<14;i++){const o=mesh(new T.SphereGeometry(.13,8,6),new T.MeshBasicMaterial({color:0xffed66,transparent:true,opacity:0}),0,0,0);trail.push(o)}for(let i=0;i<32;i++)particles.push(mesh(new T.SphereGeometry(.065,5,4),new T.MeshBasicMaterial({color:0xe1b270,transparent:true,opacity:0}),0,0,0));worldKey=g.cfg.field+'|'+g.cfg.format+'|'+(g.cfg.drill||'')}
function begin(g){if(!T)return false;container=document.getElementById('webgl');if(!container)return false;try{if(!renderer){renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;container.appendChild(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;container.classList.remove('ready')});renderer.domElement.addEventListener('webglcontextrestored',()=>{renderer.dispose();renderer.domElement.remove();renderer=null;ready=false})}setup(g);ready=true;container.classList.add('ready');return true}catch(e){console.warn('3D fallback:',e.message);ready=false;container.classList.remove('ready');return false}}
function draw(g){if(!ready||!renderer||!scene)return false;try{const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return false;const size=renderer.getSize(new T.Vector2());if(size.x!==w||size.y!==h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}const live=new Set(g.players.map(p=>p.id));for(const [id,p] of players)if(!live.has(id)){scene.remove(p.group);disposeObject(p.group);players.delete(id)}for(const p of g.players){let a=players.get(p.id);if(!a){a=character(p);players.set(p.id,a)}const dx=p.x-a.x,dy=p.y-a.y,m=Math.hypot(dx,dy);const dt=a.last===null?0:clamp(g.elapsed-a.last,0,.2);a.last=g.elapsed;
if(m<60)a.walk+=m*.083;
if(dt>0)a.pace+=(clamp(m/(dt*225),0,1)-a.pace)*(1-Math.exp(-16*dt));a.x=p.x;a.y=p.y;a.group.position.set(X(p.x),0,Z(p.y));a.group.rotation.y=Math.atan2(p.dx,p.dy);const run=g.cinematic?0:a.pace,f=g.cinematic?.type==='goal'?Math.sin(g.cinematic.t*13):Math.sin(a.walk);a.body.position.y=g.cinematic?.type==='goal'&&p.team===g.cinematic.team?Math.max(0,Math.sin(g.cinematic.t*10))*.19:Math.abs(f)*run*.1;a.body.rotation.x=p.slide>0?-.95:p.skill>0?.23:run*.12;for(const l of a.limbs){l.leg.rotation.x=f*l.side*run*.83-.22*run;
 l.knee.rotation.x=run*(.18+Math.max(0,Math.cos(a.walk)*l.side)*1.12);
 l.elbow.rotation.x=-.16-.85*run;l.arm.rotation.x=-f*l.side*run*.8+.36*run;l.arm.rotation.z=g.cinematic?.type==='goal'&&p.team===g.cinematic.team?l.side*2.15:l.side*.15}a.body.rotation.z=0;a.body.rotation.y=0;a.body.position.z=0;if(p.actionT>0&&g.cinematic?.type!=='goal'){const t=p.actionT,act=p.action;if(act==='shot'||act==='pass'||act==='power'){const swing=Math.sin(Math.min(1,t/(act==='power'?.58:.32))*PI);a.limbs[1].leg.rotation.x=-1.65*swing;a.limbs[1].knee.rotation.x=.1;a.limbs[0].leg.rotation.x=.22;a.body.rotation.x=.36*swing;a.limbs[1].arm.rotation.z=-.65*swing;a.limbs[0].arm.rotation.z=.65*swing;if(act==='power')a.body.position.y=.36*swing}else if(act==='slide'){a.body.rotation.x=-1.22;a.body.position.y=.12;a.limbs[0].knee.rotation.x=.6;a.limbs[1].knee.rotation.x=.1;a.body.position.z=-.3;a.limbs[0].leg.rotation.x=-.35;a.limbs[1].leg.rotation.x=-.26;a.limbs[0].arm.rotation.z=.7;a.limbs[1].arm.rotation.z=-.7}else if(act==='trick'||act==='hook'){const f=Math.sin(t/.42*PI);a.body.rotation.y=(act==='hook'?1:-1)*f*1.6;a.body.rotation.z=.23*f;a.limbs[0].leg.rotation.x=-.8*f;a.limbs[1].leg.rotation.x=.4*f}else if(act==='save'){a.body.rotation.z=.65*Math.sin(t/.45*PI);for(const l of a.limbs)l.arm.rotation.z=l.side*2.35}else if(act==='bump'){a.body.rotation.z=.25*Math.sin(t/.28*PI);a.body.rotation.x=.25}}a.ring.visible=true;a.ring.material.opacity=p.id===g.active?.95:.63;a.ring.scale.setScalar(p.id===g.active?1.18:.85);a.marker.visible=p.id===g.active;a.marker.position.y=2.4+Math.sin(g.elapsed*6)*.08}
for(let i=0;i<cones.length;i++)cones[i].halo.visible=i===g.drillCount;if(tackleRing){const opponent=g.players.find(p=>p.team===1),me=g.players.find(p=>p.team===0);tackleRing.visible=!!opponent&&!g.done&&!g.tackleReset;if(opponent&&me){tackleRing.position.set(X(opponent.x),.06,Z(opponent.y));const d=(g.drillCount%2===0?54+(me.stats[2]-40)*.47:33+(me.stats[2]-40)*.24)*scale;tackleRing.scale.setScalar(d)}}const cine=g.cinematic,replay=cine?.type==='goal'&&cine.t<.95&&cine.replay?.length>5;const b=replay?{...g.ball,...cine.replay[Math.min(cine.replay.length-1,Math.floor(cine.t/.95*cine.replay.length))],power:cine.replay[Math.min(cine.replay.length-1,Math.floor(cine.t/.95*cine.replay.length))].p?1:0}:g.ball;const height=.36+(b.z||0)*scale;ball.position.set(X(b.x),height,Z(b.y));if(ball.userData.prev){ball.rotation.x+=(b.y-ball.userData.prev.y)*scale/.36;ball.rotation.z-=(b.x-ball.userData.prev.x)*scale/.36}
ball.userData.prev={x:b.x,y:b.y};shadow.position.set(X(b.x),.04,Z(b.y));shadow.material.opacity=.45/(1+height*.48);halo.position.copy(ball.position);halo.visible=b.power>0;halo.scale.setScalar(1+Math.sin(g.elapsed*23)*.2);trail.forEach((o,i)=>{const a=g.trail[g.trail.length-1-i];o.visible=!!a;if(a){o.position.set(X(a.x),.36+(a.z||0)*scale,Z(a.y));o.material.opacity=(1-i/trail.length)*(a.p?.78:.3);o.material.color.setHex(a.p?0xf9ff6d:0xf8f3df);o.scale.setScalar(1-i*.04)}});particles.forEach((o,i)=>{const a=g.particles[i];o.visible=!!a;if(a){o.position.set(X(a.x),.16+Math.min(.5,a.t),Z(a.y));o.material.opacity=clamp(a.t,0,.8)}});
const active=g.players.find(p=>p.id===g.active);const goalTarget=cine&&cine.type==='goal'?X(cine.x):0;const power=g.powerFlash>0&&!cine,concentrate=cine?.type==='goal'||power;let tx=replay?X(b.x)*.6:cine?.type==='goal'?goalTarget*.52:clamp(X(b.x)*.18,-4,4),ty=concentrate?17:25,tz=concentrate?19:28;if(cine?.type==='intro'){ty=26+4*Math.min(1,cine.t);tz=25+4*Math.min(1,cine.t)}const frame=g.bounds?Math.max(.82,(g.bounds.r-g.bounds.l)/870):1;const fit=Math.max(1,1.62/camera.aspect);camera.position.lerp(new T.Vector3(tx,ty*frame*fit,tz*frame*fit),.065);camera.lookAt(replay?X(b.x)*.6:cine?.type==='goal'?goalTarget*.45:tx*.48,0,clamp(Z(b.y)*.08,-.8,.8));camera.updateMatrixWorld();
let wantFov=42;
if(!concentrate&&cine?.type!=='intro'){
 const bounds=g.bounds||{l:65,r:935,t:65,b:553};let extent=1;
 // Project pitch corners and goal tops using the base FOV. The camera can stay low
 // and close without cropping the defending side, even on a narrow phone.
 camera.fov=42;camera.updateProjectionMatrix();
 for(const x of [bounds.l-30,bounds.r+30])for(const y of [bounds.t,bounds.b]){const v=new T.Vector3(X(x),0,Z(y)).project(camera);extent=Math.max(extent,Math.abs(v.x)*1.035,Math.abs(v.y)*1.035)}
 wantFov=clamp(2*Math.atan(Math.tan(42*PI/360)*extent)*180/PI,42,85);
}
camera.fov=wantFov;camera.updateProjectionMatrix();
renderer.render(scene,camera);return true}catch(e){console.warn('Render fallback:',e.message);ready=false;container.classList.remove('ready');return false}}
function end(){if(container)container.classList.remove('ready');ready=false;disposeWorld()}
window.Arena3D={begin,draw,end,preview,turnPreview,closePreview,get ready(){return ready}};
})();

