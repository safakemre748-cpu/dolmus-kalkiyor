const assert=require('node:assert/strict');
module.exports=async(p,shot)=>{
 const wait=ms=>p.waitForTimeout(ms),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k),tap=k=>p.keyboard.press(k);
 const status=async()=>await p.evaluate(()=>[test.g.gear,test.g.engine,test.g.clutch,test.g.kph,test.g.ride.length,test.g.complaints,test.g.s]);
 await p.locator('#play').click();await shot('garage',360);await p.locator('#map').click();await shot('map',220);await p.locator('#depart').click();await p.mouse.move(520,280);
 await shot('seat',440);await tap('e');await wait(450);await p.evaluate(()=>test.advance(7));await tap('e');await wait(850);
 await p.mouse.move(541,346);await p.mouse.down({button:'right'});await p.mouse.move(1160,389,{steps:7});await shot('riders',360);
 await p.mouse.move(817,527,{steps:4});await shot('console',250);await p.mouse.up({button:'right'});await wait(530);
 await down('w');await wait(600);await up('w');assert.equal((await status())[6],0);
 await tap('1');assert.equal((await status())[0],0);
 await down('Shift');await p.locator('[data-gear="1"]').click();await up('Shift');await shot('stopped',300);
 const stopped=await status();console.log('stall',stopped);assert.equal(stopped[1],false);assert.equal(stopped[5],1);
 await down('Shift');await tap('t');await down('w');await wait(250);await up('Shift');await wait(1630);console.log('start',await status());
 await down('Shift');await tap('2');await up('Shift');await wait(650);
 await down('a');await shot('turn',248);await up('a');await up('w');console.log('drive',await status());await down('Shift');await down('s');await wait(2050);
 await p.locator('[data-gear="-1"]').click();await up('s');await down('w');await up('Shift');await wait(750);await up('w');
 assert.ok(await p.evaluate(()=>test.g.v<0));await tap('Escape');await shot('pause',120);
}
