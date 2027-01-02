'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../www/js/app.js'),'utf8');
let total=0;const check=(condition,label)=>{assert.ok(condition,label);total++};
// A goal in practice: the clock rests until the next ball lies ready.
function netted(n){for(let j=0;j<n;j++){q.scoreGoal(0);check(!q.game.done&&q.game.drillRest>1.5,'time to celebrate');const t=q.game.time;for(let i=0;i<200&&q.game.drillRest>0;i++)q.step(1/60);check(q.game.time===t,'clock rests after a goal')}}
const byId=new Map(),storage=new Map();let ctx;
try{const {createCanvas}=require('@napi-rs/canvas');const canvas=createCanvas(1000,618);ctx=canvas.getContext('2d');var shot=()=>fs.writeFileSync(path.join(__dirname,'pitch-render.png'),canvas.toBuffer('image/png'))}catch{ctx=new Proxy({},{get:()=>()=>{}});var shot=()=>{}}
function node(id){if(!byId.has(id)){const o={id,value:'',hidden:false,innerHTML:'',textContent:'',style:{setProperty(){}},dataset:{},classList:{toggle(){},add(){},remove(){}},addEventListener(){},querySelector(){return node('head')},getBoundingClientRect(){return {left:0,top:0,width:96,height:96}},setPointerCapture(){},getContext(){return ctx}};byId.set(id,o)}return byId.get(id)}
const sandbox={document:{getElementById:node,querySelectorAll:()=>[],addEventListener(){},hidden:false},window:{addEventListener(){},scrollTo(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>1},requestAnimationFrame:()=>1,cancelAnimationFrame(){},console};vm.createContext(sandbox);vm.runInContext(src,sandbox);const q=sandbox.window.AscheplatzQA;const realStart=q.startGame;q.startGame=(cfg)=>{realStart(cfg);if(q.game)q.game.cinematic=null};
const base={format:'team',field:'grass',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'};
function contact17(){
 const game=q.game;
 check(game.strike&&game.ball.owner===game.strike.id,'wind-up before a live shot');
 const n=game.strike.ticks;
 for(let i=0;i<n;i++)q.step(1/60);
 check(!game.strike,'wind-up ends at impact');
}
function waitRestart(){
 const game=q.game,time=game.time;
 check(game.out&&game.ball.owner===null,'ball keeps moving out of play');
 for(let i=0;i<120&&game.out;i++)q.step(1/60);
 check(!game.out&&game.time===time,'restart set without losing match time');
}
for(const format of ['team','duel'])for(const field of ['grass','hall','cage','ash'])for(const difficulty of [0,1,2]){q.startGame({...base,format,field,difficulty});const g=q.game;check(g.players.length===(format==='team'?8:2),'player count');for(let i=0;i<1800;i++)q.step(1/60);check(g.players.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=g.bounds.l+12&&p.x<=g.bounds.r-12&&(p.id===g.throwIn?.id?p.y===(g.throwIn.side<0?g.bounds.t-7:g.bounds.b+7):p.y>=g.bounds.t+12&&p.y<=g.bounds.b-12)),'valid players, only the thrower stands behind the line');check(Number.isFinite(g.ball.x)&&Number.isFinite(g.ball.y),'finite ball');check(g.time<86&&g.time>59,'timer');check(g.ball.owner===null||g.players.some(p=>p.id===g.ball.owner),'valid possession');q.render();q.endGame()}
q.startGame({...base,format:'duel',field:'ash',drill:'slalom'});q.game.restart=0;let p=q.game.players[0];q.slide(p);check(p.stun===2.6,'ash slide');for(let i=0;i<60;i++)q.step(1/60);check(p.stun>1.5&&p.stun<1.7,'recovery');q.endGame();
q.startGame({...base,field:'grass'});q.game.restart=0;q.slide(q.game.players[0]);check(q.game.players[0].stun===.65,'grass slide');q.endGame();
q.startGame({...base,format:'duel',field:'cage'});let g=q.game;g.restart=0;Object.assign(g.ball,{x:500,y:g.bounds.t+3,vx:0,vy:-600,owner:null,last:null,lock:0});q.step(1/60);check(g.ball.vy>0,'cage bounce');q.endGame();
for(const format of ['team','duel'])for(const dir of [1,-1]){q.startGame({...base,format});g=q.game;g.restart=0;Object.assign(g.ball,{x:dir===1?g.bounds.r-6:g.bounds.l+6,y:309,vx:dir*600,vy:0,owner:null,last:0,lock:0});q.step(1/60);check(g.score[dir===1?0:1]===1,'goal both ends');q.endGame()}
q.startGame({...base,format:'duel'});g=q.game;g.restart=0;Object.assign(g.ball,{x:g.bounds.r-6,y:400,vx:600,vy:0,owner:null,last:0,lock:0});q.step(1/60);waitRestart();check(g.score[0]===0&&g.deadBall?.team===1&&g.ball.owner===null,'mini goal outside restart');q.endGame();
// One slalom run: each cone passed on the asked side, then over the finish line.
function weave(g,side=1){
 const go=(x,y)=>{const p=g.players[0];g.restart=0;p.x=x;p.y=y;p.vx=p.vy=0;q.give(p);g.ball.x=x+4;g.ball.y=y;q.step(1/60)};
 for(const c of [...g.cones])go(c.x+2,c.y+c.side*37*side);
 go(850,309);
}
for(const [id,count,i] of [['slalom',16,0],['penalty',3,1],['shot',3,1],['tricks',3,4],['free',2,3]]){q.startGame({...base,format:'duel',drill:id});g=q.game;const old=q.state.player.trained[i];if(id==='slalom')for(let run=0;run<2;run++)weave(g);else if(id==='tricks'){g.drillCount=count;q.checkDrill()}else netted(count);check(g.done&&g.drillCount===count,'completed '+id);check(q.state.player.trained[i]===old+1,'reward '+id);q.finish(true);check(q.state.player.trained[i]===old+1,'no reward duplication');q.endGame()}
for(let i=0;i<6;i++)q.leagueResult(8,0);check(q.state.career.done&&q.state.career.day===6,'season complete');check(q.rank(q.state.career)[0].i===0&&q.state.career.rows[0].pts===18,'table');node('newSeason').onclick();check(q.state.career.league===2&&q.state.career.day===0,'promotion');for(let i=0;i<6;i++)q.leagueResult(0,8);node('newSeason').onclick();check(q.state.career.league===3,'relegation');
node('unlock').onclick();check(q.state.unlock,'demo unlock');node('resetDemo').onclick();check(!q.state.unlock,'demo reset');check(JSON.parse(storage.get('ascheplatz-v1')).player.trained[1]===2,'stored progress');q.startGame({...base,format:'duel',field:'cage',drill:'tricks'});q.game.restart=0;q.trickAction('rainbow');check(q.game.drillCount===1&&q.game.players[1].stun>0,'actual trick action');q.endGame();
q.startGame({...base});q.game.restart=0;let active=q.game.active;q.passAction();check(q.game.ball.owner===null&&q.game.active!==active&&Math.hypot(q.game.ball.vx,q.game.ball.vy)>0,'actual passing');q.endGame();
q.startGame({...base,format:'duel'});q.game.restart=0;q.shotAction();contact17();check(q.game.ball.owner===null&&q.game.ball.vx>0,'actual shot');q.pauseGame();let t=q.game.time;q.step(1/60);check(q.game.paused&&t===q.game.time,'pause freezes timer');q.pauseGame();q.step(1/60);check(q.game.time<t,'resume advances timer');q.endGame();
// Slalom: wrong side and fallen cones cost time, the second run is mirrored, the briefing holds the clock.
{
 q.startGame({...base,format:'duel',drill:'slalom',brief:true});const g=q.game,left=g.time,first=g.cones.map(c=>c.side);
 check(g.brief&&!node('drillBrief').hidden,'briefing first');node('briefGo').onclick();check(!g.brief&&node('drillBrief').hidden&&g.time===left,'briefing costs no time');
 check(g.cones.length===8&&g.cones[1].x-g.cones[0].x<90,'cones close together');
 weave(g,-1);check(g.drillCount===8&&left-g.time>16,'wrong side costs two seconds each');
 check(g.cones.every((c,i)=>c.side===-first[i]&&!c.down),'second run mirrored');
 const c=g.cones[0],p=g.players[0],before=g.time;g.restart=0;p.x=c.x-8;p.y=c.y;q.give(p);q.step(1/60);check(c.down&&before-g.time>1,'fallen cone costs a second');q.endGame();
}
// Boots in a puddle splash, also without the ball.
{
 q.startGame({...base,field:'grass',weather:'rain'});const g=q.game,o=g.spots[0],heard=[];g.restart=0;
 const sound=sandbox.window.SFX;sandbox.window.SFX={...sound,play:k=>heard.push(k)};
 for(const u of g.players){u.x=120;u.y=90+u.id*20;u.vx=u.vy=0}
 const p=g.players[0];p.x=o.x;p.y=o.y;p.vx=150;vm.runInContext('splashSteps()',sandbox);
 const n=heard.length;vm.runInContext('splashSteps()',sandbox);check(n===1&&heard[0]==='splash'&&heard.length===1,'one splash per step');
 p.x=o.x+200;vm.runInContext('splashSteps()',sandbox);check(heard.length===1&&!p.wade,'dry again');sandbox.window.SFX=sound;q.endGame();
}
// New defending drill: wrong technique, too far, cooldown, four alternating correct captures.
q.startGame({...base,format:'duel',field:'grass',drill:'tackle'});g=q.game;
check(g.ball.owner===10&&g.players.length===2,'tackle opponent begins in possession');
const beforeTackle=q.state.player.trained[2],beforeTrick=q.state.player.trained[4];
q.passAction();check(g.drillCount===0&&g.ball.owner===10,'distant bump does not count');
g.players[0].bumpCD=0;g.players[0].x=g.players[1].x-29;g.players[0].y=g.players[1].y;q.passAction();check(g.drillCount===0&&g.tackleReset,'wrong technique does not count');
for(let j=0;j<52;j++)q.step(1/60);
check(g.ball.owner===10&&!g.tackleReset,'wrong technique resets for retry');
for(let i=0;i<4;i++){const a=g.players[0],o=g.players[1];a.x=o.x-(i%2?29:48);a.y=o.y;g.restart=0;o.protect=0;a.stun=a.slideCD=a.bumpCD=0;if(i%2)q.passAction();else q.shotAction();check(g.drillCount===i+1,'correct tackle stage '+i);if(i<3){q.shotAction();check(g.drillCount===i+1,'one credit per attempt');for(let j=0;j<52;j++)q.step(1/60);check(g.ball.owner===10,'next attempt starts with opponent ball')}}
check(g.done&&q.state.player.trained[2]===beforeTackle+1,'tackle rewards Zweikampf');
check(q.state.player.trained[4]===beforeTrick,'tackle does not reward Tricks');
q.finish(true);check(q.state.player.trained[2]===beforeTackle+1,'no duplicated tackle reward');q.endGame();
q.startGame({...base,format:'duel'});g=q.game;g.restart=0;g.players[0].x=g.players[1].x-28;g.players[0].y=g.players[1].y;q.give(g.players[1]);g.players[1].protect=0;q.passAction();check(g.ball.owner===0,'bump wins ball in real duel');check(g.players[0].stun===0,'bump avoids slide recovery');q.endGame();
q.startGame({...base,format:'duel',drill:'tricks'});g=q.game;const oldTr=q.state.player.trained[4],oldZ=q.state.player.trained[2];for(const move of ['rainbow','elastic','pull']){q.trickAction(move);ticks11(86)}check(g.done&&q.state.player.trained[4]===oldTr+1,'three actual tricks improve Tricks');check(q.state.player.trained[2]===oldZ,'tricks do not reward Zweikampf');q.endGame();
q.startGame({...base,field:'ash'});q.render();shot();q.game.restart=0;q.game.time=.01;q.step(1/60);check(q.game.done,'abpfiff');q.endGame();
realStart({...base});check(q.game.cinematic.type==='intro','intro starts');let clock=q.game.time;for(let i=0;i<70;i++)q.step(1/60);check(!q.game.cinematic&&q.game.time===clock,'intro ends without consuming match time');q.game.restart=0;q.scoreGoal(0);check(q.game.cinematic.type==='goal'&&q.game.score[0]===1,'goal cinematic');clock=q.game.time;for(let i=0;i<120;i++)q.step(1/60);check(!q.game.cinematic&&q.game.ball.owner===10&&q.game.time===clock,'goal sequence resumes correct kickoff');q.endGame();
const prior=JSON.parse(storage.get('ascheplatz-v1'));prior.player.alloc=[12,10,8,10];prior.player.trained=[1,2,3,4];prior.player.name='Alter Spielstand';storage.set('ascheplatz-v1',JSON.stringify(prior));vm.runInContext('state=load();settings=state.settings',sandbox);check(q.state.player.alloc.join(',')==='12,10,8,10,10','v0.1 allocation migration');check(q.state.player.trained.join(',')==='1,2,3,4,0','v0.1 training migration');check(q.state.player.name==='Alter Spielstand'&&q.state.career.day===prior.career.day,'v0.1 name and career retained');
// 0.48. A damaged save falls back to the last session and is kept aside.
{
 const good=storage.get('ascheplatz-v1'),P=sandbox.window.AppPlatform,reload=()=>vm.runInContext('state=load();settings=state.settings;hadLocal',sandbox);
 check(reload()&&storage.get('ascheplatz-v1-vorher')===good,'last session kept');
 storage.set('ascheplatz-v1',good.slice(0,200));
 check(reload()&&q.state.player.name==='Alter Spielstand','previous generation restores');
 check(storage.get('ascheplatz-v1-defekt')===good.slice(0,200),'damaged save set aside');
 storage.delete('ascheplatz-v1-vorher');
 check(!reload()&&q.state.player.name==='Alex','nothing readable starts fresh');
 check(!P.restoreBackup('{"player":')&&!P.restoreBackup('null'),'damaged backup refused');
 check(P.restoreBackup(good)&&q.state.player.name==='Alter Spielstand'&&storage.get('ascheplatz-v1')!==good.slice(0,200),'native backup replaces a damaged save');
 check(!P.restoreBackup(good),'healthy local save wins over the backup');
 {const kept=storage.get('ascheplatz-v1'),left=JSON.parse(good);left.settings.hand='right';storage.delete('ascheplatz-v1');storage.delete('ascheplatz-v1-vorher');reload();
  check(P.restoreBackup(JSON.stringify(left))&&node('setHand').value==='right','the settings page follows the backup');storage.set('ascheplatz-v1',kept);reload()}
 // Engines before Safari 15.4 have no Object.hasOwn.
 q.state.street.album=[{field:'ash',rival:0,score:[1,0],tricks:0,air:false}];P.save();
 vm.runInContext('globalThis.hasOwnBefore=Object.hasOwn;delete Object.hasOwn',sandbox);
 check(reload()&&q.state.street.album.length===1,'loads without Object.hasOwn');
 vm.runInContext('Object.hasOwn=hasOwnBefore',sandbox);
 storage.set('ascheplatz-v1',good);reload();
}
// 0.50. The boot follows the curl, and a narrow miss holds the restart, not the clock.
{
 const kinds=[];
 for(const x of [1,-1,0]){
  q.startGame({...base,format:'duel',field:'ash'});const g=q.game,p=g.players[0];g.restart=0;q.give(p);
  if(x)g.strikeStyle={x,y:0};vm.runInContext('hold='+(x?.2:.6),sandbox);q.shotAction();kinds.push(p.technique);q.endGame();
 }
 check(kinds.join()==='inside,outside,laces','boot matches the shot: '+kinds);
 const miss=(aim,again)=>{
  if(!again){q.startGame({...base,format:'duel',field:'ash'});q.game.restart=0}
  const g=q.game,p=g.players[0];g.deadBall=null;g.restart=0;g.keeperReset=0;p.stun=p.slide=0;p.x=g.bounds.r-230;p.y=309;g.players[1].x=g.bounds.l+60;q.give(p);
  q.release(p,1,aim,760,false,'shot',40);for(let i=0;i<90&&!g.out;i++)q.step(1/60);
  check(g.out&&p.mood.kind==='regret'&&g.players[1].mood.kind==='relief','missed chance is felt');
  const time=g.time;let n=0;while(g.out&&n++<400)q.step(1/60);
  check(!g.out&&g.time===time,'clock stands during the look');return n;
 };
 const near=miss(.25),next=miss(.25,true);q.endGame();const wide=miss(.36);q.endGame();
 check(near-wide>55&&near-wide<70,'about one second for a narrow miss '+near+'/'+wide);
 check(next===wide,'no second look right away');
}
// Android back: pause, resume, leave the result, then step out of the app.
q.startGame({...base});check(sandbox.window.AppPlatform.back()&&q.game.paused,'back pauses');check(sandbox.window.AppPlatform.back()&&!q.game.paused,'back resumes');
q.finish(true);check(sandbox.window.AppPlatform.back()&&!q.game,'back leaves the result');
// Frames between two physics steps move evenly and never alter the match.
for(const tempo of ['relaxed','street','classic']){
 q.startGame({...base,tempo});const g=q.game;g.restart=0;for(const p of g.players)p.x=p.homeX;
 Object.assign(g.ball,{owner:null,lock:9,x:500,y:200,vx:500,vy:0,vz:0,z:0,last:0});
 const seen=[],draw=vm.runInContext('render',sandbox);
 sandbox.probe=()=>seen.push([g.elapsed,g.ball.x]);
 vm.runInContext('renderNormal=render;render=()=>probe();last=0;acc=0;before=null',sandbox);
 sandbox.clock=0;let same=0,wrong=0;
 for(let i=0;i<30;i++){
  sandbox.clock+=1000/60;vm.runInContext('loop(clock)',sandbox);
  const kept=[g.elapsed,g.ball.x];
  if(i>2){
   const [t,x]=seen[i],[t0,x0]=seen[i-1];if(t<=t0||x<=x0)same++;
   if(t>kept[0]+1e-9||x>kept[1]+1e-9)wrong++;
  }
 }
 vm.runInContext('render=renderNormal',sandbox);
 check(same===0&&wrong===0,'every frame advances at tempo '+tempo+' ('+same+'/'+wrong+')');q.endGame();
}
sandbox.window.cordova={platformId:'android'};q.state.unlock=true;q.state.nativeFull=false;q.state.trials={};q.startGame({...base,format:'duel'});check(!!q.game,'first native preview');q.endGame();q.startGame({...base,format:'duel'});check(!!q.game,'quitting keeps the native preview');q.finish(true);check(q.state.trials['match:duel:classic']===true,'final whistle uses the preview');q.endGame();q.startGame({...base,format:'duel'});check(!q.game,'second native preview gated');q.startGame({...base,format:'duel',field:'ash'});check(!q.game,'another pitch is not another preview');
for(const [cfg,want] of [[{story:0},'free'],[{story:2},'free'],[{story:3},null],[{yard:true,duelMode:'battle'},'yard'],[{drill:'slalom'},'free'],[{drill:'shot'},'drill:shot'],[{career:true},'career'],[{versus:true,format:'duel'},'versus'],[{format:'team',field:'grass'},'free'],[{format:'team',field:'ash'},'match:team:ash'],[{format:'duel',duelMode:'keepers'},'match:duel:keepers'],[{tour:true},null]])check(vm.runInContext('taste',sandbox)(cfg)===want,'free offer '+JSON.stringify(cfg));
q.startGame({...base,format:'duel',story:3});check(!q.game,'later chapters need the full game');q.startGame({...base,format:'team',field:'grass'});check(!!q.game,'free grass match always available');q.endGame();sandbox.window.AppPlatform.grant();q.startGame({...base,format:'duel'});check(!!q.game,'native entitlement unlocks paid match');q.endGame();
sandbox.window.cordova=null;q.startGame({...base});q.game.restart=0;q.game.power=100;vm.runInContext('hold=.65',sandbox);q.shotAction();contact17();check(q.game.ball.power>0&&q.game.power===0&&q.game.powerFlash>0,'charged power shot consumes meter');q.endGame();
// Passing economy, original wall combo, symmetry, shot poses and bounded replay history.
q.startGame({...base,field:'hall'});g=q.game;g.restart=0;let a=g.players[0],mate=g.players[1],opp=g.players[4];g.power=40;q.passAction();check(g.power===40&&g.ball.delivery.kind==='pass','attempt does not charge meter');q.give(opp);check(g.power===40&&g.combos===0,'intercepted pass not rewarded');q.give(a);q.release(a,1,0,320,false,'pass');q.give(mate);check(g.power===50&&g.combos===1,'arriving pass rewarded once');q.give(mate);check(g.power===50,'repeat possession not rewarded');
q.give(a);vm.runInContext('keys.w=true',sandbox);q.passAction();vm.runInContext('keys.w=false',sandbox);check(g.ball.vy<0&&g.ball.delivery.kind==='pass','pro wall pass aims toward sideboard');Object.assign(g.ball,{x:500,y:g.bounds.t+3,vx:0,vy:-600,owner:null,lock:0});for(const u of g.players){u.x=u.homeX;u.y=u.homeY}q.step(1/60);check(g.ball.delivery.banks===1&&g.ball.vy>0,'wall pass records a real rebound');let powerBefore=g.power;q.give(mate);check(g.power>=powerBefore+21&&g.combos===2,'completed wall pass gives bonus');q.endGame();
q.startGame({...base,field:'ash',difficulty:2});g=q.game;g.restart=0;a=g.players[0];opp=g.players[4];q.give(a);a.protect=0;opp.x=a.x+35;opp.y=a.y;let energy=g.power;q.slide(opp);check(opp.stun===2.6&&g.power===energy&&g.ball.owner===opp.id,'AI sliding has same ash penalty and no home power credit');check(opp.action==='slide'&&opp.actionT>0,'slide pose');q.endGame();
q.startGame({...base});g=q.game;g.restart=0;a=g.players[0];q.shotAction();contact17();check(a.action==='shot'&&a.actionT>0,'kick pose');for(let i=0;i<48;i++)q.step(1/60);check(a.actionT===0&&g.replayFrames.length<=84,'pose expires and history bounded');q.scoreGoal(0);check(g.cinematic.replay.length<=37&&g.cinematic.replay.length>1,'goal trail snapshot');const savedFrame=g.cinematic.replay[0];check(savedFrame.players.length===g.players.length,'replay stores every player');const savedX=savedFrame.players[0].x;g.players[0].x+=20;check(savedFrame.players[0].x===savedX,'replay history independent of live state');check(savedFrame.players.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)&&Number.isFinite(q.run)),'replay player data finite');q.endGame();
// Individual roster development: selected player, capped attribute, records, persistence and actual match stats.
const ownBefore=q.state.player.trained[1],idx=String(q.state.roster[0]),rosterBefore=q.state.rosterTrained[Number(idx)][1];
q.startGame({...base,format:'duel',drill:'penalty',seconds:60,trainingTarget:idx});g=q.game;check(g.cfg.trainingTarget===idx&&g.players[0].stats[1]===49+rosterBefore,'selected roster member actually plays training');g.time=44;netted(3);check(q.state.rosterTrained[Number(idx)][1]===rosterBefore+1&&q.state.player.trained[1]===ownBefore,'only selected roster member improved');check(q.state.trainingRecords[idx+':penalty'].best===16&&q.state.trainingRecords[idx+':penalty'].passes===1,'first medal record');q.finish(true);check(q.state.trainingRecords[idx+':penalty'].passes===1,'medal not duplicated');q.endGame();
q.startGame({...base,format:'duel',drill:'penalty',seconds:60,trainingTarget:idx});g=q.game;g.time=20;netted(3);check(q.state.trainingRecords[idx+':penalty'].best===16&&q.state.trainingRecords[idx+':penalty'].passes===2,'best time retained after slower success');q.endGame();
q.startGame({...base,format:'duel',drill:'penalty',seconds:60,trainingTarget:idx});g=q.game;g.time=.001;q.step(1/60);check(q.state.trainingRecords[idx+':penalty'].passes===2,'failed training does not award record');q.endGame();
q.startGame({...base});g=q.game;check(g.players[1].stats[1]===49+rosterBefore+2,'developed squad attribute used in match');q.endGame();
vm.runInContext('state=load();settings=state.settings',sandbox);check(q.state.trainingRecords[idx+':penalty'].best===16&&q.state.rosterTrained[Number(idx)][1]===rosterBefore+2,'squad progression persists');q.state.rosterTrained[Number(idx)][1]=46;q.startGame({...base,format:'duel',drill:'penalty',seconds:60,trainingTarget:idx});g=q.game;check(g.players[0].stats[1]===95,'roster cap 95');netted(3);check(q.state.rosterTrained[Number(idx)][1]===46,'no increments past cap');q.endGame();
// Distinct play areas, physical loft, height-aware goals and rebounds.
let widths=[],heights=[];
for(const field of ['grass','ash','hall','cage']){q.startGame({...base,field});g=q.game;let bounds=g.bounds;widths.push(bounds.r-bounds.l);heights.push(bounds.b-bounds.t);for(let n=0;n<240;n++)q.step(1/60);check(g.players.every(p=>p.x>=bounds.l&&p.x<=bounds.r&&p.y>=bounds.t&&p.y<=bounds.b),'players inside '+field+' boundaries');q.endGame()}
check(widths[0]>widths[1]&&widths[1]>widths[2]&&widths[2]>widths[3]&&heights[0]>heights[3],'four distinct pitch sizes');
q.startGame({...base,field:'grass'});g=q.game;g.restart=0;a=g.players[0];vm.runInContext('hold=.65;keys.w=true',sandbox);q.shotAction();contact17();vm.runInContext('keys.w=false;hold=0',sandbox);check(g.ball.vz>100&&g.ball.spin!==0,'charged pro shot has vertical velocity and spin');q.step(1/60);check(g.ball.z>0,'shot visibly airborne');q.endGame();
for(const format of ['team','duel']){q.startGame({...base,format});g=q.game;g.restart=0;const limit=format==='team'?49:25;Object.assign(g.ball,{x:g.bounds.r-6,y:309,z:limit,vz:0,vx:600,vy:0,owner:null,last:0,lock:0,spin:0});q.step(1/60);check(g.score[0]===0&&g.ball.vx<0,'crossbar rebounds '+format);q.endGame();q.startGame({...base,format});g=q.game;g.restart=0;Object.assign(g.ball,{x:g.bounds.r-6,y:309,z:limit+18,vz:0,vx:600,vy:0,owner:null,last:0,lock:0,spin:0});q.step(1/60);check(g.score[0]===0,'high shot cannot score '+format);q.endGame()}
q.startGame({...base});g=q.game;g.restart=0;a=g.players[0];Object.assign(g.ball,{x:a.x,y:a.y,z:35,vz:0,vx:0,vy:0,owner:null,last:10,lock:0,spin:0});q.step(1/60);check(g.ball.owner===null,'field player cannot capture high ball');q.give(a);check(g.ball.z===0&&g.ball.vz===0&&g.ball.spin===0,'possession resets physics');q.endGame();
let bounce=[];for(const field of ['ash','grass','hall']){q.startGame({...base,field});g=q.game;g.restart=0;Object.assign(g.ball,{x:550,y:250,z:.1,vz:-110,vx:120,vy:0,owner:null,last:0,lock:0,spin:0});q.step(1/60);bounce.push(g.ball.vz);check(g.ball.z===0&&g.ball.vz>0,'ground impact '+field);q.endGame()}check(bounce[0]<bounce[1]&&bounce[1]<bounce[2],'distinct bounce restitution');
// Fixed set pieces, ball loss while charging and accurate lane choices.
const code=src=>vm.runInContext(src,sandbox);
q.startGame({...base,format:'duel',drill:'free'});g=q.game;a=g.players[0];
code("keys.w=true");q.step(1/60);q.trickAction();check(a.x===635&&a.y===400,'set piece aim does not dribble or trick past wall');
code("keys.w=false");let wall=g.players[2];Object.assign(g.ball,{x:wall.x-5,y:wall.y,vx:300,vy:0,owner:null,last:0});q.step(1/60);
check(g.restart>0&&g.ball.owner===0&&g.drillCount===0,'wall block returns free kick');
g.restart=0;Object.assign(g.ball,{x:500,y:160,vx:1,vy:0,owner:null,last:0});q.step(1/60);check(g.restart>0&&g.ball.owner===0,'stalled practice ball recovers');q.endGame();
q.startGame({...base,field:'ash'});g=q.game;g.restart=0;a=g.players[0];opp=g.players[4];
code('charge()');q.give(opp);code('fire()');check(a.stun===0&&a.slide===0&&g.ball.owner===opp.id,'losing possession cancels charged shot');
code('charge()');check(a.slide>0&&a.stun===2.6,'tackle fires on press');code('fire()');q.endGame();
q.startGame({...base});g=q.game;g.restart=0;
check(code('choosePass({x:0,y:0},[{x:150,y:0,id:1},{x:0,y:90,id:2}],[{x:70,y:0}],1).id')===2,'prefer clear passing lane');
check(code('choosePass({x:0,y:0},[{x:150,y:0}],[{x:70,y:0}],1)')===null,'avoid pass straight into defender');
a=g.players[0];a.x=530;a.y=300;
for(let i=0;i<32;i++)q.step(1/60);
check(g.players[2].x>465&&g.players[1].x<440,'one runner and one supporting player');
q.pauseGame();code('loop(1000)');check(code('raf')===0,'paused renderer sleeps');q.pauseGame();check(code('raf')!==0,'resuming schedules frame');q.endGame();
for(const field of ['grass','ash','cage','hall']){
 q.startGame({...base,field});g=q.game;g.restart=0;
 for(let i=0;i<1200;i++){
  if(i%71===0)q.passAction();if(i%130===0)q.shotAction();if(i%57===0)q.trickAction();
  q.step(1/60);
  assert([g.ball.x,g.ball.y,g.ball.z,g.ball.vz,g.ball.vx,g.ball.vy].every(Number.isFinite));
  assert(g.ball.z>=0);assert(g.players.every(u=>[u.x,u.y].every(Number.isFinite)));
 }
 check(g.time<90,'mixed input stress on '+field);q.endGame()
}
q.startGame({...base,format:'duel',field:'ash',drill:'tackle'});g=q.game;g.restart=0;let actor=g.players[0],victim=g.players[1];actor.x=victim.x-46;actor.y=victim.y;q.slide(actor);check(actor.actionT>0&&g.restart>0,'tackle begins a restart with active pose');const poseTime=actor.actionT;q.step(1/60);check(actor.actionT<poseTime,'visual pose clock runs during a gameplay restart');q.endGame();
// Match play follows the forward camera. The two-dimensional fallback remains side-on.
q.startGame({...base});g=q.game;g.chase=true;g.restart=0;a=g.players[0];
check(g.bounds.r-g.bounds.l===1680&&g.bounds.b-g.bounds.t===960,'expanded grass surface');
code("keys.w=true");q.step(1/60);const initialV=a.vx;
for(let i=0;i<15;i++)q.step(1/60);
check(initialV>0&&a.vx>initialV&&a.x>522&&Math.abs(a.y-309)<.01,'attack up with acceleration');
const offset=g.ball.x-a.x;for(let i=0;i<4;i++)q.step(1/60);
check(Math.abs(offset-(g.ball.x-a.x))>.05,'dribble is not a rigid offset');
code('keys.w=false;keys.d=true');for(let i=0;i<14;i++)q.step(1/60);
check(a.y>324&&a.vy>a.vx,'right stick goes across field');
code('keys.d=false');g.destination={x:a.x+90,y:a.y,id:a.id};
for(let i=0;i<45;i++)q.step(1/60);
check(!g.destination,'tap movement brakes at destination');
q.endGame();
// A tap beyond the post misses. A deliberate shot into the corner hits.
for(const format of ['duel','team'])for(const sign of [-1,1]){
 q.startGame({...base,format});g=q.game;g.restart=0;
 const hero=g.players[0];hero.x=g.bounds.r-158;
 for(const u of g.players.slice(1)){u.x=300;u.y=120}
 q.shotAction(309+sign*99);contact17();
 for(let i=0;i<42&&!g.cinematic&&g.ball.owner===null;i++)q.step(1/60);
 check(!g.score[0],'wide tap is never pulled in '+format+' '+sign);
 q.endGame();q.startGame({...base,format});g=q.game;g.restart=0;
 g.players[0].x=g.bounds.r-158;
 for(const u of g.players.slice(1)){u.x=300;u.y=120}
 q.shotAction(309+sign*(format==='duel'?25:73));contact17();
 for(let i=0;i<32&&!g.cinematic;i++)q.step(1/60);
 check(g.score[0]===1&&g.cinematic.impact,'near-post tap inside '+format+' '+sign);
 const replay=g.cinematic.replay;
 check(replay.some(f=>f.x>g.bounds.r+15)&&replay.length<=92,'bounded net impact');
 q.endGame();
}
// The dotted guide must agree with the live kick, including curl and bounce.
for(const field of ['ash','hall','cage','grass']){
 q.startGame({...base,field});g=q.game;g.restart=0;
 for(const u of g.players.slice(1)){u.x=50;u.y=80}
 code('charge();hold=.48;keys.s=true');q.render();
 const guide=g.guide;check(guide.length>=10&&guide[3].z>0,'charged aim '+field);
 code('fire();keys.s=false');contact17();
 for(const point of guide.slice(0,10)){
  for(let i=0;i<4;i++)q.step(1/60);
  check(Math.hypot(g.ball.x-point.x,g.ball.y-point.y,g.ball.z-point.z)<1e-5,'physical kick follows preview '+field);
 }
 q.render();check(!g.guide,'guide clears on release');q.endGame();
}
q.startGame(base);g=q.game;g.restart=0;
const close=g.players[1];close.x=530;close.y=309;
q.release(g.players[0],1,0,360,false,'pass');q.give(close);
check(g.combos===0&&g.power===40,'no short-pass farming');
q.give(g.players[4]);g.players[4].x=1100;close.x=1080;g.active=0;
g.keepSelection=3;code('helpDefend()');check(g.active===0,'keep manual selection');
g.elapsed=4;code('helpDefend()');check(g.active===close.id,'nearer defender after loss');
q.endGame();
// A buffered give-and-go with sprint held must not send the receiver
// running away from the inbound pass. Contest the lane in a separate test.
for(const field of ['grass','ash','cage','hall']){
 q.startGame({...base,field});g=q.game;g.restart=0;g.chase=true;
 for(const u of g.players)if(u.team===1){u.x=g.bounds.r-16;u.y=g.bounds.b-16}
 code('keys.w=true;keys.shift=true');q.passAction();
 check(g.oneTwo?.from===0&&g.oneTwo?.to===g.active,'passer overlaps '+field);
 q.passAction();check(g.oneTwo.queued,'buffer the return '+field);
 let touch=false;
 for(let i=0;i<56;i++){
  q.step(1/60);
  if(g.ball.owner===2)touch=true;
 }
 check(touch&&g.active===0&&g.ball.owner===0&&g.players[0].x>550&&!g.oneTwo,'return received in stride '+field);
 q.endGame();
}
q.startGame({...base});g=q.game;g.restart=0;
code('keys.shift=true');q.passAction();q.passAction();q.give(g.players[4]);
check(g.oneTwo===null&&g.ball.owner===10,'interception cancels buffered return');q.endGame();
q.startGame({...base});g=q.game;g.restart=0;
code('keys.shift=true;keys.d=true');q.passAction();code('keys.w=true;keys.d=false');q.step(1/60);
check(g.ball.delivery?.held===null&&g.players.find(u=>u.id===g.active).vy<0,'new direction takes over immediately');
q.endGame();
q.startGame({...base});g=q.game;g.restart=0;a=g.players[0];
code('for(let n=0;n<200;n++)burst(getActive(),1/60,true)');
check(a.energy===0&&code('burst(getActive(),1/60,true)')===1,'sprint returns to running speed');
code('for(let n=0;n<160;n++)burst(getActive(),1/60,false)');
check(a.energy===1&&code('burst(getActive(),1/60,true)')>1.3,'reserve recovers');q.endGame();
for(const difficulty of [0,1,2]){
 q.startGame({...base,format:'duel',difficulty});g=q.game;g.restart=0;
 const me=g.players[0],def=g.players[1];def.x=me.x+56;def.y=me.y;
 for(let i=0;i<3;i++){
  me.trickCD=def.stun=0;g.elapsed+=2;q.trickAction();
  const fooled=difficulty===0||i<(difficulty===2?1:2);
  check((def.stun>0)===fooled,'individual feint memory '+difficulty+' '+i);
 }
 const n=g.tricks;
 me.trickCD=def.stun=0;q.trickAction('hook');
 check(g.tricks===n+1,'change move to beat the defender');q.endGame();
}
// Test the previously hidden action in the default quick-play controls.
for(const control of ['simple','pro']){
 q.startGame({...base,control});g=q.game;g.restart=0;q.render();
 check(node('trick').hidden===(control==='pro')&&node('trick').textContent==='TRICK','3+1 skill button '+control);
 q.give(g.players[4]);q.render();
 check(node('trick').textContent==='REMPELN'&&node('pass').textContent==='WECHSEL','separate defensive actions');
 q.endGame();
}
for(const field of ['cage','grass','hall','ash'])for(const difficulty of [0,1,2]){
 q.startGame({...base,format:'duel',field,difficulty,control:'simple'});g=q.game;g.chase=true;g.restart=0;
 const me=g.players[0],op=g.players[1];
 let pressure=false,loss=0,wind=0,recovered=false;
 for(let tick=1;tick<=620;tick++){
  q.step(1/60);
  if(g.duel.pressure>.24)pressure=true;
  if(g.ball.owner===10&&!loss){loss=tick;code('keys.shift=true')}
  if(loss&&g.ball.owner===0){recovered=true;break}
 }
 check(pressure&&loss>=150,'jockey before challenge '+field+' '+difficulty);
 check(recovered&&!g.score[1],'hold chase to recover on '+field+' '+difficulty);
 q.endGame();
 q.startGame({...base,format:'duel',field,difficulty});g=q.game;g.restart=0;
 let started=0,hit=0;
 for(let tick=1;tick<=750;tick++){
  q.step(1/60);
  if(!started&&g.ball.owner===10)started=tick;
  if(!wind&&g.duel.wind)wind=tick;
  if(g.ball.owner===null&&g.ball.vx<0&&g.ball.delivery){hit=tick;break}
 }
 check(started>0&&wind>started&&hit>=wind+24,'visible wind-up after turnover '+field+' '+difficulty);
 q.endGame();
}
for(const [cmd,action] of [['w','nutmeg'],['d','trick'],['s','pull']]){
 q.startGame({...base,format:'duel',field:'cage',control:'simple'});g=q.game;g.chase=true;g.restart=0;
 g.players[1].x=551;code('keys.'+cmd+'=true');q.trickAction();
 check(g.players[0].action===action&&g.tricks===1,'directional skill '+action);
 for(let i=0;i<24;i++)q.step(1/60);
 check(g.ball.owner===0&&({nutmeg:g.players[0].x>560,trick:g.players[0].y>331,pull:g.players[0].x<470})[action],'skill movement '+action);
 q.endGame();
}
q.startGame({...base,format:'duel'});g=q.game;g.restart=0;
Object.assign(g.ball,{x:535,y:345,vx:-410,vy:0,owner:null,last:10,lock:.12});
q.trickAction();q.step(1/60);
check(g.players[0].action==='block'&&g.ball.owner===0,'block widens reach for a moving shot');q.endGame();
// High crosses use the real 60 Hz flight integration. Check contact timing,
// trapping, loss of possession, and tapping versus holding pass.
for(const field of ['grass','ash','cage','hall'])for(const move of ['chest','header','volley','bicycle','plunge']){
 q.startGame({...base,field,control:'simple'});g=q.game;g.restart=0;g.chase=true;
 const [p,r,s]=g.players;Object.assign(p,{x:g.bounds.r-288,y:115});Object.assign(r,{x:g.bounds.r-462,y:310});Object.assign(s,{x:g.bounds.r-249,y:373});
 for(const u of g.players)if(u.team===1&&!u.gk){u.x=g.bounds.l+55;u.y=300}
 code('passDown()');for(let i=0;i<20;i++)q.step(1/60);code('passUp()');
 const delivery=g.ball.delivery;
 check(delivery?.kind==='cross'&&Number.isFinite(delivery.z)&&delivery.to===s.id,'cross to runner '+field);
 // Aim explicitly at the far corner with the left thumb.
 const tx=g.bounds.r-delivery.target.x,ty=309-.94*86*.87-delivery.target.y;
 code('pad.y=-1;pad.x='+ty/tx);
 if(move==='header')code('charge();fire()');
 if(move==='volley')q.trickAction();
 if(move==='bicycle')code('passDown();passUp()');
 if(move==='plunge')code('sprintDown()');
 for(let i=0;i<110&&g.ball.delivery===delivery;i++)q.step(1/60);
 check(s.action===move&&Math.hypot(s.x-g.ball.x,s.y-g.ball.y)<16,'meet '+move+' on '+field);
 if(move==='chest')check(g.ball.owner===s.id&&g.shotCount===0,'control unplayed cross');
 else {
  check(g.ball.z>({header:50,bicycle:42,volley:32}[move]||18)&&g.ball.vx>0&&g.shotCount===1,'finish in the air');
  for(let i=0;i<32&&!g.cinematic;i++)q.step(1/60);
  // Low finishes meet the ball closer to the big goal, where the keeper still covers the angle.
  const saved=move==='header'||['grass','ash'].includes(field)&&move!=='bicycle';
  check(saved?g.ball.last===g.players[7].id:g.score[0]===1,'open far corner vs keeper '+move+' '+field);
 }
 q.endGame();
}
q.startGame(base);g=q.game;g.restart=0;code('passDown();passUp()');ticks11(10);
check(g.ball.delivery?.kind==='pass'&&!g.ball.vz,'short tap keeps pass on ground');q.endGame();
q.startGame(base);g=q.game;g.restart=0;code('passDown()');q.give(g.players[4]);code('passUp()');
check(g.ball.owner===10&&!g.passHold,'loss cancels a held cross');q.endGame();
// Test the real opening (the helper for mechanics cases skips cinematic states).
for(const format of ['team','duel'])for(const control of ['simple','pro']){
 realStart({...base,control,format,field:'cage'});g=q.game;g.chase=true;
 const me=g.players[0],rival=g.players.find(u=>u.team===1),before=rival.x;
 for(let i=0;i<600;i++)q.step(1/60);
 check(g.awaitKick&&g.time===90&&rival.x===before&&g.ball.owner===0,'wait at the first kick '+control);
 if(control==='simple')code('keys.w=true');else code('charge()');
 for(let i=0;i<18;i++)q.step(1/60);
 check(!g.awaitKick&&g.time<90&&g.ball.owner===0,'kickoff via controls '+control);
 q.scoreGoal(1);
 for(let i=0;i<300;i++)q.step(1/60);
 check(g.awaitKick&&g.ball.owner===0&&g.score[1]===1,'controlled restart after conceding');
 q.trickAction();q.step(1/60);
 check(!g.awaitKick&&me.action==='trick','restart by trick');
 q.endGame();
}
// Second thumb works independently from the player's direction.
for(const [x,y,move] of [[0,-1,'rainbow'],[1,-1,'nutmeg'],[1,0,'elastic'],[1,1,'roulette'],[0,1,'pull'],[-1,1,'roulette'],[-1,0,'elastic'],[-1,-1,'nutmeg']]){
 q.startGame({...base,format:'duel'});g=q.game;g.restart=0;
 const me=g.players[0],rival=g.players[1];rival.x=572;
 code('keys.a=true;flick('+x+','+y+')');
 check(me.action===move&&g.tricks===1,'gesture '+x+','+y);
 let peak=0;for(let i=0;i<53;i++){q.step(1/60);peak=Math.max(peak,g.ball.z)}
 check(g.ball.owner===0&&g.ball.z===0,'control after '+move);
 check(move==='rainbow'?peak>80:peak===0,'actual lift only on rainbow');
 q.endGame();
}
for(const format of ['duel','team']){
 q.startGame({...base,format});g=q.game;g.restart=0;
 code('charge()');for(let i=0;i<48;i++)q.step(1/60);code('fire()');contact17();
 check(g.ball.power>0&&g.players[0].action==='power','full hold power without meter '+format);
 q.endGame();
}
// A dive commits before impact, changes position and can miss the corner.
for(const team of [0,1])for(const side of [-1,1])for(const near of [true,false]){
 q.startGame(base);g=q.game;g.restart=0;
 const dir=team?-1:1,keeper=g.players.find(u=>u.gk&&u.team===team);
 const shooter=g.players.find(u=>!u.gk&&u.team!==team);
 for(const u of g.players)if(!u.gk)u.y=120;
 const gap=near?262:83;
 Object.assign(shooter,{x:keeper.x+dir*gap,y:309});
 q.give(shooter);q.release(shooter,-dir*gap,side*(near?49:55),near?618:875,false,'shot',near?150:30);
 let jump=0,parry=0,stretch=0;
 for(let i=1;i<=53&&!g.cinematic;i++){
  q.step(1/60);
  if(!jump&&keeper.dive)jump=i;
  stretch=Math.max(stretch,side*(keeper.y-309));
  if(g.ball.last===keeper.id&&g.ball.vx*dir>0){parry=i;break}
 }
 check(jump>0,'keeper commits on a shot');
 if(near)check(stretch>15&&parry>jump+10&&!g.cinematic,'dive and deflect on correct side');
 else check(g.score[1-team]===1,'out of reach shot scores');
 q.endGame();
}
q.startGame({...base,format:'duel',field:'cage'});g=q.game;g.restart=0;
q.give(g.players[1]);Object.assign(g.players[1],{x:622,y:309,protect:0});
q.slide(g.players[0]);check(g.ball.owner===10,'slide begins out of reach');
for(let i=0;i<30&&g.ball.owner!==0;i++)q.step(1/60);
check(g.ball.owner===0&&g.players[1].action==='tumble','slide makes contact while moving');q.endGame();
q.startGame({...base,format:'duel',field:'cage'});g=q.game;g.restart=0;
q.give(g.players[1]);Object.assign(g.players[1],{x:546,y:309,protect:0});
code("keys.a=true");q.slide(g.players[0]);
for(let i=0;i<28;i++)q.step(1/60);
check(g.players[0].x<425&&g.ball.owner===10,'slide away from carrier misses');q.endGame();
// Gamepad
q.startGame({...base,format:'duel'});g=q.game;g.restart=0;g.chase=true;
const hardware={index:1,mapping:'standard',axes:[0,-1,.88,.84],buttons:Array.from({length:6},()=>({pressed:false}))};
sandbox.navigator={getGamepads:()=>[null,hardware]};
code('controller()');q.step(1/60);
check(!g.players[0].actionT,'outward edge waits for gesture');hardware.axes=[0,-1,0,0];code('controller()');
check(g.players[0].action==='roulette'&&code('controls()[0]')===1,'gamepad axes');
for(let i=0;i<80;i++){code('controller()');q.step(1/60)}
check(g.players[0].actionT===0,'released stick does not repeat');
hardware.axes=[.13,.01,0,0];code('controller()');
check(code('hypot(...controls())')===0,'controller drift dead zone');
hardware.buttons[2].pressed=true;code('controller()');check(code('shotHeld'),'gamepad shoot');
sandbox.navigator.getGamepads=()=>[];code('controller()');check(!code('shotHeld'),'disconnect cancels shot');
delete sandbox.navigator;q.endGame();
// Test the actual first approach with the same buttons the player uses.
for(const field of ['grass','cage','hall','ash'])for(const difficulty of [0,1,2]){
 for(const mode of ['cut','skill']){
  q.startGame({...base,format:'duel',field,difficulty});g=q.game;g.restart=0;g.chase=true;
  const [runner,marker]=g.players,keys=code('keys');keys.w=true;
  for(let n=0;n<120&&!g.duel.rush;n++)q.step(1/60);
  check(g.duel.rush&&g.ball.owner===0,'visible approach '+field+' '+difficulty);
  if(mode==='skill')q.trickAction();
  for(let n=0;n<64;n++){
   keys.d=mode==='cut'&&n<34;
   q.step(1/60);
  }
  check(g.ball.owner===0&&runner.x>marker.x&&g.power===(mode==='cut'?12:35),'beat committed marker '+field+' '+difficulty+' '+mode);
  q.endGame();
 }
}
q.startGame({...base,format:'duel',field:'grass'});g=q.game;g.restart=0;g.chase=true;
code('keys.w=keys.shift=true');
for(let i=0;i<120&&g.ball.owner===0;i++)q.step(1/60);
check(g.ball.scramble>0&&g.ball.owner===null&&Math.abs(g.ball.vy)>170,'long touch into the tackle comes loose');
for(let i=0;i<5;i++)q.step(1/60);
check(g.ball.owner===null&&!g.duel.rush,'no instant possession award on a poke');q.endGame();
// Compare handling with identical starting stats. A fast run should have
// alternating touches with free roll between them, even on a compact pitch.
const savedRole=q.state.player.role,handlingResults={};
for(const role of ['Sprinter','Techniker','Allrounder','Abwehrchef','Torjäger']){
 q.state.player.role=role;q.startGame({...base,format:'duel'});g=q.game;g.restart=0;g.chase=true;
 const [runner,op]=g.players,keys=code('keys');op.stun=8;op.x=g.bounds.r-16;
 keys.w=keys.shift=true;
 const ahead=[],boots=new Set();
 for(let i=0;i<60;i++){
  q.step(1/60);
  if(i>15){ahead.push(g.ball.x-runner.x);boots.add(runner.touch.side)}
 }
 check(boots.size===2&&Math.min(...ahead)>10&&Math.max(...ahead)-Math.min(...ahead)>6,'alternating dribble '+role);
 const x=runner.x;keys.w=false;keys.s=true;let plant=false,reverse=0;
 for(let i=1;i<=23;i++){
  q.step(1/60);
  if(runner.brake>0)plant=true;
  if(!reverse&&runner.vx< -75)reverse=i;
 }
 check(plant&&reverse>2&&reverse<18,'brake and turn '+role);
 handlingResults[role]={x,reverse,lead:Math.max(...ahead),charge:code('chargeTime(getActive())')};
 q.endGame();
}
q.state.player.role=savedRole;
const roles=handlingResults;
check(roles.Sprinter.x>roles.Allrounder.x&&roles.Sprinter.lead>roles.Techniker.lead,'extra sprint has a cost');
check(roles.Techniker.reverse<roles.Sprinter.reverse&&roles.Torjäger.charge<roles.Allrounder.charge,'turning and shooting profiles');
for(const format of ['duel','team']){
 q.startGame({...base,format});g=q.game;g.restart=0;
 const me=g.players[0],rival=g.players.find(u=>u.team===1);
 for(const u of g.players)if(u!==rival&&u!==me)u.y=106;
 Object.assign(rival,{x:me.x-32,y:me.y+12});me.protect=0;
 for(let n=0;n<24;n++)code('contest(1/60);carry(getActive(),g.ball,1/60)');
 const screened=g.duel.pressure;
 check(g.duel.shield&&me.guard<0&&g.ball.y<me.y,'weak side protected '+format);
 Object.assign(rival,{x:me.x+33,y:me.y});g.duel.pressure=0;
 for(let n=0;n<24;n++)code('contest(1/60);carry(getActive(),g.ball,1/60)');
 check(g.duel.pressure>screened*2&&!g.duel.shield&&g.ball.owner===0,'front pressure vs shield '+format);
 for(let n=0;n<60&&g.ball.owner===0;n++)code('contest(1/60)');
 check(g.ball.owner===rival.id,'sustained pressure wins '+format);
 q.endGame();
}
// An opponent pushing into a motionless player must not turn them around.
q.startGame({...base,format:'duel'});g=q.game;g.restart=0;
const [still,charger]=g.players;
Object.assign(charger,{x:still.x+27,y:still.y,vx:-165});
code('bodyContact(g.players[0],g.players[1]);steer(getActive(),0,0,1/60,23)');
check(still.dx===1&&still.shoulder>0&&charger.vx> -165,'body impact preserves heading and transfers momentum');q.endGame();
// The opponent only counters an aggressive approach on their own restart.
for(const difficulty of [0,1,2])for(const rush of [false,true]){
 q.startGame({...base,format:'duel',difficulty});g=q.game;g.restart=0;g.chase=true;
 code('kickoff(1)');g.restart=0;
 const [runner,op]=g.players;
 const keys=code('keys');keys.w=rush;
 for(let n=0;n<126;n++)q.step(1/60);
 check(!!(g.duel.escape||g.duel.previousEscape)?.committed===(rush&&difficulty>0),'react to straight charge only '+difficulty+' '+rush);
 check(!g.score[1],'no immediate goal on restart');
 q.endGame();
}
q.startGame({...base,format:'duel'});g=q.game;g.restart=0;
const [defender,holder]=g.players;
q.give(holder);
Object.assign(holder,{x:500,y:309,dx:-1,dy:0,protect:0});
Object.assign(defender,{x:532,y:309});code('contest(1/60)');
q.bump(defender);check(g.ball.owner===holder.id&&holder.guard,'rear challenge hits shoulder');
Object.assign(defender,{x:500,y:341,bumpCD:0});code('contest(1/60)');q.bump(defender);
check(g.ball.owner===defender.id,'side challenge can win the ball');q.endGame();
// Body to body: a shove moves the balance, a sprint during the wind-up turns it,
// the loser goes down and a beaten carrier spills the ball.
function clinch86(ours){
 q.startGame({...base,format:'duel',field:'hall'});g=q.game;g.restart=0;
 const [me,op]=g.players;q.give(ours?me:op);
 Object.assign(me,{x:600,y:309,dx:ours?-1:1,dy:0,protect:0});Object.assign(op,{x:633,y:309,dx:ours?-1:1,dy:0,protect:0});
 g.ball.x=ours?582:651;g.ball.y=309;code('keys={}');
 for(let i=0;i<5;i++)code('contest(1/60);clinch(1/60)');
 check(g.duel.clinch>.3&&me.press>.3&&op.press>.3,'two players lean in');return [me,op];
}
{
 let [me,op]=clinch86(true);g.duel.load={t:.2,wait:.42};g.duel.push=-.2;code('keys={shift:true};contest(1/60);clinch(1/60)');
 check(op.stun>0&&!me.stun&&g.ball.owner===me.id&&me.exitBurst>0,'answered shove floors the challenger');q.endGame();
 [me,op]=clinch86(true);g.duel.load={t:.5,wait:.42};g.duel.push=.6;code('contest(1/60);clinch(1/60)');
 check(me.stun>0&&g.ball.owner===null&&g.ball.scramble>0,'unanswered shove spills the ball');q.endGame();
 [me,op]=clinch86(false);g.duel.nextLoad=1e9;g.duel.push=.1;code('keys={shift:true};contest(1/60);clinch(1/60)');
 check(g.duel.push>.4&&me.thrust>0,'sprint shoves the carrier');const once=g.duel.push;
 code('keys={};clinch(1/60);keys={shift:true};clinch(1/60)');check(g.duel.push<once+.2,'hammering the button does not add up');q.endGame();
 [me,op]=clinch86(true);op.x=690;g.duel.calm=.6;g.duel.sprintHeld=false;code('keys={shift:true};contest(1/60);clinch(1/60)');
 check(me.exitBurst>.2&&op.lag>g.elapsed,'sudden sprint after walking the ball');code('keys={}');q.endGame();
 q.startGame({...base,format:'team'});g=q.game;g.restart=0;for(let i=0;i<60;i++)q.step(1/60);check(!g.players.some(u=>u.press),'team matches keep their contact rules');q.endGame();
}
// Combos use the actual action clock, free-flight integrator and scoring rules.
function chainSetup(format='duel',control='pro',field='cage'){
 q.startGame({...base,format,control,field});g=q.game;g.restart=0;g.chase=true;
 const player=g.players[0],rival=g.players.find(u=>u.team===1);
 Object.assign(rival,{x:player.x+59,y:player.y});
 return [player,rival];
}
function ticks11(n){for(let i=0;i<n;i++)q.step(1/60)}
for(const format of ['duel','team'])for(const control of ['simple','pro'])
for(const field of ['grass','ash','cage','hall'])for(const count of [2,3]){
 const [player]=chainSetup(format,control,field);
 q.trickAction();ticks11(13);q.trickAction();q.trickAction();
 check(g.chain?.moves.length===1&&g.chain.queued.variant==='roulette','only one buffered input');
 ticks11(36);q.render();
 check(g.chain?.moves.length===2&&player.action==='roulette'&&node('shoot').textContent==='VOLLEY','second link during cooldown');
 if(count===3){
  q.trickAction();ticks11(37);q.render();
  check(g.chain?.moves.length===3&&player.action==='rainbow'&&node('shoot').textContent==='FALLRÜCK','third link with button');
 }
 code('charge();fire()');
 check(g.chain.queued?.finish&&g.shotCount===0,'early finisher tap waits for the foot');
 for(let i=0;i<60&&!g.ball.delivery;i++)q.step(1/60);
 check(!g.chain&&g.ball.delivery?.self&&g.ball.owner===null&&player.action==='scoop','free lift');
 q.trickAction();ticks11(g.ball.delivery.remaining-1);
 check(!g.shotCount&&g.ball.z>45&&player.action===(count===3?'bicycle':'volley'),'self-set cannot be switched to header');
 q.step(1/60);
 check(g.shotCount===1&&g.ball.vx>0&&g.ball.delivery.kind==='shot'&&g.ball.power>0,'one actual shot at contact');
 check(g.replayFrames.at(-1).players[0].contactAim?.z===g.ball.z,'contact saved for the replay');
 q.endGame();
}
// The second tap is optional. Only the first attempt counts. The
// contact tick, direction, and number of shots never depend on the bonus.
for(const format of ['duel','team'])for(const count of [2,3]){
 let direction;
 for(const when of [0,12,11,1]){
  chainSetup(format);q.trickAction();ticks11(13);q.trickAction();ticks11(36);
  if(count===3){q.trickAction();ticks11(37)}
  code('pad.x=.24;pad.y=-1;charge();fire();pad.x=pad.y=0');
  for(let i=0;i<60&&!g.ball.delivery;i++)q.step(1/60);
  const f=g.ball.delivery;
  check(f?.self&&f.window===11,'the timed strike opens on a self-set');
  ticks11(f.remaining-(when||1));q.render();
  if(when){
   check((node('shoot').textContent==='JETZT!')===(when<=11),'timing cue matches the contact clock');
   code('charge();fire()');
   if(when===12){ticks11(2);code('charge();fire()')}
  }
  check(!g.shotCount,'timing tap cannot launch a shot');
  ticks11(f.remaining);
  const b=g.ball,success=when===11||when===1;
  check(g.shotCount===1&&b.delivery.timed===success&&g.replayFrames.at(-1).timed===success,'one strike saved in the replay');
  const speed=Math.hypot(b.vx,b.vy);
  check(Math.abs(speed-(count===2?773:860)*(success?1.16:1))<.01,'only a well-timed shot accelerates');
  if(!when)direction=b.vy/b.vx;
  check(Math.abs(b.vy/b.vx-direction)<.001,'manual aim retained');
  q.endGame();
 }
}
for(const side of [-1,1])for(const special of ['double','vcut']){
 const [player]=chainSetup();
 code(special==='double'?'flick('+(-side)+',0)':'flick(0,1)');
 ticks11(7);code('flick('+side+',0)');ticks11(29);
 check(player.action===special&&player.moveSide===side,'linked flick '+special+' '+side);
 const y=player.y;ticks11(34);
 check((player.y-y)*side>8,'actual direction change '+special+' '+side);
 q.endGame();
}
{
 const [player,def]=chainSetup();def.x=player.x+220;q.trickAction();
 check(!g.chain,'a skill in open space cannot start a chain');q.endGame();
}
{
 const [player,def]=chainSetup();q.trickAction('elastic',1);q.trickAction('elastic',1);
 check(!g.chain.queued&&g.chain.moves.length===1,'same skill cannot farm links');
 q.trickAction('elastic',-1);q.give(def);q.give(player);ticks11(37);
 check(!g.chain&&player.action!=='double','interception cancels pending move');q.endGame();
}
{
 chainSetup('team');q.trickAction();q.trickAction();ticks11(31);q.passAction();
 check(!g.chain&&g.ball.delivery?.kind==='pass','pass breaks chain');q.endGame();
}
{
 chainSetup();q.trickAction();q.trickAction();ticks11(33);code('charge()');ticks11(48);code('fire()');contact17();
 check(!g.chain&&g.players[0].action==='power'&&!g.ball.delivery.self,'hold still charges power shot');q.endGame();
}
{
 chainSetup();q.trickAction();q.trickAction();ticks11(31);q.shotAction();q.pauseGame();q.step(2);
 check(!g.chain.queued&&g.chain.moves.length===2,'pause cancels buffered shot only');
 q.pauseGame();ticks11(130);
 check(!g.chain&&!g.shotCount,'chain timeout in match time');q.endGame();
}
{
 const [player,def]=chainSetup();q.trickAction();q.trickAction();ticks11(74);q.shotAction();
 Object.assign(def,{x:g.ball.x,y:g.ball.y,stun:0});code('ballStep(1/60)');
 check(g.ball.owner===def.id&&!g.ball.delivery&&!g.shotCount,'defender can interrupt lift');
 q.endGame();
}
// The tempo is a wall-clock preference. Physics and timed drills stay at 60 Hz.
{
 q.startGame({...base});g=q.game;g.cinematic=null;
 check(code('matchRate()')===.85,'Street is the default');
 q.pauseGame();
 for(const [pace,rate] of [['classic',1],['relaxed',.72],['street',.85]]){
  node('pauseTempo').value=pace;node('pauseTempo').onchange();
  check(code('matchRate()')===rate&&g.paused&&node('tempo').value===pace&&
   JSON.parse(storage.get('ascheplatz-v1')).settings.tempo===pace,'live pace and saved preference '+pace);
 }
 q.endGame();
 q.startGame({...base,format:'duel',tempo:'relaxed',drill:'penalty'});
 check(code('matchRate()')===1,'same timing in training');q.endGame();
}
for(const field of ['grass','ash','cage','hall'])for(const team of [0,1])for(const side of [-1,1]){
 for(const [loft,style] of [[0,'low'],[197,'fly'],[206,'rise']]){
  q.startGame({...base,field});g=q.game;g.restart=0;
  const dir=team?-1:1,keeper=g.players.find(u=>u.gk&&u.team===team);
  const shooter=g.players.find(u=>!u.gk&&u.team!==team);
  for(const u of g.players)if(!u.gk)u.y=120;
  Object.assign(shooter,{x:keeper.x+dir*262,y:309});
  q.give(shooter);q.release(shooter,-dir*262,style==='rise'?0:49*side,618,false,'shot',loft);
  for(let i=0;i<42&&g.ball.last===shooter.id;i++)q.step(1/60);
  const d=keeper.dive;
  check(d?.type===style&&d.contact>d.plant&&d.gloveZ>=0,'glove contact '+style+' '+field);
  check(g.ball.last===keeper.id&&g.ball.vx*dir>0&&g.ball.owner===null&&!g.cinematic,'rebound away from goal');
  check(style==='rise'?Math.abs(keeper.y-309)<2:side*g.ball.vy>0,'keeper reaches the correct side');
  ticks11(45);
  check(!keeper.dive&&keeper.actionT===0,'keeper recovery');q.endGame();
 }
}
for(const drill of ['penalty','free','shot']){
 q.startGame({...base,format:'duel',drill});g=q.game;g.restart=0;
 const keeper=g.players.find(u=>u.gk),p=g.players[0];
 for(const u of g.players)if(!u.gk)u.y=120;
 Object.assign(p,{x:keeper.x-262,y:309});
 q.release(p,262,46,618,false,'shot',160);ticks11(27);
 check(keeper.dive?.type==='fly'&&g.keeperReset>0,'parry stays visible during '+drill);
 ticks11(80);check(g.ball.owner===0&&g.drillCount===0&&g.ball.z===0,'practice restart '+drill);q.endGame();
}
for(const difficulty of [0,1,2])for(const offset of [55,200]){
 q.startGame({...base,format:'duel',field:'cage',difficulty});g=q.game;g.restart=0;
 const [p,r]=g.players;q.give(r);
 Object.assign(r,{x:g.bounds.l+155,y:309});Object.assign(p,{x:r.x-105,y:309+offset});ticks11(10);
 const duration=[.98,.80,.62][difficulty];
 g.duel.wind={duration,remaining:duration,y:333,lane:r.y};
 q.trickAction();
 check(g.duel.block>duration,'a block at the cue covers release');
 for(let i=0;i<130&&!g.cinematic&&g.ball.owner!==0;i++)q.step(1/60);
 check(offset===55?g.ball.owner===0:g.score[1]===1,'block needs reachable lane '+difficulty);
 q.endGame();
}
const slides={};
for(const field of ['grass','cage','hall','ash']){
 const reach=[];
 for(const vx of [0,235]){
  q.startGame({...base,format:'duel',field});g=q.game;g.restart=0;
  const [runner,rival]=g.players;runner.vx=vx;q.give(rival);q.slide(runner);ticks11(28);
  reach.push(runner.x-500);q.endGame();
 }
 check(reach[1]>reach[0]+22,'running start adds distance '+field);slides[field]=reach[1];
}
check(slides.hall>slides.grass&&slides.grass>slides.cage&&slides.cage>slides.ash,'pitch friction');
{
 q.startGame({...base,format:'duel',field:'cage'});g=q.game;g.restart=0;
 const [a,b]=g.players;q.give(b);Object.assign(b,{x:a.x-31,y:a.y,protect:0});
 code('keys.w=true');g.chase=true;q.slide(a);ticks11(4);
 check(g.ball.owner===b.id,'cannot slide through the back of the boot');q.endGame();
}
// Both touchlines, either last touch, all four aerial options.
for(const field of ['grass','ash'])for(const side of [-1,1])for(const finish of ['header','plunge','volley','bicycle','short','ai']){
 q.startGame({...base,field});g=q.game;g.restart=0;
 const b=g.ball,ai=finish==='ai';
 Object.assign(b,{owner:null,x:g.bounds.r-333,y:side<0?g.bounds.t+1:g.bounds.b-1,vx:0,vy:side*190,last:ai?0:10});
 q.step(1/60);
 waitRestart();const clock=g.time,r=g.throwIn;
 check(r?.team===Number(ai)&&r.side===side&&b.z>50,'correct throw and raised ball');
 ticks11(16);q.render();
 check(g.time===clock&&b.owner===r.id&&node('trick').hidden,'throw-in stops the game clock');
 if(ai){ticks11(80);check(!g.throwIn&&b.delivery?.thrown,'AI throws automatically');q.endGame();continue}
 check(node('pass').textContent==='FLANKE'&&node('shoot').textContent==='KURZ','restart controls');
 if(finish==='short')code('charge()');else code('passDown()');
 ticks11(27);
 check(!g.throwIn&&b.delivery?.thrown,'released from hands');
 if(finish==='short'){
  for(let i=0;i<60&&b.owner===null;i++)q.step(1/60);
  check(b.owner===r.near,'short throw to feet');
 }else{
  code("requestFinish('"+finish+"')");
  for(let i=0;i<120&&b.delivery?.kind==='cross';i++)q.step(1/60);
  check(g.shotCount===1&&b.last===r.far&&g.players.find(p=>p.id===r.far).action===finish,'throw to '+finish);
 }
 q.endGame();
}
for(const field of ['hall','cage'])for(const side of [-1,1])for(const gap of [26,101,220]){
 q.startGame({...base,format:'duel',field});g=q.game;g.restart=0;g.chase=false;
 const [p,r]=g.players;r.x=g.bounds.r-28;r.stun=8;
 p.y=side<0?g.bounds.t+gap:g.bounds.b-gap;
 code('keys.'+(side>0?'s':'w')+'=true');q.render();
 check(node('pass').textContent==='BANDE','signal the board lane');q.passAction();
 for(let i=0;i<118&&g.ball.owner===null;i++)q.step(1/60);
 check(g.boardFlash&&g.power===18&&g.ball.owner===p.id&&!g.throwIn,'bank return '+field+' '+gap);
 q.endGame();
}
for(const field of ['hall','cage','grass','ash'])for(const duration of [0,.10,.14,.27,'wall']){
 if(duration==='wall'&&!['hall','cage'].includes(field))continue;
 q.startGame({...base,format:'duel',field});g=q.game;g.restart=0;g.chase=false;
 Object.assign(g.players[1],{x:g.bounds.r-28,y:152,stun:8});
 if(duration===.14)g.players[0].stats[1]=95;
 if(duration==='wall')code('hold=.27;keys.shift=true;[pad.x,pad.y]=vec(R-getActive().x,mirrorLane(getActive(),{y:CY-16},1))');else code('hold='+duration);
 q.shotAction();contact17();for(let i=0;i<190&&!g.cinematic&&g.ball.owner===null;i++)q.step(1/60);
 if(duration==='wall')check(g.boardFlash&&g.score[0]===1,'directed bank shot');
 else if(duration<.2)check(!g.score[0]&&g.ball.x<g.bounds.r-28,'tap does not score from midfield');
 else check(g.score[0]===1,'placed shot into empty net');
 q.endGame();
}
for(const control of ['simple','pro'])for(const field of ['hall','cage','grass','ash']){
 q.startGame({...base,control,field});g=q.game;g.restart=0;
 Object.assign(g.players[0],{x:g.bounds.r-214,y:g.bounds.t+50});
 q.render();check(node('pass').textContent==='FLANKE','show context cross');
 code('passDown();passUp()');check(g.ball.delivery?.kind==='cross','wing cross on tap');
 q.endGame();
}
// A moving receiver used to drag the last fourteen pass samples forever.
q.startGame({...base});g=q.game;g.restart=0;q.passAction();
let sawTrail=false;
for(let i=0;i<70&&g.ball.owner===null;i++){q.step(1/60);sawTrail||=g.trail.length>1}
check(sawTrail&&g.ball.owner!=null&&!g.trail.length,'clean first touch');
code('keys.d=true');ticks11(24);check(!g.trail.length,'no tether while dribbling');q.endGame();
for(const format of ['duel','team'])for(const hasBall of [true,false]){
 const run=(stick,fast)=>{
  q.startGame({...base,format});g=q.game;g.restart=0;g.chase=true;
  const p=g.players[0],x=p.x;
  g.players.slice(1).forEach((m,i)=>Object.assign(m,{x:g.bounds.r-45,y:110+55*i,stun:8}));
  if(!hasBall)Object.assign(g.ball,{owner:null,x:g.bounds.r-150,y:88});
  code('pad.y=-'+stick+';sprint='+fast);ticks11(60);
  const d=p.x-x;q.endGame();return d;
 };
 const normal=run(1,false);
 check(run(1,true)>normal*1.50,'full sprint '+format);
 check(run(.55,true)>normal*1.50,'partial stick sprint '+format);
 if(hasBall)check(run(0,true)>normal*1.50,'straight sprint from rest');
}
for(const format of ['duel','team'])for(const chase of [true,false])for(const aimed of [true,false]){
 q.startGame({...base,format});g=q.game;g.restart=0;g.chase=chase;
 const p=g.players[0];
 Object.assign(p,{x:g.bounds.r-210,y:445,dx:1,dy:0});
 for(const u of g.players.slice(1))Object.assign(u,{x:200,y:90,stun:6});
 const slope=aimed?(309-p.y)/210:0;
 code(chase?'pad.y=-1;pad.x='+slope:'pad.x=1;pad.y='+slope);
 code('charge()');ticks11(16);
 const guide=code('shotGuide(getActive())');
 check(guide.end?.onTarget===aimed,'preview off-axis '+format+' '+chase);
 code('fire()');contact17();
 check(Math.abs(g.ball.vy/g.ball.vx-slope)<1e-6,'no shot magnet');
 for(let i=0;i<72&&g.ball.owner===null&&!g.cinematic;i++)q.step(1/60);
 check(g.score[0]===Number(aimed),'real off-axis shot '+format+' '+chase);q.endGame();
}
q.startGame({...base});g=q.game;g.restart=0;g.chase=true;
code('charge();keys.a=true');ticks11(12);code('keys.a=false');
const yaw=g.aimAngle;ticks11(5);code('fire()');contact17();
check(yaw<-.20&&Math.abs(Math.atan2(g.ball.vy,g.ball.vx)-yaw)<.00001,'keyboard fine aim freezes until kick');q.endGame();
// Exercise the actual sound mixer with deterministic Web Audio gain nodes.
{
 const gains=[],starts=[];
 class Context{
  constructor(){this.currentTime=1;this.state='inactive'}
  createGain(){
   const gain={value:0,cancelScheduledValues(){return this},setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v}};
   gains.push(gain);return {gain,connect(){},disconnect(){}};
  }
  createBufferSource(){return {connect(){},disconnect(){},start(){starts.push(this.buffer)},stop(){this.onended?.()}}}
  decodeAudioData(data,done){done(new Uint8Array(data)[0])}
 }
 const window={AudioContext:Context,addEventListener(){},StreetAudio:{beat:'A',crowd:'B',clap:'C',goal:'D'}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../www/js/sfx.js'),'utf8'),{window,setTimeout:f=>f(),atob:x=>x,document:{addEventListener(){}}});
 const sound=window.SFX;sound.init();const [music,crowd,fx]=gains;
 check(music.value>0&&!crowd.value,'menu only music');
 sound.scene('game');check(!music.value&&crowd.value&&fx.value,'stadium only during play');
 sound.play('trick');check(starts.at(-1)===67,'applause on trick');
 sound.play('goal');check(!music.value&&starts.at(-1)===68,'no beat after scoring');
 for(const scene of ['pause','result']){sound.scene(scene);check(!music.value&&!crowd.value&&!fx.value,'quiet '+scene)}
 sound.scene('menu');check(music.value>0&&!crowd.value,'music back in menu');
}
// Sounds made on the spot follow the volume for effects, too.
{
 const peaks=[],param=ear=>({value:0,setValueAtTime(){return this},cancelScheduledValues(){return this},setTargetAtTime(){return this},exponentialRampToValueAtTime(v){if(ear&&v>.001)peaks.push(v);return this}});
 class Context{
  constructor(){this.state='running';this.currentTime=1}
  createGain(){return {gain:param(true),connect:x=>x,disconnect(){}}}
  createOscillator(){return {frequency:param(),connect:x=>x,start(){},stop(){}}}
  createBufferSource(){return {connect:x=>x,disconnect(){},start(){},stop(){}}}
 }
 const window={AudioContext:Context,addEventListener(){}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../www/js/sfx.js'),'utf8'),{window,setTimeout:f=>f(),atob:x=>x,document:{addEventListener(){}}});
 const loud=v=>{peaks.length=0;window.SFX.setLevel('fx',v);window.SFX.play('line');return peaks.map(n=>n.toFixed(3)).join()};
 check(loud(1)==='0.070,0.070'&&loud(.5)==='0.035,0.035'&&loud(0)==='','effects louder, softer and off');
}
// Real recordings: variety, sides of the pitch, surfaces and rare shouts.
{
 const starts=[],pans=[],filters=[];let clock=1;
 const param=()=>({value:0,cancelScheduledValues(){return this},setTargetAtTime(v){this.value=v;return this},setValueAtTime(v){this.value=v;return this}});
 const node=extra=>({connect(x){return x},disconnect(){},...extra});
 class Context{
  constructor(){this.state='running'}
  get currentTime(){return clock}
  createGain(){return node({gain:param()})}
  createBiquadFilter(){const f=node({frequency:param()});filters.push(f);return f}
  createStereoPanner(){const p=node({pan:param()});pans.push(p);return p}
  createBufferSource(){return node({playbackRate:param(),start(at,from){starts.push({buffer:this.buffer,from})},stop(at=0){if(at<clock+1)this.onended?.()}})}
  decodeAudioData(data,done){const id=String.fromCharCode(...new Uint8Array(data));done({id,sampleRate:100,getChannelData:()=>[0,0,0,0,.9,.4]})}
 }
 const window={AudioContext:Context,addEventListener(){},StreetAudio:{beat:'A',crowd:'B',clap:'C',goal:'D'},
  StreetMusic:{one:{data:'M',lap:1,loop:8},two:{data:'N',lap:1,loop:8}},
  StreetSamples:Object.fromEntries(['kick','tap','thump','net','fence','frame','bounce','step','squeak','slide','effort','hurt','hey','pfiff','ooh','jubel','sigh','boo','klatschen','aah','ole','woo','lachen','pfiffe','troete','anfeuern'].map(n=>[n,[n+'0',n+'1']]))};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../www/js/sfx.js'),'utf8'),{window,setTimeout:f=>f(),atob:x=>x,document:{addEventListener(){}}});
 const sound=window.SFX,names=()=>starts.splice(0).map(s=>s.buffer.id).filter(Boolean);
 sound.init();check(sound.takes===52,'all takes decoded');names();
 // Menu tracks: another one each visit, or the chosen one, never during play.
 {
  const heard=[];for(let i=0;i<6;i++){sound.scene('game');check(!sound.playing,'no music in a match');sound.scene('menu');heard.push(sound.playing)}
  check(heard.every((n,i)=>n&&n!==heard[i-1])&&new Set(heard).size>1,'tracks take turns '+heard);
  sound.setTrack('two');check(sound.playing==='two','chosen track');sound.scene('game');sound.scene('menu');check(sound.playing==='two','chosen track stays');
  sound.setMusic(false);check(!sound.playing,'music off');sound.setMusic(true);check(sound.playing==='two','music on');sound.setTrack('mix');names();
 }
 sound.step('ash',1,0,true);check(!names().length,'no steps in menus');
 sound.scene('game');
 const kicks=[];for(let i=0;i<6;i++){sound.play('pass',{pan:.5,field:'ash'});kicks.push(names()[0])}
 check(kicks.every((k,i)=>k.startsWith('tap')&&k!==kicks[i-1]),'never the same take twice in a row');
 check(pans.at(-1).pan.value===.5,'sound follows the ball');
 sound.play('pass',{field:'ash'});check(Math.abs(starts.at(-1).from-.038)<1e-9,'encoder silence skipped');names();
 sound.play('goal',{team:0});let heard=names();check(heard.some(n=>n.startsWith('jubel'))&&heard.some(n=>n.startsWith('net')),'home goal');
 clock+=9;sound.play('goal',{team:1});heard=names();check(heard.some(n=>n.startsWith('sigh'))&&!heard.some(n=>n.startsWith('jubel')),'groan after conceding');
 const wall=f=>{names();sound.play('wall',{field:f});return names()[0]};
 check(wall('cage').startsWith('fence')&&wall('hall').startsWith('thump'),'fence rattles, hall boards thud');
 names();clock+=60;sound.rally();heard=names();check(heard.length===1&&/^(klatschen|woo|pfiffe|troete|anfeuern)/.test(heard[0]),'the stand keeps busy');sound.rally();check(!names().length,'one chant at a time');
 const before=filters.length;sound.step('ash',1,0,true);check(filters.length===before,'bright steps on ash');sound.step('grass',1,0,true);check(filters.length===before+1,'dull steps on grass');
 names();sound.shout('hey',0);sound.shout('hey',0);check(names().length===1,'shouts stay rare');
 clock+=9;sound.set(false);sound.step('ash',1,0,true);sound.touch(1,0);sound.bounce(1,0);sound.shout('hey',0);sound.play('shot',{});check(!names().length,'sound off means silence');
}
// Every other team goal ends in a high five, and the crowd returns the ball.
{
 q.startGame({...base});g=q.game;g.restart=0;q.give(g.players[1]);g.ball.last=1;q.scoreGoal(0);
 check(g.cinematic.five!=null&&g.cinematic.five!==g.cinematic.scorer&&!g.players[g.cinematic.five].gk&&g.players[g.cinematic.five].team===0,'mate for the high five');
 g.cinematic=null;q.scoreGoal(0);check(g.cinematic.five==null,'own celebration in between');q.endGame();
 q.startGame({...base});g=q.game;g.restart=0;g.ball.owner=null;g.ball.last=4;Object.assign(g.ball,{x:g.bounds.r+14,y:120,vx:80,vy:0,z:0});code("outOfPlay('end',1,g.ball.x,g.ball.y)");
 let high=0,jump=0,old=null;for(let i=0;i<150&&g.out;i++){ticks11(1);if(g.out?.placed){high=Math.max(high,g.ball.z);if(old)jump=Math.max(jump,Math.hypot(g.ball.x-old.x,g.ball.y-old.y));old={x:g.ball.x,y:g.ball.y}}}
 check(!g.out&&high>20&&jump<6&&g.ball.z===0,'thrown back in an arc '+[high,jump,g.ball.z]);q.endGame();
}
// Optional shooting line: off by default, same rule for both sides.
{
 q.startGame({...base,format:'duel'});g=q.game;g.restart=0;ticks11(2);check(g.lines===null&&code('pastLine(0,L)'),'no line by default');q.endGame();
 for(const line of ['half','near'])for(const duelMode of ['classic','keepers']){
  q.startGame({...base,format:'duel',duelMode,line});g=q.game;g.restart=0;const me=g.players[0],op=g.players.find(p=>p.team&&!p.gk),l=code('shotLine(0)'),mid=(g.bounds.l+g.bounds.r)/2;
  check(l>mid&&l<g.bounds.r-90&&Math.abs(l-mid-(mid-code('shotLine(1)')))<1e-9,'mirrored lines '+line);
  Object.assign(op,{x:g.bounds.l+80,y:140,stun:99});Object.assign(me,{x:l-60,y:309,dx:1,dy:0});q.give(me);ticks11(2);check(!g.lineFree,'locked before the line');
  q.shotAction();check(g.ball.owner===me.id&&!g.strike,'no shot before the line');
  code('pad.x=1');for(let i=0;i<90&&!g.lineFree;i++)ticks11(1);code('pad.x=0');check(g.lineFree&&me.x>=l,'free beyond it');
  q.shotAction();for(let i=0;i<30&&g.ball.owner===me.id;i++)ticks11(1);check(g.ball.owner===null,'shot allowed');
  const roll=from=>{g.cinematic=g.strike=null;g.restart=0;for(const p of g.players)if(p!==me)Object.assign(p,{y:140,stun:9});Object.assign(g.ball,{owner:null,from,last:me.id,x:g.bounds.r-4,y:309,z:0,vx:500,vy:0,vz:0,delivery:null,lock:.3,scramble:0});ticks11(2);return g.score[0]};
  const s0=g.score[0];check(roll(l-30)===s0&&!g.cinematic,'too far out does not count');check(roll(l+5)===s0+1,'beyond the line counts');q.endGame();
 }
 // The rival respects the line and still finds the goal.
 let goals=0;for(const line of ['half','near'])for(let n=0;n<6;n++){
  q.startGame({...base,format:'duel',difficulty:3,line});g=q.game;g.restart=0;const me=g.players[0],op=g.players[1];Object.assign(me,{y:140+n*9});q.give(op);
  for(let i=0;i<900&&!g.score[1];i++){Object.assign(me,{x:g.bounds.r-60,y:150,vx:0,vy:0});ticks11(1);if(g.ball.delivery?.kind==='shot'&&g.ball.delivery.team)check(code('pastLine(1,g.ball.from-6)'),'rival shoots beyond the line')}
  goals+=g.score[1];q.endGame();
 }
 check(goals>=10,'rival still scores '+goals);
}
// The own keeper as an outlet, and the player's choice of the next ball.
for(const chase of [true,false]){
 const aim=(x,y)=>code(chase?'pad.x='+y+';pad.y='+(-x):'pad.x='+x+';pad.y='+y);
 q.startGame({...base});g=q.game;g.restart=0;g.chase=chase;
 const me=g.players[0],k=g.players.find(p=>p.gk&&!p.team);
 for(const u of g.players)if(u.team)Object.assign(u,{x:g.bounds.r-60,y:120+u.i*80,stun:9});
 Object.assign(me,{x:g.bounds.l+300,y:309});q.give(me);
 check(!code('receiver(getActive())').gk,'never the keeper without a direction');
 aim(1,0);check(!code('receiver(getActive())').gk,'nor when passing forward');
 aim(-1,0);check(code('receiver(getActive())')===k&&code('passPreview()')===k.id,'stick back finds the keeper');
 const power=g.power;code('sendPass(getActive(),receiver(getActive()))');check(g.active===me.id,'control stays with the field player');
 aim(0,0);for(let i=0;i<120&&g.ball.owner!==k.id;i++)ticks11(1);
 check(g.ball.owner===k.id&&g.score.join()==='0,0','keeper takes the back pass');check(g.power-power<3,'no power from back passes');
 check(k.feet&&g.ball.z<12&&!k.dive,'takes it with the foot, not in the gloves');
 ticks11(20);check(g.ball.owner===k.id,'waits for a decision');
 const rest=extra=>{g.restart=0;for(const u of g.players)if(u!==k)Object.assign(u,{x:g.bounds.r-120,y:120+u.i*60,stun:0,action:null,actionT:0});Object.assign(k,{x:g.bounds.l+29,y:309,dive:null,action:null,actionT:0,feet:false,stun:0});Object.assign(g.ball,{owner:null,last:g.players.find(u=>u.team).id,x:g.bounds.l+120,y:340,z:0,vx:0,vy:0,vz:0,power:0,spin:0,lock:0,delivery:null});extra?.()};
 rest();for(let i=0;i<90&&g.ball.owner===null;i++)ticks11(1);check(g.ball.owner===k.id&&!k.feet,'comes out for a ball nobody reaches');
 ticks11(40);check(g.ball.z>20,'and lifts it to the chest');
 const foe=g.players.find(u=>u.team&&!u.gk);
 rest(()=>Object.assign(foe,{x:g.bounds.l+150,y:345}));ticks11(8);check(!k.rushing,'stays when a rival is there first');
 rest(()=>{g.ball.x=g.bounds.l+480});ticks11(8);check(!k.rushing&&k.x<g.bounds.l+70,'stays for a ball far out');q.give(k);
 code('passDown();passUp()');check(g.ball.owner===null&&g.ball.delivery.to===g.active&&!g.players.find(p=>p.id===g.active).gk,'throw to a field player');
 q.give(k);k.dive=null;ticks11(2);code('charge()');check(g.ball.vz>120&&g.ball.delivery.to===g.active&&!code('shotHeld'),'shot button sends it long');
 q.give(k);k.cool=.1;ticks11(12);check(g.ball.owner!==k.id,'plays on alone');q.endGame();
}
{
 // A wall pass that was deflected never arrives: the rival goes and gets the ball.
 q.startGame({...base,format:'duel',duelMode:'classic',field:'cage'});g=q.game;g.restart=0;const [me,op]=g.players;
 Object.assign(me,{x:g.bounds.l+60,y:500,stun:20});Object.assign(op,{x:610,y:129,vx:0,vy:0});
 Object.assign(g.ball,{owner:null,last:op.id,x:451,y:271,z:0,vx:0,vy:0,vz:0,lock:0,delivery:{team:1,from:op.id,to:op.id,kind:'bank',sent:g.elapsed-.5,banks:1,target:{x:610,y:129}}});
 for(let i=0;i<240&&g.ball.owner===null;i++)q.step(1/60);check(g.ball.owner===op.id,'rival fetches a wall pass that never arrives');q.endGame();
}
{
 q.startGame({...base,format:'duel',duelMode:'keepers'});g=q.game;g.restart=0;g.chase=true;
 const [me,op]=g.players,k=g.players.find(p=>p.gk&&!p.team);Object.assign(op,{x:g.bounds.r-90,y:150,stun:9});Object.assign(me,{x:g.bounds.l+290,y:309});q.give(me);
 code('pad.y=1;passDown()');check(g.ball.delivery?.to===k.id&&g.active===me.id,'back pass in 1+1');q.endGame();
 q.startGame({...base,format:'duel'});g=q.game;g.restart=0;g.chase=true;q.give(g.players[0]);code('pad.y=1;passDown()');check(!g.ball.delivery&&g.players[0].action==='hook','still the hook without a keeper');q.endGame();
}
// Five grades: every table keeps its direction beyond the tuned middle.
{
 const grade=(list,d)=>code('tier('+JSON.stringify(list)+','+d+')');
 for(const list of [[1.32,1.04,.78],[.20,.12,.068],[.35,.53,.74],[3,7,12]]){
  const row=[-1,0,1,2,3].map(d=>grade(list,d)),up=list[2]>list[0];
  check(row.every((v,i)=>v>=0&&(!i||up===(v>row[i-1]))),'monotone grades');const low=Math.min(...list),high=Math.max(...list);check(row.slice(1,4).every(v=>v>=low&&v<=high),'middle grades stay inside their table');
 }
 for(const format of ['duel','team']){q.startGame({...base,format});const rise=[-1,0,1,2,3].map(d=>code('eased('+d+')')),steps=rise.slice(1).map((v,i)=>v-rise[i]);check(steps.every(v=>v>0)&&Math.max(...steps.slice(1))<Math.min(...steps.slice(1))*2.5,'no wall between two grades');q.endGame()}
 {
  // A ball met in the air or first time never flies hard towards the own goal,
  // whichever way the stick points.
  const sticks=[[-1,0],[-.8,.6],[-.7,-.7],[0,1],[0,0]];
  for(const format of ['team','duel'])for(const [x,y] of sticks){
   for(const finish of ['plunge','header','volley','bicycle']){
    q.startGame({...base,format,field:'cage'});const g=q.game,p=g.players[0],b=g.ball;g.restart=0;g.active=p.id;
    Object.assign(p,{x:640,y:330});Object.assign(b,{x:520,y:200,z:0,owner:null,vx:90,vy:95,delivery:{kind:'cross',z:55,team:0,from:p.id+1,to:p.id,ticks:60,remaining:60,target:{x:650,y:330},banks:0}});
    code(`pad.x=${x};pad.y=${y};requestFinish('${finish}')`);const aim=b.delivery.aim;code('pad.x=pad.y=0');
    check(aim[0]>.3&&(!y||Math.abs(y)<.5||aim[1]*y>0||format==='duel'||Math.abs(aim[1])<.35),'air finish goes forward: '+[format,finish,x,y,aim]);q.endGame();
   }
   q.startGame({...base,format,field:'cage'});const g=q.game,p=g.players[0];g.restart=0;g.active=p.id;
   Object.assign(p,{x:600,y:300});Object.assign(g.ball,{x:560,y:300,z:0,owner:null,vx:300,vy:0,delivery:{kind:'pass',team:0,from:p.id+1,to:p.id,origin:{x:400,y:300},target:{x:600,y:300},banks:0,sent:g.elapsed}});
   code(`pad.x=${x};pad.y=${y};charge();fire()`);check(g.ball.delivery.direct?.nx>.3,'first-time shot goes forward: '+[format,x,y]);code('pad.x=pad.y=0');q.endGame();
   // A ball just won and struck at once.
   q.startGame({...base,format,field:'cage'});const h=q.game,u=h.players[0];h.restart=0;h.active=u.id;Object.assign(u,{x:600,y:300});q.give(u);
   code(`pad.x=${x};pad.y=${y}`);check(code('strikeDirection(getActive())')[0]>.3||x===0&&y===0,'fresh ball goes forward');h.elapsed+=2;check(code('strikeDirection(getActive())')[0]>-.03,'no shot goes to the own goal');code('pad.x=pad.y=0');u.dx=-1;u.dy=0;check(code('strikeDirection(getActive())')[0]>0,'nor without the stick');code('pad.x=pad.y=0');q.endGame();
  }
 }
 {
  // In a league the better clubs are stronger, and a fraction of a grade lies between its neighbours.
  const grades=[3,2,1].map(l=>[1,2,3].map(c=>code(`leagueGrade(${l},${c})`)));
  check(grades.every(r=>r[0]<r[1]&&r[1]<r[2])&&grades[0][2]<grades[1][2]&&grades[1][2]<grades[2][2],'better clubs and higher leagues are stronger');
  const t=[0,.5,1,1.5,2,2.5,3,3.5].map(d=>code('tier([.35,.53,.74],'+d+')'));
  check(t.every((v,i)=>!i||v>t[i-1]),'steps between two grades rise evenly');
  // A strong side defends in pairs: the second player stands between ball and goal.
  const cover=d=>{q.startGame({...base,format:'team',field:'grass',difficulty:d});const g=q.game,o=g.players[0],[a,b,c]=g.players.filter(u=>u.team&&!u.gk);g.restart=0;
   Object.assign(o,{x:600,y:309,vx:0,vy:0});q.give(o);Object.assign(a,{x:650,y:200});Object.assign(b,{x:700,y:420});Object.assign(c,{x:760,y:120});
   for(let i=0;i<50;i++){o.x=600;o.y=309;o.vx=o.vy=0;o.protect=1;a.stun=0;q.step(1/60);if(g.ball.owner!==o.id)q.give(o)}
   return g.players.filter(u=>u.team&&!u.gk).map(u=>Math.hypot(u.x-o.x,u.y-o.y)).sort((a,b)=>a-b)[1]};
  check(cover(3)<cover(0)-25,'second defender shuts the way to goal');
 }
 for(const difficulty of [-1,3]){q.startGame({...base,difficulty});check(q.game.cfg.difficulty===difficulty,'outer grade');for(let i=0;i<600;i++)q.step(1/60);check(q.game.players.every(p=>Number.isFinite(p.x+p.y+p.stats[0])),'outer grade plays');q.endGame()}
}
// End-line decisions belong to the side that did not touch it last.
// Let the ball actually cross the line and observe the restart in flight.
for(const field of ['grass','ash'])for(const end of [0,1])for(const side of [-1,1])for(const corner of [false,true]){
 q.startGame({...base,field});g=q.game;g.restart=0;
 const edge=end?g.bounds.r:g.bounds.l,dir=end?1:-1,b=g.ball,team=corner?1-end:end;
 const last=corner?end*10+3:(1-end)*10;
 Object.assign(b,{owner:null,x:edge-dir*2,y:309+side*144,last,vx:dir*660,vy:0,lock:.33});
 ticks11(1);waitRestart();const r=g.deadBall;
 check(r?.corner===corner&&r.team===team&&b.owner===null&&b.last===last,'actual last touch at either end');
 check(g.players.find(p=>p.id===r.id).gk===!corner,'keeper takes goal kick');
 const clock=g.time,spot=[b.x,b.y];
 ticks11(27);q.render();
 check(g.time===clock&&b.x===spot[0]&&b.y===spot[1]&&!b.vx&&!b.vy,'stationary until run-up');
 check(node('goalInfo').textContent===(corner?'ECKBALL':'ABSTOSS'),'restart HUD');
 const long=team?corner:side>0;
 if(!team)code(long?'charge();fire()':'passDown();passUp()');
 for(let i=0;i<60&&g.deadBall;i++)ticks11(1);
 check(!g.deadBall&&b.owner===null&&b.last===r.id&&b.delivery?.to===(long?r.far:r.near),'real kick from restart');
 check((b.vz>0)===long&&Math.hypot(b.vx,b.vy)>180,'short ground pass or high ball');
 if(!team&&corner&&long){
  code("charge();fire()");check(b.delivery.finish==='header','corner can be headed');
  ticks11(b.delivery.remaining);check(b.last===r.far,'contact on high corner');
 }
 if(!corner){
  for(let i=0;i<112&&b.owner===null;i++)ticks11(1);
  check(b.owner===(long?r.far:r.near),'goal kick reaches intended player '+field+' '+team+' '+side);
 }
 q.endGame();
}
for(const end of [0,1]){
 q.startGame(base);g=q.game;g.restart=0;
 Object.assign(g.ball,{owner:null,x:end?g.bounds.r-1:g.bounds.l+1,y:309,z:88,last:(1-end)*10,vx:end?455:-455});
 ticks11(1);waitRestart();check(g.deadBall?.id===end*10+3&&!g.deadBall.corner,'over the bar is a goal kick');q.endGame();
}
q.startGame({...base,format:'duel',difficulty:2});g=q.game;g.restart=0;
{
 const [me,op]=g.players;Object.assign(op,{x:me.x+104,y:me.y+22});
 const sell=()=>code("charge();hold=.22;passDown();passUp();fire()");
 sell();ticks11(3);check(!g.duel.cue?.commit&&!g.shotCount,'fake does not fire or cause instant response');
 ticks11(6);check(g.duel.cue?.commit&&op.action==='block'&&me.action==='fake','defender commits');
 ticks11(46);Object.assign(op,{x:me.x+94,y:me.y+19});sell();ticks11(9);
 check(!g.duel.cue&&g.message==='FINTE DURCHSCHAUT!'&&g.ball.owner===me.id,'repeated fake recognised');
}
q.endGame();
{
 const paths=new Set(),save=q.state.player.role;
 for(const role of ['Sprinter','Techniker','Allrounder','Abwehrchef','Torjäger']){
  q.state.player.role=role;q.startGame(base);g=q.game;g.restart=0;g.power=100;
  for(const p of g.players.slice(1))if(!p.gk){p.x=300;p.y=120;p.stun=5}
  code('charge();hold=.66;g.aimAngle=.18');q.render();const guide=g.guide;
  code('fire()');contact17();
  check(g.ball.delivery.signature===role&&g.power===0&&Math.abs(Math.atan2(g.ball.vy,g.ball.vx)-.18)<1e-6,'manual initial vector '+role);
  for(let i=0;i<7;i++){
   ticks11(4);const b=g.ball,pt=guide[i];
   check(Math.hypot(pt.x-b.x,pt.y-b.y,pt.z-b.z)<1e-6,'predicted special '+role);
  }
  paths.add([g.ball.x,g.ball.y,g.ball.z].map(Math.round).join('/'));q.endGame();
 }
 check(paths.size===5,'five different flight paths');
 q.state.player.role=save;
}
for(const side of [0,1]){
 q.startGame(base);g=q.game;g.restart=0;ticks11(74);
 q.scoreGoal(side);const clock=g.time;q.render();
 check(!node('skipGoal').hidden&&node('shoot').disabled,'goal controls');
 node('skipGoal').onclick();
 check(!g.cinematic&&g.time===clock&&g.score[side]===1&&g.ball.owner===(1-side)*10,'skip to correct kick-off');
 check(node('skipGoal').hidden&&!node('shoot').disabled,'controls resume');
 q.endGame();
}
// Feed full paths. Half-turns can cross the atan2 seam in both directions.
const right16=(x,y,input='touch')=>code("sampleStick('"+input+"',"+x+","+y+")");
function tap16(x,y,input){right16(x,y,input);right16(0,0,input)}
for(const source of ['pad','touch'])for(const format of ['team','duel']){
 for(const sign of [-1,1]){
  const [p]=chainSetup(format);
  for(let n=0;n<=6;n++){
   const a=sign*(2.44+n*Math.PI/6);right16(Math.cos(a),Math.sin(a),source);ticks11(2);
  }
  right16(0,0,source);
  check(p.action==='roulette'&&p.moveSide===sign&&g.tricks===1,'one move per continuous arc');
  q.endGame();
 }
 for(const [a,b,action] of [[[0,-1],[0,-1],'pop'],[[0,1],[0,-1],'nutmeg'],[[-1,0],[1,0],'scissors'],[[1,0],[-1,0],'scissors']]){
  const [p]=chainSetup(format);
  tap16(...a,source);ticks11(5);tap16(...b,source);
  check(p.action===action&&g.tricks===1&&g.chain.moves.length===1,'paired direction '+action);
  ticks11(21);check(action==='pop'?g.ball.z>70:g.ball.z===0,'type of contact '+action);q.endGame();
 }
 for(const long of [false,true]){
  const [p,op]=chainSetup(format);op.x=g.bounds.r-38;op.stun=8;
  right16(0,-1,source);ticks11(41);
  check(p.action==='juggle'&&g.juggle.count===1&&g.ball.z>32,'first juggle beat');
  const foot=p.moveSide;
  if(long){
   ticks11(41);check(g.juggle.count===2&&p.moveSide===-foot,'alternating juggle boot');
   ticks11(41);
  }
  q.render();
  check(node('shoot').textContent===(long?'FALLRÜCK':'VOLLEY'),'finish prompt');
  code('pad.x=.66;pad.y=-.7;charge();fire()');
  const f=g.ball.delivery;
  check(!g.juggle&&f.self&&f.finish===(long?'bicycle':'volley')&&g.shotCount===0,'air shot waits for contact');
  ticks11(f.remaining);check(g.shotCount===1&&g.ball.delivery?.kind==='shot'&&Math.abs(g.ball.vy)>340,'air finish uses free aim');
  q.endGame();
 }
 const [p,op]=chainSetup(format);op.x=g.bounds.r-32;op.stun=5;
 right16(.9,0,source);ticks11(38);right16(0,0,source);
 check(g.juggle.landing&&g.ball.z>30,'release finishes the current arc');ticks11(30);
 check(!g.juggle&&g.ball.owner===0&&g.ball.z===0&&!g.tricks,'drop returns to ordinary dribble');
 q.endGame();
}
{
 const [p,op]=chainSetup();
 tap16(0,-1);q.give(op);ticks11(22);
 check(!g.pending&&p.action!=='rainbow'&&!g.duel.block,'pending skill cancelled after turnover');
 q.endGame();
}
{
 const [p,op]=chainSetup();op.y=p.y+76;
 tap16(0,1);tap16(0,-1);
 check(!op.stun&&g.tricks===0,'nutmeg outside defensive lane earns no stun');
 q.endGame();
}
{
 const [p,op]=chainSetup();op.x=p.x+28;op.stun=0;p.protect=0;
 right16(0,-1);ticks11(38);check(!!g.juggle,'opponent can challenge keep-ups');
 for(let n=0;n<150&&g.ball.owner===0;n++){
  op.x=p.x+29;op.y=p.y;ticks11(1);
 }
 check(g.ball.owner===null&&!g.juggle&&g.ball.scramble>0,'close pressure wins loose ball on landing');q.endGame();
}
{
 const recovery={};
 for(const field of ['hall','grass','ash']){
  const [runner,op]=chainSetup('duel','pro',field);
  op.x=g.bounds.r-16;op.stun=6;
  code('keys.w=keys.shift=true');ticks11(44);
  code('keys.w=false;keys.s=true');ticks11(1);
  check(runner.touch.slip>0&&g.ball.owner===runner.id,'hard cut keeps last touch alive');
  recovery[field]=runner.touch.slip;ticks11(22);
  check(g.ball.x<runner.x&&runner.vx<0,'runner gathers the ball after a hard cut');q.endGame();
 }
 check(recovery.ash>recovery.grass&&recovery.grass>recovery.hall,'turning grip depends on surface');
}
for(const format of ['team','duel']){
 for(const intercept of [false,true]){
  q.startGame({...base,format});
  const g=q.game;g.cinematic=null;g.awaitKick=false;g.restart=0;
  q.shotAction();
  const shot=g.strike,actor=g.players[0];
  check(shot?.total>=7&&actor.action==='windUp','visible backswing');
  g.paused=true;ticks11(12);g.paused=false;
  check(shot.ticks===shot.total,'pause holds the leg');
  ticks11(shot.total-1);
  check(g.ball.owner===actor.id&&!g.shotCount&&!g.ball.delivery,'no release before contact');
  if(intercept)q.give(g.players.find(u=>u.team));
  ticks11(1);
  check(!g.strike&&(intercept?(!g.shotCount&&g.ball.owner===10):
   g.shotCount===1&&g.ball.owner===null&&actor.action==='shot'&&
   Math.abs(Math.hypot(g.ball.x-actor.x,g.ball.y-actor.y)-23)<.01),'interruption cancels release, contact launches once');
  q.endGame();
 }
 for(const side of [true,false]){
  q.startGame({...base,format});
  const g=q.game,b=g.ball;g.cinematic=null;g.awaitKick=false;g.restart=0;
  Object.assign(b,{owner:null,x:side?500:g.bounds.l+1,y:side?g.bounds.t+1:150,z:0,vx:side?0:-190,vy:side?-190:0,last:10});
  ticks11(1);
  const time=g.time,axis=side?'y':'x',position=b[axis];
  ticks11(20);
  check(g.out&&!g.out.placed&&b.owner===null&&b[axis]<position-10,'roll on beyond the line');
  q.shotAction();q.passAction();ticks11(33);
  check(g.out?.placed&&b.owner===null&&g.time===time,'formation changes during the wipe');
  const spot=b[axis];ticks11(42);
  check(b.owner===null&&g.out&&g.time===time&&(g.throwIn?b.z>0:b[axis]!==spot),'staging before restart');
  ticks11(18);
  check(!g.out&&(g.throwIn?g.ball.owner===g.throwIn.id:g.deadBall&&b.owner===null),'thrower picks up or taker waits');
  if(format==='duel'){ticks11(52);check(!g.deadBall&&b.owner===0,'duel returns to play')}
  q.endGame();
 }
}
// Carry the ball, without a shot, over both goal lines in every arena.
// Move the other players away so neither a keeper nor an AI steal affects the test.
for(const field of ['grass','ash','cage','hall'])for(const mode of ['team','classic','keepers'])for(const side of [-1,1]){
 const team=side>0?0:1,edgeKey=side>0?'r':'l';
 q.startGame({...base,format:mode==='team'?'team':'duel',duelMode:mode==='team'?'classic':mode,field});
 const g=q.game,b=g.ball,p=g.players[0],edge=g.bounds[edgeKey];
 g.restart=0;g.chase=false;
 for(const other of g.players.slice(1))Object.assign(other,{x:500,y:g.bounds.t+50+other.id*20,stun:2});
 Object.assign(p,{x:edge-side*65,y:309,dx:side,dy:0});
 Object.assign(b,{x:p.x+side*20,y:p.y});
 code(side>0?'keys.d=true':'keys.a=true');
 for(let i=0;i<53&&!g.cinematic&&!g.out;i++)ticks11(1);
 check(g.score[team]===1&&g.score[1-team]===0&&b.owner===null&&b.last===0&&g.cinematic?.live&&side*(b.x-edge)>=0,
  'carry through goal '+field+' '+mode+' '+side);
 ticks11(16);check(g.score[team]===1&&g.cinematic.live&&side*(b.x-edge)>10,'one goal and live net motion');
 q.endGame();
}
for(const field of ['hall','cage'])for(const side of [-1,1])for(const post of [false,true]){
 q.startGame({...base,format:'duel',field});const g=q.game,b=g.ball,p=g.players[0],edge=side>0?g.bounds.r:g.bounds.l;
 g.restart=0;
 Object.assign(p,{x:edge-side*13,y:post?343:180,dx:side,dy:0,vx:side*155,vy:0});
 Object.assign(b,{x:edge-side*.5,y:p.y});
 code('ballStep(1/60)');
 check(!g.out&&!g.cinematic&&side*(b.x-edge)<0&&(post?b.owner===null&&b.vx*side<0:b.owner===0),
  'dribble respects post and back board '+field+' '+side+' '+post);
 q.endGame();
}
for(const format of ['duel','team']){
 q.startGame({...base,format});const g=q.game,c=node('countdown');
 g.restart=0;g.time=5.1;q.render();check(c.hidden,'countdown starts at five');
 for(let i=5;i>=1;i--){
  g.time=i-.25;q.render();check(!c.hidden&&c.textContent===String(i)&&node('time').textContent==='0:0'+i,'last seconds '+i);
 }
 q.pauseGame();ticks11(80);q.render();check(g.time===.75&&c.textContent==='1','pause freezes last second');q.pauseGame();
 g.time=.001;ticks11(1);q.render();check(g.done&&c.hidden&&node('time').textContent==='0:00','countdown ends with play');
 q.endGame();
}
// Drive the ball over either line using actual player movement, not a free ball.
for(const field of ['grass','ash','cage','hall'])for(const format of ['team','duel'])for(const side of [-1,1]){
 q.startGame({...base,format,field});const g=q.game,b=g.ball,p=g.players[0];
 g.restart=0;g.chase=false;
 const y=side<0?g.bounds.t:g.bounds.b;
 Object.assign(p,{x:500,y:y-side*72,dx:0,dy:side});
 Object.assign(b,{x:p.x,y:p.y+side*20});
 code(side>0?'keys.s=true':'keys.w=true');
 for(let i=0;i<48&&!g.out;i++)ticks11(1);
 if(['grass','ash'].includes(field)){
  check(g.out?.kind==='side'&&g.out.team===1&&b.owner===null&&b.last===0&&b.vy*side>0,'dribbled over touchline');
  waitRestart();
  check((format==='team'?g.throwIn:g.deadBall)?.team===1,'opponent restarts after dribble');
 }else check(!g.out&&b.owner===0&&(b.y-y)*side<=0,'enclosed pitch retains boards');
 q.endGame();
}
for(const side of [-1,1]){
 q.startGame({...base});const g=q.game,p=g.players[0],b=g.ball;
 g.restart=0;g.chase=false;
 const edge=side<0?g.bounds.l:g.bounds.r;
 Object.assign(p,{x:edge-side*60,y:70,dx:side,dy:0});
 Object.assign(b,{x:p.x+side*20,y:p.y});
 code(side>0?'keys.d=true':'keys.a=true');
 for(let i=0;i<45&&!g.out;i++)ticks11(1);
 check(g.out?.kind==='end'&&b.owner===null&&b.last===0,'end line dribble');
 waitRestart();check(g.deadBall.team===1&&g.deadBall.corner===(side<0),'goal kick or corner from last touch');
 q.endGame();
}
// Carry the input from the thrower across the change of control.
for(const side of [-1,1])for(const high of [false,true])for(const dir of ['w','s','a','d']){
 q.startGame({...base,switching:'auto'});const g=q.game,b=g.ball;
 g.restart=0;
 Object.assign(b,{owner:null,x:side===1?g.bounds.r-56:402,y:side<0?g.bounds.t+1:g.bounds.b-1,vx:0,vy:side*190,last:10});
 ticks11(1);waitRestart();
 const r=g.throwIn,id=high?r.far:r.near,player=g.players.find(u=>u.id===id);
 code('keys.'+dir+'=true');node(high?'longTarget':'shortTarget').onclick();
 ticks11(27);
 const thrower=g.players.find(u=>u.id===r.id);
 check(b.delivery?.thrown&&b.delivery.to===id&&g.active===id,'selected recipient');
 check(Math.abs(b.vx*thrower.dy-b.vy*thrower.dx)<.001,'release is aligned with the arc');
 const ticks=b.delivery.ticks;
 ticks11(ticks-4);
 check(g.active===id&&b.owner===null&&Math.hypot(b.x-player.x,b.y-player.y)<34,'receiver waits under incoming throw');
 for(let i=0;i<8&&b.owner===null;i++)ticks11(1);
 check(b.owner===id,'held direction does not send receiver away');
 ticks11(8);check(Math.hypot(player.vx,player.vy)>24,'live control returns immediately');
 q.endGame();
}
{
 q.startGame({...base,switching:'auto'});const g=q.game,[first,second,third,keeper,rival]=g.players;
 g.restart=0;
 const set=(p,x)=>Object.assign(p,{x,y:310,vx:0,vy:0});
 set(first,320);set(second,474);set(third,610);set(keeper,499);set(rival,510);set(g.ball,500);
 q.give(rival);code('helpDefend()');check(g.active===1,'nearest outfielder under pressure');
 g.ball.owner=null;set(g.ball,608);code('helpDefend()');check(g.active===2,'loose ball');
 third.stun=.5;code('helpDefend()');check(g.active===1,'skip stunned player and goalkeeper');
 third.stun=0;set(g.ball,546);code('helpDefend()');check(g.active===1,'no flicker at close distances');
 for(let i=0;i<120;i++){
  g.elapsed+=1/60;set(g.ball,i%24<12?552:532);code('helpDefend()');
  check(g.active===1,'no ping-pong between nearly level defenders');
 }
 code('keys.d=true');
 set(g.ball,565);
 for(let i=0;i<54;i++){g.elapsed+=1/60;code('helpDefend()')}
 check(g.active===1,'keep a directed run through a modest advantage');
 code('keys.d=false;helpDefend()');
 g.elapsed+=.11;code('helpDefend()');check(g.active===1,'no switch on brief lead');
 g.elapsed+=.12;code('helpDefend()');check(g.active===2,'switch on sustained clear lead');
 set(g.ball,504);
 for(let i=0;i<60;i++){g.elapsed+=1/60;code('helpDefend()')}
 check(g.active===2,'no immediate reversal after switch');
 set(g.ball,546);
 q.passAction();check(g.active===1,'manual override');code('helpDefend()');check(g.active===1,'override holds');
 g.elapsed+=1;set(g.ball,599);code('helpDefend()');check(g.active===2,'return to nearest');
 q.give(first);set(g.ball,320);code('sendPass(g.players[0],g.players[2]);helpDefend()');
 check(g.active===2,'pass target stays selected');
 q.pauseGame();node('pauseSwitch').value='manual';node('pauseSwitch').onchange();
 check(g.cfg.switching==='manual'&&node('switching').value==='manual'&&JSON.parse(storage.get('ascheplatz-v1')).settings.switching==='manual','stored pause preference');
 node('pauseControl').value='pro';node('pauseControl').onchange();
 check(g.cfg.control==='pro'&&!node('skills').hidden&&node('controlsMode').value==='pro'&&JSON.parse(storage.get('ascheplatz-v1')).settings.control==='pro','two sticks from the pause menu');
 node('pauseControl').value='simple';node('pauseControl').onchange();check(g.cfg.control==='simple'&&node('skills').hidden,'and back');
 q.pauseGame();q.give(rival);set(g.ball,320);code('helpDefend()');check(g.active===2,'manual means no defensive switching');
 q.endGame();
}
for(const lesson of ['start','advanced','spin','rainbow','nutmeg','scissors']){
 q.startGame({...base,format:'duel',seconds:70,drill:'tricks',lesson});const g=q.game;g.restart=0;
 const gestures={rainbow:[[0,-1]],elastic:[[1,0]],pull:[[0,1]],scissors:[[-1,0],[1,0]],nutmeg:[[0,1],[0,-1]],pop:[[0,-1],[0,-1]],roulette:[[-1,0],[0,-1],[1,0]]};
 q.trickAction('hook');q.render();
 check(!node('coach').hidden&&!node('skills').hidden&&g.retry>0&&!g.drillCount,'coach rejects wrong move');
 for(let i=0;i<3;i++){
  const move=code('exercise()');
  for(const [x,y] of gestures[move]){code('sampleStick("touch",'+x+','+y+')');ticks11(3);if(move!=='roulette')code('sampleStick("touch",0,0)')}
  code('sampleStick("touch",0,0)');ticks11(21);
  check(g.drillCount===i+1&&g.players[0].action===move,'required stick input '+move);ticks11(90);
 }
 check(g.done&&g.drillCount===3,'training '+lesson);q.endGame();
}
{
 q.startGame({...base});const g=q.game;g.restart=0;
 const [owner,one,two]=g.players;
 Object.assign(owner,{x:420,y:308,dx:1,dy:0});
 for(const u of g.players.filter(t=>t.team))Object.assign(u,{x:1140,stun:12});
 const moves=[];
 for(const y of [308,310,308,310]){
  const a=one.y,b=two.y;
  for(let i=0;i<36;i++){owner.y=y;owner.vx=owner.vy=0;ticks11(1)}
  moves.push([one.y-a,two.y-b]);
 }
 check(moves.every(([a,b])=>a<3&&b>-3),'support runs survive small cuts');
 check(g.runs[0].runner===two.id&&two.x>one.x+95,'split support and depth');
 q.endGame();
}
for(const intercepted of [true,false]){
 q.startGame({...base});const g=q.game;g.restart=0;
 const [p,r,s,k,def]=g.players;Object.assign(r,{x:p.x+185,y:p.y});
 for(const u of g.players.slice(2)){u.y=120;u.stun=4}
 code('sendPass(g.players[0],g.players[1]);charge();fire()');
 check(g.ball.delivery.direct&&!g.shotCount&&!r.slide,'tap during pass prepares strike');
 if(intercepted)q.give(def);
 ticks11(45);
 check(intercepted?!g.shotCount:g.shotCount===1&&g.ball.last===r.id,'first-time contact or interception');
 q.endGame();
}
{
 q.startGame({...base,format:'duel',drill:'penalty'});const g=q.game;
 g.restart=0;g.chase=true;
 const x=g.ball.x;
 check(g.ball.y===309&&g.players[0].y===273,'spot stays centred during the angled approach');
 q.shotAction(237);ticks11(10);
 check(g.ball.x===x&&g.ball.y===309&&g.players[0].x>685&&g.ball.owner===0,'run up to stationary spot');
 ticks11(16);check(g.shotCount===1&&g.ball.vy<0,'spot kick follows pick');q.endGame();
}
// Height is chosen, a longer press is only harder.
for(const [z,y] of [[4,250],[20,360],[40,309]]){
 const seen=[];
 for(const held of [0,.4,.85]){
  q.startGame({...base,format:'duel',drill:'penalty'});const g=q.game;g.restart=0;g.chase=true;
  g.players[1].y=120;g.players[1].stun=9;
  sandbox.pick={y,z};code('g.spot={...pick}');q.render();
  check(g.guide?.end?.onTarget&&g.mark?.y===y,'line is there before the press');
  code('hold='+held);q.shotAction();let hit=null;
  for(let i=0;i<120&&!hit;i++){q.step(1/60);if(i===40)g.players[1].y=120;if(g.netHit)hit={...g.netHit}}
  check(hit&&Math.abs(hit.y-y)<9&&Math.abs(hit.z-(z<5?0:z))<7,'lands where it was aimed '+[z,y,held,JSON.stringify(hit)]);
  seen.push(hit?.force);q.endGame();
 }
 check(seen[0]<seen[1]&&seen[1]<seen[2],'longer press is harder '+seen);
}
{
 q.startGame({...base,format:'duel',drill:'penalty'});const g=q.game;g.restart=0;g.chase=true;
 code('g.spot={y:309,z:10};keys.w=true;keys.d=true');for(let i=0;i<20;i++)q.step(1/60);
 check(g.spot.z>10&&g.spot.y!==309&&g.ball.owner===0&&!g.strike,'stick moves the target');
 code('keys.w=keys.d=false');q.endGame();
 for(const [aim,train,match] of [['on',true,true],['drill',true,false],['off',false,false]]){
  code('settings.aim="'+aim+'"');
  q.startGame({...base,format:'duel',drill:'penalty'});q.game.restart=0;q.render();check(!!q.game.guide===train,'aim line in practice '+aim);q.endGame();
  q.startGame({...base,format:'duel'});q.game.restart=0;q.give(q.game.players[0]);code('charge();hold=.4');q.render();check(!!q.game.guide===match,'aim line in a match '+aim);code('shotHeld=false;hold=0');q.endGame();
 }
 code('settings.aim="on"');
}
// Special shot paths are deterministic even when wet. The preview uses
// the same acceleration, curl and bounce as the real contact.
for(const weather of ['clear','rain']){
 const paths=new Set();
 for(const signature of ['banana','thunder','fire','flash','meteor','quake','tornado','phantom']){
  q.startGame({...base,field:'cage',weather,signature});g=q.game;g.restart=0;g.power=100;
  for(const p of g.players.slice(1)){p.x=g.bounds.l+55;p.y=120;p.stun=8}
  code('charge();hold=.66;g.aimAngle=.13');q.render();
  const guide=g.guide;code('fire()');contact17();
  check(g.ball.delivery.signature===signature&&g.power===0,'special released '+signature);
  for(const pt of guide.slice(0,7)){
   ticks11(4);
   check(Math.hypot(pt.x-g.ball.x,pt.y-g.ball.y,pt.z-g.ball.z)<.001,'guide matches '+signature);
  }
  paths.add([g.ball.x,g.ball.y,g.ball.z].map(Math.round).join('/'));q.endGame();
 }
 check(paths.size===8,'eight different shots');
}
for(const [a,b,move] of [[[0,-1],[0,1],'sombrero'],[[0,1],[0,1],'heel'],[[1,0],[1,0],'reverse'],[[0,-1],[1,0],'around']]){
 for(const source of ['pad','touch']){
  q.startGame({...base,format:'duel',drill:'tricks',lesson:move});g=q.game;g.restart=0;
  tap16(...a,source);ticks11(4);tap16(...b,source);
  check(g.players[0].action===move&&g.drillCount===1,'gesture '+move+' on '+source);
  let peak=0;for(let i=0;i<64;i++){ticks11(1);peak=Math.max(peak,g.ball.z)}
  check(move==='reverse'?peak===0:peak>20,'height '+move);q.endGame();
 }
}
for(const field of ['hall','cage'])for(const sign of [-1,1]){
 const [p,r]=chainSetup('duel','pro',field);
 r.x=g.bounds.r-38;r.stun=5;p.y=sign<0?g.bounds.t+43:g.bounds.b-43;
 code('sprint=true;pad.x='+sign);q.passAction();
 check(g.ball.delivery?.run&&p.action==='wall','wall stride begins '+field);
 let gap=60;
 for(let i=0;i<110&&g.ball.owner===null;i++){ticks11(1);gap=Math.min(gap,p.y-g.bounds.t,g.bounds.b-p.y)}
 check(gap<29&&g.ball.owner===0&&g.power===18,'wall stride returns ball '+field+' '+gap);
 q.endGame();
}
{
 q.startGame(base);g=q.game;g.restart=0;
 const n=q.state.stars;g.score[0]=1;q.finish();q.finish();
 check(q.state.stars===n+1&&code('load().stars')===n+1,'one saved reward per win');
 q.endGame();
}
for(const [x,y,loft,spin] of [[0,1,0,0],[0,-1,214,0],[1,0,64,1.05],[-1,0,64,-1.05]]){
 q.startGame(base);g=q.game;g.restart=0;g.power=100;
 code('charge();hold=.45;shapeShot('+x+','+y+');fire()');
 const plan=g.strike?.plan;
 check(plan&&plan.loft===loft&&plan.spin===spin&&!plan.pow&&!g.strikeStyle,'shaped shot on release '+x+' '+y);
 q.endGame();
}
{
 const bounce=weather=>{
  q.startGame({...base,field:'cage',weather});g=q.game;
  const b=code('(()=>{const b={x:0,y:0,z:.12,vx:80,vy:0,vz:-94};integrateFlight(b,FIELDS.cage,1/60);slowBall(b,FIELDS.cage,1/60);return b})()');
  q.endGame();return b;
 };
 const wet=bounce('rain'),dry=bounce('clear');
 check(wet.vz<dry.vz&&wet.vx>dry.vx,'wet surface dampens the bounce but preserves more roll');
}
{
 q.startGame({...base,signature:'quake'});g=q.game;g.restart=0;g.power=100;
 sandbox.navigator={getGamepads:()=>[hardware]};
 hardware.axes=[0,0,.94,0];hardware.buttons[2].pressed=true;
 code('controller();hold=.48');
 check(g.strikeStyle?.x===.94,'controller sets shot curl');
 hardware.axes=[0,0,.16,-1];code('controller()');
 check(g.strikeStyle?.x===0&&g.strikeStyle.y===-1,'vertical swipes ignore unintended spin');
 hardware.axes=[0,0,.03,.04];code('controller()');
 check(!g.strikeStyle&&!g.padShape&&code('shotHeld'),'recentering restores ordinary charge');
 check(code('sprint=true;equipped(getActive())')!==g.cfg.signature,'alternate differs from selected shot');
 code('sprint=false');hardware.buttons[2].pressed=false;code('controller()');
 check(g.strike?.plan.signature==='quake'&&!g.strike.plan.spin,'recentered controller releases selected special');
 delete sandbox.navigator;q.endGame();
}
// Final whistle and goal timing. Exercise the live simulation for both ends.
for(const team of [0,1])for(const format of ['duel','team']){
 q.startGame({...base,field:'grass',format});g=q.game;g.restart=0;g.time=.008;
 const dir=team?-1:1,edge=team?g.bounds.l:g.bounds.r;
 for(const p of g.players)Object.assign(p,{x:480,y:142,stun:4});
 Object.assign(g.ball,{x:edge-dir*94,y:309,z:0,vz:0,vx:dir*590,vy:0,owner:null,last:team*10,delivery:{kind:'shot',team,banks:0}});
 ticks11(3);q.render();
 check(g.time===0&&!g.done&&g.lastPlay&&g.score[team]===0,'flight survives zero '+team+format);
 q.render();check(node('countdown').hidden,'countdown clears during last shot');
 for(let i=0;i<30&&!g.cinematic;i++)ticks11(1);
 const c=g.cinematic;
 check(c?.live&&g.score[team]===1,'live goal counted');
 ticks11(14);q.render();
 check(c.live&&c.t===0&&(g.ball.x-edge)*dir>14&&node('cinematic').hidden,'visible net before replay');
 ticks11(24);check(c.live,'hold live angle for at least 0.6 seconds');
 ticks11(9);q.render();
 check(!c.live&&c.t>0&&!node('cinematic').hidden&&!g.done,'then replay');
 node('skipGoal').onclick();
 check(g.done&&g.score[team]===1&&g.ball.owner===null&&!g.awaitKick,'end without another kick-off');
 q.endGame();
}
for(const outcome of ['miss','saved','post','goal','intercept','idle']){
 q.startGame({...base,format:'duel',field:'ash'});g=q.game;g.time=.006;g.restart=0;
 const [p,r]=g.players;
 Object.assign(p,{x:g.bounds.r-156,y:309});Object.assign(r,{x:300,y:145,stun:4});
 if(outcome==='idle')code('charge()');else q.shotAction(309+(outcome==='miss'?96:outcome==='post'?34:0));
 ticks11(1);
 if(outcome==='idle')check(g.done,'holding a button cannot extend time');
 else{
  check(!g.done&&g.strike,'committed wind-up at zero');
  if(outcome==='intercept')q.give(r);
  if(outcome==='saved'){ticks11(g.strike.ticks);q.give(r)}
  for(let i=0;i<355&&!g.done;i++)ticks11(1);
  check(g.done&&g.score[0]===(outcome==='goal'?1:0),'final outcome '+outcome);
 }
 q.endGame();
}
// The first flick may stay held before passing through the centre in one touch.
for(const source of ['pad','touch'])for(const side of [-1,1]){
 const [player]=chainSetup('team');
 right16(0,1,source);ticks11(12);right16(0,0,source);tap16(side,0,source);
 ticks11(33);
 check(player.action==='vcut'&&player.moveSide===side&&g.chain?.moves.length===2,'V-cut distinct from Hocus Pocus '+source+side);
 q.endGame();
}
for(const move of ['chop','hocus'])for(const source of ['pad','touch']){
 q.startGame({...base,format:'duel',drill:'tricks',lesson:move});g=q.game;g.restart=0;
 if(move==='chop'){tap16(1,0,source);ticks11(4);tap16(0,-1,source)}
 else{tap16(1,0,source);ticks11(4);tap16(0,1,source)}
 check(g.players[0].action===move&&g.drillCount===1,'new trick '+source+move);
 q.endGame();
}
for(const field of ['hall','cage']){
 const [p,r]=chainSetup('duel','pro',field);
 r.x=g.bounds.r-38;r.y=g.bounds.t+24;r.stun=5;p.y=g.bounds.b-58;
 code('pad.x=1');q.passAction();
 for(let i=0;i<60&&!g.ball.delivery?.banks;i++)ticks11(1);
 code('pad.x=0;pad.y=-1;charge();fire()');
 check(g.ball.delivery?.direct?.timed,'timed bank queued '+field);
 for(let i=0;i<120&&!g.shotCount;i++)ticks11(1);
 check(g.shotCount===1&&g.ball.delivery?.timed&&g.bankFinishes===1,'timed bank shot '+field);
 q.endGame();
}
{
 const [p,r]=chainSetup('duel');
 r.stun=4;r.x=g.bounds.r-25;
 code('sprintDown();sprint=false');ticks11(7);code('sprintDown()');
 check(g.ball.owner===null&&g.ball.delivery.kind==='push','push past with double sprint');
 for(let i=0;i<92&&g.ball.owner===null;i++)ticks11(1);
 check(g.ball.owner===0,'second touch after accelerating');
 q.endGame();
}
for(const signature of ['tornado','meteor','quake','phantom','flash','fire'])for(const weather of ['clear','rain']){
 q.startGame({...base,format:'duel',weather,signature,field:'cage'});g=q.game;g.restart=0;g.power=100;
 const [p,r]=g.players;r.x=g.bounds.r-28;r.y=g.bounds.t+25;r.stun=5;
 code('charge();hold=.66;fire()');contact17();
 const b=g.ball,plane=b.x+230,snap=JSON.stringify(b),projected=code('shotAtPlane(g.ball,g.ball.x+230,.65)');
 check(JSON.stringify(b)===snap&&projected,'projection is read-only '+signature);
 let prev;
 for(let i=0;i<60&&b.x<plane;i++){prev={...b};ticks11(1)}
 const u=(plane-prev.x)/(b.x-prev.x);
 check(['y','z'].every(k=>Math.abs(prev[k]+u*(b[k]-prev[k])-projected[k])<.001),'block prediction and real flight '+signature+weather);
 q.endGame();
}
{
 q.startGame({...base,format:'duel'});g=q.game;g.restart=0;ticks11(22);
 q.scoreGoal(0);q.finish();const saved=JSON.stringify(q.state),score=g.score.join('-');
 code('watchGoal(0)');
 check(g.done&&g.gallery&&g.cinematic.view==='sideline','view after full time');
 node('filmSeek').value=900;node('filmSeek').oninput();
 node('filmView').value='net';node('filmView').onchange();
 check(g.gallery.still&&g.cinematic.t>.80&&g.cinematic.view==='net','scrub and switch angle');
 node('skipGoal').onclick();
 check(!g.gallery&&!g.cinematic&&g.done&&g.score.join('-')===score&&saved===JSON.stringify(q.state),'watching a replay cannot change scores or rewards');
 q.endGame();
}
{
 const previous=q.state.career; q.state.career=code('makeCareer()');
 const stars=q.state.stars;
 for(let i=0;i<6;i++)code('leagueResult(3,0,{combos:3,tricks:2,trailed:true})');
 check(q.state.stars===stars+6&&q.state.career.fixtures.every(f=>f.bonus),'six match missions');
 check(code('load().career.history[0].points')===18,'season archive persists');
 node('newSeason').onclick();
 check(q.state.career.history.length===1&&q.state.career.fixtures.length===0,'archive survives promotion');
 q.state.career=previous;
}
{
 const [p,r]=chainSetup();r.x=300;r.y=108;r.stun=5;p.x=g.bounds.r-198;
 code('liftForFinish(getActive(),true,[1,0])');g.time=.01;ticks11(1);
 check(!g.done&&g.lastPlay,'committed bicycle kick at zero');
 for(let i=0;i<340&&!g.done;i++)ticks11(1);
 check(g.done&&g.shotCount===1,'bicycle completes before whistle');q.endGame();
}
// Street rules, knockout bracket, restarts and persistent rewards.
{
 const old=storage.get('ascheplatz-v1');
 code('state=defaults();settings=state.settings');
 const street=(duelMode,props={})=>{
  q.startGame({...base,format:'duel',field:'cage',duelMode,...props});g=q.game;g.restart=0;return g.players
 };
 for(const duelMode of ['classic','keepers','battle','freestyle']){
  const [me,op,...keepers]=street(duelMode);
  check(keepers.length===(duelMode==='keepers'?2:0),'keeper count '+duelMode);
  check(g.goalSize===(keepers.length?86:34),'matching posts '+duelMode);
  if(keepers.length){
   for(const k of keepers){
    q.give(k);k.cool=.2;ticks11(19);
    check(g.active===0&&g.ball.owner!==k.id&&g.ball.delivery?.kind==='pass','keeper distributes '+k.team);
   }
  }
  q.endGame();
 }
 for(const team of [0,1]){
  const list=street('keepers',{field:'grass'}),k=list[team+2],x=team?g.bounds.r:g.bounds.l;
  g.ball.last=team?0:10;
  code('endLine('+x+',320)');
  check(g.deadBall.id===k.id&&g.active===0,'keeper takes goal kick');
  ticks11(team?86:130);check(!g.deadBall&&g.ball.owner!==k.id&&g.active===0,'goal kick releases to runner');
  q.endGame();
 }
 for(const [move,points] of [['nutmeg',3],['rainbow',2],['chop',1]]){
  const [me,op]=street('battle');op.x=me.x+48;op.y=me.y;
  q.trickAction(move,1);check(!g.street.bank[0],'gesture alone has no value');
  code('keys.d=true');ticks11(68);
  check(g.street.bank[0]===points,'beat confirmed '+move);
  code("stylePoint(1,'hook',1)");q.scoreGoal(0);
  check(g.score[0]===points+1&&g.street.bank.join()==='0,0'&&g.street.goals[0]===1,'bonus conversion and reset');
  q.endGame();
 }
 {
  const [me,op]=street('freestyle');op.x=me.x+288;
  q.trickAction('chop',1);ticks11(27);
  check(g.score[0]===1,'clean freestyle trick');
  code("stylePoint(0,'chop',1)");check(g.score[0]===1,'anti repeat');
  q.endGame();
 }
 for(const level of [0,1,2]){
  const [me,r]=street('classic',{difficulty:level});
  q.give(r);r.x=g.bounds.l+132;r.y=309;me.x=r.x+180;
  Object.assign(g.ball,{x:r.x-18,y:309});
  ticks11(3);check(!!g.duel.wind,'clean lane gets instant decision '+level);
  ticks11(50);check(g.ball.vx<0||g.score[1]===1,'no synthetic multi-second delay');
  q.endGame();
 }
 {
  const [me,r]=street('classic');me.x=g.bounds.r-165;r.x=300;r.stun=6;
  Object.assign(g.ball,{x:me.x+18,y:309});
  const straight=code('shotPlan(getActive(),309)');
  me.vx=100;me.vy=220;
  const rushed=code('shotPlan(getActive(),309)');
  check(!straight.ny&&Math.abs(rushed.ny)>.10&&rushed.speed<straight.speed,'crossing stride changes plant and launch');
  q.endGame();
 }
 check(!code('beginCup(2)')&&!code('wear(1)')&&!code('signRival(5,1)'),'locked districts and shop');
 for(const zone of [0,1,2]){
  check(code('beginCup('+zone+')'),'district open '+zone);
  for(let round=0;round<3;round++){
   const c=q.state.street.tour,id=c.draw[1];
   check(c.draw.length===(8>>round)&&c.round===round,'draw sizes');
   code('streetMatch('+id+',true)');g=q.game;g.cinematic=null;
   check(g.cfg.tour&&g.cfg.round===round&&g.cfg.rival===id&&g.cfg.duelMode===['classic','battle','keepers'][zone],'cup match');
   if(round===1){
    q.finish(false);check(g.overtime&&!g.done,'tied cup stays open');
    q.scoreGoal(0);ticks11(260);
   }else{g.score=[2,0];q.finish(true)}
   check(g.done&&q.state.street.beaten.includes(id),'win adds recruitment');
   if(round===2)check(g.podium?.win&&id===zone*7+6&&!node('award35').hidden,'champion presentation');
   const coins=q.state.street.coins;
   q.finish(true);check(coins===q.state.street.coins,'award once');
   q.endGame();code('state=load();settings=state.settings');
   check(round===2?!q.state.street.tour:q.state.street.tour?.round===round+1,'resume bracket after reload');
  }
  check(q.state.street.cups.includes(zone),'earned trophy');
  const [p,r]=street('classic');r.x=565;code('sprint=true');q.trickAction('pull');
  check(p.action===['flickfire','switchback','orbit'][zone],'prize move equipped');
  q.endGame();
 }
 check(code('signRival(6,0)')&&q.state.roster[0]===11,'recruit boss');
 check(code('wear(1)')&&q.state.player.style==='tide','buy kit');
 const balance=q.state.street.coins;
 check(code('wear(1)')&&balance===q.state.street.coins,'no double charge');
 code('state=load();settings=state.settings');check(q.state.roster[0]===11&&q.state.street.cups.length===3,'crew and cups saved');
 q.startGame({...base});check(q.game.players[1].look.cut===code('rivalList[6].look.cut'),'rival joins 3+1');q.endGame();
 code('beginCup(1);streetMatch(state.street.tour.draw[1],true)');g=q.game;
 q.endGame();check(q.state.street.tour?.round===0,'exit does not advance cup');
 code('streetMatch(state.street.tour.draw[1],true)');g=q.game;g.score=[0,3];q.finish(false);
 check(!q.state.street.tour&&!g.podium.win,'knockout loss');q.endGame();
 check(!code('restoreStreet({tour:{draw:[-1,300],round:2,zone:0}}).tour'),'bad bracket discarded');
 storage.set('ascheplatz-v1',old);code('state=load();settings=state.settings');
}

// Fixed first attempts only. Ignore rebounds, do not allow the outfield player to intervene.
for(const difficulty of [0,1,2]){
 const results=[];
 for(const duelMode of ['classic','keepers']){
  let goals=0,shots=0;
  for(const distance of [120,175,245,325,415])for(const offset of [-99,-56,-24,0,24,56,99]){
   q.startGame({...base,format:'duel',duelMode,field:'cage',difficulty});g=q.game;g.restart=0;g.chase=true;
   const [me,r]=g.players;q.give(r);
   Object.assign(r,{x:g.bounds.l+distance,y:309+offset});
   Object.assign(me,{x:r.x+200,y:309,stun:4});
   Object.assign(g.ball,{x:r.x-18,y:r.y});
   let struck=false;
   for(let i=0;i<380&&!g.cinematic;i++){
    q.step(1/60);
    if(g.ball.delivery?.kind==='shot')struck=true;
    if(struck&&g.ball.delivery?.kind!=='shot')break;
   }
   if(struck)shots++;
   goals+=g.street.goals[1];q.endGame();
  }
  check(shots===35&&goals>0&&goals<shots,'a mix of hits and misses '+duelMode+' '+difficulty);
  results.push(goals);
 }
 check(results[0]>results[1],'keeper prevents goals at level '+difficulty);
 console.log('35 clear attempts per mode, difficulty '+difficulty+' — goals without / with keepers: '+results.join(' / '));
}
// 0.36. The receiver on the HUD must be the one selected at release.
for(const chase of [false,true])for(const through of [false,true]){
 q.startGame({...base,field:'grass'});const g=q.game,[p,near,far]=g.players;
 g.restart=0;g.chase=chase;
 for(const u of g.players.filter(o=>o.team))Object.assign(u,{x:1100,y:109,stun:4});
 Object.assign(p,{x:500,y:309});Object.assign(near,{x:600,y:309});Object.assign(far,{x:500,y:689});
 code(chase?'pad.x=1;pad.y=0':'pad.x=0;pad.y=1');q.render();g.chase=chase;
 check(g.passTarget===far.id,'direction before distance, both camera views');
 code('passDown();passUp()');ticks11(5);
 check(g.tapPass?.to===far.id&&g.ball.owner===0,'hold target through wind-up');
 if(through)code('passDown();passUp()');else ticks11(5);
 const d=g.ball.delivery;
 check(d?.to===far.id&&d.through===through&&d.kind==='pass','pass target matches display');
 check(through?d.target.x>600:d.target.x<531,'play into space only on second tap');
 q.endGame();
}
{
 q.startGame({...base});const g=q.game,p=g.players[0],q1=g.players[1];g.restart=0;
 Object.assign(q1,{x:p.x-144,y:p.y});
 code('sendPass(g.players[0],g.players[1])');check(g.ball.delivery.heel&&p.action==='heelPass','short reverse heel pass');
 q.give(p);Object.assign(g.players[4],{x:p.x,y:p.y+23});
 code('sendPass(g.players[0],g.players[1])');check(Math.abs(g.ball.delivery.error)>4,'pressure at the point of release');
 q.endGame();
}
// 0.37. Cover each cross type and a common two-thumb conflict on real flight.
for(const move of ['header','volley','plunge','bicycle']){
 q.startGame({...base});const g=q.game,[p,r,s]=g.players;
 g.restart=0;g.chase=true;
 Object.assign(p,{x:move==='volley'?990:600,y:70});
 Object.assign(r,{x:300,y:155});
 Object.assign(s,{x:710,y:309,dx:move==='bicycle'?-1:1,vx:move==='plunge'?108:0});
 for(const u of g.players.filter(o=>o.team))Object.assign(u,{x:g.bounds.l+55,y:300,stun:4});
 code("crossBall();charge();fire()");
 const d=g.ball.delivery;
 check(d.kind==='cross'&&d.finish===move,'context finish '+move);
 ticks11(d.ticks);check(g.shotCount===1&&s.action===move,'contact '+move);
 q.endGame();
}
{
 q.startGame({...base,format:'duel',drill:'aerial',seconds:75});const g=q.game;
 for(const gesture of ["charge();fire()","sampleStick('touch',0,-1)","sampleStick('touch',1,0)","sampleStick('touch',0,1)"]){
  const before=g.drillCount;
  ticks11(64);const f=g.ball.delivery;
  code(gesture+";sampleStick('touch',0,0);charge();fire()");
  check(f.finish===['header','plunge','volley','bicycle'][before],'manual beats auto '+before);
  for(let j=0;j<145&&!g.done;j++){q.step(1/60);if(g.restart>0&&g.ball.delivery?.kind==='cross')break}
  check(g.drillCount===before+1,'exercise requires correct finish on target');
 }
 check(g.done&&q.state.trainingRecords['own:aerial'].passes>=1,'aerial school rewards');q.endGame();
}
{
 q.startGame({...base});const g=q.game,k=g.players[7],b=g.ball;g.restart=0;
 Object.assign(b,{owner:null,x:k.x,y:k.y+17,z:9,vx:810,vy:1,power:1,delivery:{kind:'shot',team:0,from:0,signature:'thunder'}});
 check(code('stopShot(g.players[7],g.ball,810)')&&k.fall&&b.vx>0&&g.score[0]===0,'thunder must still cross the line');
 ticks11(8);check(g.score[0]===1&&g.cinematic.scorer===0,'keeper beaten with deflection');
 q.endGame();
}
{
 q.startGame({...base});const g=q.game,k=g.players[7],b=g.ball;g.restart=0;
 Object.assign(k,{action:'dive',actionT:.32,actionDuration:.92,dive:{contact:.35}});
 Object.assign(b,{owner:null,x:k.x-22,y:k.y+3,z:4,vx:-82,vy:0,delivery:null});
 check(code('keeperDive(g.players[7],g.ball,-1)')&&b.owner===k.id&&k.action==='smother','second chance keeper');
 q.endGame();
}
{
 const old=code('restoreStreet({coins:86,rep:17,beaten:[1]})');
 check(old.coins===86&&old.wins[1]===1&&old.build.length===0&&old.shoes[0]===0,'0.35 save migration');
 code('state.street=restoreStreet({coins:60,beaten:[6]})');
 check(code('!signRival(6,0)&&buyLocal("build",0)&&!buyLocal("build",4)'),'locked boss and projects');
 check(code('buyLocal("build",0)&&buyLocal("shoes",1)&&buyLocal("shoes",1)&&state.street.coins===15'),'one payment per item');
 code('state.street.progress=1');
 check(code('kioskReward()&&!kioskReward()&&state.street.coins===30'),'reward only once');
 code('state=load();settings=state.settings');
 check(code('state.street.task===1&&homeLook().works.includes(0)&&targetLook("own").kicks===1'),'street inventory persists');
 q.startGame({...base,format:'duel',duelMode:'tunnel',field:'cage',seconds:45});
 const g=q.game,[me,r]=g.players;g.restart=0;
 Object.assign(r,{x:me.x+48,y:me.y});q.trickAction('nutmeg');ticks11(31);
 check(g.score[0]===1&&g.ball.owner===10,'tunnel requires exit and switches kick-off');
 q.scoreGoal(1);check(!g.score[1],'no ordinary goals in nutmeg duel');
 q.endGame();
}

// 0.47. Stick direction wins even when the nearby runner is only 15 degrees off.
{
 q.startGame({...base});const g=q.game,[p,near,far]=g.players;
 g.restart=0;g.chase=false;
 Object.assign(p,{x:310,y:300});Object.assign(near,{x:410,y:327});Object.assign(far,{x:920,y:300});
 code('pad.x=1;pad.y=0;passDown();pad.x=0;passUp()');
 check(g.tapPass?.to===far.id,'brief neutral stick preserves precise aim');
 code('g.tapPass=null;pad.x=1;passDown();pad.x=0;g.elapsed+=.15');
 check(code('passStick()[0]')===0,'stale direction expires');
 code('shotImpact(640)');check(!g.recoil,'no recoil on soft contact');
 code('shotImpact(920)');check(g.recoil.force>0&&g.impact>0,'hard contact feedback');
 q.endGame();
}
{
 q.startGame({...base});const g=q.game,[p,r,s]=g.players;
 g.restart=0;g.chase=true;
 Object.assign(p,{x:600,y:70});Object.assign(r,{x:300,y:155});
 Object.assign(s,{x:710,y:309,dx:1,vx:0});
 for(const u of g.players.filter(o=>o.team))Object.assign(u,{x:g.bounds.l+55,y:300,stun:4});
 code("crossBall();charge();fire()");
 const f=g.ball.delivery;
 ticks11(f.ticks-10);
 check(f.started&&f.finish==='header','automatic header has begun');
 code("flick(0,1);requestFinish('auto')");
 check(f.manual&&f.finish==='bicycle','late swipe overrides automatic header');
 ticks11(10);
 check(g.shotCount===1&&s.action==='bicycle'&&g.recoil,'single corrected aerial contact');
 q.endGame();
}
// 0.51. A shot parried over the line belongs to the keeper, not to the shooter.
{
 let looks=0,proud=0;
 for(let i=0;i<120&&!looks;i++){
  q.startGame({...base,field:'ash'});const g=q.game;g.restart=0;for(let k=0;k<5;k++)q.step(1/60);
  const a=g.players.find(u=>!u.team&&!u.gk),keeper=g.players.find(u=>u.team&&u.gk);
  for(const u of g.players)if(!u.gk&&u!==a){u.x=300;u.y=150+40*u.i}
  keeper.x=g.bounds.r-33;keeper.y=309;a.x=g.bounds.r-260;a.y=309;q.give(a);
  const angle=Math.atan2(30+(i%14)*4,260);q.release(a,Math.cos(angle),Math.sin(angle),640+(i%5)*50,false,'shot',(i%7)*25);
  for(let n=0;n<150&&!g.out&&!g.cinematic;n++)q.step(1/60);
  if(g.out?.look?.id===keeper.id){
   looks++;check(keeper.mood.kind==='proud'&&a.mood.kind==='regret','keeper proud, shooter disappointed');proud++;
   const time=g.time;for(let n=0;n<60;n++)q.step(1/60);check(g.time===time,'clock stops during the look');
  }
  q.endGame();
 }
 check(looks===1&&proud===1,'parried shot shows the keeper');
}
// 0.51.1. Sprinting round the defender in a plain curve is no free goal.
{
 const scored=[0,0,0];
 for(const difficulty of [0,1,2])for(let i=0;i<40;i++){
  q.startGame({...base,format:'duel',field:'ash',difficulty});const g=q.game;g.restart=0;q.step(1/60);
  const [a,o]=g.players,side=i%2?1:-1;let shot=false;
  a.x=440+(i%8)*10;a.y=309+(i%5-2)*32;o.x=a.x+90+(i%7)*20;o.y=309+(i%3-1)*50;q.give(a);
  for(let n=0;n<540&&!g.score[0]&&!g.score[1]&&!g.out&&g.ball.owner!==10;n++){
   if(g.ball.owner===0){
    const y=a.x<o.x+25?side*.75:clampTo((309-a.y)/Math.max(40,1000-a.x)*1.2);
    code('pad.x=1;pad.y='+y+';sprint=true');
    const gap=g.bounds.r-a.x,m=Math.hypot(gap,309-a.y);
    if(!shot&&gap<150&&Math.abs(a.y-309)<90&&a.actionT<=0){q.release(a,gap/m,(309-a.y)/m,560,false,'shot',5);shot=true}
   }
   q.step(1/60);
  }
  if(g.score[0])scored[difficulty]++;q.endGame();
 }
 check(scored[0]>=12&&scored[1]<=32&&scored[2]<=26,'the defender closes the way to goal '+scored);
}
// 0.60. Clubs, super shot, feints, flow, overlap and score behaviour in 3+1.
{
 const setup=(extra={})=>{q.startGame({...base,field:'ash',club:'0',...extra});const g=q.game;g.restart=0;for(let i=0;i<3;i++)q.step(1/60);return g};
 const clubs=code('clubs');
 check(clubs.length===9&&new Set(clubs.map(c=>c.name)).size===9&&new Set(clubs.map(c=>c.super)).size>=8,'nine clubs');
 for(const c of clubs)check(code('Object.values(rivals).flat().includes('+JSON.stringify(c.name)+')'),'league club '+c.name);
 const kits=new Set;
 for(let c=0;c<9;c++){const g=setup({club:String(c)});kits.add(g.players[4].look.shirt);check(g.club.name===g.cfg.opponent&&g.players.filter(u=>u.star).length===1,'one captain');q.endGame()}
 check(kits.size===9,'nine kits');
 const mine=q.state.player.shirt;q.state.player.shirt='#a31f2b';let g=setup();check(g.players[4].look.shirt!=='#a31f2b','change kit');q.endGame();q.state.player.shirt=mine;
 check((g=setup({club:undefined})).club===null,'no club without a choice');q.endGame();
 check((g=setup({club:'2',opponent:'Nordkurve'})).club.name==='Nordkurve','league opponent decides');q.endGame();

 let supers=0;
 for(let c=0;c<9;c++)for(const difficulty of [0,2]){
  g=setup({club:String(c),difficulty});const star=g.players.find(u=>u.star);
  for(const u of g.players)if(u!==star&&!u.gk){u.x=850;u.y=150+30*u.i;u.stun=9}
  star.x=g.bounds.l+300;star.y=309;q.give(star);star.cool=0;g.rage=99;q.step(1/60);
  check(!g.strike?.plan.signature,'not before the meter is full');
  g.strike=null;star.actionT=0;star.cool=0;g.rage=100;
  for(let i=0;i<20&&!g.strike;i++)q.step(1/60);
  check(g.strike?.plan.signature===g.club.super&&g.strike.ticks>25,'visible charge '+c);
  const end=code("shotGuide(g.players.find(u=>u.star),g.strike.plan).end");check(end.onTarget&&end.x===g.bounds.l,'aimed at our goal');
  for(let i=0;i<60&&g.strike;i++)q.step(1/60);
  check(g.ball.delivery?.signature===g.club.super&&g.rage<5,'one shot per meter');supers++;q.endGame();
 }
 g=setup();{const star=g.players.find(u=>u.star);star.x=g.bounds.l+300;star.y=309;q.give(star);star.cool=0;g.rage=100;for(const u of g.players)if(!u.gk&&u!==star){u.x=850;u.stun=9}
  for(let i=0;i<20&&!g.strike;i++)q.step(1/60);const me=g.players[0];me.stun=0;me.x=star.x-24;me.y=star.y;star.protect=0;g.active=0;me.bumpCD=0;q.trickAction();
  check(g.ball.owner===0,'the charge can be tackled');for(let i=0;i<50;i++)q.step(1/60);check(g.ball.delivery?.signature!==g.club.super,'no shot after losing it')}
 q.endGame();

 const feint=(difficulty,fake)=>{
  const g=setup({difficulty}),k=g.players.find(u=>u.team&&u.gk),a=g.players[0];
  for(const u of g.players)if(u!==a&&u!==k){u.x=300;u.y=120+40*u.i;u.stun=9}
  a.x=g.bounds.r-215;a.y=309;a.vx=a.vy=0;q.give(a);k.x=g.bounds.r-33;k.y=309;g.active=0;
  if(fake){code('pad.x=.95;pad.y=.22;charge();hold=.2;passDown()');check(!g.strike&&g.ball.owner===0&&a.action==='fake','feint keeps the ball');code('pad.x=pad.y=0');
   for(let i=0;i<30;i++)q.step(1/60)}
  return [g,k,a];
 };
 for(const difficulty of [0,1,2]){
  const [g,k,a]=feint(difficulty,true);
  check(k.action==='dive'&&k.y>320,'keeper falls for the feint '+difficulty);
  for(let i=0;i<60;i++)q.step(1/60);
  g.duel.fakeUntil=0;a.x=g.bounds.r-215;a.y=309;q.give(a);a.actionT=0;g.active=0;code('pad.x=.95;pad.y=.22;charge();hold=.2;passDown();pad.x=pad.y=0');
  check(!g.bite,'and remembers it '+difficulty);q.endGame();
  const goals=[false,true].map(fake=>{let n=0;for(const dy of [-40,-48,-56,-62]){const [g,,a]=feint(difficulty,fake),m=Math.hypot(g.bounds.r-a.x,309+dy-a.y);
   q.release(a,(g.bounds.r-a.x)/m,(309+dy-a.y)/m,560,false,'shot',5);for(let i=0;i<60&&!g.score[0];i++)q.step(1/60);n+=g.score[0];q.endGame()}return n});
  check(goals[1]===4&&goals[1]>goals[0],'the other corner is open '+goals);
 }

 g=setup();code("flow('pass');flow('pass');flow('pass')");check(!code('inFlow()'),'repeating one idea is no flow');
 code("flow('trick');flow('bank')");check(code('inFlow()'),'variety is');
 g.power=0;code('energise(10)');check(g.power===14,'flow charges faster');q.give(g.players[4]);check(!code('inFlow()'),'losing the ball ends it');q.endGame();

 g=setup();{const o=g.players.find(u=>!u.team&&u.i===0),d=g.players[4];o.x=600;o.y=g.bounds.t+90;o.vx=0;q.give(o);
  const back=g.players.filter(u=>!u.team&&!u.gk&&u!==o);back.forEach((u,i)=>{u.x=520-60*i;u.y=330+60*i});let over=false,past=false;
  for(let i=0;i<150;i++){d.x=o.x+70;d.y=o.y;o.x=600;o.y=g.bounds.t+90;q.give(o);o.protect=9;q.step(1/60);const r=g.runs?.[0]?.over;if(r){over=true;if(g.players.find(u=>u.id===r.id).x>o.x+60)past=true}}
  check(over&&past,'a team-mate overlaps')}q.endGame();

 g=setup();g.score=[1,0];g.time=20;check(code('urge(1)')===1&&code('urge(0)')===-1,'chasing and protecting');
 q.step(1/60);check(g.pushed,'announced once');g.score=[1,1];check(code('urge(1)')===0,'level game');q.endGame();
 check(supers===18,'super shots');
}
// 0.70. Pitches that take part, walk-in, player of the match, clips, rematch.
{
 const start=(extra={})=>{q.startGame({...base,field:'ash',club:'0',...extra});const g=q.game;g.restart=0;return g};
 let g=start();check(g.spots.length===6&&g.spots.every(o=>o.kind==='hole'),'worn holes on dry clay');
 for(const o of g.spots)check(g.spots.some(p=>Math.abs(p.x+o.x-1000)<1e-6&&Math.abs(p.y+o.y-618)<1e-6),'both sides alike');q.endGame();
 for(const [field,weather,n] of [['hall','rain',0],['grass','clear',0],['cage','clear',0],['grass','rain',6],['cage','rain',6]]){g=start({field,weather});check(g.spots.length===n,'spots '+field+weather);q.endGame()}
 const roll=(cfg,near)=>{const g=start(cfg),o=g.spots[0];for(const u of g.players){u.x=100;u.y=100+20*u.id%200;u.stun=9}
  Object.assign(g.ball,{owner:null,x:o.x-90,y:near?o.y:o.y+120,vx:430,vy:0,z:0,vz:0,lock:9,delivery:null,last:0});let top=0;for(let i=0;i<34;i++){code('ballStep(1/60)');top=Math.max(top,g.ball.z)}const r=[g.ball.x-o.x,top,!!g.splash];q.endGame();return r};
 const wet=roll({field:'grass',weather:'rain'},true),free=roll({field:'grass',weather:'rain'},false);
 check(wet[0]<free[0]-25&&wet[2]&&!free[2],'a puddle holds the ball back');
 const hop=roll({},true),flat=roll({},false);check(hop[1]>4&&hop[1]<18&&flat[1]===0,'a hole makes it hop, still playable');
 g=start({field:'grass',weather:'rain'});{const o=g.spots[0];check(code(`crossesWater({x:${o.x-100},y:${o.y}},{x:${o.x+100},y:${o.y}})`)&&!code(`crossesWater({x:${o.x-100},y:${o.y+90}},{x:${o.x+100},y:${o.y+90}})`),'the computer sees the water')}q.endGame();

 g=start();{const [a,b]=g.players;for(const u of g.players)if(u.team)u.stun=9;q.give(a);a.x=500;b.x=700;b.y=a.y;code('sendPass(g.players[0],g.players[1])');b.x=g.ball.x+150;q.give(b);
  g.ball.delivery={kind:'shot',from:b.id,team:0,banks:0};g.ball.last=b.id;g.ball.owner=null;q.scoreGoal(0);
  check(b.tally?.goals===1&&a.tally?.assists===1,'goal and assist counted');g.players[4].tally={goals:9};
  g.cinematic=null;q.finish(false);check(g.best===b,'best player comes from the winners');
  check(node('bestPlayer').textContent.includes('1 Tor')&&!node('again').hidden&&!node('overlay').hidden,'shown with a rematch');
  node('again').onclick();check(q.game&&!q.game.done&&q.game.club.name==='Westend 09','rematch against the same team');q.endGame();check(node('again').hidden,'only after the whistle')}
 g=start();for(let i=0;i<90;i++)q.step(1/60);{const k=g.players.find(u=>u.team&&u.gk);g.replayFrames=Array.from({length:60},()=>code('replayFrame()'));g.clipAt=g.elapsed;g.clipBy=k;code('keepSave()');check(g.saves.length===1&&g.saves[0].team===0,'a save is kept');q.finish(false);
  code('watchReel()');check(g.gallery?.reel.length===1&&g.cinematic.save,'highlights play');node('skipGoal').onclick();check(!g.gallery&&!node('overlay').hidden,'and end')}q.endGame();

 // With the 3D view the teams walk in and the winners celebrate.
 const old=sandbox.window.Arena3D;sandbox.window.Arena3D=new Proxy({ready:true},{get:(o,k)=>k==='ready'?true:()=>null});
 realStart({...base,field:'ash',club:'2'});g=q.game;{const home=g.players.map(p=>[p.homeX,g.cinematic.walk.find(w=>w.p===p)?.x??p.x]);check(g.cinematic.walk.length===6&&g.players[0].y<200,'walk-in starts at the touchline');
  let clap=0;const time=g.time;for(let i=0;i<215;i++){q.step(1/60);clap=Math.max(clap,g.players[4].clap||0)}
  check(!g.cinematic&&clap>.9&&g.time===time&&g.players.every((p,i)=>Math.abs(p.x-home[i][1])<.01),'they clap and stand where the match expects them');
  g.score=[2,0];q.finish(false);check(g.cinematic?.type==='final'&&node('overlay').hidden&&g.cinematic.team===0,'winners celebrate');
  const stars=q.state.stars;node('skipGoal').onclick();check(!g.cinematic&&!node('overlay').hidden&&stars===q.state.stars,'skipping changes nothing')}q.endGame();
 realStart({...base,field:'ash',club:'2'});for(let i=0;i<30;i++)q.step(1/60);check(code('skipIntro()'),'a tap skips the walk-in');q.step(1/60);check(!q.game.cinematic&&!q.game.players[0].clap,'straight to kick-off');q.game.score=[1,1];q.finish(false);check(!q.game.cinematic,'a draw has no ceremony');q.endGame();
 sandbox.window.Arena3D=old;
}
// The final whistle holds the pitch still before the result comes up.
{
 let held=null;sandbox.setTimeout=f=>{held=f;return 7};sandbox.clearTimeout=()=>{held=null};
 const blow=(score)=>{q.startGame({...base});const g=q.game;g.cinematic=null;g.awaitKick=false;g.restart=0;g.time=.005;g.score=score;code('last=0;acc=0;loop(20)');return g};
 let g=blow([2,1]);check(g.done&&g.whistle===7&&!node('finalWhistle').hidden&&node('overlay').hidden,'whistle first');
 held();check(!g.whistle&&node('finalWhistle').hidden&&!node('overlay').hidden,'then the result');q.endGame();
 g=blow([1,1]);check(!node('finalWhistle').hidden,'also after a draw');check(code('goBack()')&&q.game&&!node('overlay').hidden&&!held,'back skips the whistle once');q.endGame();
 blow([0,1]);q.endGame();check(!held&&node('finalWhistle').hidden,'leaving stops the clock');
}
// 0.75. The story: ten chapters, each won on the pitch and saved once.
{
 code('state.street=restoreStreet({cups:[0,1,2],rep:99});state.street.told=0');
 sandbox.setInterval=()=>0;sandbox.clearInterval=()=>{};code('townRoom=()=>{}');
 const st=()=>q.state.street,n=code('chapters.length');
 check(n===10&&code('chapters.every(c=>boroughs[c.zone]&&c.before.length&&c.after.length&&[...c.before,...c.after].every(([w,t])=>w===-1||w===c.who||c.cast?.includes(w)))'),'every line has a speaker in the scene');
 check(!code('startChapter(3)')&&!q.game,'chapters come in order');
 for(let i=0;i<n;i++){
  code('state.street.zone=chapters['+i+'].zone');
  check(code('startChapter('+i+')')&&q.game.cfg.story===i,'chapter '+(i+1)+' starts');
  let g=q.game;
  if(i===9)check(g.players.filter(p=>p.team===0).length===4&&g.club.name==='Straßen-Elite'&&code('playerName(g.players.find(p=>p.team===0&&p.gk))')==='Nova','the legends play the final');
  // Losing, or winning without the task, leaves the chapter open.
  if(!g.cfg.drill){g.score=i===7?[3,2]:i===1?[2,0]:[0,1];g.tricks=0;q.finish(false);check(st().story===i,'chapter stays open');q.endGame();code('startChapter('+i+')');g=q.game}
  g.score=[3,0];g.tricks=3;const coins=st().coins;q.finish(true);
  check(st().story===i+1&&st().coins>coins,'chapter '+(i+1)+' counts');
  q.finish(true);check(st().story===i+1,'only once');q.endGame();
 }
 check(code('clubStage()')===4&&!code('startChapter(9)'),'the club house lives');
 code('save();state=load();settings=state.settings');check(st().story===10&&st().told===10,'the story is saved');
 check(code('restoreStreet({}).story===0&&restoreStreet({story:99,told:-3}).story===10&&restoreStreet({story:"x"}).story===0'),'old and broken saves');
 check(code('restoreArt([[1,1,5,5],[9,1,5,5],[1,1,5],[0,0,-1,4],"x",[2,2,640,256,3,3]]).length')===2,'only valid strokes');
 check(code('restoreArt(Array.from({length:200},()=>[1,1,...Array(400).fill(7)])).length')===12,'the wall has a limit');
}
{
 // 0.94: long-term goals count only what happened, pay once and survive broken saves.
 code('state=defaults();state.unlock=true;settings=state.settings');const day=code('today()'),G=()=>q.state.goals;
 const play=(score,cfg={},setup)=>{q.startGame({...base,...cfg});q.game.score=score;if(cfg.format==='duel')q.game.street.goals=score.slice();setup?.(q.game);q.finish(true);const out=node('earned').innerHTML;q.endGame();return out};
 const first=play([4,0],{weather:'rain',difficulty:2},x=>{x.tricks=3;x.trailed=true;x.firstGoal=7.24});
 check(G().n.clean===1&&G().n.rain===1&&G().n.pro===1&&G().n.comeback===1&&G().best.margin===4&&G().best.fast===7.2&&G().run===1,'a win counts for its medals and records');
 check(/Siegertyp/.test(first)||/weitere/.test(first),'the result shows what was earned');
 const coins=q.state.street.coins;check(G().paid.wins===1&&coins>0,'first medal pays');
 play([0,2],{difficulty:0});check(G().run===0&&G().best.run===1&&G().paid.wins===1,'a defeat ends the run, not the record');
 check(!/Betonmischer/.test(play([3,0],{format:'duel',field:'cage'}))&&G().n.clean===1,'the clean sheet is a 3+1 medal');
 code('state.goals=restoreGoals({day:today(),task:1,last:today()-1,chain:2})');const before=q.state.street.coins;
 play([1,0]);check(G().progress===1&&!G().done,'daily task moves');play([1,0]);check(G().done&&G().chain===3&&q.state.street.coins>=before+35&&G().n.days===1,'daily task pays and extends the chain');
 const paid=G().n.days;play([1,0]);check(G().n.days===paid,'once a day');
 code('state.goals.day=today()-3;state.goals.last=today()-3');code('dailyTask()');check(G().day===day&&!G().done&&G().progress===0&&G().chain===0,'a new day, a new task');
 check(code('(()=>{state.unlock=false;for(let i=0;i<30;i++){state.goals.day=0;const real=Date.now;Date.now=()=>real()+i*864e5;const t=dailyTask();Date.now=real;if(t[3])return false}state.unlock=true;return true})()'),'without the full version only playable tasks');
 check(code('(()=>{const n=[],real=Date.now;for(const full of [false,true]){state.unlock=full;const seen=new Set();for(let i=0;i<14;i++){state.goals.day=0;Date.now=()=>real()+i*864e5;seen.add(dailyTask()[0])}n.push(seen.size)}Date.now=real;state.unlock=true;return n.join()})()')==='10,14','every task gets its day');
 check(code('(()=>{const o=restoreGoals({n:{rain:-4,clean:"x"},paid:{wins:99},grounds:["ash","ash","moon",3],best:{fast:-1},task:400});return o.n.rain===0&&o.n.clean===0&&o.paid.wins===3&&o.grounds.join()==="ash"&&o.best.fast===0&&!!dailies[o.task]&&Object.keys(restoreGoals().paid).length===ladders.length})()'),'broken goals are repaired');
 code('dailyTask();save();state=load();settings=state.settings');check(G().day===day,'goals are saved');
 // The guided match waits, teaches in order and then plays on.
 code('state.guided=false');q.startGame({...base,control:'simple',difficulty:-1,seconds:60,guide:true});let m=q.game;m.restart=0;
 const me=()=>m.players.find(p=>p.id===m.active),hold=()=>{m.ball.delivery=null;q.give(me())},run=n=>{for(let i=0;i<n;i++)q.step(1/60)};
 hold();code('keys.arrowright=true');run(90);check(m.teach.done.run&&m.time===60,'running is learned, the clock waits');
 const want=w=>{for(let i=0;i<400&&(m.teach.now!==w||m.teach.ok>m.elapsed);i++){m.players.filter(p=>p.team).forEach(p=>{p.x=m.bounds.r-60;p.y=m.bounds.t+40+p.i*20});if(m.ball.owner!==m.active&&!m.cinematic)hold();run(1)}check(m.teach.now===w,'lesson '+w)};
 want('pass');q.passAction();check(m.teach.done.pass,'pass learned');want('trick');me().trickCD=0;q.trickAction();check(m.teach.done.trick,'trick learned');
 want('sprint');code('sprint=true');run(70);code('sprint=false');check(m.teach.done.sprint,'sprint learned');
 want('shoot');code('keys={}');hold();code('shotHeld=true;hold=.3;g.charger=g.active');q.shotAction();code('shotHeld=false');run(20);check(m.teach.done.shoot,'shot learned');
 m.score=[1,0];code("taught('goal')");m.cinematic=m.out=m.deadBall=m.throwIn=null;m.restart=0;for(let i=0;i<15&&!m.teach.over;i++){m.cinematic=m.out=m.deadBall=m.throwIn=null;m.restart=0;m.awaitKick=false;run(20)}run(30);check(m.teach.over&&q.state.guided&&m.time<60,'then the clock starts');q.endGame();
 check(code('readSave(JSON.stringify({player:{},street:{games:4}})).guided')===true,'nobody who has played is called new');
}
{
 // 0.95: two people on one phone.
 const d=code('duo'),games=q.state.street.games,coins=q.state.street.coins,stars=q.state.stars;let wins=[0,0],goals=[0,0],steals=[0,0];
 const duel=(field='grass')=>{q.startGame({...base,format:'duel',field,control:'simple',versus:true});const m=q.game;m.liveMatch=true;m.restart=0;return m};
 let m=duel();code('kickoff(1)');check(m.awaitKick&&m.ball.owner===10,'player 2 kicks off');
 d[0].x=1;for(let i=0;i<30;i++)q.step(1/60);check(m.awaitKick,'player 1 cannot start it');d[1].x=-1;q.step(1/60);check(!m.awaitKick,'player 2 can');
 const from=m.players.map(p=>p.x);for(let i=0;i<20;i++)q.step(1/60);check(m.players[0].x>from[0]&&m.players[1].x<from[1]&&m.active===0,'two sticks, two players');
 for(const i of [0,1]){
  const dir=i?-1:1;m=duel();m.awaitKick=false;const [p,o]=[m.players[i],m.players[1-i]];
  p.x=(i?m.bounds.l:m.bounds.r)-dir*150;p.y=309;o.x=500-dir*200;o.y=150;q.give(p);d[i].x=dir;code(`duoDown(${i},'shot')`);for(let k=0;k<12;k++)q.step(1/60);code(`duoUp(${i},'shot')`);
  for(let k=0;k<90&&!m.cinematic;k++)q.step(1/60);check(m.score[i]===1&&m.score[1-i]===0,'player '+(i+1)+' scores');
  // The ball goes where the stick points, without it where the player faces.
  for(const [sx,sy,fx,fy,want,what] of [[0,0,0,1,u=>Math.abs(u.vy)>Math.abs(u.vx)*4,'no stick, no magnet'],[0,-1,dir,0,u=>u.vy<0&&-u.vy>Math.abs(u.vx)*4,'straight up'],[-dir,0,-dir,0,u=>u.vx*dir>0,'never the own goal']]){
   m=duel();m.awaitKick=false;const u=m.players[i],v=m.players[1-i];u.x=500;u.y=309;v.x=500-dir*300;v.y=120;q.give(u);u.received=-9;u.dx=fx;u.dy=fy;d[i].x=sx;d[i].y=sy;
   code(`duoDown(${i},'shot');duo[${i}].hold=.2;duoUp(${i},'shot')`);for(let k=0;k<30&&m.ball.owner!==null;k++)q.step(1/60);
   check(m.ball.owner===null&&want(m.ball),what+' '+i);d[i].x=d[i].y=0;
  }
  m=duel();m.awaitKick=false;const a=m.players[i],b=m.players[1-i];a.x=500;a.y=309;b.x=500+dir*70;b.y=309;q.give(a);b.vx=-dir*120;b.vy=0;
  code(`duoDown(${i},'trick')`);check(a.feint&&b.stun>.4,'a charging defender is beaten');
  m=duel();m.awaitKick=false;{const a=m.players[i],b=m.players[1-i];a.x=500;a.y=309;b.x=500+dir*70;b.y=309;q.give(a);b.vx=b.vy=0;code(`duoDown(${i},'trick')`);check(a.feint&&!(b.stun>0),'a patient one is not');const x=a.x;d[i].x=dir;for(let k=0;k<30;k++)q.step(1/60);check((a.x-x)*dir>8,'the trick leads towards the right goal')}
 }
 // Two equal players steered by the same simple brain. It aims at the goal itself.
 for(let n=0;n<40;n++){
  m=duel(['grass','hall','cage','ash'][n%4]);
  for(let k=0;k<60*420&&!m.done;k++){
   if(k%6===0)for(const i of [0,1]){
    const p=m.players[i],o=m.players[1-i],dir=i?-1:1,own=m.ball.owner===p.id,gx=i?m.bounds.l:m.bounds.r,t=own?{x:gx,y:309+(Math.abs(gx-p.x)<300?40:80)*Math.sin(k/40+i*Math.PI)}:m.ball.owner===o.id?{x:o.x+(i?1:-1)*-20,y:o.y}:m.ball;
    const x=t.x-p.x,y=t.y-p.y,l=Math.hypot(x,y)||1;d[i].x=x/l;d[i].y=y/l;
    if(own&&Math.abs(gx-p.x)<240&&d[i].hold<0)code(`duoDown(${i},'shot')`);else if(d[i].hold>.15)code(`duoUp(${i},'shot')`);
    else if(Math.random()<.04)code(`duoDown(${i},'trick')`);
   }
   q.step(1/60);
  }
  check(m.done&&m.players.every(p=>Number.isFinite(p.x+p.y))&&Number.isFinite(m.ball.x),'a match for two ends cleanly');
  for(const i of [0,1]){goals[i]+=m.score[i];steals[i]+=m.players[i].tally?.steals||0}
  q.endGame();
 }
 console.log('two players, same brain — goals '+goals.join(' : ')+', steals '+steals.join(' : '));
 check(goals[0]+goals[1]>20&&Math.min(...goals)/Math.max(...goals)>.6,'neither side is favoured');
 check(q.state.street.games===games&&q.state.street.coins===coins&&q.state.stars===stars,'a match for two earns nothing');
 m=duel();m.score=[1,2];q.finish();check(/Spieler 2 gewinnt/.test(node('overlayTitle').textContent),'the winner is named');q.endGame();
 // Without the ball the same two buttons bump and slide, and say so, on both sides.
 for(const i of [0,1])for(const [what,act,word] of [['trick','bump','REMPELN'],['shot','slide','GRÄTSCHE']]){
  const m=duel();m.awaitKick=false;const a=m.players[i],b=m.players[1-i];b.x=500;b.y=309;a.x=i?524:476;a.y=309;a.dx=i?-1:1;a.dy=0;q.give(b);b.protect=0;
  q.render();check(node('duo-'+what+i).textContent===word,'button says '+word+i);
  code(`duoDown(${i},'${what}')`);check(a.action===act||a.slide>0&&act==='slide',act+' for player '+i);
  for(let k=0;k<20&&m.ball.owner===b.id;k++)q.step(1/60);check(m.ball.owner!==b.id,act+' wins the ball '+i);q.endGame();
 }
 // Nobody on a shared device is booed, called the computer or told that they lost.
 {
  const heard=[],sound=sandbox.window.SFX;sandbox.window.SFX={init(){},scene(){},play:(k,o)=>heard.push(k+(o.team??''))};
  m=duel();m.awaitKick=false;q.scoreGoal(1);check(heard.includes('goal0')&&!heard.includes('goal1'),'player 2 scores to cheers');
  m.cinematic={type:'final',team:1,scorer:10,t:0,duration:3,score:[0,1]};q.render();check(node('cineTitle').textContent==='SIEG!','player 2 has won');q.endGame();
  m=duel();m.awaitKick=false;Object.assign(m.ball,{x:m.bounds.r-6,y:400,vx:600,vy:0,owner:null,last:0,lock:0});q.step(1/60);waitRestart();q.render();
  check(m.deadBall.team===1&&node('toast').textContent==='ABSTOSS · Spieler 2','the restart names player 2: '+node('toast').textContent);q.endGame();
  heard.length=0;q.startGame({...base,format:'duel',control:'simple'});check(!q.game.cfg.versus&&code('controls().length')===2,'the normal duel is untouched');
  q.game.restart=0;q.scoreGoal(1);check(heard.includes('goal1'),'against the computer the crowd groans');
  q.game.cinematic={type:'final',team:1,scorer:10,t:0,duration:3,score:[0,1]};q.render();check(node('cineTitle').textContent==='NIEDERLAGE','and a defeat is one');q.endGame();sandbox.window.SFX=sound;
 }
 // A drill can be repeated at once, whether it worked out or not.
 for(const ok of [false,true]){q.startGame({...base,format:'duel',drill:'shot',trainingTarget:'own'});q.finish(ok);check(!node('again').hidden,'repeat the drill');node('again').onclick();check(q.game.cfg.drill==='shot'&&!q.game.done&&q.game.drillCount===0,'from the start');q.endGame()}
}
for(const shirt of [7,null,{},'red','<b>']){
 const p=code(`readSave(${JSON.stringify(JSON.stringify({player:{shirt,name:5}}))}).player`);
 check(/^#[0-9a-f]{6}$/i.test(p.shirt)&&typeof p.name==='string','a damaged player can still start a match');
}
function clampTo(v){return Math.max(-1,Math.min(1,v))}
console.log(total+' assertions passed; 24 combinations simulated at 60 Hz for 30 seconds; real Canvas rendering if available.')
