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
 if(key==='shift'){tone(162,51,.16,.098,0,'triangle');tone(262,71,.13,.13,.065,'triangle')}
 if(key==='stall'){tone(93,31,.33,.49,0,'triangle');tone(61,27,.27,.23,.11,'triangle');tone(147,42,.11,.11,.31)}
 if(key==='starter'){tone(69,173,.063,.38,0,'sawtooth');tone(36,63,.16,.43,.21,'triangle')}
 if(key==='bell'){tone(745,744,.33,.85);tone(586,586,.3,.97,.21)}
 if(key==='coin'){tone(2070,2050,.12,.16);tone(2860,2760,.096,.18,.084)}
 if(key==='door'){tone(117,67,.21,.88,0,'triangle');tone(215,39,.26,.24,.52,'triangle');tone(480,81,.08,.59,0,'sawtooth')}
 if(key==='warn')tone(294,242,.18,.34,0,'triangle');
 if(key==='end')for(let [i,f] of [440,554,659,880].entries())tone(f,f,.26,1.2,.17*i);
 if(key==='bump')tone(127,28,.54,.46,0,'sawtooth');
 if(key==='click')tone(346,50,.26,.157)
}


// Twin diaphragm horn. Each resonator has its own attack, detune and decay.
let releaseHorn;
export function horn(pressed){
 if(!pressed){if(releaseHorn)releaseHorn();releaseHorn=null;return}
 if(!ctx||muted||releaseHorn)return;
 const t=ctx.currentTime,out=ctx.createGain(),body=ctx.createBiquadFilter(),echo=ctx.createDelay(),tap=ctx.createGain();
 body.type='lowpass';body.frequency.value=2920;body.Q.value=.48;
 echo.delayTime.value=.077;tap.gain.value=.13;out.connect(body);body.connect(master);body.connect(echo);echo.connect(tap);tap.connect(master);
 const voices=[];
 for(let [i,hz] of [393,493.7].entries()){
   let v=ctx.createOscillator(),g=ctx.createGain(),t0=t+i*.009;
   const harmonics=[0,.81,1,.88,.43,.26,.31,.21,.1,.074,.061,.044,.032,.014,.009];
   v.setPeriodicWave(ctx.createPeriodicWave(Float32Array.from(harmonics,(a,k)=>a*Math.sin(.52*k*k+i)),Float32Array.from(harmonics,(a,k)=>a*Math.cos(.52*k*k+i))));
   v.frequency.setValueAtTime(hz*.897,t0);v.frequency.exponentialRampToValueAtTime(hz*1.016,t0+.019);
   v.frequency.exponentialRampToValueAtTime(hz,t0+.069);
   g.gain.setValueAtTime(.00001,t0);g.gain.linearRampToValueAtTime(.33,t0+.011);g.gain.setTargetAtTime(.236,t0+.029,.056);
   let flutter=ctx.createOscillator(),mod=ctx.createGain();flutter.frequency.value=9.7+i*3.37;mod.gain.value=.97;
   flutter.connect(mod);mod.connect(v.frequency);flutter.start(t0);
   v.connect(g);g.connect(out);v.start(t0);voices.push({v,g,hz,flutter})
 }
 releaseHorn=()=>{
  let t1=Math.max(t+.092,ctx.currentTime);
  for(let {v,g,hz,flutter} of voices){
    v.frequency.setTargetAtTime(hz*.946,t1,.028);g.gain.setTargetAtTime(0,t1,.023);flutter.stop(t1+.21);v.stop(t1+.21)
  }
  setTimeout(()=>{out.disconnect();body.disconnect();echo.disconnect();tap.disconnect()},550)
 }
}
