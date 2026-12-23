const {chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking','--disable-extensions']});
try{
 const w=+process.argv[2]||852,h=+process.argv[3]||393,dpr=+process.argv[4]||1,prod=!!process.argv[5];
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:dpr,isMobile:true,hasTouch:true});
 p.setDefaultTimeout(12000);const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200),e.stack?.slice(0,200))});
 await p.goto(pathToFileURL(require('path').resolve(process.argv[5]||'test.html')).href);
 if(process.env.SAFE)await p.addStyleTag({content:':root{--l:48px;--r:48px;--b:21px}'});
 const shot=async(name,delay=250)=>{await p.waitForTimeout(delay);await p.screenshot({path:name+w+'.jpg',quality:94})};
 const tap=id=>p.locator('#'+id).tap();
 const report=async tag=>console.log(tag,await p.evaluate(()=>[document.querySelector('#tip').innerText,...(window.test?[test.g.stage,test.g.gear,test.g.engine,test.g.parkBrake,test.g.clutchValue,test.g.kph,test.g.ride.length,test.g.wheel]:[])]));
 const step=async t=>prod?await p.waitForTimeout(t*1200):await p.evaluate(t=>{test.advance(t);for(let i=0;i<4;i++)test.render(.09)},t);
 await p.waitForSelector('#play:enabled');
 await shot('start');await tap('play');await shot('garage',460);
 await tap('depart');await shot('cab',700);await report('first');
 await tap('open');await step(9);await report('board');await shot('people');await tap('open');await step(1);await report('closed');
 p.on('console',m=>{if(m.text().startsWith('pt'))console.log(m.text())});
 await p.evaluate(()=>{for(const name of ['pointerdown','pointerup','pointercancel'])document.addEventListener(name,e=>console.log('pt',name,e.pointerId,e.target.id,e.target.parentNode.id),true)});
 const cd=await p.context().newCDPSession(p);
 const points=new Map();
 const touch=async (id,sel,rx=.5,ry=.5)=>{
  let previous=points.get(id);let type=!sel?'touchEnd':points.has(id)?'touchMove':'touchStart';
  if(sel){
   const r=await p.locator(sel).boundingBox();if(!r)throw Error('missing '+sel);
   points.set(id,{id,x:r.x+r.width*rx,y:r.y+r.height*ry})
  }else points.delete(id);
  await cd.send('Input.dispatchTouchEvent',{type,touchPoints:sel?[...points.values()]:[previous]})
 };
 await touch(1,'#clutch .slot',.5,.01);await step(.34);await report('clutch');await shot('grip');
 await touch(2,'#gate');await touch(2,'#gate',.16,.5);await touch(2,'#gate',.16,.16);await step(.21);await shot('shift',10);
 await touch(2);await step(.6);await report('one');
 await touch(3,'#park');await touch(3);await report('handbrake');
 await touch(4,'#gas .slot',.5,.1);await touch(1,'#clutch .slot',.5,.54);await step(.22);await report('bite');await touch(1);await step(.85);await report('driving');
 await touch(5,'#steering');await touch(5,'#steering',.26,.48);await step(.27);await report('turn');await shot('turn');
 await touch(5);await touch(4);if(!prod)assert(await p.evaluate(()=>test.g.engine&&test.g.kph>1&&test.g.gear===1&&test.g.ride.length>0));
 await tap('pause');await shot('pause');assert.deepEqual(errors,[])
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,450),e.stack?.slice(-320));process.exitCode=1});
