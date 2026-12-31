'use strict';
// Export a fixed, unobstructed shot from the production integrator.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../www/js/app.js'),'utf8');
const fields=src.match(/^const FIELDS=.*$/m)[0];
const flight=src.slice(src.indexOf('function integrateFlight('),src.indexOf('function ballStep('));
const tick=vm.runInNewContext(fields+'\n'+flight+'\n(b) => {integrateFlight(b,FIELDS.cage,1/60);slowBall(b,FIELDS.cage,1/60)}',
 {g:{cfg:{weather:'clear'}},hypot:Math.hypot});
const b={x:500,y:309,z:0,vx:620,vy:50,vz:94,spin:0};
const samples=[];
for(let i=0;i<60;i++){
 tick(b);
 samples.push([b.x,b.y,b.z].map(x=>Number(x.toFixed(5))));
}
const file=path.join(__dirname,'godot/trajectory.json');
if(process.argv.includes('--write'))fs.writeFileSync(file,JSON.stringify(samples)+'\n');
assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),samples);
console.log('Reference verified:',samples.length,'frames, last position',samples.at(-1));
