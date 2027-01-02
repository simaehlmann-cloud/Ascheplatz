/* Native Store integration uses the same non-consumable pattern as KickMind.
   Browser unlock never changes the native entitlement. */
(function(){'use strict';
const id='de.ascheplatz.app.vollversion',by=x=>document.getElementById(x),P=window.AppPlatform,t=window.tr;
const GONE='Der Store ist gerade nicht erreichbar.';
let busy=false,restoring=false,got=false,price='',message='',timer,told=null,asking=null,answer=null;
const plugin=()=>window.CdvPurchase,plat=C=>window.cordova?.platformId==='android'?C.Platform.GOOGLE_PLAY:C.Platform.APPLE_APPSTORE;
const product=C=>({id,type:C.ProductType.NON_CONSUMABLE,platform:plat(C)});
const adapter=()=>{const C=plugin();return C?.store?.getAdapter?.(plat(C))};
const offer=()=>{const C=plugin();return C?.store?.get(id,plat(C))?.getOffer?.()};
function refresh(){
 const n=P.isNative(),full=P.isFull();
 by('demoWarning').hidden=n;by('resetDemo').hidden=n;by('restore').hidden=!n;by('restore').disabled=busy;
 by('unlock').disabled=n&&(busy||full);
 by('unlock').textContent=t(n?full?'Vollversion freigeschaltet.':'Vollversion kaufen':full?'Demo freigeschaltet ✓':'Vollversion simulieren');
 by('purchasePrice').textContent=price||(n?'…':'2,99 €');
 by('iapStatus').textContent=t(message||(n&&!full&&asking?'Store wird geladen …':''));
 P.refresh();
}
function done(){clearTimeout(timer);got=true;busy=false;P.grant();message='Kauf abgeschlossen.';refresh()}
function gone(){if(!P.isFull())message=GONE;refresh()}
function cancelled(e){return !!(e&&plugin()?.ErrorCode&&e.code===plugin().ErrorCode.PAYMENT_CANCELLED)}
function fail(e){told=e;clearTimeout(timer);busy=false;message=cancelled(e)?'':'Der Kauf hat nicht geklappt.';refresh()}
function belongs(tr){return tr&&tr.products&&tr.products.some(x=>x.id===id)}
// One question to the store at a time. On the iPhone a question that fails
// never ends inside the plugin (13.20): after a start without a network there
// was no price and no way to buy until the next start. Here the error ends it,
// and the app asks again as soon as somebody looks at the page.
function ask(question){
 asking||=new Promise(end=>{
  answer=end;setTimeout(end,12000);
  Promise.resolve().then(question).then(take).then(end,end);
 }).then(()=>{asking=answer=null;if(busy||offer())refresh();else gone()});
 return asking;
}
function take(){
 const C=plugin(),p=C.store.get(id,plat(C));
 if(p){price=p.pricing?.price||price;if(message===GONE)message=''}
 if(C.store.owned(id))done();else refresh();
}
// Google's side of the plugin keeps trying on its own.
const askAgain=()=>ask(()=>{const C=plugin(),a=adapter();if(a&&plat(C)===C.Platform.APPLE_APPSTORE)return a.loadProducts([product(C)])});
function look(){
 if(!P.isNative()||busy||P.isFull()||!adapter()||offer())return;
 if(message===GONE)message='';
 askAgain();refresh();
}
function init(){
 const C=plugin();if(!C?.store){gone();return}
 const st=C.store;
 try{
  st.register([product(C)]);
  // Paid is paid. Putting the purchase away can fail without a network, and
  // the full version must not wait for it.
  const when=st.when().productUpdated(p=>{if(p.id!==id)return;price=p.pricing?.price||price;if(p.owned)done();else refresh()})
   .approved(tr=>{if(belongs(tr)){done();tr.verify?.()}}).verified(r=>r.finish()).finished(tr=>{if(belongs(tr))done()});
  when?.pending?.(tr=>{if(belongs(tr)){clearTimeout(timer);busy=false;message='Kauf ausstehend.';refresh()}});
  // The plugin reports a failed order twice: as the answer and here.
  st.error(e=>{
   if(e===told||restoring||cancelled(e))return;
   if(e?.code===C.ErrorCode?.LOAD)answer?.();else if(busy)fail(e);else gone();
  });
  ask(()=>st.initialize([plat(C)]));refresh();
 }catch{gone()}
}
async function buy(){
 if(!P.isNative()||busy||P.isFull())return;
 busy=true;
 if(!offer()){
  message='Store wird geladen …';refresh();await askAgain();
  if(P.isFull())return;
  // Nobody wants the payment sheet in the middle of something else.
  if(!offer()||by('full').hidden){busy=false;if(offer()){message='';refresh()}else gone();return}
  busy=true;
 }
 message='Kauf wird geprüft …';refresh();
 let e;try{e=await offer().order()}catch(x){e=x||{}}
 if(e)fail(e);
 else if(busy)timer=setTimeout(()=>{busy=false;message='Kauf ausstehend.';refresh()},9000);
}
async function restore(){
 if(!P.isNative()||busy)return;
 if(!adapter()?.ready){gone();return}
 busy=restoring=true;got=false;message='Kauf wird geprüft …';refresh();
 const st=plugin().store;let e;try{e=await st.restorePurchases()}catch(x){e=x||{}}
 busy=restoring=false;
 if(got||st.owned(id))done();
 else{message=!e?'Kein Kauf gefunden.':cancelled(e)?'':GONE;refresh()}
}
by('restore').onclick=restore;window.NativeStore={buy,restore,refresh,look};document.addEventListener('deviceready',()=>{readBackup();refresh();init()},false);refresh();
window.addEventListener('online',look);document.addEventListener('resume',look,false);
document.addEventListener('backbutton',()=>{if(!P.back())navigator.app?.exitApp?.()},false);
// Local backup outside WebView where NativeStorage exists. Never send to a server.
// Nothing is written before the stored copy has been read, and the copy from
// the previous session moves to a second slot.
const COPY='ascheplatz_backup_v1',OLD_COPY=COPY+'_vorher';let checked=false,later=0;
const put=(key,data)=>{try{window.NativeStorage.setItem(key,data,()=>{},()=>{})}catch{}};
const get=(key,next)=>{try{window.NativeStorage.getItem(key,next,()=>next(null))}catch{next(null)}};
function readBackup(){
 if(!window.NativeStorage)return;
 get(COPY,data=>{
  if(P.readable(data)){put(OLD_COPY,data);if(P.restoreBackup(data))refresh();checked=true;return}
  get(OLD_COPY,old=>{if(P.restoreBackup(old))refresh();checked=true});
 });
}
function backup(){
 clearTimeout(later);later=0;
 if(!checked||!window.NativeStorage)return;
 let data=null;try{data=localStorage.getItem('ascheplatz-v1')}catch{}
 if(P.readable(data))put(COPY,data);
}
P.saved=()=>{if(checked&&!later)later=setTimeout(backup,1500)};
document.addEventListener('pause',()=>{P.save();backup()},false);
})();
