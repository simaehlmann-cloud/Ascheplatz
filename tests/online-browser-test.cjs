'use strict';
// Two real pages with the full picture play each other. The network between
// them is this script; it adds a delay of 40 to 60 milliseconds each way.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const pages=[],errors=[];
 for(const i of [0,1]){
  const context=await browser.newContext({viewport:i?{width:844,height:390}:{width:720,height:540},hasTouch:true}),page=await context.newPage();pages.push(page);
  page.on('pageerror',e=>errors.push(String(e)));
  await page.exposeFunction('wire',text=>{setTimeout(()=>pages[1-i].evaluate(t=>window.__event?.({type:'data',text:t}),text).catch(()=>{}),40+Math.random()*20)});
  await page.addInitScript(()=>{window.AscheOnline={start:cb=>{window.__event=cb;cb({type:'player',signed:true})},login(){},find(){window.__find=true},send:t=>window.wire(t),leave(){}};
   if(!localStorage.getItem('ascheplatz-graphics-v1'))localStorage.setItem('ascheplatz-graphics-v1','eco')});
  await page.goto(process.env.ASCHE_URL||'http://127.0.0.1:8765/');await page.waitForFunction(()=>window.AscheplatzQA&&window.Online);
  await page.evaluate(n=>{const s=AscheplatzQA.state;s.player.name=n?'Ben':'Ada';s.player.shirt=n?'#3a62e8':'#d4fc61';s.settings.seconds=60},i);
 }
 const [a,b]=pages;
 await a.click('#quick').catch(()=>a.evaluate(()=>quickStep('pick')));
 await a.evaluate(()=>{document.getElementById('onlineOpen').hidden=false});
 await a.screenshot({path:path.join(__dirname,'online-pick.png')});await a.click('#onlineOpen');
 assert.equal(await a.textContent('#start'),'Gegner suchen');assert(await a.isVisible('#onlineNote')&&!await a.isVisible('#duoNote')&&!await a.isVisible('#difficulty'));
 await a.screenshot({path:path.join(__dirname,'online-setup.png')});await a.click('#start');assert(await a.evaluate(()=>window.__find));
 await b.evaluate(()=>window.Online.open());
 await Promise.all(pages.map(p=>p.evaluate(()=>window.__event({type:'match',name:'x'}))));
 await Promise.all(pages.map(p=>p.waitForFunction(()=>AscheplatzQA.game?.liveMatch,null,{timeout:180000})));
 const me=await Promise.all(pages.map(p=>p.evaluate(()=>AscheplatzQA.game.cfg.online.me)));assert.deepEqual(me.slice().sort(),[0,1]);
 for(const [n,p] of pages.entries()){
  assert(await p.isVisible('#duoStick'+me[n])&&!await p.isVisible('#duoStick'+(1-me[n])),'only the own stick is there');
  // The own stick and buttons, pressed like a thumb would.
  await p.evaluate(i=>{window.__play=setInterval(()=>{
   const g=AscheplatzQA.game;if(!g||g.done)return;const p=g.players[i],o=g.players[1-i],own=g.ball.owner===p.id,t=own?{x:i?0:1000,y:309}:g.ball.owner===o.id?o:g.ball,x=t.x-p.x,y=t.y-p.y,l=Math.hypot(x,y)||1;
   const fire=(id,type,dx=0,dy=0)=>{const el=document.getElementById(id),q=el.getBoundingClientRect();el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:7,buttons:1,clientX:q.left+q.width/2+dx*q.width*.34,clientY:q.top+q.height/2+dy*q.height*.34}))};
   fire('duoStick'+i,'pointerdown',x/l,y/l);
   const now=Date.now()%900;if(now<120)fire('duo-shot'+i,'pointerdown');else if(now<260)fire('duo-shot'+i,'pointerup');
  },110)},me[n]);
 }
 const shots=['online-host.png','online-guest.png'];let taken=false;const end=Date.now()+(+process.env.ONLINE_MS||60000);let compared=0;const seen=[{},{}];
 while(Date.now()<end){
  await new Promise(r=>setTimeout(r,700));
  const now=await Promise.all(pages.map(p=>p.evaluate(()=>{const s=window.Online.session,l=s.link;return {h:[...(l?.hashes||[])],r:s.resyncs,done:AscheplatzQA.game?.done,e:AscheplatzQA.game?.elapsed,d:l?.delay,w:l?.stalls,rtt:l?.rtt,score:AscheplatzQA.game?.score}})));
  now.forEach((s,i)=>s.h.forEach(([f,h])=>seen[i][f]=h));
  if(!taken&&now[0].e>7){taken=true;await Promise.all(pages.map((p,i)=>p.screenshot({path:path.join(__dirname,shots[me[i]])})))}
  if(now.every(s=>s.done)||Date.now()+700>=end){console.log(JSON.stringify(now.map(({h,...s})=>s)));assert(now.every(s=>s.r===0),'no repair was needed');break}
 }
 for(const f of Object.keys(seen[0]))if(f in seen[1]){compared++;assert.equal(seen[0][f],seen[1][f],'apart at frame '+f)}
 assert(compared>8,'enough compared: '+compared);assert.deepEqual(errors,[]);console.log('two pages, one match: '+compared+' states compared, all equal');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
