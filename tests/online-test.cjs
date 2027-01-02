'use strict';
// Two complete copies of the game play each other over a made-up network with
// delay, jitter and loss. Time is simulated, so nothing here waits.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../www/js',f),'utf8'),app=read('app.js'),online=read('online.js');
let total=0;const check=(ok,label)=>{assert.ok(ok,label);total++};
let clock=0,queue=[];
const later=(ms,fn)=>{queue.push({at:clock+ms,fn})};
function device(name,{wobble=false,calm=false,native=false,save}={}){
 const nodes=new Map(),storage=new Map(save?[['ascheplatz-v1',JSON.stringify(save)]]:[]),ctx=new Proxy({},{get:()=>()=>{}}),d={name,frames:[],timers:new Map(),sent:0,bytes:0,biggest:0,left:false,down:false};
 const node=id=>{if(!nodes.has(id)){const classes=new Set();nodes.set(id,{id,value:'',hidden:false,innerHTML:'',textContent:'',style:{setProperty(){}},dataset:{},classList:{toggle(c,on=!classes.has(c)){on?classes.add(c):classes.delete(c)},add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},addEventListener(){},querySelector(){return node('head')},querySelectorAll:()=>[],getBoundingClientRect(){return {left:0,top:0,width:96,height:96}},setPointerCapture(){},getContext(){return ctx}})}return nodes.get(id)};
 const box={document:{getElementById:node,querySelectorAll:()=>[],querySelector:s=>s==='meta[name="version"]'?{content:d.version||'9'}:null,addEventListener(){},hidden:false},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  performance:{now:()=>clock+d.offset},requestAnimationFrame:fn=>{d.frames.push(fn);return d.frames.length},cancelAnimationFrame(){d.frames=[]},setTimeout:()=>1,clearTimeout(){},console};
 d.offset=name==='A'?1000:777777;let ids=0;
 box.setInterval=(fn,ms)=>{const id=++ids;d.timers.set(id,{fn,ms,next:clock+ms});return id};box.clearInterval=id=>d.timers.delete(id);
 box.window={addEventListener(){},scrollTo(){},matchMedia:q=>({matches:calm&&/reduced-motion/.test(q)})};
 if(native)box.window.cordova={platformId:'ios'};
 vm.createContext(box);
 if(wobble)vm.runInContext("for(const f of ['sin','cos','exp','atan2','pow']){const old=Math[f];Math[f]=(a,b)=>old(a,b)*(1+2e-16)}",box);
 vm.runInContext(app,box);
 Object.assign(d,{node,box,storage,code:s=>vm.runInContext(s,box)});
 box.window.AscheOnline={start:cb=>{d.event=cb;cb({type:'player',signed:true})},login(){},find(){d.searching=true},leave(){d.left=true;const o=d.peer;if(o)later(40,()=>!o.left&&o.event?.({type:'left'}))},
  send(text,sure){if(d.left||!d.peer)return;d.sent++;d.bytes+=text.length;if(!sure)d.biggest=Math.max(d.biggest,text.length);const n=d.net,o=d.peer;
   if(!sure&&(d.down||n.rnd()<n.loss))return;
   // The reliable channel keeps its order and is late instead of losing something.
   let at=clock+n.delay+n.rnd()*n.jitter+(sure&&n.rnd()<n.loss?250:0);if(sure)at=d.order=Math.max(at,d.order||0);
   later(at-clock,()=>{if(!o.left)o.event({type:'data',text})})}};
 vm.runInContext(online,box);d.on=box.window.Online;d.q=box.window.AscheplatzQA;return d;
}
function dice(seed){return ()=>{seed=seed*16807%2147483647;return seed/2147483647}}
function join(a,b,net){net={delay:30,jitter:8,loss:0,rnd:dice(5),...net};a.peer=b;b.peer=a;a.net=b.net=net;for(const d of [a,b]){d.left=false;d.order=0;d.on.open()}later(5,()=>a.event({type:'match',name:'b'}));later(25,()=>b.event({type:'match',name:'a'}))}
// Lets time pass: screens at 60 Hz with their own phase, timers and the network.
function pass(ms,ds,each){
 const end=clock+ms;
 while(clock<end){
  clock+=1;
  if(queue.length){const due=queue.filter(e=>e.at<=clock).sort((x,y)=>x.at-y.at);if(due.length){queue=queue.filter(e=>e.at>clock);for(const e of due)e.fn()}}
  for(const d of ds){
   if(d.asleep)continue;
   for(const t of d.timers.values())if(clock>=t.next){t.next=clock+t.ms;t.fn()}
   if(Math.floor((clock+d.offset)*.06*(d.hz||1))!==Math.floor((clock-1+d.offset)*.06*(d.hz||1))){const f=d.frames;d.frames=[];for(const fn of f)fn(clock+d.offset)}
  }
  each?.();
 }
}
// A simple brain that only touches the own stick and buttons.
function brain(d,rnd){
 const m=d.q.game;if(!m||m.done)return;
 const me=m.cfg.online.me,p=m.players[me],o=m.players[1-me],dir=me?-1:1,own=m.ball.owner===p.id,gx=me?m.bounds.l:m.bounds.r,h=d.hand??=d.code('hand');
 const t=own?{x:gx,y:309+80*Math.sin(clock/700)}:m.ball.owner===o.id?{x:o.x-dir*20,y:o.y}:m.ball,x=t.x-p.x,y=t.y-p.y,l=Math.hypot(x,y)||1;
 h.x=x/l;h.y=y/l;
 if(h.held&4){if(rnd()<.25)d.code("lift(0,'shot')")}else if(own&&Math.abs(gx-p.x)<260||rnd()<.02)d.code("press(0,'shot')");
 if(h.held&2)d.code("lift(0,'trick')");else if(rnd()<.03)d.code("press(0,'trick')");
 if(rnd()<.03)d.code((h.held&1?'lift':'press')+"(0,'sprint')");
}
function history(ds){
 const seen=ds.map(()=>new Map());
 return {seen,log(){ds.forEach((d,i)=>{const s=d.on.session,f=s.link?.last;if(f&&!seen[i].has(s.seed+':'+f[0]))seen[i].set(s.seed+':'+f[0],f[1])})},
  split(){return [...seen[0]].filter(([k,v])=>seen[1].has(k)&&seen[1].get(k)!==v)},both(){return [...seen[0].keys()].filter(k=>seen[1].has(k)).length}};
}
const player=(name,shirt,extra={})=>({player:{name,shirt,role:'Sprinter',...extra},street:{games:4}});
function match(net,opts={}){
 const a=device('A',{save:player('Ada','#d4fc61'),...opts.a}),b=device('B',{save:player('Ben','#d4fc61'),...opts.b}),rnd=dice(opts.seed||11),log=history([a,b]);
 if(opts.hz)b.hz=opts.hz;
 a.code("settings.field='"+(opts.field||'grass')+"';settings.seconds=60");b.code("settings.field='"+(opts.field||'grass')+"';settings.seconds=60");
 join(a,b,net);let n=0;
 const think=()=>{if(++n%50===0){brain(a,rnd);brain(b,rnd)}log.log()};
 pass(3000,[a,b],think);
 return {a,b,log,think,rnd,finish(){for(let i=0;i<400&&!(a.q.game?.done&&b.q.game?.done);i++)pass(1000,[a,b],think)}};
}
const core=device('A').box.window.OnlineCore;
for(const [x,y,b] of [[0,0,0],[1,-1,7],[-1,1,5],[.37,-.62,2]]){const u=core.unpack(core.pack(x,y,b));check(u.x===x&&u.y===y&&u.bits===b,'an input survives the journey')}
{const l=new core.Link(60,9);for(const bad of [[],['i'],['i',0,0,0,0,0,0,0,0,0,9,'zzzz'],['i',0,0,5,0,0,0,0,0,0,9,''],['i',-1,0,0,0,0,0,0,0,0,9,'0000'],['i',0,0,0,0,0,0,0,0,0,8,'0000'],['i',0,0,0,0,0,0,0,0,0,9,'000'],['i','a',0,0,0,0,0,0,0,0,9,'0000']])check(!l.receive(bad,1)&&!l.theirs.length,'nonsense from the network is ignored')}

const part=process.argv[2],run=(name,fn)=>{if(!part||part===name)fn()};
run('nets',()=>{
 for(const [label,net,opts] of [
  ['home network',{delay:12,jitter:6},{field:'grass'}],
  ['mobile network',{delay:55,jitter:45,loss:.05},{field:'ash',seed:3}],
  ['bad network',{delay:110,jitter:120,loss:.15},{field:'cage',seed:7}],
  ['different devices',{delay:30,jitter:20,loss:.02},{field:'hall',seed:9,hz:.5,a:{wobble:true},b:{calm:true}}]]){
  const t0=clock,m=match(net,opts),{a,b}=m;
  check(a.q.game&&b.q.game&&a.q.game.cfg.online.me!==b.q.game.cfg.online.me,label+': both are in the match, on different sides');
  check(a.q.game.cfg.seconds===60&&a.q.game.cfg.field===b.q.game.cfg.field&&a.q.game.cfg.online.names.join()===b.q.game.cfg.online.names.join(),label+': same pitch, same names');
  for(const d of [a,b]){d.heard=[];d.box.window.SFX={init(){},scene(){},play:(k,o)=>{if(k==='goal')d.heard.push(o.team)}}}
  m.finish();const g=a.q.game,h=b.q.game;
  check(g?.done&&h?.done,label+': the match ends on both devices');
  check(JSON.stringify(g.score)===JSON.stringify(h.score)&&g.elapsed===h.elapsed,label+': same score, same time');
  check(m.log.both()>40&&!m.log.split().length,label+': never apart');
  for(const d of [a,b]){const me=g.score[d.on.session.me];check(d.heard.length===g.score[0]+g.score[1]&&d.heard.filter(t=>t===0).length===me,label+': cheers for the own goals, groans for the others')}
  const l=a.on.session.link;
  console.log(label.padEnd(18),'score '+g.score.join(':'),'| checks',m.log.both(),'| input delay',l.delay,'/',b.on.session.link.delay,'frames | waits',l.stalls,'/',b.on.session.link.stalls,'| time',((clock-t0)/1000).toFixed(0)+' s | biggest packet',a.biggest,'| kB/s',(a.bytes/(clock-t0)).toFixed(1));
  check(a.biggest<1000,label+': packets stay small');
  const won=[a,b].map(d=>d.q.state.online);check(won[0].n===1&&won[1].n===1&&won[0].w===won[1].l&&won[0].l===won[1].w,label+': the record counts once per side');
  check(a.q.state.street.coins===b.q.state.street.coins&&!a.q.state.stars,label+': no coins');
  if(label==='home network'){
   check(l.delay<=6,'a good connection answers fast');
   const shirts=g.players.map(p=>p.look.shirt);check(shirts[0]!==shirts[1],'equal shirts are told apart');
   // Revenge: only when both want it, with fresh dice.
   const seed=a.on.session.seed;a.node('again').onclick();pass(500,[a,b],m.think);check(a.q.game.done&&/Revanche/.test(b.node('overlayText').textContent),'one alone does not start it');
   b.node('again').onclick();pass(4000,[a,b],m.think);check(!a.q.game.done&&!b.q.game.done&&a.on.session.seed!==seed&&a.on.session.seed===b.on.session.seed,'revenge');
   m.finish();check(!m.log.split().length&&JSON.stringify(a.q.game.score)===JSON.stringify(b.q.game.score)&&a.q.state.online.n===2,'revenge stays together too');
  }
 }
});
run('trouble',()=>{
 { // Somebody tampers with one side: the host sends the whole state and both agree again.
  const m=match({delay:25,jitter:10},{seed:21});pass(4000,[m.a,m.b],m.think);
  const guest=m.a.on.session.me?m.a:m.b;guest.q.game.players[0].x+=30;guest.q.game.ball.vx+=5;guest.code('g.net.n+=1');
  let was=m.log.split().length;pass(9000,[m.a,m.b],m.think);check(guest.on.session.resyncs>0&&m.log.split().length>was,'a difference is noticed');
  was=m.log.split().length;const n=m.log.both();pass(8000,[m.a,m.b],m.think);check(m.log.both()>n+8&&m.log.split().length===was,'and repaired');
  m.finish();check(JSON.stringify(m.a.q.game.score)===JSON.stringify(m.b.q.game.score),'same result after the repair');
 }
 { // A phone call: eight seconds without one side.
  const m=match({delay:25,jitter:10},{seed:22}),{a,b}=m;pass(3000,[a,b],m.think);b.asleep=true;pass(8000,[a,b],m.think);
  check(!a.q.game.done&&!a.node('onlineWait').hidden&&/Ben/.test(a.node('onlineWait').textContent),'the other side waits and says so');
  const at=a.q.game.elapsed;pass(1000,[a,b],m.think);check(a.q.game.elapsed===at,'the clock waits too');
  b.asleep=false;pass(3000,[a,b],m.think);check(a.q.game.elapsed>at+1&&a.node('onlineWait').hidden&&!m.log.split().length,'and it goes on');
  b.asleep=true;pass(17000,[a,b],m.think);check(a.q.game.done&&/verloren/.test(a.node('overlayTitle').textContent)&&a.q.state.online.n===0,'after a long silence the match is off and counts for nobody');
 }
 { // Somebody leaves the kick-off alone: after a moment the match goes on without them.
  const a=device('A',{save:player('Ada','#d4fc61')}),b=device('B',{save:player('Ben','#3030ff')}),rnd=dice(3),log=history([a,b]);
  for(const d of [a,b])d.code("settings.field='grass';settings.seconds=60");
  join(a,b,{});pass(3000,[a,b]);const [kicks,waits]=a.on.session.me?[b,a]:[a,b];let n=0;const think=()=>{if(++n%50===0)brain(waits,rnd);log.log()};
  for(let i=0;i<50&&!(a.q.game.awaitKick&&b.q.game.awaitKick);i++)pass(100,[a,b],think);pass(1000,[a,b],think);
  check(kicks.q.game.awaitKick&&kicks.node('toast').textContent==='Zum Anstoß bewegen'&&waits.node('toast').textContent==='Gegner hat Anstoß','both are told whose kick-off it is');
  const at=waits.q.game.time;pass(2500,[a,b],think);check(waits.q.game.awaitKick&&waits.q.game.time===at,'there is time to get ready');
  pass(4000,[a,b],think);check(!waits.q.game.awaitKick&&waits.q.game.time<at,'but nobody can hold up the match');
  for(let i=0;i<300&&!(a.q.game.done&&b.q.game.done);i++)pass(1000,[a,b],think);
  check(a.q.game.done&&b.q.game.done&&a.q.game.score.join()===b.q.game.score.join()&&!log.split().length,'it ends on both devices, the same way');
  check(waits.q.game.score[waits.on.session.me]>0,'whoever plays wins against whoever does not');
 }
 { // Leaving.
  const m=match({delay:25},{seed:23}),{a,b}=m;pass(2000,[a,b],m.think);
  a.node('pause').onclick();check(!a.node('overlay').hidden&&!a.q.game.paused,'the menu does not stop the match');const at=b.q.game.elapsed;pass(500,[a,b]);check(b.q.game.elapsed>at,'the other one plays on');
  a.node('resume').onclick();check(a.node('overlay').hidden&&!a.q.game.done,'back to the match');
  a.node('exit').onclick();pass(1000,[a,b]);check(!a.q.game&&b.q.game.done&&b.node('overlayTitle').textContent==='Sieg!'&&b.q.state.online.w===1&&a.q.state.online.l===1,'who leaves loses');
  b.node('resume').onclick();check(!b.q.game&&b.on.session.phase==='off','back to the menu');
  // And straight into the next one.
  join(a,b,{});pass(3000,[a,b]);check(a.q.game&&b.q.game&&!a.q.game.done,'the next opponent');
 }
 { // Different versions cannot compute the same match.
  const a=device('A'),b=device('B');b.version='8';join(a,b,{});pass(2000,[a,b]);check(!a.q.game&&!b.q.game&&/verschiedene Versionen/.test(a.node('onlineNote').textContent),'different versions do not play each other');
 }
 { // Nobody answers.
  const a=device('A');a.on.open();a.net={delay:1,jitter:0,loss:0,rnd:Math.random};a.event({type:'match',name:'x'});pass(21000,[a]);check(a.on.session.phase==='off'&&/nicht zustande/.test(a.node('onlineNote').textContent),'no answer is no dead end');
 }
 { // One free match, afterwards only with somebody who owns the game.
  const meet=(A,B)=>{const a=device('A',{native:true,save:{...player('Ada','#d4fc61'),...A}}),b=device('B',{native:true,save:{...player('Ben','#3030ff'),...B}});join(a,b,{});pass(3000,[a,b]);return [a,b]};
  let [a,b]=meet({},{});check(a.q.game&&b.q.game,'the first match is free');
  [a,b]=meet({trials:{online:true}},{trials:{online:true}});check(!a.q.game&&!b.q.game,'then it takes the full game');
  [a,b]=meet({trials:{online:true}},{nativeFull:true});check(a.q.game&&b.q.game,'one full game is enough for two');
  a=device('A',{native:true,save:{...player('Ada','#d4fc61'),trials:{online:true}}});a.on.open();a.on.find();check(!a.searching,'searching belongs to the full game');
  a=device('A',{native:true,save:player('Ada','#d4fc61')});a.on.open();a.on.find();check(a.searching,'the first search is free');
  a=device('A',{native:true,save:player('Ada','#d4fc61')});a.on.open();a.event({type:'player',signed:true,barred:true});a.on.find();check(!a.searching&&/Bildschirmzeit/.test(a.node('onlineNote').textContent),'a ban by Screen Time is named');
  a.event({type:'player',signed:true,barred:false});a.on.find();check(a.searching,'and search works once it is lifted');
  a.event({type:'error',code:'GKErrorDomain 13'});check(a.on.session.trouble==='GKErrorDomain 13'&&/gleichzeitig/.test(a.node('onlineNote').textContent),'a failed search keeps the reason');
  a.on.find();a.event({type:'activity',count:0,code:'GKErrorDomain 15 / 5019'});a.event({type:'cancel'});check(/Apple-Fehler 15/.test(a.node('onlineNote').textContent),'an app unknown to Game Center is named');
  a.on.find();a.event({type:'activity',count:1,code:''});a.event({type:'cancel'});check(a.on.session.probe==='Suchende 1'&&!/Fehler/.test(a.node('onlineNote').textContent),'otherwise the number of searching players is kept');
  a.node('onlineOpen').onclick();a.on.find();check(a.on.session.phase==='finding'&&!a.node('start').disabled,'the search button never locks itself');
  a.event({type:'player',signed:false});check(a.on.session.phase==='off'&&/Game Center/.test(a.node('onlineNote').textContent),'signing out ends the search');
 }
 { // A hostile greeting.
  const a=device('A');a.peer={left:true};a.net={delay:1,jitter:0,loss:0,rnd:Math.random};a.on.open();a.event({type:'match',name:'x'});
  a.event({type:'data',text:JSON.stringify(['hi',1,'9',5,{name:'<img src=x>\u202eevil and far too long',look:{shirt:'url(x)',hat:'<b>',cut:7,face:{}},want:{field:'constructor',seconds:1e9,tempo:'__proto__'}}])});
  pass(3500,[a]);const r=a.on.session.rival;check(r&&!/[<>\u202e]/.test(r.name)&&r.name.length<=14&&/^#[0-9a-f]{6}$/.test(r.look.shirt)&&!r.look.hat?.includes?.('<'),'names and looks are cleaned');
  check(a.q.game&&['grass','hall','cage','ash'].includes(a.q.game.cfg.field)&&a.q.game.cfg.seconds<=180,'so are the rules');
  for(const t of ['','{','[]','[1]','["i"]','["st",1,"{"]','["go",null]','["p"]','["q","x"]','null'])a.event({type:'data',text:t});check(!!a.q.game,'garbage does not hurt');
 }
});
console.log('online: '+total+' checks');
