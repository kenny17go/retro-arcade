const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
function engine(file) {const s=fs.readFileSync(require('path').join(__dirname,file),'utf8'); const a=s.slice(s.indexOf('const playerHitbox'),s.indexOf('class pe'));const c={};vm.createContext(c);vm.runInContext('var fe=Object.defineProperty;var he=(t,i,f)=>i in t?fe(t,i,{enumerable:true,configurable:true,writable:true,value:f}):t[i]=f;var g=(t,i,f)=>he(t,typeof i!=="symbol"?i+"":i,f);'+a+';this.Q=Q;',c);return c.Q}
const A=engine('assets/alien-v31-alpha2-r2.js'),B=engine('assets/alien-v31-alpha4.js');const json=x=>JSON.stringify(x);
const input=i=>({x:i%300<230?1:0,y:i%120<12?-1:i%120>112?1:0,jump:i%105<28,fire:true});
function view(q){return JSON.stringify([q.player.x,q.player.y,q.player.vx,q.player.vy,q.player.h,q.player.aim,q.hp,q.score,q.weapon,q.immune,q.cool,q.state,q.shots.map(x=>[x.x,x.y,x.vx,x.vy,x.hostile]),q.enemies.map(x=>[x.x,x.y,x.hp,x.warn,x.cool])])}
for(let d=0;d<4;d++)for(let stage=0;stage<10;stage++){
 let old=new A(d,stage,true),q=new B(d,stage,true);
 assert.equal(q.enemies.length,old.enemies.length);assert.equal(json(q.terrain),json(old.terrain));assert.equal(json(q.hazards),json(old.hazards));assert.equal(q.hp,old.hp);assert.equal(q.enemies.at(-1).hp,old.enemies.at(-1).hp);
 for(let i=0;i<1200;i++){
  old.step(input(i),1/60,480);q.step(input(i),1/60,480);
  if(stage<2)assert.equal(view(q),view(old),`baseline changed d=${d} stage=${stage} frame=${i}`);
  assert(Number.isFinite(q.player.x)&&Number.isFinite(q.player.y));assert(q.shots.every(s=>Number.isFinite(s.x)&&Number.isFinite(s.y)));assert(q.shots.filter(s=>s.hostile).length<=[6,8,11,15][d]);assert(q.hp>0)
 }
 for(const w of ['N','M','S','L','F','R']){const a=new A(d,stage),b=new B(d,stage);a.weapon=b.weapon=w;a.enemies=[];b.enemies=[];a.step({x:1,y:-1,jump:false,fire:true},1/60);b.step({x:1,y:-1,jump:false,fire:true},1/60);assert.equal(view(a),view(b));}
}
console.log('PASS: 40 stage/difficulty engine runs; exact frame parity stage 1-2 (8 runs); all 240 weapon/difficulty/stage tests; terrain, hazards, enemy counts and HP, projectile caps preserved');
// Render smoke test with mocked browser canvas (all ten stage, all boss phases, each enemy sprite).
const src=fs.readFileSync(require('path').join(__dirname,'assets/alien-v31-alpha4.js'),'utf8'),part=src.slice(src.indexOf('function r(t,i,f,l,o)'),src.indexOf('function ce(t){'));
const ops={count:0};const ctx=new Proxy({},{get(target,key){if(key==='fillRect')return (...a)=>{assert(a.every(Number.isFinite),'bad rect');ops.count++};if(key==='drawImage')return (...a)=>{ops.count++};if(key==='measureText')return ()=>({width:20});return ()=>{}},set(){return true}});
const c={document:{createElement:()=>({getContext:()=>ctx})},y:ctx,P:{width:480},b:()=>({}),Z:Array.from({length:10},()=>({ground:'#334455',grass:'#998877'})),X:{N:"#ffffff"},d:null};vm.createContext(c);
vm.runInContext(part+';this.render=Se;',c);for(let stage=0;stage<10;stage++){const q=new B(1,stage);q.enemies.forEach(e=>{e.warn=.3;e.flash=.1;e.muzzle=.1;e.visibleSince=0;e.aimAngle=Math.PI});q.effects=[{x:100,y:100,life:.1,max:.18,kind:'spark'},{x:140,y:100,life:.3,max:.5,kind:'burst'},{x:200,y:100,life:.8,max:1.05,kind:'boss'}];for(let phase=0;phase<3;phase++){q.enemies.at(-1).hp=[45,25,10][phase];q.scroll=2250;q.clock=phase*.5;c.d=q;c.render();}q.scroll=0;c.render();}
console.log('PASS: 40 rendering calls, all 10 backgrounds and boss phases, '+ops.count+' draw ops');
