module.exports=async(p,shot)=>{
 await p.locator('#play').click();
 await p.waitForTimeout(620);
 await p.evaluate(()=>{test.freeze();test.g.toggle();test.advance(8);test.g.toggle();test.advance(1);test.key({gas:true});test.advance(4.65);test.render(.11)});
 for(let [name,w] of [['straight',0],['right',.54],['hard',1],['left',-.75]]){
  await p.evaluate(w=>{test.g.wheel=w;test.render(.016)},w);
  await shot('hand'+name,210)
 }
}
