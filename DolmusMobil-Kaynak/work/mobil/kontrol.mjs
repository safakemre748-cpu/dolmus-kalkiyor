import {Trip} from './route.js';
import assert from 'node:assert/strict';
for(let choice=0;choice<3;choice++){
 const g=new Trip(()=>{},choice);
 const key={clutch:0,gas:0,brake:0,steer:0};
 const advance=(sec,patch={})=>{Object.assign(key,patch);for(let i=0;i<sec*60;i++)g.step(1/60,key)};
 advance(4);assert.equal(g.v,0);
 assert.equal(g.shift(1),false);assert.equal(g.gear,0);
 g.toggle();advance(10);assert.equal(g.stage,'ready');assert(g.ride.length>0);
 g.toggle();advance(1);assert.equal(g.stage,'drive');
 advance(.25,{clutch:.73});assert.equal(g.grasp,false);advance(.25,{clutch:.82});assert(g.grasp);
 for(const n of [1,2,3,4,5,0,-1,1]){assert(g.shift(n));assert.equal(g.gear,n)}
 assert.equal(g.grasp,false);advance(.35,{gas:1});assert.equal(g.v,0);
 g.parking();advance(.3,{gas:0});advance(.18,{clutch:0});assert.equal(g.engine,false);assert.equal(g.complaints,1);
 g.ignition();assert(!g.engine);
 advance(.2,{clutch:1});g.ignition();assert(g.engine);advance(.32,{gas:.75});
 assert.equal(g.v,0);advance(.3,{clutch:.46});assert(g.v>0);
 advance(1.42,{clutch:0,gas:1});assert(g.kph>=8);
 advance(.2,{clutch:.94,gas:0});assert(g.shift(2));
 advance(.85,{clutch:0,gas:.87});assert(g.engine&&g.v>0);
 advance(.23,{clutch:.96,gas:0});assert.equal(g.shift(-1),false);
 advance(3,{brake:1});assert.equal(g.v,0);assert(g.engine);
 assert(g.shift(-1));advance(.7,{clutch:0,brake:0,gas:.57});assert(g.v<0);
 console.log(g.model.name,'PASS',g.ride.length,'passengers,',g.complaints,'complaint');
}
