'use strict';
const bee=false, art={"bee":["..cc.......cc..",".cwwc.....cwwc.","cwwwwc.y.cwwwwc","cwwwoyyyyyowwwc",".ccoyyyyyyyocc.","..oynccnnccnyo.","..oynwwnnwwnyo.","...onnnnnnnno..","..ooyyyyyyyoo..",".o..onnnnno..o.",".....oyyyo.....",".......o......."],"ship":["......w......",".....cwc.....",".....cwc.....","....cwwwc....",".r..wwnww..r.",".r.wwcncww.r.","rrwwcnnncwwrr","rwcwwwwwwwcwr","cc..rr.rr..cc","....oy.yo....",".....y.y....."],"acro":[".....yyy......","....rrrrr.....","...rrrwwrr....","...ooooooo....","...oppnpnp....","...opppppr....","....pprrp.....","p..cwwwwwc..p.",".cccrryrrccc..","....rrrrr.....","....yywyy.....","....cc.cc.....","...cc...cc....","..www...www..."],"lion":["..........ooo...",".........oyyyo..","o.......oynyyno.",".y......oyyyyyy.","..yyyyyyoywwnw..","..yyrryyyoooo...","..yyyyyyyyy.....","..yy.....yy.....",".www.....www...."]}, pal={"c":"#40daf6","w":"#fff9dd","y":"#ffcf44","o":"#eb7626","n":"#161431","r":"#f53e51","p":"#ffbf91"}, $=id=>document.getElementById(id), canvas=$('screen'),ctx=canvas.getContext('2d'),modal=$('modal');
const names=bee?['星塵前哨','雙翼突襲','蜂后要塞','赤色星環','流星蜂群','極光母艦']:['火圈飛獅','高空走索','彩球巡遊','木馬飛越','雲端鞦韆','彈床派對'];
const tip=bee?'左右移動，按住射擊。擊落俯衝蜂可取得三向火力，每三波迎戰蜂后。':'左右控制速度，按跳躍越過障礙。穿過火圈中心、收集星星加分。鞦韆可二段跳，彈床自動彈起，空中可再跳一次。';
$('tips').textContent=tip+'　鍵盤 ← →、空白鍵或 Z、P 暫停。';
$('stage').innerHTML=names.map((n,i)=>'<option>'+(i+1)+'　'+n+'</option>').join('');
const key='arcade.'+(bee?'swarm':'circus')+'.v1.';
let audio,mute=false,W,H=300,t,x,y,v,score,hp,round,diff,practice,state='home',inv,objects,shots,fx,cd,power,dist,jumps,buffer,seed,combo;
const pressed=new Map(),down=k=>[...pressed.values()].includes(k),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function label(s,x,y,c='#fff',size=11){ctx.font='bold '+size+'px monospace';ctx.fillStyle=c;ctx.fillText(s,x,y)}
function sprite(k,x,y,z=2,flip=false){
 const rows=art[k];rows.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(pal[r[i]])box(x+(i-r.length/2)*z,y+((flip?r.length-1-j:j)-rows.length/2)*z,z,z,pal[r[i]])})
}
function tone(f,d=.09){
 if(!audio||mute)return;const a=audio.createOscillator(),g=audio.createGain();a.type='square';a.frequency.value=f;g.gain.value=.035;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d);a.connect(g).connect(audio.destination);a.start();a.stop(audio.currentTime+d)
}
function burst(a,b,c){for(let i=0;i<12;i++)fx.push({x:a,y:b,u:Math.cos(i*2.4)*65,v:Math.sin(i*2.4)*65,l:.35,c})}
function best(save=false){let k=key+$('level').selectedIndex,n=0;try{n=Number(localStorage.getItem(k))||0;if(save&&!practice&&score>n)localStorage.setItem(k,n=score)}catch{}$('best').textContent='BEST '+String(n).padStart(6,'0')}
$('level').onchange=()=>best();best();
$('mode').onchange=()=>$('stage').disabled=!$('mode').selectedIndex;
function release(){pressed.clear();buffer=0;document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))}
function popup(title,body,actions){
 release();modal.innerHTML='<h2>'+title+'</h2><p>'+body+'</p>';
 actions.forEach(([name,fn],i)=>{let b=document.createElement('button');b.textContent=name;if(!i)b.className='gold';b.onclick=()=>{modal.close();fn()};modal.append(b)});modal.showModal()
}
modal.oncancel=e=>e.preventDefault();
function home(){state='home';$('game').hidden=true;$('home').hidden=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
function pause(){if(state!='play')return;state='pause';popup('遊戲暫停',names[round%6]+'　'+score,[['繼續',()=>state='play'],['回首頁',home]])}
function sound(){mute=!mute;$('sound').textContent=mute?'聲關':'聲開'}
$('help').onclick=()=>popup('遊戲說明',$('tips').textContent+' 經典模式每六關加速一輪，練習不計紀錄。',[['返回',home]]);
$('settings').onclick=()=>popup('遊戲設定','音效與配樂　'+(mute?'關':'開'),[['切換音效',sound],['返回',home]]);
$('pause').onclick=pause;$('sound').onclick=sound;
function full(){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});else popupFull()}
function popupFull(){if(state!='play')return;state='pause';popup('已填滿可用畫面','若仍看到 Safari 工具列，可加入主畫面後開啟。',[['繼續',()=>state='play']])}
$('full').onclick=full;
function start(){
 if(!audio&&window.AudioContext)audio=new AudioContext();audio?.resume();
 practice=!!$('mode').selectedIndex;round=practice?$('stage').selectedIndex:0;diff=$('level').selectedIndex;hp=[5,3,2][diff];score=0;
 $('home').hidden=true;$('game').hidden=false;resize();init()
}
$('go').onclick=start;
function resize(){
 if($('game').hidden)return;
 let old=W;W=Math.round(clamp(H*canvas.clientWidth/canvas.clientHeight,240,640));canvas.width=W;canvas.height=H;
 if(old&&state!='home'){x*=W/old;for(let a of [...objects,...shots])a.x*=W/old;if(state==='pause')paint()}
}
addEventListener('resize',resize);
function init(){
 release();state='play';seed=round+17;t=dist=v=cd=power=jumps=combo=0;inv=1;x=bee?W/2:W*.19;y=bee?207:0;objects=[];shots=[];fx=[];
 let n=round%6;
 if(bee){
 let boss=n%3===2;
 for(let j=0;j<(boss?2:3);j++)for(let i=0;i<7;i++)objects.push({x:W*(i+1)/8,y:40+j*29+(boss?35:0),i,j,h:1,d:0});
 if(boss)objects.push({x:W/2,y:45,boss:true,h:16+round*2,d:0})
 }else{
 let a=190;
 for(let i=0;i<10;i++){objects.push({x:a,high:n===1&&i%3===2,star:i%2===0});a+=157+random()*65}
 }
 tone(523)
}
function end(win){
 state='end';best(true);tone(win?880:98,.4);
 popup(win?'第 '+(round+1)+' 關完成':'挑戰結束','得分 '+score+'　'+names[round%6],[[win&&!practice?'下一關':'再玩一次',win&&!practice?()=>{round++;init()}:start],['回首頁',home]])
}
function hit(){if(inv>0)return;inv=1.65;power=combo=0;tone(110,.3);burst(x,bee?y:175-y,pal.r);if(--hp<=0)end(false)}
function circus(dt,speed){
 let n=round%6,velocity=clamp(112*speed+(down('R')?44:0)-(down('L')?55:0),55,182);
 dist+=dt*velocity;
 if((buffer>0&&(y===0||(n===4||n===5)&&jumps<2))||(n===5&&y===0)){v=n===5&&!buffer?178:326;jumps++;buffer=0;tone(440)}
 v-=680*dt;y+=v*dt;if(y<=0){y=v=jumps=0}
 for(let o of objects){
 let dx=o.x-dist;
 if(o.star&&!o.got&&Math.abs(dx)<20&&Math.abs(y-72)<22){o.got=true;score+=150;burst(x+dx,109,pal.y);tone(988)}
 if(!o.done&&Math.abs(dx)<10&&(o.high?y>18:y<[32,24,32,39,46,38][n]||n===0&&y>102)){o.done=true;hit();if(state!='play')return}
 if(!o.done&&dx< -10){o.done=true;score+=100;tone(660)}
 }
 if(dist>objects[9].x+70)end(true)
}
function swarm(dt,speed){
 x=clamp(x+dt*185*(Number(down('R'))-Number(down('L'))),14,W-14);
 cd-=dt;power-=dt;
 if(down('A')&&cd<=0){cd=.14;tone(740,.04);for(let u of power>0?[-72,0,72]:[0])shots.push({x,y:y-10,u,v:-310})}
 let firing=Math.floor(t*speed*1.65)!==Math.floor((t-dt)*speed*1.65);
 if(firing&&objects.length){
 let a=objects[Math.floor(random()*objects.length)];
 shots.push({x:a.x,y:a.y,u:clamp((x-a.x)*.45,-60,60),v:105*speed});
 if(!a.boss&&!a.d&&random()<.52){a.d=.001;a.origin=a.x;a.target=x;a.base=a.y}
 }
 for(let a of objects){
 if(a.d){a.d+=dt*speed*.59;a.x=a.origin+(a.target-a.origin)*Math.sin(a.d*1.57)+24*Math.sin(a.d*6.28);a.y=a.base+220*a.d;if(a.y>260)a.d=0}
 else if(a.boss)a.x=W/2+Math.sin(t*1.6)*W*.31;
 else {a.x=W*(a.i+1)/8+Math.sin(t*2+a.j*.6)*W*.064;a.y=40+a.j*29+(round%3===2?35:0)+Math.sin(t*3+a.i)*5}
 if(Math.abs(a.x-x)<18&&Math.abs(a.y-y)<15)hit();
 if(state!='play')return
 }
 for(let b of shots){
 b.x+=dt*b.u;b.y+=dt*b.v;
 if(b.v>0){if(Math.abs(b.x-x)<10&&Math.abs(b.y-y)<11){b.dead=true;hit();if(state!='play')return}}
 else for(let a of objects)if(a.h>0&&Math.abs(a.x-b.x)<(a.boss?27:14)&&Math.abs(a.y-b.y)<(a.boss?22:12)){
 b.dead=true;if(--a.h===0){score+=a.boss?1000:a.d?300:100;if(a.d)power=6;burst(a.x,a.y,pal.y);tone(220)}else{score+=10;burst(a.x,a.y,pal.c)}break
 }
 }
 shots=shots.filter(b=>!b.dead&&b.y>0&&b.y<290);objects=objects.filter(a=>a.h>0);if(!objects.length)end(true)
}
function paint(){
 let n=round%6;
 box(0,0,W,H,bee?'#101132':['#61234d','#262452','#793348','#413279','#2a244c','#702052'][n]);
 if(bee){
 for(let i=0;i<99;i++)box(i*137%W,(i*i+30*t*(i%3+1))%300,1,1+i%3,i%3?'#6165aa':'#e1e4ff');
 for(let a of objects){sprite('bee',a.x,a.y,a.boss?4:2,false);if(a.boss)box(a.x-20,a.y-25,40*a.h/(16+round*2),2,pal.r)}
 for(let b of shots)box(b.x-2,b.y,4,8,b.v<0?pal.c:pal.r);
 if(inv<=0||Math.floor(t*10)%2)sprite('ship',x,y);
 if(power>0)label('×3 '+Math.ceil(power)+'s',x-15,y+24,pal.c)
 }else{
 for(let i=0;i<W;i+=20){box(i,19,20,18+Math.round(7*Math.cos(i*.15)),i%40?pal.r:pal.w);box(i,45,4,4,pal.y)}
 for(let i=0;i<W+40;i+=40){let a=i-dist*.22%40;box(a,52,3,153,'#281839');for(let j=0;j<4;j++){box(a+j*10,174+4*Math.sin(t*6+i+j),6,7,pal.p);box(a+j*10,182,7,12,[pal.c,pal.r,pal.y,pal.w][j])}}
 box(0,195,W,105,'#211636');box(0,195,W,n===1?2:7,pal.y);
 for(let i=0;i<W+22;i+=22)box(i-dist%22,206,16,5,pal.r);
 for(let o of objects){
 let a=x+o.x-dist;if(a< -30||a>W+30)continue;
 if(o.star&&!o.got)label('★',a-8,116,pal.y,18);
 if(!n){for(let i=0;i<40;i++){let u=a+15*Math.cos(i*.157),q=122+64*Math.sin(i*.157);box(u-4,q,8,10,pal.r);box(u-2,q,4,6,pal.y)}}
 else if(n===1)sprite('bee',a,o.high?134:181);
 else if(n===2){ctx.fillStyle=pal.c;ctx.beginPath();ctx.arc(a,179,16,0,7);ctx.fill();box(a-15,176,30,6,pal.w)}
 else if(n===3){box(a-10,156,20,39,pal.o);box(a-14,156,28,8,pal.w);box(a-10,174,20,5,pal.r)}
 else if(n===4){for(let j=0;j<3;j++)box(a-15+j*5,180-15*j,32-10*j,15,[pal.r,pal.c,pal.y][j])}
 else {box(a-12,157,24,38,pal.r);box(a-4,157,8,38,pal.y);box(a-15,153,30,9,pal.y)}
 }
 if(inv<=0||Math.floor(t*10)%2){
 let q=195-y;
 if(n===0){sprite('lion',x,q-9);q-=14}
 if(n===2){ctx.fillStyle=pal.y;ctx.beginPath();ctx.arc(x,q-10,10,0,7);ctx.fill();box(x-10,q-11,20,3,pal.r);q-=20}
 if(n===3){box(x-14,q-18,28,10,pal.p);box(x+9,q-29,11,17,pal.p);box(x+9,q-30,4,18,pal.o);for(let i of [-11,8])box(x+i,q-9,4,9,pal.w);q-=18}
 if(n===4){for(let i of [-14,14])box(x+i,48,1,Math.max(0,q-67),pal.w);box(x-16,q-20,32,3,pal.y)}
 if(n===5)box(x-19,190,38,6,pal.c);
 sprite('acro',x,q-14)
 }
 box(0,217,W*dist/(objects[9].x+70),3,pal.c)
 }
 for(let f of fx)box(f.x,f.y,3,3,f.c);
 box(0,0,W,19,'#081121');label('♥ '+hp+'   '+String(score).padStart(6,'0'),7,14,pal.y);label((round+1)+' '+names[n],W-108,14);
}
function step(dt){
 let before=t;t+=dt;inv-=dt;buffer-=dt;
 if(Math.floor(t*4)!==Math.floor(before*4))tone([262,330,392,523,440,392,330,294][Math.floor(t*4)%8]*(bee?.5:1),.045);
 let speed=Math.min(1.55,.84+.16*diff+.045*round);
 if(bee)swarm(dt,speed);else circus(dt,speed);
 for(let f of fx){f.x+=f.u*dt;f.y+=f.v*dt;f.l-=dt}fx=fx.filter(f=>f.l>0)
}
let last=0;
function frame(now){
 let dt=Math.min(.1,(now-last)/1000);last=now;
 if(state==='play'){while(dt>0&&state==='play'){step(Math.min(dt,1/90));dt-=1/90}paint()}
 requestAnimationFrame(frame)
}
function press(id,k){if(state==='play'){pressed.set(id,k);if(k==='A')buffer=.13}}
for(let b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,b.dataset.k);b.classList.add('held')};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{pressed.delete(e.pointerId);b.classList.remove('held')}
}
$('game').oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{
 if(state!='play')return;
 let k=({ArrowLeft:'L',ArrowRight:'R',KeyZ:'A',Space:'A',ArrowUp:'A'})[e.code];
 if(k){e.preventDefault();if(!e.repeat)press(e.code,k)}
 if(e.code==='KeyP')pause()
});
addEventListener('keyup',e=>pressed.delete(e.code));addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('status').textContent='● 已可離線遊玩'}).catch(()=>{$('status').textContent='連線遊玩'});
else $('status').textContent='連線遊玩';
requestAnimationFrame(frame);