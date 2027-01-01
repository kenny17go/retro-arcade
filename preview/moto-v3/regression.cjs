const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
function load(game,tests){
 const elems=new Map(),storage=new Map(), values={mode:'retro',level:'1',retroTrack:'0',track:'0',slot:'0'};
 function el(id){if(!elems.has(id))elems.set(id,{value:values[id]||'',selectedIndex:0,hidden:false,dataset:{},style:{},classList:{remove(){},add(){}},getContext(){return {setTransform(){}}},clientWidth:0,clientHeight:0,addEventListener(){},showModal(){},append(){},close(){},querySelector(){return el('button')}});return elems.get(id);}
 const document={getElementById:el,querySelectorAll:()=>[],querySelector:()=>el('button'),addEventListener(){},documentElement:{},createElement:()=>el('new')};
 const env={document,window:{devicePixelRatio:1},navigator:{},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))},addEventListener(){},requestAnimationFrame(){},setTimeout(){},console,assert,innerWidth:390,innerHeight:844};
 vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'../'+game+'-v3/game.js'),'utf8')+'\n'+tests,env);
}
load('moto',`
retro=true;solo=true;layout=blank;build();reset();count=0;run=true;
press('test','boost');let over=0;
for(let i=0;i<120*5;i++){step(1/120);if(riders[0].hot&&!over)over=time}
assert(Math.abs(over-4.1667)<.02);assert(riders[0].warnHeat);release('test');
let cool=0;while(riders[0].hot&&cool<5){step(1/120);cool+=1/120}assert(cool<3);
reset();count=0;press('lane','down');step(1/120);
assert.equal(riders[0].l,1);assert.equal(terrainLane(riders[0]),0);assert(riders[0].row<.1);
for(let i=0;i<25;i++)step(1/120);assert.equal(terrainLane(riders[0]),1);
for(let i=0;i<1000;i++){clearInput();press('a','gas');press('b','boost');release('a');assert(keys.has('boost'));release('b');assert.equal(keys.size,0)}
localStorage.setItem(legacyPrefix+'design.0',JSON.stringify('2'.repeat(64)));assert.equal(saved(0),'2'.repeat(64));write('design.0','3'.repeat(64));assert.equal(saved(0),'3'.repeat(64));assert.equal(JSON.parse(localStorage.getItem(legacyPrefix+'design.0')),'2'.repeat(64));
let cases=0,completed=0,falls=0;
for(const r of [true,false])for(let n=0;n<5;n++)for(let d=0;d<3;d++){
 retro=r;solo=false;course=n;level=d;layout=pattern(n);cup=false;build();reset();count=0;run=true;press('gas','gas');
 for(let j=0;j<120*150&&run;j++){
  // occasional boost, and avoid upcoming mud/gaps with the existing AI's lane-planning heuristic
  const p=riders[0];if(j%480===0)press('boost','boost');if(j%480===240)release('boost');
  if(j%30===0&&!p.air&&!p.crash){const before=p.l;decide(p,1);if(p.l!==before)laneWait=.26;}
  step(1/120);assert(Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.row>=0&&p.row<=3);
 }cases++;if(done){completed++;assert.equal(splits.length,3);assert(splits[0]<splits[1]&&splits[1]<splits[2]);if(!ghost){assert(loadGhost());ghost=loadGhost();assert(replayPose(0).every(Number.isFinite));assert.equal(replayPose(ghost.time+1),null)}}falls+=riders[0].falls;
}
assert.equal(medal(finish/250),'金牌');assert.equal(medal(finish/100),'完賽');
console.log('Moto: 1000 dual-input sequences; heat, lane, legacy migration; race cases '+cases+', finished '+completed+', falls '+falls);assert.equal(completed,cases);
`);
load('swarm',`
W=300;round=0;diff=1;practice=true;score=0;hp=3;init();
for(let i=0;i<1000;i++){init();inv=100;cd=0;shots=[];press('tap','A');pressed.delete('tap');step(1/90);assert(shots.some(b=>b.v<0));release()}
cd=.13;shots=[];press('tap','A');pressed.delete('tap');for(let i=0;i<15;i++)step(1/90);assert(shots.some(b=>b.v<0));
W=300;round=0;hp=3;init();let a=objects[0];a.entry=0;a.d=.6;a.origin=40;a.target=150;a.base=40;a.x=150;a.y=172;canvas.clientWidth=600;canvas.clientHeight=300;resize();assert.equal(a.origin,80);assert.equal(a.target,300);assert.equal(a.x,300);
let oldX=a.origin+(a.target-a.origin)*Math.sin(a.d*1.57)+24*(W/300)*Math.sin(a.d*6.28);step(1/90);assert(Math.abs(a.x-oldX)<10);
let cases=0,divers=new Set(),paired=0,bosses=[];
for(let stage=0;stage<50;stage++)for(let d=0;d<4;d++){
 round=stage;diff=d;W=300;hp=100;score=0;init();let boss=objects.find(o=>o.boss);if(d===0&&boss)bosses.push(boss.h);
 press('fire','A');for(let j=0;j<90*12&&state==='play';j++){
 if(j%90===0){pressed.delete('move');press('move',j%180?'L':'R')}
 step(1/90);assert(objects.every(o=>Number.isFinite(o.x)&&Number.isFinite(o.y)&&o.x>=-W&&o.x<=2*W));
 assert(shots.every(b=>Number.isFinite(b.x)&&Number.isFinite(b.y)));
 const dives=objects.filter(o=>o.d);dives.forEach(o=>divers.add(o.role));if(dives.length>=2)paired++;
 }cases++;
}
assert.equal(divers.size,4);assert(paired>0);assert.equal(bosses.join(','),'34,54,74,94,114');
for(let i=0;i<5;i++){round=i*10+9;diff=1;init();let boss=objects.find(o=>o.boss);shots=[];fireBoss(boss,1);assert.equal(shots.length,[3,2,4,3,5][i]);assert(shots.every(b=>b.v>0&&Number.isFinite(b.u)));objects=[boss];boss.entry=0;boss.next=t;step(1/90);assert(boss.warn>0);let fired=bossFired;for(let j=0;j<100;j++)step(1/90);assert(bossFired>fired)}
round=4;init();rescue({x,y:y-1,role:'command'});assert(drone);step(1/90);assert(ally>0&&drone===null);shots=[];cd=0;press('fire','A');step(1/90);assert(shots.filter(b=>b.v<0).length>=2);
let life=hp,current=round;startBonus();for(let i=0;i<90*16&&state==='play';i++)step(1/90);assert.equal(hp,life);assert.equal(round,current);assert.equal(bonusIndex,15);assert.equal(state,'end');assert(shots.every(b=>b.v<0));
console.log('Swarm boss telegraphs and five shot patterns; rescue and support fire; bonus 15 targets, life preserved');
console.log('Swarm: 1000 short taps; cooldown buffer; rotation; '+cases+' stage/difficulty simulations; '+divers.size+' roles, '+paired+' multi-dive ticks; boss HP '+bosses.join(','));
`);
