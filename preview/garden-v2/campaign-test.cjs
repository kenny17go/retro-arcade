const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const context=vm.createContext({console,performance:{now:()=>0},requestAnimationFrame:()=>1,Renderer:{draw(){},dirty:false},Sound:new Proxy({},{get:()=>()=>{}}),localStorage:{getItem:()=>null,setItem(){}},document:{getElementById:()=>null},setTimeout,clearTimeout});
for(const f of ['config','entities','game'])vm.runInContext(fs.readFileSync(__dirname+'/js/'+f+'.js','utf8'),context);
const count=Number(process.argv[2]||3);
const selected=process.argv[3]?.split(',').map(Number)||[];
const report=vm.runInContext(`
const check=(v,msg)=>{if(!v)throw Error(msg)};
const signatures=new Set();
for(const lv of LEVELS.filter(l=>!l.endless)){
  check(lv.waves.length>2,lv.id+' waves');
  const sig=JSON.stringify(lv.waves.map(w=>w.spawns));check(!signatures.has(sig),'duplicate '+lv.id);signatures.add(sig);
  lv.waves.forEach((w,i)=>{check(i===0||w.at>lv.waves[i-1].at,'time');w.spawns.forEach(z=>check(ZOMBIES[z.id]&&lv.activeRows.includes(z.row),'bad enemy/lane '+lv.id))});
  lv.blocked.forEach(([c,r])=>check(c>=0&&c<CFG.COLS&&r>=0&&r<CFG.ROWS,'out of bounds terrain '+lv.id));
  lv.activeRows.forEach(r=>check(lv.blocked.filter(x=>x[1]===r).length<6,'no planting space'));
}
let g=new Game();g.startLevel(29);g.sun=999;check(g.plantStatus('sunflower',2,1)==='invalid','rock status');check(g.tryPlant(2,1,'sunflower')===false,'rock plant');
g.startLevel(0);check(g.tryPlant(0,4,'sunflower')===false,'inactive lane');
let z=g.spawnEnemy('newspaper',1);const v=z.speed;z.damage(z.maxHp*.6);check(z.speed===v*2.6&&z.enraged,'enrage');z.damage(1);check(z.speed===v*2.6,'only once');
g.startLevel(14);z=g.spawnEnemy('dancer',2,0,800);z.update(.05,g);check(g.zombies.length===3,'dancer summon');z.update(.05,g);check(g.zombies.length===3,'bounded summon');
g.startLevel(10);g.updateSkySun(999999);check(g.suns.length===0,'no sky');
g.startLevel(50);g.updateWaves(999999);check(g.zombies.length>0,'endless');
const results=[], difficulties=['easy','normal','hard','expert'];
function run(i,diff,seed,alt=false){
  let seedState=seed>>>0;Math.random=()=>{seedState=(Math.imul(seedState,1664525)+1013904223)>>>0;return seedState/4294967296;};
  const game=new Game();game.difficulty=diff;game.startLevel(i);game.autoCollect=true;
  const lv=game.level, rows=lv.activeRows;
  function place(id,r,cols){if(!lv.plants.includes(id))return false;for(const c of cols)if(game.plantStatus(id,c,r)==='ready')return game.tryPlant(c,r,id);return false;}
  for(let step=0;step<11000&&game.state===STATE.PLAYING;step++){
    if(step%10===0){
      const active=game.zombies.filter(z=>!z.dead);
      const next=lv.waves.slice(game.waveIndex,game.waveIndex+2).flatMap(w=>w.spawns);
      const threats=rows.map(r=>({r,live:active.filter(z=>z.row===r),future:next.filter(z=>z.row===r),plants:game.plants.filter(p=>!p.dead&&p.row===r)}));
      for(const t of threats){
        t.fire=t.plants.filter(p=>p.def.tags.includes('shooter')&&(!alt||!t.live.length||p.x<t.live.reduce((x,z)=>Math.min(x,z.x),9999))).reduce((a,p)=>a+(p.def.shots||1),0);
        t.power=t.live.reduce((a,z)=>a+z.hp,0);t.closest=Math.min(...t.live.map(z=>z.x),9999);
      }
      threats.sort((a,b)=>(b.live.length?4000-b.closest:0)+(b.future.length?500:0)-b.fire*220-((a.live.length?4000-a.closest:0)+(a.future.length?500:0)-a.fire*220));
      // Emergency explosives: use legal empty cells near active clusters.
      for(const t of threats)if(t.closest<550&&((t.power>600&&t.power>t.fire*150)||(alt&&t.closest<300))){
        const c=Math.max(0,Math.min(8,Math.floor((t.closest-CFG.HUD_W)/CFG.CELL_W)));
        if(alt&&t.closest<330){const p=game.grid[t.r][c];if(p&&p.defId==='sunflower'&&game.sun>=150)game.tryShovel(c,t.r);}
        if(place('cherrybomb',t.r,[c,c-1,c+1].filter(c=>c>=0&&c<9)))break;
        if(place('jalapeno',t.r,[8,7,6,5,4,3,2,1,0]))break;
      }
      const flowers=game.plants.filter(p=>p.defId==='sunflower'&&!p.dead).length;
      const urgent=threats.some(t=>t.live.length&&!t.fire&&t.closest<740);
      if(!urgent&&flowers<rows.length*2&&game.gameTime<100){
        for(const t of [...threats].reverse())if(place('sunflower',t.r,[0,1,2]))break;
      }
      for(const t of threats){
        if(!t.live.length&&!t.future.length)continue;
        const desired=Math.max(1,Math.min(6,Math.ceil(t.power/(alt?260:450))+(t.future.some(z=>['k','s','f','g'].includes(z.id))?1:0)));
        if(t.fire<desired){
          if(alt&&t.closest<600&&place('chomper',t.r,[4,3,2,5,1,6,0,7,8].filter(c=>Grid.cellCX(c)<t.closest)))continue;
          if(alt&&t.live.some(z=>z.speed>18)&&!t.plants.some(p=>p.defId==='snowpea')&&place('snowpea',t.r,[2,1,3,4,5,0,6,7,8]))continue;
          if(t.fire>0&&place('repeater',t.r,[3,4,5,2,6,1,7,0,8]))continue;
          if(t.fire>0&&t.live.some(z=>z.speed>18)&&place('snowpea',t.r,[3,4,5,2,6,1,7,0,8]))continue;
          if(place('peashooter',t.r,[2,3,4,5,1,6,0,7,8]))continue;
          if(t.closest<800&&t.closest>350)place('potatomine',t.r,[3,2,4,5,1]);
        }
        if(t.closest<560&&t.power>t.fire*170) {
          const c=Math.max(1,Math.min(8,Math.floor((t.closest-CFG.HUD_W)/CFG.CELL_W)-1));
          place('wallnut',t.r,[c,c-1]);
        }
      }
    }
    GameClock.advance(.05);game.update(.05,GameClock.now());
  }
  return {win:game.state===STATE.RESULT&&game.stats.leaked===0,seconds:Math.round(game.gameTime),leaked:game.stats.leaked,killed:game.stats.killed};
}
for(let i=0;i<50;i++)if(!${JSON.stringify(selected)}.length||${JSON.stringify(selected)}.includes(i+1))for(const d of difficulties){
  const runs=Array.from({length:${count}},(_,n)=>{const seed=12345+n*104729+i*271;const a=run(i,d,seed);return a.win?a:run(i,d,seed,true)});
  results.push({level:i+1,difficulty:d,wins:runs.filter(x=>x.win).length,total:runs.length,maxSeconds:Math.max(...runs.map(x=>x.seconds))});
}
({scenarios:signatures.size,seedsPerCombination:${count},runs:results.reduce((a,x)=>a+x.total,0),wins:results.reduce((a,x)=>a+x.wins,0),results});
`,context);
fs.writeFileSync(__dirname+(selected.length?'/campaign-targeted-results.json':'/campaign-results.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({runs:report.runs,wins:report.wins,failures:report.results.filter(r=>r.wins<r.total)},null,2));
