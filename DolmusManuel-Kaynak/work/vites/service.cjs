// Offline acceptance test. Follow the road with discrete key commands.
const assert=require('node:assert/strict');
(async()=>{
 const {Trip,curve,yaw,clamp}=await import('./route.js');
 for(let type=0;type<3;type++){
 const g=new Trip(()=>{},type);
 for(let i=0;i<31000&&g.running;i++){
  if((g.parked&&g.stage==='drive')||g.stage==='ready'){
    g.pedal(true);g.shift(0);g.toggle()
  }
  let sig=g.signal, stop=Math.min(g.dist,sig&&sig.c!==2&&sig.d>=0?sig.d:500);
  let brake=stop<=g.v*g.v/9+g.v*.13+1.8;
  if(!g.engine){g.pedal(true);g.shift(0);g.ignition()}
  let gear=g.kph<15?1:g.kph<27?2:3;
  if(g.stage==='drive'){
   if(brake&&g.kph<11)g.pedal(true);
   else if(!brake&&(g.gear!==gear||g.clutch)){g.pedal(true);g.shift(gear);g.pedal(false,true)}
  }
  let target=Math.atan((curve(g.s+6)+4.09-g.x)/6),err=target-g.angle-.026*g.wheel;
  g.step(1/60,{gas:!brake&&g.kph<42,brake,left:err<-.009,right:err>.009});
 }
 console.log(g.model.name,Math.round(g.t),g.running,g.idx,Math.round(g.s),g.offset.toFixed(2),g.paid,g.served,g.delivered,g.missed,g.stalls);
 assert.equal(g.running,false);assert.equal(g.ride.length,0);assert.equal(g.delivered,g.served);assert.equal(g.missed,0);
 }
})()
