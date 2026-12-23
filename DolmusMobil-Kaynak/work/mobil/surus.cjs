const fs=require('node:fs'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const W=1248,H=576,F=24;
function saveMovie(data){
 const a=Buffer.from,join=Buffer.concat,txt=t=>a(t,'ascii'),z=k=>Buffer.alloc(k);
 const u32=(...v)=>join(v.map(n=>{let t=z(4);t.writeUInt32BE(n>>>0);return t}));
 const u16=(...v)=>join(v.map(n=>{let t=z(2);t.writeUInt16BE(n);return t}));
 const box=(type,...body)=>{let t=join(body);return join([u32(t.length+8),txt(type),t])};
 const full=(s,flags,...body)=>box(s,u32(flags),...body);
 let samples=data.frames.map(x=>a(x,'base64')),n=samples.length;
 let ftyp=box('ftyp',txt('isom'),u32(512),txt('isomiso2avc1mp41'));
 const matrix=u32(65536,0,0,0,65536,0,0,0,1073741824);
 const mvhd=full('mvhd',0,u32(0,0,F,n,65536),u16(256),z(10),matrix,z(24),u32(2));
 const tkhd=full('tkhd',7,u32(0,0,1,0,n),z(16),matrix,u32(W*65536,H*65536));
 const mdhd=full('mdhd',0,u32(0,0,F,n),u16(21956,0));
 const hdlr=full('hdlr',0,u32(0),txt('vide'),z(12),txt('VideoHandler\0'));
 let dref=full('dref',0,u32(1),full('url ',1));
 const avc=box('avc1',z(6),u16(1),z(16),u16(W,H),u32(72<<16,72<<16,0),u16(1),z(32),u16(24,65535),box('avcC',a(data.avcc,'base64')));
 const stbl=box('stbl',full('stsd',0,u32(1),avc),full('stts',0,u32(1,n,1)),full('stss',0,u32(data.keys.length,...data.keys)),full('stsc',0,u32(1,1,n,1)),full('stsz',0,u32(0,n,...samples.map(b=>b.length))),full('stco',0,u32(1,ftyp.length+8)));
 const minf=box('minf',full('vmhd',1,z(8)),box('dinf',dref),stbl);
 const moov=box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,minf)));
 fs.writeFileSync('../../outputs/iPhone-Vites.mp4',join([ftyp,box('mdat',...samples),moov]));
 console.log('video',n,'frames');
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking','--disable-extensions']});
 try{
 const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 p.on('pageerror',e=>console.error(e.message.slice(0,130)));
 await p.goto(pathToFileURL(require('path').resolve('test.html')).href);
 await p.locator('#play').tap();await p.locator('#depart').tap();
 await p.evaluate(async()=>{
   test.manual=true;test.g.toggle();test.advance(10);test.g.toggle();test.advance(3.6);test.render(.08);
   const bytes=t=>{let s='',buf=new Uint8Array(t);for(let n=0;n<buf.length;n+=8192)s+=String.fromCharCode(...buf.subarray(n,n+8192));return btoa(s)};
   const file=window.file={frames:[],keys:[],avcc:''};
   const enc=new VideoEncoder({output:(c,meta)=>{
     if(meta.decoderConfig?.description)file.avcc=bytes(meta.decoderConfig.description);
     if(c.type==='key')file.keys.push(file.frames.length+1);
     let data=new Uint8Array(c.byteLength);c.copyTo(data);file.frames.push(bytes(data))
   },error:e=>file.err=e.message});
   enc.configure({codec:'avc1.42001f',latencyMode:'realtime',hardwareAcceleration:'prefer-software',avc:{format:'avc'},width:innerWidth,height:innerHeight,framerate:24,bitrate:4900000});
   window.capture=async(s,i)=>{
     const raw=Uint8Array.from(atob(s),v=>v.charCodeAt(0));
     let bm=await createImageBitmap(new Blob([raw],{type:'image/jpeg'}));
     let frame=new VideoFrame(bm,{timestamp:Math.round(i*1e6/24)});
     enc.encode(frame,{keyFrame:i%48===0});frame.close();bm.close();
     if(file.err)throw Error(file.err)
   };
   window.finish=async()=>{await enc.flush();enc.close();return file}
 });
 const cd=await p.context().newCDPSession(p);
 const pts=new Map(),bounds={};
 for(let s of ['#clutch .slot','#gas .slot','#gate','#steering','#park'])bounds[s]=await p.locator(s).boundingBox();
 const touch=async(id,s,x=.5,y=.5)=>{
   let old=pts.get(id);if(!s&&!old)return;
   let type=!s?'touchEnd':old?'touchMove':'touchStart';
   if(s){let r=bounds[s];pts.set(id,{id,x:r.x+r.width*x,y:r.y+r.height*y})}
   else pts.delete(id);
   await cd.send('Input.dispatchTouchEvent',{type,touchPoints:s?[...pts.values()]:[old]});
 };
 const pedal=(id,v)=>touch(id,id===1?'#clutch .slot':'#gas .slot',.5,1-v);
 let smooth=x=>{x=Math.min(1,Math.max(x,0));return x*x*(3-2*x)};
 for(let i=0;i<176;i++){
   if(i>=9&&i<=19)await pedal(1,smooth((i-9)/10));
   if(i>=31&&i<=40)await touch(2,'#gate',.5-.34*smooth((i-31)/4),.5-.34*smooth((i-35)/5));
   if(i===41)await touch(2);
   if(i===49)await touch(3,'#park');if(i===51)await touch(3);
   if(i>=54&&i<=64)await pedal(4,.91*smooth((i-54)/10));
   if(i>=61&&i<=79)await pedal(1,1-smooth((i-61)/18));
   if(i===80)await touch(1);
   if(i>=83&&i<=97)await touch(5,'#steering',.5-.15*Math.sin((i-83)*Math.PI/14));
   if(i===98)await touch(5);
   if(i>=100&&i<=112)await touch(6,'#steering',.5+.081*Math.sin((i-100)*Math.PI/12));
   if(i===113)await touch(6);
   if(i>=114&&i<=121)await pedal(4,.91*(1-smooth((i-114)/7)));
   if(i===122)await touch(4);
   if(i>=115&&i<=122)await pedal(1,smooth((i-115)/7));
   if(i>=128&&i<=137)await touch(7,'#gate',.16,.16+.68*smooth((i-128)/9));
   if(i===138)await touch(7);
   if(i>=142&&i<=150)await pedal(4,.84*smooth((i-142)/8));
   if(i>=144&&i<=155)await pedal(1,1-smooth((i-144)/11));
   if(i===156)await touch(1);
   const state=await p.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(r));test.advance(1/24);test.render(1/24);return [test.g.kph,test.g.gear,test.g.clutchValue.toFixed(2),test.g.engine]});
   if(i%20===0||[50,139].includes(i))console.log(i,state);
   const buf=await p.screenshot({type:'jpeg',quality:94});
   if([0,26,36,42,63,91,132,139,170].includes(i))fs.writeFileSync('m'+i+'.jpg',buf);
   await p.evaluate(([s,i])=>capture(s,i),[buf.toString('base64'),i]);
 }
 saveMovie(await p.evaluate(()=>finish()));
 await p.goto(pathToFileURL(require('path').resolve('../../outputs/iPhone-Vites.mp4')).href);
 console.log(await p.evaluate(async()=>{let v=document.querySelector('video');await v.play();v.currentTime=5.85;await new Promise(r=>v.onseeked=r);v.pause();return [v.videoWidth,v.videoHeight,v.duration,v.currentTime]}));
 await p.screenshot({path:'film.jpg'});
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,360),e.stack?.slice(-400));process.exitCode=1});
