'use strict';
// The purchase and the local backup against a pretend store. It behaves like
// cordova-plugin-purchase 13.20 on the iPhone: a product request that fails
// never ends, its error only arrives through store.error, and a failed order
// is reported twice, as the answer and a moment later as an error.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../www/js/platform.js'),'utf8'),ID='de.ascheplatz.app.vollversion';
let total=0;const check=(ok,label)=>{assert.ok(ok,label);total++};
const GONE='Der Store ist gerade nicht erreichbar.',LOADING='Store wird geladen …',LOAD=6777002,CANCELLED=6777006;
const quiet=()=>new Promise(r=>setImmediate(r));
function phone(over={}){
 const s={native:true,platform:'ios',net:true,answer:'buy',bought:false,full:false,calls:[],stored:{},save:null,...over};
 let clock=0,timers=[];const els={},on={};
 const el=id=>els[id]||={id,hidden:id==='full',disabled:false,textContent:''};
 const hear=(k,f)=>(on[k]||=[]).push(f);
 s.fire=k=>(on[k]||[]).forEach(f=>f());
 s.wait=async ms=>{
  const until=clock+ms;await quiet();
  for(;;){
   timers.sort((a,b)=>a.at-b.at);if(!timers.length||timers[0].at>until)break;
   const t=timers.shift();clock=t.at;t.f();await quiet();
  }
  clock=until;
 };
 const setTimeout=(f,ms=0)=>{const t={at:clock+ms,f};timers.push(t);return t},clearTimeout=t=>{timers=timers.filter(x=>x!==t)};
 // ---- The plugin ----
 const C={Platform:{APPLE_APPSTORE:'apple',GOOGLE_PLAY:'google'},ProductType:{NON_CONSUMABLE:'keeps'},ErrorCode:{LOAD,PAYMENT_CANCELLED:CANCELLED}};
 const cb={},wrong=[],when={};for(const k of ['productUpdated','approved','verified','finished','pending'])when[k]=f=>{cb[k]=f;return when};
 let found=null,asked=0;
 const error=e=>setTimeout(()=>wrong.forEach(f=>f(e)),1);
 const transaction=()=>({products:[{id:ID}],verify(){s.calls.push('verify');cb.verified({finish(){s.calls.push('finish');if(s.net)setTimeout(()=>cb.finished(transaction()),30)}})}});
 s.approve=()=>{s.bought=true;cb.approved(transaction())};
 s.product={id:ID,pricing:{price:'2,99 €'},getOffer:()=>({order:()=>new Promise(end=>{
  s.calls.push('order');
  setTimeout(()=>{
   if(s.answer==='buy'){end();setTimeout(s.approve,50)}
   else if(s.answer==='ask'){end();cb.pending(transaction())}
   else{const e={code:s.answer==='cancel'?CANCELLED:1,isError:true};if(s.answer!=='cancel')error({code:1});setTimeout(()=>{end(e);error(e)},500)}
  },200);
 })})};
 const adapter={ready:false,loadProducts(list){
  assert.equal(list[0].id,ID);s.calls.push('load');asked++;s.most=Math.max(s.most||0,asked);
  return new Promise(end=>setTimeout(()=>{
   if(s.silent)return;asked--;
   if(!s.net)return error({code:LOAD});
   found=s.product;end([found]);
  },s.slow||100));
 }};
 let started=false;
 C.store={
  register(){},when:()=>when,error:f=>wrong.push(f),
  getAdapter:p=>started&&p===(s.platform==='android'?'google':'apple')?adapter:undefined,
  async initialize(){started=true;await quiet();adapter.ready=true;if(s.waiting)s.approve();await adapter.loadProducts([{id:ID}]);cb.productUpdated(found)},
  get:()=>adapter.ready&&found||undefined,owned:()=>s.bought,
  restorePurchases:()=>new Promise(end=>{s.calls.push('restore');setTimeout(()=>{if(!s.net||s.refuse){const e={code:s.refuse?CANCELLED:3};error(e);end(e);return}if(s.earlier)s.approve();end()},100)})
 };
 const window={addEventListener:hear,tr:x=>x,cordova:{platformId:s.platform},CdvPurchase:s.missing?undefined:C,AppPlatform:{
  isNative:()=>s.native,isFull:()=>s.full,grant(){s.full=true},refresh(){},save(){s.calls.push('save')},readable:x=>typeof x==='string'&&x.startsWith('{'),
  restoreBackup(data){if(s.save||!data)return false;s.save=data;return true}}};
 if(!s.noStorage)window.NativeStorage={setItem(k,v,ok){s.calls.push('write '+k);s.stored[k]=v;ok()},getItem(k,ok,no){setTimeout(()=>k in s.stored?ok(s.stored[k]):no(),5)}};
 vm.runInNewContext(src,{window,document:{getElementById:el,addEventListener:hear},navigator:{},localStorage:{getItem:()=>s.save},setTimeout,clearTimeout,Promise,console});
 s.text=()=>el('iapStatus').textContent;s.price=()=>el('purchasePrice').textContent;s.button=()=>el('unlock');s.el=el;s.store=window.NativeStore;s.app=window.AppPlatform;
 s.start=()=>s.fire('deviceready');s.open=()=>{el('full').hidden=false;s.store.look()};s.count=k=>s.calls.filter(x=>x===k).length;
 return s;
}
(async()=>{
 // The ordinary way: price, order, full version.
 let s=phone();s.start();check(s.text()===LOADING&&s.price()==='…'&&!s.button().disabled,'store is asked at the start');
 await s.wait(500);check(s.price()==='2,99 €'&&s.text()===''&&s.count('load')===1,'price shown');
 s.open();await s.wait(500);check(s.count('load')===1,'the page does not ask twice');
 s.store.buy();check(s.button().disabled&&s.text()==='Kauf wird geprüft …','order runs');s.store.buy();await s.wait(1000);
 check(s.full&&s.count('order')===1&&s.text()==='Kauf abgeschlossen.'&&s.button().textContent==='Vollversion freigeschaltet.','bought once');
 check(s.count('finish')===1,'the purchase is put away');
 s.store.buy();await s.wait(500);check(s.count('order')===1,'nothing left to buy');
 // A tap before the price has arrived waits for it.
 s=phone({slow:3000});s.start();s.open();s.store.buy();check(s.text()===LOADING&&s.button().disabled,'tap waits for the store');
 await s.wait(2000);check(!s.count('order'),'still waiting');await s.wait(2500);check(s.full&&s.count('load')===1,'then it buys');
 // Whoever has left the page by then does not get a payment sheet.
 s=phone({slow:3000});s.start();s.open();s.store.buy();s.el('full').hidden=true;await s.wait(4000);
 check(!s.count('order')&&!s.button().disabled&&s.text()===''&&s.price()==='2,99 €','no payment sheet elsewhere');
 // No network at the start. The request never ends, the app must go on.
 s=phone({net:false});s.start();await s.wait(500);check(s.text()===GONE&&!s.button().disabled&&s.price()==='…','says so and stays usable');
 s.open();check(s.text()===LOADING,'the page asks again');await s.wait(500);check(s.text()===GONE&&s.count('load')===2,'still offline');
 s.store.buy();await s.wait(500);check(s.text()===GONE&&!s.count('order')&&!s.button().disabled,'tap offline');
 s.net=true;s.store.buy();await s.wait(1000);check(s.full&&s.price()==='2,99 €','tap with the network back');
 for(const back of ['online','resume']){
  s=phone({net:false});s.start();await s.wait(500);s.net=true;s.fire(back);await s.wait(500);
  check(s.price()==='2,99 €'&&s.text()===''&&s.count('load')===2,'price comes with '+back);s.fire(back);await s.wait(500);check(s.count('load')===2,'and is kept');
 }
 // A store that stays silent, and one that answers late.
 s=phone({silent:true});s.start();await s.wait(11000);check(s.text()===LOADING,'patient');s.fire('online');check(s.most===1,'one question at a time');
 await s.wait(1500);check(s.text()===GONE,'not for ever');
 s=phone({slow:20000});s.start();await s.wait(13000);check(s.text()===GONE,'too late');await s.wait(8000);check(s.price()==='2,99 €'&&s.text()==='','a late answer still counts');
 // Cancelled, failed, waiting for the parents.
 s=phone({answer:'cancel'});s.start();await s.wait(500);s.open();s.store.buy();await s.wait(2000);check(s.text()===''&&!s.button().disabled&&!s.full,'cancelling says nothing');
 s.answer='buy';s.store.buy();await s.wait(1000);check(s.full,'and can be made up for');
 s=phone({answer:'fail'});s.start();await s.wait(500);s.open();s.store.buy();await s.wait(2000);check(s.text()==='Der Kauf hat nicht geklappt.'&&!s.button().disabled,'failed order');
 s=phone({answer:'ask'});s.start();await s.wait(500);s.open();s.store.buy();await s.wait(300);check(s.text()==='Kauf ausstehend.'&&!s.full,'waiting for an answer');
 await s.wait(20000);check(s.text()==='Kauf ausstehend.','still waiting');s.approve();check(s.full&&s.text()==='Kauf abgeschlossen.','allowed later');
 // Paid earlier, interrupted, and now without a network.
 s=phone({net:false,waiting:true});s.start();await s.wait(1000);check(s.full&&s.text()==='Kauf abgeschlossen.','a paid purchase counts at once');
 s=phone({net:false,full:true});s.start();await s.wait(1000);check(s.text()==='','who has it need not know');s.open();check(s.count('load')===1,'nor ask');
 // Restoring.
 s=phone({earlier:true});s.start();await s.wait(500);s.el('restore').onclick();check(s.el('restore').disabled,'restoring');await s.wait(500);check(s.full&&s.text()==='Kauf abgeschlossen.','restored');
 s=phone();s.start();await s.wait(500);s.store.restore();await s.wait(500);check(!s.full&&s.text()==='Kein Kauf gefunden.','nothing to restore');
 s=phone({net:false});s.start();await s.wait(500);s.store.restore();await s.wait(500);check(s.text()===GONE&&!s.el('restore').disabled,'restoring offline');
 s=phone({refuse:true});s.start();await s.wait(500);s.store.restore();await s.wait(500);check(s.text()==='','restoring cancelled');
 s=phone();s.store.restore();check(s.text()===GONE&&!s.count('restore'),'too early to restore');
 // Google's side repeats by itself. No plugin at all. The browser.
 s=phone({platform:'android',net:false});s.start();await s.wait(500);s.open();await s.wait(500);check(s.count('load')===1&&s.text()===GONE,'Android asks by itself');
 s=phone({missing:true});s.start();check(s.text()===GONE,'no plugin');s.open();s.store.buy();await s.wait(500);check(s.text()===GONE&&!s.button().disabled,'no plugin, no crash');
 s=phone({native:false});check(s.price()==='2,99 €'&&s.button().textContent==='Vollversion simulieren'&&s.el('restore').hidden&&!s.el('demoWarning').hidden,'browser demo');
 s.open();s.store.buy();await s.wait(500);check(!s.calls.length,'no purchase in the browser');
 // The backup: read before anything is written, the last session in a second slot.
 const COPY='ascheplatz_backup_v1',OLD=COPY+'_vorher';
 s=phone({stored:{[COPY]:'{"a":1}'},save:'{"b":2}'});s.start();s.app.saved();s.fire('pause');check(!s.count('write '+COPY),'nothing written unread');
 await s.wait(100);check(s.stored[OLD]==='{"a":1}'&&s.save==='{"b":2}','last session kept aside');
 s.app.saved();s.app.saved();await s.wait(2000);check(s.count('write '+COPY)===1&&s.stored[COPY]==='{"b":2}','one copy for many changes');
 s.save='{"b":3}';s.fire('pause');check(s.stored[COPY]==='{"b":3}'&&s.calls.includes('save'),'copy on leaving');
 s.save='broken';s.fire('pause');check(s.stored[COPY]==='{"b":3}','a broken save is not copied');
 s=phone({stored:{[COPY]:'{"a":1}'}});s.start();await s.wait(100);check(s.save==='{"a":1}','save restored');
 s=phone({stored:{[COPY]:'broken',[OLD]:'{"a":0}'}});s.start();await s.wait(100);check(s.save==='{"a":0}','older copy restored');
 s=phone({noStorage:true,save:'{"b":2}'});s.start();s.app.saved();s.fire('pause');await s.wait(2000);check(!s.calls.some(x=>x.startsWith('write')),'without storage nothing breaks');
 console.log(total+' store checks passed');
})().catch(e=>{console.error(e);process.exit(1)});
