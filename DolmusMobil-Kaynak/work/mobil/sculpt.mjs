import * as T from 'three';
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js';
import fs from 'node:fs';
const N=142,step=1.95,offset=[-2,-39,63];
const mc=new MarchingCubes(N,new T.MeshBasicMaterial(),false,false,180000);
const F=mc.field;mc.isolation=0;F.fill(-999);
const {min,max,sqrt,abs,cos,sin,PI}=Math;
const blend=(a,b,k)=>max(a,b)+max(0,k-abs(a-b))**2/(4*k);
function tube(a,b,k,sc=[1,1,1]){
 let bounds=[0,1,2].map(i=>{
  const r=(max(a[3],b[3])+k+8)*sc[i];
  return [max(0,Math.floor((min(a[i],b[i])-r-offset[i])/step+N/2)),min(N-1,Math.ceil((max(a[i],b[i])+r-offset[i])/step+N/2))]
 });
 let dx=(b[0]-a[0])/sc[0],dy=(b[1]-a[1])/sc[1],dz=(b[2]-a[2])/sc[2],rr=b[3]-a[3],u=1/(dx*dx+dy*dy+dz*dz||1);
 for(let z=bounds[2][0];z<=bounds[2][1];z++)for(let y=bounds[1][0];y<=bounds[1][1];y++)for(let x=bounds[0][0];x<=bounds[0][1];x++){
  let X=((x-N/2)*step+offset[0]-a[0])/sc[0],Y=((y-N/2)*step+offset[1]-a[1])/sc[1],Z=((z-N/2)*step+offset[2]-a[2])/sc[2];
  let t=min(1,max(0,(dx*X+dy*Y+dz*Z)*u));
  const d=a[3]+rr*t-sqrt((X-t*dx)**2+(Y-t*dy)**2+(Z-t*dz)**2);
  let j=x+N*(y+N*z);F[j]=blend(F[j],d,k)
 }
}
function chain(pts,k,sc){for(let j=1;j<pts.length;j++)tube(pts[j-1],pts[j],k,sc)}
// Four metacarpals spread from the wrist, with curved phalanges behind the rim.
for(let f=0;f<4;f++){
 let y=[39,10,-16,-40][f],x=[10,16,14,7][f],z=[43,47,45,40][f],r=[13.4,13.65,12.7,11.1][f];
 tube([7+f*7,-74+f*2,106,17],[x,y,z,14.7-f*.58],6.4,[1.19,1,1.11]);
 tube([x,y,z+3,r],[x+1,y+1,z+5,r*.96],3);
 let j=y-3,d=[0,2,1,-3][f],tip=[-9,-18,-13,0][f];
 chain([[x,y,z,r+.6],[28+d,y+2,33,r],[39+d,y+1,17,r*.94],[41+d,y,4,r*.9],[36+d,j,-15,r*.85],[24+d,j,-30,r*.81],[8,j,-36,r*.77],[tip,j+1,-32,r*.77]],1.72);
}
tube([-5,25,49,19],[3,-45,63,23],12,[1.11,1,.96]);
tube([12,-27,69,24],[18,-69,99,31],11,[1.17,1,1.08]);
tube([18,-69,99,31],[21,-99,132,32],11,[1.22,1,1.01]);
tube([-11,-51,67,18],[-22,-12,46,21],9,[1,1.16,.91]);
chain([[-18,-24,59,21],[-28,-6,43,18.5],[-36.7,13,37,15.7],[-39,31,28,15.2],[-37,47,21,14.3],[-34.5,53,17,12.3]],6.2);
mc.update();
let g=mc.geometry,p=g.attributes.position,n=g.attributes.normal;
let distinct=new Map,buf=[],idx=[];
for(let i=0;i<mc.count;i++){
 let [x,y,z]=[0,1,2].map(a=>p.array[i*3+a]*N*step/2+offset[a]);
 let id=[x,y,z].map(v=>Math.round(v*100)).join(',');
 if(!distinct.has(id)){
  distinct.set(id,distinct.size);
  let ar=x+307;let xx=ar*cos(y/307)-307,yy=ar*sin(y/307);
  buf.push(xx,yy,z);
 }
 idx.push(distinct.get(id))
}
let raw=Buffer.alloc(4+buf.length*2+idx.length*2);raw.writeUInt32LE(distinct.size);
for(let i=0;i<buf.length;i++)raw.writeInt16LE(Math.round(buf[i]*100),4+i*2);
for(let i=0;i<idx.length;i++)raw.writeUInt16LE(idx[i],4+buf.length*2+i*2);
console.log(distinct.size+' vertices, '+mc.count/3+' triangles');fs.writeFileSync('palm.bin',raw)
