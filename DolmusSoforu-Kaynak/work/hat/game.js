import * as T from 'three';
import {town,driveCamera} from './world.js';
import {cockpit} from './cockpit.js';
import {Trip,stops,curve,yaw,ease,abs,min,max,clamp} from './route.js';
import {enable,engineSound,sound,mute,muted} from './sound.js';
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
let best=0,assist=true;try{assist=localStorage.getItem('d34assist')!=='off';best=+localStorage.getItem('d34best')||0}catch{}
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
const help=rows([['Gaz ve fren','W / S'],['Direksiyon','A / D'],['Sert fren','Boşluk'],['Kapıyı aç veya kapat','E'],['İleri ve geri vites','R'],['Sol ve sağ sinyal','Z / X'],['Dörtlü flaşör','V'],['Yolcu listesi','Tab'],['Kamera ve korna','C / H'],['Direksiyon desteğini değiştir','K'],['Ses ve tam ekran','M / F'],['Duraklat','Esc']]);
function panel(title,html,buttons){
 key={};playing=false;engineSound(0,0,0);
 $('veil').hidden=false;$('panel').querySelector('h2').textContent=title;$('content').innerHTML=html;$('actions').replaceChildren();
 buttons.forEach(([label,fn],i)=>{let b=document.createElement('button');b.className=i?'soft':'yellow';b.textContent=label;b.onclick=fn;$('actions').appendChild(b)})
}
function hide(){$('veil').hidden=true}
function home(){
 hide();phase='home';playing=false;game=null;$('hud').hidden=$('cam').hidden=$('pause').hidden=true;$('splash').hidden=false;record()
}
function start(){
 enable();sound('click');hide();phase='trip';game=new Trip(sound);$('manifest').hidden=true;game.assist=assist;key={};active=-1;mode=0;cut=true;rpm=780;frames=0;perfTime=performance.now();
 $('hud').hidden=$('cam').hidden=$('pause').hidden=false;$('splash').hidden=true;
 playing=true;render(.1);last=performance.now()
}
function resume(){hide();playing=true;last=performance.now();key={}}
function pause(){
 if(playing)panel('Sefer duraklatıldı',help.replace('desteğini değiştir','desteği '+(game.assist?'açık':'kapalı')),[['Devam et',resume],['Ana menü',home]])
}
function end(){
 phase='finished';let g=game;
 best=max(best,g.paid);try{localStorage.setItem('d34best',String(best))}catch{}
 const tm=Math.floor(g.t/60)+' dk '+Math.floor(g.t%60)+' sn';
 panel('Çengelköy’e vardın','<p>'+g.served+' yolcu taşıdın. Günün hasılatı <b style="color:#ffc851">'+g.paid+' ₺</b>.</p>'+rows([['Sefer süresi',tm],['Uğradığın duraklar',(7-g.missed)+' / 7'],['Yol kenarından alınanlar',g.extra],['İnen yolcular',g.delivered],['Kırmızı ışık ihlali',g.red],['Araçla temas',g.impacts],['Sürüş puanı',g.score+' / 100'],['En iyi hasılat',best+' ₺']]),[['Yeni sefer',start],['Ana menü',home]])
}
$('keys').onclick=()=>panel('Nasıl sürülür?','<p>Sarı çizgilerin içinde sağa yanaş ve dur. El kaldıran yolcuları da yol kenarından alabilirsin. Kapıyı aç, yolcuların inip binmesini bekle. Ücretler otomatik toplanır. Kapıyı kapattıktan sonra hareket et.</p>'+help,[['Tamam',hide]]);
$('play').onclick=start;$('pause').onclick=pause;
function change(){
 if(!playing)return;
 if(game.stage!=='drive'){cut=!cut;if(!cut)mode=mode===0?1:0}
 else mode=1-mode
}
$('cam').onclick=change;
$('nav').onclick=()=>{$('manifest').hidden=!$('manifest').hidden};
$('audio').onclick=()=>{mute();$('audio').innerHTML=icon(muted?'muted':'audio')};
$('full').onclick=()=>{if(window.chrome?.webview)window.chrome.webview.postMessage('fullscreen');else if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})};
function operate(){if(!playing)return;if(game.stage==='drive')cut=true;game.toggle()}
$('open').onclick=operate;$('rev').onclick=()=>{if(playing)game.reverseGear()};
addEventListener('keydown',e=>{
 const k=e.code;
 if(k in controls||playing&&k==='Tab'||k==='Enter'||k==='Escape')e.preventDefault();
 if(e.repeat)return;
 if(k==='Escape'){
  if(playing)pause();else if(phase==='trip')resume();else if(phase==='finished')home();else hide();return
 }
 if(k==='KeyF')$('full').click();
 if(k==='KeyM')$('audio').click();
 if(!playing){
   if(k==='Enter'&&!$('play').disabled){if(!$('veil').hidden)$('actions').firstChild.click();else start()}
   return
 }
 if(k in controls)key[controls[k]]=true;
 if(k==='KeyK'){game.assist=assist=!assist;try{localStorage.setItem('d34assist',assist?'on':'off')}catch{}game.say(assist?'Direksiyon desteği açık':'Direksiyon desteği kapalı');sound('click')}
 if(k==='Tab')$('nav').click();
 if(k==='KeyZ'||k==='KeyX'||k==='KeyV')game.signalChange(k==='KeyZ'?-1:k==='KeyX'?1:2);
 if(k==='KeyH')sound('horn');
 if(k==='KeyC')change();
 if(k==='KeyE')operate();
 if(k==='KeyR')game.reverseGear()
});
addEventListener('keyup',e=>{if(e.code in controls)key[controls[e.code]]=false});
addEventListener('blur',()=>{key={};if(playing&&!TEST&&document.visibilityState==='hidden')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!TEST)pause()});
document.querySelectorAll('[data-move]').forEach(b=>{
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);key[b.dataset.move]=true};
 b.onlostpointercapture=()=>key[b.dataset.move]=false
});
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
 set($('count'),g.ride.length+' / 15');set($('score'),g.score);set($('money'),g.paid+' ₺');
 set($('gear'),g.reverse?'R':g.door?'N':'D');set($('km'),g.kph);$('km').style.color=g.kph>50?'#ff8253':'';
 let signal=$('traffic');signal.hidden=st!=='drive'||!sig||sig.d>60||sig.d< -1;
 if(!signal.hidden){signal.firstChild.style.color=['#ff443d','#ffb91b','#56f99a'][sig.c];set(signal.lastChild,max(0,Math.round(sig.d))+' m')}
 let k='',msg='';
 if(st==='ready'){k='E';msg=g.idx===6&&!g.hail?'Kapıyı kapat ve seferi bitir':'Kapıyı kapat'}
 else if(st!=='drive'){msg=st==='close'?'Kapı kapanıyor…':st==='open'?'Kapı açılıyor…':g.jobs.some(j=>j.leaving&&!j.done)?'Yolcular iniyor…':g.waiting===1?'Yolcu biniyor…':'Yolcular biniyor…'}
 else if(g.parked){k='E';msg=g.idx===0||g.hail?'Kapıyı aç ve yolcu al':'Kapıyı aç'}
 else if(d< -6.5&&!g.hail){k=g.kph>0?'S':g.reverse?'W':'R';msg=g.kph>0?'Durağı geçtin, dur':g.reverse?'Yavaşça geri gel':'Geri vitese geç'}
 else if(g.reverse){k='R';msg='İleri vitese geç'}
 else if(d<19&&g.offset<2.5){k=g.kph===0?'W + D':'D';msg='Sağa yanaş'}
 else if(d<6.6&&abs(g.angle-yaw(g.s))>=.28){msg='Yola paralel dur'}
 else if(sig&&sig.d>=0&&sig.d<max(10,g.v*g.v/8+14)&&sig.c===0){k=g.v>.35?'S':'';msg=k?'Kırmızı ışık, yavaşla':'Yeşili bekle'}
 else if(d<max(6.59,g.v*g.v/7+g.v*.6+4)&&g.v>.3){k='S';msg=g.hail?'Yolcu almak için dur':d<7?'Durakta dur':'Durağa yaklaşıyorsun'}
 else if(abs(g.v)<.4){k='W';msg='Hareket et'}
 else if(g.kph>50){msg='Hız sınırı 50 km/h'}
 else if(g.offset<.9){k='D';msg='Sağ şeride dön'}
 else if(g.idx===1&&g.s<36){msg='A / D  Direksiyon     ·     S  Fren'}
 $('tip').hidden=!msg;$('tip').firstChild.hidden=!k;set($('tip').firstChild,k);set($('tip').lastChild,msg);
 $('note').hidden=g.t>g.until||!g.warning;set($('note'),g.warning)
}
function render(dt){
 const g=game,view=g.stage!=='drive'&&cut?2:g.reverse?3:mode;
 let speed=g.kph,shift=speed<16?0:speed<31?10:speed<46?22:35;
 rpm=ease(rpm,780+(speed-shift)*72+g.throttle*310,dt*8);
 engineSound(rpm,abs(g.v),g.throttle);
 world.update(g,dt);world.bus.g.visible=view===1||view===2;
 driveCamera(cam,g,view);world.dome.position.copy(cam.position);
 gl.setRenderTarget(null);gl.clear();gl.shadowMap.autoUpdate=true;gl.render(scene,cam);gl.shadowMap.autoUpdate=false;
 if(view===0)cab.draw(gl,scene,world,g,rpm);
 hud(g,view);active=view
}
function advance(delta){let left=delta;while(left>0&&game.running){let step=min(left,1/60);game.step(step,key);left-=step}}
function frame(now){
 requestAnimationFrame(frame);
 if(!playing)return;
 let dt=clamp((now-last)/1000,0,.14);last=now;
 advance(dt);render(dt);if(!game.running)end();
 if(++frames>=70){
   let fps=frames*1000/(now-perfTime);
   if(fps<33&&resolution>.68){resolution*=.85;resize()}
   frames=0;perfTime=now
 }
}
T.DefaultLoadingManager.onLoad=()=>{$('start').textContent='Sefere başla';$('play').disabled=false};
T.DefaultLoadingManager.onError=()=>{$('start').textContent='Görsel yüklenemedi'};
requestAnimationFrame(frame);
if(TEST)window.test={curve,yaw,start,gl,scene,world,get g(){return game},get view(){return active},render,advance,key(k){key=k},freeze(){playing=false;engineSound(0,0,0)},resume,end};
