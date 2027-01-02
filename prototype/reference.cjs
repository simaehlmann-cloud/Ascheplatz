'use strict';
// Export the same unopposed kick on each playing surface at 60 Hz.
// Use the game's integration and drag functions, not a second JS model.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../www/js/app.js'),'utf8');
const fields=src.match(/^const FIELDS=.*$/m)[0];
const flight=src.slice(src.indexOf('function integrateFlight('),src.indexOf('function ballStep('));
const cfg={};
const tick=vm.runInNewContext(fields+'\n'+flight+'\n(b) => {const f=FIELDS[g.cfg.field];integrateFlight(b,f,1/60);slowBall(b,f,1/60)}',
 {g:{cfg},hypot:Math.hypot,sin:Math.sin,cos:Math.cos,exp:Math.exp,atan2:Math.atan2,pow:Math.pow});
const cases=[];
for(const field of ['cage','grass','ash','hall'])for(const weather of (field==='hall'?['clear']:['clear','rain'])){
 Object.assign(cfg,{weather,field});
 const spin=field==='cage'&&weather==='clear'?0:weather==='rain'?-1.05:.86;
 const b={x:500,y:309,z:0,vx:620,vy:50,vz:94,spin};
 const samples=[];
 for(let i=0;i<60;i++){
  tick(b);
  samples.push([b.x,b.y,b.z].map(x=>Number(x.toFixed(5))));
 }
 cases.push({field,weather,spin,samples});
}
const file=path.join(__dirname,'godot/trajectory.json');
if(process.argv.includes('--write'))fs.writeFileSync(file,JSON.stringify(cases,null,0)+'\n');
assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),cases);
console.log('Production physics verified:',cases.length,'shots,',cases.length*60,'position samples');
