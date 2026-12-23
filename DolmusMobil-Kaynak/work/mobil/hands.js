import * as T from 'three';
const {sin,cos,min,max,PI}=Math;
const V=(...xyz)=>new T.Vector3(...xyz);
const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x));
function palm(){
 const raw=Uint8Array.from(atob(PALM),c=>c.charCodeAt(0)).buffer;
 const count=new Uint32Array(raw,0,1)[0],xyz=new Int16Array(raw,4,count*3),indices=new Uint16Array(raw,4+count*6);
 const geom=new T.BufferGeometry();
 const pos=Float32Array.from(xyz,v=>v*.01),joints=[],weights=[],color=[];
 for(let i=0;i<count;i++){
  let [x,y,z]=pos.subarray(i*3,i*3+3),w=smooth((z-48)/68)*smooth((36-y)/64);
  joints.push(0,1,0,0);weights.push(1-w,w,0,0);
  let rim=Math.sqrt(x*x+z*z);
  let ao=.46+.54*smooth((rim-27)/27);
  let red=.11*smooth((x-16)/19)+.08*smooth((-x-32)/9);
  let salt=.02*sin(x*33+y*91+z*77)+.017*cos(x*.19+y*.22)*sin(y*.35+z*.21);
  let c=new T.Color(0xd79c7d).multiplyScalar(ao);
  c.r*=1+red+salt;c.g*=1-red*.4+salt;c.b*=1-red*.5+salt;color.push(c.r,c.g,c.b)
 }
 geom.setAttribute('position',new T.BufferAttribute(pos,3));geom.setIndex(new T.BufferAttribute(indices,1));geom.computeVertexNormals();
 geom.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));geom.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));geom.setAttribute('color',new T.Float32BufferAttribute(color,3));
 return geom
}
function weave(){
 let c=document.createElement('canvas');c.width=c.height=256;let ctx=c.getContext('2d'),img=ctx.createImageData(256,256);
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
   let a=i%6<2?60:125;let v=a+Math.random()*48+22*cos((j+i%5)*PI);
   img.data.set([v,v,v,255],(j*256+i)*4)
 }
 ctx.putImageData(img,0,0);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.45,2.5);return t
}
function skin(){
 let mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.715});
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 skinLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n skinLocal=position;');
  s.fragmentShader=`varying vec3 skinLocal;
  float pores(vec3 p){return fract(sin(dot(floor(p),vec3(16.95,5.734,9.444)))*3957.83);}
  float lines(float m){return exp(-m*m*.7);}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 q=skinLocal;
  float pore=pores(q*1.27);
  float crease=0.;
  float k=q.x-.14*q.z+.005*pow(abs(mod(q.y+4.,28.)-14.),2.)+.23*sin(q.y*1.4);
  crease+=(lines(k-15.)+.48*lines(k-19.)+.31*lines(k-11.))*smoothstep(33.,53.,q.z)*(1.-smoothstep(34.,51.,abs(q.y)));
  float d=q.y+q.x*.11+.6*sin(q.x*.25);
  crease+=(lines(d-22.)+.55*lines(d-25.))*smoothstep(26.,37.,-q.x);
  float fingers=lines((mod(q.y-9.+.11*q.x,26.)-13.)*.45)*smoothstep(17.,30.,q.x);
  float vein=lines((q.x-3.-.12*q.y-3.1*sin(.12*q.y))*.35)*smoothstep(54.,95.,q.z);
  diffuseColor.rgb*=1.015+.092*(pore-.5)-.26*crease-.26*fingers+.04*sin(dot(q,vec3(.34,.16,.19)));
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.73,.95,.98),vein*.7);
  `);
 };
 return mat
}
export function driver(scene){
 const shape=palm(),dermis=skin(),fabric=weave();
 let fleece=new T.MeshStandardMaterial({color:0x364760,bumpMap:fabric,bumpScale:.7,roughness:.89});
 let cuffMat=new T.MeshStandardMaterial({color:0x243040,bumpMap:fabric,bumpScale:1.2,roughness:.96});
 function add(parent,geometry,material,x,y,z){
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m
 }
 function wristWatch(sleeve){
  let band=new T.MeshStandardMaterial({color:0x271c18,bumpMap:fabric,bumpScale:.45,roughness:.65});
  const steel=new T.MeshStandardMaterial({color:0xbcb6a8,roughness:.27,metalness:.46});
  const shadow=new T.MeshStandardMaterial({color:0x393b3d,roughness:.39,metalness:.41});
  const dial=new T.MeshStandardMaterial({color:0x142026,roughness:.28});
  const ivory=new T.MeshStandardMaterial({color:0xfff3d2,roughness:.43});
  const ring=(parent,mat,r,w,z)=>add(parent,new T.TorusGeometry(r,w,8,48),mat,0,0,z);
  let strap=add(sleeve,new T.CylinderGeometry(44.8,44.8,27,52,1,true),band,0,0,-4);
  strap.rotation.x=PI/2;
  for(let z of [-16,8])ring(sleeve,shadow,44.4,.85,z);
  let bezel=new T.Group();sleeve.add(bezel);
  let face=new T.Group();bezel.add(face);face.position.set(0,42,-3);face.rotation.x=-PI*.5;
  let disk=(mat,r,h,z)=>{let o=add(face,new T.CylinderGeometry(r,r,h,48),mat,0,0,z);o.rotation.x=PI/2};
  for(let side of [-1,1]){
   add(face,new T.BoxGeometry(28,7,6),steel,0,side*23,0);
   add(face,new T.BoxGeometry(24,9,5),band,0,side*25,1)
  }
  disk(shadow,25,8,2);disk(steel,25.8,4.6,5);ring(face,steel,24,1.8,7.69);
  disk(dial,22.3,1.2,7.53);ring(face,shadow,21.3,.64,8.5);
  let d=document.createElement('canvas');d.width=d.height=256;let ctx=d.getContext('2d');
  ctx.translate(128,128);ctx.fillStyle='#172832';ctx.fillRect(-128,-128,256,256);
  for(let i=0;i<60;i++){ctx.fillStyle=i%5?'#afa89b':'#fff6e4';ctx.fillRect(i%5?-1:-3,-123,i%5?2:6,i%5?8:19);ctx.rotate(PI/30)}
  ctx.fillStyle='#f9ebce';ctx.font='bold 17px Arial';ctx.textAlign='center';ctx.fillText('12',0,-79);ctx.fillText('6',0,91);
  let t=new T.CanvasTexture(d);t.colorSpace=T.SRGBColorSpace;
  add(face,new T.CircleGeometry(20.9,44),new T.MeshStandardMaterial({map:t,roughness:.56}),0,0,8.9);
  const hands=[ivory,ivory,new T.MeshStandardMaterial({color:0xbb4521})].map((m,i)=>{
   let pivot=new T.Group();face.add(pivot);let r=[10,15,17][i];add(pivot,new T.BoxGeometry([1.85,1.1,.58][i],r+4,.42),m,0,r*.5-2,9.2+i*.48);return pivot
  });
  disk(steel,1.8,1.4,10.4);
  return (dir,time)=>{
   let n=V(0,0,1).applyQuaternion(sleeve.quaternion.clone().invert());
   bezel.rotation.z=Math.atan2(n.y,n.x)-PI/2-.13;
   const t=17*3600+32*60+time;
   hands[0].rotation.z=2*PI*t/43200;hands[1].rotation.z=2*PI*t/3600;hands[2].rotation.z=2*PI*Math.floor(t)/60
  }
 }
 function oneHand(side){
   const mount=new T.Group(),grip=new T.Group();mount.add(grip);mount.scale.x=side;scene.add(mount);
   let base=new T.Bone(),joint=new T.Bone();base.add(joint);joint.position.set(3,-13,63);
   let mesh=new T.SkinnedMesh(shape,dermis);mesh.add(base);mesh.bind(new T.Skeleton([base,joint]));mesh.frustumCulled=false;grip.add(mesh);
   let nail=add(grip,new T.SphereGeometry(1,26,22),new T.MeshStandardMaterial({color:0xedb9a2,roughness:.52}),-42.5,37.35,39.1);
   nail.scale.set(9.4,11.6,2.38);nail.rotation.x=-.43;nail.rotation.z=.10;
   const sleeve=new T.Group();scene.add(sleeve);
   function segment(mat,rows,folds){
     const pos=[],idx=[],uv=[],sides=72;
     for(let j=0;j<rows.length;j++){
      let [depth,r]=rows[j];
      for(let i=0;i<sides;i++){
       let a=i*PI*2/sides,rad=r+folds*(sin(a*12+depth*.032)+.5*cos(4*a-depth*.07)+.13*sin(26*a))+(j>1&&j<rows.length-1?1.32*cos(a*34):0);
       pos.push(cos(a)*rad,sin(a)*rad*.97,depth+folds*1.23*sin(a*3+.05*depth));uv.push(i/sides,depth/104);
       let k=sides*j+i,l=sides*j+(i+1)%sides;
       if(j<rows.length-1)idx.push(k,l,l+sides,k,l+sides,k+sides)
      }
     }
     let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();add(sleeve,g,mat,0,0,0)
   }
   segment(cuffMat,[[-20,24],[-18,39],[-16,46],[-14,48],[-12,49],[-8,48],[-6,46],[6,47],[16,48],[21,49],[22,46],[24,47],[30,48]],.56);
   segment(fleece,[[23,38],[23.5,47],[27,50],[34,55],[44,56],[58,52],[70,54],[77,53],[87,57],[111,55],[152,61],[184,63],[193,60],[221,63],[244,64],[285,68],[340,72],[430,76],[550,82]],2.46);
   const elbow=add(scene,new T.SphereGeometry(1,24,18),fleece,0,0,0);elbow.scale.set(86,88,87);
   const upper=add(scene,new T.CylinderGeometry(110,83,1,24),fleece,0,0,0),shoulder=V(686+side*315,-137,1081);
   const cap=add(scene,new T.SphereGeometry(1,28,21),fleece,shoulder.x,shoulder.y,shoulder.z);cap.scale.set(120,124,127);
   const H=V(0,0,1),watch=side<0?wristWatch(sleeve):null;
   const gearPose=new T.Quaternion().setFromEuler(new T.Euler(-.46,.115,.077,'YXZ'));
   return function update(turn,time,point,progress){
    const travel=side===1?progress:0;
    let a=(side===1?.19:.207)+side*turn;
    const u=travel*travel*(3-2*travel),lift=Math.sin(PI*u);
    mount.position.set(686+side*cos(a)*307,2+sin(a)*307,72);
    grip.quaternion.setFromAxisAngle(H,a);grip.scale.set(1.085,1.02,1.045);
    if(side===1){
     mount.position.lerp(point,u);
     mount.position.y+=lift*103+u*10;
     mount.position.z+=lift*116;
     grip.quaternion.slerp(gearPose,u);
     grip.scale.set(1.085+.105*lift+.094*u,1.02+.06*lift+.058*u,1.045+.08*lift+.015*u)
    }
    let w=-max(-.48,min(1.21,(a-.43)*.87));
    joint.rotation.z=w*(1-u)-.11*u;
    let wrist=V(9,-106,132).sub(joint.position).applyAxisAngle(H,joint.rotation.z).add(joint.position).multiply(grip.scale).applyQuaternion(grip.quaternion);
    wrist.x*=side;wrist.add(mount.position);sleeve.position.copy(wrist);
    const goal=V(686+side*(415+u*55),-303-u*144,659+u*25);
    const axis=shoulder.clone().sub(wrist),dist=axis.length();
    const len=Math.max(519,dist*.535),upLen=Math.max(462,dist*.49);
    axis.normalize();
    const along=(len*len-upLen*upLen+dist*dist)/(2*Math.max(1,dist));
    const plane=goal.clone().sub(wrist);
    plane.addScaledVector(axis,-plane.dot(axis)).normalize();
    goal.copy(wrist).addScaledVector(axis,along).addScaledVector(plane,Math.sqrt(Math.max(0,len*len-along*along)));
    let aim=goal.clone().sub(wrist).normalize();sleeve.scale.set(1.096,1.096,len/534);
    elbow.position.copy(goal);upper.position.copy(goal).lerp(shoulder,.5);upper.scale.y=goal.distanceTo(shoulder)+18;
    upper.quaternion.setFromUnitVectors(V(0,1,0),shoulder.clone().sub(goal).normalize());
    sleeve.quaternion.setFromUnitVectors(H,aim);if(watch)watch(aim,time)
   }
 }
 const left=oneHand(-1),right=oneHand(1);
 return (turn,t,point,progress)=>{left(turn,t,point,0);right(turn,t,point,progress)}
}
