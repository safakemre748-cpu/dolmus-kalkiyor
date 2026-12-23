import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {driver} from './hands.js';
import {interior} from './interior.js';
import {clamp,sin,cos,PI} from './route.js';
export function cockpit(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,16/9,.018,11);
 const target=(w,h)=>new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 const mirror=target(448,164),side=target(172,244),back=new T.PerspectiveCamera(43,448/164,.06,440);
 const cab=interior(scene,mirror.texture,side.texture);
 const pivot=new T.Group(),rig=new T.Group();
 scene.add(pivot);pivot.add(rig);pivot.position.set(0,-.313,-.515);pivot.rotation.x=-.235;
 pivot.scale.setScalar(.000678);rig.position.set(-686,-2,-72);
 const can=document.createElement('canvas');can.width=850;can.height=346;
 const c=can.getContext('2d');c.scale(2,2);
 const gauges=new T.CanvasTexture(can);gauges.colorSpace=T.SRGBColorSpace;gauges.minFilter=T.LinearFilter;gauges.generateMipmaps=false;
 const face=new T.Mesh(new T.PlaneGeometry(.399,.162),new T.MeshBasicMaterial({map:gauges,transparent:true,alphaTest:.1,depthWrite:false}));
 cab.gauge.add(face);
 const wheel=new T.Group();rig.add(wheel);wheel.position.set(686,2,72);
 const texCan=document.createElement('canvas');texCan.width=512;texCan.height=512;
 let noise=texCan.getContext('2d'),pixels=noise.createImageData(512,512);
 for(let i=0;i<pixels.data.length;i+=4){let k=Math.random()*213;pixels.data.set([k,k,k,255],i)}
 noise.putImageData(pixels,0,0);
 const grain=new T.CanvasTexture(texCan);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(6,1);
 const leather=new T.MeshStandardMaterial({color:0x282829,bumpMap:grain,bumpScale:.34,roughness:.61});
 const metal=new T.MeshStandardMaterial({color:0x888786,roughness:.34,metalness:.39});
 function part(geo,mat,x,y,z,rot=0){
  let m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.z=rot;wheel.add(m);return m
 }
 part(new T.TorusGeometry(307,25,21,104),leather,0,0,0);
 part(new T.TorusGeometry(307,26.5,16,6,.067),new T.MeshStandardMaterial({color:0xffc236}),0,0,0,PI/2-.0335);
 part(new T.TorusGeometry(291,1.45,5,110),new T.MeshStandardMaterial({color:0x403c35}),0,0,19.21);
 for(let s of [-1,1]){
  part(new RoundedBoxGeometry(245,71,36,3,16),leather,s*183,4,-2,s*.173);
  part(new RoundedBoxGeometry(147,10,27,2,4),metal,s*199,32,5,s*.172);
  part(new RoundedBoxGeometry(91,41,10,2,5),new T.MeshStandardMaterial({color:0x131419}),s*188,0,20,s*.172);
  for(let j=0;j<3;j++)part(new RoundedBoxGeometry(24,30,8,2,3),leather,s*(157+j*30),-5+j*5,25,s*.172)
 }
 part(new RoundedBoxGeometry(84,255,30,3,10),leather,0,-180,0);
 part(new RoundedBoxGeometry(277,182,61,5,29),metal,0,-6,9);
 part(new RoundedBoxGeometry(269,176,65,6,29),leather,0,-7,10);
 part(new T.TorusGeometry(30,3,8,52),metal,0,20,46);
 let light=new T.DirectionalLight(0xffe2b8,2.56);light.position.set(6,4,3);scene.add(light,new T.HemisphereLight(0xfff9e8,0x756c61,1.17));
 function dial(x,y,r,value,end,step,label){
  c.save();c.translate(x,y);c.lineCap='round';let g=c.createLinearGradient(0,-r,0,r);
  g.addColorStop(0,'#858278');g.addColorStop(.5,'#292a2b');g.addColorStop(1,'#aca392');
  c.strokeStyle=g;c.lineWidth=3.6;c.beginPath();c.arc(0,0,r,0,7);c.stroke();
  c.fillStyle='#141719';c.fill();
  c.textAlign='center';c.textBaseline='middle';
  c.font='bold 10px Arial';let a=v=>(.75+v/end*1.5)*PI;
  for(let i=0;i<=end*5/step;i++){
   let v=i*step/5,s=sin(a(v)),u=cos(a(v)),b=r-(i%5===0?13:8);
   c.fillStyle=c.strokeStyle=v>.8*end?'#ef6844':'#fff1d5';c.lineWidth=i%5===0?1.75:1;
   c.beginPath();c.moveTo(u*(r-5),s*(r-5));c.lineTo(u*b,s*b);c.stroke();
   if(i%5===0)c.fillText(v,(r-24)*u,(r-24)*s)
  }
  c.font='9px Arial';c.fillStyle='#c7c3b8';c.fillText(label,0,25);
  c.rotate(a(value));c.fillStyle='#ff4525';c.beginPath();c.moveTo(-12,-2.5);c.lineTo(r-9,-.6);c.lineTo(r-9,.6);c.lineTo(-12,2.5);c.fill();c.fillStyle='#4b4743';c.beginPath();c.arc(0,0,7,0,7);c.fill();c.restore()
 }
 const pose=driver(rig);let mirrorTick=0;
 let last='';
 return {draw(gl,road,world,sim,rpm,cam,dt){
   const {angle,s,x,kph,reverse}=sim;
   const old=world.dome.position.clone(),u=sin(angle),w=cos(angle);
   function reflect(dst,right,forward,offset,aspect,fov){
    back.position.set(x+right*w+forward*u,right?1.69:2.09,-s+right*u-forward*w);
    back.lookAt(x-18*u+offset*w,1.23,-s+18*w+offset*u);
    back.aspect=aspect;back.fov=fov;back.updateProjectionMatrix();
    world.dome.position.copy(back.position);
    gl.setRenderTarget(dst);gl.clear();gl.render(road,back)
   }
   if(mirrorTick++%3===0||sim.t<.12){reflect(mirror,0,-3.51,0,448/164,44);
   if(sim.lookX<.23)reflect(side,-1.24,2.35,-3.45,172/244,52);}
   gl.setRenderTarget(null);world.dome.position.copy(old);
   const sig=[kph,Math.round(rpm/50),sim.gear,sim.engine].join('-');
   if(last!==sig){
    last=sig;c.clearRect(0,0,425,173);
    dial(94,89,68,rpm/1000,6,1,'x1000');dial(333,89,69,kph,140,20,'km/h');
    c.fillStyle='#29251d';c.fillRect(172,52,82,61);
    c.textAlign='center';c.fillStyle='#ffb34f';c.font='bold 26px Consolas';c.fillText(kph,213,82);
    c.font='bold 12px Consolas';c.fillText(!sim.engine?'STOP':sim.label+'   km/h',213,103);
    gauges.needsUpdate=true
   }
   wheel.rotation.z=-sim.wheel*.765;
   cab.update(sim,dt);
   const point=rig.worldToLocal(cab.handPoint.clone());
   pose(wheel.rotation.z,sim.t,point,cab.reach);
   camera.fov=cam.fov;camera.aspect=cam.aspect;camera.updateProjectionMatrix();
   camera.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),angle).multiply(cam.quaternion);
   camera.position.set(sin(sim.lookX)*.065,clamp(-sim.acc*.001,-.005,.006),-.022*(1-cos(sim.lookX)));
   gl.clearDepth();gl.render(scene,camera)
 }}
}
