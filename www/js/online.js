/* One against one over Game Center, without a server.
   Both devices compute the same match. Only the sticks and buttons travel: an
   input is used a few frames after it was made, by both sides in the same
   frame. Link holds that exchange and knows nothing about football. */
(function(){'use strict';
const FRAME=1/60,BITS={sprint:1,trick:2,shot:4},PROTOCOL=1;
const clampN=(n,a,b)=>Math.max(a,Math.min(b,n));
// One frame of input in four characters: stick in hundredths, three buttons.
const pack=(x,y,bits)=>((Math.round(clampN(x,-1,1)*100)+100)*201+Math.round(clampN(y,-1,1)*100)+100)*8+bits;
const unpack=n=>{const s=n>>3;return {x:(Math.floor(s/201)-100)/100,y:(s%201-100)/100,bits:n&7}};
const word=n=>n.toString(36).padStart(4,'0'),MOST=pack(1,1,7);
function words(text){
 if(typeof text!=='string'||text.length%4||text.length>800)return null;
 const out=[];
 for(let i=0;i<text.length;i+=4){const n=/^[0-9a-z]{4}$/.test(text.slice(i,i+4))?parseInt(text.slice(i,i+4),36):NaN;if(!(n<=MOST))return null;out.push(n)}
 return out;
}
class Link{
 constructor(rtt=80,tag=0){
  this.tag=tag;this.healed=0;
  this.mine=[];this.theirs=[];this.sim=0;this.acked=0;
  this.rtt=rtt;this.jitter=8;this.delay=3;this.calmAt=0;
  this.stalls=0;this.waiting=null;this.seenStalls=0;
  this.peer=null;this.echo=null;this.sentAt=-1e9;this.heard=null;
  this.hashes=new Map();this.peerHash=null;this.split=false;
  this.delay=this.wanted(1);
 }
 wanted(rate){return clampN(Math.ceil((this.rtt/2+2*this.jitter+17)/1000*60*rate)+1,2,15)}
 // Puts the current input on the line, up to the frame that is due.
 capture(read){while(this.mine.length<=this.sim+this.delay)this.mine.push(read())}
 ready(){return this.mine.length>this.sim&&this.theirs.length>this.sim}
 take(){const f=this.sim++;this.waiting=null;return [this.mine[f],this.theirs[f]]}
 stall(now){if(this.waiting===null){this.waiting=now;if(this.sim>30)this.stalls++}return now-this.waiting}
 // Lengthens the way at once when it gets slow and shortens it slowly.
 tune(now,rate){
  const want=this.wanted(rate);
  if(want>this.delay){this.delay++;this.calmAt=now+3000}
  else if(want<this.delay&&now>this.calmAt){this.delay--;this.calmAt=now+1500}
 }
 // Who is ahead runs a touch slower, so that neither side waits all the time.
 pace(now,rate){
  if(!this.peer)return 1;
  const there=this.peer.sim+(now-this.peer.at+this.rtt/2)/1000*60*rate,lead=this.sim-there;
  return lead>1.5?.96:lead<-1.5?1.03:1;
 }
 packet(now){
  this.sentAt=now;
  const from=this.acked,e=this.echo,h=this.last||[0,0];
  return ['i',from,this.sim,this.theirs.length,Math.round(now),e?e.ts:-1,e?Math.round(now-e.at):0,this.stalls,h[0],h[1],this.tag,this.mine.slice(from,from+120).map(word).join('')];
 }
 receive(m,now){
  const list=words(m[11]),nums=m.slice(1,11);
  if(!list||m.length!==12||!nums.every(Number.isSafeInteger))return false;
  const [from,sim,ack,ts,et,eh,stalls,hf,hash,tag]=nums;
  // Late post from the match before a rematch.
  if(tag!==this.tag)return false;
  if(from<0||ack>this.mine.length||ack<0||sim<0)return false;
  this.heard=now;
  if(from<=this.theirs.length)for(const n of list.slice(this.theirs.length-from))this.theirs.push(n);
  if(ack>this.acked)this.acked=ack;
  if(!this.peer||sim>=this.peer.sim)this.peer={sim,at:now};
  if(!this.echo||ts>this.echo.ts){
   this.echo={ts,at:now};
   if(et>=0){const r=clampN(now-et-eh,1,2000);this.jitter+=(Math.min(80,Math.abs(r-this.rtt))-this.jitter)*.06;this.rtt+=(r-this.rtt)*.08}
  }
  if(stalls>this.seenStalls){this.seenStalls=stalls;this.delay=Math.min(15,this.delay+1);this.calmAt=now+5000}
  if(hf>0){this.peerHash=[hf,hash];this.compare()}
  return true;
 }
 note(frame,hash){this.hashes.set(frame,hash);this.hashes.delete(frame-1200);this.last=[frame,hash];this.compare()}
 compare(){
  const h=this.peerHash;if(!h||!this.hashes.has(h[0]))return;
  if(h[0]<=this.healed){this.peerHash=null;return}
  this.split=this.hashes.get(h[0])!==h[1];this.peerHash=null;
 }
}
// Random numbers both sides agree on.
class Dice{
 constructor(seed){this.n=seed>>>0}
 rand(){let t=this.n=(this.n+0x6D2B79F5)>>>0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
const bytes=new DataView(new ArrayBuffer(8));
function fingerprint(m){
 let h=2166136261;
 const eat=v=>{bytes.setFloat64(0,Number(v)||0);for(let i=0;i<8;i+=4)h=Math.imul(h^bytes.getInt32(i),16777619);h^=h>>>13};
 const b=m.ball;for(const v of [m.time,m.elapsed,...m.score,m.net.n,b.x,b.y,b.z,b.vx,b.vy,b.owner??-1,m.out?1:0,m.cinematic?1:0])eat(v);
 for(const p of m.players)for(const v of [p.x,p.y,p.vx,p.vy,p.dx,p.dy,p.stun,p.slide,p.energy,p.trickCD])eat(v);
 return h>>>0;
}
// The whole state of a match as text, should the two ever drift apart.
const KEEP=new Set(['cfg','home','players','replayFrames','goals','saves','trail','particles','net','club','bounds','guide','passTarget','ceremony','whistle','gallery','message','msgTime']);
function freeze(m){
 const walk=(v,top)=>{
  if(typeof v==='number')return Number.isFinite(v)?v:{$n:String(v)};
  if(!v||typeof v!=='object')return typeof v==='function'?undefined:v;
  if(!top&&m.players.includes(v))return {$p:v.id};
  if(m.spots?.includes(v))return {$s:m.spots.indexOf(v)};
  if(Array.isArray(v))return v.map(x=>walk(x));
  const o={};for(const [k,x] of Object.entries(v))if(!(top==='g'&&KEEP.has(k))&&!(top==='p'&&(k==='look'||k==='stats'))){const w=walk(x);if(w!==undefined)o[k]=w}
  return o;
 };
 return JSON.stringify({g:walk(m,'g'),p:m.players.map(p=>walk(p,'p')),n:m.net.n});
}
function thaw(m,text){
 const d=JSON.parse(text);
 const back=v=>{
  if(!v||typeof v!=='object')return v;
  if(v.$n)return Number(v.$n);if('$p' in v)return m.players.find(p=>p.id===v.$p);if('$s' in v)return m.spots[v.$s];
  if(Array.isArray(v))return v.map(back);
  return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,back(x)]));
 };
 const into=(o,src,skip)=>{for(const k of Object.keys(o))if(!skip(k)&&!(k in src))delete o[k];for(const [k,v] of Object.entries(src))if(!skip(k)&&k!=='__proto__')o[k]=back(v)};
 const ball=m.ball;
 m.players.forEach((p,i)=>into(p,d.p[i],k=>k==='look'||k==='stats'));
 into(m,d.g,k=>KEEP.has(k)||k==='ball');into(ball,d.g.ball,()=>false);m.ball=ball;m.net.n=d.n;
}
if(typeof window==='undefined'||typeof document==='undefined')return;
window.OnlineCore={Link,Dice,pack,unpack,fingerprint,freeze,thaw};

/* ---- The match around it: Game Center, greeting, menu and result. ---- */
const now=()=>performance.now(),by=id=>document.getElementById(id);
const S={phase:'off',signed:false,name:'',text:'',link:null,me:0,prev:[0,0],state:null,early:[],askAt:0,sentState:0,timer:0,rival:null};
const native=()=>window.AscheOnline;
const post=(msg,sure)=>native()?.send(JSON.stringify(msg),!!sure);
const version=()=>document.querySelector('meta[name="version"]')?.content||'';
function say(text){S.text=text;note()}
function note(){
 const o=state.online,el=by('onlineNote');if(!el)return;
 const spent=nativeMode()&&!isFull()&&state.trials.online;
 el.textContent=[S.text&&tr(S.text),tr(spent?'Mit der Vollversion suchst du selbst Gegner. Einladungen von Leuten mit Vollversion kannst du weiter annehmen.':'Spiele gegen Freunde oder gegen jemanden, den Game Center findet. Gespielt wird auf dem Platz, den einer von euch beiden eingestellt hat; das Los entscheidet.'),
  o.n?tr('Deine Bilanz')+': '+o.w+' '+tr('Siege')+' · '+o.d+' '+tr('Unentschieden')+' · '+o.l+' '+tr('Niederlagen'):''].filter(Boolean).join(' ');
 // While Apple's search window is open nobody gets at this button. Should the
 // window ever close without a word, it must not stay locked.
 by('start').disabled=onlinePick&&['signing','hello'].includes(S.phase);
}
let linked=false;
function connect(){if(linked||!native())return;linked=true;native().start(event,()=>say('Game Center ist gerade nicht erreichbar.'))}
// Asked for only when somebody wants to play online, afterwards at every start,
// because an invitation can open the app.
function open(){state.online.on=true;save();connect();if(!S.signed&&S.phase==='off'){S.phase='signing';S.text='Anmeldung bei Game Center …'}note()}
function close(){if(S.phase==='signing')S.phase='off';S.text='';note()}
function find(){
 if(nativeMode()&&!isFull()&&state.trials.online){page('full');by('iapStatus').textContent=tr('Die Proberunde ist verbraucht.');return}
 connect();
 if(!S.signed){S.wish=true;S.phase='signing';say('Anmeldung bei Game Center …');native()?.login?.();return}
 S.wish=false;
 if(S.barred){say('Die Bildschirmzeit verbietet auf diesem Gerät Mehrspielerspiele. Ändern kannst du das unter Bildschirmzeit, Beschränkungen, Game Center.');return}
 S.early=[];S.probe=S.trouble='';S.phase='finding';say('');native().find();
}
// Error 15: Game Center has no entry for this app in this version.
const UNKNOWN='Game Center kennt diese Version der App noch nicht (Apple-Fehler 15).';
const unknown=()=>[S.probe,S.trouble].some(t=>/^GKErrorDomain 15\b/.test(t||''));
function event(e){
 if(!e||typeof e!=='object')return;
 if(e.type==='player'){
  S.signed=!!e.signed;S.barred=!!e.barred;
  if(S.phase==='signing'||S.phase==='finding'&&!S.signed){S.phase='off';say(S.signed?'':'Melde dich in den iOS-Einstellungen unter „Game Center“ an.');if(S.signed&&S.wish)find()}
 }
 if(e.type==='invite'){S.early=[];if(g)endGame();S.phase='finding'}
 if(e.type==='cancel'&&S.phase==='finding'){S.phase='off';say(unknown()?UNKNOWN:'')}
 if(e.type==='activity')S.probe=e.code?String(e.code).slice(0,60):'Suchende '+(Number(e.count)||0);
 if(e.type==='error'&&e.code)S.trouble=String(e.code).slice(0,60);
 if(e.type==='error'&&S.phase!=='playing'){S.phase='off';say(unknown()?UNKNOWN:'Es wurde kein Gegner gefunden. Beide müssen gleichzeitig suchen und in der Bildschirmzeit Mehrspielerspiele mit allen erlauben.')}
 if(e.type==='match')greet(String(e.name||'').slice(0,18));
 // The greeting can be faster than the news that somebody is there.
 if(e.type==='data'){if(S.phase==='hello'||S.phase==='playing')take(e.text);else if(S.phase!=='over'&&S.early.length<4)S.early.push(e.text)}
 if(e.type==='left')gone(false);
}
function ownCard(){
 return {name:String(state.player.name).slice(0,14),look:targetLook('own'),full:isFull()||!nativeMode(),spent:!!state.trials.online,calm:calm(),
  want:{field:settings.field,weather:settings.weather,seconds:settings.seconds,tempo:settings.tempo}};
}
function greet(name){
 if(g)endGame();
 clearInterval(S.timer);Object.assign(S,{phase:'hello',rival:null,friend:name,nonce:1+Math.floor(Math.random()*2**50),card:ownCard(),pings:[],again:[false,false],link:null,begun:now()});
 twoPlayers=onlinePick=true;page('play');renderSetup();quickStep('setup');say('Gegner gefunden. Gleich geht es los …');
 post(['hi',PROTOCOL,version(),S.nonce,S.card],true);
 S.timer=setInterval(beat,50);
 const early=S.early;S.early=[];early.forEach(take);
}
// Keeps talking while no picture is drawn: before the kick-off, after the
// whistle and when the other side is a few frames behind.
function beat(){
 const t=now();
 if(S.phase==='hello'){
  if(t-S.begun>20000){fail('Die Verbindung kam nicht zustande.');return}
  if(S.rival&&S.me===0&&!S.link){
   if(S.pings.length>=6||t-S.rival.at>2500)deal();else post(['p',Math.round(t)]);
  }
 }
 if(S.phase==='playing'&&S.link&&t-S.link.sentAt>45)post(S.link.packet(t));
 if(S.phase==='playing'&&g?.cfg.online&&!g.done)watch(t);
}
const COLOUR=/^#[0-9a-f]{6}$/i;
function cleanLook(raw){
 const own=targetLook('own'),out={};
 for(const [k,v] of Object.entries(own)){
  const r=raw?.[k];
  if(['skin','hair','shirt'].includes(k))out[k]=COLOUR.test(r)?r.toLowerCase():'#bd875e';
  else if(typeof r==='number')out[k]=clampN(Math.floor(r)||0,0,99);
  else if(typeof r==='string'&&/^[\p{L}\p{N} /_-]{0,24}$/u.test(r))out[k]=r;
  else if(r==null)out[k]=null;
 }
 return out;
}
const cleanName=(raw,i)=>String(typeof raw==='string'?raw:'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g,'').trim().slice(0,14)||tr('Spieler '+(i+1));
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const apart=(a,b)=>{const p=rgb(a),q=rgb(b);return Math.hypot(...p.map((v,i)=>v-q[i]))};
function deal(){
 const wish=Math.random()<.5?S.card.want:S.rival.want,rtt=S.pings.length?S.pings.slice().sort((a,b)=>a-b)[S.pings.length>>1]:120;
 const go={seed:Math.floor(Math.random()*2**32),rtt:Math.round(rtt),...court(wish)};
 S.link=new Link(go.rtt,go.seed);post(['go',go],true);begin(go);
}
function court(w){
 return {field:own(FIELDS,w?.field)?w.field:'grass',weather:allowed.weather.includes(w?.weather)?w.weather:'clear',tempo:allowed.tempo.includes(w?.tempo)?w.tempo:'street',seconds:[60,90,180].includes(w?.seconds)?w.seconds:90};
}
function begin(go){
 const mine=cleanLook(S.card.look),other=S.rival.look,looks=S.me?[other,mine]:[mine,other],names=S.me?[S.rival.name,S.card.name]:[S.card.name,S.rival.name];
 names.forEach((n,i)=>names[i]=cleanName(n,i));
 if(apart(looks[0].shirt,looks[1].shirt)<110)looks[1]={...looks[1],shirt:['#ec765e','#2f6fd6'].find(c=>apart(c,looks[0].shirt)>=110)};
 S.link||=new Link(clampN(Number(go.rtt)||120,5,800),go.seed>>>0);
 Object.assign(S,{phase:'playing',seed:go.seed>>>0,prev:[0,0],state:null,asked:0,sentState:0,again:[false,false],counted:false,resyncs:0});
 S.keep=true;
 try{startGame({...court(go),format:'duel',duelMode:'classic',versus:true,control:'simple',difficulty:1,line:'off',signature:'role',switching:'assisted',tactic:'balanced',formation:'triangle',
  online:{me:S.me,names,looks,calm:!!(S.card.calm||S.rival.calm)}})}finally{S.keep=false}
 notify(S.me?'Du greifst nach links an':'Du greifst nach rechts an',3);by('goalInfo').textContent=tr(S.me?'Angriff nach links ←':'Angriff nach rechts →');
}
function prepare(m){m.net=new Dice(S.seed)}
function take(text){
 let m;try{m=JSON.parse(text)}catch{return}
 if(!Array.isArray(m))return;
 const t=now(),[kind,a,b,c,d]=m;
 if(kind==='i'){if(S.link?.receive(m,t)&&S.link.split){S.link.split=false;if(S.me&&t>S.asked){S.asked=t+4000;post(['ask'],true)}else if(!S.me)S.owe=true}return}
 if(kind==='p'){post(['q',a]);return}
 if(kind==='q'){if(Number.isFinite(a)&&S.pings)S.pings.push(clampN(t-a,1,2000));return}
 if(kind==='hi'&&S.phase==='hello'&&!S.rival){
  if(a!==PROTOCOL||b!==version()){fail('Ihr habt verschiedene Versionen. Bitte beide Ascheplatz aktualisieren.');return}
  if(!Number.isSafeInteger(c)||c===S.nonce||!d||typeof d!=='object'){fail('Die Verbindung kam nicht zustande.');return}
  const own=S.card;
  if(!(own.full||d.full||!own.spent||!d.spent)){fail('Die Proberunde ist verbraucht.');return}
  S.me=S.nonce>c?0:1;S.rival={name:cleanName(d.name,1-S.me),look:cleanLook(d.look),want:d.want,full:!!d.full,calm:!!d.calm,at:t};return;
 }
 if(kind==='go'&&S.me===1&&S.rival&&a&&typeof a==='object'&&(S.phase==='hello'||g?.done)){if(S.phase!=='hello')S.link=null;begin(a);return}
 if(kind==='ask'&&!S.me)S.owe=true;
 if(kind==='st'&&S.me===1&&Number.isSafeInteger(a)&&typeof b==='string')S.state={f:a,text:b};
 if(kind==='again'){S.again[1]=true;rematch()}
 if(kind==='bye')gone(true);
}
function fail(text){clearInterval(S.timer);native()?.leave();S.phase='off';S.link=null;twoPlayers=onlinePick=true;say(text)}
// ---- During the match ----
function read(){
 const [x,y]=stickOf(hand),bits=hand.held|hand.latch;hand.latch=0;
 return pack(x,y,bits);
}
function apply(pair){
 pair.forEach((n,k)=>{
  const i=S.me?1-k:k,{x,y,bits}=unpack(n),was=S.prev[i],u=duo[i];S.now[i]=bits;
  Object.assign(u,{x,y});u.sprint=!!(bits&1);
 });
 for(const i of [0,1]){
  const bits=S.now[i],was=S.prev[i];S.prev[i]=bits;
  for(const what of ['trick','shot']){const b=BITS[what];if(bits&b&&!(was&b))duoDown(i,what);if(was&b&&!(bits&b))duoUp(i,what)}
 }
}
S.now=[0,0];
function frame(pair){
 playing=true;
 try{apply(pair);step(FRAME)}finally{playing=false}
}
function restore(){
 const l=S.link,s=S.state;if(!s||s.f>l.sim)return;
 S.state=null;S.resyncs++;l.healed=s.f;thaw(g,s.text);
 S.prev=(s.f?(S.me?[l.theirs,l.mine]:[l.mine,l.theirs]).map(a=>unpack(a[s.f-1]).bits):[0,0]);
 duo.forEach((u,i)=>{u.hold=JSON.parse(s.text).g.holds?.[i]??-1});
 for(let f=s.f;f<l.sim&&!g.done;f++){frame([l.mine[f],l.theirs[f]]);if((f+1)%30===0)l.note(f+1,fingerprint(g))}
}
function tick(delta){
 const l=S.link,t=now(),rate=matchRate();if(!l)return;
 restore();
 l.tune(t,rate);acc=Math.min(acc+delta*rate*l.pace(t,rate),.25);
 while(g&&acc>=FRAME&&!g.done){
  l.capture(read);
  if(!l.ready()){l.stall(t);acc=Math.min(acc,FRAME);break}
  remember();frame(l.take());acc-=FRAME;
  if(l.sim%30===0)l.note(l.sim,fingerprint(g));
  if(S.owe&&!g.cinematic&&!g.done&&t-S.sentState>3000){S.owe=false;S.sentState=t;l.healed=l.sim;g.holds=duo.map(u=>u.hold);post(['st',l.sim,freeze(g)],true)}
  restore();
 }
 if(t-l.sentAt>30)post(l.packet(t));
}
function watch(t){
 const l=S.link,quiet=l.waiting===null?0:t-l.waiting,el=by('onlineWait');
 el.hidden=quiet<700;
 if(quiet>=700)el.textContent=tr('Warte auf')+' '+S.rival.name+' …';
 if(quiet>15000)gone(false);
}
// The other side has left or the connection is gone.
function gone(onPurpose){
 by('onlineWait').hidden=true;
 if(S.phase==='hello'){fail('Die Verbindung kam nicht zustande.');return}
 if(S.phase!=='playing'||!g?.cfg.online)return;
 S.phase='over';clearInterval(S.timer);native()?.leave();
 by('again').hidden=true;
 if(g.done){if(S.again[0])by('overlayText').textContent=S.rival.name+' '+tr('ist nicht mehr da.');return}
 if(onPurpose)count(1,0);
 g.done=true;cancelAnimationFrame(raf);raf=0;window.SFX?.scene?.('result');by('pauseHelp').hidden=true;by('bestPlayer').hidden=true;
 by('overlayKicker').textContent='ONLINE';by('overlayTitle').textContent=tr(onPurpose?'Sieg!':'Verbindung verloren');
 by('overlayText').textContent=onPurpose?S.rival.name+' '+tr('hat das Spiel verlassen.'):tr('Das Spiel zählt für keinen von euch.');
 by('resume').textContent=tr('Zum Menü');by('exit').hidden=true;by('overlay').hidden=false;
}
function count(a,b){
 if(S.counted)return;S.counted=true;
 const o=state.online;o.n++;o[a>b?'w':a<b?'l':'d']++;
 if(!isFull())state.trials.online=true;save();
}
function result(){
 by('onlineWait').hidden=true;
 const a=g.score[S.me],b=g.score[1-S.me];count(a,b);
 by('overlayTitle').textContent=tr(a>b?'Sieg!':a<b?'Niederlage':'Unentschieden');
 by('overlayText').textContent=g.cfg.online.names.join(' – ')+'  '+g.score.join(' : ')+' · '+tr(FIELDS[g.cfg.field].name);
}
// There is no pause online. The menu lies over the running match.
function menu(){
 const el=by('overlay');
 if(!el.hidden){el.hidden=true;return}
 for(const id of ['pauseHelp','bestPlayer','filmList','again','earned'])by(id).hidden=true;
 by('overlayKicker').textContent='ONLINE';by('overlayTitle').textContent=tr('Das Spiel läuft weiter.');
 by('overlayText').textContent=tr('Online gibt es keine Pause. Wer das Spiel verlässt, verliert es.');
 by('resume').textContent=tr('Weiterspielen');by('exit').hidden=false;el.hidden=false;
}
function again(){
 if(S.phase!=='playing'||!g?.done||S.again[0])return;
 S.again[0]=true;post(['again'],true);by('overlayText').textContent=tr('Warte auf')+' '+S.rival.name+' …';by('again').hidden=true;rematch();
}
function rematch(){
 if(!g?.done)return;
 if(S.again[1]&&!S.again[0])by('overlayText').textContent=S.rival.name+' '+tr('will eine Revanche.');
 if(S.again[0]&&S.again[1]&&S.me===0){
  const c=g.cfg,go={seed:Math.floor(Math.random()*2**32),rtt:Math.round(S.link.rtt),...court(c)};
  S.link=new Link(go.rtt,go.seed);post(['go',go],true);begin(go);
 }
}
// endGame was called: by a rematch, or because somebody is leaving.
function ended(){
 by('onlineWait').hidden=true;
 if(S.keep)return;
 if(S.phase==='playing'){if(!g.done)count(0,1);post(['bye'],true);native()?.leave()}
 clearInterval(S.timer);S.phase='off';S.link=null;S.text='';
}
window.Online={open,close,find,tick,result,menu,again,ended,prepare,event,get session(){return S}};
window.addEventListener('aschelanguage',note);
document.addEventListener('deviceready',()=>{if(native()){by('onlineOpen').hidden=by('fullOnline').hidden=false;if(state.online.on)connect()}},false);
})();
