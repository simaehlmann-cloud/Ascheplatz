/* One music loop, a crowd bus and short takes of real recordings. All buffers
   are local. While a take is missing, a synthesized sound stands in for it. */
(function(){'use strict';
let ac=null,on=true,music=true,mode='menu',mix=null,loading=false;
const clips={},takes={},voices=new Set(),last={};
let pressure=0;
function tension(level){
 pressure=level;rally();
 if(!mix||mode!=='game'||!on||document.hidden)return;
 const t=ac.currentTime;
 mix.crowd.gain.cancelScheduledValues(t).setTargetAtTime([.73,.91,1.14][level],t,level===2?.14:.43);
}
try{on=localStorage.getItem('ascheplatz-sound')!=='off';music=localStorage.getItem('ascheplatz-music')!=='off'}catch{}
function balance(){
 if(!mix)return;
 const active=on&&!document.hidden,playing=mode==='game';
 const set=(bus,value)=>bus.gain.cancelScheduledValues(ac.currentTime).setTargetAtTime(value,ac.currentTime,.065);
 // Silence menu music at kick-off, including goal replays and pauses.
 if(active&&music&&mode==='menu')set(mix.beat,.51);
 else mix.beat.gain.cancelScheduledValues(ac.currentTime).setValueAtTime(0,ac.currentTime);
 set(mix.crowd,active&&playing?[.73,.91,1.14][pressure]:0);
 set(mix.fx,active&&playing?1:0);
}
function startClip(name,loop=false,volume=1){
 const buffer=clips[name];if(!buffer)return;
 const src=ac.createBufferSource(),gain=ac.createGain();
 src.buffer=buffer;src.loop=loop;gain.gain.value=volume;
 src.connect(gain);gain.connect(mix[name]||mix.fx);
 if(!loop){voices.add(src);src.onended=()=>{voices.delete(src);src.disconnect();gain.disconnect()}}
 src.start();
}
function init(){
 if(!on)return;
 try{
  ac=ac||new(window.AudioContext||window.webkitAudioContext)();
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  if(loading||!window.StreetAudio)return;
  loading=true;mix={};
  for(const name of ['beat','crowd','fx']){
   const bus=mix[name]=ac.createGain();bus.gain.value=0;bus.connect(ac.destination);
  }
  // Many players at once must not distort a small phone speaker.
  const limit=ac.createDynamicsCompressor?.();
  if(limit){
   limit.threshold.value=-9;limit.ratio.value=6;limit.attack.value=.002;limit.release.value=.16;
   limit.connect(ac.destination);mix.fx.disconnect();mix.fx.connect(limit);
  }
  balance();
  for(const [name,data] of Object.entries(window.StreetAudio)){
   const raw=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   ac.decodeAudioData(raw.buffer,buf=>{
    clips[name]=buf;
    if(name==='beat'||name==='crowd')startClip(name,true);
   },()=>console.warn('Missing audio codec',name));
  }
  for(const [name,list] of Object.entries(window.StreetSamples||{}))list.forEach(data=>{
   const raw=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   ac.decodeAudioData(raw.buffer,buffer=>(takes[name]||(takes[name]=[])).push({buffer,at:onset(buffer)}),()=>{});
  });
 }catch{}
}
// MP3 starts with some silence, and how much depends on the decoder.
function onset(buffer){
 const x=buffer.getChannelData(0);let top=0;
 for(let i=0;i<x.length;i++)top=Math.max(top,Math.abs(x[i]));
 let i=0;while(i<x.length&&Math.abs(x[i])<top*.07)i++;
 return Math.max(0,i/buffer.sampleRate-.002);
}
// One of several recordings, never the same twice in a row, slightly varied
// in pitch. bus 'fx' by default; pan follows the ball on the screen.
function take(name,volume=1,{pan=0,rate=1,vary=.05,dull=0,delay=0,voice=false}={}){
 const list=takes[name];
 if(!list?.length||!mix||ac.state!=='running')return false;
 let i=Math.floor(Math.random()*list.length);if(list.length>1&&i===last[name])i=(i+1)%list.length;last[name]=i;
 const src=ac.createBufferSource(),gain=ac.createGain();let end=gain;
 src.buffer=list[i].buffer;src.playbackRate.value=rate*(1+(Math.random()*2-1)*vary);gain.gain.value=volume;src.connect(gain);
 if(dull){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=dull;end.connect(f);end=f}
 if(pan&&ac.createStereoPanner){const s=ac.createStereoPanner();s.pan.value=Math.max(-.7,Math.min(.7,pan));end.connect(s);end=s}
 end.connect(mix.fx);
 if(voice)voices.add(src);
 src.onended=()=>{voices.delete(src);src.disconnect();gain.disconnect();end.disconnect()};
 src.start(ac.currentTime+delay,list[i].at);return true;
}
// The crowd answers once, then needs a breath.
let calmUntil=0;
function react(name,volume,rest=1.3,delay=0){
 if(!ac||ac.currentTime<calmUntil||!take(name,volume,{vary:.04,voice:true,delay}))return false;
 calmUntil=ac.currentTime+rest;return true;
}
// A close match gets the boards clapping along. Called with every new mood.
let nextClap=0;
function rally(){
 if(!mix||mode!=='game'||ac.currentTime<nextClap)return;
 if(react('klatschen',pressure?.34:.17,2.6))nextClap=ac.currentTime+(pressure?8:21)+Math.random()*6;
}
const surfaces={ash:{step:1},cage:{step:.55,dull:2600},grass:{step:.4,dull:1100},hall:{step:.34,dull:1500}};
// Called when a boot really touches the ground in the picture.
function step(field,pace,pan,own){
 if(!on||mode!=='game')return;
 const s=surfaces[field]||surfaces.ash,v=(own?.20:.07)*s.step*Math.min(1.2,pace)**1.5;
 if(v>.012)take('step',v,{pan,dull:s.dull,rate:own?1:.93,vary:.1});
}
function skid(field,pan,own){
 if(!on||mode!=='game'||!ac||ac.currentTime-(last.skid||0)<.35)return;
 last.skid=ac.currentTime;
 if(field==='hall')take('squeak',own?.30:.15,{pan,vary:.12});
 else take('slide',own?.24:.10,{pan,rate:1.35,dull:field==='grass'?1300:0});
}
function touch(pace,pan){if(on&&mode==='game')take('tap',.15+.17*Math.min(1.2,pace),{pan,vary:.09})}
function bounce(force,pan){if(on&&mode==='game')take('bounce',Math.min(.6,force),{pan,vary:.08})}
// Shouts stay rare, otherwise they wear out quickly.
function shout(kind,pan,chance=1){
 if(!on||mode!=='game'||!ac)return;
 const gap={hey:6.5,effort:1.1,hurt:1.6}[kind];
 if(ac.currentTime-(last['shout'+kind]??-99)<gap||Math.random()>chance)return;
 if(take(kind,{hey:.20,effort:.26,hurt:.27}[kind],{pan,vary:.09}))last['shout'+kind]=ac.currentTime;
}
function scene(next){
 if(mode!==next&&next!=='game')for(const s of voices)s.stop();
 if(next==='menu'||next==='result')pressure=0;mode=next;balance();
}
function setMusic(value){
 music=!!value;try{localStorage.setItem('ascheplatz-music',music?'on':'off')}catch{}
 init();balance();
}
function audience(k,team){
 if(!mix||mode!=='game')return;
 if(k==='miss'||k==='post'){
  const t=ac.currentTime;
  mix.crowd.gain.cancelScheduledValues(t).setTargetAtTime(1.25,t,.09).setTargetAtTime(.62,t+.36,.21).setTargetAtTime(.78,t+1.03,.22);
  if(!react('ooh',.55,2)&&!voices.size)startClip('clap',false,.27);
 }else if(k==='goal'){
  for(const s of voices)s.stop();
  calmUntil=0;
  if(team===1){
   // Goal for the visitors: the home side groans, a few boo later on.
   startClip('goal',false,.30);react('sigh',.62,2.2);take('boo',.20,{delay:1.5,voice:true});
  }else{startClip('goal');react('jubel',.62,2.4)}
 }else if(k==='final'){
  for(const s of voices)s.stop();
  startClip('clap',false,.8);calmUntil=0;react('jubel',.42,2,.9);
 }else if(['glove','catch','triple','turbo','bank','link','post','power','trick','crash','boom','clutch'].includes(k)&&!voices.size){
  const level=k==='triple'?1:k==='trick'?.39:k==='power'?.52:.75;
  if((k==='glove'||k==='triple'||k==='crash')&&react('ooh',k==='triple'?.5:.38,2.4))return;
  startClip('clap',false,level);
 }
}
document.addEventListener('visibilitychange',()=>{
 if(!ac)return;
 if(document.hidden)ac.suspend().catch(()=>{});else if(on)ac.resume().catch(()=>{});
 balance();
});
window.addEventListener('pointerdown',init,{once:true});
window.addEventListener('keydown',init,{once:true});
// A referee's whistle: two close high notes, the pea makes them flutter.
function blast(d,delay){
 if(!ac||ac.state!=='running')return;
 const t=ac.currentTime+delay,v=ac.createGain(),pea=ac.createOscillator(),depth=ac.createGain(),shake=ac.createGain();
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.2,t+.018);v.gain.setValueAtTime(.2,t+d*.82);v.gain.exponentialRampToValueAtTime(.0001,t+d);
 pea.type='triangle';pea.frequency.value=34;depth.gain.value=115;shake.gain.value=.07;pea.connect(depth);pea.connect(shake).connect(v.gain);
 for(const [f,a] of [[2480,.6],[2790,.5]]){
  const o=ac.createOscillator(),k=ac.createGain();o.type='triangle';k.gain.value=a;
  o.frequency.setValueAtTime(f*.9,t);o.frequency.exponentialRampToValueAtTime(f,t+.03);depth.connect(o.frequency);
  o.connect(k).connect(v);o.start(t);o.stop(t+d+.02);
 }
 v.connect(ac.destination);pea.start(t);pea.stop(t+d+.02);
}
function tone(f1,f2,d,amp,type='sine',delay=0){if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(f2,20),t+d);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(amp,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+d+.02)}function noise(d,a){if(!ac||ac.state!=='running')return;const b=ac.createBuffer(1,Math.floor(ac.sampleRate*d),ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length)**2;const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=b;f.type='lowpass';f.frequency.value=1700;g.gain.value=a;s.connect(f).connect(g).connect(ac.destination);s.start()}
// Real takes first. Each returns false until its recordings are decoded.
const real={
 pass:o=>take('tap',.62,o),
 shot:o=>take('kick',.80,o)&&(shoutNear('effort',o,.3),true),
 turbo:o=>take('kick',.95,{...o,rate:.94})&&take('thump',.55,o)&&(shoutNear('effort',o,.8),true),
 power:o=>take('kick',1,{...o,rate:.90})&&take('thump',.80,{...o,rate:.92})&&(shoutNear('effort',o,1),true),
 boom:o=>take('thump',1,{...o,rate:.8}),
 tackle:o=>take('tap',.5,{...o,rate:.8})&&(shoutNear('effort',o,.35),true),
 crash:o=>take('slide',.5,o)&&take('tap',.55,{...o,rate:.7})&&(shoutNear('hurt',o,1),true),
 slide:o=>take('slide',.62,{...o,dull:o.field==='grass'?1500:0}),
 glove:o=>take('tap',.9,{...o,rate:.78})&&take('bounce',.45,{...o,rate:1.2}),
 catch:o=>take('tap',.62,{...o,rate:.72}),
 wall:o=>o.field==='hall'?take('thump',.42,{...o,rate:1.25}):take('fence',.46,o),
 post:o=>take('frame',.62,{...o,vary:.03}),
 goal:o=>take('net',.72,o),
 lift:o=>take('tap',.34,{...o,rate:1.15}),
 whistle:()=>take('pfiff',.34,{vary:.015}),
 final:()=>take('pfiff',.34,{vary:0,rate:1.04})&&take('pfiff',.34,{vary:0,rate:1.04,delay:.42})&&take('pfiff',.38,{vary:0,rate:.78,delay:.86})
};
const shoutNear=(kind,o,chance)=>shout(kind,o.pan,chance);
function play(k,place={}){
 if(!on)return;init();audience(k,place.team);
 if(mode==='game'&&real[k]?.({pan:place.pan||0,field:place.field}))return;
 switch(k){
 case'pass':tone(116,51,.079,.13,'triangle');noise(.055,.058);break;
 case'crash':noise(.31,.15);tone(126,36,.26,.16,'triangle');break;
 case'boom':tone(89,31,.46,.17,'triangle');noise(.34,.11);break;
 case'clutch':tone(148,39,.12,.15);noise(.071,.07);break;
 case'wall':noise(.11,.11);tone(162,68,.095,.15);break;case'glove':noise(.11,.23);tone(175,46,.18,.18,'triangle');break;case'catch':noise(.11,.11);tone(84,39,.11,.14);break;case'slide':noise(.32,.08);tone(133,40,.25,.044,'triangle');break;case'shot':tone(140,46,.13,.22,'triangle');noise(.13,.16);break;case'turbo':noise(.20,.29);tone(165,32,.31,.26,'triangle');tone(750,95,.24,.085,'sawtooth',.045);break;case'power':tone(100,480,.18,.13,'sawtooth');tone(90,35,.29,.21,'triangle',.12);noise(.2,.2);break;case'post':tone(710,290,.14,.12,'triangle');noise(.08,.07);break;case'goal':if(!clips.goal)noise(.65,.09);break;case'lift':noise(.12,.07);tone(165,380,.16,.06);break;case'link':case'triple':noise(.085,.12);tone(285,k==='triple'?960:690,.18,.085,'triangle');break;case'trick':tone(280,510,.12,.07,'triangle');break;case'tackle':noise(.12,.15);tone(90,38,.10,.12);break;case'final':blast(.2,0);blast(.2,.33);blast(.95,.66);break;case'whistle':blast(.24,0);break}
}
function set(v){on=!!v;try{localStorage.setItem('ascheplatz-sound',on?'on':'off')}catch{}if(on)init();balance()}window.SFX={play,step,skid,touch,bounce,shout,rally,get takes(){return Object.values(takes).reduce((n,l)=>n+l.length,0)},init,set,scene,setMusic,tension,get music(){return music},get loaded(){return Object.keys(clips).length},get enabled(){return on}}})();
