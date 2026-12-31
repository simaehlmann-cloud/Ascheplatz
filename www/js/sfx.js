/* One music loop and a separate crowd bus. All buffers are local. */
(function(){'use strict';
let ac=null,on=true,music=true,mode='menu',mix=null,loading=false;
const clips={},voices=new Set();
let pressure=0;
function tension(level){
 pressure=level;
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
  balance();
  for(const [name,data] of Object.entries(window.StreetAudio)){
   const raw=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   ac.decodeAudioData(raw.buffer,buf=>{
    clips[name]=buf;
    if(name==='beat'||name==='crowd')startClip(name,true);
   },()=>console.warn('Missing audio codec',name));
  }
 }catch{}
}
function scene(next){
 if(mode!==next&&next!=='game')for(const s of voices)s.stop();
 if(next==='menu'||next==='result')pressure=0;mode=next;balance();
}
function setMusic(value){
 music=!!value;try{localStorage.setItem('ascheplatz-music',music?'on':'off')}catch{}
 init();balance();
}
function audience(k){
 if(!mix||mode!=='game')return;
 if(k==='miss'||k==='post'){
  const t=ac.currentTime;
  mix.crowd.gain.cancelScheduledValues(t).setTargetAtTime(1.25,t,.09).setTargetAtTime(.62,t+.36,.21).setTargetAtTime(.78,t+1.03,.22);
  if(!voices.size)startClip('clap',false,.27);
 }else if(k==='goal'){
  for(const s of voices)s.stop();
  startClip('goal');
 }else if(k==='final'){
  for(const s of voices)s.stop();
  startClip('clap',false,.8);
 }else if(['glove','catch','triple','turbo','bank','link','post','power','trick','crash','boom','clutch'].includes(k)&&!voices.size){
  const level=k==='triple'?1:k==='trick'?.39:k==='power'?.52:.75;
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
function tone(f1,f2,d,amp,type='sine',delay=0){if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(f2,20),t+d);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(amp,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+d+.02)}function noise(d,a){if(!ac||ac.state!=='running')return;const b=ac.createBuffer(1,Math.floor(ac.sampleRate*d),ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length)**2;const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=b;f.type='lowpass';f.frequency.value=1700;g.gain.value=a;s.connect(f).connect(g).connect(ac.destination);s.start()}function play(k){if(!on)return;init();audience(k);switch(k){
 case'pass':tone(116,51,.079,.13,'triangle');noise(.055,.058);break;
 case'crash':noise(.31,.15);tone(126,36,.26,.16,'triangle');break;
 case'boom':tone(89,31,.46,.17,'triangle');noise(.34,.11);break;
 case'clutch':tone(148,39,.12,.15);noise(.071,.07);break;
 case'wall':noise(.11,.11);tone(162,68,.095,.15);break;case'glove':noise(.11,.23);tone(175,46,.18,.18,'triangle');break;case'catch':noise(.11,.11);tone(84,39,.11,.14);break;case'slide':noise(.32,.08);tone(133,40,.25,.044,'triangle');break;case'shot':tone(140,46,.13,.22,'triangle');noise(.13,.16);break;case'turbo':noise(.20,.29);tone(165,32,.31,.26,'triangle');tone(750,95,.24,.085,'sawtooth',.045);break;case'power':tone(100,480,.18,.13,'sawtooth');tone(90,35,.29,.21,'triangle',.12);noise(.2,.2);break;case'post':tone(710,290,.14,.12,'triangle');noise(.08,.07);break;case'goal':if(!clips.goal)noise(.65,.09);break;case'lift':noise(.12,.07);tone(165,380,.16,.06);break;case'link':case'triple':noise(.085,.12);tone(285,k==='triple'?960:690,.18,.085,'triangle');break;case'trick':tone(280,510,.12,.07,'triangle');break;case'tackle':noise(.12,.15);tone(90,38,.10,.12);break;case'final':blast(.2,0);blast(.2,.33);blast(.95,.66);break;case'whistle':blast(.24,0);break}}function set(v){on=!!v;try{localStorage.setItem('ascheplatz-sound',on?'on':'off')}catch{}if(on)init();balance()}window.SFX={play,init,set,scene,setMusic,tension,get music(){return music},get loaded(){return Object.keys(clips).length},get enabled(){return on}}})();
