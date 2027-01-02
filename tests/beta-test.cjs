'use strict';
// Device sizes, controller menus, power saving and the test report. Split from
// browser-test.cjs so that both can run side by side.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const url=process.env.ASCHE_URL||'http://127.0.0.1:8765/';
const sizes={'iphone-se':[375,667],'iphone-15':[393,852],'iphone-15-max':[430,932],'iphone-15-quer':[852,393],'ipad':[820,1180],'ipad-quer':[1180,820]};
const setup=()=>{
 // A fake controller that the test presses.
 const pad={index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))};
 window.fakePad=pad;navigator.getGamepads=()=>window.padOn?[pad]:[];
};
(async()=>{
 const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[];
 const open=async([width,height])=>{const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.addInitScript(setup);const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));await p.goto(url);return p};
 const layout=p=>p.evaluate(()=>{
  const bad=[];if(document.documentElement.scrollWidth>innerWidth+1)bad.push('page '+document.documentElement.scrollWidth);
  for(const el of document.querySelectorAll('button,select,h1,h2')){
   if(!el.getClientRects().length||getComputedStyle(el).visibility==='hidden')continue;
   const r=el.getBoundingClientRect();
   if(r.left<-3||r.right>innerWidth+3)bad.push((el.id||el.textContent.slice(0,20))+' '+Math.round(r.left)+'–'+Math.round(r.right));
  }
  return bad;
 });
 // Two at a time: six matches at once are too much for a machine without a graphics chip.
 const devices=Object.entries(sizes);
 await Promise.all([0,1].map(async k=>{for(const [name,size] of devices.filter((_,i)=>i%2===k)){
  const p=await open(size),bad=[];p.setDefaultTimeout(120000);
  const look=async where=>{for(const b of await layout(p))bad.push(where+': '+b)};
  await look('home');
  for(const id of ['training','career','team','full']){await p.evaluate(id=>document.querySelector('[data-page='+id+']').click(),id);await look(id)}
  await p.evaluate(()=>{document.querySelector('[data-page=play]').click();document.getElementById('quickPlay').click()});await look('pick');
  await p.evaluate(()=>document.querySelector('[data-format=team]').click());await look('setup');
  await p.evaluate(()=>{document.getElementById('setupBack').click();document.getElementById('modeBack').click();document.getElementById('districtOpen').click()});
  await p.waitForSelector('#townView canvas');await look('town');
  await p.evaluate(()=>document.getElementById('storyOpen').click());await p.waitForSelector('#storyBox:not([hidden])');await look('story');
   await p.evaluate(()=>{const q=AscheplatzQA;q.startGame({format:'team',field:'cage',difficulty:1,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});q.placeTeams();q.game.paused=true;q.render()});
  await look('match');
  const low=await p.evaluate(()=>['stick','shoot','pass','sprint','pause'].filter(id=>{const r=document.getElementById(id).getBoundingClientRect();return r.top<0||r.bottom>innerHeight+2||r.width<38}));
  if(low.length)bad.push('match controls: '+low);
  await p.screenshot({path:path.join(__dirname,'beta-'+name+'.png')});
  assert.deepEqual(bad,[],name);await p.context().close();
 }}));
 // Controller only: from the title into a match, pause and back.
 const p=await open([852,393]);
 await p.evaluate(()=>{window.padOn=true;window.dispatchEvent(new Event('gamepadconnected'))});
 const press=async i=>{await p.evaluate(i=>{fakePad.buttons[i].pressed=true},i);await p.evaluate(()=>new Promise(r=>setTimeout(()=>setTimeout(r,60),60)));await p.evaluate(i=>{fakePad.buttons[i].pressed=false},i);await p.waitForTimeout(130)};
 const focusOn=async(id,keys)=>{for(let n=0;n<14;n++){if(await p.evaluate(id=>document.activeElement?.matches(id),id))return;await press(keys[n%keys.length])}assert.fail('controller cannot reach '+id+', stands on '+await p.evaluate(()=>document.activeElement?.outerHTML.slice(0,90)))};
 await focusOn('#quickPlay',[13]);await press(0);
 await focusOn('[data-format=duel]',[13,15]);await press(0);
 assert.equal(await p.evaluate(()=>document.getElementById('play').dataset.step),'setup');
 await press(1);assert.equal(await p.evaluate(()=>document.getElementById('play').dataset.step),'pick','B goes back');
 await focusOn('[data-format=duel]',[13,15]);await press(0);await focusOn('#start',[13]);await press(0);
 await p.waitForFunction(()=>AscheplatzQA.game);
 // Held until the match reacts: on a slow machine one frame can outlast a short press.
 for(const paused of [true,false]){
  await p.evaluate(()=>{fakePad.buttons[9].pressed=true});
  await p.waitForFunction(v=>AscheplatzQA.game.paused===v,paused,{timeout:15000});
  await p.evaluate(()=>{fakePad.buttons[9].pressed=false});await p.waitForTimeout(400);
  assert.equal(await p.evaluate(()=>AscheplatzQA.game.paused),paused,'Start pauses and resumes once');
 }
 // Power saving draws fewer pictures and leaves the clock alone.
 const pace=q=>p.evaluate(async q=>{
  const A=AscheplatzQA;Arena3D.setQuality(q);A.endGame();A.startGame({format:'duel',field:'ash',difficulty:0,seconds:90,control:'pro',tactic:'balanced',formation:'triangle',tempo:'street'});A.placeTeams();
  return Arena3D.quality;
 },q);
 assert.equal(await pace('eco'),'eco');
 const drawn=await p.evaluate(async()=>{
  // Count pictures against the clock for at least 2.5 s. A machine without a graphics
  // chip can spend that long on the first picture alone, so go on until a few are drawn.
  let pictures=0;const real=Arena3D.draw;Arena3D.draw=g=>{pictures++;return real(g)};
  const g=AscheplatzQA.game,from=g.elapsed,begun=performance.now(),ms=()=>performance.now()-begun;
  while(ms()<2500||(ms()<60000&&(pictures<5||g.elapsed-from<=.05)))await new Promise(r=>setTimeout(r,100));
  const took=ms();Arena3D.draw=real;return {pictures,time:g.elapsed-from,took};
 });
 assert(drawn.pictures>=5&&drawn.pictures<=drawn.took/30+2&&drawn.time>.05,JSON.stringify(drawn));
 for(let i=0;i<160;i++)await p.evaluate(()=>Diag.frame(33));
 await p.evaluate(()=>{AscheplatzQA.endGame();setTimeout(()=>{throw new Error('Probe https://x.example/geheim/app.js')},0)});
 for(let i=0;i<100&&!errors.length;i++)await p.waitForTimeout(100);
 assert.deepEqual(errors.splice(0).map(e=>e.includes('Probe')),[true]);
 await p.evaluate(()=>{document.getElementById('settingsOpen').click();document.getElementById('diagOpen').click()});
 const text=await p.inputValue('#diagText');
 assert(/duel ash · \d+ · \d+% .*eco\/0/.test(text),text);assert(text.includes('1x Uncaught Error: Probe app.js'),text);assert(!text.includes('Alex'),'no player name');
 // A match that was open when the app died shows up after the restart.
 await p.evaluate(()=>{AscheplatzQA.startGame({format:'duel',field:'ash',difficulty:0,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});const v=JSON.parse(localStorage.getItem('ascheplatz-bericht'));v.open.away=false;window.dead=JSON.stringify(v)});
 const dead=await p.evaluate(()=>dead);await p.addInitScript(d=>{if(!sessionStorage.t){sessionStorage.t=1;localStorage.setItem('ascheplatz-bericht',d)}},dead);await p.reload();
 assert((await p.evaluate(()=>Diag.report())).includes('Abbrüche 1'));
 assert.deepEqual(errors,[]);
 console.log('Six device sizes, controller menus, power saving, test report and the street OK');
 {
  // iOS: two thumbs never enlarge the page, leaving pauses the match, and the
  // sound comes back with the first touch although iOS refuses it before.
  const d=await browser.newContext({viewport:{width:1080,height:810},isMobile:true,hasTouch:true}),q=await d.newPage();q.on('pageerror',e=>errors.push(String(e)));
  await q.addInitScript(()=>{const Real=window.AudioContext;window.AudioContext=class extends Real{constructor(){super();window.ac=this;this.fake=null;this.touched=false}get state(){return this.fake||super.state}
   resume(){if(!this.touched)return Promise.reject(new Error('needs a touch'));this.fake=null;return super.resume()}suspend(){this.fake='interrupted';return super.suspend()}}});
  await q.goto(url);await q.touchscreen.tap(540,790);await q.waitForFunction(()=>window.ac);
  await q.evaluate(()=>{for(const k of ['touchend','click'])window.addEventListener(k,()=>{ac.touched=true;setTimeout(()=>ac.touched=false,0)},{capture:true});});
  await q.evaluate(()=>{AscheplatzQA.startGame({format:'duel',field:'ash',difficulty:0,seconds:90,control:'pro',tactic:'balanced',formation:'triangle'});AscheplatzQA.placeTeams()});
  // A headless browser cannot pinch, so the switches themselves are checked.
  assert(await q.evaluate(()=>/maximum-scale=1, user-scalable=no/.test(document.querySelector('meta[name=viewport]').content)&&getComputedStyle(document.getElementById('match')).touchAction==='none'&&!document.dispatchEvent(new Event('gesturestart',{cancelable:true}))),'two thumbs do not enlarge the match');
  const away=v=>q.evaluate(v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))},v);
  await away(true);assert(await q.evaluate(()=>AscheplatzQA.game.paused&&!document.getElementById('overlay').hidden),'leaving pauses');
  await away(false);assert.equal(await q.evaluate(()=>SFX.state),'interrupted');assert(await q.evaluate(()=>AscheplatzQA.game.paused),'and waits');
  await q.evaluate(()=>{for(const k of ['touchend','click'])window.dispatchEvent(new Event(k))});
  await q.locator('#resume').tap();await q.waitForFunction(()=>SFX.state==='running',null,{timeout:60000});assert(await q.evaluate(()=>!AscheplatzQA.game.paused));
  // A suspend that only takes effect after the return must not leave the match silent.
  await q.waitForTimeout(700);await q.evaluate(()=>{Object.defineProperty(ac,'touched',{get:()=>true,set(){}});return AudioContext.prototype.__proto__.suspend.call(ac)});await q.waitForFunction(()=>SFX.state==='running',null,{timeout:60000});
  await d.close();assert.deepEqual(errors,[]);
 }
 // The street: drag to walk, enter a shop, talk, and stand at every stop in every quarter.
 const t=await open([390,844]);
 await t.evaluate(()=>document.getElementById('districtOpen').click());await t.waitForFunction(()=>StreetWalk.active);
 const box=await t.locator('#townView').boundingBox(),spot=await t.evaluate(()=>StreetWalk.x);
 await t.mouse.move(box.x+150,box.y+300);await t.mouse.down();await t.mouse.move(box.x+90,box.y+300);
 await t.waitForFunction(x=>StreetWalk.x<x-1,spot);await t.mouse.up();
 await t.evaluate(()=>StreetWalk.go('boots'));await t.waitForFunction(()=>!StreetWalk.state.goal&&StreetWalk.state.near?.kind==='boots');
 await t.evaluate(()=>document.getElementById('enterStop').click());await t.waitForSelector('#townRows button');assert(await t.locator('#enterStop').isHidden());
 
 // Title and back button stay above the list, also after scrolling it.
 const list=await t.evaluate(()=>{townRoom('bike');townRows.scrollTop=999;const y=id=>document.getElementById(id).getBoundingClientRect();const r={gap:y('townRows').top-Math.max(y('townTitle').bottom,y('townClose').bottom),moved:townPanel.scrollTop,text:townRows.textContent};return r});
 assert(list.gap>=0&&list.moved===0,'list under its title '+JSON.stringify(list));assert(list.text.includes('0 / 30'),'locked district names its conditions');
 await t.evaluate(()=>document.getElementById('townClose').click());
 // Each badge visibly repaints the wall, with and without an own picture.
 const wall=await t.evaluate(()=>{const u=[];for(const art of [[],[[1,1,20,20,200,90]]])for(let i=0;i<4;i++)u.push(paintWall(document.createElement('canvas'),art,i,'#36fbd7').toDataURL());return new Set(u).size});assert.equal(wall,8);
 const tapped=await t.evaluate(()=>{const s=AscheplatzQA.state.street,had=s.build.slice();s.build.push(1);townRoom('wall');const x=StreetWalk.x;townRows.querySelectorAll('button')[2].click();const r={badge:s.badge,open:!townPanel.hidden,note:/Hängt|On your/.test(townRows.querySelectorAll('button')[2].textContent),d:Math.abs(StreetWalk.x-x)};s.build=had;s.badge=0;enterTown();return r});
 assert(tapped.badge===2&&tapped.open&&tapped.note&&tapped.d<.01,'badge '+JSON.stringify(tapped));
 // The name of a special shot is a small sign, also on a tall screen.
 const sign=await t.evaluate(()=>{const d=document.getElementById('cinematic'),was=[d.hidden,d.className,document.getElementById('match').hidden];document.getElementById('match').hidden=false;document.getElementById('webgl').classList.add('ready');d.hidden=false;d.className='cinematic power-only';document.getElementById('cineTitle').textContent='SPRINGBALL';const h=d.getBoundingClientRect().height;d.hidden=was[0];d.className=was[1];document.getElementById('match').hidden=was[2];return h});assert(sign>20&&sign<90,'shot sign '+sign);
 // Every drill explains itself first. The card fits, the clock waits, the button starts it.
 const briefs=await t.evaluate(()=>{const bad=[];for(const b of document.querySelectorAll('[data-drill]')){const id=b.dataset.drill;b.onclick();const g=AscheplatzQA.game,d=document.getElementById('drillBrief'),r=d.getBoundingClientRect(),c=document.querySelector('.controls').getBoundingClientRect();if(!g.brief||d.hidden||r.left<0||r.right>innerWidth||r.bottom>c.top||d.scrollHeight>d.clientHeight+1)bad.push(id);const time=g.time;document.getElementById('briefGo').click();if(g.brief||!d.hidden||g.time!==time)bad.push(id+' start');AscheplatzQA.endGame()}page('play');enterTown();return bad});
 assert.deepEqual(briefs,[],'drill briefings');
 // Two players: buttons follow the ball, hands can be swapped, a resting thumb survives a kick-off.
 const two=await (async()=>{const d=await open([852,393]);const r=await d.evaluate(()=>{
  duoOpen.click();const hands=document.querySelectorAll('#duoHandsSetup button');hands[1].click();const keep=AscheplatzQA.state.settings.duoHands;
  AscheplatzQA.startGame({...AscheplatzQA.state.settings,format:'duel',duelMode:'classic',versus:true});AscheplatzQA.placeTeams();const g=AscheplatzQA.game,id=x=>document.getElementById(x),say=i=>id('duo-trick'+i).textContent+' '+id('duo-shot'+i).textContent;
  AscheplatzQA.render();const own=g.players.find(p=>p.id===g.ball.owner)?.team??0,a=[say(own),say(1-own)],s=id('duoStick1'),q=s.getBoundingClientRect(),b=id('duo-shot1').getBoundingClientRect();
  const f=(t,x)=>s.dispatchEvent(new PointerEvent(t,{pointerId:7,buttons:1,clientX:q.left+q.width/2+x,clientY:q.top+q.height/2,bubbles:true}));
  f('pointerdown',30);const first=duo[1].x;resetInput();const gone=duo[1].x;f('pointermove',-30);const back=duo[1].x;AscheplatzQA.endGame();
  return {a,keep,right:q.left>b.left,first,gone,back,over:b.right>innerWidth||q.right>innerWidth}});await d.context().close();return r})();
 assert(two.keep==='01'&&two.right&&!two.over,'stick on the right '+JSON.stringify(two));assert(two.a[0]!==two.a[1],'buttons follow the ball '+two.a);assert(two.first>.3&&two.gone===0&&two.back<-.3,'stick survives a reset '+JSON.stringify(two));
 // A phone held sideways: the way on and the way out are both in sight, and the sticks
 // for practice stay out of the picture. A thumb resting on SPRINT survives a restart,
 // the settings lead back to where they were opened, and the editor shows the chosen face.
 const wide=await (async()=>{const d=await open([852,393]);const r=await d.evaluate(()=>{
  const A=AscheplatzQA,id=x=>document.getElementById(x),box=x=>id(x).getBoundingClientRect(),cfg={...A.state.settings,format:'team',field:'grass',control:'simple'};
  const seen=x=>{const r=box(x),t=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return r.top>=0&&r.bottom<=innerHeight&&id(x).contains(t)};
  A.startGame(cfg);A.placeTeams();A.pauseGame();const pause=seen('resume')&&seen('exit');A.pauseGame();
  Object.assign(A.game,{cinematic:null,restart:0,awaitKick:false});
  const touch=(t,buttons)=>id('sprint').dispatchEvent(new PointerEvent(t,{pointerId:5,buttons,bubbles:true})),run=[];
  touch('pointerdown',1);run.push(sprint);resetInput();run.push(sprint);touch('pointermove',1);run.push(sprint);touch('pointerup',0);run.push(sprint);touch('pointermove',0);run.push(sprint);
  A.startGame({...cfg,format:'duel',field:'ash',drill:'tricks',control:'pro'});A.render();
  const demo=box('demoStick'),stick=box('skills'),corners=demo.right<innerWidth*.35&&stick.left>innerWidth*.65&&Math.min(demo.bottom,stick.bottom)>innerHeight*.8;A.endGame();
  const steps=[];document.querySelector('[data-page=play]').click();quickPlay.click();document.querySelector('[data-format=duel]').click();
  for(const go of [()=>{},()=>setupBack.click(),()=>modeBack.click()]){go();settingsOpen.click();settingsBack.click();steps.push(play.dataset.step)}
  document.querySelector('[data-page=team]').click();let look;const real=Arena3D.preview;Arena3D.preview=l=>{look=l;return real(l)};
  faceType.value='3';faceType.dispatchEvent(new Event('input'));Arena3D.preview=real;
  return {pause,run:run.join(),corners,steps:steps.join(),face:look?.face}});await d.context().close();return r})();
 assert.deepEqual(wide,{pause:true,run:'true,false,true,false,false',corners:true,steps:'setup,pick,home',face:'3'});
 // A rival met on the street: the match ends where it began.
 const back=await t.evaluate(()=>{const x=StreetWalk.x;openFromPitch(0);document.querySelector('[data-city=challenge]').click();const c=AscheplatzQA.game.cfg;AscheplatzQA.endGame();return {street:c.street,step:play.dataset.step,active:StreetWalk.active,d:Math.abs(StreetWalk.x-x)}});
 assert(back.street&&back.step==='town'&&back.active&&back.d<.01,'back at the same spot '+JSON.stringify(back));
 assert(await t.evaluate(()=>StreetWalk.active&&townPanel.hidden));
 const missed=await t.evaluate(async()=>{
  // Only positions matter here, so the pictures are left out.
  const bad=[],s=AscheplatzQA.state.street,gpu=Arena3D.kit.stage.gpu;gpu.render=()=>{};
  for(const zone of [1,2,0]){s.zone=zone;leaveTown.click();districtOpen.click();
   for(const id of ['bike','kiosk','barber','base','court','club','boots','yard','wall','p0','p1','p2','p3','p6']){
    const a=StreetWalk.state.folk.find(a=>a.info.key===id),p=StreetWalk.state.hero.group.position;
    p.x=a?a.group.position.x-1.2:StreetWalk.state.doors[id];StreetWalk.walk(p.x,p.z);StreetWalk.state.last=0;
    for(let i=0;i<60;i++){await new Promise(r=>requestAnimationFrame(r));const n=StreetWalk.state.near;if(n&&(a?n.info===a.info:n.kind===id))break;if(i===59)bad.push(zone+' '+id)}
   }}
  return bad;
 });
 assert.deepEqual(missed,[],'every door and neighbour can be reached');const home=t.url();await t.context().close();
 {
  // Nothing from a finished match may stay in graphics memory. Phones restart the page when it fills up.
  const c=await browser.newContext({viewport:{width:390,height:844}}),p=await c.newPage();
  await p.addInitScript(()=>{const d=WebGL2RenderingContext.prototype,make=d.createTexture,drop=d.deleteTexture;window.liveTextures=new Set();
   d.createTexture=function(){const t=make.call(this);liveTextures.add(t);return t};d.deleteTexture=function(t){liveTextures.delete(t);return drop.call(this,t)}});
  await p.goto(home);
  const [early,late]=await p.evaluate(async()=>{const A=AscheplatzQA,seen=[];
   for(let i=0;i<8;i++){A.startGame({format:i%2?'duel':'team',field:['grass','hall','cage','ash'][i%4],difficulty:0,seconds:90,control:'simple',tactic:'balanced',formation:'triangle'});A.placeTeams();await new Promise(r=>setTimeout(r,350));A.endGame();await new Promise(r=>setTimeout(r,60));seen.push(liveTextures.size)}
   return [seen[3],seen[7]]});
  assert.ok(late<=early,'textures pile up over matches: '+early+' to '+late);await c.close();
 }
 assert.deepEqual(errors,[]);
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
