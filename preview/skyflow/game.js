'use strict';
const {W,H,RUNWAYS,TYPES,AIRPORTS,DIFFICULTIES,configureAirport,Game,dist,clamp,forecast,routeFor,previewPath,visibleTrace,labelBox,touchPoint,updateGesture}=Sky,$=id=>document.getElementById(id),c=$('field'),g=c.getContext('2d'),board=$('board'),game=new Game();
const legacyKey='retro.arcade.skyflow.alpha4.release.best', soundKey='retro.arcade.skyflow.alpha4.release.sound';
function read(k,f){try{return localStorage.getItem(k)??f}catch{return f}}function save(k,v){try{localStorage.setItem(k,v)}catch{}}
let airport='bay',difficulty='standard',key=legacyKey;
function bestKey(a,d){return a==='bay'&&d==='standard'?legacyKey:'retro.arcade.skyflow.v3.best.'+a+'.'+d}
let best=Number(read(key,0))||0,muted=read(soundKey,'on')==='off',running=false,started=false,drag=null,risk=new Map(),riskTime=0,last=0,acc=0,lastWarning=0,audio=null,notice='',noticeUntil=0;
$('best').textContent=best;
function unlock(){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{})}catch{}}
function beep(freq,dur=.1,vol=.045,type='sine',end=freq){if(muted||!audio)return;try{const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);v.gain.setValueAtTime(.001,t);v.gain.exponentialRampToValueAtTime(vol,t+.012);v.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(v).connect(audio.destination);o.start(t);o.stop(t+dur+.02)}catch{}}
function soundState(){$('sound').textContent=muted?'音效 關':'音效 開';$('sound').setAttribute('aria-pressed',String(!muted))}
soundState();$('sound').onclick=()=>{muted=!muted;save(soundKey,muted?'off':'on');soundState();unlock()};$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else say('iPhone 可加入主畫面使用全螢幕')}catch{say('此瀏覽器不支援全螢幕')}};function say(s){notice=s;noticeUntil=performance.now()+2400}
function start(){unlock();$('home').hidden=true;$('game').hidden=false;game.reset();traceCache.clear();gatePulse.clear();game.step(1/60);risk=new Map();riskTime=0;lastWarning=-99;running=started=true;drag=null;acc=0;$('overlay').hidden=true;$('pause').disabled=false;$('pause').textContent='暫停';say('拖曳飛機到進場門');resize();stats()}
function pause(){if(!running)return;running=false;drag=null;$('title').textContent='暫停管制';$('description').textContent='航班與遊戲計時已暫停。';$('legend').hidden=true;$('hint').hidden=true;$('play').textContent='重新挑戰';$('resume').hidden=false;$('overlay').hidden=false;$('pause').disabled=true}
function resume(){if(!started||game.ended)return;unlock();running=true;acc=0;$('overlay').hidden=true;$('pause').disabled=false}
function finish(){running=false;drag=null;$('title').textContent='管制結束';$('description').textContent='降落 '+game.score+' 架　｜　最佳 '+best+' 架　｜　'+Math.floor(game.time)+' 秒。兩架航班發生空域碰撞。';$('legend').hidden=true;$('hint').hidden=true;$('play').textContent='再玩一次';$('resume').hidden=true;$('overlay').hidden=false;$('pause').disabled=true;beep(170,.38,.08,'triangle',65)}
$('play').onclick=start;$('resume').onclick=resume;$('pause').onclick=pause;document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});document.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();running?pause():resume()}});
let portrait=false;const traceCache=new Map(),gatePulse=new Map();
function fieldScale(){return Math.max(.001,Math.min(c.clientWidth/(portrait?H:W),c.clientHeight/(portrait?W:H)))}
function px(n){return n/fieldScale()}
function resize(){const r=board.getBoundingClientRect();if(r.width<=0||r.height<=0)return;portrait=r.height>r.width*1.18;const vw=portrait?H:W,vh=portrait?W:H,scale=Math.min(r.width/vw,r.height/vh);c.style.width=Math.floor(vw*scale)+'px';c.style.height=Math.floor(vh*scale)+'px';const d=Math.min(2,devicePixelRatio||1);c.width=Math.max(1,Math.round(vw*scale*d));c.height=Math.max(1,Math.round(vh*scale*d));draw()}
new ResizeObserver(resize).observe(board);
function pos(e){const r=c.getBoundingClientRect();return touchPoint((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,portrait)}
function dragFeedback(d,p,q){const change=updateGesture(d,q,fieldScale(),p.type);
 if(change.acquired){beep(700,.075,.055,'sine',960);gatePulse.set(d.snap,performance.now());say('已吸附 '+RUNWAYS[d.snap].id+' 進場門 · 放手鎖定')}
 else if(change.released)say('已解除吸附，可重新選擇');
 return change;
}
c.onpointerdown=e=>{if(!running||drag||!e.isPrimary)return;const q=pos(e),p=game.planes.filter(p=>p.state==='air').sort((a,b)=>dist(a,q)-dist(b,q))[0];if(!p||dist(p,q)>Math.max(26,px(25)))return;drag={id:p.id,pointer:e.pointerId,pointerType:e.pointerType||'touch',points:[q],tip:q,rawTip:q,snap:-1,blocked:-1,revision:0,moved:false};traceCache.delete('drag');c.setPointerCapture(e.pointerId);e.preventDefault()};
c.onpointermove=e=>{if(!drag||drag.pointer!==e.pointerId)return;const p=game.planes.find(p=>p.id===drag.id&&p.state==='air');if(!p){drag=null;return}const events=e.getCoalescedEvents?.()||[];for(const ev of [...events,e])dragFeedback(drag,p,pos(ev));e.preventDefault()};
c.onpointerup=e=>{if(!drag||drag.pointer!==e.pointerId)return;const d=drag,p=game.planes.find(p=>p.id===d.id&&p.state==='air');if(!p){drag=null;return}dragFeedback(d,p,pos(e));drag=null;traceCache.delete('drag');if(!d.moved)return;if(d.blocked>=0){say('此機型不能使用 '+RUNWAYS[d.blocked].id+' 進場門 · 保留原航線');beep(180,.12);return}
 const lane=d.snap,pts=[...d.points.slice(1),d.tip];if(game.assign(p.id,pts,lane<0?null:lane)){traceCache.delete(p.id);if(lane>=0){gatePulse.set(lane,performance.now());say('已鎖定 '+RUNWAYS[lane].id+' 進場門');beep(960,.16,.055,'sine',1250)}else{say('已更新避讓航線');beep(480,.09,.035,'sine',680)}}
};
c.onpointercancel=c.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId){drag=null;traceCache.delete('drag')}};
function stats(){$('score').textContent=game.score;$('best').textContent=best;$('count').textContent=game.planes.filter(p=>p.state==='air').length;$('pressure').textContent=game.level;$('status').textContent=[...risk.values()].includes(3)?'立即避讓':[...risk.values()].includes(2)?'注意衝突':'';$('msg').textContent=drag?.snap>=0?'已吸附 '+RUNWAYS[drag.snap].id+' 進場門 · 放手鎖定':drag?.blocked>=0?'不相容跑道 · 移至正確進場門':performance.now()<noticeUntil?notice:'繪製航線 · '+RUNWAYS.map(r=>r.id).join(' / ')+' 進場門'}
function line(points,color,width=2,dash=[],cap='round'){if(points.length<2)return;g.beginPath();g.moveTo(points[0].x,points[0].y);for(const p of points.slice(1))g.lineTo(p.x,p.y);g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.lineJoin='round';g.lineCap=cap;g.stroke();g.setLineDash([])}
function rect(x,y,w,h,color,r=0){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function label(str,x,y,color='#eaf5ec',size=13,align='center'){g.save();g.translate(x,y);if(portrait)g.rotate(-Math.PI/2);g.fillStyle=color;g.font='600 '+size+'px system-ui';g.textAlign=align;g.textBaseline='middle';g.fillText(str,0,0);g.restore()}
// Original top-down coastal airfield; geometry deliberately uncluttered.
function map(){g.fillStyle='#244d5a';g.fillRect(0,0,W,H);g.fillStyle='#326b70';g.beginPath();g.moveTo(0,65);g.bezierCurveTo(160,18,208,110,390,72);g.bezierCurveTo(655,18,699,104,1000,40);g.lineTo(1000,620);g.lineTo(0,620);g.closePath();g.fill();g.fillStyle='#547b68';g.beginPath();g.moveTo(45,178);g.quadraticCurveTo(152,112,342,132);g.lineTo(836,133);g.quadraticCurveTo(946,140,953,245);g.lineTo(929,483);g.quadraticCurveTo(909,546,777,553);g.lineTo(172,547);g.quadraticCurveTo(47,524,43,433);g.closePath();g.fill();
 g.strokeStyle='#ffffff09';g.lineWidth=1;for(let x=0;x<W;x+=50){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=0;y<H;y+=50){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
 // apron and terminal
 rect(337,283,325,83,'#758786',9);rect(405,300,190,49,'#b5c2b9',6);rect(421,307,158,10,'#384f59',4);for(let x=358;x<650;x+=56){rect(x,277,18,23,'#b8beb0',3);rect(x,349,18,23,'#b8beb0',3)}line([{x:345,y:249},{x:345,y:282},{x:650,y:282},{x:650,y:395}], '#9aa89c',10);line([{x:345,y:249},{x:345,y:282},{x:650,y:282},{x:650,y:395}], '#d5c78c',1,[4,5]);label('BAY AIRFIELD',500,327,'#34464a',15);label('N ↑',960,30,'#bdd6d6',16);
 if(airport!=='bay'){
  g.fillStyle=airport==='island'?'#23596d':'#425747';g.fillRect(0,0,W,H);
  if(airport==='island'){g.fillStyle='#d1bb83';g.beginPath();g.ellipse(510,315,465,235,-.08,0,Math.PI*2);g.fill();g.fillStyle='#729274';g.beginPath();g.ellipse(510,315,445,215,-.08,0,Math.PI*2);g.fill();rect(420,370,220,75,'#829592',8);rect(455,390,145,34,'#c4cbb8',5);label('CORAL ISLAND',530,405,'#34464a',14)}
  else if(airport==='desert'){g.fillStyle='#c59a62';g.fillRect(0,0,W,H);for(let i=0;i<8;i++){g.fillStyle=i%2?'#d5ad73':'#b88954';g.beginPath();g.ellipse(i*155-30,65+(i%3)*35,110,40,-.3,0,Math.PI*2);g.fill()}rect(115,145,720,360,'#d8bc89',20);rect(340,285,220,75,'#9b8060',6);rect(360,300,180,42,'#ead4ac',4);label('DESERT FIELD',450,321,'#614c37',16);for(let x of [65,910])for(let y of [220,400,530]){rect(x,y,7,30,'#647b4e',3);rect(x-8,y+8,22,6,'#647b4e',3)}}
  else if(airport==='snow'){g.fillStyle='#c5dce2';g.fillRect(0,0,W,H);for(let i=0;i<12;i++){g.fillStyle=i%2?'#a9c3ce':'#e5eff0';g.beginPath();g.moveTo(i*100-80,100);g.lineTo(i*100,15);g.lineTo(i*100+80,100);g.fill()}rect(190,110,670,440,'#a8bfc5',24);rect(90,310,150,75,'#778d9b',5);rect(100,320,130,50,'#e7eff0',4);label('SNOW FIELD',165,345,'#415767',14);for(let x of [55,935])for(let y of [170,290,410,530]){g.fillStyle='#527c78';g.beginPath();g.moveTo(x,y-24);g.lineTo(x-15,y+12);g.lineTo(x+15,y+12);g.fill()}}
  else if(airport==='carrier'){g.fillStyle='#254c69';g.fillRect(0,0,W,H);for(let y=25;y<H;y+=55)for(let x=20;x<W;x+=95)line([{x,y},{x:x+34,y:y+3}],'#8cc9d344',3);g.fillStyle='#a2b7b9';g.beginPath();g.moveTo(90,300);g.lineTo(190,145);g.lineTo(855,145);g.lineTo(925,245);g.lineTo(890,475);g.lineTo(175,475);g.closePath();g.fill();rect(180,160,690,295,'#687d83',8);rect(485,155,110,38,'#c2c7bd',4);rect(510,150,32,25,'#394d59',3);label('CARRIER DECK',500,310,'#e0e6dc',17);for(let x=200;x<850;x+=40){rect(x,165,20,3,'#e8cf83');rect(x,448,20,3,'#e8cf83')}}
  else if(airport==='beach'){g.fillStyle='#286b82';g.fillRect(0,0,W,H);rect(0,0,1000,400,'#e1c38a',0);rect(0,0,1000,285,'#789b68',0);for(let x=35;x<1000;x+=90){rect(x,285,18,9,'#f4dfa8');rect(x+12,295,25,5,'#f4dfa8');}rect(390,250,220,82,'#a87551',5);rect(405,260,190,58,'#f5d9a0',4);label('BEACH RESORT',500,288,'#5b4738',16);for(let x of [65,230,765,940]){rect(x,65,8,38,'#80593b');for(let j=-1;j<=1;j++){line([{x:x+4,y:66},{x:x+4+j*24,y:49+Math.abs(j)*8}],'#386b49',10,[],'square')}}for(let y=440;y<620;y+=36)for(let x=20;x<1000;x+=80)line([{x,y},{x:x+28,y}], '#8acbd255',3);}
  else{for(let i=0;i<7;i++){g.fillStyle=i%2?'#56694e':'#485e49';g.beginPath();g.moveTo(i*180-130,0);g.lineTo(i*180+100,0);g.lineTo(i*180+260,H);g.lineTo(i*180+90,H);g.fill()}rect(316,95,480,420,'#71816b',20);rect(420,298,195,54,'#a4ada1',8);label('RIDGE AIRFIELD',518,324,'#34464a',14)}
  label('N ↑',960,30,'#bdd6d6',16)
 }
 for(const r of RUNWAYS){
  if(r.helipad){rect(r.entry.x-32,r.entry.y-32,64,64,'#263d47',9);g.strokeStyle=r.color;g.lineWidth=2;g.beginPath();g.arc(r.entry.x,r.entry.y,25,0,Math.PI*2);g.stroke();label(r.id,r.entry.x,r.entry.y,r.color,23);continue}
  g.save();g.translate(r.entry.x,r.entry.y);g.rotate(r.heading);const len=dist(r.entry,r.end);rect(-10,-24,len+20,48,r.water?'#397f98':'#263d47',4);line([{x:2,y:0},{x:len-2,y:0}],'#ccd5d1',2,[15,10]);for(let x of [8,len-8])for(let j=-3;j<=3;j++)rect(x-2,j*5-1,4,3,'#edf2e6');g.restore();g.strokeStyle=r.color;g.lineWidth=2;g.beginPath();g.arc(r.entry.x,r.entry.y,28,0,Math.PI*2);g.stroke();g.fillStyle=r.color+'22';g.fill();label(r.id,r.entry.x,r.entry.y,r.color,22);
 }
}
// Place labels in screen space, clamp to the canvas and avoid other labels.
const labelBoxes=[];
function safeLabel(str,x,y,color,size,offsets){
 const sx=portrait?H-y:x,sy=portrait?x:y;
 g.save();g.font='600 '+size+'px system-ui';const w=g.measureText(str).width,h=size*1.25;g.restore();
 const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 const candidates=offsets.map(([dx,dy])=>labelBox(sx+dx,sy+dy,w,h,portrait,px(3)));
 const cost=b=>labelBoxes.reduce((sum,a)=>sum+overlap(a,b),0);
 const b=candidates.find(b=>cost(b)===0)||candidates.sort((a,b)=>cost(a)-cost(b))[0];
 labelBoxes.push(b);label(str,portrait?b.y:b.x,portrait?H-b.x:b.y,color,size);
}
function plane(p){const level=risk.get(p.id)||0;g.save();g.translate(p.x,p.y);if(p.state==='air'){g.strokeStyle=level===3?'#ff6b63':level===2?'#ffb759':level===1?'#f6e391':p.type.color+'88';g.lineWidth=level?3:1;g.beginPath();g.arc(0,0,level?25+Math.sin(performance.now()/90)*3:19,0,Math.PI*2);g.stroke()}g.rotate(p.a);g.fillStyle=p.type.color;g.strokeStyle='#122c38';g.lineWidth=1.5;g.beginPath();if(p.type.name==='HELI'){g.ellipse(2,0,12,7,0,0,Math.PI*2);g.moveTo(-7,-2);g.lineTo(-20,-2);g.lineTo(-20,2);g.lineTo(-7,2);g.fill();g.stroke();g.save();g.rotate(performance.now()/55);line([{x:-20,y:0},{x:20,y:0}], '#e5ffdb',2.7);line([{x:0,y:-20},{x:0,y:20}],'#e5ffdb',2.7);g.restore();g.beginPath();g.ellipse(4,0,6,4,0,0,Math.PI*2);g.fillStyle='#43877b'}else if(p.type.name==='CARGO'){g.moveTo(22,0);g.quadraticCurveTo(20,-7,7,-7);g.lineTo(-3,-21);g.lineTo(-10,-21);g.lineTo(-7,-7);g.lineTo(-19,-6);g.lineTo(-24,-12);g.lineTo(-27,-12);g.lineTo(-24,0);g.lineTo(-27,12);g.lineTo(-24,12);g.lineTo(-19,6);g.lineTo(-7,7);g.lineTo(-10,21);g.lineTo(-3,21);g.lineTo(7,7);g.quadraticCurveTo(20,7,22,0)}else if(p.type.name==='LIGHT'){g.moveTo(13,0);g.lineTo(5,-3);g.lineTo(0,-11);g.lineTo(-4,-11);g.lineTo(-4,-3);g.lineTo(-13,-6);g.lineTo(-11,0);g.lineTo(-13,6);g.lineTo(-4,3);g.lineTo(-4,11);g.lineTo(0,11);g.lineTo(5,3)}else if(p.type.name==='NAVY'){g.moveTo(22,0);g.lineTo(4,-5);g.lineTo(-11,-18);g.lineTo(-7,-5);g.lineTo(-19,-9);g.lineTo(-16,0);g.lineTo(-19,9);g.lineTo(-7,5);g.lineTo(-11,18);g.lineTo(4,5)}else if(p.type.name==='FLOAT'){rect(-13,-10,29,5,'#e6f8ff',2);rect(-13,5,29,5,'#e6f8ff',2);g.beginPath();g.moveTo(17,0);g.lineTo(6,-4);g.lineTo(0,-15);g.lineTo(-5,-15);g.lineTo(-5,-4);g.lineTo(-17,-6);g.lineTo(-14,0);g.lineTo(-17,6);g.lineTo(-5,4);g.lineTo(-5,15);g.lineTo(0,15);g.lineTo(6,4)}else if(p.type.name==='PROP'){g.moveTo(16,0);g.lineTo(7,-4);g.lineTo(2,-14);g.lineTo(-3,-14);g.lineTo(-3,-4);g.lineTo(-11,-3);g.lineTo(-15,-8);g.lineTo(-17,-8);g.lineTo(-15,0);g.lineTo(-17,8);g.lineTo(-15,8);g.lineTo(-11,3);g.lineTo(-3,4);g.lineTo(-3,14);g.lineTo(2,14);g.lineTo(7,4)}else{g.moveTo(18,0);g.quadraticCurveTo(13,-4,5,-4);g.lineTo(-3,-17);g.lineTo(-8,-17);g.lineTo(-4,-4);g.lineTo(-12,-3);g.lineTo(-17,-9);g.lineTo(-19,-9);g.lineTo(-16,0);g.lineTo(-19,9);g.lineTo(-17,9);g.lineTo(-12,3);g.lineTo(-4,4);g.lineTo(-8,17);g.lineTo(-3,17);g.lineTo(5,4);g.quadraticCurveTo(13,4,18,0)}g.closePath();g.fill();g.stroke();g.restore();if(p.state==='air'){const assigned=p.lane!==null&&p.lane>=0&&drag?.id!==p.id; if(assigned){g.save();g.strokeStyle=p.type.color;g.lineWidth=px(2.1);g.beginPath();g.arc(p.x,p.y,Math.max(21,px(13)),.18,Math.PI*2-.18);g.stroke();g.restore()}const off=Math.max(30,px(19)),size=Math.max(12,px(10));safeLabel(p.type.name+' '+p.id+(assigned?' · '+RUNWAYS[p.lane].id+' ✓':''),p.x,p.y,p.type.color,size,[[0,off],[0,-off],[off*1.7,0],[-off*1.7,0],[off,off],[-off,off]])}}
function trace(p,route,lane,key,revision=0){const t=performance.now(),old=traceCache.get(key);if(old&&old.route===route&&old.revision===revision&&t-old.t<125)return old.path;const path=previewPath(p,route,lane);traceCache.set(key,{route,revision,t,path});return path}
function gateFeedback(){
 const selected=drag&&game.planes.find(p=>p.id===drag.id&&p.state==='air'),now=performance.now();
 RUNWAYS.forEach((r,i)=>{
  const count=game.planes.filter(p=>p.state==='air'&&p.lane===i&&p.id!==drag?.id).length;
  const snap=drag?.snap===i,blocked=drag?.blocked===i,eligible=selected?.type.runways.includes(i);
  const pulse=now-(gatePulse.get(i)??-99999),active=snap||count>0||pulse<850;
  const tone=blocked?'#ff7771':selected&&eligible?selected.type.color:r.color;
  if(selected&&(eligible||blocked)){g.save();g.strokeStyle=tone;g.fillStyle=tone+'20';g.lineWidth=px(1.5);g.setLineDash([px(4),px(5)]);g.beginPath();g.arc(r.entry.x,r.entry.y,px(selected&&drag.pointerType==='mouse'?38:43),0,Math.PI*2);g.fill();g.stroke();g.restore()}
  if(active||blocked){g.save();g.fillStyle=tone+'35';g.strokeStyle=tone;g.lineWidth=px(snap?3:2);g.beginPath();g.arc(r.entry.x,r.entry.y,Math.max(28,px(17)),0,Math.PI*2);g.fill();g.stroke();
   if(pulse<850){g.globalAlpha=Math.max(0,1-pulse/850);g.lineWidth=px(2);g.beginPath();g.arc(r.entry.x,r.entry.y,Math.max(28,px(17))+px(19)*pulse/850,0,Math.PI*2);g.stroke()}
   g.restore()}
  const radius=selected&&(eligible||blocked)?px(drag.pointerType==='mouse'?38:43):Math.max(28,px(17));
  const off=Math.max(42,radius+px(10));
  safeLabel(snap?'吸附':blocked?'不相容':count?'鎖定 '+count:game.runway[i]>0?'使用中':'進場 '+r.id,r.entry.x,r.entry.y,tone,Math.max(14,px(11)),[[0,-off],[0,off],[off,0],[-off,0]]);
 });
}
function routeLine(p,path,lane,color,draft){
 const connected=lane>=0&&lane!==null,points=visibleTrace(p,path);
 if(points.length<2)return;
 // A single stroke; no ghost landing trace, runway extension or endpoint branch.
 line(points,color,px(draft?3.2:2.6),draft&&!connected?[px(5),px(4)]:[],connected?'butt':'round');
}
function draw(){if(!c.width)return;
 if(portrait)g.setTransform(0,c.height/W,-c.width/H,0,c.width,0);else g.setTransform(c.width/W,0,0,c.height/H,0,0);
 labelBoxes.length=0;map();gateFeedback();
 for(const p of game.planes)if(p.state==='air'&&p.route.length&&drag?.id!==p.id){const path=trace(p,p.route,p.lane,p.id);routeLine(p,path,p.lane,p.type.color,false)}
 if(drag){const p=game.planes.find(p=>p.id===drag.id&&p.state==='air');if(p){const lane=drag.snap,valid=lane>=0,pts=[...drag.points.slice(1),drag.tip],plan=routeFor(p,pts,valid?lane:null);if(plan){const t=performance.now(),old=traceCache.get('drag');let path;if(old&&old.revision===drag.revision&&old.id===p.id&&t-old.t<100)path=old.path;else{path=previewPath(p,plan,valid?lane:null);traceCache.set('drag',{path,t,id:p.id,revision:drag.revision})}routeLine(p,path,valid?lane:null,drag.blocked>=0?'#ff7771':valid?p.type.color:'#f5fff1',true)}}}
 for(const p of game.planes)plane(p);if(game.ended&&game.crash){for(const p of game.planes.filter(p=>game.crash.includes(p.id))){g.strokeStyle='#ff7771';g.lineWidth=4;g.beginPath();g.arc(p.x,p.y,33,0,Math.PI*2);g.stroke()}}}
function loop(t){let dt=Math.min(.1,(t-(last||t))/1000);last=t;if(running){acc+=dt;while(acc>=1/60&&running){game.step(1/60);acc-=1/60;for(const e of game.events.splice(0)){if(e==='landed'){for(const id of traceCache.keys())if(typeof id==='number'&&!game.planes.some(p=>p.id===id))traceCache.delete(id);if(game.score>best){best=game.score;save(key,best)}beep(540,.15,.045,'sine',880);say('安全降落 +1')}else if(e==='spawn')beep(330,.07,.015);else if(e==='goaround'){beep(240,.2,.04,'triangle');say('跑道使用中，請重新安排進場')}else if(e==='crash')finish()}}
 if(game.time-riskTime>.18){risk=forecast(game.planes,4,game.runway);riskTime=game.time}if([...risk.values()].some(v=>v>=2)&&game.time-lastWarning>1.2){beep(690,.13,.04,'triangle',460);lastWarning=game.time}stats()}if(!$('game').hidden)draw();requestAnimationFrame(loop)}
function refreshHome(){airport=$('airport').value;difficulty=$('difficulty').value;key=bestKey(airport,difficulty);best=Number(read(key,0))||0;$('high').textContent='BEST '+best;$('gameAirport').textContent=AIRPORTS[airport].name;$('airportInfo').textContent=airport==='bay'?'雙平行跑道、獨立 H 停機坪；經典配置。':airport==='island'?'所有固定翼共用 A 跑道；注意進場排隊。':airport==='desert'?'長跑道 A、短跑道 B；大型貨機只使用 A。':airport==='snow'?'交叉跑道 A / B；輕型飛機使用 B。':airport==='carrier'?'航母甲板 A / C、H 停機坪；高速艦載機專用 C。':airport==='beach'?'單跑道 A、雙停機坪 H1/H2、水上跑道 W。':'斜向雙跑道、分離 H 停機坪；留意交錯航線。';save('retro.arcade.skyflow.airport',airport);save('retro.arcade.skyflow.difficulty',difficulty)}
function returnHome(e){e?.preventDefault();running=started=false;drag=null;$('game').hidden=true;$('home').hidden=false;refreshHome()}
$('airport').value=AIRPORTS[read('retro.arcade.skyflow.airport','bay')]?read('retro.arcade.skyflow.airport','bay'):'bay';
$('difficulty').value=DIFFICULTIES[read('retro.arcade.skyflow.difficulty','standard')]?read('retro.arcade.skyflow.difficulty','standard'):'standard';
$('airport').onchange=$('difficulty').onchange=refreshHome;
$('go').onclick=()=>{refreshHome();configureAirport(airport);game.difficulty=difficulty;start()};$('homeback').onclick=$('panelHome').onclick=returnHome;
function dialog(title,html){$('dialogTitle').textContent=title;$('dialogBody').innerHTML=html;$('homeDialog').showModal()}
$('closeDialog').onclick=()=>$('homeDialog').close();
$('help').onclick=()=>dialog('遊戲說明','<p>從機身拖曳航線，靠近相容的 相容跑道或停機坪即吸附，放手鎖定。重新拖曳可以改道。每架安全降落 +1；發生碰撞即結束。交通逐漸增加。</p><p>黃色噴射客機速度快，藍色區域客機可使用多條跑道，粉色螺旋槳速度慢，綠色直升機只使用 H 停機坪。海濱機場另有淺藍色水上飛機 FLOAT，僅可使用 W 水上跑道；直升機可使用 H1/H2。航母另有橘色高速艦載機 NAVY，只能使用 C 跑道。沙漠新增紫色大型貨機 CARGO，雪國新增黃色輕型飛機 LIGHT。各機場配置不同，以進場門高亮及吸附提示為準。</p>');
$('settings').onclick=()=>{dialog('設定','<label><input type="checkbox" id="soundSetting" '+(muted?'':'checked')+'>啟用遊戲音效</label><p>最高紀錄及設定儲存在目前裝置，不需登入。</p>');$('soundSetting').onchange=e=>{muted=!e.target.checked;save(soundKey,muted?'off':'on');soundState();unlock()}};
$('records').onclick=()=>dialog('最高紀錄','<table><thead><tr><th>機場</th>'+Object.values(DIFFICULTIES).map(d=>'<th>'+d.name+'</th>').join('')+'</tr></thead><tbody>'+Object.entries(AIRPORTS).map(([a,v])=>'<tr><th>'+v.name+'</th>'+Object.keys(DIFFICULTIES).map(d=>'<td>'+(Number(read(bestKey(a,d),0))||0)+'</td>').join('')+'</tr>').join('')+'</tbody></table>');
$('airports').onclick=()=>dialog('機場介紹','<p>海灣：平行雙跑道 A / B + H。</p><p>珊瑚島：所有固定翼共用單跑道 A + H，需管理排隊。</p><p>山脊：斜向雙跑道 A / B + H，改道角度更具挑戰。</p><p>海濱度假：A 固定翼跑道、H1/H2 雙停機坪、W 水上跑道；新增 FLOAT 水上飛機。</p><p>航空母艦：A 固定翼跑道、C 高速艦載機專用跑道、H 停機坪。</p><p>沙漠：長短跑道分流，大型貨機使用 A。</p><p>雪國：交叉跑道，輕型飛機使用 B。</p>');
refreshHome();stats();requestAnimationFrame(loop);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>{const w=r.installing||r.waiting||r.active;const status=()=>{if(w?.state==='activated'){$('offline').textContent='● 可離線遊玩';$('offline').classList.add('ready')}};status();w?.addEventListener('statechange',status)}).catch(()=>{$('offline').textContent='離線資源尚未就緒'});else $('offline').textContent='瀏覽器不支援離線';
