const fs=require('fs'),es=require('esbuild');
const sharp=require('sharp');
(async()=>{
require('child_process').execFileSync(process.execPath,['sculpt.mjs']);
const assets={PALM:JSON.stringify(fs.readFileSync('palm.bin').toString('base64'))};
for(const f of ['cover','city','van','road','car','cloth','blocks','dash','coast','tree']){
 const b=await sharp(f+'.png').resize({width:({cloth:768,road:768,tree:768,cover:1280,dash:768})[f]||1600,withoutEnlargement:true}).webp({quality:86}).toBuffer();
 assets[f.toUpperCase()]=JSON.stringify('data:image/webp;base64,'+b.toString('base64'))
}
const test=process.argv.includes('-test');
const code=es.buildSync({entryPoints:['game.js'],write:false,bundle:true,define:{...assets,TEST:String(test)},minify:true,target:['safari15.4','chrome105']}).outputFiles[0].text;
const license=['../node_modules/three/LICENSE'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
const data=fs.readFileSync('page.html','utf8').replace('/*script*/',()=>code.replace(/<\/script/ig,'<\\/script'))+'\n<!--\n'+license.replaceAll('--','—')+'\n-->';
if(!test)fs.mkdirSync('../../outputs',{recursive:true});
fs.writeFileSync(test?'test.html':'../../outputs/DolmusMobil.html',data);
console.log('bytes',data.length);})();
