// The seamless player: one skinned mesh from Blender (grafik/figur.py) with
// soft joints, a normal map and baked shade. Same joints as StreetRig, so every
// pose of the match drives it unchanged.
(function(T,data){
'use strict';
if(!data)return;
const HEAD=.84,LIFT=.240,ARM=50*Math.PI/180,LEG=5*Math.PI/180;
const NAMES=['root','hips','Lhip','Lknee','Lank','Rhip','Rknee','Rank','spine','Lsh','Lel','Rsh','Rel','head','LhipH','LkneeH','RhipH','RkneeH','LshH','LelH','RshH','RelH','jaw','Leye','Reye','Llid','Rlid','Lbrow','Rbrow','Lsmile','Rsmile','tail','Ltail','Rtail'];
// skin, jersey, shorts, sock, boot, sole, hair, brow, eye, teeth, hat, hat trim, metal, glove, band, lash
const ROUGH=[.56,.80,.74,.86,.34,.42,.50,.70,.10,.25,.72,.72,.24,.62,.60,.50],KINDS=16;
let normal,mask;
const raw=(b,A)=>new A(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer);
const unpacked=new Map();
function unpack(key,d,kind){
 if(unpacked.has(key))return unpacked.get(key);
 const p=Float32Array.from(raw(d.p,Int16Array),v=>v/16000),n=p.length/3,worn=kind!==undefined,t=raw(d.t,worn?Uint8Array:Uint16Array);
 const m={n,p,normal:raw(d.n,Int8Array),t:worn?Uint16Array.from(t,v=>v*257):t,i:raw(d.i,Uint16Array),k:worn?new Uint8Array(n).fill(kind):raw(d.k,Uint8Array)};
 if(d.b!==undefined){m.j=new Uint8Array(n*4);m.w=new Uint8Array(n*4);for(let i=0;i<n;i++){m.j[i*4]=d.b;m.w[i*4]=255}}
 else{m.j=raw(d.j,Uint8Array);m.w=raw(d.w,Uint8Array)}
  // Only cropped sides fade into the skin.
 m.long=kind===6&&!/h_(sweep|buzz|iro)/.test(key);unpacked.set(key,m);return m;
}
// What this player wears, as names of the pieces from grafik/figur_teile.py.
function wardrobe(F){
 const hat={flame:'cap',neon:'beanie'}[F.hat]||F.hat,cover=['cap','reverse','beanie','bucket'].includes(hat)?hat:'';
 const list=['h_'+F.hair,'t_'+F.hair];if(!cover||F.hair==='zoepfe')list.push('b_'+F.hair);
 if(cover)list.push('x_'+cover,'y_'+cover,'z_'+cover);
 if(F.neck==='gold'||F.neck==='silver'||F.neck==='ice')list.push('chain');
 if(F.ears==='hoops'||F.ears==='studs')list.push(F.ears);
 if(F.keeper)list.push('glove','cuff');if(F.number===10)list.push('band');if(F.gender==='f')list.push('lash');
 return{cover,list:list.filter(n=>data.worn[n])};
}
const step=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
// Build, age and gender reshape the one sculpture; the joints move along.
function shape(F){
 const wide=(F.width||1)-1,young=F.age==='Kind'?1:F.age==='Jugendlich'?.42:0,fem=F.gender==='f',torso=(1+wide*.62)*(1-.07*young)*(fem?.92:1);
 return{wide,young,fem,torso,depth:1+wide*.50,hips:(1+wide*.50)*(fem?1.05:1),leg:1+wide*.42-(fem?.03:0),arm:1+wide*.42-(fem?.07:0),
  sh:.205*(torso-1),hip:.095*wide*.42+(fem?.003:0),belly:Math.max(0,wide)*.11};
}
const S50=Math.sin(ARM),C50=Math.cos(ARM),T5=Math.tan(LEG),SKULL=[0,.030,-.022],ROUND=[.216,.205,.226];
const KINDOF=NAMES.map(n=>/hip|knee|ank/.test(n)?1:/sh|el/.test(n)&&n!=='Lsmile'&&n!=='Rsmile'?2:n==='spine'?3:n==='hips'||n==='root'?4:5);
function reshape(m,S,cover){
 const plain=!S.wide&&!S.young&&!S.fem,out=Float32Array.from(m.p);
 for(let i=0;i<m.n;i++){
  let x=m.p[i*3],y=m.p[i*3+1],z=m.p[i*3+2];
  if(cover&&m.k[i]===6||cover&&m.k[i]===13&&y>1.5){
   // Hair goes flat under a hat and stays full below its rim.
   const v=[x/HEAD-SKULL[0],(y-1.4)/HEAD-LIFT-SKULL[1],z/HEAD-SKULL[2]],wy=v[1]+SKULL[1],wz=v[2]+SKULL[2];
   const rim=cover==='bucket'?.085:cover==='beanie'?.080+.05*wz:cover==='reverse'?.088-.10*(wz+.094):.088+.10*(wz-.05);
   const far=Math.hypot(v[0]/ROUND[0],v[1]/ROUND[1],v[2]/ROUND[2]),on=step(rim-.055,rim+.005,wy),k=far>1.03?1+(1.03/far-1)*on:1;
   x=(v[0]*k+SKULL[0])*HEAD;y=(v[1]*k+SKULL[1]+LIFT)*HEAD+1.4;z=(v[2]*k+SKULL[2])*HEAD;
  }
  if(!plain){
   const s=x<0?-1:1,ax=Math.abs(x);let X=0,Y=0,Z=0;
   for(let c=0;c<4;c++){
    const w=m.w[i*4+c]/255;if(!w)continue;let a=ax,b=y,d=z;
    switch(KINDOF[m.j[i*4+c]]){
     case 1:{const axis=.095+(.78-y)*T5,g=1+(S.leg-1)*(.35+.65*step(.10,.30,y));a=axis+(ax-axis)*g+S.hip;d=z*g;break}
     case 2:{const u=ax-.205,v=y-1.25,l=u*S50-v*C50,q=u*C50+v*S50,g=1+(S.arm-1)*(1-.55*step(.44,.54,l));a=.205+l*S50+q*g*C50+S.sh;b=1.25-l*C50+q*g*S50;d=z*g;break}
     case 3:{const t=1-.6*step(1.27,1.37,y),waist=S.fem?1-.07*Math.exp(-(((y-.99)/.10)**2)):1;a=ax*(1+(S.torso-1)*t)*waist;d=z*(1+(S.depth-1)*t)+S.belly*Math.exp(-(((y-.96)/.15)**2))*step(0,.08,z);break}
     case 4:{a=ax*S.hips;d=z*S.depth+S.belly*Math.exp(-(((y-.96)/.15)**2))*step(0,.08,z);break}
     default:if(S.fem)a=ax*(1-.07*step(1.60,1.47,y)*step(1.38,1.44,y));
    }
    X+=a*w;Y+=b*w;Z+=d*w;
   }
   x=s*X;y=Y;z=Z;
  }
  out[i*3]=x;out[i*3+1]=y;out[i*3+2]=z;
 }
 return out;
}
const dressed=new Map();
// One geometry per look and level of detail; team-mates with equal looks share it.
function tailor(F,lod){
 const {cover,list}=wardrobe(F),S=shape(F),key=[lod,cover,S.wide,S.young,S.fem,...list].join();
 if(dressed.has(key)){const g=dressed.get(key);dressed.delete(key);dressed.set(key,g);return g}
 const set=[unpack('body'+lod,data.body[lod]),...list.map(n=>unpack(n+lod,data.worn[n].lod[lod],data.worn[n].kind))];
 let n=0,t=0;for(const m of set){n+=m.n;t+=m.i.length}
 const P=new Float32Array(n*3),N=new Int8Array(n*4),U=new Uint16Array(n*2),J=new Uint8Array(n*4),W=new Uint8Array(n*4),K=new Uint8Array(n*4),I=new Uint16Array(t);
 n=t=0;
 for(const m of set){
  P.set(reshape(m,S,cover),n*3);U.set(m.t,n*2);if(m.long)for(let i=0;i<m.n;i++)U[(n+i)*2+1]=0;J.set(m.j,n*4);W.set(m.w,n*4);
  for(let i=0;i<m.n;i++){N[(n+i)*4]=m.normal[i*3];N[(n+i)*4+1]=m.normal[i*3+1];N[(n+i)*4+2]=m.normal[i*3+2];K[(n+i)*4]=m.k[i]}
  for(let i=0;i<m.i.length;i++)I[t+i]=m.i[i]+n;n+=m.n;t+=m.i.length;
 }
 const g=new T.BufferGeometry(),B=(name,a,s,norm)=>g.setAttribute(name,new T.BufferAttribute(a,s,norm));
 B('position',P,3);g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(N,4),3,0,true));B('uv',U,2,true);B('skinIndex',J,4);B('skinWeight',W,4,true);
 g.setAttribute('kind',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(K,4),1,0,false));g.setIndex(new T.BufferAttribute(I,1));
 dressed.set(key,g);if(dressed.size>40)dressed.delete(dressed.keys().next().value);return g;
}
function picture(b){
 const t=new T.Texture();t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;if(typeof Image==='undefined')return t;
 const img=new Image();img.onload=()=>{t.image=img;t.needsUpdate=true;setTimeout(()=>window.Arena3D?.refreshPreview?.(),0)};img.src='data:image/webp;base64,'+b;return t;
}
// Decoded at launch, long before the first figure is drawn.
normal=picture(data.normal);mask=picture(data.mask);
function cloth(rig){
 const F=rig.fig,c=v=>new T.Color(v),light=(h=>{const k=c(h);return k.r*.3+k.g*.6+k.b*.1})(F.jersey);
 const trim=light>.6?'#1f6fd6':'#ffffff',skin=c(F.skin),hair=c(F.hairCol);
 const hatA=c(F.hat==='flame'?'#ff3e16':F.hat==='neon'?'#d9ff3a':'#1c3050'),metal=c(F.neck==='ice'?'#56f5ff':F.neck==='silver'||F.neck!=='gold'&&F.ears==='studs'?'#dbeefa':'#ffc64a');
 const base=[skin,c(F.jersey),c(F.shorts),c(F.jersey),c(F.shoe.c),c('#26232e'),hair,hair.clone().multiplyScalar(.8),c('#f4f1ea'),c('#fff6e6'),hatA,c(F.jersey),metal,c(trim),c('#ff922f'),c('#120c10')];
 const one=[new T.Color(Math.min(1,skin.r*1.12),skin.g*.66,skin.b*.60),c(F.shorts),c(F.accent||F.shoe.a),c(F.shorts),c(F.shoe.a),c(F.shoe.a),skin.clone().multiplyScalar(.75),hair,c(rig.iris||'#5d3a1c'),c('#fff6e6'),hatA,c(F.jersey),metal,c(trim),c('#ff922f'),c('#120c10')];
 const two=[skin.clone().multiplyScalar(.16),c(F.accent||F.shoe.a),c(trim),c(trim),c(F.shoe.a),c(F.shoe.a),hair.clone().multiplyScalar(.5),hair,c('#0a0709'),c('#fff6e6'),hatA,c(F.jersey),metal,c(trim),c('#ff922f'),c('#120c10')];
 const m=new T.MeshStandardMaterial({roughness:.6});m.defines={USE_UV:''};
 const num=m.userData.number=rig.number();rig.cloth={value:new T.Vector2()};rig.wear={value:new T.Vector3()};
 const paint=m.userData.paint={uNormal:{value:normal},uMask:{value:mask},uNum:{value:num},uStride:rig.cloth,uWear:rig.wear,uBase:{value:base},uOne:{value:one},uTwo:{value:two},uRough:{value:ROUGH}};
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,paint);
  sh.vertexShader=`attribute float kind;uniform vec3 uBase[${KINDS}],uOne[${KINDS}],uTwo[${KINDS}];uniform float uRough[${KINDS}];uniform vec2 uStride;
varying vec2 vAt;varying vec3 vBase,vOne,vTwo,vBind,vSelf;varying vec2 vKind;varying mat3 vTurn;\n`+sh.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
 int id=int(kind+.5);vAt=uv;vBind=position;vSelf=normal;vBase=uBase[id];vOne=uOne[id];vTwo=uTwo[id];vKind=vec2(kind,uRough[id]);
 if(id==2){float hem=1.-smoothstep(.54,.72,position.y);transformed.z+=hem*(.003+.010*uStride.y)*sin(24.*position.x+2.*uStride.x);}
 if(id==1){float hem=1.-smoothstep(.75,.95,position.y);transformed.x+=hem*.006*uStride.y*sin(17.*position.y+2.*uStride.x);}`)
   .replace('#include <skinnormal_vertex>',`#include <skinnormal_vertex>
 #ifdef USE_SKINNING
 vTurn=normalMatrix*mat3(skinMatrix);
 #else
 vTurn=normalMatrix;
 #endif`);
  sh.fragmentShader=`uniform sampler2D uNormal,uMask,uNum;uniform vec3 uWear;
varying vec2 vAt;varying vec3 vBase,vOne,vTwo,vBind,vSelf;varying vec2 vKind;varying mat3 vTurn;\n`+sh.fragmentShader
   .replace('#include <map_fragment>',`
 int id=int(vKind.x+.5);bool isHair=id==6||id>9;
 vec3 mk=texture2D(uMask,vAt).rgb,bindN=isHair?normalize(vSelf):normalize(texture2D(uNormal,vAt).xyz*2.-1.);
 if(isHair)mk=vec3(vAt,0.);
 float shade=isHair?min(1.,mix(.35,1.,mk.r)+.5*mk.g):mk.r;
 vec3 tone=mix(vBase,vOne,id==6?.15*smoothstep(.2,1.,mk.g):mk.g);
 tone=mix(tone,id==0&&vBind.y<1.54&&vBind.y>1.4?vec3(.075,.010,.014):vTwo,mk.b);
 if(id==1&&abs(bindN.z)>.25&&vBind.y<1.27){
  vec2 q=vec2(bindN.z>0.?vBind.x:-vBind.x,vBind.y-1.085)/(bindN.z>0.?.235:.285)+.5;
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 ink=texture2D(uNum,q);tone=mix(tone,ink.rgb,ink.a*.94);}
 }
 if(id==1||id==2||id==3){
  if(id==1){float way=vBind.x*.9+vBind.y*1.5;tone*=1.-.075*smoothstep(.42,.58,abs(fract(way*11.)*2.-1.))*(1.-mk.g);}
  // Knitted mesh, only where the camera is close enough to resolve it.
  vec2 k=vBind.xy*vec2(620.,620.)+vBind.z*310.;float fine=1.-smoothstep(.5,1.8,max(fwidth(k.x),fwidth(k.y)));
  tone*=1.-.16*fine*(.5+.5*sin(k.x)*sin(k.y));
 }
 if(id==8){
  tone*=mix(.62,1.,shade);
 }
 diffuseColor.rgb=tone;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.08,vKind.y-.25*uWear.y*step(vKind.y,.9));if(id==0)roughnessFactor+=.14*(1.-shade);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=id==12?.72:0.;')
   .replace('#include <normal_fragment_maps>','normal=normalize(vTurn*bindN);')
   .replace('#include <aomap_fragment>',`
 float occ=mix(shade,1.,id==8?.5:.0);
 reflectedLight.indirectDiffuse*=occ;reflectedLight.indirectSpecular*=occ*occ;
 reflectedLight.directDiffuse*=mix(.55,1.,occ);reflectedLight.directSpecular*=occ;`)
   .replace('#include <output_fragment>',`
 {
  float face=clamp(dot(normal,normalize(vViewPosition)),0.,1.),rim=pow(1.-face,2.6),key=dot(normal,vec3(-.44,.78,.44));
  if(id==0){
   // Light travels through skin: the terminator turns warm.
   float turn=1.-abs(smoothstep(-.55,.75,key)*2.-1.);
   outgoingLight+=diffuseColor.rgb*vec3(.26,.065,.03)*turn*shade;
   outgoingLight+=(diffuseColor.rgb*.45+vec3(.07,.035,.02))*rim*(.3+.7*clamp(normal.y*.6+.4,0.,1.))*shade;
  }else if(id==1||id==2||id==3||id==10||id==11){
   outgoingLight+=(diffuseColor.rgb*.55+vec3(.05))*pow(1.-face,2.)*(.35+.65*clamp(normal.y*.6+.4,0.,1.))*shade;
  }else if(id==6){
   float band=pow(max(0.,1.-abs(bindN.y-.62)*2.4),3.);
   outgoingLight+=(diffuseColor.rgb*1.4+vec3(.045))*(band*.55+rim*.8)*shade*(1.-.75*mk.g);
  }else if(id==8){
   vec2 e=vec2(abs(vBind.x)-.0764,vBind.y-1.597)*vec2(sign(vBind.x),1.);
   outgoingLight=outgoingLight*.92+1.15*smoothstep(.0078,.0060,length(e-vec2(-.0105,.0135)))+.35*smoothstep(.0045,.0030,length(e-vec2(.0105,-.0110)));
  }else outgoingLight+=(diffuseColor.rgb*.5+vec3(.07))*rim*shade;
  float grime=(1.-smoothstep(.12,1.0,vBind.y))*uWear.x;
  vec2 speck=floor(vBind.xy*64.+vBind.z*37.);float stain=fract(52.982*fract(dot(speck,vec2(.06711,.005837))));
  outgoingLight=mix(outgoingLight,mix(vec3(.067,.093,.069),vec3(.39,.115,.049),uWear.z),grime*(.18+.5*smoothstep(.74,.9,stain)));
  outgoingLight+=vec3(.13,.21,.29)*uWear.y*pow(1.-face,3.);
 }
 #include <output_fragment>`);
 };
 m.customProgramCacheKey=()=>'street-body';return m;
}
const clips={},qa=new T.Quaternion(),qb=new T.Quaternion(),qs=[new T.Quaternion(),new T.Quaternion()];
function clip(id){return clips[id]||(clips[id]={...data.run[id],q:Float32Array.from(raw(data.run[id].q,Int16Array),v=>v/32000)})}
class SeamlessRig{
 constructor(scene,player,preview){
  // Colours, number and choices come from the same place as before.
  this.T=T;this.scene=scene;this.fig=window.Street3D.figure(player);this.iris=(player.look||{}).iris;
  const J={},g=(parent,x,y,z)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o};
  const root=g(scene,0,0,0);J.hips=g(root,0,.8,0);
  const S=shape(this.fig);
  const leg=s=>{const hip=g(J.hips,s*(.095+S.hip),-.02,0),knee=g(hip,0,-.37,0),ank=g(knee,0,-.36,0);return{hip,knee,ank}};
  const Lg=leg(1),Rg=leg(-1);J.spine=g(J.hips,0,.06,0);
  const arm=s=>{const sh=g(J.spine,s*(.205+S.sh),.39,0),el=g(sh,0,-.27,0);return{sh,el}};
  const La=arm(1),Ra=arm(-1);J.head=g(J.spine,0,.54,0);
  const head=g(J.head,0,LIFT*HEAD,0);head.scale.setScalar(HEAD);
  const f=(x,y,z)=>g(head,x,y,z),jaw=f(0,-.055,-.01),eyeL=f(.091,-.006,.134),eyeR=f(-.091,-.006,.134),lidL=f(.091,-.006,.134),lidR=f(-.091,-.006,.134),browL=f(.085,.076,.17),browR=f(-.085,.076,.17),smileL=f(.082,-.134,.16),smileR=f(-.082,-.134,.16);
  const tail=f(0,.139,-.230),tailL=f(.204,-.005,-.120),tailR=f(-.204,-.005,-.120);
  // A joint halfway between its neighbours keeps elbows, knees and shoulders full.
  const rest=new T.Quaternion(),half=(joint,bind)=>{
   const h=new T.Group(),inv=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-bind);joint.parent.add(h);h.position.copy(joint.position);
   const real=h.updateMatrixWorld;h.updateMatrixWorld=function(force){this.position.copy(joint.position);rest.copy(joint.quaternion).multiply(inv);this.quaternion.identity().slerp(rest,.5);real.call(this,force)};
   return h;
  };
  const by={root,hips:J.hips,spine:J.spine,head:head,Lhip:Lg.hip,Lknee:Lg.knee,Lank:Lg.ank,Rhip:Rg.hip,Rknee:Rg.knee,Rank:Rg.ank,Lsh:La.sh,Lel:La.el,Rsh:Ra.sh,Rel:Ra.el,
   LhipH:half(Lg.hip,LEG),RhipH:half(Rg.hip,-LEG),LkneeH:half(Lg.knee,0),RkneeH:half(Rg.knee,0),LshH:half(La.sh,ARM),RshH:half(Ra.sh,-ARM),LelH:half(La.el,0),RelH:half(Ra.el,0),
   jaw,Leye:eyeL,Reye:eyeR,Llid:lidL,Rlid:lidR,Lbrow:browL,Rbrow:browR,Lsmile:smileL,Rsmile:smileR,tail,Ltail:tailL,Rtail:tailR};
  this.ch={root,J,Lg,Rg,La,Ra,head,face:{eyes:[new T.Group(),new T.Group()],brows:[new T.Group(),new T.Group()],smile:new T.Group(),open:new T.Group(),o:new T.Group(),teeth:new T.Group()},hair:{sway:[tail,tailL,tailR]}};this.soft={jaw,eyeL,eyeR,lidL,lidR,browL,browR,smileL,smileR};this.root=root;
  const bones=NAMES.map(n=>by[n]);
  La.sh.rotation.z=ARM;Ra.sh.rotation.z=-ARM;Lg.hip.rotation.z=LEG;Rg.hip.rotation.z=-LEG;
  const spot=scene.matrixWorld.clone();scene.updateMatrixWorld(true);
  const back=scene.matrixWorld.clone().invert(),inverses=bones.map(b=>new T.Matrix4().multiplyMatrices(back,b.matrixWorld).invert());
  for(const o of [La.sh,Ra.sh,Lg.hip,Rg.hip])o.rotation.z=0;
  J.head.scale.setScalar(1+.135*S.young);
  const skel=new T.Skeleton(bones,inverses),fine=tailor(this.fig,0),plain=tailor(this.fig,1);
  const put=(mat,name,geo=plain)=>{const s=new T.SkinnedMesh(geo,mat);s.name=name;s.frustumCulled=false;root.add(s);s.bind(skel,new T.Matrix4());return s};
  this.cloth={value:new T.Vector2()};
  const kit=put(cloth(this),'street-kit',fine);kit.userData.fine=fine;let near=true;
  kit.onBeforeRender=(renderer,world,camera)=>{
   this.look();if(preview)return;
   // The plain level takes over once the player is small in the picture.
   const e=root.matrixWorld.elements,c=camera.matrixWorld.elements,size=1.5*camera.projectionMatrix.elements[5]*e[5]/Math.max(.1,Math.hypot(e[12]-c[12],e[13]+1-c[13],e[14]-c[14]));
   const q=window.Arena3D?.quality;near=q!=='fast'&&q!=='eco'&&size>(near?.50:.56);kit.geometry=near?fine:plain;
  };
  const shadow=new T.MeshBasicMaterial({color:0x0c1426,transparent:true,opacity:.30,depthFunc:T.LessDepth,side:T.DoubleSide});shadow.forceSinglePass=true;
  shadow.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`
   vec4 ground=modelMatrix*vec4(transformed,1.);ground.xz+=vec2(.52,-.35)*ground.y;ground.y=.009;vec4 mvPosition=viewMatrix*ground;gl_Position=projectionMatrix*mvPosition;`)};
  put(shadow,'cast-shadow');
  const ink=new T.MeshBasicMaterial({color:'#161425',side:T.BackSide});
  ink.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*.0055;')};ink.customProgramCacheKey=()=>'street-body-ink';
  put(ink,'ink-outline').visible=false;
  this.setFace('focus');
 }
 number(){
  const F=this.fig,c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d'),k=new T.Color(F.jersey),dark=k.r*.3+k.g*.6+k.b*.1>.35;
  g.translate(96,100);g.font='900 128px "Arial Narrow",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  g.strokeStyle=dark?'#fffbe6':'#17172a';g.lineWidth=11;g.strokeText(String(F.number),0,0,160);g.fillStyle=dark?F.shorts:'#fffae8';g.fillText(String(F.number),0,0,160);
  const t=new T.CanvasTexture(c);t.anisotropy=4;t.encoding=T.sRGBEncoding;return t;
 }
 // Lids, jaw and brows are joints of the same skin.
 look(){
  const m=this.mood,s=this.soft,open=Math.min(1,this.ch.face.eyes[0].scale.y),shut=open<.99?1-open:0;
  const lid={focus:.06,cheer:.07,shock:-.10,strain:.15}[m]||0,rest=lid+shut*({cheer:.10,strain:.25}[m]||1.02);
  s.lidL.rotation.x=s.lidR.rotation.x=rest;s.jaw.rotation.x={focus:0,cheer:.34,shock:.26,strain:.05}[m]||0;
  const [out,up]={focus:[0,0],cheer:[.010,.018],shock:[-.014,-.006],strain:[.006,-.010]}[m]||[0,0];
  const grin=this.ch.face.smile.scale.x>1.3&&m==='focus'?1:0;
  s.smileL.position.set(.082+out+.010*grin,-.134+up+.016*grin,.16-out*.8);s.smileR.position.set(-.082-out,-.134+up,.16-out*.8);
  const [r,l]=this.ch.face.brows,put=(bone,b)=>{bone.position.y=.076+(b.position.y-.115)*.9;bone.rotation.z=b.rotation.z*.55};
  put(s.browR,r);put(s.browL,l);
 }
 // The stride from grafik/lauf.py: planted feet, flight and a real heel
 // recovery. The phase is shared with runningFeet, left touch-down at pi.
 run(phase,w,fast,body){
  if(!data.run||w<.01)return;
  const {J,Lg,Rg,La,Ra}=this.ch,list=[J.hips,J.spine,J.head,Lg.hip,Lg.knee,Lg.ank,Rg.hip,Rg.knee,Rg.ank,La.sh,La.el,Ra.sh,Ra.el];
  const turn=((phase/(2*Math.PI)+.5)%1+1)%1;let height=0;
  const clips=[clip('jog'),clip('sprint')];
  clips.forEach((c,k)=>{const t=turn*c.n,a=Math.floor(t)%c.n;height+=(k?fast:1-fast)*(c.y[a]+(c.y[(a+1)%c.n]-c.y[a])*(t%1))});
  list.forEach((o,i)=>{
   clips.forEach((c,k)=>{
    const t=turn*c.n,a=Math.floor(t)%c.n,b=(a+1)%c.n;
    qa.fromArray(c.q,(a*13+i)*4);qb.fromArray(c.q,(b*13+i)*4);qs[k].copy(qa.slerp(qb,t%1)).normalize();
   });
   // The head keeps watching the ball and only loses part of the sway.
   o.quaternion.slerp(qs[0].slerp(qs[1],fast),i===2?w*.5:w);
  });
  J.hips.position.y+=(height+.02-J.hips.position.y)*w;if(body)body.position.y*=1-w;
 }
 setFace(m){this.mood=m;this.ch.face.brows.forEach(b=>b.position.y=m==='shock'?.14:m==='cheer'?.13:.115);this.look()}
}
window.Street3D.SeamlessRig=SeamlessRig;
})(window.THREE,window.StreetFigur);
