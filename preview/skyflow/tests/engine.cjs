const assert=require('node:assert/strict'),S=require('../engine.js');let count=0;
for(const [id,a] of Object.entries(S.AIRPORTS)){
 S.configureAirport(id);
 for(const difficulty of Object.keys(S.DIFFICULTIES)){
  for(const t of S.TYPES)for(const [i,r] of S.RUNWAYS.entries()){
   const p={id:1,x:r.entry.x-100,y:r.entry.y-70,a:Math.atan2(70,100),speed:t.speed,type:t,state:'air',route:[],lane:null};
   assert.equal(S.magnetState(r.entry,1,t).lane,t.runways.includes(i)?i:-1);
   if(!t.runways.includes(i)){assert.equal(S.routeFor(p,[r.entry],i),null);continue}
   for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5,.7,2.6]){
    const game=new S.Game();game.difficulty=difficulty;game.next=1e9;
    const p={id:1,x:r.entry.x+100*Math.cos(angle),y:r.entry.y+100*Math.sin(angle),a:angle+Math.PI,speed:t.speed,type:t,state:'air',route:[],lane:null};
    game.planes=[p];assert(game.assign(1,[r.entry],i));
    const path=S.previewPath(p,p.route,p.lane);assert(S.dist(path.at(-1),r.entry)<.001);
    for(let j=0;j<3600&&game.score===0;j++)game.step(1/60);assert.equal(game.score,1,id+' '+t.name+' '+r.id+' '+angle);count++;
   }
   assert.equal(S.magnetState({x:r.entry.x+50,y:r.entry.y},1,t,i,'touch').lane,i);
  }
  const game=new S.Game();game.difficulty=difficulty;for(let i=0;i<4;i++){game.planes=[];assert(game.spawn());if(i===2)assert.equal(game.planes[0].type.name,'HELI')}
  assert.equal(game.runway.length,a.lanes.length);
 }
 const g=new S.Game();g.difficulty='easy';const e=g.interval();g.difficulty='hard';assert(g.interval()<e);
}
for(const portrait of [true,false]){const p=S.touchPoint(.5,.5,portrait);assert.equal(p.x,500);assert.equal(p.y,310)}
console.log('PASS',count,'landing scenarios; per-map magnet compatibility, hysteresis, spawn, difficulty, orientation');
