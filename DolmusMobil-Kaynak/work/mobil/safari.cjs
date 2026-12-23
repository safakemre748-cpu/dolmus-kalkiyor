const {webkit}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
 const b=await webkit.launch({headless:true});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 p.setDefaultTimeout(9000);
 p.on('pageerror',e=>console.log('error',e.message.slice(0,200),e.stack?.slice(0,160)));
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,164))});
 const angle=async(w,h)=>{await p.setViewportSize({width:w,height:h});await p.waitForTimeout(450)};
 const shot=async name=>{
   await p.waitForTimeout(470);
   let data=await p.screenshot({path:'wk'+name+'.jpg',quality:90});
   let stats=await require('sharp')(data).resize(210,98,{fit:'fill'}).extract({left:78,top:34,width:54,height:45}).raw().toBuffer();
   const variance=new Set(stats).size;
   console.log(name,variance);
   assert(variance>30,'WebGL image blank')
 };
 const tap=id=>p.locator('#'+id).tap();
 await p.goto(pathToFileURL(require('path').resolve(process.argv[2]||'test.html')).href);
 console.log(await p.evaluate(()=>[innerWidth,innerHeight,CSS.supports('height','50dvh'),!!document.querySelector('#gl')?.getContext('webgl2'),document.querySelector('#start')?.textContent]));
 assert(await p.locator('#rotate').isVisible());
 await angle(844,390);await shot('home');
 await p.waitForSelector('#play:enabled');await tap('play');await shot('garage');
 await tap('depart');await shot('cab');
 await tap('steerType');assert(await p.locator('#arrows').isVisible());await tap('steerType');
 await tap('open');await p.evaluate(()=>test.advance(10));await p.waitForTimeout(350);await tap('open');
 await p.evaluate(()=>test.advance(1));await p.waitForTimeout(300);
 let r=await p.locator('#clutch .slot').boundingBox();
 await p.mouse.move(r.x+r.width*.5,r.y+1);await p.mouse.down();await p.waitForTimeout(600);
 await shot('clutch');
 await shot('wait');
 console.log(await p.evaluate(()=>[test.g.clutch,test.g.ride.length,test.g.stage]));
 assert(await p.evaluate(()=>test.g.clutch&&test.g.ride.length>0&&test.g.stage==='drive'));
 await p.mouse.up();await angle(390,844);await angle(844,390);assert(await p.locator('#veil').isVisible());
 console.log('rotation pause OK');
 await p.locator('#actions button').first().tap();await p.waitForTimeout(500);await shot('resume');
 await angle(844,316);await shot('bar');
 await angle(844,390);await shot('end')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,450),e.stack?.slice(-210));process.exitCode=1})
