'use strict';
const $=id=>document.getElementById(id),c=$('c'),g=c.getContext('2d'),keys=new Set(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));let finish=14400;
const ramps=[];let riders,run=false,time=0,last=0,acc=0,laneWait=0,done=false;


const mud=[],tiles=[],awards=[12,9,7,5,3,2,1];
let course=0,level=1,cup=false,points=[],tracks,screen='home';
const titles=['海灣大獎賽','紅岩飛躍','霓虹快線','浪峰海岸','極限全能'];
const levels=['新手','一般','高手'];
const legacyPrefix='retro.moto.v1.',prefix='retro.moto.v3.';
function read(k){try{return JSON.parse(localStorage.getItem(prefix+k)??localStorage.getItem(legacyPrefix+k))}catch{return null}}
function write(k,v){try{localStorage.setItem(prefix+k,JSON.stringify(v))}catch{$('offline').textContent='儲存空間無法使用'}}

// Retro courses: four lanes, sixteen 440-unit sections per lane.
const oldNames=['晴空初賽','跳台列車','波浪看台','泥地穿梭','飛越終局'];
const terrain=['平地','小坡','大跳','波浪','泥地','冷卻','巨峰'];
const glyph=['·','◢','▲','〽','泥','涼','峰'];
let retro=false,solo=false,custom=false,slot=0,layout='',draft='',undo=[],beat=-1;
const blank='0'.repeat(64);
function saved(n){
 const v=read('design.'+n);
 return typeof v==='string'&&/^[0-6]{64}$/.test(v)?v:blank
}
function pattern(n){
 const seq=['1020310521032012','2212062126221262','3313032353130323','4124341543241436','2631462365163266'][n];
 let map='';
 for(let l=0;l<4;l++)for(let j=0;j<16;j++){
  const k=seq[j],d=(l+j+n)%4;
  map+=d===0||j%5===2||n===4&&j%3===0?k:d===1&&j%4===0?'5':d===2&&n>=3?'4':d===3&&j%2?'1':'0'
 }
 return map
}
function retroBuild(){
 finish=7600;beat=-1;
 for(let i=0;i<64;i++){
  const x=320+440*(i%16),l=i>>4,k=+layout[i];
  if(k===4)mud.push([x+50,l]);
  if(k===5)tiles.push({x:x+80,l,type:'ice'});
  if(k===3)for(let j=0;j<3;j++)ramps.push({x:x+j*120,l,w:99,h:21+j*4});
  if([1,2,6].includes(k))ramps.push({x,l,w:k===1?110:k===2?160:206,h:k===1?29:k===2?58:76});
 }
 tracks=Array.from({length:4},(_,l)=>ramps.filter(r=>r.l===l))
}
function classicKey(n){
 return 'retro.'+(solo?'timer':'race.'+level)+'.'+(custom?'design.'+n+'.'+saved(n):'track.'+n)
}
function stadium(cam,box){
 const blue=['#4195f6','#287def','#508dff','#387bda','#8556ca'][course%5];
 box(blue,0,0,W,190);
 for(let i=0;i<W/208+2;i++){
  const x=i*208-Math.floor((cam*.15+2080)%208/4)*4,y=54+i%3*9;
  box('#c1efff',x,y,96,12);box('#fff',x+8,y-6,80,12);box('#fff',x+28,y-16,36,16)
 }
 box('#193576',0,106,W,84);
 for(let i=0;i<W/128+2;i++){
  const x=128*i-Math.round((cam*.63+1280)%128);
  box('#fff4d2',x,105,128,5);box('#718add',x,111,9,50);
  box('#fff',x+6,76,3,29);box(i%2?'#fc3839':'#ffcc16',x+9,76,26,13);
  for(let j=0;j<33;j++){
   const a=x+13+j%11*10,b=114+Math.floor(j/11)*15+((Math.floor(time*5)+j)%2)*2;
   box('#ffd2a1',a,b,6,5);box(['#fc4331','#fce555','#fafafa','#35ceac'][j%4],a-1,b+5,8,6)
  }
  box(i%2?'#fd4438':'#fff9dc',x,161,128,26);
  g.fillStyle=i%2?'#fff':'#172d63';g.font='bold 17px monospace';g.fillText(i%2?'MX  ★  10':'GO!  GO!',x+15,180)
 }
}
function pixelBike(p,x,y){
 g.save();g.translate(Math.round(x),Math.round(y));g.rotate(p.a+(p.crash?2.6:0));
 const ink='#15102d',white='#fff7df',paint=p.color;
 const rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 for(const x of [-18,18]){
  rect(ink,x-7,-10,14,20);rect(ink,x-10,-7,20,14);
  rect(white,x-5,-5,10,10);rect(ink,x-3,-3,6,6);
  rect('#8986ae',x-1,Math.floor(p.x/5)%2?-7:3,3,4)
 }
 rect(white,-18,-3,20,4);rect(ink,-8,-13,14,12);rect('#9393aa',-5,-10,10,7);
 for(let n=0;n<5;n++)rect(white,8+n*2,-20+n*4,4,5);
 rect(ink,-24,-17,35,6);rect(paint,-25,-19,14,4);rect(paint,-8,-17,19,7);rect(paint,12,-14,15,4);
 const lean=Math.round(p.a*5)+Math.round(p.v/80);
 g.translate(0,p.air?-4:p.land>0?3:0);
 rect(ink,-10,-23,15,8);rect(white,0,-18,5,10);rect(ink,-2,-10,10,5);
 rect(paint,-9,-31,12,11);rect(white,-9,-28,12,3);rect(paint,lean-4,-34,9,9);
 rect(white,lean+1,-30,8,5);rect(ink,8,-26,6,5);
 rect(ink,lean-8,-47,16,14);rect(white,lean-6,-49,12,5);rect(white,lean-8,-44,9,9);
 rect(paint,lean-8,-45,20,4);rect('#ffdb31',lean+2,-41,7,4);rect(white,lean,-35,9,3);g.restore()
}
function tune(){
 if(!retro||!run||count)return;
 const n=Math.floor(time*5);
 if(n===beat)return;
 beat=n;
 const note=[262,0,392,0,330,294,0,196,220,0,330,392,440,0,392,0][n%16];
 if(note&&readMusic)tone(note,.085,.025)
}
let readMusic=true;

function record(){if(retro)return classicKey(custom?slot:course);return 'time.'+course+'.'+level}
function build(){
 ramps.length=tiles.length=mud.length=0;
 if(retro)return retroBuild();finish=14400;
 // Each gate offers a different line. Row order rotates with the course.
for(let j=0;j<23;j++){
 const x=420+j*600+(course?Math.round(Math.sin(j*1.7+course)*85):0),l=([0,2,1,3,2,0,3,1,3,0,2,1,0,3,1,2,3,2,0,1,3,0,2][(j+course*3)%23]+course+j*course)%4;
 const cliff=j%[4,3,6,7,3][course]===2,wave=!cliff&&j%[4,5,3,2,4][course]===1;
 ramps.push({x,l,w:cliff?138:124,h:cliff?49:30+j%3*6,cliff});
 if(wave)for(let k=1;k<=2;k++)ramps.push({x:x+145*k,l,w:94,h:18+k*3});
 if(cliff)tiles.push({x:x+138,l,type:'gap'});
 const bad=(l+1)%4;
 if((j+course)%2)mud.push([x+90,bad]);else tiles.push({x:x+110,l:bad,type:'rock'});
 tiles.push({x:x+70,l:(l+(j%3?2:3))%4,type:j%[3,3,5,3,2][course]===1?'ice':'turbo'});
}
tracks=Array.from({length:4},(_,l)=>ramps.filter(r=>r.l===l));
}
build();
function impact(p){
 p.crash=1.05;p.v=0;p.falls++;p.chain=0;
 if(p===riders[0])tone(56,.24)
}
function contacts(){
 for(let i=0;i<riders.length;i++)for(const b of riders.slice(i+1)){
  const a=riders[i];
  if(a.finish||b.finish||a.air||b.air||a.crash||b.crash||a.shield>0||b.shield>0)continue;
  if(Math.abs(a.x-b.x)>38||Math.abs(a.row-b.row)>.55||Math.abs(a.z-b.z)>14)continue;
  const [back,front]=a.x<b.x?[a,b]:[b,a],delta=back.v-front.v;
  if(delta<5&&a.row===a.l&&b.row===b.l)continue;
  for(const p of [a,b]){p.shield=1.3;p.bump=.42;p.hits++;p.chain=0}
  if(delta>104)impact(back);else back.v*=.66;
  front.v*=.91;
  if(!i)tone(82,.14)
 }
}
let count,ctx,motor,volume,sound=read('sound')!==false;
function audio(){
 if(!sound||!globalThis.AudioContext)return;
 try{
  if(!ctx){
   ctx=new AudioContext();motor=ctx.createOscillator();volume=ctx.createGain();
   volume.gain.value=0;motor.type='triangle';motor.connect(volume).connect(ctx.destination);motor.start()
  }
  ctx.resume().catch(()=>{})
 }catch{sound=false}
}
function tone(hz,duration=.1,gain=.08){
 if(!ctx||!sound)return;
 const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime;
 o.type=retro?'square':'sine';o.frequency.value=hz;v.gain.value=gain;v.gain.exponentialRampToValueAtTime(.001,t+duration);
 o.connect(v).connect(ctx.destination);o.start();o.stop(t+duration)
}
$('sound').onclick=()=>{sound=!sound;write('sound',sound);audio();$('sound').textContent=sound?'聲開':'聲關';tone(660)};
const riderStyles=['玩家','穩健','追擊','躍坡','衝刺','穩健','追擊'];
function aiBoost(p,i){
 const style=riderStyles[i],wave=Math.sin(time*.7+i);
 if(p.hot||p.heat>86)return false;
 if(style==='穩健')return wave>.72&&p.heat<65;
 if(style==='追擊')return wave>.42&&p.heat<79;
 if(style==='躍坡')return ramps.some(r=>r.l===p.l&&r.x-p.x<135&&r.x>=p.x)&&p.heat<76||wave>.78;
 return wave>.28&&p.heat<82;
}
function decide(p,i){
 const ahead=riders.find(q=>q!==p&&q.l===p.l&&q.x>=p.x&&q.x-p.x<95&&q.v<p.v);
 const hazard=l=>tiles.some(t=>t.l===l&&(t.type==='rock'||t.type==='gap')&&t.x>p.x&&t.x-p.x<270)||mud.some(([x,row])=>row===l&&x-p.x<195&&x+112>p.x);
 if(!ahead&&!hazard(p.l)){
  // Jump specialist changes to a clear ramp lane; sprint and stable riders prefer cooling/turbo.
  if(p!==riders[0]&&riderStyles[i]==='躍坡'){
   const ramp=ramps.find(r=>Math.abs(r.l-p.l)===1&&r.x-p.x>130&&r.x-p.x<330&&!hazard(r.l));
   if(ramp&&!riders.some(q=>q!==p&&q.l===ramp.l&&Math.abs(q.x-p.x)<80)&&!ramps.some(r=>(r.l===p.l||r.l===ramp.l)&&p.x+52>=r.x&&p.x<r.x+r.w)){p.l=ramp.l;p.wait=1.1;return}
  }
  if(p!==riders[0]&&p.heat>55){
   const cool=tiles.find(t=>t.type==='ice'&&Math.abs(t.l-p.l)===1&&t.x-p.x>100&&t.x-p.x<330&&!hazard(t.l));
   if(cool&&!riders.some(q=>q!==p&&q.l===cool.l&&Math.abs(q.x-p.x)<75)&&!ramps.some(r=>(r.l===cool.l||r.l===p.l)&&p.x+52>=r.x&&p.x<r.x+r.w)){p.l=cool.l;p.wait=1.1;return}
  }
  const pad=tiles.find(t=>t.type==='turbo'&&t.x-p.x>80&&t.x-p.x<420&&Math.abs(t.l-p.l)===1);
  if(i>=3&&pad&&!riders.some(q=>q.l===pad.l&&Math.abs(q.x-p.x)<60)&&!ramps.some(r=>(r.l===pad.l||r.l===p.l)&&p.x+52>=r.x&&p.x<r.x+r.w)){
   p.l=pad.l;p.wait=1.25
  }
  return
 }
 for(const d of i===2?[1,-1]:[-1,1]){
  const l=p.l+d;
  if(l<0||l>3||hazard(l)||riders.some(q=>q.l===l&&Math.abs(q.x-p.x)<65))continue;
  if(ramps.some(r=>(r.l===l||r.l===p.l)&&p.x+52>=r.x&&p.x<r.x+r.w))continue;
  p.l=l;p.wait=.95;break
 }
}
let ghostEnabled=read('ghostEnabled')!==false,ghost=null,trace=[],splits=[],nextSample=0,splitFlash=0;
function replayKey(){return 'ghost.a4.'+record()}
function loadGhost(){
 const a=read(replayKey());return a&&Number.isFinite(a.time)&&a.time>0&&Array.isArray(a.samples)&&a.samples.length>1&&a.samples.length<=2401&&a.samples.every(v=>Array.isArray(v)&&v.length===4&&v.every(Number.isFinite))?a:null
}
function sampleRace(){
 const p=riders[0];
 if(time>=nextSample&&trace.length<2400){trace.push([+p.x.toFixed(1),+p.row.toFixed(3),+p.z.toFixed(1),+p.a.toFixed(3)]);nextSample+=.1}
 while(splits.length<3&&p.x>=finish*(splits.length+1)/4){splits.push(+time.toFixed(2));splitFlash=2;tone(550,.09)}
 splitFlash=Math.max(0,splitFlash-1/120);
}
function replayPose(t){
 if(!ghost||t>ghost.time)return null;const idx=Math.min(ghost.samples.length-1,t*10),a=ghost.samples[Math.floor(idx)],b=ghost.samples[Math.min(ghost.samples.length-1,Math.floor(idx)+1)],f=idx%1;
 return a.map((v,i)=>v+(b[i]-v)*f)
}
function medal(timeValue){
 const speed=retro?[190,168,144]:[184,160,138];
 return timeValue<=finish/speed[0]?'金牌':timeValue<=finish/speed[1]?'銀牌':timeValue<=finish/speed[2]?'銅牌':'完賽';
}
function reset(){count=360;riders=Array.from({length:solo?1:retro?4:7},(_,i)=>({x:i>=4?-66:0,v:0,l:i%4,row:i%4,chain:0,best:0,hits:0,falls:0,bump:0,shield:0,rush:0,wait:0,air:false,spin:0,flash:0,z:0,vz:0,a:0,heat:0,crash:0,hot:false,finish:0,color:['#f34c45','#ffcb46','#37b8ef','#a97af4','#5dd28b','#ff8ac4','#ff912f'][i]}));time=0;laneWait=0;done=false;trace=[[0,0,0,0]];splits=[];nextSample=.1;splitFlash=0;ghost=loadGhost();clearInput()}
function ground(x,l){let h=0;for(const r of tracks[l]){if(r.l!==l)continue;let u=(x-r.x)/r.w;if(u>=0&&u<=1)h=Math.max(h,r.h*Math.sin(Math.PI*u))}return h}

function surface(x,row){const lo=Math.floor(row),hi=Math.min(3,lo+1),f=row-lo;return ground(x,lo)*(1-f)+ground(x,hi)*f}
function terrainLane(p){const lane=Math.round(p.row);return Math.abs(p.row-lane)<=.44?lane:-1}
let queued=0,ttl=0;
const held=new Map();
function clearInput(){
 held.clear();keys.clear();queued=ttl=0;
 document.querySelectorAll('.active').forEach(b=>b.classList.remove('active'));
}
function press(id,k){
 if(!run||held.has(id))return;
 held.set(id,k);keys.add(k);
 if(k==='up'||k==='down'){queued=k==='up'?-1:1;ttl=.34}
}
function release(id){
 const k=held.get(id);held.delete(id);
 if(![...held.values()].includes(k)){
 keys.delete(k);if(k)document.querySelector('[data-k="'+k+'"]').classList.remove('active')
 }
}
function step(dt){
 if(count>0){
  if(count%120===0)tone(410);
  if(!--count)tone(880,.34);
  return
 }
 time+=dt;laneWait-=dt;ttl-=dt;
 for(const [i,p] of riders.entries()){
  if(p.finish)continue;
  p.land=(p.land||0)-dt;p.flash-=dt;p.shield-=dt;p.bump-=dt;p.rush-=dt;
  if(p.crash>0){p.crash=Math.max(0,p.crash-dt*(!i&&keys.has('gas')?1.25:1));if(!p.crash&&p.recover){p.x=p.recover;p.recover=0;p.z=p.a=0}p.heat=Math.max(0,p.heat-17*dt);continue}
  if(!i&&!p.air&&laneWait<=0){
   const d=ttl>0?queued:Number(keys.has('down'))-Number(keys.has('up'));
   const next=clamp(p.l+d,0,3);
   if(next!==p.l&&!ramps.some(r=>(r.l===next||r.l===p.l)&&p.x+52>=r.x&&p.x<=r.x+r.w)){
    p.l=next;ttl=0;laneWait=.26;
   }
  }
  p.wait-=dt;
  if(i&&!p.air&&p.wait<=0)decide(p,i);
  p.row+=clamp(p.l-p.row,-7*dt,7*dt);
  const lane=terrainLane(p);
  const boost=i?aiBoost(p,i):keys.has('boost');
  const gas=i||keys.has('gas')||boost;
  p.heat=clamp(p.heat+(boost&&!p.hot?24:-(p.hot&&!boost?23:17))*dt,0,100);
  if(p.heat>=100){if(retro&&!i&&!p.hot)tone(104,.45);p.hot=true}
  if(p.heat<35)p.hot=false;
  if(!i&&p.heat>=80&&!p.warnHeat){p.warnHeat=true;tone(176,.13)}
  if(p.heat<65)p.warnHeat=false;
  const tile=p.air?null:tiles.find(t=>t.l===lane&&p.x>=t.x&&p.x<t.x+(t.type==='gap'?76:112));
  p.rock=tile?.type==='rock';
  if(tile&&tile!==p.lastTile){
   p.lastTile=tile;
   if(tile.type==='turbo'&&!p.hot){p.rush=1;p.v=Math.max(p.v,295)}
   if(tile.type==='ice'){p.heat=0;p.hot=false;p.cool=.8}
   if(tile.type==='gap'){impact(p);p.recover=tile.x+77;continue}
   if(!i)tone(p.rock?96:710)
  }
  p.cool=(p.cool||0)-dt;
  const limit=(p.hot?65:p.rush>0?295:boost?260:190)*(i ? (.84+i*.024)*[.82,1,1.08][level]:1);
  if(!p.air){
   p.dirty=mud.some(([x,l])=>l===lane&&p.x>=x&&p.x<x+112);
   const target=gas?(p.rock?limit*.69:p.dirty?limit*.54:limit):0;
   p.v+=clamp(target-p.v,-(p.dirty||p.rock?320:p.hot?180:gas?64:100)*dt,(boost?155:130)*dt);
  }
  const nx=p.x+p.v*dt,h=surface(nx,p.row);
  const slope=Math.atan((surface(nx+2,p.row)-surface(nx-2,p.row))/4);
  const lean=i?0:Number(keys.has('right'))-Number(keys.has('left'));
  if(!p.air){
   p.z=h;p.a+=(-slope-p.a+lean*.13)*.22;
   const lip=ramps.find(r=>r.l===lane&&p.x<r.x+r.w*.42&&nx>=r.x+r.w*.42);
   if(lip&&p.v>125){
    p.air=true;p.vz=(retro?lip.h*.19:0)+(lip.cliff?0:18)+.28*p.v+.65*lip.h;p.spin=retro&&lip.h>=58&&!i?-.75:0;p.launch=lip;
   }
  }else{
   p.vz-=390*dt;p.z+=p.vz*dt;
   const assist=(!i&&!lean)?clamp((-slope-p.a)*([2.7,1.85,1.1][level]||1.85),-1.6,1.6):0;
   p.spin+=((lean?lean*2.6:assist)-p.spin)*.11;
   p.a=clamp(p.a+p.spin*dt,-1.5,1.5);
   if(p.z<=h){
    const error=Math.abs(p.a+slope),crashAngle=i?.88:[1.04,.94,.82][level],roughAngle=i?.42:[.51,.45,.38][level];if(!i)tone(error>crashAngle?58:125,.18);
    if(p.launch?.cliff&&nx<p.launch.x+214){
     impact(p);p.recover=p.launch.x+215;p.lastTile=tiles.find(t=>t.type==='gap'&&t.l===p.l&&t.x===p.launch.x+138)
    }else if(error>crashAngle)impact(p);
    else if(error>roughAngle){p.v*=.78;p.chain=0}
    else if(error<.16){p.best=Math.max(p.best,++p.chain);p.flash=.55;p.v=Math.min(295,p.v+12)}
    if(error>=.16)p.chain=0;p.land=.2;p.air=false;p.z=h;p.vz=0;p.a=-slope;
   }
  }
  if(nx>=finish)p.finish=time-(nx-finish)/p.v;
  p.x=Math.min(nx,finish);
 }
 contacts();sampleRace();
 if(riders[0].finish){
  done=true;run=false;tone(1046,.5);
  conclude()
 }
}
function rank(){return 1+riders.slice(1).filter(p=>p.finish?(!riders[0].finish||p.finish<riders[0].finish):p.x>riders[0].x).length}
function bike(p,x,y){if(retro)return pixelBike(p,x,y);g.save();g.translate(x,y);g.rotate(p.a+(p.crash>0?Math.min(2.6,(1.05-p.crash)*7):0));for(let dx of [-17,17]){g.fillStyle='#17202a';g.beginPath();g.arc(dx,0,10,0,Math.PI*2);g.fill();g.strokeStyle='#c4d1db';g.lineWidth=2;g.stroke();g.beginPath();g.arc(dx,0,6,0,Math.PI*2);g.stroke();
 g.fillStyle='#101726';for(let k=0;k<12;k++){let t=k*Math.PI/6+p.x/10;g.fillRect(dx+Math.round(10*Math.cos(t))-1,Math.round(10*Math.sin(t))-1,3,3)}
 g.fillStyle='#ffbc42';g.fillRect(dx-2,-2,4,4);
 for(let j=0;j<3;j++){let a=p.x/10+j*Math.PI/3;
 g.beginPath();g.moveTo(dx-8*Math.cos(a),-8*Math.sin(a));g.lineTo(dx+8*Math.cos(a),8*Math.sin(a));g.lineWidth=1;g.stroke()}}g.save();g.translate(0,Math.max(0,p.land||0)*17);
 g.strokeStyle='#e0e6ed';g.lineWidth=4;g.beginPath();g.moveTo(-17,0);g.lineTo(-6,-15);g.lineTo(17,0);g.lineTo(8,-20);g.stroke();g.fillStyle=p.color;g.fillRect(-12,-18,23,7);
 const tuck=Math.round((p.air?5:p.v/65)+clamp(p.a*7,-6,6)),lift=p.air?4:0;
 g.fillStyle='#182538';g.fillRect(-16,-20,19,4);g.fillRect(-6,-12,12,9);
 g.fillStyle='#ffd17b';g.fillRect(-4,-10,8,3);
 g.fillStyle=p.color;g.fillRect(-25,-16,15,4);g.fillRect(12,-15,15,4);
 g.lineWidth=7;g.strokeStyle=p.color;g.beginPath();g.moveTo(-8,-19-lift);g.lineTo(tuck,-32-lift);g.lineTo(12,-22);g.stroke();
 g.fillStyle='#fff';g.fillRect(-6,-28-lift,8,4);
 g.save();g.translate(tuck,-40-lift);
 g.fillRect(-8,-5,16,11);g.fillRect(-5,-8,10,16);
 g.fillStyle=p.color;g.fillRect(-7,-6,19,3);
 g.fillStyle='#142334';g.fillRect(0,-3,9,6);g.fillStyle='#87ecff';g.fillRect(2,-2,6,2);g.restore();
 g.strokeStyle='#24394c';g.lineWidth=5;g.beginPath();g.moveTo(-8,-19-lift);g.lineTo(3,-12);g.lineTo(-4,-4);g.stroke();
 g.fillStyle='#e6edf6';g.fillRect(-8,-6,10,3);g.fillRect(-22,-13,9,3);
 g.fillStyle='#ffbc42';g.fillRect(10,-20,4,8);g.fillRect(12,-12,3,6);
 g.restore();g.restore()}
let W=960,edge=0,anchor=0;
function fit(){
 const w=c.clientWidth,h=c.clientHeight;
 if(!w||!h)return;
 W=Math.max(630,Math.round(420*w/h));
 const bar=$('controls'),floating=getComputedStyle(bar).position==='absolute';
 
 edge=Math.ceil((floating?Math.min(bar.querySelector('.pad').getBoundingClientRect().left,bar.querySelector('.pedals').getBoundingClientRect().left):parseFloat(getComputedStyle(bar).paddingLeft))*W/w);
 // Keep the bike beyond the left thumb, including when changing lanes.
 const leftControl=floating?bar.querySelector(controlHand==='left'?'.pedals':'.pad').getBoundingClientRect():null;
 anchor=leftControl?Math.ceil(leftControl.right*W/w)+44:0;
 if(c.width!==W)c.width=W;
}
addEventListener('resize',fit);
if(globalThis.ResizeObserver)new ResizeObserver(fit).observe(c);
// Follow the same height profile used by the wheels, with stepped pixel shading.
function greenJumps(l,base,cam,box){
 for(const r of tracks[l]){
  const left=Math.round(r.x-cam);
  if(r.h<58||left>W||left+r.w<0)continue;
  const giant=r.h>=76;
  box('#103c2b',left,base+6,r.w,6);
  for(let dx=0;dx<r.w;dx+=3){
   const w=Math.min(3,r.w-dx);
   const h=Math.round(r.h*Math.sin(Math.PI*(dx+w/2)/r.w));
   const top=base-h;
   box('#073c29',left+dx,top-2,w,h+10);
   box(giant?'#008638':'#069e45',left+dx,top+3,w,h+2);
   box('#52e441',left+dx,top,w,6);
   box('#deff7a',left+dx,top,w,2);
   if(h>18&&dx%12<6)box('#046632',left+dx,base-8,w,12)
  }
  const center=left+r.w/2;
  for(const offset of giant?[-10,4]:[-3]){
   for(let j=-4;j<=4;j++)box('#ffffb2',center+j*4-2,base-31+offset+Math.abs(j)*3,4,6)
  }
 }
}
function draw(){let cam=anchor?riders[0].x-anchor:Math.max(-Math.max(142,edge+110),riders[0].x-Math.max(180,edge+110));const stage=(Math.floor(Math.min(14399,riders[0].x)/4800)+course+(course===4?1:0))%3;const paint=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)};
if(retro)stadium(cam,paint);else{
let sky=g.createLinearGradient(0,0,0,200);sky.addColorStop(0,['#348ed4','#cc6640','#36296e'][stage]);sky.addColorStop(1,['#c9f6fa','#ffe292','#ff9966'][stage]);g.fillStyle=sky;g.fillRect(0,0,W,420);g.fillStyle='#ffe5a0';g.beginPath();g.arc(W*.82,55,28,0,7);g.fill();for(let layer=0;layer<2;layer++){g.fillStyle=(layer?['#23756c','#974128','#402750']:['#7bbac9','#cc7951','#825078'])[stage];g.beginPath();g.moveTo(0,200);for(let x=0;x<=W+20;x+=20)g.lineTo(x,120+layer*28+Math.sin((x+cam*(.12+layer*.12))/85)*35+Math.sin((x+cam*.1)/33)*9);g.lineTo(W,220);g.lineTo(0,220);g.fill()}
 const box=paint;
 for(let n=0;n<W/152+2;n++){
  const x=n*152-((cam*.58+1520)%152);
  if(stage===1){
   box('#743c32',x,98,48,68);box('#743c32',x-10,121,68,45);
   box('#d77d47',x,98,12,63);box('#f8af62',x,98,48,5)
  }else if(stage===2){
   const y=76+(n%3)*16;box('#292440',x,y,110,96);
   for(let k=0;k<20;k++)box(k%3?'#ffc771':'#927cc6',x+8+k%5*20,y+6+Math.floor(k/5)*14,8,5)
  }else{
   box('#d6fcff',x,64+n%3*9,70,6);box('#fff',x+19,57+n%3*9,30,8);
   box('#389ba7',x,143,153,24);box('#a4ebe8',x+10,149,56,3)
  }
 }
 for(let n=0;n<W/300+2;n++){
  const x=n*300-(cam*.86+3000)%300;
  box('#26344c',x,130,207,37);box('#fff2c8',x-4,121,215,6);
  for(let k=0;k<48;k++){
   const u=x+6+k%16*12,v=130+Math.floor(k/16)*12+Math.round(Math.sin(time*6+k)*2);
   box('#ffca91',u,v,5,5);box(['#f74951','#61cee7','#ffd44d','#eee'][k%4],u-1,v+5,8,6)
  }
  box('#243044',x+232,95,4,73);box('#ff493c',x+236,96,35,16);box('#fff',x+236,102,35,4)
 }
 for(let j=0;j<W/56+2;j++){
 const x=j*56-cam%56;
 g.fillStyle='#293d4b';g.fillRect(x,166,54,24);
 g.fillStyle=(j+Math.floor(cam/56))%2?'#fff0cd':'#ed633b';g.fillRect(x,168,54,5);
 g.font='bold 13px system-ui';g.fillText('❯ ❯ ❯',x+8,186)
 }
 }
 const box=paint;
 for(let l=0;l<4;l++){let y=190+l*55;g.fillStyle=retro?(l%2?'#ecaa49':'#ffbf55'):l%2?'#b8804d':'#c28e58';g.fillRect(0,y,W,55);g.strokeStyle='#e6bf87';g.setLineDash([16,12]);g.beginPath();g.moveTo(0,y+54);g.lineTo(W,y+54);g.stroke();g.setLineDash([]);g.fillStyle=retro?'#bc642c':'#91603a';g.beginPath();g.moveTo(0,y+38);for(let x=0;x<=W;x+=4)g.lineTo(x,y+38-ground(x+cam,l));g.lineTo(W,y+54);g.lineTo(0,y+54);g.fill();
 for(let j=0;j<W/15;j++){
  g.fillStyle=j%2?'#60392055':'#ffdda655';
  g.fillRect((j*113+43*l-cam%(W+100)+(W+100))%(W+100)-40,y+5+(j*17%42),4+j%10,2);
 }
 g.strokeStyle='#ffd58c';g.lineWidth=3;g.beginPath();
 for(let x=0;x<=W;x+=3)g.lineTo(x,y+38-ground(x+cam,l));g.stroke();
 if(retro)greenJumps(l,y+38,cam,box);
 }
 for(const [pos,l] of mud){
  const x=pos-cam,y=190+l*55;
  if(x<-120||x>W)continue;
  g.fillStyle='#55332c';g.fillRect(x,y+14,112,30);
  for(let j=0;j<13;j++){
   g.fillStyle=j%2?'#845139':'#b47748';g.fillRect(x+j*8,y+16+j*7%23,14,3)
  }
  g.fillStyle='#ffe55c';g.font='bold 16px system-ui';g.fillText('⚠',x-18,y+30)
 }

 for(const t of tiles){
  const x=t.x-cam,y=190+t.l*55;
  if(x<-120||x>W)continue;
  const [color,label]=({turbo:['#7bfb61','❯❯ 加速'],ice:['#6cecff','❄ 冷卻'],rock:['#ccc3a5','碎石'],gap:['#ff9545','斷崖']})[t.type];
  const gap=t.type==='gap',w=gap?76:112;
  box('#231f32',x,y+10,w,43);box(color,x,y+10,w,4);
  if(gap)box('#100f19',x,y+15,w,38);
  if(t.type==='rock')for(let k=0;k<22;k++)box('#837673',x+k*17%105,y+16+k*13%31,6,5);
  g.fillStyle=color;g.font='bold 18px system-ui';g.fillText(label,x+12,y+38);
  if(gap){box('#3a2333',x-192,y+5,76,24);g.fillStyle=color;g.fillText('強力 ↑',x-186,y+24)}
 }
 if(retro){
  const x=-cam+28;
  if(x>-12)for(let j=0;j<28;j++)box(j%2?'#fff':'#202041',x,190+j*8,8,8);
  if(count){
   box('#171538',W/2-126,119,252,36);g.fillStyle='#ffdc54';g.textAlign='center';g.font='bold 20px monospace';
   g.fillText((custom?'自製 '+(slot+1):oldNames[course])+(solo?' ／ 計時':' ／ 四人競速'),W/2,144);g.textAlign='left'
  }
 }
 let fx=finish-cam;
 if(fx>=0&&fx<W)for(let j=0;j<32;j++){
  g.fillStyle=j%2?'white':'#192636';g.fillRect(fx+(j%2)*7,190+j*7,7,7);
  g.fillStyle=j%2?'#192636':'white';g.fillRect(fx+(1-j%2)*7,190+j*7,7,7)
 }
 const gp=ghostEnabled?replayPose(time):null;
 if(gp&&gp[0]-cam>-50&&gp[0]-cam<W+50){
  const [gx,gr,gz,ga]=gp;g.save();g.globalAlpha=.42;bike({x:gx,v:180,row:gr,z:gz,a:ga,color:'#86efff',air:gz>0,land:0,crash:0},gx-cam,190+gr*55+28-gz);g.restore();
  g.fillStyle='#b7f9ff';g.font='bold 11px system-ui';g.fillText('GHOST',gx-cam-18,190+gr*55-28-gz)
 }
 for(let p of riders.slice().reverse()){
 let y=190+p.row*55;let x=p.x-cam;if(x>-50&&x<W+50){g.fillStyle='#0003';g.beginPath();g.ellipse(x,y+40-surface(p.x,p.row),20,4,0,0,7);g.fill();
 if(!p.air&&p.v>80)for(let j=0;j<6;j++){
  const t=(time*3+j/6)%1;g.fillStyle=(p.dirty?'rgba(89,42,21,':'rgba(255,215,151,')+(1-t)*.8+')';
  g.fillRect(x-22-t*48,y+33-p.z-12*Math.sin(t*3),4+t*6,3)
 }
 if(p.rush>0)for(let j=0;j<3;j++)box('#bbff64',x-74+j*10,y+13-p.z+j*6,43,3);
 bike(p,x,y+28-p.z+(p.rock?Math.sin(time*64)*3:0));
 if(p.bump>0||p.crash>0)for(let j=0;j<10;j++)box(j%2?'#ff792e':'#ffde52',x+Math.cos(j*7+time)*30,y-p.z+Math.sin(j*7+time)*24,5,5);
 if(p!==riders[0]){g.fillStyle='#101729';g.fillRect(x-24,y+10-p.z,12,12);g.fillStyle='white';g.font='bold 11px system-ui';g.fillText(riders.indexOf(p),x-21,y+20-p.z)}
 if(p===riders[0]){
  g.fillStyle='#ffdf56';g.beginPath();g.moveTo(x-8,y-38-p.z);g.lineTo(x+8,y-38-p.z);g.lineTo(x,y-29-p.z);g.fill()
 }
 }}
 if(splitFlash>0&&splits.length){g.fillStyle='#12243edb';g.fillRect(W/2-104,34,208,28);g.fillStyle='#f8d77e';g.font='bold 15px system-ui';g.textAlign='center';const j=splits.length-1,delta=ghost?.splits?.[j]!=null?splits[j]-ghost.splits[j]:null;g.fillText('S'+(j+1)+' '+splits[j].toFixed(2)+'s'+(delta===null?'':(' '+(delta>=0?'+':'')+delta.toFixed(2))),W/2,53);g.textAlign='left'}
 g.fillStyle='#142235';g.fillRect(0,0,W,26);g.fillStyle='#fff';g.font='bold 18px system-ui';g.fillText('距離 '+Math.min(100,Math.floor(riders[0].x/finish*100))+'%    '+(solo?'計時':('排名 '+rank()+'/'+riders.length))+'    '+time.toFixed(1)+'s',edge+8,19);g.fillStyle='#526070';g.fillRect(W-edge-250,8,180,10);g.fillStyle=riders[0].hot?'#f44':'#f4b84a';g.fillRect(W-edge-250,8,1.8*riders[0].heat,10);g.fillStyle='#fff';g.fillText('溫度',W-edge-60,18);if(run&&(count||time<.65)){
 g.fillStyle='#112030eb';g.fillRect(W/2-70,48,140,68);g.fillStyle=count?'#ffda66':'#65ffc7';
 g.font='900 48px system-ui';g.textAlign='center';g.fillText(count?Math.ceil(count/120):'GO!',W/2,100);g.textAlign='left'
 }
 $('hud').textContent=riders[0].crash>0?'摔車':riders[0].bump>0?'擦撞':riders[0].rush>0?'衝刺':riders[0].cool>0?'冷卻':riders[0].rock?'碎石':riders[0].dirty?'泥濘':riders[0].hot?'引擎過熱！放開強力降溫':riders[0].heat>=80?'高溫！放開強力':riders[0].crash>0?'摔車！':riders[0].flash>0?'漂亮落地':riders[0].air?'空中':''}
function frame(t){let dt=Math.min(.1,(t-last)/1000||0);last=t;if(run){acc+=dt;while(acc>=1/120&&run){step(1/120);acc-=1/120}}else acc=0;
 if(volume){
  volume.gain.setTargetAtTime(run&&sound&&!count&&!riders[0].crash ? .044:0,ctx.currentTime,.045);
  motor.frequency.setTargetAtTime(56+riders[0].v*.47,ctx.currentTime,.05)
 }
 if(run){tune();draw()}requestAnimationFrame(frame)}
function show(h,d,b){if(!done)$('podium').hidden=true;$('reset').style.display=h==='暫停'?'inline-block':'none';$('overlay').className=screen==='home'?'home':'';$('play').inert=true;$('result').textContent=h;$('desc').textContent=d;$('go').textContent='▶　'+b;$('overlay').hidden=false;clearInput()}
function start(){audio();if(motor)motor.type=retro?'sawtooth':'triangle';$('play').inert=false;fit();if(autoFull)expand();screen='race';$('overlay').hidden=true;run=true}

const intro=$('desc').textContent;
function stats(){
 slot=Number($('slot').value)||0;course=Number($(retro?'retroTrack':'track').value)||0;if(custom)course=slot;level=Number($('level').value);
 const best=read(record());
 $('best').textContent=Number.isFinite(best)?'最佳 '+best.toFixed(2)+' 秒':'BEST  --.--';
 $('track').disabled=$('mode').value==='cup';
 if($('track').disabled)$('best').textContent='五站積分賽'
}
function home(){
 run=false;screen='home';done=false;clearInput();
 $('setup').hidden=false;$('menu').hidden=true;
 $('resume').hidden=!read('cup');
 show('極限越野','', '開始比賽');$('desc').textContent=intro;chooseMode()
}
function launch(){
 $('setup').hidden=true;$('menu').hidden=false;$('resume').hidden=true;
 if(retro)layout=custom?saved(slot):pattern(course);
 build();reset();start()
}
function conclude(){
 const p=riders[0],best=read(record()),pb=!Number.isFinite(best)||p.finish<best;
 if(pb)write(record(),p.finish);
 const oldReplay=loadGhost();
 if(trace.length>1&&trace.length<2400&&(!oldReplay||p.finish<oldReplay.time)){write(replayKey(),{time:p.finish,splits:[...splits],samples:trace})}
 let msg=levels[level]+' · '+titles[course]+' · 第 '+rank()+' 名 · '+p.finish.toFixed(2)+' 秒'+(pb?' ★ 新紀錄':'')+'\n連跳 '+p.best+'　碰撞 '+p.hits+'　摔車 '+p.falls;
 if(retro){
  msg=(custom?'自製 '+(slot+1):oldNames[course])+' · '+(solo?'計時':levels[level]+' 第 '+rank()+' 名')+'\n'+p.finish.toFixed(2)+' 秒'+(pb?' ★ 最佳紀錄':'')+'\n最佳連跳 '+p.best+'　摔車 '+p.falls;
  [523,659,784,1046,784,1046].forEach((n,i)=>setTimeout(()=>{if(done)tone(n,.19,.05)},i*115))
 }
 msg+='\n時間挑戰 '+medal(p.finish)+'　S1/S2/S3 '+splits.map(v=>v.toFixed(1)).join(' / ')+' 秒';
 if(cup){
  const order=riders.map((r,i)=>({r,i})).sort((a,b)=>(a.r.finish||Infinity)-(b.r.finish||Infinity)||b.r.x-a.r.x);
  order.forEach(({i},k)=>points[i]+=awards[k]);
  const standings=points.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v);
  msg+='\n積分排名 '+(1+points.filter(v=>v>points[0]).length)+'　'+standings.map(({v,i})=>(i?'車'+i:'你')+' '+v).join(' · ');
  write('cup',course<4?{course:course+1,level,points}:null)
 }
 screen=cup&&course<4?'next':'end';
 $('podium').hidden=!retro||solo;
 if(retro&&!solo){
  const order=riders.slice().sort((a,b)=>(a.finish||Infinity)-(b.finish||Infinity)||b.x-a.x);
  $('podium').innerHTML=[1,0,2].map(k=>'<b style="border-color:'+order[k].color+'">'+(order[k]===p?'你':'車 '+riders.indexOf(order[k]))+'<br>'+(k+1)+'</b>').join('')
 }
 show(retro?(solo?'計時完成':'★ 頒獎台 ★'):cup&&course===4?'錦標賽結算':'抵達終點',msg,screen==='next'?'下一站':cup?'再戰五站':'再玩一次')
}
$('track').onchange=$('level').onchange=$('mode').onchange=stats;
$('menu').onclick=home;
$('resume').onclick=()=>{const data=read('cup');if(data){retro=solo=custom=false;cup=true;course=data.course;level=data.level;points=data.points;launch()}};
$('go').onclick=()=>{
 if(screen==='race')return start();
 if(screen==='home'){stats();cup=$('mode').value==='cup'}
 if(screen==='next')course++;
 else if(cup){course=0;points=Array(7).fill(0)}
 launch()
};
$('reset').onclick=()=>{reset();start()};$('pause').onclick=()=>{if(run){run=false;show('暫停','比賽進度保留','繼續比賽')}};
let autoFull=read('full')!==false;
function expand(){
 const root=document.documentElement;
 if(document.fullscreenElement||document.webkitFullscreenElement)return;
 const fn=root.requestFullscreen||root.webkitRequestFullscreen;
 if(fn)try{fn.call(root)?.catch(()=>{})}catch{}
}
$('full').onclick=()=>{
 if(document.fullscreenElement||document.webkitFullscreenElement){
  (document.exitFullscreen||document.webkitExitFullscreen)?.call(document);
 }else if(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)expand();
 else {
  $('pause').click();
  $('desc').textContent='已使用整個網頁。若要隱藏瀏覽器工具列，請從 Safari 分享選單加入主畫面，再從主畫面開啟。'
 }
};
for(const event of ['contextmenu','selectstart','dragstart','gesturestart','gesturechange','gestureend','dblclick'])
 document.addEventListener(event,e=>{if(run)e.preventDefault()},{capture:true,passive:false});
$('play').ontouchstart=e=>{if(run&&!e.target.closest('button'))e.preventDefault()};
$('play').addEventListener('touchmove',e=>{if(run&&e.cancelable)e.preventDefault()},{passive:false});
addEventListener('orientationchange',clearInput);
$('sound').textContent=sound?'聲開':'聲關';
function panel(title,body,prefs=false){
 $('subject').textContent=title;$('detail').textContent=body;$('prefs').hidden=!prefs;
 $('panel').showModal()
}
let controlSize=read('controlSize')||'auto',controlHand=read('controlHand')||'right';
function applyPad(){const el=$('play');el.dataset.size=controlSize;el.dataset.hand=controlHand;$('controlSize').value=controlSize;$('controlHand').value=controlHand;fit()}
$('controlSize').onchange=()=>{controlSize=$('controlSize').value;write('controlSize',controlSize);applyPad()};
$('controlHand').onchange=()=>{controlHand=$('controlHand').value;write('controlHand',controlHand);applyPad()};
$('ghostPref').onclick=()=>{ghostEnabled=!ghostEnabled;write('ghostEnabled',ghostEnabled);prefs()};
function prefs(){ $('ghostPref').textContent='個人幽靈車　'+(ghostEnabled?'開':'關');
 $('audioPref').textContent='音效　'+(sound?'開':'關');
 $('autoPref').textContent='開賽自動全螢幕　'+(autoFull?'開':'關')
}
$('options').onclick=()=>{prefs();panel('設定','若瀏覽器不支援全螢幕，可加入主畫面後開啟。',true)};
$('audioPref').onclick=()=>{$('sound').onclick();prefs()};
$('autoPref').onclick=()=>{autoFull=!autoFull;write('full',autoFull);prefs()};
$('help').onclick=()=>panel('遊戲說明',(retro?classicHelp:intro)+'\n\n錦標賽依序得 12、9、7、5、3、2、1 分，每站完賽後自動存檔。\n個人幽靈車會在完成同一賽道後出現；S1–S3 顯示分段時間與個人最佳回放的差值。');
$('scores').onclick=()=>{
 if(retro){
  const list=custom?['自製 1','自製 2','自製 3']:oldNames;
  return panel(solo?'計時紀錄':'懷舊競速 · '+levels[level],list.map((name,i)=>{
   const v=read(classicKey(i));return name+'　'+(Number.isFinite(v)?v.toFixed(2)+' 秒':'—')
  }).join('\n'))
 }
 return panel('最佳成績 · '+levels[Number($('level').value)],titles.map((t,i)=>{
 const v=read('time.'+i+'.'+$('level').value);return t+'　'+(Number.isFinite(v)?v.toFixed(2)+' 秒':'—')
}).join('\n'));
}
// A second finger may never generate a compatibility click.
for(const id of ['sound','pause','full']){
 const button=$(id),activate=button.onclick;
 let finger=null,until=0;
 button.onpointerdown=e=>{
  if(!run||e.pointerType==='mouse'||finger!==null)return;
  e.preventDefault();
  finger=e.pointerId;
  button.setPointerCapture?.(finger);
  button.classList.add('active')
 };
 button.onpointercancel=button.onlostpointercapture=e=>{
  if(finger===e.pointerId){finger=null;button.classList.remove('active')}
 };
 button.onpointerup=e=>{
  if(finger!==e.pointerId)return;
  e.preventDefault();
  finger=null;button.classList.remove('active');
  until=performance.now()+750;
  const r=button.getBoundingClientRect();
  if(run&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)activate()
 };
 button.onclick=e=>{
  if(e&&e.detail!==0&&performance.now()<until)return;
  activate()
 };
}

const classicHelp='上下換道，左抬頭、右壓低。綠色大跳台起跳後略壓車頭，順著落地坡度接地。藍色降溫，泥地減速。鍵盤方向鍵、Z 加速、X 強力。';
function chooseMode(){
 const m=$('mode').value;
 custom=m==='design'||m==='test';solo=m==='time'||m==='test';retro=custom||solo||m==='retro';
 $('shortcut').hidden=custom;
 $('trackRow').hidden=retro;$('retroRow').hidden=!retro||custom;
 $('slotRow').hidden=$('edit').hidden=!custom;
 $('levelRow').hidden=solo;
 $('tip').textContent=retro?classicHelp:'綠色加速、藍色冷卻。避開泥地和碎石，斷崖前按強力飛越。';
 $('overlay').className=retro?'home vintage':'home';
 $('resume').hidden=retro||!read('cup');
 $('musicPref').textContent='懷舊配樂　'+(readMusic?'開':'關');
 stats()
}
function refreshGrid(){
 $('cells').innerHTML=Array.from(draft,(v,i)=>'<button type="button" data-cell="'+i+'" data-kind="'+v+'" aria-label="第'+(1+(i>>4))+'道第'+(i%16+1)+'段 '+terrain[v]+'">'+glyph[v]+'</button>').join('');
 $('undo').disabled=!undo.length;
 $('saveState').textContent=draft===saved(slot)?'已同步目前配置':'尚未儲存'
}
function editMap(next){
 if(next===draft)return;
 undo.push(draft);draft=next;refreshGrid()
}
$('cells').onclick=e=>{
 const i=e.target.dataset.cell;
 if(i===undefined)return;
 editMap(draft.slice(0,+i)+$('brush').value+draft.slice(+i+1))
};
$('edit').onclick=()=>{
 draft=saved(slot);undo=[];refreshGrid();
 $('designTitle').textContent='自製賽道 '+(slot+1);
 $('editor').showModal();$('scrollGrid').scrollLeft=0
};
$('fill').onclick=()=>editMap($('brush').value.repeat(64));
$('sample').onclick=()=>editMap(pattern(Number($('retroTrack').value)));
$('undo').onclick=()=>{if(undo.length){draft=undo.pop();refreshGrid()}};
function commitMap(){
 write('design.'+slot,draft);
 if(saved(slot)!==draft){$('saveState').textContent='無法儲存，請檢查瀏覽器空間';return false}
 stats();refreshGrid();return true
}
$('saveMap').onclick=()=>{if(commitMap())$('editor').close()};
$('tryMap').onclick=()=>{if(commitMap()){$('editor').close();$('go').onclick()}};
$('slot').onchange=$('retroTrack').onchange=stats;
$('mode').onchange=chooseMode;
$('shortcut').onclick=()=>{$('mode').value='design';chooseMode();$('edit').onclick()};
readMusic=read('music')!==false;
$('musicPref').onclick=()=>{readMusic=!readMusic;write('music',readMusic);$('musicPref').textContent='懷舊配樂　'+(readMusic?'開':'關')};

const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',z:'gas',x:'boost'};
addEventListener('keydown',e=>{
 const k=map[e.key.toLowerCase()]||map[e.key];
 if(k){e.preventDefault();if(!e.repeat)press(e.code,k)}
});
addEventListener('keyup',e=>release(e.code));
for(const b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{
  e.preventDefault();b.setPointerCapture(e.pointerId);
  press(e.pointerId,b.dataset.k);b.classList.add('active')
 };
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>release(e.pointerId);
}
addEventListener('blur',()=>{clearInput();if(run)$('pause').click()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&run)$('pause').click()});reset();home();applyPad();requestAnimationFrame(frame);