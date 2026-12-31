/* Short vibration pulses. Native plugin in the app, Vibration API in the browser. */
(function(){'use strict';
let on=true,last=0;
try{on=localStorage.getItem('ascheplatz-vibration')!=='off'}catch{}
const pulses={light:10,medium:20,heavy:35,success:[25,50,45]};
const native=()=>window.AscheHaptics;
function play(kind){
 if(!on||!pulses[kind]||document.hidden)return;
 const now=performance.now();
 if(kind!=='success'&&now-last<70)return;
 last=now;
 try{if(native())native().play(kind);else if(navigator.userActivation?.hasBeenActive!==false)navigator.vibrate?.(pulses[kind])}catch{}
}
function set(value){
 on=!!value;try{localStorage.setItem('ascheplatz-vibration',on?'on':'off')}catch{}
 if(on){last=0;play('medium')}
}
window.Haptics={play,set,get enabled(){return on},get available(){return !!native()||typeof navigator.vibrate==='function'}};
})();
