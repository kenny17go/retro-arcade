'use strict';
const bee=true, art={"bee":["..cc.......cc..",".cwwc.....cwwc.","cwwwwc.y.cwwwwc","cwwwoyyyyyowwwc",".ccoyyyyyyyocc.","..oynccnnccnyo.","..oynwwnnwwnyo.","...onnnnnnnno..","..ooyyyyyyyoo..",".o..onnnnno..o.",".....oyyyo.....",".......o......."],"ship":["......w......",".....cwc.....",".....cwc.....","....cwwwc....",".r..wwnww..r.",".r.wwcncww.r.","rrwwcnnncwwrr","rwcwwwwwwwcwr","cc..rr.rr..cc","....oy.yo....",".....y.y....."],"acro":[".....yyy......","....rrrrr.....","...rrrwwrr....","...ooooooo....","...oppnpnp....","...opppppr....","....pprrp.....","p..cwwwwwc..p.",".cccrryrrccc..","....rrrrr.....","....yywyy.....","....cc.cc.....","...cc...cc....","..www...www..."],"lion":["..........ooo...",".........oyyyo..","o.......oynyyno.",".y......oyyyyyy.","..yyyyyyoywwnw..","..yyrryyyoooo...","..yyyyyyyyy.....","..yy.....yy.....",".www.....www...."]}, pal={"c":"#40daf6","w":"#fff9dd","y":"#ffcf44","o":"#eb7626","n":"#161431","r":"#f53e51","p":"#ffbf91"}, $=id=>document.getElementById(id), canvas=$('screen'),ctx=canvas.getContext('2d'),modal=$('modal');
const zones=['星塵前哨','雙翼突襲','赤色星環','流星蜂群','極光戰區'];
const bossNames=['脈衝閘門','雙翼領航者','赤環守衛','流星裂隙','極光核心'];
const patterns=['扇面','斜列','雙翼','弧環','階梯','收縮','交叉','波帶','分流'];
const names=Array.from({length:50},(_,i)=>zones[Math.floor(i/10)]+' '+(i%10+1)+' · '+(i%10===9?bossNames[Math.floor(i/10)]:patterns[i%10]));
const paletteZone=['#030713','#041419','#170911','#101021','#071728'];
let stageStats,drone,ally=0,bonus=false,bonusTime=0,bonusHits=0,bonusTargets=[],bonusIndex=0,lastBonus=0,bossFired=0;
function metrics(){return {shots:0,hits:0,kills:0,chain:0,bestChain:0,damage:0,clock:0}}
function accuracy(){return stageStats.shots?Math.min(100,Math.round(stageStats.hits/stageStats.shots*100)):0}
function awardKill(a){score+=a.boss?1000:a.d?300:100;stageStats.kills++;stageStats.chain++;stageStats.bestChain=Math.max(stageStats.bestChain,stageStats.chain);stageStats.clock=2.5;if(stageStats.chain>=3)score+=Math.min(200,(stageStats.chain-2)*25)}
function rescue(a){if(round>=4&&!drone&&ally<=0&&a.role==='command'&&!a.boss){drone={x:a.x,y:a.y,life:6};tone(660,.09)}}

const tip=bee?'左右移動，按住射擊。擊落俯衝蜂可取得三向火力；第5關起擊落指揮機可救援支援無人機。每十關迎戰不同首領。':'左右控制速度，按跳躍越過障礙。穿過火圈中心、收集星星加分。鞦韆可二段跳，彈床自動彈起，空中可再跳一次。';
$('tips').textContent=tip+'　鍵盤 ← →、空白鍵或 Z、P 暫停。';
$('stage').innerHTML=names.map((n,i)=>'<option>'+(i+1)+'　'+n+'</option>').join('');
const legacyKey='arcade.'+(bee?'swarm':'circus')+'.v1.',key='arcade.swarm.v3.';
const getSaved=k=>localStorage.getItem(k)??localStorage.getItem(legacyKey+k.slice(key.length));
let stageScore=0;let audio,mute=false,W,H=300,t,x,y,v,score,hp,round,diff,practice,state='home',inv,objects,shots,fx,cd,power,dist,jumps,buffer,seed,combo;
const pressed=new Map(),down=k=>[...pressed.values()].includes(k),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function label(s,x,y,c='#fff',size=11){ctx.font='bold '+size+'px monospace';ctx.fillStyle=c;ctx.fillText(s,x,y)}
function sprite(k,x,y,z=2,flip=false){
 const rows=art[k];rows.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(pal[r[i]])box(x+(i-r.length/2)*z,y+((flip?r.length-1-j:j)-rows.length/2)*z,z,z,pal[r[i]])})
}
function craft(a,player=false){
 const z=player?1:a.boss?1.7:.72, k=a.kind||0, c=({arc:'#f8c24b',escort:'#4be8db',intercept:'#ed454c',command:'#a786ff'})[a.role]||['#ed454c','#4be8db','#f8c24b','#a786ff','#64baff','#ff82bd'][k%6], dark='#19253f';
 ctx.save();ctx.translate(Math.round(a.x),Math.round(a.y));ctx.scale(z,z);
 const poly=(pts,fill)=>{ctx.fillStyle=fill;ctx.beginPath();pts.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v));ctx.closePath();ctx.fill()};
 if(player){
 poly([[-15,9],[-13,-2],[-7,1],[-5,-7],[0,-15],[5,-7],[7,1],[13,-2],[15,9],[6,7],[0,10],[-6,7]],'#4165a0');
 poly([[-13,7],[-11,0],[-6,3],[-3,-8],[0,-13],[3,-8],[6,3],[11,0],[13,7],[5,5],[0,8],[-5,5]],'#e5f4ff');
 poly([[-3,-4],[0,-8],[3,-4],[2,3],[-2,3]],'#30b9ef');box(-12,4,4,3,'#ef5263');box(8,4,4,3,'#ef5263');box(-5,9,3,3+Math.floor(t*20)%4,'#ffb13e');box(2,9,3,3+Math.floor(t*20)%4,'#ffb13e');
 }else{
 let wing=3+Math.sin(t*14+k)*2, shape=({arc:0,escort:1,intercept:2,command:1})[a.role]??k%3;
 for(let side of [-1,1]){
 ctx.save();ctx.scale(side,1);
 poly(shape===0?[[3,-6],[9,-11-wing],[15,-7],[13,1],[8,5],[4,3]]:shape===1?[[3,-6],[14,-10],[16,-2],[12,6],[7,10],[4,3]]:[[3,-6],[8,-15],[15,-12],[11,-2],[16,5],[5,5]],dark);
 poly(shape===0?[[4,-5],[9,-9-wing],[13,-6],[11,0],[7,3]]:shape===1?[[4,-5],[13,-8],[14,-2],[10,5],[7,8]]:[[4,-5],[8,-13],[13,-11],[9,-2],[13,3],[6,3]],c);
 poly([[6,-5],[9,-7-wing],[11,-5],[8,-1]],'#e7f9ff');
 if(shape===1)poly([[5,3],[13,5],[9,9],[4,6]],c);
 if(shape===2)poly([[4,-6],[7,-14],[10,-12],[8,-5]],c);
 ctx.restore();
 }
 poly([[-5,-8],[0,-11],[5,-8],[7,0],[4,8],[0,11],[-4,8],[-7,0]],dark);
 poly([[-4,-7],[0,-9],[4,-7],[5,0],[3,6],[0,8],[-3,6],[-5,0]],c);
 poly([[-4,-4],[-1,-2],[-1,0],[-4,-1]],'#eaffff');poly([[4,-4],[1,-2],[1,0],[4,-1]],'#eaffff');box(-3,2,6,1,dark);box(-2,5,4,2,'#ffde73');if(a.boss){box(-7,-12,14,2,'#ffde73');box(-2,-14,4,3,'#fff');}
 }
 ctx.restore();
}
function tone(f,d=.09){
 if(!audio||mute)return;const a=audio.createOscillator(),g=audio.createGain();a.type='square';a.frequency.value=f;g.gain.value=.035;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d);a.connect(g).connect(audio.destination);a.start();a.stop(audio.currentTime+d)
}
function burst(a,b,c){for(let i=0;i<12;i++)fx.push({x:a,y:b,u:Math.cos(i*2.4)*65,v:Math.sin(i*2.4)*65,l:.35,c})}
function best(save=false){let far=0;try{let k=key+'furthest.'+$('level').selectedIndex;far=Number(getSaved(k))||0;if(save&&!practice){far=Math.max(far,round+1);localStorage.setItem(k,far)}}catch{}$('far').textContent='最遠 '+(far||'—')+' 關';let k=key+$('level').selectedIndex,n=0;try{n=Number(getSaved(k))||0;if(save&&!practice&&score>n)localStorage.setItem(k,n=score)}catch{}$('best').textContent='BEST '+String(n).padStart(6,'0')}
function refreshStages(){ $('stage').innerHTML=names.map((n,i)=>'<option>'+(i+1)+'　'+n+'</option>').join('');$('stage').selectedIndex=0;$('stage').disabled=!$('mode').selectedIndex;best()}
$('level').onchange=refreshStages;$('mode').onchange=refreshStages;refreshStages();
function release(){pressed.clear();buffer=0;document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))}
function popup(title,body,actions){
 release();modal.innerHTML='<h2>'+title+'</h2><p>'+body+'</p>';
 actions.forEach(([name,fn],i)=>{let b=document.createElement('button');b.textContent=name;if(!i)b.className='gold';b.onclick=()=>{modal.close();fn()};modal.append(b)});modal.showModal()
}
modal.oncancel=e=>e.preventDefault();
function home(){refreshStages();state='home';$('game').hidden=true;$('home').hidden=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
function pause(){if(state!='play')return;state='pause';popup('遊戲暫停',names[round%50]+'　'+score,[['繼續',()=>state='play'],['自訂手把',()=>openControls(true)],['重新開始',()=>start()],['回首頁',home]])}
try{mute=getSaved(key+'mute')==='true'}catch{}
function sound(){mute=!mute;try{localStorage.setItem(key+'mute',String(mute))}catch{}$('sound').textContent=mute?'聲關':'聲開'}
$('sound').textContent=mute?'聲關':'聲開';
$('help').onclick=()=>popup('遊戲說明',$('tips').textContent+' 經典模式共五十關，逐步提升難度，練習不計紀錄。黃色突擊、青色護衛、紅色攔截、紫色指揮；驚嘆號預告俯衝。',[['返回',home]]);
$('settings').onclick=()=>popup('遊戲設定','音效與手把配置',[['自訂手把',()=>openControls(false)],['切換音效',sound],['返回',home]]);
$('pause').onclick=pause;$('sound').onclick=sound;
function full(){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});else popupFull()}
function popupFull(){if(state!='play')return;state='pause';popup('已填滿可用畫面','若仍看到 Safari 工具列，可加入主畫面後開啟。',[['繼續',()=>state='play']])}
$('full').onclick=full;
function start(){
 if(!audio&&window.AudioContext)audio=new AudioContext();audio?.resume();
 practice=!!$('mode').selectedIndex;round=practice?Math.max(0,$('stage').selectedIndex):0;diff=$('level').selectedIndex;hp=[5,3,2,2][diff];score=0;
 $('home').hidden=true;$('game').hidden=false;resize();applyControls();init()
}
$('go').onclick=start;
function resize(){
 if($('game').hidden)return;
 let old=W;W=Math.round(clamp(H*canvas.clientWidth/canvas.clientHeight,240,640));const scale=Math.max(2,Math.min(4,Math.ceil((window.devicePixelRatio||1)*canvas.clientHeight/H)));canvas.width=W*scale;canvas.height=H*scale;ctx.setTransform(scale,0,0,scale,0,0);
 if(old&&state!='home'&&objects&&shots){const r=W/old;x=clamp(x*r,14,W-14);for(const a of objects){for(const k of ['x','origin','target','returnX'])if(Number.isFinite(a[k]))a[k]*=r}for(const a of [...shots,...fx]){a.x*=r;a.u*=r}if(drone)drone.x*=r;for(const a of bonusTargets){a.x*=r;a.u*=r}if(state==='pause')paint()}
}
addEventListener('resize',resize);
const controlKey=key+'controls.v1', orientation=()=>innerWidth>innerHeight?'landscape':'portrait';
function defaults(o){return {size:o==='portrait'?64:80,alpha:42,L:[o==='portrait'?14:9,80],R:[o==='portrait'?36:24,80],A:[o==='portrait'?84:90,80]}}
let configs={};try{configs=JSON.parse(getSaved(controlKey))||{}}catch{}
function config(){let o=orientation();return configs[o]??=(defaults(o))}
function persistControls(){try{localStorage.setItem(controlKey,JSON.stringify(configs))}catch{}}
function place(b,k,area,c){let w=area.clientWidth||1,h=area.clientHeight||1,sz=Math.min(c.size,w*.28,h*.45);let px=clamp(c[k][0]*w/100,sz/2,w-sz/2),py=clamp(c[k][1]*h/100,sz/2,h-sz/2);b.style.left=px+'px';b.style.top=py+'px';b.style.width=sz+'px';b.style.height=sz+'px';b.style.background=k==='A'?'rgba(249,115,22,'+c.alpha/100+')':'rgba(100,116,139,'+c.alpha/100+')'}
function applyControls(){let c=config();for(let b of document.querySelectorAll('#pad [data-k]'))place(b,b.dataset.k,$('pad'),c)}
let editingFromGame=false;
function drawControls(){let c=config();$('orientation').textContent=orientation()==='portrait'?'直向':'橫向';$('controlSize').value=c.size;$('controlPreset').value=[54,80,100].reduce((a,b)=>Math.abs(b-c.size)<Math.abs(a-c.size)?b:a);$('controlAlpha').value=c.alpha;for(let b of document.querySelectorAll('[data-edit]'))place(b,b.dataset.edit,$('controlPreview'),c)}
function openControls(fromGame){editingFromGame=fromGame;release();$('controlEditor').hidden=false;drawControls()}
$('controlDone').onclick=()=>{persistControls();$('controlEditor').hidden=true;applyControls();if(editingFromGame)state='play'};
$('controlReset').onclick=()=>{configs[orientation()]=defaults(orientation());drawControls();persistControls()};
$('controlPreset').onchange=()=>{config().size=Number($('controlPreset').value);drawControls();persistControls()};
$('controlSize').oninput=()=>{config().size=Number($('controlSize').value);drawControls();persistControls()};
$('controlAlpha').oninput=()=>{config().alpha=Number($('controlAlpha').value);drawControls();persistControls()};
for(let b of document.querySelectorAll('[data-edit]')){let drag=null;b.onpointerdown=e=>{e.preventDefault();drag=e.pointerId;b.setPointerCapture(drag)};b.onpointermove=e=>{if(drag!==e.pointerId)return;let r=$('controlPreview').getBoundingClientRect();config()[b.dataset.edit]=[clamp((e.clientX-r.left)/r.width*100,0,100),clamp((e.clientY-r.top)/r.height*100,0,100)];drawControls()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{drag=null;persistControls()}}
addEventListener('orientationchange',release);
addEventListener('resize',()=>{applyControls();if(!$('controlEditor').hidden)drawControls()});
function init(){
 release();stageScore=score;state='play';bonus=false;bonusTargets=[];stageStats=metrics();drone=null;ally=0;bossFired=0;best(true);seed=round+17;t=dist=v=cd=power=jumps=combo=0;inv=1;x=bee?W/2:W*.19;y=bee?273:0;objects=[];shots=[];fx=[];
 let n=round%6;
 if(bee){
 let boss=round%10===9;
 for(let j=0;j<(boss?2:3);j++)for(let i=0;i<7;i++)objects.push({x:W*(i+1)/8,y:40+j*29+(boss?35:0),i,j,h:1+(round>=20&&j===0?1:0),d:0,kind:(i+j*3+round)%12,role:['arc','escort','intercept','command'][(i+j+round+Math.floor(round/10)*j)%4],entry:.25+i*.09+j*.15});
 if(boss)objects.push({x:W/2,y:45,boss:true,h:16+round*2,d:0,kind:12+Math.floor(round/10),role:'boss',entry:.65,bossType:Math.floor(round/10),warn:0,next:2.8})
 }else{
 let a=190;
 for(let i=0;i<10;i++){objects.push({x:a,high:n===1&&i%3===2,star:i%2===0});a+=157+random()*65}
 }
 tone(523)
}
function end(win){
 state='end';best(true);tone(win?880:98,.4);
 const next=()=>{round++;init()},again=()=>{if(!practice||win){start();return}score=stageScore;hp=[5,3,2,2][diff];init()};
 const body='得分 '+score+'　'+names[round%50]+'<br>命中率 '+accuracy()+'% · 擊破 '+stageStats.kills+' · 最佳連擊 '+stageStats.bestChain+' · '+(stageStats.damage===0?'無傷':'受傷 '+stageStats.damage+' 次');
 const actions=[[win&&!practice&&round<49?'下一關':'再玩一次',win&&!practice&&round<49?next:again]];
 if(win&&!practice&&round%10===4)actions.unshift(['額外精準挑戰（不扣生命）',startBonus]);
 popup(win?(round===49?'全50關完成':'第 '+(round+1)+' 關完成'):'挑戰結束',body,actions.concat([['回首頁',home]]))
}
function hit(){if(inv>0)return;inv=1.65;power=combo=ally=0;stageStats.damage++;stageStats.chain=0;tone(110,.3);burst(x,bee?y:175-y,pal.r);if(--hp<=0)end(false)}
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
// Each attack uses an original parametric route; all horizontal values share the current arena width.
function formation(a){
 if(a.boss)return [W/2+Math.sin(t*1.6)*W*.31,45];
 const f=round%10,z=Math.floor(round/10),k=a.i-3,j=a.j,phase=t*(1.2+.08*z)+j*.6;
 const dx=[0,k*.006,(j-1)*Math.sign(k)*.025,0,(j-1)*.022,k*.012*Math.sin(t*.8),(j-1)*.022*Math.sin(t*1.2),.014*Math.sin(k+t),Math.sign(k)*.024,0][f];
 const dy=[Math.abs(k)*2,k*2,Math.abs(k)*2,-Math.abs(k)*3,k*3,Math.abs(k)*3,-k*2,Math.sin(k*1.2)*7,Math.abs(k)*3,0][f];
 return [W*((a.i+1)/8+dx+Math.sin(phase+k*(f%4)*.15)*(.023+.004*z)),
 40+j*29+(f===9?35:0)+dy+Math.sin(t*3+k*(1+f%3))*(3+z)];
}
function beginDive(a,target=x,delay=0){
 if(a.boss||a.d||a.entry>0||a.returning)return false;
 a.d=.00001;a.origin=a.x;a.target=clamp(target,14,W-14);a.base=a.y;a.delay=delay;return true;
}
function fireBoss(a,speed){
 const scale=W/300,type=a.bossType,aim=clamp((x-a.x)*.45,-58*scale,58*scale);
 // One declared pattern per zone. Special volley replaces the ordinary boss shot.
 const vectors=[[-38,0,38],[-64,64],[-52,-18,18,52],[-72,0,72],[-64,-32,0,32,64]][type];
 for(let i=0;i<vectors.length;i++){
  const u=vectors[i]*scale+(type===1||type===3?aim*.45:0);
  shots.push({x:a.x+(type===1?(i?18:-18):0),y:a.y+6,u,v:(type===2?82:105)*speed*(type===3&&i===1?1.16:1)});
 }bossFired++;tone(180,.14)
}
function startBonus(){
 bonus=true;state='play';release();t=0;cd=0;power=0;ally=0;drone=null;shots=[];objects=[];fx=[];bonusTime=15;bonusHits=0;bonusTargets=[];bonusIndex=0;lastBonus=-1;x=W/2;
}
function endBonus(){
 bonus=false;state='end';score+=bonusHits===15?1500:bonusHits*30;best(true);
 popup('精準挑戰完成','命中 '+bonusHits+' / 15　得分 '+score,[['下一關',()=>{round++;init()}],['回首頁',home]])
}
function bonusStep(dt){
 bonusTime=Math.max(0,bonusTime-dt);x=clamp(x+dt*185*(W/300)*(Number(down('R'))-Number(down('L'))),14,W-14);cd-=dt;
 if((down('A')||buffer>0)&&cd<=0){cd=.14;buffer=0;shots.push({x,y:y-10,u:0,v:-310})}
 if(bonusIndex<15&&t>=bonusIndex*.78){const n=bonusIndex++,side=n%2?1:-1;bonusTargets.push({x:side<0?12:W-12,y:46+(n%3)*29,u:-side*W*.36,phase:n});}
 for(const a of bonusTargets)a.x+=a.u*dt;
 for(const b of shots){b.y+=b.v*dt;const a=bonusTargets.find(a=>!a.dead&&Math.abs(a.x-b.x)<13&&Math.abs(a.y-b.y)<12);if(a){a.dead=b.dead=true;bonusHits++;score+=100;burst(a.x,a.y,pal.c)}}
 bonusTargets=bonusTargets.filter(a=>!a.dead&&a.x>-20&&a.x<W+20);shots=shots.filter(b=>!b.dead&&b.y>-10);
 if(bonusTime<=0)endBonus();
}
function swarm(dt,speed){
 if(bonus){bonusStep(dt);return}
 stageStats.clock-=dt;if(stageStats.clock<=0)stageStats.chain=0;ally=Math.max(0,ally-dt);
 if(drone){drone.y+=dt*52;drone.life-=dt;if(Math.abs(drone.x-x)<21&&Math.abs(drone.y-y)<20){ally=12;score+=250;drone=null;tone(880,.14)}else if(drone.life<=0||drone.y>310)drone=null}
 const scale=W/300;
 x=clamp(x+dt*185*scale*(Number(down('R'))-Number(down('L'))),14,W-14);
 cd-=dt;power-=dt;
 if((down('A')||buffer>0)&&cd<=0){cd=.14;buffer=0;tone(740,.04);for(let u of power>0?[-72,0,72]:[0]){shots.push({x,y:y-10,u:u*scale,v:-310,damage:u===0?1:.5});stageStats.shots++}if(ally>0){shots.push({x:clamp(x+17,14,W-14),y:y-18,u:0,v:-310,damage:.5});stageStats.shots++}}
 // Reserve a shot for a tap during the cooldown; expire only after the cooldown window.
 const firing=Math.floor(t*speed*1.65)!==Math.floor((t-dt)*speed*1.65);
 const available=objects.filter(a=>a.entry<=0&&!a.returning&&!(a.delay>0));
 if(firing&&available.length){
  const a=available[Math.floor(random()*available.length)];
  if(!a.boss)shots.push({x:a.x,y:a.y,u:clamp((x-a.x)*.45,-60*scale,60*scale),v:105*speed});
  const active=objects.filter(o=>o.d).length,maxDives=diff===0?1:round<10?2:3;
  if(!a.boss&&!a.d&&active<maxDives&&random()<.58){
   beginDive(a,a.role==='intercept'?x+(down('R')?28*scale:down('L')?-28*scale:0):x,.22);
   if((a.role==='command'||a.role==='escort')&&round>=3&&active+1<maxDives){
    const wing=available.find(o=>o!==a&&!o.d&&!o.boss&&o.role==='escort');
    if(wing)beginDive(wing,x+(wing.x<a.x?-32:32)*scale,.54);
   }
  }
 }
 for(const a of objects){
  const [fx0,fy0]=formation(a);
  if(a.entry>0){a.entry=Math.max(0,a.entry-dt);const q=Math.min(1,a.entry/.55);a.x=fx0+(a.i%2?-1:1)*W*.18*q;a.y=fy0-(fy0+24)*q;continue}
  if(a.boss){
   if(a.warn>0){a.warn-=dt;if(a.warn<=0){fireBoss(a,speed);a.next=t+[3.2,3.1,3.4,3.15,3.1][a.bossType]/(diff===0?.8:1)}}
   else if(t>=a.next)a.warn=.95;
  }
  if(a.delay>0){a.delay-=dt;continue}
  if(a.d){
   a.d+=dt*speed*(a.role==='intercept'?.72:a.role==='escort'?.57:.59);
   const q=a.d,curve=a.role==='intercept'?Math.sin(q*3.9)*12:a.role==='escort'?Math.sin(q*4.2)*30:a.role==='command'?Math.sin(q*5.1)*38:Math.sin(q*6.28)*24;
   a.x=a.origin+(a.target-a.origin)*Math.sin(q*1.57)+curve*scale;a.y=a.base+220*q;
   if(a.y>310){a.d=0;a.returning=.75;a.returnX=a.x}
  }else if(a.returning>0){
   a.returning=Math.max(0,a.returning-dt);const q=1-a.returning/.75;
   // Re-enter above the arena instead of teleporting directly to formation.
   a.x=a.returnX+(fx0-a.returnX)*q;a.y=-28+(fy0+28)*q;
  }else{a.x=fx0;a.y=fy0}
  a.x=clamp(a.x,a.boss?28:13,W-(a.boss?28:13));
  if(!a.returning&&Math.abs(a.x-x)<(a.boss?24:18)&&Math.abs(a.y-y)<(a.boss?21:15))hit();
  if(state!='play')return
 }
 for(const b of shots){
  const oldY=b.y,oldX=b.x;b.x+=dt*b.u;b.y+=dt*b.v;
  // Continuous segment against a rectangular hitbox (both endpoints and crossing).
  const crosses=(cx,cy,rx,ry)=>{
   let lo=0,hi=1;for(const [p,v,c,r] of [[oldX,b.x-oldX,cx,rx],[oldY,b.y-oldY,cy,ry]]){
    if(Math.abs(v)<1e-9){if(Math.abs(p-c)>r)return false;continue}
    const z1=(c-r-p)/v,z2=(c+r-p)/v;lo=Math.max(lo,Math.min(z1,z2));hi=Math.min(hi,Math.max(z1,z2));if(lo>hi)return false;
   }return true
  };
  if(b.v>0){if(crosses(x,y,9,10)){b.dead=true;hit();if(state!='play')return}}
  else for(const a of objects)if(a.entry<=0&&a.h>0&&crosses(a.x,a.y,a.boss?27:13,a.boss?22:11)){
   b.dead=true;stageStats.hits++;if((a.h-=b.damage||1)<=0){awardKill(a);rescue(a);if(a.d)power=4;burst(a.x,a.y,pal.y);tone(220)}else{score+=10;burst(a.x,a.y,pal.c)}break
  }
 }
 shots=shots.filter(b=>!b.dead&&b.y>-10&&b.y<310);objects=objects.filter(a=>a.h>0);if(!objects.length)end(true)
}
function paint(){
 let n=round%6;
 box(0,0,W,H,bee?paletteZone[Math.floor(round/10)]:['#61234d','#262452','#793348','#413279','#2a244c','#702052'][n]);
 if(bee){
 for(let i=0;i<99;i++)box(i*137%W,(i*i+30*t*(i%3+1))%300,i%9===0?1.5:.65,i%9===0?2:1,i%3?'#414d78':'#d7e6ff');
 for(let a of objects){craft(a);if(a.delay>0){label('!',a.x-3,a.y-14,pal.y,10)}if(a.role==='command'&&!a.boss){box(a.x-2,a.y-11,4,2,pal.y)}if(a.boss){box(a.x-20,a.y-25,40*a.h/(16+round*2),2,pal.r);if(a.warn>0){label('!',a.x-3,a.y-33,pal.y,13);box(a.x-20,a.y+17,40*(1-a.warn/.95),2,pal.y)}}}
 for(let b of shots){box(b.x-2,b.y,4,8,b.v<0?'#278bd1':'#e63f52');box(b.x-1,b.y,2,5,'#fff6c4')}
 if(inv<=0||Math.floor(t*10)%2)craft({x,y},true);
 if(ally>0){box(clamp(x+17,14,W-14)-4,y-17,8,8,'#49e8d1');label('支援 '+Math.ceil(ally)+'s',x-16,y+22,pal.c,8)}
 if(drone){box(drone.x-6,drone.y-6,12,12,'#3dcdb0');label('+',drone.x-3,drone.y+3,'#102a39',10)}
 if(bonus){for(const a of bonusTargets){box(a.x-9,a.y-9,18,18,'#4cc7d7');box(a.x-4,a.y-4,8,8,'#f2e699')}label('精準挑戰 '+bonusHits+'/15 · '+Math.ceil(bonusTime)+'s',W/2-66,32,pal.y,10)}
 else if(stageStats.chain>=3)label('CHAIN '+stageStats.chain,x-20,y-30,pal.y,9);
 if(power>0)label('×3 '+Math.ceil(power)+'s',x-15,y-22,pal.c)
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
 for(let f of fx){box(f.x,f.y,3,3,f.c);if(f.l>.2)box(f.x+1,f.y+1,1,1,'#fff')}
 box(0,0,W,19,'#081121');label('♥ '+hp+'   '+String(score).padStart(6,'0'),7,14,pal.y);label((bonus?'BONUS ':'STAGE ')+String(round+1).padStart(2,'0'),W-67,14,'#fff',9);
}
function step(dt){
 let before=t;t+=dt;inv-=dt;buffer-=dt;
 if(Math.floor(t*4)!==Math.floor(before*4))tone([262,330,392,523,440,392,330,294][Math.floor(t*4)%8]*(bee?.5:1),.045);
 let speed=Math.min(1.85,.84+.16*diff+.018*round);
 if(bee)swarm(dt,speed);else circus(dt,speed);
 for(let f of fx){f.x+=f.u*dt;f.y+=f.v*dt;f.l-=dt}fx=fx.filter(f=>f.l>0)
}
let last=0;
function frame(now){
 let dt=Math.min(.1,(now-last)/1000);last=now;
 if(state==='play'){while(dt>0&&state==='play'){step(Math.min(dt,1/90));dt-=1/90}paint()}
 requestAnimationFrame(frame)
}
function press(id,k){if(state==='play'){pressed.set(id,k);if(k==='A')buffer=Math.max(.17,cd+.025)}}
for(let b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,b.dataset.k);b.classList.add('held')};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{pressed.delete(e.pointerId);b.classList.remove('held')}
}
$('game').oncontextmenu=e=>e.preventDefault();
for(const event of ['gesturestart','gesturechange','gestureend','dblclick']) document.addEventListener(event,e=>{if(!$('game').hidden&&e.cancelable)e.preventDefault()},{passive:false});
$('game').addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
$('game').addEventListener('touchend',e=>{if(e.cancelable&&e.target===canvas)e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{
 if(state!='play')return;
 let k=({ArrowLeft:'L',ArrowRight:'R',KeyZ:'A',Space:'A',ArrowUp:'A'})[e.code];
 if(k){e.preventDefault();if(!e.repeat)press(e.code,k)}
 if(e.code==='KeyP')pause()
});
addEventListener('keyup',e=>pressed.delete(e.code));addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(async r=>{if(r.scope!==new URL('./',location.href).href)throw Error('scope');if(!r.active)await new Promise((resolve,reject)=>{const w=r.installing||r.waiting;if(!w){reject(Error('worker'));return}const check=()=>{if(w.state==='activated')resolve();else if(w.state==='redundant')reject(Error('worker'))};w.addEventListener('statechange',check);check()});return r}).then(r=>{$('status').textContent='● V3 離線資源已準備'}).catch(()=>{$('status').textContent='連線遊玩'});
else $('status').textContent='連線遊玩';
requestAnimationFrame(frame);