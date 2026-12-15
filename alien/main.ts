import {Battle} from './battle';
import {jungle} from './engine';
const el=(id:string)=>document.getElementById(id)!;
const canvas=el('board') as HTMLCanvasElement,c=canvas.getContext('2d')!;
let b=new Battle(),active=false,paused=false,last=0;
const keys=new Set<string>();let dx=0,dy=0,fire=false,jump=false;
function clear(){keys.clear();dx=dy=0;fire=jump=false;}
function start(){b=new Battle();active=true;paused=false;clear();el('home').hidden=true;el('game').hidden=false;el('result').hidden=true;}
function stop(){paused=true;clear();el('message').textContent='暫停';el('result').hidden=false;}
el('go').onclick=start;el('pause').onclick=stop;
el('retry').onclick=()=>{if(b.state==='playing'){paused=false;el('result').hidden=true;}else start();};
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
function draw(){const s=b.scroll;rect(0,0,canvas.width,270,'#214b48');for(let layer=0;layer<2;layer++){for(let i=0;i<Math.ceil(canvas.width/73)+4;i++){const x=((i*73-s*(.2+layer*.18))%1314+1314)%1314-100;rect(x,35+layer*18,13+layer*8,240,layer?'#204633':'#326356');rect(x-25,25+layer*18,75,45,layer?'#295b3c':'#42775b');}}for(const p of jungle){rect(p.x-s,p.y,p.w,p.h,'#614c37');rect(p.x-s,p.y,p.w,6,'#8ba44b');}
for(const e of b.enemies){rect(e.x-s,e.y,e.w,e.h,e.boss?'#596b73':'#a6533d');rect(e.x-s+4,e.y+3,e.w-8,7,'#e6b28a');rect(e.x-s-5,e.y+12,15,5,'#202d34');}
const p=b.player;if(!b.immune||Math.floor(b.immune*12)%2){rect(p.x-s,p.y,p.w,p.h,'#365e85');rect(p.x-s+3,p.y,12,8,'#dfbd90');rect(p.x-s+1,p.y,16,3,'#d45b42');rect(p.x-s+(p.facing>0?12:-9),p.y+10,16,4,'#c7d3d2');}
for(const q of b.shots)rect(q.x-s,q.y,q.w,q.h,q.hostile?'#ff714c':'#ffe49a');
el('hud').textContent='♥ '+b.hp+'　SCORE '+b.score+'　STAGE 01 · v0.1.2 · '+canvas.width+'×270';}
function frame(t:number){const dt=Math.min((t-last)/1000,1/30);last=t;if(active&&!paused){resize();b.step({x:dx||Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),y:dy||Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')),fire:fire||keys.has('KeyZ'),jump:jump||keys.has('KeyX')||keys.has('Space')},dt,canvas.width);draw();if(b.state!=='playing'){paused=true;el('message').textContent=b.state==='won'?'任務完成！':'任務失敗';el('result').hidden=false;}}requestAnimationFrame(frame);}requestAnimationFrame(frame);
