import * as T from 'three';
import {town,driveCamera} from './world.js';
import {cockpit} from './cockpit.js';
import {Trip,fleet,stops,curve,yaw,ease,abs,min,max,clamp} from './route.js';
import {enable,horn,engineSound,sound,mute,muted} from './sound.js';
const $=id=>document.getElementById(id);
const icons={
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
let resolution=1;
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
 gl.setPixelRatio(min(devicePixelRatio,1730/innerWidth)*resolution);gl.setSize(innerWidth,innerHeight,false)
}
resize();addEventListener('resize',resize);
const world=town(scene),cab=cockpit();
let game=null,last=0,playing=false,mode=0,active=-1,key={},rpm=800,phase='home',timer=0,first=0,cut=true;
let frames=0,perfTime=0;
const controls={'KeyW':'gas','ArrowUp':'gas','KeyA':'left','ArrowLeft':'left','KeyS':'brake','ArrowDown':'brake','KeyD':'right','ArrowRight':'right','Space':'park'};
const rows=items=>items.map(([a,b])=>'<div class="row"><span>'+a+'</span><strong>'+b+'</strong></div>').join('');
const help=rows([['Gaz ve fren','W / S'],['Direksiyon','A / D'],['Debriyaj','Shift'],['Vites seç','1–5, R, N veya fare'],['Motoru çalıştır','Shift + T'],['Kapıyı aç veya kapat','E'],['Etrafa bak','Sağ tık + sürükle'],['Kamera ve korna','C / H'],['Sol, sağ ve dörtlü sinyal','Z / X / V'],['Yolcu listesi','Tab'],['Sert fren','Boşluk'],['Ses, tam ekran ve menü','M / F / Esc']]);
const instructions='<p>Yolcuları E ile alıp kapıyı kapat. Shift’e basılı tut, 1. vitesi seç. W’ye basıp W basılıyken Shift’i bırak. Dururken Shift ve S’ye birlikte bas. Motor stop ederse Shift + T ile çalıştır.</p>';
function panel(title,html,buttons){
 resetInput();playing=false;engineSound(0,0,0);
 $('veil').hidden=false;$('panel').querySelector('h2').textContent=title;$('content').innerHTML=html;$('actions').replaceChildren();
 buttons.forEach(([label,fn],i)=>{let b=document.createElement('button');b.className=i?'soft':'yellow';b.textContent=label;b.onclick=fn;$('actions').appendChild(b)})
}
function hide(){$('veil').hidden=true}
function home(){
 hide();$('lobby').hidden=true;phase='home';playing=false;game=null;$('hud').hidden=$('cam').hidden=$('pause').hidden=true;$('splash').hidden=false;record()
}
function start(){
 enable();sound('click');hide();$('lobby').hidden=true;phase='trip';game=new Trip(sound,choice);$('manifest').hidden=true;resetInput();active=-1;mode=0;cut=true;rpm=780;frames=0;perfTime=performance.now();
 $('hud').hidden=$('cam').hidden=$('pause').hidden=false;$('splash').hidden=true;
 playing=true;render(.1);last=performance.now()
}
function resume(){hide();playing=true;last=performance.now();resetInput();if(game.clutch){key.clutch=true;game.say('Debriyajı devralmak için Shift’e basıp bırak.',2.8)}}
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
function lobby(){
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
$('open').onclick=operate;
function clutch(down){
 if(!playing)return;
 key.clutch=down;game.pedal(down,!!key.gas)
}
function pick(n){if(playing)game.shift(n)}
const layout=[[1,16,16],[3,50,16],[5,84,16],[2,16,84],[4,50,84],[-1,84,84],[0,50,50]];
for(let [n,x,y] of layout){
 let b=document.createElement('button');b.dataset.gear=n;b.textContent=n===-1?'R':n||'N';
 b.style.setProperty('--x',x+'%');b.style.setProperty('--y1',y+'%');b.title=(n===-1?'Geri':n===0?'Boş':n+'. vites')+'  ·  Shift';
 $('gate').appendChild(b)
}
function gatePoint(e){
 let r=$('gate').getBoundingClientRect(),x=(e.clientX-r.x)/r.width*100,y=(e.clientY-r.y)/r.height*100;
 if(x< -16||x>116||y< -16||y>116)return null;
 if(y>=33&&y<=67)return layout[6];
 return layout[(y>50?3:0)+(x<33?0:x<67?1:2)]
}
$('gate').onpointerdown=e=>{
 if(e.button!==0||!playing)return;
 e.preventDefault();if(!key.clutch){pick(0);return}
 drag=true;$('gate').setPointerCapture(e.pointerId)
};
$('gate').onpointermove=e=>{
 if(!drag)return;
 let pt=gatePoint(e);if(pt){$('knob').style.left=pt[1]+'%';$('knob').style.top=pt[2]+'%'}
};
$('gate').onpointerup=e=>{if(!drag||e.button!==0)return;drag=false;let pt=gatePoint(e);if(pt&&key.clutch)pick(pt[0])};
$('gate').onlostpointercapture=()=>{drag=false};
$('gate').onclick=e=>{if(e.detail===0&&e.target.dataset.gear!=null)pick(+e.target.dataset.gear)};
$('ignition').onclick=()=>{if(playing)game.ignition()};
function hold(el,fn){
 el.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();el.setPointerCapture(e.pointerId);fn(true)};
 el.onlostpointercapture=()=>fn(false)
}
hold($('clutch'),clutch);hold($('horn'),horn);
function resetInput(){horn(false);drag=false;look=null;shifts.clear();key={clutch:false}}
addEventListener('contextmenu',e=>{if(playing)e.preventDefault()});
addEventListener('pointerdown',e=>{
 if(!playing||active!==0||e.button!==2)return;
 e.preventDefault();look={id:e.pointerId,x:e.clientX,y:e.clientY,ax:game.lookX,ay:game.lookY};
 $('hud').setPointerCapture(e.pointerId)
});
addEventListener('pointermove',e=>{
 if(!look||look.id!==e.pointerId||!playing)return;
 game.lookX=clamp(look.ax+(e.clientX-look.x)/innerWidth*5.6,-2.45,2.72);
 game.lookY=clamp(look.ay-(e.clientY-look.y)/innerHeight*2.1,-.86,.72)
});
for(let evt of ['pointerup','pointercancel','lostpointercapture'])addEventListener(evt,e=>{if(look&&look.id===e.pointerId)look=null});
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
 if(k==='KeyT')game.ignition();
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
 $('ignition').hidden=g.engine;set($('current'),g.engine?g.label:'STOP');set($('velocity'),g.kph);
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
 let k='',msg='';
 if(st==='ready'){k='E';msg=g.idx===6&&!g.hail?'Kapıyı kapat ve seferi bitir':'Kapıyı kapat'}
 else if(st!=='drive'){msg=st==='close'?'Kapı kapanıyor…':st==='open'?'Kapı açılıyor…':g.jobs.some(j=>j.leaving&&!j.done)?'Yolcular iniyor…':g.waiting===1?'Yolcu biniyor…':'Yolcular biniyor…'}
 else if(!g.engine){k=g.clutch?'T':'Shift + T';msg='Motor stop etti. Marşa bas.'}
 else if(g.parked){k='E';msg=g.idx===0||g.hail?'Kapıyı aç ve yolcu al':'Kapıyı aç'}
 else if(g.clutch&&g.kph<3&&g.gear!==1&&g.gear!==-1){k=d<-6.5?'R':'1';msg=d<-6.5?'Geri vitesi seç':'Birinci vitese tak'}
 else if(g.clutch&&g.gear){k=key.gas?'Shift':'W';msg=key.gas?'W basılıyken Shift’i bırak':'Gaz ver, sonra Shift’i bırak'}
 else if(d< -6.5&&!g.hail&&!g.reverse){k=g.kph>0?'S + Shift':'Shift + R';msg=g.kph>0?'Durağı geçtin, dur':'Geri vitese geç'}
 else if(!g.gear&&g.kph<3){k='Shift + 1';msg='Debriyaja bas, birinci vitese tak'}
 else if(g.reverse){k=d< -5?'W':'Shift + 1';msg=d< -5?'Yavaşça geri gel':'Birinci vitese geç'}
 else if(d<19&&g.offset<2.5){k=g.kph===0?'W + D':'D';msg='Sağa yanaş'}
 else if(d<6.6&&abs(g.angle-yaw(g.s))>=.28){msg='Yola paralel dur'}
 else if(sig&&sig.d>=0&&sig.d<max(10,g.v*g.v/8+14)&&sig.c===0){k=g.v>.35?'S':'';msg=k?'Kırmızı ışık, yavaşla':'Yeşili bekle'}
 else if(d<max(6.59,g.v*g.v/7+g.v*.6+4)&&g.v>.3){k='S';msg=g.hail?'Yolcu almak için dur':d<7?'Durakta dur':'Durağa yaklaşıyorsun'}
 else if(g.kph<7&&g.kph>1&&!g.clutch&&key.brake){k='Shift';msg='Dururken debriyaja bas'}
 else if(abs(g.v)<.4){k='W';msg='Hareket et'}
 else if(g.kph>50){msg='Hız sınırı 50 km/h'}
 else if(g.offset<.9){k='D';msg='Sağ şeride dön'}
 else if(g.gear>0&&g.gear<5&&g.rpm>3470&&!g.clutch){k='Shift + '+(g.gear+1);msg='Vites yükselt'}
 $('tip').hidden=!msg;$('tip').firstChild.hidden=!k;set($('tip').firstChild,k);set($('tip').lastChild,msg);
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
 if(phase==='lobby'){if($('veil').hidden&&now-last>31){showCar(min((now-last)/1000,.1));last=now}return}
 if(!playing)return;
 let dt=clamp((now-last)/1000,0,.14);last=now;
 advance(dt);render(dt);if(!game.running)end();
 if(++frames>=70){
   let fps=frames*1000/(now-perfTime);
   if(fps<33&&resolution>.68){resolution*=.85;resize()}
   frames=0;perfTime=now
 }
}
T.DefaultLoadingManager.onLoad=()=>{$('start').textContent='Başla';$('play').disabled=false};
T.DefaultLoadingManager.onError=()=>{$('start').textContent='Görsel yüklenemedi'};
requestAnimationFrame(frame);
if(TEST)window.test={curve,yaw,start,gl,scene,world,get g(){return game},get view(){return active},render,advance,key(k){key=k},freeze(){playing=false;engineSound(0,0,0)},resume,end};
