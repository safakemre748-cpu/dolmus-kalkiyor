import * as T from 'three';
import {box,cyl,line,ball,group,batch,sign} from './art.js';
import {vehicle} from './city.js';
import {human} from './people.js';
import {sin,cos,abs,PI,clamp,min,max,ease,curve,yaw,lights,stops,fleet,colorAt} from './route.js';
const loader=new T.TextureLoader;
export function tex(src){
 const m=loader.load(src);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m
}
const unit=new T.PlaneGeometry();
function plane(p,mat,x,y,z,w,h,rot=0){
 let m=new T.Mesh(unit,mat);m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.y=rot;p.add(m);return m
}
function sky(scene){
 let coast=tex(COAST);coast.wrapS=T.MirroredRepeatWrapping;
 const mesh=new T.Mesh(new T.SphereGeometry(355,48,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{coast:{value:coast}},
  vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D coast; varying vec3 dir;void main(){
   vec3 a=normalize(dir);
   float x=atan(a.x,-a.z)/3.141593+.854;
   float h=asin(a.y);
   float v=.242+h*1.03;
   v=v<0.?(.015+.102*abs(sin(v*12.))):v;
   vec3 rgb=texture2D(coast,vec2(x,clamp(v,.008,.997))).rgb;
   rgb=mix(rgb,vec3(.26,.46,.68),smoothstep(.62,.95,h));
   gl_FragColor=vec4(rgb,1.);
   #include <colorspace_fragment>
  }`
 }));mesh.renderOrder=-50;mesh.frustumCulled=false;scene.add(mesh);return mesh
}
function pavement(){
 let c=document.createElement('canvas');c.width=c.height=1024;let p=c.getContext('2d');
 p.fillStyle='#5c5349';p.fillRect(0,0,1024,1024);
 for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
  let x=i*128+j%2*64,y=j*64;
  p.fillStyle='#d4c8bb';p.fillRect(x+1,y+1,126,62);let k=Math.random()*26+145;
  p.fillStyle='rgb('+k+','+(k-6)+','+(k-14)+')';p.fillRect(x+3,y+3,124,60)
 }
 for(let i=0;i<190000;i++){p.fillStyle=i%2?'#27180f22':'#fff7df25';p.fillRect(Math.random()*1024,Math.random()*1024,2,2)}
 let m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=6;return m
}
const mkMat=(map,color=0xffffff)=>{map.wrapS=map.wrapT=T.RepeatWrapping;return new T.MeshLambertMaterial({map,color,side:T.DoubleSide})};
const asphalt=mkMat(tex(ROAD),0xbcbec1),pavers=mkMat(pavement(),0xf8eddf);
const walls=[tex(BLOCKS),tex(CITY)].map(m=>mkMat(m,0xfff7ee));
function surface(p,mat,quads){
 const xyz=[],uv=[],ind=[];
 for(let [pts,x1,y1,x2,y2] of quads){
  let n=xyz.length/3;xyz.push(...pts.flat());uv.push(x1,y1,x2,y1,x2,y2,x1,y2);ind.push(n,n+1,n+2,n,n+2,n+3)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;p.add(mesh);return mesh
}
function strip(p,m,a,b,h,start,len,tile){
 const arr=[];let pt=(x,k)=>[curve(start+k)+x,h,-start-k];
 for(let k=0;k<len;k+=1)arr.push([[pt(a,k),pt(b,k),pt(b,k+1),pt(a,k+1)],0,k/tile,(b-a)/tile,(k+1)/tile]);
 surface(p,m,arr)
}
const treeMat=new T.MeshBasicMaterial({map:tex(TREE),alphaTest:.52,side:T.DoubleSide,color:0xdde2c4});
function tree(p,x,s,height){
 let m=plane(p,treeMat,curve(s)+x,.14+height/2,-s,height*.754,height,-.25);m.castShadow=true;
 let b=m.clone();b.rotation.y=1.03;b.scale.x*=.85;p.add(b)
}
const shadowMat=(()=>{
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d');
 let grad=g.createRadialGradient(64,64,12,64,64,64);grad.addColorStop(0,'#0b0804f9');grad.addColorStop(.52,'#110c0990');grad.addColorStop(1,'#160e0000');g.fillStyle=grad;g.fillRect(0,0,128,128);
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),depthWrite:false,transparent:true})
})();
function blob(p,x,y,z,w,h){let a=plane(p,shadowMat,x,y,z,w,h);a.rotation.x=-PI/2;return a}
function at(p,s,x=0){let m=group(p,curve(s)+x,0,-s);m.rotation.y=-yaw(s);return m}
const post=0x44484c,ivory=0xfff2cb,paint=0xe8ae25;
function lamp(g,d){
 cyl(g,post,0,3.6,0,.047,7.2,.092,9);
 cyl(g,post,0,.55,0,.129,1.1,.146,9);
 line(g,post,[0,6.5,0],[-d*.99,7.35,0],.045);line(g,post,[-d*.99,7.35,0],[-d*1.88,7.46,0],.048);
 box(g,0x716e61,-d*2,7.44,0,.84,.141,.3);box(g,ivory,-d*2,7.36,0,.78,.055,.28);
}
function bench(g){
 for(let x of [-.7,.7]){box(g,post,x,.389,0,.058,.49,.48);box(g,post,x,.75,-.19,.057,.67,.052)}
 for(let i=0;i<4;i++)box(g,0x895034,0,.66,-.18+i*.12,1.82,.063,.103);
 for(let i=0;i<3;i++)box(g,0x895034,0,.81+i*.11,-.223,1.82,.09,.05)
}
const shelterGlass=new T.MeshPhongMaterial({color:0x6d9fa6,specular:0xf3ebe0,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide});
function stop(p,{name,s}){
 const g=at(p,s-4.85,8.64);g.rotation.y-=PI/2;
 for(let x of [-2.26,2.26])for(let z of [-.56,.56])box(g,post,x,1.46,z,.083,2.64,.083);
 box(g,post,0,2.83,0,4.91,.123,1.67);box(g,paint,0,2.78,.828,4.95,.106,.063);
 box(g,post,0,1.43,-.56,4.5,.06,.07);
 plane(g,shelterGlass,0,1.45,-.564,4.5,2.51);
 for(let x of [-1.06,1.06])bench(group(g,x,0,0));
 sign(g,name.toLocaleUpperCase('tr'),0,2.576,.83,3.44,.337,'#173954','#fff1cf');
 let b=at(p,s+10.9,6.35);
 cyl(b,post,0,1.66,0,.039,3.27);box(b,post,0,3.22,0,.8,.86,.06);
 sign(b,'D',0,3.22,.04,.74,.80,'#ffbe21','#181c24');
 sign(b,name,0,2.625,.04,1.71,.264,'#173954','#ffffff');
 for(let k=-8;k<=8;k+=2){let a=at(p,s+k);for(let x of [2.45,5.3])box(a,paint,x,.017,0,.102,.015,1.29)}
 for(let k of [-9,9])box(at(p,s+k),paint,3.88,.018,0,2.95,.015,.13);
}
function trafficLight(p,s){
 const g=at(p,s+1,5.93);
 cyl(g,post,0,2.74,0,.081,5.47,.11);
 line(g,post,[0,5.4,0],[-3.67,5.4,0],.058);line(g,post,[0,4.76,0],[-1.12,5.37,0],.052);
 const lamps=[];
 for(let [x,y] of [[0,3.11],[-3.47,4.96]]){
  box(g,0xece6cd,x,y,0,.512,1.326,.241);box(g,0x1e2020,x,y,.054,.476,1.29,.192);
  for(let i=0;i<3;i++){
   let lamp=new T.Mesh(new T.CircleGeometry(.164,20),new T.MeshBasicMaterial());lamp.position.set(x,y+.408-i*.408,.171);g.add(lamp);lamps.push(lamp);
   box(g,0x191d22,x,lamp.position.y+.179,.21,.341,.03,.205)
  }
 }
 let a=at(p,s);for(let i=-5;i<=5;i++)box(a,0xc1bdb1,i,.008,0,.56,.012,2.2);
 for(let d of [-1,1])box(a,ivory,d*2.74,.012,d*2.1,5.48,.014,.205);
 return {s,lamps}
}
function block(p,start,n){
 let rng=k=>.5+.5*sin(n*777+k*181.572),L=42;
 strip(p,asphalt,-5.63,5.63,0,start,L,6);
 strip(p,pavers,-9.66,-5.54,.15,start,L,4);strip(p,pavers,5.54,18,.15,start,L,4);
 let details=group(p),row=[];
 for(let i=0;i<L;i+=3){
  let s=start+i+1.5,g=at(details,s),l=3/cos(yaw(s))+.024;
  for(let d of [-1,1]){
   box(g,0xb2a995,d*5.61,.071,0,.18,.168,l);
   box(g,0x373733,d*5.385,.002,0,.21,.002,l);
   box(g,0xdbd1bb,d*5.14,.006,0,.088,.008,l);
   box(g,0x413f3d,-9.44,.661,0,.044,1.06,.053)
  }
  for(let h of [.344,.956,1.173])box(g,post,-9.44,h,0,.061,.05,l+.027);
  for(let k=0;k<4;k++)box(g,post,-9.44,.675,k*l/4-l/2,.029,1.004,.029);
  if(i%6===0)box(g,0xe7e1cd,0,.007,0,.126,.01,l*.93);
  if(i%12===3)box(g,0xa49c8e,-8.72,.227,0,.45,.19,.46)
 }
 const buildings=(d)=>{
  let faces=[],s=start;
  for(let i=0;i<6;i++){
   const e=s+7,h=(d===1?10:12)+rng(i+3)*7,x=d*(10.33+rng(i)*1.55);
   let v=(a,y,ext=0)=>[curve(a)+x+ext,y,-a];
   let a=d>0?e:s,b=d>0?s:e;
   faces.push([[v(a,.14),v(b,.14),v(b,h),v(a,h)],(5-i)/6,.011,(6-i)/6,.999]);
   for(let t of [s,e])faces.push([[v(t,.14),v(t,.14,d*9),v(t,h,d*9),v(t,h)],t===s?.175:.015,.012,t===s?.015:.175,.99]);
   let t=(s+e)/2,g=at(details,t,x);
   box(g,0xb1a28c,0,h,0,.49,.24,7.44);
   box(g,0x82786c,d*2.4,h+.058,0,4.6,.19,7.35);
   box(g,0x83624f,d*1.62,h+.733,2.22,.88,1.52,.92);
   box(g,0xa1927e,0,h/2,3.44,.189,h,.158);
   if(rng(i+1)>.44){let col=[0x614236,0xa45738,0x3a524a,0x8c3226][(i+n)%4];
    box(g,col,-d*.62,h*.29,0,1.48,.084,5.55).rotation.z=d*.18;
    box(g,col,-d*1.30,h*.29-.196,0,.06,.211,5.58)}
   s=e
  }
  surface(p,walls[(n+(d<0?1:0))%2],faces)
 };
 buildings(1);
 if([8,9,10,11,12,20,21,22,23,24,25,31,32,33,34,35].includes(n)){
    buildings(-1);strip(p,pavers,-23,-9.66,.15,start,L,4)
 }
 const near=(s)=>stops.some(b=>abs(s-b.s)<13)||lights.some(b=>abs(s-b)<5)||[57,241,435,640,887,1113].some(b=>abs(s-b)<8);
 for(let j=0;j<2;j++){
  let s=start+6+j*21;
  if(!near(s)){tree(p,6.92,s,7+rng(j)*3);box(at(details,s,6.92),0x554535,0,.15,0,.94,.058,.94)}
  if(j===0||n%3===0)tree(p,-7.96,s+4,7.92+rng(j+2)*3);
  if(j===0&&!near(s+5))lamp(at(details,s+5,6.14),1);
  if(j===1){lamp(at(details,s,-6.043),-1);let m=at(details,s-3,-8.4);m.rotation.y+=PI/2;bench(m)}
  if(!near(s+3))for(let q of [-.64,0,.64]){
   let a=at(details,s+3+q,5.97);cyl(a,post,0,.512,0,.059,.714,.08,7);cyl(a,paint,0,.795,0,.068,.057,.068,7)
  }
 }
 for(let b of stops)if(b.s>=start&&b.s<start+L)stop(details,b);
 batch(details);
}
function makeCar(p,van,id,player=false){
 if(van&&!player)id%=3;
 const g=group(p),body=vehicle(van,id);body.rotation.y=-PI/2;g.add(body);
 const wheels=[];body.traverse(m=>{if(m.name==='wheel')wheels.push(m)});
 blob(g,0,.037,0,van?3.67:3.1,van?9.72:6.42);
 const doors=[];if(player){g.scale.z=[1,.91,1.075][id];g.scale.y=[1,.988,1.053][id];sign(g,fleet[id].plate,-.343,.812,3.54,.606,.126,"#dddeda","#171e28");}
 if(van)for(let side of [-1,1]){
  let door=group(g,1.085*side,0,-.807);doors.push(door);
  box(door,fleet[id].color,0,.877,0,.065,1.012,.869,.023);
  box(door,0x162630,side*.035,1.093,0,.023,.143,.87);
  box(door,0x192224,0,1.77,0,.045,.895,.88,.021);
  box(door,0x182028,side*.04,.938,-.25,.043,.051,.226,.022);
  box(door,0x121c20,side*.028,.376,0,.076,.066,.875);
  batch(door)
 }
 const brakes=group(g);
 let mat=new T.MeshBasicMaterial({color:0xff2f1b});
 for(let d of [-1,1])plane(brakes,mat,d*(van?.949:.672),van?1.13:.72,van?3.519:2.178,van?.117:.26,van?.284:.076);
 if(player)plane(brakes,mat,0,2.164,3.438,.5,.051);
 const blinkers=[];
 if(player)for(let d of [-1,1]){
   let a=group(g);blinkers.push(a);const amb=new T.MeshBasicMaterial({color:0xffb71c});
   plane(a,amb,d*.942,1.045,3.53,.133,.123);
   plane(a,amb,d*.828,.907,-3.41,.161,.109,PI);
   plane(a,amb,d*1.088,.96,-2.66,.15,.083,d*PI/2)
 }
 return {g,body,brakes,blinkers,place(s,x,angle,roll,brake=0,open=0){
   g.position.set(x,.016,-s);g.rotation.y=-angle;brakes.visible=!!brake;
   if(van)doors[1].position.z=-.807+open*1.083;
   for(let a of wheels)a.rotation.z=roll/(van?.406:.321)*Math.sign(a.position.z)
 }}
}

export function town(scene){
 scene.background=new T.Color(0xebe0c5);
 scene.fog=new T.FogExp2(0xf5dfc1,.0078);
 const dome=sky(scene),sun=new T.DirectionalLight(0xffe5bc,2.98);
 scene.add(new T.HemisphereLight(0xfff6ea,0xe5d4ca,1.48),sun,sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-29,right:29,top:29,bottom:-29,near:.3,far:142});
 sun.shadow.normalBias=.021;sun.shadow.bias=-.00013;sun.shadow.camera.updateProjectionMatrix();
 const segments=[],signals=lights.map(s=>trafficLight(scene,s));
 for(let n=0;n<37;n++){let g=group(scene),s=(n-3)*42;block(g,s,n);segments.push({g,s})}
 const buses=fleet.map((_,i)=>makeCar(scene,true,i,true)),traffic=[],riders=[];
 let bus=buses[0];
 for(let i=0;i<15;i++){
  let h=human(i),floor=blob(scene,0,.164,0,1.14,.92);scene.add(h.root);riders.push({...h,floor})
 }
 function pose(i,s,x,vx,vz,rot,dt,t,y=.15,wave=false){
  let a=riders[i];a.root.visible=a.floor.visible=true;
  a.pose({x,z:-s,rot,vx,vz,wave},dt,-1,t);a.root.position.y+=y;a.floor.position.set(x,y>.14?.167:.042,-s)
 }
 function passengers(sim,dt){
  for(let r of riders)r.root.visible=r.floor.visible=false;
  let {s,x,angle,jobs,stop,clock,t}=sim;
  let ds=s+.796*bus.g.scale.z*cos(angle)-1.04*sin(angle),dx=x+1.04*cos(angle)+.796*bus.g.scale.z*sin(angle);
  const queue=(i)=>{let z=stop.s+2.6+i*.88;return [z,curve(z)+6.49+.45*(i%2)]};
  if(jobs)for(let j of jobs){
   let a=clamp((clock-j.start)/(j.end-j.start),0,1),exit=j.leaving;
   if(exit?a<=0:a>=1)continue;
   let [es,ex]=exit?[ds-3.1,curve(ds-3.1)+7.01+j.i%2*.45]:queue(j.i);
   let k=exit?a:1-a;
   let sx=ease(dx,ex,Math.pow(k,.64)),ss=ease(ds,es,k);
   let rot=Math.atan2(ex-dx,ds-es)+(exit?0:PI),speed=a>0&&a<1?2.14:0;
   if(exit&&a>=1){let u=clock-j.end;ss-=u*1.32;sx=curve(ss)+7.01+j.i%2*.45;rot=0;speed=1.4;if(u>6)continue}
   pose(j.actor,ss,sx,speed*sin(rot),speed*cos(rot),rot,dt,t,k<.14?.33-k*1.35:sx-curve(ss)<5.6?.02:.15)
  }
  else if(sim.dist<95)sim.queue.forEach((a,i)=>{
   let [z,xx]=queue(i);pose(a.id,z,xx,0,0,-1.23,dt,t,.15,!!sim.hail)
  });
  for(let i=0;i<15;i++)if(!riders[i].root.visible){
   let d=i%2?-1:1,k=(i*24.68+t*1.27*d+60)%180;
   let z=k+180*Math.floor((s-k+94)/180),xx=curve(z)+(d===1?-7.01:9.32);
   if(abs(z-s)>70||(d<0&&abs(z-s)<13&&sim.stage!=='drive')||stops.some(b=>abs(z-b.s)<7&&d<0))continue;
   pose(i,z,xx,0,-d*1.56,d>0?PI-yaw(z):-yaw(z),dt,t)
  }
 }
 return {get bus(){return bus},dome,update(sim,dt){
   bus=buses[sim.choice];for(let b of buses)b.g.visible=b===bus;
   const {s,x,angle,t,door}=sim;
   if(!traffic.length)for(let a of sim.traffic)traffic.push(makeCar(scene,a.van,a.id));
   sun.target.position.set(x,0,-s-9);sun.position.set(x-54,30,-s+13);
   for(let c of segments)c.g.visible=c.s>s-148&&c.s<s+250;
   for(let {s,lamps} of signals){
    let color=colorAt(s,t);for(let i=0;i<6;i++)lamps[i].material.color.setHex(i%3===color?[0xff3022,0xffc521,0x25ff81][color]:0x282421)
   }
   bus.place(s,x,angle,sim.rolling,sim.brake,door);
   bus.blinkers.forEach((m,i)=>m.visible=sim.blink&&(sim.indicator===2||sim.indicator===i*2-1));
   bus.body.rotation.z=clamp(sim.acc*.003,-.019,.018);bus.g.rotation.z=sim.wheel*min(abs(sim.v),14)*.0024;
   sim.traffic.forEach((a,i)=>{
    let c=traffic[i];c.g.visible=a.s>s-112&&a.s<s+200;
    if(c.g.visible)c.place(a.s,curve(a.s)+a.r,yaw(a.s)+(a.dir<0?PI:0),a.s*a.dir,a.v<a.top-.6)
   });
   passengers(sim,dt)
 }}
}
export function driveCamera(cam,sim,mode){
 const {s,x,angle:a,t,v}=sim;let c=cos(a),d=sin(a),spd=abs(v),tilt=sim.wheel*spd*.001;
 const pos=(r,h,l)=>new T.Vector3(x+r*c+l*d,h,-s+r*d-l*c);
 let target,spot,fov;
 if(mode===0){
   let bob=sin(sim.rolling*2)*min(spd,12)*.0014+.001*sin(t*51);
   spot=pos(-.43+sin(sim.lookX)*.065,1.793+bob+sim.jolt*.04*sin(sim.t*61),2.17+.022*(1-cos(sim.lookX)));
   target=pos(-.43+sim.wheel*.55,.08+clamp(sim.acc*.064,-.37,.1),19);
   fov=65+min(2,spd*.15)
 }else if(mode===1){
   spot=pos(1.15,4.12,-9.66);target=pos(.22,1.3,3.85);fov=53;
 }else if(mode===2){
   spot=pos(5.42,2.17,min(5.41,9+sim.dist));spot.x=curve(-spot.z)+9.55;target=pos(.95,1.16,.75);fov=52
 }else{
   spot=pos(0,2.81,-.45);target=pos(0,.44,-13);fov=65
 }
 cam.position.copy(spot);cam.lookAt(target);if(!mode){
   cam.rotation.order='YXZ';
   cam.rotation.set(-.112+clamp(sim.acc*.003,-.029,.015)+sim.lookY,-a-sim.lookX,tilt,'YXZ')
 }
 cam.fov=fov;cam.updateProjectionMatrix()
}
