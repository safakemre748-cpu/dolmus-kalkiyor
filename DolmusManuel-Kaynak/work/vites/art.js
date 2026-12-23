import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PI=Math.PI,cos=Math.cos,sin=Math.sin;
export const dark=0x20273e,cream=0xfff3d7,red=0x9c2521,teal=0x0b999b,yellow=0xffb317,wood=0xaa532e,blue=0x4478c7,glass=0x205069;
const materials=new Map(),geo=new Map(),inks=new Map();
const shared=new T.MeshLambertMaterial({vertexColors:true});
const textile=new T.TextureLoader().load(CLOTH);textile.anisotropy=8;textile.colorSpace=T.SRGBColorSpace;
shared.onBeforeCompile=shader=>{
 shader.uniforms.textile={value:textile};
 shader.vertexShader='varying vec2 woven;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n woven=uv;');
 shader.fragmentShader='uniform sampler2D textile; varying vec2 woven;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(woven.x>0.) {
 vec3 value=texture2D(textile,woven).rgb;
 if((woven.x<.5 && woven.y>.5)||(woven.x>.5&&woven.y<.5)) diffuseColor.rgb=value*1.31;
 else diffuseColor.rgb*=.22+3.45*value;
 }`);
};
export function fabric(m,k){m.userData.fabric=k;return m}
function shape(k,fn){if(!geo.has(k))geo.set(k,fn());return geo.get(k)}
export function group(p,x=0,y=0,z=0){let g=new T.Group();if(p)p.add(g);g.position.set(x,y,z);return g}
function mesh(p,g,color,x,y,z){
 if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));
 const m=new T.Mesh(g,materials.get(color));p.add(m);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m
}
export function box(p,c,x,y,z,w,h,d,r=0){
 if(r)return mesh(p,shape([w,h,d,r].join(','),()=>new RoundedBoxGeometry(w,h,d,1,r)),c,x,y,z);
 const m=mesh(p,shape('box',()=>new T.BoxGeometry()),c,x,y,z);m.scale.set(w,h,d);return m
}
export function ball(p,c,x,y,z,w,h=w,d=w,n=12){
 const m=mesh(p,shape('b'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.72))),c,x,y,z);m.scale.set(w,h,d);return m
}
export function cyl(p,c,x,y,z,r,h,s=r,n=14){
 const m=mesh(p,shape('c'+n+'-'+r/s,()=>new T.CylinderGeometry(r/s,1,1,n)),c,x,y,z);m.scale.set(s,h,s);return m
}
export function ring(p,c,x,y,z,r,a){
 return mesh(p,shape('t'+r+':'+a,()=>new T.TorusGeometry(r,a,7,24)),c,x,y,z)
}
export function line(p,c,from,to,w){
 const a=new T.Vector3(...from),b=new T.Vector3(...to),center=a.clone().lerp(b,.5),m=cyl(p,c,center.x,center.y,center.z,w,a.distanceTo(b),w,8);
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());return m
}
export function sign(p,text,x,y,z,w,h,bg='#152538',fg='#ffffff',rot=0){
 const key=[text,w,h,bg,fg].join('|');
 if(!inks.has(key)){
  const can=document.createElement('canvas'),c=can.getContext('2d');can.width=768;can.height=Math.round(768*h/w);
  c.fillStyle=bg;c.fillRect(0,0,768,can.height);c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;
  c.font='900 '+Math.floor(can.height*.74)+'px "Arial Black", "Segoe UI", sans-serif';
  c.fillText(text,384,can.height*.496,710);
  const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  inks.set(key,new T.MeshBasicMaterial({map,transparent:true}))
 }
 const m=new T.Mesh(shape('label',()=>new T.PlaneGeometry(1,1)),inks.get(key));p.add(m);m.scale.set(w,h,1);m.position.set(x,y,z);m.rotation.y=rot;return m
}
export function batch(g,shade=true){
 g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert(),arr=[],drop=[];
 g.traverse(m=>{
  if(!m.isMesh||m.material.map||m.material.vertexColors||m.material.transparent)return;
  const b=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
  const old=b.getAttribute('uv'),uvs=new Float32Array(b.attributes.position.count*2).fill(-1);
  const k=m.userData.fabric;
  if(k&&old)for(let j=0;j<old.count;j++){
   let u=old.getX(j),v=old.getY(j);
   uvs[j*2]=(k===2||k===4?.5:0)+.009+u*.482;uvs[j*2+1]=(k<3?.5:0)+.009+v*.482;
  }
  b.setAttribute('uv',new T.BufferAttribute(uvs,2));
  const a=new Float32Array(b.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3)m.material.color.toArray(a,i);
  b.setAttribute('color',new T.BufferAttribute(a,3));b.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));
  arr.push(b);drop.push(m);
 });
 if(!arr.length)return g;
 for(let m of drop)m.removeFromParent();
 const obj=new T.Mesh(mergeGeometries(arr),shared);obj.castShadow=shade;obj.receiveShadow=true;
 for(let a of arr)a.dispose();g.add(obj);
 const empty=[];g.traverse(o=>{if(o!==g&&o.isGroup&&!o.children.length)empty.push(o)});
 for(const m of empty)m.removeFromParent();return g
}
