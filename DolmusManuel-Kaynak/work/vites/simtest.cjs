const A=require('node:assert/strict');
(async()=>{
 const {Trip,stops,curve,yaw,fleet}=await import('./route.js');
 function run(g,n,key={}){for(let i=0;i<Math.round(n*60);i++)g.step(1/60,key)}
 let g=new Trip();
 run(g,2,{gas:true});A.equal(g.s,0);A.equal(g.gear,0);
 A.ok(!g.shift(1));g.toggle();run(g,9);A.equal(g.paid,115);g.toggle();run(g,1);
 g.pedal(true);A.ok(g.shift(1));g.pedal(false);A.equal(g.engine,false);A.equal(g.complaints,1);
 run(g,1,{gas:true});A.equal(g.v,0);g.pedal(true);g.ignition();A.ok(g.engine);
 g.pedal(false,true);run(g,3,{gas:true});A.ok(g.v>4);A.equal(g.gear,1);
 g.pedal(true);A.ok(!g.shift(-1));A.ok(g.shift(2));g.pedal(false,true);
 run(g,4,{gas:true});A.ok(g.kph>26);A.equal(g.gear,2);
 g.pedal(true);run(g,2,{brake:true});A.equal(g.v,0);A.ok(g.shift(-1));g.pedal(false,true);run(g,.8,{gas:true});A.ok(g.v<0);
 g.pedal(true);run(g,2,{brake:true});A.ok(g.shift(0));g.pedal(false);run(g,1,{gas:true});A.equal(g.v,0);
 g=new Trip();g.traffic=[];g.x=curve(0)+2;g.angle+=.04;const saved=g.angle;g.pedal(true);g.shift(1);g.pedal(false,true);run(g,3,{gas:true});A.equal(saved,g.angle);
 run(g,50,{gas:true});const stuckAt=g.s;run(g,2,{gas:true});A.equal(g.s,stuckAt);A.equal(g.v,0);
 run(g,1.8,{gas:true,left:true});A.ok(g.s>stuckAt);
 for(let i=0;i<3;i++){
  let m=new Trip(undefined,i);m.traffic=[];
  for(let n=1;n<=5;n++){
   m.v=([0,0,10,22,34,48][n])/3.6;
   m.pedal(true);A.ok(m.shift(n));m.pedal(false,true);run(m,.38,{gas:true});A.ok(m.engine);A.equal(n,m.gear)
  }
  console.log('pass',m.model.name,m.kph)
 }
 console.log('manual, neutral, shift lock, stall, complaint, ignition, reverse, steering passed')
})()
