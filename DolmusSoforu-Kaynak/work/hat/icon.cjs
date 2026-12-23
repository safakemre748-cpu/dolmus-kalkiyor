const sharp=require("sharp"),fs=require("fs");
const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="256" height="256"><rect width="128" height="128" rx="27" fill="#161b21"/><rect x="6" y="6" width="116" height="116" rx="23" fill="#ffbd1e"/><path fill="#15191e" fill-rule="evenodd" d="M36 20H67Q97 20 97 47V76Q97 99 67 99H36ZM56 37V82H65Q77 82 77 69V50Q77 37 65 37Z"/><path stroke="#171c21" stroke-width="6" d="M22 108H106"/></svg>');
(async()=>{let sizes=[16,32,48,64,128,256],start=6+16*sizes.length,head=Buffer.alloc(start),buf=[head];head[2]=1;head[4]=sizes.length;
for(let i=0;i<sizes.length;i++){
let n=sizes[i],data=await sharp(svg).resize(n).png().toBuffer(),off=6+i*16;head[off]=head[off+1]=n%256;head[off+4]=1;head[off+6]=32;head.writeUInt32LE(data.length,off+8);head.writeUInt32LE(start,off+12);buf.push(data);start+=data.length}
fs.writeFileSync('DolmusSoforu.ico',Buffer.concat(buf))})();
