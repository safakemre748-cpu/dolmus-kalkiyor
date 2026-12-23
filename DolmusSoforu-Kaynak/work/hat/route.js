export const stops=['Üsküdar İskele','Paşalimanı','Kuzguncuk','Nakkaştepe','Beylerbeyi','Çınaraltı','Çengelköy'].map((name,i)=>({name,s:[0,185,390,568,820,1055,1280][i],count:[5,4,5,3,4,2,0][i]}))
export const lights=[96,288,487,709,970,1188];
export const {sin,cos,atan,min,max,abs,PI}=Math;
export const curve=s=>14*cos(s/61)-6*cos(s/36)+11*sin(s/92);
export const yaw=s=>atan(-14/61*sin(s/61)+6/36*sin(s/36)+11/92*cos(s/92));
export const clamp=(x,a,b)=>min(max(x,a),b);
export const ease=(x,y,a)=>x+(y-x)*clamp(a,0,1);
export function colorAt(s,t){let a=(t+Math.round(s/38))%23;return a<13?2:a<15?1:0}
const last=stops.length-1;
export class Trip{
 constructor(sound=()=>{}){
  Object.assign(this,{sound,s:0,x:curve(0)+4.17,angle:yaw(0),v:0,wheel:0,t:0,ride:[],idx:0,paid:0,served:0,missed:0,delivered:0,score:100,reverse:false,door:0,stage:'drive',clock:0,running:true,warning:'',until:0,bump:0,notice:-1,brake:0,acc:0,throttle:0,traffic:[],streak:0,indicator:0,blink:false,nextBlink:0,red:0,impacts:0,rolling:0});
  this.queues=stops.map(({count},i)=>Array.from({length:count},(_,n)=>({id:(i*4+n)%15,dest:n===0?i+1:i+1+Math.floor(Math.random()*(last-i)),fee:(n+i)%4===2?15:25})));
  this.hails={};this.extra=0;this.assist=true;
  const calls=[1,2,3,4,5,6];for(let i=0;i<3;i++){
   let k=calls.splice(Math.floor(Math.random()*calls.length),1)[0];
   let at=[0,57,241,435,640,887,1113][k];
   this.hails[k]={s:at,name:'El kaldıran yolcu',optional:true,line:[{id:(k+7)%15,dest:k+Math.floor(Math.random()*(last-k+1)),fee:Math.random()<.28?15:25}]}
  }
  for(let i=0;i<22;i++)this.traffic.push({s:-76+i*71,dir:-1,v:11,top:9+(i%5)*1.23,r:-2.35-.31*(i%4),van:i%8===5,id:i%6});
  for(let i=0;i<6;i++)this.traffic.push({s:-119+82*i,dir:1,v:10,top:10.5+(i%4)*1.45,r:1.47,van:false,id:(i+3)%6});
 }
 get hail(){let h=this.hails[this.idx];return h&&(h.active||this.ride.length<15&&h.s-this.s<=52&&h.s-this.s>=-7)?h:null}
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
 reverseGear(){
  if(this.stage!=='drive'||abs(this.v)>.38)return this.say('Vites için önce dur.');
  this.reverse=!this.reverse;this.v=0;this.sound('click');this.say(this.reverse?'Geri vites  ·  W ile geri git':'İleri vites',1.7);
 }
 toggle(){
  if(this.stage==='ready'){this.stage='close';this.sound('door');return}
  if(this.stage!=='drive')return;
  if(!this.parked){
   this.say(abs(this.v)>=.35?'Kapıyı açmak için dur.':abs(this.dist)>=6.6?'Sarı durak çizgisine yaklaş.':this.offset<2.5?'Sağ kaldırıma yanaş.':'Aracı yola paralel tut.',2);return
  }
  if(this.hail)this.hail.active=true;
  this.sound('door');this.stage='open';this.reverse=false;this.v=0;this.until=0;this.brake=1;
  let a=this.out;
  this.jobs=a.map((p,i)=>({p,i,leaving:true,start:i*.73,end:i*.73+2.3}));
  let gap=a.length?.73*a.length+.45:0;
  this.queue.slice(0,15-this.ride.length+a.length).forEach((p,i)=>{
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
    this.v*=.28;this.angle=yaw(this.s);this.x=curve(this.s)+a.r+rr+.15;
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
  if(this.stage!=='drive'){this.serve(dt);return}
  let steer=+!!key.right-+!!key.left,speed=abs(this.v),dir=this.reverse?-1:1;
  this.wheel=ease(this.wheel,steer,dt*(steer?4.6:6.2));
  this.brake=key.brake||key.park?1:0;
  this.throttle=ease(this.throttle,key.gas&&!this.brake?1:0,dt*5.2);
  const drag=.29+.0017*speed*speed;
  let acc=this.throttle*(3.08-min(1,speed/18)*1.35)*(1-this.ride.length*.013)-drag;
  if(this.brake)acc=key.park?-8.8:-5.52;
  this.acc=ease(this.acc,acc,dt*(this.brake?12:6.8));
  speed=clamp(speed+dt*this.acc,0,this.reverse?4.3:20);
  if(speed<.15&&!key.gas)speed=0;
  this.v=speed*dir;
  let da=this.angle-yaw(this.s);
  let rate=this.v*(.155/(1+speed*.206))*this.wheel;
  let assist=(.48+.52*(1-abs(this.wheel)))*min(1,speed*.4);
  this.angle+=dt*(rate+this.v*(yaw(this.s+1)-yaw(this.s))*(this.assist?.81:0)-da*assist*(this.assist?2.45:.88));
  this.angle=yaw(this.s)+clamp(this.angle-yaw(this.s),-.42,.42);
  let prev=this.s;
  this.s=clamp(this.s+this.v*cos(this.angle)*dt,-12,stops[last].s+10);
  if(this.s===-12||this.s===stops[last].s+10)this.v=0;
  this.rolling+=this.v*dt;
  this.x+=sin(this.angle)*this.v*dt;
  const edge=4.47-abs(da)*1.8;
  if(abs(this.offset)>edge){
   if(abs(da)*speed>2&&this.t>this.bump){this.fault('Kaldırıma sürttün.');this.bump=this.t+2.8}
   this.x=curve(this.s)+Math.sign(this.offset)*edge;this.angle=ease(this.angle,yaw(this.s),dt*6);this.v*=1-dt*(abs(da)>.025?.86:.008);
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
