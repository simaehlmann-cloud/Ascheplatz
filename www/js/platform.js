/* Native Store integration uses the same non-consumable pattern as KickMind.
   Browser unlock never changes the native entitlement. */
(function(){'use strict';
const id='de.ascheplatz.app.vollversion',by=x=>document.getElementById(x),P=window.AppPlatform,t=window.tr;let ready=false,busy=false,pending=false,price='',message='',timer;
const plugin=()=>window.CdvPurchase,plat=C=>window.cordova?.platformId==='android'?C.Platform.GOOGLE_PLAY:C.Platform.APPLE_APPSTORE;
function refresh(){const n=P.isNative();by('demoWarning').hidden=n;by('resetDemo').hidden=n;by('restore').hidden=!n;by('restore').disabled=busy;by('unlock').disabled=n&&(busy||!ready||P.isFull());if(n)by('unlock').textContent=t(P.isFull()?'Vollversion freigeschaltet.':'Vollversion kaufen');else by('unlock').textContent=t(P.isFull()?'Demo freigeschaltet ✓':'Vollversion simulieren');by('purchasePrice').textContent=price||(n?'…':'3,99 €');by('iapStatus').textContent=t(message|| (n&&!ready?'Store wird geladen …':''));P.refresh()}
function done(){clearTimeout(timer);busy=false;pending=false;P.grant();message='Kauf abgeschlossen.';refresh()}
function cancelled(e){return !!(e&&plugin()?.ErrorCode&&e.code===plugin().ErrorCode.PAYMENT_CANCELLED)}
function fail(e){clearTimeout(timer);busy=false;pending=false;message=cancelled(e)?'':'Der Kauf hat nicht geklappt.';refresh()}
function belongs(tr){return tr&&tr.products&&tr.products.some(x=>x.id===id)}
function init(){const C=plugin();if(!C?.store){message='Der Store ist gerade nicht erreichbar.';refresh();return}const st=C.store,platform=plat(C);try{st.register([{id,type:C.ProductType.NON_CONSUMABLE,platform}]);const when=st.when().productUpdated(p=>{if(p.id!==id)return;price=p.pricing?.price||price;if(p.owned)done();refresh()}).approved(tr=>{if(belongs(tr)&&tr.verify)tr.verify()}).verified(r=>r.finish()).finished(tr=>{if(belongs(tr))done()});if(when?.pending)when.pending(tr=>{if(belongs(tr)){clearTimeout(timer);busy=false;pending=true;message='Kauf ausstehend.';refresh()}});st.error(e=>{if(busy)fail(e);else{message='Der Store ist gerade nicht erreichbar.';refresh()}});Promise.resolve(st.initialize([platform])).then(()=>{ready=true;if(st.owned(id))done();else refresh()}).catch(()=>{message='Der Store ist gerade nicht erreichbar.';refresh()})}catch(e){message='Der Store ist gerade nicht erreichbar.';refresh()}}
function buy(){if(!P.isNative()||busy||P.isFull())return;const C=plugin(),offer=C?.store?.get(id,plat(C))?.getOffer?.();if(!offer){message='Der Store ist gerade nicht erreichbar.';refresh();return}busy=true;message='Kauf wird geprüft …';refresh();Promise.resolve(offer.order()).then(e=>{if(e){fail(e);return}if(busy)timer=setTimeout(()=>{busy=false;pending=true;message='Kauf ausstehend.';refresh()},9000)}).catch(fail)}
function restore(){const C=plugin();if(!P.isNative()||!C?.store||busy)return;busy=true;message='Kauf wird geprüft …';refresh();Promise.resolve(C.store.restorePurchases()).then(e=>{if(e){fail(e);return}busy=false;if(C.store.owned(id))done();else{message='Kein Kauf gefunden.';refresh()}}).catch(fail)}
by('restore').onclick=restore;window.NativeStore={buy,restore,refresh};document.addEventListener('deviceready',()=>{readBackup();refresh();init()},false);refresh();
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
