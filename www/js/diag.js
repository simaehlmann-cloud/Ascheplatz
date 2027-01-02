/* Test report for the beta. Everything stays on the device until the player
   copies or shares the text. Nothing is ever sent by the app itself. */
(function(){'use strict';
const KEY='ascheplatz-bericht',by=id=>document.getElementById(id);
let data={errors:[],runs:[],open:null,lost:0};
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.errors)&&Array.isArray(d.runs))data={errors:d.errors.slice(0,12),runs:d.runs.slice(0,8),open:d.open||null,lost:Number(d.lost)||0}}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}};
// A match that was still open in the foreground ended with the app itself.
if(data.open){if(!data.open.away){data.lost++;data.runs.unshift({...data.open,lost:true});data.runs.length=Math.min(8,data.runs.length)}data.open=null;keep()}
const clean=s=>String(s??'').replace(/(file|https?|app|ionic):\/\/\S*\//g,'').slice(0,300);
function note(msg,where){
 const text=clean(msg),src=clean(where),old=data.errors.find(e=>e.text===text&&e.src===src);
 if(old){old.n++;old.at=Date.now();if(old.n>50)return}else data.errors.unshift({text,src,n:1,at:Date.now()});
 data.errors.length=Math.min(12,data.errors.length);keep();
}
window.addEventListener('error',e=>{if(e.message)note(e.message,(e.filename||'')+':'+(e.lineno||0))});
window.addEventListener('unhandledrejection',e=>note(e.reason?.message||e.reason,'Promise'));
let run=null;
function begin(label,opened){run={label,at:Date.now(),t:opened??performance.now(),n:0,sum:0,slow:0,bad:0,hang:0,max:0,skip:30};data.open={label,at:run.at};keep()}
// Frame times of the running match. Pauses and app switches do not count.
function frame(ms){
 const r=run;if(!r||!(ms>0))return;
 if(r.start==null)r.start=Math.round(performance.now()-r.t);
 if(!document.hidden&&ms<8000){if(ms>120)r.hang++;r.max=Math.max(r.max,Math.round(ms))}
 if(ms>1000)return;
 if(r.skip){r.skip--;return}
 r.n++;r.sum+=ms;if(ms>25)r.slow++;if(ms>50)r.bad++;
}
function end(){
 const r=run;run=null;data.open=null;
 if(r&&r.n>=120){
  const v=window.Arena3D;
  data.runs.unshift({label:r.label,at:r.at,fps:Math.round(1000*r.n/r.sum),slow:Math.round(100*r.slow/r.n),bad:Math.round(1000*r.bad/r.n)/10,hang:r.hang,max:r.max,start:r.start,quality:v?.quality||'2D',level:v?.level||0});
  data.runs.length=Math.min(8,data.runs.length);
 }
 keep();
}
const away=v=>{if(data.open){data.open.away=v;keep()}};
document.addEventListener('visibilitychange',()=>away(document.hidden));
document.addEventListener('pause',()=>away(true),false);document.addEventListener('resume',()=>away(false),false);
let boot=0;window.addEventListener('load',()=>{boot=Math.round(window.performance?.now?.()||0)});
function gpu(){
 try{const gl=document.createElement('canvas').getContext('webgl'),x=gl.getExtension('WEBGL_debug_renderer_info');
  const name=String(gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER));gl.getExtension('WEBGL_lose_context')?.loseContext();return name}catch{return '?'}
}
function report(){
 const two=n=>String(n).padStart(2,'0'),when=t=>{const d=new Date(t);return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())+' '+two(d.getHours())+':'+two(d.getMinutes())},s=window.screen||{};
 return ['Ascheplatz '+(document.querySelector('.footer')?.textContent.match(/\d+\.\d+\.\d+/)?.[0]||'?')+' · '+(window.cordova?.platformId||'browser'),
  navigator.userAgent,'Display '+s.width+'x'+s.height+' @'+(window.devicePixelRatio||1)+' · Fenster '+innerWidth+'x'+innerHeight+' · Zoom '+(Math.round(100*(window.visualViewport?.scale||1))/100)+' · Ton '+(window.SFX?.state||'?')+' · Kerne '+(navigator.hardwareConcurrency||'?'),
  'GPU '+gpu(),'Start '+boot+' ms · Grafik '+(window.Arena3D?.quality||'2D')+' · Abbrüche '+data.lost,...(window.Online?.session&&(window.Online.session.signed||window.Online.session.trouble)?['Game Center '+(window.Online.session.signed?'angemeldet':'nicht angemeldet')+(window.Online.session.barred?' · durch Bildschirmzeit gesperrt':'')+[window.Online.session.probe,window.Online.session.trouble].filter(Boolean).map(t=>' · '+t).join('')]:[]),'',
  'Partien (Bilder/s, Anteil über 25 ms, über 50 ms):',
  ...(data.runs.length?data.runs.map(r=>when(r.at)+' '+r.label+' · '+(r.lost?'App unerwartet beendet':r.fps+' · '+r.slow+'% · '+r.bad+'% · '+r.quality+'/'+r.level+(r.max?' · Hänger '+r.hang+', längster '+r.max+' ms · Laden '+r.start+' ms':''))):['noch keine']),'',
  'Fehler:',...(data.errors.length?data.errors.map(e=>when(e.at)+' '+e.n+'x '+e.text+' ('+e.src+')'):['keine'])].join('\n');
}
window.Diag={begin,frame,end,note,report};
const area=by('diagText');
if(area){
 const say=t=>{by('diagNote').textContent=window.tr(t)};
 by('diagOpen').onclick=()=>{const p=by('diagPanel');p.hidden=!p.hidden;if(!p.hidden){area.value=report();by('diagShare').hidden=!navigator.share;say('Der Bericht bleibt auf deinem Gerät, bis du ihn weitergibst.')}};
 by('diagCopy').onclick=async()=>{
  try{await navigator.clipboard.writeText(area.value)}catch{area.focus();area.select();try{if(!document.execCommand('copy'))throw 0}catch{say('Bitte den Text markieren und kopieren.');return}}
  say('Kopiert.');
 };
 by('diagShare').onclick=()=>navigator.share({title:'Ascheplatz',text:area.value}).catch(()=>{});
}
})();
