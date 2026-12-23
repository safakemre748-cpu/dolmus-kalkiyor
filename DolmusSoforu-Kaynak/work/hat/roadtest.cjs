const assert=require('node:assert/strict');
module.exports=async(p,shot)=>{
 await p.locator('#play').click();await shot('intro',600);await p.keyboard.press('e');
 await p.waitForFunction(()=>document.getElementById('count').innerText.startsWith('2 '));
 await shot('pickup',105);
 await p.waitForFunction(()=>document.getElementById('tip').innerText.includes('kapat'));
 assert.equal(await p.locator('#money').innerText(),'115 ₺');
 await p.keyboard.press('e');await p.keyboard.down('w');
 await p.waitForFunction(()=>Number(document.getElementById('km').innerText)>23);await shot('drive',210);await shot('driveb',840);
 await p.keyboard.up('w');await p.keyboard.down('s');await p.waitForFunction(()=>document.getElementById('km').innerText==='0');
 await p.keyboard.up('s');await p.keyboard.press('c');await shot('follow',310);
 console.log(await p.locator('#count').innerText(),await p.locator('#money').innerText(),await p.locator('#dist').innerText());
}
