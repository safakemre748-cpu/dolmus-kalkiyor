const assert=require('node:assert/strict');
module.exports=async(p,shot)=>{
 const click=s=>p.locator('#'+s).click({timeout:6000}),tap=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k);
 await click('play');await click('map');await click('garage');
 await p.locator('#cars button').nth(1).click();await shot('blueVan',240);
 await click('depart');await p.mouse.move(550,410);await tap('e');
 await p.waitForFunction(()=>document.getElementById('tip').innerText.includes('kapat'));await tap('e');await p.waitForTimeout(960);
 await p.mouse.move(510,300);await p.mouse.down({button:'right'});
 await p.mouse.move(1130,344,{steps:7});await shot('inside',290);
 await p.mouse.move(755,480,{steps:4});await shot('gearbox',220);
 await p.mouse.up({button:'right'});await p.waitForTimeout(590);
 await down('Shift');
 const box=n=>p.locator('[data-gear="'+n+'"]').boundingBox();
 let a=await box(0),b=await box(1);
 await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});await p.mouse.up();
 await p.waitForTimeout(220);
 assert.equal(await p.locator('#current').textContent(),'1');await down('w');await up('Shift');await p.waitForTimeout(2000);
 await down('Shift');await tap('2');await up('Shift');await p.mouse.move(680,450);await p.waitForTimeout(630);await down('a');await shot('playing',180);await up('a');await up('w');
 await down('h');await p.waitForTimeout(205);await up('h');await tap('c');await shot('outside',400);
 assert.equal(await p.locator('#current').textContent(),'2');assert.ok(+await p.locator('#velocity').textContent()>8);
 console.log('PASS',await p.locator('#count').textContent(),await p.locator('#velocity').textContent());
}
