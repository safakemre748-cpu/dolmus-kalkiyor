const assert=require('node:assert/strict');
module.exports=async(p,shot)=>{
 await p.locator('#play').click();
 await p.keyboard.press('k');assert.equal(await p.evaluate(()=>test.g.assist),false);await p.keyboard.press('k');
 await p.keyboard.press('c');assert.equal(await p.evaluate(()=>test.view),1);
 await p.keyboard.press('c');
 await p.keyboard.press('Escape');assert.equal(await p.locator('#veil').isVisible(),true);await p.keyboard.press('Escape');
 await p.keyboard.press('e');await p.waitForTimeout(100);
 let state=await p.evaluate(()=>{test.freeze();test.advance(9);return [test.g.money,test.g.stage,test.g.ride.length,test.g.paid]});
 assert.deepEqual(state.slice(1),['ready',5,115]);
 let step=async()=>await p.evaluate(()=>{
   let g=test.g;
   if(g.stage==='ready'){g.toggle();test.advance(.77)}
   for(let i=0;g.running&&i<1200;i++){
    if(g.parked&&g.stage==='drive'){g.toggle();test.advance(1.04);test.render(.07);return [g.idx,!!g.hail,g.stage,g.ride.length,g.t]}
    let sig=g.signal,d=Math.min(g.dist,sig&&sig.c!==2&&sig.d>=0?sig.d:999);
    let brake=d<=g.v*g.v/10+g.v*.1+1.89;
    test.key({gas:!brake&&g.kph<42,brake});test.advance(.076);
   }
   if(!g.running)test.end();return [g.idx,!!g.hail,g.running,g.ride.length,g.t,g.extra,g.served,g.delivered,g.missed]
 });
 let state2=[],h=0;
 for(let i=0;i<=10;i++){
   state2=await step();console.log('stop',state2.join(' '));
   if(state2[2]===false)break;
   if(state2[1]&&++h===1)await shot('hail',90);
   if(state2[0]===3&&!state2[1])await shot('midway',120);
   assert.equal(state2[2],'board');await p.evaluate(()=>{test.advance(28);test.render(.016)})
 }
 assert.equal(state2[2],false);assert.equal(state2[6],state2[7]);assert.equal(state2[8],0);await shot('summary',100);
 await p.locator('#actions button').first().click();await p.keyboard.press('r');await p.keyboard.down('w');await p.waitForTimeout(550);await p.keyboard.up('w');assert.ok(await p.evaluate(()=>test.g.v<0));console.log('reverse passed')
}
