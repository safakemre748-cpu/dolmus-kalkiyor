export const stops=['Üsküdar İskele','Paşalimanı','Kuzguncuk','Nakkaştepe','Beylerbeyi','Çınaraltı','Çengelköy'].map((name,i)=>({name,s:[0,185,390,568,820,1055,1280][i],count:[5,4,5,3,4,2,0][i]}))
export const lights=[96,288,487,709,970,1188];
export const {sin,cos,atan,min,max,abs,PI}=Math;
export const curve=s=>14*cos(s/61)-6*cos(s/36)+11*sin(s/92);
export const yaw=s=>atan(-14/61*sin(s/61)+6/36*sin(s/36)+11/92*cos(s/92));
export const clamp=(x,a,b)=>min(max(x,a),b);
export const ease=(x,y,a)=>x+(y-x)*clamp(a,0,1);
export function colorAt(s,t){let a=(t+Math.round(s/38))%23;return a<13?2:a<15?1:0}
const last=stops.length-1;
export const fleet=[
 {name:'Sarı Klasik',type:'Standart şasi',color:0xefab22,paint:'#ffbc24',accel:1,base:3.95,limit:15,speed:1,plate:'34 M 1682'},
 {name:'Mavi Kısa',type:'Kısa şasi',color:0x148494,paint:'#38b9c6',accel:1.16,base:3.52,limit:12,speed:.95,plate:'34 M 2741'},
 {name:'Beyaz Uzun',type:'Uzun şasi',color:0xf2eee4,paint:'#eee9dc',accel:.90,base:4.32,limit:17,speed:1.08,plate:'34 M 3906'}
];
const limits=[0,21,36,52,71,92];
export class Trip{
 constructor(sound=()=>{},choice=0){
  Object.assign(this,{sound,s:0,x:curve(0)+4.17,angle:yaw(0),v:0,wheel:0,t:0,ride:[],idx:0,paid:0,served:0,missed:0,delivered:0,score:100,lookX:0,lookY:0,model:fleet[choice],choice,gear:0,clutch:false,clutchValue:0,parkBrake:true,grasp:false,shiftId:0,shiftTime:-9,dragX:null,dragY:null,engine:true,rpm:805,load:0,lowTime:0,jolt:0,stalls:0,complaints:0,door:0,stage:'drive',clock:0,running:true,warning:'',until:0,bump:0,notice:-1,brake:0,acc:0,throttle:0,traffic:[],streak:0,indicator:0,blink:false,nextBlink:0,red:0,impacts:0,rolling:0});
  this.queues=stops.map(({count},i)=>Array.from({length:count},(_,n)=>({id:(i*4+n)%15,dest:n===0?i+1:i+1+Math.floor(Math.random()*(last-i)),fee:(n+i)%4===2?15:25})));
  this.hails={};this.extra=0;
  const calls=[1,2,3,4,5,6];for(let i=0;i<3;i++){
   let k=calls.splice(Math.floor(Math.random()*calls.length),1)[0];
   let at=[0,57,241,435,640,887,1113][k];
   this.hails[k]={s:at,name:'El kaldıran yolcu',optional:true,line:[{id:(k+7)%15,dest:k+Math.floor(Math.random()*(last-k+1)),fee:Math.random()<.28?15:25}]}
  }
  for(let i=0;i<22;i++)this.traffic.push({s:-76+i*71,dir:-1,v:11,top:9+(i%5)*1.23,r:-2.35-.31*(i%4),van:i%8===5,id:i%6});
  for(let i=0;i<6;i++)this.traffic.push({s:-119+82*i,dir:1,v:10,top:10.5+(i%4)*1.45,r:1.47,van:false,id:(i+3)%6});
 }
 get hail(){let h=this.hails[this.idx];return h&&(h.active||this.ride.length<this.model.limit&&h.s-this.s<=52&&h.s-this.s>=-7)?h:null}
 get queue(){return this.hail?.line||this.queues[this.idx]}
 get stop(){return this.hail||stops[this.idx]||stops[last]}
 get dist(){return this.stop.s-this.s}
 get offset(){return this.x-curve(this.s)}
 get out(){return this.hail?[]:this.ride.filter(a=>a.dest<=this.idx)}
 get waiting(){return this.queue?.length||0}
 get parked(){return this.offset>=2.5&&abs(this.dist)<6.6&&abs(this.v)<.35&&abs(this.angle-yaw(this.s))<.28}
 get signal(){let s=lights.find(l=>l>=this.s+1);return s?{s,d:s-this.s-3,c:colorAt(s,this.t)}:null}
 get kph(){return Math.round(abs(this.v)*3.6)}
 say(msg,sec=2.5){this.warning=msg;this.until=this.t+sec}
 fault(msg,pen=3){this.score=max(0,this.score-pen);this.say(msg);this.sound('warn')}
 signalChange(dir){this.indicator=this.indicator===dir?0:dir;this.blink=false;this.nextBlink=0;this.turnStarted=false}
 get reverse(){return this.gear===-1}
 get label(){return this.reverse?'R':this.gear||'N'}
 get top(){return (this.reverse?14:limits[this.gear])*this.model.speed}
 get minSpeed(){return [0,0,6,12,20,28][Math.max(0,this.gear)]}
 pedal(value,gas=false){
  const v=clamp(+value||0,0,1),prev=this.clutchValue;
  this.clutchValue=v;
  if(v>=.76&&!this.clutch){this.clutch=true;this.grasp=true;this.load=0;this.acc=min(0,this.acc)}
  if(v<.76&&this.clutch)this.clutch=false;
  if(v<.5)this.grasp=false;
  if(this.engine&&this.gear&&this.stage==='drive'&&prev>=.19&&v<.19&&(this.kph<this.minSpeed||abs(this.v)<.6&&+gas<.06))this.stall()
 }
 parking(){
   if(!this.parkBrake&&this.kph>1)return this.say('El freni için önce dur.');
   this.parkBrake=!this.parkBrake;this.sound('click');
   if(this.parkBrake)this.v=0;
 }
 shift(n){
  if(!this.clutch){this.say('Önce debriyajı yukarı çek.',1.65);this.sound('warn');return false}
  if(!Number.isInteger(n)||n< -1||n>5)return false;
  if(n!==0&&((n<0&&this.v>.25)||(n>0&&this.v<-.25))){this.say('Yön değiştirmek için önce dur.',1.8);return false}
  if(n>0&&this.kph>limits[n]*this.model.speed+5){this.say('Bu vites için hız çok yüksek.',1.6);return false}
  if(this.gear!==n){this.shiftTime=this.t;this.shiftId++;this.grasp=false;this.gear=n;this.sound('shift');if(this.engine)this.until=0}
  return true
 }
 stall(){
  if(!this.engine)return;
  this.stalls++;this.engine=false;this.rpm=0;this.acc=0;this.throttle=0;this.load=0;
  this.sound('stall');this.jolt=.44;
  const line=['Kaptan, ne oldu? Geç kalıyoruz!','Usta, biraz daha yumuşak kalksak?','Yine mi stop etti kaptan?'][(this.stalls-1)%3];
  if(this.ride.length){this.complaints++;this.score=max(0,this.score-3);this.say('Yolcu  ·  “'+line+'”  −3',4.4)}
  else this.say('Motor stop etti.',3)
 }
 ignition(){
  if(this.engine)return;
  if(!this.clutch&&this.gear!==0){this.say('Marş için debriyajı yukarı çek.');return}
  this.engine=true;this.sound('starter');this.rpm=515;this.until=0;this.lowTime=0
 }
 toggle(){
  if(this.stage==='ready'){this.stage='close';this.sound('door');return}
  if(this.stage!=='drive')return;
  if(!this.parked){
   this.say(abs(this.v)>=.35?'Kapıyı açmak için dur.':abs(this.dist)>=6.6?'Sarı durak çizgisine yaklaş.':this.offset<2.5?'Sağ kaldırıma yanaş.':'Aracı yola paralel tut.',2);return
  }
  if(this.hail)this.hail.active=true;
  this.sound('door');this.stage='open';this.v=0;this.until=0;this.brake=1;
  let a=this.out;
  this.jobs=a.map((p,i)=>({p,i,leaving:true,start:i*.73,end:i*.73+2.3}));
  let gap=a.length?.73*a.length+.45:0;
  this.queue.slice(0,this.model.limit-this.ride.length+a.length).forEach((p,i)=>{
   let end=gap+1.75+i*.85+min(3,abs(this.dist)*.48);
   this.jobs.push({p,i,leaving:false,start:max(0,end-2-i*.35-abs(this.dist)*.48),end})
  });
  let actors=new Set();
  for(let j of [...this.jobs].reverse()){
   let actor=j.p.id;
   for(let k=0;k<15&&actors.has(actor);k++)actor=(actor+1)%15;
   j.actor=actor;actors.add(actor)
  }
  this.clock=0
 }
 serve(dt){
  this.v=0;this.acc=this.throttle=0;this.brake=1;
  if(this.stage==='open'){this.door=min(1,this.door+dt*1.63);if(this.door>=1)this.stage='board'}
  else if(this.stage==='board'){
   this.clock+=dt;
   for(let j of this.jobs)if(!j.done&&this.clock>=(j.leaving?j.start+.4:j.end)){
    j.done=true;
    if(j.leaving){this.ride.splice(this.ride.indexOf(j.p),1);this.delivered++;this.say(['Sağ ol kaptan!','Hayırlı işler.','Teşekkürler, kolay gelsin.'][this.delivered%3],1.5)}
    else{
     let q=this.queue;q.splice(q.indexOf(j.p),1);this.ride.push(j.p);this.paid+=j.p.fee;this.served++;this.sound('coin');
     this.say((j.p.fee===15?'Öğrenci':'Tam')+'  ·  '+stops[j.p.dest].name+'   +'+j.p.fee+' ₺',1.6)
    }
   }
   if(this.jobs.every(j=>this.clock>j.end+.12))this.stage='ready';
  }else if(this.stage==='close'){
   this.door=max(0,this.door-dt*1.72);if(this.door===0){
    if(this.hail){
     this.extra++;delete this.hails[this.idx];this.stage='drive';this.jobs=null;this.say('Sıradaki durak  ·  '+this.stop.name);return
    }
    if(this.idx===last){this.running=false;this.sound('end');return}
    this.idx++;this.stage='drive';this.jobs=null;this.say('Sıradaki durak  ·  '+this.stop.name,2.6)
   }
  }
 }
 trafficStep(dt){
  for(let a of this.traffic){
   if(a.s<this.s-160||a.s>this.s+300){
    if(a.dir<0&&a.s<this.s-160)a.s+=1562;
    if(a.dir>0&&a.s>this.s+300)a.s-=441;
    if(a.dir>0&&a.s<this.s-160)a.s=this.s-140;
    if(a.dir<0)a.s-=dt*a.top;
    continue
   }
   let gap=500;
   for(let b of this.traffic)if(a!==b&&a.dir===b.dir&&(b.s-a.s)*a.dir>0)gap=min(gap,(b.s-a.s)*a.dir-(a.van||b.van?8.7:7));
   for(let s of lights)if((s-a.s)*a.dir>0&&colorAt(s,this.t)!==2)gap=min(gap,(s-a.s)*a.dir-(a.van?4.5:3.5));
   let ds=(this.s-a.s)*a.dir,ux=this.offset-a.r;
   if(ds>0&&abs(ux)<(a.van?2.27:2.12))gap=min(gap,ds-(a.van?8:7));
   let goal=min(a.top,Math.sqrt(max(0,7.8*gap)),max(0,gap*1.3));
   a.v+=clamp(goal-a.v,-5.8*dt,2.5*dt);a.s+=dt*a.dir*a.v;
   let rr=a.van?2.12:1.95;
   if(abs(ux)<rr&&abs(ds)<(a.van?6.98:5.95)&&this.stage==='drive'){
    if(this.t>this.bump){this.fault('Araçla temas  ·  Dikkat!',7);this.sound('bump');this.impacts++;this.bump=this.t+3.5}
    this.v*=.28;this.x=curve(this.s)+a.r+rr+.15;
   }
  }
 }
 step(dt,key){
  if(!this.running)return;
  this.t+=dt;this.trafficStep(dt);
  if(this.indicator){
   if(this.t>=this.nextBlink){this.nextBlink=this.t+.392;this.blink=!this.blink;this.sound('click')}
   if(this.indicator!==2){
    if(this.wheel*this.indicator>.49&&abs(this.v)>.2)this.turnStarted=true;
    if(this.turnStarted&&abs(this.wheel)<.08)this.signalChange(this.indicator)
   }
  }
  this.jolt=max(0,this.jolt-dt);
  if('clutch' in key)this.pedal(key.clutch,key.gas||0);
  const steer=clamp((key.steer||0)+ +!!key.right- +!!key.left,-1,1);
  this.wheel=ease(this.wheel,steer,dt*(steer?5.7:9.8));
  if(this.stage!=='drive'){
    this.rpm=ease(this.rpm,this.engine?805:0,dt*7);this.serve(dt);return
  }
  const brakeValue=this.parkBrake||key.park?1:clamp(+key.brake||0,0,1);
  this.brake=brakeValue>.015;
  const gas=this.engine&&!this.brake?clamp(+key.gas||0,0,1):0;
  this.throttle=ease(this.throttle,gas,dt*(gas?8:12));
  let speed=abs(this.v),bite=clamp((.68-this.clutchValue)/.49,0,1);
  let engaged=this.gear!==0&&bite>0&&this.engine,revRatio=this.kph/(this.top||1);
  if(engaged&&bite>.84&&(this.kph<this.minSpeed||speed<.5&&gas<.065)){
    if((this.lowTime+=dt)>.26){this.stall();engaged=false}
  }else this.lowTime=0;
  this.load=engaged?min(bite,this.load+dt*3.8):0;
  const free=805+this.throttle*3330;
  const targetRPM=this.engine?(engaged?ease(free,max(690+this.throttle*665,revRatio*4140),this.load):free):0;
  this.rpm=ease(this.rpm,targetRPM,dt*9.5);
  const force=(this.reverse?2.45:[0,4.21,3.39,2.92,2.22,1.67][this.gear])*this.model.accel*(1-this.ride.length*.013);
  const power=engaged&&gas?this.load*force*Math.pow(this.throttle,.76)*clamp((1-revRatio)*8,0,1):0;
  const roll=.255+.00185*speed*speed+(engaged&&!gas?(.66+revRatio*.78)*bite:0);
  const acc=this.brake?(key.park||this.parkBrake?-8.7:-.38-5.6*brakeValue):power-roll;
  if(!gas||!engaged)this.acc=min(0,this.acc);
  this.acc=ease(this.acc,acc,dt*(this.brake?15:9));
  speed=this.parkBrake?0:clamp(speed+dt*this.acc,0,27.5);
  if(speed<.08&&!gas)speed=0;
  const direction=engaged?(this.reverse?-1:1):(this.v<0?-1:1);
  this.v=speed*direction;
  // Only the driver's steering turns the chassis. No road-tangent or lane correction.
  let rate=this.v*Math.tan(this.wheel*(.5/(1+.195*speed)))/this.model.base;
  this.angle=clamp(this.angle+rate*dt,-1.12,1.12);
  let prev=this.s,oldX=this.x;
  const upper=stops[last].s+10;
  let ns=clamp(this.s+this.v*cos(this.angle)*dt,-12,upper);
  if(ns===-12||ns===upper)this.v=0;
  this.rolling+=this.v*dt;
  this.s=ns;this.x+=sin(this.angle)*this.v*dt;
  const da=this.angle-yaw(ns);
  const edge=4.50-min(.92,abs(sin(da))*1.55);
  if(abs(this.offset)>edge){
    if(abs(da)*speed>1.55&&this.t>this.bump){this.fault('Kaldırıma sürttün.');this.bump=this.t+3.2}
    let side=Math.sign(this.offset);
    this.x=curve(ns)+side*edge;
    // A curb cannot tow or steer the vehicle around a curve.
    if(side*da*direction>.008){
     if(side*steer<0){
       this.v=direction*min(.93,abs(this.v));
     }else{
       this.s=prev;this.x=oldX;this.rolling-=this.v*dt;this.v=0;this.acc=0;
       if(this.t>(this.curbHint||0)&&this.engine){
        this.say(side>0?'Kaldırım  ·  Sola kır veya geri çık.':'Kaldırım  ·  Sağa kır veya geri çık.',2);
        this.curbHint=this.t+2.1
       }
     }
    }
  }
  for(let s of lights)if(prev<s-1.4&&this.s>=s-1.4&&colorAt(s,this.t)===0){this.red++;this.fault('Kırmızı ışıkta geçtin.',6)}
  if(speed>14.1||this.acc< -7.1&&speed>4||abs(rate)*speed>5.2)this.streak+=dt;else this.streak=max(0,this.streak-dt*.55);
  if(this.streak>1.8){this.fault(speed>14.1?'Kaptan, biraz yavaş!':'Yolcular sarsıldı.',2);this.streak=-1}
  if(this.hail&&!this.hail.seen){this.hail.seen=true;this.sound('bell');this.say('Sağda el kaldıran biri var. İstersen durup al.',3)}
  if(this.dist<55&&this.notice!==this.idx&&this.out.length){
   this.notice=this.idx;this.sound('bell');this.say(this.idx%2?'Kaptan, '+this.stop.name+' durağında inecek var!':'Kaptan, müsait bir yerde inecek var!',3)
  }
  if(this.dist<-18&&this.idx<last){this.missed++;this.idx++;this.fault('Durağı geçtin. Sıradaki  ·  '+this.stop.name,10)}
 }
}
