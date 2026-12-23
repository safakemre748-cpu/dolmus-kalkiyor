import * as T from 'three';
import {town,driveCamera} from './world.js';
import {cockpit} from './cockpit.js';
import {Trip,fleet,stops,curve,yaw,ease,abs,min,max,clamp} from './route.js';
import {enable,horn,engineSound,sound,mute,muted} from './sound.js';
const $=id=>document.getElementById(id);
$('speedo').append($('readout'),$('rpmBar'));
const icons={
 key:'M14 9a5.5 5.5 0 1 1-2 4l-4 4H5v3H2v-5l9-8M17 6h.2',
 wheel:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 11h7m6 0h7m-10 4v7m3-10a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
 honk:'M7 15H3V9h4l10-5v16l-10-5Zm0 0V9m13 0q2 3 0 6M6 15l1 5h3l-1-4',
 door:'M4 21V3h16v18H4Zm8-18v18M8 11v2m8-2v2',
 bus:'M5 19v2m14-2v2M4 12h16M7 16h1m8 0h1M2 7v4m20-4v4M4 6q0-3 4-3h8q4 0 4 3v11q0 2-2 2H6q-2 0-2-2Z',
 arrow:'M3 12h17m-7-7 7 7-7 7',left:'M21 12H4m7-7-7 7 7 7',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0ZM15 10a3 3 0 11-6 0 3 3 0 016 0Z',
 road:'M7 3 2 21M17 3l5 18M12 4v3m0 4v3m0 4v3',
 person:'M16 8a4 4 0 11-8 0 4 4 0 118 0ZM4 21v-2c0-6 16-6 16 0v2',
 cash:'M2 5h20v14H2ZM15 12a3 3 0 11-6 0 3 3 0 116 0ZM5 12h.2m13.6 0h.2',
 star:'m12 2 3.2 6.6 7.2 1-5.2 5.1 1.2 7.1-6.4-3.4-6.4 3.4 1.2-7.1-5.2-5.1 7.2-1Z',
 keys:'M2 5h20v14H2ZM5 9h.2m3.3 0h.2m3.3 0h.2m3.3 0h.2m3.3 0h.2M5 12h.2m3.3 0h.2m3.3 0h.2m3.3 0h.2m3.3 0h.2M8 15h8',
 cam:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 11-8 0 4 4 0 118 0Z',
 audio:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14',muted:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
 pause:'M8 5v14m8-14v14',full:'M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6'
};
const icon=n=>'<svg viewBox="0 0 24 24"><path d="'+icons[n]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>{if(el.tagName==='I')el.outerHTML=icon(el.dataset.icon);else el.innerHTML=icon(el.dataset.icon)});
$('splash').style.backgroundImage='url('+COVER+')';
let best=0,choice=0;
try{choice=clamp(parseInt(localStorage.getItem('d34choice'))||0,0,2);best=+localStorage.getItem('d34best')||0}catch{}
function record(){$('footer').textContent=best?'En yüksek hasılat  ·  '+best+' ₺':'İlk sefer  ·  Üsküdar İskele'}
record();
const gl=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance',alpha:false});
gl.autoClear=false;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,16/9,.075,440);

// Keep the landscape drawing buffer stable when Safari changes its bars or orientation.
// CSS fills the visual viewport. Both 3D cameras use its current aspect ratio.
const longSide=max(innerWidth,innerHeight),shortSide=min(innerWidth,innerHeight);
const width=Math.round(min(1290,longSide*min(2,devicePixelRatio)));
gl.setSize(width,Math.round(width*clamp(shortSide/longSide,.445,.717)),false);
function resize(){
 cam.aspect=innerWidth/max(1,innerHeight);cam.updateProjectionMatrix()
}
resize();addEventListener('resize',resize);
const world=town(scene),cab=cockpit();
let game=null,last=0,playing=false,mode=0,active=-1,key={},rpm=800,phase='home',timer=0,first=0,cut=true;

const controls={'KeyW':'gas','ArrowUp':'gas','KeyA':'left','ArrowLeft':'left','KeyS':'brake','ArrowDown':'brake','KeyD':'right','ArrowRight':'right','Space':'park'};
const rows=items=>items.map(([a,b])=>'<div class="row"><span>'+a+'</span><strong>'+b+'</strong></div>').join('');
const help=rows([['Pedallar','Yukarı sürükle, basılı tut'],['Vites','Debriyajı tutup H üzerinde kaydır'],['Direksiyon','Simidi sağa veya sola sürükle'],['Etrafa bak','Ön camda kaydır'],['Durmak için','Debriyaj ve fren'],['Motor stop ederse','Debriyajı tut, Marş’a dokun'],['Yolcu listesi','Durak adına dokun']]);
const instructions='<p>Kapıyı aç, yolcular binince kapat. Solda debriyajı yukarı çekip tut. Sağda 1. vitesi seç, P’ye dokunup el frenini indir. Gaz verirken debriyajı sarı bölgeden yavaşça aşağı çek.</p>';
function panel(title,html,buttons){
 resetInput();playing=false;engineSound(0,0,0);
 $('veil').hidden=false;$('panel').querySelector('h2').textContent=title;$('content').innerHTML=html;$('actions').replaceChildren();
 buttons.forEach(([label,fn],i)=>{let b=document.createElement('button');b.className=i?'soft':'yellow';b.textContent=label;b.onclick=fn;$('actions').appendChild(b)})
}
function hide(){$('veil').hidden=true}
function driving(v){document.body.classList.toggle('driving',v);$('steerType').hidden=!v}
function home(){driving(false);
 hide();$('lobby').hidden=true;phase='home';playing=false;game=null;$('hud').hidden=$('cam').hidden=$('pause').hidden=true;$('splash').hidden=false;record()
}
function start(){driving(true);
 enable();sound('click');hide();$('lobby').hidden=true;phase='trip';game=new Trip(sound,choice);$('manifest').hidden=true;resetInput();active=-1;mode=0;cut=true;rpm=780;
 $('hud').hidden=$('cam').hidden=$('pause').hidden=false;$('splash').hidden=true;
 playing=true;render(.1);last=performance.now()
}
function resume(){hide();enable();playing=true;last=performance.now();resetInput();if(game.clutchValue>0){key.clutch=game.clutchValue;displayPedal('clutch',key.clutch);game.say('Debriyaja tekrar dokunarak kontrolü al.',2.3)}}
function pause(){
 if(playing)panel('Sefer duraklatıldı',instructions+help,[['Devam et',resume],['Ana menü',home]])
}
function end(){
 phase='finished';let g=game;
 best=max(best,g.paid);try{localStorage.setItem('d34best',String(best))}catch{}
 const tm=Math.floor(g.t/60)+' dk '+Math.floor(g.t%60)+' sn';
 panel('Çengelköy’e vardın','<p>'+g.served+' yolcu taşıdın. Günün hasılatı <b style="color:#ffc851">'+g.paid+' ₺</b>.</p>'+rows([['Sefer süresi',tm],['Uğradığın duraklar',(7-g.missed)+' / 7'],['Yol kenarından alınanlar',g.extra],['İnen yolcular',g.delivered],['Kırmızı ışık ihlali',g.red],['Stop sayısı',g.stalls],['Yolcu şikâyeti',g.complaints],['Araçla temas',g.impacts],['Sürüş puanı',g.score+' / 100'],['En iyi hasılat',best+' ₺']]),[['Yeni sefer',lobby],['Ana menü',home]])
}
$('keys').onclick=$('manual').onclick=()=>panel('Nasıl sürülür?',instructions+help,[['Tamam',hide]]);
$('play').onclick=lobby;$('pause').onclick=pause;$('back').onclick=home;$('depart').onclick=start;
$('garage').onclick=()=>showTab('garage');$('map').onclick=()=>showTab('map');
let preview,tab='garage',orbit=0,look=null,drag=false,shifts=new Set();
function select(i){
 choice=i;
 try{localStorage.setItem('d34choice',String(i))}catch{}
 preview=new Trip(()=>{},choice);
 preview.t=15;preview.x=curve(33)+3.47;preview.s=33;preview.angle=yaw(33);preview.idx=1;preview.traffic=preview.traffic.map(a=>({...a,s:-200}));
 orbit=0;world.update(preview,.1);showTab('garage')
}
function showTab(name){
 tab=name;
 let v=fleet[choice],garage=name==='garage';
 $('carName').textContent=garage?v.name:'Sahil hattı';
 $('description').textContent=garage?'Üsküdar İskele  →  Çengelköy':'Üsküdar  →  Çengelköy';
 $('spec').innerHTML=garage?v.type+'<span></span>'+v.limit+' kişilik<span></span>5 ileri':'Mevcut hat<span></span>7 durak<span></span>1,3 km';
 $('cars').hidden=!garage;$('routeInfo').hidden=garage;
 $('garage').classList.toggle('lit',garage);$('map').classList.toggle('lit',!garage);
 $('cars').replaceChildren();
 fleet.forEach((m,i)=>{
   let b=document.createElement('button');b.innerHTML='<i style="background:'+m.paint+'"></i><b>'+m.name+'</b><em>'+m.limit+' kişilik</em>';b.classList.toggle('selected',i===choice);
   b.onclick=()=>{sound('click');select(i)};$('cars').appendChild(b)
 });
 $('routeInfo').innerHTML=stops.map(s=>'<span><i></i>'+s.name+'</span>').join('')
}
function lobby(){driving(false);
 enable();sound('click');hide();phase='lobby';playing=false;$('lobby').hidden=false;$('splash').hidden=true;
 $('hud').hidden=$('cam').hidden=$('pause').hidden=true;
 select(choice);last=performance.now()
}
function showCar(dt){
 orbit+=dt*.36;
 let s=preview.s,x=preview.x,a=preview.angle,angle=.71+Math.sin(orbit)*.18;
 const width=clamp((16/9)/cam.aspect,1,1.48),r=11.15*width,heading=a+angle;
 cam.position.set(x+Math.sin(heading)*r,1.57+.45*Math.cos(orbit*.47),-s-Math.cos(heading)*r);
 cam.fov=35;cam.lookAt(x,1.25,-s);cam.rotateY(.155);cam.updateProjectionMatrix();
 world.dome.position.copy(cam.position);gl.shadowMap.autoUpdate=true;gl.clear();gl.render(scene,cam)
}
function change(){
 if(!playing)return;
 look=null;game.lookX=game.lookY=0;
 if(game.stage!=='drive'){cut=!cut;if(!cut)mode=mode===0?1:0}
 else mode=1-mode
}
$('cam').onclick=change;
$('nav').onclick=()=>{$('manifest').hidden=!$('manifest').hidden};
$('audio').onclick=()=>{mute();$('audio').innerHTML=icon(muted?'muted':'audio')};
$('full').onclick=()=>{if(window.chrome?.webview)window.chrome.webview.postMessage('fullscreen');else if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})};
function operate(){if(!playing)return;if(game.stage==='drive')cut=true;game.toggle()}
// One owner per contact. Secondary fingers do not produce click events in Safari.
const owners=new Map();
function contact(el,begin,move,finish){
 const close=(e,cancel)=>{
   if(owners.get(el)!==e.pointerId)return;
   owners.delete(el);finish(e,cancel)
 };
 el.onpointerdown=e=>{
   if(!playing||owners.has(el)||e.button!==0)return;
   e.preventDefault();e.stopPropagation();
   if(begin(e)===false)return;
   owners.set(el,e.pointerId);el.setPointerCapture(e.pointerId)
 };
 el.onpointermove=e=>{if(owners.get(el)===e.pointerId)move(e)};
 el.onpointerup=e=>close(e,false);
 el.onlostpointercapture=el.onpointercancel=e=>close(e,true)
}
function hold(el,fn){contact(el,()=>{fn(true)},()=>{},()=>fn(false))}
function tap(el,fn){
 contact(el,()=>{},()=>{},(e,cancel)=>{
  const r=el.getBoundingClientRect();
  if(!cancel&&e.clientX>=r.left-10&&e.clientX<=r.right+10&&e.clientY>=r.top-10&&e.clientY<=r.bottom+10)fn()
 });
 el.onclick=e=>{if(e.detail===0&&playing)fn()}
}
tap($('open'),operate);tap($('ignition'),()=>game.ignition());tap($('park'),()=>game.parking());
hold($('horn'),horn);
function pick(n){if(playing)return game.shift(n)}
const layout=[[1,16,16],[3,50,16],[5,84,16],[2,16,84],[4,50,84],[-1,84,84],[0,50,50]];
const gate=$('gate'),knob=$('knob');
for(let [n,x,y] of layout){
 let b=document.createElement('button');b.dataset.gear=n;b.textContent=n===-1?'R':n||'N';
 b.style.setProperty('--x',x+'%');b.style.setProperty('--y1',y+'%');
 b.title=n===-1?'Geri':n===0?'Boş':n+'. vites';
 b.onclick=e=>{if(e.detail===0)pick(n)};
 gate.appendChild(b)
}
let target=null;
function trackGate(e){
 if(!drag)return;
 const r=gate.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 const a=clamp((x-.5)/.34,-1,1),b=clamp((y-.5)/.34,-1,1);
 const column=Math.round(a),row=Math.round(b);
 target=x<-.14||x>1.14||y<-.17||y>1.17?null:row===0?0:layout[1+column+(row>0?3:0)][0];
 game.dragX=abs(b)<.34?a:column;
 game.dragY=abs(b)<.34?0:b;
 knob.style.left=50+34*game.dragX+'%';knob.style.top=50+34*game.dragY+'%';
 set(knob,target==null?'·':target===-1?'R':target||'N')
}
function drop(cancel){
 if(!drag)return;
 drag=false;$('lever').classList.remove('dragging');
 if(!cancel&&target!==null)pick(target);
 game.dragX=game.dragY=null;target=null
}
contact(gate,e=>{
 if(!game.clutch){pick(0);return false}
 drag=true;$('lever').classList.add('dragging');trackGate(e)
},trackGate,(e,cancel)=>{trackGate(e);drop(cancel)});
function displayPedal(id,v){
 const el=$(id);el.style.setProperty('--p',v);el.classList.toggle('held',v>.015);
 el.setAttribute('aria-valuenow',Math.round(v*100))
}
function clutch(v){
 if(!playing)return;
 if(drag&&+v<.76)drop(false);
 key.clutch=+v;game.pedal(+v,key.gas||0);displayPedal('clutch',+v)
}
for(const id of ['clutch','brake','gas']){
 let el=$(id),slot=el.querySelector('.slot');
 const write=v=>{if(id==='clutch')clutch(v);else{key[id]=v;displayPedal(id,v)}};
 const change=e=>{const r=slot.getBoundingClientRect();write(clamp((r.bottom-e.clientY)/r.height,0,1))};
 contact(el,change,change,(e,cancel)=>{if(cancel&&id==='clutch'&&playing){pause();return}write(0)})
}
let startX=0,steerOwner=null;
function steerBegin(e){
 if(steerOwner!==null)return false;
 steerOwner=e.pointerId;startX=e.clientX
}
function steering(e){if(steerOwner===e.pointerId)key.steer=clamp((e.clientX-startX)/min(innerWidth*.098,innerHeight*.192),-1,1)}
function center(e){if(steerOwner===e.pointerId){key.steer=0;steerOwner=null}}
contact($('steering'),steerBegin,steering,center);
tap($('steerType'),()=>{
 const arrows=$('arrows').hidden;$('arrows').hidden=!arrows;$('steering').hidden=arrows;
 key.right=key.left=false;key.steer=0;steerOwner=null;
 set($('steerType').lastChild,arrows?'Oklar':'Simit')
});
function resetInput(){
 horn(false);owners.clear();drop(true);look=null;steerOwner=null;shifts.clear();
 key={clutch:0,gas:0,brake:0,steer:0};
 for(let id of ['gas','brake','clutch'])displayPedal(id,0)
}
addEventListener('contextmenu',e=>{if(playing)e.preventDefault()});
const hudEl=$('hud');
hudEl.addEventListener('pointerdown',e=>{
 if(!playing||active!==0||![hudEl,$('zone')].includes(e.target))return;
 if(e.button===0&&e.clientY>innerHeight*.55){if(steerBegin(e)===false)return}
 else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY,ax:game.lookX,ay:game.lookY};
 else return;
 e.preventDefault();hudEl.setPointerCapture(e.pointerId)
});
hudEl.addEventListener('pointermove',e=>{
 if(!playing)return;
 steering(e);
 if(!look||look.id!==e.pointerId)return;
 game.lookX=clamp(look.ax+(e.clientX-look.x)/innerWidth*5.6,-2.45,2.72);
 game.lookY=clamp(look.ay-(e.clientY-look.y)/innerHeight*2.1,-.86,.72)
});
for(let evt of ['pointerup','pointercancel','lostpointercapture'])hudEl.addEventListener(evt,e=>{
 center(e);if(look&&look.id===e.pointerId)look=null
});
addEventListener('resize',()=>{if(playing&&innerWidth<innerHeight)pause()});
addEventListener('keydown',e=>{
 const k=e.code;
 if(k in controls||playing&&k==='Tab'||k==='Enter'||k==='Escape'||k.startsWith('Shift'))e.preventDefault();
 if(e.repeat)return;
 if(k==='Escape'){
  if(playing)pause();else if(phase==='trip')resume();else if(!$('veil').hidden&&phase!=='finished')hide();else home();return
 }
 if(k==='KeyF')$('full').click();
 if(k==='KeyM')$('audio').click();
 if(!playing){
   if(k==='Enter'&&!$('play').disabled){if(!$('veil').hidden)$('actions').firstChild.click();else if(phase==='lobby')start();else lobby()}
   if(phase==='lobby'&&$('veil').hidden&&(k==='ArrowLeft'||k==='ArrowRight'))select((choice+(k==='ArrowLeft'?2:1))%3);
   return
 }
 if(k in controls)key[controls[k]]=true;
 if(k.startsWith('Shift')){shifts.add(k);clutch(true)}
 if(k==='Tab')$('nav').click();
 if(k==='KeyZ'||k==='KeyX'||k==='KeyV')game.signalChange(k==='KeyZ'?-1:k==='KeyX'?1:2);
 if(k==='KeyH')horn(true);
 if(k==='KeyC')change();
 if(k==='KeyE')operate();
 if(k==='KeyT')game.ignition();if(k==='KeyP')game.parking();
 if(/^(Digit|Numpad)[0-5]$/.test(k))pick(Number(k.at(-1)));
 if(k==='KeyR')pick(-1);
 if(k==='KeyN')pick(0)
});
addEventListener('keyup',e=>{
 if(e.code in controls)key[controls[e.code]]=false;
 if(e.code==='KeyH')horn(false);
 if(e.code.startsWith('Shift')){shifts.delete(e.code);if(!shifts.size)clutch(false)}
});
addEventListener('blur',()=>{resetInput();if(playing&&!TEST)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!TEST)pause()});
document.querySelectorAll('[data-move]').forEach(b=>hold(b,v=>{key[b.dataset.move]=v}));
function set(el,value){if(el.textContent!==String(value))el.textContent=value}
function hud(g,view){
 const sig=g.signal,d=g.dist,st=g.stage;
 let list=$('manifest');
 set($('manifestBtn'),list.hidden?'⌄':'⌃');
 if(!list.hidden){
  const tag=g.idx+'-'+g.ride.map(p=>p.dest).join(',');
  if(tag!==list.dataset.tag){
   let groups=stops.map(()=>0);
   for(let r of g.ride)groups[max(g.idx,r.dest)]++;
   list.innerHTML='<h3>İnecek yolcular</h3>'+rows(stops.slice(max(1,g.idx)).map((b,i)=>[b.name,groups[i+max(1,g.idx)]+' kişi']));
   list.dataset.tag=tag
  }
 }
 const flash=$('blink');flash.hidden=!g.indicator;
 flash.firstChild.style.visibility=g.blink&&g.indicator!==1?'visible':'hidden';
 flash.lastChild.style.visibility=g.blink&&g.indicator!==-1?'visible':'hidden';
 $('hud').classList.toggle('cab',view===0);
 set($('dest'),g.stop.name);
 set($('dist'),st!=='drive'||g.parked?g.hail?'Yolcu alımı':'Duraktasın':Math.round(abs(d))+' m'+(d<-6?' geride':''));
 set($('counts'),g.hail?'İsteğe bağlı':g.waiting+' bekleyen  ·  '+g.out.length+' inen');
 if($('progress').dataset.idx!=g.idx){
  $('progress').dataset.idx=g.idx;$('progress').innerHTML=stops.map((_,i)=>'<i class="'+(i===g.idx?'next':i<g.idx?'done':'')+'"></i>').join('')
 }
 set($('count'),g.ride.length+' / '+g.model.limit);
 $('hud').classList.toggle('looking',!!look);$('lever').classList.toggle('engaged',g.clutch);
 $('ignition').disabled=g.engine;$('ignition').classList.toggle('stalled',!g.engine);
 $('park').classList.toggle('locked',g.parkBrake);$('park').setAttribute('aria-pressed',String(g.parkBrake));
 $('open').classList.toggle('ready',st==='ready'||st==='drive'&&g.parked);
 set($('open').lastChild,st==='ready'?'Kapat':'Kapı');
 $('steerDisk').style.transform='rotate('+(g.wheel*142)+'deg)';
 $('current').classList.toggle('neutral',!g.gear);set($('current'),drag&&target!==null?target===-1?'R':target||'N':g.label);set($('velocity'),g.kph);
 $('rpmBar').firstChild.style.transform='scaleX('+clamp(g.rpm/4200,0,1)+')';
 $('rpmBar').firstChild.style.backgroundColor=g.rpm>3570?'#f66536':'#ffbd27';
 if(!drag){
  let [,x,y]=layout.find(l=>l[0]===g.gear);$('knob').style.left=x+'%';$('knob').style.top=y+'%';set($('knob'),g.label);
  for(let el of $('gate').querySelectorAll('button'))el.classList.toggle('selected',+el.dataset.gear===g.gear)
 }
 set($('score'),g.score);set($('money'),g.paid+' ₺');
 set($('gear'),g.label);set($('km'),g.kph);$('km').style.color=g.kph>50?'#ff8253':'';
 let signal=$('traffic');signal.hidden=st!=='drive'||!sig||sig.d>60||sig.d< -1;
 if(!signal.hidden){signal.firstChild.style.color=['#ff443d','#ffb91b','#56f99a'][sig.c];set(signal.lastChild,max(0,Math.round(sig.d))+' m')}
 let msg='';
 if(st==='ready')msg=g.idx===6&&!g.hail?'Kapıyı kapat ve seferi bitir':'Kapıyı kapat';
 else if(st!=='drive')msg=st==='close'?'Kapı kapanıyor…':st==='open'?'Kapı açılıyor…':g.jobs.some(j=>j.leaving&&!j.done)?'Yolcular iniyor…':'Yolcular biniyor…';
 else if(!g.engine)msg=g.clutch||!g.gear?'Motor durdu. Marş’a dokun':'Debriyajı yukarı çek ve marşa bas';
 else if(g.parked)msg='Kapıyı aç ve yolcuları al';
 else if(drag)msg=target===0?'Boş konum':target===null?'Vites seç':(target<0?'Geri vites':target+'. vites')+' için bırak';
 else if(g.clutch&&g.kph<3&&g.gear!==1&&g.gear!==-1)msg=d<-6.5?'R’ye tak':'Vitesi 1’e kaydır';
 else if(!g.gear&&g.kph<3)msg='Debriyajı yukarı çekip tut';
 else if(g.parkBrake)msg='P’ye dokun, el frenini indir';
 else if(g.clutchValue>.18&&g.gear&&g.kph<7&&!key.brake)msg=key.gas?'Gazı tut, debriyajı yavaşça indir':'Gazı yukarı çek';
 else if(d< -6.5&&!g.hail&&!g.reverse)msg=g.kph>0?'Durağı geçtin, dur':'Geri vitese geç';
 else if(g.reverse)msg=d< -5?'Yavaşça geri gel':'Birinci vitese geç';
 else if(d<19&&g.offset<2.5)msg='Sağa yanaş';
 else if(d<6.6&&abs(g.angle-yaw(g.s))>=.28)msg='Yola paralel dur';
 else if(sig&&sig.d>=0&&sig.d<max(10,g.v*g.v/8+14)&&sig.c===0)msg=g.v>.35?'Kırmızı ışık, yavaşla':'Yeşili bekle';
 else if(g.kph<8&&g.kph>1&&!g.clutch&&key.brake)msg='Dururken debriyaja bas';
 else if(d<max(6.59,g.v*g.v/7+g.v*.6+4)&&g.v>.3)msg=g.hail?'Yolcu almak için dur':d<7?'Durakta dur':'Durağa yaklaşıyorsun';
 else if(!g.gear)msg='Debriyaja bas ve vites seç';
 else if(g.kph>50)msg='Hız sınırı 50 km/h';
 else if(g.offset<.9)msg='Sağ şeride dön';
 else if(g.gear>0&&g.gear<5&&g.rpm>3470&&!g.clutch)msg='Debriyaja bas, '+(g.gear+1)+'. vitese geç';
 $('tip').hidden=!msg;set($('tip').lastChild,msg);
 $('note').hidden=g.t>g.until||!g.warning;set($('note'),g.warning)
}
function render(dt){
 const g=game,view=g.stage!=='drive'&&cut?2:mode;
 if(!look){g.lookX=ease(g.lookX,0,dt*9.6);g.lookY=ease(g.lookY,0,dt*9.6)}
 rpm=g.rpm;
 engineSound(rpm,abs(g.v),g.throttle);
 world.update(g,dt);world.bus.g.visible=view===1||view===2;
 driveCamera(cam,g,view);world.dome.position.copy(cam.position);
 gl.setRenderTarget(null);gl.clear();gl.shadowMap.autoUpdate=true;gl.render(scene,cam);gl.shadowMap.autoUpdate=false;
 if(view===0)cab.draw(gl,scene,world,g,rpm,cam,dt);
 hud(g,view);active=view
}
function advance(delta){let left=delta;while(left>0&&game.running){let step=min(left,1/60);game.step(step,key);left-=step}}
function frame(now){
 requestAnimationFrame(frame);
 if(TEST&&window.test?.manual)return;
 if(phase==='lobby'){if($('veil').hidden&&now-last>31){showCar(min((now-last)/1000,.1));last=now}return}
 if(!playing)return;
 let dt=clamp((now-last)/1000,0,.14);last=now;
 advance(dt);render(dt);if(!game.running)end();
}
T.DefaultLoadingManager.onLoad=()=>{$('start').textContent='Başla';$('play').disabled=false};
T.DefaultLoadingManager.onError=()=>{$('start').textContent='Görsel yüklenemedi'};
requestAnimationFrame(frame);
if(TEST)window.test={curve,yaw,start,gl,scene,world,get g(){return game},get view(){return active},render,advance,key(k){key=k},freeze(){playing=false;engineSound(0,0,0)},resume,end};
