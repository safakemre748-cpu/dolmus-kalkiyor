let ctx,master,engine,osc=[],road;
export let muted=false;
export function enable(){
 if(ctx){ctx.resume();return}
 try{
  ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);master.gain.value=muted?0:.48;
  engine=ctx.createGain();engine.gain.value=0;let filter=ctx.createBiquadFilter();filter.frequency.value=365;
  engine.connect(filter);filter.connect(master);
  for(let r of [1,1.996,3.003,4.02]){
   let v=ctx.createOscillator();v.type=r<2?'triangle':'sine';v.connect(engine);v.start();osc.push({v,r})
  }
  let frames=ctx.sampleRate*3,buffer=ctx.createBuffer(1,frames,ctx.sampleRate),arr=buffer.getChannelData(0);
  for(let i=0;i<frames;i++)arr[i]=(Math.random()*2-1);
  let src=ctx.createBufferSource(),lp=ctx.createBiquadFilter();lp.frequency.value=800;src.buffer=buffer;src.loop=true;
  road=ctx.createGain();road.gain.value=0;src.connect(lp);lp.connect(road);road.connect(master);src.start()
 }catch{}
}
export function engineSound(revs,spd,gas){
 if(!engine)return;
 engine.gain.setTargetAtTime(revs?.036+gas*.019:0,ctx.currentTime,.12);
 road.gain.setTargetAtTime(revs?.025+.008*spd:0,ctx.currentTime,.2);
 for(let {v,r} of osc)v.frequency.setTargetAtTime((revs/30+.22*Math.sin(ctx.currentTime*17))*r,ctx.currentTime,.069)
}
export function mute(){muted=!muted;if(master)master.gain.setTargetAtTime(muted?0:.48,ctx.currentTime,.05)}
function tone(hz,end,vol,duration,start=0,type='sine'){
 const v=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+start;
 v.type=type;v.frequency.setValueAtTime(hz,t);v.frequency.exponentialRampToValueAtTime(end,t+duration);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.018);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 v.connect(gain);gain.connect(master);v.start(t);v.stop(t+duration+.03)
}
export function sound(key){
 if(!master||muted)return;
 if(key==='horn')for(let f of [366,460])tone(f,f*.98,.19,.69,0,'sawtooth');
 if(key==='bell'){tone(745,744,.33,.85);tone(586,586,.3,.97,.21)}
 if(key==='coin'){tone(2070,2050,.12,.16);tone(2860,2760,.096,.18,.084)}
 if(key==='door'){tone(117,67,.21,.88,0,'triangle');tone(215,39,.26,.24,.52,'triangle');tone(480,81,.08,.59,0,'sawtooth')}
 if(key==='warn')tone(294,242,.18,.34,0,'triangle');
 if(key==='end')for(let [i,f] of [440,554,659,880].entries())tone(f,f,.26,1.2,.17*i);
 if(key==='bump')tone(127,28,.54,.46,0,'sawtooth');
 if(key==='click')tone(346,50,.26,.157)
}
