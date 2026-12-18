'use strict';
const $=id=>document.getElementById(id),c=$('c'),g=c.getContext('2d'),keys=new Set(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finish=4200;
const ramps=Array.from({length:15},(_,i)=>({x:280+i*250,w:110+(i%3)*20,h:24+(i%4)*9,l:i%4}));let riders,run=false,time=0,last=0,acc=0,laneWait=0,done=false;

ramps.push({x:456,l:0,w:85,h:16},{x:1500,l:0,w:90,h:19},{x:2520,l:0,w:85,h:18});
const mud=[ [570,2],[870,0],[1130,1],[1590,3],[1860,2],[2150,0],[2460,1],[2870,3],[3180,2],[3470,0],[3830,1] ];
let count,ctx,motor,volume,sound=true;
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
function tone(hz,duration=.1){
 if(!ctx||!sound)return;
 const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime;
 o.frequency.value=hz;v.gain.value=.08;v.gain.exponentialRampToValueAtTime(.001,t+duration);
 o.connect(v).connect(ctx.destination);o.start();o.stop(t+duration)
}
$('sound').onclick=()=>{sound=!sound;audio();$('sound').textContent=sound?'聲開':'聲關';tone(660)};
function decide(p,i){
 const ahead=riders.find(q=>q!==p&&q.l===p.l&&q.x>=p.x&&q.x-p.x<95&&q.v<p.v);
 const hazard=l=>mud.some(([x,row])=>row===l&&x-p.x<195&&x+112>p.x);
 if(!ahead&&!hazard(p.l))return;
 for(const d of i===2?[1,-1]:[-1,1]){
  const l=p.l+d;
  if(l<0||l>3||hazard(l)||riders.some(q=>q.l===l&&Math.abs(q.x-p.x)<65))continue;
  if(ramps.some(r=>(r.l===l||r.l===p.l)&&p.x+50>=r.x&&p.x<r.x+r.w))continue;
  p.l=l;p.wait=.95;break
 }
}
function reset(){count=360;riders=Array.from({length:4},(_,i)=>({x:0,v:0,l:i,row:i,wait:0,air:false,spin:0,flash:0,z:0,vz:0,a:0,heat:0,crash:0,hot:false,finish:0,color:['#f34c45','#ffcb46','#37b8ef','#a97af4'][i]}));time=0;laneWait=0;done=false;clearInput()}
function ground(x,l){let h=0;for(const r of ramps){if(r.l!==l)continue;let u=(x-r.x)/r.w;if(u>=0&&u<=1)h=Math.max(h,r.h*Math.sin(Math.PI*u))}return h}

let queued=0,ttl=0;
const held=new Map();
function clearInput(){
 held.clear();keys.clear();queued=ttl=0;
 document.querySelectorAll('.active').forEach(b=>b.classList.remove('active'));
}
function press(id,k){
 if(!run||held.has(id))return;
 held.set(id,k);keys.add(k);
 if(k==='up'||k==='down'){queued=k==='up'?-1:1;ttl=.24}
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
  p.flash-=dt;
  if(p.crash>0){p.crash=Math.max(0,p.crash-dt);p.heat=Math.max(0,p.heat-17*dt);continue}
  if(!i&&!p.air&&laneWait<=0){
   const d=ttl>0?queued:Number(keys.has('down'))-Number(keys.has('up'));
   const next=clamp(p.l+d,0,3);
   if(next!==p.l&&!ramps.some(r=>(r.l===next||r.l===p.l)&&p.x+48>=r.x&&p.x<=r.x+r.w)){
    p.l=next;ttl=0;laneWait=.31;
   }
  }
  p.wait-=dt;
  if(i&&!p.air&&p.wait<=0)decide(p,i);
  p.row+=clamp(p.l-p.row,-6*dt,6*dt);
  const boost=i?Math.sin(time*.7+i)>.5:keys.has('boost');
  const gas=i||keys.has('gas')||boost;
  p.heat=clamp(p.heat+(boost&&!p.hot?24:-17)*dt,0,100);
  if(p.heat>=100)p.hot=true;
  if(p.heat<35)p.hot=false;
  const limit=(p.hot?65:boost?260:190)*(i ? .86+i*.045:1);
  if(!p.air){
   p.dirty=mud.some(([x,l])=>l===p.l&&p.x>=x&&p.x<x+112);
   const target=gas?(p.dirty?limit*.54:limit):0;
   p.v+=clamp(target-p.v,-(p.dirty?320:p.hot?180:gas?64:100)*dt,(boost?155:130)*dt);
  }
  const nx=p.x+p.v*dt,h=ground(nx,p.l);
  const slope=Math.atan((ground(nx+2,p.l)-ground(nx-2,p.l))/4);
  const lean=i?0:Number(keys.has('right'))-Number(keys.has('left'));
  if(!p.air){
   p.z=h;p.a+=(-slope-p.a+lean*.13)*.22;
   const lip=ramps.find(r=>r.l===p.l&&p.x<r.x+r.w*.42&&nx>=r.x+r.w*.42);
   if(lip&&p.v>125){
    p.air=true;p.vz=18+.28*p.v+.65*lip.h;p.spin=0;
   }
  }else{
   p.vz-=390*dt;p.z+=p.vz*dt;
   p.spin+=(lean*2.6-p.spin)*.11;
   p.a=clamp(p.a+(p.spin-(lean?0:p.a*1.8))*dt,-1.5,1.5);
   if(p.z<=h){
    const error=Math.abs(p.a+slope);if(!i)tone(error>.82?58:125,.18);
    if(error>.82){p.crash=1.1;p.v=0}
    else if(error>.38)p.v*=.78;
    else if(error<.16){p.flash=.55;p.v=Math.min(260,p.v+12)}
    p.air=false;p.z=h;p.vz=0;p.a=-slope;
   }
  }
  if(nx>=finish)p.finish=time-(nx-finish)/p.v;
  p.x=Math.min(nx,finish);
 }
 if(riders[0].finish){
  done=true;run=false;tone(1046,.5);
  show('抵達終點','時間 '+riders[0].finish.toFixed(2)+' 秒 · 排名 '+rank()+'/4','再玩一次')
 }
}
function rank(){return 1+riders.slice(1).filter(p=>p.finish?(!riders[0].finish||p.finish<riders[0].finish):p.x>riders[0].x).length}
function bike(p,x,y){g.save();g.translate(x,y);g.rotate(p.a+(p.crash>0?1.1:0));for(let dx of [-17,17]){g.fillStyle='#17202a';g.beginPath();g.arc(dx,0,10,0,Math.PI*2);g.fill();g.strokeStyle='#c4d1db';g.lineWidth=2;g.stroke();g.beginPath();g.arc(dx,0,5,0,Math.PI*2);g.stroke();
 for(let j=0;j<3;j++){let a=p.x/10+j*Math.PI/3;
 g.beginPath();g.moveTo(dx-8*Math.cos(a),-8*Math.sin(a));g.lineTo(dx+8*Math.cos(a),8*Math.sin(a));g.lineWidth=1;g.stroke()}}g.strokeStyle='#e0e6ed';g.lineWidth=4;g.beginPath();g.moveTo(-17,0);g.lineTo(-6,-15);g.lineTo(17,0);g.lineTo(8,-20);g.stroke();g.fillStyle=p.color;g.fillRect(-12,-18,23,7);
 const tuck=Math.round(p.air?5:p.v/65),lift=p.air?4:0;
 g.fillStyle='#182538';g.fillRect(-16,-20,19,4);g.fillRect(-6,-12,12,9);
 g.fillStyle='#ffd17b';g.fillRect(-4,-10,8,3);
 g.fillStyle=p.color;g.fillRect(-25,-16,15,4);g.fillRect(12,-15,15,4);
 g.lineWidth=7;g.strokeStyle=p.color;g.beginPath();g.moveTo(-8,-19-lift);g.lineTo(tuck,-32-lift);g.lineTo(12,-22);g.stroke();
 g.fillStyle='#fff';g.fillRect(-6,-28-lift,8,4);
 g.save();g.translate(tuck,-40-lift);
 g.fillRect(-8,-5,16,11);g.fillRect(-5,-8,10,16);
 g.fillStyle=p.color;g.fillRect(-7,-6,19,3);
 g.fillStyle='#142334';g.fillRect(0,-3,9,6);g.fillStyle='#87ecff';g.fillRect(2,-2,6,2);g.restore();
 g.strokeStyle='#24394c';g.lineWidth=5;g.beginPath();g.moveTo(-8,-19-lift);g.lineTo(3,-12);g.lineTo(-4,-4);g.stroke();g.restore()}
function draw(){let cam=Math.max(-75,riders[0].x-180);let sky=g.createLinearGradient(0,0,0,200);sky.addColorStop(0,'#438cc3');sky.addColorStop(1,'#bfe6ed');g.fillStyle=sky;g.fillRect(0,0,960,420);g.fillStyle='#ffe5a0';g.beginPath();g.arc(790,55,28,0,7);g.fill();for(let layer=0;layer<2;layer++){g.fillStyle=layer?'#668c70':'#93b4b3';g.beginPath();g.moveTo(0,200);for(let x=0;x<=980;x+=20)g.lineTo(x,120+layer*28+Math.sin((x+cam*(.12+layer*.12))/85)*35+Math.sin((x+cam*.1)/33)*9);g.lineTo(960,220);g.lineTo(0,220);g.fill()}for(let j=0;j<19;j++){
 const x=j*56-cam%56;
 g.fillStyle='#293d4b';g.fillRect(x,166,54,24);
 g.fillStyle=(j+Math.floor(cam/56))%2?'#fff0cd':'#ed633b';g.fillRect(x,168,54,5);
 g.font='bold 13px system-ui';g.fillText('❯ ❯ ❯',x+8,186)
 }
 for(let l=0;l<4;l++){let y=190+l*55;g.fillStyle=l%2?'#b8804d':'#c28e58';g.fillRect(0,y,960,55);g.strokeStyle='#e6bf87';g.setLineDash([16,12]);g.beginPath();g.moveTo(0,y+54);g.lineTo(960,y+54);g.stroke();g.setLineDash([]);g.fillStyle='#91603a';g.beginPath();g.moveTo(0,y+38);for(let x=0;x<=960;x+=4)g.lineTo(x,y+38-ground(x+cam,l));g.lineTo(960,y+54);g.lineTo(0,y+54);g.fill();
 for(let j=0;j<65;j++){
  g.fillStyle=j%2?'#60392055':'#ffdda655';
  g.fillRect((j*113+43*l-cam%1100+1100)%1100-40,y+5+(j*17%42),4+j%10,2);
 }
 g.strokeStyle='#ffd58c';g.lineWidth=3;g.beginPath();
 for(let x=0;x<=960;x+=3)g.lineTo(x,y+38-ground(x+cam,l));g.stroke();
 }
 for(const [pos,l] of mud){
  const x=pos-cam,y=190+l*55;
  if(x<-120||x>960)continue;
  g.fillStyle='#55332c';g.fillRect(x,y+14,112,30);
  for(let j=0;j<13;j++){
   g.fillStyle=j%2?'#845139':'#b47748';g.fillRect(x+j*8,y+16+j*7%23,14,3)
  }
  g.fillStyle='#ffe55c';g.font='bold 16px system-ui';g.fillText('⚠',x-18,y+30)
 }
 let fx=finish-cam;
 if(fx>=0&&fx<960)for(let j=0;j<32;j++){
  g.fillStyle=j%2?'white':'#192636';g.fillRect(fx+(j%2)*7,190+j*7,7,7);
  g.fillStyle=j%2?'#192636':'white';g.fillRect(fx+(1-j%2)*7,190+j*7,7,7)
 }
 for(let p of riders.slice().reverse()){
 let y=190+p.row*55;let x=p.x-cam;if(x>-50&&x<1010){g.fillStyle='#0003';g.beginPath();g.ellipse(x,y+40-ground(p.x,p.l),20,4,0,0,7);g.fill();
 if(!p.air&&p.v>80)for(let j=0;j<6;j++){
  const t=(time*3+j/6)%1;g.fillStyle='rgba(255,215,151,'+(1-t)*.8+')';
  g.fillRect(x-22-t*48,y+33-p.z-12*Math.sin(t*3),4+t*6,3)
 }
 bike(p,x,y+28-p.z);
 if(p===riders[0]){
  g.fillStyle='#ffdf56';g.beginPath();g.moveTo(x-8,y-38-p.z);g.lineTo(x+8,y-38-p.z);g.lineTo(x,y-29-p.z);g.fill()
 }
 }}
 g.fillStyle='#142235';g.fillRect(0,0,960,26);g.fillStyle='#fff';g.font='15px system-ui';g.fillText('距離 '+Math.min(100,Math.floor(riders[0].x/finish*100))+'%    排名 '+rank()+'/4    '+time.toFixed(1)+'s',12,18);g.fillStyle='#526070';g.fillRect(690,8,180,10);g.fillStyle=riders[0].hot?'#f44':'#f4b84a';g.fillRect(690,8,1.8*riders[0].heat,10);g.fillStyle='#fff';g.fillText('溫度',880,18);if(run&&(count||time<.65)){
 g.fillStyle='#112030eb';g.fillRect(410,48,140,68);g.fillStyle=count?'#ffda66':'#65ffc7';
 g.font='900 48px system-ui';g.textAlign='center';g.fillText(count?Math.ceil(count/120):'GO!',480,100);g.textAlign='left'
 }
 $('hud').textContent=riders[0].dirty?'泥濘':riders[0].hot?'引擎過熱！':riders[0].crash>0?'摔車！':riders[0].flash>0?'漂亮落地':riders[0].air?'空中':''}
function frame(t){let dt=Math.min(.1,(t-last)/1000||0);last=t;if(run){acc+=dt;while(acc>=1/120&&run){step(1/120);acc-=1/120}}else acc=0;
 if(volume){
  volume.gain.setTargetAtTime(run&&sound&&!count&&!riders[0].crash ? .044:0,ctx.currentTime,.045);
  motor.frequency.setTargetAtTime(56+riders[0].v*.47,ctx.currentTime,.05)
 }
 draw();requestAnimationFrame(frame)}
function show(h,d,b){$('reset').style.display=h==='暫停'?'inline-block':'none';$('heading').textContent=h;$('desc').textContent=d;$('go').textContent=b;$('overlay').hidden=false;clearInput()}
function start(){audio();if(done)reset();$('overlay').hidden=true;run=true}
$('go').onclick=start;$('reset').onclick=()=>{reset();start()};$('pause').onclick=()=>{if(run){run=false;show('暫停','比賽進度保留','繼續比賽')}};$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{})};const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',z:'gas',x:'boost'};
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
document.addEventListener('visibilitychange',()=>{if(document.hidden&&run)$('pause').click()});reset();requestAnimationFrame(frame);