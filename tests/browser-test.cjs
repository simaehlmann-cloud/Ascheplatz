const {chromium}=require('playwright');const assert=require('node:assert/strict');const path=require('node:path');
const ready=page=>page.waitForFunction(()=>{const g=AscheplatzQA.game;return g&&!g.cinematic&&g.restart<=0&&!g.paused},null,{timeout:90000,polling:100});
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await browser.newPage({viewport:{width:1000,height:780}});const errors=[];
const shaderErrors=msg=>{if(msg.type()==='error'&&/shader|WebGLProgram|VALIDATE_STATUS/i.test(msg.text()))errors.push(msg.text())};
page.on('console',shaderErrors);
page.on('pageerror',e=>errors.push(String(e)));await page.goto(process.env.ASCHE_URL||'http://127.0.0.1:8765/');await page.click('#langEN');assert.equal(await page.locator('[data-page=play]').textContent(),'Play');await page.reload();assert.equal(await page.locator('html').getAttribute('lang'),'en');await page.click('#langDE');await page.waitForFunction(()=>document.querySelector('#quickInfo').textContent.includes('Rasen'));assert(await page.evaluate(async()=>{
 const hero=document.querySelector('#play .hero');
 if(getComputedStyle(hero).backgroundImage.includes('url(')||!hero.querySelector('#dustLogo'))return false;
 const views=[document.body,...document.querySelectorAll('#formats [data-format]')];
 for(const view of views){
  const url=getComputedStyle(view).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
  if(!url)return false;
  const image=new Image();image.src=url;await image.decode();
  if(image.naturalWidth<1000)return false;
 }
 return true;
}),'old poster removed from title, both mode cards and city loaded');
assert(await page.locator('#streetStage.ready canvas').isVisible(),'personal 3D menu');
await page.screenshot({path:path.join(__dirname,'menu.png'),fullPage:true});
assert(await page.locator('#fields').isHidden());
await page.click('#quickPlay');assert(await page.locator('#start').isHidden());
await page.click('[data-format=team]');await page.click('#start');await ready(page);assert.equal(await page.locator('#match').isVisible(),true);assert.equal(await page.evaluate(()=>AscheplatzQA.game.players.length),8);const before=await page.evaluate(()=>AscheplatzQA.game.players[0].x);await page.keyboard.down('w');try{await page.waitForFunction(x=>AscheplatzQA.game.players[0].x>x+20,before,{timeout:15000,polling:100})}finally{await page.keyboard.up('w')}await page.keyboard.press('Space');await page.waitForTimeout(150);await page.screenshot({path:path.join(__dirname,'match.png')});await page.click('#pause');const paused=await page.evaluate(()=>AscheplatzQA.game.time);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>AscheplatzQA.game.time),paused);await page.click('#resume');await page.waitForFunction(t=>AscheplatzQA.game.time<t,paused);await page.click('#pause');await page.click('#exit');
let results=await page.evaluate(()=>{const q=AscheplatzQA,base={format:'team',field:'grass',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'};let result=[];for(const format of ['team','duel'])for(const field of ['grass','hall','cage','ash']){q.startGame({...base,format,field});const g=q.game;AscheplatzQA.placeTeams();g.restart=0;let start=g.players.length;for(let i=0;i<600;i++)q.step(1/60);result.push({format,field,start,time:g.time,finite:g.players.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)),ball:Number.isFinite(g.ball.x)&&Number.isFinite(g.ball.y)});q.endGame()}return result});assert.equal(results.length,8);for(const r of results){assert(r.finite&&r.ball);assert.equal(r.start,r.format==='team'?8:2);assert(r.time<86)}console.log('8 mode/pitch engine combinations',results);
const checks=await page.evaluate(()=>{const q=AscheplatzQA,c={format:'duel',field:'ash',difficulty:0,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'};q.startGame({...c,drill:'slalom'});let g=q.game;AscheplatzQA.placeTeams();g.restart=0;let p=g.players[0];q.slide(p);let injury=p.stun;for(let i=0;i<60;i++)q.step(1/60);let recovery=p.stun;q.endGame();q.startGame({...c,field:'cage'});g=q.game;AscheplatzQA.placeTeams();g.restart=0;Object.assign(g.ball,{x:500,y:g.bounds.t+3,vx:0,vy:-600,owner:null,last:null,lock:0});q.step(1/60);let bounce=g.ball.vy;q.endGame();q.startGame({...c,field:'grass'});g=q.game;AscheplatzQA.placeTeams();g.restart=0;Object.assign(g.ball,{x:g.bounds.r-6,y:309,vx:600,vy:0,owner:null,last:0,lock:0});q.step(1/60);let goal=g.score[0];q.endGame();q.startGame({...c,field:'grass',drill:'penalty'});const old=q.state.player.trained[1];for(let j=0;j<3;j++){q.scoreGoal(0);for(let i=0;i<200&&q.game.drillRest>0;i++)q.step(1/60)}let training=q.state.player.trained[1]-old;let finished=q.game.done;q.endGame();return {injury,recovery,bounce,goal,training,finished}});assert(checks.injury>2&&checks.recovery<checks.injury&&checks.recovery>0);assert(checks.bounce>0);assert.equal(checks.goal,1);assert.equal(checks.training,1);assert(checks.finished);console.log('physics & training',checks);
await page.click('[data-page=training]');assert.equal(await page.locator('[data-drill]').count(),7);await page.click('[data-drill=tackle]');assert.equal(await page.locator('#pass').textContent(),'REMPELN');assert.equal(await page.locator('#shoot').textContent(),'GRÄTSCHE');await page.evaluate(()=>{const g=AscheplatzQA.game;g.players[0].x=g.players[1].x-46;g.players[0].y=g.players[1].y});await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>AscheplatzQA.game.drillCount),1);await page.click('#pause');await page.click('#exit');
await page.click('[data-page=training]');assert.equal(await page.locator('#trainingTarget option').count(),4);await page.selectOption('#trainingTarget','0');await page.click('[data-drill=penalty]');assert.equal(await page.evaluate(()=>AscheplatzQA.game.cfg.trainingTarget),'0');await page.evaluate(()=>{const q=AscheplatzQA;q.game.time=44;for(let j=0;j<3;j++){q.scoreGoal(0);for(let i=0;i<200&&q.game.drillRest>0;i++)q.step(1/60)}});await page.click('#resume');assert.equal(await page.evaluate(()=>AscheplatzQA.state.rosterTrained[0][1]),1);assert(await page.locator('[data-drill=penalty]').textContent().then(x=>x.includes('Gold')));await page.screenshot({path:path.join(__dirname,'training-records.png')});await page.selectOption('#trainingTarget','own');await page.click('[data-page=team]');assert.equal(await page.locator('#alloc input').count(),5);assert(await page.locator('#avatar3d.ready canvas').isVisible(),'real 3D player editor');assert.equal(await page.locator('#hairCut option').count(),8);
await page.selectOption('#hairCut','locken');
const portrait=await page.locator('#avatar3d canvas').boundingBox();
await page.mouse.move(portrait.x+portrait.width*.6,portrait.y+portrait.height*.5);await page.mouse.down();
await page.mouse.move(portrait.x+portrait.width*.32,portrait.y+portrait.height*.5,{steps:3});await page.mouse.up();
await page.click('#rotateAvatar');await page.locator('#shirt').fill('#55c8d0');assert(await page.locator('#avatar3d.ready canvas').isVisible());await page.screenshot({path:path.join(__dirname,'player-editor.png')});await page.fill('#playerName','QA Alex');await page.click('#savePlayer');await page.reload();await page.click('[data-page=team]');assert.equal(await page.inputValue('#playerName'),'QA Alex');assert.equal(await page.inputValue('#hairCut'),'locken');assert.equal(await page.evaluate(()=>AscheplatzQA.state.player.trained[1]),1);
const career=await page.evaluate(()=>{const q=AscheplatzQA;for(let i=0;i<6;i++)q.leagueResult(8,0);let c=q.state.career;return {done:c.done,day:c.day,first:q.rank(c)[0].i,points:c.rows[0].pts}});assert.deepEqual(career,{done:true,day:6,first:0,points:18});await page.click('[data-page=career]');assert.equal(await page.locator('#fixtureList li.won').count(),6);
await page.screenshot({path:path.join(__dirname,'season.png'),fullPage:true});
await page.click('#newSeason');assert.equal(await page.evaluate(()=>AscheplatzQA.state.career.league),2);
await page.click('[data-page=full]');await page.click('#unlock');assert.equal(await page.evaluate(()=>AscheplatzQA.state.unlock),true);await page.click('#resetDemo');assert.equal(await page.evaluate(()=>AscheplatzQA.state.unlock),false);
await page.waitForFunction(()=>window.SFX.loaded===4&&window.SFX.takes===Object.values(StreetSamples).flat().length);
await page.click('#settingsOpen');await page.click('#musicToggle');assert(await page.evaluate(()=>!SFX.music&&SFX.enabled));
await page.click('#musicToggle');
// The settings page: tracks, levels, grade and hand reach the game and the save.
await page.selectOption('#setTrack','sommer');await page.waitForFunction(()=>SFX.playing==='sommer');
await page.selectOption('#volCrowd','0.5');await page.selectOption('#setDifficulty','3');await page.selectOption('#setHand','right');
assert(await page.evaluate(()=>SFX.level('crowd')===.5&&AscheplatzQA.state.settings.difficulty===3&&document.querySelector('#difficulty').value==='3'&&document.querySelector('#match').classList.contains('lefty')));
await page.selectOption('#setTrack','mix');await page.selectOption('#volCrowd','1');await page.selectOption('#setDifficulty','1');await page.selectOption('#setHand','left');
assert(await page.evaluate(()=>AppPlatform.back()&&document.querySelector('#settings').hidden&&document.querySelectorAll('.screen:not([hidden])').length===1));
// A lost graphics context must lead back to 3D within the running match.
await page.evaluate(()=>{
 AscheplatzQA.startGame({format:'duel',field:'ash',difficulty:1,seconds:90,control:'pro'});AscheplatzQA.placeTeams();
 const gl=document.querySelector('#webgl canvas').getContext('webgl2');gl.getExtension('WEBGL_lose_context').loseContext();
});
await page.waitForFunction(()=>!Arena3D.ready);
await page.waitForFunction(()=>Arena3D.ready&&AscheplatzQA.game&&document.querySelectorAll('#webgl canvas').length===1,null,{timeout:30000,polling:100});
await page.evaluate(()=>AscheplatzQA.endGame());
await page.click('#settingsOpen');
await page.selectOption('#quality','film');
assert(await page.evaluate(()=>{
 const q=AscheplatzQA;
 q.startGame({format:'team',field:'ash',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
 Object.assign(g.ball,{owner:null,x:g.bounds.r-333,y:g.bounds.t+1,vx:0,vy:-190,last:10});
 for(let i=0;i<115;i++){q.step(1/60);if(i%8===0)q.render()}q.render()
 g.paused=true;
 return g.throwIn?.team===0&&Arena3D.ready&&Arena3D.cinema;
}),'HDR pipeline and touchline restart');
assert.equal(await page.locator('#pass').textContent(),'FLANKE');
assert.equal(await page.locator('#shoot').textContent(),'KURZ');
assert(await page.locator('#trick').isHidden());
await page.screenshot({path:path.join(__dirname,'throw-in.png')});
await page.evaluate(()=>AscheplatzQA.endGame());
assert(await page.evaluate(()=>{
 const q=AscheplatzQA;q.startGame({format:'duel',field:'cage',difficulty:1,seconds:90,control:'pro'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
 const [p,r]=g.players;r.x=g.bounds.r-28;r.stun=8;p.y=g.bounds.b-115;
 q.passAction();
 for(let i=0;i<60&&!g.boardFlash;i++)q.step(1/60);
 for(let i=0;i<7;i++){q.step(1/60);q.render()}
 g.paused=true;return !!g.boardFlash&&Arena3D.cinema;
}),'board strike and camera history');
await page.screenshot({path:path.join(__dirname,'wall-run.png')});
await page.evaluate(()=>AscheplatzQA.endGame());
if(!await page.locator('#quality').isVisible())await page.click('#settingsOpen');
await page.selectOption('#quality','fast');
// Real WebGL rendering and visual evidence in the CI artifacts.
for(const [field,format] of [['grass','team'],['ash','team'],['hall','team'],['cage','team'],['cage','duel']]){
 const actual=await page.evaluate(({field,format})=>{const q=AscheplatzQA;q.startGame({format,field,difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});const g=q.game;AscheplatzQA.placeTeams();g.restart=0;g.paused=true;q.render();return {ready:window.Arena3D.ready,canvas:!!document.querySelector('#webgl canvas')}},{field,format});assert(actual.ready&&actual.canvas,'real WebGL scene '+field+'/'+format);await page.screenshot({path:path.join(__dirname,'arena-'+field+'-'+format+'.png')});
 if(field==='ash'){
  assert(await page.evaluate(()=>{
   const q=AscheplatzQA,g=q.game;g.paused=false;g.cfg.control='simple';q.render();
   const el=document.getElementById('trick');const visible=el.offsetWidth>0&&el.textContent==='TRICK';
   el.click();const ok=g.players[0].action==='trick';
   g.paused=true;return visible&&ok;
  }),'skill button executes in a team match');
  const picked=await page.evaluate(()=>{
   const q=AscheplatzQA,g=q.game;g.paused=false;
   const r=document.getElementById('webgl').getBoundingClientRect();
   const x=r.left+r.width*.60,y=r.top+r.height*.46;
   document.elementFromPoint(x,y).dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,bubbles:true}));
   const ok=g.destination||g.ball.delivery;g.paused=true;return !!ok;
  });assert(picked,'direct tap on turf');
  assert(await page.evaluate(()=>{
   const g=AscheplatzQA.game;g.paused=false;
   document.getElementById('cameraView').click();g.paused=true;return !g.chase;
  }),'wide tactical camera');await page.screenshot({path:path.join(__dirname,'ash-overview.png')});
 }await page.evaluate(()=>AscheplatzQA.endGame());
}
// Exercise keyboard combinations and the HUD before the next animation frame.
assert(await page.evaluate(()=>{
 const q=AscheplatzQA;q.startGame({format:'team',field:'ash',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
 const key=(key,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key}));
 key('Shift',true);key('w',true);key('x',true);key('x',false);
 q.render();
 const label=document.getElementById('pass').textContent;
 key('x',true);key('x',false);key('Shift',false);key('w',false);
 g.paused=true;return label==='ZURÜCK'&&g.oneTwo?.queued&&window.Arena3D.ready;
}),'buffered keyboard one-two');
await page.screenshot({path:path.join(__dirname,'give-and-go.png')});
await page.evaluate(()=>AscheplatzQA.endGame());
await page.evaluate(()=>{
 const q=AscheplatzQA;q.startGame({format:'team',field:'grass',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;g.players[0].x=g.bounds.r-340;
 // Isolate a clear shot from the random tackle check. Verify loss separately below.
 for(const defender of g.players)if(defender.team===1&&!defender.gk)defender.x=590;
 Object.assign(g.ball,{x:g.players[0].x+21,y:319});
 window.dispatchEvent(new KeyboardEvent('keydown',{key:' '}));
 for(let i=0;i<31;i++)q.step(1/60);g.paused=true;q.render();
});
assert(await page.evaluate(()=>window.Arena3D.ready&&AscheplatzQA.game.guide?.length>2));
await page.screenshot({path:path.join(__dirname,'shot-guide.png')});
assert(await page.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 const defender=g.players.find(u=>u.team===1&&!u.gk);
 q.give(defender);q.render();
 window.dispatchEvent(new KeyboardEvent('keyup',{key:' '}));
 const ok=window.Arena3D.ready&&g.guide===null&&g.ball.owner===defender.id&&g.shotCount===0;
 q.endGame();return ok;
}),'losing possession clears aim and cancels release');
// A real pointer press in Simple 3+1 and keyboard-triggered airborne finish.
for(const [button,move] of [['c','volley'],['x','bicycle'],['Shift','plunge']]){
await page.evaluate(()=>{
 const q=AscheplatzQA;
 q.startGame({format:'team',field:'ash',difficulty:1,seconds:90,control:'simple',tactic:'balanced',formation:'triangle'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
 const [p,r,s]=g.players;Object.assign(p,{x:g.bounds.r-288,y:115});Object.assign(r,{x:g.bounds.r-462,y:310});Object.assign(s,{x:g.bounds.r-249,y:373});
 for(const u of g.players)if(u.team===1&&!u.gk){u.x=g.bounds.l+55;u.y=300}
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'x'}));
 for(let i=0;i<21;i++)q.step(1/60);
 window.dispatchEvent(new KeyboardEvent('keyup',{key:'x'}));
 g.paused=true;q.render();
});
assert(await page.locator('#trick').isVisible());
assert.equal(await page.locator('#trick').textContent(),'VOLLEY');
assert.equal(await page.locator('#sprint').textContent(),'FLUGKOPF');
assert.equal(await page.locator('#pass').textContent(),'FALLRÜCK');
assert(await page.evaluate(({button,move})=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 window.dispatchEvent(new KeyboardEvent('keydown',{key:button}));
 window.dispatchEvent(new KeyboardEvent('keyup',{key:button}));
 for(let i=0;i<110&&g.ball.delivery?.kind==='cross';i++){q.step(1/60);if(i%6===0)q.render()}
 g.paused=true;q.render();
 return g.shotCount===1&&g.players[2].action===move&&window.Arena3D.ready;
},{button,move}));
assert.equal(await page.locator('#sprint').textContent(),'SPRINT');
await page.screenshot({path:path.join(__dirname,move+'-contact.png')});await page.evaluate(()=>AscheplatzQA.endGame());
}
assert(await page.evaluate(()=>{
 const q=AscheplatzQA;q.startGame({format:'team',field:'cage',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
 const keeper=g.players.find(u=>u.gk&&u.team===1),p=g.players[0];
 for(const u of g.players)if(!u.gk)u.y=120;
 Object.assign(p,{x:keeper.x-262,y:309});
 q.give(p);q.release(p,262,49,618,false,'shot',150);
 for(let i=0;i<32&&g.ball.last===0;i++){q.step(1/60);if(i%3===0)q.render()}
 g.paused=true;q.render();
 return keeper.action==='dive'&&g.ball.last===keeper.id&&g.ball.vx<0&&window.Arena3D.ready;
}),'real keeper parry');
await page.screenshot({path:path.join(__dirname,'dive.png')});await page.evaluate(()=>AscheplatzQA.endGame());
// Real GPU paths for a rising save, a low dive and a running slide.
for(const [loft,side,type] of [[206,0,'rise'],[0,-49,'low'],[197,49,'fly']]){
 assert(await page.evaluate(({loft,side,type})=>{
  const q=AscheplatzQA;q.startGame({format:'team',field:'cage',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});
  const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
  const keeper=g.players.find(u=>u.gk&&u.team===1),p=g.players[0];
  for(const u of g.players)if(!u.gk)u.y=120;
  Object.assign(p,{x:keeper.x-262,y:309});q.give(p);q.release(p,262,side,618,false,'shot',loft);
  for(let i=0;i<32&&g.ball.last===p.id;i++){q.step(1/60);if(i%3===0)q.render()}
  g.paused=true;q.render();
  return keeper.dive?.type===type&&g.ball.last===keeper.id&&g.ball.vx<0&&window.Arena3D.ready;
 },{loft,side,type}),'controlled dive '+type);
 await page.screenshot({path:path.join(__dirname,'keeper-'+type+'.png')});
 await page.evaluate(()=>AscheplatzQA.endGame());
}
assert(await page.evaluate(()=>{
 const q=AscheplatzQA;q.startGame({format:'duel',field:'ash',difficulty:1,seconds:90,control:'pro'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
 const [p,o]=g.players;q.give(o);Object.assign(o,{x:p.x+132,y:p.y+18,protect:0});
 p.vx=205;q.slide(p);
 for(let i=0;i<14;i++){q.step(1/60);if(i%3===0)q.render()}
 g.paused=true;q.render();
 return p.action==='slide'&&p.x>540&&Arena3D.ready;
}),'sliding boot and ground trail');
await page.screenshot({path:path.join(__dirname,'running-slide.png')});await page.evaluate(()=>AscheplatzQA.endGame());

await page.evaluate(()=>{
 const q=AscheplatzQA;q.startGame({format:'duel',field:'cage',difficulty:1,seconds:90,control:'simple',tactic:'balanced',formation:'triangle'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
 for(let i=0;i<570&&!g.duel.wind;i++)q.step(1/60);
 for(let i=0;i<12;i++){q.step(1/60);q.render()}
 g.paused=true;q.render();
});
assert.equal(await page.locator('#trick').textContent(),'BLOCK');assert.equal(await page.locator('#sprint').textContent(),'JAGEN');
assert(await page.evaluate(()=>!!AscheplatzQA.game.duel.wind&&window.Arena3D.ready));
await page.screenshot({path:path.join(__dirname,'duel-block.png')});await page.evaluate(()=>AscheplatzQA.endGame());
// Let the actual opening finish and verify that time and the computer wait.
assert(await page.evaluate(()=>{
 const q=AscheplatzQA;q.startGame({format:'duel',field:'cage',difficulty:1,seconds:90,control:'simple',tactic:'balanced',formation:'triangle'});
 const g=q.game,foe=g.cinematic.walk.find(w=>w.p===g.players[1]).x;
 for(let i=0;i<360;i++)q.step(1/60);
 q.render();
 return g.awaitKick&&g.time===90&&g.players[1].x===foe&&g.ball.owner===0&&window.Arena3D.ready;
}),'no AI advance at kickoff');
await page.screenshot({path:path.join(__dirname,'duel-ready.png')});
await page.click('#trick');
assert(await page.evaluate(()=>!AscheplatzQA.game.awaitKick&&AscheplatzQA.game.players[0].action==='trick'),'click to start with a skill');
await page.evaluate(()=>AscheplatzQA.endGame());
// The run-up indicator must be readable in the actual 3D view.
assert(await page.evaluate(()=>{
 const q=AscheplatzQA;
 q.startGame({format:'duel',field:'cage',difficulty:1,seconds:90,control:'pro'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'w'}));
 for(let i=0;i<125&&!g.duel.rush;i++)q.step(1/60);
 for(let i=0;i<13;i++){q.step(1/60);if(i%4===0)q.render()}
 window.dispatchEvent(new KeyboardEvent('keyup',{key:'w'}));
 g.paused=true;q.render();
 return window.Arena3D.ready&&g.duel.rush?.t<g.duel.rush?.wait&&document.getElementById('trick').classList.contains('counter');
}),'defender loads up before tackling');
await page.screenshot({path:path.join(__dirname,'duel-read.png')});
assert(await page.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'c'}));window.dispatchEvent(new KeyboardEvent('keyup',{key:'c'}));
 for(let i=0;i<12;i++)q.step(1/60);
 g.paused=true;q.render();
 return window.Arena3D.ready&&g.power===35&&g.ball.owner===0&&g.tricks===1;
}),'well-timed trick beats the lunge');
await page.screenshot({path:path.join(__dirname,'duel-perfect.png')});
await page.evaluate(()=>AscheplatzQA.endGame());
// The same button cadence must work in simple mode without the second stick.
assert(await page.evaluate(()=>{
 const q=AscheplatzQA;
 q.startGame({format:'duel',field:'cage',difficulty:1,seconds:90,control:'simple'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
 Object.assign(g.players[1],{x:g.players[0].x+59,y:g.players[0].y});
 for(let i=0;i<49;i++){
  if(i===0||i===13)document.getElementById('trick').click();
  q.step(1/60);if(i%6===0)q.render();
 }
 g.paused=true;q.render();
 return Arena3D.ready&&g.players[0].action==='roulette'&&g.chain.moves.length===2&&document.getElementById('shoot').textContent==='VOLLEY';
}),'simple button chains two real moves');
await page.screenshot({path:path.join(__dirname,'chain-volley.png')});
assert(await page.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 document.getElementById('trick').click();
 for(let i=0;i<45;i++){q.step(1/60);if(i%5===0)q.render()}
 g.paused=true;q.render();
 return Arena3D.ready&&g.players[0].action==='rainbow'&&g.ball.z>70&&document.getElementById('chainCount').textContent==='×3'&&document.getElementById('shoot').textContent==='FALLRÜCK';
}),'chain ×3 opens the bicycle kick');
await page.screenshot({path:path.join(__dirname,'chain-rainbow.png')});
assert(await page.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 document.getElementById('shoot').click();
 for(let i=0;i<88&&!g.shotCount;i++){q.step(1/60);if(i%5===0)q.render()}
 g.paused=true;q.render();
 return Arena3D.ready&&g.shotCount===1&&g.players[0].action==='bicycle'&&g.ball.z>45&&g.ball.vx>0&&document.getElementById('chain').hidden;
}),'buffered bicycle contact');
await page.screenshot({path:path.join(__dirname,'chain-contact.png')});
await page.evaluate(()=>AscheplatzQA.endGame());
// Real WebGL: capture a powered kick, the replay with historical poses, and celebration.
await page.evaluate(()=>{const q=AscheplatzQA;q.startGame({format:'team',field:'ash',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});const g=q.game;AscheplatzQA.placeTeams();g.restart=0;const p=g.players[0];q.release(p,1,0,700,true,'shot',95);g.powerFlash=.7;for(let i=0;i<8;i++)q.step(1/60);g.paused=true;q.render()});assert(await page.evaluate(()=>window.Arena3D.ready));await page.screenshot({path:path.join(__dirname,'power-shot.png')});
await page.evaluate(()=>{const q=AscheplatzQA,g=q.game;g.paused=false;g.restart=0;for(let i=0;i<12;i++)q.step(1/60);if(!g.cinematic)q.scoreGoal(0);while(g.cinematic.live)q.step(1/60);g.cinematic.t=.45;g.paused=true;q.render()});assert(await page.locator('#cinematic.replay-only').isVisible());assert(await page.evaluate(()=>AscheplatzQA.game.cinematic.replay.some(f=>f.players?.length===8)));await page.screenshot({path:path.join(__dirname,'goal-replay.png')});
await page.evaluate(()=>{const q=AscheplatzQA,g=q.game;g.cinematic.t=(g.cinematic.replayTime||.95)+.21;q.render()});assert(await page.locator('#cinematic.goal-celebration').isVisible());assert(await page.evaluate(()=>window.Arena3D.ready));await page.screenshot({path:path.join(__dirname,'goal-cinematic.png')});await page.evaluate(()=>AscheplatzQA.endGame());
const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});const mp=await mobile.newPage();mp.setDefaultTimeout(120000);mp.on('console',shaderErrors);mp.on('pageerror',e=>errors.push(String(e)));await mp.goto(process.env.ASCHE_URL||'http://127.0.0.1:8765/');await mp.screenshot({path:path.join(__dirname,'mobile.png')});assert(await mp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert(await mp.locator('#formats').isHidden()&&await mp.locator('#fields').isHidden());
await mp.tap('#streetStage',{position:{x:265,y:135}});
await mp.waitForTimeout(900);
await mp.screenshot({path:path.join(__dirname,'clay-juggle.png')});
await mp.tap('#districtOpen');
await mp.waitForSelector('#townView canvas');
const plaza=await mp.locator('#townView').boundingBox();
await mp.tap('#townView',{position:{x:plaza.width*.5,y:plaza.height*.62}});
await mp.screenshot({path:path.join(__dirname,'district.png')});
await mp.tap('#courseStart');
assert(await mp.locator('[data-stop=gear]').isHidden());
await mp.screenshot({path:path.join(__dirname,'course.png')});
await mp.tap('#courseStart');
await mp.tap('[data-stop=gear]');
await mp.waitForSelector('#townRows button');
await mp.locator('#townRows button').nth(1).tap();
assert.equal(await mp.evaluate(()=>AscheplatzQA.state.player.style),'wave');
await mp.tap('#townClose');await mp.tap('[data-stop=map]');
await mp.waitForSelector('#townPanel:not([hidden])');
await mp.locator('#townRows button').first().tap();
await mp.tap('#modeBack');
assert(await mp.locator('#streetStage.ready canvas').isVisible());
await mp.tap('#quickPlay');
await mp.screenshot({path:path.join(__dirname,'mobile-modes.png')});
await mp.tap('[data-format=duel]');
assert(await mp.locator('#difficulty').isHidden());
await mp.tap('#moreOptions > summary');
assert(await mp.locator('#difficulty').isVisible()&&await mp.locator('#tactic').isHidden());
assert(await mp.locator('#switching').isHidden());
assert(await mp.evaluate(()=>{const r=document.querySelector('#start').getBoundingClientRect();return r.top>0&&r.bottom<=innerHeight}),'kick-off in reach');
await mp.selectOption('#lineRule','half');assert.equal(await mp.evaluate(()=>AscheplatzQA.state.settings.line),'half');await mp.selectOption('#lineRule','off');
await mp.tap('#setupBack');await mp.tap('#modeBack');
await mp.tap('#quickPlay');await mp.tap('[data-format=team]');
assert(await mp.locator('#quickInfo').isVisible()&&(await mp.textContent('#quickInfo')).includes('3+1'));
await mp.screenshot({path:path.join(__dirname,'mobile-setup.png')});
await mp.tap('#moreOptions > summary');
assert.equal(await mp.inputValue('#switching'),'assisted');
await mp.selectOption('#switching','auto');
await mp.tap('#moreOptions > summary');
await mp.tap('#togglePro');assert.equal(await mp.inputValue('#controlsMode'),'pro');await mp.tap('#start');await ready(mp);assert(await mp.locator('#app').isHidden());assert(await mp.locator('#trick').isHidden());await mp.screenshot({path:path.join(__dirname,'mobile-match.png')});
assert(await mp.evaluate(()=>{
 const rect=id=>document.getElementById(id).getBoundingClientRect();
 const view=rect('webgl'),map=rect('radar'),stick=rect('stick'),shot=rect('shoot');
 return view.height===innerHeight&&map.width>45&&map.top>rect('pause').bottom&&map.bottom<innerHeight*.3&&map.bottom<stick.top&&shot.bottom<innerHeight&&shot.left>stick.right&&
  document.getElementById('radar').getContext('2d').getImageData(5,5,1,1).data[3]===255;
}),'mobile WebGL, painted radar and controls fit');
assert(await mp.locator('#trick').isHidden(),'dual stick leaves room for the shot button');
await mp.tap('#cameraView');
assert.equal(await mp.evaluate(()=>AscheplatzQA.game.chase),false);
await mp.screenshot({path:path.join(__dirname,'mobile-side.png')});
await mp.tap('#cameraView');assert.equal(await mp.evaluate(()=>AscheplatzQA.game.chase),true);
await mp.tap('#pause');
assert.equal(await mp.inputValue('#pauseTempo'),'street');
assert.equal(await mp.inputValue('#pauseSwitch'),'auto');
await mp.selectOption('#pauseSwitch','manual');
assert(await mp.evaluate(()=>AscheplatzQA.game.cfg.switching==='manual'&&JSON.parse(localStorage.getItem('ascheplatz-v1')).settings.switching==='manual'));
await mp.selectOption('#pauseSwitch','auto');
const chosen=await mp.inputValue('#pauseControl');await mp.selectOption('#pauseControl','simple');assert(await mp.locator('#skills').isHidden());await mp.selectOption('#pauseControl','pro');assert(await mp.evaluate(()=>AscheplatzQA.game.cfg.control==='pro'&&!document.getElementById('skills').hidden));await mp.selectOption('#pauseControl',chosen);
await mp.selectOption('#pauseTempo','relaxed');
assert(await mp.evaluate(()=>AscheplatzQA.game.cfg.tempo==='relaxed'&&document.getElementById('tempo').value==='relaxed'));
await mp.screenshot({path:path.join(__dirname,'mobile-pause.png')});await mp.tap('#resume');await ready(mp);
assert(await mp.evaluate(()=>AscheplatzQA.game.awaitKick&&AscheplatzQA.game.time===90&&AscheplatzQA.game.ball.owner===0),'camera changes and pause leave the 3+1 kickoff untouched');
const box=await mp.locator('#stick').boundingBox();const mobileBefore=await mp.evaluate(()=>AscheplatzQA.game.players[0].x);await mp.mouse.move(box.x+box.width/2,box.y+5);await mp.mouse.down();try{await mp.waitForFunction(x=>AscheplatzQA.game.players[0].x>x+20,mobileBefore,{timeout:15000,polling:100})}finally{await mp.mouse.up()}await mp.setViewportSize({width:844,height:390});await mp.waitForFunction(()=>window.Arena3D.ready&&document.querySelector('#webgl canvas').width>document.querySelector('#webgl canvas').height);
assert(!(await mp.locator('#radar').isVisible()));await mp.screenshot({path:path.join(__dirname,'mobile-landscape.png')});assert(await mp.evaluate(()=>{const r=document.getElementById('shoot').getBoundingClientRect();const b=document.getElementById('shoot');const c=document.createElement('canvas').getContext('2d'),style=getComputedStyle(b);c.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&Math.ceil(c.measureText('GRÄTSCHE').width)<=b.clientWidth-4}),'landscape controls visible');for(const [width,height] of [[844,390],[320,640],[390,844]]){
 await mp.setViewportSize({width,height});
 assert(await mp.evaluate(()=>{
  const rect=id=>document.getElementById(id).getBoundingClientRect();
  const a=rect('skills'),b=rect('shoot'),c=rect('stick'),d=rect('pass');
  return c.right<=d.left&&a.left>=b.right&&a.width>60&&a.right<=innerWidth&&a.bottom<=innerHeight;
 }),'dual stick layout '+width);
}
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA;
 q.startGame({format:'duel',field:'cage',control:'pro',difficulty:1,seconds:90});
 const g=q.game;g.restart=0;AscheplatzQA.placeTeams();
 function touch(id,type,pointerId,up){
  const el=document.getElementById(id),r=el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent(type,{pointerId,pointerType:'touch',clientX:r.left+r.width/2,clientY:r.top+r.height*(up?.13:.5)}));
 }
 touch('stick','pointerdown',31,true);touch('skills','pointerdown',32,false);
 touch('skills','pointermove',32,true);touch('skills','pointermove',32,false);
 for(let i=0;i<34;i++){q.step(1/60);if(i%3===0)q.render()}
 const ok=g.players[0].action==='rainbow'&&g.ball.z>75&&g.players[0].x>530;
 touch('skills','pointercancel',32,false);touch('stick','pointerup',31,false);
 g.paused=true;q.render();
 return ok&&document.getElementById('skillKnob').style.transform==='none'&&window.Arena3D.ready;
}),'both thumb controllers');
await mp.screenshot({path:path.join(__dirname,'rainbow.png')});
await mp.setViewportSize({width:360,height:800});
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA;
 q.startGame({format:'team',field:'cage',control:'pro',difficulty:1,seconds:90,tactic:'balanced',formation:'triangle'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;
 const me=g.players[0],def=g.players.find(u=>u.team===1);
 Object.assign(def,{x:me.x+59,y:me.y});
 const stick=document.getElementById('skills'),r=stick.getBoundingClientRect();
 function swipe(type,x,y){stick.dispatchEvent(new PointerEvent(type,{pointerId:41,pointerType:'touch',clientX:r.left+r.width*x,clientY:r.top+r.height*y}))}
 swipe('pointerdown',.5,.5);swipe('pointermove',.5,.89);
 for(let i=0;i<12;i++)q.step(1/60);
 swipe('pointermove',.5,.5);swipe('pointermove',.87,.5);swipe('pointerup',.87,.5);
 for(let i=0;i<33;i++){q.step(1/60);if(i%6===0)q.render()}
 g.paused=true;q.render();
 const rect=id=>document.getElementById(id).getBoundingClientRect();
 return Arena3D.ready&&me.action==='vcut'&&rect('chain').width>0&&rect('chain').right<=innerWidth&&rect('chain').left>rect('toast').right&&rect('shoot').right<=rect('skills').left;
}),'mobile V-cut with a single pointer, visible chain and no overlap');
await mp.screenshot({path:path.join(__dirname,'chain-mobile.png')});
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 document.getElementById('shoot').click();
 for(let i=0;i<96&&g.ball.delivery?.remaining!==9;i++){q.step(1/60);if(i%6===0)q.render()}
 g.paused=true;q.render();
 return Arena3D.ready&&g.ball.delivery?.self&&document.getElementById('shoot').textContent==='JETZT!';
}),'second tap cue appears during the self-set');
await mp.screenshot({path:path.join(__dirname,'timing-mobile.png')});
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 document.getElementById('shoot').click();
 for(let i=0;i<12;i++){q.step(1/60);q.render()}
 g.paused=true;q.render();
 return Arena3D.ready&&g.ball.delivery?.timed&&g.shotCount===1;
}),'perfect tap drives a single boosted volley');
await mp.screenshot({path:path.join(__dirname,'turbo-mobile.png')});
// A continuous rotation should only fire once. Keep-ups require a steady
// hold instead, and a shot at the top of the bounce arms a real air strike.
for(const gesture of ['roulette','juggle']){
 assert(await mp.evaluate(gesture=>{
  const q=AscheplatzQA;
  q.startGame({format:'duel',field:'ash',control:'pro',difficulty:1,seconds:90});
  const g=q.game;AscheplatzQA.placeTeams();g.restart=0;g.chase=true;
  const [me,opp]=g.players;opp.x=me.x+(gesture==='juggle'?285:64);opp.stun=gesture==='juggle'?6:0;
  const stick=document.getElementById('skills'),r=stick.getBoundingClientRect();
  const touch=(type,a)=>stick.dispatchEvent(new PointerEvent(type,{pointerId:45,pointerType:'touch',
   clientX:r.left+r.width*(.5+.37*Math.cos(a)),clientY:r.top+r.height*(.5+.37*Math.sin(a))}));
  touch('pointerdown',0);
  if(gesture==='roulette'){
   for(let i=1;i<=7;i++){touch('pointermove',Math.PI*i/7);q.step(1/60)}
   touch('pointerup',Math.PI);
  }
  for(let i=0;i<(gesture==='roulette'?12:122);i++){q.step(1/60);if(i%10===0)q.render()}
  g.paused=true;q.render();
  return Arena3D.ready&&me.action===gesture&&(gesture==='juggle'?
   g.juggle?.count===3&&document.getElementById('shoot').textContent==='FALLRÜCK':g.tricks===1);
 },gesture),gesture);
 await mp.screenshot({path:path.join(__dirname,'mobile-'+gesture+'.png')});
 if(gesture==='juggle')assert(await mp.evaluate(()=>{
  const q=AscheplatzQA,g=q.game;g.paused=false;
  document.getElementById('shoot').click();
  const f=g.ball.delivery;
  if(f?.finish!=='bicycle')return false;
  for(let i=0;i<30;i++)q.step(1/60);
  g.paused=true;q.render();
  return g.shotCount===1&&g.ball.vx>0;
 }),'jugglers finish on contact');
 await mp.evaluate(()=>AscheplatzQA.endGame());
}

// Reproduce a phone thumb only part-way up the left stick and a second
// finger on sprint. Pause the animation loop between deterministic samples.
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA;
 q.startGame({format:'team',field:'grass',control:'pro',difficulty:1,seconds:90,tactic:'balanced',formation:'triangle'});
 const g=q.game;AscheplatzQA.placeTeams();g.restart=0;g.chase=true;
 const p=g.players[0],x=p.x;
 for(const u of g.players.slice(1))Object.assign(u,{x:190,y:90,stun:7});
 function press(id,type,n,x=.5,y=.5){
  const button=document.getElementById(id),r=button.getBoundingClientRect();
  button.dispatchEvent(new PointerEvent(type,{pointerId:n,pointerType:'touch',clientX:r.left+r.width*x,clientY:r.top+r.height*y}));
 }
 press('stick','pointerdown',51,.5,.31);press('sprint','pointerdown',52);
 for(let i=0;i<48;i++){q.step(1/60);if(i%8===0)q.render()}
 g.paused=true;q.render();
 const ok=p.x-x>160&&p.energy<.8&&document.getElementById('sprint').classList.contains('running');
 press('sprint','pointerup',52);press('stick','pointerup',51);
 return ok&&Arena3D.ready;
}),'mobile sprint at half stick');
await mp.screenshot({path:path.join(__dirname,'sprint.png')});
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 const p=g.players[0];Object.assign(p,{x:g.bounds.r-235,y:461,dx:1,dy:0,vx:0,vy:0});
 function touch(id,n,x,y){
  const el=document.getElementById(id),r=el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent('pointerdown',{pointerId:n,pointerType:'touch',clientX:r.left+r.width*x,clientY:r.top+r.height*y}));
 }
 touch('stick',54,.5,.08);touch('shoot',55,.5,.5);
 for(let i=0;i<17;i++){q.step(1/60);if(i%3===0)q.render()}
 g.paused=true;q.render();
 return Arena3D.ready&&g.guide?.end?.onTarget===false&&document.getElementById('gameStatus').textContent==='Am Tor vorbei';
}),'straight ahead from the wing misses');
await mp.screenshot({path:path.join(__dirname,'free-aim.png')});
// A mobile throw-in needs two visible, tappable recipients. Keep holding
// the movement stick while the short throw travels to the chosen teammate.
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA;q.endGame();
 q.startGame({format:'team',field:'grass',control:'pro',difficulty:1,seconds:90,switching:'auto'});
 const g=q.game;AscheplatzQA.placeTeams();g.awaitKick=false;g.restart=0;g.chase=true;
 Object.assign(g.ball,{x:g.bounds.r-81,y:g.bounds.b-1,vx:0,vy:194,owner:null,last:10});
 for(let i=0;i<115;i++){q.step(1/60);if(i%10===0)q.render()}
 g.paused=true;q.render();
 return !!g.throwIn&&['shortTarget','longTarget'].every(id=>{
  const el=document.getElementById(id),r=el.getBoundingClientRect();
  return !el.hidden&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===el;
 });
}),'both throw targets are tappable');
await mp.screenshot({path:path.join(__dirname,'mobile-throw.png')});
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game,id=g.throwIn.near;
 g.paused=false;
 const stick=document.getElementById('stick'),r=stick.getBoundingClientRect();
 stick.dispatchEvent(new PointerEvent('pointerdown',{pointerId:72,pointerType:'touch',clientX:r.left+r.width/2,clientY:r.top+4}));
 document.getElementById('shortTarget').click();
 for(let i=0;i<70;i++){q.step(1/60);if(i%10===0)q.render()}
 stick.dispatchEvent(new PointerEvent('pointerup',{pointerId:72,pointerType:'touch'}));
 g.paused=true;q.render();
 return !g.throwIn&&g.ball.owner===id&&g.active===id;
}),'touchscreen throw reaches the selected teammate');
// Mobile: follow a real shot out over the end line, then a short goal kick
// and a defender's last touch. Reset the live intro, not the rules.
for(const corner of [false,true]){
 assert(await mp.evaluate(corner=>{
  const q=AscheplatzQA;q.endGame();
  q.startGame({format:'team',field:'grass',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});
  const g=q.game;AscheplatzQA.placeTeams();g.awaitKick=false;g.restart=0;g.chase=true;
  const dir=corner?1:-1;
  Object.assign(g.ball,{x:corner?g.bounds.r-4:g.bounds.l+4,y:136,z:4,vx:dir*660,vy:0,owner:null,last:corner?13:10});
  q.step(1/60);
  if(!g.out||g.ball.owner!==null)return false;
  for(let i=0;i<47;i++){q.step(1/60);if(i%8===0)q.render()}
  g.paused=true;q.render();
  const wipe=document.getElementById('outWipe');
  return !wipe.hidden&&getComputedStyle(wipe).opacity==='1'&&!g.out.placed;
 },corner),'ball rolls out before the on-screen transition');
 if(!corner)await mp.screenshot({path:path.join(__dirname,'mobile-out.png')});
 assert(await mp.evaluate(corner=>{
  const q=AscheplatzQA,g=q.game;g.paused=false;
  for(let i=47;i<114;i++){q.step(1/60);if(i%8===0)q.render()}
  g.paused=true;q.render();
  return Arena3D.ready&&g.deadBall?.corner===corner&&g.deadBall.team===0&&g.ball.owner===null;
 },corner),'dead ball restart');
 await mp.screenshot({path:path.join(__dirname,corner?'mobile-corner.png':'mobile-goal-kick.png')});
 assert(await mp.evaluate(corner=>{
  const q=AscheplatzQA,g=q.game;g.paused=false;
  const id=corner?'longTarget':'shortTarget';
  const button=document.getElementById(id),rect=button.getBoundingClientRect();
  const top=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
  if(top!==button)return false;
  button.click();
  for(let i=0;i<20;i++)q.step(1/60);
  g.paused=true;q.render();
  return !g.deadBall&&g.ball.delivery?.kind===(corner?'cross':'pass')&&g.ball.last===(corner?0:3);
 },corner),'keeper or corner taker actually plays the ball');
}
await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;q.scoreGoal(0);
 while(g.cinematic.live)q.step(1/60);g.cinematic.scorer=0;g.cinematic.t=(g.cinematic.replayTime||0)+1.08;g.paused=true;q.render();
});
await mp.screenshot({path:path.join(__dirname,'mobile-celebration.png')});
assert(await mp.evaluate(()=>{
 const g=AscheplatzQA.game;g.paused=false;
 document.getElementById('skipGoal').click();
 return !g.cinematic&&g.ball.owner===10&&g.score[0]===1;
}),'skip restores opponent kick-off');

assert(await mp.evaluate(()=>{
 const q=AscheplatzQA;q.endGame();
 q.startGame({format:'team',field:'grass',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});
 const g=q.game;AscheplatzQA.placeTeams();g.awaitKick=false;g.restart=0;g.chase=true;
 q.render();q.shotAction();for(let i=0;i<4;i++){q.step(1/60);q.render()}g.paused=true;q.render();
 return !!g.strike&&g.ball.owner===0;
}),'draw back before a kick');
await mp.screenshot({path:path.join(__dirname,'mobile-windup.png')});
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 for(let i=0;i<16&&g.strike;i++)q.step(1/60);
 g.paused=true;q.render();return g.ball.owner===null&&g.shotCount===1;
}),'impact');
await mp.screenshot({path:path.join(__dirname,'mobile-shot.png')});
// Mobile academy, camera and the saved player, seen at match size.
await mp.evaluate(()=>AscheplatzQA.endGame());
await mp.tap('[data-page=team]');
await mp.tap('[data-hair="#f6cd65"]');
assert.equal(await mp.inputValue('#hair'),'#f6cd65');
await mp.selectOption('#playerType','Kind');
await mp.selectOption('#bodyType','Schlank');
await mp.selectOption('#hairCut','locken');
await mp.evaluate(()=>window.scrollTo(0,0));
await mp.screenshot({path:path.join(__dirname,'editor-child.png')});
await mp.tap('#mix summary');await mp.tap('#blend');
assert.equal(await mp.inputValue('#hair'),'#007fff');
await mp.tap('[data-hair="#f6cd65"]');
await mp.selectOption('#playerType','Jugendlich');await mp.selectOption('#bodyType','Durchschnittlich');
await mp.selectOption('#headwear','beanie');await mp.evaluate(()=>window.scrollTo(0,0));
await mp.screenshot({path:path.join(__dirname,'editor-youth.png')});
await mp.selectOption('#playerType','Erwachsen');await mp.selectOption('#bodyType','Kräftig');
await mp.selectOption('#necklace','gold');await mp.selectOption('#earrings','hoops');await mp.selectOption('#headwear','reverse');
await mp.evaluate(()=>window.scrollTo(0,0));await mp.screenshot({path:path.join(__dirname,'editor-adult.png'),fullPage:true});
await mp.tap('#savePlayer');await mp.reload();await mp.tap('[data-page=training]');
assert(await mp.evaluate(()=>{
 const p=AscheplatzQA.state.player;
 return p.body==='Kräftig'&&p.hat==='reverse'&&p.neck==='gold'&&p.ears==='hoops'&&p.hair==='#f6cd65';
}),'wardrobe survives reload');
await mp.selectOption('#lesson','scissors');await mp.tap('[data-drill=tricks]');
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=true;q.render();
 return Arena3D.ready&&g.cfg.lesson==='scissors'&&g.players[0].look.hat==='reverse'&&document.getElementById('skills').offsetWidth>0;
}),'academy has a right stick and the equipped player');
await mp.screenshot({path:path.join(__dirname,'coach-mobile.png')});
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 const stick=document.getElementById('skills'),r=stick.getBoundingClientRect();
 function swipe(type,x){stick.dispatchEvent(new PointerEvent(type,{pointerId:141,pointerType:'touch',clientX:r.left+r.width*x,clientY:r.top+r.height*.5}))}
 swipe('pointerdown',.5);swipe('pointermove',.13);swipe('pointermove',.5);swipe('pointermove',.87);swipe('pointerup',.87);
 for(let i=0;i<9;i++)q.step(1/60);
 g.paused=true;q.render();
 return g.drillCount===1&&g.players[0].action==='scissors'&&Arena3D.ready;
}),'double flick succeeds in the academy');
await mp.screenshot({path:path.join(__dirname,'stepover-mobile.png')});
await mp.evaluate(()=>AscheplatzQA.endGame());await mp.tap('[data-drill=penalty]');
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=true;q.render();
 return g.chase&&Arena3D.ready&&g.cfg.drill==='penalty'&&document.getElementById('sprint').hidden&&document.getElementById('coach').hidden;
}),'behind the penalty taker');
await mp.screenshot({path:path.join(__dirname,'spot-mobile.png')});
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game,el=document.getElementById('webgl'),rect=el.getBoundingClientRect();
 g.paused=false;
 for(let y=.12;y<.64&&!(g.spot?.y>330);y+=.02){
  const x=rect.left+rect.width*.65,v=rect.top+rect.height*y;
  if(Arena3D.pick(g,x,v)?.goal)el.dispatchEvent(new PointerEvent('pointerdown',{button:0,clientX:x,clientY:v}));
 }
 if(g.strike)return false;
 q.shotAction();for(let i=0;i<30;i++)q.step(1/60);
 g.paused=true;q.render();return g.shotCount===1&&g.ball.vx>0&&g.ball.vy>0;
}),'tap picks the right side of the goal, SHOOT kicks');
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA;
 q.startGame({format:'duel',field:'cage',control:'pro',seconds:90,difficulty:1});
 const g=q.game,el=document.getElementById('shoot');
 AscheplatzQA.placeTeams();g.restart=0;g.power=100;
 const touch=y=>({pointerId:357,pointerType:'touch',clientX:223,clientY:y,cancelable:true});
 el.dispatchEvent(new PointerEvent('pointerdown',touch(710)));
 el.dispatchEvent(new PointerEvent('pointermove',touch(640)));
 for(let i=0;i<27;i++)q.step(1/60);
 q.render();
 const label=el.textContent;
 el.dispatchEvent(new PointerEvent('pointerup',touch(640)));
 const ok=label==='LUPFER'&&g.strike?.plan.loft===214&&!g.strikeStyle;
 q.endGame();return ok;
}),'touch drag sets the lob and clears the gesture at release');
for(const weather of ['night','rain']){
 assert(await mp.evaluate(weather=>{
  const q=AscheplatzQA;
  q.startGame({format:'duel',field:'cage',weather,signature:'fire',control:'pro',seconds:90,difficulty:1});
  const g=q.game;AscheplatzQA.placeTeams();g.restart=0;g.chase=true;
  const [p,r]=g.players;r.x=p.x+62;r.y=p.y;
  q.trickAction(weather==='rain'?'around':'heel',1);
  for(let i=0;i<26;i++){q.step(1/60);if(i%4===0)q.render()}
  g.paused=true;q.render();
  return Arena3D.ready&&p.look.style==='wave'&&g.cfg.weather===weather;
 },weather),'outdoor lighting, new trick and saved shirt');
 await mp.screenshot({path:path.join(__dirname,weather+'-mobile.png')});
 await mp.evaluate(()=>AscheplatzQA.endGame());
}
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA;
 q.startGame({format:'duel',field:'ash',control:'pro',seconds:90,difficulty:1});
 const g=q.game;AscheplatzQA.placeTeams();g.awaitKick=false;g.restart=0;
 const [p,r]=g.players;Object.assign(p,{x:g.bounds.r-126,y:309});Object.assign(r,{x:300,y:121,stun:6});
 for(let i=0;i<20;i++)q.step(1/60);
 q.shotAction(310);g.time=.001;
 for(let i=0;i<105&&!g.cinematic;i++){q.step(1/60);if(i%4===0)q.render()}
 for(let i=0;i<16;i++)q.step(1/60);
 g.paused=true;q.render();
 return Arena3D.ready&&g.time===0&&g.cinematic?.live&&g.ball.x>g.bounds.r+12&&document.getElementById('cinematic').hidden;
}),'live shot in the net with no rewind at the final whistle');
await mp.screenshot({path:path.join(__dirname,'goal-live.png')});
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;
 for(let i=0;i<300&&!g.done;i++)q.step(1/60);
 q.render();return g.done&&g.score[0]===1&&g.goals.length===1;
}));
await mp.tap('#skipGoal');await mp.tap('[data-clip="0"]');await mp.selectOption('#filmView','net');
await mp.evaluate(()=>{
 const seek=document.getElementById('filmSeek');seek.value='858';seek.dispatchEvent(new Event('input'));
});
await mp.screenshot({path:path.join(__dirname,'replay-review.png')});
await mp.tap('#skipGoal');
assert(await mp.locator('#overlay').isVisible());
await mp.evaluate(()=>AscheplatzQA.endGame());
// Take the real mobile entry points. Simulate only the score to avoid three 90s waits.
await mp.tap('#quickPlay');await mp.tap('[data-format=keepers]');
await mp.screenshot({path:path.join(__dirname,'duel-rules.png')});
await mp.tap('#start');await ready(mp);
assert(await mp.evaluate(()=>AscheplatzQA.game.players.filter(u=>u.gk).length===2&&Arena3D.ready));
await mp.screenshot({path:path.join(__dirname,'duel-keepers.png')});
await mp.evaluate(()=>AscheplatzQA.endGame());
await mp.tap('#quickPlay');await mp.tap('[data-format=duel]');await mp.selectOption('#duelMode','battle');
await mp.tap('#start');await ready(mp);
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game,[me,op]=g.players;
 op.x=me.x+48;op.y=me.y;q.trickAction('nutmeg');
 for(let i=0;i<27;i++)q.step(1/60);
 g.paused=true;q.render();
 return Arena3D.ready&&g.street.bank[0]===3&&g.score[0]===0;
}),'mobile battle stores nutmeg bonus');
await mp.screenshot({path:path.join(__dirname,'duel-battle.png')});
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA; q.game.time=2.3;q.render();
 const el=document.querySelector('#countdown'),r=el.getBoundingClientRect();
 return el.textContent==='3'&&r.width>=30&&r.left>document.querySelector('.hud .score').getBoundingClientRect().right&&
  r.right<document.querySelector('#cameraView').getBoundingClientRect().left&&getComputedStyle(el).pointerEvents==='none';
}),'visible final countdown leaves both the score and camera clear');
await mp.screenshot({path:path.join(__dirname,'mobile-countdown.png')});
await mp.evaluate(()=>AscheplatzQA.endGame());
await mp.tap('#districtOpen');await mp.waitForSelector('#townView canvas');
// The story: a scene, its goal, the match and the scene afterwards.
await mp.tap('#storyOpen');
await mp.waitForSelector('#storyBox:not([hidden])');
await mp.screenshot({path:path.join(__dirname,'story.png')});
await mp.tap('#storySkip');await mp.waitForSelector('#townPanel:not([hidden])');
await mp.locator('#townRows button').first().tap();
assert(await mp.evaluate(()=>{const q=AscheplatzQA,g=q.game;if(g.cfg.story!==0||g.cfg.rival!==0)return false;q.placeTeams();g.paused=false;g.score=[2,0];q.finish(true);return q.state.street.story===1}),'a won chapter counts');
await mp.tap('#skipGoal');await mp.tap('#resume');
await mp.waitForSelector('#storyBox:not([hidden])');
await mp.tap('#storyNext');
// On a slow machine a line may finish by itself, so the number of taps varies.
await mp.evaluate(()=>{const box=document.getElementById('storyBox');for(let i=0;i<4&&!box.hidden;i++)document.getElementById('storyNext').click()});
await mp.waitForSelector('#storyBox',{state:'hidden'});
assert(await mp.evaluate(()=>AscheplatzQA.state.street.told===1));
await mp.evaluate(()=>StreetWalk.go('p0'));await mp.waitForSelector('#enterStop:not([hidden])');await mp.waitForFunction(()=>/Kaya/.test(document.getElementById('enterStop').textContent)&&!StreetWalk.state.goal);await mp.tap('#enterStop');
await mp.waitForSelector('[data-city=challenge]');
await mp.screenshot({path:path.join(__dirname,'rival-card.png')});
await mp.tap('[data-city=list]');
await mp.screenshot({path:path.join(__dirname,'tour-board.png')});
await mp.tap('[data-city=enter]');
for(let i=0;i<3;i++){
 if(i===1){
  await mp.reload();await mp.tap('#districtOpen');await mp.tap('#townStreet');
  assert.equal(await mp.evaluate(()=>AscheplatzQA.state.street.tour.round),1);
 }
 await mp.screenshot({path:path.join(__dirname,'cup-'+i+'.png')});
 await mp.tap('[data-city=start]');
 assert(await mp.evaluate(i=>{
  const q=AscheplatzQA,g=q.game;g.paused=true;
  g.cinematic={type:'intro',duration:2.38,t:.82};q.render();
  return g.cfg.round===i&&g.cfg.tour&&Arena3D.ready;
 },i));
 if(i===2)await mp.screenshot({path:path.join(__dirname,'boss.png')});
 await mp.evaluate(()=>{
  const q=AscheplatzQA,g=q.game;AscheplatzQA.placeTeams();g.paused=false;
  g.score=[2,1];q.finish(true);
 });
 assert(await mp.evaluate(()=>AscheplatzQA.game.cinematic?.type==='final'&&AscheplatzQA.game.cinematic.cup===!!AscheplatzQA.game.podium?.win),'the winners celebrate');
 if(i===2)await mp.screenshot({path:path.join(__dirname,'ceremony.png')});
 await mp.tap('#skipGoal');
 if(i===2){
  assert(await mp.locator('#award35').isVisible());
  await mp.screenshot({path:path.join(__dirname,'cup-award.png')});
 }
 await mp.tap('#resume');
}
await mp.tap('[data-city=sign][data-slot="0"]');
assert(await mp.evaluate(()=>AscheplatzQA.state.roster[0]===11&&AscheplatzQA.state.street.cups.includes(0)));
await mp.tap('[data-city=list]');await mp.tap('[data-city=zone][data-key="1"]');
await mp.tap('[data-city=town]');await mp.waitForSelector('#townView canvas');
await mp.screenshot({path:path.join(__dirname,'harbour.png')});
await mp.tap('[data-stop=gear]');await mp.waitForSelector('#townRows button');
await mp.locator('#townRows button').nth(5).tap();
assert(await mp.evaluate(()=>AscheplatzQA.state.player.style==='copper'));

// Use real menu elements for the build and its persistence across a page reload.
await mp.tap('#townClose');await mp.tap('[data-shop=garage]');
await mp.waitForSelector('#townPanel:not([hidden])');
await mp.locator('#townRows button').first().tap();
assert(await mp.evaluate(()=>AscheplatzQA.state.street.build.includes(0)));
await mp.reload();await mp.tap('#districtOpen');await mp.waitForSelector('#townView canvas');
assert(await mp.evaluate(()=>AscheplatzQA.state.street.build.includes(0)));
await mp.screenshot({path:path.join(__dirname,'district-45.png')});
await mp.tap('[data-stop=yard]');await mp.waitForSelector('#townRows button');
await mp.locator('#townRows button').last().tap();await ready(mp);
assert(await mp.evaluate(()=>AscheplatzQA.game.cfg.duelMode==='tunnel'&&Arena3D.ready));
await mp.evaluate(()=>AscheplatzQA.endGame());await mp.tap('#townClose');
await mp.tap('[data-shop=training]');await mp.tap('[data-drill=aerial]');
assert(await mp.evaluate(()=>{
 const q=AscheplatzQA,g=q.game;g.paused=false;g.drillCount=3;q.setupDrill();for(let i=0;i<60;i++)q.step(1/60);
 const stick=document.getElementById('skills'),r=stick.getBoundingClientRect();
 function swipe(type,y){stick.dispatchEvent(new PointerEvent(type,{pointerId:171,pointerType:'touch',clientX:r.left+r.width*.5,clientY:r.top+r.height*y}))}
 swipe('pointerdown',.5);swipe('pointermove',.89);swipe('pointerup',.89);
 window.dispatchEvent(new KeyboardEvent('keydown',{key:' '}));window.dispatchEvent(new KeyboardEvent('keyup',{key:' '}));
 for(let i=0;i<64;i++)q.step(1/60);
 g.paused=true;q.render();
 return r.width>0&&g.ball.delivery?.finish==='bicycle'&&g.players[0].action==='bicycle'&&Arena3D.ready;
}),'right stick locks aerial even when shot follows');
assert.equal(await mp.locator('#pass').textContent(),'FALLRÜCK');
assert.equal(await mp.locator('#shoot').textContent(),'✓ BEREIT');
assert(await mp.locator('#pass.finish-ready').isVisible());
assert((await mp.locator('#goalInfo').textContent()).startsWith('✓ '));
await mp.screenshot({path:path.join(__dirname,'aerial-45.png')});
await mp.evaluate(()=>AscheplatzQA.endGame());
assert.equal(errors.length,0,errors.join('\n'));console.log('navigation, persistence, league promotion, demo purchase and mobile input OK; uncaught errors:',errors.length);await browser.close()})().catch(e=>{console.error(e);process.exit(1)});

