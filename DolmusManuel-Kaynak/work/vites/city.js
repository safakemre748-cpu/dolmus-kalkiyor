import * as T from 'three';
import {fleet} from './route.js';
import {box,ball,line,cyl,batch,group,sign,ring} from './art.js';
const {sin,cos,PI,abs,random:r}=Math;
const loader=new T.TextureLoader();
function tex(url){
 let t=loader.load(url);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
const vanMap=tex(VAN),sedanMap=tex(CAR);
const ink=0x212326,gray=0x5b5c59;
const cache={};
export function vehicle(v,s=0){
 const key=String(v)+s;if(cache[key])return cache[key].clone();
 const root=group(),pos=[],uv=[],idx=[];
 const map=v?vanMap:sedanMap;
 const mat=new T.MeshStandardMaterial({map,roughness:.49,metalness:.12,side:T.DoubleSide});
 if(v&&s!==0){
   mat.onBeforeCompile=sh=>{sh.uniforms.paint={value:new T.Color(fleet[s].color)};
    sh.fragmentShader='uniform vec3 paint;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n vec3 org=diffuseColor.rgb; float mask=smoothstep(.018,.085,org.g-org.b*1.3)*smoothstep(.16,.42,org.r-org.b);diffuseColor.rgb=mix(org,paint*(org.r*.93+.09),mask);')
   };
   mat.customProgramCacheKey=()=>'van'+s
 }
 if(!v&&s!==0){
  const tint=['#fff','#4075a2','#e6dfd2','#43555d','#bbb49d','#523f40'][s];
  mat.onBeforeCompile=sh=>{sh.uniforms.tint={value:new T.Color(tint)};sh.fragmentShader='uniform vec3 tint;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n if(diffuseColor.r>diffuseColor.g*1.4&&diffuseColor.r>diffuseColor.b*1.28)diffuseColor.rgb=tint*diffuseColor.r*1.68;')};
  mat.customProgramCacheKey=()=>tint
 }
 const layers=v?[
 [436,111,1423,1.015,946,934],[418,88,1434,1.047,929,916],[380,86,1438,1.07,884,874],
 [337,94,1438,1.065,836,830],[298,111,1434,1.06,803,789],[257,138,1433,1.04,759,748],
 [229,198,1430,1.035,732,721],[211,251,1429,1.017,709,698],
 [154,302,1424,.974,653,647],[77,383,1421,.904,582,570],[53,412,1413,.883,559,550],[34,467,1394,.821,540,538]
 ]:[[395,104,1430,.822,913,912],[357,85,1461,.86,887,882],[315,63,1482,.868,838,839],[296,88,1461,.842,813,820],[241,99,1461,.84,756,764],[217,129,1462,.826,740,736],[189,244,1452,.803,706,701],[170,482,1408,.79,678,676],[151,515,1266,.764,658,655],[32,671,1127,.59,545,534],[20,731,1063,.554,527,528]];
 const X=a=>v?(a-760)*.00517:(a-773)*.0031;
 const Y=b=>v?(498-b)*.00517:(494-b)*.0031;
 function vertex(a,u,w){pos.push(...a);uv.push(u/1536,1-w/1024)}
 function face(points,coords){
  let n=pos.length/3;for(let i=0;i<4;i++)vertex(points[i],...coords[i]);
  idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 for(let j=1;j<layers.length;j++){
  const A=layers[j-1],B=layers[j];
  const point=(q,side,rear)=>[X(q[rear?2:1]),Y(q[0]),q[3]*side];
  for(let side of [1,-1]){
   face([point(A,side,0),point(A,side,1),point(B,side,1),point(B,side,0)],[[A[1],A[0]],[A[2],A[0]],[B[2],B[0]],[B[1],B[0]]])
  }
  for(let rear of [0,1]){
   let mid=v?rear?1081:449:rear?1145:388;
   let U=(q,s)=>[mid+s*q[3]*(rear?-1:1)*(v?189:326),q[rear+4]];
   face([point(A,-1,rear),point(A,1,rear),point(B,1,rear),point(B,-1,rear)],[U(A,-1),U(A,1),U(B,1),U(B,-1)])
  }
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();
 const shell=new T.Mesh(geom,mat);shell.castShadow=shell.receiveShadow=true;root.add(shell);
 let top=layers.at(-1),roof=box(root,v?fleet[s].color:[0xa42720,0x405c72,0xcdcabc,0x354145,0x857b70,0x4a3f37][s],X((top[1]+top[2])*.5),Y(top[0])-.018,0,X(top[2])-X(top[1])+.043,.094,top[3]*2+.052,.045);
 box(root,0x191c20,.05,v?.349:.264,0,v?6.48:3.788,.166,v?1.925:1.534,.06);
 if(v){
  if(s===1){
    box(root,0x243338,.55,2.55,0,2.42,.135,1.55,.052);
    for(let k=0;k<5;k++)box(root,0x9da4a0,-.52+k*.526,2.633,0,.062,.062,1.48,.023);
    box(root,0x252727,-3.49,.527,0,.125,.12,1.903,.055)
  }
  if(s===2){
    box(root,0xd5d5ca,.417,2.57,0,2.389,.326,1.43,.127);
    for(let k=0;k<8;k++)box(root,0x34383c,1.609,2.587,-.5+k*.14,.021,.133,.071);
    for(let w of [-1,1])box(root,0x1d3342,.23,2.411,w*.87,4.27,.141,.08,.038)
  }
  box(root,0xffba1a,-1.42,2.498,0,.31,.248,1.053,.052);
  sign(root,'DOLMUŞ',-1.58,2.502,0,.946,.207,'#ffbb17','#181819',-PI/2);
  for(let i=0;i<4;i++)box(root,fleet[s].color,.67,2.457,-.51+i*.34,3.832,.039,.051,.014);
  for(let j=0;j<3;j++)box(root,ink,-.802,.375+j*.161,-1.049,.771,.045,.188);
  line(root,0xd79d19,[-1.126,.51,-1.103],[-1.126,1.61,-1.103],.019)
 }
 for(let side of [-1,1]){
  let x=v?-2.19:-.597,y=v?1.452:1.042,z=v?1.219:.979;
  line(root,ink,[x,y-.043,z*side],[x,y-.094,(z-.279)*side],.034);
  box(root,ink,x,y,z*side,v?.201:.148,v?.338:.154,v?.227:.221,.068);
  for(let a of v?[269,1184]:[324,1174]){
   let rad=v?.406:.321,zz=v?1.016:.832;
   cyl(root,0x17191b,X(a),rad,zz*side,rad,.23,rad,28).rotation.x=PI/2;
   const disc=new T.CircleGeometry(rad,32),u=disc.getAttribute('uv');
   for(let h=0;h<u.count;h++)u.setXY(h,(a+(u.getX(h)-.5)*(v?146:198))/1536,1-((v?422:391)+(0.5-u.getY(h))*(v?146:198))/1024);
   let hub=new T.Mesh(disc,mat);root.add(hub);hub.name="wheel";hub.position.set(X(a),rad,(zz+.116)*side);
   if(side===-1)hub.rotation.y=PI;
  }
 }
 batch(root);cache[key]=root;return root.clone()
}
