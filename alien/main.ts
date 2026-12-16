import {Battle,weaponColors} from './battle';
import {ArcadeAudio} from './audio';
import {stages} from './stages';
const el=(id:string)=>document.getElementById(id)!;
const canvas=el('board') as HTMLCanvasElement,c=canvas.getContext('2d')!;
const audio=new ArcadeAudio();
let b=new Battle(),active=false,paused=false,last=0;
const keys=new Set<string>();let dx=0,dy=0,fire=false,jump=false;let pointer=-1;
function clear(){keys.clear();pointer=-1;dx=dy=0;fire=jump=false;}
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
function stop(){if(b.state!=='playing')return;el('retry').textContent='繼續';paused=true;clear();el('message').textContent='暫停';el('result').hidden=false;}
el('go').onclick=()=>start();el('pause').onclick=stop;
el('retry').onclick=()=>{if(b.state==='playing'){paused=false;el('result').hidden=true;}else if(b.state==='won'&&b.stage<9)start(b.stage+1);else if(b.state==='won'&&b.stage===9){active=false;el('game').hidden=true;el('home').hidden=false;}else start(b.stage);};
el('back').onclick=()=>{active=false;clear();el('game').hidden=true;el('home').hidden=false;};
addEventListener('keydown',e=>{if(active&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyZ','KeyX','Space'].includes(e.code)){e.preventDefault();keys.add(e.code);}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop();});
const pad=el('pad');
function direction(e:PointerEvent){const r=pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);dx=Math.abs(x)>.25?Math.sign(x):0;dy=Math.abs(y)>.25?Math.sign(y):0;}
function releaseDirection(){pointer=-1;dx=dy=0;}
pad.onpointerdown=e=>{pointer=e.pointerId;direction(e);try{pad.setPointerCapture(pointer);}catch{}};
pad.onpointermove=e=>{if(e.pointerId===pointer){if(e.pointerType==='mouse'&&!e.buttons)releaseDirection();else direction(e);}};
function endDirection(e:PointerEvent){if(e.pointerId===pointer)releaseDirection();}
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=endDirection;
window.addEventListener('pointerup',endDirection,true);window.addEventListener('pointercancel',endDirection,true);
let padTouch=-1;
pad.addEventListener('touchstart',e=>{padTouch=e.changedTouches[0]?.identifier??-1;},{passive:true});
function endTouch(e:TouchEvent){if(padTouch!==-1&&!Array.from(e.touches).some(t=>t.identifier===padTouch)){padTouch=-1;releaseDirection();}else if(!e.touches.length){padTouch=-1;releaseDirection();}}
window.addEventListener('touchend',endTouch,true);window.addEventListener('touchcancel',endTouch,true);
window.addEventListener('pagehide',clear);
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
function detail(stage:number,s:number,w:number,t:number){
 const colors=['#b4d99a','#c2e9e9','#a6b4a1','#9c82b8','#e5f5ff','#e6c68e','#b8a77b','#72e0ed','#d29ac5','#f18ba9'];
 const col=colors[stage];c.save();c.globalAlpha=.55;
 for(let i=Math.floor(s*.55/96)-1;i<Math.ceil((s*.55+w)/96)+1;i++){
 const x=i*96-s*.55,y=48+Math.abs(Math.sin(i*12.7))*75;
 switch(stage){
 case 0:for(let j=0;j<5;j++)rect(x+j*13,y+Math.sin(t+j)*3,3,2,col);break;
 case 1:for(let j=0;j<8;j++)rect(x+j*3,40+(t*65+j*29)%165,2,13,col);break;
 case 2:rect(x,y,48,5,col);for(let j=0;j<4;j++)rect(x+j*12,y+7,3,22,col);rect(x+20,y-19,4,19,col);break;
 case 3:for(let j=0;j<5;j++){rect(x+j*9,y+j%2*6,4,16-j*2,col);rect(x+j*9-2,y+8,8,5,col);}break;
 case 4:for(let j=0;j<7;j++)rect(x+j*13+Math.sin(t+j)*6,(t*18+j*31+i*17)%210,2,2,col);break;
 case 5:for(let j=0;j<4;j++)rect(x+(t*25+j*23)%96,140+j*14,15,2,col);break;
 case 6:rect(x,y,58,7,col);for(let j=0;j<6;j++)rect(x+j*9,y+9,4,12,'#292e36');for(let j=0;j<4;j++)rect(x+8+j*12,y+25,6,3,Math.sin(t*3+j)>0?col:'#575b52');break;
 case 7:rect(x,y,6,90,col);for(let j=0;j<5;j++)rect(x+9,y+(t*38+j*19)%90,17,3,col);break;
 case 8:for(let j=0;j<5;j++){rect(x+j*8,y+j*5,7,4,col);rect(x+j*8,y+j*5+4,3,10,col);}break;
 case 9:rect(x,y,42,3,col);rect(x+19,y-18,4,39,col);rect(x+12,y-8,18,18,Math.sin(t*4+i)>0?col:'#76516d');break;
 }}
 c.restore();
}
function bossArt(stage:number,x:number,y:number,phase:number,t:number){
 const palette=['#65786a','#527f91','#777d66','#75617f','#8eafc2','#b18b55','#7c858e','#527a99','#9b577f','#9a4969'];
 const base=palette[stage],dark='#202b32',hi=stages[stage].grass,core=['#ffd36c','#ff914b','#ff4b55'][phase-1];
 const r=(a:number,b:number,w:number,h:number,col:string)=>rect(x+a,y+b,w,h,col);
 r(0,0,90,70,dark);r(3,3,84,64,base);
 switch(stage){
 case 0:r(2,45,86,22,dark);for(let i=0;i<6;i++){r(5+i*14,49,11,14,'#829185');r(8+i*14,52,5,8,dark);}r(12,7,62,35,base);r(0,21,36,10,dark);break;
 case 1:r(8,8,74,12,hi);for(let i=0;i<3;i++){r(8+i*26,24,20,35,dark);r(13+i*26,28,10,24,base);}break;
 case 2:for(let i=0;i<3;i++){r(5+i*29,5,22,22,dark);r(8+i*29,8,16,13,hi);}r(4,43,82,20,dark);break;
 case 3:for(let i=0;i<4;i++){r(4+i*22,7,15,10,hi);r(6+i*22,45,9,21,dark);}r(19,17,52,35,base);break;
 case 4:r(7,6,76,15,hi);r(12,22,66,35,'#55758a');for(let i=0;i<4;i++)r(9+i*20,48,12,14,hi);break;
 case 5:r(5,8,80,12,hi);r(4,27,82,22,dark);for(let i=0;i<5;i++)r(5+i*17,52,13,11,base);break;
 case 6:for(let i=0;i<4;i++){r(5+i*21,8,16,48,dark);r(8+i*21,12,10,36,base);r(8+i*21,15,10,3,hi);}break;
 case 7:r(7,8,76,50,dark);for(let i=0;i<5;i++){r(9+i*15,12,5,42,hi);r(9+i*15,12+(t*30+i*8)%38,5,5,'#e0ffff');}break;
 case 8:for(let i=0;i<5;i++){r(5+i*17,5+i%2*6,12,20,hi);r(5+i*17,44-i%2*5,12,18,base);}r(15,22,60,26,'#592e54');break;
 case 9:r(5,5,80,60,'#352338');for(let i=0;i<4;i++){r(8+i*20,8,14,14,base);r(8+i*20,48,14,14,base);}r(24,18,42,34,hi);break;
 }
 r(32,26,26,19,dark);r(36,30,18,11,core);r(39,32,12,4,'#fff0c0');r(5,3,80,2,hi);r(0,32,16,7,dark);r(0,32,5,2,hi);
}
const bgNames=['forest','','','cave','snow-mountains','desert','','','',''];
const bgLayers=new Map<string,HTMLImageElement[]>();
for(const name of bgNames.filter(Boolean)){const layers=['sky','far','middle','near'].map(layer=>{const img=new Image();img.src='./backgrounds/'+name+'/'+layer+'.png';return img;});bgLayers.set(name,layers);}
function assetBackground(stage:number,s:number,w:number){const layers=bgLayers.get(bgNames[stage]);if(!layers||!layers.every(i=>i.complete&&i.naturalWidth>0))return false;c.save();c.imageSmoothingEnabled=false;layers.forEach((img,i)=>{const width=Math.round(img.naturalWidth*270/img.naturalHeight),offset=Math.round(s*[0,.2,.5,.8][i])%width;for(let x=-offset;x<w;x+=width)c.drawImage(img,x,0,width,270);});c.restore();return true;}
const sciFiFiles:Record<number,string[]>={2:['03-wall'],6:['07-back','07-front'],7:['08-back'],8:['09-back','09-front'],9:['10-back','10-front']};
const sciFiImages=new Map<number,HTMLImageElement[]>();
for(const [stage,names] of Object.entries(sciFiFiles)){sciFiImages.set(Number(stage),names.map(name=>{const img=new Image();img.src='./'+name+'.png';return img;}));}
function sciFiBackground(stage:number,s:number,w:number){const layers=sciFiImages.get(stage);if(!layers||!layers.every(img=>img.complete&&img.naturalWidth>0))return false;c.save();c.imageSmoothingEnabled=false;layers.forEach((img,i)=>{const width=Math.round(img.naturalWidth*270/img.naturalHeight);const offset=Math.round(s*(i===0?.18:.48))%width;for(let x=-offset;x<w;x+=width)c.drawImage(img,x,0,width,270);});c.restore();return true;}
const spriteSpecs:Record<string,[number,number,number]>={'space-marine-idle':[48,48,4],'space-marine-run':[48,48,11],'space-marine-jump':[36,33,6],'alien-enemy-walk':[57,42,6],'mech-unit':[96,80,10],'tank-unit':[128,64,4],'bipedal-unit':[80,64,7],'spaceship-unit':[106,77,4],'alien-flying':[83,64,8],'explosion-animation':[112,128,9]};
const spriteImages=new Map<string,HTMLImageElement>();
for(const name of Object.keys(spriteSpecs)){const img=new Image();img.src='./'+name+'.png';spriteImages.set(name,img);}
function sprite(name:string,x:number,y:number,w:number,h:number,f:number,t:number){const img=spriteImages.get(name);if(!img||!img.complete||!img.naturalWidth)return false;const [fw,fh,n]=spriteSpecs[name];const frame=Math.floor(t*10)%n;c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x+w/2),Math.round(y+h));c.scale(f,1);const dh=h*1.35,dw=dh*fw/fh;c.drawImage(img,frame*fw,0,fw,fh,-dw/2,-dh,dw,dh);c.restore();return true;}
function draw(){
 const s=b.scroll,w=canvas.width,t=performance.now()/1000;
 const theme=stages[b.stage];const hasArt=sciFiBackground(b.stage,s,w)||assetBackground(b.stage,s,w);if(!hasArt){rect(0,0,w,270,theme.sky);if(b.stage!==0)scenery(b.stage,s,w);
 if(b.stage===0){const g=c.createLinearGradient(0,0,0,240);g.addColorStop(0,'#263f52');g.addColorStop(.5,'#92b5a1');g.addColorStop(1,'#385f53');c.fillStyle=g;c.fillRect(0,0,w,270);for(let i=0;i<12;i++){const x=((i*117-s*.08)% (w+160)+w+160)%(w+160)-80;rect(x,25+i%4*11,65,3,'#a7c6ad');}}
 if(b.stage===0)for(let layer=0;layer<3;layer++){
 const step=layer===0?85:layer===1?61:91,offset=s*(.12+layer*.23);
 for(let i=Math.floor(offset/step)-2;i<Math.ceil((offset+w)/step)+2;i++){
 const x=i*step-offset,seed=Math.abs(Math.sin(i*73.17+layer*4)),top=25+seed*70+layer*10;
 if(layer===0){c.fillStyle='#527e72';c.beginPath();c.moveTo(x-65,170);c.lineTo(x+20,top);c.lineTo(x+100,170);c.fill();continue;}
 const bark=layer===1?'#355d4b':'#283e32',leaf=layer===1?'#416f50':'#244d37';
 rect(x,top,layer===1?9:17,270-top,bark);rect(x+3,top,3,270-top,'#547051');
 for(let j=0;j<5;j++){const xx=x-35+j*17,yy=top-12+Math.abs(j-2)*7;rect(xx,yy,35,19,leaf);rect(xx+4,yy-5,23,8,layer===1?'#58815a':'#386343');}
 if(layer===2){rect(x-20,top+48,35,5,bark);rect(x-18,top+45,28,5,leaf);for(let j=0;j<8;j++){const xx=x-32+j*9,yy=top+Math.abs(j-4)*3;rect(xx,yy,12,5,'#507b45');rect(xx+2,yy+5,8,4,'#355b38');rect(xx+3,yy+9,2,20+j%3*7,'#54764a');}for(let j=0;j<5;j++)rect(x+5+(j%2)*4,top+25+j*24,3,14,'#765e40');}
 }}
 detail(b.stage,s,w,t);}

 for(const p of b.terrain){if(p.x+p.w<s||p.x>s+w)continue;
 const x=p.x-s,y=p.y,metal=[2,6,7,9].includes(b.stage),ice=b.stage===4,sand=b.stage===5,alien=b.stage===8;
 c.save();c.beginPath();c.rect(x,y,p.w,p.h);c.clip();
 rect(x,y,p.w,p.h,metal?'#293641':ice?'#577b98':sand?'#a47845':alien?'#47304c':theme.ground);
 if(metal){rect(x,y,p.w,4,'#b0b9b5');rect(x,y+4,p.w,3,'#576e79');rect(x,y+7,p.w,3,'#17252e');for(let j=0;j<p.w;j+=32){rect(x+j+1,y+12,29,Math.max(1,p.h-15),'#394b55');rect(x+j+2,y+13,27,2,'#63747b');rect(x+j+29,y+12,2,p.h,'#17252e');rect(x+j+4,y+16,2,2,'#a9b1a8');rect(x+j+25,y+16,2,2,'#a9b1a8');if(j%96===0)for(let k=0;k<24;k+=8){rect(x+j+k,y+5,4,3,'#d4a34a');}}}
 else{rect(x,y,p.w,3,ice?'#e4f5ff':sand?'#e5bf7a':alien?'#ba75b5':theme.grass);rect(x,y+3,p.w,4,ice?'#a1d0e8':sand?'#bc9255':alien?'#79456e':'#526d39');for(let j=0;j<p.w;j+=12){const k=Math.abs(Math.sin((p.x+j)*12.13));const yy=y+9+Math.floor(k*5);rect(x+j,yy,8,3,ice?'#83a9c0':sand?'#c89c60':alien?'#805078':'#705641');rect(x+j+2,yy+3,6,5,ice?'#41627f':sand?'#805c39':alien?'#30243c':'#40362c');if(p.h>28)rect(x+j+4,y+23+Math.floor(k*5),7,3,ice?'#759cb5':sand?'#ba8a4c':alien?'#694363':'#85654a');}}
 c.restore();if(!metal&&!ice&&!sand&&!alien){for(let j=4;j<p.w-4;j+=18){if(Math.sin((p.x+j)*7)>0.2){rect(x+j,y-4,2,4,'#73934e');rect(x+j-2,y-5,3,2,'#a6b85c');}}}
 }
 for(const h of b.hazards){const x=h.x-s,live=b.hazardActive(h.phase);rect(x,h.y+h.h-3,h.w,3,'#28333b');for(let j=0;j<h.w;j+=8){rect(x+j,h.y+(live?0:8),5,live?10:2,live?theme.grass:'#e6b94c');}if(live){rect(x,h.y+2,h.w,2,'#fff0ae');}}
 function soldier(x:number,y:number,h:number,f:number,enemy:boolean,walking:boolean){
 if(!enemy&&h>=20&&sprite(!b.player.grounded?'space-marine-jump':walking?'space-marine-run':'space-marine-idle',x,y,18,h,f,t))return;
 const body=enemy?'#a65d40':'#4b7895',shade=enemy?'#57372e':'#233b51',light=enemy?'#d08c56':'#83a8b6',skin='#d8a579',stride=walking?Math.round(Math.sin(t*18)*3):0;
 c.save();c.translate(Math.round(x+9),Math.round(y));c.scale(f,1);
 if(h<20){rect(-10,5,20,10,'#19282b');rect(-8,6,15,7,body);rect(-7,6,9,2,light);rect(3,1,8,7,skin);rect(2,0,10,3,enemy?'#69734b':'#c94e3e');rect(6,7,17,4,'#28383b');rect(10,7,9,1,'#a1b3b4');}
 else{rect(-6,0,12,10,'#20292a');rect(-4,2,9,7,skin);rect(3,4,3,2,'#443b32');rect(-6,0,12,3,enemy?'#74794b':'#c94e3e');rect(-8,2,4,2,enemy?'#a7a46a':'#ed7852');rect(-7,9,15,13,'#19292e');rect(-6,10,12,11,body);rect(-5,10,9,3,light);rect(-6,13,3,7,shade);rect(-9,11,3,10,'#6b7750');rect(-5,18,12,3,'#303b35');rect(0,18,3,3,'#d5b47b');rect(1,11,9,5,skin);rect(2,11,4,2,'#efc19a');rect(6,9,16,5,'#17292d');rect(7,9,12,2,'#778b8b');rect(12,14,3,3,'#293c40');rect(20,10,4,2,'#a8b6ae');rect(-7+stride,22,6,8,shade);rect(1-stride,22,6,8,body);rect(2-stride,23,3,4,light);rect(-8+stride,29,8,3,'#172326');rect(0-stride,29,8,3,'#172326');rect(-7+stride,29,5,1,'#66716a');rect(1-stride,29,5,1,'#66716a');}c.restore();
 }
 for(const e of b.enemies){if(e.boss){const x=e.x-s;if(!sprite(b.stage%2?'tank-unit':'mech-unit',x,e.y,e.w,e.h,-1,t))bossArt(b.stage,x,e.y,b.bossPhase(e.hp),t);rect(x,e.y-9,e.w,4,'#25332e');rect(x,e.y-9,e.w*e.hp/([30,45,60,75][b.difficulty]),4,'#e66b48');c.fillStyle='#fff0bd';c.font='bold 8px monospace';c.fillText(['IRON GUARD','CASCADE','BASTION','CAVERN','FROST','DUNE','FORGE','VOLT','HIVE','CORE'][b.stage]+' · P'+b.bossPhase(e.hp),x,e.y-17);}else if(e.kind==='drone'){const x=e.x-s;if(sprite(b.stage>=8?'alien-flying':'spaceship-unit',x,e.y,e.w,e.h,e.x>b.player.x?-1:1,t))continue;rect(x-5,e.y+3,30,5,'#7c9ea7');rect(x,e.y+7,20,10,'#354b5e');rect(x+7,e.y+9,6,5,'#ff8751');}else if(e.kind==='turret'){const x=e.x-s;rect(x,e.y+8,20,10,'#59666b');rect(x+3,e.y,14,10,'#82918a');rect(x+(e.x>b.player.x?-9:12),e.y+3,17,4,'#c1c5a6');}else{if(b.stage>=5&&e.kind==='heavy'&&sprite('bipedal-unit',e.x-s,e.y,e.w,e.h,e.x>b.player.x?-1:1,t))continue;if(!(b.stage>=8&&e.kind==='runner'&&sprite('alien-enemy-walk',e.x-s,e.y,e.w,e.h,e.x>b.player.x?-1:1,t)))soldier(e.x-s,e.y,e.h,e.x>b.player.x?-1:1,true,true);if(e.kind==='heavy')rect(e.x-s+2,e.y+9,15,12,'#687c64');if(e.kind==='runner'&&b.stage<8)rect(e.x-s+3,e.y,12,3,'#e4b65b');}}
 const p=b.player;if(!b.immune||Math.floor(b.immune*12)%2)soldier(p.x-s,p.y,p.h,p.facing,false,Math.abs(p.vx)>1&&p.grounded);
 for(const q of b.shots){if(q.weapon==='R'){const n=Math.hypot(q.vx,q.vy)||1;for(let j=1;j<4;j++)rect(q.x-s-q.vx/n*j*4,q.y-q.vy/n*j*4,4-j*.5,4-j*.5,j%2?'#ff843d':'#ffd47a');}if(q.weapon==='L'){rect(q.x-s-4,q.y-2,q.w+8,q.h+4,'#276b83');}rect(q.x-s-2,q.y+1,q.w+3,2,q.hostile?'#e45c35':'#e9a743');rect(q.x-s,q.y,q.w,q.h,q.hostile?'#ffb36b':weaponColors[q.weapon||'N']);}
 for(const q of b.pickups){rect(q.x-s,q.y,q.w,q.h,'#26332d');rect(q.x-s+1,q.y+1,q.w-2,q.h-2,weaponColors[q.weapon]);c.fillStyle='#172923';c.font='bold 10px monospace';c.fillText(q.weapon,q.x-s+4,q.y+11);}
 for(const e of b.effects){const k=1-e.life/e.max,large=e.max>.2,r=k*(large?30:9);if(large){const img=spriteImages.get('explosion-animation');if(img?.complete&&img.naturalWidth===1008){const frame=Math.min(8,Math.max(0,Math.floor(k*9)));c.drawImage(img,frame*112,0,112,128,e.x-s-30,e.y-34,60,68);continue;}}c.save();c.globalAlpha=1-k;const n=large?20:8;for(let i=0;i<n;i++){const a=i*Math.PI*2/n,rr=r*(.6+(i%4)*.15);rect(e.x-s+Math.cos(a)*rr,e.y+Math.sin(a)*rr,Math.max(1,5*(1-k)),Math.max(1,4*(1-k)),['#ffbd59','#fff0a0','#e66a3c','#a7a49b'][i%4]);}if(large){rect(e.x-s-r*.45,e.y-r*.45,r*.9,r*.9,'#f69b4b');rect(e.x-s-r*.22,e.y-r*.22,r*.44,r*.44,'#fff2b2');}c.restore();}
 el('hud').textContent='♥ '+b.hp+'　SCORE '+b.score+'　STAGE '+String(b.stage+1).padStart(2,'0')+' · v3.0.1 · '+b.weapon+(b.invincible?' · 無敵':'');
}
function frame(t:number){const dt=Math.min((t-last)/1000,1/30);last=t;if(active&&!paused){resize();const hp=b.hp,score=b.score,cool=b.cool,ground=b.player.grounded;audio.tick();b.step({x:dx||Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),y:dy||Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')),fire:fire||keys.has('KeyZ'),jump:jump||keys.has('KeyX')||keys.has('Space')},dt,canvas.width);if(b.cool>cool)audio.shot();if(b.hp<hp)audio.hit();if(b.score>score)audio.boom();if(ground&&!b.player.grounded&&b.player.vy<0)audio.jump();draw();if(b.state!=='playing'){record();paused=true;el('message').textContent=b.state==='won'?'任務完成！':'任務失敗';el('retry').textContent=b.state==='won'&&b.stage<9?'下一關':b.state==='won'?'返回首頁':'重試';el('result').hidden=false;}}requestAnimationFrame(frame);}requestAnimationFrame(frame);

// iOS Safari gesture guard, scoped to active gameplay.
for(const type of ['touchstart','touchmove','touchend','gesturestart','gesturechange','gestureend','dblclick']){
 document.addEventListener(type,e=>{if(active&&e.cancelable&&!(e.target instanceof Element&&e.target.closest('#result button,#pause')))e.preventDefault();},{passive:false});
}

for(const [button,panel] of [['helpToggle','helpPanel'],['settingsToggle','settingsPanel']])el(button).onclick=()=>{el(panel).hidden=!el(panel).hidden;};

if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{el('offlineStatus').textContent='● 已離線遊玩';el('offlineStatus').style.color='#74e0bf';}).catch(()=>{el('offlineStatus').textContent='● 離線準備失敗，請重新連線';});}else el('offlineStatus').textContent='● 此瀏覽器不支援離線快取';
