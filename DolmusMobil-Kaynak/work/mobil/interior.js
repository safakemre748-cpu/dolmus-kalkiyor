import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {group,box,cyl,ball,line,batch,sign} from './art.js';
import {human} from './people.js';
import {tex} from './world.js';
import {fleet,clamp,ease,sin,cos,PI} from './route.js';
const half=PI/2;
function surface(parent,g,m,x,y,z){let o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);return o}
function panel(p,m,x,y,z,w,h){return surface(p,new T.PlaneGeometry(w,h),m,x,y,z)}
function plastic(color,grain,roughness=.71){
 let m=new T.MeshStandardMaterial({color,bumpMap:grain,bumpScale:.00123,roughness});
 m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 cabinPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cabinPos=(modelMatrix*vec4(position,1.)).xyz;');
   s.fragmentShader='varying vec3 cabinPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 cp=cabinPos;
    float facing=smoothstep(-.8,-.26,cp.y);
    float sheen=smoothstep(-.78,-.36,cp.x+cp.z*.42-cp.y*.7);
    float speckle=fract(sin(dot(floor(cp*1042.),vec3(11.97,7.312,3.655)))*8537.6);
    float sunlight=smoothstep(.16,.25,cp.x-cp.y*.42+cp.z*.46);
    float shade= .71+.45*smoothstep(.22,.55,abs(cp.x));
    diffuseColor.rgb*=(.66+.42*facing+.16*sheen)*(.83+.29*speckle);
    if(cp.z<-.53)diffuseColor.rgb*=shade*vec3(1.+.66*sunlight,1.+.46*sunlight,1.+.2*sunlight);
  `);
 };
 return m
}
function texture(){
 let c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d'),a=g.createImageData(512,512);
 for(let i=0;i<a.data.length;i+=4){let v=35+Math.random()*180;a.data.set([v,v,v,255],i)}
 g.putImageData(a,0,0);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4.5,2);return t
}
function trim(g,m,x,y,z,w,h,d,r){return surface(g,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)}
function mirrorSurface(p,texture,x,y,z,w,h){
 const m=new T.MeshBasicMaterial({map:texture,color:0xe4ebee});
 let a=panel(p,m,x,y,z,w,h);
 const u=a.geometry.attributes.uv;
 for(let i=0;i<u.count;i++)u.setX(i,1-u.getX(i));
 return a
}
export function interior(scene,mirror,side){
 let grain=texture(),soft=plastic(0x303239,grain),dark=plastic(0x17191c,grain),top=plastic(0x373a3c,grain),shell=plastic(0xe8a828,grain,.48);
 const g=group(scene),fixed=group(g);
 const gray=0x484a49,black=0x151619,silver=0x979995,roof=0x9a9081;
 function frame(from,to,r){line(fixed,black,from,to,r)}
 function post(a,b,r){
  const x=new T.Vector3(...a),y=new T.Vector3(...b),c=x.clone().lerp(y,.5);
  let m=surface(g,new T.CylinderGeometry(r,r*1.15,x.distanceTo(y),14),shell,...c.toArray());
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),x.sub(y).normalize())
 }
 // Cockpit floor, engine cover and front bulkhead.
 box(fixed,0x181b1c,.446,-1.257,1.94,2.16,.11,6.15);
 box(fixed,black,.447,-.906,-.883,2.13,.79,.16);
 trim(g,soft,.45,-.671,-.809,2.102,.504,.399,.072);
 trim(g,top,.45,-.461,-.865,2.122,.128,.392,.043);
 trim(g,top,-.419,-.408,-.865,.36,.128,.392,.036);
 trim(g,top,.873,-.408,-.865,1.261,.128,.392,.036);
 trim(g,dark,.45,-.519,-.687,2.101,.147,.105,.027);
 // Instrument binnacle with a curved hood and a recessed glass dial unit.
 trim(g,dark,0,-.384,-.858,.506,.248,.247,.079);
 trim(g,soft,0,-.270,-.829,.489,.048,.223,.024);
 trim(g,dark,0,-.362,-.8,.47,.204,.124,.052);
 trim(g,plastic(0x090b0d,grain),0,-.341,-.724,.42,.173,.028,.048);
 const gauge=group(g,0,-.339,-.675);gauge.rotation.x=-.24;
 // extend the housing away from the wheel
 const edge=group(fixed);
 for(let j=0;j<3;j++){
  let x=j===0?-.385:j===1?.321:1.29;
  box(edge,0x635f56,x,-.43,-.62,.162,.166,.028,.026);
  box(edge,0x111315,x,-.43,-.602,.148,.149,.02,.018);
  for(let i=0;i<9;i++)box(edge,0x414342,x,-.372-.0144*i,-.585,.119,.007,.022,.002).rotation.x=-.18;
  box(edge,silver,x,-.43,-.568,.039,.012,.015,.004);
  box(edge,black,x+.057,-.516,-.597,.044,.015,.013,.002)
 }
 const stereo=group(fixed,.548,-.485,-.618);stereo.rotation.x=-.14;
 box(stereo,0x272a2d,0,0,0,.279,.294,.12,.019);
 box(stereo,0x121518,0,.062,.062,.245,.096,.015,.008);
 sign(stereo,'FM  95.8     •     17:32',0,.073,.071,.161,.028,'#1f2423','#ffc871');
 for(let i=0;i<6;i++)box(stereo,gray,(i-2.5)*.028,.036,.07,.024,.011,.007,.002);
 for(let x of [-.102,.102]){
   cyl(stereo,0x898c8a,x,.068,.072,.017,.012,.017,24).rotation.x=half;
   cyl(stereo,0x191b1d,x,.068,.081,.014,.016,.014,24).rotation.x=half
 }
 for(let x of [-.078,0,.078]){
   for(let [r,col,z] of [[.036,silver,.064],[.034,0x111213,.069],[.028,gray,.073]])cyl(stereo,col,x,-.051,z,r,.016,r,28).rotation.x=half;
   box(stereo,black,x,-.051,.089,.012,.052,.015,.004).rotation.z=x*7-.3;
   box(stereo,0xdca863,x,-.032,.1,.004,.009,.002);
 }
 box(stereo,0x9b2815,-.001,-.116,.061,.05,.033,.02,.004);
 sign(stereo,'△',0,-.116,.073,.035,.023,'#9b2815','#ffffff');
 trim(g,soft,.999,-.54,-.62,.52,.212,.082,.032);
 box(fixed,0x101319,.99,-.466,-.575,.494,.006,.007);
 box(fixed,black,.99,-.482,-.569,.155,.042,.018,.008);
 box(fixed,0x9a9b98,.99,-.482,-.557,.116,.013,.01,.003);
 // Cash tray with a lip, paper fares and separate metal coins.
 trim(g,dark,.84,-.349,-.772,.389,.039,.178,.018);
 trim(g,plastic(0x1d1c1a,grain),.84,-.326,-.772,.374,.015,.154,.006);
 const paper=tex(DASH);paper.repeat.set(.049,.047);paper.offset.set(.926,.080);
 for(let j=0;j<5;j++){
   let m=panel(g,new T.MeshLambertMaterial({map:paper}),.916,-.315+j*.001,-.788,.154,.081);
   m.rotation.order='YXZ';m.rotation.x=-half;m.rotation.y=-.28+.08*j
 }
 for(let k=0;k<6;k++){
   let x=.703+(k%3)*.043,z=-.795+Math.floor(k/3)*.047;
   cyl(fixed,0xc99651,x,-.316,z,.016,.005,.016,24);cyl(fixed,0xcdc3aa,x,-.313,z,.011,.003,.011,24)
 }
 for(let d of [-1,1]){
  trim(g,plastic(0x182538,grain),d*.122,-.648,-.129,.187,.174,.573,.082).rotation.x=-.08;
 }
 trim(g,plastic(0x23303a,grain),0,-.505,.065,.464,.53,.258,.117);
 // Air outlets inset along the base of the windscreen.
 for(let x of [-.43,.397,.618,.863,1.11,1.325]){
   box(fixed,0x1d1d1b,x,-.342,-.927,.158,.006,.051,.003);
   for(let n=0;n<13;n++)box(fixed,0x494947,x+.069-n*.0115,-.338,-.927,.004,.004,.05)
 }
 for(let j=0;j<2;j++){
   let u=-.32+j*.823;
   frame([u-.116,-.331,-.952],[u+.081,-.315,-.997],.007);
   frame([u-.11,-.311,-.999],[u+.539,-.299,-.995],.008);
   frame([u-.11,-.296,-.999],[u+.539,-.284,-.995],.004)
 }
 // Trims follow the actual window openings, leaving an unobstructed view outside.
 for(let [x,d] of [[-.603,1],[1.496,-1]]){
   post([x,.485,-.467],[x,-.411,-.945],.034);
   frame([x+.033*d,.48,-.465],[x+.036*d,-.405,-.947],.012);
   frame([x,.452,-.436],[x,.452,4.98],.046);
   frame([x,-.418,-.921],[x,-.418,4.98],.048);
   trim(g,soft,x,-.795,2.042,.086,.764,5.98,.028);
   trim(g,dark,x+.026*d,-.424,2.053,.114,.093,5.966,.038);
   for(let z of [.43,1.57,2.67,3.86,4.93]){
    post([x,.483,z],[x,-.441,z],.042);
    box(fixed,black,x+.038*d,.012,z,.021,.858,.068,.008)
   }
   frame([x,.238,-.419],[x,-.42,-.419],.009);
   box(fixed,black,x+.046*d,-.573,-.259,.044,.09,.25,.013);
   box(fixed,silver,x+.075*d,-.573,-.257,.024,.022,.171,.007);
   trim(g,dark,x+.08*d,-.712,-.036,.16,.083,.591,.028);
   trim(g,soft,x+.058*d,-.972,-.099,.144,.24,.755,.024);
   let strap=group(fixed,x+.069*d,.419,.399);
   line(strap,0x262728,[0,0,0],[.042*d,-.97,-.06],.031);
   for(let z of [.75,1.96,3.14,4.32]){line(fixed,0xc7af72,[x+.215*d,.47,z],[x+.215*d,.251,z],.017)}
   line(fixed,0xcdaa57,[x+.215*d,.25,.49],[x+.215*d,.25,4.78],.019)
 }
 trim(g,plastic(roof,grain),.446,.529,2.244,2.152,.15,5.722,.045);
 for(let z of [-.485,.56,1.71,2.82,3.96,4.95])box(fixed,0x756d62,.448,.445,z,2.132,.048,.09,.02);
 box(fixed,black,.45,.383,-.514,2.109,.101,.086,.012);
 for(let x of [-.119,.995])box(fixed,0x676057,x,.365,-.413,.631,.149,.043,.022);
 box(fixed,roof,.417,.448,-.36,.337,.057,.29,.025);
 box(fixed,0xffedc8,.417,.411,-.358,.208,.017,.11,.009);
 for(let z of [1.11,2.21,3.35,4.43]){
   box(fixed,0x756e64,.44,.443,z,.248,.036,.43,.012);
   box(fixed,0xfce5b0,.44,.425,z,.219,.024,.38,.008)
 }
 box(fixed,gray,.448,-.85,5.01,2.12,.883,.078);
 for(let x of [-.59,.44,1.46])box(fixed,black,x,.02,5.01,.086,.936,.095);
 // Rear and driver-side mirrors are textured by live cameras.
 const inside=group(g,.473,.206,-.793);inside.rotation.y=-.31;
 box(fixed,black,.468,.355,-.846,.027,.242,.026);
 trim(inside,dark,0,0,0,.324,.124,.037,.017);
 mirrorSurface(inside,mirror,0,0,.019,.304,.104);
 const wing=group(g,-.739,-.114,-.751);wing.rotation.y=.54;
 trim(wing,dark,0,0,0,.216,.297,.071,.03);
 mirrorSurface(wing,side,0,0,.036,.189,.266);
 frame([-.757,-.271,-.78],[-.609,-.363,-.712],.021);
 const bead=group(g,.446,.148,-.765);
 line(bead,0x383127,[0,0,0],[0,-.101,0],.00155);
 for(let [r,c,z] of [[.021,0x13426d,0],[.0135,0xfffed2,.005],[.0098,0x157eaa,.007],[.0048,0x13181b,.01]])ball(bead,c,0,-.115,z,r,r,.004,20);
 batch(bead,false);
 const seats=group(fixed),chair=[],occupants=new Map();
 const upholstery=plastic(0x474e54,grain);
 let pattern=document.createElement('canvas');pattern.width=pattern.height=256;
 const pen=pattern.getContext('2d');pen.fillStyle='#9aabb7';pen.fillRect(0,0,256,256);
 for(let i=-1;i<16;i++)for(let j=0;j<12;j++){
    const x=i*16,y=j*24+(i%2)*8;
    pen.strokeStyle=(i+j)%4===0?'#dfa959':'#475c6d';pen.lineWidth=3;
    pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+5,y+6);pen.lineTo(x-1,y+15);pen.stroke()
 }
 const weave=new T.CanvasTexture(pattern);weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(1.4,2.1);weave.colorSpace=T.SRGBColorSpace;
 upholstery.map=weave;upholstery.color.setHex(0xc7d2db);

 function seat(x,z){
  chair.push([x,z]);
  let a=group(seats,x,-.834,z);
  box(a,0x191d23,0,-.128,.029,.35,.292,.401,.022);
  box(a,0x282d33,0,.069,0,.464,.157,.532,.059);
  box(a,0x25292e,0,.444,.198,.474,.752,.154,.064).rotation.x=.095;
  trim(g,upholstery,x,-.377,z+.123,.374,.68,.096,.042).rotation.x=.095;
  for(let s of [-1,1]){
   cyl(a,silver,s*.098,.862,.223,.011,.148);
   box(a,0x18191c,s*.217,.439,.109,.062,.714,.119,.029).rotation.x=.095
  }
  box(a,0x292c2e,0,.942,.231,.32,.196,.135,.058);
  
 }
 seat(1.056,.034);
 for(let z of [.944,1.793,2.655,3.513,4.393])for(let x of [-.285,.211,1.161])seat(x,z);
 seat(.685,4.39);
 frame([.767,-1.222,.46],[.767,.456,.46],.022);
 for(let z of [1.28,2.13,2.99,3.84,4.72])line(fixed,0xd6a437,[.767,.455,z],[.767,-1.2,z],.019);
 line(fixed,0xd6a437,[.767,.29,.455],[.767,.29,4.72],.021);
 // Gear lever and stitched boot.
 let stem=group(g,.337,-.595,-.527);
 trim(g,dark,.337,-.75,-.521,.193,.303,.233,.04);
 for(let i=0;i<9;i++)cyl(fixed,0x24272a,.337,-.598+i*.011,-.527,.081-i*.008,.018,.088-i*.008,22);
 cyl(stem,0x777776,0,.131,0,.012,.255,.012,16);
 cyl(stem,0x1d1d20,0,.222,0,.021,.098,.017,22);
 ball(stem,0x1f2023,0,.292,0,.035,.043,.035,26);
 cyl(stem,0xbab2a2,0,.327,0,.025,.007,.025,32);
 cyl(stem,0x141517,0,.331,0,.024,.005,.024,32);
 for(let j=-1;j<=1;j++){
   box(stem,0xf8f4e3,j*.013,.334,0,.001,.001,.019);
   for(let v of [-1,1]){
    const label=String((j+1)*2+(v<0?1:2)).replace('6','R');
    sign(stem,label,j*.013,.334,v*.015,.008,.009,'#151619','#f7f2e4').rotation.x=-half
   }
  }
 box(stem,0xf8f4e3,0,.334,0,.027,.001,.001);
 box(fixed,black,0,-.546,-.656,.154,.133,.262,.049);
 for(let d of [-1,1]){let m=group(fixed,0,-.441,-.545);line(m,black,[0,0,0],[.256*d,.054,0],.011);line(m,0x2b2c2f,[.22*d,.047,0],[.28*d,.054,0],.02)}
 batch(fixed,false);batch(stem,false);
 const handPoint=new T.Vector3(),handle=new T.Object3D();
 handle.position.set(0,.302,0);stem.add(handle);
 let reach=0,wait=0,stamp=-1,session,gearX=0,gearY=0;
 return {gauge,handPoint,get reach(){return reach},update(sim,dt){
   for(let [p,r] of occupants)if(!sim.ride.includes(p)){r.root.removeFromParent();occupants.delete(p)}
   const positions=[2,3,1,5,6,4,8,9,7,11,12,10,13,15,14,0,16];
   for(let p of sim.ride){
    if(!occupants.has(p)){
      let taken=[...occupants.values()].map(q=>q.seat);
      let h=human(p.id,true);h.seat=positions.find(n=>!taken.includes(n));
      let [x,z]=chair[h.seat];
      let size=.904+.022*sin(p.id);
      h.root.scale.setScalar(size);h.root.position.set(x,-.594-.94*size,z-.072);g.add(h.root);occupants.set(p,h)
    }
    occupants.get(p).sit(sim.t,sim.acc)
   }
   if(session!==sim){
    session=sim;reach=0;stamp=sim.shiftId;wait=0;gearX=0;gearY=0
   }
   if(stamp!==sim.shiftId){stamp=sim.shiftId;wait=.29+(1-reach)*.235}
   let hold=sim.grasp||sim.dragX!==null||wait>0;
   reach=clamp(reach+dt*(hold?4.42:-3.52),0,1);wait=Math.max(0,wait-dt);
   const n=sim.gear;
   let x=sim.dragX??(n===0?0:n===-1||n===5?1:n<=2?-1:0);
   let y=sim.dragY??(n===0?0:n%2===1?-1:1);
   if(reach>.82||(!hold&&reach<.01)){
    const walk=(from,to)=>from+clamp(to-from,-dt*13.5,dt*13.5);
    if(Math.abs(x-gearX)>.025){
     gearY=walk(gearY,0);
     if(Math.abs(gearY)<.07)gearX=walk(gearX,x);
    }else{gearX=x;gearY=walk(gearY,y)}
   }
   stem.rotation.z=-.143*gearX;stem.rotation.x=.157*gearY;
   handle.getWorldPosition(handPoint);
   shell.color.setHex(sim.model.color);
   bead.rotation.z=ease(bead.rotation.z,clamp(sim.wheel*sim.v*.021,-.36,.36)+sin(sim.t*3.5)*.033,dt*8);
   bead.rotation.x=ease(bead.rotation.x,clamp(-sim.acc*.031,-.3,.3),dt*5)
 }}
}
