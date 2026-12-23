const assert=require('node:assert/strict');
(async()=>{
 const {Trip,curve,stops,yaw}=await import('./route.js');
 const g=new Trip();
 const tick=(k={},n=1)=>{for(let i=0;i<n;i++)g.step(1/60,k)};
 g.toggle();assert.equal(g.stage,'open');tick({gas:true},520);assert.equal(g.s,0);assert.equal(g.ride.length,5);assert.equal(g.paid,115);
 g.toggle();tick({},60);assert.equal(g.idx,1);
 let stopped=false;
 for(let i=0;g.running&&i<26000;i++){
  if(g.parked&&g.stage==='drive'||g.stage==='ready'){
   console.log('stop',g.idx,g.stage,g.ride.length,g.dist.toFixed(2),g.s.toFixed(1),g.score,g.offset.toFixed(2),g.t.toFixed(1),g.paid);g.toggle()
  }
  let signal=g.signal,s=signal&&signal.c===0&&signal.d>=0?signal.d:1e4;
  let target=Math.min(g.dist,s);
  let brake=target<=g.v*g.v/10+g.v*.099+1.9;
  tick({gas:!brake&&g.kph<44,brake})
  if(i%1800===0)console.log('progress',g.s.toFixed(1),g.offset.toFixed(2),g.dist.toFixed(2),g.kph,g.warning);
  if(g.dist< -6&&g.stage==='drive')break
 }
 assert.equal(g.running,false);
 assert.equal(g.ride.length,0);assert.equal(g.missed,0);assert.equal(g.delivered,g.served);assert.equal(g.impacts,0);
 console.log('passed',g.score,g.red,g.impacts,g.served,g.t);
})()
