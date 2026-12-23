const {chromium}=require('playwright'),{pathToFileURL}=require('url');
const run=async()=>{
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking','--disable-extensions']});
try{
 const p=await b.newPage({viewport:{width:+process.argv[2]||1360,height:+process.argv[3]||768}});
 p.on('console',msg=>console.log(msg.text().slice(0,1200)));p.on('pageerror',err=>console.error(err.message,err.stack?.slice(0,500)));
 await p.goto(pathToFileURL(require('path').resolve(process.argv[4]||'test.html')).href);
 const shot=async(name,delay=550)=>{await p.waitForTimeout(delay);await p.screenshot({path:name+'.jpg',quality:93})};
 await shot('menu',1600);
 if(process.argv[5])await require('./'+process.argv[5])(p,shot)
}finally{await b.close()}
};
run().catch(e=>{console.error(e);process.exitCode=1});
