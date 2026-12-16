import {Battle,weaponColors} from './battle';
import {ArcadeAudio} from './audio';
import {stages} from './stages';
const el=(id:string)=>document.getElementById(id)!;
const canvas=el('board') as HTMLCanvasElement,c=canvas.getContext('2d')!;
const audio=new ArcadeAudio();
let b=new Battle(),active=false,paused=false,last=0;
const keys=new Set<string>();let dx=0,dy=0,fire=false,jump=false;
function clear(){keys.clear();dx=dy=0;fire=jump=false;}
type Save={best:number;unlocked:number[];wins:number;difficulty:number;mode:string;sound:boolean;music:boolean};
const defaults:Save={best:0,unlocked:[0,0,0,0],wins:0,difficulty:1,mode:'free',sound:true,music:true};
let save:Save={...defaults};try{save={...defaults,...JSON.parse(localStorage.getItem('alien-strike-save')||'{}')};}catch{}
const sel=(id:string)=>el(id) as HTMLSelectElement;
const chk=(id:string)=>el(id) as HTMLInputElement;
function persist(){try{localStorage.setItem('alien-strike-save',JSON.stringify(save));}catch{}}
function refresh(){const limit=save.unlocked[Number(sel('difficulty').value)]||0;for(const o of Array.from(sel('stage').options))o.disabled=sel('mode').value==='career'&&!chk('invincible').checked&&Number(o.value)>limit;if(sel('stage').selectedOptions[0]?.disabled)sel('stage').value=String(limit);el('best').textContent='BEST '+String(save.best).padStart(6,'0');el('records').textContent='正式過關次數 '+save.wins+' · 生涯已解鎖第 '+(limit+1)+' 關';}
sel('difficulty').value=String(save.difficulty);sel('mode').value=save.mode;chk('sound').checked=save.sound;chk('music').checked=save.music;
for(const id of ['difficulty','mode','invincible','sound','music'])el(id).addEventListener('change',()=>{save.difficulty=Number(sel('difficulty').value);save.mode=sel('mode').value;save.sound=chk('sound').checked;save.music=chk('music').checked;persist();refresh();});refresh();
function record(){if(b.invincible)return;save.best=Math.max(save.best,b.score);if(b.state==='won'){save.wins++;if(sel('mode').value==='career')save.unlocked[b.difficulty]=Math.max(save.unlocked[b.difficulty]||0,Math.min(9,b.stage+1));}persist();refresh();}
function start(stage=Number((el('stage') as HTMLSelectElement).value)){audio.enabled=(el('sound') as HTMLInputElement).checked;audio.music=(el('music') as HTMLInputElement).checked;void audio.unlock();b=new Battle(Number((el('difficulty') as HTMLSelectElement).value),stage,(el('invincible') as HTMLInputElement).checked);active=true;paused=false;clear();el('home').hidden=true;el('game').hidden=false;el('result').hidden=true;}
function stop(){el('retry').textContent='繼續';paused=true;clear();el('message').textContent='暫停';el('result').hidden=false;}
el('go').onclick=()=>start();el('pause').onclick=stop;
el('retry').onclick=()=>{if(b.state==='playing'){paused=false;el('result').hidden=true;}else if(b.state==='won'&&b.stage<9)start(b.stage+1);else if(b.state==='won'&&b.stage===9){active=false;el('game').hidden=true;el('home').hidden=false;}else start(b.stage);};
el('back').onclick=()=>{active=false;clear();el('game').hidden=true;el('home').hidden=false;};
addEventListener('keydown',e=>{if(active&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyZ','KeyX','Space'].includes(e.code)){e.preventDefault();keys.add(e.code);}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop();});
const pad=el('pad');let pointer=-1;
function direction(e:PointerEvent){const r=pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);dx=Math.abs(x)>.25?Math.sign(x):0;dy=Math.abs(y)>.25?Math.sign(y):0;}
pad.onpointerdown=e=>{if(pointer!==-1)return;pointer=e.pointerId;pad.setPointerCapture(pointer);direction(e);};pad.onpointermove=e=>{if(e.pointerId===pointer)direction(e);};pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===pointer){pointer=-1;dx=dy=0;}};
for(const id of ['fire','jump']){const t=el(id);const set=(v:boolean)=>{if(id==='fire')fire=v;else jump=v;};t.onpointerdown=e=>{t.setPointerCapture(e.pointerId);set(true);};t.onpointerup=t.onpointercancel=t.onlostpointercapture=()=>set(false);}
el('game').addEventListener('contextmenu',e=>e.preventDefault());
function rect(x:number,y:number,w:number,h:number,color:string){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function resize(){const r=el('game').getBoundingClientRect();if(r.height>0){const w=Math.round(270*r.width/r.height);if(canvas.width!==w)canvas.width=w;}}
function scenery(stage:number,s:number,w:number){
 const palettes=[[],['#416979','#8ab8c1','#c7e4e4'],['#535e59','#69776c','#a0a99b'],['#292638','#51445f','#796482'],['#648ca5','#9bb9cc','#e5f1f4'],['#98754f','#b38b59','#e7c78f'],['#353d47','#505b65','#a49a78'],['#23354c','#405d75','#58bfc6'],['#382b48','#76516d','#b37b9b'],['#292338','#51405e','#e16d8a']];
 const [dark,mid,light]=palettes[stage];if(!dark)return;
 for(let layer=0;layer<2;layer++){const step=layer?92:145,offset=s*(layer?.43:.18);for(let i=Math.floor(offset/step)-2;i<Math.ceil((offset+w)/step)+2;i++){const x=i*step-offset,k=Math.abs(Math.sin(i*47.13+stage)),y=35+k*90+layer*30;
 if(stage===1||stage===4||stage===5){c.fillStyle=layer?mid:dark;c.beginPath();c.moveTo(x-80,240);c.lineTo(x+20,y);c.lineTo(x+120,240);c.fill();if(stage===4){c.fillStyle=light;c.beginPath();c.moveTo(x-12,y+42);c.lineTo(x+20,y);c.lineTo(x+52,y+42);c.fill();}if(stage===1&&layer&&i%3===0){rect(x+20,y+20,17,240-y,light);rect(x+25,y+20,4,240-y,'#e1f3ef');}}
 else if(stage===3||stage===8){rect(x,0,18,y,layer?mid:dark);rect(x-10,y-20,38,20,layer?mid:dark);rect(x+5,210-y/3,25,90,layer?mid:dark);if(stage===8)rect(x+10,y-15,6,9,light);}
 else{rect(x,y,step-15,240-y,layer?mid:dark);rect(x+5,y+6,step-25,5,dark);for(let j=0;j<4;j++)rect(x+10+j*15,y+22,8,10,light);if(stage>=6){rect(x+step-22,0,8,y+60,dark);rect(x+step-24,y+55,12,5,light);}if(stage===9)rect(x+12,y+45,step-40,4,light);}
 }}
}
function draw(){
 const s=b.scroll,w=canvas.width,t=performance.now()/1000;
 const theme=stages[b.stage];rect(0,0,w,270,theme.sky);if(b.stage!==0)scenery(b.stage,s,w);
 if(b.stage===0)for(let y=0;y<150;y+=5)rect(0,y,w,5,y<65?'#91b5a0':y<105?'#779e88':'#577f70');
 if(b.stage===0)for(let layer=0;layer<3;layer++){
 const step=layer===0?85:layer===1?61:91,offset=s*(.12+layer*.23);
 for(let i=Math.floor(offset/step)-2;i<Math.ceil((offset+w)/step)+2;i++){
 const x=i*step-offset,seed=Math.abs(Math.sin(i*73.17+layer*4)),top=25+seed*70+layer*10;
 if(layer===0){c.fillStyle='#527e72';c.beginPath();c.moveTo(x-65,170);c.lineTo(x+20,top);c.lineTo(x+100,170);c.fill();continue;}
 const bark=layer===1?'#355d4b':'#283e32',leaf=layer===1?'#416f50':'#244d37';
 rect(x,top,layer===1?9:17,270-top,bark);rect(x+3,top,3,270-top,'#547051');
 for(let j=0;j<5;j++){const xx=x-35+j*17,yy=top-12+Math.abs(j-2)*7;rect(xx,yy,35,19,leaf);rect(xx+4,yy-5,23,8,layer===1?'#58815a':'#386343');}
 if(layer===2){rect(x-20,top+48,35,5,bark);rect(x-18,top+45,28,5,leaf);}
 }}
 for(const p of b.terrain){if(p.x+p.w<s||p.x>s+w)continue;rect(p.x-s,p.y,p.w,p.h,theme.ground);rect(p.x-s,p.y,p.w,4,theme.grass);rect(p.x-s,p.y+4,p.w,5,'#526d39');for(let x=p.x;x<p.x+p.w;x+=14){const k=Math.abs(Math.sin(x*12.13));rect(x-s,p.y+9,Math.min(11,p.x+p.w-x),4+k*6,'#705641');if(k>.5)rect(x-s,p.y-3,3,4,'#a6b85c');}}
 for(const h of b.hazards){const x=h.x-s,live=b.hazardActive(h.phase);rect(x,h.y+h.h-3,h.w,3,'#28333b');for(let j=0;j<h.w;j+=8){rect(x+j,h.y+(live?0:8),5,live?10:2,live?theme.grass:'#e6b94c');}if(live){rect(x,h.y+2,h.w,2,'#fff0ae');}}
 function soldier(x:number,y:number,h:number,f:number,enemy:boolean,walking:boolean){
 const body=enemy?'#a3543c':'#426b91',shade=enemy?'#63392e':'#263e57',skin='#e1b18a',stride=walking?Math.round(Math.sin(t*18)*3):0;
 c.save();c.translate(Math.round(x+9),Math.round(y));c.scale(f,1);
 if(h<20){rect(-9,5,17,9,body);rect(3,1,7,7,skin);rect(6,7,15,3,'#bcc8b9');}
 else{rect(-5,1,10,8,skin);rect(-6,0,12,3,enemy?'#6d4933':'#c94e3e');rect(-6,9,13,13,body);rect(-6,10,4,10,shade);rect(-8,10,4,11,'#7d8460');rect(1,11,9,4,skin);rect(6,10,15,4,'#263638');rect(17,10,5,2,'#a8b6ae');rect(-6+stride,22,5,8,shade);rect(2-stride,22,5,8,body);rect(-7+stride,29,7,3,'#222c2b');rect(1-stride,29,7,3,'#222c2b');}c.restore();
 }
 for(const e of b.enemies){if(e.boss){const x=e.x-s;const bossColors=['#414e4c','#416979','#59635a','#51445f','#789eb5','#98754f','#505b65','#405d75','#76516d','#51405e'];rect(x,e.y,e.w,e.h,bossColors[b.stage]);if(b.stage>0){for(let j=0;j<3;j++){rect(x+8+j*26,e.y-5-(j%2)*5,18,9,bossColors[b.stage]);rect(x+12+j*26,e.y-3-(j%2)*5,10,3,stages[b.stage].grass);}}rect(x+4,e.y+4,e.w-8,9,'#84968a');rect(x+8,e.y+18,e.w-16,32,'#5c7065');rect(x+28,e.y+24,28,18,'#253c3b');rect(x+34,e.y+29,16,8,['#e49b51','#f47a42','#ff4242'][b.bossPhase(e.hp)-1]);rect(x-13,e.y+32,29,9,'#303b3b');rect(x,e.y+e.h-12,e.w,12,'#293632');rect(x,e.y-9,e.w,4,'#25332e');rect(x,e.y-9,e.w*e.hp/([30,45,60,75][b.difficulty]),4,'#e66b48');c.fillStyle='#fff0bd';c.font='bold 8px monospace';c.fillText(['IRON GUARD','CASCADE','BASTION','CAVERN','FROST','DUNE','FORGE','VOLT','HIVE','CORE'][b.stage]+' · P'+b.bossPhase(e.hp),x,e.y-17);}else if(e.kind==='drone'){const x=e.x-s;rect(x-5,e.y+3,30,5,'#7c9ea7');rect(x,e.y+7,20,10,'#354b5e');rect(x+7,e.y+9,6,5,'#ff8751');}else if(e.kind==='turret'){const x=e.x-s;rect(x,e.y+8,20,10,'#59666b');rect(x+3,e.y,14,10,'#82918a');rect(x+(e.x>b.player.x?-9:12),e.y+3,17,4,'#c1c5a6');}else{soldier(e.x-s,e.y,e.h,e.x>b.player.x?-1:1,true,true);if(e.kind==='heavy')rect(e.x-s+2,e.y+9,15,12,'#687c64');if(e.kind==='runner')rect(e.x-s+3,e.y,12,3,'#e4b65b');}}
 const p=b.player;if(!b.immune||Math.floor(b.immune*12)%2)soldier(p.x-s,p.y,p.h,p.facing,false,Math.abs(p.vx)>1&&p.grounded);
 for(const q of b.shots){rect(q.x-s-2,q.y+1,q.w+3,2,q.hostile?'#e45c35':'#e9a743');rect(q.x-s,q.y,q.w,q.h,q.hostile?'#ffb36b':weaponColors[q.weapon||'N']);}
 for(const q of b.pickups){rect(q.x-s,q.y,q.w,q.h,'#26332d');rect(q.x-s+1,q.y+1,q.w-2,q.h-2,weaponColors[q.weapon]);c.fillStyle='#172923';c.font='bold 10px monospace';c.fillText(q.weapon,q.x-s+4,q.y+11);}
 for(const e of b.effects){const k=1-e.life/e.max;for(let i=0;i<12;i++){const a=i*Math.PI/6,r=k*(e.max>.2?26:9);rect(e.x-s+Math.cos(a)*r,e.y+Math.sin(a)*r,Math.max(1,4*(1-k)),Math.max(1,4*(1-k)),i%2?'#ffbd59':'#fff0a0');}}
 el('hud').textContent='♥ '+b.hp+'　SCORE '+b.score+'　STAGE '+String(b.stage+1).padStart(2,'0')+' · Beta 0.1 · '+b.weapon+(b.invincible?' · 無敵':'');
}
function frame(t:number){const dt=Math.min((t-last)/1000,1/30);last=t;if(active&&!paused){resize();const hp=b.hp,score=b.score,cool=b.cool,ground=b.player.grounded;audio.tick();b.step({x:dx||Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),y:dy||Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')),fire:fire||keys.has('KeyZ'),jump:jump||keys.has('KeyX')||keys.has('Space')},dt,canvas.width);if(b.cool>cool)audio.shot();if(b.hp<hp)audio.hit();if(b.score>score)audio.boom();if(ground&&!b.player.grounded&&b.player.vy<0)audio.jump();draw();if(b.state!=='playing'){record();paused=true;el('message').textContent=b.state==='won'?'任務完成！':'任務失敗';el('retry').textContent=b.state==='won'&&b.stage<9?'下一關':b.state==='won'?'返回首頁':'重試';el('result').hidden=false;}}requestAnimationFrame(frame);}requestAnimationFrame(frame);

// iOS Safari gesture guard, scoped to active gameplay.
for(const type of ['touchstart','touchmove','touchend','gesturestart','gesturechange','gestureend','dblclick']){
 document.addEventListener(type,e=>{if(active&&e.cancelable&&!(e.target instanceof Element&&e.target.closest('#result button,#pause')))e.preventDefault();},{passive:false});
}

for(const [button,panel] of [['helpToggle','helpPanel'],['settingsToggle','settingsPanel']])el(button).onclick=()=>{el(panel).hidden=!el(panel).hidden;};

if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{el('offlineStatus').textContent='● 已離線遊玩';el('offlineStatus').style.color='#74e0bf';}).catch(()=>{el('offlineStatus').textContent='● 離線準備失敗，請重新連線';});}else el('offlineStatus').textContent='● 此瀏覽器不支援離線快取';
