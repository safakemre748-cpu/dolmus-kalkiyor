import * as T from 'three';
import {group,ball,box,cyl,line,batch,fabric} from './art.js';
const PI=Math.PI,{sin,cos,abs,max,min}=Math;
const skinColors=[0xc78964,0x9d6547,0xd19872,0xba7858,0x99664d,0xe9ad83];
const tones=[0x19455b,0x382c2b,0x6f765b,0x7a3234,0x4e6c79,0xa6a39a,0x846442,0x222e39,0x353f4a,0x946255,0x215f5c,0x3e4355,0x928675,0x453536,0x674950];
const dark=0x191a20,leather=0x35271d;
function tube(p,col,list,rough=.015,steps=18){
 let geo=new T.BufferGeometry(),pos=[],ind=[],uv=[];
 for(let i=0;i<list.length;i++){
   const [y,w,d,z=0,x=0]=list[i];
   for(let a=0;a<=steps;a++){
    let u=a/steps,j=u*PI*2,k=1+rough*(sin(7*j+3*i)+.69*sin(9*j-i*3.6));
    pos.push(x+sin(j)*w*k,y+rough*w*.9*sin(j*2+i),z+cos(j)*d*k);
    uv.push(u,(y-list[0][0])/(list.at(-1)[0]-list[0][0]||.01));
    let n=i*(steps+1)+a;
    if(i&&a)ind.push(n-steps-2,n-steps-1,n,n-steps-2,n,n-1)
   }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals();
 const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:col,side:T.DoubleSide}));
 if(tones.includes(col)||col===dark)fabric(m,2);
 else if([0x25313f,0x363938,0x22242e,0x3a4652,0x544e45].includes(col))fabric(m,3);
 p.add(m)
}
function face(p,i,skin){
 let hair=[0x241c18,0x2d211b,0x443025,0x1d1917,0x352519][i%5];
 const beard=i%4===1||i===0;
 tube(p,skin,[[.005,.042,.058,.025],[.025,.066,.078,.023],[.062,.083,.092,.011],[.106,.091,.101,.002],[.154,.092,.101,-.003],[.192,.088,.093,-.006],[.226,.069,.077,-.01],[.245,.029,.038,-.012],[.246,.001,.001]],.006);
 ball(p,skin,0,.102,.102,.017,.033,.021,10);
 ball(p,skin,0,.089,.113,.021,.013,.018,10);
 for(let s of [-1,1]){
  ball(p,skin,s*.09,.094,-.004,.016,.034,.021,10);
  ball(p,0x955d45,s*.092,.094,.004,.012,.019,.014,10);
  ball(p,0x654332,s*.036,.124,.094,.021,.009,.005,8);
  ball(p,0xdfcab2,s*.036,.125,.097,.015,.004,.004,8);
  ball(p,0x28201b,s*.035,.125,.101,.005,.005,.003,7);
  ball(p,hair,s*.037,.142,.093,.026,.006,.009,8).rotation.z=-s*.09;
  ball(p,hair,s*.082,.155,-.021,.015,.051,.061,9)
 }
 if(beard){
  tube(p,0x3c2c23,[[-.002,.032,.055,.027],[.023,.068,.081,.023],[.044,.077,.085,.017],[.077,.084,.079,.014]],.04);
  for(let s of [-1,1])ball(p,hair,.015*s,.069,.105,.022,.005,.007,9).rotation.z=-s*.24
 }
 ball(p,0x754032,0,.055,.105,.026,.0036,.004,9);
 tube(p,hair,[[.049,.065,.037,-.052],[.079,.082,.062,-.05],[.133,.091,.083,-.031],[.164,.098,.106,-.009],[.207,.096,.11,-.006],[.241,.074,.085,-.002],[.261,.032,.052],[.26,.001,.001]],.032,24);
 for(let a=0;a<14;a++){let n=a*2.4;ball(p,hair,.062*sin(n),.222+.012*cos(n*3),.069*cos(n),.037,.038,.045,8)}
 if(i%4===2)ball(p,hair,0,.155,-.133,.057,.063,.075,10);
 if(i===0||i===7){
  tube(p,dark,[[.166,.102,.123,-.004],[.188,.108,.123],[.24,.097,.105],[.266,.07,.074],[.275,.002,.004]],.009,28);
  ball(p,dark,0,.169,.105,.098,.01,.09,14);ball(p,0x4c4640,0,.276,0,.008);
  box(p,0x906d4b,0,.194,-.123,.041,.022,.004,.002)
 }
}
export function human(i,seated=false){
 const root=group(),body=group(root,0,.94,0),head=group(body,0,.572,.025),arms=[],legs=[];
 const skin=skinColors[i%6],coat=tones[i],pants=[0x25313f,0x363938,0x22242e,0x3a4652,0x544e45][i%5],shoes=i%3?dark:0x45372c;
 const short=i%3===1;
 tube(body,pants,[[-.135,.108,.085],[-.101,.166,.123],[-.036,.178,.132],[.032,.153,.12],[.065,.145,.104]],.03);
 tube(body,coat,[[-.04,.156,.124],[-.034,.197,.156],[-.01,.194,.147],[.006,.18,.135],[.033,.19,.153],[.055,.183,.143],[.073,.19,.148],[.137,.173,.128],[.167,.182,.133],[.23,.184,.135],[.291,.193,.139],[.37,.206,.155,.012],[.411,.219,.149,.01],[.456,.232,.127,.008],[.481,.213,.107],[.499,.161,.093],[.515,.086,.071],[.52,.001,.002]],.019);
 cyl(body,skin,0,.549,.013,.065,.167,.082);
 tube(body,coat,[[.446,.145,.095],[.49,.126,.122],[.523,.122,.111],[.536,.089,.087]],.028);
 if(!short){
  line(body,0x212328,[0,.01,.15],[0,.388,.17],.005);
  for(let a of [-1,1])line(body,0x28292e,[a*.086,.083,.132],[a*.151,.161,.077],.005)
 }
 if(!seated&&(i===0||i%3===2)){
  const bag=i===0?0x90522f:0x27272a;
  fabric(box(body,bag,0,.246,-.185,.336,.424,.201,.051),1);
  for(let s of [-1,1]){
   line(body,leather,[s*.13,.447,-.148],[s*.142,.499,.04],.022);
   line(body,leather,[s*.142,.499,.04],[s*.136,.321,.137],.021);
   line(body,leather,[s*.136,.321,.137],[s*.189,.103,-.071],.019);
   box(body,0x35291f,s*.167,.14,-.232,.014,.078,.013)
  }
 }
 face(head,i,skin);batch(head);batch(body);
 for(let s of [-1,1]){
   const thigh=group(root,.097*s,.928,0);
   tube(thigh,pants,[[.055,.076,.094],[.005,.088,.117],[-.082,.089,.115],[-.16,.086,.108],[-.275,.076,.089],[-.359,.069,.081],[-.394,.072,.079],[-.445,.069,.078],[-.469,.059,.059]],.023,13);
   batch(thigh);
   const calf=group(thigh,0,-.424,0);
   tube(calf,pants,[[.039,.069,.079],[-.011,.072,.081],[-.035,.073,.084],[-.082,.064,.074,-.012],[-.16,.067,.081,-.019],[-.215,.061,.072,-.023],[-.303,.051,.06,-.021],[-.338,.056,.062,-.014],[-.362,.054,.057,-.017],[-.38,.063,.069,-.014],[-.414,.054,.065,-.012]],.029,14);
   box(calf,shoes,0,-.423,.041,.126,.108,.27,.04);
   box(calf,0xd2c6ac,0,-.478,.055,.138,.038,.292,.017);
   ball(calf,shoes,0,-.436,.129,.066,.045,.074,10);
   for(let n=0;n<3;n++)box(calf,0x81766a,0,-.377-n*.006,.064+n*.021,.084,.007,.009);
   batch(calf);legs.push([thigh,calf,s]);
   const shoulder=group(body,.213*s,.424,0);
   tube(shoulder,coat,[[.075,.014,.02],[.056,.051,.065],[.018,.077,.089],[-.045,.081,.091],[-.103,.072,.084],[-.156,.07,.077],[-.192,.071,.077]],.028,12);
   tube(shoulder,short?skin:coat,[[-.163,.062,.068],[-.21,.065,.075],[-.268,.056,.066],[-.303,.059,.064],[-.332,.055,.059]],.03,12);
   batch(shoulder);
   const elbow=group(shoulder,0,-.305,0);
   tube(elbow,short?skin:coat,[[.037,.052,.059],[-.026,.061,.065],[-.079,.058,.065],[-.127,.054,.062],[-.201,.045,.05],[-.229,.047,.051],[-.247,.039,.042],[-.266,.036,.042]],.022,12);
   ball(elbow,skin,0,-.308,.004,.035,.067,.047,10);ball(elbow,skin,-s*.021,-.313,.044,.018,.049,.016,8);
   for(let f=0;f<4;f++)ball(elbow,skin,.008,-.363,.027-.018*f,.019,.035+.011*sin(f),.012,7);
   batch(elbow);arms.push([shoulder,elbow,s]);
 }
 const sc=i===0?1:.945+.064*cos(i*5);
 root.scale.set(sc,sc,sc);
 let phase=i*1.53,rot=0,blend=0;
 function pose(p,dt,weight,time){
   const speed=Math.hypot(p.vx,p.vz),v=Math.min(1,speed/4.7);
   phase+=dt*(3.7+v*7+max(0,speed-5)*.82);
   const diff=Math.atan2(sin(p.rot-rot),cos(p.rot-rot));
   rot+=diff*min(1,dt*17);blend+=(v-blend)*min(1,dt*14);
   const walk=blend;
   root.position.set(p.x,-.001+sc*walk*.012*abs(sin(phase)),p.z);
   root.rotation.y=rot;body.rotation.x=walk*.192+(weight>=2?.133:0)+(p.stun>0?.24:0);
   body.rotation.y=sin(phase)*.143*walk;body.rotation.z=p.slide?.135*sin(phase*.77):.032*sin(phase)*walk;
   head.rotation.x=-body.rotation.x*.65+.032*sin(phase*2)*walk;head.rotation.y=-body.rotation.y*.52+sin(time*1.51+i)*.073;
   for(let [a,b,s] of legs){
    const f=phase+(s<0?PI:0);
    a.rotation.x=-.054+walk*(.769*sin(f)-.198);a.rotation.z=s*.041;
    b.rotation.x=.103+walk*(.133+1.1*max(0,cos(f)+.12));
   }
   let extension=0;for(let [a,b] of legs){
    const tilt=a.rotation.x+b.rotation.x;
    extension=max(extension,.424*cos(a.rotation.x)+.497*cos(tilt)+max(.183*sin(tilt),-.065*sin(tilt)))
   }
   root.position.y+=sc*(max(.835,extension)-.914);
   for(let [a,b,s] of arms){
    a.rotation.x=weight===0?-.68:weight===1?-.779:weight>=2?.52:sin(phase)*-.67*s*walk+.114;
    a.rotation.z=s*(weight===1?.011:.125);a.rotation.y=(weight===0||weight===1)?-s*.52:0;
    b.rotation.x=weight===0?-1.25:weight===1?-.96:weight>=2?-.243:-.26-.947*walk;
    if(p.wave&&s===1){a.rotation.x=-2.31;a.rotation.z=.42;b.rotation.x=-.56;b.rotation.z=.49*sin(time*7)}
   }
 }
 function sit(time,brake){
   root.rotation.y=PI;
   body.rotation.x=.022+sin(time*1.5+i)*.017+.016*brake;
   head.rotation.x=-.014+sin(.91*time+i)*.047;
   head.rotation.y=.18*sin(time*.67+i*2.4);
   for(let [a,b,s] of legs){a.rotation.x=-1.50;a.rotation.z=s*.064;b.rotation.x=1.63}
   for(let [a,b,s] of arms){
    a.rotation.x=-.31;a.rotation.z=.008*s;a.rotation.y=-s*.33;b.rotation.x=-1.04
   }
  }
  return {root,pose,sit}
}
